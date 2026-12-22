// 刺青部位：身上哪裡做過，照片就掛在哪裡。點照片看作品，點身體任何地方可以試貼、預約。
import * as T from '../vendor/three.js';
import { stage, damp, clamp } from './stage.js';
import { Body } from './body.js';
import { openSheet, closeSheet, openPage, esc } from './app.js';
import { store } from './store.js';
import { album, fill } from './photos.js';
import { book } from './book.js';
import { placeName, group, DONE } from './place.js';
import { tick } from './feel.js';

const TOP = 84, FOV = 20, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
// 部位、骨頭兩端、走到哪裡、從哪個方向看（x 往身體左邊，z 往前）
const AT = [['肩', 'lsh', 'lel', .06, [.7, .55, .5], 1], ['上臂', 'lsh', 'lel', .5, [.8, 0, .6], 1], ['側腰', null, null, .3, [1, 0, .12], 1], ['大腿', 'lul', 'lkn', .45, [.55, 0, .85], 1], ['背', null, null, .8, [-.32, .05, -1], -1], ['前臂', 'rel', 'rha', .5, [-.75, 0, .65], -1], ['後腰', null, null, .24, [-.3, 0, -1], -1], ['小腿', 'rkn', 'ran', .36, [-.8, 0, .5], -1]];
class SpotView {
  constructor() {
    this.scene = new T.Scene(); this.scene.background = new T.Color('#e4ddd0'); this.camera = new T.PerspectiveCamera(FOV, 1, 5, 2000); this.scene.add(new T.HemisphereLight('#ffffff', '#b9a78f', 1.35)); this.key = new T.DirectionalLight('#fff4e4', 2.25); this.rim = new T.DirectionalLight('#ffffff', .7); this.scene.add(this.key, this.key.target, this.rim, this.rim.target);
    this.mat = new T.MeshStandardMaterial({ color: '#dfb18e', roughness: .66 }); this.mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cov;varying float vCov;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCov=cov;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCov;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.108,.1),smoothstep(-.12,.12,vCov));'); };
    this.az = this.azW = .3; this.el = this.elW = .05; this.zoom = this.zoomW = 1; this.y = this.yW = 88; this.vaz = 0; this.ray = new T.Raycaster(); this.lift = 0;
  }
  async ready() {
    if (this.body) return; const b = this.body = await Body.load(); b.shape({ build: 0 }); this.mesh = new T.Mesh(b.geo, this.mat); this.scene.add(this.mesh); const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(60,40,20,.4)'); g.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const f = new T.Mesh(new T.PlaneGeometry(120, 90), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = -.3; this.scene.add(f);
    this.dot = new T.Mesh(new T.RingGeometry(1.5, 2.1, 40), new T.MeshBasicMaterial({ color: '#b23a2a', depthTest: false, transparent: true, side: T.DoubleSide })); this.dot.renderOrder = 5; this.dot.visible = false; this.scene.add(this.dot); this.scene.updateMatrixWorld(true);
    this.pts = AT.map(([k, a, z, t, d, side]) => { const s = b.scale, o = new T.Vector3(...d).normalize(), m = a ? new T.Vector3(...b.J[a]).lerp(new T.Vector3(...b.J[z]), t).multiplyScalar(s) : new T.Vector3(0, (b.J.lul[1] + (b.J.lsh[1] - b.J.lul[1]) * t) * s, 0); if (!a && Math.abs(d[2]) > .5) m.x = d[0] * 14; this.ray.set(m.clone().addScaledVector(o, 60), o.clone().negate()); const h = this.ray.intersectObject(this.mesh, false)[0]; return { k, side, a: h ? this.anchor(h) : { p: m, n: o } }; });
  }
  anchor(h) { const b = this.body, i = b.index, t = h.faceIndex, n = new T.Vector3(), v = [0, 1, 2].map(k => { const j = i[t * 3 + k] * 3; n.x += b.nor[j]; n.y += b.nor[j + 1]; n.z += b.nor[j + 2]; return new T.Vector3().fromArray(b.pos, j); }), o = new T.Vector3(); T.Triangle.getBarycoord(h.point, ...v, o); return { tri: t, k: [o.x, o.y, o.z], p: h.point.clone(), n: n.normalize(), bone: b.axisAt(h.point.x, h.point.y, h.point.z, new T.Vector3()) }; }
  resize(w, h) { this.camera.aspect = w / h; const free = Math.max(200, h - TOP - 78), v = 2 * Math.tan(FOV / 2 * Math.PI / 180); this.d0 = Math.max(180 / (v * free / h), 128 / (v * Math.min(w, 760) / h)); this.off = (64 + 14 - TOP) / 2; this.camera.updateProjectionMatrix(); }
  pick(x, y) { this.ray.setFromCamera(new T.Vector2(x / stage.w * 2 - 1, -(y / stage.h) * 2 + 1), this.camera); return this.ray.intersectObject(this.mesh, false)[0] || null; }
  turn(a) { while (a - this.azW > Math.PI) a -= 2 * Math.PI; while (a - this.azW < -Math.PI) a += 2 * Math.PI; this.azW = a; this.vaz = 0; stage.draw(); }
  focus(a) { if (a) { this.turn(Math.atan2(a.n.x, a.n.z)); this.yW = clamp(a.p.y, 40, 140); this.zoomW = 1.8; this.dot.visible = true; this.dot.position.copy(a.p).addScaledVector(a.n, .4); this.dot.lookAt(a.p.clone().addScaledVector(a.n, 10)); } else { this.yW = 88; this.zoomW = 1; this.dot.visible = false; } stage.draw(); }
  tick(dt) {
    if (!this.mesh) return false; let more = false; if (!this.spin && Math.abs(this.vaz) > .02) { this.azW += this.vaz * dt; this.vaz *= Math.exp(-3 * dt); more = true; } const s = (k, w, r = 6) => { const v = damp(this[k], this[w], r, dt); if (Math.abs(v - this[w]) > .0008 * Math.max(1, Math.abs(this[w]))) more = true; this[k] = v; }; s('az', 'azW', this.spin ? 22 : 6); s('el', 'elW', 12); s('zoom', 'zoomW'); s('y', 'yW');
    const d = this.d0 / this.zoom, c = this.camera; c.position.set(Math.sin(this.az) * Math.cos(this.el) * d, this.y + Math.sin(this.el) * d, Math.cos(this.az) * Math.cos(this.el) * d); c.lookAt(0, this.y, 0); c.setViewOffset(stage.w, stage.h, 0, this.off + this.lift, stage.w, stage.h); c.updateMatrixWorld(); const L = (l, a, e) => { l.position.set(Math.sin(this.az + a) * Math.cos(e) * 300, this.y + Math.sin(e) * 300, Math.cos(this.az + a) * Math.cos(e) * 300); l.target.position.set(0, this.y, 0); l.target.updateMatrixWorld(); }; L(this.key, -.75, .72); L(this.rim, 2.5, .3); place(); return more;
  }
}
let V, el; const v3 = new T.Vector3(), idx = f => store.gallery.t.findIndex(q => q[1] === `tattoo-${f}.jpg`), cell = f => { const i = idx(f); return `background-position:${i % 5 * 25}% ${Math.floor(i / 5) / 4 * 100}%`; };
function build() { el.innerHTML = '<svg></svg>' + V.pts.map((q, i) => `<button class="spot" data-i="${i}"><i style="${cell(DONE[q.k][0])}"></i><b>${q.k}</b><u>${DONE[q.k].length}</u></button>`).join('') + '<p class="spot-h">點身體，哪裡都可以試貼</p>'; el.querySelectorAll('.spot').forEach(b => { b.onclick = () => { const q = V.pts[+b.dataset.i]; tick(); open_(q.a, q.k); }; }); }
function place() { // 照片排在兩邊，線拉到那個部位
  if (!el || el.hidden) return; const off = V.zoomW > 1.1, svg = el.firstChild; el.classList.toggle('off', off); if (off) return; const B = [...el.querySelectorAll('.spot')], w = Math.min(stage.w, 760), x0 = (stage.w - w) / 2, top = TOP + 34, bot = stage.h - 64 - 74, L = [], R = []; V.pts.forEach((q, i) => { v3.copy(q.a.p).project(V.camera); const c = V.camera.position, f = q.a.n.x * (c.x - q.a.p.x) + q.a.n.z * (c.z - q.a.p.z) > 0; const o = { i, x: (v3.x + 1) / 2 * stage.w, y: (1 - v3.y) / 2 * stage.h, f, b: B[i] }; (q.side > 0 ? R : L).push(o); });
  const S = []; [[L, x0 + 44], [R, x0 + w - 44]].forEach(([G, X]) => { G.sort((a, b) => V.pts[b.i].a.p.y - V.pts[a.i].a.p.y).forEach((o, n) => { const y = top + (bot - top) * n / (G.length - 1); o.b.style.transform = `translate(${X - 36}px,${y - 36}px)`; o.b.classList.toggle('far', !o.f); const s = X < stage.w / 2 ? 1 : -1; S.push(`<path d="M${X + 31 * s} ${y}L${o.x.toFixed(1)} ${o.y.toFixed(1)}"${o.f ? '' : ' class="far"'}/>${o.f ? `<circle cx="${o.x.toFixed(1)}" cy="${o.y.toFixed(1)}" r="3"/>` : ''}`); }); }); svg.innerHTML = S.join('');
}
function open_(a, k) { // 一個部位：作品、試貼、預約
  const nm = k || placeName(V.body, a), g = k || group(nm), F = (DONE[g] || []).map(f => store.gallery.t[idx(f)]).filter(Boolean); V.focus(a); V.lift = 0; const b = openSheet(`<h2>${esc(nm)}</h2><div class="cta"><button class="pill dark" data-t>試貼在這裡</button><button class="pill dark" data-b>約這個部位</button></div>${album(F)}`, () => { V.focus(null); V.lift = 0; }); V.lift = innerWidth < 900 ? Math.min(document.querySelector('#sheet').offsetHeight, stage.h * .56) / 2 - 30 : 0; fill(b, F);
  b.querySelector('[data-t]').onclick = () => openPage('tattoo', { at: { tri: a.tri, k: a.k } }); b.querySelector('[data-b]').onclick = () => book('tattoo', { place: nm }); stage.draw();
}
let g0 = null; const ptr = {
  down(e, P) { V.vaz = 0; if (P.size === 2) { const [a, b] = [...P.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: V.zoomW }; } else { g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), v: 0 }; V.spin = true; } },
  move(e, P) { if (!g0) return; if (g0.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()]; V.zoomW = clamp(g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch, 1, 3); stage.draw(); return; } const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly, dt = Math.max(1, performance.now() - (g0.pt || g0.t)); if (Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 7) g0.mv = true; if (!g0.mv) return; V.azW -= dx * .011; if (V.zoomW > 1.05) V.yW = clamp(V.yW + dy * 178 / stage.h / V.zoomW, 12, 160); else V.elW = clamp(V.elW + dy * .004, -.25, .7); g0.v = .6 * g0.v - .4 * dx * .011 / dt * 1000; g0.pt = performance.now(); g0.lx = e.clientX; g0.ly = e.clientY; stage.draw(); },
  up(e, P) { if (P.size) return; V.spin = false; const g = g0; g0 = null; if (!g || g.pinch) return; if (g.mv) { if (performance.now() - (g.pt || 0) < 80) V.vaz = clamp(g.v, -9, 9); stage.draw(); return; } if (performance.now() - g.t > 600) return; const h = V.pick(e.clientX, e.clientY); if (h) { tick(); open_(V.anchor(h)); } else { closeSheet(); V.focus(null); } },
  wheel(e) { V.zoomW = clamp(V.zoomW * Math.exp(-e.deltaY * .0012), 1, 3); stage.draw(); },
};
export const hand = () => ptr;
export async function open(host) { el = host; V ||= new SpotView(); await V.ready(); if (!el.children.length) build(); V.focus(null); V.zoom = 1; V.lift = 0; V.az = still() ? .3 : -1.1; V.azW = .3; el.hidden = false; stage.show(V); return V; }
export function leave() { if (el) el.hidden = true; }
export const __sp = { get V() { return V; }, open_ };
