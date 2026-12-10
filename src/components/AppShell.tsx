"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { Moon, QrCode, Search, Sun } from "lucide-react";
import { useApp } from "./ThemeProvider";
import { CwButton } from "./CwButton";
import { CommandPalette } from "./CommandPalette";
import { QrModal } from "./QrModal";
import { StationIntro } from "./StationIntro";
import { AmbientMotion } from "./AmbientMotion";
import { calculateUptime } from "@/lib/utils";
import type { RadioAccent } from "@/types/content";

const NAV_ITEMS = [
  { href: "/", label: "总览" },
  { href: "/articles", label: "文章" },
  { href: "/inspirations", label: "灵感" },
  { href: "/craft", label: "作品" },
  { href: "/life", label: "生活" },
  { href: "/bookmarks", label: "导航" },
];

const ACCENT_OPTIONS: { id: RadioAccent; bg: string; label: string }[] = [
  { id: "amber", bg: "bg-amber-500", label: "琥珀信号" },
  { id: "phosphor", bg: "bg-emerald-500", label: "示波器绿" },
  { id: "cobalt", bg: "bg-blue-500", label: "电台钴蓝" },
];

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { theme, toggleTheme, accent, setAccent, site, setCmdOpen, setQrOpen } = useApp();
  const [uptimeText, setUptimeText] = useState("—");

  const isAdminRoute = pathname.startsWith("/admin");

  useEffect(() => {
    if (!site?.createdAt) return;
    const update = () => setUptimeText(calculateUptime(site.createdAt).text);
    update();
    const id = setInterval(update, 60_000);
    return () => clearInterval(id);
  }, [site?.createdAt]);

  if (isAdminRoute) {
    return (
      <>
        {children}
        <CommandPalette />
      </>
    );
  }

  return (
    <div className="min-h-screen flex flex-col relative overflow-x-clip">
      <AmbientMotion />
      {/* Sticky Floating Glass Header */}
      <header className="sticky top-0 z-40 border-b border-[var(--border)] bg-[var(--bg)]/88 backdrop-blur-md">
        <div className="max-w-6xl mx-auto px-3.5 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-2 sm:gap-3">
          <div className="flex items-center gap-2.5 shrink-0">
            <CwButton compact />
            <span className="hidden lg:inline-block text-xs font-mono text-[var(--muted)] px-2 py-0.5 rounded-md border border-[var(--border)]">
              {site?.zoneLabel || "ZONE 8 · CN"}
            </span>
          </div>

          {/* Desktop Nav */}
          <nav className="hidden md:flex items-center gap-1 py-1 px-1 rounded-xl border border-[var(--border)] bg-[var(--surface)]/75">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all flex items-center gap-1.5 ${
                    active
                      ? "bg-[var(--bg)] text-[var(--fg)] shadow-xs border border-[var(--border)]"
                      : "text-[var(--muted)] hover:text-[var(--fg)] border border-transparent"
                  }`}
                >
                  {active && <span className="w-1.5 h-1.5 rounded-full ba-accent-bg" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </nav>

          <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
            {/* Radio Accent Switcher */}
            <div
              className="hidden sm:flex items-center gap-1.5 px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)]"
              title="切换电台强调色"
            >
              {ACCENT_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setAccent(opt.id)}
                  aria-label={opt.label}
                  className={`w-3 h-3 rounded-full ${opt.bg} transition-all ${
                    accent === opt.id
                      ? "ring-2 ring-offset-1 ring-offset-[var(--surface)] ring-[var(--fg)] opacity-100 scale-110"
                      : "opacity-50 hover:opacity-100"
                  }`}
                />
              ))}
            </div>

            {/* Dark/Light Mode */}
            <button
              type="button"
              onClick={toggleTheme}
              title="切换明暗主题"
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              {theme === "dark" ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            {/* ⌘K Trigger */}
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-xs text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              <Search className="w-3.5 h-3.5" />
              <span className="hidden sm:inline font-mono">⌘K</span>
            </button>

            {/* QR Trigger */}
            <button
              type="button"
              onClick={() => setQrOpen(true)}
              title="联系与赞赏二维码"
              className="p-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)] transition-colors"
            >
              <QrCode className="w-4 h-4" />
            </button>
          </div>
        </div>

        {/* Mobile Full-Width 6-Tab Nav Strip (all 6 channels visible at once, zero clipping) */}
        <nav className="md:hidden border-t border-[var(--border)]/60 px-2.5 py-1.5 bg-[var(--bg)]/60">
          <div className="grid grid-cols-6 gap-1">
            {NAV_ITEMS.map((item) => {
              const active =
                item.href === "/"
                  ? pathname === "/"
                  : pathname.startsWith(item.href);
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  className={`py-1.5 rounded-lg text-[11px] font-medium whitespace-nowrap text-center transition-all flex items-center justify-center gap-1 ${
                    active
                      ? "ba-accent-soft ba-accent-text border ba-accent-border font-semibold"
                      : "text-[var(--muted)] border border-transparent"
                  }`}
                >
                  {active && <span className="w-1 h-1 rounded-full ba-accent-bg shrink-0" />}
                  <span>{item.label}</span>
                </Link>
              );
            })}
          </div>
        </nav>
      </header>

      <main className="relative z-10 flex-1 min-w-0 max-w-6xl w-full mx-auto px-4 sm:px-6 py-6 sm:py-8">
        {children}
      </main>

      <footer className="relative z-10 border-t border-[var(--border)] mt-12">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 py-6 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[var(--muted)]">
          <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
            <span className="font-mono font-semibold text-[var(--fg)]">
              DE {site?.callsign || "BA8AKA"} · 73
            </span>
            <span>
              已稳定运行 <strong className="font-mono text-[var(--fg)]">{uptimeText}</strong>
            </span>
            {site?.icp && (
              <span>
                备案：
                <a
                  href="https://beian.miit.gov.cn/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="underline decoration-dotted hover:text-[var(--fg)]"
                >
                  {site.icp}
                </a>
              </span>
            )}
          </div>

          <div className="flex items-center gap-4 font-mono">
            <a href="/api/rss?type=articles" target="_blank" className="hover:text-[var(--fg)]">
              RSS
            </a>
            <button
              type="button"
              onClick={() => setCmdOpen(true)}
              className="hover:text-[var(--fg)]"
            >
              ⌘K
            </button>
          </div>
        </div>
      </footer>

      <CommandPalette />
      <QrModal />
      <StationIntro />
    </div>
  );
}
