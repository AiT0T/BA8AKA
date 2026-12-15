"use client";

import { useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import { Search } from "lucide-react";
import { useApp } from "./ThemeProvider";
import { triggerCallsignCW } from "./CwButton";
import { replayStationIntro } from "./StationIntro";
import { toggleCustomCursorPref } from "./AmbientMotion";

interface CmdItem {
  label: string;
  hint: string;
  action: () => void;
}

export function CommandPalette() {
  const router = useRouter();
  const { cmdOpen, setCmdOpen, toggleTheme, accent, setAccent, site, isAdmin, toast } = useApp();
  const [query, setQuery] = useState("");

  const commands: CmdItem[] = useMemo(
    () => [
      { label: "总览 · Signal Bento 首页", hint: "/", action: () => router.push("/") },
      { label: "最近文章 · Writing", hint: "/articles", action: () => router.push("/articles") },
      { label: "灵感短波 · Feed & B站", hint: "/inspirations", action: () => router.push("/inspirations") },
      { label: "作品与实验 · Projects / Demo / Stack", hint: "/craft", action: () => router.push("/craft") },
      { label: "生活相册 · 照片与视频", hint: "生活", action: () => router.push("/life?tab=album") },
      { label: "旅行记录 · Travel", hint: "生活", action: () => router.push("/life?tab=travel") },
      { label: "健康记录 · Fitness", hint: "生活", action: () => router.push("/life?tab=fitness") },
      { label: "工作空间 · EDC 与桌面装备", hint: "生活", action: () => router.push("/life?tab=workspace") },
      { label: "时间笔记 · Timeline", hint: "生活", action: () => router.push("/life?tab=timeline") },
      { label: "资料与手册 · 无线电题库 / 仪器手册", hint: "/resources", action: () => router.push("/resources") },
      { label: "书签导航与友链 · Bookmarks", hint: "/bookmarks", action: () => router.push("/bookmarks") },
      {
        label: `发射 ${site?.callsign || "BA8AKA"} 莫尔斯电码呼号 (CW)`,
        hint: "彩蛋",
        action: () => triggerCallsignCW(site?.callsign || "BA8AKA", toast),
      },
      {
        label: "重播 BA8AKA 无线电信号入场动效（含 CW 音效）",
        hint: "入场",
        action: () => replayStationIntro(true),
      },
      {
        label: "切换亮色 / 暗色模式",
        hint: "主题",
        action: () => toggleTheme(),
      },
      {
        label: "切换电台强调色（琥珀 / 示波器绿 / 钴蓝）",
        hint: "配色",
        action: () =>
          setAccent(accent === "amber" ? "phosphor" : accent === "phosphor" ? "cobalt" : "amber"),
      },
      {
        label: "切换精致无线电指针 / 系统默认指针",
        hint: "指针",
        action: () => {
          const on = toggleCustomCursorPref();
          toast(on ? "已开启 BA8AKA 无线电精致指针" : "已切换为系统默认指针");
        },
      },
      ...(isAdmin
        ? [
            {
              label: "进入后台管理控制台（含待办 & 备份）",
              hint: "/admin",
              action: () => router.push("/admin"),
            },
          ]
        : []),
    ],
    [router, site?.callsign, toast, toggleTheme, accent, setAccent, isAdmin]
  );

  if (!cmdOpen) return null;

  const filtered = commands.filter(
    (c) =>
      c.label.toLowerCase().includes(query.toLowerCase()) ||
      c.hint.toLowerCase().includes(query.toLowerCase())
  );

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center pt-[12vh] px-4">
      <div
        onClick={() => setCmdOpen(false)}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-lg rounded-2xl bg-[var(--bg)] border border-[var(--border)] shadow-2xl overflow-hidden fade-up">
        <div className="flex items-center gap-2.5 px-4 py-3 border-b border-[var(--border)]">
          <Search className="w-4 h-4 text-[var(--muted)]" />
          <input
            autoFocus
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="跳转频道、子栏目、播放呼号 CW 或切换主题..."
            className="w-full bg-transparent text-sm outline-none text-[var(--fg)] placeholder:text-[var(--muted)]"
          />
          <span className="text-xs font-mono text-[var(--muted)] px-1.5 py-0.5 rounded border border-[var(--border)]">
            ESC
          </span>
        </div>
        <div className="max-h-80 overflow-y-auto p-2 space-y-1">
          {filtered.length > 0 ? (
            filtered.map((cmd, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  setCmdOpen(false);
                  setQuery("");
                  cmd.action();
                }}
                className="w-full px-3 py-2.5 rounded-xl hover:bg-[var(--surface)] text-left flex items-center justify-between text-xs transition-colors"
              >
                <span className="font-medium">{cmd.label}</span>
                <span className="font-mono px-2 py-0.5 rounded border border-[var(--border)] text-[var(--muted)]">
                  {cmd.hint}
                </span>
              </button>
            ))
          ) : (
            <div className="p-5 text-center text-xs text-[var(--muted)]">没有匹配的命令</div>
          )}
        </div>
      </div>
    </div>
  );
}
