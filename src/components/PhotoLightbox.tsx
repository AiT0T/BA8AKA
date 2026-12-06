"use client";

import { useEffect } from "react";
import { createPortal } from "react-dom";
import type { Photo } from "@/types/content";
import { X } from "lucide-react";

export function PhotoArtwork({
  photo,
  className = "w-full h-full object-cover",
}: {
  photo: Photo;
  className?: string;
}) {
  if (photo.src) {
    return <img src={photo.src} alt={photo.title} className={className} loading="lazy" />;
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
  photo,
  onClose,
}: {
  photo: Photo | null;
  onClose: () => void;
}) {
  useEffect(() => {
    if (!photo) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prev;
      window.removeEventListener("keydown", onKey);
    };
  }, [photo, onClose]);

  if (!photo || typeof document === "undefined") return null;
  const hist = photo.tone?.histogram || [];
  const maxH = Math.max(1, ...hist);

  return createPortal(
    <div className="fixed inset-0 z-[90] flex items-center justify-center p-4">
      <div
        onClick={onClose}
        className="absolute inset-0 bg-black/70 backdrop-blur-sm"
      />
      <div className="relative z-10 w-full max-w-4xl rounded-2xl bg-[var(--bg)] border border-[var(--border)] overflow-hidden shadow-2xl fade-up max-h-[90vh] flex flex-col md:flex-row">
        <div className="md:w-3/5 bg-[var(--surface-subtle)] flex items-center justify-center p-4 sm:p-6 min-h-[240px]">
          <div className="w-full h-full max-h-[65vh] rounded-xl overflow-hidden border border-[var(--border)]">
            <PhotoArtwork photo={photo} className="w-full h-full object-contain max-h-[65vh]" />
          </div>
        </div>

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
        </div>
      </div>
    </div>,
    document.body
  );
}
