# CodePilot — Team Roles, Ownership & Collaboration Protocol

---

## 1. Team of Four Allocation

| Member | Role | Module Ownership | Upstream Dependencies | Downstream Consumers |
| :--- | :--- | :--- | :--- | :--- |
| **Member 1** | **Frontend, Dashboard & Integration** | `frontend/` (React, TypeScript, Vite, Tailwind, Lucide, 8 dashboard views, SSE hook, diff renderer, API client, Vitest UI tests) | Member 2's OpenAPI spec & SSE event schemas | Judges & Demo Video |
| **Member 2** | **Backend APIs, Database & GitHub Integration** | `backend/app/api/`, `backend/app/db/`, `backend/app/services/github.py`, `backend/app/services/sse.py`, `backend/app/services/run_manager.py` | Shared Pydantic schemas (frozen at Hour 4) | Member 1 (REST/SSE), Member 3 (persistence callbacks) |
| **Member 3** | **AI Agent Core, Reasoning & Tools** | `backend/app/agent/` (FSM, planner, failure analyzer, verifier), `backend/app/llm/` (Interface, Gemini, MockLLM), `backend/app/tools/` | Member 2's DB event writer, Member 4's `PolicyGate` & `SandboxBackend` | Member 2 (run outcomes), Member 1 (timeline/diff payloads) |
| **Member 4** | **Testing, Security, Sandbox & Audit** | `backend/app/security/` (PolicyGate, SecretRedactor, KillSwitch, Docker/Subprocess Sandbox), `backend/app/audit/`, `demo_repos/`, `tests/` (pytest + Trap Pack) | None — defines security & sandbox interfaces first | Member 3 (wraps every tool), Member 2 (security/audit endpoints) |

---

## 2. Shared Contract Governance

1. **Contract Freeze at Hour 4:** All four members review and lock `backend/app/schemas/` (API payloads, FSM state enums, Tool input/output contracts, and SSE event formats) before parallel feature coding starts.
2. **Typed Interfaces Over Informal Assumptions:**
   - Member 4 exposes explicit Python protocols for `PolicyGate`, `SecretRedactor`, `KillSwitch`, and `SandboxBackend` by Hour 4 so Member 3 can develop tools immediately against them.
   - Member 2 publishes FastAPI's `/openapi.json` and sample JSON fixtures by Hour 6 so Member 1 builds the entire UI without waiting for live agent runs.

---

## 3. Git Branching & Conflict Prevention Strategy

- **`main` Branch:** Protected baseline. Must always build and pass `pytest` + `Vitest`.
- **Member Feature Branches:**
  - `feat/m1-dashboard`
  - `feat/m2-api-db`
  - `feat/m3-agent-tools`
  - `feat/m4-security-tests`
- **Conflict Prevention Rules:**
  - Strict directory boundaries; never modify another member's module directly without a quick pairing check.
  - Shared contract updates (`schemas/` or `config.py`) happen only via short pull requests reviewed by at least one impacted teammate.
  - Merge into `main` every **6 hours** at scheduled integration checkpoints (`H6`, `H12`, `H18`, `H24`, `H30`) so merge conflicts stay tiny.

---

## 4. Integration Checkpoints

| Checkpoint | Timing | Integration Goal |
| :--- | :--- | :--- |
| **CP-1** | **Hour 6** | Skeleton FastAPI + SQLite + Security interfaces + Dark React shell all boot cleanly from `main`. |
| **CP-2** | **Hour 12** | Agent FSM inspects local demo repo and applies a file edit through `PolicyGate` with events saved to SQLite. |
| **CP-3** | **Hour 18** | Full local repair loop (`INSPECT` -> `PLAN` -> `EDIT` -> `RUN_TESTS` -> `ANALYZE_FAILURE` -> `FINAL_VERIFY`) passes end-to-end with `MockLLMProvider`. |
| **CP-4** | **Hour 24** | All 8 dashboard views wired to live FastAPI REST + SSE stream; optional GitHub PR approval flow verified. |
| **CP-5** | **Hour 30** | Kill switch, Trap Pack suite, Gemini API live test, and `pytest` + `Vitest` all green on `main`. |
