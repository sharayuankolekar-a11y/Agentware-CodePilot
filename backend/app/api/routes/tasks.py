from fastapi import APIRouter, Depends, HTTPException, BackgroundTasks
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Task, AgentLog
from backend.app.schemas import TaskCreate
from backend.app.services.ws_manager import manager

router = APIRouter(prefix="/tasks", tags=["Tasks"])

async def dispatch_to_agent(payload: dict):
    await manager.broadcast({"event": "task_dispatched", "data": payload})

@router.post("/")
async def create_task(payload: TaskCreate, background_tasks: BackgroundTasks, db: Session = Depends(get_db)):
    count = db.query(Task).count() + 1
    generated_id = f"TASK-{count:03d}"

    new_task = Task(
        task_id=generated_id,
        issue_title=payload.issue_title,
        issue_description=payload.issue_description,
        repository_url=payload.repository_url,
        status="Running"
    )
    db.add(new_task)
    db.add(AgentLog(task_id=generated_id, stage="System", message="Task received and queued for Member 3 Agent"))
    db.commit()
    db.refresh(new_task)

    dispatch_payload = {
        "task_id": new_task.task_id,
        "issue_title": new_task.issue_title,
        "issue_description": new_task.issue_description,
        "repository_path": "/workspace/repo"
    }
    background_tasks.add_task(dispatch_to_agent, dispatch_payload)
    return {"task": new_task, "agent_dispatch_payload": dispatch_payload}

@router.get("/")
def get_all_tasks(db: Session = Depends(get_db)):
    return db.query(Task).order_by(Task.id.desc()).all()

@router.get("/{task_id}")
def get_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task

@router.post("/{task_id}/kill")
async def kill_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = "Killed"
    db.add(AgentLog(task_id=task_id, stage="KillSwitch", message="Emergency Kill Switch activated by user"))
    db.commit()
    await manager.broadcast({"event": "task_killed", "task_id": task_id, "status": "Killed"})
    return {"success": True, "task_id": task_id, "status": "Killed"}
