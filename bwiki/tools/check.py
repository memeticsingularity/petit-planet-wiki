"""BWIKI 代码本地静态检查（标准库实现，可选调用 node --check 校验 JS 语法）。

用法（仓库根目录）：
    python bwiki/tools/check.py
"""

from __future__ import annotations

import json
import re
import shutil
import subprocess
import sys
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")

BWIKI_DIR = Path(__file__).resolve().parents[1]
SOURCE_DIRS = ("templates", "pages", "mediawiki")


def strip_wiki_noise(text: str) -> str:
    text = re.sub(r"<!--.*?-->", "", text, flags=re.S)
    text = re.sub(r"<pre\b[^>]*>.*?</pre>", "", text, flags=re.S | re.I)
    text = re.sub(r"<nowiki\b[^>]*>.*?</nowiki>", "", text, flags=re.S | re.I)
    return text


def check_balance(path: Path, text: str) -> list[str]:
    errors: list[str] = []
    clean = strip_wiki_noise(text)
    if path.suffix == ".wiki":
        if clean.count("{{") != clean.count("}}"):
            errors.append(f"模板花括号不平衡：{{{{ × {clean.count('{{')} vs }}}} × {clean.count('}}')}")
        # 表格开闭标记必须位于行首；避免把 {{{1|}}} 结尾的「|}}}」误判为表格结束
        opens = len(re.findall(r"(?m)^[ \t]*\{\|", clean))
        closes = len(re.findall(r"(?m)^[ \t]*\|\}(?!\})", clean))
        if opens != closes:
            errors.append(f"表格标记不平衡：{{| × {opens} vs |}} × {closes}")
        if re.search(r"\{\{筛选按钮\|\d+\|2=", clean):
            errors.append("提示：{{筛选按钮|组号|2=值}} 中的「2=」为冗余的显式位置参数，可简写为「{{筛选按钮|组号|值}}」")
        asks = re.findall(r"\{\{#ask:(.*?)\n\}\}", clean, flags=re.S)
        if len(asks) > 1:
            tails = [re.sub(r"^(?:\[\[.*?\]\]\s*)+", "", a.strip()) for a in asks]
            if len(set(tails)) == 1:
                errors.append(f"提示：页面含 {len(asks)} 个仅查询条件不同、其余参数完全相同的 #ask，可合并为 1 个查询")
    return errors


def main() -> int:
    manifest = json.loads((BWIKI_DIR / "manifest.json").read_text(encoding="utf-8"))
    registered = {BWIKI_DIR / p["path"] for p in manifest["pages"]}
    on_disk: set[Path] = set()
    for d in SOURCE_DIRS:
        folder = BWIKI_DIR / d
        if folder.exists():
            on_disk.update(p for p in folder.rglob("*") if p.is_file())

    failed = 0
    for extra in sorted(on_disk - registered):
        print(f"[FAIL] 未在 manifest.json 登记的文件：{extra.relative_to(BWIKI_DIR)}")
        failed += 1

    node = shutil.which("node")
    for entry in manifest["pages"]:
        path = BWIKI_DIR / entry["path"]
        if not path.exists():
            print(f"[FAIL] 缺少文件：{entry['path']}（运行 python bwiki/tools/sync.py pull）")
            failed += 1
            continue
        text = path.read_text(encoding="utf-8")
        issues = check_balance(path, text)
        if path.suffix == ".js" and node:
            proc = subprocess.run([node, "--check", str(path)], capture_output=True, text=True)
            if proc.returncode != 0:
                issues.append("JS 语法错误：" + (proc.stderr or proc.stdout).strip())
        if issues:
            failed += 1
            print(f"[CHECK] {entry['path']}")
            for msg in issues:
                print(f"  - {msg}")
        else:
            print(f"[ OK ] {entry['path']}")

    print(f"\n检查完成：{len(manifest['pages'])} 个登记页面，{failed} 个存在问题或优化提示。")
    return 1 if failed else 0


if __name__ == "__main__":
    raise SystemExit(main())
