# Security Policy

## Supported Status

MediaForge AI has a local development API and a demonstration dashboard. No deployed release is currently supported. The API includes request IDs, bounded JSON parsing, Helmet, an explicit CORS allowlist and sanitized logging. Authentication, user isolation, uploads and AI execution are still planned. Treat the principles below as requirements for each feature as it is introduced.

## Reporting a Vulnerability

Until a private reporting channel is established, do not publish exploitable details in public issues. Create a minimal, non-sensitive report and contact the repository maintainer through a private channel once one is published. Include affected component, reproduction prerequisites, impact, and suggested remediation. Avoid uploading confidential media or credentials.

## Security Principles

- Authentication and authorization are required for every protected resource.
- Every cross-user resource lookup must enforce ownership or workspace authorization.
- Uploaded files are validated by signature and metadata, not only extension.
- Media processing is executed through allowlisted parameters and controlled workers.
- AI output is treated as untrusted data and never interpreted as shell commands.
- Secrets are supplied by environment or secret managers and never logged or committed.
- Treat every `VITE_*` value as public. Only `VITE_API_BASE_URL` is used by the web configuration. Keep server settings inside the API and pass individual values to shared validators. Never put secrets in a public URL, even if validation would reject it.
- API configuration failures report field names only. Use only client-safe messages and details in application errors. Schema validation checks shape and cannot authorize access or redact sensitive content.
- External provider calls require a matching cost and privacy policy plus explicit user permission.
- Raw prompts, credentials, and confidential media must not appear in logs.

## Local infrastructure

Use the [local setup](docs/engineering/DEVELOPMENT_GUIDELINES.md#local-infrastructure) only on a trusted development host. The two services use a project bridge and publish on IPv4 loopback. Other local processes and peers on that bridge can attempt connections. Both servers run as non-root after initialization. PostgreSQL requires SCRAM on new clusters. Redis keeps protected mode and authenticates its default user with a password hash supplied through standard input.

The PostgreSQL bootstrap role is a superuser. The Redis default user has full command access. Limit local API use of these bootstrap credentials to authenticated `SELECT 1;` and Redis `PING`. The only additional local use is the [Phase 2.8 demonstration producer and worker](docs/engineering/DEVELOPMENT_GUIDELINES.md#bullmq-worker), which use the Redis file alone. Keep the queue on a trusted instance. Its key prefix provides naming isolation only. Keep the generated files private and supply file references only. Never copy passwords into source, connection URLs, browser variables, command arguments or reports. The server processes read the required files at startup. Use synthetic job IDs and integer inputs only. Redis can persist job data and logs contain job IDs. Keep driver tracing disabled because it can expose authentication arguments outside application log redaction. Production needs separate least-privilege roles and ACLs, managed secret rotation, transport protection and secure backups.

Compose mounts plaintext files read-only. Git ignores the root `.infra-secrets/` and `.env.infra`. File paths can appear in Docker metadata. Host administrators, Docker operators and privileged processes can access files, process environments or memory, including credentials used by the PostgreSQL entrypoint and client checks. Local Compose provides no encrypted secret store or TLS setup. Restrict Docker access and protect the volumes and credential files separately.

The local health endpoints are unauthenticated. Readiness discloses the availability of two named dependencies. Keep the API on loopback and restrict probe access or hide dependency details before any broader exposure. Only use trusted configuration and destinations. The local Redis client sends credentials without TLS.

## Continuous integration

The [CI workflow](.github/workflows/ci.yml) runs contributor code on a GitHub-hosted runner using `pull_request`. Its token has only `contents: read`, checkout does not persist credentials and the job receives no owner secrets or deployment permissions. Review workflow changes and verify action release tags against their full commit pins before updating them.

Keep the pnpm store within GitHub's ref-scoped cache boundaries. Never restore pull request outputs into privileged jobs. Treat [coverage artifacts](docs/engineering/TESTING_STRATEGY.md#ci-coverage-artifact) as untrusted. They can contain source code, runner paths and JavaScript. Review the originating commit before opening HTML, and keep credentials and private data out of test fixtures.

## Development hooks

The [shared guard](scripts/hooks/security-guard.mjs) owns the path, patch and shell policies. [Copilot](.github/hooks/security-guard.json) runs it directly. The [Codex registration](.codex/hooks.json) verifies both scripts against SHA-256 pins before running the [PreToolUse adapter](scripts/hooks/codex-security-adapter.mjs). The adapter normalizes shell and patch inputs for the guard. It returns a nested denial for blocked actions, including Git operations that require approval in Copilot. A neutral response (`{}`) leaves normal permissions intact.

Coverage includes sensitive environment files, credential stores, private keys, protected directories, patch targets and selected destructive filesystem, Git, database and infrastructure commands. These checks are lexical. Shell wrappers, aliases, indirect file access and unmatched tools can fall outside coverage. Keep sandboxing, restricted permissions, explicit owner approval and human review in place. Hooks can run outside the sandbox. Review the command and both scripts before trusting them.

An installed but inactive hook provides no enforcement. Verify trust and active status in each runtime. Changes to either executable require reviewed checksum updates. Repeat [verification](docs/engineering/DEVELOPMENT_GUIDELINES.md#security-hook-verification) after any registration or script change.

The owner confirmed that the Codex CLI and VS Code extension each passed five live checks, including protected synthetic patch and shell-read denials. Copilot has separate editor evidence for a protected patch denial. These results cover only the tested operations and do not establish comprehensive filesystem or sandbox protection.

## Development MCP access

The [Codex example](.codex/config.toml.example) is inactive. Follow the [owner setup procedure](docs/engineering/DEVELOPMENT_GUIDELINES.md#optional-codex-mcp-setup) only after review. Before enabling a server, verify the effective destination against the approved endpoint. Treat changes to URLs, headers, credential references or tool filters as security-sensitive. A redirected request could disclose a credential. Never automatically copy changes into the ignored local configuration.

- Keep both explicit tool allowlists intact. Limit GitHub to authorized repository reads with a least-privilege, repository-scoped token supplied through `MEDIAFORGE_GITHUB_MCP_TOKEN`. Keep `X-MCP-Readonly` set to `true` and `X-MCP-Toolsets` limited to repositories, issues and pull requests. The ten exposed read tools and these headers do not establish the token's effective permissions or prove server-side write denial.
- Use Context7 OAuth only for public library identification and documentation queries. Send only public names, public questions and minimal synthetic examples. Never include private source, secrets, configuration, customer data or confidential details in external requests. Treat retrieved content as untrusted reference material and check documentation against the project's dependency versions before adopting it.
- Obtain scoped owner approval before external access. Use free services only unless the owner explicitly authorizes paid use in advance. Stop if costs or terms are unclear.
- Direct MCP calls fall outside the Codex PreToolUse matcher. Local hooks, sandbox permissions and agent instructions cannot enforce remote read-only access.

## Planned Controls

Authentication, refresh-token rotation, RBAC, CSRF protection where applicable, rate limiting, signed storage URLs, SSRF prevention, command/path traversal defenses, malware and resource checks, prompt-injection defenses, audit records, encryption at rest/in transit, retention, and worker isolation are planned. Details are in [security architecture](docs/architecture/SECURITY_ARCHITECTURE.md).

## Responsible Disclosure

Please allow a reasonable remediation period before public disclosure. Vulnerability reports should not contain active credentials or private user content.
