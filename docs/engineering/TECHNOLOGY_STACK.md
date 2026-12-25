# Proposed Technology Stack

**Status** — The table describes proposed choices. Implementation notes identify installed components.

Implementation note: Phase 2.3 has installed the proposed Express API foundation only. The verified versions are Express 5.2.1, Zod 3.25.76, Pino 10.1.0, Pino HTTP 11.0.0, Helmet 8.1.0, CORS 2.8.5, TypeScript 5.9.3, tsx 4.21.0, Node.js 24.24.0, and pnpm 10.34.10. This note does not add or claim database, queue, frontend, AI, media, or deployment implementations.

Phase 2.4.1 implementation note: the React frontend foundation is implemented with React 19.3.1, React DOM 19.3.1, React Router DOM 7.18.8, Vite 7.3.8, the Vite React plugin 5.2.0, TypeScript 5.9.3, React Hooks ESLint plugin 7.1.1, and React Refresh ESLint plugin 0.5.8. This foundation does not implement the full dashboard, design system, authentication, server state, or media functionality.

Phase 2.4.2–2.4.4 implementation note: the dashboard uses Tailwind CSS 4.3.5 with the official Vite integration 4.3.5, Lucide React 1.96.0, shadcn-style Radix UI primitives, clsx 2.1.1, tailwind-merge 3.7.3, and class-variance-authority 0.7.1. Tailwind is used for the design system and responsive shell; no component library or backend functionality is implied by these packages.

**Phase 2.5** — Two private TypeScript ESM packages emit JavaScript and declarations with TypeScript 5.9.3. `@mediaforge/contracts` reuses Zod 3.25.76 for response schemas and type inference. `@mediaforge/config` uses the standard URL API with no runtime dependencies. Node's built-in test runner and the installed tsx and Vite tools support focused checks.

**Phase 2.6** — [Compose](../../compose.yaml) uses the official lightweight `postgres:17-alpine` and `redis:7-alpine` images. The local Redis 7 tag provided the requested 7.4 family. Verification used PostgreSQL 17.12 and Redis 7.4.12. These major tags allow patch updates through explicit pulls.

**Phase 2.7** — The [API workspace](../../apps/api/package.json) uses `pg` 8.20.0 with development types `@types/pg` 8.18.0 and `ioredis` 5.10.1 for readiness. Node’s `util.parseEnv` reads selected infrastructure settings. No service driver enters the browser or shared packages. Prisma remains planned.

**Phase 2.8** — The [worker](../../apps/worker/package.json) adds BullMQ 5.80.3, pinned to the same ioredis 5.10.1 as the API. It reuses Pino 10.1.0 and Zod 3.25.76. The [server configuration package](../../packages/server-config/package.json) keeps credential loading out of the browser. pnpm reported deprecated BullMQ dependencies `cron-parser@4.9.0` and `node-abort-controller@3.1.1`. Review these on the next compatible BullMQ update.

**Phase 2.9** — The [testing stack](TESTING_STRATEGY.md#runner-boundaries) adds development dependencies only. Jest and `@jest/globals` 30.2.0 provide typed tests, mocks, fake timers and built-in V8 coverage. Shared tooling uses esbuild 0.27.7 for ESM transforms with source maps. The API uses Supertest 7.2.2 and `@types/supertest` 6.0.3. Web uses `jest-environment-jsdom` 30.2.0 and Testing Library packages `react` 16.3.0, `dom` 10.4.1, `jest-dom` 6.9.1 and `user-event` 14.6.1. Node's test runner retains the existing regressions, including the Vite bundle check.

**Phase 2.10** — [GitHub Actions CI](../../.github/workflows/ci.yml) introduced Ubuntu 24.04 validation with the repository Node and pnpm pins, a pnpm store cache and per-workspace Jest reports. [Hosted verification](../../development/progress/COMPLETED_TASKS.md#completed-tasks--phase-2102) confirmed push execution, cache restoration and artifact delivery.

**Phase 2.11** — Web uses native Fetch and AbortController with the existing browser-safe `@mediaforge/contracts` runtime package. The [browser tests](TESTING_STRATEGY.md#playwright-browser-checks) use root development dependency `@playwright/test` 1.65.1 with matching Playwright and core versions. The [dependent Windows job](TESTING_STRATEGY.md#browser-ci) uses the same managed full Chromium channel as local runs. Both CI jobs retain commit-SHA-pinned actions, `contents: read` permissions and checkout without persisted credentials.

On a 16 GB host the container memory caps total 1.25 GiB. PostgreSQL gets 768 MiB and Redis gets 512 MiB. Redis limits its dataset and counted overhead to 192 MiB, leaving 320 MiB for allocator overhead, persistence buffers and copy-on-write during rewrites. This margin reduces risk without guaranteeing that every workload fits. CPU usage has no fixed quota. Monitor volume growth separately.

## Stack

| Area | Proposed choice | Responsibility | Overlap/selection rationale |
|---|---|---|---|
| Frontend | React, Vite, TypeScript | Browser UI | Vite provides focused SPA tooling; React ecosystem matches requested UX |
| Styling | Tailwind CSS, shadcn/ui | Responsive visual system | shadcn components use local source patterns; Tailwind provides composition |
| State | TanStack Query plus local component state; optional Redux Toolkit if justified | Server cache and client state | Avoid maintaining two global state systems without a demonstrated need |
| Workflow UI | Simple read-only graph first; React Flow in Phase 19 if needed | MVP visualization; later advanced DAG editing | Not required for predefined MVP workflows |
| Forms | React Hook Form, Zod | Typed forms and validation | Zod shares schema discipline with API contracts |
| API | Node.js, Express, TypeScript | REST/OpenAPI/SSE | Familiar modular backend and ecosystem |
| AI runtime | Optional Python, FastAPI, Pydantic | Isolated inference only when a model dependency or boundary justifies it | Start with the smallest local/mock adapter; a separate service is not an MVP prerequisite |
| Local AI | Ollama | Optional model runtime | Useful discovery/local CPU/GPU abstraction; heavy models remain optional |
| Agent orchestration | Optional LangGraph | Stateful agents only when justified | Typed simple workflows preferred initially |
| Database | PostgreSQL, Prisma | Relational state and migrations | PostgreSQL fits ownership/transaction/query needs |
| Optional vectors | pgvector | Workspace RAG only | Avoid separate vector service without demonstrated need |
| Queue | Redis, BullMQ | Durable background jobs | Redis serves queue/cache needs; BullMQ provides retries/progress |
| Media | FFmpeg, FFprobe, Sharp | Deterministic processing | FFmpeg for A/V, FFprobe for metadata, Sharp for images |
| Audio/AI | Kokoro TTS, Faster-Whisper | Optional voice/STT | Specialized local capability adapters |
| Removal | rembg | Optional background removal | CPU-capable adapter with model/profile constraints |
| Animation | Motion Canvas | Declarative programmatic animation | Better for scoped timeline rendering than arbitrary scripts |
| Generative media | ComfyUI/Stable Diffusion/adapters | Optional heavy generation | Docker/profile and hardware-gated integrations |
| Storage | Filesystem/S3 abstraction | Local or object storage | Preserve provider-independent storage interface |
| Testing | Jest, Supertest, Pytest, RTL, Playwright | Unit/API/Python/UI/E2E | Different languages/layers require matching tools |
| DevOps | Docker, Compose, GitHub Actions | Packaging and automation | Local optional profiles and CI |
| Quality | ESLint, Prettier, Husky, lint-staged | Consistency | Standardize during Phase 2 |
| Observability | OpenTelemetry; optional Prometheus/Grafana | Tracing/metrics | Add Prometheus/Grafana only after metrics stabilize |

## Frontend Experience

The interface is built incrementally with each release: initial usable project/asset and media screens in V0.1–V0.2; plan preview/edit/approve, read-only predefined-workflow visualization, provider/cost/privacy controls, SSE progress, retry/cancel, and execution inspector by V0.3. Advanced drag-and-drop DAG editing, themes and broader accessibility polish are later Phase 19 work. React Flow is not required for the MVP.

Wireframe concepts:

```text
┌ Sidebar ──────┐  ┌ AI Studio / Project ──────────────────┐
│ Dashboard      │  │ Prompt ................................ │
│ Projects       │  │ [Uploads] [Mode] [Cost] [Privacy]       │
│ AI Studio      │  ├ Execution Plan ── Preview / Edit ─────┤
│ Studios        │  │ Step graph • estimate • approval        │
│ Workflow       │  ├ Progress / Assets / Inspector ────────┤
└────────────────┘  └────────────────────────────────────────┘
```

No frontend components or screenshots are created in Phase 0.

## Overlaps

Redux Toolkit and TanStack Query may overlap for a small client: select one only if the implemented state needs justify both; prefer TanStack Query plus local component state for the initial MVP. Express and optional Python/FastAPI have different boundaries when both are justified: Node owns auth/API/jobs, Python owns model-specific inference adapters. Redis and BullMQ are infrastructure and queue library respectively. PostgreSQL is authoritative; pgvector is an optional derived index.

## No Additional Frameworks

Do not add orchestration frameworks, separate API gateways, Kubernetes, dedicated vector databases, or distributed workflow systems until a measured requirement justifies the operational cost.
