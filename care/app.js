// 刺青照顧小冊：左右滑、點左右邊、下面的箭頭、方向鍵都能翻。存進手機，沒網路也打得開。不收資料、不記客人是誰
const VER = '12/29 18:25', N = 10, book = document.getElementById('book'), P = [...book.querySelectorAll('.pg')], last = P.length - 1, prev = document.getElementById('prev'), next = document.getElementById('next'), still = matchMedia('(prefers-reduced-motion:reduce)');
let at = 0, turn = null, raf = 0;
const show = (...on) => { P.forEach((p, i) => { p.classList.toggle('on', on.includes(i)); p.style.zIndex = i === at ? 2 : 1; p.inert = i !== at; p.setAttribute('aria-hidden', i !== at); }); book.style.setProperty('--left', last - at); prev.disabled = !at; next.disabled = at === last; };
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
// 手指在哪裡滑都算（按鈕除外），點才要點在書上。放開時：滑過一成寬，或放開那一下還在往那邊動，就翻過去；往回拉才放回
const moved = e => { g.q.push({ x: e.clientX, t: e.timeStamp }); while (g.q.length > 2 && e.timeStamp - g.q[0].t > 90) g.q.shift(); };
const decide = e => { const s = g, a = s.q[0], far = -s.dir * (e.clientX - s.x), v = -s.dir * (e.clientX - a.x) / Math.max(16, e.timeStamp - a.t); return far > 10 && (v > .12 || (v > -.12 && far > book.clientWidth * .1)); };
addEventListener('pointerdown', e => { if (e.button || !e.isPrimary || e.target.closest('button')) return; hint = 0; if (turn) drop(); g = { x: e.clientX, y: e.clientY, t: e.timeStamp, x1: 0, dir: 0, ok: false, q: [{ x: e.clientX, t: e.timeStamp }], link: e.target.closest('a'), on: book.contains(e.target) }; });
addEventListener('pointermove', e => {
  if (!g || !e.isPrimary) return; moved(e); const dx = e.clientX - g.x;
  if (!g.dir) { if (Math.abs(dx) < 8 || Math.abs(dx) < Math.abs(e.clientY - g.y) * .6) return; g.dir = dx < 0 ? 1 : -1; g.x1 = e.clientX; g.ok = !still.matches && start(g.dir); return; }
  if (g.ok && turn) { const p = Math.max(0, Math.min(1, -g.dir * (e.clientX - g.x1) / book.clientWidth / 1.05)); bend(g.dir > 0 ? p : 1 - p); }
});
addEventListener('pointerup', e => {
  if (!g || !e.isPrimary) return; moved(e); const s = g, dx = Math.abs(e.clientX - s.x), dy = Math.abs(e.clientY - s.y), tap = dx < 14 && dy < 14 && e.timeStamp - s.t < 400, ok = s.dir && decide(e); g = null;
  if (s.dir && !tap) { if (s.ok && turn) end(ok); else if (still.matches && ok) go(s.dir); return; }
  if (s.dir) drop(); if (!tap || s.link || !s.on) return; const r = book.getBoundingClientRect(); go(at && e.clientX < r.left + r.width * .4 ? -1 : 1);
});
addEventListener('pointercancel', () => { if (g?.ok && turn) end(false); g = null; });
prev.onclick = () => go(-1); next.onclick = () => go(1);
addEventListener('keydown', e => { const d = { ArrowRight: 1, ArrowLeft: -1, ' ': 1, PageDown: 1, PageUp: -1 }[e.key]; if (d && !(e.key === ' ' && e.target.closest('a,button'))) { e.preventDefault(); go(d); } });
let wide = innerWidth; addEventListener('resize', () => { if (innerWidth === wide) return; wide = innerWidth; g = null; drop(); }); // 手機網址列縮放也會叫 resize，只有真的轉向才停下翻到一半的紙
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
