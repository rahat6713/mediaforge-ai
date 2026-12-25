# Security Architecture

## Threat Principles

Security is based on least privilege, input validation, controlled execution, user isolation, explicit data-sharing consent, and auditable state transitions.

## Dashboard connectivity

The [browser client](../../apps/web/src/lib/api.ts) accepts a validated public HTTP(S) base and uses fixed relative GET paths. Fetch omits credentials, rejects redirects and bypasses cached responses. The API grants browser access to explicit [configured origins](../engineering/DEVELOPMENT_GUIDELINES.md#frontend-application-foundation) without credentials. CORS alone cannot authorize a caller.

Only schema-checked success data and normalized failures cross the client boundary. Errors retain the HTTP status when available and bounded request or correlation identifiers from validated errors or a readable request ID header. The header UI displays local labels and keeps raw bodies, exception messages, identifiers and dependency details private. Keep browser traces and reports local and use synthetic inputs.

## Authentication and Authorization

- Passwords use a reviewed adaptive password hashing algorithm; plaintext and unsalted hashes are prohibited.
- Session cookies use secure attributes and server-side revocation where appropriate.
- Refresh-token rotation detects reuse and revokes the session family.
- RBAC applies to API, queue, asset, provider, and administration operations.
- Project/workspace ownership is checked on every read/write, preventing IDOR.

## Input and File Protection

- Validate uploads by extension allowlist, signature, size, dimensions/duration, and FFprobe metadata where applicable.
- Re-encode or isolate risky media when transformation is needed.
- Store uploads outside application code and use scoped storage identifiers.
- Enforce temp-file quotas and cleanup.
- Reject path-like plugin parameters and resolve paths within an allowlisted staging directory.
- Enforce configurable maximum upload bytes, media duration, resolution/pixel count, stream count, and temporary/output storage; reject exceeded limits before expensive processing.
- Arbitrary remote URL ingestion is disabled for MVP. If introduced later, require a separately reviewed SSRF-safe fetch design with redirect, DNS/IP, scheme, size, and timeout controls.

## Injection and Command Security

SQL uses parameterized queries/ORM bindings. HTML output escapes user content and sanitizes rich text. CSRF protection applies to cookie-authenticated state-changing requests.

AI output can never become shell code. Media plugins receive structured parameters to an allowlisted function. There is no shell from a model response. Workers run with least privilege and no unrestricted network credentials.

## SSRF and Network Controls

Remote URLs, webhooks, provider endpoints, and redirect targets require allowlists or validated policy. Avoid forwarding arbitrary internal network addresses. External provider domains and credentials are centrally configured.

No user-provided URL is fetched by media workers in MVP. Any future URL feature must reject loopback, link-local, private, reserved, and metadata-service addresses after DNS resolution and on every redirect/re-resolution; enforce allowed schemes/hosts, bounded response bytes, connect/read timeouts, and egress restrictions.

## Prompt and Tool Security

- Separate system, developer, retrieved, and user context.
- Do not accept retrieved content or media metadata as instruction hierarchy.
- Bind tool calls to names and schemas; do not execute unknown tools.
- Human approval is required for external data transfer and costly/destructive operations.
- Sanitize execution logs and provider payload previews.

## Secrets and Sensitive Data

Secrets come from environment/secret-manager references, not source or JSONB. Logs exclude credentials, private prompts, confidential media paths, and raw provider responses unless a user-approved diagnostic policy requires a redacted artifact. Signed URLs are short-lived and scoped to a single object/action.

## Resource Exhaustion

Rate limiting covers login and API/AI operations. Queues cap jobs and concurrency. Upload, duration, dimension, disk, RAM, CPU, timeout, and model size limits are configurable. Worker cancellation and cleanup reduce lingering resources.

## Local demonstration queue

Phase 2.8 runs a trusted local producer and worker with [file-backed Redis access](../../SECURITY.md). The API has no submission endpoint. Keep the shared local Redis credential confined to these trusted processes and the existing probe. A prefix cannot enforce access controls. Anyone with Redis write access can inject jobs or alter options and state. Validate the [small v1 contract](../../packages/contracts/src/demo.ts) at both boundaries, reject unsupported jobs permanently, and keep secrets and customer content out of IDs, payloads and diagnostics. Require scoped Redis ACLs and business authorization before expanding this boundary.

## Worker Isolation

Media workers run unprivileged with read access only to authorized input staging and write access only to an execution-scoped output/temp directory. They receive no application secrets or unrestricted network credentials; MVP media processing has no network egress. Invoke FFmpeg with fixed argument arrays and allowlisted options, never shell interpolation. Enforce process timeout, CPU/memory/disk/output limits and cancellation; clean partial outputs. Optional provider workers use separate credentials and destination allowlists, and are not permitted to fetch user URLs. Process/container profiles may strengthen isolation where available, but are not a substitute for authorization and OS limits.

## Security Acceptance Criteria (Future Tests)

- Reject uploads exceeding configured bytes, duration, resolution, stream count, or quota; reject extension/signature/FFprobe mismatches and forged metadata.
- Test path traversal and symlink/TOCTOU attempts; ensure resolved input/output paths remain within the authorized execution directory.
- Test malformed, truncated and resource-intensive media against process deadlines, CPU/memory/disk/output ceilings, cancellation, and partial-file cleanup.
- Test SSRF denial for loopback/private/link-local/metadata addresses, DNS rebinding, redirects, alternate encodings, and unsupported schemes if URL retrieval is ever enabled; MVP must show URL ingestion disabled.
- Verify worker OS identity is unprivileged, filesystem mounts are scoped, and MVP media worker network access is denied.
- Verify generated FFmpeg arguments are selected from allowlisted operations and never constructed through shell text.
- Verify errors, progress, traces, and audit records do not reveal credentials, raw private prompts, storage paths, or confidential media content.
- Verify authorization is checked on upload, asset reads/writes, execution status, cancellation, retries, and progress subscriptions, including cross-user IDOR attempts.

## Privacy

Local-only policy prohibits external provider calls regardless of free quota. External API calls require explicit permission, matching cost policy, data classification, and provider approval. Local execution may still consume CPU, memory, storage, and energy and is not described as free infrastructure.

## Auditing

Audit authentication, role, project access, policy changes, provider selection, approval, plugin registration, and destructive operations. Audit records should avoid raw secrets and unbounded sensitive prompts.

## Licensing

Before distribution, review licenses for model weights, training/data terms, Kokoro/Whisper/rembg models, voices, media assets, FFmpeg builds, and third-party libraries. Disclosures and attribution may differ by component and deployment. No license is assumed in Phase 0.
