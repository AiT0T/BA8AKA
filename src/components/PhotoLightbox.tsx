"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Photo } from "@/types/content";
import { ChevronLeft, ChevronRight, ExternalLink, X } from "lucide-react";
import { ossImageUrl } from "@/lib/media";

export function PhotoArtwork({
  photo,
  width = 960,
  className = "w-full h-full object-cover",
}: {
  photo: Photo;
  width?: number;
  className?: string;
}) {
  if (photo.src) {
    return (
      <img
        src={ossImageUrl(photo.src, width)}
        alt={photo.title}
        className={className}
        loading="lazy"
      />
    );
  }
  const [c1, c2, c3] = photo.palette || ["#1e293b", "#b45309", "#fbbf24"];
  const gradId = `ba-photo-grad-${photo.id.replace(/[^a-zA-Z0-9]/g, "")}`;

  return (
    <svg viewBox="0 0 400 260" className={className} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={gradId} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={c1} />
          <stop offset="58%" stopColor={c2} />
          <stop offset="100%" stopColor={c3} />
        </linearGradient>
      </defs>
      <rect width="400" height="260" fill={`url(#${gradId})`} />
      <circle cx="304" cy="64" r="34" fill={c3} fillOpacity="0.32" />
      <path
        d="M0 195 Q95 130 190 165 T400 142 L400 260 L0 260 Z"
        fill={c1}
        fillOpacity="0.55"
      />
      <path
        d="M0 220 Q135 170 265 198 T400 182 L400 260 L0 260 Z"
        fill={c1}
        fillOpacity="0.82"
      />
      {photo.exif?.camera && (
        <text x="16" y="26" fill="#ffffff" fillOpacity="0.72" fontSize="12" fontFamily="monospace">
          {photo.exif.camera} {photo.exif.focalLength ? `· ${photo.exif.focalLength}` : ""}
        </text>
      )}
    </svg>
  );
}

export function PhotoLightbox({
  photos,
  activeIndex,
  onNavigate,
  onClose,
}: {
  photos: Photo[];
  activeIndex: number;
  onNavigate?: (nextIndex: number) => void;
  onClose: () => void;
}) {
  const isOpen = activeIndex >= 0 && activeIndex < photos.length;
  const photo = isOpen ? photos[activeIndex] : null;
  const canNavigate = photos.length > 1 && Boolean(onNavigate);

  useEffect(() => {
    if (!isOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        onClose();
      } else if (e.key === "ArrowLeft" && canNavigate && onNavigate) {
        onNavigate((activeIndex - 1 + photos.length) % photos.length);
      } else if (e.key === "ArrowRight" && canNavigate && onNavigate) {
        onNavigate((activeIndex + 1) % photos.length);
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [isOpen, activeIndex, photos.length, canNavigate, onNavigate, onClose]);

  if (!photo || typeof document === "undefined") return null;

  const hist = photo.tone?.histogram || [];
  const maxH = Math.max(1, ...hist);

  const goPrev = () => {
    if (canNavigate && onNavigate) {
      onNavigate((activeIndex - 1 + photos.length) % photos.length);
    }
  };
  const goNext = () => {
    if (canNavigate && onNavigate) {
      onNavigate((activeIndex + 1) % photos.length);
    }
  };

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-3 sm:p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/75 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-4xl rounded-2xl bg-[var(--bg)] border border-[var(--border)] overflow-hidden shadow-2xl fade-up max-h-[90vh] flex flex-col md:flex-row">
        {/* Image Stage (fixed height so prev/next buttons never jump) */}
        <div className="md:w-3/5 bg-[var(--surface-subtle)] flex items-center justify-center p-4 sm:p-6 h-[44vh] md:h-[72vh] relative select-none">
          <div className="w-full h-full rounded-xl overflow-hidden flex items-center justify-center bg-black/25">
            <PhotoArtwork
              photo={photo}
              width={2000}
              className="max-w-full max-h-full w-auto h-auto object-contain rounded-lg"
            />
          </div>

          {canNavigate && (
            <>
              <button
                type="button"
                data-static-btn="1"
                onClick={(e) => {
                  e.stopPropagation();
                  goPrev();
                }}
                aria-label="上一张"
                className="absolute left-3 inset-y-0 my-auto z-20 w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 active:bg-white/25 text-white border border-white/20 flex items-center justify-center cursor-pointer"
              >
                <ChevronLeft className="w-5 h-5" />
              </button>
              <button
                type="button"
                data-static-btn="1"
                onClick={(e) => {
                  e.stopPropagation();
                  goNext();
                }}
                aria-label="下一张"
                className="absolute right-3 inset-y-0 my-auto z-20 w-10 h-10 rounded-full bg-black/65 hover:bg-black/90 active:bg-white/25 text-white border border-white/20 flex items-center justify-center cursor-pointer"
              >
                <ChevronRight className="w-5 h-5" />
              </button>
              <div className="absolute bottom-3 left-1/2 -translate-x-1/2 px-2.5 py-0.5 rounded-full bg-black/65 text-white text-xs font-mono">
                {activeIndex + 1} / {photos.length} · ← / →
              </div>
            </>
          )}
        </div>

        {/* Metadata & Tone Sidebar */}
        <div className="md:w-2/5 p-5 border-t md:border-t-0 md:border-l border-[var(--border)] overflow-y-auto space-y-4">
          <div className="flex items-start justify-between gap-2">
            <div>
              <h3 className="font-bold text-base">{photo.title}</h3>
              <p className="text-xs text-[var(--muted)] mt-0.5">
                📍 {photo.location} · {photo.date}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              aria-label="关闭灯箱"
              className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface)]"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {photo.exif && (
            <div className="space-y-2">
              <div className="text-xs font-mono text-[var(--muted)]">EXIF 参数</div>
              <div className="grid grid-cols-2 gap-2 text-xs font-mono">
                <div className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <div className="text-[var(--muted)]">机身</div>
                  <div className="truncate">{photo.exif.camera || "—"}</div>
                </div>
                <div className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <div className="text-[var(--muted)]">镜头</div>
                  <div className="truncate">{photo.exif.lens || "—"}</div>
                </div>
                <div className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <div className="text-[var(--muted)]">光圈 / 快门</div>
                  <div>
                    {photo.exif.aperture || "—"} · {photo.exif.shutterSpeed || "—"}
                  </div>
                </div>
                <div className="p-2 rounded-lg border border-[var(--border)] bg-[var(--surface)]">
                  <div className="text-[var(--muted)]">焦段 / ISO</div>
                  <div>
                    {photo.exif.focalLength || "—"} · {photo.exif.iso || "—"}
                  </div>
                </div>
              </div>
            </div>
          )}

          {photo.tone && (
            <div className="space-y-2">
              <div className="flex items-center justify-between text-xs font-mono">
                <span className="text-[var(--muted)]">影调分析 · TONE</span>
                <span className="ba-accent-text font-semibold">
                  {photo.tone.type} ({photo.tone.notation})
                </span>
              </div>
              <div className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] space-y-2.5">
                <div className="h-16 flex items-end gap-1">
                  {hist.map((v, idx) => (
                    <div
                      key={idx}
                      className="flex-1 rounded-t ba-accent-bg"
                      style={{
                        height: `${Math.max(6, Math.round((v / maxH) * 100))}%`,
                        opacity: 0.35 + (v / maxH) * 0.65,
                      }}
                    />
                  ))}
                </div>
                <div className="grid grid-cols-3 text-center text-xs font-mono text-[var(--muted)]">
                  <div>阴影 {photo.tone.low}%</div>
                  <div>中间调 {photo.tone.mid}%</div>
                  <div>高光 {photo.tone.high}%</div>
                </div>
              </div>
            </div>
          )}

          {photo.src && (
            <div className="pt-2 border-t border-[var(--border)] flex items-center justify-between text-xs">
              <span className="text-[var(--muted)] font-mono">OSS WebP 高清预览</span>
              <a
                href={photo.src}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 ba-accent-text hover:underline font-mono"
              >
                下载原图 <ExternalLink className="w-3 h-3" />
              </a>
            </div>
          )}
        </div>
      </div>
    </div>,
    document.body
  );
}
