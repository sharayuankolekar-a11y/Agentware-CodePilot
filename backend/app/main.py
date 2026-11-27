from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from backend.app.database import engine, Base
from backend.app import models
from backend.app.api.routes import tasks, agent, github, monitoring

Base.metadata.create_all(bind=engine)

app = FastAPI(title="CodePilot Backend API (Member 2)")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.include_router(tasks.router, prefix="/api")
app.include_router(agent.router, prefix="/api")
app.include_router(github.router, prefix="/api")
app.include_router(monitoring.router, prefix="/api")

@app.get("/")
def root():
    return {"message": "CodePilot Member 2 Backend & SQLite DB live on Port 5000"}

@app.get("/health")
def health():
    return {"status": "ok"}
