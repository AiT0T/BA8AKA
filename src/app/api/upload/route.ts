import { NextResponse } from "next/server";
import { isOssConfigured, uploadMediaFile } from "@/lib/oss";

export const runtime = "nodejs";
export const maxDuration = 300;

export async function GET() {
  return NextResponse.json({
    success: true,
    ossConfigured: isOssConfigured(),
  });
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");
    const folder = String(formData.get("folder") || "general");

    if (!(file instanceof File)) {
      return NextResponse.json({ success: false, error: "未选择文件" }, { status: 400 });
    }

    const result = await uploadMediaFile(file, folder);
    return NextResponse.json({ success: true, ...result });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "上传失败",
      },
      { status: 500 }
    );
  }
}
