# Agent Workflow

## Repository Guidance

This file provides a concise, operational workflow for coding agents; it does not define application behavior or replace project policies and architecture documents. For shared development, security, and change-management policies, consult [.github/copilot-instructions.md](.github/copilot-instructions.md). If your environment does not load that file automatically, open it when relevant; this guide does not assume instruction precedence or automatic discovery. For development continuity, consult [CURRENT_STATE.md](development/progress/CURRENT_STATE.md) and the existing [progress records](development/progress/).

Before changing an area, read its scoped instructions for [backend](.github/instructions/backend.instructions.md), [frontend](.github/instructions/frontend.instructions.md), or [documentation](.github/instructions/documentation.instructions.md). Read every applicable file for cross-cutting work. Do not rely on Copilot `applyTo` matching in Codex.

## Runtime and Skills

From the repository root in **each new shell**, load NVM if needed (`source "${NVM_DIR:-$HOME/.nvm}/nvm.sh" --no-use`), run `nvm use` to select [.nvmrc](.nvmrc), then verify `node --version` (24.24.0) and `corepack pnpm --version` (10.34.10) before development or validation. Use `corepack pnpm` for repository scripts.

Reuse the [canonical skills](.github/skills/) through [the documented invocation conventions](docs/engineering/DEVELOPMENT_GUIDELINES.md#ai-assisted-development). Use `implement-feature`, `fix-bug` and `generate-tests` only on explicit invocation. Select review and documentation workflows when relevant. Resolve skill references from the canonical directory.

## Authorization

- Skills grant no additional permissions. Respect read-only scope, security controls and owner approval for each phase. Consult relevant [ADRs](docs/decisions/) before architecture changes and preserve their decision status.
- Protect secrets. Keep application AI local-first and Free Only by default. Require scoped consent before external transfer and explicit owner approval for paid use. Never silently switch to a paid provider.
- Check Git status before edits. Preserve user changes and obtain explicit authorization for Git mutations, dependency installation and external services.

## Context Recovery

At the start of a task or resumed session, identify the current request and its authorized scope. Consult CURRENT_STATE.md when recovering project context; consult [COMPLETED_TASKS.md](development/progress/COMPLETED_TASKS.md) and [PENDING_TASKS.md](development/progress/PENDING_TASKS.md) only when useful to the task. Inspect relevant implementation before proposing work. Treat plans and design documents as direction, not proof: base implementation claims on repository evidence. Retrieve only task-relevant documentation; avoid loading the full repository or replaying prior conversation history without a clear need.

## Task Understanding and Planning

Identify the requested outcome, acceptance criteria, relevant dependencies, and affected components. Break complex work into manageable steps and identify material architectural, security, or implementation conflicts. Keep planning proportional to complexity; ask for clarification only when uncertainty could materially change correctness or scope.

## Implementation Workflow

Inspect applicable instructions and existing code, then follow established patterns. Make focused, reversible changes and preserve unrelated user work. Complete the authorized task before suggesting extras; avoid speculative roadmap work, unnecessary abstractions, and scope expansion.

## Verification and Quality

1. Review the resulting changes and check them against the acceptance criteria.
2. Run relevant checks that exist and are available in the repository; consult [testing guidance](docs/engineering/TESTING_STRATEGY.md) as needed. Do not invent commands.
3. Investigate failures and distinguish verified results from untested behavior.
4. Report unresolved issues and limitations; do not claim success without evidence.

## Blocker Handling

State the specific blocker, its impact, and investigation or validation attempted. Suggest the smallest reasonable resolution. Do not silently bypass security, architecture, or approval boundaries. Continue independent work only when it remains within the authorized scope.

## Agent Handoff and Context Continuity

For a handoff, provide a compact summary of the objective, completed changes, relevant repository paths, important decisions, validation results, blockers, remaining work, and recommended next action, as applicable. Prefer concise repository references over conversation or document dumps. Exclude secrets, private data, and hidden reasoning. Do not create handoff files automatically; update existing progress records only at authorized milestones.

## Completion Reporting

Report changes, validation performed, remaining limitations, and any decisions or assumptions needing review; include a next action when useful. Keep reporting proportional to the task. Do not independently advance to further work or another project stage.
