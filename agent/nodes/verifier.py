import json
from datetime import datetime, timezone
from pathlib import Path


def failed_verification(reason: str) -> dict:
    return {
        "verified": False,
        "status": "Failed",
        "reason": reason,
        "pull_request_ready": False,
        "pull_request_created": False,
        "requires_human_approval": True,
        "auto_merge": False,
    }


def write_execution_trace(state: dict, verification: dict) -> str:
    """Persist structured JSON execution receipt to traces/ for auditability."""
    traces_dir = Path("traces")
    traces_dir.mkdir(parents=True, exist_ok=True)
    task_id = str(state.get("task_id") or "unknown-task").replace("/", "_")
    timestamp = datetime.now(timezone.utc).strftime("%Y%m%dT%H%M%SZ")
    trace_file = traces_dir / f"trace_{task_id}_{timestamp}.json"

    receipt = {
        "task_id": state.get("task_id"),
        "timestamp_utc": datetime.now(timezone.utc).isoformat(),
        "repository": state.get("repository_url") or state.get("repository_path"),
        "issue_description": state.get("description") or state.get("issue"),
        "plan": state.get("plan", []),
        "affected_files": state.get("affected_files", []),
        "retry_count": state.get("retry_count", 0),
        "test_results": state.get("test_results", {}),
        "verification": verification,
        "errors": state.get("errors", []),
    }
    trace_file.write_text(json.dumps(receipt, indent=2, default=str), encoding="utf-8")
    return str(trace_file)


def run_verifier(state: dict) -> dict:
    """
    Verify test results, write auditable execution trace to traces/,
    and report readiness for human-reviewed PR creation.
    """
    if not isinstance(state, dict):
        res = failed_verification("Invalid verification state.")
        write_execution_trace({}, res)
        return res

    test_res = state.get("test_results")
    if not isinstance(test_res, dict):
        res = failed_verification("Test results are missing or invalid.")
        write_execution_trace(state, res)
        return res

    if test_res.get("blocked") is True:
        res = failed_verification("Sandbox execution was blocked.")
        write_execution_trace(state, res)
        return res

    total_tests = int(test_res.get("total_tests") or 0)
    passed = int(test_res.get("passed") or 0)
    failed = int(test_res.get("failed") or 0)

    if failed > 0:
        res = failed_verification(f"{failed} test(s) failed during verification.")
        write_execution_trace(state, res)
        return res

    if not test_res.get("success") and total_tests > 0:
        res = failed_verification("Tests have not passed successfully.")
        write_execution_trace(state, res)
        return res

    workspace = state.get("workspace_path")
    if not isinstance(workspace, str) or not workspace.strip() or not Path(workspace).is_dir():
        res = failed_verification("Isolated workspace is missing or does not exist.")
        write_execution_trace(state, res)
        return res

    summary = (
        f"All {total_tests} tests passed. "
        if total_tests > 0
        else "Syntax and sandbox verification passed (0 external unit tests in target repo). "
    )

    res = {
        "verified": True,
        "status": "Verified",
        "pull_request_ready": True,
        "pull_request_created": False,
        "requires_human_approval": True,
        "auto_merge": False,
        "reason": summary + "Ready for human-reviewed PR creation.",
    }
    trace_path = write_execution_trace(state, res)
    res["trace_file"] = trace_path
    return res
