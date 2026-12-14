# Sprint 003b (Intermediary): CI/CD Smoke Checks & Runtime Monitoring

**Status:** In Progress  
**Type:** Reliability, post-deploy verification & observability

## Goal

Ensure production deployments are automatically verified at runtime after Vercel finishes building, so silent runtime crashes (like missing environment variables) are caught immediately without manual checking.

---

## Issues We Are Facing

1. **Green builds can still crash at runtime (`500 Internal Server Error`)**  
   - GitHub Actions CI (`lint`, `tsc`, mocked `bun test`, `next build`) and Vercel's build step only verify that the app *compiles*.  
   - Missing runtime-only environment variables (e.g., `CLERK_SECRET_KEY` in `/middleware`) still produce a `READY` deployment on Vercel, while every visitor hits a `500`.
2. **No automated post-deploy smoke check**  
   - After Vercel deploys `main`, nothing automatically requests `https://x-lite-clone.vercel.app` to confirm `200 OK` and expected security headers.
3. **No proactive runtime alerting**  
   - Without an external alert (Sentry or Vercel Log Drain), runtime errors are only noticed when a user hits the site or when checked manually in Vercel Runtime Errors / IDE.
4. **Preview URLs are SSO-protected**  
   - Vercel preview URLs (`*-anupam0-0s-projects.vercel.app`) require Vercel SSO login, so unauthenticated `curl` smoke checks must target the public production domain (`https://x-lite-clone.vercel.app`) after `Production` deployments.

---

## Proposed Solutions

1. **Automated Post-Deploy Smoke Check (`.github/workflows/smoke-check.yml`)**
   - Trigger automatically on GitHub `deployment_status` when Vercel finishes a `Production` deployment (`state == 'success'`), plus `workflow_dispatch` for manual runs.
   - Verify `/` and `/explore` on `https://x-lite-clone.vercel.app` return `HTTP 200` (with retry/backoff for DNS/alias propagation).
   - Verify OWASP security headers (`content-security-policy`, `strict-transport-security`, `x-content-type-options`) are present in the live response.
   - If the smoke check fails, GitHub Actions marks the run ❌ and notifies via GitHub email/notifications.
2. **Runtime Error Alerting (Future / Optional)**
   - Connect a Vercel Log Drain or Sentry for instant alerts on `500` spikes or structured security logs (`unauthorized_upload_presign`, `upload_presign_rate_limited`).

---

## Tasks

- [x] Document production runtime blind spots and proposed solutions in Sprint 003b
- [x] Add `.github/workflows/smoke-check.yml` for automated post-deploy `200 OK` and security header verification on `https://x-lite-clone.vercel.app`
- [ ] Optional: Configure Sentry or Vercel Log Drain for real-time `500` alerting
