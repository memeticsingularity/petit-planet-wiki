"""条目列表、筛选与详情路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import EntryDetail, EntryList
from app.services import entry_detail, list_entries

router = APIRouter(prefix="/entries", tags=["entries"])


@router.get(
    "",
    response_model=EntryList,
    summary="筛选图鉴条目",
    description=(
        "按分类、章节、分组、稀有度与关键词筛选条目。"
        "`category` / `section` / `group` 均使用 slug，关键词会匹配名称、简介和描述。"
    ),
)
def get_entries(
    category: str | None = Query(default=None, description="分类 slug，如 plants"),
    section: str | None = Query(default=None, description="章节 slug，如 crops"),
    group: str | None = Query(default=None, description="分组 slug，如 tomato"),
    rarity: int | None = Query(default=None, ge=1, le=3, description="稀有度 1–3"),
    q: str | None = Query(default=None, min_length=1, max_length=40, description="关键词"),
    limit: int = Query(default=50, ge=1, le=100, description="每页数量"),
    offset: int = Query(default=0, ge=0, description="偏移量"),
    db: Session = Depends(get_db),
) -> EntryList:
    return list_entries(
        db,
        category=category,
        section=section,
        group=group,
        rarity=rarity,
        q=q,
        limit=limit,
        offset=offset,
    )


@router.get(
    "/{category_slug}/{entry_slug}",
    response_model=EntryDetail,
    summary="图鉴条目详情",
    description="返回条目设定、图片、来源信息，以及同章节的相关条目。",
    responses={404: {"description": "条目不存在或不属于该分类"}},
)
def get_entry(
    category_slug: str,
    entry_slug: str,
    db: Session = Depends(get_db),
) -> EntryDetail:
    detail = entry_detail(db, category_slug, entry_slug)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"未找到条目：{entry_slug}")
    return detail
