# Project Documentation

This directory is the repository-local record of the system, its important decisions, and evidence from development. Start with [project rules](RULES.md), then follow the links below to the relevant record. Code and configuration describe current behavior; docs preserve intent, constraints, outcomes, and operational knowledge.

## Current structure

```text
docs/
|-- README.md
|-- RULES.md
|-- architecture.md
|-- adr/
|   |-- 0001-unified-project-guide.md
|   `-- 0002-vercel-blob-for-post-images.md
|-- sprints/
|   |-- 000-repository-baseline.md
|   `-- 001-post-image-uploads-vercel-blob.md
|-- testing/
|   `-- 000-testing-baseline.md
|-- stack/
|   `-- 000-stack-inventory.md
`-- operations/
    `-- 000-operations-baseline.md
```

- **`architecture.md`** is the concise, living map of the current application: routes, boundaries, data model, and request flows. It is one file while there is one overview; split it into a folder only when there are multiple substantial architecture documents.
- **`adr/`** preserves why consequential decisions were made, alternatives, tradeoffs, and revisit conditions. ADRs are append-only history: supersede with a new record when a decision changes.
- **`sprints/`** records each iteration's goal, accepted scope, actual outcome, and follow-up. It is not a daily activity log.
- **`testing/`** records the test strategy, critical-flow coverage map, and useful run evidence. Test code remains with the application or test tooling.
- **`stack/`** inventories direct libraries, frameworks, providers, and services with their actual scope in this app. The lockfile remains the record of transitive package versions.
- **`operations/`** documents verified setup, deployment, database, recovery, and incident procedures as they become real.

## Naming and updates

- Use `000-...` for an initial baseline in a category, then `001-...` for a new numbered record when history matters. Keep a living inventory or strategy in place and update its `Reviewed` date instead of making a new version for every edit.
- Use `ADR-0001` style zero-padded sequence numbers for decisions. Do not rewrite an accepted ADR to hide its original reasoning; add a superseding ADR.
- Name useful test run records by date and purpose, for example `YYYY-MM-DD-post-authorization.md`. Do not archive routine output that is already available from CI.
- Record durable facts in the same change as the implementation or decision they explain. Mark claims as current, planned, hypothesized, or measured; say when evidence is unknown.
- Put expected performance and measured before/after results in the ADR for the change they support. Put ongoing production performance, capacity thresholds, dashboards, and response steps in `operations/`. There is no separate performance folder while the project has only occasional measurements.
- Keep one canonical source for each fact and link to it elsewhere. Let agents draft routine updates; the project owner reviews architecture, security, data, operational, and performance claims for accuracy.

The structure follows two useful agent-work patterns: a navigable repository map that points to focused sources, and AI-drafted documentation with human-owned standards and review for important records. See [OpenAI's harness engineering write-up](https://openai.com/index/harness-engineering/) and [AI-native engineering guide](https://cdn.openai.com/business-guides-and-resources/building-an-ai-native-engineering-team.pdf). The short decision format is also reflected in [Microsoft's agent-governance ADR index](https://github.com/microsoft/agent-governance-toolkit/blob/main/docs/adr/index.md); these examples informed the structure but are not copied wholesale.

The initial records are starting snapshots, not proof that runtime behavior has been tested. Their evidence boundaries and known gaps are stated inside each document.
