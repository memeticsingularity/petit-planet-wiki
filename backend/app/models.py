"""图鉴领域模型。

层级：Category（分类）→ Section（章节）→ Group（分组）→ Entry（条目）。
条目允许不挂在分组下，所以 `group_id` 可为空。
"""

from __future__ import annotations

from datetime import datetime, timezone
from typing import Any

from sqlalchemy import JSON, Boolean, DateTime, ForeignKey, Integer, String, Text, UniqueConstraint
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.database import Base


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(DateTime(timezone=True), default=utcnow)
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), default=utcnow, onupdate=utcnow
    )


class Category(TimestampMixin, Base):
    __tablename__ = "categories"

    id: Mapped[int] = mapped_column(primary_key=True)
    slug: Mapped[str] = mapped_column(String(64), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(64))
    tagline: Mapped[str] = mapped_column(String(160), default="")
    description: Mapped[str] = mapped_column(Text, default="")
    icon: Mapped[str] = mapped_column(String(32), default="star")
    accent: Mapped[str] = mapped_column(String(32), default="fern")
    cover_image: Mapped[str | None] = mapped_column(String(255), nullable=True)
    total_count: Mapped[int] = mapped_column(Integer, default=0)
    status: Mapped[str] = mapped_column(String(16), default="published")
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    sections: Mapped[list[Section]] = relationship(
        back_populates="category",
        cascade="all, delete-orphan",
        order_by="Section.sort_order",
    )


class Section(TimestampMixin, Base):
    __tablename__ = "sections"
    __table_args__ = (UniqueConstraint("category_id", "slug", name="uq_section_category_slug"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    category_id: Mapped[int] = mapped_column(ForeignKey("categories.id", ondelete="CASCADE"))
    slug: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(64))
    description: Mapped[str] = mapped_column(Text, default="")
    total_count: Mapped[int] = mapped_column(Integer, default=0)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    category: Mapped[Category] = relationship(back_populates="sections")
    groups: Mapped[list[Group]] = relationship(
        back_populates="section",
        cascade="all, delete-orphan",
        order_by="Group.sort_order",
    )
    entries: Mapped[list[Entry]] = relationship(
        back_populates="section",
        cascade="all, delete-orphan",
        order_by="Entry.sort_order",
    )


class Group(TimestampMixin, Base):
    __tablename__ = "groups"
    __table_args__ = (UniqueConstraint("section_id", "slug", name="uq_group_section_slug"),)

    id: Mapped[int] = mapped_column(primary_key=True)
    section_id: Mapped[int] = mapped_column(ForeignKey("sections.id", ondelete="CASCADE"))
    slug: Mapped[str] = mapped_column(String(64), index=True)
    name: Mapped[str] = mapped_column(String(64))
    total_count: Mapped[int] = mapped_column(Integer, default=0)
    # 例如：{"活跃季节": "全年", "区域": "淡水区域"}
    meta: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    section: Mapped[Section] = relationship(back_populates="groups")
    entries: Mapped[list[Entry]] = relationship(back_populates="group")


class Entry(TimestampMixin, Base):
    __tablename__ = "entries"

    id: Mapped[int] = mapped_column(primary_key=True)
    section_id: Mapped[int] = mapped_column(ForeignKey("sections.id", ondelete="CASCADE"))
    group_id: Mapped[int | None] = mapped_column(
        ForeignKey("groups.id", ondelete="SET NULL"), nullable=True
    )
    slug: Mapped[str] = mapped_column(String(96), unique=True, index=True)
    name: Mapped[str] = mapped_column(String(96), index=True)
    number: Mapped[str | None] = mapped_column(String(16), nullable=True)
    rarity: Mapped[int] = mapped_column(Integer, default=1)
    kind_label: Mapped[str | None] = mapped_column(String(32), nullable=True)
    image: Mapped[str | None] = mapped_column(String(255), nullable=True)
    summary: Mapped[str] = mapped_column(Text, default="")
    description: Mapped[str] = mapped_column(Text, default="")
    facts: Mapped[list[dict[str, Any]]] = mapped_column(JSON, default=list)
    # 结构化筛选字段，例如生物：{"地区": "全地区", "出没地": "草地", ...}
    facets: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    tags: Mapped[list[str]] = mapped_column(JSON, default=list)
    source: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    # 详情页扩展结构（如菜肴的配方食材、升阶目标、首次探索文本、BWIKI 品质）
    extra: Mapped[dict[str, Any]] = mapped_column(JSON, default=dict)
    is_new: Mapped[bool] = mapped_column(Boolean, default=False)
    is_stub: Mapped[bool] = mapped_column(Boolean, default=False)
    sort_order: Mapped[int] = mapped_column(Integer, default=0)

    section: Mapped[Section] = relationship(back_populates="entries")
    group: Mapped[Group | None] = relationship(back_populates="entries")
