"use client";

import { useEffect, useRef } from "react";
import { usePathname } from "next/navigation";
import { useApp } from "./ThemeProvider";

export function AmbientMotion() {
  const pathname = usePathname();
  const { theme } = useApp();
  const glowRef = useRef<HTMLDivElement | null>(null);
  const progressRef = useRef<HTMLDivElement | null>(null);

  // 1. Subtle damped mouse-following ambient aura + Bento card spotlight (desktop fine pointer only)
  useEffect(() => {
    const finePointer = window.matchMedia("(pointer: fine)").matches;
    const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (!finePointer || reduced) return;

    const glow = glowRef.current;
    let targetX = -600;
    let targetY = -600;
    let curX = -600;
    let curY = -600;
    let active = false;
    let rafId = 0;

    const onMove = (e: PointerEvent) => {
      targetX = e.clientX;
      targetY = e.clientY;
      if (!active) {
        active = true;
        curX = targetX;
        curY = targetY;
        if (glow) glow.style.opacity = theme === "dark" ? "0.09" : "0.055";
      }

      // Update local spotlight coordinates on hovered .bento-card
      const el = (e.target as HTMLElement | null)?.closest?.(".bento-card") as HTMLElement | null;
      if (el) {
        const rect = el.getBoundingClientRect();
        el.style.setProperty("--mx", `${Math.round(e.clientX - rect.left)}px`);
        el.style.setProperty("--my", `${Math.round(e.clientY - rect.top)}px`);
      }
    };

    const onLeave = () => {
      active = false;
      if (glow) glow.style.opacity = "0";
    };

    const animate = () => {
      if (active && glow) {
        curX += (targetX - curX) * 0.12;
        curY += (targetY - curY) * 0.12;
        glow.style.transform = `translate3d(${curX - 230}px, ${curY - 230}px, 0)`;
      }
      rafId = requestAnimationFrame(animate);
    };

    window.addEventListener("pointermove", onMove, { passive: true });
    document.addEventListener("pointerleave", onLeave);
    rafId = requestAnimationFrame(animate);

    return () => {
      window.removeEventListener("pointermove", onMove);
      document.removeEventListener("pointerleave", onLeave);
      cancelAnimationFrame(rafId);
    };
  }, [theme]);

  // 2. Top 1.5px reading/scroll progress line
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
      {/* Subtle 1.5px top scroll progress accent line */}
      <div
        ref={progressRef}
        aria-hidden="true"
        className="fixed top-0 left-0 right-0 h-[2px] z-[60] pointer-events-none origin-left ba-accent-bg transition-opacity duration-200"
        style={{ opacity: 0, transform: "scaleX(0)" }}
      />

      {/* Ultra-subtle damped cursor ambient glow ("有那么一点点即可") */}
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
    </>
  );
}
