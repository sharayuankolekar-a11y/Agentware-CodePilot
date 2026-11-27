import subprocess
from .permission_manager import check_command_permission

def run_in_sandbox(command: str, cwd: str = ".", timeout: int = 30) -> dict:
    perm = check_command_permission(command)
    if not perm["allowed"]:
        return {"success": False, "blocked": True, "stderr": perm["reason"], "stdout": ""}
    try:
        result = subprocess.run(command, shell=True, cwd=cwd, capture_output=True, text=True, timeout=timeout)
        return {
            "success": result.returncode == 0,
            "blocked": False,
            "returncode": result.returncode,
            "stdout": result.stdout,
            "stderr": result.stderr,
        }
    except subprocess.TimeoutExpired:
        return {"success": False, "blocked": False, "stderr": "Sandbox execution timed out", "stdout": ""}
