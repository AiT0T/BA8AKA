import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface BiliVideoMeta {
  bvid: string;
  title: string;
  cover: string;
  owner?: string;
  duration?: number;
  cachedAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const MAX_CACHE_SIZE = 200;
const metaCache = new Map<string, BiliVideoMeta>();

function extractBvid(input: string): string | null {
  const match = input.trim().match(/BV[0-9A-Za-z]+/i);
  return match ? match[0] : null;
}

function toHttpsUrl(url: string): string {
  if (!url) return "";
  if (url.startsWith("//")) return `https:${url}`;
  return url.replace(/^http:\/\//i, "https://");
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("bvid") || "";
  const bvid = extractBvid(raw);
  if (!bvid) {
    return NextResponse.json({ error: "Invalid bvid" }, { status: 400 });
  }

  const cached = metaCache.get(bvid);
  if (cached && Date.now() - cached.cachedAt < CACHE_TTL_MS) {
    return NextResponse.json(cached);
  }

  try {
    const res = await fetch(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
      {
        headers: {
          "User-Agent":
            "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
          Referer: "https://www.bilibili.com/",
        },
        signal: AbortSignal.timeout(5000),
      }
    );

    if (!res.ok) {
      return NextResponse.json({ error: "Upstream error" }, { status: 502 });
    }

    const json = (await res.json()) as {
      code?: number;
      data?: {
        bvid?: string;
        title?: string;
        pic?: string;
        duration?: number;
        owner?: { name?: string };
      };
    };

    if (json.code !== 0 || !json.data?.pic) {
      return NextResponse.json({ error: "Video not found" }, { status: 404 });
    }

    const meta: BiliVideoMeta = {
      bvid: json.data.bvid || bvid,
      title: json.data.title || bvid,
      cover: toHttpsUrl(json.data.pic),
      owner: json.data.owner?.name,
      duration: json.data.duration,
      cachedAt: Date.now(),
    };

    if (metaCache.size >= MAX_CACHE_SIZE) {
      const oldestKey = metaCache.keys().next().value;
      if (oldestKey) metaCache.delete(oldestKey);
    }
    metaCache.set(bvid, meta);

    return NextResponse.json(meta);
  } catch {
    return NextResponse.json({ error: "Fetch failed" }, { status: 502 });
  }
}
