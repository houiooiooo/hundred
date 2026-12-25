#!/usr/bin/env python3
"""抽塔羅、星盤離線版的清單 draw/files.json、stars/files.json（合成獸的另外在 beast_offline.py）。
f：[路徑, 大小, 內容指紋]。v：整包的指紋。d：這一版是哪天幾點做的（台北），內容有改才換；畫面右下角那行小字「ver 12/25 13:33」用，跟合成獸同一個寫法。
t：頁面上會出現的字，css：字型樣式表的網址（offline.js 照這兩個把用得到的字型存進手機）。
world/js、world/css、world/vendor、world/cards、world/sky、world/globe、draw/、stars/ 或 offline.js 有改，推之前跑一次，主畫面上的才會知道有新版。
build_world.py 和 sync.sh 會自動跑。只查不寫：python3 tools/tool_offline.py --check（清單跟檔案對不上就回報錯誤）"""
import datetime, glob, hashlib, json, os, re, sys, zoneinfo
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
BASE = ['app', 'book', 'glyph', 'feel', 'save', 'store', 'stage', 'lang']  # 兩頁都會出現字的程式
TOOLS = {  # 自己的圖、會出現字的程式、另外會出現字的檔案
    'draw': (['world/cards/*'], ['tarot', 'tarot-data', 'shuffle'], []),
    'stars': (['world/sky/*', 'world/globe/*'], ['stars', 'chart', 'cities', 'globe'], ['world/globe/globe.json']),
}
read = lambda p: open(f'{R}/{p}', encoding='utf-8').read()
bad = False
for k, (art, js, more) in TOOLS.items():
    F = f'{R}/{k}/files.json'
    L = [p for g in ('world/js/*.js', 'world/css/*.css', 'world/vendor/*', *art) for p in sorted(glob.glob(f'{R}/{g}')) if os.path.isfile(p)]
    L += [f'{R}/world/data/{f}.json' for f in ('press', 'press-en', 'dog', 'events', 'gallery', 'charlie')] + [f'{R}/{k}/{f}' for f in ('index.html', 'manifest.json', 'manifest-en.json', 'icon-180.png', 'icon-192.png', 'story.jpg')] + [f'{R}/offline.js']
    f = [[os.path.relpath(p, R), os.path.getsize(p), hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]] for p in L]
    page = read(f'{k}/index.html'); txt = page + ''.join(read(f'world/js/{x}.js') for x in BASE + js) + ''.join(read(x) for x in more)
    t = ''.join(sorted({c for c in txt if c >= ' '} | {c for c in read('world/js/en.js') if ' ' <= c < '\u2e80'}))  # 英文版只多拉丁字母和標點
    css = list(dict.fromkeys(u.replace('&amp;', '&') for u in re.findall(r'https://fonts\.googleapis\.com/css2\?[^"\'`\s<>]+', page + read('world/js/lang.js'))))
    v = hashlib.sha256(json.dumps([[x for x in f if not x[0].startswith('world/data/')], t, css]).encode()).hexdigest()[:12]
    old = json.load(open(F)) if os.path.exists(F) else None
    if '--check' in sys.argv:
        ok = bool(old) and old['v'] == v; print(k, '清單對得上' if ok else '清單過期了，跑 python3 tools/tool_offline.py'); bad |= not ok; continue
    d = old['d'] if old and old.get('v') == v and old.get('d') else datetime.datetime.now(zoneinfo.ZoneInfo('Asia/Taipei')).strftime('%-m/%-d %H:%M')
    json.dump({'v': v, 'd': d, 'css': css, 't': t, 'f': f}, open(F, 'w'), ensure_ascii=False, separators=(',', ':'))
    print(f'{k} 離線清單', len(f), '個檔案', round(sum(x[1] for x in f) / 1e6, 1), 'MB', len(t), '個字', v, d)
if '--check' in sys.argv: sys.exit(bad)
