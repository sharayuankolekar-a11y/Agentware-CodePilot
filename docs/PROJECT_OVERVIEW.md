# CodePilot — Project Overview (AGENTWARE 2026)

> **Track:** Developer Workflow — AGENTWARE 2026  
> **Target Build Window:** 36 Hours (Official Hackathon Window)  
> **Phase:** Pre-Kickoff Planning Specification (No Implementation Code)

---

## 1. Project Vision

**CodePilot** is an autonomous AI software engineering agent designed to take a software bug report or GitHub issue, independently investigate a repository, localize the defect, plan and apply a minimal repair, execute automated tests inside an isolated sandbox, recover from failed attempts, and produce a verified code patch with a full execution trace.

CodePilot is **not** a chatbot that suggests code snippets. It operates as an instrumented, tool-using engineering system governed by an explicit state machine and strict safety boundaries.

### Core Principles
1. **Tool-Driven Autonomy:** Every inspection, edit, and test run occurs through validated tools backed by real repository and test execution state.
2. **Verification Before Victory:** CodePilot must never claim success unless an independent verification gate confirms a valid diff, zero unauthorized edits, zero leaked secrets, and passing post-patch tests.
3. **Hostile-Input Resilience:** Issues, repository READMEs, source files, and test outputs are treated as untrusted inputs by default.
4. **Human Approval for External Side Effects:** Creating a GitHub Pull Request is strictly optional and paused behind an explicit human approval gate.
5. **Zero-Credential Local Demoability:** A judge or stranger must be able to clone, boot, and run the complete autonomous workflow locally in under 15 minutes without personal GitHub tokens.

---

## 2. Intended End-to-End Workflow

```text
GitHub Issue / Manual Bug Report / Local Demo Preset
        |
        v
[1] Issue Understanding & Sanitization
        |
        v
[2] Repository Inspection & Baseline Check
        |
        v
[3] Bug Localization
        |
        v
[4] Repair Planning (Policy-Checked)
        |
        v
[5] Minimal Code Modification
        |
        v
[6] Isolated Automated Testing
        |
        v
[7] Failure Analysis & Limited Recovery (Max 3 Retries)
        |
        v
[8] Final Verification Gate
        |
        v
[9] Optional Human-Approved PR -> Verified Patch + Execution Report
```

---

## 3. Target Deliverables & MVP Scope

### Must-Have MVP (End-to-End Within 36 Hours)
- Dark-mode React + TypeScript developer dashboard covering 8 operational views.
- FastAPI + Pydantic backend with SQLite (WAL mode) persistence and Server-Sent Events (SSE) live streaming.
- Provider-independent LLM abstraction supporting **Gemini API** and a genuine tool-executing **Mock LLM Provider**.
- Custom Finite State Machine (FSM) agent with bounded retries (`max_retries = 3`), token/call budgets, and wall-clock timeouts.
- Isolated Docker test execution sandbox (`--network=none`) with automatic restricted-subprocess fallback if Docker is unavailable.
- Global and per-run **Kill Switch**, secret redaction, filesystem/symlink fencing, and append-only audit trail.
- Three local Git-backed Python demo repositories demonstrating real bug localization, editing, test execution, failure recovery, and verification.

### Explicit Non-Goals (Out of Scope for 36 Hours)
- Multi-tenant authentication, SaaS billing, or cloud Kubernetes autoscaling.
- Arbitrary bash/shell access for the LLM.
- Automatic merging or unapproved pushing to remote GitHub repositories.
- Support for every programming language ecosystem beyond Python (`pytest`) and JS/TS (`Vitest`) test runners.

---

## 4. Documentation Map

- [System Architecture](SYSTEM_ARCHITECTURE.md)
- [Agent Workflow & Tool Contracts](AGENT_WORKFLOW.md)
- [Security Design](SECURITY_DESIGN.md)
- [Database Schema](DATABASE_SCHEMA.md)
- [API Specification](API_SPECIFICATION.md)
- [UI Wireframes](UI_WIREFRAMES.md)
- [Team Roles & Git Workflow](TEAM_ROLES.md)
- [36-Hour Roadmap](36_HOUR_ROADMAP.md)
- [Testing & Demo Strategy](TESTING_STRATEGY.md)
- [Trap Pack Preparation](TRAP_PACK_PREPARATION.md)
- [Submission Checklist](SUBMISSION_CHECKLIST.md)
- [Master Build Prompt](MASTER_BUILD_PROMPT.md)
