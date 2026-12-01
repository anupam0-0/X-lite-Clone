# Testing Strategy and Current Status

**Reviewed:** 2026-09-30  
**Evidence boundary:** Static repository inspection only. No scripts or tests were run for this document.

## Current status

- No test files were found under `src/` or test-runner configuration in the inspected project files.
- `package.json` has no test or coverage script and no test framework among direct dependencies.
- `.gitignore` excludes `/coverage`, but no coverage report was found. Coverage is **not measured**; there is no defensible percentage to report.
- The `lint` script now calls ESLint directly through the flat config in `eslint.config.mjs`; the script and rules have not been run or validated yet.
- No test outcome in this document means a flow currently passes. The matrix below is a proposed verification map, not completed test coverage.

## Verification principles

- Protect user-visible behavior and server-side security boundaries. Tests should exercise the public action/page behavior or the feature operation contract, not assert incidental component implementation details.
- Use unit checks for isolated rules, integration checks for Prisma/Clerk boundaries, component checks for meaningful interaction, and browser end-to-end checks for critical journeys as the project adopts those tools.
- For mutations, include rejected input, missing identity, unauthorized ownership/recipient, duplicate submission, and persistence failure where relevant.
- Keep test data deterministic and isolated. Do not point destructive tests at production data.
- Coverage can reveal unexecuted code; it cannot establish correctness. Set any numeric threshold only after a baseline and a risk-based discussion.

## Critical-flow verification map

| Flow / rule | Current code location | Important cases to cover | Status |
|---|---|---|---|
| Clerk identity to local user | `src/actions/user.action.ts` | Signed out; first-time sync; existing user; identity/email edge cases; repeated sync. | Not tested |
| Read home feed | `src/app/page.tsx`, `src/actions/post.action.ts` | Signed in/out rendering; empty feed; newest-first ordering; bounded/paginated result as introduced. | Not tested; query currently unbounded |
| Create/delete post | `src/actions/post.action.ts`, `src/components/CreatePost.tsx` | Missing identity; empty/oversized input; image-only post policy; non-owner deletion; successful revalidation and visible feedback. | Not tested; server validation not found |
| Like/unlike | `src/actions/post.action.ts` | Sign-in; own post; duplicate/concurrent request; unlike; notification to another author; atomic persistence. | Not tested |
| Comment and notification creation | `src/actions/post.action.ts` | Empty/oversized comment; missing post; own post vs another author's post; transaction rollback. | Not tested; server validation not found |
| Follow/unfollow | `src/actions/user.action.ts`, `src/components/FollowButton.tsx` | Self-follow rejection; missing user; repeat/concurrent requests; notification only on follow; UI reflects server result. | Not tested |
| Profile read/edit | `src/actions/profile.action.ts`, `src/app/profile/[username]` | Unknown username; public fields only; owner vs other user; form input validation; successful and failed save feedback. | Not tested; route uses `.jsx` and `@ts-ignore` |
| Mark notifications read | `src/actions/notification.action.ts` | User can mark own rows only; supplied foreign IDs remain unchanged; empty ID list; missing identity. | Not tested; current action does not authenticate or constrain recipient |
| Upload media | Planned: [Sprint 001](../sprints/001-post-image-uploads-vercel-blob.md) | Authenticated upload, allowed type/size, progress/cancel/error, ownership, orphan cleanup, saved URL rendering. | Not implemented; add coverage with the sprint |

## Run evidence format

Add a report under `testing/runs/` only when a run has useful lasting evidence (for example, a baseline, release check, or hard-to-reproduce failure). Record date, commit, environment, exact command/tool and version, result, coverage method/value if collected, failures, and limitations. Routine ephemeral output can remain in the test/CI system rather than being copied into docs.

## Related records

- [Current architecture](../architecture.md)
- [Project rules](../RULES.md)
