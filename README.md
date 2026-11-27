# CodePilot — AGENTWARE 2026

**Autonomous AI Software Engineering Agent (Developer Workflow Track)**

> **Current Status:** Pre-Kickoff Planning Phase Only  
> No application source code, scripts, or prototypes exist in this repository yet. All files below contain architecture, specifications, wireframes, team coordination, and checklists prepared for immediate execution at official hackathon kickoff.

---

## Vision

CodePilot receives a bug report or GitHub issue, independently inspects a repository, localizes the root cause, plans and applies a minimal patch, executes tests inside an isolated sandbox, recovers from failures within strict budgets, and produces a verified code patch with a full audit trail. External GitHub Pull Request creation is optional and requires explicit human approval.

---

## Planning Documentation Index

| # | Document | Purpose |
| :--- | :--- | :--- |
| 1 | [Project Overview](docs/PROJECT_OVERVIEW.md) | Vision, end-to-end workflow, MVP scope, and non-goals |
| 2 | [System Architecture](docs/SYSTEM_ARCHITECTURE.md) | System diagram, stack evaluation, 36-hour fallbacks, and invariants |
| 3 | [Agent Workflow](docs/AGENT_WORKFLOW.md) | FSM diagram, state rules, mechanisms, budgets, and tool contracts |
| 4 | [Security Design](docs/SECURITY_DESIGN.md) | Threat model, Docker/path/secret defenses, and attack-response matrix |
| 5 | [Database Schema](docs/DATABASE_SCHEMA.md) | SQLite (WAL) tables, columns, relationships, and indexes |
| 6 | [API Specification](docs/API_SPECIFICATION.md) | REST `/api/v1` endpoints, SSE stream, and approval/kill-switch APIs |
| 7 | [UI Wireframes](docs/UI_WIREFRAMES.md) | Dark-mode design system and textual wireframes for all 8 pages |
| 8 | [Team Roles](docs/TEAM_ROLES.md) | Team of 4 ownership, API contract freeze, and Git conflict rules |
| 9 | [36-Hour Roadmap](docs/36_HOUR_ROADMAP.md) | Hour-by-hour build schedule and descope triggers |
| 10 | [Testing Strategy](docs/TESTING_STRATEGY.md) | Zero-credential local demo scenarios, MockLLM rules, `pytest` & `Vitest` |
| 11 | [Trap Pack Preparation](docs/TRAP_PACK_PREPARATION.md) | 11 adversarial/failure readiness scenarios and expected safe behaviour |
| 12 | [Submission Checklist](docs/SUBMISSION_CHECKLIST.md) | 15-minute quickstart, repo hygiene, traces, and 3-min demo video plan |
| 13 | [Master Build Prompt](docs/MASTER_BUILD_PROMPT.md) | Kickoff prompt to build, test, and verify CodePilot from scratch |
