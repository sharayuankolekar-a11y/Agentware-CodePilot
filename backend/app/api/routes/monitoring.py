from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import AgentLog, TestResult, SecurityAlert

router = APIRouter(prefix="/monitoring", tags=["Monitoring"])

@router.get("/logs/{task_id}")
def get_task_logs(task_id: str, db: Session = Depends(get_db)):
    return db.query(AgentLog).filter(AgentLog.task_id == task_id).order_by(AgentLog.id.asc()).all()

@router.get("/tests/{task_id}")
def get_test_results(task_id: str, db: Session = Depends(get_db)):
    return db.query(TestResult).filter(TestResult.task_id == task_id).all()

@router.get("/security-alerts")
def get_security_alerts(db: Session = Depends(get_db)):
    return db.query(SecurityAlert).order_by(SecurityAlert.id.desc()).all()
