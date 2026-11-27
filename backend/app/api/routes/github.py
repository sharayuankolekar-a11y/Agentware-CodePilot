from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session
from backend.app.database import get_db
from backend.app.models import PullRequest

router = APIRouter(prefix="/github", tags=["GitHub"])

@router.get("/pull-requests")
def list_pull_requests(db: Session = Depends(get_db)):
    return db.query(PullRequest).order_by(PullRequest.id.desc()).all()
