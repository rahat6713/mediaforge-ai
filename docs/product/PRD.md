# Product Requirements Document

**Status:** Proposed — Phase 0 planning only  
**Project:** MediaForge AI  
**Primary audience:** Contributors, reviewers, and future implementation agents

## 1. Problem

Users need a practical way to perform common multimedia operations and combine them with optional AI capabilities without requiring paid subscriptions or deep command-line knowledge. Existing tools are often fragmented, vendor-specific, expensive, or unsafe to automate.

## 2. Goals

- Provide local-first media creation, editing, transformation, and workflow orchestration.
- Prefer deterministic libraries and avoid unnecessary AI usage.
- Support optional local and hosted AI providers through provider-independent abstractions.
- Produce inspectable execution plans and human approval points.
- Isolate projects and media by user/workspace.
- Run useful workflows on a 16 GB CPU-only development machine without assuming CUDA.
- Establish a portfolio-quality repository with clear documentation and incremental releases.

## 3. Non-Goals for the MVP

- No guarantee of real-time 4K generative workloads on CPU hardware.
- No autonomous unrestricted agent execution.
- No mandatory external API, vector database, or RAG dependency.
- No unrestricted plugin marketplace or dynamically downloaded code execution.
- No production guarantees or public SaaS deployment in Phase 0.

## 4. Personas

| Persona | Needs | Key concerns |
|---|---|---|
| Local creator | Fast editing and subtitle/voiceover tools | Privacy, CPU performance, cost |
| Educator | Educational scenes, narration, diagrams | Accuracy, editing, export quality |
| Developer/portfolio reviewer | Inspectable architecture and workflows | Traceability, testing, extensibility |
| Small team | Reusable workflows and project assets | Permissions, isolation, storage |
| Administrator | Queue and provider health | Resource use, failures, policy enforcement |

## 5. Functional Scope

The portfolio MVP is V0.3 (Phases 8–10), built on the usable V0.1 and V0.2 foundations. It includes local user/project management, uploads, bounded deterministic image/video operations and basic audio-track processing, a trusted internal plugin registry, predefined server-side workflows with editable permitted parameters, plan preview and approval, read-only workflow visualization, background processing, cancellation and safe retries, real-time progress, deterministic routing, a mock provider, and at least one implemented real local AI capability that users may opt into, plus minimal opt-in prompt optimization/comparison and independent cost/privacy enforcement. Users may edit permitted parameters and approve or reject plans. A general-purpose visual DAG editor is not required for MVP. See [FEATURES.md](FEATURES.md) and [ROADMAP.md](ROADMAP.md) for phase boundaries.

### Core user journeys

1. Upload media and submit a manual operation.
2. Submit a natural-language request and receive a validated plan.
3. Preview, edit, and approve the plan.
4. Execute predefined workflow steps, receive progress, and safely retry eligible failures.
5. Preview/download assets and inspect the execution decision.
6. Discover provider/resource availability and apply cost/privacy policies.

## 6. Execution Modes

| Mode | AI use | Unsupported AI operation | Policy |
|---|---|---:|---|
| Traditional | Never invoke inference | Unsupported | Deterministic/manual |
| AI | Use suitable AI capabilities | Fail if unavailable | User/provider policy |
| Smart | Intent-driven routing | Clarify, bypass, or reject | Cost/privacy/resource aware |

Cost policy is independent of execution mode and data-sharing policy. Free Only forbids chargeable API execution, including when pricing is unknown. Local-only privacy prevents external provider transfer, even for free API tiers. External inference consent is required before any planning, classification, or optimization request transmits user information; plan approval is a separate gate before queued, expensive, or destructive execution.

## 7. System Requirements

- Schema-first validation for inputs and outputs.
- Allowlisted media operations and bounded resource consumption.
- Idempotent requests and safe retries.
- At-least-once queue delivery with explicit replay safety.
- Structured, sanitized logs and progress events.
- Auditability of routing and provider decisions.
- Explicit approval for external processing and costly/destructive actions.
- PostgreSQL is the durable workflow source of truth; an outbox safely publishes work to the at-least-once queue.
- User/workspace isolation for assets and retrieval results.

## 8. Success Measures

These are future measurable targets, not current achievements:

- Deterministic operations remain available in offline CPU-only mode.
- Natural-language requests are routed without invoking AI when exact matching suffices.
- Execution plans pass schema and capability validation before jobs enter a queue.
- Sensitive fields and generated shell commands never reach logs or worker commands.
- MVP workflows are demonstrable locally with mock and local providers.

Exact numerical targets will be established after baselines are measured.

## 9. Risks

- CPU-only inference may be slow or unavailable.
- Heavy models may exhaust RAM/disk or block shared resources.
- External provider behavior and pricing change independently.
- Media files and model outputs can contain malicious content or unsafe instructions.
- AI routing can misclassify ambiguous requests.
- Workflow complexity can outgrow a modular monolith before scale requires separation.

## 10. Acceptance Criteria

Phase 0 acceptance requires the complete documentation set, MVP/advanced boundaries, architecture diagrams, security and cost/privacy decisions, a route matrix, workflow/DB design, and an approved review handoff. Implementation acceptance belongs to later phases.
