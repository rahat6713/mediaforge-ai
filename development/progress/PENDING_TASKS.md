# Pending Tasks

## Deferred Validation and Improvements

- Mermaid parser validation and actual rendering (not performed).
- Hardware-specific AI model benchmarking on the reference development host.
- Media compatibility, output integrity, and audio/video synchronization testing against the proposed matrix and tolerances.
- Database, authentication, real uploads, media processing, queues, AI generation, payments, and production deployment remain unimplemented; the Phase 2.3 API foundation and Phase 2.4 dashboard frontend are implemented.
- Final technology choices remain deferred to the roadmap phases where each option is implemented and evaluated.
- Runtime ASK behavior verification for editor/runtime surfaces.
- Complete post-retirement runtime verification of all six Agent Skills, including implicit selection where supported.

## Not Started

Beyond the verified Phase 2.4.5 dashboard refinement, remaining application features are pending. Phase 0 approval accepts the documented direction only; it does not claim that all planned application functionality has been implemented. Phase 1 development tooling and security automation are completed and owner-accepted.

## Development tooling compatibility

- **C5 security hardening** — Resolve the discrepancy between the read-only sandbox reported in isolation and the live reviewer's reported `workspace-write` mode with restricted networking. Verify filesystem write prevention independently. The [live smoke check](COMPLETED_TASKS.md#development-tooling--c5-codex-reviewer) confirmed compliance with read-only instructions. Enforcement remains unverified.
- Preserve Copilot metadata despite the bundled strict skill validator rejecting its extra keys. Live hook timeout, crash and exit-code behavior remain unverified. Repeat [trust and enforcement checks](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-activation-and-smoke-check) after registration or executable changes.
- [MCP limitations](COMPLETED_TASKS.md#development-tooling--c4-mcp-compatibility) include unverified GitHub credential permissions and write denial, incomplete code search and variable Context7 documentation coverage. These do not block C4 closure.

## Next planned product work

**Phase 2.5 — Shared Contracts and Configuration** is the next active product-development milestone. Work has not started and requires owner approval. All remaining steps in the [Phase 2 roadmap](../../docs/product/ROADMAP.md) are planned.

- **2.6–2.8** — Local Infrastructure, Infrastructure Readiness and Background Worker Foundation.
- **2.9–2.11** — Automated Testing Foundation, Continuous Integration Foundation and Frontend-Backend Integration and E2E Verification.
- **2.12** — Foundation Verification and owner acceptance before **Phase 3 — Database Models and Authentication**.

Phase 2.4.5 browser and local playback checks are complete. Manual assistive-technology testing and the final contrast audit remain pending. Full WCAG conformance has not been established.

## Pending Security Investigation

- Evidence-based assessment of incomplete nested shell and parameterized command-wrapper policy coverage.
- Evidence-based assessment of additional destructive Git operations.
- Evidence-based assessment of lexical sensitive-path validation limitations, including comprehensive filesystem alias resolution such as symlink and hard-link handling.

These nested-shell, command-wrapper, sensitive-path, and filesystem-alias findings are static coverage limitations identified by review, not demonstrated runtime exploits. Additional destructive Git operation coverage remains pending investigation. Development hooks are defence-in-depth controls and are not substitutes for editor permissions, operating-system protections or independent review.
