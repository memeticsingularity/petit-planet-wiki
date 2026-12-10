# 数据规范

## 1. 数据流向

```text
backend/app/data/seed.json   ← 唯一内容源（人工编辑、review、提交）
        │
        │  python -m app.seed / 启动自动导入
        ▼
backend/var/wiki.db          ← 运行时 SQLite（忽略提交）
        │
        │  SQLAlchemy 查询
        ▼
/api/v1/*                    ← 只读 REST 响应
```

- JSON 适合逐条 review、diff 和合并；
- SQLite 让筛选、分组统计和未来扩展不必反复扫描 JSON；
- 两者都不把内容写进前端 bundle，前端只消费 API。

## 2. 层级结构

```text
Category 分类（植物 / 生物 / 菜肴 / …）
└─ Section 章节（作物 / 水生生物 / 炒菜 / …）
   └─ Group 分组（番茄 / 鱼荡四季 / 家常炒菜 / …）
      └─ Entry 条目（番茄 / 草鱼 / 炒鲜蔬 / …）
```

不是所有条目都必须属于分组：`Entry.group` 可以为空，前端会归入“其他条目”。

### 数量字段

| 字段 | 含义 | 示例 |
| --- | --- | --- |
| `total_count` | 当前图鉴总条目数（目前为 BWIKI 收录数） | 作物 85 |
| `entry_count` | 由数据库实时统计的本站收录数 | 作物 85 |

分类卡片展示的是“收录 / 图鉴”，不把玩家个人进度写进公共数据。首批总数来自游戏内截图；
全量导入后 `total_count` 使用 BWIKI 当前收录数，因此可能包含游戏内尚未解锁或尚未上线的条目。
`entry_count` 不手工维护。

## 3. `seed.json` 结构

```json
{
  "meta": {
    "game": "星布谷地",
    "content_version": "0.3.0",
    "updated_at": "2026-12-09",
    "note": "图鉴数据从 biligame 星布谷地 WIKI 导入，并保留首批游戏内截图校对内容。"
  },
  "categories": [
    {
      "slug": "plants",
      "name": "植物",
      "tagline": "把四季的绿意，夹进手账里。",
      "description": "……",
      "icon": "sprout",
      "accent": "fern",
      "cover_image": "/static/images/entries/ginkgo.png",
      "total_count": 215,
      "status": "published",
      "sort_order": 1,
      "sections": []
    }
  ]
}
```

### Category 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | URL 标识，小写短横线；全局唯一 |
| `name` | string | 中文名 |
| `tagline` | string | 一句话副标题 |
| `description` | string | 分类介绍 |
| `icon` | string | 前端图标 key：`sprout` / `bug` / `bowl` / `armchair` / `shirt` / `box` |
| `accent` | string | 强调色 key：`fern` / `lagoon` / `apricot` / `clay` / `berry` / `moss` |
| `cover_image` | string \| null | 分类封面，指向 `/static/...` |
| `total_count` | int | 当前图鉴总数（BWIKI 收录数） |
| `status` | `published` \| `planned` | 是否开放详情 |
| `sort_order` | int | 升序 |
| `sections` | array | 章节列表；planned 分类可为空 |

### Section 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 在同一分类内唯一 |
| `name` | string | 章节名，如“作物” |
| `description` | string | 章节说明 |
| `total_count` | int | 该章节的图鉴总数 |
| `sort_order` | int | 升序 |
| `groups` | array | 分组 |
| `entries` | array | 条目 |

### Group 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 在同一章节内唯一 |
| `name` | string | 分组名，如“番茄” |
| `total_count` | int | 该分组的图鉴总数 |
| `meta` | object | 分组标签，值为字符串，如 `{"季节": "全年", "星系": "全星系", "水域": "淡水区域"}` |
| `sort_order` | int | 升序 |

### Entry 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | **全局唯一**，用于 `/entries/{category}/{slug}` |
| `name` | string | 条目中文名 |
| `group` | string \| 省略 | 所属分组 slug；省略表示不分组 |
| `number` | string \| 省略 | 游戏内图鉴编号，如 `"002"` |
| `rarity` | int | 1–3；来自游戏内截图，未确认的新条目暂用 1 |
| `kind_label` | string \| 省略 | 附加分类标签，如菜肴的“简单” |
| `image` | string | `/static/images/entries/{slug}.png` |
| `summary` | string | 卡片 / 搜索结果的一句话简介 |
| `description` | string | 详情页描述；没有官方文本时写中性的资料说明 |
| `facts` | array | `{"label": "...", "value": "..."}`，通用键值对 |
| `facets` | object \| 省略 | 结构化筛选字段，见下节 |
| `tags` | string[] | 标签，用于展示与搜索 |
| `source` | object | 来源信息，见下 |
| `is_new` | bool | 游戏内是否带“新”标记 |
| `is_stub` | bool | 是否缺少部分设定；前端显示“待补” |
| `sort_order` | int | 章节内升序 |

`source` 推荐结构：

```json
{
  "type": "biligame_wiki",
  "label": "biligame 星布谷地 WIKI",
  "url": "https://wiki.biligame.com/xbgd/番茄",
  "captured_at": "2026-12-09",
  "note": "条目数据来自 BWIKI 图鉴页；条件以 facets / facts 为准。"
}
```

### `facets` 筛选字段

`facts` 给详情页逐条展示，`facets` 则把「可以拿来横向比较」的字段固定成键，
分类页的筛选器与条件表都只读它，不猜字段含义。

| 分类 | 固定键 | 取值来源 |
| --- | --- | --- |
| `creatures` | `地区` / `出没地` / `活跃季节` / `出没时间` / `活跃天气` / `品质` | BWIKI「基础信息」表 |
| `plants` | `类别` / `获取方式` / `成熟周期` | BWIKI 物品卡片与作物页 |
| `dishes` | `难度` / `类别` / `调味` / `厨具` | BWIKI 菜谱页「其他信息」表 |

约定：

- 键必须齐全，缺数据时写 `"待补"`，不要省略键——表格列与筛选项才不会错位；
- `facets` 与 `facts` 同源：有 `facts` 的字段同时写进 `facets`，避免两处口径不同；
- 新增可筛选维度时，先改 `seed.json`，再在
  `frontend/src/lib/catalog.ts` 的 `buildCatalogConfig()` 里登记筛选项与表格列。

```json
"facets": {
  "地区": "全地区",
  "出没地": "草地",
  "活跃季节": "全年",
  "出没时间": "全天",
  "活跃天气": "任意天气"
}
```

### 生物分组标签与组内顺序

水生生物 / 陆地生物的分组把图鉴标题右侧的标签存进 `meta`，分类页会逐个渲染成小标签：

| 键 | 用于 | 常见取值 |
| --- | --- | --- |
| `季节` | 两册 | 全年 / 春季 / 冬季 |
| `星系` | 两册 | 全星系 / 特殊条件 |
| `水域` | 水生 | 淡水区域 / 海水区域 / 全水域 |
| `位置` | 陆地 | 低位置 / 视平位置 / 高位置 |

- 仅录入截图能确认的分组：水生 5 组（鱼荡四季 / 鱼荡四季·特产 / 春水鱼游 / 冬鱼潜渊 /
  海阔任鱼跃）、陆地 6 组（四季虫歌·地面 / 视平 / 高空 / 特产、冬沐虫歌、虫鸣春晓）；
  冰期、星屿与沐雪分组暂无依据，`meta` 留空，不猜；
- 特产组不受星系限制，`星系` 位置按游戏写成「特殊条件」；
- 组内 `sort_order` 按游戏图鉴从左到右、从上到下排列，可用
  `scripts/apply_creature_catalog.py` 重放（组内出现新条目时脚本会报错，提示先补顺序）；
- 截图只露出部分位置的组，用「锚点」固定已知条目（春水鱼游的宅泥鱼第 12 位、
  虫鸣春晓的鹤顶粉蝶第 6 位），其余沿用原相对顺序；
- 截图证实属于某组、但站内落在「其他记录」的条目，脚本会移回该组；
  虫鸣春晓图鉴 17 条而站内只确认 15 条，组头如实显示 `15/17`，缺的两条不建占位条目。

> 图鉴卡片下方的 ◆ 是玩家当前的**最大体型等级**，满级显示 `MAX`，与稀有度无关，
> 也不写入公共数据；`rarity` 不要按 ◆ 的数量修改。

## 3.1 数据来源与导入

当前 `seed.json` 由 `scripts/import_biligame.py` 从 BWIKI 批量生成，再合并回仓库：

```text
BWIKI 分类（鱼类 / 陆地生物 / 海岸生物 / 作物 / 花卉 / 材料 / 菜肴）
        │  抓取 raw wikitext
        ▼
scripts/import_biligame.py   → artifacts/import_entries.json
        │  合并现有 seed、生成 slug、补图片路径
        ▼
scripts/merge_wiki_seed.py   → backend/app/data/seed.json
        │
        ▼
python -m app.seed --reset
```

- 生物条件表字段来自 BWIKI 的「基础信息」表：区域、栖息地、季节、时段、天气；
- 植物数据来自物品卡片与作物页，`材料` 分类中的木材 / 矿石 / 贝壳不属于植物图鉴，已过滤；
- 菜肴的难度、调味、厨具来自菜谱页的「其他信息」表，隐藏菜谱缺字段时保留「待补」；
- 图片从 BWIKI `Special:FilePath` 下载 192px 图标，已有游戏截图素材的 35 条优先保留原图。

刷新流程（需要联网）：

```powershell
backend\.venv\Scripts\python.exe scripts/fetch_biligame.py
backend\.venv\Scripts\python.exe scripts/import_biligame.py
backend\.venv\Scripts\python.exe scripts/merge_wiki_seed.py
backend\.venv\Scripts\python.exe scripts/download_wiki_images.py
backend\.venv\Scripts\python.exe scripts/merge_wiki_seed.py   # 第二次：把已下载的图片写回 seed
cd backend
.\.venv\Scripts\python.exe -m app.seed --reset
```

结构校验：

```powershell
backend\.venv\Scripts\python.exe scripts/validate_seed.py
```

## 4. 内容原则

1. **不编造**：没有确认的数值宁可不填，并把 `is_stub` 设为 `true`；
2. **不把玩家进度当百科数据**：总数字段用当前图鉴总数（目前为 BWIKI 收录数），不用“我收集了多少”；
3. **来源可追溯**：每个条目至少写清来自哪张游戏内图鉴或详情页；
4. **未知条目不占位**：不用“???”创建空条目，缺少的字段写「待补」；
5. **描述克制**：没有官方描述时，写客观外观说明，不补写游戏机制；
6. **中文优先**：slug 用英文小写，名称与描述用简体中文。

## 5. 新增或修改条目

1. 在 `backend/app/data/seed.json` 找到对应分类 / 章节 / 分组；
2. 添加条目，确保 `slug` 全局唯一、`group` 引用存在；
3. 将图片处理成透明底 PNG，放到 `backend/app/static/images/entries/{slug}.png`；
4. 重新导入并检查：

```powershell
cd backend
.\.venv\Scripts\python.exe -m app.seed --reset
.\.venv\Scripts\python.exe -m pytest
```

5. 启动前端，访问分类页与详情页确认图片、字段与来源；
6. 更新 `backend/app/config.py` 的 `content_updated_at` 与 `seed.json` 的 `meta.updated_at`。

> 普通启动只会自动导入**空库**。修改现有内容后需要在 backend 目录执行
> `python -m app.seed`（幂等 upsert）或 `--reset`（清空重建）。
> upsert 不会删除已从 seed 中移除的旧条目；需要完全同步时用 `--reset`。

## 6. 图片规范

- 格式：PNG，保留透明通道；
- 内容：只保留条目主体，去掉截图里的分类标题、进度、按钮、“新”角标等 UI；
- 命名：与条目 `slug` 一致；
- 体积：建议长边 ≤ 600px，单张 ≤ 300KB；
- 来源：首批素材的处理方式见 [ASSETS.md](ASSETS.md)；
- 版本管理：所有 PNG 通过 Git LFS 管理，不要绕过 `.gitattributes`。

## 7. API 与校验

- 新增字段时需要同步修改：
  `models.py` → `schemas.py` → `services.py` → `docs/api/` 对应接口文档 → 前端 `types.ts`；
- 运行 `python -m app.export_openapi` 更新 `docs/openapi.json`；
- 测试位于 `backend/tests/`，覆盖总量、分类、详情、筛选、搜索、404 与静态图片。

## 8. 分类页视图约定（PC Web）

分类页由 `frontend/src/lib/catalog.ts` 决定每个分册「怎么排、怎么筛」：

| 分册 | 默认视图 | 说明 |
| --- | --- | --- |
| 植物 | 标本卡 | 一页一张，适合看外观与描述；可切换到条件表 |
| 生物 | 条件表 | 五列出没条件横向对比，可切换回图鉴卡 |
| 菜肴 | 图鉴卡 | 以难度与类别为主 |

- 顶部是全量枚举的筛选条，左侧固定「本册目录」：目录按章节 / 分组定位，筛选条件可叠加；
- 条件表支持点表头排序，`"待补"` 统一排在最后；
- 当前只做桌面端布局，移动端适配不在本轮范围内。
