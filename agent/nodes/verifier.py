from agent.tools.github_tools import prepare_pull_request


def run_verifier(state: dict) -> dict:
    test_res = state.get("test_results", {})
    if test_res.get("failed", 0) > 0:
        return {"verified": False, "status": "Failed", "reason": "One or more tests failed"}

    task_slug = state["task_id"].lower()
    pr = prepare_pull_request(
        task_id=state["task_id"],
        branch_name=f"fix/{task_slug}",
        repo_url=state.get("repository_url", ""), repo_path=state.get("repository_path", ""), issue_title=state.get("issue_title", ""),
        auto_merge=False,
    )
    return {
        "verified": True,
        "status": "completed",
        "pull_request_url": pr.get("pr_url"),
        "pr_number": pr.get("pr_number", 1),
        "branch_name": pr.get("branch_name"),
    }
