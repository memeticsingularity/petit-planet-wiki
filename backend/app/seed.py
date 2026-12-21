"""把 `app/data/seed.json` 导入 SQLite。

- 启动时仅在空库导入；
- `python -m app.seed` 执行幂等 upsert；
- `python -m app.seed --reset` 清空后重建，适合内容结构调整。

注意：默认 upsert 不会删除 seed.json 中已移除的旧条目，避免误删人工补充数据。
需要完全同步时请使用 `--reset`。
"""

from __future__ import annotations

import argparse
import json
from pathlib import Path
from typing import Any

from sqlalchemy import delete, func, select
from sqlalchemy.orm import Session

from app.config import get_settings
from app.database import Base, SessionLocal, engine, ensure_columns
from app.models import Category, Entry, Group, Section

settings = get_settings()


def load_seed(path: Path | None = None) -> dict[str, Any]:
    seed_path = path or settings.seed_file
    with seed_path.open("r", encoding="utf-8") as file:
        return json.load(file)


def _update_fields(instance: Any, data: dict[str, Any], fields: tuple[str, ...]) -> None:
    for field in fields:
        if field in data:
            setattr(instance, field, data[field])


def _upsert_category(db: Session, data: dict[str, Any]) -> Category:
    category = db.scalar(select(Category).where(Category.slug == data["slug"]))
    if category is None:
        category = Category(slug=data["slug"], name=data["name"])
        db.add(category)
    _update_fields(
        category,
        data,
        (
            "name",
            "tagline",
            "description",
            "icon",
            "accent",
            "cover_image",
            "total_count",
            "status",
            "sort_order",
        ),
    )
    db.flush()
    return category


def _upsert_section(db: Session, category: Category, data: dict[str, Any]) -> Section:
    section = db.scalar(
        select(Section).where(Section.category_id == category.id, Section.slug == data["slug"])
    )
    if section is None:
        section = Section(category_id=category.id, slug=data["slug"], name=data["name"])
        db.add(section)
    _update_fields(
        section,
        data,
        ("name", "description", "total_count", "sort_order"),
    )
    db.flush()
    return section


def _upsert_group(db: Session, section: Section, data: dict[str, Any]) -> Group:
    group = db.scalar(
        select(Group).where(Group.section_id == section.id, Group.slug == data["slug"])
    )
    if group is None:
        group = Group(section_id=section.id, slug=data["slug"], name=data["name"])
        db.add(group)
    _update_fields(group, data, ("name", "total_count", "meta", "sort_order"))
    db.flush()
    return group


def _upsert_entry(
    db: Session,
    section: Section,
    groups: dict[str, Group],
    data: dict[str, Any],
) -> Entry:
    entry = db.scalar(select(Entry).where(Entry.slug == data["slug"]))
    if entry is None:
        entry = Entry(slug=data["slug"], name=data["name"])
        db.add(entry)

    group_slug = data.get("group")
    group = groups.get(group_slug) if group_slug else None
    if group_slug and group is None:
        raise ValueError(f"条目 {data['slug']} 引用了不存在的分组：{group_slug}")

    _update_fields(
        entry,
        data,
        (
            "name",
            "number",
            "rarity",
            "kind_label",
            "image",
            "summary",
            "description",
            "facts",
            "facets",
            "tags",
            "source",
            "extra",
            "is_new",
            "is_stub",
            "sort_order",
        ),
    )
    entry.section_id = section.id
    entry.group_id = group.id if group else None
    db.flush()
    return entry


def seed_database(db: Session, data: dict[str, Any] | None = None) -> dict[str, int]:
    """按 slug upsert 全部内容，返回导入统计。"""

    payload = data or load_seed()
    counts = {"categories": 0, "sections": 0, "groups": 0, "entries": 0}

    for category_data in payload.get("categories", []):
        category = _upsert_category(db, category_data)
        counts["categories"] += 1

        for section_data in category_data.get("sections", []):
            section = _upsert_section(db, category, section_data)
            counts["sections"] += 1

            groups: dict[str, Group] = {}
            for group_data in section_data.get("groups", []):
                group = _upsert_group(db, section, group_data)
                groups[group.slug] = group
                counts["groups"] += 1

            for entry_data in section_data.get("entries", []):
                _upsert_entry(db, section, groups, entry_data)
                counts["entries"] += 1

    db.commit()
    return counts


def seed_if_empty(db: Session) -> bool:
    """空库时自动导入，返回是否执行了导入。"""

    if db.scalar(select(func.count(Category.id))):
        return False
    seed_database(db)
    return True


def reset_and_seed(db: Session) -> dict[str, int]:
    """清空图鉴内容并重新导入；只在显式重置时调用。"""

    db.execute(delete(Entry))
    db.execute(delete(Group))
    db.execute(delete(Section))
    db.execute(delete(Category))
    db.commit()
    return seed_database(db)


def main() -> None:
    parser = argparse.ArgumentParser(description="导入星布谷地图鉴种子数据")
    parser.add_argument("--reset", action="store_true", help="清空现有图鉴内容后重新导入")
    parser.add_argument("--seed-file", type=Path, default=None, help="自定义 seed.json 路径")
    args = parser.parse_args()

    Base.metadata.create_all(bind=engine)
    ensure_columns()
    with SessionLocal() as db:
        if args.reset:
            counts = reset_and_seed(db)
        else:
            payload = load_seed(args.seed_file)
            counts = seed_database(db, payload)
    print(
        "导入完成："
        f"{counts['categories']} 个分类 / {counts['sections']} 个章节 / "
        f"{counts['groups']} 个分组 / {counts['entries']} 个条目"
    )


if __name__ == "__main__":
    main()
