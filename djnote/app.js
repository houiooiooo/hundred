// Djnote：一行一首，按一下全黑、字很大、一次一行。歌單只存在這支手機裡，沒有任何往外傳的程式。跟筆記本（note/）完全分開，不共用檔案、存檔、離線版。
{
  const VER = '12/25 19:12', KEY = 'djnote', $ = s => document.querySelector(s), T = $('#t'), H = document.documentElement, P2 = n => String(n).padStart(2, '0');
  // D：s 歌單原文、on 正在放大、i 第幾行、t0 從幾點開始、out 幾點離開
  let D = { s: '', on: false, i: 0, t0: 0, out: 0 }, L = [], lost = false;
  try { D = { ...D, ...JSON.parse(localStorage.getItem(KEY)) }; } catch { }
  const save = () => { try { localStorage.setItem(KEY, JSON.stringify(D)); lost = false; } catch { lost = true; } note(); };
  const lines = () => D.s.split('\n').map(x => x.trim()).filter(x => /[^\s\u200b\ufeff]/.test(x)); // 空行跳過
  const typed = () => { D.s = T.value; $('#go').hidden = !lines().length; };

  // ── 放大 ──
  const box = $('#box'), el = $('#l');
  function fit() { // 找放得下的最大字；英文字不從中間斷，真的太長才斷。再長也縮到看得完
    const w = box.clientWidth, h = box.clientHeight, top = Math.max(40, Math.min(innerWidth, innerHeight) * .21), ok = z => { el.style.fontSize = z + 'px'; return el.scrollHeight <= h + 1 && el.scrollWidth <= w + 1; };
    const best = (lo, hi) => { if (ok(hi)) return hi; while (hi - lo > .5) { const m = (lo + hi) / 2; ok(m) ? lo = m : hi = m; } return lo; };
    el.className = ''; if (ok(28)) return void ok(best(28, top)); el.className = 'any'; ok(best(4, top));
  }
  const clock = () => { const s = Math.max(0, Math.floor((Date.now() - D.t0) / 1000)), h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60; $('#at').textContent = `${h ? h + ':' + P2(m) : m}:${P2(s % 60)}`; };
  const draw = () => { el.textContent = L[D.i]; $('#no').textContent = `${D.i + 1} / ${L.length}`; clock(); fit(); };
  const step = n => { const i = Math.min(L.length - 1, Math.max(0, D.i + n)); if (i !== D.i) { D.i = i; save(); draw(); } };
  let lock = null; const awake = async () => { try { if (D.on && !document.hidden && (!lock || lock.released)) { lock = await navigator.wakeLock.request('screen'); if (!D.on) lock.release(); } } catch { } }; // 螢幕不要自己暗掉；切出去再回來要重新要。要不到就算了
  function up(keep) { L = lines(); if (!L.length) { D.on = false; return; } if (!keep) { D.i = 0; D.t0 = Date.now(); } D.i = Math.min(D.i, L.length - 1); D.on = true; T.blur(); save(); $('#p').hidden = true; $('#s').hidden = false; H.classList.add('on'); $('[name=theme-color]').content = '#000000'; draw(); awake(); }
  function down() { D.on = false; D.out = Date.now(); save(); $('#s').hidden = true; $('#p').hidden = false; H.classList.remove('on'); paper(); lock?.release?.().catch(() => { }); lock = null; }
  const paper = () => { $('[name=theme-color]').content = getComputedStyle(document.body).backgroundColor; };
  $('#go').onclick = () => up(Date.now() - D.out < 6e4); // 不小心離開，一分鐘內再按就接著；久了就從第一行、0:00 開始
  $('#x').onclick = down;
  { let a = null, last = 0; const s = $('#s'); s.addEventListener('pointerdown', e => { a = e.isPrimary && !e.target.closest('#x') ? [e.clientX, e.clientY] : null; }); s.addEventListener('pointercancel', () => { a = null; }); // 點一下下一行，往回（往右）滑上一行，往左滑也是下一行
    s.addEventListener('pointerup', e => { if (!a || !e.isPrimary) return; const x = e.clientX - a[0], y = e.clientY - a[1]; a = null; if (Math.abs(x) > 40 && Math.abs(x) > Math.abs(y)) return step(x > 0 ? -1 : 1); if (Math.hypot(x, y) < 24 && e.timeStamp - last > 250) { last = e.timeStamp; step(1); } }); s.addEventListener('contextmenu', e => e.preventDefault()); }
  addEventListener('keydown', e => { if (!D.on) return; const k = e.key; if (k === 'Escape') down(); else if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(k)) { if (e.target.id === 'x' && (k === ' ' || k === 'Enter')) return; e.preventDefault(); step(1); } else if (['ArrowLeft', 'ArrowUp', 'PageUp'].includes(k)) { e.preventDefault(); step(-1); } });
  addEventListener('resize', () => D.on && fit()); document.fonts?.addEventListener?.('loadingdone', () => D.on && fit()); setInterval(() => D.on && !document.hidden && clock(), 1000);

  // ── 紙 ──
  T.addEventListener('input', () => { typed(); save(); });
  const vv = self.visualViewport, kb = () => { const k = vv && !D.on && vv.height < innerHeight - 120, p = $('#p').style; H.classList.toggle('kb', !!k); if (k) { p.setProperty('--vh', vv.height + 'px'); p.top = vv.offsetTop + 'px'; } else { p.removeProperty('--vh'); p.top = ''; if (scrollY) scrollTo(0, 0); } }; vv?.addEventListener('resize', kb); vv?.addEventListener('scroll', kb); // 鍵盤出來，整頁縮到鍵盤上面
  matchMedia('(prefers-color-scheme:dark)').addEventListener('change', () => D.on || paper());

  // ── 離線：做法跟筆記本一樣，但是自己一份。新版在背後存好，還沒碰過才當場換，放大的時候絕不換 ──
  let touched = false, reg = null, base = '', next = ''; for (const e of ['pointerdown', 'keydown', 'input']) addEventListener(e, () => { touched = true; }, { capture: true, passive: true });
  const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches;
  function note(t) { if (t != null) base = t; $('#ver').textContent = lost ? '這裡存不住，關掉就不見' : next ? `ver ${VER} → ${next}` : !alone && self === top && navigator.maxTouchPoints && base.startsWith('ver') ? `先加入主畫面再寫　${base}` : base; }
  async function offline() {
    if (self !== top || !('serviceWorker' in navigator) || !self.caches) return note(`ver ${VER}`);
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.ver) { next = e.data.ver; note(); } });
    reg = await navigator.serviceWorker.register('sw.js'); let turn = 0; const still = () => !touched && !D.on, swap = () => {
      if (turn || !reg.waiting || !navigator.serviceWorker.controller || !still()) return; let n = 0; const go = () => { if (++n > 20 || !still() || !reg.waiting) { clearInterval(turn); turn = 0; } else reg.waiting.postMessage('go'); };
      navigator.serviceWorker.addEventListener('controllerchange', () => { clearInterval(turn); if (still()) location.reload(); }, { once: true }); turn = setInterval(go, 500); go(); }, watch = () => { const n = reg.installing; if (!n) return swap(); n.addEventListener('statechange', () => { if (n.state === 'installed') swap(); }); };
    reg.addEventListener('updatefound', watch); watch(); swap();
    if (!reg.active) note('正在存進手機，先別關'); await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 45000))]); navigator.storage?.persist?.().catch(() => { }); note(`ver ${VER}`);
    try { // 字型在背後補，補不到下次連網再補，沒補完也能用
      const c = await caches.open('djnote-font'), A = await (await fetch('font/files.json')).json(), have = new Set((await c.keys()).map(r => new URL(r.url).pathname.split('/').pop())), Q = A.filter(f => !have.has(f));
      const lane = async () => { for (let f; f = Q.shift();) { const r = await fetch('font/' + f); if (!r.ok) throw new Error(f); await c.put(new URL('font/' + f, location.href).href, r); } }; await Promise.all([0, 1, 2, 3].map(lane));
    } catch (e) { console.warn('font', e); }
  }
  document.addEventListener('visibilitychange', () => { if (document.hidden) return; if (D.on) { clock(); awake(); } reg?.update().catch(() => { }); });

  T.value = D.s; typed(); paper(); if (D.on) Date.now() - D.t0 < 432e5 ? up(true) : (D.on = false); // 放到一半被關掉，再打開接著；超過十二小時就回到紙上
  offline().catch(e => { console.warn(e); note('還沒存進手機，連著網路再打開一次'); });
}
