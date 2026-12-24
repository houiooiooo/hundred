#!/usr/bin/env python3
"""合成獸離線版的清單 beast/files.json：[路徑, 大小, 內容指紋]，v 是整包的指紋。
world/js、world/css、world/vendor、world/food、world/skin 或 beast/ 有改，推之前跑一次，主畫面上的合成獸才會知道有新版。
只查不寫：python3 tools/beast_offline.py --check（清單跟檔案對不上就回報錯誤）"""
import glob, hashlib, json, os, sys
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); F = f'{R}/beast/files.json'
L = [p for g in ('world/js/*.js', 'world/css/*.css', 'world/vendor/*', 'world/food/*', 'world/skin/*') for p in sorted(glob.glob(f'{R}/{g}')) if os.path.isfile(p)] + [f'{R}/world/data/{f}.json' for f in ('press', 'press-en', 'dog', 'events', 'gallery')] + [f'{R}/beast/{f}' for f in ('index.html', 'off.js', 'manifest.json', 'manifest-en.json', 'icon-180.png', 'icon-192.png')]
f = [[os.path.relpath(p, R), os.path.getsize(p), hashlib.sha256(open(p, 'rb').read()).hexdigest()[:16]] for p in L]
o = {'v': hashlib.sha256(json.dumps([x for x in f if not x[0].startswith('world/data/')]).encode()).hexdigest()[:12], 'f': f}
if '--check' in sys.argv: ok = os.path.exists(F) and json.load(open(F))['v'] == o['v']; print('清單對得上' if ok else '清單過期了，跑 python3 tools/beast_offline.py'); sys.exit(not ok)
json.dump(o, open(F, 'w'), separators=(',', ':')); print('合成獸離線清單', len(f), '個檔案', round(sum(x[1] for x in f) / 1e6, 1), 'MB', o['v'])
