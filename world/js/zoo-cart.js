// 動物世界：丸丸的寵物推車。照他真的那一台捏的（灰色麻布、黑網、皮把手），沒有人推，自己會走（主編 2026-12-26「丸丸和小丸丸一起坐一個寵物推車」）。
// 三樣東西：cart() 推車、riders() 坐在裡面的兩隻、CartMode 什麼時候坐什麼時候走。
// 推車裡面的尺寸用公尺畫，外面乘 U 變成動物園的大小（大丸丸肩高 .73 ≈ 真的 51 公分）。往前是 +z，輪子踩在 y=0。
import * as T from '../vendor/three.js';
import { Kit, M, joint, make, tinted, clamp, lerp, damp, smooth, TAU, rnd } from './land-kit.js';
import { Kit as Kit0 } from './kit.js';
import { POSE, marumaru, DITHER } from './marumaru.js';

export const U = 1.42; // 一公尺是動物園的 1.42
const PI = Math.PI, V = (...a) => new T.Vector3(...a), wrap = a => a - TAU * Math.round(a / TAU), hyp = Math.hypot;
const FLOOR = .252, EDGE = .437, HINGE = [.216, .438], RAMP = .6, FALL = Math.asin(HINGE[0] / RAMP), RW = .37; // 地板多高、前緣在哪、斜板
const GREY = '#d0d2d4', DARK = '#9a9da2', LITE = '#dcdedf', BLK = 'k:#1b1c1e', BLK2 = 'k:#25272a', PIPE = '#131416', TYRE = 'k:#212224', SIL = 'c:#b9bdc0', SKINBROWN = 'r:#7a3b27';

// ── 布：麻布和黑網各一張小圖，只畫一次 ──
const pic = {}; const cv = (n, w, f) => pic[n] ||= (() => { const c = document.createElement('canvas'); c.width = c.height = w; f(c.getContext('2d'), w); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.wrapS = t.wrapT = T.RepeatWrapping; t.anisotropy = 8; return t; })();
const linenPic = () => cv('linen', 256, (x, w) => { // 混色的線，橫的直的都有粗有細
  x.fillStyle = '#d6d6d6'; x.fillRect(0, 0, w, w); for (let i = 0; i < 2600; i++) { const h = rnd(i) < .62, a = rnd(i * 1.7) * w, b = Math.floor(rnd(i * 2.3) * 128) * 2, l = 10 + rnd(i * 3.1) * 60, v = rnd(i * 4.7), c = v < .5 ? `rgba(130,132,138,${.12 + v * .46})` : `rgba(255,255,255,${.1 + (v - .5) * .6})`; x.fillStyle = c; for (const o of [0, -w]) h ? x.fillRect(a + o, b, l, 2) : x.fillRect(b, a + o, 2, l); } });
const meshPic = () => cv('mesh', 256, (x, w) => { x.fillStyle = '#17181a'; x.fillRect(0, 0, w, w); const n = 8, s = w / n; x.globalCompositeOperation = 'destination-out'; for (let j = 0; j <= n; j++) for (let i = -1; i <= n; i++) { x.beginPath(); x.arc((i + (j % 2) / 2 + .5) * s, j * s, s * .37, 0, 7); x.fill(); } });
const skins = () => ({ // 每一塊地的光不一樣，所以材質每台做一份
  linen: tinted(new T.MeshLambertMaterial({ vertexColors: true, map: linenPic(), side: T.DoubleSide }), null, 'linen', 'dt'),
  mesh: tinted(new T.MeshLambertMaterial({ map: meshPic(), transparent: true, depthWrite: false, side: T.DoubleSide }), null, 'net', 'dt') });
const RT = .085, NT = .052, tc = new T.Color(); // 圖一格多大（公尺）

// 一張布：rows[i][j] 是點，col(i,j,p) 是顏色
class Cloth {
  constructor() { this.a = []; }
  sheet(rows, col = GREY, tile = RT) {
    const n = rows.length, m = rows[0].length, P = [], C = [], W = [], D = [], I = []; for (let i = 0; i < n; i++) { let u = 0; for (let j = 0; j < m; j++) { const p = rows[i][j]; if (j) u += hyp(p[0] - rows[i][j - 1][0], p[1] - rows[i][j - 1][1], p[2] - rows[i][j - 1][2]); P.push(...p); tc.set(typeof col === 'function' ? col(i, j, p) : col); C.push(tc.r, tc.g, tc.b); W.push(u, 0); D.push(p[0], p[1], p[2], 0); } }
    for (let j = 0; j < m; j++) { let v = 0; for (let i = 0; i < n; i++) { if (i) { const p = rows[i][j], q = rows[i - 1][j]; v += hyp(p[0] - q[0], p[1] - q[1], p[2] - q[2]); } const k = (i * m + j) * 2; W[k + 1] = v / tile; } } for (let k = 0; k < W.length; k += 2) W[k] /= tile;
    for (let i = 0; i < n - 1; i++) for (let j = 0; j < m - 1; j++) { const a = i * m + j, b = a + m; I.push(a, a + 1, b, a + 1, b + 1, b); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(W, 2)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setAttribute('dt', new T.Float32BufferAttribute(D, 4)); g.setIndex(I); g.computeVertexNormals(); this.a.push(g); return this;
  }
  mesh(mat, shadow = true) { const m = new T.Mesh(T.mergeGeometries(this.a), mat); m.castShadow = shadow; m.receiveShadow = true; return m; }
}
const curve = P => new T.CatmullRomCurve3(P.map(p => V(...p)), false, 'centripetal'), both = P => [...P, ...P.slice(0, -1).reverse().map(([x, y, z]) => [-x, y, z])]; // 左邊畫好，右邊對稱
const line = (P, n) => { const c = curve(P); c.arcLengthDivisions = 400; return Array.from({ length: n + 1 }, (_, i) => c.getPointAt(i / n).toArray()); };
const mid = (a, b, t) => [lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)];
const loft = (A, B, n, f) => Array.from({ length: n + 1 }, (_, i) => A.map((a, j) => { const p = mid(a, B[j], i / n); return f ? f(p, i / n, j / (A.length - 1)) : p; }));

// 骨架的線（左半邊，公尺）
const POLE = [[-.274, .935, -.402], [-.266, .205, .108]], pole = y => { const t = (POLE[0][1] - y) / (POLE[0][1] - POLE[1][1]); return mid(POLE[0], POLE[1], t); };
const N = 44, // 一圈切幾段
  BOW = line(both([[-.25, .655, -.196], [-.256, .80, .02], [-.249, .935, .225], [-.21, 1.008, .325], [-.115, 1.044, .366], [0, 1.053, .375]]), N),
  BACK = line(both([[-.25, .655, -.206], [-.257, .80, -.303], [-.256, .905, -.382], [-.2, .938, -.402], [-.1, .948, -.406], [0, .95, -.407]]), N),
  BAND = line(both([[-.25, .650, -.19], [-.262, .648, 0], [-.264, .648, .2], [-.236, .654, .365], [-.135, .664, .452], [0, .669, .474]]), N),
  RIM = line(both([[-.25, .625, -.172], [-.25, .53, -.03], [-.247, .405, .13], [-.243, .30, .29], [-.222, .266, .385], [-.12, .258, .428], [0, .256, EDGE]]), N),
  BASE = line(both([[-.234, .236, -.125], [-.234, .236, .02], [-.234, .236, .15], [-.234, .236, .3], [-.214, .236, .39], [-.12, .236, .425], [0, .236, .433]]), N),
  HANG = line(both([[-.25, .62, -.165], [-.262, .52, -.01], [-.27, .432, .16], [-.262, .372, .315], [-.21, .37, .415], [-.14, .455, .372], [-.06, .505, .335], [0, .51, .335]]), N); // 拉鍊打開以後，前面那片搭在兩顆頭上

function wheel(k, r, w, n) { // 輪子：黑胎、細細一圈白、黑色薄片輻條。軸在 x
  const t = r * .17, P = [[r - t, -w * .42], [r - t * .35, -w * .5], [r - t * .06, -w * .3], [r, 0], [r - t * .06, w * .3], [r - t * .35, w * .5], [r - t, w * .42]], g = new T.LatheGeometry(P.map(p => new T.Vector2(...p)), r > .1 ? 30 : 26); k.add(g, TYRE, { rz: PI / 2 });
  for (const s of [-1, 1]) k.add(new T.RingGeometry(r - t * 1.5, r - t * .98, 30, 1), 'k:#d9dcdc', { x: s * w * .43, ry: s * PI / 2 }).cyl(r * .2, r * .24, w * .3, BLK2, { x: s * w * .42, rz: -s * PI / 2, n: 12 }).cyl(r * .1, r * .1, .003, SIL, { x: s * w * .575, rz: PI / 2, n: 8 });
  k.add(new T.CylinderGeometry(r - t * .9, r - t * .9, w * .84, 26, 1, true), BLK, { rz: PI / 2 }); k.add(new T.CylinderGeometry(r - t * 1.5, r - t * 1.5, w * .8, 26, 1, true).scale(-1, 1, 1), 'k:#0e0f10', { rz: PI / 2 });
  for (let i = 0; i < n; i++) { const a = i / n * TAU; k.box(w * .62, r * .72, r * .045, BLK2, { y: Math.cos(a) * r * .46, z: Math.sin(a) * r * .46, rx: a, r: 0 }); k.box(w * .16, r * .5, r * .035, BLK, { y: Math.cos(a + .13) * r * .56, z: Math.sin(a + .13) * r * .56, rx: a + .2, r: 0 }); }
}
const rivet = (k, x, y, z, s, r = .0062) => k.sph(r, SIL, { x, y, z, sx: .5 }); // 鉚釘，朝外
const coil = (k, a, b, r, w) => { const n = 7, P = []; for (let i = 0; i <= n * 7; i++) { const t = i / (n * 7), q = t * n * TAU; P.push([a[0] + Math.cos(q) * r, lerp(a[1], b[1], t), lerp(a[2], b[2], t) + Math.sin(q) * r]); } k.add(new T.TubeGeometry(new T.CatmullRomCurve3(P.map(p => V(...p))), n * 8, w, 4), 'c:#9da2a5'); k.tube([a, b], r * .5, BLK, { seg: 1 }); };

export function cart({ blanket = ['#e6dfd0', '#c98f4e'] } = {}) {
  const S = skins(), g = new T.Group(), sus = new T.Group(), body = new T.Group(); g.add(sus); sus.add(body); body.scale.setScalar(U); const low = new T.Group(); low.scale.setScalar(U); g.add(low);
  // ── 管子、皮把手、鉸鍊 ──
  joint(body, k => {
    for (const s of [-1, 1]) {
      const X = p => [p[0] * -s, p[1], p[2]], P = y => X(pole(y)), H = P(.548), o = s * .012; // s=1 是牠的左邊
      k.tube([P(.935), P(.75), P(.545)], .0135, BLK, { seg: 3 }); { const d = [0, -.006, -.018]; k.tube([.60, .42, .205].map(y => P(y).map((v, i) => v + d[i] * 0 + (i ? 0 : -s * .004))), .0165, BLK, { seg: 3 }); } k.box(.03, .16, .044, BLK, { x: H[0] - s * .002, y: H[1] - .045, z: H[2] + .03, rx: -.605, r: .008 }).box(.03, .12, .04, BLK, { x: H[0], y: H[1] + .055, z: H[2] - .038, rx: -.605, r: .008 });
      k.cyl(.048, .050, .032, BLK2, { x: H[0] + s * .024, y: H[1], z: H[2], rz: -s * PI / 2, n: 24 }).cyl(.0445, .0445, .004, 'k:#2e3033', { x: H[0] + s * .0395, y: H[1], z: H[2], rz: -s * PI / 2, n: 24 }); for (let i = 0; i < 14; i++) { const a = i / 14 * TAU; k.cyl(.0042, .0042, .0016, 'k:#060607', { x: H[0] + s * .042, y: H[1] + Math.cos(a) * .034, z: H[2] + Math.sin(a) * .034, rz: PI / 2, n: 6 }); } k.sph(.009, SIL, { x: H[0] + s * .0415, y: H[1], z: H[2], sx: .5 });
      for (const y of [.885, .80, .70, .635, .465, .36, .235]) { const p = P(y); rivet(k, p[0] + s * (y < .5 ? .0175 : .0135), p[1], p[2], s); }
      const C = P(.655); k.tube([C, X([-.262, .69, -.142]), X([-.256, .735, -.075])], .0062, BLK, { seg: 5 }).tube([[C[0], .648, C[2] + .004], X([-.268, .642, -.12]), X([-.263, .647, -.05])], .0062, BLK, { seg: 5 }).box(.012, .03, .03, BLK, { x: C[0] - s * .014, y: .652, z: C[2], r: .004 }); // 撐頂篷和前圈的兩根
      k.tube([X([-.262, .512, -.112]), X([-.258, .40, -.13]), X([-.250, .30, -.165]), X([-.246, .245, -.175])], .0085, BLK, { seg: 8 }); // 彎的那根
      // 底框、後腳
      k.tube([X([-.244, .24, -.37]), X([-.246, .228, -.15]), X([-.246, .224, .2]), X([-.24, .224, .37])], .0105, BLK, { seg: 6 }).tube([X([-.246, .226, -.16]), X([-.252, .19, -.27]), X([-.254, .125, -.368])], .0135, BLK, { seg: 5 }).cyl(.021, .021, .06, BLK2, { x: s * .252, y: .185, z: -.285, rx: .7, n: 10 }).cyl(.012, .012, .03, BLK, { x: s * .262, y: .112, z: -.372, rz: PI / 2 }); rivet(k, s * .259, .228, -.1, s); rivet(k, s * .259, .226, .05, s); rivet(k, s * .256, .226, .25, s);
      // 前面：管座、螺絲、圓筒
      k.cyl(.0235, .0225, .098, BLK, { x: s * .262, y: .272, z: .352, n: 14 }).cyl(.0175, .0175, .001, 'k:#070708', { x: s * .262, y: .3218, z: .352, n: 12 }).tor(.0195, .0035, BLK2, { x: s * .262, y: .321, z: .352, rx: PI / 2 }).box(.034, .05, .07, BLK, { x: s * .27, y: .234, z: .372, r: .012 }).sph(.0065, SIL, { x: s * .238, y: .232, z: .4085, sz: .5 });
      k.tube([X([-.272, .935, -.402]), X([-.2725, .955, -.4165])], .016, BLK2, { seg: 1 });
    }
    k.tube([[-.262, .228, .402], [0, .226, .412], [.262, .228, .402]], .0095, BLK, { seg: 6 }).tube([[-.24, .236, -.372], [.24, .236, -.372]], .0095, BLK, { seg: 1 }).tube([[-.24, .224, 0], [.24, .224, 0]], .008, BLK, { seg: 1 }).tube([[-.262, .118, -.372], [.262, .118, -.372]], .0085, BLK, { seg: 1 });
    // 倒 U 的皮把手，中間一顆黑色的收合鈕
    const L = both([[-.2725, .948, -.412], [-.272, .995, -.445], [-.262, 1.032, -.471], [-.225, 1.052, -.485], [-.14, 1.06, -.491], [0, 1.062, -.493]]), c = curve(L); k.add(new T.TubeGeometry(c, 40, .0188, 9), SKINBROWN); { const f = c.computeFrenetFrames(1), n = 74; for (let i = 1; i < n; i++) { const t = i / n; if (Math.abs(t - .5) < .06) continue; const p = c.getPointAt(t), q = c.getTangentAt(t), in_ = V(0, .87, -.44).cross(q).normalize().multiplyScalar(-.0186); p.add(in_); const o = new T.Euler().setFromQuaternion(new T.Quaternion().setFromUnitVectors(V(1, 0, 0), q)); k.box(.0075, .002, .002, 'f:#e2b58e', { x: p.x, y: p.y, z: p.z, rx: o.x, ry: o.y, rz: o.z, r: 0 }); } }
    k.box(.082, .044, .05, BLK2, { y: 1.062, z: -.493, rx: -.45, r: .017 }).cyl(.0235, .026, .014, BLK, { y: 1.085, z: -.482, rx: .45, n: 20 }).cyl(.017, .017, .003, 'k:#34373b', { y: 1.092, z: -.4785, rx: .45, n: 18 }); for (const s of [-1, 1]) k.tor(.0205, .0035, BLK, { x: s * .043, y: 1.0615, z: -.4925, ry: PI / 2 });
    // 拉鍊和滾邊
    k.tube(BASE, .0052, PIPE.replace('#', 'k:#'), { seg: 44 }).tube(RIM.map(([x, y, z]) => [x * 1.004, y, z]), .0056, 'k:#101112', { seg: 60 }); for (const s of [-1, 1]) k.box(.004, .024, .008, SIL, { x: s * .2535, y: .60, z: -.148, rx: -.6, r: 0 });
    // 後面的黑帶子框
    k.tube([[-.13, .935, -.408], [-.125, .60, -.424], [-.09, .56, -.424], [.09, .56, -.424], [.125, .60, -.424], [.13, .935, -.408]], .006, 'k:#0f1011', { seg: 20 });
  });
  // ── 布和網 ──
  const L = new Cloth(), W = new Cloth(), top = u => smooth(.3, .42, u) * smooth(.7, .58, u);
  L.sheet(loft(BACK, BOW, 7, (p, v, u) => [p[0], p[1] - Math.sin(PI * v) * .002 * top(u), p[2]]), (i, j, p) => i === 0 || i === 7 ? LITE : GREY);
  const sleeve = (A, a, b, w, h, up) => { const R = []; for (let j = a; j <= b; j++) { const p = A[j], q = A[Math.min(N, j + 1)], r = A[Math.max(0, j - 1)], t = V(q[0] - r[0], q[1] - r[1], q[2] - r[2]).normalize(), n = V(...up).cross(t).normalize(), m = t.clone().cross(n); R.push([0, 1, 2, 3, 4, 5, 6, 7, 8].map(i => { const e = i / 8 * TAU, x = Math.cos(e) * h, y = Math.sin(e) * w; return [p[0] + n.x * x + m.x * y, p[1] + n.y * x + m.y * y, p[2] + n.z * x + m.z * y]; })); } return R[0].map((_, i) => R.map(r => r[i])); };
  L.sheet(sleeve(BOW, 5, N - 5, .013, .0065, [0, .5, .86]), LITE);
  // 頂上翻起來的那片：後面連著，前面圓角，邊上黑滾邊
  { const n = 10, m = 9, F = (i, j, h = 0) => { const v = i / n, u = j / m, w = .155 * Math.sqrt(1 - Math.pow(Math.max(0, v - .62) / .38, 2.4) * .72), x = lerp(-w, w, u), z = lerp(-.392, .07, v), f = (z + .407) / .782; return [x, lerp(.95, 1.053, f) - Math.sin(PI * clamp(f, 0, 1)) * .002 - (x * x) * .45 + .013 + .016 * smooth(.55, 1, v) + h, z]; }; const R = Array.from({ length: n + 1 }, (_, i) => Array.from({ length: m + 1 }, (_, j) => F(i, j))); L.sheet(R, DARK); joint(body, k => k.tube([...R.map(r => r[0]), ...R[n].slice(1, -1), ...R.map(r => r[m]).reverse()], .0042, 'k:#141517', { seg: 40 })); }
  const flank = (s) => { const A = line([[-.255, .918, -.392], [-.246, .56, -.425], [-.238, .36, -.432], [-.236, .245, -.388]], 8), B = line([[-.255, .912, -.384], [-.252, .655, -.205], [-.251, .56, -.135], [-.236, .238, -.126]], 8), X = a => a.map(([x, y, z]) => [x * -s, y, z]); return [X(A), X(B)]; };
  for (const s of [-1, 1]) { const [A, B] = flank(s), R = loft(A, B, 5); W.sheet(R.map(r => r.slice(0, 8)), '#fff', NT); L.sheet(R.map(r => r.slice(7)), GREY); }
  { const A = line([[-.255, .918, -.392], [0, .948, -.406], [.255, .918, -.392]], 8), Bm = line([[-.244, .50, -.428], [0, .52, -.438], [.244, .50, -.428]], 8), C = line([[-.236, .245, -.388], [0, .245, -.39], [.236, .245, -.388]], 8); W.sheet(loft(A, Bm, 4), '#fff', NT); L.sheet(loft(Bm, C, 4, (p, v) => [p[0], p[1], p[2] - .014 * Math.sin(PI * v)])); }
  L.sheet(loft(RIM, BASE, 5, (p, v, u) => { const c = Math.sin(PI * v) * .006 * Math.sin(u * 40 + v * 3); return [p[0] * (1 + c * .8), p[1], p[2] + c * smooth(.3, .5, u) * smooth(.7, .5, u)]; }), (i, j) => i === 5 ? DARK : GREY);
  { const R = []; for (const [z, w] of [[-.386, .232], [-.2, .235], [.1, .234], [.3, .231], [.385, .212], [.428, .12]]) R.push([-w, -w / 2, 0, w / 2, w].map(x => [x, .2385, z + (z > .4 ? .006 * (1 - Math.abs(x) * 8) : 0)])); L.sheet(R, '#56585c'); }
  const AP = [FLOOR - .012, EDGE + .016]; let apron;
  // 毯子：鋪在裡面，前面垂下來一點
  { const nx = 20, R = [], K = [], c0 = blanket[0], c1 = blanket[1], ss = [...Array.from({ length: 13 }, (_, i) => lerp(-.79, -.05, i / 12)), -.03, -.018, -.006, .004, .014]; const row = (s, h, c) => { const r = []; for (let j = 0; j <= nx; j++) { const u = j / nx * 2 - 1, hang = .088 + .03 * u + .016 * Math.sin(u * 5.2 + .6) + .008 * Math.sin(u * 11), d = h == null ? s : .014 + h * hang, x = u * lerp(.215, .2, smooth(-.12, 0, d)) + .03 * Math.max(0, d) * u, w = .0035 * Math.sin(x * 38 + d * 21) + .003 * Math.sin(x * 17 - d * 33 + 2), a = clamp((d + .018) / .032, 0, 1), e = a * PI / 2; r.push([x, FLOOR + .0185 * smooth(-.10, -.02, d) + w * (1 - a) * smooth(-.02, -.14, d) - .020 * (1 - Math.cos(e)) - Math.max(0, d - .014), EDGE - .012 + (d < -.018 ? d + .018 : .030 * Math.sin(e)) + Math.sin(x * 34 + 1) * .008 * smooth(.015, .09, d)]); } R.push(r); K.push(c); };
    for (const s of ss) row(s, null, c0); L.sheet(R.slice(), c0, .09); R.splice(0, R.length - 1); K.splice(0, K.length - 1); for (const [h, c] of [[.35, c0], [.66, c0], [.66, c1], [.76, c1], [.76, c0], [.84, c0], [.84, c1], [.88, c1], [.88, c0], [1, c0]]) row(0, h, c); apron = new Cloth().sheet(R.map(r => r.map(([x, y, z]) => [x, y - AP[0], z - AP[1]])), i => K[i], .09).mesh(S.linen); apron.position.set(0, ...AP); body.add(apron); } // 垂下來的那一截自己一片，斜板出來的時候被推起來、鋪在斜板上
  const linen = L.mesh(S.linen), net = W.mesh(S.mesh, false); net.renderOrder = 1; body.add(linen, net);
  // ── 前面：前圈、上面那塊網、掛著的那片。平常拉鍊打開、布搭在兩顆頭上；要上下車的時候，布捲到圈上，整個圈往上掀 ──
  const cur = new T.Group(); body.add(cur); const cut = u => { const e = Math.min(u, 1 - u); return lerp(.985, .34, smooth(.12, .40, e)) + .1 * smooth(.62, .8, u) * smooth(.95, .8, u); }, curtain = { g: cur, k: -1, set(k) { // 0 垂著、1 掀開
    k = clamp(k, 0, 1); if (Math.abs(k - this.k) < 1e-4) return; this.k = k; const a0 = -.50 * smooth(.3, 1, k), ca = Math.cos(a0), sa = Math.sin(a0), hoop = ([x, y, z]) => { y -= .652; z += .198; return [x, .652 + y * ca - z * sa, -.198 + y * sa + z * ca]; }, roll = smooth(0, .62, k), band = BAND.map(hoop), R = [[], [], []], e = V(), h = V(), f = V();
    for (let j = 0; j <= N; j++) { const u = j / N, a = band[j], b = hoop(HANG[j]), c = cut(u); h.set(b[0] - a[0], b[1] - a[1], b[2] - a[2]); const len = h.length(), r = .017 + .02 * Math.min(1, len * 3) * roll, left = len * (1 - roll * .9); h.divideScalar(len); e.set(a[0], 0, a[2] + .12).normalize(); f.copy(h).multiplyScalar(-e.dot(h)).add(e).normalize(); const col = v => { // v：0 在前圈，1 在下緣
        const s = v * len; let x = Math.min(s, left), o = Math.sin(PI * v) * lerp(.02 + .012 * Math.sin(u * 21), -.048, smooth(.33, .45, Math.min(u, 1 - u))) * (1 - roll); if (s > left) { const g = (s - left) / r; x += Math.sin(g) * r; o += r - Math.cos(g) * r; } return [a[0] + h.x * x + f.x * o, a[1] + h.y * x + f.y * o, a[2] + h.z * x + f.z * o]; };
      for (let i = 0; i <= 5; i++) (R[0][i] ||= []).push(col(c * i / 5)); for (let i = 0; i <= 5; i++) (R[1][i] ||= []).push(col(lerp(c, .97, i / 5))); for (let i = 0; i <= 1; i++) (R[2][i] ||= []).push(col(.965 + i * .035)); }
    const up = loft(band, BOW, 6, (p, v, u) => bulge(p, v, u, k)), A = new Cloth().sheet(R[0], '#fff', NT).sheet(up, '#fff', NT), B = new Cloth().sheet(R[1], i => i ? GREY : LITE).sheet(R[2], PIPE).sheet(sleeve(band, 4, N - 4, .021, .0065, [0, 1, 0]), LITE), at = (u, v) => { const i = u * N, a = Math.floor(i), f = i - a, q = Q => mid(Q[a], Q[Math.min(N, a + 1)], f), p = bulge(mid(q(band), q(BOW), v), v, u, k); return [p[0], p[1] + .002, p[2] + .004]; }, zip = new Kit().tube([[.365, .97], [.362, .75], [.372, .5], [.41, .36], [.5, .325], [.59, .36], [.628, .5], [.638, .75], [.635, .97]].map(q => at(...q)), .0056, 'k:#0f1011', { seg: 26 }).build().solid; // 上面那扇捲得起來的小窗
    const G = [T.mergeGeometries(A.a), T.mergeGeometries(B.a), zip]; if (!this.m) { this.m = G.map((q, i) => { const m = new T.Mesh(q, [S.mesh, S.linen, M.solid][i]); m.castShadow = i > 0; m.receiveShadow = true; m.frustumCulled = false; if (!i) m.renderOrder = 1; cur.add(m); return m; }); } else this.m.forEach((m, i) => { for (const n of ['position', 'normal']) { m.geometry.attributes[n].array.set(G[i].attributes[n].array); m.geometry.attributes[n].needsUpdate = true; } G[i].dispose(); }); } }; curtain.set(0);
  // ── 輪子 ──
  const W4 = {}, RR = .11, RF = .087, TR = .042; for (const [n, s] of [['rl', 1], ['rr', -1]]) { const spin = joint(low, k => wheel(k, RR, .034, 12), s * .29, RR, -.372); W4[n] = { spin, r: RR * U, x: s * .29 * U, z: -.372 * U }; }
  for (const [n, s] of [['fl', 1], ['fr', -1]]) {
    const yaw = joint(low, k => { // 轉的那一支：圓筒、蓋子、叉子、兩根小彈簧
      k.cyl(.026, .026, .1, BLK, { y: .25, n: 14 }).cyl(.0295, .0295, .052, 'k:#2b2d30', { y: .286, n: 16 }).cyl(.026, .0295, .006, BLK2, { y: .315, n: 16 }).cyl(.027, .027, .008, BLK2, { y: .215, n: 14 });
      k.box(.074, .05, .066, BLK, { y: .186, z: -.006, r: .016 }); for (const q of [-1, 1]) { k.box(.011, .105, .036, BLK, { x: q * .0265, y: .135, z: -.03, rx: .3, r: .005 }).cyl(.016, .016, .012, BLK2, { x: q * .027, y: RF, z: -TR, rz: PI / 2, n: 12 }).sph(.0065, SIL, { x: q * .0335, y: RF, z: -TR, sx: .5 }).sph(.006, SIL, { x: q * .0375, y: .192, z: -.004, sx: .5 }); coil(k, [q * .031, .178, .021], [q * .031, .108, -.008], .0075, .0019); k.box(.012, .012, .03, BLK, { x: q * .031, y: .104, z: -.018, r: .003 }); }
    }, s * .275, 0, .404), spin = joint(yaw, k => wheel(k, RF, .029, 10), 0, RF, -TR); W4[n] = { spin, yaw, r: RF * U, x: s * .275 * U, z: .404 * U, a: 0 };
  }
  // ── 斜板：平常收在底下，要上下車才滑出來搭到地上 ──
  const ramp = new T.Group(), board = new T.Group(); body.add(ramp); ramp.position.set(0, HINGE[0], HINGE[1]); ramp.add(board); { const c = new Cloth(), R = []; for (let i = 0; i <= 12; i++) R.push([-1, -.5, 0, .5, 1].map(x => [x * RW / 2, .0075, i / 12 * RAMP])); c.sheet(R, i => i % 2 ? GREY : DARK); board.add(c.mesh(S.linen)); joint(board, k => { k.box(RW + .014, .012, RAMP, BLK, { z: RAMP / 2, r: .003 }); for (const s of [-1, 1]) k.box(.008, .02, RAMP, BLK2, { x: s * (RW / 2 + .004), y: .004, z: RAMP / 2, r: .003 }); for (let i = 1; i < 7; i++) k.box(RW - .03, .006, .008, 'k:#2c2e31', { y: .0085, z: i / 7 * RAMP, r: 0 }); k.box(RW, .012, .02, 'r:#2b2c2e', { y: .002, z: RAMP - .004, r: .004 }); }); }
  // ── 位置 ──
  const seat = new T.Group(); seat.position.y = FLOOR * U; sus.add(seat); const at = (x, y, z) => { const o = new T.Object3D(); o.position.set(x, y, z); seat.add(o); return o; };
  const C = {
    g, body, sus, seat, wheels: W4, ramp, curtain, materials: S, U, floor: FLOOR * U, edge: EDGE * U, anchor: { dog: at(-.1, 0, EDGE * U - .80 * .84 * .9), pup: at(.195, 0, EDGE * U - .155) }, foot: [0, (HINGE[1] + RAMP * Math.cos(FALL)) * U + .52], size: { w: .6 * U, l: .96 * U, h: 1.09 * U }, k: 0, y: 0, vy: 0, p: 0, v: 0, t: 0,
    setRamp(k) { this.k = k = clamp(k, 0, 1); ramp.visible = k > .002; board.position.z = -RAMP * (1 - smooth(0, .58, k)) * .985; ramp.rotation.x = FALL * smooth(.52, 1, k); apron.rotation.x = -smooth(0, .1, k) * (PI / 2 - FALL * smooth(.52, 1, k)); },
    setCurtain(k) { curtain.set(k); },
    // 這一點的地有多高（車子自己的座標：x 左右、z 前後）。狗踩著它上下車
    surface(x, z) { const e = EDGE * U, l = RAMP * Math.cos(FALL) * U, h = FLOOR * U; if (z <= e) return Math.abs(x) < .24 * U ? h : this.gnd?.(x, z) || 0; const t = (z - e) / l; if (t >= 1 || this.k < .9) return this.gnd?.(x, z) || 0; const a = HINGE[0] * U + .02; return lerp(a, .012, t) + (h - a) * smooth(.1, 0, t); },
    // 往前 d、轉了 turn（弧度），過了 dt 秒：輪子照距離轉，前輪拖在後面自己跟上，車身輕輕晃
    roll(d, turn = 0, dt = 1 / 60) {
      this.t += dt; for (const n in W4) { const w = W4[n], vx = (w.z + (this.pv ?? .528)) * turn, vz = d - w.x * turn; /* 繞著後輪那根軸轉，後輪不打滑 */ if (w.yaw) { const l = hyp(vx, vz); if (l > 1e-6) { w.a += wrap(Math.atan2(vx, vz) - w.a) * (1 - Math.exp(-l / .07)); w.yaw.rotation.y = w.a; } w.spin.rotation.x += (vx * Math.sin(w.a) + vz * Math.cos(w.a)) / w.r; } else w.spin.rotation.x += vz / w.r; w.spin.rotation.x %= TAU; }
      if (dt > 0) { const v = d / dt, acc = clamp((v - this.v) / dt, -8, 8); this.v = v; this.o = (this.o || 0) + Math.abs(d); const bump = Math.sin(this.o * 9.1) * Math.sin(this.o * 3.7 + 1) * Math.min(1, Math.abs(v) / 2), n = Math.max(1, Math.ceil(dt / .02)), h = dt / n; for (let i = 0; i < n; i++) { this.vy += (-190 * this.y - 9 * this.vy + bump * 1.5) * h; this.y += this.vy * h; this.vp = (this.vp || 0) + (-120 * this.p - 13 * (this.vp || 0) - acc * .22) * h; this.p += this.vp * h; } sus.position.y = clamp(this.y, -.014, .014); sus.rotation.x = clamp(this.p, -.03, .03); sus.rotation.z = clamp(turn / dt * v * -.006, -.02, .02); } },
    dispose() { g.traverse(o => { if (o.isMesh) o.geometry.dispose(); }); S.linen.dispose(); S.mesh.dispose(); },
  }; C.setRamp(0); return C;
}
const bulge = (p, v, u, k = 0) => { const f = Math.sin(PI * v), e = smooth(.12, .4, Math.min(u, 1 - u)); return [p[0] * (1 + .03 * f), p[1], p[2] + (.016 + .05 * k) * f * e]; };

// ── 趴在車上的大丸丸：頭伸出來，兩隻前腳掛在前緣外面（主編那張照片）。同一隻狗、同一個比例，另外捏一張皮，裝自己的骨頭 ──
const H0 = .25, E0 = .80, DS = .84 * .9; // 地板在多高（捏的時候往上抬，腳才能垂到地板下面）、前緣在哪、跟走路的牠一樣大
const y_ = P => P.map(s => { const q = [...s]; q[0] = [s[0][0], s[0][1] + H0, s[0][2]]; q[2] = [s[2][0], s[2][1] + H0, s[2][2]]; return q; });
const PAWS = [[[.87, .005, .245], [.905, -.10, .255]], [[.875, .005, -.03], [.91, -.10, -.045]]]; // 兩隻前腳：掌背、腳尖
POSE.cart = {
  seg: y_([
    [[.28, .225, 0], .208, [-.06, .205, 0], .198, 'body', 0, 0], [[-.06, .2, 0], .19, [-.42, .19, 0], .182, 'body', 0, 0], [[.42, .2, 0], .15, [.36, .15, 0], .14, 'chest', .8, .9],
    [[.34, .285, 0], .175, [.62, .385, 0], .128, 'neck', 0, 0],
    [[.34, .24, .11], .12, [.26, .09, .185], .075, 'leg', 0, .7], [[.26, .08, .19], .064, [.79, .062, .235], .046, 'leg', .8, 1], [[.79, .062, .235], .046, PAWS[0][0], .05, 'paw', 1, 1], [PAWS[0][0], .05, [.898, -.065, .252], .044, 'paw', 1, 1],
    [[.34, .24, -.11], .12, [.26, .09, -.18], .075, 'leg', 0, .7], [[.26, .08, -.18], .064, [.8, .062, -.045], .046, 'leg', .8, 1], [[.8, .062, -.045], .046, PAWS[1][0], .05, 'paw', 1, 1], [PAWS[1][0], .05, [.903, -.065, -.04], .044, 'paw', 1, 1],
    [[-.4, .2, .09], .16, [-.13, .18, .19], .088, 'thigh', 0, .8], [[-.13, .16, .2], .075, [-.42, .07, .215], .045, 'leg', .85, 1], [[-.42, .055, .215], .044, [-.22, .05, .24], .047, 'paw', 1, 1],
    [[-.4, .2, -.09], .16, [-.13, .18, -.17], .088, 'thigh', 0, .8], [[-.13, .16, -.18], .075, [-.42, .07, -.19], .045, 'leg', .85, 1], [[-.42, .055, -.19], .044, [-.24, .05, -.2], .047, 'paw', 1, 1],
    [[-.54, .16, 0], .05, [-.6, .07, .1], .044, 'tail', 0, .5], [[-.6, .06, .1], .042, [-.52, .05, .26], .038, 'tail', .7, 1], [[-.52, .05, .26], .038, [-.38, .045, .31], .024, 'tail', 1, 1]]),
  head: [.755, .425 + H0, 0, -.2, 0, 0], axis: [[-.5, .2 + H0, 0], [.4, .24 + H0, 0]], neck: [.49, .338 + H0, .160, -1.25], scale: DS, off: [0, 0], mouth: 0, grid: .02,
};
const LB = [['root', '', 0, 0, 0], ['chest', 'root', .1, .1, 0], ['neck', 'chest', .34, .27, 0], ['head', 'neck', .67, .395, 0], ['earR', 'head', 0, 0, 0], ['earL', 'head', 0, 0, 0], ['pawR', 'root', .79, .062, .235], ['pawL', 'root', .8, .062, -.045], ['t0', 'root', -.56, .13, .02]];
const LT = ([x, y, z]) => [-z * DS, y * DS, x * DS]; let lieG = null;
function lieSkin() {
  if (lieG) return lieG; const k = new Kit0(); k.tag = []; marumaru(k, 'cart'); const P = POSE.cart, out = new T.Matrix4().compose(V(), new T.Quaternion().setFromEuler(new T.Euler(0, PI, 0)), V(DS, DS, DS)), hd = out.clone().multiply(new T.Matrix4().compose(V(...P.head.slice(0, 3)), new T.Quaternion().setFromEuler(new T.Euler(0, P.head[4], P.head[3], 'YZX')), V(1, 1, 1)));
  const n0 = k.solid.length; // 0 皮、1 立著的耳朵、2 半垂的耳朵、3–8 眼睛、9 鼻子、再來是鍊子
  k.base = out; const white = RGBx('#e9e0d1'), dk = RGBx('#4b382b'); PAWS.forEach(([a, b], w) => { for (let i = 0; i < 4; i++) { const u = (i - 1.5) / 1.5, l = u * .038, f = .010 - u * u * .012, z = b[2] + l, len = 1 - u * u * .16, p0 = [a[0] + .024 + f, a[1] - .028 + H0, a[2] + l * .8], p1 = [b[0] + .006 + f, b[1] + H0 + .012 + u * u * .012, z], c = V(...p0).lerp(V(...p1), .5), d = V(...p1).sub(V(...p0)); const g = new T.CapsuleGeometry(.0215, d.length() * .9, 4, 9); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(V(0, 1, 0), d.clone().normalize())); const sp = rnd(i * 3.1 + w * 7), col = sp > .52 ? dk.clone().lerp(white, .25 + rnd(i + w) * .3) : white; k.add(g, '#' + col.getHexString(), { x: c.x, y: c.y, z: c.z });
    const cl = new T.ConeGeometry(.0072, .026, 7); cl.rotateX(PI); cl.rotateZ(.42); k.add(cl, i === 1 ? '#8d7763' : '#3b2d25', { x: p1[0] + .016, y: p1[1] - .028, z: p1[2] }); } });
  { const wx = [[.80, .10, .285], [.81, .10, .0]]; for (const [x, y, z] of wx) k.sph(.017, '#cdbfae', { x: x - .02, y: y - .05 + H0, z: z + .003, sy: 1.2 }); } // 旁邊那隻小趾頭
  k.base = null; const cnt = k.solid.map(q => q.attributes.position.count), tag = k.tag, g0 = k.build().solid; g0.applyMatrix4(new T.Matrix4().makeRotationY(PI / 2)); g0.translate(0, -H0 * DS, 0);
  const id = n => LB.findIndex(q => q[0] === n), at = Object.fromEntries(LB.map(q => [q[0], LT(q.slice(2))])); for (const [, w, a] of tag) if (w < 2) at[w ? 'earL' : 'earR'] = [a.z, a.y - H0 * DS, -a.x];
  const sg = [['root', [.1, .2, 0], [-.45, .19, 0], .2], ['chest', [.32, .22, 0], [.14, .2, 0], .2], ['chest', [.4, .18, 0], [.36, .15, 0], .15], ['neck', [.41, .31, 0], [.58, .37, 0], .14], ['head', [.755, .425, 0], [1.03, .36, 0], .13], ['head', [.725, .44, 0], [.685, .5, 0], .12], ['root', [.34, .2, .12], [.26, .09, .185], .1], ['root', [.26, .08, .19], [.74, .062, .23], .05], ['root', [.34, .2, -.12], [.26, .09, -.18], .1], ['root', [.26, .08, -.18], [.75, .062, -.06], .05], ['pawR', [.82, .05, .24], [.9, -.1, .255], .05], ['pawL', [.83, .05, -.04], [.91, -.1, -.045], .05], ['t0', [-.62, .07, .1], [-.45, .05, .3], .04]].map(([n, a, b, r]) => [id(n), LT(a), LT(b), r * DS]);
  const PP = g0.attributes.position, n = PP.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), w = new Float32Array(LB.length), ends = []; cnt.reduce((s, c) => (ends.push(s + c), s + c), 0); let part = 0;
  for (let i = 0; i < n; i++) { while (i >= ends[part]) part++; const set = (a, b = a, t = 1) => { si[i * 4] = a; si[i * 4 + 1] = b; sw[i * 4] = t; sw[i * 4 + 1] = 1 - t; }, x = PP.getX(i), y = PP.getY(i), z = PP.getZ(i); if (part === 1 || part === 2) { const e = at[part === 1 ? 'earR' : 'earL'], d = hyp(x - e[0], y - e[1], z - e[2]); set(id(part === 1 ? 'earR' : 'earL'), id('head'), smooth(.0, .075, d)); continue; } if (part > 2 && part < 10) { set(id('head')); continue; } if (part >= 10 && part < n0) { set(id('neck')); continue; } if (part >= n0) { set(x < -.08 * DS ? id('pawR') : id('pawL')); continue; }
    w.fill(0); for (const [bi, a, b, r] of sg) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = clamp(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz), 0, 1), e = hyp(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - r; w[bi] = Math.max(w[bi], Math.exp(-Math.max(0, e) / .026)); } let p = 0, q = -1; for (let j = 1; j < w.length; j++) if (w[j] > w[p]) { q = p; p = j; } else if (q < 0 || w[j] > w[q]) q = j; const s = w[p] + w[q]; set(p, q, w[p] / s); }
  g0.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g0.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); const ty = new Uint8Array(n); { let s = 0; cnt.forEach((c, i) => { ty.fill(i < 3 || i >= n0 && c > 60 ? 4 : i < 10 ? 12 : 0, s, s + c); s += c; }); } g0.setAttribute('ty', new T.BufferAttribute(ty, 1));
  { const c = g0.attributes.color.array; for (let i = ends[0] * 3; i < ends[2] * 3; i++) c[i] *= .6; } // 照片裡耳朵是深色的
  const g = weld(g0); g.computeBoundingSphere(); const hm = new T.Matrix4().makeTranslation(0, -H0 * DS, 0).multiply(new T.Matrix4().makeRotationY(PI / 2)).multiply(hd); return lieG = { g, at, hm };
}
const RGBx = h => new T.Color(h);
function weld(g) { // 同一個點只留一份，手機少算好幾倍
  const A = g.attributes, names = Object.keys(A).filter(n => n !== 'uv'), n = A.position.count, m = new Map(), I = new Uint32Array(n), keep = [], P = A.position.array, Q = A.normal.array, S = A.skinIndex.array; for (let i = 0; i < n; i++) { const k = `${Math.round(P[i * 3] * 2e4)},${Math.round(P[i * 3 + 1] * 2e4)},${Math.round(P[i * 3 + 2] * 2e4)},${Math.round(Q[i * 3] * 8)},${Math.round(Q[i * 3 + 1] * 8)},${Math.round(Q[i * 3 + 2] * 8)},${S[i * 4]},${A.ty.array[i]}`; let j = m.get(k); if (j === undefined) { j = keep.length; m.set(k, j); keep.push(i); } I[i] = j; }
  const o = new T.BufferGeometry(); for (const a of names) { const s = A[a], z = s.itemSize, q = new s.array.constructor(keep.length * z); keep.forEach((i, j) => { for (let c = 0; c < z; c++) q[j * z + c] = s.array[i * z + c]; }); o.setAttribute(a, new T.BufferAttribute(q, z)); } o.setIndex(new T.BufferAttribute(I, 1)); g.dispose(); return o;
}
function lying() {
  const { g: geo, at, hm } = lieSkin(), u = { uF: { value: 1 } }, mat = tinted(new T.MeshLambertMaterial({ vertexColors: true }), s => { s.uniforms.uF = u.uF; DITHER(s, 'n>=uF'); }, 'cartdog', 'vec4(position,ty)'), g = new T.Group(), b = {}, bones = LB.map(([n, p]) => { const o = new T.Bone(), a = at[n], q = p ? at[p] : [0, 0, 0]; o.position.set(a[0] - q[0], a[1] - q[1], a[2] - q[2]); (p ? b[p] : g).add(o); return b[n] = o; }); g.updateMatrixWorld(true);
  const m = new T.SkinnedMesh(geo, mat); m.bind(new T.Skeleton(bones), new T.Matrix4()); m.frustumCulled = false; m.castShadow = m.receiveShadow = true; g.add(m); for (const n of ['neck', 'head']) b[n].rotation.order = 'YXZ';
  // 眼皮：平常上眼皮蓋一點點，牠看起來才安靜；眨眼的時候整個蓋下來
  const hg = new T.Group(), h = at.head; hg.matrixAutoUpdate = false; hg.matrix.makeTranslation(-h[0], -h[1], -h[2]).multiply(hm); b.head.add(hg); const lids = [1, -1].map(s => { const o = joint(hg, k => { k.add(new T.SphereGeometry(.0375, 14, 7, 0, TAU, 0, PI / 2), 'k:#5a4530'); k.add(new T.TorusGeometry(.0375, .0026, 4, 18), 'k:#120d0a', { rx: PI / 2 }); }, .112, .05, .083 * s, false); o.rotation.order = 'YZX'; return o; });
  return { g, b, m, mat, u, hg, blink(k) { for (const o of lids) { o.rotation.z = lerp(1.22, -.95, k); o.scale.setScalar(1 + .14 * smooth(.2, .7, k)); } } };
}

// ── 兩隻一起坐車、上車、下車 ──
// walk = { dog, pup }：動物園 Walk 做好的那兩隻（要有 g、b、J；小丸丸還要有 e、flop）。坐著的時候大丸丸換成趴著的那張皮，走路的那張藏起來。
const DOGF = .9, OUT_Z = 1.95; // 大丸丸在斜板前面多遠開始、結束
export function riders(C, { dog, pup }) {
  const lie = lying(); C.anchor.dog.add(lie.g); lie.g.visible = false; const W = V(), Qn = new T.Quaternion(), Q2 = new T.Quaternion(), E = new T.Euler(0, 0, 0, 'YXZ'), P = V(), S3 = V();
  const R = { lie, t: Math.random() * 50, look: null, rest: .55, y: 0, x: 0, ry: 0, rx: 0, next: 2, eye: 2, ear: [3, 5, 9, 9], lift: 0, up: 0, drop: 0, ph: '', D: { x: 0, z: 0, yaw: 0, y: 0, p: 0 }, Pp: { x: 0, z: 0, yaw: 0, y: 0, p: 0 }, peye: 3, wag: .5,
    // 把一隻擺到車子座標的 (x, y, z)；inside 的話跟著車身一起晃
    put(o, x, y, z, yaw, pitch = 0, roll = 0, inside = false) { const M4 = inside ? C.sus.matrixWorld : C.g.matrixWorld; M4.decompose(P, Qn, S3); W.set(x, y, z).applyMatrix4(M4); o.g.position.copy(W); o.g.rotation.order = 'YXZ'; o.g.quaternion.copy(Qn).multiply(Q2.setFromEuler(E.set(pitch, yaw, roll))); },
    // 走在地板、斜板、地上：四隻腳各踩各的
    tread(o, q, F, dt, v, span, X = {}) { const s = Math.sin(q.yaw), c = Math.cos(q.yaw), hf = C.surface(q.x + s * span, q.z + c * span), hb = C.surface(q.x - s * span, q.z - c * span), y = (hf + hb) / 2, p = -Math.atan2(hf - hb, span * 2); q.y = q.fresh ? y : damp(q.y, y, 9, dt); q.p = q.fresh ? p : damp(q.p, p, 7, dt); q.fresh = 0; o.J.move(dt, v / F, { stand: 1, sit: 0, look: 0, ...X, gnd: (fx, fz) => clamp((C.surface(q.x + (s * fz + c * fx) * F, q.z + (c * fz - s * fx) * F) - (q.y - Math.sin(q.p) * fz * F)) / F, -.3, .3) }); this.put(o, q.x, q.y, q.z, q.yaw, q.p); },
    // 坐著：慢慢呼吸、看左看右、偶爾把下巴擱下來、耳朵抖一下、眨眼。look 給一個世界座標的點就看那裡，null 就自己看風景
    sit(dt, { dogIn = 1, pupIn = 1 } = {}) {
      this.t += dt; const t = this.t, b = lie.b, L = this.look; if (L) { W.copy(L); C.anchor.dog.worldToLocal(W); W.y -= .3; W.z -= .5; this.ty = clamp(Math.atan2(W.x, Math.max(.02, W.z)), -.95, .5); this.tx = clamp(-Math.atan2(W.y, hyp(W.x, W.z)), -.26, .12); this.tr = .15; } else if ((this.next -= dt) < 0) { const r = Math.random(); this.next = 2.6 + Math.random() * 4.5; this.ty = r < .34 ? 0 : (Math.random() < .5 ? -1 : 1) * (.2 + Math.random() * .3) * (1 + Math.random() * .4); this.tx = -.1 + Math.random() * .12; this.tr = r < .45 ? 1 : .25; }
      if (dogIn) { this.ry = damp(this.ry, this.ty || 0, 1.9, dt); this.rx = damp(this.rx, this.tx || 0, 1.9, dt); this.rest = damp(this.rest, this.tr ?? 1, 1.6, dt); this.drop = this.up ? smooth(0, OFF.rise[0], this.ut = (this.ut || 0) + dt) : (this.ut = 0, damp(this.drop, 0, 5, dt)); lie.g.position.y = .055 * this.drop; const r = this.rest * smooth(.55, .15, Math.abs(this.ry)), br = Math.sin(t * 1.35); b.chest.scale.set(1 + br * .012, 1 + br * .018, 1); b.neck.rotation.set(.2 * r - .1 * (1 - r) + this.rx * .45 + br * .006, this.ry * .45, 0); b.head.rotation.set(-.2 * r + .06 + this.rx * .6 - br * .006, this.ry * .6, -this.ry * .1 + Math.sin(t * .23) * .035);
        const f = i => { let q = this.ear[i] -= dt; if (q < -.42) q = this.ear[i] = 2.5 + Math.random() * 7; return q < 0 ? Math.sin(-q / .42 * TAU * 1.5) * Math.sin(-q / .42 * PI) : 0; }, e0 = f(0), e1 = f(1); b.earR.rotation.set(.04 + e0 * .1, e0 * .3, .06 + e0 * .22 + this.ry * .06); b.earL.scale.setScalar(.9); b.earL.rotation.set(.12 + e1 * .15, -.35 + e1 * .25, -.92 - e1 * .3); this.ear[2] -= dt; if (this.ear[2] < -.7) this.ear[2] = 9 + Math.random() * 12; this.lift = damp(this.lift || 0, C.k > .004 || this.up ? 1 : 0, 7, dt); b.pawR.rotation.x = (this.ear[2] < 0 ? Math.sin(-this.ear[2] / .7 * PI) * -.14 : 0) - this.lift * 1.15; b.pawL.rotation.x = -this.lift * 1.15; /* 斜板進出的時候，腳抬一下讓它過 */ b.t0.rotation.z = Math.sin(t * 2.2) * .05;
        this.eye -= dt; if (this.eye < -.2) this.eye = 2.2 + Math.random() * 4; lie.blink(this.eye < 0 ? smooth(0, .08, -this.eye) * smooth(.2, .11, -this.eye) : .04 + .10 * this.rest); }
      if (pupIn) { const a = C.anchor.pup.position, py = L ? clamp(Math.atan2(L.x - pup.g.position.x, 1), -.5, .5) : 0, lk = L ? this.ty * .8 : Math.sin(t * .61) * .45 + Math.sin(t * .23 + 2) * .3; this.wagger(dt, .4); pup.J.move(dt, 0, { stand: 1, sit: 1, look: lk, down: L ? 0 : .22 + Math.sin(t * .4) * .12, low: 0 }); pup.b.head.rotation.z += smooth(.5, .85, Math.sin(t * .43 + 1)) * .3; pup.b.spine.rotation.x += .06; pup.flop?.(0, 0); this.put(pup, a.x, C.floor + a.y + .006, a.z, -.06, .05, .05, true); this.peye -= dt; if (this.peye < -.13) this.peye = 1.8 + Math.random() * 3; this.lids(this.peye < 0); }
    },
    lids(s) { if (pup.e) { pup.e.open.visible = !s; pup.e.shut.visible = s; } }, wagger(dt, k) { this.wag = damp(this.wag, k, 3, dt); if (this.onWag) this.onWag(this.wag); },
    show(k) { lie.g.visible = k > .001; lie.u.uF.value = clamp(k, 0, 1); lie.m.castShadow = false; /* 在車裡，影子看不出來 */ dog.g.visible = k < .999; },
    // 直接坐好（進場、或要跳過動作的時候）
    settle() { this.show(1); this.up = 0; this.ph = ''; pup.g.visible = true; C.setCurtain(0); C.setRamp(0); C.g.updateWorldMatrix(true, true); for (let i = 0; i < 50; i++) this.sit(.05); },
    // 每一格：m 是 CartMode。車子位置先擺好再叫
    step(dt, m) { C.g.updateWorldMatrix(true, true); C.setCurtain(m.curtain); C.setRamp(m.ramp); if (m.st === 'ride') { this.show(1); this.up = 0; this.ph = ''; this.sit(dt); return; } if (m.st === 'getting-off') return this.off(dt, m.t, m); if (m.st === 'getting-on') return this.on(dt, m.t, m); this.show(0); },
    off(dt, t) { // 大丸丸：站起來、慢慢走下去。小丸丸先蹦出來
      const q = this.D, A = OFF; if (this.ph !== 'off') { this.ph = 'off'; Object.assign(q, { x: C.anchor.dog.position.x, z: .1, yaw: 0, fresh: 1, v: 0 }); Object.assign(this.Pp, { x: .195, z: C.anchor.pup.position.z, yaw: 0, y: C.floor, p: 0, fresh: 1, h: 0 }); this.look = null; dog.J.lo = 1.3; } this.t += dt; const u = smooth(...A.rise, t);
      this.show(1 - smooth(A.rise[0] - .1, A.rise[0] + .06, t)); this.up = 1; if (t < A.rise[0] + .06) { this.ty = 0; this.tx = -.1; this.tr = 0; this.sit(dt, { pupIn: 0 }); }
      const go = t > A.go && q.z < OUT_Z ? .56 : 0; q.v = damp(q.v, go, go ? 2.4 : 6, dt); q.z += q.v * dt; q.x = damp(q.x, 0, .7, dt); const under = smooth(.75, .35, q.z); this.tread(dog, q, DOGF, dt, q.v, .2, { low: lerp(1.3, .12, u) + under * u * .22, down: lerp(.7, .42, u) * under + .3 * smooth(.3, .6, q.z) * smooth(1.6, 1.2, q.z), look: Math.sin(t * .8) * .2 * (1 - under) });
      const p = this.Pp, h = t - A.pup; let v = 0; if (h < 0) { this.sit(dt, { dogIn: 0 }); } else { if (h < .5) { const k = h / .5; p.z = lerp(C.anchor.pup.position.z, 1.0, k); p.x = lerp(.195, .16, k); p.h = Math.sin(PI * k) * .12; v = 0; } else { p.h = 0; if (h < 2.1) { v = 1.05; const w = smooth(.5, 1.3, h); p.yaw = damp(p.yaw, w * .5, 6, dt); } else { p.yaw += wrap(Math.atan2(q.x - p.x, q.z + .4 - p.z) - p.yaw) * (1 - Math.exp(-4 * dt)); } p.v = damp(p.v || 0, v, 6, dt); p.z += Math.cos(p.yaw) * p.v * dt; p.x += Math.sin(p.yaw) * p.v * dt; } this.pupGo(dt, p, h < .5 ? 0 : p.v, h < .5 ? h / .5 : -1, h > 2.6); } },
    on(dt, t) { // 大丸丸先慢慢走上去，在裡面轉一圈，趴下；小丸丸小跑步跟上，跳進旁邊那一點點空位
      const q = this.D, p = this.Pp, A = ON; if (this.ph !== 'on') { this.ph = 'on'; for (const [o, s] of [[dog, q], [pup, p]]) { W.copy(o.g.position); C.g.worldToLocal(W); s.x = W.x; s.z = W.z; C.g.matrixWorld.decompose(P, Qn, S3); E.setFromQuaternion(Qn.invert().multiply(o.g.quaternion), 'YXZ'); s.yaw = E.y; s.fresh = 1; s.v = 0; s.x0 = s.x; s.z0 = s.z; } this.look = null; p.hop = 0; p.h = 0; } this.t += dt;
      // 走：先對準斜板，再上去
      const inn = .02, d = q.z - inn, turnK = smooth(...A.turn, t); let go = 0, low = 0, down = 0, yaw = PI, sp = 0; if (t < A.turn[0]) { const ax = q.z > 1.7 ? 0 : 0, tx = ax - q.x, far = q.z > 1.62; go = d > .02 ? clamp(d * 2 + .1, 0, .62) : 0; if (t < A.go) go = far && hyp(tx, q.z - 1.9) > .2 ? .4 : 0; yaw = Math.atan2(clamp(tx * 2.2, -.8, .8), -1); down = .35 * smooth(1.7, 1.3, q.z) + .35 * smooth(.9, .5, q.z); low = .28 * smooth(.95, .5, q.z); q.yaw += wrap(yaw - q.yaw) * (1 - Math.exp(-4 * dt)); q.y1 = q.yaw; } else { const k = turnK; q.yaw = q.y1 + wrap(PI - q.y1) * Math.min(1, k * 4) - PI * k; sp = Math.sin(PI * k); q.x = lerp(q.x, lerp(0, C.anchor.dog.position.x, k), .2); q.z = damp(q.z, lerp(.06, .13, k), 3, dt); low = .28 + 1.05 * smooth(...A.lie, t); down = .55; }
      q.v = damp(q.v, go, go > q.v ? 2.6 : 6, dt); q.x += Math.sin(q.yaw) * q.v * dt; q.z += Math.cos(q.yaw) * q.v * dt; if (t < A.turn[0]) q.z = Math.max(q.z, inn); this.tread(dog, q, DOGF, dt, q.v + sp * .3, .2, { low, down, look: -sp * 1.0 }); if (sp > .01) { const B = dog.b; for (const [n, a] of [['spine', -.34], ['chest', -.34], ['neck', -.4]]) B[n].rotation.y += a * sp; B.hips.rotation.y += .3 * sp; B.t0.rotation.y += .7 * sp; }
      const k = smooth(A.lie[1] - .1, A.lie[1] + .06, t); this.show(k); this.up = 0; if (k <= 0) this.lift = this.drop = 1; if (k > 0) { this.ty = 0; this.tx = 0; this.tr = 0; this.sit(dt, { pupIn: 0 }); }
      const h = t - A.pup; if (h < 0) { p.v = damp(p.v, 0, 5, dt); this.pupGo(dt, p, 0, -1, t > .8, wrap(Math.atan2(q.x - p.x, q.z - p.z) - p.yaw)); } else if (!p.hop) { const tx = .14, tz = 1.0, e = hyp(tx - p.x, tz - p.z), side = p.z < 1.55 && Math.abs(p.x) > .3 ? 1.75 : tz; p.yaw += wrap(Math.atan2(tx - p.x, side - p.z) - p.yaw) * (1 - Math.exp(-9 * dt)); p.v = damp(p.v, clamp(e * 3, .3, 1.35), 6, dt); p.x += Math.sin(p.yaw) * p.v * dt; p.z += Math.cos(p.yaw) * p.v * dt; if (e < .09 || h > A.hopBy) { p.hop = 1e-3; p.a = [p.x, p.z, p.yaw]; } this.pupGo(dt, p, p.v); }
      else if (p.hop < 1) { p.hop = Math.min(1, p.hop + dt / .62); const u = p.hop, e = smooth(0, 1, u), a = C.anchor.pup.position; p.x = lerp(p.a[0], a.x, e); p.z = lerp(p.a[1], a.z, e); p.yaw = p.a[2] + wrap(-.06 - p.a[2]) * smooth(.15, .95, u); p.h = Math.sin(PI * u) * .17; this.pupGo(dt, p, 0, u); } else this.sit(dt, { dogIn: 0 }); },
    pupGo(dt, p, v, air = -1, sit = false, look = 0) { this.wagger(dt, .8); this.lids(false); const o = p.h || 0; if (air >= 0) { const y = C.surface(p.x, p.z); p.y = damp(p.y, Math.max(p.y - 1 * dt, y), 14, dt); pup.J.move(dt, 0, { stand: 1, sit: 0, air: air < .8 }); this.put(pup, p.x, p.y + o, p.z, p.yaw, -Math.cos(PI * air) * .3); pup.flop?.(-.3 * Math.sin(PI * air), 0); p.fresh = 0; } else { this.tread(pup, p, DOGF, dt, v, .08, { sit: sit ? 1 : 0, look: clamp(look, -1, 1) }); pup.flop?.(v > .3 ? Math.sin(pup.J.ph * TAU * 2) * .12 : 0, 0); } },
    // 下車走完（或上車前）兩隻在世界的哪裡，交給 Walk 接著走
    where() { return [dog, pup].map(o => { const e = E.setFromQuaternion(o.g.quaternion, 'YXZ'); return { x: o.g.position.x, z: o.g.position.z, yaw: e.y }; }); },
    dispose() { lie.g.removeFromParent(); lie.mat.dispose(); lie.m.skeleton.dispose(); },
  }; return R;
}
// 每一段幾秒開始、幾秒結束。大丸丸年紀大了，都是慢慢來
export const OFF = { open: [0, .9], ramp: [.35, 1.25], rise: [.6, 1.6], pup: 1.1, go: 1.45, end: 5.4 }, ON = { open: [0, .9], ramp: [.2, 1.2], go: 1.1, turn: [4.4, 5.9], lie: [5.8, 6.8], pup: 5.4, hopBy: 1.7, close: [7.1, 7.9], end: 8.0 };

// ── 什麼時候坐、什麼時候走（只有邏輯，不碰畫面）──
// ride 坐著：可以開。點車子（cartTap）→ 等車停穩 → getting-off
// getting-off 下車：約 5 秒，走完就是 walk，斜板和前圈自己收
// walk 用走的：車子停在旁邊。點遠的地方（farTap）、點車子、走累了（dogTired）→ waiting-by-cart
// waiting-by-cart 要上車了：seek = 兩隻走到斜板前面（cart.foot）；離太遠（near 是 false）車子自己開過來（come）。near 了 → getting-on。這時候又點近的地方（nearTap）就算了，繼續走
// getting-on 上車：約 8 秒，走完就是 ride，event 會是 'go'
export class CartMode {
  constructor({ st = 'ride', speed = 3.2, slow = 1 } = {}) { Object.assign(this, { st, t: 0, speed, slow, curtain: 0, ramp: 0, ask: false, event: null, last: st }); }
  go(st) { this.last = this.st; this.st = st; this.t = 0; this.ask = false; this.event = st; }
  step(dt, i = {}) { // i：{ farTap, nearTap, cartTap, dogTired, near, v 車子現在多快 }。回傳自己：st、t、curtain、ramp、drive 可以開、come、seek、max 最快多少、event 這一格剛進哪一段
    this.event = null; this.t += dt * (this.st === 'getting-on' || this.st === 'getting-off' ? this.slow : 1); const t = this.t, S = this.st; let c = 0, r = 0;
    if (S === 'ride') { if (i.cartTap) this.ask = !this.ask; if (i.farTap) this.ask = false; if (this.ask && Math.abs(i.v || 0) < .04) this.go('getting-off'); }
    else if (S === 'getting-off') { c = smooth(...OFF.open, t); r = smooth(...OFF.ramp, t); if (t > OFF.end) this.go('walk'); }
    else if (S === 'walk') { if (i.farTap || i.cartTap || i.dogTired) this.go('waiting-by-cart'); }
    else if (S === 'waiting-by-cart') { if (i.nearTap) this.go('walk'); else if (i.near && Math.abs(i.v || 0) < .04) this.go('getting-on'); }
    else if (S === 'getting-on') { c = smooth(...ON.open, t) * (1 - smooth(...ON.close, t)); r = smooth(...ON.ramp, t) * (1 - smooth(...ON.close, t)); if (t > ON.end) { this.go('ride'); this.event = 'go'; } }
    const k = S === 'getting-off' || S === 'getting-on' ? 1 : 1 - Math.exp(-3.2 * dt); this.curtain = lerp(this.curtain, c, k); this.ramp = lerp(this.ramp, r, k); if (k < 1 && this.ramp < .004) this.ramp = this.curtain = 0;
    this.drive = this.st === 'ride' && !this.ask || this.st === 'waiting-by-cart' && !i.near; this.come = this.st === 'waiting-by-cart' && !i.near; this.seek = this.st === 'waiting-by-cart'; this.max = this.come ? this.speed * .5 : this.speed; return this;
  }
}
