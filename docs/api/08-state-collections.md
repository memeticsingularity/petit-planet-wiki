# 08 · 勾勾册状态读写（本地记忆目录）

[← 返回接口目录](README.md)

图鉴内容本身是只读的，但用户在本地站点勾选的「勾勾册」属于需要长期保留的个人状态。
后端把它持久化到项目内的本地记忆目录（默认 `backend/var/memory/collections.json`），
前端通过本组接口读写；重新执行 `python -m app.seed --reset` 重建图鉴库不会清空该文件，
且 `backend/var/` 已被 Git 忽略，不会污染工作区。

- **存储目录**：`backend/var/memory/`（可通过环境变量 `PPW_MEMORY_DIR` 覆盖）
- **鉴权**：无（仅面向本机运行的个人资料站）
- **并发安全**：进程内写锁 + 临时文件原子替换；增量接口在服务端先读后合并，多标签页同时勾选不会互相覆盖

## 1. 读取全部勾勾册

`GET /api/v1/state/collections`

```json
{
  "lists": {
    "dishes": ["he-xia-mi-mai-nai", "su-cui-jia-he"]
  },
  "updated_at": "2026-12-21T13:55:34.293149+00:00",
  "storage_file": "backend/var/memory/collections.json"
}
```

## 2. 读取指定分册

`GET /api/v1/state/collections/{list_name}`

- `list_name`：小写字母 / 数字 / 短横线（如 `dishes`），长度 1–64。

```json
{
  "list_name": "dishes",
  "slugs": ["he-xia-mi-mai-nai"],
  "updated_at": "2026-12-21T13:55:34.293149+00:00"
}
```

## 3. 增量勾选 / 取消（推荐）

`PATCH /api/v1/state/collections/{list_name}`

请求体：

```json
{
  "add": ["su-cui-jia-he"],
  "remove": ["he-xia-mi-mai-nai"]
}
```

服务端在同一写锁内完成「删除 `remove` → 加入 `add` → 去重排序落盘」，响应返回合并后的最新
`CollectionListResponse`。前端每次点击勾选框调用一次即可；若请求失败，前端会把改动暂存在
浏览器 `ppw-collect-pending-v1` 队列，待后端恢复后自动补发。

## 4. 全量覆盖指定分册

`PUT /api/v1/state/collections/{list_name}`

请求体：`{"slugs": ["he-xia-mi-mai-nai"]}`。适用于导入外部备份；日常打勾请优先用 PATCH。

## 5. 清空指定分册

`DELETE /api/v1/state/collections/{list_name}`

返回 `slugs: []` 的空记录。

## 错误码

| 状态码 | 场景 |
| --- | --- |
| `422` | `list_name` 含大写 / 路径字符，或 `slugs` 中存在空字符串、超长字符串（>96 字符） |
| `500` | 记忆目录不可写或磁盘异常 |
