# 06 · 搜索图鉴

[← 返回接口目录](README.md)

在名称、简介和描述中做模糊搜索。用于顶部搜索弹层和独立搜索页。

- **方法 / 路径**：`GET /api/v1/search`
- **鉴权**：无
- **缓存建议**：按关键词与 limit 缓存

## 查询参数

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `q` | string | 是 | — | 关键词，1–40 个字符 |
| `limit` | int | 否 | `20` | 返回数量，1–50 |

## 响应结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `query` | string | 本次查询关键词 |
| `total` | int | 命中总数 |
| `items` | EntrySummary[] | 结果列表，最多 `limit` 条 |

## 示例

```http
GET /api/v1/search?q=%E7%95%AA%E8%8C%84&limit=20 HTTP/1.1
Host: 127.0.0.1:8000
```

`q` 的原始值为“番茄”。示例仅展示前 3 条，实际 `total` 为 12。

```json
{
  "query": "番茄",
  "total": 12,
  "items": [
    {
      "slug": "tomato",
      "name": "番茄",
      "number": "002",
      "rarity": 1,
      "kind_label": null,
      "image": "/static/images/entries/tomato.png",
      "summary": "从番茄株上采摘下来的果实，很常见，看起来，生了“一堆”气。",
      "tags": ["作物", "番茄", "可种植"],
      "is_new": false,
      "is_stub": false,
      "category": {"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"},
      "section": {"slug": "crops", "name": "作物"},
      "group": {"slug": "tomato", "name": "番茄"}
    },
    {
      "slug": "plump-tomato",
      "name": "丰硕番茄",
      "rarity": 1,
      "is_stub": true,
      "category": {"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"},
      "section": {"slug": "crops", "name": "作物"},
      "group": {"slug": "tomato", "name": "番茄"}
    },
    {
      "slug": "tomato-fish-soup",
      "name": "汤汁番茄鱼",
      "rarity": 1,
      "is_stub": true,
      "category": {"slug": "dishes", "name": "菜肴", "icon": "bowl", "accent": "apricot"},
      "section": {"slug": "stir-fry", "name": "炒菜"},
      "group": {"slug": "home-stir-fry", "name": "家常炒菜"}
    }
  ]
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `422` | 缺少 `q`、关键词为空或超过 40 字符 |

## 备注

- 结果按条目的 `sort_order` 稳定排序，暂未实现相关性打分；
- 当前使用 SQLite `LIKE`，数据量变大后可迁移到 FTS5 或外部搜索服务，响应结构不变；
- 前端搜索弹层有 280ms 防抖，输入为空时不发请求。
