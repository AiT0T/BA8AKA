"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Rss, Search } from "lucide-react";
import type { Article } from "@/types/content";
import { cleanArticleSummary, formatDateShort } from "@/lib/utils";

export function ArticlesClient({ articles }: { articles: Article[] }) {
  const [category, setCategory] = useState("全部");
  const [query, setQuery] = useState("");

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const a of articles) {
      if (a.category) map.set(a.category, (map.get(a.category) || 0) + 1);
    }
    return map;
  }, [articles]);

  const categories = useMemo(
    () => ["全部", ...Array.from(categoryCounts.keys())],
    [categoryCounts]
  );

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return articles.filter((a) => {
      const matchCat = category === "全部" || a.category === category;
      const matchQ =
        !q ||
        a.title.toLowerCase().includes(q) ||
        a.summary.toLowerCase().includes(q) ||
        a.tags.some((t) => t.toLowerCase().includes(q));
      return matchCat && matchQ;
    });
  }, [articles, category, query]);

  return (
    <div className="space-y-6 fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono ba-accent-text">WRITING · 文章</div>
          <h1 className="text-2xl font-bold mt-1">文章与笔记</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            共 {articles.length} 篇公开文章 · 支持 Markdown / GFM 与{" "}
            <a href="/api/rss?type=articles" target="_blank" className="ba-accent-text hover:underline inline-flex items-center gap-1">
              <Rss className="w-3 h-3" /> RSS 订阅
            </a>
          </p>
        </div>

        <div className="relative sm:w-64">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索标题、摘要或标签..."
            className="w-full pl-9 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs outline-none focus:ba-accent-border"
          />
        </div>
      </div>

      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar max-w-full pb-0.5">
        {categories.map((c) => (
          <button
            key={c}
            type="button"
            onClick={() => setCategory(c)}
            className={`px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap ${
              category === c
                ? "ba-accent-soft ba-accent-border ba-accent-text"
                : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
            }`}
          >
            {c}{" "}
            <span className="font-mono opacity-65">
              ({c === "全部" ? articles.length : categoryCounts.get(c) || 0})
            </span>
          </button>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-3.5">
        {filtered.length > 0 ? (
          filtered.map((a) => {
            const extUrl = a.externalUrl?.trim();
            const cleanSummary = cleanArticleSummary(a.summary, a.content, 150);
            const cardClass = "bento-card rounded-2xl p-5 space-y-2.5 block group";
            const cardBody = (
              <>
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs font-mono text-[var(--muted)]">
                  <div className="flex items-center gap-1.5">
                    <span className="px-2 py-0.5 rounded-md ba-accent-soft ba-accent-text">
                      {a.category}
                    </span>
                    {extUrl && (
                      <span className="px-2 py-0.5 rounded-md border border-[var(--border)] text-[var(--muted)]">
                        {a.sourceType === "wechat"
                          ? "微信 ↗"
                          : a.sourceType === "feishu"
                          ? "飞书 ↗"
                          : "外链 ↗"}
                      </span>
                    )}
                  </div>
                  <span>
                    {formatDateShort(a.createdAt)} · {a.readTime} · {a.views} 阅 · ♥ {a.likes}
                  </span>
                </div>
                <h2 className="text-base sm:text-lg font-semibold group-hover:ba-accent-text transition-colors">
                  {a.title}
                </h2>
                {cleanSummary && (
                  <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed line-clamp-2">
                    {cleanSummary}
                  </p>
                )}
                {a.tags.length > 0 && (
                  <div className="flex flex-wrap gap-1.5 pt-1">
                    {a.tags.map((t) => (
                      <span
                        key={t}
                        className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)] text-[var(--muted)]"
                      >
                        #{t}
                      </span>
                    ))}
                  </div>
                )}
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
                  className={cardClass}
                >
                  {cardBody}
                </a>
              );
            }

            return (
              <Link key={a.id} href={`/articles/${a.id}`} className={cardClass}>
                {cardBody}
              </Link>
            );
          })
        ) : (
          <div className="p-10 text-center text-xs text-[var(--muted)] border border-[var(--border)] rounded-2xl">
            没有匹配的文章
          </div>
        )}
      </div>
    </div>
  );
}
