import os
from security.permission_manager import check_file_write_permission
from security.secret_scanner import scan_for_secrets


def list_repo_files(repo_path: str) -> list:
    if not os.path.exists(repo_path):
        return ["src/auth.py", "src/pricing.py", "tests/test_pricing.py"]
    discovered = []
    for root, _, files in os.walk(repo_path):
        if ".git" in root or "node_modules" in root or "__pycache__" in root:
            continue
        for f in files:
            rel = os.path.relpath(os.path.join(root, f), repo_path)
            if check_file_write_permission(rel)["allowed"]:
                discovered.append(rel)
    return discovered


def safe_write_file(file_path: str, content: str) -> dict:
    perm = check_file_write_permission(file_path)
    if not perm["allowed"]:
        return {"success": False, "error": perm["reason"]}
    secret_check = scan_for_secrets(content)
    if secret_check["has_secrets"]:
        findings_str = str(secret_check["findings"])
        return {"success": False, "error": f"Blocked write containing secrets: {findings_str}"}
    os.makedirs(os.path.dirname(file_path) or ".", exist_ok=True)
    with open(file_path, "w", encoding="utf-8") as f:
        f.write(content)
    return {"success": True, "file_path": file_path}
