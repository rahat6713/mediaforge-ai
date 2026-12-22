# Reusable Prompt: Phase 0 — Product Planning and System Architecture

## Objective

Act as a senior software architect and implement only product planning, technical documentation, architecture design, engineering decisions, and roadmap preparation for MediaForge AI. Do not implement application functionality.

## Constraints

- Inspect the repository before editing.
- Preserve `.nvmrc` and existing files unless a conflict is reported.
- Create only the Phase 0 Markdown documentation structure.
- Do not create source code, package files, dependencies, Prisma schemas/migrations, Docker files, environment files, provider configuration, models, services, active GitHub Copilot automation, or CI workflows.
- Do not commit or push.

## Required Documents

Create README.md and SECURITY.md; product, architecture, AI, engineering, and decision documents under `docs/`; and progress/prompt documents under `development/` as specified in the complete Phase 0 request.

## Architecture Inputs

Use a modular monorepo, Node/Express API, independent workers, Python/FastAPI AI, PostgreSQL/Prisma, Redis/BullMQ, abstracted storage, FFmpeg/FFprobe/Sharp, optional Ollama/provider integrations, and a CPU-only 16 GB reference host. PostgreSQL/pgvector, MCP, RAG, LangGraph, Kubernetes, and other heavy integrations remain optional and justified.

## Required Coverage

- MVP/subsequent/advanced feature classification.
- Traditional, AI, and Smart execution modes.
- Independent cost and local-only privacy policies.
- Four-level routing and a 20+ prompt decision matrix.
- Prompt optimization examples and skip cases.
- Agent boundaries and budgets.
- Trusted plugin lifecycle.
- Runtime hooks separate from Git/Copilot hooks.
- Future MCP boundaries.
- Optional RAG strategy.
- DAG workflow states, retries, cancellation, and at-least-once behavior.
- Conceptual PostgreSQL design and Mermaid ER diagram.
- Security architecture and security controls.
- Mermaid diagrams for architecture, lifecycle, routing, prompts, plugins, DAG, queue, MCP, RAG, provider fallback, media, and deployment.
- 25-phase roadmap with dependencies, scope, acceptance, testing, status, and exclusions.
- ADRs in Proposed status.

## Quality Rules

Write concise, accurate, public-repository-ready documentation. Use relative links and GitHub-compatible Mermaid. Mark planned features distinctly from implemented features. Do not fabricate benchmarks, pricing, metrics, or installed integrations.

## Completion

Update progress state, validate links and forbidden-file restrictions where possible, mark Phase 0 awaiting human review, and stop. Provide the exact files created and a suggested commit message only if committed changes are permitted by the human workflow.
