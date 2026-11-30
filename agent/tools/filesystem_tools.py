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
import os
from pathlib import Path

from security.permission_manager import check_file_write_permission
from security.secret_scanner import scan_for_secrets


IGNORED_DIRECTORIES = {
    ".git",
    ".venv",
    "venv",
    "__pycache__",
    "node_modules",
    ".pytest_cache",
    ".mypy_cache",
    ".ruff_cache",
    ".idea",
    ".vscode",
    "dist",
    "build",
    "coverage",
}

MAX_DISCOVERED_FILES = 5000


def list_repo_files(repo_path: str) -> list[str]:
    """Discover permitted regular files without following symbolic links."""

    if not isinstance(repo_path, str) or not repo_path.strip():
        return []

    repository = Path(repo_path).resolve()

    if not repository.is_dir() or repository.is_symlink():
        return []

    discovered = []

    for root, directories, files in os.walk(
        repository,
        topdown=True,
        followlinks=False,
    ):
        directories[:] = [
            directory
            for directory in directories
            if directory.lower() not in IGNORED_DIRECTORIES
            and not (Path(root) / directory).is_symlink()
        ]

        for filename in files:
            file_path = Path(root) / filename

            if file_path.is_symlink() or not file_path.is_file():
                continue

            try:
                relative_path = file_path.relative_to(repository).as_posix()
            except ValueError:
                continue

            permission = check_file_write_permission(relative_path)

            if not permission["allowed"]:
                continue

            discovered.append(relative_path)

            if len(discovered) >= MAX_DISCOVERED_FILES:
                return sorted(discovered)

    return sorted(discovered)


def safe_write_file(file_path: str, content: str) -> dict:
    """Write a file only after path and secret checks."""

    permission = check_file_write_permission(file_path)

    if not permission["allowed"]:
        return {
            "success": False,
            "error": permission["reason"],
        }

    if not isinstance(content, str):
        return {
            "success": False,
            "error": "File content must be a string.",
        }

    secret_check = scan_for_secrets(content)

    if secret_check["has_secrets"]:
        return {
            "success": False,
            "error": "Blocked write containing potential secrets.",
        }

    try:
        destination = Path(file_path)

        if destination.is_symlink():
            return {
                "success": False,
                "error": "Symbolic-link writes are forbidden.",
            }

        destination.parent.mkdir(parents=True, exist_ok=True)

        with destination.open("w", encoding="utf-8") as file:
            file.write(content)

        return {
            "success": True,
            "file_path": str(destination),
        }

    except OSError as error:
        return {
            "success": False,
            "error": f"File write failed: {error}",
        }