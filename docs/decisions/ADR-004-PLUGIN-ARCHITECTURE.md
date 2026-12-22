# ADR-004: Trusted Plugin Architecture

- **Status:** Proposed

## Context

MediaForge needs extensibility across deterministic media, specialized AI, image/video generation, and workflow capabilities. Hardcoding every integration creates tight coupling and duplicate provider logic. Dynamically downloaded code creates unacceptable security and supply-chain risk for a local-first MVP.

## Decision

Use trusted, explicitly registered internal plugins with typed metadata, input/output schemas, health, resource, cost, permission, retry, and timeout fields. Plugins execute only through controlled interfaces and allowlisted operations.

## Alternatives Considered

- Hardcoded operation branches: simpler initially but poor extensibility and provider/vendor coupling.
- Dynamic plugin marketplace: flexible but requires signing, sandboxing, supply-chain, and lifecycle complexity.
- MCP as plugin replacement: MCP is an integration protocol, not an internal implementation boundary.

## Advantages

- Capability discovery and validated workflow planning.
- Separation of media/provider implementations.
- Clear health/resource/permission metadata.
- Safer than arbitrary code or shell execution.

## Disadvantages

- SDK and registry require explicit contracts and maintenance.
- Internal plugin registration is less flexible than a package ecosystem.
- Metadata can become stale unless health/configuration checks exist.

## Consequences

Implement a registry and typed plugin SDK in later phases. Do not allow AI-generated shell commands or dynamic downloaded code.

## Conditions for Reconsideration

Reconsider a signed plugin ecosystem after MVP security, signing, sandboxing, supply-chain, and operational requirements are demonstrated.
