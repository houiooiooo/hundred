// 合成獸的離線版（主編 2026-12-24「照這樣做」）。只有從手機主畫面打開合成獸才會裝上（beast/off.js 裝的），
// 範圍只有三個：beast/、world/js/、world/vendor/（後兩個是合成獸在背後算聲音的程式要用的）。網站其他頁、百千報都不歸它管，不會被存成舊版。
// 清單 beast/files.json 上的檔案從手機裡拿，其他一律照常走網路、不存。換新版只在「重新打開」那一刻，開著的時候不會換。
const ROOT = new URL('./', self.location).href, META = ROOT + 'beast/__now', PAGE = ROOT + 'beast/index.html', FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//;
self.addEventListener('install', () => self.skipWaiting());
const meta = async () => { const r = await (await caches.open('beast-meta')).match(META); return r ? r.json() : {}; };
const box = async () => { const m = await meta(), v = m.now || m.next; return v ? caches.open('beast-' + v) : null; }; // 每次都問現在是哪一版，三個範圍才會一起換。剛裝好馬上重開，瀏覽器可能從自己的暫存拿頁面、沒有經過這裡，所以還沒換過就用剛存好的
async function turn() { // 打開頁面的時候：新版已經整包存好，就換過去，舊的才丟
  const m = await meta(); if (m.next && m.next !== m.now) { m.now = m.next; delete m.next; await (await caches.open('beast-meta')).put(META, new Response(JSON.stringify(m))); for (const k of await caches.keys()) if (/^beast-[0-9a-f]+$/.test(k) && k !== 'beast-' + m.now) await caches.delete(k); }
}
async function page(e) { await turn(); return (await (await box())?.match(PAGE)) || fetch(e.request); }
async function file(e, u) { // u 去掉問號後面的
  const c = await box(), hit = await c?.match(u); if (!hit) return fetch(e.request); if (!u.startsWith(ROOT + 'world/data/')) return hit;
  try { return await Promise.race([fetch(e.request).then(r => r.ok ? r : hit), new Promise((_, no) => setTimeout(no, 1500))]); } catch { return hit; } // 目錄之類的有網路就拿新的，等太久就用存著的
}
async function font(e) { const c = await caches.open('beast-font'), hit = await c.match(e.request.url); if (hit) return hit; const r = await fetch(e.request); if (r.ok) c.put(e.request.url, r.clone()).catch(() => { }); return r; }
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || /[?&]o=/.test(q.url)) return; // ?o= 是 off.js 在抓新版，一定要走網路
  const u = q.url.split(/[?#]/)[0];
  if (q.mode === 'navigate') { if (u === ROOT + 'beast/' || u === PAGE) e.respondWith(page(e)); return; }
  if (FONT.test(q.url)) return void e.respondWith(font(e)); if (u.startsWith(ROOT + 'world/') || u.startsWith(ROOT + 'beast/') && u !== ROOT + 'beast/files.json') e.respondWith(file(e, u));
});
