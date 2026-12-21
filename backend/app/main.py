"""FastAPI 应用入口。"""

from __future__ import annotations

from collections.abc import AsyncIterator
from contextlib import asynccontextmanager

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from sqlalchemy import func, select

from app.api import api_router
from app.config import get_settings
from app.database import Base, SessionLocal, engine, ensure_columns
from app.models import Category
from app.seed import seed_if_empty

settings = get_settings()


@asynccontextmanager
async def lifespan(_app: FastAPI) -> AsyncIterator[None]:
    """启动时建表、准备静态目录，并在空库时导入种子内容。"""

    settings.static_dir.mkdir(parents=True, exist_ok=True)
    settings.memory_dir.mkdir(parents=True, exist_ok=True)
    Base.metadata.create_all(bind=engine)
    ensure_columns()
    if settings.seed_on_start:
        with SessionLocal() as db:
            if seed_if_empty(db):
                count = db.scalar(select(func.count(Category.id))) or 0
                print(f"[seed] 已导入 {count} 个图鉴分类")
    yield


def create_app() -> FastAPI:
    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
    description=(
        "《星布谷地》万象收藏图鉴 API。\n\n"
        "图鉴层级：分类 → 章节 → 分组 → 条目，内容源为 `backend/app/data/seed.json`；"
        "勾勾册等个人状态通过 `/state/collections` 持久化到本地记忆目录。"
    ),
        openapi_url="/api/v1/openapi.json",
        docs_url="/docs",
        redoc_url="/redoc",
        lifespan=lifespan,
        contact={"name": "万象手账资料组"},
        license_info={"name": "Fan-made, non-commercial"},
    )

    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origin_list,
        allow_credentials=False,
        allow_methods=["GET", "PUT", "PATCH", "DELETE", "OPTIONS"],
        allow_headers=["*"],
    )

    app.mount("/static", StaticFiles(directory=settings.static_dir), name="static")
    app.include_router(api_router, prefix="/api/v1")

    @app.get("/", include_in_schema=False)
    def index() -> dict[str, str]:
        return {
            "name": settings.app_name,
            "docs": "/docs",
            "health": "/api/v1/health",
            "collections": "/api/v1/collections",
        }

    return app


app = create_app()
