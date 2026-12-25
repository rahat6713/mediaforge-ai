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

**Phase 2.11.4** — After the owner pushes the changes, [verify the updated job on GitHub](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-verification-on-github). Check runner provisioning, sandboxed Chromium on Ubuntu 24.04, E2E results, summary, timing, updated Jest coverage and absence of browser artifacts on success. On a genuine E2E failure, confirm job failure, availability of earlier coverage and [diagnostic delivery](../../docs/engineering/TESTING_STRATEGY.md#browser-ci) when files exist.

[Phase 2.10](COMPLETED_TASKS.md#completed-tasks--phase-2102) is complete. Its remaining follow-ups are non-blocking.

- Confirm the `pull_request` trigger on the next genuine pull request targeting `main`.
- Confirm `workflow_dispatch` from [GitHub run metadata](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-verification-on-github) when available. The second successful job has no confirmed event type.
- Consider branch protection after verifying reliable pull request checks and obtaining owner approval.
- Consider optional per-workspace regression thresholds once the [Jest baseline](../../docs/engineering/TESTING_STRATEGY.md#jest-coverage-baseline) is stable across comparable runs.

## Next planned product work

- Owner review of the [locally verified Phase 2.11 changes](COMPLETED_TASKS.md#completed-tasks--phase-211) remains pending.
- Measure the impact of Vite's 555.92 kB minified entry chunk warning before deciding on bundle changes.
- **2.12** — [Foundation Verification and Closure](../../docs/product/ROADMAP.md) is next, subject to separate approval. Obtain owner acceptance before **Phase 3 — Database Models and Authentication**.

Phase 2.4.5 browser and local playback checks are complete. Manual assistive-technology testing and the final contrast audit remain pending. Full WCAG conformance has not been established.

## Pending Security Investigation

- Evidence-based assessment of incomplete nested shell and parameterized command-wrapper policy coverage.
- Evidence-based assessment of additional destructive Git operations.
- Evidence-based assessment of lexical sensitive-path validation limitations, including comprehensive filesystem alias resolution such as symlink and hard-link handling.

These nested-shell, command-wrapper, sensitive-path, and filesystem-alias findings are static coverage limitations identified by review, not demonstrated runtime exploits. Additional destructive Git operation coverage remains pending investigation. Development hooks are defence-in-depth controls and are not substitutes for editor permissions, operating-system protections or independent review.
