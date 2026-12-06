import { NextResponse } from "next/server";
import { exportAllData, importAllData } from "@/lib/storage";
import type { CollectionMap } from "@/types/content";

export const dynamic = "force-dynamic";

export async function GET() {
  const snapshot = await exportAllData();
  const filename = `ba8aka-backup-${new Date().toISOString().slice(0, 10)}.json`;
  return new NextResponse(JSON.stringify(snapshot, null, 2), {
    headers: {
      "Content-Type": "application/json; charset=utf-8",
      "Content-Disposition": `attachment; filename="${filename}"`,
    },
  });
}

export async function POST(request: Request) {
  try {
    const payload = (await request.json()) as Partial<CollectionMap>;
    if (!payload || typeof payload !== "object") {
      return NextResponse.json({ success: false, error: "无效的备份数据" }, { status: 400 });
    }
    const imported = await importAllData(payload);
    return NextResponse.json({ success: true, imported });
  } catch (error) {
    console.error("Backup import error:", error);
    return NextResponse.json({ success: false, error: "导入备份失败" }, { status: 400 });
  }
}
