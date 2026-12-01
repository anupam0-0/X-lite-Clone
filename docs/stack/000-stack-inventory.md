# Technology Inventory

**Reviewed:** 2026-09-30  
**Sources:** `package.json`, imports and configuration under `src/`, `prisma/schema.prisma`, and `README.md`. This is an inventory of direct dependencies and intentionally used services, not a security, licensing, or update audit.

## Application and data platform

| Technology | Declared version | Scope in this project | Current evidence / status |
|---|---:|---|---|
| Next.js | `^16.3.7` | App Router pages, Server Actions, proxy, fonts, navigation, and revalidation. | Active; migration to Next.js 16 is underway. |
| React / React DOM | `^19.3.0` | Rendering and client interaction. | Active throughout app and component code. |
| TypeScript | `^5` | Application types and build-time checks. | Active; `allowJs` is enabled and the profile route remains `.jsx`. |
| Clerk (`@clerk/nextjs`) | `^7.9.8` | Authentication/session provider, proxy, current user, and auth-aware UI. | Active in proxy, actions, layout, and client components. |
| Prisma Client (`@prisma/client`) | `^6.4.1` | Server-side ORM access to PostgreSQL. | Active in `src/lib/prisma.ts` and Server Actions. |
| Prisma CLI (`prisma`) | `^6.4.1` | Schema tooling and client generation. | Dev dependency; `postinstall` runs `prisma generate`. Only `prisma/schema.prisma` was found; migration history was not present in the inspected tree. |
| PostgreSQL | schema provider | Persistent application data: users, profiles, posts, comments, likes, follows, notifications. | Active via Prisma datasource. |
| Neon | Not declared as an npm package | Hosted PostgreSQL provider, reached through `DATABASE_URL`. | Named in project README; provider configuration and live connection were not inspected. |

## UI, styling, and browser utilities

| Technology | Declared version | Scope in this project | Current evidence / status |
|---|---:|---|---|
| Tailwind CSS | `^3.4.1` | Utility styling and theme tokens. | Active through `tailwind.config.ts`, `postcss.config.mjs`, and `globals.css`. |
| Radix UI packages: avatar, dialog, label, scroll-area, separator, slot, tabs | Ranges in `package.json` | Accessible behavior primitives composed by local UI components. | Active under `src/components/ui`. |
| shadcn/ui conventions | Config in `components.json` | Source-owned UI components and aliases; components are in this repository. | Configuration is present; no `shadcn` runtime dependency is declared. |
| `lucide-react` | `^0.475.0` | Interface icons. | Active in navigation, post, profile, and notification components. |
| `next-themes` | `^0.4.4` | Theme selection/provider integration. | Active in root layout and theme toggle/provider. |
| `react-hot-toast` | `^2.5.2` | Success/error notifications in client flows. | Active in post, profile, and notification UI. |
| `date-fns` | `^4.1.0` | Human-readable dates on profiles and notifications. | Active. |
| `class-variance-authority` | `^0.7.1` | Typed variants for UI component styles. | Active in local button component. |
| `clsx` | `^2.1.1` | Conditional class construction. | Active through `src/lib/utils.ts`. |
| `tailwind-merge` | `^3.0.1` | Resolve conflicting Tailwind classes in `cn()`. | Active through `src/lib/utils.ts`. |
| `tailwindcss-animate` | `^1.0.7` | Tailwind animation utilities. | Configured as a Tailwind plugin. |

## Media and developer tooling

| Technology | Declared version | Scope in this project | Current evidence / status |
|---|---:|---|---|
| ESLint / `eslint-config-next` | `^9.28.0` / `^16.3.7` | Linting with Next.js rules. | Flat config in `eslint.config.mjs`; run through the ESLint CLI. |
| PostCSS | `^8` | CSS processing. | Configured with Tailwind in `postcss.config.mjs`. |
| Node / React type packages | `@types/node ^20`, `@types/react ^19.3.0`, `@types/react-dom ^19.3.0` | TypeScript declarations for runtime and React. | Dev dependencies. Node.js runtime minimum is 20.9. |

## Version and scope policy

- `package.json` declares direct dependency ranges; `package-lock.json` is the source of resolved package versions. Do not duplicate every transitive package here.
- Update this inventory when a direct dependency or external service is added, removed, or changes role. Record the concrete need, scope, major alternatives, operational/security implications, and revisit trigger for consequential choices in an ADR.
- Image upload is currently unavailable. Vercel Blob is planned for post images in [Sprint 001](../sprints/001-post-image-uploads-vercel-blob.md); it is not an installed dependency or configured service yet.
- Environment variable names may be documented, but never put secret values in this file. `DATABASE_URL` is required by the Prisma datasource; actual values are private configuration.
- No Redis, queue, search service, analytics provider, or separate API service was found in the current package/config/source snapshot.

## Related records

- [Current architecture](../architecture.md)
- [Project guide ADR](../adr/0001-unified-project-guide.md)
- [Project rules](../RULES.md)
