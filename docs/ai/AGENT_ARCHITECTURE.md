# Agent Architecture

## Principle

Agents are bounded specialist reasoning components, not autonomous services by default. An agent may be a graph service, typed Node/Python function, or optional local model call. Each has a budget, output schema, tool allowlist, and approval boundary.

These named responsibilities are a future design vocabulary, not a requirement for eight autonomous agents. MVP starts with deterministic typed services for authorization, cost/privacy enforcement, schema validation, capability matching, media validation, job retries/recovery, and workflow state transitions. Add a bounded AI agent only when evaluation shows a measurable benefit over the deterministic service; its outputs remain proposals validated and authorized by those services.

## Intent Agent

- **Responsibility:** detect requested operation and ambiguity.
- **Inputs:** prompt, media metadata, capability registry, execution mode.
- **Outputs:** intent/targets/confidence/clarifying questions.
- **Tools:** registry matching, media probing, local intent adapter.
- **Limits:** one classification pass plus configurable clarification; no media mutation.
- **Failure:** ask for clarification or fall back to deterministic exact matching.
- **Approval:** none for classification; external AI requires policy approval.

## Planning Agent

- **Responsibility:** create a DAG of available typed operations.
- **Inputs:** intent, assets, policies, resources, plugin metadata.
- **Outputs:** validated workflow plan and rationale.
- **Tools:** capability discovery, DAG validator, cost/resource estimator.
- **Limits:** max graph size/depth, no cycles, no unknown plugins.
- **Failure:** unsupported/partial plan or human clarification.
- **Approval:** human review for AI Studio execution and policy changes.

## Prompt Optimization Agent

- **Responsibility:** refine prompts while preserving constraints.
- **Inputs:** original prompt, templates, bounded context, provider capabilities.
- **Outputs:** optimized prompt, constraints, defaults, rationale, diff.
- **Tools:** prompt templates, tokenizer/estimator, JSON schema validation.
- **Limits:** context/output budgets and one or two bounded passes.
- **Failure:** return original prompt and skip reason.
- **Approval:** user edit/acceptance required.

## Script Generation Agent

- **Responsibility:** generate structured scenes or narration from approved creative goals.
- **Inputs:** prompt, brand constraints, duration, asset metadata.
- **Outputs:** scene/script JSON with citations or provenance where source retrieval applies.
- **Tools:** script schema, template, local/external text provider.
- **Limits:** scene and token caps; no unsupported facts.
- **Failure:** preserve draft or require facts/clarification.
- **Approval:** human script/scene review before rendering if enabled.

## Creative Agent

- **Responsibility:** choose creative treatments or generate optional image/video prompts.
- **Inputs:** approved script, style, aspect ratio, asset library, policy.
- **Outputs:** creative plan and optional provider requests.
- **Tools:** asset selection, prompt adapter, image/video provider.
- **Limits:** bounded candidate count; no arbitrary provider tool.
- **Failure:** deterministic fallback or manual selection.
- **Approval:** preview/cost/provider approval before generation.

## Asset Selection Agent

- **Responsibility:** select uploaded or reusable assets fitting schema and rights metadata.
- **Inputs:** asset metadata, content tags, project scope, workflow needs.
- **Outputs:** ranked candidate IDs and selection rationale.
- **Tools:** database search and optional local embedding search.
- **Limits:** project/workspace isolation and candidate quota.
- **Failure:** request upload or return no-match result.
- **Approval:** user selection for sensitive or ambiguous assets.

## Quality Validation Agent

- **Responsibility:** validate output schema, media metadata, continuity, and policy constraints.
- **Inputs:** artifacts, workflow plan, expected outputs, source facts.
- **Outputs:** pass/fail findings and remediation recommendation.
- **Tools:** FFprobe, image/media validators, text schema evaluators.
- **Limits:** no editing or provider call beyond approved validation tools.
- **Failure:** mark validation failure and trigger recovery.
- **Approval:** human review for disputed quality judgments.

## Recovery Agent

- **Responsibility:** diagnose retryable failures and propose bounded recovery.
- **Inputs:** sanitized logs, step state, retry policy, alternative capabilities.
- **Outputs:** retry/reroute/clarify/cancel recommendation.
- **Tools:** status APIs, provider health, plugin registry.
- **Limits:** no secret access, no provider switch outside policy, max recovery attempts.
- **Failure:** stop and report manual intervention.
- **Approval:** explicit for paid provider or destructive rerun.

## Budgets

Defaults are configurable: maximum agent iterations 3–5, agent/tool calls per workflow, token budget, wall-clock budget, and provider retry count. Each agent loop has a termination condition: plan valid, clarification needed, budget exhausted, approval required, or no safe alternative. LangGraph may be used only if state-machine complexity justifies it; simple typed orchestration is preferred initially.
