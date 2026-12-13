import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { generateId, mutateCollection, readCollection } from "@/lib/storage";
import { cleanArticleSummary, estimateReadTime } from "@/lib/utils";
import type { Article } from "@/types/content";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const includeDrafts = searchParams.get("all") === "1";
  const cookieStore = await cookies();
  const isAdmin = includeDrafts
    ? await verifyAdminToken(cookieStore.get(AUTH_COOKIE_NAME)?.value)
    : false;

  const list = (await readCollection("articles"))
    .filter((a) => (isAdmin ? true : a.status === "published"))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ success: true, items: list });
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<Article>;
    if (!body.title?.trim()) {
      return NextResponse.json({ success: false, error: "标题不能为空" }, { status: 400 });
    }
    const now = new Date().toISOString();
    const content = body.content || "";
    const article: Article = {
      id: body.id?.trim() || generateId("art"),
      title: body.title.trim(),
      summary: cleanArticleSummary(body.summary, content, 140),
      content,
      category: body.category?.trim() || "随笔",
      tags: Array.isArray(body.tags) ? body.tags : [],
      cover: body.cover || "",
      externalUrl: body.externalUrl?.trim() || "",
      sourceType: body.sourceType?.trim() || "",
      status: body.status === "draft" ? "draft" : "published",
      views: body.views ?? 0,
      likes: body.likes ?? 0,
      readTime: body.readTime || estimateReadTime(content),
      createdAt: body.createdAt || now,
      updatedAt: now,
    };

    await mutateCollection("articles", (items) => [article, ...items]);
    return NextResponse.json({ success: true, item: article }, { status: 201 });
  } catch (error) {
    console.error("POST /api/articles error:", error);
    return NextResponse.json({ success: false, error: "创建文章失败" }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<Article> & { id?: string };
    if (!body.id) {
      return NextResponse.json({ success: false, error: "缺少文章 id" }, { status: 400 });
    }
    let updated: Article | null = null;
    await mutateCollection("articles", (items) =>
      items.map((item) => {
        if (item.id === body.id) {
          const nextContent = body.content ?? item.content;
          const nextSummary =
            body.summary !== undefined || body.content !== undefined
              ? cleanArticleSummary(body.summary ?? item.summary, nextContent, 140)
              : item.summary;
          updated = {
            ...item,
            ...body,
            id: item.id,
            summary: nextSummary,
            readTime: body.readTime || estimateReadTime(nextContent),
            updatedAt: new Date().toISOString(),
          };
          return updated;
        }
        return item;
      })
    );
    if (!updated) {
      return NextResponse.json({ success: false, error: "文章不存在" }, { status: 404 });
    }
    return NextResponse.json({ success: true, item: updated });
  } catch (error) {
    console.error("PUT /api/articles error:", error);
    return NextResponse.json({ success: false, error: "更新文章失败" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "缺少 id" }, { status: 400 });
  }
  await mutateCollection("articles", (items) => items.filter((i) => i.id !== id));
  return NextResponse.json({ success: true });
}
