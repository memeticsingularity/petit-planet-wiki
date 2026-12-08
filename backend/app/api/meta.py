"""站点元信息路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.database import get_db
from app.schemas import SiteMeta
from app.services import site_meta

router = APIRouter(prefix="/meta", tags=["meta"])


@router.get(
    "",
    response_model=SiteMeta,
    summary="站点元信息",
    description="返回游戏名、内容更新时间、条目数量与免责声明，供页脚和统计卡片使用。",
)
def get_meta(db: Session = Depends(get_db)) -> SiteMeta:
    return site_meta(db)
