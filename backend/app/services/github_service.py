import os
from github import Github, GithubException

def get_github_client() -> Github:
    token = os.getenv("GITHUB_TOKEN")
    if not token or token == "your_github_token_here":
        return Github()
    return Github(token)

def parse_repo_name(repo_url: str) -> str:
    cleaned = repo_url.rstrip("/").replace(".git", "")
    parts = cleaned.split("://github.com")
    if len(parts) < 2 or not parts[1]:
        raise ValueError("Invalid GitHub repository URL")
    return parts[1]

def fetch_repo_info(repo_url: str) -> dict:
    try:
        g = get_github_client()
        repo_name = parse_repo_name(repo_url)
        repo = g.get_repo(repo_name)
        return {
            "full_name": repo.full_name,
            "description": repo.description,
            "default_branch": repo.default_branch,
            "open_issues": repo.open_issues_count,
            "language": repo.language,
        }
    except GithubException as e:
        msg = e.data.get("message", str(e)) if isinstance(e.data, dict) else str(e)
        raise ValueError(f"GitHub API error: {msg}")

def fetch_issue_details(repo_url: str, issue_number: int) -> dict:
    try:
        g = get_github_client()
        repo_name = parse_repo_name(repo_url)
        repo = g.get_repo(repo_name)
        issue = repo.get_issue(number=issue_number)
        return {
            "issue_number": issue.number,
            "title": issue.title,
            "body": issue.body or "",
            "state": issue.state,
            "html_url": issue.html_url,
        }
    except GithubException as e:
        msg = e.data.get("message", str(e)) if isinstance(e.data, dict) else str(e)
        raise ValueError(f"GitHub Issue error: {msg}")
