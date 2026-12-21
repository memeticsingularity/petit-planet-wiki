# REQ-004：菜品详情页勾勾册打勾与列表联动

- **状态**：开发中（代码与本地验证完成，待登录推送与线上验收）
- **优先级**：P1（体验受损）
- **提出日期**：2026-12-21
- **涉及页面**：`MediaWiki:Gadget-XbgdCodex.js`（revid 29353）、`模板:食物`（revid 29513）、`MediaWiki:Common.css`（revid 27915）；生效于全部 165 个调用 `模板:食物` 的菜品详情页（如 `禾夏米麦奶`）
- **涉及文件**：`bwiki/mediawiki/gadget-xbgd-codex.js`、`bwiki/templates/food.wiki`、`bwiki/mediawiki/common.css`、`bwiki/manifest.json`
- **关联记录**：DEV-004

## 1. 背景与目标

BWIKI 的 `菜肴` 收藏页与 `食物筛选` 已经通过 `food` 勾勾册（`XbgdCodex.js` / `XbgdCollect.js`）支持打勾记录，但进入具体菜品详情页（如 `禾夏米麦奶`）后没有任何勾选入口：用户查完一道菜的做法、准备标记「已收集」时，必须退回列表页找到对应图块再点一次。目标是在菜品详情页的基本信息标题栏直接提供「勾勾册」打勾钮，并与列表页 / 筛选页共用同一份记录实时联动。

## 2. 现状与问题现象

### 复现步骤
1. 打开 `https://wiki.biligame.com/xbgd/菜肴`，在「饮品」分组找到「禾夏米麦奶」；
2. 点击进入 `https://wiki.biligame.com/xbgd/禾夏米麦奶`；
3. 查看基本信息卡片标题栏：只有编号 `085`、品质、名称、类型、难度与收藏积分徽章，没有勾勾册勾选框。

### 期望表现
- 菜品详情页标题栏右侧显示「勾勾册 · 未收集 / 已收集」胶囊按钮，点击即可切换收集状态；
- 在详情页勾选后，回到 `菜肴` 或 `食物筛选`（含未收集 / 已收集视图、分组计数）状态一致；在列表页勾选后，切回详情页标签页同样同步；
- 已登录写入账号选项 `userjs-xbgd-collect-food`，未登录写入 `localStorage["xbgd-collect-food"]`，保留先读后合并、失败重试与 `sendBeacon` 离开补存能力。

### 实际表现
- 详情页无勾选入口，只能回列表页操作。

## 3. 根因分析

`MediaWiki:Gadget-XbgdCodex.js` 的 `Store(name)` 与勾选框渲染耦合在 `.xbgd-cx` 收藏页容器内：`Codex` 实例通过 `P.ck(r)` 生成图块右上角的 `.ck`，并在 `init()` 中只扫描 `.xbgd-cx[data-page]`。`模板:食物` 既没有输出可供脚本识别的勾选锚点，也没有按需加载 `ext.gadget.XbgdCodex`。

## 4. 方案设计

### 方案 A（推荐）：复用 `XbgdCodex.js` 的 `Store`，新增轻量详情视图 `DetailCollect`
- 改动点：
  1. `模板:食物` 顶部按需加载 `{{ResourceLoader|ext.gadget.XbgdCodex|isModule=true}}`，并在 `.xbgd-it-badges` 内输出 `<span class="xbgd-dish-collect" data-collect-list="food" data-collect-key="{{#var:名称}}"></span>`；
  2. `XbgdCodex.js` 新增 `DetailCollect`：向 `getStore('food')` 注册为轻量 view（实现 `onStore()` / `paintStore()`），点击时调用 `sto.set(key, on)` + `sto.commit()`；`init()` 同时扫描 `.xbgd-dish-collect`；
  3. `MediaWiki:Common.css` 在物品图鉴卡（`.xbgd-it-*`）区块追加 `.xbgd-it-collect` 样式，复用 `--xb-*` 木纹 / 蜂蜜 / 星夜变量。
- 优点：不复制任何账号读写、合并保存、重试、跨标签页 `storage` 监听与 `sendBeacon` 代码；记录键与收藏页完全一致（页面名）；后续扩展植物 / 生物详情页只需更换 `data-collect-list`。
- 风险与兼容：`.xbgd-it-badges` 同时被 10 个物品模板使用，因此不改 `.xbgd-it-badges` 公共规则，样式全部挂在独立的 `.xbgd-it-collect` 类下；不使用 `:has()` 等新选择器，旧内核（Chromium 99）可用。

### 方案 B（备选）：在 `XbgdCollect.js` 中支持通用行 / 卡片勾选
- 取舍：`XbgdCollect.js` 的 `bindRow` 依赖 `<tr><td>` 表格结构，详情页并非表格行，且收藏页本身由 `XbgdCodex.js` 驱动，改 `XbgdCollect.js` 无法让 `菜肴` 收藏页同步，排除。

## 5. 影响范围

- 直接受影响页面：`模板:食物` 的 165 个嵌入页（160 道菜肴 + 5 个采集物）；
- 共用存储的页面：`菜肴`、`食物筛选`（记录格式与存储键不变，完全兼容已有勾选数据）；
- 共用 CSS 的模板：`.xbgd-it-collect` 为新增独立类名，不影响 `模板:植物 / 生物 / 家具 / 服饰 / 杂物 / 消耗品 / 道具` 等 9 个共用 `.xbgd-it-badges` 的模板；
- 是否涉及数据结构或缓存：不改动存储结构；ResourceLoader 脚本与 Common.css 更新后需强刷或 `?action=purge`。

## 6. 验收标准

- [ ] 窗口宽度 1600px / 1280px：标题栏「勾勾册」按钮与难度、收藏积分徽章同行或自然换行，不挤压菜名；
- [ ] 窗口宽度 992px / 768px / 375px：标题栏换行时按钮不溢出卡片，可正常点击；
- [ ] 浅色田园 / 深夜星空双主题：木纹底上未勾选为半透明米白胶囊，已勾选为绿色胶囊，文字对比清晰；
- [ ] 未登录：点击详情页按钮后，`localStorage["xbgd-collect-food"]` 的 `k` 数组包含 `禾夏米麦奶`；打开 `菜肴` 页面对应图块显示已勾选、饮品计数 +1；
- [ ] 已登录：保存状态走 `userjs-xbgd-collect-food` 合并写入；列表页与详情页互切、后退缓存恢复、跨标签页改动均能同步；
- [ ] 无控制台 JS 报错，`菜肴` 页筛选 / 搜索 / 排序与收藏页折叠不回归。

## 7. 回滚方案

- 若详情页按钮异常，将 `模板:食物` 回退至 revid `29513`（移除 ResourceLoader 与锚点 span）即可立即下线入口；
- `XbgdCodex.js` 回退至 revid `29353`，`MediaWiki:Common.css` 删除 `.xbgd-it-collect*` 规则（回退至 revid `27915`）。已有 `food` 收集记录不受回滚影响。
