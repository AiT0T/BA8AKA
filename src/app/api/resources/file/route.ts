import { NextRequest, NextResponse } from "next/server";
import fs from "node:fs/promises";
import path from "node:path";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MIME_MAP: Record<string, string> = {
  pdf: "application/pdf",
  jpg: "image/jpeg",
  jpeg: "image/jpeg",
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
  svg: "image/svg+xml",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  csv: "text/csv; charset=utf-8",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  txt: "text/plain; charset=utf-8",
  md: "text/markdown; charset=utf-8",
  zip: "application/zip",
  rar: "application/vnd.rar",
  "7z": "application/x-7z-compressed",
};

function isAllowedRemoteUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== "https:" && parsed.protocol !== "http:") return false;
    const host = parsed.hostname.toLowerCase();
    const customDomain = process.env.OSS_CUSTOM_DOMAIN?.trim();
    if (customDomain) {
      try {
        if (new URL(customDomain).hostname.toLowerCase() === host) return true;
      } catch {
        // ignore invalid customDomain
      }
    }
    return host.endsWith(".aliyuncs.com") || host === "ba8aka.com" || host === "www.ba8aka.com";
  } catch {
    return false;
  }
}

function getSafeMime(nameOrUrl: string, upstreamType?: string | null): string {
  const ext = nameOrUrl.split("?")[0].split(".").pop()?.toLowerCase() || "";
  if (MIME_MAP[ext]) return MIME_MAP[ext];
  if (upstreamType && upstreamType !== "application/octet-stream") return upstreamType;
  return "application/octet-stream";
}

export async function GET(req: NextRequest) {
  const rawUrl = (req.nextUrl.searchParams.get("url") || "").trim();
  const mode = req.nextUrl.searchParams.get("mode") === "download" ? "download" : "preview";
  const rawName = (req.nextUrl.searchParams.get("name") || "").trim();

  if (!rawUrl) {
    return NextResponse.json({ error: "Missing url" }, { status: 400 });
  }

  const fallbackName = rawUrl.split("?")[0].split("/").pop() || "resource";
  const filename = rawName || fallbackName;
  const encodedName = encodeURIComponent(filename);
  const disposition =
    mode === "download"
      ? `attachment; filename*=UTF-8''${encodedName}`
      : `inline; filename*=UTF-8''${encodedName}`;

  // Local /docs/* or /uploads/* file
  if (rawUrl.startsWith("/docs/") || rawUrl.startsWith("/uploads/")) {
    const safeRel = path.normalize(rawUrl).replace(/^(\.\.[/\\])+/, "").replace(/^[/\\]+/, "");
    const absPath = path.join(process.cwd(), "public", safeRel);
    const publicRoot = path.join(process.cwd(), "public");
    if (!absPath.startsWith(publicRoot)) {
      return NextResponse.json({ error: "Forbidden" }, { status: 403 });
    }
    try {
      const buf = await fs.readFile(absPath);
      return new NextResponse(buf, {
        status: 200,
        headers: {
          "Content-Type": getSafeMime(filename || rawUrl),
          "Content-Disposition": disposition,
          "Cache-Control": "public, max-age=86400",
        },
      });
    } catch {
      return NextResponse.json({ error: "File not found" }, { status: 404 });
    }
  }

  if (!isAllowedRemoteUrl(rawUrl)) {
    return NextResponse.json({ error: "Disallowed resource URL" }, { status: 403 });
  }

  try {
    const upstream = await fetch(rawUrl, { signal: AbortSignal.timeout(30000) });
    if (!upstream.ok || !upstream.body) {
      return NextResponse.json({ error: "Upstream fetch failed" }, { status: 502 });
    }
    return new NextResponse(upstream.body, {
      status: 200,
      headers: {
        "Content-Type": getSafeMime(filename || rawUrl, upstream.headers.get("content-type")),
        "Content-Disposition": disposition,
        "Cache-Control": "public, max-age=86400",
      },
    });
  } catch {
    return NextResponse.json({ error: "Proxy error" }, { status: 502 });
  }
}
