<!-- BEGIN:nextjs-agent-rules -->

## This is NOT the Next.js you know

This version has breaking changes — APIs, conventions, and file structure may all differ from your training data. Read the relevant guide in `node_modules/next/dist/docs/` (resolved from this file's directory; in monorepos the `next` package may not be visible from the repo root) before writing any code. Heed deprecation notices.

This block is written and re-added by `next dev` — verify at `node_modules/next/dist/server/lib/generate-agent-files.js`. Removing it from a diff only re-creates the uncommitted change; committing it with your work keeps the tree clean.

<!-- END:nextjs-agent-rules -->

## Git & PR Safety Guardrails

- **Never** run `git switch main`, `git merge`, `git push origin main`, or `git push --force*` without explicit, unambiguous user confirmation naming `main`.
- Keep all work on feature branches (`feat/...`, `fix/...`, `sec/...`, `perf/...`). Changes land on `main` only via GitHub Pull Requests using `.github/pull_request_template.md` after CI checks pass.
- Always write Conventional Commits (`feat:`, `fix:`, `docs:`, `perf:`, `refactor:`, `test:`, `chore:`, `sec:`, `ci:`).
- Ensure `.githooks/` (`pre-push` and `commit-msg`) is active via `git config core.hooksPath .githooks`.
