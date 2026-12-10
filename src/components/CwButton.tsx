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
let sharedAudioCtx: AudioContext | null = null;
let activeSourceNode: AudioBufferSourceNode | null = null;
let activeKeyingTimers: number[] = [];
let activeRunToken = 0;

function getSharedAudioContext(): AudioContext | null {
  if (typeof window === "undefined") return null;
  const AudioCtx =
    window.AudioContext ||
    (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
  if (!AudioCtx) return null;
  if (!sharedAudioCtx || sharedAudioCtx.state === "closed") {
    sharedAudioCtx = new AudioCtx();
  }
  return sharedAudioCtx;
}

interface MorseSchedule {
  buffer: AudioBuffer;
  pulses: { startMs: number; endMs: number }[];
  totalMs: number;
}

/**
 * Pre-renders the entire ITU Morse sequence into a single sample-accurate PCM AudioBuffer.
 * Playing one continuous AudioBufferSourceNode eliminates multi-oscillator scheduling jitter
 * and audio-HAL cold-start dropouts on HarmonyOS / Android WebViews.
 */
function buildMorseBuffer(ctx: AudioContext, morse: string): MorseSchedule {
  const sampleRate = ctx.sampleRate || 44100;
  const unitSec = 0.068; // ~17.6 WPM crisp ITU timing
  const freqHz = 680;
  const gainPeak = 0.14;
  const rampSec = 0.006; // 6ms raised-cosine edge eliminates key clicks
  const leadInSec = 0.12; // 120ms silent warm-up for Android/HarmonyOS HAL wake-up
  const tailSec = 0.08;

  // Build exact pulse intervals (ITU ratio: dot=1, dash=3, intra-gap=1, letter-gap=3)
  const pulsesSec: { start: number; end: number }[] = [];
  let cursor = leadInSec;
  for (let i = 0; i < morse.length; i++) {
    const ch = morse[i];
    if (ch === "." || ch === "-") {
      const dur = ch === "." ? unitSec : unitSec * 3;
      pulsesSec.push({ start: cursor, end: cursor + dur });
      cursor += dur + unitSec; // includes 1-unit intra-character gap
    } else if (ch === " ") {
      // Previous symbol already added 1 unit; add 2 more units = exact 3-unit letter gap
      cursor += unitSec * 2;
    }
  }

  const totalSec = cursor + tailSec;
  const totalSamples = Math.max(1, Math.ceil(totalSec * sampleRate));
  const buffer = ctx.createBuffer(1, totalSamples, sampleRate);
  const data = buffer.getChannelData(0);
  const rampSamples = Math.max(1, Math.floor(rampSec * sampleRate));
  const twoPiFreq = 2 * Math.PI * freqHz;

  for (const p of pulsesSec) {
    const startIdx = Math.floor(p.start * sampleRate);
    const endIdx = Math.min(totalSamples, Math.floor(p.end * sampleRate));
    const len = endIdx - startIdx;
    if (len <= 0) continue;

    for (let k = 0; k < len; k++) {
      let env = 1;
      if (k < rampSamples) {
        env = 0.5 * (1 - Math.cos((Math.PI * k) / rampSamples));
      } else if (k > len - rampSamples) {
        env = 0.5 * (1 - Math.cos((Math.PI * (len - k)) / rampSamples));
      }
      const t = k / sampleRate;
      data[startIdx + k] = Math.sin(twoPiFreq * t) * gainPeak * env;
    }
  }

  return {
    buffer,
    pulses: pulsesSec.map((p) => ({
      startMs: Math.round(p.start * 1000),
      endMs: Math.round(p.end * 1000),
    })),
    totalMs: Math.round(totalSec * 1000),
  };
}

export function stopCallsignCW() {
  activeRunToken += 1;
  for (const id of activeKeyingTimers) {
    window.clearTimeout(id);
  }
  activeKeyingTimers = [];
  if (activeSourceNode) {
    try {
      activeSourceNode.onended = null;
      activeSourceNode.stop();
      activeSourceNode.disconnect();
    } catch {}
    activeSourceNode = null;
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
  const runToken = ++activeRunToken;

  const morse = encodeMorse(callsign);
  window.dispatchEvent(
    new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: false } })
  );

  const finish = () => {
    if (runToken !== activeRunToken) return;
    for (const id of activeKeyingTimers) {
      window.clearTimeout(id);
    }
    activeKeyingTimers = [];
    activeSourceNode = null;
    isTransmittingGlobal = false;
    window.dispatchEvent(
      new CustomEvent("ba8aka:cw-state", { detail: { active: false, keying: false } })
    );
  };

  void (async () => {
    try {
      const ctx = getSharedAudioContext();
      if (!ctx) throw new Error("AudioContext unavailable");

      // Wait for HarmonyOS / Android audio HAL pipeline to wake up before scheduling
      if (ctx.state === "suspended") {
        await Promise.race([
          ctx.resume(),
          new Promise<void>((r) => window.setTimeout(r, 400)),
        ]);
      }

      if (runToken !== activeRunToken) return;

      const schedule = buildMorseBuffer(ctx, morse);
      const source = ctx.createBufferSource();
      source.buffer = schedule.buffer;
      source.connect(ctx.destination);
      activeSourceNode = source;
      source.onended = finish;

      // Start one continuous PCM buffer — zero multi-oscillator drift or dropout
      source.start(ctx.currentTime + 0.015);

      onToast?.(`正在发射呼号 CW：${callsign} ( ${morse} )`);

      // Sync visual oscilloscope pulses with the exact audio buffer timestamps
      for (const p of schedule.pulses) {
        activeKeyingTimers.push(
          window.setTimeout(() => {
            if (runToken !== activeRunToken) return;
            window.dispatchEvent(
              new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: true } })
            );
          }, p.startMs + 15)
        );
        activeKeyingTimers.push(
          window.setTimeout(() => {
            if (runToken !== activeRunToken) return;
            window.dispatchEvent(
              new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: false } })
            );
          }, p.endMs + 15)
        );
      }

      // Safety fallback in case onended is suppressed by an autoplay-blocked browser
      activeKeyingTimers.push(window.setTimeout(finish, schedule.totalMs + 250));
    } catch {
      onToast?.(`${callsign} 莫尔斯电码：${morse}`);
      activeKeyingTimers.push(window.setTimeout(finish, 1200));
    }
  })();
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
