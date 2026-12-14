# Sprint 003: Production CWV, Authenticated E2E, Testing & Media Polish

**Status:** Planned  
**Type:** Quality assurance, production verification & media optimization

## Goal

Close out carried-over testing, authenticated Edge profiling, and full production build verification, then optimize animated media delivery and server/edge cache behavior.

---

## Pre-Incompleted (Carried Over from Sprints 001 & 002)

- **From Sprint 001 (Image Uploads & Storage)**
  - **Upload & cleanup tests**
    - [x] Add focused `bun test` coverage for [src/app/api/upload/presign](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/api/upload/presign/route.ts) authorization (reject unauthenticated, malformed JSON, invalid MIME type, oversized files, and masked 500 errors).
    - Test `deleteImageByUrl` ownership enforcement and error handling when deleting a post.
  - **Orphan media cleanup**
    - Define and implement cleanup for abandoned uploads (user uploads image, then cancels or post creation fails).
  - **Architecture record**
    - Add a superseding ADR for [ADR-0002](../adr/0002-vercel-blob-for-post-images.md) documenting the Backblaze B2 S3-compatible storage choice and presigned URL flow.

- **From Sprint 002 (Optimization & Verification)**
  - **Authenticated Edge profiling *(Deferred to Sprint 004 / E2E phase)***
    - Sign in inside the Edge MCP browser session and profile `ReplyComposer`, `CreatePost`, optimistic toggles, and live `/notifications`.
  - **Full production build & CWV trace**
    - Run `next build` + `next start` under Node.js 24 (or on Vercel Preview) to bypass Bun's `Collecting page data` worker bug.
    - Capture production Edge DevTools LCP, INP, CLS, and Lighthouse scores without dev-mode Turbopack JS overhead.
  - **Production Clerk first-party domain**
    - Configure a custom Clerk domain on production deployment so auth cookies are first-party, resolving `third-party-cookies` and `inspector-issues` (target: Lighthouse Best Practices `100`).

---

## Current Sprint Plan (Sprint 003)

- **1. Automated Test Suite (`bun test`)**
  - **Server actions (`src/actions/`)**
    - Test `getPostsPage` cursor pagination (no duplicates, accurate `nextCursor`).
    - Test `toggleLike`, `toggleRepost`, `toggleBookmark`, and `createComment` auth guards and state transitions.
    - Test `getNotifications` ownership scoping (`userId` filter) and `markNotificationsAsRead` (`id` + `userId` guard).
  - **Feed pagination stability**
    - Add component/unit tests for `MasonryFeed` verifying `initialItems` stays immutable when `extraPages` are appended.

- **2. Media & LCP Delivery Optimization**
  - **Animated media efficiency**
    - Evaluate converting or transcoding uploaded GIFs to MP4/WebM (or rendering `<video autoPlay loop muted playsInline>`) to capture the `74.9 KB` `ImageDelivery` savings flagged by Edge DevTools.
  - **Backblaze B2 + `next/image` latency**
    - Measure production `/_next/image` latency for B2 presigned URLs (currently `1,368–1,614 ms` in local dev).
    - Evaluate caching headers / CDN or direct public/CDN-backed read URLs for non-sensitive post images if `/_next/image` cache misses persist due to rotating presigned query signatures.

- **3. Final Production & Mobile Verification**
  - **Responsive & mobile viewport check**
    - Profile mobile viewport (`375×812`, `4x` CPU slowdown) in Edge DevTools for `/` and `/explore` LCP, CLS, and touch tap targets.
  - **Documentation sync**
    - Update [docs/testing/000-testing-baseline.md](../testing/000-testing-baseline.md) and [docs/operations/000-operations-baseline.md](../operations/000-operations-baseline.md) with verified test commands and production CWV baselines.

---

## Needs From You (Resolved)

- **1. Authenticated Edge Testing:** Deferred to a later E2E testing phase (Sprint 004).
- **2. Production Build Environment:** Confirmed — install **Node.js 24** locally (for `next build` / `next start` verification while keeping `bun` for everything else).

---

## Completed in Sprint 003 (CI/CD & OWASP Top 10:2025 Security)

- [x] **Automated CI/CD & PR workflow**
  - Added [.github/workflows/ci.yml](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/.github/workflows/ci.yml) (`eslint .`, `tsc --noEmit`, `bun test`, `bun audit`, `next build` on Node 24).
  - Aligned Vercel production runtime to Node `24.x`, verified `CLERK_SECRET_KEY`, and confirmed live production at `https://x-lite-clone.vercel.app`.
  - Added [.github/pull_request_template.md](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/.github/pull_request_template.md) and [.github/dependabot.yml](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/.github/dependabot.yml).
- [x] **OWASP Top 10:2025 Security Hardening**
  - **A01/A05 (Access Control, SSRF & XSS):** Added `sanitizeExternalUrl` (`http:`/`https:` only) for profile websites, bounded/validated `updateProfile` inputs, and restricted `next/image` `remotePatterns` to `https://` only.
  - **A02 (Security Misconfiguration):** Added `Content-Security-Policy`, `Strict-Transport-Security`, `Permissions-Policy`, and `X-DNS-Prefetch-Control` headers in [next.config.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/next.config.ts).
  - **A03 (Supply Chain):** Added `bun audit` to CI and weekly Dependabot updates.
  - **A06 (Insecure Design):** Added per-user sliding-window rate limiting (`src/lib/rate-limit.ts`, 20 req/min) on `/api/upload/presign` and server-side content/image bounds in `createPost` & `createComment`.
  - **A09 (Security Logging):** Added structured JSON security event logging (`unauthorized_upload_presign`, `upload_presign_rate_limited`) in `/api/upload/presign`.
  - **A10 (Exceptional Conditions):** Hardened `/api/upload/presign` against malformed JSON (`400`) and internal error leakage (`500`).
  - **Tests:** Added unit tests in `tests/unit/utils.test.ts`, `tests/unit/profile.action.test.ts`, `tests/unit/post.action.test.ts`, and `tests/unit/upload-presign.route.test.ts`.
