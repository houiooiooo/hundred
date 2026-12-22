#!/usr/bin/env python3
"""百千世界公開版的清單：world/data/press.json（每期的標題）、world/data/gallery.json（畫作與刺青照片的檔名與比例）。
新刊不重跑也會出現（頁面自己讀 news/issues/），重跑只是讓開頁比較快。作品集有增減時要重跑，並另外重做 world/art 的縮圖拼圖（tools 說明見 world/README.md）。"""
import json, os, re
from PIL import Image, ImageOps
R = os.path.dirname(os.path.dirname(os.path.abspath(__file__))); W = os.path.join(R, 'world/data')
SEC = {'main': '反方', 'news': '新聞', 'now': '此刻', 'lesson': '意識科學', 'craft': '興趣的藝術', 'music': '音樂', 'tattoo': '刺青', 'lit': '文學', 'far': '遠方', 'astro': '塔羅與占星', 'own': '百千', 'alt': '反方'}
ORDER = ['main', 'news', 'now', 'lesson', 'craft', 'music', 'tattoo', 'lit', 'far', 'astro', 'own']
page = lambda i, k: os.path.exists(f'{R}/news/a/{i}-{k}.html')
out = []
for m in json.load(open(f'{R}/news/issues/index.json'))['issues']:
    i = m['id']; d = json.load(open(f'{R}/news/issues/{i}.json')); o = {'id': i, 'at': f'{i[9:11]}:{i[11:13]}', 'ed': 'night' if d.get('edition') == 'night' and 'items' in d else 'sp' if d.get('special') else 'day', 'no': int(d.get('issue_no') or m.get('issue_no') or 0) or None, 'art': d.get('art'), 'o': d.get('opening') or '', 'it': []}
    if d.get('special'): o['t'] = d['special']
    for n, x in enumerate(d.get('items') or [], 1):
        if x.get('title') and page(i, f'n{n}'): o['it'].append([f'n{n}', x.get('tag') or '夜刊', x['title']])
    for k in dict.fromkeys(list(d.get('order') or []) + ORDER + ['alt']):
        x = d.get(k)
        if isinstance(x, dict) and x.get('title') and page(i, k): o['it'].append([k, x['tag'] if d.get('special') and x.get('tag') else SEC.get(k, ''), x['title']])
    if o['it']: out.append(o)
json.dump({'issues': out}, open(f'{W}/press.json', 'w'), ensure_ascii=False, separators=(',', ':'))
g = {'p': [], 't': []}
for cat, pid, f in re.findall(r'data-cat="(paint|tattoo)" data-id="([PT]\d+)" href="[^"]*"><img src="img/gallery/([^"]+)"', open(f'{R}/works.html').read()):
    w, h = ImageOps.exif_transpose(Image.open(f'{R}/img/gallery/{f}')).size; g['p' if cat == 'paint' else 't'].append([pid, f, round(w / h, 3)])
json.dump(g, open(f'{W}/gallery.json', 'w'), separators=(',', ':'))
print(len(out), '期', sum(len(o['it']) for o in out), '篇；畫', len(g['p']), '刺青', len(g['t']), os.path.getsize(f'{W}/press.json'))
