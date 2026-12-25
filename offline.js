// 抽塔羅、星盤的離線版（主編 2026-12-25「星盤和塔羅做吧」）。做法照合成獸的 beast/off.js，另外寫一份兩頁共用的：<script defer src="../offline.js" data-k="draw">。
// 從主畫面打開才動：把清單（draw/files.json、stars/files.json）上的檔案一個一個存進手機、對過內容，頁面上會出現的字的字型也一起存，全部都在才說「離線可用」。
// 畫面要乾淨（主編 2026-12-25：「塔羅和星盤要做乾淨，以免影響氛圍，可以右下角出現一下就消失，只是要確認而已」）：只在右下角、下面那排上方出一行小字，幾秒就淡掉。
// 「ver 12/25 13:33」是手機裡這一版做好的時間，樣子照合成獸右下角那行（beast/off.js）；新版在背後存好了會出「ver 舊 → 新」，下次打開換上。塔羅、星盤自己的程式完全沒有動。
// 這支不在 world/js 裡，中英文自己帶（不靠 en.js），改這支不會動到合成獸的離線清單
(async () => {
  const me = document.currentScript, K = me?.dataset.k, app = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches || /[?&]app\b/.test(location.search);
  if (!K || !app || self !== top || !('serviceWorker' in navigator) || !self.caches || !crypto.subtle) return;
  const ROOT = new URL('./', me.src).href, HOME = ROOT + K + '/', META = HOME + '__now', LIST = HOME + 'files.json', T = [];
  const el = document.createElement('small'); el.setAttribute('role', 'status'); el.style.cssText = 'position:fixed;right:8px;bottom:71px;z-index:70;padding:4px 7px 3px;border-radius:9px;background:rgba(24,18,14,.46);font:10px/1 "Barlow Condensed",system-ui,sans-serif;letter-spacing:.04em;color:#f3eee6;white-space:nowrap;pointer-events:none;opacity:0;transition:opacity .6s'; // 牌背、牌堆、星空上都要看得到，所以墊一小塊暗底
  document.documentElement.append(el); const say = (t, ms) => { T.forEach(clearTimeout); T.length = 0; el.textContent = t; el.style.opacity = .9; if (ms) T.push(setTimeout(() => { el.style.opacity = 0; }, ms)); }, tx = (zh, en) => self.bwLang?.get() === 'en' ? en : zh, LONG = 10000;
  const J = r => r.json(), hex = async b => [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map(v => v.toString(16).padStart(2, '0')).join('');
  const box = v => caches.open(`${K}-${v}`), ink = () => caches.open(K + '-font'), desk = await caches.open(K + '-meta'), meta = async () => { const r = await desk.match(META); return r ? r.json() : {}; }, keep = o => desk.put(META, new Response(JSON.stringify(o)));
  const count = async (c, L) => { const R = await Promise.all(L.f.map(([p]) => c.match(ROOT + p).then(r => !!r))); return { miss: L.f.filter((_, i) => !R[i]) }; }; // 真的去手機裡找一遍
  const guard = async () => { const r = await navigator.serviceWorker.getRegistration(HOME), n = navigator.serviceWorker.register(ROOT + 'offline-sw.js', { scope: HOME }).catch(() => r), g = r?.active && r.scope === HOME ? r : await n; return new Promise(ok => { if (!g) return ok(false); const go = () => g.active && ok(true); go(); const w = g.installing || g.waiting; w?.addEventListener('statechange', go); setTimeout(() => ok(!!g.active), 8000); }); };
  const have = async v => { const r = await (await box(v)).match(LIST); return r ? r.json() : null; };

  let m = await meta(), L = m.now && await have(m.now), ready = false, cur = ''; const armed = guard(); // cur：現在用的這一版的時間
  const tell = async (L, v) => { const n = await count(await box(v), L); if (n.miss.length) return n; if (!await armed) return { ...n, miss: ['sw'] }; cur = L.d || '?'; say(tx('離線可用 ', 'Works offline · ') + 'ver ' + cur, 6000); return n; };
  if (L) { const n = await tell(L, m.now); ready = !n.miss.length; } else if (m.next && (L = await have(m.next))) { const n = await tell(L, m.next); ready = !n.miss.length; }

  // ── 字型：Google 把一套中文字切成一百多小塊。這裡只存清單上的字（L.t）用得到的那幾塊，離線才不會換字體 ──
  const net = (u, ms) => { const a = new AbortController(), t = setTimeout(() => a.abort(), ms); return fetch(u, { cache: 'no-store', signal: a.signal }).finally(() => clearTimeout(t)); }; // 字型的網站連不上或不回的時候不要一直等，塔羅、星盤的檔案照存
  const span = s => s.split(',').map(p => { p = p.trim().replace(/^u\+/i, ''); const [a, b] = p.includes('-') ? p.split('-') : [p.replace(/\?/g, '0'), p.replace(/\?/g, 'f')]; return [parseInt(a, 16), parseInt(b, 16)]; });
  async function plan(L) { // 要哪幾個字型檔。樣式表拿不到就回 null，下次連網打開再說
    const cps = [...new Set([...L.t].map(x => x.codePointAt(0)))].sort((a, b) => a - b), hit = ([a, b]) => { let lo = 0, hi = cps.length; while (lo < hi) { const i = lo + hi >> 1; cps[i] < a ? lo = i + 1 : hi = i; } return cps[lo] <= b; }, want = new Set(), sheets = [];
    for (const u of L.css) {
      let css; try { const r = await net(u, 8000); if (!r.ok) return null; css = await r.text(); } catch { return null; }
      for (const b of css.match(/@font-face\s*{[^}]*}/g) || []) { const f = b.match(/url\(["']?(https:\/\/fonts\.gstatic\.com\/[^)"'\s]+)/)?.[1], r = b.match(/unicode-range:\s*([^;}]+)/i)?.[1]; if (f && (!r || span(r).some(hit))) want.add(f); } sheets.push([u, css]);
    }
    return { want: [...want], sheets };
  }
  const lack = async P => { const c = await ink(); return (await Promise.all(P.want.map(u => c.match(u, { ignoreVary: true })))).flatMap((r, i) => r ? [] : [P.want[i]]); };
  async function type(L, P, tick) { // 照 plan 存；全部到齊才記「這一版的字型存過了」
    const c = await ink(), Q = await lack(P), put = (u, b, t) => c.put(u, new Response(b, { headers: { 'Content-Type': t } })), CSS = 'text/css; charset=utf-8'; let busy = 0, fail = 0, full = false;
    const old = await Promise.all(P.sheets.map(async ([u]) => (await c.match(u, { ignoreVary: true }))?.text())); for (const [i, [u, s]] of P.sheets.entries()) if (old[i] == null) await put(u, s, CSS); // 第一次：樣式表先放，字型一塊一塊補上
    const lane = async () => { for (let u; !full && fail < 6 && (u = Q.shift());) { busy++; try { const r = await net(u, 20000); if (!r.ok) throw new Error(u); await put(u, await r.arrayBuffer(), r.headers.get('Content-Type') || 'font/woff2'); } catch (e) { fail++; if (e?.name === 'QuotaExceededError') full = true; Q.push(u); if (!full) await new Promise(r => setTimeout(r, 900)); } busy--; tick?.(Q.length + busy); } };
    await Promise.all([0, 1, 2, 3, 4].map(lane)); if (Q.length) return false;
    let moved = false; for (const [i, [u, s]] of P.sheets.entries()) if (old[i] != null && old[i] !== s) { await put(u, s, CSS); moved = true; }
    if (moved) { const ok = new Set([...P.want, ...L.css]); for (const q of await c.keys()) if (!ok.has(q.url)) await c.delete(q); } // Google 換了字型的版本：新的到齊才換樣式表，舊的那批丟掉
    const o = await meta(); o.font = L.v; await keep(o); return true;
  }

  // 有網路就看看有沒有新版；沒存完的從斷掉的地方接著存
  const get = async n => { const r = await fetch(`${LIST}?t=${Date.now()}${n}`, { cache: 'no-store' }); if (!r.ok) throw new Error('list'); return J(r); };
  async function pull(L, again) {
    const re = new RegExp(`^${K}-[0-9a-f]{12}$`), c = await box(L.v), old = (await caches.keys()).filter(k => re.test(k) && k !== `${K}-${L.v}`), H = async (c, u) => (await c.match(u))?.headers.get('X-H'), Q = [], odd = []; let full = false;
    for (const f of L.f) if (await H(c, ROOT + f[0]) !== f[2]) Q.push(f);
    const P = (await meta()).font === L.v ? null : await plan(L); let FQ = P ? (await lack(P)).length : 0; // 字型也算進進度裡
    const all = L.f.length + (P ? P.want.length : 0), show = () => { if (!ready) { const n = Q.length + busy + FQ; full ? say(tx(`手機空間不夠，還差 ${n} 個檔案`, `Your phone is full. ${n} files to go.`), LONG) : say(tx(`存進手機 ${all - n}／${all}`, `Saving ${all - n}/${all}`)); } }; let busy = 0, fail = 0;
    const put = (u, b, type, h) => c.put(u, new Response(b, { headers: { 'Content-Type': type, 'Content-Length': b.byteLength, 'X-H': h } })); show();
    const one = async f => { const [p, , h] = f, u = ROOT + p; for (const k of old) { const o = await caches.open(k), r = await o.match(u); if (r?.headers.get('X-H') === h) return put(u, await r.arrayBuffer(), r.headers.get('Content-Type'), h); }
      const r = await fetch(`${u}?o=${h}${again ? Date.now() : ''}`, { cache: 'no-store' }); if (!r.ok) throw new Error(p); const b = await r.arrayBuffer(), x = await hex(b); if (x !== h) { if (!again) { odd.push(f); return; } } await put(u, b, r.headers.get('Content-Type') || '', h); };
    const lane = async () => { for (let f; !full && fail < 6 && (f = Q.shift());) { busy++; try { await one(f); } catch (e) { fail++; if (e?.name === 'QuotaExceededError') full = true; Q.push(f); if (!full) await new Promise(r => setTimeout(r, 900)); } busy--; show(); } };
    await Promise.all([0, 1, 2, 3, 4].map(lane));
    if (odd.length && !again && !Q.length) return pull(await get('b'), true); // 網站剛更新、清單和檔案對不上：清單重拿一次，以現在網站上的為準
    const short = n => tx(`還沒存完，差 ${n} 個。連著網路再打開一次`, `Not all saved, ${n} to go. Open it again while you’re online.`);
    if (Q.length) { if (!ready) say(full ? tx(`手機空間不夠，還差 ${Q.length} 個檔案`, `Your phone is full. ${Q.length} files to go.`) : short(Q.length), LONG); return; }
    const n = await count(c, L); if (n.miss.length) { if (!ready) say(short(n.miss.length), LONG); return; }
    await c.put(LIST, new Response(JSON.stringify(L), { headers: { 'Content-Type': 'application/json' } })); m = await meta(); if (m.now !== L.v) { m.next = L.v; await keep(m); }
    navigator.storage?.persist?.().catch(() => { });
    if (P) await type(L, P, left => { FQ = left; show(); }).catch(e => console.warn('font', e)); // 字型沒存完不擋：照樣能用，只是有些字會換字體，下次連網打開再補
    if (!ready) { const q = await tell(L, L.v); ready = !q.miss.length; if (!ready) say(tx('存好了，但手機沒讓它裝起來。關掉再打開一次', 'It’s saved, but the phone didn’t let it install. Close it and open it again.'), LONG); }
    else say(`ver ${cur || '?'} \u2192 ${L.d || '?'}`, 8000); // 新版存好了：箭頭後面是下次打開會換成的那一版
  }
  try {
    const N = await get('a'); if (!ready || N.v !== (m.next || m.now)) await pull(N);
    else if ((await meta()).font !== N.v) { const P = await plan(N); if (P) await type(N, P); } // 上次字型沒存完，安靜地補
  } catch (e) { console.warn(e); if (!ready) { const n = L ? (await count(await box(L.v), L)).miss.length : 0; say(n ? tx(`還沒存完，差 ${n} 個。連著網路再打開一次`, `Not all saved, ${n} to go. Open it again while you’re online.`) : tx('還沒存進手機。連著網路再打開一次', 'Not saved on your phone yet. Go online and open it again.'), LONG); } }
})().catch(e => console.warn('offline', e));
