# Development Guidelines

## Phase Sequence

Implement only after a phase is approved. Keep source changes scoped to one roadmap phase and preserve existing configuration such as `.nvmrc` unless the repository intentionally evolves it in a later approved change.

## Architecture Rules

- Keep domain contracts provider-independent.
- Validate at boundaries using Zod/Pydantic/OpenAPI.
- Use dependency inversion for storage, queue, provider, and media adapters.
- No AI-generated shell command or unrestricted process interface.
- No chargeable API call without matching cost/privacy/approval policy.
- Avoid adding frameworks until the existing stack cannot satisfy a measured need.

## Code Practices

Use explicit state transitions, idempotency keys, bounded retries, cancellation deadlines, cleanup guarantees, and structured errors. Separate implementation details from plugin/provider interfaces. Keep binary media outside relational rows.

## Backend API Foundation

Use Node.js 24.24.0 and pnpm 10.34.10 through Corepack for the repository-selected runtime. The API package in `apps/api` uses `pnpm --filter @mediaforge/api dev`, `build`, `start`, and `typecheck`. Keep environment values in approved environment references or the non-secret `.env.example`; the local default host is loopback. The foundation exposes `GET /api/v1` and `GET /health/live`; do not add readiness claims or dependency infrastructure before their implementation phases.

## Frontend Application Foundation

The React package is `@mediaforge/web` in `apps/web`. Use `pnpm --filter @mediaforge/web dev` for localhost development, `typecheck` and `build` for TypeScript/Vite validation, `lint` for frontend linting, and `preview` for production preview. The development server binds to `127.0.0.1:5173` and rejects a port conflict instead of silently changing ports. Browser-visible configuration belongs in `VITE_*` values and must contain no secrets.

The frontend uses Tailwind CSS and shadcn-style reusable components under `src/components/ui`. Feature UI belongs under `src/features`; layout belongs under `src/components/layout`; navigation data and demonstration fixtures must remain isolated and clearly identified as sample data. Local visual assets belong in `src/assets` with source and license documentation.

## AI-Assisted Development

GitHub Copilot in VS Code is the primary development assistant for the implemented Phase 1 foundation. The repository now includes `.github/copilot-instructions.md`, `AGENTS.md`, scoped documentation instructions, manually invoked Agent Skills, a read-only reviewer agent, a preToolUse security guard, and MCP development integrations. These development controls are separate from application runtime features and require manual review.

When implementation starts:

1. Work from an approved specification and roadmap phase.
2. Use tests and baseline behavior before refactoring.
3. Document AI-assisted contribution and review it manually.
4. Keep runtime AI features separate from development-agent configuration.
5. Do not expose secrets or private repositories to external provider tools.

## Documentation

Update a single source of truth, relative links, and current-state/progress files. Mark planned features clearly and do not claim implementation before tests and source exist.
