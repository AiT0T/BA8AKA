import type { CollectionMap } from "@/types/content";

export const SEED_DATA: CollectionMap = {
  site: {
    title: "BA8AKA · Signal & Craft",
    callsign: "BA8AKA",
    zoneLabel: "ZONE 8 · CN",
    headline: "写代码、架天线，用镜头与文字记录生活的信号。",
    subtitle: "CQ DE BA8AKA · 个人数字空间",
    description:
      "BA8AKA 的个人数字电台与作品空间，记录技术工程、业余无线电、摄影影调、旅行足迹与日常灵感。",
    githubUsername: "AiT0T",
    createdAt: "2024-11-12T00:00:00.000Z",
    visitCount: 4620,
    likeCount: 128,
    icp: "",
    author: {
      name: "BA8AKA",
      avatar: "",
      bio: "业余无线电爱好者 · 全栈折腾工程师",
      location: "China · Zone 8",
      email: "",
    },
    qrcodes: {
      wechat: "",
      appreciation: "",
      officialAccount: "",
    },
    socialLinks: [
      { id: "s1", name: "GitHub", url: "https://github.com/AiT0T", handle: "@AiT0T" },
      { id: "s2", name: "QRZ", url: "https://www.qrz.com/db/BA8AKA", handle: "BA8AKA" },
      { id: "s3", name: "RSS", url: "/api/rss?type=articles", handle: "Feed" },
    ],
    seo: {
      keywords: ["BA8AKA", "AiT0T", "个人网站", "技术博客", "业余无线电", "摄影影调"],
      description:
        "BA8AKA 个人网站：技术文章、灵感短波、EXIF 影调相册、作品与生活记录。",
    },
  },
  articleCategories: [
    { id: "cat-ham", name: "业余无线电", order: 1, createdAt: "2026-01-01T00:00:00.000Z" },
    { id: "cat-ai", name: "AI人工智能", order: 2, createdAt: "2026-01-01T00:00:00.000Z" },
    { id: "cat-homelab", name: "家庭网络设备", order: 3, createdAt: "2026-01-01T00:00:00.000Z" },
    { id: "cat-dev", name: "前端工程", order: 4, createdAt: "2026-01-01T00:00:00.000Z" },
  ],
  articles: [
    {
      id: "art-ba8aka-v2-architecture",
      title: "从旧博客模板到 BA8AKA 2.0：面向 2C2G 服务器的轻量重构实录",
      summary:
        "移除笨重的 MongoDB 与上百个冗余依赖，采用零依赖原子 JSON 文件存储 + 阿里云 OSS + GitHub Actions Standalone 自动发布，打造极速低内存个人空间。",
      content: `## 为什么要重构？

旧版站点虽然功能很全，但有三个让我一直不满意的地方：

1. **模板痕迹太重**：左侧平铺 12 个导航，视觉辨识度低，缺乏属于 \`BA8AKA\` 的个人气质。
2. **资源消耗过高**：在 2 核 2G 服务器上单独跑 MongoDB 会吃掉大量内存，构建阶段也很容易触发 OOM。
3. **接口权限与部署隐患**：大量写接口缺少统一鉴权，且未开启 Next.js \`standalone\` 精简输出。

## 2.0 架构设计亮点

- **零依赖原子 JSON 存储**：通过文件级串行写队列 + 临时文件原子 \`rename\` + 内存缓存，数据全部持久化在 \`/srv/ba8aka/shared/data\`，无需维护独立数据库进程，随时一键导出备份。
- **纯前端 EXIF 与影调分析**：借助纯 JS 的 \`exifr\` 与浏览器 Canvas 直方图采样，彻底去掉服务端 Perl / ExifTool / Sharp 等重型原生二进制依赖，彻底避开 GitHub Actions 与阿里云服务器的 GLIBC 兼容问题。
- **无线电遥测视觉语言**：把呼号 \`BA8AKA\` 做成可发声的 680Hz CW 莫尔斯电码徽章，并配合实时示波器卡片让页面真正活起来。

\`\`\`ts
// 统一 API 写操作守卫
if (isWriteMethod(req.method) && !isPublicWhitelist(pathname, req.method)) {
  const valid = await verifyToken(token);
  if (!valid) return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
}
\`\`\`

欢迎通过顶部的 \`⌘K\` 命令面板探索整个站点，也欢迎点击呼号按钮试听一段 \`BA8AKA\` 的 CW 电码！`,
      category: "前端工程",
      tags: ["Next.js", "架构重构", "2C2G部署"],
      status: "published",
      views: 418,
      likes: 36,
      readTime: "5 min",
      createdAt: "2026-11-28T10:00:00.000Z",
      updatedAt: "2026-11-28T10:00:00.000Z",
    },
    {
      id: "art-ham-portable-yagi",
      title: "业余无线电户外架台笔记：便携三单元八木与 8 区山顶通联",
      summary:
        "背上手台与自制便携八木天线去山顶远离城市底噪，记录 UV 段通联、卫星过境捕获与轻量化 EDC 搭配。",
      content: `## 远离 S7 城市底噪

城市高楼的电磁环境常常让底噪飙升到 S7，周末趁着晴朗天气背上便携装备上山架台，顺便测试新做的折叠支架。

### 本次通联装备清单

| 类别 | 装备 | 备注 |
| --- | --- | --- |
| 电台 | UV 双段 5W 手台 | 满电双电池 |
| 天线 | 便携三单元八木 | 手持定向极化 |
| 记录 | 离线通联日志 + 录音 | 复盘呼号与信号报告 |

\`\`\`text
QSO LOG · DE BA8AKA
FREQ : 145.800 MHz / 437.800 MHz
MODE : FM · PWR: 5W · RST: 59 / 59
\`\`\`

山顶的落日非常通透，顺手拍下了一组剪影，也已经放到「生活 → 相册」里附带了 EXIF 参数与影调直方图。`,
      category: "无线电 & 硬件",
      tags: ["HAM", "BA8AKA", "户外架台"],
      status: "published",
      views: 692,
      likes: 58,
      readTime: "6 min",
      createdAt: "2026-10-19T14:30:00.000Z",
      updatedAt: "2026-10-19T14:30:00.000Z",
    },
    {
      id: "art-aliyun-oss-stream",
      title: "低配 VPS 的阿里云 OSS 流式上传与大视频超时优化",
      summary:
        "在 PM2 限制 384MB 内存的环境下，如何通过 Readable.fromWeb + ali-oss putStream 稳定上传高清图片与短视频。",
      content: `## 问题背景

当服务器内存只有 2G、PM2 给 Node 进程分配 \`--max-old-space-size=384\` 时，传统 \`await file.arrayBuffer()\` 会一次性把大文件全量读入内存，并发上传很容易 OOM。

## 解决方案

使用 Node 18+ 原生 \`Readable.fromWeb\` 直接把上传的 Web Stream 管道透传到阿里云 OSS 的 \`putStream\`：

\`\`\`ts
const nodeStream = Readable.fromWeb(file.stream() as any);
await ossClient.putStream(objectKey, nodeStream);
\`\`\`

配合 \`maxDuration = 300\` 和文件扩展名白名单校验，既安全又稳健。`,
      category: "工程实践",
      tags: ["阿里云OSS", "Node.js", "性能优化"],
      status: "published",
      views: 315,
      likes: 24,
      readTime: "4 min",
      createdAt: "2026-09-12T09:15:00.000Z",
      updatedAt: "2026-09-12T09:15:00.000Z",
    },
  ],
  inspirations: [
    {
      id: "ins-1",
      title: "把 B 站视频播放器做成「离开视口自动停止 + 全局互斥」",
      content:
        "信息流里嵌多个 B 站 iframe 最烦人的就是滑走还在后台放声音，用 IntersectionObserver + CustomEvent 总线解决后清爽多了。",
      tags: ["交互细节", "前端"],
      images: [],
      links: [{ title: "GitHub @AiT0T", url: "https://github.com/AiT0T" }],
      bilibili: {
        bvid: "BV1GJ411x7h7",
        title: "点击激活 B 站播放器演示（支持离屏自动卸载）",
        page: 1,
      },
      likes: 26,
      views: 204,
      status: "published",
      createdAt: "2026-11-18T13:20:00.000Z",
      updatedAt: "2026-11-18T13:20:00.000Z",
    },
    {
      id: "ins-2",
      title: "审美笔记：Teenage Engineering 与精密仪表感",
      content:
        "个人网站不该只是千篇一律的 Markdown 列表。等宽数字、细 hairline 边框、恰到好处的琥珀色信号灯与实时波形，能让页面像一件愿意天天把玩的桌面硬件。",
      tags: ["设计", "审美"],
      images: [],
      links: [
        { title: "Rauno Freiberg", url: "https://rauno.me" },
        { title: "Paco Coursey", url: "https://paco.me" },
      ],
      likes: 43,
      views: 318,
      status: "published",
      createdAt: "2026-11-04T08:00:00.000Z",
      updatedAt: "2026-11-04T08:00:00.000Z",
    },
    {
      id: "ins-3",
      title: "夜跑 6 公里后的配速与心率复盘",
      content:
        "把配速压回 5'30\" 以内，心率稳在有氧区间，白天写代码与排查 Bug 的专注度明显提升。",
      tags: ["生活", "运动"],
      images: [],
      links: [],
      likes: 19,
      views: 152,
      status: "published",
      createdAt: "2026-10-26T21:10:00.000Z",
      updatedAt: "2026-10-26T21:10:00.000Z",
    },
  ],
  photos: [
    {
      id: "pho-1",
      title: "川西折多山暮色",
      src: "",
      location: "四川 · 康定",
      date: "2026-10-12",
      palette: ["#1e293b", "#c2410c", "#fbbf24"],
      exif: {
        camera: "Sony A7C II",
        lens: "FE 35mm f/1.8",
        focalLength: "35mm",
        aperture: "f/2.2",
        shutterSpeed: "1/640s",
        iso: "ISO 100",
      },
      tone: {
        type: "低调 · 高反差",
        notation: "L-62",
        low: 52,
        mid: 34,
        high: 14,
        histogram: [12, 26, 44, 68, 85, 74, 56, 42, 35, 28, 22, 19, 16, 24, 38, 20],
      },
      createdAt: "2026-10-12T18:30:00.000Z",
    },
    {
      id: "pho-2",
      title: "嘉陵江雾夜灯火",
      src: "",
      location: "重庆 · 渝中",
      date: "2026-09-21",
      palette: ["#0f172a", "#0369a1", "#38bdf8"],
      exif: {
        camera: "Sony A7C II",
        lens: "FE 50mm f/1.4 GM",
        focalLength: "50mm",
        aperture: "f/1.8",
        shutterSpeed: "1/80s",
        iso: "ISO 800",
      },
      tone: {
        type: "冷低调 · 暗部细节",
        notation: "L-71",
        low: 64,
        mid: 27,
        high: 9,
        histogram: [38, 65, 88, 76, 58, 41, 30, 24, 18, 15, 12, 10, 9, 11, 14, 8],
      },
      createdAt: "2026-09-21T20:15:00.000Z",
    },
    {
      id: "pho-3",
      title: "山顶架台与天线剪影",
      src: "",
      location: "四川 · 龙泉山",
      date: "2026-08-30",
      palette: ["#14532d", "#0d9488", "#fde68a"],
      exif: {
        camera: "Ricoh GR IIIx",
        lens: "26.1mm f/2.8",
        focalLength: "40mm eq.",
        aperture: "f/4.0",
        shutterSpeed: "1/1250s",
        iso: "ISO 200",
      },
      tone: {
        type: "中间调 · 自然平衡",
        notation: "M-56",
        low: 22,
        mid: 56,
        high: 22,
        histogram: [10, 18, 28, 42, 58, 72, 84, 79, 66, 54, 48, 39, 31, 24, 16, 10],
      },
      createdAt: "2026-08-30T17:40:00.000Z",
    },
    {
      id: "pho-4",
      title: "雨后咖啡馆窗边",
      src: "",
      location: "成都 · 玉林",
      date: "2026-07-14",
      palette: ["#451a03", "#b45309", "#fef3c7"],
      exif: {
        camera: "Ricoh GR IIIx",
        lens: "26.1mm f/2.8",
        focalLength: "40mm eq.",
        aperture: "f/2.8",
        shutterSpeed: "1/125s",
        iso: "ISO 400",
      },
      tone: {
        type: "暖中间调 · 柔反差",
        notation: "M-64",
        low: 18,
        mid: 64,
        high: 18,
        histogram: [8, 15, 24, 39, 55, 70, 82, 88, 74, 60, 49, 38, 29, 21, 15, 9],
      },
      createdAt: "2026-07-14T15:00:00.000Z",
    },
  ],
  projects: [
    {
      id: "prj-1",
      title: "BA8AKA 个人数字电台 2.0",
      type: "project",
      status: "in-progress",
      description:
        "面向 2C2G 服务器的零数据库全栈个人空间：无线电遥测动效、CW 呼号合成器、EXIF 影调相册、灵感流与完整统一后台。",
      github: "https://github.com/AiT0T/BA8AKA",
      url: "/",
      tags: ["Next.js 15", "TypeScript", "Ali-OSS", "Standalone"],
      featured: true,
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "prj-2",
      title: "Photo Tone & EXIF Lab",
      type: "demo",
      status: "completed",
      description:
        "零服务端原生依赖的照片 EXIF 元数据提取与 16 分区影调直方图分析器，在浏览器端即时生成展签数据。",
      url: "/life?tab=album",
      tags: ["exifr", "Canvas", "Histogram", "Photography"],
      featured: true,
      createdAt: "2026-10-10T00:00:00.000Z",
    },
    {
      id: "prj-3",
      title: "CW Morse Keyer & RF Scope",
      type: "demo",
      status: "completed",
      description:
        "基于 Web Audio API 的 680Hz 莫尔斯电码发报器与实时 Canvas 射频示波器联动组件。",
      url: "/",
      tags: ["Web Audio", "Canvas", "HAM Radio"],
      featured: true,
      createdAt: "2026-09-05T00:00:00.000Z",
    },
    {
      id: "prj-4",
      title: "Bilibili Viewport Player",
      type: "demo",
      status: "completed",
      description:
        "支持点击懒加载、离开视口自动卸载 iframe、全局单播放器互斥总线的轻量 B 站嵌入组件。",
      url: "/inspirations",
      tags: ["React", "IntersectionObserver"],
      featured: false,
      createdAt: "2026-08-20T00:00:00.000Z",
    },
  ],
  stacks: [
    { id: "st-1", name: "Next.js 15", role: "App Router · Standalone", category: "框架", url: "https://nextjs.org" },
    { id: "st-2", name: "TypeScript", role: "端到端类型约束", category: "语言", url: "https://www.typescriptlang.org" },
    { id: "st-3", name: "Tailwind CSS", role: "原子化设计与暗色体系", category: "样式", url: "https://tailwindcss.com" },
    { id: "st-4", name: "Aliyun OSS", role: "流式对象存储与图床", category: "存储", url: "https://www.aliyun.com/product/oss" },
    { id: "st-5", name: "Atomic JSON Store", role: "零依赖持久化数据层", category: "存储" },
    { id: "st-6", name: "GitHub Actions", role: "CI 打包与 SCP 自动发布", category: "运维", url: "https://github.com/features/actions" },
    { id: "st-7", name: "PM2 & Nginx", role: "2C2G 低内存守护与反代", category: "运维" },
    { id: "st-8", name: "Web Audio & Canvas", role: "CW 电码与示波器可视化", category: "交互" },
  ],
  travels: [
    {
      id: "trv-1",
      title: "川西小环线自驾与高海拔通联",
      destination: "康定 · 新都桥 · 塔公",
      date: "2026-10-11",
      weather: "晴转微雪 4°C",
      transportation: "自驾",
      companions: "好友同行",
      rating: 5,
      description:
        "翻越折多山，在海拔 4200 米处完成了几次超预期距离的直频通联，夜晚银河清晰可见。",
      images: [],
      tags: ["高原", "摄影", "架台"],
      createdAt: "2026-10-12T00:00:00.000Z",
    },
    {
      id: "trv-2",
      title: "山城立体漫步与夜景扫街",
      destination: "重庆 · 渝中 / 南岸",
      date: "2026-09-20",
      weather: "多云微雾 22°C",
      transportation: "高铁 + 步行",
      rating: 5,
      description:
        "两天走了四万步，用 50mm 镜头拍到了嘉陵江边最喜欢的赛博雾夜。",
      images: [],
      tags: ["扫街", "美食"],
      createdAt: "2026-09-22T00:00:00.000Z",
    },
    {
      id: "trv-3",
      title: "大理洱海环湖骑行",
      destination: "云南 · 大理",
      date: "2026-05-02",
      weather: "微风晴朗 24°C",
      transportation: "骑行",
      rating: 4,
      description:
        "租了一辆公路车沿西岸慢骑，顺手在海边咖啡馆改完了两篇技术笔记。",
      images: [],
      tags: ["骑行", "放空"],
      createdAt: "2026-05-05T00:00:00.000Z",
    },
  ],
  fitness: [
    {
      id: "fit-1",
      title: "锦江绿道有氧跑 8km",
      date: "2026-11-29",
      distanceKm: 8,
      durationMin: 44,
      type: "跑步",
      description: "平均配速 5'26\"，心率 148bpm，体感轻松稳定。",
      images: [],
      createdAt: "2026-11-29T19:00:00.000Z",
    },
    {
      id: "fit-2",
      title: "上肢力量与核心训练",
      date: "2026-11-24",
      durationMin: 55,
      type: "力量",
      description: "引体向上 5×8 + 哑铃推举 + 平板核心稳定。",
      images: [],
      createdAt: "2026-11-24T20:00:00.000Z",
    },
    {
      id: "fit-3",
      title: "夜跑 6km 配速测试",
      date: "2026-10-26",
      distanceKm: 6,
      durationMin: 32,
      type: "跑步",
      description: "后半程提速至 5'10\"，呼吸节奏稳健。",
      images: [],
      createdAt: "2026-10-26T20:30:00.000Z",
    },
  ],
  workspace: [
    {
      id: "ws-1",
      category: "主力计算",
      name: "MacBook Pro 14\" / 台式开发机",
      specs: "双机协同 · VS Code + Neovim",
      note: "主力编码与远程部署环境",
    },
    {
      id: "ws-2",
      category: "显示与外设",
      name: "27\" 4K IPS + 75% 客制化机械键盘",
      specs: "低蓝光校准 · 静音线性轴",
      note: "长时间写代码友好",
    },
    {
      id: "ws-3",
      category: "无线电角落",
      name: "UV 双段手台 + 便携八木天线",
      specs: "呼号 BA8AKA · 桌架常驻守听 438.500",
      note: "桌面一角随时通联",
    },
    {
      id: "ws-4",
      category: "影像 EDC",
      name: "Sony A7C II / Ricoh GR IIIx",
      specs: "35mm f/1.8 挂机 · 随时扫街",
      note: "轻量化随身摄影组合",
    },
  ],
  timeline: [
    {
      id: "tl-1",
      year: 2026,
      month: 12,
      title: "BA8AKA 2.0 个人网站全面重构上线",
      location: "中国 · 8区",
      description:
        "告别旧模板，采用无线电遥测 × Bento 设计语言，彻底移除 MongoDB 并落地 2C2G 轻量自动发布。",
    },
    {
      id: "tl-2",
      year: 2025,
      month: 11,
      title: "完成初版个人博客与 OSS 流式上传",
      location: "GitHub / Aliyun",
      description: "打通 GitHub Actions 自动构建、B 站播放器与相册影调展示。",
    },
    {
      id: "tl-3",
      year: 2024,
      month: 8,
      title: "取得业余无线电呼号 BA8AKA",
      location: "中国 · 8区",
      description: "开启无线电通联、户外架台与便携天线折腾之路。",
    },
  ],
  bookmarks: [
    {
      id: "bm-1",
      title: "Next.js Documentation",
      url: "https://nextjs.org/docs",
      category: "开发文档",
      description: "App Router、Server Actions 与 Standalone 构建官方文档",
      createdAt: "2026-10-01T00:00:00.000Z",
    },
    {
      id: "bm-2",
      title: "Rauno Freiberg",
      url: "https://rauno.me",
      category: "设计灵感",
      description: "极致的交互工艺与微动效个人站典范",
      createdAt: "2026-10-02T00:00:00.000Z",
    },
    {
      id: "bm-3",
      title: "Paco Coursey",
      url: "https://paco.me",
      category: "设计灵感",
      description: "克制优雅的极简个人主页与排版美学",
      createdAt: "2026-10-03T00:00:00.000Z",
    },
    {
      id: "bm-4",
      title: "QRZ.com",
      url: "https://www.qrz.com",
      category: "无线电",
      description: "全球业余无线电呼号查询与通联日志库",
      createdAt: "2026-10-04T00:00:00.000Z",
    },
    {
      id: "bm-5",
      title: "Heavens-Above",
      url: "https://www.heavens-above.com",
      category: "无线电",
      description: "业余无线电卫星与国际空间站过境预测",
      createdAt: "2026-10-05T00:00:00.000Z",
    },
    {
      id: "bm-6",
      title: "Tailwind CSS",
      url: "https://tailwindcss.com",
      category: "开发文档",
      description: "现代原子化样式系统",
      createdAt: "2026-10-06T00:00:00.000Z",
    },
  ],
  friends: [
    {
      id: "fr-1",
      name: "BG8XXX",
      role: "业余无线电友台",
      description: "同样热爱户外架台与硬件折腾的 8 区通联伙伴",
      url: "https://www.qrz.com",
      tag: "HAM",
      isApproved: true,
      createdAt: "2026-09-01T00:00:00.000Z",
    },
    {
      id: "fr-2",
      name: "Alex Chen",
      role: "全栈独立开发者",
      description: "专注设计工程、交互实验与效率工具开发",
      url: "https://github.com",
      tag: "DEV",
      isApproved: true,
      createdAt: "2026-09-05T00:00:00.000Z",
    },
  ],
  todos: [
    {
      id: "td-1",
      title: "在阿里云 2C2G 服务器配置 Nginx HTTPS 与反向代理",
      description: "将域名指向 127.0.0.1:3000 并申请免费 SSL 证书",
      status: "in-progress",
      priority: "high",
      dueDate: "2026-12-10",
      createdAt: "2026-12-01T00:00:00.000Z",
    },
    {
      id: "td-2",
      title: "在后台填写真实 ICP 备案号与微信/赞赏二维码",
      description: "进入 /admin → 站点配置更新并保存",
      status: "todo",
      priority: "medium",
      createdAt: "2026-12-02T00:00:00.000Z",
    },
  ],
  requirements: [
    {
      id: "req-1",
      projectName: "BA8AKA 2.0",
      title: "增加业余无线电 QSO 通联日志模块",
      status: "idea",
      notes: "支持导入 ADIF 日志文件，在地图上展示通联网格与最远 DX 记录。",
      createdAt: "2026-12-03T00:00:00.000Z",
    },
  ],
  resources: [
    {
      id: "res-radio-a",
      title: "业余无线电台操作技术能力验证 A 类题库",
      category: "业余无线电",
      description: "适用于初次申办业余无线电台操作证书（A 类，U/V 段基础操作）的备考复习与题型查阅。",
      tags: ["业余无线电", "A类题库", "考证"],
      url: "/docs/amateur-radio-exam-a.pdf",
      downloadName: "业余无线电能力验证A类题库.pdf",
      fileExt: "pdf",
      sizeLabel: "0.74 MB",
      version: "A 类",
      source: "公开题库整理",
      createdAt: "2026-12-15T08:00:00.000Z",
      updatedAt: "2026-12-15T08:00:00.000Z",
    },
    {
      id: "res-radio-b",
      title: "业余无线电台操作技术能力验证 B 类题库",
      category: "业余无线电",
      description: "适用于 B 类操作证书升级考试，涵盖短波（HF）通信规范、传播特性与法规实务。",
      tags: ["业余无线电", "B类题库", "短波"],
      url: "/docs/amateur-radio-exam-b.pdf",
      downloadName: "业余无线电能力验证B类题库.pdf",
      fileExt: "pdf",
      sizeLabel: "1.01 MB",
      version: "B 类",
      source: "公开题库整理",
      createdAt: "2026-12-15T08:01:00.000Z",
      updatedAt: "2026-12-15T08:01:00.000Z",
    },
    {
      id: "res-radio-c",
      title: "业余无线电台操作技术能力验证 C 类题库",
      category: "业余无线电",
      description: "适用于最高等级 C 类操作证书备考，覆盖大功率设台技术指标与射频安全规范。",
      tags: ["业余无线电", "C类题库", "高阶"],
      url: "/docs/amateur-radio-exam-c.pdf",
      downloadName: "业余无线电能力验证C类题库.pdf",
      fileExt: "pdf",
      sizeLabel: "1.36 MB",
      version: "C 类",
      source: "公开题库整理",
      createdAt: "2026-12-15T08:02:00.000Z",
      updatedAt: "2026-12-15T08:02:00.000Z",
    },
    {
      id: "res-dm40-multi",
      title: "正点原子 DM40 数字万用表用户手册",
      category: "仪器手册",
      description: "ALIENTEK DM40 便携式三合一仪器万用表部分说明，含测量档位、量程保护与界面操作指南。",
      tags: ["正点原子", "DM40", "万用表"],
      url: "/docs/alientek-dm40-multimeter-v1.9.pdf",
      downloadName: "DM40数字万用表用户手册 V1.9.pdf",
      fileExt: "pdf",
      sizeLabel: "1.59 MB",
      version: "V1.9",
      source: "正点原子公开手册",
      createdAt: "2026-12-15T08:03:00.000Z",
      updatedAt: "2026-12-15T08:03:00.000Z",
    },
    {
      id: "res-dm40-osc",
      title: "正点原子 DM40 示波器 & 信号发生器手册",
      category: "仪器手册",
      description: "ALIENTEK DM40 示波器触发测量、波形参数分析以及内置信号发生器输出配置说明。",
      tags: ["正点原子", "DM40", "示波器"],
      url: "/docs/alientek-dm40-oscilloscope-v1.5.pdf",
      downloadName: "DM40示波器&信号发生器手册 V1.5.pdf",
      fileExt: "pdf",
      sizeLabel: "1.91 MB",
      version: "V1.5",
      source: "正点原子公开手册",
      createdAt: "2026-12-15T08:04:00.000Z",
      updatedAt: "2026-12-15T08:04:00.000Z",
    },
  ],
};
