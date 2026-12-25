// 照顧卡的離線版，做法照 note/sw.js。只管 care/，不碰網站其他頁和別的離線版。版本、清單由 tools/care_build.py 填
const VER = '12/25 19:12', C = 'care-5352e6c66135', FILES = {"index.html": "776a7e94c4dd", "app.css": "7a51ea627534", "app.js": "88136f97e88c", "lang.js": "086aafaebbd7", "manifest.json": "102b9931a6fa", "font/zh.woff2": "ec1fa976e77f", "font/title.woff2": "fcb4d203eede", "font/text.woff2": "b023143e26c9"}, HOME = new URL('./', self.location).href;
// 剛推上線的幾分鐘，網站會新舊檔案混著給。每個檔案對過指紋才收，有一個對不上就整包不換，下次再來
const take = async (c, f) => { const h = FILES[f], r = await fetch(`${HOME}${f}?v=${h}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer(), d = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (d !== h) throw new Error('舊檔 ' + f); await c.put(HOME + f, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); try { await Promise.all(Object.keys(FILES).map(f => take(c, f))); } catch (x) { await caches.delete(C); throw x; } await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('care-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !u.startsWith(HOME) || /\.(png|jpg)$/.test(u)) return; // 圖示直接跟網站拿
  e.respondWith(caches.open(C).then(c => c.match(q.mode === 'navigate' ? HOME + 'index.html' : u)).then(r => r || fetch(q)));
});
