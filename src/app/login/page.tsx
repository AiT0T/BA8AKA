"use client";

import { Suspense, useState } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import { Lock, Radio } from "lucide-react";
import { useApp } from "@/components/ThemeProvider";

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { refreshAuth, toast } = useApp();
  const [username, setUsername] = useState("");
  const [password, setPassword] = useState("");
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError("");
    try {
      const res = await fetch("/api/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ username, password }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        await refreshAuth();
        toast("认证通过，欢迎回到 BA8AKA 控制台");
        const next = searchParams.get("next");
        router.push(next && next.startsWith("/admin") ? next : "/admin");
        router.refresh();
      } else {
        setError(data.error || "用户名或密码错误");
      }
    } catch {
      setError("网络请求失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[70vh] flex items-center justify-center fade-up">
      <div className="w-full max-w-sm bento-card rounded-3xl p-6 sm:p-8 space-y-6">
        <div className="space-y-2 text-center">
          <div className="w-12 h-12 rounded-2xl ba-accent-soft ba-accent-text border ba-accent-border mx-auto flex items-center justify-center">
            <Radio className="w-6 h-6" />
          </div>
          <div className="text-xs font-mono text-[var(--muted)]">STATION ACCESS CONTROL</div>
          <h1 className="text-xl font-bold">BA8AKA 控制台登录</h1>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[var(--muted)]">管理员账号</label>
            <input
              required
              autoFocus
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              placeholder="ADMIN_USERNAME"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm outline-none focus:ba-accent-border"
            />
          </div>

          <div className="space-y-1.5">
            <label className="text-xs font-mono text-[var(--muted)]">访问密码</label>
            <input
              required
              type="password"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="ADMIN_PASSWORD"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[var(--border)] bg-[var(--bg)] text-sm outline-none focus:ba-accent-border"
            />
          </div>

          {error && (
            <div className="text-xs text-red-500 bg-red-500/10 border border-red-500/20 rounded-xl px-3 py-2">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 rounded-xl text-xs font-semibold bg-[var(--fg)] text-[var(--bg)] hover:opacity-90 disabled:opacity-50 inline-flex items-center justify-center gap-2"
          >
            <Lock className="w-3.5 h-3.5" />
            <span>{loading ? "验证中..." : "解锁后台"}</span>
          </button>
        </form>
      </div>
    </div>
  );
}

export default function LoginPage() {
  return (
    <Suspense fallback={<div className="text-center text-xs text-[var(--muted)] py-20">加载中...</div>}>
      <LoginForm />
    </Suspense>
  );
}
