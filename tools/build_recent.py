#!/usr/bin/env python3
"""近期作品回顧：產生 recent.html（演出、刺青、畫作、文字四類，主編 2026-12-31 定）。

換作品：改下面四個清單，在 repo 根目錄跑 python3 tools/build_recent.py。只放網站上已經公開的作品，點了進各自原本的頁。
刺青滿版、最大；別人的臉不放（crop 寫 "3/4" 就只留照片下面那段）。畫不寫作品名。文字只放篇名，不節錄、不介紹。
分享縮圖 w/og/recent.jpg。
"""
from pathlib import Path
from PIL import Image, ImageDraw
from build_works import SITE, HEAD_TAIL, font, open_rgb, paste_fit, save, share_bar, spaced

ROOT = Path(__file__).resolve().parent.parent
MAP = "https://www.google.com/maps/search/?api=1&query=25.126875,121.487308"
L = lambda zh, en: f'<span data-l="zh">{zh}</span><span data-l="en">{en}</span>'
LIVE = [
    dict(img="img/recent/20270101.jpg", cls="poster", t=L("元旦清晨，四系統跨年", "New Year's dawn, four sound systems"),
         s=f'DJ IOO<br>{L("1/1（五）04:30", "Fri 1 Jan, 04:30")}　<a href="{MAP}" target="_blank" rel="noopener">{L("關渡", "Guandu")}</a>'),
    dict(video="img/sound/20261122/clip.mp4", img="img/sound/20261122/clip.jpg", href="sound/20261122.html",
         t="亞城國小司令台清晨號", s="DJ IOO<br>2026.11.22"),
]
TATTOO = [("T028", "tattoo-28b.jpg", ""), ("T029", "tattoo-29.jpg", "3/4"), ("T027", "tattoo-27.jpg", "")]
PAINT = ["P392"]
WRITING = [("12月12日", "reportage26-01", "音箱搬到中央"), ("12月8日", "reportage26-02", "囝仔人，有耳無嘴（亞城國小之夢）"),
           ("12月6日", "reportage26-03", "一百二十元的嘉義早餐"), ("11月21日", "reportage26-04", "坂本龍一的奇怪朋友")]
TITLE, EN = "近期作品回顧", "Recent Work"
URL = SITE + "recent.html"
DESC = "侯百千的近期作品：演出、刺青、畫作、文字。"


def dim(f):
    w, h = Image.open(ROOT / f).size
    return f'width="{w}" height="{h}"'


def live(x):
    if "video" in x:
        m = f'<video src="{x["video"]}" poster="{x["img"]}" {dim(x["img"])} muted loop playsinline autoplay preload="metadata"></video>'
    else:
        m = f'<img src="{x["img"]}" alt="" {dim(x["img"])}>'
    body = f'{m}<h3>{x["t"]}</h3><p>{x["s"]}</p>'
    cls = "it live " + x.get("cls", "")
    return f'<a class="{cls.strip()}" href="{x["href"]}">{body}</a>' if "href" in x else f'<div class="{cls.strip()}">{body}</div>'


def tattoo(n, f, crop):
    st = f' style="aspect-ratio:{crop};object-fit:cover;object-position:50% 100%"' if crop else ""
    return f'<a class="it tat" href="w/{n.lower()}.html"><img src="img/gallery/{f}" alt="刺青 {n}" {dim("img/gallery/" + f)}{st} loading="lazy"><span class="no">{n}</span></a>'


def paint(n):
    f = f"img/gallery/paint-{int(n[1:])}.jpg"
    return f'<a class="it" href="w/{n.lower()}.html"><img src="{f}" alt="畫作" {dim(f)} loading="lazy"></a>'


def writing(d, slug, t):
    return f'<a class="li" href="writing/{slug}.html"><i>{d}</i><b>{t}</b><u>→</u></a>'


def sec(zh, en, inner, cls=""):
    return f'<section class="{cls}"><h2>{zh}<span>{en}</span></h2>\n' + "\n".join(inner) + "\n</section>"


def render_og():
    c = Image.new("RGB", (1200, 630), (245, 242, 237))
    a = open_rgb("img/gallery/tattoo-28b.jpg"); a = a.crop((0, 0, a.width, a.width * 4 // 3))
    paste_fit(c, [a, open_rgb("img/gallery/tattoo-27.jpg"), open_rgb("img/gallery/paint-392.jpg")], (80, 50, 1120, 450))
    d = ImageDraw.Draw(c)
    spaced(d, (600, 485), TITLE, font(44), (26, 26, 26), 8, anchor_center=True)
    spaced(d, (600, 558), "百 Hundred", font(22), (122, 117, 111), 4, anchor_center=True)
    save(c, ROOT / "w/og/recent.jpg")


CSS = """
*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
:root{--ink:#1a1a1a;--paper:#f5f2ed;--text:#2a2a2a;--grey:#7a756f;--light-grey:#d4d0cb}
body{background:var(--paper);color:var(--text);font-family:'Noto Serif TC',serif;line-height:1.9;overflow-x:hidden}
::selection{background:var(--ink);color:var(--paper)}
.back{position:absolute;top:1.5rem;left:3rem;z-index:10;font-family:'Cormorant Garamond',serif;font-size:.85rem;line-height:1.6;letter-spacing:.15em;text-transform:uppercase;color:var(--grey);text-decoration:none;transition:color .3s}
.back:hover{color:var(--ink)}
body .lang-btn{position:absolute;color:var(--grey)}
header{padding:6.5rem 1.5rem 0;text-align:center}
h1{font-size:clamp(1.6rem,3.4vw,2.8rem);font-weight:300;letter-spacing:.24em;margin-right:-.24em;color:var(--ink);line-height:1.6}
.en,h2 span{display:block;font-family:'Cormorant Garamond',serif;font-weight:400;font-size:.85rem;letter-spacing:.3em;margin-right:-.3em;color:var(--grey);text-transform:uppercase}
section{padding:5.5rem 0 0;display:flex;flex-direction:column;align-items:center}
h2{font-size:1.2rem;font-weight:300;letter-spacing:.3em;margin-right:-.3em;line-height:1.7;color:var(--ink);text-align:center;margin-bottom:2.2rem}
h2 span{font-size:.78rem;margin-right:0}
.it{display:flex;flex-direction:column;align-items:center;color:inherit;text-decoration:none;text-align:center}
.it+.it{margin-top:4.5rem}
.it img,.it video{display:block;width:min(86vw,560px);height:auto}
.live img,.live video{width:min(70vw,420px)}.live video{width:min(62vw,360px);object-fit:cover}
.poster img{border-radius:3.8%/2.9%}
h3{font-size:1.08rem;font-weight:400;letter-spacing:.08em;margin-top:1.5rem;padding:0 1.5rem;line-height:1.7;color:var(--ink)}
.it p{font-size:.92rem;color:var(--grey);letter-spacing:.04em;margin-top:.2rem}
.it p a{color:inherit;text-underline-offset:.25em;text-decoration-thickness:1px}
.no{font-family:'Cormorant Garamond',serif;font-size:1.1rem;letter-spacing:.3em;margin:1.2rem -.3em 0 0;color:var(--ink);font-variant-numeric:lining-nums}
.tat img{width:100vw}
.tat+.tat{margin-top:3.6rem}
.li{display:grid;grid-template-columns:5.4rem 1fr auto;gap:.6rem;align-items:baseline;width:min(86vw,560px);padding:1.15rem 0;border-bottom:1px solid var(--light-grey);color:var(--ink);text-decoration:none}
h2+.li{border-top:1px solid var(--light-grey)}
.li i,.li u{font-style:normal;text-decoration:none;font-size:.85rem;color:var(--grey)}.li b{font-weight:400;font-size:1rem;line-height:1.7}
.end{padding:5rem 1.5rem 7rem}
.share{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
.sh{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border:1px solid var(--light-grey);border-radius:999px;background:transparent;color:var(--ink);cursor:pointer;transition:border-color .3s}
.sh:hover{border-color:var(--ink)}
.shm{flex-basis:100%;text-align:center;font-size:13px;color:var(--grey);min-height:1.6em}
.sh.bk{text-decoration:none;font-size:13px;letter-spacing:.15em;padding:0 18px;white-space:nowrap}
.bk .e{font-family:'Cormorant Garamond',serif;font-size:14px;letter-spacing:.12em;margin-left:.45em}
@media(min-width:769px){.tat img{width:auto;max-width:100vw;height:92vh;height:92svh}}
@media(max-width:768px){.back{left:1.5rem}}
"""


def main():
    page = (ROOT / "w/t013.html").read_text(encoding="utf-8")  # 分享鍵、限動鍵的程式沿用作品頁那一份
    share_js = page[page.index('<script src="../story.js">'):page.index("</body>")].replace("../story.js", "story.js")
    spec = {"k": "work", "label": TITLE, "imgs": ["img/gallery/tattoo-28b.jpg"]}
    book = '<a class="sh bk" href="tattoo-booking.html">預約<span class="e">Book</span></a>'
    bar = share_bar(f"{TITLE} — 百 Hundred", URL, "", "hundred-recent.jpg", book, spec)
    og = SITE + "w/og/recent.jpg"
    body = "\n".join([sec("演出", "Live", map(live, LIVE)), sec("刺青", "Tattoo", (tattoo(*x) for x in TATTOO)),
                      sec("畫作", "Painting", map(paint, PAINT)), sec("文字", "Writing", (writing(*x) for x in WRITING))])
    (ROOT / "recent.html").write_text(f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<script src="lang.js"></script>
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{TITLE} — 百 Hundred</title>
<meta name="description" content="{DESC}">
<link rel="canonical" href="{URL}">
<meta property="og:title" content="{TITLE} — 百 Hundred">
<meta property="og:description" content="{DESC}">
<meta property="og:type" content="website">
<meta property="og:url" content="{URL}">
<meta property="og:image" content="{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{TITLE}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{og}">
{HEAD_TAIL.replace("../", "")}
<style>{CSS}</style>
</head>
<body>
<a href="index.html" class="back">&#x2190; Index</a>
<header><h1>{TITLE}</h1><span class="en">{EN}</span></header>
<main>
{body}
</main>
<div class="end">{bar}</div>
{share_js}</body>
</html>
""", encoding="utf-8")
    render_og()
    print("recent.html")


if __name__ == "__main__":
    main()
