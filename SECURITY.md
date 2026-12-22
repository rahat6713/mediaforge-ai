# Security Policy

## Supported Status

MediaForge AI is in planning. No runtime application or deployed release is currently supported. Security requirements below are architectural constraints for implementation.

## Reporting a Vulnerability

Until a private reporting channel is established, do not publish exploitable details in public issues. Create a minimal, non-sensitive report and contact the repository maintainer through a private channel once one is published. Include affected component, reproduction prerequisites, impact, and suggested remediation. Avoid uploading confidential media or credentials.

## Security Principles

- Authentication and authorization are required for every protected resource.
- Every cross-user resource lookup must enforce ownership or workspace authorization.
- Uploaded files are validated by signature and metadata, not only extension.
- Media processing is executed through allowlisted parameters and controlled workers.
- AI output is treated as untrusted data and never interpreted as shell commands.
- Secrets are supplied by environment or secret managers and never logged or committed.
- External provider calls require a matching cost and privacy policy plus explicit user permission.
- Raw prompts, credentials, and confidential media must not appear in logs.

## Planned Controls

Authentication, refresh-token rotation, RBAC, CSRF protection where applicable, rate limiting, signed storage URLs, SSRF prevention, command/path traversal defenses, malware and resource checks, prompt-injection defenses, audit records, encryption at rest/in transit, retention, and worker isolation are planned. Details are in [security architecture](docs/architecture/SECURITY_ARCHITECTURE.md).

## Responsible Disclosure

Please allow a reasonable remediation period before public disclosure. Vulnerability reports should not contain active credentials or private user content.
