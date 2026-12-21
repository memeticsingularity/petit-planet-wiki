"""聚合 `/api/v1` 下的全部路由。"""

from fastapi import APIRouter

from app.api import collections, entries, health, meta, search, state

api_router = APIRouter()
api_router.include_router(health.router)
api_router.include_router(collections.router)
api_router.include_router(entries.router)
api_router.include_router(search.router)
api_router.include_router(meta.router)
api_router.include_router(state.router)
