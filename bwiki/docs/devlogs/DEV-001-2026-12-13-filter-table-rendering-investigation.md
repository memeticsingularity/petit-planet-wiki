# DEV-001：2026-12-13 筛选表格窗口渲染问题排查

- **关联需求**：[REQ-001](../requirements/REQ-001-filter-table-responsive-sticky-header.md)
- **日期**：2026-12-13
- **执行人**：DeepSeek Harness（与用户协同）
- **状态**：已完成排查（待方案确认后实施）

## 1. 本次目标

针对用户提供的两张 `生物筛选` 页面截图（约 852px 与 1606px 窗口），定位「窗口大小影响
样式渲染」的具体原因，评估可优化性，并建立 BWIKI 优化文档归档规范。

## 2. 排查过程与证据

1. **拉取线上最新源码**
   - 执行 `python bwiki/tools/sync.py pull --page "MediaWiki:Common.css"`，
     将 `MediaWiki:Common.css`（revid=23072，364,667 字符，其中大部分为自定义字体分片
     `@font-face`）纳入 `bwiki/mediawiki/common.css` 并登记到 `manifest.json`。
2. **检索全站表格与吸顶规则**（`Common.css` 关键行）：
   - L2402：`body .mw-parser-output table.wikitable{...border-radius:10px;overflow:hidden...}`
     —— 主题给所有 wikitable 加了 `overflow:hidden`。
   - L263–272：`.freeze th,.freeze td{position:sticky;top:61px}` + `@media(max-width:991px){top:-1px}`
     + `table.wikitable:has(.freeze){overflow:clip}`。原注释明确记录了
     「表格变成 sticky 滚动容器，表头常驻下移、空出一条并压住首行」，说明该补丁正是
     针对截图现象打的，但依赖 `:has()` + `overflow:clip`，在不支持该组合的内核或祖先出现
     `overflow:auto` 时仍会复现。
   - L2415：`@media(max-width:759px)` 下站点把 `table.wikitable` 设为 `display:block;overflow-x:auto`。
   - L3270–3279：`.xbgd-filter-list{overflow-x:auto}`，仅 `@media(min-width:992px)` 才恢复
     `overflow:visible`；表格 `min-width:760px`，单元格未做短字段防折行。
3. **核对 JS 与行模板**：
   - `XbgdFilter.js` 未创建 `<thead>`，表头 `.freeze` 与数据行同处 `<tbody>`；`render()`
     每次筛选都会重排全部 `<tr>`。
   - `生物筛选/行` 给 6 列加了 `hidden-xs`，<768px 时直接隐藏。
4. **统计影响面**：通过 BWIKI API `insource:freeze` 检索到 17 个页面，其中 12 个为筛选页，
   5 个为普通表格页，故方案需避免直接改动全局 `.freeze` 行为。
5. **验证文档与工具链**：`check.py` 可正确识别 `生物筛选` 中的冗余 `2=` 参数与重复 `#ask`。

## 3. 实际改动

本次仅新增本地文档与镜像登记，未修改线上代码：

| 文件 | 说明 |
| --- | --- |
| `bwiki/manifest.json` | 新增登记 `MediaWiki:Common.css` |
| `bwiki/mediawiki/common.css` | 线上基线镜像（revid=23072） |
| `bwiki/docs/README.md` | 文档中心索引与 REQ/DEV 编号规范 |
| `bwiki/docs/templates/requirement-template.md` | 需求文档模板 |
| `bwiki/docs/templates/devlog-template.md` | 开发记录模板 |
| `bwiki/docs/requirements/REQ-000-filter-system-overall-optimization.md` | 由原 `bwiki/notes/筛选系统优化.md` 迁入 |
| `bwiki/docs/requirements/REQ-001-filter-table-responsive-sticky-header.md` | 本次问题正式立项 |
| `bwiki/docs/devlogs/DEV-001-2026-12-13-filter-table-rendering-investigation.md` | 本记录 |
| `bwiki/presets/standard-change-gate.md` | 标准变更出厂 Preset v1.0（六道闸门 + 交付自检表） |
| `bwiki/skill/SKILL.md` | DSH 技能源文件，已安装至 `~/.dsh/skills/petit-planet-bwiki/SKILL.md` 并验证加载 |

## 4. 验证结果

- `python bwiki/tools/check.py`：9 个登记页面文件齐全，JS 语法检查通过，仅保留
  `生物筛选.wiki` 的 2 条预期优化提示。
- `python bwiki/tools/sync.py diff`：本地镜像与线上 9 个页面内容一致（0 差异）。

## 5. 遗留问题与后续计划

- 待确认是否按 REQ-001 方案 A 实施：`<thead>` 拆分 + `table.xbgd-ftable` 专属 overflow
  规则 + 短字段防折行与中屏 padding 收紧。
- 若用户希望一并处理 REQ-000 的 `#ask` 合并与父子筛选联动，可拆分为独立提交与推送批次，
  便于线上逐步验证与回滚。

## 6. 追加记录（22:47）

- 闸门 1 实跑时发现线上 `MediaWiki:XbgdFilter.js` 已被网页端更新（计数逻辑改为
  `computeMatches()`，纳入勾勾册视图条件）；本地尚未重新拉取该页（拉取时触发 BWIKI WAF
  `HTTP 567` 临时限流）。冷却结束后已按单页模式拉取合并最新线上版本（revid=23803），
  本地基线与线上 `diff` 一致。
- 按用户要求，`sync.py` 拉取策略固定为**逐页拉取**（`batch_size=1`，页间隔 2 秒），
  并保留 567/429 指数退避重试。
- **浏览器对照实验（用户提供双浏览器截图 + 本机版本核实）**：
  - 华为浏览器 `12.1.4.300`（`D:\Program Files\Huawei\Browser\` 下内核目录 `99.0.4844.84`，
    即 Chromium 99）：复现表框顶部空白 + 表头压住首行；
  - Edge `159.0.4402.55`：无表头错位，但窄列下「水生生物 / 禾夏H83区星屿特产 / 体长」
    仍存在从词中断行。
  - 根因确认：Chromium 99 不支持 CSS `:has()`（Chrome 105+ 才支持），导致
    `table.wikitable:has(.freeze){overflow:clip}` 被整条丢弃，回退到 `overflow:hidden`。
    因此 REQ-001 方案 A 必须用显式类选择器（不依赖 `:has()`）覆盖表格 overflow。
