// 路上的丸丸：全世界只有一隻。自己在查理附近走走坐坐；按住可以拎起來，放到車上、放到地上。
import * as T from '../vendor/three.js';
import { Kit, mats } from './kit.js';
import { walker, WALK } from './marumaru.js';
import { quad } from './land-rig.js';
import { wrap } from './drive.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, span = (a, b) => a + Math.random() * (b - a), V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler();
const turn = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
// 車上的三個位子：在車身座標裡的位置、臉朝哪邊
export const SEATS = { roof: { p: [0, 1.06, -.14], r: 0 }, hood: { p: [0, .672, 1.12], r: 0 }, hatch: { p: [0, .52, -.3], r: 0 } };

export class Pet { // 可以拎起來、可以坐車的。W：{scene, car, drive, near(x,z,r), seen(x,z), free(x,z,r), taken(位子)}
  init(W) { this.W = W; this.sw = { x: 0, z: 0, vx: 0, vz: 0 }; this.vel = new T.Vector3(); this.mode = 'roam'; this.yaw = 0; this.v = 0; this.wait = 1.5; this.to = null; this.t = 0; this.wag = 0; }
  seatAt(k) { return SEATS[k]; }
  get r() { return .42; }
  put(x, z, yaw) { this.off(); this.p.set(x, this.W.up(x, z), z); if (yaw != null) this.yaw = yaw; this.to = null; this.v = 0; this.mode = 'roam'; }
  off() { if (this.g.parent !== this.W.scene) this.W.scene.attach(this.g); this.seat = null; if (this.size) this.g.scale.setScalar(this.size); }
  // ── 手 ──
  lift() { this.off(); this.mode = 'held'; this.to = null; this.wag = 0; this.vel.set(0, 0, 0); this.from = this.yaw; this.goal = this.p.clone(); }
  carry(x, y, z) { this.goal?.set(x, y, z); }
  drop(seat, far) { // 放手：有位子就跳上去，沒有就放在地上，待在那裡
    if (this.mode !== 'held') return; if (seat) { this.sitOn(seat, .24); return; } this.mode = 'hop'; this.hop = { a: this.p.clone(), b: new T.Vector3(this.goal.x, 0, this.goal.z), t: 0, d: far || .2, h: far ? .45 : 0, end: () => { this.mode = 'stay'; this.idle = 0; this.sat = span(1.2, 2.5); } }; const [x, z] = this.clear(this.hop.b.x, this.hop.b.z); this.hop.b.set(x, this.W.up(x, z), z);
  }
  sitOn(k, d = .5) { const c = this.W.car.body; c.attach(this.g); this.seat = k; this.mode = 'ride'; const s = SEATS[k]; this.hop = { a: this.p.clone(), b: new T.Vector3(...s.p), q: this.g.quaternion.clone(), t: 0, d, h: d > .3 ? .6 : .08 }; this.wag = 1; }
  down(x, z) { if (this.mode !== 'ride') return false; this.g.getWorldPosition(V); this.off(); this.p.copy(V); this.yaw = Math.atan2(x - V.x, z - V.z); this.mode = 'hop'; this.hop = { a: V.clone(), b: new T.Vector3(x, this.W.up(x, z), z), t: 0, d: .5, h: .45, end: () => { this.mode = 'roam'; this.wait = 2; this.wag = 1; } }; return true; }
  clear(x, z) { for (let n = 0; n < 5; n++) { const c = this.W.drive, s = Math.sin(c.yaw), k = Math.cos(c.yaw), dx = x - c.x, dz = z - c.z, l = dx * k - dz * s, f = dx * s + dz * k; if (Math.abs(l) < 1.05 && Math.abs(f) < 2.1) { const m = (l < 0 ? -1.1 : 1.1) - l; x += k * m; z -= s * m; } for (const o of this.W.near(x, z, 2)) if (!o.soft) { const a = x - o.x, b = z - o.z, d = Math.hypot(a, b) || .01, r = o.r + .4; if (d < r) { x = o.x + a / d * r; z = o.z + b / d * r; } } } return [x, z]; }
  // 拎著、跳、坐車。回傳 undefined 表示在地上，自己走
  handled(dt) {
    const g = this.g, c = this.W.drive;
    if (this.mode === 'held') { // 拎著：身體垂下來，跟著手晃
      const k = 16, px = this.p.x, pz = this.p.z; this.p.x = damp(this.p.x, this.goal.x, k, dt); this.p.y = damp(this.p.y, this.goal.y, 11, dt); this.p.z = damp(this.p.z, this.goal.z, k, dt); const ax = clamp((this.p.x - px) / dt * .085, -.8, .8), az = clamp((this.p.z - pz) / dt * .085, -.8, .8), s = this.sw; { const h = Math.min(dt, .035); s.vx += (ax - s.x) * 130 * h - s.vx * 9 * h; s.vz += (az - s.z) * 130 * h - s.vz * 9 * h; s.x += s.vx * h; s.z += s.vz * h; } this.yaw = turn(this.yaw, .5, 5, dt); g.rotation.set(-s.z, this.yaw, s.x, 'XZY'); this.act(dt, 'held'); return true;
    }
    if (this.hop) { const h = this.hop, f = (h.t = Math.min(1, h.t + dt / h.d)), e = f * f * (3 - 2 * f); this.p.lerpVectors(h.a, h.b, e); this.p.y += Math.sin(f * Math.PI) * h.h; if (h.q) { const s = this.seatAt(this.seat); g.quaternion.slerpQuaternions(h.q, Q.setFromEuler(E.set(0, s.r, 0)), e); } else { g.rotation.set(0, this.yaw, 0); this.sw.x = this.sw.z = this.sw.vx = this.sw.vz = 0; } this.act(dt, 'hop', { up: h.h > .2, sit: h.q ? e : 0 }); if (f >= 1) { const q = h.end; this.hop = null; this.bump = 1; q?.(); } return true; }
    if (this.mode === 'ride') { // 坐在車上：轉彎往外倒一點，煞車往前點
      const s = this.sw, k = 90, z0 = clamp(c.om * c.v * .014, -.3, .3), x0 = clamp(-c.acc * .011, -.3, .3); { const h = Math.min(dt, .035); s.vx += (x0 - s.x) * k * h - s.vx * 8 * h; s.vz += (z0 - s.z) * k * h - s.vz * 8 * h; s.x += s.vx * h; s.z += s.vz * h; } const q = this.seatAt(this.seat); this.p.set(...q.p); g.rotation.set(s.x, q.r, s.z); this.act(dt, 'ride'); return Math.abs(s.vx) + Math.abs(s.vz) > .02 || this.chat || this.wag > .02 ? true : 2;
    }
  }
}
const COAT = mats.solid;
export class Maru extends Pet {
  constructor(W) {
    super(); this.init(W); const m = COAT.clone(), o = walker(Kit, mats, m); this.g = o.g; this.b = o.b; this.J = quad(o, { sit: 0, stand: WALK.stand }); this.size = .92; o.g.scale.setScalar(this.size); W.scene.add(o.g); this.p = o.g.position; this.J.tail = (st, go) => { const w = Math.min(1, this.wag + go * .22), s = Math.sin(this.t * (this.wag > .1 ? 13 : 5)); this.b.t0.rotation.set(-.2 * go, s * .42 * w, 0); this.b.t1.rotation.y = s * .32 * w; this.b.t2.rotation.y = s * .28 * w; }; this.key = 'maru';
  }
  act(dt, k, x) { const J = this.J, c = this.W.drive; if (k === 'held') J.move(dt, 0, { air: .1, look: Math.sin(this.t * 1.7) * .4, sit: .1, stand: 1 }); else if (k === 'hop') J.move(dt, 0, { air: x.up ? .7 : 0, sit: x.sit, stand: 1 }); else { if (this.chat) { this.look = clamp(wrap(-c.yaw), -1, 1); this.ct += dt; } else this.look = Math.sin(this.t * .43) * .7 + clamp(c.st, -.4, .4); J.move(dt, 0, { sit: 1, look: this.look }); if (Math.abs(c.v) > 1) this.wag = Math.max(this.wag, .3); this.tilt(dt); } }
  // ── 打開他的紀錄：停下來，看著你，坐好 ──
  talk(on) { this.chat = on; if (on) { this.to = null; this.wag = 1; this.ct = 0; if (this.mode === 'roam') this.wait = 3; } else { this.wag = Math.min(this.wag, .5); this.wait = Math.max(this.wait, 2.5); } }
  near() { const c = this.W.drive; return Math.hypot(this.p.x - c.x, this.p.z - c.z); }
  spot(r0, r1) { const c = this.W.drive; for (let i = 0; i < 24; i++) { const a = span(0, 6.283), r = span(r0, r1), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r * 1.15; if (this.W.free(x, z, .5)) return [x, z]; } return null; }

  step(dt) { // 回傳有沒有在動
    this.t += dt; const g = this.g, c = this.W.drive; this.wag = Math.max(0, this.wag - dt * (this.chat ? 0 : .35)); const h = this.handled(dt); if (h) return h;
    // ── 在地上 ──
    const dx = this.p.x - c.x, dz = this.p.z - c.z, d = Math.hypot(dx, dz), sp = Math.abs(c.v), S = Math.sin(c.yaw), C = Math.cos(c.yaw), f = dx * S + dz * C, l = dx * C - dz * S, seen = this.W.seen(this.p.x, this.p.z); let run = 1;
    // 車要過來了，往旁邊讓
    const ahead = f * Math.sign(c.v || 1), risk = sp > .4 && ahead > -.6 && ahead < 1.8 + sp * .75 && Math.abs(l) < 1.25; if (risk && !this.chat) { const q = l < 0 ? -1 : 1; this.to = [this.p.x + C * q * 1.7, this.p.z - S * q * 1.7]; this.dodge = .5; if (this.mode === 'stay') this.mode = 'roam'; } this.dodge = Math.max(0, (this.dodge || 0) - dt); if (this.dodge) run = 2.1;
    if (Math.abs(l) < 1.02 && Math.abs(f) < 2.05) { const q = l < 0 ? -1 : 1, m = (1.02 - Math.abs(l)) * q * Math.min(1, 12 * dt); this.p.x += C * m; this.p.z -= S * m; }
    if (this.mode === 'stay' && d > 15 && !seen) this.mode = 'roam';
    if (this.mode === 'roam' && !this.chat) {
      if (d > 7.5 && !this.dodge && !c.rail) { if (!seen && (d > 10.5 || (this.lost = (this.lost || 0) + dt) > 1.6) && sp < 4) this.join(); else { if (!this.to || (this.re = (this.re || 0) - dt) < 0) { this.re = .6; const a = Math.atan2(dx, dz) + span(-.5, .5), r = span(2.6, 3.6); this.to = [c.x + Math.sin(a) * r, c.z + Math.cos(a) * r]; } run = 1.75; } } else this.lost = 0;
      if (!this.to && !(this.W.lazy && sp < .1) && (this.wait -= dt) < 0) { this.to = this.spot(2.2, 5.2); this.wait = span(4, 11); }
    }
    let want = 0; if (this.to && !this.chat && this.mode !== 'stay') { const a = this.to[0] - this.p.x, b = this.to[1] - this.p.z, e = Math.hypot(a, b); if (e < .3) this.to = null; else { let h = Math.atan2(a, b); for (const q of [0, .5, -.5, 1, -1, 1.6, -1.6]) { const n = h + q * (this.side || 1), L = Math.min(.9, e); if (this.W.free(this.p.x + Math.sin(n) * L, this.p.z + Math.cos(n) * L, .3, c)) { h = n; break; } } this.yaw = turn(this.yaw, h, 5.5, dt); const off = Math.cos(wrap(h - this.yaw)); want = 1.02 * run * clamp(off * 1.2, .15, 1) * Math.min(1, e * 1.6 + .25); this.stuck = this.v < .15 ? (this.stuck || 0) + dt : 0; if (this.stuck > 1.6) { this.to = null; this.stuck = 0; this.side = -(this.side || 1); } } }
    this.v = damp(this.v, want, want > this.v ? 4 : 7, dt); this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; for (const o of this.W.near(this.p.x, this.p.z, 1)) if (!o.soft) { const a = this.p.x - o.x, b = this.p.z - o.z, e = Math.hypot(a, b) || .01, r = o.r + .2; if (e < r) { const m = (r - e) * Math.min(1, 10 * dt); this.p.x += a / e * m; this.p.z += b / e * m; } } this.p.y = this.W.up(this.p.x, this.p.z);
    this.idle = this.v > .12 ? 0 : (this.idle || 0) + dt; if (this.chat) { this.ct += dt; this.yaw = turn(this.yaw, -.12, 3.2, dt); } g.rotation.set(0, this.yaw, 0); const sit = this.chat ? this.ct > .55 : this.idle > (this.sat ?? 3.2) ? 1 : 0; if (this.idle === 0) this.sat = span(2, 4); this.look = damp(this.look || 0, this.chat ? 0 : this.v > .2 ? 0 : clamp(wrap(Math.atan2(c.x - this.p.x, c.z - this.p.z) - this.yaw), -.9, .9) * (Math.sin(this.t * .37) > -.2 ? 1 : 0), 2.5, dt); this.J.move(dt, this.v / this.size, { look: this.look, sit: sit ? 1 : 0 }); this.tilt(dt);
    return this.v > .02 || this.to || this.chat || this.J.sit > .01 && this.J.sit < .99 ? true : 2; // 2：只有在喘氣，畫慢一點就好
  }
  tilt(dt) { const on = this.chat && this.ct > .5; this.tl = damp(this.tl || 0, on ? (Math.sin(this.ct * 1.15) > 0 ? .3 : -.3) : 0, 6, dt); this.b.head.rotation.z += this.tl; if (this.chat) this.b.head.rotation.x -= .3 * Math.min(1, this.ct * 2); }
  join() { // 跟不上就從畫面邊邊走進來
    const c = this.W.drive; let best = null, bd = 1e9; for (let i = 0; i < 40; i++) { const a = span(0, 6.283), r = span(5, 17), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r; if (r < bd && !this.W.seen(x, z) && this.W.free(x, z, .5)) { best = [x, z]; bd = r; } } if (!best) return; this.p.set(best[0], this.W.up(...best), best[1]); this.lost = 0; this.yaw = Math.atan2(c.x - best[0], c.z - best[1]); const s = this.spot(2.2, 3.6); this.to = s || [c.x + 2.4, c.z]; this.re = 3; this.v = .8;
  }
}
