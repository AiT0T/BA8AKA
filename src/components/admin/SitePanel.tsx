"use client";

import { useEffect, useState } from "react";
import { Plus, Save, Trash2 } from "lucide-react";
import type { SiteConfig } from "@/types/content";
import { useApp } from "@/components/ThemeProvider";
import { UploadButton } from "./UploadButton";

export function SitePanel() {
  const { setSite, toast } = useApp();
  const [form, setForm] = useState<SiteConfig | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    fetch("/api/site", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => {
        if (d.success) setForm(d.site);
      });
  }, []);

  if (!form) return <div className="text-xs text-[var(--muted)]">加载站点配置...</div>;

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    try {
      const res = await fetch("/api/site", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const data = await res.json();
      if (data.success) {
        setSite(data.site);
        toast("站点配置已保存");
      } else {
        toast(data.error || "保存失败");
      }
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSave} className="space-y-6">
      <div className="flex items-center justify-between">
        <div>
          <h2 className="text-lg font-bold">站点与呼号配置</h2>
          <p className="text-xs text-[var(--muted)]">
            控制首页 Hero、STATION TELEMETRY 建站时间、ICP 备案、二维码与社交外链
          </p>
        </div>
        <button
          type="submit"
          disabled={saving}
          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 disabled:opacity-50"
        >
          <Save className="w-3.5 h-3.5" /> {saving ? "保存中..." : "保存配置"}
        </button>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
        <div className="bento-card rounded-2xl p-4 space-y-3">
          <div className="font-mono font-semibold ba-accent-text">基本信息</div>
          <label className="block space-y-1">
            <span className="text-[var(--muted)]">网站标题</span>
            <input
              value={form.title}
              onChange={(e) => setForm({ ...form, title: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">无线电呼号 (CW 发声)</span>
              <input
                value={form.callsign}
                onChange={(e) => setForm({ ...form, callsign: e.target.value.toUpperCase() })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">分区标签</span>
              <input
                value={form.zoneLabel}
                onChange={(e) => setForm({ ...form, zoneLabel: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[var(--muted)]">首页主标语 (Headline)</span>
            <input
              value={form.headline}
              onChange={(e) => setForm({ ...form, headline: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>
          <label className="block space-y-1">
            <span className="text-[var(--muted)]">首页状态胶囊文案</span>
            <input
              value={form.subtitle}
              onChange={(e) => setForm({ ...form, subtitle: e.target.value })}
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">GitHub 用户名</span>
              <input
                value={form.githubUsername}
                onChange={(e) => setForm({ ...form, githubUsername: e.target.value })}
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">建站日期 (计算运行天数)</span>
              <input
                type="date"
                value={(form.createdAt || "").slice(0, 10)}
                onChange={(e) =>
                  setForm({
                    ...form,
                    createdAt: new Date(e.target.value).toISOString(),
                  })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)] font-mono"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[var(--muted)]">ICP 备案号（留空则不显示）</span>
            <input
              value={form.icp || ""}
              onChange={(e) => setForm({ ...form, icp: e.target.value })}
              placeholder="例如：蜀ICP备2025XXXXXX号-1"
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>
        </div>

        <div className="bento-card rounded-2xl p-4 space-y-3">
          <div className="font-mono font-semibold ba-accent-text">作者与二维码</div>
          <div className="grid grid-cols-2 gap-2">
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">作者昵称</span>
              <input
                value={form.author.name}
                onChange={(e) =>
                  setForm({ ...form, author: { ...form.author, name: e.target.value } })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
              />
            </label>
            <label className="block space-y-1">
              <span className="text-[var(--muted)]">联系邮箱</span>
              <input
                value={form.author.email || ""}
                onChange={(e) =>
                  setForm({ ...form, author: { ...form.author, email: e.target.value } })
                }
                className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
              />
            </label>
          </div>
          <label className="block space-y-1">
            <span className="text-[var(--muted)]">身份标签（如 数字游民）</span>
            <input
              value={form.author.bio}
              onChange={(e) =>
                setForm({ ...form, author: { ...form.author, bio: e.target.value } })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>

          <label className="block space-y-1">
            <span className="text-[var(--muted)]">个人详细介绍（首页 Hero 展示）</span>
            <textarea
              rows={3}
              value={form.author.description || ""}
              onChange={(e) =>
                setForm({
                  ...form,
                  author: { ...form.author, description: e.target.value },
                })
              }
              className="w-full px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
            />
          </label>

          <div className="space-y-1">
            <span className="text-[var(--muted)]">作者头像</span>
            <div className="flex items-center gap-2">
              <input
                value={form.author.avatar || ""}
                onChange={(e) =>
                  setForm({ ...form, author: { ...form.author, avatar: e.target.value } })
                }
                placeholder="头像 URL 或点击上传"
                className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
              />
              <UploadButton
                folder="site"
                label="上传头像"
                onUploaded={(url) =>
                  setForm((prev) =>
                    prev ? { ...prev, author: { ...prev.author, avatar: url } } : prev
                  )
                }
              />
            </div>
          </div>

          {(
            [
              { key: "wechat", label: "微信二维码" },
              { key: "appreciation", label: "赞赏码" },
              { key: "officialAccount", label: "公众号二维码" },
            ] as const
          ).map((qr) => (
            <div key={qr.key} className="space-y-1">
              <span className="text-[var(--muted)]">{qr.label}</span>
              <div className="flex items-center gap-2">
                <input
                  value={form.qrcodes[qr.key] || ""}
                  onChange={(e) =>
                    setForm({
                      ...form,
                      qrcodes: { ...form.qrcodes, [qr.key]: e.target.value },
                    })
                  }
                  placeholder="图片 URL 或点击右侧上传"
                  className="flex-1 px-3 py-2 rounded-xl border border-[var(--border)] bg-[var(--bg)]"
                />
                <UploadButton
                  folder="site"
                  label="上传"
                  onUploaded={(url) =>
                    setForm((prev) =>
                      prev ? { ...prev, qrcodes: { ...prev.qrcodes, [qr.key]: url } } : prev
                    )
                  }
                />
              </div>
            </div>
          ))}

          <div className="pt-2 space-y-2 border-t border-[var(--border)]">
            <div className="flex items-center justify-between">
              <span className="text-[var(--muted)] font-mono">社交外链</span>
              <button
                type="button"
                onClick={() =>
                  setForm({
                    ...form,
                    socialLinks: [
                      ...form.socialLinks,
                      { id: `s-${Date.now()}`, name: "新链接", url: "https://", handle: "" },
                    ],
                  })
                }
                className="inline-flex items-center gap-1 ba-accent-text hover:underline"
              >
                <Plus className="w-3.5 h-3.5" /> 添加
              </button>
            </div>
            {form.socialLinks.map((link, idx) => (
              <div key={link.id} className="flex items-center gap-1.5">
                <input
                  value={link.name}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...next[idx], name: e.target.value };
                    setForm({ ...form, socialLinks: next });
                  }}
                  placeholder="名称"
                  className="w-24 px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
                />
                <input
                  value={link.url}
                  onChange={(e) => {
                    const next = [...form.socialLinks];
                    next[idx] = { ...next[idx], url: e.target.value };
                    setForm({ ...form, socialLinks: next });
                  }}
                  placeholder="URL"
                  className="flex-1 px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)]"
                />
                <button
                  type="button"
                  onClick={() =>
                    setForm({
                      ...form,
                      socialLinks: form.socialLinks.filter((_, i) => i !== idx),
                    })
                  }
                  className="p-1.5 text-red-500 hover:bg-red-500/10 rounded-lg"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </div>
      </div>
    </form>
  );
}
