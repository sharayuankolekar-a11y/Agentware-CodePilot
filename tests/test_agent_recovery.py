import asyncio
from types import SimpleNamespace

from agent.core import orchestrator


class FakeDB:
    def __init__(self):
        self.task = SimpleNamespace(status="Running")
        self.records = []

    def query(self, model):
        return self

    def filter(self, *args, **kwargs):
        return self

    def first(self):
        return self.task

    def add(self, record):
        self.records.append(record)

    def commit(self):
        pass

    def rollback(self):
        pass

    def close(self):
        pass


class FakeManager:
    async def broadcast(self, message):
        pass


def setup_pipeline(monkeypatch, tmp_path):
    db = FakeDB()

    monkeypatch.setattr(
        orchestrator, "SessionLocal", lambda: db
    )
    monkeypatch.setattr(
        orchestrator, "manager", FakeManager()
    )
    monkeypatch.setattr(
        orchestrator, "create_execution_plan", lambda state: []
    )
    monkeypatch.setattr(
        orchestrator, "is_task_killed", lambda db, task_id: False
    )

    monkeypatch.setattr(
        orchestrator,
        "run_investigator",
        lambda state: {
            "success": True,
            "affected_files": ["app.py"],
        },
    )

    monkeypatch.setattr(
        orchestrator,
        "run_code_analyzer",
        lambda state: {
            "success": True,
            "analysis_mode": "ai",
            "target_file": "app.py",
        },
    )

    monkeypatch.setattr(
        orchestrator,
        "run_code_modifier",
        lambda state: {
            "success": True,
            "workspace_path": str(tmp_path),
            "affected_files": ["app.py"],
        },
    )

    return db


def test_recovery_retests_after_successful_repair(
    monkeypatch, tmp_path
):
    setup_pipeline(monkeypatch, tmp_path)

    test_results = [
        {
            "success": False,
            "blocked": False,
            "passed": 1,
            "failed": 1,
            "total_tests": 2,
            "output": "One test failed",
        },
        {
            "success": True,
            "blocked": False,
            "passed": 2,
            "failed": 0,
            "total_tests": 2,
            "output": "2 passed",
        },
    ]

    test_calls = []
    repair_calls = []

    def fake_tests(state):
        test_calls.append(True)
        return test_results.pop(0)

    def fake_repair(state):
        repair_calls.append(True)
        return {
            "success": True,
            "retry_count": state["retry_count"] + 1,
        }

    monkeypatch.setattr(
        orchestrator, "run_test_suite", fake_tests
    )
    monkeypatch.setattr(
        orchestrator, "repair_code", fake_repair
    )

    result = asyncio.run(
        orchestrator.run_agent_pipeline({
            "task_id": "RECOVERY-001",
        })
    )

    assert result["success"] is True
    assert result["status"] == "verified"
    assert len(test_calls) == 2
    assert len(repair_calls) == 1


def test_recovery_stops_after_two_attempts(
    monkeypatch, tmp_path
):
    setup_pipeline(monkeypatch, tmp_path)

    test_calls = []
    repair_calls = []

    def fake_tests(state):
        test_calls.append(True)
        return {
            "success": False,
            "blocked": False,
            "passed": 1,
            "failed": 1,
            "total_tests": 2,
            "output": "Tests failed",
        }

    def fake_repair(state):
        repair_calls.append(True)
        return {
            "success": True,
            "retry_count": state["retry_count"] + 1,
        }

    monkeypatch.setattr(
        orchestrator, "run_test_suite", fake_tests
    )
    monkeypatch.setattr(
        orchestrator, "repair_code", fake_repair
    )

    result = asyncio.run(
        orchestrator.run_agent_pipeline({
            "task_id": "RECOVERY-002",
        })
    )

    assert result["success"] is False
    assert len(repair_calls) == 2
    assert len(test_calls) == 3
    assert result["retry_count"] == 2


def test_blocked_sandbox_never_triggers_repair(
    monkeypatch, tmp_path
):
    setup_pipeline(monkeypatch, tmp_path)

    repair_calls = []

    monkeypatch.setattr(
        orchestrator,
        "run_test_suite",
        lambda state: {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Sandbox unavailable",
        },
    )

    def fake_repair(state):
        repair_calls.append(True)
        return {"success": False}

    monkeypatch.setattr(
        orchestrator, "repair_code", fake_repair
    )

    result = asyncio.run(
        orchestrator.run_agent_pipeline({
            "task_id": "RECOVERY-003",
        })
    )

    assert result["success"] is False
    assert len(repair_calls) == 0
    assert result["verification"]["verified"] is False
def test_kill_switch_stops_recovery_before_repair(
    monkeypatch, tmp_path
):
    setup_pipeline(monkeypatch, tmp_path)

    kill_state = {"killed": False}
    repair_calls = []

    def fake_kill_switch(db, task_id):
        return kill_state["killed"]

    def fake_tests(state):
        kill_state["killed"] = True

        return {
            "success": False,
            "blocked": False,
            "passed": 1,
            "failed": 1,
            "total_tests": 2,
            "output": "Tests failed",
        }

    def fake_repair(state):
        repair_calls.append(True)
        return {
            "success": True,
            "retry_count": state["retry_count"] + 1,
        }

    monkeypatch.setattr(
        orchestrator,
        "is_task_killed",
        fake_kill_switch,
    )

    monkeypatch.setattr(
        orchestrator,
        "run_test_suite",
        fake_tests,
    )

    monkeypatch.setattr(
        orchestrator,
        "repair_code",
        fake_repair,
    )

    result = asyncio.run(
        orchestrator.run_agent_pipeline({
            "task_id": "RECOVERY-004",
        })
    )

    assert result["success"] is False
    assert result["status"] == "killed"
    assert len(repair_calls) == 0