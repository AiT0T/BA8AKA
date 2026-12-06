"use client";

import { X } from "lucide-react";
import { useApp } from "./ThemeProvider";

export function QrModal() {
  const { qrOpen, setQrOpen, site } = useApp();
  if (!qrOpen) return null;

  const cards = [
    { key: "wechat", label: "微信", src: site?.qrcodes?.wechat, code: "WECHAT" },
    { key: "appreciation", label: "赞赏码", src: site?.qrcodes?.appreciation, code: "COFFEE" },
    { key: "mp", label: "公众号", src: site?.qrcodes?.officialAccount, code: "MP QR" },
  ];

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4">
      <div
        onClick={() => setQrOpen(false)}
        className="absolute inset-0 bg-black/55 backdrop-blur-xs"
      />
      <div className="relative z-10 w-full max-w-md rounded-2xl bg-[var(--bg)] border border-[var(--border)] p-6 shadow-2xl fade-up space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h3 className="font-semibold text-base">与 {site?.callsign || "BA8AKA"} 取得通联</h3>
            <p className="text-xs text-[var(--muted)] mt-0.5">
              可在后台「站点配置」上传你的微信、赞赏码与公众号二维码
            </p>
          </div>
          <button
            type="button"
            onClick={() => setQrOpen(false)}
            className="p-1.5 rounded-lg border border-[var(--border)] hover:bg-[var(--surface)]"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-3 gap-3">
          {cards.map((c) => (
            <div
              key={c.key}
              className="p-3 rounded-xl border border-[var(--border)] bg-[var(--surface)] text-center space-y-2"
            >
              {c.src ? (
                <img
                  src={c.src}
                  alt={c.label}
                  className="aspect-square w-full object-contain rounded-lg bg-white p-1"
                />
              ) : (
                <div className="aspect-square rounded-lg dot-grid border border-[var(--border)] flex items-center justify-center font-mono text-xs ba-accent-text">
                  {c.code}
                </div>
              )}
              <div className="text-xs font-medium">{c.label}</div>
            </div>
          ))}
        </div>

        {site?.author?.email && (
          <div className="text-xs text-[var(--muted)] pt-2 border-t border-[var(--border)]">
            Email：<a className="ba-accent-text underline" href={`mailto:${site.author.email}`}>{site.author.email}</a>
          </div>
        )}
      </div>
    </div>
  );
}
