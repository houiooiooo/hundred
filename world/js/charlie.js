// 查理：1997 年的銀色 Corona Exsior。車頭朝 +z。
import * as T from '../vendor/three.js';
import { Kit, mats } from './kit.js';

const lerp = (a, b, t) => a + (b - a) * t, sm = t => t * t * (3 - 2 * t);
const track = pts => z => { // 沿車長的高低寬窄
  if (z <= pts[0][0]) return pts[0][1];
  for (let i = 1; i < pts.length; i++) if (z <= pts[i][0]) { const [a, va] = pts[i - 1], [b, vb] = pts[i]; return lerp(va, vb, sm((z - a) / (b - a))); }
  return pts[pts.length - 1][1];
};
const L = 1.62;
const yTop = track([[-L, .425], [-1.598, .45], [-1.575, .465], [-1.556, .6], [-1.525, .69], [-1.43, .735], [-1.0, .74], [-.2, .715], [.75, .69], [1.2, .64], [1.43, .59], [1.485, .57], [1.525, .505], [1.55, .438], [1.6, .425], [L, .4]]);
const yBot = track([[-L, .3], [-1.5, .2], [-1.2, .17], [1.2, .17], [1.5, .18], [L, .2]]);
const half = track([[-L, .53], [-1.6, .575], [-1.55, .6], [-1.2, .637], [0, .655], [1.1, .638], [1.45, .612], [1.56, .59], [L, .56]]);
const cabTop = track([[-1.14, .72], [-.96, .8], [-.58, 1.035], [-.2, 1.075], [.1, 1.065], [.3, 1.03], [.86, .69]]);
const cabHalf = (z, y) => lerp(.6, .47, (y - .7) / .37) * track([[-1.14, .9], [-.6, .98], [.2, 1], [.86, .93]])(z);

function loft(z0, z1, nz, na, f) { // z0 給陣列就照那些位置切
  const pos = [], idx = [], Z = Array.isArray(z0) ? z0 : null; if (Z) nz = Z.length - 1;
  for (let i = 0; i <= nz; i++) { const z = Z ? Z[i] : lerp(z0, z1, i / nz); for (let j = 0; j <= na; j++) { const p = f(z, j / na); pos.push(p[0], p[1], p[2] ?? z); } }
  for (let i = 0; i < nz; i++) for (let j = 0; j < na; j++) { const a = i * (na + 1) + j, b = a + na + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals();
  const nrm = g.attributes.normal; // 接縫的法線要一樣
  for (let i = 0; i <= nz; i++) { const a = i * (na + 1), b = a + na; const x = nrm.getX(a) + nrm.getX(b), y = nrm.getY(a) + nrm.getY(b), z = nrm.getZ(a) + nrm.getZ(b), l = Math.hypot(x, y, z) || 1; if (Math.abs(pos[a * 3] - pos[b * 3]) < 1e-4) { nrm.setXYZ(a, x / l, y / l, z / l); nrm.setXYZ(b, x / l, y / l, z / l); } }
  return g;
}
const se = (v, n) => Math.sign(v) * Math.abs(v) ** (2 / n);
const cap = (z, f, na, flip) => { const pos = []; let cx = 0, cy = 0; const P = []; for (let j = 0; j < na; j++) { const p = f(z, j / na); P.push(p); cx += p[0] / na; cy += p[1] / na; } for (let j = 0; j < na; j++) { const a = P[j], b = P[(j + 1) % na]; const t = [[cx, cy, z], [a[0], a[1], z], [b[0], b[1], z]]; if (flip) t.reverse(); t.forEach(q => pos.push(...q)); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); return g; };

const lower = (z, u) => { const a = u * Math.PI * 2, t = yTop(z), b = yBot(z), w = half(z), c = Math.cos(a), s = Math.sin(a); const y = (t + b) / 2 + (t - b) / 2 * se(s, 5.2); const bulge = 1 + .018 * Math.sin((y - b) / (t - b) * Math.PI); return [w * se(c, 5.6) * bulge, y]; };
// 車頭從上面看是弧的，中間最凸；引擎蓋中央有一塊從水箱罩往擋風玻璃張開的高台
const sweep = (x, z) => .15 * Math.pow(Math.abs(x) / .6, 2.3) * sm(Math.min(1, Math.max(0, (z - .95) / .6)));
const hood = (x, z) => { const a = Math.min(1, Math.max(0, (z - .78) / .16)) * Math.min(1, Math.max(0, (1.5 - z) / .1)), c = lerp(.47, .25, Math.min(1, Math.max(0, (z - .8) / .68))); return .017 * a * (1 - sm(Math.min(1, Math.max(0, (Math.abs(x) - c + .03) / .05)))); };
const nez = z => { const k = z > L ? Math.sqrt(Math.max(0, 1 - ((z - L) / .035) ** 2)) : 1; return k; };
const hull = (z, u) => { const zz = Math.min(z, L), k = nez(z), p = lower(zz, u), my = (yTop(zz) + yBot(zz)) / 2, x = p[0] * (.55 + .45 * k) * (z >= L + .0349 ? 0 : 1), y = my + (p[1] - my) * (.5 + .5 * k) * (z >= L + .0349 ? 0 : 1); return [x, y + (p[1] > yTop(zz) - .05 ? hood(p[0], z) : 0), z - sweep(x, z)]; };
const ZS = [...Array.from({ length: 34 }, (_, i) => lerp(-L, -1.3, i / 34)), ...Array.from({ length: 36 }, (_, i) => lerp(-1.3, 1.15, i / 36)), ...Array.from({ length: 40 }, (_, i) => lerp(1.15, L, i / 40)), ...[0, .4, .7, .88, .97, 1].map(t => L + .035 * t)];
// 車頭表面：s 是沿著車頭往兩側走的距離，y 是高度。燈、柵、保桿的東西都貼著它長
const ring = new Map(), xAt = (z, y) => { const t = yTop(z), b = yBot(z), q = (y - (t + b) / 2) / ((t - b) / 2); if (Math.abs(q) > 1) return -1; const sn = Math.abs(q) ** 2.6; return half(z) * Math.sqrt(1 - sn * sn) ** (2 / 5.6) * (1 + .018 * Math.sin((y - b) / (t - b) * Math.PI)); };
const contour = y => { const key = Math.round(y * 400); if (ring.has(key)) return ring.get(key); y = key / 400; const P = []; let z = L; while (xAt(z, y) < 0 && z > 1) z -= .002; const x0 = xAt(z - .004, y); for (let i = 0; i <= 24; i++) P.push([x0 * i / 24, z]); for (let q = z - .008; q > .7; q -= .008) P.push([xAt(q, y), q]); let d = 0; const R = P.map(([x, q], i) => { const w = q - sweep(x, q) + (q >= L - .001 ? .034 : 0); return [x, w, 0]; }); for (let i = 1; i < R.length; i++) { d += Math.hypot(R[i][0] - R[i - 1][0], R[i][1] - R[i - 1][1]); R[i][2] = d; } ring.set(key, R); return R; };
const nose = (s, y, off = 0) => { const at = y => { const R = contour(y), a = Math.abs(s); let i = 1; while (i < R.length - 1 && R[i][2] < a) i++; const A = R[i - 1], B = R[i], t = Math.min(1, (a - A[2]) / (B[2] - A[2] || 1)), nx = -(B[1] - A[1]), nz = B[0] - A[0], n = Math.hypot(nx, nz) || 1; return [lerp(A[0], B[0], t) + nx / n * off, lerp(A[1], B[1], t) + nz / n * off]; }, k = y * 400, f = Math.floor(k), a = at(f / 400), b = at((f + 1) / 400); return [Math.sign(s || 1) * lerp(a[0], b[0], k - f), y, lerp(a[1], b[1], k - f)]; };
const ringR = new Map(), contourR = y => { const key = Math.round(y * 400); if (ringR.has(key)) return ringR.get(key); y = key / 400; const P = []; let z = -L; while (xAt(z, y) < 0 && z < -1) z += .002; const x0 = xAt(z + .004, y); for (let i = 0; i <= 24; i++) P.push([x0 * i / 24, z, 0]); for (let q = z + .008; q < -.8; q += .008) P.push([xAt(q, y), q, 0]); for (let i = 1, d = 0; i < P.length; i++) { d += Math.hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1]); P[i][2] = d; } ringR.set(key, P); return P; };
const tail = (s, y, off = 0) => { const R = contourR(y), a = Math.abs(s); let i = 1; while (i < R.length - 1 && R[i][2] < a) i++; const A = R[i - 1], B = R[i], t = Math.min(1, (a - A[2]) / (B[2] - A[2] || 1)), nx = B[1] - A[1], nz = -(B[0] - A[0]), n = Math.hypot(nx, nz) || 1; return [Math.sign(s || 1) * (lerp(A[0], B[0], t) + nx / n * off), y, lerp(A[1], B[1], t) + nz / n * off]; };
const LAMP = (t, v, a, b) => { const k = Math.max(0, (t - .55) / .45), top = lerp(.63, .605, t) - .055 * k * k * k, bot = .476 + .012 * k * k * k; return [lerp(a, b, t), lerp(bot, top, v)]; }; // 外側尾燈的輪廓
const panel = (f, off, nu = 12, nv = 5, rib = 0, on = nose) => { const pos = [], idx = []; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const [s, y] = f(i / nu, j / nv); pos.push(...on(s, y, off + (rib ? rib * Math.abs(Math.sin(i * Math.PI / 2)) : 0))); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = i * (nv + 1) + j, b = a + nv + 1; on === nose ? idx.push(a, b, a + 1, b, b + 1, a + 1) : idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g; };
const topY = (x, z) => { const t = yTop(z), b = yBot(z), c = Math.min(1, Math.abs(x) / half(z)) ** 2.8; return (t + b) / 2 + (t - b) / 2 * Math.sqrt(1 - c * c) ** (2 / 5.2) + hood(x, z); };
const roofY = (x, z) => { const t = cabTop(z), c = Math.min(1, Math.abs(x) / cabHalf(z, t)) ** 3; return .68 + (t - .68) * Math.sqrt(1 - c * c) ** (2 / 5.5); };
const cabin = (z, u) => { const a = u * Math.PI, t = cabTop(z), c = Math.cos(a), s = Math.sin(a); const y = .68 + (t - .68) * Math.abs(se(s, 5.5)); return [cabHalf(z, y) * se(c, 6), y]; };

// 車窗：先在側面畫輪廓，再貼到車身的弧面上
function sideGlass(pts, side, off = .006) {
  let tri = []; for (let i = 1; i < pts.length - 1; i++) tri.push([pts[0], pts[i], pts[i + 1]]);
  const mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
  for (let n = 0; n < 4; n++) tri = tri.flatMap(([a, b, c]) => { const x = mid(a, b), y = mid(b, c), z = mid(c, a); return [[a, x, z], [x, b, y], [z, y, c], [x, y, z]]; });
  const at = ([z, y]) => [side * (cabHalf(z, y) + off), y, z], pos = [];
  for (const t of tri) (side > 0 ? [t[0], t[2], t[1]] : t).forEach(q => pos.push(...at(q)));
  let g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g = T.mergeVertices(g, 1e-4); g.computeVertexNormals();
  const p = g.attributes.normal; if (p.getX(0) * side < 0) { const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); }
  return g;
}
function screen(z0, y0, w0, z1, y1, w1, bow, front, off = .006) { // 前後擋：有弧度的一片
  const n = 14, m = 6, pos = [], idx = [];
  for (let i = 0; i <= m; i++) for (let j = 0; j <= n; j++) { const t = i / m, u = j / n * 2 - 1, w = lerp(w0, w1, t); pos.push(u * w, lerp(y0, y1, t) + off, lerp(z0, z1, t) + (front ? 1 : -1) * (bow * (1 - u * u) + off)); }
  for (let i = 0; i < m; i++) for (let j = 0; j < n; j++) { const a = i * (n + 1) + j, b = a + n + 1; front ? idx.push(a, a + 1, b, b, a + 1, b + 1) : idx.push(a, b, a + 1, b, b + 1, a + 1); }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}

const SIL = '#a9b2bb', DK = '#2b2d30', TRIM = '#8f969b';

export function makeEnv(renderer) { // 攝影棚的反光，讓銀漆看起來是漆
  if (renderer.soft) return null; const s = new T.Scene(); s.background = new T.Color('#cfcac2');
  const add = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(14, 5, 0, 9, 2, '#ffffff', 5); add(4, 9, -9, 3, 3, '#fff3de', 3); add(4, 9, 9, 3, -2, '#dfe9f2', 2); add(30, 30, 0, -7, 0, '#8c857b', 1); add(10, 4, 0, 3, -9, '#ffffff', 2);
  const p = new T.PMREMGenerator(renderer), t = p.fromScene(s, .03).texture; p.dispose(); return t;
}

export class Charlie {
  constructor(renderer) {
    const env = makeEnv(renderer);
    this.paint = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .32, metalness: .55, envMap: env, envMapIntensity: .62, transparent: false });
    this.glass = new T.MeshStandardMaterial({ color: '#27373a', roughness: .08, metalness: .3, envMap: env, envMapIntensity: .9 });
    this.chrome = new T.MeshStandardMaterial({ vertexColors: true, roughness: .22, metalness: .85, envMap: env });
    this.dark = new T.MeshStandardMaterial({ vertexColors: true, roughness: .75 });
    this.lampOn = new T.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false });
    this.tail = new T.MeshStandardMaterial({ color: '#8e1a17', roughness: .22, envMap: env, envMapIntensity: .5, emissive: '#ff2a18', emissiveIntensity: .06 });
    this.group = new T.Group(); this.body = new T.Group(); this.guts = new T.Group(); this.group.add(this.body, this.guts);
    this.build(); this.buildGuts(); this.guts.visible = false; this.x = 0;
  }
  mesh(g, m, name, parent = this.body) { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; if (name) o.userData.part = name; parent.add(o); return o; }
  build() {
    const shell = new Kit(), f = new T.BufferGeometry();
    shell.add(loft(ZS, 0, 0, 84, hull), SIL).add(cap(-L, lower, 84, true), SIL).add(loft(-1.14, .86, 48, 40, cabin), SIL);
    this.shell = this.mesh(shell.build().solid, this.paint, 'body');
    // 玻璃
    const gl = [];
    for (const s of [-1, 1]) gl.push(sideGlass([[.62, .735], [.27, .985], [-.13, 1.02], [-.13, .735]], s), sideGlass([[-.17, .735], [-.17, 1.02], [-.5, .99], [-.72, .86], [-.72, .735]], s), sideGlass([[-.755, .735], [-.755, .85], [-.9, .755], [-.9, .735]], s));
    this.windows = gl.map(g => this.mesh(g, this.glass));
    this.windshield = this.mesh(screen(.82, .715, .52, .335, 1.02, .425, .06, true), this.glass, 'windshield');
    this.rearglass = this.mesh(screen(-1.08, .755, .5, -.635, 1.02, .425, .05, false), this.glass);
    this.windows.push(this.windshield, this.rearglass);
    // 黑色的線與零件
    const d = new Kit();
    const grille = (t, v) => [lerp(-1, 1, t) * lerp(.235, .275, v), lerp(.452, .548, v)];
    d.add(panel(grille, .002, 24, 4), '#17191b');                                  // 水箱罩的底
    d.add(panel((t, v) => [lerp(-.33, .33, t), lerp(.25, .322, v)], .003, 24, 4), '#17191b'); // 保桿進氣口
    for (const s of [-1, 1]) { const o = (a, b) => s > 0 ? [a, b] : [-b, -a]; let [p, q] = o(.292, .672);
      d.add(panel((t, v) => [lerp(p, q, t), lerp(.444, .562, v)], .0015, 28, 4), '#3a3f43'); }  // 燈座
    d.add(panel((t, v) => [lerp(-.62, .62, t), lerp(.2, .245, v)], .004, 26, 3, 0, tail), '#1d1f21'); // 後保桿下緣
    d.add(panel((t, v) => [lerp(-.17, .17, t), lerp(.478, .625, v)], .002, 10, 4, 0, tail), '#7f888f'); // 車牌凹槽
    for (const s of [-1, 1]) { const O = (f, off, c, n = 22, m = 5) => d.add(panel((t, v) => f(s > 0 ? t : 1 - t, v).map((x, i) => i ? x : x * s), off, n, m, 0, tail), c);
      O((t, v) => LAMP(t, lerp(-.06, 1.06, v), .398, .735), .003, '#17100f'); O((t, v) => [lerp(.182, .39, t), lerp(.472, .632, v)], .003, '#17100f', 10); O((t, v) => LAMP(lerp(.0, .82, t), lerp(.52, .9, v), .41, .72), .0125, '#6f6a66'); O((t, v) => [lerp(.194, .38, t), lerp(.555, .622, v)], .0125, '#6f6a66', 8, 3); } // 上半煙燻透明
    for (const s of [-1, 1]) d.tube([[s * .5, topY(.5, -1.1) + .002, -1.1], ...[-1.2, -1.32, -1.44, -1.5].map(z => [s * .47, topY(.47, z) + .002, z]), ...[.66, .6, .53, .47].map(y => tail(s * .394, y, .002))], .0036, '#4d565d', { seg: 40 }); // 行李箱蓋的縫
    d.tube(Array.from({ length: 17 }, (_, i) => tail(lerp(-.7, .7, i / 16), .4, .001)), .0035, '#6d767d', { seg: 40 }); // 後保桿腰線
    { const c = [.0, .0], P = []; for (let i = 0; i <= 20; i++) { const a = i / 20 * Math.PI * 2, y = .56 + Math.sign(Math.sin(a)) * Math.abs(Math.sin(a)) ** .5 * .055, z = -1.2 + Math.sign(Math.cos(a)) * Math.abs(Math.cos(a)) ** .5 * .062; P.push([xAt(z, y) + .001, y, z]); } d.tube(P, .0035, '#6d767d', { seg: 50 }); } // 油箱蓋，左後，跟天線同一邊
    for (const s of [-1, 1]) {
      for (const [z0, y0, y1] of [[.62, .2, .69], [-.15, .2, .7], [-.8, .5, .71]]) d.tube(Array.from({ length: 13 }, (_, i) => { const y = lerp(y0, y1, i / 12), z = z0 - (z0 < -.7 ? .1 * (i / 12) ** 2 : 0); return [s * (xAt(z, y) + .0005), y, z]; }), .0042, '#6d767d', { seg: 14 }); // 門縫
      d.tube(Array.from({ length: 9 }, (_, i) => { const z = lerp(.72, -.68, i / 8); return [s * (xAt(z, .33) - .004), .33, z]; }), .02, '#9aa5ae', { seg: 16 }).tube(Array.from({ length: 9 }, (_, i) => { const z = lerp(.72, -.68, i / 8); return [s * (xAt(z, .312) + .002), .309, z]; }), .006, '#5d666d', { seg: 16 }); // 側邊飾條
      d.tube(Array.from({ length: 25 }, (_, i) => { const z = lerp(.98, -1.42, i / 24); return [s * (xAt(z, .662) + .0008), .662, z]; }), .0032, '#7f8990', { seg: 50 }); // 腰線
      d.add(sideGlass([[.645, .722], [.275, .998], [-.13, 1.034], [-.5, 1.004], [-.735, .872], [-.925, .752], [-.925, .722]], s, .0025), '#17191b'); // 窗框黑膠條
      d.box(.08, .1, .014, '#98a2ab', { x: s * .6, y: .14, z: -1.262, r: .005 });
      for (const z of [0, -.62]) d.box(.02, .024, .12, '#8b949b', { x: s * (xAt(z, .62) + .004), y: .62, z, r: .008 });
      for (const z of [1.02, -.98]) d.cyl(.272, .272, .05, '#1b1b1c', { x: s * .632, y: .24, z, rz: Math.PI / 2, n: 36 }).tor(.279, .011, '#9ca6ae', { x: s * .655, y: .24, z, ry: Math.PI / 2, arc: Math.PI }); // 輪拱
      d.box(.09, .11, .014, '#1d1e20', { x: s * .6, y: .135, z: .735, r: .005 });              // 擋泥板
      d.sph(.012, '#17181a', { x: s * .17, y: topY(.17, .97) + .004, z: .97, sy: .7 });         // 噴水頭
      d.tube(Array.from({ length: 16 }, (_, i) => { const t = i / 15, z = lerp(1.48, .82, t), x = .45 + .1 * Math.pow(t, .7); return [s * x, topY(x, z) + .0045, z - sweep(x, z)]; }), .0042, '#4d565d', { seg: 40 }); // 引擎蓋縫
      d.tube([[s * .02, .742, .845], [s * .26 + .02, .756, .822], [s * .46, .752, .79]].map(([x, y, z]) => [x, y, z]), .007, '#15171a', { seg: 10 }); // 雨刷
    }
    d.tube(Array.from({ length: 15 }, (_, i) => nose(lerp(-.66, .66, i / 14), .388, .001)), .0035, '#6d767d', { seg: 40 }); // 保桿腰線
    { const W = Array.from({ length: 13 }, (_, i) => { const u = i / 6 - 1; return [u * .525, .714, .826 + .06 * (1 - u * u)]; }); d.tube(W, .013, '#1a1c1e', { seg: 30 }); d.tube([[-.525, .714, .826], [-.43, 1.024, .34]], .009, '#1a1c1e', { seg: 4 }).tube([[.525, .714, .826], [.43, 1.024, .34]], .009, '#1a1c1e', { seg: 4 }); } // 前擋膠條
    d.add(screen(-1.098, .745, .518, -.622, 1.029, .441, .05, false, .003), '#17191b'); // 後擋膠條
    { const n = 10, m = 10, pos = [], idx = []; for (let i = 0; i <= n; i++) for (let j = 0; j <= m; j++) { const x = lerp(-.29, .29, i / n), z = lerp(-.3, .17, j / m), e = Math.min(i, n - i, j, m - j); pos.push(x, roofY(x, z) + (e ? .017 : .002), z); } for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * (m + 1) + j, b = a + m + 1; idx.push(a, a + 1, b, b, a + 1, b + 1); } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); this.sunroof = this.mesh(g, this.glass); }
    this.trim = this.mesh(d.build().solid, this.dark);
    const m = new Kit();
    const CH = '#e4e8ea', bar = (y, w, r, off, n = 24) => m.tube(Array.from({ length: n + 1 }, (_, i) => nose(lerp(-w, w, i / n), y, off)), r, CH, { seg: n * 2 });
    bar(.476, .24, .0052, .012); bar(.5, .25, .0052, .012); bar(.524, .26, .0052, .012); bar(.552, .28, .0065, .006); bar(.448, .238, .0065, .006); // 三條橫柵和上下框
    for (const s of [-1, 1]) { const o = (a, b) => s > 0 ? [a, b] : [-b, -a]; m.add(panel((t, v) => { const [p, q] = o(lerp(.236, .272, v), lerp(.262, .29, v)); return [lerp(p, q, t), lerp(.444, .556, v)]; }, .009, 4, 5), CH); } // 兩側往外張的鍍鉻
    { const [, y, z] = nose(0, .5, .02); m.tor(.034, .0055, '#f2f4f5', { y, z, sx: 1.3, sy: .9 }).sph(.03, '#8d959a', { y, z: z - .004, sx: 1.3, sy: .9, sz: .25 }); } // 廠徽的位置，只留橢圓
    for (const y of [.274, .298]) m.tube(Array.from({ length: 21 }, (_, i) => nose(lerp(-.32, .32, i / 20), y, .006)), .0075, SIL, { seg: 40 });
    for (const s of [-1, 1]) m.box(.15, .1, .1, SIL, { x: s * .7, y: .765, z: .57, r: .045 }).box(.12, .035, .06, SIL, { x: s * .61, y: .74, z: .565, r: .015 });
    this.bright = this.mesh(m.build().solid, this.chrome);
    // 大燈、方向燈、尾燈
    const lampG = s => { const o = (a, b) => s > 0 ? [a, b] : [-b, -a], [p, q] = o(.3, .478), [u, v] = o(.49, .632), top = x => .553 + .006 * Math.min(1, (Math.abs(x) - .3) / .2); return T.mergeGeometries([panel((t, k) => { const x = lerp(p, q, t); return [x, lerp(.452, top(x), k)]; }, .011, 44, 5, .0034), panel((t, k) => { const x = lerp(u, v, t); return [x, lerp(.452, top(x), k)]; }, .011, 32, 5, .003)]); };
    this.headlights = [-1, 1].map(s => this.mesh(lampG(s), new T.MeshStandardMaterial({ color: '#8f9a9f', roughness: .16, metalness: .6, envMap: this.glass.envMap, envMapIntensity: .75, emissive: '#fff0c8', emissiveIntensity: 0 }), 'headlight'));
    const am = new Kit(); for (const s of [-1, 1]) { const o = (a, b) => s > 0 ? [a, b] : [-b, -a], [p, q] = o(.636, .668), [u, v] = o(.375, .565); am.add(panel((t, k) => [lerp(p, q, t), lerp(.454, .556, k)], .011, 6, 4), '#e8852b').add(panel((t, k) => [lerp(u, v, t), lerp(.258, .322, k)], .008, 14, 4), '#c65f2a'); }
    this.mesh(am.build().solid, this.dark);
    this.taillights = [-1, 1].map(s => { const W = (f, n) => panel((t, v) => { const [x, y] = f(s > 0 ? t : 1 - t, v); return [x * s, y]; }, .009, n, 5, 0, tail); return this.mesh(T.mergeGeometries([W((t, v) => LAMP(t, v, .405, .728), 22), W((t, v) => [lerp(.19, .384, t), lerp(.478, .626, v)], 10)]), this.tail, 'taillight'); });
    // 電動天線：左後葉子板、後擋下角旁邊，發動就升、熄火只剩一小截頭（照本尊的照片）
    this.ant = new T.Group(); { const x = .535, z = -1.13, k = new Kit(); k.cyl(.017, .024, .02, '#1b1c1e', { y: .006, n: 14 }).cyl(.009, .012, .016, '#c9ced2', { y: .022, n: 12 }).sph(.009, '#c9ced2', { y: .032 }); this.mesh(k.build().solid, this.chrome, null, this.ant); this.rod = new T.Group(); const r = new Kit(); r.cyl(.0066, .0066, .17, '#dfe3e6', { y: .085, n: 8 }).cyl(.0048, .0048, .17, '#dfe3e6', { y: .25, n: 8 }).cyl(.0032, .0032, .16, '#dfe3e6', { y: .41, n: 8 }).sph(.009, '#dfe3e6', { y: .495 }); this.mesh(r.build().solid, this.chrome, null, this.rod); this.ant.add(this.rod); this.ant.position.set(x, topY(x, z) - .002, z); this.ant.rotation.set(-.22, 0, -.08); this.body.add(this.ant); }
    // 車牌
    const pm = this.plateM = new T.MeshStandardMaterial({ roughness: .6 }); this.plate();
    this.plates = [[nose(0, .335, .012)[2], 0], [tail(0, .552, .008)[2], Math.PI]].map(([z, r]) => { const o = this.mesh(new T.PlaneGeometry(.252, .118), pm); o.position.set(0, z > 0 ? .335 : .552, z); o.rotation.y = r; return o; });
    // 輪子
    const w = new Kit(); w.lathe([[.1, -.085], [.21, -.09], [.232, -.07], [.236, 0], [.232, .07], [.21, .09], [.1, .085]], '#26272a', { rz: Math.PI / 2 });
    const wd = w.build().solid, r = new Kit(), fin = new T.BoxGeometry(.022, .058, .021); r.cyl(.16, .16, .15, '#5a6166', { rz: Math.PI / 2, n: 36 });
    for (const s of [-1, 1]) { r.tor(.152, .012, '#dfe3e6', { x: s * .08, ry: Math.PI / 2 }).cyl(.092, .1, .02, '#d3d8dc', { x: s * .08, rz: -s * Math.PI / 2, n: 36 }).cyl(.03, .034, .02, '#eceff1', { x: s * .092, rz: -s * Math.PI / 2 }); for (let i = 0; i < 20; i++) { const a = i * Math.PI / 10; r.add(fin, '#dfe3e6', { x: s * .08, y: Math.cos(a) * .122, z: Math.sin(a) * .122, rx: a }); } for (let i = 0; i < 5; i++) { const a = i * Math.PI * .4; r.cyl(.0085, .0085, .02, '#6b7277', { x: s * .092, y: Math.cos(a) * .052, z: Math.sin(a) * .052, rz: Math.PI / 2, n: 6 }); } } // 二十片短葉片、五顆螺帽
    const rm = r.build().solid;
    this.wheels = [[.575, 1.02], [-.575, 1.02], [.575, -.98], [-.575, -.98]].map(([x, z]) => { const g = new T.Group(), s = new T.Group(); g.position.set(x, .236, z); this.mesh(wd, this.dark, 'tire', s); this.mesh(rm, this.chrome, 'tire', s); g.add(s); g.spin = s; this.group.add(g); return g; });
  }
  plate() { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 180; const c = cv.getContext('2d'); c.fillStyle = '#f6f5f0'; c.fillRect(0, 0, 384, 180);  c.fillStyle = '#6d6a64'; for (const x of [84, 300]) { c.beginPath(); c.arc(x, 24, 9, 0, 7); c.fill(); } this.plateM.map?.dispose(); this.plateM.map = new T.CanvasTexture(cv); this.plateM.map.colorSpace = T.SRGBColorSpace; this.plateM.map.anisotropy = 4; this.plateM.needsUpdate = true; }
  buildGuts() {
    this.partMeshes = {}; const G = (name, fn) => { const k = new Kit(); fn(k); const b = k.build(); const g = new T.Group(); for (const L of ['solid', 'glow', 'glass']) if (b[L]) { const o = new T.Mesh(b[L], L === 'solid' ? new T.MeshStandardMaterial({ vertexColors: true, roughness: .5, metalness: .15, emissive: '#000000' }) : mats[L]); o.userData.part = name; o.castShadow = true; g.add(o); } this.guts.add(g); this.partMeshes[name] = g; };
    G('engine', k => { k.box(.62, .26, .3, '#8b9196', { x: .06, y: .38, z: 1.0, r: .03 }).box(.6, .1, .26, '#6a7075', { x: .06, y: .55, z: .98, r: .03 }).box(.56, .05, .2, '#2f3a44', { x: .06, y: .615, z: .98, r: .02 }); for (let i = 0; i < 4; i++) k.cyl(.022, .022, .05, '#d9643a', { x: -.12 + i * .12, y: .65, z: .98 }).tube([[-.12 + i * .12, .55, 1.12], [-.12 + i * .12, .6, 1.2], [-.1 + i * .1, .5, 1.24]], .022, '#a5abb0', { seg: 8 }); k.cyl(.045, .045, .42, '#a5abb0', { x: .05, y: .5, z: 1.25, rz: Math.PI / 2 }).box(.3, .16, .26, '#777d82', { x: -.4, y: .32, z: 1.0, r: .06 }); });
    G('belt', k => { k.box(.05, .34, .28, '#26282a', { x: .4, y: .46, z: 1.0, r: .05 }).cyl(.07, .07, .04, '#c9ced1', { x: .43, y: .36, z: .94, rz: Math.PI / 2 }).cyl(.05, .05, .04, '#c9ced1', { x: .43, y: .54, z: 1.06, rz: Math.PI / 2 }).tor(.1, .012, '#d8a23c', { x: .44, y: .46, z: 1.0, ry: Math.PI / 2, sy: 1.35 }); });
    G('oil', k => k.box(.46, .1, .26, '#c98b2f', { x: .06, y: .22, z: 1.0, r: .03 }).cyl(.05, .05, .12, '#e06a2e', { x: .2, y: .28, z: 1.2, rx: Math.PI / 2 }));
    G('radiator', k => { k.box(.78, .32, .05, '#5b6469', { y: .42, z: 1.43, r: .015 }).box(.8, .05, .07, '#23262a', { y: .6, z: 1.43, r: .02 }); for (let i = 0; i < 14; i++) k.box(.012, .3, .056, '#9aa3a8', { x: -.36 + i * .055, y: .42, z: 1.43, r: .004 }); k.cyl(.035, .035, .03, '#d7dadd', { x: .26, y: .64, z: 1.43 }).tube([[.3, .56, 1.4], [.38, .58, 1.28], [.3, .56, 1.12]], .026, '#2a2c2e', { seg: 10 }); });
    G('airbox', k => k.box(.2, .16, .2, '#33373b', { x: -.42, y: .56, z: 1.22, r: .03 }).box(.18, .03, .18, '#e8d9a8', { x: -.42, y: .57, z: 1.22, r: .01 }).tube([[-.34, .58, 1.16], [-.24, .62, 1.12], [-.14, .58, 1.18]], .035, '#24272a', { seg: 10 }));
    G('battery', k => k.box(.2, .15, .15, '#22262b', { x: .44, y: .55, z: 1.26, r: .02 }).cyl(.014, .014, .04, '#c94434', { x: .38, y: .64, z: 1.26 }).cyl(.014, .014, .04, '#cfd3d6', { x: .5, y: .64, z: 1.26 }));
    G('steering', k => k.cyl(.035, .035, .74, '#d35f3a', { y: .28, z: .76, rz: Math.PI / 2 }).cyl(.05, .05, .16, '#d35f3a', { x: .2, y: .28, z: .76, rz: Math.PI / 2 }).cyl(.014, .014, .36, '#c9ced1', { x: .46, y: .27, z: .82, rz: Math.PI / 2, ry: -.3 }).cyl(.014, .014, .36, '#c9ced1', { x: -.46, y: .27, z: .82, rz: Math.PI / 2, ry: .3 }).cyl(.014, .014, .55, '#9aa1a5', { x: .27, y: .5, z: .6, rx: -.75 }).tor(.12, .014, '#26282a', { x: .27, y: .72, z: .36, rx: -.35 }).cyl(.016, .016, .22, '#26282a', { x: .27, y: .72, z: .36, rz: Math.PI / 2 }).tube([[.2, .32, .76], [.36, .46, .86], [.42, .5, 1.02]], .014, '#e8b04a', { seg: 12 }));
    G('axle', k => k.cyl(.02, .02, 1.0, '#8d959a', { y: .24, z: 1.02, rz: Math.PI / 2 }).cyl(.045, .03, .09, '#26282a', { x: .38, y: .24, z: 1.02, rz: Math.PI / 2 }).cyl(.03, .045, .09, '#26282a', { x: -.38, y: .24, z: 1.02, rz: Math.PI / 2 }));
    G('brake', k => { for (const s of [-1, 1]) k.cyl(.125, .125, .025, '#cfd4d7', { x: s * .5, y: .236, z: 1.02, rz: Math.PI / 2, n: 32 }).box(.06, .12, .07, '#c23a2c', { x: s * .5, y: .27, z: 1.13, r: .02 }).cyl(.1, .1, .04, '#7d8489', { x: s * .5, y: .236, z: -.98, rz: Math.PI / 2 }); });
    G('shock', k => { for (const z of [1.02, -.98]) for (const s of [-1, 1]) { k.cyl(.018, .018, .4, '#d9dde0', { x: s * .43, y: .5, z }); for (let i = 0; i < 6; i++) k.tor(.05, .011, '#3f7fb0', { x: s * .43, y: .4 + i * .045, z, rx: Math.PI / 2 }); } });
    G('exhaust', k => k.tube([[-.1, .3, .84], [-.12, .17, .6], [-.12, .16, 0], [-.18, .17, -.7], [-.34, .2, -1.05]], .024, '#a89c8c', { seg: 40 }).cap(.05, .2, '#8d8375', { x: -.12, y: .165, z: .3, rx: Math.PI / 2 }).cap(.075, .22, '#b8ad9d', { x: -.36, y: .21, z: -1.28, rz: Math.PI / 2 }).cyl(.026, .026, .16, '#d7cdbf', { x: -.42, y: .2, z: -1.54, rx: Math.PI / 2 }));
    G('tank', k => k.box(.74, .17, .42, '#d9b98a', { y: .27, z: -.5, r: .05, layer: 'glass' }));
    this.fuelMat = new T.MeshStandardMaterial({ color: '#f0a63a', emissive: '#c26a10', emissiveIntensity: .35, roughness: .3 });
    this.fuelMesh = new T.Mesh(new T.RoundedBoxGeometry(.7, .14, .38, 2, .03), this.fuelMat); this.fuelMesh.userData.part = 'tank'; this.partMeshes.tank.add(this.fuelMesh); this.setFuel(1);
    G('seat', k => { for (const [x, z] of [[.27, 0], [-.27, 0]]) k.box(.3, .12, .32, '#8a7b69', { x, y: .4, z, r: .04 }).box(.28, .36, .1, '#8a7b69', { x, y: .62, z: z - .18, rx: -.18, r: .04 }).box(.16, .1, .07, '#8a7b69', { x, y: .85, z: z - .22, r: .03 }); k.box(.9, .12, .3, '#7d6f5e', { y: .42, z: -.62, r: .04 }).box(.9, .32, .1, '#7d6f5e', { y: .6, z: -.8, rx: -.2, r: .04 }); });
    G('sub', k => k.box(.4, .32, .3, '#2a2c30', { x: .22, y: .43, z: -1.24, r: .02 }).cyl(.12, .12, .03, '#111', { x: .22, y: .43, z: -1.08, rx: Math.PI / 2 }).tor(.12, .015, '#8d959a', { x: .22, y: .43, z: -1.07 }).sph(.05, '#c9ced1', { x: .22, y: .43, z: -1.07, sz: .4 }));
  }
  antenna(t) { this.rod.position.y = -.48 * (1 - t); this.rod.visible = t > .02; }
  setFuel(f) { const h = .14 * Math.max(.04, f); this.fuelMesh.scale.y = h / .14; this.fuelMesh.position.set(0, .2 + h / 2, -.5); }
  // 0＝平常，1＝透視
  setXray(t) {
    this.x = t; this.guts.visible = t > .01; const o = 1 - t * .87;
    for (const m of [this.paint, this.glass]) { m.transparent = t > .01; m.opacity = m === this.glass ? 1 - t * .9 : o; m.depthWrite = t < .5; m.needsUpdate = m._t !== m.transparent; m._t = m.transparent; }
    for (const m of [this.dark, this.chrome]) { m.transparent = t > .01; m.opacity = 1 - t * .72; m.needsUpdate = m._t !== m.transparent; m._t = m.transparent; }
    this.shell.castShadow = true;
  }
  highlight(name) { for (const k in this.partMeshes) this.partMeshes[k].traverse(o => { if (o.isMesh && o.material.emissive && o.material !== this.fuelMat) { o.material.emissive.set(k === name ? '#7a3b10' : '#000000'); } }); }
  night(n) { this.headlights.forEach(h => { h.material.emissiveIntensity = n * 2.2; }); this.tail.emissiveIntensity = .06 + n * 1.4; }
  roll(d) { for (const w of this.wheels) w.spin.rotation.x += d / .236; }
  steer(a) { this.wheels[0].rotation.y = this.wheels[1].rotation.y = a; }
}
