# AGENT.md — Architecture, Tools & Permissions

## 1. Track & Objective
- **Track:** Autonomous Software Engineering
- **Goal:** Accept a bug report or feature issue, isolate root causes in a target repository, author minimal verified patches, run automated tests, and produce an auditable execution trace—with zero human intervention during execution.

## 2. Deterministic Finite State Machine (FSM)
CodePilot executes tasks through a strict 6-state pipeline (`agent/fsm.py` & `backend/tasks.py`) rather than an unconstrained single-prompt loop:
1. **`INGESTING`** — Validates repository URL and issue payload; sanitizes untrusted issue text.
2. **`INVESTIGATOR`** — Scans repository tree and locates relevant source/test files inside the workspace sandbox.
3. **`ANALYZER`** — Diagnoses root cause and constructs a bounded patch plan.
4. **`MODIFIER`** — Applies targeted code edits strictly within allowed workspace paths.
5. **`TESTING`** — Runs automated test suite (`pytest`) in a restricted subprocess; loops back to `MODIFIER` (up to `MAX_RETRIES=3`) if tests fail.
6. **`VERIFIER`** — Validates diff cleanliness, records full trace log to `traces/`, and prepares the Pull Request / patch output.

## 3. Registered Tools & Least-Privilege Permissions

| Tool | Capability | Enforced Boundary |
| :--- | :--- | :--- |
| `read_file` / `list_dir` | Read repository files | Path-jailed to task workspace; blocks `.env`, `.git/config`, and parent traversal (`../`). |
| `write_patch` | Modify source files | Restricted to repository workspace; rejects binary or protected config overwrites. |
| `run_tests` | Execute test runner | Command allowlist (`pytest`, `python -m unittest`, `npm test`); strict timeout and shell-injection filter. |
| `git_ops` | Branch, commit, diff, PR | Operates on isolated feature branch (`codepilot/fix-*`); never force-pushes to `main`. |

## 4. Honest Limitations
- Multi-repository cross-service migrations are out of scope; CodePilot targets single-repository issues.
- Repositories requiring custom system-level daemons (e.g., external Postgres/Redis clusters not mocked in unit tests) may fail test verification.
