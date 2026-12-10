"""按游戏内「水生生物 / 陆地生物」图鉴截图，校正分组标签、组内顺序与归属。

数据来源：2026-12 的游戏内图鉴截图。截图里分组标题右侧的标签
（季节 / 星系 / 水域 / 位置）写入 group.meta，条目顺序按截图从左到右、
从上到下重排。截图无法确认的冰期、星屿分组保持原样，不猜测。

卡片下方的 ◆ 表示玩家当前最大体型等级（含 MAX），不是稀有度，
因此本脚本不修改 entry.rarity。

用法：

    backend\\.venv\\Scripts\\python.exe scripts/apply_creature_catalog.py
"""

from __future__ import annotations

import json
import pathlib
import sys

SEED_PATH = pathlib.Path(__file__).resolve().parents[1] / "backend/app/data/seed.json"

# ---------------------------------------------------------------- 分组标签

GROUP_META: dict[str, dict[str, str]] = {
    # 水生生物
    "dong-yu-qian-yuan": {"季节": "冬季", "星系": "全星系", "水域": "全水域"},
    "yu-dang-si-ji": {"季节": "全年", "星系": "全星系", "水域": "淡水区域"},
    "chun-shui-yu-you": {"季节": "春季", "星系": "全星系", "水域": "全水域"},
    "hai-kuo-ren-yu-yue": {"季节": "全年", "星系": "全星系", "水域": "海水区域"},
    "yu-dang-si-ji-te-chan": {"季节": "全年", "星系": "特殊条件", "水域": "全水域"},
    # 陆地生物
    "si-ji-chong-ge-di-mian": {"季节": "全年", "星系": "全星系", "位置": "低位置"},
    "si-ji-chong-ge-shi-ping": {"季节": "全年", "星系": "全星系", "位置": "视平位置"},
    "si-ji-chong-ge-gao-kong": {"季节": "全年", "星系": "全星系", "位置": "高位置"},
    "si-ji-chong-ge-te-chan": {"季节": "全年", "星系": "特殊条件"},
    "dong-mu-chong-ge": {"季节": "冬季", "星系": "全星系"},
    "chong-ming-chun-xiao": {"季节": "春季", "星系": "全星系"},
}

# ---------------------------------------------------------------- 组内顺序

GAME_ORDER: dict[str, list[str]] = {
    # 水生生物
    "yu-dang-si-ji": [
        "草鱼", "虹鳟", "食蚊鱼", "一眉道人鱼", "红月雷龙", "太阳鱼",
        "青鳝", "阴影钝鲈", "金鳟", "红鲑", "罗非鱼", "鹿斑浅黄锦鲤",
        "蛇仔鱼", "红钻吸鳅", "马口鱼", "彩石鳑鲏", "红纹鳜", "花鳅",
        "大马哈鱼", "池沼公鱼",
    ],
    "yu-dang-si-ji-te-chan": [
        "青鱼", "白云金丝鱼", "水虎鱼", "地图鱼", "花鲻", "蓝带荷包鱼",
        "鰶鱼", "红点石斑鱼",
    ],
    "hai-kuo-ren-yu-yue": [
        "红衫鱼", "青衣鱼", "银鲳", "花尾燕魟", "蓝唐王鱼", "黑带软棘鱼",
        "月亮鱼", "主刺盖鱼", "大黄鱼", "沙丁鱼", "美丽月蝶鱼", "鲑鱼",
        "箱鲀", "遮目鱼", "小丑鱼", "双带狐狸鱼",
    ],
    "dong-yu-qian-yuan": [
        "鳇鱼", "巨骨舌鱼", "樱鳟", "翡翠斑马鱼", "暗纹东方鲀", "鲫鱼",
        "鳄雀鳝", "彩虹鳅", "闪光银板", "糖果斑点鳅", "鳕鱼", "虎河鲀",
        "彩虹仙女龙鱼", "小鳞犬牙鱼", "海草龙鱼", "黄脚立", "赤红", "云纹蛇鳝",
        "翻车鲀", "东星斑",
    ],
    # 陆地生物
    "si-ji-chong-ge-di-mian": [
        "步甲虫", "疆星步甲", "大黑鳃金龟", "熊蜂", "蜜罐蚁", "收获蚁",
        "花园葱蜗牛", "气步甲", "茴香凤蝶",
    ],
    "si-ji-chong-ge-shi-ping": [
        "独角仙", "蚕蛾", "弧丽金龟", "红天蛾", "纱钩蛾", "甘薯龟花金虫",
        "豹纹守宫", "姬蓝星天牛",
    ],
    "si-ji-chong-ge-gao-kong": [
        "虎斑蝶", "萤火虫", "琉璃小灰蝶", "青带凤蝶", "黄蜻",
        "桃红颈天牛", "天蓝豆娘", "雪虫", "锯角雪萤",
    ],
    "si-ji-chong-ge-te-chan": [
        "螳螂", "曙凤蝶", "六星步甲", "太阳蛾", "蜂鸟鹰蛾",
        "肥角锹甲", "萨维奇锯锹", "蜣螂",
    ],
    "dong-mu-chong-ge": [
        "黑丽翅蜻", "银目天蚕蛾", "红星蓝弄蝶", "长喙天蛾", "木星鼠妇", "小丑鼠妇",
        "猩红蜻蜓", "黑蜂", "蛛蜂", "雪人鼠妇", "矮酸臭蚁", "红翡翠球马陆",
        "亮朽木甲", "染雪毒蛾", "细黄胡蜂", "波纹扁角叶甲", "臭巨山蚁",
    ],
}

# 只露出一部分位置的组：把已知条目钉在对应序号，其余保持原相对顺序。
PARTIAL_ORDER: dict[str, list[tuple[str, int]]] = {
    # 春水鱼游只露出「宅泥鱼」在 19 条中的第 12 位。
    "chun-shui-yu-you": [("宅泥鱼", 12)],
    # 虫鸣春晓 17 条只露出「鹤顶粉蝶」在第 6 位，另有 2 条尚未在站内收录。
    "chong-ming-chun-xiao": [("鹤顶粉蝶", 6)],
}

# 截图证实属于该组、但站内暂时落在「其他记录」的条目。
ENTRY_GROUP_FIX: dict[str, str] = {
    "肥角锹甲": "si-ji-chong-ge-te-chan",
    "纱钩蛾": "si-ji-chong-ge-shi-ping",
    "臭巨山蚁": "dong-mu-chong-ge",
    "红星蓝弄蝶": "dong-mu-chong-ge",
    # 截图里特产组只有「螳螂」，兰花螳螂退回其他记录，不删数据。
    "兰花螳螂": "other",
    # 视平组展示的是「纱钩蛾」，原「钩蛾」条目无图且重名，退回其他记录。
    "钩蛾": "other",
}

GROUP_TOTAL_COUNT: dict[str, int] = {
    "dong-mu-chong-ge": 17,
    "chong-ming-chun-xiao": 17,
}

SECTIONS = ("aquatic", "terrestrial")


def _apply_partial(items: list[dict], anchors: list[tuple[str, int]], slug: str) -> list[dict]:
    ranked = sorted(items, key=lambda item: item["sort_order"])
    for name, position in anchors:
        entry = next((item for item in ranked if item["name"] == name), None)
        if entry is None:
            raise SystemExit(f"{slug}: 找不到锚点条目「{name}」")
        ranked.remove(entry)
        ranked.insert(max(0, position - 1), entry)
    return ranked


def _apply_full(items: list[dict], order: list[str], slug: str) -> list[dict]:
    names = [item["name"] for item in items]
    if sorted(names) != sorted(order):
        missing = sorted(set(order) - set(names))
        extra = sorted(set(names) - set(order))
        raise SystemExit(f"{slug}: 截图顺序与 seed 不一致，缺 {missing}，多 {extra}")
    by_name = {item["name"]: item for item in items}
    return [by_name[name] for name in order]


def main() -> int:
    data = json.loads(SEED_PATH.read_text(encoding="utf-8"))
    category = next(item for item in data["categories"] if item["slug"] == "creatures")
    sections = {section["slug"]: section for section in category["sections"]}

    entries_by_name: dict[str, dict] = {}
    for slug in SECTIONS:
        for entry in sections[slug]["entries"]:
            entries_by_name.setdefault(entry["name"], entry)

    for name, group in ENTRY_GROUP_FIX.items():
        entry = entries_by_name.get(name)
        if entry is None:
            raise SystemExit(f"找不到条目「{name}」")
        entry["group"] = group

    for slug in SECTIONS:
        section = sections[slug]
        groups = sorted(section["groups"], key=lambda group: group["sort_order"])
        bucketed: dict[str, list[dict]] = {}
        for entry in section["entries"]:
            bucketed.setdefault(entry.get("group"), []).append(entry)

        cursor = 0
        valid = {group["slug"] for group in groups}
        for group in groups:
            items = sorted(bucketed.get(group["slug"], []), key=lambda entry: entry["sort_order"])
            order = GAME_ORDER.get(group["slug"])
            if order:
                items = _apply_full(items, order, group["slug"])
            if group["slug"] in PARTIAL_ORDER:
                items = _apply_partial(items, PARTIAL_ORDER[group["slug"]], group["slug"])
            if group["slug"] in GROUP_META:
                group["meta"] = dict(GROUP_META[group["slug"]])
            if group["slug"] in GROUP_TOTAL_COUNT:
                group["total_count"] = GROUP_TOTAL_COUNT[group["slug"]]
            if group["slug"] == "other":
                group["total_count"] = len(items)
            for item in items:
                cursor += 1
                item["sort_order"] = cursor

        for entry in section["entries"]:
            if entry.get("group") not in valid:
                cursor += 1
                entry["sort_order"] = cursor

    output = json.dumps(data, ensure_ascii=False, indent=2).replace("\n", "\r\n") + "\r\n"
    SEED_PATH.write_text(output, encoding="utf-8", newline="")
    print(f"已按截图更新 {len(GROUP_META)} 个分组、{len(ENTRY_GROUP_FIX)} 条归属")
    return 0


if __name__ == "__main__":
    sys.exit(main())
