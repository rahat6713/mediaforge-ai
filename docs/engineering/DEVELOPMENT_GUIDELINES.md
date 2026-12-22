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

## AI-Assisted Development

GitHub Copilot is planned as the primary development assistant. Future environment may include `.github/copilot-instructions.md`, `AGENTS.md`, path instructions, prompt files, custom agents/skills, and MCP development integrations. Phase 0 must not create active Copilot instructions or hooks.

When implementation starts:

1. Work from an approved specification and roadmap phase.
2. Use tests and baseline behavior before refactoring.
3. Document AI-assisted contribution and review it manually.
4. Keep runtime AI features separate from development-agent configuration.
5. Do not expose secrets or private repositories to external provider tools.

## Documentation

Update a single source of truth, relative links, and current-state/progress files. Mark planned features clearly and do not claim implementation before tests and source exist.
