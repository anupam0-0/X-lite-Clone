# Sprint 001: Post Image Uploads with Vercel Blob

**Status:** Planned  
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

Not started. Fill this section with what shipped, actual verification results, deviations, and follow-up when the sprint is completed.
