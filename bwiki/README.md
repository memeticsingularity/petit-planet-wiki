# 星布谷地 BWIKI 代码板块

集中存放、维护与优化 [星布谷地 BWIKI](https://wiki.biligame.com/xbgd) 的模板、
页面 wikitext 与 MediaWiki JS / CSS。与主站（`frontend/` + `backend/`）解耦：
主站消费图鉴数据，本目录负责线上 Wiki 自身的功能代码。

## 目录结构

```text
bwiki/
├─ manifest.json            # 线上页面标题 ↔ 本地文件路径映射（同步与校验的唯一清单）
├─ templates/               # 模板命名空间：模板:筛选按钮 → templates/filter-button.wiki
│  └─ creature-filter-row.wiki # 模板:生物筛选/行
├─ pages/                   # 主命名空间页面：生物筛选 → pages/creature-filter.wiki
├─ mediawiki/               # MediaWiki: 命名空间 JS / CSS（本地名统一英文 kebab-case）
│  ├─ xbgd-filter.js
│  ├─ xbgd-collect.js
│  ├─ xbgd-header.css
│  └─ common.css
├─ tools/
│  ├─ sync.py               # 从 BWIKI 拉取 / 对比差异 / 安全推送（仅标准库）
│  └─ check.py              # 本地静态检查（JS 语法、wikitext 配对、冗余写法提示）
├─ docs/                    # 需求文档（REQ）与开发记录（DEV），见 docs/README.md
├─ presets/                 # 标准变更出厂闸门（standard-change-gate.md）
└─ skill/                   # 随仓库维护的 DSH 技能源文件（安装至 ~/.dsh/skills/petit-planet-bwiki/）
```

## 当前收录的筛选系统

| 线上页面 | 本地文件 | 作用 |
| --- | --- | --- |
| `模板:筛选按钮` | `templates/filter-button.wiki` | 输出 `.xbgd-fbtn`，支持多值、`值#显示名`、`~*通配符*`、`限定=组:值` 与 `交集=是` |
| `模板:筛选器` | `templates/filter-bar.wiki` | 输出工具栏容器并通过 `ResourceLoader` 按需加载 `XbgdFilter.js` |
| `MediaWiki:XbgdFilter.js` | `mediawiki/xbgd-filter.js` | 按钮筛选、多关键词搜索、计数、表头排序、分页、`xbgd.filter.update` 钩子 |
| `生物筛选` | `pages/creature-filter.wiki` | 类别→类型→细分三级表、展馆→展台二级表，以及 3 个 `#ask` 数据查询 |
| `模板:生物筛选/行` | `templates/creature-filter-row.wiki` | 把 SMW 查询字段映射为 `data-param1`～`data-param13` 与 `data-name` |
| `模板:勾勾册` / `MediaWiki:XbgdCollect.js` | `templates/collect-book.wiki` / `mediawiki/xbgd-collect.js` | 收集进度、未收集/已收集视图（通过 `setPredicate` 接入筛选器） |

## 日常工作流

以下命令均在仓库根目录执行，使用 `backend/.venv` 或系统 Python 3.10+ 均可：

```powershell
# 1. 拉取线上最新源码（首次或开始改之前先跑，记录 revid 基线）
python bwiki/tools/sync.py pull

# 2. 编辑本地文件后做静态检查
python bwiki/tools/check.py

# 3. 对比本地修改与线上最新内容的 diff
python bwiki/tools/sync.py diff --page 生物筛选

# 4. 预览推送 diff（默认不写入线上）
python bwiki/tools/sync.py push --page 生物筛选

# 5. 确认无误后正式推送（需先设置已登录 BWIKI 的 Cookie 环境变量）
$env:BWIKI_COOKIE = "你的会话Cookie"
python bwiki/tools/sync.py push --page 生物筛选 --apply --summary "合并重复 #ask 查询并简化筛选按钮参数"
```

> **安全约定**
> - 本地文件与线上源码保持逐字节一致（统一 LF 换行），不往源码里塞本地标记注释。
> - 拉取时记录的线上 `revid` 保存在 `artifacts/bwiki-sync/state.json`（已 gitignore）。
>   若推送前发现线上 `revid` 已变化，工具会拒绝覆盖，需先重新 `pull` 合并网页端的改动。
> - 每次 `push` 仅允许一个页面，且必须显式加 `--apply` 才会真正提交。
> - 在 BWIKI 网页端直接修改过代码后，请回到本地执行一次 `pull`，避免下次推送回滚他人修改。

## 新增页面到板块

1. 在 `manifest.json` 的 `pages` 数组里添加 `title`、`path`、`group` 与 `note`
   （未上线的新页面草稿标记 `"draft": true`）。
   **命名规范**：`title` 填线上原始中文标题，`path` 一律使用英文小写 kebab-case
   （如 `pages/nature-hall-filter.wiki`、`templates/creature-filter-row.wiki`），
   本地目录与文件名禁止出现中文或空格。
2. 运行 `python bwiki/tools/sync.py pull --page "模板:xxx"` 拉取基线。
3. 运行 `python bwiki/tools/check.py` 确认登记完整。

## 规范与优化记录

- 每次改动前必须过 [标准变更出厂 Preset（六道闸门）](presets/standard-change-gate.md)，
  改样式/脚本/复用模板须先立项 REQ 并记录 DEV。
- [文档中心索引](docs/README.md)：写作规范、需求模板与全部 REQ / DEV 列表。
- [REQ-000 图鉴筛选系统整体优化](docs/requirements/REQ-000-filter-system-overall-optimization.md)
- [REQ-001 筛选表格自适应与吸顶表头优化](docs/requirements/REQ-001-filter-table-responsive-sticky-header.md)
