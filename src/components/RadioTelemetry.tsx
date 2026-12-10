"use client";

import { useEffect, useRef, useState } from "react";
import { useApp } from "./ThemeProvider";
import { encodeMorse, triggerCallsignCW } from "./CwButton";
import { replayStationIntro } from "./StationIntro";
import { calculateUptime } from "@/lib/utils";

interface RadioTelemetryProps {
  articleCount: number;
  photoCount: number;
}

interface BandPreset {
  id: string;
  freq: string;
  mode: string;
  waveFreq: number;
  waveSpeed: number;
  harmonic: number;
  baseS: number;
}

const BANDS: BandPreset[] = [
  { id: "uhf-hi", freq: "439.450 MHz", mode: "UHF·FM", waveFreq: 0.068, waveSpeed: 0.082, harmonic: 0.115, baseS: 7 },
  { id: "uhf-main", freq: "438.450 MHz", mode: "UHF·FM", waveFreq: 0.056, waveSpeed: 0.07, harmonic: 0.095, baseS: 6 },
  { id: "air", freq: "124.850 MHz", mode: "AIR·AM", waveFreq: 0.036, waveSpeed: 0.052, harmonic: 0.068, baseS: 5 },
];

export function RadioTelemetry({ articleCount, photoCount }: RadioTelemetryProps) {
  const { site, toast } = useApp();
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [clock, setClock] = useState("--:--:-- CST");
  const [uptimeDays, setUptimeDays] = useState(0);
  const [onlineCount, setOnlineCount] = useState<number>(1);
  const [bandIdx, setBandIdx] = useState<number>(1);
  const [txState, setTxState] = useState<{ active: boolean; keying: boolean }>({
    active: false,
    keying: false,
  });

  const txRef = useRef(txState);
  txRef.current = txState;

  const band = BANDS[bandIdx];
  const bandRef = useRef(band);
  bandRef.current = band;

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

  // Lightweight live presence heartbeat (zero extra daemon)
  useEffect(() => {
    let sid = "";
    try {
      sid = sessionStorage.getItem("ba8aka_sid") || "";
      if (!sid) {
        sid = `s_${Math.random().toString(36).slice(2, 10)}`;
        sessionStorage.setItem("ba8aka_sid", sid);
      }
    } catch {
      sid = `s_${Math.random().toString(36).slice(2, 10)}`;
    }

    const ping = async () => {
      if (document.visibilityState === "hidden") return;
      try {
        const res = await fetch("/api/presence", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ sid }),
        });
        const data = await res.json();
        if (data.success && typeof data.online === "number") {
          setOnlineCount(data.online);
        }
      } catch {}
    };

    ping();
    const timer = setInterval(ping, 25_000);
    const onVisible = () => {
      if (document.visibilityState === "visible") ping();
    };
    const onLeave = () => {
      try {
        navigator.sendBeacon(
          "/api/presence",
          new Blob([JSON.stringify({ sid, leave: true })], { type: "application/json" })
        );
      } catch {}
    };

    document.addEventListener("visibilitychange", onVisible);
    window.addEventListener("pagehide", onLeave);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", onVisible);
      window.removeEventListener("pagehide", onLeave);
    };
  }, []);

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
    let smoothFreq = BANDS[1].waveFreq;

    const draw = () => {
      const rect = canvas.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0 && document.visibilityState !== "hidden") {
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

        // Oscilloscope graticule
        ctx.strokeStyle = border;
        ctx.lineWidth = 1;
        ctx.globalAlpha = 0.5;
        ctx.beginPath();
        ctx.moveTo(0, h / 2);
        ctx.lineTo(w, h / 2);
        for (let i = 1; i < 6; i++) {
          const gx = (w / 6) * i;
          ctx.moveTo(gx, 4);
          ctx.lineTo(gx, h - 4);
        }
        ctx.stroke();

        const b = bandRef.current;
        const targetAmp = txRef.current.keying
          ? 0.42
          : txRef.current.active
          ? 0.08
          : 0.18;
        const targetFreq = txRef.current.keying ? 0.12 : b.waveFreq;
        smoothAmp += (targetAmp - smoothAmp) * 0.2;
        smoothFreq += (targetFreq - smoothFreq) * 0.12;

        const speed = txRef.current.keying ? 0.28 : b.waveSpeed;

        // Soft phosphor glow trace
        ctx.globalAlpha = 0.24;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 5;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const env = Math.sin((x / w) * Math.PI);
          const harmonic = 0.78 + 0.22 * Math.cos(x * b.harmonic - phase * 0.55);
          const y = h / 2 + Math.sin(x * smoothFreq + phase) * (h * smoothAmp) * env * harmonic;
          if (x === 0) ctx.moveTo(x, y);
          else ctx.lineTo(x, y);
        }
        ctx.stroke();

        // Crisp carrier trace
        ctx.globalAlpha = 1;
        ctx.strokeStyle = accent;
        ctx.lineWidth = 1.85;
        ctx.beginPath();
        for (let x = 0; x <= w; x += 2) {
          const env = Math.sin((x / w) * Math.PI);
          const harmonic = 0.78 + 0.22 * Math.cos(x * b.harmonic - phase * 0.55);
          const y = h / 2 + Math.sin(x * smoothFreq + phase) * (h * smoothAmp) * env * harmonic;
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

  const signalBars = txState.keying ? 9 : txState.active ? 3 : band.baseS;

  return (
    <div className="rounded-2xl border border-[var(--border)] bg-[var(--bg)] p-3.5 sm:p-4 space-y-3 shadow-sm overflow-hidden">
      <div className="flex items-center justify-between gap-1.5 sm:gap-2 font-mono">
        <div className="flex items-center gap-1.5 sm:gap-2 min-w-0">
          <span
            className={`w-2 h-2 rounded-full shrink-0 ${
              txState.keying ? "bg-red-500" : "ba-accent-bg led-pulse"
            }`}
          />
          <span className="text-[var(--muted)] tracking-normal sm:tracking-wider text-[10px] sm:text-xs leading-[1.15] sm:leading-normal sm:whitespace-nowrap">
            <span className="block sm:inline">STATION</span>
            <span className="hidden sm:inline"> </span>
            <span className="block sm:inline">TELEMETRY</span>
          </span>
        </div>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          <span
            title="当前实时在线页面会话数"
            className="px-1.5 py-0.5 rounded-md ba-accent-soft ba-accent-text text-[9.5px] sm:text-[10px] tabular-nums whitespace-nowrap shrink-0"
          >
            ONLINE {onlineCount}
          </span>
          <button
            type="button"
            onClick={() => replayStationIntro(true)}
            title="重播炫酷入场动效（带 CW 呼号电码）"
            aria-label="重播入场动效"
            className="w-6 h-6 sm:w-auto sm:h-auto rounded-full sm:rounded-md sm:px-1.5 sm:py-0.5 border border-[var(--border)] bg-[var(--surface)] text-[10px] ba-accent-text sm:text-[var(--muted)] hover:ba-accent-text hover:ba-accent-border transition-colors inline-flex items-center justify-center gap-1 whitespace-nowrap shrink-0"
          >
            <span>✦</span>
            <span className="hidden sm:inline">INTRO</span>
          </button>
          <span className="ba-accent-text tabular-nums whitespace-nowrap text-[9.5px] sm:text-xs">
            {clock}
          </span>
        </div>
      </div>

      {/* Interactive Oscilloscope Panel */}
      <button
        type="button"
        onClick={() => triggerCallsignCW(callsign, toast)}
        title="点击发射呼号 CW 信号"
        className="w-full text-left rounded-xl border border-[var(--border)] bg-[var(--surface)]/80 hover:ba-accent-border transition-colors p-2.5 block cursor-pointer overflow-hidden"
      >
        <canvas ref={canvasRef} className="w-full h-20 block" />
        <div className="flex items-center justify-between gap-2 text-[11px] sm:text-xs font-mono text-[var(--muted)] pt-2 border-t border-[var(--border)]/70 mt-1.5">
          <span className="flex items-center gap-1.5 sm:gap-2 shrink-0 whitespace-nowrap">
            <span className={txState.active ? "ba-accent-text font-semibold" : ""}>
              {txState.active ? "TX · 680Hz CW" : `RX · ${band.mode}`}
            </span>
            <span className="inline-flex items-end gap-0.5 h-3 shrink-0" aria-hidden="true">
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
          <span className="truncate min-w-0 text-right opacity-80">{morse}</span>
        </div>
      </button>

      {/* Subtle 3-Band Frequency Tuner */}
      <div className="grid grid-cols-3 gap-1.5 font-mono text-[10px] sm:text-[11px]">
        {BANDS.map((b, idx) => {
          const [num, unit] = b.freq.split(" ");
          return (
            <button
              key={b.id}
              type="button"
              onClick={() => setBandIdx(idx)}
              className={`py-1.5 px-1 sm:px-2 rounded-lg border transition-colors text-center whitespace-nowrap ${
                bandIdx === idx
                  ? "ba-accent-soft ba-accent-border ba-accent-text font-semibold"
                  : "border-[var(--border)] bg-[var(--surface)]/50 text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              <span>{num}</span>
              {unit && <span className="ml-0.5 text-[9px] opacity-75">{unit}</span>}
            </button>
          );
        })}
      </div>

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
