"use client";

import { useEffect, useMemo, useState } from "react";
import { Download, ExternalLink, Eye, FileText, Info, Radio, Wrench, X } from "lucide-react";

export interface ResourceDoc {
  id: string;
  title: string;
  category: "业余无线电题库" | "仪器使用手册";
  description: string;
  url: string;
  downloadName: string;
  sizeLabel: string;
  version?: string;
  source?: string;
}

const RESOURCE_DOCS: ResourceDoc[] = [
  {
    id: "radio-a",
    title: "业余无线电台操作技术能力验证 A 类题库",
    category: "业余无线电题库",
    description: "适用于初次申办业余无线电台操作证书（A 类，U/V 段基础操作）的备考复习与题型查阅。",
    url: "/docs/amateur-radio-exam-a.pdf",
    downloadName: "业余无线电能力验证A类题库.pdf",
    sizeLabel: "0.74 MB",
    version: "A 类",
    source: "公开题库整理",
  },
  {
    id: "radio-b",
    title: "业余无线电台操作技术能力验证 B 类题库",
    category: "业余无线电题库",
    description: "适用于 B 类操作证书升级考试，涵盖短波（HF）通信规范、传播特性与法规实务。",
    url: "/docs/amateur-radio-exam-b.pdf",
    downloadName: "业余无线电能力验证B类题库.pdf",
    sizeLabel: "1.01 MB",
    version: "B 类",
    source: "公开题库整理",
  },
  {
    id: "radio-c",
    title: "业余无线电台操作技术能力验证 C 类题库",
    category: "业余无线电题库",
    description: "适用于最高等级 C 类操作证书备考，覆盖大功率设台技术指标与射频安全规范。",
    url: "/docs/amateur-radio-exam-c.pdf",
    downloadName: "业余无线电能力验证C类题库.pdf",
    sizeLabel: "1.36 MB",
    version: "C 类",
    source: "公开题库整理",
  },
  {
    id: "dm40-multimeter",
    title: "正点原子 DM40 数字万用表用户手册",
    category: "仪器使用手册",
    description: "ALIENTEK DM40 便携式三合一仪器万用表部分说明，含测量档位、量程保护与界面操作指南。",
    url: "/docs/alientek-dm40-multimeter-v1.9.pdf",
    downloadName: "DM40数字万用表用户手册 V1.9.pdf",
    sizeLabel: "1.59 MB",
    version: "V1.9",
    source: "正点原子公开手册",
  },
  {
    id: "dm40-osc",
    title: "正点原子 DM40 示波器 & 信号发生器手册",
    category: "仪器使用手册",
    description: "ALIENTEK DM40 示波器触发测量、波形参数分析以及内置信号发生器输出配置说明。",
    url: "/docs/alientek-dm40-oscilloscope-v1.5.pdf",
    downloadName: "DM40示波器&信号发生器手册 V1.5.pdf",
    sizeLabel: "1.91 MB",
    version: "V1.5",
    source: "正点原子公开手册",
  },
];

const CATEGORIES = ["全部", "业余无线电题库", "仪器使用手册"] as const;

export function ResourcesClient() {
  const [cat, setCat] = useState<(typeof CATEGORIES)[number]>("全部");
  const [previewDoc, setPreviewDoc] = useState<ResourceDoc | null>(null);

  const filtered = useMemo(
    () => RESOURCE_DOCS.filter((d) => cat === "全部" || d.category === cat),
    [cat]
  );

  useEffect(() => {
    if (!previewDoc) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") setPreviewDoc(null);
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [previewDoc]);

  return (
    <div className="space-y-6 fade-up">
      {/* Header & Category Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <div className="text-xs font-mono ba-accent-text">ARCHIVE · 资料与手册</div>
          <h1 className="text-2xl font-bold mt-1">题库与仪器手册</h1>
          <p className="text-xs text-[var(--muted)] mt-1">
            业余无线电能力验证题库与常用测试仪器说明书 · 支持在线预览与本地下载（共 {RESOURCE_DOCS.length} 份）
          </p>
        </div>

        <div className="flex items-center gap-2 overflow-x-auto no-scrollbar">
          {CATEGORIES.map((c) => {
            const count =
              c === "全部"
                ? RESOURCE_DOCS.length
                : RESOURCE_DOCS.filter((d) => d.category === c).length;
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
      </div>

      {/* Disclaimer Banner */}
      <div className="rounded-2xl border ba-accent-border ba-accent-soft p-4 flex items-start gap-3">
        <Info className="w-4 h-4 ba-accent-text shrink-0 mt-0.5" />
        <div className="text-xs leading-relaxed space-y-1">
          <div className="font-semibold ba-accent-text">免责声明与版权说明</div>
          <p className="text-[var(--fg)]/85">
            本页面所提供预览与下载的业余无线电能力验证题库、正点原子（ALIENTEK）DM40 使用手册等资料，
            <strong>均由站长个人整理收集并免费共享，仅作学习交流与设备查阅参考使用，非对外售卖或任何商业用途</strong>
            。原文档版权归原发布机构或厂商所有；如有侵权或版本更新需要，请联系站长（BA8AKA）及时调整或移除。
          </p>
        </div>
      </div>

      {/* Resource Cards */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filtered.map((doc) => {
          const isRadio = doc.category === "业余无线电题库";
          return (
            <div
              key={doc.id}
              className="bento-card rounded-2xl p-5 flex flex-col justify-between gap-4"
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <span className="inline-flex items-center gap-1.5 text-xs font-mono px-2.5 py-1 rounded-lg ba-accent-soft ba-accent-border border ba-accent-text">
                    {isRadio ? <Radio className="w-3.5 h-3.5" /> : <Wrench className="w-3.5 h-3.5" />}
                    {doc.category}
                  </span>
                  <div className="flex items-center gap-2 text-xs font-mono text-[var(--muted)]">
                    {doc.version && (
                      <span className="px-2 py-0.5 rounded border border-[var(--border)]">
                        {doc.version}
                      </span>
                    )}
                    <span>PDF · {doc.sizeLabel}</span>
                  </div>
                </div>

                <div>
                  <h2 className="text-base font-semibold leading-snug">{doc.title}</h2>
                  <p className="text-xs text-[var(--muted)] mt-1.5 leading-relaxed">
                    {doc.description}
                  </p>
                </div>
              </div>

              <div className="pt-3 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-2">
                <span className="text-[11px] font-mono text-[var(--muted)] flex items-center gap-1">
                  <FileText className="w-3.5 h-3.5" />
                  {doc.source || "个人整理收集"}
                </span>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setPreviewDoc(doc)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-medium ba-accent-soft border ba-accent-border ba-accent-text hover:opacity-90 transition-opacity cursor-pointer"
                  >
                    <Eye className="w-3.5 h-3.5" /> 在线预览
                  </button>
                  <a
                    href={doc.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="在新标签页打开"
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-xl text-xs border border-[var(--border)] hover:bg-[var(--surface)] transition-colors"
                  >
                    <ExternalLink className="w-3.5 h-3.5" />
                  </a>
                  <a
                    href={doc.url}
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

      {/* Inline PDF Preview Modal */}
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
                <div className="text-[11px] font-mono text-[var(--muted)]">
                  {previewDoc.downloadName} · {previewDoc.sizeLabel} · 仅学习交流，非对外售卖
                </div>
              </div>
              <div className="flex items-center gap-2 shrink-0">
                <a
                  href={previewDoc.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="hidden sm:inline-flex items-center gap-1 px-3 py-1.5 rounded-lg text-xs border border-[var(--border)] hover:bg-[var(--bg)] transition-colors"
                >
                  <ExternalLink className="w-3.5 h-3.5" /> 新窗口打开
                </a>
                <a
                  href={previewDoc.url}
                  download={previewDoc.downloadName}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium ba-accent-soft border ba-accent-border ba-accent-text"
                >
                  <Download className="w-3.5 h-3.5" /> 下载 PDF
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
            <iframe
              src={`${previewDoc.url}#view=FitH`}
              title={previewDoc.title}
              className="w-full flex-1 border-0 bg-neutral-900"
            />
          </div>
        </div>
      )}
    </div>
  );
}
