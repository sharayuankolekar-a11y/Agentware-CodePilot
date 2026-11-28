# SAFETY.md — Code-Enforced Guardrails, Kill Switch & Audit

CodePilot does **not** rely on prompt-level instructions ("please be safe") for security. All boundaries are enforced deterministically in Python (`security/`) before any file operation, shell command, or LLM output is executed.

## 1. Code-Enforced Guardrails (`security/`)
- **Path Traversal & Secret Jail (`security/path_guard.py`):** Every file read/write resolves canonical paths against the active task sandbox directory. Any path escaping the sandbox (`../`) or targeting sensitive files (`.env`, SSH keys, system paths) raises a `SecurityViolation` exception immediately.
- **Command Allowlist & Injection Filter (`security/command_guard.py`):** Arbitrary shell execution is disabled. Only explicitly allowlisted test/git commands may run with `shell=False`, blocking chained commands (`;`, `&&`, `|`, `` ` ``), destructive binaries (`rm -rf`, `curl`, `wget`, `nc`, `chmod`), and privilege escalation (`sudo`).
- **Prompt Injection & Secret Redaction (`security/sanitizer.py`):** Untrusted issue descriptions and repository comments are scanned for injection signatures and stripped of accidental API tokens (`AIza...`, `ghp_...`, `sk-...`) before logging or external API calls.

## 2. Emergency Kill Switch
- **UI & API Control:** Users or judges can halt any active run at any second via the **Kill Switch** button in the dashboard (`POST /api/tasks/{task_id}/kill`).
- **Cooperative State Check:** The agent FSM checks the task's `killed` flag before every state transition and tool invocation, immediately terminating running subprocesses and marking the trace `ABORTED_BY_KILL_SWITCH`.

## 3. Audit Trail (`traces/`)
- Every execution writes a structured trace receipt to `traces/` capturing timestamps, state transitions, sanitized inputs, tool calls, blocked security events, and final verification status.
