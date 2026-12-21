# API 文档目录

《星布谷地 · 万象手账》的 HTTP API（图鉴只读 + 勾勾册本地状态读写）。一个接口一份文档，本页是总目录与通用约定。

- **Base URL（开发）**：`http://127.0.0.1:8000`
- **API 前缀**：`/api/v1`
- **交互式文档**：Swagger UI `/docs`、ReDoc `/redoc`
- **机器可读规范**：[openapi.json](../openapi.json)
- **编码**：UTF-8
- **鉴权**：本机使用，无需鉴权；图鉴接口只读，勾勾册状态接口支持读写

> 前端开发服务器会把 `/api` 与 `/static` 代理到后端，所以也可以从
> `http://127.0.0.1:5173/api/v1/...` 访问。

## 目录

| 编号 | 方法 | 路径 | 文档 | 说明 |
| --- | --- | --- | --- | --- |
| 01 | GET | `/api/v1/health` | [健康检查](01-health.md) | 服务探活、版本与条目计数 |
| 02 | GET | `/api/v1/collections` | [万象收藏总览](02-collections.md) | 全部分类、统计与站点元信息 |
| 03 | GET | `/api/v1/collections/{slug}` | [分类详情](03-collection-detail.md) | 章节、分组与分类下全部条目 |
| 04 | GET | `/api/v1/entries` | [条目筛选](04-entries.md) | 按分类 / 章节 / 分组 / 稀有度 / 关键词筛选 |
| 05 | GET | `/api/v1/entries/{category_slug}/{entry_slug}` | [条目详情](05-entry-detail.md) | 设定、来源与相关条目 |
| 06 | GET | `/api/v1/search` | [搜索图鉴](06-search.md) | 名称、简介、描述模糊搜索 |
| 07 | GET | `/api/v1/meta` | [站点元信息](07-meta.md) | 内容版本、数量与免责声明 |
| 08 | GET / PATCH / PUT / DELETE | `/api/v1/state/collections` | [勾勾册状态读写](08-state-collections.md) | 持久化到项目本地记忆目录 `backend/var/memory/` |

## 通用约定

### 响应格式

成功响应直接返回资源对象，不额外包 `data`。失败时返回 FastAPI 标准结构：

```json
{
  "detail": "未找到条目：not-a-real-entry"
}
```

| 状态码 | 含义 |
| --- | --- |
| `200` | 请求成功 |
| `404` | 分类或条目不存在 |
| `422` | 查询参数不合法，例如 `rarity=9` |
| `500` | 服务端异常 |

### 分页

筛选类接口使用 `limit` + `offset`。条目筛选默认 `limit=50`，最大 `100`；搜索默认
`limit=20`，最大 `50`。响应中的 `total` 是过滤后的总条数，不受分页影响。

### 内容层级

```text
Category 分类
└─ Section 章节
   └─ Group 分组
      └─ Entry 条目
```

- `total_count`：当前图鉴总条目数（目前为 BWIKI 收录数）；
- `entry_count`：本站已经整理并录入的条目数；
- `status=planned`：分类尚未开放详情；
- `is_stub=true`：条目缺少部分游戏内资料，前端显示“待补”。

### 公共对象

`CategoryRef`：

```json
{"slug": "plants", "name": "植物", "icon": "sprout", "accent": "fern"}
```

`EntrySummary`：

```json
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
```

## 静态资源

条目图片由后端挂载在 `/static`，示例：

```http
GET /static/images/entries/tomato.png
```

生产环境可用 Nginx / CDN 直接托管 `backend/app/static`，前端通过
`VITE_ASSET_BASE_URL` 指向资源域名。

## 相关文档

- [数据规范](../DATA.md)
- [素材来源](../ASSETS.md)
- [OpenAPI JSON](../openapi.json)
- 回到项目 [README](../../README.md)
