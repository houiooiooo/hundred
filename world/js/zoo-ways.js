// 動物世界：每一種動物的行為和今天的狀態（主編 2026-12-28「每種都新增」；行為照小卡上寫的習性，小卡沒寫的不編）。
// 剛好遇到，不是點了才表演：每一隻隔一陣子自己做一次，附近同時最多三隻在做。沃夫、蘿拉、酷龍不在這裡。
// 怎麼疊上去：平常的樣子（land-zoo.js 的 alive、zoo-roam.js 的 Roam）先擺好，這裡再把骨頭多轉一點；下一格開始前先還原（pre），不會越轉越多。
// 改內容：MOOD 是狀態、WAYS 一種一塊。上線前跟其他小模組一起併進裏世界的 land-zoo.js（tools/zoo-fold.py）
import * as T from '../vendor/three.js';
import { clamp, lerp, damp, smooth, TAU, make, mine, rnd, M } from './land-kit.js';
import { raw } from './land-wild.js';
import { clim } from './zoo-sky.js';
import { plop } from './feel.js';
import { Gait } from './zoo-roam.js';
// 跟 zoo-roam.js 那一行一樣，自己留一份：剛上線時瀏覽器可能還留著舊的 zoo-roam.js，拿不到就整座園子進不去
const ik = (l1, l2, y, z, s) => { const d = clamp(hyp(y, z), Math.abs(l1 - l2) * 1.02 + 1e-4, (l1 + l2) * .9995), a = Math.atan2(z, -y), c = Math.acos(clamp((l1 * l1 + d * d - l2 * l2) / (2 * l1 * d), -1, 1)), k = Math.acos(clamp((l1 * l1 + l2 * l2 - d * d) / (2 * l1 * l2), -1, 1)); return [a + s * c, s * (k - PI)]; };
const PI = Math.PI, S = Math.sin, C = Math.cos, hyp = Math.hypot, wrap = a => a - TAU * Math.round(a / TAU), R = Math.random, V = new T.Vector3(), W = new T.Vector3(), M4 = new T.Matrix4(), Q4 = new T.Quaternion(), E3 = new T.Euler();
const win = (t, a, b, f = .3) => smooth(a, a + f, t) * smooth(b, b - f, t), hop = (t, n) => Math.abs(S(t * n));

// ── 今天的樣子 ── a：停下來做什麼的比重乘多少；gap：多久做一次自己的習性（大＝比較少）；near：你靠近時多常有反應；away：會先走遠一點
export const MOOD = {
  sleep: { n: '還在睡', a: { lie: 7, look: .3, graze: .25, bow: .1, hop: .1, roll: .2, flap: .3, peck: .4, sun: 1.5 }, long: 2.2, gap: 2.6, near: .25, nap: 1 },
  full: { n: '剛吃飽', a: { graze: .12, peck: .3, lie: 2.6 }, long: 1.5, gap: 1.4, near: .6 },
  play: { n: '想玩', a: { lie: .2, bow: 2.2, hop: 2, roll: 2, flap: 1.6, graze: .6 }, long: .7, gap: .6, near: .85 },
  shy: { n: '有點怕生', a: { look: 1.6, roll: .3, bow: .3 }, long: 1, gap: 1.3, near: 1, away: 1 },
  hungry: { n: '肚子餓', a: { graze: 2.6, peck: 2, lie: .2 }, long: 1, gap: .7, near: .6 },
  calm: { n: '很自在', a: {}, long: 1.2, gap: 1, near: .7 },
};

// ── 一隻動物手上可以用的東西 ── 每個都乘上 k（慢慢進、慢慢出）
class Hand {
  bind(w, q, dt) { const c = q.wy; Object.assign(this, { w, D: w.D, q, e: q.e, b: q.e.b, m: q.rm, dt, wy: c, cur: c.cur, sz: q.e.g.scale.y }); return this; }
  keep(o) { const U = this.wy.und; if (!U.some(u => u[0] === o)) U.push([o, o.quaternion.clone(), o.position.clone()]); return o; }
  r(n, x, y = 0, z = 0, k = this.k) { const o = this.b[n]; if (!o || !k) return; this.keep(o); o.rotation.x += x * k; o.rotation.y += y * k; o.rotation.z += z * k; }
  h(x, y = 0, z = 0, k = this.k) { if (this.b.neck && this.b.head) { this.r('neck', x * .5, y * .4, 0, k); this.r('head', x * .5, y * .6, z, k); } else this.r('head', x, y, z, k); }
  g(x, y = 0, z = 0, k = this.k) { const g = this.keep(this.e.g); g.rotation.x += x * k; g.rotation.y += y * k; g.rotation.z += z * k; }
  p(x, y, z, k = this.k) { const g = this.keep(this.e.g), a = g.rotation.y, s = this.sz * k; g.position.x += (x * C(a) + z * S(a)) * s; g.position.y += y * s; g.position.z += (z * C(a) - x * S(a)) * s; }
  both(n, x, y = 0, z = 0, k = this.k) { this.r(n + 'L', x, y, z, k); this.r(n + 'R', x, -y, -z, k); }
  puff(n, f) { const o = this.b[n]; if (!o) return; const s = o.scale.x; o.scale.setScalar(s * f); (this.wy.scl ||= []).push([o, s]); }
  // 眼睛閉起來（近的時候才有眼睛）
  shut(k = this.k) { const E = this.e.eyes; if (!E) return; for (const m of E) { const p = m.parent; if (!p || p.isBone && !m.isMesh) continue; const o = p.isBone ? m : p; if (!o.userData.y0) o.userData.y0 = o.scale.y || 1; o.scale.y = o.userData.y0 * (1 - k * .93); } this.wy.eye = E; }
  // 用兩隻後腳站起來（a 站多直，drop 屁股坐下去多少）：身體繞著髖部往上，後腳留在原地
  rear(a, drop = 0, k = this.k) {
    const { b, q, e } = this, H = b.hips; if (!b.thL || !b.spine) return this.g(-a * .5, 0, 0, k); const G = q.rm?.G?.leg.length ? q.rm.G : this.wy.G ||= new Gait(q, { g: 'quad' }, () => 0), rs = G.R, A = a * k; this.keep(H); const f = Math.min(1, k * 5); let zs = 0, ys = 0; const L = G.leg.filter(l => l.hind && !l.one); for (const l of L) { ys += (l.a.y - rs.hips.y) / L.length; zs += (l.a.z - rs.hips.z) / L.length; }
    H.position.y += ys - (ys * C(A) + zs * S(A)) - drop * k * G.up; H.position.z += zs - (zs * C(A) - ys * S(A)); const hx = H.rotation.x - A; H.rotation.x = hx;
    for (const l of L) { const u = this.keep(b[l.u]), m = this.keep(b[l.m]), oy = l.a.y - rs.hips.y, oz = l.a.z - rs.hips.z, y = l.F[1] - (H.position.y + oy * C(hx) - oz * S(hx)), z = l.F[2] + drop * k * G.up * .55 - (H.position.z + oy * S(hx) + oz * C(hx)), [a1, bd] = ik(l.l1, l.l2, y, z, l.sg), t1 = -(a1 - l.a1), t2 = -(a1 + bd - l.a2); u.rotation.x = lerp(u.rotation.x, t1 - hx, f); m.rotation.x = lerp(m.rotation.x, t2 - t1, f); if (l.f) { const t = this.keep(b[l.f]); t.rotation.x = lerp(t.rotation.x, -t2, f); } }
  }
  arm(s, u, f = 0, h = 0, y = 0, z = 0, k = this.k) { const i = s === 'L' ? 1 : -1; this.r('ua' + s, u, y * i, z * i, k); this.r('fa' + s, f, 0, 0, k); this.r('ha' + s, h, 0, 0, k); }
  // 骨頭上的一點，現在在世界的哪裡
  at(n, x = 0, y = 0, z = 0, out = W) { const o = this.b[n]; this.e.g.updateMatrixWorld(true); return out.set(x, y, z).applyMatrix4(o.matrixWorld); }
  nose(out = W, z = 0) { const t = tip(this.q.kind); return this.at('head', t[0], t[1], t[2] + z, out); }
  hold(n, p, k = this.k, rx = 0, ry, rz = 0, s = 1) { const o = this.w.prop(n, this.q); o.visible = k > .05; o.position.copy(p); o.rotation.set(rx, ry ?? this.e.g.rotation.y, rz); o.scale.setScalar(s * this.sz * smooth(0, .3, k)); o.own.live = 2; return o; }
  every(s, f) { const c = this.cur, n = Math.floor(c.t / s); if (n !== (c.n ?? -1)) { c.n = n; f(n); } }
  once(id, f) { const c = this.cur; c.id ||= {}; if (!c.id[id]) { c.id[id] = 1; f(); } }
  mates(r = 5) { const q = this.q; return this.w.L.filter(p => p !== q && p.kind === q.kind && hyp(p.x - q.x, p.z - q.z) < r); }
  see() { return clamp(wrap(Math.atan2(this.D.G.x - this.q.x, this.D.G.z - this.q.z) - this.e.g.rotation.y), -1.2, 1.2); }
}
const TIP = {}, tip = k => TIP[k] ||= (() => { const m = raw(k), P = (m.lo || m.hi).g.attributes.position, h = m.b.find(b => b[0] === 'head'); let z = -9, y = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getX(i)) < .04 && P.getZ(i) > z) { z = P.getZ(i); y = P.getY(i); } return [0, y - h[3], z - h[4]]; })();

// 身體表面在這個高度、前後的地方有多寬
const WIDE = {}, side = (k, y, z) => WIDE[k] ||= (() => { const P = raw(k).hi.g.attributes.position; let x = 0; for (let i = 0; i < P.count; i++) if (Math.abs(P.getY(i) - y) < .012 && Math.abs(P.getZ(i) - z) < .012) x = Math.max(x, P.getX(i)); return x; })();

// ── 手上、嘴邊的小東西 ──
const PROP = {
  stone: k => k.sph(.04, 's:#8d897f', { sx: 1.15, sy: .8 }), bamboo: k => { k.cyl(.007, .008, .3, 'l:#8fae5a', { rx: PI / 2, n: 7 }); for (const [z, a] of [[.1, .5], [.02, -.6], [.15, -.3]]) k.sph(.045, 'l:#5f8a3a', { x: S(a) * .04, y: .012, z, sx: .3, sy: .08, sz: 1.3, ry: a }); },
  leaf: k => { k.cyl(.012, .016, .55, 'l:#7a9a50', { y: -.26, n: 7 }).sph(.4, 'l:#4f8238', { sy: .12, sz: 1.15 }).cyl(.008, .012, .72, 'l:#9dba6a', { y: .05, rx: PI / 2, n: 6 }); }, tongue: k => k.cap(.012, .2, 'k:#5b4a68', { rx: PI / 2, z: .1 }), lick: k => k.cap(.0035, .12, 'k:#d58a90', { rx: PI / 2, z: .06 }),
  stick: k => { k.cyl(.012, .017, .5, 'w:#7a5f42', { rz: PI / 2, n: 7 }).sph(.035, 'l:#6d8f42', { x: .22, y: .02, sx: 1.6, sy: .3 }).sph(.03, 'l:#7f9f4c', { x: .16, y: -.01, z: .03, sx: 1.6, sy: .3 }); }, worm: k => k.tube([[0, 0, 0], [.012, -.03, .006], [-.006, -.06, 0], [.008, -.09, .004]], .0045, 'k:#c98a80', { seg: 10 }), egg: k => k.sph(.05, 'c:#ecebe0', { sy: 1.28 }), eggs: k => { for (const [x, z] of [[-.09, .02], [.08, .05], [0, -.09]]) k.sph(.075, 'c:#2f5a52', { x, z, y: .05, sz: 1.3 }); },
  blush: k => k.sph(.019, 'k:#e8707e', { sx: .42, sz: 1.15 }), bowl: k => { for (let i = 0; i < 90; i++) { const a = rnd(i) * TAU, r = .8 + rnd(i * 3) * .24; k.tube([[C(a) * r, .02, S(a) * r], [C(a + .3) * (r + .05), .1 + rnd(i * 5) * .12, S(a + .3) * (r + .05)], [C(a + .62) * r, .05 + rnd(i * 7) * .1, S(a + .62) * r]], .011, ['l:#8a9a52', 'l:#a8a862', 'l:#6f8442'][i % 3], { seg: 4 }); } },
};

// ── 每一種的習性 ── [名字, 常不常（比重）, 幾秒, 怎麼做(c, t, u), { near 你靠近才做、go 先走過去、start、stay 0＝不用停下來 }]；mood 後面的數字是常不常抽到
const SIT = (c, a = .9, d = .55) => c.rear(a, d);
export const WAYS = {
  koala: { mood: 'sleep9 hungry1 calm1', gap: 16, L: [['nod', 2, 6, (c, t) => { const f = smooth(0, 3.6, t) * smooth(4.2, 4, t); c.h(.55 * f - .12 * win(t, 4, 5.2), 0, .12 * f); c.shut(f); }], ['chew', 2, 8, (c, t) => { c.h(-.1 + S(t * 11) * .035, .45 * S(t * .8), 0); }]] },
  napanda: { mood: 'sleep5 full2', gap: 18, L: [['stretch', 1, 6, (c, t) => { c.r('uaL', -.35 * win(t, .5, 4.5, 1.4)); c.r('thR', .4 * win(t, 1, 5, 1.4)); c.h(-.12, .2); c.r('t1', 0, 0, .3); }], ['sigh', 1, 4, (c, t) => { c.puff('chest', 1 + .035 * S(PI * clamp(t / 4, 0, 1))); c.h(.08); }]] },
  crane: { mood: 'play4 calm3 shy1', gap: 13, L: [
    ['dance', 4, 8, (c, t) => { const u = t % 2.6; c.g(.5 * win(u, 0, .9, .35) - .16 * win(u, .9, 1.9, .3), S(t * .9) * 1.1, 0); c.h(.5 * win(u, 0, .9, .3) - .7 * win(u, .9, 2, .3)); c.p(0, .42 * S(PI * clamp((u - .95) / .75, 0, 1)), 0); }, { start: c => c.w.spread(c, 'dance', .9) }],
    ['duet', 2, 5.5, (c, t) => { c.g(-.14); c.h(-.85 + S(t * 13) * .05, 0, 0); }, { start: c => c.w.spread(c, 'duet', .35, 1) }]] },
  tortoise: { mood: 'full2 calm3 shy2 sleep2', gap: 15, near: 'hide', nr: 1.7, L: [
    ['dig', 2, 8, (c, t) => { c.g(.13 + S(t * 5) * .02, S(t * 2.5) * .1); c.p(0, -.02, S(t * 5) * .03); c.every(.55, () => c.w.burst('dirt', c.at('hips', (R() - .5) * .3, -.05, .34), 5, .5)); }],
    ['hide', 1, 7, c => { const H = c.keep(c.b.head); H.position.z -= .15 * c.k; H.position.y -= .03 * c.k; c.p(0, -.035, 0); c.shut(c.k * .8); }]] },
  king: { mood: 'calm4 full2 shy1', gap: 18, L: [['feet', 3, 7, (c, t) => { c.h(.95 + S(t * 2) * .05, 0); c.r('chest', .1); c.g(0, 0, S(t * 1.6) * .03); }], ['tall', 1, 5, (c, t) => { c.h(-.75); c.both('w', 0, 0, .35); c.p(0, .015, 0); }]] },
  jackass: { mood: 'play2 calm3 shy1', gap: 14, L: [
    ['bray', 3, 5, (c, t) => { const h = S(t * 7); c.h(-.95 + h * .06); c.r('chest', -.12 + h * .05); c.both('w', 0, 0, .75 + h * .08); c.puff('chest', 1 + .02 * h * c.k); }, { ok: q => !q.o.swim }],
    ['meet', 2, 5, (c, t) => { c.h(.25 * S(t * 4), .3 * S(t * 3.1), .2 * S(t * 4)); }, { go: 'mate', ok: q => !q.o.swim, start: c => c.w.spread(c, 'nodback', .4, 1) }], ['nodback', 0, 4.5, (c, t) => c.h(.25 * S(t * 4 + 1.5), .3 * S(t * 3.1 + 2), -.2 * S(t * 4))]] },
  bear: { mood: 'full2 hungry3 play2 sleep1', gap: 14, L: [['rub', 4, 9, (c, t) => { c.rear(1.3, .12); const s = S(t * 2.6); c.p(0, .06 * s, -c.cur.reach || 0); c.g(0, 0, .07 * S(t * 1.3)); c.h(.75, .3 * S(t * 1.3), .15); c.both('ua', .5, 0, .12); }, { go: 'treeB' }], ['berry', 1, 6, (c, t) => { c.h(.1 + S(t * 8) * .04, .3 * S(t)); }]] },
  blackbear: { mood: 'full3 sleep3 hungry2', gap: 12, L: [['bed', 4, 22, (c, t) => { const a = win(t, 0, 9, 1); if (c.m) c.m.yaw += c.dt * .55 * a; c.r('uaL', -.35 * Math.max(0, S(t * 3)) * a, 0, 0, 1); c.r('uaR', -.35 * Math.max(0, -S(t * 3)) * a, 0, 0, 1); c.h(.75 * a + .55 * win(t, 9.5, 21, 1.4), .7 * win(t, 9.5, 21, 1.6)); if (t > 10.5) c.shut(win(t, 11, 20.5, .8)); c.wy.o = { lie: win(t, 9, 21, 1.5), down: .35 * a }; V.set(c.q.x, c.w.gy(c.q.x, c.q.z) + .01, c.q.z); const g = c.hold('bowl', V, 1, 0, 0); g.scale.set(.86, .8, .86).multiplyScalar(c.sz * win(t, .5, 22, 4)); }]] },
  puma: { mood: 'sleep2 play2 calm2 shy1', gap: 12, L: [
    ['spring', 3, 2.9, (c, t) => c.w.jump(c, t, 1.15, .62, .55), { start: c => c.w.aim(c, 2.3) }], ['purr', 2, 9, (c, t) => { c.wy.o = { lie: c.k }; c.shut(Math.max(win(t, 1.5, 4, .8), win(t, 5, 8, .8))); c.puff('chest', 1 + .006 * S(t * 40)); c.h(.05); }]] },
  pumasit: { mood: 'calm3 sleep2 full2', gap: 11, near: 'purr', nr: 3, L: [['purr', 1, 9, (c, t) => { c.shut(Math.max(win(t, 1, 3.6, .8), win(t, 5, 8, .8))); c.puff('chest', 1 + .006 * S(t * 40)); c.h(.1, 0, .1 * S(t * .7)); }]] },
  lynx: { mood: 'sleep4 shy3 calm1', gap: 16, near: 'stare', nr: 4, L: [['stare', 1, 7, (c, t) => { c.wy.o = { lie: .42 * c.k, look: c.see() }; c.h(-.08); }]] },
  redpanda: { mood: 'hungry4 full1 shy3 play1', gap: 11, near: 'big', nr: 2.4, L: [
    ['big', 1, 4.2, (c, t) => { c.rear(1.32, 0); c.h(1.25, 0, .06 * S(t * 3)); for (const s of ['L', 'R']) c.arm(s, -1.3 + .06 * S(t * 5), .1, 0, 0, .8); c.g(0, 0, .05 * S(t * 3.3)); }, { io: .35 }],
    ['bamboo', 4, 12, (c, t) => { SIT(c, .98, .5); const n = S(t * 9) * .05; c.h(.72 + n, .1 * S(t * .7)); for (const s of ['L', 'R']) c.arm(s, -.62 + n, -.95, 0, 0, -.12); c.nose(V, -.015); c.hold('bamboo', V, c.k, .15, c.e.g.rotation.y + 1.1 + .1 * S(t * 3)); }]] },
  otter: { mood: 'hungry3 play4 full1', gap: 9, L: [
    ['juggle', 5, 9, (c, t) => { SIT(c, 1.02, .42); const f = t * 1.5 % 1, sd = Math.floor(t * 1.5) % 2 ? 1 : -1; c.h(.72 - .2 * S(PI * f), sd * (.5 - f) * .35); c.arm('L', -.02 - .2 * (sd < 0 ? S(PI * f) : 0), -.55, 0, 0, -.05); c.arm('R', -.02 - .2 * (sd > 0 ? S(PI * f) : 0), -.55, 0, 0, -.05); c.at('haL', 0, 0, .02, V); c.at('haR', 0, 0, .02, W); const a = sd > 0 ? V : W, b = sd > 0 ? W : V, x = lerp(a.x, b.x, f), y = lerp(a.y, b.y, f) + (.05 + S(PI * f) * .26) * c.sz, z = lerp(a.z, b.z, f); c.hold('stone', V.set(x, y, z), c.k, t * 5, 0, t * 3); }, { ok: q => !(q.o.y < 0) }],
    ['float', 4, 10, (c, t) => { c.g(0, 0, PI * .98); c.p(0, .3, 0); c.h(-.5); const f = t * 1.4 % 1; c.both('ua', .5 + .15 * S(t * 8.8), 0, -.2); c.at('chest', 0, -.09, .02, V); V.y += S(PI * f) * .2; c.hold('stone', V, c.k * win(t, 1, 9, .4), t * 5, 0, t * 3); }, { ok: q => q.o.y < 0, io: 1 }]] },
  lemur: { mood: 'calm3 play3 sleep1', gap: 11, L: [
    ['sun', 4, 12, (c, t) => { SIT(c, 1.12, .62); c.h(.42, .12 * S(t * .5)); for (const s of ['L', 'R']) c.arm(s, -.35, -.25, .2, 0, .95); c.shut(win(t, 1.5, 11, 1) * .9); }, { io: 1.1 }],
    ['stink', 2, 6, (c, t) => { c.r('t0', .55); c.r('t1', .35, 0, S(t * 5) * .35); c.r('t2', .35, 0, S(t * 5 - .6) * .5); c.h(-.05); }, { start: c => c.w.spread(c, 'stink', .8, 1) }]] },
  elephant: { mood: 'calm3 hungry2 full2', gap: 14, L: [
    ['drink', 3, 9, (c, t) => { const a = win(t, 0, 4.4, 1.2), m = win(t, 4.2, 8.2, 1); [.12, .1, .05, -.05, -.25, -.35].forEach((v, i) => c.r('k' + i, v * a + [.05, .4, .62, .72, .7, .5][i] * m)); c.h(.1 * a - .14 * m); }],
    ['listen', 3, 8, (c, t) => { c.r('eaL', 0, -.75 + .05 * S(t * 2)); c.r('eaR', 0, .75 - .05 * S(t * 2)); c.h(-.12, .18 * S(t * .6)); c.r('uaL', -.16); c.r('faL', .34); }]] },
  hyena: { mood: 'play4 hungry2 sleep2 shy1', gap: 13, L: [['greet', 3, 5, (c, t) => { c.h(.28 + .06 * S(t * 6), .3 * S(t * 2)); c.r('t0', -.5, 0, .3 * S(t * 9)); }, { go: 'mate' }]] },
  oryx: { mood: 'calm3 full2 shy2', gap: 14, lead: 1.5, L: [['shade', 3, 9, (c, t) => { c.h(.16, .25 * S(t * .5)); c.puff('chest', 1 + .012 * S(t * 5)); c.shut(.35 * c.k); }]] },
  gorilla: { mood: 'sleep3 calm3', gap: 9, L: [['bed', 4, 15, (c, t) => { const a = win(t, 0, 7.5, .8), p = win(t, 7, 10, .6), z = win(t, 10, 15, 1.2), s = S(t * 2.4); c.r('arL', (-.2 + .2 * s) * a - (.16 + .12 * S(t * 7)) * p, .15 * s * a); c.r('arR', (-.2 - .2 * s) * a - (.16 - .12 * S(t * 7)) * p, .15 * s * a); c.r('chest', .3 * a + .24 * p + .12 * z, .34 * s * a); c.h(.4 * a + .3 * p + .5 * z); c.shut(z); if (a > .5) c.every(.65, () => c.w.burst('straw', c.at('hips', (R() - .5) * .8, .1, .45), 4, .35)); }]] },
  ape: { mood: 'calm3 play2 sleep2', gap: 10, L: [['pat', 3, 7, (c, t) => { c.h(.35, .2 * S(t * .8)); c.r('arL', -.35 + .14 * S(t * 5)); c.r('arR', -.28 + .14 * S(t * 5 + 1.7)); }], ['roll', 1, 4, (c, t) => { c.g(0, 0, .3 * S(t * 2.2)); c.both('ar', -.22); c.h(-.3); }, { ok: q => q.sz < .5 }]] },
  monkey: { mood: 'hungry5 play2 shy2', gap: 8, L: [['stuff', 5, 8, (c, t) => { const a = win(t, 0, 5.4, .5), f = Math.max(0, S(t * 6)), g = Math.max(0, -S(t * 6)); c.r('uaL', -.95 * f * a - .3 * a); c.r('uaR', -.95 * g * a - .3 * a); c.r('chest', .16 * a); c.h(.5 * a + S(t * 12) * .03, .6 * win(t, 5.2, 8, .5) * S(t * 2.4)); c.puff('head', 1 + .075 * c.k); }]] },
  lion: { mood: 'sleep7 full3 calm1', gap: 20, L: [['roar', 2, 5.5, (c, t) => { const p = S(t * 3.4); c.h(-.6 + .2 * p, 0); c.r('chest', -.08 - .03 * p); c.puff('chest', 1 + .025 * p * c.k); }]] },
  lioness: { mood: 'sleep5 full2 hungry3', gap: 13, L: [['stalk', 4, 9, (c, t) => { const g = c.m; if (!g) return; if (t < 5.5) { c.wy.o = { lie: .34, down: .1 }; if (g.st !== 'go') { const p = c.w.roam.pick(c.q); if (p) c.w.send(c.q, p, 0); } } else { c.wy.o = null; if (g.st === 'go' && t < 6.4) g.fast = .8; else if (g.st === 'go') { g.st = 'act'; g.a = 'way'; g.t = 0; g.T = 9; } c.h(.0, .8 * S((t - 6.4) * 2) * win(t, 6.4, 9, .4)); } }, { walk: 1, start: c => c.w.spread(c, 'stalk', .7) }]] },
  hippo: { mood: 'sleep5 calm2', gap: 10, L: [['sink', 5, 13, (c, t) => { const d = win(t, 1, 9.5, 1.6); c.p(0, -.85 * d, 0); c.shut(.9); c.once('a', () => 0); if (t > 9.2) c.once('b', () => { c.w.ring(c.q.x, c.q.z, 1.5); }); if (t > 1.6) c.once('c', () => c.w.ring(c.q.x, c.q.z, 1.2)); c.h(-.16 * win(t, 9, 12, .7)); }]] },
  yawn: { mood: 'shy4 calm2', gap: 9, near: 'gape', nr: 4.5, L: [['gape', 1, 5.5, (c, t) => { c.r('jaw', .1 + .05 * S(t * 2.5)); c.h(-.14); c.p(0, .05, 0); }]] },
  egret: { mood: 'hungry4 calm2 shy1', gap: 7, L: [['stir', 4, 6.5, (c, t) => { const a = win(t, 0, 4.4, .4); c.g(.1 * a, 0, S(t * 26) * .022 * a); c.h(.35 * a + 1.1 * win(t, 4.6, 5.3, .18)); c.g(.55 * win(t, 4.6, 5.3, .2)); if (a > .5) c.every(.8, () => c.w.ring(c.q.x, c.q.z, .32)); }]] },
  zebra: { mood: 'calm3 full2 play1 shy1', gap: 12, L: [['groom', 4, 9, (c, t) => { c.h(.28 + .05 * S(t * 9), -.35 * (c.cur.side || 1)); c.p(.12 * (c.cur.side || 1), 0, 0); }, { go: 'beside', start: c => c.w.spread(c, 'groomed', .2, 1) }], ['groomed', 0, 8.6, (c, t) => c.h(.24 + .05 * S(t * 9 + 2), .35)], ['swat', 2, 4, (c, t) => { c.r('t0', .2, 0, .8 * S(t * 7)); c.r('t1', 0, 0, .6 * S(t * 7 - .6)); c.r('spine', 0, .02 * S(t * 40), 0); }]] },
  giraffe: { mood: 'hungry4 calm2 sleep2', gap: 10, L: [
    ['tongue', 5, 7, (c, t) => { c.h(-.22, .25 * S(t * .6)); const a = win(t % 1.7, .2, 1.4, .3); c.nose(V, -.03); c.hold('tongue', V, 1, -.45 + .5 * S(t * 3.4), undefined, .35 * S(t * 2.3), Math.max(.01, a) * 1.9); }],
    ['stand', 2, 14, (c, t) => { c.h(.42 + .03 * S(t), 0); c.shut(win(t, 2, 12, 1)); }, { io: 2 }]] },
  tiger: { mood: 'full3 sleep3 calm2 play1', gap: 12, L: [
    ['soak', 4, 11, (c, t) => { c.p(0, -.1, 0); c.h(-.1); c.shut(win(t, 1.5, 9.5, 1)); c.r('t0', 0, 0, .4 * S(t * 1.4)); c.every(3.2, () => c.w.ring(c.q.x, c.q.z, .9)); }, { ok: q => q.o.y < 0, io: 1.2 }],
    ['claw', 4, 7, (c, t) => { c.rear(.95, .05); c.p(0, 0, c.cur.reach || 0); c.h(.35); const a = S(t * 4.4); c.arm('L', -.75 + .3 * a, -.2, .3); c.arm('R', -.75 - .3 * a, -.2, .3); }, { ok: q => !(q.o.y < 0), go: 'tree' }]] },
  cloud: { mood: 'play3 sleep3 calm1', gap: 11, L: [['hang', 4, 9, (c, t) => { const a = win(t, 0, 8.6, 1.5); c.rear(-1.62 * a, .32 * a, 1); c.h(-.9 * a, .4 * S(t * .9) * a, 0, 1); for (const s of ['L', 'R']) c.arm(s, .5 * a + .1 * S(t * 1.6), -.4 * a, 0, 0, .1, 1); }, { ok: q => q.o.y != null, io: .1 }]] },
  lcat: { mood: 'shy5 sleep3 hungry1', gap: 11, near: 'listen', nr: 3.4, L: [['listen', 3, 5, (c, t) => { c.arm('L', -.55, 1.15, .4); c.h(-.12, .75 * S(t * 1.5)); }]] },
  roo: { mood: 'calm3 full2 play2', gap: 9, lead: .9, L: [['scratch', 4, 5.5, (c, t) => { c.r('uaL', -.35, 0, -.35); c.r('faL', -1.1 + .32 * S(t * 15)); c.h(.22, .3); c.g(-.06); }], ['snack', 2, 6, (c, t) => { c.r('uaL', -.9); c.r('faL', -1.15 + .1 * S(t * 7)); c.h(.4 + .05 * S(t * 10), .08); }]] },
  emu: { mood: 'play5 calm2', gap: 14, near: 'wonder', nr: 4.2, L: [['wonder', 1, 7, (c, t) => { c.h(-.12 + .1 * S(t * 2.2), c.see() * .5, .35 * S(t * 1.1)); }, { come: 1, ok: q => !q.wy.egg }]] },
  rhino: { mood: 'calm3 full3 sleep1', gap: 12, L: [['sniff', 4, 7, (c, t) => { c.h(-.42 + .03 * S(t * 9), .5 * S(t * .8)); }]] },
  // 水裡和湖邊
  whale: { mood: 'calm2 play2', gap: 10, L: [['fluke', 3, 11, (c, t) => { const a = win(t, 0, 10, 2.6); c.g(.42 * a, 0, 0, 1); c.p(0, -.2 * a, .1 * a, 1); c.r('s1', .3 * a, 0, 0, 1); c.r('s2', .38 * a, 0, 0, 1); c.r('s3', .2 * a + .16 * S(t * 1.3) * a, 0, 0, 1); if (t > 8.4) c.once('s', () => c.w.splash(c.at('s3', 0, 0, 0, W), 10, 1.6)); }], ['sing', 2, 14, (c, t) => { c.g(.16 + .03 * S(t * .7), .05 * S(t * .4)); c.p(0, -.1, 0); }, { io: 3 }]] },
  seal: { mood: 'sleep5 full2 play1', gap: 9, L: [['banana', 4, 9, (c, t) => { c.r('nk', -.3); c.r('head', -.28); c.r('s1', .2); c.r('s2', .32); c.r('s3', .36 + .08 * S(t * 2)); }, { ok: q => !(q.o.y < 0), io: 1 }], ['itch', 2, 4.5, (c, t) => { c.g(0, 0, .28); c.r('fL', 0, 0, .5 + .3 * S(t * 11)); c.h(.1, .4); }, { ok: q => !(q.o.y < 0) }], ['peek', 2, 6, (c, t) => { c.g(-.35); c.p(0, .12, 0); }, { ok: q => q.o.y < 0 }]] },
  // 小動物
  squirrel: { mood: 'play3 shy3 hungry2', gap: 9, near: 'scold', nr: 3, L: [['scold', 4, 4.5, (c, t) => { const j = Math.max(0, S(t * 9)) ** 3; c.r('t0', -.4 * j); c.r('t1', -.45 * j); c.r('t2', -.4 * j); c.p(0, .02 * j, 0); c.h(-.1 - .14 * j); }, { start: c => c.w.spread(c, 'scold', .5) }], ['nut', 3, 6, (c, t) => { c.both('ua', -.75 + .06 * S(t * 16)); c.h(.25 + .04 * S(t * 16)); }]] },
  rabbit: { mood: 'shy3 hungry3 calm2', gap: 12, near: 'thump', nr: 2.1, L: [['thump', 1, 3.4, (c, t) => { c.both('ea', -.35); c.h(-.3); const j = [.6, 1.1, 1.9].reduce((s, a) => s + S(PI * clamp((t - a) / .16, 0, 1)), 0); c.g(.2 * j); c.p(0, .05 * j, 0); }, { start: c => c.w.spread(c, 'alert', .75) }], ['alert', 0, 4, (c, t) => { c.both('ea', -.4); c.h(-.35, .25 * S(t * 1.7)); c.g(-.12); }]] },
  mouse: { mood: 'play4 calm1', gap: 8, L: [['sing', 1, 7, (c, t) => { c.h(-.45 + .05 * S(t * 12), .25 * S(t * 1.6)); c.both('ua', -.8, 0, .7); c.puff('chest', 1 + .03 * S(t * 4)); }]] },
  meow: { mood: 'sleep4 calm4 shy1', gap: 11, near: 'blink', nr: 3, L: [['blink', 1, 6.5, (c, t) => { c.shut(Math.max(win(t, .8, 2.6, .8), win(t, 3.6, 5.6, .8))); c.h(.04, c.see() * .3); }]] },
  heron: { mood: 'shy4 hungry3 calm1', gap: 9, near: 'freeze', nr: 3.6, L: [['freeze', 1, 9, c => { c.g(-.28); c.h(-.42, 0, .06); }, { io: 1.4 }], ['worm', 4, 6.5, (c, t) => { const a = smooth(0, 2.6, t) * smooth(5, 3.6, t), hit = win(t, 2.9, 3.6, .14); c.g(.22 * a + .6 * hit); c.h(.35 * a + .8 * hit); if (t > 3.3) { c.nose(V); c.hold('worm', V, win(t, 3.3, 6, .1), 0, 0, .3 * S(t * 9), 1.2); } }]] },
  barbet: { mood: 'calm3 hungry2', gap: 7, L: [['knock', 4, 5, (c, t) => { const on = t % 1.7 < 1.1 ? 1 : 0, j = Math.max(0, S(t * 22)) * on; c.g(.18 + .14 * j); c.h(.2 * j); }]] },
  bulbul: { mood: 'play3 calm2', gap: 7, L: [['call', 4, 3.6, (c, t) => { const j = Math.max(0, S(t * 5.2)); c.h(-.4 * j); c.g(-.14 * j); }]] },
  babbler: { mood: 'calm3 play2', gap: 8, L: [['duet', 4, 6, (c, t) => { const j = Math.max(0, S(t * 3.4 + (c.cur.lag ? PI : 0))); c.h(-.45 * j); c.g(-.12 * j, .25 * j); }, { start: c => c.w.spread(c, 'duet', .1, 1, 9) }]] },
  munia: { mood: 'play3 hungry3', gap: 7, L: [['flock', 4, 3.6, (c, t) => { const j = S(PI * clamp((t - .4) / .28, 0, 1)) + S(PI * clamp((t - 1.5) / .28, 0, 1)); c.p(0, .05 * j, 0); c.g(0, .8 * S(t * 1.1)); c.h(.4 * Math.max(0, S(t * 6))); }, { start: c => c.w.spread(c, 'flock', .22) }]] },
  mynah: { mood: 'calm3 hungry2 play1', gap: 9, L: [['bob', 3, 4, (c, t) => { const j = Math.max(0, S(t * 5)); c.h(.4 * j); c.g(.14 * j); }, { start: c => c.w.spread(c, 'bob', .5, 1) }]] },
  pigeon: { mood: 'calm3 full2', gap: 8, L: [['bill', 4, 6, (c, t) => { c.g(.1); c.h(.2 + .16 * S(t * 7 + (c.cur.lag ? 1 : 0)), 0); }, { start: c => c.w.spread(c, 'bill', .15, 1, 1.4), face: 1 }]] },
  sparrow: { mood: 'hungry6 play2', gap: 7, near: 'beg', nr: 3.6, L: [['beg', 2, 5, (c, t) => { c.h(-.5, .3 * S(t * 4)); c.p(0, .02 * hop(t, 6), 0); }, { come: 1 }]] },
  macaw: { mood: 'play4 calm2', gap: 9, near: 'blush', nr: 3, L: [['blush', 3, 7, (c, t) => { c.h(.35 * S(t * 4.4), .2 * S(t * 2.2)); c.g(0, 0, .1 * S(t * 4.4)); const m = raw('macaw'), h = m.b.find(b => b[0] === 'head'), [, y, z] = m.m.eye; for (const s of [-1, 1]) { c.at('head', s * (side('macaw', y - .052, z - .03) - .007), y - h[3] - .052, z - h[4] - .03, V); c.b.head.getWorldQuaternion(c.hold(s > 0 ? 'blush' : 'blush2', V, win(t, 1.2, 6.6, 1.4)).quaternion); } }]] },
  gold: { mood: 'hungry5 calm2', gap: 8, near: 'greet', nr: 3.4, L: [['greet', 2, 8, (c, t) => { const G = c.D.G, d = hyp(G.x - c.q.x, G.z - c.q.z) || 1, g = c.keep(c.e.g), l = .34 * c.k; g.position.x += (G.x - c.q.x) / d * l; g.position.z += (G.z - c.q.z) / d * l; g.position.y += .015 * c.k * hop(t, 3); }]] },
  dolph: { mood: 'play4 calm2 sleep2', gap: 9, L: [] },
  goose: { mood: 'calm3 shy3', gap: 10, near: 'guard', nr: 3, L: [['guard', 1, 5, (c, t) => { c.r('n0', .75); c.r('n1', .3); c.r('n2', -.4); c.r('head', -.45 + .12 * S(t * 9)); c.r('tail', 0, .35 * S(t * 11)); }, { come: 1 }], ['tall', 2, 4, (c, t) => { c.r('n0', -.12); c.r('head', 0, .7 * S(t * 1.6)); }]] },
  horse: { mood: 'sleep4 calm3 full2', gap: 10, L: [['doze', 3, 12, (c, t) => { c.h(.42, 0); c.shut(win(t, 1.5, 10.5, 1)); c.r('thL', -.16); c.r('shL', .32); c.r('ftL', .5); }, { io: 1.6 }], ['dream', 2, 14, (c, t) => { c.wy.o = { lie: c.k, down: .3 * c.k }; c.shut(win(t, 2.5, 12.5, 1)); const j = win(t, 5, 11, 1) * Math.max(0, S(t * .9)); c.r('faL', .22 * S(t * 11) * j); c.r('shR', .2 * S(t * 12) * j); }, { io: 1.6 }]] },
  goat: { mood: 'hungry3 play3 calm1', gap: 9, L: [['ask', 4, 8, (c, t) => { const a = win(t, 0, 2.2, .5) + win(t, 4.2, 6, .5), l = win(t, 2.1, 4.2, .4) + win(t, 5.9, 8, .4); c.h(.95 * a + .08 * S(t * 7) * a - .1 * l, c.see() * l); }]] },
  coon: { mood: 'hungry4 play3 shy1', gap: 8, L: [['feel', 5, 9, (c, t) => { c.wy.o = { down: .12, look: .8 * S(t * .7) }; c.r('uaL', -.4 + .22 * S(t * 6)); c.r('faL', .25 * S(t * 6 + .8)); c.r('haL', .4 * S(t * 6 + 1.6)); c.r('uaR', -.4 - .22 * S(t * 6)); c.r('faR', -.25 * S(t * 6 + .8)); c.r('haR', -.4 * S(t * 6 + 1.6)); c.r('chest', .12); c.h(-.16); }]] },
  hedge: { mood: 'shy5 hungry2', gap: 13, near: 'ball', nr: 2, L: [['ball', 1, 7, c => { const H = c.keep(c.b.head); H.position.z -= .055 * c.k; H.position.y -= .012 * c.k; c.r('head', .9); c.p(0, -.034, 0); c.shut(c.k); const g = c.e.g; c.wy.gs = 1; g.scale.set(g.scale.x * (1 + .06 * c.k), g.scale.y * (1 + .14 * c.k), g.scale.z * (1 - .16 * c.k)); }, { io: .45 }]] },
  fox: { mood: 'hungry4 play3 shy2', gap: 9, L: [['pounce', 4, 4.4, (c, t) => { c.h(.2 * win(t, 0, 1.9, .3), 0, .4 * win(t, .2, 1.8, .3) * S(t * 2.2)); c.w.jump(c, t, 1.9, .62, .85, 1); }, { start: c => c.w.aim(c, 1.6) }]] },
  // 穿山甲館和那片夢
  pango: { mood: 'hungry3 shy4', gap: 9, near: 'ball', nr: 2.8, L: [
    ['ball', 1, 7.5, (c, t) => { const k = c.k; c.r('hips', .35); c.r('spine', 1.05); c.r('chest', 1.0); c.r('neck', .9); c.r('head', .7); c.both('ua', .9); c.both('fa', -1.2); c.both('th', -1.1); c.both('sh', 1.3); c.r('t0', -1.35); c.r('t1', -1.05); c.r('t2', -1.05); c.r('t3', -.9); c.p(0, -.03, -.02); c.shut(k); }, { io: .8 }],
    ['lick', 4, 6, (c, t) => { c.h(.42, .3 * S(t * .9)); c.nose(V, -.005); c.hold('lick', V, 1, .75, undefined, 0, .15 + Math.max(0, S(t * 8.4)) * 1.1); }]] },
  sloth: { mood: 'sleep5 calm3', gap: 6, L: [['reach', 4, 16, (c, t) => { const a = win(t, 0, 15, 5); c.r('uaL', .75 * a, 0, .35 * a, 1); c.h(-.1 * a, .5 * a * S(t * .4), 0, 1); }, { io: 2 }]] },
  smonk: { mood: 'play4 calm2 hungry1', gap: 7, L: [['chat', 4, 5, (c, t) => { const j = Math.max(0, S(t * 4 + (c.cur.lag || 0) * 5)); c.h(-.3 * j, .5 * S(t * .9), .12 * S(t * 3)); c.p(0, .012 * j, 0); c.r('t0', 0, 0, .5 * S(t * 2.4)); c.r('t1', 0, 0, .4 * S(t * 2.4 - .7)); }, { start: c => c.w.spread(c, 'chat', .7) }]] },
  orang: { mood: 'calm3 full2', gap: 8, L: [['umbrella', 4, 11, (c, t) => { c.r('arR', -2.35, 0, .15); c.h(-.1, .3 * S(t * .7)); c.at('head', 0, .3, -.02, V); V.y += .16 * c.sz; c.hold('leaf', V, win(t, .9, 10.2, .5), .06, undefined, .08 * S(t * 1.3), .95); }, { io: 1 }]] },
  iguana: { mood: 'calm4 sleep2', gap: 9, L: [['light', 4, 9, (c, t) => { c.h(-.25, .3 * S(t * .35), .3 * win(t, 2, 6, 1)); c.shut(win(t, 6, 8.4, .6)); }, { io: 1.6 }]] },
  // 野餐那幾隻，和雞、小白狗
  bear_: { mood: 'full3 calm2', gap: 10, L: [['back', 1, 6, (c, t) => { c.r('spine', -.08, .1 * S(t * 4)); c.r('hips', 0, 0, .06 * S(t * 4)); c.h(-.15); }]] },
  panda_: { mood: 'shy3 hungry2', gap: 11, near: 'big', nr: 2.6, L: [['big', 1, 4, (c, t) => { c.r('uaL', -2.3, 0, .5); c.r('uaR', -2.3, 0, -.5); c.h(-.12); c.p(0, .015, 0); c.g(0, 0, .04 * S(t * 4)); }, { io: .35 }]] },
  hyena_: { mood: 'play3 calm2', gap: 10, L: [['giggle', 1, 3.6, (c, t) => { c.h(-.12 + .08 * S(t * 19)); c.r('chest', .04 * S(t * 19)); }]] },
  otter_: { mood: 'hungry3 play2', gap: 9, L: [['toss', 1, 7, (c, t) => { c.r('uaL', -.95); c.r('faL', -.75); c.h(.2 - .3 * S(PI * (t * 1.3 % 1))); c.at('haL', 0, 0, 0, V); V.y += .03 + .24 * S(PI * (t * 1.3 % 1)); c.hold('stone', V, c.k, t * 5, 0, t * 3); }]] },
  owl_: { mood: 'sleep3 shy3', gap: 10, near: 'stare', nr: 3.4, L: [['stare', 1, 7, c => { c.h(0, c.see() * .8, .22); }], ['doze', 2, 8, c => { c.h(.3); }]] },
  coon_: { mood: 'hungry3 calm1', gap: 9, L: [['feel', 1, 7, (c, t) => { c.r('uaL', -.3 + .16 * S(t * 7)); c.r('uaR', -.3 - .16 * S(t * 7)); c.h(-.12, .5 * S(t * .8)); }]] },
  capy_: { mood: 'sleep3 calm4', gap: 10, near: 'duck', nr: 2.2, L: [['duck', 1, 5, c => { c.h(.5); c.r('chest', .16); }], ['purr', 2, 7, (c, t) => { c.puff('chest', 1 + .008 * S(t * 30)); c.h(-.1); }]] },
  pang_: { mood: 'shy4', gap: 11, near: 'tuck', nr: 2.4, L: [['tuck', 1, 6, c => { c.r('spine', .5); c.r('chest', .45); c.h(.75); c.both('ua', -.5); }]] },
  peng_: { mood: 'calm3', gap: 9, L: [['feet', 1, 6, (c, t) => { c.h(.85); c.r('chest', .1); c.g(0, 0, .03 * S(t * 2)); }]] },
  gira_: { mood: 'hungry2 sleep2', gap: 10, L: [['doze', 1, 8, c => { c.h(.35); }, { io: 1.4 }]] },
  meer_: { mood: 'calm3 play1', gap: 7, L: [['watch', 3, 9, (c, t) => { c.h(-.12, .9 * S(t * .9)); c.r('spine', -.06); c.p(0, .012, 0); }]] },
  duck_: { mood: 'calm3 hungry1', gap: 9, L: [['call', 1, 4, (c, t) => { c.h(-.25 + .16 * S(t * 7), .3); }]] },
  rooster: { mood: 'calm3 hungry3', gap: 9, L: [['crow', 1, 4.6, (c, t) => { const a = win(t, .4, 4, .5); c.r('n0', -.35 * a, 0, 0, 1); c.r('n1', -.2 * a, 0, 0, 1); c.r('head', -.45 * a + .05 * S(t * 20) * a, 0, 0, 1); c.g(-.14 * a, 0, 0, 1); }]] },
  maltese: { mood: 'play5 calm1', gap: 6, near: 'hi', nr: 3, L: [['hi', 1, 4.4, (c, t) => { c.p(0, .06 * hop(t, 7), 0); c.g(-.1 * hop(t, 7), .3 * S(t * 3)); }]] },
};
WAYS.gold2 = WAYS.gold3 = WAYS.gold; WAYS.shiro = WAYS.kuro = WAYS.meow; WAYS.goatg = WAYS.goat; WAYS.kid = { ...WAYS.goat, mood: 'play7 hungry1' }; WAYS.bluebird = { mood: 'play4 calm1', gap: 9, L: [['peep', 1, 3, (c, t) => { c.h(-.3 * hop(t, 4)); c.g(0, .4 * S(t * 2)); }]] };
const draw = s => { const L = s.split(' ').map(x => x.match(/([a-z]+)(\d+)/)), n = L.reduce((a, q) => a + +q[2], 0); let r = R() * n; for (const q of L) if ((r -= +q[2]) <= 0) return q[1]; return L[0][1]; };

export class Ways {
  constructor(D, { gy }) { this.D = D; this.gy = gy; this.c = new Hand(); this.L = []; this.props = {}; this.rings = []; this.t = 0; }
  get roam() { return this.D.roam; }
  // 今天的樣子：第一次看到牠的時候抽，整趟不變。晚上出門的（石虎、林㹭、刺蝟、浣熊）在有太陽的地方比較常睡
  mood(q) { const w = WAYS[q.kind]; if (!w) return null; let m = globalThis.__mood || draw(w.mood); if ((q.kind === 'lcat' || q.kind === 'lynx') && clim(q.x, q.z).n < .4 && R() < .4) m = 'sleep'; const y = q.wy = { m: MOOD[m], id: m, w, und: [], t: R() * w.gap * MOOD[m].gap, cool: 2 + R() * 4 }; const K = this.D.all.filter(p => p.kind === q.kind); if (q.kind === 'emu' && q === K[1]) { y.egg = 1; y.m = { ...MOOD.calm, n: '在孵蛋' }; } if (q.kind === 'king' && (q === K[1] || q === K[4])) { y.egg = 1; y.m = { ...MOOD.calm, n: '在顧蛋' }; } return y; }
  // 小東西一種先做一個，同時有兩隻在用才多做一個，用完留著給下一隻
  prop(n, q) { const id = n.replace(/\d$/, ''), L = this.props[id] ||= []; let o = L.find(o => o.own.q === q && o.own.n === n && o.own.live > 0) || L.find(o => !(o.own.live > 0)); if (!o) { if (L.length) { o = L[0].clone(); } else o = this.D.in(() => { const g = make(PROP[id], false); g.traverse(m => { if (m.isMesh) m.material = M.skin; }); return g; }); /* 用動物身上那種材質：擋在推車前面也不會變透 */ o.visible = false; this.D.scene.add(o); L.push(o); o.own = {}; /* 不能放 userData：clone 會把整座園子抄一遍 */ } o.own.q = q; o.own.n = n; return o; }
  // 開門前先各做一個，走在路上才不會頓
  ready() { for (const n in PROP) this.prop(n); for (const k of ['drop', 'dirt', 'straw']) this.burst(k, V, 0); for (let i = 0; i < 3; i++) this.ring(0, -99); for (const m of this.rings) m.visible = false; }
  // 還原上一格多轉的
  pre() { for (const q of this.L) { const y = q.wy; if (!y || !q.e) continue; for (const [o, a, p] of y.und) { o.quaternion.copy(a); o.position.copy(p); } y.und.length = 0; if (y.scl) { for (const [o, s] of y.scl) o.scale.setScalar(s); y.scl = null; } if (y.gs) { q.e.g.scale.setScalar(q.e.odd ? q.sc : q.sz); y.gs = 0; } if (y.eye) { for (const m of y.eye) for (const o of [m, m.parent]) if (o?.userData.y0) o.scale.y = o.userData.y0; y.eye = null; } } }
  post(dt) {
    this.t += dt; const D = this.D, G = D.G, L = this.L = D.all.filter(q => q.e && q.e.g.visible && (q.e.d ?? 9) < 13 && WAYS[q.kind] && !(D.life?.owns(q))); let busy = 0; for (const q of L) { if (!q.wy) this.mood(q); if (q.wy.e !== q.e) { q.wy.e = q.e; q.wy.und.length = 0; q.wy.cur = null; q.wy.G = null; q.wy.o = null; } if (q.wy.cur && !q.wy.cur.lag) busy++; } this.follow(dt);
    const c = this.c; for (const q of L) {
      const y = q.wy, w = y.w, d = hyp(q.x - G.x, q.z - G.z), m = q.rm; c.bind(this, q, dt); y.cool -= dt; this.idle(c, d);
      if (!y.cur) { y.t -= dt; if (y.wait) { if ((y.wait.t -= dt) <= 0) { const n = y.wait; y.wait = null; this.begin(q, n.n, n.lag); } } else if (d < (w.nr || 2.6) && y.cool < 0 && w.near && this.still(q)) { y.cool = 14 + R() * 16; if (R() < y.m.near) this.begin(q, w.near); } else if (y.m.away && m && d < 2.9 && y.cool < 0 && m.st !== 'yield') { y.cool = 9 + R() * 8; this.away(q); } else if (y.t < 0 && d < 10 && !y.m.busy) { y.t = w.gap * y.m.gap * (.6 + R() * .9); if (busy < 3 && this.still(q) && !(y.m.nap && R() < .35)) { const A = w.L.filter(l => l[1] && l[0] !== w.near && (!l[4]?.ok || l[4].ok(q))); if (A.length) { let r = R() * A.reduce((s, l) => s + l[1], 0); const l = A.find(l => (r -= l[1]) <= 0) || A[0]; if (this.begin(q, l[0])) busy++; } } } if (!y.cur) continue; }
      const u = y.cur, l = u.l, o = l[4] || {}; if (u.go) { this.walk(c, u); continue; } u.t += dt; const kept = D.kept === q; if (m && !kept && (m.st === 'yield' || m.play || !o.walk && (m.st !== 'act' || m.a !== 'way'))) u.x -= dt * 4; const io = o.io ?? .7; c.k = smooth(0, io, u.t) * smooth(l[2], l[2] - io, u.t) * clamp(u.x, 0, 1); if (u.t >= l[2] || u.x <= 0) { this.end(q); continue; } y.o = null; l[3](c, u.t, u.t / l[2]); if (o.face && u.mate) { const a = wrap(Math.atan2(u.mate.x - q.x, u.mate.z - q.z) - q.e.g.rotation.y); c.g(0, clamp(a, -2.6, 2.6)); }
    }
    for (const n in this.props) for (const o of this.props[n]) if ((o.own.live = (o.own.live || 0) - 1) < 1) o.visible = false; this.fx(dt);
  }
  still(q) { const m = q.rm; return !m || m.st === 'act' && !m.play && this.D.kept !== q; }
  begin(q, n, lag = 0) { const y = q.wy, l = y.w.L.find(l => l[0] === n); if (!l || y.cur || l[4]?.ok && !l[4].ok(q) || y.egg && n !== 'feet' || !this.still(q)) return false; const o = l[4] || {}, u = y.cur = { l, t: 0, x: 1, lag }, m = q.rm, c = this.c.bind(this, q, 0); if (o.go) { const p = this.spot(q, o.go, u); if (!p) { y.cur = null; y.t = 3 + R() * 5; return false; } u.go = p; u.gt = 0; this.send(q, p, 0); return true; } if (o.come && m) { const p = this.toward(q); if (p) { u.go = p; u.gt = 0; this.send(q, p, .15); return true; } } this.on(q); if (o.start && o.start(c) === false) { this.end(q); return false; } return true; }
  on(q) { const m = q.rm, u = q.wy.cur; if (m && !u.l[4]?.walk) Object.assign(m, { st: 'act', a: 'way', t: 0, T: u.l[2] + .1, goal: null, fast: 0 }); }
  end(q) { const y = q.wy, m = q.rm; y.cur = null; y.o = null; if (m?.st === 'act' && m.a === 'way') this.roam.act(q, 'look'); }
  send(q, p, f = 0) { const m = q.rm; if (m) Object.assign(m, { st: 'go', goal: [p[0], p[1]], t: 0, fast: f }); }
  // 先走過去：樹旁邊、同伴旁邊。走不到就算了
  walk(c, u) { const q = c.q, m = c.m, p = u.go, d = hyp(p[0] - q.x, p[1] - q.z); u.gt += c.dt; if (!m || m.st === 'yield' || u.gt > 9 || m.st === 'act' && d > (p[3] || .35) + .55) return this.end(q); if (d < (p[3] || .35) || m.st === 'act') { if (m.st !== 'act') Object.assign(m, { st: 'act', a: 'way', t: 0, T: 99, goal: null, fast: 0 }); m.a = 'way'; m.t = 0; const a = p[2] == null ? 0 : wrap(p[2] - m.yaw); m.yaw += clamp(a, -1.5 * c.dt, 1.5 * c.dt); if (Math.abs(a) < .12) { u.go = null; this.on(q); const s = u.l[4].start; if (s && s(this.c.bind(this, q, 0)) === false) this.end(q); } } }
  spot(q, how, u) {
    const m = q.rm, ro = this.roam; if (!m) return null; if (how[0] === 't') { let b = null, l = 4.6; for (const [k, X0, Z0] of TRUNK) { const g = this.D.zs.find(z => z.k === k)?.g.position; if (!g) continue; const x = X0 + g.x, z = Z0 + g.z, d = hyp(x - m.x, z - m.z); if (d < l) { for (let i = 0; i < 12; i++) { const a = i * TAU / 12, R_ = m.r + .36, X = x + S(a) * R_, Z = z + C(a) * R_; if (!ro.room(q, X, Z, .7)) continue; const e = d + hyp(X - m.x, Z - m.z); if (e < l * 2) { l = d; b = [X, Z, a + (how === 'tree' ? PI : 0), .3]; } } } } if (b) u.reach = (m.r + .1) / q.sz; return b; }
    const L = this.L.filter(p => p !== q && p.kind === q.kind && p.rm?.st === 'act' && !p.wy?.cur && this.still(p) && hyp(p.x - m.x, p.z - m.z) < 5).sort((a, b) => hyp(a.x - m.x, a.z - m.z) - hyp(b.x - m.x, b.z - m.z)), p = L[0]; if (!p) return null; u.mate = p; const n = p.rm; p.wy.t = Math.max(p.wy.t, 10); n.T = n.t + 11; const gap = m.r + n.r * .95 + .06; if (how === 'beside') for (const s of [1, -1]) { const x = n.x + C(n.yaw) * s * gap, z = n.z - S(n.yaw) * s * gap; if (ro.room(q, x, z, .8)) { u.side = s; return [x, z, n.yaw + PI, .3]; } } else for (const a of [0, .5, -.5, 1, -1]) { const y = n.yaw + a, x = n.x + S(y) * gap, z = n.z + C(y) * gap; if (ro.room(q, x, z, .8)) return [x, z, y + PI, .3]; } return null;
  }
  toward(q) { const m = q.rm, G = this.D.G, a = Math.atan2(m.x - G.x, m.z - G.z), d = hyp(m.x - G.x, m.z - G.z); for (const r of [m.r + 1.15, m.r + 1.6]) if (d > r + .3) { const x = G.x + S(a) * r, z = G.z + C(a) * r; if (this.roam.room(q, x, z, .8)) return [x, z, a + PI, .3]; } return null; }
  away(q) { const m = q.rm, G = this.D.G, a = Math.atan2(m.x - G.x, m.z - G.z); for (const s of [0, .6, -.6, 1.1, -1.1]) for (const r of [1.6, 1]) { const x = m.x + S(a + s) * r, z = m.z + C(a + s) * r; if (this.roam.room(q, x, z, .9) && hyp(x - m.hx, z - m.hz) < 3.4) return this.send(q, [x, z], .3); } }
  // 旁邊同一種的也跟著做：每隔 gap 秒多一隻；n 最多幾隻
  spread(c, n, gap, max = 9, r = 5) { const L = c.mates(r).sort((a, b) => hyp(a.x - c.q.x, a.z - c.q.z) - hyp(b.x - c.q.x, b.z - c.q.z)); let i = 0; for (const p of L) { if (i >= max) break; if (!p.wy || p.wy.cur || p.wy.egg) continue; i++; p.wy.wait = { n, t: gap * i, lag: i }; if (i === 1) { c.cur.mate = p; } if (p.rm?.st === 'act') p.rm.T = Math.max(p.rm.T, p.rm.t + gap * i + .3); } }
  // 往前跳一段：先蹲、起跳、落地。t0 什麼時候跳，air 在空中多久，hi 多高；dive 是鼻子朝下
  aim(c, far) { const { q, m } = c; if (!m) return false; for (const r of [far, far * .75, far * .5]) for (const s of [0, .4, -.4, .8, -.8]) { const a = m.yaw + s, x = m.x + S(a) * r, z = m.z + C(a) * r; if (this.roam.room(q, x, z, .8) && hyp(x - m.hx, z - m.hz) < 3.2) { c.cur.j = [m.x, m.z, x, z, a]; return true; } } return false; }
  jump(c, t, t0, air, hi, dive = 0) {
    const j = c.cur.j, m = c.m; if (!j || !m) return; const u = clamp((t - t0) / air, 0, 1), cr = win(t, t0 - .75, t0 + .12, .3) + .7 * win(t, t0 + air - .02, t0 + air + .55, .16); m.yaw += clamp(wrap(j[4] - m.yaw), -3 * c.dt, 3 * c.dt); c.wy.o = { lie: .5 * cr }; if (u > 0) { m.x = lerp(j[0], j[2], u); m.z = lerp(j[1], j[3], u); if (u >= 1 && !c.cur.dn) { c.cur.dn = 1; for (const l of m.G.leg) { l.w = null; l.st = 0; l.s0 = null; } } }
    if (u > 0 && u < 1) { const s = S(PI * u), g = c.keep(c.e.g); g.position.y += s * hi * c.sz * c.k; g.rotation.x += lerp(-.5, dive ? 1.0 : .35, u) * Math.min(1, s * 1.8); for (const x of ['L', 'R']) { const f = Math.min(1, s * 1.6), P = (n, v) => { const o = c.b[n + x]; if (o) { c.keep(o); o.rotation.x = lerp(o.rotation.x, v, f); } }; P('ua', lerp(-1.15, -.5, u)); P('fa', lerp(.2, -.1, u)); P('th', lerp(.95, -.3, u)); P('sh', lerp(.1, .6, u)); } c.r('t0', -.5 * s, 0, .5 * S(t * 9)); }
  }
  // 平常也看得出來的：還在睡的頭垂著、眼睛閉著；顧蛋的站著不走
  idle(c, d) { const { q, wy: y, e, m } = c; c.k = 1; if (y.egg) { if (q.kind === 'king') { if (m) { m.st = 'act'; m.a = 'way'; m.t = 0; m.T = 9; } c.k = .55 + .25 * S(this.t * .4 + q.x); if (!y.cur) c.h(.8); c.k = 1; V.set(q.x + S(e.g.rotation.y) * .13 * c.sz, e.g.position.y + q.g.position.y + .075 * c.sz, q.z + C(e.g.rotation.y) * .13 * c.sz); if (d < 9) c.hold('egg' + (q === this.D.all.find(p => p.kind === 'king' && p.wy?.egg) ? '' : 2), V, 1); } else if (m) { m.st = 'act'; m.a = 'way'; m.t = 0; m.T = 9; const g = c.keep(e.g); g.position.y -= .62 * c.sz; c.both('th', -.9); c.h(.12 * S(this.t * .5), .5 * S(this.t * .3)); V.set(q.x + S(e.g.rotation.y) * .3, this.gy(q.x, q.z) + .02, q.z + C(e.g.rotation.y) * .3); c.hold('eggs', V, 1); } return; }
    if (y.m.nap) { const lie = m ? m.st === 'act' && m.a === 'lie' ? smooth(.8, 2.4, m.t) * smooth(m.T, m.T - 1.2, m.t) : 0 : 1; y.zz = damp(y.zz || 0, y.cur ? 0 : lie * (d < 1.5 ? .25 : 1), 1.6, c.dt); if (y.zz > .02) { c.k = y.zz; c.shut(y.zz); if (!NOHEAD[q.kind]) c.h(m ? .55 : .3, 0, .08); } }
    if (q.kind === 'yawn') { y.gp = damp(y.gp ?? 1, y.cur ? 0 : 1, y.cur ? 1.6 : .9, c.dt); c.r('jaw', -.85 * y.gp, 0, 0, 1); c.r('head', .42 * y.gp, 0, 0, 1); }
    if (q.kind === 'hyena' && m?.play && m.lead) { c.h(.08 * S(this.t * 21), .3 * S(this.t * 2.1)); }
  }
  // 跟著走：劍羚一前一後、小袋鼠跟媽媽、貓跟著藍紫色的麻雀
  follow(dt) { if ((this.ft = (this.ft || 0) - dt) > 0) return; this.ft = .8; const K = {}; for (const q of this.L) if (q.rm) (K[q.kind] ||= []).push(q); const pull = (q, l, gap) => { const m = q.rm, n = l.rm; if (!n || q.wy.cur || m.st === 'yield' || m.st === 'go' && m.fol) return; const d = hyp(n.x - m.x, n.z - m.z); if (d < gap + .7 || d > 7) return; const x = n.x - S(n.yaw) * gap, z = n.z - C(n.yaw) * gap; if (this.roam.room(q, x, z, .8)) { this.send(q, [x, z], d > 3 ? .35 : .08); m.fol = 1; } }; for (const q of this.L) if (q.rm && q.rm.st !== 'go') q.rm.fol = 0; if (K.oryx?.length > 1) pull(K.oryx[1], K.oryx[0], K.oryx[0].rm.r * 2 + .3); if (K.roo) { const s = K.roo.reduce((a, b) => a.sz < b.sz ? a : b), b = K.roo.filter(q => q !== s).sort((a, b) => hyp(a.x - s.x, a.z - s.z) - hyp(b.x - s.x, b.z - s.z))[0]; if (b && s.sz < .6) pull(s, b, b.rm.r + .35); } if (K.shiro && K.bluebird) pull(K.shiro[0], K.bluebird[0], .75); }
  // 水圈、水花、土、乾草
  ring(x, z, k = 1) { let r = this.rings.find(m => !m.visible); if (!r) { if (this.rings.length > 7) return; r = new T.Mesh(new T.RingGeometry(.9, 1, 36).rotateX(-PI / 2), mine(new T.MeshBasicMaterial({ color: '#e4ecdf', transparent: true, opacity: 0, depthWrite: false }))); r.renderOrder = 3; this.D.scene.add(r); this.rings.push(r); } r.position.set(x, .008, z); r.userData = { t: 0, k }; r.visible = true; }
  splash(p, n = 8, k = 1) { this.burst('drop', p, n, 1.1 * k); this.ring(p.x, p.z, k); if (hyp(p.x - this.D.G.x, p.z - this.D.G.z) < 7) plop(); }
  burst(kind, p, n, v = .6) { const B = this.bits ||= {}, b = B[kind] ||= (() => { const m = new T.InstancedMesh(kind === 'straw' ? new T.CylinderGeometry(.006, .006, .13, 4) : new T.IcosahedronGeometry(kind === 'drop' ? .016 : .013, 0), mine(new T.MeshBasicMaterial({ color: { drop: '#cfdcd8', dirt: '#6f563c', straw: '#a8925a' }[kind] })), 28); m.frustumCulled = false; m.count = 0; this.D.scene.add(m); return { m, L: [] }; })(); for (let i = 0; i < n && b.L.length < 28; i++) { const a = R() * TAU; b.L.push({ x: p.x, y: p.y, z: p.z, u: C(a) * v * R(), v: v * (1 + R()) * .9, w: S(a) * v * R(), t: 0, r: R() * 6 }); } }
  fx(dt) { for (const m of this.rings) if (m.visible) { const u = m.userData, t = u.t += dt; if (t > 1.7) { m.visible = false; continue; } m.scale.setScalar((.08 + t * .5) * u.k); m.material.opacity = .5 * (1 - t / 1.7) ** 1.5; } for (const k in this.bits) { const { m, L } = this.bits[k]; if (!L.length && !m.count) continue; let n = 0; for (const q of L) { q.t += dt; q.v -= 3.4 * dt; q.x += q.u * dt; q.y += q.v * dt; q.z += q.w * dt; if (q.t > 1.1 || q.t > .15 && q.y < .01) continue; L[n] = q; m.setMatrixAt(n++, M4.compose(V.set(q.x, q.y, q.z), Q4.setFromEuler(E3.set(q.r, q.r * 2, q.t * 5)), W.setScalar(1 - q.t * .6))); } L.length = n; m.count = n; m.instanceMatrix.needsUpdate = true; } }
}
// 可以磨背、可以抓的樹幹：[哪一區, x, z]（畫圖時的座標）
const TRUNK = [['bear', 7.95, 9.75], ['tiger', -4.9, -11.9]];
const NOHEAD = { napanda: 1, seal: 1, sloth: 1, hippo: 1, lioness: 0 };
