"use client";

import { useEffect, useState } from "react";
import type { GithubContributionSummary } from "@/lib/github";

export function GithubHeatmap({
  username,
  initialData,
}: {
  username: string;
  initialData: GithubContributionSummary;
}) {
  const [data, setData] = useState<GithubContributionSummary>(initialData);
  const [hovered, setHovered] = useState<{ date: string; count: number } | null>(null);

  useEffect(() => {
    setData(initialData);
  }, [initialData]);

  const opacities = [0.08, 0.28, 0.5, 0.75, 1];

  return (
    <div className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="min-w-0">
          <div className="text-xs font-mono text-[var(--muted)]">GITHUB ACTIVITY</div>
          <h2 className="text-base font-semibold mt-0.5 truncate">@{username} 编码脉冲</h2>
        </div>
        <span className="text-xs font-mono px-2.5 py-1 rounded-full ba-accent-soft ba-accent-text whitespace-nowrap shrink-0">
          {hovered
            ? `${hovered.date} · ${hovered.count} 次`
            : `近 30 周 · ${data.total} 次提交`}
        </span>
      </div>

      <div className="overflow-x-auto pb-1.5 thin-scrollbar">
        <div className="grid grid-flow-col grid-rows-7 gap-1 w-max">
          {data.days.map((day) => (
            <div
              key={day.date}
              onMouseEnter={() => setHovered({ date: day.date, count: day.count })}
              onMouseLeave={() => setHovered(null)}
              title={`${day.date}: ${day.count} contributions`}
              className="w-3 h-3 rounded-[3px] transition-transform hover:scale-125 cursor-pointer"
              style={{
                backgroundColor: day.level === 0 ? "var(--border)" : "var(--ba-accent)",
                opacity: day.level === 0 ? 0.55 : opacities[day.level],
              }}
            />
          ))}
        </div>
      </div>

      <div className="flex items-center justify-between text-xs text-[var(--muted)]">
        <a
          href={`https://github.com/${username}`}
          target="_blank"
          rel="noopener noreferrer"
          className="hover:text-[var(--fg)] transition-colors"
        >
          github.com/{username} ↗
        </a>
        <span className="font-mono inline-flex items-center gap-1.5">
          <span>{data.source === "live" ? "LIVE" : "CACHE"}</span>
          <span>·</span>
          <span>Less</span>
          <span className="inline-flex items-center gap-1">
            {[0, 1, 2, 3, 4].map((lvl) => (
              <span
                key={lvl}
                className="w-2.5 h-2.5 rounded-[2px] inline-block"
                style={{
                  backgroundColor: lvl === 0 ? "var(--border)" : "var(--ba-accent)",
                  opacity: lvl === 0 ? 0.55 : opacities[lvl],
                }}
              />
            ))}
          </span>
          <span>More</span>
        </span>
      </div>
    </div>
  );
}
