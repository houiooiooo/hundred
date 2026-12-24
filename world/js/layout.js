// 排圖：把畫好的小圖搬來搬去，看中間空出來的形狀。單位是公分，拖到框外的是擺在旁邊，不算
import { cv, load, fromFile, fromWork } from './design.js';
import { edt, close, holes, loops, path, sheet, solid } from './shape.js';
import { ruler } from './ruler.js';
import { openSheet, closeSheet, toast } from './app.js';
import { store } from './store.js';

const RED = '#dd8b77', PAPER = '#f5f2ed', INK = '#1a1a1a', clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const L = { fw: 13, fh: 6, items: [], sel: null, view: 1, tool: 'size', scaled: false }; // view 0 看圖 1 疊著看 2 只看空
const V = { k: 20, ox: 0, oy: 0, z: 1, px: 0, py: 0 };
let root, el, can, hooks, rule, saved = [], undo = [], gap = null, dirty = 0, dens = null, on = false;
const $ = s => el.querySelector(s);

// ── 小圖 ──
const mkArt = c => ({ c, w: c.width, h: c.height, s: solid(c) });
const inside = it => !it.o, used = () => L.items.filter(inside); // o：擺在旁邊，還沒用
function aside(it) { if (Math.abs(it.x) <= L.fw / 2 && Math.abs(it.y) <= L.fh / 2) { it.o = false; return; } const I = used().filter(i => i !== it), b = I.length && box(I); it.o = !(b && it.x > b.x0 && it.x < b.x1 && it.y > b.y0 && it.y < b.y1); } // 用手拖到框外才算擺在旁邊
const toWorld = (it, x, y) => { const k = it.w / it.a.w, c = Math.cos(it.r), s = Math.sin(it.r), X = (x - it.a.w / 2) * k * (it.f ? -1 : 1), Y = (y - it.a.h / 2) * k; return [it.x + X * c - Y * s, it.y + X * s + Y * c]; };
const toArt = (it, X, Y) => { const k = it.w / it.a.w, c = Math.cos(it.r), s = Math.sin(it.r), dx = X - it.x, dy = Y - it.y; return [(dx * c + dy * s) / k * (it.f ? -1 : 1) + it.a.w / 2, (-dx * s + dy * c) / k + it.a.h / 2]; };
const put = (x, it) => { const k = it.w / it.a.w; x.translate(it.x, it.y); x.rotate(it.r); x.scale(it.f ? -k : k, k); x.translate(-it.a.w / 2, -it.a.h / 2); };
function box(I) { let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const it of I) for (const q of it.a.s.hull) { const [x, y] = toWorld(it, q[0], q[1]); x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); } return { x0, y0, x1, y1, w: x1 - x0, h: y1 - y0, cx: (x0 + x1) / 2, cy: (y0 + y1) / 2 }; }
const long = it => Math.max(it.a.w, it.a.h) * it.w / it.a.w;
const bodyOf = (it, I) => I.some(o => o !== it && it.a.s.inHole(...toArt(it, o.x, o.y))) ? it.a.s.open : it.a.s.full; // 像圓框那樣圍著別人的，中間不填

// ── 空出來的形狀 ──
let grid = null;
function measure() {
  const I = used(); if (I.length < 2) return gap = null; const b = box(I), R = clamp(.062 * (b.w + b.h), .15, 4), g = 210 / Math.max(b.w, b.h), pad = Math.ceil(R * g) + 3, W = Math.ceil(b.w * g) + 2 * pad, H = Math.ceil(b.h * g) + 2 * pad;
  grid ||= cv(8, 8); if (grid.width !== W || grid.height !== H) { grid.width = W; grid.height = H; } const x = grid.getContext('2d', { willReadFrequently: true }); x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, W, H); const x0 = b.x0 - pad / g, y0 = b.y0 - pad / g; x.fillStyle = '#000';
  for (const it of I) { x.setTransform(g, 0, 0, g, -x0 * g, -y0 * g); put(x, it); x.fill(bodyOf(it, I), 'evenodd'); }
  const d = x.getImageData(0, 0, W, H).data, ink = new Uint8Array(W * H); for (let i = 0; i < ink.length; i++) ink[i] = d[i * 4 + 3] > 110 ? 1 : 0;
  const f = close(ink, W, H, R * g), ho = holes(f, W, H); let all = 0, open = 0; const no = new Uint8Array(W * H); for (let i = 0; i < f.length; i++) { if (ho[i]) f[i] = 1; const v = f[i] >= 0; if (v) { all++; if (!ink[i]) { open++; continue; } } no[i] = 1; }
  let m = 0, mi = -1; if (open) { const D = edt(no, W, H); for (let i = 0; i < D.length; i++) if (D[i] > m) { m = D[i]; mi = i; } }
  return gap = { path: path(loops(f, W, H)), x0: x0 + .5 / g, y0: y0 + .5 / g, g, open: all ? open / all : 0, wide: 2 * m / g, wx: x0 + (mi % W + .5) / g, wy: y0 + ((mi / W | 0) + .5) / g };
}
const fillGap = (x, base) => { x.save(); x.setTransform(...base); x.translate(gap.x0, gap.y0); x.scale(1 / gap.g, 1 / gap.g); x.fill(gap.path, 'evenodd'); x.restore(); };

// ── 畫 ──
function area() { const p = $('.t-panel'), t = 96, h = el.clientHeight - p.offsetHeight - 66; return { w: el.clientWidth, t, h: Math.max(80, h - t) }; }
function fit() { // 框和擺在外面的都看得到
  const o = L.items, b = { x0: -L.fw / 2, x1: L.fw / 2, y0: -L.fh / 2, y1: L.fh / 2 }; if (o.length) { const q = box(o); b.x0 = Math.min(b.x0, q.x0); b.x1 = Math.max(b.x1, q.x1); b.y0 = Math.min(b.y0, q.y0); b.y1 = Math.max(b.y1, q.y1); }
  V.fit = b; V.z = 1; V.px = V.py = 0; place();
}
function place() { const a = area(), b = V.fit, k = Math.min((a.w - 40) / (b.x1 - b.x0), (a.h - 30) / (b.y1 - b.y0)) * V.z; V.k = k; V.ox = a.w / 2 + V.px - (b.x0 + b.x1) / 2 * k; V.oy = a.t + a.h / 2 + V.py - (b.y0 + b.y1) / 2 * k; draw(); }
const cm = (px, py) => [(px - V.ox) / V.k, (py - V.oy) / V.k];
function draw(re) { if (re) L.stale = true; if (!dirty) dirty = requestAnimationFrame(paint); }
function paint() {
  dirty = 0; if (!on) return; if (L.stale) { L.stale = false; measure(); say(); }
  const w = el.clientWidth, h = el.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (can.width !== Math.round(w * r) || can.height !== Math.round(h * r)) { can.width = Math.round(w * r); can.height = Math.round(h * r); } const x = can.getContext('2d'); x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = PAPER; x.fillRect(0, 0, can.width, can.height);
  const K = V.k * r, base = [K, 0, 0, K, V.ox * r, V.oy * r], I = used(), only = L.view === 2; x.imageSmoothingQuality = 'high';
  if (gap && L.view) { x.fillStyle = only ? INK : RED; fillGap(x, base); x.fillStyle = PAPER; for (const it of I) { x.setTransform(...base); put(x, it); x.fill(bodyOf(it, I), 'evenodd'); } }
  for (const it of L.items) { const i = inside(it); if (only && i) continue; x.setTransform(...base); put(x, it); x.globalAlpha = i ? 1 : .32; x.globalCompositeOperation = 'multiply'; x.drawImage(it.a.c, 0, 0); x.globalCompositeOperation = 'source-over'; x.globalAlpha = 1; }
  x.setTransform(r, 0, 0, r, 0, 0); const X = V.ox - L.fw / 2 * V.k, Y = V.oy - L.fh / 2 * V.k, fw = L.fw * V.k, fh = L.fh * V.k; x.strokeStyle = 'rgba(26,26,26,.38)'; x.lineWidth = 1; x.setLineDash([5, 5]); x.strokeRect(X, Y, fw, fh); x.setLineDash([]);
  x.fillStyle = '#7a756f'; x.font = '500 15px "Cormorant Garamond",serif'; x.textAlign = 'center'; const n = v => String(Math.round(v * 10) / 10); x.fillText(n(L.fw), X + fw / 2, Y + fh + 15); x.save(); x.translate(X - 6, Y + fh / 2); x.rotate(-Math.PI / 2); x.fillText(n(L.fh), 0, 0); x.restore();
  if (gap && L.view && gap.wide > .05) { const cx = V.ox + gap.wx * V.k, cy = V.oy + gap.wy * V.k, R = gap.wide / 2 * V.k; x.strokeStyle = '#fffdf8'; x.lineWidth = 1.5; x.beginPath(); x.arc(cx, cy, R, 0, 7); x.stroke(); if (R > 13) { x.fillStyle = '#fffdf8'; x.font = `600 ${clamp(R * .62, 14, 26)}px "Cormorant Garamond",serif`; x.textBaseline = 'middle'; x.fillText(gap.wide.toFixed(1), cx, cy + 1); x.textBaseline = 'alphabetic'; } }
  const S = L.sel; if (S) { for (const [c, lw] of [['#fffdf8', 3.4], [INK, 1.3]]) { x.setTransform(...base); put(x, S); x.strokeStyle = c; x.lineWidth = lw / (V.k * S.w / S.a.w); x.lineJoin = 'round'; x.stroke(S.a.s.full); } }
}
function say() {
  const I = used(), b = I.length ? box(I) : null; $('[data-w]').textContent = b ? b.w.toFixed(1) : L.fw.toFixed(1); $('[data-h]').textContent = b ? b.h.toFixed(1) : L.fh.toFixed(1);
  $('.say').innerHTML = gap ? `<span>留白</span><b>${Math.round(gap.open * 100)}%</b><span>最寬</span><b>${gap.wide.toFixed(1)}</b><span>公分</span>` : ''; $('.none').hidden = L.items.length > 0; $('.seg').hidden = !L.items.length;
  for (const k of ['copy', 'flip', 'del']) $(`[data-a=${k}]`).disabled = !L.sel; $('[data-a=undo]').disabled = !undo.length; rule?.draw();
}

// ── 復原 ──
const snap = () => ({ fw: L.fw, fh: L.fh, items: L.items.map(i => ({ ...i })), sel: L.items.indexOf(L.sel) });
const mark = () => { undo.push(snap()); if (undo.length > 60) undo.shift(); };
const back = q => { L.fw = q.fw; L.fh = q.fh; L.items = q.items.map(i => ({ ...i })); L.sel = L.items[q.sel] || null; };
const same = q => JSON.stringify([q.fw, q.fh, q.items.map(i => [i.x, i.y, i.w, i.r, i.f, i.o])]);
function changed(o = {}) { if (!o.dens) dens = null; draw(true); clearTimeout(changed.t); changed.t = setTimeout(draft, 900); }

// ── 尺 ──
const whole = () => { const I = used(); return I.length ? box(I) : null; };
function scaleAll(k, about) { const I = used(), b = about || box(I); for (const i of I) { i.x = b.cx + (i.x - b.cx) * k; i.y = b.cy + (i.y - b.cy) * k; i.w *= k; } }
let turn = 0;
const MODES = {
  size: { t: '大小', get: () => L.sel ? long(L.sel) : (b => b ? Math.max(b.w, b.h) : 0)(whole()), set(v) { if (L.sel) L.sel.w *= v / long(L.sel); else { const b = whole(); if (!b) return; scaleAll(v / Math.max(b.w, b.h), b); } changed(); }, min: .3, max: 60, px: 60, step: .1, u: () => L.sel ? '公分' : '公分　整張', d: 1 },
  rot: { t: '角度', get: () => { const d = (L.sel ? L.sel.r : turn) * 180 / Math.PI; return ((d + 180) % 360 + 360) % 360 - 180; }, set(v) { const r = v * Math.PI / 180; if (L.sel) L.sel.r = r; else { const b = turn0; if (!b) return; const c = Math.cos(r - turn), s = Math.sin(r - turn); for (const i of b.I) { const dx = i.x - b.cx, dy = i.y - b.cy; i.x = b.cx + dx * c - dy * s; i.y = b.cy + dx * s + dy * c; i.r += r - turn; } turn = r; } changed(); }, min: -180, max: 180, px: 5, step: 5, u: () => L.sel ? '度' : '度　整張', d: 0 },
  dens: { t: '疏密', get: () => dens?.v || 0, set: spread, min: -100, max: 100, px: 5, step: 5, txt: v => Math.abs(v) < .5 ? '現在這樣' : v < 0 ? `疏　${Math.round(-v)}` : `密　${Math.round(v)}`, d: 0 },
  fw: { t: '框寬', get: () => L.fw, set(v) { L.fw = Math.round(v * 10) / 10; changed(); fit(); }, min: 1, max: 60, px: 26, u: () => '公分', d: 1 },
  fh: { t: '框高', get: () => L.fh, set(v) { L.fh = Math.round(v * 10) / 10; changed(); fit(); }, min: 1, max: 60, px: 26, u: () => '公分', d: 1 },
};
let turn0 = null;
function spread(v) { // 整張的尺寸不變：小圖縮小、中間就鬆開；放大就擠緊
  if (!dens) { const I = used(); if (I.length < 2) return; dens = { v: 0, b: box(I), I, p: I.map(i => ({ x: i.x, y: i.y, w: i.w })) }; } const { b, I, p } = dens, s = 2 ** (v / 80); dens.v = v; I.forEach((it, n) => { it.w = p[n].w * s; });
  for (const [c, l, m] of [['x', 'w', 'cx'], ['y', 'h', 'cy']]) { // 橫的直的各自對齊原來的邊
    const at = a => { I.forEach((it, n) => { it[c] = b[m] + (p[n][c] - b[m]) * a; }); return box(I); }; let lo = 0, hi = 4; for (let n = 0; n < 18; n++) { const a = (lo + hi) / 2; if (at(a)[l] > b[l]) hi = a; else lo = a; } const d = b[m] - at(lo)[m]; for (const it of I) it[c] += d;
  } changed({ dens: 1 });
}
function modes() { const m = $('.t-modes'); m.innerHTML = Object.entries(MODES).map(([k, q]) => `<button role="tab" data-m="${k}" aria-selected="${k === L.tool}">${q.t}</button>`).join(''); m.querySelectorAll('button').forEach(b => { b.onclick = () => { rule.stop(); L.tool = b.dataset.m; turn = 0; modes(); rule.draw(); }; }); }

// ── 手指 ──
const P = new Map(); let g = null;
function hit(px, py) { const [X, Y] = cm(px, py); let best = null, bd = 16 / V.k; for (const it of L.items) { const d = it.a.s.dist(...toArt(it, X, Y)) * it.w / it.a.w; if (d < bd || (d === 0 && bd === 0)) { bd = d; best = it; } } return best; }
const pos = e => { const r = can.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
function down(e) {
  try { can.setPointerCapture(e.pointerId); } catch { } closeSheet(); rule.stop(); P.set(e.pointerId, pos(e)); const [a, b] = [...P.values()];
  if (P.size === 1) { const it = hit(a.x, a.y); g = { it, s: a, x: it?.x, y: it?.y, vx: V.px, vy: V.py, mv: false }; }
  else if (P.size === 2) { const mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2, S = g?.it && g.mv ? g.it : L.sel, near = S && [a, b, { x: mx, y: my }].some(q => { const [X, Y] = cm(q.x, q.y); return Math.hypot(X - S.x, Y - S.y) < long(S) * .75 + 12 / V.k; }); if (near && !g?.mv) mark(); g = { two: true, it: near ? S : null, d: Math.hypot(a.x - b.x, a.y - b.y) || 1, an: Math.atan2(b.y - a.y, b.x - a.x), mx, my, w: S?.w, r: S?.r, x: S?.x, y: S?.y, z: V.z, vx: V.px, vy: V.py, mv: true }; }
}
function move(e) {
  if (!P.has(e.pointerId)) return; P.set(e.pointerId, pos(e)); if (!g) return; const [a, b] = [...P.values()];
  if (g.two) { if (!b) return; const k = Math.hypot(a.x - b.x, a.y - b.y) / g.d, da = Math.atan2(b.y - a.y, b.x - a.x) - g.an, mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; if (g.it) { g.it.w = clamp(g.w * k, .1, 60); g.it.r = g.r + da; g.it.x = g.x + (mx - g.mx) / V.k; g.it.y = g.y + (my - g.my) / V.k; aside(g.it); changed(); } else zoom(g.z * k, g.mx, g.my, mx - g.mx, my - g.my); return; }
  const dx = a.x - g.s.x, dy = a.y - g.s.y; if (!g.mv) { if (Math.hypot(dx, dy) < 5) return; g.mv = true; if (g.it) { mark(); L.sel = g.it; turn = 0; } }
  if (g.it) { g.it.x = g.x + dx / V.k; g.it.y = g.y + dy / V.k; aside(g.it); changed(); } else { V.px = g.vx + dx; V.py = g.vy + dy; place(); }
}
function up(e) {
  if (!P.delete(e.pointerId)) return; if (P.size) { g = g?.two ? null : g; return; } const q = g; g = null; if (!q || q.mv) { if (V.z <= 1.02 && q && !q.it) { V.z = 1; V.px = V.py = 0; place(); } say(); return; }
  if (e.type === 'pointerup') { L.sel = q.it === L.sel ? null : q.it; turn = 0; say(); draw(); }
}
function zoom(z, x, y, dx = 0, dy = 0) { z = clamp(z, 1, 8); const a = area(), k = z / (g?.z || V.z), cx = a.w / 2, cy = a.t + a.h / 2, vx = g ? g.vx : V.px, vy = g ? g.vy : V.py; V.px = x - cx - (x - cx - vx) * k + dx; V.py = y - cy - (y - cy - vy) * k + dy; V.z = z; place(); }

// ── 放進來 ──
const median = () => { const s = used().map(long).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : 0; };
const add = (a, o) => { const it = { a, x: 0, y: 0, w: 1, r: 0, f: false, o: false, ...o }; L.items.push(it); return it; };
function addArts(A, at) { if (!L.items.length) { L.tool = 'size'; modes(); } // at：同一張紙上的位置（像素），保留他畫的排法
  mark(); L.sel = null; const first = !L.items.length;
  if (at) {
    const N = A.map((a, i) => add(a, { x: at[i].x + a.w / 2, y: at[i].y + a.h / 2, w: a.w })), b = box(N); if (first && (b.w > b.h) !== (L.fw > L.fh) && Math.max(b.w / b.h, b.h / b.w) > 1.12) [L.fw, L.fh] = [L.fh, L.fw];
    const k = first ? Math.min(L.fw / b.w, L.fh / b.h) : Math.min(L.fw / b.w, L.fh / b.h) * .9, wide = L.fw >= L.fh; for (const i of N) { i.w *= k; i.x = (i.x - b.cx) * k; i.y = (i.y - b.cy) * k; } if (!first) { const q = box(N), o = L.items.filter(i => !N.includes(i)), B = box(o), D = wide ? [0, Math.max(L.fh / 2, B.y1) + .6 - q.y0] : [Math.max(L.fw / 2, B.x1) + .6 - q.x0, 0]; for (const i of N) { i.x += D[0]; i.y += D[1]; i.o = true; } } // 已經有東西：先擺在框外
  } else if (first && A.length > 1) { const c = Math.max(1, Math.round(Math.sqrt(A.length * L.fw / L.fh))), rows = Math.ceil(A.length / c), W = L.fw / c, H = L.fh / rows; A.forEach((a, i) => { const n = Math.floor(i / c) === rows - 1 ? A.length - c * (rows - 1) : c; add(a, { x: (i % c + .5 - n / 2) * W, y: ((i / c | 0) + .5 - rows / 2) * H, w: a.w * Math.min(W * .86 / a.w, H * .86 / a.h) }); }); }
  else if (A.length === 1) { const a = A[0]; if (first) L.sel = add(a, { w: a.w * Math.min(L.fw / a.w, L.fh / a.h) * .5 }); else { const s = median() || 2; measure(); L.sel = add(a, { w: s * a.w / Math.max(a.w, a.h), x: gap?.wide > .3 ? gap.wx : 0, y: gap?.wide > .3 ? gap.wy : 0 }); } } // 一個：落在最寬的那塊空
  else { const s = median() || 2, wide = L.fw >= L.fh, B = box(L.items), side = wide ? L.fw : L.fh, per = Math.max(1, Math.floor(side / (s * 1.15))); A.forEach((a, i) => { const u = (i % per + .5) * s * 1.15 - side / 2, v = (Math.floor(i / per) + .5) * s * 1.15 + .4; add(a, { o: true, w: s * a.w / Math.max(a.w, a.h), x: wide ? u : Math.max(L.fw / 2, B.x1) + v, y: wide ? Math.max(L.fh / 2, B.y1) + v : u }); }); }
  changed(); fit(); say();
}
async function files(list) {
  const F = [...list]; if (!F.length) return; toast('整理中', 9000); const C = []; let bad = 0; for (const f of F) { try { C.push((await fromFile(f, F.length > 1 ? Math.min(1100, 3000 / Math.sqrt(F.length)) : 2200)).canvas); } catch { bad++; } } toast(bad ? `有 ${bad} 張讀不出來` : '好了', bad ? 2600 : 500); if (!C.length) return;
  if (C.length > 1) { closeSheet(); return addArts(C.map(mkArt)); } const S = sheet(C[0]); if (S.one) { closeSheet(); return addArts([mkArt(C[0])]); } cutup(C[0], S);
}
function cutup(c, S) { // 一張紙上有好幾個：拆成幾個由他決定
  const n = S.steps.length, b = openSheet(`<h2></h2><div class="cutup"><canvas width="${S.W * 2}" height="${S.H * 2}"></canvas></div><label class="rg"><span>拆細</span><input type="range" min="0" max="${n}" step="1" value="${S.best}" aria-label="拆成幾個"><span>不拆</span></label><div class="cutup-row"><span class="fold" style="margin:0">一個顏色是一個</span><button class="pill dark">放進來</button></div>`), k = b.querySelector('canvas'), x = k.getContext('2d'), r = b.querySelector('input'), H = ['#b23a2a', '#2c6e8f', '#c98a1b', '#4e7d4a', '#7a4d8c', '#1a1a1a', '#c2608a', '#5d7fb8'];
  const show = () => { const v = +r.value; x.clearRect(0, 0, k.width, k.height); if (v >= n) { b.querySelector('h2').textContent = '當成一個'; x.drawImage(c, 0, 0, k.width, k.height); return; } const { L: M, B } = S.split(S.steps[v]), im = x.createImageData(S.W, S.H), id = new Map(B.map((q, i) => [q.id, H[i % H.length].match(/\w\w/g).map(h => parseInt(h, 16))])); for (let i = 0; i < M.length; i++) { const q = id.get(M[i]); if (q) { im.data[i * 4] = q[0]; im.data[i * 4 + 1] = q[1]; im.data[i * 4 + 2] = q[2]; im.data[i * 4 + 3] = 64; } } const t = cv(S.W, S.H); t.getContext('2d').putImageData(im, 0, 0); x.imageSmoothingEnabled = true; x.drawImage(t, 0, 0, k.width, k.height); x.drawImage(c, 0, 0, k.width, k.height); b.querySelector('h2').textContent = `拆成 ${B.length} 個`; };
  show(); r.oninput = show; b.querySelector('.pill').onclick = () => { const v = +r.value; closeSheet(); if (v >= n) return addArts([mkArt(c)]); const Q = S.cut(S.steps[v]); addArts(Q.map(q => mkArt(q.canvas)), Q); };
}

// ── 存：小圖併成一張圖集，位置另外記 ──
function pack() {
  const A = [...new Set(L.items.map(i => i.a))].sort((a, b) => b.h - a.h), W = Math.min(4000, Math.max(...A.map(a => a.w), Math.sqrt(A.reduce((s, a) => s + (a.w + 4) * (a.h + 4), 0)) * 1.12)) + 4; let x = 2, y = 2, row = 0; const R = A.map(a => { if (x + a.w + 2 > W && x > 2) { x = 2; y += row + 4; row = 0; } const q = [x, y]; x += a.w + 4; row = Math.max(row, a.h); return q; }), H = y + row + 2, k = Math.min(1, 4000 / W, 4000 / H), c = cv(W * k, H * k), t = c.getContext('2d'); t.imageSmoothingQuality = 'high'; t.scale(k, k); A.forEach((a, i) => t.drawImage(a.c, ...R[i]));
  return { A, c, rec: { fw: L.fw, fh: L.fh, arts: A.map((a, i) => ({ x: R[i][0] * k, y: R[i][1] * k, w: a.w * k, h: a.h * k })), items: L.items.map(i => ({ a: A.indexOf(i.a), x: i.x, y: i.y, w: i.w, r: i.r, f: i.f, o: !!i.o })) } };
}
const png = c => new Promise(r => c.toBlob(r, 'image/png'));
async function unpack(rec, src) { const i = await load(src), A = rec.arts.map(q => { const c = cv(Math.round(q.w), Math.round(q.h)); c.getContext('2d').drawImage(i, q.x, q.y, q.w, q.h, 0, 0, c.width, c.height); return mkArt(c); }); return { fw: rec.fw, fh: rec.fh, sel: -1, items: rec.items.map(q => ({ ...q, a: A[q.a] })) }; }
const idb = { // 還沒存的，這支手機先記著
  open() { return this.p ||= new Promise((ok, no) => { try { const r = indexedDB.open('baiqian-layout', 1); r.onupgradeneeded = () => r.result.createObjectStore('a'); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }); },
  async get(k) { try { const d = await this.open(); return await new Promise(ok => { const r = d.transaction('a').objectStore('a').get(k); r.onsuccess = () => ok(r.result); r.onerror = () => ok(null); }); } catch { return null; } },
  async put(k, v) { try { const d = await this.open(); d.transaction('a', 'readwrite').objectStore('a').put(v, k); } catch { } },
};
let kept = { key: '' }; const artKey = A => A.map(a => a.id ||= Math.random().toString(36).slice(2, 9)).join();
async function draft() { if (!L.items.length) return idb.put('draft', null); const p = pack(), key = artKey(p.A); if (kept.key !== key) { const b = await (await png(p.c)).arrayBuffer(); kept = { key, b }; } idb.put('draft', { rec: p.rec, png: kept.b }); } // 存位元組，舊的 iPhone 存 Blob 會掉
let sent = { key: '' };
async function save() {
  if (!L.items.length) return toast('先放圖進來'); let as = null; if (!store.local) { try { as = await window.claude?.use?.('assets'); } catch { } if (!as) return toast('這裡存不了，這支手機有先記著'); } toast('存起來', 9000); const p = pack(), key = artKey(p.A);
  try { if (as && sent.key !== key) sent = { key, id: (await as.upload(await png(p.c))).id }; const d = compose(500), t = cv(200, 200), x = t.getContext('2d'); x.fillStyle = PAPER; x.fillRect(0, 0, 200, 200); if (d) { const k = Math.min(180 / d.w, 180 / d.h), q = [100 - d.w * k / 2, 100 - d.h * k / 2, d.w * k, d.h * k]; if (d.gap) x.drawImage(d.gap.canvas, ...q); x.drawImage(d.canvas, ...q); } const id = 'l' + Date.now(), r = { t: Date.now(), ...p.rec, ...(as ? { atlas: sent.id } : { data: p.c.toDataURL('image/png') }), thumb: t.toDataURL('image/jpeg', .8) }; if (!await store.put('layouts', id, r)) throw 0; saved.unshift({ id, ...r }); toast('存好了，在「加圖」裡'); } catch (e) { console.warn(e); toast('沒有存成功，等一下再按一次'); }
}

// ── 變成一張圖，貼到身上 ──
function compose(max = 2000) {
  const I = used(); if (!I.length) return null; measure(); const b = box(I), k = Math.min(max / Math.max(b.w, b.h), 220), c = cv(b.w * k, b.h * k), x = c.getContext('2d'), kx = c.width / b.w, ky = c.height / b.h, base = [kx, 0, 0, ky, -b.x0 * kx, -b.y0 * ky]; x.imageSmoothingQuality = 'high'; for (const it of I) { x.setTransform(...base); put(x, it); x.drawImage(it.a.c, 0, 0); }
  let o = null; if (gap) { const q = Math.min(1, 900 / Math.max(c.width, c.height)), a = cv(c.width * q, c.height * q), y = a.getContext('2d'), B = [a.width / b.w, 0, 0, a.height / b.h, -b.x0 * a.width / b.w, -b.y0 * a.height / b.h]; y.fillStyle = 'rgba(214,74,48,.6)'; fillGap(y, B); y.globalCompositeOperation = 'destination-out'; y.fillStyle = '#000'; for (const it of I) { y.setTransform(...B); put(y, it); y.fill(bodyOf(it, I), 'evenodd'); } o = { canvas: a, open: gap.open }; }
  return { src: 'mine', lay: true, canvas: c, w: c.width, h: c.height, ratio: b.w / b.h, cm: b.w, gap: o };
}

// ── 進出 ──
const IC = { add: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="M12 8.500v7M8.500 12h7"/>', copy: '<rect x="8.500" y="8.500" width="11.500" height="11.500" rx="2"/><path d="M15.500 5.500V5a1.500 1.500 0 0 0-1.500-1.500H5A1.500 1.500 0 0 0 3.500 5v9A1.500 1.500 0 0 0 5 15.500h.5"/>', flip: '<path d="M12 3v18M9 7 4 17h5zM15 7l5 10h-5z"/>', del: '<path d="M5 7h14M10 7V4.500h4V7M7 7l1 12.500h8L17 7"/>', body: '<path d="M8 21c1-5-1-8 1-12 .8-2 .8-4 .8-6M17 21c-.8-4.500 1.500-6.500.8-11-.4-2.500-.8-4.500-.8-7"/><path d="M11.500 11.500h3v4h-3z"/>', undo: '<path d="M8.500 5 4.500 9l4 4M5 9h9a5 5 0 0 1 0 10H9"/>', turn: '<rect x="3.500" y="13" width="13" height="7" rx="1"/><path d="M13.500 4.500a6 6 0 0 1 6 6M17.300 8.500l2.200 2.200 2.200-2.200"/>', save: '<path d="M6 4h12v16l-6-4.500L6 20z"/>' };
const svg = k => `<svg viewBox="0 0 24 24">${IC[k]}</svg>`, ic = (k, t) => `<button class="ic" data-a="${k}" aria-label="${t}">${svg(k)}</button>`, bt = (k, t) => `<button data-a="${k}">${svg(k)}<span>${t}</span></button>`;
function build() {
  const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/layout.css'; const css = new Promise(r => { l.onload = l.onerror = r; }); document.head.append(l);
  el = document.createElement('div'); el.id = 't-lay'; el.innerHTML = `<canvas tabindex="0" aria-label="排圖的檯面"></canvas><div class="none" hidden><p>把畫好的小圖放進來。<br>一張紙畫很多個也可以，會自己拆開。${store.local ? '<br>圖只留在你的手機。' : ''}</p><button class="pill dark" data-a="pick">選照片</button></div><div class="top"><div><div class="dim"><b data-w></b><em>×</em><b data-h></b><span>公分</span></div><div class="say" aria-live="off"></div></div><div class="tools">${ic('turn', '框橫直對調')}${ic('undo', '復原')}${ic('save', '存起來')}</div></div>
  <div class="t-panel"><div class="seg">${['看圖', '疊著看', '只看空'].map((t, i) => `<button data-v="${i}" aria-pressed="${i === L.view}">${t}</button>`).join('')}</div><div class="t-modes" role="tablist"></div><div class="ruler" role="slider" tabindex="0"><canvas></canvas><i></i><output></output></div><div class="t-bar">${bt('add', '加圖')}${bt('copy', '再一個')}${bt('flip', '翻面')}${bt('del', '拿掉')}${bt('body', '貼到身上')}</div></div><input type="file" accept="image/*" multiple hidden>`;
  root.append(el); can = el.firstChild; can.onpointerdown = down; can.onpointermove = move; can.onpointerup = can.onpointercancel = up; can.onwheel = e => { e.preventDefault(); const q = pos(e); zoom(V.z * (1 - e.deltaY * .0015), q.x, q.y); };
  can.onkeydown = e => { const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key]; if (d && L.sel) { e.preventDefault(); mark(); L.sel.x += d[0] * .1; L.sel.y += d[1] * .1; aside(L.sel); changed(); } if (/^(Delete|Backspace)$/.test(e.key) && L.sel) act('del'); };
  el.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a); }); el.querySelectorAll('[data-v]').forEach(b => { b.onclick = () => { L.view = +b.dataset.v; el.querySelectorAll('[data-v]').forEach(q => q.setAttribute('aria-pressed', q === b)); draw(); }; });
  const inp = el.querySelector('input'); inp.onchange = async () => { const f = [...inp.files]; inp.value = ''; await files(f); };
  rule = ruler($('.ruler'), () => MODES[L.tool], { change: () => rule.draw(), start() { mark(); const b = whole(); if (L.tool === 'rot' && !L.sel) { turn = 0; turn0 = b && { ...b, I: used() }; } }, end() { say(); if (L.tool === 'rot' && !L.sel) { turn = 0; rule.draw(); } } }); modes();
  new ResizeObserver(() => { if (on && el.clientWidth) { place(); rule.draw(); } }).observe(el); return css;
}
function act(k) {
  rule.stop(); const S = L.sel; if (k === 'pick') return el.querySelector('input').click(); if (k === 'save') return save(); if (k === 'body') return leave(); if (k === 'add') return hooks.lib({ strip: saved, open: openSaved, files, pick: async d => { const c = cv(d.w, d.h); c.getContext('2d').drawImage(d.canvas, 0, 0); addArts([mkArt(c)]); } });
  if (k === 'undo') { let q; const now = same(snap()); do q = undo.pop(); while (q && same(q) === now); if (!q) return say(); const f = q.fw !== L.fw || q.fh !== L.fh || q.items.length !== L.items.length; back(q); changed(); if (f) fit(); return say(); }
  if (k === 'turn') { mark(); [L.fw, L.fh] = [L.fh, L.fw]; changed(); fit(); return say(); } if (!S) return; mark();
  if (k === 'flip') S.f = !S.f; if (k === 'del') { L.items.splice(L.items.indexOf(S), 1); L.sel = null; } if (k === 'copy') { const d = long(S) * .55, sx = S.x > 0 ? -1 : 1, sy = S.y > 0 ? -1 : 1; L.sel = add(S.a, { ...S, x: S.x + d * sx, y: S.y + d * .35 * sy }); } changed(); say();
}
async function openSaved(r) { try { const q = await unpack(r, r.data || '/_blob/' + r.atlas); mark(); back(q); sent = { key: '' }; closeSheet(); changed(); fit(); say(); } catch (e) { console.warn(e); toast('打不開這一筆'); } }
export async function open(rootEl, h, now) { // now：在身上量到的寬，跟排的時候不一樣就整張跟著改
  root = rootEl; hooks = h; let first = !el; if (first) { const css = build(); store.list('layouts').then(l => { saved = l.sort((a, b) => b.t - a.t); }); const d = await idb.get('draft'); await css; if (!d && store.local) L.fw = L.fh = 10; if (d) { try { const u = URL.createObjectURL(new Blob([d.png], { type: 'image/png' })); back(await unpack(d.rec, u)); URL.revokeObjectURL(u); } catch (e) { console.warn(e); } } }
  on = true; root.classList.add('laying'); el.hidden = false; const b = !first && now && whole(); if (b && Math.abs(now / b.w - 1) > .004) { mark(); const k = now / b.w; for (const i of L.items) { i.x *= k; i.y *= k; i.w *= k; } L.fw *= k; L.fh *= k; changed(); }
  if (!L.items.length) { L.tool = 'fw'; modes(); } L.stale = true; const n = $('.none'); n.style.bottom = $('.t-panel').offsetHeight + 'px'; fit(); say(); rule.draw(); document.fonts?.ready.then(() => draw());
}
function leave() { const d = compose(); on = false; L.sel = null; root.classList.remove('laying'); el.hidden = true; hooks.done(d); }
export const __l = { L, V, get gap() { return gap; }, get undo() { return undo; }, files, addArts, mkArt, act, compose, measure, cm, box: () => whole(), spread, unpack, pack, draft, open: () => on };
