"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { Heart } from "lucide-react";
import type {
  Inspiration,
  Photo,
  ProjectItem,
  StackItem,
  WorkspaceItem,
} from "@/types/content";
import type { GithubContributionSummary } from "@/lib/github";
import { useApp } from "./ThemeProvider";
import { CwButton } from "./CwButton";
import { RadioTelemetry } from "./RadioTelemetry";
import { GithubHeatmap } from "./GithubHeatmap";
import { PhotoArtwork, PhotoLightbox } from "./PhotoLightbox";
import { cleanArticleSummary, formatDateShort } from "@/lib/utils";
import { ossImageUrl } from "@/lib/media";

const LIKE_KEY = "ba8aka_liked_v2";

export interface ArticleSummaryItem {
  id: string;
  title: string;
  summary: string;
  category: string;
  tags: string[];
  views: number;
  likes: number;
  readTime: string;
  externalUrl?: string;
  sourceType?: string;
  createdAt: string;
}

interface OverviewClientProps {
  articles: ArticleSummaryItem[];
  projects: ProjectItem[];
  stacks: StackItem[];
  featuredGear: WorkspaceItem[];
  featuredPhoto: Photo | null;
  inspirations: Inspiration[];
  github: GithubContributionSummary;
  counts: {
    articles: number;
    photos: number;
    travels: number;
    fitnessCount: number;
    fitnessKm: number;
    workspace: number;
  };
}

export function OverviewClient({
  articles,
  projects,
  stacks,
  featuredGear,
  featuredPhoto,
  inspirations,
  github,
  counts,
}: OverviewClientProps) {
  const { site, setSite, toast } = useApp();
  const [liked, setLiked] = useState(false);
  const [liking, setLiking] = useState(false);
  const [burst73, setBurst73] = useState(false);
  const [lightboxOpen, setLightboxOpen] = useState(false);

  useEffect(() => {
    try {
      setLiked(localStorage.getItem(LIKE_KEY) === "1");
    } catch {}
  }, []);

  const handleSend73 = async () => {
    if (liked) {
      toast("已经收到你的 73 信号啦，感谢支持！");
      return;
    }
    if (liking) return;
    setLiking(true);
    try {
      const res = await fetch("/api/site", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "like" }),
      });
      const data = await res.json();
      if (data.success && data.site) {
        setSite(data.site);
        setLiked(true);
        setBurst73(true);
        setTimeout(() => setBurst73(false), 700);
        try {
          localStorage.setItem(LIKE_KEY, "1");
        } catch {}
        toast(`信号已送达！73 DE ${site?.callsign || "BA8AKA"} (+1)`);
      }
    } catch {
      toast("发送信号失败，请稍后重试");
    } finally {
      setLiking(false);
    }
  };

  return (
    <div className="space-y-8 fade-up">
      {/* Hero + Live STATION TELEMETRY */}
      <section className="bento-card rounded-3xl p-4 sm:p-8 relative overflow-hidden">
        <div className="dot-grid absolute inset-0 opacity-45 pointer-events-none" />
        <div className="relative grid grid-cols-1 lg:grid-cols-12 gap-5 sm:gap-6 items-center">
          <div className="lg:col-span-7 space-y-3.5 sm:space-y-4">
            <div className="inline-flex items-center gap-2 px-2.5 sm:px-3 py-1 rounded-full border border-[var(--border)] bg-[var(--bg)] text-[11px] sm:text-xs font-mono">
              <span className="w-2 h-2 rounded-full ba-accent-bg led-pulse shrink-0" />
              <span className="ba-accent-text font-semibold">
                {site?.subtitle || "CQ DE BA8AKA · 个人数字空间"}
              </span>
            </div>

            <h1 className="text-xl sm:text-4xl font-bold tracking-tight leading-snug sm:leading-tight">
              {site?.headline || "写代码、架天线，用镜头与文字记录生活的信号。"}
            </h1>

            <div className="flex items-start gap-3 sm:gap-3.5">
              {site?.author?.avatar && (
                <img
                  src={ossImageUrl(site.author.avatar, 160)}
                  alt={site.author.name || "BA8AKA"}
                  className="w-10 h-10 sm:w-12 sm:h-12 rounded-2xl object-cover border border-[var(--border)] shrink-0 mt-0.5 shadow-sm"
                />
              )}
              <p className="text-[13px] sm:text-sm text-[var(--muted)] leading-relaxed max-w-xl">
                你好 👋，我是{" "}
                <strong className="text-[var(--fg)]">{site?.author?.name || "BA8AKA"}</strong>
                {site?.author?.bio ? (
                  <span className="ml-1.5 text-[11px] sm:text-xs font-mono px-1.5 py-0.5 rounded ba-accent-soft ba-accent-text">
                    {site.author.bio}
                  </span>
                ) : null}{" "}
                （GitHub{" "}
                <a
                  href={`https://github.com/${site?.githubUsername || "AiT0T"}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="font-mono text-[11px] sm:text-xs px-1.5 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)] hover:ba-accent-border"
                >
                  @{site?.githubUsername || "AiT0T"}
                </a>
                ）。{site?.author?.description || ""}
              </p>
            </div>

            <div className="grid grid-cols-2 sm:flex sm:flex-wrap sm:items-center gap-2 sm:gap-2.5 pt-1">
              <button
                type="button"
                onClick={handleSend73}
                disabled={liking}
                className={`relative inline-flex items-center justify-center gap-1.5 sm:gap-2 px-3 sm:px-4 py-2 rounded-xl text-[11px] sm:text-xs font-semibold border transition-all whitespace-nowrap ${
                  liked
                    ? "ba-accent-soft ba-accent-border ba-accent-text"
                    : "bg-[var(--fg)] text-[var(--bg)] border-transparent hover:opacity-90"
                }`}
              >
                {burst73 && (
                  <span
                    aria-hidden="true"
                    className="ring-burst-73 pointer-events-none absolute inset-0 rounded-xl border-2 border-[var(--ba-accent)]"
                  />
                )}
                <Heart className={`w-3.5 h-3.5 shrink-0 ${liked ? "fill-current" : ""}`} />
                <span>{liked ? "已发送 73" : "发送 73 点赞"}</span>
                <span className="font-mono tabular-nums">{site?.likeCount ?? 0}</span>
              </button>

              <CwButton className="w-full sm:w-auto" />

              <Link
                href="/craft"
                className="col-span-2 sm:col-span-1 inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-medium border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border transition-colors whitespace-nowrap"
              >
                浏览作品 & 技术栈 →
              </Link>
            </div>

            {site?.socialLinks && site.socialLinks.length > 0 && (
              <div className="flex flex-wrap items-center gap-3 pt-1 text-[11px] sm:text-xs font-mono text-[var(--muted)]">
                {site.socialLinks.map((link) => (
                  <a
                    key={link.id}
                    href={link.url}
                    target={link.url.startsWith("http") ? "_blank" : undefined}
                    rel={link.url.startsWith("http") ? "noopener noreferrer" : undefined}
                    className="hover:text-[var(--fg)] transition-colors"
                  >
                    {link.name}
                    {link.handle ? ` (${link.handle})` : ""} ↗
                  </a>
                ))}
              </div>
            )}
          </div>

          <div className="lg:col-span-5">
            <RadioTelemetry articleCount={counts.articles} photoCount={counts.photos} />
          </div>
        </div>
      </section>

      {/* Bento Dashboard Matrix */}
      <section className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* GitHub Heatmap */}
        <div className="md:col-span-7">
          <GithubHeatmap username={site?.githubUsername || "AiT0T"} initialData={github} />
        </div>

        {/* Balanced Craft + Gear/Stack Bento Card */}
        <div className="md:col-span-5 bento-card rounded-2xl p-5 flex flex-col justify-between gap-3.5">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-[var(--muted)]">CRAFT & TOOLBELT</div>
              <h2 className="text-base font-semibold mt-0.5">作品与常用工具</h2>
            </div>
            <Link href="/craft" className="text-xs ba-accent-text hover:underline">
              全部 →
            </Link>
          </div>

          <div className="space-y-2">
            {projects.map((p) => (
              <Link
                key={p.id}
                href="/craft"
                className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors flex items-center justify-between gap-2"
              >
                <div className="min-w-0">
                  <div className="text-sm font-medium truncate">{p.title}</div>
                  <div className="text-xs text-[var(--muted)] truncate">
                    {p.tags.slice(0, 3).join(" · ")}
                  </div>
                </div>
                <span
                  className={`shrink-0 text-xs font-mono px-2 py-0.5 rounded-md border border-[var(--border)] ${
                    p.status === "in-progress"
                      ? "ba-accent-text ba-accent-soft"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {p.status === "in-progress" ? "WIP" : "LIVE"}
                </span>
              </Link>
            ))}

            {/* Fill Bento gracefully with radio/desk gear when projects < 3 */}
            {projects.length < 3 &&
              featuredGear.slice(0, 3 - projects.length).map((g) => (
                <Link
                  key={g.id}
                  href="/life?tab=workspace"
                  className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50 hover:ba-accent-border transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="text-sm font-medium truncate">{g.name}</div>
                    <div className="text-xs text-[var(--muted)] truncate">{g.specs}</div>
                  </div>
                  <span className="shrink-0 text-[11px] font-mono px-2 py-0.5 rounded-md border border-[var(--border)] text-[var(--muted)]">
                    EDC
                  </span>
                </Link>
              ))}
          </div>

          {stacks.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-2 border-t border-[var(--border)]">
              {stacks.map((s) => (
                <Link
                  key={s.id}
                  href="/craft"
                  className="text-[11px] font-mono px-2 py-0.5 rounded-md bg-[var(--bg)] border border-[var(--border)] text-[var(--muted)] hover:ba-accent-text transition-colors"
                >
                  {s.name}
                </Link>
              ))}
            </div>
          )}
        </div>

        {/* Featured EXIF/Tone Photo */}
        {featuredPhoto && (
          <div
            onClick={() => setLightboxOpen(true)}
            data-cursor="zoom"
            className="md:col-span-5 bento-card rounded-2xl overflow-hidden cursor-pointer group flex flex-col"
          >
            <div className="h-44 relative overflow-hidden">
              <PhotoArtwork
                photo={featuredPhoto}
                width={960}
                className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
              />
              <div className="absolute bottom-2.5 left-3 right-3 flex items-center justify-between gap-2">
                <span className="px-2.5 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-white text-xs font-medium truncate">
                  {featuredPhoto.title}
                </span>
                {featuredPhoto.tone && (
                  <span className="px-2 py-1 rounded-lg bg-black/55 backdrop-blur-xs text-white text-xs font-mono shrink-0">
                    {featuredPhoto.tone.type}
                  </span>
                )}
              </div>
            </div>
            <div className="p-4 flex-1 flex flex-col justify-between gap-2.5">
              <div className="text-xs font-mono text-[var(--muted)] truncate">
                {[
                  featuredPhoto.location,
                  featuredPhoto.date,
                  featuredPhoto.exif?.focalLength,
                  featuredPhoto.exif?.aperture,
                ]
                  .filter(Boolean)
                  .join(" · ")}
              </div>
              <div className="flex items-center justify-between text-xs pt-2 border-t border-[var(--border)]">
                <span className="text-[var(--muted)]">生活相册 · 共 {counts.photos} 张影像</span>
                <span className="ba-accent-text group-hover:underline">查看直方图 →</span>
              </div>
            </div>
          </div>
        )}

        {/* Latest Inspirations */}
        <div className="md:col-span-4 bento-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div className="flex items-center justify-between">
            <div>
              <div className="text-xs font-mono text-[var(--muted)]">INSPIRATIONS</div>
              <h2 className="text-base font-semibold mt-0.5">灵感短波</h2>
            </div>
            <Link href="/inspirations" className="text-xs ba-accent-text hover:underline">
              更多 →
            </Link>
          </div>
          <div className="space-y-2.5">
            {inspirations.map((item) => (
              <Link
                key={item.id}
                href="/inspirations"
                className="block p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-medium truncate">{item.title}</span>
                  {item.bilibili?.bvid && (
                    <span className="shrink-0 text-xs font-mono px-1.5 py-0.5 rounded ba-accent-soft ba-accent-text">
                      B站
                    </span>
                  )}
                </div>
                <p className="text-xs text-[var(--muted)] line-clamp-2">{item.content}</p>
              </Link>
            ))}
          </div>
        </div>

        {/* Life Pulse Shortcuts */}
        <div className="md:col-span-3 bento-card rounded-2xl p-5 flex flex-col justify-between gap-3">
          <div>
            <div className="text-xs font-mono text-[var(--muted)]">LIFE LOGS</div>
            <h2 className="text-base font-semibold mt-0.5">生活切片</h2>
          </div>
          <div className="grid grid-cols-2 md:grid-cols-1 gap-2">
            <Link
              href="/life?tab=travel"
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors flex items-center justify-between"
            >
              <span className="text-xs font-medium">✈ 旅行足迹</span>
              <span className="text-xs font-mono text-[var(--muted)]">{counts.travels} 篇</span>
            </Link>
            <Link
              href="/life?tab=fitness"
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors flex items-center justify-between"
            >
              <span className="text-xs font-medium">⚡ 健康记录</span>
              <span className="text-xs font-mono text-[var(--muted)]">
                {counts.fitnessKm > 0 ? `${counts.fitnessKm} km` : `${counts.fitnessCount} 条`}
              </span>
            </Link>
            <Link
              href="/life?tab=workspace"
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors flex items-center justify-between"
            >
              <span className="text-xs font-medium">⌨ 工作空间</span>
              <span className="text-xs font-mono text-[var(--muted)]">{counts.workspace} 件</span>
            </Link>
            <Link
              href="/life?tab=timeline"
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)]/70 hover:ba-accent-border transition-colors flex items-center justify-between"
            >
              <span className="text-xs font-medium">◷ 时间笔记</span>
              <span className="text-xs font-mono text-[var(--muted)]">历程 →</span>
            </Link>
          </div>
        </div>
      </section>

      {/* Latest Writing Stream */}
      <section className="space-y-3">
        <div className="flex items-center justify-between">
          <div>
            <div className="text-xs font-mono text-[var(--muted)]">LATEST WRITING</div>
            <h2 className="text-lg font-semibold mt-0.5">最近文章</h2>
          </div>
          <Link href="/articles" className="text-xs ba-accent-text hover:underline">
            查看全部文章 →
          </Link>
        </div>

        <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
          {articles.map((a) => {
            const extUrl = a.externalUrl?.trim();
            const cleanSummary = cleanArticleSummary(a.summary, undefined, 110);
            const rowClass =
              "p-4 sm:px-5 hover:bg-[var(--bg)]/60 transition-colors flex flex-col sm:flex-row sm:items-center justify-between gap-2 group";
            const rowContent = (
              <>
                <div className="space-y-1.5 min-w-0 flex-1">
                  <div className="flex items-center gap-1.5 flex-wrap">
                    <span className="text-[11px] font-mono px-2 py-0.5 rounded-md border border-[var(--border)] text-[var(--muted)] whitespace-nowrap">
                      {a.category}
                    </span>
                    {extUrl && (
                      <span className="text-[11px] font-mono px-1.5 py-0.5 rounded-md ba-accent-soft ba-accent-text whitespace-nowrap">
                        {a.sourceType === "wechat"
                          ? "微信 ↗"
                          : a.sourceType === "feishu"
                          ? "飞书 ↗"
                          : "外链 ↗"}
                      </span>
                    )}
                    <span className="sm:hidden ml-auto text-[11px] font-mono text-[var(--muted)] whitespace-nowrap">
                      {formatDateShort(a.createdAt)} · {a.views} 阅
                    </span>
                  </div>
                  <h3 className="text-sm font-semibold group-hover:ba-accent-text transition-colors leading-snug">
                    {a.title}
                  </h3>
                  {cleanSummary && (
                    <p className="text-xs text-[var(--muted)] line-clamp-1">{cleanSummary}</p>
                  )}
                </div>
                <div className="hidden sm:flex items-center gap-3 shrink-0 text-xs font-mono text-[var(--muted)]">
                  <span>{formatDateShort(a.createdAt)}</span>
                  <span>· {a.views} 阅</span>
                </div>
              </>
            );

            if (extUrl) {
              return (
                <a
                  key={a.id}
                  href={extUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    fetch(`/api/articles/${a.id}/stats`, {
                      method: "POST",
                      headers: { "Content-Type": "application/json" },
                      body: JSON.stringify({ type: "view" }),
                      keepalive: true,
                    }).catch(() => {});
                  }}
                  className={rowClass}
                >
                  {rowContent}
                </a>
              );
            }

            return (
              <Link key={a.id} href={`/articles/${a.id}`} className={rowClass}>
                {rowContent}
              </Link>
            );
          })}
        </div>
      </section>

      <PhotoLightbox
        photos={featuredPhoto ? [featuredPhoto] : []}
        activeIndex={lightboxOpen ? 0 : -1}
        onClose={() => setLightboxOpen(false)}
      />
    </div>
  );
}
