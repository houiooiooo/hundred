// 刺青照顧小冊：左右滑、點左右邊、方向鍵都能翻。存進手機，沒網路也打得開。不收資料、不記客人是誰
const VER = '12/25 19:21', N = 10, book = document.getElementById('book'), P = [...book.querySelectorAll('.pg')], last = P.length - 1, still = matchMedia('(prefers-reduced-motion:reduce)');
let at = 0, turn = null, raf = 0;
const show = (...on) => { P.forEach((p, i) => { p.classList.toggle('on', on.includes(i)); p.style.zIndex = i === at ? 2 : 1; p.inert = i !== at; p.setAttribute('aria-hidden', i !== at); }); book.style.setProperty('--left', last - at); };
// 拿第 i 張出來翻。t：0 平放、1 翻過去
function lift(i, under, dir) {
  const el = document.createElement('div'), cast = document.createElement('div'), S = []; el.className = 'turn'; cast.className = 'cast'; let box = el; const x = Array.from({ length: N + 1 }, (_, k) => Math.round(book.clientWidth * k / N)); // 切在整數的像素上，才不會有縫
  for (let k = 0; k < N; k++) {
    const s = document.createElement('div'), f = document.createElement('div'), b = document.createElement('div'), c = P[i].cloneNode(true); s.className = 's'; f.className = 'f'; b.className = 'b';
    s.style.cssText = `left:${k ? x[k] - x[k - 1] : 0}px;width:${x[k + 1] - x[k] + (k < N - 1 ? 1 : 0)}px`; c.style.cssText = `left:${-x[k]}px;right:auto`; c.inert = false; b.style.backgroundPosition = `${x[k]}px 0`; f.append(c); s.append(f, b); box.append(s); box = s; S.push(s);
  }
  P.forEach((p, k) => { p.classList.toggle('on', k === under); p.style.zIndex = 1; }); book.append(cast, el); turn = { i, dir, t: dir > 0 ? 0 : 1, S, el, cast }; bend(turn.t);
}
function bend(t) {
  turn.t = t; const B = 80 * Math.sin(Math.PI * t), a0 = -180 * t + B / 2, d = -B / (N - 1);
  const dark = k => (Math.sin(Math.min(180, Math.max(0, -a0 - d * k)) * Math.PI / 180) * .22).toFixed(3); // 越立起來越暗，條和條之間接得起來
  turn.S.forEach((s, k) => { s.style.transform = `rotateY(${(k ? d : a0).toFixed(3)}deg)`; s.style.setProperty('--d', dark(k - .5)); s.style.setProperty('--e', dark(k + .5)); });
  turn.cast.style.opacity = (Math.sin(Math.PI * Math.min(1, t * 1.05)) * .9).toFixed(3);
}
function drop() { cancelAnimationFrame(raf); if (!turn) return; turn.el.remove(); turn.cast.remove(); turn = null; show(at); }
function glide(to, ms, then) { const from = turn.t, t0 = performance.now(), run = now => { const x = Math.min(1, (now - t0) / ms); bend(from + (to - from) * (x < .5 ? 2 * x * x : 1 - (2 - 2 * x) ** 2 / 2)); if (x < 1) raf = requestAnimationFrame(run); else then(); }; cancelAnimationFrame(raf); raf = requestAnimationFrame(run); }
const start = dir => { drop(); const to = at + dir; if (to < 0 || to > last) return false; dir > 0 ? lift(at, to, 1) : lift(to, at, -1); return true; };
const end = ok => { const { dir, t } = turn, to = ok === (dir > 0) ? 1 : 0; if (ok) at += dir; glide(to, 160 + 560 * Math.abs(to - t), drop); };
const go = dir => { hint = 0; if (still.matches) { drop(); at = Math.max(0, Math.min(last, at + dir)); show(at); } else if (start(dir)) end(true); };
let hint = 1, g = null;
book.addEventListener('pointerdown', e => { if (e.button || !e.isPrimary) return; hint = 0; if (turn) drop(); g = { x: e.clientX, y: e.clientY, t: e.timeStamp, dir: 0, link: e.target.closest('a') }; });
addEventListener('pointermove', e => {
  if (!g || !e.isPrimary) return; const dx = e.clientX - g.x;
  if (!g.dir) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y)) return; g.dir = dx < 0 ? 1 : -1; g.x = e.clientX; g.ok = !still.matches && start(g.dir); return; }
  if (g.ok) { const p = Math.max(0, Math.min(1, -g.dir * dx / book.clientWidth / 1.05)); bend(g.dir > 0 ? p : 1 - p); g.v = p; }
});
addEventListener('pointerup', e => {
  if (!g) return; const s = g, dx = e.clientX - s.x; g = null;
  if (s.dir) { if (s.ok) end(s.v > .28 || (s.v > .04 && e.timeStamp - s.t < 320)); else if (still.matches) go(s.dir); return; }
  if (s.link || Math.abs(dx) > 8) return; const r = book.getBoundingClientRect(); go(at && e.clientX < r.left + r.width * .4 ? -1 : 1);
});
addEventListener('pointercancel', () => { if (g?.ok) end(false); g = null; });
addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ' ': 1, PageDown: 1, PageUp: -1 }[e.key]; if (d && !e.target.closest('a,button')) { e.preventDefault(); go(d); } });
addEventListener('resize', () => { if (turn) drop(); });
show(0);
// 剛打開時封面自己掀一點點，讓人知道可以翻
if (!still.matches) setTimeout(() => { if (hint && !turn && !at && start(1)) glide(.11, 620, () => glide(0, 520, drop)); }, 1100);

(async () => {
  const v = document.getElementById('ver'); v.textContent = VER && `ver ${VER}`;
  if (self !== top || !('serviceWorker' in navigator)) return;
  if (navigator.serviceWorker.controller) navigator.serviceWorker.addEventListener('controllerchange', () => { if (!at && !turn) location.reload(); }, { once: true }); // 還在封面才當場換新版，翻到一半不打斷
  const reg = await navigator.serviceWorker.register('sw.js');
  document.addEventListener('visibilitychange', () => { if (!document.hidden) reg.update().catch(() => { }); });
})().catch(() => { });
