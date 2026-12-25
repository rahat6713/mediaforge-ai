# MediaForge AI

[![CI](https://github.com/rahat6713/mediaforge-ai/actions/workflows/ci.yml/badge.svg?branch=main)](https://github.com/rahat6713/mediaforge-ai/actions/workflows/ci.yml)

MediaForge AI is a local-first multimedia creation and workflow orchestration platform in development. Its design combines deterministic media tools with optional local AI models and consent-based external providers.

> **Project status** — Phase 2.11 is implemented and locally verified. Hosted verification of the new Playwright CI steps is pending. A standalone BullMQ worker doubles integers for a local queue demonstration. The Express API provides service identity, process liveness and PostgreSQL and Redis readiness with shared response contracts. The React dashboard checks API availability, plays local media and uses demonstration data. Application data models, user authentication, durable business jobs, uploads, generation and deployment are planned. Manual assistive-technology testing and the final contrast audit remain pending.

## Vision

Help users create, transform, edit, and combine media using natural-language instructions or manual controls. The platform should prefer deterministic tools and local execution, invoke AI only when it adds value, and require explicit approval before chargeable or external processing.

## Scope at a Glance

- React/Vite/TypeScript web experience
- Node.js/Express API and independent background workers
- Optional Python/FastAPI inference when model dependencies or isolation justify a separate process
- PostgreSQL, Redis, BullMQ, and abstracted local/object storage
- FFmpeg/FFprobe and Sharp for deterministic media operations
- Optional Ollama, hosted providers, and specialized local models
- DAG workflow execution and trusted plugin registry

The list describes the target architecture. See [current state](development/progress/CURRENT_STATE.md) for implemented components.

## Documentation

- [Product requirements](docs/product/PRD.md)
- [Feature catalog](docs/product/FEATURES.md)
- [User stories](docs/product/USER_STORIES.md)
- [Development roadmap](docs/product/ROADMAP.md)
- [System design](docs/architecture/SYSTEM_DESIGN.md)
- [Database design](docs/architecture/DATABASE_DESIGN.md)
- [AI architecture](docs/architecture/AI_ARCHITECTURE.md)
- [Security architecture](docs/architecture/SECURITY_ARCHITECTURE.md)
- [Technology decisions](docs/engineering/TECHNOLOGY_STACK.md)
- [Security policy](SECURITY.md)

### Architecture, AI, and engineering references

- [Workflow engine](docs/architecture/WORKFLOW_ENGINE.md) · [Plugin architecture](docs/architecture/PLUGIN_ARCHITECTURE.md) · [Database design](docs/architecture/DATABASE_DESIGN.md)
- [Prompt engineering](docs/ai/PROMPT_ENGINEERING.md) · [Agent architecture](docs/ai/AGENT_ARCHITECTURE.md) · [Cost and privacy](docs/ai/COST_OPTIMIZATION.md) · [AI evaluation](docs/ai/EVALUATION_STRATEGY.md) · [MCP](docs/ai/MCP_INTEGRATION.md) · [RAG](docs/ai/RAG_STRATEGY.md)
- [Testing strategy](docs/engineering/TESTING_STRATEGY.md) · [Observability](docs/engineering/OBSERVABILITY.md) · [Development guidelines](docs/engineering/DEVELOPMENT_GUIDELINES.md)
- [ADR-001 Monorepo](docs/decisions/ADR-001-MONOREPO.md) · [ADR-002 Database](docs/decisions/ADR-002-DATABASE.md) · [ADR-003 AI routing](docs/decisions/ADR-003-AI-ROUTING.md) · [ADR-004 Plugins](docs/decisions/ADR-004-PLUGIN-ARCHITECTURE.md) · [ADR-005 Local-first](docs/decisions/ADR-005-LOCAL-FIRST-EXECUTION.md)

## Core Principles

1. Local-first and privacy-preserving by default.
2. Deterministic operations avoid AI inference unless explicitly required.
3. External and paid providers require explicit policy authorization.
4. AI-generated plans are validated before execution.
5. Media processing runs through allowlisted, controlled interfaces.
6. Workflows are resumable, cancellable, observable, and idempotent.
7. Human approval is available for costly or destructive actions.

## Development Phases

The owner approved the Phase 0 architecture and accepted the Phase 1 Copilot development foundation. Phase 2 has delivered the pnpm/Turborepo workspace, shared tooling, Express API, React dashboard, shared contracts and configuration, local infrastructure, dependency checks and an independent queue worker. Phase 2.9 added automated testing. **Phase 2.10** added [GitHub Actions CI](.github/workflows/ci.yml). [Owner-supervised runs](development/progress/COMPLETED_TASKS.md#completed-tasks--phase-2102) verified push execution, cache restoration and coverage delivery. [Phase 2.11](development/progress/COMPLETED_TASKS.md#completed-tasks--phase-211) connected the dashboard to Express and verified browser flows with Playwright. [Phase 2.12 — Foundation Verification and Closure](docs/product/ROADMAP.md) is next and has not started.

CI is configured for pushes to `main`, pull requests targeting `main` and manual dispatch. One Ubuntu job checks the frozen install, formatting, lint, types, builds, Node and Jest tests, security regressions and [Jest coverage reports](docs/engineering/TESTING_STRATEGY.md#ci-coverage-artifact). After coverage upload, it provisions Chromium and runs [headless Playwright checks](docs/engineering/TESTING_STRATEGY.md#browser-ci). See [local reproduction and hosted verification](docs/engineering/DEVELOPMENT_GUIDELINES.md#continuous-integration).

## Development Tooling

Follow [runtime selection](docs/engineering/DEVELOPMENT_GUIDELINES.md#runtime-selection) in each shell before running workspace commands from the repository root.

- `corepack pnpm lint` checks JavaScript and TypeScript with the shared ESLint flat configuration.
- `corepack pnpm format:check` verifies scoped source and configuration formatting.
- `corepack pnpm format` formats the same scoped paths.
- `corepack pnpm typecheck` and `corepack pnpm build` run the shared package and application tasks through Turborepo.
- `corepack pnpm test` runs the Node regressions and Jest suites. Use `corepack pnpm test --filter=@mediaforge/web` to scope a run. Some tests need temporary loopback listeners and child processes. No Docker services or owner credentials are required.
- `corepack pnpm test:unit` runs Jest, including Supertest and React interactions. `corepack pnpm test:watch` watches for changes.
- `corepack pnpm test:coverage` generates per-workspace Jest reports. `corepack pnpm test:ci` forces a non-interactive run of Node regressions and Jest with coverage. See the [testing strategy](docs/engineering/TESTING_STRATEGY.md#current-focused-checks) for commands, fixtures and measured coverage.
- `corepack pnpm test:e2e` runs the separate [Playwright suite](docs/engineering/TESTING_STRATEGY.md#playwright-browser-checks) with managed Chromium and isolated loopback servers.
- `corepack pnpm security:test` runs the existing security-hook regression suite independently.
- `corepack pnpm dev` builds shared dependencies and starts the API and web app. Start the worker separately. Restart this command after shared source changes. The web server uses `http://127.0.0.1:5173` with strict port selection.
- `corepack pnpm dev --filter=@mediaforge/web` starts only the React app and builds its shared dependencies first.

To try the worker after [local Redis setup](docs/engineering/DEVELOPMENT_GUIDELINES.md#local-infrastructure), run `corepack pnpm worker:dev`. In another shell run `corepack pnpm --filter @mediaforge/worker demo example-1 21`. The worker logs completion for `double-example-1` and stores a result of 42 in Redis. Reusing the ID while retained keeps the first payload. For compiled startup use `corepack pnpm build` followed by `corepack pnpm --filter @mediaforge/worker start`. See [worker settings and delivery limits](docs/engineering/DEVELOPMENT_GUIDELINES.md#bullmq-worker).

Before starting the API, complete [local setup](docs/engineering/DEVELOPMENT_GUIDELINES.md#local-infrastructure) or supply the [required settings](docs/engineering/DEVELOPMENT_GUIDELINES.md#backend-api-foundation). The API package is `@mediaforge/api` in `apps/api`. Use `corepack pnpm dev --filter=@mediaforge/api` for API-only development or `corepack pnpm build` followed by `corepack pnpm --filter @mediaforge/api start` for compiled execution. The local default binds to `127.0.0.1:3000`. See [shared packages and development builds](docs/engineering/DEVELOPMENT_GUIDELINES.md#shared-packages-and-development-builds) before running individual package scripts.

[`@mediaforge/contracts`](packages/contracts/) provides Zod schemas and inferred API and demo job types. [`@mediaforge/config`](packages/config/) validates HTTP(S) URLs without reading environment variables. The only application setting in the [web example](apps/web/.env.example) is the public `VITE_API_BASE_URL`. Its fallback is `http://127.0.0.1:3000`. The header checks identity, liveness and readiness. Retry restores the connection after an outage without reloading the page. Generation remains unavailable.

API environment values are documented in `apps/api/.env.example`. Safe local defaults include `NODE_ENV=development`, `PORT=3000`, `HOST=127.0.0.1`, `LOG_LEVEL=info`, and an explicit `CORS_ORIGINS=http://127.0.0.1:5173` origin list. Use the exact [frontend origin](docs/engineering/DEVELOPMENT_GUIDELINES.md#frontend-application-foundation) when changing ports or previewing a build. Node.js 24.24.0 and pnpm 10.34.10 are the repository-selected development runtime and package manager.

The implemented API verification endpoint is `GET /api/v1` and returns `{"success":true,"data":{"service":"mediaforge-api","version":"v1"}}`. Check the running API with the following commands. Change the HTTP port if you set `PORT`.

```bash
curl -i http://127.0.0.1:3000/api/v1
curl -i http://127.0.0.1:3000/health/live
curl -i http://127.0.0.1:3000/health/ready
```

Liveness returns HTTP 200 with `{"success":true,"data":{"status":"live"}}` even during an outage. Readiness returns HTTP 200 when both authenticated checks succeed.

```json
{"success":true,"data":{"status":"ready","checks":{"postgres":"up","redis":"up"}}}
```

If either check fails, readiness returns HTTP 503. The request ID matches the response header. For example, a PostgreSQL outage produces the following body.

```json
{"error":{"code":"SERVICE_NOT_READY","message":"Required dependencies are unavailable","requestId":"example-id","correlationId":null,"retryable":true,"details":{"postgres":"down","redis":"up"}}}
```

Both health endpoints send `Cache-Control: no-store`. Retry readiness after the services recover. No API restart is needed for a temporary outage.

## Local infrastructure

Follow the [first-time setup](docs/engineering/DEVELOPMENT_GUIDELINES.md#local-infrastructure) for Docker Compose v2, official images, `.env.infra` and private credential files. PostgreSQL and Redis publish only on `127.0.0.1` at the host ports specified in `.env.infra`. Choose unused ports. The native API requires explicit port settings and valid password files at startup. It can start while the services are offline.

```bash
corepack pnpm infra:up
corepack pnpm infra:ps
corepack pnpm infra:check
```

Use `corepack pnpm infra:logs redis` or `corepack pnpm infra:logs postgres` for diagnostics. `corepack pnpm infra:restart` recreates containers. Finish with `corepack pnpm infra:down`. Both operations keep named volumes.

## Hardware Assumptions

The reference development environment is CPU-only and must gracefully handle limited memory and optional heavy workloads. CUDA is not assumed. Heavy AI services should use Docker profiles or isolated Python runtimes and must remain optional.

## Contributing

GitHub Copilot and OpenAI Codex share [repository guidance](AGENTS.md) and [six workflows](docs/engineering/DEVELOPMENT_GUIDELINES.md#ai-assisted-development). C1–C5 repository implementation and functional migration to Codex are complete. The [native reviewer](docs/engineering/DEVELOPMENT_GUIDELINES.md#mediaforge-reviewer) passed the live smoke test. Live filesystem write prevention remains unverified. The owner reviews each milestone before work advances.

## License

License terms are not yet selected. Third-party model weights, voices, media assets, and libraries require separate compatibility review before distribution or deployment.
