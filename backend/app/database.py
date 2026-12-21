"""数据库连接与会话管理。"""

from __future__ import annotations

from collections.abc import Generator
from pathlib import Path

from sqlalchemy import create_engine, event, inspect, make_url, text
from sqlalchemy.engine import Engine
from sqlalchemy.orm import DeclarativeBase, Session, sessionmaker

from app.config import get_settings

settings = get_settings()

if settings.is_sqlite:
    # 首次启动时 backend/var 可能还不存在；SQLite 不会自动创建父目录。
    database_path = make_url(settings.database_url).database
    if database_path and database_path != ":memory:":
        Path(database_path).expanduser().parent.mkdir(parents=True, exist_ok=True)

    engine = create_engine(
        settings.database_url,
        connect_args={"check_same_thread": False},
        pool_pre_ping=True,
    )
else:
    engine = create_engine(settings.database_url, pool_pre_ping=True)

SessionLocal = sessionmaker(bind=engine, autoflush=False, autocommit=False, expire_on_commit=False)


class Base(DeclarativeBase):
    """所有 ORM 模型的基类。"""


@event.listens_for(Engine, "connect")
def _enable_sqlite_foreign_keys(dbapi_connection, _connection_record) -> None:  # type: ignore[no-untyped-def]
    """SQLite 默认不启用外键，手动打开以让级联删除符合预期。"""

    if settings.is_sqlite:
        cursor = dbapi_connection.cursor()
        cursor.execute("PRAGMA foreign_keys=ON")
        cursor.close()


def get_db() -> Generator[Session, None, None]:
    """FastAPI 依赖：每个请求一个会话，请求结束自动关闭。"""

    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def ensure_columns() -> list[str]:
    """为旧库补上新增的 JSON 列（SQLite 的轻量迁移）。

    `create_all` 只建新表，不会给已存在的表加列；这里只处理本项目确实需要的
    追加列，避免为了一个字段引入整套迁移框架。
    """

    added: list[str] = []
    inspector = inspect(engine)
    if not inspector.has_table("entries"):
        return added

    columns = {column["name"] for column in inspector.get_columns("entries")}
    if "facets" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE entries ADD COLUMN facets JSON"))
        added.append("entries.facets")
    if "extra" not in columns:
        with engine.begin() as connection:
            connection.execute(text("ALTER TABLE entries ADD COLUMN extra JSON"))
        added.append("entries.extra")
    return added
