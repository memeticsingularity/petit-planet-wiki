# 05 · 条目详情

[← 返回接口目录](README.md)

返回单个条目的完整图鉴信息、结构化的游戏内设定、来源信息以及同章节的相关条目。

- **方法 / 路径**：`GET /api/v1/entries/{category_slug}/{entry_slug}`
- **鉴权**：无
- **缓存建议**：可短时缓存

## 路径参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `category_slug` | string | 是 | 分类 slug，如 `plants` |
| `entry_slug` | string | 是 | 条目 slug，如 `tomato` |

## 响应结构

包含 `EntrySummary` 的全部字段，并追加：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `description` | string | 详情页描述 |
| `facts` | Fact[] | 通用键值设定，如成熟周期、出没地 |
| `source` | object | 来源类型、标签、整理日期与备注 |
| `related` | EntrySummary[] | 同章节相关条目，最多 4 条 |

`Fact`：

```json
{"label": "成熟周期", "value": "2 天成熟"}
```

## 示例

```http
GET /api/v1/entries/plants/tomato HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "slug": "tomato",
  "name": "番茄",
  "number": null,
  "rarity": 1,
  "kind_label": null,
  "image": "/static/images/entries/tomato.png",
  "summary": "从番茄株上采摘下来的果实，很常见，看起来，生了“一堆”气。",
  "tags": ["作物", "番茄", "一般果实"],
  "is_new": false,
  "is_stub": false,
  "category": {"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"},
  "section": {"slug": "crops", "name": "作物"},
  "group": {"slug": "zuo-wu-tu-jian", "name": "作物图鉴"},
  "description": "从番茄株上采摘下来的果实，很常见，看起来，生了“一堆”气。",
  "facts": [
    {"label": "类别", "value": "作物"},
    {"label": "成熟周期", "value": "2 天成熟"},
    {"label": "获取方式", "value": "格连商店购买种子后种植；首次收获解锁对应配方"},
    {"label": "变体数量", "value": "9 种（含各色果王）"},
    {"label": "全部变体", "value": "瘦小番茄、番茄、奇异番茄、丰硕番茄、梦幻果王番茄……"}
  ],
  "facets": {"类别": "作物", "获取方式": "格连商店购买种子后种植……", "成熟周期": "2 天成熟"},
  "source": {
    "type": "biligame_wiki",
    "label": "biligame 星布谷地 WIKI",
    "captured_at": "2026-12-09",
    "note": "条目数据来自 BWIKI 图鉴页；条件以 facets / facts 为准。"
  },
  "related": [
    {
      "slug": "plump-tomato",
      "name": "丰硕番茄",
      "rarity": 1,
      "is_stub": true,
      "category": {"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"},
      "section": {"slug": "crops", "name": "作物"},
      "group": {"slug": "zuo-wu-tu-jian", "name": "作物图鉴"}
    }
  ]
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `404` | 条目不存在，或条目不属于该分类 |
| `500` | 数据库查询失败 |

```json
{
  "detail": "未找到条目：not-a-real-entry"
}
```

## 备注

- `related` 优先返回同分组条目，其次是同章节条目；
- 没有游戏内数值的条目 `facts` 为空数组，`is_stub=true`，前端展示“资料待补”；
- `source` 是开放的 JSON 对象，后续可加入校对者、截图 URL 等字段。
