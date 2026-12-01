# ADR-0002: Use Vercel Blob for Post Images

**Status:** Accepted; implementation planned  
**Date:** 2026-10-01  
**Related:** [Sprint 001](../sprints/001-post-image-uploads-vercel-blob.md)

## Context

`Post.image` already stores an optional URL and post cards can render it, but the composer upload path was incomplete: it had no concrete upload route and was commented out. UploadThing packages therefore added dependencies without a usable feature. The dependency tree also retained an `effect` version with a high severity advisory for which the available UploadThing fix required a major downgrade. Image uploads are being deferred until a secure, working flow is implemented.

## Decision

Use Vercel Blob for public post images. UploadThing and its inactive client wrapper are removed. The later implementation will use Vercel Blob's authenticated client-upload flow so file bytes travel from the browser to Blob rather than through the Next.js application server. The server must authenticate the user and authorize the upload before issuing a token; the final Blob URL is saved in `Post.image` when the post is created.

## Alternatives considered

- **Keep UploadThing:** would preserve an unused integration and its dependency risk without providing a working upload route.
- **Repair or downgrade UploadThing:** possible, but the user selected Vercel Blob for the future implementation; a major downgrade would still require building and securing the missing integration.
- **Cloudinary:** strong image transformation features, beyond the current need to attach and display a post image.
- **S3 or R2 with presigned uploads:** more control and portability, with additional bucket, signing, and lifecycle configuration to own.

## Consequences and limits

- Uploads remain unavailable until Sprint 001 is implemented; text posts continue to work.
- Blob adds provider configuration, a secret token, usage cost/limits, and service dependence. Keep the token server-only and document deployment setup in operations when verified.
- Public posts imply publicly retrievable image URLs. Do not use this design for private media without revisiting access and delivery requirements.
- The implementation must validate authenticated ownership, image type and size, failed/canceled post creation, and cleanup of uploaded objects that are not attached to a post.
- Start with a single image per post. Revisit for private media, transformations, multi-region portability needs, or materially different cost/traffic.

## Evidence to record after implementation

Record the chosen limits and validation results in the sprint outcome. Add measured upload and post-creation behavior only after running the flow; do not state a performance gain before measurement.
