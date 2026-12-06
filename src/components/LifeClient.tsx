"use client";

import { useEffect, useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { useRouter, useSearchParams } from "next/navigation";
import { ChevronLeft, ChevronRight, ExternalLink, Film, Play, X } from "lucide-react";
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
  { id: "album", label: "生活相册" },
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
  const [albumMediaTab, setAlbumMediaTab] = useState<"image" | "video">("image");
  const [activePhotoIndex, setActivePhotoIndex] = useState(-1);
  const [activeTravel, setActiveTravel] = useState<TravelRecord | null>(null);
  const [activeVideo, setActiveVideo] = useState<{ url: string; title?: string } | null>(null);
  const [imageGallery, setImageGallery] = useState<{
    title: string;
    subtitle?: string;
    images: string[];
    index: number;
  } | null>(null);

  useEffect(() => {
    if (!imageGallery && !activeVideo && !activeTravel) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        if (imageGallery) {
          setImageGallery(null);
        } else if (activeVideo) {
          setActiveVideo(null);
        } else if (activeTravel) {
          setActiveTravel(null);
        }
      } else if (imageGallery && imageGallery.images.length > 1) {
        if (e.key === "ArrowLeft") {
          setImageGallery((prev) =>
            prev
              ? { ...prev, index: (prev.index - 1 + prev.images.length) % prev.images.length }
              : null
          );
        } else if (e.key === "ArrowRight") {
          setImageGallery((prev) =>
            prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
          );
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [imageGallery, activeVideo, activeTravel]);

  useEffect(() => {
    setTab(validTab);
  }, [validTab]);

  const handleTabChange = (next: LifeTab) => {
    setTab(next);
    router.replace(`/life?tab=${next}`, { scroll: false });
  };

  // Split album into photos & videos
  const albumPhotos = useMemo(
    () => photos.filter((p) => p.mediaType !== "video"),
    [photos]
  );

  const albumVideos = useMemo(
    () => photos.filter((p) => p.mediaType === "video"),
    [photos]
  );

  // Preload previous & next travel/fitness lightbox images so flipping is instant
  useEffect(() => {
    if (!imageGallery || imageGallery.images.length <= 1) return;
    const len = imageGallery.images.length;
    const prevUrl = ossImageUrl(imageGallery.images[(imageGallery.index - 1 + len) % len], 1800);
    const nextUrl = ossImageUrl(imageGallery.images[(imageGallery.index + 1) % len], 1800);
    const img1 = new Image();
    img1.src = prevUrl;
    const img2 = new Image();
    img2.src = nextUrl;
  }, [imageGallery]);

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
          这里记录生活里的照片和视频片段，以及旅行足迹、运动打卡、装备清单与时间笔记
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
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="inline-flex items-center p-1 rounded-xl border border-[var(--border)] bg-[var(--surface)]">
              <button
                type="button"
                onClick={() => {
                  setAlbumMediaTab("image");
                  setActivePhotoIndex(-1);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  albumMediaTab === "image"
                    ? "bg-[var(--fg)] text-[var(--bg)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                照片
              </button>
              <button
                type="button"
                onClick={() => {
                  setAlbumMediaTab("video");
                  setActivePhotoIndex(-1);
                }}
                className={`px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors ${
                  albumMediaTab === "video"
                    ? "bg-[var(--fg)] text-[var(--bg)] shadow-xs"
                    : "text-[var(--muted)] hover:text-[var(--fg)]"
                }`}
              >
                视频
              </button>
            </div>

            <div className="text-xs text-[var(--muted)] font-mono">
              共 {albumPhotos.length} 张照片，{albumVideos.length} 个视频
            </div>
          </div>

          {albumMediaTab === "image" ? (
            albumPhotos.length > 0 ? (
              <div className="columns-2 sm:columns-3 lg:columns-4 gap-3.5">
                {albumPhotos.map((p, idx) => (
                  <button
                    key={p.id}
                    type="button"
                    onClick={() => setActivePhotoIndex(idx)}
                    data-cursor="zoom"
                    className="mb-3.5 break-inside-avoid w-full block rounded-xl overflow-hidden border border-[var(--border)]/60 bg-[var(--surface)] relative group text-left shadow-xs hover:shadow-md transition-shadow"
                  >
                    {p.src ? (
                      <img
                        src={ossImageUrl(p.src, 800)}
                        alt={p.title}
                        loading="lazy"
                        className="w-full h-auto block transition-transform duration-500 ease-out group-hover:scale-[1.03]"
                      />
                    ) : (
                      <PhotoArtwork photo={p} width={800} className="w-full h-48 object-cover" />
                    )}
                    <div className="pointer-events-none absolute inset-x-0 bottom-0 p-2.5 bg-gradient-to-t from-black/75 via-black/30 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-200">
                      <div className="text-xs font-medium text-white truncate">{p.title}</div>
                      {p.location && (
                        <div className="text-[11px] text-zinc-300 truncate">{p.location}</div>
                      )}
                    </div>
                  </button>
                ))}
              </div>
            ) : (
              <div className="p-12 text-center text-xs text-[var(--muted)] border border-[var(--border)] rounded-2xl">
                暂无照片
              </div>
            )
          ) : albumVideos.length > 0 ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
              {albumVideos.map((v) => {
                const poster = ossVideoPosterUrl(v.src, 800);
                return (
                  <button
                    key={v.id}
                    type="button"
                    onClick={() => setActiveVideo({ url: v.src, title: v.title })}
                    data-cursor="zoom"
                    className="relative h-52 rounded-xl overflow-hidden border border-[var(--border)] bg-zinc-950 group text-left block"
                  >
                    {poster && (
                      <img
                        src={poster}
                        alt={v.title}
                        loading="lazy"
                        className="w-full h-full object-cover opacity-85 group-hover:scale-[1.03] transition-transform duration-500"
                        onError={(e) => {
                          (e.currentTarget as HTMLImageElement).style.display = "none";
                        }}
                      />
                    )}
                    <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent flex flex-col justify-between p-3.5">
                      <span className="self-start inline-flex items-center gap-1 px-2 py-0.5 rounded bg-black/60 text-[11px] font-mono text-white">
                        <Film className="w-3 h-3 ba-accent-text" /> VIDEO
                      </span>
                      <div className="flex items-end justify-between gap-2">
                        <div className="min-w-0">
                          <div className="text-sm font-medium text-white truncate">{v.title}</div>
                          <div className="text-xs text-zinc-300 font-mono truncate">
                            {v.location ? `${v.location} · ` : ""}
                            {v.date}
                          </div>
                        </div>
                        <span className="w-9 h-9 rounded-full ba-accent-bg text-zinc-950 flex items-center justify-center shrink-0 shadow-md group-hover:scale-110 transition-transform">
                          <Play className="w-4 h-4 fill-current ml-0.5" />
                        </span>
                      </div>
                    </div>
                  </button>
                );
              })}
            </div>
          ) : (
            <div className="p-12 text-center text-xs text-[var(--muted)] border border-[var(--border)] rounded-2xl">
              暂无视频片段
            </div>
          )}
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
                <button
                  type="button"
                  onClick={() => setActiveTravel(t)}
                  className="text-left block w-full group space-y-1.5"
                >
                  <h3 className="text-base font-semibold group-hover:ba-accent-text transition-colors">
                    {t.title}
                  </h3>
                  <div className="text-xs text-[var(--muted)]">
                    📍 {t.destination}
                    {t.weather ? ` · ${t.weather}` : ""}
                    {t.companions ? ` · 同行: ${t.companions}` : ""}
                    {typeof t.cost === "number" && t.cost > 0 ? ` · ¥${t.cost}` : ""}
                  </div>
                  <p className="text-xs text-[var(--muted)] leading-relaxed pt-0.5 line-clamp-3">
                    {t.description}
                  </p>
                </button>
                {t.images && t.images.length > 0 && (
                  <div
                    className={`grid gap-2 mt-2 ${
                      t.images.length > 1 ? "grid-cols-3" : "grid-cols-1"
                    }`}
                  >
                    {t.images.slice(0, 6).map((img, idx) => {
                      const extraCount = idx === 5 && t.images.length > 6 ? t.images.length - 6 : 0;
                      return (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            extraCount > 0
                              ? setActiveTravel(t)
                              : setImageGallery({
                                  title: t.title,
                                  subtitle: `${t.destination} · ${t.date}`,
                                  images: t.images,
                                  index: idx,
                                })
                          }
                          data-cursor="zoom"
                          className="relative w-full overflow-hidden rounded-lg border border-[var(--border)] group/img block"
                        >
                          <img
                            src={ossImageUrl(img, t.images.length > 1 ? 480 : 960)}
                            alt={`${t.title}-${idx + 1}`}
                            className={`w-full object-cover transition-transform duration-300 group-hover/img:scale-105 ${
                              t.images.length > 1 ? "h-20" : "h-40"
                            }`}
                            loading="lazy"
                          />
                          {extraCount > 0 && (
                            <span className="absolute inset-0 bg-black/55 backdrop-blur-[1px] text-white font-mono text-xs font-semibold flex items-center justify-center">
                              +{extraCount}
                            </span>
                          )}
                        </button>
                      );
                    })}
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
                <button
                  type="button"
                  onClick={() => setActiveTravel(t)}
                  className="font-mono ba-accent-text hover:underline shrink-0"
                >
                  {t.transportation ? `${t.transportation} · ` : ""}详情 →
                </button>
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
                          {r.images.slice(0, 6).map((img, i) => (
                            <button
                              key={i}
                              type="button"
                              onClick={() =>
                                setImageGallery({
                                  title: r.title,
                                  subtitle: `${r.date} · ${r.type}`,
                                  images: r.images,
                                  index: i,
                                })
                              }
                              data-cursor="zoom"
                              className="w-full overflow-hidden rounded-lg border border-[var(--border)] block group/fimg"
                            >
                              <img
                                src={ossImageUrl(img, 400)}
                                alt={`${r.title}-${i + 1}`}
                                className="w-full h-16 object-cover group-hover/fimg:scale-105 transition-transform duration-300"
                                loading="lazy"
                              />
                            </button>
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
        photos={albumPhotos}
        activeIndex={activePhotoIndex}
        onNavigate={(next) => setActivePhotoIndex(next)}
        onClose={() => setActivePhotoIndex(-1)}
      />

      {activeTravel &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setActiveTravel(null)}
            className="fixed inset-0 z-[115] bg-black/80 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-3xl max-h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-hidden shadow-2xl flex flex-col"
            >
              <div className="px-5 py-4 border-b border-[var(--border)] flex items-start justify-between gap-3">
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)] flex-wrap">
                    <span>{activeTravel.date}</span>
                    <span>·</span>
                    <span>📍 {activeTravel.destination}</span>
                    {activeTravel.weather && <span>· {activeTravel.weather}</span>}
                    {activeTravel.transportation && <span>· {activeTravel.transportation}</span>}
                    <span className="ba-accent-text">
                      {"★".repeat(Math.max(1, Math.min(5, activeTravel.rating || 5)))}
                    </span>
                  </div>
                  <h3 className="text-lg font-bold">{activeTravel.title}</h3>
                  {(activeTravel.companions ||
                    (typeof activeTravel.cost === "number" && activeTravel.cost > 0)) && (
                    <div className="text-xs text-[var(--muted)]">
                      {activeTravel.companions ? `同行：${activeTravel.companions}` : ""}
                      {activeTravel.companions &&
                      typeof activeTravel.cost === "number" &&
                      activeTravel.cost > 0
                        ? " · "
                        : ""}
                      {typeof activeTravel.cost === "number" && activeTravel.cost > 0
                        ? `花费：¥${activeTravel.cost}`
                        : ""}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setActiveTravel(null)}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)] shrink-0"
                  aria-label="关闭旅行详情"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="p-5 overflow-y-auto space-y-5">
                <p className="text-sm text-[var(--fg)]/90 leading-relaxed whitespace-pre-line">
                  {activeTravel.description}
                </p>

                {activeTravel.images && activeTravel.images.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-[var(--muted)]">
                      旅途照片 ({activeTravel.images.length}) · 点击查看大图
                    </div>
                    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
                      {activeTravel.images.map((img, idx) => (
                        <button
                          key={idx}
                          type="button"
                          onClick={() =>
                            setImageGallery({
                              title: activeTravel.title,
                              subtitle: `${activeTravel.destination} · ${activeTravel.date}`,
                              images: activeTravel.images,
                              index: idx,
                            })
                          }
                          data-cursor="zoom"
                          className="overflow-hidden rounded-xl border border-[var(--border)] bg-[var(--bg)] group/mimg block"
                        >
                          <img
                            src={ossImageUrl(img, 720)}
                            alt={`${activeTravel.title}-${idx + 1}`}
                            className="w-full h-36 object-cover group-hover/mimg:scale-105 transition-transform duration-300"
                            loading="lazy"
                          />
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                {activeTravel.videos && activeTravel.videos.length > 0 && (
                  <div className="space-y-2">
                    <div className="text-xs font-mono text-[var(--muted)]">
                      旅途视频 ({activeTravel.videos.length})
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                      {activeTravel.videos.map((v, vIdx) => {
                        const poster = v.thumbnail || ossVideoPosterUrl(v.url, 640);
                        return (
                          <button
                            key={`${v.url}-${vIdx}`}
                            type="button"
                            onClick={() =>
                              setActiveVideo({
                                url: v.url,
                                title: v.title || `${activeTravel.title} · 视频 ${vIdx + 1}`,
                              })
                            }
                            data-cursor="zoom"
                            className="w-full relative h-36 rounded-xl overflow-hidden border border-[var(--border)] bg-zinc-950 group text-left block"
                          >
                            {poster && (
                              <img
                                src={poster}
                                alt={v.title || activeTravel.title}
                                className="w-full h-full object-cover opacity-80 group-hover:scale-[1.03] transition-transform duration-500"
                                loading="lazy"
                                onError={(e) => {
                                  (e.currentTarget as HTMLImageElement).style.display = "none";
                                }}
                              />
                            )}
                            <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/25 to-transparent flex flex-col justify-between p-3">
                              <span className="self-start inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-black/60 text-[10px] font-mono text-white">
                                <Film className="w-2.5 h-2.5 ba-accent-text" /> VIDEO
                              </span>
                              <div className="flex items-center justify-between gap-2">
                                <span className="text-xs font-medium text-white truncate">
                                  {v.title || `旅行视频 ${vIdx + 1}`}
                                </span>
                                <span className="w-8 h-8 rounded-full ba-accent-bg text-zinc-950 flex items-center justify-center shrink-0 shadow-md">
                                  <Play className="w-4 h-4 fill-current ml-0.5" />
                                </span>
                              </div>
                            </div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                {activeTravel.tags && activeTravel.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
                    {activeTravel.tags.map((tag) => (
                      <span
                        key={tag}
                        className="text-xs font-mono px-2 py-0.5 rounded border border-[var(--border)] text-[var(--muted)]"
                      >
                        #{tag}
                      </span>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </div>,
          document.body
        )}

      {imageGallery &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setImageGallery(null)}
            className="fixed inset-0 z-[130] bg-black/90 backdrop-blur-md flex items-center justify-center p-4"
          >
            <div
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-5xl rounded-2xl border border-white/15 bg-zinc-950 overflow-hidden shadow-2xl"
            >
              <div className="px-4 py-3 border-b border-white/10 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <div className="text-sm font-medium text-white truncate">
                    {imageGallery.title}
                    {imageGallery.images.length > 1 && (
                      <span className="ml-2 text-xs font-mono text-zinc-400">
                        ({imageGallery.index + 1} / {imageGallery.images.length})
                      </span>
                    )}
                  </div>
                  {imageGallery.subtitle && (
                    <div className="text-xs font-mono text-zinc-400 truncate">
                      {imageGallery.subtitle}
                    </div>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => setImageGallery(null)}
                  className="p-1.5 rounded-lg border border-white/15 text-zinc-300 hover:text-white shrink-0"
                  aria-label="关闭大图"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="relative bg-black h-[62vh] sm:h-[72vh] w-full flex items-center justify-center overflow-hidden select-none">
                <img
                  key={imageGallery.images[imageGallery.index]}
                  src={ossImageUrl(imageGallery.images[imageGallery.index], 1800)}
                  alt={`${imageGallery.title}-${imageGallery.index + 1}`}
                  className="max-h-full max-w-full w-auto h-auto object-contain px-14 sm:px-16 py-3"
                />
                {imageGallery.images.length > 1 && (
                  <>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImageGallery((prev) =>
                          prev
                            ? {
                                ...prev,
                                index:
                                  (prev.index - 1 + prev.images.length) % prev.images.length,
                              }
                            : null
                        );
                      }}
                      className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white hover:bg-black/90 active:bg-white/20 flex items-center justify-center cursor-pointer"
                      aria-label="上一张"
                    >
                      <ChevronLeft className="w-5 h-5" />
                    </button>
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setImageGallery((prev) =>
                          prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
                        );
                      }}
                      className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-20 w-11 h-11 rounded-full bg-black/70 border border-white/20 text-white hover:bg-black/90 active:bg-white/20 flex items-center justify-center cursor-pointer"
                      aria-label="下一张"
                    >
                      <ChevronRight className="w-5 h-5" />
                    </button>
                  </>
                )}
              </div>
              {imageGallery.images.length > 1 && (
                <div className="px-4 py-2.5 border-t border-white/10 bg-zinc-950 flex items-center justify-between gap-3 text-xs font-mono text-zinc-300 select-none">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageGallery((prev) =>
                        prev
                          ? {
                              ...prev,
                              index: (prev.index - 1 + prev.images.length) % prev.images.length,
                            }
                          : null
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 inline-flex items-center gap-1"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" /> 上一张
                  </button>
                  <span className="text-zinc-400">
                    {imageGallery.index + 1} / {imageGallery.images.length} · 支持键盘 ← / →
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setImageGallery((prev) =>
                        prev ? { ...prev, index: (prev.index + 1) % prev.images.length } : null
                      );
                    }}
                    className="px-3 py-1.5 rounded-lg border border-white/15 hover:bg-white/10 inline-flex items-center gap-1"
                  >
                    下一张 <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>,
          document.body
        )}

      {activeVideo &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setActiveVideo(null)}
            className="fixed inset-0 z-[130] bg-black/88 backdrop-blur-md flex items-center justify-center p-4"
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
