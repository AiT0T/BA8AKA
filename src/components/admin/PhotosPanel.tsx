"use client";

import { useCallback, useEffect, useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import type { Photo, PhotoExif, PhotoToneAnalysis } from "@/types/content";
import { analyzeImageClient } from "@/lib/exif-tone";
import { PhotoArtwork } from "@/components/PhotoLightbox";
import { UploadButton } from "./UploadButton";
import { useApp } from "@/components/ThemeProvider";

export function PhotosPanel() {
  const { toast } = useApp();
  const [items, setItems] = useState<Photo[]>([]);
  const [title, setTitle] = useState("");
  const [location, setLocation] = useState("");
  const [date, setDate] = useState(new Date().toISOString().slice(0, 10));
  const [src, setSrc] = useState("");
  const [exif, setExif] = useState<PhotoExif>({});
  const [tone, setTone] = useState<PhotoToneAnalysis | undefined>(undefined);
  const [palette, setPalette] = useState<[string, string, string] | undefined>(undefined);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/photos", { cache: "no-store" });
    const data = await res.json();
    if (data.success) setItems(data.items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAnalyzeFile = async (file: File) => {
    try {
      const result = await analyzeImageClient(file);
      setExif(result.exif);
      setTone(result.tone);
      setPalette(result.palette);
      if (result.exif.takenAt) setDate(result.exif.takenAt);
      if (!title) setTitle(file.name.replace(/\.[^.]+$/, ""));
      toast(`已自动提取 EXIF 与影调：${result.tone.type} (${result.tone.notation})`);
    } catch {
      toast("图片已就绪（无 EXIF 信息，可手工补充）");
    }
  };

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const res = await fetch("/api/photos", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          title: title.trim(),
          location: location.trim() || "中国",
          date,
          src,
          exif,
          tone,
          palette,
        }),
      });
      const data = await res.json();
      if (data.success) {
        toast("照片已收录至相册");
        setTitle("");
        setLocation("");
        setSrc("");
        setExif({});
        setTone(undefined);
        await load();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确认删除这张照片记录？")) return;
    await fetch(`/api/photos?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    toast("已删除");
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">相册与影调分析 ({items.length})</h2>
        <p className="text-xs text-[var(--muted)]">
          选择原图上传至 OSS 时，浏览器自动解析 EXIF 机身/镜头参数与 16 分区影调直方图（零服务端性能负担）
        </p>
      </div>

      <form onSubmit={handleCreate} className="bento-card rounded-2xl p-4 space-y-4 text-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="font-mono ba-accent-text font-semibold">上传新作品</span>
          <UploadButton
            folder="photos"
            label="选择照片（自动提取 EXIF + 影调）"
            onFileSelected={handleAnalyzeFile}
            onUploaded={(url) => setSrc(url)}
          />
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
          <input
            required
            placeholder="作品标题 *"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
          />
          <input
            placeholder="拍摄地点（如 四川 · 康定）"
            value={location}
            onChange={(e) => setLocation(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
          />
          <input
            type="date"
            value={date}
            onChange={(e) => setDate(e.target.value)}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
          />
          <input
            placeholder="图片 URL（上传后自动填入）"
            value={src}
            onChange={(e) => setSrc(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
          />
          <input
            placeholder="机身（如 Sony A7C II）"
            value={exif.camera || ""}
            onChange={(e) => setExif({ ...exif, camera: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
          />
          <input
            placeholder="镜头（如 FE 35mm f/1.8）"
            value={exif.lens || ""}
            onChange={(e) => setExif({ ...exif, lens: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
          />
          <input
            placeholder="参数（如 f/2.2）"
            value={exif.aperture || ""}
            onChange={(e) => setExif({ ...exif, aperture: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
          />
        </div>

        {tone && (
          <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)] flex flex-wrap items-center justify-between gap-3">
            <div className="font-mono">
              影调识别：<strong className="ba-accent-text">{tone.type}</strong> ({tone.notation})
              · 阴影 {tone.low}% / 中间调 {tone.mid}% / 高光 {tone.high}%
            </div>
            <div className="h-8 w-36 flex items-end gap-0.5">
              {tone.histogram.map((v, i) => (
                <div
                  key={i}
                  className="flex-1 rounded-t ba-accent-bg"
                  style={{ height: `${Math.max(10, v)}%` }}
                />
              ))}
            </div>
          </div>
        )}

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)]"
        >
          <Plus className="w-3.5 h-3.5" /> {saving ? "保存中..." : "保存到相册"}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => (
          <div key={p.id} className="bento-card rounded-2xl overflow-hidden">
            <div className="h-40 relative">
              <PhotoArtwork photo={p} />
              {p.tone && (
                <span className="absolute top-2 right-2 text-xs font-mono px-2 py-0.5 rounded bg-black/60 text-white">
                  {p.tone.notation}
                </span>
              )}
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{p.title}</div>
                <div className="text-xs text-[var(--muted)] truncate">
                  {p.location} · {p.date}
                </div>
              </div>
              <button
                type="button"
                onClick={() => handleDelete(p.id)}
                className="p-1.5 rounded-lg border border-[var(--border)] text-red-500 hover:bg-red-500/10 shrink-0"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
