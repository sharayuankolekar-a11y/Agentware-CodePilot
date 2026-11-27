# CodePilot — System Architecture

---

## 1. Architectural Overview

CodePilot separates **orchestration & policy enforcement** (the trusted host control plane) from **reasoning** (LLM providers) and **untrusted code execution** (the ephemeral sandbox).

- **Trusted Control Plane (FastAPI):** Owns SQLite persistence, input sanitization, FSM transitions, tool validation, secret redaction, budget enforcement, kill switch state, SSE streaming, and human-gated GitHub PR submission.
- **LLM Abstraction Layer:** Exposes a minimal provider-independent interface (`generate_step`) accepting structured state/context and returning typed tool calls or structured analysis. Supports `GeminiProvider` and `MockLLMProvider`.
- **Execution & Repository Boundary:** Each run receives an isolated ephemeral workspace copy. Read/edit tools operate exclusively inside that workspace via validated paths, while `run_tests` executes inside an isolated Docker container (`--network=none`).

---

## 2. System Architecture Diagram

```mermaid
flowchart TB
    subgraph Client["Developer Browser"]
        UI["React + TypeScript Dashboard (Vite + Tailwind)"]
    end

    subgraph ControlPlane["Trusted Host Control Plane (FastAPI)"]
        API["REST API & SSE Stream Router"]
        KillSwitch["Global & Per-Run Kill Switch"]
        SecretFilter["Secret Redaction & Output Sanitizer"]
        Orchestrator["Agent FSM Orchestrator"]
        Budget["Token, Retry & Time Budget Guard"]
        ToolGate["Tool Validator & Path/Command Policy"]
        Audit["Append-Only Audit Logger"]
        DB[("SQLite DB (WAL Mode)")]
    end

    subgraph AIProviders["LLM Abstraction Layer"]
        Interface["Provider-Independent LLM Interface"]
        Gemini["Gemini API Provider"]
        MockLLM["Mock LLM Provider (Real Local Tool Loop)"]
    end

    subgraph ExternalAndSandbox["Isolated & External Boundaries"]
        Sandbox["Docker Execution Sandbox (--network=none, Read-Only Root)"]
        Workspace["Ephemeral Repo Copy (/workspace)"]
        GitHub["GitHub REST API (Approval-Gated PRs)"]
    end

    UI <-->|"REST JSON + SSE Events"| API
    API --> KillSwitch
    API --> Orchestrator
    API --> DB
    Orchestrator --> Budget
    Orchestrator --> Interface
    Interface --> Gemini
    Interface --> MockLLM
    Orchestrator --> ToolGate
    ToolGate --> SecretFilter
    SecretFilter --> Audit
    Audit --> DB
    ToolGate -->|"Read / Edit / Git Diff"| Workspace
    ToolGate -->|"Run Allowlisted Tests"| Sandbox
    Sandbox --- Workspace
    API -->|"Only After Explicit Human Approval"| GitHub
```

---

## 3. Technology Stack Evaluation & 36-Hour Pragmatic Alternatives

| Layer | Chosen Stack | Why It Fits CodePilot | 36-Hour Risk | Simpler Fallback (If Behind Schedule) |
| :--- | :--- | :--- | :--- | :--- |
| **Frontend** | React, TypeScript, Vite, Tailwind CSS, Lucide Icons | Fast Vite HMR, strict TypeScript models matching Pydantic schemas, rapid dark-mode UI without custom CSS overhead, clean Lucide dev icons. | Medium (8 views + diff viewer) | Replace heavy client router/editor libraries with lightweight tab/view navigation and a clean custom unified diff renderer. |
| **Backend** | Python, FastAPI, Pydantic v2 | Async support, automatic OpenAPI docs for fast team alignment, strict Pydantic schema validation for APIs and agent tool contracts. | Low | Run background agent tasks via `asyncio.create_task` + SQLite state instead of adding Celery + Redis. |
| **AI Layer** | Gemini API + Provider-Independent Interface + Structured Tool Calling | Gemini supports reliable structured tool calling; the abstract `LLMProvider` lets `MockLLMProvider` run the exact same pipeline offline with zero credentials. | Low–Medium | Use a thin custom wrapper around `google-genai` rather than heavy multi-LLM frameworks like LiteLLM. |
| **Agent Core** | Custom Finite State Machine (FSM) vs. LangGraph | **Recommendation: Custom Python FSM.** In a 36-hour hackathon requiring strict kill-switch preemption, retry caps, security gates, and forensic logging, a ~250-line typed FSM is dramatically easier to test and debug than LangGraph checkpoint serialization. | Low (FSM) / Medium-High (LangGraph) | Keep custom FSM; do not introduce LangGraph unless already battle-tested by the team. |
| **Database** | SQLite (WAL mode) | Zero external DB setup, single file, ships with Python, supports concurrent SSE reads while the agent persists events, enables <15-minute stranger setup. | Low | Use idempotent schema creation at FastAPI startup instead of Alembic migration scripts. |
| **Repo & Execution** | Git, GitHub REST (`httpx`), Docker Isolation | Git ensures deterministic diffs/rollbacks; `httpx` keeps GitHub PR calls explicit and lightweight; Docker isolates untrusted code and test execution. | High (Host Docker daemon / OS differences) | Primary: Docker (`--network=none`). Fallback via `SandboxBackend` abstraction: restricted local subprocess in an isolated temp dir with scrubbed env and allowlisted binaries (badged `RESTRICTED_SUBPROCESS` in UI). |
| **Live Updates** | Server-Sent Events (SSE) | Agent monitoring is server-to-client streaming; user actions (start, cancel, approve PR) are cleaner and more auditable as REST `POST` calls. | Low | Polling `GET /runs/{id}/timeline` every 2s if SSE proxy issues appear. |
| **Testing** | `pytest`, `Vitest` | Fast, standard test runners for Python backend/security/Trap Pack suites and React UI components. | Low | Focus `Vitest` on API contracts, diff parsing, and kill-switch/approval UI controls. |

---

## 4. Key Architectural Invariants

1. **No Direct Agent-to-OS Access:** The agent only invokes named tools registered in `ToolGate`; shell interpolation is forbidden everywhere.
2. **Single Source of Truth for Contracts:** Pydantic models in the backend define exact schemas reflected in the OpenAPI spec and mirrored in TypeScript interfaces.
3. **Idempotent Workspace Cleanup:** Every run isolates a fresh workspace clone/copy and removes temporary containers on completion, failure, or kill-switch abort.
4. **Fail-Closed Gateways:** Any ambiguous state, schema violation, container timeout, or missing verification condition fails safely (`FAILED_SAFE`) rather than continuing optimistically.
