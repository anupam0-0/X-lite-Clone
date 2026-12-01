import {
  DeleteObjectCommand,
  GetObjectCommand,
  PutObjectCommand,
  S3Client,
} from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import crypto from "node:crypto";

export const ALLOWED_IMAGE_TYPES = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/gif",
] as const;

export type AllowedImageType = (typeof ALLOWED_IMAGE_TYPES)[number];

export const MAX_IMAGE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

export interface S3Config {
  region: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  endpoint?: string;
  publicUrl?: string;
}

function normalizeEndpoint(raw?: string): string | undefined {
  const trimmed = raw?.trim();
  if (!trimmed) return undefined;
  return /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
}

function inferRegionFromEndpoint(endpoint?: string): string | undefined {
  if (!endpoint) return undefined;
  const match = endpoint.match(/^https?:\/\/s3\.([a-z0-9-]+)\.backblazeb2\.com/i);
  return match?.[1];
}

export function getS3Config(): S3Config {
  const endpoint = normalizeEndpoint(process.env.AWS_S3_ENDPOINT);
  const region =
    process.env.AWS_REGION?.trim() || inferRegionFromEndpoint(endpoint);
  const bucket = process.env.AWS_S3_BUCKET_NAME?.trim();
  const accessKeyId = process.env.AWS_ACCESS_KEY_ID?.trim();
  const secretAccessKey = process.env.AWS_SECRET_ACCESS_KEY?.trim();

  const missing: string[] = [];
  if (!region) missing.push("AWS_REGION");
  if (!bucket) missing.push("AWS_S3_BUCKET_NAME");
  if (!accessKeyId) missing.push("AWS_ACCESS_KEY_ID");
  if (!secretAccessKey) missing.push("AWS_SECRET_ACCESS_KEY");

  if (missing.length > 0) {
    throw new Error(
      `Missing required AWS S3 environment variables: ${missing.join(", ")}`
    );
  }

  return {
    region: region!,
    bucket: bucket!,
    accessKeyId: accessKeyId!,
    secretAccessKey: secretAccessKey!,
    endpoint,
    publicUrl: normalizeEndpoint(process.env.AWS_S3_PUBLIC_URL),
  };
}

let cachedClient: S3Client | null = null;
let cachedConfigKey: string | null = null;

export function getS3Client(): S3Client {
  const cfg = getS3Config();
  const configKey = `${cfg.region}|${cfg.bucket}|${cfg.accessKeyId}|${cfg.endpoint ?? ""}`;

  if (!cachedClient || cachedConfigKey !== configKey) {
    cachedClient = new S3Client({
      region: cfg.region,
      requestChecksumCalculation: "WHEN_REQUIRED",
      responseChecksumValidation: "WHEN_REQUIRED",
      ...(cfg.endpoint ? { endpoint: cfg.endpoint, forcePathStyle: true } : {}),
      credentials: {
        accessKeyId: cfg.accessKeyId,
        secretAccessKey: cfg.secretAccessKey,
      },
    });
    cachedConfigKey = configKey;
  }

  return cachedClient;
}

export function resetS3Client() {
  cachedClient = null;
  cachedConfigKey = null;
}

export function validateImageUpload(params: {
  contentType: string;
  sizeBytes: number;
}) {
  const { contentType, sizeBytes } = params;

  if (!ALLOWED_IMAGE_TYPES.includes(contentType as AllowedImageType)) {
    throw new Error(
      `Unsupported image type "${contentType}". Allowed types: ${ALLOWED_IMAGE_TYPES.join(", ")}`
    );
  }

  if (!Number.isFinite(sizeBytes) || sizeBytes <= 0) {
    throw new Error("Image file cannot be empty");
  }

  if (sizeBytes > MAX_IMAGE_SIZE_BYTES) {
    throw new Error(
      `Image size (${sizeBytes} bytes) exceeds maximum allowed (${MAX_IMAGE_SIZE_BYTES} bytes)`
    );
  }
}

export function buildImageObjectKey(params: {
  userId: string;
  filename: string;
  folder?: string;
}): string {
  const folder = (params.folder ?? "posts").replace(/^\/+|\/+$/g, "");
  const safeUserId = params.userId.replace(/[^a-zA-Z0-9_-]/g, "");
  if (!safeUserId) {
    throw new Error("Valid userId is required to build S3 object key");
  }

  const baseName = params.filename.split(/[/\\]/).pop() || "image";
  const extMatch = baseName.match(/\.([a-zA-Z0-9]+)$/);
  const ext = extMatch ? extMatch[1].toLowerCase() : "bin";
  const uniqueId = crypto.randomUUID();

  return `${folder}/${safeUserId}/${Date.now()}-${uniqueId}.${ext}`;
}

export function getPublicImageUrl(key: string): string {
  const cfg = getS3Config();
  const cleanKey = key.replace(/^\/+/, "");

  if (cfg.publicUrl) {
    return `${cfg.publicUrl.replace(/\/+$/, "")}/${cleanKey}`;
  }
  if (cfg.endpoint) {
    return `${cfg.endpoint.replace(/\/+$/, "")}/${cfg.bucket}/${cleanKey}`;
  }
  return `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/${cleanKey}`;
}

export function extractKeyFromImageUrl(url: string): string | null {
  if (!url) return null;

  let cfg: S3Config;
  try {
    cfg = getS3Config();
  } catch {
    return null;
  }

  const prefixes = [
    cfg.publicUrl ? `${cfg.publicUrl.replace(/\/+$/, "")}/` : null,
    cfg.endpoint ? `${cfg.endpoint.replace(/\/+$/, "")}/${cfg.bucket}/` : null,
    `https://${cfg.bucket}.s3.${cfg.region}.amazonaws.com/`,
    `https://${cfg.bucket}.s3.amazonaws.com/`,
  ].filter((p): p is string => Boolean(p));

  for (const prefix of prefixes) {
    if (url.startsWith(prefix)) {
      const key = url.slice(prefix.length);
      return key || null;
    }
  }

  return null;
}

export async function createPresignedUploadUrl(params: {
  userId: string;
  filename: string;
  contentType: string;
  sizeBytes: number;
  folder?: string;
  expiresInSeconds?: number;
}) {
  validateImageUpload({
    contentType: params.contentType,
    sizeBytes: params.sizeBytes,
  });

  const cfg = getS3Config();
  const client = getS3Client();
  const expiresIn = params.expiresInSeconds ?? 300;
  const key = buildImageObjectKey({
    userId: params.userId,
    filename: params.filename,
    folder: params.folder,
  });

  const command = new PutObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
    ContentType: params.contentType,
  });

  const uploadUrl = await getSignedUrl(client, command, { expiresIn });

  return {
    uploadUrl,
    key,
    publicUrl: getPublicImageUrl(key),
    expiresIn,
  };
}

export async function createPresignedReadUrl(
  key: string,
  expiresInSeconds = 300
): Promise<string> {
  if (!key?.trim()) {
    throw new Error("S3 object key is required");
  }

  const cfg = getS3Config();
  const client = getS3Client();
  const command = new GetObjectCommand({
    Bucket: cfg.bucket,
    Key: key,
  });

  return getSignedUrl(client, command, { expiresIn: expiresInSeconds });
}

export async function uploadImageBuffer(params: {
  userId: string;
  filename: string;
  contentType: string;
  body: Buffer | Uint8Array;
  folder?: string;
}) {
  validateImageUpload({
    contentType: params.contentType,
    sizeBytes: params.body.byteLength,
  });

  const cfg = getS3Config();
  const client = getS3Client();
  const key = buildImageObjectKey({
    userId: params.userId,
    filename: params.filename,
    folder: params.folder,
  });

  await client.send(
    new PutObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
      Body: params.body,
      ContentType: params.contentType,
      ContentLength: params.body.byteLength,
    })
  );

  return {
    key,
    publicUrl: getPublicImageUrl(key),
  };
}

export async function deleteImageObject(key: string): Promise<void> {
  if (!key?.trim()) {
    throw new Error("S3 object key is required");
  }

  const cfg = getS3Config();
  const client = getS3Client();

  await client.send(
    new DeleteObjectCommand({
      Bucket: cfg.bucket,
      Key: key,
    })
  );
}

export async function deleteImageByUrl(url: string): Promise<boolean> {
  const key = extractKeyFromImageUrl(url);
  if (!key) return false;

  await deleteImageObject(key);
  return true;
}

export async function resolveImageReadUrl(
  url: string,
  expiresInSeconds?: number
): Promise<string>;
export async function resolveImageReadUrl(
  url: string | null | undefined,
  expiresInSeconds?: number
): Promise<string | null | undefined>;
export async function resolveImageReadUrl(
  url: string | null | undefined,
  expiresInSeconds = 3600
): Promise<string | null | undefined> {
  if (!url) return url;

  const key = extractKeyFromImageUrl(url);
  if (!key) return url;

  return createPresignedReadUrl(key, expiresInSeconds);
}

export async function resolvePostImageUrls<T extends { image?: string | null }>(
  posts: T[],
  expiresInSeconds = 3600
): Promise<T[]> {
  return Promise.all(
    posts.map(async (post) => {
      if (!post.image) return post;
      const signedUrl = await resolveImageReadUrl(post.image, expiresInSeconds);
      if (signedUrl === post.image) return post;
      return { ...post, image: signedUrl };
    })
  );
}
