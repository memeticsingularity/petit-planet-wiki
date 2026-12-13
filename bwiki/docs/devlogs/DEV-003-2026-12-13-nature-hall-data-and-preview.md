# DEV-003：2026-12-13 自然馆筛选数据核实与本地预览

- **关联需求**：[REQ-003](../requirements/REQ-003-nature-hall-filter-pilot.md)
- **日期**：2026-12-13
- **执行人**：DeepSeek Harness
- **状态**：本地草稿与交互预览已完成，待用户确认是否推送上线

## 1. 本次目标

新建独立于 `生物筛选` 的 `自然馆筛选` 试验页（对应万象馆·自然馆，即全部陆生生物），
核实线上 SMW 字段，起草页面 wikitext，并用真实数据 + 线上 `XbgdFilter.js` 制作本地交互预览。

## 2. 数据核实（SMW `action=ask`，逐次单请求）

- 线上无 `自然馆*` 同名页面，可安全新建。
- `[[分类:生物]][[类别::陆生生物]]` 共 96 条，`?万象展台` 100% 为 `自然馆 - <分区>`：
  树林区 29、花园区 22、草地区 20、滨水区 9、鼠妇洞穴区 9、萤火虫洞穴区 5、沙漠区 2。
- 类型分布：昆虫 87、陆生节肢动物 4、陆生软体动物 3、陆生爬行动物 2；
  细分 12 项（甲虫 29、蝴蝶 20、飞蛾 14、蜻蜓 9、蜂 7、蚁 5、螳螂 2、蚜虫 1 等）。
- 注意：自然馆页 9 个筛选项里**未收录普通「星屿特产」**，因此地区按钮只保留实际存在的 6 项
  （全地区、禾夏、塔法、沐雪季星屿特产、塔法T31区星屿特产、禾夏H83区星屿特产）。
- 96 条完整字段缓存于 `artifacts/ux-mockup/nature-data.json`（本地临时）。

## 3. 实际改动

| 文件 | 说明 |
| --- | --- |
| `bwiki/pages/nature-hall-filter.wiki` | 新建本地草稿（94 行）：9 组精简筛选 + 勾勾册 + 单个 `#ask` 复用 `生物筛选/行`，外层包 `.xbgd-filter-v2` |
| `bwiki/manifest.json` | 登记 `自然馆筛选`，标记 `"draft": true` |
| `bwiki/tools/sync.py` | 支持 `draft: true`：pull 跳过本地草稿；diff 提示待新建行数；push 支持线上不存在时新建页面（仍受 `--apply` 与 revid 保护） |
| `bwiki/docs/requirements/REQ-003-nature-hall-filter-pilot.md` | 需求立项与验收标准 |
| `artifacts/ux-mockup/build_nature_preview.py` / `nature-hall-preview.html` | 本地交互预览生成脚本与页面（加载线上原版 `XbgdFilter.js` + 96 条真实数据） |
| `artifacts/ux-mockup/req-003-nature-hall-preview.png` | 1600×1000 宽屏左右模式实测截图（本地 artifacts，不入库） |

## 4. 验证结果

- `python bwiki/tools/check.py`：`pages/nature-hall-filter.wiki` 配对检查通过，无冗余参数提示。
- `python bwiki/tools/sync.py diff --page "自然馆筛选"`：正确识别为「本地草稿（94 行，待新建到线上）」。
- Edge 159 无头浏览器加载 `nature-hall-preview.html`：DOM 中 `.xbgd-fbar` 带
  `data-ffilter-bound="1"`，正确输出「共 96 项」、按钮计数（如 树林区 29、甲虫 29）与上下分页器，
  表格首行（独角仙，编号 1）紧贴表头，无 REQ-001 的顶部留白遮挡。

## 5. 追加：表格上方快捷操作行（2026-12-14）

- 用户提议在表格展示上方直接提供排序与高频筛选。已在本地 `mediawiki/xbgd-filter.js`
  抽出 `paintSortHeader()` 并新增 `api.setSort(col, dir)` / `api.getSort()`（与表头箭头双向同步，
  向后兼容；`node --check` 通过，`sync.py diff` 仅含该增量）。
- 预览页表格上方新增「快捷操作」行：排序下拉（默认编号 / 编号降序 / 售价升降 / 名称）、
  稀有度与时间快捷下拉（复用侧栏按钮状态）、「只看未收集」开关（走 `setPredicate`）。
- 实测 `#demo=1`（售价降序 + 金色稀有度）：筛出 20 / 96 项，首行依次为
  臭巨山蚁(199)、姬蓝星天牛(194)、兰花螳螂(194)，截图存于
  `artifacts/ux-mockup/req-003-nature-hall-quickbar.png`。

## 6. 追加：分页档位与自定义条数（2026-12-14）

- 用户反馈原分页最小 50 条/页偏大。本地 `mediawiki/xbgd-filter.js` 将 `SIZES` 扩充为
  `[10, 20, 30, 50, 100, 200, 500, 0]`，并在分页器下拉框旁新增自定义数字输入框
  （`normalizeSize` 校验 1～1000 整数或 0=全部，非法输入自动回退）。
- 自定义条数通过 `localStorage['xbgd-filter-size']` 跨筛选页共享；非预置值会自动向下拉框
  补 `<option>` 并在顶/底分页器间同步。`common.css` 补充 `.xbgd-fcustom` 胶囊输入框样式。
- 无头浏览器实测输入 12：下拉框动态出现 12 选项，首屏可见行数精确为 12；`node --check` 通过。

## 7. 后续计划

- 方案一（快速上线看效果）：先将 `.xbgd-filter-v2` 的折叠/吸顶/表格修复写入 `Common.css` 与
  `XbgdFilter.js`，再推送新页 `自然馆筛选`（线上现有页面因无 `.xbgd-filter-v2` 容器而不受影响）。
- 方案二（两步走）：先只推送 `自然馆筛选` 页面（用现有线上脚本即可正常筛选/分页），
  验证数据无误后再单独推送 `.xbgd-filter-v2` 的样式与脚本增强。
