import os
import shutil
import subprocess
from pathlib import Path
from agent.tools.filesystem_tools import list_repo_files


def _clone_if_github(repo_url: str, task_id: str, fallback_path: str) -> str:
    clean_url = (repo_url or "").strip()
    if clean_url.startswith(("https://github.com", "http://github.com")):
        target_dir = Path("/tmp/codepilot_workspaces") / task_id
        if target_dir.exists():
            shutil.rmtree(target_dir, ignore_errors=True)
        target_dir.parent.mkdir(parents=True, exist_ok=True)
        res = subprocess.run(
            ["git", "clone", "--depth", "1", clean_url, str(target_dir)],
            capture_output=True,
            text=True,
            timeout=30,
        )
        if res.returncode == 0 and target_dir.exists():
            return str(target_dir)
    if clean_url.startswith("local://"):
        local_name = clean_url.replace("local://", "").replace("demo-", "")
        candidate = Path("demo_repositories") / local_name
        if candidate.exists():
            return str(candidate.resolve())
    return fallback_path


def run_investigator(state: dict) -> dict:
    task_id = str(state.get("task_id") or "TASK-001")
    repo_url = state.get("repository_url", "")
    repo_path = _clone_if_github(repo_url, task_id, state.get("repository_path", "/workspace/repo"))
    files = list_repo_files(repo_path)
    return {
        "repository_path": repo_path,
        "discovered_files": files,
        "summary": f"Repository scanned ({len(files)} authorized files discovered): {', '.join(files[:6])}",
    }
