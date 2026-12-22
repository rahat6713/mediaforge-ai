# AI Architecture

## Responsibilities

AI is an optional capability provider, not the default engine. Deterministic capability matching precedes AI routing. Plans are structured, schema-validated, and approved before execution.

## Provider Abstraction

Define interfaces for text, vision, speech, embedding, and specialized media generation only when a plugin requires them. Provider adapters expose supported capabilities, privacy classification, billing classification, model metadata, health, and bounded request/response schemas.

## Routing Flow

```mermaid
flowchart TD
  Req[Incoming request] --> Validate[Validate input / assets]
  Validate --> Manual{Structured manual operation?}
  Manual -->|Yes| Exact[Exact capability match]
  Exact --> Cap{Capability available?}
  Cap -->|Yes| Deterministic[Traditional deterministic plan]
  Cap -->|No| RejectOrClarify[Unsupported or clarify]
  Manual -->|No| Intent[Local intent + entity detection]
  Intent --> Amb{Confident and matching?}
  Amb -->|Yes| Resource[Resource / cost / privacy scoring]
  Amb -->|No| Clarify[Ask focused clarification]
  Resource --> Local{Local capability available?}
  Local -->|Yes| LocalExec[Local AI plan]
  Local -->|No| External{External permitted?}
  External -->|Yes| Consent[Explicit scoped consent before transmission]
  Consent --> Recheck{Consent valid and policy allows?}
  Recheck -->|Yes| ExternalExec[External AI plan]
  Recheck -->|No| Clarify
  External -->|No| Hybrid{Allowed hybrid available?}
  Hybrid -->|Yes| HybridExec[AI plan + deterministic execution]
  Hybrid -->|No| Alt[Alternative or unsupported response]
```

## Routing Levels

| Level | Mechanism | Typical use | AI inference |
|---|---|---|---|
| 1 | Exact plugin/capability matching and rules | Merge, trim, extract, convert | No |
| 2 | Local intent/entity and lightweight routing | Ambiguous caption or workflow interpretation | Optional local |
| 3 | External provider | Complex reasoning/creative/multimodal tasks | Optional with permission |
| 4 | Hybrid | Plan with AI, execute and render deterministically | Mixed |

## Decisions

Every routing result includes selected mode, strategy, confidence, matched capabilities, provider candidates, cost estimate, privacy restrictions, resource estimate, fallback policy, and clarifying questions. Structured decisions are persisted for inspection; private chain-of-thought is not.

## Thresholds and Fallbacks

Confidence thresholds are configurable and initially conservative. Ambiguous requests require clarification rather than assumption. Provider fallback requires matching cost/privacy policy and availability. A chargeable provider must never be used after Free Only or local-only selection.

External inference consent is distinct from execution approval and must precede every external planning, classification, or optimization call. The deterministic policy service records provider identity, purpose, exact data categories/scope, estimated cost or unknown status, permitted retries/fallback set, consent expiry, and the approved plan/policy version. Parameter, provider, data-scope, budget, or policy changes invalidate consent as applicable. Free Only independently rejects chargeable or unknown-price calls; local-only independently rejects all external transfer. Authorization, consent, and budget decisions are not delegated to model output.

Provider adapters use explicit connect/read timeouts, a bounded per-workflow retry budget with exponential backoff and jitter, and a circuit breaker for repeated availability failures. Retry only classified transient failures. Revalidate consent, privacy, cost, budget and fallback permission before every attempt. Fallback may only select an already permitted provider and may not silently change billing/data terms. For uncertain outcomes of non-idempotent provider requests, use the durable `OUTCOME_UNKNOWN` recovery path in [WORKFLOW_ENGINE.md](WORKFLOW_ENGINE.md), not automatic retries.

## Model Loading

Ollama and specialized AI services are optional. Model discovery reports availability, RAM/disk requirements, and supported hardware. Loading is on demand where practical, with concurrency and model lifetime controls. CPU-only is the compatibility baseline.

## Safety

- Treat prompts and retrieved documents as untrusted.
- Bind tool calls to typed schemas and capability names.
- Use allowlisted plugin operations.
- Validate AI output before media execution.
- Prevent indirect prompt instructions from overriding permissions.
- Record provider/model/version and policy decision for auditability.

## Request Lifecycle Diagram

See [SYSTEM_DESIGN.md](SYSTEM_DESIGN.md) for the natural-language request sequence and queue interaction. Prompts and optimization are detailed in [PROMPT_ENGINEERING.md](../ai/PROMPT_ENGINEERING.md).
