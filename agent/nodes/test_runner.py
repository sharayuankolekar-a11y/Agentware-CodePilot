from pathlib import Path

from agent.tools.test_tools import run_project_tests


def run_test_suite(state: dict) -> dict:
    """
    Run tests exclusively against an existing isolated workspace.
    Never fall back to the original repository.
    """

    if not isinstance(state, dict):
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Invalid agent state.",
        }

    workspace_path = state.get("workspace_path")

    if not isinstance(workspace_path, str) or not workspace_path.strip():
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Isolated workspace is required. Test execution blocked.",
        }

    supplied_workspace = Path(workspace_path)

    if supplied_workspace.is_symlink():
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Symbolic-link workspaces are not permitted.",
        }

    try:
        workspace = supplied_workspace.resolve(strict=True)
    except (OSError, RuntimeError):
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Workspace path is invalid or unavailable.",
        }

    if not workspace.is_dir():
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": "Workspace directory does not exist.",
        }

    repository_path = state.get("repository_path")

    if repository_path:
        try:
            repository = Path(repository_path).resolve(strict=True)

            if workspace == repository:
                return {
                    "success": False,
                    "blocked": True,
                    "passed": 0,
                    "failed": 0,
                    "total_tests": 0,
                    "output": "Original repository cannot be used as a test workspace.",
                }
        except (OSError, RuntimeError):
            return {
                "success": False,
                "blocked": True,
                "passed": 0,
                "failed": 0,
                "total_tests": 0,
                "output": "Original repository path could not be validated.",
            }

    return run_project_tests(str(workspace))