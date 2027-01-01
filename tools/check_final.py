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

三、圖影音（2026-12-19 主編同意加：第 049 期音樂欄只有 Apple Music 連結、網站上沒有能聽的東西，上線檢查沒擋下）：
  【擋】日刊與特輯每一欄（〈百千〉不算）至少要有一份網站上看得到、聽得到的圖影音：圖、影片播放器、
        Spotify、Bandcamp、SoundCloud、Mixcloud 或本站錄音；附註裡的外部連結不算。
  【擋】音樂欄至少要有一個能在網站播放的聲音：Spotify、官方 YouTube 播放器、Bandcamp 或 SoundCloud；
        只有 Apple Music 等外部連結不算。
  夜刊不查這一項。判斷方式跟網站產生器 tools/build_news_pages.py 一樣：網址格式不對、網站不會畫出來的，也算沒有。

四、標語（2026-12-24 主編定：每期一個詞，整期的大標，JSON 的 opening）：
  【擋】定稿有「標語：」那一行，跟網站的 opening 不一樣。
  【提醒】網站有標語、定稿沒有那一行（2026-12-24 以前的定稿都沒有）。

五、百千欄（2026-12-25 主編同意加：第 055 期〈材料・垃圾車〉在 11/18 特輯刊過，上線前沒擋下）：
  【擋】百千欄的正文跟以前任何一期、特輯、夜刊刊過的重複。比法在 check_issue.py 的 own_dupes。

有【擋】時結束碼是 1，否則 0。只讀檔案，不改任何東西，不上網。
"""
import argparse
import json
import re
import sys
from pathlib import Path

HEAD = re.compile(r"^(背景|編者附註|編按)｜")
MARK = re.compile(r"\[(\d{1,2})\]")
NOTE_LINE = re.compile(r"^\s*(\d{1,2})[.．、]\s*(.*)$")
KEYS = ["news", "main", "lesson", "tattoo", "music", "own", "craft", "lit", "far", "now", "astro", "work"]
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
        if re.fullmatch(r"【[圖音影]\d{1,2}】|【播放器】|【空】", p):  # 放圖、播放器的位置標記，不是正文（2026-12-14 第 44 期起）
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


def _bnp():
    """網站產生器（同一個資料夾），用它的判斷式看一份圖影音網站會不會真的畫出來。"""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import build_news_pages
    return build_news_pages


def media_of(o):
    """一篇在網站上真的會出現的圖影音：[(種類, 是不是聲音)]。"""
    b = _bnp()
    out = []
    if isinstance(o.get("media"), dict):  # 停留欄
        return [(o["media"].get("type") or "作品", o["media"].get("type") == "音樂")] if b.work_media(o) else []
    figs = o.get("figure") or []
    for f in (figs if isinstance(figs, list) else [figs]):
        if b.fig_html(f):
            out.append(("圖", False))
    vid = o.get("video") or {}
    e = vid.get("embed") or "" if isinstance(vid, dict) else ""
    if re.match(r"^https://(www\.nfb\.ca|www\.youtube-nocookie\.com|player\.vimeo\.com)/", e):
        out.append(("影片", "youtube-nocookie.com" in e))
    for sp in b.spotify_list(o):
        if b.spotify_html(sp):
            out.append(("Spotify", True))
    for key, fn in (("bandcamp", b.bandcamp_html), ("soundcloud", b.soundcloud_html)):
        v = o.get(key) or []
        for it in (v if isinstance(v, list) else [v]):
            if fn(it):
                out.append((key, True))
    if isinstance(o.get("audio"), dict) and b.audio_html(o["audio"]):
        out.append(("Mixcloud", False))
    for a in o.get("sounds") or []:
        if b.sound_html(a):
            out.append(("錄音", False))
    return out


def check_media(doc):
    """日刊、特輯：每欄（百千除外）至少一份圖影音；音樂欄至少一個能播的聲音。夜刊不查。"""
    if isinstance(doc.get("data"), dict):
        doc = doc["data"]
    if doc.get("items") is not None or doc.get("edition") == "night":
        return []
    block = []
    for key, o in articles(doc):
        if key == "own":
            continue
        name = f"〈{o.get('title') or key}〉"
        if key == "work" and not str((o.get("media") or {}).get("credit") or "").strip():
            block.append(f"{name}（停留）沒有授權與署名（media.credit）")
        got = media_of(o)
        if not got:
            block.append(f"{name}（{key}）網站上沒有任何圖影音：要補一張圖、一支影片播放器或一個聲音播放器，附註裡的連結不算")
        elif key == "music" and not any(snd for _, snd in got):
            block.append(f"{name}（音樂）沒有能在網站播放的聲音：要補 Spotify、官方 YouTube、Bandcamp 或 SoundCloud，只有外部連結不算")
    return block


def check_own(doc, stem):
    """百千欄正文跟刊過的重複就擋（跟 check_issue.py 同一段程式）。"""
    sys.path.insert(0, str(Path(__file__).resolve().parent))
    import check_issue
    return check_issue.own_dupes(doc, stem)


def check_word(doc, text):
    """標語：定稿最上面「標語：〇〇」要跟網站的 opening 一樣。"""
    if isinstance(doc.get("data"), dict):
        doc = doc["data"]
    site = (doc.get("opening") or "").strip()
    m = re.search(r"^[ \t>*-]*標語[ \t*]*[：:][ \t*]*([^\n]*)$", text, re.M)
    if not m:
        return [], [f"定稿沒有「標語：」那一行，網站是「{site}」"] if site else []
    want = m[1].strip().strip("*").strip()
    return ([] if site == want else [f"標語：網站「{site}」，定稿「{want}」"]), []


def main():
    ap = argparse.ArgumentParser(description="百千報上線前比對（正文、附註）", usage=__doc__)
    ap.add_argument("issue")
    ap.add_argument("finals", nargs="+")
    ap.add_argument("--draft")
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
    for key, o in articles(issue):  # 停留欄的作者、年份、署名也要跟定稿一樣
        if key == "work":
            for k, v in (("作者", o.get("artist")), ("年份", o.get("year")), ("授權與署名", (o.get("media") or {}).get("credit"))):
                if norm(str(v or "")) not in final:
                    warn.append(f"〈{o.get('title')}〉的{k}在定稿裡找不到：{v}")
    wblock, wwarn = check_word(issue, final_text)
    warn += wwarn
    if wblock:
        print("【擋】" + wblock[0])
        code = 1
    mblock = check_media(issue)
    if mblock:
        print(f"【擋】圖影音 {len(mblock)} 處：")
        print("\n".join("  " + b for b in mblock))
        print("補好圖影音再上線。")
        code = 1
    elif not (issue.get("items") is not None or issue.get("edition") == "night"):
        print("圖影音通過：每欄都有，音樂欄有能播的聲音。")
    oblock = check_own(issue, Path(a.issue).stem)
    if oblock:
        print("【擋】百千欄重複：")
        print("\n".join("  " + b for b in oblock))
        code = 1
    elif any(k == "own" for k, _ in articles(issue)):
        print("百千欄通過：正文沒刊過。")
    if warn:
        print("【提醒】")
        print("\n".join("  " + w for w in warn))
    return code


if __name__ == "__main__":
    sys.exit(main())
