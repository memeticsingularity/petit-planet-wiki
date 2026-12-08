"""健康检查路由。"""

from __future__ import annotations

from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import get_db
from app.schemas import HealthResponse
from app.services import entry_count

router = APIRouter(tags=["health"])


@router.get(
    "/health",
    response_model=HealthResponse,
    summary="服务健康检查",
    description="返回 API、数据库连接与当前条目数量，可用于部署探活。",
)
def health(db: Session = Depends(get_db)) -> HealthResponse:
    return HealthResponse(
        status="ok",
        version=get_settings().app_version,
        database="sqlite" if get_settings().is_sqlite else "external",
        entry_count=entry_count(db),
    )
