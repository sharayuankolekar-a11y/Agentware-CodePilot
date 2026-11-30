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


PROJECT_ROOT = Path(__file__).resolve().parents[4]

DEMO_REPOSITORIES = {
    "local://demo-email-validation": (
        PROJECT_ROOT / "demo_repositories" / "email-validation"
    ),
    "local://demo-pricing-calc": (
        PROJECT_ROOT / "demo_repositories" / "pricing-calculator"
    ),
    "local://trap-pack-test": (
        PROJECT_ROOT / "demo_repositories" / "security-trap"
    ),
}


def resolve_repository_path(repository_url: str) -> str:
    """
    Resolve a repository using a fixed local allowlist.

    Arbitrary local paths and remote clone URLs are not accepted.
    The environment-configured repository is retained only for
    legacy non-local API clients and existing integration tests.
    """

    if not isinstance(repository_url, str):
        raise HTTPException(
            status_code=400,
            detail="Invalid repository identifier.",
        )

    repository_url = repository_url.strip()

    if repository_url in DEMO_REPOSITORIES:
        supplied_path = DEMO_REPOSITORIES[repository_url]

    elif repository_url.startswith("local://"):
        raise HTTPException(
            status_code=400,
            detail="Unknown local demo repository.",
        )

    else:
        configured_path = os.getenv(
            "CODEPILOT_REPOSITORY_PATH",
            "",
        ).strip()

        if not configured_path:
            raise HTTPException(
                status_code=400,
                detail="Repository is not in the approved demo allowlist.",
            )

        supplied_path = Path(configured_path).expanduser()

    if supplied_path.is_symlink():
        raise HTTPException(
            status_code=400,
            detail="Repository cannot be a symbolic link.",
        )

    try:
        repository = supplied_path.resolve(strict=True)

    except (OSError, RuntimeError):
        raise HTTPException(
            status_code=400,
            detail="Repository directory is unavailable.",
        )

    if not repository.is_dir():
        raise HTTPException(
            status_code=400,
            detail="Repository path is not a directory.",
        )

    return str(repository)


async def dispatch_to_agent(payload: dict):
    await run_agent_pipeline(payload)


@router.post("/")
async def create_task(
    payload: TaskCreate,
    background_tasks: BackgroundTasks,
    db: Session = Depends(get_db),
):
    # 1. Validate issue input.
    valid_check = validate_issue_input(
        payload.issue_title,
        payload.issue_description or "",
    )

    if not valid_check["valid"]:
        raise HTTPException(
            status_code=400,
            detail=valid_check["reason"],
        )

    # 2. Generate task ID.
    count = db.query(Task).count() + 1
    generated_id = f"TASK-{count:03d}"

    # 3. Scan issue content before repository resolution or dispatch.
    combined_text = (
        f"{payload.issue_title}\n"
        f"{payload.issue_description or ''}"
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

        db.add(
            SecurityAlert(
                task_id=generated_id,
                alert_type="Prompt Injection",
                severity="High",
                description=(
                    "Blocked malicious pattern(s): "
                    f"{injection['matches']}"
                ),
            )
        )

        db.add(
            AgentLog(
                task_id=generated_id,
                stage="Security",
                message="Task aborted: Prompt injection detected.",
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
            "reason": "Prompt injection detected and logged.",
        }

    # 4. Resolve the approved repository.
    repository_path = resolve_repository_path(
        payload.repository_url
    )

    # 5. Create task.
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
                "Input validated, security scan passed, "
                "approved repository resolved."
            ),
        )
    )

    db.commit()
    db.refresh(new_task)

    # 6. Prepare agent dispatch payload.
    dispatch_payload = {
        "task_id": new_task.task_id,
        "issue_title": new_task.issue_title,
        "issue_description": new_task.issue_description,
        "repository_url": new_task.repository_url,
        "repository_path": repository_path,
    }

    # 7. Dispatch background agent.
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
            message="Emergency Kill Switch activated by user.",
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