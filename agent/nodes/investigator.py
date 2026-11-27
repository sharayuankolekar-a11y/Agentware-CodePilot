from agent.tools.filesystem_tools import list_repo_files

def run_investigator(state: dict) -> dict:
    files = list_repo_files(state.get("repository_path", "/workspace/repo"))
    return {
        "discovered_files": files,
        "summary": f"Repository scanned: {len(files)} authorized files discovered"
    }
