#!/usr/bin/env python3
"""百千報上線前比對：網站 JSON 的正文與附註，是否都對得上 repo 定稿（必要時也對初稿）。

用法（在網站 repo 根目錄）：
  python3 tools/check_final.py news/issues/<id>.json <定稿.md> [<定稿2.md> ...] [--draft <初稿.json>]
      定稿在 hundred-ai-workspace：editorial/issues/<期數>/final.md、editorial/night/final/<日期>.md 等。
      --draft 給 db 該期 feed（初稿）存成的 JSON（db_get 整包或只有 data 都可以）；夜刊與沒有初稿時不用給。

一、正文：把網站每一篇的標題與正文切成段落，逐段到定稿裡找（只比文字，忽略空白、換行、標點、附註標號 [1] 與「背景｜」「編者附註｜」這類小標）。
找不到的段落列出來＝網站和定稿分岔了：不是網站改了定稿沒跟上，就是抄錯。
（2026-12-01 主編同意加：夜刊〈怪物的笑容〉網站與定稿不一致才被發現。）

二、附註（2026-12-12 主編同意加：第 42 期附註被併成一段、正文標號被拿掉，舊版只比正文沒擋下）：
  【擋】網站附註則數跟定稿該篇「附註：」下的則數不同；網站某則附註在定稿裡找不到；
        正文有 [n] 但附註沒有第 n 則。
  【擋】（有 --draft 時）比初稿明顯變少：初稿有 2 則以上，網站只剩一半以下，或初稿正文有標號、網站沒有。
  【提醒】比初稿少但沒少到一半；有附註在正文沒有標號（全篇都沒有、而初稿有，就擋）；附註裡像是查核紀錄或內部用語。
定稿「刻意刪附註」也會被擋：照 meta/public 停下回報主編，主編說可以再上。

三、進度卡（2026-12-12 主編同意加）：跑完把結果寫進那期 進度.md 表格「上線」那一行的「檢查」欄，只改那一格。
  進度.md 預設找定稿同一個資料夾（editorial/issues/<期數>/進度.md）；夜刊等定稿不在期數資料夾的，用 --progress 指定。
  找不到 進度.md 就只印一行提醒，不新建。

有【擋】時結束碼是 1，否則 0。除了進度卡那一格，不改任何東西，不上網。
"""
import argparse
import datetime
import json
import re
import sys
from pathlib import Path

HEAD = re.compile(r"^(背景|編者附註|編按)｜")
MARK = re.compile(r"\[(\d{1,2})\]")
NOTE_LINE = re.compile(r"^\s*(\d{1,2})[.．、]\s*(.*)$")
KEYS = ["news", "main", "lesson", "tattoo", "music", "own", "craft", "lit", "far", "now"]
# 附註裡不該出現的查核紀錄、內部用語（只提醒，寫法太多，程式擋不完）
INTERNAL = re.compile(r"未實播|晨審|預審|初稿|【[^】]{0,6}查[^】]{0,6}】|不把.{1,20}寫成|已對.{0,10}(核對|比對)")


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


def articles(doc):
    """[(欄鍵, 文章)]。日刊、特輯各欄是頂層 dict；夜刊在 items。"""
    if isinstance(doc.get("data"), dict):
        doc = doc["data"]  # db_get 整包存下來的情況
    if doc.get("items") is not None:
        return [(f"item{i}", o) for i, o in enumerate(doc["items"]) if isinstance(o, dict)]
    have = [k for k, v in doc.items() if isinstance(v, dict) and ("body" in v or "title" in v)]
    return [(k, doc[k]) for k in KEYS if k in have] + [(k, doc[k]) for k in have if k not in KEYS]


def final_notes(text):
    """定稿裡每個「## 欄名｜標題」段落下「附註：」那一塊 → {norm(標題): [附註…]}。
    那一塊從「附註：」下一行起，到下一個 ## 或「空行後接的不是編號附註」為止；一行一則（編號「1.」去掉；
    緊接在「附註：」下、沒編號的「補充：」也算一則）。
    沒有「附註：」的段落不放進來（舊格式：只核對網站附註文字在定稿裡找得到）。"""
    out, title, notes, on = {}, None, None, False
    for line in text.splitlines() + ["## "]:
        if line.startswith("## "):
            if title is not None and notes is not None:
                out.setdefault(title, notes)
            title, notes, on = norm(line[3:].strip().split("｜", 1)[-1]), None, False
            continue
        s = line.strip()
        if notes is None and re.match(r"^附註[：:]", s):
            notes, on, gap = [], True, False
            rest = re.sub(r"^附註[：:]\s*", "", s)
            if rest:
                notes.append(rest)
            continue
        if on:
            if not s:
                gap = True
                continue
            m = NOTE_LINE.match(s)
            if gap and notes and not m:
                if s.startswith("http"):  # 網址另起一段，接回上一則
                    notes[-1] += " " + s
                    gap = False
                    continue
                on = False  # 空行後接的不是編號附註：這一塊結束
                continue
            gap = False
            notes.append(m[2] if m else s)
    return out


def marks(o):
    seen = []
    for m in MARK.findall((o.get("body") or "") + (o.get("ednote") or "")):
        m = int(m)
        if m not in seen:
            seen.append(m)
    return seen


def check_notes(site, final_text, draft):
    block, warn = [], []
    fnotes = final_notes(final_text)
    fall = norm(final_text)
    dmap = dict(articles(draft)) if draft else {}
    for key, o in articles(site):
        name = f"〈{o.get('title') or key}〉"
        notes = [str(n) for n in (o.get("notes") or [])]
        seen = marks(o)
        fn = fnotes.get(norm(o.get("title") or ""))
        if fn is not None or notes:
            if fn is not None and len(notes) != len(fn):
                block.append(f"{name}附註：網站 {len(notes)} 則，定稿 {len(fn)} 則")
            for i, n in enumerate(notes, 1):
                if norm(n) and norm(n) not in fall:
                    block.append(f"{name}附註 {i} 在定稿裡找不到：{n[:60]}")
        for m in seen:
            if m < 1 or m > len(notes):
                block.append(f"{name}正文有 [{m}]，附註只有 {len(notes)} 則")
        if notes and not seen:
            warn.append(f"{name}有 {len(notes)} 則附註，正文一個標號都沒有")
        elif notes:
            loose = [i for i in range(1, len(notes) + 1) if i not in seen]
            if loose:
                warn.append(f"{name}附註 {'、'.join(map(str, loose))} 在正文沒有標號")
        for i, n in enumerate(notes, 1):
            hit = INTERNAL.search(n)
            if hit:
                warn.append(f"{name}附註 {i} 像內部用語「{hit[0]}」：{n[:50]}")
        d = dmap.get(key)
        if d is not None:
            dn, ds = len(d.get("notes") or []), marks(d)
            if dn >= 2 and len(notes) * 2 <= dn:
                block.append(f"{name}附註比初稿明顯變少：初稿 {dn} 則，網站 {len(notes)} 則")
            elif len(notes) < dn:
                warn.append(f"{name}附註比初稿少：初稿 {dn} 則，網站 {len(notes)} 則")
            if ds and not seen:
                block.append(f"{name}初稿正文有標號，網站正文一個都沒有")
    return block, warn


def write_progress(path, cell):
    """把 cell 寫進 進度.md 表格「上線」那一行的最後一格。成功回傳 True。"""
    p = Path(path)
    lines = p.read_text("utf-8").splitlines()
    for i, line in enumerate(lines):
        cols = line.split("|")
        if len(cols) >= 6 and cols[1].strip() == "上線":
            cols[-2] = f" {cell} "
            lines[i] = "|".join(cols)
            p.write_text("\n".join(lines) + "\n", "utf-8")
            return True
    return False


def main():
    ap = argparse.ArgumentParser(description="百千報上線前比對（正文、附註）", usage=__doc__)
    ap.add_argument("issue")
    ap.add_argument("finals", nargs="+")
    ap.add_argument("--draft")
    ap.add_argument("--progress", help="進度.md 路徑（預設找定稿同資料夾）")
    if len(sys.argv) < 3:
        print(__doc__)
        return 2
    a = ap.parse_args()
    issue = json.loads(Path(a.issue).read_text("utf-8"))
    final_text = "\n".join(Path(f).read_text("utf-8") for f in a.finals)
    final = norm(final_text)
    draft = json.loads(Path(a.draft).read_text("utf-8")) if a.draft else None
    miss, total = [], 0
    for _, o in articles(issue):
        segs = [o.get("title") or ""] + list(paras(o.get("body")))
        for p in segs:
            if not p.strip():
                continue
            total += 1
            if norm(p) not in final:
                miss.append((o.get("title") or "", p))
    block, warn = check_notes(issue, final_text, draft)
    code = 0
    if miss:
        print(f"【擋】{len(miss)}／{total} 段在定稿裡找不到：")
        for t, p in miss:
            print(f"  〈{t}〉{p[:80]}{'…' if len(p) > 80 else ''}")
        print("把網站現行版寫回定稿（或修正網站），再跑一次。")
        code = 1
    else:
        print(f"正文通過：{total} 段都在定稿裡。")
    if block:
        print(f"【擋】附註 {len(block)} 處：")
        print("\n".join("  " + b for b in block))
        print("附註對不上：先停下回報主編（meta/public notes_check），不照樣上線。")
        code = 1
    else:
        print("附註通過" + ("（含初稿比對）。" if draft else "（沒給初稿，未比初稿）。"))
    if warn:
        print("【提醒】")
        print("\n".join("  " + w for w in warn))
    prog = a.progress or next((str(Path(f).parent / "進度.md") for f in a.finals
                               if (Path(f).parent / "進度.md").exists()), None)
    now = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime("%m-%d %H:%M")
    if code:
        cell = f"check_final 擋（{now}）：" + "、".join(
            ([f"正文 {len(miss)} 段對不上"] if miss else []) + ([f"附註 {len(block)} 處"] if block else []))
    else:
        cell = (f"check_final 通過（{now}）：正文 {total} 段、附註"
                + ("含初稿比對" if draft else "沒比初稿"))
    if warn:
        cell += f"，提醒 {len(warn)} 處"
    if not prog or not Path(prog).exists():
        print("進度卡：沒找到 進度.md，沒寫。")
    elif write_progress(prog, cell):
        print(f"進度卡：已寫入 {prog} 上線一行的檢查欄。")
    else:
        print(f"進度卡：{prog} 裡沒有「上線」那一行，沒寫。")
    return code


if __name__ == "__main__":
    sys.exit(main())
