// 《百千的書》的角色和場景，隨機到首頁道路上來。每次進來抽幾個，這一趟固定；最近遇過的排後面。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';
import { realmNew, inside, materials, clamp, damp, smooth, span, make, Halo } from './land-kit.js';
import { load, raw, pace } from './land-skin.js';
import { SETS } from './land-places.js';
import { CAST, Walker, keep } from './land-cast.js';
import { one, ONE } from './land-scenes.js';
import { ensure, ahead, hold, letgo } from './land-more.js';
import { Pet, SEATS } from './maru.js';
import { Roadside, rooster, USE } from './real.js';
import { nowHour } from './taipei.js';
import { Path } from './drive.js';
import { Cab, fits } from './cab.js';
import { trip } from './fog.js';
import { doze, awake } from './land-beast.js';
import { pup } from './marumaru.js';
import { Kit, mats } from './kit.js';
import { grab, tuck, untuck, lots, stow, stowing, go, soak, heft, evict, BENCH, Yard } from './warm.js';

const DREAM = ['bank', 'years', 'monster'], AT = (k, q) => ({ x: q.x, z: q.z - (k === 'monster' ? .9 : 0) }), PLACE = (D, k, i) => AT(k, k === 'zoo' && D.zooAt || D.slots[i % D.slots.length]), SOLID = { monster: [[-6.1, -3.3, -4.3, 4.5], [3.9, 6.1, -4.3, 4.4], [-2.6, 2.6, -3.6, 1.6]], bank: [[-2.2, 2.2, -3.4, .8]], zoo: [[-3.9, -1.75, -3.5, 1.2], [1.75, 3.9, -3.5, 1.9], [-3.9, 3.9, -3.6, -2.2]], years: [[-7, -2.4, -3.1, .1], [-2.4, 2.9, -3.1, .1], [2.9, 7, -3.1, .4], [2.9, 7, 2.3, 3.1]] }; // 街上、路上可以開；碰到這些才沉下去（場景自己的座標）
const IN = -.8, OUT = 6.6, LIP = 4.4; // 怪獸：吃進去停在哪、從哪裡開始開、吐出來到哪裡才離地
const BIG = { monster: 1, years: 1, elephant: 1, rail: 1 }; // 只放得進大的那塊地，一趟最多一個
const K = .8, V = new T.Vector3(), B = new T.Box3(), Q = new T.Box3(), mem = { get() { try { return JSON.parse(localStorage.getItem('bw.met')) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem('bw.met', JSON.stringify(o)); } catch { } } };
const WHO = ['her', 'me', 'smith', 'kid', 'runner', 'nun', 'keeper', 'lao', 'shorts', 'zombie', 'mount', 'seaman', 'goose', 'kitten', 'maltese', 'horse', 'mouse', 'sparrow', 'scooter'].filter(k => !CAST[k].rest), SMALL = { goose: 1, kitten: 1, maltese: 1, mouse: 1, sparrow: 1 }, N = { kid: 2, kitten: 2 };
const rare = (L, met) => L.map(k => [k, (met[k] || 0) + Math.random() * 3.2e8]).sort((a, b) => a[1] - b[1]).map(q => q[0]); // 沒遇過的先，最近遇過的後

class Pal extends Pet { // 路上的小動物：平常自己走，拎起來就跟丸丸一樣
  constructor(rb, a, key) { super(); this.init(rb.w.petWorld()); this.rb = rb; this.a = a; this.g = a.g; this.p = a.g.position; this.key = key; this.size = 0; this.bird = !!a.B; this.tall = .5; }
  lift() { super.lift(); this.tall = clamp(size(this.g).y, .15, .9); }
  seatAt(k) { const s = { roof: [0, this.key === 'x-cock' ? 1.12 : 1.072, -.32], hood: [0, .68, 1.05], hatch: [0, 1.06 - this.tall * (this.key === 'x-cock' ? .34 : .62), -.06] }[k]; return { p: s, r: 0, t: k === 'hood' ? .2 : 0 }; }
  off() { if (this.g.parent !== this.W.scene) this.W.scene.attach(this.g); this.seat = null; }
  back() { this.rb.root.attach(this.g); this.g.position.y = 0; const a = this.a; a.yaw = this.yaw; a.y = 0; a.to = null; a.a = null; a.wait = 8; if (a.home) a.home = { x: this.p.x, z: this.p.z, r: 3 }; } // 放在地上就待在附近
  drop(seat, far) { super.drop(seat, far); if (!seat && this.hop) { const e = this.hop.end; this.hop.end = () => { e(); this.mode = 'roam'; this.back(); }; } }
  down(x, z) { const r = super.down(x, z); if (r) { const e = this.hop.end; this.hop.end = () => { e(); this.back(); }; } return r; }
  act(dt) { const a = this.a, g = this.g, s = g.scale.x, r = g.rotation.clone(), p = g.position.clone(); if (a.anim) a.anim(dt, 0); else if (a.B) a.B.fold(dt); else { a.wait = 20; a.step(dt); } g.scale.setScalar(s); g.rotation.copy(r); g.position.copy(p); }
  step(dt) { this.t += dt; const h = this.handled(dt); if (h) return h; if (this.rb.hush) keep(this.a); this.a.step(dt); this.yaw = this.a.yaw ?? 0; return true; }
}
const out = a => !!a.cab || !!a.pal && a.pal.mode !== 'roam'; // 在車上、在手上，不在路邊
const FR = new T.Frustum(), PM = new T.Matrix4(), BS = new T.Sphere();
const size = g => { B.makeEmpty(); g.updateMatrixWorld(true); g.traverse(o => { if (o.geometry && !o.userData.air) { if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(Q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); } }); return B.isEmpty() ? new T.Vector3(1, 1, 1) : B.getSize(new T.Vector3()); };

// ── 深夜（主編 2026-12-26）：照世界的時間，十一點過後大家找個地方窩著睡；天快亮時陳志明第一個醒來，其他的才陸續醒 ──
// 企鵝修女和長頸鹿站著睡、鬣狗跟花豹側躺；貓頭鷹騎著車，牠晚上不睡。車開過來會醒，讓開了再躺回去。沒有聲音。
const DARK = 23, DAWN = 5, SIDE = { hyena: 1, leopard: 1 }, UP = { penguin: 1, giraffe: 1 }, NEST = [[0, 0, .45], [-1.15, .45, .95], [1.1, .4, .1], [.15, 1.15, .35], [-1.5, 1.7, .7], [1.75, 1.5, -.3], [.3, 2.3, .5], [-2.4, .9, 1.1]];
class Night {
  constructor(rb) { this.rb = rb; this.on = false; this.up = 0; this.L = []; rb.folk.forEach(f => f.A.forEach(a => { if (a.J?.w || a.J?.leg || f.k === 'goose' || f.k === 'rooster') this.join(a, f); })); }
  join(a, f) { const st = a.step; a.nz = 0; const q = { a, f, s: 'up', k: 0, t: 0, bird: f.k === 'rooster', how: UP[a.J?.k] || f.k === 'horse' ? 'stand' : SIDE[a.J?.k] ? 'side' : SMALL[f.k] ? 'loaf' : 'lay' }; a.step = dt => { if (!this.act(q, dt)) st.call(a, dt); }; this.L.push(q); }
  get hour() { return ((this.rb.w.hour ?? nowHour()) % 24 + 24) % 24; }
  busy(a) { return !!(a.come || a.cab || out(a)); }
  xz(q) { return [q.f.anc.x + q.at[0], q.f.anc.z + q.at[1]]; }
  spots() { // 兩窩：一窩在近的那個旁邊，一窩遠一點；長頸鹿、企鵝修女、馬自己待著。位置記成離 anc 多遠，地搬家時一起搬
    const W = this.rb.W, L = this.L.filter(q => q.f.k !== 'runner' && q.how !== 'stand' && !this.busy(q.a)), n = Math.ceil(L.length * .6); L.sort((a, b) => !!b.bird - !!a.bird); this.L.forEach(q => { q.at = null; });
    for (const M of [L.slice(0, n), L.slice(n)]) { if (!M.length) continue; const { x, z } = (M.find(q => !q.bird) || M[0]).f.anc, m = this.rb.w.maru?.p, all = NEST.filter(s => !W.blocked(x + s[0], z + s[1], .42) && !(m && Math.hypot(x + s[0] - m.x / K, z + s[1] - m.z / K) < 1.5)); const sm = M.every(q => q.bird || q.how === 'loaf') ? .6 : 1; M.sort((a, b) => (a.how === 'side') - (b.how === 'side')); M.forEach(q => { const s = q.bird && all.length > 1 ? all.pop() : all.shift(); if (!s) return; q.at = [s[0] * sm, s[1] * sm, s[2]]; q.f.anc.x = x; q.f.anc.z = z; }); }
    this.L.forEach(q => { q.at ||= [q.a.p.x - q.f.anc.x, q.a.p.z - q.f.anc.z, span(-.5, .8)]; q.at[2] += span(-.2, .2); });
  }
  bed(q, now) { const a = q.a, [x, z] = this.xz(q); if (a.sit) a.leave(); if (a.going) { a.going.busy = null; a.going = null; } q.t = 0; if (!now) { a.go(x, z); a.run = 1; a.wait = 1e9; q.s = 'go'; return; } a.put(x, z); a.yaw = q.at[2]; a.pop = 1; a.y = a.p.y = this.rb.W.floor(x, z); q.s = 'down'; q.k = a.nz = 1; if (a.J) for (let i = 0; i < 90; i++) doze(a.J, .04, 1, q.how); }
  rock() { if (this.stone) return this.stone; const g = new T.IcosahedronGeometry(.34, 3), p = g.attributes.position, S = Math.sin; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), v = 1 + .07 * S(x * 7 + y * 4 + 1) + .06 * S(z * 8 - y * 5) + .02 * S(x * 23 + z * 19); p.setXYZ(i, x * v * 1.25, y * v * .8, z * v); } g.computeVertexNormals(); const m = make(k => k.add(g, 's:#8f897c')); this.rb.root.add(m); return this.stone = m; }
  start(now) { this.on = true; this.dawn = 0; this.up = 0; this.spots(); this.L.forEach((q, i) => { q.woke = 0; q.wait = 1 + i * 1.1 + span(0, 1.5); q.h = DAWN + .2 + i * .13; if (now && !this.busy(q.a)) this.bed(q, true); }); const b = this.cock; if (b) inside(this.rb.R, () => this.rock()).visible = true; this.den(); }
  get cock() { return this.L.find(q => q.bird); }
  act(q, dt) { // 回傳 true：這一格由睡覺管
    const a = q.a, W = this.rb.W; if (this.busy(a)) { if (q.s === 'down') this.rise(q); q.s = 'up'; q.woke = 6; return false; } if (!this.on && q.s === 'up') return false;
    q.woke = Math.max(0, (q.woke || 0) - dt); q.t += dt; const sleep = this.on && !q.woke && !(this.dawn && (q.bird || this.up > q.up));
    if (q.s === 'up') { if (sleep && !this.dawn && (q.wait -= dt) < 0) this.bed(q); return false; }
    if (q.s === 'go') { if (!sleep) { this.rise(q); return false; } if (a.to && q.t < 16) return false; a.to = null; q.s = 'down'; }
    q.k = clamp(q.k + (sleep ? dt / 2.4 : -dt / (q.woke > 1 ? .7 : 1.9)), 0, 1); if (!sleep && q.k <= 0) { this.rise(q); return false; } const k = a.nz = q.k * q.k * (3 - 2 * q.k), J = a.J, g = a.g;
    if (sleep && q.k < .9) { let d = (q.at[2] - a.yaw) % 6.283; if (d > Math.PI) d -= 6.283; if (d < -Math.PI) d += 6.283; a.yaw += d * Math.min(1, dt * 2.5); } a.v = 0; a.y = W.floor(a.p.x, a.p.z); if (q.bird) { const [x, z] = this.xz(q); q.top = damp(q.top ?? .36, Math.hypot(x - a.p.x, z - a.p.z) < .4 ? .36 : 0, 6, dt); a.anim(dt, 0); } a.p.y = a.y + (q.bird ? q.top : q.how === 'side' ? .12 * k : 0); a.base(dt); if (q.how === 'side') { g.rotation.order = 'YXZ'; g.rotation.z = -1.42 * k; } g.rotation.y = a.yaw; if (J) { J.tip = Math.sin(q.at[0] * 7.3 + 1) * .3; doze(J, dt, k, q.how); } else if (!q.bird) a.anim?.(dt, 0); return true;
  }
  rise(q) { const a = q.a; if (a.J) awake(a.J); if (q.how === 'side') a.g.rotation.z = 0; q.s = 'up'; q.k = a.nz = 0; q.top = 0; q.wait = 1.5 + span(0, 2); a.wait = span(.6, 3); a.to = null; }
  stir(a, s) { const q = this.L.find(q => q.a === a); if (q && q.s !== 'up') q.woke = Math.max(q.woke || 0, s); }
  moved(f) { if (this.on) this.L.forEach(q => { if (q.f === f && q.s === 'down') { const [x, z] = this.xz(q); q.a.put(x, z); q.a.pop = 1; } }); } // 地搬到另一邊的時候，睡著的照原來的樣子搬過去
  // 丸丸：查理停著、牠也坐了一下，才趴下去側躺。車一動、點牠、拎牠，就起來
  den() { if (this.pup) return this.pup; const o = this.pup = pup(Kit, mats); o.sleep(true, 'doze'); o.group.scale.setScalar(.92); o.group.visible = false; this.rb.w.scene.add(o.group); return o; }
  dog(dt) {
    const w = this.rb.w, m = w.maru, d = w.d; if (!m) return; const L = this.lead; if (L && m.lead !== L) { this.lead = null; this.den().group.visible = false; m.o.m.visible = true; m.J.leg.forEach((f, i) => { f.foot = L.foot[i]; }); L.k = 0; }
    const deep = this.on && !this.dawn && Math.abs(d.v) < .05 && !d.goal && !d.rail; if (this.lead || !deep || m.lead || m.chat || m.mode !== 'roam' || m.yg || m.idle < 5 || w.trip.busy || !this.rb.root.visible) return;
    const N = this.lead = { k: 0, f: 0, t: 0, foot: m.J.leg.map(f => [...f.foot]) }, u = (m.J.R.uaL[1] + m.J.R.thL[1]) / 2; m.to = null; N.fn = dt => {
      const go = this.on && !(this.dawn && this.up > 5) && Math.abs(d.v) < .05 && !d.goal && !d.rail && !w.finger, o = this.den(); N.t += dt; m.v = 0; N.k = clamp(N.k + (go ? dt / 1.7 : N.f > 0 ? 0 : -dt / .7), 0, 1); N.f = clamp(N.f + (go && N.k >= 1 ? dt / .7 : go ? 0 : -dt / .45), 0, 1); const k = N.k * N.k * (3 - 2 * N.k);
      m.g.rotation.set(0, m.yaw, 0); m.J.leg.forEach((f, i) => { const g = N.foot[i]; f.foot = [g[0] * (1 + (f.hind ? .4 : 0) * k), g[1], g[2] + (f.hind ? .4 : .62) * u * k]; }); m.J.move(dt, 0, { stand: 1, low: 2.45 * k, down: .5 * k }); m.o.m.visible = N.f < 1; o.fade.value = 1 - N.f; const G = o.group; G.visible = N.f > 0; if (G.visible) { G.position.copy(m.p); G.rotation.y = m.yaw + Math.PI / 2; o.tick(dt, w.t || N.t); }
      if (!go && N.k <= 0) { m.lead = null; m.idle = 0; m.wait = 1.5; } return N.k > 0 && N.k < 1 || N.f > 0 && N.f < 1 ? true : 2;
    }; m.lead = N;
  }
  tick(dt) {
    this.dog(dt); const h = this.hour, deep = h >= DARK || h < DAWN, b = this.cock; if (!this.on) { if (deep) this.start(this.first === undefined); this.first = 1; if (!this.on) return; }
    if (deep) this.dawn = 0; else if (!this.dawn) { this.dawn = 1; this.up = 0; if (b?.s === 'down') b.a.crow = 3.4; }
    if (this.dawn) { this.up += dt; this.L.forEach((q, i) => { q.up = h >= q.h ? 3 + i * .9 : 1e9; }); if (this.L.every(q => q.s === 'up') && !(b?.a.crow > 0)) { this.on = false; if (this.stone) this.stone.visible = false; } }
    if (b?.at && this.stone?.visible) { const [x, z] = this.xz(b); this.stone.position.set(x, this.rb.W.floor(x, z) + .1, z); }
  }
}

export class RoadBook {
  constructor(w, on) {
    this.w = w; this.on = on; this.been = new Set(); this.R = realmNew(); this.root = new T.Group(); this.root.scale.setScalar(K); w.scene.add(this.root); const a = this.R.a; a.hK.value = 0; a.sp.value.set(.2, .22, .26); this.R.l.sat.value = .95; this.R.z.b.value.set(1, 1, 1);
    const me = this; this.W = { road: true, acts: [], scene: this.root, hots: [], spots: [], boxes: [], perch: [], flags: [], cast: [], trail: [], trees: null, t: 0, up: 0, P: {}, room: [9e3, 9001, 9e3, 9001], door: [9e3, 9e3], hero: { p: new T.Vector3(), v: 0, y: 0 }, S() { }, text(k, m) { m.visible = false; }, hot(g, key, fn) { this.hots.push({ g, key, fn }); }, floor: (x, z) => w.day.up(x * K, z * K) / K, blocked: (x, z, r) => !w.free(x * K, z * K, r * K) || w.day.onHill(x * K, z * K, r * K) || me.inScene(x, z, r), anywhere(h) { const q = h && h.r ? h : me.anchor || { x: 0, z: 0, r: 4 }, a = span(0, 6.283), r = Math.sqrt(Math.random()) * q.r; return [q.x + Math.cos(a) * r, q.z + Math.sin(a) * r]; }, story() { return null; }, ride() { return null; }, riding: () => false, off() { }, rainHere() { }, fishOut() { }, ringAt() { }, toll() { this.bv = 3; } };
    this.W.hot = this.W.hot.bind(this.W); Object.defineProperty(this.W, 'maru', { get: () => w.maru }); this.W.taken = (k, m) => w.taken(k, m); this.W.busy = () => w.trip.busy || !w.d || !!w.d.goal || !!w.d.rail; this.W.carNear = m => Math.hypot(m.p.x - w.d.x, m.p.z - w.d.z) < 6 && Math.abs(w.d.v) < 1; this.sets = []; this.folk = [];
    const old = this.old = trip.was('road'); trip.keep('road', () => this.ready ? this.note() : undefined); if (old?.where) this.where = old.where; else { const s = Math.random() > .5 ? 1 : -1; this.where = [[s * span(3.9, 5.2), span(-3, 3)], ...[-8, -13, -19, -25, -31, 9, -10].map((z, i) => [z, Math.random()]).sort((a, b) => a[1] - b[1]).map(([z], i) => [(i % 2 ? s : -s) * span(4.4, 9 + i % 3 * 2), z + span(-2, 2)])]; } // 誰在哪裡：每次進來重新排，第一個在附近
  }
  // 重開後都還在原處：記得是哪幾個場景、哪幾隻、各自站在哪裡、誰在車上（位置從家算起，單位是路上的）
  note() { const w = this.w, m = p => w.mark(p.x * K, p.z * K), one_ = a => [...(out(a) || a.sit ? m(a.anc) : m(a.p || a.g.position)), a.cab ? 'cab' : a.pal?.mode === 'ride' ? a.pal.seat : 0]; return { where: this.where, sc: this.sets.map(s => s.k), who: this.folk.filter(f => f.k !== 'rooster').map(f => [f.k, m(f.anc), f.A.map(one_)]), roo: this.folk.filter(f => f.k === 'rooster').map(f => [m(f.anc), f.A.map(one_)])[0] }; }
  recall(k, q) { if (!q) return null; const w = this.w, D = w.day, [x, z] = w.spot(q); return Number.isFinite(x + z) && w.free(x, z, .35) && !D.onHill(x, z, .3) && !D.wet(x, z, .3) && !this.inScene(x / K, z / K, .3) ? [x, z] : null; }
  resume(A, L) { // 每一隻回到剛才站的地方；剛才在車上的，直接坐回去
    if (L) A.forEach((a, i) => { const q = L[i]; if (!q) return; const p = this.recall(a.key, q); if (p && a.put && !a.at) { a.put(p[0] / K, p[1] / K); a.wait = 2; } if (!q[2]) return; if (q[2] === 'cab') { const c = { J: a.J, g: a.g, key: a.key, a }, h = this.W.hots.find(h => h.g === a.g); if (a.J?.w && fits(a.J.k) && this.w.cab.board(c)) { c.t = .999; a.cab = c; if (h) { a.hot = h; h.cab = 1; h.s0 = h.s; h.s = { x: .5, y: .5, z: .5 }; } } } else if (a.pal && SEATS[q[2]] && !this.w.taken(q[2], a.pal)) a.pal.sitOn(q[2], .02); });
  }
  inScene(x, z, r) { for (const s of this.sets) if (Math.hypot(s.x / K - x, s.z / K - z) < s.r + r + .2) return true; return false; }
  // 一樣一樣慢慢放上去，不要讓畫面頓
  async fill(breath, on = () => { }) {
    await Promise.all([load('books/skins.json'), load('beast/beast.json'), load('real/real.json')]); this.w.cab ||= new Cab(this.w); on(.3); await breath(); const met = mem.get(), now = Date.now(), D = this.w.day; inside(this.R, () => materials()); const ask = new URLSearchParams(location.search).get('scene')?.split(',') || [], O = this.old, was = !!O?.sc && !ask.length, sc = was ? O.sc.filter(k => k !== 'zoo').filter((k, i) => ONE[k] && !SETS[k]?.rest && i < D.slots.length && (!BIG[k] || !i && D.slots[0]?.big)) : ask.concat(rare(this.pool(), met)).filter((k, i, L) => L.indexOf(k) === i && ONE[k]).filter((k, i, L) => !BIG[k] || D.slots[0]?.big && !L.slice(0, i).some(q => BIG[q])).slice(0, Math.min(D.slots.length, 3 + (Math.random() > .5 ? 1 : 0))); { const i = sc.indexOf('zoo'); if (i >= 0) sc.splice(i, 1); } if (!was) { const i = sc.findIndex(k => BIG[k]); if (i > 0) sc.unshift(...sc.splice(i, 1)); } if (!was) { const i = sc.indexOf('dino'); if (i >= 0) { const f = q => Math.abs(q.x - D.cx(q.z)), j = sc.reduce((b, k, n) => BIG[k] ? b : f(D.slots[n]) > f(D.slots[b]) || BIG[sc[b]] ? n : b, i);[sc[i], sc[j]] = [sc[j], sc[i]]; } } if (D.zooAt) sc.push('zoo'); /* 動物世界的門不抽籤，每一趟都在同一個地方 */ // 恐龍天黑才有，放最遠那塊
    if (sc.some(k => DREAM.includes(k))) await load('beast/dream.json'); { const bad = await ensure(sc); for (const k of bad) sc.splice(sc.indexOf(k), 1); }
    for (let i = 0; i < sc.length; i++) { this.sets.push(this.raise(sc[i], PLACE(D, sc[i], i))); on(.3 + .3 * (i + 1) / sc.length); await breath(); }
    const W0 = O?.who && O.who.filter(q => WHO.includes(q[0]) && Array.isArray(q[1])), wq = new URLSearchParams(location.search).get('who')?.split(',').filter(k => WHO.includes(k)), who = wq?.length ? wq : W0 ? W0.map(q => q[0]) : rare(WHO.filter(k => !(k === 'kitten' && sc.includes('shed')) && !(k === 'horse' && sc.includes('tinsea')) && !(k === 'mouse' && sc.includes('roofmouse')) && (!sc.includes('bakery') || !['me', 'smith', 'keeper', 'shorts'].includes(k))), met).slice(0, 5 + (Math.random() > .5 ? 1 : 0)), z0 = D.nowZ ?? 1.2; if (!W0 && !wq && !who.some(k => SMALL[k])) who[who.length - 1] = rare(Object.keys(SMALL), met)[0]; // 至少有一隻拎得動的
    for (let i = 0; i < who.length; i++) { const k = who[i], h = this.recall(k, W0?.[i][1]) || this.spotFor(i, z0); this.anchor = { x: h[0] / K, z: h[1] / K, r: k === 'horse' || k === 'runner' || k === 'scooter' ? 7 : 3.4 }; if (k === 'mouse') this.W.perch = [0, 1, 2].map(q => [this.anchor.x + span(-1.5, 1.5), 0, this.anchor.z + span(-1.5, 1.5)]); const n = this.W.cast.length, m = this.W.hots.length; this.W.hero.p.set(this.anchor.x, 0, this.anchor.z); inside(this.R, () => CAST[k](this.W, N[k])); const A = this.W.cast.slice(n); A.forEach(a => { a.key ||= k; a.kind = k; a.anc = this.anchor; if ('home' in a || a.go) a.home = this.anchor; a.far?.(true, false); if (a.go && !a.at) { a.put(...a.place()); a.pop = 0; } if (k === 'mount' || k === 'seaman') { a.at = null; a.put(...a.place()); a.step = Object.getPrototypeOf(a).step.bind(a); } if (SMALL[k]) { const p = new Pal(this, a, k); this.w.pals.push(p); a.pal = p; } if (k === 'sparrow') a.spot = () => { const q = a.anc; return new T.Vector3(q.x + span(-3, 3), .06, q.z + span(-3, 3)); }; if (k === 'sparrow') a.perch = 1; }); if (k === 'sparrow') A[0].p.set(this.anchor.x, .06, this.anchor.z); this.W.hots.slice(m).forEach(h => { h.s = SMALL[k] ? { x: .6, y: .6, z: .6 } : k === 'horse' || k === 'mount' || k === 'seaman' || k === 'scooter' ? { x: 1.8, y: 1.5, z: 1.8 } : { x: .8, y: 1.3, z: .8 }; }); if (k === 'kitten') A.forEach((a, i) => { a.pal.white = i === A.length - 1; }); this.folk.push({ k, A, anc: this.anchor, hots: this.W.hots.slice(m) }); this.resume(A, W0?.[i][2]); await breath(); }
    if (USE.rooster && !sc.includes('studio')) { const h = this.recall('rooster', O?.roo?.[0]) || this.spotFor(7, z0); this.anchor = { x: h[0] / K, z: h[1] / K, r: 2.6 }; const n = this.W.hots.length, a = inside(this.R, () => rooster(this.W, Walker)); a.kind = 'rooster'; a.anc = a.home = this.anchor; a.put(...a.place()); { const p = new Pal(this, a, 'x-cock'); this.w.pals.push(p); a.pal = p; } /* 按住就能抓上查理（主編 2026-12-26「陳志明可以抓上查理嗎」） */ this.folk.push({ k: 'rooster', A: [a], anc: this.anchor, hots: this.W.hots.slice(n) }); this.W.hots.slice(n).forEach(q => { q.s = { x: .8, y: .8, z: .8 }; }); this.resume([a], O?.roo?.[1]); await breath(); } // 餐桌那個場景已經有雞的時候，路上就沒有
    this.side = new Roadside(this, K); inside(this.R, () => this.side.fill()); await breath(); inside(this.R, () => this.side.path()); await breath(); inside(this.R, () => this.side.waters()); await breath(); if (this.side.trail) { this.w.maru?.ready3?.(); await breath(); }
    who.concat(sc).forEach(k => { met[k] = now; }); mem.set(met); this.old = null; this.zz = new Night(this); this.zz.tick(0); this.ready = true; stage.draw(); if (!ask.length) await this.restock(breath);
  }
  pool() { const D = this.w.day, h = nowHour(), dusk = h >= 17.7 || h < 5.8; return Object.keys(ONE).filter(k => k !== 'zoo' && !SETS[k]?.rest && ((k !== 'dino' || dusk) && USE[k] !== false && ((DREAM.includes(k) || (SETS[k]?.skin || []).every(raw)) && !['store', 'ufo', 'hut'].includes(k) || D.slots.length > 2))); } // 這一趟可以抽的
  raise(k, q) { // 蓋一個場景，放在 q
    const W = this.W, S = { k, x: q.x, z: q.z, r: ONE[k][3], up: 0, ...grab(W, () => inside(this.R, () => one(W, k, q.x / K, q.z / K))) }, e = Math.min(2.6, ONE[k][3]) * K * 1.5; S.hots.forEach(h => { h.s = h.g.userData.tap || { x: h.key === 'note' || h.key === 'tape' ? .8 : e, y: 1.6, z: e }; }); if (k === 'zoo') S.hots.forEach(h => { h.own = 1; h.fn = () => { this.gate(S); return null; }; }); if (k === 'monster') { S.m = W.monster; S.hots.forEach(h => { h.own = 1; h.fn = () => { this.gulp(S); }; }); } S.L.forEach(g => { g.userData.y0 = g.position.y; g.userData.sc = g.scale.x; g.scale.setScalar(.001); }); W.boxes.length = 0; S.boxes = []; hold(k); this.been.delete(k); this.been.add(k); return S;
  }
  // ── 繞一圈，場景會換：一個場景落到最遠的那一邊、看不到的時候，換成備著的。一圈換一個，換進來的都是這一趟沒來過的，來過的收乾淨 ──
  fresh(slow) { // 下一個蓋誰：沒來過的先，全部都來過了才從頭。slow：0 在開車，1 停著，2 讀取畫面蓋著
    const met = mem.get(), B = this.bench, got = k => this.sets.some(s => s.k === k) || B.some(s => s.k === k), line = this.folk.some(f => ['me', 'smith', 'keeper', 'shorts'].includes(f.k)), big = this.w.day.slots[0]?.big; const all = this.pool().filter(k => !BENCH.not.includes(k) && !got(k) && !(k === 'bakery' && line) && !(BIG[k] && (!big || B.some(s => BIG[s.k])))); if (!all.some(k => !this.been.has(k))) this.been = new Set(); const ok = k => (slow > 1 || !BENCH.cover.includes(k)) && (slow || !BENCH.halt.includes(k)), L = rare(all.filter(k => !this.been.has(k) && ok(k)), met); return L.length || !(this.credit >= 1.9) ? L : [...this.been].filter(k => all.includes(k) && ok(k)); /* 一直開都不停、好蓋的都來過了：從最早來過的再來 */
  }
  async fetch(k) { if (DREAM.includes(k)) await load('beast/dream.json'); return (await ensure([k])).length > 0; }
  drop(s) { stow(s.L, [this.w.scene]); s.L.length = 0; letgo(s.k); } // 不會再用到了：顯示卡和記憶體都還掉
  bye(s) { const g = stowing(s.L, [this.w.scene]); return () => { if (!g.next().done) return true; s.L.length = 0; letgo(s.k); }; } // 一樣，分好幾格收
  async restock(breath) { // 讀取畫面還蓋著的時候：先蓋好一兩個備著
    if (stage.soft || !this.ready || new URLSearchParams(location.search).get('scene')) return; const w = this.w, W = this.W, B = this.bench ||= []; ahead(); this.yard ||= new Yard({ scene: w.scene, cam: w.camera, wrap: f => inside(this.R, f), next: p => B.length < BENCH.n ? this.fresh(p)[0] : null, get: async k => { pace.nap = () => new Promise(r => requestAnimationFrame(r)); try { return await this.fetch(k); } finally { pace.nap = null; } }, build: k => { const s = this.raise(k, { x: w.cam.x, z: w.cam.z }); tuck(W, s); return s; }, done: s => { B.push(s); }, drop: k => { letgo(k); } }); this.yard.finish();
    let n = 0; for (const k of this.fresh(2)) { if (B.length + (this.yard.s ? 1 : 0) >= BENCH.n || n++ > 4 || !stage.hold) break; try { if (await this.fetch(k)) continue; const s = this.raise(k, { x: w.cam.x, z: w.cam.z }); Object.assign(s, heft(s.L)); if (!s.big) { for (const g of s.L) await soak(w.scene, w.camera, () => { }, g); B.push(s); } tuck(W, s); s.big ? this.drop(s) : stow(s.L, [w.scene]); } catch (e) { console.error(e); } await breath(); }
  }
  work(dt) { // 每一格蓋一點：開車的時候 2 毫秒，停著 5，在讀文章 8；畫面本來就吃力的時候少做一點
    const y = this.yard, w = this.w; if (!y || stage.hold || w.over || w.trip.busy || w.eaten || this.eat || this.load) return; const still = Math.abs(w.d.v) < .05 && !w.d.goal && !w.d.rail && !w.finger, read = stage.close || stage.lazy; y.step(read ? 8 : (still ? 5 : 2) * (dt > .024 ? .5 : 1), still || read ? 1 : 0);
  }
  shown(x, z, r) { const c = this.w.camera; if (this.w.hi > 0) return true; FR.setFromProjectionMatrix(PM.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse)); BS.center.set(x, 1, z); BS.radius = r; return FR.intersectsSphere(BS); }
  turn(s, i, cx, cz, PX, PZ) { // s 剛搬到另一邊，離鏡頭最遠
    const w = this.w, B = this.bench, F = this.sets.filter(q => q.k !== 'zoo' && (q.met || q === s)); if (!B?.length || s.k === 'zoo' || !s.met || this.load || (this.credit || 0) < 1 || w.over || w.hi || w.focus || w.trip.busy || w.eaten || this.eat || stage.close || this.kept || this.credit < 1.9 && F.filter(q => (q.at || 0) < (s.at || 0)).length >= F.length / 2) return; /* 剛換來的先留著；等太久沒得換就不挑了 */ const j = B.findIndex(n => !BIG[n.k] || !i && w.day.slots[0]?.big); if (j < 0) return;
    const n = B[j], q = PLACE(w.day, n.k, i), x = q.x + PX * Math.round((cx - q.x) / PX), z = q.z + PZ * Math.round((cz - q.z) / PZ), R = Math.max(s.r, n.r) * K + 2; if (this.shown(s.x, s.z, R) || this.shown(x, z, R)) return;
    const W = this.W, put = a => { if (!out(a) && a.put) { a.put(...a.place()); a.wait = 1; } }; B.splice(j, 1); evict(s, put); tuck(W, s); if (this.nearH && s.hots.includes(this.nearH)) { this.nearH = null; this.on.near(null); }
    untuck(W, n); this.slide(n, x - n.x, z - n.z); n.up = n.dn = 0; n.met = 0; n.at = this.nth = (this.nth || 0) + 1; n.L.forEach(g => { g.visible = false; g.scale.setScalar(.001); }); this.sets[i] = n; this.credit -= 1; this.load = { s: n, J: [this.bye(s), () => { this.load.J.push(...lots(n.L, w.scene, w.camera)); }] }; /* 舊的先從顯示卡收掉，再送新的 */ for (const f of this.folk) for (const a of f.A) { const p = a.p || a.g.position; if (Math.hypot(p.x * K - x, p.z * K - z) < R) put(a); } const m = mem.get(); m[n.k] = Date.now(); mem.set(m);
  }
  feed(now) { // 新來的一小份一小份送上顯示卡；now：要看全圖了，一次送完
    const q = this.load; if (!q) return; q.now = now; if (!go(q)) return; this.load = null; if (now) q.s.up = 1;
  }
  spotFor(i, z0) { const w = this.w, D = w.day, P = this.where[i % 8]; for (let n = 0; n < 40; n++) { const x = P[0] + span(-1.4, 1.4) * (1 + n * .12), z = z0 + P[1] + span(-2, 2) * (1 + n * .12); if (w.free(x, z, .7) && !D.onHill(x, z, .7) && !D.wet(x, z, .7) && !this.inScene(x / K, z / K, .6)) return [x, z]; } return [P[0], z0 + P[1]]; }
  settle(D, keep) { // 換日子：場景和角色搬到新的一天
    if (keep) { const P = D.PZ, C = this.w.cam; this.side?.settle(true); this.sets.forEach((s, i) => { const q = PLACE(D, s.k, i), x = q.x + 42 * Math.round((C.x - q.x) / 42), z = q.z + P * Math.round((C.z - 6.5 - q.z) / P); this.slide(s, x - s.x, z - s.z); }); return; } if (!this.sets.length && !this.folk.length) return; this.side?.settle(false); const z0 = D.nowZ ?? 1.2; this.sets.forEach((s, i) => { const q = PLACE(D, s.k, i), dx = (q.x - s.x) / K, dz = (q.z - s.z) / K; s.L.forEach(g => { g.position.x += dx; g.position.z += dz; }); s.spots.forEach(p => { p.x += dx; p.z += dz; }); s.x = q.x; s.z = q.z; }); this.folk.forEach((f, i) => { const h = this.spotFor(i, z0); f.A.forEach(a => { if (out(a)) return; if (f.k === 'mouse') this.W.perch = [0, 1, 2].map(() => [h[0] / K + span(-1.5, 1.5), 0, h[1] / K + span(-1.5, 1.5)]); a.anc.x = h[0] / K; a.anc.z = h[1] / K; if (a.home) a.home = a.anc; if (a.sit) a.leave?.(); if (a.put) a.put(...a.place()); else if (a.p) a.p.set(a.anc.x, a.p.y, a.anc.z); }); this.zz?.moved(f); });
  }
  shift(a, b) { this.side?.shift(a, b); this.sets.forEach(s => this.slide(s, a, b)); const mv = p => { if (Array.isArray(p)) { p[0] += a / K; p[1] += b / K; } else if (p) { p.x += a / K; p.z += b / K; } }; this.folk.forEach(f => { mv(f.anc); f.A.forEach(a => { if (a.sit || out(a)) return; mv(a.p); mv(a.to); a.via?.forEach(mv); }); }); this.W.trail = []; }
  slide(s, a, b) { s.L.forEach(g => { g.position.x += a / K; g.position.z += b / K; }); s.spots.forEach(p => { p.x += a / K; p.z += b / K; }); s.x += a; s.z += b; }
  place(cx, cz, PX, PZ) { // 地是一圈：離太遠的搬到另一邊。人在畫面外才搬，搬過去在原來的地方附近重新走出來
    this.side?.place(cx, cz, PX, PZ);
    const o = (x, c, P) => P * Math.round((c - x) / P); this.sets.forEach((s, i) => { const a = o(s.x, cx, PX), b = o(s.z, cz, PZ); if (a || b) { this.slide(s, a, b); this.turn(s, i, cx, cz, PX, PZ); } });
    for (const f of this.folk) { const a = o(f.anc.x * K, cx, PX), b = o(f.anc.z * K, cz, PZ); if (!a && !b || f.A.some(q => !q.sit && !out(q) && this.w.seen(q.p.x * K, q.p.z * K))) continue; f.anc.x += a / K; f.anc.z += b / K; if (f.k === 'mouse') this.W.perch.forEach(p => { p[0] += a / K; p[2] += b / K; }); f.A.forEach(q => { if (q.sit || out(q)) return; if (q.home && q.home !== f.anc) { const c = o(q.home.x * K, f.anc.x * K, PX), e = o(q.home.z * K, f.anc.z * K, PZ); q.home.x += c / K; q.home.z += e / K; } if (q.put) q.put(...q.place()); else if (q.p) q.p.set(f.anc.x, q.p.y, f.anc.z); }); this.zz?.moved(f); }
  }
  get away() { return this.folk.map(f => f.k); } // 正在路上的，島上遇不到
  take(pal) { const a = pal.a, f = this.folk.find(q => q.A.includes(a)); pal.gone = true; pal.g.removeFromParent(); this.w.pals.splice(this.w.pals.indexOf(pal), 1); const H = this.W.hots.findIndex(h => h.g === a.g); if (H >= 0) this.W.hots.splice(H, 1); f.A.splice(f.A.indexOf(a), 1); if (!f.A.length) this.folk.splice(this.folk.indexOf(f), 1); } // 載回島上了
  // ── 上車、下車（主編 2026-12-25「體型允許的都能上查理」）：查理停在旁邊，點一下牠就走過來擠進去；在車上的再點一下就下車。坐滿了就留在路邊 ──
  actor(g) { for (const f of this.folk) for (const a of f.A) if (a.g === g && a.J?.w && fits(a.J.k)) return a; return null; }
  hail(a, h) {
    const w = this.w, d = w.d, C = w.cab; if (!C) return; if (a.cab) { if (!w.trip.busy) { a.bye = 1; if (Math.abs(d.v) > .05 || d.goal || d.rail) { w.finger = null; d.stop(); } } return; }
    if (a.come || w.trip.busy || Math.abs(d.v) > 1.5 || Math.hypot(a.p.x * K - d.x, a.p.z * K - d.z) > 5.4) return; const T_ = C.seatFor(a.J.k); if (!T_) return; if (a.sit) a.leave(); if (a.going) { a.going.busy = null; a.going = null; } a.come = { t: 0, side: T_.side }; a.hot = h; this.walkUp(a);
  }
  door(a) { const d = this.w.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw), x = d.x - s * .1, z = d.z - c * .1, l = (a.p.x * K - x) * c - (a.p.z * K - z) * s, m = l < 0 ? -1 : 1; return [(x + c * 1.35 * m) / K, (z - s * 1.35 * m) / K]; } // 從牠站的那一邊上車
  walkUp(a) { const [x, z] = this.door(a); a.to = [x, z]; a.end = {}; a.via = []; a.stuck = 0; a.run = 1.7; a.wait = 9; }
  coming(a, dt) { // 走過來的路上；車開走就算了
    const w = this.w, d = w.d, q = a.come, r = Math.hypot(a.p.x * K - d.x, a.p.z * K - d.z); q.t += dt; if (Math.abs(d.v) > 2 || r > 7 || w.trip.busy) { a.come = null; a.run = 1; a.to = null; a.wait = 2; return; } const [x, z] = this.door(a), e = Math.hypot(x - a.p.x, z - a.p.z); if (e > .45 && q.t < 5 && a.to) return; a.come = null; a.run = 1; a.to = null; const c = { J: a.J, g: a.g, key: a.key, a }; if (w.cab.board(c)) { a.cab = c; if (a.hot) { a.hot.cab = 1; a.hot.s0 = a.hot.s; a.hot.s = { x: .5, y: .5, z: .5 }; } }
  }
  getOff(a) { // 跳回路邊，待在附近
    const w = this.w, d = w.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw), m = w.cab.side(a.cab); let b = null; for (const [l, f] of [[1.55, -.1], [1.6, -1], [1.6, .8], [-1.55, -.1], [-1.6, -1], [-1.6, .8]]) { const x = d.x + c * l * m + s * f, z = d.z - s * l * m + c * f; if (w.free(x, z, .3)) { b = [x, z]; break; } b ||= [x, z]; } a.bye = 0; const [x, z] = b; a.cab.J.hold = a.J.w.hold; w.cab.leave(a.cab, this.root, [x / K, w.day.up(x, z) / K, z / K], a.size, () => this.landed(a, Math.atan2(x - d.x, z - d.z)));
  }
  landed(a, yaw) { a.cab = null; if (a.hot) { a.hot.cab = 0; a.hot.s = a.hot.s0; } a.yaw = yaw; a.v = 0; a.to = null; a.via = null; a.wait = 5; a.stuck = 0; a.pop = 1; a.bigW = 1; a.y = a.p.y; a.k = 'stand'; const f = this.folk.find(q => q.A.includes(a)), h = { x: a.p.x, z: a.p.z, r: 3.4 }; if (f && f.A.every(q => q === a || out(q))) { Object.assign(f.anc, h); a.home = f.anc; } else a.home = h; }
  gone(a) { const f = this.folk.find(q => q.A.includes(a)); const H = this.W.hots.findIndex(h => h.g === a.g); if (H >= 0) this.W.hots.splice(H, 1); this.W.cast.splice(this.W.cast.indexOf(a), 1); a.g.removeFromParent(); if (f) { f.A.splice(f.A.indexOf(a), 1); if (!f.A.length) this.folk.splice(this.folk.indexOf(f), 1); } } // 在書世界下車了，路上就不再有牠
  tick(dt) {
    this.zz?.tick(dt); for (const f of this.folk) for (const a of f.A) { if (a.come) this.coming(a, dt); else if (a.bye && a.cab?.st === 'in' && Math.abs(this.w.d.v) < .4) this.getOff(a); }
    this.feed(this.w.over); this.credit = Math.min(2, (this.credit || 0) + Math.min(1, Math.abs(this.w.d.v) * dt) * (Math.abs(Math.sin(this.w.d.yaw)) / 42 + Math.abs(Math.cos(this.w.d.yaw)) / this.w.day.PZ)); this.work(dt); // 開了一圈，才再換下一個
    if (!this.root.visible) return false; const W = this.W, w = this.w, d = w.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw), sp = Math.abs(d.v); W.t += dt; W.hero.p.set(d.x / K, 0, d.z / K); W.hero.v = d.v; W.now = { lit: w.lit, night: this.night || 0, car: d, px: stage.close?.px || stage.w / (w.wide || w.fitW * w.dist * w.cam.k), eye: this.eat?.k > .1 }; if (!W.trail[0] || Math.hypot(W.trail[0].x - d.x / K, W.trail[0].z - d.z / K) > .2) { W.trail.unshift({ x: (d.x - s * 2.6) / K, z: (d.z - c * 2.6) / K }); W.trail.length = Math.min(60, W.trail.length); }
    const see = (x, z, r) => w.hi > .02 || Math.abs(x - w.cam.x) < w.halfW + r && z - w.cam.z > -27 - r && z - w.cam.z < 17 + r; let live = false; // 沒看到的不用動
    for (const f of this.folk) for (const a of f.A) { if (a.cab) { if (a.bye) live = true; continue; } if (a.pal) { if (a.pal.mode === 'roam') this.shy(a, d, s, c, sp, dt); continue; } const q = a.p || a.g.position, x = q.x * K, z = q.z * K, v = see(x, z, 3); if (a.g.visible !== v && !a.sit) a.g.visible = v; if (!v) continue; live = true; if (!a.sit && !a.come) this.shy(a, d, s, c, sp, dt); if (this.hush && !a.come) keep(a); a.step(dt); }
    for (const S of this.sets) { const dx = S.x - d.x, dz = S.z - d.z, l = Math.abs(dx * c - dz * s), f = Math.abs(dx * s + dz * c), R = S.r * K, on = see(S.x, S.z, 5) && this.load?.s !== S, near = this.eat?.S === S ? 0 : sp <= .2 && !(S.dn > .01) ? 0 : SOLID[S.k] ? this.bump(S, d, s, c) : S.dn > .01 || sp > .2 ? clamp(1 - (Math.hypot(Math.max(0, l - .7), Math.max(0, f - 1.7)) - R * .72) / 1.2, 0, 1) : 0, hid = Math.max(near, w.hides?.(S.x, S.z, R * .6) || 0); S.dn = damp(S.dn || 0, hid, hid > (S.dn || 0) ? 9 : 2.2, dt); S.up = damp(S.up, on || S.up > .02 ? 1 : 0, 3.2, dt); if (S.up > .6 && w.hi < .02) S.met = 1; const k = S.up * (1 - S.dn); S.L.forEach(g => { g.visible = on; g.position.y = g.userData.y0 - S.dn * 5.2 * Math.min(1, S.r / 2.4); g.scale.setScalar(Math.max(.001, g.userData.sc * S.up)); }); if (on) live = true; } // 開到場景裡，場景自己沉下去，過了再上來
    if (this.side?.tick(dt, see)) live = true; if (this.eat || this.mouths(d)) { this.eating(dt); live = true; }
    this.things(dt); if ((this.ap = (this.ap || 0) - dt) < 0) { this.ap = .2; this.approach(d); } if (this.shine(dt)) live = true; const L = this.R.l, g = this.nearH; this.glow = damp(this.glow || 0, g ? 1 : 0, 4, dt); if (g) { this.at(g, V); L.lP.value[1].set(V.x + .6, V.y + 2.2, V.z + 1.2, 5.5); } const q = this.glow * (this.night > .5 ? 2.4 : .9); L.lC.value[1].set(q, q * .88, q * .66); return live;
  }
  shy(a, d, s, c, sp, dt) { // 車過來就往旁邊讓，不會被撞到
    const p = a.p, x = p.x * K - d.x, z = p.z * K - d.z, l = x * c - z * s, f = x * s + z * c, r = .95 + (a.r || .35) * .5; if (Math.abs(f) > 2.3 + sp * .5 || Math.abs(l) > r || f * Math.sign(d.v || 1) < -2.2) return; const q = l < 0 ? -1 : 1, hard = Math.abs(f) < 2.1, m = (r - Math.abs(l)) * q * Math.min(1, (hard ? 16 : 5) * dt) * (sp > .3 || hard ? 1 : 0); if (hard || sp > .3) this.zz?.stir(a, 5); p.x += c * m / K; p.z -= s * m / K; if (sp > 1) { a.to = null; a.wait = Math.min(a.wait ?? 1, 1); }
  }
  boards(h) { return !!h.cab || this.folk.some(f => f.A.some(a => a.come && a.hot === h)); } // 正要上車、已經在車上
  hold(g, on) { this.hush = on; const a = this.kept = on ? this.W.cast.find(a => a.g === g) || null : null; for (const f of this.folk) for (const q of f.A) if (q.far && (q === a || q.fine)) { q.fine = q === a; q.far(!q.fine, q.fine); } } // 讀牠那篇的時候，牠換成近看的樣子；大家先待在原地，不會走到鏡頭前面
  at(h, v) { h.g.getWorldPosition(v); if (v.y < .05) v.y = Math.min(1, (h.s?.y || 1) * .4); return v; }
  approach(d) { let best = null, bd = 1e9; if (!this.w.trip.busy && !this.w.focus && this.ready) for (const h of this.W.hots) { if (!h.g.parent || h.g.visible === false || !h.key || h.pal || h.cab) continue; this.at(h, V); const r = Math.min(2.6, Math.max(h.s?.x || 0, h.s?.z || 0) * .5), e = Math.hypot(V.x - d.x, V.z - d.z) - r; if (e < 3.1 && e < bd) { bd = e; best = h; } } if (best !== this.nearH) { this.nearH = best; this.on.near(best?.key || null); if (best) this.nod(best, .1); }
    let s = null, sd = 3.5; if (!best && !this.w.trip.busy && !this.w.focus) for (const q of this.w.day.spots) { const e = q.born ? Math.hypot(q.pos.x - d.x, q.pos.z - d.z) : 9; if (e < sd) { sd = e; s = q; } } this.nearS = s; }
  // 走近的那一樣亮起來（land-kit.js 的 Halo）
  setOf(h) { return this.sets.find(s => s.hots?.includes(h)); }
  nod(h, a) { const S = this.setOf(h), A = this.folk.some(f => f.A.some(q => q.g === h.g && (q.cab || q.pal || q.sit))); if (!A) (this.halo ||= new Halo(this.w.scene)).bob(S ? S.L : [h.g], a); if (this.halo && this.nearH === h && a > .12) this.halo.hit = 1; }
  flash(x, z) { const s = this.w.day.spots.find(q => Math.hypot(q.pos.x - x, q.pos.z - z) < .1); if (s) this.fl = { s, t: 2 }; } // 第一次示範點到的那一樣（coach.js）
  shine(dt) { const w = this.w, F = this.fl?.t > 0 && (this.fl.t -= dt) ? this.fl.s : null, h = F ? null : this.nearH, s = F || this.nearS, S = h && this.setOf(h); let q = null; if (w.trip.busy || w.focus || this.eat) q = null; else if (S) { if (S.up > .6 && !(S.dn > .25)) q = { id: S, x: S.x, z: S.z + .15, r: Math.min(4.4, S.r) * K * 1.5 + .5 }; } else if (h?.g.parent) { this.at(h, V); q = { id: h, x: V.x, z: V.z, r: clamp(Math.max(h.s?.x || .8, h.s?.z || .8) * .5 * K + .45, .7, 3.4) }; } else if (s) q = { id: s, x: s.pos.x, z: s.pos.z, r: 1.75 }; if (q) { q.y = w.day.up(q.x, q.z) + .035; q.rz = q.r * .94; } return (this.halo ||= new Halo(w.scene)).tick(dt, q, this.night || 0); }
  pick(px, py) { // 點到誰
    if (!this.ready || this.w.trip.busy) return null; let best = null, bd = 1e9; const w = this.w, u = stage.w / (w.wide || w.fitW * w.dist * w.cam.k); for (const h of this.W.hots) { if (!h.g.parent || !h.g.visible || h.quiet && !(h === this.nearH && w.rest)) continue; /* 石頭路、野溪、海：停在旁邊、正亮著的時候才點得開，平常點那裡是開車 */ this.at(h, V); V.project(w.camera); const x = (V.x + 1) / 2 * stage.w, y = (1 - V.y) / 2 * stage.h, r = Math.max(h.cab ? 15 : 24, Math.min(1.7, Math.max(h.s?.x || 0, h.s?.y || 0, h.s?.z || 0) * .5) * u * .9), e = Math.hypot(px - x, py - y) / r, f = e + (h.g.userData.under ? 1 : 0); if (e < 1 && f < bd) { bd = f; best = h; } } return best;
  }
  touch(h) { const a = this.actor(h.g), own = !!h.own || !!a?.cab, k = h.fn?.(); this.on.say(typeof k === 'string' ? k : h.key, h, own); this.nod(h, .16); /* own：點了有自己的事（進動物世界、被怪獸吃掉、下車），文章就不搶著打開 */ for (const f of this.folk) for (const q of f.A) if (q.g === h.g) this.zz?.stir(q, 25); if (a) this.hail(a, h); }
  things(dt) { const W = this.W, t = W.t; for (const a of W.acts) { const p = a.g.getWorldPosition(V); if (Math.abs(p.x - this.w.cam.x) < this.w.halfW + 4 && Math.abs(p.z - this.w.cam.z) < 27) a.f(dt, t); } W.windU && (W.windU.value += dt); W.sw?.forEach(s => s.step(dt)); W.ks?.forEach(s => s.step(dt)); if (W.tvm) W.tvm.uniforms.t.value += dt; if (W.leds) W.leds.rotation.y = t * .5; if (W.birdhead) { W.nod = Math.max(0, (W.nod || 0) - dt * .8); W.birdhead.rotation.x = Math.sin(W.nod * Math.PI * 4) * .1 * W.nod; } if (W.sub) { W.bass = Math.max(0, (W.bass || 0) - dt * .22); const h = Math.max(0, Math.sin(t * 13)); W.sub.scale.setScalar(1 + h * (.01 + W.bass * .05)); } if (W.br) { W.crack = Math.max(0, (W.crack || 0) - dt * .8); W.br.children[0] && (W.br.children[0].scale.y = 1 - Math.sin(W.crack * Math.PI) * .22); }
    if (W.tape) { W.tw = Math.max(0, (W.tw || 0) - dt * .7); const p = W.tape.geometry.attributes.position, b = W.tp, k = .5 + W.tw * 2.4; for (let i = 0; i < p.count; i++) { const x = b[i * 3], y = b[i * 3 + 1], u = 1 - (x / 2.85) ** 2; p.array[i * 3 + 1] = y - .14 * u + Math.sin(x * 3 + t * 5) * .03 * k * u; p.array[i * 3 + 2] = Math.sin(x * 2.2 - t * 4.4) * .13 * k * u; } p.needsUpdate = true; } }
  bump(S, d, s, c) { let e = 9; for (const q of [1.25, 0, -1.2]) { const x = (d.x + s * q - S.x) / K, z = (d.z + c * q - S.z) / K; for (const [a, b, f, g] of SOLID[S.k]) e = Math.min(e, Math.hypot(Math.max(0, a - x, x - b), Math.max(0, f - z, z - g))); } return clamp(1 - (e * K - .66) / .5, 0, 1); }
  lift(x, z) { // 場景的路面比外面高一點；怪獸的舌頭再高一點
    let h = 0; for (const S of this.sets) { if (S.k !== 'years' && S.k !== 'monster') continue; const a = (x - S.x) / K, b = (z - S.z) / K, k = K * S.up * (1 - (S.dn || 0)); if (S.k === 'years') { const e = Math.pow(Math.abs(a) / 7.1, 5) + Math.pow(Math.abs(b) / 3.1, 5); if (e < 1.1) h = Math.max(h, .1 * k * clamp((1.05 - e) * 6, 0, 1)); } else if (Math.abs(a) < 1.9 && b < 8.1 && b > -5.75) h = Math.max(h, k * (.045 * clamp(Math.min(8.1 - b, b + 5.75) * 4, 0, 1) + .1 * clamp((3.7 - b) / .8, 0, 1))); } return h;
  }
  // ── 粉紅色的怪獸：開進嘴裡，待一下，再輕輕吐回街上（主編 2026-12-26「吐出來」「他最後還是沒有吃他」）──
  // ── 動物園的門：開進去就到那座園子（land-zoo.js 的 enter），繞一圈出來，停在門口 ──
  gate(S, now) {
    const w = this.w, d = w.d; if (this.eat || w.eaten || w.trip.busy || w.walk || w.focus || !this.ready || S.up < .9 || w.holding) return; if (!now) return w.route([S.x, S.z + K * 5.4, Math.PI], () => this.gate(S, 1)); const x = d.x - S.x, z = d.z - S.z, n = 24, P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [S.x + x * (1 - smooth(0, .5, u)), S.z + z + (-.5 * K - z) * u]; });
    w.lift(); w.line = null; this.zoo = S; w.eaten = { zoo: 1 }; d.follow(new Path([{ pts: P, dir: 1 }]), 1 + (z / K + .5) * .3, () => this.on.say('x-zoo>zoo')); w.maru?.mode === 'roam' && (w.maru.wait = 3);
  }
  toZoo() { const S = this.sets.find(q => q.k === 'zoo'); if (!S) return; this.zoo = S; this.w.eaten = { zoo: 1 }; } // 從小冊直接過去：回來時一樣停在門口
  outZoo() { const S = this.zoo, w = this.w; if (!S) return; this.zoo = null; w.d.put(S.x, S.z + K * 6, 0); w.eaten = null; w.trackCut(); w.snap(); }
  mouths(d) { // 自己開到嘴巴前面也算
    if (this.eat || this.w.eaten || !this.ready || this.w.trip.busy || this.w.walk || this.w.focus || this.w.line != null || d.v < .4 || Math.cos(d.yaw) > -.8) return false; const Z = this.sets.find(q => q.k === 'zoo'); if (Z && Z.up > .9 && Z.dn < .2) { const x = (d.x - Z.x) / K, z = (d.z - Z.z) / K; if (Math.abs(x) < 1.1 && z > 1.3 && z < 3.8) { this.gate(Z, 1); return false; } } const S = this.sets.find(q => q.k === 'monster'); if (!S || S.up < .9 || S.dn > .2) return false; const x = (d.x - S.x) / K, z = (d.z - S.z) / K; if (Math.abs(x) > 1.1 || z < 3.2 || z > 5.4) return false; this.gulp(S, 1); return !!this.eat;
  }
  gulp(S, now) {
    const w = this.w, d = w.d; if (this.eat || w.trip.busy || w.walk || w.focus || !this.ready || S.up < .9 || w.holding) return; const E = this.eat = { S, st: 'come', t: 0, k: 0 }, go = () => { if (this.eat !== E) return; const x = (d.x - S.x) / K, z = (d.z - S.z) / K, n = 30, P = Array.from({ length: n + 1 }, (_, i) => { const u = i / n; return [S.x + K * x * (1 - smooth(0, .4, u)), S.z + K * (z + (IN - z) * u)]; }); w.lift(); w.line = null; w.eaten = E; E.st = 'go'; E.t = 0; d.follow(new Path([{ pts: P, dir: 1 }]), 1.3 + (z - IN) * .42, () => { E.st = 'in'; E.t = 0; }); };
    now ? go() : w.route([S.x, S.z + K * OUT, Math.PI], go);
  }
  eating(dt) {
    const E = this.eat, w = this.w, d = w.d, S = E.S, f = S.m.f ||= { open: 0, puff: 0, shut: 0, in: 0 }; E.t += dt; const z = (d.z - S.z) / K, to = (a, b, r) => { f[a] = damp(f[a], b, r, dt); };
    if (E.st === 'come') { if (!d.rail) { this.eat = null; return; } } // 半路改去別的地方
    to('open', E.st === 'go' || E.st === 'spit' || E.st === 'come' && z < 9 ? 1 : E.st === 'in' || E.st === 'puff' ? .45 : 0, 5); to('in', E.st === 'in' || E.st === 'puff' ? 1 : 0, E.st === 'in' ? 1.6 : 6); to('puff', E.st === 'puff' ? 1 : 0, E.st === 'puff' ? 6 : 11); to('shut', E.st === 'puff' ? 1 : E.st === 'in' ? .55 : 0, 5);
    if (E.st === 'in' && E.t > 3.9) { E.st = 'puff'; E.t = 0; const m = w.maru; if (m?.mode === 'roam') { m.to = [S.x + K * 2.6, S.z + K * 6.4]; m.wait = 3; } }
    if (E.st === 'puff' && E.t > .75) { E.st = 'spit'; E.t = 0; w.sway.vp -= .7; }
    if (E.st === 'spit') { const A = .62, B = .8, t = E.t; d.v = 0; d.x = S.x; if (t < A) { const u = t / A; d.z = S.z + K * (IN + (LIP - IN) * u * u * (1.6 - .6 * u)); w.air = 0; d.yaw = Math.PI; } else { const u = Math.min(1, (t - A) / B), q = u * u * (3 - 2 * u); d.z = S.z + K * (LIP + (OUT - .6 - LIP) * (1 - (1 - u) ** 2)); w.air = 3 * .85 * u * (1 - u); d.yaw = Math.PI * (1 + q); if (d.yaw > Math.PI) d.yaw -= Math.PI * 2; if (u >= 1) { d.put(S.x, d.z, 0); w.air = 0; w.eaten = null; w.trackCut(); w.sway.vp += 1.1; this.side?.ring(d.x, d.z, .25); E.st = 'out'; E.t = 0; } } }
    if (E.st === 'out' && (E.t > 1.1 || w.finger || d.busy)) E.k2 = 1;
  }
  eatCam(cam, tgt, dt) { // 鏡頭：查理開到嘴前就跟到車後面放低，停在嘴巴外面看進去；吐出來的時候往後退
    const E = this.eat, S = E.S, d = this.w.d, z = (d.z - S.z) / K, on = E.st === 'come' || E.k2 ? 0 : 1; E.k = clamp(E.k + (on ? dt / 1.5 : -dt / 1.2), 0, 1); const e = E.k * E.k * (3 - 2 * E.k), F = this.w.scene.fog; if (!on && E.k <= 0 && E.k2) { this.eat = null; this.w.trip.lake.group.visible = true; cam.near = 1; cam.fov = 24; cam.updateProjectionMatrix(); return; } if (!e) return;
    const back = E.st === 'spit' || E.st === 'out' ? 1 : 0; E.b = damp(E.b || 0, back, 3.2, dt); E.z = damp(E.z ?? z + 5, Math.max(6.1, Math.min(z + 6.4, 10)), 2.4, dt); const cz = S.z + K * (E.z + E.b * 5.2), cy = K * (1.55 + E.b * 1.7), wide = Math.min(1, cam.aspect / .5);
    V.set(S.x + K * .25 * Math.sin(E.t * .5) * (1 - E.b), cy, cz); cam.position.lerp(V, e); V.set(S.x - K * .5 * E.b, K * (1.35 + E.b * .15), S.z + K * (1.5 + E.b * .8)); tgt.lerp(V, e); cam.lookAt(tgt); cam.near = 1 + (.08 - 1) * e; cam.fov = 24 + ((52 - 10 * Math.min(1, Math.max(0, cam.aspect - .5))) - 24) * e; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); F.color.copy(this.w.scene.background); { const l = cam.position.distanceTo(tgt); F.near = l + 9 + (1 - e) * 60; F.far = l + 30 + (1 - e) * 120; this.w.trip.lake.group.visible = e < .5; }
  }
  light(night, S, kv) { this.night = night; const l = this.R.l; l.amb.value = 1 + night * .25; this.R.z.b.value.set(1, 1, 1); }
  sink(y) { this.root.scale.set(K, K * y, K); this.root.visible = y > .02; }
}
