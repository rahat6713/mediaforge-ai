# Testing Strategy

## Current focused checks

Run commands from the repository root using the [selected runtime](DEVELOPMENT_GUIDELINES.md#runtime-selection). Turbo builds shared dependencies before consumers and builds contracts before their compiled Node tests. Test commands limit Turbo to two concurrent tasks. Jest runs in band within each workspace.

| Command | Scope |
|---|---|
| `corepack pnpm test` | All 46 Node regressions and 45 Jest tests. Append `--force` to bypass cached results. |
| `corepack pnpm test:unit` | Jest unit, HTTP and component suites only. |
| `corepack pnpm test:watch --filter=@mediaforge/web` | Turbo watches inputs and reruns affected Jest tasks. Omit the filter for all workspaces. |
| `corepack pnpm test:coverage` | Jest with terminal, HTML, LCOV and JSON summaries. |
| `corepack pnpm test:ci` | Uncached Node regressions and one non-interactive Jest coverage run per workspace. |
| `corepack pnpm security:test` | The 89 hook regressions in `scripts/hooks/*.test.mjs`, run independently. |

Filter a root task with `corepack pnpm test --filter=@mediaforge/api`, `corepack pnpm test --filter=@mediaforge/worker` or another package name. After [building shared packages](DEVELOPMENT_GUIDELINES.md#shared-packages-and-development-builds), run a single file with `corepack pnpm --filter @mediaforge/api test:unit --runTestsByPath test/http.spec.ts`. Add `-t preflight` to select a test name. For a single Node file use `corepack pnpm --filter @mediaforge/api exec node --import tsx --test test/env.test.mjs`.

### Runner boundaries

Node's built-in runner owns the existing top-level `test/*.test.mjs` files via `test:node`. These suites preserve compiled-export, Vite, real socket and process regressions.

- [Contracts](../../packages/contracts/test/) validate success payloads, endpoint literals, required error fields and nullable metadata using the compiled public exports.
- [API](../../apps/api/test/) checks environment defaults, coercion and invalid inputs. HTTP tests bind a temporary loopback port and compare real 200, 400, 404, 413 and 503 responses with the schemas. The runner needs permission to listen on `127.0.0.1`.
- [Worker](../../apps/worker/test/) checks typed demonstration jobs, failure classification, configuration bounds, timeouts, shutdown and socket cleanup using temporary fixtures and loopback peers.
- [Web](../../apps/web/test/) checks public URL fallback and normalization. An in-memory Vite build verifies browser bundling of configuration and contracts independently of the disconnected dashboard.

Readiness tests use temporary synthetic credentials, injected checks and loopback peers. They exercise the outage matrix, recovery, concurrency, driver timeouts, Redis authentication and reconnection, sanitization, listener conflicts and signal cleanup. They need no owner secrets, containers or external network.

For a live check, follow [API startup](DEVELOPMENT_GUIDELINES.md#backend-api-foundation) with an unused HTTP port and run the [HTTP probes](../../README.md#development-tooling). Verify both checks are up, request IDs match errors, responses have no sensitive details and controlled termination exits 0. Use isolated synthetic endpoints for outage tests. Do not interrupt development services.

The [shared Jest configuration](../../packages/tooling/jest.config.mjs) discovers only `test/**/*.spec.ts` and `test/**/*.spec.tsx`. Jest provides one mocking, timer and coverage API across six workspaces. The [transform](../../packages/tooling/testing/transform.cjs) uses esbuild for TypeScript, automatic JSX and source maps. Jest runs ESM with Node's experimental VM modules flag. The [resolver](../../packages/tooling/testing/resolve.cjs) tries normal resolution first and falls back from missing relative `.js` imports to `.ts`. Package imports still use built exports. Separate strict `tsconfig.test.json` checks run during typecheck and emit no production code.

- API tests use Supertest against `createApp` on ephemeral loopback listeners with injected readiness. They cover request IDs, CORS, headers, exact JSON limits, sanitized errors and log levels. Fake timers and captured signal handlers exercise shutdown deadlines without sending process signals.
- Worker tests exercise producer races, validation, retry classification, logging and cleanup with controlled queue and connection doubles. Shared suites test schema boundaries, [URL handling](../../packages/config/test/) and [server settings](../../packages/server-config/test/).
- The [web configuration](../../apps/web/jest.config.mjs) uses jsdom, React Testing Library, user-event and jest-dom. A [memory router](../../apps/web/test/render.tsx) reuses the app routes. Node supplies compatible request and abort types. CSS and local media imports use a stub, and the test transform supplies an absent public API setting. The separate Vite check verifies environment replacement.

DOM tests check accessible names, keyboard and menu interaction, local attachment metadata, disconnected generation, media events and fullscreen requests. They cannot verify rendering, responsive layout, real playback, native fullscreen or assistive technology. Browser E2E checks with Playwright belong to Phase 2.11.

### Jest coverage baseline

Phase 2.9 measured these percentages using Jest's V8 provider under Node 24.24.0. The [Phase 2.10.2 artifact inspection](../../development/progress/COMPLETED_TASKS.md#completed-tasks--phase-2102) confirmed all 24 coverage percentages. Test counts in the table are local. Each workspace writes `coverage/index.html`, `coverage/lcov.info` and `coverage/coverage-summary.json`. Turbo records `coverage/**` as task output. Git, ESLint and Prettier ignore those reports.

| Workspace | Node tests | Jest tests | Statements | Branches | Functions | Lines |
|---|---:|---:|---:|---:|---:|---:|
| API | 23 | 10 | 75.92% | 80.58% | 84.37% | 75.92% |
| Web | 3 | 15 | 97.94% | 90.90% | 98.33% | 97.94% |
| Worker | 10 | 10 | 84.56% | 83.92% | 70.00% | 84.56% |
| Contracts | 10 | 3 | 100% | 100% | 100% | 100% |
| Config | 0 | 2 | 100% | 100% | 100% | 100% |
| Server config | 0 | 5 | 92.98% | 80.64% | 100% | 92.98% |

LCOV and the JSON summaries include all 52 eligible files across the six `src` trees. The selection includes JS, JSX, TS and TSX and excludes type declarations. The API dependency loader and PostgreSQL and Redis adapters, web entry point, and worker main and demo entry points have zero Jest line coverage. Node regressions exercise some of these paths independently. Their execution, security checks and live Redis checks contribute no coverage to this table.

V8 reports matching line and statement percentages here. Executing a schema declaration does not exercise every possible input. This initial baseline has no enforced threshold. Review changes against it and consider per-workspace gates once comparable runs demonstrate stability.

### CI coverage artifact

The [workflow](../../.github/workflows/ci.yml) runs the [CI sequence](DEVELOPMENT_GUIDELINES.md#reproduce-a-run-locally) with synthetic fixtures. It needs no private environment files, running API or worker, PostgreSQL, Redis, Docker, browser or AI provider. The [live BullMQ check](#isolated-bullmq-check) remains a separate opt-in test.

Download `jest-coverage-<run_id>-<run_attempt>` within seven days. The archive preserves `apps/api`, `apps/web`, `apps/worker`, `packages/contracts`, `packages/config` and `packages/server-config`. For each workspace check the following under `coverage/`.

- Confirm `index.html`, nested source pages, styles, scripts and images are present. Inspect links only for trusted reports.
- Check `lcov.info` for source entries and `coverage-summary.json` for per-file and total metrics. Compare the HTML page count for individual sources with the LCOV entries.
- Interpret percentages separately for each workspace. Only Jest contributes coverage. No percentage threshold applies.

Missing required reports or supporting assets fail validation. After a test failure CI still tries to upload available reports. Check both the completeness and upload outcomes in the job summary before relying on the artifact. An upload can succeed with partial data.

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

Keep fixtures and render helpers under each workspace's `test/` directory. Use synthetic inputs, temporary directories with deterministic cleanup and injected adapters. Keep the behavior under test real. Control deadlines with fake timers and settle asynchronous work with explicit promises. Close listeners, dispose routers and release connections even when assertions fail.

Import Jest APIs from `@jest/globals`. The [shared setup](../../packages/tooling/testing/setup.mjs) isolates environment edits and restores timers and spies. For ESM module doubles, register `jest.unstable_mockModule` before dynamically importing the consumer and keep the mock scoped to its suite. The [web setup](../../apps/web/test/setup.ts) unmounts React trees, clears local storage and blocks fetch and XHR. Do not read private settings or send prompts, files or credentials to external services in ordinary tests.

## Quality Gates

- Build and lint pass.
- Unit/integration suites pass for changed boundaries.
- Security-sensitive tests accompany auth/storage/policy changes.
- Media fixture tests verify output metadata and cleanup.
- E2E smoke tests cover the critical path only.
- AI evaluation evidence distinguishes measured model behavior from mocks.
