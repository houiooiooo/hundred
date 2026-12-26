#!/usr/bin/env python3
"""文字作品單頁：每一篇一頁 writing/<代號>.html，附分享鍵與 IG 限動鍵（2026-12-16 侯百千說「把所有作品都做單頁吧，還是分享鍵與限動分享鍵，以後的作品也是」）。

資料：writing/data/<合集>.json（合集頁網址、名稱、每篇的代號、日期、標題、全文 HTML）。
產出：
  writing/<代號>.html           單篇頁（全文＋分享鍵＋限動鍵＋同合集上一篇／下一篇）
  writing/og/<代號>.jpg         分享縮圖 1200×630
  （IG 限動直式圖不存檔：限動鍵按下去由手機上的 story.js 照 render("s") 的版面現做，主編 2026-12-24「照這樣改」）
  合集頁（archive-*.html 等）    <!-- pieces:start --> 與 <!-- pieces:end --> 之間改寫成連到單篇頁的清單
另外替已經是單頁的《初》兩版與〈腦內的聲音01〉補上分享鍵、限動鍵與縮圖（EXTRA）。

上新作品：在對應的 data json 的 pieces 最前面（新的在上）加一筆，slug 用還沒用過的下一個號碼（所有合集一起看，搬走的號碼也不重用），
然後跑 python3 tools/build_writing.py；再跑 python3 tools/build_search.py 更新搜尋。
代號（slug）就是網址，發出去就不改；換合集也不改，所以 material-56 可以住在「他」裡（主編 2026-12-26「這個分類就滾動調整」）。
搬一篇到別的合集：python3 tools/move_piece.py <代號> <合集> [小標]，不要手動改。
百千世界的書用代號找文章（world/js/books.js 的 piece()），順序怎麼變都不影響。
data json 有 "order"（"date" 或 "group-date"）的合集，這支程式會照日期排好、寫回 data；沒有的照 data 裡的順序。
沒有日期的文章，"date" 留空、用 "sort"（例如 "5月25日"）排位置，頁面上不印。
"date" 裡有字型畫不出來的字時，用 "og_date" 指定分享縮圖上印什麼，留空就不印；頁面照印 "date"。
「houiooiooo 與他的 DJ 朋友」（dj-*）的 "date" 一律留空，不寫是哪位 DJ（主編 2026-12-26「這些dj名表世界都不要顯示」「網站也拿掉」）；
名字只留在私人 repo 的 research/hou-baician/archive/dj-names.json。這裡或 world/books/works-en.json 又出現名字，這支程式會停下來。
找不到中文字型（fonts-noto-cjk）時不產生圖片、印警告；頁面照樣產生。
"""
import glob, html, json, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "writing"
DATA = OUT / "data"
SITE = "https://houiooiooo.github.io/hundred/"
PAPER, INK, TEXT, GREY, LIGHT = "#f5f2ed", "#1a1a1a", "#2a2a2a", "#7a756f", "#d4d0cb"

# 已經是單頁的作品：補分享鍵（檔名, 代號, 標題, 屬於哪裡, 日期）
EXTRA = [
    ("writing-chu.html", "chu", "初", "劇場作品", "2020.09.05–06"),
    ("writing-chu-1203.html", "chu-1203", "關於一齣叫做《初》的戲再次演出", "劇場作品", "2020.12.05"),
    ("writing-naonei.html", "naonei", "腦內的聲音01", "作品集", "2016.05.19"),
    ("writing-suanwu.html", "suanwu", "酸屋記", "作品集", "2019.08"),
]

SHARE_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/></svg>'
STORY_SVG = '<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.4"/><path d="M12 8v8M8 12h8"/></svg>'

SHARE_CSS = (".share{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:4rem;flex-wrap:wrap}"
             ".sh{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border:1px solid var(--light-grey);border-radius:999px;background:transparent;color:var(--ink);cursor:pointer;transition:border-color .3s}"
             ".sh:hover{border-color:var(--ink)}.shm{flex-basis:100%;text-align:center;font-size:13px;color:var(--grey);min-height:1.6em}")

SHARE_JS = """<script>
document.addEventListener('click', async function(e){
  var b = e.target.closest && e.target.closest('button.sh:not(.ig)'); if(!b) return;
  var t=b.dataset.t,u=b.dataset.u,m=b.parentNode.querySelector('.shm');
  if(navigator.share){try{await navigator.share({title:t,text:t,url:u});return;}catch(err){if(err&&err.name==='AbortError')return;}}
  try{await navigator.clipboard.writeText(t+' '+u);m.textContent='已複製連結';}
  catch(err){window.prompt('複製這個連結',u);}
  setTimeout(function(){m.textContent='';},2500);
});
(function(){
  var cache = {};
  /* 限動圖在手機上現做（story.js），畫什麼寫在按鈕的 data-story */
  function key(b){ return b.dataset.story || b.dataset.img; }
  function load(b){ var k = key(b); if(!cache[k]) cache[k] = (b.dataset.story && window.hundredStoryBlob ? window.hundredStoryBlob(JSON.parse(b.dataset.story)) : fetch(b.dataset.img).then(function(r){ if(!r.ok) throw 0; return r.blob(); })).then(function(bl){ cache[k+'#b'] = bl; return bl; }).catch(function(e){ delete cache[k]; throw e; }); return cache[k]; }
  window.hundredStoryPreload = function(root){ (root||document).querySelectorAll('button.ig').forEach(function(b){ if(key(b)) load(b).catch(function(){}); }); };
  document.addEventListener('click', function(e){
    var b = e.target.closest && e.target.closest('button.ig'); if(!b) return;
    var u = b.dataset.u, src = key(b), name = b.dataset.name || 'hundred-story.jpg';
    var m = b.parentNode.querySelector('.shm');
    var say = function(t){ if(m){ m.textContent = t; clearTimeout(m._t); m._t = setTimeout(function(){ m.textContent=''; }, 6000); } };
    try{ navigator.clipboard.writeText(u); }catch(err){}
    var blob = cache[src+'#b'];
    if(!blob){ say('圖片準備中，請再按一次'); load(b).then(function(){ say('準備好了，再按一次'); }).catch(function(){ say('圖片載入失敗'); }); return; }
    var file = new File([blob], name, {type:'image/jpeg'});
    if(navigator.canShare && navigator.canShare({files:[file]})){
      say('網址已複製：選 Instagram →「限時動態」，再加「連結」貼紙貼上');
      navigator.share({files:[file]}).catch(function(err){ if(!err || err.name !== 'AbortError') say('沒分享出去，可以再試一次'); });
    } else {
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; document.body.appendChild(a); a.click(); a.remove();
      say('已下載限動圖，網址也複製好了');
    }
  });
})();
</script>
<script>hundredStoryPreload();</script>"""

HEAD_COMMON = ('<link rel="preconnect" href="https://fonts.googleapis.com">\n'
               '<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@300;400;500&family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&display=swap" rel="stylesheet">\n')
ICONS = '<link rel="icon" href="{p}favicon.ico" sizes="any"><link rel="icon" type="image/png" href="{p}icon-192.png"><link rel="apple-touch-icon" href="{p}apple-touch-icon.png">\n'
GTAG = "<script async src=\"https://www.googletagmanager.com/gtag/js?id=G-SGQ2CTBMT4\"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-SGQ2CTBMT4');</script>\n"

PIECE_CSS = """*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
:root{--paper:#f5f2ed;--ink:#1a1a1a;--text:#2a2a2a;--grey:#7a756f;--light-grey:#d4d0cb;}
body{background:var(--paper);color:var(--text);font-family:'Noto Serif TC',serif;font-weight:400;line-height:1.9;overflow-x:hidden;}
::selection{background:var(--ink);color:var(--paper)}
.back{position:fixed;top:1.5rem;left:3rem;z-index:100;font-family:'Cormorant Garamond',serif;font-size:.85rem;letter-spacing:.15em;text-transform:uppercase;color:var(--grey);text-decoration:none;transition:color .3s;}
.back:hover{color:var(--ink)}
.page{max-width:780px;margin:0 auto;padding:8rem 3rem 8rem;}
.head{margin-bottom:3rem}
.col{font-size:.8rem;letter-spacing:.2em;color:var(--grey);text-decoration:none}
.col:hover{color:var(--ink)}
.title{font-size:clamp(1.5rem,3.2vw,2.1rem);font-weight:300;letter-spacing:.12em;color:var(--ink);line-height:1.5;margin:.8rem 0 .4rem}
.title .series-note{font-size:.8rem;color:var(--light-grey);letter-spacing:.1em;margin-left:.8rem;font-style:italic;font-family:'Cormorant Garamond',serif}
.date{font-family:'Cormorant Garamond',serif;font-size:.85rem;letter-spacing:.15em;color:var(--grey)}
.divider{width:100%;height:1px;background:var(--ink);margin-bottom:3rem}
.body{font-size:1.05rem;line-height:2.3;color:var(--text);text-align:justify;max-width:680px;overflow-wrap:anywhere}
.body p{margin-bottom:1.3em}
.body p:last-child{margin-bottom:0}
.body .date-mark{font-family:'Cormorant Garamond',serif;font-size:.8rem;letter-spacing:.15em;color:var(--light-grey);display:block;margin:2rem 0 .8rem}
.body .date-mark:first-child{margin-top:0}
.body figure.work{margin:18px 0}
.body figure.work img{display:block;width:100%;height:auto;border-radius:4px}
.body figure.work figcaption{font-size:12px;opacity:.7;margin-top:6px;line-height:1.7}
.body figure.snd audio{display:block;width:100%}
.body .target{font-size:.9rem;color:var(--grey);margin-bottom:1.6em}
.body aside.pre{font-size:.92rem;line-height:2;color:var(--grey);border-left:1px solid var(--light-grey);padding-left:1rem;margin:0 0 1.6em}
.body aside.pre .pret,.body aside.bg .bgt,.body .notes .nt{font-size:.8rem;letter-spacing:.1em;color:var(--grey);margin-bottom:.4em}
.body aside.bg{margin:2em 0;padding-top:1.2em;border-top:1px solid var(--light-grey);font-size:.98rem}
.body sup.fn{font-size:.65em;color:var(--grey);margin-left:1px}
.body .notes{margin:2em 0 1.6em;padding-top:1rem;border-top:1px solid var(--light-grey);font-size:.82rem;line-height:1.9;color:var(--grey);text-align:left;word-break:break-all}
.body .notes li{margin:0 0 .5rem 1.2rem}
.body .notes a{color:var(--grey)}
""" + SHARE_CSS + """
.page-nav{display:flex;justify-content:space-between;gap:1.5rem;margin-top:4rem;padding-top:2rem;border-top:1px solid var(--light-grey);font-size:.85rem;letter-spacing:.05em}
.page-nav a{color:var(--grey);text-decoration:none;transition:color .3s;max-width:48%}
.page-nav a:hover{color:var(--ink)}
.page-nav .nx{margin-left:auto;text-align:right}
@media(max-width:768px){.back{left:1.5rem}.page{padding:6rem 1.5rem 6rem}.body{font-size:1rem}}
"""


def esc(s):
    return html.escape(s, quote=True)


def plain(h):
    t = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", h, flags=re.S)
    t = re.sub(r"<sup[^>]*>.*?</sup>", "", t, flags=re.S)
    t = re.sub(r"<[^>]+>", " ", t)
    return re.sub(r"\s+", " ", html.unescape(t)).strip()


def rel_up(h):
    """全文裡站內的相對連結（news/…、img/…）在 writing/ 底下要多一層 ../"""
    return re.sub(r'(\s(?:src|href)=")(?!https?:|#|mailto:|data:|/|\.\./)', r"\1../", h)


def share_block(title, url, spec, name):
    """spec：交給 story.js 在手機上畫限動圖的資料（篇名、合集、日期、圖），圖片路徑相對於那一頁。"""
    st = esc(json.dumps(spec, ensure_ascii=False, separators=(",", ":")))
    return (f'<div class="share"><button type="button" class="sh" data-t="{esc(title)} — 百 Hundred" data-u="{url}" aria-label="分享" title="分享">{SHARE_SVG}</button>'
            f'<button type="button" class="sh ig" data-u="{url}" data-story="{st}" data-name="hundred-{name}.jpg" aria-label="分享到 IG 限動" title="分享到 IG 限動">{STORY_SVG}</button>'
            '<span class="shm"></span></div>')


def story(title, where, date, pic=None):
    d = {"k": "writing", "title": title, "where": where, "date": date}
    if pic:
        d["pic"] = pic
    return d


def og_meta(title, desc, url, img_url, alt):
    return (f'<meta property="og:title" content="{esc(title)}">\n<meta property="og:description" content="{esc(desc)}">\n'
            f'<meta property="og:type" content="article">\n<meta property="og:url" content="{url}">\n'
            f'<meta property="og:image" content="{img_url}">\n<meta property="og:image:width" content="1200">\n<meta property="og:image:height" content="630">\n'
            f'<meta property="og:image:alt" content="{esc(alt)}">\n<meta name="twitter:card" content="summary_large_image">\n<meta name="twitter:image" content="{img_url}">\n')


def desc_of(body, n=90):
    t = plain(body)
    return t if len(t) <= n else t[:n].rstrip() + "…"


def piece_page(col, i, p):
    pieces = col["pieces"]
    slug, title = p["slug"], html.unescape(p["title"])
    url = f"{SITE}writing/{slug}.html"
    page_title = f"{title} — {col['name']} — 百 Hundred"
    desc = desc_of(p["body"])
    prev = pieces[i - 1] if i > 0 else None
    nxt = pieces[i + 1] if i + 1 < len(pieces) else None
    nav = '<nav class="page-nav">'
    if prev:
        nav += f'<a href="{prev["slug"]}.html">← {prev["title"]}</a>'
    if nxt:
        nav += f'<a class="nx" href="{nxt["slug"]}.html">{nxt["title"]} →</a>'
    nav += '</nav>'
    return ("<!DOCTYPE html>\n<html lang=\"zh-Hant\">\n<head>\n<meta charset=\"UTF-8\">\n"
            "<meta name=\"viewport\" content=\"width=device-width, initial-scale=1.0\">\n"
            f"<title>{esc(page_title)}</title>\n<meta name=\"description\" content=\"{esc(desc)}\">\n"
            f"<link rel=\"canonical\" href=\"{url}\">\n"
            + og_meta(page_title, desc, url, f"{SITE}writing/og/{slug}.jpg", f"{title}｜侯百千")
            + HEAD_COMMON + f"<style>\n{PIECE_CSS}{col.get('css', '')}</style>\n" + ICONS.format(p="../") + GTAG +
            "</head>\n<body>\n"
            f"<a href=\"../{col['page']}\" class=\"back\">← {col['name']}</a>\n"
            "<main class=\"page\">\n<header class=\"head\">\n"
            f"<a class=\"col\" href=\"../{col['page']}\">{col['name']}</a>\n"
            f"<h1 class=\"title\">{p.get('title_html', p['title'])}</h1>\n"
            f"<span class=\"date\">{p['date']}</span>\n</header>\n<div class=\"divider\"></div>\n"
            f"<article class=\"body\">\n{rel_up(p['body'])}\n</article>\n"
            + share_block(title, url, story(title, col["name"], p["date"], ("../" + first_img(p["body"]).relative_to(ROOT).as_posix()) if first_img(p["body"]) else None), slug)
            + "\n" + nav + "\n</main>\n" + '<script src="../story.js"></script>\n' + SHARE_JS + "\n</body>\n</html>\n")


LIST_CSS = """.piece-list{opacity:0;animation:fadeUp .8s ease forwards .5s;}
.piece-item{border-bottom:1px solid rgba(26,26,26,0.08);}
.piece-item:first-child{border-top:1px solid rgba(26,26,26,0.08);}
.piece-header{display:flex;justify-content:space-between;align-items:baseline;padding:1.1rem 0;cursor:pointer;user-select:none;transition:opacity .3s;gap:1rem;}
.piece-header:hover{opacity:.55}
.piece-meta{display:flex;align-items:baseline;gap:1.2rem;flex:1;min-width:0;}
.piece-date{font-family:'Cormorant Garamond',serif;font-size:.75rem;letter-spacing:.1em;color:var(--grey);white-space:nowrap;flex-shrink:0;}
.piece-title{font-size:.95rem;font-weight:400;letter-spacing:.05em;color:var(--ink);line-height:1.5;}
.piece-toggle{font-family:'Cormorant Garamond',serif;font-size:1rem;color:var(--grey);flex-shrink:0;line-height:1;}
"""
LINK_CSS = "a.piece-link{text-decoration:none;color:inherit;}"


def list_html(col):
    out, group = ["<!-- pieces:start -->"], None
    for p in col["pieces"]:
        g = p.get("group")
        if g and g != group:
            out.append(f'    <span class="sub-label">{g}</span>')
            group = g
        out.append(f'    <div class="piece-item">\n      <a class="piece-link piece-header" href="writing/{p["slug"]}.html">\n'
                   f'        <div class="piece-meta"><span class="piece-date">{p["date"]}</span><span class="piece-title">{p.get("title_html", p["title"])}</span></div>\n'
                   '        <span class="piece-toggle">→</span>\n      </a>\n    </div>')
    out.append("    <!-- pieces:end -->")
    return "\n".join(out)


def div_end(s, start):
    depth = 0
    for m in re.finditer(r"<div\b|</div>", s[start:]):
        depth += 1 if m.group() == "<div" else -1
        if depth == 0:
            return start + m.end()
    raise ValueError("div 沒有關")


def update_list_page(col):
    p = ROOT / col["page"]
    s = p.read_text("utf-8")
    if "<!-- pieces:start -->" not in s:  # 第一次：把整段全文換成清單
        if '<div class="piece-stream">' in s:
            a = s.index('<div class="piece-stream">')
            s = s[:a] + '<div class="piece-list">\n    <!-- pieces:end -->\n  </div>' + s[div_end(s, a):]
            s = re.sub(r"\.piece-stream\{.*?(?=@keyframes)", LIST_CSS, s, flags=re.S)
        else:
            a = s.index('<div class="piece-list">')
            s = s[:a] + '<div class="piece-list">\n    <!-- pieces:end -->\n  </div>' + s[div_end(s, a):]
        s = s.replace('<div class="piece-list">\n    <!-- pieces:end -->', '<div class="piece-list">\n    <!-- pieces:start -->\n    <!-- pieces:end -->', 1)
        s = re.sub(r"\n<script>\nfunction toggle\(header\).*?</script>", "", s, flags=re.S)
        if LINK_CSS not in s:
            s = s.replace("@keyframes fadeUp", LINK_CSS + "\n@keyframes fadeUp", 1)
    s = re.sub(r"<!-- pieces:start -->.*?<!-- pieces:end -->", lambda m: list_html(col), s, flags=re.S)
    p.write_text(s, "utf-8")


def update_extra(fname, slug, title, where, date):
    p = ROOT / fname
    s = p.read_text("utf-8")
    url = f"{SITE}{fname}"
    if 'property="og:image"' not in s:
        t = re.search(r"<title>(.*?)</title>", s).group(1)
        d = re.search(r'<meta name="description" content="(.*?)">', s)
        desc = html.unescape(d.group(1)) if d else ""
        s = s.replace("<link rel=\"preconnect\"", og_meta(html.unescape(t), desc, url, f"{SITE}writing/og/{slug}.jpg", f"{title}｜侯百千") + "<link rel=\"preconnect\"", 1)
    block = share_block(title, url, story(title, where, date), slug)
    if 'class="share"' not in s:
        s = s.replace("</style>", SHARE_CSS + "\n</style>", 1)
        s = s.replace("  <nav class=\"page-nav\">", "  " + block + "\n\n  <nav class=\"page-nav\">", 1)
        s = s.replace("</body>", '<script src="story.js"></script>\n' + SHARE_JS + "\n</body>", 1)
    else:  # 已有分享鍵：換成手機現做的限動鍵與新的分享程式（2026-12-24）
        s = re.sub(r'<div class="share">.*?<span class="shm"></span></div>', lambda m: block, s, count=1, flags=re.S)
        s = re.sub(r'(?:<script src="story\.js"></script>\n)?<script>\ndocument\.addEventListener\(\'click\', async function\(e\)\{.*?</script>(?:\n<script>hundredStoryPreload\(\);</script>)?', lambda m: '<script src="story.js"></script>\n' + SHARE_JS, s, count=1, flags=re.S)
    p.write_text(s, "utf-8")


# ---------- 圖 ----------
def font(kind):
    names = {"bold": "NotoSerifCJK-Bold.ttc", "regular": "NotoSerifCJK-Regular.ttc"}
    for q in glob.glob(f"/usr/share/fonts/**/{names[kind]}", recursive=True):
        return q
    return None


def load(ImageFont, path, size):
    for i in range(10):
        try:
            f = ImageFont.truetype(path, size, index=i)
        except OSError:
            break
        if "TC" in " ".join(f.getname()):
            return f
    return ImageFont.truetype(path, size)


def wrap(d, text, f, maxw):
    import re as _re
    toks = _re.findall(r"[A-Za-z0-9'’&.\-]+|\s+|.", text)
    lines, cur = [], ""
    for t in toks:
        if d.textlength(cur + t, font=f) <= maxw or not cur.strip():
            cur += t
        elif t.isspace():
            lines.append(cur.rstrip()); cur = ""
        elif len(t) == 1 and t in "，。、：；！？」』）》〉…—,.":
            cur += t
        else:
            lines.append(cur.rstrip()); cur = t
    if cur.strip():
        lines.append(cur.strip())
    return lines


def first_img(body):
    m = re.search(r'<img[^>]+src="([^"]+)"', body)
    if not m:
        return None
    q = ROOT / m.group(1)
    return q if q.exists() else None


def paste_cover(img, Image, src, box):
    try:
        a = Image.open(src).convert("RGB")
    except Exception:
        return False
    bw, bh = box[2] - box[0], box[3] - box[1]
    r = max(bw / a.width, bh / a.height)
    a = a.resize((int(a.width * r) + 1, int(a.height * r) + 1), Image.LANCZOS)
    x, y = (a.width - bw) // 2, (a.height - bh) // 2
    img.paste(a.crop((x, y, x + bw, y + bh)), box[:2])
    return True


def render(kind, title, where, date, pic, F, ImageFont, Image, ImageDraw):
    W, H = (1200, 630) if kind == "og" else (1080, 1920)
    img = Image.new("RGB", (W, H), PAPER)
    d = ImageDraw.Draw(img)
    if kind == "og":
        L, R = (650, W - 80) if pic else (110, W - 110)
        if pic:
            paste_cover(img, Image, pic, (0, 0, 580, H))
        brand = load(ImageFont, F["regular"], 30)
        d.text((L, 70), "百 Hundred", font=brand, fill=INK)
        small = load(ImageFont, F["regular"], 26)
        d.text((L, 130), where, font=small, fill=GREY)
        for size in ((52, 46, 40, 36, 32) if pic else (64, 56, 50, 44, 38)):
            f = load(ImageFont, F["regular"], size)
            lines = wrap(d, title, f, R - L)
            if len(lines) <= (5 if pic else 3) and (len(lines) == 1 or len(lines[-1].strip()) > 1):
                break
        lh = int(size * 1.5)
        top = 200 + (470 - 200 - lh * len(lines)) // 2
        for i, ln in enumerate(lines):
            d.text((L, top + i * lh), ln, font=f, fill=INK)
        d.text((L, 530), f"侯百千　{date}", font=small, fill=GREY)
        d.line((L, 510, L + 60, 510), fill=LIGHT, width=2)
        return img
    L, R = 110, W - 110
    y0 = 560
    if pic:
        paste_cover(img, Image, pic, (110, 200, W - 110, 980))
        y0 = 1060
    brand = load(ImageFont, F["regular"], 44)
    d.text((L, y0), "百 Hundred", font=brand, fill=INK)
    small = load(ImageFont, F["regular"], 38)
    d.text((L, y0 + 90), where, font=small, fill=GREY)
    for size in (84, 76, 68, 60, 52):
        f = load(ImageFont, F["regular"], size)
        lines = wrap(d, title, f, R - L)
        if len(lines) <= 5 and (len(lines) == 1 or len(lines[-1].strip()) > 1):
            break
    lh = int(size * 1.5)
    ty = y0 + 230
    for i, ln in enumerate(lines):
        d.text((L, ty + i * lh), ln, font=f, fill=INK)
    yy = ty + len(lines) * lh + 50
    d.line((L, yy, L + 80, yy), fill=LIGHT, width=3)
    d.text((L, yy + 40), f"侯百千　{date}", font=small, fill=GREY)
    return img


CN = {c: i for i, c in enumerate("一二三四五六七八九", 1)} | {"十": 10, "十一": 11, "十二": 12}


def month_day(date):
    """12月6日、2月19日 — 3月5日、四月七日 → (月, 日)，排順序用"""
    m = re.match(r"(\d+)月(\d+)日", date)
    if m:
        return int(m[1]), int(m[2])
    m = re.match(r"([一二三四五六七八九十]+)月([一二三四五六七八九十]+)日", date)
    d = m[2]
    if d not in CN:
        a, _, b = d.partition("十")
        d = CN.get(a, 1) * 10 + CN.get(b, 0)
    else:
        d = CN[d]
    return CN[m[1]], d


def update_counts(cols):
    """作品集首頁各合集的篇數。寫「—」的（材料）是主編要留空的，不動"""
    p = ROOT / "archive-2025.html"
    s = p.read_text("utf-8")
    for col in cols:
        s = re.sub(rf'(<a href="{re.escape(col["page"])}" class="section-card">(?:(?!</a>).)*?<span class="card-count">)\d+ 篇', rf'\g<1>{len(col["pieces"])} 篇', s, flags=re.S)
    p.write_text(s, "utf-8")


def main():
    files = sorted(DATA.glob("*.json"))
    cols = [json.loads(p.read_text("utf-8")) for p in files]
    slugs = [p["slug"] for col in cols for p in col["pieces"]]
    dup = {x for x in slugs if slugs.count(x) > 1}
    if dup:
        raise SystemExit(f"代號重複，先改好再跑：{'、'.join(sorted(dup))}")
    for f, col in zip(files, cols):
        if col.get("order"):  # date：照日期；group-date：小標的順序不動，各小標裡照日期。同一天的照 data 裡的先後
            before = list(col["pieces"])
            groups = list(dict.fromkeys(p.get("group") for p in col["pieces"])) if col["order"] == "group-date" else []
            col["pieces"].sort(key=lambda p: ((groups.index(p.get("group")) if groups else 0),) + month_day(p.get("sort") or p["date"]))
            if col["pieces"] != before:
                f.write_text(json.dumps(col, ensure_ascii=False, indent=1), "utf-8")
    named = [p["slug"] for col in cols for p in col["pieces"] if p["slug"].startswith("dj-") and (p["date"] or p.get("og_date"))]
    named += [f"{k}（英文）" for k, v in json.loads((ROOT / "world/books/works-en.json").read_text("utf-8"))["p"].items() if k.startswith("dj-") and v.get("d")]
    if named:
        raise SystemExit(f"DJ 的名字不上網站，date 要留空：{'、'.join(named)}")
    (OUT / "og").mkdir(parents=True, exist_ok=True)
    jobs, keep = [], set()
    for col in cols:
        for i, p in enumerate(col["pieces"]):
            (OUT / f"{p['slug']}.html").write_text(piece_page(col, i, p), "utf-8")
            keep.add(p["slug"])
            jobs.append((p["slug"], html.unescape(p["title"]), col["name"], p.get("og_date", p["date"]), first_img(p["body"])))
        update_list_page(col)
    for fname, slug, title, where, date in EXTRA:
        update_extra(fname, slug, title, where, date)
        keep.add(slug)
        jobs.append((slug, title, where, date, None))
    removed = 0
    for q in list(OUT.glob("*.html")) + list(OUT.glob("og/*.jpg")):
        if q.stem not in keep:
            q.unlink(); removed += 1
    F = {"bold": font("bold"), "regular": font("regular")}
    made = 0
    if not F["regular"]:
        print("警告：找不到 Noto Serif CJK（apt install fonts-noto-cjk），這次不產生縮圖與限動圖")
    else:
        from PIL import Image, ImageDraw, ImageFont
        for slug, title, where, date, pic in jobs:
            render("og", title, where, date, pic, F, ImageFont, Image, ImageDraw).save(OUT / "og" / f"{slug}.jpg", quality=88)
            made += 1
    update_counts(cols)
    # sitemap
    sm = ROOT / "sitemap.xml"
    s = sm.read_text("utf-8")
    s = re.sub(rf"\s*<url><loc>{re.escape(SITE)}writing/[^<]+</loc></url>", "", s)
    s = s.replace("\n</urlset>", "".join(f"\n  <url><loc>{SITE}writing/{q.name}</loc></url>" for q in sorted(OUT.glob("*.html"))) + "\n</urlset>")
    sm.write_text(s, "utf-8")
    print(f"文字單篇 {sum(len(c['pieces']) for c in cols)} 篇（{len(cols)} 個合集）＋已有單頁 {len(EXTRA)} 篇；圖 {made} 組；刪掉 {removed} 個舊檔")


if __name__ == "__main__":
    main()
