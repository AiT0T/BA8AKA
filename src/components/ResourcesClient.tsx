"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, Eye, FileText, FolderOpen, Info, Search, X } from "lucide-react";
import type { ResourceItem } from "@/types/content";

const IMAGE_EXTS = new Set(["jpg", "jpeg", "png", "webp", "gif", "avif", "svg"]);
const PDF_EXTS = new Set(["pdf"]);

function buildFileProxyUrl(item: ResourceItem, mode: "preview" | "download"): string {
  const params = new URLSearchParams({
    url: item.url,
    mode,
    name: item.downloadName || `${item.title}.${item.fileExt || "file"}`,
  });
  return `/api/resources/file?${params.toString()}`;
}

export function ResourcesClient({ items }: { items: ResourceItem[] }) {
  const [cat, setCat] = useState("全部");
  const [query, setQuery] = useState("");
  const [previewDoc, setPreviewDoc] = useState<ResourceItem | null>(null);

  const categories = useMemo(() => {
    const set = new Set(items.map((d) => d.category).filter(Boolean));
    return ["全部", ...Array.from(set)];
  }, [items]);

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    return items.filter((d) => {
      if (cat !== "全部" && d.category !== cat) return false;
      if (!q) return true;
      return (
        d.title.toLowerCase().includes(q) ||
        d.description.toLowerCase().includes(q) ||
        d.category.toLowerCase().includes(q) ||
        d.tags.some((t) => t.toLowerCase().includes(q))
      );
    });
  }, [items, cat, query]);

  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewDoc(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewDoc]);

  const isPreviewable = (item: ResourceItem) => {
    const ext = (item.fileExt || "").toLowerCase();
    return PDF_EXTS.has(ext) || IMAGE_EXTS.has(ext);
  };

  return (
    <div className="space-y-6 fade-up">
      {/* Header & Search */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono ba-accent-text">ARCHIVE · 公开资料库</div>
          <h1 className="text-2xl font-bold mt-1">资料归档与文档共享</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            整理分享各类公开文档、学习资料、手册与实用工具 · 支持在线预览或下载（共 {items.length} 份）
          </p>
        </div>

        <div className="relative w-full md:w-72">
          <Search className="w-3.5 h-3.5 text-[var(--muted)] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="搜索资料主题、标签或描述..."
            className="w-full pl-8 pr-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-xs outline-none focus:ba-accent-border"
          />
        </div>
      </div>

      {/* Category Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
        {categories.map((c) => {
          const count =
            c === "全部" ? items.length : items.filter((d) => d.category === c).length;
          return (
            <button
              key={c}
              type="button"
              onClick={() => setCat(c)}
              className={`px-3 py-1.5 rounded-lg text-xs font-medium border whitespace-nowrap transition-colors ${
                cat === c
                  ? "ba-accent-soft ba-accent-border ba-accent-text"
                  : "border-[var(--border)] bg-[var(--surface)] text-[var(--muted)] hover:text-[var(--fg)]"
              }`}
            >
              {c} ({count})
            </button>
          );
        })}
      </div>

      {/* General Disclaimer Banner */}
      <div className="rounded-2xl border ba-accent-border ba-accent-soft p-4 flex items-start gap-3">
        <Info className="w-4 h-4 ba-accent-text shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <div className="font-semibold ba-accent-text">免责声明与版权说明</div>
          <p className="text-[var(--fg)]/85">
            本页面所收录并提供预览或下载的各类公开文档、参考资料、技术手册与工具文件，
            <strong>均由站长个人整理收集并免费共享，仅作学习交流与日常查阅参考使用，非对外售卖或任何商业用途</strong>
            。所有资料版权归原发布机构、作者或厂商所有；如涉及版权异议或版本更新，请联系站长（BA8AKA）及时调整或移除。
          </p>
        </div>
      </div>

      {/* Resource Cards */}
      {filtered.length === 0 ? (
        <div className="bento-card rounded-2xl p-10 text-center text-xs text-[var(--muted)]">
          暂无匹配的公开资料
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {filtered.map((doc) => {
            const ext = (doc.fileExt || "file").toUpperCase();
            const canPreview = isPreviewable(doc);
            const previewUrl = buildFileProxyUrl(doc, "preview");
            const downloadUrl = buildFileProxyUrl(doc, "download");

            return (
              <div
                key={doc.id}
                className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4"
              >
                <div className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg ba-accent-soft ba-accent-border border ba-accent-text">
                      <FolderOpen className="w-3.5 h-3.5" />
                      {doc.category}
                    </span>
                    <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
                      {doc.version && (
                        <span className="px-2 py-0.5 rounded border border-[var(--border)]">
                          {doc.version}
                        </span>
                      )}
                      <span>
                        {ext}
                        {doc.sizeLabel ? ` · ${doc.sizeLabel}` : ""}
                      </span>
                    </div>
                  </div>

                  <div>
                    <h2 className="text-base font-semibold leading-snug">{doc.title}</h2>
                    {doc.description && (
                      <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">
                        {doc.description}
                      </p>
                    )}
                  </div>

                  {doc.tags.length > 0 && (
                    <div className="flex flex-wrap gap-1.5">
                      {doc.tags.map((t) => (
                        <span
                          key={t}
                          className="text-[11px] font-mono px-2 py-0.5 rounded border border-[var(--border)] text-[var(--muted)]"
                        >
                          #{t}
                        </span>
                      ))}
                    </div>
                  )}
                </div>

                <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                  <span className="text-[11px] font-mono text-[var(--muted)] flex items-center gap-1">
                    <FileText className="w-3.5 h-3.5" />
                    {doc.source || "个人整理收集"}
                  </span>

                  <div className="flex items-center gap-2">
                    {canPreview && (
                      <>
                        <button
                          type="button"
                          onClick={() => setPreviewDoc(doc)}
                          className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ba-accent-soft border ba-accent-border ba-accent-text hover:opacity-90 transition-opacity cursor-pointer"
                        >
                          <Eye className="w-3.5 h-3.5" /> 在线预览
                        </button>
                        <a
                          href={previewUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title="在新标签页打开"
                          className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs border border-[var(--border)] hover:bg-[var(--surface)] transition-colors"
                        >
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </>
                    )}
                    <a
                      href={downloadUrl}
                      download={doc.downloadName}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 transition-opacity"
                    >
                      <Download className="w-3.5 h-3.5" /> 下载
                    </a>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Inline Preview Modal (PDF & Images) */}
      {previewDoc && (
        <div
          className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-center justify-center p-3 sm:p-6"
          onClick={() => setPreviewDoc(null)}
        >
          <div
            className="w-full max-w-5xl h-[88vh] rounded-2xl border border-[var(--border)] bg-[var(--bg)] shadow-2xl flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-4 py-3 border-b border-[var(--border)] flex items-center justify-between gap-3 bg-[var(--surface)]">
              <div className="min-w-0">
                <div className="text-sm font-semibold truncate">{previewDoc.title}</div>
                <div className="text-[11px] font-mono text-[var(--muted)] truncate">
                  {previewDoc.downloadName}
                  {previewDoc.sizeLabel ? ` · ${previewDoc.sizeLabel}` : ""} · 仅学习交流，非对外售卖
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={buildFileProxyUrl(previewDoc, "preview")}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] hover:bg-[var(--bg)] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> 新窗口打开
                </a>
                <a
                  href={buildFileProxyUrl(previewDoc, "download")}
                  download={previewDoc.downloadName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ba-accent-soft border ba-accent-border ba-accent-text"
                >
                  <Download className="w-3.5 h-3.5" /> 下载文件
                </a>
                <button
                  type="button"
                  onClick={() => setPreviewDoc(null)}
                  className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--bg)] transition-colors cursor-pointer"
                  aria-label="关闭预览"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
            </div>

            {IMAGE_EXTS.has((previewDoc.fileExt || "").toLowerCase()) ? (
              <div className="flex-1 bg-neutral-950 flex items-center justify-center p-4 overflow-auto">
                <img
                  src={buildFileProxyUrl(previewDoc, "preview")}
                  alt={previewDoc.title}
                  className="max-w-full max-h-full object-contain rounded-lg"
                />
              </div>
            ) : (
              <iframe
                src={`${buildFileProxyUrl(previewDoc, "preview")}#view=FitH`}
                title={previewDoc.title}
                className="w-full flex-1 border-0 bg-neutral-900"
              />
            )}
          </div>
        </div>
      )}
    </div>
  );
}
