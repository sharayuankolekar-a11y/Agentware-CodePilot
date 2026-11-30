import re
from agent.tools.terminal_tools import execute_safe_command


def run_project_tests(repo_path: str) -> dict:
    """Run pytest inside the isolated workspace using strict allowlisted command."""
    result = execute_safe_command(
        "python -m pytest -q",
        cwd=repo_path,
    )

    stdout = result.get("stdout", "")
    stderr = result.get("stderr", "")
    output = "\n".join(part for part in (stdout, stderr) if part)

    if result.get("blocked"):
        return {
            "success": False,
            "blocked": True,
            "passed": 0,
            "failed": 0,
            "total_tests": 0,
            "output": output or "Sandbox execution was blocked.",
        }

    passed_match = re.search(r"(\d+)\s+passed", output)
    failed_match = re.search(r"(\d+)\s+failed", output)
    error_match = re.search(r"(\d+)\s+error", output)

    passed = int(passed_match.group(1)) if passed_match else 0
    failed = int(failed_match.group(1)) if failed_match else 0
    errors = int(error_match.group(1)) if error_match else 0
    total = passed + failed + errors

    no_tests_collected = "no tests ran" in output.lower()
    success = (failed == 0 and errors == 0) and (result.get("success", False) or no_tests_collected)

    return {
        "success": success,
        "blocked": False,
        "passed": passed,
        "failed": failed + errors,
        "total_tests": total,
        "output": output,
    }
