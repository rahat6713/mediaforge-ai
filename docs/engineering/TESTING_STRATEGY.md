# Testing Strategy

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
