// 合成獸離線版：從主畫面打開才動。把清單上的檔案一個一個存進手機、對過內容，全部都在才說「離線可用」。合成獸自己的程式完全沒有動
(async () => {
  const app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || /[?&]app\b/.test(location.search);
  if (!app || self !== top || !('serviceWorker' in navigator) || !self.caches || !crypto.subtle) return;
  const ROOT = new URL('../', document.currentScript?.src || new URL('../beast/off.js', document.baseURI)).href, META = ROOT + 'beast/__now', LIST = ROOT + 'beast/files.json', T = [];
  const el = document.createElement('p'); el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;left:50%;top:calc(66px + env(safe-area-inset-top));transform:translateX(-50%);z-index:70;margin:0;padding:6px 14px;border-radius:16px;background:rgba(255,253,248,.92);color:#1a1a1a;font:14px/1.4 "Noto Serif TC","Songti TC",serif;box-shadow:0 1px 8px rgba(30,20,10,.18);white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .5s';
  document.documentElement.append(el); const say = (t, ms) => { T.forEach(clearTimeout); T.length = 0; el.textContent = t; el.style.opacity = 1; if (ms) T.push(setTimeout(() => { el.style.opacity = 0; }, ms)); };
  let vd = '', vt = '', vT = 0; const putVer = () => { const b = document.querySelector('.zo-b'); if (!b) return false; let s = b.querySelector('.zo-ver'); if (!s) { s = document.createElement('small'); s.className = 'zo-ver'; s.style.cssText = 'position:absolute;right:12px;bottom:max(2px,calc(env(safe-area-inset-bottom) - 18px));font:10px/1 "Barlow Condensed",system-ui,sans-serif;letter-spacing:.04em;color:#f3eee6;opacity:.4;pointer-events:none;white-space:nowrap'; b.append(s); } if (s.textContent !== vt) s.textContent = vt; return true; };
  const stamp = (d, nx) => { if (d) vd = d; if (!vd && !nx) return; vt = 'ver ' + (vd || '?') + (nx && nx !== vd ? ' \u2192 ' + nx : ''); if (!putVer() && !vT) { let n = 0; vT = setInterval(() => { if (putVer() || ++n > 240) { clearInterval(vT); vT = 0; } }, 500); } }; // 主編 2026-12-25：「加一行小字」「這樣我看到才知道最新版」。日期是清單上的 d（tools/beast_offline.py 在有改的時候寫的，台北時間）
  const J = r => r.json(), hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join(''), song = p => p.startsWith('world/food/') && p.endsWith('.mp3');
  const box = v => caches.open('beast-' + v), desk = await caches.open('beast-meta'), meta = async () => { const r = await desk.match(META); return r ? r.json() : {}; };
  const count = async (c, L) => { const R = await Promise.all(L.f.map(([p]) => c.match(ROOT + p).then(r => !!r))); return { miss: L.f.filter((_, i) => !R[i]), song: L.f.filter(([p], i) => R[i] && song(p)).length, songs: L.f.filter(([p]) => song(p)).length }; }; // 真的去手機裡找一遍
  const guard = async () => { const S = ['beast/', 'world/js/', 'world/vendor/'], R = await Promise.all(S.map(async s => { const r = await navigator.serviceWorker.getRegistration(ROOT + s), n = navigator.serviceWorker.register(ROOT + 'beast-sw.js', { scope: ROOT + s }).catch(() => r); return r?.active && r.scope === ROOT + s ? r : n; })); return Promise.all(R.map(r => new Promise(ok => { if (!r) return ok(false); const go = () => r.active && ok(true); go(); const w = r.installing || r.waiting; w?.addEventListener('statechange', go); setTimeout(() => ok(!!r.active), 8000); }))).then(L => L.every(Boolean)); };
  const have = async v => { const r = await (await box(v)).match(LIST); return r ? r.json() : null; };

  let m = await meta(), L = m.now && await have(m.now), ready = false; const armed = guard();
  const tell = async (L, v) => { const n = await count(await box(v), L); if (n.miss.length) return n; if (!await armed) return { ...n, miss: ['sw'] }; say(`離線可用，聲音 ${n.song}／${n.songs}`, 7000); return n; };
  if (L) { const n = await tell(L, m.now); ready = !n.miss.length; } else if (m.next && (L = await have(m.next))) { const n = await tell(L, m.next); ready = !n.miss.length; } stamp(L?.d);

  const fonts = async () => { const c = await caches.open('beast-font'); for (const { name: u } of performance.getEntriesByType('resource')) if (/^https:\/\/fonts\.(googleapis|gstatic)\.com\/./.test(u) && !await c.match(u)) { const r = await fetch(u); if (r.ok) await c.put(u, r); } }; // 畫面上用到的字也留著，離線才不會換字體
  // 有網路就看看有沒有新版；沒存完的從斷掉的地方接著存
  const get = async n => { const r = await fetch(`${LIST}?t=${Date.now()}${n}`, { cache: 'no-store' }); if (!r.ok) throw new Error('list'); return J(r); };
  async function pull(L, again) {
    const c = await box(L.v), old = (await caches.keys()).filter(k => /^beast-[0-9a-f]+$/.test(k) && k !== 'beast-' + L.v), H = async (c, u) => (await c.match(u))?.headers.get('X-H'), Q = [], odd = []; let full = false;
    for (const f of L.f) if (await H(c, ROOT + f[0]) !== f[2]) Q.push(f); const all = L.f.length, show = () => { if (!ready) say(full ? `手機空間不夠，還差 ${Q.length + busy} 個檔案` : `正在存進手機　${all - Q.length - busy}／${all}`); }; let busy = 0, fail = 0;
    const put = (u, b, type, h) => c.put(u, new Response(b, { headers: { 'Content-Type': type, 'Content-Length': b.byteLength, 'X-H': h } })); show();
    const one = async f => { const [p, , h] = f, u = ROOT + p; for (const k of old) { const o = await caches.open(k), r = await o.match(u); if (r?.headers.get('X-H') === h) return put(u, await r.arrayBuffer(), r.headers.get('Content-Type'), h); }
      const r = await fetch(`${u}?o=${h}${again ? Date.now() : ''}`, { cache: 'no-store' }); if (!r.ok) throw new Error(p); const b = await r.arrayBuffer(), x = await hex(b); if (x !== h) { if (!again) { odd.push(f); return; } } await put(u, b, r.headers.get('Content-Type') || '', h); };
    const lane = async () => { for (let f; !full && fail < 6 && (f = Q.shift());) { busy++; try { await one(f); } catch (e) { fail++; if (e?.name === 'QuotaExceededError') full = true; Q.push(f); if (!full) await new Promise(r => setTimeout(r, 900)); } busy--; show(); } };
    await Promise.all([0, 1, 2, 3, 4].map(lane));
    if (odd.length && !again && !Q.length) return pull(await get('b'), true); // 網站剛更新、清單和檔案對不上：清單重拿一次，以現在網站上的為準
    if (Q.length) { if (!ready) say(full ? `手機空間不夠，還差 ${Q.length} 個檔案` : `還沒存完，差 ${Q.length} 個。連著網路再打開一次`); return; }
    const n = await count(c, L); if (n.miss.length) { if (!ready) say(`還沒存完，差 ${n.miss.length} 個。連著網路再打開一次`); return; }
    await c.put(LIST, new Response(JSON.stringify(L), { headers: { 'Content-Type': 'application/json' } })); m = await meta(); if (m.now !== L.v) { m.next = L.v; await desk.put(META, new Response(JSON.stringify(m))); if (ready) stamp(null, L.d || '?'); } // 新版存好了：箭頭後面是下次打開會換成的那一版
    navigator.storage?.persist?.().catch(() => { }); if (!ready) { const q = await tell(L, L.v); ready = !q.miss.length; if (!ready) say('存好了，但手機沒讓它裝起來。關掉再打開一次'); else stamp(L.d); }
  }
  setTimeout(() => fonts().catch(() => { }), 9000);
  try { const N = await get('a'); if (!ready || N.v !== (m.next || m.now)) await pull(N); } catch (e) { console.warn(e); if (!ready) { const n = L ? (await count(await box(L.v), L)).miss.length : 0; say(n ? `還沒存完，差 ${n} 個。連著網路再打開一次` : '還沒存進手機。連著網路再打開一次'); } }
})().catch(e => console.warn('off', e));
