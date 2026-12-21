"""本地记忆读写路由：勾勾册等个人状态的持久化。"""

from __future__ import annotations

from fastapi import APIRouter, HTTPException, Path

from app.config import BASE_DIR, get_settings
from app.schemas import (
    CollectionListPatch,
    CollectionListPut,
    CollectionListResponse,
    CollectionsStateResponse,
)
from app.state_store import LIST_NAME_RE, get_collection_store

router = APIRouter(prefix="/state", tags=["state"])

LIST_PATH = Path(pattern=r"^[a-z0-9][a-z0-9-]{0,63}$")


def _clean_slugs(values: list[str]) -> list[str]:
    cleaned: set[str] = set()
    for value in values:
        slug = value.strip()
        if not slug or len(slug) > 96:
            raise HTTPException(status_code=422, detail=f"非法的条目 slug：{value!r}")
        cleaned.add(slug)
    return sorted(cleaned)


@router.get(
    "/collections",
    response_model=CollectionsStateResponse,
    summary="读取全部勾勾册记录",
    description="从项目本地记忆目录读取所有分册的已收集条目 slug 列表。",
)
def get_collections() -> CollectionsStateResponse:
    store = get_collection_store()
    snap = store.snapshot()
    try:
        rel = store.path.relative_to(BASE_DIR.parent).as_posix()
    except ValueError:
        rel = store.path.as_posix()
    return CollectionsStateResponse(lists=snap["lists"], updated_at=snap["updated_at"], storage_file=rel)


@router.get(
    "/collections/{list_name}",
    response_model=CollectionListResponse,
    summary="读取指定分册的勾勾册",
)
def get_collection_list(
    list_name: str = LIST_PATH,
) -> CollectionListResponse:
    slugs, updated_at = get_collection_store().get_list(list_name)
    return CollectionListResponse(list_name=list_name, slugs=slugs, updated_at=updated_at)


@router.patch(
    "/collections/{list_name}",
    response_model=CollectionListResponse,
    summary="增量勾选或取消条目",
    description="服务端原子合并 `add` / `remove`，避免覆盖其他标签页或设备刚写入的记录。",
)
def patch_collection_list(
    payload: CollectionListPatch,
    list_name: str = LIST_PATH,
) -> CollectionListResponse:
    if not LIST_NAME_RE.match(list_name):
        raise HTTPException(status_code=422, detail="非法的列表名")
    add = _clean_slugs(payload.add)
    remove = _clean_slugs(payload.remove)
    slugs, updated_at = get_collection_store().patch_list(list_name, add, remove)
    return CollectionListResponse(list_name=list_name, slugs=slugs, updated_at=updated_at)


@router.put(
    "/collections/{list_name}",
    response_model=CollectionListResponse,
    summary="全量覆盖指定分册的勾勾册",
)
def put_collection_list(
    payload: CollectionListPut,
    list_name: str = LIST_PATH,
) -> CollectionListResponse:
    slugs = _clean_slugs(payload.slugs)
    updated_at = get_collection_store().put_list(list_name, slugs)
    return CollectionListResponse(list_name=list_name, slugs=slugs, updated_at=updated_at)


@router.delete(
    "/collections/{list_name}",
    response_model=CollectionListResponse,
    summary="清空指定分册的勾勾册",
)
def clear_collection_list(
    list_name: str = LIST_PATH,
) -> CollectionListResponse:
    updated_at = get_collection_store().put_list(list_name, [])
    return CollectionListResponse(list_name=list_name, slugs=[], updated_at=updated_at)
