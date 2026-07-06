import { ApiErrors, errorResponse, successResponse, withErrorHandler } from "../data";
import { createApiParams, RequestValidator } from "@/utils/api-helpers";
import { timelineDb } from "@/utils/db-instances";
import { verifyAdmin } from "@/utils/auth";
import OSS from "ali-oss";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

const configuredOssDomain =
  process.env.OSS_BUCKET && process.env.OSS_REGION
    ? `${process.env.OSS_BUCKET}.${process.env.OSS_REGION}.aliyuncs.com`
    : "";

const ALLOWED_DOMAINS = [
  "next-blog.oss-cn-beijing.aliyuncs.com",
  configuredOssDomain,
].filter(Boolean);

const LEGACY_OSS_BUCKETS = ["jiangziqian"];

function parseAliOssUrl(urlObj: URL) {
  const match = urlObj.hostname.match(/^(.+)\.(oss-[^.]+)\.aliyuncs\.com$/);
  if (!match) return null;

  const [, bucket, region] = match;
  const allowedBuckets = [process.env.OSS_BUCKET, ...LEGACY_OSS_BUCKETS].filter(Boolean);
  if (!allowedBuckets.includes(bucket)) return null;

  const objectName = decodeURIComponent(urlObj.pathname.replace(/^\/+/, ""));
  if (!objectName) return null;

  return { bucket, region, objectName };
}

async function verifyTimelineMarkdownAccess(urlString: string, objectName: string) {
  if (!objectName.startsWith("articles/timelines/") || !objectName.endsWith(".md")) {
    return false;
  }

  const event = await timelineDb.findOne({ ossPath: urlString });
  if (!event) {
    return false;
  }

  if (event.isAdminOnly) {
    return verifyAdmin();
  }

  return true;
}

function createOssClient(bucket: string, region: string) {
  if (!process.env.OSS_ACCESS_KEY_ID || !process.env.OSS_ACCESS_KEY_SECRET) {
    throw ApiErrors.INTERNAL_ERROR("Missing OSS credentials");
  }

  return new OSS({
    region,
    bucket,
    accessKeyId: process.env.OSS_ACCESS_KEY_ID,
    accessKeySecret: process.env.OSS_ACCESS_KEY_SECRET,
  });
}

interface ProxyContentResponse {
  content: string;
  contentType: string;
}

export const GET = withErrorHandler<[Request], ProxyContentResponse>(async (request: Request) => {
  const apiParams = createApiParams(request);
  const url = apiParams.getString("url");

  RequestValidator.validateRequired({ url }, ["url"]);

  const urlString = url as string;
  let urlObj: URL;

  try {
    urlObj = new URL(urlString);
  } catch {
    return errorResponse(ApiErrors.BAD_REQUEST("Invalid URL format"));
  }

  const ossTarget = parseAliOssUrl(urlObj);
  if (ossTarget) {
    const canReadMarkdown = await verifyTimelineMarkdownAccess(urlString, ossTarget.objectName);
    if (!canReadMarkdown) {
      return errorResponse(ApiErrors.FORBIDDEN("OSS object is not allowed"));
    }

    const client = createOssClient(ossTarget.bucket, ossTarget.region);
    const result = await client.get(ossTarget.objectName);
    const content = Buffer.isBuffer(result.content)
      ? result.content.toString("utf8")
      : String(result.content || "");

    return successResponse({
      content,
      contentType: "text/markdown; charset=utf-8",
    });
  }

  const isAllowedDomain = ALLOWED_DOMAINS.some((domain) => urlObj.hostname === domain);

  if (!isAllowedDomain || !["https:", "http:"].includes(urlObj.protocol)) {
    return errorResponse(ApiErrors.FORBIDDEN("Domain is not allowed"));
  }

  const response = await fetch(urlString, {
    signal: AbortSignal.timeout(30_000),
    headers: {
      "User-Agent": "NextJS-Proxy/1.0",
    },
  });

  if (!response.ok) {
    return errorResponse(
      ApiErrors.EXTERNAL_API_ERROR(
        `Failed to fetch file: ${response.status} ${response.statusText}`
      )
    );
  }

  const content = await response.text();
  const contentType = response.headers.get("content-type") || "text/plain";

  return successResponse({
    content,
    contentType,
  });
});
