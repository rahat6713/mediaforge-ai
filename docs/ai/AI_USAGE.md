# Runtime AI Usage and Hooks

## AI Usage Records

AI usage records separate external API charges, token data, local compute consumption, storage, network, retries, and policy decisions. Provider/model/version and execution/step references aid traceability. Cost is estimated and measured independently; provider billing data is source-dependent.

No private model chain-of-thought is recorded or displayed. Execution Inspector shows concise structured decisions and tool/provider reasons.

## Runtime Hook Architecture

The following lifecycle hooks belong to the application runtime, separate from Git hooks and Copilot development automation:

- `beforePrompt`
- `afterIntentDetection`
- `beforeOptimization`
- `afterOptimization`
- `beforePlanning`
- `afterPlanning`
- `beforeAICall`
- `afterAICall`
- `beforeExecution`
- `afterExecution`
- `onValidationFailure`
- `onFailure`
- `onRetry`
- `onCancellation`
- `onCompletion`
- `onCleanup`

## Hook Order

A normal request follows: `beforePrompt` → input/intent detection → `afterIntentDetection` → optional `beforeOptimization`/`afterOptimization` → `beforePlanning`/`afterPlanning` → plan presentation → separate execution approval → `beforeExecution` → optional `beforeAICall`/`afterAICall` → execution/result → `afterExecution` → completion or failure → `onCleanup`. For an external planning, classification, or optimization call, the policy/consent gate occurs before transmission (and before the relevant AI-call hook executes), not at later plan approval.

## External Inference Consent

External inference consent is distinct from approval to queue or execute a plan. Before transmitting any user information—including prompt text, uploaded media, or derived metadata—to an external provider, show and record provider identity, purpose, exact data scope, estimated cost or explicit uncertainty, permitted retries/fallback providers, consent scope and expiry. Revalidate consent, authorization, privacy, Free Only, budget and scope immediately before each call and retry. A provider/model, data-scope, relevant parameter, budget, or policy change invalidates consent as applicable. Free Only rejects chargeable or unknown-price calls; local-only rejects every external transfer even if the provider is free. These decisions are deterministic policy checks, never model-generated authorization.

Retry and cancellation add `onRetry` or `onCancellation`. Validation failure adds `onValidationFailure` before recovery/failure handling.

## Hook Semantics

Blocking hooks may validate or modify approved artifacts before continuing. They cannot execute arbitrary code or bypass authorization. Non-blocking hooks emit audit, telemetry, or notification events and must not alter the execution decision unless explicitly configured as blocking.

Hook errors propagate according to severity: validation/authorization failures stop execution; telemetry failures should not corrupt the core workflow. Hooks have timeout limits and permissions. Every hook invocation is versioned and logged with redaction.

## Safe Extension Boundary

MVP hooks are internal/trusted extensions. Dynamically downloaded hook code and unrestricted shell access are out of scope. Hook permissions must declare provider, asset, network, and audit scopes.

## Observability

Hooks emit structured event names, workflow/step IDs, duration, outcome, and redacted error categories. OpenTelemetry spans may trace hook boundaries. Hooks must not log private prompts or credentials.

## Distinction from Development Hooks

Git hooks and VS Code/Copilot configuration are development workflows and remain separate from application runtime AI. Phase 1 implemented repository instructions, Agent Skills, a read-only reviewer agent, a preToolUse development security guard, and MCP configuration; these controls do not execute AI provider calls inside the product or MCP runtime. Development hooks are defence-in-depth and do not replace editor permissions or operating-system protections.
