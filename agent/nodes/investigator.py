from agent.tools.filesystem_tools import list_repo_files

def run_investigator(state: dict) -> dict:
    files = list_repo_files(state.get("repository_path", "/workspace/repo"))
    return {
        "discovered_files": files,
        "summary": f"Repository scanned: {len(files)} authorized files discovered"
    }
import re
from pathlib import Path

from agent.tools.filesystem_tools import list_repo_files


MAX_AFFECTED_FILES = 10
MAX_FILE_SIZE = 100_000
MAX_TOTAL_CONTENT = 300_000

SUPPORTED_EXTENSIONS = {
    ".py", ".js", ".jsx", ".ts", ".tsx",
    ".java", ".go", ".rs", ".cpp", ".c",
    ".h", ".cs", ".php", ".rb", ".swift",
}

IGNORED_NAME_PARTS = {
    "readme", "license", "changelog", "contributing",
    "requirements", "lock", "migration",
}


def extract_keywords(text: str) -> set[str]:
    words = re.findall(r"[a-zA-Z_][a-zA-Z0-9_]{2,}", text.lower())

    ignored = {
        "the", "and", "for", "with", "from", "this",
        "that", "should", "would", "could", "when",
        "where", "what", "which", "there", "their",
        "have", "has", "into", "then", "than",
        "issue", "error", "bug", "please", "code",
        "fix", "using", "used",
    }

    return {word for word in words if word not in ignored}


def score_file(file_path: str, keywords: set[str]) -> int:
    path = Path(file_path)
    filename = path.stem.lower()
    parts = [part.lower() for part in path.parts]

    score = 0

    for keyword in keywords:
        if keyword in filename:
            score += 5

        if keyword in parts:
            score += 3

    if path.suffix.lower() in SUPPORTED_EXTENSIONS:
        score += 2

    if "test" in filename or "tests" in parts:
        score += 1

    if any(part in {"docs", "documentation"} for part in parts):
        score -= 2

    if any(part in IGNORED_NAME_PARTS for part in [filename]):
        score -= 10

    if filename == "__init__":
        score -= 5

    return score


def run_investigator(state: dict) -> dict:
    """Discover relevant source files and safely collect their contents."""

    repository_path = state.get("repository_path")

    if not isinstance(repository_path, str) or not repository_path.strip():
        return {
            "success": False,
            "discovered_files": [],
            "affected_files": [],
            "file_contents": {},
            "errors": ["Repository path is missing or invalid."],
            "summary": "Repository investigation blocked.",
        }

    repository = Path(repository_path).resolve()

    if not repository.is_dir() or repository.is_symlink():
        return {
            "success": False,
            "discovered_files": [],
            "affected_files": [],
            "file_contents": {},
            "errors": ["Repository directory does not exist or is unsafe."],
            "summary": "Repository investigation blocked.",
        }

    discovered_files = list_repo_files(str(repository))

    if not discovered_files:
        return {
            "success": False,
            "discovered_files": [],
            "affected_files": [],
            "file_contents": {},
            "errors": ["No authorized repository files were discovered."],
            "summary": "Repository investigation found no files.",
        }

    issue_text = (
        str(state.get("issue_title", ""))
        + " "
        + str(state.get("issue_description", ""))
    )

    keywords = extract_keywords(issue_text)

    ranked_files = sorted(
        discovered_files,
        key=lambda file: score_file(file, keywords),
        reverse=True,
    )

    affected_files = [
        file
        for file in ranked_files[:MAX_AFFECTED_FILES]
        if score_file(file, keywords) > 0
    ]

    file_contents = {}
    total_content_size = 0
    errors = []

    for relative_path in affected_files:
        target = repository / relative_path

        try:
            if target.is_symlink() or not target.is_file():
                continue

            resolved = target.resolve()

            if not resolved.is_relative_to(repository):
                continue

            size = resolved.stat().st_size

            if size > MAX_FILE_SIZE:
                errors.append(f"Skipped oversized file: {relative_path}")
                continue

            if total_content_size + size > MAX_TOTAL_CONTENT:
                errors.append("Maximum investigation content limit reached.")
                break

            content = resolved.read_text(encoding="utf-8")

            file_contents[relative_path] = content
            total_content_size += len(content.encode("utf-8"))

        except (OSError, UnicodeError) as error:
            errors.append(
                f"Could not read {relative_path}: {type(error).__name__}"
            )

    actual_affected_files = list(file_contents.keys())

    success = bool(actual_affected_files)

    return {
        "success": success,
        "discovered_files": discovered_files,
        "affected_files": actual_affected_files,
        "file_contents": file_contents,
        "errors": errors,
        "summary": (
            f"Repository scanned: {len(discovered_files)} files discovered; "
            f"{len(actual_affected_files)} relevant files inspected."
        ),
    }