---
name: MediaForge Frontend
description: Frontend implementation conventions for the React and TypeScript web application.
applyTo: 'apps/web/src/**/*.ts,apps/web/src/**/*.tsx,apps/web/*.json,apps/web/vite.config.ts'
---

# Frontend Guidance

- Use functional React components, StrictMode, and explicit TypeScript types.
- Keep application infrastructure in `src/app`, feature UI in `src/features`, and environment configuration in `src/config`.
- Use React Router for centralized routing and semantic HTML for navigation and document structure.
- Preserve shared strict TypeScript and browser-only DOM globals; do not use Node globals in application source.
- Use hooks for lifecycle synchronization only where an effect is demonstrably needed; derive render state when possible.
- Compose small reusable components and keep loading, error, empty, and success states explicit.
- Keep UI state local or feature-owned until a demonstrated shared need exists.
- Make controls keyboard accessible, preserve visible focus, use meaningful labels, and provide text alternatives.
- Use design-token-friendly CSS variables before adding a design system dependency.
- Never place secrets, provider keys, authentication tokens, or private credentials in `VITE_*` values.
- Never render untrusted HTML or execute untrusted strings; encode user-generated content by normal React rendering.
- Do not add Tailwind, component libraries, state managers, data libraries, upload code, AI calls, or test infrastructure in foundation phases.
- Validate browser-visible environment values at the boundary and fall back to safe public defaults.
- Run `pnpm --filter @mediaforge/web typecheck`, `build`, `lint`, root workspace checks, and formatting verification.
