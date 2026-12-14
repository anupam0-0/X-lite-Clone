## About the Project

X-lite-Clone is a full-stack X (formerly Twitter) clone built as a unified Next.js App Router application.

**Live Demo:** https://x-lite-clone.vercel.app

### Built With

- [Next.js 16](https://nextjs.org/) (App Router, Turbopack)
- [React 19](https://react.dev/) & [TypeScript](https://www.typescriptlang.org/)
- [Clerk](https://clerk.com/) (Authentication)
- [Prisma 7](https://www.prisma.io/) & [PostgreSQL](https://www.postgresql.org/) ([Neon](https://neon.tech/))
- [Backblaze B2](https://www.backblaze.com/cloud-storage) (S3-compatible media storage via `@aws-sdk/client-s3`)
- [Tailwind CSS 4](https://tailwindcss.com/) & [Radix UI](https://www.radix-ui.com/)

## Getting Started

Follow these steps to set up and run the project locally.

### Prerequisites

- [Bun](https://bun.sh/) (package manager, dev server, and test runner)
- [Node.js 24.x](https://nodejs.org/) (required for `next build` / `next start`)
- PostgreSQL database (e.g. Neon)
- Clerk application & Backblaze B2 (or S3-compatible) bucket

### Installation

1. **Clone the repository:**

   ```bash
   git clone https://github.com/anupam0-0/X-lite-Clone.git
   cd X-lite-Clone
   ```

2. **Enable repository Git hooks:**

   ```bash
   git config core.hooksPath .githooks
   ```

3. **Install dependencies:**

   ```bash
   bun install
   ```

4. **Set up environment variables:**

   Create a `.env` file in the root directory:

   ```env
   DATABASE_URL=your_postgresql_database_url

   NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY=your_clerk_publishable_key
   CLERK_SECRET_KEY=your_clerk_secret_key

   AWS_REGION=your_s3_or_b2_region
   AWS_S3_BUCKET_NAME=your_bucket_name
   AWS_ACCESS_KEY_ID=your_access_key_id
   AWS_SECRET_ACCESS_KEY=your_secret_access_key
   AWS_S3_ENDPOINT=https://s3.your-region.backblazeb2.com
   AWS_S3_PUBLIC_URL=https://your-public-bucket-url
   ```

5. **Sync the database schema:**

   ```bash
   bunx prisma db push
   ```

### Running & Testing

- **Start the development server:**

  ```bash
  bun run dev
  ```

  Open http://localhost:3000 in your browser.

- **Run typecheck, lint, and tests:**

  ```bash
  bunx tsc --noEmit
  bun run lint
  bun test
  ```

- **Production build & server (uses Node.js 24+):**

  ```bash
  bun run build
  bun run start
  ```

## Contributing

1. Create a feature branch (`git switch -b feat/your-feature`).
2. Write [Conventional Commits](https://www.conventionalcommits.org/) (`feat:`, `fix:`, `docs:`, `test:`, `chore:`, `sec:`, `perf:`).
3. Push your branch (`git push -u origin feat/your-feature`) and open a Pull Request using [pull_request_template.md](.github/pull_request_template.md) — direct pushes to `main` are blocked by `.githooks/pre-push` and GitHub branch rulesets.

## License

Distributed under the MIT License. See `LICENSE` for more information.
