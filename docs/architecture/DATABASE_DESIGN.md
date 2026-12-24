# Conceptual Database Design

**Status** — The data model remains proposed. Phase 2.6 provides [local services](../engineering/DEVELOPMENT_GUIDELINES.md#local-infrastructure) without Prisma, migrations or application tables.

Phase 2.7 limits native API access to authenticated connectivity checks. The [PostgreSQL adapter](../../apps/api/src/health/postgres.ts) issues only `SELECT 1;` through a process-local pool with two slots by default. The [Redis adapter](../../apps/api/src/health/redis.ts) authenticates each connection and requires `PONG`. Neither operation needs a migration or writes application data. When Prisma arrives, consolidate connection ownership or explicitly budget both pools. Phase 2.8 gives the [demonstration producer and worker](../engineering/DEVELOPMENT_GUIDELINES.md#bullmq-worker) independent Redis connections. Neither accesses PostgreSQL or implements the outbox described below.

PostgreSQL 17 initializes a UTF-8 `mediaforge` database with the configurable bootstrap superuser `mediaforge_dev`. Its cluster persists in `postgres_data` at `/var/lib/postgresql/data`. Application roles and permissions remain Phase 3 work. Redis stores append-only data in `redis_data` at `/data`. The `everysec` policy can lose recent writes on a crash. The `noeviction` policy rejects memory-growing writes at the limit to protect queued jobs. Volumes provide persistence across recreation. They still need separate backups.

## Storage Boundary

PostgreSQL stores identity, relationships, execution state, metadata, audit records, and usage. Binary media and model artifacts stay in a storage abstraction (local filesystem or S3-compatible object storage). Only storage keys, hashes, metadata, and retention fields belong in database rows.

## MVP Entities

| Entity | Purpose | Key relationships |
|---|---|---|
| User | Account identity | Has sessions, projects, usage/audit records |
| Session | Revocable login/refresh state | Belongs to user |
| Project | Logical media workspace | Belongs to user/workspace; owns assets/workflows |
| MediaAsset | Stored source/generated asset | Belongs to project; has versions |
| AssetVersion | Immutable stored content/version | Belongs to asset; references storage key |
| Workflow | Reusable execution definition | Belongs to project/user; has versions/executions |
| WorkflowVersion | Immutable DAG JSON | Belongs to workflow |
| WorkflowStep | Step in a workflow version | Has dependencies and plugin/provider config |
| WorkflowDependency | DAG edge | Step-to-step, validated acyclic |
| WorkflowExecution | Runtime workflow instance | Belongs to version/project |
| StepExecution | Runtime step state/result | Belongs to workflow execution |
| Plugin | Trusted capability metadata | Referenced by workflow steps |
| AIProvider | Configured provider adapter | Has models; produces usage records |
| AIModel | Optional model metadata | Belongs to provider |
| PromptTemplate | Reusable prompt definition | Has prompt versions |
| PromptVersion | Immutable prompt text/context | Belongs to template |
| AIUsageRecord | Tokens/cost/compute/latency facts | Linked to user/execution/provider |
| IdempotencyRecord | Request replay result | Scoped to user/operation/key |
| OutboxEvent | Durable intent to publish work to Redis | Created atomically with execution/step state |
| AuditLog | Security-sensitive state changes | Linked to actor and subject where applicable |
| Notification | User-visible event | Belongs to user |

## Future/Extension Entities

Workspace, WorkspaceMembership, RAGDocument, DocumentChunk, Embedding, ResourceUsageRecord, and provider credentials/secret references become additions once justified. Credentials should reference a secret manager rather than storing plaintext. Lease ownership, lease expiry, attempt count, and external-call state belong on durable step/outbox records where needed; Redis is not authoritative state.

## Relationships

- User 1→many Projects/Sessions
- Project 1→many Assets/Workflows
- Asset 1→many AssetVersions
- Workflow 1→many WorkflowVersions and Executions
- WorkflowVersion 1→many WorkflowSteps
- Step→many Dependencies and StepExecutions
- WorkflowExecution 1→many StepExecutions
- Provider 1→many Models and UsageRecords
- PromptTemplate 1→many PromptVersions
- User 1→many AuditLogs/Notifications/IdempotencyRecords
- WorkflowExecution/StepExecution 1→many OutboxEvents (by aggregate ID and event type)

## Entity Relationship Diagram

```mermaid
erDiagram
  USER ||--o{ SESSION : has
  USER ||--o{ PROJECT : owns
  PROJECT ||--o{ MEDIA_ASSET : contains
  MEDIA_ASSET ||--o{ ASSET_VERSION : has
  PROJECT ||--o{ WORKFLOW : contains
  WORKFLOW ||--o{ WORKFLOW_VERSION : versions
  WORKFLOW_VERSION ||--o{ WORKFLOW_STEP : includes
  WORKFLOW_STEP ||--o{ WORKFLOW_DEPENDENCY : source
  WORKFLOW_STEP ||--o{ WORKFLOW_DEPENDENCY : target
  WORKFLOW_VERSION ||--o{ WORKFLOW_EXECUTION : executes
  WORKFLOW_EXECUTION ||--o{ STEP_EXECUTION : contains
  WORKFLOW_STEP ||--o{ STEP_EXECUTION : instantiates
  USER ||--o{ PROMPT_TEMPLATE : creates
  PROMPT_TEMPLATE ||--o{ PROMPT_VERSION : versions
  AI_PROVIDER ||--o{ AI_MODEL : provides
  AI_PROVIDER ||--o{ AI_USAGE_RECORD : bills
  USER ||--o{ AI_USAGE_RECORD : incurs
  WORKFLOW_EXECUTION ||--o{ AI_USAGE_RECORD : attributes
  USER ||--o{ AUDIT_LOG : acts
  USER ||--o{ NOTIFICATION : receives
  USER ||--o{ IDEMPOTENCY_RECORD : scopes
  WORKFLOW_EXECUTION ||--o{ OUTBOX_EVENT : publishes
  STEP_EXECUTION ||--o{ OUTBOX_EVENT : schedules
```

## Keys and Constraints

- UUID or ULID primary keys are preferred for externally visible identifiers.
- Each foreign key is indexed when used in ownership/filter queries.
- Unique: normalized account identifier (for example lower-case email), `(project_id, asset_name/version)` where meaningful, provider adapter identifier plus model name, workflow step identifier within a version, `(scope, operation, idempotency_key)`.
- Outbox event identifier is a primary key; enforce unique `(aggregate_type, aggregate_id, event_type, sequence)` or equivalent deterministic event key to prevent duplicate logical publication.
- Step execution unique key is `(workflow_execution_id, workflow_step_id, attempt_scope)`; use explicit unique-conflict handling to load and return the existing result rather than repeat a side effect.
- Storage object keys include random components and user/project scope; database keys do not expose filesystem paths.
- Soft-delete with `deleted_at` for user assets/projects where recovery or references require it.

## Indexing Strategy

Index foreign keys and frequent filters: project owner/user, asset state/type, workflow execution state/started time, step execution state/lease expiry, usage period/provider, audit actor/time, and notification user/read state. Outbox indexes include `(published_at, available_at, created_at)` for publisher polling, `(locked_until)` for claim recovery, and a unique event key. Composite indexes should match common access patterns. Add pgvector indexes only if RAG is implemented and retrieval measurements justify them.

## JSONB Usage

Use JSONB for plugin input/output snapshots, workflow DAG configuration, routing decisions, and validated provider metadata. Require application/Pydantic/Zod schema validation before persistence and store schema/version fields. Do not place sensitive credential values or unbounded binary payloads in JSONB.

## Transactions and Concurrency

### PostgreSQL Outbox and Redis Delivery

PostgreSQL is the durable source of truth for workflow/step state, idempotency, leases, and pending publication. Redis/BullMQ is a delivery mechanism only; delivery is at least once, never exactly once. In one PostgreSQL transaction, reserve the request idempotency key and create the workflow execution plus an `OutboxEvent`. Suggested event fields: `id` (stable event ID), `aggregate_type`, `aggregate_id`, `event_type`, `sequence`, `payload_version`, validated minimal `payload`, `created_at`, `available_at`, `published_at`, `attempt_count`, `last_error_code`, `locked_by`, `locked_until`, and optional `correlation_id`. Do not put credentials, raw prompts, or media bytes in the payload.

Publisher workers claim eligible rows using a safe concurrent claim (for example row locks with skip-locked semantics or an atomic compare-and-set lease), publish a deterministic BullMQ job ID derived from the outbox event ID, then mark the event published. If the process crashes before publish, the lease expires and the row is retried. If it crashes after publish but before marking, publication repeats with the same queue ID; the consumer still handles duplicates because queue deduplication is not the correctness boundary. Apply bounded exponential backoff with jitter and a maximum attempt count; quarantine exhausted events for inspection without deleting durable execution state.

Workers acquire step leases atomically in PostgreSQL, checking current state, lease expiry, cancellation and unique idempotency scope before execution. They persist result/state changes and any next outbox event in one transaction. Duplicate event delivery that finds an already completed step returns the stored result without re-running it. Expired worker leases and stalled queue jobs are reconciled from PostgreSQL state. A periodic reconciler finds queued/running states missing a live queue delivery, stale leases, unpublished/long-stuck outbox records, and Redis jobs with no valid database execution; it republishes or quarantines safely and emits an operator-visible diagnostic.

Before a provider call, persist an external-call intent and stable idempotency key. Use provider-side idempotency when supported. If the provider outcome is uncertain after timeout/crash and it offers no idempotency/reconciliation API, mark the step `OUTCOME_UNKNOWN`, do not automatically repeat a potentially chargeable request, and require a status check or explicit user-approved retry. Consent, Free Only, budget, and fallback policy are revalidated immediately before every call and retry. This reduces duplicate charges but cannot guarantee exactly-once behavior across an external provider boundary.

Use database transactions for idempotency reservation, execution creation, step state transitions, and outbox writes. Use optimistic version checks for editable plans and appropriate pessimistic/atomic lease claims for competing workers. Handle unique conflicts as expected concurrency outcomes by reading the winning row and returning its durable state, not by treating every conflict as an internal error.

### Backup and Restore

For local-first use, document/operator-run PostgreSQL logical backups on a defined schedule and retention window; encrypt backups and store them outside the application data directory with filesystem permissions restricted to the owner. No backup script is part of this design. For a consistent restore point with local media, pause new uploads and execution writes, stop or drain workers, back up PostgreSQL and the media asset tree within the same quiesced boundary, then resume. Restore into an isolated PostgreSQL instance and asset directory first; verify schema migrations, row counts, asset hashes, ownership links and representative media decodability before replacing the active instance. Periodically test restoration, not only backup creation.

After restore, reconcile database asset references against scoped storage objects to identify missing and orphaned assets, and reconcile queued/running executions from durable state/outbox; never assume Redis contents survived or are authoritative. Define retention and secure deletion for backup copies. High availability and point-in-time recovery are deferred until deployment requirements justify them.

## Retention and Security

- Separate retention for source assets, generated assets, temporary files, execution logs, and audit records.
- Encrypt storage and database transport; configure at-rest encryption according to deployment capability.
- Hash file content for dedupe and integrity; retain signatures and file hashes, not raw sensitive file contents in logs.
- Apply row-level or application-level user isolation consistently; PostgreSQL RLS may be considered if demonstrated necessary.
- Delete or anonymize personal fields according to retention policy and soft-deletion requirements.
