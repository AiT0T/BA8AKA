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
let activeAudioEl: HTMLAudioElement | null = null;
let activeKeyingTimers: number[] = [];
let activeRunToken = 0;

interface MorseWavAsset {
  blobUrl: string;
  pulses: { startMs: number; endMs: number }[];
  totalMs: number;
}

const wavCache = new Map<string, MorseWavAsset>();

/**
 * Encodes an entire ITU Morse sequence into a standard 44.1kHz 16-bit Mono PCM WAV Blob.
 * Playing through the browser's native HTMLAudioElement uses the OS hardware media player
 * pipeline (large OS-managed buffer) instead of Web Audio's fragile low-latency render thread,
 * eliminating stuttering/dropouts on HarmonyOS (ArkWeb / Huawei Browser) and Android devices.
 */
function getOrBuildMorseWav(morse: string): MorseWavAsset {
  const existing = wavCache.get(morse);
  if (existing) return existing;

  const sampleRate = 44100;
  const unitSec = 0.068; // ~17.6 WPM crisp ITU timing
  const freqHz = 680;
  const gainPeak = 0.26;
  const rampSec = 0.006; // 6ms raised-cosine edge eliminates key clicks
  const leadInSec = 0.14; // 140ms warm-up silence so mobile speaker/BT never clips the 1st dash
  const tailSec = 0.1;

  // Build exact pulse intervals (ITU ratio: dot=1, dash=3, intra-gap=1, letter-gap=3)
  const pulsesSec: { start: number; end: number }[] = [];
  let cursor = leadInSec;
  for (let i = 0; i < morse.length; i++) {
    const ch = morse[i];
    if (ch === "." || ch === "-") {
      const dur = ch === "." ? unitSec : unitSec * 3;
      pulsesSec.push({ start: cursor, end: cursor + dur });
      cursor += dur + unitSec;
    } else if (ch === " ") {
      cursor += unitSec * 2;
    }
  }

  const totalSec = cursor + tailSec;
  const totalSamples = Math.max(1, Math.ceil(totalSec * sampleRate));
  const dataByteLength = totalSamples * 2; // 16-bit mono
  const buffer = new ArrayBuffer(44 + dataByteLength);
  const view = new DataView(buffer);

  const writeStr = (offset: number, str: string) => {
    for (let i = 0; i < str.length; i++) {
      view.setUint8(offset + i, str.charCodeAt(i));
    }
  };

  // Standard 44-byte RIFF/WAVE PCM header
  writeStr(0, "RIFF");
  view.setUint32(4, 36 + dataByteLength, true);
  writeStr(8, "WAVE");
  writeStr(12, "fmt ");
  view.setUint32(16, 16, true); // PCM chunk size
  view.setUint16(20, 1, true); // PCM format
  view.setUint16(22, 1, true); // mono
  view.setUint32(24, sampleRate, true);
  view.setUint32(28, sampleRate * 2, true); // byte rate
  view.setUint16(32, 2, true); // block align
  view.setUint16(34, 16, true); // bits per sample
  writeStr(36, "data");
  view.setUint32(40, dataByteLength, true);

  const pcm = new Int16Array(buffer, 44, totalSamples);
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
      const sample = Math.sin(twoPiFreq * (k / sampleRate)) * gainPeak * env;
      pcm[startIdx + k] = Math.max(-32767, Math.min(32767, Math.round(sample * 32767)));
    }
  }

  const blob = new Blob([buffer], { type: "audio/wav" });
  const asset: MorseWavAsset = {
    blobUrl: URL.createObjectURL(blob),
    pulses: pulsesSec.map((p) => ({
      startMs: Math.round(p.start * 1000),
      endMs: Math.round(p.end * 1000),
    })),
    totalMs: Math.round(totalSec * 1000),
  };
  wavCache.set(morse, asset);
  return asset;
}

export function stopCallsignCW() {
  activeRunToken += 1;
  for (const id of activeKeyingTimers) {
    window.clearTimeout(id);
  }
  activeKeyingTimers = [];
  if (activeAudioEl) {
    try {
      activeAudioEl.onended = null;
      activeAudioEl.onerror = null;
      activeAudioEl.pause();
      activeAudioEl.currentTime = 0;
    } catch {}
    activeAudioEl = null;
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
    activeAudioEl = null;
    isTransmittingGlobal = false;
    window.dispatchEvent(
      new CustomEvent("ba8aka:cw-state", { detail: { active: false, keying: false } })
    );
  };

  try {
    const asset = getOrBuildMorseWav(morse);
    const audio = new Audio(asset.blobUrl);
    audio.preload = "auto";
    activeAudioEl = audio;

    let visualsStarted = false;
    const startVisuals = () => {
      if (visualsStarted || runToken !== activeRunToken) return;
      visualsStarted = true;
      for (const p of asset.pulses) {
        activeKeyingTimers.push(
          window.setTimeout(() => {
            if (runToken !== activeRunToken) return;
            window.dispatchEvent(
              new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: true } })
            );
          }, p.startMs)
        );
        activeKeyingTimers.push(
          window.setTimeout(() => {
            if (runToken !== activeRunToken) return;
            window.dispatchEvent(
              new CustomEvent("ba8aka:cw-state", { detail: { active: true, keying: false } })
            );
          }, p.endMs)
        );
      }
      activeKeyingTimers.push(window.setTimeout(finish, asset.totalMs + 250));
    };

    audio.addEventListener("playing", startVisuals, { once: true });
    audio.onended = finish;
    audio.onerror = finish;

    onToast?.(`正在发射呼号 CW：${callsign} ( ${morse} )`);

    // Synchronous play() call inside user click handler preserves gesture trust on iOS & HarmonyOS
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === "function") {
      playPromise.catch(() => {
        // Autoplay blocked (e.g. non-gesture intro): still animate oscilloscope cleanly
        startVisuals();
      });
    }

    // Fallback in case browser fires play() without dispatching "playing"
    activeKeyingTimers.push(window.setTimeout(startVisuals, 180));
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
        <span className="relative flex h-2 w-2 sm:h-2.5 sm:w-2.5 shrink-0">
          <span className="led-pulse absolute inline-flex h-full w-full rounded-full ba-accent-bg opacity-75" />
          <span className="relative inline-flex rounded-full h-2 w-2 sm:h-2.5 sm:w-2.5 ba-accent-bg" />
        </span>
        <span className="font-mono font-bold tracking-normal sm:tracking-wider text-[11px] sm:text-sm">{callsign}</span>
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
