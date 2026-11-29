from pathlib import Path


def run_verifier(state: dict) -> dict:
    """Verify test results and report PR readiness without creating a fake PR."""

    test_res = state.get("test_results", {})

    if not test_res.get("success", False):
        return {
            "verified": False,
            "status": "Failed",
            "reason": "Tests have not passed successfully.",
            "pull_request_ready": False,
            "requires_human_approval": True,
            "auto_merge": False,
        }

    if test_res.get("total_tests", 0) <= 0:
        return {
            "verified": False,
            "status": "Failed",
            "reason": "No tests were executed.",
            "pull_request_ready": False,
            "requires_human_approval": True,
            "auto_merge": False,
        }

    workspace = state.get("workspace_path")

    if not workspace or not Path(workspace).is_dir():
        return {
            "verified": False,
            "status": "Failed",
            "reason": "Isolated workspace is missing or invalid.",
            "pull_request_ready": False,
            "requires_human_approval": True,
            "auto_merge": False,
        }

    return {
        "verified": True,
        "status": "Verified",
        "pull_request_ready": True,
        "pull_request_created": False,
        "requires_human_approval": True,
        "auto_merge": False,
        "reason": "Tests passed. Git branch, commit, push and PR creation are still pending.",
    }