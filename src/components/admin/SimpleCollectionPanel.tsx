"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { Check, Edit3, ExternalLink, Film, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { useApp } from "@/components/ThemeProvider";
import { UploadButton } from "./UploadButton";
import { VideoUploadButton } from "./VideoUploadButton";

interface VideoEntry {
  url: string;
  title?: string;
}

function parseVideosField(raw: string): VideoEntry[] {
  if (!raw?.trim()) return [];
  try {
    const parsed = JSON.parse(raw);
    if (Array.isArray(parsed)) {
      return parsed
        .filter((v) => v && typeof v.url === "string" && v.url.trim())
        .map((v) => ({ url: String(v.url).trim(), title: v.title ? String(v.title) : "" }));
    }
  } catch {
    // fallback: newline URLs
  }
  return raw
    .split(/\r?\n/)
    .map((s) => s.trim())
    .filter(Boolean)
    .map((url) => ({ url, title: "" }));
}

export interface FieldSpec {
  name: string;
  label: string;
  type?: "text" | "textarea" | "date" | "number" | "select" | "tags" | "image" | "images" | "videos" | "file";
  required?: boolean;
  placeholder?: string;
  accept?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string | number;
  suggestFromExisting?: boolean;
}

export interface CollectionPanelConfig {
  endpoint: string;
  title: string;
  subtitle: string;
  querySuffix?: string;
  fields: FieldSpec[];
  primaryKey: string;
  secondaryKey?: string;
  badgeKey?: string;
  approveToggle?: boolean;
  quickStatusCycle?: { field: string; values: string[]; labels: Record<string, string> };
  transformPayload?: (values: Record<string, string>) => Record<string, unknown>;
  toFormValues?: (item: Record<string, unknown>) => Record<string, string>;
}

export function SimpleCollectionPanel({ config }: { config: CollectionPanelConfig }) {
  const { toast } = useApp();
  const [items, setItems] = useState<Record<string, unknown>[]>([]);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const makeInitialForm = useCallback(() => {
    const obj: Record<string, string> = {};
    for (const f of config.fields) {
      obj[f.name] =
        f.defaultValue !== undefined
          ? String(f.defaultValue)
          : f.type === "date"
          ? new Date().toISOString().slice(0, 10)
          : f.type === "select" && f.options?.[0]
          ? f.options[0].value
          : "";
    }
    return obj;
  }, [config.fields]);

  const [form, setForm] = useState<Record<string, string>>(makeInitialForm);

  useEffect(() => {
    setEditingId(null);
    setForm(makeInitialForm());
  }, [makeInitialForm]);

  const load = useCallback(async () => {
    const res = await fetch(`${config.endpoint}${config.querySuffix || ""}`, {
      cache: "no-store",
    });
    const data = await res.json();
    if (data.success && Array.isArray(data.items)) {
      setItems(data.items);
    }
  }, [config.endpoint, config.querySuffix]);

  useEffect(() => {
    load();
  }, [load]);

  // Unique existing values per field for datalist autocomplete (e.g. bookmark categories)
  const suggestionsByField = useMemo(() => {
    const map: Record<string, string[]> = {};
    for (const f of config.fields) {
      if (!f.suggestFromExisting) continue;
      const set = new Set<string>();
      for (const item of items) {
        const val = item[f.name];
        if (typeof val === "string" && val.trim()) set.add(val.trim());
      }
      map[f.name] = Array.from(set);
    }
    return map;
  }, [config.fields, items]);

  const startEdit = (item: Record<string, unknown>) => {
    const id = String(item.id || "");
    if (!id) return;
    let nextForm: Record<string, string>;
    if (config.toFormValues) {
      nextForm = { ...makeInitialForm(), ...config.toFormValues(item) };
    } else {
      nextForm = makeInitialForm();
      for (const f of config.fields) {
        const val = item[f.name];
        if (Array.isArray(val)) {
          nextForm[f.name] =
            f.type === "videos"
              ? JSON.stringify(val)
              : f.type === "images"
              ? val.join("\n")
              : val.join(", ");
        } else if (val !== undefined && val !== null) {
          nextForm[f.name] = String(val);
        } else {
          nextForm[f.name] = "";
        }
      }
    }
    setEditingId(id);
    setForm(nextForm);
    window.scrollTo({ top: 0, behavior: "smooth" });
  };

  const cancelEdit = () => {
    setEditingId(null);
    setForm(makeInitialForm());
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      let payload: Record<string, unknown>;
      if (config.transformPayload) {
        payload = config.transformPayload(form);
      } else {
        payload = {};
        for (const f of config.fields) {
          const val = form[f.name] ?? "";
          if (f.type === "tags") {
            payload[f.name] = val
              .split(/[,，]/)
              .map((s) => s.trim())
              .filter(Boolean);
          } else if (f.type === "images") {
            payload[f.name] = val
              .split(/\r?\n/)
              .map((s) => s.trim())
              .filter(Boolean);
          } else if (f.type === "videos") {
            payload[f.name] = parseVideosField(val);
          } else if (f.type === "number") {
            payload[f.name] = val === "" ? undefined : Number(val);
          } else {
            payload[f.name] = val;
          }
        }
      }

      const isEdit = Boolean(editingId);
      const res = await fetch(config.endpoint, {
        method: isEdit ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(isEdit ? { ...payload, id: editingId } : payload),
      });
      const data = await res.json();
      if (data.success) {
        toast(isEdit ? "记录已更新" : "添加成功");
        setEditingId(null);
        setForm(makeInitialForm());
        await load();
      } else {
        toast(data.error || (isEdit ? "更新失败" : "添加失败"));
      }
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async (id: string) => {
    if (!confirm("确认删除这条记录？")) return;
    await fetch(`${config.endpoint}?id=${encodeURIComponent(id)}`, {
      method: "DELETE",
    });
    if (editingId === id) cancelEdit();
    toast("已删除");
    await load();
  };

  const handleToggleApprove = async (item: Record<string, unknown>) => {
    const res = await fetch(config.endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, isApproved: !item.isApproved }),
    });
    const data = await res.json();
    if (data.success) {
      toast(item.isApproved ? "已取消展示" : "已审核通过并展示");
      await load();
    }
  };

  const handleCycleStatus = async (item: Record<string, unknown>) => {
    const cycle = config.quickStatusCycle;
    if (!cycle) return;
    const cur = String(item[cycle.field] || cycle.values[0]);
    const idx = cycle.values.indexOf(cur);
    const nextVal = cycle.values[(idx + 1) % cycle.values.length];
    const res = await fetch(config.endpoint, {
      method: "PUT",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ id: item.id, [cycle.field]: nextVal }),
    });
    const data = await res.json();
    if (data.success) {
      toast(`状态已切换为：${cycle.labels[nextVal] || nextVal}`);
      await load();
    }
  };

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-lg font-bold">
          {config.title} ({items.length})
        </h2>
        <p className="text-xs text-[var(--muted)]">{config.subtitle}</p>
      </div>

      <form
        onSubmit={handleSubmit}
        className={`bento-card rounded-2xl p-4 space-y-3 text-xs ${
          editingId ? "ba-accent-border" : ""
        }`}
      >
        <div className="flex items-center justify-between">
          <span className="font-mono ba-accent-text font-semibold">
            {editingId ? "正在编辑记录" : "新增记录"}
          </span>
          {editingId && (
            <button
              type="button"
              onClick={cancelEdit}
              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-[var(--border)] text-[var(--muted)] hover:text-[var(--fg)]"
            >
              <X className="w-3.5 h-3.5" /> 取消编辑
            </button>
          )}
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          {config.fields.map((f) => {
            const spanFull =
              f.type === "textarea" ||
              f.type === "image" ||
              f.type === "file" ||
              f.type === "images" ||
              f.type === "videos";
            const listId = f.suggestFromExisting ? `dl-${config.endpoint}-${f.name}` : undefined;
            return (
              <div key={f.name} className={spanFull ? "sm:col-span-2 space-y-1" : "space-y-1"}>
                <label className="text-[var(--muted)] block">
                  {f.label} {f.required ? "*" : ""}
                </label>
                {f.type === "textarea" ? (
                  <textarea
                    rows={3}
                    required={f.required}
                    placeholder={f.placeholder}
                    value={form[f.name] || ""}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] outline-none focus:ba-accent-border"
                  />
                ) : f.type === "select" ? (
                  <select
                    value={form[f.name] || ""}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] outline-none"
                  >
                    {f.options?.map((o) => (
                      <option key={o.value} value={o.value}>
                        {o.label}
                      </option>
                    ))}
                  </select>
                ) : f.type === "file" ? (
                  <div className="flex items-center gap-2">
                    <input
                      required={f.required}
                      placeholder={f.placeholder || "上传文件后自动填入或粘贴文件 URL"}
                      value={form[f.name] || ""}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono text-xs"
                    />
                    <UploadButton
                      folder="resources"
                      accept={
                        f.accept ||
                        ".pdf,.doc,.docx,.xls,.xlsx,.csv,.ppt,.pptx,.txt,.md,.zip,.rar,.7z,.tar,.gz,.jpg,.jpeg,.png,.webp,.gif"
                      }
                      label="上传文件"
                      onFileSelected={(file) => {
                        const ext = file.name.split(".").pop()?.toLowerCase() || "";
                        const sizeMb =
                          file.size >= 1024 * 1024
                            ? `${(file.size / (1024 * 1024)).toFixed(2)} MB`
                            : `${Math.max(1, Math.round(file.size / 1024))} KB`;
                        const baseTitle = file.name.replace(/\.[^.]+$/, "");
                        setForm((p) => ({
                          ...p,
                          downloadName: p.downloadName?.trim() ? p.downloadName : file.name,
                          fileExt: ext || p.fileExt || "",
                          sizeLabel: sizeMb,
                          title: p.title?.trim() ? p.title : baseTitle,
                        }));
                      }}
                      onUploaded={(url) => setForm((p) => ({ ...p, [f.name]: url }))}
                    />
                  </div>
                ) : f.type === "image" ? (
                  <div className="flex items-center gap-2">
                    <input
                      placeholder={f.placeholder || "图片 URL（可选）"}
                      value={form[f.name] || ""}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                      className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
                    />
                    <UploadButton
                      folder="media"
                      label="上传图片"
                      onUploaded={(url) => setForm((p) => ({ ...p, [f.name]: url }))}
                    />
                  </div>
                ) : f.type === "images" ? (
                  <div className="space-y-2">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--muted)]">
                        每行一个图片 URL（编辑已有游记时保留全部多图）
                      </span>
                      <UploadButton
                        folder="media"
                        label="追加上传图片"
                        onUploaded={(url) =>
                          setForm((p) => ({
                            ...p,
                            [f.name]: p[f.name]?.trim() ? `${p[f.name].trim()}\n${url}` : url,
                          }))
                        }
                      />
                    </div>
                    <textarea
                      rows={3}
                      placeholder="https://..."
                      value={form[f.name] || ""}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] outline-none focus:ba-accent-border"
                    />
                  </div>
                ) : f.type === "videos" ? (
                  <VideosFieldEditor
                    value={form[f.name] || ""}
                    folder={config.endpoint.replace(/^\/api\//, "") || "travels"}
                    onChange={(next) => setForm((p) => ({ ...p, [f.name]: next }))}
                  />
                ) : (
                  <>
                    <input
                      type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                      required={f.required}
                      list={listId}
                      placeholder={f.placeholder}
                      value={form[f.name] || ""}
                      onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                      className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] outline-none focus:ba-accent-border"
                    />
                    {listId && suggestionsByField[f.name]?.length > 0 && (
                      <datalist id={listId}>
                        {suggestionsByField[f.name].map((s) => (
                          <option key={s} value={s} />
                        ))}
                      </datalist>
                    )}
                  </>
                )}
              </div>
            );
          })}
        </div>

        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)]"
        >
          {editingId ? <Save className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          {saving ? "保存中..." : editingId ? "保存修改" : "添加"}
        </button>
      </form>

      <div className="rounded-2xl border border-[var(--border)] bg-[var(--surface)] divide-y divide-[var(--border)] overflow-hidden">
        {items.length > 0 ? (
          items.map((item) => {
            const id = String(item.id || "");
            const primary = String(item[config.primaryKey] || "未命名");
            const secondary = config.secondaryKey ? String(item[config.secondaryKey] || "") : "";
            const rawBadge = config.badgeKey ? String(item[config.badgeKey] || "") : "";
            const badge =
              config.quickStatusCycle && config.badgeKey === config.quickStatusCycle.field
                ? config.quickStatusCycle.labels[rawBadge] || rawBadge
                : rawBadge;
            return (
              <div
                key={id}
                className={`p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                  editingId === id ? "ba-accent-soft" : ""
                }`}
              >
                <div className="min-w-0 space-y-1">
                  <div className="flex items-center gap-2 flex-wrap">
                    {badge && (
                      <span className="text-[11px] font-mono px-2 py-0.5 rounded ba-accent-soft ba-accent-text">
                        {badge}
                      </span>
                    )}
                    {config.approveToggle && (
                      <span
                        className={`text-[11px] font-mono px-2 py-0.5 rounded border ${
                          item.isApproved
                            ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-500"
                            : "border-amber-500/30 bg-amber-500/10 text-amber-500"
                        }`}
                      >
                        {item.isApproved ? "已通过" : "待审核"}
                      </span>
                    )}
                    <span className="text-sm font-semibold truncate">{primary}</span>
                  </div>
                  {secondary && (
                    <p className="text-xs text-[var(--muted)] line-clamp-1">{secondary}</p>
                  )}
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  {config.quickStatusCycle && (
                    <button
                      type="button"
                      onClick={() => handleCycleStatus(item)}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs inline-flex items-center gap-1 hover:ba-accent-border"
                    >
                      <RefreshCw className="w-3 h-3" /> 切状态
                    </button>
                  )}
                  {config.approveToggle && (
                    <button
                      type="button"
                      onClick={() => handleToggleApprove(item)}
                      className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs inline-flex items-center gap-1 hover:ba-accent-border"
                    >
                      <Check className="w-3.5 h-3.5" />
                      {item.isApproved ? "下架" : "通过"}
                    </button>
                  )}
                  <button
                    type="button"
                    onClick={() => startEdit(item)}
                    className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] text-xs inline-flex items-center gap-1 hover:ba-accent-border"
                  >
                    <Edit3 className="w-3.5 h-3.5" /> 编辑
                  </button>
                  <button
                    type="button"
                    onClick={() => handleDelete(id)}
                    className="p-1.5 rounded-lg border border-[var(--border)] text-red-500 hover:bg-red-500/10"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            );
          })
        ) : (
          <div className="p-8 text-center text-xs text-[var(--muted)]">暂无记录</div>
        )}
      </div>
    </div>
  );
}

function VideosFieldEditor({
  value,
  folder,
  onChange,
}: {
  value: string;
  folder: string;
  onChange: (nextJson: string) => void;
}) {
  const [manualUrl, setManualUrl] = useState("");
  const videos = useMemo(() => parseVideosField(value), [value]);

  const commit = (next: VideoEntry[]) => {
    onChange(next.length > 0 ? JSON.stringify(next) : "");
  };

  const addManual = () => {
    const url = manualUrl.trim();
    if (!url) return;
    commit([...videos, { url, title: "" }]);
    setManualUrl("");
  };

  return (
    <div className="space-y-2.5 p-3 rounded-xl border border-[var(--border)] bg-[var(--bg)]/50">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <span className="text-[11px] text-[var(--muted)]">
          浏览器直传阿里云 OSS 分片通道（不经过服务器带宽，单视频最大支持 2GB，支持 MP4/MOV/WebM/MKV）
        </span>
      </div>

      <VideoUploadButton
        folder={folder}
        label="选择并直传视频到 OSS（最大 2GB）"
        onUploaded={(v) => commit([...videos, v])}
      />

      <div className="flex items-center gap-2">
        <input
          value={manualUrl}
          onChange={(e) => setManualUrl(e.target.value)}
          placeholder="或手动粘贴已有视频直链 https://..."
          className="flex-1 px-3 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] font-mono text-[11px] outline-none focus:ba-accent-border"
        />
        <button
          type="button"
          onClick={addManual}
          className="px-2.5 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--surface)] hover:ba-accent-border text-[11px] shrink-0"
        >
          添加链接
        </button>
      </div>

      {videos.length > 0 && (
        <div className="space-y-2 pt-1">
          {videos.map((v, idx) => (
            <div
              key={`${v.url}-${idx}`}
              className="p-2.5 rounded-xl border border-[var(--border)] bg-[var(--surface)] flex flex-col sm:flex-row sm:items-center gap-2"
            >
              <Film className="w-4 h-4 ba-accent-text shrink-0 hidden sm:block" />
              <div className="flex-1 min-w-0 space-y-1">
                <input
                  value={v.title || ""}
                  onChange={(e) => {
                    const next = videos.map((item, i) =>
                      i === idx ? { ...item, title: e.target.value } : item
                    );
                    commit(next);
                  }}
                  placeholder={`视频 ${idx + 1} 标题（可选）`}
                  className="w-full px-2 py-1 rounded border border-[var(--border)] bg-[var(--bg)] text-xs outline-none focus:ba-accent-border"
                />
                <div className="text-[11px] font-mono text-[var(--muted)] truncate">{v.url}</div>
              </div>
              <div className="flex items-center gap-1.5 shrink-0">
                <a
                  href={v.url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="p-1.5 rounded-lg border border-[var(--border)] hover:ba-accent-border"
                  title="新窗口打开视频"
                >
                  <ExternalLink className="w-3.5 h-3.5" />
                </a>
                <button
                  type="button"
                  onClick={() => commit(videos.filter((_, i) => i !== idx))}
                  className="p-1.5 rounded-lg border border-[var(--border)] text-red-500 hover:bg-red-500/10"
                  title="移除此视频"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
