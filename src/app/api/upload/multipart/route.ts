import { NextResponse } from "next/server";
import {
  abortOssVideoMultipart,
  completeOssVideoMultipart,
  initOssVideoMultipart,
  signOssMultipartParts,
} from "@/lib/oss";

export const runtime = "nodejs";

export async function POST(request: Request) {
  try {
    const body = await request.json();
    const action = String(body?.action || "");

    if (action === "init") {
      const filename = String(body.filename || "");
      const contentType = String(body.contentType || "");
      const folder = String(body.folder || "travels");
      const fileSize = Number(body.fileSize || 0);
      const data = await initOssVideoMultipart({
        filename,
        contentType,
        folder,
        fileSize,
      });
      return NextResponse.json({ success: true, ...data });
    }

    if (action === "sign-parts") {
      const objectKey = String(body.objectKey || "");
      const uploadId = String(body.uploadId || "");
      const partNumbers = Array.isArray(body.partNumbers)
        ? body.partNumbers.map((n: unknown) => Number(n))
        : [];
      if (!objectKey || !uploadId || partNumbers.length === 0 || partNumbers.length > 500) {
        return NextResponse.json(
          { success: false, error: "参数不完整或分片数量超限" },
          { status: 400 }
        );
      }
      const urls = signOssMultipartParts({ objectKey, uploadId, partNumbers });
      return NextResponse.json({ success: true, urls });
    }

    if (action === "complete") {
      const objectKey = String(body.objectKey || "");
      const uploadId = String(body.uploadId || "");
      const parts = Array.isArray(body.parts) ? body.parts : [];
      if (!objectKey || !uploadId || parts.length === 0) {
        return NextResponse.json({ success: false, error: "缺少分片合并参数" }, { status: 400 });
      }
      const data = await completeOssVideoMultipart({ objectKey, uploadId, parts });
      return NextResponse.json({ success: true, ...data });
    }

    if (action === "abort") {
      const objectKey = String(body.objectKey || "");
      const uploadId = String(body.uploadId || "");
      if (objectKey && uploadId) {
        await abortOssVideoMultipart({ objectKey, uploadId });
      }
      return NextResponse.json({ success: true });
    }

    return NextResponse.json({ success: false, error: "未知的分片上传动作" }, { status: 400 });
  } catch (error) {
    console.error("Multipart upload error:", error);
    return NextResponse.json(
      {
        success: false,
        error: error instanceof Error ? error.message : "分片上传处理失败",
      },
      { status: 500 }
    );
  }
}
