"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "./ThemeProvider";
import { encodeMorse, triggerCallsignCW } from "./CwButton";
import { calculateUptime } from "@/lib/utils";

interface RadioTelemetryProps {
  articleCount: number;
  photoCount: number;
}

export function RadioTelemetry({ articleCount, photoCount }: RadioTelemetryProps) {
  const { site, toast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clock, setClock] = useState("--:--:-- CST");
  const [uptimeDays, setUptimeDays] = useState(0);
  const [txState, setTxState] = useState<{ active: boolean; keying: boolean }>({
    active: false,
    keying: false,
  });

  const txRef = useRef(txState);
  txRef.current = txState;

  const callsign = site?.callsign || "BA8AKA";
  const morse = encodeMorse(callsign);

  // Live CST Clock & Uptime
  useEffect(() => {
    const tick = () => {
      const now = new Date();
      setClock(now.toTimeString().slice(0, 8) + " CST");
      if (site?.createdAt) {
        setUptimeDays(calculateUptime(site.createdAt).days);
      }
    };
    tick();
    const id = setInterval(tick, 1000);
    return () => clearInterval(id);
  }, [site?.createdAt]);

  // Listen to CW transmission keying events
  useEffect(() => {
    const onCw = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean; keying: boolean }>).detail;
      setTxState({ active: Boolean(detail?.active), keying: Boolean(detail?.keying) });
    };
    window.addEventListener("ba8aka:cw-state", onCw);
    return () => window.removeEventListener("ba8aka:cw-state", onCw);
  }, []);

  // Animated RF Oscilloscope Canvas
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    let rafId = 0;
    let phase = 0;
    let smoothAmp = 0.17;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        const dpr = window.devicePixelRatio || 1;
        const targetW = Math.round(rect.width * dpr);
        const targetH = Math.round(rect.height * dpr);
        if (canvas.width !== targetW || canvas.height !== targetH) {
          canvas.width = targetW;
          canvas.height = targetH;
        }
        ctx.setTransform(dpr, 0, 0, dpr, 0, 0);

        const w = rect.width;
        const h = rect.height;
        const rootStyle = getComputedStyle(document.documentElement);
        const accent = rootStyle.getPropertyValue("--ba-accent").trim() || "#f59e0b";
        const border = rootStyle.getPropertyValue("--border").trim() || "rgba(128,128,128,0.25)";

        ctx.clearRect(0, 0, w, h);

        // Subtle oscilloscope graticule grid
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.55;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        for (let i = 1; i < 6; i++) {
          const gx = (w / 6) * i;
          ctx.moveTo(gx, 4);
          ctx.lineTo(gx, h - 4);
        }
        ctx.stroke();

        // Smooth envelope transition between standby RX and CW TX dit/dah keying
        const targetAmp = txRef.current.keying
          ? 0.41
          : txRef.current.active
          ? 0.08
          : 0.17;
        smoothAmp += (targetAmp - smoothAmp) * 0.22;

        const freq = txRef.current.keying ? 0.115 : 0.042;
        const speed = txRef.current.keying ? 0.28 : 0.058;

        // Soft glow trace
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const env = Math.sin((x / w) * Math.PI);
          const harmonic = 0.78 + 0.22 * Math.cos(x * 0.085 - phase * 0.55);
          const y = h / 2 + Math.sin(x * freq + phase) * (h * smoothAmp) * env * harmonic;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Crisp core carrier trace
        ctx.globalAlpha = 1;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const env = Math.sin((x / w) * Math.PI);
          const harmonic = 0.78 + 0.22 * Math.cos(x * 0.085 - phase * 0.55);
          const y = h / 2 + Math.sin(x * freq + phase) * (h * smoothAmp) * env * harmonic;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        phase += speed;
      }
      rafId = requestAnimationFrame(draw);
    };

    rafId = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(rafId);
  }, []);

  const signalBars = txState.keying ? 9 : txState.active ? 3 : 6;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-4 space-y-3.5 shadow-sm">
      <div className="flex items-center justify-between text-xs font-mono">
        <div className="flex items-center gap-2">
          <span
            className={`w-2 h-2 rounded-full ${
              txState.keying ? "bg-red-500" : "ba-accent-bg led-pulse"
            }`}
          />
          <span className="text-[var(--muted)] tracking-wider">STATION TELEMETRY</span>
        </div>
        <span className="ba-accent-text tabular-nums">{clock}</span>
      </div>

      {/* Interactive Oscilloscope Panel */}
      <button
        type="button"
        onClick={() => triggerCallsignCW(callsign, toast)}
        title="点击发射呼号 CW 信号"
        className="w-full text-left rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 hover:ba-accent-border transition-colors p-2.5 block cursor-pointer"
      >
        <canvas ref={canvasRef} className="w-full h-20 block" />
        <div className="flex items-center justify-between text-xs font-mono text-[var(--muted)] pt-2 border-t border-[var(--border)]/70 mt-1.5">
          <span className="flex items-center gap-2">
            <span className={txState.active ? "ba-accent-text font-semibold" : ""}>
              {txState.active ? "TX · 680Hz CW" : "RX · STANDBY"}
            </span>
            {/* Mini S-Meter */}
            <span className="inline-flex items-end gap-0.5 h-3" aria-hidden="true">
              {[1, 2, 3, 4, 5, 6, 7, 8, 9].map((bar) => (
                <span
                  key={bar}
                  className={`w-1 rounded-xs transition-all ${
                    bar <= signalBars ? "ba-accent-bg" : "bg-[var(--border)]"
                  }`}
                  style={{ height: `${35 + bar * 7}%` }}
                />
              ))}
            </span>
          </span>
          <span className="truncate max-w-[48%]">{morse}</span>
        </div>
      </button>

      {/* Telemetry Readouts */}
      <div className="grid grid-cols-3 gap-2 text-center">
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 py-2 px-1">
          <div className="text-xs text-[var(--muted)]">访问量</div>
          <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
            {(site?.visitCount ?? 0).toLocaleString()}
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 py-2 px-1">
          <div className="text-xs text-[var(--muted)]">已运行</div>
          <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
            {uptimeDays} 天
          </div>
        </div>
        <div className="rounded-xl border border-[var(--border)] bg-[var(--surface)]/70 py-2 px-1">
          <div className="text-xs text-[var(--muted)]">文章 / 影像</div>
          <div className="font-mono font-bold text-sm mt-0.5 tabular-nums">
            {articleCount} / {photoCount}
          </div>
        </div>
      </div>
    </div>
  );
}
