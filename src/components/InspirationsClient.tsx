"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { ExternalLink, Heart, X } from "lucide-react";
import type { Inspiration } from "@/types/content";
import { BilibiliPlayer } from "./BilibiliPlayer";
import { formatDateShort } from "@/lib/utils";
import { ossImageUrl } from "@/lib/media";
import { useApp } from "./ThemeProvider";

export function InspirationsClient({ initialItems }: { initialItems: Inspiration[] }) {
  const { toast } = useApp();
  const [items, setItems] = useState<Inspiration[]>(initialItems);
  const [tag, setTag] = useState("全部");
  const [zoomImg, setZoomImg] = useState<{ src: string; title: string } | null>(null);

  useEffect(() => {
    if (!zoomImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomImg(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomImg]);

  const tags = useMemo(() => {
    const s = new Set<string>();
    items.forEach((i) => i.tags?.forEach((t) => s.add(t)));
    return ["全部", ...Array.from(s)];
  }, [items]);

  const filtered = useMemo(
    () => items.filter((i) => tag === "全部" || i.tags?.includes(tag)),
    [items, tag]
  );

  const handleLike = async (id: string) => {
    try {
      const res = await fetch(`/api/inspirations/${id}/like`, { method: "POST" });
      const data = await res.json();
      if (data.success) {
        setItems((prev) =>
          prev.map((item) => (item.id === id ? { ...item, likes: data.likes } : item))
        );
        toast("点赞成功 ♥");
      }
    } catch {
      toast("操作失败");
    }
  };

  return (
    <div className="space-y-6 fade-up">
      <div>
        <div className="text-xs font-mono ba-accent-text">FEED · 灵感短波</div>
        <h1 className="text-2xl font-bold mt-1">灵感笔记与视频动态</h1>
        <p className="text-xs text-[var(--muted)] mt-1">
          碎片想法、图文摘录与 B 站视频卡片（支持离开视口自动停止 + 全局互斥播放）
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {tags.map((t) => (
          <button
            key={t}
            type="button"
            onClick={() => setTag(t)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap ${
              tag === t
                ? "ba-accent-soft ba-accent-border ba-accent-text"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
            }`}
          >
            #{t}
          </button>
        ))}
      </div>

      <div className="space-y-4">
        {filtered.map((item) => (
          <article key={item.id} className="bento-card rounded-2xl p-5 space-y-4">
            <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full ba-accent-bg" />
                <span>{formatDateShort(item.createdAt)}</span>
              </div>
              <button
                type="button"
                onClick={() => handleLike(item.id)}
                className="inline-flex items-center gap-1 hover:ba-accent-text transition-colors"
              >
                <Heart className="w-3.5 h-3.5" /> {item.likes}
              </button>
            </div>

            <div className="space-y-2">
              <h2 className="text-base font-semibold">{item.title}</h2>
              <p className="text-sm text-[var(--muted)] leading-relaxed whitespace-pre-wrap">
                {item.content}
              </p>
            </div>

            {item.images && item.images.length > 0 && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                {item.images.map((img, i) => (
                  <button
                    key={i}
                    type="button"
                    onClick={() => setZoomImg({ src: img, title: item.title })}
                    data-cursor="zoom"
                    className="overflow-hidden rounded-xl border border-[var(--border)] block text-left group"
                  >
                    <img
                      src={ossImageUrl(img, 960)}
                      alt={`${item.title}-${i + 1}`}
                      className="w-full max-h-72 object-cover group-hover:scale-[1.02] transition-transform duration-300"
                      loading="lazy"
                    />
                  </button>
                ))}
              </div>
            )}

            {item.bilibili?.bvid && (
              <BilibiliPlayer
                bvid={item.bilibili.bvid}
                title={item.bilibili.title}
                cover={item.bilibili.cover}
                page={item.bilibili.page}
              />
            )}

            {item.links && item.links.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {item.links.map((l, idx) => (
                  <a
                    key={idx}
                    href={l.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border"
                  >
                    <ExternalLink className="w-3 h-3 ba-accent-text" />
                    <span>{l.title}</span>
                  </a>
                ))}
              </div>
            )}

            {item.tags && item.tags.length > 0 && (
              <div className="flex flex-wrap gap-1.5 pt-1">
                {item.tags.map((t) => (
                  <span
                    key={t}
                    className="text-xs font-mono px-2 py-0.5 rounded-md border border-[var(--border)] text-[var(--muted)]"
                  >
                    #{t}
                  </span>
                ))}
              </div>
            )}
          </article>
        ))}
      </div>

      {zoomImg &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setZoomImg(null)}
            className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="relative max-w-5xl rounded-2xl border border-white/15 bg-zinc-950 overflow-hidden shadow-2xl"
            >
              <button
                type="button"
                onClick={() => setZoomImg(null)}
                className="absolute top-3 right-3 z-10 p-1.5 rounded-lg bg-black/60 border border-white/15 text-zinc-200 hover:text-white"
                aria-label="关闭大图"
              >
                <X className="w-4 h-4" />
              </button>
              <img
                src={ossImageUrl(zoomImg.src, 1800)}
                alt={zoomImg.title}
                className="max-h-[82vh] w-auto object-contain"
              />
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
