// 路上的丸丸：全世界只有一隻。自己在查理附近走走坐坐；按住可以拎起來，放到車上、放到地上。
import * as T from '../vendor/three.js';
import { Kit, mats } from './kit.js';
import { walker, WALK, fur, FZ } from './marumaru.js';
import { quad } from './land-rig.js';
import { wrap } from './drive.js';

const damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), clamp = (v, a, b) => v < a ? a : v > b ? b : v, span = (a, b) => a + Math.random() * (b - a), V = new T.Vector3(), Q = new T.Quaternion(), E = new T.Euler();
const turn = (a, b, k, dt) => a + wrap(b - a) * (1 - Math.exp(-k * dt));
// 車上的三個位子：在車身座標裡的位置、臉朝哪邊
export const SEATS = { roof: { p: [0, 1.06, -.14], r: 0, t: .06 }, hood: { p: [0, .628, 1.2], r: 0, t: .2 }, hatch: { p: [0, .52, -.3], r: 0 } };

export class Pet { // 可以拎起來、可以坐車的。W：{scene, car, drive, near(x,z,r), seen(x,z), free(x,z,r), taken(位子)}
  init(W) { this.W = W; this.sw = { x: 0, z: 0, vx: 0, vz: 0 }; this.vel = new T.Vector3(); this.mode = 'roam'; this.yaw = 0; this.v = 0; this.wait = 1.5; this.to = null; this.t = 0; this.wag = 0; }
  seatAt(k) { return SEATS[k]; }
  get r() { return .42; }
  put(x, z, yaw) { this.off(); this.p.set(x, this.W.up(x, z), z); if (yaw != null) this.yaw = yaw; this.to = null; this.v = 0; this.mode = 'roam'; }
  off() { if (this.g.parent !== this.W.scene) this.W.scene.attach(this.g); this.seat = null; if (this.size) this.g.scale.setScalar(this.size); }
  // ── 手 ──
  lift() { this.off(); this.lead = null; this.mode = 'held'; this.to = null; this.wag = 0; this.vel.set(0, 0, 0); this.from = this.yaw; this.goal = this.p.clone(); }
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
    if (this.hop) { const h = this.hop, f = (h.t = Math.min(1, h.t + dt / h.d)), e = f * f * (3 - 2 * f); this.p.lerpVectors(h.a, h.b, e); this.p.y += Math.sin(f * Math.PI) * h.h; if (h.q) { const s = this.seatAt(this.seat); g.quaternion.slerpQuaternions(h.q, Q.setFromEuler(E.set(s.t || 0, s.r, 0)), e); } else { g.rotation.set(0, this.yaw, 0); this.sw.x = this.sw.z = this.sw.vx = this.sw.vz = 0; } this.act(dt, 'hop', { up: h.h > .2, sit: h.q ? e : 0 }); if (f >= 1) { const q = h.end; this.hop = null; this.bump = 1; q?.(); } return true; }
    if (this.mode === 'ride') { // 坐在車上：轉彎往外倒一點，煞車往前點
      const s = this.sw, k = 90, z0 = clamp(c.om * c.v * .014, -.3, .3), x0 = clamp(-c.acc * .011, -.3, .3); { const h = Math.min(dt, .035); s.vx += (x0 - s.x) * k * h - s.vx * 8 * h; s.vz += (z0 - s.z) * k * h - s.vz * 8 * h; s.x += s.vx * h; s.z += s.vz * h; } const q = this.seatAt(this.seat); this.p.set(...q.p); g.rotation.set(s.x + (q.t || 0), q.r, s.z); this.act(dt, 'ride'); return Math.abs(s.vx) + Math.abs(s.vz) > .02 || this.chat || this.wag > .02 ? true : 2;
    }
  }
}
const EAR = `#include <common>
attribute vec4 er;uniform vec3 eL,eR,eb,tb;uniform float tg,bk;mat3 rE(vec3 a){float c=cos(a.x),s=sin(a.x);mat3 X=mat3(1.,0.,0.,0.,c,s,0.,-s,c);c=cos(a.z);s=sin(a.z);mat3 Z=mat3(c,s,0.,-s,c,0.,0.,0.,1.);c=cos(a.y);s=sin(a.y);return Z*X*mat3(c,0.,-s,0.,1.,0.,s,0.,c);}`; // 三歲那張皮：耳朵可以往後貼、歪一邊，舌頭可以收起來，項圈可以換成黑的
const COAT = mats.solid, melt = (m, u, k, e) => { m.onBeforeCompile = s => { s.uniforms.uY = u; if (k) { s.uniforms.fz = { value: FZ }; s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=position;vN=normal;'); fur(s); Object.assign(s.uniforms, e); s.vertexShader = s.vertexShader.replace('#include <common>', EAR).replace('#include <color_vertex>', '#include <color_vertex>\nvColor.rgb=mix(vColor.rgb,er.w>0.?vec3(.012,.011,.011):vec3(.62,.4,.12),abs(er.w)*bk);').replace('vR=position;', 'transformed=mix(tb,transformed,1.-er.z*(1.-tg));transformed=er.x>0.?eb+rE(eL*er.x)*(transformed-eb):er.y>0.?vec3(-eb.x,eb.yz)+rE(eR*er.y)*(transformed-vec3(-eb.x,eb.yz)):transformed;vR=position;'); } s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uY;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{vec2 q=floor(gl_FragCoord.xy);float n=fract(52.9829189*fract(dot(q,vec2(.06711056,.00583715))));if(${k ? 'n>=uY' : 'n<uY'})discard;}`); }; m.customProgramCacheKey = () => 'melt' + k; };
export class Maru extends Pet {
  constructor(W) {
    super(); this.init(W); const m = COAT.clone(), o = walker(Kit, mats, m); this.g = o.g; this.b = o.b; this.J = quad(o, { sit: 0, stand: WALK.stand }); this.size = .92; this.skin = [o.m, null]; this.o = o; this.yg = 0; this.uY = { value: 0 }; melt(m, this.uY, ''); o.g.scale.setScalar(this.size); W.scene.add(o.g); this.p = o.g.position; this.J.tail = (st, go) => { const w = Math.min(1, this.wag + go * .22), s = Math.sin(this.t * (this.wag > .1 ? 13 : 5)); const u = this.tailUp || 0, c = Math.max(0, u); this.b.t0.rotation.set(-.2 * go + 1.45 * c + .62 * Math.min(0, u), s * .42 * w, 0); this.b.t1.rotation.set(.55 * c, s * .32 * w, 0); this.b.t2.rotation.set(.5 * c, s * .28 * w, 0); }; this.key = 'maru';
  }
  act(dt, k, x) { const J = this.J, c = this.W.drive; if (k === 'held') J.move(dt, 0, { air: .1, look: Math.sin(this.t * 1.7) * .4, sit: .1, stand: 1 }); else if (k === 'hop') J.move(dt, 0, { air: x.up ? .7 : 0, sit: x.sit, stand: 1 }); else { if (this.chat) { this.look = clamp(wrap(-c.yaw), -1, 1); this.ct += dt; } else this.look = Math.sin(this.t * .43) * .7 + clamp(c.st, -.4, .4); J.move(dt, 0, { sit: 1, look: this.look }); if (Math.abs(c.v) > 1) this.wag = Math.max(this.wag, .3); this.tilt(dt); } }
  // ── 打開他的紀錄：停下來，看著你，坐好 ──
  talk(on) { this.chat = on; if (on) { this.to = null; this.wag = 1; this.ct = 0; if (this.mode === 'roam') this.wait = 3; } else { this.wag = Math.min(this.wag, .5); this.wait = Math.max(this.wait, 2.5); } }
  // ── 花蓮石頭路（trail.js）：走進那片樹林是三歲的樣子，出來又是現在。同一隻、同一副骨頭，只是換一張皮，一點一點換過去 ──
  calmFace(dt) { const E = this.face; if (!E || E.back + E.tilt + E.black < .01 && E.tongue > .99) return; E.back = damp(E.back, 0, 4, dt); E.tilt = damp(E.tilt, 0, 4, dt); E.tongue = damp(E.tongue, 1, 4, dt); if (!this.yg) E.black = 0; }
  ready3() { if (this.skin[1]) return; const m = COAT.clone(), u = this.uE = { eL: { value: new T.Vector3() }, eR: { value: new T.Vector3() }, tg: { value: 1 }, bk: { value: 0 } }; melt(m, this.uY, 'y', u); this.skin[1] = this.o.other('young', m); Object.assign(u, this.skin[1].geometry.userData.face); this.face = { v: [0, 0, 1, 0], get back() { return this.v[0]; }, set back(q) { this.v[0] = q; u.eL.value.x = u.eR.value.x = -1.15 * q; u.eL.value.y = .5 * q; u.eR.value.y = -.5 * q; }, get tilt() { return this.v[1]; }, set tilt(q) { this.v[1] = q; u.eL.value.z = 1.0 * q; }, get tongue() { return this.v[2]; }, set tongue(q) { this.v[2] = u.tg.value = q; }, get black() { return this.v[3]; }, set black(q) { this.v[3] = u.bk.value = q; } }; }
  young(on, dt) { const k = this.yg, f = this.yg = on ? Math.min(1, k + dt / .7) : Math.max(0, k - dt / .7); if (f === k) return; if (f && !this.skin[1]) this.ready3(); this.uY.value = f; this.skin[0].visible = f < 1; if (this.skin[1]) this.skin[1].visible = f > 0; }
  ahead(dt) { // 走在車子前面；停下來就回頭看
    const L = this.lead, g = this.g, a = L.go[0] - this.p.x, b = L.go[1] - this.p.z; if (L.v > .02) this.yaw = turn(this.yaw, Math.atan2(a, b), 5, dt); this.v = damp(this.v, L.v || 0, (L.v || 0) > this.v ? 4 : L.back ? 9 : 6, dt); this.p.x += Math.sin(this.yaw) * this.v * dt; this.p.z += Math.cos(this.yaw) * this.v * dt; this.p.y = this.W.up(this.p.x, this.p.z); this.to = null; this.idle = 0; this.wait = 2; this.lost = 0;
    const s = this.bs ||= wrap(L.face - this.yaw) < 0 ? -1 : 1; if (!L.back && this.bk < .05) this.bs = 0; this.bk = damp(this.bk || 0, L.back ? 1 : 0, L.back ? 6 : 4, dt); if (L.back) this.wag = Math.max(this.wag, .7); const y0 = L.dir > 0 ? 0 : Math.PI; if (L.back && this.v < .5) this.yaw = turn(this.yaw, y0 + s * .62, 2.4, dt); g.rotation.set(0, this.yaw, 0); this.look = damp(this.look || 0, 0, 3, dt); this.J.move(dt, this.v / this.size, { look: this.look, sit: 0, stand: 1 }); let q = wrap(L.face - this.yaw) * s; if (q < -.6) q += 6.283; this.glance(clamp(q, .2, 2.45) * s); return true;
  }
  glance(a) { const k = this.bk || 0, b = this.b; if (k < .01) return; b.spine.rotation.y += a * .08 * k; b.chest.rotation.y += a * .14 * k; b.neck.rotation.y += a * .4 * k; b.neck.rotation.x += .1 * k; b.head.rotation.y += a * .38 * k; b.head.rotation.x += .06 * k; b.head.rotation.z += .12 * Math.sign(a) * k; }
  near() { const c = this.W.drive; return Math.hypot(this.p.x - c.x, this.p.z - c.z); }
  spot(r0, r1) { const c = this.W.drive; for (let i = 0; i < 24; i++) { const a = span(0, 6.283), r = span(r0, r1), x = c.x + Math.sin(a) * r, z = c.z + Math.cos(a) * r * 1.15; if (this.W.free(x, z, .5)) return [x, z]; } return null; }

  step(dt) { // 回傳有沒有在動
    this.t += dt; const g = this.g, c = this.W.drive; this.wag = Math.max(0, this.wag - dt * (this.chat ? 0 : .35)); const h = this.handled(dt); if (h) return h; if (this.lead) { if (this.chat || this.mode !== 'roam') this.lead = null; else return this.lead.fn ? this.lead.fn(dt) : this.ahead(dt); } this.tailUp = damp(this.tailUp || 0, 0, 3, dt); this.calmFace(dt);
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
