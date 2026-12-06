"use client";

import { useCallback, useEffect, useState } from "react";
import { Edit3, ExternalLink, FolderPlus, Plus, Save, Tag, Trash2, X } from "lucide-react";
import type { Article, ArticleCategory } from "@/types/content";
import { MarkdownView } from "@/components/MarkdownView";
import { UploadButton } from "./UploadButton";
import { useApp } from "@/components/ThemeProvider";
import { formatDateShort } from "@/lib/utils";

type CategoryWithCount = ArticleCategory & { count: number };

const EMPTY_FORM = {
  id: "",
  title: "",
  category: "",
  tags: "",
  summary: "",
  cover: "",
  sourceType: "" as "" | "feishu" | "wechat" | "other",
  externalUrl: "",
  status: "published" as "published" | "draft",
  content: "",
};

export function ArticlesPanel() {
  const { toast } = useApp();
  const [items, setItems] = useState<Article[]>([]);
  const [categories, setCategories] = useState<CategoryWithCount[]>([]);
  const [newCatName, setNewCatName] = useState("");
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameText, setRenameText] = useState("");
  const [filterCat, setFilterCat] = useState("全部");
  const [editing, setEditing] = useState(false);
  const [form, setForm] = useState(EMPTY_FORM);
  const [saving, setSaving] = useState(false);

  const load = useCallback(async () => {
    const [artRes, catRes] = await Promise.all([
      fetch("/api/articles?all=1", { cache: "no-store" }),
      fetch("/api/article-categories", { cache: "no-store" }),
    ]);
    const [artData, catData] = await Promise.all([artRes.json(), catRes.json()]);
    if (artData.success) setItems(artData.items);
    if (catData.success) setCategories(catData.items);
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleAddCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const name = newCatName.trim();
    if (!name) return;
    const res = await fetch("/api/article-categories", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ name }),
    });
    const data = await res.json();
    if (data.success) {
      setNewCatName("");
      toast(`已新增分类「${name}」`);
      await load();
    } else {
      toast(data.error || "创建分类失败");
    }
  };

  const handleRenameCategory = async (id: string) => {
    const name = renameText.trim();
    if (!name) return;
    const res = await fetch("/api/article-categories", {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id, name }),
    });
    const data = await res.json();
    if (data.success) {
      setRenamingId(null);
      setRenameText("");
      toast("分类已重命名并同步文章");
      await load();
    } else {
      toast(data.error || "重命名失败");
    }
  };

  const handleDeleteCategory = async (cat: CategoryWithCount) => {
    const msg =
      cat.count > 0
        ? `分类「${cat.name}」下有 ${cat.count} 篇文章，删除后这些文章将归入「未分类」，确认删除？`
        : `确认删除空分类「${cat.name}」？`;
    if (!confirm(msg)) return;
    const res = await fetch(`/api/article-categories?id=${encodeURIComponent(cat.id)}`, {
      method: "DELETE",
    });
    const data = await res.json();
    if (data.success) {
      if (filterCat === cat.name) setFilterCat("全部");
      toast(`已删除分类「${cat.name}」`);
      await load();
    } else {
      toast(data.error || "删除失败");
    }
  };

  const startNew = () => {
    setForm({
      ...EMPTY_FORM,
      category: categories[0]?.name || "未分类",
    });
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
      sourceType: (a.sourceType === "feishu" || a.sourceType === "wechat" || a.sourceType === "other"
        ? a.sourceType
        : a.externalUrl?.trim()
        ? "other"
        : "") as "" | "feishu" | "wechat" | "other",
      externalUrl: a.externalUrl || "",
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
        category: form.category || "未分类",
        tags: form.tags
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
        summary: form.summary,
        cover: form.cover,
        sourceType: form.sourceType,
        externalUrl: form.externalUrl.trim(),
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

  const filteredItems = items.filter((a) => filterCat === "全部" || a.category === filterCat);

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

          <select
            value={form.category}
            onChange={(e) => setForm({ ...form, category: e.target.value })}
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            {categories.map((c) => (
              <option key={c.id} value={c.name}>
                {c.name} ({c.count})
              </option>
            ))}
            {form.category && !categories.some((c) => c.name === form.category) && (
              <option value={form.category}>{form.category}</option>
            )}
            <option value="未分类">未分类</option>
          </select>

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

          <select
            value={form.sourceType}
            onChange={(e) =>
              setForm({
                ...form,
                sourceType: e.target.value as "" | "feishu" | "wechat" | "other",
              })
            }
            className="px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)]"
          >
            <option value="">来源：本站原创正文</option>
            <option value="feishu">来源：飞书云文档</option>
            <option value="wechat">来源：微信公众号</option>
            <option value="other">来源：其他外链平台</option>
          </select>

          <input
            placeholder="站外原文链接（填写后前台点击将直接跳转原文，可选）"
            value={form.externalUrl}
            onChange={(e) => setForm({ ...form, externalUrl: e.target.value })}
            className="md:col-span-2 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--surface)] font-mono"
          />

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
            placeholder="在这里使用 Markdown 写作（若为纯外链飞书/微信文章，可只填简要导语与上方原文链接）..."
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
    <div className="space-y-5">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">文章与分类管理 ({items.length})</h2>
          <p className="text-xs text-[var(--muted)]">
            支持分类增删改、飞书/微信原文外链、Markdown 实时预览与 OSS 插图
          </p>
        </div>
        <button
          type="button"
          onClick={startNew}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)]"
        >
          <Plus className="w-3.5 h-3.5" /> 写文章
        </button>
      </div>

      {/* Article Category Manager */}
      <div className="bento-card rounded-2xl p-4 space-y-3 text-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-1.5 font-mono font-semibold ba-accent-text">
            <Tag className="w-3.5 h-3.5" />
            <span>文章分类管理 ({categories.length})</span>
          </div>
          <form onSubmit={handleAddCategory} className="flex items-center gap-2">
            <input
              value={newCatName}
              onChange={(e) => setNewCatName(e.target.value)}
              placeholder="输入新分类名称..."
              className="px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] outline-none focus:ba-accent-border"
            />
            <button
              type="submit"
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[var(--fg)] text-[var(--bg)] font-medium shrink-0"
            >
              <FolderPlus className="w-3.5 h-3.5" /> 新增分类
            </button>
          </form>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            onClick={() => setFilterCat("全部")}
            className={`px-2.5 py-1 rounded-lg border transition-colors ${
              filterCat === "全部"
                ? "ba-accent-soft ba-accent-border ba-accent-text font-medium"
                : "border-[var(--border)] bg-[var(--bg)] text-[var(--muted)]"
            }`}
          >
            全部 ({items.length})
          </button>

          {categories.map((cat) => (
            <div
              key={cat.id}
              className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg border ${
                filterCat === cat.name
                  ? "ba-accent-soft ba-accent-border ba-accent-text"
                  : "border-[var(--border)] bg-[var(--bg)]"
              }`}
            >
              {renamingId === cat.id ? (
                <>
                  <input
                    autoFocus
                    value={renameText}
                    onChange={(e) => setRenameText(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === "Enter") handleRenameCategory(cat.id);
                      if (e.key === "Escape") setRenamingId(null);
                    }}
                    className="w-28 px-1.5 py-0.5 rounded border border-[var(--border)] bg-[var(--surface)] text-xs outline-none"
                  />
                  <button
                    type="button"
                    onClick={() => handleRenameCategory(cat.id)}
                    className="ba-accent-text hover:underline"
                  >
                    存
                  </button>
                  <button
                    type="button"
                    onClick={() => setRenamingId(null)}
                    className="text-[var(--muted)]"
                  >
                    ×
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => setFilterCat(cat.name)}
                    className="font-medium hover:ba-accent-text"
                  >
                    {cat.name} <span className="font-mono opacity-70">({cat.count})</span>
                  </button>
                  <button
                    type="button"
                    title="重命名分类"
                    onClick={() => {
                      setRenamingId(cat.id);
                      setRenameText(cat.name);
                    }}
                    className="text-[var(--muted)] hover:text-[var(--fg)] ml-0.5"
                  >
                    <Edit3 className="w-3 h-3" />
                  </button>
                  <button
                    type="button"
                    title="删除分类"
                    onClick={() => handleDeleteCategory(cat)}
                    className="text-[var(--muted)] hover:text-red-500"
                  >
                    <Trash2 className="w-3 h-3" />
                  </button>
                </>
              )}
            </div>
          ))}
        </div>
      </div>

      {/* Article List */}
      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
        {filteredItems.map((a) => (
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
                {a.externalUrl && (
                  <span className="text-[10px] font-mono px-1.5 py-0.5 rounded border border-[var(--border)] text-[var(--muted)]">
                    {a.sourceType === "wechat" ? "微信" : a.sourceType === "feishu" ? "飞书" : "外链"}
                  </span>
                )}
                <span className="text-sm font-semibold truncate">{a.title}</span>
              </div>
              <div className="text-xs font-mono text-[var(--muted)]">
                {formatDateShort(a.createdAt)} · {a.views} 阅 · ♥ {a.likes}
              </div>
            </div>
            <div className="flex items-center gap-2 shrink-0">
              {a.status === "published" && (
                <a
                  href={a.externalUrl?.trim() || `/articles/${a.id}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  title={a.externalUrl?.trim() ? "直接打开原文" : "前台查看"}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:ba-accent-text"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
              )}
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
