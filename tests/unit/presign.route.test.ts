import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mockAuth, mockGetSignedUrl, resetUnitMocks } from "../helpers/mock-env";
import { POST } from "@/app/api/upload/presign/route";
import { resetS3Client } from "@/lib/s3";

const ORIGINAL_ENV = { ...process.env };

describe("POST /api/upload/presign", () => {
  let prisma: ReturnType<typeof resetUnitMocks>;

  beforeEach(() => {
    prisma = resetUnitMocks();
    resetS3Client();
    process.env.AWS_REGION = "us-north-003";
    process.env.AWS_S3_BUCKET_NAME = "x-clone-media";
    process.env.AWS_ACCESS_KEY_ID = "test-key";
    process.env.AWS_SECRET_ACCESS_KEY = "test-secret";
    process.env.AWS_S3_ENDPOINT = "s3.us-north-003.backblazeb2.com";
    mockGetSignedUrl.mockReset();
    mockGetSignedUrl.mockResolvedValue("https://signed.example.com/put");
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    resetS3Client();
  });

  it("returns 401 when unauthenticated", async () => {
    mockAuth.mockResolvedValue({ userId: null });
    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      body: JSON.stringify({
        filename: "pic.png",
        contentType: "image/png",
        sizeBytes: 1000,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(401);
  });

  it("returns 400 when filename is missing", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      body: JSON.stringify({
        filename: "   ",
        contentType: "image/png",
        sizeBytes: 1000,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    expect(await res.json()).toEqual({ error: "Filename is required" });
  });

  it("returns 400 when image type is unsupported", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      body: JSON.stringify({
        filename: "doc.pdf",
        contentType: "application/pdf",
        sizeBytes: 1000,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(400);
    const data = await res.json();
    expect(data.error).toContain("Unsupported image type");
  });

  it("returns 200 with presigned uploadUrl, key, and publicUrl", async () => {
    mockAuth.mockResolvedValue({ userId: "clerk_1" });
    prisma.user.findUnique.mockResolvedValue({ id: "db_1" });

    const req = new Request("http://localhost/api/upload/presign", {
      method: "POST",
      body: JSON.stringify({
        filename: "photo.jpg",
        contentType: "image/jpeg",
        sizeBytes: 2048,
      }),
    });

    const res = await POST(req);
    expect(res.status).toBe(200);
    const data = await res.json();
    expect(data.uploadUrl).toBe("https://signed.example.com/put");
    expect(data.key).toMatch(/^posts\/db_1\/.*\.jpg$/);
    expect(data.publicUrl).toBe(
      `https://s3.us-north-003.backblazeb2.com/x-clone-media/${data.key}`
    );
    expect(data.expiresIn).toBe(300);
  });
});
