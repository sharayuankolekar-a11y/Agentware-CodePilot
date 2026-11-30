from typing import TypedDict, List, Dict, Any

class AgentState(TypedDict, total=False):
    task_id: str
    issue_title: str
    issue_description: str
    repository_url: str
    repository_path: str
    discovered_files: List[str]
    target_file: str
    analysis: str
    affected_files: List[str]
    test_results: Dict[str, Any]
    pull_request_url: str
    status: str
from typing import TypedDict, List, Dict, Any


class AIAnalysis(TypedDict, total=False):
    root_cause: str
    fix_strategy: str


class AnalysisResult(TypedDict, total=False):
    ai_analysis: AIAnalysis


class AgentState(TypedDict, total=False):
    # Task information
    task_id: str
    issue_title: str
    issue_description: str
    repository_url: str
    repository_path: str

    # Investigation
    discovered_files: List[str]
    affected_files: List[str]
    file_contents: Dict[str, str]

    # Analysis
    target_file: str
    analysis: AnalysisResult

    # Modification
    workspace_path: str
    changes: List[Dict[str, Any]]

    # Testing
    test_results: Dict[str, Any]

    # Verification
    verification: Dict[str, Any]
    pull_request_url: str

    # Recovery
    retry_count: int
    max_retries: int

    # Execution
    plan: List[Dict[str, Any]]
    status: str
    errors: List[str]

    # Controlled testing
    mock_patch: Dict[str, Any]