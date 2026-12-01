# Operations Baseline

**Reviewed:** 2026-09-30  
**Status:** Initial repository snapshot; deployment and runtime procedures are not verified.

## Runtime and configuration visible in the repository

- `package.json` exposes `dev` (`next dev`), `build` (`next build`), and `start` (`next start`). Its `postinstall` runs `prisma generate`.
- The `lint` script uses the ESLint CLI and `eslint.config.mjs` with `eslint-config-next`.
- `prisma/schema.prisma` reads PostgreSQL configuration from `DATABASE_URL`. The project README names Neon as the host and lists Clerk-related environment names, but actual secret values and live provider configuration were not inspected.
- `.gitignore` excludes `.env*` files. Do not put secret values in documentation or source control.
- Next.js 16 requires Node.js 20.9 or newer. `package.json` declares this minimum; the README setup prerequisite matches it.

## Database and migrations

- Prisma schema is present, but no `prisma/migrations/` files were found in the inspected tree.
- The project README describes `npx prisma migrate dev` for local setup. This is not a production migration or recovery procedure.
- No backup, restore, retention, or database incident procedure is documented yet. Establish these before using production data.
- Connection pooling, connection limits, schema deployment order, and Neon project settings have not been verified.

## Deployment and observability

- No Dockerfile, CI workflow, deployment manifest, health endpoint, or host-specific deployment configuration was found in the inspected project files.
- Server Actions currently use `console` calls for some errors. A centralized structured logger, metrics, tracing, alerts, and on-call response path were not found.
- No Redis, worker/queue service, or separate backend service is configured in the current stack inventory.
- Deployment target, TLS/domain setup, environment separation, rollback procedure, and production smoke checks are unknown.

## Runbook readiness

There are not yet verified operational runbooks. Before production, document and test:

1. Environment provisioning and secret rotation.
2. Database migration, backup, restore, and recovery.
3. Deployment health checks and rollback.
4. Handling Clerk, database, and upload-provider outages.
5. Performance/error signals, alert ownership, and escalation.

Do not mark a procedure verified until it has been exercised in a safe environment. Keep future task-specific procedures as separate short runbooks linked from this baseline.

## Related records

- [Technology inventory](../stack/000-stack-inventory.md)
- [System overview](../architecture.md)
- [Testing baseline](../testing/000-testing-baseline.md)
- [Project setup README](../../README.md)
