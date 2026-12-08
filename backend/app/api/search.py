"""站内搜索路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, Query
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import SearchResponse
from app.services import search_entries

router = APIRouter(prefix="/search", tags=["search"])


@router.get(
    "",
    response_model=SearchResponse,
    summary="搜索图鉴",
    description="按名称、简介与描述模糊搜索，最多返回 50 条。",
)
def search(
    q: str = Query(..., min_length=1, max_length=40, description="搜索关键词"),
    limit: int = Query(default=20, ge=1, le=50, description="返回数量"),
    db: Session = Depends(get_db),
) -> SearchResponse:
    return search_entries(db, q, limit=limit)
