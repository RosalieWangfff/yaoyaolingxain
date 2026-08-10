# 窑窑领先 — 数字陶瓷工坊系统

> 基于 Three.js + Vite MPA + Supabase 的沉浸式数字陶瓷创作平台，覆盖拉坯、上釉、开窑、窑藏、鉴赏完整创作链路，支持用户注册登录与作品云端存储。

## 技术架构总览

```
┌─────────────────────────────────────────────────────────────┐
│                      浏览器 (Client)                         │
│                                                              │
│  index.html ──── 拉坯页 (main.ts)        ┌──────────────┐  │
│  glaze.html ──── 上釉页 (glaze-main.ts)  │ auth-module  │  │
│  kiln.html  ──── 开窑页 (kiln-main.ts)   │  登录/注册UI │  │
│  archive.html ── 窑藏页 (archive-main.ts)│  跨页状态共享│  │
│  showcase.html ─ 鉴赏页 (showcase-main.ts)└──────────────┘  │
│                                                              │
│  Three.js WebGL │ Tailwind CSS │ localStorage │ Supabase Auth│
└──────┬─────────────────────────────────────────┬────────────┘
       │ HTTP / REST API                          │ Auth JWT
┌──────▼─────────────────────────────────────────▼────────────┐
│                 Express + Vite (Server)                       │
│                                                              │
│  server.ts ── Express 入口 + Vite 中间件                     │
│  routes/auth.ts ── 认证 API (注册/登录/登出/用户信息)        │
│  routes/works.ts ── 作品 CRUD API                            │
│  routes/index.ts ── 健康检查                                 │
│  vite.ts ── 开发模式 HMR / 生产模式静态服务                  │
└────────────────────────────┬────────────────────────────────┘
                             │ Drizzle ORM
                  ┌──────────▼──────────┐
                  │   Supabase (Cloud)   │
                  │  ├─ Auth 用户认证     │
                  │  ├─ PostgreSQL 数据库 │
                  │  └─ RLS 行级安全      │
                  └─────────────────────┘
```

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **构建** | Vite 7 | MPA 多页入口，Rollup 打包 |
| **语言** | TypeScript (strict) | 全量类型覆盖 |
| **后端** | Express 4 | API 路由 + Vite 集成 |
| **3D 引擎** | Three.js r184 | LatheGeometry 旋转体 + MeshPhysicalMaterial |
| **样式** | Tailwind CSS 3 | 原子化样式 + CSS 变量主题 |
| **字体** | Noto Serif SC | Google Fonts CN (.cn 域名) |
| **数据库** | Supabase PostgreSQL | 云端用户数据 + 作品存储 |
| **认证** | Supabase Auth | JWT 邮箱注册/登录 + RLS 行级安全 |
| **ORM** | Drizzle ORM | 类型安全 SQL 查询 + Schema 迁移 |
| **本地存储** | localStorage | Session + Archive 离线缓存 |
| **包管理** | pnpm | 仅允许 pnpm，禁止 npm/yarn |

## 页面架构 (MPA)

项目采用 **Vite MPA (Multi-Page Application)** 架构，5 个 HTML 入口对应 5 个独立页面，各自加载独立的 TypeScript 模块。

```
页面流程:  拉坯 → 上釉 → 开窑 → 窑藏 → 鉴赏
           │       │       │       │       │
          main   glaze   kiln   archive  showcase
           │       │       │       │       │
           └───────┴───────┘       │       │
               localStorage        │       │
              (PotterySession)     │       │
                          │        │       │
                          ▼        │       │
                   ┌─ 开窑入库 ──┐ │       │
                   │ localStorage │ │       │
                   │ (yyx_archive)│ │       │
                   └──────┬──────┘ │       │
                          │        │       │
                    已登录?├──是──→ │       │
                          │   ┌────▼────┐  │
                          │   │ Supabase│  │
                          │   │ works表 │  │
                          │   └────┬────┘  │
                          │        │       │
                          ▼        ▼       ▼
                    窑藏页 ←─ 合并本地+云端 ─→ 鉴赏页
```

### 页面职责

| 页面 | HTML 入口 | TS 入口 | 核心功能 |
|------|----------|---------|----------|
| **拉坯** | `index.html` | `main.ts` | 3D 陶器旋转体 + 7 种雕刻工具 + heightOffsets 系统 |
| **上釉** | `glaze.html` | `glaze-main.ts` | 6 层 Band 系统 + 底图釉色 + 纹样贴图叠加 |
| **开窑** | `kiln.html` | `kiln-main.ts` | 窑变算法 + 稀有度评定 + 入库归档 |
| **窑藏** | `archive.html` | `archive-main.ts` | 作品卡片网格 + 暗室藏宝视觉 |
| **鉴赏** | `showcase.html` | `showcase-main.ts` | 3D 模型旋转 + 信息面板 + 海报生成 |

## 核心技术路线

### 1. 3D 陶器建模 — LatheGeometry 旋转体

陶器模型基于 `THREE.LatheGeometry`，将 2D 轮廓线（profile）绕 Y 轴旋转生成 3D 旋转体。

```typescript
// profile: [底部半径, ..., 口沿半径]，通常 20-30 个采样点
const geometry = new THREE.LatheGeometry(vertices, 64 /* 周向分段 */);
```

**器型预设** (`shape-presets.ts`)：瓶(1.0)、碗(1.1)、杯(1.4)、茶壶(1.5)、雕塑(2.0)，数值为高度倍率。

### 2. 雕刻系统 — Raycaster + heightOffsets

7 种雕刻工具通过 `THREE.Raycaster` 实时检测命中点：

| 工具 | 行为 |
|------|------|
| 旋转 | OrbitControls 旋转视角 |
| 推/拉 | 沿法线方向内推/外拉顶点 |
| 提口/按压 | 绝对 Y 轴偏移（heightOffsets 系统）|
| 刮/磨 | 局部平滑/细化 |
| 切 | 局部削减 |

`heightOffsets[]` 数组与 profile 一一对应，存储每个采样点的 Y 轴偏移量，实现提口/按压的绝对高度变化。

### 3. 上釉系统 — Band 双层叠加

上釉页采用 **6 层 Band** 架构，每个 Band 由两层 Mesh 叠加：

```
┌─────────────────────────────┐
│   patternMesh (scale 1.010) │ ← 纹样贴图（transparent: true）
├─────────────────────────────┤
│   baseMesh (scale 1.005)    │ ← 底图釉色（不透明）
├─────────────────────────────┤
│   potteryMaterial (scale 1) │ ← 陶器本体
└─────────────────────────────┘
```

- **baseMesh**: `MeshPhysicalMaterial`，`color = 底图釉色`，完全不透明
- **patternMesh**: `MeshPhysicalMaterial`，`map = 纹样纹理`，`transparent: true`
- 纹样 PNG 含 RGBA 透明通道，透明区域自动露出底层底色

**底图釉色** (`glaze-bases.ts`)：13 种传统釉色（素胎/白釉/青白釉/青釉/铁红釉/钧紫釉等）

**纹样系统** (`glaze-patterns.ts`)：86 个朝代纹样，分 8 个朝代类别：

| 朝代 | key |
|------|-----|
| 商周 | shangzhou |
| 春秋战国 | chunqiu |
| 秦汉 | qinhan |
| 魏晋南北朝 | weijin |
| 隋唐 | suitang |
| 宋 | song |
| 明 | ming |
| 清 | qing |

纹样贴图参数：
```typescript
texture.wrapS = THREE.RepeatWrapping;  // 周向重复
texture.wrapT = THREE.ClampToEdgeWrapping; // 纵向不重复
texture.repeat.set(4, 1);  // 周向重复 4 次
```

### 4. 数据流与持久化

```
拉坯页 ──saveSession()──→ localStorage (yyx_current_session)
   │                          │
   ▼                          ▼
上釉页 ──persistBandsToSession()──→ 追加 bands 字段
   │                          │
   ▼                          ▼
开窑页 ──addToArchive()──→ localStorage (yyx_archive)
   │       清空 session        │
   │                          ▼
窑藏页 ←──loadArchive()─── gallery_works
   │
   ▼
鉴赏页 ←── 单条 ArchiveEntry
```

**核心数据结构** (`session-store.ts`)：

| 接口 | 用途 |
|------|------|
| `PotterySession` | 创作过程状态：profile / heightOffsets / shape / bands |
| `AppliedBand` | 单个 Band 状态：patternId / patternImage / baseId / opacity |
| `ArchiveEntry` | 归档完整记录：profile / bands / result（稀有度+窑变信息）|

### 5. 窑变算法

开窑时基于 `kiln-config.json` 的概率表，随机生成窑变结果：

- 稀有度：N → R → SR → SSR → UR（概率递减）
- 结果包含：釉色名、副标题、文化彩蛋文本

### 6. 用户认证与云存储

系统采用 **Supabase Auth + PostgreSQL + RLS** 三层架构实现用户身份管理与作品云端持久化。

#### 认证架构

```
┌───────────────────────────────────────────────────┐
│  前端 auth-module.ts (跨页共享)                     │
│  ├─ 左上角用户按钮 → 登录/注册弹窗                   │
│  ├─ localStorage 持久化 access_token               │
│  ├─ 登录状态广播 (CustomEvent: auth-state-change)  │
│  └─ 自动检测登录态 (页面加载时 /api/auth/me)        │
└───────────────────┬───────────────────────────────┘
                    │ fetch + Bearer token
┌───────────────────▼───────────────────────────────┐
│  后端 routes/auth.ts                               │
│  ├─ POST /api/auth/register  → Supabase signUp    │
│  ├─ POST /api/auth/login     → signInWithPassword │
│  ├─ GET  /api/auth/me        → getUser(token)     │
│  └─ POST /api/auth/logout    → signOut            │
└───────────────────┬───────────────────────────────┘
                    │ Supabase JS SDK
┌───────────────────▼───────────────────────────────┐
│  Supabase Auth Service                             │
│  ├─ JWT 令牌签发与验证                              │
│  ├─ 邮箱密码认证                                    │
│  └─ 开发环境自动确认邮箱 (autoConfirm: true)        │
└───────────────────────────────────────────────────┘
```

#### 作品云存储架构

```
┌──────────────┐     已登录?      ┌──────────────┐
│   开窑页      │ ──────────────→ │ POST /api/works│
│  addToArchive │                 │ 自动上传云端    │
└──────┬───────┘                 └───────┬──────┘
       │                                  │
       ▼ localStorage                     ▼ Supabase DB
  yyx_archive                        works 表 (RLS)
       │                                  │
       └──────────┐    ┌──────────────────┘
                  ▼    ▼
           ┌──────────────┐
           │   窑藏页       │ ← 合并本地 + 云端作品
           │  云端带☁标识   │
           └──────┬───────┘
                  │
           ┌──────▼───────┐
           │   鉴赏页       │
           │ source=cloud  │ ← 从 API 加载云端作品
           └──────────────┘
```

#### 数据库表结构

```sql
-- works 表：用户作品云端存储
CREATE TABLE works (
  id          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id     UUID NOT NULL REFERENCES auth.users(id),
  title       TEXT NOT NULL,
  shape_name  TEXT NOT NULL DEFAULT 'bottle',
  profile     JSONB,           -- 轮廓采样点数组
  height_offsets JSONB,        -- Y轴偏移量数组
  bands       JSONB,           -- Band状态 (patternId/baseId/...)
  result      JSONB,           -- 窑变结果 (稀有度+釉色)
  thumbnail   TEXT,            -- 缩略图 base64/URL
  rarity      TEXT DEFAULT 'N',-- N/R/SR/SSR/UR
  created_at  TIMESTAMPTZ DEFAULT now(),
  updated_at  TIMESTAMPTZ
);

-- RLS：用户只能访问自己的作品
ENABLE ROW LEVEL SECURITY ON works;
-- SELECT/INSERT/UPDATE/DELETE 均限制 (SELECT auth.uid()) = user_id
```

#### 后端 API 清单

| 方法 | 路径 | 说明 | 认证 |
|------|------|------|------|
| POST | `/api/auth/register` | 注册（邮箱+密码+昵称） | 否 |
| POST | `/api/auth/login` | 登录，返回 JWT | 否 |
| GET | `/api/auth/me` | 获取当前用户信息 | Bearer |
| POST | `/api/auth/logout` | 登出 | Bearer |
| GET | `/api/works` | 获取用户所有作品 | Bearer |
| POST | `/api/works` | 创建新作品 | Bearer |
| GET | `/api/works/:id` | 获取单个作品详情 | Bearer |
| DELETE | `/api/works/:id` | 删除作品 | Bearer |

### 7. 缩略图优化

86 张原始纹样 PNG（72.8MB）→ 128×128 缩略图（1.5MB）：

- `/patterns-thumb/` — 缩略图，用于 UI 预览列表
- `/patterns/` — 原图，仅 3D 贴图时通过 TextureLoader 加载

## 项目结构

```
├── scripts/                # 构建与启动脚本
│   ├── build.sh            # 构建脚本
│   ├── dev.sh              # 开发环境启动
│   ├── prepare.sh          # 预处理
│   └── start.sh            # 生产环境启动
├── server/                 # 服务端
│   ├── routes/
│   │   ├── index.ts        # 健康检查 API
│   │   ├── auth.ts         # 认证 API (注册/登录/登出/用户信息)
│   │   └── works.ts        # 作品 CRUD API
│   ├── server.ts           # Express 入口
│   └── vite.ts             # Vite 中间件集成
├── server/src/storage/database/  # Supabase 数据库层
│   ├── supabase-client.ts # Supabase 客户端初始化
│   └── shared/schema.ts   # Drizzle ORM Schema (works 表)
├── src/                    # 前端源码
│   ├── main.ts             # 拉坯页 (3D雕刻交互)
│   ├── glaze-main.ts       # 上釉页 (Band双层+纹样贴图)
│   ├── kiln-main.ts        # 开窑页 (窑变算法+入库+云同步)
│   ├── archive-main.ts     # 窑藏列表页 (卡片网格+云端合并)
│   ├── showcase-main.ts    # 鉴赏页 (3D模型+信息面板+云端加载)
│   ├── poster-generator.ts # 分享海报生成
│   ├── index.ts            # 客户端公共入口
│   ├── index.css           # 全局样式 (Tailwind 指令)
│   ├── data/               # 数据层
│   │   ├── glaze-patterns.ts   # 86个纹样数据
│   │   ├── glaze-bases.ts      # 13种底图釉色
│   │   ├── shape-presets.ts    # 器型预设
│   │   ├── color-configs.ts    # 泥料颜色
│   │   └── pottery-patterns.ts # 纹样配置
│   └── shared/             # 共享模块
│       ├── session-store.ts    # Session + Archive 持久化
│       ├── auth-module.ts      # 登录注册 UI + 跨页状态共享
│       ├── mobile-detect.ts    # 设备性能分级
│       └── teapot-extras.ts    # 茶壶配件 (壶嘴/把手)
├── public/                 # 静态资源
│   ├── patterns/           # 纹样原图 (86 PNG)
│   ├── patterns-thumb/     # 纹样缩略图 (128×128)
│   └── data/               # 外置 JSON 数据
│       ├── patterns.json       # 纹样配置
│       ├── kiln-config.json    # 窑变配置
│       ├── culture-eggs.json   # 文化彩蛋
│       └── shape-presets.json  # 器型预设
├── index.html              # 拉坯页入口
├── glaze.html              # 上釉页入口
├── kiln.html               # 开窑页入口
├── archive.html            # 窑藏页入口
├── showcase.html           # 鉴赏页入口
├── vite.config.ts          # Vite MPA 配置
├── tsconfig.json           # TypeScript 配置
└── package.json            # 依赖管理
```

## 开发命令

```bash
# 安装依赖
pnpm install

# 启动开发服务器 (HMR 热更新)
coze dev

# TypeScript 类型检查
pnpm ts-check

# ESLint 检查
pnpm lint

# 构建生产版本
coze build

# 启动生产服务器
coze start
```

## Vite MPA 配置

```typescript
// vite.config.ts
export default defineConfig({
  build: {
    rollupOptions: {
      input: {
        main: resolve(__dirname, 'index.html'),     // 拉坯
        glaze: resolve(__dirname, 'glaze.html'),     // 上釉
        kiln: resolve(__dirname, 'kiln.html'),       // 开窑
        archive: resolve(__dirname, 'archive.html'), // 窑藏
        showcase: resolve(__dirname, 'showcase.html'),// 鉴赏
      },
    },
  },
});
```

## 服务端架构

```
server.ts
  ├── Express 中间件 (JSON 解析 / 请求日志 / CORS)
  ├── API 路由 (/api/*)
  │   ├── routes/auth.ts   → Supabase Auth (注册/登录/登出/用户信息)
  │   ├── routes/works.ts  → Supabase DB   (作品 CRUD, Drizzle ORM)
  │   └── routes/index.ts  → 健康检查
  └── Vite 集成
       ├── 开发模式: Vite middleware (HMR, 实时编译)
       └── 生产模式: express.static (dist/ 目录)
```

端口通过环境变量 `DEPLOY_RUN_PORT` 读取，禁止硬编码。

## 跨页面数据传递

页面间通过 `localStorage` + `Supabase 云端` 双通道共享数据：

| Key / 来源 | 内容 | 写入 | 读取 |
|------------|------|------|------|
| `yyx_current_session` (localStorage) | PotterySession (profile/bands/offsets) | 拉坯/上釉页 | 上釉/开窑页 |
| `yyx_archive` (localStorage) | ArchiveEntry[] (最多50条) | 开窑页 | 窑藏/鉴赏页 |
| `yyx_auth_token` (localStorage) | Supabase JWT access_token | 登录成功时 | 所有页面(认证请求) |
| `works` 表 (Supabase) | 云端作品完整数据 | 开窑页(已登录时自动上传) | 窑藏/鉴赏页 |

**未登录**：仅使用 localStorage 本地存储。
**已登录**：开窑入库时自动同步到云端，窑藏页合并展示本地+云端作品（云端带☁标识）。
