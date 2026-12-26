// 生活照片和特殊場景的照片：像一張小相片浮在被點的東西旁邊，那個東西和後面的風景都還看得到（主編 2026-12-26：「浮現在旁邊就好不要擋住那些場景。不需要像light box或作品一樣呈現」「家裡的可以維持」）。
// 裏表同一份。畫作、刺青和家裡的照片不走這裡。
// 收起來：點畫面任何地方、照片角落的叉、再點一次名字，或把那樣東西開出畫面。好幾張：左右滑，或點照片換下一張。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';

const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', V = new T.Vector3(), B = new T.Box3(), M = new T.Matrix4(), clamp = (v, a, b) => Math.max(a, Math.min(b, v)), PAD = 5, GAP = 16; // GAP：照片和那樣東西之間至少留這麼多
let el, now = null, app;
function make() {
  if (el) return; app = document.getElementById('app'); const l = document.createElement('style'); l.textContent = `
.as{position:absolute;left:0;top:0;z-index:14;touch-action:pan-x;opacity:0;transition:opacity .2s;will-change:transform}.as[hidden]{display:none}.as.on{opacity:1}
.as-t{display:flex;overflow-x:auto;overflow-y:hidden;scroll-snap-type:x mandatory;overscroll-behavior:contain;scrollbar-width:none;margin:-14px;padding:14px 0;width:calc(100% + 28px)}.as-t::-webkit-scrollbar{display:none}
.as-t button{flex:0 0 100%;display:grid;justify-items:center;align-items:var(--al,center);padding:0 14px;box-sizing:border-box;scroll-snap-align:center;scroll-snap-stop:always}
.as-t img{display:block;box-sizing:border-box;border:${PAD}px solid #fffdf8;background:#e4dccd;border-radius:3px;box-shadow:0 5px 18px rgba(20,14,8,.34),0 1px 3px rgba(20,14,8,.3)}
.as.all{pointer-events:none}.as-g{position:absolute;pointer-events:auto;transition:opacity .25s}.as-g img{display:block;width:100%;height:100%;box-sizing:border-box;border:4px solid #fffdf8;background:#e4dccd;border-radius:3px;box-shadow:0 5px 18px rgba(20,14,8,.34),0 1px 3px rgba(20,14,8,.3)}
.as-t button{position:relative}.as-t video{position:absolute;box-sizing:border-box;object-fit:cover;border-radius:1px;opacity:0;transition:opacity .25s;pointer-events:none}.as-t video.on{opacity:1}
.as-x{position:absolute;left:0;top:0;width:44px;height:44px;margin:-22px;display:grid;place-items:center}.as-x::before{content:'';position:absolute;inset:7px;border-radius:50%;background:#fffdf8;box-shadow:0 1px 6px rgba(20,14,8,.36)}.as-x svg{position:relative;width:16px;height:16px;fill:none;stroke:#1a1a1a;stroke-width:2;stroke-linecap:round}
.as-b{display:flex;justify-content:center;padding-top:6px}.as-n{position:absolute;left:0;top:0;pointer-events:none}
.as-n span,.as-n b{display:flex;align-items:center;gap:6px;height:20px;padding:0 9px;border-radius:10px;background:rgba(20,14,8,.5);transform:translate(-50%,-100%)}.as-n i{display:block;width:6px;height:6px;border-radius:50%;background:#fffdf8;opacity:.5;transition:opacity .2s}.as-n i.on{opacity:1}.as-n b{font:600 15px/20px var(--num);font-variant-numeric:lining-nums;color:#fffdf8;white-space:nowrap}
.as-b a{display:inline-flex;align-items:center;height:36px;padding:0 14px;border-radius:18px;background:#fffdf8;color:#1a1a1a;font-size:15px;box-shadow:0 1px 6px rgba(20,14,8,.3);cursor:pointer}
@media(prefers-reduced-motion:reduce){.as,.as-n i{transition:none}}`; document.head.append(l);
  el = document.createElement('div'); el.className = 'as'; el.hidden = true; el.setAttribute('role', 'group'); app.append(el);
  // 照片開著的時候，畫面上的第一下只是收起照片，不會順便開車或點到別的
  app.addEventListener('pointerdown', e => { if (now && e.target === stage.canvas) { e.stopPropagation(); e.preventDefault(); close(); } }, true);
  addEventListener('keydown', e => { if (!now) return; if (e.key === 'Escape') { e.stopPropagation(); close(); } else if (!now.all && now.L.length > 1 && /^Arrow(Left|Right)$/.test(e.key) && el.contains(document.activeElement)) { e.stopPropagation(); step(e.key === 'ArrowLeft' ? -1 : 1); } }, true);
}
// 一樣東西在畫面上佔哪一塊。g 是 3D 物件；空的牌子用 s（世界裡的大小；only 是不管形狀、只看這個大小）
const boxes = new WeakMap();
function local(g, s) {
  let b = boxes.get(g); if (b) return b; g.updateWorldMatrix(true, true); M.copy(g.matrixWorld).invert(); b = new T.Box3(); let n = 0; if (!s?.only) g.traverseVisible(o => { if (!o.isMesh || o.isInstancedMesh && !o.count || !o.geometry || n++ > 300) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); if (o.isInstancedMesh && !o.boundingBox) o.computeBoundingBox(); B.copy(o.isInstancedMesh ? o.boundingBox : o.geometry.boundingBox).applyMatrix4(o.matrixWorld).applyMatrix4(M); if (isFinite(B.min.x)) b.union(B); });
  if (b.isEmpty()) { const k = g.getWorldScale(V).x || 1, a = (s?.x || 1) / 2 / k, c = (s?.z || 1) / 2 / k; b.min.set(-a, 0, -c); b.max.set(a, (s?.y || 1) / k, c); if (s?.dz) { b.min.z += s.dz / k; b.max.z += s.dz / k; } } const z = b.getSize(V); if (Math.max(z.x, z.y, z.z) * (g.getWorldScale(new T.Vector3()).x || 0) > .12) boxes.set(g, b); return b; // 還在長出來的先不記
}
export const CAR = { x: 1.35, y: 1.1, z: 3.1, only: 1 }; // 查理看得到的大小（整組還包了燈光那些看不見的）
export function rectOf(g, cam, s) {
  if (!g) return null; for (let o = g; o; o = o.parent) if (!o.visible) return null; const b = local(g, s); g.updateWorldMatrix(true, false); let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9;
  for (let i = 0; i < 8; i++) { V.set(i & 1 ? b.max.x : b.min.x, i & 2 ? b.max.y : b.min.y, i & 4 ? b.max.z : b.min.z).applyMatrix4(g.matrixWorld).project(cam); if (V.z > 1) return null; const x = (V.x + 1) / 2 * stage.w, y = (1 - V.y) / 2 * stage.h; x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
  const mx = Math.max(0, 14 - (x1 - x0) / 2), my = Math.max(0, 14 - (y1 - y0) / 2); return { x0: x0 - mx, y0: y0 - my, x1: x1 + mx, y1: y1 + my };
}
const over = (a, b, m = 6) => b ? Math.max(0, Math.min(a.x1, b.x1 + m) - Math.max(a.x0, b.x0 - m)) * Math.max(0, Math.min(a.y1, b.y1 + m) - Math.max(a.y0, b.y0 - m)) : 0;
const room = () => { const n = document.getElementById('nav')?.offsetHeight || 0, h = app.clientHeight, w = app.clientWidth, t = document.querySelector('.top')?.getBoundingClientRect(), cs = getComputedStyle(document.querySelector('.bq-n') || el), nm = w < 900 ? 62 : 24; return { x0: 14, x1: w - (w < 900 ? 46 : 60), y0: Math.min(120, (t?.bottom || 60) + 26), y1: Math.min(h - n, stage.h || h) - nm }; };
// 擺哪邊：上下左右都量一次，挑最不擋到東西和查理的那一邊。大小照畫面算，每張看起來一樣大，不因為旁邊擠就縮小（主編 2026-12-26「好像可以再放大一點點」「有些照片小到快看不出來是照片了」）
function lay(q) {
  const R = room(), r = q.rect, car = q.car, W = R.x1 - R.x0, foot = q.foot, H = R.y1 - R.y0 - foot, cw = app.clientWidth, small = cw < 900, A = small ? cw * cw * .39 : 104000, mw = Math.min(W, small ? cw * .7 : 400), mh = Math.min(H * .6, small ? 330 : 400); const rs = q.L.map(p => p.r || .75), fit = z => { let bw = 0, bh = 0; const S = rs.map(a => { const k = Math.min(Math.sqrt(A * a) * z, mw, mh * a); bw = Math.max(bw, k); bh = Math.max(bh, k / a); return [k, k / a]; }); return { S, w: bw, h: bh }; };
  let best = null; const G = GAP, cx = (r.x0 + r.x1) / 2, cy = (r.y0 + r.y1) / 2;
  for (const z of [1, .94]) { const f = fit(z), w = f.w, h = f.h + foot; for (const s of ['t', 'b', 'l', 'r']) for (const k of [0, -.5, .5, -1, 1, -1.6, 1.6]) {
    const x = s === 'l' ? r.x0 - G - w : s === 'r' ? r.x1 + G : clamp(cx - w / 2 + k * w * .8, R.x0, R.x1 - w), y = s === 't' ? r.y0 - G - h : s === 'b' ? r.y1 + G : clamp(cy - h / 2 + k * h * .8, R.y0, R.y1 - h), X = clamp(x, R.x0, R.x1 - w), Y = clamp(y, R.y0, R.y1 - h), c = { x0: X, y0: Y, x1: X + w, y1: Y + h }, a = f.w * f.h, sc = a * (1 - Math.abs(k) * .06) * (q.p && q.p.s === s ? 1.1 : 1) - over(c, r) * 16 - over(c, car) * 9; if (!best || sc > best.sc) best = { sc, s, k, f, w, h, x: X, y: Y }; } }
  return best;
}
function place(q, first) { const p = lay(q); if (!first && q.p) { const o = q.p, c = { x0: o.x, y0: o.y, x1: o.x + o.w, y1: o.y + o.h }, hit = r => over(c, r), n = { x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h }, bad = hit(q.rect) * 4 + hit(q.car), nb = over(n, q.rect) * 4 + over(n, q.car); if (!(bad > 60 && nb < bad * .6) && p.sc < Math.max(0, score(q)) * 1.25 + 900) return; } const hop = !first && q.p && q.p.s !== p.s; if (hop) { q.hop = 1; el.classList.remove('on'); setTimeout(() => { if (now !== q) return; q.hop = 0; put(q, p, true); el.classList.add('on'); }, 190); return; } put(q, p, first); } // 換邊的時候先淡掉再出現，不從那樣東西上面滑過去
function put(q, p, first) { q.p = p; el.style.width = p.w + 'px'; [...el.querySelectorAll('.as-t img')].forEach((m, i) => { m.style.width = p.f.S[i][0] + 'px'; m.style.height = p.f.S[i][1] + 'px'; const v = m.nextElementSibling; if (v) { v.style.width = p.f.S[i][0] - PAD * 2 + 'px'; v.style.height = p.f.S[i][1] - PAD * 2 + 'px'; v.style.alignSelf = 'center'; } }); q.track.style.height = p.f.h + 28 + 'px'; q.skip = 1; q.track.scrollLeft = q.i * q.track.clientWidth; requestAnimationFrame(() => { q.skip = 0; }); if (first) { q.x = p.x; q.y = p.y; } corner(q); }
function sync(q) { if (q.skip) return; const n = clamp(Math.round(q.track.scrollLeft / (q.track.clientWidth || 1)), 0, q.L.length - 1); if (n === q.i) return; q.i = n; corner(q); mark(q); load(q, n); load(q, n + 1); load(q, n - 1); }
const score = q => { const p = q.p, c = { x0: p.x, y0: p.y, x1: p.x + p.w, y1: p.y + p.h }; return p.f.w * p.f.h - over(c, q.rect) * 16 - over(c, q.car) * 9; };
function follow(q) { const p = q.p, r = q.rect, o = q.r0; if (p.s === 'x') return; const R = room(), dx = (r.x0 + r.x1 - o.x0 - o.x1) / 2, dy = (r.y0 + r.y1 - o.y0 - o.y1) / 2; const v = p.s, X = v === 'l' ? r.x0 - GAP - p.w : v === 'r' ? r.x1 + GAP : p.x + dx, Y = v === 't' ? r.y0 - GAP - p.h : v === 'b' ? r.y1 + GAP : p.y + dy; p.x = clamp(X, R.x0, R.x1 - p.w); p.y = clamp(Y, R.y0, R.y1 - p.h); q.r0 = r; if (v === 'b') q.y = Math.max(q.y, Math.min(p.y, r.y1 + 8)); else if (v === 't') q.y = Math.min(q.y, Math.max(p.y, r.y0 - 8 - p.h)); else if (v === 'r') q.x = Math.max(q.x, Math.min(p.x, r.x1 + 8)); else if (v === 'l') q.x = Math.min(q.x, Math.max(p.x, r.x0 - 8 - p.w)); }
function corner(q) { // 大小不一樣的，都貼著那樣東西那一側；叉和下面那排跟著這一張走
  const [w, h] = q.p.f.S[q.i], s = q.p.s, k = s === 'b' ? 0 : s === 't' ? 1 : .5, g = q.p.f.h - h, b = el.querySelector('.as-b'); q.track.style.setProperty('--al', k ? k === 1 ? 'end' : 'center' : 'start'); q.x_.style.transform = `translate(${(q.p.w + w) / 2 - 3}px,${g * k + 3}px)`; if (b) b.style.transform = `translateY(${-g * (1 - k)}px)`; const n = el.querySelector('.as-n'); if (n) n.style.transform = `translate(${q.p.w / 2}px,${g * k + h - PAD - 7}px)`; // 第幾張寫在照片裡面，不佔旁邊的位置
}
function mark(q) { const b = el.querySelector('.as-n'); if (!b) return; b.querySelectorAll('i').forEach((d, k) => d.classList.toggle('on', k === q.i)); const n = b.querySelector('b'); if (n) n.textContent = `${q.i + 1} / ${q.L.length}`; }
function load(q, i) { const m = el.querySelectorAll('.as-t img')[i], p = q.L[i]; if (!m || m.dataset.on) return; m.dataset.on = 1; Promise.resolve(typeof p.src === 'function' ? p.src() : p.src).then(u => { if (now === q) m.src = u; }).catch(() => { delete m.dataset.on; }); if (p.v) play(q, m.nextElementSibling, p.v); }
// 會動的照片：先看到第一格，影片能放了才蓋上去；沒有聲音、一直重複。放不了（省電模式、舊手機）或他關掉動態效果，就停在第一格
function play(q, v, b) { if (matchMedia('(prefers-reduced-motion:reduce)').matches) return; const u = q.url = URL.createObjectURL(new Blob([Uint8Array.from(atob(b), c => c.charCodeAt(0))], { type: 'video/mp4' })); v.muted = v.defaultMuted = true; v.onplaying = () => v.classList.add('on'); v.src = u; v.play()?.catch?.(() => { }); }
function step(d) { const q = now, n = q.L.length, i = (q.i + d + n) % n; q.track.scrollTo({ left: i * q.track.clientWidth, behavior: Math.abs(i - q.i) > 1 || matchMedia('(prefers-reduced-motion:reduce)').matches ? 'auto' : 'smooth' }); }
function run(t) {
  const q = now; if (!q) return; requestAnimationFrame(run); const dt = Math.min(.05, (t - (q.t || t)) / 1000); q.t = t; const r = stage.view === q.view ? q.at() : null, w = stage.w, h = stage.h; const seen = r && r.x1 > 8 && r.x0 < w - 8 && r.y1 > 40 && r.y0 < h - 8; if (!seen) { q.lost = (q.lost || 0) + dt; if (stage.view !== q.view || q.lost > .5) close(); return; } q.lost = 0;
  if (q.all) { const o = q.r0, dx = (r.x0 + r.x1 - o.x0 - o.x1) / 2, dy = (r.y0 + r.y1 - o.y0 - o.y1) / 2; if (Math.hypot(dx, dy) > 170) return close(); q.x = dx; q.y = dy; el.style.transform = `translate3d(${dx.toFixed(1)}px,${dy.toFixed(1)}px,0)`; return; }
  q.rect = r; q.car = q.carAt?.() || null; sync(q); follow(q); if (!q.hop && (q.chk = (q.chk || 0) + dt) > .35 && t - (q.mv || 0) > 400) { q.chk = 0; place(q); } const k = 1 - Math.exp(-9 * dt); q.x += (q.p.x - q.x) * k; q.y += (q.p.y - q.y) * k; el.style.transform = `translate3d(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px,0)`;
}
export const open_ = () => now?.key ?? null;
export function close(quiet) { const q = now; if (!q) return; now = null; el.classList.remove('on'); setTimeout(() => { if (!now) { el.hidden = true; el.innerHTML = ''; } }, 200); if (q.url) { el.querySelectorAll('video').forEach(v => v.pause()); setTimeout(() => URL.revokeObjectURL(q.url), 400); } q.done?.(quiet); stage.draw(); }
// L：[{src, r, alt}]；at()：那樣東西現在在畫面哪裡；car()：查理在哪裡（能不擋就不擋）；more：{t, go} 照片下面可以接過去讀的那篇
export function beside(L, { i = 0, key = '', at, car, more, done, name = '' }) {
  if (!L.length) return done?.(); make(); if (now) close(true); const rect = at() || { x0: stage.w * .4, x1: stage.w * .6, y0: stage.h * .5, y1: stage.h * .6 }, many = L.length > 1;
  el.classList.remove('all'); el.innerHTML = `<div class="as-t">${L.map((p, k) => `<button${many ? '' : ' tabindex="-1"'}><img alt="" draggable="false">${p.v ? '<video muted loop playsinline webkit-playsinline disablepictureinpicture tabindex="-1" aria-hidden="true"></video>' : ''}</button>`).join('')}</div>${many ? `<div class="as-n">${L.length < 8 ? `<span>${L.map(() => '<i></i>').join('')}</span>` : '<b></b>'}</div>` : ''}${more ? '<div class="as-b"><a role="button" tabindex="0"></a></div>' : ''}<button class="as-x" aria-label="收起照片">${X}</button>`;
  const q = now = { L, i, key, at, carAt: car, done, view: stage.view, rect, r0: rect, car: car?.() || null, foot: more ? 44 : 0, track: el.querySelector('.as-t'), x_: el.querySelector('.as-x') }; el.setAttribute('aria-label', name || '照片'); el.querySelectorAll('.as-t img').forEach((m, k) => { m.alt = L[k].alt || name || ''; });
  el.hidden = false; place(q, true); el.style.transform = `translate3d(${q.x}px,${q.y}px,0)`; q.x_.onclick = () => close(); q.track.onclick = () => { if (many) step(1); }; if (more) { const a = el.querySelector('a'); a.textContent = more.t; a.onclick = () => { close(true); more.go(); }; a.onkeydown = e => { if (e.key === 'Enter') a.click(); }; }
  q.track.onscroll = () => { if (!q.skip) { q.mv = performance.now(); sync(q); } }; mark(q); load(q, i); load(q, i + 1); requestAnimationFrame(() => { el.classList.add('on'); }); requestAnimationFrame(run); return q;
}
// 一個場景的照片一次全部浮出來，排在場景上面和下面；點其中一張就放大成那一張（主編 2026-12-26：「大場景可以點下去同時一起出現」）
export function spread(L, { key = '', at, done, name = '', pick }) {
  make(); if (now) close(true); const R = room(), r0 = at() || { x0: stage.w * .3, x1: stage.w * .7, y0: stage.h * .45, y1: stage.h * .6 }, W = R.x1 - R.x0, H = R.y1 - R.y0, n = L.length, G = 8, cap = app.clientWidth < 900 ? 176 : 230, sh = (r0.y1 - r0.y0) * .1, top = clamp(r0.y0 + sh - R.y0, 0, H), bot = clamp(R.y1 - r0.y1 + sh, 0, H), rs = L.map(p => p.r || .75);
  const cut = k => { const o = []; if (!k) return [[]]; for (const f of k > 3 ? [[k], [Math.floor(k / 2), Math.ceil(k / 2)]] : [[k]]) o.push(f); return o; }; let best = null; // 上面幾張、下面幾張、各排幾列：挑照片最大的那種
  for (let a = 0; a <= n; a++) for (const A of cut(a)) for (const B of cut(n - a)) { let i = 0, m = 1e9; const rows = [[A, top], [B, bot]].flatMap(([K, z]) => K.map(c => { const s = rs.slice(i, i + c), h = Math.min(cap, z / K.length - G, (W - G * (c - 1)) / s.reduce((p, q) => p + q, 0)); const q = { i, c, h }; i += c; m = Math.min(m, h); return q; })); if (!best || m > best.m) best = { m, rows, a: A.length }; }
  const P = [], put = (q, y) => { const w = rs.slice(q.i, q.i + q.c).reduce((p, v) => p + v * q.h + G, -G); let x = clamp((r0.x0 + r0.x1) / 2 - w / 2, R.x0, R.x1 - w); for (let i = q.i; i < q.i + q.c; i++) { P.push([x, y, rs[i] * q.h, q.h]); x += rs[i] * q.h + G; } }; best.rows.forEach(q => { q.h = Math.max(48, q.h); }); { const U = best.rows.slice(0, best.a), D = best.rows.slice(best.a); let y = clamp(r0.y0 + sh - U.reduce((p, q) => p + q.h + G, 0), R.y0, R.y1); for (const q of U) { put(q, y); y += q.h + G; } y = Math.min(r0.y1 - sh + G, R.y1 - D.reduce((p, q) => p + q.h + G, -G)); for (const q of D) { put(q, y); y += q.h + G; } }
  el.classList.add('all'); el.style.width = ''; el.innerHTML = L.map((p, i) => `<button class="as-g" style="left:${P[i][0].toFixed(1)}px;top:${P[i][1].toFixed(1)}px;width:${P[i][2].toFixed(1)}px;height:${P[i][3].toFixed(1)}px"><img alt="" draggable="false" src="${p.src}"></button>`).join(''); el.setAttribute('aria-label', name || '照片');
  const q = now = { L, key, at, done, all: 1, view: stage.view, r0, i: 0 }; el.querySelectorAll('.as-g').forEach((b, i) => { b.firstChild.alt = L[i].alt || name; b.onclick = () => { close(true); pick?.(i); }; }); el.hidden = false; el.style.transform = 'none'; requestAnimationFrame(() => { el.classList.add('on'); }); requestAnimationFrame(run); return q;
}

// ── 文章浮在旁邊讀（主編 2026-12-26：「文章不要把整個畫面都佔了，浮現在旁邊。但要好閱讀、可以閱讀」）──
// 所有會打開文章的地方都走 leaf.open()：書裡的場景和角色（book.js／tome.js）、書櫃（books.js）、公開版的百千報（reader.js）。說明在 README「文章浮在旁邊」。
// 直拿：從下面浮上來一半，抓著上緣往上拉高、往下拉收起。橫拿和電腦：右邊一欄。點的那樣東西一直看得到，世界在後面照樣活著。
// 三種手勢各管各的：上緣那一條管高低，字的地方只管滑文章，世界那一半點一下是收起（滑到不算）。
const quick = () => matchMedia('(prefers-reduced-motion:reduce)').matches, SIDE = '(min-width:900px),(orientation:landscape) and (min-width:560px)', DOWN = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>';
const half = H => Math.max(H * .54, Math.min(330, H - 130)); // 一半是多高（跟下面樣式同一個算法）
let lf = null, veil, pan, scr, bar, cutT = 0;
function sew() {
  if (veil) return; app = document.getElementById('app'); const l = document.createElement('style'); l.textContent = `
.lf{position:absolute;inset:0;z-index:30;touch-action:none;pointer-events:none}.lf[hidden]{display:none}.lf.on{pointer-events:auto}
.lf-p{position:absolute;left:0;right:0;bottom:0;margin:0 auto;max-width:680px;height:max(54%,min(330px,100% - 130px));display:flex;flex-direction:column;overflow:hidden;background:var(--pp,#fbf7ee);color:#221d19;border-radius:18px 18px 0 0;box-shadow:0 -5px 26px rgba(20,14,8,.3),0 -1px 3px rgba(20,14,8,.16);transform:translateY(calc(100% + 30px));transition:transform .34s cubic-bezier(.2,.8,.2,1),height .28s cubic-bezier(.2,.8,.2,1)}
.lf.on .lf-p{transform:none}.lf.tall .lf-p{height:calc(87% - env(safe-area-inset-top))}.lf.pull .lf-p{transition:none}
.lf-h{position:relative;flex:none;height:46px;display:flex;align-items:center;justify-content:space-between;padding:0 4px;touch-action:none;cursor:grab}.lf-h::before{content:'';position:absolute;left:50%;top:8px;width:38px;height:4px;margin-left:-19px;border-radius:2px;background:#cfc5b4}.lf-h::after{content:'';position:absolute;left:0;right:14px;top:100%;height:14px;z-index:1;background:linear-gradient(var(--pp,#fbf7ee),transparent);pointer-events:none}.lf-h .ic{color:inherit;cursor:pointer}.lf-h b{flex:1}
.lf-s{position:relative;flex:1;min-height:0;overflow-x:hidden;overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;touch-action:pan-y;outline:0;-webkit-user-select:text;user-select:text;overflow-wrap:break-word;padding-bottom:env(safe-area-inset-bottom)}
#app.lfon :is(.top,.scrub,.cap,.cloud,.hint,.dots,.odo,#xray,#sheet,.bq-n,.bq>.ic,.h-panel,.h-lb,.bk-x){opacity:0!important}
@media ${SIDE}{.lf.lf .lf-p{left:auto;right:max(10px,env(safe-area-inset-right));top:max(10px,env(safe-area-inset-top));bottom:max(10px,env(safe-area-inset-bottom));margin:0;width:clamp(330px,46%,480px);height:auto;border-radius:16px;box-shadow:0 6px 30px rgba(20,14,8,.34),0 1px 4px rgba(20,14,8,.2);transform:translateX(calc(100% + 40px))}.lf.on .lf-p{transform:none}.lf-h{cursor:default}.lf-h::before{display:none}}
@media (min-width:900px) and (min-height:620px){.lf.lf .lf-p{top:20px;right:20px;bottom:calc(var(--nav) + 20px)}}
@media(prefers-reduced-motion:reduce){.lf .lf-p{transition:none}}`; document.head.append(l);
  veil = document.createElement('div'); veil.className = 'lf'; veil.hidden = true; veil.innerHTML = '<section class="lf-p" role="dialog"><div class="lf-h"></div><div class="lf-s" tabindex="-1"></div></section>'; app.append(veil); [pan, bar, scr] = ['.lf-p', '.lf-h', '.lf-s'].map(s => veil.querySelector(s));
  let p0 = null; veil.addEventListener('pointerdown', e => { p0 = e.target === veil && lf ? { x: e.clientX, y: e.clientY, ok: performance.now() - lf.t0 > 300 } : null; }); veil.addEventListener('click', e => { if (e.target === veil && p0?.ok && Math.hypot(e.clientX - p0.x, e.clientY - p0.y) < 12) leaf.close(); p0 = null; }); veil.addEventListener('wheel', e => { if (e.target === veil) e.preventDefault(); }, { passive: false });
  // 上緣：跟著手指走，放手停在一半或拉高；往下拉過頭就收起；點一下換高低
  let g = null; const col = () => matchMedia(SIDE).matches;
  bar.addEventListener('pointerdown', e => { if (!lf || g || col() || e.target.closest('button')) return; try { bar.setPointerCapture(e.pointerId); } catch { } const h = pan.offsetHeight; g = { id: e.pointerId, y: e.clientY, h, at: h, L: [[e.timeStamp, e.clientY]], m: 0 }; });
  bar.addEventListener('pointermove', e => { if (g?.id !== e.pointerId) return; const d = g.y - e.clientY; if (!g.m && Math.abs(d) < 6) return; g.m = 1; veil.classList.add('pull'); g.L.push([e.timeStamp, e.clientY]); if (g.L.length > 6) g.L.shift(); g.at = clamp(g.h + d, 60, veil.clientHeight * .93); pan.style.height = g.at + 'px'; });
  const let_ = e => { if (g?.id !== e.pointerId) return; const q = g, [a, b] = [q.L[0], q.L.at(-1)], v = e.type === 'pointerup' && e.timeStamp - b[0] < 90 && b[0] > a[0] ? (a[1] - b[1]) / (b[0] - a[0]) : 0, low = half(veil.clientHeight), to = q.at + v * 190, top = veil.clientHeight * .87; g = null; veil.classList.remove('pull'); void pan.offsetHeight; if (!lf) return; if (!q.m) { if (e.type === 'pointerup') tall(!veil.classList.contains('tall')); return; } if (to < low * .62) return leaf.close(); tall(to > (low + top) / 2); }; bar.addEventListener('pointerup', let_); bar.addEventListener('pointercancel', let_);
  scr.addEventListener('scroll', () => { if (lf) lf.sc = performance.now(); }, { passive: true }); new ResizeObserver(cut).observe(pan);
  addEventListener('keydown', e => { if (!lf) return; e.stopPropagation(); if (e.key === 'Escape') { e.preventDefault(); lf.back ? lf.back() : leaf.close(); } else lf.key?.(e); }, true);
}
const tall = on => { pan.style.height = ''; veil.classList.toggle('tall', on); };
function cut() { // 直拿的時候，文章蓋住的那一塊不用畫，手機省一半力氣。高度還在變的時候先整張畫。旁邊那一欄四周都看得到世界，照樣整張畫
  const r = stage.r; if (!r?.setScissorTest || stage.soft) return; clearTimeout(cutT); r.setScissorTest(false); stage.draw(); if (!lf) return;
  cutT = setTimeout(() => { if (!lf || veil.classList.contains('pull') || matchMedia(SIDE).matches) return; const a = pan.getBoundingClientRect(), c = stage.canvas.getBoundingClientRect(), h = Math.min(stage.h, a.top - c.top + 24); if (h < 1 || a.width < c.width - 2) return; r.setScissor(0, stage.h - h, stage.w, h); r.setScissorTest(true); stage.draw(); }, 420);
}
// 鏡頭輕輕移一下，讓那樣東西落在沒被蓋住的那一塊中間；已經看得到就不動。收起來就移回去。只移畫面，不動查理和貓
function look(dt) {
  const q = lf, z = stage.tilt; let x = 0, y = 0; if (q?.at && stage.view === q.view) { let r = null; try { r = q.at(); } catch { } if (r) { const a = veil.getBoundingClientRect(), side = matchMedia(SIDE).matches, W = side ? pan.offsetLeft : stage.w, H = side ? stage.h : a.height - half(a.height), fit = (lo, hi, L) => { const m = L * .16, c = (lo + hi) / 2; return hi - lo > L - m * 2 ? c - L / 2 : lo < m ? lo - m : hi > L - m ? hi - L + m : 0; }; x = clamp(fit(r.x0 + z.x, r.x1 + z.x, W), -stage.w * .42, stage.w * .42); y = clamp(fit(r.y0 + z.y, r.y1 + z.y, H), -stage.h * .4, stage.h * .4); q.to = [x, y]; } else if (q.to) [x, y] = q.to; }
  const k = quick() ? 1 : 1 - Math.exp(-3.6 * dt); z.x += (x - z.x) * k; z.y += (y - z.y) * k; const off = Math.abs(x - z.x) + Math.abs(y - z.y); if (off < .3) { z.x = x; z.y = y; } else stage.need = true;
  if (!q) { stage.lazy = 0; if (off < .3) stage.aim = null; return; } const t = performance.now(); stage.lazy = t - q.t0 < 1000 || off > 1.5 ? 0 : t - (q.sc || 0) < 180 ? 90 : veil.classList.contains('tall') ? 80 : 30; // 一秒畫幾張：平常三十，正在滑文章或拉高了就少畫，把力氣讓給文章
}
export const leaf = {
  get on() { return !!lf; }, get s() { return scr; },
  // html：內容；cls：捲動那一塊的類別；at()：點的那樣東西現在在畫面哪裡；back：左上角退一層；share：分享；done：收起來以後；key：其他按鍵；y：從哪裡開始讀。已經開著就換內容，高低不變
  open(html, { cls = '', name = '', at, back, share, done, key, y = 0 } = {}) {
    sew(); if (now) close(true); const o = lf; clearTimeout(veil.T); lf = { t0: o?.t0 ?? performance.now(), at: at || o?.at, view: o?.view ?? stage.view, to: o?.to, done, back, key }; scr.className = 'lf-s ' + cls; scr.innerHTML = html; pan.setAttribute('aria-label', name); pan.className = 'lf-p' + (cls ? ' p-' + cls : '');
    bar.innerHTML = `${back ? `<button class="ic" data-b aria-label="回上一頁">${DOWN}</button>` : ''}<b></b>${share ? '<button class="ic" data-s aria-label="分享這篇"><svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v6h14v-6"/></svg></button>' : ''}<button class="ic" data-x aria-label="收起">${X}</button>`; bar.querySelector('[data-x]').onclick = () => leaf.close(); if (back) bar.querySelector('[data-b]').onclick = back; if (share) bar.querySelector('[data-s]').onclick = share;
    if (!o) { tall(false); veil.classList.remove('on'); veil.hidden = false; app.classList.add('lfon'); void pan.offsetHeight; veil.classList.add('on'); stage.aim = look; } scr.scrollTop = y; scr.focus({ preventScroll: true }); cut(); return scr;
  },
  close(quiet) { const q = lf; if (!q) return; lf = null; cut(); veil.classList.remove('on', 'pull'); app.classList.remove('lfon'); clearTimeout(veil.T); veil.T = setTimeout(() => { if (lf) return; veil.hidden = true; scr.innerHTML = ''; tall(false); }, quick() ? 0 : 340); if (document.activeElement === scr) scr.blur(); stage.draw(); q.done?.(quiet); },
};
