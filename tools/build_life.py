#!/usr/bin/env python3
"""百千生活回顧：產生 life.html（從小到現在，一張照片一個畫面）。

換順序：改 SHOTS 裡的先後；換大小：改 w（手機上佔螢幕寬度的百分比）。改完在 repo 根目錄跑
  python3 tools/build_life.py
字只用主編自己說過的原話（q），沒有就不放；q 旁邊的 en 是英文版。y 是查得到的年份。
t 是刺青編號，照片滿版、點了進 w/<編號>.html。分享縮圖 w/og/life.jpg、小卡用的方圖 img/life/card.jpg。
"""
import json
from pathlib import Path
from PIL import Image, ImageDraw
from build_works import SITE, HEAD_TAIL, font, open_rgb, paste_fit, save, share_bar, spaced

ROOT = Path(__file__).resolve().parent.parent
SHOTS = [
    dict(f="world/photo/pony.jpg", w=62, a="小時候坐在彈簧馬上"),
    dict(f="world/photo/portrait.jpg", w=68, a="20 歲前後"),
    dict(f="world/photo/press-1.jpg", w=72, a="當記者拍的第一張新聞照片：三名國道收費員被吊在半空", y="2015"),
    dict(f="world/photo/maru-12.jpg", w=76, a="丸丸小時候"),
    dict(f="img/life/sea.jpg", w=80, a="丸丸在海邊", q="他一開始很怕後來有笑", en="He was scared at first, then he smiled."),
    dict(f="world/photo/beard.jpg", w=86, a="長髮大鬍子", q="看起來蠻驚人的吧", en="Pretty startling, right?"),
    dict(t="T013"), dict(t="T020"), dict(t="T008"), dict(t="T017"),
    dict(f="world/photo/charlie-5.jpg", w=86, a="修好的查理"),
    dict(f="img/life/untitled.jpg", w=86, a="畫作"),
]
TITLE, EN = "百千生活回顧", "Looking Back"
URL = SITE + "life.html"
DESC = "侯百千的生活回顧：從小時候到現在，還有中間的刺青。"


def shot(i, s):
    lazy = "" if i == 0 else ' loading="lazy"'
    f = s.get("f") or f"img/gallery/tattoo-{int(s['t'][1:])}.jpg"
    W, H = Image.open(ROOT / f).size
    size = f'width="{W}" height="{H}"'
    if "t" in s:
        return (f'<a class="shot tat" href="w/{s["t"].lower()}.html"><img src="{f}" alt="刺青 {s["t"]}" {size}{lazy}>'
                f'<span class="no">{s["t"]}</span></a>')
    cap = ""
    if "q" in s:
        cap = f'<figcaption><span data-l="zh">「{s["q"]}」</span><span data-l="en">“{s["en"]}”</span></figcaption>'
    elif "y" in s:
        cap = f'<figcaption class="yr">{s["y"]}</figcaption>'
    return f'<figure class="shot" style="--w:{s["w"]};--r:{W / H:.4f}"><img src="{f}" alt="{s["a"]}" {size}{lazy}>{cap}</figure>'


def render_og():
    c = Image.new("RGB", (1200, 630), (245, 242, 237))
    ims = [open_rgb(f) for f in ("world/photo/pony.jpg", "img/gallery/tattoo-13.jpg", "img/life/untitled.jpg")]
    paste_fit(c, ims, (80, 50, 1120, 450))
    d = ImageDraw.Draw(c)
    spaced(d, (600, 485), TITLE, font(44), (26, 26, 26), 8, anchor_center=True)
    spaced(d, (600, 558), "百 Hundred", font(22), (122, 117, 111), 4, anchor_center=True)
    save(c, ROOT / "w/og/life.jpg")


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
.en{display:block;font-family:'Cormorant Garamond',serif;font-size:.85rem;letter-spacing:.3em;margin-right:-.3em;color:var(--grey);text-transform:uppercase}
.shot{min-height:100vh;min-height:100svh;display:flex;flex-direction:column;align-items:center;justify-content:center;padding:3rem 0}
.shot img{display:block;height:auto;width:min(calc(var(--w)*1vw),calc(76vh*var(--r)));width:min(calc(var(--w)*1vw),calc(76svh*var(--r)))}
.shot.first{min-height:0;padding:2.6rem 0 7rem}
.first img{width:min(calc(var(--w)*1vw),calc(62svh*var(--r)))}
figcaption{margin-top:1.7rem;padding:0 1.5rem;font-size:1.02rem;letter-spacing:.1em;color:var(--text);text-align:center}
figcaption.yr,.no{font-family:'Cormorant Garamond',serif;font-size:1.1rem;letter-spacing:.3em;margin-right:-.3em;color:var(--grey);font-variant-numeric:lining-nums}
.tats{padding:3rem 0 2rem}
.tat{min-height:0;padding:0 0 3.6rem;text-decoration:none;justify-content:center}
.tat img{width:100vw;max-height:none}
.tat .no{margin-top:1.2rem;color:var(--ink)}
.tat:hover .no{color:var(--grey)}
.end{padding:0 1.5rem 7rem;margin-top:-1rem}
.share{display:flex;align-items:center;justify-content:center;gap:10px;flex-wrap:wrap}
.sh{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border:1px solid var(--light-grey);border-radius:999px;background:transparent;color:var(--ink);cursor:pointer;transition:border-color .3s}
.sh:hover{border-color:var(--ink)}
.shm{flex-basis:100%;text-align:center;font-size:13px;color:var(--grey);min-height:1.6em}
.sh.bk{text-decoration:none;font-size:13px;letter-spacing:.15em;padding:0 18px;white-space:nowrap}
.bk .e{font-family:'Cormorant Garamond',serif;font-size:14px;letter-spacing:.12em;margin-left:.45em}
.js .shot img,.js figcaption,.js .no{opacity:0;transition:opacity 1.1s ease}
.js .in img,.js .in figcaption,.js .in .no{opacity:1}
.js .in figcaption{transition-delay:.35s}
@media(prefers-reduced-motion:reduce){.js .shot img,.js figcaption,.js .no{opacity:1;transition:none}}
@media(min-width:769px){.tat img{width:auto;max-width:100vw;height:92vh;height:92svh}}
@media(max-width:768px){.back{left:1.5rem}}
"""


def main():
    # 分享鍵、限動鍵的程式沿用作品頁那一份
    page = (ROOT / "w/t013.html").read_text(encoding="utf-8")
    share_js = page[page.index('<script src="../story.js">'):page.index("</body>")].replace("../story.js", "story.js")
    first, rest = SHOTS[0], SHOTS[1:]
    body, run = [shot(0, first).replace('class="shot"', 'class="shot first"')], []
    for i, s in enumerate(rest, 1):
        if "t" in s:
            run.append(shot(i, s))
            continue
        if run:
            body.append('<section class="tats">\n' + "\n".join(run) + "\n</section>")
            run = []
        body.append(shot(i, s))
    if run:
        body.append('<section class="tats">\n' + "\n".join(run) + "\n</section>")
    spec = {"k": "work", "label": TITLE, "imgs": [first["f"]]}
    book = '<a class="sh bk" href="tattoo-booking.html">預約<span class="e">Book</span></a>'
    bar = share_bar(f"{TITLE} — 百 Hundred", URL, "", "hundred-life.jpg", book, spec)
    og = SITE + "w/og/life.jpg"
    html = f"""<!DOCTYPE html>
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
<script>document.documentElement.classList.add('js')</script>
</head>
<body>
<a href="index.html" class="back">&#x2190; Index</a>
<header><h1>{TITLE}</h1><span class="en">{EN}</span></header>
<main>
{chr(10).join(body)}
</main>
<div class="end">{bar}</div>
<script>
(function(){{
  var s = document.querySelectorAll('.shot');
  if(!window.IntersectionObserver){{ s.forEach(function(e){{ e.classList.add('in'); }}); return; }}
  var o = new IntersectionObserver(function(es){{ es.forEach(function(e){{ if(e.isIntersecting){{ e.target.classList.add('in'); o.unobserve(e.target); }} }}); }}, {{threshold:.18}});
  s.forEach(function(e){{ o.observe(e); }});
}})();
</script>
{share_js}</body>
</html>
"""
    (ROOT / "life.html").write_text(html, encoding="utf-8")
    render_og()
    print("life.html", len(SHOTS), "張")


if __name__ == "__main__":
    main()
