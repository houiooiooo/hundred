#!/usr/bin/env python3
"""把文字作品搬到別的合集：python3 tools/move_piece.py <代號> <合集> [小標]
例：python3 tools/move_piece.py material-56 ta
    python3 tools/move_piece.py material-49 cats 白白
合集寫 writing/data/ 裡的檔名（ta、cats、material、wo…）。小標只有「一千個名字的貓」要寫。
代號和網址不變，分享出去的連結照常。目的地照日期排的會自動排好，其他放最前面。
搬完一次跑：python3 tools/build_writing.py && python3 tools/build_search.py
"""
import json
import sys
from pathlib import Path

DATA = Path(__file__).resolve().parent.parent / "writing" / "data"


def move(slug, to, group=None):
    files = {p.stem: p for p in DATA.glob("*.json")}
    if to not in files:
        raise SystemExit(f"沒有「{to}」這個合集，有的是：{'、'.join(sorted(files))}")
    cols = {k: json.loads(p.read_text("utf-8")) for k, p in files.items()}
    at = next((k for k, c in cols.items() if any(p["slug"] == slug for p in c["pieces"])), None)
    if not at:
        raise SystemExit(f"找不到代號 {slug}")
    src, dst = cols[at], cols[to]
    if dst.get("order") == "group-date":
        groups = list(dict.fromkeys(p["group"] for p in dst["pieces"]))
        if group not in groups:
            raise SystemExit(f"「{dst['name']}」要寫小標，有的是：{'、'.join(groups)}")
    i = next(i for i, p in enumerate(src["pieces"]) if p["slug"] == slug)
    p = src["pieces"].pop(i)
    p.pop("group", None)
    if group:
        p["group"] = group
    dst["pieces"].insert(len(dst["pieces"]) if dst.get("order") else 0, p)
    for k in {at, to}:
        files[k].write_text(json.dumps(cols[k], ensure_ascii=False, indent=1), "utf-8")
    print(f"〈{p['title']}〉{src['name']} → {dst['name']}（{slug}）")


if __name__ == "__main__":
    if len(sys.argv) not in (3, 4):
        raise SystemExit(__doc__)
    move(*sys.argv[1:])
