// 查理載客：路上遇到的動物，停在旁邊點一下就上車；再點一下就下車。開進書世界，查理沿著路把牠們載到自己那篇（主編 2026-12-25「體型允許的都能上查理」「載滿也可以」，12-26「就這樣」）。
// 座位照體型分：大隻的坐副駕和後座，小朋友擠中間，脖子長的從天窗出去。丸丸和小動物原本的位子（maru.js 的 SEATS）不動。
import * as T from '../vendor/three.js';
import { clamp, damp } from './land-kit.js';
import { Ride } from './charlie-ride.js';
import { stage } from './stage.js';

const K = .8, V = new T.Vector3(), E = new T.Euler(), Q0 = new T.Quaternion();
// 位子：車子自己的座標（車頭 +z，+x 是駕駛那邊）。win 是要搖下來的窗
const SEAT = { F: { p: [-.25, 0, .16], win: 0, m: 1 }, RR: { p: [-.28, 0, -.55], win: 1, m: 1 }, RL: { p: [.28, 0, -.55], win: 4, m: -1 }, MF: { p: [-.01, 0, .34] }, MR: { p: [0, 0, -.6] }, T: { p: [0, 0, 0], roof: 1 } };
// 誰坐哪裡、怎麼縮：y 坐多高、s 縮多少、at 前後挪多少、ry 朝哪、f 擺好姿勢（m 是哪一邊，1 是右邊）
const FIT = {
  panda: { on: ['F', 'RR', 'RL'], y: .255, x: .02, s: .98, ry: -.25, f: (b, m) => b.head.rotation.set(-.05, -.35 * m, .06) },
  kuma: { on: ['RR', 'RL'], y: .15, s: .92, z: .02, f: (b, m) => { b.spine.rotation.x = .18; b.chest.rotation.x = .42; b.neck.rotation.x = .25; b.head.rotation.set(-.6, -.35 * m, .1 * m); } },
  hyena: { on: ['RL', 'RR'], y: .16, s: .84, x: .06, z: -.05, ry: -.35, f: (b, m) => { b.neck.rotation.set(.95, -.5 * m, 0); b.neck2.rotation.set(.2, -.35 * m, 0); b.head.rotation.set(-.6, -.35 * m, -.05 * m); } },
  leopard: { on: ['F', 'RR', 'RL'], y: .26, s: .84, fz: -.13, ry: -.2, f: (b, m) => b.head.rotation.set(0, -.4 * m, 0) },
  penguin: { on: ['F', 'RR', 'RL'], y: .21, s: .82, ry: -.2, f: (b, m) => b.head.rotation.set(.05, -.4 * m, 0) },
  clawless: { on: ['RR', 'RL', 'F'], y: .27, s: .95, ry: -.2, f: (b, m) => b.head.rotation.set(0, -.4 * m, 0) },
  meerkat: { on: ['MF', 'MR', 'F', 'RR', 'RL'], y: .3, s: 1, ry: 0, f: (b, m) => b.head.rotation.set(0, .4, 0) },
  duck: { on: ['MR', 'MF', 'F', 'RR', 'RL'], y: .5, fz: -.12, s: 1, ry: 0, f: (b, m) => b.head.rotation.set(0, -.3, 0) },
  giraffe: { on: ['T'], y: .05, s: 1, z: -.32, f: b => b.head.rotation.set(.1, -.3, 0) },
  flamingo: { on: ['T'], y: .25, s: 1, z: -.1, pose: 'stand', f: b => b.head.rotation.set(.1, -.4, 0) },
};
export const fits = k => !!FIT[k];
export function sat(J, seat) { // 擺成坐在那個位子的樣子。回傳 [位置, 朝向, 大小]
  const f = FIT[J.k], S = SEAT[seat], m = S.m || 1; J.look = 0; J.hold = 0; J.gy = 0; J.talk = 0; for (let i = 0; i < 150; i++) J.pose(1 / 45, f.pose || 'sit', 0, 0); f.f(J.b, m); return [[S.p[0] - (f.x || 0) * m, f.y, S.p[2] + (f.z || 0) + (S.p[2] > 0 ? f.fz || 0 : 0)], (f.ry || 0) * m, J.s * K * f.s];
}

export class Cab {
  constructor(w) { this.w = w; this.ride = new Ride(w.car); this.L = []; } // L：[{ J, g, seat, key, a（路上的那隻）, … }]
  get tall() { return this.L.some(q => q.seat === 'T'); }
  free(k) { const f = FIT[k]; if (!f) return null; const has = s => this.L.some(q => q.seat === s); for (const s of f.on) { if (has(s)) continue; if (s === 'T' && (this.w.taken('hatch') || this.w.taken('roof'))) continue; return s; } return null; }
  seatFor(k) { const s = this.free(k); if (s) return { side: SEAT[s].m || 1 }; const w = this.w; return FIT[k]?.on.includes('T') && !this.tall && !w.taken('hood') && w.pets.filter(q => q.mode === 'ride').length === 1 ? { side: 1 } : null; } // 還坐得下嗎
  side(q) { return -(SEAT[q.seat].m || 1); } // 從哪一邊下車：1 是 +x
  // 天窗被丸丸或小動物坐著的時候，請牠先到引擎蓋上
  room(k) { if (!FIT[k]?.on.includes('T') || this.tall) return; const w = this.w, up = w.pets.filter(q => q.mode === 'ride' && q.seat !== 'hood' && !q.hop); if (up.length === 1 && !w.taken('hood')) up[0].sitOn('hood', .5); }
  // 上車：走到車門邊，縮一下，從窗戶擠進去
  board(q) { // q：{ J, g, key, a, end }
    const k = q.J.k; if (this.L.some(o => o.g === q.g)) return true; this.room(k); const s = this.free(k); if (!s) return false; const w = this.w; q.seat = s; q.k = k; q.t = 0; q.st = 'hop'; w.car.body.updateMatrixWorld(); w.car.body.attach(q.g); q.p0 = q.g.position.clone(); q.q0 = q.g.quaternion.clone(); q.s0 = q.g.scale.x; const [p, ry, sc] = sat(q.J, s); q.p1 = new T.Vector3(...p); q.q1 = new T.Quaternion().setFromEuler(E.set(0, ry, 0)); q.s1 = sc; q.hd = q.J.b.head.quaternion.clone(); q.nk = q.J.b.neck?.quaternion.clone(); this.L.push(q); this.shade(q, false); this.glass(); stage.draw(); return true;
  }
  // 下車：從窗戶跳回地上。to 是車子外面的地方（世界座標）
  leave(q, scene, to, size, end) { const i = this.L.indexOf(q); if (i < 0 || q.st === 'out') return; q.st = 'out'; q.t = 0; scene.attach(q.g); q.p0 = q.g.position.clone(); q.q0 = q.g.quaternion.clone(); q.s0 = q.g.scale.x; q.p1 = new T.Vector3(...to); q.q1 = new T.Quaternion().setFromEuler(E.set(0, Math.atan2(to[0] - q.p0.x, to[2] - q.p0.z), 0)); q.s1 = size; q.end = end; stage.draw(); }
  drop(q) { const i = this.L.indexOf(q); if (i >= 0) this.L.splice(i, 1); this.glass(); }
  glass() { const on = this.L.length > 0 && !this.shut; this.ride.open(on, { win: this.L.filter(q => q.st !== 'out').map(q => SEAT[q.seat].win).filter(n => n != null) }); this.w.hole.material.visible = !on; }
  hide(on) { if (on === !!this.shut) return; this.shut = on; this.L.forEach(q => { if (q.st !== 'out') q.g.visible = !on; }); this.glass(); } // 看車子裡面的零件時，先不載客
  shade(q, on) { [q.J.B.hi, q.J.B.lo].forEach(m => { m.castShadow = on || q.seat === 'T'; }); }
  tick(dt) { // 回傳要不要接著畫
    const w = this.w; this.hide(w.xr > .01 || !!w.focus?.car); if (!this.L.length) return false; let more = false; const c = w.d, near = w.low > .5 && this.L.length < 4 && !w.isle; this.t = (this.t || 0) + dt;
    const lx = clamp(-c.acc * .008, -.16, .16), lz = clamp(c.om * c.v * .011, -.2, .2); this.lx = damp(this.lx || 0, lx, 7, dt); this.lz = damp(this.lz || 0, lz, 7, dt); if (Math.abs(this.lx) + Math.abs(this.lz) > .004) more = true;
    for (const q of [...this.L]) {
      const g = q.g; if (q.st === 'hop' || q.st === 'out') { const D = .62, u = q.t = Math.min(1, q.t + dt / D), e = u * u * (3 - 2 * u), out = q.st === 'out', sq = Math.sin(u * Math.PI); g.position.lerpVectors(q.p0, q.p1, e); g.position.y += sq * (out ? .5 : .62); g.quaternion.slerpQuaternions(q.q0, q.q1, e); const s = q.s0 + (q.s1 - q.s0) * e, n = s * (1 - .42 * sq * sq); g.scale.set(n, s * (1 - .2 * sq * sq), n); more = true; if (u >= 1) { g.scale.setScalar(q.s1); w.sway.vp += out ? -.25 : .55; w.sway.vr += (q.p1.x < 0 ? 1 : -1) * (out ? 0 : .25); if (out) { this.L.splice(this.L.indexOf(q), 1); this.shade(q, true); q.st = ''; this.glass(); q.end?.(); } else q.st = 'in'; } }
      else { const t = this.t + q.seat.charCodeAt(0) * 1.7 + q.seat.length; g.rotation.set(this.lx, 0, this.lz); g.quaternion.multiply(q.q1); g.position.copy(q.p1); q.J.b.head.quaternion.copy(q.hd).multiply(Q0.setFromEuler(E.set(Math.sin(t * .9) * .05 - this.lx * .5, Math.sin(t * .37) * Math.sin(t * .21) * .38, -this.lz * .7))); }
      q.J.far(!near, near);
    } this.roof = damp(this.roof || 0, this.tall ? 1 : 0, 9, dt); if (Math.abs(this.roof - (this.tall ? 1 : 0)) > .004) more = true; return more;
  }
}

// ── 書世界：查理下了橋，車上有客人就先不停，沿著那條路把每一隻載到自己那篇門口；貓坐在車上跟著，想下車就點地上 ──
// 牠們各自住哪（land-places.js 的場景；road 是夜跑的那隻，沿路放下牠就自己跑起來）。沒有自己場景的，在橋頭下車
export const LIVE = { her: 'meadow', me: 'meadow', kid: 'school', smith: 'shop', nun: 'hill', keeper: 'ufo', runner: 'road' };
export class Tour {
  constructor(trip, m) { Object.assign(this, { trip, w: trip.w, L: trip.land, m, on: true }); this.car = { g: this.w.car.group }; const d = this.w.d; this.home = [d.x, d.z, d.yaw]; }
  ground(x, z) { const [a, b] = this.trip.off, L = this.L; return Math.max(this.m.ground(x + a, z + b), this.m.SEA + L.up + .1); }
  start() { // 先放沒有場景的，再上路
    const C = this.w.cab, L = this.L, { road, at } = this.m, [ox, oz] = this.trip.off, len = this.len = road.getLength(), P = this.P = road.getSpacedPoints(Math.round(len / .5)), N = P.length - 1; this.pt = i => { const p = P[((i % N) + N) % N]; return [p.x - ox, p.z - oz]; }; this.N = N;
    let i0 = 0, b0 = 1e9; for (let i = 0; i < N; i++) { const [x, z] = this.pt(i), e = Math.hypot(x - this.home[0], z - this.home[1] + 11); if (e < b0) { b0 = e; i0 = i; } } this.i0 = i0; const stops = new Map(); let off = 0;
    for (const q of [...C.L]) { const k = LIVE[q.key], c = k === 'road' ? null : at[k]; if (!k || !c && k !== 'road') { this.put(q, null, off++); continue; } let i = 40; if (c) { let b = 1e9; for (let j = 6; j < N - 8; j++) { const p = P[(i0 + j) % N], e = Math.hypot(p.x - c[0], p.z - c[1]); if (e < b) { b = e; i = j; } } } const s = stops.get(i) || { i, to: c, L: [] }; s.L.push(q); stops.set(i, s); }
    this.S = [...stops.values()].sort((a, b) => a.i - b.i); if (!this.S.length) return false; for (const [k, g] of [['bus', 60], ['truck', 92]]) if (L.P[k]) L.P[k].u = ((i0 / N - g / len) % 1 + 1) % 1; L.P.charlie = { u: i0 / N }; this.i = 0; setTimeout(() => this.on && this.next(), off ? 1500 : 500); return true;
  }
  drive(i, done) { // 從現在的地方開到路上第 i 點
    const d = this.w.d, a = this.i, pts = []; let j = a; if (!a) { const e = 5, p = this.pt(this.i0 + e), n = this.pt(this.i0 + e + 1), A = this.m.plan([d.x, d.z, d.yaw], [...p, Math.atan2(n[0] - p[0], n[1] - p[1])], [], [d.x - 16, d.x + 16, d.z - 22, d.z + 4]); A.P.forEach(q => pts.push([q.x, q.z])); j = e + 1; } else pts.push([d.x, d.z]); for (; j <= i; j++) pts.push(this.pt(this.i0 + j)); this.i = i; const P = new this.m.Lane([{ pts, dir: 1 }]); d.follow(P, P.len / 8.5 + 1.8, done);
  }
  next() { const s = this.S.shift(); if (!s) return this.back(); this.drive(Math.max(s.i, this.i + 1), () => { if (!this.on) return; s.L.forEach((q, n) => setTimeout(() => this.on && this.put(q, s.to, n), 250 + n * 650)); this.L.on.word?.(s.L[0].key); setTimeout(() => this.on && this.next(), 1500 + s.L.length * 650); }); }
  put(q, to, n = 0) { // 下車：從窗戶跳出來，換成住在書世界的那一隻，自己走進去
    const C = this.w.cab, L = this.L, d = this.w.d, [ox, oz] = this.trip.off, s = Math.sin(d.yaw), c = Math.cos(d.yaw), side = to ? ((to[0] - ox - d.x) * c - (to[1] - oz - d.z) * s < 0 ? -1 : 1) : 1, f = [-.2, -1.1, .8, -1.9, 1.7][n % 5], l = 1.9 * side, x = d.x + c * l + s * f + ox, z = d.z - s * l + c * f + oz, y = L.floor(x, z), who = q.key, kind = q.J.k; if (q.st !== 'in') return;
    C.leave(q, L.scene, [x, y, z], q.J.s, () => { const yaw = q.g.rotation.y; this.w.book.gone(q.a); q.a.cab = null; const k0 = L.cast.length; L.deal?.who.push(who); this.m.CAST[who](L, 1, who === 'kid' ? kind === 'duck' : undefined); L.cast.slice(k0).forEach(a => { a.put?.(x, z); a.pop = 1; a.yaw = yaw; a.far?.(false, false); if (to) { a.home = LIVE[who]; a.wait = 1; a.go?.(to[0] + (Math.random() - .5) * 3, to[1] + (Math.random() - .5) * 3); } else a.wait = 2; }); L.big = null; });
  }
  back() { // 都送到了：貓還在車上就繞回橋頭，不在就直接停好
    const h = this.L.hero, d = this.w.d; if (h.ride?.a.g !== this.car.g && Math.hypot(h.p.x - d.x - this.trip.off[0], h.p.z - d.z - this.trip.off[1]) > 26) return this.end(); const N = this.N; let i = this.i, b = N, e0 = 1e9; for (let j = N - 40; j < N + 6; j++) { const [x, z] = this.pt(this.i0 + j), e = Math.abs(Math.hypot(x - this.home[0], z - this.home[1]) - 12); if (e < e0) { e0 = e; b = j; } } this.drive(Math.max(b, i + 2), () => { if (!this.on) return; const [x, z, y] = this.home, A = this.m.plan([d.x, d.z, d.yaw], [x, z, y], [], [x - 16, x + 16, z - 18, z + 3]), P = new this.m.Lane(this.trip.legs(A)); d.follow(P, P.len / 4.5 + 1.6, () => this.on && this.end()); });
  }
  end() { if (!this.on) return; this.on = false; this.L.P.charlie = null; const d = this.w.d; d.put(...this.home); this.trip.parked(); }
  cut() { if (!this.on) return; this.on = false; this.L.P.charlie = null; } // 中途要回家了
  tick() { const h = this.L.hero, on = h.ride?.a.g === this.car.g; if (!h.ride || !on) h.g.visible = true; else if (h.ride.t >= 1) h.g.visible = false; const P = this.L.P.charlie, d = this.w.d; if (P && this.w.d.rail) { let b = 1e9; const x = d.x, z = d.z; const g = Math.round(P.u * this.N); for (let j = -4; j < 14; j++) { const [a, c] = this.pt(g + j), e = Math.hypot(a - x, c - z); if (e < b) { b = e; P.n = g + j; } } P.u = P.n / this.N % 1; } }
  tap() { const L = this.L, h = L.hero; if (h.ride) L.off(); else L.ride(this.car, [0, .9, -.1]); return null; }
}
