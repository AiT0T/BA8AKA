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

/**
 * Strip Markdown syntax, bare URLs, and legacy "外链文章：https://..." boilerplate
 * so article cards show clean, readable excerpts rather than raw URLs.
 */
export function cleanArticleSummary(summary?: string, content?: string, maxLen = 130): string {
  const strip = (raw: string) =>
    raw
      .replace(/^\s*(?:外链文章|原文链接|文章链接|飞书文档|微信文章)\s*[:：]\s*/gi, "")
      .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
      .replace(/\[([^\]]+)\]\(https?:\/\/[^)]+\)/g, "$1")
      .replace(/(?:[,，。；;\s]*(?:项目|下载|原文|参考)?(?:地址|链接)\s*[:：]\s*)?https?:\/\/[^\s)）>]+/gi, " ")
      .replace(/\|/g, " ")
      .replace(/[`*_>#~]/g, " ")
      .replace(/\s+/g, " ")
      .replace(/[,，;；:]\s*$/, "")
      .trim();

  const cleanedSummary = strip(summary || "");
  if (cleanedSummary && !/^https?:\/\//i.test(cleanedSummary)) {
    return cleanedSummary.length > maxLen
      ? `${cleanedSummary.slice(0, maxLen).trim()}…`
      : cleanedSummary;
  }

  const cleanedContent = strip(content || "");
  if (!cleanedContent) return "";
  return cleanedContent.length > maxLen
    ? `${cleanedContent.slice(0, maxLen).trim()}…`
    : cleanedContent;
}
