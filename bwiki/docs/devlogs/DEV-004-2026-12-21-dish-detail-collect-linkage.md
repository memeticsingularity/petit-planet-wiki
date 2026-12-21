# DEV-004：2026-12-21 菜品详情页勾勾册打勾联动

- **关联需求**：REQ-004
- **日期**：2026-12-21
- **执行人**：DSH Agent
- **状态**：已完成本地开发与离线验证，待推送上线（当前环境未配置 `BWIKI_COOKIE`）

## 1. 本次目标

1. 调研 BWIKI `菜肴` 列表页与 `禾夏米麦奶` 详情页结构，将新版 `{{食物}}` 数据同步至本地「万象手账」站点，并在本地列表页 + 详情页实现勾勾册联动；
2. 在 BWIKI 线上 `模板:食物` + `MediaWiki:Gadget-XbgdCodex.js` 上实现详情页打勾，与 `food` 列表共用记录。

## 2. 排查过程与证据

- 线上 `菜肴`（revid 见页面缓存）通过 `#ask:[[分类:食物]][[大类::菜肴]]` + `template=收藏页/条目` 输出隐藏 `<span data-p="禾夏米麦奶" …>`，由 `MediaWiki:Gadget-XbgdCodex.js`（revid `29353`）渲染图块与 `.ck` 勾选钮；
- `Store('food')` 已具备账号选项 `userjs-xbgd-collect-food` 与 `localStorage["xbgd-collect-food"]` 双写、未保存改动 `p` 暂存、读取远端后合并保存、指数退避重试、`pagehide` `sendBeacon` 与跨标签页 `storage` 监听；
- `模板:食物`（revid `29513`）被 165 个主命名空间页面嵌入（API `list=embeddedin` 实测）；`.xbgd-it-badges` 被 10 个物品模板共用（API `insource:"xbgd-it-badges"` 实测），故不改动公共徽章布局规则；
- 通过 SMW `action=ask` 拉到 165 道菜肴的 `编号 / 稀有度 / 难度 / 厨具 / 食材配方 / 烹饪时间 / 烹饪能力 / 概率升阶 / 体力恢复 / 星系风味 / 调味 / 收藏积分` 等字段，并批量拉取原始 wikitext 补全 `首次探索`（160 条）与 `菜谱售价`（149 条）。

## 3. 实际改动

| 文件 | 线上标题 | 基线 revid | 改动摘要 |
| --- | --- | --- | --- |
| `bwiki/mediawiki/gadget-xbgd-codex.js` | `MediaWiki:Gadget-XbgdCodex.js` | 29353 | 新增 `DetailCollect` 轻量视图并挂入 `Store.views`，`init()` 扫描 `.xbgd-dish-collect` |
| `bwiki/templates/food.wiki` | `模板:食物` | 29513 | 加载 `ext.gadget.XbgdCodex`，在标题栏输出 `data-collect-list="food" data-collect-key="{{#var:名称}}"` 锚点，补充模板文档 |
| `bwiki/mediawiki/common.css` | `MediaWiki:Common.css` | 27915 | 在物品图鉴卡区块新增 `.xbgd-it-collect` 系列样式（拉取时发现线上已从 23072 更新至 27915，已先合并再改） |
| `bwiki/manifest.json` | — | — | 登记 `gadget-xbgd-codex.js`、`food.wiki`、`codex-styles.wiki`、`codex-entry.wiki` |
| `scripts/enrich_dishes.py` + `backend/app/data/seed.json` | 本地站点数据 | — | 补全本地 165 道 BWIKI 菜肴 + 保留 10 道本地旧条目（共 175 条），新增 5 张采集物图标；`Entry` 增加 `extra` JSON 列 |
| `frontend/src/lib/collection.ts` 等 | 本地站点前后端 | — | 新增 `useCollection`（`useSyncExternalStore` + localStorage + 跨标签页同步）、列表勾勾册面板 / 圆形勾选钮、详情页配方流程卡 / 首次探索 / 升阶内链 |

## 4. 验证结果

- 本地检查：`python bwiki/tools/check.py` —— `gadget-xbgd-codex.js`、`food.wiki`、`common.css` 全部 `[ OK ]`（`templates/codex-styles.wiki` 的 `{{ × 1 vs }} × 3` 提示来自 `<nowiki>` 内的文档示例，为既有误报，本次未改动该文件）；
- 线上 diff：`MediaWiki:Common.css` 仅新增 7 行 `.xbgd-it-collect*` 规则；后续连续请求触发 BWIKI WAF `HTTP 567`，已停止自动重试，待限流解除后再跑 `sync.py diff` / `push` 预览；
- 本地站点验证：`scripts/validate_seed.py` 通过（725 条唯一 slug）；`pytest` 11 项全部通过（含新增禾夏米麦奶配方断言）；`pnpm typecheck` 与 `pnpm build` 通过；
- 浏览器实测：Edge 无头 1440px 截图验收通过——
  - 本地菜肴列表 `artifacts/local-dishes-1440.png` / `artifacts/local-dishes-tall.png`（品质筛选、勾勾册面板、餐盘卡片与右上角圆形勾选钮）；
  - 本地禾夏米麦奶详情 `artifacts/local-dish-detail-full.png`（品质徽章、勾勾册联动开关、首次探索、可视化烹饪配方与绵绵麦奶升阶内链）；
  - BWIKI 详情页按钮离线挂载验证 `artifacts/bwiki-dish-collect-preview.png`（加载修改后的 `gadget-xbgd-codex.js` 与 `common.css`，未收集 / 已收集两种状态均正确渲染）。

## 5. 遗留问题与后续计划

1. 当前会话未设置 `$env:BWIKI_COOKIE`，且 BWIKI 接口处于 567 限流冷却期；待恢复后依次执行：
   `sync.py diff --page 模板:食物` → `push --page MediaWiki:Common.css --apply` → `push --page MediaWiki:Gadget-XbgdCodex.js --apply` → `push --page 模板:食物 --apply`（先推向后兼容的 CSS 与脚本，再推模板）；
2. 推送后访问 `禾夏米麦奶?action=purge` 与 `菜肴?action=purge`，按 REQ-004 第 6 节完成 5 档宽度 + 浅色/深夜双主题 + 登录态联动验收，并将 REQ-004 状态改为「已上线」。
