# Workflow Engine

## Demonstration queue

Phase 2.8 implements only the [independent BullMQ demonstration](../engineering/DEVELOPMENT_GUIDELINES.md#bullmq-worker). There is no workflow graph, business state or external side effect. The producer and worker validate version 1 of `demo.double`. A retained job ID suppresses duplicate adds, including a changed payload. The original result or failure remains until removal. Reusing a removed ID creates a new job.

Execution is at least once. Native BullMQ stalled-job recovery can redeliver work after a crash or lost lock, independently of normal processor retries. Doubling the same input is safe to repeat. Job IDs and retention cannot provide exactly-once execution. Future business operations need PostgreSQL idempotency checks, leases, reconciliation and a transactional outbox as described in the [database design](DATABASE_DESIGN.md). The workflow model and recovery mechanisms below remain planned.

## Model

MVP executes predefined, server-side workflow templates with a fixed graph and typed steps. Users may edit only schema-approved parameters, preview the resulting plan, and approve or reject it. MVP visualization is read-only. Dynamic user-authored DAG definitions and advanced drag-and-drop editing are deferred to Phase 11 and Phase 19 respectively. Workflow state remains separate from step execution state.

## States

Workflow states: `DRAFT`, `PLANNED`, `WAITING_FOR_APPROVAL`, `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `OUTCOME_UNKNOWN`, `CANCEL_REQUESTED`, `CANCELLED`.

Step states: `PENDING`, `READY`, `QUEUED`, `RUNNING`, `COMPLETED`, `FAILED`, `OUTCOME_UNKNOWN`, `SKIPPED`, `CANCEL_REQUESTED`, `CANCELLED`.

## Execution Properties

- Sequential and parallel tasks.
- Fixed template dependencies in MVP; dynamic dependencies, conditional execution, cycle detection and missing-dependency rejection when Phase 11 adds user-authored DAGs.
- Partial retries and checkpointed intermediate assets.
- Cancellations and bounded timeout/deadline handling.
- Idempotency keys scoped to workflow/request/step.
- Resource scheduling and concurrency limits.
- Failure recovery and artifact cleanup.

## Example DAG

```mermaid
flowchart TD
  Script[Generate or accept script] --> TTS[Generate narration]
  Script --> Scenes[Create animation scenes]
  TTS --> Mix[Mix narration and music]
  Scenes --> Render[Render scene animation]
  Mix --> Assemble[Assemble final video]
  Render --> Assemble
  Assemble --> Subs[Generate subtitles]
  Subs --> Embed[Embed subtitles]
  Embed --> Verify[Validate output]
  Verify --> Complete[Publish asset]
```

This is a future illustrative workflow (Phases 11–15), not an MVP template. It includes AI-assisted script/scene work only when selected by policy and deterministic rendering for media assembly.

## Workflow Execution DAG

```mermaid
flowchart LR
  A[Draft] --> B[Plan]
  B --> C[Validate]
  C --> D[Await approval]
  D --> E[Queue]
  E --> F[Ready steps]
  F --> G[Step execution]
  G --> H{Success?}
  H -->|Yes| I[Dependents ready]
  I --> J{Remaining?}
  J -->|Yes| F
  J -->|No| K[Complete]
  H -->|No| L{Retry?}
  L -->|Yes| F
  L -->|No| M[Failed]
  G --> N{Cancel?}
  N -->|Yes| O[Cancel]
```

## Delivery and Retry

Redis/BullMQ may deliver jobs at least once. Execution therefore must tolerate duplicate delivery. Each side effect and worker operation uses an idempotency scope and checks or recreates outputs safely. Timeouts, worker crashes, and replayed jobs must not double-charge external APIs or publish ambiguous partial assets.

PostgreSQL is the source of truth. The transaction that creates an execution/step also creates a unique outbox event; a retryable publisher claims outbox rows safely and submits deterministic queue job IDs. Crash-before-publish is recovered by lease expiry and republish. Crash-after-publish-before-mark may publish again; consumers state-check and deduplicate. A reconciler repairs missing/stalled queue deliveries from durable DB state. No exactly-once delivery is claimed.

Each worker atomically acquires a DB lease for the step, checks its state/idempotency scope, and persists the result and follow-up outbox events transactionally. Lease expiry permits recovery after worker crash. Retry only classified transient failures, using capped exponential backoff with jitter and a maximum attempt count; validation, authorization, policy and unsupported-format failures are permanent. Exhausted jobs are quarantined with sanitized diagnostics for operator review rather than silently discarded. Stalled BullMQ jobs are reconciled against DB state.

Before a potentially chargeable provider call, persist an external-call intent and stable idempotency key. Use provider-side idempotency where supported. When outcome is uncertain and provider idempotency/status lookup is unavailable, mark `OUTCOME_UNKNOWN`, do not automatically repeat, and require status reconciliation or explicit user-approved retry. Every retry rechecks consent scope/expiry, Free Only, budget, privacy, and fallback permission. Fallback must not broaden policy or silently select a paid provider.

## Resource Scheduling

The scheduler considers worker type, RAM/disk/CPU estimates, queue depth, model availability, user quotas, and optional GPU availability. Heavy AI work remains optional and concurrency limited.

## Failure and Cancellation

- Workflow-level failure stops unsatisfied dependents and records a recovery recommendation.
- Cancellation marks cancel requested immediately, then running steps receive a cancellation signal or finish at a safe checkpoint; terminate FFmpeg child processes and remove partial outputs.
- Intermediate assets are retained according to policy and temporary files are cleaned.
- Manual recovery may rerun a step, replace a parameter, or create a corrected workflow version.
- Reconciliation detects missing queue deliveries, expired leases, uncertain provider outcomes, and orphaned intermediate/final assets; recovery is idempotent and emits an operator-visible status.

## Checkpointing

Checkpoint only immutable intermediate assets and validated step outputs. Do not checkpoint secrets or private provider payloads. Resuming should verify source artifacts and graph version before continuing.
