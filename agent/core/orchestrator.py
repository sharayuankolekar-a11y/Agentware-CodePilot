import asyncio
from database.database import SessionLocal
from database.models import Task, AgentLog, TestResult, PullRequest, SecurityAlert
from security.kill_switch import is_task_killed
from backend.app.services.ws_manager import manager
from agent.core.planner import create_execution_plan
from agent.nodes.investigator import run_investigator
from agent.nodes.code_analyzer import run_code_analyzer
from agent.nodes.code_modifier import run_code_modifier
from agent.nodes.test_runner import run_test_suite
from agent.nodes.verifier import run_verifier

async def _emit(db, task_id: str, stage: str, status: str, message: str):
    task = db.query(Task).filter(Task.task_id == task_id).first()
    if task and task.status != "Killed":
        task.status = status
    db.add(AgentLog(task_id=task_id, stage=stage, message=message))
    db.commit()
    await manager.broadcast({"event": "agent_progress", "task_id": task_id, "stage": stage, "status": status, "message": message})

async def run_agent_pipeline(payload: dict):
    db = SessionLocal()
    task_id = payload["task_id"]
    state = dict(payload)
    try:
        plan = create_execution_plan(state)
        await _emit(db, task_id, "System", "Running", f"Execution plan ready ({len(plan)} stages)")
        await asyncio.sleep(1.5)
        if is_task_killed(db, task_id): return
        inv = run_investigator(state)
        state.update(inv)
        await _emit(db, task_id, "Investigator", "Running", inv["summary"])
        await asyncio.sleep(1.5)
        if is_task_killed(db, task_id): return
        ana = run_code_analyzer(state)
        state.update(ana)
        await _emit(db, task_id, "Analyzer", "Running", "Target localized: " + ana["target_file"] + " — " + ana["analysis"])
        await asyncio.sleep(1.5)
        if is_task_killed(db, task_id): return
        mod = run_code_modifier(state)
        if not mod.get("success"):
            err = mod.get("error", "Blocked")
            db.add(SecurityAlert(task_id=task_id, alert_type="Policy Violation", severity="High", description=err))
            await _emit(db, task_id, "Security", "Aborted (Security)", err)
            return
        state.update(mod)
        diff_block = "\n```diff\n" + mod.get("unified_diff", "") + "\n```"
        await _emit(db, task_id, "Modifier", "Running", "Minimal patch applied to " + str(mod["affected_files"]) + diff_block)
        await asyncio.sleep(1.5)
        if is_task_killed(db, task_id): return
        tests = run_test_suite(state)
        state["test_results"] = tests
        db.add(TestResult(task_id=task_id, total_tests=tests["total_tests"], passed=tests["passed"], failed=tests["failed"], status="Passed" if tests["failed"] == 0 else "Failed"))
        await _emit(db, task_id, "Testing", "testing", f"Sandbox tests: {tests['passed']}/{tests['total_tests']} passed")
        await asyncio.sleep(1.5)
        if is_task_killed(db, task_id): return
        ver = run_verifier(state)
        if ver.get("verified"):
            db.add(PullRequest(task_id=task_id, pr_number=ver["pr_number"], pr_url=ver["pull_request_url"], branch_name=ver["branch_name"], status="Open"))
            await _emit(db, task_id, "Verifier", "completed", "Verified! PR ready for human review: " + ver["pull_request_url"])
        else:
            await _emit(db, task_id, "Verifier", "Failed", ver.get("reason", "Verification failed"))
    finally:
        db.close()
