
from database.database import SessionLocal
from database.models import Task, AgentLog, TestResult, SecurityAlert

from security.kill_switch import is_task_killed
from backend.app.services.ws_manager import manager

from agent.core.planner import create_execution_plan
from agent.nodes.investigator import run_investigator
from agent.nodes.code_analyzer import run_code_analyzer
from agent.nodes.code_modifier import run_code_modifier
from agent.nodes.test_runner import run_test_suite
from agent.nodes.verifier import run_verifier


async def _emit(db, task_id, stage, status, message):
    task = db.query(Task).filter(
        Task.task_id == task_id
    ).first()

    if task and task.status != "Killed":
        task.status = status

    db.add(
        AgentLog(
            task_id=task_id,
            stage=stage,
            message=message,
        )
    )

    db.commit()

    await manager.broadcast({
        "event": "agent_progress",
        "task_id": task_id,
        "stage": stage,
        "status": status,
        "message": message,
    })


async def run_agent_pipeline(payload: dict):
    db = SessionLocal()

    task_id = None

    try:
        if not isinstance(payload, dict):
            raise ValueError("Invalid task payload")

        task_id = payload.get("task_id")

        if not isinstance(task_id, str) or not task_id.strip():
            raise ValueError("Task ID is missing or invalid")

        state = dict(payload)

        plan = create_execution_plan(state)
        state["plan"] = plan

        state.setdefault("errors", [])

        await _emit(
            db,
            task_id,
            "System",
            "Running",
            f"Execution plan ready ({len(plan)} stages)",
        )

        # 1. Emergency stop
        if is_task_killed(db, task_id):
            return

        # 2. Repository investigation
        inv = run_investigator(state)

        state.update(inv)

        if not inv.get("success"):
            state["errors"].extend(inv.get("errors", []))

            await _emit(
                db,
                task_id,
                "Investigator",
                "Failed",
                inv.get("summary", "Repository investigation failed."),
            )
            return

        await _emit(
            db,
            task_id,
            "Investigator",
            "Running",
            inv.get("summary", "Repository investigation completed."),
        )

        if is_task_killed(db, task_id):
            return

        # 3. AI analysis
        ana = run_code_analyzer(state)

        state.update(ana)

        if not ana.get("success"):
            state["errors"].append(
                ana.get("error", "Code analysis failed.")
            )

            await _emit(
                db,
                task_id,
                "Analyzer",
                "Failed",
                ana.get("error", "Code analysis failed."),
            )
            return

        if ana.get("analysis_mode") == "fallback":
            await _emit(
                db,
                task_id,
                "Analyzer",
                "Blocked",
                "Fallback analysis is non-actionable. "
                "A reliable root cause is required before modification.",
            )
            return

        if ana.get("target_file") not in state.get("affected_files", []):
            raise ValueError("Analyzer selected an unauthorized target file")

        await _emit(
            db,
            task_id,
            "Analyzer",
            "Running",
            f"Target localized: {ana.get('target_file')}",
        )

        if is_task_killed(db, task_id):
            return

        # 4. Code modification
        mod = run_code_modifier(state)

        if not mod.get("success"):
            error_message = mod.get(
                "error",
                "Code modification failed.",
            )

            state["errors"].append(error_message)

            db.add(
                SecurityAlert(
                    task_id=task_id,
                    alert_type="Modification Blocked",
                    severity="High",
                    description=error_message,
                )
            )

            await _emit(
                db,
                task_id,
                "Modifier",
                "Failed",
                error_message,
            )
            return

        state.update(mod)

        await _emit(
            db,
            task_id,
            "Modifier",
            "Running",
            "Patch applied to " + str(mod.get("affected_files", [])),
        )

        if is_task_killed(db, task_id):
            return

        # 5. Isolated Docker testing
        tests = run_test_suite(state)

        state["test_results"] = tests

        db.add(
            TestResult(
                task_id=task_id,
                total_tests=tests.get("total_tests", 0),
                passed=tests.get("passed", 0),
                failed=tests.get("failed", 0),
                status=(
                    "Passed"
                    if tests.get("success", False)
                    else "Failed"
                ),
            )
        )

        db.commit()

        await _emit(
            db,
            task_id,
            "Testing",
            "Passed" if tests.get("success") else "Failed",
            f"Sandbox tests: {tests.get('passed', 0)}/"
            f"{tests.get('total_tests', 0)} passed",
        )

        if is_task_killed(db, task_id):
            return

        # 6. Verification
        ver = run_verifier(state)

        state["verification"] = ver

        if ver.get("verified"):
            await _emit(
                db,
                task_id,
                "Verifier",
                "Verified",
                ver.get(
                    "reason",
                    "Tests passed. Ready for human review.",
                ),
            )
        else:
            await _emit(
                db,
                task_id,
                "Verifier",
                "Failed",
                ver.get("reason", "Verification failed."),
            )

        return state

    except Exception as error:
        try:
            db.rollback()

            if task_id:
                await _emit(
                    db,
                    task_id,
                    "Agent",
                    "Failed",
                    f"Pipeline error: {type(error).__name__}: {error}",
                )
        except Exception:
            db.rollback()

        return {
            "success": False,
            "status": "failed",
            "error": f"{type(error).__name__}: {error}",
        }

    finally:
        db.close()
