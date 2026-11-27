# CodePilot — Database Schema Specification (SQLite)

> **Engine:** SQLite 3 with `journal_mode=WAL`, `synchronous=NORMAL`, and `foreign_keys=ON`.  
> **Initialization:** Idempotent schema initialization on FastAPI startup (no external DB server required).

---

## 1. Entity Relationship Summary

- One `runs` record owns many `run_events`, `tool_calls`, `patches`, `test_runs`, and `audit_logs`.
- `system_controls` stores global safety flags (such as `global_kill_switch`).

---

## 2. Table Specifications

### 2.1 `runs`
Stores top-level execution state, configuration, budget consumption, and terminal outcomes.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | UUIDv4 run identifier |
| `title` | TEXT | NOT NULL | Short task/bug title |
| `source_type` | TEXT | NOT NULL | `GITHUB_ISSUE` \| `MANUAL_REPORT` \| `LOCAL_DEMO` |
| `repo_ref` | TEXT | NOT NULL | Local demo ID, local path (allowlisted), or GitHub URL |
| `issue_body_sanitized` | TEXT | NOT NULL | Redacted & delimiter-isolated bug report |
| `provider_mode` | TEXT | NOT NULL | `GEMINI` \| `MOCK` |
| `sandbox_mode` | TEXT | NOT NULL | `DOCKER` \| `RESTRICTED_SUBPROCESS` |
| `state` | TEXT | NOT NULL | Current FSM state enum |
| `pr_requested` | INTEGER | NOT NULL DEFAULT 0 | `1` if optional PR approval flow requested |
| `pr_url` | TEXT | NULL | Populated only after human-approved `CREATE_PR` |
| `retry_count` | INTEGER | NOT NULL DEFAULT 0 | Current recovery attempt count (`0..3`) |
| `llm_calls_used` | INTEGER | NOT NULL DEFAULT 0 | Number of LLM calls consumed |
| `tokens_used` | INTEGER | NOT NULL DEFAULT 0 | Total prompt + completion tokens used |
| `error_summary` | TEXT | NULL | Safe redacted summary for `FAILED_SAFE` or `ABORTED_KILL_SWITCH` |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC creation timestamp |
| `started_at` | TEXT | NULL | ISO-8601 UTC execution start timestamp |
| `finished_at` | TEXT | NULL | ISO-8601 UTC completion/abort timestamp |

### 2.2 `run_events`
Ordered timeline stream powering the Execution Timeline and SSE live reconnects (`Last-Event-ID`).

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Global monotonic event ID for SSE cursoring |
| `run_id` | TEXT | NOT NULL, FK -> `runs.id` | Parent run |
| `seq` | INTEGER | NOT NULL | Per-run sequential index (`1, 2, ...`) |
| `from_state` | TEXT | NULL | Prior FSM state |
| `to_state` | TEXT | NOT NULL | Target FSM state or current state |
| `event_type` | TEXT | NOT NULL | `STATE_CHANGE` \| `PLAN` \| `LOG` \| `WARNING` \| `VERIFICATION` |
| `summary` | TEXT | NOT NULL | Concise UI-ready description |
| `payload_json` | TEXT | NULL | Redacted JSON metadata |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

### 2.3 `tool_calls`
Records every agent tool invocation, validation outcome, and latency.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | UUIDv4 tool call identifier |
| `run_id` | TEXT | NOT NULL, FK -> `runs.id` | Parent run |
| `state_at_call` | TEXT | NOT NULL | FSM state when invoked |
| `tool_name` | TEXT | NOT NULL | Typed tool name |
| `args_json` | TEXT | NOT NULL | Redacted JSON input arguments |
| `status` | TEXT | NOT NULL | `ALLOWED_SUCCESS` \| `ALLOWED_ERROR` \| `BLOCKED_POLICY` \| `TIMEOUT` |
| `result_summary` | TEXT | NOT NULL | Bounded, secret-redacted output summary |
| `duration_ms` | INTEGER | NOT NULL | Execution duration in milliseconds |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

### 2.4 `patches`
Stores generated unified `git diff` snapshots per repair attempt and marks verified patches.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | UUIDv4 patch identifier |
| `run_id` | TEXT | NOT NULL, FK -> `runs.id` | Parent run |
| `attempt_number` | INTEGER | NOT NULL | Attempt index (`0..3`) |
| `base_commit` | TEXT | NOT NULL | Baseline Git SHA |
| `files_changed_json` | TEXT | NOT NULL | JSON list of `{path, additions, deletions}` |
| `diff_text` | TEXT | NOT NULL | Unified `git diff` string (secret-redacted) |
| `is_verified` | INTEGER | NOT NULL DEFAULT 0 | `1` only when `FINAL_VERIFY` gate succeeds |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

### 2.5 `test_runs`
Captures baseline, intermediate recovery, and final verification test executions.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | TEXT | PRIMARY KEY | UUIDv4 test execution ID |
| `run_id` | TEXT | NOT NULL, FK -> `runs.id` | Parent run |
| `attempt_number` | INTEGER | NOT NULL | Associated repair attempt |
| `phase` | TEXT | NOT NULL | `BASELINE` \| `REPAIR_TEST` \| `FINAL_VERIFY` |
| `runner` | TEXT | NOT NULL | `pytest` \| `vitest` \| `unittest` \| `npm_test` |
| `exit_code` | INTEGER | NOT NULL | Exit code returned by sandbox |
| `passed_count` | INTEGER | NOT NULL DEFAULT 0 | Parsed passing test count |
| `failed_count` | INTEGER | NOT NULL DEFAULT 0 | Parsed failing/errored test count |
| `stdout_tail` | TEXT | NOT NULL | Bounded, secret-redacted console tail |
| `duration_ms` | INTEGER | NOT NULL | Wall-clock test duration |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

### 2.6 `audit_logs`
Append-only security and governance ledger.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `id` | INTEGER | PRIMARY KEY AUTOINCREMENT | Sequential audit sequence ID |
| `run_id` | TEXT | NULL, FK -> `runs.id` | Associated run (NULL for global controls) |
| `actor` | TEXT | NOT NULL | `AGENT` \| `HUMAN` \| `POLICY_ENGINE` \| `SECRET_FILTER` \| `SYSTEM` |
| `action` | TEXT | NOT NULL | Standardized action tag (e.g., `BLOCKED_PATH`, `KILL_SWITCH_ON`, `PR_APPROVED`) |
| `severity` | TEXT | NOT NULL | `INFO` \| `WARN` \| `CRITICAL` |
| `details_json` | TEXT | NOT NULL | Redacted forensic payload |
| `created_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

### 2.7 `system_controls`
Persistent runtime safety switches and configuration overrides.

| Column | SQLite Type | Constraints | Description |
| :--- | :--- | :--- | :--- |
| `key` | TEXT | PRIMARY KEY | Control key (e.g., `global_kill_switch`) |
| `value_json` | TEXT | NOT NULL | Serialized boolean/config payload + reason |
| `updated_at` | TEXT | NOT NULL | ISO-8601 UTC timestamp |

---

## 3. Recommended Indexes

- `idx_runs_state_created` on `runs(state, created_at DESC)`
- `idx_run_events_run_seq` on `run_events(run_id, seq ASC)`
- `idx_tool_calls_run_time` on `tool_calls(run_id, created_at ASC)`
- `idx_patches_run_attempt` on `patches(run_id, attempt_number DESC)`
- `idx_test_runs_run_time` on `test_runs(run_id, created_at ASC)`
- `idx_audit_logs_sev_time` on `audit_logs(severity, created_at DESC)`
