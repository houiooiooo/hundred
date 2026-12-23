// 刺青試貼：人體模型（沿著曲面貼）與實拍照片（手動拉貼合）
import * as T from '../vendor/three.js';
import { stage, damp, clamp, lerp } from './stage.js';
import { Body } from './body.js';
import { cv, load, fromWork, fromFile, gaps, worksIndex } from './design.js';
import { handlers, openSheet, closeSheet, toast, esc, share, tell, UP } from './app.js';
import { store, today, hash, LIVE } from './store.js';
import { save as saveTo, fileUrl } from './save.js';
import { book } from './book.js';
import { placeName } from './place.js';

const SKIN = ['#efd2ba', '#dfb18e', '#c08c66', '#8b5b3e', '#e8e3d9'], BG = '#e8e1d5';
const OFF = 58, PH = 178; let root, V, works = [], mine = [], trials = [];
const A = { mode: 'body', design: null, w: 13, rot: 0, flip: false, gap: false, tool: 'size', skin: 1, anchor: null };
const $ = s => root.querySelector(s);

// ── 模型 ──
class BodyView {
  constructor() {
    this.scene = new T.Scene(); this.scene.background = new T.Color(BG); this.camera = new T.PerspectiveCamera(26, 1, 5, 2000);
    this.key = new T.DirectionalLight('#fff4e4', 2.3); this.fill = new T.DirectionalLight('#dfe8f2', .7); this.rim = new T.DirectionalLight('#ffffff', .9); this.scene.add(new T.HemisphereLight('#ffffff', '#bfae98', 1.25), this.key, this.key.target, this.fill, this.fill.target, this.rim, this.rim.target);
    this.mat = new T.MeshStandardMaterial({ color: SKIN[A.skin], roughness: .66 }); this.mat.onBeforeCompile = s => { s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float cov;varying float vCov;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvCov=cov;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nvarying float vCov;').replace('#include <color_fragment>', '#include <color_fragment>\ndiffuseColor.rgb=mix(diffuseColor.rgb,vec3(.115,.108,.1),smoothstep(-.12,.12,vCov));'); };
    this.tgt = new T.Vector3(0, 92, 0); this.tgtW = this.tgt.clone(); this.az = .35; this.azW = .35; this.el = .05; this.elW = .05; this.d = 420; this.dW = 420; this.ray = new T.Raycaster(); this.dirty = true;
    this.ink = new T.MeshStandardMaterial({ transparent: true, depthWrite: false, roughness: .62, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 }); this.gapM = new T.MeshBasicMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3, polygonOffsetUnits: -3 });
  }
  async ready() { if (this.body) return; this.body = await Body.load(); this.body.shape(); this.mesh = new T.Mesh(this.body.geo, this.mat); this.scene.add(this.mesh); this.st = new T.Mesh(new T.BufferGeometry(), this.ink); this.st.renderOrder = 2; this.gp = new T.Mesh(this.st.geometry, this.gapM); this.gp.renderOrder = 1; this.gp.visible = false; this.scene.add(this.gp, this.st);
    const c = cv(128, 128), x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); g.addColorStop(0, 'rgba(60,40,20,.42)'); g.addColorStop(1, 'rgba(60,40,20,0)'); x.fillStyle = g; x.fillRect(0, 0, 128, 128); const f = new T.Mesh(new T.PlaneGeometry(120, 90), new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, depthWrite: false })); f.rotation.x = -Math.PI / 2; f.position.y = -.3; this.scene.add(f); }
  resize(w, h) { this.camera.aspect = w / h; this.off(); this.camera.updateProjectionMatrix(); this.dirty = true; }
  off() { this.camera.setViewOffset(stage.w, stage.h, 0, OFF, stage.w, stage.h); }
  hit(px, py) { this.ray.setFromCamera(new T.Vector2(px / stage.w * 2 - 1, -(py + OFF) / stage.h * 2 + 1), this.plain()); const H = this.ray.intersectObject(this.mesh, false); return H[0] || null; }
  plain() { const c = this.pc ||= new T.PerspectiveCamera(); c.copy(this.camera, false); c.clearViewOffset(); c.updateProjectionMatrix(); c.updateMatrixWorld(); return c; }
  place(h, look = true) { // h：射線打到的點
    const b = this.body, tri = h.faceIndex, i = b.index, n = new T.Vector3(); for (let k = 0; k < 3; k++) { const v = i[tri * 3 + k] * 3; n.x += b.nor[v]; n.y += b.nor[v + 1]; n.z += b.nor[v + 2]; } n.normalize(); const p = h.point.clone(), up = new T.Vector3(), bone = b.axisAt(p.x, p.y, p.z, up); A.anchor = { tri, p, n, up, bone, k: bary(b, tri, p) }; this.redo(); if (look) this.lookAt(A.anchor);
  }
  lookAt(a) { this.tgtW.copy(a.p); this.azW = near(Math.atan2(a.n.x, a.n.z), this.az); this.elW = clamp(Math.asin(clamp(a.n.y, -1, 1)), -.6, 1.1); const s = Math.max(A.w, A.w / A.design.ratio, 9); this.dW = clamp(s * 3.2 / (2 * Math.tan(13 * Math.PI / 180) * Math.min(1, this.camera.aspect)) , 60, 480); stage.draw(); }
  redo() { // 重新攤平、重貼
    if (!A.anchor || !A.design) return; const h = A.w / A.design.ratio, R = Math.hypot(A.w, h) / 2 + 2.5; this.body.unfold(A.anchor.tri, A.anchor.p, A.anchor.n, A.anchor.up, R); this.stick();
  }
  stick() { if (!A.anchor || !A.design) return; const g = this.body.sticker(A.w, A.w / A.design.ratio, A.rot, A.flip); this.st.geometry.dispose(); this.st.geometry = g; this.gp.geometry = g; stage.draw(); }
  tex() { const mk = c => { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.minFilter = T.LinearMipmapLinearFilter; return t; }; this.ink.map?.dispose(); this.ink.map = mk(A.design.canvas); this.ink.opacity = .94; this.ink.needsUpdate = true; A.gaps = gaps(A.design); this.gapM.map?.dispose(); this.gapM.map = mk(A.gaps.canvas); this.gapM.needsUpdate = true; this.gp.visible = A.gap; }
  setSkin(i) { A.skin = i; this.mat.color.set(SKIN[i]); stage.draw(); }
  reshape(o) { const b = this.body; b.shape(o); if (A.anchor) { const a = A.anchor, i = b.index, P = b.pos; a.p.set(0, 0, 0); a.n.set(0, 0, 0); for (let k = 0; k < 3; k++) { const v = i[a.tri * 3 + k] * 3; a.p.x += P[v] * a.k[k]; a.p.y += P[v + 1] * a.k[k]; a.p.z += P[v + 2] * a.k[k]; a.n.x += b.nor[v]; a.n.y += b.nor[v + 1]; a.n.z += b.nor[v + 2]; } a.n.normalize(); a.bone = b.axisAt(a.p.x, a.p.y, a.p.z, a.up); this.tgtW.copy(a.p); this.redo(); } stage.draw(); }
  girth() { return A.anchor ? this.body.girth(A.anchor.tri, A.anchor.p, A.anchor.up) : 0; }
  tick(dt) {
    const k = 9; let m = 0; const s = (a, b) => { const v = damp(a, b, k, dt); m += Math.abs(v - b); return v; }; this.az = s(this.az, this.azW); this.el = s(this.el, this.elW); this.d = s(this.d, this.dW); this.tgt.x = s(this.tgt.x, this.tgtW.x); this.tgt.y = s(this.tgt.y, this.tgtW.y); this.tgt.z = s(this.tgt.z, this.tgtW.z);
    this.pose(this.camera, this.az, this.el, this.d, this.aim()); return m > .02;
  }
  aim() { // 拉近繞著圖轉，拉遠繞著整個人轉
    const t = clamp((this.d - 140) / 260, 0, 1), k = t * t * (3 - 2 * t), o = this.aimV ||= new T.Vector3(); return o.set(0, 90 * (this.body?.scale ?? 1), 0).lerp(this.tgt, 1 - k); }
  pose(c, az, el, d, at = this.tgt) { c.position.set(at.x + Math.sin(az) * Math.cos(el) * d, at.y + Math.sin(el) * d, at.z + Math.cos(az) * Math.cos(el) * d); c.lookAt(at); c.updateMatrixWorld(); const r = (l, a, e) => { l.position.set(at.x + Math.sin(az + a) * Math.cos(e) * 300, at.y + Math.sin(e) * 300, at.z + Math.cos(az + a) * Math.cos(e) * 300); l.target.position.copy(at); l.target.updateMatrixWorld(); }; r(this.key, -.75, .75); r(this.fill, 1.0, .1); r(this.rim, 2.7, .5); }
}
const near = (a, b) => { while (a - b > Math.PI) a -= 2 * Math.PI; while (a - b < -Math.PI) a += 2 * Math.PI; return a; };
function bary(b, t, p) { const P = b.pos, I = b.index, v = [0, 1, 2].map(k => new T.Vector3().fromArray(P, I[t * 3 + k] * 3)), o = new T.Vector3(); T.Triangle.getBarycoord(p, v[0], v[1], v[2], o); return [o.x, o.y, o.z]; }

// ── 照片 ──
class PhotoView {
  constructor() { this.scene = new T.Scene(); this.scene.background = new T.Color('#22201e'); this.camera = new T.OrthographicCamera(0, 1, 0, 1, -10, 10); this.N = 28; const g = new T.PlaneGeometry(1, 1, this.N, this.N); this.mat = new T.MeshBasicMaterial({ transparent: true, blending: T.CustomBlending, blendSrc: T.DstColorFactor, blendDst: T.ZeroFactor, blendSrcAlpha: T.ZeroFactor, blendDstAlpha: T.OneFactor, side: T.DoubleSide, depthTest: false }); this.warp = new T.Mesh(g, this.mat); this.warp.renderOrder = 2; this.warp.frustumCulled = false; this.gapM = new T.MeshBasicMaterial({ transparent: true, side: T.DoubleSide, depthTest: false }); this.gp = new T.Mesh(g, this.gapM); this.gp.frustumCulled = false; this.gp.renderOrder = 1; this.scene.add(this.warp, this.gp); this.p = { x: 0, y: 0, s: .35, rot: 0, bend: .25, tilt: 0, g: Array.from({ length: 9 }, () => [0, 0]) }; this.cm = null; }
  async open(src) { const i = await load(src), k = Math.min(1, 1800 / Math.max(i.naturalWidth, i.naturalHeight)), c = cv(i.naturalWidth * k, i.naturalHeight * k); c.getContext('2d').drawImage(i, 0, 0, c.width, c.height); this.img = c; if (this.bg) { this.scene.remove(this.bg); this.bg.material.map.dispose(); } const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; this.bg = new T.Mesh(new T.PlaneGeometry(c.width, c.height), new T.MeshBasicMaterial({ map: t, depthTest: false })); this.scene.add(this.bg); this.iw = c.width; this.ih = c.height; Object.assign(this.p, { x: 0, y: 0, s: .38 }); this.z = 1; this.px = this.py = 0; this.resize(stage.w, stage.h); this.tex(); }
  resize(w, h) { if (!this.iw) return; const H = h - 70 - PH; this.k = Math.min(w / this.iw, H / this.ih) * (this.z || 1); const vw = w / this.k, vh = h / this.k, oy = (70 - PH) / 2 / this.k; Object.assign(this.camera, { left: -vw / 2 - this.px, right: vw / 2 - this.px, top: vh / 2 + oy - this.py, bottom: -vh / 2 + oy - this.py }); this.camera.updateProjectionMatrix(); this.oy = oy; }
  toWorld(px, py) { return [(px - stage.w / 2) / this.k - this.px, -(py - stage.h / 2) / this.k + this.oy - this.py]; }
  toScreen(x, y) { return [(x + this.px) * this.k + stage.w / 2, -(y + this.py - this.oy) * this.k + stage.h / 2]; }
  tex() { if (!A.design) return; const c = cv(A.design.w, A.design.h), x = c.getContext('2d'); x.fillStyle = '#fff'; x.fillRect(0, 0, c.width, c.height); x.globalAlpha = .93; x.drawImage(A.design.canvas, 0, 0); this.mat.map?.dispose(); this.mat.map = new T.CanvasTexture(c); this.mat.map.colorSpace = T.SRGBColorSpace; this.mat.map.anisotropy = 8; this.mat.needsUpdate = true; A.gaps = gaps(A.design); this.gapM.map?.dispose(); this.gapM.map = new T.CanvasTexture(A.gaps.canvas); this.gapM.needsUpdate = true; this.gp.visible = A.gap; this.redo(); }
  size() { return Math.min(this.iw, this.ih) * this.p.s; }
  at(u, v) { // u,v：-.5～.5
    const p = this.p, W = this.size(), H = W / A.design.ratio; let x = (A.flip ? -u : u), y = v; const b = p.bend * 1.45; let X = Math.abs(b) > .01 ? Math.sin(x * 2 * b) / (2 * b) : x; let Y = y; const sh = Math.abs(b) > .01 ? (1 - Math.cos(x * 2 * b)) * .12 * p.tilt : 0; const pr = 1 + p.tilt * y * .55; X *= pr; Y = Y * (1 - Math.abs(p.tilt) * .18) - sh; let gx = 0, gy = 0; for (let j = 0; j < 3; j++) for (let i = 0; i < 3; i++) { const w = B2(i, u + .5) * B2(j, v + .5); gx += w * p.g[j * 3 + i][0]; gy += w * p.g[j * 3 + i][1]; } X = X * W + gx * W; Y = Y * H + gy * W; const c = Math.cos(p.rot), s = Math.sin(p.rot); return [p.x + X * c - Y * s, p.y + X * s + Y * c]; }
  redo() { if (!A.design || !this.iw) return; const g = this.warp.geometry.attributes.position, uv = this.warp.geometry.attributes.uv; for (let i = 0; i < g.count; i++) { const [x, y] = this.at(uv.getX(i) - .5, uv.getY(i) - .5); g.setXYZ(i, x, y, 0); } g.needsUpdate = true; knobs(); stage.draw(); }
  tick() { return false; }
}
const B2 = (i, t) => i === 0 ? (1 - t) ** 2 : i === 1 ? 2 * t * (1 - t) : t * t;
let bodyV, photoV;

// ── 介面 ──
const IC = { lib: '<rect x="4" y="4" width="7" height="7" rx="1"/><rect x="13" y="4" width="7" height="7" rx="1"/><rect x="4" y="13" width="7" height="7" rx="1"/><path d="M16.500 13.500v6M13.500 16.500h6"/>', flip: '<path d="M12 3v18M9 7 4 17h5zM15 7l5 10h-5z"/>', gap: '<circle cx="12" cy="12" r="8.500"/><path d="M12 3.500a8.500 8.500 0 0 0 0 17z" fill="currentColor"/>', body: '<circle cx="12" cy="5" r="2.500"/><path d="M12 9c-4 0-5 1.500-6 6M12 9c4 0 5 1.500 6 6M9.500 10v11M14.500 10v11"/>', out: '<path d="M12 4v11m-4.500-4.500L12 15l4.500-4.500M4.500 19.500h15"/>', save: '<path d="M6 4h12v16l-6-4.500L6 20z"/>' };
const btn = (k, t) => `<button data-a="${k}"><svg viewBox="0 0 24 24">${IC[k]}</svg><span>${t}</span></button>`;
export async function init(el) {
  root = el; el.innerHTML = `<div class="top"><div class="dim"><b id="t-w"></b><em>×</em><b id="t-h"></b><span>公分</span></div><div class="tools"><button class="ic" data-tell aria-label="分享試貼">${UP}</button><button class="ic" data-a="save" aria-label="存起來"><svg viewBox="0 0 24 24">${IC.save}</svg></button></div></div><div id="t-knobs" hidden></div>
  <div class="t-panel"><button class="pill t-own" data-own>＋ 自己的圖</button><input type="file" accept="image/*" hidden data-ownf><div class="t-modes" role="tablist"></div><div class="ruler" role="slider" tabindex="0"><canvas></canvas><i></i><output></output></div><div class="t-bar">${btn('lib', '圖')}${btn('flip', '翻面')}${btn('gap', '留白')}${btn('body', '身體')}${btn('out', '存圖・預約')}</div></div>`;
  el.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => act(b.dataset.a); }); el.querySelector('[data-tell]').onclick = () => tell('tattoo'); ruler(); { const f = el.querySelector('[data-ownf]'); el.querySelector('[data-own]').onclick = () => f.click(); f.onchange = async () => { await upload(f.files[0]); f.value = ''; }; }
  bodyV = new BodyView(); photoV = new PhotoView(); V = bodyV; handlers.tattoo = gest;
  const [w] = await Promise.all([worksIndex(), bodyV.ready()]); works = w; A.design = await fromWork(works[Math.floor(hash(today() + 'w') * works.length)]?.[0] || 'P060').catch(() => fromWork('P060')); bodyV.tex(); modes();
  // 開場：貼在左前臂
  const b = bodyV.body, J = b.J, s = b.scale, e = J.lel, h = J.lha, m = e.map((v, i) => (v * .5 + h[i] * .5) * s); const ax = new T.Vector3(h[0] - e[0], h[1] - e[1], h[2] - e[2]).normalize(), out = new T.Vector3(.55, 0, 1); out.addScaledVector(ax, -out.dot(ax)).normalize(); const o = new T.Vector3(...m).addScaledVector(out, 40); bodyV.ray.set(o, out.clone().negate()); const H = bodyV.ray.intersectObject(bodyV.mesh, false)[0]; A.w = 7; if (H) bodyV.place(H); show();
  store.list('designs').then(l => { mine = l; }); store.list('trials').then(l => { trials = l.sort((a, b) => b.t - a.t); });
}
export function enter(o) { stage.show(V); show(); drawRuler(); if (o) come(o); }
async function come(o) { // 從部位、畫作、繪圖桌過來的
  if (A.mode !== 'body') setMode('body'); if (o.work) try { await use(await fromWork(o.work)); } catch { toast('圖沒有載到，再按一次'); }
  if (o.at) { A.anchor = { tri: o.at.tri, k: o.at.k, p: new T.Vector3(), n: new T.Vector3(), up: new T.Vector3() }; bodyV.reshape({}); show(); } if (A.anchor) bodyV.lookAt(A.anchor);
}
export function leave() {}
function show() { if (!A.design) return; const cm = A.mode === 'body' ? A.w : photoV.cm ? photoV.size() / photoV.cm : null, f = v => v >= 10 ? v.toFixed(1) : v.toFixed(1); $('#t-w').textContent = cm ? f(cm) : '—'; $('#t-h').textContent = cm ? f(cm / A.design.ratio) : '—'; $('[data-a=flip]').setAttribute('aria-pressed', A.flip); $('[data-a=gap]').setAttribute('aria-pressed', A.gap); drawRuler(); }

// ── 尺 ──
const MODES = {
  size: { t: '大小', get: () => A.mode === 'body' ? A.w : photoV.cm ? photoV.size() / photoV.cm : photoV.p.s * 100, set: v => { if (A.mode === 'body') { A.w = v; bodyV.redo(); } else { photoV.p.s = photoV.cm ? v * photoV.cm / Math.min(photoV.iw, photoV.ih) : v / 100; photoV.redo(); } }, min: 1.5, max: 60, px: 26, u: () => A.mode === 'body' || photoV.cm ? '公分' : '%', d: 1 },
  rot: { t: '角度', get: () => { let r = (A.mode === 'body' ? A.rot : photoV.p.rot) * 180 / Math.PI; r = ((r + 180) % 360 + 360) % 360 - 180; return r; }, set: v => { const r = v * Math.PI / 180; if (A.mode === 'body') { A.rot = r; bodyV.stick(); } else { photoV.p.rot = r; photoV.redo(); } }, min: -180, max: 180, px: 5, u: () => '度', d: 0, step: 5 },
  girth: { t: '粗細', body: 1, get: () => GI.v, set: v => { const k = A.anchor.bone.k; if (k === 'sp') return; const th = { ...bodyV.body.o.thick }; th[k] = clamp(th[k] * v / GI.v, .55, 1.9); bodyV.reshape({ thick: th }); GI.v = bodyV.girth(); }, min: 10, max: 95, px: 22, u: () => '公分一圈', d: 1 },
  bend: { t: '弧度', photo: 1, get: () => photoV.p.bend * 100, set: v => { photoV.p.bend = v / 100; photoV.redo(); }, min: 0, max: 100, px: 6, u: () => '', d: 0, step: 5 },
  tilt: { t: '斜度', photo: 1, get: () => photoV.p.tilt * 100, set: v => { photoV.p.tilt = v / 100; photoV.redo(); }, min: -100, max: 100, px: 5, u: () => '', d: 0, step: 5 },
  pull: { t: '拉', photo: 1, knobs: 1, get: () => 0, set() {}, min: 0, max: 0, px: 10, u: () => '拉圓點貼合', d: 0 },
  meas: { t: '量', photo: 1, knobs: 1, get: () => photoV.mv || 5, set: v => { photoV.mv = v; setCm(); }, min: 1, max: 60, px: 26, u: () => '公分長', d: 1 },
}, GI = { v: 0 };
function modes() { const L = Object.entries(MODES).filter(([, m]) => A.mode === 'body' ? !m.photo : !m.body); if (!L.some(([k]) => k === A.tool)) A.tool = 'size'; $('.t-modes').innerHTML = L.map(([k, m]) => `<button role="tab" data-m="${k}" aria-selected="${k === A.tool}">${m.t}</button>`).join(''); $('.t-modes').querySelectorAll('button').forEach(b => { b.onclick = () => { A.tool = b.dataset.m; if (A.tool === 'girth') { GI.v = bodyV.girth(); if (A.anchor?.bone.k === 'sp') toast('軀幹用「身體」調'); } if (A.tool === 'meas' && !photoV.m) { photoV.m = [[-.18, -.3], [.18, -.3]].map(q => [q[0] * photoV.iw * .6, q[1] * photoV.ih * .5]); setCm(); } modes(); knobs(); drawRuler(); }; }); $('#t-knobs').hidden = !MODES[A.tool].knobs; }
function setCm() { const m = photoV.m; if (!m) return; photoV.cm = Math.hypot(m[0][0] - m[1][0], m[0][1] - m[1][1]) / (photoV.mv || 5); show(); }
function drawRuler() {
  const el = $('.ruler'), c = el.querySelector('canvas'), w = el.clientWidth, h = el.clientHeight, r = Math.min(3, devicePixelRatio || 1); if (!w) return; if (c.width !== w * r) { c.width = w * r; c.height = h * r; } const x = c.getContext('2d'), M = MODES[A.tool], v = M.get(); x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); el.querySelector('output').textContent = (M.max > M.min ? v.toFixed(M.d) + ' ' : '') + M.u(); el.setAttribute('aria-valuenow', v.toFixed(M.d)); el.setAttribute('aria-label', M.t); if (M.max <= M.min) return;
  const st = M.step || .5, n = w / 2 / M.px + st; x.lineCap = 'round'; for (let q = Math.ceil((v - n) / st) * st; q <= v + n; q += st) { if (q < M.min - 1e-6 || q > M.max + 1e-6) continue; const X = w / 2 + (q - v) * M.px, big = Math.abs(q / (st * 10) - Math.round(q / (st * 10))) < 1e-6, mid = Math.abs(q / (st * 2) - Math.round(q / (st * 2))) < 1e-6; const f = 1 - Math.abs(X - w / 2) / (w / 2); x.globalAlpha = clamp(f * 1.6, 0, 1); x.strokeStyle = '#1a1a1a'; x.lineWidth = big ? 1.5 : 1; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, big ? 22 : mid ? 14 : 8); x.stroke(); if (big) { x.fillStyle = '#7a756f'; x.font = '500 13px "Cormorant Garamond",serif'; x.textAlign = 'center'; if (Math.abs(X - w / 2) > 34) x.fillText(String(Math.round(q * 10) / 10), X, 36); } } x.globalAlpha = 1;
}
function ruler() {
  const el = $('.ruler'); let s = null, vv = 0, raf = 0; const set = v => { const M = MODES[A.tool]; M.set(clamp(v, M.min, M.max)); show(); };
  el.onpointerdown = e => { el.setPointerCapture(e.pointerId); cancelAnimationFrame(raf); s = { x: e.clientX, v: MODES[A.tool].get(), t: performance.now() }; vv = 0; };
  el.onpointermove = e => { if (!s) return; const M = MODES[A.tool], v = s.v - (e.clientX - s.x) / M.px; const n = performance.now(); vv = .6 * vv + .4 * (v - MODES[A.tool].get()) / Math.max(1, n - s.t); s.t = n; set(v); };
  el.onpointerup = el.onpointercancel = () => { if (!s) return; s = null; if (A.tool === 'girth') return; let v = MODES[A.tool].get(); const go = () => { vv *= .92; if (Math.abs(vv) < .0006) return; v += vv * 16; set(v); raf = requestAnimationFrame(go); }; if (Math.abs(vv) > .004) go(); };
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { const M = MODES[A.tool]; set(M.get() + d * (M.step || .1)); } };
}

// ── 手勢 ──
let g = null;
const onInk = (x, y) => { if (A.mode === 'photo') { const [X, Y] = photoV.toWorld(x, y), p = photoV.p, W = photoV.size(), H = W / A.design.ratio, dx = X - p.x, dy = Y - p.y, c = Math.cos(-p.rot), s = Math.sin(-p.rot); return Math.abs(dx * c - dy * s) < W * .6 && Math.abs(dx * s + dy * c) < H * .6; } const h = bodyV.hit(x, y); if (!h || !A.anchor) return false; const b = bodyV.body, i = b.index[h.faceIndex * 3]; if (b.S[i] !== 2) return false; const u = b.U[i * 2], v = b.U[i * 2 + 1], c = Math.cos(A.rot), s = Math.sin(A.rot); return Math.abs(u * c + v * s) < A.w * .56 && Math.abs(-u * s + v * c) < A.w / A.design.ratio * .56; };
const gest = {
  down(e, P) { closeSheet(); if (P.size === 1) { g = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), lt: performance.now(), vx: 0, ink: onInk(e.clientX, e.clientY), mv: 0 }; if (g.ink && A.mode === 'body') { const v = A.anchor.p.clone().project(bodyV.camera); g.ax = (v.x + 1) / 2 * stage.w; g.ay = (1 - v.y) / 2 * stage.h; } } else if (P.size === 2) { const [a, b] = [...P.values()], mx = (a.x + b.x) / 2, my = (a.y + b.y) / 2; g = { two: 1, d: Math.hypot(a.x - b.x, a.y - b.y), a: Math.atan2(b.y - a.y, b.x - a.x), mx, my, ink: onInk(a.x, a.y) && onInk(b.x, b.y), w: A.w, r: A.rot, s: photoV.p.s, pr: photoV.p.rot, cd: bodyV.dW, z: photoV.z }; } },
  move(e, P) {
    if (!g) return; if (g.two) { if (P.size < 2) return; const [a, b] = [...P.values()], k = Math.hypot(a.x - b.x, a.y - b.y) / g.d, da = Math.atan2(b.y - a.y, b.x - a.x) - g.a; if (g.ink) { if (A.mode === 'body') { A.w = clamp(g.w * k, 1.5, 60); A.rot = g.r - da; bodyV.redo(); } else { photoV.p.s = clamp(g.s * k, .03, 3); photoV.p.rot = g.pr - da; photoV.redo(); } show(); } else if (A.mode === 'body') { bodyV.dW = clamp(g.cd / k, 45, 520); bodyV.d = bodyV.dW; stage.draw(); } else { photoV.z = clamp(g.z * k, 1, 5); photoV.resize(stage.w, stage.h); knobs(); stage.draw(); } return; }
    const dx = e.clientX - g.lx, dy = e.clientY - g.ly, nt = performance.now(); g.vx = .6 * g.vx + .4 * dx / Math.max(8, nt - g.lt); g.lt = nt; g.lx = e.clientX; g.ly = e.clientY; g.mv += Math.abs(dx) + Math.abs(dy); if (g.mv < 6) return;
    if (A.mode === 'photo') { if (g.ink) { photoV.p.x += dx / photoV.k; photoV.p.y -= dy / photoV.k; photoV.redo(); } else if (photoV.z > 1) { photoV.px += dx / photoV.k; photoV.py -= dy / photoV.k; photoV.resize(stage.w, stage.h); knobs(); stage.draw(); } return; }
    if (g.ink) { const h = bodyV.hit(g.ax + e.clientX - g.x, g.ay + e.clientY - g.y); if (h) bodyV.place(h, false); } else { bodyV.azW -= dx * .0095; bodyV.elW = clamp(bodyV.elW + dy * .007, -1.2, 1.35); stage.draw(); }
  },
  up(e, P) { if (P.size) { g = null; return; } const q = g; g = null; if (!q || q.two) return; if (q.mv < 6 && performance.now() - q.t < 450 && A.mode === 'body') { const h = bodyV.hit(q.x, q.y); if (h) { bodyV.place(h, true); show(); } else { bodyV.tgtW.set(0, 90 * bodyV.body.scale, 0); bodyV.dW = 430; bodyV.elW = .05; stage.draw(); } } else if (q.ink && A.mode === 'body') { bodyV.tgtW.copy(A.anchor.p); stage.draw(); } else if (A.mode === 'body' && performance.now() - q.lt < 80 && Math.abs(q.vx) > .35) { bodyV.azW -= clamp(q.vx * 1.6, -2.8, 2.8); stage.draw(); } if (A.tool === 'girth' && A.mode === 'body') { GI.v = bodyV.girth(); drawRuler(); } },
  wheel(e) { if (A.mode === 'body') { bodyV.dW = clamp(bodyV.dW * (1 + e.deltaY * .001), 45, 520); } else { photoV.z = clamp(photoV.z * (1 - e.deltaY * .001), 1, 5); photoV.resize(stage.w, stage.h); knobs(); } stage.draw(); },
};
function knobs() { // 照片上可以拉的點
  const el = $('#t-knobs'); if (A.mode !== 'photo' || !MODES[A.tool].knobs || !photoV.iw) { el.hidden = true; return; } el.hidden = false; const meas = A.tool === 'meas', n = meas ? 2 : 9; if (el.children.length !== n + (meas ? 1 : 0) || el.dataset.k !== A.tool) { el.dataset.k = A.tool; el.innerHTML = (meas ? '<hr>' : '') + Array.from({ length: n }, (_, i) => `<button data-i="${i}" aria-label="控制點 ${i + 1}"></button>`).join(''); el.querySelectorAll('button').forEach(b => { b.onpointerdown = e => { b.setPointerCapture(e.pointerId); b.l = [e.clientX, e.clientY]; }; b.onpointermove = e => { if (!b.l) return; const dx = (e.clientX - b.l[0]) / photoV.k, dy = -(e.clientY - b.l[1]) / photoV.k; b.l = [e.clientX, e.clientY]; const i = +b.dataset.i; if (A.tool === 'meas') { photoV.m[i][0] += dx; photoV.m[i][1] += dy; setCm(); knobs(); } else { const c = Math.cos(-photoV.p.rot), s = Math.sin(-photoV.p.rot), W = photoV.size(), f = i % 2 === 0 && i !== 4 ? 1 : i === 4 ? 4 : 2; photoV.p.g[i][0] += (dx * c - dy * s) / W * f; photoV.p.g[i][1] += (dx * s + dy * c) / W * f; photoV.redo(); } }; b.onpointerup = b.onpointercancel = () => { b.l = null; }; }); }
  const pt = meas ? photoV.m : Array.from({ length: 9 }, (_, i) => photoV.at(i % 3 / 2 - .5, Math.floor(i / 3) / 2 - .5)); el.querySelectorAll('button').forEach((b, i) => { const [x, y] = photoV.toScreen(...pt[i]); b.style.transform = `translate(${x}px,${y}px)`; }); if (meas) { const a = photoV.toScreen(...pt[0]), b = photoV.toScreen(...pt[1]), h = el.querySelector('hr'); h.style.width = Math.hypot(a[0] - b[0], a[1] - b[1]) + 'px'; h.style.transform = `translate(${a[0]}px,${a[1]}px) rotate(${Math.atan2(b[1] - a[1], b[0] - a[0])}rad)`; }
}

// ── 按鈕 ──
function act(k) {
  if (k === 'flip') { A.flip = !A.flip; A.mode === 'body' ? bodyV.stick() : photoV.redo(); show(); }
  if (k === 'gap') { A.gap = !A.gap; bodyV.gp.visible = photoV.gp.visible = A.gap; stage.draw(); show(); if (A.gap && A.gaps) toast(`留白 ${Math.round(A.gaps.open * 100)}%`); }
  if (k === 'lib') lib(); if (k === 'body') bodySheet(); if (k === 'out') exportSheet(); if (k === 'save') save();
}
async function use(d) { const area = A.w * A.w / A.design.ratio; A.design = d; if (d.cm) A.w = d.cm; else A.w = clamp(Math.sqrt(area * d.ratio), 1.5, 60); bodyV.tex(); if (photoV.iw) photoV.tex(); bodyV.redo(); show(); }
async function upload(f) { if (!f) return; try { const d = await fromFile(f); await use(d); closeSheet(); keep(d); } catch { toast('這張圖讀不出來'); } }
function lib() {
  const C = 20, T_ = 96, el = openSheet(`<div class="lib-top"><button class="pill dark" data-up>＋ 自己的圖</button><input type="file" accept="image/*" hidden></div><p class="note">上傳的圖只留在你的手機。</p>${trials.length ? `<div class="strip">${trials.map(t => `<button data-t="${esc(t.id)}" aria-label="存過的試貼">${t.thumb ? `<img alt="" src="${t.thumb}">` : ''}</button>`).join('')}</div>` : ''}<div class="lib">${mine.map(m => `<button data-mine="${esc(m.id)}" aria-label="自己的圖"><img alt="" src="${m.thumb}"></button>`).join('')}${works.map((w, i) => `<button data-w="${w[0]}" aria-label="${w[0]}"><i style="background-position:${i % C / (C - 1) * 100}% ${Math.floor(i / C) / (Math.ceil(works.length / C) - 1) * 100}%"></i></button>`).join('')}</div>`);
  const inp = el.querySelector('input'); el.querySelector('[data-up]').onclick = () => inp.click(); inp.onchange = () => upload(inp.files[0]);
  el.querySelectorAll('[data-w]').forEach(b => { b.onclick = async () => { b.classList.add('on'); try { await use(await fromWork(b.dataset.w)); closeSheet(); } catch { toast('圖沒有載到，再按一次'); } }; });
  el.querySelectorAll('[data-mine]').forEach(b => { b.onclick = async () => { const m = mine.find(q => q.id === b.dataset.mine); try { await use(await openMine(m)); closeSheet(); } catch { toast('圖沒有載到'); } }; });
  el.querySelectorAll('[data-t]').forEach(b => { b.onclick = () => openTrial(trials.find(t => t.id === b.dataset.t)); });
}
async function openMine(m) { const i = await load(m.data), c = cv(i.naturalWidth, i.naturalHeight); c.getContext('2d').drawImage(i, 0, 0); return { src: 'mine', id: m.id, canvas: c, w: c.width, h: c.height, ratio: c.width / c.height }; }
const thumb = (c, n = 160, bg) => { const k = Math.min(1, n / Math.max(c.width, c.height)), t = cv(c.width * k, c.height * k), x = t.getContext('2d'); if (bg) { x.fillStyle = bg; x.fillRect(0, 0, t.width, t.height); } x.drawImage(c, 0, 0, t.width, t.height); return t.toDataURL(bg ? 'image/jpeg' : 'image/png', .72); };
async function keep(d) { const id = 'd' + Date.now(); d.id = id; const rec = { t: Date.now(), thumb: thumb(d.canvas, 120), data: d.canvas.toDataURL('image/png') }; if (await store.put('designs', id, rec)) mine.unshift({ id, ...rec }); }
function bodySheet() {
  const o = bodyV.body.o, el = openSheet(`<div class="b-row"><div class="seg2"><button data-sex="m" aria-pressed="${o.sex === 'm'}">男</button><button data-sex="f" aria-pressed="${o.sex === 'f'}">女</button></div><div class="skins">${SKIN.map((c, i) => `<button data-skin="${i}" aria-label="膚色 ${i + 1}" aria-pressed="${i === A.skin}" style="background:${c}"></button>`).join('')}</div></div><label class="rg"><span>瘦</span><input type="range" id="r-build" min="-1" max="2" step=".02" value="${o.build}"><span>壯</span></label><label class="rg"><span>矮</span><input type="range" id="r-h" min="145" max="195" step="1" value="${o.height || (o.sex === 'm' ? 172 : 160)}"><span>高</span></label><div class="fold" id="r-t"></div><div class="lib-top" style="margin-top:14px"><button class="pill dark" data-ph>用實拍照片</button>${A.mode === 'photo' ? '<button class="pill" data-md>回到模型</button>' : ''}<input type="file" accept="image/*" hidden></div>`);
  const txt = () => { el.querySelector('#r-t').textContent = `${Math.round(bodyV.body.o.height || (bodyV.body.o.sex === 'm' ? 172 : 160))} 公分${A.anchor ? `　這裡一圈 ${bodyV.girth().toFixed(1)} 公分` : ''}`; }; txt(); let raf = 0; const re = f => { cancelAnimationFrame(raf); raf = requestAnimationFrame(() => { bodyV.reshape(f()); txt(); show(); }); };
  el.querySelectorAll('[data-sex]').forEach(b => { b.onclick = () => { const s = b.dataset.sex; el.querySelectorAll('[data-sex]').forEach(q => q.setAttribute('aria-pressed', q === b)); el.querySelector('#r-h').value = s === 'm' ? 172 : 160; re(() => ({ sex: s, height: 0, thick: { ua: 1, fa: 1, th: 1, ca: 1 } })); }; }); el.querySelectorAll('[data-skin]').forEach(b => { b.onclick = () => { el.querySelectorAll('[data-skin]').forEach(q => q.setAttribute('aria-pressed', q === b)); bodyV.setSkin(+b.dataset.skin); }; });
  el.querySelector('#r-build').oninput = e => re(() => ({ build: +e.target.value })); el.querySelector('#r-h').oninput = e => re(() => ({ height: +e.target.value })); const inp = el.querySelector('input[type=file]'); el.querySelector('[data-ph]').onclick = () => inp.click(); inp.onchange = async () => { const f = inp.files[0]; if (!f) return; const u = URL.createObjectURL(f); try { await photoV.open(u); photoV.cm = null; photoV.m = null; setMode('photo'); closeSheet(); } catch { toast('這張照片讀不出來'); } URL.revokeObjectURL(u); }; const md = el.querySelector('[data-md]'); if (md) md.onclick = () => { setMode('body'); closeSheet(); };
}
function setMode(m) { A.mode = m; root.classList.toggle('photo', m === 'photo'); V = m === 'body' ? bodyV : photoV; stage.show(V); modes(); knobs(); show(); if (m === 'photo') photoV.redo(); }

// ── 存與匯出 ──
function snapBody(az, w, h) { const c = new T.PerspectiveCamera(26, w / h, 5, 2000), s = Math.max(A.w, A.w / A.design.ratio), d = clamp(s * 1.62 / (2 * Math.tan(13 * Math.PI / 180) * Math.min(1, w / h)), 60, 420), b = bodyV, t = b.tgt.clone(); b.tgt.copy(A.anchor.p); const a = Math.atan2(A.anchor.n.x, A.anchor.n.z) + az, e = clamp(Math.asin(clamp(A.anchor.n.y, -1, 1)), -.5, .9); b.pose(c, a, e, d); const r = stage.snap(b.scene, c, w, h); b.tgt.copy(t); return r; }
function snapPhoto() { const c = new T.OrthographicCamera(-photoV.iw / 2, photoV.iw / 2, photoV.ih / 2, -photoV.ih / 2, -10, 10); c.updateMatrixWorld(); return stage.snap(photoV.scene, c, photoV.iw, photoV.ih); }
function compose() {
  const W = 1600, cm = A.mode === 'body' ? A.w : photoV.cm ? photoV.size() / photoV.cm : null, txt = cm ? `${cm.toFixed(1)} × ${(cm / A.design.ratio).toFixed(1)} 公分` : '', g1 = A.gap; bodyV.gp.visible = photoV.gp.visible = false; let c, x;
  const flat = (X, Y, w, h) => { const k = Math.min(w / A.design.w, h / A.design.h), dw = A.design.w * k, dh = A.design.h * k; x.save(); x.translate(X + w / 2, Y + h / 2); if (A.flip) x.scale(-1, 1); x.drawImage(A.design.canvas, -dw / 2, -dh / 2, dw, dh); x.restore(); return [dw, dh]; };
  const foot = y => { x.fillStyle = '#1a1a1a'; x.font = '400 58px "Cormorant Garamond","Noto Serif TC",serif'; x.textAlign = 'left'; x.fillText(txt, 70, y); x.fillStyle = '#7a756f'; x.font = '400 32px "Noto Serif TC",serif'; x.textAlign = 'right'; x.fillText(A.design.src === 'work' ? '百 Hundred　示意圖' : '百千世界　試貼', W - 70, y); };
  if (A.mode === 'body') { c = cv(W, 2000); x = c.getContext('2d'); x.fillStyle = '#f5f2ed'; x.fillRect(0, 0, W, 2000); x.drawImage(snapBody(0, 1600, 1180), 0, 0); x.drawImage(snapBody(-.8, 796, 660), 0, 1188); x.drawImage(snapBody(.8, 796, 660), 804, 1188); foot(1945); } else { const p = snapPhoto(), h = Math.round(W * p.height / p.width); c = cv(W, h + 150); x = c.getContext('2d'); x.fillStyle = '#f5f2ed'; x.fillRect(0, 0, W, h + 150); x.drawImage(p, 0, 0, W, h); foot(h + 95); }
  bodyV.gp.visible = photoV.gp.visible = g1; return c;
}
async function exportSheet() { // 存圖，或帶著部位、尺寸、作品編號去預約
  if (A.mode === 'body' && !A.anchor) return toast('先點身體，把圖放上去'); await document.fonts?.ready; const c = compose(), blob = await new Promise(r => c.toBlob(r, 'image/jpeg', .92)), url = URL.createObjectURL(blob), cm = A.mode === 'body' ? A.w : photoV.cm ? photoV.size() / photoV.cm : null, size = cm ? `${cm.toFixed(1)} × ${(cm / A.design.ratio).toFixed(1)}` : '', place = A.mode === 'body' ? placeName(bodyV.body, A.anchor) : '', mine_ = A.design.src !== 'work';
  const el = openSheet(`<img class="big" alt="試貼示意圖" src="${url}"><div class="fold">${esc([place, size && size + ' 公分'].filter(Boolean).join('　'))}</div><div class="cta">${mine_ ? '<button class="pill dark" data-dl>存成圖片</button><button class="pill" data-go>找侯百千刺這張</button>' : '<button class="pill dark" data-go>帶著這張去預約</button><button class="pill" data-dl>存成圖片</button>'}<button class="pill" data-sh>分享試貼</button></div><p class="note">預約表不能附圖。先把圖存下來，送出以後再用 LINE 傳。</p>`, () => URL.revokeObjectURL(url));
  el.querySelector('[data-dl]').onclick = async () => { if (await saveTo({ filename: `試貼_${today()}.jpg`, data: blob })) toast('存好了'); }; el.querySelector('[data-sh]').onclick = () => share('刺青試貼', LIVE + 'try/'); el.querySelector('[data-go]').onclick = () => book('tattoo', { place, size, ...(mine_ ? { own: 1 } : { ref: A.design.id }) });
}
async function save() {
  if (A.design.src === 'mine' && !mine.some(m => m.id === A.design.id)) await keep(A.design); const photo = A.mode === 'photo'; if (!photo && !A.anchor) return toast('先點身體，把圖放上去'); const g1 = A.gap; bodyV.gp.visible = photoV.gp.visible = false; const sc = photo ? snapPhoto() : snapBody(0, 480, 480); bodyV.gp.visible = photoV.gp.visible = g1; const id = 't' + Date.now(), r = { t: Date.now(), mode: A.mode, d: A.design.src === 'work' ? { w: A.design.id } : { m: A.design.id }, flip: A.flip, thumb: thumb(sc, 200, '#fff') };
  if (photo) { r.photo = photoV.img.toDataURL('image/jpeg', .86); r.p = JSON.parse(JSON.stringify(photoV.p, (k, v) => k === 'g' ? v.flat() : v)); r.cm = photoV.cm; r.m = photoV.m?.flat() || null; r.mv = photoV.mv || 5; } else { const o = bodyV.body.o; Object.assign(r, { w: +A.w.toFixed(2), rot: +A.rot.toFixed(4), skin: A.skin, o: { ...o, thick: { ...o.thick } }, tri: A.anchor.tri, k: A.anchor.k }); }
  if (await store.put('trials', id, r)) { trials.unshift({ id, ...r }); toast('存好了，在「圖」最上面'); } else toast('沒有存成功，等一下再按一次');
}
async function openTrial(t) {
  try { const d = t.d.w ? await fromWork(t.d.w) : await openMine(mine.find(m => m.id === t.d.m)); A.design = d; A.flip = !!t.flip; if (t.mode === 'photo') { await photoV.open(t.photo); Object.assign(photoV.p, t.p); photoV.p.g = Array.from({ length: 9 }, (_, i) => [t.p.g[i * 2], t.p.g[i * 2 + 1]]); photoV.cm = t.cm; photoV.mv = t.mv; photoV.m = t.m ? [[t.m[0], t.m[1]], [t.m[2], t.m[3]]] : null; photoV.tex(); bodyV.tex(); setMode('photo'); } else { A.w = t.w; A.rot = t.rot; bodyV.setSkin(t.skin); bodyV.tex(); bodyV.body.shape(t.o); A.anchor = { tri: t.tri, k: t.k, p: new T.Vector3(), n: new T.Vector3(), up: new T.Vector3() }; setMode('body'); bodyV.reshape({}); bodyV.lookAt(A.anchor); } closeSheet(); show(); } catch (e) { console.warn(e); toast('打不開這一筆'); }
}
export const __t = { A, get body() { return bodyV; }, get photo() { return photoV; }, setMode, act, use, fromWork, compose };
