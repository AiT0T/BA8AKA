"use client";

import React, { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import ReactMarkdown from "react-markdown";
import remarkGfm from "remark-gfm";
import { Check, Copy, X } from "lucide-react";
import { ossImageUrl } from "@/lib/media";

export interface TocHeading {
  id: string;
  level: 2 | 3;
  text: string;
}

export function slugifyHeading(text: string): string {
  return (
    "sec-" +
    text
      .toLowerCase()
      .replace(/[`*_~[\]()]/g, "")
      .replace(/[^\u4e00-\u9fa5a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "")
      .slice(0, 48)
  );
}

export function extractTocHeadings(markdown: string): TocHeading[] {
  const lines = markdown.split(/\r?\n/);
  const result: TocHeading[] = [];
  const used = new Map<string, number>();
  let inCode = false;

  for (const line of lines) {
    if (line.trim().startsWith("```")) {
      inCode = !inCode;
      continue;
    }
    if (inCode) continue;
    const m = /^(#{2,3})\s+(.+?)\s*#*$/.exec(line.trim());
    if (!m) continue;
    const level = m[1].length as 2 | 3;
    const text = m[2].replace(/\[([^\]]+)\]\([^)]+\)/g, "$1").trim();
    if (!text) continue;
    const base = slugifyHeading(text);
    const count = used.get(base) || 0;
    used.set(base, count + 1);
    result.push({ id: count ? `${base}-${count}` : base, level, text });
  }
  return result;
}

function getNodeText(node: React.ReactNode): string {
  if (typeof node === "string" || typeof node === "number") return String(node);
  if (Array.isArray(node)) return node.map(getNodeText).join("");
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return getNodeText(node.props.children);
  }
  return "";
}

function CodeBlockWithCopy({ children }: { children?: React.ReactNode }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const text = getNodeText(children).replace(/\n$/, "");
    try {
      await navigator.clipboard.writeText(text);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {}
  };

  return (
    <div className="relative group my-4">
      <button
        type="button"
        onClick={handleCopy}
        className="absolute right-2.5 top-2.5 z-10 inline-flex items-center gap-1 px-2 py-1 rounded-lg border border-[var(--border)] bg-[var(--bg)]/90 text-[11px] font-mono text-[var(--muted)] hover:text-[var(--fg)] opacity-80 sm:opacity-0 sm:group-hover:opacity-100 transition-opacity"
      >
        {copied ? (
          <>
            <Check className="w-3 h-3 text-emerald-500" /> 已复制
          </>
        ) : (
          <>
            <Copy className="w-3 h-3" /> 复制
          </>
        )}
      </button>
      <pre>{children}</pre>
    </div>
  );
}

export function MarkdownView({ content }: { content: string }) {
  const [zoomImg, setZoomImg] = useState<{ src: string; alt: string } | null>(null);

  useEffect(() => {
    if (!zoomImg) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setZoomImg(null);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [zoomImg]);

  const seenIds = new Map<string, number>();
  const nextHeadingId = (text: string) => {
    const base = slugifyHeading(text);
    const count = seenIds.get(base) || 0;
    seenIds.set(base, count + 1);
    return count ? `${base}-${count}` : base;
  };

  return (
    <>
      <div className="ba-prose max-w-none text-sm sm:text-[15px]">
        <ReactMarkdown
          remarkPlugins={[remarkGfm]}
          components={{
            h2({ children }) {
              const id = nextHeadingId(getNodeText(children));
              return (
                <h2 id={id} className="scroll-mt-24">
                  {children}
                </h2>
              );
            },
            h3({ children }) {
              const id = nextHeadingId(getNodeText(children));
              return (
                <h3 id={id} className="scroll-mt-24">
                  {children}
                </h3>
              );
            },
            pre({ children }) {
              return <CodeBlockWithCopy>{children}</CodeBlockWithCopy>;
            },
            img({ src, alt }) {
              const rawSrc = typeof src === "string" ? src : "";
              if (!rawSrc) return null;
              return (
                <img
                  src={ossImageUrl(rawSrc, 1400)}
                  alt={alt || ""}
                  loading="lazy"
                  onClick={() => setZoomImg({ src: rawSrc, alt: alt || "" })}
                  title="点击放大查看"
                  className="cursor-zoom-in hover:opacity-95 transition-opacity"
                />
              );
            },
          }}
        >
          {content}
        </ReactMarkdown>
      </div>

      {zoomImg &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            onClick={() => setZoomImg(null)}
            className="fixed inset-0 z-[95] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4 cursor-zoom-out fade-up"
          >
            <button
              type="button"
              onClick={() => setZoomImg(null)}
              aria-label="关闭预览"
              className="absolute top-4 right-4 p-2 rounded-full bg-black/60 text-white border border-white/20"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={ossImageUrl(zoomImg.src, 2200)}
              alt={zoomImg.alt}
              onClick={(e) => e.stopPropagation()}
              className="max-w-full max-h-[88vh] object-contain rounded-xl shadow-2xl cursor-default"
            />
          </div>,
          document.body
        )}
    </>
  );
}
