import { NextResponse } from "next/server";
import RSS from "rss";
import { readCollection } from "@/lib/storage";
import { cleanArticleSummary } from "@/lib/utils";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const type = searchParams.get("type") === "bookmarks" ? "bookmarks" : "articles";
  const forwardedHost = request.headers.get("x-forwarded-host") || request.headers.get("host");
  const forwardedProto = request.headers.get("x-forwarded-proto") || "https";
  const detectedOrigin =
    forwardedHost && !forwardedHost.startsWith("127.0.0.1") && !forwardedHost.startsWith("localhost")
      ? `${forwardedProto}://${forwardedHost}`
      : null;
  const baseUrl = (
    detectedOrigin ||
    process.env.NEXT_PUBLIC_BASE_URL ||
    "https://ba8aka.com"
  ).replace(/\/+$/, "");
  const site = await readCollection("site");

  const feed = new RSS({
    title: `${site.callsign} · ${type === "articles" ? "文章" : "书签导航"}`,
    description: site.seo?.description || site.description,
    feed_url: `${baseUrl}/api/rss?type=${type}`,
    site_url: `${baseUrl}/${type === "articles" ? "articles" : "bookmarks"}`,
    language: "zh-CN",
    generator: "BA8AKA Station RSS",
    pubDate: new Date(),
  });

  if (type === "articles") {
    const articles = (await readCollection("articles"))
      .filter((a) => a.status === "published")
      .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

    for (const a of articles.slice(0, 50)) {
      feed.item({
        title: a.title,
        description: cleanArticleSummary(a.summary, a.content, 200) || a.title,
        url: a.externalUrl?.trim() || `${baseUrl}/articles/${a.id}`,
        guid: a.id,
        date: a.updatedAt || a.createdAt,
        categories: [a.category, ...(a.tags || [])],
        author: site.author.name || site.callsign,
      });
    }
  } else {
    const bookmarks = (await readCollection("bookmarks")).sort((a, b) =>
      b.createdAt.localeCompare(a.createdAt)
    );
    for (const b of bookmarks.slice(0, 50)) {
      feed.item({
        title: b.title,
        description: b.description || "",
        url: b.url,
        guid: b.id,
        date: b.createdAt,
        categories: [b.category],
      });
    }
  }

  return new NextResponse(feed.xml({ indent: true }), {
    headers: {
      "Content-Type": "application/xml; charset=utf-8",
    },
  });
}
