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
