// 照顧卡的離線版，做法照 note/sw.js。只管 care/，不碰網站其他頁和別的離線版。版本、清單由 tools/care_build.py 填
const VER = '12/25 19:21', C = 'care-461b20fea23d', FILES = {"index.html": "46d65ea68ed6", "app.css": "da23bab4a0bc", "app.js": "bae0b20838a1", "lang.js": "086aafaebbd7", "manifest.json": "f1530c19be67", "font/zh.woff2": "5d6518d03dfb", "font/title.woff2": "fcb4d203eede", "font/text.woff2": "b023143e26c9", "img/1.jpg": "318c213da679", "img/2.jpg": "4c8d1a87d5cf", "img/3.jpg": "a7bc93a79e92", "img/4.jpg": "269e86013b7f", "img/5.jpg": "3361f72a7cea", "img/6.jpg": "565f94695cf6", "img/7.jpg": "c101401cf504", "img/8.jpg": "874fcd75e96d", "img/paper.jpg": "b0573ae8074c"}, HOME = new URL('./', self.location).href;
// 剛推上線的幾分鐘，網站會新舊檔案混著給。每個檔案對過指紋才收，有一個對不上就整包不換，下次再來
const take = async (c, f) => { const h = FILES[f], r = await fetch(`${HOME}${f}?v=${h}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer(), d = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (d !== h) throw new Error('舊檔 ' + f); await c.put(HOME + f, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); try { await Promise.all(Object.keys(FILES).map(f => take(c, f))); } catch (x) { await caches.delete(C); throw x; } await self.skipWaiting(); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('care-') && k !== C) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !u.startsWith(HOME) || /\/(care-\d+\.png|og\.jpg)$/.test(u)) return; // 圖示直接跟網站拿
  e.respondWith(caches.open(C).then(c => c.match(q.mode === 'navigate' ? HOME + 'index.html' : u)).then(r => r || fetch(q)));
});
