// 筆記本的離線版。放在 note/ 裡，只管 note/，不碰網站其他頁和別的離線版（合成獸、塔羅、星盤各有各的）。
// 版本、清單由 build.py 填。新版整包存好才算數，開著的時候不換，下次打開才換。
const VER = '12/25 17:55', C = 'note-16589854ee78', FONT = 'note-font', FILES = ["index.html", "app.css", "app.js", "parse.js", "food.js", "manifest.json", "write-180.png", "write-192.png", "write-512.png", "font/num.css", "font/zh.css", "font/files.json", "font/num-400.woff2", "font/num-500.woff2", "font/ui-300.woff2"], HOME = new URL('./', self.location).href;
self.addEventListener('install', e => e.waitUntil((async () => { const c = await caches.open(C); await c.addAll(FILES.map(f => new Request(HOME + f, { cache: 'reload' }))); if (self.registration.active) for (const w of await self.clients.matchAll({ includeUncontrolled: true })) w.postMessage({ ver: VER }); })()));
self.addEventListener('activate', e => e.waitUntil((async () => { for (const k of await caches.keys()) if (k.startsWith('note-') && k !== C && k !== FONT) await caches.delete(k); await self.clients.claim(); })()));
self.addEventListener('message', e => { if (e.data === 'go') self.skipWaiting(); });
self.addEventListener('fetch', e => {
  const q = e.request, u = q.url.split(/[?#]/)[0]; if (q.method !== 'GET' || !u.startsWith(HOME)) return;
  if (q.mode === 'navigate') return void e.respondWith(caches.open(C).then(c => c.match(HOME + 'index.html')).then(r => r || fetch(q)));
  if (u.endsWith('.woff2')) return void e.respondWith(caches.open(FONT).then(async c => { const h = await c.match(u) || await caches.match(u); if (h) return h; const r = await fetch(q); if (r.ok) c.put(u, r.clone()).catch(() => { }); return r; }));
  e.respondWith(caches.open(C).then(c => c.match(u)).then(r => r || fetch(q)));
});
