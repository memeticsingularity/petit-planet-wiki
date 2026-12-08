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
| `total_count` | 游戏内官方图鉴总数 | 作物 85 |
| `entry_count` | 由数据库实时统计的本站收录数 | 作物 2 |

分类卡片展示的是“收录 / 图鉴”，不把玩家个人进度写进公共数据。官方总数来自截图
中的分类标题与分组进度，`entry_count` 不手工维护。

## 3. `seed.json` 结构

```json
{
  "meta": {
    "game": "星布谷地",
    "content_version": "0.1.0",
    "updated_at": "2026-12-09",
    "note": "首批内容来自玩家提供的游戏内图鉴截图。"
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
      "total_count": 202,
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
| `total_count` | int | 官方图鉴总数 |
| `status` | `published` \| `planned` | 是否开放详情 |
| `sort_order` | int | 升序 |
| `sections` | array | 章节列表；planned 分类可为空 |

### Section 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 在同一分类内唯一 |
| `name` | string | 章节名，如“作物” |
| `description` | string | 章节说明 |
| `total_count` | int | 该章节的官方图鉴总数 |
| `sort_order` | int | 升序 |
| `groups` | array | 分组 |
| `entries` | array | 条目 |

### Group 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 在同一章节内唯一 |
| `name` | string | 分组名，如“番茄” |
| `total_count` | int | 该分组的官方总数 |
| `meta` | object | 筛选信息，值为字符串，如 `{"水域": "淡水区域"}` |
| `sort_order` | int | 升序 |

### Entry 字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | **全局唯一**，用于 `/entries/{category}/{slug}` |
| `name` | string | 条目中文名 |
| `group` | string \| 省略 | 所属分组 slug；省略表示不分组 |
| `number` | string \| 省略 | 游戏内图鉴编号，如 `"002"` |
| `rarity` | int | 1–3，来自游戏内图鉴的星数 |
| `kind_label` | string \| 省略 | 附加分类标签，如菜肴的“简单” |
| `image` | string | `/static/images/entries/{slug}.png` |
| `summary` | string | 卡片 / 搜索结果的一句话简介 |
| `description` | string | 详情页描述；没有官方文本时写中性的资料说明 |
| `facts` | array | `{"label": "...", "value": "..."}`，通用键值对 |
| `tags` | string[] | 标签，用于展示与搜索 |
| `source` | object | 来源信息，见下 |
| `is_new` | bool | 游戏内是否带“新”标记 |
| `is_stub` | bool | 是否缺少部分设定；前端显示“待补” |
| `sort_order` | int | 章节内升序 |

`source` 推荐结构：

```json
{
  "type": "game_screenshot",
  "label": "游戏内「番茄」详情页",
  "captured_at": "2026-12-09",
  "note": "数值来自详情页；生长阶段与图鉴总数来自同批截图。"
}
```

## 4. 内容原则

1. **不编造**：没有确认的数值宁可不填，并把 `is_stub` 设为 `true`；
2. **不把玩家进度当百科数据**：总数字段用官方图鉴总数，不用“我收集了多少”；
3. **来源可追溯**：每个条目至少写清来自哪张游戏内图鉴或详情页；
4. **未知条目不占位**：不用“???”创建空条目，只在分组上保留官方总数；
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
