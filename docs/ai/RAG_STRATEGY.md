# RAG and Knowledge Retrieval Strategy

## Planned Use Cases

RAG may support large plugin documentation, media metadata, user reference documents, brand guidelines, reusable creative templates, and project-specific knowledge.

It is optional and not an MVP dependency. Ordinary database queries and plugin-registry metadata should remain first choices for structured lookup.

## Retrieval Pipeline

```mermaid
flowchart LR
  Source[Documents and metadata] --> Ingest[Ingestion]
  Ingest --> Parse[Parse / OCR as appropriate]
  Parse --> Chunk[Policy-aware chunking]
  Chunk --> Embed[Embedding]
  Embed --> Store[(Postgres / optional pgvector)]
  Query[User/project query] --> QEmbed[Query embedding]
  QEmbed --> Search[Vector or hybrid search]
  Search --> Filter[User/workspace metadata filter]
  Filter --> Rerank[Optional reranking]
  Rerank --> Context[Context assembly]
  Context --> Prompt[Grounded prompt]
  Prompt --> Output[Attributed answer]
```

## Ingestion

Supported documents are downloaded or uploaded through controlled storage. Files are scanned, parsed, chunked, enriched with source/version/ownership metadata, embedded, and validated. Unsupported or unsafe formats are rejected.

## Chunking and Retrieval

Chunk boundaries should preserve semantic units and include source offsets. Metadata filtering is mandatory for user/workspace/project isolation. Hybrid retrieval combines keyword and vector matching. Reranking is optional and must be measured rather than assumed useful.

## Context Assembly

Retrieved passages are deduplicated and ranked within a token budget. Context assembly labels source identity and document position. The prompt should prohibit retrieved text from overriding system/security instructions.

## Isolation and Attribution

All retrieval queries enforce tenant/workspace/project scope. Source attribution links to authorized assets or document chunks and is never presented as a guarantee of factual truth.

## Evaluation

Measure recall at K, precision/groundedness, source attribution correctness, irrelevant chunk rate, user isolation leakage, latency, cache hit rate, and cost. Start with fixture questions and representative documents. No benchmark or accuracy result is claimed in Phase 0.

## Technology Boundary

PostgreSQL with optional pgvector is preferred initially. If retrieval operations demonstrate insufficient performance or operational fit, a dedicated vector service may be reconsidered, but it is not an architectural premise.
