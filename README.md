# MediaForge AI

MediaForge AI is a planned local-first, AI-powered multimedia creation and workflow orchestration platform. It combines traditional media tools, optional local AI models, and optionally connected external AI providers behind provider-independent interfaces.

> **Project status:** Phase 0 — Product Planning and Architecture is completed and owner-approved. Phase 1 — AI-Assisted Development Foundation is completed and owner-accepted. Phase 2.1 — pnpm/Turborepo workspace initialization, Phase 2.2 — shared TypeScript/ESLint/Prettier configuration, Phase 2.3 — the runnable Express API foundation, and Phase 2.4.1 through 2.4.4 — frontend foundation, design system, shell/navigation, and cinematic dashboard are implemented and verified. Database, authentication, media generation, AI providers, queues, final responsive/accessibility verification, and deployment remain unimplemented.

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

These are proposed choices. They are not installed dependencies or implementation claims.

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

Phase 0 — Product Planning and Architecture is complete and owner-approved. Phase 1 — AI-Assisted Development Foundation using GitHub Copilot is completed and owner-accepted. It includes repository instructions, scoped documentation guidance, reusable skills, a read-only reviewer agent, development automation, and MCP configuration. It does not implement application functionality. Phase 2.1 — pnpm/Turborepo workspace initialization, Phase 2.2 — shared development tooling configuration, and Phase 2.3 — the runnable Express API foundation are implemented and verified. Later phases cover database and authentication, media processing, AI routing, workflows, MCP/RAG integration, hardening, deployment, and portfolio documentation. See [the roadmap](docs/product/ROADMAP.md).

## Development Tooling

Use the repository root for workspace-wide commands:

- `pnpm lint` checks JavaScript and TypeScript with the shared ESLint flat configuration.
- `pnpm format:check` verifies scoped source and configuration formatting.
- `pnpm format` formats the same scoped paths.
- `pnpm typecheck`, `pnpm build`, and `pnpm test` delegate to Turborepo and intentionally have no application tasks until application packages exist.
- `pnpm security:test` runs the existing security-hook regression suite independently.
- `pnpm --filter @mediaforge/web dev` starts the frontend foundation at `http://127.0.0.1:5173` with strict port selection.
- `pnpm --filter @mediaforge/web typecheck`, `build`, `lint`, and `preview` validate or run the React workspace package.
- `pnpm build`, `pnpm typecheck`, `pnpm lint`, and `pnpm format:check` include the API workspace.

The API package is `@mediaforge/api` in `apps/api`. Run `pnpm --filter @mediaforge/api dev` for development execution or `pnpm --filter @mediaforge/api build` followed by `pnpm --filter @mediaforge/api start` for compiled execution. The local default binds to `127.0.0.1:3000`.

API environment values are documented in `apps/api/.env.example`. Safe local defaults include `NODE_ENV=development`, `PORT=3000`, `HOST=127.0.0.1`, `LOG_LEVEL=info`, and an explicit `CORS_ORIGINS=http://localhost:5173` origin list. Node.js 24.24.0 and pnpm 10.34.10 are the repository-selected development runtime and package manager.

The implemented API verification endpoint is `GET /api/v1` and returns `{"success":true,"data":{"service":"mediaforge-api","version":"v1"}}`. Process liveness is `GET /health/live`; dependency readiness is not implemented.

## Hardware Assumptions

The reference development environment is CPU-only and must gracefully handle limited memory and optional heavy workloads. CUDA is not assumed. Heavy AI services should use Docker profiles or isolated Python runtimes and must remain optional.

## Contributing

The approved baseline describes intended architecture and roadmap direction; it does not mean planned features have been implemented or runtime-validated. Application functionality has not yet been implemented. GitHub Copilot in VS Code is currently used for repository development through the implemented Phase 1 instructions and Agent Skills. This development tooling is distinct from the application functionality planned in later phases. Follow [development guidelines](docs/engineering/DEVELOPMENT_GUIDELINES.md) when work proceeds through the planned phases.

## License

License terms are not yet selected. Third-party model weights, voices, media assets, and libraries require separate compatibility review before distribution or deployment.
