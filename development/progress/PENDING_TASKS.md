# Pending Tasks

## Deferred Validation and Improvements

- Mermaid parser validation and actual rendering (not performed).
- Hardware-specific AI model benchmarking on the reference development host.
- Media compatibility, output integrity, and audio/video synchronization testing against the proposed matrix and tolerances.
- Application database roles, Redis ACLs, data models, user authentication, real uploads, media processing, durable business jobs, AI generation, payments and production deployment remain unimplemented. API access is limited to connectivity checks.
- Final technology choices remain deferred to the roadmap phases where each option is implemented and evaluated.
- Runtime ASK behavior verification for editor/runtime surfaces.
- Complete post-retirement runtime verification of all six Agent Skills, including implicit selection where supported.

## Not Started

Phase 2.12 and later product milestones have not started. Phase 0 approval accepts the documented direction only. Phase 1 development tooling and security automation are completed and owner-accepted.

## Development tooling compatibility

- **C5 security hardening** — Resolve the discrepancy between the read-only sandbox reported in isolation and the live reviewer's reported `workspace-write` mode with restricted networking. Verify filesystem write prevention independently. The [live smoke check](COMPLETED_TASKS.md#development-tooling--c5-codex-reviewer) confirmed compliance with read-only instructions. Enforcement remains unverified.
- Preserve Copilot metadata despite the bundled strict skill validator rejecting its extra keys. Live hook timeout, crash and exit-code behavior remain unverified. Repeat [trust and enforcement checks](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-activation-and-smoke-check) after registration or executable changes.
- [MCP limitations](COMPLETED_TASKS.md#development-tooling--c4-mcp-compatibility) include unverified GitHub credential permissions and write denial, incomplete code search and variable Context7 documentation coverage. These do not block C4 closure.

## CI follow-up

[CI #7](COMPLETED_TASKS.md#phase-2118--hosted-verification-and-closure) completed Phase 2.11 technical verification. These follow-ups are non-blocking.

- The owner controls the pending [PR #1](https://github.com/rahat6713/mediaforge-ai/pull/1) merge and subsequent `main` synchronization. Verify the post-merge `push` run when available.
- [CI #2](COMPLETED_TASKS.md#completed-tasks--phase-2102) verified manual dispatch for the earlier workflow. Confirm `workflow_dispatch` for the two-job workflow on a future [manual run](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-verification-on-github).
- Verify [Windows failure artifact delivery](../../docs/engineering/TESTING_STRATEGY.md#browser-ci) on a genuine browser failure. Monitor the additional Windows runner time and resource consumption.
- Consider branch protection after verifying reliable pull request checks and obtaining owner approval.
- Consider optional per-workspace regression thresholds once the [Jest baseline](../../docs/engineering/TESTING_STRATEGY.md#jest-coverage-baseline) is stable across comparable runs.

## Next planned product work

- **Phase 2.12 — [Engineering Foundation Verification and Closure](../../docs/product/ROADMAP.md#planned)** is next and has not started. It requires separate approval. Investigate Vite's 555.92 kB minified entry chunk warning during this phase.
- **Phase 3 — Database, Prisma and Authentication** is planned and has not started. Obtain owner acceptance of Phase 2.12 first.

Phase 2.4.5 browser and local playback checks are complete. Manual assistive-technology testing and the final contrast audit remain pending. Full WCAG conformance has not been established.

## Pending Security Investigation

- Evidence-based assessment of incomplete nested shell and parameterized command-wrapper policy coverage.
- Evidence-based assessment of additional destructive Git operations.
- Evidence-based assessment of lexical sensitive-path validation limitations, including comprehensive filesystem alias resolution such as symlink and hard-link handling.

These nested-shell, command-wrapper, sensitive-path, and filesystem-alias findings are static coverage limitations identified by review, not demonstrated runtime exploits. Additional destructive Git operation coverage remains pending investigation. Development hooks are defence-in-depth controls and are not substitutes for editor permissions, operating-system protections or independent review.
