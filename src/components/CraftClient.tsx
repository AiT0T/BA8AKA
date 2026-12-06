"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { ChevronLeft, ChevronRight, ExternalLink, Github, Images, X } from "lucide-react";
import type { ProjectItem, StackItem } from "@/types/content";
import { ossImageUrl } from "@/lib/media";

function getProjectGallery(p: ProjectItem): string[] {
  const list: string[] = [];
  if (p.cover?.trim()) list.push(p.cover.trim());
  if (Array.isArray(p.images)) {
    for (const img of p.images) {
      const clean = img.trim();
      if (clean && !list.includes(clean)) list.push(clean);
    }
  }
  return list;
}

export function CraftClient({
  projects,
  stacks,
}: {
  projects: ProjectItem[];
  stacks: StackItem[];
}) {
  const [filter, setFilter] = useState<"all" | "project" | "demo">("all");
  const [activeSlideByProject, setActiveSlideByProject] = useState<Record<string, number>>({});
  const [lightbox, setLightbox] = useState<{
    title: string;
    images: string[];
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!lightbox) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setLightbox(null);
      if (e.key === "ArrowLeft") {
        setLightbox((prev) =>
          prev
            ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
            : null
        );
      }
      if (e.key === "ArrowRight") {
        setLightbox((prev) =>
          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
        );
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [lightbox]);

  const list = projects.filter((p) => filter === "all" || p.type === filter);

  const statusLabel = (s: ProjectItem["status"]) => {
    if (s === "in-progress") return "● 进行中";
    if (s === "planned") return "○ 计划中";
    return "✓ 已上线";
  };

  return (
    <div className="space-y-8 fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono ba-accent-text">CRAFT · 作品与实验</div>
          <h1 className="text-2xl font-bold mt-1">项目、Demo 与技术栈</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            聚合个人项目、射频硬件实验与主力工程技术栈
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: "全部" },
              { id: "project", label: "项目" },
              { id: "demo", label: "交互 Demo" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                filter === f.id
                  ? "ba-accent-soft ba-accent-border ba-accent-text"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {list.map((p) => {
          const gallery = getProjectGallery(p);
          const slideIdx = Math.min(activeSlideByProject[p.id] ?? 0, Math.max(0, gallery.length - 1));
          const activeImg = gallery[slideIdx];

          return (
            <div
              key={p.id}
              className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                {activeImg && (
                  <div className="space-y-2">
                    <button
                      type="button"
                      onClick={() =>
                        setLightbox({ title: p.title, images: gallery, index: slideIdx })
                      }
                      data-cursor="zoom"
                      className="w-full relative h-48 sm:h-52 rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)] group block"
                    >
                      <img
                        src={ossImageUrl(activeImg, 1200)}
                        alt={`${p.title} 截图 ${slideIdx + 1}`}
                        className="w-full h-full object-cover object-top transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                        loading="lazy"
                      />
                      {gallery.length > 1 && (
                        <span className="absolute bottom-2.5 right-2.5 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-xs text-white text-[11px] font-mono inline-flex items-center gap-1">
                          <Images className="w-3 h-3 ba-accent-text" />
                          {slideIdx + 1} / {gallery.length}
                        </span>
                      )}
                    </button>

                    {gallery.length > 1 && (
                      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
                        {gallery.map((img, idx) => (
                          <button
                            key={`${img}-${idx}`}
                            type="button"
                            onClick={() =>
                              setActiveSlideByProject((prev) => ({ ...prev, [p.id]: idx }))
                            }
                            className={`h-11 w-20 shrink-0 rounded-lg overflow-hidden border transition-all ${
                              idx === slideIdx
                                ? "ba-accent-border ring-1 ring-[var(--accent)] opacity-100"
                                : "border-[var(--border)] opacity-60 hover:opacity-100"
                            }`}
                          >
                            <img
                              src={ossImageUrl(img, 320)}
                              alt={`${p.title} 缩略图 ${idx + 1}`}
                              className="w-full h-full object-cover object-top"
                              loading="lazy"
                            />
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}

                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-mono text-[var(--muted)] uppercase">
                    {p.type}
                  </span>
                  <span
                    className={`text-xs font-mono px-2 py-0.5 rounded-md border border-[var(--border)] ${
                      p.status === "in-progress"
                        ? "ba-accent-soft ba-accent-text"
                        : "text-[var(--muted)]"
                    }`}
                  >
                    {statusLabel(p.status)}
                  </span>
                </div>

                <h2 className="text-base sm:text-lg font-semibold leading-snug">{p.title}</h2>
                <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed whitespace-pre-line">
                  {p.description}
                </p>

                {p.highlights && p.highlights.length > 0 && (
                  <ul className="space-y-1 pt-1">
                    {p.highlights.map((h, i) => (
                      <li
                        key={i}
                        className="text-xs text-[var(--muted)] flex items-start gap-1.5 leading-relaxed"
                      >
                        <span className="ba-accent-text font-mono mt-0.5">▸</span>
                        <span>{h}</span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
                <div className="flex flex-wrap gap-1.5">
                  {p.tags.map((t) => (
                    <span
                      key={t}
                      className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)]"
                    >
                      {t}
                    </span>
                  ))}
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  {p.github && (
                    <a
                      href={p.github}
                      target="_blank"
                      rel="noopener noreferrer"
                      title="GitHub"
                      className="p-1.5 rounded-lg border border-[var(--border)] hover:ba-accent-border"
                    >
                      <Github className="w-3.5 h-3.5" />
                    </a>
                  )}
                  {p.url &&
                    (p.url.startsWith("/") ? (
                      <Link
                        href={p.url}
                        className="text-xs ba-accent-text hover:underline inline-flex items-center gap-1"
                      >
                        体验 <ExternalLink className="w-3 h-3" />
                      </Link>
                    ) : (
                      <a
                        href={p.url}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-xs ba-accent-text hover:underline inline-flex items-center gap-1"
                      >
                        访问 <ExternalLink className="w-3 h-3" />
                      </a>
                    ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Stack Matrix */}
      <section className="space-y-3">
        <div>
          <div className="text-xs font-mono text-[var(--muted)]">TOOLBELT · STACK</div>
          <h2 className="text-lg font-semibold mt-0.5">主力技术栈</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stacks.map((s) => {
            const card = (
              <div className="bento-card rounded-xl p-3.5 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{s.name}</span>
                  <span className="text-[11px] font-mono text-[var(--muted)]">
                    {s.category}
                  </span>
                </div>
                <div className="text-xs text-[var(--muted)] mt-1 line-clamp-2 leading-relaxed">
                  {s.role}
                </div>
              </div>
            );
            return s.url ? (
              <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer">
                {card}
              </a>
            ) : (
              <div key={s.id}>{card}</div>
            );
          })}
        </div>
      </section>

      {/* Project Screenshot Lightbox */}
      {lightbox &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setLightbox(null)}
            className="fixed inset-0 z-[120] bg-black/88 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl rounded-2xl border border-white/15 bg-zinc-950 overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="text-sm font-medium text-white truncate">
                  {lightbox.title}
                  {lightbox.images.length > 1 && (
                    <span className="ml-2 text-xs font-mono text-zinc-400">
                      ({lightbox.index + 1} / {lightbox.images.length})
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setLightbox(null)}
                  className="p-1.5 rounded-lg border border-white/15 text-zinc-300 hover:text-white"
                  aria-label="关闭截图预览"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative bg-black h-[62vh] sm:h-[72vh] w-full flex items-center justify-center overflow-hidden select-none">
                <img
                  key={lightbox.images[lightbox.index]}
                  src={ossImageUrl(lightbox.images[lightbox.index], 1800)}
                  alt={lightbox.title}
                  className="max-h-full max-w-full w-auto h-auto object-contain px-14 py-3"
                />
                {lightbox.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      data-static-btn="1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightbox((prev) =>
                          prev
                            ? {
                                ...prev,
                                index:
                                  (prev.index - 1 + prev.images.length) % prev.images.length,
                              }
                            : null
                        );
                      }}
                      className="absolute left-3 inset-y-0 my-auto z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white hover:bg-black/90 active:bg-white/25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      data-static-btn="1"
                      onClick={(e) => {
                        e.stopPropagation();
                        setLightbox((prev) =>
                          prev
                            ? { ...prev, index: (prev.index + 1) % prev.images.length }
                            : null
                        );
                      }}
                      className="absolute right-3 inset-y-0 my-auto z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white hover:bg-black/90 active:bg-white/25 flex items-center justify-center cursor-pointer"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
