import { NextResponse } from "next/server";
import { getDbUserId } from "@/actions/user.action";
import { createPresignedUploadUrl } from "@/lib/s3";

export async function POST(req: Request) {
  try {
    const userId = await getDbUserId();
    if (!userId) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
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
