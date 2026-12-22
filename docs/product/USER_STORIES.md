# User Stories and Acceptance Criteria

Acceptance criteria use **Given / When / Then** behavior and are implementation-independent.

## Authentication

- As a creator, I can register and log in securely. **Then** my sessions are revocable and passwords are never stored as plaintext.
- As a signed-in user, I can log out from all active sessions. **Then** existing refresh tokens are invalidated.
- As a project owner, I cannot access another user's asset. **Then** the API returns authorization-denied behavior without leaking existence.

## Dashboard

- As a user, I can view recent projects and active/failed jobs. **Then** state and timestamps are consistent with execution records.
- As an operator, I can view queue, worker, and storage status. **Then** unavailable/unknown metrics are labeled correctly.

## AI Studio

- As a creator, I can submit a natural-language request and multiple uploads. **Then** the system validates intent, capabilities, and file references.
- As a cost-conscious user, I can choose Free Only. **Then** no chargeable provider can execute.
- As a privacy-conscious user, I can enable local-only processing. **Then** no user content leaves the environment.
- As a reviewer, I can inspect and edit an execution plan. **Then** approval is required before execution.
- As a user, I receive progress and a final preview. **Then** I can cancel, retry, or download completed assets.

## Prompt Studio

- As a creator, I can optimize a prompt. **Then** I see original, optimized, constraints, defaults, rationale, and selected strategy.
- As a careful user, I can reject or edit optimization. **Then** the original intent remains available and accepted text is versioned.
- As a frequent user, I can use templates and variables. **Then** resolved prompts are auditable and provider-specific adaptation is explicit.

## Media Studios

- As a creator, I can merge, trim, convert, and compress video. **Then** output metadata and duration are validated.
- As a user, I can extract a compatible audio track or process a video's audio track. **Then** format compatibility and resource limits are checked. Standalone audio intelligence and voiceover are later capabilities.
- As an image user, I can resize/crop/compress/remove backgrounds. **Then** source pixels and generated assets remain separate.
- As an educator, I can build scenes and narration. **Then** the workflow produces deterministic intermediate assets and subtitles.
- As a user, I can edit SRT/VTT cues. **Then** timestamps remain valid and synchronized. This capability is introduced in Phase 13, not required for MVP.

## Workflow Studio

- As an MVP user, I can inspect a predefined workflow and edit permitted parameters. **Then** the server revalidates the plan and I can approve or reject it; the graph view is read-only.
- As a Phase 11 workflow author, I can define a dynamic DAG. **Then** missing dependencies, cycles, and invalid parameter schemas are rejected before execution.
- As an executor, I can cancel a running workflow. **Then** queued/running steps stop or finish safely and intermediate cleanup follows policy.
- As a reviewer, I can retry a failed step. **Then** the retry reuses the same idempotency scope and does not duplicate side effects.

## Plugin Manager

- As an administrator, I can inspect registered plugins and health. **Then** only trusted internal implementations are available.
- As a developer, I can add a plugin implementation. **Then** metadata and input/output schemas must validate before registration.

## Execution Inspector

- As a user, I can see why a strategy/provider was selected. **Then** confidence and constraints are shown without private chain-of-thought.
- As an operator, I can inspect cost estimates and actual usage. **Then** API, compute, storage, network, and token dimensions remain separate.

## Media Library

- As a creator, I can find and version assets. **Then** filters work within the authorized project scope.
- As a user, I can delete an asset. **Then** referenced workflow artifacts follow retention policy and soft deletion is used where appropriate.

## Administration

- As an administrator, I can manage feature configuration and provider availability. **Then** changes are audited and runtime credentials remain secret.
