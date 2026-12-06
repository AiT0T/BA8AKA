"use client";

import { useRef, useState } from "react";
import { Upload } from "lucide-react";
import { useApp } from "@/components/ThemeProvider";

export function UploadButton({
  folder = "general",
  accept = "image/*",
  label = "上传到 OSS",
  onUploaded,
  onFileSelected,
}: {
  folder?: string;
  accept?: string;
  label?: string;
  onUploaded: (url: string, storage: "oss" | "local") => void;
  onFileSelected?: (file: File) => Promise<void> | void;
}) {
  const { toast } = useApp();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [uploading, setUploading] = useState(false);

  const handleChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploading(true);
    try {
      if (onFileSelected) {
        await onFileSelected(file);
      }
      const fd = new FormData();
      fd.append("file", file);
      fd.append("folder", folder);
      const res = await fetch("/api/upload", { method: "POST", body: fd });
      const data = await res.json();
      if (res.ok && data.success && data.url) {
        onUploaded(data.url, data.storage);
        toast(data.storage === "oss" ? "已上传至阿里云 OSS" : "未配置 OSS，已保存至本地 uploads");
      } else {
        toast(data.error || "上传失败");
      }
    } catch {
      toast("上传异常");
    } finally {
      setUploading(false);
      if (inputRef.current) inputRef.current.value = "";
    }
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleChange}
        className="hidden"
      />
      <button
        type="button"
        disabled={uploading}
        onClick={() => inputRef.current?.click()}
        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border disabled:opacity-50 shrink-0"
      >
        <Upload className="w-3.5 h-3.5 ba-accent-text" />
        <span>{uploading ? "上传中..." : label}</span>
      </button>
    </>
  );
}
