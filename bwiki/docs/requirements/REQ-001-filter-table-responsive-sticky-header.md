# REQ-001：筛选表格窗口尺寸自适应与吸顶表头异常优化

- **状态**：评审中
- **优先级**：P1（体验受损：宽屏表头留白遮挡首行，窄屏文字断行且列被静默隐藏）
- **提出日期**：2026-12-13
- **涉及页面**：`生物筛选`（revid=23736）等 12 个 `xx筛选` 页
- **涉及文件**：
  - `bwiki/mediawiki/common.css`（线上 revid=23072）
  - `bwiki/mediawiki/xbgd-filter.js`（最新基线 revid=23803，原回滚点 revid=21980）
  - `bwiki/pages/creature-filter.wiki`、`bwiki/templates/creature-filter-row.wiki`
- **关联记录**：[DEV-001](../devlogs/DEV-001-2026-12-13-filter-table-rendering-investigation.md)

## 1. 背景与目标

BWIKI 图鉴筛选页（如 `生物筛选`）在不同窗口宽度下出现两类渲染异常：
宽屏下结果表顶部多出一截空白、吸顶表头下移并压住首行；窄屏下「类型」等短字段被
硬折成两三行，且部分列直接消失。

**目标**：在 375px～1920px 窗口范围内，表头位置稳定不遮挡数据、短字段不被从词中断开、
被隐藏的列有明确的查看途径，同时不影响全站其他使用 `.freeze` 的普通表格。

## 2. 现状与问题现象

### 现象 A：宽屏窗口（约 1606px，向下滚动后；**华为浏览器复现，Edge 正常**）
- 结果表木框内顶部出现约 60～90px 的空白区域；
- 棕色表头（`收集 / 生物 / 编号 / …`）整体下移，第一行「三色锦鲤」的图标和勾选框上半截
  被表头盖住；
- 继续滚动或切换筛选/分页后，错位可能保持或跳动。
- **浏览器对照（2026-12-13 实测）**：
  - 华为浏览器 `12.1.4.300`（内核目录 `99.0.4844.84`，即 **Chromium 99**）：**复现**；
  - Microsoft Edge `159.0.4402.55`：**无空白、无遮挡**。

### 现象 B：窄屏窗口（截图 852px，实际 CSS 视口 ≤767px 或 760～991px 区间；**Edge 与华为浏览器均存在**）
- 「万象展台 / 分组 / 体长 / 售价」4 列不可见（仅显示到「地区」）；
- 「类型」列的「水生生物」被挤成「水生生 物」+ 第二行小字「河鱼」，可读性差；
- 760～991px 区间尚未触发横向滚动，9 列被压缩在容器内，每列 padding 与排序箭头进一步挤占文字宽度。

### 复现步骤
1. 打开 `https://wiki.biligame.com/xbgd/wiki/生物筛选`；
2. 宽屏下向下滚动使表头进入吸顶状态，观察表框顶部与首行；
3. 将浏览器窗口拖窄至 992px 以下，或在高 DPI 笔记本上放大浏览器缩放比例，观察列宽与折行。

## 3. 根因分析

### 3.1 表头下移、留白并遮挡首行（核心：sticky 包含块冲突）
`MediaWiki:Common.css` 中存在两组相互博弈的规则：

1. **田园主题的全站表格圆角裁切**（约第 2402 行）：
   ```css
   body .mw-parser-output table.wikitable{
     border-collapse:separate;border-radius:10px;overflow:hidden;...
   }
   ```
   在 Chromium 内核中，`overflow:hidden` 会让 `<table>` 本身成为滚动容器。
2. **此前的吸顶表头补丁**（约第 263 行，注释已预判该故障）：
   ```css
   .freeze th,.freeze td{position:sticky;top:61px}
   @media(max-width:991px){.freeze th,.freeze td{top:-1px}}
   body .mw-parser-output table.wikitable:has(.freeze){overflow:clip}
   ```
   该补丁依赖 `:has()` + `overflow:clip` 来抵消 `overflow:hidden`。
   **已证实根因**：`:has()` 自 Chrome 105 才支持，而华为浏览器 12.1.4.300 内核为
   Chromium 99（`99.0.4844.84`），解析到 `:has()` 时整条选择器作废，回退到主题的
   `overflow:hidden`：此时 `top:61px` 相对的是**表格自身盒子**而非视口，表头被永久
   向下推 61px，正好形成「上方空一条 + 压住首行」；Edge 159 支持 `:has()`，故表现正常。
3. **表头与数据行同处 `<tbody>` 加剧布局抖动**：
   MediaWiki 的 `wikitable` 未写 `<thead>`，表头 `<tr class="freeze">` 与全部数据行都在
   `<tbody>` 里；而 `XbgdFilter.js` 的 `render()` 每次渲染都会把所有 `<tr>` 摘下来重新
   `appendChild` 回 `<tbody>`，窗口缩放或重排时容易触发 Chromium 对 `tbody` 内 sticky
   单元格的偏移重算异常。

### 3.2 窄屏断词与列消失
- `生物筛选/行` 给「编号、地区、万象展台、分组、体长、售价」加了 Bootstrap 的
  `hidden-xs`，CSS 视口 <768px 时 `display:none`，属于预期响应式行为，但没有任何
  展开入口，用户在窄窗口无法查看这些字段。
- `.xbgd-filter-list>table.wikitable` 仅设了 `min-width:760px`，且 `td` 未对短字段做
  不换行约束；在 768～1100px 宽度下，9～13 列平分宽度，中文在任意字间换行，导致
  「水生生物」从词中断开。`th.headerSort` 右侧预留 28px 箭头位、单元格左右各 14px
  padding，进一步压缩了可用文字宽度。

### 3.3 影响面约束
全站共 17 个页面包含 `freeze`：12 个筛选页（`生物筛选`、`植物筛选`、`食物筛选` 等）
以及 5 个非筛选页（`活动一览`、`烹饪`、`小栖地`、`杂交`、`飞件箱`、`种植与杂交`）。
因此不宜直接改动全局 `.freeze` 定位逻辑，优先把结构性修复收敛在筛选系统内。

## 4. 方案设计

### 方案 A：筛选表专用吸顶结构 + 列宽分级约束（推荐）
1. **表头独立到 `<thead>`（改 `XbgdFilter.js`，约 4 行）**
   初始化时若 `headRow` 的父节点不是 `<thead>`，则 `table.createTHead().appendChild(headRow)`，
   让 `render()` 只重排 `<tbody>` 内的数据行，从结构上隔离 sticky 与 DOM 重排。
2. **用专属类替代 `:has()` 依赖（改 `Common.css` + `生物筛选` 等表格类名）**
   给筛选结果表加 `xbgd-ftable--freeze`（或直接用 `table.xbgd-ftable`）：
   - 默认 `overflow:visible`（不形成滚动容器），圆角改由首尾单元格或外层包裹承担；
   - `overflow:clip` 仅作为支持浏览器的渐进增强，不再作为唯一兜底；
   - 桌面端吸顶 `top:61px`，窄屏有外层横向滚动时取消表头吸顶（`position:static`），
     避免「横向滚动容器 + 纵向吸顶」双重约束打架。
3. **短字段防断词 + 中屏紧凑 padding（改 `Common.css`）**
   - 对「类型 / 出没地 / 出没时间 / 活跃天气 / 活跃季节 / 编号 / 售价 / 体长」列加
     `white-space:nowrap`（仅类型主词不换行，细分小字可换行）；
   - `@media (max-width:1200px)` 下单元格左右 padding 收到 `8px`；
   - 将横向滚动断点从 `992px` 调整为 `1100px`：容器不足时宁可平滑横向滚动，也不硬挤文字。
4. **窄屏隐藏列可展开（可选增强）**
   在工具栏或表格右上角提供「显示全部列 / 精简列」切换（默认精简，记忆到 localStorage），
   替代 Bootstrap `hidden-xs` 的不可逆隐藏。

- **优点**：改动集中在筛选系统，不动全站其他 `.freeze` 页面；不依赖新浏览器特性；
  顺带修复 REQ-000 中提到的整表 DOM 重排问题。
- **风险**：调整表格首尾圆角时需核对木框虚线分隔样式；需实测 Safari/Firefox 的
  `<thead>` sticky 表现。

### 方案 B：固定高度表格内滚动（备选）
给 `.xbgd-filter-list` 设置 `max-height:70vh; overflow:auto`，表头相对容器吸顶 `top:0`。
- **优点**：彻底脱离全站顶部导航高度与视口计算。
- **取舍**：改变用户长页浏览习惯，且与勾勾册「勾选全部筛选结果」的跨页心智模型不一致，暂不推荐。

## 5. 影响范围

- 直接页面：`生物筛选` 及其余 11 个使用 `XbgdFilter.js` 的筛选页。
- 共用样式：修改 `.xbgd-filter-list` 与 `table.xbgd-ftable` 选择器，不影响 `活动一览`
  等 5 个非筛选页；若微调 `.freeze`，需回归检查这 5 页。
- 缓存：修改 `Common.css` 与 `XbgdFilter.js` 后，ResourceLoader 与页面需 `?action=purge`
  并强制刷新浏览器验证。

## 6. 验收标准

- [ ] 1600px / 1280px：表框顶部无多余空白，表头吸顶不遮挡第一行，首末行圆角完整。
- [ ] 1100px / 992px：短字段不再出现「水生生 / 物」式断词；空间不足时表格可横向滚动。
- [ ] 768px / 375px：无横向整页溢出，横向滚动仅限 `.xbgd-filter-list` 内；若实现列开关，可展开查看万象展台等列。
- [ ] 筛选、表头三态排序（升序→降序→原序）、翻页、搜索、勾勾册勾选与统计全部正常。
- [ ] 浅色田园 / 深夜星空主题下表头与边框对比正常，控制台无 JS 报错。
- [ ] 华为浏览器 12.1.4.300（Chromium 99，无 `:has()`）与 Edge 最新版对照验收：两者均无表框顶部空白、不遮挡首行。

## 7. 回滚方案

- `MediaWiki:Common.css` 回退至 revid=23072；`MediaWiki:XbgdFilter.js` 回退至 revid=21980，
  随后执行 `?action=purge` 清理页面缓存。
