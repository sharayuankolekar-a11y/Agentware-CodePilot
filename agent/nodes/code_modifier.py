from security.permission_manager import check_file_write_permission
from security.secret_scanner import scan_for_secrets


def run_code_modifier(state: dict) -> dict:
    target = state.get("target_file", "src/auth.py")
    perm = check_file_write_permission(target)
    if not perm["allowed"]:
        return {"success": False, "error": perm["reason"]}

    issue_title = state.get("issue_title", "")
    proposed_patch = f"# Minimal verified patch for: {issue_title}\ndef validate_or_calculate(val):\n    return val is not None and val >= 100\n"
    secret_scan = scan_for_secrets(proposed_patch)
    if secret_scan["has_secrets"]:
        return {"success": False, "error": "Secret detected in generated patch"}

    return {"success": True, "affected_files": [target], "patch_preview": proposed_patch}
