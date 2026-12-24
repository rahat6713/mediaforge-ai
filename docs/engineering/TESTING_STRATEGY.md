# Testing Strategy

## Current focused checks

Run `corepack pnpm test` from the root. Add `--force` to bypass Turbo's cache. Node's built-in runner covers the following boundaries.

- [Contracts](../../packages/contracts/test/) validate success payloads, endpoint literals, required error fields and nullable metadata using the compiled public exports.
- [API](../../apps/api/test/) checks environment defaults, coercion and invalid inputs. HTTP tests bind a temporary loopback port and compare real 200, 400, 404, 413 and 503 responses with the schemas. The runner needs permission to listen on `127.0.0.1`.
- [Worker](../../apps/worker/test/) checks typed demonstration jobs, failure classification, configuration bounds, timeouts, shutdown and socket cleanup using temporary fixtures and loopback peers.
- [Web](../../apps/web/test/) checks public URL fallback and normalization. An in-memory Vite build verifies browser bundling of configuration and contracts independently of the disconnected dashboard.

Readiness tests use temporary synthetic credentials, injected checks and loopback peers. They exercise the outage matrix, recovery, concurrency, driver timeouts, Redis authentication and reconnection, sanitization, listener conflicts and signal cleanup. They need no owner secrets, containers or external network.

For a live check, follow [API startup](DEVELOPMENT_GUIDELINES.md#backend-api-foundation) with an unused HTTP port and run the [HTTP probes](../../README.md#development-tooling). Verify both checks are up, request IDs match errors, responses have no sensitive details and controlled termination exits 0. Use isolated synthetic endpoints for outage tests. Do not interrupt development services.

The broader test infrastructure remains planned for Phase 2.9.

## Isolated BullMQ check

After `corepack pnpm build`, use `corepack pnpm --filter @mediaforge/worker test:redis` with permission to run disposable infrastructure on the local Docker Engine. This [separate test](../../apps/worker/test/redis.integration.mjs) requires cached `redis:7-alpine`. It disables pulls, generates temporary credentials, uses a random name, loopback port and in-memory data directory, and checks container identity before stopping it. It never targets the development Redis instance.

The test checks source startup, CLI submission, validated results, retained duplicates and changed input, distinct IDs, a pending job across a clean restart into compiled code, injected retries and permanent failures, malformed input, concurrency, active-job drain and connection counts. A clean restart does not exercise crash recovery after a lock expires.

## Local infrastructure checks

Validate Compose without a running service or private file using `MEDIAFORGE_INFRA_ENV=.env.example corepack pnpm infra config --quiet`. This checks interpolation and syntax. After [local setup](DEVELOPMENT_GUIDELINES.md#local-infrastructure), run `corepack pnpm infra:ps` and `corepack pnpm infra:check`. The [read-only check](../../scripts/check-infra.sh) exercises PostgreSQL TCP authentication and `SELECT 1`, Redis unauthenticated rejection and authenticated PING, protected mode, AOF, fsync, memory policy and limit. These checks are separate from application tests and API readiness.

For persistence or failure tests, use a unique Compose project with confirmed unused names, temporary private secrets and free loopback ports. Disable pulls. Check missing and malformed files, wrong passwords, runtime bindings, health, network membership, volume destinations, privilege settings and effective limits. Write and read a unique disposable table row and Redis key. Run normal shutdown, confirm both volumes remain, start again and verify changed container IDs, authentication and both records. Clean up only resources created by the test after matching names and Compose ownership labels. Stop on any mismatch. Never run destructive checks against development data.

## Test Pyramid

- Schema and pure function unit tests.
- Plugin contract and routing tests.
- API integration tests with Supertest.
- OpenAPI/JSON Schema contract tests across Node API, TypeScript workers, and optional Python/FastAPI inference adapters; test version compatibility and malformed/oversized payload rejection.
- Python model adapter/unit tests with Pytest.
- React component tests with React Testing Library.
- Workflow/queue failure tests.
- Media fixture tests for FFmpeg/FFprobe/Sharp.
- End-to-end Playwright flows.
- AI evaluation datasets and adversarial cases.

## Required Futures

- Authentication and cross-user isolation.
- Upload byte/duration/resolution limits, signature and FFprobe mismatch, forged metadata, path traversal/symlink containment, corrupted/truncated media, and resource exhaustion.
- Remote URL ingestion is disabled in MVP; if later enabled, SSRF tests cover private/loopback/link-local/metadata addresses, DNS rebinding, redirects, unsupported schemes, byte and timeout limits.
- Media-worker tests verify unprivileged execution, scoped filesystem access, restricted network access, allowlisted FFmpeg argument construction, timeout/cancellation, and partial-output cleanup.
- Idempotency and duplicate job delivery.
- Retry timeout/cancellation semantics.
- DAG cycle/dependency validation.
- Cost/privacy policy enforcement.
- Provider fallback and quota handling.
- Prompt constraint preservation and schema validity.
- Output metadata and asset integrity.
- Resource-limit enforcement and cleanup.
- Authorization on progress streams, status polling, cancellation/retry and asset operations; cross-user IDOR tests.
- Sensitive output and logging restrictions for prompts, credentials, storage paths, and media contents.

## Fixtures and Determinism

Use synthetic prompts and licensed small media fixtures. Mock providers are first-class development/test adapters. Real provider tests remain optional and explicitly budgeted. Time and random identifiers are controlled in tests.

## Quality Gates

- Build and lint pass.
- Unit/integration suites pass for changed boundaries.
- Security-sensitive tests accompany auth/storage/policy changes.
- Media fixture tests verify output metadata and cleanup.
- E2E smoke tests cover the critical path only.
- AI evaluation evidence distinguishes measured model behavior from mocks.
