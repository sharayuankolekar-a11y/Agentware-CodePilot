from .policy import BLOCKED_COMMANDS, HUMAN_APPROVAL_REQUIRED_FOR_PR, AUTO_MERGE_ALLOWED
from .input_validator import is_safe_path

def check_command_permission(command: str) -> dict:
    cmd_lower = (command or "").lower().strip()
    for blocked in BLOCKED_COMMANDS:
        if blocked in cmd_lower:
            return {"allowed": False, "reason": f"Blocked dangerous command pattern: {blocked}"}
    return {"allowed": True, "reason": "Command permitted in sandbox"}

def check_file_write_permission(file_path: str) -> dict:
    if not is_safe_path(file_path):
        return {"allowed": False, "reason": f"Path traversal or protected file blocked: {file_path}"}
    return {"allowed": True, "reason": "Path permitted"}

def check_pr_policy(auto_merge_requested: bool = False) -> dict:
    if auto_merge_requested and not AUTO_MERGE_ALLOWED:
        return {"allowed": False, "reason": "Auto-merge is strictly forbidden by security policy"}
    return {"allowed": True, "requires_human_approval": HUMAN_APPROVAL_REQUIRED_FOR_PR}
