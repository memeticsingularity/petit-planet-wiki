"""星布谷地 BWIKI 代码同步工具（仅依赖 Python 标准库）。

用法（在仓库根目录执行）：
    # 拉取 manifest.json 中全部页面到本地
    python bwiki/tools/sync.py pull

    # 只拉取指定页面
    python bwiki/tools/sync.py pull --page 模板:筛选按钮 --page 生物筛选

    # 对比本地文件与线上最新版本的差异（有差异时退出码为 1）
    python bwiki/tools/sync.py diff

    # 推送本地修改：默认只预览 diff；加 --apply 才会真正提交到线上
    # 正式推送前需先设置环境变量 BWIKI_COOKIE（已登录 BWIKI 的会话 Cookie）
    python bwiki/tools/sync.py push --page 模板:筛选按钮
    python bwiki/tools/sync.py push --page 模板:筛选按钮 --apply --summary "优化筛选按钮"

说明：
- 本地文件保持与线上 wikitext / JS / CSS 完全一致（统一 LF 换行），不注入额外注释，
  确保 diff 与推送内容干净可审。
- 拉取到的线上 revid 记录在 artifacts/bwiki-sync/state.json（已 gitignore），
  推送时若线上 revid 与本地基线不一致会拒绝覆盖，避免误删他人在网页端的编辑。
"""

from __future__ import annotations

import argparse
import difflib
import json
import os
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

sys.stdout.reconfigure(encoding="utf-8")
sys.stderr.reconfigure(encoding="utf-8")

BWIKI_DIR = Path(__file__).resolve().parents[1]
ROOT = BWIKI_DIR.parent
STATE_PATH = ROOT / "artifacts" / "bwiki-sync" / "state.json"
HEADERS = {"User-Agent": "PetitPlanetWiki-BWikiTools/0.1 (fan wiki maintenance)"}


def load_manifest() -> dict:
    return json.loads((BWIKI_DIR / "manifest.json").read_text(encoding="utf-8"))


def select_entries(manifest: dict, titles: list[str]) -> list[dict]:
    pages = manifest["pages"]
    if not titles:
        return pages
    known = {p["title"]: p for p in pages}
    missing = [t for t in titles if t not in known]
    if missing:
        raise SystemExit(f"manifest.json 中未登记页面：{', '.join(missing)}")
    return [known[t] for t in titles]


def load_state() -> dict:
    if STATE_PATH.exists():
        return json.loads(STATE_PATH.read_text(encoding="utf-8"))
    return {}


def save_state(state: dict) -> None:
    STATE_PATH.parent.mkdir(parents=True, exist_ok=True)
    STATE_PATH.write_text(json.dumps(state, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def api_request(api: str, params: dict, cookie: str = "", method: str = "GET") -> dict:
    body = None
    if method == "POST":
        body = urllib.parse.urlencode(params).encode("utf-8")
        url = api
    else:
        url = api + "?" + urllib.parse.urlencode(params)
    headers = dict(HEADERS)
    if cookie:
        headers["Cookie"] = cookie
    req = urllib.request.Request(url, data=body, headers=headers, method=method)
    for attempt in range(5):
        try:
            with urllib.request.urlopen(req, timeout=45) as resp:
                data = json.load(resp)
            if "error" in data:
                raise RuntimeError(f"BWIKI API 错误：{data['error'].get('info', data['error'])}")
            return data
        except urllib.error.HTTPError as exc:
            if attempt == 4:
                raise RuntimeError(f"请求 BWIKI 失败：HTTP {exc.code}（567/429 为站点风控限流，请稍后重试）") from exc
            wait = (5, 12, 25, 45)[attempt] if exc.code in (403, 429, 567) else 2 * (attempt + 1)
            if exc.code in (403, 429, 567):
                print(f"触发 BWIKI 限流（HTTP {exc.code}），{wait} 秒后重试…", flush=True)
            time.sleep(wait)
        except (urllib.error.URLError, TimeoutError) as exc:
            if attempt == 4:
                raise RuntimeError(f"请求 BWIKI 失败：{exc}") from exc
            time.sleep(1.5 * (attempt + 1))
    return {}


def fetch_pages(api: str, titles: list[str], batch_size: int = 1, interval: float = 2.0):
    """逐页拉取（默认 batch_size=1，页间间隔 2 秒），避免高频请求触发 BWIKI WAF（HTTP 567）。"""
    by_title = {}
    for start in range(0, len(titles), batch_size):
        batch = titles[start:start + batch_size]
        if start:
            time.sleep(interval)
        params = {
            "action": "query",
            "prop": "revisions",
            "titles": "|".join(batch),
            "rvslots": "main",
            "rvprop": "content|ids|timestamp",
            "format": "json",
            "formatversion": "2",
        }
        data = api_request(api, params)
        for page in data.get("query", {}).get("pages", []):
            if "missing" in page:
                raise RuntimeError(f"线上不存在页面：{page.get('title')}")
            rev = page["revisions"][0]
            by_title[page["title"]] = {
                "title": page["title"],
                "content": rev["slots"]["main"]["content"],
                "revid": rev["revid"],
                "timestamp": rev["timestamp"],
            }
    for title in titles:
        if title not in by_title:
            raise RuntimeError(f"批量查询未返回页面：{title}")
        yield title, by_title[title]


def fetch_page(api: str, title: str) -> dict:
    return next(fetch_pages(api, [title]))[1]


def fetch_csrf_token(api: str, cookie: str) -> str:
    data = api_request(api, {"action": "query", "meta": "tokens", "format": "json"}, cookie=cookie)
    token = data.get("query", {}).get("tokens", {}).get("csrftoken", "")
    if not token or token.endswith("\\"):
        raise RuntimeError("未能获取有效 CSRF token，请检查 BWIKI_COOKIE 是否已登录且未过期")
    return token


def normalize(text: str) -> str:
    return text.replace("\r\n", "\n").replace("\r", "\n")


def read_local(path: Path) -> str | None:
    if not path.exists():
        return None
    return normalize(path.read_text(encoding="utf-8"))


def write_local(path: Path, content: str) -> None:
    path.parent.mkdir(parents=True, exist_ok=True)
    path.write_text(normalize(content), encoding="utf-8", newline="\n")


def print_diff(title: str, old: str, new: str) -> bool:
    if old == new:
        return False
    old_lines = (old or "").splitlines(keepends=True)
    new_lines = (new or "").splitlines(keepends=True)
    diff = difflib.unified_diff(old_lines, new_lines, fromfile=f"local:{title}", tofile=f"remote:{title}")
    sys.stdout.writelines(diff)
    if old is not None and not old.endswith("\n"):
        print("\n\\ No newline at end of file (local)")
    if not new.endswith("\n"):
        print("\n\\ No newline at end of file (remote)")
    return True


def cmd_pull(manifest: dict, entries: list[dict]) -> None:
    state = load_state()
    changed = 0
    for entry in entries:
        if entry.get("draft"):
            print(f"[跳过] 本地新建草稿 {entry['title']}（尚未推送上线）")
    entries = [e for e in entries if not e.get("draft")]
    if not entries:
        return
    title_map = {e["title"]: e for e in entries}
    for title, remote in fetch_pages(manifest["api"], [e["title"] for e in entries]):
        entry = title_map[title]
        path = BWIKI_DIR / entry["path"]
        local = read_local(path)
        if local is None:
            action = "新增"
        elif local == remote["content"]:
            action = "一致"
        else:
            action = "更新"
        if action != "一致":
            write_local(path, remote["content"])
            changed += 1
        state[entry["title"]] = {"revid": remote["revid"], "timestamp": remote["timestamp"]}
        print(f"[{action}] {entry['title']} -> {entry['path']} (revid={remote['revid']}, {len(remote['content'])} 字符)")
    save_state(state)
    print(f"拉取完成：共 {len(entries)} 个页面，{changed} 个本地文件已更新。")


def cmd_diff(manifest: dict, entries: list[dict]) -> int:
    dirty = 0
    drafts = [e for e in entries if e.get("draft")]
    entries = [e for e in entries if not e.get("draft")]
    for entry in drafts:
        local = read_local(BWIKI_DIR / entry["path"]) or ""
        print(f"[本地草稿] {entry['title']} -> {entry['path']}（{len(local.splitlines())} 行，待新建到线上）")
        dirty += 1
    if not entries:
        print(f"对比完成：{dirty} 个本地新建草稿。")
        return 1
    title_map = {e["title"]: e for e in entries}
    for title, remote in fetch_pages(manifest["api"], [e["title"] for e in entries]):
        entry = title_map[title]
        local = read_local(BWIKI_DIR / entry["path"])
        if local is None:
            print(f"[未拉取] {entry['title']}（请先执行 pull）")
            dirty += 1
        elif print_diff(entry["title"], local, remote["content"]):
            dirty += 1
    print(f"对比完成：{dirty} / {len(entries)} 个页面本地与线上存在差异。")
    return 1 if dirty else 0


def cmd_push(manifest: dict, entries: list[dict], apply: bool, summary: str) -> int:
    if len(entries) != 1:
        raise SystemExit("为避免误操作，push 每次只支持一个页面，请用 --page 指定。")
    cookie = os.environ.get("BWIKI_COOKIE", "").strip()
    if apply and not cookie:
        raise SystemExit("正式推送需要先在环境变量 BWIKI_COOKIE 中设置已登录的 BWIKI Cookie。")

    entry = entries[0]
    local = read_local(BWIKI_DIR / entry["path"])
    if local is None:
        raise SystemExit(f"本地文件不存在：{entry['path']}")
    is_new = False
    try:
        remote = fetch_page(manifest["api"], entry["title"])
    except RuntimeError as exc:
        if "线上不存在页面" in str(exc) and entry.get("draft"):
            is_new = True
            remote = {"content": "", "revid": None, "timestamp": None}
        else:
            raise
    if not is_new and local == remote["content"]:
        print("本地与线上内容一致，无需推送。")
        return 0

    state = load_state()
    baseline = state.get(entry["title"], {}).get("revid")
    if baseline and baseline != remote["revid"]:
        print(
            f"警告：线上版本 revid={remote['revid']} 与本地基线 revid={baseline} 不一致，"
            "可能他人在网页端编辑过。请先 pull 合并后再推送。",
            file=sys.stderr,
        )
        if apply:
            return 2

    print_diff(entry["title"], remote["content"], local)
    if not apply:
        print("\n[预览模式] 以上为将要推送到线上的 diff；确认无误后加 --apply 正式提交。")
        return 0

    token = fetch_csrf_token(manifest["api"], cookie)
    edit_params = {
        "action": "edit",
        "title": entry["title"],
        "text": local,
        "summary": summary,
        "token": token,
        "format": "json",
    }
    if remote["timestamp"]:
        edit_params["basetimestamp"] = remote["timestamp"]
    result = api_request(
        manifest["api"],
        edit_params,
        cookie=cookie,
        method="POST",
    )
    edit = result.get("edit", {})
    if edit.get("result") != "Success":
        raise RuntimeError(f"推送返回异常：{result}")
    state.setdefault(entry["title"], {})["revid"] = edit.get("newrevid")
    save_state(state)
    print(f"已推送到 {entry['title']}，新 revid={edit.get('newrevid')}")
    return 0


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("command", choices=["pull", "diff", "push"])
    parser.add_argument("--page", action="append", default=[], help="页面标题（可重复指定；默认处理 manifest 全部页面）")
    parser.add_argument("--apply", action="store_true", help="push 时真正提交到线上（默认仅预览 diff）")
    parser.add_argument("--summary", default="通过本地 bwiki 工具同步优化", help="推送时的编辑摘要")
    args = parser.parse_args()

    manifest = load_manifest()
    entries = select_entries(manifest, args.page)
    if args.command == "pull":
        cmd_pull(manifest, entries)
        return 0
    if args.command == "diff":
        return cmd_diff(manifest, entries)
    return cmd_push(manifest, entries, args.apply, args.summary)


if __name__ == "__main__":
    raise SystemExit(main())
