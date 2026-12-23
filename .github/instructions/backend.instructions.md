---
name: MediaForge Backend
description: Backend implementation conventions for the Express and TypeScript API.
applyTo: 'apps/api/src/**/*.ts,apps/api/*.json'
---

# Backend Guidance

- Keep Express application construction separate from HTTP listener startup.
- Preserve strict TypeScript and Native ESM; use explicit `.js` extensions in source imports.
- Use Zod to validate environment and request-boundary data; fail safely with generic client messages.
- Use request IDs for every request, response, error, and server-side request log.
- Keep middleware ordered: request ID, HTTP logging, security, CORS, body parsing, routes, not-found, error handling.
- Do not enable credentials or wildcard CORS. Bind local development to loopback by default.
- Enforce bounded JSON payloads and handle malformed, oversized, and already-sent responses centrally.
- Return the documented machine-readable error envelope and never expose stack traces or internal paths.
- Use Pino structured logs with allowlisted fields; never log authorization headers, cookies, tokens, prompts, bodies, or raw environment values.
- Log only allowlisted route names and HTTP fields; never log raw URLs or query strings.
- Preserve INFO for success, WARN for client errors, and ERROR for 5xx completion logs. Avoid duplicate exception diagnostics.
- Controlled SIGINT/SIGTERM shutdown exits with 0; startup, shutdown, and deadline failures use nonzero exit codes. A repeated signal is ignored while shutdown is in progress.
- Keep modules small and testable: application factory injects configuration and logging; startup owns the listener and shutdown lifecycle.
- Do not add auth, databases, queues, uploads, media processing, AI providers, or public debug routes without an approved phase.
- API routes use `/api/v1`; keep `/health/live` separate from future dependency readiness at `/health/ready`.
- Use `corepack pnpm --filter @mediaforge/api typecheck` and build for scoped validation, plus repository lint, formatting, and security tests when changing shared boundaries.
