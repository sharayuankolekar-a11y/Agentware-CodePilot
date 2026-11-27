from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Task, AgentLog
from backend.app.schemas import TaskCreate

router = APIRouter(prefix="/tasks", tags=["Tasks"])

@router.post("/")
def create_task(payload: TaskCreate, db: Session = Depends(get_db)):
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

    initial_log = AgentLog(
        task_id=generated_id,
        stage="System",
        message="Task received and queued for Member 3 Agent"
    )
    db.add(initial_log)
    db.commit()
    db.refresh(new_task)

    return {
        "task": new_task,
        "agent_dispatch_payload": {
            "task_id": new_task.task_id,
            "issue_title": new_task.issue_title,
            "issue_description": new_task.issue_description,
            "repository_path": "/workspace/repo"
        }
    }

@router.get("/")
def get_all_tasks(db: Session = Depends(get_db)):
    return db.query(Task).order_by(Task.id.desc()).all()

@router.get("/{task_id}")
def get_task(task_id: str, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    return task
