import { NextResponse } from "next/server";
import { mutateCollection, readCollection } from "@/lib/storage";
import type { SiteConfig } from "@/types/content";

export const dynamic = "force-dynamic";

export async function GET() {
  try {
    const site = await readCollection("site");
    return NextResponse.json({ success: true, site });
  } catch (error) {
    console.error("GET /api/site error:", error);
    return NextResponse.json({ success: false, error: "获取站点信息失败" }, { status: 500 });
  }
}

// Public visit/like telemetry endpoint
export async function PATCH(request: Request) {
  try {
    const { type } = (await request.json()) as { type?: "visit" | "like" };
    if (type !== "visit" && type !== "like") {
      return NextResponse.json({ success: false, error: "不支持的统计类型" }, { status: 400 });
    }
    const site = await mutateCollection("site", (current) => ({
      ...current,
      visitCount: type === "visit" ? (current.visitCount || 0) + 1 : current.visitCount,
      likeCount: type === "like" ? (current.likeCount || 0) + 1 : current.likeCount,
    }));
    return NextResponse.json({ success: true, site });
  } catch (error) {
    console.error("PATCH /api/site error:", error);
    return NextResponse.json({ success: false, error: "更新统计失败" }, { status: 500 });
  }
}

// Admin-only full site update (guarded by middleware)
export async function PUT(request: Request) {
  try {
    const patch = (await request.json()) as Partial<SiteConfig>;
    const site = await mutateCollection("site", (current) => ({
      ...current,
      ...patch,
      author: { ...current.author, ...(patch.author || {}) },
      qrcodes: { ...current.qrcodes, ...(patch.qrcodes || {}) },
      seo: { ...current.seo, ...(patch.seo || {}) },
      socialLinks: Array.isArray(patch.socialLinks) ? patch.socialLinks : current.socialLinks,
    }));
    return NextResponse.json({ success: true, site });
  } catch (error) {
    console.error("PUT /api/site error:", error);
    return NextResponse.json({ success: false, error: "更新站点配置失败" }, { status: 400 });
  }
}
