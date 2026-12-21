# BWIKI 优化文档中心

本目录存放星布谷地 BWIKI（<https://wiki.biligame.com/xbgd>）功能优化与问题修复的
正式文档，确保每一项线上改动都「先明确问题与验收标准，再实施，最后留档可回溯」。

## 目录结构

```text
bwiki/docs/
├─ README.md            # 本索引与写作规范
├─ requirements/        # 需求 / 优化方案文档（REQ-xxx）
├─ devlogs/             # 排查过程、实施记录与验收结果（DEV-xxx）
└─ templates/           # 文档模板
```

## 编号与命名规范

| 类型 | 目录 | 命名格式 | 用途 |
| --- | --- | --- | --- |
| 需求文档 | `requirements/` | `REQ-序号-english-kebab-title.md` | 记录背景、现象、根因、方案对比、影响范围与验收标准 |
| 开发记录 | `devlogs/` | `DEV-序号-YYYY-MM-DD-english-kebab-title.md` | 记录排查证据、实际改动文件、线上 revid、测试与回滚方式 |

- **文件名硬规则**：本地所有文件名（含需求、开发记录、模板源码）统一使用英文小写 kebab-case，
  禁止中文与空格；线上中文页面标题仅在 `bwiki/manifest.json` 的 `title` 字段维护。
- **产物不入库**：预览截图、HTML 原型、临时拉取的 JSON 数据一律存放在 `artifacts/`（已 gitignore），
  禁止把 `*.png` 或预览产物提交进 Git 历史；文档中只记录文字结论与 `artifacts/` 下的本地路径。
- 序号从 `001` 起递增，不复用已归档编号；一个需求可对应多次开发记录。
- 需求文档头部用 YAML 风格字段标注：`编号`、`状态`（草案 / 评审中 / 开发中 / 已上线 / 已归档）、
  `优先级`（P0 阻断 / P1 体验受损 / P2 代码健康）、`涉及页面`、`关联记录`。
- 涉及线上样式或脚本改动时，开发记录里必须写明改动前后的线上 `revid`、验证的窗口宽度
  （至少覆盖 `1600 / 1280 / 992 / 768 / 375 px`）以及是否需要清缓存（`?action=purge`）。

## 工作流程

> 强制流程与交付自检表以 [标准变更出厂 Preset（六道闸门）](../presets/standard-change-gate.md) 为准；
> 后续会话可通过技能 `petit-planet-bwiki`（源文件在 `bwiki/skill/SKILL.md`）自动加载该流程。

1. **立项**：复制 [需求文档模板](templates/requirement-template.md) 到 `requirements/REQ-xxx-*.md`，
   把用户反馈、截图现象和初步定位写清楚。
2. **排查与方案评审**：在文档中列出候选方案与取舍，确认不破坏其他引用同一样式的页面
   （例如改 `.freeze` 会影响全站所有带冻结首行的 wikitable）。
3. **实施**：按 [bwiki/README.md](../README.md) 的 `pull → 修改 → check → diff → push` 流程操作，
   并在 `devlogs/` 新建对应 `DEV-xxx` 记录关键命令与 diff 摘要。
4. **验收与归档**：对照验收标准逐项打勾（必要时附 `?action=purge` 后的验证结果），
   将需求状态改为「已上线」，并在下方索引表更新链接。

## 文档索引

| 编号 | 标题 | 状态 | 优先级 | 关联开发记录 |
| --- | --- | --- | --- | --- |
| [REQ-000](requirements/REQ-000-filter-system-overall-optimization.md) | 图鉴筛选系统整体优化（查询合并、参数精简、父子联动、DOM 重排） | 草案 | P2 | — |
| [REQ-001](requirements/REQ-001-filter-table-responsive-sticky-header.md) | 筛选表格窗口尺寸自适应与吸顶表头异常优化 | 评审中 | P1 | [DEV-001](devlogs/DEV-001-2026-12-13-filter-table-rendering-investigation.md) |
| [REQ-002](requirements/REQ-002-creature-filter-layout-ux.md) | 生物筛选页布局与筛选交互友好化优化（折叠筛选、吸顶工具栏、可选左右侧栏） | 评审中 | P1 | [DEV-002](devlogs/DEV-002-2026-12-13-creature-filter-layout-prototype.md) |
| [REQ-003](requirements/REQ-003-nature-hall-filter-pilot.md) | 自然馆筛选试验页（96 种陆生生物，REQ-001/002 灰度验证页） | 开发中 | P1 | [DEV-003](devlogs/DEV-003-2026-12-13-nature-hall-data-and-preview.md) |
| [REQ-004](requirements/REQ-004-dish-detail-collect-checkbox.md) | 菜品详情页勾勾册打勾与列表 / 筛选联动 | 开发中（待推送） | P1 | [DEV-004](devlogs/DEV-004-2026-12-21-dish-detail-collect-linkage.md) |
