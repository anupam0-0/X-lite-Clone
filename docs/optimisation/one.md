Here is a summary of all the optimizations implemented...

* **Feed Hydration & Layout**
  * **Eliminated post-hydration remount** in [MasonryFeed.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/components/MasonryFeed.tsx)
    * Replaced the `null` initial state + `useLayoutEffect` swap (`columns-*` → `flex`) with `useSyncExternalStore` (`getServerColumnCount` returning `1`, `getColumnCount`, `subscribeToColumnCount`).
    * Prevents React from unmounting and remounting every `PostCard` right after initial hydration.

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
    * Switched `PostCard` feed images from raw `<img>` to `next/image` (`<Image fill sizes="..." priority={priority} />`) so remote images (Backblaze B2, Unsplash, etc.) are resized for card width and served in modern formats.

* **Other Pages (Explore, Profile, Notifications)**
  * [explore/page.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/explore/page.tsx): Added `priority={index < 4}` for above-the-fold images and `prefetch={false}` on People search profile links.
  * [ProfilePageClient.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/profile/%5Busername%5D/ProfilePageClient.tsx): Added `priority={index < 4}` on the initial Posts tab.
  * [notifications/page.tsx](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/notifications/page.tsx): Memoized `unreadCount` and `filteredNotifications` with `useMemo`, switched timestamps to `<FormattedTime />`, and added `loading="lazy" decoding="async"` to post thumbnails.

* **Verification & Edge Profiling Setup**
  * `bun x tsc --noEmit` passed with `0` errors.
  * `bun run build` (`next build`) compiled and passed TypeScript checks (hit a Bun worker-thread bug during `Collecting page data`).
  * Started `bun run dev` at `http://localhost:3000` and updated [mcp_config.json](file:///c:/Users/Anupam/.gemini/antigravity/mcp_config.json) to launch `chrome-devtools-mcp` for Edge via `bunx.exe` instead of `npx`.