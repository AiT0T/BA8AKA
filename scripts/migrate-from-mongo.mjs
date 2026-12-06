import fs from "node:fs";
import fsp from "node:fs/promises";
import path from "node:path";
import { createRequire } from "node:module";

const require = createRequire(import.meta.url);
const { MongoClient } = require("E:/vscode/BA8AKA/node_modules/mongodb");

const SOURCE_ENV = "E:/vscode/BA8AKA/.env.local";
const TARGET_DATA_DIR = "E:/vscode/BA8AKA-v2/data";

function loadEnvFile(filePath) {
  const env = {};
  const text = fs.readFileSync(filePath, "utf8");
  for (const line of text.split(/\r?\n/)) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let val = trimmed.slice(eq + 1).trim();
    if ((val.startsWith('"') && val.endsWith('"')) || (val.startsWith("'") && val.endsWith("'"))) {
      val = val.slice(1, -1);
    }
    env[key] = val;
  }
  return env;
}

function toIso(val, fallback = new Date().toISOString()) {
  if (!val) return fallback;
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? fallback : d.toISOString();
}

function toDateStr(val) {
  if (!val) return new Date().toISOString().slice(0, 10);
  if (typeof val === "string" && /^\d{4}-\d{2}-\d{2}/.test(val)) return val.slice(0, 10);
  const d = new Date(val);
  return Number.isNaN(d.getTime()) ? String(val) : d.toISOString().slice(0, 10);
}

function estimateReadTime(markdown = "") {
  const plain = String(markdown).replace(/[#*`>\-\[\]()]/g, "").trim();
  const cjk = (plain.match(/[\u4e00-\u9fa5]/g) || []).length;
  const words = plain.replace(/[\u4e00-\u9fa5]/g, " ").split(/\s+/).filter(Boolean).length;
  const mins = Math.max(1, Math.ceil((cjk + words * 1.5) / 360));
  return `${mins} min`;
}

function formatShutter(val) {
  if (!val) return undefined;
  if (typeof val === "string") return val.endsWith("s") ? val : `${val}s`;
  if (typeof val === "number" && val > 0) {
    if (val >= 1) return `${val.toFixed(1).replace(/\.0$/, "")}s`;
    return `1/${Math.round(1 / val)}s`;
  }
  return undefined;
}

function downsampleHistogram(hist) {
  if (!Array.isArray(hist) || hist.length === 0) return [];
  const targetBins = 16;
  const bins = new Array(targetBins).fill(0);
  const step = hist.length / targetBins;
  for (let i = 0; i < targetBins; i++) {
    const start = Math.floor(i * step);
    const end = Math.max(start + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = start; j < end && j < hist.length; j++) {
      sum += Number(hist[j]) || 0;
    }
    bins[i] = sum / (end - start);
  }
  const maxVal = Math.max(1, ...bins);
  return bins.map((v) => Math.max(4, Math.round((v / maxVal) * 100)));
}

function mapExif(exif) {
  if (!exif || typeof exif !== "object") return undefined;
  const camera = [exif.Make, exif.Model]
    .filter(Boolean)
    .join(" ")
    .replace(/(\b\w+\b)\s+\1/i, "$1")
    .trim();
  const focalRaw = exif.FocalLengthIn35mmFormat || exif.FocalLength;
  const focalLength = focalRaw
    ? String(focalRaw).includes("mm")
      ? String(focalRaw)
      : `${Math.round(Number(focalRaw))}mm`
    : undefined;
  const fNum = exif.FNumber || exif.ApertureValue;
  const aperture = fNum
    ? String(fNum).startsWith("f/")
      ? String(fNum)
      : `f/${Number(fNum).toFixed(1).replace(/\.0$/, "")}`
    : undefined;
  const isoRaw = exif.ISO || exif.ISOSpeedRatings;
  const iso = isoRaw
    ? String(isoRaw).toUpperCase().startsWith("ISO")
      ? String(isoRaw)
      : `ISO ${isoRaw}`
    : undefined;
  const result = {
    camera: camera || undefined,
    lens: exif.LensModel || exif.LensID || exif.Lens || undefined,
    focalLength,
    aperture,
    shutterSpeed: formatShutter(exif.ExposureTime || exif.ShutterSpeedValue),
    iso,
  };
  return Object.values(result).some(Boolean) ? result : undefined;
}

function mapTone(imageAnalysis) {
  if (!imageAnalysis || typeof imageAnalysis !== "object") return undefined;
  const ta = imageAnalysis.toneAnalysis;
  const br = imageAnalysis.brightness;
  if (!ta) return undefined;
  const low = Math.round((ta.shadowRatio ?? ta.zones?.low ?? 0.33) * (ta.shadowRatio <= 1 ? 100 : 1));
  const high = Math.round((ta.highlightRatio ?? ta.zones?.high ?? 0.33) * (ta.highlightRatio <= 1 ? 100 : 1));
  const mid = Math.max(0, 100 - low - high);
  const histogram = downsampleHistogram(br?.histogram);
  return {
    type: ta.type || "影调分析",
    notation: ta.notation || `M-${mid}`,
    low,
    mid,
    high,
    histogram: histogram.length ? histogram : [12,24,38,52,65,78,84,76,68,58,46,38,30,22,16,10],
  };
}

async function writeJson(name, data) {
  await fsp.mkdir(TARGET_DATA_DIR, { recursive: true });
  await fsp.writeFile(path.join(TARGET_DATA_DIR, `${name}.json`), JSON.stringify(data, null, 2), "utf8");
}

const env = loadEnvFile(SOURCE_ENV);
if (!env.MONGODB_URI) {
  console.error("Missing MONGODB_URI in source .env.local");
  process.exit(1);
}

const client = new MongoClient(env.MONGODB_URI, { serverSelectionTimeoutMS: 10000 });
try {
  await client.connect();
  const db = client.db();

  const [
    rawSite,
    rawSocialLinks,
    rawArticleCats,
    rawArticles,
    rawInspirations,
    rawPhotos,
    rawProjects,
    rawStacks,
    rawTravels,
    rawFitness,
    rawWorkspace,
    rawTimelines,
    rawBookmarkCats,
    rawBookmarks,
    rawFriends,
    rawTodos,
    rawRequirements,
  ] = await Promise.all([
    db.collection("sites").findOne({}),
    db.collection("socialLinks").find({}).toArray(),
    db.collection("articleCategories").find({}).toArray(),
    db.collection("articles").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("inspirations").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("photos").find({}).sort({ date: -1, createdAt: -1 }).toArray(),
    db.collection("projects").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("stacks").find({}).toArray(),
    db.collection("travelRecords").find({}).sort({ date: -1 }).toArray(),
    db.collection("fitnessRecords").find({}).sort({ date: -1 }).toArray(),
    db.collection("workspaceItems").find({}).toArray(),
    db.collection("timelines").find({}).sort({ year: -1, month: -1 }).toArray(),
    db.collection("bookmarkCategories").find({}).toArray(),
    db.collection("bookmarks").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("friends").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("todos").find({}).sort({ createdAt: -1 }).toArray(),
    db.collection("projectRequirements").find({}).sort({ createdAt: -1 }).toArray(),
  ]);

  // 1. Site
  const socialLinks = rawSocialLinks.map((s) => ({
    id: String(s._id),
    name: s.name || "链接",
    url: s.url || "#",
    handle: "",
  }));
  if (!socialLinks.some((s) => s.url.includes("github.com"))) {
    socialLinks.unshift({ id: "github", name: "GitHub", url: "https://github.com/AiT0T", handle: "@AiT0T" });
  }
  socialLinks.push({ id: "rss", name: "RSS", url: "/api/rss?type=articles", handle: "Feed" });

  const site = {
    title: rawSite?.title ? `${rawSite.title} · 子谦的数字空间` : "BA8AKA · Signal & Craft",
    callsign: "BA8AKA",
    zoneLabel: "ZONE 8 · CN",
    headline: "摄影、科技、乒乓球与无线电——在 AI 时代记录探索的信号。",
    subtitle: "CQ DE BA8AKA · 子谦的个人数字空间",
    description: rawSite?.description || "这是子谦的个人博客网站",
    githubUsername: "AiT0T",
    createdAt: toIso(rawSite?.createdAt, "2025-11-13T05:20:40.000Z"),
    visitCount: Number(rawSite?.visitCount || 0),
    likeCount: Number(rawSite?.likeCount || 0),
    icp: rawSite?.icp || "",
    author: {
      name: rawSite?.author?.name || "子谦",
      avatar: rawSite?.author?.avatar || "",
      bio: rawSite?.author?.bio || "数字游民",
      description:
        rawSite?.author?.description ||
        "BA8AKA是我业余无线电的呼号。喜欢摄影、科技、乒乓球，七年融媒体工作经验，社会稳定风险评估师。",
      location: "China · Zone 8",
      email: "",
    },
    qrcodes: {
      wechat: rawSite?.qrcode || "",
      appreciation: rawSite?.appreciationCode || "",
      officialAccount: rawSite?.wechatGroup || "",
    },
    socialLinks,
    seo: {
      keywords: Array.isArray(rawSite?.seo?.keywords) && rawSite.seo.keywords.length
        ? rawSite.seo.keywords
        : ["BA8AKA", "子谦", "业余无线电", "摄影", "AI编程"],
      description: rawSite?.seo?.description || rawSite?.description || "这是子谦的个人博客网站",
    },
  };

  // 2. Articles (resolve category names & category admin-only flags)
  const artCatMap = new Map(rawArticleCats.map((c) => [String(c._id), c]));
  const articles = [];
  for (const a of rawArticles) {
    const catDoc = a.categoryId ? artCatMap.get(String(a.categoryId)) : null;
    let content = a.content || "";
    if (!content && a.ossPath && /^https?:\/\//.test(a.ossPath)) {
      try {
        const res = await fetch(a.ossPath, { signal: AbortSignal.timeout(5000) });
        if (res.ok) content = await res.text();
      } catch {}
    }
    const cleanSummary =
      a.summary?.trim() ||
      content
        .replace(/!\[.*?\]\(.*?\)/g, "")
        .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
        .replace(/<[^>]+>/g, " ")
        .replace(/[#*`>\-\n\r]+/g, " ")
        .replace(/\s+/g, " ")
        .trim()
        .slice(0, 140);

    articles.push({
      id: String(a._id),
      title: a.title || "未命名文章",
      summary: cleanSummary || (a.externalUrl ? `外链文章：${a.externalUrl}` : ""),
      content,
      category: catDoc?.name || a.category || "未分类",
      tags: Array.isArray(a.tags) ? a.tags : [],
      cover: a.coverImage || "",
      externalUrl: a.externalUrl || "",
      sourceType: a.sourceType || "",
      isAdminOnly: Boolean(catDoc?.isAdminOnly),
      status: a.status === "draft" ? "draft" : "published",
      views: Number(a.views || 0),
      likes: Number(a.likes || 0),
      readTime: estimateReadTime(content),
      createdAt: toIso(a.createdAt),
      updatedAt: toIso(a.updatedAt || a.createdAt),
    });
  }

  // 3. Inspirations
  const inspirations = rawInspirations.map((i) => ({
    id: String(i._id),
    title: i.title || "灵感随记",
    content: i.content || "",
    tags: Array.isArray(i.tags) ? i.tags : [],
    images: Array.isArray(i.images) ? i.images.filter(Boolean) : [],
    links: Array.isArray(i.links)
      ? i.links.filter((l) => l && l.url).map((l) => ({ title: l.title || l.url, url: l.url }))
      : [],
    bilibili: i.bilibili?.bvid
      ? {
          bvid: i.bilibili.bvid,
          title: i.bilibili.title || undefined,
          cover: i.bilibili.cover || undefined,
          page: i.bilibili.page || 1,
        }
      : undefined,
    likes: Number(i.likes || 0),
    views: Number(i.views || 0),
    status: i.status === "draft" ? "draft" : "published",
    createdAt: toIso(i.createdAt),
    updatedAt: toIso(i.updatedAt || i.createdAt),
  }));

  // 4. Photos (real OSS src + EXIF + Tone Histogram)
  const photos = rawPhotos.map((p) => ({
    id: String(p._id),
    title: p.title || "未命名影像",
    src: p.src || "",
    location: p.location || "未知地点",
    date: toDateStr(p.date || p.createdAt),
    exif: mapExif(p.exif),
    tone: mapTone(p.imageAnalysis),
    createdAt: toIso(p.createdAt),
  }));

  // 5. Projects
  const projects = rawProjects.map((p) => ({
    id: String(p._id),
    title: p.title || "未命名项目",
    type: "project",
    status: p.status === "in-progress" || p.status === "planned" ? p.status : "completed",
    description: p.description || "",
    url: p.url || "",
    github: p.github || "",
    cover: p.imageUrl || "",
    tags: Array.isArray(p.tags) ? p.tags : [],
    featured: true,
    createdAt: toIso(p.createdAt),
  }));

  // 6. Stacks
  const stacks = rawStacks.map((s) => ({
    id: String(s._id),
    name: s.title || s.name || "工具",
    role: s.description || "",
    category: "常用",
    url: s.link || "",
  }));

  // 7. Travels
  const travels = rawTravels.map((t) => ({
    id: String(t._id),
    title: t.title || "旅行记录",
    destination: t.destination || "未知目的地",
    date: toDateStr(t.date || t.createdAt),
    weather: t.weather || "",
    transportation: t.transportation || "",
    companions: Array.isArray(t.companions) ? t.companions.join("、") : t.companions || "",
    cost: typeof t.cost === "number" ? t.cost : undefined,
    rating: Number(t.rating || 5),
    description: t.description || "",
    images: Array.isArray(t.images)
      ? t.images.map((img) => (typeof img === "string" ? img : img?.url)).filter(Boolean)
      : [],
    videos: Array.isArray(t.videos)
      ? t.videos.filter((v) => v && v.url).map((v) => ({ url: v.url, title: v.title, thumbnail: v.thumbnail }))
      : [],
    tags: Array.isArray(t.tags) ? t.tags : [],
    isAdminOnly: Boolean(t.isAdminOnly),
    createdAt: toIso(t.createdAt),
  }));

  // 8. Fitness
  const fitness = rawFitness.map((f) => ({
    id: String(f._id),
    title: f.title || "健康记录",
    date: toDateStr(f.date || f.createdAt),
    type: "运动",
    description: f.description || "",
    images: Array.isArray(f.images)
      ? f.images.map((img) => (typeof img === "string" ? img : img?.url)).filter(Boolean)
      : [],
    videos: Array.isArray(f.videos)
      ? f.videos.filter((v) => v && v.url).map((v) => ({ url: v.url, title: v.title, thumbnail: v.thumbnail }))
      : [],
    isAdminOnly: Boolean(f.isAdminOnly),
    createdAt: toIso(f.createdAt),
  }));

  // 9. Workspace
  const workspace = rawWorkspace.map((w) => ({
    id: String(w._id),
    category: w.buyAddress || "装备",
    name: w.product || "未命名装备",
    specs: w.specs || "",
    link: w.buyLink || "",
  }));

  // 10. Timeline
  const timeline = rawTimelines.map((t) => ({
    id: String(t._id),
    year: Number(t.year || new Date(t.createdAt || Date.now()).getFullYear()),
    month: Number(t.month || 1),
    day: t.day ? Number(t.day) : undefined,
    title: t.title || "时间节点",
    location: t.location || "",
    description: t.description || "",
    imageUrl: t.imageUrl || "",
    link: Array.isArray(t.links) && t.links[0]?.url ? t.links[0].url : t.tweetUrl || "",
    isAdminOnly: Boolean(t.isAdminOnly),
  }));

  // 11. Bookmarks
  const bmCatMap = new Map(rawBookmarkCats.map((c) => [String(c._id), c.name]));
  const bookmarks = rawBookmarks.map((b) => ({
    id: String(b._id),
    title: b.title || "书签",
    url: b.url || "#",
    category: (b.categoryId && bmCatMap.get(String(b.categoryId))) || "收藏",
    description: b.description || "",
    createdAt: toIso(b.createdAt),
  }));

  // 12. Friends
  const friends = rawFriends.map((f) => ({
    id: String(f._id),
    name: f.name || "朋友",
    role: f.title || f.position || "友链",
    description: f.description || "",
    url: f.link || "#",
    avatar: f.avatar || "",
    tag: f.location || "LINK",
    isApproved: Boolean(f.isApproved),
    createdAt: toIso(f.createdAt),
  }));

  // 13. Todos
  const todos = rawTodos.map((t) => ({
    id: String(t._id),
    title: t.title || "待办",
    description: t.description || "",
    status: t.status === "completed" || t.status === "done" ? "done" : t.status === "in_progress" || t.status === "in-progress" ? "in-progress" : "todo",
    priority: Number(t.priority) >= 4 ? "high" : Number(t.priority) <= 2 ? "low" : "medium",
    dueDate: t.dueDate ? toDateStr(t.dueDate) : undefined,
    createdAt: toIso(t.createdAt),
  }));

  // 14. Project Requirements
  const requirements = rawRequirements.map((r) => ({
    id: String(r._id),
    projectName: r.type || "BA8AKA",
    title: r.title || "项目需求",
    status: r.status === "completed" ? "shipped" : r.status === "in_progress" ? "building" : "planned",
    notes: r.description || "",
    createdAt: toIso(r.createdAt),
  }));

  await Promise.all([
    writeJson("site", site),
    writeJson("articles", articles),
    writeJson("inspirations", inspirations),
    writeJson("photos", photos),
    writeJson("projects", projects),
    writeJson("stacks", stacks),
    writeJson("travels", travels),
    writeJson("fitness", fitness),
    writeJson("workspace", workspace),
    writeJson("timeline", timeline),
    writeJson("bookmarks", bookmarks),
    writeJson("friends", friends),
    writeJson("todos", todos),
    writeJson("requirements", requirements),
  ]);

  console.log("=== Migration Summary ===");
  console.log(`site         : ${site.title} (${site.author.name}, visits=${site.visitCount}, likes=${site.likeCount}, icp=${site.icp})`);
  console.log(`articles     : ${articles.length} (published=${articles.filter(a=>a.status==='published').length}, adminOnly=${articles.filter(a=>a.isAdminOnly).length})`);
  console.log(`inspirations : ${inspirations.length} (withBilibili=${inspirations.filter(i=>i.bilibili).length})`);
  console.log(`photos       : ${photos.length} (withExif=${photos.filter(p=>p.exif).length}, withTone=${photos.filter(p=>p.tone).length})`);
  console.log(`projects     : ${projects.length}`);
  console.log(`stacks       : ${stacks.length}`);
  console.log(`travels      : ${travels.length} (adminOnly=${travels.filter(t=>t.isAdminOnly).length})`);
  console.log(`fitness      : ${fitness.length} (adminOnly=${fitness.filter(f=>f.isAdminOnly).length})`);
  console.log(`workspace    : ${workspace.length}`);
  console.log(`timeline     : ${timeline.length} (adminOnly=${timeline.filter(t=>t.isAdminOnly).length})`);
  console.log(`bookmarks    : ${bookmarks.length}`);
  console.log(`friends      : ${friends.length} (approved=${friends.filter(f=>f.isApproved).length})`);
  console.log(`todos        : ${todos.length}`);
  console.log(`requirements : ${requirements.length}`);
} finally {
  await client.close();
}
