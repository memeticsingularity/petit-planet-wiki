"""API 响应模型。

这里刻意不复用 ORM 模型，避免把数据库字段直接暴露成公共契约。
"""

from __future__ import annotations

from typing import Any, Literal

from pydantic import BaseModel, Field


class Fact(BaseModel):
    """一条键值型设定，例如「成熟周期 / 2 天」。"""

    label: str
    value: str


class CategoryRef(BaseModel):
    slug: str
    name: str
    icon: str
    accent: str


class SectionRef(BaseModel):
    slug: str
    name: str


class GroupRef(BaseModel):
    slug: str
    name: str


class GroupSummary(BaseModel):
    slug: str
    name: str
    total_count: int = Field(description="当前图鉴总条目数；目前为 BWIKI 收录数，可能包含游戏内尚未解锁的条目")
    entry_count: int = Field(description="本站已收录条目数")
    meta: dict[str, Any] = Field(default_factory=dict, description="分组附加信息，如活动区域")


class SectionSummary(BaseModel):
    slug: str
    name: str
    description: str = ""
    total_count: int
    entry_count: int
    groups: list[GroupSummary] = Field(default_factory=list)


class CategorySummary(BaseModel):
    slug: str
    name: str
    tagline: str = ""
    description: str = ""
    icon: str
    accent: str
    cover_image: str | None = None
    total_count: int
    entry_count: int
    status: Literal["published", "planned"]
    sections: list[SectionSummary] = Field(default_factory=list)


class EntrySummary(BaseModel):
    slug: str
    name: str
    number: str | None = None
    rarity: int = Field(ge=1, le=3, description="1–3 星，来自游戏内图鉴标记")
    kind_label: str | None = Field(default=None, description="例如菜肴难度「简单」")
    image: str | None = None
    summary: str = ""
    facts: list[Fact] = Field(default_factory=list, description="列表页也要展示的键值设定")
    facets: dict[str, str] = Field(default_factory=dict, description="结构化筛选字段，如地区 / 出没地")
    tags: list[str] = Field(default_factory=list)
    is_new: bool = False
    is_stub: bool = Field(default=False, description="资料尚不完整，前端会显示「待补」")
    category: CategoryRef
    section: SectionRef
    group: GroupRef | None = None


class EntryDetail(EntrySummary):
    description: str = ""
    extra: dict[str, Any] = Field(default_factory=dict, description="菜肴配方、升阶与首次探索等扩展资料")
    source: dict[str, Any] = Field(default_factory=dict)
    related: list[EntrySummary] = Field(default_factory=list)


class EntryList(BaseModel):
    items: list[EntrySummary]
    total: int
    limit: int
    offset: int


class SearchResponse(BaseModel):
    query: str
    total: int
    items: list[EntrySummary]


class SiteMeta(BaseModel):
    game: str
    site: str
    api_version: str
    content_updated_at: str
    entry_count: int
    category_count: int
    published_category_count: int
    disclaimer: str


class CollectionOverview(BaseModel):
    categories: list[CategorySummary]
    meta: SiteMeta


class CategoryDetail(BaseModel):
    category: CategorySummary
    sections: list[SectionSummary]
    entries: list[EntrySummary]


class HealthResponse(BaseModel):
    status: Literal["ok"]
    version: str
    database: str
    entry_count: int


class CollectionsStateResponse(BaseModel):
    """本地勾勾册全量快照。"""

    lists: dict[str, list[str]] = Field(default_factory=dict)
    updated_at: str | None = None
    storage_file: str = Field(description="项目内持久化文件相对路径")


class CollectionListResponse(BaseModel):
    list_name: str
    slugs: list[str] = Field(default_factory=list)
    updated_at: str | None = None


class CollectionListPut(BaseModel):
    slugs: list[str] = Field(default_factory=list, max_length=5000)


class CollectionListPatch(BaseModel):
    add: list[str] = Field(default_factory=list, max_length=500)
    remove: list[str] = Field(default_factory=list, max_length=500)
