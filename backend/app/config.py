"""应用配置。

所有配置都带 `PPW_` 前缀，可通过环境变量或 `backend/.env` 覆盖。
默认值面向本地开发：SQLite + 启动时自动导入种子数据。
"""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

from pydantic_settings import BaseSettings, SettingsConfigDict

BASE_DIR = Path(__file__).resolve().parents[1]


class Settings(BaseSettings):
    """运行时设置。"""

    app_name: str = "星布谷地 · 万象手账 API"
    app_version: str = "0.1.0"
    environment: str = "development"
    debug: bool = True

    # SQLite 数据库默认放在 backend/var/wiki.db，运行时目录不提交。
    database_url: str = f"sqlite:///{(BASE_DIR / 'var' / 'wiki.db').as_posix()}"

    cors_origins: str = "http://127.0.0.1:5173,http://localhost:5173"
    seed_on_start: bool = True

    static_dir: Path = BASE_DIR / "app" / "static"
    seed_file: Path = BASE_DIR / "app" / "data" / "seed.json"
    # 本地记忆目录：存放勾勾册等需要跨会话保留的个人状态（独立于图鉴库）
    memory_dir: Path = BASE_DIR / "var" / "memory"
    content_updated_at: str = "2026-12-11"

    model_config = SettingsConfigDict(
        env_prefix="PPW_",
        env_file=BASE_DIR / ".env",
        env_file_encoding="utf-8",
        extra="ignore",
    )

    @property
    def cors_origin_list(self) -> list[str]:
        """把逗号分隔的来源转换成列表。"""

        return [origin.strip() for origin in self.cors_origins.split(",") if origin.strip()]

    @property
    def is_sqlite(self) -> bool:
        return self.database_url.startswith("sqlite")


@lru_cache
def get_settings() -> Settings:
    """配置只读取一次，避免每次请求重复解析 .env。"""

    return Settings()
