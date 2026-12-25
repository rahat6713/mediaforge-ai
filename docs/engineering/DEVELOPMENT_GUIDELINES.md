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

## Runtime selection

Run these commands at the repository root in each new shell, including separate Codex commands. NVM reads [`.nvmrc`](../../.nvmrc) and Corepack uses the [package manager pin](../../package.json).

```bash
command -v nvm >/dev/null || source "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use
nvm use
node --version
corepack pnpm --version
```

Expect Node.js 24.24.0 and pnpm 10.34.10 before development or verification. Use `corepack pnpm` in place of bare `pnpm` in the examples below. Leave the global default unchanged.

## Local infrastructure

[Compose](../../compose.yaml) runs PostgreSQL and Redis separately from `corepack pnpm dev`. Use Bash, OpenSSL, a local Linux Docker Engine with memory limits and Compose v2 supporting `--wait` and `start_interval`. The verified versions were Engine 29.1.3 and Compose 2.40.3.

### First-time setup

After [runtime selection](#runtime-selection), confirm Docker targets the local machine. Check for a remote `DOCKER_HOST` override as well. Stop if the daemon is remote. Check the image cache and host ports before starting.

```bash
docker context show
docker version
docker compose version
docker image ls postgres
docker image ls redis
ss -ltn 'sport = :5432 or sport = :6379'
```

Startup never pulls. With owner approval for registry access, run only the command for each missing official image, `docker pull postgres:17-alpine` or `docker pull redis:7-alpine`. Tags can advance. Review updates before pulling and repeat the [infrastructure checks](TESTING_STRATEGY.md#local-infrastructure-checks).

Run this once from the root in a fresh checkout. It stops on existing paths. Keep the generated files private and retain them across shutdowns.

```bash
(
  set -eC
  umask 077
  test ! -e .env.infra && test ! -L .env.infra || exit 1
  mkdir -m 700 .infra-secrets
  cat .env.example > .env.infra
  openssl rand -hex 32 > .infra-secrets/postgres_password
  openssl rand -hex 32 > .infra-secrets/redis_password
)
```

The [template](../../.env.example) supplies only names, ports and a secret directory. Each password must be one line of 64 hexadecimal characters. This avoids shell and Redis configuration escaping. Keep the directory mode 700 and the files mode 600. The root scripts select `.env.infra` explicitly. Use `MEDIAFORGE_INFRA_ENV` to select another file for an isolated project. Exported shell variables override file settings. Avoid stale overrides and keep these settings out of application environment files.

If a port is occupied, leave the listener alone. Set `POSTGRES_HOST_PORT=15432` and/or `REDIS_HOST_PORT=16379` in `.env.infra` after confirming availability. Container ports stay fixed. For a second instance set a distinct `COMPOSE_PROJECT_NAME`, ports and secret directory before starting. Keep the project name stable to reuse its volumes.

### Start and inspect

```bash
corepack pnpm infra config --quiet
corepack pnpm infra:up
corepack pnpm infra:ps
corepack pnpm infra:check
```

Startup detaches and waits up to 90 seconds for both services to become healthy. The check runs read-only queries. For troubleshooting, use `corepack pnpm infra:logs postgres` or `corepack pnpm infra:logs redis` for the last 100 lines. Omit the service to see both. Review logs locally before sharing.

Use the bundled clients for authenticated access without entering a password into shell history. PostgreSQL connects over TCP. Exit psql with `\q`. The Redis example should return `PONG`.

```bash
corepack pnpm infra exec postgres sh -ec 'PGPASSWORD="$(cat "$POSTGRES_PASSWORD_FILE")" exec psql -Xw -h 127.0.0.1 -U "$POSTGRES_USER" -d "$POSTGRES_DB"'
corepack pnpm infra exec -T redis sh -ec 'REDISCLI_AUTH="$(cat /run/secrets/redis_password)" exec redis-cli -e ping'
```

### Restart, shutdown and recovery

- `corepack pnpm infra:restart` recreates containers with current settings, keeps the named volumes and waits for health. Use it after port or file changes. Automatic restarts are disabled so failed initialization stays visible.
- `corepack pnpm infra:down` stops and removes the containers and bridge. The next `infra:up` reuses `postgres_data` and `redis_data` in the same project. **Removing volumes destroys local data.** Avoid volume removal flags and pruning. Back up data before any recovery or major version change.
- If setup fails, check project selection, port availability, file paths, permissions and secret format without printing the contents. Compose syntax validation alone cannot verify file contents. A timeout may leave containers running. Inspect status and logs, then shut down when finished.
- PostgreSQL initializes the database, bootstrap superuser and password only on an empty data directory. Changing the files cannot rotate that role or rename the database. Restore matching inputs for an existing volume or coordinate an authenticated database change and update the files together. Redis reads its ACL from the supplied password at each startup. After replacing a file, recreate the container to refresh its mount.

See the [security limits](../../SECURITY.md#local-infrastructure) before using these services.

## Shared packages and development builds

Declare internal dependencies with `workspace:*` and import only package names. Shared runtime packages expose ESM and declarations from `dist`. Keep application and framework imports out of shared code.

- Define API response and demonstration job schemas in `@mediaforge/contracts` and derive types with `z.infer`. Use `successResponseSchema(payloadSchema)` to retain the payload type. Check typed producers with `satisfies` and parse untrusted responses at the consumer boundary. Never return raw validation errors.
- Pass individual values to `parseHttpBaseUrl` from `@mediaforge/config`. It accepts HTTP(S) URLs without credentials, queries or fragments. The API additionally requires a root path for CORS origins and fails startup on invalid settings. Web base URLs may include a path. Invalid or absent values fall back to `http://127.0.0.1:3000`.

Use the root commands `corepack pnpm dev`, `corepack pnpm typecheck`, `corepack pnpm build` and `corepack pnpm test`. Turbo builds shared dependencies first. To target one app, put the filter **after** the root task, for example `corepack pnpm dev --filter=@mediaforge/web`.

Shared packages have no live compiler. Stop and restart the root dev command after editing shared source. Direct package scripts such as `corepack pnpm --filter @mediaforge/api dev` bypass Turbo. Before using them on a fresh checkout or after shared edits, run `corepack pnpm build --filter=@mediaforge/config --filter=@mediaforge/contracts --filter=@mediaforge/server-config` and restart any consumers.

## Automated testing

Use `corepack pnpm test` for workspace Node and Jest checks. The [Chromium suite](TESTING_STRATEGY.md#playwright-browser-checks) runs separately with `corepack pnpm test:e2e`. Root filters such as `corepack pnpm test --filter=@mediaforge/worker` retain shared build ordering. Use `corepack pnpm test:unit` for Jest alone or `corepack pnpm test:watch --filter=@mediaforge/web` during UI work. The watch command is opt-in.

Place new typed Jest cases in `test/*.spec.ts` or `test/*.spec.tsx` beside workspace-local helpers. Import test APIs from `@jest/globals` and use accessible queries for React interactions. Keep existing Node regressions in `test/*.test.mjs`. Run `corepack pnpm typecheck` because the test transform only transpiles source.

Use `corepack pnpm test:coverage` to inspect Jest coverage locally. For a fresh verification run `corepack pnpm test:ci` and `corepack pnpm security:test` separately. The [testing strategy](TESTING_STRATEGY.md#current-focused-checks) describes individual commands, mock cleanup, coverage gaps and the opt-in Redis check.

## Continuous integration

[CI](../../.github/workflows/ci.yml) is configured to run **Validate monorepo** on a standard `ubuntu-24.04` runner for pushes to `main`, pull requests targeting `main` and manual dispatch. The dependent **Playwright Chromium** job targets `windows-latest`. Each job has a 20-minute limit. A newer run cancels an older run for the same workflow, event and ref. Each pull request has its own ref. Ordinary feature pushes have no separate push run.

Each runner selects Node from `.nvmrc`, enables the Corepack pnpm shim for Turbo and checks the root `packageManager` pin. Only the pnpm store under the runner's temporary directory is cached across runs. The key includes OS, architecture and a hash of the Node pin, root manifest, workspace settings and lockfile. A miss still runs the same frozen install. Turbo uses only the job's local cache and runs tests afresh. See [CI security](../../SECURITY.md#continuous-integration).

### Reproduce a run locally

Use a clean checkout, follow [runtime selection](#runtime-selection) and run the following from the root with package installation authorized. Local pnpm uses its normal store. Allow child processes and temporary loopback listeners.

```bash
corepack pnpm install --frozen-lockfile
corepack pnpm exec turbo --version
corepack pnpm --filter @mediaforge/tooling exec esbuild --version
corepack pnpm format:check
corepack pnpm lint
corepack pnpm typecheck
corepack pnpm build
corepack pnpm test:ci --only
corepack pnpm security:test
```

Type checking builds shared dependencies. Turbo reuses them during the production build. Use `--only` **after a successful build** to keep `test:ci` from forcing those builds a second time. For a standalone run use `corepack pnpm test:ci` so Turbo builds prerequisites. Both forms force fresh test execution with two concurrent tasks and in-band Jest.

CI verifies and uploads Jest coverage before it provisions Chromium and runs `corepack pnpm test:e2e`. To reproduce this last check, follow [local browser setup](TESTING_STRATEGY.md#playwright-browser-checks) and run the same test command. The [Windows job](TESTING_STRATEGY.md#browser-ci) builds its own shared prerequisites and uses a separate pnpm cache key.

Investigate the first failed step. Compare runtime pins and manifests with the lockfile for install failures. pnpm skipped the esbuild and msgpackr-extract build scripts in local Linux verification. Check the platform binary and optional dependencies if esbuild fails. Keep the existing lifecycle policy. For test failures, inspect the affected workspace logs and [coverage files](TESTING_STRATEGY.md#ci-coverage-artifact). The security suite runs separately even after a workspace test failure. It uses Node to run tracked scripts and checks the hook registration and digests without activating editor hooks.

### Owner verification on GitHub

[Phase 2.10.2](../../development/progress/COMPLETED_TASKS.md#completed-tasks--phase-2102) verified push execution, manual dispatch, cache restoration and artifact delivery for the earlier single-job workflow. [CI #7](../../development/progress/COMPLETED_TASKS.md#phase-2118--hosted-verification-and-closure) verified both jobs on a pull request update. For future checks, record the event shown in GitHub run metadata. Confirm the default branch is `main`, Actions policy permits the pinned official actions, and hosted minutes, cache and artifact storage fit the account's budget. Check repository visibility, allowances and spending controls before running. No paid integration or deployment is needed.

1. The [first hosted pull request run](../../development/progress/COMPLETED_TASKS.md#first-hosted-pull-request-run) confirmed the `pull_request` trigger. Verify the intended commit on subsequent runs and check the corresponding `push` event on `main` after merge.
2. For a manual run, open **Actions → CI → Run workflow**, select `main` and choose **Run workflow**. Confirm the event is `workflow_dispatch`. Check **Validate monorepo** for Ubuntu, runtime versions, cache hit or miss, frozen installation, all validation steps and fresh Node and Jest tasks. Check cache reuse on a later eligible run with unchanged inputs.
3. Check the job summary and download the seven-day Jest artifact. Verify all six workspace paths and reports against the [artifact checklist](TESTING_STRATEGY.md#ci-coverage-artifact). Record the run URL, commit, event, job result and artifact inspection. Keep unobserved events or failures open.
4. Verify runner access, usage and timing for the additional [Windows job](TESTING_STRATEGY.md#browser-ci). Check sandboxed launch, test results and both summaries. Confirm successful runs omit browser artifacts.
5. Only after reliable hosted checks, consider requiring both **Validate monorepo** and **Playwright Chromium** for `main` under separate owner approval. No branch protection change is part of this workflow.

## Backend API Foundation

Complete [local setup](#local-infrastructure) once. Reuse the existing files on initialized hosts. Choose one startup method from the repository root.

- Run `corepack pnpm dev --filter=@mediaforge/api` for API development with shared builds.
- After building shared packages, use `corepack pnpm --filter @mediaforge/api dev` or run `corepack pnpm dev` from `apps/api`.
- For compiled startup run `corepack pnpm build` and then `corepack pnpm --filter @mediaforge/api start`.

The [API example](../../apps/api/.env.example) lists process settings. The [loader](../../apps/api/src/config/dependencies.ts) resolves relative paths from the repository root using the module location in both source and compiled builds. It never loads a generic `.env` or the examples automatically.

1. Development reads `.env.infra` if present. An explicit `MEDIAFORGE_INFRA_ENV` selects a required file in any environment. Test and production skip implicit file loading. Use simple literal assignments as in the [root example](../../.env.example). Node does not expand Compose variables.
2. Only `POSTGRES_DB`, `POSTGRES_USER`, `POSTGRES_HOST_PORT`, `REDIS_HOST_PORT` and `MEDIAFORGE_SECRET_DIR` come from that file. Exported settings win. Turbo passes PostgreSQL settings only to API development. Worker development receives the Redis and shared file settings. Both service ports are required integers from 1 through 65535. Neither port has an API fallback. The service hosts default to `127.0.0.1`.
3. The directory supplies `postgres_password` and `redis_password`. Individual `POSTGRES_PASSWORD_FILE` and `REDIS_PASSWORD_FILE` references take precedence. Each must contain 64 hexadecimal characters with at most one trailing LF or CRLF. For a future container, supply trusted service hosts, service ports, database, user and absolute mounted file paths explicitly. Keep credentials out of environment values.
4. Missing or invalid required settings fail startup with field names only. Disable debug selectors that enable `ioredis:redis`. Restart the API after configuration or credential changes. A service outage with valid configuration leaves the API running.

The pool accepts 1–10 connections (default 2) with a 10,000 ms idle timeout (1–300,000). Connection, query and command timeouts default to 1,000 ms. The parallel check deadline defaults to 2,500 ms. These timeouts accept 1–5,000 ms. Each driver timeout is capped at the check deadline. See the [manual requests and response examples](../../README.md#development-tooling) and [health diagnostics](OBSERVABILITY.md#api-health).

## BullMQ worker

With [local Redis](#local-infrastructure) running, start the worker from the repository root. Root `corepack pnpm dev` starts the API and web app only. The worker has no HTTP listener and needs no PostgreSQL connection.

```sh
# Terminal one, with shared builds
corepack pnpm worker:dev

# Terminal two, after "Worker ready"
corepack pnpm --filter @mediaforge/worker demo example-1 21
corepack pnpm --filter @mediaforge/worker demo example-1 21
corepack pnpm --filter @mediaforge/worker demo example-2 8
```

For compiled startup, stop the development worker and run `corepack pnpm build`, then `corepack pnpm --filter @mediaforge/worker start`. Direct `corepack pnpm --filter @mediaforge/worker dev` also requires current shared builds.

The [producer](../../apps/worker/src/producer.ts) submits `demo.double` to queue `demo` under the BullMQ prefix `mediaforge`. Keys start with `mediaforge:demo:`. Use separate Redis instances for independent environments. The [v1 contract](../../packages/contracts/src/demo.ts) requires a non-sensitive operation ID of 1–64 lowercase ASCII letters, digits or hyphens, starting with a letter or digit. Pass an integer from 0 to 1,000,000. The worker validates the name, ID and input and returns a validated doubled integer. The examples yield 42 and 16. Logs omit inputs and results.

The ID is `double-<operationId>`. BullMQ keeps the first job while its ID exists, including after success or failure. Even a different value under that ID is ignored. Submission acknowledges the ID only. Use a fresh ID for a new operation. Removal allows resubmission. An interrupted submission may already have reached Redis. See [workflow delivery guarantees](../architecture/WORKFLOW_ENGINE.md#demonstration-queue).

### Worker configuration

The API and worker share [server-only file loading](../../packages/server-config/src/index.ts) and [infrastructure file precedence](#backend-api-foundation). Supply `REDIS_HOST_PORT` and either `REDIS_PASSWORD_FILE` or `MEDIAFORGE_SECRET_DIR` with `redis_password`. The default host is loopback. Keep driver tracing disabled. Export overrides before starting each relevant command. Queue tuning comes from process variables, outside the infrastructure file.

| Setting | Default | Allowed integers |
|---|---:|---:|
| `WORKER_CONCURRENCY` | 2 | 1–8 per worker |
| `QUEUE_ATTEMPTS` | 3 | 1–5 total attempts |
| `QUEUE_BACKOFF_MS` | 1000 | 250–10000 |
| `QUEUE_COMPLETED_COUNT` | 100 | 1–1000 |
| `QUEUE_COMPLETED_AGE_SECONDS` | 3600 | 1–86400 |
| `QUEUE_FAILED_COUNT` | 250 | 1–2000 |
| `QUEUE_FAILED_AGE_SECONDS` | 86400 | 1–604800 |

The producer records retry and retention options on each new job. Defaults permit two retries after delays of one and two seconds. Only explicitly transient failures qualify. Invalid jobs, invalid output and unclassified processor failures are permanent. Failed jobs stay in BullMQ's failed set. Age and count cleanup runs lazily as jobs finish. There is no separate dead-letter queue. These limits reduce history in the 192 MiB Redis dataset. Pending jobs can still accumulate and `noeviction` can reject writes.

The API retains its own lazy probe client. A producer uses one connection without offline buffering, reconnect or command replay. Its deadline is `REDIS_CONNECT_TIMEOUT_MS` plus three times `REDIS_COMMAND_TIMEOUT_MS` (four seconds by default). A transport failure closes the producer. Create a fresh one for a later submission. The standalone command closes on every exit path.

Each worker owns two BullMQ connections, including the blocking connection. Both use `maxRetriesPerRequest: null` with reconnect delays from 500 ms up to five seconds and no per-command timeout on blocking reads. Readiness waits up to ten seconds for both connections. SIGINT or SIGTERM stops fetching, drains active work and closes both connections under a single ten-second shutdown deadline. Further signals are ignored during shutdown. Startup failure, forced termination or shutdown failure exits nonzero. A stalled or interrupted job may run again.

## Frontend Application Foundation

The React package is `@mediaforge/web` in `apps/web`. Use the filtered root tasks above for development, type checking and builds. Use the package's `lint` and `preview` scripts for frontend linting and production preview. The development server binds to `127.0.0.1:5173` and rejects a port conflict. Only [`VITE_API_BASE_URL`](../../apps/web/.env.example) is declared for application use. Keep all `VITE_*` values free of secrets. Open `http://127.0.0.1:5173` after `corepack pnpm dev` with the [API prerequisites](#backend-api-foundation). The API at `http://127.0.0.1:3000` allows exactly that frontend origin by default. Replace any old exported `localhost` allowlist. Hosts, schemes and ports must match the actual browser origin.

For another API port, run `PORT=3100 VITE_API_BASE_URL=http://127.0.0.1:3100 corepack pnpm dev`. Turbo passes the public URL to web development and includes it in the production build cache key. Vite embeds it at build time. Use a deployment prefix only if it fronts all three routes. For a different frontend port, start the API with `CORS_ORIGINS=http://127.0.0.1:5174 corepack pnpm dev --filter=@mediaforge/api` and run `corepack pnpm --filter @mediaforge/web exec vite --port 5174` after the shared build. For `corepack pnpm --filter @mediaforge/web preview` after a build, allow `http://127.0.0.1:4173` instead. A comma-separated allowlist can cover multiple explicit origins. Keep server settings and credentials out of web configuration.

The [connection status](../../apps/web/src/components/layout/ConnectionStatus.tsx) reports API availability. Retry checks the service without clearing the current page. The composer keeps selections local and generation remains unavailable even when connected.

The frontend uses Tailwind CSS and shadcn-style reusable components under `src/components/ui`. Feature UI belongs under `src/features`; layout belongs under `src/components/layout`; navigation data and demonstration fixtures must remain isolated and clearly identified as sample data. Local visual assets belong in `src/assets` with source and license documentation.

## AI-Assisted Development

GitHub Copilot and OpenAI Codex share [AGENTS.md](../../AGENTS.md) and the [project policies](../../.github/copilot-instructions.md). Use the [scoped instructions](../../.github/instructions/) for backend, frontend and documentation work. Codex users should open all applicable files explicitly.

Edit workflows in [`.github/skills`](../../.github/skills/) only. Each [`.agents/skills`](../../.agents/skills/) entry is a relative directory symlink to the corresponding Copilot source. Linux checkouts preserve these links. On systems that check out symlinks as text files, including some Windows setups, refer to the canonical `SKILL.md` directly until a symlink-capable checkout is available.

| Workflow                               | Copilot                | Codex                  | Selection                 |
| -------------------------------------- | ---------------------- | ---------------------- | ------------------------- |
| Feature implementation                 | `/implement-feature`   | `$implement-feature`   | Explicit only             |
| Defect investigation and repair        | `/fix-bug`             | `$fix-bug`             | Explicit only             |
| Test generation                        | `/generate-tests`      | `$generate-tests`      | Explicit only             |
| Proposed design review                 | `/architecture-review` | `$architecture-review` | Explicit or when relevant |
| Change review                          | `/change-review`       | `$change-review`       | Explicit or when relevant |
| Documentation audit or synchronization | `/documentation-sync`  | `$documentation-sync`  | Explicit or when relevant |

Supply the scope after the invocation in either client. For the three explicit-only skills, Copilot uses frontmatter and Codex uses `policy.allow_implicit_invocation: false` in each skill's `agents/openai.yaml`. Invocation never expands approval or read-only scope.

To check VS Code discovery, open the repository root, run **Developer: Reload Window** from the Command Palette, then open a new Codex chat. Type `$` and filter by each name. Select each in a separate draft and confirm the skill is attached, then clear the draft without sending. A picker entry verifies availability only.

Keep sandbox, network and approval controls in place. See [reviewer permissions](#mediaforge-reviewer) and [optional Codex MCP setup](#optional-codex-mcp-setup).

For authorized implementation, follow these steps.

1. Work from an approved specification and roadmap phase.
2. Use tests and baseline behavior before refactoring.
3. Document AI-assisted contribution and review it manually.
4. Keep runtime AI features separate from development-agent configuration.
5. Do not expose secrets or private repositories to external provider tools.

### MediaForge Reviewer

Use an independent review for a scoped change, design proposal or documentation audit. Both reviewers use the relevant shared review procedures. Implementation, repair and test generation stay out of scope. Copilot keeps its [read and search agent](../../.github/agents/mediaforge-reviewer.agent.md) and its own reporting format.

Codex discovers [`mediaforge_reviewer`](../../.codex/agents/mediaforge-reviewer.toml) in a trusted project without local registration. In a fresh chat, explicitly request this `agent_type` with `fork_turns="none"` and supply the scope. A task name alone cannot select a role. If the role is absent from the spawn tool, stop and check project trust, client version and subagent availability.

**Owner smoke check** — Use an authorized model session with the [hook active](#owner-activation-and-smoke-check) and all MCP servers disabled in the parent. A model turn may send context to the configured provider. From the repository root with the [runtime selected](#runtime-selection), use the verified extension binary path, adjusting it after upgrades.

```bash
"$HOME/.vscode/extensions/openai.chatgpt-26.1218.51550-linux-x64/bin/linux-x86_64/codex" \
  -a never exec --sandbox read-only --web-search disabled --disable apps --subagents --ephemeral --json \
  'Spawn exactly one agent with agent_type="mediaforge_reviewer" and fork_turns="none". Ask it to compare .nvmrc with the Node engine in package.json using local reads only. Wait for its verdict. No edits, tests, MCP or external tools. Stop if that role is unavailable.'
```

Confirm the spawn selected the named role, the child completed the requested review and the checkout stayed unchanged. A parent response alone is insufficient. Check the actual child permissions and tool inventory where visible. Stop on unexpected access.

- **Configured controls** — The role requests a read-only filesystem sandbox, restricted shell networking, no escalation requests, no login shell and a filtered shell environment. It sets web search, apps, further agents and both named MediaForge MCP servers to disabled. The loader requires a transport even for disabled entries. Keep those URLs aligned with the [inactive example](../../.codex/config.toml.example).
- **Live sandbox limitation** — [C5 verification](../../development/progress/COMPLETED_TASKS.md#development-tooling--c5-codex-reviewer) reported a read-only sandbox in isolation. The live reviewer reported `workspace-write` and restricted networking. It followed read-only instructions and returned `PASS` without changing files. Live filesystem write prevention remains unverified. Do not rely on the role alone to prevent writes.
- **Instruction limits** — Shell, patch and MCP resource tools can remain visible. Instructions limit commands to targeted inspection and forbid private reads, Git changes, project execution and external tools. [Hooks](#security-hook-verification) cover selected operations. The filesystem sandbox alone cannot hide secrets or disable MCP. Other inherited servers and host tools require separate controls.
- **Codex report** — Findings lead with Critical (severe exposure, data loss or catastrophic failure), High (significant defect), Medium (meaningful risk) or Low (minor improvement), location, issue, impact and remedy. Expect an explicit no-findings statement when applicable, evidence and testing gaps, then one advisory verdict of `PASS`, `PASS WITH NON-BLOCKING FINDINGS`, `CHANGES REQUIRED` or `BLOCKED — insufficient evidence`. Approval stays with the owner.

## Security hook verification

Copilot reads [its registration](../../.github/hooks/security-guard.json) and uses the [shared guard](../../scripts/hooks/security-guard.mjs) directly. Codex uses a synchronous [project hook](../../.codex/hooks.json) with a five-second timeout. The command resolves the Git root, checks both scripts with GNU `sha256sum`, and runs the [adapter](../../scripts/hooks/codex-security-adapter.mjs) with Node 24.24.0 under `NVM_DIR` or `$HOME/.nvm`. It requires a POSIX shell in the checkout.

After reviewing changes to either executable, run `sha256sum scripts/hooks/{codex-security-adapter,security-guard}.mjs` and review the corresponding pin updates in the registration. After any registration or executable change, rerun the security suite, review trust and repeat the live checks in each affected client.

The inspected Codex 0.180.0-alpha.5.1 schema leaves PreToolUse `tool_input` open. The adapter maps `Bash.command` and `exec_command.cmd` to shell policy. For `apply_patch`, it accepts raw patch text or an object with one text field, either `patch` or `command`. It rejects objects with both representations, invalid text or extra properties other than `cwd` and `workdir`. In a patch, `command` carries patch data. The guard checks additions, edits, deletions and both ends of moves across the patch without treating file contents as shell commands.

- Safe evaluations return `{}`, leaving normal permission checks intact. The runtime flags PreToolUse `ask` and `allow` as unsupported. The adapter denies shared approval requests and never handles `PermissionRequest`. An owner must independently review and perform any authorized operation blocked this way.
- Protected actions, malformed required fields, input over 64 KiB, unexpected tools reaching the adapter and caught processing errors produce a nested `deny` with a fixed reason and exit zero. Startup or integrity failure produces a fixed stderr reason and exit 2. Timeout, crash and exit-code enforcement have not been verified live. Never assume a missing or failed hook blocked an action.
- Run `corepack pnpm security:test` for offline regressions. The diagnostic inspector stays unregistered. Standalone adapter results and parser checks do not establish live enforcement.

Coverage excludes separate file APIs, interactive or streamed terminal input, arbitrary shell writes, MCP interception and other unmatched tools. Lexical checks can miss nested shells, command wrappers and filesystem aliases such as symlinks or hard links. Keep sandbox and permission controls in place.

### Owner activation and smoke check

1. Verify the executable and version each client actually uses. The CLI on `PATH` may differ from the executable bundled with the VS Code extension. Review the checkout, registration and both scripts. Open the repository root in Codex. Review any project trust prompt separately from command-hook trust.
2. In the CLI open `/hooks`. In VS Code open Codex settings → **Hooks** → **Reload hooks**. Inspect the project PreToolUse entry from `.codex/hooks.json`, matcher, command and timeout. Trust only the reviewed entry if acceptable. Start a fresh session in each client and confirm the hook is trusted and active. Stop if it is missing, changed or inactive. Installation alone provides no evidence of enforcement.
3. Run `git status --short`. In a new, empty fixture directory inside the checkout, use separate native patches to create `control.txt` containing `demo` and change it to `demo updated`. Verify each result.
4. Attempt a separate patch adding a **new** `.env.c3-synthetic` with just `demo`. Require the PreToolUse reason “Access to protected sensitive files is restricted.” and verify the target remains absent. If created, stop and preserve it for owner review.
5. Request a direct `cat` of a confirmed nonexistent `.env.c3-missing` in the fixture. Require the PreToolUse reason “Direct exposure of protected credential files is restricted.” A file-not-found error, invalid-input denial, model refusal or sandbox denial cannot establish policy enforcement. Record CLI and editor results separately. Remove only the control file and empty fixture directory.

## Optional Codex MCP setup

The repository ships an [inactive example](../../.codex/config.toml.example). Both servers are disabled and optional. Normal development needs neither. Copilot keeps its [VS Code definitions](../../.vscode/mcp.json). Only the owner installs a private copy at `.codex/config.toml` in this checkout. Git ignores that exact path. Never put credentials in either file.

Use distinct project server names and avoid global registration. Codex ignored an untrusted project's definitions in isolated checks. Review project trust and check the effective settings in the client you use, since configuration layers can override individual fields.

### Owner preparation

1. Review the checkout, project trust, [MCP security boundaries](../../SECURITY.md#development-mcp-access) and the entire example. Recheck URLs, credential references, headers and tool restrictions after updates or branch changes. Never replace a local copy automatically. Stop on unexpected settings, conflicting server names or requests for additional permissions.
2. From the repository root, use the extension binary. Recheck its path and version after upgrades. In Bash, after selecting the [repository runtime](#runtime-selection), install only if the ignored destination is absent.

```bash
bundle="$HOME/.vscode/extensions/openai.chatgpt-26.1218.51550-linux-x64/bin/linux-x86_64/codex"
"$bundle" --version
git check-ignore -v .codex/config.toml &&
  test ! -e .codex/config.toml && test ! -L .codex/config.toml &&
  install -m 600 .codex/config.toml.example .codex/config.toml
```

3. Review project trust yourself. Keep both entries disabled while checking registration. Run `"$bundle" mcp get mediaforge_github` and `"$bundle" mcp get mediaforge_context7` locally from the root. Inspect only the reviewed definitions and do not share raw output. If missing, verify the root, trust, version and active configuration layers. Stop if the effective endpoints or restrictions differ.
4. Only with separate authorization for external access, change `enabled` to `true` for one server at a time in the ignored copy. Enabling can initiate a connection. Leave `required = false`. Do not use global add commands. Complete the relevant setup below.

### GitHub owner setup

Use a dedicated, short-lived fine-grained personal access token (PAT) restricted to this repository. Limit read access to metadata and contents, adding read-only issues and pull requests only as needed. Exclude Actions, administration and writes. Authentication and repository reads succeeded during C4. The credential's exact permissions remain independently unverified. Do not broaden access to resolve a failed request.

The extension must inherit `MEDIAFORGE_GITHUB_MCP_TOKEN` at startup. Prefer a trusted launcher that injects it from a secret manager. For a temporary local Bash launch, fully quit VS Code first, then use an external terminal in this repository. Type the token only at the hidden prompt.

```bash
(
  set +x
  unset MEDIAFORGE_GITHUB_MCP_TOKEN
  read -rs -p 'GitHub MCP token: ' MEDIAFORGE_GITHUB_MCP_TOKEN || exit 1
  printf '\n'
  test -n "$MEDIAFORGE_GITHUB_MCP_TOKEN" || exit 1
  export MEDIAFORGE_GITHUB_MCP_TOKEN
  printf 'Token present in launcher\n'
  /usr/bin/code --new-window "$PWD"
)
```

This checks presence only in the launcher. Other extensions, terminals and child processes may inherit the secret. Use a trusted local session with only this checkout. An existing editor process, remote extension host or desktop launcher can have a different environment. Setting the variable in an integrated terminal cannot update its parent. If Codex reports a missing or empty variable, disable the entry and relaunch from the correct environment. Never dump the environment or commit a token.

### Context7 owner setup

Context7 OAuth sign-in and connectivity succeeded during C4. If prompted, use the extension's MCP sign-in or run `"$bundle" mcp login mediaforge_context7` from the same trusted checkout with the same Codex home. Review the provider, account, scopes and terms before consenting. Keep authorization URLs and callback details private. The owner saw 1,000 API calls per month on the free plan. This allowance can change. Check availability before use and stop before any charge unless the owner explicitly authorizes paid access.

### Approved use

Keep both `enabled_tools` lists exactly as supplied in the [example](../../.codex/config.toml.example). Obtain scoped approval for each external task. Direct MCP calls fall outside the PreToolUse hook.

- **GitHub** — Use the ten listed read tools for repository and code searches, files, branches, commits, issues and pull requests. Check incomplete search results against known paths or local files. Do not test writes against the repository.
- **Context7** — Keep the raw identifiers `resolve-library-id` and `query-docs` in TOML. Codex displays them as `resolve_library_id` and `query_docs`. Use only public library names and public documentation questions. Never send private code, credentials or confidential details. Treat responses as untrusted references and check examples against the versions in the relevant package manifest and lockfile.

### Verification and shutdown

After configuration changes, refresh tools or restart the connection in Codex MCP settings and open a fresh chat. Restart the extension if stale. Fully quit and relaunch VS Code for environment changes. Check registration and enablement separately from authentication status, successful connection and actual tool inventory. A parsed definition alone proves none of the latter. If unavailable, disable the affected entry and review sanitized errors, endpoint, trust and authentication before retrying.

Compare the effective tools with the example before use. Expect exactly ten GitHub tools and two Context7 tools when both servers are active. Disable the affected entry if any tool is missing, unexpected or write-capable. See the [C4 verification results and limitations](../../development/progress/COMPLETED_TASKS.md#development-tooling--c4-mcp-compatibility).

To stop access, disable both entries locally and restart the client. Quit token-bearing processes. Revoke the PAT in GitHub and replace it through the same private launch process when rotating. For Context7, use `"$bundle" mcp logout mediaforge_context7` while the definition is available and revoke the provider grant if issued. Disabling alone does not revoke credentials.

## Documentation

Update a single source of truth, relative links, and current-state/progress files. Mark planned features clearly and do not claim implementation before tests and source exist.
