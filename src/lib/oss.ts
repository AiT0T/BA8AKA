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
  "m4v",
  "mkv",
  "md",
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "csv",
  "ppt",
  "pptx",
  "txt",
  "zip",
  "rar",
  "7z",
  "tar",
  "gz",
]);

const ALLOWED_VIDEO_EXTENSIONS = new Set(["mp4", "webm", "mov", "m4v", "mkv"]);
export const MULTIPART_CHUNK_SIZE = 8 * 1024 * 1024; // 8 MiB per part (1GB ≈ 128 parts)
export const MAX_MULTIPART_FILE_SIZE = 2 * 1024 * 1024 * 1024; // 2 GiB max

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

function createOssClient() {
  const cfg = getOssConfig();
  if (!cfg) {
    throw new Error("未配置阿里云 OSS 环境变量，无法使用直传分片上传");
  }
  const client = new OSS({
    region: cfg.region,
    bucket: cfg.bucket,
    accessKeyId: cfg.accessKeyId,
    accessKeySecret: cfg.accessKeySecret,
    secure: true,
  });
  return { client, cfg };
}

function buildPublicUrl(
  cfg: { region: string; bucket: string; customDomain?: string },
  objectKey: string
): string {
  const base = cfg.customDomain
    ? cfg.customDomain.replace(/\/+$/, "")
    : `https://${cfg.bucket}.${cfg.region}.aliyuncs.com`;
  return `${base}/${objectKey}`;
}

export function isOssConfigured(): boolean {
  return getOssConfig() !== null;
}

export async function initOssVideoMultipart(params: {
  filename: string;
  contentType?: string;
  folder?: string;
  fileSize: number;
}): Promise<{
  uploadId: string;
  objectKey: string;
  url: string;
  partSize: number;
}> {
  const ext = params.filename.split(".").pop()?.toLowerCase() || "";
  if (!ALLOWED_VIDEO_EXTENSIONS.has(ext)) {
    throw new Error(`不支持的视频格式: .${ext || "unknown"}（支持 mp4/mov/webm/m4v/mkv）`);
  }
  if (!Number.isFinite(params.fileSize) || params.fileSize <= 0) {
    throw new Error("无效的文件大小");
  }
  if (params.fileSize > MAX_MULTIPART_FILE_SIZE) {
    throw new Error("单个视频最大支持 2GB");
  }

  const { client, cfg } = createOssClient();
  const safeFolder = (params.folder || "travels").replace(/[^a-zA-Z0-9_-]/g, "") || "travels";
  const uniqueName = `${Date.now().toString(36)}-${crypto.randomBytes(4).toString("hex")}.${ext}`;
  const objectKey = `ba8aka/videos/${safeFolder}/${uniqueName}`;

  const mime =
    params.contentType && params.contentType.startsWith("video/")
      ? params.contentType
      : ext === "mov"
      ? "video/quicktime"
      : ext === "webm"
      ? "video/webm"
      : ext === "mkv"
      ? "video/x-matroska"
      : "video/mp4";

  const initRes = await client.initMultipartUpload(objectKey, {
    mime,
    headers: {
      "Cache-Control": "public, max-age=31536000",
    },
  });

  return {
    uploadId: initRes.uploadId,
    objectKey,
    url: buildPublicUrl(cfg, objectKey),
    partSize: MULTIPART_CHUNK_SIZE,
  };
}

export function signOssMultipartParts(params: {
  objectKey: string;
  uploadId: string;
  partNumbers: number[];
}): Record<number, string> {
  if (!params.objectKey.startsWith("ba8aka/videos/")) {
    throw new Error("非法的对象路径");
  }
  const { client } = createOssClient();
  const urls: Record<number, string> = {};
  for (const partNumber of params.partNumbers) {
    if (!Number.isInteger(partNumber) || partNumber < 1 || partNumber > 10000) {
      throw new Error(`非法的分片序号: ${partNumber}`);
    }
    urls[partNumber] = client.signatureUrl(params.objectKey, {
      method: "PUT",
      expires: 7200,
      "Content-Type": "application/octet-stream",
      subResource: {
        partNumber,
        uploadId: params.uploadId,
      },
    } as OSS.SignatureUrlOptions);
  }
  return urls;
}

export async function completeOssVideoMultipart(params: {
  objectKey: string;
  uploadId: string;
  parts: { number: number; etag: string }[];
}): Promise<{ url: string; objectKey: string }> {
  if (!params.objectKey.startsWith("ba8aka/videos/")) {
    throw new Error("非法的对象路径");
  }
  const { client, cfg } = createOssClient();
  const sortedParts = [...params.parts]
    .sort((a, b) => a.number - b.number)
    .map((p) => ({
      number: Number(p.number),
      etag: String(p.etag),
    }));

  await client.completeMultipartUpload(params.objectKey, params.uploadId, sortedParts);

  return {
    url: buildPublicUrl(cfg, params.objectKey),
    objectKey: params.objectKey,
  };
}

export async function abortOssVideoMultipart(params: {
  objectKey: string;
  uploadId: string;
}): Promise<void> {
  if (!params.objectKey.startsWith("ba8aka/videos/")) {
    return;
  }
  const { client } = createOssClient();
  await client.abortMultipartUpload(params.objectKey, params.uploadId);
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
