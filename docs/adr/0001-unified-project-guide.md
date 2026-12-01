# ADR-0001: Use one project guide for the unified Next.js application

**Date:** 2026-09-30  
**Status:** Accepted  
**Decision owner:** Project owner  
**Related:** [Current architecture](../architecture.md), [Project rules](../RULES.md)

## Context and problem

This repository is an X-like application built with the Next.js App Router. Its UI, route composition, server mutations, authentication integration, and Prisma access are in one codebase. The project had separate frontend and backend rule documents written for those dedicated areas.

The split-document model was a poor fit for this project because it repeated cross-cutting guidance and separated browser and server concerns that are developed together here. The source documents remain useful inputs, but are not a good day-to-day navigation model for this repository.

## Previous approach and concrete limitation

The previous approach used separate manuals for dedicated frontend and backend foundations. The concrete limitation was duplicated shared material and a split mental model for one application. No runtime or performance failure motivated this documentation decision.

## Evidence and constraints

- At the time of this decision, `package.json` declared Next.js 15.1.7, React 19, Clerk, and Prisma.
- `src/app` contains App Router pages; `src/actions` contains exported Server Actions; `src/lib/prisma.ts` creates the Prisma client.
- `prisma/schema.prisma` targets PostgreSQL.
- The project owner has stated that both frontend and backend will be built in Next.js and that a current Next.js upgrade is planned.

## Options considered

1. Keep separate frontend and backend rulebooks. This preserves their detail but requires maintainers to consult two overlapping sources for cross-cutting work.
2. Use one project guide and focused supporting records. This reflects the unified repository and keeps current architecture, decisions, tests, stack, sprints, and operations separately discoverable.

## Decision and rationale

Use one project-wide `docs/RULES.md` for shared engineering and agent workflow, with `docs/README.md` as its concise index. Maintain the current system map in `docs/architecture.md` and rationale/history in ADRs. Keep browser/server responsibilities explicit inside the unified Next.js architecture.

## Consequences, limitations, and risks

- Avoids maintaining duplicate frontend/backend policy documents for one application.
- The architecture overview can change as the code changes; accepted ADRs preserve the original rationale and should be superseded rather than rewritten when a decision changes.
- The unified application does not imply that browser and server code have the same trust level; server-only and client boundaries remain essential.
- The Next.js 16 migration was not part of this documentation decision; it is tracked as implementation work separately.

## Expected outcome and measurement

The expected outcome is less duplicated guidance and easier navigation for a developer or agent working across UI and server code. This is a maintainability hypothesis; no performance improvement is expected or claimed. Review after the next few feature changes to see whether the records are discoverable and useful without adding excess process.

## Revisit when

Revisit if the repository splits into separately owned or deployed frontend/backend systems, or if repeated cross-cutting work shows the unified guide is no longer clear.
