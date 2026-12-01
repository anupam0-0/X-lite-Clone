# Iteration 000: Repository and Documentation Baseline

**Date:** 2026-09-30  
**Status:** Complete  
**Type:** Foundation/documentation iteration

## Goal

Create one project-specific engineering guide and capture enough of the existing application to make the next implementation decisions from code evidence rather than assumptions.

## Scope

- Consolidate frontend and backend guidance for the unified Next.js application.
- Record the current architecture, accepted unified-app decision, direct dependency/service inventory, test status, and operations status.
- Define concise formats and links for future project records.

## Outcome

- Added `docs/RULES.md` as the single project and agent working guide.
- Added `docs/README.md` as the documentation map and writing conventions.
- Added [architecture overview](../architecture.md), [ADR-0001](../adr/0001-unified-project-guide.md), [testing baseline](../testing/000-testing-baseline.md), [stack inventory](../stack/000-stack-inventory.md), and [operations baseline](../operations/000-operations-baseline.md).
- No application code, tests, migrations, or runtime configuration were changed as part of this iteration.

## Follow-up

- Review and fix the notification ownership gap documented in [architecture](../architecture.md) and [testing](../testing/000-testing-baseline.md).
- Decide the order for the Next.js migration and first product feature; the installed version and toolchain notes are in [stack](../stack/000-stack-inventory.md) and [operations](../operations/000-operations-baseline.md).
- Add bounded/paginated reads; post image uploads are planned in [Sprint 001](001-post-image-uploads-vercel-blob.md).

## Verification

Static inspection only. No scripts, tests, builds, migrations, or performance measurements were run.

