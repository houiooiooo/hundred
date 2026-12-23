// 「聲音」：桌上一顆蛋、一個盤，點哪個就去哪個。不寫字
import * as T from '../vendor/three.js';
import { stage, clamp, ease } from './stage.js';
import { Kit, meshOf } from './kit.js';
import { hear } from './app.js';
import { tick as buzz } from './feel.js';

const EL = .93, FOV = 24, still = () => stage.soft || matchMedia('(prefers-reduced-motion:reduce)').matches, skin = () => { try { return localStorage.getItem('bw.z.skin') || 'blue'; } catch { return 'blue'; } };

function wave() { // 盤上那塊螢幕：一段波形
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = 512; c.height = 168; x.fillStyle = '#0d1016'; x.fillRect(0, 0, 512, 168); const r = i => { const v = Math.sin(i * 12.9898) * 43758.5453; return v - Math.floor(v); };
  for (let i = 0; i < 124; i++) { const b = i % 16, k = Math.exp(-b * .32), h = 10 + 58 * k + 22 * r(i) * (1 - k); x.fillStyle = b < 3 ? '#e4573f' : b % 4 ? '#5f8fd0' : '#efe2c6'; x.fillRect(8 + i * 4, 84 - h, 2.6, h * 2); } x.fillStyle = '#fffaf0'; x.fillRect(254, 8, 3, 152);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
function metal() { // 轉盤那圈髮絲金屬：亮的地方跟著光，不跟著轉
  const c = document.createElement('canvas'), x = c.getContext('2d'), R = 256; c.width = c.height = 512; for (let a = 0; a < 720; a++) { const t = a / 720 * Math.PI * 2, v = Math.max(0, Math.cos(2 * (t - .72))) ** 5, u = Math.max(0, Math.cos(2 * (t - 2.25))) ** 9 * .35, l = Math.round(58 + 104 * v + 60 * u); x.fillStyle = `rgb(${l + 5},${l},${l - 5})`; x.beginPath(); x.moveTo(R, R); x.arc(R, R, R, t, t + .0125); x.fill(); }
  x.lineWidth = 1; for (let r = 90; r < 256; r += 3) { x.strokeStyle = r % 2 ? 'rgba(0,0,0,.1)' : 'rgba(255,255,255,.05)'; x.beginPath(); x.arc(R, R, r, 0, 7); x.stroke(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; return t;
}
const ring = (k, r, t, c, o) => k.add(new T.TorusGeometry(r, t, 14, 110), c, { rx: Math.PI / 2, ...o });
function deck() { // 一台播放機
  const O = new T.Group(), g = new T.Group(), k = new Kit(), top = .2, Z = .24; O.add(g); g.scale.setScalar(.94);
  k.box(1.84, .2, 2.34, '#211e1c', { y: .1, r: .06 }).box(1.74, .02, 2.24, '#2c2826', { y: top, r: .01 }).box(1.44, .09, .52, '#171514', { y: top + .045, z: -.83, rx: .17, r: .03 });
  k.cyl(.7, .73, .06, '#141211', { y: top + .03, z: Z, n: 96 }); ring(k, .7, .011, '#a39a8d', { y: top + .06, z: Z });
  [['#f0a03c', .7], ['#46c07a', .97]].forEach(([c, z]) => ring(k.cyl(.088, .093, .04, '#141211', { x: -.75, y: top + .02, z, n: 48 }), .078, .01, c, { x: -.75, y: top + .042, z, layer: 'glow' }));
  ['#e5533d', '#e9b13b', '#43b0a0', '#8d7bea'].forEach((c, i) => k.box(.15, .025, .065, c, { x: -.36 + i * .24, y: top + .018, z: 1.065, r: .012, layer: 'glow' }));
  k.box(.028, .012, .62, '#0e0d0c', { x: .77, y: top + .012, z: .72, r: .005 }).box(.12, .05, .065, '#e0d8cb', { x: .77, y: top + .035, z: .8, r: .014 }); g.add(meshOf(k.build()));
  const s = new T.Mesh(new T.PlaneGeometry(1.32, .4), new T.MeshBasicMaterial({ map: wave(), toneMapped: false })); s.rotation.x = -Math.PI / 2 + .17; s.position.set(0, top + .0925, -.822); g.add(s);
  const m = new T.Mesh(new T.CylinderGeometry(.62, .67, .07, 96), [new T.MeshStandardMaterial({ color: '#2d2926', roughness: .6 }), new T.MeshStandardMaterial({ map: metal(), roughness: .5 }), new T.MeshStandardMaterial({ color: '#2d2926' })]); m.position.set(0, top + .085, Z); m.castShadow = true; m.receiveShadow = true; g.add(m);
  const w = new Kit(); for (let i = 0; i < 30; i++) { const a = i / 30 * Math.PI * 2; w.cyl(.022, .022, .005, '#1b1816', { x: Math.cos(a) * .53, y: .002, z: Math.sin(a) * .53, n: 16 }); } w.cyl(.28, .29, .018, '#100e0d', { y: .009, n: 72 }).box(.02, .006, .2, '#fff4e2', { y: .02, z: -.15, r: .003, layer: 'glow' }); ring(w, .285, .007, '#c0b6a8', { y: .016 });
  const j = meshOf(w.build()); j.position.set(0, top + .121, Z); g.add(j); return { g: O, j };
}
function egg() { // 躺在桌上，尖的那頭朝上面。畫從正面貼上去，看不到接縫
  const R = .79, geo = new T.SphereGeometry(R, 80, 60), p = geo.attributes.position, uv = geo.attributes.uv, v = new T.Vector3(), q = new T.Quaternion().setFromEuler(new T.Euler(-1.08, 0, .16, 'YXZ'));
  for (let i = 0; i < p.count; i++) { const y = p.getY(i) / R, k = 1 - .13 * y - .05 * y * y; v.set(p.getX(i) * k, y * R * 1.16, p.getZ(i) * k).applyQuaternion(q); p.setXYZ(i, v.x, v.y, v.z); const n = v.normalize(), a = Math.acos(clamp(n.y * Math.sin(EL) + n.z * Math.cos(EL), -1, 1)), U = n.x, V_ = n.y * Math.cos(EL) - n.z * Math.sin(EL), h = Math.hypot(U, V_) || 1, r = a / Math.PI * .74; uv.setXY(i, .5 + U / h * r, .5 + V_ / h * r); }
  geo.computeVertexNormals(); geo.computeBoundingBox(); const y0 = -geo.boundingBox.min.y, m = new T.MeshStandardMaterial({ color: '#5b74b8', roughness: .42 }), e = new T.Mesh(geo, m), g = new T.Group(); e.castShadow = true; e.position.y = y0; g.add(e); return { g, m, y0 };
}
function floor() { // 桌面：中間亮、邊邊暗，跟合成獸那頁同一種光
  const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 512; const q = x.createRadialGradient(256, 256, 0, 256, 256, 256); q.addColorStop(0, '#f3ebdd'); q.addColorStop(.42, '#ebe1d1'); q.addColorStop(1, '#c4b7a6'); x.fillStyle = q; x.fillRect(0, 0, 512, 512); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace;
  const f = new T.Mesh(new T.PlaneGeometry(13, 13), new T.MeshBasicMaterial({ map: t })), s = new T.Mesh(new T.PlaneGeometry(13, 13), new T.ShadowMaterial({ opacity: .3, color: '#2c1c10' })); f.rotation.x = s.rotation.x = -Math.PI / 2; f.position.y = -.01; s.receiveShadow = true; return [f, s];
}

class Table {
  constructor() {
    const s = this.scene = new T.Scene(); s.background = new T.Color('#c4b7a6'); this.camera = new T.PerspectiveCamera(FOV, 1, .5, 60); this.sun = new T.DirectionalLight('#fff1dc', 2.5); this.sun.position.set(-3.4, 7, 1.6); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -4.5, right: 4.5, top: 4.5, bottom: -4.5, near: 1, far: 16 }); this.sun.shadow.radius = 7; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .02;
    this.egg = egg(); this.deck = deck(); s.add(new T.HemisphereLight('#fffaf2', '#a98f78', 1.5), this.sun, this.sun.target, ...floor(), this.egg.g, this.deck.g); this.O = { creature: this.egg.g, sound: this.deck.g }; this.t = 0; this.P = {}; this.eye = new T.Vector3(); this.look = new T.Vector3(); this.reset();
  }
  reset() { this.pick = null; this.k = 0; this.down = null; for (const o of Object.values(this.O)) o.scale.setScalar(1); }
  dress() { const n = skin(); if (this.skin === n) return; this.skin = n; const i = new Image(); i.onload = () => { if (this.skin !== n) return; const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.MirroredRepeatWrapping; t.needsUpdate = true; this.egg.m.map = t; this.egg.m.color.set('#fff'); this.egg.m.needsUpdate = true; stage.draw(); }; i.src = `skin/${n}.webp`; }
  resize(w, h) { // 直的上下放，橫的左右放
    const wide = this.wide = w > h * 1.05, v = 2 * Math.tan(FOV * Math.PI / 360), c = this.camera; c.aspect = w / h; c.updateProjectionMatrix(); this.egg.g.position.set(wide ? -1.5 : 0, 0, wide ? .1 : -1.4); this.deck.g.position.set(wide ? 1.5 : 0, 0, wide ? .05 : 1.4); this.d = Math.max((wide ? 3.6 : 5.35) / v, (wide ? 6.1 : 2.9) / (v * c.aspect)); this.aim();
    const m = new T.Vector3(0, 0, -.02).project(c); if (this.el) { this.el.classList.toggle('w', wide); this.el.style.setProperty('--m', `${clamp((1 - m.y) / 2, .35, .65) * 100}%`); }
  }
  aim() { const o = this.pick && this.O[this.pick].position, k = this.pick ? ease(this.k) : 0, d = this.d * (1 - .42 * k), L = this.look.set(0, .3, this.wide ? 0 : -.1); if (o) L.lerp(this.eye.set(o.x, .3, o.z), k); const c = this.camera; c.position.set(L.x, L.y + Math.sin(EL) * d, L.z + Math.cos(EL) * d); c.lookAt(L); c.updateMatrixWorld(); }
  tick(dt) {
    const q = still(); this.t += dt; if (this.pick && this.k < 1) { this.k = Math.min(1, this.k + dt / .42); this.aim(); } let move = !!this.pick && this.k < 1;
    for (const [n, o] of Object.entries(this.O)) { const w = this.down === n ? .955 : 1, s = o.scale.x + (w - o.scale.x) * Math.min(1, dt * 18), z = q ? w : s; if (Math.abs(z - w) > .0005) move = true; o.scale.setScalar(z); }
    if (q) return move; const b = Math.sin(this.t * 1.5), e = this.egg.g.children[0]; e.scale.set(1 + .012 * b, 1 - .008 * b, 1 + .012 * b); e.position.y = this.egg.y0 * (1 - .008 * b); this.deck.j.rotation.y = -this.t * .9; return true;
  }
}

let V = null, busy = false;
export async function init(el) {
  V = new Table(); V.el = el; el.innerHTML = '<button data-k="creature" aria-label="合成獸"></button><button data-k="sound" aria-label="DJ 台"></button>';
  el.querySelectorAll('button').forEach(b => {
    const k = b.dataset.k, set = v => { V.down = v; stage.draw(); }; b.onpointerdown = () => busy || set(k); b.onpointerup = b.onpointercancel = b.onpointerleave = () => set(null);
    b.onclick = () => { if (busy) return; busy = true; buzz(); V.pick = k; V.k = 0; stage.draw(); setTimeout(() => hear(k).catch(e => { console.error(e); V.reset(); V.aim(); stage.draw(); }).finally(() => { busy = false; }), still() ? 0 : 400); };
  });
}
export function enter() { V.reset(); V.dress(); stage.show(V); setTimeout(() => { import('./sound.js').catch(() => { }); import('./creature.js').catch(() => { }); }, 600); } // 兩邊先載好，點了才不用等
export function leave() { V.down = null; }
