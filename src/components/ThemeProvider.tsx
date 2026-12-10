"use client";

import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import type { RadioAccent, SiteConfig } from "@/types/content";

interface AppContextValue {
  theme: "dark" | "light";
  toggleTheme: () => void;
  accent: RadioAccent;
  setAccent: (accent: RadioAccent) => void;
  site: SiteConfig | null;
  setSite: React.Dispatch<React.SetStateAction<SiteConfig | null>>;
  refreshSite: () => Promise<void>;
  isAdmin: boolean;
  refreshAuth: () => Promise<void>;
  cmdOpen: boolean;
  setCmdOpen: (open: boolean) => void;
  qrOpen: boolean;
  setQrOpen: (open: boolean) => void;
  toast: (message: string) => void;
}

const AppContext = createContext<AppContextValue | null>(null);

const VISIT_KEY = "ba8aka_visited_v2";

export function ThemeProvider({
  initialSite,
  children,
}: {
  initialSite: SiteConfig;
  children: React.ReactNode;
}) {
  const [theme, setTheme] = useState<"dark" | "light">("dark");
  const [accent, setAccentState] = useState<RadioAccent>("amber");
  const [site, setSite] = useState<SiteConfig | null>(initialSite);
  const [isAdmin, setIsAdmin] = useState(false);
  const [cmdOpen, setCmdOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  const toast = useCallback((message: string) => {
    setToastMsg(message);
  }, []);

  useEffect(() => {
    if (!toastMsg) return;
    const t = setTimeout(() => setToastMsg(null), 2600);
    return () => clearTimeout(t);
  }, [toastMsg]);

  const syncThemeColor = useCallback((t: "dark" | "light") => {
    const color = t === "dark" ? "#0a0a0c" : "#fafafa";
    let meta = document.querySelector<HTMLMetaElement>('meta[name="theme-color"]');
    if (!meta) {
      meta = document.createElement("meta");
      meta.name = "theme-color";
      document.head.appendChild(meta);
    }
    meta.content = color;
  }, []);

  // Restore theme & accent from localStorage
  useEffect(() => {
    try {
      const savedTheme = localStorage.getItem("ba8aka_theme");
      const nextTheme =
        savedTheme === "light" || savedTheme === "dark" ? savedTheme : "dark";
      setTheme(nextTheme);
      document.documentElement.classList.toggle("dark", nextTheme === "dark");
      syncThemeColor(nextTheme);

      const savedAccent = localStorage.getItem("ba8aka_accent") as RadioAccent | null;
      const nextAccent: RadioAccent =
        savedAccent === "amber" || savedAccent === "phosphor" || savedAccent === "cobalt"
          ? savedAccent
          : "amber";
      setAccentState(nextAccent);
      document.documentElement.setAttribute("data-accent", nextAccent);
    } catch {
      document.documentElement.classList.add("dark");
      document.documentElement.setAttribute("data-accent", "amber");
      syncThemeColor("dark");
    }
  }, [syncThemeColor]);

  const toggleTheme = useCallback(() => {
    setTheme((prev) => {
      const next = prev === "dark" ? "light" : "dark";
      document.documentElement.classList.toggle("dark", next === "dark");
      syncThemeColor(next);
      try {
        localStorage.setItem("ba8aka_theme", next);
      } catch {}
      window.dispatchEvent(new Event("ba8aka:theme"));
      return next;
    });
  }, [syncThemeColor]);

  const setAccent = useCallback((next: RadioAccent) => {
    setAccentState(next);
    document.documentElement.setAttribute("data-accent", next);
    try {
      localStorage.setItem("ba8aka_accent", next);
    } catch {}
    window.dispatchEvent(new Event("ba8aka:theme"));
  }, []);

  const refreshSite = useCallback(async () => {
    try {
      const res = await fetch("/api/site", { cache: "no-store" });
      const data = await res.json();
      if (data.success && data.site) {
        setSite(data.site);
      }
    } catch {}
  }, []);

  const refreshAuth = useCallback(async () => {
    try {
      const res = await fetch("/api/auth", { cache: "no-store" });
      const data = await res.json();
      setIsAdmin(Boolean(data.isAuthenticated));
    } catch {
      setIsAdmin(false);
    }
  }, []);

  // Check admin auth & record daily visit telemetry
  useEffect(() => {
    refreshAuth();

    const timer = setTimeout(async () => {
      try {
        const today = new Date().toDateString();
        const last = localStorage.getItem(VISIT_KEY);
        if (last !== today) {
          const res = await fetch("/api/site", {
            method: "PATCH",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({ type: "visit" }),
          });
          const data = await res.json();
          if (data.success && data.site) {
            setSite(data.site);
            localStorage.setItem(VISIT_KEY, today);
          }
        }
      } catch {}
    }, 900);

    return () => clearTimeout(timer);
  }, [refreshAuth]);

  // Global ⌘K / Ctrl+K shortcut
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setCmdOpen((prev) => !prev);
      } else if (e.key === "Escape") {
        setCmdOpen(false);
        setQrOpen(false);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, []);

  return (
    <AppContext.Provider
      value={{
        theme,
        toggleTheme,
        accent,
        setAccent,
        site,
        setSite,
        refreshSite,
        isAdmin,
        refreshAuth,
        cmdOpen,
        setCmdOpen,
        qrOpen,
        setQrOpen,
        toast,
      }}
    >
      {children}
      {toastMsg && (
        <div
          role="status"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-[100] px-4 py-2 rounded-full border border-[var(--border)] bg-[var(--surface)] text-[var(--fg)] shadow-xl text-xs font-medium fade-up"
        >
          {toastMsg}
        </div>
      )}
    </AppContext.Provider>
  );
}

export function useApp() {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error("useApp must be used within ThemeProvider");
  return ctx;
}
