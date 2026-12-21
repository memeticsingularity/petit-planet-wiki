# 星布谷地 · 万象手账

一个非官方的《星布谷地》玩家 Wiki，目标是把游戏里的 **万象收藏** 做成一本轻盈、
好查、可以长期维护的图鉴手账。

项目采用前后端分离结构：React + TypeScript 前端，FastAPI + SQLite 后端。
默认浅色纸感主题，首批开放「植物 / 生物 / 菜肴」三本分册，共收录 725 条图鉴条目。

![万象手账首页](docs/assets/preview-home.png)

## 当前进度

- [x] 项目骨架、Git LFS、忽略规则与开发文档
- [x] 分类 → 章节 → 分组 → 条目的数据模型
- [x] 725 条图鉴数据（植物 215 / 生物 335 / 菜肴 175，来自 BWIKI 全量导入）
- [x] 图鉴只读 API + 勾勾册状态读写 API、筛选、搜索、Swagger / ReDoc / OpenAPI
- [x] 首页、万象收藏总览、分类页、条目详情、搜索页、关于页
- [x] 678 张条目图（初始截图 + BWIKI 图标），42 条缺图回退分类图标
- [x] 分类页改版：顶部全量筛选条 + 左侧本册目录，卡片 / 条件表双视图
- [x] 结构化筛选字段（生物五项出没条件、植物获取方式 / 成熟周期、菜肴难度 / 调味）
- [x] 菜肴同步 BWIKI 新版「食物」模板（编号 / 品质 / 食材配方 / 烹饪参数 / 升阶 / 首次探索），列表与详情页勾勾册实时联动
- [x] 勾勾册持久化到项目本地记忆目录 `backend/var/memory/collections.json`（换浏览器不丢，重建图鉴库不影响，断连自动暂存补写）
- [ ] 家具 / 服饰 / 杂物分册
- [ ] 部分隐藏菜谱的难度、效果与售价校对
- [ ] 移动端适配（当前只做 PC Web）

![植物分册 · 标本卡视图](docs/assets/preview-category-plants.png)

![生物分册 · 条件表视图](docs/assets/preview-category-creatures.png)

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
| 根目录 | `.\scripts\check.ps1` | 一键校验 seed、跑测试、类型检查与构建 |

## 目录结构

```text
.
├─ backend/
│  ├─ app/
│  │  ├─ api/                    # health / collections / entries / search / meta / state
│  │  ├─ data/seed.json          # 图鉴内容源文件（单一事实源）
│  │  ├─ static/images/entries/  # 678 张条目图（Git LFS）
│  │  ├─ config.py               # 环境配置（PPW_ 前缀）
│  │  ├─ database.py             # SQLAlchemy 引擎与会话
│  │  ├─ models.py               # Category / Section / Group / Entry
│  │  ├─ schemas.py              # API 响应模型
│  │  ├─ services.py             # 查询与 ORM → Schema 转换
│  │  ├─ seed.py                 # 幂等导入 / 重置
│  │  ├─ state_store.py          # 本地记忆目录 JSON 读写（原子替换 + 写锁）
│  │  └─ main.py                 # FastAPI 应用入口
│  ├─ tests/                     # 12 个接口测试
│  └─ var/                       # SQLite 与本地记忆目录 memory/（忽略提交）
├─ frontend/
│  ├─ public/images/             # 首页主视觉（Git LFS）
│  └─ src/
│     ├─ components/             # 导航、搜索弹层、标本卡、条件表、筛选与目录
│     ├─ pages/                  # 首页 / 总览 / 分类 / 详情 / 搜索 / 关于
│     ├─ lib/                    # API 客户端、类型、hooks、图鉴视图配置
│     └─ styles/                 # tokens / base / components / pages / catalog / responsive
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
├─ bwiki/                        # BWIKI 线上模板 / JS / 页面源码与同步优化工具（见 bwiki/README.md）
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
- **结构化筛选**：条目带 `facets` 字段（生物的地区 / 出没地 / 活跃季节 / 出没时间 / 活跃天气，
  植物的类别 / 获取方式 / 成熟周期，菜肴的难度 / 调味 / 厨具），分类页据此生成筛选器与表格列；
- **数据来源**：以 BWIKI 图鉴页全量导入，保留最初 35 条游戏内截图校对数据；`total_count` 使用 BWIKI 当前收录数；
- **未知条目**：BWIKI 尚未建页的条目不编造，条件缺失统一写「待补」；
- **资料待补**：缺少游戏内数值的条目标记 `is_stub=true`，界面显示“待补”而不是猜测。

详细字段见 [数据规范](docs/DATA.md)；接口按「一个接口一份文档」整理在
[API 文档目录](docs/api/README.md)。

## 分类页怎么读

每个分册顶部是筛选条，左侧是固定的本册目录，右侧是内容区，可在两种视图间切换：

| 分册 | 默认视图 | 适合 |
| --- | --- | --- |
| 植物 | 标本卡 | 看外观、简介与成熟周期 |
| 生物 | 条件表 | 横着比较出没地、季节、时间与天气 |
| 菜肴 | 图鉴卡 | 按难度与类别翻找 |

- 筛选条全量枚举每个维度的选项（含出现次数），不做下拉折叠；
- 目录按章节 / 分组定位，滚动时高亮当前章节；
- 筛选条件可叠加，命中数量实时更新，已选条件会显示成可单独移除的标签；
- 条件表可点表头排序，未确认的字段统一显示「待补」；
- 当前只做 PC Web 布局。

## 设计基调

浅色、温暖、像一本摊在木桌上的收藏手账：

- 背景：奶油纸色 `#f8f4e9`，配低饱和绿色、蜂蜜黄与黏土橙；
- 标题：衬线体增加“册页感”，正文使用系统无衬线字体保证中文可读性；
- 图片：透明底条目图配径向遮罩，融入卡片而不是贴在白色方格上；
- 分类页：册页编号 + 虚线圆环 + 细分割线，向“标本纸 / 田野手账”靠拢；
- 动效：只保留进入与 hover 的轻微位移，尊重 `prefers-reduced-motion`；
- 主题：只启用 light `color-scheme`，避免系统暗色模式反转游戏素材。

## 配置

### 后端

复制 `backend/.env.example` 为 `backend/.env`，按需修改：

| 变量 | 默认值 | 说明 |
| --- | --- | --- |
| `PPW_DATABASE_URL` | `sqlite:///backend/var/wiki.db` | SQLAlchemy 数据库 URL |
| `PPW_MEMORY_DIR` | `backend/var/memory` | 勾勾册等个人状态的本地 JSON 存储目录 |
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

首批 35 张条目图来自游戏截图并做了去背处理；其余图标来自 BWIKI。
来源、处理方式与版权说明见 [docs/ASSETS.md](docs/ASSETS.md)。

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
