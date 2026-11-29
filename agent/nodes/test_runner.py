from pathlib import Path

from agent.tools.test_tools import run_project_tests


def run_test_suite(state: dict) -> dict:
    """
    Run tests against the modified workspace.
    """

    workspace_path = (
        state.get("workspace_path")
        or state.get("repository_path")
    )

    if not workspace_path:
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "No workspace path provided.",
        }

    workspace = Path(workspace_path)

    if not workspace.is_dir():
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Workspace directory does not exist.",
        }

    return run_project_tests(str(workspace))