"""Fetch raw wikitext for all relevant BWIKI categories into a local cache.

The cache is intentionally not committed. It is used by import_biligame.py.
"""

from __future__ import annotations

import json
import sys
import time
import urllib.parse
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / "artifacts/bili"
API = "https://wiki.biligame.com/xbgd/api.php"
CATEGORIES = ["鱼类", "陆地生物", "海岸生物", "作物", "花卉", "材料", "菜肴"]
HEADERS = {"User-Agent": "PetitPlanetWiki/0.3 (fan wiki; data import)"}


def fetch_category(category: str) -> dict[str, dict]:
    path = CACHE / f"{category}.json"
    pages: dict[str, dict] = json.loads(path.read_text(encoding="utf-8")) if path.exists() else {}
    continuation: dict[str, str] = {}

    while True:
        params = {
            "action": "query",
            "generator": "categorymembers",
            "gcmtitle": f"Category:{category}",
            "gcmnamespace": "0",
            "gcmlimit": "25",
            "prop": "revisions",
            "rvslots": "main",
            "rvprop": "content",
            "format": "json",
            "formatversion": "2",
        }
        params.update(continuation)
        url = API + "?" + urllib.parse.urlencode(params)
        data = None
        for attempt in range(5):
            try:
                with urllib.request.urlopen(
                    urllib.request.Request(url, headers=HEADERS), timeout=60
                ) as response:
                    data = json.load(response)
                break
            except Exception as error:  # noqa: BLE001
                print(f"retry {category} {attempt}: {error}", flush=True)
                time.sleep(2 + attempt * 2)
        if data is None:
            raise RuntimeError(f"{category} 抓取失败，已保存 {len(pages)} 条")

        for page in data.get("query", {}).get("pages", []):
            try:
                content = page["revisions"][0]["slots"]["main"]["content"]
            except (KeyError, IndexError):
                content = ""
            pages[page["title"]] = {"pageid": page.get("pageid"), "content": content}
        path.parent.mkdir(parents=True, exist_ok=True)
        path.write_text(json.dumps(pages, ensure_ascii=False), encoding="utf-8")

        continuation = data.get("continue") or {}
        print(category, len(pages), flush=True)
        if not continuation:
            break
        time.sleep(0.4)
    return pages


def main() -> None:
    for category in CATEGORIES:
        pages = fetch_category(category)
        print(f"done {category}: {len(pages)} pages", flush=True)


if __name__ == "__main__":
    main()
