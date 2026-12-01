import { afterEach, beforeEach, describe, expect, it } from "bun:test";
import { mockGetSignedUrl, mockS3Send } from "../helpers/mock-env";
import {
  MAX_IMAGE_SIZE_BYTES,
  buildImageObjectKey,
  createPresignedReadUrl,
  createPresignedUploadUrl,
  deleteImageByUrl,
  deleteImageObject,
  extractKeyFromImageUrl,
  getPublicImageUrl,
  getS3Config,
  resetS3Client,
  resolveImageReadUrl,
  resolvePostImageUrls,
  uploadImageBuffer,
  validateImageUpload,
} from "@/lib/s3";

const ORIGINAL_ENV = { ...process.env };

function setValidS3Env(overrides: Record<string, string | undefined> = {}) {
  process.env.AWS_REGION = "us-east-1";
  process.env.AWS_S3_BUCKET_NAME = "x-clone-images";
  process.env.AWS_ACCESS_KEY_ID = "test-access-key";
  process.env.AWS_SECRET_ACCESS_KEY = "test-secret-key";
  delete process.env.AWS_S3_ENDPOINT;
  delete process.env.AWS_S3_PUBLIC_URL;
  for (const [k, v] of Object.entries(overrides)) {
    if (v === undefined) delete process.env[k];
    else process.env[k] = v;
  }
}

describe("s3 wrapper unit tests", () => {
  beforeEach(() => {
    resetS3Client();
    setValidS3Env();
    mockS3Send.mockReset();
    mockS3Send.mockResolvedValue({});
    mockGetSignedUrl.mockReset();
    mockGetSignedUrl.mockResolvedValue("https://signed.example.com/upload");
  });

  afterEach(() => {
    process.env = { ...ORIGINAL_ENV };
    resetS3Client();
  });

  describe("getS3Config", () => {
    it("reads required and optional S3 environment variables", () => {
      setValidS3Env({
        AWS_S3_ENDPOINT: "https://r2.example.com",
        AWS_S3_PUBLIC_URL: "https://cdn.example.com",
      });
      expect(getS3Config()).toEqual({
        region: "us-east-1",
        bucket: "x-clone-images",
        accessKeyId: "test-access-key",
        secretAccessKey: "test-secret-key",
        endpoint: "https://r2.example.com",
        publicUrl: "https://cdn.example.com",
      });
    });

    it("throws a descriptive error listing missing variables", () => {
      delete process.env.AWS_REGION;
      delete process.env.AWS_S3_BUCKET_NAME;
      expect(() => getS3Config()).toThrow(
        "Missing required AWS S3 environment variables: AWS_REGION, AWS_S3_BUCKET_NAME"
      );
    });

    it("normalizes scheme-less endpoint and infers region for Backblaze B2", () => {
      setValidS3Env({
        AWS_REGION: undefined,
        AWS_S3_ENDPOINT: "s3.us-north-003.backblazeb2.com",
      });
      expect(getS3Config()).toEqual({
        region: "us-north-003",
        bucket: "x-clone-images",
        accessKeyId: "test-access-key",
        secretAccessKey: "test-secret-key",
        endpoint: "https://s3.us-north-003.backblazeb2.com",
        publicUrl: undefined,
      });
    });
  });

  describe("validateImageUpload", () => {
    it("accepts allowed MIME types within size limit", () => {
      expect(() =>
        validateImageUpload({ contentType: "image/png", sizeBytes: 1024 })
      ).not.toThrow();
      expect(() =>
        validateImageUpload({
          contentType: "image/webp",
          sizeBytes: MAX_IMAGE_SIZE_BYTES,
        })
      ).not.toThrow();
    });

    it("rejects unsupported MIME types", () => {
      expect(() =>
        validateImageUpload({ contentType: "application/pdf", sizeBytes: 100 })
      ).toThrow('Unsupported image type "application/pdf"');
    });

    it("rejects zero, negative, or NaN sizes", () => {
      expect(() =>
        validateImageUpload({ contentType: "image/jpeg", sizeBytes: 0 })
      ).toThrow("Image file cannot be empty");
      expect(() =>
        validateImageUpload({ contentType: "image/jpeg", sizeBytes: -5 })
      ).toThrow("Image file cannot be empty");
    });

    it("rejects files larger than MAX_IMAGE_SIZE_BYTES", () => {
      expect(() =>
        validateImageUpload({
          contentType: "image/jpeg",
          sizeBytes: MAX_IMAGE_SIZE_BYTES + 1,
        })
      ).toThrow("exceeds maximum allowed");
    });
  });

  describe("buildImageObjectKey", () => {
    it("sanitizes path traversal and preserves lowercase extension", () => {
      const key = buildImageObjectKey({
        userId: "user_123",
        filename: "../../evil/Photo.PNG",
      });
      expect(key).toMatch(/^posts\/user_123\/\d+-[0-9a-f-]+\.png$/);
    });

    it("supports custom folder and falls back to .bin when extension is missing", () => {
      const key = buildImageObjectKey({
        userId: "user_1",
        filename: "avatar",
        folder: "/avatars/",
      });
      expect(key).toMatch(/^avatars\/user_1\/\d+-[0-9a-f-]+\.bin$/);
    });

    it("throws when userId has no valid characters", () => {
      expect(() =>
        buildImageObjectKey({ userId: "///", filename: "a.jpg" })
      ).toThrow("Valid userId is required");
    });
  });

  describe("getPublicImageUrl & extractKeyFromImageUrl", () => {
    it("uses standard AWS S3 virtual-hosted URL by default", () => {
      const url = getPublicImageUrl("posts/u1/pic.jpg");
      expect(url).toBe(
        "https://x-clone-images.s3.us-east-1.amazonaws.com/posts/u1/pic.jpg"
      );
      expect(extractKeyFromImageUrl(url)).toBe("posts/u1/pic.jpg");
    });

    it("uses AWS_S3_PUBLIC_URL when configured", () => {
      setValidS3Env({ AWS_S3_PUBLIC_URL: "https://cdn.example.com/" });
      const url = getPublicImageUrl("/posts/u1/pic.png");
      expect(url).toBe("https://cdn.example.com/posts/u1/pic.png");
      expect(extractKeyFromImageUrl(url)).toBe("posts/u1/pic.png");
    });

    it("uses AWS_S3_ENDPOINT path-style URL when endpoint is configured", () => {
      setValidS3Env({ AWS_S3_ENDPOINT: "http://localhost:9000/" });
      const url = getPublicImageUrl("posts/u1/pic.webp");
      expect(url).toBe("http://localhost:9000/x-clone-images/posts/u1/pic.webp");
      expect(extractKeyFromImageUrl(url)).toBe("posts/u1/pic.webp");
    });

    it("returns null for empty or external URLs", () => {
      expect(extractKeyFromImageUrl("")).toBeNull();
      expect(extractKeyFromImageUrl("https://evil.com/other.png")).toBeNull();
    });
  });

  describe("presigned URLs, buffer upload, and deletion", () => {
    it("creates a presigned upload URL with key and publicUrl", async () => {
      const res = await createPresignedUploadUrl({
        userId: "user_1",
        filename: "cat.jpg",
        contentType: "image/jpeg",
        sizeBytes: 2048,
        expiresInSeconds: 120,
      });

      expect(res.uploadUrl).toBe("https://signed.example.com/upload");
      expect(res.expiresIn).toBe(120);
      expect(res.key).toMatch(/^posts\/user_1\/.*\.jpg$/);
      expect(res.publicUrl).toBe(
        `https://x-clone-images.s3.us-east-1.amazonaws.com/${res.key}`
      );
      expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    });

    it("creates a presigned read URL and rejects empty key", async () => {
      await expect(createPresignedReadUrl("")).rejects.toThrow(
        "S3 object key is required"
      );
      const url = await createPresignedReadUrl("posts/u1/cat.jpg", 60);
      expect(url).toBe("https://signed.example.com/upload");
      expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    });

    it("uploads an image buffer via PutObjectCommand", async () => {
      const buf = Buffer.from("fake-image-bytes");
      const res = await uploadImageBuffer({
        userId: "user_1",
        filename: "photo.png",
        contentType: "image/png",
        body: buf,
      });

      expect(res.key).toMatch(/^posts\/user_1\/.*\.png$/);
      expect(mockS3Send).toHaveBeenCalledTimes(1);
    });

    it("deletes object by key and rejects blank keys", async () => {
      await expect(deleteImageObject("  ")).rejects.toThrow(
        "S3 object key is required"
      );
      await deleteImageObject("posts/user_1/photo.png");
      expect(mockS3Send).toHaveBeenCalledTimes(1);
    });

    it("deleteImageByUrl deletes matching S3 URLs and skips external URLs", async () => {
      const external = await deleteImageByUrl("https://images.unsplash.com/a.jpg");
      expect(external).toBe(false);
      expect(mockS3Send).not.toHaveBeenCalled();

      const owned = await deleteImageByUrl(
        "https://x-clone-images.s3.us-east-1.amazonaws.com/posts/u1/a.jpg"
      );
      expect(owned).toBe(true);
      expect(mockS3Send).toHaveBeenCalledTimes(1);
    });

    it("resolveImageReadUrl signs owned S3 URLs and passes through empty/external URLs", async () => {
      expect(await resolveImageReadUrl(null)).toBeNull();
      expect(await resolveImageReadUrl("")).toBe("");
      expect(await resolveImageReadUrl("https://images.unsplash.com/a.jpg")).toBe(
        "https://images.unsplash.com/a.jpg"
      );
      expect(mockGetSignedUrl).not.toHaveBeenCalled();

      const signed = await resolveImageReadUrl(
        "https://x-clone-images.s3.us-east-1.amazonaws.com/posts/u1/a.jpg"
      );
      expect(signed).toBe("https://signed.example.com/upload");
      expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    });

    it("resolvePostImageUrls signs owned post images and leaves others unchanged", async () => {
      const posts = [
        { id: "p1", image: null },
        { id: "p2", image: "https://images.unsplash.com/a.jpg" },
        {
          id: "p3",
          image: "https://x-clone-images.s3.us-east-1.amazonaws.com/posts/u1/a.jpg",
        },
      ];

      const resolved = await resolvePostImageUrls(posts);
      expect(resolved[0].image).toBeNull();
      expect(resolved[1].image).toBe("https://images.unsplash.com/a.jpg");
      expect(resolved[2].image).toBe("https://signed.example.com/upload");
      expect(mockGetSignedUrl).toHaveBeenCalledTimes(1);
    });
  });
});
