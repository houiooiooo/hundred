#!/usr/bin/env python3
"""作品單獨頁（2026-12-13 主編要求）：works.html 上每一件作品一頁 w/<編號>.html。

編號沿用作品清冊：paint-N → P00N、tattoo-N（含 tattoo-Nb）→ T00N，不重排；收起的作品留空號。
同一件作品的多張照片（如 tattoo-28、tattoo-28b）放同一頁。頁面只有圖和編號，不放名稱、圖說、分組。

用法（在 repo 根目錄）：
  python3 tools/build_works.py          # 整理 works.html 的格子、補產生還沒有的頁面與圖
  python3 tools/build_works.py --force  # 分享圖全部重畫
新增作品：在 works.html 的 gallery-grid 裡照舊加一行 <div class="gallery-item" data-cat="paint"><img src="img/gallery/paint-N.jpg" ...></div>，
再跑這支程式：格子會改成連到單獨頁的格式，並產生 w/<編號>.html、分享縮圖 w/og/<編號>.jpg（1200×630）、
IG 限動直式圖不存檔，限動鍵按下去由手機上的 story.js 照 render_story 的版面現做（主編 2026-12-24「照這樣改」），首頁作品輪播清單與 sitemap 一併更新。從 works.html 拿掉的作品，單獨頁與圖也會刪掉。
新產生的圖都不帶任何中繼資料。需要中文字型 fonts-noto-cjk（Debian/Ubuntu 套件）。
"""
import json, argparse, glob, html, re
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
SITE = "https://houiooiooo.github.io/hundred/"
WORKS = ROOT / "works.html"
OUT = ROOT / "w"
PAPER, INK, GREY, LIGHT = (245, 242, 237), (26, 26, 26), (122, 117, 111), (212, 208, 203)
CAT_ALT = {"paint": "畫作", "tattoo": "刺青"}
CAT_DESC = {"paint": "侯百千的畫作。", "tattoo": "侯百千的刺青作品。"}

ITEM_RE = re.compile(r'<(div|a) class="gallery-item"[^>]*?data-cat="(\w+)"[^>]*>\s*<img src="img/gallery/([\w\-]+\.\w+)"[^>]*>\s*</\1>')


def piece_id(fname):
    m = re.match(r"(paint|tattoo)-(\d+)[a-z]?\.\w+$", fname)
    if not m:
        raise SystemExit(f"看不懂的作品檔名：{fname}（要是 paint-N 或 tattoo-N）")
    return ("P" if m.group(1) == "paint" else "T") + f"{int(m.group(2)):03d}"


def esc(s):
    return html.escape(str(s), quote=True)


# ---------- 圖 ----------
def font(size):
    for p in sorted(glob.glob("/usr/share/fonts/**/NotoSerifCJK-Regular.ttc", recursive=True)):
        from PIL import ImageFont
        for i in range(10):
            try:
                f = ImageFont.truetype(p, size, index=i)
            except OSError:
                break
            if "TC" in " ".join(f.getname()):
                return f
        return ImageFont.truetype(p, size)
    raise SystemExit("找不到 NotoSerifCJK 字型：sudo apt-get install fonts-noto-cjk")


def open_rgb(path):
    from PIL import Image, ImageOps
    im = ImageOps.exif_transpose(Image.open(path))
    return im.convert("RGB")


def paste_fit(canvas, ims, box, gap=24):
    """把一張或並排多張圖等比縮放放進 box 正中間。"""
    from PIL import Image
    x0, y0, x1, y1 = box
    bw, bh = x1 - x0, y1 - y0
    total_ratio = sum(im.width / im.height for im in ims)
    h = min(bh, (bw - gap * (len(ims) - 1)) / total_ratio)
    widths = [round(h * im.width / im.height) for im in ims]
    h = round(h)
    x = x0 + (bw - sum(widths) - gap * (len(ims) - 1)) // 2
    y = y0 + (bh - h) // 2
    for im, w in zip(ims, widths):
        canvas.paste(im.resize((w, h), Image.LANCZOS), (x, y))
        x += w + gap


def spaced(d, xy, text, f, fill, track, anchor_center=False):
    w = sum(d.textlength(c, font=f) for c in text) + track * (len(text) - 1)
    x, y = xy
    if anchor_center:
        x -= w / 2
    for c in text:
        d.text((x, y), c, font=f, fill=fill)
        x += d.textlength(c, font=f) + track


def render_og(ims, label):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (1200, 630), PAPER)
    paste_fit(img, ims, (50, 45, 830, 585))
    d = ImageDraw.Draw(img)
    spaced(d, (880, 250), label, font(58), INK, 6)
    spaced(d, (882, 345), "百 Hundred", font(26), GREY, 4)
    return img


def render_story(ims, label):
    from PIL import Image, ImageDraw
    img = Image.new("RGB", (1080, 1920), PAPER)
    paste_fit(img, ims, (90, 180, 990, 1380))
    d = ImageDraw.Draw(img)
    spaced(d, (540, 1450), label, font(70), INK, 8, anchor_center=True)
    spaced(d, (540, 1560), "百 Hundred", font(34), GREY, 5, anchor_center=True)
    return img


def square(im, s):
    from PIL import Image, ImageOps
    return ImageOps.fit(im, (s, s), Image.LANCZOS)


def render_works_cover(files, size):
    """作品頁本身的分享圖：九宮格。"""
    from PIL import Image, ImageDraw
    W, H = size
    img = Image.new("RGB", size, PAPER)
    d = ImageDraw.Draw(img)
    if W > H:  # 1200×630：左邊九宮格，右邊字
        s, g, x0, y0 = 176, 6, 45, 45
        tx, ty, big, small = 640, 240, 64, 28
    else:      # 1080×1920：上面九宮格，下面字
        s, g, x0, y0 = 296, 6, 90, 240
        tx, ty, big, small = None, 1290, 86, 36
    for i, f in enumerate(files[:9]):
        img.paste(square(open_rgb(f), s), (x0 + (i % 3) * (s + g), y0 + (i // 3) * (s + g)))
    if tx is None:
        spaced(d, (W / 2, ty), "作品", font(big), INK, 24, anchor_center=True)
        spaced(d, (W / 2, ty + 140), "Works · 百 Hundred", font(small), GREY, 5, anchor_center=True)
    else:
        spaced(d, (tx, ty), "作品", font(big), INK, 22)
        spaced(d, (tx + 2, ty + 105), "Works · 百 Hundred", font(small), GREY, 4)
    return img


def save(img, path):
    path.parent.mkdir(parents=True, exist_ok=True)
    img.save(path, "JPEG", quality=84, optimize=True, progressive=True)  # 新存檔，不帶 EXIF


# ---------- 頁 ----------
SHARE_ICON = ('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
              '<path d="M12 3v12M7.5 7.5 12 3l4.5 4.5"/><path d="M8 11H6a1 1 0 0 0-1 1v8a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-8a1 1 0 0 0-1-1h-2"/></svg>')
STORY_ICON = ('<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">'
              '<circle cx="12" cy="12" r="9" stroke-dasharray="3.2 2.4"/><path d="M12 8v8M8 12h8"/></svg>')


def share_bar(title, url, story, name, extra="", spec=None):
    src = f'data-story="{esc(json.dumps(spec, ensure_ascii=False, separators=(",", ":")))}"' if spec else f'data-img="{esc(story)}"'
    return (f'<div class="share"><button type="button" class="sh" data-t="{esc(title)}" data-u="{esc(url)}" aria-label="分享" title="分享">{SHARE_ICON}</button>'
            f'<button type="button" class="sh ig" data-u="{esc(url)}" {src} data-name="{esc(name)}" aria-label="分享到 IG 限動" title="分享到 IG 限動">{STORY_ICON}</button>'
            f'{extra}<span class="shm"></span></div>')


# 和百千報單篇頁同一套：分享鍵叫出手機的分享選單，不支援就複製連結；限動鍵複製網址，再把直式圖交給分享選單（不支援就下載）。
# 用事件委派，作品頁的放大框換作品時按鈕也能用。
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
  /* data-story：手機現做（story.js）；data-img：網站上現成的圖 */
  function key(b){ return b.dataset.story || b.dataset.img; }
  function load(b){ var k = key(b); if(!cache[k]) cache[k] = (b.dataset.story && window.hundredStoryBlob ? window.hundredStoryBlob(JSON.parse(b.dataset.story)) : fetch(b.dataset.img).then(function(r){ if(!r.ok) throw 0; return r.blob(); })).then(function(bl){ cache[k+'#b'] = bl; return bl; }); return cache[k]; }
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
</script>"""

PAGE_CSS = """*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}
:root{--ink:#1a1a1a;--paper:#f5f2ed;--text:#2a2a2a;--grey:#7a756f;--light-grey:#d4d0cb}
body{background:var(--paper);color:var(--text);font-family:'Noto Serif TC',serif;line-height:1.9;min-height:100vh}
.back{position:fixed;top:1.5rem;left:3rem;z-index:10;font-family:'Cormorant Garamond',serif;font-size:.85rem;letter-spacing:.15em;text-transform:uppercase;color:var(--grey);text-decoration:none;transition:color .3s}
.back:hover{color:var(--ink)}
.piece{max-width:1100px;margin:0 auto;padding:6rem 3rem 6rem;display:flex;flex-direction:column;align-items:center}
.imgs{display:flex;gap:12px;justify-content:center;align-items:flex-start;width:100%}
.imgs img{display:block;max-width:100%;max-height:78vh;width:auto;height:auto;object-fit:contain;min-width:0}
.imgs.n2 img{max-width:calc(50% - 6px);max-height:none;height:min(78vh,42vw);width:auto;object-fit:contain}
.no{margin-top:2rem;font-family:'Cormorant Garamond',serif;font-size:1.1rem;letter-spacing:.3em;color:var(--ink);font-variant-numeric:lining-nums}
.share{display:flex;align-items:center;justify-content:center;gap:10px;margin-top:1.2rem;flex-wrap:wrap}
.sh{display:inline-flex;align-items:center;justify-content:center;height:36px;padding:0 14px;border:1px solid var(--light-grey);border-radius:999px;background:transparent;color:var(--ink);cursor:pointer;transition:border-color .3s}
.sh:hover{border-color:var(--ink)}
.shm{flex-basis:100%;text-align:center;font-size:13px;color:var(--grey);min-height:1.6em}
.all{margin-top:3.5rem;font-family:'Cormorant Garamond',serif;font-size:.8rem;letter-spacing:.2em;text-transform:uppercase;color:var(--grey);text-decoration:none;border-bottom:1px solid var(--light-grey);padding-bottom:2px}
.all:hover{color:var(--ink);border-color:var(--ink)}
.sh.bk{text-decoration:none;font-size:13px;letter-spacing:.15em;padding:0 18px;white-space:nowrap}
.bk .e{font-family:'Cormorant Garamond',serif;font-size:14px;letter-spacing:.12em;margin-left:.45em}
@media(max-width:768px){.back{left:1.5rem}.piece{padding:5rem 1.2rem 4rem}.imgs img{max-height:70vh}.imgs.n2 img{height:auto;max-height:70vh}}"""

HEAD_TAIL = """<link rel="preconnect" href="https://fonts.googleapis.com">
<link href="https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@300;400&family=Cormorant+Garamond:wght@400&display=swap" rel="stylesheet">
<link rel="icon" href="../favicon.ico" sizes="any"><link rel="icon" type="image/png" href="../icon-192.png"><link rel="apple-touch-icon" href="../apple-touch-icon.png">
<script async src="https://www.googletagmanager.com/gtag/js?id=G-SGQ2CTBMT4"></script><script>window.dataLayer=window.dataLayer||[];function gtag(){dataLayer.push(arguments);}gtag('js',new Date());gtag('config','G-SGQ2CTBMT4');</script>"""


def piece_page(pid, cat, files):
    low = pid.lower()
    url = f"{SITE}w/{low}.html"
    og = f"{SITE}w/og/{low}.jpg"
    title = f"{pid} — 百 Hundred"
    alt = CAT_ALT.get(cat, "作品")
    # 畫作單頁的分享、限動旁邊多一顆「預約 Book」，點了進刺青預約頁並帶入編號；刺青不放（2026-12-17 他定）
    book = f'<a class="sh bk" href="../tattoo-booking.html?ref={pid}">預約<span class="e">Book</span></a><a class="sh bk" href="../try/#{pid}">試貼<span class="e">Try on</span></a>' if cat == "paint" else ""
    imgs = "".join(f'<img src="../img/gallery/{esc(f)}" alt="{alt}">' for f in files)
    return f"""<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<meta name="viewport" content="width=device-width, initial-scale=1.0">
<title>{esc(title)}</title>
<meta name="description" content="{esc(CAT_DESC.get(cat, '侯百千的作品。'))}">
<link rel="canonical" href="{url}">
<meta property="og:title" content="{esc(title)}">
<meta property="og:description" content="{esc(CAT_DESC.get(cat, '侯百千的作品。'))}">
<meta property="og:type" content="website">
<meta property="og:url" content="{url}">
<meta property="og:image" content="{og}">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta property="og:image:alt" content="{esc(alt)} {pid}">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{og}">
{HEAD_TAIL}
<style>
{PAGE_CSS}
</style>
</head>
<body>
<a href="../works.html" class="back">&#x2190; Works</a>
<main class="piece">
<div class="imgs n{len(files)}">{imgs}</div>
<div class="no">{pid}</div>
{share_bar(title, url, f"s/{low}.jpg", f"hundred-{low}.jpg", book, spec={"k": "work", "label": pid, "imgs": [f"../img/gallery/{f}" for f in files]})}
<a class="all" href="../works.html">所有作品</a>
</main>
<script src="../story.js"></script>
{SHARE_JS}
<script>hundredStoryPreload();</script>
</body>
</html>
"""


WORKS_META_START, WORKS_META_END = "<!-- works-og -->", "<!-- /works-og -->"
WORKS_META = f"""{WORKS_META_START}
<meta property="og:title" content="作品 — 百 Hundred">
<meta property="og:description" content="侯百千的刺青與畫作作品集。">
<meta property="og:type" content="website">
<meta property="og:url" content="{SITE}works.html">
<meta property="og:image" content="{SITE}w/og/works.jpg">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:image" content="{SITE}w/og/works.jpg">
{WORKS_META_END}"""


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--force", action="store_true", help="分享圖全部重畫")
    args = ap.parse_args()

    src = WORKS.read_text(encoding="utf-8")
    pieces = {}   # pid -> (cat, [files])
    order = []

    def norm(m):
        cat, f = m.group(2), m.group(3)
        pid = piece_id(f)
        if pid not in pieces:
            pieces[pid] = (cat, [])
            order.append(pid)
        pieces[pid][1].append(f)
        return (f'<a class="gallery-item" data-cat="{cat}" data-id="{pid}" href="w/{pid.lower()}.html">'
                f'<img src="img/gallery/{f}" alt="{CAT_ALT.get(cat, "作品")}" loading="lazy"></a>')

    new = ITEM_RE.sub(norm, src)
    if not pieces:
        raise SystemExit("works.html 裡找不到作品格子")
    for pid, (cat, files) in pieces.items():
        for f in files:
            if not (ROOT / "img" / "gallery" / f).exists():
                raise SystemExit(f"{pid} 的圖檔不存在：img/gallery/{f}")

    # works.html 自己的分享縮圖
    meta_re = re.compile(re.escape(WORKS_META_START) + r".*?" + re.escape(WORKS_META_END), re.S)
    if meta_re.search(new):
        new = meta_re.sub(lambda m: WORKS_META, new)
    else:
        new = new.replace('<link rel="canonical"', WORKS_META + '\n<link rel="canonical"', 1)
    if new != src:
        WORKS.write_text(new, encoding="utf-8")

    # 首頁作品輪播的清單跟著 works.html 走（2026-12-22：原本停在最早 18 張畫）
    home = ROOT / "index.html"
    hs = home.read_text(encoding="utf-8")
    stems = {c: ",".join(f"'{Path(f).stem}'" for p in order if pieces[p][0] == c for f in pieces[p][1]) for c in ("paint", "tattoo")}
    hn, n = re.subn(r"(/\* home-works：[^*]*\*/).*?(/\* /home-works \*/)",
                    lambda m: f"{m.group(1)} var paints = [{stems['paint']}], tattoos = [{stems['tattoo']}]; {m.group(2)}", hs, flags=re.S)
    if n != 1:
        raise SystemExit("index.html 裡找不到首頁作品清單的標記 home-works")
    if hn != hs:
        home.write_text(hn, encoding="utf-8")

    # 單獨頁與圖
    OUT.mkdir(exist_ok=True)
    made = 0
    for pid in order:
        cat, files = pieces[pid]
        low = pid.lower()
        (OUT / f"{low}.html").write_text(piece_page(pid, cat, files), encoding="utf-8")
        og = OUT / "og" / f"{low}.jpg"
        if args.force or not og.exists():
            ims = [open_rgb(ROOT / "img" / "gallery" / f) for f in files]
            save(render_og(ims, pid), og)
            made += 1
    cover = [ROOT / "img" / "gallery" / pieces[p][1][0] for p in order[:: max(1, len(order) // 9)]][:9]
    if args.force or not (OUT / "og" / "works.jpg").exists():
        save(render_works_cover(cover, (1200, 630)), OUT / "og" / "works.jpg")
    # works.html 本身的限動鍵：九宮格，跟分享圖同一組九張，由手機現做
    grid = esc(json.dumps({"k": "grid", "imgs": [f"img/gallery/{c.name}" for c in cover]}, ensure_ascii=False, separators=(",", ":")))
    ws = WORKS.read_text(encoding="utf-8")
    wn, n = re.subn(r'(<button type="button" class="sh ig" data-u="' + re.escape(SITE) + r'works\.html") (?:data-img|data-story)="[^"]*"', lambda m: f'{m.group(1)} data-story="{grid}"', ws)
    if n != 1:
        raise SystemExit("works.html 裡找不到作品頁本身的限動鍵")
    if wn != ws:
        WORKS.write_text(wn, encoding="utf-8")

    # 從 works.html 拿掉的作品：刪掉它的單獨頁與圖
    keep = {p.lower() for p in order} | {"works"} | {q.stem for q in ROOT.glob("*.html")}  # 根目錄那幾頁自己的分享圖（像 recent.html 的）不是作品，別刪
    removed = []
    for p in list(OUT.glob("*.html")) + list(OUT.glob("og/*.jpg")):
        if p.stem not in keep:
            p.unlink()
            removed.append(p.relative_to(ROOT).as_posix())

    # sitemap
    sm = ROOT / "sitemap.xml"
    s = sm.read_text(encoding="utf-8")
    s = re.sub(rf"\s*<url><loc>{re.escape(SITE)}w/[^<]+</loc></url>", "", s)
    lines = "".join(f"\n  <url><loc>{SITE}w/{p.lower()}.html</loc></url>" for p in sorted(order))
    s = s.replace("\n</urlset>", lines + "\n</urlset>")
    sm.write_text(s, encoding="utf-8")

    print(f"作品 {len(order)} 件（{sum(len(v[1]) for v in pieces.values())} 張圖）；新畫分享圖 {made} 件；刪掉 {len(removed)} 個舊檔")


if __name__ == "__main__":
    main()
