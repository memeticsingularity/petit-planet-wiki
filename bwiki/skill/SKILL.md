---
name: petit-planet-bwiki
description: 星布谷地（Petit Planet / xbgd）BWIKI 代码板块（petit-planet-wiki/bwiki/）的维护与优化出厂闸门。适用于：改 wiki.biligame.com/xbgd 的模板（筛选按钮、筛选器、勾勾册、生物筛选/行）、页面 wikitext（生物筛选等）、MediaWiki 脚本与样式（XbgdFilter.js、XbgdCollect.js、Common.css）；排查窗口缩放导致的表头下移留白/遮挡首行、窄屏断词或列隐藏、筛选计数与父子联动异常；以及执行 REQ 需求立项、DEV 开发记录、sync.py 拉取/对比/推送等标准变更流程。
---

# 星布谷地 BWIKI 代码维护 — 操作手册与出厂闸门

> **触发即执行**：凡是涉及 `wiki.biligame.com/xbgd` 线上代码、`bwiki/` 目录、图鉴筛选/勾勾册/表格样式的改动，
> 一律按本技能的标准 Preset 执行，**六道闸门任一 fail 不许推送或交差**。
> 仓库根目录：`J:\memeticsingularity\IdeaProjects\game-wiki\petit-planet-wiki`（Windows PowerShell）。

## 0. 一分钟上手

| 要做的事 | 命令（仓库根目录执行，用系统 python 或 `backend\.venv\Scripts\python.exe`） |
| --- | --- |
| 拉取全部登记页面的线上最新源码 | `python bwiki/tools/sync.py pull` |
| 只拉取/对比单个页面 | `python bwiki/tools/sync.py pull --page "模板:筛选按钮"` / `diff --page ...` |
| 本地静态检查（JS 语法 + wikitext 配对 + 优化提示） | `python bwiki/tools/check.py` |
| 预览推送 diff（默认不写线上） | `python bwiki/tools/sync.py push --page "生物筛选"` |
| 正式推送单页（需先设 `$env:BWIKI_COOKIE`） | `python bwiki/tools/sync.py push --page "生物筛选" --apply --summary "REQ-xxx：..."` |

## 1. 仓库板块地图（`bwiki/`）

| 路径 | 对应线上内容 | 关键说明 |
| --- | --- | --- |
| `manifest.json` | 页面标题 ↔ 本地路径清单 | 新页面先登记再 pull |
| `templates/filter-button.wiki` | `模板:筛选按钮` | 位置参数 1=组号、2=筛选值；支持 `值#显示名`、`~*通配符*`、`限定=组:值`、`交集=是` |
| `templates/filter-bar.wiki` | `模板:筛选器` | 通过 `{{ResourceLoader|MediaWiki:XbgdFilter.js}}` 按需加载 |
| `mediawiki/xbgd-filter.js` | `MediaWiki:XbgdFilter.js` | 同组多选为「或」、跨组为「且」；对外暴露 `window.XbgdFilter` 与 `mw.hook('xbgd.filter.update')` |
| `pages/creature-filter.wiki` | `生物筛选` | 三级类别表（组 1/2/3）+ 展馆展台表（组 11/12）+ 稀有度至分组（组 4–10）+ `#ask` |
| `templates/creature-filter-row.wiki` | `模板:生物筛选/行` | SMW 字段按位置映射为 `data-param1`～`13` 与 `data-name`；`data-param11/12` 由 `万象展台` 按 `-` 拆分 |
| `mediawiki/common.css` | `MediaWiki:Common.css` | 全站木牌表格（L2402 `overflow:hidden`）、`.freeze` 吸顶表头（L263）、筛选布局（L3270 起）；体积大主要因内嵌字体分片 |
| `docs/requirements/` | `REQ-xxx-*.md` | 优化需求立项（现状、根因、方案、影响面、验收、回滚） |
| `docs/devlogs/` | `DEV-xxx-YYYY-MM-DD-*.md` | 排查证据、实际改动 revid、验证结果与遗留项 |
| `presets/standard-change-gate.md` | — | **标准变更出厂 Preset（六道闸门）唯一权威文件** |

> **命名与提交硬规则**：`bwiki/` 下所有本地目录与文件名（含 manifest `path`、REQ/DEV 文档、模板与脚本）
> 一律使用英文小写 kebab-case，禁止中文与空格；线上中文页面标题只维护在 `manifest.json` 的 `title` 字段。
> 预览截图、HTML 原型与临时数据只放 `artifacts/`（已 gitignore），**禁止提交进 Git 历史**。
> 每完成一个独立阶段（基线同步、工具/脚本改动、文档立项）及时按 `feat(bwiki):` / `docs(bwiki):` 提交 git，不积压未提交改动。

## 2. 标准变更 Preset（每次必走，详见 `bwiki/presets/standard-change-gate.md`）

1. **G0 定级立项**：改 CSS / JS / 多页复用模板 → 标准轨道，复制 `bwiki/docs/templates/` 建 `REQ-xxx` 与 `DEV-xxx`；纯错字/数据 → 轻量轨道，至少留 DEV。
2. **G1 基线同步**：改前 `sync.py pull` + `diff` 确认无漂移，记录线上 `revid`；禁止拿旧副本直接改。
3. **G2 影响面与兼容**：用 API `insource:<关键字>` 查全站引用（`freeze` 涉及 17 页，含 5 个非筛选页）；核对选择器优先级、`overflow` 滚动容器与 `position:sticky` 包含块冲突；不依赖单一 `:has()`/`overflow:clip` 兜底。
4. **G3 本地校验**：跑 `check.py`；核对模板组号与行模板 `data-param*` 对应。
5. **G4 差异与推送**：`sync.py diff` 确认最小改动；`push` 先 dry-run 预览；单页 `--apply` 推送，revid 冲突即停手重拉，摘要带 REQ 编号。
6. **G5 线上验收归档**：URL 加 `?action=purge` 清缓存；验收 1600 / 1280 / 992 / 768 / 375px + 浅色/深夜双主题 + 筛选/搜索/三态排序/分页/勾勾册回归；闭环 REQ/DEV 状态与索引，按 `fix(bwiki):` / `docs(bwiki):` 提交。

## 3. 已知坑与排查速查

| 现象 | 根因 / 先查 |
| --- | --- |
| 宽屏表框顶部空白一条、棕色表头下移压住首行 | 典型见于华为浏览器 12.1.4.300（Chromium 99，不支持 `:has()`）而 Edge 正常：`table.wikitable:has(.freeze){overflow:clip}` 被丢弃，回退到主题 `overflow:hidden`，`th{position:sticky;top:61px}` 相对表格而非视口定位。且表头与数据行同在 `<tbody>`，`render()` 重排 `<tr>` 易触发重算异常（见 REQ-001） |
| 窄屏「类型」断成「水生生 / 物」 | 单元格无短字段 `nowrap`，768～1100px 区间列被硬挤；`th.headerSort` 右侧 28px 箭头 + 14px padding 加剧挤压 |
| 窄屏少了几列（展台/分组/体长/售价） | 行模板加了 Bootstrap `hidden-xs`，CSS 视口 <768px 直接 `display:none` |
| 切了父级类别后表格归零 | `XbgdFilter.js` 跨组为「且」，切换组 1 不会自动取消组 2/3 已选按钮（见 REQ-000 第 3 节） |
| 同一页想放两个筛选表 | 当前 `XbgdFilter.js` 是模块级单例 `state` 且 `if(window.XbgdFilter)return`，只支持单实例 |
| 拉取报 `HTTP 567` | BWIKI/B 站 WAF 限流。拉取保持逐页进行（`sync.py` 默认每页 1 次请求、页间隔 2 秒，567 自动退避 5/12/25/45s）；仍拦截则停几分钟再单页 `pull --page` |
| 线上改了但页面没变 | 页面 URL 加 `?action=purge`；ResourceLoader 脚本需强刷 |
| PowerShell 打印中文乱码 | 文件本身是 UTF-8，旧版 `Get-Content` 默认按 GBK 解码；优先用 read 工具或 Python `sys.stdout.reconfigure(encoding='utf-8')` |

## 4. 当前文档索引（路径均相对仓库根目录）

- `bwiki/docs/requirements/REQ-000-filter-system-overall-optimization.md`：合并 3 个 `#ask`（已用 SMW API 验证 317 条结果一致）、精简 `2=`、父子筛选联动清理、非排序不重排 DOM。
- `bwiki/docs/requirements/REQ-001-filter-table-responsive-sticky-header.md`：`<thead>` 拆分 + 专属 overflow 规则 + 列宽分级约束。
- `bwiki/docs/requirements/REQ-002-creature-filter-layout-ux.md`：筛选面板折叠 + 已选条件胶囊 + 吸顶工具栏 + 每页 30 档/回顶按钮；≥1440px 可选左右侧栏（注意 13 列表格在 <1440px 分栏会加剧断词）。
- `bwiki/docs/requirements/REQ-003-nature-hall-filter-pilot.md`：新建独立试验页 `自然馆筛选`（96 种陆生生物，复用 `生物筛选/行` 与 `creature` 勾勾册）；草稿在 `pages/nature-hall-filter.wiki`（manifest 标 `draft:true`，`sync.py push` 可新建上线），折叠/吸顶/表格修复用 `.xbgd-filter-v2` 作用域灰度验证；预览在 `artifacts/ux-mockup/nature-hall-preview.html`。
- `bwiki/docs/devlogs/`：DEV-001（窗口渲染排查）、DEV-002（布局原型调研）、DEV-003（自然馆数据核实与预览）。

---
*版本 v1.0 · 2026-12-13 · 源文件随仓库 `bwiki/skill/SKILL.md` 维护，同步安装至 `~/.dsh/skills/petit-planet-bwiki/SKILL.md`。*
