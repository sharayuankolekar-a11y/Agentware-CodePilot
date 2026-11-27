from pydantic import BaseModel
from typing import Optional, List

class TaskCreate(BaseModel):
    issue_title: str
    issue_description: Optional[str] = ""
    repository_url: str

class AgentProgressUpdate(BaseModel):
    task_id: str
    stage: str = "Execution"
    status: str
    message: str

class TestSummary(BaseModel):
    total_tests: Optional[int] = 0
    passed: int
    failed: int

class AgentCompletePayload(BaseModel):
    task_id: str
    status: str = "completed"
    affected_files: Optional[List[str]] = []
    test_results: Optional[TestSummary] = None
    pull_request_url: Optional[str] = None
    pr_number: Optional[int] = 0
    branch_name: Optional[str] = "fix/automated-patch"

class SecurityAlertCreate(BaseModel):
    task_id: str
    alert_type: str
    severity: str
    description: str
