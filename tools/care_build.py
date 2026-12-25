# 刺青照顧卡（care/）改完、推之前跑一次：python3 tools/care_build.py。做法照 note_build.py。--check 只查不寫。
# 換版本時間、離線清單；頁面上多了新的字，會重抓只含那些字的字型；lang.js 從網站根目錄複製一份進來（離線版只管自己的資料夾）。
# 圖示不放進離線清單：加到主畫面時 iPhone 要直接跟網站拿。圖示檔上線後不要改名、不要刪。
import re, sys, json, hashlib, datetime, pathlib, urllib.parse, urllib.request
R = pathlib.Path(__file__).resolve().parent.parent; N = R / 'care'; CHK = '--check' in sys.argv
FONT = {'zh': 'Noto+Serif+TC:wght@300', 'title': 'Cormorant+Garamond:wght@400', 'text': 'Source+Serif+4:opsz,wght@8..60,400'}
core = ['index.html', 'app.css', 'app.js', 'lang.js', 'manifest.json'] + [f'font/{k}.woff2' for k in FONT] + sorted(f'img/{p.name}' for p in (N / 'img').glob('*.jpg'))
VER, HASH, LIST = r"(const VER = ')[^']*(')", r"(C = 'care-)[^']*(')", r"(FILES = )\{[^}]*\}()"
def fill(s, v='', h='', files={}): s = re.sub(VER, rf'\g<1>{v}\2', s, count=1); s = re.sub(HASH, rf'\g<1>{h}\2', s, count=1); return re.sub(LIST, lambda m: m[1] + json.dumps(files), s, count=1)
def get(u): return urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0 Safari/537.36'})).read()
body = re.sub(r'<!--.*?-->|<[^>]*>', '', (N / 'index.html').read_text().split('<body>')[1], flags=re.S)
use = {'zh': ''.join(sorted({c for c in body + '中' if c > ' '} | set(map(chr, range(33, 127)))))}; use['title'] = use['text'] = ''.join(map(chr, range(32, 127))) + '’‘“”–·'
listed = N / 'font/chars.json'; stale = not listed.exists() or json.loads(listed.read_text()) != use or any(not (N / f'font/{k}.woff2').exists() for k in FONT)
lang = (R / 'lang.js').read_bytes(); L = N / 'lang.js'
if CHK and (stale or not L.exists() or L.read_bytes() != lang): print('照顧卡改過，還沒跑 care_build.py'); sys.exit(1)
if stale:
    for k, fam in FONT.items():
        css = get(f'https://fonts.googleapis.com/css2?family={fam}&text={urllib.parse.quote(use[k])}').decode(); u = re.findall(r'url\((https://fonts\.gstatic\.com/[^)]+)\)', css); assert len(u) == 1, css; b = get(u[0]); assert b[:4] == b'wOF2'; (N / f'font/{k}.woff2').write_bytes(b); print('字型', k, len(b))
    listed.write_text(json.dumps(use, ensure_ascii=False))
if not CHK: L.write_bytes(lang)
h = hashlib.sha256()
for f in core + ['sw.js']: b = (N / f).read_bytes(); h.update(fill(b.decode()).encode() if f in ('app.js', 'sw.js') else b)
h = h.hexdigest()[:12]; sw = (N / 'sw.js').read_text()
if re.search(r"C = 'care-([^']*)'", sw)[1] == h: print('照顧卡沒有改，版本照舊', re.search(VER, sw)[0]); sys.exit()
if CHK: print('照顧卡改過，還沒跑 care_build.py'); sys.exit(1)
v = datetime.datetime.now(datetime.timezone(datetime.timedelta(hours=8))).strftime('%-m/%-d %H:%M')
p = N / 'app.js'; p.write_text(fill(p.read_text(), v, h))
files = {f: hashlib.sha256((N / f).read_bytes()).hexdigest()[:12] for f in core}; p = N / 'sw.js'; p.write_text(fill(p.read_text(), v, h, files))
print('照顧卡 ver', v, h)
