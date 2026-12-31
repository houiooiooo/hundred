// 「今天」：從早到晚的一條路，和路外面的地。按住地上，查理就往那邊開；開法在 drive.js，天色在 taipei.js，丸丸在 maru.js。
import * as T from '../vendor/three.js';
import { stage, damp, lerp, clamp, back } from './stage.js';
import { Charlie } from './charlie.js';
import { parts } from './things.js';
import { dance } from './plants.js';
import { meshOf, Kit, mats } from './kit.js';
import { paper } from './press.js';
import { framed } from './photos.js';
import { hourOf, today } from './store.js';
import { Drive, plan, wrap, Path as Lane } from './drive.js';
import { shade, nowHour } from './taipei.js';
import { Maru, SEATS } from './maru.js';
import { Trip, Book, veiled } from './bridge.js';
import * as mound from './hall-hill.js';
import { trip } from './fog.js';

const SKY = [ // 時刻、地面、陽光色、陽光強度、天光、地光、天光強度、路燈
  [0, '#1f2838', '#9db4e6', 1.15, '#7288b8', '#3a4154', 1.5, 1],
  [5.2, '#2b3247', '#a8b4dc', 1.1, '#7d8bb6', '#454357', 1.5, 1],
  [6.4, '#cfb0a4', '#ffb583', 1.9, '#e9cdc4', '#a98b7e', 1.5, .35],
  [7.6, '#efdcc3', '#ffdba6', 2.4, '#fff3e2', '#d5bf9f', 1.6, 0],
  [10, '#f3eadb', '#fff0d4', 2.6, '#ffffff', '#dccbb0', 1.6, 0],
  [13, '#f5f2ed', '#fff9ee', 2.6, '#ffffff', '#ddd2c0', 1.65, 0],
  [15.6, '#f2e2c8', '#ffdfa6', 2.6, '#fff4df', '#d9c19b', 1.55, 0],
  [17.1, '#e6b48a', '#ff9d58', 2.3, '#ffd7b4', '#b98a68', 1.35, .3],
  [18.1, '#87789a', '#d995a8', 1.4, '#a99bc4', '#6a5a72', 1.4, .85],
  [19.6, '#2f3a56', '#9fb2e2', 1.2, '#7f93c4', '#40465e', 1.5, 1],
  [24, '#1f2838', '#9db4e6', 1.15, '#7288b8', '#3a4154', 1.5, 1],
].map(r => [r[0], new T.Color(r[1]), new T.Color(r[2]), r[3], new T.Color(r[4]), new T.Color(r[5]), r[6], r[7]]);

export function skyAt(h, out = {}) {
  h = clamp(h, 0, 24); let i = 1; while (i < SKY.length - 1 && SKY[i][0] < h) i++;
  const a = SKY[i - 1], b = SKY[i], t = clamp((h - a[0]) / (b[0] - a[0]), 0, 1);
  out.bg = (out.bg || new T.Color()).copy(a[1]).lerp(b[1], t); out.sun = (out.sun || new T.Color()).copy(a[2]).lerp(b[2], t); out.sunI = lerp(a[3], b[3], t);
  out.up = (out.up || new T.Color()).copy(a[4]).lerp(b[4], t); out.down = (out.down || new T.Color()).copy(a[5]).lerp(b[5], t); out.hemi = lerp(a[6], b[6], t); out.lamp = lerp(a[7], b[7], t);
  return out;
}
const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

const radial = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t = new T.CanvasTexture(c); return t; }; })();
const beam = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); for (let y = 0; y < 256; y++) { const f = y / 255, w = 14 + f * 50, a = (1 - f) ** 1.6 * .9 * Math.min(1, f * 12); const g = x.createLinearGradient(64 - w, 0, 64 + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(64 - w, y, w * 2, 1); } t = new T.CanvasTexture(c); t.flipY = false; return t; }; })();

const numTex = new Map();
function hourTexture(n) {
  if (!numTex.has(n)) { const c = document.createElement('canvas'); c.width = 192; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '600 104px "Cormorant Garamond","Noto Serif TC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(n, 96, 70); const t = new T.CanvasTexture(c); t.anisotropy = 4; numTex.set(n, t); }
  return numTex.get(n);
}

// 地是一整圈：從右邊開出去就從左邊回來，從晚上那頭開過去就是早上。每樣東西都擺在離鏡頭最近的那一份，所以接縫看不到
const PX = 42, LO = -25, AHEAD = 6.5, off1 = (x, c, P) => P * Math.round((c - x) / P), gap = (a, b, P) => { const d = a - b; return d - P * Math.round(d / P); };
function wordTexture(n) {
  if (!numTex.has(n)) { const c = document.createElement('canvas'); c.width = 384; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '600 78px "Noto Serif TC","Noto Serif CJK TC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const q = Math.min(1, 370 / x.measureText(n).width); x.translate(192, 66); x.scale(q, 1); x.fillText(n, 0, 0); const t = new T.CanvasTexture(c); t.anisotropy = 4; numTex.set(n, t); }
  return numTex.get(n);
}
// ── 每次進來重新排（主編 2026-12-26「我覺得都不該固定。除了美術館、家、書橋」）：野溪、看海、石頭路三塊一組，再一塊大的、幾塊小的，連樹和草都重撒。同一趟裡換日子、出去再回來，都還在原來的地方 ──
const WAS = trip.was('deal'), DEAL = new URLSearchParams(location.search).get('deal') || WAS?.id || String(Math.random()), SEEN = WAS?.S || {}; let LAST = SEEN[WAS?.d] || null, lastD = WAS?.d, dealN = 0; trip.keep('deal', () => lastD && { id: DEAL, d: lastD, S: SEEN }); // 重開後照同一次的排法
function deal(D, last, keep, look) {
  const P = D.PZ, K = D.lake, E = D.end, rnd = () => hash(DEAL + 'q' + dealN++), box = (x, z, hx, hz, o) => ({ x, z, hx, hz, ...o }), hit = (a, b, m) => Math.abs(gap(a.x, b.x, PX)) < a.hx + b.hx + m && Math.abs(gap(a.z, b.z, P)) < a.hz + b.hz + m, wet = look.water && !stage.soft, h = D.hallAt;
  const fix = [...(K.hx ? [box(K.x, (K.z0 + K.z1) / 2, K.hx + 1.6, (K.z1 - K.z0) / 2 + 1.6), box(K.x, K.z1 + 3.4, 4.6, 3.8)] : []), box(D.cx(E + 1.5) - 1.4, E + 4, 3.6, 2.6), ...(D.zooAt ? [box(D.zooAt.x, D.zooAt.z + .4, 4.9, 5.1)] : []), ...(D.denAt ? [box(D.denAt.x, D.denAt.z + .5, 2.6, 3)] : []), ...(D.plazaAt ? [box(D.plazaAt.x, D.plazaAt.z + .5, 3.3, 3.2)] : [])]; // 書橋、橋口、家、動物世界的門
  const ok = (q, L, road, m) => [-1, -.5, 0, .5, 1].every(s => Math.abs(gap(q.x, D.cx(q.z + s * q.hz), PX)) >= q.hx + road) && !(h && Math.hypot(Math.max(0, Math.abs(gap(q.x, h.x, PX)) - q.hx), Math.max(0, Math.abs(gap(q.z, h.z, P)) - q.hz) * 1.35) < 8.6) && !fix.some(o => hit(q, o, 0)) && !D.spots.some(p => hit(q, { x: p.pos.x, z: p.pos.z, hx: p.r, hz: p.r }, .3)) && !L.some(o => hit(q, o, m));
  const kept = { slots: [] }; // 換了日子路長不一樣：放得下的都留在原來的地方（從家算起），放不下的才另外找地方
  for (const l of [SEEN[D.date], last]) { if (!l || kept.ok) continue; const abs = keep && l.P === P && l.E === E, mv = q => q && { ...q, z: abs ? q.z : E + gap(q.z, l.E, l.P) }, L = [], put = q => q && ok(q, L, 1.6, -.2) && L.push(q), w = [l.trail, l.creek, l.sea].map(mv), W = !!wet && w.every(Boolean) && w.every(put); if (!W) L.length = 0; const S = l.slots.map(mv).map(q => put(q) ? q : null); const o = { E, P, same: abs, slots: S }; if (W) [o.trail, o.creek, o.sea] = w; if (W === !!wet && S.every(Boolean)) return Object.assign(o, { ok: 1 }); if (!kept.L || L.length > kept.L.length) Object.assign(kept, { L, W, w, slots: S, b: l.slots[0]?.big }); }
  const n = 4; let best = null, bs = -1; for (let t = 0; t < (best ? 60 : 260) && bs < n + 1; t++) { const L = t < 20 && kept.L ? [...kept.L] : [], o = { E, P, same: false, slots: [] }, at = (hx, hz, k) => box((rnd() - .5) * PX, LO + rnd() * P, hx, hz, k);
    if (wet && t < 20 && kept.W) [o.trail, o.creek, o.sea] = kept.w; else if (wet) { let g = null; for (let i = 0; i < 60 && !g; i++) { const c = at(3.4, 8); if (!ok(c, L, 2.2, .6)) continue; const W = [[6.3, 5.9, 'sea'], [5.5, 4.9, 'creek']], G = [c]; if (rnd() > .5) W.reverse(); for (const [hx, hz, k] of W) { let f = null; for (let j = 0; j < 26 && !f; j++) { const v = Math.floor(rnd() * 4), s = v & 1 ? 1 : -1, q = v < 2 ? box(c.x + (rnd() - .5) * 5, c.z + s * (8.5 + hz + rnd() * 2), hx, hz) : box(c.x + s * (4 + hx + rnd() * 1.5), c.z + (rnd() - .5) * 9, hx, hz); if (ok(q, [...L, ...G], 2.2, .4)) f = q; } if (!f) break; o[k] = f; G.push(f); } if (G.length === 3) g = G; } if (!g) continue; o.trail = g[0]; L.push(...g); }
    if (t < 20 && kept.L) { o.slots = kept.slots.map((k, j) => { if (k) return k; for (let i = 0; i < 200; i++) { const g = j === 0 && kept.b, q = g ? at(5.6, 5.5, { r: 5.6, big: 1 }) : at(3.5, 3.3, { r: 4.4 }); if (ok(q, L, 2, .7)) { L.push(q); return q; } } return null; }); if (o.slots.some(q => !q)) continue; bs = n + 1; best = o; break; }
    if (!stage.soft) for (let i = 0; i < 70; i++) { const q = at(5.6, 5.5, { r: 5.6, big: 1 }); if (ok(q, L, 2, .7)) { o.slots.push(q); L.push(q); break; } } // 大的場景（怪獸的街、貓年）只放得進這塊
    for (let i = 0; i < 260 && o.slots.length < n; i++) { const q = at(3.5, 3.3, { r: 4.4 }); if (ok(q, L, 1.9, 1.1) && !o.slots.some(p => Math.hypot(gap(p.x, q.x, PX), gap(p.z, q.z, P)) < 9)) { o.slots.push(q); L.push(q); } }
    const s = o.slots.length + (o.slots[0]?.big ? 1 : 0); if (s > bs) { bs = s; best = o; } }
  return best || { E, P, same: false, slots: [] };
}
class DayRoad { // 一天的路
  constructor(date, events, { ghosts = [], nowIndex = null, keep = false, look = {}, dry = false } = {}) { this.look_ = look;
    this.date = date; this.root = new T.Group(); this.props = new T.Group(); this.root.add(this.props); this.spots = []; const seed = hash(date) * 20;
    const all = [...events.map(e => ({ e })), ...ghosts.map(e => ({ e, ghost: true }))]; this.tiles = [];
    { let z = 5.5; all.forEach(({ e }, i) => { z += i ? 3.05 + (e.kind.length > 1 ? .55 : 0) : 0; }); this.end = z + (all.length ? 7 : 6); const P = this.PZ = Math.ceil(Math.max(this.end + 39, 60) / 1.5) * 1.5, w = q => Math.max(1, Math.round(q * P / 6.28318)) * 6.283185307 / P, a = w(.17), b = w(.071); this.cx = z => .7 * Math.sin(z * a + seed) + .35 * Math.sin(z * b + seed * 2); } // 一圈多長；路的彎也要接得起來
    let z = 5.5, side = hash(date + 's') > .5 ? 1 : -1, lastHour = null, h0 = null;
    this.hours = [[0, 6.6]];
    all.forEach(({ e, ghost }, i) => {
      const kinds = e.kind.slice(0, 4), big = kinds.length > 1 ? .5 : 0;
      z += i ? 3.05 + big * 1.1 : 0;
      const h = hourOf(e) ?? h0 ?? 9; const hh = Math.max(h, h0 ?? 0); h0 = hh;
      const spot = { e, ghost, z, side, i, h: hh, pop: 0, born: false, g: new T.Group() };
      const x = this.cx(z) + side * (2.62 + big * .3);
      spot.pos = new T.Vector3(x, 0, z); spot.g.position.copy(spot.pos); spot.g.scale.setScalar(.0001);
      this.dress(spot, kinds, ghost); this.props.add(spot.g); this.spots.push(spot); this.hours.push([z, hh]);
      const H = Math.floor(hh); if (look.sign === 'sec') { if (e.sec && e.art) { this.paintHour(e.sec, z - 1.35, 1); (this.signs ??= []).push(z - 1.35); } } else if (e.at && H !== lastHour) { lastHour = H; this.paintHour(String(H).padStart(2, '0'), z - 1.3); }
      side = -side;
    });
    this.nowIndex = nowIndex;
    this.nowZ = nowIndex != null && this.spots[nowIndex] ? this.spots[nowIndex].z + .6 : null;
    this.hours[0] = [0, Math.max(0, (this.hours[1]?.[1] ?? 9) - .6)];
    this.hours.push([this.end + 3, Math.max(h0 ?? 21, 21.5)]);
    this.obs = []; this.spots.forEach(p => { if (p.coins) this.obs.push({ x: p.pos.x + p.coins.position.x, z: p.pos.z + p.coins.position.z, r: .3, m: p.coins, spot: p }); this.obs.push(p.ob = { x: p.pos.x, z: p.pos.z, r: p.r > 1.5 ? 1.2 : .72, m: p.holder, spot: p }); this.tile(p.g, this.obs.filter(o => o.spot === p), (a, b) => { p.pos.x += a; p.pos.z += b; }); }); this.lake = stage.soft ? { x: 1e9, hx: 0, z0: 1e9, z1: 1e9 } : { x: 12.8, hx: 5.4, z0: this.end - 22.4, z1: this.end + 3.2 }; if (stage.soft) this.pool = []; else { const K = this.lake; this.pool = []; for (let z = K.z0 + 2.4; z < K.z1 - .6; z += 2.6) for (const s of [-1, 1]) this.pool.push({ x: K.x + s * (K.hx - 2.7), z: Math.min(z, K.z1 - 2.9), r: 2.8 }); this.tiles.push({ x: K.x, z: (K.z0 + K.z1) / 2, f: (a, b) => { K.x += a; K.z0 += b; K.z1 += b; this.pool.forEach(o => { o.x += a; o.z += b; }); this.onLake?.(); } }); } if (look.water && !stage.soft) this.lake.slim = .72; if (look.hall && !stage.soft) { const q = this.lake, z = q.z0 - (this.PZ - q.z1 + q.z0) / 2; this.hallAt = { x: this.cx(z) - PX / 2, z, r: mound.SIZE.w + 1 }; }
    if (!stage.soft) { const z = LO + ((this.end + 10.6 - LO) % this.PZ + this.PZ) % this.PZ; this.plazaAt = { x: this.cx(z) - 5.3, z, r: 3.0, hx: 3.1, hz: 2.7 }; } // 丸之屋廣場（主編 2026-12-31：「丸之屋下方」）：從家往前一點點，跟家同一邊，固定在那裡
    if (!stage.soft) { const z = LO + ((this.end + 14.5 - LO) % this.PZ + this.PZ) % this.PZ; this.denAt = { x: this.cx(z) + 4.5, z, r: 2.5, hx: 2.5, hz: 2.3 }; } // 一千個名字的貓窩（主編 2026-12-31）：從家往前開一小段，路的右邊，固定在那裡
    if (look.hall && !stage.soft) { const z = LO + ((this.end + 33.5 - LO) % this.PZ + this.PZ) % this.PZ; this.zooAt = { x: this.cx(z) - 6.7, z, r: 4.4, hx: 4.8, hz: 4.6 }; this.tiles.push({ x: this.zooAt.x, z, f: () => { } }); } // 動物世界的門（主編 2026-12-27：「可以在大地圖有個固定位置，跟書世界一樣」）：從家往前開一小段，路的左邊
    { const L = deal(this, LAST, keep, look); if (!dry) { LAST = SEEN[date] = L; lastD = date; } /* dry：等日記的時候先鋪的空路，不算數 */ this.same = L.same; this.slots = L.slots; if (L.trail) { this.creek = L.creek; this.sea = L.sea; if (look.trail) this.trail = L.trail; } }
    this.home(); this.den(); this.plaza(); this.hall(); this.road(); this.scenery(seed);
  }
  dress(spot, kinds, ghost) {
    const n = kinds.length, P = n === 1 ? [[0, 0, 1.2]] : n === 2 ? [[-.62, -.22, 1.02], [.66, .34, 1.02]] : n === 3 ? [[-.72, -.36, .95], [.74, -.12, .95], [-.06, .78, .95]] : [[-.76, -.5, .9], [.72, -.42, .9], [-.62, .74, .9], [.74, .82, .9]];
    const holder = new T.Group(); spot.holder = holder; spot.g.add(holder);
    kinds.forEach((k, i) => { const m = k === 'press' ? paper(spot.e.press) : k === 'photo' ? framed(spot.e.photo) : k === 'frame' ? framed(spot.e.pic) : meshOf(parts(k), { ghost }); m.position.set(P[i][0], 0, P[i][1]); m.scale.setScalar(P[i][2]); m.rotation.y = -spot.side * .32 + (hash(spot.e.id + k) - .5) * .35; m.userData.k = k; holder.add(m); });
    const r = n > 1 ? 1.75 : 1.28, disc = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: ghost ? .28 : .3, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = .008; spot.g.add(disc); spot.disc = disc;
    const hit = new T.Mesh(new T.CylinderGeometry(r, r, 2, 10), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .8; hit.userData.spot = spot; spot.g.add(hit); spot.hit = hit; spot.r = r;
    if (spot.e.in || spot.e.out) { const c = new T.Group(); c.userData.coins = true; [['coinIn', spot.e.in], ['coinOut', spot.e.out]].forEach(([k, v], j) => { if (v) this.coins(c, k, v, j); }); c.position.set(-spot.side * (r - .1), 0, r * .55); spot.g.add(c); spot.coins = c; }
  }
  coins(g, kind, v, j) { // 體積跟金額成正比
    const s = clamp(Math.cbrt(v) / 28, .1, 1.25), layers = Math.max(1, Math.round(s * 9)), R = .32 + s * .3;
    for (let i = 0; i < layers; i++) { const m = meshOf(parts(kind)); m.scale.set(R * 1.5, 1.1, R * 1.5); m.position.set((hash(v + 'a' + i) - .5) * .15 + j * .8, i * .118, (hash(v + 'b' + i) - .5) * .15); g.add(m); }
  }
  paintHour(txt, z, w) { // 路面上的字：時刻，或這一段是哪一欄
    const m = new T.Mesh(w ? new T.PlaneGeometry(1.95, .65) : new T.PlaneGeometry(1.35, .9), new T.MeshBasicMaterial({ map: w ? wordTexture(txt) : hourTexture(txt), transparent: true, opacity: .85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(this.cx(z), .022, z); m.renderOrder = 1; this.root.add(m); this.tile(m); (this.paintM ??= []).push(m.material);
  }
  tile(o, obs = [], f) { this.tiles.push({ x: o.position.x, z: o.position.z, o, f: (a, b) => { o.position.x += a; o.position.z += b; obs.forEach(q => { q.x += a; q.z += b; }); f?.(a, b); } }); }
  place(cx, cz, wob) { // 每一格看一遍：離鏡頭超過半圈的，搬到另一邊
    const P = this.PZ; cz -= AHEAD; for (const t of this.tiles) { const a = off1(t.x, cx, PX), b = off1(t.z, cz, P); if (!a && !b) continue; t.x += a; t.z += b; t.f(a, b); const w = t.o && wob?.get(t.o); if (w?.b) { w.b[0] += a; w.b[1] += b; } } this.rg.position.set(PX * Math.round(cx / PX), 0, P * Math.floor((cz + AHEAD - LO) / P));
  }
  canon(z) { return LO + ((z - LO) % this.PZ + this.PZ) % this.PZ; }
  road() {
    const W = 1.08, N = Math.ceil((this.PZ + 150) / .5), pos = [], idx = [], dash = new T.InstancedMesh(new T.PlaneGeometry(.07, .62), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 }), Math.ceil(N / 3)), o = new T.Object3D(); let d = 0;
    for (let i = 0; i <= N; i++) { const z = LO - 75 + i * .5, x = this.cx(z); pos.push(x - W, .01, z, x + W, .01, z); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } if (i % 3 === 0 && d < dash.count && !this.signs?.some(q => Math.abs(gap(q, z, this.PZ)) < .62)) { o.position.set(x, .016, z); o.rotation.set(-Math.PI / 2, 0, Math.atan2(this.cx(z + .2) - this.cx(z - .2), .4)); o.updateMatrix(); dash.setMatrixAt(d++, o.matrix); } }
    dash.count = d; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.roadM = new T.MeshStandardMaterial({ color: '#8f8b86', roughness: 1 }); const m = new T.Mesh(g, this.roadM); m.receiveShadow = true; m.frustumCulled = dash.frustumCulled = false; this.rg = new T.Group(); this.rg.add(m, dash); this.root.add(this.rg); this.dashM = dash.material;
  }
  home() { // 一天的盡頭：丸之屋，查理的車位在旁邊
    const g = new T.Group(), h = meshOf(parts('house')), t = dance(); const man = this.look_.gate === 'torso', w = meshOf(parts(man ? 'torso' : 'dumbbell')); w.position.set(man ? -.62 : -.5, 0, 1.95); w.scale.setScalar(man ? .82 : .8); w.rotation.y = man ? .25 : -.35; g.add(w); h.scale.setScalar(1.75); t.position.set(-1.72, 0, 1.2); t.rotation.y = .2; g.add(h, t); // 門口的蝴蝶之舞（主編 2026-12-24，原本這裡是一棵樹）
    const z = this.end + 3.4; g.position.set(this.cx(this.end + 1.5) - 2.8, 0, z + .5); this.root.add(g); this.homeG = g;
    const hit = new T.Mesh(new T.BoxGeometry(3, 2.3, 2.3), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.15; hit.userData.home = true; g.add(hit); this.homeHit = hit;
    const gy = new T.Mesh(man ? new T.BoxGeometry(1.1, 1.7, 1.1) : new T.BoxGeometry(1.5, 1, 1.2), new T.MeshBasicMaterial({ visible: false })); gy.position.set(-.5, man ? .8 : .4, 1.95); gy.userData.gym = true; g.add(gy); this.gymHit = gy; // 門口那對啞鈴，公開版是人台
    const [x, y] = [g.position.x, g.position.z], O = (a, b, r, o) => this.obs.push({ x: x + a, z: y + b, r, box: true, ...o }); O(-.62, .1, .82); O(.5, .1, .92); O(0, -.35, .9); this.obs.push({ x: x - 1.72, z: y + 1.2, r: .5, m: t, up: g }, { x: x - .5, z: y + 1.95, r: .42, m: w, up: g }); this.yard = { x: x - 1.5, z: y - .9, r: .3 }; this.park = [x + 2.42, y + .75, Math.atan2(this.cx(y + 1.6) - this.cx(y), 1.6)]; this.door = [x + .62, y + 1.7]; this.tile(g, this.obs.slice(-5), (a, b) => { this.park[0] += a; this.park[1] += b; this.door[0] += a; this.door[1] += b; }); // 查理停這裡，車上的從這裡跳下來
  }
  plaza() { // 丸之屋廣場：一間小學校，操場上有狗
    const h = this.plazaAt; if (!h) return; const g = new T.Group(), m = meshOf(parts('plaza')), y = .34; m.scale.setScalar(1.62); m.rotation.y = y; g.add(m); g.position.set(h.x, 0, h.z); this.root.add(g); this.plazaG = g;
    const hit = new T.Mesh(new T.BoxGeometry(4.6, 2.9, 3.8), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.4; hit.userData.plaza = true; g.add(hit); this.plazaHit = hit;
    for (const [a, b, r] of [[-1.5, -.6, .95], [0, -.8, 1.0], [1.3, -1.0, .95], [-1.0, .9, .85], [.9, .5, .95], [0, .2, 1.0]]) this.obs.push({ x: h.x + a, z: h.z + b, r, box: true }); this.plazaDoor = [h.x + 1.55, h.z + 2.35]; this.tile(g, this.obs.slice(-6), (a, b) => { this.plazaDoor[0] += a; this.plazaDoor[1] += b; h.x += a; h.z += b; });
  }
  den() { // 一千個名字的貓窩：屋頂有一對貓耳朵，煙囪是尾巴
    const h = this.denAt; if (!h) return; const g = new T.Group(), m = meshOf(parts('den')), y = -.42; m.scale.setScalar(1.62); m.rotation.y = y; g.add(m); g.position.set(h.x, 0, h.z); this.root.add(g); this.denG = g;
    const hit = new T.Mesh(new T.BoxGeometry(3, 3.4, 2.6), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.7; hit.userData.den = true; g.add(hit); this.denHit = hit;
    for (const [a, b, r] of [[-.72, .1, .8], [.72, -.1, .8], [0, .1, .85]]) this.obs.push({ x: h.x + a, z: h.z + b, r, box: true }); this.denDoor = [h.x - 1.35, h.z + 2.1]; this.tile(g, this.obs.slice(-3), (a, b) => { this.denDoor[0] += a; this.denDoor[1] += b; h.x += a; h.z += b; });
  }
  hall() { // 美術館：馬路和馬路中間那塊空地，正中央一座草丘（主編 2026-12-25：「離主要道路遠一點」「在一塊空地的中央」）。不鋪路、不立牌
    const h = this.hallAt; if (!h) return; const g = new T.Group(); g.add(mound.hill(() => stage.draw())); g.position.set(h.x, 0, h.z); this.root.add(g); this.hallG = g;
    this.hallHit = mound.HIT.map(([x, z, r], i) => { const m = new T.Mesh(new T.CylinderGeometry(r * .8, r, 1.5, 20), new T.MeshBasicMaterial({ visible: false })); m.position.set(x, .75, z); m.userData.hall = i ? 1 : -1; g.add(m); return m; });
    for (const [x, z, r] of mound.OBS) this.obs.push({ x: h.x + x, z: h.z + z, r, box: true }); this.court = [{ x: h.x, z: h.z, r: 11.5 }]; this.tile(g, this.obs.slice(-mound.OBS.length), (a, b) => this.court.forEach(o => { o.x += a; o.z += b; }));
  }
  up(x, z) { const g = this.hallG; return g ? mound.height(gap(x, g.position.x, PX), gap(z, g.position.z, this.PZ)) : 0; } // 那裡的草丘多高
  wet(x, z, r = 0) { return [this.creek, this.sea, this.trail].some(o => o && Math.abs(gap(x, o.x, PX)) < o.hx + r && Math.abs(gap(z, o.z, this.PZ)) < o.hz + r); } // 野溪、海、石頭路那幾塊
  onHill(x, z, r = 0) { const g = this.hallG; return !!g && Math.hypot(gap(x, g.position.x, PX) / (mound.SIZE.w + r + .6), gap(z, g.position.z, this.PZ) / (mound.SIZE.d + r + .6)) < 1; }
  scenery(seed) {
    this.lamps = []; this.pools = []; const nL = 2 * Math.round(this.PZ / 16.8);
    for (let i = 0; i < nL; i++) {
      const z = LO + 4.2 + i * this.PZ / nL, s = z > this.end - 2 && z < this.end + 9 ? 1 : i % 2 ? 1 : -1, x = this.cx(z) + s * 1.42, l = meshOf(parts('lamp')), b = meshOf(parts('bulb')); l.add(b); l.position.set(x, 0, z); l.rotation.y = s > 0 ? Math.PI : 0; this.props.add(l); this.lamps.push(b); (this.posts ??= []).push(l);
      const ob = { x, z, r: .13, m: l }; this.obs.push(ob); this.tile(l, [ob]); const p = new T.Mesh(new T.PlaneGeometry(5.2, 5.2), new T.MeshBasicMaterial({ map: radial(), color: '#ffcf87', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); p.rotation.x = -Math.PI / 2; p.position.set(x - s * .56, .03, z); p.renderOrder = 1; this.root.add(p); this.tile(p); this.pools.push(p.material); (this.poolP ??= []).push(p);
    }
    this.field();
  }
  field() { // 路外面的地：樹、草、石頭。同一種一次畫完，碰到的那一棵才單獨晃
    const K = ['tree', 'bush', 'grass', 'tree2', 'stone', 'grass', 'bush', 'grass'], L = {}, H = (t, i) => hash(DEAL + t + i), P = this.PZ, far = (o, x, z) => Math.hypot(gap(o.x, x, PX), gap(o.z, z, P)), K0 = this.lake, put = (k, x, z, sc, ry) => { if (Math.abs(gap(x, K0.x, PX)) < K0.hx + 1.4 && z > K0.z0 - 1.5 && z < K0.z1 + 5 || [...this.slots, ...(this.plazaAt ? [this.plazaAt, { x: this.plazaAt.x + 1.6, z: this.plazaAt.z + 2.5, r: 1.3 }] : []), ...(this.denAt ? [this.denAt, { x: this.denAt.x - .8, z: this.denAt.z + 2.2, r: 1.2 }] : []), ...(this.zooAt ? [this.zooAt, { x: this.zooAt.x, z: this.zooAt.z + 5.6, r: 2.4 }] : [])].some(q => far(q, x, z) < q.r + .6) || this.trail && Math.abs(gap(x, this.trail.x, PX)) < this.trail.hx + .5 && Math.abs(gap(z, this.trail.z, P)) < this.trail.hz + .4 || [this.creek, this.sea].some(o => o && Math.abs(gap(x, o.x, PX)) < o.hx + .3 && Math.abs(gap(z, o.z, P)) < o.hz + .2)) return; if ([...this.obs, this.yard, ...(this.court || [])].some(o => far(o, x, z) < o.r + (k.startsWith('tree') ? 1.5 : .9))) return; (L[k] ??= []).push({ k, x, z, sc, ry }); };
    for (let z = LO, i = 0; z < LO + P - .8; z += 1.7, i++) { const a = H('t', i), b = H('u', i); if (a < .3) continue; const s = b > .5 ? 1 : -1, k = K[Math.floor(H('k', i) * 7)], x = this.cx(z) + s * (k.startsWith('tree') ? 5.6 + a : 4.7 + a * 1.4); if (this.spots.some(q => Math.hypot(q.pos.x - x, q.pos.z - z) < q.r + .6)) continue; put(k, x, z, .8 + b * .5, a * 6); }
    for (let i = 0, n = Math.round(P * .95); i < n; i++) { const a = H('fa', i), b = H('fb', i), c = H('fc', i), x = (a > .5 ? 1 : -1) * (7 + b * 14), z = LO + c * P, k = K[Math.floor(H('fk', i) * 8)]; put(k, x + this.cx(z) * .5, z, .75 + H('fs', i) * .75, a * 40); }
    const R = { tree: .34, tree2: .4, bush: .42, stone: .3, grass: .3 }, o = new T.Object3D(); for (const id in L) { const q = L[id], k = q[0].k, m = new T.InstancedMesh(parts(k).solid, mats.solid, q.length); m.castShadow = m.receiveShadow = true; m.userData.tall = k.startsWith('tree'); q.forEach((e, i) => { o.position.set(e.x, 0, e.z); o.rotation.set(0, e.ry, 0); o.scale.setScalar(e.sc); o.updateMatrix(); m.setMatrixAt(i, o.matrix); const ob = { x: e.x, z: e.z, r: R[k] * e.sc, soft: k === 'grass', in: { m, i, e } }; this.obs.push(ob); this.tiles.push({ x: e.x, z: e.z, f: (a, b) => { e.x = ob.x += a; e.z = ob.z += b; m.instanceMatrix.array[i * 16 + 12] += a; m.instanceMatrix.array[i * 16 + 14] += b; m.instanceMatrix.needsUpdate = true; } }); }); { const v = new T.InstancedMesh(m.geometry, m.material, q.length); v.castShadow = v.receiveShadow = true; v.frustumCulled = false; v.count = 0; this.props.add(v); (this.wild ??= []).push([m, v]); } } // m 記著每一棵在哪裡，v 只畫這一格看得到的
    // 地上的小點，車子開過去才看得出來在動
    const n = Math.round(PX * P * .13), d = new T.InstancedMesh(new T.CircleGeometry(1, 22).rotateX(-Math.PI / 2), this.dotM = new T.MeshBasicMaterial({ color: '#3a2a14', transparent: true, opacity: .06, depthWrite: false }), n); for (let i = 0; i < n; i++) { const a = H('da', i), b = H('db', i), c = H('dc', i), r = c > .93 ? .35 + a * .7 : .035 + c * .075; o.position.set((a - .5) * PX, .004 + (i % 7) * .0006, LO + b * P); const A = d.instanceMatrix.array, j = i * 16; this.tiles.push({ x: o.position.x, z: o.position.z, f: (a, b) => { A[j + 12] += a; A[j + 14] += b; d.instanceMatrix.needsUpdate = true; } }); o.rotation.set(0, a * 9, 0); o.scale.set(r, 1, r * (.55 + b * .4)); o.updateMatrix(); d.setMatrixAt(i, o.matrix); } d.frustumCulled = false; d.renderOrder = -1; this.root.add(d);
  }
  thin(cam, W) { // 整張地圖的樹和草，只把鏡頭附近的送去畫。畫面外多留一圈，影子才不會少
    FR.setFromProjectionMatrix(M1.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)); if (this.hallG) mound.peep(FR, this.hallG.position); for (const [m, v] of this.wild || []) { const A = m.instanceMatrix.array, B = v.instanceMatrix.array; let n = 0, ch = false; for (let i = 0; i < m.count; i++) { const o = i * 16; BALL.center.set(A[o + 12], 1, A[o + 14]); if (!FR.intersectsSphere(BALL)) continue; const w = n++ * 16, s = W.lowAt && (m.userData.tall || W.lowAt.px) ? 1 - .985 * W.hides(A[o + 12], A[o + 14], .5) : 1; for (let j = 0; j < 16; j++) { const q = j < 11 ? Math.fround(A[o + j] * s) : A[o + j]; if (B[w + j] !== q) { B[w + j] = q; ch = true; } } } v.count = n; v.visible = n > 0; if (ch) v.instanceMatrix.needsUpdate = true; }
  }
  dir(z) { return Math.atan2(this.cx(z + .4) - this.cx(z - .4), .8); }
  hourAt(z) { const H = this.hours; if (z <= H[0][0]) return H[0][1]; for (let i = 1; i < H.length; i++) if (z <= H[i][0]) return lerp(H[i - 1][1], H[i][1], (z - H[i - 1][0]) / (H[i][0] - H[i - 1][0] || 1)); return H[H.length - 1][1]; }
  dispose() { this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material?.map && o.material.map !== radial()) { /* 共用材質不釋放 */ } }); this.root.removeFromParent(); }
}


const fwd = (y, q = 1) => [Math.sin(y) * q, Math.cos(y) * q];
export class WorldView {
  constructor(renderer, cb) {
    this.cb = cb; this.scene = new T.Scene(); this.scene.background = new T.Color('#f5f2ed'); this.camera = new T.PerspectiveCamera(24, 1, 1, 200); this.scene.fog = new T.Fog('#f5f2ed', 1e5, 2e5); // 霧平常在很遠的地方，低頭看的時候才靠過來；一開始就掛著，材質才不用重編
    this.hemi = new T.HemisphereLight('#fff', '#ddd', 1.6); this.sun = new T.DirectionalLight('#fff', 2.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -13, right: 13, top: 16, bottom: -16, near: 1, far: 70 }); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .03;
    this.low = 0; this.pinch = 0; this.dip = { w: 0, a: 0, e: 0, aw: 0, ew: 0, x: 0, z: 0 }; // 低頭看
    this.warm = new T.PointLight('#ffc987', 0, 15, 1.1); this.scene.add(this.hemi, this.sun, this.sun.target, this.warm);
    this.shadowM = new T.ShadowMaterial({ opacity: .2 }); this.ground = new T.Mesh(new T.PlaneGeometry(80, 100), this.shadowM); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.scene.add(this.ground);
    this.car = new Charlie(renderer); this.scene.add(this.car.group); mound.ride.car = this.car; this.carHit = new T.Mesh(new T.BoxGeometry(1.6, 1.4, 3.6), new T.MeshBasicMaterial({ visible: false })); this.carHit.position.y = .6; this.carHit.userData.car = true; this.car.group.add(this.carHit); this.car.group.rotation.order = 'YXZ';
    this.beams = [-1, 1].map(s => { const m = new T.Mesh(new T.PlaneGeometry(2.3, 5.4).translate(0, 0, 0), new T.MeshBasicMaterial({ map: beam(), color: '#ffe7b0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false, fog: false })); m.rotation.set(-Math.PI / 2, 0, Math.PI); m.position.set(s * .42, .035, 4.2); m.renderOrder = 1; this.car.group.add(m); return m; });
    this.head = new T.SpotLight('#ffe9bd', 0, 15, .5, .75, 1.1); this.head.position.set(0, .62, 1.5); this.head.target.position.set(0, .1, 7); this.car.group.add(this.head, this.head.target); // 大燈照得到路邊的東西
    this.v = 0; this.sky = {}; this.mode = 'road'; this.focus = null; this.f = 0; this.orbit = { a: 0, e: 0 }; this.orbitV = 0; this.look = new T.Vector3(); this.ray = new T.Raycaster(); this.showMoney = true; this.xr = 0; this.sheet = 0; this.t = 0; this.sway = { p: 0, r: 0, y: 0, vp: 0, vr: 0, vy: 0 }; this.wob = new Map(); this.cam = { x: 0, z: 0, lx: 0, lz: 0, k: 1 }; this.still = 0; this.lit = new T.Vector3(.4, .8, .5);
    const d = this.d = new Drive(); d.near = (x, z, r) => this.near(x, z, r); this.finger = null; this.tracks(); this.marks(); this.ghost(); this.pals = []; { const c = this.car; for (const m of [c.paint, c.glass, c.chrome, c.dark, c.tail, ...c.headlights.map(h => h.material), c.plateM]) veiled(m); } this.trip = new Trip(this, cb.trip || {}); if (stage.soft) this.trip.book.group.visible = this.trip.lake.group.visible = false;
  }
  // ── 一天 ──
  setDay(date, events, opts = {}, dir = 0) {
    this.level(); if (this.day) this.fold(); const old = this.day, D = this.day = new DayRoad(date, events, { ...opts, look: this.cb.look, keep: !!opts.keep && old?.date === date }); this.scene.add(D.root); this.money(this.showMoney); this.wob.clear(); if (old) old.dispose(); this.trip.place(D.lake); D.onLake = () => this.trip.moved(); this.book?.settle(D, !!opts.keep && D.same); this.focus = null; this.finger = null; const d = this.d;
    if (opts.at) { const [x, z] = this.spot(opts.at); this.line = null; d.put(x, z, opts.at[2]); this.snap(); this.trackCut(); this.placeDog(z); this.hour = null; D.spots.forEach(p => { if (p.i < opts.at[3]) { p.pop = 1; p.born = true; } }); } // 回到原來的地方
    else if (!opts.keep) { const z = D.nowZ ?? 1.2, a = opts.intro && D.nowZ ? Math.max(-9, z - 14) : opts.intro ? -7 : z; this.line = null; d.put(D.cx(a), a, D.dir(a)); this.snap(); this.trackCut(); if (a !== z) d.follow(this.lane(a, z), 1.6, () => { }); this.placeDog(z); this.hour = null; } else if (this.line != null) this.line = clamp(this.line, 0, this.max());
    D.spots.forEach(p => { if (p.z < d.z + (opts.keep ? 11 : 7)) { p.pop = 1; p.born = true; } }); D.place(this.cam.x, this.cam.z, this.wob); stage.draw();
  }
  // ── 重開後回到原地（fog.js 的 trip）：位置從家算起，日記多了幾筆、路變長了也對得上 ──
  mark(x, z) { const D = this.day, r = v => Math.round(v * 100) / 100; return [r(gap(x, 0, PX)), r(gap(z, D.end, D.PZ))]; }
  spot(q) { return this.img(q[0], this.day.end + q[1]); }
  here() { const t = this.trip, K = this.day.lake, d = this.d, on = t.busy; return [...this.mark(on ? K.x : d.x, on ? K.z1 + 2.6 : d.z), on ? 0 : Math.round(d.yaw * 1e3) / 1e3, this.day.spots.filter(p => p.born).length]; } // 在書橋上的，算在橋口
  land() { // 剛好在場景裡、怪獸嘴裡、水裡：放到旁邊最近的空地
    const D = this.day, d = this.d, K = this.day.lake, B = this.book, off = { x: 1e6, z: 1e6, yaw: 0 }, out = (x, z, m) => !(K.hx && Math.abs(gap(x, K.x, PX)) < K.hx + 1 && Math.abs(gap(z, (K.z0 + K.z1) / 2, D.PZ)) < (K.z1 - K.z0) / 2 + 1.4) && ![D.creek, D.sea].some(o => o && Math.abs(gap(x, o.x, PX)) < o.hx + (m ? .9 : -.5) && Math.abs(gap(z, o.z, D.PZ)) < o.hz + (m ? .9 : -.5)) && !B?.sets.some(s => Math.hypot(gap(x, s.x, PX), gap(z, s.z, D.PZ)) < s.r * (m ? .8 : .58) + (m ? 1.5 : .7)); // 停在旁邊看的不動，真的在裡面才挪
    if (![d.x, d.z, d.yaw].every(Number.isFinite)) d.put(D.cx(1.2), 1.2, 0); if (out(d.x, d.z)) return false; const z0 = D.nowZ ?? 1.2, q = trip.near(d.x, d.z, (x, z) => out(x, z, 1) && !D.onHill(x, z, .5) && this.free(x, z, 1.05, off)) || [D.cx(z0), z0]; d.put(q[0], q[1], d.yaw); this.snap(); this.trackCut(); this.placeDog(q[1]); return true;
  }
  // ── 一整圈的地 ──
  shift(a, b) { // 整個世界一起挪，看起來什麼都沒動
    if (!a && !b) return; const d = this.d, C = this.cam, mv = p => { if (!p) return; if (Array.isArray(p)) { p[0] += a; p[1] += b; } else { p.x += a; p.z += b; } }; mv(d); mv(d.goal); d.rail?.path.P.forEach(mv); mv(C); mv(this.trL); mv(this.from); mv(this.ln); mv(this.ringM.position); for (let i = 0; i < this.trP.length; i += 3) { this.trP[i] += a; this.trP[i + 2] += b; } this.trG.attributes.position.needsUpdate = true; const m = this.maru; if (m && m.mode !== 'ride') { mv(m.p); mv(m.to); mv(m.hop?.a); mv(m.hop?.b); mv(m.goal); } this.book?.shift(a, b);
  }
  fold() { const D = this.day, d = this.d; if (this.holding || this.trip.busy || this.eaten) return; this.shift(-PX * Math.round(d.x / PX), D.canon(d.z) - d.z); D.place(this.cam.x, this.cam.z, this.wob); } // 開了好幾圈，數字收回來
  img(x, z) { return [x + off1(x, this.d.x, PX), z + off1(z, this.d.z, this.day.PZ)]; }
  wrap() { // 每一格：地上的東西、丸丸、場景都換到最近的那一份
    const D = this.day, C = this.cam, d = this.d; if (Math.abs(d.x) + Math.abs(d.z) > 3000 && !this.finger) this.fold(); const [ex, ez] = this.eye; D.place(ex, ez, this.wob); const m = this.maru; if (m && !m.gone && !m.hop && (m.mode === 'roam' || m.mode === 'stay')) { const a = off1(m.p.x, C.x, PX), b = off1(m.p.z, C.z - AHEAD, D.PZ); if (a || b) { m.p.x += a; m.p.z += b; if (m.to) { m.to[0] += a; m.to[1] += b; } } } this.book?.place(ex, ez - AHEAD, PX, D.PZ);
  }
  box(a, b, m = 16) { return [Math.min(a[0], b[0]) - m, Math.max(a[0], b[0]) + m, Math.min(a[1], b[1]) - m, Math.max(a[1], b[1]) + m]; } // 找路只看這一塊
  placeDog(z) { if (!this.maru) return; const D = this.day; if (this.maru.mode === 'ride') return; const x = Math.abs(this.d.z - z) < .1 ? this.d.x : D.cx(z), s = [[1.7, -.6], [-1.7, .4], [1.8, 1.6], [-1.8, -1.6]].find(([a, b]) => this.free(x + a, z + b, .45)) || [1.6, 0]; this.maru.put(x + s[0], z + s[1], .3); this.maru.wait = 2.5; this.maru.idle = 9; }
  wake() { if (this.maru || !this.day) return; try { this.maru = new Maru({ scene: this.scene, car: this.car, drive: this.d, ...this.petWorld() }); this.placeDog(this.day.nowZ ?? 1.2); } catch (e) { console.error(e); } }
  petWorld() { return { up: (x, z) => this.isle || !this.day ? 0 : this.day.up(x, z) - (this.book?.side?.deep?.(x, z) || 0), lazy: stage.soft, scene: this.scene, car: this.car, drive: this.d, near: (x, z, r) => this.near(x, z, r), free: (x, z, r, c) => this.free(x, z, r, c), seen: (x, z) => this.seen(x, z) }; }
  get pets() { return this.maru ? [this.maru, ...this.pals] : this.pals; }
  taken(k, me) { return (k === 'hood' && (this.car.want || this.car.lid > 0)) || (k !== 'hood' && !!this.cab?.tall) || this.pets.some(q => q !== me && q.mode === 'ride' && q.seat === k); }
  max() { return this.day.end + 4.4; }
  get s() { return this.d.z; }
  money(on) { this.showMoney = on; this.day?.root.traverse(o => { if (o.userData.coins) o.visible = on; }); stage.draw(); }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); const v = Math.tan(24 * Math.PI / 360); const a = w / h; this.dist = Math.max(11.6 / (2 * v * a), 14.5 / (2 * v) * Math.min(1, 1.6 / a)); this.halfW = clamp(10.6 * a + 1, 13, 21); this.fitW = 2 * v * this.camera.aspect; this.fitH = 2 * v; }
  // ── 地上有什麼 ──
  shore(x, z, L) { // 湖邊：車開不下去，貼著岸滑過去（橋口那一段是開的）
    const K = this.day.lake, c = K.x; if (Math.abs(x - c) > K.hx + 4.5 || z < K.z0 - 4.5 || z > K.z1 + 4.5) return; for (const q of [0, -1.4, 1.4]) { const s = Math.sin(this.d.yaw) * q, k = Math.cos(this.d.yaw) * q, u = clamp(x + s, c - K.hx, c + K.hx), v = clamp(z + k, K.z0, K.z1); if (v > K.z1 - .4 && Math.abs(u - c) < 2.6 && Math.abs(x - c) < 2.8) continue; const a = clamp(u, c - K.hx + .8, c + K.hx - .8), b = clamp(v, K.z0 + .8, K.z1 - .8), l = Math.hypot(u - a, v - b) || .01; L.push({ x: u - (u - a) / l * .55, z: v - (v - b) / l * .55, r: .55, box: true }); }
  }
  detour(p) { const K = this.day.lake, on = p && Math.abs(p[0] - K.x) < 3.6 && p[1] > K.z0 - 2 && p[1] < K.z1 + .4; this.toBook = on; return on ? [K.x, K.z1 + 1.6] : p; } // 往書上按：先開到橋口
  near(x, z, r) { if (this.isle) return []; const L = []; this.shore(x, z, L); for (const o of this.day.obs) { if (o.spot && !o.spot.born) continue; const a = o.x - x, b = o.z - z, k = r + o.r; if (a * a + b * b < k * k) L.push(o); } if (this.maru && (this.maru.mode === 'stay' || this.maru.chat) && this.maru.mode !== 'ride') { const p = this.maru.p; if (Math.hypot(p.x - x, p.z - z) < r + .4) L.push(this.dogOb ||= { x: 0, z: 0, r: .4, dog: true }), this.dogOb.x = p.x, this.dogOb.z = p.z; } return L; }
  free(x, z, r, car) { { const K = this.day.lake; if (Math.abs(x - K.x) < K.hx + r && z > K.z0 - r && z < K.z1 + r) return false; } for (const o of this.day.obs) if (!o.soft && Math.hypot(o.x - x, o.z - z) < o.r + r) return false; const d = car || this.d, s = Math.sin(d.yaw), k = Math.cos(d.yaw), dx = x - d.x, dz = z - d.z; return !(Math.abs(dx * k - dz * s) < .95 + r * .3 && Math.abs(dx * s + dz * k) < 1.9 + r * .3); }
  seen(x, z) { V1.set(x, .3, z).project(this.camera); return Math.abs(V1.x) < 1.14 && V1.y < 1.1 && V1.y > -1.12; }
  nudge(dt) { // 車子要過去，路邊的東西自己往旁邊讓，晃一下，等車過了再站回來。所以不會被卡住
    const d = this.d, S = Math.sin(d.yaw), C = Math.cos(d.yaw), sp = Math.abs(d.v); for (const w of this.wob.values()) w.on = 0;
    for (const o of this.near(d.x, d.z, 3.6)) { const k = o.m || o.in; if (o.box || o.dog || !k) continue; const dx = o.x - d.x, dz = o.z - d.z, l = dx * C - dz * S, f = dx * S + dz * C, L = .68 + o.r, F = 1.66 + o.r, a = Math.abs(f); if (Math.abs(l) > L || a > F + .7) continue; let w = this.wob.get(k); if (!w) this.wob.set(k, w = { o, x: 0, z: 0, vx: 0, vz: 0, px: 0, pz: 0, qx: 0, qz: 0 }); w.side ||= l < 0 ? -1 : 1; const m = 1 - clamp((a - F) / .7, 0, 1), q = (L - l * w.side) * m * m * (3 - 2 * m); w.on = 1;
      if (o.soft) { w.qx = w.qz = 0; if (Math.hypot(w.vx, w.vz) < 2.4) { w.vx += C * w.side * (2 + sp * .5) * dt * 14; w.vz += -S * w.side * (2 + sp * .5) * dt * 14; } } else { w.qx = C * w.side * q; w.qz = -S * w.side * q; }
      if (!o.soft && !w.hit && m > .5) { w.hit = 1; if (sp > 2 && this.t - (this.lastHit || -9) > .6) { this.lastHit = this.t; this.sway.vr += w.side * .16; } } }
  }
  shake(dt) { let go = false; for (const [k, w] of this.wob) { if (!w.on) w.qx = w.qz = 0; const r = 1 - Math.exp(-(w.on ? 20 : 3.4) * dt), ax = (w.qx - w.px) * r, az = (w.qz - w.pz) * r; w.px += ax; w.pz += az; const g = w.o.r < .2 ? 1.1 : 2.6; w.vx -= ax * g; w.vz -= az * g; { const h = Math.min(dt, .035); w.vx += -w.x * 95 * h - w.vx * 6 * h; w.vz += -w.z * 95 * h - w.vz * 6 * h; w.x = clamp(w.x + w.vx * h, -.42, .42); w.z = clamp(w.z + w.vz * h, -.42, .42); } const end = !w.on && Math.abs(w.x) + Math.abs(w.z) < .002 && Math.abs(w.vx) + Math.abs(w.vz) < .02 && Math.abs(w.px) + Math.abs(w.pz) < .006; if (end) w.x = w.z = w.px = w.pz = 0; if (end || Math.abs(ax) + Math.abs(az) > .0004 || Math.abs(w.vx) + Math.abs(w.vz) > .01) go = true;
    if (k.isObject3D) { w.b ||= [k.position.x, k.position.z]; k.position.x = w.b[0] + w.px; k.position.z = w.b[1] + w.pz; k.rotation.x = w.z; k.rotation.z = -w.x; } else { const { m, i, e } = k, o = O1; o.position.set(e.x + w.px, 0, e.z + w.pz); o.scale.setScalar(e.sc); Q1.setFromEuler(E1.set(w.z, 0, -w.x)); Q2.setFromEuler(E1.set(0, e.ry, 0)); o.quaternion.copy(Q1).multiply(Q2); o.updateMatrix(); m.setMatrixAt(i, o.matrix); m.instanceMatrix.needsUpdate = true; } if (end) this.wob.delete(k); } return go; } // 車停在旁邊、東西讓著不動的時候，不用一直畫
  // ── 低頭看：查理停好，兩指張開，鏡頭放低靠近；合起來、一開車就回到高處。只跟著手指動，停著不會自己轉（主編 2026-12-25）──
  get rest() { const d = this.d; return !!this.day && !this.over && !this.hi && !this.eaten && !this.trip.busy && !this.walk && !this.focus && !this.finger && !this.keys && !this.holding && this.line == null && !d.goal && !d.rail && Math.abs(d.v) < .05; }
  // ── 看全圖（主編 2026-12-27「右上角有可以按大地圖」）：鏡頭升高，這一圈地剛好整張放進畫面；再按一下回到查理。點四個固定的地方，查理自己開過去，到了鏡頭才放下來 ──
  overview(on = !this.over) { if (on && (this.trip.busy || this.walk || this.eaten || this.focus || this.set_)) return false; if (on === !!this.over) return on; this.over = on; if (on) { this.lift(); this.dip.w = 0; if (this.line != null) { this.line = null; } this.d.stop(); this.mid = this.middle(); } else { stage.r.shadowMap.autoUpdate = true; this.stay = 0; } this.cb.over?.(on); stage.draw(); return on; }
  level() { if (this.over) this.overview(false); this.hi = this.hiE = this.hiT = 0; this.cb.map?.(0); if (this.hereM) this.hereM.visible = false; } // 馬上回到平常的高度：換頁、換日子
  middle() { // 這一圈從哪裡剪開：挑不會切到東西的地方，再搬到離查理最近的那一份
    const D = this.day, P = D.PZ, K = D.lake, B = [[K.x, K.hx + 1, (K.z0 + K.z1) / 2, (K.z1 - K.z0) / 2 + 3, 9], [D.homeG.position.x, 3, D.homeG.position.z, 7.5, 9], ...(D.hallAt ? [[D.hallG.position.x, 8, D.hallG.position.z, 7.5, 9]] : []), ...(D.zooAt ? [[D.zooAt.x, 4.8, D.zooAt.z, 7.5, 9]] : []), ...(D.denG ? [[D.denG.position.x, 2.6, D.denG.position.z, 3.4, 9]] : []), ...(D.plazaG ? [[D.plazaG.position.x, 3.2, D.plazaG.position.z, 3.6, 9]] : []), ...[D.trail, D.creek, D.sea, ...D.slots].filter(Boolean).map(q => [q.x, q.hx, q.z, q.hz, .25]), ...D.spots.map(q => [q.pos.x, q.r, q.pos.z, q.r, .1])], cut = (i, L, c0) => { let b = null, bs = 1e9; for (let c = -L / 2; c < L / 2; c += .5) { let v = Math.abs(gap(c, c0, L)) * .4; for (const q of B) v += q[4] * Math.max(0, q[i + 1] + .4 - Math.abs(gap(q[i], c + L / 2, L))); if (v < bs) { bs = v; b = c; } } return b; };
    B.push([0, 2.4, 1e9, 0, 0], [this.d.x, 1.2, this.d.z, 7, 6]); return this.img(cut(0, PX, 8.5), cut(2, P, this.d.z));
  }
  get at_() { const D = this.day, K = D.lake, z = D.zooAt; return [...(D.hallG ? [['hall', D.hallG.position.x, D.hallG.position.z, 1.4]] : []), ['home', D.homeG.position.x, D.homeG.position.z, 2.6], ...(K.hx ? [['book', K.x, (K.z0 + K.z1) / 2, .3]] : []), ...(z ? [['zoo', ...this.tileOf(z), 3.4]] : []), ...(D.denG ? [['den', D.denG.position.x, D.denG.position.z, 3.3]] : []), ...(D.plazaG ? [['plaza', D.plazaG.position.x, D.plazaG.position.z, 3.0]] : [])]; }
  tileOf(q) { const [x, z] = this.eye; return [q.x + off1(q.x, x, PX), q.z + off1(q.z, z - AHEAD, this.day.PZ)]; }
  spotsUp() { return this.at_.map(([k, x, z, y]) => { V1.set(x, y, z).project(this.camera); return [k, (V1.x + 1) / 2 * stage.w, (1 - V1.y) / 2 * stage.h]; }); }
  visit(k) { // 查理自己開到門口停好：美術館停在草丘正中央，書橋停在橋口，家停在車位
    const D = this.day, K = D.lake, land = () => { this.overview(false); }, q = this.at_.find(q => q[0] === k); if (!q || this.trip.busy) return; if (k === 'hall') return this.goHall(land); if (k === 'home') return this.route(D.park, land); if (k === 'book') return this.route([K.x, K.z1 + 1.6, Math.PI], land); if (k === 'plaza') return this.route([D.plazaDoor[0] + .9, D.plazaDoor[1] + .5, -Math.PI * .8], land); if (k === 'den') return this.route([D.denDoor[0] - .9, D.denDoor[1] + .5, Math.PI * .8], land); this.route([q[1], q[2] + 6.4, Math.PI], land);
  }
  overTap(px, py) { let b = null, d = 46; for (const [k, x, y] of this.spotsUp()) { const l = Math.hypot(px - x, py - y); if (l < d) { d = l; b = k; } } if (b) this.visit(b); return b; }
  highTick(dt) { const t = this.over ? 1 : 0, h = this.hi || 0; if (h === t) return false; this.hi = clamp(h + (t ? 1 : -1) * dt / 1.25, 0, 1); return true; }
  get eye() { const e = this.hiE || 0, C = this.cam, M = this.mid; return e && M ? [lerp(C.x, M[0], e), lerp(C.z, M[1] + AHEAD, e)] : [C.x, C.z]; } // 地上的東西繞著哪裡排
  restock(breath) { return this.book?.restock(breath); } // 從別的地方回來，讀取畫面還蓋著：補幾個沒來過的場景
  halt(home) { this.lift(); this.d.stop(); this.d.v = 0; this.home_ = home; } // 第二根手指馬上到：原來不是要開車
  stoop(w, a, e) { const q = this.dip; q.w = clamp(w, 0, 1); q.aw = clamp(a, -LOW.turn, LOW.turn); q.ew = clamp(e, 0, LOW.tilt); stage.draw(); }
  peer(px, py) { const p = this.aim(px, py), d = this.d, q = this.dip; let x = p ? p[0] - d.x : 0, z = p ? p[1] - d.z : 0; const l = Math.hypot(x, z), k = l > 1 ? Math.min(l - 1, LOW.off) / l : 0; q.x = x * k; q.z = z * k; } // 兩指張開的地方就是想看的地方：靠過去一點，查理還在旁邊
  lowTick(dt) { // 回傳鏡頭還在不在動。放手時只低了一點點的，回到高處；低下去的就停在那裡讓人看
    const q = this.dip, away = !this.rest && !this.focus; if (away || !this.pinch && q.w < .12) q.w = 0; const k = away ? 3.4 : this.pinch ? 18 : 6, m = (a, b) => Math.abs(a - b) < .0015 ? b : damp(a, b, k, dt), l = m(this.low, q.w), a = m(q.a, q.aw), e = m(q.e, q.ew), on = l !== this.low || a !== q.a || e !== q.e; this.low = l; q.a = a; q.e = e; if (!l && !this.pinch) q.a = q.e = q.aw = q.ew = 0; return on;
  }
  under(x, z) { return this.day ? this.day.up(x, z) + .06 : 0; } // 鏡頭最低可以到哪
  hold(g, on) { this.book?.hold(g, on); }
  hides(x, z, r) { const L = this.lowAt; if (!L) return 0; const a = x - L.x, b = z - L.z; if (L.r && Math.hypot(a, b) < Math.max(r / .6, L.r) + .3) return 0; const f = a * L.s + b * L.c, l = Math.abs(a * L.c - b * L.s); if (f < .6 || f > 9 + r) return 0; return L.k * clamp((Math.max(2, L.w || 0) + r - l) / .8, 0, 1) * clamp((f - .6) / .8, 0, 1) * clamp((9 + r - f) / 2, 0, 1); } // 低頭的時候，擋在鏡頭和查理中間的高東西
  // ── 手指 ──
  aim(px, py, h = 0) { const n = N2.set(px / stage.w * 2 - 1, -(py / stage.h) * 2 + 1); this.ray.setFromCamera(n, this.camera); const r = this.ray.ray, t = (h - r.origin.y) / r.direction.y; if (!(t > 0)) return null; const p = [r.origin.x + r.direction.x * t, r.origin.z + r.direction.z * t]; if (this.low > .05) { const d = this.d, a = p[0] - d.x, b = p[1] - d.z, l = Math.hypot(a, b); if (l > 14) { p[0] = d.x + a / l * 14; p[1] = d.z + b / l * 14; } } return p; } // 低頭時點到天邊，就只往那邊開一小段
  press(px, py) { if (this.over || this.trip.busy || this.walk || this.eaten) return; if (!this.finger) { this.line = null; this.d.rail = null; this.home_ = null; this.d.v = clamp(this.d.v, -4, 13); this.ringM.userData.t = 9; } this.finger = [px, py]; stage.draw(); }
  lift() { this.finger = null; if (this.d.goal?.hold) this.d.goal = null; stage.draw(); }
  go(px, py) { if (this.over) return this.overTap(px, py); if (this.trip.busy || this.walk || this.eaten) return; this.lift(); const p = this.detour(this.aim(px, py)); if (!p) return; this.line = null; this.home_ = null; if (this.toBook) { this.toBook = false; const K = this.day.lake; this.route([K.x, K.z1 + 1.6, Math.PI], () => this.trip.start(this.trip.on.line())); return; } this.d.to(...p); const g = this.d.goal; this.ringM.position.set(g.x, .03 + this.day.up(g.x, g.z), g.z); this.ringM.userData.t = 0; this.ringM.visible = true; stage.draw(); }
  drag(dy) { this.scrub(clamp((this.line ?? this.day.canon(this.d.z)) + dy / (stage.h / (this.fitH * this.dist) * .72), 0, this.max())); }
  scrub(z) { // 拉時間軸：回到路上，沿著路走；光跟著那個時刻
    if (this.over || this.trip.busy || this.walk || this.eaten) return;
    this.finger = null; this.home_ = null; const d = this.d; if (this.line == null) { d.stop(); this.from = { x: d.x, z: d.z, yaw: d.yaw, k: 0 }; const z = this.day.canon(d.z); this.ln = [PX * Math.round(d.x / PX), d.z - z]; this.lineZ = clamp(z, 0, this.max()); } this.line = z; stage.draw();
  }
  lane(a, b) { const D = this.day, n = Math.max(2, Math.ceil(Math.abs(b - a) / .5)), P = Array.from({ length: n + 1 }, (_, i) => { const z = lerp(a, b, i / n); return [D.cx(z), z]; }); return new Lane([{ pts: P, dir: 1 }]); }
  goto(z) { const D = this.day; this.route([...this.img(D.cx(z), z), D.dir(z)]); }
  toNow() { const D = this.day, z = D.nowZ ?? 1.2; this.route([...this.img(D.cx(z), z), D.dir(z)]); }
  // ── 美術館：查理開上草丘，停在 8 的正中央；下車從左邊或右邊走下去 ──
  hallGap() { const g = this.day?.hallG, d = this.d; return g ? [gap(d.x, g.position.x, PX), gap(d.z, g.position.z, this.day.PZ)] : null; }
  parked() { const q = this.hallGap(), d = this.d; return !!q && Math.abs(q[0]) < .9 && Math.abs(q[1]) < 1.2 && Math.abs(Math.sin(d.yaw)) < .4 && Math.abs(d.v) < .05 && !d.goal && !d.rail && !this.finger && !this.keys && !this.holding && !this.trip.busy && this.line == null; }
  goHall(done) { // 哪一頭近就從哪一頭上去
    const q = this.hallGap(), d = this.d; if (!q) return; const p = this.day.hallG.position, x = d.x - q[0], z = d.z - q[1]; if (this.parked()) return done?.(); this.route([x, z, Math.abs(q[1]) < 2.5 && Math.abs(q[0]) < 1 ? (Math.cos(d.yaw) > 0 ? 0 : Math.PI) : q[1] < 0 ? 0 : Math.PI], done, true);
  }
  // 停好以後：車慢慢擺正，霧圍上來；讀好了，鏡頭已經在窗前往裡看（gaze），走進去就接著 stroll 的後半段
  settle() { const q = this.hallGap(); if (q) this.set_ = { q, y: this.d.yaw, e: 0 }; stage.draw(); }
  square(dt) { const S = this.set_, d = this.d, g = this.day.hallG?.position; if (!S || !g) return false; S.e = Math.min(1, S.e + dt / 1.5); const e = S.e * S.e * (3 - 2 * S.e), t = Math.cos(S.y) > 0 ? 0 : Math.PI; d.x = g.x + S.q[0] * (1 - e); d.z = g.z + S.q[1] * (1 - e); d.yaw = wrap(S.y + wrap(t - S.y) * e); if (S.e >= 1) { this.set_ = null; d.put(g.x, g.z, d.yaw); } return true; }
  gaze(side) { while (this.set_) this.square(1); const d = this.d, q = this.hallGap(); mound.rush(); mound.near(true); d.stop(); Object.assign(mound.ride, { x: q[0], z: q[1], yaw: d.yaw }); this.walk = { s: side, dir: 1, w: GAZE, v: 0, k: 1, open: false, from: null, e: 1, at: GAZE, t: 0 }; stage.draw(); }
  stepIn() { const W_ = this.walk; if (!W_) return Promise.resolve(); W_.open = true; stage.draw(); return new Promise(ok => { W_.ok = ok; }); }
  alone(on) { const D = this.day, L = on ? 5 : 0, c = this.camera; for (const o of [this.hemi, this.sun, this.warm, this.ground]) o.layers.enable(5); if (on) for (const o of [D.hallG, this.car.group]) o.traverse(q => q.layers.enable(5)); c.layers.set(L); stage.draw(); } // 在窗前只畫草丘和查理：其他的都收起來了
  get near_() { return [this.day.hallG, this.car.group, this.sun]; }
  stroll(side, dir, gate) { // dir 1 走下去、-1 走上來。鏡頭從天上落到車旁邊，再沿著草坡走；gate 是裡面還沒布置好，先在玻璃外面等一下
    const q = this.hallGap(); if (!q) return Promise.resolve(); if (mound.rush()) stage.draw(); mound.near(true); this.d.stop(); this.snap(); Object.assign(mound.ride, { x: q[0], z: q[1], yaw: this.d.yaw }); const W_ = this.walk = { s: side, dir, w: dir > 0 ? 0 : .93, v: dir > 0 ? 0 : .2, k: dir > 0 ? 0 : 1, open: !gate, from: [...q, this.d.yaw], e: 0 }; gate?.finally(() => { W_.open = true; }); stage.draw(); return new Promise(ok => { W_.ok = ok; });
  }
  still_() { this.walk = null; this.arm = false; this.alone(false); mound.near(false); mound.inside(false); const c = this.camera; c.near = 1; c.fov = 24; c.updateProjectionMatrix(); this.hallT = 9; stage.draw(); }
  walkCam(dt, tgt) { // 一步一步走，鏡頭放在人的眼睛
    const W_ = this.walk, c = this.camera, g = this.day.hallG.position, d = this.d; if (!W_) return; W_.e = Math.min(1, W_.e + dt / .7); if (W_.from) { const e = W_.e * W_.e * (3 - 2 * W_.e), [x, z, y] = W_.from; d.x = g.x + x * (1 - e); d.z = g.z + z * (1 - e); d.yaw = wrap(y + wrap((Math.cos(y) > 0 ? 0 : Math.PI) - y) * e); if (W_.e >= 1) { W_.from = null; d.put(g.x, g.z, d.yaw); } } // 停得有點歪，順手擺正
    W_.t = (W_.t || 0) + dt; const lim = W_.dir > 0 ? (W_.open ? 1.3 : W_.at ?? .7) : .16, top = .46, go = W_.dir > 0 ? W_.k > .55 : true; let want = go ? clamp((lim - W_.w) * 2.4, -top, top) : 0; W_.v += clamp(want - W_.v, -dt * .75, dt * .75); W_.w = clamp(W_.w + W_.v * dt, 0, 1); mound.inside(mound.within(W_.s, W_.w) ? W_.s : 0);
    const up = W_.dir > 0 ? 1 : W_.w < .56 ? 0 : 1; W_.k = clamp(W_.k + (up ? 1 : -1) * dt / 1.35, 0, 1); const k = W_.k ** 3 * (W_.k * (W_.k * 6 - 15) + 10);
    mound.walkway(W_.s, W_.w, V1, V2); if (W_.dir < 0) mound.window_(W_.s, V3, V2); V1.add(g); V2.add(g); V3.copy(this.walkAt || tgt); V3.lerp(V2, k); c.position.lerp(V1, k); const o = 4 * k * (1 - k); c.position.x += W_.s * (W_.dir < 0 ? 2.6 : .3) * o; c.position.y += 1 * o; c.position.z += 1.6 * o; c.lookAt(V3); const f = c.position.distanceTo(V1); c.near = clamp(f * .08, .04, 1); c.fov = lerp(24, 74, k * k); c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld();
    if (W_.dir > 0 ? W_.w > .9 : W_.k <= 0) { const ok = W_.ok; W_.ok = null; if (W_.dir < 0) this.still_(); ok?.(); }
  }
  goHome(done) { this.route(this.day.park, () => { this.home_ = 1; done?.(); }); }
  route(to, done, soft) { const d = this.d; if (this.trip.busy || this.eaten) return; this.finger = null; this.line = null; this.home_ = null; d.stop(); if (Math.hypot(to[0] - d.x, to[1] - d.z) < .5 && Math.abs(wrap(to[2] - d.yaw)) < .3) { done?.(); return; } const B = this.box([d.x, d.z], to), P = plan([d.x, d.z, d.yaw], to, [...this.day.obs, ...this.day.pool].filter(o => o.x > B[0] - 3 && o.x < B[1] + 3 && o.z > B[2] - 3 && o.z < B[3] + 3), B); soft ? d.follow(P, clamp(P.len / 8.4 + 1.7, 1.6, 5.6), done, .72) : d.follow(P, clamp(P.len / 11 + .9, 1.1, 3.9), done); stage.draw(); }
  unload() { const L = this.pets.filter(q => q.mode === 'ride'), [x, z] = this.day.door; L.forEach((a, i) => a.down(x + i * .7, z + i * .2)); return L.length; }
  // ── 拎起來 ──
  petAt(px, py) { return this.pets.find(m => this.touches(m, px, py)); }
  dogAt(px, py) { return this.maru ? this.touches(this.maru, px, py) : false; }
  touches(m, px, py) { if (m.gone) return false; m.g.getWorldPosition(V1); V1.y += m.mode === 'ride' ? .32 : .34; V1.project(this.camera); const x = (V1.x + 1) / 2 * stage.w, y = (1 - V1.y) / 2 * stage.h; return Math.hypot(px - x, py - y) < Math.max(m.mode === 'ride' ? 28 : m === this.maru ? 38 : 32, .52 / (this.wide || this.fitW * this.dist) * stage.w); }
  grab(px, py, m = this.maru) { if (!m) return; this.d.stop(); this.finger = null; const was = m.mode; m.lift(); this.holding = { m, was }; this.carry(px, py); }
  carry(px, py) { // 手指拎著，離地一點；靠近車的時候，會坐到的位子亮起來
    const H = this.holding; if (!H) return; H.px = px; H.py = py; const p = this.aim(px, py, 0); if (!p) return; const d = this.d, s = Math.sin(d.yaw), c = Math.cos(d.yaw), u = Math.tan(43 * Math.PI / 180); let best = null, bd = 1.45; for (const k in SEATS) { if (this.taken(k, H.m)) continue; const q = GLOW[k], x = d.x + c * q[0] + s * q[2], z = d.z - s * q[0] + c * q[2]; V1.set(x, q[1] + .1, z).project(this.camera); const e = Math.hypot((V1.x + 1) / 2 * stage.w - px, (1 - V1.y) / 2 * stage.h - py) / stage.w * (this.wide || this.fitW * this.dist); if (e < bd) { bd = e; best = k; } } H.seat = best; const h = best ? GLOW[best][1] + .3 : .85, q = this.aim(px, py - 26, h); H.m.carry(q[0], h, q[1]); H.g = this.aim(px, py, 0); stage.draw();
  }
  hop() { // 按住放開、沒有拖：自己跳上車；本來就在車上的，跳下來
    const H = this.holding; if (!H) return; this.holding = null; const m = H.m, d = this.d; const free = ['hatch', 'hood', 'roof'].find(k => !this.taken(k, m)); if (H.was !== 'ride' && free) m.sitOn(free, .62); else { const s = Math.sin(d.yaw), c = Math.cos(d.yaw); let b = null; for (const [l, f] of [[1.5, .2], [-1.5, .2], [1.5, -1], [-1.5, -1], [1.6, 1.4], [-1.6, 1.4]]) { const x = d.x + c * l + s * f, z = d.z - s * l + c * f; if (this.free(x, z, .3)) { b = [x, z]; break; } b ||= [x, z]; } m.goal.set(b[0], 0, b[1]); m.drop(null, .5); } stage.draw();
  }
  calm(m = this.maru) { if (m && m.mode === 'roam') { m.to = null; m.wait = Math.max(m.wait, 1.5); } } // 手指碰到他，他先停下來
  drop(cancel) { const H = this.holding; if (!H) return; this.holding = null; if (H.g) H.m.goal.set(H.g[0], H.m.goal.y, H.g[1]); H.m.drop(cancel ? null : H.seat); stage.draw(); }
  marks() { // 點過的地方、車上亮起來的位子
    const m = (c, o) => new T.MeshBasicMaterial({ color: c, transparent: true, opacity: o, depthWrite: false }); this.ringM = new T.Mesh(new T.RingGeometry(.3, .37, 40).rotateX(-Math.PI / 2), m('#ffffff', 0)); this.ringM.visible = false; this.ringM.userData.t = 9; this.ringM.renderOrder = 2; this.scene.add(this.ringM);
    this.seatM = new T.Mesh(new T.PlaneGeometry(1, 1).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ map: radial(), color: '#ffe2a0', transparent: true, opacity: 0, depthWrite: false, depthTest: false })); this.seatM.renderOrder = 5; this.seatM.visible = false; this.car.body.add(this.seatM);
  }
  ghost() { // 有人坐天窗的時候，玻璃往後滑開，底下是黑的
    const c = this.car, g = c.sunroof.geometry.clone(), p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setXYZ(i, p.getX(i) * .92, p.getY(i) - .012, (p.getZ(i) + .065) * .92 - .065); this.hole = new T.Mesh(g, new T.MeshBasicMaterial({ color: '#0b0c0d' })); this.hole.visible = false; c.body.add(this.hole);
  }
  tracks() { const n = this.trN = 150, g = this.trG = new T.BufferGeometry(); this.trP = new Float32Array(n * 12); this.trC = new Float32Array(n * 16); g.setAttribute('position', new T.BufferAttribute(this.trP, 3)); g.setAttribute('color', new T.BufferAttribute(this.trC, 4)); this.trA = new Float32Array(n); this.trI = 0; const ix = []; for (let i = 0; i < n; i++) for (const s of [0, 2]) { const a = i * 4 + s, b = (i + 1) % n * 4 + s; ix.push(a, b, a + 1, a + 1, b, b + 1); } g.setIndex(ix); const m = this.trM = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); m.frustumCulled = false; m.renderOrder = 0; this.scene.add(m); }
  trackCut() { this.trL = null; this.trA.fill(0); }
  track(dt) { // 輪子壓過的痕跡，一下就淡掉
    const d = this.d, n = this.trN, [s, c] = fwd(d.yaw), x = d.x - s * .98, z = d.z - c * .98; let on = false; if (!this.trL || Math.hypot(x - this.trL[0], z - this.trL[1]) > .2) { const j = !this.trL || Math.hypot(x - this.trL[0], z - this.trL[1]) > 3; const i = this.trI = (this.trI + 1) % n; for (const [k, q] of [[0, .53], [1, .67], [2, -.67], [3, -.53]]) { this.trP[(i * 4 + k) * 3] = x + c * q; this.trP[(i * 4 + k) * 3 + 1] = .013 + (this.isle ? 0 : this.day.up(x + c * q, z - s * q)); this.trP[(i * 4 + k) * 3 + 2] = z - s * q; } if (j) this.trA.fill(0); this.trA[i] = j ? 0 : 1; this.trL = [x, z]; this.trG.attributes.position.needsUpdate = true; }
    for (let i = 0; i < n; i++) { const a = this.trA[i] = Math.max(0, this.trA[i] - dt / 3.4); if (a) on = true; const v = i === this.trI || i === (this.trI + 1) % n ? 0 : a * a * this.trK; for (let k = 0; k < 4; k++) this.trC[(i * 4 + k) * 4 + 3] = v; } this.trG.attributes.color.needsUpdate = true; this.trM.visible = on && !stage.soft; return on;
  }
  turn(dx, dy) { this.orbit.a += dx * .011; this.orbit.e = clamp(this.orbit.e + dy * .006, -.3, .75); this.orbitV = dx * .6; stage.draw(); }
  pick(px, py) {
    if (this.over) return null; const n = N2.set(px / stage.w * 2 - 1, -(py / stage.h) * 2 + 1); this.ray.setFromCamera(n, this.camera);
    if (this.focus?.car) { const L = []; this.car.group.traverseVisible(o => { if (o.isMesh && o.userData.part) L.push(o); }); const H = this.ray.intersectObjects(L, false).filter(h => this.xr < .5 || !['body', 'windshield', 'hood'].includes(h.object.userData.part)); return H.length ? { part: H[0].object.userData.part } : null; }
    { const q = this.petAt(px, py); if (q) return q === this.maru ? { dog: true, pet: q } : { pet: q }; } { const b = this.book?.pick(px, py); if (b) return { being: b }; } const L = [this.carHit, this.day.homeHit, this.day.gymHit, ...(this.day.denHit ? [this.day.denHit] : []), ...(this.day.plazaHit ? [this.day.plazaHit] : []), ...(this.day.hallHit || []), ...this.day.spots.filter(p => p.born).map(p => p.hit)]; const H = this.ray.intersectObjects(L, false); if (!H.length) return null; const u = H[0].object.userData; return u.car ? { car: true, hood: this.atHood() } : u.gym || (u.home && H.some(h => h.object.userData.gym)) ? { gym: true } : u.home ? { home: true } : u.den ? { den: true } : u.plaza ? { plaza: true } : u.hall ? { hall: u.hall } : { spot: u.spot };
  }
  atHood() { if (this.trip.busy || Math.abs(this.d.v) > .05 || this.d.goal) return false; const L = []; this.car.group.traverseVisible(o => { if (o.isMesh && o !== this.carHit && !(o.material.opacity < .02)) L.push(o); }); return this.ray.intersectObjects(L, false)[0]?.object.userData.part === 'hood'; } // 停著的時候，點到的是不是車頭
  lid() { if (this.pets.some(q => q.mode === 'ride' && q.seat === 'hood') || this.holding || this.xr > .5) return; const c = this.car; c.hood(!c.want).then(() => stage.draw()); stage.draw(); } // 引擎蓋開、關。有動物坐在上面就不動
  focusOn(f) { this.lift(); this.d.goal = null; if (f && !f.dog && this.sheet < 0) this.sheet = 0; if (this.focus?.dog && !f?.dog) this.maru?.talk(false); this.focus = f; if (f?.dog) this.maru?.talk(true); this.orbit.a = f?.car ? .55 : 0; this.orbit.e = f?.car ? -.12 : 0; this.orbitV = 0; stage.draw(); }
  plazaFar() { const D = this.day.plazaDoor; return !D || Math.hypot(this.d.x - D[0], this.d.z - D[1]) > 9; }
  denFar() { const D = this.day.denDoor; return !D || Math.hypot(this.d.x - D[0], this.d.z - D[1]) > 9; }
  homeFar() { return Math.hypot(this.d.x - this.day.park[0], this.d.z - this.day.park[1]) > 9; }
  snap() { const d = this.d; Object.assign(this.cam, { x: d.x, z: d.z, lx: 0, lz: 0, k: 1 }); }
  enter() { this.level(); this.still = 0; this.low = this.pinch = 0; Object.assign(this.dip, { w: 0, a: 0, e: 0, aw: 0, ew: 0, x: 0, z: 0 }); } // 從別頁回來，鏡頭在高處

  followCam(dt) { // 跟著車，車往哪開就多看那邊一點
    const d = this.d, C = this.cam; const [s, k] = fwd(d.yaw), v = this.line != null ? clamp(d.v, -9, 9) : clamp(d.v, -14, 14), q = v * .2, lx = s * q * .8, lz = k * q; C.lx = damp(C.lx, lx, 2.6, dt); C.lz = damp(C.lz, lz, 2.6, dt); const fast = Math.abs(d.v) > 16 ? 14 : 7.5, tx = d.x + C.lx, tz = d.z + C.lz; C.x = damp(C.x, tx, fast, dt); C.z = damp(C.z, tz, fast, dt); const zoom = 1 + Math.min(1, Math.abs(d.v) / 13) * .13; C.k = damp(C.k, zoom, 1.7, dt); if (Math.hypot(C.x - tx, C.z - tz) > .004 || Math.abs(C.k - zoom) > .002 || Math.abs(C.lx - lx) + Math.abs(C.lz - lz) > .004) return true; return false;
  }
  carTick(dt) { // 車和車上的動物：路上、橋上、島上都用這個
    let more = false; const D = this.day, d = this.d, c = this.car.group, S0 = this.sway;
    if (this.line != null) { const z0 = this.lineZ, F = this.from; this.lineZ = damp(this.lineZ, this.line, 11, dt); if (Math.abs(this.lineZ - this.line) < .002) this.lineZ = this.line; F.k = Math.min(1, F.k + dt / .55); const e = F.k * F.k * (3 - 2 * F.k), z = this.lineZ, x = this.ln[0] + D.cx(z), y = D.dir(z), px = d.x, pz = d.z; d.x = lerp(F.x, x, e); d.z = lerp(F.z, this.ln[1] + z, e); d.yaw = wrap(F.yaw + wrap(y - F.yaw) * e); const v0 = d.v; d.v = clamp((e < 1 ? Math.hypot(d.x - px, d.z - pz) * Math.sign(z - z0 || 1) : z - z0) / Math.max(dt, .001), -60, 60); d.acc = clamp((d.v - v0) / Math.max(dt, .001), -30, 30); /* 瀏覽器有時同一個時刻給兩格，dt 是 0 */ d.om = 0; d.st = clamp((D.dir(z + 1.2) - y) * 1.4, -.5, .5); if (z !== this.line || e < 1) more = true; }
    else { const n = Math.max(1, Math.ceil(dt / .017)); for (let i = 0; i < n; i++) d.step(dt / n); if (d.busy) more = true; }
    this.car.roll(d.v * dt); this.car.steer(d.st); if (this.car.lift(dt)) more = true;
    { const a = clamp(d.acc, -22, 22), tp = -a * .0042, tr = clamp(d.om * d.v * .0062, -.075, .075), n = Math.max(1, Math.ceil(dt / .012)), h = dt / n; for (let i = 0; i < n; i++) { S0.vp += ((tp - S0.p) * 130 - S0.vp * 11) * h; S0.vr += ((tr - S0.r) * 105 - S0.vr * 9.5) * h; S0.p += S0.vp * h; S0.r += S0.vr * h; } if (Math.abs(S0.vp) + Math.abs(S0.vr) > .003 || Math.abs(S0.p) + Math.abs(S0.r) > .002) more = true; const hum = Math.min(1, Math.abs(d.v) / 5) * Math.sin(this.t * 41) * .005; for (const o of [this.car.body, this.car.guts]) { o.rotation.set(S0.p, 0, S0.r); o.position.y = hum - Math.abs(S0.p) * .1; } } // 懸吊：煞車點頭、過彎外傾
    { const [ox, oz] = this.isle || [0, 0], [s, k] = fwd(d.yaw), T_ = this.trip, up = (a, b) => this.isle ? T_.ground(a, b) : D.up(a, b) * (this.flat ?? 1) + (this.book?.lift?.(a, b) || 0), Y = (a, b) => T_.y(a, b) + (up(a + k * .42, b - s * .42) + up(a - k * .42, b + s * .42)) / 2, h1 = Y(d.x + s * 1.02, d.z + k * 1.02), h0 = Y(d.x - s * .98, d.z - k * .98), rl = Math.atan2(up(d.x + k * .42, d.z - s * .42) - up(d.x - k * .42, d.z + s * .42), .84); this.lift_ = (h0 + h1) / 2 + (this.air || 0); c.position.set(d.x + ox, this.lift_, d.z + oz); c.rotation.set(-Math.atan2(h1 - h0, 2), d.yaw, rl); this.v = d.v; }
    { const br = d.v > .3 && d.acc < -4 || d.v < -.1 ? 1 : 0; this.brk = damp(this.brk || 0, br, 16, dt); }
    c.updateMatrixWorld(); let dog = 0; for (const m of this.pets) { if (m.gone) continue; if (this.isle && m.mode !== 'ride') continue; const q = m.step(dt); if (q === true) more = true; else dog ||= q; if (m.bump) { m.bump = 0; if (m.mode === 'ride') this.sway.vp += m.seat === 'hood' ? .5 : .15; } } if (this.cab?.tick(dt)) more = true; { const h = this.taken('hatch') || this.holding?.seat === 'hatch' ? 1 : 0; this.hatch = damp(this.hatch || 0, h, 9, dt); this.car.sunroof.position.set(0, .02 * Math.min(1, this.hatch * 4), -.42 * this.hatch); this.hole.visible = this.hatch > .02; if (Math.abs(this.hatch - h) > .004) more = true; }
    { const k = this.holding?.seat, m = this.seatM; if (k) { const q = SEATS[k].p; m.position.set(0, k === 'hood' ? .72 : 1.1, k === 'hood' ? 1.12 : k === 'hatch' ? .0 : -.32); m.scale.set(1.15, 1, 1.0); } m.material.opacity = damp(m.material.opacity, k ? .8 : 0, 12, dt); m.visible = m.material.opacity > .01; if (m.visible) more = true; }
    return more ? true : dog;
  }
  tick(dt) {
    if (!this.day) return false; if (this.slow === 2 && !this.pinch && !this.finger && !this.holding) { this.half = (this.half || 0) + dt; if (this.half < .03) return false; dt = Math.min(.05, this.half); this.half = 0; } // 只剩丸丸在喘氣的時候，畫慢一點省電
    if (this.keys && this.over) this.overview(false); if (this.hi === 1 && this.over && !this.d.rail) { this.half = (this.half || 0) + dt; if (this.half < .03) return false; dt = Math.min(.05, this.half); this.half = 0; } // 升到頂就畫慢一點，省電
    this.t += dt; let more = false; const D = this.day, d = this.d, c = this.car.group, S0 = this.sway;
    this.wrap();
    // ── 車 ──
    if (this.keys) { const [a, b] = this.keys; d.hold(d.x + a * 7, d.z + b * 7); this.line = null; } else if (this.finger && !this.trip.busy) { const p = this.detour(this.aim(...this.finger)); if (p) d.hold(...p); }
    if (this.holding) this.carry(this.holding.px, this.holding.py); const cr = this.carTick(dt), dog = cr === true ? 0 : cr; if (cr === true) more = true; if (this.toBook && !this.trip.busy && d.goal && Math.hypot(d.x - D.lake.x, d.z - D.lake.z1 - 1.6) < 1.5) { this.toBook = false; this.finger = null; d.stop(); this.trip.start(this.trip.on.line()); } if (this.trip.road(dt)) more = true; if (this.trip.busy ? 0 : this.track(dt)) more = true; if (this.trip.busy) this.trackCut(), this.trM.visible = false; this.nudge(dt); if (this.shake(dt)) more = true; if (this.book?.tick(dt)) more = true;
    { const r = this.ringM, t = r.userData.t += dt; if (r.visible) { r.scale.setScalar(1 + .25 * Math.exp(-t * 7)); r.material.opacity = Math.min(.8, t * 8) * (this.d.goal && !this.d.goal.hold ? 1 : Math.max(0, 1 - (r.userData.out = (r.userData.out || 0) + dt) * 4)); if (this.d.goal) r.userData.out = 0; if (r.material.opacity <= 0) { r.visible = false; r.userData.out = 0; } more = true; } }
    // 停在草丘正中央：不會自動進去，兩邊的草慢慢亮起來，點左邊看畫、點右邊看雕塑；要走直接開走就好
    if (D.hallG && this.cb.hall) { const q = this.hallGap(), r = Math.hypot(q[0] / 1.8, q[1]); if (Math.hypot(...q) < 15 && !this.hung && this.f < .01 && this.lit_ != null) { this.hung = true; this.cb.hallNear?.(); } if (r > 7) this.arm = true; if (r < 14 && mound.rush()) more = true; { const v = Math.abs(this.d.v), t = r < 13 && !this.walk && this.f < .01 ? Math.max(Math.min(1, v / 3), Math.hypot(...q) < 1.6 ? 1 : 0) : 0; if (r < 40 && mound.press(q[0], q[1], this.d.yaw + (this.d.v < -.2 ? Math.PI : 0), dt, t)) more = true; } if (this.square(dt)) more = true; if (r > 15 && this.lit_ && this.cb.hallFar) { this.lit_ = false; this.cb.hallFar(); } { const n = performance.now(); if (r < 12 && more) mound.slow(n - (this.lap || 0)); this.lap = n; } const on = !this.walk && !this.set_ && this.parked(); this.hallT = on ? (this.hallT || 0) + dt : 0; if (on && this.arm && this.hallT > .35 && this.hallT < 9 && !this.focus && this.low < .02) { if (this.cb.hallStop?.() !== false) this.arm = false; } const g = on && this.hallT > .5 ? .55 + .45 * Math.sin(Math.min(this.hallT - .5, 11) * 1.71 - 1.571) : 0; this.glow = damp(this.glow || 0, g, 3, dt); if (Math.abs(this.glow - g) > .004 || on && this.hallT < 12) more = true; else this.glow = g; { const W_ = this.walk; mound.glow(W_ ? W_.at != null && !W_.open ? .34 - .34 * Math.cos(Math.min(W_.t, 60) * 1.5) : this.glow * .6 : this.glow); } }
    // 東西冒出來
    for (const p of D.spots) { if (!p.born && p.pos.z < d.z + 9.4 && p.pos.z > d.z - 16) p.born = true; if (p.born && p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 2.1); p.g.scale.setScalar(Math.max(.0001, back(p.pop))); more = true; } else if (p.born && p.g.scale.x !== 1) p.g.scale.setScalar(1); }
    // ── 天光：平常是台北現在；拉時間軸的時候是那個時刻 ──
    { const own = this.line != null, want = own ? D.hourAt(this.lineZ) : nowHour(), date = own ? D.date : today(); if (this.hour == null) this.hour = want; const dh = want - this.hour; if (Math.abs(dh) > 12 && !own) this.hour = want; else if (Math.abs(dh) > .004) { this.hour = Math.abs(dh) < .02 ? want : damp(this.hour, want, own ? 9 : 2.4, dt); more = true; } this.skyDate = date; }
    const h = this.hour, W = shade(this.skyDate, h), S = skyAt(W.q, this.sky), kv = this.trip.kv || 0; this.trip.tint(S, this); const night = S.lamp, z = d.z, C = this.cam, up = Math.max(.42, Math.sin(W.sun.alt * Math.PI / 180));
    { const dark = clamp((night - .6) / .4, 0, 1), m = W.glow, A = night > .85 ? (m > .06 ? W.moon : null) : W.sun; if (dark) { const k = lerp(1, lerp(.74, 1.12, m), dark); S.bg.multiplyScalar(lerp(1, lerp(.84, 1.08, m), dark)); S.sunI *= k; S.hemi *= lerp(1, lerp(.86, 1.05, m), dark); } if (A) { const e = Math.max(night > .85 ? 38 : 25, A.alt) * Math.PI / 180; V3.set(Math.sin(A.az) * Math.cos(e), Math.sin(e), Math.max(-.12, -Math.cos(A.az) * Math.cos(e)) + .12).normalize(); } else V3.set(-.45, .75, .48).normalize(); if (kv < .3) this.lit.lerp(V3, this.litOn ? 1 - Math.exp(-3 * dt) : 1).normalize(); this.litOn = 1; } // 月亮圓又高的晚上亮一點
    this.scene.background.copy(S.bg); this.hemi.color.copy(S.up); this.hemi.groundColor.copy(S.down); this.hemi.intensity = S.hemi; this.sun.color.copy(S.sun); this.sun.intensity = S.sunI; { const q = 26 / 2048, sx = Math.round(C.x / q) * q, sz = Math.round((C.z + 1) / q) * q; this.sun.target.position.set(sx, 0, sz); this.sun.position.copy(this.lit).multiplyScalar(30).add(this.sun.target.position); } this.shadowM.opacity = lerp(.2, .34, night) * lerp(.7, 1, clamp(up * 2, 0, 1)); this.shadowM.color.set(night > .5 ? '#060a16' : '#2a1c10');
    this.warm.intensity = night * 20; this.warm.position.set(c.position.x, 4.2, z + 1.2); const dm = this.trip.dim, dk = this.trip.md?.dark ? .4 : 0; this.head.intensity = night * 46 * (1 - dm); this.trK = lerp(.13, .3, night);
    D.roadM.color.copy(S.bg).multiplyScalar(lerp(night > .5 ? .62 : .74, 1, kv)); D.dashM.opacity = lerp(.8, .5, night) * (1 - kv); D.paintM?.forEach(m => { m.opacity = lerp(.9, .6, night) * (1 - kv); }); D.pools.forEach(m => { m.opacity = night * .5 * (1 - kv); }); this.trip.lake.tick(this.t, S.bg, S.up, night, kv); D.lamps.forEach(b => { b.visible = night > .15; }); if (D.hallG) mound.light(night, S, this.lit); this.beams.forEach(b => { b.material.opacity = lerp(night * .5, dk, dm); }); this.car.night(night); this.car.tail.emissiveIntensity = .06 + night * 2.9 + this.brk * 5.5; D.spots.forEach(p => { p.disc.material.opacity = (p.ghost ? .22 : .3) * lerp(1, .45, night) * (1 - kv); }); D.dotM.color.set(night > .5 ? '#c9d4ee' : '#3a2a14'); D.dotM.opacity = lerp(.075, .045, night) * (1 - kv); this.shadowM.opacity *= 1 - kv * .5; this.book?.light(night, S, kv);
    this.ground.position.set(C.x, 0, C.z);
    D.posts?.forEach(l => { l.visible = !((this.focus?.spot || this.focus?.home || this.focus?.den || this.focus?.plaza || this.focus?.dog) && this.f > .3); }); if (D.plazaG) D.plazaG.visible = kv < .98 && !(this.focus && !this.focus.plaza && !this.focus.dog && this.f > .25); if (D.denG) D.denG.visible = kv < .98 && !(this.focus && !this.focus.den && !this.focus.dog && this.f > .25); if (D.homeG) D.homeG.visible = kv < .98 && !(this.focus && !this.focus.home && !this.focus.dog && this.f > .25); { const t = this.focus && !this.focus.home && !this.focus.dog ? 0 : 1, q = this.flat = damp(this.flat ?? 1, t, 7, dt); if (Math.abs(q - t) > .004) more = true; else this.flat = t; if (D.hallG) { const y = this.flat * Math.max(.001, 1 - kv); D.hallG.visible = y > .02; D.hallG.scale.y = Math.max(.001, y); } }
    { const t = this.home_ && !this.focus?.car ? 0 : 1; this.antT = damp(this.antT ?? t, t, 2.4, dt); if (Math.abs(this.antT - t) > .004) more = true; else this.antT = t; this.car.antenna(this.antT); } // 開著天線升起來，到家熄火收回去
    // ── 鏡頭 ──
    { const y = Math.max(.001, 1 - (this.focus?.car || this.sink > .01 ? this.sink = damp(this.sink || 0, this.focus?.car ? 1 : 0, 7, dt) : 0)) * Math.max(.001, 1 - kv); D.props.scale.y = y; D.props.visible = y > .02; if (D.homeG) D.homeG.scale.y = Math.max(.001, 1 - kv); this.book?.sink(y); if (y < .999 && y > .003) more = true; }
    const want = this.focus ? 1 : 0; this.f = damp(this.f, want, 6, dt); if (Math.abs(this.f - want) > .002) more = true; else this.f = want;
    const xr = this.focus?.car && this.focus.xray ? 1 : 0; const px = this.xr; this.xr = damp(this.xr, xr, 7, dt); if (Math.abs(this.xr - xr) < .004) this.xr = xr; else more = true; if (this.xr !== px) this.car.setXray(this.xr);
    if (this.focus && Math.abs(this.orbitV) > .01) { this.orbit.a += this.orbitV * dt; this.orbitV *= Math.exp(-3 * dt); more = true; }
    if (this.followCam(dt)) more = true;
    const el0 = 43 * Math.PI / 180, tgt = V1.set(C.x, (this.lift_ || 0) * .6, C.z + .35); let dist = this.dist * C.k, el = el0, az = -.1; if (D.hallG && !this.focus) { const p = D.hallG.position, dx = C.x - p.x, dz = C.z - p.z, w = mound.SIZE.w, q = Math.hypot(Math.max(0, Math.abs(dx) - w), Math.max(0, Math.abs(dz) - 3)), t = clamp((12 - q) / 8, 0, 1), k = t * t * (3 - 2 * t) * (1 - kv), u = clamp((4 - Math.hypot(dx, dz)) / 3, 0, 1), n = u * u * (3 - 2 * u); tgt.x -= dx * lerp(.6, .95, n) * k; tgt.z -= dz * lerp(.55, .95, n) * k; dist *= 1 + lerp(.8, .44, n) * k; } // 開到草丘附近，鏡頭退後一點看整座
    { // 低頭：往查理靠過去、放低，遠處化在霧裡，霧後面的不畫，所以要畫的東西不會變多
      if (this.lowTick(dt)) more = true; const l = this.low * this.low * (3 - 2 * this.low), q = Math.sqrt(l), F = this.scene.fog, cam = this.camera, fg = this.trip.lake.u.fg.value; if (l) { dist *= Math.pow(Math.max(LOW.w / this.fitW, LOW.h / this.fitH) / dist, l); el = lerp(el0, LOW.el + this.dip.e, l); az += this.dip.a * l; tgt.set(lerp(tgt.x, C.x + this.dip.x, l), tgt.y + LOW.y * l, lerp(tgt.z, C.z + this.dip.z, l)); }
      this.wide = l ? this.fitW * dist : 0; this.lowAt = l ? { x: tgt.x, z: tgt.z, s: Math.sin(az), c: Math.cos(az), k: l } : null; const far = l ? dist + lerp(44, LOW.far, q) : 200; if (cam.far !== far) { cam.far = far; cam.updateProjectionMatrix(); } F.color.copy(S.bg); F.near = l ? dist + lerp(40, LOW.near, q) : 1e5; F.far = l ? far - .3 : 2e5; fg.set(F.near, F.far); if (l || this.lowWas) D.pools.forEach((m, i) => { const p = D.poolP[i].position; m.opacity *= 1 - clamp(((p.x - C.x) * -Math.sin(az) + (p.z - C.z) * -Math.cos(az) - LOW.near + 1) / (LOW.far - LOW.near - 2), 0, 1) * q; }); this.lowWas = l > 0;
      if (this.highTick(dt)) more = true; const hi = this.hi || 0, e = this.hiE = hi * hi * hi * (hi * (hi * 6 - 15) + 10), M = this.mid; if (e && M) { const top = Math.max((PX + 3) / this.fitW, (D.PZ + 2) * Math.sin(HIGH) / (this.fitH * .88)), k = this.hiT = smooth3(.25, .9, hi); dist *= Math.pow(top / dist, e); el = lerp(el, HIGH, e); az *= 1 - e; tgt.set(lerp(tgt.x, M[0], e), tgt.y * (1 - e), lerp(tgt.z, M[1] - D.PZ * .045, e)); const f = dist + 90; if (Math.abs(cam.far - f) > 1) { cam.far = f; cam.near = Math.max(1, dist - 90); cam.updateProjectionMatrix(); } this.wide = this.fitW * dist; } else if (this.hiWas) { cam.near = 1; cam.far = 200; cam.updateProjectionMatrix(); this.wide = 0; this.hiT = 0; } this.hiWas = e > 0;
      { const S = this.sun.shadow.camera, q = lerp(1, 3.6, this.hiT || 0); if (Math.abs(q - (this.shQ || 1)) > .02) { this.shQ = q; S.left = -13 * q; S.right = 13 * q; S.top = 16 * q; S.bottom = -16 * q; S.far = 70 * q; S.updateProjectionMatrix(); this.sun.shadow.normalBias = .03 * q; } if (e) { this.sun.target.position.set(lerp(this.sun.target.position.x, M[0], e), 0, lerp(this.sun.target.position.z, M[1], e)); this.sun.position.copy(this.lit).multiplyScalar(30 * q).add(this.sun.target.position); this.ground.position.set(M[0], 0, M[1]); this.ground.scale.setScalar(1.8); } else this.ground.scale.setScalar(1); }
      { const o = this.hereM ||= (() => { const m = new T.Mesh(new T.RingGeometry(2.7, 3.0, 56).rotateX(-Math.PI / 2), new T.MeshBasicMaterial({ color: '#b23a2a', transparent: true, opacity: 0, depthTest: false, depthWrite: false })); m.renderOrder = 9; m.frustumCulled = false; this.scene.add(m); return m; })(), a = this.hiT || 0; o.visible = a > .01; if (o.visible) { o.position.set(d.x, .3, d.z); o.scale.setScalar(1 + .05 * Math.sin(this.t * 2)); o.material.opacity = .9 * a; } } // 查理在這裡
      { const q = hi === 1 && Math.abs(d.v) < .05 && !d.rail ? (this.stay || 0) + 1 : 0; if (q || this.stay) stage.r.shadowMap.autoUpdate = q < 4; this.stay = q; } // 升到頂、車沒動的時候，影子不用重算

    }
    if (this.focus) {
      const F = this.focus, p = F.car ? V2.copy(c.position).setY(.42) : F.dog ? (this.maru?.g.getWorldPosition(V2), V2.setY(V2.y + .42)) : F.plaza ? V2.copy(D.plazaG.position).setY(1.1) : F.den ? V2.copy(D.denG.position).setY(1.5) : F.home ? V2.copy(D.homeG.position).setY(.9) : V2.copy(F.spot.pos).setY(F.spot.e.press || F.spot.e.photo || F.spot.e.pic ? 1.3 : .55); const size = F.car ? 3.9 : F.dog ? 2.6 : F.home || F.den || F.plaza ? 5.6 : F.spot.e.press || F.spot.e.photo || F.spot.e.pic ? 4.9 : F.spot.r * 2 + 1.0; const d2 = Math.max(size / this.fitW, size * .95 / this.fitH);
      const e = this.f; tgt.lerp(p, e); dist = lerp(dist, d2, e); el = lerp(el0, clamp(.46 + this.orbit.e, .12, 1.25), e); az = az + wrap((F.car ? d.yaw : -.1) + this.orbit.a - az) * e;
      if (!F.car && F.spot && !F.spot.e.press && !F.spot.e.photo && !F.spot.e.pic) { F.spot.holder.rotation.y += dt * .35 * e; more = true; }
    }
    if (this.lastF && this.lastF !== this.focus?.spot) this.lastF.holder.rotation.y = 0; this.lastF = this.focus?.spot || null;
    this.camera.position.set(tgt.x + Math.sin(az) * Math.cos(el) * dist, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(az) * Math.cos(el) * dist); this.camera.lookAt(tgt); this.camera.updateMatrixWorld(); if (this.hi || this.over || this.mapped) { this.mapped = this.hi > 0; this.cb.map?.(this.hiT || 0, () => this.spotsUp()); } if (this.walk) (this.walkAt ||= new T.Vector3()).copy(tgt);
    const off = this.f * (this.sheet || 0); if (Math.abs(off) > .5) this.camera.setViewOffset(stage.w, stage.h, 0, off, stage.w, stage.h); else this.camera.clearViewOffset(); if (this.walk) { this.walkCam(dt, tgt); const W_ = this.walk; if (!W_ || W_.at == null || W_.open || W_.t < 1.5) more = true; } else if (this.book?.eat) { this.book.eatCam(this.camera, tgt, dt); more = true; } stage.nudge(this.camera); if (stage.close) this.lowAt = stage.close; /* 讀文章靠近場景的時候，擋在前面的樹和別的場景也讓開 */ D.thin(this.camera, this);
    this.cb.hud?.(h, D.canon(d.z) / this.max(), S); this.slow = !more && dog === 2 ? 2 : 0; if (stage.soft && dog === 2) return more || !!this.finger || !!this.holding; return more || dog === 2 || !!this.finger || !!this.holding || !!this.trip.busy;
  }
}
// ── 右上角看全圖的鍵、四個地方的名字牌（兩個世界同一份；busy：現在不能升高，close：先把面板收起來）──
const ALL = '<svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>', NEAR = '<svg viewBox="0 0 24 24"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>', NAME = { hall: '美術館', home: '家', book: '書橋', zoo: '動物世界', den: '貓窩', plaza: '丸之屋廣場' };
export function mapKey(w, app, { busy, close }) {
  if (stage.soft) return; const st = document.createElement('style'); st.textContent = '#b-home{order:1}#b-home[hidden]~#b-map{display:none}.mapl{position:absolute;inset:0;z-index:4;pointer-events:none;visibility:hidden}.mapl button{position:absolute;left:0;top:0;height:26px;padding:0 11px;border-radius:13px;background:var(--card);color:var(--ink);font:600 13px/26px var(--zh);white-space:nowrap;box-shadow:0 1px 6px rgba(30,20,10,.2)}.mapl button::after{content:"";position:absolute;inset:-9px -6px}#app.mapon .mapl{visibility:visible}#app.mapon .mapl.go button{pointer-events:auto}#app.mapon :is(.scrub,.cap,.hint,.dots,.odo,.cloud,.bq){opacity:0!important;visibility:hidden!important;pointer-events:none!important}@media(max-width:430px){.tools{gap:0}.tools .ic{width:40px}}@media(max-width:374px){.tools .ic{width:36px}}'; document.head.append(st);
  const b = document.createElement('button'), L = document.createElement('div'), B = {}, say = on => { b.innerHTML = on ? NEAR : ALL; b.setAttribute('aria-label', on ? '回到查理身邊' : '看全圖'); }; b.id = 'b-map'; b.className = 'ic'; say(false); app.querySelector('#b-home').after(b); L.className = 'mapl'; app.querySelector('#gl').after(L);
  for (const k in NAME) { const q = B[k] = document.createElement('button'); q.textContent = NAME[k]; q.onclick = () => w.visit(k); L.append(q); }
  b.onclick = () => { if (!w.over) { if (busy()) return; close(); } w.overview(); };
  w.cb.over = on => { say(on); app.classList.toggle('mapon', on); };
  w.cb.map = (k, at) => { L.style.opacity = k; L.classList.toggle('go', k > .6); if (!k || !app.classList.contains('mapon')) return; const P = at(); for (const q in B) { const p = P.find(p => p[0] === q); B[q].hidden = !p; if (p) { const h = (B[q].hw ||= B[q].offsetWidth / 2 + 6); B[q].style.transform = `translate(${clamp(p[1], h, stage.w - h).toFixed(1)}px,${(p[2] - (q === 'book' ? 0 : 16)).toFixed(1)}px) translate(-50%,-50%)`; } } };
  document.addEventListener('click', e => { const q = e.target.closest?.('button,a'); if (w.over && q && q !== b && !L.contains(q)) w.overview(false); }, true); addEventListener('keydown', e => { if (e.key === 'Escape' && w.over) w.overview(false); });
}
const GAZE = .44; // 往窗裡看的時候站在哪裡（walkway 的 0 到 1）
const HIGH = 60 * Math.PI / 180, smooth3 = (a, b, v) => { const t = clamp((v - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); }; // 看全圖的時候鏡頭幾度
const LOW = { w: 5.2, h: 3.9, off: 2.2, y: .42, el: 15 * Math.PI / 180, turn: .55, tilt: .35, near: 6.5, far: 19 }; // 低頭：至少看得到多寬多高、最多往旁邊看多遠、看哪個高度、最低幾度、左右和高低各給多少、霧從車後面多遠開始到多遠看不見
const GLOW = { roof: [0, 1.06, -.42], hood: [0, .7, 1.12], hatch: [0, 1.06, .1] }; // 手指要碰到車上哪裡
const FR = new T.Frustum(), M1 = new T.Matrix4(), BALL = new T.Sphere(new T.Vector3(), 6.8), V1 = new T.Vector3(), V2 = new T.Vector3(), V3 = new T.Vector3(), N2 = new T.Vector2(), O1 = new T.Object3D(), Q1 = new T.Quaternion(), Q2 = new T.Quaternion(), E1 = new T.Euler();
