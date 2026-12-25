// 抽塔羅、星盤的離線版（主編 2026-12-25「星盤和塔羅做吧」）。做法照合成獸的 beast-sw.js，另外一支，合成獸那支沒有動。位置要在網站根目錄，不能搬。
// 只有從手機主畫面打開抽塔羅或星盤才會裝上（offline.js 裝的），各自只管自己那一頁：draw/ 或 stars/。網站其他頁、百千報、合成獸都不歸它管，不會被存成舊版。
// 清單（draw/files.json、stars/files.json）上的檔案和存過的字型從手機裡拿，其他一律照常走網路、不存。換新版只在「重新打開」那一刻，開著的時候不會換。
const ROOT = new URL('./', self.location).href, K = new URL(self.registration.scope).pathname.split('/').filter(Boolean).pop(), HOME = ROOT + K + '/', META = HOME + '__now', PAGE = HOME + 'index.html';
const FONT = /^https:\/\/fonts\.(googleapis|gstatic)\.com\//, OLD = new RegExp(`^${K}-[0-9a-f]{12}$`);
self.addEventListener('install', () => self.skipWaiting());
const desk = () => caches.open(K + '-meta'), meta = async () => { const r = await (await desk()).match(META); return r ? r.json() : {}; };
const box = async () => { const m = await meta(), v = m.now || m.next; return v ? caches.open(`${K}-${v}`) : null; }; // 每次都問現在是哪一版。剛裝好馬上重開，瀏覽器可能從自己的暫存拿頁面、沒有經過這裡，所以還沒換過就用剛存好的
async function turn() { // 打開頁面的時候：新版已經整包存好，就換過去，舊的才丟
  const m = await meta(); if (m.next && m.next !== m.now) { m.now = m.next; delete m.next; await (await desk()).put(META, new Response(JSON.stringify(m))); for (const k of await caches.keys()) if (OLD.test(k) && k !== `${K}-${m.now}`) await caches.delete(k); }
}
async function page(e) { await turn(); return (await (await box())?.match(PAGE)) || fetch(e.request); }
async function file(e, u) { // u 去掉問號後面的
  const c = await box(), hit = await c?.match(u); if (!hit) return fetch(e.request); if (!u.startsWith(ROOT + 'world/data/')) return hit;
  try { return await Promise.race([fetch(e.request).then(r => r.ok ? r : hit), new Promise((_, no) => setTimeout(no, 1500))]); } catch { return hit; } // 目錄之類的有網路就拿新的，等太久就用存著的
}
async function font(e) { // 存過的字型從手機拿；沒存過的（例如訪客自己打的名字用到的字）照常抓，順手留著
  const c = await caches.open(K + '-font'), hit = await c.match(e.request.url, { ignoreVary: true }); if (hit) return hit;
  const r = await fetch(e.request); if (r.ok && e.request.mode === 'cors') { const k = r.clone(); k.arrayBuffer().then(b => c.put(e.request.url, new Response(b, { headers: { 'Content-Type': k.headers.get('Content-Type') || 'font/woff2' } }))).catch(() => { }); } return r;
}
self.addEventListener('fetch', e => {
  const q = e.request; if (q.method !== 'GET' || /[?&]o=/.test(q.url)) return; // ?o= 是 offline.js 在抓新版，一定要走網路
  const u = q.url.split(/[?#]/)[0];
  if (q.mode === 'navigate') { if (u === HOME || u === PAGE) e.respondWith(page(e)); return; }
  if (FONT.test(q.url)) { if (q.cache !== 'no-store') e.respondWith(font(e)); return; } // no-store 是 offline.js 在存字型，也走網路
  if (u === ROOT + 'offline.js' || u.startsWith(ROOT + 'world/') || u.startsWith(HOME) && u !== HOME + 'files.json') e.respondWith(file(e, u));
});
