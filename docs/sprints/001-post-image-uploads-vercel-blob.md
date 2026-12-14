# Sprint 001: Post Image Uploads with Vercel Blob

**Status:** Complete (deviated to Backblaze B2 S3; test & cleanup items shifted to Sprint 003)  
**Type:** Product capability / media storage  
**Decision:** [ADR-0002](../adr/0002-vercel-blob-for-post-images.md)

## Goal

Let a signed-in user attach one image to a post using Vercel Blob, while keeping text-only posting available.

## Current baseline

- `Post.image` is an optional URL and the post card can render an image URL.
- The former UploadThing wrapper and composer controls were inactive and have been removed.
- There is no upload endpoint, Blob SDK dependency, or Blob token configured in this repository.

## Planned scope

- Add Vercel Blob's authenticated client-upload flow. The server authorizes the signed-in user before generating an upload token; the browser sends image bytes directly to Blob.
- Accept JPEG, PNG, or WebP. Begin with a 5 MiB maximum and confirm that limit against product needs before implementation.
- Provide preview, progress, cancel/remove, and clear failure feedback in the composer.
- Save the resulting Blob URL to `Post.image` with the post, and confirm the published post renders it.
- Preserve text-only posts and reject unauthenticated uploads and unsupported/oversized files.
- Handle abandoned uploads, upload success followed by post-creation failure, and image cleanup when a post is deleted; define and implement safe orphan cleanup.
- Configure `BLOB_READ_WRITE_TOKEN` for development/preview/production without committing secrets. For local upload-completion callbacks, use a public tunnel and `VERCEL_BLOB_CALLBACK_URL` if needed.

Implementation references: [Vercel Blob client uploads](https://vercel.com/docs/vercel-blob/client-upload) and [Blob SDK](https://vercel.com/docs/vercel-blob/using-blob-sdk). Follow the documented token-generation and completion-callback flow; authenticate and authorize in the token-generation handler. Vercel cannot call `localhost` for completion callbacks, so local end-to-end callback verification needs a public tunnel.

## Out of scope

Multiple images, video, image editing/cropping, private media, transformations, and a provider migration layer.

## Acceptance and verification

- A signed-in user can attach an allowed image and publish a post; the saved URL survives reload and the post card displays it.
- Text-only posting still works. Signed-out, invalid-type, oversized, canceled, and failed requests do not create an invalid post.
- Upload authorization and object cleanup behavior are covered by focused tests; record exact checks and results in the sprint outcome.
- Deleting a post removes its associated Blob object without permitting deletion of another user's object.
- Confirm the configured size limit, local development path, and required environment variable using current Vercel Blob documentation during implementation.

## Outcome

- **Shipped (with provider deviation):**
  - Implemented authenticated image uploads using **Backblaze B2 (S3-compatible)** via [src/app/api/upload](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/app/api/upload) and [src/lib/s3.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/lib/s3.ts) (`@aws-sdk/client-s3`, `@aws-sdk/s3-request-presigner`) instead of Vercel Blob.
  - Added signed read URL resolution (`resolveImageReadUrl`, `resolvePostImageUrls`) and S3 object deletion on post delete (`deleteImageByUrl` in [post.action.ts](file:///c:/Users/Anupam/Desktop/preD/project/x-clone/src/actions/post.action.ts)).
  - Verified live rendering of Backblaze B2 images in `PostCard` via Edge DevTools (`complete: true`, `naturalWidth > 0`, HTTP `200`).
- **Shifted to [Sprint 003](003-production-cwv-auth-e2e-and-media.md) (Incomplete):**
  - Focused automated tests for upload authorization and S3 object deletion/ownership checks.
  - Orphan cleanup handling for abandoned uploads and upload-success followed by post-creation failure.
  - Superseding [ADR-0002](../adr/0002-vercel-blob-for-post-images.md) to document the Backblaze B2 S3 decision.
