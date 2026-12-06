"use client";

import Link from "next/link";
import { useState } from "react";
import { ExternalLink, Github } from "lucide-react";
import type { ProjectItem, StackItem } from "@/types/content";

export function CraftClient({
  projects,
  stacks,
}: {
  projects: ProjectItem[];
  stacks: StackItem[];
}) {
  const [filter, setFilter] = useState<"all" | "project" | "demo">("all");

  const list = projects.filter((p) => filter === "all" || p.type === filter);

  const statusLabel = (s: ProjectItem["status"]) => {
    if (s === "in-progress") return "● 进行中";
    if (s === "planned") return "○ 计划中";
    return "✓ 已上线";
  };

  return (
    <div className="space-y-8 fade-up">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono ba-accent-text">CRAFT · 作品与实验</div>
          <h1 className="text-2xl font-bold mt-1">项目、Demo 与技术栈</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            聚合个人项目、交互实验与主力工程技术栈
          </p>
        </div>

        <div className="flex items-center gap-1.5">
          {(
            [
              { id: "all", label: "全部" },
              { id: "project", label: "项目" },
              { id: "demo", label: "交互 Demo" },
            ] as const
          ).map((f) => (
            <button
              key={f.id}
              type="button"
              onClick={() => setFilter(f.id)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border ${
                filter === f.id
                  ? "ba-accent-soft ba-accent-border ba-accent-text"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)]"
              }`}
            >
              {f.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {list.map((p) => (
          <div
            key={p.id}
            className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4"
          >
            <div className="space-y-2.5">
              {p.cover && (
                <img
                  src={p.cover}
                  alt={p.title}
                  className="w-full h-40 object-cover rounded-xl border border-[var(--border)]"
                />
              )}
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-mono text-[var(--muted)] uppercase">
                  {p.type}
                </span>
                <span
                  className={`text-xs font-mono px-2 py-0.5 rounded-md border border-[var(--border)] ${
                    p.status === "in-progress"
                      ? "ba-accent-soft ba-accent-text"
                      : "text-[var(--muted)]"
                  }`}
                >
                  {statusLabel(p.status)}
                </span>
              </div>
              <h2 className="text-base font-semibold">{p.title}</h2>
              <p className="text-xs sm:text-sm text-[var(--muted)] leading-relaxed">
                {p.description}
              </p>
            </div>

            <div className="flex items-center justify-between gap-2 pt-3 border-t border-[var(--border)]">
              <div className="flex flex-wrap gap-1.5">
                {p.tags.map((t) => (
                  <span
                    key={t}
                    className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--bg)] border border-[var(--border)]"
                  >
                    {t}
                  </span>
                ))}
              </div>
              <div className="flex items-center gap-2 shrink-0">
                {p.github && (
                  <a
                    href={p.github}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="GitHub"
                    className="p-1.5 rounded-lg border border-[var(--border)] hover:ba-accent-border"
                  >
                    <Github className="w-3.5 h-3.5" />
                  </a>
                )}
                {p.url &&
                  (p.url.startsWith("/") ? (
                    <Link
                      href={p.url}
                      className="text-xs ba-accent-text hover:underline inline-flex items-center gap-1"
                    >
                      体验 <ExternalLink className="w-3 h-3" />
                    </Link>
                  ) : (
                    <a
                      href={p.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-xs ba-accent-text hover:underline inline-flex items-center gap-1"
                    >
                      访问 <ExternalLink className="w-3 h-3" />
                    </a>
                  ))}
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Stack Matrix */}
      <section className="space-y-3">
        <div>
          <div className="text-xs font-mono text-[var(--muted)]">TOOLBELT · STACK</div>
          <h2 className="text-lg font-semibold mt-0.5">主力技术栈</h2>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
          {stacks.map((s) => {
            const card = (
              <div className="bento-card rounded-xl p-3.5 h-full">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-sm font-semibold">{s.name}</span>
                  <span className="text-[11px] font-mono text-[var(--muted)]">
                    {s.category}
                  </span>
                </div>
                <div className="text-xs text-[var(--muted)] mt-1 line-clamp-2 leading-relaxed">
                  {s.role}
                </div>
              </div>
            );
            return s.url ? (
              <a key={s.id} href={s.url} target="_blank" rel="noopener noreferrer">
                {card}
              </a>
            ) : (
              <div key={s.id}>{card}</div>
            );
          })}
        </div>
      </section>
    </div>
  );
}
