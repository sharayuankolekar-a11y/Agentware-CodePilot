# CodePilot — Local Demonstration & Testing Strategy

---

## 1. Zero-Credential Local Demonstration Environment

Judges and strangers must be able to test CodePilot end-to-end immediately after setup **with zero personal GitHub tokens and zero mandatory paid API keys**.

### 1.1 Built-in Sample Bug Scenarios (`demo_repos/`)
Each demo scenario is a real, Git-initialized local Python repository containing source code and a real `pytest` suite. When a run starts, CodePilot clones the demo repo into an ephemeral workspace and executes real Git and `pytest` operations.

| Scenario | Demo Repo ID | Defect Description | How It Demonstrates CodePilot |
| :--- | :--- | :--- | :--- |
| **1. Empty Email Validation Failure** | `demo-user-validator` | `validate_email("")` and whitespace-only inputs return `True` instead of rejecting invalid inputs. | Demonstrates clean end-to-end localization -> repair plan -> minimal edit -> `pytest` verification -> patch generation. |
| **2. Boundary Condition Calculation** | `demo-pricing-calc` | Tiered discount uses `total > 100` instead of `total >= 100`, and crashes/miscomputes on `quantity == 0`. | **Demonstrates Failure Recovery:** Attempt 1 fixes `>= 100`, fails the `quantity == 0` test, enters `ANALYZE_FAILURE`, performs Attempt 2 repair, and passes `FINAL_VERIFY`. |
| **3. Missing Error Handling** | `demo-config-loader` | Config reader raises unhandled `FileNotFoundError` / `JSONDecodeError` on missing or malformed config files. | Demonstrates safe exception handling repair, baseline fail -> post-patch pass delta, and execution trace export. |

### 1.2 Integrity of `MockLLMProvider`
`MockLLMProvider` must **never** return pre-baked "success" results or bypass tools. Instead:
- It implements the exact `LLMProvider` contract used by `GeminiProvider`.
- At each FSM step, it inspects the actual tool outputs returned by the real repository (`list_directory`, `read_file`, `run_tests` failure output) and emits genuine `ToolCall` requests (`apply_file_edit`, `run_tests`, `submit_final_report`).
- If a test actually fails (including the intentional Attempt 1 failure in Scenario 2), `MockLLMProvider` reads the real `pytest` failure trace in `ANALYZE_FAILURE` and issues the corrective second edit.

---

## 2. Automated Verification Strategy (`pytest` & `Vitest`)

### 2.1 Backend & Agent Suite (`pytest`)
- **Unit Tests:**
  - FSM state transition legality (cannot jump directly from `APPLY_PATCH` to `COMPLETED_VERIFIED`).
  - `SecretRedactor` regex/pattern scrubbing across logs, diffs, and tool outputs.
  - `PolicyGate` rejection of `..` traversal, symlinks, `.env`, `.git/`, and oversized edits.
  - `apply_file_edit` exact match enforcement (rejects 0 matches or ambiguous multi-matches).
  - Budget limits (`max_retries=3`, `max_llm_calls=16`, `total_run_timeout`).
- **API Integration Tests (FastAPI TestClient):**
  - Input validation (`400`), kill switch lock (`423`), SSE event delivery, PR approval state guard (`409` when not awaiting approval).
- **Full End-to-End Local Demo Tests:**
  - Executes all 3 `demo_repos/` scenarios through the real orchestrator and verifies `state == COMPLETED_VERIFIED`, non-empty `git diff`, and `FINAL_VERIFY` `exit_code == 0`.

### 2.2 Frontend Suite (`Vitest`)
- Task submission form validation and 1-click demo preset loading.
- SSE stream state updates driving the FSM stepper and budget meters.
- Unified diff rendering (additions, deletions, line numbers, verified badge).
- PR Approval / Decline actions and Global Kill Switch confirmation state.
