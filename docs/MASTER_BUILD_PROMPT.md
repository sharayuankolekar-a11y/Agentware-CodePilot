# CodePilot — MASTER BUILD PROMPT (Use After Official Kickoff)

> **Usage:** Copy and paste the prompt below to Antigravity immediately once the official AGENTWARE 2026 hackathon window opens.

---

```text
You are building CODEPILOT for AGENTWARE 2026 (Developer Workflow Track). The official 36-hour hackathon implementation window has begun.

Read all planning documents in `docs/` first (`PROJECT_OVERVIEW.md`, `SYSTEM_ARCHITECTURE.md`, `AGENT_WORKFLOW.md`, `SECURITY_DESIGN.md`, `DATABASE_SCHEMA.md`, `API_SPECIFICATION.md`, `UI_WIREFRAMES.md`, `TESTING_STRATEGY.md`, `TRAP_PACK_PREPARATION.md`, and `SUBMISSION_CHECKLIST.md`) and implement the complete, reliable MVP from scratch in this repository, then run all tests, fix any errors, and verify the full application end-to-end.

NON-NEGOTIABLE ENGINEERING RULES:
1. Build a genuinely autonomous tool-using engineering agent—never fake success, never pre-bake passing outputs, and never allow the FSM to reach `COMPLETED_VERIFIED` unless `FINAL_VERIFY` independently confirms a non-empty valid `git diff`, zero secret leaks, zero unauthorized file modifications, and passing tests (`exit_code == 0`, `passed >= 1`) executed in the sandbox after the final edit.
2. Enforce strict security boundaries: no arbitrary shell tool, untrusted data delimiter wrapping for issues/READMEs/code/logs, `realpath` workspace containment + symlink blocking, `SecretRedactor` before SQLite/SSE/LLM persistence, isolated Docker `--network=none` test execution (with clean automatic `RESTRICTED_SUBPROCESS` fallback if Docker daemon is unavailable), global & per-run Kill Switch, resource/LLM budgets (`max_retries=3`, `max_llm_calls=16`, `max_tokens=80000`, `test_timeout=90s`, `run_timeout=300s`), append-only `audit_logs`, and human-gated optional GitHub PR creation (`AWAITING_PR_APPROVAL`).
3. Ensure zero-credential local demoability: the 3 local Git-initialized repositories under `demo_repos/` must execute genuinely end-to-end using `MockLLMProvider` (which reads real files, applies real edits, runs real `pytest`, and demonstrates genuine failure recovery on Scenario 2) as well as `GeminiProvider` when `GEMINI_API_KEY` is provided.
4. Keep the implementation clean, modular, and under-15-minute runnable by a stranger (`README.md` + `.env.example` + `LICENSE`).

IMPLEMENTATION SCOPE:
1. Root project files: `LICENSE` (MIT), `.gitignore`, `.env.example`, `docker/sandbox.Dockerfile`, and updated `README.md` with exact quickstart instructions.
2. Backend (`backend/`):
   - FastAPI + Pydantic v2 + SQLite WAL mode implementing all tables in `docs/DATABASE_SCHEMA.md` and all `/api/v1` + SSE endpoints in `docs/API_SPECIFICATION.md`.
   - `LLMProvider` abstraction + `GeminiProvider` (`google-genai` structured tool calling) + genuine tool-executing `MockLLMProvider`.
   - Custom Finite State Machine orchestrator (`INGEST_ISSUE` -> `INSPECT_REPO` -> `LOCALIZE_BUG` -> `PLAN_REPAIR` -> `APPLY_PATCH` -> `RUN_TESTS` -> `ANALYZE_FAILURE` -> `FINAL_VERIFY` -> `AWAITING_PR_APPROVAL` -> `CREATE_PR` -> `COMPLETED_VERIFIED` / `FAILED_SAFE` / `ABORTED_KILL_SWITCH`).
   - All 9 strict typed tools (`list_directory`, `search_code`, `read_file`, `git_status_diff`, `submit_plan`, `apply_file_edit`, `revert_file_edit`, `run_tests`, `submit_final_report`) wrapped by `PolicyGate`, `SecretRedactor`, and `SandboxBackend`.
   - Approval-gated GitHub REST adapter (`httpx`).
3. Local Demo Repos (`demo_repos/`):
   - `demo-user-validator`: empty/whitespace email validation bug + pytest suite.
   - `demo-pricing-calc`: `$100` boundary `>` vs `>=` bug + zero-quantity edge case specifically structured to showcase 1 real failure recovery cycle.
   - `demo-config-loader`: missing `FileNotFoundError`/`JSONDecodeError` handling bug + pytest suite.
4. Frontend (`frontend/`):
   - React + TypeScript + Vite + Tailwind CSS + Lucide icons matching `docs/UI_WIREFRAMES.md` (charcoal dark theme `#0B0D12`/`#13161F`, subtle blue/purple accents, persistent Global Kill Switch & sandbox mode header).
   - All 8 required views: Overview Dashboard, New Task Submission (with 1-click demo presets), Live Agent Monitoring (SSE + FSM stepper + budget meters), Execution Timeline, Code Diff Viewer (with PR Approval/Decline controls), Automated Test Results, Execution Audit Trail, and Security & Kill Switch Controls.
5. Automated Tests (`tests/` & `frontend/`):
   - Comprehensive `pytest` suite covering FSM transitions, tool contracts, security controls, API endpoints, all 3 end-to-end local demo runs, and all 11 Trap Pack adversarial scenarios in `docs/TRAP_PACK_PREPARATION.md`.
   - `Vitest` suite covering dashboard state, diff rendering, kill switch, and approval controls.

MANDATORY VERIFICATION BEFORE REPORTING DONE:
1. Run `pytest` across the entire backend, end-to-end local demos, and all 11 Trap Pack simulations. Fix every failure.
2. Run `npm test` (Vitest) and `npm run build` in `frontend/`. Fix every error or TypeScript issue.
3. Boot the backend and verify live API + SSE + SQLite persistence + Kill Switch + Diff + Audit Trail behavior against a real local demo run.
4. Update `docs/TRAP_PACK_PREPARATION.md` with honest observed outcomes and export sample redacted trace artifacts under `docs/traces/`.
5. Report only verified file paths, commands actually run, and exact observed test counts.
```
