# 名片（card/）改完、推之前在 repo 根目錄跑一次：python3 card/build.py（要 pillow numpy scipy segno fonttools brotli，字型 fonts-noto-cjk）
# 做四件事：縮畫、產 QR code、把用到的字裝成一個字型檔、換離線清單。沒跑的話主畫面上那張會一直是舊版。
import re, json, hashlib, pathlib
import numpy as np, segno
from scipy import ndimage
from PIL import Image
from fontTools import subset
from fontTools.ttLib import TTCollection, TTFont
C = pathlib.Path(__file__).resolve().parent; ROOT = C.parent; S = 'https://houiooiooo.github.io/hundred/'
# 去處。第一個是印在實體名片上的那頁，網址不能改
TO = [('侯百千', 'card/me/'), ('刺青', 'works.html'), ('塔羅', 'tarot.html'), ('百千報', 'news/')]
# 白底、一種墨色的對稱畫。第一張是實體名片正面。只能用 works.html 上還有的，拿掉的會自動跳過
ART = [228, 31, 34, 83, 87, 89, 138, 140, 141, 143, 144, 146, 147, 149, 150, 151, 152, 153, 154, 156, 157, 158, 160, 161, 162, 163, 164, 165, 166, 167, 168, 226]
PAPER = (245, 242, 237)

on = set(map(int, re.findall(r'img/gallery/paint-(\d+)\.jpg', (ROOT / 'works.html').read_text()))); (C / 'art').mkdir(exist_ok=True); names = []
def art(n):  # 只留墨：白的變透明，放在哪種紙色上都沒有框；圖檔邊緣的框線和零星小點不算進大小，每張才會在正中間
    im = Image.open(ROOT / f'img/gallery/paint-{n}.jpg').convert('RGB'); a = np.asarray(im).astype(float); a = np.clip((a - 12) / (236 - 12), 0, 1)
    for e in (np.s_[:6], np.s_[-6:], np.s_[:, :6], np.s_[:, -6:]): a[e] = 1
    lab, k = ndimage.label(a.min(2) < .6, np.ones((3, 3))); big = np.isin(lab, 1 + np.where(ndimage.sum_labels(np.ones(lab.shape), lab, range(1, k + 1)) >= 40)[0]); ys, xs = np.where(big)
    a = a[ys.min():ys.max() + 1, xs.min():xs.max() + 1]; al = 1 - a.min(2); rgb = np.where(al[..., None] > .02, (a - (1 - al[..., None])) / np.maximum(al[..., None], .02), 0)
    if (a.max(2) - a.min(2)).mean() < .024: rgb[:] = 0
    im = Image.fromarray((np.dstack([rgb, al]).clip(0, 1) * 255).round().astype('uint8'), 'RGBA'); im.thumbnail((900, 900), Image.LANCZOS); return im
for n in ART:
    if n not in on: print('跳過，作品頁上沒有了：', n); continue
    im = art(n); a = np.asarray(im)
    if a[..., :3].max() == 0:  # 黑的只存 16 階透明度，檔案小
        q = Image.fromarray((a[..., 3] / 17).round().astype('uint8'), 'P'); q.putpalette([0] * 48); q.save(C / f'art/{n}.png', optimize=True, bits=4, transparency=bytes(range(0, 256, 17)))
    else: im.quantize(64, method=Image.Quantize.FASTOCTREE).save(C / f'art/{n}.png', optimize=True)
    names.append(f'{n}.png')
for f in (C / 'art').glob('*.png'):
    if f.name not in names: print('沒用到的圖，請手動刪：', f.name)

def svg(u):
    m = segno.make(u, error='q', micro=False).matrix; n = len(m)
    return f'<svg viewBox="0 0 {n} {n}" role="img" aria-label="QR code：{u}"><path d="' + ''.join(f'M{x.start()} {y}h{len(x[0])}v1h-{len(x[0])}z' for y, r in enumerate(m) for x in re.finditer('1+', ''.join(map(str, r)))) + '"/></svg>'
p = C / 'index.html'; h = p.read_text()
h = re.sub(r'(<main [^>]*>).*?(</main>)', lambda m: m[1] + ''.join(f'<section>{svg(S + u)}</section>' for _, u in TO) + m[2], h, flags=re.S)
h = re.sub(r'(<nav [^>]*>).*?(</nav>)', lambda m: m[1] + ''.join(f'<button>{t}</button>' for t, _ in TO) + m[2], h, flags=re.S); p.write_text(h)
p = C / 'card.js'; p.write_text(re.sub(r'ART = \[[^\]]*\]', 'ART = ' + json.dumps(names), p.read_text(), count=1))

# 字型：中文思源宋體、英文 Cormorant 各取用到的字
chars = set(re.sub(r'<style.*?</style>|<[^>]+>', '', (C / 'me/index.html').read_text(), flags=re.S) + ''.join(t for t, _ in TO))
def sub(font, chars, out): o = subset.Options(); o.flavor = 'woff2'; o.layout_features = ['kern', 'liga']; s = subset.Subsetter(o); s.populate(unicodes=[ord(c) for c in chars if c > ' ']); s.subset(font); font.flavor = 'woff2'; font.save(out)
fz = next(f for f in TTCollection('/usr/share/fonts/opentype/noto/NotoSerifCJK-Regular.ttc') if 'TC' in f['name'].getDebugName(4)); fz['head'].modified = 0; fz.recalcTimestamp = False
sub(fz, chars, C / 'card.woff2')
fe = TTFont(ROOT / 'note/font/num-400.woff2'); fe.recalcTimestamp = False; sub(fe, 'LineInstagramEmail', C / 'card-en.woff2')

# 圖示與分享縮圖：同一張 P228 放在米色紙上
def on_paper(w, h, ah): im = art(228); im = im.resize((round(im.width * ah / im.height), ah), Image.LANCZOS); bg = Image.new('RGB', (w, h), PAPER); bg.paste(im, ((w - im.width) // 2, (h - ah) // 2), im); return bg
for s in (180, 192, 512): on_paper(s, s, round(s * .66)).save(C / f'card-{s}.png', optimize=True)
on_paper(1200, 630, 460).save(C / 'me/og.jpg', quality=88)

core = ['index.html', 'card.css', 'card.js', 'card.woff2', 'manifest.json'] + [f'art/{n}' for n in names]
files = {f: hashlib.sha256((C / f).read_bytes()).hexdigest()[:12] for f in core}; p = C / 'sw.js'; s = p.read_text(); s = re.sub(r'FILES = \{[^}]*\}', lambda m: 'FILES = ' + json.dumps(files), s, count=1)
ver = hashlib.sha256((json.dumps(files) + re.sub(r"C = 'card-[^']*'", '', s)).encode()).hexdigest()[:12]; p.write_text(re.sub(r"C = 'card-[^']*'", f"C = 'card-{ver}'", s, count=1))
print('名片', ver, len(names), '張畫，離線共', sum((C / f).stat().st_size for f in core) // 1024, 'KB')
