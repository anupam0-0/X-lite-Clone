import { NextResponse } from "next/server";
import { getDbUserId } from "@/actions/user.action";
import { createPresignedUploadUrl } from "@/lib/s3";
import { checkRateLimit } from "@/lib/rate-limit";

const UPLOAD_RATE_LIMIT = 20;
const UPLOAD_RATE_WINDOW_MS = 60_000;

export async function POST(req: Request) {
  try {
    const userId = await getDbUserId();
    if (!userId) {
      console.warn(
        JSON.stringify({ event: "unauthorized_upload_presign", status: 401 })
      );
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const rate = checkRateLimit({
      namespace: "upload-presign",
      key: userId,
      limit: UPLOAD_RATE_LIMIT,
      windowMs: UPLOAD_RATE_WINDOW_MS,
    });
    if (!rate.allowed) {
      console.warn(
        JSON.stringify({
          event: "upload_presign_rate_limited",
          userId,
          retryAfterSeconds: rate.retryAfterSeconds,
        })
      );
      return NextResponse.json(
        { error: "Too many upload requests. Please try again shortly." },
        {
          status: 429,
          headers: { "Retry-After": String(rate.retryAfterSeconds) },
        }
      );
    }

    let body: Record<string, unknown>;
    try {
      body = await req.json();
    } catch {
      return NextResponse.json(
        { error: "Invalid JSON request body" },
        { status: 400 }
      );
    }

    const filename = typeof body?.filename === "string" ? body.filename : "";
    const contentType =
      typeof body?.contentType === "string" ? body.contentType : "";
    const sizeBytes = Number(body?.sizeBytes);
    const folder = body?.folder === "avatars" ? "avatars" : "posts";

    if (!filename.trim()) {
      return NextResponse.json(
        { error: "Filename is required" },
        { status: 400 }
      );
    }

    const presigned = await createPresignedUploadUrl({
      userId,
      filename,
      contentType,
      sizeBytes,
      folder,
    });

    return NextResponse.json(presigned, { status: 200 });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "Failed to create upload URL";
    const isClientError =
      message.includes("Unsupported image type") ||
      message.includes("Image file cannot be empty") ||
      message.includes("exceeds maximum allowed");

    if (!isClientError) {
      console.error("Failed to create presigned upload URL:", error);
      return NextResponse.json(
        { error: "Failed to create upload URL" },
        { status: 500 }
      );
    }

    return NextResponse.json({ error: message }, { status: 400 });
  }
}
