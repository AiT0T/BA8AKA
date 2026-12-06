"use client";

import exifr from "exifr";
import type { PhotoExif, PhotoToneAnalysis } from "@/types/content";

function formatShutter(val?: number): string | undefined {
  if (!val || val <= 0) return undefined;
  if (val >= 1) return `${val.toFixed(1).replace(/\.0$/, "")}s`;
  const denom = Math.round(1 / val);
  return `1/${denom}s`;
}

export async function analyzeImageClient(file: File): Promise<{
  exif: PhotoExif;
  tone: PhotoToneAnalysis;
  palette: [string, string, string];
}> {
  // 1. Pure-JS EXIF extraction via exifr
  let exif: PhotoExif = {};
  try {
    const raw = await exifr.parse(file, {
      pick: [
        "Make",
        "Model",
        "LensModel",
        "FocalLength",
        "FNumber",
        "ExposureTime",
        "ISO",
        "DateTimeOriginal",
      ],
    });
    if (raw) {
      const camera = [raw.Make, raw.Model]
        .filter(Boolean)
        .join(" ")
        .replace(/(\b\w+\b)\s+\1/i, "$1")
        .trim();
      exif = {
        camera: camera || undefined,
        lens: raw.LensModel || undefined,
        focalLength: raw.FocalLength ? `${Math.round(raw.FocalLength)}mm` : undefined,
        aperture: raw.FNumber ? `f/${Number(raw.FNumber).toFixed(1).replace(/\.0$/, "")}` : undefined,
        shutterSpeed: formatShutter(raw.ExposureTime),
        iso: raw.ISO ? `ISO ${raw.ISO}` : undefined,
        takenAt:
          raw.DateTimeOriginal instanceof Date
            ? raw.DateTimeOriginal.toISOString().slice(0, 10)
            : undefined,
      };
    }
  } catch {
    // Non-EXIF images (PNG/WebP/screenshots) gracefully skip EXIF
  }

  // 2. Canvas Luminance Histogram & Zone Tone Analysis
  const url = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const image = new Image();
      image.onload = () => resolve(image);
      image.onerror = reject;
      image.src = url;
    });

    const canvas = document.createElement("canvas");
    const maxDim = 160;
    const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
    canvas.width = Math.max(1, Math.round(img.width * scale));
    canvas.height = Math.max(1, Math.round(img.height * scale));
    const ctx = canvas.getContext("2d");
    if (!ctx) throw new Error("Canvas context unavailable");

    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
    const { data } = ctx.getImageData(0, 0, canvas.width, canvas.height);

    const bins = new Array<number>(16).fill(0);
    let lowCount = 0;
    let midCount = 0;
    let highCount = 0;
    let totalPixels = 0;

    // Sample 3 palette bands (dark / mid / bright)
    let dr = 0, dg = 0, db = 0, dc = 0;
    let mr = 0, mg = 0, mb = 0, mc = 0;
    let hr = 0, hg = 0, hb = 0, hc = 0;

    for (let i = 0; i < data.length; i += 4) {
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
      const bin = Math.min(15, Math.floor((luma / 256) * 16));
      bins[bin] += 1;
      totalPixels += 1;

      if (luma < 85) {
        lowCount += 1;
        dr += r; dg += g; db += b; dc += 1;
      } else if (luma < 170) {
        midCount += 1;
        mr += r; mg += g; mb += b; mc += 1;
      } else {
        highCount += 1;
        hr += r; hg += g; hb += b; hc += 1;
      }
    }

    const maxBin = Math.max(1, ...bins);
    const histogram = bins.map((v) => Math.max(4, Math.round((v / maxBin) * 100)));
    const low = Math.round((lowCount / Math.max(1, totalPixels)) * 100);
    const high = Math.round((highCount / Math.max(1, totalPixels)) * 100);
    const mid = Math.max(0, 100 - low - high);

    let type = "中间调 · 自然平衡";
    let notation = `M-${mid}`;
    if (low >= 50) {
      type = high >= 18 ? "低调 · 高反差" : "低调 · 暗部沉稳";
      notation = `L-${low}`;
    } else if (high >= 50) {
      type = low >= 18 ? "高调 · 明暗通透" : "高调 · 柔和明亮";
      notation = `H-${high}`;
    } else if (mid >= 50) {
      type = "中间调 · 柔和层次";
      notation = `M-${mid}`;
    }

    const toHex = (r: number, g: number, b: number, c: number, fallback: string) => {
      if (!c) return fallback;
      const h = (n: number) => Math.round(n / c).toString(16).padStart(2, "0");
      return `#${h(r)}${h(g)}${h(b)}`;
    };

    const palette: [string, string, string] = [
      toHex(dr, dg, db, dc, "#1e293b"),
      toHex(mr, mg, mb, mc, "#b45309"),
      toHex(hr, hg, hb, hc, "#fbbf24"),
    ];

    return {
      exif,
      tone: { type, notation, low, mid, high, histogram },
      palette,
    };
  } finally {
    URL.revokeObjectURL(url);
  }
}
