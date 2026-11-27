# CodePilot — 36-Hour Implementation Roadmap

---

## 1. Hour-by-Hour Schedule Across 9 Phases

| Hours | Phase | Member 1 (Frontend) | Member 2 (Backend/DB) | Member 3 (Agent/LLM) | Member 4 (Security/Tests) |
| :--- | :--- | :--- | :--- | :--- | :--- |
| **0–2** | **Phase 1: Core Project Foundation** | Scaffold Vite + React + TS + Tailwind + Lucide shell. | Scaffold FastAPI, Pydantic schemas, SQLite WAL init. | Define `LLMProvider` & FSM state/tool Pydantic models. | Create `docker/sandbox.Dockerfile`, `.env.example`, `LICENSE`, `.gitignore`. |
| **2–6** | **Phase 1–2: Skeleton & Contracts** | Build dark layout shell, 8-route nav, top bar & global Kill Switch UI stub. | Implement `/health`, `/runs` POST/GET, `/demo/scenarios`, SSE stub. | Build FSM runner loop + `MockLLMProvider` interface skeleton. | Implement `SecretRedactor`, `PolicyGate` path/symlink checks & `SandboxBackend`. |
| **6–12** | **Phase 2–3: Agent & Repo Tools** | Build Overview, New Task (with 3 demo presets), and Live Monitor pages against fixtures. | Wire SSE broadcaster, `run_events`, `tool_calls`, `patches` persistence. | Implement `list_directory`, `search_code`, `read_file`, `submit_plan`, `apply_file_edit`, `git_status_diff`. | Build 3 Git-initialized `demo_repos/` + unit tests for `PolicyGate` & redaction. |
| **12–16** | **Phase 4: Automated Test Execution** | Build Execution Timeline & Automated Test Results pages. | Wire `/timeline`, `/tests`, `/diff` endpoints & workspace cloning lifecycle. | Integrate `run_tests` tool into FSM (`INSPECT_REPO` baseline + `RUN_TESTS`). | Harden Docker `--network=none` execution + automatic subprocess fallback + pytest parsers. |
| **16–20** | **Phase 5: Failure Recovery & Verification** | Build Code Diff Viewer + PR Approval banner UI. | Persist multi-attempt patches & test phases cleanly. | Implement `ANALYZE_FAILURE`, `revert_file_edit`, `max_retries=3`, `FINAL_VERIFY` gate, and full `MockLLMProvider` loops. | Write E2E `pytest` suites verifying all 3 demo repos (including recovery on Scenario 2). |
| **20–24** | **Phase 6: Dashboard Integration** | Connect all 8 views to live FastAPI REST + SSE endpoints; polish responsive layout. | Implement optional GitHub REST issue fetch & approval-gated `approve-pr` / `reject-pr`. | Integrate live `GeminiProvider` structured tool calling & token/call budget tracking. | Test live SSE reconnection, UI flows (`Vitest`), and Gemini error/timeout handling. |
| **24–28** | **Phase 7: Security & Kill Switch** | Wire Audit Trail & Security/Kill Switch pages to live backend. | Implement `/security/status`, `/security/kill-switch`, `/runs/{id}/cancel`, `/audit-logs`. | Ensure immediate `ABORTED_KILL_SWITCH` preemption & untrusted-data XML/tag isolation. | Enforce container `docker kill` on cancel, audit all policy blocks & budget overflows. |
| **28–32** | **Phase 8: Trap Pack Testing** | Fix UI edge cases, error states, and diff formatting bugs. | Fix API error codes, validation edges, and concurrency issues. | Fix Gemini/Mock edge cases discovered in adversarial tests. | Execute all 11 Trap Pack scenarios & record actual observed results. |
| **32–36** | **Phase 9: Docs & Demo Recording** | Final polish & screen capture of UI walkthrough. | Verify fresh-clone <15-min setup on clean folder. | Export clean execution trace artifacts to `docs/traces/`. | Run final `pytest` + `Vitest`, audit repo for zero secrets, edit 3-min demo video. |

---

## 2. Explicit Descope & Fallback Triggers

To guarantee a working, verified end-to-end MVP by Hour 36:
1. **Trigger at Hour 16 (Sandbox Friction):** If host Docker permissions block container spawning on the team's laptops, immediately standardize on the `RESTRICTED_SUBPROCESS` backend (isolated temp workspace, stripped environment variables, allowlisted test binaries, 90s hard timeout) so agent development continues uninterrupted, then fix Docker in parallel during Hours 24–28.
2. **Trigger at Hour 22 (GitHub API Delays):** If GitHub PAT/branch push testing slows down, keep PR creation scoped to verified local branch + downloadable `.patch` file while preserving the `AWAITING_PR_APPROVAL` human gate state.
3. **Trigger at Hour 26 (UI Bandwidth):** If any secondary dashboard pages lag behind schedule, merge Live Monitor + Timeline + Test Results into tabs inside a single Run Detail page so all data remains cleanly inspectable without delaying Trap Pack hardening.
