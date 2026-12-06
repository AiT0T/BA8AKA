"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, Plus, Save, Trash2, X } from "lucide-react";
import type { Article } from "@/types/content";
import { MarkdownView } from "@/components/MarkdownView";
import { UploadButton } from "./UploadButton";
import { useApp } from "@/components/ThemeProvider";
import { formatDateShort } from "@/lib/utils";

const EMPTY_FORM = {
  id: "",
  title: "",
  category: "前端工程",
  tags: "",
  summary: "",
  cover: "",
  status: "published" as "published" | "draft",
  content: "",
};

export function ArticlesPanel() {
  const { toast } = useApp();
  const [items, setItems] = useState<Article[]>([]);
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const res = await fetch("/api/articles?all=1", { cache: "no-store" });
    const data = await res.json();
    if (data.success) setItems(data.items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const startNew = () => {
    setForm(EMPTY_FORM);
    setEditing(true);
  };

  const startEdit = (a: Article) => {
    setForm({
      id: a.id,
      title: a.title,
      category: a.category,
      tags: (a.tags || []).join(", "),
      summary: a.summary,
      cover: a.cover || "",
      status: a.status,
      content: a.content,
    });
    setEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const payload = {
        ...(form.id ? { id: form.id } : {}),
        title: form.title,
        category: form.category,
        tags: form.tags
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
        summary: form.summary,
        cover: form.cover,
        status: form.status,
        content: form.content,
      };
      const res = await fetch("/api/articles", {
        method: form.id ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (data.success) {
        toast(form.id ? "文章已更新" : "文章已发布");
        setEditing(false);
        await load();
      } else {
        toast(data.error || "保存失败");
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确认删除这篇文章？")) return;
    await fetch(`/api/articles?id=${encodeURIComponent(id)}`, { method: "DELETE" });
    toast("已删除");
    await load();
  };

  if (editing) {
    return (
      <form onSubmit={handleSave} className="space-y-4">
        <div className="flex items-center justify-between gap-2">
          <h2 className="text-lg font-bold">{form.id ? "编辑文章" : "撰写新文章"}</h2>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setEditing(false)}
              className="px-3 py-1.5 rounded-xl border border-[var(--border)] text-xs inline-flex items-center gap-1"
            >
              <X className="w-3.5 h-3.5" /> 取消
            </button>
            <button
              type="submit"
              disabled={saving}
              className="px-4 py-1.5 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)] inline-flex items-center gap-1.5"
            >
              <Save className="w-3.5 h-3.5" /> {saving ? "保存中..." : "保存文章"}
            </button>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-3 text-xs">
          <input
            required
            placeholder="文章标题 *"
            value={form.title}
            onChange={(e) => setForm({ ...form, title: e.target.value })}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          />
          <select
            value={form.status}
            onChange={(e) =>
              setForm({ ...form, status: e.target.value as "published" | "draft" })
            }
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <option value="published">已发布 (Public)</option>
            <option value="draft">草稿 (Draft)</option>
          </select>
          <input
            placeholder="分类（如 前端工程 / 无线电）"
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          />
          <input
            placeholder="标签（逗号分隔）"
            value={form.tags}
            onChange={(e) => setForm({ ...form, tags: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          />
          <div className="flex items-center gap-2">
            <input
              placeholder="封面图 URL（可选）"
              value={form.cover}
              onChange={(e) => setForm({ ...form, cover: e.target.value })}
              className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
            />
            <UploadButton
              folder="articles"
              label="封面"
              onUploaded={(url) => setForm((p) => ({ ...p, cover: url }))}
            />
          </div>
          <input
            placeholder="摘要（留空则自动截取正文）"
            value={form.summary}
            onChange={(e) => setForm({ ...form, summary: e.target.value })}
            className="md:col-span-3 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          />
        </div>

        <div className="flex items-center justify-between text-xs">
          <span className="font-mono text-[var(--muted)]">MARKDOWN 正文 + 实时预览</span>
          <UploadButton
            folder="articles"
            label="插入图片到正文"
            onUploaded={(url) =>
              setForm((p) => ({ ...p, content: `${p.content}\n\n![image](${url})\n` }))
            }
          />
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
          <textarea
            rows={18}
            value={form.content}
            onChange={(e) => setForm({ ...form, content: e.target.value })}
            placeholder="在这里使用 Markdown 写作..."
            className="w-full p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] font-mono text-xs leading-relaxed outline-none focus:ba-accent-border"
          />
          <div className="p-4 rounded-2xl border border-[var(--border)] bg-[var(--surface)] overflow-y-auto max-h-[430px]">
            {form.content ? (
              <MarkdownView content={form.content} />
            ) : (
              <div className="text-xs text-[var(--muted)]">右侧实时渲染 Markdown 预览...</div>
            )}
          </div>
        </div>
      </form>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">文章管理 ({items.length})</h2>
          <p className="text-xs text-[var(--muted)]">支持 Markdown 实时预览、草稿箱与 OSS 插图</p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)]"
        >
          <Plus className="w-3.5 h-3.5" /> 写文章
        </button>
      </div>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
        {items.map((a) => (
          <div
            key={a.id}
            className="p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
          >
            <div className="space-y-1 min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <span
                  className={`text-[11px] font-mono px-2 py-0.5 rounded ${
                    a.status === "published"
                      ? "ba-accent-soft ba-accent-text"
                      : "border border-[var(--border)] text-[var(--muted)]"
                  }`}
                >
                  {a.status === "published" ? "已发布" : "草稿"}
                </span>
                <span className="text-xs font-mono text-[var(--muted)]">{a.category}</span>
                <span className="text-sm font-semibold truncate">{a.title}</span>
              </div>
              <div className="text-xs font-mono text-[var(--muted)]">
                {formatDateShort(a.createdAt)} · {a.views} 阅 · ♥ {a.likes}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => startEdit(a)}
                className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs inline-flex items-center gap-1 hover:ba-accent-border"
              >
                <Edit3 className="w-3.5 h-3.5" /> 编辑
              </button>
              <button
                type="button"
                onClick={() => handleDelete(a.id)}
                className="p-1.5 rounded-lg border border-[var(--border)] text-red-500 hover:bg-red-500/10"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
