"""Build wiki entries from cached biligame raw pages.

This is an offline helper used to refresh seed.json; raw page cache is not
committed. Run with the backend venv from the repository root.
"""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

from pypinyin import lazy_pinyin

sys.stdout.reconfigure(encoding="utf-8")
CACHE = Path("artifacts/bili")
BASE_URL = "https://wiki.biligame.com/xbgd/"


def clean(value: str) -> str:
    value = re.sub(r"\{\{颜色\|[^|}]+\|([^}]+)\}\}", r"\1", value)
    value = re.sub(r"\{\{[^{}]*\}\}", "", value)
    value = re.sub(r"\[\[[^]|]+\|([^]]+)\]\]", r"\1", value)
    value = re.sub(r"\[\[([^]]+)\]\]", r"\1", value)
    value = re.sub(r"<[^>]+>", "", value)
    value = value.replace("'''", "").replace("''", "")
    return " ".join(value.split()).strip()


def table_rows(text: str) -> list[list[str]]:
    rows: list[list[str]] = []
    for block in re.findall(r"\{\|.*?\n\|\}", text, re.S):
        for line in block.splitlines():
            if not line.startswith("|") or line.startswith(("|-", "|}")):
                continue
            cells = [clean(cell) for cell in line[1:].split("||")]
            if cells:
                rows.append(cells)
    return rows


def kv_rows(text: str) -> dict[str, str]:
    result: dict[str, str] = {}
    for row in table_rows(text):
        if len(row) >= 2 and row[0] not in {"项目", "序号", "形态"}:
            result[row[0]] = row[1]
    return result


def section(text: str, title: str) -> str:
    match = re.search(rf"==\s*{re.escape(title)}\s*==\s*(.*?)(?:\n==|\n<small>|$)", text, re.S)
    return clean(match.group(1)) if match else ""


def templates(text: str, name: str) -> list[dict[str, str]]:
    result: list[dict[str, str]] = []
    for match in re.finditer(rf"\{{\{{{name}\|(.*?)\}}\}}", text, re.S):
        parts = match.group(1).split("|")
        data: dict[str, str] = {"_positional": []}
        for part in parts:
            if "=" in part:
                key, value = part.split("=", 1)
                data[key.strip()] = clean(value)
            else:
                data["_positional"].append(clean(part))
        result.append(data)
    return result


def slugify(title: str, used: set[str]) -> str:
    base = "-".join(lazy_pinyin(title)).lower()
    base = re.sub(r"[^a-z0-9-]+", "-", base).strip("-") or "entry"
    slug = base
    index = 2
    while slug in used:
        slug = f"{base}-{index}"
        index += 1
    used.add(slug)
    return slug


def page_url(title: str) -> str:
    from urllib.parse import quote

    return BASE_URL + quote(title.replace(" ", "_"))


def creature_entry(title: str, text: str, section_slug: str) -> dict:
    fields = kv_rows(text)
    number = fields.get("图鉴编号", "")
    description = section(text, "图鉴描述")
    quality = fields.get("品质", "待补")
    group_name = fields.get("图鉴分类", "未分组")
    facts = [
        {"label": "图鉴编号", "value": number or "待补"},
        {"label": "品质", "value": quality},
        {"label": "类别", "value": fields.get("类别", "待补")},
        {"label": "图鉴分类", "value": group_name},
        {"label": "区域", "value": fields.get("区域", "待补")},
        {"label": "栖息地", "value": fields.get("栖息地", "待补")},
        {"label": "季节", "value": fields.get("季节", "待补")},
        {"label": "时段", "value": fields.get("时段", "待补")},
        {"label": "天气", "value": fields.get("天气", "待补")},
        {"label": "记录尺寸", "value": fields.get("记录尺寸", "待补")},
        {"label": "最高售价", "value": fields.get("最高售价", "待补")},
    ]
    facets = {
        "地区": fields.get("区域", "待补"),
        "出没地": fields.get("栖息地", "待补"),
        "活跃季节": fields.get("季节", "待补"),
        "出没时间": fields.get("时段", "待补"),
        "活跃天气": fields.get("天气", "待补"),
        "品质": quality,
    }
    return {
        "name": title,
        "number": number or None,
        "description": description,
        "summary": description[:120] if description else f"{fields.get('栖息地', '野外')}的{fields.get('类别', '生物')}。",
        "facts": facts,
        "facets": facets,
        "tags": list(dict.fromkeys([fields.get("类别", ""), group_name, quality, fields.get("栖息地", "")])),
        "group_name": group_name,
        "section_slug": section_slug,
        "rarity": 1,
        "is_stub": not bool(number and fields.get("栖息地")),
        "image_file": f"生物 {title}.png",
    }


def plant_entry(title: str, text: str, section_slug: str, source_category: str) -> dict:
    item_templates = templates(text, "物品")
    base_item = next((item for item in item_templates if title in item.get("_positional", [])), None)
    if base_item is None and item_templates:
        base_item = item_templates[0]
    base_item = base_item or {}

    fields = kv_rows(text)
    intro = ""
    intro_match = re.search(rf"<b>{re.escape(title)}</b>\s*·\s*([^\n]+)", text)
    if intro_match:
        intro = clean(intro_match.group(1))
    description = base_item.get("描述", "")
    if not description and intro:
        description = intro.split("。", 1)[1] if "。" in intro else intro

    category = source_category

    tags = [tag.strip() for tag in base_item.get("tags", fields.get("标签", "")).split(",") if tag.strip()]
    variants = fields.get("全部变体", "")
    facts = [
        {"label": "类别", "value": category},
        {"label": "成熟周期", "value": fields.get("成熟周期", "待补")},
        {"label": "获取方式", "value": fields.get("获取方式", base_item.get("获取方式", "待补"))},
        {"label": "变体数量", "value": fields.get("变体数量", "待补")},
        {"label": "全部变体", "value": variants or "待补"},
        {"label": "用途", "value": fields.get("用途", base_item.get("用途", "待补"))},
    ]
    if fields.get("负荷"):
        facts.append({"label": "负荷", "value": fields["负荷"]})
    facets = {
        "类别": category,
        "获取方式": fields.get("获取方式", base_item.get("获取方式", "待补")),
        "成熟周期": fields.get("成熟周期", "待补"),
    }
    return {
        "name": title,
        "number": None,
        "description": description,
        "summary": description[:120] if description else f"{category}图鉴条目。",
        "facts": facts,
        "facets": facets,
        "tags": list(dict.fromkeys(tags + [category])),
        "group_name": {"crops": "作物图鉴", "flowers": "花卉图鉴", "environment": "环境植物", "materials": "采摘材料"}[section_slug],
        "section_slug": section_slug,
        "rarity": 1,
        "is_stub": not bool(description) or (not base_item and not fields.get("获取方式")),
        "image_file": f"{title}.png",
    }


def dish_entry(title: str, text: str) -> dict:
    item = (templates(text, "物品") or [{}])[0]
    process = (templates(text, "菜谱流程") or [{}])[0]
    fields = kv_rows(text)
    classification = fields.get("菜品分类") or (process.get("分类", "").split("·")[0].strip())
    difficulty = fields.get("难度") or (process.get("分类", "").split("·")[-1].strip() if "·" in process.get("分类", "") else "")
    food_category = classification or "其他"
    description = item.get("描述", "")
    facts = [
        {"label": "菜品分类", "value": food_category},
        {"label": "难度", "value": difficulty or "待补"},
        {"label": "调味", "value": fields.get("调味", "待补")},
        {"label": "菜谱类型", "value": fields.get("菜谱类型", "待补")},
        {"label": "厨具", "value": process.get("厨具", fields.get("厨具", "待补"))},
        {"label": "体力", "value": process.get("体力", "待补")},
        {"label": "效果", "value": process.get("效果", "待补")},
        {"label": "主要食材", "value": process.get("食材", "待补")},
        {"label": "菜谱获取", "value": process.get("秘方", "待补")},
    ]
    facets = {
        "难度": difficulty or "待补",
        "类别": food_category,
        "调味": fields.get("调味", "待补"),
        "厨具": process.get("厨具", "待补"),
    }
    return {
        "name": title,
        "number": None,
        "description": description,
        "summary": description[:120] if description else f"{food_category}菜谱。",
        "facts": facts,
        "facets": facets,
        "tags": list(dict.fromkeys([food_category, difficulty, fields.get("调味", ""), process.get("食材", "")])),
        "group_name": f"{food_category}菜谱",
        "section_slug": None,
        "rarity": 1,
        "is_stub": not bool(description and difficulty),
        "kind_label": difficulty or None,
        "image_file": f"{title}.png",
    }


def main() -> None:
    all_entries = {}
    for cat, section_map in {
        "鱼类": "aquatic",
        "陆地生物": "terrestrial",
        "海岸生物": "coastal",
    }.items():
        pages = json.loads((CACHE / f"{cat}.json").read_text(encoding="utf-8"))
        all_entries[cat] = [creature_entry(title, page["content"], section_map) for title, page in pages.items()]

    crop_pages = json.loads((CACHE / "作物.json").read_text(encoding="utf-8"))
    flower_pages = json.loads((CACHE / "花卉.json").read_text(encoding="utf-8"))
    material_pages = json.loads((CACHE / "材料.json").read_text(encoding="utf-8"))
    plants = []
    for title, page in crop_pages.items():
        if "图鉴" in title:
            continue
        plants.append(plant_entry(title, page["content"], "crops", "作物"))
    for title, page in flower_pages.items():
        plants.append(plant_entry(title, page["content"], "flowers", "花卉"))
    for title, page in material_pages.items():
        content = page["content"]
        class_match = re.search(r"\|\s*类别\s*\|\|\s*([^\n]+)", content)
        material_category = clean(class_match.group(1)) if class_match else ""
        if material_category not in {"环境植物", "采摘材料"}:
            # 木材、矿石、贝壳等属于材料，不在图鉴的植物分类内。
            continue
        section = "environment" if material_category == "环境植物" else "materials"
        item = plant_entry(title, content, section, material_category)
        item["group_name"] = material_category
        plants.append(item)
    all_entries["植物"] = plants

    dish_pages = json.loads((CACHE / "菜肴.json").read_text(encoding="utf-8"))
    all_entries["菜肴"] = [dish_entry(title, page["content"]) for title, page in dish_pages.items()]

    for key, entries in all_entries.items():
        print(key, len(entries))
        print("  groups:", sorted({e["group_name"] for e in entries}))
        print("  stub:", sum(1 for e in entries if e["is_stub"]))
        print("  sample:", json.dumps(entries[0], ensure_ascii=False)[:500])

    Path("artifacts/import_entries.json").write_text(
        json.dumps(all_entries, ensure_ascii=False, indent=2), encoding="utf-8"
    )


if __name__ == "__main__":
    main()
