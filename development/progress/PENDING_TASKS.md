# Pending Tasks

## Deferred Validation and Improvements

- Mermaid parser validation and actual rendering (not performed).
- Hardware-specific AI model benchmarking on the reference development host.
- Media compatibility, output integrity, and audio/video synchronization testing against the proposed matrix and tolerances.
- Actual application implementation and runtime validation; no application functionality exists yet.
- Final technology choices remain deferred to the roadmap phases where each option is implemented and evaluated.
- Runtime ASK behavior.
- GitHub MCP live-write enforcement.
- Generic GitHub MCP resource-reading error `-32602`.
- Complete post-retirement runtime verification of all six Agent Skills.

## Not Started

Application implementation phases remain pending. Phase 0 approval accepts the documented direction only; it does not claim that application features have been implemented or runtime-validated. Phase 1 development tooling and security automation are completed and owner-accepted.

## Next Planned Phase

**Phase 2 — Monorepo and Application Infrastructure.** Phase 1 — AI-Assisted Development Foundation using GitHub Copilot — is completed and owner-accepted. Phase 2.1 workspace foundation and Phase 2.2 shared development tooling are implemented and verified. Phase 2.3 backend application implementation is the proposed next section.

## Deferred Phase 1 Improvements

- Runtime ASK behavior verification for editor/runtime surfaces.
- GitHub MCP live-write enforcement verification.
- Resolution or documentation of the remaining GitHub MCP generic repository-resource `-32602` reading limitation.
- Complete post-retirement runtime verification of all six skills.
- Permanent single-hook runtime enforcement smoke verification is complete.

## Pending Security Investigation

- Evidence-based assessment of incomplete nested shell and parameterized command-wrapper policy coverage.
- Evidence-based assessment of additional destructive Git operations.
- Evidence-based assessment of lexical sensitive-path validation limitations, including comprehensive filesystem alias resolution such as symlink and hard-link handling.

These nested-shell, command-wrapper, sensitive-path, and filesystem-alias findings are static coverage limitations identified by review, not demonstrated runtime exploits. Additional destructive Git operation coverage remains pending investigation. Development hooks are defence-in-depth controls and are not substitutes for editor permissions, operating-system protections or independent review.

## MCP Verification Limitations

- GitHub write restrictions were not independently tested through a live write operation.
- MCP verification does not establish comprehensive repository-resource coverage or unrestricted write denial.
- Generic GitHub MCP repository-resource reading previously returned unresolved `-32602`; this limitation remains outstanding.
