// Djnote 的離線版。放在 djnote/ 裡，只管 djnote/，不碰筆記本、網站其他頁和別的離線版。
// 版本、清單由 tools/djnote_build.py 填。新版整包存好才算數，開著的時候不換，下次打開才換。
const VER = '12/25 19:12', C = 'djnote-f15171eb2760', FONT = 'djnote-font', FILES = {"index.html": "93b5eda26c3a", "app.css": "d949b641216f", "app.js": "7010984d9879", "manifest.json": "44c9b502c789", "font/num.css": "ebfcf9ddb8d2", "font/zh.css": "0b8cf36b9351", "font/files.json": "9511c5bc5643", "font/num-400.woff2": "8048ac209bec", "font/num-500.woff2": "8197bf53615d", "font/ui-300.woff2": "5f3dbe5f4d08"}, HOME = new URL('./', self.location).href;
// 剛推上線的幾分鐘，網站會新舊檔案混著給。每個檔案對過指紋才收，有一個對不上就整包不換，下次再來
const take = async (c, f) => { const h = FILES[f], r = await fetch(`${HOME}${f}?v=${h}`, { cache: 'reload' }); if (!r.ok) throw new Error(f); const b = await r.arrayBuffer(), d = [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].map(x => x.toString(16).padStart(2, '0')).join('').slice(0, 12); if (d !== h) throw new Error('舊檔 ' + f); await c.put(HOME + f, new Response(b, { headers: { 'Content-Type': r.headers.get('Content-Type') || '' } })); };
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); try { await Promise.all(Object.keys(FILES).map(f => take(c, f))); } catch (x) { await caches.delete(C); throw x; } if (self.registration.active) for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage({ ver: VER }); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('djnote-') && k !== C && k !== FONT) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') e.waitUntil(self.skipWaiting()); });
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !u.startsWith(HOME) || u.endsWith('.png')) return; // 圖示直接跟網站拿
  if (q.mode === 'navigate') return void e.respondWith(caches.open(C).then(c => c.match(HOME + 'index.html')).then(r => r || fetch(q)));
  if (u.endsWith('.woff2')) return void e.respondWith(caches.open(FONT).then(async c => { const h = await c.match(u) || await caches.match(u); if (h) return h; const r = await fetch(q); if (r.ok) c.put(u, r.clone()).catch(() => { }); return r; }));
  e.respondWith(caches.open(C).then(c => c.match(u)).then(r => r || fetch(q)));
});
