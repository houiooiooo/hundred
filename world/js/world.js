// 「今天」：從早到晚的一條路。往下捲，查理就往前開。
import * as T from '../vendor/three.js';
import { stage, damp, lerp, clamp, back } from './stage.js';
import { Charlie } from './charlie.js';
import { parts } from './things.js';
import { meshOf, Kit, mats } from './kit.js';
import { paper } from './press.js';
import { framed } from './photos.js';
import { pup } from './marumaru.js';
import { hourOf, hash } from './store.js';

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

const radial = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(.35, 'rgba(255,255,255,.5)'); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); t = new T.CanvasTexture(c); return t; }; })();
const beam = (() => { let t; return () => { if (t) return t; const c = document.createElement('canvas'); c.width = 128; c.height = 256; const x = c.getContext('2d'); for (let y = 0; y < 256; y++) { const f = y / 255, w = 14 + f * 50, a = (1 - f) ** 1.6 * .9 * Math.min(1, f * 12); const g = x.createLinearGradient(64 - w, 0, 64 + w, 0); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(.5, `rgba(255,255,255,${a})`); g.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = g; x.fillRect(64 - w, y, w * 2, 1); } t = new T.CanvasTexture(c); t.flipY = false; return t; }; })();

const numTex = new Map();
function hourTexture(n) {
  if (!numTex.has(n)) { const c = document.createElement('canvas'); c.width = 384; c.height = 128; const x = c.getContext('2d'); x.fillStyle = '#fff'; x.font = '600 78px "Noto Serif TC","Noto Serif CJK TC",serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; const q = Math.min(1, 370 / x.measureText(n).width); x.translate(192, 66); x.scale(q, 1); x.fillText(n, 0, 0); const t = new T.CanvasTexture(c); t.anisotropy = 4; numTex.set(n, t); }
  return numTex.get(n);
}

class DayRoad { // 一天的路
  constructor(date, events, { ghosts = [], nowIndex = null } = {}) {
    this.date = date; this.root = new T.Group(); this.props = new T.Group(); this.root.add(this.props); this.spots = []; const seed = hash(date) * 20;
    this.cx = z => .7 * Math.sin(z * .17 + seed) + .35 * Math.sin(z * .071 + seed * 2);
    let z = 5.5, side = hash(date + 's') > .5 ? 1 : -1, h0 = null;
    const all = [...events.map(e => ({ e })), ...ghosts.map(e => ({ e, ghost: true }))];
    this.hours = [[0, 6.6]];
    all.forEach(({ e, ghost }, i) => {
      const kinds = e.kind.slice(0, 4), big = kinds.length > 1 ? .5 : 0;
      z += i ? 3.05 + big * 1.1 : 0;
      const h = hourOf(e) ?? h0 ?? 9; const hh = Math.max(h, h0 ?? 0); h0 = hh;
      const spot = { e, ghost, z, side, i, h: hh, pop: 0, born: false, g: new T.Group() };
      const x = this.cx(z) + side * (2.62 + big * .3);
      spot.pos = new T.Vector3(x, 0, z); spot.g.position.copy(spot.pos); spot.g.scale.setScalar(.0001);
      this.dress(spot, kinds, ghost); this.props.add(spot.g); this.spots.push(spot); this.hours.push([z, hh]);
      if (e.sec && e.art) { this.paintHour(e.sec, z - 1.35); (this.signs ??= []).push(z - 1.35); }
      side = -side;
    });
    this.end = z + (all.length ? 7 : 6); this.nowIndex = nowIndex;
    this.nowZ = nowIndex != null && this.spots[nowIndex] ? this.spots[nowIndex].z + .6 : null;
    this.hours[0] = [0, Math.max(0, (this.hours[1]?.[1] ?? 9) - .6)];
    this.hours.push([this.end, Math.max(h0 ?? 21, 21.5)]);
    this.home(); this.road(); this.scenery(seed);
  }
  dress(spot, kinds, ghost) {
    const n = kinds.length, P = n === 1 ? [[0, 0, 1.2]] : n === 2 ? [[-.62, -.22, 1.02], [.66, .34, 1.02]] : n === 3 ? [[-.72, -.36, .95], [.74, -.12, .95], [-.06, .78, .95]] : [[-.76, -.5, .9], [.72, -.42, .9], [-.62, .74, .9], [.74, .82, .9]];
    const holder = new T.Group(); spot.holder = holder; spot.g.add(holder);
    kinds.forEach((k, i) => { const m = k === 'press' ? paper(spot.e.press) : k === 'frame' ? framed(spot.e.pic) : meshOf(parts(k), { ghost }); m.position.set(P[i][0], 0, P[i][1]); m.scale.setScalar(P[i][2]); m.rotation.y = -spot.side * .32 + (hash(spot.e.id + k) - .5) * .35; m.userData.k = k; holder.add(m); });
    const r = n > 1 ? 1.75 : 1.28, disc = new T.Mesh(new T.CircleGeometry(r, 48), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: ghost ? .28 : .3, depthWrite: false })); disc.rotation.x = -Math.PI / 2; disc.position.y = .008; spot.g.add(disc); spot.disc = disc;
    const hit = new T.Mesh(new T.CylinderGeometry(r, r, 2, 10), new T.MeshBasicMaterial({ visible: false })); hit.position.y = .8; hit.userData.spot = spot; spot.g.add(hit); spot.hit = hit; spot.r = r;
  }
  paintHour(txt, z) {
    const m = new T.Mesh(new T.PlaneGeometry(1.95, .65), new T.MeshBasicMaterial({ map: hourTexture(txt), transparent: true, opacity: .85, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(this.cx(z), .022, z); m.renderOrder = 1; this.root.add(m); (this.paintM ??= []).push(m.material);
  }
  road() {
    const W = 1.08, N = Math.ceil((this.end + 74) / .5), pos = [], idx = [], dash = new T.InstancedMesh(new T.PlaneGeometry(.07, .62), new T.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .75 }), Math.ceil(N / 3)), o = new T.Object3D(); let d = 0;
    for (let i = 0; i <= N; i++) { const z = -28 + i * .5, x = this.cx(z); pos.push(x - W, .01, z, x + W, .01, z); if (i < N) { const a = i * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); } if (i % 3 === 0 && d < dash.count && !this.signs?.some(q => Math.abs(q - z) < .62)) { o.position.set(x, .016, z); o.rotation.set(-Math.PI / 2, 0, Math.atan2(this.cx(z + .2) - this.cx(z - .2), .4)); o.updateMatrix(); dash.setMatrixAt(d++, o.matrix); } }
    dash.count = d; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
    this.roadM = new T.MeshStandardMaterial({ color: '#8f8b86', roughness: 1 }); const m = new T.Mesh(g, this.roadM); m.receiveShadow = true; this.root.add(m, dash); this.dashM = dash.material;
  }
  home() { // 一天的盡頭：丸之屋，路從旁邊繼續往明天去，丸丸在門口
    const g = new T.Group(), h = meshOf(parts('house')), dog = this.dog = pup(Kit, mats), d = dog.group, t = meshOf(parts('tree')); const w = meshOf(parts('torso')); w.position.set(-.62, 0, 1.95); w.scale.setScalar(.82); w.rotation.y = .25; g.add(w); h.scale.setScalar(1.75); d.position.set(.98, 0, 1.5); d.scale.setScalar(1.1); d.rotation.y = .5; t.position.set(-1.5, 0, -.9); t.scale.setScalar(1.25); g.add(h, d, t);
    const z = this.end + 3.4; g.position.set(this.cx(this.end + 1.5) - 2.8, 0, z + .5); this.root.add(g); this.homeG = g;
    const hit = new T.Mesh(new T.BoxGeometry(5, 3, 4), new T.MeshBasicMaterial({ visible: false })); hit.position.y = 1.2; hit.userData.home = true; g.add(hit); this.homeHit = hit;
    const gy = new T.Mesh(new T.BoxGeometry(1.1, 1.7, 1.1), new T.MeshBasicMaterial({ visible: false })); gy.position.set(-.62, .8, 1.95); gy.userData.gym = true; g.add(gy); this.gymHit = gy; // 門口的人台
    const dh = new T.Mesh(new T.BoxGeometry(2, 1.6, 1.3), new T.MeshBasicMaterial({ visible: false })); dh.position.set(1.12, .7, 1.5); dh.userData.dog = true; g.add(dh); this.dogHit = dh; // 趴在門口的丸丸
  }
  scenery(seed) {
    this.lamps = []; this.pools = [];
    for (let z = -12.4, i = 0; z < this.end + 30; z += 8.4, i++) {
      const s = z > this.end - 2 && z < this.end + 9 ? 1 : i % 2 ? 1 : -1, x = this.cx(z) + s * 1.42, l = meshOf(parts('lamp')), b = meshOf(parts('bulb')); l.add(b); l.position.set(x, 0, z); l.rotation.y = s > 0 ? Math.PI : 0; this.props.add(l); this.lamps.push(b); (this.posts ??= []).push(l);
      const p = new T.Mesh(new T.PlaneGeometry(5.2, 5.2), new T.MeshBasicMaterial({ map: radial(), color: '#ffcf87', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); p.rotation.x = -Math.PI / 2; p.position.set(x - s * .56, .03, z); p.renderOrder = 1; this.root.add(p); this.pools.push(p.material);
    }
    const K = ['tree', 'bush', 'grass', 'tree2', 'stone', 'grass', 'bush'];
    for (let z = -18, i = 0; z < this.end + 34; z += 1.7, i++) { const a = hash(this.date + 't' + i), b = hash(this.date + 'u' + i); if (a < .3) continue; const s = b > .5 ? 1 : -1, k = K[Math.floor(hash(this.date + 'k' + i) * K.length)], x = this.cx(z) + s * (k.startsWith('tree') ? 5.6 + a : 4.7 + a * 1.4); if (this.spots.some(q => Math.hypot(q.pos.x - x, q.pos.z - z) < q.r + .6)) continue; const m = meshOf(parts(k)); m.position.set(x, 0, z); m.scale.setScalar(.8 + b * .5); m.rotation.y = a * 6; this.props.add(m); }
  }
  hourAt(z) { const H = this.hours; if (z <= H[0][0]) return H[0][1]; for (let i = 1; i < H.length; i++) if (z <= H[i][0]) return lerp(H[i - 1][1], H[i][1], (z - H[i - 1][0]) / (H[i][0] - H[i - 1][0] || 1)); return H[H.length - 1][1]; }
  dispose() { this.root.traverse(o => { if (o.isInstancedMesh) o.dispose(); if (o.material?.map && o.material.map !== radial()) { /* 共用材質不釋放 */ } }); this.root.removeFromParent(); }
}

export class WorldView {
  constructor(renderer, cb) {
    this.cb = cb; this.scene = new T.Scene(); this.scene.background = new T.Color('#f5f2ed'); this.camera = new T.PerspectiveCamera(24, 1, 1, 200);
    this.hemi = new T.HemisphereLight('#fff', '#ddd', 1.6); this.sun = new T.DirectionalLight('#fff', 2.5); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -11, right: 11, top: 14, bottom: -14, near: 1, far: 60 }); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0005; this.sun.shadow.normalBias = .03;
    this.warm = new T.PointLight('#ffc987', 0, 15, 1.1); this.scene.add(this.hemi, this.sun, this.sun.target, this.warm);
    this.shadowM = new T.ShadowMaterial({ opacity: .2 }); this.ground = new T.Mesh(new T.PlaneGeometry(70, 90), this.shadowM); this.ground.rotation.x = -Math.PI / 2; this.ground.receiveShadow = true; this.scene.add(this.ground);
    this.car = new Charlie(renderer); this.scene.add(this.car.group); this.carHit = new T.Mesh(new T.BoxGeometry(1.6, 1.4, 3.6), new T.MeshBasicMaterial({ visible: false })); this.carHit.position.y = .6; this.carHit.userData.car = true; this.car.group.add(this.carHit);
    this.beams = [-1, 1].map(s => { const m = new T.Mesh(new T.PlaneGeometry(2.3, 5.4).translate(0, 0, 0), new T.MeshBasicMaterial({ map: beam(), color: '#ffe7b0', transparent: true, opacity: 0, blending: T.AdditiveBlending, depthWrite: false })); m.rotation.x = -Math.PI / 2; m.position.set(s * .42, .035, 4.25); m.renderOrder = 1; this.car.group.add(m); return m; });
    this.s = 0; this.v = 0; this.sky = {}; this.mode = 'road'; this.focus = null; this.f = 0; this.orbit = { a: 0, e: 0 }; this.orbitV = 0; this.slide = 0; this.look = new T.Vector3(); this.ray = new T.Raycaster(); this.xr = 0; this.auto = null; this.sheet = 0; this.t = 0;
  }
  setDay(date, events, opts = {}, dir = 0) {
    const old = this.day; this.day = new DayRoad(date, events, opts); this.scene.add(this.day.root);
    if (old) { if (dir) { this.old = old; this.slide = dir; this.day.root.position.x = dir * 26; } else old.dispose(); }
    const start = this.day.nowZ ?? 0; this.v = 0; this.focus = null;
    if (opts.keep) this.s = clamp(this.s, 0, this.max()); else if (opts.intro && this.day.nowZ) { this.s = Math.max(0, start - 46); this.auto = { from: this.s, to: start, t: 0, d: clamp(start / 16, 1.2, 3.2) }; } else this.s = opts.nowIndex != null ? start : 1.2;
    this.day.spots.forEach(p => { if (opts.keep && p.z < this.s + 8) { p.pop = 1; p.born = true; } }); stage.draw();
  }
  max() { return this.day.end + 1.2; }
  resize(w, h) { this.camera.aspect = w / h; this.camera.updateProjectionMatrix(); const v = Math.tan(this.camera.fov * Math.PI / 360); this.dist = Math.max(10.2 / (2 * v * this.camera.aspect), 14.5 / (2 * v)); this.fitW = 2 * v * this.camera.aspect; this.fitH = 2 * v; }
  drag(dy) { this.auto = null; const k = 1 / this.pxPerUnit(); const m = this.max(), R = this.reach || [.6, .6], o = this.s < 0 || this.s > m ? .5 : 1; this.s = clamp(this.s + dy * k * o, -R[0], m + R[1]); this.v = dy * k * 60; stage.draw(); }
  fling(v) { this.v = clamp(v / this.pxPerUnit(), -60, 60); stage.draw(); }
  pxPerUnit() { return stage.h / (this.fitH * this.dist) * .72; }
  turn(dx, dy) { this.orbit.a += dx * .011; this.orbit.e = clamp(this.orbit.e + dy * .006, -.3, .75); this.orbitV = dx * .6; stage.draw(); }
  pick(px, py) {
    const n = new T.Vector2(px / stage.w * 2 - 1, -(py / stage.h) * 2 + 1); this.ray.setFromCamera(n, this.camera);
    if (this.focus?.car) { const L = []; this.car.group.traverse(o => { if (o.isMesh && o.userData.part) L.push(o); }); const H = this.ray.intersectObjects(L, false).filter(h => this.xr < .5 || !['body', 'windshield'].includes(h.object.userData.part)); return H.length ? { part: H[0].object.userData.part } : null; }
    const L = [this.carHit, this.day.homeHit, this.day.gymHit, this.day.dogHit, ...this.day.spots.filter(p => p.born).map(p => p.hit)]; const H = this.ray.intersectObjects(L, false); if (!H.length) return null; const u = H[0].object.userData; return u.car ? { car: true } : u.dog || (u.home && H.some(h => h.object.userData.dog)) ? { dog: true } : u.gym || (u.home && H.some(h => h.object.userData.gym)) ? { gym: true } : u.home ? { home: true } : { spot: u.spot };
  }
  focusOn(f) { this.auto = null; this.v = 0; this.focus = f; this.orbit.a = f?.car ? .55 : 0; this.orbit.e = f?.car ? -.12 : 0; this.orbitV = 0; if (f?.spot && Math.abs(f.spot.z - this.s) > 7) this.s = f.spot.z - 1; stage.draw(); }
  past() { return this.s > this.max() + 2.1 ? 1 : this.s < -2.1 ? -1 : 0; } // 開過家門口，或倒車倒過早上
  roll(a, b, d) { this.s = a; this.v = 0; this.auto = { from: a, to: b, t: 0, d }; stage.draw(); }
  goto(z, d = .9) { this.auto = { from: this.s, to: clamp(z, 0, this.max()), t: 0, d }; stage.draw(); }
  tick(dt) {
    if (!this.day) return false; this.t += dt; let more = false; const D = this.day, s0 = this.s;
    if (this.auto) { const a = this.auto; a.t += dt / a.d; const k = clamp(a.t, 0, 1), e = k < .5 ? 4 * k ** 3 : 1 - (-2 * k + 2) ** 3 / 2; this.s = lerp(a.from, a.to, e); more = true; if (k >= 1) this.auto = null; }
    else if (Math.abs(this.v) > .02 && !this.held) { this.s += this.v * dt; this.v *= Math.exp(-2.6 * dt); more = true; }
    if (!this.held && !this.auto) { if (this.s < 0) { this.s = damp(this.s, 0, 9, dt); this.v = 0; more = true; } if (this.s > this.max()) { this.s = damp(this.s, this.max(), 9, dt); this.v = 0; more = true; } }
    // 車
    const ds = this.s - s0, c = this.car.group, z = this.s, x = D.cx(z), tan = Math.atan2(D.cx(z + .35) - D.cx(z - .35), .7); c.position.set(x + (this.old ? D.root.position.x : 0), Math.abs(ds) > .002 ? Math.sin(this.t * 38) * .006 : 0, z); c.rotation.y = tan; this.car.roll(ds); this.car.steer(clamp((Math.atan2(D.cx(z + 1.6) - D.cx(z + .9), .7) - tan) * 1.4, -.5, .5));
    if (this.old) { this.slide = damp(this.slide, 0, 6.5, dt); D.root.position.x = this.slide * 26; this.old.root.position.x = (this.slide - Math.sign(this.slide || 1)) * 26; if (Math.abs(this.slide) < .004) { D.root.position.x = 0; this.old.dispose(); this.old = null; this.slide = 0; } more = true; }
    // 東西冒出來
    for (const p of D.spots) { if (!p.born && p.z < this.s + 9.2) p.born = true; if (p.born && p.pop < 1) { p.pop = Math.min(1, p.pop + dt * 2.1); p.g.scale.setScalar(Math.max(.0001, back(p.pop))); more = true; } else if (p.born && p.g.scale.x !== 1) p.g.scale.setScalar(1); }
    if (D.dog && D.homeG.visible && this.s > this.max() - 16 && D.dog.tick(dt, this.t) && !(stage.soft && D.dog.t > 5)) more = true;
    // 天光
    const h = this.hour = D.hourAt(this.s), S = skyAt(h, this.sky); const night = S.lamp;
    this.scene.background.copy(S.bg); this.hemi.color.copy(S.up); this.hemi.groundColor.copy(S.down); this.hemi.intensity = S.hemi; this.sun.color.copy(S.sun); this.sun.intensity = S.sunI; const a = (clamp(h, 6, 18) - 12) / 6; const nx = night > .6 ? -.55 : a * 1.05; this.sun.position.set(c.position.x + nx * 16, 14 - Math.abs(night > .6 ? .2 : a) * 5.5, z + 9); this.sun.target.position.set(c.position.x, 0, z + 2); this.shadowM.opacity = lerp(.2, .34, night); this.shadowM.color.set(night > .5 ? '#060a16' : '#2a1c10');
    this.warm.intensity = night * 26; this.warm.position.set(c.position.x, 4.2, z + 2.2);
    D.roadM.color.copy(S.bg).multiplyScalar(night > .5 ? .62 : .74); D.dashM.opacity = lerp(.8, .5, night); D.paintM?.forEach(m => { m.opacity = lerp(.9, .6, night); }); D.pools.forEach(m => { m.opacity = night * .5; }); D.lamps.forEach(b => { b.visible = night > .15; }); this.beams.forEach(b => { b.material.opacity = night * .5; }); this.car.night(night); D.spots.forEach(p => { p.disc.material.opacity = (p.ghost ? .22 : .3) * lerp(1, .45, night); });
    this.ground.position.set(0, 0, z);
    D.posts?.forEach(l => { l.visible = !((this.focus?.spot || this.focus?.home || this.focus?.dog) && this.f > .3); }); if (D.homeG) D.homeG.visible = !(this.focus && !this.focus.home && !this.focus.dog && this.f > .25);
    { const t = this.focus?.car || this.s < this.max() - .9 ? 1 : 0; this.antT = damp(this.antT ?? t, t, 2.4, dt); if (Math.abs(this.antT - t) > .004) more = true; else this.antT = t; this.car.antenna(this.antT); } // 開著天線升起來，到家熄火收回去
    // 鏡頭
    { const y = Math.max(.001, 1 - (this.focus?.car || this.sink > .01 ? this.sink = damp(this.sink || 0, this.focus?.car ? 1 : 0, 7, dt) : 0)); D.props.scale.y = y; D.props.visible = y > .02; if (y < .999 && y > .003) more = true; }
    const want = this.focus ? 1 : 0; this.f = damp(this.f, want, 6, dt); if (Math.abs(this.f - want) > .002) more = true; else this.f = want;
    const xr = this.focus?.car && this.focus.xray ? 1 : 0; const px = this.xr; this.xr = damp(this.xr, xr, 7, dt); if (Math.abs(this.xr - xr) < .004) this.xr = xr; else more = true; if (this.xr !== px) this.car.setXray(this.xr);
    if (this.focus && Math.abs(this.orbitV) > .01) { this.orbit.a += this.orbitV * dt; this.orbitV *= Math.exp(-3 * dt); more = true; }
    const el0 = 43 * Math.PI / 180, tgt = V1.set(D.cx(z + 2.4) * .8 + .12 + (this.old ? 0 : 0), 0, z + 2.5); let dist = this.dist, el = el0, az = -.1;
    if (this.focus) {
      const F = this.focus, p = F.car ? V2.copy(c.position).setY(.42) : F.dog ? D.dog.group.getWorldPosition(V2).setY(.55) : F.home ? V2.copy(D.homeG.position).setY(.9) : V2.copy(F.spot.pos).setY(F.spot.e.press || F.spot.e.pic ? 1.3 : .55); const size = F.car ? 3.9 : F.dog ? 2.9 : F.home ? 5.6 : F.spot.e.press || F.spot.e.pic ? 4.9 : F.spot.r * 2 + 1.0; const d2 = Math.max(size / this.fitW, size * .95 / this.fitH);
      const e = this.f; tgt.lerp(p, e); dist = lerp(dist, d2, e); el = lerp(el0, clamp(.46 + this.orbit.e, .12, 1.25), e); az = lerp(az, (F.car ? 0 : -.1) + this.orbit.a, e);
      if (!F.car && F.spot && !F.spot.e.press && !F.spot.e.pic) { F.spot.holder.rotation.y += dt * .35 * e; more = true; }
    }
    if (this.lastF && this.lastF !== this.focus?.spot) this.lastF.holder.rotation.y = 0; this.lastF = this.focus?.spot || null;
    this.camera.position.set(tgt.x + Math.sin(az) * Math.cos(el) * dist, tgt.y + Math.sin(el) * dist, tgt.z + Math.cos(az) * Math.cos(el) * dist); this.camera.lookAt(tgt);
    const off = this.f * (this.sheet || 0); if (off > .5) this.camera.setViewOffset(stage.w, stage.h, 0, off, stage.w, stage.h); else this.camera.clearViewOffset();
    this.cb.hud?.(h, this.s / this.max(), S); return more;
  }
}
const V1 = new T.Vector3(), V2 = new T.Vector3();
