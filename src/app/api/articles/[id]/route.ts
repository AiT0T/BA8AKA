import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { AUTH_COOKIE_NAME, verifyAdminToken } from "@/lib/auth";
import { readCollection } from "@/lib/storage";

export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  const articles = await readCollection("articles");
  const article = articles.find((a) => a.id === id);

  if (!article) {
    return NextResponse.json({ success: false, error: "文章不存在" }, { status: 404 });
  }

  if (article.status !== "published") {
    const cookieStore = await cookies();
    const isAdmin = await verifyAdminToken(cookieStore.get(AUTH_COOKIE_NAME)?.value);
    if (!isAdmin) {
      return NextResponse.json({ success: false, error: "文章不存在" }, { status: 404 });
    }
  }

  return NextResponse.json({ success: true, item: article });
}
