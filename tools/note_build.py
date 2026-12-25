# 筆記本（note/）改完、推之前跑一次：python3 tools/note_build.py
# 圖示不放進離線清單：加到主畫面時 iPhone 要直接跟網站拿。舊名字 icon-*.png 留著同一張圖，手機上還存著舊頁面的才拿得到（2026-12-25 刪掉過，主畫面變成灰底一個「筆」）。
# 內容有改才換版本時間和離線清單，寫回 note/app.js、note/sw.js。沒跑的話，主畫面上那本會一直是舊版。--check 只查不寫。
import os, re, sys, json, hashlib, datetime, pathlib
N = pathlib.Path(__file__).resolve().parent.parent / 'note'
core = ['index.html', 'app.css', 'app.js', 'mode.js', 'parse.js', 'food.js', 'manifest.json', 'font/num.css', 'font/zh.css', 'font/files.json', 'font/num-400.woff2', 'font/num-500.woff2', 'font/ui-300.woff2']
VER, HASH, LIST = r"(const VER = ')[^']*(')", r"(C = 'note-)[^']*(')", r"(FILES = )(?:\[[^\]]*\]|\{[^}]*\})()"
def fill(s, v='', h='', files=core): s = re.sub(VER, rf'\g<1>{v}\2', s, count=1); s = re.sub(HASH, rf'\g<1>{h}\2', s, count=1); return re.sub(LIST, lambda m: m[1] + json.dumps(files), s, count=1)
h = hashlib.sha256()
for f in core + ['sw.js']: b = (N / f).read_bytes(); h.update(fill(b.decode()).encode() if f in ('app.js', 'sw.js') else b)
h = h.hexdigest()[:12]; sw = (N / 'sw.js').read_text(); old = re.search(r"C = 'note-([^']*)'", sw)
if old and old[1] == h: print('筆記本沒有改，版本照舊', re.search(r"VER = '([^']*)'", sw)[1]); sys.exit()
if '--check' in sys.argv: print('筆記本改過，還沒跑 note_build.py'); sys.exit(1)
v = os.environ.get('NOTE_VER') or datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%-m/%-d %H:%M')
p = N / 'app.js'; p.write_text(fill(p.read_text(), v, h))
files = {f: hashlib.sha256((N / f).read_bytes()).hexdigest()[:12] for f in core}; p = N / 'sw.js'; p.write_text(fill(p.read_text(), v, h, files))  # 每個檔案的指紋，手機收的時候會對
print('筆記本 ver', v, h)
