"use client";

import { useCallback, useEffect, useState } from "react";
import { Check, Edit3, Plus, Save, Trash2, X } from "lucide-react";
import { useApp } from "@/components/ThemeProvider";
import { UploadButton } from "./UploadButton";

export interface FieldSpec {
  name: string;
  label: string;
  type?: "text" | "textarea" | "date" | "number" | "select" | "tags" | "image";
  required?: boolean;
  placeholder?: string;
  options?: { value: string; label: string }[];
  defaultValue?: string | number;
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
          nextForm[f.name] = val.join(", ");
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
            const spanFull = f.type === "textarea" || f.type === "image";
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
                ) : (
                  <input
                    type={f.type === "number" ? "number" : f.type === "date" ? "date" : "text"}
                    required={f.required}
                    placeholder={f.placeholder}
                    value={form[f.name] || ""}
                    onChange={(e) => setForm({ ...form, [f.name]: e.target.value })}
                    className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] outline-none focus:ba-accent-border"
                  />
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
            const badge = config.badgeKey ? String(item[config.badgeKey] || "") : "";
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
