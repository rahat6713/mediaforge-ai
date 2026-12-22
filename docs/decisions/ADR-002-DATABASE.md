# ADR-002: PostgreSQL as Primary Database

- **Status:** Proposed

## Context

The system needs relational ownership, workflow state, transactional idempotency, audit data, JSONB configuration snapshots, and optional future retrieval. MongoDB is less suitable for strongly connected workflow/dependency records and cross-entity authorization queries.

## Decision

Use PostgreSQL with Prisma as the primary relational store. Keep media binary data in storage. Use JSONB only for validated structured snapshots and metadata. Consider pgvector only if RAG is implemented and retrieval measurements justify it.

## Alternatives Considered

- MongoDB: flexible documents but weaker fit for relational workflows and transaction-heavy ownership.
- PostgreSQL plus dedicated vector database: more operational complexity before RAG demand exists.
- SQLite: useful for embedded tests but limited for concurrency/background scale.

## Advantages

- Transactions, foreign keys, indexes, constraints, and mature tooling.
- Optional vector support through pgvector.
- Strong fit for workflow/DAG and audit relationships.

## Disadvantages

- JSONB misuse can weaken schema discipline.
- Prisma migrations require versioned evolution.
- pgvector indexes add operational tuning for RAG.

## Consequences

Start with conceptual entities and later create reviewed Prisma schemas/migrations. Apply ownership at query boundaries and consider RLS. Store object keys and derived metadata, not binary media.

## Conditions for Reconsideration

Reconsider only for demonstrated storage scale, retrieval performance, tenant isolation, or operational constraints that PostgreSQL cannot meet.
