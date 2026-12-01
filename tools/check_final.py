#!/usr/bin/env python3
"""百千報上線前比對：網站 JSON 的正文，是否都能在 repo 定稿裡找到。

用法（在網站 repo 根目錄）：
  python3 tools/check_final.py news/issues/<id>.json <定稿.md> [<定稿2.md> ...]
      定稿在 hundred-ai-workspace：editorial/issues/<期數>/final.md、editorial/night/final/<日期>.md 等。

做法：把網站每一篇的標題與正文切成段落，逐段到定稿裡找（只比文字，忽略空白、換行、標點、附註標號 [1] 與「背景｜」「編者附註｜」這類小標）。
找不到的段落列出來＝網站和定稿分岔了：不是網站改了定稿沒跟上，就是抄錯。
有找不到的段落時結束碼是 1，否則 0。只讀檔案，不改任何東西，不上網。
（2026-12-01 主編同意加：夜刊〈怪物的笑容〉網站與定稿不一致才被發現。）
"""
import json
import re
import sys
from pathlib import Path

HEAD = re.compile(r"^(背景|編者附註|編按)｜")


def norm(s):
    s = re.sub(r"\[\d{1,2}\]", "", s)       # 附註標號 [1]
    return re.sub(r"[\W_]+", "", s)          # 空白、換行、標點、markdown 記號（只比字）


def paras(text):
    for p in re.split(r"\n\s*\n", str(text or "")):
        p = p.strip()
        if not p or set(p) <= set("＊* 　"):
            continue
        if HEAD.match(p) and len(p) <= 30:  # 小標本身，兩邊寫法常不同
            continue
        yield p


def main():
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    issue = json.loads(Path(sys.argv[1]).read_text("utf-8"))
    final = norm("\n".join(Path(f).read_text("utf-8") for f in sys.argv[2:]))
    items = issue.get("items")
    if items is None:  # 晨刊：各欄是 dict
        items = [v for k, v in issue.items() if isinstance(v, dict) and ("body" in v or "title" in v)]
    miss, total = [], 0
    for o in items:
        segs = [o.get("title") or ""] + list(paras(o.get("body")))
        for p in segs:
            if not p.strip():
                continue
            total += 1
            if norm(p) not in final:
                miss.append((o.get("title") or "", p))
    if miss:
        print(f"【擋】{len(miss)}／{total} 段在定稿裡找不到：")
        for t, p in miss:
            print(f"  〈{t}〉{p[:80]}{'…' if len(p) > 80 else ''}")
        print("把網站現行版寫回定稿（或修正網站），再跑一次。")
        return 1
    print(f"通過：{total} 段都在定稿裡。")
    return 0


if __name__ == "__main__":
    sys.exit(main())
