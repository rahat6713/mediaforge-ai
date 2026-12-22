# ADR-001: Modular Monorepo

- **Status:** Proposed

## Context

MediaForge AI spans web, API, worker, AI, database, documentation, and future provider integrations. Separate repositories would increase synchronization and release overhead. Premature microservices would increase operational cost on a local CPU-only machine.

## Decision

Use one pnpm/Turborepo monorepo with independently executable Node API, worker, Python AI, and web applications. Package boundaries and contracts should permit future extraction.

## Alternatives Considered

- Multiple repositories: stronger ownership isolation but premature coordination cost.
- Single deployable server with in-process workers: simpler initially but weakens resource isolation.
- Microservices immediately: poor fit for a 16 GB local development environment and small team.

## Advantages

- Shared contracts and coordinated refactors.
- Lower local setup and release complexity.
- Clear module boundaries and independent runtime scaling.
- Efficient portfolio review.

## Disadvantages

- Shared repository and build coupling.
- Strong discipline needed to avoid package architecture erosion.
- Worker processes still require explicit operational boundaries.

## Consequences

Initialize workspace infrastructure in a later phase. Define package ownership and build/test boundaries. Extract services only through ADR reevaluation.

## Conditions for Reconsideration

Reconsider when measured build scale, team ownership, deployment independence, latency/isolation, or worker resource requirements justify repository/service splitting.
