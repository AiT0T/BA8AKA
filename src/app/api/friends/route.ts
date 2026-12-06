import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { generateId, mutateCollection, readCollection } from "@/lib/storage";
import type { FriendItem } from "@/types/content";

export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const wantAll = searchParams.get("all") === "1";
  const cookieStore = await cookies();
  const isAdmin = wantAll
    ? await verifyAdminToken(cookieStore.get(AUTH_COOKIE_NAME)?.value)
    : false;

  const items = (await readCollection("friends"))
    .filter((f) => (isAdmin ? true : f.isApproved))
    .sort((a, b) => b.createdAt.localeCompare(a.createdAt));

  return NextResponse.json({ success: true, items });
}

export async function POST(request: Request) {
  const body = (await request.json()) as Partial<FriendItem>;
  if (!body.name?.trim() || !body.url?.trim()) {
    return NextResponse.json({ success: false, error: "名称和链接不能为空" }, { status: 400 });
  }
  const friend: FriendItem = {
    id: generateId("fr"),
    name: body.name.trim(),
    role: body.role?.trim() || "朋友",
    description: body.description?.trim() || "",
    url: body.url.trim(),
    avatar: body.avatar?.trim() || "",
    tag: body.tag?.trim() || "LINK",
    isApproved: body.isApproved ?? true,
    createdAt: new Date().toISOString(),
  };
  await mutateCollection("friends", (list) => [friend, ...list]);
  return NextResponse.json({ success: true, item: friend }, { status: 201 });
}

export async function PUT(request: Request) {
  const body = (await request.json()) as Partial<FriendItem> & { id?: string };
  if (!body.id) {
    return NextResponse.json({ success: false, error: "缺少 id" }, { status: 400 });
  }
  let updated: FriendItem | null = null;
  await mutateCollection("friends", (list) =>
    list.map((item) => {
      if (item.id === body.id) {
        updated = { ...item, ...body, id: item.id };
        return updated;
      }
      return item;
    })
  );
  if (!updated) {
    return NextResponse.json({ success: false, error: "友链不存在" }, { status: 404 });
  }
  return NextResponse.json({ success: true, item: updated });
}

export async function DELETE(request: Request) {
  const { searchParams } = new URL(request.url);
  const id = searchParams.get("id");
  if (!id) {
    return NextResponse.json({ success: false, error: "缺少 id" }, { status: 400 });
  }
  await mutateCollection("friends", (list) => list.filter((i) => i.id !== id));
  return NextResponse.json({ success: true });
}
