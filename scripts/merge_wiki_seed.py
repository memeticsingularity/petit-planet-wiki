"""Merge parsed biligame entries into backend/app/data/seed.json."""

from __future__ import annotations

import json
import re
import sys
from collections import OrderedDict
from pathlib import Path

from pypinyin import lazy_pinyin

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "backend/app/data/seed.json"
STAGING = ROOT / "artifacts/import_entries.json"
IMAGE_PLAN = ROOT / "artifacts/image_plan.json"
IMAGE_DIR = ROOT / "backend/app/static/images/entries"
BASE_URL = "https://wiki.biligame.com/xbgd/"

CREATURE_SECTIONS = [
    ("aquatic", "水生生物"),
    ("terrestrial", "陆地生物"),
    ("coastal", "海岸生物"),
]
PLANT_SECTIONS = [
    ("crops", "作物"),
    ("flowers", "花"),
    ("environment", "环境植物"),
    ("materials", "采摘材料"),
]
DISH_SECTIONS = [
    ("stir-fry", "炒菜"),
    ("staple", "主食"),
    ("stew", "炖菜"),
    ("soup", "汤羹"),
    ("grill", "烧烤"),
    ("fried", "炸物"),
    ("dessert", "甜点"),
    ("drinks", "饮品"),
    ("mystery", "神秘菜肴"),
]
DISH_SECTION_BY_NAME = {name: slug for slug, name in DISH_SECTIONS}
DISH_SECTION_ORDER = {slug: index for index, (slug, _) in enumerate(DISH_SECTIONS)}


def slugify(value: str) -> str:
    base = "-".join(lazy_pinyin(value)).lower()
    base = re.sub(r"[^a-z0-9-]+", "-", base)
    return re.sub(r"-{2,}", "-", base).strip("-") or "entry"


def page_url(name: str) -> str:
    from urllib.parse import quote

    return BASE_URL + quote(name.replace(" ", "_"))


def load_seed() -> dict:
    return json.loads(SEED.read_text(encoding="utf-8"))


def main() -> None:
    seed = load_seed()
    staged = json.loads(STAGING.read_text(encoding="utf-8"))
    categories = {category["slug"]: category for category in seed["categories"]}

    existing: dict[tuple[str, str], dict] = {}
    for category in seed["categories"]:
        for section in category.get("sections", []):
            for entry in section.get("entries", []):
                existing[(category["slug"], entry["name"])] = entry

    used_slugs: set[str] = set()
    for entry in existing.values():
        used_slugs.add(entry["slug"])

    plan: dict[str, str] = {}
    failure_file = ROOT / "artifacts/image_failures.txt"
    failed_slugs = set()
    if failure_file.exists():
        for line in failure_file.read_text(encoding="utf-8").splitlines():
            if line.strip():
                failed_slugs.add(line.split("\t", 1)[0])
    new_categories = []

    category_sources = {
        "creatures": [
            ("aquatic", staged["鱼类"]),
            ("terrestrial", staged["陆地生物"]),
            ("coastal", staged["海岸生物"]),
        ],
        "plants": [
            ("crops", [e for e in staged["植物"] if e["section_slug"] == "crops"]),
            ("flowers", [e for e in staged["植物"] if e["section_slug"] == "flowers"]),
            ("environment", [e for e in staged["植物"] if e["section_slug"] == "environment"]),
            ("materials", [e for e in staged["植物"] if e["section_slug"] == "materials"]),
        ],
    }
    # 菜肴按「菜品分类」拆章节。
    dish_groups: dict[str, list[dict]] = OrderedDict()
    for entry in staged["菜肴"]:
        section_name = entry["facts"][0]["value"]
        dish_groups.setdefault(section_name, []).append(entry)

    for category_slug in ["plants", "creatures", "dishes"]:
        source_category = categories[category_slug]
        old_sections = {section["slug"]: section for section in source_category.get("sections", [])}
        sections_out = []

        if category_slug == "creatures":
            section_defs = CREATURE_SECTIONS
            source_by_section = dict(category_sources["creatures"])
        elif category_slug == "plants":
            section_defs = PLANT_SECTIONS
            source_by_section = dict(category_sources["plants"])
        else:
            section_defs = [
                (DISH_SECTION_BY_NAME.get(name, "other"), name)
                for name in sorted(
                    dish_groups,
                    key=lambda name: (
                        DISH_SECTION_ORDER.get(DISH_SECTION_BY_NAME.get(name, "other"), 99),
                        name,
                    ),
                )
            ]
            source_by_section = {DISH_SECTION_BY_NAME.get(name, "other"): values for name, values in dish_groups.items()}

        for section_slug, section_name in section_defs:
            source_entries = source_by_section.get(section_slug, [])
            if not source_entries:
                continue

            old_section = old_sections.get(section_slug, {})
            section_entries = []
            group_buckets: OrderedDict[str, list[dict]] = OrderedDict()

            for index, item in enumerate(source_entries):
                name = item["name"]
                old = existing.get((category_slug, name))
                slug = old["slug"] if old else slugify(name)
                if not old and slug in used_slugs:
                    base = slug
                    suffix = 2
                    while f"{base}-{suffix}" in used_slugs:
                        suffix += 1
                    slug = f"{base}-{suffix}"
                used_slugs.add(slug)

                group_name = item.get("group_name") or "其他记录"
                if group_name == "未分组":
                    group_name = "其他记录"
                group_buckets.setdefault(group_name, []).append(item)

                facts = list(item.get("facts", []))
                if old:
                    old_labels = {fact["label"] for fact in facts}
                    # 旧截图的“活跃季节 / 体长”与 BWIKI 的“季节 / 记录尺寸”同义，
                    # 不再重复追加，避免详情页出现两套口径。
                    aliases = {"活跃季节": "季节", "体长": "记录尺寸"}
                    for fact in old.get("facts", []):
                        label = fact["label"]
                        if label in old_labels:
                            continue
                        if label in aliases and aliases[label] in old_labels:
                            continue
                        facts.append(fact)

                image_path = old.get("image") if old else f"/static/images/entries/{slug}.png"
                if old and old.get("image"):
                    # 已有截图素材优先保留，分辨率与去背质量更好。
                    image_path = old["image"]
                if image_path and not (IMAGE_DIR / f"{slug}.png").exists():
                    if slug in failed_slugs:
                        # 已确认下载失败（例如 WIKI 缺图），前端退回分类图标。
                        image_path = None
                    else:
                        # 首次导入：记录图片计划，下载完成后重跑本脚本。
                        image_path = f"/static/images/entries/{slug}.png"
                        plan[slug] = item.get("image_file", f"{name}.png")

                source = {
                    "type": "biligame_wiki",
                    "label": "biligame 星布谷地 WIKI",
                    "url": page_url(name),
                    "captured_at": "2026-12-09",
                    "note": "条目数据来自 BWIKI 图鉴页；部分星级与游戏内截图存在口径差异，条件以 facets / facts 为准。",
                }
                if old and old.get("source", {}).get("type") == "game_screenshot":
                    source["note"] = "数据由 BWIKI 图鉴页补全，原始条目来自游戏内截图。"

                section_entries.append(
                    {
                        "slug": slug,
                        "name": name,
                        "number": item.get("number"),
                        "rarity": old.get("rarity", 1) if old else 1,
                        "kind_label": item.get("kind_label"),
                        "group": group_name,
                        "image": image_path,
                        "summary": item.get("summary", ""),
                        "description": item.get("description", ""),
                        "facts": facts,
                        "facets": item.get("facets", {}),
                        "tags": item.get("tags", []),
                        "source": source,
                        "is_new": old.get("is_new", False) if old else False,
                        "is_stub": item.get("is_stub", False),
                        "sort_order": index + 1,
                    }
                )

            # 分组落成固定结构，slug 在章节内唯一。
            groups_out = []
            group_slugs: set[str] = set()
            for group_index, (group_name, members) in enumerate(
                sorted(
                    group_buckets.items(),
                    key=lambda pair: (pair[0] == "其他记录", -len(pair[1]), pair[0]),
                )
            ):
                group_slug = "other" if group_name == "其他记录" else slugify(group_name)
                if group_slug in group_slugs:
                    group_slug = f"{group_slug}-{group_index + 1}"
                group_slugs.add(group_slug)
                groups_out.append(
                    {
                        "slug": group_slug,
                        "name": group_name,
                        "total_count": len(members),
                        "meta": {},
                        "sort_order": group_index + 1,
                    }
                )
                for entry in section_entries:
                    if entry["group"] == group_name:
                        entry["group"] = group_slug

            section_out = {
                "slug": section_slug,
                "name": old_section.get("name", section_name),
                "description": old_section.get("description", f"{section_name}图鉴。"),
                "total_count": len(section_entries),
                "sort_order": len(sections_out) + 1,
                "groups": groups_out,
                "entries": section_entries,
            }
            sections_out.append(section_out)

        category_out = {
            "slug": source_category["slug"],
            "name": source_category["name"],
            "tagline": source_category["tagline"],
            "description": source_category["description"],
            "icon": source_category["icon"],
            "accent": source_category["accent"],
            "cover_image": source_category["cover_image"],
            "total_count": sum(section["total_count"] for section in sections_out),
            "status": "published",
            "sort_order": source_category["sort_order"],
            "sections": sections_out,
        }
        categories[category_slug] = category_out
        new_categories.append(category_out)

    # 保留家具 / 服饰 / 杂物等筹备中分类。
    ordered = []
    for slug in ["plants", "creatures", "dishes", "furniture", "clothing", "misc"]:
        ordered.append(categories[slug])

    seed["meta"]["content_version"] = "0.3.0"
    seed["meta"]["note"] = (
        "图鉴数据于 2026-12-09 从 biligame 星布谷地 WIKI 导入，并保留最初游戏内截图校对过的条目；"
        "条件字段统一落在 facets。"
    )
    seed["categories"] = ordered
    SEED.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    IMAGE_PLAN.write_text(json.dumps(plan, ensure_ascii=False, indent=2), encoding="utf-8")

    total = sum(len(section["entries"]) for category in ordered for section in category.get("sections", []))
    print("entries", total)
    print("images to download", len(plan))
    for category in ordered[:3]:
        print(category["slug"], category["total_count"], [(s["name"], s["total_count"]) for s in category["sections"]])


if __name__ == "__main__":
    main()
