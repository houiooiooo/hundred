// 生活照片和特殊場景的照片：像一張小相片浮在被點的東西旁邊，那個東西和後面的風景都還看得到（主編 2026-12-26：「浮現在旁邊就好不要擋住那些場景。不需要像light box或作品一樣呈現」「家裡的可以維持」）。
// 裏表同一份。畫作、刺青和家裡的照片不走這裡。
// 收起來：點畫面任何地方、照片角落的叉、再點一次名字，或把那樣東西開出畫面。好幾張：左右滑，或點照片換下一張。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';

const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', V = new T.Vector3(), B = new T.Box3(), M = new T.Matrix4(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PAD = 5;
let el, now = null, app;
function make() {
  if (el) return; app = document.getElementById('app'); const l = document.createElement('style'); l.textContent = `
.as{position:absolute;left:0;top:0;z-index:14;touch-action:pan-x;opacity:0;transition:opacity .2s;will-change:transform}.as[hidden]{display:none}.as.on{opacity:1}
.as-t{display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;margin:-14px;padding:14px 0;width:calc(100% + 28px)}.as-t::-webkit-scrollbar{display:none}
.as-t button{flex:0 0 100%;display:grid;justify-items:center;align-items:var(--al,center);padding:0 14px;box-sizing:border-box;scroll-snap-align:center;scroll-snap-stop:always}
.as-t img{display:block;box-sizing:border-box;border:${PAD}px solid #fffdf8;background:#e4dccd;border-radius:3px;box-shadow:0 5px 18px rgba(20,14,8,.34),0 1px 3px rgba(20,14,8,.3)}
.as-x{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px;display:grid;place-items:center}.as-x::before{content:'';position:absolute;inset:7px;border-radius:50%;background:#fffdf8;box-shadow:0 1px 6px rgba(20,14,8,.36)}.as-x svg{position:relative;width:16px;height:16px;fill:none;stroke:#1a1a1a;stroke-width:2;stroke-linecap:round}
.as-b{display:flex;align-items:center;justify-content:center;gap:12px;min-height:22px;padding-top:6px}.as-b,.as-x{transition:transform .2s}.as-b i{display:block;width:6px;height:6px;border-radius:50%;background:#fffdf8;opacity:.5;box-shadow:0 0 3px rgba(20,14,8,.6);transition:opacity .2s}.as-b i.on{opacity:1}.as-b span,.as-b b{display:flex;align-items:center;gap:6px;height:20px;padding:0 9px;border-radius:10px;background:rgba(20,14,8,.5)}.as-b b{font:600 15px/20px var(--num);font-variant-numeric:lining-nums;color:#fffdf8}
.as-b a{display:inline-flex;align-items:center;height:36px;padding:0 14px;border-radius:18px;background:#fffdf8;color:#1a1a1a;font-size:15px;box-shadow:0 1px 6px rgba(20,14,8,.3);cursor:pointer}
@media(prefers-reduced-motion:reduce){.as,.as-b i{transition:none}}`; document.head.append(l);
  el = document.createElement('div'); el.className = 'as'; el.hidden = true; el.setAttribute('role', 'group'); app.append(el);
  // 照片開著的時候，畫面上的第一下只是收起照片，不會順便開車或點到別的
  app.addEventListener('pointerdown', e => { if (now && e.target === stage.canvas) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
  addEventListener('keydown', e => { if (!now) return; if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (now.L.length > 1 && /^Arrow(Left|Right)$/.test(e.key) && el.contains(document.activeElement)) { e.stopPropagation(); step(e.key === 'ArrowLeft' ? -1 : 1); } }, true);
}
// 一樣東西在畫面上佔哪一塊。g 是 3D 物件；空的牌子用 s（世界裡的大小；only 是不管形狀、只看這個大小）
const boxes = new WeakMap();
function local(g, s) {
  let b = boxes.get(g); if (b) return b; g.updateWorldMatrix(true, true); M.copy(g.matrixWorld).invert(); b = new T.Box3(); let n = 0; if (!s?.only) g.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh && !o.count || !o.geometry || n++ > 300) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.isInstancedMesh && !o.boundingBox) o.computeBoundingBox(); B.copy(o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(M); if (isFinite(B.min.x)) b.union(B); });
  if (b.isEmpty()) { const k = g.getWorldScale(V).x || 1, a = (s?.x || 1) / 2 / k, c = (s?.z || 1) / 2 / k; b.min.set(-a, 0, -c); b.max.set(a, (s?.y || 1) / k, c); if (s?.dz) { b.min.z += s.dz / k; b.max.z += s.dz / k; } } const z = b.getSize(V); if (Math.max(z.x, z.y, z.z) * (g.getWorldScale(new T.Vector3()).x || 0) > .12) boxes.set(g, b); return b; // 還在長出來的先不記
}
export function rectOf(g, cam, s) {
  if (!g) return null; for (let o = g; o; o = o.parent) if (!o.visible) return null; const b = local(g, s); g.updateWorldMatrix(true, false); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) { V.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(g.matrixWorld).project(cam); if (V.z > 1) return null; const x = (V.x + 1) / 2 * stage.w, y = (1 - V.y) / 2 * stage.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const mx = Math.max(0, 14 - (x1 - x0) / 2), my = Math.max(0, 14 - (y1 - y0) / 2); return { x0: x0 - mx, y0: y0 - my, x1: x1 + mx, y1: y1 + my };
}
const over = (a, b) => b ? Math.max(0, Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0)) * Math.max(0, Math.min(a.y1, b.y1) - Math.max(a.y0, b.y0)) : 0;
const room = () => { const n = document.getElementById('nav')?.offsetHeight || 0, h = app.clientHeight, w = app.clientWidth, t = document.querySelector('.top')?.getBoundingClientRect(), cs = getComputedStyle(document.querySelector('.bq-n') || el), nm = w < 900 ? 62 : 24; return { x0: 14, x1: w - (w < 900 ? 46 : 60), y0: Math.min(120, (t?.bottom || 60) + 26), y1: Math.min(h - n, stage.h || h) - nm }; };
// 擺哪邊：上下左右都量一次，挑照片放得最大、又最不擋到東西和查理的那一邊
function lay(q) {
  const R = room(), r = q.rect, car = q.car, W = R.x1 - R.x0, H = R.y1 - R.y0, foot = q.foot, small = app.clientWidth < 900, mw = Math.min(W, small ? app.clientWidth * .56 : 320), mh = Math.min(H * .38, small ? 246 : 340); const rs = q.L.map(p => p.r || .75), fit = (w, h) => { let bw = 0, bh = 0; const S = rs.map(a => { const k = Math.min(w, h * a); bw = Math.max(bw, k); bh = Math.max(bh, k / a); return [k, k / a]; }); return { S, w: bw, h: bh }; };
  let best = null; const G = 12, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  for (const s of ['t', 'b', 'l', 'r']) {
    const aw = s === 'l' ? r.x0 - G - R.x0 : s === 'r' ? R.x1 - r.x1 - G : W, ah = (s === 't' ? r.y0 - G - R.y0 : s === 'b' ? R.y1 - r.y1 - G : H) - foot; if (aw < 84 || ah < 84) continue; for (const z of [1, .86, .74]) { const f = fit(Math.min(mw * z, aw), Math.min(mh * z, ah)), w = f.w, h = f.h + foot; if (z < 1 && Math.min(w, f.h) < 110) break;
    for (const k of [0, -.5, .5, -1, 1, -1.6, 1.6]) { const x = s === 'l' ? r.x0 - G - w : s === 'r' ? r.x1 + G : clamp(cx - w / 2 + k * w * .8, R.x0, R.x1 - w), y = s === 't' ? r.y0 - G - h : s === 'b' ? r.y1 + G : clamp(cy - h / 2 + k * h * .8, R.y0, R.y1 - h), X = clamp(x, R.x0, R.x1 - w), Y = clamp(y, R.y0, R.y1 - h), c = { x0: X, y0: Y, x1: X + w, y1: Y + h }, a = f.w * f.h, sc = a * (1 - Math.abs(k) * .06) - over(c, r) * 6 - over(c, car) * 4; if (!best || sc > best.sc) best = { sc, s, k, f, w, h, x: X, y: Y }; } }
  }
  if (!best) { const f = fit(Math.min(mw, W * .45), Math.min(mh, H * .28)), w = f.w, h = f.h + foot, y = cy - R.y0 > R.y1 - cy ? R.y0 : R.y1 - h; best = { sc: 0, s: 'x', k: 0, f, w, h, x: cx > app.clientWidth / 2 ? R.x0 : R.x1 - w, y }; } return best;
}
function place(q, first) { const p = lay(q); if (!first && q.p && p.sc < Math.max(0, q.sc = score(q)) * 1.25 + 900) return; q.p = p; el.style.width = p.w + 'px'; [...el.querySelectorAll('.as-t img')].forEach((m, i) => { m.style.width = p.f.S[i][0] + 'px'; m.style.height = p.f.S[i][1] + 'px'; }); q.track.style.height = p.f.h + 28 + 'px'; q.skip = 1; q.track.scrollLeft = q.i * q.track.clientWidth; requestAnimationFrame(() => { q.skip = 0; }); if (first) { q.x = p.x; q.y = p.y; } corner(q); }
const score = q => { const p = q.p, c = { x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h }; return p.f.w * p.f.h - over(c, q.rect) * 6 - over(c, q.car) * 4; };
function follow(q) { const p = q.p, r = q.rect, o = q.r0; if (p.s === 'x') return; const R = room(), dx = (r.x0 + r.x1 - o.x0 - o.x1) / 2, dy = (r.y0 + r.y1 - o.y0 - o.y1) / 2; const v = p.s, X = v === 'l' ? r.x0 - 12 - p.w : v === 'r' ? r.x1 + 12 : p.x + dx, Y = v === 't' ? r.y0 - 12 - p.h : v === 'b' ? r.y1 + 12 : p.y + dy; p.x = clamp(X, R.x0, R.x1 - p.w); p.y = clamp(Y, R.y0, R.y1 - p.h); q.r0 = r; }
function corner(q) { // 大小不一樣的，都貼著那樣東西那一側；叉和下面那排跟著這一張走
  const [w, h] = q.p.f.S[q.i], s = q.p.s, k = s === 'b' ? 0 : s === 't' ? 1 : .5, g = q.p.f.h - h, b = el.querySelector('.as-b'); q.track.style.setProperty('--al', k ? k === 1 ? 'end' : 'center' : 'start'); q.x_.style.transform = `translate(${(q.p.w + w) / 2 - 3}px,${g * k + 3}px)`; if (b) b.style.transform = `translateY(${-g * (1 - k)}px)`;
}
function mark(q) { const b = el.querySelector('.as-b'); if (!b) return; b.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === q.i)); const n = b.querySelector('b'); if (n) n.textContent = `${q.i + 1} / ${q.L.length}`; }
function load(q, i) { const m = el.querySelectorAll('.as-t img')[i], p = q.L[i]; if (!m || m.dataset.on) return; m.dataset.on = 1; Promise.resolve(typeof p.src === 'function' ? p.src() : p.src).then(u => { if (now === q) m.src = u; }).catch(() => { delete m.dataset.on; }); }
function step(d) { const q = now, n = q.L.length, i = (q.i + d + n) % n; q.track.scrollTo({ left: i * q.track.clientWidth, behavior: Math.abs(i - q.i) > 1 || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
function run(t) {
  const q = now; if (!q) return; requestAnimationFrame(run); const dt = Math.min(.05, (t - (q.t || t)) / 1000); q.t = t; const r = stage.view === q.view ? q.at() : null, w = stage.w, h = stage.h; const seen = r && r.x1 > 8 && r.x0 < w - 8 && r.y1 > 40 && r.y0 < h - 8; if (!seen) { q.lost = (q.lost || 0) + dt; if (stage.view !== q.view || q.lost > .5) close(); return; } q.lost = 0;
  q.rect = r; q.car = q.carAt?.() || null; follow(q); if ((q.chk = (q.chk || 0) + dt) > .35 && t - (q.mv || 0) > 400) { q.chk = 0; place(q); } const k = 1 - Math.exp(-9 * dt); q.x += (q.p.x - q.x) * k; q.y += (q.p.y - q.y) * k; el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`;
}
export const open_ = () => now?.key ?? null;
export function close(quiet) { const q = now; if (!q) return; now = null; el.classList.remove('on'); setTimeout(() => { if (!now) { el.hidden = true; el.innerHTML = ''; } }, 200); q.done?.(quiet); stage.draw(); }
// L：[{src, r, alt}]；at()：那樣東西現在在畫面哪裡；car()：查理在哪裡（能不擋就不擋）；more：{t, go} 照片下面可以接過去讀的那篇
export function beside(L, { i = 0, key = '', at, car, more, done, name = '' }) {
  if (!L.length) return done?.(); make(); if (now) close(true); const rect = at() || { x0: stage.w * .4, x1: stage.w * .6, y0: stage.h * .5, y1: stage.h * .6 }, many = L.length > 1;
  el.innerHTML = `<div class="as-t">${L.map((p, k) => `<button${many ? '' : ' tabindex="-1"'}><img alt="" draggable="false"></button>`).join('')}</div>${many || more ? `<div class="as-b">${many ? L.length < 8 ? `<span>${L.map(() => '<i></i>').join('')}</span>` : '<b></b>' : ''}${more ? '<a role="button" tabindex="0"></a>' : ''}</div>` : ''}<button class="as-x" aria-label="收起照片">${X}</button>`;
  const q = now = { L, i, key, at, carAt: car, done, view: stage.view, rect, r0: rect, car: car?.() || null, foot: more ? 44 : many ? 28 : 0, track: el.querySelector('.as-t'), x_: el.querySelector('.as-x') }; el.setAttribute('aria-label', name || '照片'); el.querySelectorAll('.as-t img').forEach((m, k) => { m.alt = L[k].alt || name || ''; });
  el.hidden = false; place(q, true); el.style.transform = `translate3d(${q.x}px,${q.y}px,0)`; q.x_.onclick = () => close(); q.track.onclick = () => { if (many) step(1); }; if (more) { const a = el.querySelector('a'); a.textContent = more.t; a.onclick = () => { close(true); more.go(); }; a.onkeydown = e => { if (e.key === 'Enter') a.click(); }; }
  q.track.onscroll = () => { if (q.skip) return; q.mv = performance.now(); const n = clamp(Math.round(q.track.scrollLeft / q.track.clientWidth), 0, L.length - 1); if (n !== q.i) { q.i = n; corner(q); mark(q); load(q, n); load(q, n + 1); load(q, n - 1); } }; mark(q); load(q, i); load(q, i + 1); requestAnimationFrame(() => { el.classList.add('on'); }); requestAnimationFrame(run); return q;
}
