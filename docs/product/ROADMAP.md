# Development Roadmap

The owner approved Phase 0 and accepted Phase 1. Phase 2.11 is technically complete after successful local and hosted verification. Phase 2.12 is next and has not started. Manual accessibility checks remain open.

## Incremental Releases

- **V0.1 — Foundation (Phases 0–3):** reviewed plan, development foundation, monorepo, database, authentication. Demonstration: buildable skeleton with tested user/project boundary.
- **V0.2 — Functional media processing (Phases 4–7):** uploads, internal capabilities, bounded deterministic media, background queue. Demonstration: upload and process an image/video, inspect output, observe progress, cancel and safely retry.
- **V0.3 — AI-enabled portfolio MVP (Phases 8–10):** provider boundary, optional local capability, mock provider, minimal opt-in prompt optimization, deterministic intelligent routing, policy gates. Demonstration: preview/edit/approve a predefined plan; run a local/mock-assisted workflow with progress and cost/privacy inspection.
- **V0.4 — Workflow orchestration and agents (Phases 11–12):** dynamic DAG execution and only justified bounded agents. Demonstration: validate, run, resume, and recover a user-defined DAG under budgets.
- **V0.5 — Multimedia intelligence (Phases 13–16):** advanced audio/subtitles, image intelligence, animation, optional generative video. Demonstration: one measured end-to-end capability per selected modality; optional heavy models are not prerequisites.
- **V0.6 — MCP and applicable RAG (Phases 17–18):** secure integrations only where use cases justify them. Demonstration: scoped async tool access and/or evaluated, isolated retrieval.
- **V0.7 — Advanced UX, monitoring, and evaluation (Phases 19–21):** advanced editing UX, observability, repeatable evaluation. Demonstration: accessible advanced editor plus reproducible operational/evaluation evidence.
- **V1.0 — Hardening, deployment, and portfolio release (Phases 22–24):** security/resilience, reproducible deployment, truthful portfolio demo. Demonstration: clean setup, verified smoke path, limitations and recovery documented.

Frontend functionality is delivered incrementally alongside the features it serves; Phase 19 is advanced UX and workflow editing, not the first usable interface. Optional technologies do not gate earlier releases.

## Phase 0 — Product Planning and Architecture

- **Objective:** Establish requirements and technical architecture.
- **Dependencies:** Repository availability and hardware constraints.
- **Scope:** Product, architecture, security, data, routing, plugins, workflows, roadmap.
- **Deliverables:** Required Markdown documentation set.
- **Acceptance:** Human-reviewable docs, no implementation files or dependency changes.
- **Testing:** Link and Mermaid validation where tools exist.
- **Status:** Completed and approved; the owner accepted the architectural baseline.
- **Exclusions:** Source code, infrastructure, dependencies, providers, models, commits.

## Phase 1 — AI-Assisted Development Foundation

Objective: configure optional, reviewed Copilot development instructions. Dependencies: Phase 0.2 corrections approved by human. Scope: repository and scoped instructions, reusable agent skills, a read-only reviewer agent, a pre-tool security guard, diagnostics, and MCP configuration. Deliverables: active development aid and context conventions. Acceptance: static and automated validation, evidence-based documentation synchronization, and final owner review. Testing: instruction review, YAML/JSON and link checks, hook syntax and automated tests. Status: completed and owner-accepted. The implementation includes repository instructions and skills, a read-only reviewer agent, executable security tooling, automated tests, and MCP configuration. Permanent single-hook runtime enforcement verification has passed. Exclusions: runtime application AI features and application implementation.

## Phase 2 — Monorepo and Application Infrastructure

Phase 2 builds on Phase 1. Its goal is a reproducible local workspace with clear application and package boundaries, repeatable installation, linting, builds and tests. Application data models, authentication, production media jobs, AI execution and deployment remain in later phases.

### Implemented

- **2.1 — Monorepo initialization.** pnpm workspaces, Turborepo and root scripts.
- **2.2 — Shared development tooling.** Strict TypeScript, ESLint and Prettier configurations.
- **2.3 — Express backend foundation.** Version and liveness routes, request logging, security middleware and graceful shutdown.
- **2.4 — React frontend foundation.** The dashboard uses demonstration data and local media.
  - **2.4.1 — React application foundation.** Vite, routing and public configuration.
  - **2.4.2 — Design system.** Shared styles and reusable components.
  - **2.4.3 — Application shell and navigation.** Responsive navigation, search and menus.
  - **2.4.4 — Cinematic dashboard.** Media showcase, prompt composer, Quick Create and sample activity.
  - **2.4.5 — Responsive refinement and implementation verification.** Browser, interaction and local playback checks completed. Manual assistive-technology testing and the final contrast audit remain pending. Full WCAG conformance has not been established.
- **2.5 — Shared Contracts and Configuration.** Browser-safe Zod response schemas, inferred API types, shared URL validation, separate server and public settings, and focused contract and configuration checks.
- **2.6 — Docker Compose and Local Infrastructure.** Verified local PostgreSQL and Redis with file-backed credentials, loopback ports, resource limits, health checks and persistence across container recreation.
- **2.7 — Health and Readiness Checks.** The host API checks authenticated PostgreSQL and Redis connectivity concurrently, reports retryable HTTP 503 during outages and keeps process liveness independent.
- **2.8 — BullMQ Worker Foundation.** Independent Redis worker and local producer, validated demonstration job, bounded retries and retention, graceful shutdown and [isolated delivery checks](../engineering/TESTING_STRATEGY.md#isolated-bullmq-check). Phase 7 retains durable media job orchestration.
- **2.9 — Automated Testing Infrastructure.** Jest, Supertest and React Testing Library extend existing Node regressions across six workspaces. [Local verification and Jest coverage](../engineering/TESTING_STRATEGY.md#jest-coverage-baseline) include HTTP, logging, lifecycle, UI and shared package checks.
- **2.10.1 — GitHub Actions CI implementation and local validation.** The [workflow](../../.github/workflows/ci.yml) checks installation, formatting, lint, types, builds, Node and Jest tests, security regressions and coverage files. Deployment remains deferred.
- **2.10.2 — Owner-supervised GitHub Actions verification.** [Hosted runs and artifact inspection](../../development/progress/COMPLETED_TASKS.md#completed-tasks--phase-2102) confirmed push execution on `main`, pnpm cache restoration and delivery of Jest reports matching the local baseline.
- **2.11 — Frontend and Backend Integration with Playwright.** The dashboard checks API identity, liveness and readiness with shared schemas and bounded recovery. [Chromium checks](../engineering/TESTING_STRATEGY.md#playwright-browser-checks) exercise real cross-origin HTTP and separate intercepted failures. Activity remains sample data.
- **2.11.4–2.11.8 — Playwright GitHub Actions integration and verification.** [CI #7](../../development/progress/COMPLETED_TASKS.md#phase-2118--hosted-verification-and-closure) passed Ubuntu validation and all seven scenarios in the [dependent Windows Chromium job](../engineering/TESTING_STRATEGY.md#browser-ci).

### Planned

Each step requires owner approval before implementation.

| Phase | Scope |
|---|---|
| **2.12 — Engineering Foundation Verification and Closure** | Verify the workspace, infrastructure, architecture consistency and security. Synchronize documentation, record limitations and obtain owner acceptance before Phase 3. |

## Phase 3 — Database, Prisma and Authentication

Objective: implement data foundation and user isolation. Dependencies: Phase 2. Scope: PostgreSQL, Prisma, migrations, registration/login/sessions/RBAC. Deliverables: tested API and database. Acceptance: cross-user access tests pass. Testing: unit/integration/security tests. Status: not started. Exclusions: external provider integration.

## Phase 4 — Media Management

Objective: support project-scoped asset lifecycle. Dependencies: Phase 3. Scope: local storage abstraction, signed URLs, metadata, versions, and the initial usable project/asset screens. Deliverables: upload/download/delete APIs and UI. Acceptance: signatures and ownership validated. Testing: upload, traversal, lifecycle tests. Status: not started. Exclusions: media processing.

## Phase 5 — Trusted Capability Interface and Registry

Objective: introduce trusted capability discovery. Dependencies: Phase 2/4. Scope: minimal typed internal capability interface and explicit in-process registry, health/configuration only as needed. Deliverables: mock and internal capability implementations. Acceptance: schemas validate and no dynamic code executes. Testing: capability contract tests. Defer a general SDK/manager until multiple real plugins justify it. Status: not started. Exclusions: marketplace/downloadable plugins.

## Phase 6 — Deterministic Media Processing

Objective: implement bounded deterministic image/video operations and basic video audio-track inspection, extraction, and compatible processing. Dependencies: Phase 4/5. Scope: proposed MP4/H.264/AAC video, WAV/MP3 audio and JPEG/PNG/WebP images, up to 1080p, 30 FPS normalization where appropriate, 48 kHz video audio, and one initial video-processing job at a time; these are configurable proposals, not performance guarantees. Deliverables: controlled media worker and validated outputs. Acceptance: media matrix and safety requirements in [SYSTEM_DESIGN.md](../architecture/SYSTEM_DESIGN.md) pass fixture-based checks. Standalone audio intelligence is Phase 13. Status: not started. Exclusions: hosted AI.

## Phase 7 — Background Processing and Queues

Objective: make media jobs durable and observable. Dependencies: Phase 3/6. Scope: PostgreSQL transactional outbox, Redis/BullMQ delivery, SSE, bounded backoff/jitter retries, leases, cancellation, reconciliation and quarantine. Deliverables: worker and job API. Acceptance: crash-before/after-publish recovery, duplicate delivery, stalled-job repair, uncertain provider outcome handling, and cancellation are verified; no exactly-once claims. Testing: failure/timeout/concurrency/outbox tests. Status: not started. Exclusions: exactly-once assumptions.

## Phase 8 — AI Provider Abstraction

Objective: support provider-independent AI access. Dependencies: Phase 5/7. Scope: mock provider and at least one implemented real local AI capability, opt-in for user execution; a separate Python/FastAPI inference process is optional and justified only by model dependency/isolation needs. Hosted adapters remain optional and require prior external-inference consent. Deliverables: minimal provider boundary. Acceptance: deterministic Free Only/privacy authorization and budget checks; unknown cost is not treated as free. Test with mocks and contract tests. Status: not started. Exclusions: silent paid fallback.

## Phase 9 — Prompt Optimization Engine

Objective: offer minimal prompt optimization without changing intent. Dependencies: Phase 8. Scope: deterministic or user-opt-in optimization and structured before/after comparison. Acceptance: preserve stated constraints and ambiguity; include optimizer calls, latency, tokens, cost and local resource use in comparisons. Skip simple deterministic operations. Test against an unoptimized baseline. Status: not started. Exclusions: automatic optimization, mandatory external calls, semantic caching.

## Phase 10 — Intelligent Routing

Objective: route requests by deterministic/local/hybrid/external strategy. Dependencies: Phase 5/8/9. Scope: deterministic typed routing and capability matching first; bounded AI only where needed. Deliverables: routing service and inspector. Acceptance: 20+ routing cases pass; consent, cost, privacy, authorization and budgets are enforced outside model output. Provider calls use timeouts, bounded retries and circuit breaking; fallback must satisfy the same consent and cost limits. Status: not started. Exclusions: unrestricted external reasoning.

## Phase 11 — Workflow Orchestration

Objective: add dynamic DAG orchestration beyond MVP predefined server-side workflows. Dependencies: Phase 7/10. Scope: user-authored graph definitions, sequencing, dependencies, bounded parallelism, retries and checkpointing. Deliverables: workflow API/UI. Acceptance: cycles, partial failure and cancellation handled. Testing: state-machine and concurrency tests. Status: not started. Exclusions: distributed scheduler scale.

## Phase 12 — Agentic AI

Objective: add bounded specialist agents where justified. Dependencies: Phase 9–11. Scope: planning, script, creative, validation, recovery agents. Deliverables: constrained agent service. Acceptance: iteration/budget limits and approval gates. Testing: malicious and budget exhaustion scenarios. Status: not started. Exclusions: autonomous shell execution.

## Phase 13 — Audio Processing and Subtitles

Objective: add advanced audio intelligence and subtitle workflows. Dependencies: Phase 6/8/11. Scope: TTS/STT, translation, cue editing and optional local models. Deliverables: audio/subtitle studios. Acceptance: timestamp and codec validation. Basic audio-track extraction/processing is already in Phase 6. Testing: fixture and language tests. Status: not started. Exclusions: voice cloning without rights controls.

## Phase 14 — Image Intelligence

Objective: support image operations and optional generation. Dependencies: Phase 6/8. Scope: Sharp, rembg, optional Stable Diffusion. Deliverables: image studio and provenance. Acceptance: resource-aware optional profiles. Testing: format/security tests. Status: not started. Exclusions: mandatory GPU.

## Phase 15 — Programmatic Animation

Objective: add timeline and Motion Canvas workflows. Dependencies: Phase 11/13/14. Scope: declarative scenes and render jobs. Deliverables: animation studio. Acceptance: no arbitrary scene code execution. Testing: render fixture snapshots. Status: not started. Exclusions: unrestricted scripting.

## Phase 16 — Optional Generative Video

Objective: integrate optional text/image-to-video adapters. Dependencies: Phase 14/15/CPU resource policy. Scope: ComfyUI or specialized adapters. Deliverables: capability discovery and previews. Acceptance: hardware/policy limits enforced. Testing: mock adapter and graceful degradation. Status: not started. Exclusions: assumptions of available GPU or baseline speed.

## Phase 17 — MCP Server

Objective: expose approved capabilities to MCP clients. Dependencies: Phase 11/agentic boundaries. Scope: tool discovery, auth, approval, async jobs. Deliverables: MCP server. Acceptance: asset and permission scoping. Testing: protocol and authorization tests. Status: not started. Exclusions: MCP replacing internal APIs.

## Phase 18 — RAG Integration Where Justified

Objective: add workspace-scoped retrieval for documented use cases. Dependencies: Phase 3/5/8. Scope: ingestion, pgvector/hybrid retrieval, attribution/evaluation. Deliverables: optional RAG service. Acceptance: isolation and source attribution. Testing: retrieval and leakage tests. Status: not started. Exclusions: RAG as MVP dependency.

## Phase 19 — Advanced Frontend and Workflow Visualization

Objective: improve the already usable frontend with advanced workflow editing and accessibility. Dependencies: Phase 11 and prior studios. Scope: drag-and-drop React Flow DAG editor, advanced progress/inspector, themes and accessibility. Deliverables: advanced UI, not the first working interface. Acceptance: keyboard and responsive validation. Testing: RTL and Playwright. Status: not started. Exclusions: fidelity to nonexistent screenshots.

## Phase 20 — Monitoring and Observability

Objective: add operational telemetry. Dependencies: Phase 7/11. Scope: OpenTelemetry, metrics/logging/tracing. Deliverables: dashboards and alerts. Acceptance: trace from API to worker to output. Testing: telemetry integration tests. Status: not started. Exclusions: mandatory SaaS monitoring.

## Phase 21 — AI Evaluations and Benchmarking

Objective: measure routing and prompt quality. Dependencies: Phase 10/12. Scope: deterministic datasets, malicious cases, provider fallback. Deliverables: evaluation runner/reporting. Acceptance: measured baselines clearly labeled. Testing: repeatable eval suites. Status: not started. Exclusions: fabricated benchmarks.

## Phase 22 — Production Hardening

Objective: improve security and resilience. Dependencies: earlier implementation. Scope: threat review, quotas, cleanup, secret handling. Deliverables: hardening backlog and fixes. Acceptance: documented critical risks resolved or accepted. Testing: security and load tests. Status: not started. Exclusions: unsupported compliance claims.

## Phase 23 — Deployment and CI/CD

Objective: establish reproducible deployment. Dependencies: Phase 22. Scope: containerization, GitHub Actions, optional compose profiles. Deliverables: deployment manifests/docs. Acceptance: repeatable build and smoke test. Testing: CI and environment validation. Status: not started. Exclusions: cloud vendor lock-in.

## Phase 24 — Portfolio Documentation and Demonstration

Objective: present a coherent portfolio result. Dependencies: all chosen phases. Scope: demo, architecture story, screenshots, limitations. Deliverables: showcase assets and release notes. Acceptance: no unsupported feature claims. Testing: end-to-end smoke demo. Status: not started. Exclusions: claims of production readiness.
