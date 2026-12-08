# 03 · 分类详情

[← 返回接口目录](README.md)

按分类 slug 返回章节、分组和该分类下的全部条目。分类页只需要这一个请求。

- **方法 / 路径**：`GET /api/v1/collections/{slug}`
- **鉴权**：无
- **缓存建议**：可短时缓存

## 路径参数

| 参数 | 类型 | 必填 | 说明 |
| --- | --- | --- | --- |
| `slug` | string | 是 | 分类 slug，如 `plants` / `creatures` / `dishes` |

## 响应结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `category` | CategorySummary | 分类信息 |
| `sections` | SectionSummary[] | 章节与分组 |
| `entries` | EntrySummary[] | 该分类全部条目 |

> `category.sections` 与顶层 `sections` 内容一致；前端可直接使用顶层字段。

## 示例

```http
GET /api/v1/collections/plants HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "category": {
    "slug": "plants",
    "name": "植物",
    "tagline": "把四季的绿意，夹进手账里。",
    "description": "从作物到花木……",
    "icon": "sprout",
    "accent": "fern",
    "cover_image": "/static/images/entries/ginkgo.png",
    "total_count": 215,
    "entry_count": 215,
    "status": "published",
    "sections": []
  },
  "sections": [
    {
      "slug": "crops",
      "name": "作物",
      "description": "田垄与温室里的日常收获，从一颗种子开始。",
      "total_count": 85,
      "entry_count": 85,
      "groups": [
        {
          "slug": "zuo-wu-tu-jian",
          "name": "作物图鉴",
          "total_count": 85,
          "entry_count": 85,
          "meta": {}
        }
      ]
    }
  ],
  "entries": [
    {
      "slug": "tomato",
      "name": "番茄",
      "number": "002",
      "rarity": 1,
      "kind_label": null,
      "image": "/static/images/entries/tomato.png",
      "summary": "从番茄株上采摘下来的果实……",
      "tags": ["作物", "番茄", "可种植"],
      "is_new": false,
      "is_stub": false,
      "category": {"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"},
      "section": {"slug": "crops", "name": "作物"},
      "group": {"slug": "tomato", "name": "番茄"}
    }
  ]
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `404` | 分类不存在 |
| `500` | 数据库查询失败 |

```json
{
  "detail": "未找到分类：not-a-real-category"
}
```

## 备注

- 分类为 `planned` 时仍会返回 `category`，但 `sections` 与 `entries` 为空；
- 条目的 `section` / `group` 均内嵌在条目里，前端无需二次映射；
- 需要分页或跨分类筛选时使用 [条目筛选](04-entries.md)。
