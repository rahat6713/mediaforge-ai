# ADR-003: Cost- and Resource-Aware Intelligent Routing

- **Status:** Proposed

## Context

Not every request needs AI. Hosted inference can be costly or disallowed, local inference is resource-constrained, and ambiguous requests require clarification. Traditional and AI execution must remain independent from cost/privacy policy.

## Decision

Use four routing levels: deterministic matching, local AI, external AI, and hybrid workflows. Smart mode scores capability, confidence, hardware, latency, cost, and privacy. Traditional mode never invokes inference. AI mode invokes suitable capabilities under policy. Free Only and local-only remain separate hard constraints.

## Alternatives Considered

- Always call an LLM: unnecessary cost, latency, privacy risk, and poor deterministic parity.
- Hardcoded intent only: insufficient for ambiguity and creative requests.
- Hosted-only routing: conflicts with local-first objective.
- Fully autonomous agent loop: riskier and harder to bound without measured need.

## Advantages

- Lower AI usage and improved offline reliability.
- Inspectable decisions and explicit fallback.
- Separates execution, cost, and privacy concerns.
- Supports CPU-only operation and future providers.

## Disadvantages

- Routing logic and policy combinations are complex.
- Confidence thresholds need calibration and evaluation.
- Local inference availability varies by host.

## Consequences

Implement provider-independent capability metadata, policy enforcement, structured route decisions, and human clarification/approval. No numerical routing claims are made until measured.

## Conditions for Reconsideration

Reconsider thresholds or external routing when evaluation datasets show excessive clarification, false rejection, or unsupported tool selection.
