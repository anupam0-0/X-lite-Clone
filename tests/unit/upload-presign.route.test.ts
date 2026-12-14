import { beforeEach, describe, expect, it } from "bun:test";
import { mockAuth, resetUnitMocks } from "../helpers/mock-env";
import { POST } from "@/app/api/upload/presign/route";
import { resetRateLimiters } from "@/lib/rate-limit";

describe("POST /api/upload/presign", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
    resetRateLimiters();
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue({ userId: null });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "photo.png",
        contentType: "image/png",
        sizeBytes: 1024,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
    expect(await res.json()).toEqual({ error: "Unauthorized" });
  });

  it("returns 400 on malformed JSON body", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: "{not-valid-json",
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Invalid JSON request body" });
  });

  it("returns 400 when filename is missing", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "   ",
        contentType: "image/png",
        sizeBytes: 1024,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Filename is required" });
  });

  it("returns 400 for unsupported MIME type or oversized file", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const badTypeReq = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "payload.svg",
        contentType: "image/svg+xml",
        sizeBytes: 1024,
      }),
    });

    const badTypeRes = await POST(badTypeReq);
    expect(badTypeRes.status).toBe(400);

    const hugeReq = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "huge.png",
        contentType: "image/png",
        sizeBytes: 10 * 1024 * 1024,
      }),
    });

    const hugeRes = await POST(hugeReq);
    expect(hugeRes.status).toBe(400);
  });

  it("returns generic 500 error without leaking internal config details", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const prevBucket = process.env.AWS_S3_BUCKET_NAME;
    delete process.env.AWS_S3_BUCKET_NAME;

    try {
      const req = new Request("http://localhost/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: "photo.png",
          contentType: "image/png",
          sizeBytes: 1024,
        }),
      });

      const res = await POST(req);
      expect(res.status).toBe(500);
      expect(await res.json()).toEqual({
        error: "Failed to create upload URL",
      });
    } finally {
      if (prevBucket !== undefined) {
        process.env.AWS_S3_BUCKET_NAME = prevBucket;
      }
    }
  });

  it("returns 429 with Retry-After when rate limit is exceeded", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    for (let i = 0; i < 20; i++) {
      const req = new Request("http://localhost/api/upload/presign", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: "{bad",
      });
      await POST(req);
    }

    const blockedReq = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        filename: "photo.png",
        contentType: "image/png",
        sizeBytes: 1024,
      }),
    });

    const res = await POST(blockedReq);
    expect(res.status).toBe(429);
    expect(res.headers.get("Retry-After")).toBeTruthy();
  });
});
