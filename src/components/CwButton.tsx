"use client";

import { useEffect, useState } from "react";
import { useApp } from "./ThemeProvider";

const MORSE_MAP: Record<string, string> = {
  A: ".-", B: "-...", C: "-.-.", D: "-..", E: ".", F: "..-.",
  G: "--.", H: "....", I: "..", J: ".---", K: "-.-", L: ".-..",
  M: "--", N: "-.", O: "---", P: ".--.", Q: "--.-", R: ".-.",
  S: "...", T: "-", U: "..-", V: "...-", W: ".--", X: "-..-",
  Y: "-.--", Z: "--..",
  "0": "-----", "1": ".----", "2": "..---", "3": "...--", "4": "....-",
  "5": ".....", "6": "-....", "7": "--...", "8": "---..", "9": "----.",
};

export function encodeMorse(text: string): string {
  return text
    .toUpperCase()
    .split("")
    .map((c) => MORSE_MAP[c] || "")
    .filter(Boolean)
    .join(" ");
}

let isTransmittingGlobal = false;
let activeAudioCtx: AudioContext | null = null;
let activeKeyingTimers: number[] = [];

export function stopCallsignCW() {
  for (const id of activeKeyingTimers) {
    window.clearTimeout(id);
  }
  activeKeyingTimers = [];
  if (activeAudioCtx) {
    activeAudioCtx.close().catch(() => {});
    activeAudioCtx = null;
  }
  if (isTransmittingGlobal && typeof window !== "undefined") {
    isTransmittingGlobal = false;
    window.dispatchEvent(
      new CustomEvent("ba8aka:cw-state", { detail: { active: false, keying: false } })
    );
  }
}

export function triggerCallsignCW(
  callsign = "BA8AKA",
  onToast?: (msg: string) => void
) {
  if (isTransmittingGlobal || typeof window === "undefined") return;
  isTransmittingGlobal = true;

  const morse = encodeMorse(callsign);
  window.dispatchEvent(new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: false } }));

  const finish = () => {
    activeKeyingTimers = [];
    isTransmittingGlobal = false;
    window.dispatchEvent(new CustomEvent("ba8aka:cw-state", { detail: { active: false, keying: false } }));
  };

  try {
    const AudioCtx =
      window.AudioContext ||
      (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new AudioCtx();
    activeAudioCtx = ctx;

    // Attempt resume immediately for autoplay-permitted contexts
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const unit = 0.068;
    let offset = 0.03;

    for (const ch of morse) {
      if (ch === "." || ch === "-") {
        const dur = ch === "." ? unit : unit * 3;
        const start = ctx.currentTime + offset;
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = "sine";
        osc.frequency.value = 680;
        gain.gain.setValueAtTime(0.0001, start);
        gain.gain.exponentialRampToValueAtTime(0.09, start + 0.008);
        gain.gain.setValueAtTime(0.09, start + dur - 0.008);
        gain.gain.exponentialRampToValueAtTime(0.0001, start + dur);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start(start);
        osc.stop(start + dur + 0.01);

        // Pulse oscilloscope in exact rhythm with each dit & dah!
        const msStart = Math.round(offset * 1000);
        const msEnd = Math.round((offset + dur) * 1000);
        activeKeyingTimers.push(
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: true } }));
          }, msStart)
        );
        activeKeyingTimers.push(
          window.setTimeout(() => {
            window.dispatchEvent(new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: false } }));
          }, msEnd)
        );

        offset += dur + unit;
      } else if (ch === " ") {
        offset += unit * 2.5;
      }
    }

    onToast?.(`正在发射呼号 CW：${callsign} ( ${morse} )`);
    activeKeyingTimers.push(
      window.setTimeout(() => {
        finish();
        if (activeAudioCtx === ctx) {
          activeAudioCtx = null;
        }
        ctx.close().catch(() => {});
      }, Math.round((offset + 0.15) * 1000))
    );
  } catch {
    onToast?.(`${callsign} 莫尔斯电码：${morse}`);
    activeKeyingTimers.push(window.setTimeout(finish, 1200));
  }
}

export function CwButton({
  compact = false,
  className = "",
}: {
  compact?: boolean;
  className?: string;
}) {
  const { site, toast } = useApp();
  const [tx, setTx] = useState(false);
  const callsign = site?.callsign || "BA8AKA";

  useEffect(() => {
    const handler = (e: Event) => {
      const detail = (e as CustomEvent<{ active: boolean }>).detail;
      setTx(Boolean(detail?.active));
    };
    window.addEventListener("ba8aka:cw-state", handler);
    return () => window.removeEventListener("ba8aka:cw-state", handler);
  }, []);

  if (compact) {
    return (
      <button
        type="button"
        onClick={() => triggerCallsignCW(callsign, toast)}
        title={`点击发射 ${callsign} 莫尔斯电码呼号`}
        className={`group flex items-center gap-1.5 sm:gap-2 px-2 sm:px-2.5 py-1.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] hover:ba-accent-border transition-colors ${className}`}
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="led-pulse absolute inline-flex h-full w-full rounded-full ba-accent-bg opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 ba-accent-bg" />
        </span>
        <span className="font-mono font-bold tracking-wider text-xs sm:text-sm">{callsign}</span>
        <span className="hidden sm:inline text-xs font-mono text-[var(--muted)] group-hover:text-[var(--fg)]">
          {tx ? "TX..." : "CW ▸"}
        </span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={() => triggerCallsignCW(callsign, toast)}
      className={`inline-flex items-center justify-center gap-1.5 px-3 sm:px-3.5 py-2 rounded-xl text-[11px] sm:text-xs font-medium border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border transition-colors whitespace-nowrap ${className}`}
    >
      <span className="font-mono ba-accent-text">{tx ? "● TX" : "···—"}</span>
      <span>{tx ? "发射中..." : "试听呼号电码"}</span>
    </button>
  );
}
