#!/usr/bin/env python3
"""《百千報》英文版的百千欄：書櫃裡有英文的，題名、內文、圖說換成書櫃的英文（主編 2026-12-26「也換掉」）。

build_news_pages.py 每次開頭會自己跑，不用另外做事。英文從 world/books/own-en.json（中文題名 → 英文題名、代號、書名）
和 world/books/works-en.json 讀，寫進 news/issues/<期>-en.json；書櫃的英文改了，重跑就跟著改。
書櫃裡沒有英文的照舊：放中文原文，頁面自動加一句說明。中文版不動。
"""
import json, re
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
ISSUES = ROOT / "news" / "issues"
CJK = re.compile(r"[\u3400-\u9fff]")

# 書櫃那邊沒有的附註與歌單連結字
NOTES = {
    "連結": ["The film in this piece is Aftersun (2022) by Charlotte Wells, about a summer holiday that a father and daughter spend together."],
    "新說詩・地址：（   ）": [
        "The home that was sent back: 03:11 | South African customs declarations wrongly list \"Taiwan, China\". What was used is the image of \"an address being put somewhere else\", it is not a retelling of the event.",
        "The river carried on to the scales, and what each bank says about the things in the river: 01:15 | Thailand investigates mines on the Myanmar border and a river running muddy. What was used is the question \"where do the things in the river come from\". For the same story see issue 40 of The Hundred, \"Chillies in Chiang Rai, 13 baht a kilo\": https://houiooiooo.github.io/hundred/news/p/20261210-0333-en.html",
        "The flower floating on the scales: 03:11 | Treasures of the Toledo Museum of Art come to Taiwan, with a giant Monet water lily painting on show. What was used is the \"water lily\".",
        "The driver who stamps the date on the back of his hand: 05:06 | New Taipei's mobile library truck enters service, touring six districts on the north coast: https://www.cna.com.tw/news/aloc/202612090240.aspx . What was used is the \"moving books\"; the returning of the book is fiction.",
        "The two seasons inside and outside the book: 02:09 | AFP's analysis of the November heat, included in the list. What was used is \"a heat that isn't like November\", the figures in the list are not quoted.",
        "The tap that spits out a door number: 08:15 | Kyiv's water supply and sewage systems damaged. What was used is \"no more water from the tap\".",
        "The returned item that comes to the door again, waiting for somebody to sign for it: 06:12 | US Supreme Court hears case on third-country deportation policy: https://www.reuters.com/video/watch/idRW439809122026RP1/ . What was used is \"being sent back\" and \"who takes them in\", the people and the story are all fiction."],
}
AUDIO = {"囝仔人，有耳無嘴（亞城國小之夢）": {
    "title": "DJ IOO, Dawn Mix, Yacheng Elementary School Platform (re-recorded)",
    "caption": "A new recording of DJ IOO's early morning set, the track list is almost the same as on the day.",
    "href_label": "Dawn mix on the platform at Yacheng Elementary School, track list"}}


class Blocks(HTMLParser):
    """書櫃的 HTML → 《百千報》期數檔的純文字段落。"""
    def __init__(self, o):
        super().__init__(convert_charrefs=True)
        self.o, self.body, self.notes, self.target, self.buf, self.cap, self.at = o, [], [], "", "", None, None
        f = o.get("figure") or []
        self.figs = f if isinstance(f, list) else [f]

    def find(self, L, src):
        n = src.rsplit("/", 1)[-1]
        return next((i for i, x in enumerate(L, 1) if x.get("src", "").endswith("/" + n)), None)

    def handle_starttag(self, t, a):
        a = dict(a)
        if t in ("p", "h3", "h4", "li", "figcaption") or (t == "div" and a.get("class") in ("target", "nt")):
            self.buf = ""
        if t == "br":
            self.buf += "\n"
        elif t == "sup":
            self.buf += "["
        elif t == "img":
            i = self.find(self.figs, a["src"])
            if not i:
                raise ValueError("圖對不上 " + a["src"])
            self.body.append(f"【圖{i}】"); self.cap = self.figs[i - 1]; self.cap["alt"] = a.get("alt", "")
        elif t == "audio":
            i = self.find(self.o["sounds"], a["src"])
            self.body.append(f"【音{i}】"); self.cap = self.o["sounds"][i - 1]; self.cap["title"] = a.get("title", "")
        elif t == "iframe":
            self.body.append("【播放器】"); self.cap = {}
        if t == "div":
            self.at = a.get("class")

    def handle_data(self, d):
        self.buf += d

    def handle_endtag(self, t):
        s = self.buf.strip()
        if t == "sup":
            self.buf += "]"
        elif t in ("p", "h3", "h4"):
            if s and not s.startswith("Also published in"):
                self.body.append({"h3": "## ", "h4": "### "}.get(t, "") + s)
            self.buf = ""
        elif t == "li":
            self.notes.append(s)
        elif t == "figcaption" and self.cap is not None:
            self.cap["caption"] = s; self.cap = None
        elif t == "div" and self.at == "target":
            self.target, self.at = s, None


def fill(o, OWN, P):
    """o 是期數檔的一篇；換好回傳 True，沒有英文回傳 False。"""
    zh = o.get("own_en") or o.get("title")
    hit = OWN.get(zh)
    if not hit or hit[1] not in P:
        return False
    title, slug, book = hit[:3]
    b = Blocks(o)
    b.feed(P[slug]["h"]); b.close()
    want = set(re.findall(r"(?m)^【[^】]+】$", o.get("body") or "")); got = {x for x in b.body if x.startswith("【")}
    if want != got:
        raise ValueError(f"{zh}：圖或錄音對不上 {want ^ got}")
    o["title"], o["body"], o["own_en"] = title, "\n\n".join(b.body), zh
    if o.get("target"):
        o["target"] = b.target
    if o.get("notes"):
        n = NOTES.get(zh) or b.notes
        if len(n) != len(o["notes"]):
            raise ValueError(f"{zh}：附註則數不同")
        o["notes"] = n
    if o.get("audio"):
        o["audio"].update(AUDIO[zh])
    if o.get("source"):
        o["source"]["title"] = "Hou Bai-Cian" + (f", {book}" if book else "")
    o.pop("untranslated", None)
    left = [k for k, v in o.items() if k not in ("own_en",) and CJK.search(re.sub(r"【[^】]+】|https?://\S+", "", json.dumps(v, ensure_ascii=False)))]
    if left:
        print(f"【看】{zh} 還有中文字：{left}")
    return True


def main():
    own, works = (ROOT / "world" / "books" / f for f in ("own-en.json", "works-en.json"))
    if not own.exists() or not works.exists():
        return
    OWN, P = json.loads(own.read_text("utf-8")), json.loads(works.read_text("utf-8"))["p"]
    ix = json.loads((ISSUES / "index.json").read_text("utf-8")); done, no, touched = 0, [], False
    for f in sorted(ISSUES.glob("*-en.json")):
        x = json.loads(f.read_text("utf-8")); was = json.dumps(x, ensure_ascii=False); sp = x.get("special")
        for o in list(x.values()):
            if not isinstance(o, dict) or not (o.get("untranslated") or o.get("own_en")):
                continue
            old = o.get("title")
            if fill(o, OWN, P):
                done += 1
                if x.get("title") == old:
                    x["title"] = o["title"]
            else:
                no.append(f"{f.stem}〈{old}〉")
        if sp in OWN:
            x["special"] = OWN[sp][0]
        if json.dumps(x, ensure_ascii=False) != was:
            f.write_text(json.dumps(x, ensure_ascii=False, indent=1) + "\n", "utf-8")
        for m in ix["issues"]:
            if m["id"] == f.stem:
                for k in ("title", "special"):
                    if m.get(k) and x.get(k) and CJK.search(m[k]):
                        m[k] = x[k]; touched = True
    if touched:
        (ISSUES / "index.json").write_text(json.dumps(ix, ensure_ascii=False, separators=(",", ":")), "utf-8")
    print(f"百千欄英文：換好 {done} 篇；沒有英文、照放中文 {len(no)} 篇：" + "、".join(no))


if __name__ == "__main__":
    main()
