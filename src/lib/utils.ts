import { clsx, type ClassValue } from "clsx";
import { twMerge } from "tailwind-merge";

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs));
}

export function formatDateShort(dateStr: string): string {
  const d = new Date(dateStr);
  if (Number.isNaN(d.getTime())) return dateStr;
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, "0");
  const day = String(d.getDate()).padStart(2, "0");
  return `${y}-${m}-${day}`;
}

export function calculateUptime(createdAt: string): {
  days: number;
  hours: number;
  minutes: number;
  text: string;
} {
  const start = new Date(createdAt).getTime();
  const diff = Math.max(0, Date.now() - (Number.isNaN(start) ? Date.now() : start));
  const days = Math.floor(diff / (1000 * 60 * 60 * 24));
  const hours = Math.floor((diff % (1000 * 60 * 60 * 24)) / (1000 * 60 * 60));
  const minutes = Math.floor((diff % (1000 * 60 * 60)) / (1000 * 60));
  return {
    days,
    hours,
    minutes,
    text: `${days}天${hours}时${minutes}分`,
  };
}

export function estimateReadTime(markdown: string): string {
  const plain = markdown.replace(/[#*`>\-\[\]()]/g, "").trim();
  const cjk = (plain.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = plain
    .replace(/[\u4e00-\u9fa5]/g, " ")
    .split(/\s+/)
    .filter(Boolean).length;
  const minutes = Math.max(1, Math.ceil((cjk + words * 1.5) / 360));
  return `${minutes} min`;
}
