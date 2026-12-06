import { NextResponse } from "next/server";
import { mutateCollection } from "@/lib/storage";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  let likes: number | null = null;
  await mutateCollection("inspirations", (items) =>
    items.map((item) => {
      if (item.id === id) {
        likes = (item.likes || 0) + 1;
        return { ...item, likes };
      }
      return item;
    })
  );
  if (likes === null) {
    return NextResponse.json({ success: false, error: "动态不存在" }, { status: 404 });
  }
  return NextResponse.json({ success: true, likes });
}
