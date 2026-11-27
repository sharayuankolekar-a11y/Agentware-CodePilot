# CodePilot — API Endpoint Specification

> **Base URL:** `/api/v1`  
> **Content Type:** `application/json` (except SSE stream `text/event-stream`)  
> **Error Envelope:** Every `4xx`/`5xx` response returns `{ error_code, message, detail, trace_id }`.

---

## 1. System & Demo Endpoints

### `GET /api/v1/health`
Returns backend, database, sandbox, and kill-switch status for top-bar telemetry and startup checks.
- **Response (`200 OK`):**
  - `status`: `"ok"` | `"degraded"`
  - `db_ok`: boolean
  - `docker_available`: boolean
  - `sandbox_mode`: `"DOCKER"` | `"RESTRICTED_SUBPROCESS"`
  - `gemini_configured`: boolean
  - `global_kill_switch`: boolean
  - `uptime_sec`: number

### `GET /api/v1/demo/scenarios`
Lists the three built-in zero-credential local bug scenarios.
- **Response (`200 OK`):** Array of `{ id, title, repo_ref, source_type, bug_summary, expected_runner }`.

---

## 2. Run Lifecycle Endpoints

### `POST /api/v1/runs`
Submits a new bug report, GitHub issue, or local demo run and schedules background execution.
- **Request Body:**
  - `title` (string, 3..160 chars, required)
  - `source_type` (`"LOCAL_DEMO"` | `"MANUAL_REPORT"` | `"GITHUB_ISSUE"`, required)
  - `repo_ref` (string, required; validated against allowed demo IDs or safe GitHub HTTPS/local workspace rules)
  - `issue_description` (string, 10..10000 chars, required)
  - `provider_mode` (`"GEMINI"` | `"MOCK"`, default `"MOCK"` when no key configured)
  - `pr_requested` (boolean, default `false`)
- **Response (`202 Accepted`):** `{ run_id, state: "INGEST_ISSUE", sandbox_mode, created_at }`.
- **Errors:** `400` validation/invalid repo input, `423 Locked` if `global_kill_switch` is enabled, `429` if concurrent run cap reached.

### `GET /api/v1/runs`
Paginated list of runs for the Overview Dashboard.
- **Query Params:** `state` (optional filter), `limit` (default `20`, max `100`), `offset` (default `0`).
- **Response (`200 OK`):** `{ items: [RunSummary], total: int }`.

### `GET /api/v1/runs/{run_id}`
Returns complete run metadata, budget consumption, latest patch summary, and test run summaries.
- **Response (`200 OK`):** `{ run: RunRecord, latest_patch: PatchSummary | null, test_runs: [TestRunSummary], awaiting_pr_approval: boolean }`.
- **Errors:** `404` if `run_id` unknown.

### `GET /api/v1/runs/{run_id}/stream`
Server-Sent Events (SSE) stream delivering real-time execution updates.
- **Optional Header:** `Last-Event-ID` (replays missed events with `id > Last-Event-ID`).
- **Event Types:**
  - `state_change`: `{ seq, from_state, to_state, summary, timestamp }`
  - `tool_call`: `{ id, tool_name, status, result_summary, duration_ms }`
  - `test_result`: `{ id, phase, exit_code, passed_count, failed_count }`
  - `budget_update`: `{ retry_count, llm_calls_used, tokens_used }`
  - `heartbeat`: keep-alive every 15s while run is active
- **Errors:** `404` if `run_id` unknown.

### `GET /api/v1/runs/{run_id}/timeline`
Returns full ordered events and tool calls for post-mortem or Execution Timeline page rendering.
- **Response (`200 OK`):** `{ events: [RunEvent], tool_calls: [ToolCall] }`.

### `GET /api/v1/runs/{run_id}/diff`
Returns the unified diff and per-file change summary.
- **Query Params:** `attempt` (optional integer; defaults to verified or latest attempt).
- **Response (`200 OK`):** `{ patch_id, attempt_number, base_commit, is_verified, files_changed: [{path, additions, deletions}], diff_text }`.

### `GET /api/v1/runs/{run_id}/tests`
Returns all test executions (`BASELINE`, `REPAIR_TEST`, `FINAL_VERIFY`) with redacted console tails.
- **Response (`200 OK`):** `{ test_runs: [TestRunDetail] }`.

---

## 3. Approval & Kill Switch Endpoints

### `POST /api/v1/runs/{run_id}/cancel`
Per-run emergency stop. Cancels agent task, kills active sandbox container, and transitions to `ABORTED_KILL_SWITCH`.
- **Request Body:** `{ reason: string }`.
- **Response (`200 OK`):** `{ run_id, state: "ABORTED_KILL_SWITCH" }`.
- **Errors:** `409 Conflict` if run is already in a terminal state.

### `POST /api/v1/runs/{run_id}/approve-pr`
Explicit human approval gate to push the verified branch and open a GitHub Pull Request.
- **Request Body:** `{ approved_by: string, branch_name?: string, pr_title?: string }`.
- **Response (`200 OK`):** `{ run_id, state: "COMPLETED_VERIFIED", pr_url }`.
- **Errors:** `409 Conflict` if run is not in `AWAITING_PR_APPROVAL`; `400` if `GITHUB_TOKEN` is unconfigured or repo is local-only.

### `POST /api/v1/runs/{run_id}/reject-pr`
Declines GitHub PR creation while preserving the verified local patch artifact.
- **Request Body:** `{ reason?: string }`.
- **Response (`200 OK`):** `{ run_id, state: "COMPLETED_VERIFIED", pr_url: null }`.

---

## 4. Security & Audit Endpoints

### `GET /api/v1/security/status`
Returns active kill-switch status, active sandbox mode, budget defaults, and policy block counters.
- **Response (`200 OK`):** `{ global_kill_switch, kill_switch_reason, active_runs_count, sandbox_mode, blocked_policy_count, redacted_secrets_count, budgets }`.

### `POST /api/v1/security/kill-switch`
Toggles the global emergency Kill Switch. Enabling immediately aborts every active run and blocks new submissions (`POST /runs` returns `423`).
- **Request Body:** `{ enabled: boolean, reason: string }`.
- **Response (`200 OK`):** `{ global_kill_switch, aborted_run_ids: [string] }`.

### `GET /api/v1/audit-logs`
Paginated security and governance audit trail.
- **Query Params:** `severity` (`INFO` | `WARN` | `CRITICAL`), `run_id`, `limit` (default `50`), `offset` (default `0`).
- **Response (`200 OK`):** `{ items: [AuditLogRecord], total: int }`.
