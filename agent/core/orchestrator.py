from database.database import SessionLocal
from database.models import Task, AgentLog, TestResult, SecurityAlert

from security.kill_switch import is_task_killed
from backend.app.services.ws_manager import manager

from agent.core.planner import create_execution_plan
from agent.nodes.investigator import run_investigator
from agent.nodes.code_analyzer import run_code_analyzer
from agent.nodes.code_modifier import run_code_modifier, repair_code
from agent.nodes.test_runner import run_test_suite
from agent.nodes.verifier import run_verifier


MAX_RECOVERY_ATTEMPTS = 2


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


def _save_test_result(db, task_id, tests):
    db.add(
        TestResult(
            task_id=task_id,
            total_tests=tests.get("total_tests", 0),
            passed=tests.get("passed", 0),
            failed=tests.get("failed", 0),
            status="Passed" if tests.get("success") else "Failed",
        )
    )
    db.commit()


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

        state["retry_count"] = 0
        state["max_retries"] = MAX_RECOVERY_ATTEMPTS
        state.setdefault("errors", [])

        plan = create_execution_plan(state)
        state["plan"] = plan

        await _emit(
            db, task_id, "System", "Running",
            f"Execution plan ready ({len(plan)} stages)",
        )

        # 1. Emergency stop
        if is_task_killed(db, task_id):
            return {"success": False, "status": "killed"}

        # 2. Repository investigation
        inv = run_investigator(state)
        state.update(inv)

        if not inv.get("success"):
            state["errors"].extend(inv.get("errors", []))

            await _emit(
                db, task_id, "Investigator", "Failed",
                inv.get("summary", "Repository investigation failed."),
            )
            return state

        await _emit(
            db, task_id, "Investigator", "Running",
            inv.get("summary", "Repository investigation completed."),
        )

        if is_task_killed(db, task_id):
            return {"success": False, "status": "killed"}

        # 3. AI analysis
        ana = run_code_analyzer(state)
        state.update(ana)

        if not ana.get("success"):
            state["errors"].append(
                ana.get("error", "Code analysis failed.")
            )

            await _emit(
                db, task_id, "Analyzer", "Failed",
                ana.get("error", "Code analysis failed."),
            )
            return state

        if ana.get("analysis_mode") == "fallback":
            await _emit(
                db, task_id, "Analyzer", "Blocked",
                "Fallback analysis is non-actionable.",
            )
            return state

        if ana.get("target_file") not in state.get("affected_files", []):
            raise ValueError("Analyzer selected an unauthorized target file")

        await _emit(
            db, task_id, "Analyzer", "Running",
            f"Target localized: {ana.get('target_file')}",
        )

        if is_task_killed(db, task_id):
            return {"success": False, "status": "killed"}

        # 4. Initial code modification
        mod = run_code_modifier(state)

        if not mod.get("success"):
            error_message = mod.get(
                "error", "Code modification failed."
            )

            db.add(
                SecurityAlert(
                    task_id=task_id,
                    alert_type="Modification Blocked",
                    severity="High",
                    description=error_message,
                )
            )

            await _emit(
                db, task_id, "Modifier", "Failed",
                error_message,
            )
            return state

        state.update(mod)

        # Preserve the original investigation authorization list.
        # The modifier returns only the file it actually changed.
        state["affected_files"] = list(
            dict.fromkeys(
                list(inv.get("affected_files", []))
                + list(mod.get("affected_files", []))
            )
        )

        await _emit(
            db, task_id, "Modifier", "Running",
            "Patch applied to " + str(mod.get("affected_files", [])),
        )

        if is_task_killed(db, task_id):
            return {"success": False, "status": "killed"}

        # 5. Testing and bounded recovery
        while True:
            if is_task_killed(db, task_id):
                return {"success": False, "status": "killed"}

            tests = run_test_suite(state)
            state["test_results"] = tests

            _save_test_result(db, task_id, tests)

            await _emit(
                db,
                task_id,
                "Testing",
                "Passed" if tests.get("success") else "Failed",
                f"Sandbox tests: {tests.get('passed', 0)}/"
                f"{tests.get('total_tests', 0)} passed",
            )

            if tests.get("success"):
                break

            # Never ask AI to repair a blocked sandbox execution.
            if tests.get("blocked"):
                state["errors"].append(
                    "Testing was blocked: "
                    + tests.get("output", "Unknown sandbox error")
                )
                break

            if state["retry_count"] >= state["max_retries"]:
                state["errors"].append(
                    "Maximum recovery attempts reached."
                )
                break

            if is_task_killed(db, task_id):
                return {"success": False, "status": "killed"}

            await _emit(
                db,
                task_id,
                "Recovery",
                "Running",
                f"Starting repair attempt "
                f"{state['retry_count'] + 1}/"
                f"{state['max_retries']}",
            )

            repair = repair_code(state)

            if not repair.get("success"):
                state["errors"].append(
                    repair.get("error", "Recovery failed.")
                )

                await _emit(
                    db,
                    task_id,
                    "Recovery",
                    "Failed",
                    repair.get("error", "Recovery failed."),
                )
                break

            state.update(repair)

            await _emit(
                db,
                task_id,
                "Recovery",
                "Running",
                f"Repair attempt {state['retry_count']} applied.",
            )

        # 6. Verification
        if is_task_killed(db, task_id):
            return {"success": False, "status": "killed"}

        ver = run_verifier(state)
        state["verification"] = ver

        if ver.get("verified"):
            await _emit(
                db, task_id, "Verifier", "Verified",
                ver.get("reason", "Tests passed. Ready for human review."),
            )
        else:
            await _emit(
                db, task_id, "Verifier", "Failed",
                ver.get("reason", "Verification failed."),
            )

        state["success"] = bool(ver.get("verified"))
        state["status"] = (
            "verified" if state["success"] else "failed"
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