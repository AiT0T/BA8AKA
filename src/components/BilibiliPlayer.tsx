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

export function BilibiliPlayer({ bvid, page = 1, title, cover }: BilibiliPlayerProps) {
  const id = useId();
  const [playing, setPlaying] = useState(false);
  const containerRef = useRef<HTMLDivElement | null>(null);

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
        bvid
      )}&page=${page}&autoplay=1&danmaku=0&high_quality=1`,
    [bvid, page]
  );

  return (
    <div ref={containerRef} className="space-y-2">
      <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-[var(--border)] bg-[var(--bg)]">
        {playing ? (
          <iframe
            key={src}
            src={src}
            title={title || bvid}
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
            {cover && (
              <img
                src={cover}
                alt={title || bvid}
                className="absolute inset-0 w-full h-full object-cover opacity-40 group-hover:opacity-50 transition-opacity"
              />
            )}
            <div className="relative z-10 w-14 h-14 rounded-2xl ba-accent-soft border ba-accent-border ba-accent-text flex items-center justify-center group-hover:scale-105 transition-transform">
              <Play className="w-6 h-6 fill-current ml-0.5" />
            </div>
            <div className="relative z-10 space-y-0.5">
              <div className="text-xs font-mono text-[var(--muted)]">BILIBILI · {bvid}</div>
              {title && <div className="text-sm font-medium">{title}</div>}
            </div>
          </button>
        )}
      </div>

      <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] px-1">
        <span>BV: {bvid}</span>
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
