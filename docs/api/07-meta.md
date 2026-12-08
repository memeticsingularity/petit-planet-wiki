# 07 · 站点元信息

[← 返回接口目录](README.md)

返回游戏名、站点名、内容版本、条目统计与免责声明，供页脚、统计卡片和部署检查使用。

- **方法 / 路径**：`GET /api/v1/meta`
- **鉴权**：无
- **缓存建议**：可短时缓存

## 请求参数

无。

## 响应字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `game` | string | 游戏名 |
| `site` | string | 站点名 |
| `api_version` | string | API 版本 |
| `content_updated_at` | string | 内容最后整理日期，`YYYY-MM-DD` |
| `entry_count` | int | 条目总数 |
| `category_count` | int | 分类总数 |
| `published_category_count` | int | 已开放分类数 |
| `disclaimer` | string | 免责声明 |

## 示例

```http
GET /api/v1/meta HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "game": "星布谷地",
  "site": "万象手账",
  "api_version": "0.1.0",
  "content_updated_at": "2026-12-09",
  "entry_count": 720,
  "category_count": 6,
  "published_category_count": 3,
  "disclaimer": "非官方玩家资料站，游戏素材版权归原权利方所有。"
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `500` | 数据库查询失败 |

## 备注

- `content_updated_at` 来自后端配置 `PPW_CONTENT_UPDATED_AT` 的默认值；
- 条目数实时统计，分类数包含筹备中分类。
