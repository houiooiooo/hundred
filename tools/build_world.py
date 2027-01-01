#!/usr/bin/env python3
"""百千世界公開版的清單：world/data/press.json（每期的標題）、world/data/gallery.json（畫作與刺青照片的檔名與比例）。
另外從 world/index.html 產生五個單獨的工具頁：try/ 試貼、dj/ DJ 台、beast/ 合成獸、draw/ 抽塔羅、stars/ 星盤（改這四頁就改這裡的 TOOLS，或改 world/index.html 再重跑）。
新刊不重跑也會出現（頁面自己讀 news/issues/），重跑只是讓開頁比較快。作品集有增減時要重跑，並另外重做 world/art 的縮圖拼圖（tools 說明見 world/README.md）。"""
import json, os, re
from PIL import Image, ImageOps
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, 'world/data')
SEC = {'main': '反方', 'news': '新聞', 'now': '此刻', 'lesson': '意識科學', 'craft': '興趣的藝術', 'music': '音樂', 'tattoo': '刺青', 'lit': '文學', 'far': '遠方', 'astro': '塔羅與占星', 'work': '停留', 'own': '百千', 'alt': '反方'}
ORDER = ['main', 'news', 'now', 'lesson', 'craft', 'music', 'tattoo', 'lit', 'far', 'astro', 'work', 'own']
page = lambda i, k: os.path.exists(f'{R}/news/a/{i}-{k}.html')
out, outen, IX = [], [], json.load(open(f'{R}/news/issues/index.json'))['issues']; HAS = {m['id'] for m in IX}
for m in IX:  # 中文的進 press.json，英文版進 press-en.json（選英文的時候讀）；還沒有英文版的那一期，英文清單先放中文標題，標 Chinese only
    en = m.get('lang') == 'en'
    i = m['id']; d = json.load(open(f'{R}/news/issues/{i}.json')); o = {'id': i, 'at': f'{i[9:11]}:{i[11:13]}', 'ed': 'night' if d.get('edition') == 'night' and 'items' in d else 'sp' if d.get('special') else 'day', 'no': int(d.get('issue_no') or m.get('issue_no') or 0) or None, 'art': d.get('art'), 'o': d.get('opening') or '', 'it': []}
    if d.get('special'): o['t'] = d['special']
    for n, x in enumerate(d.get('items') or [], 1):
        if x.get('title') and page(i, f'n{n}'): o['it'].append([f'n{n}', x.get('tag') or '夜刊', x['title']])
    for k in dict.fromkeys(list(d.get('order') or []) + ORDER + ['alt']):
        x = d.get(k)
        if isinstance(x, dict) and x.get('title') and page(i, k): o['it'].append([k, x['tag'] if d.get('special') and x.get('tag') else SEC.get(k, ''), x['title']])
    if o['it']: (outen if en else out).append(o)
    if o['it'] and not en and f'{i}-en' not in HAS: outen.append({**o, 'it': [[k, 'Chinese only', t] for k, _, t in o['it']]})
json.dump({'issues': out}, open(f'{W}/press.json', 'w'), ensure_ascii=False, separators=(',', ':')); json.dump({'issues': outen}, open(f'{W}/press-en.json', 'w'), ensure_ascii=False, separators=(',', ':'))
g = {'p': [], 't': []}; OFF = set('P008 P096 P097 P098 P103 P104 P105 P106 P107 P108 P109 P110 P116 P118 P119 P122 P124 P127 P128 P129 P130 P131 P132 P135 P224 P231 P232 P133 P136 P249 P252 P253 P254 P257 P258 P259 P260 P261 P264 P267 P268 P269 P271 P273 P274 P276 P277 P279 P285 P289 P291 P294 P295 P296 P297 P300 P301 P303 P304 P305 P306 P308 P311 P312 P313 P315 P316 P324 P327 P328 P331 P335 P337 P338 P339 P340 P341'.split())  # 主編 2026-12-25 標了兩次要拿掉的畫（27 張、50 張），不進百千世界
for cat, pid, f in re.findall(r'data-cat="(paint|tattoo)" data-id="([PT]\d+)" href="[^"]*"><img src="img/gallery/([^"]+)"', open(f'{R}/works.html').read()):
    if pid in OFF: continue
    w, h = ImageOps.exif_transpose(Image.open(f'{R}/img/gallery/{f}')).size; g['p' if cat == 'paint' else 't'].append([pid, f, round(w / h, 3)])
json.dump(g, open(f'{W}/gallery.json', 'w'), separators=(',', ':'))
# 家裡客廳牆上那兩幅：每次打開隨機掛一張，所以每張另外做一個小檔（十幾 KB），不用整張拼圖抓下來。畫作是挑過、遠看也清楚的；刺青照全部
ART = 'P011 P016 P012 P004 P010 P015 P023 P206 P005 P007 P027 P032 P070 P064 P148 P139 P087 P140 P146 P089 P138 P151 P161 P164 P165 P166 P228 P262 P263 P270 P287 P288 P342 P221 P222 P193 P201 P218 P238 P352 P360 P361 P371 P378 P381 P383 P028 P085 P144 P037 P233 P074 P167 P035 P033 P153 P071 P229 P009 P076 P235 P043 P039 P145 P059 P040 P234 P236 P051 P090 P077 P088 P389 P390'
os.makedirs(f'{R}/world/art/w', exist_ok=True); w = {'p': [q for q in g['p'] if q[0] in ART.split()], 't': g['t']}
for pid, f, _ in w['p'] + w['t']:
    if not os.path.exists(o := f'{R}/world/art/w/{pid}.webp'): ImageOps.fit(ImageOps.exif_transpose(Image.open(f'{R}/img/gallery/{f}')).convert('RGB'), (332, 360), Image.LANCZOS).save(o, quality=74, method=6)
json.dump({k: [q[0] for q in L] for k, L in w.items()}, open(f'{R}/world/art/w/index.json', 'w'), separators=(',', ':'))
# 美術館牆上掛的：每張畫一個小檔，長邊 720（world/js/hall.js）
os.makedirs(f'{R}/world/art/h', exist_ok=True)
for pid, f, _ in g['p']:
    if not os.path.exists(o := f'{R}/world/art/h/{pid}.webp'): im = ImageOps.exif_transpose(Image.open(f'{R}/img/gallery/{f}')).convert('RGB'); im.thumbnail((720, 720), Image.LANCZOS); im.save(o, quality=62, method=5)

print(len(out), '期', sum(len(o['it']) for o in out), '篇；畫', len(g['p']), '刺青', len(g['t']), os.path.getsize(f'{W}/press.json'))

# 單獨的工具頁：同一個程式，打開直接是那個工具。網址後面加 ?embed 就是嵌在網站其他頁裡用的樣子
SITE = 'https://houiooiooo.github.io/hundred/'
EN = {'try': 'Try a tattoo on', 'dj': 'DJ decks', 'beast': 'Synthbeast', 'draw': 'Draw tarot', 'stars': 'Birth chart'}  # 裝到主畫面時的英文名（manifest-en.json）；頁面裡的字在 world/js/en.js
TOOLS = {
    'try': ('tattoo', '刺青試貼', '把圖貼在 3D 的身體上，看大小、角度和位置，存成圖片帶走。免費，不用註冊，圖只留在你的手機。刺青師也可以拿去跟客人討論。'),
    'dj': ('sound', 'DJ 台', '在手機上放歌的 DJ 台：兩軌、EQ、LOOP、效果、錄音。可以放自己的歌、語音備忘錄和螢幕錄影的聲音。免費，不用註冊，聲音只留在你的手機。'),
    'beast': ('creature', '合成獸', '一顆會發出聲音的蛋。拖聲音餵牠，拉大拉小換音高，疊起來就是一首，還能錄下來帶走。免費，不用註冊，聲音只留在你的手機。'),
    'draw': ('tarot', '抽塔羅', '一張桌子、78 張偉特牌。洗牌、抽牌、翻牌，每一張都有星、能量和意思。免費，不用註冊。'),
    'stars': ('stars', '星盤', '現在的天空，和你出生那一刻的天空。輸入生日就有完整的星盤，生日只留在你的手機。免費，不用註冊。'),
}
src = open(f'{R}/world/index.html').read()
# 工具頁一打開是安靜的（那裡沒有靜音鍵），走到路上才接上平常的聲音
LATE = '<script type="module">let q; const t = setInterval(() => { const p = window.__bw?.S.page; if (p && p !== "today") q = p; else if (p && q) { clearInterval(t); import(new URL("js/murmur.js", document.baseURI).href); } }, 400);</script>'
for d, (page_, name, desc) in TOOLS.items():
    s = src
    def sub(pat, to, n=1):
        global s
        s, k = re.subn(pat, lambda m: to, s, count=n, flags=re.S); assert k, (d, pat)
    url, title = f'{SITE}{d}/', f'{name} — 百千世界'
    sub(r'<title>.*?</title>', f'<title>{title}</title>\n<base href="../world/">\n<script>self.START="{page_}";if(/[?&]embed\\b/.test(location.search))document.documentElement.classList.add("emb")</script>')
    sub(r'<meta name="description" content="[^"]*">', f'<meta name="description" content="{desc}">')
    sub(r'<link rel="canonical" href="[^"]*">', f'<link rel="canonical" href="{url}">')
    sub(r'<meta property="og:title" content="[^"]*">', f'<meta property="og:title" content="{name}">'); sub(r'<meta property="og:description" content="[^"]*">', f'<meta property="og:description" content="{desc}">')
    sub(r'<meta property="og:url" content="[^"]*">', f'<meta property="og:url" content="{url}">'); sub(r'<meta property="og:image" content="[^"]*">', f'<meta property="og:image" content="{url}og.jpg">')
    sub(r'<meta name="apple-mobile-web-app-title" content="[^"]*">', f'<meta name="apple-mobile-web-app-title" content="{name}">')
    sub(r'href="manifest\.json"', f'href="../{d}/manifest.json"'); sub(r'href="icon-192\.png"', f'href="../{d}/icon-192.png"'); sub(r'href="icon-180\.png"', f'href="../{d}/icon-180.png"')
    sub(r'(?<=class="boot"><b>)百千世界', name)
    sub(r'<script type="module" src="js/murmur\.js"></script>\n' if d == 'beast' else r'<script type="module" src="js/murmur\.js"></script>', '' if d == 'beast' else LATE)  # 合成獸不接平常的聲音
    sub(r'<script defer src="\.\./news-card\.js[^"]*"></script>\n', '')  # 百千NEWS 只在首頁和世界跳，工具頁不跳（拿掉小卡時這行一起刪）
    if d == 'beast': sub(r'</body>', '<script defer src="../beast/off.js"></script>\n</body>')  # 離線版，只有從主畫面打開才動
    if d in ('draw', 'stars'): sub(r'</body>', f'<script defer src="../offline.js" data-k="{d}"></script>\n</body>')  # 抽塔羅、星盤的離線版，同樣只有從主畫面打開才動
    os.makedirs(f'{R}/{d}', exist_ok=True); open(f'{R}/{d}/index.html', 'w').write(s)
    json.dump({'name': name, 'short_name': name, 'start_url': './', 'scope': '../', 'display': 'standalone', 'background_color': '#f5f2ed', 'theme_color': '#f5f2ed', 'lang': 'zh-Hant', 'icons': [{'src': 'icon-192.png', 'sizes': '192x192', 'type': 'image/png'}, {'src': 'icon-512.png', 'sizes': '512x512', 'type': 'image/png', 'purpose': 'any maskable'}]}, open(f'{R}/{d}/manifest.json', 'w'), ensure_ascii=False)
    m = json.load(open(f'{R}/{d}/manifest.json')); json.dump({**m, 'name': EN[d], 'short_name': EN[d], 'lang': 'en'}, open(f'{R}/{d}/manifest-en.json', 'w'), ensure_ascii=False)
m = json.load(open(f'{R}/world/manifest.json')); json.dump({**m, 'name': 'Hundred World', 'short_name': 'Hundred World', 'lang': 'en'}, open(f'{R}/world/manifest-en.json', 'w'), ensure_ascii=False)
print('工具頁', ' '.join(TOOLS))
import runpy; runpy.run_path(f'{R}/tools/beast_offline.py')  # 合成獸離線版的清單，每次都要重算（它最後會接著算抽塔羅、星盤的 tool_offline.py）
