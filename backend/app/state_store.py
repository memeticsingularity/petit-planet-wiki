"""项目本地记忆目录：以 JSON 文件持久化用户产生的轻量状态（如勾勾册）。

默认目录为 `backend/var/memory/`（被 Git 忽略，且独立于 `wiki.db`，
重新执行 `app.seed --reset` 不会清空这里的个人记录）。
"""

from __future__ import annotations

import json
import re
import threading
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from app.config import get_settings

LIST_NAME_RE = re.compile(r"^[a-z0-9][a-z0-9-]{0,63}$")


def utcnow_iso() -> str:
    return datetime.now(timezone.utc).isoformat()


class JsonStateStore:
    """单文件 JSON 状态仓库：读多写少，进程内加锁 + 临时文件原子替换。"""

    def __init__(self, path: Path) -> None:
        self.path = path
        self._lock = threading.RLock()

    def _read_unlocked(self) -> dict[str, Any]:
        if not self.path.exists():
            return {"version": 1, "updated_at": None, "lists": {}}
        try:
            data = json.loads(self.path.read_text(encoding="utf-8"))
        except (OSError, ValueError):
            return {"version": 1, "updated_at": None, "lists": {}}
        if not isinstance(data, dict) or not isinstance(data.get("lists"), dict):
            return {"version": 1, "updated_at": None, "lists": {}}
        lists: dict[str, list[str]] = {}
        for key, value in data["lists"].items():
            if isinstance(value, list):
                lists[str(key)] = sorted({str(item) for item in value if isinstance(item, str)})
        return {"version": 1, "updated_at": data.get("updated_at"), "lists": lists}

    def _write_unlocked(self, data: dict[str, Any]) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        data["updated_at"] = utcnow_iso()
        tmp = self.path.with_suffix(self.path.suffix + ".tmp")
        tmp.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
        tmp.replace(self.path)

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            return self._read_unlocked()

    def get_list(self, name: str) -> tuple[list[str], str | None]:
        with self._lock:
            data = self._read_unlocked()
            return list(data["lists"].get(name, [])), data.get("updated_at")

    def put_list(self, name: str, slugs: list[str]) -> str:
        with self._lock:
            data = self._read_unlocked()
            data["lists"][name] = sorted(set(slugs))
            self._write_unlocked(data)
            return data["updated_at"]

    def patch_list(self, name: str, add: list[str], remove: list[str]) -> tuple[list[str], str]:
        with self._lock:
            data = self._read_unlocked()
            current = set(data["lists"].get(name, []))
            current.difference_update(remove)
            current.update(add)
            data["lists"][name] = sorted(current)
            self._write_unlocked(data)
            return list(data["lists"][name]), data["updated_at"]


_store: JsonStateStore | None = None
_store_path: Path | None = None


def get_collection_store() -> JsonStateStore:
    """按当前配置返回勾勾册仓库；测试修改 `PPW_MEMORY_DIR` 后会自动切换路径。"""

    global _store, _store_path
    path = get_settings().memory_dir / "collections.json"
    if _store is None or _store_path != path:
        _store = JsonStateStore(path)
        _store_path = path
    return _store
