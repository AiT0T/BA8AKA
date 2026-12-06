"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, Film, Plus, Save, Trash2, X } from "lucide-react";
import type { Photo, PhotoExif, PhotoToneAnalysis } from "@/types/content";
import { analyzeImageClient } from "@/lib/exif-tone";
import { PhotoArtwork } from "@/components/PhotoLightbox";
import { ossVideoPosterUrl } from "@/lib/media";
import { UploadButton } from "./UploadButton";
import { VideoUploadButton } from "./VideoUploadButton";
import { useApp } from "@/components/ThemeProvider";

export function PhotosPanel() {
  const { toast } = useApp();
  const [items, setItems] = useState<Photo[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [mediaType, setMediaType] = useState<"image" | "video">("image");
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

  const resetForm = () => {
    setEditingId(null);
    setMediaType("image");
    setTitle("");
    setLocation("");
    setDate(new Date().toISOString().slice(0, 10));
    setSrc("");
    setExif({});
    setTone(undefined);
    setPalette(undefined);
  };

  const startEdit = (p: Photo) => {
    setEditingId(p.id);
    setMediaType(p.mediaType === "video" ? "video" : "image");
    setTitle(p.title);
    setLocation(p.location || "");
    setDate(p.date || new Date().toISOString().slice(0, 10));
    setSrc(p.src || "");
    setExif(p.exif || {});
    setTone(p.tone);
    setPalette(p.palette);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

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

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim()) return;
    setSaving(true);
    try {
      const hasExif =
        mediaType === "image" && Object.values(exif).some((v) => Boolean(v && String(v).trim()));
      const payload = {
        ...(editingId ? { id: editingId } : {}),
        mediaType,
        title: title.trim(),
        location: location.trim() || "中国",
        date,
        src,
        exif: hasExif ? exif : undefined,
        tone: mediaType === "image" ? tone : undefined,
        palette: mediaType === "image" ? palette : undefined,
      };
      const res = await fetch("/api/photos", {
        method: editingId ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast(editingId ? "相册记录已更新" : mediaType === "video" ? "视频已收录至相册" : "照片已收录至相册");
        resetForm();
        await load();
      } else {
        toast(data.error || "保存失败");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确认删除这张照片记录？")) return;
    await fetch(`/api/photos?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    if (editingId === id) resetForm();
    toast("已删除");
    await load();
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">生活相册管理 ({items.length})</h2>
        <p className="text-xs text-[var(--muted)]">
          支持上传照片（自动提取 EXIF 供灯箱查看）与最高 2GB 视频分片直传 OSS，前台按「照片 / 视频」分类展示
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className={`bento-card rounded-2xl p-4 space-y-4 text-xs ${
          editingId ? "ba-accent-border" : ""
        }`}
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="font-mono ba-accent-text font-semibold">
              {editingId ? "正在编辑相册作品" : "新增相册作品"}
            </span>
            <div className="inline-flex items-center p-0.5 rounded-lg border border-[var(--border)] bg-[var(--bg)]">
              <button
                type="button"
                onClick={() => setMediaType("image")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                  mediaType === "image"
                    ? "ba-accent-soft ba-accent-text"
                    : "text-[var(--muted)]"
                }`}
              >
                照片
              </button>
              <button
                type="button"
                onClick={() => setMediaType("video")}
                className={`px-2.5 py-1 rounded-md text-[11px] font-medium ${
                  mediaType === "video"
                    ? "ba-accent-soft ba-accent-text"
                    : "text-[var(--muted)]"
                }`}
              >
                视频
              </button>
            </div>
            {editingId && (
              <button
                type="button"
                onClick={resetForm}
                className="inline-flex items-center gap-1 px-2 py-0.5 rounded border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
              >
                <X className="w-3 h-3" /> 取消
              </button>
            )}
          </div>
          {mediaType === "image" ? (
            <UploadButton
              folder="photos"
              label={editingId ? "替换照片" : "上传照片到 OSS"}
              onFileSelected={handleAnalyzeFile}
              onUploaded={(url) => setSrc(url)}
            />
          ) : (
            <VideoUploadButton
              folder="album"
              label="直传相册视频到 OSS（最大 2GB）"
              onUploaded={(v) => {
                setSrc(v.url);
                if (!title) setTitle(v.title);
              }}
            />
          )}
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
            placeholder="拍摄地点（如 四川 · 松潘）"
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
            placeholder={mediaType === "video" ? "视频 URL（OSS 直传后自动填入）" : "图片 URL（上传后自动填入）"}
            value={src}
            onChange={(e) => setSrc(e.target.value)}
            className="sm:col-span-3 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
          />
          {mediaType === "image" && (
            <>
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
                placeholder="焦段（如 35mm）"
                value={exif.focalLength || ""}
                onChange={(e) => setExif({ ...exif, focalLength: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
              <input
                placeholder="光圈（如 f/2.2）"
                value={exif.aperture || ""}
                onChange={(e) => setExif({ ...exif, aperture: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
              <input
                placeholder="快门（如 1/640s）"
                value={exif.shutterSpeed || ""}
                onChange={(e) => setExif({ ...exif, shutterSpeed: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
              <input
                placeholder="ISO（如 ISO 100）"
                value={exif.iso || ""}
                onChange={(e) => setExif({ ...exif, iso: e.target.value })}
                className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
            </>
          )}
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
          {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {saving ? "保存中..." : editingId ? "保存修改" : "保存到相册"}
        </button>
      </form>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
        {items.map((p) => (
          <div
            key={p.id}
            className={`bento-card rounded-2xl overflow-hidden ${
              editingId === p.id ? "ba-accent-border" : ""
            }`}
          >
            <div className="h-40 relative bg-zinc-950">
              {p.mediaType === "video" ? (
                <>
                  {ossVideoPosterUrl(p.src, 640) && (
                    <img
                      src={ossVideoPosterUrl(p.src, 640)}
                      alt={p.title}
                      className="w-full h-full object-cover opacity-85"
                    />
                  )}
                  <span className="absolute top-2 right-2 text-xs font-mono px-2 py-0.5 rounded bg-black/70 text-white inline-flex items-center gap-1">
                    <Film className="w-3 h-3 ba-accent-text" /> 视频
                  </span>
                </>
              ) : (
                <PhotoArtwork photo={p} width={640} />
              )}
            </div>
            <div className="p-3.5 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{p.title}</div>
                <div className="text-xs text-[var(--muted)] truncate">
                  {p.location} · {p.date}
                </div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  title="编辑照片"
                  onClick={() => startEdit(p)}
                  className="p-1.5 rounded-lg border border-[var(--border)] hover:ba-accent-border"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                </button>
                <button
                  type="button"
                  title="删除照片"
                  onClick={() => handleDelete(p.id)}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-red-500 hover:bg-red-500/10"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
