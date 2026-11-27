from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import PullRequest
from backend.app.services.github_service import fetch_repo_info, fetch_issue_details

router = APIRouter(prefix="/github", tags=["GitHub"])

@router.get("/pull-requests")
def list_pull_requests(db: Session = Depends(get_db)):
    return db.query(PullRequest).order_by(PullRequest.id.desc()).all()

@router.get("/repo")
def get_repository_details(repo_url: str = Query(..., description="Full GitHub repository URL")):
    try:
        return fetch_repo_info(repo_url)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

@router.get("/issue")
def get_github_issue(repo_url: str = Query(..., description="Full GitHub repository URL"), issue_number: int = Query(...)):
    try:
        return fetch_issue_details(repo_url, issue_number)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))
