"use client";

import { useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "./ThemeProvider";

const CURSOR_PREF_KEY = "ba8aka_custom_cursor";

export function toggleCustomCursorPref(): boolean {
  if (typeof window === "undefined") return true;
  let next = true;
  try {
    const cur = localStorage.getItem(CURSOR_PREF_KEY);
    next = cur === "off";
    localStorage.setItem(CURSOR_PREF_KEY, next ? "on" : "off");
  } catch {}
  window.dispatchEvent(new CustomEvent("ba8aka:cursor-pref", { detail: { enabled: next } }));
  return next;
}

export function AmbientMotion() {
  const pathname = usePathname();
  const { theme } = useApp();
  const glowRef = useRef<HTMLDivElement | null>(null);
  const ringRef = useRef<HTMLDivElement | null>(null);
  const dotRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);
  const [cursorEnabled, setCursorEnabled] = useState(true);
  const [isDesktopPointer, setIsDesktopPointer] = useState(false);

  useEffect(() => {
    const mq = window.matchMedia("(pointer: fine)");
    const update = () => setIsDesktopPointer(mq.matches);
    update();
    mq.addEventListener?.("change", update);
    return () => mq.removeEventListener?.("change", update);
  }, []);

  useEffect(() => {
    try {
      setCursorEnabled(localStorage.getItem(CURSOR_PREF_KEY) !== "off");
    } catch {}
    const onPref = (e: Event) => {
      const enabled = (e as CustomEvent<{ enabled: boolean }>).detail?.enabled;
      if (typeof enabled === "boolean") setCursorEnabled(enabled);
    };
    window.addEventListener("ba8aka:cursor-pref", onPref);
    return () => window.removeEventListener("ba8aka:cursor-pref", onPref);
  }, []);

  // 1. Damped cursor ambient glow + Bento spotlight + BA8AKA Precision Reticle Cursor
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const isAdmin = pathname.startsWith("/admin");

    if (!finePointer || reduced) {
      document.documentElement.classList.remove("ba-custom-cursor");
      return;
    }

    const useReticle = cursorEnabled && !isAdmin;
    const glow = glowRef.current;
    const ring = ringRef.current;
    const dot = dotRef.current;

    let targetX = -600;
    let targetY = -600;
    let glowX = -600;
    let glowY = -600;
    let ringX = -600;
    let ringY = -600;
    let active = false;
    let mode: "default" | "pointer" | "zoom" | "native" = "default";
    let rafId = 0;

    const applyMode = (next: typeof mode) => {
      if (next === mode) return;
      mode = next;
      if (!ring || !dot) return;
      if (next === "native" || !useReticle) {
        ring.style.opacity = "0";
        dot.style.opacity = "0";
      } else {
        ring.setAttribute("data-mode", next);
        dot.setAttribute("data-mode", next);
        ring.style.opacity = "1";
        dot.style.opacity = "1";
      }
    };

    const detectMode = (target: HTMLElement | null): typeof mode => {
      if (!target) return "default";
      if (
        target.closest(
          'input, textarea, select, [contenteditable="true"], iframe'
        )
      ) {
        return "native";
      }
      if (target.closest(".cursor-zoom-in, [data-cursor='zoom']")) {
        return "zoom";
      }
      if (
        target.closest(
          "a, button, [role='button'], .cursor-pointer, label"
        )
      ) {
        return "pointer";
      }
      return "default";
    };

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;

      if (!active) {
        active = true;
        glowX = targetX;
        glowY = targetY;
        ringX = targetX;
        ringY = targetY;
        if (glow) glow.style.opacity = theme === "dark" ? "0.09" : "0.055";
        if (useReticle) {
          document.documentElement.classList.add("ba-custom-cursor");
          if (ring) ring.style.opacity = "1";
          if (dot) dot.style.opacity = "1";
        }
      }

      // Zero-latency inner dot tracking
      if (useReticle && dot) {
        dot.style.transform = `translate3d(${targetX}px, ${targetY}px, 0)`;
      }

      const target = e.target as HTMLElement | null;
      applyMode(detectMode(target));

      // Update local spotlight coordinates on hovered .bento-card
      const card = target?.closest?.(".bento-card") as HTMLElement | null;
      if (card) {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mx", `${Math.round(e.clientX - rect.left)}px`);
        card.style.setProperty("--my", `${Math.round(e.clientY - rect.top)}px`);
      }
    };

    const onDown = () => {
      if (!useReticle || !ring || !dot) return;
      ring.setAttribute("data-pressed", "1");
      dot.setAttribute("data-pressed", "1");
    };

    const onUp = () => {
      if (!ring || !dot) return;
      ring.removeAttribute("data-pressed");
      dot.removeAttribute("data-pressed");
    };

    const onLeave = () => {
      active = false;
      if (glow) glow.style.opacity = "0";
      if (ring) ring.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
    };

    const animate = () => {
      if (active) {
        if (glow) {
          glowX += (targetX - glowX) * 0.12;
          glowY += (targetY - glowY) * 0.12;
          glow.style.transform = `translate3d(${glowX - 230}px, ${glowY - 230}px, 0)`;
        }
        if (useReticle && ring) {
          ringX += (targetX - ringX) * 0.22;
          ringY += (targetY - ringY) * 0.22;
          const rot = mode === "pointer" ? 45 : 0;
          ring.style.transform = `translate3d(${ringX}px, ${ringY}px, 0) rotate(${rot}deg)`;
        }
      }
      rafId = requestAnimationFrame(animate);
    };

    if (!useReticle) {
      document.documentElement.classList.remove("ba-custom-cursor");
      if (ring) ring.style.opacity = "0";
      if (dot) dot.style.opacity = "0";
    }

    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("pointerdown", onDown, { passive: true });
    window.addEventListener("pointerup", onUp, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      document.documentElement.classList.remove("ba-custom-cursor");
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("pointerdown", onDown);
      window.removeEventListener("pointerup", onUp);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [theme, cursorEnabled, pathname, isDesktopPointer]);

  // 2. Top 2px reading/scroll progress line
  useEffect(() => {
    const bar = progressRef.current;
    if (!bar) return;

    const updateProgress = () => {
      const doc = document.documentElement;
      const maxScroll = doc.scrollHeight - window.innerHeight;
      if (maxScroll <= 80) {
        bar.style.opacity = "0";
        bar.style.transform = "scaleX(0)";
        return;
      }
      const ratio = Math.min(1, Math.max(0, window.scrollY / maxScroll));
      bar.style.opacity = ratio > 0.01 ? "0.85" : "0";
      bar.style.transform = `scaleX(${ratio})`;
    };

    updateProgress();
    window.addEventListener("scroll", updateProgress, { passive: true });
    window.addEventListener("resize", updateProgress, { passive: true });
    return () => {
      window.removeEventListener("scroll", updateProgress);
      window.removeEventListener("resize", updateProgress);
    };
  }, [pathname]);

  // 3. Gentle one-shot scroll reveal for below-the-fold Bento cards
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    const cards = Array.from(document.querySelectorAll<HTMLElement>("main .bento-card"));
    if (!cards.length) return;

    const io = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (entry.isIntersecting) {
            const el = entry.target as HTMLElement;
            el.classList.remove("reveal-pending");
            el.classList.add("reveal-visible");
            io.unobserve(el);
          }
        }
      },
      { threshold: 0.06, rootMargin: "0px 0px -24px 0px" }
    );

    cards.forEach((card, idx) => {
      const rect = card.getBoundingClientRect();
      if (rect.top > window.innerHeight * 0.92) {
        card.classList.add("reveal-pending");
        card.style.transitionDelay = `${Math.min(idx % 4, 3) * 55}ms`;
        io.observe(card);
      }
    });

    return () => io.disconnect();
  }, [pathname]);

  return (
    <>
      {/* Subtle 2px top scroll progress accent line */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none origin-left ba-accent-bg transition-opacity duration-200"
        style={{ opacity: 0, transform: "scaleX(0)" }}
      />

      {/* Desktop-only GPU cursor & glow layers (omitted on touch phones for 60-120fps scrolling) */}
      {isDesktopPointer && (
        <>
          {/* Ultra-subtle damped cursor ambient glow */}
          <div
            ref={glowRef}
            aria-hidden="true"
            className="fixed top-0 left-0 w-[460px] h-[460px] rounded-full pointer-events-none z-0 transition-opacity duration-500 will-change-transform"
            style={{
              opacity: 0,
              background:
                "radial-gradient(circle, var(--ba-accent) 0%, transparent 68%)",
              filter: "blur(36px)",
            }}
          />

          {/* BA8AKA Precision Reticle Outer Ring (damped follow + 4 crosshair ticks) */}
          <div
            ref={ringRef}
            aria-hidden="true"
            data-mode="default"
            className="ba-cursor-ring fixed top-0 left-0 z-[150] pointer-events-none will-change-transform"
            style={{ opacity: 0 }}
          >
            <span className="ba-tick ba-tick-n" />
            <span className="ba-tick ba-tick-s" />
            <span className="ba-tick ba-tick-w" />
            <span className="ba-tick ba-tick-e" />
          </div>

          {/* Zero-latency Center Precision Dot */}
          <div
            ref={dotRef}
            aria-hidden="true"
            data-mode="default"
            className="ba-cursor-dot fixed top-0 left-0 z-[151] pointer-events-none will-change-transform"
            style={{ opacity: 0 }}
          />
        </>
      )}
    </>
  );
}
