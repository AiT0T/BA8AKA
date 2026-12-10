"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { Play, Square } from "lucide-react";

const BILI_BUS_EVENT = "ba8aka:bili-nowplaying";

interface BilibiliPlayerProps {
  bvid: string;
  page?: number;
  title?: string;
  cover?: string;
}

function normalizeBvid(input: string): string {
  const match = input.trim().match(/BV[0-9A-Za-z]+/i);
  return match ? match[0] : input.trim();
}

function formatDuration(seconds?: number): string | null {
  if (!seconds || seconds <= 0) return null;
  const h = Math.floor(seconds / 3600);
  const m = Math.floor((seconds % 3600) / 60);
  const s = Math.floor(seconds % 60);
  const pad = (n: number) => String(n).padStart(2, "0");
  return h > 0 ? `${h}:${pad(m)}:${pad(s)}` : `${pad(m)}:${pad(s)}`;
}

export function BilibiliPlayer({ bvid, page = 1, title, cover }: BilibiliPlayerProps) {
  const id = useId();
  const cleanBvid = useMemo(() => normalizeBvid(bvid), [bvid]);
  const [playing, setPlaying] = useState(false);
  const [fetchedMeta, setFetchedMeta] = useState<{
    cover?: string;
    title?: string;
    duration?: number;
  }>({});
  const [coverFailed, setCoverFailed] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

  const displayCover = !coverFailed ? cover || fetchedMeta.cover : undefined;
  const displayTitle = title || fetchedMeta.title;
  const durationLabel = formatDuration(fetchedMeta.duration);

  // Fetch cover & metadata automatically when cover prop is missing
  useEffect(() => {
    setCoverFailed(false);
    if (cover || !cleanBvid) return;
    let cancelled = false;

    fetch(`/api/bilibili/info?bvid=${encodeURIComponent(cleanBvid)}`)
      .then((r) => (r.ok ? r.json() : null))
      .then((data: { cover?: string; title?: string; duration?: number } | null) => {
        if (cancelled || !data) return;
        setFetchedMeta({
          cover: data.cover,
          title: data.title,
          duration: data.duration,
        });
      })
      .catch(() => {});

    return () => {
      cancelled = true;
    };
  }, [cleanBvid, cover]);

  // Stop playback when scrolled out of viewport
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (!entry.isIntersecting) setPlaying(false);
      },
      { threshold: 0.2 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  // Mutual exclusion across multiple Bilibili players on the page
  useEffect(() => {
    const handler = (e: Event) => {
      if ((e as CustomEvent<string>).detail !== id) {
        setPlaying(false);
      }
    };
    window.addEventListener(BILI_BUS_EVENT, handler);
    return () => window.removeEventListener(BILI_BUS_EVENT, handler);
  }, [id]);

  const src = useMemo(
    () =>
      `https://player.bilibili.com/player.html?bvid=${encodeURIComponent(
        cleanBvid
      )}&page=${page}&autoplay=1&danmaku=0&high_quality=1`,
    [cleanBvid, page]
  );

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
        {playing ? (
          <iframe
            key={src}
            src={src}
            title={displayTitle || cleanBvid}
            allow="autoplay; fullscreen; picture-in-picture"
            sandbox="allow-same-origin allow-scripts allow-popups allow-forms allow-presentation"
            referrerPolicy="no-referrer"
            className="absolute inset-0 w-full h-full border-0"
          />
        ) : (
          <button
            type="button"
            onClick={() => {
              window.dispatchEvent(new CustomEvent(BILI_BUS_EVENT, { detail: id }));
              setPlaying(true);
            }}
            className="absolute inset-0 w-full h-full flex flex-col items-center justify-center gap-3 p-4 text-center group cursor-pointer"
          >
            {displayCover && (
              <>
                <img
                  src={displayCover}
                  alt={displayTitle || cleanBvid}
                  referrerPolicy="no-referrer"
                  onError={() => setCoverFailed(true)}
                  className="absolute inset-0 w-full h-full object-cover opacity-80 group-hover:opacity-90 group-hover:scale-[1.02] transition-all duration-300"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-black/75 via-black/30 to-black/20" />
              </>
            )}

            <div className="relative z-10 w-14 h-14 rounded-2xl ba-accent-soft border ba-accent-border ba-accent-text backdrop-blur-md flex items-center justify-center group-hover:scale-105 transition-transform shadow-lg">
              <Play className="w-6 h-6 fill-current ml-0.5" />
            </div>

            <div className="relative z-10 space-y-0.5 max-w-[90%]">
              <div
                className={`text-xs font-mono ${
                  displayCover ? "text-white/80" : "text-[var(--muted)]"
                }`}
              >
                BILIBILI · {cleanBvid}
              </div>
              {displayTitle && (
                <div
                  className={`text-sm font-medium line-clamp-2 ${
                    displayCover ? "text-white drop-shadow-sm" : ""
                  }`}
                >
                  {displayTitle}
                </div>
              )}
            </div>

            {durationLabel && (
              <span className="absolute bottom-3 right-3 z-10 px-2 py-0.5 rounded-md bg-black/65 backdrop-blur-sm text-[11px] font-mono text-white/90 border border-white/15">
                {durationLabel}
              </span>
            )}
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] px-1">
        <span>BV: {cleanBvid}</span>
        {playing ? (
          <button
            type="button"
            onClick={() => setPlaying(false)}
            className="inline-flex items-center gap-1 ba-accent-text hover:underline"
          >
            <Square className="w-3 h-3 fill-current" /> 停止播放
          </button>
        ) : (
          <span>点击懒加载 · 离开视口自动停止</span>
        )}
      </div>
    </div>
  );
}
