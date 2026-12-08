# 01 · 健康检查

[← 返回接口目录](README.md)

用于部署探活。返回 API 版本、数据库类型和当前已收录条目数。

- **方法 / 路径**：`GET /api/v1/health`
- **鉴权**：无
- **缓存建议**：不缓存

## 请求参数

无。

## 响应字段

| 字段 | 类型 | 说明 |
| --- | --- | --- |
| `status` | `"ok"` | 服务状态 |
| `version` | string | API 版本 |
| `database` | string | `sqlite` 或 `external` |
| `entry_count` | int | 当前条目总数 |

## 示例

```http
GET /api/v1/health HTTP/1.1
Host: 127.0.0.1:8000
```

```json
{
  "status": "ok",
  "version": "0.1.0",
  "database": "sqlite",
  "entry_count": 720
}
```

## 错误

| 状态码 | 场景 |
| --- | --- |
| `500` | 数据库不可用或查询失败 |

## 备注

- 适合容器健康检查、反向代理探活；
- `entry_count` 会随内容导入变化，不使用缓存头时每次实时统计。
