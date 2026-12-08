"""Validate seed.json structure, counts and local image paths."""

from __future__ import annotations

import json
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
SEED = ROOT / "backend/app/data/seed.json"
IMAGE_ROOT = ROOT / "backend/app/static"


def main() -> None:
    seed = json.loads(SEED.read_text(encoding="utf-8"))
    errors: list[str] = []
    slugs: set[str] = set()
    total = 0

    for category in seed["categories"]:
        category_count = 0
        for section in category.get("sections", []):
            section_count = len(section.get("entries", []))
            category_count += section_count
            group_slugs = {group["slug"] for group in section.get("groups", [])}
            if section.get("total_count") != section_count:
                errors.append(f"{category['slug']}/{section['slug']} total_count mismatch")
            for entry in section.get("entries", []):
                total += 1
                if entry["slug"] in slugs:
                    errors.append(f"duplicate slug: {entry['slug']}")
                slugs.add(entry["slug"])
                if entry.get("group") and entry["group"] not in group_slugs:
                    errors.append(f"{entry['slug']} references unknown group {entry['group']}")
                image = entry.get("image")
                if image and image.startswith("/static/"):
                    if not (IMAGE_ROOT / image.removeprefix("/static/")).exists():
                        errors.append(f"{entry['slug']} missing image {image}")
                if not entry.get("facets"):
                    errors.append(f"{entry['slug']} has no facets")
        if category.get("status") == "published" and category.get("total_count") != category_count:
            errors.append(f"{category['slug']} category total_count mismatch")
        print(category["slug"], category_count, category["total_count"])

    print("entries", total, "unique slugs", len(slugs))
    if errors:
        print("ERRORS", len(errors))
        for error in errors[:50]:
            print(" -", error)
        raise SystemExit(1)
    print("seed ok")


if __name__ == "__main__":
    main()
