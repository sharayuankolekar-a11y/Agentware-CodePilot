import ntpath
import posixpath

from .policy import FORBIDDEN_PATHS


def validate_issue_input(title: str, description: str) -> dict:
    if not isinstance(title, str) or not isinstance(description, str):
        return {
            "valid": False,
            "reason": "Title and description must be strings",
        }

    if len(title.strip()) < 3:
        return {
            "valid": False,
            "reason": "Issue title is too short",
        }

    if len(title) > 300 or len(description) > 10000:
        return {
            "valid": False,
            "reason": "Input exceeds maximum allowed character budget",
        }

    return {
        "valid": True,
        "sanitized_title": title.strip(),
        "sanitized_description": description.strip(),
    }


def is_safe_path(target_path: str) -> bool:
    if not isinstance(target_path, str) or not target_path.strip():
        return False

    normalized = target_path.strip().replace("\\", "/")

    if normalized.startswith("/") or ntpath.splitdrive(normalized)[0]:
        return False

    normalized = posixpath.normpath(normalized)

    if normalized in (".", "..") or ".." in normalized.split("/"):
        return False

    parts = [part.lower() for part in normalized.split("/")]

    protected_names = {
        ".git",
        ".env",
        ".ssh",
        "id_rsa",
        "id_ed25519",
    }

    if any(part in protected_names for part in parts):
        return False

    for forbidden in FORBIDDEN_PATHS:
        forbidden = str(forbidden).replace("\\", "/").strip().lower()

        if forbidden and forbidden in normalized.lower():
            return False

    return True