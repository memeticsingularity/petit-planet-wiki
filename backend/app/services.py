"""读取图鉴的查询服务。

将 ORM → 响应模型的转换集中在这里，路由层只负责参数与错误处理。
"""

from __future__ import annotations

from sqlalchemy import Select, func, or_, select
from sqlalchemy.orm import Session, joinedload

from app.config import get_settings
from app.models import Category, Entry, Group, Section
from app.schemas import (
    CategoryDetail,
    CategoryRef,
    CategorySummary,
    CollectionOverview,
    EntryDetail,
    EntryList,
    EntrySummary,
    GroupRef,
    GroupSummary,
    SearchResponse,
    SectionRef,
    SectionSummary,
    SiteMeta,
)

settings = get_settings()


def _category_counts(db: Session) -> dict[int, int]:
    rows = db.execute(
        select(Section.category_id, func.count(Entry.id))
        .join(Entry, Entry.section_id == Section.id)
        .group_by(Section.category_id)
    ).all()
    return {category_id: count for category_id, count in rows}


def _section_counts(db: Session) -> dict[int, int]:
    rows = db.execute(
        select(Section.id, func.count(Entry.id))
        .join(Entry, Entry.section_id == Section.id)
        .group_by(Section.id)
    ).all()
    return {section_id: count for section_id, count in rows}


def _group_counts(db: Session) -> dict[int, int]:
    rows = db.execute(
        select(Entry.group_id, func.count(Entry.id))
        .where(Entry.group_id.is_not(None))
        .group_by(Entry.group_id)
    ).all()
    return {group_id: count for group_id, count in rows}


def _category_ref(category: Category) -> CategoryRef:
    return CategoryRef(
        slug=category.slug,
        name=category.name,
        icon=category.icon,
        accent=category.accent,
    )


def _facts(entry: Entry) -> list[dict[str, str]]:
    return [
        {"label": str(fact.get("label", "")), "value": str(fact.get("value", ""))}
        for fact in (entry.facts or [])
    ]


def _entry_summary(entry: Entry) -> EntrySummary:
    section = entry.section
    category = section.category
    return EntrySummary(
        slug=entry.slug,
        name=entry.name,
        number=entry.number,
        rarity=max(1, min(3, entry.rarity)),
        kind_label=entry.kind_label,
        image=entry.image,
        summary=entry.summary,
        facts=_facts(entry),
        facets={str(key): str(value) for key, value in (entry.facets or {}).items()},
        tags=entry.tags or [],
        is_new=entry.is_new,
        is_stub=entry.is_stub,
        category=_category_ref(category),
        section=SectionRef(slug=section.slug, name=section.name),
        group=GroupRef(slug=entry.group.slug, name=entry.group.name) if entry.group else None,
    )


def _entry_query() -> Select[tuple[Entry]]:
    return select(Entry).options(
        joinedload(Entry.group),
        joinedload(Entry.section).joinedload(Section.category),
    )


def list_categories(db: Session) -> list[CategorySummary]:
    categories = db.scalars(select(Category).order_by(Category.sort_order, Category.id)).all()
    counts = _category_counts(db)
    section_counts = _section_counts(db)
    group_counts = _group_counts(db)

    result: list[CategorySummary] = []
    for category in categories:
        sections: list[SectionSummary] = []
        for section in category.sections:
            groups = [
                GroupSummary(
                    slug=group.slug,
                    name=group.name,
                    total_count=group.total_count,
                    entry_count=group_counts.get(group.id, 0),
                    meta=group.meta or {},
                )
                for group in section.groups
            ]
            sections.append(
                SectionSummary(
                    slug=section.slug,
                    name=section.name,
                    description=section.description,
                    total_count=section.total_count,
                    entry_count=section_counts.get(section.id, 0),
                    groups=groups,
                )
            )
        result.append(
            CategorySummary(
                slug=category.slug,
                name=category.name,
                tagline=category.tagline,
                description=category.description,
                icon=category.icon,
                accent=category.accent,
                cover_image=category.cover_image,
                total_count=category.total_count,
                entry_count=counts.get(category.id, 0),
                status="published" if category.status == "published" else "planned",
                sections=sections,
            )
        )
    return result


def site_meta(db: Session) -> SiteMeta:
    entry_count = db.scalar(select(func.count(Entry.id))) or 0
    category_count = db.scalar(select(func.count(Category.id))) or 0
    published_count = (
        db.scalar(select(func.count(Category.id)).where(Category.status == "published")) or 0
    )
    return SiteMeta(
        game="星布谷地",
        site="万象手账",
        api_version=settings.app_version,
        content_updated_at=settings.content_updated_at,
        entry_count=entry_count,
        category_count=category_count,
        published_category_count=published_count,
        disclaimer="非官方玩家资料站，游戏素材版权归原权利方所有。",
    )


def collection_overview(db: Session) -> CollectionOverview:
    return CollectionOverview(categories=list_categories(db), meta=site_meta(db))


def category_detail(db: Session, slug: str) -> CategoryDetail | None:
    category = db.scalar(select(Category).where(Category.slug == slug))
    if category is None:
        return None

    summary = next((c for c in list_categories(db) if c.slug == slug), None)
    if summary is None:  # pragma: no cover - 防御性分支
        return None

    entries = db.scalars(
        _entry_query()
        .join(Section, Entry.section_id == Section.id)
        .where(Section.category_id == category.id)
        .order_by(Section.sort_order, Entry.sort_order, Entry.id)
    ).all()

    return CategoryDetail(
        category=summary,
        sections=summary.sections,
        entries=[_entry_summary(entry) for entry in entries],
    )


def list_entries(
    db: Session,
    *,
    category: str | None = None,
    section: str | None = None,
    group: str | None = None,
    q: str | None = None,
    rarity: int | None = None,
    limit: int = 50,
    offset: int = 0,
) -> EntryList:
    query = _entry_query()
    if category:
        query = query.join(Section, Entry.section_id == Section.id).join(
            Category, Section.category_id == Category.id
        ).where(Category.slug == category)
    elif section or group:
        query = query.join(Section, Entry.section_id == Section.id)
    if section:
        query = query.where(Section.slug == section)
    if group:
        query = query.join(Group, Entry.group_id == Group.id).where(Group.slug == group)
    if rarity is not None:
        query = query.where(Entry.rarity == rarity)
    if q:
        needle = f"%{q.strip()}%"
        query = query.where(
            or_(
                Entry.name.ilike(needle),
                Entry.summary.ilike(needle),
                Entry.description.ilike(needle),
            )
        )

    count_query = select(func.count()).select_from(query.order_by(None).subquery())
    total = db.scalar(count_query) or 0
    entries = db.scalars(
        query.order_by(Entry.sort_order, Entry.id).limit(limit).offset(offset)
    ).unique().all()
    return EntryList(
        items=[_entry_summary(entry) for entry in entries],
        total=total,
        limit=limit,
        offset=offset,
    )


def entry_detail(db: Session, category_slug: str, entry_slug: str) -> EntryDetail | None:
    entry = db.scalar(
        _entry_query()
        .join(Section, Entry.section_id == Section.id)
        .join(Category, Section.category_id == Category.id)
        .where(Category.slug == category_slug, Entry.slug == entry_slug)
    )
    if entry is None:
        return None

    related_query = _entry_query().where(Entry.section_id == entry.section_id, Entry.id != entry.id)
    if entry.group_id:
        # 同组优先；同章节但没有分组的条目排后面。
        related_query = related_query.order_by(
            (Entry.group_id != entry.group_id).asc(), Entry.sort_order, Entry.id
        )
    else:
        related_query = related_query.order_by(Entry.sort_order, Entry.id)
    related = db.scalars(related_query.limit(4)).unique().all()

    return EntryDetail(
        **_entry_summary(entry).model_dump(),
        description=entry.description,
        extra=entry.extra or {},
        source=entry.source or {},
        related=[_entry_summary(item) for item in related],
    )


def search_entries(db: Session, q: str, limit: int = 20) -> SearchResponse:
    needle = f"%{q.strip()}%"
    base = _entry_query().where(
        or_(
            Entry.name.ilike(needle),
            Entry.summary.ilike(needle),
            Entry.description.ilike(needle),
        )
    )
    total = db.scalar(
        select(func.count()).select_from(base.order_by(None).subquery())
    ) or 0
    entries = db.scalars(
        base.order_by(Entry.sort_order, Entry.id).limit(limit)
    ).unique().all()
    return SearchResponse(
        query=q,
        total=total,
        items=[_entry_summary(entry) for entry in entries],
    )


def entry_count(db: Session) -> int:
    return db.scalar(select(func.count(Entry.id))) or 0
