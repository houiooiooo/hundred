// 整個月：每一天是一座小島
import * as T from '../vendor/three.js';
import { stage, damp, clamp, back } from './stage.js';
import { parts } from './things.js';
import { meshOf } from './kit.js';
import { hash } from './store.js';

const TOP = { food: '#e9d9b8', work: '#c9c4b8', car: '#b9bcb8', dog: '#c3d0a2', music: '#a99bc0', tattoo: '#d9aa96', body: '#b9cbd0', read: '#e2cfa6', life: '#b8c99a' };

export class MonthView {
  constructor(cb) {
    this.cb = cb; this.scene = new T.Scene(); this.scene.background = new T.Color('#dfe7e6'); this.camera = new T.OrthographicCamera(-1, 1, 1, -1, .1, 200);
    this.scene.add(new T.HemisphereLight('#ffffff', '#cfc6b2', 1.75)); const s = new T.DirectionalLight('#fff3dc', 2.3); s.position.set(-14, 22, 12); s.castShadow = true; s.shadow.mapSize.set(2048, 2048); s.shadow.radius = 4; s.shadow.normalBias = .03; this.sun = s; this.scene.add(s, s.target);
    this.y = 0; this.v = 0; this.root = new T.Group(); this.scene.add(this.root); this.ray = new T.Raycaster(); this.t = 0;
  }
  set(month, days, today) {
    this.scene.remove(this.root); this.root = new T.Group(); this.scene.add(this.root); this.month = month; this.isles = []; this.t = 0;
    const [y, m] = month.split('-').map(Number), n = new Date(y, m, 0).getDate(); this.cols = stage.w > 900 ? 8 : 4; this.rows = Math.ceil(n / this.cols);
    const seaM = new T.MeshStandardMaterial({ color: '#ffffff', roughness: .9 });
    for (let d = 1; d <= n; d++) {
      const date = `${month}-${String(d).padStart(2, '0')}`, ev = days[date] || [], g = new T.Group(), c = (d - 1) % this.cols, r = Math.floor((d - 1) / this.cols); g.position.set((c - (this.cols - 1) / 2) * 4.3, 0, r * 5.6); this.root.add(g);
      const R = ev.length ? clamp(1.05 + ev.length * .045, 1.1, 1.72) : .5; const cnt = {}; ev.forEach(e => { cnt[e.g] = (cnt[e.g] || 0) + (e.g === 'food' ? .55 : 1); }); const lead = Object.entries(cnt).sort((a, b) => b[1] - a[1])[0]?.[0];
      const soil = new T.Mesh(new T.CylinderGeometry(R, R * .5, 1.0, 40), new T.MeshStandardMaterial({ color: ev.length ? '#a98e6d' : '#cfd4cf', roughness: 1 })); soil.position.y = -.56; const top = new T.Mesh(new T.CylinderGeometry(R, R, .12, 40), new T.MeshStandardMaterial({ color: ev.length ? TOP[lead] || TOP.life : '#dde2dc', roughness: 1 })); top.receiveShadow = soil.receiveShadow = true; soil.castShadow = true; g.add(soil, top);
      const seen = new Map(); ev.forEach(e => e.kind.slice(0, 2).forEach(k => { const w = .4 + hash(date + k); if (!seen.has(k) || seen.get(k) < w) seen.set(k, w); }));
      const pick = [...seen.entries()].sort((a, b) => b[1] - a[1]).slice(0, ev.length > 8 ? 4 : 3).map(x => x[0]); const P = pick.length === 1 ? [[0, 0]] : pick.length === 2 ? [[-.5, -.1], [.52, .2]] : pick.length === 3 ? [[-.52, -.32], [.56, -.2], [-.02, .62]] : [[-.6, -.5], [.56, -.5], [-.5, .55], [.6, .5]];
      pick.forEach((k, i) => { const o = meshOf(parts(k, k.startsWith('dog'))); o.position.set(P[i][0] * R * .84, .06, P[i][1] * R * .84); o.scale.setScalar((pick.length > 3 ? .74 : pick.length === 1 ? 1.1 : .86) * (R / 1.5)); o.rotation.y = -.15 + (i % 2) * .3; g.add(o); });
      const hit = new T.Mesh(new T.CylinderGeometry(2, 2, 2.4, 8), new T.MeshBasicMaterial({ visible: false })); hit.userData.date = date; g.add(hit); g.scale.setScalar(.001); this.isles.push({ g, date, d, ev, hit, r, c, now: date === today });
    }
    const i = this.isles.findIndex(q => q.now); this.resize(stage.w, stage.h); this.y = i >= 0 ? clamp(this.isles[i].r * 5.6 * this.k - stage.h * .45, 0, this.maxY()) : 0; this.v = 0; stage.draw();
  }
  resize(w, h) { this.wu = this.cols * 4.3 + .9; if (w > 900) this.wu = Math.max(this.wu, 38); const hu = this.wu * h / w; Object.assign(this.camera, { left: -this.wu / 2, right: this.wu / 2, top: hu / 2, bottom: -hu / 2 }); this.camera.updateProjectionMatrix(); this.hu = hu; this.k = w / this.wu * Math.sin(EL); this.rowPx = 5.6 * this.k; }
  maxY() { return Math.max(0, this.rows * this.rowPx - stage.h + 230); }
  drag(dy) { this.y += dy; this.v = dy * 60; stage.draw(); }
  fling(v) { this.v = v; stage.draw(); }
  pick(px, py) { this.ray.setFromCamera(new T.Vector2(px / stage.w * 2 - 1, -(py / stage.h) * 2 + 1), this.camera); const H = this.ray.intersectObjects(this.isles.map(i => i.hit), false); return H.length ? { date: H[0].object.userData.date } : null; }
  tick(dt) {
    let more = false; this.t += dt;
    if (Math.abs(this.v) > 4 && !this.held) { this.y += this.v * dt; this.v *= Math.exp(-3 * dt); more = true; }
    const M = this.maxY(); if (!this.held) { if (this.y < 0) { this.y = damp(this.y, 0, 10, dt); more = Math.abs(this.y) > .3; } if (this.y > M) { this.y = damp(this.y, M, 10, dt); more = Math.abs(this.y - M) > .3; } }
    this.isles.forEach((q, i) => { const p = clamp((this.t - i * .016) * 2.6, 0, 1); if (p < 1) more = true; q.g.scale.setScalar(Math.max(.001, back(p))); });
    const cz = (this.y + stage.h / 2 - 150) / this.k; this.camera.position.set(0, Math.sin(EL) * 60, cz + Math.cos(EL) * 60); this.camera.lookAt(0, 0, cz);
    this.sun.position.set(-14, 24, cz + 12); this.sun.target.position.set(0, 0, cz); Object.assign(this.sun.shadow.camera, { left: -this.wu / 2 - 2, right: this.wu / 2 + 2, top: this.hu, bottom: -this.hu, near: 1, far: 90 }); this.sun.shadow.camera.updateProjectionMatrix();
    this.camera.updateMatrixWorld(); this.cb.labels?.(this.isles.map(q => { const v = V.copy(q.g.position); v.z += 2.15; v.project(this.camera); return { d: q.d, x: (v.x + 1) / 2 * stage.w, y: (1 - v.y) / 2 * stage.h, now: q.now }; })); return more;
  }
}
const EL = 48 * Math.PI / 180, V = new T.Vector3();
