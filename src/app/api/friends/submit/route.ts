import { NextResponse } from "next/server";
import { generateId, mutateCollection } from "@/lib/storage";
import type { FriendItem } from "@/types/content";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Partial<FriendItem>;
    const name = String(body.name || "").trim().slice(0, 60);
    const url = String(body.url || "").trim().slice(0, 240);
    const description = String(body.description || "").trim().slice(0, 200);
    const role = String(body.role || "访客友链").trim().slice(0, 60);

    if (!name || !url) {
      return NextResponse.json({ success: false, error: "站点名称和链接不能为空" }, { status: 400 });
    }
    if (!/^https?:\/\//i.test(url)) {
      return NextResponse.json({ success: false, error: "链接必须以 http:// 或 https:// 开头" }, { status: 400 });
    }

    const item: FriendItem = {
      id: generateId("fr"),
      name,
      role,
      description,
      url,
      avatar: String(body.avatar || "").trim().slice(0, 240),
      tag: String(body.tag || "PENDING").trim().slice(0, 16),
      isApproved: false, // Always requires admin approval
      createdAt: new Date().toISOString(),
    };

    await mutateCollection("friends", (list) => [item, ...list]);
    return NextResponse.json(
      { success: true, message: "友链申请已提交，等待 BA8AKA 审核通过后展示" },
      { status: 201 }
    );
  } catch {
    return NextResponse.json({ success: false, error: "提交失败" }, { status: 400 });
  }
}
