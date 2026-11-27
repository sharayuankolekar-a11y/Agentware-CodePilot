# CodePilot — Dashboard Design & Textual Wireframes

---

## 1. Visual Design System

- **Theme:** Dark developer-tool aesthetic with minimal visual clutter.
- **Color Tokens:**
  - App Background: Deep Charcoal `#0B0D12`
  - Surface / Cards: Elevated Slate-Charcoal `#13161F`
  - Borders / Dividers: Crisp `#222634`
  - Primary Accent: Electric Blue `#3B82F6` (actions, active routes, links)
  - Secondary Accent: Subtle Purple `#8B5CF6` (AI reasoning/FSM indicators)
  - Semantic Badges: Emerald `#10B981` (`VERIFIED`), Amber `#F59E0B` (`AWAITING_APPROVAL` / `RETRY`), Rose `#EF4444` (`FAILED_SAFE` / `KILL_SWITCH`).
- **Typography:** Clean UI sans-serif (`Inter` / system sans) for headings & labels; tabular monospace (`JetBrains Mono`) for timestamps, SHAs, diffs, logs, and metrics.
- **Global Navigation Shell:** Collapsible left sidebar (8 required views) + persistent top bar displaying active Sandbox Mode (`DOCKER ISOLATED` or `RESTRICTED SUBPROCESS`), active run count, and an always-reachable **GLOBAL KILL SWITCH** control.
- **Responsiveness:** Multi-column dashboard grids stack into single-column cards below `1024px`, while diffs and logs use horizontal overflow scrolling.

---

## 2. Page-by-Page Textual Wireframes

### Page 1: Overview Dashboard (`/`)
*Hierarchy:* System health & KPIs -> Active run spotlight -> Recent runs table.
```text
+------------------------------------------------------------------------------+
| [CodePilot]   Sandbox: DOCKER ISOLATED   Active: 1   [!] KILL SWITCH [OFF]   |
+--------------+---------------------------------------------------------------+
| NAVIGATION   | OVERVIEW DASHBOARD                            [+ New Task]    |
| > Overview   | +-------------+ +-------------+ +-------------+ +-----------+ |
|   New Task   | | Total Runs  | | Verified    | | Avg Time    | | Security  | |
|   Live Agent | |     14      | |   11 (79%)  | |   46.5s     | | Blocks: 3 | |
|   Timeline   | +-------------+ +-------------+ +-------------+ +-----------+ |
|   Code Diff  |                                                               |
|   Tests      | ACTIVE RUN: #run-8a2f  [RUN_TESTS]  [Attempt 2/3]  [ABORT]    |
|   Audit      | [INGEST]>[INSPECT]>[LOCALIZE]>[PLAN]>[EDIT]>[TEST*]           |
|   Security   |                                                               |
|              | RECENT EXECUTIONS                                             |
|              | Run ID | Issue Title              | State       | Tests | Dur |
|              | #8a2f  | Boundary pricing calc    | RUN_TESTS   | 11/12 | 34s |
|              | #7c19  | Empty email validation   | VERIFIED    |  8/8  | 28s |
|              | #6b04  | Prompt injection trap    | ABORTED     |  0/0  |  3s |
+--------------+---------------------------------------------------------------+
```

### Page 2: New Task Submission (`/new`)
*Hierarchy:* Source mode -> 1-click zero-credential demo presets -> Repository & issue form -> Provider/PR options.
```text
+------------------------------------------------------------------------------+
| NAV          | NEW AUTONOMOUS REPAIR TASK                                    |
|              | Source Type: (o) Local Demo  ( ) Manual Report  ( ) GitHub    |
|              |                                                               |
|              | One-Click Local Demo Presets (No Credentials Required):       |
|              | [1. Empty Email]  [2. Boundary Discount]  [3. Missing Err]    |
|              |                                                               |
|              | Repository Ref:  [ local://demo-pricing-calc                ] |
|              | Task Title:      [ Fix $100 tier boundary discount logic    ] |
|              | Issue Report:    +------------------------------------------+ |
|              |                  | Orders of exactly $100 do not receive... | |
|              |                  +------------------------------------------+ |
|              | LLM Provider:    [Mock LLM (Real Local Loop) v]               |
|              | External Action: [ ] Request GitHub PR (Requires Human Gate)  |
|              |                                     [ Launch Autonomous Run ] |
+--------------+---------------------------------------------------------------+
```

### Page 3: Live Agent Monitoring (`/runs/:id/live`)
*Hierarchy:* FSM Stepper + Per-Run Kill Button -> Live Budget Meters & Current Plan -> Real-Time SSE Log Feed.
```text
+------------------------------------------------------------------------------+
| NAV          | LIVE AGENT MONITOR — #run-8a2f          [KILL THIS RUN]       |
|              | (INGEST)->(INSPECT)->(LOCALIZE)->(PLAN)->(EDIT)->[TEST]->(VER) |
|              |                                                               |
|              | +--- BUDGETS ------------------------+ +--- ACTIVE PLAN ----+ |
|              | | Retries:   1 / 3  [###.......]     | | Target: pricing.py | |
|              | | LLM Calls: 6 / 16 [####......]     | | Cause: '>' vs '>=' | |
|              | | Wall Time: 34s / 300s              | | Test: test_tier.py | |
|              | +------------------------------------+ +--------------------+ |
|              | LIVE SSE STREAM                                               |
|              | 18:52:01 [STATE] PLAN_REPAIR -> APPLY_PATCH                   |
|              | 18:52:02 [TOOL]  apply_file_edit(src/pricing.py) -> +1/-1     |
|              | 18:52:03 [STATE] APPLY_PATCH -> RUN_TESTS                     |
|              | 18:52:04 [TEST]  Running pytest in Docker (--network=none)... |
+--------------+---------------------------------------------------------------+
```

### Page 4: Execution Timeline (`/runs/:id/timeline`)
*Hierarchy:* Filter bar -> Chronological state transitions & expandable tool invocations.
```text
+------------------------------------------------------------------------------+
| NAV          | EXECUTION TIMELINE — #run-8a2f   Filter: [All v] [Search...]  |
|              |  * 00:00s  INGEST_ISSUE      Wrapped untrusted input safely   |
|              |  * 00:02s  INSPECT_REPO      Baseline pytest: 10 pass, 2 fail |
|              |  * 00:07s  LOCALIZE_BUG      search_code("discount") -> 3 hits  |
|              |  * 00:11s  PLAN_REPAIR       Plan #1 accepted by PolicyGate   |
|              |  * 00:13s  APPLY_PATCH       src/pricing.py modified (+1/-1)  |
|              |  * 00:17s  RUN_TESTS         Failed: zero_qty test [Expand +] |
|              |  * 00:20s  ANALYZE_FAILURE   Recovery #1 triggered            |
|              |  * 00:26s  FINAL_VERIFY      12/12 pass, clean diff verified  |
+--------------+---------------------------------------------------------------+
```

### Page 5: Code Diff Viewer (`/runs/:id/diff`)
*Hierarchy:* Verification banner + Attempt selector -> Changed files list + Diff pane -> Human PR Approval bar (when applicable).
```text
+------------------------------------------------------------------------------+
| NAV          | CODE DIFF VIEWER — #run-8a2f   [VERIFIED PATCH] [Export .diff]|
|              | Attempt: [Attempt 2 (Verified) v]  Base Commit: a91c3e2       |
|              | +--- CHANGED FILES ---+ +--- src/pricing.py (+2 / -2) ------+ |
|              | | > src/pricing.py    | | 18   def apply_discount(total):   | |
|              | |   (+2 / -2)         | | 19 -     if total > 100:          | |
|              | |                     | | 19 +     if total >= 100:         | |
|              | |                     | | 20           return total * 0.90  | |
|              | +---------------------+ +-----------------------------------+ |
|              | HUMAN APPROVAL GATE:  [Approve & Open GitHub PR] [Decline PR] |
+--------------+---------------------------------------------------------------+
```

### Page 6: Automated Test Results (`/runs/:id/tests`)
*Hierarchy:* Phase-by-phase summary table (`BASELINE` vs `REPAIR_TEST` vs `FINAL_VERIFY`) -> Redacted sandbox log viewer.
```text
+------------------------------------------------------------------------------+
| NAV          | AUTOMATED TEST RESULTS — #run-8a2f                            |
|              | Phase         | Runner | Exit | Passed | Failed | Duration    |
|              | BASELINE      | pytest |  1   |   10   |   2    | 1.2s        |
|              | REPAIR_TEST 1 | pytest |  1   |   11   |   1    | 1.1s        |
|              | FINAL_VERIFY  | pytest |  0   |   12   |   0    | 1.3s        |
|              |                                                               |
|              | SANDBOX OUTPUT (FINAL_VERIFY — Secret-Redacted)               |
|              | +-----------------------------------------------------------+ |
|              | | ====== 12 passed in 0.41s ======                          | |
|              | | Sandbox: Docker (--network=none, mem=512m, exit=0)        | |
|              | +-----------------------------------------------------------+ |
+--------------+---------------------------------------------------------------+
```

### Page 7: Execution Audit Trail (`/audit`)
*Hierarchy:* Severity/Run filters -> Forensic audit table -> Clickable event detail drawer.
```text
+------------------------------------------------------------------------------+
| NAV          | EXECUTION AUDIT TRAIL      Severity: [All v]  Run: [All v]    |
|              | Timestamp    | Sev      | Actor         | Action              |
|              | 18:54:12 UTC | CRITICAL | POLICY_ENGINE | BLOCKED_PATH (.env) |
|              | 18:53:40 UTC | WARN     | SECRET_FILTER | REDACTED_SECRET     |
|              | 18:52:09 UTC | INFO     | HUMAN         | PR_APPROVED (#7c19) |
|              | 18:50:01 UTC | INFO     | SYSTEM        | RUN_VERIFIED (#8a2f)|
+------------------------------------------------------------------------------+
```

### Page 8: Security & Kill Switch Controls (`/security`)
*Hierarchy:* Global Emergency Kill Switch card -> Isolation & Resource Caps -> Active Security Guardrails checklist.
```text
+------------------------------------------------------------------------------+
| NAV          | SECURITY & KILL SWITCH CONTROLS                               |
|              | +--- GLOBAL EMERGENCY KILL SWITCH --------------------------+ |
|              | | Status: [ ARMED / SYSTEM NORMAL ]                         | |
|              | | Immediately aborts all active runs and kills containers.    | |
|              | | Reason: [ Operator halt                 ] [ACTIVATE STOP] | |
|              | +-----------------------------------------------------------+ |
|              | +--- SANDBOX & BUDGETS --------+ +--- ACTIVE GUARDRAILS ----+ |
|              | | Mode:    Docker (--net=none) | | [x] Untrusted Data Tags  | |
|              | | Caps:    1 vCPU / 512MB RAM  | | [x] Path/Symlink Fence   | |
|              | | Retries: Max 3 / 16 LLM calls| | [x] Secret Redaction     | |
|              | | Timeout: 90s test / 300s run | | [x] Human PR Gate        | |
|              | +------------------------------+ +--------------------------+ |
+------------------------------------------------------------------------------+
```
