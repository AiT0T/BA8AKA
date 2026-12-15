"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  Download,
  LogOut,
  Menu,
  Radio,
  UploadCloud,
  X,
} from "lucide-react";
import { useApp } from "@/components/ThemeProvider";
import { SitePanel } from "@/components/admin/SitePanel";
import { ArticlesPanel } from "@/components/admin/ArticlesPanel";
import { PhotosPanel } from "@/components/admin/PhotosPanel";
import {
  SimpleCollectionPanel,
  type CollectionPanelConfig,
} from "@/components/admin/SimpleCollectionPanel";

type AdminSection =
  | "site"
  | "articles"
  | "photos"
  | "inspirations"
  | "projects"
  | "stacks"
  | "travels"
  | "fitness"
  | "workspace"
  | "timeline"
  | "bookmarks"
  | "friends"
  | "resources"
  | "todos"
  | "requirements";

const MENU: { id: AdminSection; label: string; group: string }[] = [
  { id: "site", label: "站点与呼号配置", group: "核心" },
  { id: "articles", label: "文章管理", group: "内容" },
  { id: "inspirations", label: "灵感短波 / B站", group: "内容" },
  { id: "resources", label: "资料库管理", group: "内容" },
  { id: "photos", label: "生活相册（照片 / 视频）", group: "生活" },
  { id: "travels", label: "旅行记录", group: "生活" },
  { id: "fitness", label: "健康记录", group: "生活" },
  { id: "workspace", label: "工作空间 (EDC)", group: "生活" },
  { id: "timeline", label: "时间笔记", group: "生活" },
  { id: "projects", label: "项目与 Demo", group: "作品" },
  { id: "stacks", label: "技术栈", group: "作品" },
  { id: "bookmarks", label: "书签导航", group: "连接" },
  { id: "friends", label: "友链管理 & 审核", group: "连接" },
  { id: "todos", label: "私人待办 (仅管理员)", group: "私人" },
  { id: "requirements", label: "项目需求 (仅管理员)", group: "私人" },
];

const PANEL_CONFIGS: Record<
  Exclude<AdminSection, "site" | "articles" | "photos">,
  CollectionPanelConfig
> = {
  inspirations: {
    endpoint: "/api/inspirations",
    title: "灵感短波管理",
    subtitle: "支持文字动态、标签、配图与 B 站 BV 视频嵌入",
    primaryKey: "title",
    secondaryKey: "content",
    fields: [
      { name: "title", label: "标题", required: true, placeholder: "一句话概括灵感" },
      { name: "tags", label: "标签（逗号分隔）", type: "tags", placeholder: "设计, 前端, 无线电" },
      { name: "content", label: "正文", type: "textarea", required: true },
      { name: "bvid", label: "B 站链接或 BV 号（可选）", placeholder: "粘贴 B 站链接或 BV1GJ411x7h7" },
      { name: "biliTitle", label: "B 站视频标题（可选）", placeholder: "留空将尝试自动获取视频标题与封面" },
      { name: "biliCover", label: "B 站封面图（可选，建议上传或贴链接）", type: "image" },
      { name: "imageUrl", label: "配图（可选）", type: "image" },
    ],
    toFormValues: (item) => {
      const bili = item.bilibili as { bvid?: string; title?: string; cover?: string } | undefined;
      const imgs = Array.isArray(item.images) ? item.images : [];
      return {
        title: String(item.title || ""),
        content: String(item.content || ""),
        tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
        bvid: bili?.bvid || "",
        biliTitle: bili?.title || "",
        biliCover: bili?.cover || "",
        imageUrl: imgs[0] ? String(imgs[0]) : "",
      };
    },
    transformPayload: (v) => {
      const rawBvid = (v.bvid || "").trim();
      const bvidMatch = rawBvid.match(/BV[0-9A-Za-z]+/i);
      const cleanBvid = bvidMatch ? bvidMatch[0] : rawBvid;
      return {
        title: v.title,
        content: v.content,
        tags: (v.tags || "")
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
        images: v.imageUrl ? [v.imageUrl] : [],
        links: [],
        bilibili: cleanBvid
          ? {
              bvid: cleanBvid,
              title: v.biliTitle?.trim() || undefined,
              cover: v.biliCover?.trim() || undefined,
              page: 1,
            }
          : undefined,
        status: "published",
      };
    },
  },
  projects: {
    endpoint: "/api/projects",
    title: "项目与 Demo 管理",
    subtitle: "统一展示在「作品」频道与首页 Bento 卡片",
    primaryKey: "title",
    secondaryKey: "description",
    badgeKey: "type",
    fields: [
      { name: "title", label: "名称", required: true },
      {
        name: "type",
        label: "类型",
        type: "select",
        options: [
          { value: "project", label: "项目 (Project)" },
          { value: "demo", label: "交互 Demo" },
        ],
      },
      {
        name: "status",
        label: "状态",
        type: "select",
        options: [
          { value: "completed", label: "已上线" },
          { value: "in-progress", label: "进行中" },
          { value: "planned", label: "计划中" },
        ],
      },
      { name: "tags", label: "技术标签（逗号分隔）", type: "tags", placeholder: "Next.js, TypeScript" },
      { name: "url", label: "访问链接（可选）", placeholder: "https:// 或 /life" },
      { name: "github", label: "GitHub 链接（可选）", placeholder: "https://github.com/..." },
      { name: "cover", label: "主封面图（可选）", type: "image" },
      { name: "images", label: "项目多张截图（可选，每行一个 URL）", type: "images" },
      { name: "description", label: "项目描述", type: "textarea", required: true },
    ],
  },
  stacks: {
    endpoint: "/api/stacks",
    title: "技术栈管理",
    subtitle: "展示在「作品」页面底部的 Toolbelt 矩阵",
    primaryKey: "name",
    secondaryKey: "role",
    badgeKey: "category",
    fields: [
      { name: "name", label: "技术名称", required: true, placeholder: "例如 Next.js 15" },
      { name: "category", label: "分类", required: true, placeholder: "框架 / 语言 / 运维" },
      { name: "role", label: "用途说明", required: true, placeholder: "App Router 全栈开发" },
      { name: "url", label: "官网链接（可选）", placeholder: "https://..." },
    ],
  },
  travels: {
    endpoint: "/api/travels",
    title: "旅行记录管理",
    subtitle: "目的地、日期、天气、同行人员、花费、多图、2GB 大视频直传与游记心得",
    primaryKey: "title",
    secondaryKey: "destination",
    badgeKey: "date",
    fields: [
      { name: "title", label: "标题", required: true },
      { name: "destination", label: "目的地", required: true, placeholder: "四川 · 松潘" },
      { name: "date", label: "出发日期", type: "date", required: true },
      { name: "weather", label: "天气", placeholder: "晴天 / 多云" },
      { name: "transportation", label: "交通方式", placeholder: "自驾 / 火车 / 飞机" },
      { name: "companions", label: "同行人员（可选）", placeholder: "妻子、儿子" },
      { name: "cost", label: "花费 元（可选）", type: "number" },
      { name: "rating", label: "评分 (1-5)", type: "number", defaultValue: 5 },
      { name: "tags", label: "标签（逗号分隔）", type: "tags", placeholder: "川西, 亲子, 旅行" },
      { name: "images", label: "游记配图（支持多张）", type: "images" },
      { name: "videos", label: "游记视频（支持多段，单视频最大 2GB OSS 直传）", type: "videos" },
      { name: "description", label: "旅行心得", type: "textarea", required: true },
    ],
    toFormValues: (item) => ({
      title: String(item.title || ""),
      destination: String(item.destination || ""),
      date: String(item.date || ""),
      weather: String(item.weather || ""),
      transportation: String(item.transportation || ""),
      companions: String(item.companions || ""),
      cost: item.cost !== undefined && item.cost !== null ? String(item.cost) : "",
      rating: String(item.rating ?? 5),
      tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
      images: Array.isArray(item.images) ? item.images.join("\n") : "",
      videos: Array.isArray(item.videos) && item.videos.length > 0 ? JSON.stringify(item.videos) : "",
      description: String(item.description || ""),
    }),
    transformPayload: (v) => {
      let videos: { url: string; title?: string }[] = [];
      if (v.videos?.trim()) {
        try {
          const parsed = JSON.parse(v.videos);
          if (Array.isArray(parsed)) videos = parsed;
        } catch {
          videos = [];
        }
      }
      return {
        title: v.title,
        destination: v.destination,
        date: v.date,
        weather: v.weather,
        transportation: v.transportation,
        companions: v.companions,
        cost: v.cost ? Number(v.cost) : undefined,
        rating: Number(v.rating) || 5,
        tags: (v.tags || "")
          .split(/[,，]/)
          .map((s) => s.trim())
          .filter(Boolean),
        images: (v.images || "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        videos,
        description: v.description,
      };
    },
  },
  fitness: {
    endpoint: "/api/fitness",
    title: "健康记录管理",
    subtitle: "按月自动分组统计记录条数、时长与跑量（支持配图与视频）",
    primaryKey: "title",
    secondaryKey: "description",
    badgeKey: "date",
    fields: [
      { name: "title", label: "记录标题", required: true, placeholder: "久违的乒乓球 / 夜跑 6km" },
      { name: "date", label: "日期", type: "date", required: true },
      { name: "type", label: "类型", defaultValue: "运动", placeholder: "运动 / 乒乓球 / 跑步 / 康复", suggestFromExisting: true },
      { name: "distanceKm", label: "距离 km（可选）", type: "number" },
      { name: "durationMin", label: "时长 分钟（可选）", type: "number" },
      { name: "images", label: "配图（可选，支持多张）", type: "images" },
      { name: "videos", label: "运动视频（可选，最大 2GB OSS 直传）", type: "videos" },
      { name: "description", label: "复盘备注", type: "textarea", required: true },
    ],
    toFormValues: (item) => ({
      title: String(item.title || ""),
      date: String(item.date || ""),
      type: String(item.type || "运动"),
      distanceKm: item.distanceKm !== undefined && item.distanceKm !== null ? String(item.distanceKm) : "",
      durationMin: item.durationMin !== undefined && item.durationMin !== null ? String(item.durationMin) : "",
      images: Array.isArray(item.images) ? item.images.join("\n") : "",
      videos: Array.isArray(item.videos) && item.videos.length > 0 ? JSON.stringify(item.videos) : "",
      description: String(item.description || ""),
    }),
    transformPayload: (v) => {
      let videos: { url: string; title?: string }[] = [];
      if (v.videos?.trim()) {
        try {
          const parsed = JSON.parse(v.videos);
          if (Array.isArray(parsed)) videos = parsed;
        } catch {
          videos = [];
        }
      }
      return {
        title: v.title,
        date: v.date,
        type: v.type || "运动",
        distanceKm: v.distanceKm ? Number(v.distanceKm) : undefined,
        durationMin: v.durationMin ? Number(v.durationMin) : undefined,
        images: (v.images || "")
          .split(/\r?\n/)
          .map((s) => s.trim())
          .filter(Boolean),
        videos,
        description: v.description,
      };
    },
  },
  workspace: {
    endpoint: "/api/workspace",
    title: "工作空间 / EDC 装备",
    subtitle: "电脑、键盘、摄影器材、无线电设备清单",
    primaryKey: "name",
    secondaryKey: "specs",
    badgeKey: "category",
    fields: [
      { name: "category", label: "来源 / 分组", required: true, placeholder: "淘宝 / 京东 / 拼多多 / 无线电角落", suggestFromExisting: true },
      { name: "name", label: "装备名称", required: true },
      { name: "specs", label: "规格参数", required: true },
      { name: "link", label: "参考链接（可选）" },
      { name: "note", label: "使用体验（可选）" },
    ],
  },
  timeline: {
    endpoint: "/api/timeline",
    title: "时间笔记管理",
    subtitle: "记录重要人生节点与项目里程碑（精确到年月日）",
    primaryKey: "title",
    secondaryKey: "description",
    badgeKey: "year",
    fields: [
      { name: "year", label: "年份", type: "number", required: true, defaultValue: new Date().getFullYear() },
      { name: "month", label: "月份 (1-12)", type: "number", required: true, defaultValue: new Date().getMonth() + 1 },
      { name: "day", label: "日期 (1-31，可选)", type: "number" },
      { name: "title", label: "事件标题", required: true },
      { name: "location", label: "地点（可选）", placeholder: "成都" },
      { name: "description", label: "详细描述", type: "textarea", required: true },
    ],
  },
  bookmarks: {
    endpoint: "/api/bookmarks",
    title: "书签导航管理",
    subtitle: "支持自动联想已有分类并自动生成 /api/rss?type=bookmarks",
    primaryKey: "title",
    secondaryKey: "url",
    badgeKey: "category",
    fields: [
      { name: "title", label: "网站名称", required: true },
      { name: "url", label: "网址", required: true, placeholder: "https://..." },
      { name: "category", label: "分类", required: true, placeholder: "开发文档 / 设计灵感 / 无线电", suggestFromExisting: true },
      { name: "description", label: "简介", required: true },
    ],
  },
  friends: {
    endpoint: "/api/friends",
    querySuffix: "?all=1",
    title: "友链管理与审核",
    subtitle: "访客自助申请的友链默认待审核，点击「通过」后在前台展示",
    primaryKey: "name",
    secondaryKey: "url",
    badgeKey: "tag",
    approveToggle: true,
    fields: [
      { name: "name", label: "名称 / 呼号", required: true },
      { name: "url", label: "链接", required: true, placeholder: "https://..." },
      { name: "role", label: "角色 / 头衔", defaultValue: "朋友" },
      { name: "tag", label: "徽章标签", defaultValue: "HAM" },
      { name: "description", label: "简介", type: "textarea" },
    ],
  },
  todos: {
    endpoint: "/api/todos",
    title: "私人待办事项（严格鉴权）",
    subtitle: "仅管理员登录可读写，支持一键切换状态",
    primaryKey: "title",
    secondaryKey: "description",
    badgeKey: "status",
    quickStatusCycle: {
      field: "status",
      values: ["todo", "in-progress", "done"],
      labels: { todo: "待办", "in-progress": "进行中", done: "已完成" },
    },
    fields: [
      { name: "title", label: "任务标题", required: true },
      {
        name: "status",
        label: "状态",
        type: "select",
        options: [
          { value: "todo", label: "待办" },
          { value: "in-progress", label: "进行中" },
          { value: "done", label: "已完成" },
        ],
      },
      {
        name: "priority",
        label: "优先级",
        type: "select",
        options: [
          { value: "medium", label: "中" },
          { value: "high", label: "高" },
          { value: "low", label: "低" },
        ],
      },
      { name: "dueDate", label: "截止日期（可选）", type: "date" },
      { name: "description", label: "备注", type: "textarea" },
    ],
  },
  requirements: {
    endpoint: "/api/requirements",
    title: "项目需求池（严格鉴权）",
    subtitle: "记录个人想法与迭代需求，支持一键推进状态",
    primaryKey: "title",
    secondaryKey: "notes",
    badgeKey: "status",
    quickStatusCycle: {
      field: "status",
      values: ["idea", "planned", "building", "shipped"],
      labels: { idea: "灵感", planned: "已规划", building: "开发中", shipped: "已上线" },
    },
    fields: [
      { name: "projectName", label: "所属项目", required: true, defaultValue: "BA8AKA 2.0" },
      { name: "title", label: "需求标题", required: true },
      {
        name: "status",
        label: "状态",
        type: "select",
        options: [
          { value: "idea", label: "灵感" },
          { value: "planned", label: "已规划" },
          { value: "building", label: "开发中" },
          { value: "shipped", label: "已上线" },
        ],
      },
      { name: "notes", label: "详细说明", type: "textarea" },
    ],
  },
  resources: {
    endpoint: "/api/resources",
    title: "公开资料库管理",
    subtitle: "支持上传 Word、PDF、Excel、ZIP、RAR、JPG、PNG 等格式，展示在 /resources 频道",
    primaryKey: "title",
    secondaryKey: "description",
    badgeKey: "category",
    fields: [
      {
        name: "url",
        label: "上传文件或填入链接（支持 PDF / Word / Excel / ZIP / RAR / 图片等）",
        type: "file",
        required: true,
      },
      { name: "title", label: "文件主题", required: true, placeholder: "上传文件后自动填入，可自由修改" },
      {
        name: "category",
        label: "分类",
        required: true,
        suggestFromExisting: true,
        placeholder: "如：业余无线电、仪器手册、技术文档、软件工具",
      },
      { name: "tags", label: "标签（逗号分隔）", type: "tags", placeholder: "如：PDF, 手册, 免费共享" },
      { name: "description", label: "描述", type: "textarea", placeholder: "简要介绍文档内容与适用场景" },
      { name: "downloadName", label: "下载文件名（可选）", placeholder: "留空自动使用上传原文件名" },
      { name: "sizeLabel", label: "文件大小（自动识别）", placeholder: "如 1.25 MB" },
      { name: "version", label: "版本 / 级别（可选）", placeholder: "如 V1.9、A 类" },
      { name: "source", label: "来源备注（可选）", placeholder: "如 个人整理收集、官方公开手册" },
    ],
    toFormValues: (item) => ({
      url: String(item.url || ""),
      title: String(item.title || ""),
      category: String(item.category || ""),
      tags: Array.isArray(item.tags) ? item.tags.join(", ") : "",
      description: String(item.description || ""),
      downloadName: String(item.downloadName || ""),
      sizeLabel: String(item.sizeLabel || ""),
      version: String(item.version || ""),
      source: String(item.source || ""),
      fileExt: String(item.fileExt || ""),
    }),
    transformPayload: (v) => ({
      url: (v.url || "").trim(),
      title: (v.title || "").trim(),
      category: (v.category || "未分类").trim() || "未分类",
      tags: (v.tags || "")
        .split(/[,，]/)
        .map((s) => s.trim())
        .filter(Boolean),
      description: (v.description || "").trim(),
      downloadName: (v.downloadName || "").trim() || undefined,
      sizeLabel: (v.sizeLabel || "").trim() || undefined,
      version: (v.version || "").trim() || undefined,
      source: (v.source || "").trim() || undefined,
      fileExt: (v.fileExt || "").trim() || undefined,
    }),
  },
};

export default function AdminPage() {
  const router = useRouter();
  const { refreshAuth, toast } = useApp();
  const [section, setSection] = useState<AdminSection>("site");
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [ossReady, setOssReady] = useState<boolean | null>(null);
  const importRef = useRef<HTMLInputElement | null>(null);

  useEffect(() => {
    fetch("/api/upload", { cache: "no-store" })
      .then((r) => r.json())
      .then((d) => setOssReady(Boolean(d.ossConfigured)))
      .catch(() => setOssReady(false));
  }, []);

  const handleLogout = async () => {
    await fetch("/api/auth", { method: "DELETE" });
    await refreshAuth();
    toast("已退出登录");
    router.push("/");
    router.refresh();
  };

  const handleImportBackup = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const text = await file.text();
      const parsed = JSON.parse(text);
      const res = await fetch("/api/admin/backup", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(parsed),
      });
      const data = await res.json();
      if (data.success) {
        toast(`已成功恢复 ${data.imported.length} 个数据模块，即将刷新`);
        setTimeout(() => window.location.reload(), 900);
      } else {
        toast(data.error || "恢复失败");
      }
    } catch {
      toast("备份文件格式无效");
    } finally {
      if (importRef.current) importRef.current.value = "";
    }
  };

  const sidebarContent = (
    <div className="flex flex-col h-full">
      <div className="p-4 border-b border-[var(--border)] flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Radio className="w-4 h-4 ba-accent-text" />
          <span className="font-mono font-bold text-sm">BA8AKA ADMIN</span>
        </div>
        <button
          type="button"
          onClick={() => setDrawerOpen(false)}
          className="lg:hidden p-1 rounded border border-[var(--border)]"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="p-3 border-b border-[var(--border)] space-y-2 text-xs">
        <div className="flex items-center justify-between px-2 py-1.5 rounded-lg bg-[var(--bg)] border border-[var(--border)] font-mono">
          <span className="text-[var(--muted)]">OSS 状态</span>
          <span className={ossReady ? "text-emerald-500" : "text-amber-500"}>
            {ossReady === null ? "..." : ossReady ? "已连接" : "本地降级"}
          </span>
        </div>
        <div className="grid grid-cols-2 gap-1.5">
          <a
            href="/api/admin/backup"
            className="px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border text-center inline-flex items-center justify-center gap-1"
          >
            <Download className="w-3 h-3" /> 导出备份
          </a>
          <button
            type="button"
            onClick={() => importRef.current?.click()}
            className="px-2 py-1.5 rounded-lg border border-[var(--border)] bg-[var(--bg)] hover:ba-accent-border inline-flex items-center justify-center gap-1"
          >
            <UploadCloud className="w-3 h-3" /> 恢复
          </button>
          <input
            ref={importRef}
            type="file"
            accept="application/json"
            onChange={handleImportBackup}
            className="hidden"
          />
        </div>
      </div>

      <nav className="flex-1 overflow-y-auto p-3 space-y-1">
        {MENU.map((m) => (
          <button
            key={m.id}
            type="button"
            onClick={() => {
              setSection(m.id);
              setDrawerOpen(false);
            }}
            className={`w-full text-left px-3 py-2 rounded-xl text-xs font-medium flex items-center justify-between transition-colors ${
              section === m.id
                ? "ba-accent-soft ba-accent-text border ba-accent-border"
                : "text-[var(--muted)] hover:text-[var(--fg)] hover:bg-[var(--bg)]/60 border border-transparent"
            }`}
          >
            <span>{m.label}</span>
            <span className="text-[10px] font-mono opacity-60">{m.group}</span>
          </button>
        ))}
      </nav>

      <div className="p-3 border-t border-[var(--border)] flex items-center justify-between gap-2 text-xs">
        <Link
          href="/"
          className="inline-flex items-center gap-1 text-[var(--muted)] hover:text-[var(--fg)]"
        >
          <ArrowLeft className="w-3.5 h-3.5" /> 返回前台
        </Link>
        <button
          type="button"
          onClick={handleLogout}
          className="inline-flex items-center gap-1 text-red-500 hover:underline"
        >
          <LogOut className="w-3.5 h-3.5" /> 退出
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen flex bg-[var(--bg)]">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-64 shrink-0 border-r border-[var(--border)] bg-[var(--surface)] sticky top-0 h-screen">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {drawerOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            onClick={() => setDrawerOpen(false)}
            className="absolute inset-0 bg-black/55"
          />
          <aside className="relative z-10 w-72 max-w-[85vw] bg-[var(--surface)] border-r border-[var(--border)] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Workspace */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="lg:hidden sticky top-0 z-30 h-14 px-4 border-b border-[var(--border)] bg-[var(--bg)]/90 backdrop-blur-md flex items-center justify-between">
          <button
            type="button"
            onClick={() => setDrawerOpen(true)}
            className="p-2 rounded-lg border border-[var(--border)]"
          >
            <Menu className="w-4 h-4" />
          </button>
          <span className="font-mono text-xs font-semibold">BA8AKA ADMIN</span>
          <Link href="/" className="text-xs text-[var(--muted)]">
            前台
          </Link>
        </header>

        <main className="flex-1 max-w-5xl w-full mx-auto p-4 sm:p-8">
          {section === "site" ? (
            <SitePanel />
          ) : section === "articles" ? (
            <ArticlesPanel />
          ) : section === "photos" ? (
            <PhotosPanel />
          ) : (
            <SimpleCollectionPanel key={section} config={PANEL_CONFIGS[section]} />
          )}
        </main>
      </div>
    </div>
  );
}
