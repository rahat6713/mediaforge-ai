# ADR-005: Local-First Execution

- **Status:** Proposed

## Context

The platform must be usable without paid subscriptions or mandatory API credits. The reference host is CPU-only, has 16 GB RAM, and may have limited disk. External providers offer convenient advanced capabilities but create cost and privacy concerns.

## Decision

Make deterministic and local execution the default. Treat external providers as optional adapters under explicit user approval and matching cost/privacy policy. Keep heavy generative workloads optional and resource-aware. Do not claim local execution has zero infrastructure cost.

## Alternatives Considered

- Hosted-only architecture: conflicts with subscription-free/local privacy goals.
- Local-only generative AI: limits advanced capabilities and is unrealistic for some CPU workloads.
- Silent hybrid fallback: conflicts with explicit data and cost policy.

## Advantages

- Offline and privacy-preserving core operations.
- Demonstrable MVP without API credits.
- Explicit external provider trade-offs.
- CPU-only compatibility and graceful degradation.

## Disadvantages

- Local model quality/latency may be lower.
- Model weights and storage add disk/RAM requirements.
- Running multiple services increases setup and operational complexity.

## Consequences

Implement provider/resource discovery, model profiles, concurrency limits, local-only/privacy controls, and clear unavailable-model/quota states.

## Conditions for Reconsideration

Reconsider local-only defaults only if a future deployment requirement demonstrates that centralized hosted inference is more operationally appropriate, while preserving explicit user policy choices.
