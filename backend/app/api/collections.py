"""万象收藏分类与分类详情路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import CategoryDetail, CollectionOverview
from app.services import category_detail, collection_overview

router = APIRouter(prefix="/collections", tags=["collections"])


@router.get(
    "",
    response_model=CollectionOverview,
    summary="万象收藏总览",
    description="返回全部分类（含筹备中分类）、已收录条目数与站点统计。",
)
def get_collections(db: Session = Depends(get_db)) -> CollectionOverview:
    return collection_overview(db)


@router.get(
    "/{slug}",
    response_model=CategoryDetail,
    summary="分类详情",
    description="按分类 slug 返回章节、分组与全部已收录条目。",
    responses={404: {"description": "分类不存在"}},
)
def get_collection(slug: str, db: Session = Depends(get_db)) -> CategoryDetail:
    detail = category_detail(db, slug)
    if detail is None:
        raise HTTPException(status_code=404, detail=f"未找到分类：{slug}")
    return detail
