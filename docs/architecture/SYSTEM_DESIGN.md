# System Design

## Status

The architecture is proposed except where an implementation is explicitly identified. See [current state](../../development/progress/CURRENT_STATE.md) for delivery status.

**Implemented in Phase 2.6** — [Local Compose](../../compose.yaml) connects only PostgreSQL and Redis on the project's `infra` bridge. Each service has a named data volume, an authenticated container health check and an IPv4 loopback publication for host tools. The API and web app remain host processes. The diagrams below show intended integrations.

**Implemented in Phase 2.7** — The API [health service](../../apps/api/src/health/service.ts) receives two lazy adapters. The [readiness contract](../../packages/contracts/src/readiness.ts) requires both checks to pass. An outage leaves the listener and liveness operational. Application data access remains planned.

**Implemented in Phase 2.8** — The [host worker](../../apps/worker/src/worker.ts) and [standalone producer](../../apps/worker/src/producer.ts) share one workspace. They use a [versioned demonstration contract](../../packages/contracts/src/demo.ts) and independent Redis connections. The API and web processes neither submit nor consume jobs. The [worker guide](../engineering/DEVELOPMENT_GUIDELINES.md#bullmq-worker) covers explicit startup, connection budgets, retry and retention limits.

## Architectural Style

Use a modular monorepo: a React web application, a modular TypeScript API, an independent TypeScript media worker, PostgreSQL, Redis/BullMQ, and abstracted local/object storage. Python/FastAPI inference is optional and should be introduced only when a model dependency or isolation requirement justifies another process. The API and workers share versioned domain contracts and authorization rules.

Avoid premature microservices. A modular monolith is the default deployment unit; independent processes separate CPU-intensive media/AI work and allow queue scaling.

## High-Level Architecture

```mermaid
flowchart LR
  U[User / Browser] --> W[React Vite Web App]
  W -->|REST / SSE| API[Node Express API]
  API --> DB[(PostgreSQL)]
  API --> ST[(Storage: local or S3)]
  DB --> OP[Retryable outbox publisher]
  OP --> Q[(Redis / BullMQ)]
  Q --> MW[Media Workers]
  Q --> AW[AI Workers]
  MW --> ST
  AW --> AI[Python FastAPI AI Service]
  AI --> LM[Local Models / Ollama]
  AI --> EP[External Providers - optional]
  MW --> FF[FFmpeg / FFprobe / Sharp]
```

## Component Architecture

```mermaid
flowchart TB
  subgraph Client
    UI[Studio UI]
    WF[Read-only workflow visualization; advanced editor Phase 19]
    RT[TanStack Query]
  end
  subgraph Application
    AUTH[Auth / RBAC]
    AM[Asset Management]
    PLAN[Routing / Planning]
    PROMPT[Prompt Optimization]
    WOR[Workflow Engine]
    EXEC[Execution API]
  end
  subgraph Shared Contracts
    PLG[Plugin Registry]
    PROVIDER[Provider Abstraction]
    POLICY[Cost / Privacy Policy]
  end
  subgraph Runtime
    MQ[Queue]
    MEDIA[Media Plugins]
    LOCAL[Local AI Adapters]
    HOSTED[Hosted AI Adapters]
  end
  UI --> EXEC
  WF --> WOR
  RT --> AM
  EXEC --> AUTH
  EXEC --> PLAN
  PLAN --> PROMPT
  PLAN --> POLICY
  PLAN --> PLG
  WOR --> MQ
  MQ --> MEDIA
  MQ --> LOCAL
  MQ --> HOSTED
```

## Module Boundaries

| Module | Initial execution boundary | Responsibility |
|---|---|---|
| Web app | Separate process | UI, validation, progress, presentation |
| API | Modular monolith | Auth, CRUD, plan preview, job submission, SSE |
| Workflow engine | API plus queue workers | DAG validation, state transitions, scheduling |
| Media worker | Independent process | FFmpeg/FFprobe/Sharp and other plugins |
| AI service | Optional independent process | Inference adapters and resource-aware models |
| Queue | Shared infrastructure | Durable at-least-once job delivery |
| Storage | Local/S3 abstraction | Upload, version, and temporary lifecycle |

## Natural-Language Request and Approval Lifecycle

```mermaid
sequenceDiagram
  actor User
  participant UI
  participant API
  participant Route as Routing Engine
  participant Optimizer as Prompt Optimizer
  participant Plan as Planner
  participant Consent as External Consent Policy
  participant Queue
  participant Worker

  User->>UI: Prompt and media
  UI->>API: Submit request
  API->>API: Validate, isolate, estimate resources
  API->>Route: Deterministic intent and capability pass
  alt Exact deterministic match
    Route-->>Plan: Deterministic operations
  else AI classification/planning/optimization required
    Route->>Consent: Check provider, data scope, cost, budget, expiry
    alt External provider required
      Consent-->>UI: Show provider, purpose, data, cost uncertainty, retry/fallback scope
      User->>UI: Grant scoped consent or reject
      UI->>API: Persist consent scope and expiry
      API->>Consent: Revalidate consent, Free Only, budget and local-only
      alt Consent valid and policy allows this exact call
        Consent->>Optimizer: Transmit only consented data to external provider
        Optimizer-->>Plan: Structured result
      else Consent absent, expired, changed, or policy denies
        Consent-->>Plan: Clarify, use permitted deterministic/local alternative, or reject
      end
    else Local provider selected and available
      Consent-->>Optimizer: Local call permitted by policy
      Optimizer-->>Plan: Structured result
    else No permitted provider
      Consent-->>Plan: Clarify, use deterministic alternative, or reject
    end
  end
  Plan-->>UI: Validated inspectable plan and edit scope
  User->>UI: Edit permitted parameters; approve or reject plan
  UI->>API: Execution approval and policy confirmation (separate from inference consent)
  API->>DB: Atomically persist execution and outbox event
  API-->>UI: Accepted execution ID
  Note over DB,Queue: Retryable outbox publisher sends deterministic queue job ID
  Queue->>Worker: Deliver at least once
  Worker->>DB: Acquire step lease and verify idempotency
  Worker-->>API: Persist progress and artifacts
  API-->>UI: SSE event with ID; reconnect via Last-Event-ID or poll status
```

If consent is absent/invalid or the route returns clarification/rejection, no executable plan is approved and the API cannot create an execution or outbox event. Any change to approved plan parameters creates a new plan version and requires validation and approval again.

## Queue and Worker Interaction

The diagram describes planned durable business jobs. Phase 2.8 implements only the [demonstration queue](WORKFLOW_ENGINE.md#demonstration-queue).

```mermaid
sequenceDiagram
  participant API
  participant DB as PostgreSQL source of truth
  participant Outbox as Outbox publisher
  participant Redis
  participant Worker
  participant Storage

  API->>DB: Transaction: execution + outbox event
  Outbox->>DB: Claim unpublished row safely
  Outbox->>Redis: Publish deterministic queue job ID
  Outbox->>DB: Mark published (retry safely after crash)
  Worker->>Redis: Receive at-least-once delivery
  Worker->>DB: Atomically acquire lease / check state and idempotency
  Worker->>Storage: Read/write scoped artifacts
  Worker->>Worker: Execute allowlisted plugin
  Worker->>DB: Record result, validation, usage
  Worker->>DB: Persist next outbox event or terminal state
  Worker-->>Redis: Redelivery after crash/timeout; duplicate is state-checked
```

## Media Processing Pipeline

```mermaid
flowchart LR
  Upload[Validated upload] --> Stage[Staging storage]
  Stage --> FFprobe[Probe / inspect]
  FFprobe --> Sig[Signature + policy check]
  Sig --> Plugin[Allowlisted media plugin]
  Plugin --> Output[Controlled output]
  Output --> Verify[Re-probe / validate]
  Verify --> Store[Versioned asset]
  Verify -->|Failure| Clean[Temporary cleanup]
```

## Proposed Initial Media Compatibility and Validation

This matrix is a proposed, configurable MVP default, not a benchmark or guarantee about the reference CPU host:

| Media | Initial accepted/output target |
|---|---|
| Video container / codecs | MP4 / H.264 video / AAC audio |
| Standalone audio | WAV and MP3 |
| Images | JPEG, PNG, WebP |
| Subtitle formats (when introduced) | SRT and VTT; advanced subtitle intelligence is Phase 13 |
| Render target | Up to 1080p; preserve aspect ratio unless an explicit validated crop/pad/scale parameter is approved |
| Frame/audio normalization | 30 FPS where appropriate; 48 kHz video audio; explicit channel mapping policy |
| Initial video concurrency | One active video-processing task |

Before processing, enforce configurable upload byte, duration, resolution, stream-count, and resource limits; validate extension and file signature; inspect streams/codecs/container with FFprobe; reject forged or contradictory metadata and corrupted/truncated inputs. Arbitrary remote URL ingestion is disabled for MVP. FFmpeg receives fixed argument arrays from allowlisted operations, never shell-composed user text. Process deadlines and cancellation terminate child processes and remove partial outputs.

Variable-frame-rate inputs must either be preserved with timestamp-aware processing or normalized to the declared target; the chosen operation must not silently alter cadence. Audio channel conversion is explicit. Validate A/V sync against a proposed tolerance of at most 100 ms at beginning, middle, and end where both streams exist; this is a test target to review, not a measured result. Validate duration against the requested trim/range and source bounds. Re-probe output and verify expected streams, codec/container, dimensions, duration, file size, and full decodability (not merely successful process exit); hash final output and publish atomically only after checks pass. Use small appropriately licensed fixtures for supported codecs, VFR, rotation/aspect metadata, channel layouts, timestamps, truncated files, and cancellation cleanup.

## Deployment Architecture

```mermaid
flowchart TB
  subgraph Host[Ubuntu development host]
    UIApp[Web app dev server]
    APIApp[API process]
    Worker[Media/AI worker processes]
    DB[(PostgreSQL)]
    Redis[(Redis)]
    Vol[(Local media volume)]
  end
  UIApp --> APIApp
  APIApp --> DB
  APIApp --> Publisher[Outbox publisher in API/worker runtime]
  Publisher --> Redis
  APIApp --> Vol
  Worker --> Redis
  Worker --> DB
  Worker --> Vol
```

## Resource Constraints

- CPU-only inference is the baseline.
- Optional AI containers/models should use profiles and remain disabled when insufficient RAM/disk is detected.
- Concurrency limits must cap media and model processes independently.
- Heavy models are loaded on demand and unloaded or evicted under memory pressure.
- Disk estimates include media downloads, intermediate files, model weights, and cleanup margin.
- No CUDA-specific behavior is required for MVP compatibility.

## Scaling Evolution

PostgreSQL and Redis remain shared initially. Scale independent workers before introducing services. Extract a service only when deployment, latency, isolation, or team ownership provides a demonstrated benefit. Candidate extraction order: AI runtime, media worker cluster, and workflow scheduler. GraphQL, Kubernetes, and distributed orchestration are not baseline assumptions.

## API and Persistence Guidance

**Implemented in Phase 2.5.** [Shared Zod schemas](../../packages/contracts/src/responses.ts) define the current wire format. `GET /api/v1` and `GET /health/live` return `{ success: true, data }`. Failures contain only `error` at the top level. Its required fields are `code`, `message`, `requestId`, `correlationId`, `retryable` and `details`. The API generates `X-Request-ID` for each request and copies it into errors. Correlation IDs are currently null. Details default to null and may contain client-safe JSON.

The web app and API use [shared URL validation](../../packages/config/src/index.ts). Each application owns its environment access, defaults and failure policy. Only the API and worker import [server configuration](../../packages/server-config/src/index.ts).

**Implemented in Phase 2.11.** One [connection hook](../../apps/web/src/app/useConnectivity.ts) in the persistent header calls a [typed Fetch client](../../apps/web/src/lib/api.ts). It verifies API v1 identity, then process liveness, then dependency readiness. Each GET has a five-second deadline including body reads. Shared Zod schemas validate JSON. Only a matching [readiness failure](../../packages/contracts/src/readiness.ts) at HTTP 503 indicates a reachable but unavailable service. HTTP, transport, timeout, format and contract errors remain distinct in the client. The header combines format and contract failures into “Invalid reply”.

While visible, the shell refreshes readiness 60 seconds after success. Failures schedule checks after 5, 10, 20, 40 and then 60 seconds. A network, HTTP or incompatible response resets identity verification. Manual retry replaces the pending timer. Visibility loss and unmount abort requests and clear timers. A visible tab checks again and ignores stale results. Routes, sample activity, local media and the composer remain usable independently of service state. Backend readiness makes no claim about AI availability.

**Planned direction.** REST endpoints use `/api/v1` with OpenAPI as the intended contract source. Propagate correlation IDs through the API, outbox, queue, worker, provider call and SSE. The following plan-execution example assumes any required external-inference consent and separate plan approval.

```http
POST /api/v1/executions
Idempotency-Key: 2f9…
X-Request-ID: req_…
X-Correlation-ID: corr_…
Content-Type: application/json

{"planId":"plan_…","approvedPlanVersion":3,"parameters":{"outputFormat":"mp4"},"approvalId":"approval_…"}
```

Accepted response:

```json
{"executionId":"exec_…","state":"QUEUED","statusUrl":"/api/v1/executions/exec_…","requestId":"req_…","correlationId":"corr_…"}
```

The server validates plan version, editable parameter allowlist, ownership, approval scope and policy again; stale or changed plans return a conflict and require re-review.

Error response:

```json
{
  "error": {
    "code": "CAPABILITY_UNAVAILABLE",
    "message": "The requested operation is unavailable.",
    "requestId": "req_…",
    "correlationId": "corr_…",
    "retryable": false,
    "details": null
  }
}
```

Use appropriate HTTP statuses (400 invalid input, 401 unauthenticated, 403 forbidden, 404 absent/inaccessible resource without existence leakage, 409 conflict/idempotency mismatch, 413 upload too large, 422 semantically invalid plan, 429 rate/budget limited, 503 dependency unavailable, 504 upstream timeout). Do not expose secrets or internal stack traces.

`GET /health/live` checks only the process. `GET /health/ready` runs bounded probes concurrently and shares a single in-flight result with overlapping callers. A failed or expired check maps to `down` and HTTP 503. Each new round checks both services without caching success.

SIGINT and SIGTERM mark the API unavailable, stop new connections, drain HTTP requests and close both clients within one ten-second deadline. Repeated signals are ignored. Cleanup errors and deadline expiry fail shutdown.

Future workers must stop claiming jobs, drain or safely release active leases and flush durable state. Configure pool limits per API/worker process from a total database connection budget; document the sum across all processes and reserve capacity for administration/migrations.

SSE progress events have stable event IDs and event types. Reconnect with `Last-Event-ID`; provide bounded replay from durable event state where available, and fall back to authoritative `GET /api/v1/executions/{id}` polling when the replay window expires. Authenticate and authorize every progress subscription against the execution’s owning user/project. Example:

```text
id: evt_1042
event: execution.step.updated
data: {"executionId":"exec_…","stepId":"step_…","state":"RUNNING","requestId":"req_…","correlationId":"corr_…"}
```

Node/Python boundaries use versioned OpenAPI or JSON Schema contracts, compatibility rules, and contract tests with mocked provider behavior. Commands/state changes use idempotency keys and deterministic conflict handling. JSONB is limited to validated versioned snapshots, not a substitute for relational ownership/indexing.
