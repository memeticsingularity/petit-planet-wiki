# BWIKI 标准变更出厂 Preset（六道闸门）

- **版本**：v1.0（2026-12-13）
- **适用仓库**：`petit-planet-wiki/bwiki/`
- **适用站点**：星布谷地 BWIKI <https://wiki.biligame.com/xbgd>
- **铁律**：改动 BWIKI 线上模板、JS、CSS 或页面结构时，**六道闸门依次通过，任一 fail 不得推送或交差**。

---

## 0. 任务定级（先判断走哪条轨道）

| 轨道 | 适用场景 | 文档要求 |
| --- | --- | --- |
| **标准轨道（强制）** | 修改 `MediaWiki:Common.css`、`XbgdFilter.js`、`XbgdCollect.js`；改筛选/表格/吸顶等交互结构；改被多页复用的模板 | **必须有 REQ + DEV**：背景现象、根因、方案取舍、全站影响面、多宽度验收标准、回滚 revid |
| **轻量轨道** | 纯文案错字修正、单行 wikitext 冗余清理（如已立项 REQ-000 的参数精简）、补充条目数据 | 可不新建 REQ，但必须有 DEV 记录改动页面、基线 revid 与 diff 摘要 |

> 拿不准时一律走标准轨道。涉及全局样式（如 `.freeze`）先查引用面再定级。

---

## 闸门 1 · 基线同步（不许拿旧副本直接改）

1. 确认改动文件已在 `bwiki/manifest.json` 登记（未登记先补登记；`path` 必须使用英文小写
   kebab-case，禁止中文或空格，线上中文标题只写在 `title` 字段；未上线新页标 `"draft": true`）。
2. 执行拉取并核对无本地漂移（**逐页拉取**，页间间隔 2 秒；若遇 BWIKI 风控 `HTTP 567`，
   工具会自动按 5s / 12s / 25s / 45s 退避重试，仍失败则暂停几分钟再单页拉取）：
   ```powershell
   python bwiki/tools/sync.py pull
   python bwiki/tools/sync.py diff
   ```
3. 在对应 DEV 文档记录基线 `revid`（存于 `artifacts/bwiki-sync/state.json`）。
4. **Fail 条件**：未 pull 就编辑；或 pull 前本地已有未合并的他人线上改动。

## 闸门 2 · 影响面与兼容性评估

1. **全站引用排查**：改公共类名/选择器前，用 BWIKI API `insource:<关键字>` 查全站引用。
   - 已知基线：`freeze` 被 **17 页**引用（12 个筛选页 + `活动一览`、`烹饪`、`小栖地`、`杂交`、`飞件箱`、`种植与杂交`），改全局 `.freeze` 必须回归这 5 个非筛选页。
2. **样式优先级与滚动容器**：检查新规则是否被 `Common.css` 后文同名规则或 `!important` 覆盖；
   警惕 `overflow:hidden/auto` 祖先会把 `position:sticky` 的包含块从视口变成该容器。
3. **浏览器兼容**：不依赖单一新特性兜底（如 `:has()` + `overflow:clip` 必须有不支持的降级路径）；
   桌面端常用高 DPI 缩放，媒体查询断点需覆盖 `1600 / 1280 / 1100 / 992 / 768 / 375px`。
4. **Fail 条件**：说不清影响哪几个页面；或修复方案在旧内核/窄屏下会退化成原故障。

## 闸门 3 · 本地静态校验

```powershell
python bwiki/tools/check.py
```

- JS 文件必须通过 `node --check`；
- wikitext 花括号 `{{}}`、行首表格 `{|` / `|}` 必须配对；
- 无冗余位置参数（如 `{{筛选按钮|1|2=水生生物}}`）与可合并的重复 `#ask`；
- 修改表格行模板（如 `生物筛选/行`）时，核对 `data-param组号` 与筛选页按钮组号一一对应。
- **Fail 条件**：check 报错，或模板组号与 `data-param` 错位。

## 闸门 4 · 差异审阅与安全推送

```powershell
python bwiki/tools/sync.py diff --page "<页面标题>"   # 核对 diff 最小且只含本次目标
python bwiki/tools/sync.py push --page "<页面标题>"   # 默认仅预览，不写线上
# 确认线上 revid 与本地基线一致后，再正式推送（每次只推一个页面）
python bwiki/tools/sync.py push --page "<页面标题>" --apply --summary "REQ-xxx：..."
```

- 推送工具会校验 `basetimestamp` 与本地 revid 基线，**冲突即停手**，先重新 pull 合并。
- 多文件改动（如同时改 `Common.css` + `XbgdFilter.js`）按依赖顺序推送，先推向后兼容的一方。
- **Fail 条件**：diff 混入无关格式化改动；未设 `BWIKI_COOKIE` 或绕过冲突强推；编辑摘要未关联 REQ。

## 闸门 5 · 线上验收与归档

1. **清缓存**：对改动的页面 URL 追加 `?action=purge` 访问一次，浏览器强制刷新。
2. **多维验收**：
   - 宽度：1600px（表头吸顶无留白/不压首行）、1280px、992px、768px（短字段不断词、无整页横向溢出）、375px；
   - 主题：浅色田园 + 深夜星空；
   - 功能回归：按钮筛选、多关键词搜索、表头三态排序、分页、勾勾册勾选与「未收集/已收集」切换。
3. **文档收尾**：
   - DEV 记录补全「实际改动 revid / 验证结果 / 回滚方式」；
   - REQ 验收标准逐项打勾，状态改为「已上线」，同步 `bwiki/docs/README.md` 索引表；
   - Git 提交使用 `feat(bwiki): ...` / `fix(bwiki): ...` / `docs(bwiki): ...` 前缀。
- **Fail 条件**：只推了代码没验收；REQ/DEV 状态停留在「开发中」未闭环。

---

## 交付前自检表（逐条打勾）

```text
□ G0 已定级：标准轨道有 REQ+DEV，轻量轨道有 DEV
□ G1 已 pull 最新基线，diff 无历史漂移，revid 已记录
□ G2 已用 insource 查全站引用面，断点/优先级/兼容性无冲突
□ G3 check.py 通过（JS 语法 + wikitext 配对 + 组号对应）
□ G4 sync.py diff 最小化，单页 push 预览确认，revid 无冲突，摘要含 REQ 编号
□ G5 已 purge 缓存，5 档宽度 + 双主题 + 筛选/排序/勾勾册回归通过，文档与 git 已收尾
```
