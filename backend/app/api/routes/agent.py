from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import Task, AgentLog, TestResult, PullRequest, SecurityAlert
from backend.app.schemas import AgentProgressUpdate, AgentCompletePayload, SecurityAlertCreate
from backend.app.services.ws_manager import manager

router = APIRouter(prefix="/agent", tags=["Agent Coordination (Member 3)"])

@router.post("/progress")
async def update_agent_progress(payload: AgentProgressUpdate, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.task_id == payload.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    if task.status == "Killed":
        return {"success": False, "message": "Task was halted by Kill Switch"}
    task.status = payload.status
    db.add(AgentLog(task_id=payload.task_id, stage=payload.stage, message=payload.message))
    db.commit()
    await manager.broadcast({"event": "agent_progress", "task_id": payload.task_id, "stage": payload.stage, "status": payload.status, "message": payload.message})
    return {"success": True, "task_id": payload.task_id, "status": task.status}

@router.post("/complete")
async def complete_agent_task(payload: AgentCompletePayload, db: Session = Depends(get_db)):
    task = db.query(Task).filter(Task.task_id == payload.task_id).first()
    if not task:
        raise HTTPException(status_code=404, detail="Task not found")
    task.status = payload.status
    if payload.test_results:
        total = payload.test_results.total_tests or (payload.test_results.passed + payload.test_results.failed)
        db.add(TestResult(task_id=payload.task_id, total_tests=total, passed=payload.test_results.passed, failed=payload.test_results.failed, status="Passed" if payload.test_results.failed == 0 else "Failed"))
    if payload.pull_request_url:
        db.add(PullRequest(task_id=payload.task_id, pr_number=payload.pr_number or 1, pr_url=payload.pull_request_url, branch_name=payload.branch_name, status="Open"))
    db.add(AgentLog(task_id=payload.task_id, stage="Verifier", message=f"Task finished with status: {payload.status}"))
    db.commit()
    await manager.broadcast({"event": "task_completed", "task_id": payload.task_id, "status": payload.status, "pull_request_url": payload.pull_request_url})
    return {"success": True, "message": "Final agent results saved"}

@router.post("/security-alert")
async def log_security_alert(payload: SecurityAlertCreate, db: Session = Depends(get_db)):
    alert = SecurityAlert(task_id=payload.task_id, alert_type=payload.alert_type, severity=payload.severity, description=payload.description)
    db.add(alert)
    db.commit()
    db.refresh(alert)
    await manager.broadcast({"event": "security_alert", "task_id": payload.task_id, "alert_type": payload.alert_type, "severity": payload.severity, "description": payload.description})
    return {"success": True, "alert": alert}
