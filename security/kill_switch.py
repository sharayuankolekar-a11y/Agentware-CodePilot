from sqlalchemy.orm import Session
from database.models import Task

def is_task_killed(db: Session, task_id: str) -> bool:
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if not task:
        return True
    return task.status == "Killed"
