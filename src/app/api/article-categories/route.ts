import { NextResponse } from "next/server";
import { generateId, mutateCollection, readCollection, writeCollection } from "@/lib/storage";
import type { ArticleCategory } from "@/types/content";

export const dynamic = "force-dynamic";

async function syncCategoriesWithArticles(): Promise<(ArticleCategory & { count: number })[]> {
  const [cats, articles] = await Promise.all([
    readCollection("articleCategories"),
    readCollection("articles"),
  ]);

  const countMap = new Map<string, number>();
  for (const a of articles) {
    const name = (a.category || "未分类").trim();
    countMap.set(name, (countMap.get(name) || 0) + 1);
  }

  // Ensure every category currently referenced by existing articles exists in articleCategories
  const existingNames = new Set(cats.map((c) => c.name));
  let changed = false;
  const merged = [...cats];
  for (const name of countMap.keys()) {
    if (name && !existingNames.has(name)) {
      merged.push({
        id: generateId("cat"),
        name,
        order: merged.length + 1,
        createdAt: new Date().toISOString(),
      });
      existingNames.add(name);
      changed = true;
    }
  }

  if (changed) {
    await writeCollection("articleCategories", merged);
  }

  return merged
    .sort((a, b) => (a.order || 0) - (b.order || 0))
    .map((c) => ({
      ...c,
      count: countMap.get(c.name) || 0,
    }));
}

export async function GET() {
  try {
    const items = await syncCategoriesWithArticles();
    return NextResponse.json({ success: true, items });
  } catch (error) {
    console.error("GET /api/article-categories error:", error);
    return NextResponse.json({ success: false, error: "获取文章分类失败" }, { status: 500 });
  }
}

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { name?: string; description?: string };
    const name = String(body.name || "").trim();
    if (!name) {
      return NextResponse.json({ success: false, error: "分类名称不能为空" }, { status: 400 });
    }

    const current = await syncCategoriesWithArticles();
    if (current.some((c) => c.name === name)) {
      return NextResponse.json({ success: false, error: "该分类已存在" }, { status: 400 });
    }

    const created: ArticleCategory = {
      id: generateId("cat"),
      name,
      description: String(body.description || "").trim() || undefined,
      order: current.length + 1,
      createdAt: new Date().toISOString(),
    };

    await mutateCollection("articleCategories", (list) => [...list, created]);
    return NextResponse.json({ success: true, item: { ...created, count: 0 } }, { status: 201 });
  } catch {
    return NextResponse.json({ success: false, error: "创建分类失败" }, { status: 400 });
  }
}

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as { id?: string; name?: string; description?: string };
    const id = String(body.id || "").trim();
    const nextName = String(body.name || "").trim();
    if (!id || !nextName) {
      return NextResponse.json({ success: false, error: "缺少分类 ID 或新名称" }, { status: 400 });
    }

    const current = await readCollection("articleCategories");
    const target = current.find((c) => c.id === id);
    if (!target) {
      return NextResponse.json({ success: false, error: "分类不存在" }, { status: 404 });
    }
    if (current.some((c) => c.id !== id && c.name === nextName)) {
      return NextResponse.json({ success: false, error: "同名分类已存在" }, { status: 400 });
    }

    const oldName = target.name;
    await mutateCollection("articleCategories", (list) =>
      list.map((c) =>
        c.id === id
          ? { ...c, name: nextName, description: body.description ?? c.description }
          : c
      )
    );

    // Sync renamed category across articles
    if (oldName !== nextName) {
      await mutateCollection("articles", (list) =>
        list.map((a) => (a.category === oldName ? { ...a, category: nextName } : a))
      );
    }

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "更新分类失败" }, { status: 400 });
  }
}

export async function DELETE(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const id = searchParams.get("id");
    if (!id) {
      return NextResponse.json({ success: false, error: "缺少分类 id" }, { status: 400 });
    }

    const current = await readCollection("articleCategories");
    const target = current.find((c) => c.id === id);
    if (!target) {
      return NextResponse.json({ success: false, error: "分类不存在" }, { status: 404 });
    }

    await mutateCollection("articleCategories", (list) => list.filter((c) => c.id !== id));

    // Reassign articles under deleted category to "未分类"
    await mutateCollection("articles", (list) =>
      list.map((a) => (a.category === target.name ? { ...a, category: "未分类" } : a))
    );

    return NextResponse.json({ success: true });
  } catch {
    return NextResponse.json({ success: false, error: "删除分类失败" }, { status: 500 });
  }
}
