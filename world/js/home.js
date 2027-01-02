// 家：屋頂打開，每件家具是一個入口；下面是預約和今天的文章。
import * as T from '../vendor/three.js';
import { stage, damp, clamp, lerp } from './stage.js';
import { room } from './warm.js';
import { arrange, lines, napLine } from './tags.js';
import { Kit, meshOf, mats } from './kit.js';
import { build, roof } from './house.js';
import { pup } from './marumaru.js';
import { parts } from './things.js';
import { front, label } from './press.js';
import { openSheet, closeSheet, esc, openArt, pressHtml, bindPress } from './app.js';
import { store, taipei, J, BASE } from './store.js';
import { Relics } from './relic.js';
import { midori } from './plants.js';
import { camera, open as lens, style as lensCss } from './camera.js';
import { pick, renew, hung } from './shuffle.js';
import { wall as hangings, small, load } from './photos.js';
import { book as reserve, calendar, free as days, soon, md } from './book.js';
import { has } from './fine-on.js';
import { place as nook, spot as napSpot, Wake } from './nap.js';
import { trip } from './fog.js';

const env = () => { const k = new Kit(); k.box(.3, .014, .2, '#f1e6cf', { y: .007, r: .004 }).box(.21, .003, .008, '#d9c7a4', { x: -.052, y: .0155, z: -.038, ry: -.62, r: .001 }).box(.21, .003, .008, '#d9c7a4', { x: .052, y: .0155, z: -.038, ry: .62, r: .001 }).cyl(.026, .026, .008, '#a8322a', { y: .018, z: .012, n: 18 }).cyl(.018, .018, .003, '#8e2620', { y: .0235, z: .012, n: 18 }); return meshOf(k.build()); }; // 桌上的信封：寄信給百千
const TOP = 78, EL = 1.09, still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const V3 = new T.Vector3(), PT = new T.Vector2();
renew(() => { if (V?.H) { V.hang(); V.swap(); V.draft?.(); } });

export class HomeView {
  constructor(cb) {
    this.cb = cb; this.scene = new T.Scene(); this.scene.background = new T.Color('#e9d9cd'); this.scene.fog = new T.Fog('#efece6', 1e5, 2e5); // 平常看不見；白白的書會用到
    this.camera = new T.PerspectiveCamera(22, 1, 1, 200); this.hemi = new T.HemisphereLight('#fff6e8', '#b98f6d', 1.25); this.sun = new T.DirectionalLight('#ffe9c8', 2.1); this.sun.castShadow = true; this.sun.shadow.mapSize.set(2048, 2048); Object.assign(this.sun.shadow.camera, { left: -6, right: 6, top: 6, bottom: -6, near: 1, far: 40 }); this.sun.shadow.radius = 5; this.sun.shadow.bias = -.0004; this.sun.shadow.normalBias = .02;
    this.bulbs = [0, 1, 2, 3].map(i => new T.PointLight(i === 3 ? '#7f9dff' : '#ffb765', 0, i === 3 ? 3 : 5.2, 1.5)); this.scene.add(this.hemi, this.sun, this.sun.target, ...this.bulbs); this.ray = new T.Raycaster(); this.az = this.azW = 0; this.el = this.elW = EL; this.zoom = this.zoomW = 1; this.tg = new T.Vector3(); this.tgW = new T.Vector3(); this.lid = 0; this.t = 0; this.panel = 330; this.props = new T.Group(); this.scene.add(this.props);
  }
  make(L) { if (this.H) return; this.H = build(L); this.scene.add(this.H.g); this.walls(); this.sill(); this.reflex(); this.rail(L); this.egg(); this.roof = roof(this.H.W, this.H.D); this.scene.add(this.roof); this.roof.traverse(o => { if (o.isMesh) { o.material = o.material.clone(); o.material.transparent = true; } });
    const sh = new T.Mesh(new T.PlaneGeometry(30, 30), new T.ShadowMaterial({ opacity: .16 })); sh.rotation.x = -Math.PI / 2; sh.position.y = -.23; sh.receiveShadow = true; this.scene.add(sh); this.dog = pup(Kit, mats); const b = this.H.at.dogbed; if (b) { this.dog.group.position.set(b.x, .17, b.z); this.dog.group.scale.setScalar(.62); this.dog.group.rotation.y = 1.1; } this.scene.add(this.dog.group); const A = this.H.at; if (A.table) A.letter = { x: A.table.x + A.table.w * .3, z: A.table.z + .02, w: .3 }; const put = (i, k, x, y, z) => { if (A[k]) this.bulbs[i].position.set(A[k].x + x, y, A[k].z + z); }; has(28) ? put(0, 'lamp', 0, 1.2, 0) : put(0, 'lamp', -.18, .95, 0); put(1, 'night', 0, .62, .05); put(2, 'desk', .1, .85, -.15); put(3, 'dj', 0, .95, .35); this.L = L; if (!stage.soft) this.relics = new Relics(this); } // 沒有 3D 加速的電腦沒有詩神留下的東西
  come(on) { // 每次進家裡決定一次：平常三次有一次在睡，晚上 11 點到早上 6 點三次有兩次（主編 2026-12-25 22:40：「這樣的話可以隨機睡」）
    if (on === undefined) { const h = taipei().getHours(); on = Math.random() < (h >= 23 || h < 6 ? 2 / 3 : 1 / 3); } if (this.wake?.on) this.wake.stop(); this.asleep = this.asleep || false; if (this.nap?.g) this.nap.g.visible = on; this.bedtime(on); if (on && this.nap && !this.wake) { this.wake = new Wake(this); stage.r.compileAsync?.(this.wake.g, this.camera, this.scene).catch(() => { }); } }
  settle() { const d = this.dog, b = this.H.at.dogbed; this.asleep = false; delete this.H.at.nap; d.sleep(false); d.group.position.set(b.x, .17, b.z); d.group.rotation.y = 1.1; } // 走回窩裡了：墊子和毯子還在原地
  rouse() { if (!this.asleep || this.wake?.on) return; this.wake.start(); stage.draw(); }
  bedtime(on) { // 睡著：靠著牆。醒著：在窩裡，跟以前一樣
    if (!this.dog || !this.H.at.dogbed) return; if (this.nap === undefined) { const P = nook(this.H, this.L); this.nap = P ? { P, g: null } : null; } const n = this.nap, d = this.dog, b = this.H.at.dogbed; if (!n || !!this.asleep === on) return; this.asleep = on; if (on && !n.g) { n.g = napSpot(n.P); this.scene.add(n.g); } if (n.g) n.g.visible = on; d.sleep(on);
    if (on) { d.group.position.set(n.P.x + .15 * n.P.d, .046, n.P.z + .02 * n.P.d); d.group.rotation.y = -Math.PI / 2 * n.P.d; this.H.at.nap = { x: n.P.x + .24 * n.P.d, z: n.P.z - .12 * n.P.d, w: .6, d: 1.3 }; } else { d.group.position.set(b.x, .17, b.z); d.group.rotation.y = 1.1; delete this.H.at.nap; } }
  resize(w, h) { this.camera.aspect = w / h; this.fit(); }
  fit() { // 上面留一排牌子、下面留兩排，中間放房子
    const w = stage.w, h = stage.h, wide = w > 900, v = 2 * Math.tan(11 * Math.PI / 180), HW = (this.H?.W || 7.9) + .75, HD = this.H?.D || 5.7, up = wide ? 100 : TOP + 30, low = wide ? 70 : this.panel + 58, free = Math.max(110, h - up - low), span = HD * Math.sin(EL) + 1.15 * Math.cos(EL) + .1; this.free = free;
    this.d0 = Math.max(span / (v * free / h), HW / (v * (wide ? (w - 480) / w : 1) * w / h) + HD * .5 * Math.cos(EL) + .2); this.off = h / 2 - (up + free / 2) - 4; this.offX = wide ? 212 : 0; this.camera.updateProjectionMatrix();
  }
  light() { const now = taipei(), h = now.getHours() + now.getMinutes() / 60, n = clamp(h < 12 ? (6.6 - h) / 1.2 : (h - 16.6) / 1.6, 0, 1); this.night = n; this.scene.background.set('#efe4d6').lerp(new T.Color('#4a4254'), n * .92); this.hemi.intensity = lerp(1.4, 1.05, n); this.hemi.color.set('#fff8ec').lerp(new T.Color('#cdbad0'), n); this.sun.intensity = lerp(2.3, 1.05, n); this.sun.color.set('#fff0d6').lerp(new T.Color('#9fa8dc'), n); this.sun.position.set(-3.6, 9, 4.5); this.bulbs.forEach((b, i) => { b.intensity = n * [6, 3.8, 3.2, 2.6][i]; }); this.relics?.mood.base(); return n; }
  paint(r) { this.relics ? this.relics.paint(r) : r.render(this.scene, this.camera); }
  top() { const e = this.lid < .5 ? 2 * this.lid ** 2 : 1 - (2 - 2 * this.lid) ** 2 / 2; this.roof.position.y = e * 5.2; this.roof.rotation.z = e * .16; this.roof.traverse(o => { if (o.isMesh) o.material.opacity = 1 - clamp((e - .3) / .6, 0, 1); }); this.roof.visible = this.lid < 1; }
  day(D) { // 茶几上是今天那一期和預約簿，繪圖桌上是抽到的一張畫
    this.props.clear(); this.paper = null; const A = this.H.at, G = this.props, put = (m, x, y, z, s = 1, r = 0) => { m.position.set(x, y, z); m.scale.setScalar(s); m.rotation.y = r; G.add(m); return m; };
    if (A.table && D.press) { const g = new T.Group(), f = new T.Mesh(new T.PlaneGeometry(.34, .465), new T.MeshStandardMaterial({ map: front(D.press), roughness: .95 })); f.rotation.x = -Math.PI / 2; f.position.y = .012; g.add(f); const b = new T.Mesh(new T.BoxGeometry(.345, .02, .47), new T.MeshStandardMaterial({ color: D.press.ed === 'night' ? '#2a2f3d' : '#e9e1cf' })); g.add(b); put(g, A.table.x - A.table.w * .27, .377, A.table.z, 1, .12); g.y0 = .377; this.paper = g; }
    if (A.table) { put(meshOf(parts('coffee')), A.table.x + A.table.w * .04, .365, A.table.z - .18, .12); put(env(), A.table.x + A.table.w * .3, .367, A.table.z + .02, 1, -.1); }
    if (A.desk) { const c = document.createElement('canvas'); c.width = 200; c.height = 260; const x = c.getContext('2d'); x.fillStyle = '#fbf7ee'; x.fillRect(0, 0, 200, 260); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; this.draft = () => import('./design.js').then(async m => { const id = this.work = pick('desk', (await m.worksIndex()).map(w => w[0])), w = await m.fromWork(id), s = Math.min(170 / w.w, 230 / w.h); if (id !== this.work) return; x.fillRect(0, 0, 200, 260); x.drawImage(w.canvas, 100 - w.w * s / 2, 130 - w.h * s / 2, w.w * s, w.h * s); t.needsUpdate = true; stage.draw(); }).catch(() => { }); this.draft(); const p = new T.Mesh(new T.PlaneGeometry(.3, .39), new T.MeshStandardMaterial({ map: t, roughness: .9 })); p.rotation.set(-Math.PI / 2, 0, Math.PI / 2 + .08); p.position.set(A.desk.x + .02, .527, A.desk.z + .06); G.add(p); }
    G.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); stage.draw();
  }
  walls() { // 牆上的兩幅：畫作一張、刺青照一張，每次打開換
    this.fr = []; for (const [k, q] of [['art', 'p'], ['ink', 't']]) { const a = this.H.at[k]; if (!a) continue; const m = new T.MeshStandardMaterial({ color: '#d9d0c2', roughness: .7 }), p = new T.Mesh(new T.PlaneGeometry(a.w - .1, .52), m); p.position.set(a.x, .55, a.z + .021); this.scene.add(p); this.fr.push({ q, m }); } this.swap();
  }
  swap() { for (const f of this.fr) hung(f.q).then(async u => { if (u === f.u) return; f.u = u; const i = await load(u); if (u !== f.u) return; const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; f.m.map?.dispose(); f.m.map = t; f.m.color.set('#fff'); f.m.needsUpdate = true; stage.draw(); }).catch(() => { f.u = null; }); }
  rail(L) { // 房間床尾右邊那段空牆，只掛一張照片（主編 2026-12-24：「右邊明明有空牆。你放一張就好了」）
    const b = L.items.find(q => q.k === 'bed'), e = L.out[2]; if (!b || e - b.r[2] > 30) return; const z1 = b.r[3], z2 = Math.min(L.out[3], ...L.items.filter(q => q.r[2] > e - 30 && q.r[1] > z1).map(q => q.r[1])), x = (e - L.c[0]) * .01 - .06, z = ((z1 + z2) / 2 - L.c[1]) * .01; if (z2 - z1 < 80) return;
    this.pg = new T.Group(); this.pg.position.set(x, .54, z); this.pg.rotation.y = -Math.PI / 2; this.scene.add(this.pg); this.pa = { x: x - .04, z, w: .1, d: .6 }; this.hp = new T.Mesh(new T.BoxGeometry(.16, .72, .8), new T.MeshBasicMaterial({ visible: false })); this.hp.position.set(x - .06, .54, z); this.scene.add(this.hp); this.hp.updateMatrixWorld(); this.hang();
  }
  hang() { // 從牆上那些照片抽一張，每次打開換；點它翻全部
    if (!this.pg || !this.ph) return; const id = pick('photo', this.ph.map(q => q.s)), p = this.ph.find(q => q.s === id), A = this.H.at; if (p) A.photos = this.pa; else delete A.photos; if (p?.s === this.ps) return; this.ps = p?.s; this.pg.traverse(o => { o.geometry?.dispose(); o.material?.map?.dispose(); o.material?.dispose(); }); this.pg.clear(); if (p) this.print(p); stage.draw();
  }
  print(p) { // 深木框、白襯紙、照片
    const r = clamp(p.r, .66, 1.5), h = Math.min(.5, .6 / r), w = h * r, B = (W, H, D, z, c) => { const o = new T.Mesh(new T.BoxGeometry(W, H, D), new T.MeshStandardMaterial({ color: c, roughness: .8 })); o.position.z = z; o.castShadow = o.receiveShadow = true; this.pg.add(o); }, m = new T.MeshStandardMaterial({ color: '#d9d0c2', roughness: .7 }), f = new T.Mesh(new T.PlaneGeometry(w, h), m);
    B(w + .12, h + .12, .03, .015, '#3a241a'); B(w + .08, h + .08, .006, .031, '#fffaf0'); f.position.z = .036; f.receiveShadow = true; this.pg.add(f);
    load(small(p)).then(i => { const a = w / h, H = 560 / Math.max(1, a), c = document.createElement('canvas'); c.height = Math.round(H); c.width = Math.round(H * a); const k = Math.max(c.width / i.naturalWidth, c.height / i.naturalHeight), W = i.naturalWidth * k, Q = i.naturalHeight * k, n = c.getContext('2d'); n.imageSmoothingQuality = 'high'; n.drawImage(i, (c.width - W) / 2, (c.height - Q) * .4, W, Q); const x = new T.CanvasTexture(c); x.colorSpace = T.SRGBColorSpace; x.anisotropy = 8; m.map = x; m.color.set('#fff'); m.needsUpdate = true; stage.draw(); }).catch(() => { });
  }
  sill() { // 廚房窗台上的 Midori，點一下幫她換水（主編 2026-12-24）
    const a = this.H.at.counter; if (!a) return; const m = this.mid = midori(); m.g.position.set(a.x + a.w * .05, .575, a.z - a.d / 2 - .015); this.scene.add(m.g); m.g.updateMatrixWorld(true); this.H.at.midori = { x: m.g.position.x + m.x, z: m.g.position.z + .08, w: .4, d: .3 };
  }
  reflex() { // 房間右下角櫃子上的相機，靠牆上照片那側：按到了拿起來，翻記者時期的照片（主編 2026-12-24，不標示；「別放沙發，放這附近吧」）
    const a = this.H.at.drawer; if (!a) return; lensCss(); const g = this.cg = camera(), x = a.x - .01, z = a.z - a.d * .27; g.position.set(x, .822, z); g.rotation.y = -.42; this.scene.add(g); this.ch = new T.Mesh(new T.BoxGeometry(.5, .34, .34), new T.MeshBasicMaterial({ visible: false })); this.ch.position.set(x, .97, z + .02); this.scene.add(this.ch); this.ch.updateMatrixWorld(); this.H.at.cam = { x, z: z + .04, w: .4, d: .3 };
  }
  egg() { // 盤旁邊的蛋：合成獸
    const a = this.H.at.dj; if (!a) return; const x = a.x - a.w * .22, z = a.z + a.d / 2 + .52, g = new T.Group(), m = new T.MeshStandardMaterial({ color: '#5b74b8', roughness: .32 }), e = this.eg = new T.Mesh(new T.SphereGeometry(.19, 40, 30), m), c = new T.Mesh(new T.CylinderGeometry(.25, .27, .1, 36), new T.MeshStandardMaterial({ color: '#2a2623', roughness: .9 })); c.position.y = .06; const p = e.geometry.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i) / .19, k = 1 - .13 * y; p.setX(i, p.getX(i) * k); p.setZ(i, p.getZ(i) * k); p.setY(i, y * .235); } e.geometry.computeVertexNormals(); e.position.y = .33; e.rotation.y = 1.2; g.add(c, e); g.position.set(x, 0, z); g.traverse(o => { if (o.isMesh) o.castShadow = o.receiveShadow = true; }); this.scene.add(g); const h = new T.Mesh(new T.BoxGeometry(.56, .62, .56), new T.MeshBasicMaterial({ visible: false })); h.position.set(x, .3, z); h.userData.k = 'creature'; this.scene.add(h); h.updateMatrixWorld(); this.H.hits.push(h); this.H.at.creature = { x, z, w: .5, d: .5 };
    const i = new Image(); i.onload = () => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.wrapS = T.MirroredRepeatWrapping; t.repeat.x = 2; t.needsUpdate = true; m.map = t; m.color.set('#fff'); m.needsUpdate = true; stage.draw(); }; i.src = 'skin/blue.webp';
  }
  pick(px, py) { // 丸丸的身上和外面一小圈都先算牠（主編 2026-12-26：「丸丸的夢很難點到，那邊有照片又有相機」）；照片和相機露出來的地方照樣點得到
    const at = (x, y) => this.ray.setFromCamera(PT.set(x / stage.w * 2 - 1, -(y / stage.h) * 2 + 1), this.camera), hit = o => !!o && this.ray.intersectObject(o, true).length > 0, dog = this.wake?.on ? this.wake.o.m : this.dog.mesh, me = this.wake?.on ? null : this.asleep ? 'nap' : 'dogbed'; at(px, py); if (hit(dog)) return me;
    const real = this.H.at.photos && hit(this.pg) ? 'photos' : hit(this.cg) ? 'cam' : null; if (real) return real; for (const r of [9, 18]) for (let i = 0; i < 8; i++) { at(px + Math.cos(i * .785) * r, py + Math.sin(i * .785) * r); if (hit(dog)) return me; } at(px, py);
    const near = (k, y, l, r, t, b) => { const a = this.H.at[k]; if (!a || this.zoomW > 1.1) return false; V3.set(a.x, y, a.z).project(this.camera); const x = px - (V3.x + 1) / 2 * stage.w, z = py - (1 - V3.y) / 2 * stage.h; return x > -l && x < r && z > -t && z < b; };
    if (this.H.at.photos && this.ray.intersectObject(this.hp, false).length) return 'photos'; if (this.mid && this.ray.intersectObject(this.mid.hit, false).length) return 'midori'; if (this.ch && this.ray.intersectObject(this.ch, false).length || near('cam', .92, 22, 14, 22, 5)) return 'cam'; if (near('photos', .84, 18, 31, 22, 34)) return 'photos'; const h = this.ray.intersectObjects(this.H.hits, false)[0], k = h?.object.userData.k; if (k === 'table' && h.point.x > this.H.at.table.x + .12) return 'letter'; return k || null; }
  look(k) { this.quiet = k === 'nap' || this.quiet && !k; if (this.napLook && k !== 'nap') this.azW = 0; this.napLook = k === 'nap' || this.asleep && k === 'dogbed'; if (this.asleep && k === 'dogbed') k = 'nap'; const a = k && this.H.at[k]; const dog = k === 'dogbed'; this.zoomW = a ? dog ? 3.5 : 2 : 1; this.tgW.set(a ? clamp(a.x, -2.6, 2.6) : 0, a ? .35 : 0, a ? a.z - (dog ? 0 : .1) : 0); if (dog) this.tgW.x = a.x; this.elW = a ? dog ? .6 : .78 : EL; if (a && k === 'photos') { this.low = true; this.zoomW = 2.8; this.elW = .6; this.tgW.set(a.x, .6, a.z); this.azW = -1.05; } if (a && k === 'midori') { this.zoomW = 6.6; this.elW = .5; this.tgW.set(a.x + .04, .82, a.z); } if (a && k === 'cam') { this.zoomW = 7; this.elW = .42; this.tgW.set(a.x - .1, .92, a.z); this.azW = -.3; this.low = true; } if (a && k === 'nap') { this.zoomW = 5.4; this.elW = .56; this.tgW.set(a.x, .14, a.z); this.azW = 1.0 * this.nap.P.d; this.low = true; } stage.draw(); }
  dusk(dt) { // 深夜十一點到清晨五點，紅沙發腳下淡淡亮著：點了是〈於〉（主編 2027-01-03：不要一直掛在右下角）
    const a = this.H.at.sofa, on = !!a && this.lid >= 1 && !stage.soft && !!hooks?.night?.(); if (on && this.halo === undefined) { this.halo = null; import('./land-kit.js').then(m => { this.halo = new m.Halo(this.scene); stage.draw(); }).catch(() => { }); } return !!this.halo?.tick(dt, on ? { id: a, x: a.x + .12, z: a.z, y: a.m.position.y + .03, r: a.w * .5 + .62, rz: a.d * .5 + .42 } : null, .25); }
  follow() { // 牠走，鏡頭跟著一點；手指自己轉過、或去看別的東西，就不跟
    const w = this.wake; if (!this.napLook || /^(ear|pose)$/.test(w.st)) return; const b = this.H.at.dogbed, k = w.st === 'rise' || w.st === 'walk' ? .5 : .85; this.tgW.set(w.p.x + (b.x - w.p.x) * k, .3, w.p.z + (b.z - w.p.z) * k); this.zoomW = 3.5; this.elW = .62; this.azW = 0; if (!w.on || w.st === 'swap') { this.look('dogbed'); this.quiet = true; } }
  tick(dt) {
    if (!this.H) return false; this.t += dt; let more = false; const s = (o, k, w, r = 6) => { const v = damp(o[k], w, r, dt); if (Math.abs(v - w) > .001) more = true; o[k] = v; }; s(this, 'az', this.azW, this.spin ? 22 : 7); s(this, 'el', this.elW, 7); s(this, 'zoom', this.zoomW, 5); s(this.tg, 'x', this.tgW.x, 5); s(this.tg, 'y', this.tgW.y, 5); s(this.tg, 'z', this.tgW.z, 5);
    if (this.mid?.tick(dt)) more = true; if (this.dusk(dt)) more = true;
    if (this.lid < 1) { this.lid = Math.min(1, this.lid + dt / 1.15); this.top(); more = true; this.cb.lid?.(this.lid); }
    if (this.H.fan && !stage.soft) this.H.fan.rotation.x += dt * .8; if (this.H.candle) this.H.candle.set(this.night || 0, this.t); if (this.eg && !stage.soft) { const q = Math.sin(this.t * 1.5) * .018; this.eg.scale.set(1 + q, 1 - q, 1 + q); }
    if (this.relics) { if (this.relics.tick(dt)) more = true; if (this.relics.pose(this)) more = true; else this.relics.note(this, dt); }
    if (this.wake?.on) { this.wake.tick(Math.min(dt, .05)); this.follow(); more = true; }
    if (this.dog.tick(dt, this.t) && !(stage.soft && this.dog.t > 5)) more = true; else if (!stage.soft && (this.br = (this.br || 0) + dt) > .06) { this.br = 0; more = true; }
    const d = this.d0 / this.zoom * (1 + (1 - this.lid) * .12), c = this.camera; c.position.set(this.tg.x + Math.sin(this.az) * Math.cos(this.el) * d, this.tg.y + Math.sin(this.el) * d, this.tg.z + Math.cos(this.az) * Math.cos(this.el) * d); c.lookAt(this.tg); this.relics?.sway(c); c.setViewOffset(stage.w, stage.h, this.offX || 0, this.off + (this.lift || 0), stage.w, stage.h); c.updateMatrixWorld(); if (more || stage.need) this.cb.frame?.(); return more;
  }
}

// ── 牌子 ──
let V, el, hooks, D, on = false; const $ = s => el.querySelector(s);
async function gather(date) { const pr = store.by[date] || [], F = await soon(); return { date, press: pr.find(p => p.ed === 'day') || pr[0], L: hooks.arts(), next: F.days[0] }; }
const fresh = () => days().then(F => { if (on && D && F.days[0] !== D.next) { D.next = F.days[0]; chips(); size(); } }); // 行事曆比較慢回來的話，門口的牌子再換
function chips() { // 牌子放在屋外，拉一條線到那件家具；上排、下排。丸丸、部位、照片、查理不放牌子（主編 2026-12-24：「可不可以不要顯示文字」），東西照樣點，按鈕留給報讀用
  const L = [], add = (k, side, b, s = '') => { if (V.H.at[k]) L.push({ k, side, b: String(b), s, q: side === 'q' }); };
  add('art', 't', '畫作'); add('ink', 't', '刺青'); if (D.next) add('door', 't', md(D.next), '有空'); add('tarot', 't', '塔羅'); add('scope', 't', '星盤'); add('photos', 'q', '照片'); add('cam', 'q', '相機');
  add('dj', 'b', '聲音台'); add('creature', 'b', '合成獸'); add('tyre', 'q', '查理'); add('desk', 'b', '試貼'); add('shelf', 'b', '文字'); if (D.press) add('table', 'b', D.press.no ? self.bwLang?.t(D.press.no, 'No. ' + D.press.no) || D.press.no : label(D.press), D.press.no && self.bwLang?.get() !== 'en' ? '期' : ''); add('lounge', 'q', '部位'); add('letter', 'b', '寄信'); add('speaker', 'b', 'DJ IOO'); add('dogbed', 'q', '丸丸');
  const box = $('.h-lb'); box.innerHTML = '<svg></svg>' + L.map((q, i) => q.q ? `<button data-i="${i}" class="q q-${q.k}" aria-label="${esc(q.b)}"></button>` : q.k === 'speaker' ? `<button data-i="${i}" class="play" aria-label="${esc(q.b)}"><svg viewBox="0 0 24 24"><path d="M7.5 5v14l11-7z"/></svg></button>` : `<button data-i="${i}"${/^[\d,.:/]+$/.test(q.b) ? '' : ' class="zh"'}><b>${esc(q.b)}</b>${q.s ? `<span>${esc(q.s)}</span>` : ''}</button>`).join(''); [...box.querySelectorAll('button')].forEach((b, i) => { b.onclick = () => tap(L[i].k); }); D.chips = L;
}
// 丸丸睡著的時候，拉一條一樣的細線到牠身上，沒有字；醒了就淡掉（主編 2026-12-26：「丸丸的提示線條要重啟嗎」「好，睡著才出現」）。線頭放在牌子之間的空位，牌子不為它讓開
let na = 0, nt = 0; function nap(L, P, a, b, top, bot) {
  const z = V.H.at.nap, on = !!z && V.asleep && !V.wake?.on, t = performance.now(), dt = Math.min(.1, (t - nt) / 1000); nt = t; if (z) D.nz = [z.x, .16, z.z]; na = clamp(na + (on ? dt : -dt) / .5, 0, 1); if (na !== (on ? 1 : 0)) stage.draw(); if (!na || !D.nz) return ''; const e = P(...D.nz); D.memo.nap = napLine(D.memo, L, e, a, b, top, bot); return `<g opacity="${na.toFixed(2)}">${lines([{ s: D.memo.nap.s, e }])}</g>`;
}
function place() { // 牌子跟著房子走
  if (!D?.chips || !V.H) return; const box = $('.h-lb'), A = V.H.at, el_ = box.querySelectorAll('button'), svg = box.firstChild, hid = V.lid < .8 || V.zoomW > 1.1; box.style.opacity = hid ? 0 : 1; box.classList.toggle('off', hid); if (hid || !svg) return; const P = (x, y, z) => { V3.set(x, y, z).project(V.camera); return [(V3.x + 1) / 2 * stage.w, (1 - V3.y) / 2 * stage.h]; }, W = V.H.W / 2, H = V.H.D / 2, wide = stage.w > 900, x1 = wide ? 24 : 6, x2 = wide ? stage.w - 440 : stage.w - 6;
  const c4 = [[-W, -H], [W, -H], [-W, H], [W, H]].flatMap(([x, z]) => [P(x, .95, z), P(x, -.22, z)]), top = Math.min(...c4.map(p => p[1])), bot = Math.max(...c4.map(p => p[1])), O = D.chips.map((q, i) => { const a = A[q.k], b = el_[i]; q.w ||= b.offsetWidth; const [x, y] = P(a.x, { door: .7, photos: .84, cam: .92, art: .7, ink: .7, tarot: .5, scope: .7, speaker: .6, shelf: .9, desk: .5, dj: .6 }[q.k] ?? .3, a.z); return { i, b, q: q.q, x, w: q.w, side: q.side, ax: x, ay: y }; });
  const T_ = O.filter(o => !o.q); arrange(D.memo ||= {}, T_, x1, x2, top, bot); svg.innerHTML = lines(T_) + nap(T_, P, x1, x2, top, bot); O.forEach(o => { if (o.q) { o.b.style.transform = `translate(${o.ax.toFixed(1)}px,${o.ay.toFixed(1)}px)`; return; } o.b.style.transform = `translate(${(o.x - o.w / 2).toFixed(1)}px,${(o.y - 12).toFixed(1)}px)`; });
}
const AR = d => `<svg viewBox="0 0 24 24"><path d="${d < 0 ? 'm15 5-7 7 7 7' : 'm9 5 7 7-7 7'}"/></svg>`;
function panel() {
  const p = D.press; $('.h-panel').innerHTML = `<button class="h-grab" aria-label="展開清單"></button><div class="cta h-cta"><button class="pill dark" data-k="tattoo">約刺青</button><button class="pill dark" data-k="tarot">約塔羅、占星</button><button class="pill" data-k="cal">有空的日子</button></div><div class="h-top"><button class="ar" data-go="-1" aria-label="前一期"${hooks.near(-1) ? '' : ' disabled'}>${AR(-1)}</button><div class="h-no">${p ? `<span>百千報</span><b>${esc(p.no ? `第 ${p.no} 期` : label(p))}</b><span>${md(D.date)}</span>` : ''}</div><button class="ar" data-go="1" aria-label="後一期"${hooks.near(1) ? '' : ' disabled'}>${AR(1)}</button></div><div class="h-list">${D.L.map(a => `<button class="tl ta" data-a="${a.z}"><em>${esc(a.p.it.find(x => x[0] === a.k)?.[1] || '')}</em><span>${esc(a.t)}</span></button>`).join('')}<p class="note">這裡是丸之屋</p></div>`;
  el.querySelectorAll('[data-go]').forEach(b => { b.onclick = () => hooks.shift(+b.dataset.go); }); el.querySelectorAll('[data-a]').forEach(b => { b.onclick = () => openArt(b.dataset.a); }); el.querySelectorAll('[data-k]').forEach(b => { b.onclick = () => b.dataset.k === 'cal' ? tap('door') : reserve(b.dataset.k); });
}
export const view = () => V;
export async function show(date) { D = await gather(date); const n = V.light(); hooks.tone(n, '#' + V.scene.background.getHexString()); chips(); panel(); V.day(D); size(); fresh(); }
function size() { // 房子要看得清楚，剩下的高度才給清單
  const p = $('.h-panel'), wide = innerWidth > 900, H = document.querySelector('#app').clientHeight, h = wide ? 0 : clamp(H - 64 - TOP - 88 - innerWidth * .69, 168, H * .46); p.style.setProperty('--h', h.toFixed(0) + 'px'); p.style.setProperty('--t', (H - 64 - 92).toFixed(0) + 'px'); V.panel = h; V.fit(); D.chips?.forEach(q => { q.w = 0; }); stage.draw(); }
const tall = on => { const p = $('.h-panel'); p.classList.toggle('tall', on); const L = $('.h-list'); if (!on && L) L.scrollTop = 0; };
function grab() { // 往上拉看全部，拉到底再往下收
  const p = $('.h-panel'); let y0 = null, done = false; const isT = () => p.classList.contains('tall');
  p.addEventListener('touchstart', e => { y0 = e.touches[0].clientY; done = false; }, { passive: true });
  p.addEventListener('touchmove', e => { if (y0 == null || innerWidth > 900) return; const dy = e.touches[0].clientY - y0, L = $('.h-list'); if (!isT() || done) e.preventDefault(); if (done) return; if (!isT() && dy < -14) { tall(true); done = true; } else if (isT() && dy > 26 && (L.scrollTop <= 0 || !e.target.closest('.h-list'))) { tall(false); done = true; } }, { passive: false });
  p.addEventListener('wheel', e => { if (innerWidth > 900) return; if (!isT() && e.deltaY > 0) tall(true); else if (isT() && e.deltaY < 0 && $('.h-list').scrollTop <= 0) tall(false); }, { passive: true });
  p.addEventListener('click', e => { if (e.target.closest('.h-grab')) tall(!isT()); }); addEventListener('resize', () => { if (on) size(); });
}

// ── 點家裡的東西 ──
const GO = { dj: 'sound', creature: 'creature', chair: 'tattoo', desk: 'tattoo', shelf: 'books', art: 'art', ink: 'ink', tarot: 'tarot', scope: 'stars', photos: 'wall' }; // 這些東西會打開另一頁，離開就回到家
export function tap(k) {
  const back = () => { V.look(null); V.lift = 0; V.dog.rest(); };
  if (GO[k]) { V.look(k); return void setTimeout(() => on && hooks.page(GO[k], k === 'desk' && V.work ? { work: V.work } : undefined), still() ? 0 : 620); }
  if (k === 'table') { if (!D.press) return; const b = openSheet(pressHtml(D.press), back); bindPress(b); V.look('table'); V.lift = 26; return; }
  if (k === 'cam') { V.look('cam'); const L = fetch('data/reporter.json').then(r => { if (!r.ok) throw 0; return r.json(); }); return void setTimeout(async () => { try { const q = await L; if (on) lens(q, u => BASE + u, () => { V.azW = 0; V.look(null); }); } catch { V.azW = 0; V.look(null); } }, still() ? 0 : 700); }
  if (k === 'midori') { V.look('midori'); return void setTimeout(() => { V.mid.change(); stage.draw(); }, V.zoom > 2.6 ? 0 : 520); }
  if (k === 'letter') { V.look('letter'); V.lift = 26; return void import('./letter.js').then(m => m.open(back)); }
  if (k === 'door') { V.look('door'); V.lift = 26; return void calendar(back); }
  if (k === 'speaker') { V.look('speaker'); V.lift = 26; return void import('./mix.js').then(m => m.open(back)); }
  if (k === 'lounge' || k === 'dumbbell') { V.look(k); return void setTimeout(() => on && hooks.gym(), still() ? 0 : 480); }
  if (k === 'tyre' || k === 'toolbox') return hooks.car();
  if (k === 'nap') { if (DR.busy) return; DR.busy = 1; closeSheet(); V.lift = 0; const f = V.zoom > 3; V.look('nap'); V.dog.flick(); const m = import('./nap-dream.js'); return void setTimeout(async () => { try { const q = await m; if (!on) return; DR.m = q; await q.fall(() => on && V.asleep, end => { if (!on) return; V.rouse(); if (end) q.keep(V); }); } catch (e) { console.warn(e); if (on) V.rouse(); } finally { DR.busy = 0; } }, f || still() ? 0 : 640); } // 睡著時點牠：進牠的夢（nap-dream.js，主編 2026-12-26「讓他在丸丸夢裏」）；夢完或離開，牠才醒，走回窩裡坐好。坐好再點，才是牠的紀錄
  if (k === 'dogbed' || k === 'dogtable') { if (!V.asleep) V.dog.poke(); V.look('dogbed'); V.lift = 26; hooks.dog(() => on && V.zoomW > 3, back); return; } // 丸丸：先有反應，再看照片
  if (k === 'sofa' && hooks.night?.()) { V.look('sofa'); const at = () => { const a = V.H.at.sofa, p = new T.Vector3(a.x, .3, a.z).project(V.camera), x = (p.x + 1) / 2 * stage.w, y = (1 - p.y) / 2 * stage.h; return { x0: x - 40, x1: x + 40, y0: y - 34, y1: y + 34 }; }; at.back = () => { if (on && V.zoomW > 1.1) V.look(null); }; return void setTimeout(() => { if (on) hooks.night(at); }, still() ? 0 : 520); }
  if (k === 'bed' || k === 'night' || k === 'rack' || k === 'sofa' || k === 'lamp') V.look(V.zoomW > 1.1 ? null : k);
}

const DR = { m: null, busy: 0 }; export const dreaming = () => { if (!DR.m?.on()) return false; DR.m.wake(); return true; }; // 在夢裡按離開：先回到家
let g0 = null, g0r = 0; const ptr = {
  down(e, P) { if (DR.m?.on()) return DR.m.hand.down(e); const R = V.relics; if (R?.h) return; if (P.size === 2) { R?.up(true); g0r = 0; const [a, b] = [...P.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: V.zoomW }; } else { if (R?.down(e.clientX, e.clientY)) g0r = 1; g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }; V.spin = true; } },
  move(e, P) { if (DR.m?.on()) return DR.m.hand.move(e); if (!g0) return; if (!g0.pinch && V.relics?.move(e.clientX, e.clientY)) return; if (g0.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()]; V.zoomW = clamp(g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch, 1, 2.6); return; } const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly; if (Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 7) g0.mv = true; if (!g0.mv) return; V.azW = clamp(V.azW - dx * .006, -.9, .9); V.elW = clamp(V.elW + dy * .005, .45, 1.35); g0.lx = e.clientX; g0.ly = e.clientY; },
  up(e, P) { if (DR.m?.on()) return DR.m.hand.up(e); const R = V.relics; if (R?.h) { R.up(); g0 = null; g0r = 0; V.spin = false; return; } if (P.size) return; V.spin = false; const g = g0; g0 = null; const nd = g0r && R?.up(g?.mv); g0r = 0; // 輕點：東西動一下，底下的家具照樣打開
    if (!g || g.pinch || g.mv || performance.now() - g.t > 600) return; const k = V.pick(e.clientX, e.clientY); if (k) tap(k); else if (nd) return; else if (document.querySelector('#sheet').classList.contains('on')) closeSheet(); else V.look(null); },
  cancel() { if (DR.m?.on()) return DR.m.hand.cancel(); V.relics?.up(true); g0 = null; g0r = 0; V.spin = false; },
  wheel(e) { if (DR.m?.on()) return; if (V.relics?.h) return; V.zoomW = clamp(V.zoomW * Math.exp(-e.deltaY * .0012), 1, 2.6); },
};
export const hand = () => ptr;
let nap0; export const now = () => V && !V.tgW.lengthSq() ? { a: V.azW, e: V.elW, z: V.zoomW } : {}; // 從哪個角度看著家。湊近看某一樣的時候，回來先看整間
export function wake(o) { if (!V || !on || ![o?.a, o?.e, o?.z].every(Number.isFinite)) return; V.az = V.azW = clamp(o.a, -.9, .9); V.el = V.elW = clamp(o.e, .45, 1.35); V.zoom = V.zoomW = clamp(o.z, 1, 2.6); stage.draw(); }
export async function open(host, h, date, quick) {
  hooks = h; el = host; if (!V) { el.innerHTML = '<div class="h-lb"></div><div class="h-panel"></div>'; V = room(new HomeView({ frame: place }), { own: 1 }); grab(); } if (!V.H) { const [L, ph] = await Promise.all([J('data/home.json'), hangings().catch(() => [])]); V.ph = ph; V.make(L); }
  on = true; el.hidden = false; tall(false); V.lid = quick || still() ? 1 : 0; V.roof.visible = !V.lid; V.lift = 0; V.zoom = V.zoomW = 1; V.az = V.azW = 0; if (V.low) { V.low = false; V.el = V.elW = EL; } V.tgW.set(0, 0, 0); V.tg.set(0, 0, 0); const pk = V.H.pack; if (pk && (!quick || !pk.m)) { pk.deal(); V.H.at.tarot.full = pk.full; } await show(date); if (nap0 === undefined) { nap0 = trip.was('nap') ?? null; trip.keep('nap', () => V?.asleep); } if (nap0 != null || !quick || V.asleep === undefined) V.come(nap0 ?? undefined); nap0 = null; if (V.relics) { stage.w && V.fit(); await V.relics.enter(); } stage.show(V); return V;
}
export function leave() { on = false; DR.m?.gone(); if (el) el.hidden = true; if (V?.wake?.on) { V.settle(); V.wake.stop(); } V?.relics?.leave(); V?.dog.rest(); }
// 手機把手勢收走的時候（來電、切出去），東西自己放回去
addEventListener('pointercancel', () => { if (on) ptr.cancel(); }); addEventListener('blur', () => { if (on && V?.relics?.h) ptr.cancel(); }); document.addEventListener('visibilitychange', () => { if (document.hidden && on && V?.relics?.h) ptr.cancel(); });
