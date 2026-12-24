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

## Backend API Foundation

Use Node.js 24.24.0 and pnpm 10.34.10 through Corepack for the repository-selected runtime. The API package in `apps/api` uses `pnpm --filter @mediaforge/api dev`, `build`, `start`, and `typecheck`. Keep environment values in approved environment references or the non-secret `.env.example`; the local default host is loopback. The foundation exposes `GET /api/v1` and `GET /health/live`; do not add readiness claims or dependency infrastructure before their implementation phases.

## Frontend Application Foundation

The React package is `@mediaforge/web` in `apps/web`. Use `pnpm --filter @mediaforge/web dev` for localhost development, `typecheck` and `build` for TypeScript/Vite validation, `lint` for frontend linting, and `preview` for production preview. The development server binds to `127.0.0.1:5173` and rejects a port conflict instead of silently changing ports. Browser-visible configuration belongs in `VITE_*` values and must contain no secrets.

The frontend uses Tailwind CSS and shadcn-style reusable components under `src/components/ui`. Feature UI belongs under `src/features`; layout belongs under `src/components/layout`; navigation data and demonstration fixtures must remain isolated and clearly identified as sample data. Local visual assets belong in `src/assets` with source and license documentation.

## AI-Assisted Development

GitHub Copilot and OpenAI Codex share [AGENTS.md](../../AGENTS.md) and the [project policies](../../.github/copilot-instructions.md). Use the [scoped instructions](../../.github/instructions/) for backend, frontend and documentation work. Codex users should open all applicable files explicitly.

Edit workflows in [`.github/skills`](../../.github/skills/) only. Each [`.agents/skills`](../../.agents/skills/) entry is a relative directory symlink to the corresponding Copilot source. Linux checkouts preserve these links. On systems that check out symlinks as text files, including some Windows setups, refer to the canonical `SKILL.md` directly until a symlink-capable checkout is available.

| Workflow | Copilot | Codex | Selection |
|---|---|---|---|
| Feature implementation | `/implement-feature` | `$implement-feature` | Explicit only |
| Defect investigation and repair | `/fix-bug` | `$fix-bug` | Explicit only |
| Test generation | `/generate-tests` | `$generate-tests` | Explicit only |
| Proposed design review | `/architecture-review` | `$architecture-review` | Explicit or when relevant |
| Change review | `/change-review` | `$change-review` | Explicit or when relevant |
| Documentation audit or synchronization | `/documentation-sync` | `$documentation-sync` | Explicit or when relevant |

Supply the scope after the invocation in either client. For the three explicit-only skills, Copilot uses frontmatter and Codex uses `policy.allow_implicit_invocation: false` in each skill's `agents/openai.yaml`. Invocation never expands approval or read-only scope.

To check VS Code discovery, open the repository root, run **Developer: Reload Window** from the Command Palette, then open a new Codex chat. Type `$` and filter by each name. Select each in a separate draft and confirm the skill is attached, then clear the draft without sending. A picker entry verifies availability only.

Keep sandbox, network and approval controls in place. Codex reviewer permissions and MCP setup require separate work. Do not assume Codex loads VS Code's MCP configuration.

For authorized implementation, follow these steps.

1. Work from an approved specification and roadmap phase.
2. Use tests and baseline behavior before refactoring.
3. Document AI-assisted contribution and review it manually.
4. Keep runtime AI features separate from development-agent configuration.
5. Do not expose secrets or private repositories to external provider tools.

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

## Documentation

Update a single source of truth, relative links, and current-state/progress files. Mark planned features clearly and do not claim implementation before tests and source exist.
