"""用 BWIKI 现行 {{食物}} 模板的 SMW 数据与原始 wikitext 补全本地菜肴分册。

数据源：
1. Semantic MediaWiki `action=ask`：编号、稀有度、难度、厨具、食材配方、烹饪时间、
   烹饪能力、概率升阶、体力恢复、星系风味、调味、售价、收藏积分等；
2. MediaWiki `action=query&prop=revisions`：补充「首次探索」「菜谱售价」等非 SMW 参数；
3. 采集物（苹果、李子、牛油果、芒果、仙人掌果）若本地缺图，则从 BWIKI 拉取 192px 图标。

原始响应缓存在 `artifacts/codex/`（不入库），可重复离线执行：
    backend\\.venv\\Scripts\\python.exe scripts\\enrich_dishes.py --offline
"""

from __future__ import annotations

import argparse
import json
import re
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path
from typing import Any

from pypinyin import lazy_pinyin

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
CACHE_DIR = ROOT / "artifacts/codex"
SMW_CACHE = CACHE_DIR / "smw_dishes_full.json"
RAW_CACHE = CACHE_DIR / "dish_raw_pages.json"
SEED_PATH = ROOT / "backend/app/data/seed.json"
IMAGE_DIR = ROOT / "backend/app/static/images/entries"
API = "https://wiki.biligame.com/xbgd/api.php"
HEADERS = {"User-Agent": "PetitPlanetWiki/0.4 (fan wiki; dish data sync)"}

# 与 BWIKI XbgdCodex.js 的菜肴分组顺序一致
SECTION_ORDER = [
    ("stir-fry", "炒菜", "chao-cai-cai-pu"),
    ("stew", "炖菜", "dun-cai-cai-pu"),
    ("grill", "烧烤", "shao-kao-cai-pu"),
    ("soup", "汤羹", "tang-geng-cai-pu"),
    ("dessert", "甜点", "tian-dian-cai-pu"),
    ("drinks", "饮品", "yin-pin-cai-pu"),
    ("fried", "炸物", "zha-wu-cai-pu"),
    ("staple", "主食", "zhu-shi-cai-pu"),
    ("miracle-feast", "奇迹盛宴", "qi-ji-sheng-yan"),
    ("warm-winter", "暖冬沐雪", "nuan-dong-mu-xue"),
    ("mystery", "神秘菜肴", "shen-mi-cai-yao-cai-pu"),
    ("gathered", "采集物", "cai-ji-wu"),
]
GROUP_TO_SECTION = {name: (slug, group) for slug, name, group in SECTION_ORDER}

RARITY_MAP = {
    "1": (1, "白色", 1),
    "3": (2, "蓝色", 3),
    "4": (3, "紫色", 4),
    "5": (3, "金色", 5),
    "6": (3, "奇迹", 6),
}


def http_json(url: str, retries: int = 4) -> dict[str, Any]:
    for attempt in range(retries):
        try:
            req = urllib.request.Request(url, headers=HEADERS)
            with urllib.request.urlopen(req, timeout=60) as resp:
                return json.load(resp)
        except Exception as exc:  # noqa: BLE001
            if attempt == retries - 1:
                raise
            print(f"  retry ({exc}); sleeping…", flush=True)
            time.sleep(2 + attempt * 2)
    return {}


def fetch_smw() -> dict[str, Any]:
    query = (
        "[[分类:食物]][[大类::菜肴]]"
        "|?名称|?编号|?稀有度|?类别|?类型|?细分|?分组|?难度|?厨具"
        "|?食材配方|?调味|?体力恢复|?标签|?星系风味|?烹饪时间|?烹饪能力"
        "|?概率升阶|?售价|?万象收藏|?收藏积分|?实装版本|?获得途径|?秘方"
        "|?菜谱获得途径|limit=500"
    )
    url = f"{API}?action=ask&query={urllib.parse.quote(query)}&format=json"
    data = http_json(url)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    SMW_CACHE.write_text(json.dumps(data, ensure_ascii=False, indent=2), encoding="utf-8")
    return data


def fetch_raw_pages(titles: list[str]) -> dict[str, str]:
    result: dict[str, str] = {}
    for start in range(0, len(titles), 20):
        batch = titles[start : start + 20]
        params = {
            "action": "query",
            "prop": "revisions",
            "rvslots": "main",
            "rvprop": "content",
            "titles": "|".join(batch),
            "format": "json",
            "formatversion": "2",
        }
        data = http_json(f"{API}?{urllib.parse.urlencode(params)}")
        for page in data.get("query", {}).get("pages", []):
            try:
                result[page["title"]] = page["revisions"][0]["slots"]["main"]["content"]
            except (KeyError, IndexError):
                result[page["title"]] = ""
        time.sleep(0.5)
    RAW_CACHE.write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
    return result


def parse_template_params(wikitext: str, template: str = "食物") -> dict[str, str]:
    match = re.search(rf"\{{\{{{template}\s*\|(.*?)\n\}}\}}", wikitext, re.S)
    if not match:
        return {}
    params: dict[str, str] = {}
    for line in match.group(1).splitlines():
        line = line.lstrip("|").strip()
        if "=" in line:
            key, value = line.split("=", 1)
            params[key.strip()] = value.strip()
    return params


def first(value: Any) -> str:
    if isinstance(value, list):
        return str(value[0]) if value else ""
    return str(value) if value is not None else ""


def join_vals(value: Any) -> str:
    if isinstance(value, list):
        return "、".join(str(x).strip() for x in value if str(x).strip())
    return str(value).strip() if value is not None else ""


def download_fruit_image(slug: str, title: str) -> str | None:
    target = IMAGE_DIR / f"{slug}.png"
    if target.exists() and target.stat().st_size > 500:
        return f"/static/images/entries/{slug}.png"
    url = "https://wiki.biligame.com/xbgd/Special:FilePath/" + urllib.parse.quote(f"{title}.png") + "?width=192"
    try:
        req = urllib.request.Request(url, headers=HEADERS)
        with urllib.request.urlopen(req, timeout=45) as resp:
            data = resp.read()
            ctype = resp.headers.get("Content-Type", "")
        if len(data) > 500 and "image" in ctype:
            target.write_bytes(data)
            return f"/static/images/entries/{slug}.png"
    except Exception as exc:  # noqa: BLE001
        print(f"  image download failed for {title}: {exc}")
    return None


def slugify(title: str, used: set[str]) -> str:
    base = "-".join(lazy_pinyin(title)).lower()
    base = re.sub(r"[^a-z0-9-]+", "-", base).strip("-") or "dish"
    slug, idx = base, 2
    while slug in used:
        slug = f"{base}-{idx}"
        idx += 1
    used.add(slug)
    return slug


def format_ingredients(raw: str) -> tuple[str, list[dict[str, Any]]]:
    chips: list[str] = []
    structured: list[dict[str, Any]] = []
    for part in raw.split("、"):
        part = part.strip()
        if not part:
            continue
        name, _, qty = part.partition("*")
        name = name.strip()
        qty = qty.strip() or "1"
        rare = ""
        for prefix in ("紫色", "金色"):
            if name.startswith(prefix):
                rare = prefix
                name = name[len(prefix) :]
                break
        label = f"{rare}{name}"
        chips.append(f"{label} ×{qty}")
        structured.append(
            {
                "name": label,
                "qty": qty,
                "any_rarity": not rare and name not in {"奶", "蛋", "糖", "盐", "油"},
            }
        )
    return " ＋ ".join(chips), structured


def main() -> None:
    parser = argparse.ArgumentParser(description="补全本地菜肴分册数据")
    parser.add_argument("--offline", action="store_true", help="只使用 artifacts/codex 缓存")
    args = parser.parse_args()

    if args.offline and SMW_CACHE.exists() and RAW_CACHE.exists():
        smw = json.loads(SMW_CACHE.read_text(encoding="utf-8"))
        raws = json.loads(RAW_CACHE.read_text(encoding="utf-8"))
    else:
        smw = fetch_smw()
        titles = list(smw.get("query", {}).get("results", {}).keys())
        raws = fetch_raw_pages(titles)

    results = smw.get("query", {}).get("results", {})
    seed = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    category = next(c for c in seed["categories"] if c["slug"] == "dishes")

    existing_sections = {s["slug"]: s for s in category["sections"]}
    existing_entries = {
        e["name"]: e for s in category["sections"] for e in s["entries"]
    }
    used_slugs = {
        e["slug"]
        for c in seed["categories"]
        for s in c["sections"]
        for e in s["entries"]
    }

    # 建立名称 → slug 映射，用于「概率升阶」内链
    name_to_slug = {name: e["slug"] for name, e in existing_entries.items()}
    for title in results:
        if title not in name_to_slug:
            name_to_slug[title] = slugify(title, used_slugs)

    new_sections: dict[str, dict[str, Any]] = {}
    for slug, name, group_slug in SECTION_ORDER:
        old = existing_sections.get(slug, {})
        groups = old.get("groups") or [
            {
                "slug": group_slug,
                "name": f"{name}菜谱" if name not in {"采集物", "奇迹盛宴", "暖冬沐雪"} else name,
                "total_count": 0,
                "meta": {},
                "sort_order": 1,
            }
        ]
        new_sections[slug] = {
            "slug": slug,
            "name": name,
            "description": old.get("description", ""),
            "total_count": 0,
            "sort_order": 0,
            "groups": groups,
            "entries": [],
        }

    today = "2026-12-21"
    for title, record in results.items():
        p = record.get("printouts", {})
        params = parse_template_params(raws.get(title, ""))
        is_gathered = first(p.get("类别")) == "采集物"
        group_name = first(p.get("分组"))
        if is_gathered:
            sec_slug, group_slug = "gathered", "cai-ji-wu"
        elif group_name in GROUP_TO_SECTION:
            sec_slug, group_slug = GROUP_TO_SECTION[group_name]
        elif first(p.get("类型")) == "神秘菜肴":
            sec_slug, group_slug = "mystery", "shen-mi-cai-yao-cai-pu"
        elif first(p.get("类型")) == "甜点":
            sec_slug, group_slug = "dessert", "tian-dian-cai-pu"
        else:
            sec_slug, group_slug = "mystery", "shen-mi-cai-yao-cai-pu"

        section = new_sections[sec_slug]
        group = next(g for g in section["groups"] if g["slug"] == group_slug)

        old = existing_entries.get(title, {})
        slug = name_to_slug[title]
        number_raw = first(p.get("编号"))
        number = f"{int(number_raw):03d}" if number_raw.isdigit() and int(number_raw) < 900 else None
        rar_code = first(p.get("稀有度")) or "1"
        star, rar_label, rar_code_int = RARITY_MAP.get(rar_code, (1, "白色", 1))
        difficulty = first(p.get("难度"))
        cookware = first(p.get("厨具"))
        flavor = first(p.get("调味"))
        star_flavor = join_vals(p.get("星系风味"))
        ingredient_raw = first(p.get("食材配方"))
        ingredient_text, ingredients = format_ingredients(ingredient_raw)
        if not ingredient_raw:
            req_kind = "无烹饪配方"
        elif "紫色" in ingredient_raw and "金色" in ingredient_raw:
            req_kind = "含紫/金色指定"
        elif "紫色" in ingredient_raw:
            req_kind = "含紫色指定"
        elif "金色" in ingredient_raw:
            req_kind = "含金色指定"
        else:
            req_kind = "全稀有度通用"
        cook_time = first(p.get("烹饪时间"))
        cook_level = first(p.get("烹饪能力"))
        stamina = first(p.get("体力恢复"))
        upgrade = first(p.get("概率升阶"))
        price = first(p.get("售价"))
        score = first(p.get("收藏积分"))
        recipe_price = params.get("菜谱售价", "")
        discovery = params.get("首次探索", "").replace("<br>", "\n").replace("<br/>", "\n").strip()
        tags_param = [t.strip() for t in join_vals(p.get("标签")).split("、") if t.strip()]
        if not tags_param:
            tags_param = [t.strip() for t in params.get("标签", "").split("、") if t.strip()]

        default_summary = (
            f"{first(p.get('类型')) or '树生水果'}，可直接采集食用。"
            if is_gathered
            else f"{section['name']}菜谱。"
        )
        old_summary = old.get("summary") or ""
        if old_summary.endswith("菜谱。") and (is_gathered or params.get("描述")):
            old_summary = ""
        description = old.get("description") or params.get("描述", "") or default_summary
        is_stub = False if is_gathered else not bool(number and difficulty and ingredient_raw)

        facts: list[dict[str, str]] = [{"label": "菜品分类", "value": section["name"]}]
        for label, value in [
            ("难度", difficulty),
            ("稀有度", rar_label),
            ("星系风味", star_flavor),
            ("厨具", cookware),
            ("食材配方", ingredient_text),
            ("调味", flavor),
            ("标签", "、".join(tags_param)),
            ("烹饪时间", cook_time),
            ("烹饪能力", f"Lv.{cook_level}" if cook_level else ""),
            ("概率升阶", upgrade),
            ("体力恢复", stamina),
            ("售价", f"{price} 碎钱" if price else ""),
            ("收藏积分", f"+{score}" if score else ""),
            ("菜谱售价", f"{recipe_price} 碎钱" if recipe_price else ""),
            ("实装版本", first(p.get("实装版本"))),
        ]:
            if value:
                facts.append({"label": label, "value": value})

        image = old.get("image")
        if not image and is_gathered:
            image = download_fruit_image(slug, title)

        clean_tags = list(
            dict.fromkeys(
                x
                for x in [
                    section["name"],
                    difficulty,
                    flavor,
                    star_flavor,
                    *[ing["name"] for ing in ingredients],
                    *tags_param,
                ]
                if x
            )
        )

        entry = {
            "slug": slug,
            "name": title,
            "number": number,
            "rarity": star,
            "kind_label": difficulty or old.get("kind_label"),
            "group": group_slug,
            "image": image,
            "summary": old_summary or description[:120] or default_summary,
            "description": description,
            "facts": facts,
            "facets": {
                "难度": difficulty or "待补",
                "类别": section["name"],
                "调味": flavor or "待补",
                "厨具": cookware or "待补",
                "品质": rar_label,
                "配方要求": req_kind,
            },
            "tags": clean_tags,
            "extra": {
                "rarity_code": rar_code_int,
                "rarity_label": rar_label,
                "discovery": discovery,
                "recipe": {
                    "cookware": cookware,
                    "time": cook_time,
                    "level": int(cook_level) if cook_level.isdigit() else None,
                    "stamina": int(stamina) if stamina.isdigit() else None,
                    "ingredients": ingredients,
                    "upgrade": upgrade,
                    "upgrade_slug": name_to_slug.get(upgrade) if upgrade else "",
                    "flavor": star_flavor,
                    "tags": tags_param,
                    "price": int(price) if price.isdigit() else None,
                    "recipe_price": int(recipe_price) if recipe_price.isdigit() else None,
                    "score": int(score) if score.isdigit() else None,
                },
            },
            "source": {
                "type": "biligame_wiki",
                "label": "biligame 星布谷地 WIKI",
                "url": record.get("fullurl")
                or "https://wiki.biligame.com/xbgd/" + urllib.parse.quote(title),
                "captured_at": today,
                "note": "菜肴数据已同步 BWIKI「食物」模板（编号 / 品质 / 配方 / 烹饪参数）。",
            },
            "is_new": False,
            "is_stub": is_stub,
            "sort_order": int(number) if number else 999,
        }
        section["entries"].append(entry)

    # 保留本地有、但 BWIKI 现行 SMW 尚未收录的旧条目（如节日菜肴）
    for title, old in existing_entries.items():
        if title in results:
            continue
        target_slug = old["group"].rsplit("-cai-pu", 1)[0] if False else None
        section = next(
            (s for s in new_sections.values() if any(g["slug"] == old["group"] for g in s["groups"])),
            None,
        )
        if section is not None and all(e["slug"] != old["slug"] for e in section["entries"]):
            section["entries"].append(old)
            print(f"  kept legacy local dish: {title}")

    ordered_sections = []
    for idx, (slug, name, _) in enumerate(SECTION_ORDER, start=1):
        section = new_sections[slug]
        section["entries"].sort(key=lambda e: (e.get("sort_order") or 999, e["name"]))
        for g in section["groups"]:
            g_entries = [e for e in section["entries"] if e["group"] == g["slug"]]
            g["total_count"] = len(g_entries)
        section["total_count"] = len(section["entries"])
        section["sort_order"] = idx
        if section["entries"]:
            ordered_sections.append(section)

    category["sections"] = ordered_sections
    category["total_count"] = sum(s["total_count"] for s in ordered_sections)
    SEED_PATH.write_text(json.dumps(seed, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(
        f"dishes enriched: {sum(len(s['entries']) for s in ordered_sections)} entries, "
        f"official total={category['total_count']}"
    )
    for s in ordered_sections:
        print(f"  {s['name']}: {s['total_count']}")


if __name__ == "__main__":
    main()
