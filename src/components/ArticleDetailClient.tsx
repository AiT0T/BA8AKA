"use client";

import Link from "next/link";
import { useEffect, useMemo, useState } from "react";
import { ArrowLeft, ExternalLink, Eye, Heart, List } from "lucide-react";
import type { Article } from "@/types/content";
import { extractTocHeadings, MarkdownView } from "./MarkdownView";
import { formatDateShort } from "@/lib/utils";
import { ossImageUrl } from "@/lib/media";
import { useApp } from "./ThemeProvider";

export function ArticleDetailClient({ article }: { article: Article }) {
  const { toast } = useApp();
  const [views, setViews] = useState(article.views || 0);
  const [likes, setLikes] = useState(article.likes || 0);
  const [liked, setLiked] = useState(false);

  const hasLongBody = (article.content || "").trim().length >= 180;
  const headings = useMemo(
    () => (hasLongBody ? extractTocHeadings(article.content || "") : []),
    [hasLongBody, article.content]
  );
  const showToc = headings.length >= 2;

  useEffect(() => {
    const viewKey = `ba8aka_viewed_${article.id}`;
    const likeKey = `ba8aka_liked_${article.id}`;
    try {
      setLiked(localStorage.getItem(likeKey) === "1");
      if (!sessionStorage.getItem(viewKey)) {
        sessionStorage.setItem(viewKey, "1");
        fetch(`/api/articles/${article.id}/stats`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ type: "view" }),
        })
          .then((r) => r.json())
          .then((d) => {
            if (d.success && d.stats) setViews(d.stats.views);
          })
          .catch(() => {});
      }
    } catch {}
  }, [article.id]);

  const handleLike = async () => {
    if (liked) {
      toast("已经为这篇文章点过赞啦");
      return;
    }
    try {
      const res = await fetch(`/api/articles/${article.id}/stats`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ type: "like" }),
      });
      const data = await res.json();
      if (data.success && data.stats) {
        setLikes(data.stats.likes);
        setLiked(true);
        try {
          localStorage.setItem(`ba8aka_liked_${article.id}`, "1");
        } catch {}
        toast("感谢点赞 ♥");
      }
    } catch {
      toast("点赞失败，请稍后重试");
    }
  };

  return (
    <div
      className={`mx-auto fade-up ${
        showToc ? "max-w-5xl lg:grid lg:grid-cols-12 lg:gap-8" : "max-w-3xl"
      }`}
    >
      <article className={`${showToc ? "lg:col-span-9 min-w-0" : ""} space-y-6`}>
        <div className="flex items-center justify-between">
          <Link
            href="/articles"
            className="inline-flex items-center gap-1.5 text-xs font-mono text-[var(--muted)] hover:text-[var(--fg)]"
          >
            <ArrowLeft className="w-3.5 h-3.5" /> 返回文章列表
          </Link>
          <span className="text-xs font-mono px-2.5 py-0.5 rounded-md ba-accent-soft ba-accent-text">
            {article.category}
          </span>
        </div>

        <header className="space-y-3 pb-6 border-b border-[var(--border)]">
          <h1 className="text-2xl sm:text-3xl font-bold tracking-tight leading-snug">
            {article.title}
          </h1>
          <p className="text-sm text-[var(--muted)] leading-relaxed">{article.summary}</p>
          <div className="flex flex-wrap items-center gap-4 text-xs font-mono text-[var(--muted)] pt-1">
            <span>发布于 {formatDateShort(article.createdAt)}</span>
            <span>阅读时长 {article.readTime}</span>
            <span className="inline-flex items-center gap-1">
              <Eye className="w-3.5 h-3.5" /> {views}
            </span>
            <span className="inline-flex items-center gap-1">
              <Heart className="w-3.5 h-3.5" /> {likes}
            </span>
          </div>
        </header>

        {article.cover && (
          <img
            src={ossImageUrl(article.cover, 1400)}
            alt={article.title}
            className="w-full max-h-96 object-cover rounded-2xl border border-[var(--border)]"
          />
        )}

        {article.externalUrl && (
          <div className="p-4 rounded-2xl border ba-accent-border ba-accent-soft flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="space-y-0.5">
              <div className="text-xs font-mono ba-accent-text font-semibold">
                {article.sourceType === "wechat"
                  ? "微信公众号原文"
                  : article.sourceType === "feishu"
                  ? "飞书云文档原文"
                  : "站外原文链接"}
              </div>
              <p className="text-xs text-[var(--muted)]">
                {!hasLongBody
                  ? "本文完整排版与配图托管在原文平台，建议直接跳转阅读。"
                  : "本站保留正文内容，也可直接前往原平台查看完整排版与附件。"}
              </p>
            </div>
            <a
              href={article.externalUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center justify-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 shrink-0"
            >
              <span>阅读原文</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        )}

        {hasLongBody && <MarkdownView content={article.content} />}

        <div className="pt-6 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
          <div className="flex flex-wrap gap-2">
            {article.tags.map((t) => (
              <span
                key={t}
                className="text-xs font-mono px-2.5 py-1 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              >
                #{t}
              </span>
            ))}
          </div>

          <button
            type="button"
            onClick={handleLike}
            className={`inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs font-semibold border transition-all ${
              liked
                ? "ba-accent-soft ba-accent-border ba-accent-text"
                : "border-[var(--border)] bg-[var(--surface)] hover:ba-accent-border"
            }`}
          >
            <Heart className={`w-3.5 h-3.5 ${liked ? "fill-current" : ""}`} />
            <span>{liked ? "已赞" : "喜欢这篇文章"}</span>
            <span className="font-mono tabular-nums">{likes}</span>
          </button>
        </div>
      </article>

      {/* Sticky Desktop Table of Contents */}
      {showToc && (
        <aside className="hidden lg:block lg:col-span-3">
          <div className="sticky top-24 rounded-2xl border border-[var(--border)] bg-[var(--surface)]/80 p-4 space-y-3 max-h-[75vh] overflow-y-auto thin-scrollbar">
            <div className="flex items-center gap-1.5 text-xs font-mono text-[var(--muted)]">
              <List className="w-3.5 h-3.5 ba-accent-text" />
              <span>目录 · TOC</span>
            </div>
            <nav className="space-y-1.5 text-xs">
              {headings.map((h) => (
                <a
                  key={h.id}
                  href={`#${h.id}`}
                  className={`block leading-snug text-[var(--muted)] hover:ba-accent-text transition-colors truncate ${
                    h.level === 3 ? "pl-3 text-[11px]" : "font-medium"
                  }`}
                >
                  {h.text}
                </a>
              ))}
            </nav>
          </div>
        </aside>
      )}
    </div>
  );
}
