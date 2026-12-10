import { NextRequest, NextResponse } from "next/server";

export const dynamic = "force-dynamic";

interface BiliVideoMeta {
  bvid: string;
  title?: string;
  cover?: string;
  owner?: string;
  duration?: number;
  unavailable?: boolean;
  cachedAt: number;
}

const CACHE_TTL_MS = 6 * 60 * 60 * 1000;
const NEGATIVE_CACHE_TTL_MS = 30 * 60 * 1000;
const COOKIE_TTL_MS = 60 * 60 * 1000;
const MAX_CACHE_SIZE = 200;
const metaCache = new Map<string, BiliVideoMeta>();
let cachedCookie: { value: string; fetchedAt: number } | null = null;

const BROWSER_HEADERS = {
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
  Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,application/json;q=0.8,*/*;q=0.7",
  "Accept-Language": "zh-CN,zh;q=0.9,en;q=0.8",
  Referer: "https://www.bilibili.com/",
};

function extractBvid(input: string): string | null {
  const match = input.trim().match(/BV[0-9A-Za-z]+/i);
  return match ? match[0] : null;
}

function toHttpsUrl(url: string): string {
  if (!url) return "";
  const clean = url.trim().split("@")[0];
  if (clean.startsWith("//")) return `https:${clean}`;
  return clean.replace(/^http:\/\//i, "https://");
}

function decodeHtml(str: string): string {
  return str
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");
}

function parseMetaFromHtml(html: string, bvid: string): Omit<BiliVideoMeta, "cachedAt"> | null {
  const imgMatch =
    html.match(/<meta[^>]+(?:property|itemprop)=["'](?:og:image|image)["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|itemprop)=["'](?:og:image|image)["']/i) ||
    html.match(/"pic"\s*:\s*"(https?:\\?\/\\?\/[^"]+)"/i);

  if (!imgMatch?.[1]) return null;

  const rawImg = imgMatch[1].replace(/\\\//g, "/");
  const cover = toHttpsUrl(rawImg);
  if (!cover || cover.includes("noface")) return null;

  const titleMatch =
    html.match(/<meta[^>]+(?:property|name)=["'](?:og:title|title)["'][^>]+content=["']([^"']+)["']/i) ||
    html.match(/<meta[^>]+content=["']([^"']+)["'][^>]+(?:property|name)=["'](?:og:title|title)["']/i) ||
    html.match(/<title[^>]*>([^<]+)<\/title>/i);

  let title = titleMatch?.[1] ? decodeHtml(titleMatch[1]).trim() : bvid;
  title = title.replace(/_哔哩哔哩_bilibili$/i, "").trim() || bvid;

  return { bvid, title, cover };
}

async function getBuvidCookie(): Promise<string> {
  if (cachedCookie && Date.now() - cachedCookie.fetchedAt < COOKIE_TTL_MS) {
    return cachedCookie.value;
  }
  try {
    const res = await fetch("https://api.bilibili.com/x/frontend/finger/spi", {
      headers: BROWSER_HEADERS,
      signal: AbortSignal.timeout(3000),
    });
    if (!res.ok) return "";
    const json = (await res.json()) as { data?: { b_3?: string; b_4?: string } };
    const b3 = json.data?.b_3 || "";
    const b4 = json.data?.b_4 || "";
    if (!b3) return "";
    const value = `buvid3=${b3}; buvid4=${b4}`;
    cachedCookie = { value, fetchedAt: Date.now() };
    return value;
  } catch {
    return "";
  }
}

async function fetchFromApi(
  bvid: string,
  cookie = ""
): Promise<{ meta: Omit<BiliVideoMeta, "cachedAt"> | null; permanentlyUnavailable?: boolean }> {
  try {
    const res = await fetch(
      `https://api.bilibili.com/x/web-interface/view?bvid=${encodeURIComponent(bvid)}`,
      {
        headers: cookie ? { ...BROWSER_HEADERS, Cookie: cookie } : BROWSER_HEADERS,
        signal: AbortSignal.timeout(4500),
      }
    );
    if (!res.ok) return { meta: null };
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
    if (json.code === 62002 || json.code === -404 || json.code === 62004) {
      return { meta: null, permanentlyUnavailable: true };
    }
    if (json.code !== 0 || !json.data?.pic) return { meta: null };
    return {
      meta: {
        bvid: json.data.bvid || bvid,
        title: json.data.title || bvid,
        cover: toHttpsUrl(json.data.pic),
        owner: json.data.owner?.name,
        duration: json.data.duration,
      },
    };
  } catch {
    return { meta: null };
  }
}

async function fetchFromHtml(
  url: string,
  bvid: string,
  cookie = ""
): Promise<Omit<BiliVideoMeta, "cachedAt"> | null> {
  try {
    const res = await fetch(url, {
      headers: cookie ? { ...BROWSER_HEADERS, Cookie: cookie } : BROWSER_HEADERS,
      redirect: "follow",
      signal: AbortSignal.timeout(5000),
    });
    if (!res.ok) return null;
    const html = await res.text();
    return parseMetaFromHtml(html, bvid);
  } catch {
    return null;
  }
}

export async function GET(req: NextRequest) {
  const raw = req.nextUrl.searchParams.get("bvid") || "";
  const bvid = extractBvid(raw);
  if (!bvid) {
    return NextResponse.json({ error: "Invalid bvid" }, { status: 400 });
  }

  const cached = metaCache.get(bvid);
  if (cached) {
    const ttl = cached.unavailable ? NEGATIVE_CACHE_TTL_MS : CACHE_TTL_MS;
    if (Date.now() - cached.cachedAt < ttl) {
      return NextResponse.json(cached);
    }
  }

  const cookie = await getBuvidCookie();
  const apiRes = await fetchFromApi(bvid, cookie);
  const resolved =
    apiRes.meta ||
    (apiRes.permanentlyUnavailable
      ? null
      : (await fetchFromHtml(`https://www.bilibili.com/video/${encodeURIComponent(bvid)}/`, bvid, cookie)) ||
        (await fetchFromHtml(`https://m.bilibili.com/video/${encodeURIComponent(bvid)}`, bvid, cookie)));

  if (!resolved) {
    const miss: BiliVideoMeta = {
      bvid,
      unavailable: true,
      cachedAt: Date.now(),
    };
    metaCache.set(bvid, miss);
    return NextResponse.json(miss);
  }

  const meta: BiliVideoMeta = {
    ...resolved,
    cachedAt: Date.now(),
  };

  if (metaCache.size >= MAX_CACHE_SIZE) {
    const oldestKey = metaCache.keys().next().value;
    if (oldestKey) metaCache.delete(oldestKey);
  }
  metaCache.set(bvid, meta);

  return NextResponse.json(meta);
}
