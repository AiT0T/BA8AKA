import OSS from "ali-oss";
import fs from "node:fs/promises";
import path from "node:path";
import crypto from "node:crypto";
import { Readable } from "node:stream";

const ALLOWED_EXTENSIONS = new Set([
  "jpg",
  "jpeg",
  "png",
  "webp",
  "gif",
  "avif",
  "svg",
  "mp4",
  "webm",
  "mov",
  "md",
]);

function getOssConfig() {
  const region = process.env.OSS_REGION?.trim();
  const bucket = process.env.OSS_BUCKET?.trim();
  const accessKeyId = process.env.OSS_ACCESS_KEY_ID?.trim();
  const accessKeySecret = process.env.OSS_ACCESS_KEY_SECRET?.trim();
  const customDomain = process.env.OSS_CUSTOM_DOMAIN?.trim();

  if (region && bucket && accessKeyId && accessKeySecret) {
    return { region, bucket, accessKeyId, accessKeySecret, customDomain };
  }
  return null;
}

export function isOssConfigured(): boolean {
  return getOssConfig() !== null;
}

export async function uploadMediaFile(
  file: File,
  folder = "general"
): Promise<{ url: string; storage: "oss" | "local"; objectKey: string }> {
  const ext = file.name.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_EXTENSIONS.has(ext)) {
    throw new Error(`不支持的文件类型: .${ext || "unknown"}`);
  }

  const safeFolder = folder.replace(/[^a-zA-Z0-9_-]/g, "") || "general";
  const prefix = file.type.startsWith("video/")
    ? "videos"
    : file.type.startsWith("image/")
    ? "images"
    : "files";
  const uniqueName = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  const objectKey = `ba8aka/${prefix}/${safeFolder}/${uniqueName}`;

  const cfg = getOssConfig();
  if (cfg) {
    const client = new OSS({
      region: cfg.region,
      bucket: cfg.bucket,
      accessKeyId: cfg.accessKeyId,
      accessKeySecret: cfg.accessKeySecret,
      secure: true,
    });

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const stream = Readable.fromWeb(file.stream() as any);
    await client.putStream(objectKey, stream);

    const base = cfg.customDomain
      ? cfg.customDomain.replace(/\/+$/, "")
      : `https://${cfg.bucket}.${cfg.region}.aliyuncs.com`;

    return {
      url: `${base}/${objectKey}`,
      storage: "oss",
      objectKey,
    };
  }

  // Fallback to local public/uploads when OSS env vars are not set yet
  const uploadDir = path.join(process.cwd(), "public", "uploads", safeFolder);
  await fs.mkdir(uploadDir, { recursive: true });
  const buffer = Buffer.from(await file.arrayBuffer());
  await fs.writeFile(path.join(uploadDir, uniqueName), buffer);

  return {
    url: `/uploads/${safeFolder}/${uniqueName}`,
    storage: "local",
    objectKey: `uploads/${safeFolder}/${uniqueName}`,
  };
}
