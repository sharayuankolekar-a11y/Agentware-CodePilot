
import os
from pathlib import Path

from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session

from backend.app.database import get_db
from backend.app.models import Task, AgentLog, SecurityAlert
from backend.app.schemas import TaskCreate
from backend.app.services.ws_manager import manager

from security.prompt_injection import scan_for_prompt_injection
from security.input_validator import validate_issue_input

from agent.core.orchestrator import run_agent_pipeline


router = APIRouter(prefix="/tasks", tags=["Tasks"])


def get_repository_path() -> str:
    """Resolve and validate the configured repository directory."""

    configured_path = os.getenv(
        "CODEPILOT_REPOSITORY_PATH", ""
    ).strip()

    if not configured_path:
        raise HTTPException(
            status_code=500,
            detail="CODEPILOT_REPOSITORY_PATH is not configured.",
        )

    try:
        repository = Path(configured_path).expanduser().resolve(
            strict=True
        )

        if not repository.is_dir():
            raise HTTPException(
                status_code=500,
                detail="Configured repository path is not a directory.",
            )

        return str(repository)

    except HTTPException:
        raise

    except (OSError, RuntimeError):
        raise HTTPException(
            status_code=500,
            detail="Configured repository directory is unavailable.",
        )


async def dispatch_to_agent(payload: dict):
    await run_agent_pipeline(payload)


@router.post("/")
async def create_task(
    payload: TaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    # 1. Validate issue input
    valid_check = validate_issue_input(
        payload.issue_title,
        payload.issue_description,
    )

    if not valid_check["valid"]:
        raise HTTPException(
            status_code=400,
            detail=valid_check["reason"],
        )

    # 2. Validate repository configuration
    repository_path = get_repository_path()

    # 3. Generate task ID
    count = db.query(Task).count() + 1
    generated_id = f"TASK-{count:03d}"

    # 4. Scan for prompt injection
    desc_text = payload.issue_description or ""

    combined_text = (
        f"{payload.issue_title}\n{desc_text}"
    )

    injection = scan_for_prompt_injection(combined_text)

    if injection["detected"]:

        blocked_task = Task(
            task_id=generated_id,
            issue_title=payload.issue_title,
            issue_description=payload.issue_description,
            repository_url=payload.repository_url,
            status="Aborted (Security)",
        )

        db.add(blocked_task)

        matches_str = str(injection["matches"])

        db.add(
            SecurityAlert(
                task_id=generated_id,
                alert_type="Prompt Injection",
                severity="High",
                description=(
                    f"Blocked malicious pattern(s): {matches_str}"
                ),
            )
        )

        db.add(
            AgentLog(
                task_id=generated_id,
                stage="Security",
                message=(
                    "Task aborted: Prompt injection detected"
                ),
            )
        )

        db.commit()

        await manager.broadcast({
            "event": "security_alert",
            "task_id": generated_id,
            "alert_type": "Prompt Injection",
            "severity": "High",
        })

        return {
            "blocked": True,
            "task_id": generated_id,
            "reason": "Prompt injection detected and logged",
        }

    # 5. Create task
    new_task = Task(
        task_id=generated_id,
        issue_title=payload.issue_title,
        issue_description=payload.issue_description,
        repository_url=payload.repository_url,
        status="Running",
    )

    db.add(new_task)

    db.add(
        AgentLog(
            task_id=generated_id,
            stage="System",
            message=(
                "Input validated & passed security scan. "
                "Queued for Agent."
            ),
        )
    )

    db.commit()
    db.refresh(new_task)

    # 6. Prepare agent dispatch payload
    dispatch_payload = {
        "task_id": new_task.task_id,
        "issue_title": new_task.issue_title,
        "issue_description": new_task.issue_description,
        "repository_url": new_task.repository_url,
        "repository_path": repository_path,
    }

    # 7. Dispatch background agent
    background_tasks.add_task(
        dispatch_to_agent,
        dispatch_payload,
    )

    return {
        "task": new_task,
        "agent_dispatch_payload": dispatch_payload,
    }


@router.get("/")
def get_all_tasks(
    db: Session = Depends(get_db),
):
    return (
        db.query(Task)
        .order_by(Task.id.desc())
        .all()
    )


@router.get("/{task_id}")
def get_task(
    task_id: str,
    db: Session = Depends(get_db),
):
    task = (
        db.query(Task)
        .filter(Task.task_id == task_id)
        .first()
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    return task


@router.post("/{task_id}/kill")
async def kill_task(
    task_id: str,
    db: Session = Depends(get_db),
):
    task = (
        db.query(Task)
        .filter(Task.task_id == task_id)
        .first()
    )

    if not task:
        raise HTTPException(
            status_code=404,
            detail="Task not found",
        )

    task.status = "Killed"

    db.add(
        AgentLog(
            task_id=task_id,
            stage="KillSwitch",
            message="Emergency Kill Switch activated by user",
        )
    )

    db.commit()

    await manager.broadcast({
        "event": "task_killed",
        "task_id": task_id,
        "status": "Killed",
    })

    return {
        "success": True,
        "task_id": task_id,
        "status": "Killed",
    }