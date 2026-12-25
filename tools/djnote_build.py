# Djnote（djnote/）改完、推之前跑一次：python3 tools/djnote_build.py（跟 note_build.py 同一套做法，各管各的）
# 圖示不放進離線清單：加到主畫面時 iPhone 要直接跟網站拿。上線後圖示檔不要改名、不要刪。
# 內容有改才換版本時間和離線清單，寫回 djnote/app.js、djnote/sw.js。沒跑的話，主畫面上那個會一直是舊版。--check 只查不寫。
import os, re, sys, json, hashlib, datetime, pathlib
N = pathlib.Path(__file__).resolve().parent.parent / 'djnote'
core = ['index.html', 'app.css', 'app.js', 'manifest.json', 'font/num.css', 'font/zh.css', 'font/files.json', 'font/num-400.woff2', 'font/num-500.woff2', 'font/ui-300.woff2']
VER, HASH, LIST = r"(const VER = ')[^']*(')", r"(C = 'djnote-)[^']*(')", r"(FILES = )(?:\[[^\]]*\]|\{[^}]*\})()"
def fill(s, v='', h='', files=core): s = re.sub(VER, rf'\g<1>{v}\2', s, count=1); s = re.sub(HASH, rf'\g<1>{h}\2', s, count=1); return re.sub(LIST, lambda m: m[1] + json.dumps(files), s, count=1)
h = hashlib.sha256()
for f in core + ['sw.js']: b = (N / f).read_bytes(); h.update(fill(b.decode()).encode() if f in ('app.js', 'sw.js') else b)
h = h.hexdigest()[:12]; sw = (N / 'sw.js').read_text(); old = re.search(r"C = 'djnote-([^']*)'", sw)
if old and old[1] == h: print('Djnote沒有改，版本照舊', re.search(r"VER = '([^']*)'", sw)[1]); sys.exit()
if '--check' in sys.argv: print('Djnote改過，還沒跑 djnote_build.py'); sys.exit(1)
v = os.environ.get('DJNOTE_VER') or datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%-m/%-d %H:%M')
p = N / 'app.js'; p.write_text(fill(p.read_text(), v, h))
files = {f: hashlib.sha256((N / f).read_bytes()).hexdigest()[:12] for f in core}; p = N / 'sw.js'; p.write_text(fill(p.read_text(), v, h, files))  # 每個檔案的指紋，手機收的時候會對
print('Djnote ver', v, h)
