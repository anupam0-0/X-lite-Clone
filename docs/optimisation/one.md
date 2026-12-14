Here is a summary of all the optimizations implemented...

* **Feed Hydration & Layout**
  * **Eliminated post-hydration layout shift & pagination shuffling** in [MasonryFeed.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/MasonryFeed.tsx)
    * Replaced `useSyncExternalStore` (`getServerColumnCount() === 1` → client `4–5` columns, which caused `0.10`–`0.296` initial-load CLS) with responsive CSS multi-column batches (`columns-1 sm:columns-2 lg:columns-3 xl:columns-4 min-[1800px]:columns-5 gap-4`).
    * Separated `initialItems` (SSR batch) from `extraPages: Posts[]` so each `loadMore()` appends its own immutable batch container, keeping existing cards at fixed coordinates (`shiftedCount: 0` across pagination).

* **Re-render & State Isolation**
  * **Memoized feed & text components**
    * Wrapped `PostCard` ([PostCard.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/PostCard.tsx)), `RichText` ([RichText.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/RichText.tsx)), `CreatePost` ([CreatePost.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/CreatePost.tsx)), and `AuthorHoverCard` ([AuthorHoverCard.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/AuthorHoverCard.tsx)) in `React.memo`.
    * Memoized `authorTrigger` inside `PostCard` with `useMemo` so card state changes (likes, bookmarks, view counts) don't re-render `AuthorHoverCard`.
    * Existing cards no longer re-render during infinite-scroll pagination, and `RichText` no longer re-runs regex parsing on unrelated card updates.
  * **Isolated reply draft state** in [ReplyComposer.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/ReplyComposer.tsx)
    * Extracted the inline and modal reply inputs into a standalone `ReplyComposer` (`variant="inline"` / `variant="modal"`) that owns `draft` and `isSubmitting`.
    * Typing a reply only re-renders `ReplyComposer` instead of the entire `PostCard` or [PostDetailModal.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/PostDetailModal.tsx).
  * **Stabilized modal listeners**
    * Wrapped `handleCloseDetail` and `handleCommentAdded` in `useCallback` in `PostCard` so `PostDetailModal`'s `Escape` key listener and body scroll-lock `useEffect` don't tear down and re-attach on card updates.
  * **Cached timestamp formatting** in [FormattedTime.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/FormattedTime.tsx)
    * Created a `React.memo` + `useMemo` wrapper around `toISOString()`, `toLocaleString()`, and `formatCompactTime()` and used it across `PostCard`, `PostDetailModal`, and notifications.
    * Added `suppressHydrationWarning` on `<time>` to prevent SSR vs. client locale formatting hydration mismatches in `title`.

* **Observers & Auth Subscriptions**
  * **Shared single view-tracking observer** in [PostCard.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/PostCard.tsx)
    * Replaced per-card `new IntersectionObserver(...)` instances with one module-level `getSharedViewObserver()` backed by a `WeakMap` (`viewCallbacks`).
  * **Removed per-card `useUser()` subscriptions**
    * Removed `useUser()` from `PostCard` and `PostDetailModal` (using `isSignedIn = Boolean(dbUserId)` instead) and moved `useUser()` into `ReplyComposer` so Clerk's user context is only read when a reply box is mounted.

* **Browser Paint & Image Delivery**
  * **Off-screen paint skipping** in [PostCard.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/PostCard.tsx)
    * Added `[content-visibility:auto] [contain-intrinsic-size:auto_320px]` to `<article>` so Chromium skips layout and paint for off-screen cards in long feeds.
  * **Responsive image optimization**
    * Added `images.remotePatterns` (`http` & `https`) in [next.config.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/next.config.ts).
    * Switched `PostCard` feed images from raw `<img>` to `next/image` (`<Image fill sizes="..." loading={priority ? "eager" : undefined} fetchPriority={priority ? "high" : undefined} />`), replacing Next.js 16's deprecated `priority` prop so above-the-fold LCP images are eagerly fetched with high priority and remote images (Backblaze B2, Unsplash, etc.) are resized and served in modern formats.

* **Other Pages (Explore, Profile, Notifications)**
  * [explore/page.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/explore/page.tsx): Added `priority={index < 4}` for above-the-fold images and `prefetch={false}` on People search profile links.
  * [ProfilePageClient.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/profile/%5Busername%5D/ProfilePageClient.tsx): Added `priority={index < 4}` on the initial Posts tab.
  * [notifications/page.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/notifications/page.tsx) & [NotificationsClient.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/notifications/NotificationsClient.tsx): Converted `/notifications` from a client-side `useEffect` fetch waterfall into a dynamic Server Component (`export const dynamic = "force-dynamic"`) that loads `getNotifications()` on the server, while keeping `unreadCount`/`filteredNotifications` memoized with `useMemo`, `<FormattedTime />`, and `loading="lazy" decoding="async"` on post thumbnails.

* **Server & Database Latency**
  * **Database indexes** in [schema.prisma](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/prisma/schema.prisma) (synced via `bunx prisma db push`):
    * Added `@@index([createdAt, id])` and `@@index([authorId, createdAt])` on `Post`.
    * Added `@@index([postId, createdAt])` on `Comment`.
    * Added `@@index([postId])` on `Like`, `Repost`, and `Bookmark` (removing redundant `@@index([userId, postId])` already covered by `@@unique([userId, postId])`).
    * Added `@@index([followingId])` on `Follows` (removing redundant `@@index([followerId, followingId])` already covered by `@@id`).
  * **Action optimizations:**
    * Bounded `getNotifications()` in [notification.action.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/actions/notification.action.ts) with `take: 50`.
    * Bounded `getPosts()` (`take: 30`) and `getUserPosts()` / `getUserLikedPosts()` / `getUserBookmarkedPosts()` (`take: 50`) in [post.action.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/actions/post.action.ts) and [profile.action.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/actions/profile.action.ts).
    * Parallelized `findUnique` checks in `toggleLike()` and `toggleRepost()` via `Promise.all`, simplified `toggleBookmark()` to `deleteMany` → `create`, and narrowed `isFollowing()` with `select: { followerId: true }`.

* **Verification, Edge Profiling & Bundle Audit**
  * `bunx tsc --noEmit` and `bunx prisma validate` passed with `0` errors.
  * `bun run build` (`next build`) compiled in `10.1s` and passed TypeScript in `18.3s` (before hitting Bun's worker bug during `Collecting page data`); compiled production client chunks in `.next/static/chunks/` total **`1,046.9 KB`** across `25` files (largest: `202.4 KB` `react-dom`, `161.7 KB` Next runtime, `100.0 KB` `@clerk`, `77.5 KB` `react-dom`/`@clerk`, `56.3 KB` `date-fns`).
  * **Edge DevTools & Lighthouse (`http://localhost:3000/`, dev server):**
    * **CLS:** `0.10` → **`0.00`** (`CLSCulprits` eliminated; `0` shifted cards on pagination).
    * **LCP:** `4,582 ms` → **`4,151 ms`** (`LCPDiscovery` `fetchpriority=high` check passed; remaining `2,171 ms` load delay is dev-mode JS parsing).
    * **Lighthouse (Desktop):** Accessibility **`100`** (fixed `label-content-name-mismatch` on `PostCard` action buttons using `<span className="sr-only">` instead of mismatched `aria-label`), SEO **`100`**, Agentic Browsing `70` → **`100`**, Best Practices `73` → **`77`** (`errors-in-console` fixed; only Clerk's cross-origin `accounts.dev` dev third-party cookie audits remain — `45` passed, `2` failed).
    * Verified `/`, `/explore`, `/profile/arjunm`, `/notifications`, and `PostDetailModal` in Edge with `0` console errors and `0` broken images.
  * Updated [mcp_config.json](file:///c:/Users/Anupam/.gemini/antigravity/mcp_config.json) to launch a Bun-patched global install of `chrome-devtools-mcp@1.16.0` with `bun.exe` for Edge.