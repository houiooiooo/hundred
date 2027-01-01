#!/usr/bin/env python3
"""全站搜尋索引（2026-12-09 主編同意）：產生 search.json 給 search.html 用。

從已生成的頁面抽文字，不重做各頁的邏輯：
- 百千報：news/a/*.html（每篇單篇頁；英文版略過）
- 文字：根目錄有作品段落（piece）的頁面，每段一筆
- 聲音：sound/*.html，每頁一筆
- 記者侯百千：reporter.html 整頁一筆，內文是報導標題（2026-12-24）
build_news_pages.py 結束時會自動呼叫，也可單獨跑：python3 tools/build_search.py
"""
import json
import re
from html import unescape
from html.parser import HTMLParser
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SKIP_TAGS = {"script", "style", "svg", "button", "noscript", "template", "figcaption"}  # 圖說不進索引（多為重複的聲明）


class Text(HTMLParser):
    def __init__(self):
        super().__init__()
        self.out, self.skip = [], 0

    def handle_starttag(self, tag, attrs):
        if tag in SKIP_TAGS:
            self.skip += 1
        elif tag in ("p", "br", "div", "h1", "h2", "h3", "li", "figcaption"):
            self.out.append("\n")

    def handle_endtag(self, tag):
        if tag in SKIP_TAGS and self.skip:
            self.skip -= 1

    def handle_data(self, data):
        if not self.skip:
            self.out.append(data)


def text(html):
    t = Text()
    t.feed(html)
    s = "".join(t.out)
    return re.sub(r"[ \t　]+", " ", re.sub(r"\s*\n\s*", "\n", s)).strip()


def first(pat, s):
    m = re.search(pat, s, re.S)
    return unescape(re.sub(r"<[^>]+>", "", m.group(1))).strip() if m else ""


def news():
    out = []
    for p in sorted((ROOT / "news" / "a").glob("*.html"), reverse=True):
        if "-en" in p.stem:
            continue
        s = p.read_text("utf-8")
        main = re.search(r"<main>(.*)</main>", s, re.S)
        if not main:
            continue
        m = main.group(1)
        title = first(r"<h1[^>]*>(.*?)</h1>", m)
        tag = " ".join(x for x in (first(r'<div class="tag"><b>(.*?)</b>', m), first(r'<div class="tag"><b>.*?</b><span>(.*?)</span>', m)) if x)
        crumb = first(r'<div class="crumb">(.*?)</div>', m)
        body = m.split('<div class="body">', 1)[-1] if '<div class="body">' in m else m
        body = first(r'<p class="oneb">(.*?)</p>', m) + "\n" + body  # 作品欄的作者、年份在正文上面，一起進索引
        body = re.sub(r'<p class="svc">.*?</p>', "", body)  # 服務小連結不進搜尋內文（2026-12-16）
        body = re.sub(r'<a class="wl".*?</a>|・<a href="[./]*world/">百千世界</a>', "", body, flags=re.S)  # 到百千世界的連結也不進（2026-12-23），不然搜「百千世界」每篇都中
        body = re.sub(r'<details class="toc">.*?</details>', "", body, flags=re.S)  # 當期目錄也不進，不然搜一篇會連同期的都中
        out.append({"k": "news", "t": title, "s": tag, "d": crumb, "u": f"news/a/{p.name}", "x": text(body)})
    return out


def writing():
    """文字作品：每篇一頁 writing/<代號>.html（2026-12-16 起，資料在 writing/data/*.json，見 tools/build_writing.py）"""
    out = []
    for p in sorted((ROOT / "writing" / "data").glob("*.json")):
        col = json.loads(p.read_text("utf-8"))
        for x in col["pieces"]:
            out.append({"k": "writing", "t": unescape(x["title"]), "s": col["name"], "d": x["date"],
                        "u": f"writing/{x['slug']}.html", "x": text(x["body"])})
    return out


def sound():
    out = []
    for p in sorted((ROOT / "sound").glob("*.html"), reverse=True):
        s = p.read_text("utf-8")
        title = first(r"<title>(.*?)</title>", s).split("｜")[0]
        body = re.search(r"<body[^>]*>(.*)</body>", s, re.S)
        out.append({"k": "sound", "t": title, "s": "DJ IOO", "d": "", "u": f"sound/{p.name}", "x": text(body.group(1) if body else s)})
    return out


def reporter():
    """記者侯百千：由私人 repo 的 research/hou-baician/reporter/web/build.py 產生"""
    p = ROOT / "reporter.html"
    if not p.exists():
        return []
    s = p.read_text("utf-8")
    intro = re.search(r'<div class="w intro">(.*?)<nav', s, re.S).group(1)
    titles = re.findall(r'<span class="ti">(.*?)</span></a>', s, re.S)
    return [{"k": "writing", "t": "記者侯百千", "s": "報導與照片", "d": "2015–2019", "u": "reporter.html",
             "x": text(intro + "".join(f"<p>{t}</p>" for t in titles))}]


def main():
    items = news() + writing() + reporter() + sound()
    (ROOT / "search.json").write_text(json.dumps(items, ensure_ascii=False, separators=(",", ":")), "utf-8")
    kb = (ROOT / "search.json").stat().st_size // 1024
    print(f"搜尋索引 {len(items)} 筆（百千報 {sum(i['k']=='news' for i in items)}、文字 {sum(i['k']=='writing' for i in items)}、聲音 {sum(i['k']=='sound' for i in items)}），{kb} KB")


if __name__ == "__main__":
    main()
