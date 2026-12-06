import { NextResponse } from "next/server";
import { mutateCollection } from "@/lib/storage";

export async function POST(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const { type } = (await request.json()) as { type?: "view" | "like" };
  if (type !== "view" && type !== "like") {
    return NextResponse.json({ success: false, error: "无效操作" }, { status: 400 });
  }

  let updatedStats: { views: number; likes: number } | null = null;
  await mutateCollection("articles", (items) =>
    items.map((item) => {
      if (item.id === id) {
        const next = {
          ...item,
          views: type === "view" ? (item.views || 0) + 1 : item.views,
          likes: type === "like" ? (item.likes || 0) + 1 : item.likes,
        };
        updatedStats = { views: next.views, likes: next.likes };
        return next;
      }
      return item;
    })
  );

  if (!updatedStats) {
    return NextResponse.json({ success: false, error: "文章不存在" }, { status: 404 });
  }
  return NextResponse.json({ success: true, stats: updatedStats });
}
