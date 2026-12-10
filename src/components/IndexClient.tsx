"use client";

import { useMemo, useState } from "react";
import { createPortal } from "react-dom";
import { Plus, Rss, X } from "lucide-react";
import type { BookmarkItem, FriendItem } from "@/types/content";
import { useApp } from "./ThemeProvider";
import { ossImageUrl } from "@/lib/media";

export function IndexClient({
  bookmarks,
  friends,
}: {
  bookmarks: BookmarkItem[];
  friends: FriendItem[];
}) {
  const { toast } = useApp();
  const [cat, setCat] = useState("全部");
  const [applyOpen, setApplyOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [failedAvatars, setFailedAvatars] = useState<Record<string, boolean>>({});
  const [form, setForm] = useState({ name: "", role: "", url: "", description: "", tag: "BLOG" });

  const categories = useMemo(() => {
    const set = new Set(bookmarks.map((b) => b.category).filter(Boolean));
    return ["全部", ...Array.from(set)];
  }, [bookmarks]);

  const filtered = useMemo(
    () => bookmarks.filter((b) => cat === "全部" || b.category === cat),
    [bookmarks, cat]
  );

  const handleSubmitFriend = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    try {
      const res = await fetch("/api/friends/submit", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        toast(data.message || "提交成功，等待审核");
        setApplyOpen(false);
        setForm({ name: "", role: "", url: "", description: "", tag: "BLOG" });
      } else {
        toast(data.error || "提交失败");
      }
    } catch {
      toast("网络异常，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-10 fade-up">
      {/* Bookmarks */}
      <section className="space-y-4">
        <div className="space-y-3">
          <div>
            <div className="text-xs font-mono ba-accent-text whitespace-nowrap">INDEX · 导航与友链</div>
            <h1 className="text-2xl font-bold mt-1">书签导航站</h1>
            <p className="text-xs text-[var(--muted)] mt-1">
              常逛站点与工具收藏 ·{" "}
              <a
                href="/api/rss?type=bookmarks"
                target="_blank"
                className="ba-accent-text hover:underline inline-flex items-center gap-1"
              >
                <Rss className="w-3 h-3" /> 书签 RSS
              </a>
            </p>
          </div>
          <div className="flex items-center gap-2 overflow-x-auto no-scrollbar pb-0.5 max-w-full">
            {categories.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setCat(c)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap shrink-0 ${
                  cat === c
                    ? "ba-accent-soft ba-accent-border ba-accent-text"
                    : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {filtered.map((b) => (
            <a
              key={b.id}
              href={b.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bento-card rounded-2xl p-4 flex flex-col justify-between gap-2"
            >
              <div className="flex items-center justify-between gap-2">
                <span className="text-sm font-semibold">{b.title}</span>
                <span className="text-xs font-mono text-[var(--muted)]">↗</span>
              </div>
              <p className="text-xs text-[var(--muted)]">{b.description}</p>
              <span className="text-xs font-mono ba-accent-text pt-1">{b.category}</span>
            </a>
          ))}
        </div>
      </section>

      {/* Friends */}
      <section className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-lg font-semibold">友台与朋友 · Friends</h2>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              欢迎同频的开发者、摄影师与业余无线电友台交换链接
            </p>
          </div>
          <button
            type="button"
            onClick={() => setApplyOpen(true)}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ba-accent-soft ba-accent-text border ba-accent-border hover:opacity-90 shrink-0 whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> 申请友链
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
          {friends.map((f) => (
            <a
              key={f.id}
              href={f.url}
              target="_blank"
              rel="noopener noreferrer"
              className="bento-card rounded-2xl p-4 flex items-start justify-between gap-3"
            >
              <div className="flex items-start gap-3 min-w-0">
                {f.avatar && !failedAvatars[f.id] ? (
                  <img
                    src={ossImageUrl(f.avatar, 128)}
                    alt={f.name}
                    onError={() => setFailedAvatars((prev) => ({ ...prev, [f.id]: true }))}
                    className="w-10 h-10 rounded-xl object-cover border border-[var(--border)] shrink-0 mt-0.5"
                    loading="lazy"
                  />
                ) : (
                  <div className="w-10 h-10 rounded-xl ba-accent-soft ba-accent-text border ba-accent-border font-mono font-bold text-xs flex items-center justify-center shrink-0 mt-0.5">
                    {f.name.slice(0, 2).toUpperCase()}
                  </div>
                )}
                <div className="space-y-1 min-w-0">
                  <div className="flex items-center gap-2 flex-wrap">
                    <span className="text-sm font-semibold">{f.name}</span>
                    <span className="text-xs text-[var(--muted)]">· {f.role}</span>
                  </div>
                  <p className="text-xs text-[var(--muted)] line-clamp-2">{f.description}</p>
                </div>
              </div>
              {f.tag && (
                <span className="shrink-0 text-xs font-mono px-2 py-0.5 rounded ba-accent-soft ba-accent-text">
                  {f.tag}
                </span>
              )}
            </a>
          ))}
        </div>
      </section>

      {/* Friend Application Modal */}
      {applyOpen &&
        typeof document !== "undefined" &&
        createPortal(
          <div className="fixed inset-0 z-[120] flex items-center justify-center p-4">
            <div
              onClick={() => setApplyOpen(false)}
              className="absolute inset-0 bg-black/55 backdrop-blur-xs"
            />
            <form
              onSubmit={handleSubmitFriend}
              className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--bg)] border border-[var(--border)] p-6 shadow-2xl space-y-4 fade-up"
            >
              <div className="flex items-center justify-between">
                <h3 className="font-semibold text-base">申请交换友链</h3>
                <button
                  type="button"
                  onClick={() => setApplyOpen(false)}
                  className="p-1 rounded-lg border border-[var(--border)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <div className="space-y-3 text-xs">
                <input
                  required
                  placeholder="站点名称 / 呼号 *"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] outline-none focus:ba-accent-border"
                />
                <input
                  required
                  type="url"
                  placeholder="站点链接 https://... *"
                  value={form.url}
                  onChange={(e) => setForm({ ...form, url: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] outline-none focus:ba-accent-border"
                />
                <input
                  placeholder="头衔 / 简介角色（如 全栈开发 / 8区友台）"
                  value={form.role}
                  onChange={(e) => setForm({ ...form, role: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] outline-none focus:ba-accent-border"
                />
                <textarea
                  rows={3}
                  placeholder="一句话介绍你的站点..."
                  value={form.description}
                  onChange={(e) => setForm({ ...form, description: e.target.value })}
                  className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] outline-none focus:ba-accent-border"
                />
              </div>
              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 disabled:opacity-50"
              >
                {submitting ? "提交中..." : "提交审核"}
              </button>
            </form>
          </div>,
          document.body
        )}
    </div>
  );
}
