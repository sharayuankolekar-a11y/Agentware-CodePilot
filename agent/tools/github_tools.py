
import os
import re
import subprocess
from urllib.parse import urlparse

from dotenv import load_dotenv
from github import Github, GithubException

from security.permission_manager import check_pr_policy


load_dotenv()


def _is_valid_branch_name(branch_name: str) -> bool:
    """Validate a Git branch name without contacting GitHub."""
    if not isinstance(branch_name, str) or not branch_name or len(branch_name) > 200:
        return False

    try:
        result = subprocess.run(
            ["git", "check-ref-format", "--branch", branch_name],
            capture_output=True,
            text=True,
            timeout=5,
            shell=False,
        )
        return result.returncode == 0

    except (subprocess.SubprocessError, FileNotFoundError):
        return False


def _parse_github_repo(repo_url: str) -> tuple[str, str]:
    """Validate and extract owner/repository from a GitHub HTTPS URL."""
    if not isinstance(repo_url, str):
        raise ValueError("Invalid GitHub repository URL.")

    parsed = urlparse(repo_url)

    if (
        parsed.scheme != "https"
        or parsed.hostname != "github.com"
        or parsed.port is not None
        or parsed.username is not None
        or parsed.password is not None
        or parsed.query
        or parsed.fragment
    ):
        raise ValueError("Only valid HTTPS GitHub repository URLs are permitted.")

    parts = parsed.path.strip("/").removesuffix(".git").split("/")

    if len(parts) != 2:
        raise ValueError("Invalid GitHub repository URL.")

    owner, repo = parts

    if not all(
        re.fullmatch(r"[A-Za-z0-9_.-]+", part)
        for part in (owner, repo)
    ):
        raise ValueError("Invalid GitHub repository name.")

    return owner, repo


def prepare_pull_request(
    task_id: str,
    branch_name: str,
    repo_url: str,
    auto_merge: bool = False,
    title: str = "",
    body: str = "",
    base_branch: str = "main",
) -> dict:
    """
    Create a real GitHub pull request from an already-published feature branch.

    This function does not create branches, commit files, push code, or merge PRs.
    """

    # Enforce security policy first.
    policy = check_pr_policy(auto_merge_requested=auto_merge)

    if not policy["allowed"]:
        return {
            "success": False,
            "error": policy["reason"],
        }

    # Validate task ID.
    if (
        not isinstance(task_id, str)
        or not re.fullmatch(r"[A-Za-z0-9_-]{1,80}", task_id)
    ):
        return {
            "success": False,
            "error": "Invalid task ID.",
        }

    # Validate feature branch locally before making API requests.
    if not _is_valid_branch_name(branch_name):
        return {
            "success": False,
            "error": "Invalid branch name.",
        }

    # Validate base branch.
    if not _is_valid_branch_name(base_branch):
        return {
            "success": False,
            "error": "Invalid base branch.",
        }

    if branch_name == base_branch:
        return {
            "success": False,
            "error": "Feature branch cannot equal base branch.",
        }

    # Validate repository URL before authentication.
    try:
        owner, repo_name = _parse_github_repo(repo_url)
    except ValueError as exc:
        return {
            "success": False,
            "error": str(exc),
        }

    # Validate title and body.
    if not isinstance(title, str) or not isinstance(body, str):
        return {
            "success": False,
            "error": "PR title and body must be strings.",
        }

    if len(title) > 256 or len(body) > 10000:
        return {
            "success": False,
            "error": "PR title or body exceeds the permitted length.",
        }

    # Read credentials without exposing them.
    token = os.getenv("GITHUB_TOKEN")

    if not token:
        return {
            "success": False,
            "error": "GITHUB_TOKEN is not configured.",
        }

    github = None

    try:
        github = Github(token, timeout=15)

        repository = github.get_repo(f"{owner}/{repo_name}")

        # Confirm both branches exist remotely.
        repository.get_branch(base_branch)
        repository.get_branch(branch_name)

        pr_title = title.strip() or f"CodePilot: {task_id}"

        pr_body = body.strip() or (
            f"Automated changes prepared by CodePilot for task `{task_id}`.\n\n"
            "Please review the implementation and test results before merging.\n\n"
            "**Human approval required. Auto-merge is disabled.**"
        )

        # Prevent duplicate open pull requests.
        existing_prs = repository.get_pulls(
            state="open",
            head=f"{owner}:{branch_name}",
            base=base_branch,
        )

        for existing_pr in existing_prs:
            return {
                "success": True,
                "created": False,
                "pr_number": existing_pr.number,
                "pr_url": existing_pr.html_url,
                "branch_name": branch_name,
                "requires_human_approval": True,
                "auto_merge": False,
                "message": "An open pull request already exists.",
            }

        # Create the actual GitHub pull request.
        pull_request = repository.create_pull(
            title=pr_title,
            body=pr_body,
            head=branch_name,
            base=base_branch,
        )

        return {
            "success": True,
            "created": True,
            "pr_number": pull_request.number,
            "pr_url": pull_request.html_url,
            "branch_name": branch_name,
            "requires_human_approval": True,
            "auto_merge": False,
        }

    except GithubException as exc:
        return {
            "success": False,
            "error": f"GitHub API error: {exc.status}",
        }

    except Exception as exc:
        return {
            "success": False,
            "error": f"Pull request creation failed: {type(exc).__name__}",
        }

    finally:
        if github is not None:
            github.close()