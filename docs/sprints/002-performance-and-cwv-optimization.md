# Sprint 002: Frontend, Server/DB & CWV Optimization

**Date:** 2026-12-13  
**Status:** Complete (verification & media carryovers shifted to Sprint 003)  
**Type:** Performance, reliability & accessibility optimization

## Goal

Eliminate layout shifts, pagination shuffling, unnecessary re-renders, client-side fetch waterfalls, and missing database indexes across the feed and core routes, and verify results in Edge DevTools and Lighthouse.

## Outcome

- **Frontend Render, Layout & Accessibility:**
  - **Zero-CLS & non-shuffling feed** in [MasonryFeed.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/MasonryFeed.tsx):
    - Replaced `useSyncExternalStore` (`1` → `4–5` columns) with responsive CSS multi-column batches (`columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4`).
    - Separated `initialItems` from `extraPages: Posts[]` so infinite-scroll pagination appends immutable batches (`shiftedCount: 0`).
  - **Re-render & state isolation:**
    - Memoized `PostCard`, `RichText`, `CreatePost`, `AuthorHoverCard`, and `FormattedTime`; isolated reply draft state in [ReplyComposer.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/ReplyComposer.tsx).
    - Replaced per-card `IntersectionObserver` instances with one shared observer in [PostCard.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/PostCard.tsx).
    - Removed per-card `useUser()` subscriptions in `PostCard` and `PostDetailModal`.
  - **Image & hydration fixes:**
    - Replaced deprecated Next.js 16 `priority` with `loading="eager"` and `fetchPriority="high"` for above-the-fold images in `PostCard`.
    - Added `suppressHydrationWarning` on `<time>` in [FormattedTime.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/FormattedTime.tsx) to fix locale hydration mismatches.
    - Fixed Lighthouse `label-content-name-mismatch` on `PostCard` action buttons using `<span className="sr-only">` labels.

- **Server, Database & `/notifications` Waterfall:**
  - Converted [notifications/page.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/notifications/page.tsx) to a dynamic Server Component (`export const dynamic = "force-dynamic"`) with [NotificationsClient.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/notifications/NotificationsClient.tsx).
  - Added indexes in [schema.prisma](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/prisma/schema.prisma) (`Post`, `Comment`, `Like`, `Repost`, `Bookmark`, `Follows`) and synced with Neon Postgres (`bunx prisma db push`).
  - Bounded `getNotifications()` (`take: 50`), `getPosts()` (`take: 30`), and profile post queries (`take: 50`); parallelized `findUnique` checks in `toggleLike()` and `toggleRepost()`, simplified `toggleBookmark()` to `deleteMany` → `create`, and narrowed `isFollowing()`.

- **Verification:**
  - `bunx tsc --noEmit` and `bunx prisma validate` passed (`0` errors).
  - **Edge DevTools (`http://localhost:3000/`, dev server):** CLS `0.10` → `0.00`, LCP `4,582 ms` → `4,151 ms` (dev), pagination `shiftedCount: 0`.
  - **Lighthouse (Desktop, dev server):** Accessibility `100`, SEO `100`, Agentic Browsing `70` → `100`, Best Practices `73` → `77` (`45` passed, `2` failed from Clerk dev `accounts.dev` third-party cookies).
  - **Production chunks (`.next/static/chunks/`):** `25` files, `1,046.9 KB` total uncompressed.

- **Shifted to [Sprint 003](003-production-cwv-auth-e2e-and-media.md) (Incomplete):**
  - Authenticated Edge testing & profiling (`CreatePost`, `ReplyComposer` typing/submission, `Like`/`Bookmark`, `/notifications` with live unread items).
  - Full production build (`next build` + `next start`) and production LCP/INP profiling (blocked locally by Bun's `Collecting page data` worker bug without Node.js 24).
  - Addressing `ImageDelivery` animated GIF optimization (`74.9 KB` flagged) and Clerk production first-party domain cookies.
