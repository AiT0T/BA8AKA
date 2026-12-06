"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { ExternalLink, Film, Play, X } from "lucide-react";
import type {
  FitnessRecord,
  Photo,
  TimelineEvent,
  TravelRecord,
  WorkspaceItem,
} from "@/types/content";
import { PhotoArtwork, PhotoLightbox } from "./PhotoLightbox";
import { ossImageUrl, ossVideoPosterUrl } from "@/lib/media";

type LifeTab = "album" | "travel" | "fitness" | "workspace" | "timeline";

const SUB_TABS: { id: LifeTab; label: string }[] = [
  { id: "album", label: "生活相册 (EXIF)" },
  { id: "travel", label: "旅行记录" },
  { id: "fitness", label: "健康记录" },
  { id: "workspace", label: "工作空间" },
  { id: "timeline", label: "时间笔记" },
];

export function LifeClient({
  photos,
  travels,
  fitness,
  workspace,
  timeline,
}: {
  photos: Photo[];
  travels: TravelRecord[];
  fitness: FitnessRecord[];
  workspace: WorkspaceItem[];
  timeline: TimelineEvent[];
}) {
  const searchParams = useSearchParams();
  const router = useRouter();
  const paramTab = searchParams.get("tab") as LifeTab | null;
  const validTab = SUB_TABS.some((t) => t.id === paramTab) ? (paramTab as LifeTab) : "album";

  const [tab, setTab] = useState<LifeTab>(validTab);
  const [toneFilter, setToneFilter] = useState("全部");
  const [locationFilter, setLocationFilter] = useState("全部");
  const [activePhotoIndex, setActivePhotoIndex] = useState(-1);
  const [activeVideo, setActiveVideo] = useState<{ url: string; title?: string } | null>(null);

  useEffect(() => {
    if (!activeVideo) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setActiveVideo(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeVideo]);

  useEffect(() => {
    setTab(validTab);
  }, [validTab]);

  const handleTabChange = (next: LifeTab) => {
    setTab(next);
    router.replace(`/life?tab=${next}`, { scroll: false });
  };

  // Album tone & location facets
  const toneTypes = useMemo(() => {
    const s = new Set(photos.map((p) => p.tone?.type).filter(Boolean) as string[]);
    return ["全部", ...Array.from(s)];
  }, [photos]);

  const locations = useMemo(() => {
    const s = new Set(photos.map((p) => p.location).filter(Boolean));
    return ["全部", ...Array.from(s)];
  }, [photos]);

  const filteredPhotos = useMemo(
    () =>
      photos.filter(
        (p) =>
          (toneFilter === "全部" || p.tone?.type === toneFilter) &&
          (locationFilter === "全部" || p.location === locationFilter)
      ),
    [photos, toneFilter, locationFilter]
  );

  // Group fitness records by YYYY-MM
  const fitnessByMonth = useMemo(() => {
    const groups = new Map<string, FitnessRecord[]>();
    for (const r of fitness) {
      const ym = (r.date || "").slice(0, 7) || "未知月份";
      if (!groups.has(ym)) groups.set(ym, []);
      groups.get(ym)!.push(r);
    }
    return Array.from(groups.entries()).sort((a, b) => b[0].localeCompare(a[0]));
  }, [fitness]);

  return (
    <div className="space-y-6 fade-up">
      <div>
        <div className="text-xs font-mono ba-accent-text">LIFE · 生活空间</div>
        <h1 className="text-2xl font-bold mt-1">摄影、足迹、运动与装备</h1>
        <p className="text-xs text-[var(--muted)] mt-1">
          保留 EXIF 与影调分析相册、旅行记录、健康月度打卡、桌面 EDC 与时间笔记
        </p>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-1">
        {SUB_TABS.map((st) => (
          <button
            key={st.id}
            type="button"
            onClick={() => handleTabChange(st.id)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-medium border whitespace-nowrap transition-colors ${
              tab === st.id
                ? "ba-accent-soft ba-accent-border ba-accent-text"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {st.label}
          </button>
        ))}
      </div>

      {tab === "album" && (
        <div className="space-y-4">
          {/* Tone & Location Filters */}
          <div className="flex flex-wrap items-center justify-between gap-3 text-xs">
            <div className="flex items-center gap-1.5 overflow-x-auto no-scrollbar">
              <span className="font-mono text-[var(--muted)] mr-1">影调:</span>
              {toneTypes.map((t) => (
                <button
                  key={t}
                  type="button"
                  onClick={() => {
                    setToneFilter(t);
                    setActivePhotoIndex(-1);
                  }}
                  className={`px-2.5 py-1 rounded-lg border whitespace-nowrap ${
                    toneFilter === t
                      ? "ba-accent-soft ba-accent-border ba-accent-text"
                      : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                  }`}
                >
                  {t}
                </button>
              ))}
            </div>

            {locations.length > 2 && (
              <div className="flex items-center gap-2">
                <span className="font-mono text-[var(--muted)]">地点:</span>
                <select
                  value={locationFilter}
                  onChange={(e) => {
                    setLocationFilter(e.target.value);
                    setActivePhotoIndex(-1);
                  }}
                  className="px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs outline-none"
                >
                  {locations.map((loc) => (
                    <option key={loc} value={loc}>
                      {loc}
                    </option>
                  ))}
                </select>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            {filteredPhotos.map((p, idx) => (
              <div
                key={p.id}
                onClick={() => setActivePhotoIndex(idx)}
                data-cursor="zoom"
                className="bento-card rounded-2xl overflow-hidden cursor-pointer group"
              >
                <div className="h-56 relative overflow-hidden">
                  <PhotoArtwork
                    photo={p}
                    width={960}
                    className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
                  />
                  {p.tone && (
                    <div className="absolute top-3 right-3 px-2 py-0.5 rounded-md bg-black/55 backdrop-blur-xs text-white text-xs font-mono">
                      {p.tone.type}
                    </div>
                  )}
                </div>
                <div className="p-4 space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <h3 className="font-semibold text-sm truncate">{p.title}</h3>
                    <span className="text-xs text-[var(--muted)] shrink-0">{p.location}</span>
                  </div>
                  <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
                    <span>
                      {[p.exif?.aperture, p.exif?.shutterSpeed, p.exif?.iso]
                        .filter(Boolean)
                        .join(" · ") || p.date}
                    </span>
                    <span className="ba-accent-text group-hover:underline">影调详情 →</span>
                  </div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {tab === "travel" && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {travels.map((t) => (
            <div
              key={t.id}
              className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
                  <span>{t.date}</span>
                  <span className="ba-accent-text">
                    {"★".repeat(Math.max(1, Math.min(5, t.rating || 5)))}
                  </span>
                </div>
                <h3 className="text-base font-semibold">{t.title}</h3>
                <div className="text-xs text-[var(--muted)]">
                  📍 {t.destination}
                  {t.weather ? ` · ${t.weather}` : ""}
                  {t.companions ? ` · 同行: ${t.companions}` : ""}
                  {typeof t.cost === "number" && t.cost > 0 ? ` · ¥${t.cost}` : ""}
                </div>
                <p className="text-xs text-[var(--muted)] leading-relaxed pt-1">
                  {t.description}
                </p>
                {t.images && t.images.length > 0 && (
                  <div
                    className={`grid gap-2 mt-2 ${
                      t.images.length > 1 ? "grid-cols-3" : "grid-cols-1"
                    }`}
                  >
                    {t.images.slice(0, 6).map((img, idx) => (
                      <a key={idx} href={img} target="_blank" rel="noopener noreferrer">
                        <img
                          src={ossImageUrl(img, t.images.length > 1 ? 480 : 960)}
                          alt={`${t.title}-${idx + 1}`}
                          className={`w-full object-cover rounded-lg border border-[var(--border)] hover:opacity-90 transition-opacity ${
                            t.images.length > 1 ? "h-20" : "h-40"
                          }`}
                          loading="lazy"
                        />
                      </a>
                    ))}
                  </div>
                )}
                {t.videos && t.videos.length > 0 && (
                  <div className="space-y-1.5 mt-2">
                    {t.videos.map((v, vIdx) => {
                      const poster = v.thumbnail || ossVideoPosterUrl(v.url, 640);
                      return (
                        <button
                          key={`${v.url}-${vIdx}`}
                          type="button"
                          onClick={() =>
                            setActiveVideo({
                              url: v.url,
                              title: v.title || `${t.title} · 视频 ${vIdx + 1}`,
                            })
                          }
                          data-cursor="zoom"
                          className="w-full relative h-28 rounded-xl overflow-hidden border border-[var(--border)] bg-zinc-950 group text-left block"
                        >
                          {poster && (
                            <img
                              src={poster}
                              alt={v.title || t.title}
                              className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-500"
                              loading="lazy"
                              onError={(e) => {
                                (e.currentTarget as HTMLImageElement).style.display = "none";
                              }}
                            />
                          )}
                          <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-2.5">
                            <span className="self-start inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 backdrop-blur-xs text-[10px] font-mono text-white">
                              <Film className="w-2.5 h-2.5 ba-accent-text" /> VIDEO
                            </span>
                            <div className="flex items-center justify-between gap-2">
                              <span className="text-xs font-medium text-white truncate">
                                {v.title || `旅行视频 ${vIdx + 1}`}
                              </span>
                              <span className="w-7 h-7 rounded-full ba-accent-bg text-zinc-950 flex items-center justify-center shrink-0 shadow-md group-hover:scale-110 transition-transform">
                                <Play className="w-3.5 h-3.5 fill-current ml-0.5" />
                              </span>
                            </div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
              <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)] text-xs">
                <div className="flex gap-1.5 flex-wrap">
                  {(t.tags || []).map((tag) => (
                    <span
                      key={tag}
                      className="px-2 py-0.5 rounded border border-[var(--border)]"
                    >
                      #{tag}
                    </span>
                  ))}
                </div>
                <span className="font-mono text-[var(--muted)] shrink-0">
                  {t.transportation || ""}
                </span>
              </div>
            </div>
          ))}
        </div>
      )}

      {tab === "fitness" && (
        <div className="space-y-4">
          {fitnessByMonth.map(([month, records]) => {
            const totalKm =
              Math.round(records.reduce((s, r) => s + (r.distanceKm || 0), 0) * 10) / 10;
            return (
              <div key={month} className="bento-card rounded-2xl p-5 space-y-3">
                <div className="flex items-center justify-between border-b border-[var(--border)] pb-3">
                  <h3 className="font-mono font-semibold text-base">{month}</h3>
                  <div className="flex items-center gap-2 text-xs font-mono">
                    <span className="px-2.5 py-1 rounded-lg ba-accent-soft ba-accent-text">
                      {records.length} 条记录
                    </span>
                    {totalKm > 0 && (
                      <span className="px-2.5 py-1 rounded-lg border border-[var(--border)]">
                        {totalKm} km
                      </span>
                    )}
                  </div>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  {records.map((r) => (
                    <div
                      key={r.id}
                      className="p-3.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 space-y-1"
                    >
                      <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)]">
                        <span>{r.date}</span>
                        <span>
                          {r.type}
                          {r.distanceKm ? ` · ${r.distanceKm}km` : ""}
                          {r.durationMin ? ` · ${r.durationMin}m` : ""}
                        </span>
                      </div>
                      <div className="text-sm font-medium">{r.title}</div>
                      <p className="text-xs text-[var(--muted)]">{r.description}</p>
                      {r.images && r.images.length > 0 && (
                        <div className="grid grid-cols-3 gap-1.5 pt-1.5">
                          {r.images.slice(0, 3).map((img, i) => (
                            <a key={i} href={img} target="_blank" rel="noopener noreferrer">
                              <img
                                src={ossImageUrl(img, 400)}
                                alt={`${r.title}-${i + 1}`}
                                className="w-full h-16 object-cover rounded-lg border border-[var(--border)]"
                                loading="lazy"
                              />
                            </a>
                          ))}
                        </div>
                      )}
                      {r.videos && r.videos.length > 0 && (
                        <div className="flex flex-wrap gap-1.5 pt-1.5">
                          {r.videos.map((v, vIdx) => (
                            <button
                              key={`${v.url}-${vIdx}`}
                              type="button"
                              onClick={() =>
                                setActiveVideo({
                                  url: v.url,
                                  title: v.title || `${r.title} · 视频 ${vIdx + 1}`,
                                })
                              }
                              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:ba-accent-border text-xs"
                            >
                              <Play className="w-3 h-3 ba-accent-text fill-current" />
                              <span className="truncate max-w-[160px]">
                                {v.title || `视频 ${vIdx + 1}`}
                              </span>
                            </button>
                          ))}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {tab === "workspace" && (
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          {workspace.map((w) => (
            <div key={w.id} className="bento-card rounded-2xl p-5 space-y-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono px-2 py-0.5 rounded ba-accent-soft ba-accent-text">
                  {w.category}
                </span>
                {w.link && (
                  <a
                    href={w.link}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-xs font-mono text-[var(--muted)] hover:ba-accent-text"
                  >
                    链接 ↗
                  </a>
                )}
              </div>
              <h3 className="text-base font-semibold pt-1">{w.name}</h3>
              <p className="text-xs text-[var(--muted)]">{w.specs}</p>
              {w.note && <p className="text-xs text-[var(--muted)]/80 pt-1">{w.note}</p>}
            </div>
          ))}
        </div>
      )}

      {tab === "timeline" && (
        <div className="relative pl-6 space-y-5 before:content-[''] before:absolute before:left-2 before:top-2 before:bottom-2 before:w-px before:bg-[var(--border)]">
          {timeline.map((t) => (
            <div key={t.id} className="relative bento-card rounded-2xl p-5 space-y-1.5">
              <span className="absolute -left-[22px] top-6 w-3 h-3 rounded-full ba-accent-bg ring-4 ring-[var(--bg)]" />
              <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
                <span className="ba-accent-text font-semibold">
                  {t.year}.{String(t.month).padStart(2, "0")}
                  {t.day ? `.${String(t.day).padStart(2, "0")}` : ""}
                </span>
                {t.location && <span>· {t.location}</span>}
              </div>
              <h3 className="text-base font-semibold">{t.title}</h3>
              <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                {t.description}
              </p>
            </div>
          ))}
        </div>
      )}

      <PhotoLightbox
        photos={filteredPhotos}
        activeIndex={activePhotoIndex}
        onNavigate={(next) => setActivePhotoIndex(next)}
        onClose={() => setActivePhotoIndex(-1)}
      />

      {activeVideo &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setActiveVideo(null)}
            className="fixed inset-0 z-[120] bg-black/88 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-4xl rounded-2xl border border-white/15 bg-zinc-950 overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="flex items-center gap-2 min-w-0">
                  <Film className="w-4 h-4 ba-accent-text shrink-0" />
                  <span className="text-sm font-medium text-white truncate">
                    {activeVideo.title || "视频播放"}
                  </span>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <a
                    href={activeVideo.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="px-2.5 py-1 rounded-lg border border-white/15 text-xs text-zinc-300 hover:text-white inline-flex items-center gap-1"
                  >
                    原视频 <ExternalLink className="w-3 h-3" />
                  </a>
                  <button
                    type="button"
                    onClick={() => setActiveVideo(null)}
                    className="p-1.5 rounded-lg border border-white/15 text-zinc-300 hover:text-white"
                    aria-label="关闭视频"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>
              </div>
              <div className="bg-black flex items-center justify-center">
                <video
                  src={activeVideo.url}
                  poster={ossVideoPosterUrl(activeVideo.url, 1280)}
                  controls
                  autoPlay
                  playsInline
                  preload="metadata"
                  className="w-full max-h-[78vh] object-contain"
                />
              </div>
            </div>
          </div>,
          document.body
        )}
    </div>
  );
}
