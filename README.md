# BA8AKA · Signal & Craft (v2.0)

基于 **Next.js 15 (Standalone) + TypeScript + Tailwind CSS + 阿里云 OSS + 零依赖原子 JSON 数据层** 构建的 BA8AKA 个人数字空间。

## 为什么这套方案特别适合阿里云 2C2G 服务器？
- **告别 MongoDB**：零额外数据库进程，常驻内存仅约 **80–120 MB**（PM2 限制 320MB 堆上限），彻底消除 2G 服务器 OOM 焦虑。
- **零原生二进制 / GLIBC 兼容坑**：不使用 `better-sqlite3`、`sharp`、`exiftool-vendored` 等重型 C++/Perl 原生依赖；EXIF 解析（`exifr`）与 16 分区影调直方图全部在浏览器端完成，GitHub Actions 构建产物可直接在任意 Linux 发行版上运行。
- **GitHub Actions 精简 Standalone 发布**：只在 CI 里编译，打包极简的 `.next/standalone`（无需在服务器上运行 `pnpm install` 或 `next build`），每次发布自动软链 `/srv/ba8aka/shared/data` 保证数据零丢失。
- **全站统一鉴权**：中间件采用默认拒绝写操作策略（`POST/PUT/PATCH/DELETE` 仅放行明确白名单），私人待办与需求接口 `GET` 同样严格校验管理员 JWT。

## 本地开发
```bash
pnpm install
cp .env.example .env.local
pnpm dev
```
- 前台地址：`http://localhost:3000`
- 后台登录：`http://localhost:3000/login`（默认开发账号 `ba8aka`，密码见 `.env.local`）

## 阿里云 2C2G 服务器首次初始化

1. 安装 Node.js 20 与 PM2：
```bash
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs
sudo npm i -g pm2
pm2 startup
```

2. 创建共享目录与环境变量文件：
```bash
sudo mkdir -p /srv/ba8aka/releases /srv/ba8aka/shared/data /srv/ba8aka/shared/uploads
sudo chown -R $USER:$USER /srv/ba8aka
nano /srv/ba8aka/shared/.env.local
```
参考 `.env.example` 填入：
```env
NEXT_PUBLIC_BASE_URL=https://你的域名
DATA_DIR=/srv/ba8aka/shared/data
ADMIN_USERNAME=ba8aka
ADMIN_PASSWORD=请设置强密码
JWT_SECRET=请设置至少32位随机字符串
OSS_REGION=oss-cn-chengdu
OSS_BUCKET=你的Bucket
OSS_ACCESS_KEY_ID=你的AK
OSS_ACCESS_KEY_SECRET=你的SK
```
> 若上线初期先用 HTTP IP 测试登录，可临时加一行 `COOKIE_SECURE=false`；配好 Nginx HTTPS 后删掉即可。

3. 在 GitHub 仓库 → `Settings → Secrets and variables → Actions` 配置：
- `SSH_HOST`：阿里云服务器公网 IP
- `SSH_USER`：SSH 用户名（如 `ubuntu` 或 `root`）
- `SSH_KEY`：SSH 私钥
- `SSH_PORT`：（可选，默认 22）
- `NEXT_PUBLIC_BASE_URL`：站点完整域名（如 `https://ba8aka.com`）

4. 推送代码到 `main` 或 `master` 分支即可触发自动构建与部署！

## 数据备份与迁移
登录 `/admin` 后，左侧边栏提供 **「导出备份」** 与 **「恢复」** 按钮，可一键下载/导入包含全站 14 个数据模块的单个 JSON 快照；服务器侧所有数据文件均持久化在 `/srv/ba8aka/shared/data/*.json`。
