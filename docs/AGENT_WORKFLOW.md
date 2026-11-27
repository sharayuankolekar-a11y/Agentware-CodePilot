# CodePilot — Agent Workflow & Tool Contracts

---

## 1. Agent State Machine Diagram

```mermaid
stateDiagram-v2
    [*] --> INGEST_ISSUE: Run Submitted

    INGEST_ISSUE --> INSPECT_REPO: Issue Normalized & Sanitized
    INGEST_ISSUE --> FAILED_SAFE: Invalid Repo / Input Rejected

    INSPECT_REPO --> LOCALIZE_BUG: Baseline Map & Test Check Complete
    INSPECT_REPO --> FAILED_SAFE: Missing Repo / Broken Setup

    LOCALIZE_BUG --> PLAN_REPAIR: Candidate Files & Root Cause Found
    LOCALIZE_BUG --> FAILED_SAFE: Budget/Time Exhausted or Unlocalized

    PLAN_REPAIR --> APPLY_PATCH: Valid Repair Plan Submitted

    APPLY_PATCH --> RUN_TESTS: Minimal Patch Applied
    APPLY_PATCH --> ANALYZE_FAILURE: Edit Validation Error

    RUN_TESTS --> FINAL_VERIFY: Target & Regression Tests Pass
    RUN_TESTS --> ANALYZE_FAILURE: Test Failure or Runner Error

    ANALYZE_FAILURE --> PLAN_REPAIR: Retry Allowed (retries < max)
    ANALYZE_FAILURE --> FAILED_SAFE: Max Retries / Time / Budget Exceeded

    FINAL_VERIFY --> AWAITING_PR_APPROVAL: Verification Passed + PR Requested
    FINAL_VERIFY --> COMPLETED_VERIFIED: Verification Passed (Patch Only)
    FINAL_VERIFY --> ANALYZE_FAILURE: Verification Gate Rejected Patch

    AWAITING_PR_APPROVAL --> CREATE_PR: Human Explicit Approval
    AWAITING_PR_APPROVAL --> COMPLETED_VERIFIED: Human Declined PR (Keep Patch)

    CREATE_PR --> COMPLETED_VERIFIED: PR Created & Recorded
    CREATE_PR --> FAILED_SAFE: GitHub API Error

    INGEST_ISSUE --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    INSPECT_REPO --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    LOCALIZE_BUG --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    PLAN_REPAIR --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    APPLY_PATCH --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    RUN_TESTS --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    ANALYZE_FAILURE --> ABORTED_KILL_SWITCH: Kill Switch / Security Block
    FINAL_VERIFY --> ABORTED_KILL_SWITCH: Kill Switch / Security Block

    COMPLETED_VERIFIED --> [*]
    FAILED_SAFE --> [*]
    ABORTED_KILL_SWITCH --> [*]
```

---

## 2. Explicit Agent States & Transition Rules

| State | Responsibility | Allowed Outbound Transitions |
| :--- | :--- | :--- |
| `INGEST_ISSUE` | Validate repo target, sanitize & delimiter-wrap issue text, initialize workspace. | `INSPECT_REPO`, `FAILED_SAFE`, `ABORTED_KILL_SWITCH` |
| `INSPECT_REPO` | Capture baseline commit SHA, inspect directory tree, run baseline test check. | `LOCALIZE_BUG`, `FAILED_SAFE`, `ABORTED_KILL_SWITCH` |
| `LOCALIZE_BUG` | Search codebase, read bounded file slices, pinpoint root cause files & lines. | `PLAN_REPAIR`, `FAILED_SAFE`, `ABORTED_KILL_SWITCH` |
| `PLAN_REPAIR` | Produce structured repair plan (`submit_plan`) naming target files & tests. | `APPLY_PATCH`, `FAILED_SAFE`, `ABORTED_KILL_SWITCH` |
| `APPLY_PATCH` | Execute minimal search-and-replace edits (`apply_file_edit`) & record diff. | `RUN_TESTS`, `ANALYZE_FAILURE`, `ABORTED_KILL_SWITCH` |
| `RUN_TESTS` | Run allowlisted test suite in isolated sandbox (`run_tests`). | `FINAL_VERIFY`, `ANALYZE_FAILURE`, `ABORTED_KILL_SWITCH` |
| `ANALYZE_FAILURE` | Inspect redacted failure logs, revert broken hunks if needed, increment retry counter. | `PLAN_REPAIR`, `FAILED_SAFE`, `ABORTED_KILL_SWITCH` |
| `FINAL_VERIFY` | Run independent verification gate (clean diff, zero secrets, test exit code 0, non-empty fix). | `AWAITING_PR_APPROVAL`, `COMPLETED_VERIFIED`, `ANALYZE_FAILURE`, `ABORTED_KILL_SWITCH` |
| `AWAITING_PR_APPROVAL` | Pause workflow until human explicitly approves or declines PR creation. | `CREATE_PR`, `COMPLETED_VERIFIED`, `ABORTED_KILL_SWITCH` |
| `CREATE_PR` | Push branch and open GitHub PR via REST API using host credential. | `COMPLETED_VERIFIED`, `FAILED_SAFE` |
| `COMPLETED_VERIFIED` | Terminal success state. Patch artifact & verification report locked. | *(Terminal)* |
| `FAILED_SAFE` | Terminal safe failure state. Reason persisted; workspace cleaned up. | *(Terminal)* |
| `ABORTED_KILL_SWITCH` | Terminal emergency/security halt state. Container killed immediately. | *(Terminal)* |

---

## 3. Core Agent Mechanisms

### 3.1 Planning Mechanism
- The agent cannot call `apply_file_edit` until `submit_plan` succeeds in `PLAN_REPAIR`.
- A valid plan specifies: root cause hypothesis, exact `target_files`, ordered edit intentions, and `test_targets`.
- `PolicyGate` rejects plans targeting protected files (`.git/`, `.env*`, `.github/workflows/`, binary files, or test-deletion plans).

### 3.2 Repository Inspection Mechanism
- Clones or copies the target repository into an ephemeral directory (`/tmp/codepilot_workspaces/<run_id>`).
- `list_directory` provides bounded tree discovery (depth `1..3`) ignoring dependency/VCS bloat (`node_modules`, `.venv`, `.git`).
- `search_code` finds candidate definitions and references without invoking shell `grep`.
- `read_file` returns at most 200 lines per call with explicit line numbers so context stays focused and cheap.

### 3.3 Code Editing Mechanism
- Edits use **exact snippet replacement** (`target_snippet` -> `replacement_snippet`) via `apply_file_edit`.
- Fails safely if `target_snippet` appears 0 times or more than 1 time, preventing ambiguous edits.
- Caps modifications per call (e.g., max 150 lines changed) and restricts edits strictly to files declared in the approved plan.

### 3.4 Test Execution Mechanism
- `run_tests` accepts an enumerated runner (`pytest`, `vitest`, `unittest`, `npm_test`) and an optional relative test path—never freeform shell commands or flags.
- Executes inside Docker (`--network=none`) or restricted subprocess fallback, parsing pass/fail counts and returning a redacted, bounded tail of output.

### 3.5 Failure Recovery Mechanism
- When `APPLY_PATCH` or `RUN_TESTS` fails, `ANALYZE_FAILURE` classifies the error (`EDIT_MISMATCH`, `SYNTAX_ERROR`, `ASSERTION_FAILURE`, `IMPORT_ERROR`, `RUNNER_ERROR`, `TIMEOUT`).
- If `retry_count < max_retries`, the agent may invoke `revert_file_edit` to reset cleanly to the base commit or prior good state, then transition to `PLAN_REPAIR` with the redacted error context.

### 3.6 Verification Mechanism (Strict Gate)
`COMPLETED_VERIFIED` is **impossible** unless `FINAL_VERIFY` passes all 5 checks independently of LLM claims:
1. Non-empty `git diff` exists against `base_commit`.
2. Zero edits occurred outside allowed workspace source paths (and test files were not deleted/emptied to fake passing).
3. `SecretRedactor` finds zero secret patterns in the generated diff.
4. Latest `FINAL_VERIFY` test run exited with `0` and executed `>= 1` test case.
5. `git apply --check` confirms the exported patch applies cleanly to `base_commit`.

---

## 4. Budgets, Retry Caps & Stop Conditions

| Constraint | Configured Limit | Enforcement Behaviour |
| :--- | :--- | :--- |
| **Max Retry Count** | `3` recovery retries (4 total repair/test cycles) | Next failure after retry 3 transitions directly to `FAILED_SAFE`. |
| **Max LLM Calls per Run** | `16` calls | Exceeding cap halts loop immediately into `FAILED_SAFE`. |
| **Max Tokens per Run** | `80,000` combined input + output tokens | Tracked after every LLM response; stops cleanly if exceeded. |
| **Per-Tool Timeout** | `30` seconds (non-test tools) | Tool aborted, logged as `TIMEOUT`, passed to recovery or `FAILED_SAFE`. |
| **Test Suite Timeout** | `90` seconds | Sandbox container killed; `timed_out=True` returned. |
| **Total Run Wall-Clock Limit** | `300` seconds (5 minutes) | Watchdog cancels run and cleans sandbox (`FAILED_SAFE`). |
| **Kill Switch** | Immediate (`< 2s` target) | Global or per-run signal transitions active run to `ABORTED_KILL_SWITCH`. |

---

## 5. Agent Tool Input/Output Contracts

| Tool Name | Allowed States | Input Fields | Output Fields | Security & Validation Rules |
| :--- | :--- | :--- | :--- | :--- |
| `list_directory` | `INSPECT_REPO`, `LOCALIZE_BUG` | `relative_path` (str), `max_depth` (int, 1..3) | `entries` (`[{path, type, size_bytes}]`) | Confined to workspace root; ignores `.git`, `.env*`, `node_modules`, `.venv`. |
| `search_code` | `INSPECT_REPO`, `LOCALIZE_BUG`, `ANALYZE_FAILURE` | `query` (str), `file_glob` (optional str), `max_results` (1..30) | `matches` (`[{file, line, snippet}]`) | Safe literal/bounded search; no shell execution; skips secret files. |
| `read_file` | `INSPECT_REPO`, `LOCALIZE_BUG`, `PLAN_REPAIR`, `ANALYZE_FAILURE` | `relative_path` (str), `start_line` (int), `end_line` (int) | `path`, `total_lines`, `content` | Max 200 lines per call; blocks symlinks outside root and secret paths; redacts secrets. |
| `git_status_diff` | `INSPECT_REPO`, `APPLY_PATCH`, `FINAL_VERIFY` | *(empty)* | `changed_files`, `diff_text`, `insertions`, `deletions` | Read-only git inspection; capped at 32 KB. |
| `submit_plan` | `PLAN_REPAIR` | `root_cause`, `target_files`, `repair_steps`, `test_targets` | `accepted` (bool), `plan_id`, `rejection_reason` | Rejects missing files or protected paths. |
| `apply_file_edit` | `APPLY_PATCH` | `relative_path`, `target_snippet`, `replacement_snippet` | `applied` (bool), `lines_changed`, `error` | Must match `target_snippet` uniquely; path must be in active plan; max 150 lines changed. |
| `revert_file_edit` | `ANALYZE_FAILURE`, `APPLY_PATCH` | `relative_path` (optional str) | `reverted_files` (`[str]`) | Restores files cleanly via `git checkout` inside workspace. |
| `run_tests` | `INSPECT_REPO`, `RUN_TESTS`, `FINAL_VERIFY` | `runner` (`pytest`\|`vitest`\|`unittest`\|`npm_test`), `target_path` (optional) | `exit_code`, `passed`, `failed`, `output_tail`, `timed_out` | Enumerated runners only; isolated Docker `--network=none`; 90s timeout; redacted output. |
| `submit_final_report` | `FINAL_VERIFY` | `summary`, `root_cause`, `verification_notes` | `verified` (bool), `blockers` (`[str]`) | Backend verifies diff + test exit code independently before accepting. |
