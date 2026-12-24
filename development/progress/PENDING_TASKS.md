# Pending Tasks

## Deferred Validation and Improvements

- Mermaid parser validation and actual rendering (not performed).
- Hardware-specific AI model benchmarking on the reference development host.
- Media compatibility, output integrity, and audio/video synchronization testing against the proposed matrix and tolerances.
- Database, authentication, real uploads, media processing, queues, AI generation, payments, and production deployment remain unimplemented; the Phase 2.3 API foundation and Phase 2.4 dashboard frontend are implemented.
- Final technology choices remain deferred to the roadmap phases where each option is implemented and evaluated.
- Runtime ASK behavior.
- GitHub MCP live-write enforcement.
- Generic GitHub MCP resource-reading error `-32602`.
- Complete post-retirement runtime verification of all six Agent Skills.

## Not Started

Beyond the verified Phase 2.4.5 dashboard refinement, remaining application features are pending. Phase 0 approval accepts the documented direction only; it does not claim that all planned application functionality has been implemented. Phase 1 development tooling and security automation are completed and owner-accepted.

## Development tooling compatibility

- C2 skill visibility is owner-confirmed in VS Code. Full invocation and implicit selection checks remain pending. Preserve Copilot metadata despite the bundled strict validator rejecting its extra keys.
- C3 awaits final owner acceptance of the [automated and owner-reported live results](COMPLETED_TASKS.md#development-tooling--c3-implementation). Live timeout, crash and exit-code enforcement remain unverified. Repeat [trust and enforcement checks](../../docs/engineering/DEVELOPMENT_GUIDELINES.md#owner-activation-and-smoke-check) after registration or executable changes.
- C4 — GitHub MCP and Context7 MCP compatibility, pending authorization.
- C5 — Custom reviewer compatibility and final migration verification, pending authorization.

## Next planned product work

After the required compatibility work and owner approval, **Phase 2.5 — Shared Contracts and Configuration** is next. All remaining steps in the [Phase 2 roadmap](../../docs/product/ROADMAP.md) are planned.

- **2.6–2.8** — Local Infrastructure, Infrastructure Readiness and Background Worker Foundation.
- **2.9–2.11** — Automated Testing Foundation, Continuous Integration Foundation and Frontend-Backend Integration and E2E Verification.
- **2.12** — Foundation Verification and owner acceptance before **Phase 3 — Database Models and Authentication**.

Phase 2.4.5 browser and local playback checks are complete. Manual assistive-technology testing and the final contrast audit remain pending. Full WCAG conformance has not been established.

## Deferred Phase 1 Improvements

- Runtime ASK behavior verification for editor/runtime surfaces.
- GitHub MCP live-write enforcement verification.
- Resolution or documentation of the remaining GitHub MCP generic repository-resource `-32602` reading limitation.
- Complete post-retirement runtime verification of all six skills.
- The Copilot single-hook protected-patch smoke check is complete.

## Pending Security Investigation

- Evidence-based assessment of incomplete nested shell and parameterized command-wrapper policy coverage.
- Evidence-based assessment of additional destructive Git operations.
- Evidence-based assessment of lexical sensitive-path validation limitations, including comprehensive filesystem alias resolution such as symlink and hard-link handling.

These nested-shell, command-wrapper, sensitive-path, and filesystem-alias findings are static coverage limitations identified by review, not demonstrated runtime exploits. Additional destructive Git operation coverage remains pending investigation. Development hooks are defence-in-depth controls and are not substitutes for editor permissions, operating-system protections or independent review.

## MCP Verification Limitations

- GitHub write restrictions were not independently tested through a live write operation.
- MCP verification does not establish comprehensive repository-resource coverage or unrestricted write denial.
- Generic GitHub MCP repository-resource reading previously returned unresolved `-32602`; this limitation remains outstanding.
