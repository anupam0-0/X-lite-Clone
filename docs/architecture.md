# Current Architecture

**Status:** Current codebase snapshot  
**Reviewed:** 2026-09-30  
**Evidence:** Static inspection of `src/`, `prisma/schema.prisma`, and project configuration. Runtime behavior has not been verified in this review.

## Product scope

X-lite is an X-like social application. The code currently provides a home feed, profile pages, post interactions, follows, and notifications. Image uploads are not currently available.

## Runtime shape

The browser and server features live in one Next.js App Router application. Pages compose UI and data; Server Actions perform reads and mutations; Prisma accesses PostgreSQL. Clerk supplies identity and session integration. The project README identifies Neon as the PostgreSQL host, reached through `DATABASE_URL`.

```mermaid
flowchart LR
  Browser --> App[Next.js App Router]
  App --> Pages[Pages and layouts]
  Pages --> Actions[Server Actions in src/actions]
  Browser --> Actions
  Actions --> Clerk[Clerk identity]
  Actions --> Prisma[Prisma client]
  Prisma --> DB[(PostgreSQL on Neon)]
  UI[Client components] --> Actions
```

`Post.image` remains an optional URL and post cards can render existing image URLs. Upload storage is not configured; [Sprint 001](sprints/001-post-image-uploads-vercel-blob.md) plans a Vercel Blob implementation.

## Routes and responsibilities observed

| Route | Current implementation |
|---|---|
| `/` | Server page loads the Clerk user, posts, and database user ID; renders the composer for signed-in users, post cards, and who-to-follow panel. |
| `/profile/[username]` | Server page loads a profile, its posts and liked posts, and follow status; passes them to a Client Component for tabs, profile editing, and follow interaction. |
| `/notifications` | Client page calls notification Server Actions after mount, displays notifications, then requests that unread notifications be marked read. |

Clerk proxy is configured in `src/proxy.ts`. No App Router `route.ts` HTTP handlers were found in `src/app` during inspection. The exported Server Actions are therefore the main application mutation/read boundary visible in this snapshot.

## Main data model

`prisma/schema.prisma` defines:

- `User`: local profile linked uniquely to `clerkId`; owns posts, comments, likes, follows, and notification relations.
- `Post`: author, optional text and image URL, comments, likes, and notifications.
- `Comment`: author and post references with creation time.
- `Like`: user/post relation with a composite unique key to prevent duplicate likes.
- `Follows`: follower/following relation with a composite primary key to prevent duplicate follow edges.
- `Notification`: recipient, creator, type (`LIKE`, `COMMENT`, `FOLLOW`), read flag, and optional post/comment references.

Prisma is configured for PostgreSQL. The schema includes referential cascades and indexes for notification recipient/time and selected relation lookups. The repository snapshot contains the Prisma schema but no migration files.

## Request and mutation flows

- **Home read:** `src/app/page.tsx` calls `currentUser()`, `getPosts()`, and `getDbUserId()`. `getPosts()` orders posts newest first and includes authors, every matching comment, like user IDs, and counts. No pagination is present in that query.
- **Post mutations:** `src/actions/post.action.ts` handles create, delete, like/unlike, and comment operations. Like/comment creation also creates a notification for another user's post; those paired writes use Prisma transactions.
- **Profile:** `src/actions/profile.action.ts` owns profile and post reads plus profile updates and follow-state lookup. `src/actions/user.action.ts` synchronizes Clerk users, resolves the local user ID, suggests users, and toggles follows.
- **Notifications:** `src/actions/notification.action.ts` reads notifications for the resolved local user. Its mark-read action accepts notification IDs and updates rows by ID; the inspected implementation does not scope that update to the authenticated recipient. Treat this as a security gap to fix and verify before relying on the action.

## Current boundaries and gaps

- Server and client code are separated by App Router and `'use client'` directives, but feature logic and Prisma calls currently live directly in exported Server Action modules.
- Runtime schema validation was not found in the inspected action modules. TypeScript signatures alone do not validate form or action input.
- Feed, profile-post, liked-post, comments, likes, and notification reads currently have no pagination in the inspected queries.
- Profile edit and follow actions return status objects, but client components do not consistently surface failed results.
- No automated test files, test runner configuration, or runtime measurements were found during this documentation pass.
- `src/app/profile/[username]/page.jsx` is JavaScript inside an otherwise TypeScript-oriented project and suppresses a framework type error with `@ts-ignore`.

These are static-inspection findings, not a complete security review or proof of runtime behavior. Track fixes and validation as focused work; update this overview when the implemented boundaries materially change.

## Related records

- [Project guide ADR](adr/0001-unified-project-guide.md)
- [Technology inventory](stack/000-stack-inventory.md)
- [Testing baseline](testing/000-testing-baseline.md)
- [Operations baseline](operations/000-operations-baseline.md)
- [Project rules](RULES.md)
- [Documentation guide](README.md)
