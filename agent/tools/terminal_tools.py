from security.sandbox_manager import run_in_sandbox

def execute_safe_command(command: str, cwd: str = ".") -> dict:
    return run_in_sandbox(command, cwd=cwd)
