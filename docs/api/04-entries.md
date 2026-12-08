# 04 · 条目筛选

[← 返回接口目录](README.md)

按分类、章节、分组、稀有度与关键词筛选条目，支持分页。适合做索引页、筛选器和
未来的高级检索。

- **方法 / 路径**：`GET /api/v1/entries`
- **鉴权**：无
- **缓存建议**：按查询参数缓存

## 查询参数

| 参数 | 类型 | 必填 | 默认 | 说明 |
| --- | --- | --- | --- | --- |
| `category` | string | 否 | — | 分类 slug，如 `plants` |
| `section` | string | 否 | — | 章节 slug，如 `crops` |
| `group` | string | 否 | — | 分组 slug，如 `tomato` |
| `rarity` | int | 否 | — | 稀有度，`1`–`3` |
| `q` | string | 否 | — | 名称 / 简介 / 描述模糊匹配 |
| `limit` | int | 否 | `50` | 每页数量，`1`–`100` |
| `offset` | int | 否 | `0` | 偏移量，`>= 0` |

## 响应结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `items` | EntrySummary[] | 当前页条目 |
| `total` | int | 过滤后的总条数 |
| `limit` | int | 本次请求的每页数量 |
| `offset` | int | 本次请求的偏移量 |

`EntrySummary` 中与列表展示相关的两个字段：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `facts` | Fact[] | 键值设定，列表页直接展示体长、收藏积分等 |
| `facets` | object | 结构化筛选字段，固定键：生物为地区 / 出没地 / 活跃季节 / 出没时间 / 活跃天气；植物为原产星系 / 成熟周期 / 变种 |

## 示例

按章节和稀有度筛选：

```http
GET /api/v1/entries?category=creatures&section=aquatic&rarity=2 HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "items": [
    {
      "slug": "grass-carp",
      "name": "草鱼",
      "number": null,
      "rarity": 2,
      "kind_label": null,
      "image": "/static/images/entries/grass-carp.png",
      "summary": "在淡水水域悠游的常见鱼类，体色青灰，鳞片细密。",
      "facts": [
        {"label": "活跃季节", "value": "全年"},
        {"label": "水域", "value": "淡水区域"},
        {"label": "分布星系", "value": "全星系"}
      ],
      "facets": {
        "地区": "待补",
        "出没地": "待补",
        "活跃季节": "全年",
        "出没时间": "待补",
        "活跃天气": "待补"
      },
      "tags": ["鱼类", "淡水", "全年"],
      "is_new": false,
      "is_stub": true,
      "category": {"slug": "creatures", "name": "生物", "icon": "bug", "accent": "lagoon"},
      "section": {"slug": "aquatic", "name": "水生生物"},
      "group": {"slug": "fish-four-seasons", "name": "鱼荡四季"}
    },
    {
      "slug": "sunfish",
      "name": "太阳鱼",
      "number": null,
      "rarity": 2,
      "kind_label": null,
      "image": "/static/images/entries/sunfish.png",
      "summary": "色彩斑斓的淡水鱼，侧扁的身体上分布着蓝绿色斑点。",
      "tags": ["鱼类", "淡水", "全年"],
      "is_new": false,
      "is_stub": true,
      "category": {"slug": "creatures", "name": "生物", "icon": "bug", "accent": "lagoon"},
      "section": {"slug": "aquatic", "name": "水生生物"},
      "group": {"slug": "fish-four-seasons", "name": "鱼荡四季"}
    }
  ],
  "total": 2,
  "limit": 50,
  "offset": 0
}
```

分页：

```http
GET /api/v1/entries?category=plants&limit=10&offset=10
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `422` | `rarity` 超出 1–3、`limit` 超出 1–100 等 |

## 备注

- 只传 `section` 或 `group` 时，查询会自动关联章节表；
- 不存在的分类 / 章节返回空列表和 `total=0`，不抛 404；
- 关键词同时匹配 `name`、`summary`、`description`，使用 `LIKE`，对中文大小写无影响；
- 列表接口不返回 `description` 与 `source`，需要完整字段请取条目详情。
