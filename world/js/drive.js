// 查理怎麼開。只有數字，不碰畫面：要像車，不像游標。
// 車頭方向 yaw：0 是往 +z，正的往 +x 轉。前輪在 +1.02、後輪在 -.98。
export const WB = 2, FA = 1.02, RA = .98, LOCK = .74, RMIN = WB / Math.tan(LOCK), HALF = 1.62, WIDE = .62;
const PI = Math.PI, TAU = PI * 2, { sin, cos, tan, atan2, atan, hypot, abs, min, max, sign, sqrt } = Math;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v, lerp = (a, b, t) => a + (b - a) * t;
export const wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; };
const CIR = [1.06, .36, -.36, -1.04]; // 車身用四個圓來算有沒有碰到

export class Drive {
  constructor() { Object.assign(this, { x: 0, z: 0, yaw: 0, v: 0, st: 0, om: 0, acc: 0, goal: null, back: null, rail: null, wait: 0, stuck: 0, top: 13, near: () => [], lim: null }); }
  put(x, z, yaw) { this.x = x; this.z = z; this.yaw = wrap(yaw); this.v = this.st = this.om = this.acc = 0; this.goal = this.rail = this.back = null; }
  keep(x, z) { if (!this.lim) return [x, z]; const [a, b, c, d] = this.lim; return [clamp(x, a, b), clamp(z, c, d)]; }
  // 按住：一直往手指那邊去
  hold(x, z) { this.rail = null; if (!this.goal?.hold) this.back = null; this.goal = { x, z, hold: true, t: this.goal?.hold ? this.goal.t : 0 }; }
  // 點一下：開過去停好
  to(x, z) { this.rail = null; [x, z] = this.keep(x, z); for (let n = 0; n < 4; n++) for (const o of this.near(x, z, 3)) if (!o.soft) { const d = hypot(x - o.x, z - o.z), r = o.r + 1.05; if (d < r) { const u = d > .01 ? (x - o.x) / d : 1, w = d > .01 ? (z - o.z) / d : 0; x = o.x + u * r; z = o.z + w * r; } } this.goal = { x, z, t: 0, best: 1e9, still: 0 }; this.back = null; }
  stop() { this.goal = null; this.rail = null; this.back = null; }
  get busy() { return !!(this.goal || this.rail) || abs(this.v) > .01; }

  step(dt) {
    if (this.rail) return this.ride(dt); const x0 = this.x, z0 = this.z, y0 = this.yaw, v0 = this.v, G = this.goal; let want = 0, st = 0, brake = 15, gas = 9;
    if (G) {
      G.t += dt; const [gx, gz] = this.keep(G.x, G.z), s = sin(this.yaw), c = cos(this.yaw), dx = gx - this.x, dz = gz - this.z, d = hypot(dx, dz), f = dx * s + dz * c, l = dx * c - dz * s, fr = f + RA, al = atan2(l, fr), L2 = max(.6, l * l + fr * fr);
      // 要不要倒車：東西在車尾後面不遠、或在轉不進去的圈圈裡、或前面卡住了
      const slow = abs(this.v) < 2.2, inside = hypot(abs(l) - RMIN, fr) < RMIN * .93;
      if (!this.back && slow) { if (abs(al) > 2.25 && d < 4.4 && d > .5) this.back = { k: 'to' }; else if (!G.hold && inside && d > .7) this.back = { k: 'line', t: 0 }; }
      if (this.back?.k === 'to' && (abs(al) < 1.5 || d > 6.2)) this.back = null;
      if (this.back?.k === 'line') { this.back.t += dt; if (hypot(abs(l) - RMIN, fr) > RMIN * 1.12 && abs(al) < 1.2 || this.back.t > 1.7) this.back = null; }
      if (this.back?.k === 'out') { this.back.t -= dt; if (this.back.t < 0) { this.back = null; this.wait = 0; } }
      const B = this.back; let dir = 1;
      if (B) { dir = -1; if (B.k === 'to') { st = clamp(atan(WB * 2 * l / L2), -LOCK, LOCK); want = -min(4.2, sqrt(2 * 5 * max(0, d - .2))); if (G.hold) want = -min(4.2, max(0, (d - 1.7) * 2.2)); } else { st = -sign(B.k === 'out' ? B.s : l || 1) * LOCK; want = -2.8; } }
      else { st = clamp(al * 1.35, -LOCK, LOCK); const pp = atan(WB * 2 * l / L2); if (abs(pp) > abs(st) && fr > 0) st = clamp(pp, -LOCK, LOCK); want = G.hold ? clamp((d - 1.5) * 2.1, 0, this.top) : min(this.top * .82, sqrt(2 * 7.5 * max(0, d - .12))); if (G.hold) want *= min(1, .35 + G.t * 1.6); }
      // 往前看幾條弧線，挑一條不會撞、又最接近想去的方向
      const N = this.near(this.x, this.z, 8).filter(o => o.box); if (N.length) { const sp = abs(this.v), look = clamp(1.3 + sp * .5, 1.8, 5.6), lim = !G.hold && !B ? min(look, d + .4) : look; let best = 1e9, bs = st, bh = 1; for (let i = -7; i <= 7; i++) { const q = i ? clamp(st + i * .15, -LOCK, LOCK) : st, h = this.clear(q, dir, lim, N), k = abs(q - st) * (G.hold ? 1.5 : 1.05) + (1 - h) * (B ? 1 : 3.4) + abs(q - this.st) * .12; if (k < best) { best = k; bs = q; bh = h; } } st = bs; const room = bh * lim; if (bh < 1) want = sign(want) * min(abs(want), max(G.hold ? 1.6 : .9, sqrt(2 * 9 * max(0, room - .35)))); this.room = room; } else this.room = 9;
      const turn = sqrt(15 / max(.001, abs(tan(st)) / WB)); want = clamp(want, -turn, turn);
      if (abs(want) > .8 && (abs(this.v) < .55 || this.jam)) { this.wait += dt; if (this.wait > .38) { this.wait = 0; if (B) this.back = null; else this.back = { k: 'out', t: .75, s: st || l || 1 }; G.bump = (G.bump || 0) + 1; } } else this.wait = max(0, this.wait - dt * 2);
      if (!G.hold) { if (d < G.best - .05) { G.best = d; G.still = 0; } else G.still += dt; const near = d < .3 || (abs(f) < .3 && d < 1.15) || (d < 1 && f * dir < 0); if (near || G.still > 3.2 || G.bump > 4) { this.goal = null; this.back = null; want = 0; } }
    }
    if (want * this.v < -.05) want = 0; // 換檔前先停
    const tv = want, dv = tv - this.v, a = abs(tv) > abs(this.v) && tv * this.v >= 0 ? gas : brake; this.v += clamp(dv, -a * dt, a * dt); if (!G && abs(this.v) < .02) this.v = 0;
    const ds = st - this.st, r = (5.2 - min(2.2, abs(this.v) * .16)) * dt; this.st += clamp(ds * min(1, 14 * dt), -r, r); if (!G) this.st *= Math.exp(-(abs(this.v) > .3 ? 3 : .6) * dt);
    this.om = this.v / WB * tan(this.st); const mid = this.yaw + this.om * dt * .5; // 後輪跟著車頭走
    let rx = this.x - sin(this.yaw) * RA, rz = this.z - cos(this.yaw) * RA; rx += sin(mid) * this.v * dt; rz += cos(mid) * this.v * dt; this.yaw = wrap(this.yaw + this.om * dt); this.x = rx + sin(this.yaw) * RA; this.z = rz + cos(this.yaw) * RA;
    this.touch(dt); this.jam = hypot(this.x - x0, this.z - z0) < .4 * dt && abs(wrap(this.yaw - y0)) < .25 * dt; const [kx, kz] = this.keep(this.x, this.z); if (kx !== this.x || kz !== this.z) { this.x = kx; this.z = kz; this.v *= Math.exp(-6 * dt); }
    this.acc = (this.v - v0) / max(dt, 1e-3);
  }
  clear(st, dir, len, N) { // 照這個方向盤開，走多遠才會碰到（0 到 1）
    const n = 7, h = len / n * dir, k = tan(st) / WB; let y = this.yaw, x = this.x - sin(y) * RA, z = this.z - cos(y) * RA; for (let i = 1; i <= n; i++) { const m = y + k * h * .5; x += sin(m) * h; z += cos(m) * h; y += k * h; const s = sin(y), c = cos(y); for (const q of dir > 0 ? [2.04, 1.3] : [-.1, .6]) { const px = x + s * q, pz = z + c * q; for (const o of N) { const R = o.r + WIDE + .1, dx = px - o.x, dz = pz - o.z; if (dx * dx + dz * dz < R * R) { const nx = this.x + sin(this.yaw) * (dir > 0 ? 1.06 : -1.04) - o.x, nz = this.z + cos(this.yaw) * (dir > 0 ? 1.06 : -1.04) - o.z; if (i < 3 && dx * dx + dz * dz > nx * nx + nz * nz) continue; return (i - 1) / n; } } } } return 1;
  }
  touch(dt) { // 只有房子是實的：碰到就貼著它滑過去，不會卡住。其他東西會自己讓開（world.js 的 nudge）
    for (const o of this.near(this.x, this.z, 3.4)) if (o.box) for (const q of CIR) { const s = sin(this.yaw), c = cos(this.yaw), px = this.x + s * q, pz = this.z + c * q, dx = px - o.x, dz = pz - o.z, R = o.r + WIDE, d = hypot(dx, dz); if (d >= R) continue; const nx = d > .001 ? dx / d : c, nz = d > .001 ? dz / d : -s, p = R - d, g = sign(this.v || 1), on = max(0, -(nx * s + nz * c) * g); this.x += nx * p; this.z += nz * p; let tx = -nz, tz = nx; if ((tx * s + tz * c) * g < 0) { tx = -tx; tz = -tz; } if (on > .02) this.yaw = wrap(this.yaw + wrap(atan2(tx * g, tz * g) - this.yaw) * min(1, (2.5 + abs(this.v)) * on * dt)); this.v *= Math.exp(-on * 2.2 * dt); }
  }

  // ── 自己開一段路 ──
  follow(path, T, done, soft) { this.goal = this.back = null; this.rail = { path, T, soft, t: 0, s: 0, done, v0: min(abs(this.v), 9) }; }
  ride(dt) {
    const R = this.rail, P = R.path, L = P.len, v0 = this.v; R.t += dt * (R.rate ?? 1); const u = clamp(R.t / R.T, 0, 1), s = L * glide(u, R.soft), ds = s - R.s; R.s = s; const q = P.at(s), dir = q.dir; this.x = q.x; this.z = q.z; const dy = wrap(q.yaw - this.yaw); this.yaw = wrap(this.yaw + dy * min(1, 26 * dt)); this.v = ds / max(dt, 1e-3) * dir; const st = clamp(atan(WB * q.k) * 1.15, -LOCK, LOCK); this.st += (st - this.st) * min(1, 14 * dt); this.om = wrap(dy) / max(dt, 1e-3); this.acc = clamp((this.v - v0) / max(dt, 1e-3), -40, 40);
    if (u >= 1) { this.rail = null; this.v = 0; R.done?.(); }
  }
}
// 起步快、快到了再慢下來
const area = t => t * t * t - t ** 4 / 2, glide = (u, b = .46) => { const a = .18, V = 1 / (1 - a / 2 - b / 2); return u < a ? V * a * area(u / a) : u < 1 - b ? V * (a / 2 + u - a) : 1 - V * b * area((1 - u) / b); };

// ── 找路：先用格子繞開東西，再把線拉順，頭尾用車子轉得過去的弧線接上 ──
export class Path {
  constructor(seg) { this.P = []; let s = 0; for (const { pts, dir } of seg) pts.forEach((p, i) => { const q = this.P[this.P.length - 1]; if (q && i && hypot(p[0] - q.x, p[1] - q.z) < 1e-4) return; if (q) s += hypot(p[0] - q.x, p[1] - q.z); this.P.push({ x: p[0], z: p[1], s, dir }); }); this.len = s; }
  pt(s) { const P = this.P, n = P.length; if (s <= 0 || n < 2) { const a = P[0], b = P[1] || a, l = hypot(b.x - a.x, b.z - a.z) || 1; return [a.x + (b.x - a.x) / l * s, a.z + (b.z - a.z) / l * s, a.dir]; } if (s >= this.len) { const a = P[n - 2], b = P[n - 1], l = hypot(b.x - a.x, b.z - a.z) || 1, e = s - this.len; return [b.x + (b.x - a.x) / l * e, b.z + (b.z - a.z) / l * e, b.dir]; } let i = 0, j = n - 1; while (j - i > 1) { const m = i + j >> 1; P[m].s <= s ? i = m : j = m; } const a = P[i], b = P[j], t = (s - a.s) / (b.s - a.s || 1); return [lerp(a.x, b.x, t), lerp(a.z, b.z, t), b.dir]; }
  at(s) { const [x, z, dir] = this.pt(s), h = q => { let a = this.pt(q - .8), b = this.pt(q + .8); if (a[2] !== dir) a = [x, z]; if (b[2] !== dir) b = [x, z]; return atan2((b[0] - a[0]) * dir, (b[1] - a[1]) * dir); }, yaw = h(s); return { x, z, dir, yaw, k: clamp(wrap(h(s + .7) - h(s - .3)) * dir, -1, 1) }; }
}
export function dubins(a, b, R = 2.5) { // a、b 是 [x, z, yaw]。回傳最短的那條，一點一點
  const dx = b[0] - a[0], dz = b[1] - a[1], D = hypot(dx, dz) / R, th = atan2(dx, dz), m = q => { q %= TAU; return q < 0 ? q + TAU : q; }, A = m(a[2] - th), B = m(b[2] - th), sa = sin(A), sb = sin(B), ca = cos(A), cb = cos(B), cab = cos(A - B), T = [];
  // 這裡的正轉是往 +x（yaw 變大）
  { const p = 2 + D * D - 2 * cab + 2 * D * (sa - sb); if (p >= 0) { const t = atan2(cb - ca, D + sa - sb); T.push(['LSL', m(-A + t), sqrt(p), m(B - t)]); } }
  { const p = 2 + D * D - 2 * cab + 2 * D * (sb - sa); if (p >= 0) { const t = atan2(ca - cb, D - sa + sb); T.push(['RSR', m(A - t), sqrt(p), m(-B + t)]); } }
  { const p = -2 + D * D + 2 * cab + 2 * D * (sa + sb); if (p >= 0) { const q = sqrt(p), t = atan2(-ca - cb, D + sa + sb) - atan2(-2, q); T.push(['LSR', m(-A + t), q, m(-m(B) + t)]); } }
  { const p = D * D - 2 + 2 * cab - 2 * D * (sa + sb); if (p >= 0) { const q = sqrt(p), t = atan2(ca + cb, D - sa - sb) - atan2(2, q); T.push(['RSL', m(A - t), q, m(B - t)]); } }
  return T.map(([w, ...l]) => { const pts = [[a[0], a[1]]]; let x = a[0], z = a[1], y = a[2]; l.forEach((u, i) => { const c = w[i], n = max(1, Math.ceil(u * R / .3)), h = u * R / n; for (let j = 0; j < n; j++) { const k = c === 'S' ? 0 : c === 'L' ? 1 / R : -1 / R, mm = y + k * h / 2; x += sin(mm) * h; z += cos(mm) * h; y += k * h; pts.push([x, z]); } }); return { pts, len: (l[0] + l[1] + l[2]) * R, off: hypot(x - b[0], z - b[1]) }; }).filter(q => q.off < .05).sort((p, q) => p.len - q.len);
}
export function plan(from, to, obs, lim) { // from、to：[x, z, yaw]
  const O = obs.filter(o => !o.soft), bad = pts => { let n = 0; for (const [x, z] of pts) { if (x < lim[0] - 2 || x > lim[1] + 2 || z < lim[2] - 2 || z > lim[3] + 2) n++; for (const o of O) { const r = o.r + .74, dx = x - o.x, dz = z - o.z; if (dx * dx + dz * dz < r * r) { n++; break; } } } return n; }, best = { c: 1e9 }, put = (seg, len) => { const c = len + seg.reduce((s, q) => s + bad(q.pts) * 5 + (q.dir < 0 ? 3 : 0), 0); if (c < best.c) { best.c = c; best.seg = seg; } };
  const go = (a, b) => dubins(a, b), starts = [[from, null, 0]]; for (const b of [1.6, 3, 4.6]) { const e = [from[0] - sin(from[2]) * b, from[1] - cos(from[2]) * b, from[2]]; starts.push([e, { pts: [[from[0], from[1]], [(from[0] + e[0]) / 2, (from[1] + e[1]) / 2], [e[0], e[1]]], dir: -1 }, b]); }
  for (const [s, r, l] of starts) for (const q of go(s, to).slice(0, 3)) put([...(r ? [r] : []), { pts: q.pts, dir: 1 }], q.len + l);
  const far = hypot(to[0] - from[0], to[1] - from[1]); if (far > 7) { const mid = smooth(grid(from, to, O, lim), O); if (mid && mid.length > 6) { const M = new Path([{ pts: mid, dir: 1 }]), h = s => { const a = M.pt(max(0, s - .5)), b = M.pt(min(M.len, s + .5)); return [...M.pt(s).slice(0, 2), atan2(b[0] - a[0], b[1] - a[1])]; }; let A = { c: 1e9 }, Z = { c: 1e9 }; for (const s of [3, 4.5, 6, 8, 10.5, 14]) { if (s > M.len * .6) break; const p = h(s); for (const [st, r, l] of starts) for (const q of go(st, p).slice(0, 3)) { const c = q.len + l * 2.2 - s + bad(q.pts) * 5 + (r ? bad(r.pts) * 5 + 2 : 0); if (c < A.c) A = { c, s, seg: [...(r ? [r] : []), { pts: q.pts, dir: 1 }] }; } } for (const s of [2.5, 4, 6, 8.5, 12]) { if (s > M.len * .4) break; const p = h(M.len - s); for (const q of go(p, to).slice(0, 3)) { const c = q.len - s + bad(q.pts) * 5; if (c < Z.c) Z = { c, s: M.len - s, pts: q.pts }; } }
    if (A.seg && Z.pts) { const m = []; for (let s = A.s; s <= Z.s; s += .4) m.push(M.pt(s).slice(0, 2)); const last = A.seg[A.seg.length - 1], seg = [...A.seg.slice(0, -1), { pts: [...last.pts, ...m, ...Z.pts], dir: 1 }]; put(seg, new Path(seg).len); } } }
  return new Path(best.seg || [{ pts: [[from[0], from[1]], [to[0], to[1]]], dir: 1 }]);
}
function grid(a, b, O, lim) { // A*
  const S = .7, x0 = lim[0] - 1.5, z0 = lim[2] - 1.5, W = Math.ceil((lim[1] - lim[0] + 3) / S), H = Math.ceil((lim[3] - lim[2] + 3) / S), cost = new Float32Array(W * H).fill(1), id = (x, z) => clamp(Math.round((x - x0) / S), 0, W - 1) + W * clamp(Math.round((z - z0) / S), 0, H - 1);
  for (const o of O) { const R = o.r + 1.9, i0 = max(0, Math.floor((o.x - R - x0) / S)), i1 = min(W - 1, Math.ceil((o.x + R - x0) / S)), j0 = max(0, Math.floor((o.z - R - z0) / S)), j1 = min(H - 1, Math.ceil((o.z + R - z0) / S)); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = hypot(x0 + i * S - o.x, z0 + j * S - o.z) - o.r; if (d < .9) cost[i + W * j] += 40; else if (d < 1.9) cost[i + W * j] += (1.9 - d) * 2.2; } }
  const A = id(a[0], a[1]), B = id(b[0], b[1]), g = new Float32Array(W * H).fill(1e9), from = new Int32Array(W * H).fill(-1), hp = [], bx = B % W, bz = B / W | 0, h = i => hypot(i % W - bx, (i / W | 0) - bz), push = (i, f) => { let c = hp.length; hp.push([f, i]); while (c) { const p = c - 1 >> 1; if (hp[p][0] <= hp[c][0]) break; [hp[p], hp[c]] = [hp[c], hp[p]]; c = p; } }, pop = () => { const t = hp[0], e = hp.pop(); if (hp.length) { hp[0] = e; let c = 0; for (; ;) { let l = 2 * c + 1; if (l >= hp.length) break; if (l + 1 < hp.length && hp[l + 1][0] < hp[l][0]) l++; if (hp[c][0] <= hp[l][0]) break; [hp[l], hp[c]] = [hp[c], hp[l]]; c = l; } } return t; };
  g[A] = 0; push(A, h(A)); while (hp.length) { const [f, i] = pop(); if (i === B) break; if (f > g[i] + h(i) + 1e-3) continue; const x = i % W, z = i / W | 0; for (let q = 0; q < 8; q++) { const dx = [1, -1, 0, 0, 1, 1, -1, -1][q], dz = [0, 0, 1, -1, 1, -1, 1, -1][q], X = x + dx, Z = z + dz; if (X < 0 || Z < 0 || X >= W || Z >= H) continue; const j = X + W * Z, c = g[i] + (q > 3 ? 1.4142 : 1) * cost[j]; if (c < g[j] - 1e-4) { g[j] = c; from[j] = i; push(j, c + h(j)); } } }
  const P = []; for (let i = B; i >= 0; i = from[i]) P.push([x0 + i % W * S, z0 + (i / W | 0) * S]); P.reverse(); if (P.length > 1) { P[0] = [a[0], a[1]]; P[P.length - 1] = [b[0], b[1]]; } return P;
}
function smooth(P, O) { // 像橡皮筋一樣拉順，碰到東西就讓開
  if (P.length < 3) return P; const Q = new Path([{ pts: P, dir: 1 }]), n = max(4, Math.round(Q.len / .8)), R = Array.from({ length: n + 1 }, (_, i) => Q.pt(Q.len * i / n).slice(0, 2)), near = R.map(p => O.filter(o => hypot(p[0] - o.x, p[1] - o.z) < o.r + 5)); for (let k = 0; k < 90; k++) for (let i = 1; i < n; i++) { const p = R[i], a = R[i - 1], b = R[i + 1], a2 = R[max(0, i - 2)], b2 = R[min(n, i + 2)]; for (let c = 0; c < 2; c++) p[c] += ((a[c] + b[c]) / 2 - p[c]) * .42 + ((a[c] + b[c]) * 4 / 6 - (a2[c] + b2[c]) / 6 - p[c]) * .22; for (const o of near[i]) { const dx = p[0] - o.x, dz = p[1] - o.z, d = hypot(dx, dz), r = o.r + 1.05; if (d < r) { const m = (r - d) / (d || 1) * .6; p[0] += dx * m; p[1] += dz * m; } } } return R;
}
