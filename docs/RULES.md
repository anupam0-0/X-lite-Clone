# X-lite Project Rules

This is the single working guide for building and operating this application. The product is an X-like social application built as one Next.js application: the UI, server-rendered pages, mutations, data access, and external integrations live in one codebase. Follow these rules for all work unless the user gives a more specific instruction.

The goal is a useful, maintainable product and a developer who understands how it works. AI should help with investigation, implementation, and review; it must not make the architecture opaque or take over product judgment.

## 1. Product and engineering goals

- Build a clear, safe, accessible social application that can grow from its real needs. Do not build a generic SaaS platform or infrastructure showcase inside this product.
- Optimize for correctness, understandable code, user experience, security, and ease of change. Production quality is a set of appropriate decisions, not a maximum number of services or abstractions.
- Prefer a working vertical slice: take a user-visible capability through UI, server behavior, persistence, failure handling, and documentation before adding framework layers for hypothetical future features.
- Protect the ability of a single developer to explain the important request and data flows without relying on an AI to reconstruct them.
- Keep the product's domain visible in the code. Concepts such as users, profiles, posts, replies, follows, reactions, notifications, and media should have clear ownership and rules.

## 2. Working with an AI agent

- Start by reading the relevant code, project instructions, and this guide. Trace the existing flow before proposing a new pattern; search for existing components, actions, data models, and dependencies before adding alternatives.
- For a meaningful change, briefly state the goal, likely files/areas, and the main design choice before editing. Keep this explanation focused; do not produce a long architecture essay for a small task.
- Work autonomously on routine, reversible implementation choices. Ask the user when a decision materially changes product behavior, data shape or migration, authentication/security, an external contract, a dependency with meaningful cost, or a hard-to-reverse architecture choice.
- Explain important decisions in plain language: what problem they solve, where the logic belongs, how data moves, what can fail, and what tradeoff was chosen. Explain code selectively rather than narrating every line.
- Keep code changes incremental and reviewable. Do not generate whole subsystems, giant code dumps, speculative abstractions, or unrelated cleanup as a shortcut.
- Preserve the user's learning role. When a real design choice would build useful judgment, explain the options and consequences and invite the user's view; do not turn every implementation detail into a quiz or block progress on routine choices.
- Be candid about uncertainty and limitations. Verify current Next.js behavior in official documentation when version-sensitive behavior matters; do not rely on remembered or outdated conventions.
- Follow repository instructions about tools and verification. Do not run scripts, installs, migrations, builds, or tests unless the user explicitly asks. Keep the implementation testable and describe relevant verification that was or was not performed.
- Finish the authorized work before reporting. Summarize what changed, why, the important design choice, and any remaining limitation in a few clear points.

## 3. Stack and framework direction

- Keep the current stack coherent: Next.js App Router, React, TypeScript, Clerk, Prisma, PostgreSQL (currently hosted on Neon), and the existing UI libraries. Inspect the installed version and current configuration before relying on any package or feature.
- The project may temporarily run an older Next.js release while it is migrated. Target the current stable Next.js App Router for new architectural decisions, but use only APIs supported by the installed version until migration is complete. Make version upgrades explicit and follow the official upgrade guide.
- Prefer Next.js and React capabilities already present before adding a new framework or state-management library. Add a dependency only for a concrete need that the existing stack cannot meet cleanly; explain its maintenance, security, and bundle/runtime cost.
- Use TypeScript for application code. Avoid widening types to `any` to bypass an unclear boundary; represent uncertain external input as `unknown`, validate it, and then narrow it.
- Keep package scripts and configuration consistent with the installed Next.js version. Framework conventions change; check current official docs for caching, request interception, server actions, route handlers, and deployment behavior.

## 4. Application boundaries and request flow

Use Next.js as a unified application with clear internal boundaries. A typical request or mutation flows through:

`Browser -> route/page or action/handler -> identity and authorization -> input validation -> feature operation -> data access/provider -> safe result -> UI`

- `src/app` owns URL structure, page composition, layouts, metadata, and route-level loading, error, and not-found UI.
- Server Actions and Route Handlers adapt external input to application operations and map outcomes back to Next.js responses. Keep them small; they are not the place for scattered domain logic.
- Feature operations own use cases and business rules, such as creating a post, following a user, or marking a notification read.
- Data-access modules own Prisma queries and database-specific behavior. Provider modules own calls to Clerk and other external services; planned integrations are documented as planned until implemented.
- `src/components` owns reusable UI and feature UI. `src/lib` owns cross-cutting infrastructure and helpers. Keep feature-specific behavior near its owning feature; evolve the current structure as actual needs emerge.
- A formal repository, service, DTO, or domain layer is optional. Introduce it where it improves ownership, testability, or change isolation; do not create layers just to match a diagram.
- Keep dependency direction understandable: framework and UI code may call feature operations; business rules should not depend on React components or request-specific framework globals.

## 5. Server and client components

- App Router pages and layouts are Server Components by default. Keep data loading and server-only work on the server unless the user interaction requires a client boundary.
- Use Client Components for event handlers, interactive state, effects, browser APIs, or libraries that require a browser. Keep `'use client'` at the smallest practical boundary and render providers as deep in the tree as practical.
- Treat a Client Component and all props passed to it as browser-visible. Pass only the fields and capabilities it needs; never pass database rows, credentials, private provider objects, or full user records for convenience.
- Keep Prisma, secrets, privileged Clerk operations, and server-only modules out of client imports. Mark sensitive modules with `server-only` where this helps prevent accidental client bundling.
- Prefer data access from Server Components for initial page rendering; do not call this same application's Route Handler just to read data server-side.
- Do not perform mutations as a side effect of rendering. Use an explicit Server Action, Route Handler, or provider flow for writes, logout, and cache invalidation.

## 6. Feature design and data ownership

- Keep a feature's user-visible behavior, server operation, validation, persistence, and meaningful errors traceable as one flow, even if its code spans several files.
- Keep business rules out of presentational components and avoid scattering database queries through pages and actions.
- Define ownership and invariants close to the data operation: who may edit/delete a post, what happens when following/unfollowing, how duplicate reactions behave, and what notification follows an event.
- Use explicit, narrow inputs and outputs at module boundaries. Return purpose-built data shapes rather than exposing raw ORM models to UI code.
- Keep shared UI primitives generic. Feature components can compose them, but generic buttons, dialogs, fields, and layout components should not import social-domain logic.
- Reuse code after repetition or a clear shared responsibility appears. Two similar lines are not automatically a reusable abstraction.

## 7. Database and persistence

- Keep Prisma and database access server-only. Centralize Prisma client construction and put queries near the feature that owns them or behind a clearly justified data-access boundary.
- Treat PostgreSQL constraints as part of correctness: use primary/foreign keys, uniqueness, nullability, and indexes to protect invariants and support known query patterns.
- Use transactions when multiple writes must commit or roll back together. Keep transactions short and avoid doing slow external network work inside them.
- Use migrations for schema changes. Review data-loss and compatibility implications before changing or removing persisted fields; do not silently rewrite production data assumptions.
- Make pagination, ordering, filtering, and search explicit. Use cursor pagination for naturally ordered feeds or large/changing lists where it improves stability; use simpler pagination when it fits the data and product.
- Avoid N+1 reads, unbounded result sets, and fetching entire relations for convenience. Select only what the caller needs and inspect likely query behavior for feed, profile, follower, and notification views.
- Add soft deletion, denormalization, replicas, or specialized search only when product semantics or measured workload justifies them.

## 8. Authentication, authorization, and privacy

- Use Clerk as the configured identity provider. Keep Clerk authentication distinct from application authorization and resource ownership rules.
- Authenticate and authorize every protected server read and mutation. A protected layout, hidden button, middleware/proxy check, or client-side permission check is not sufficient enforcement.
- Check resource ownership and relevant relationship rules (for example, post owner, follow state, or notification recipient) in server-side operations and queries. Fail closed if identity or required context is missing.
- Treat Server Actions, Route Handlers, webhooks, upload callbacks, and URL parameters as externally controllable entry points. Validate identity, permissions, payload, and provider signatures as applicable on every call.
- Never put secrets or privileged auth tokens into browser code or local storage. Follow Clerk's current guidance for session handling and the deployment's cookie/origin protections.
- Treat `NEXT_PUBLIC_` variables as public build output. Keep secrets in server-only environment variables, never commit their values, and validate required configuration without printing it.
- Collect, return, and log only the user data needed for the operation. Avoid exposing private profiles, email addresses, internal IDs, or moderation/security details without a product reason.
- For security-sensitive changes, state the threat, the defense, and how the boundary is checked. Use parameterized Prisma operations; constrain request bodies and uploaded content.

## 9. Validation, errors, and reliability

- Treat form data, URL params, headers, cookies, files, webhooks, and provider responses as untrusted runtime data. TypeScript does not validate them.
- Validate and normalize at every external boundary with a schema or equally explicit checks. Enforce sensible length, range, format, and size limits.
- Client validation exists for fast feedback; server validation is authoritative. Map server field errors back to forms where useful instead of duplicating business rules blindly.
- Give expected failures a consistent shape and distinguish validation, unauthenticated, forbidden, not found, conflict, rate-limited, and unexpected failures.
- Show users a clear and safe message with an appropriate recovery path. Keep stack traces, raw SQL, provider internals, secrets, and private data out of production responses.
- Log unexpected errors with useful request/operation context. Never log passwords, tokens, authorization headers, secret keys, or unnecessary personal information.
- Make retries and duplicate submissions safe for operations where duplicates would create incorrect state, repeated notifications, or unwanted side effects. Use idempotency or duplicate detection where the workflow needs it.

## 10. State, fetching, and caching

- Put each kind of state in its smallest useful home: component state for temporary interaction, form state for edits, URL state for shareable filters/search/sort/page, and server state for persisted product data.
- Keep global client state minimal. Add a global store or client data library only when a real cross-component or refresh requirement calls for it.
- Prefer server-rendered data for the initial view. Use client requests for browser interactions, polling, or updates that benefit from client refresh; centralize shared request behavior when multiple callers need the same contract.
- Make loading, success, empty, stale/partial, and error behavior explicit for important async views. Preserve user input and provide retry when recovery is reasonable.
- Choose caching behavior per resource and user. Authenticated or personalized results must never be reused across users or scopes. Document freshness, invalidation, and stale-data tolerance where caching matters.
- Next.js cache defaults and APIs vary by release and configuration. Verify current and installed-version docs; do not assume that `fetch`, a route, or a rendered page is cached or uncached. Invalidate only the data affected by a mutation.
- Add Redis or another external cache only after identifying a concrete bottleneck or shared-cache requirement. Account for TTL, invalidation, failures, stampedes, and consistency.

## 11. UI behavior and accessibility

- Prefer semantic HTML, keyboard operation, visible focus, meaningful labels, readable contrast, reduced-motion support, and responsive layouts. Use ARIA only when native semantics do not express the interaction.
- Give every important async operation visible pending and outcome feedback. Use inline errors for fields, contextual page/region errors for data, and notifications for meaningful events; avoid toast spam.
- Make destructive actions understandable and confirm when the consequence is significant. Do not add confirmation friction to harmless or easily reversible actions.
- Keep search, filters, sorting, and pagination in the URL when users benefit from refreshable, shareable, or navigable state.
- Design feed and list items for empty, loading, error, and pagination states. Preserve a clear path to retry or continue after failure.
- Build accessible reusable primitives only around genuine shared behavior. Keep product-specific components visually and semantically appropriate to their feature.
- Use framework metadata and navigation conventions. Do not build custom routing or navigation state when App Router already covers the need.

## 12. Media and external integrations

- Validate upload size, type, and ownership on the server/provider flow; client file checks are only convenience. Do not trust filename extensions or browser MIME metadata as proof of file contents.
- Keep upload progress, cancellation, preview, retry, and failure behavior understandable where the user needs them. Use signed/direct-to-object-storage flows for large media when appropriate rather than proxying large files through the app server.
- Verify webhook signatures, handle duplicate delivery, bound retries, and make side effects idempotent when using external providers.
- Set timeouts and clear failure behavior for external calls. Avoid letting a slow nonessential provider call block unrelated page rendering or a database transaction.

## 13. Performance and observability

- Measure user impact before optimizing. Avoid blanket memoization, premature virtualization, needless client JavaScript, and avoidable request waterfalls.
- Use Next.js image, font, streaming, prefetch, and dynamic loading features where they improve a real user path. Re-check their configuration when upgrading Next.js.
- For important production flows, make errors and latency diagnosable with structured logs and appropriate request/operation identifiers. Add frontend error reporting and performance measurements where useful and privacy-safe.
- Track operational signals that lead to action, such as error rates, latency, failed uploads, database health, or job failures. Every alert needs a responsible owner and response path.
- Do not add analytics or monitoring that collects sensitive content or personal data without a clear need and privacy review.

## 14. Testing, changes, and documentation

- Design code so important rules and boundaries can be verified. Prefer behavior and failure-path checks over arbitrary coverage targets or tests coupled to internal implementation details.
- When the user requests tests or verification, choose the smallest useful coverage: unit checks for isolated rules, integration checks for database/auth/provider boundaries, UI checks for interactions, and end-to-end checks for critical journeys.
- Do not add or run tests, scripts, installs, migrations, builds, or other executable commands without the user's explicit request, in keeping with repository instructions.
- Keep changes focused and reviewable. Before finishing an authorized change, inspect the diff when permitted and state verification limits honestly.
- Document decisions that are costly to reverse or affect security, persistence, external contracts, or operations. A short record should capture context, choice, alternatives, and tradeoffs; ordinary local choices do not need ceremony.
- Keep setup, environment variable names, migrations, backup/restore, deployment, rollback, and operational instructions accurate as the project approaches production. Never document real secret values.

## 15. Documentation structure and records

Use `docs/README.md` as the map and naming guide. Keep the architecture overview as one file until there are multiple substantial architecture documents. The overview describes the current system; ADRs preserve why consequential decisions were made.

- Update the relevant record in the same change as a lasting decision or documented behavior change. Keep one canonical source for each fact and link to it elsewhere.
- Record a decision's concrete problem/evidence, alternatives, choice, consequences, and revisit condition in an ADR. Add expected performance as a hypothesis before measurement and actual results afterward; never state a predicted gain as achieved.
- Inventory direct dependencies and intentionally used external services in `stack/`; use the lockfile for transitive package versions.
- In `testing/`, map important user journeys and security rules to checks. Record useful run evidence with commit, environment, command/tool, result, and coverage method/value when collected. Coverage is evidence of exercised code, not proof of correctness.
- In `sprints/`, record goals, scope, actual outcomes, and follow-ups; do not maintain daily transcripts.
- Put ongoing production performance/capacity signals and response procedures in `operations/`. Do not create a separate performance series unless it grows into a distinct, recurring need.
- Keep records concise and clear about what is current, planned, hypothesized, measured, or unknown. See `docs/README.md` for the current structure and examples.

## 16. Complexity and operational growth

- **Core:** clear request/data boundaries, server authorization, runtime validation, database integrity, safe configuration, consistent errors, accessible async UI, and meaningful observability for production needs.
- **Optional:** analytics, advanced monitoring, background jobs, external storage, client server-state tooling, and generated/shared API contracts when the product benefits.
- **Scale-driven:** distributed queues, Redis, replicas, specialized search, multi-region deployment, and orchestration when measured load or reliability goals justify the added failure modes.
- **Avoid without a concrete need:** microservices, Kubernetes, Kafka, global state everywhere, elaborate design systems, speculative abstractions, and duplicated frontend/backend services for this unified Next.js application.
- For background work, use an appropriate existing provider or a small queue only when work should outlive a request or be retried independently. Design retries, idempotency, dead-letter visibility, and graceful shutdown before relying on it.
- Keep Docker, CI/CD, and deployment simple enough to understand and recover. Add health checks, backups, smoke checks, and rollback instructions as real deployment needs appear.

## 17. Architecture decision test

Before adding a new layer, package, cache, queue, or service, be able to answer:

1. What concrete product or operational problem does it solve?
2. What is the simplest existing-stack solution?
3. What new failure modes and maintenance work does it add?
4. How will we know it is working or worth keeping?
5. Can one developer explain and change it without AI reconstructing the design?

If the answers are unclear, keep the solution smaller and revisit when evidence changes.

## 18. Git workflow, commits, and branch safety

- **No direct pushes or local merges to `main`:** All changes must be developed on a branch (`feat/...`, `fix/...`, `sec/...`, `perf/...`) and merged via a GitHub Pull Request after CI (`lint`, `tsc --noEmit`, `bun test`, `next build`) passes.
- **PR template:** Fill out [pull_request_template.md](../.github/pull_request_template.md) for every PR.
- **Conventional Commits:** Every commit must follow `<type>(<optional-scope>): <description>` (`feat`, `fix`, `docs`, `style`, `refactor`, `perf`, `test`, `build`, `ci`, `chore`, `sec`, `revert`).
- **Repository Git hooks:** Enable the tracked hooks with `git config core.hooksPath .githooks` (`.githooks/pre-push` blocks pushes to `main` and runs `tsc --noEmit` + `bun test`; `.githooks/commit-msg` validates commit messages).
- **AI agent restriction:** AI agents must never merge into `main`, push to `main`, or force-push any branch unless the user explicitly names `main` and requests that exact operation.

## Official references

- [Next.js App Router](https://nextjs.org/docs/app)
- [Server and Client Components](https://nextjs.org/docs/app/getting-started/server-and-client-components)
- [Next.js data security](https://nextjs.org/docs/app/guides/data-security)
- [Fetching data](https://nextjs.org/docs/app/getting-started/fetching-data)
- [Route Handlers](https://nextjs.org/docs/app/getting-started/route-handlers)
- [Caching](https://nextjs.org/docs/app/guides/caching)
- [Production checklist](https://nextjs.org/docs/app/guides/production-checklist)
- [Next.js upgrade guides](https://nextjs.org/docs/app/guides/upgrading)
