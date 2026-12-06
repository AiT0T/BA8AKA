"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { usePathname } from "next/navigation";
import { Volume2, VolumeX } from "lucide-react";
import { useApp } from "./ThemeProvider";
import { encodeMorse, stopCallsignCW, triggerCallsignCW } from "./CwButton";

const INTRO_SEEN_KEY = "ba8aka_intro_seen_v2";
const INTRO_DURATION_MS = 5200;

const HUD_LINES = [
  "CARRIER LOCK",
  "FREQ 438.450",
  "MODE UHF / AM",
  "ZONE 8 · CN",
  "SIGNAL S9+10",
];

const TERMINAL_LINES = [
  "> tuning ba8aka.com · zone 8 chengdu...",
  "> carrier locked · syncing signal & craft...",
  "> ready · 73 de ba8aka",
];

export function replayStationIntro(withAudio = true) {
  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent("ba8aka:replay-intro", { detail: { withAudio } })
    );
  }
}

export function StationIntro() {
  const pathname = usePathname();
  const { site, accent } = useApp();
  const [visible, setVisible] = useState(false);
  const [leaving, setLeaving] = useState(false);
  const [hudText, setHudText] = useState<string[]>([]);
  const [termText, setTermText] = useState<string[]>([]);
  const [soundEnabled, setSoundEnabled] = useState(true);
  const [runKey, setRunKey] = useState(0);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const timersRef = useRef<number[]>([]);
  const soundEnabledRef = useRef(true);

  const callsign = (site?.callsign || "BA8AKA").toUpperCase();
  const subtitleCn = "欢迎来到子谦的数字电台";
  const morse = encodeMorse(callsign);

  const clearTimers = useCallback(() => {
    for (const id of timersRef.current) {
      window.clearTimeout(id);
    }
    timersRef.current = [];
  }, []);

  const dismiss = useCallback(() => {
    if (leaving) return;
    clearTimers();
    stopCallsignCW();
    setLeaving(true);
    try {
      sessionStorage.setItem(INTRO_SEEN_KEY, "1");
    } catch {}
    const t = window.setTimeout(() => {
      setVisible(false);
      setLeaving(false);
    }, 630);
    timersRef.current.push(t);
  }, [leaving, clearTimers]);

  const startIntro = useCallback(
    (withAudio = true) => {
      clearTimers();
      stopCallsignCW();
      setLeaving(false);
      setHudText([]);
      setTermText([]);
      soundEnabledRef.current = withAudio;
      setSoundEnabled(withAudio);
      setRunKey((k) => k + 1);
      setVisible(true);

      if (withAudio) {
        const audioTimer = window.setTimeout(() => {
          if (soundEnabledRef.current) {
            triggerCallsignCW(callsign);
          }
        }, 1150);
        timersRef.current.push(audioTimer);
      }

      // Staggered peripheral HUD typing (relaxed pacing: 260ms -> 2.0s)
      HUD_LINES.forEach((line, idx) => {
        const baseDelay = 260 + idx * 240;
        for (let c = 1; c <= line.length; c++) {
          const tid = window.setTimeout(() => {
            setHudText((prev) => {
              const next = [...prev];
              next[idx] = line.slice(0, c);
              return next;
            });
          }, baseDelay + c * 28);
          timersRef.current.push(tid);
        }
      });

      // Terminal boot lines typing (2.6s -> 4.6s with breathing pause before exit)
      let termOffset = 2650;
      TERMINAL_LINES.forEach((line, idx) => {
        for (let c = 1; c <= line.length; c++) {
          const tid = window.setTimeout(() => {
            setTermText((prev) => {
              const next = [...prev];
              next[idx] = line.slice(0, c);
              return next;
            });
          }, termOffset + c * 19);
          timersRef.current.push(tid);
        }
        termOffset += line.length * 19 + 160;
      });

      // Auto-dismiss smoothly into homepage
      const autoExit = window.setTimeout(() => {
        dismiss();
      }, INTRO_DURATION_MS);
      timersRef.current.push(autoExit);
    },
    [callsign, clearTimers, dismiss]
  );

  // Auto-play once per browser session on homepage (respecting reduced-motion)
  useEffect(() => {
    if (pathname !== "/") {
      document.documentElement.classList.remove("ba-intro-pending");
      return;
    }
    try {
      const reduced = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduced || sessionStorage.getItem(INTRO_SEEN_KEY)) {
        document.documentElement.classList.remove("ba-intro-pending");
        return;
      }
      startIntro(true);
    } catch {
      document.documentElement.classList.remove("ba-intro-pending");
    }
  }, [pathname, startIntro]);

  // Lift the pre-hydration curtain once StationIntro (z-[120]) has painted
  useEffect(() => {
    if (!visible) return;
    const raf = requestAnimationFrame(() => {
      document.documentElement.classList.remove("ba-intro-pending");
    });
    return () => cancelAnimationFrame(raf);
  }, [visible]);

  // Listen for manual replay trigger (from ⌘K or Telemetry replay button)
  useEffect(() => {
    const onReplay = (e: Event) => {
      const detail = (e as CustomEvent<{ withAudio?: boolean }>).detail;
      startIntro(detail?.withAudio ?? true);
    };
    window.addEventListener("ba8aka:replay-intro", onReplay);
    return () => window.removeEventListener("ba8aka:replay-intro", onReplay);
  }, [startIntro]);

  // Cleanup timers on unmount
  useEffect(() => clearTimers, [clearTimers]);

  // Allow instant skip via ESC or Space
  useEffect(() => {
    if (!visible) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" || e.key === " " || e.key === "Enter") {
        e.preventDefault();
        dismiss();
      }
    };
    window.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener("keydown", onKey);
    };
  }, [visible, dismiss]);

  // Unified 60fps Canvas: Drifting Bokeh Orbs + Wireframe Azimuthal Radio Radar + Carrier Sweep
  useEffect(() => {
    if (!visible) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const palette =
      accent === "phosphor"
        ? { main: "#10b981", glow: "rgba(16,185,129,", alt: "rgba(56,189,248," }
        : accent === "cobalt"
        ? { main: "#3b82f6", glow: "rgba(59,130,246,", alt: "rgba(147,197,253," }
        : { main: "#f59e0b", glow: "rgba(245,158,11,", alt: "rgba(251,191,36," };

    const orbs = Array.from({ length: 26 }, (_, i) => ({
      x: ((i * 73) % 100) / 100,
      y: ((i * 41 + 17) % 100) / 100,
      r: 16 + ((i * 19) % 58),
      vx: (((i % 5) - 2) * 0.00018) || 0.00012,
      vy: (((i % 7) - 3) * 0.00015) || -0.0001,
      a: 0.04 + (i % 5) * 0.025,
      alt: i % 3 === 0,
    }));

    const dust = Array.from({ length: 48 }, (_, i) => ({
      x: ((i * 59 + 11) % 100) / 100,
      y: ((i * 83 + 5) % 100) / 100,
      r: 0.8 + (i % 3) * 0.65,
      vy: -0.00025 - (i % 4) * 0.00012,
      a: 0.25 + (i % 4) * 0.14,
    }));

    let rafId = 0;
    const startTs = performance.now();

    const draw = (now: number) => {
      const elapsed = Math.max(0, (now - startTs) / 1000);
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      if (canvas.width !== Math.round(w * dpr) || canvas.height !== Math.round(h * dpr)) {
        canvas.width = Math.round(w * dpr);
        canvas.height = Math.round(h * dpr);
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

      // Deep void base
      ctx.fillStyle = "#03060c";
      ctx.fillRect(0, 0, w, h);

      // 1. Soft atmospheric bokeh orbs (additive lighter blend)
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const o of orbs) {
        o.x = (o.x + o.vx + 1) % 1;
        o.y = (o.y + o.vy + 1) % 1;
        const cx = o.x * w;
        const cy = o.y * h;
        const grad = ctx.createRadialGradient(cx, cy, 0, cx, cy, o.r);
        const col = o.alt ? palette.alt : palette.glow;
        grad.addColorStop(0, `${col}${o.a})`);
        grad.addColorStop(1, `${col}0)`);
        ctx.fillStyle = grad;
        ctx.beginPath();
        ctx.arc(cx, cy, o.r, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();

      // 2. Wireframe Azimuthal Radio Radar on right-center (materializes 0.12s -> 1.85s)
      const radarProgress = Math.min(1, Math.max(0, (elapsed - 0.12) / 1.75));
      const rx = w >= 768 ? w * 0.74 : w * 0.5;
      const ry = w >= 768 ? h * 0.48 : h * 0.3;
      const maxR = Math.max(40, Math.min(w, h) * (w >= 768 ? 0.32 : 0.28));

      ctx.save();
      ctx.translate(rx, ry);

      // Concentric wireframe rings expanding with easing
      const rings = [0.28, 0.52, 0.76, 1.0];
      rings.forEach((factor, idx) => {
        const p = Math.min(1, Math.max(0, (radarProgress - idx * 0.12) / 0.55));
        if (p <= 0) return;
        const r = maxR * factor * (0.85 + 0.15 * p);
        ctx.strokeStyle = `${palette.glow}${0.12 + idx * 0.05})`;
        ctx.lineWidth = idx === 3 ? 1.25 : 0.9;
        ctx.setLineDash(idx === 1 ? [4, 6] : []);
        ctx.beginPath();
        ctx.arc(0, 0, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * p);
        ctx.stroke();
      });
      ctx.setLineDash([]);

      // Degree crosshair & ticks
      if (radarProgress > 0.25) {
        const tickAlpha = Math.min(1, (radarProgress - 0.25) / 0.5) * 0.28;
        ctx.strokeStyle = `${palette.glow}${tickAlpha})`;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(-maxR * 1.08, 0);
        ctx.lineTo(maxR * 1.08, 0);
        ctx.moveTo(0, -maxR * 1.08);
        ctx.lineTo(0, maxR * 1.08);
        ctx.stroke();

        for (let deg = 0; deg < 360; deg += 15) {
          const rad = (deg * Math.PI) / 180;
          const inner = deg % 45 === 0 ? maxR * 0.91 : maxR * 0.95;
          ctx.beginPath();
          ctx.moveTo(Math.cos(rad) * inner, Math.sin(rad) * inner);
          ctx.lineTo(Math.cos(rad) * maxR, Math.sin(rad) * maxR);
          ctx.stroke();
        }
      }

      // Sweeping phosphor radar beam + pulsing lock-on wave
      const sweepAngle = elapsed * 1.75 - Math.PI / 2;
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      const wedgeGrad = ctx.createRadialGradient(0, 0, 0, 0, 0, maxR);
      wedgeGrad.addColorStop(0, `${palette.glow}0.24)`);
      wedgeGrad.addColorStop(0.7, `${palette.glow}0.08)`);
      wedgeGrad.addColorStop(1, `${palette.glow}0)`);
      ctx.fillStyle = wedgeGrad;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.arc(0, 0, maxR, sweepAngle - 0.55, sweepAngle);
      ctx.closePath();
      ctx.fill();

      // Leading bright beam line
      ctx.strokeStyle = `${palette.glow}0.85)`;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(Math.cos(sweepAngle) * maxR, Math.sin(sweepAngle) * maxR);
      ctx.stroke();

      // Live RF harmonic waveform riding horizontally through radar center
      const waveW = maxR * 1.45;
      ctx.strokeStyle = palette.main;
      ctx.lineWidth = 1.65;
      ctx.globalAlpha = Math.min(0.85, elapsed / 0.9);
      ctx.beginPath();
      for (let x = -waveW / 2; x <= waveW / 2; x += 3) {
        const norm = (x + waveW / 2) / waveW;
        const env = Math.sin(norm * Math.PI);
        const burst = elapsed > 1.9 && elapsed < 2.18 ? 1.65 : 1;
        const y =
          Math.sin(x * 0.055 + elapsed * 7.5) *
          (maxR * 0.13 * burst) *
          env *
          (0.7 + 0.3 * Math.cos(x * 0.11 - elapsed * 3.2));
        if (x === -waveW / 2) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();

      // Center core beacon + expanding pulse ring
      const pulsePhase = Math.max(0, (elapsed * 0.85) % 1);
      const pulseRadius = Math.max(1, pulsePhase * maxR);
      ctx.strokeStyle = `${palette.glow}${(1 - pulsePhase) * 0.5})`;
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(0, 0, pulseRadius, 0, Math.PI * 2);
      ctx.stroke();

      ctx.fillStyle = palette.main;
      ctx.beginPath();
      ctx.arc(0, 0, 3.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      ctx.restore();

      // 3. Drifting luminous micro-dust
      for (const d of dust) {
        d.y = (d.y + d.vy + 1) % 1;
        ctx.fillStyle = `rgba(255,255,255,${d.a})`;
        ctx.beginPath();
        ctx.arc(d.x * w, d.y * h, d.r, 0, Math.PI * 2);
        ctx.fill();
      }

      // 4. Brief horizontal scan glitch flash at t ~ 1.95s (when chrome logo ignites!)
      if (elapsed > 1.92 && elapsed < 2.04) {
        ctx.fillStyle = `${palette.glow}0.08)`;
        for (let k = 0; k < 5; k++) {
          const gy = ((k * 137 + Math.floor(elapsed * 900)) % h);
          ctx.fillRect(0, gy, w, 2 + (k % 3));
        }
      }

      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, [visible, accent, runKey]);

  if (!visible) return null;

  return (
    <div
      key={runKey}
      onClick={dismiss}
      className={`fixed inset-0 z-[120] overflow-hidden select-none text-zinc-100 bg-[#03060c] cursor-pointer ${
        leaving ? "intro-leaving" : ""
      }`}
    >
      {/* Layer 1: Live Bokeh + Azimuthal Radio Radar Canvas */}
      <canvas ref={canvasRef} className="absolute inset-0 w-full h-full block" />

      {/* Layer 2: Atmospheric Vignette & 3px Scanlines */}
      <div className="intro-vignette absolute inset-0 pointer-events-none" />
      <div className="intro-scanlines absolute inset-0 pointer-events-none" />

      {/* Layer 3: Sci-Fi Telemetry HUD */}
      <div className="relative z-10 h-full max-w-6xl mx-auto px-6 sm:px-10 py-7 flex flex-col justify-between">
        {/* Top Bar: Emblem + Extending 1px Rule + Sound & Skip Controls */}
        <div className="flex items-center justify-between gap-4">
          <div className="flex items-center gap-3 min-w-0">
            <span className="w-2.5 h-2.5 rounded-full ba-accent-bg led-pulse shrink-0" />
            <span className="font-mono text-xs tracking-[0.26em] text-zinc-200 font-semibold">
              CQ DE {callsign}
            </span>
            <span className="intro-rule hidden sm:block h-px w-28 bg-gradient-to-r from-[var(--ba-accent)] to-transparent" />
            <span className="hidden md:inline font-mono text-[11px] tracking-[0.2em] text-zinc-400">
              30.67°N · 104.06°E
            </span>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                if (soundEnabled) {
                  soundEnabledRef.current = false;
                  setSoundEnabled(false);
                  stopCallsignCW();
                } else {
                  soundEnabledRef.current = true;
                  setSoundEnabled(true);
                  triggerCallsignCW(callsign);
                }
              }}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border text-[11px] font-mono transition-colors ${
                soundEnabled
                  ? "border-[var(--ba-accent-ring)] bg-[var(--ba-accent-soft)] text-zinc-100"
                  : "border-white/15 bg-white/5 hover:bg-white/10 text-zinc-400"
              }`}
              title={soundEnabled ? "CW 音效已开启（点击关闭）" : "点击开启并播放 CW 呼号电码"}
            >
              {soundEnabled ? (
                <Volume2 className="w-3.5 h-3.5 ba-accent-text" />
              ) : (
                <VolumeX className="w-3.5 h-3.5 text-zinc-400" />
              )}
              <span className="hidden sm:inline">CW 音效</span>
            </button>
            <button
              type="button"
              onClick={dismiss}
              className="intro-chamfer px-3.5 py-1.5 bg-white/10 hover:bg-white/20 border border-white/20 text-[11px] font-mono tracking-wider text-zinc-100 transition-colors"
            >
              跳过 ESC →
            </button>
          </div>
        </div>

        {/* Center Left Editorial Title Stage */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center my-auto">
          {/* Peripheral Status HUD Column (Desktop) */}
          <div className="hidden md:flex md:col-span-3 flex-col gap-2 font-mono text-[11px] tracking-[0.18em] text-zinc-400">
            {HUD_LINES.map((_, idx) => (
              <div key={idx} className="h-4 flex items-center gap-1.5">
                <span className={idx === 0 ? "text-zinc-100" : ""}>{hudText[idx] || ""}</span>
                {hudText[idx] && hudText[idx].length < HUD_LINES[idx].length && (
                  <span className="ba-accent-text">▌</span>
                )}
              </div>
            ))}
            <div className="mt-2 h-0.5 w-16 bg-white/10 overflow-hidden rounded-full">
              <div className="intro-rule h-full w-full ba-accent-bg" />
            </div>
            <div className="text-[10px] tracking-[0.06em] whitespace-nowrap text-zinc-500 pt-1">
              {morse}
            </div>
          </div>

          {/* Main Layered Callsign Reveal */}
          <div className="md:col-span-9 flex items-start gap-5">
            {/* Vertical 1px Hairline Rail */}
            <div className="intro-rail w-px h-36 sm:h-44 bg-gradient-to-b from-transparent via-[var(--ba-accent)] to-transparent shrink-0 mt-3" />

            <div className="space-y-4 min-w-0">
              {/* SVG Orbital Comet Arc + Stacked Outline/Chrome BA8AKA Title */}
              <div className="relative inline-block pt-5">
                <svg
                  viewBox="0 0 360 44"
                  className="absolute -top-1 left-0 w-full h-11 overflow-visible pointer-events-none"
                >
                  <defs>
                    <filter id="baCometGlow">
                      <feGaussianBlur stdDeviation="2.5" result="blur" />
                      <feMerge>
                        <feMergeNode in="blur" />
                        <feMergeNode in="SourceGraphic" />
                      </feMerge>
                    </filter>
                  </defs>
                  <path
                    d="M 8 34 Q 170 -8 334 18"
                    fill="none"
                    stroke="var(--ba-accent)"
                    strokeWidth="1.4"
                    strokeLinecap="round"
                    filter="url(#baCometGlow)"
                    className="intro-orbit-path"
                  />
                </svg>

                {/* Stacked Outline + Chrome Fill + Sheen + 4-Point Spark */}
                <div className="relative inline-flex items-baseline font-mono font-black tracking-[0.06em] text-5xl sm:text-7xl md:text-8xl leading-none">
                  {/* Outline layer */}
                  <span aria-hidden="true" className="select-none">
                    {callsign.split("").map((ch, i) => (
                      <span
                        key={i}
                        className="intro-outline-char"
                        style={{ ["--i" as string]: i } as React.CSSProperties}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>

                  {/* Chrome metallic fill igniting over outline */}
                  <span
                    className="intro-chrome-fill absolute inset-0"
                    style={{ textShadow: "0 0 32px var(--ba-accent-ring)" }}
                  >
                    {callsign}
                  </span>

                  {/* Text-clipped diagonal metallic sheen (zero rectangular box artifact) */}
                  <span
                    aria-hidden="true"
                    className="intro-sheen-text absolute inset-0 pointer-events-none select-none"
                  >
                    {callsign}
                  </span>

                  {/* Elastic 4-point Spark Star */}
                  <svg
                    viewBox="0 0 24 24"
                    className="intro-spark w-5 h-5 sm:w-7 sm:h-7 ml-1.5 -mt-6 self-start ba-accent-text shrink-0"
                  >
                    <path
                      fill="currentColor"
                      d="M12 0 L14.4 9.6 L24 12 L14.4 14.4 L12 24 L9.6 14.4 L0 12 L9.6 9.6 Z"
                    />
                  </svg>
                </div>

                {/* Under-title Shooting Light Streak */}
                <div className="intro-streak h-px w-full bg-gradient-to-r from-transparent via-[var(--ba-accent)] to-transparent mt-2" />
              </div>

              {/* Staggered Chinese Subtitle + Contracting English Tracking */}
              <div className="space-y-1.5">
                <div className="flex items-center gap-2 text-sm sm:text-lg font-medium text-zinc-100">
                  <span className="font-mono text-xs ba-accent-text opacity-80">//////</span>
                  <span>
                    {subtitleCn.split("").map((ch, i) => (
                      <span
                        key={i}
                        className="intro-sub-char"
                        style={{ ["--i" as string]: i } as React.CSSProperties}
                      >
                        {ch}
                      </span>
                    ))}
                  </span>
                </div>
                <div className="intro-en-sub font-mono text-[11px] sm:text-xs text-zinc-300 uppercase">
                  SIGNAL · PHOTOGRAPHY · CRAFT
                </div>
              </div>

              {/* Monospace Terminal Boot Readout */}
              <div className="pt-2 space-y-1 font-mono text-xs text-emerald-400/90 min-h-[4.2rem]">
                {TERMINAL_LINES.map((_, idx) => (
                  <div key={idx} className="truncate">
                    {termText[idx] || ""}
                    {idx === termText.length - 1 && termText[idx] && (
                      <span className="inline-block w-2 h-3.5 bg-emerald-400 align-middle ml-1 animate-pulse" />
                    )}
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Dock Hint + 1px Smooth Timeline Progress Bar */}
        <div className="space-y-2.5">
          <div className="h-px w-full bg-white/10 overflow-hidden rounded-full">
            <div className="intro-progress-bar h-full w-full ba-accent-bg opacity-80" />
          </div>
          <div className="flex items-center justify-between text-[11px] font-mono text-zinc-500">
            <span>BA8AKA STATION v2.0 · CHENGDU</span>
            <button
              type="button"
              onClick={dismiss}
              className="text-zinc-300 hover:ba-accent-text transition-colors"
            >
              点击任意处或按空格立即进入 ↗
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
