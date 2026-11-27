from security.permission_manager import check_pr_policy


def prepare_pull_request(task_id: str, branch_name: str, repo_url: str, auto_merge: bool = False) -> dict:
    policy = check_pr_policy(auto_merge_requested=auto_merge)
    if not policy["allowed"]:
        return {"success": False, "error": policy["reason"]}
    clean_url = repo_url.rstrip("/")
    pr_url = f"{clean_url}/pull/1" if "github.com" in repo_url else "https://github.com"
    return {
        "success": True,
        "pr_number": 1,
        "pr_url": pr_url,
        "branch_name": branch_name,
        "requires_human_approval": True,
    }
