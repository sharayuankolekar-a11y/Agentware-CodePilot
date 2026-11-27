# CodePilot — Final Submission Checklist (AGENTWARE 2026)

> **Target:** A stranger must be able to clone and run CodePilot locally end-to-end in **under 15 minutes**.

---

## 1. Repository & Legal Readiness
- [ ] Public GitHub repository is accessible and clean.
- [ ] `LICENSE` file (`MIT` or `Apache-2.0`) present at repository root.
- [ ] `.gitignore` excludes `.env`, `*.db`, `*.db-wal`, `node_modules/`, `.venv/`, `__pycache__/`, and temporary workspaces.
- [ ] Zero real API keys, tokens, or personal credentials committed in Git history.

## 2. Documentation & Environment Setup
- [ ] Root `README.md` clearly explains CodePilot's architecture, safety boundaries, and 15-minute quickstart.
- [ ] `.env.example` lists all supported variables (`GEMINI_API_KEY`, `GITHUB_TOKEN`, `CODEPILOT_SANDBOX_MODE`, budget defaults) with safe placeholders.
- [ ] Local demo environment (`demo_repos/`) works out-of-the-box with `MockLLMProvider` and zero GitHub credentials.
- [ ] Fresh installation verified on a clean folder/machine from clone to first verified patch in `< 15 minutes`.

## 3. Verification, Traces & Security Evidence
- [ ] Full `pytest` suite passes after final commit with zero skipped security/verification assertions.
- [ ] Full `Vitest` + `npm run build` passes cleanly in `frontend/`.
- [ ] Real execution trace exports (including Scenario 2 failure-recovery trace) saved under `docs/traces/` with secrets verified absent.
- [ ] Trap Pack readiness matrix executed against final build and actual results documented honestly (zero fabricated results).
- [ ] Safety features demonstrated and verified: prompt injection blocking, sandbox isolation, secret redaction, kill switch abort, and human PR approval gate.

## 4. Three-Minute Demo Video Plan
- [ ] **`0:00 – 0:30` Vision & Architecture:** Explain why CodePilot is a state-machine engineering agent (not a chatbot), highlighting the strict verification gate and sandbox.
- [ ] **`0:30 – 1:45` Live End-to-End Repair + Recovery:** Launch Scenario 2 (`demo-pricing-calc`), watch live SSE FSM transitions (`INSPECT` -> `LOCALIZE` -> `PLAN` -> `EDIT` -> `RUN_TESTS` fail -> `ANALYZE_FAILURE` -> recovery -> `FINAL_VERIFY` pass), inspect diff and test comparison.
- [ ] **`1:45 – 2:30` Hostile Security & Kill Switch:** Trigger a prompt injection / secret access trap showing `PolicyGate` block + `Audit Trail`, then trigger live Kill Switch abort mid-run.
- [ ] **`2:30 – 3:00` Human PR Gate & Summary:** Show `AWAITING_PR_APPROVAL` human gate, Trap Pack results summary, and <15-minute quickstart note.
