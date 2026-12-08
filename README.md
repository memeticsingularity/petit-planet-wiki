# 星布谷地 · 万象手账

一个非官方的《星布谷地》玩家 Wiki，目标是把游戏里的 **万象收藏** 做成一本轻盈、
好查、可以长期维护的图鉴手账。

项目采用前后端分离结构：React + TypeScript 前端，FastAPI + SQLite 后端。
默认浅色纸感主题，首批开放「植物 / 生物 / 菜肴」三本分册，共收录 35 条图鉴条目。

![万象手账首页](docs/assets/preview-home.png)

## 当前进度

- [x] 项目骨架、Git LFS、忽略规则与开发文档
- [x] 分类 → 章节 → 分组 → 条目的数据模型
- [x] 35 条首批图鉴数据（植物 13 / 生物 18 / 菜肴 4）
- [x] 只读 API、筛选、搜索、Swagger / ReDoc / OpenAPI
- [x] 首页、万象收藏总览、分类页、条目详情、搜索页、关于页
- [x] 条目图片裁剪与透明底处理，按来源标注“资料待补”
- [x] 接口测试与本地截图验收
- [ ] 家具 / 服饰 / 杂物分册
- [ ] 后台编辑器与玩家收藏进度
- [ ] 移动端细节打磨（当前优先桌面体验）

![条目详情页](docs/assets/preview-entry.png)

## 技术栈

| 层 | 选型 | 说明 |
| --- | --- | --- |
| 前端 | React 19 + TypeScript + Vite | 无 UI 框架，手写设计令牌与组件 |
| 路由 | React Router | 分类 / 条目 / 搜索 / 关于 |
| 图标 | Lucide React | 统一线性图标，Logo 与稀有度图形为手写 SVG |
| 后端 | FastAPI + Pydantic | 自动生成 OpenAPI 与 Swagger UI |
| 数据层 | SQLAlchemy 2 + SQLite | 启动时从 JSON 导入，零外部依赖 |
| 内容源 | `backend/app/data/seed.json` | 可 review、可 diff 的单一事实源 |
| 图片 | 本地静态目录 + Git LFS | 由后端 `/static` 提供 |

## 快速开始

### 1. 后端

```powershell
cd backend
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
python -m uvicorn app.main:app --reload --port 8000
```

首次启动会创建 `backend/var/wiki.db`，并从 `backend/app/data/seed.json` 导入内容。

- Swagger UI：<http://127.0.0.1:8000/docs>
- ReDoc：<http://127.0.0.1:8000/redoc>
- OpenAPI JSON：<http://127.0.0.1:8000/api/v1/openapi.json>

### 2. 前端

```powershell
cd frontend
pnpm install
pnpm dev
```

打开 <http://127.0.0.1:5173>。Vite 会把 `/api` 与 `/static` 代理到
`http://127.0.0.1:8000`，因此不需要在前端写死后端地址。

> 前端不内置业务数据，所有分类、条目与统计都从 API 读取。

### 3. 桌面快捷方式

仓库提供一键启动脚本 [scripts/launch-wiki.ps1](scripts/launch-wiki.ps1)：

```powershell
.\scripts\launch-wiki.ps1
```

它会按需启动后端与前端、等待服务就绪，然后优先用华为浏览器打开
<http://127.0.0.1:5173/>；未安装华为浏览器时回退系统默认浏览器。若服务已在运行，
则直接打开页面，不重复启动。

本机桌面快捷方式已创建为「星布谷地 · 万象手账」，图标使用游戏图标。快捷方式目标：

```text
C:\Windows\System32\WindowsPowerShell\v1.0\powershell.exe
-ExecutionPolicy Bypass -NoProfile -WindowStyle Hidden -File "<repo>\scripts\launch-wiki.ps1"
```

> 使用 Windows PowerShell 5.1 隐藏执行；脚本内部用 .NET `ProcessStartInfo`
> 启动服务，避免 `Start-Process` 等待子进程导致快捷方式挂起。

## 常用命令

| 位置 | 命令 | 说明 |
| --- | --- | --- |
| `backend/` | `.\.venv\Scripts\python.exe -m pytest` | 运行接口测试 |
| `backend/` | `.\.venv\Scripts\python.exe -m app.seed --reset` | 清空并重建图鉴数据 |
| `backend/` | `.\.venv\Scripts\python.exe -m app.export_openapi` | 导出 `docs/openapi.json` |
| `frontend/` | `pnpm typecheck` | TypeScript 类型检查 |
| `frontend/` | `pnpm build` | 生产构建 |
| `frontend/` | `pnpm preview` | 预览生产构建 |
| 根目录 | `.\scripts\check.ps1` | 一键运行测试、类型检查与构建 |

## 目录结构

```text
.
├─ backend/
│  ├─ app/
│  │  ├─ api/                    # health / collections / entries / search / meta
│  │  ├─ data/seed.json          # 图鉴内容源文件（单一事实源）
│  │  ├─ static/images/entries/  # 35 张透明底条目图（Git LFS）
│  │  ├─ config.py               # 环境配置（PPW_ 前缀）
│  │  ├─ database.py             # SQLAlchemy 引擎与会话
│  │  ├─ models.py               # Category / Section / Group / Entry
│  │  ├─ schemas.py              # API 响应模型
│  │  ├─ services.py             # 查询与 ORM → Schema 转换
│  │  ├─ seed.py                 # 幂等导入 / 重置
│  │  └─ main.py                 # FastAPI 应用入口
│  ├─ tests/                     # 9 个接口测试
│  └─ var/                       # SQLite 运行时数据（忽略提交）
├─ frontend/
│  ├─ public/images/             # 首页主视觉（Git LFS）
│  └─ src/
│     ├─ components/             # 导航、搜索弹层、卡片、状态组件
│     ├─ pages/                  # 首页 / 总览 / 分类 / 详情 / 搜索 / 关于
│     ├─ lib/                    # API 客户端、类型、hooks
│     └─ styles/                 # tokens / base / components / pages / responsive
├─ docs/
│  ├─ api/                       # API 文档目录（一个接口一份文档）
│  │  ├─ README.md               # 目录与通用约定
│  │  ├─ 01-health.md
│  │  ├─ 02-collections.md
│  │  ├─ 03-collection-detail.md
│  │  ├─ 04-entries.md
│  │  ├─ 05-entry-detail.md
│  │  ├─ 06-search.md
│  │  └─ 07-meta.md
│  ├─ DATA.md                    # 数据结构与录入约定
│  ├─ ASSETS.md                  # 素材来源、处理方式与版权
│  ├─ openapi.json               # 导出的 OpenAPI 规范
│  └─ assets/                    # README 预览截图（Git LFS）
├─ scripts/                      # 开发辅助脚本（本地验收）
├─ .gitattributes                # Git LFS 与换行规则
├─ .gitignore
└─ .editorconfig
```

## 数据与 API 设计

```text
分类 Category（植物 / 生物 / 菜肴）
└─ 章节 Section（作物 / 水生生物 / 炒菜 …）
   └─ 分组 Group（番茄 / 鱼荡四季 …）
      └─ 条目 Entry（番茄 / 草鱼 / 炒鲜蔬 …）
```

- **内容源**：`backend/app/data/seed.json`，逐条 review 后再导入；
- **运行时**：SQLite，启动时按 slug 幂等更新，不依赖外部数据库；
- **接口**：只读 REST，路径版本为 `/api/v1`；
- **图片**：后端 `/static` 提供，通过 Git LFS 管理；
- **未知条目**：暂不入库，只在分类/分组上保留官方图鉴总数，避免伪造内容；
- **资料待补**：缺少游戏内数值的条目标记 `is_stub=true`，界面显示“待补”而不是猜测。

详细字段见 [数据规范](docs/DATA.md)；接口按「一个接口一份文档」整理在
[API 文档目录](docs/api/README.md)。

## 设计基调

浅色、温暖、像一本摊在木桌上的收藏手账：

- 背景：奶油纸色 `#f8f4e9`，配低饱和绿色、蜂蜜黄与黏土橙；
- 标题：衬线体增加“册页感”，正文使用系统无衬线字体保证中文可读性；
- 图片：透明底条目图配径向遮罩，融入卡片而不是贴在白色方格上；
- 动效：只保留进入与 hover 的轻微位移，尊重 `prefers-reduced-motion`；
- 栅格：桌面四至五列，平板三列，手机两列（细节仍在打磨）；
- 主题：只启用 light `color-scheme`，避免系统暗色模式反转游戏素材。

## 配置

### 后端

复制 `backend/.env.example` 为 `backend/.env`，按需修改：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PPW_DATABASE_URL` | `sqlite:///backend/var/wiki.db` | SQLAlchemy 数据库 URL |
| `PPW_CORS_ORIGINS` | `http://127.0.0.1:5173,http://localhost:5173` | 允许的前端来源 |
| `PPW_SEED_ON_START` | `true` | 空库时自动导入 |
| `PPW_DEBUG` | `true` | 调试开关 |

### 前端

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `VITE_API_BASE_URL` | `/api/v1` | API 根路径 |
| `VITE_ASSET_BASE_URL` | 空 | 静态资源根路径 |
| `VITE_API_DOCS_URL` | `http://127.0.0.1:8000/docs` | 页脚接口文档链接 |

生产部署时可以让 Nginx 同域反向代理 `/api` 与 `/static`，也可以将前端静态产物与
API 分域部署，再通过上述变量指向完整地址。

## 素材与免责声明

本站为非官方玩家资料站，与游戏开发 / 发行方无隶属关系。游戏内截图、名称与美术
素材版权归原权利方所有，仅用于资料展示与交流。

首批条目图经过裁剪与透明底处理，来源截图及处理方式见
[docs/ASSETS.md](docs/ASSETS.md)。

## Git 与 LFS

- 提交信息使用 `feat / fix / docs / chore` 前缀；
- 图片必须通过 Git LFS 提交，首次克隆执行：

```powershell
git lfs install
git lfs pull
```

- 运行时数据库、虚拟环境、`node_modules`、构建产物与本地验收截图均已在
  `.gitignore` 中排除。

## License

代码以学习交流为目的开源；游戏内容与美术版权归原权利方所有，不适用于代码许可证。
