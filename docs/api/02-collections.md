# 02 · 万象收藏总览

[← 返回接口目录](README.md)

返回全部分类（含筹备中分类）和站点统计。分类对象内同时包含章节结构、官方总数与
本站已收录数，可直接渲染收藏首页。

- **方法 / 路径**：`GET /api/v1/collections`
- **鉴权**：无
- **缓存建议**：可短时缓存，内容更新后失效

## 请求参数

无。

## 响应结构

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `categories` | CategorySummary[] | 全部分类，按 `sort_order` 排序 |
| `meta` | SiteMeta | 游戏名、内容版本、统计与免责声明 |

`CategorySummary`：

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `slug` | string | 分类标识 |
| `name` | string | 中文名 |
| `tagline` | string | 一句话副标题 |
| `description` | string | 分类介绍 |
| `icon` | string | 前端图标 key |
| `accent` | string | 强调色 key |
| `cover_image` | string \| null | 封面图路径 |
| `total_count` | int | 当前图鉴总条目数（BWIKI 收录数） |
| `entry_count` | int | 本站收录数 |
| `status` | `published` \| `planned` | 是否开放 |
| `sections` | SectionSummary[] | 章节列表 |

`SectionSummary` 包含 `slug / name / description / total_count / entry_count / groups`；
`GroupSummary` 包含 `slug / name / total_count / entry_count / meta`。

## 示例

```http
GET /api/v1/collections HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "categories": [
    {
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
      ]
    }
  ],
  "meta": {
    "game": "星布谷地",
    "site": "万象手账",
    "api_version": "0.1.0",
    "content_updated_at": "2026-12-09",
    "entry_count": 720,
    "category_count": 6,
    "published_category_count": 3,
    "disclaimer": "非官方玩家资料站，游戏素材版权归原权利方所有。"
  }
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `500` | 数据库查询失败 |

## 备注

- `status=planned` 的分类 `sections` 为空，仍保留 `total_count`；
- 分类内的数量字段为实时统计，不从 JSON 手工读取；
- 需要单个分类的条目列表时请使用 [分类详情](03-collection-detail.md)。
