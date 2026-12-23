---
name: MediaForge Documentation
description: Use when creating or updating MediaForge product, architecture, engineering, AI, security, decision and progress documentation.
applyTo: 'docs/**/*.md,development/progress/*.md,README.md,SECURITY.md'
---

# Documentation Guidance

## Accuracy and consistency

- Distinguish proposed, approved, implemented, tested, and verified work. Check implementation claims against repository evidence; never present roadmap capabilities as completed or invent benchmarks, validation results, or operational capabilities.
- When changes materially affect project status, architecture, or roadmap scope, identify related sources that may need synchronization, such as README, architecture documents, roadmap, and progress records. Do not edit additional files without authorization; report follow-up synchronization instead.

## Decisions and navigation

- Preserve ADR history and accurately represent decision status. Do not silently accept proposed decisions or replace historical rationale as plans evolve.
- Keep headings and Markdown readable. Use valid repository-relative links and verify changed link targets. Prefer concise references to sources of truth over duplication.

## Diagrams and progress

- Preserve valid Mermaid fences and align diagrams with documented architecture. Distinguish static inspection from parser validation and successful rendering; claim rendering only when evidenced.
- Update progress records only at authorized milestones. Preserve unresolved decisions and incomplete validation, record meaningful changes without churn, and keep notes useful for future context recovery.
