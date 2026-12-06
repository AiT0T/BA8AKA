"use client";

import { useRef, useState } from "react";
import { Film, X } from "lucide-react";
import { useApp } from "@/components/ThemeProvider";

const MAX_BYTES = 2 * 1024 * 1024 * 1024; // 2 GiB
const CONCURRENCY = 3;
const MAX_PART_RETRIES = 3;

function formatBytes(bytes: number): string {
  if (bytes >= 1024 * 1024 * 1024) {
    return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

export function VideoUploadButton({
  folder = "travels",
  label = "直传视频到 OSS（最大 2GB）",
  onUploaded,
}: {
  folder?: string;
  label?: string;
  onUploaded: (video: { url: string; title: string }) => void;
}) {
  const { toast } = useApp();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const abortedRef = useRef(false);
  const activeXhrsRef = useRef<Set<XMLHttpRequest>>(new Set());
  const sessionRef = useRef<{ objectKey: string; uploadId: string } | null>(null);

  const [uploading, setUploading] = useState(false);
  const [fileName, setFileName] = useState("");
  const [progressPct, setProgressPct] = useState(0);
  const [statusText, setStatusText] = useState("");

  const cancelUpload = async () => {
    abortedRef.current = true;
    for (const xhr of activeXhrsRef.current) {
      try {
        xhr.abort();
      } catch {
        // ignore
      }
    }
    activeXhrsRef.current.clear();
    const sess = sessionRef.current;
    sessionRef.current = null;
    if (sess) {
      try {
        await fetch("/api/upload/multipart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "abort",
            objectKey: sess.objectKey,
            uploadId: sess.uploadId,
          }),
        });
      } catch {
        // ignore cleanup error
      }
    }
    setUploading(false);
    setProgressPct(0);
    setStatusText("");
    toast("已取消视频上传并清理分片");
  };

  const putPartWithProgress = (
    url: string,
    blob: Blob,
    onPartBytes: (loaded: number) => void
  ): Promise<string> => {
    return new Promise((resolve, reject) => {
      const xhr = new XMLHttpRequest();
      activeXhrsRef.current.add(xhr);

      xhr.open("PUT", url, true);
      xhr.setRequestHeader("Content-Type", "application/octet-stream");

      xhr.upload.onprogress = (ev) => {
        if (ev.lengthComputable) {
          onPartBytes(ev.loaded);
        }
      };

      xhr.onload = () => {
        activeXhrsRef.current.delete(xhr);
        if (xhr.status >= 200 && xhr.status < 300) {
          onPartBytes(blob.size);
          const etag = xhr.getResponseHeader("ETag") || xhr.getResponseHeader("etag");
          if (!etag) {
            reject(new Error("OSS 未返回 ETag，请检查存储桶 CORS ExposeHeader 配置"));
            return;
          }
          resolve(etag);
        } else {
          reject(new Error(`分片上传失败 (HTTP ${xhr.status})`));
        }
      };

      xhr.onerror = () => {
        activeXhrsRef.current.delete(xhr);
        reject(new Error("网络中断或被 CORS 拦截"));
      };

      xhr.onabort = () => {
        activeXhrsRef.current.delete(xhr);
        reject(new Error("ABORTED"));
      };

      xhr.send(blob);
    });
  };

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > MAX_BYTES) {
      toast("单个视频文件不能超过 2GB");
      if (inputRef.current) inputRef.current.value = "";
      return;
    }

    abortedRef.current = false;
    setUploading(true);
    setFileName(file.name);
    setProgressPct(0);
    setStatusText(`初始化分片上传 (${formatBytes(file.size)})...`);

    const startedAt = Date.now();
    let objectKey = "";
    let uploadId = "";

    try {
      // 1. Init multipart upload on server
      const initRes = await fetch("/api/upload/multipart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "init",
          filename: file.name,
          contentType: file.type || "video/mp4",
          fileSize: file.size,
          folder,
        }),
      });
      const initData = await initRes.json();
      if (!initRes.ok || !initData.success) {
        throw new Error(initData.error || "初始化 OSS 分片上传失败");
      }

      objectKey = initData.objectKey;
      uploadId = initData.uploadId;
      const partSize = Number(initData.partSize) || 8 * 1024 * 1024;
      sessionRef.current = { objectKey, uploadId };

      const totalParts = Math.max(1, Math.ceil(file.size / partSize));
      const allPartNumbers = Array.from({ length: totalParts }, (_, i) => i + 1);

      // 2. Request presigned URLs in batches of 200
      const signedUrls: Record<number, string> = {};
      for (let i = 0; i < allPartNumbers.length; i += 200) {
        if (abortedRef.current) throw new Error("ABORTED");
        const batch = allPartNumbers.slice(i, i + 200);
        const signRes = await fetch("/api/upload/multipart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            action: "sign-parts",
            objectKey,
            uploadId,
            partNumbers: batch,
          }),
        });
        const signData = await signRes.json();
        if (!signRes.ok || !signData.success) {
          throw new Error(signData.error || "获取分片签名失败");
        }
        Object.assign(signedUrls, signData.urls);
      }

      // 3. Upload chunks directly to Aliyun OSS with concurrency = 3
      const loadedByPart = new Array<number>(totalParts).fill(0);
      const completedParts: { number: number; etag: string }[] = [];
      let nextIdx = 0;

      const updateProgress = () => {
        const uploadedBytes = loadedByPart.reduce((sum, n) => sum + n, 0);
        const pct = Math.min(99, Math.round((uploadedBytes / file.size) * 100));
        const elapsedSec = Math.max(0.2, (Date.now() - startedAt) / 1000);
        const speedMbps = uploadedBytes / (1024 * 1024) / elapsedSec;
        setProgressPct(pct);
        setStatusText(
          `${pct}% · ${formatBytes(uploadedBytes)} / ${formatBytes(file.size)} · ${speedMbps.toFixed(1)} MB/s`
        );
      };

      const worker = async () => {
        while (nextIdx < totalParts) {
          if (abortedRef.current) throw new Error("ABORTED");
          const idx = nextIdx++;
          const partNumber = idx + 1;
          const start = idx * partSize;
          const end = Math.min(file.size, start + partSize);
          const chunk = file.slice(start, end);
          const url = signedUrls[partNumber];

          let etag = "";
          let lastErr: unknown;
          for (let attempt = 1; attempt <= MAX_PART_RETRIES; attempt++) {
            if (abortedRef.current) throw new Error("ABORTED");
            try {
              loadedByPart[idx] = 0;
              etag = await putPartWithProgress(url, chunk, (loaded) => {
                loadedByPart[idx] = loaded;
                updateProgress();
              });
              lastErr = null;
              break;
            } catch (err) {
              if (abortedRef.current || (err instanceof Error && err.message === "ABORTED")) {
                throw new Error("ABORTED");
              }
              lastErr = err;
              if (attempt < MAX_PART_RETRIES) {
                await new Promise((r) => setTimeout(r, 800 * attempt));
              }
            }
          }
          if (lastErr) throw lastErr;
          completedParts.push({ number: partNumber, etag });
        }
      };

      await Promise.all(
        Array.from({ length: Math.min(CONCURRENCY, totalParts) }, () => worker())
      );

      if (abortedRef.current) throw new Error("ABORTED");

      // 4. Complete multipart upload
      setStatusText("分片传输完成，正在合并视频文件...");
      const completeRes = await fetch("/api/upload/multipart", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "complete",
          objectKey,
          uploadId,
          parts: completedParts,
        }),
      });
      const completeData = await completeRes.json();
      if (!completeRes.ok || !completeData.success) {
        throw new Error(completeData.error || "合并视频分片失败");
      }

      sessionRef.current = null;
      setProgressPct(100);
      const cleanTitle = file.name.replace(/\.[^.]+$/, "");
      onUploaded({ url: completeData.url, title: cleanTitle });
      toast(`视频直传 OSS 成功 (${formatBytes(file.size)})`);
    } catch (err) {
      if (err instanceof Error && err.message === "ABORTED") {
        return;
      }
      if (objectKey && uploadId) {
        fetch("/api/upload/multipart", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ action: "abort", objectKey, uploadId }),
        }).catch(() => {});
      }
      sessionRef.current = null;
      toast(err instanceof Error ? err.message : "视频上传失败");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center gap-2 flex-wrap">
        <input
          ref={inputRef}
          type="file"
          accept="video/mp4,video/quicktime,video/webm,video/x-matroska,.mp4,.mov,.webm,.m4v,.mkv"
          onChange={handleChange}
          className="hidden"
        />
        <button
          type="button"
          disabled={uploading}
          onClick={() => inputRef.current?.click()}
          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border disabled:opacity-50 shrink-0"
        >
          <Film className="w-3.5 h-3.5 ba-accent-text" />
          <span>{uploading ? `直传中 ${progressPct}%` : label}</span>
        </button>

        {uploading && (
          <button
            type="button"
            onClick={cancelUpload}
            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs border border-red-500/40 text-red-500 hover:bg-red-500/10"
          >
            <X className="w-3.5 h-3.5" /> 取消上传
          </button>
        )}
      </div>

      {uploading && (
        <div className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[11px] font-mono">
            <span className="truncate text-[var(--fg)]">{fileName}</span>
            <span className="ba-accent-text shrink-0">{progressPct}%</span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[var(--border)] overflow-hidden">
            <div
              className="h-full ba-accent-bg transition-all duration-150"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <div className="text-[11px] font-mono text-[var(--muted)]">{statusText}</div>
        </div>
      )}
    </div>
  );
}
