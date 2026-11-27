import os
from .policy import FORBIDDEN_PATHS

def validate_issue_input(title: str, description: str) -> dict:
    if not title or len(title.strip()) < 3:
        return {"valid": False, "reason": "Issue title is too short"}
    if len(title) > 300 or len(description or "") > 10000:
        return {"valid": False, "reason": "Input exceeds maximum allowed character budget"}
    return {
        "valid": True,
        "sanitized_title": title.strip(),
        "sanitized_description": (description or "").strip(),
    }

def is_safe_path(target_path: str) -> bool:
    normalized = os.path.normpath(target_path)
    if ".." in normalized.split(os.sep):
        return False
    for forbidden in FORBIDDEN_PATHS:
        if forbidden in normalized:
            return False
    return True
