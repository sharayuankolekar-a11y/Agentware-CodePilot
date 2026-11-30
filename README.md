# CodePilot — Autonomous Software Engineering Agent

**Track:** Autonomous Software Engineering (`AGENTWARE 2026`)  
**License:** MIT

CodePilot is a sandboxed, deterministic Finite State Machine (FSM) coding agent that ingests a bug report or GitHub issue, localizes the root cause, authors minimal code patches, runs automated tests inside an isolated workspace, self-corrects within strict retry budgets, and writes a complete auditable execution trace—with **zero human intervention** during execution.

---

## 1. Quickstart (< 15 Minutes)

### Prerequisites
- **Docker & Docker Compose** (Docker Desktop on Windows/macOS, or Docker Engine on Linux)
- **Git**

### Step 1: Clone & Configure Environment
```bash
git clone https://github.com
cd Agentware-CodePilot
cp .env.example .env
```

### Step 2: Add API Keys (`.env`)

| Variable | Required? | Tier / Source | Purpose |
| :--- | :--- | :--- | :--- |
| `GEMINI_API_KEY` | **Required** (for live LLM reasoning) | **Free Tier** or Paid Tier via [Google AI Studio](https://google.com) | Powers root-cause analysis and patch synthesis. *(Leave blank to run in deterministic local sandbox/mock mode without external credentials.)* |
| `GITHUB_TOKEN` | **Optional** | Free Personal Access Token (`repo` scope) | Required only if opening live Pull Requests on remote GitHub repositories. |

### Step 3: Start Backend & Frontend
```bash
docker compose up -d --build
```
- **Live Control Plane UI:** `http://localhost:3000`
- **Backend API & Swagger Docs:** `http://localhost:5000/docs`

---

## 2. How to Run & Watch an Unattended Task

### Option A: Zero-Credential Local Sandbox Run (Recommended for Judges)
1. Open **`http://localhost:3000`** in your browser.
2. Submit a task targeting a local sandbox repository (e.g., `local://demo-pricing-calc` with issue *"Fix $100 tier boundary discount logic"*).
3. **Hands off the keyboard:** CodePilot autonomously progresses through its 6-stage FSM (`INGESTING` -> `INVESTIGATOR` -> `ANALYZER` -> `MODIFIER` -> `TESTING` -> `VERIFIER`), self-healing if tests fail (up to `MAX_RETRIES=3`).
4. **Emergency Kill Switch:** Click **Kill Switch** in the UI at any moment (or call `POST /api/tasks/{task_id}/kill`) to immediately halt subprocesses and abort the run safely.

### Option B: Inspect Execution Receipts (`traces/`)
Every completed or aborted run writes a structured trace receipt into `traces/` recording:
- Sanitized inputs and state-by-state transitions
- Exact tools invoked, files read/modified, and `pytest` results
- Any blocked security violations or Kill Switch events

---

## 3. Run Automated Tests & Security Trap Pack

Verify code-enforced guardrails (path traversal jail, command injection filter, secret redaction, and Kill Switch enforcement) with:
```bash
docker run --rm -v "\$(pwd):/repo" -w /repo -e PYTHONPATH=/repo codepilot-backend sh -c "pip install -q pytest httpx && pytest tests/ -v"
```

---

## 4. Repository Anatomy & Documentation
- [`AGENT.md`](./AGENT.md) — FSM architecture, registered tools, least-privilege permissions, and track details.
- [`SAFETY.md`](./SAFETY.md) — Code-enforced guardrails (`security/`), Kill Switch design, and audit logging.
- [`traces/`](./traces/) — Structured end-to-end execution logs from real runs.
- [`tests/`](./tests/) — Automated API tests and the adversarial **Trap Pack**.
- [`.agentware.toml`](./.agentware.toml) — Submission metadata and track configuration.

---

## 5. Honest Limitations
- **Single-Repository Scope:** Designed for single-repo bug fixes and feature patches; multi-repo coordinated migrations are out of scope.
- **External Service Dependencies:** Target repositories that require live external infrastructure (e.g., unmocked remote databases or proprietary cloud APIs) during test execution may fail verification in the local sandbox.
- **Human-Gated PR Merge:** CodePilot never force-pushes to `main` or auto-merges Pull Requests; final merge approval always remains with a human reviewer.
