// 主編家裡的兩盆植物，照他 2026-12-24 傳的照片做。裏表同一份。
// 門口：蝴蝶之舞，跟了他五年左右，種在白色長花盆裡，放在生鏽的鐵架上。廚房窗台：Midori，兩年，插在高腳杯裡，永遠三片葉子。
import * as T from '../vendor/three.js';
import { Kit, meshOf, mats } from './kit.js';

const rnd = s => { const x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); }, PI = Math.PI;
// 一片葉子：底在原點、往 +Y 長、薄薄兩面。out(角度) 是外形，bend(x, y) 是彎法；a、b 是從中心算起的哪一圈到哪一圈
function blade(out, bend, a, b, thick, mid, n = 18) {
  const P = [], I = [], R = a ? [a, b] : [0, b * .55, b], at = (r, i, s) => { const [x, y] = out(i / n * 2 * PI), X = x * r, Y = mid + (y - mid) * r; P.push(X, Y, bend(X, Y) + s * thick * (1 - r * r * .92)); };
  for (const s of [1, -1]) { const o = P.length / 3; R.forEach(r => { for (let i = 0; i < n; i++) at(r, i, s); }); for (let j = 0; j < R.length - 1; j++) for (let i = 0; i < n; i++) { const p = o + j * n + i, q = o + j * n + (i + 1) % n, u = p + n, v = q + n, c = !R[j]; s > 0 ? I.push(p, u, v) : I.push(p, v, u); if (!c) s > 0 ? I.push(p, v, q) : I.push(p, q, v); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); return g;
}

// ── 蝴蝶之舞 ──
const RIM = '#ee8ea9', SKIN = ['#8fa09d', '#9a95ab', '#84979a', '#a3a4b0', '#93a88f'];
const scal = t => { const c = Math.cos(t), s = Math.sin(t); const k = 1 + .035 * Math.cos(t * 9) * (s > -.2 ? 1 : 0), y = .5 + s * .5 * k; return [c * .47 * k * (.3 + .7 * Math.min(1, Math.max(0, y) * 1.55) ** .8), y]; }; // 上寬下窄、邊緣有波浪
const cup = (x, y) => -(x * x * .55 + (y - .35) ** 2 * .2), L1 = blade(scal, cup, 0, .88, .045, .5, 36), L2 = blade(scal, cup, .88, 1.02, .045, .5, 36);
const leaf = (k, x, y, z, s, a, tilt, i, rim = RIM, skin) => { const o = { x, y, z, s, ry: a, rx: tilt, rz: (rnd(i + 5) - .5) * .5, order: 'YXZ' }; k.add(new T.CylinderGeometry(.03, .03, .3, 5), '#93a58c', { ...o, x: x - Math.sin(a) * Math.sin(tilt) * s * .1, y: y - Math.cos(tilt) * s * .1, z: z - Math.cos(a) * Math.sin(tilt) * s * .1 }).add(L1, skin || SKIN[i % SKIN.length], o).add(L2, rim, o); };
const whorl = (k, x, y, z, s, n, i, rim, skin) => { for (let r = 0; r < n; r++) { const m = r === n - 1 ? 3 : 4; for (let j = 0; j < m; j++) { const q = i * 7 + r * 4 + j, a = j * PI * 2 / m + r * .8 + i + (rnd(q) - .5) * .5; leaf(k, x + Math.sin(a) * s * .2, y + r * s * .34 + rnd(q + 6) * s * .1, z + Math.cos(a) * s * .2, s * (.92 - r * .1) * (.85 + rnd(q + 2) * .3), a, 1.3 - r * .38 + (rnd(q + 4) - .5) * .7, q, rim, skin); } } }; // 一圈一圈對著長，外圈攤平、裡面立起來

let danceP = null;
export function dance() { // 長 1.2，正面朝 +Z
  if (!danceP) { const k = new Kit(), RU = '#6a4034', RU2 = '#7d4c39', PV = '#f3efe4', LN = '#cfc7b6', rod = (x1, y1, z1, x2, y2, z2, r, c = RU) => k.add(new T.CylinderGeometry(r, r, Math.hypot(x2 - x1, y2 - y1, z2 - z1), 7), c, x1 !== x2 ? { x: (x1 + x2) / 2, y: y1, z: z1, rz: PI / 2 } : z1 !== z2 ? { x: x1, y: y1, z: (z1 + z2) / 2, rx: PI / 2 } : { x: x1, y: (y1 + y2) / 2, z: z1 });
    // 鐵架：四支腳、上下兩層、一根一根的細鐵條
    for (const x of [-.52, .52]) for (const z of [-.18, .18]) { rod(x, 0, z, x, .5, z, .024); k.sph(.027, RU2, { x, y: .5, z, sy: .5 }); }
    for (const y of [.14, .37]) { for (const z of [-.18, .18]) rod(-.52, y, z, .52, y, z, .02, RU2); for (const x of [-.52, .52]) rod(x, y, -.18, x, y, .18, .02, RU2); for (const z of [-.11, -.037, .037, .11]) rod(-.52, y, z, .52, y, z, .008); }
    // 花盆：上寬下窄，側面有磚一樣的線
    const H = .27, y0 = .41, wide = v => .84 + .16 * v, pot = new T.RoundedBoxGeometry(1.16, H, .36, 3, .035), p = pot.attributes.position; for (let i = 0; i < p.count; i++) { const f = wide(p.getY(i) / H + .5); p.setX(i, p.getX(i) * (.5 + f * .5)); p.setZ(i, p.getZ(i) * f); } pot.computeVertexNormals(); k.add(pot, PV, { y: y0 + H / 2 });
    for (const x of [-.36, .36]) k.box(.13, .06, .2, PV, { x, y: y0 - .01, r: .02 });
    for (let r = 1; r < 4; r++) { const v = r / 4, f = wide(v), w = 1.16 * (.5 + f * .5), d = .36 * f, y = y0 + H * v; k.box(w * .985, .009, d + .006, LN, { y, r: .003 }); for (let i = 0; i < 5; i++) k.box(.007, H / 4, .006, LN, { x: (i - 2 + (r % 2 ? .25 : -.25)) * w * .2, y: y - H / 8, z: d / 2 - .004, r: .002 }); }
    const yr = y0 + H + .012; for (const s of [-1, 1]) k.box(1.24, .045, .045, PV, { y: yr, z: s * .19, r: .02 }).box(.045, .045, .42, PV, { x: s * .6, y: yr, r: .02 }); k.box(1.16, .02, .36, '#4a382d', { y: yr - .002, r: .005 });
    const S = yr + .01, bark = '#5f463b', tube = (P, r, c = bark, seg = 10) => k.add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(q => new T.Vector3(...q))), seg, r, 6), c);
    k.lathe([[0, .01], [.12, .01], [.135, .1], [.118, .1], [.11, .075], [0, .075]], PV, { x: -.4, y: S - .015 }).cyl(.108, .108, .01, '#4a382d', { x: -.4, y: S + .06, n: 18 }); // 盆裡還有一個小白盆
    // 左邊兩叢，老莖從小盆爬出來，一路彎到中間
    tube([[-.42, S + .05, 0], [-.5, S + .13, .02], [-.52, S + .26, 0]], .014); whorl(k, -.52, S + .25, 0, .19, 2, 1, '#e7a3a8', '#959cae'); leaf(k, -.55, S + .33, 0, .2, -1.3, .9, 3, '#e8d58a');
    tube([[-.38, S + .05, .02], [-.35, S + .12, .06], [-.33, S + .2, .07]], .014); whorl(k, -.33, S + .19, .07, .22, 2, 2);
    tube([[-.4, S + .06, .03], [-.26, S + .1, .1], [-.12, S + .15, .06], [0, S + .13, .02], [.04, S, 0]], .019, bark, 16);
    // 中間最粉的一叢，和特別高的那一枝
    tube([[-.05, S, 0], [-.07, S + .12, .02], [-.06, S + .2, .02]], .015); whorl(k, -.06, S + .2, .02, .25, 3, 3, '#f27f9f', '#9a8fae');
    tube([[.06, S, -.02], [.1, S + .13, -.02], [.08, S + .27, -.03]], .018); k.sph(.027, '#b5434a', { x: .082, y: S + .28, z: -.03, sy: 1.5 }); tube([[.08, S + .28, -.03], [.11, S + .5, -.03], [.14, S + .75, -.03]], .017, '#a9c79a'); for (const y of [.4, .53, .64]) k.tor(.017, .006, '#d9a9a0', { x: .094 + (y - .4) * .13, y: S + y, z: -.03, rx: PI / 2 });
    const G = '#8fb3a4', curl = (a, t, s, e) => { const f = (x, y) => -(x * x * 1.6) - Math.max(0, y - .35) ** 2 * e, nar = q => { const [x, y] = scal(q); return [x * .74, y]; }, o = { x: .14, y: S + .73, z: -.03, s, ry: a, rx: t, order: 'YXZ' }; k.add(blade(nar, f, 0, .88, .05, .5), G, o).add(blade(nar, f, .88, 1.02, .05, .5), '#f0a3b4', o); }; curl(-1.5, .75, .27, -1.1); curl(1.35, .42, .29, .5); curl(.1, .75, .12, .2);
    // 旁邊一朵快要褪白的，右邊兩叢，最右邊細細一枝帶一點粉
    leaf(k, .2, S + .2, .05, .13, .4, 2.4, 1, '#f3b9c4', '#f1e6cf'); leaf(k, .2, S + .2, .05, .12, 2, 2.2, 2, '#e9dc9c', '#f1e6cf'); tube([[.18, S, .03], [.19, S + .12, .04], [.2, S + .21, .05]], .01);
    tube([[.31, S, 0], [.32, S + .14, .01], [.3, S + .27, .01]], .015); whorl(k, .32, S + .11, .01, .19, 2, 5, '#d9a08f', '#8b9890'); whorl(k, .3, S + .26, .01, .18, 2, 6, '#e18f9b', '#83948f');
    tube([[.46, S, 0], [.48, S + .1, .02], [.5, S + .17, .02]], .012); whorl(k, .5, S + .16, .02, .15, 2, 8, '#e3a6a0', '#8fa69b');
    tube([[.5, S + .02, .05], [.6, S + .1, .07], [.66, S + .24, .06]], .009, '#a08a6c'); leaf(k, .66, S + .23, .06, .1, 1.2, .6, 4, '#f3b0bd', '#f3ded2'); leaf(k, .63, S + .14, .07, .08, 1.7, 1.5, 6, '#dd9a86', '#efe0c8');
    danceP = k.build(); }
  return meshOf(danceP);
}

// ── Midori ──
const heart = t => { const c = Math.cos(t), s = Math.sin(t), e = Math.max(0, -s), notch = .13 * Math.exp(-((t - PI / 2) ** 2) * 14); return [c * .37 * (1 - .38 * e * e), s > 0 ? .3 * s - notch * 1.4 : s * .74]; }; // 盾形：柄接在上面凹進去的地方，尖端朝下
const vein = (x, y) => -x * x * .55 - (y - .1) ** 2 * .12 , M1 = blade(heart, vein, 0, 1, .02, 0, 36), VN = (() => { const at = (x, y) => new T.Vector3(x, y, vein(x, y) + .02), t = (P, r) => new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => at(...p))), 6, r, 4), L = [t([[0, .16], [0, -.2], [0, -.66]], .013)]; for (const s of [-1, 1]) for (const [a, x, y] of [[.13, .2, .24], [.08, .3, .08], [-.06, .29, -.1], [-.2, .22, -.28], [-.34, .13, -.44]]) L.push(t([[0, a], [s * x * .55, (a + y) / 2 + .03], [s * x, y]], .0075)); return L; })();
let KEY = 'baiqian-midori'; const last = () => { try { return +localStorage.getItem(KEY) || 0; } catch { return 0; } };
export function midori() { // 窗、窗台、高腳杯。原點在窗台下緣、貼牆，正面朝 +Z；Midori 在窗的左半邊
  const g = new T.Group(), k = new Kit(), AL = '#7d8886', X = -.17, Y = .025, Z = .075, W = .74, H = .3; // 窗外不畫東西
  k.box(W + .06, .025, .15, '#e9e4d8', { x: 0, y: .0125, z: .06, r: .006 }).box(W, H, .02, AL, { y: .03 + H / 2, z: .002, r: .006 });
  for (const s of [-1, 1]) k.box(W / 2 - .06, H - .06, .012, s < 0 ? '#d3e6e6' : '#dfeceb', { x: s * W / 4, y: .03 + H / 2, z: .012, r: .003 }); k.box(.03, H, .012, '#6c7675', { y: .03 + H / 2, z: .016, r: .004 });
  // 三枝長柄、三片葉子，不多不少
  const N = [X - .012, Y + .235, Z], stem = '#b9cf9f', bez = (P, r, c, n = 14) => k.add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(q => new T.Vector3(...q))), n, r, 6), c); bez([[X + .012, Y + .16, Z], [X, Y + .205, Z], N], .013, '#6a4a3a', 6);
  for (const [P, s, o] of [[[N, [X - .07, Y + .34, Z + .01], [X - .16, Y + .4, Z + .03]], .22, { ry: -.5, rx: -.85, rz: -.75 }], [[N, [X + .05, Y + .36, Z + .01], [X + .14, Y + .47, Z + .02]], .235, { ry: .5, rx: -.95, rz: .8 }], [[N, [X - .06, Y + .27, Z + .06], [X - .15, Y + .24, Z + .11], [X - .2, Y + .17, Z + .14]], .215, { ry: -.3, rx: -.75, rz: -.25 }]]) { bez(P, .0075, stem); const e = P[P.length - 1], q = { x: e[0], y: e[1], z: e[2], s, order: 'YXZ', ...o }; k.add(M1, '#7fa58c', q); VN.forEach(v => k.add(v, '#cfe0bd', q)); }
  for (let i = 0; i < 9; i++) { const a = i * 2.4, r = .014 + rnd(i) * .032; bez([[X + .01, Y + .165, Z], [X + Math.sin(a) * r, Y + .13, Z + Math.cos(a) * r], [X + Math.sin(a + .7) * r * 1.2, Y + .085, Z + Math.cos(a + .7) * r * 1.2]], .003, i % 3 ? '#6f8f45' : '#8fae5a', 6); } // 水裡的根
  k.lathe([[0, 0], [.052, 0], [.052, .004], [.008, .012], [.006, .055], [.02, .066], [.05, .1], [.054, .13], [.044, .185], [.041, .185], [.05, .13], [.046, .102], [.016, .07], [0, .068]], '#eaf6f6', { x: X, y: Y, z: Z, sx: 1.22, sz: 1.22, layer: 'glass' }); g.add(meshOf(k.build()));
  // 水：放著會帶一點點綠，點一下就換成清的。不計數、不提醒，不換也沒關係
  const wm = new T.MeshStandardMaterial({ transparent: true, opacity: .5, roughness: .1, depthWrite: false }), w = new T.Mesh(new T.LatheGeometry([[0, 0], [.014, .002], [.044, .034], [.0485, .062], [.0455, .09], [0, .09]].map(p => new T.Vector2(...p)), 28), wm); w.position.set(X, Y + .07, Z); w.scale.set(1.22, 1, 1.22); w.renderOrder = 1; g.add(w);
  const A = new T.Color('#86ab45'), B = new T.Color('#b9e6f5'), set = v => { wm.color.copy(B).lerp(A, v); wm.opacity = .4 + .22 * v; }, now = () => { const t = last(); return t ? Math.min(1, Math.max(0, (Date.now() - t) / 2592e5)) : 1; }; let c = now(), t = null; set(c); // 三天慢慢回到那一點點綠
  const hit = new T.Mesh(new T.BoxGeometry(.5, .62, .3), mats.glow); hit.material = new T.MeshBasicMaterial({ visible: false }); hit.position.set(X, .3, .12); g.add(hit);
  return { g, hit, x: X, busy: () => t != null, change() { if (t != null) return; t = 0; c = now(); try { localStorage.setItem(KEY, Date.now()); } catch { } }, tick(dt) { if (t == null) return false; t += dt / 1.9; const u = Math.min(1, t), y = u < .42 ? 1 - (u / .42) ** 2 * .96 : .04 + .96 * (1 - (1 - (u - .42) / .58) ** 2.4); w.scale.y = y; w.visible = y > .05; if (u >= .42) set(0); if (u >= 1) { t = null; c = 0; } return true; } };
}
