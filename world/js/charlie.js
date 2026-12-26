// 查理：1997 年的銀色 Corona Exsior。車頭朝 +z。形狀照主編 2026-12-26 拍的十四張照片（引擎室在 charlie-bay.js，打開引擎蓋那一刻才讀）。
import * as T from '../vendor/three.js';
import { Kit, mats } from './kit.js';

// ── 車身的形狀：一個函數 F(x, y, z)，小於 0 是車裡面。尺寸是從主編 2026-12-26 拍的七張照片量出來的（軸距當 2，一單位約 1.29 公尺）──
const { abs, max, min, sqrt, hypot, PI, sin, cos, sign } = Math;
const lerp = (a, b, t) => a + (b - a) * t, c01 = t => t < 0 ? 0 : t > 1 ? 1 : t, ss = (a, b, x) => { const t = c01((x - a) / (b - a)); return t * t * (3 - 2 * t); };
const smax = (a, b, k) => { const h = k - abs(a - b); return h > 0 ? max(a, b) + h * h / (4 * k) : max(a, b); }, smin = (a, b, k) => -smax(-a, -b, k);
const curve = P => { // 順順的線（單調三次），不會在點與點之間起伏
  const n = P.length, d = [], m = []; for (let i = 0; i < n - 1; i++) d.push((P[i + 1][1] - P[i][1]) / (P[i + 1][0] - P[i][0]));
  for (let i = 0; i < n; i++) m.push(i === 0 ? d[0] : i === n - 1 ? d[n - 2] : d[i - 1] * d[i] <= 0 ? 0 : 2 * d[i - 1] * d[i] / (d[i - 1] + d[i]));
  return x => { if (x <= P[0][0]) return P[0][1]; if (x >= P[n - 1][0]) return P[n - 1][1]; let i = 0; while (x > P[i + 1][0]) i++; const h = P[i + 1][0] - P[i][0], t = (x - P[i][0]) / h, t2 = t * t, t3 = t2 * t; return (2 * t3 - 3 * t2 + 1) * P[i][1] + (t3 - 2 * t2 + t) * h * m[i] + (3 * t2 - 2 * t3) * P[i + 1][1] + (t3 - t2) * h * m[i + 1]; };
};
const deckC = curve([[-1.8, .66], [-1.74, .735], [-1.69, .793], [-1.6, .822], [-1.42, .833], [-1.2, .828], [-.9, .795], [0, .745], [.72, .733], [.93, .69], [1.2, .625], [1.42, .558], [1.58, .5], [1.7, .45]]);
const crown = curve([[-1.7, .1], [-1.2, .16], [.7, .13], [1.2, .07], [1.6, .025]]);
const bulge = (x, z) => .011 * ss(.76, .95, z) * (1 - ss(1.5, 1.6, z)) * (1 - ss(-.03, .03, x - lerp(.43, .285, c01((z - .8) / .77)))); // 引擎蓋中間那塊高台
const top = (x, z) => deckC(z) - crown(z) * x * x + bulge(x, z);
const creaseY = curve([[-1.75, .765], [-1.5, .745], [-1.13, .72], [-.886, .702], [-.48, .676], [-.157, .656], [.4, .64], [.9, .634], [1.144, .606], [1.3, .572], [1.45, .536]]); // 側面那條腰線
const plan = curve([[-1.75, .9], [-1.55, .955], [-1.3, .985], [-.9, 1], [.7, 1], [1.02, .993], [1.17, .975], [1.32, .945], [1.5, .9]]);
const side = (y, z) => (.655 - (y > .5 ? .83 : .32) * (y - .5) ** 2 - .006 * ss(-.012, .012, y - creaseY(z)) * ss(1.45, 1.1, z) * ss(-1.62, -1.3, z)) * plan(z);
const noseU = (x, y) => 1.622 - .3 * x * x - 8 * max(0, x - .46) ** 2 - .36 * max(0, y - .42);
const tailU = (x, y) => -(1.712 - .22 * x * x - 5.5 * max(0, x - .47) ** 2 - 1.1 * max(0, y - .74) - .1 * abs(y - .62));
const profF = curve([[.165, -.07], [.185, -.045], [.205, -.03], [.23, -.015], [.26, -.006], [.335, -.004], [.36, 0], [.372, .006], [.385, .002], [.405, -.02], [.42, -.052], [.434, -.12]]);
const profR = curve([[.255, -.08], [.275, -.035], [.305, -.012], [.43, 0], [.452, .008], [.47, .003], [.492, -.025], [.508, -.06], [.522, -.13]]);
const bumpF = (x, y, z) => smax(smax(z - (1.699 - .35 * x * x - 8.5 * max(0, x - .47) ** 2 + profF(y)), x - (.632 - .012 * ss(1.15, 1.45, z) + profF(y) * .45), .06), max(y - .43, .172 + .034 * ss(.62, .46, x) - y, .95 - z), .006);
const bumpR = (x, y, z) => smax(smax(-z - (1.792 - .3 * x * x - 7 * max(0, x - .46) ** 2 + profR(y)), x - (.655 - .012 * ss(-1.25, -1.6, z) + profR(y) * .4), .07), max(y - .518, .262 - y, z + .95), .006);
const cabTop = (x, z) => { const zw = z + .56 * x * x, zr = z - .31 * x * x, ws = .705 + .565 * (.86 - zw) - .06 * max(0, .86 - zw) ** 2, rg = .833 + .43 * (zr + 1.33) - .05 * max(0, zr + 1.33) ** 2 - 6 * max(0, -1.35 - z) ** 2, rf = 1.076 - .12 * x * x - (z > -.25 ? .29 : .13) * (z + .25) ** 2; return smin(smin(ws, rf, .05), rg, .06); };
const cabSide = (y, z) => .608 - .56 * max(0, y - .74) - .35 * max(0, y - .9) ** 2 - .11 * max(0, z - .05) ** 2 - .16 * max(0, -.75 - z) ** 2;
const F = (x, y, z) => { x = abs(x);
  let a = smax((y - top(x, z)) * .97, x - side(y, z), .1); a = smax(a, z - noseU(x, y), .03); a = smax(a, tailU(x, y) - z, .045); a = smax(a, .14 + .1 * ss(1.28, 1.5, z) - y, .03);
  if (y > .6 && z < 1 && z > -1.7) { const c = smax((y - cabTop(x, z)) * .88, (x - cabSide(y, z)) * .87, .07); a = smin(a, c, max(.0005, lerp(.014, .12, ss(-.8, -1.1, z) * ss(-1.6, -1.3, z) * ss(.25, .5, x + .1)) * ss(.6, .7, y))); }
  if (y < .56) { if (z > .95) a = smin(a, bumpF(x, y, z), .004); else if (z < -.95) a = smin(a, bumpR(x, y, z), .004); }
  return a; };
const nrmAt = (x, y, z, e = .003) => { const a = F(x + e, y, z) - F(x - e, y, z), b = F(x, y + e, z) - F(x, y - e, z), c = F(x, y, z + e) - F(x, y, z - e), l = hypot(a, b, c) || 1; return [a / l, b / l, c / l]; };
const hit = (ox, oy, oz, dx, dy, dz, t1) => { let a = 0, b = t1, fa = F(ox, oy, oz), fb = F(ox + dx * b, oy + dy * b, oz + dz * b), s = 0, t = b; if (fa > 0) return 0; if (fb < 0) return b; for (let i = 0; i < 14; i++) { t = (a * fb - b * fa) / (fb - fa); const f = F(ox + dx * t, oy + dy * t, oz + dz * t); if (abs(f) < 1e-5) break; if (f > 0) { b = t; fb = f; if (s === 1) fa /= 2; s = 1; } else { a = t; fa = f; if (s === -1) fb /= 2; s = -1; } } return t; };
// 把畫在平面上的東西貼到車上：side（z, y）、top（x, z）、nose（從車頭正中往外轉的角度, y）、tail
const ON = { side: s => (z, y) => [s * hit(0, y, z, 1, 0, 0, .8), y, z], top: (x, z) => [x, .4 + hit(x, .4, z, 0, 1, 0, .8), z], nose: (a, y) => { const t = hit(0, y, 1, sin(abs(a)), 0, cos(a), .9); return [sin(a) * t, y, 1 + cos(a) * t]; }, tail: (a, y) => { const t = hit(0, y, -1, sin(abs(a)), 0, -cos(a), .95); return [sin(a) * t, y, -1 - cos(a) * t]; } };
// 車殼的格子：每一站是從車子中線往外的一道切面，頭尾繞半圈。側面照高度切（保桿、車燈的線才會直），上面照平面切。左右對稱，只算一半
const ZA = 1.12, LF = [.168, .18, .195, .208, .222, .25, .3, .342, .36, .371, .379, .39, .403, .416, .4255, .4325], LR = [.258, .264, .274, .29, .315, .36, .41, .436, .449, .457, .466, .478, .492, .505, .5135, .5205], NU = 20, NT = 13, NJ = 16 + NU + NT;
const ARCH = [[1.02, .22, .285], [-.975, .22, .284]], archIn = (z, y) => { for (const [c, h, r] of ARCH) { const d = y > h ? hypot(z - c, y - h) : abs(z - c); if (d < r) return [c, h, r, d]; } return null; };
const half = P => [...P.map(([x, z]) => [-x, z]).reverse(), ...P.slice(P[0][0] === 0 ? 1 : 0)]; // 右半邊畫好，左邊照樣
const HOOD = { side: curve([[.73, .516], [.85, .524], [.97, .521], [1.17, .513], [1.33, .5], [1.5, .481]]), rear: x => .874 - .1 * (x / .5) ** 2 - .024 * (x / .516) ** 6, front: x => 1.59 - .16 * x * x - .053 * ss(.25, .48, abs(x)) };
const hoodIn = (x, z) => { x = abs(x); return z > HOOD.rear(min(x, .516)) && z < HOOD.front(min(x, .481)) && x < HOOD.side(z); };
function stations() { const S = [], nf = 24, nr = 22, nm = 46; for (let i = 0; i <= nr; i++) S.push([-ZA, -PI / 2 * (1 - i / nr)]); for (let i = 1; i <= nm; i++) { const z = lerp(-ZA, ZA, i / nm); if (z > .42 && z < .9) S.push([z - ZA * 4 / 3 / nm, 0], [z - ZA * 2 / 3 / nm, 0]); S.push([z, 0]); } for (let i = 1; i <= nf; i++) S.push([ZA, PI / 2 * i / nf]); return S; }
const inside = (P, x, y) => { let c = false; for (let i = 0, j = P.length - 1; i < P.length; j = i++) { const [a, b] = P[i], [d, e] = P[j]; if (b > y !== e > y && x < (d - a) * (y - b) / (e - b) + a) c = !c; } return c; };
function shell(PANES) { // PANES：玻璃底下不用車殼
  const pos = [], top = [], S = stations();
  for (const [z0, f] of S) { const c = abs(f) === PI / 2 ? 0 : cos(f), s = sin(f), r = y => hit(0, y, z0, c, 0, s, 1), h = d => .4 + hit(c * d, .4, z0 + s * d, 0, 1, 0, .8), P = d => z0 + s * d, k = ss(-1.2, -.75, z0);
    const hc = h(.02), ri = r(min(.45, hc - .1)) - .16, q = hit(c * ri, hc - .16, P(ri), c * .62, .785, s * .62, .5), yS = hc - .16 + .785 * q; // 肩膀：從裡面往外上方 45 度找到的那一點，下面照高度、上面照平面
    let d = 0; for (let j = 0; j < 16 + NU; j++) { const a = lerp(LR[min(j, 15)], LF[min(j, 15)], k), y = j < 16 ? a : lerp(a, yS, (j - 15) / NU); d = r(y); pos.push(c * d, y, P(d)); top.push(0); }
    for (let j = 1; j <= NT; j++) { const e = d * (1 - j / NT); pos.push(c * e, h(e), P(e)); top.push(1); } }
  const n = pos.length / 3, tag = new Array(n), idx = [], move = new Map();
  for (let i = 0; i < n; i++) { const x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; tag[i] = !top[i] && x > .4 && archIn(z, y) ? 1 : y > .486 && z > .6 && (top[i] || y > .6 || z > 1.3 && x < .47) && hoodIn(x, z) ? 2 : y > .73 && (top[i] ? inside(PANES[0], x, z) || inside(PANES[1], x, z) : inside(PANES[2], z, y)) ? 3 : 0; }
  const tri = (a, b, c) => { const T3 = [a, b, c], t = T3.map(i => tag[i]), m = max(...t); if (m) { if (t.every(q => q === m)) return; if (m === 3) { idx.push(a, b, c); return; } if (m === 1 && T3.some(i => pos[i * 3] < .3)) return; T3.forEach((i, k) => { if (t[k] === m) move.set(i, m); }); } idx.push(a, b, c); };
  for (let i = 0; i < S.length - 1; i++) for (let j = 0; j < NJ - 1; j++) { const a = i * NJ + j, b = a + 1, e = a + NJ, g = e + 1; tri(a, b, e); tri(e, b, g); }
  for (const [i, m] of move) { let x = pos[i * 3], y = pos[i * 3 + 1], z = pos[i * 3 + 2]; // 洞的邊：把點挪到線上，邊才會圓
    if (m === 1) { const [c, h, r, d] = archIn(z, y); if (y > h) { z = c + (z - c) * r / d; y = h + (y - h) * r / d; } else z = c + sign(z - c) * r; x = hit(0, y, z, 1, 0, 0, .8); }
    else { const a = [abs(HOOD.side(z) - x), abs(z - HOOD.rear(x)), abs(HOOD.front(x) - z)], k = a.indexOf(min(...a)); if (k === 0) x = HOOD.side(z); else z = k === 1 ? HOOD.rear(x) : HOOD.front(x); y = .4 + hit(x, .4, z, 0, 1, 0, .8); }
    pos[i * 3] = x; pos[i * 3 + 1] = y; pos[i * 3 + 2] = z; }
  return { pos, idx };
}
// ── 把東西做在車身上的工具 ──
const tC = new T.Color(), rgb = c => { tC.set(c); return [tC.r, tC.g, tC.b]; };
const line = (P, n, closed) => { const c = new T.CatmullRomCurve3(P.map(p => new T.Vector3(p[0], p[1], p[2] || 0)), !!closed, 'centripetal'), o = []; for (let i = 0; i < (closed ? n : n + 1); i++) { const v = c.getPoint(i / n); o.push([v.x, v.y, v.z]); } return o; };
class Skin { // 每一面都貼著車身，法線直接用車身的，所以反光是連著的
  constructor(e = .003) { this.e = e; this.p = []; this.n = []; this.c = []; this.i = []; }
  v(p, n, c) { this.p.push(...p); this.n.push(...n); this.c.push(...c); return this.p.length / 3 - 1; }
  tri(a, b, c) { const P = this.p, N = this.n, A = a * 3, B = b * 3, C = c * 3, ux = P[B] - P[A], uy = P[B + 1] - P[A + 1], uz = P[B + 2] - P[A + 2], vx = P[C] - P[A], vy = P[C + 1] - P[A + 1], vz = P[C + 2] - P[A + 2]; if ((uy * vz - uz * vy) * N[A] + (uz * vx - ux * vz) * N[A + 1] + (ux * vy - uy * vx) * N[A + 2] < 0) this.i.push(a, c, b); else this.i.push(a, b, c); }
  at(sp, a, b, off, col, tilt = 0) { const p = sp(a, b), n = nrmAt(...p, this.e); let m = n; if (tilt) { m = [n[0] + n[2] * tilt, n[1], n[2] - n[0] * tilt]; const l = hypot(...m); m = m.map(q => q / l); } return this.v([p[0] + n[0] * off, p[1] + n[1] * off, p[2] + n[2] * off], m, col); }
  grid(sp, nu, nv, f, off, col, tilt) { const o = this.p.length / 3, c0 = typeof col === 'string' ? rgb(col) : 0; for (let i = 0; i <= nu; i++) for (let j = 0; j <= nv; j++) { const u = i / nu, v = j / nv, [a, b] = f(u, v); this.at(sp, a, b, typeof off === 'function' ? off(u, v) : off, c0 || rgb(col(u, v)), tilt ? tilt(i, j) : 0); } for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) { const a = o + i * (nv + 1) + j, b = a + nv + 1; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1); } return this; }
  fill(sp, P, off, col, { n = 48, rings = 3, up = 0, sharp } = {}) { const L = sharp ? P : line(P, n, true), m = L.length, c = rgb(col); let ca = 0, cb = 0; L.forEach(p => { ca += p[0] / m; cb += p[1] / m; }); const o = this.p.length / 3; for (let r = 0; r < rings; r++) { const k = 1 - r / rings; for (const p of L) this.at(sp, ca + (p[0] - ca) * k, cb + (p[1] - cb) * k, off + (r ? up : 0), c); } const e = this.at(sp, ca, cb, off + up, c); for (let r = 0; r < rings; r++) for (let j = 0; j < m; j++) { const a = o + r * m + j, b = o + r * m + (j + 1) % m; if (r < rings - 1) { this.tri(a, b, a + m); this.tri(b, b + m, a + m); } else this.tri(a, b, e); } return this; }
  // 一條線：w 寬、off 浮多高；bead 是鼓起來的高度（飾條、鍍鉻條），沒給就是平的縫
  rib(sp, P, w, off, col, { n = 24, closed, bead = 0, raw } = {}) { const L = (raw ? P : line(P, n, closed)).map(p => sp ? sp(p[0], p[1]) : p), m = L.length, c = rgb(col), o = this.p.length / 3, K = bead ? [[-1, 0, -.9], [-.5, .8, -.45], [.5, .8, .45], [1, 0, .9]] : [[-1, 0, 0], [1, 0, 0]], q = K.length; for (let i = 0; i < m; i++) { const A = L[closed ? (i + m - 1) % m : max(0, i - 1)], B = L[closed ? (i + 1) % m : min(m - 1, i + 1)], p = L[i], N = nrmAt(...p), t = [B[0] - A[0], B[1] - A[1], B[2] - A[2]], s = [t[1] * N[2] - t[2] * N[1], t[2] * N[0] - t[0] * N[2], t[0] * N[1] - t[1] * N[0]], l = hypot(...s) || 1; for (const [k, h, e] of K) { const nn = [0, 1, 2].map(j => N[j] + s[j] / l * e), ln = hypot(...nn); this.v([0, 1, 2].map(j => p[j] + s[j] / l * k * w / 2 + N[j] * (off + h * bead)), nn.map(j => j / ln), c); } } for (let i = 0; i < (closed ? m : m - 1); i++) for (let j = 0; j < q - 1; j++) { const a = o + i * q + j, b = o + (i + 1) % m * q + j; this.tri(a, b, a + 1); this.tri(b, b + 1, a + 1); } return this; }
  kit(k) { for (const g of k.solid) { const o = this.p.length / 3, P = g.attributes.position.array, N = g.attributes.normal.array, C = g.attributes.color.array; const id = new Map(); for (let i = 0; i < P.length; i += 3) { const key = [P[i], P[i + 1], P[i + 2], N[i], N[i + 1], N[i + 2], C[i]].map(q => q.toFixed(4)).join(); let e = id.get(key); if (e === undefined) id.set(key, e = this.v([P[i], P[i + 1], P[i + 2]], [N[i], N[i + 1], N[i + 2]], [C[i], C[i + 1], C[i + 2]])); this.i.push(e); } } return this; }
  raw({ pos, idx }, col, mir) { const n = pos.length / 3, o = this.p.length / 3; for (const s of mir ? [1, -1] : [1]) for (let i = 0; i < n; i++) { const p = [pos[i * 3] * s, pos[i * 3 + 1], pos[i * 3 + 2]], N = nrmAt(abs(p[0]) < 1e-6 ? 0 : p[0], p[1], p[2], p[1] > .55 ? .012 : .005); this.v(p, N, rgb(col(...p, N))); } for (let i = 0; i < idx.length; i += 3) { this.i.push(o + idx[i], o + idx[i + 1], o + idx[i + 2]); if (mir) this.i.push(o + n + idx[i], o + n + idx[i + 2], o + n + idx[i + 1]); } return this; }
  geo(plain) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(this.p, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(this.n, 3)); if (!plain) g.setAttribute('color', new T.Float32BufferAttribute(this.c, 3)); g.setIndex(this.i); return g; }
}
// ── 顏色 ──
const SIL = '#99a0a9', GAP = '#23262a', BLK = '#131416', RUB = '#1a1c1e', CHR = '#dfe3e6', DCH = '#585d62';
const mix = (a, b, t) => { const A = new T.Color(a), B = new T.Color(b); return '#' + A.lerp(B, c01(t)).getHexString(); };
const wear = (x, y, z, n) => { // 漆的歲月：車頭剛修過比較藍、比較亮；後保桿舊了，偏暖、偏啞；靠地的地方有灰
  let c = mix('#9ba3ac', '#959ba2', ss(1.2, .5, z)); if (z < -1.1 && y < .52) c = mix(c, '#979a99', ss(-1.12, -1.3, z)); const s = sin(x * 31 + z * 17) * sin(y * 43 - z * 23) * sin(z * 57 + x * 11); c = mix(c, '#8f9094', .35 * ss(.42, .2, y) + .1 * s * ss(.5, -1.2, z)); if (y < .3 && n[1] < -.55 || abs(x) < .3 && y < .3 && n[1] < .2 && abs(z) < 1.5) c = '#2a2b2d'; return c; };
// ── 各部位的輪廓：側面是 (z, y)，上面是 (x, z)，車頭車尾是 (往外轉的角度, y)。都是把照片上描的線打回車身上得到的 ──
const WIN = { // 兩邊車窗的玻璃：前、後、小三角
  f: [[-.122, .729], [-.14, .82], [-.166, .93], [-.184, 1.0], [-.09, .994], [.01, .981], [.1, .962], [.2, .932], [.3, .893], [.4, .838], [.46, .795], [.47, .707], [.3, .703], [.144, .71], [0, .719]],
  r: [[-.211, .737], [-.226, .87], [-.24, .999], [-.368, 1.006], [-.49, 1.005], [-.587, .998], [-.676, .98], [-.679, .88], [-.669, .77], [-.43, .752]],
  q: [[-.694, .975], [-.741, .946], [-.798, .892], [-.836, .826], [-.856, .782], [-.692, .772], [-.699, .88]] };
const FRAME = [[-.908, .772], [-.908, .83], [-.877, .896], [-.813, .953], [-.742, .988], [-.65, 1.011], [-.5, 1.024], [-.35, 1.026], [-.2, 1.021], [-.08, 1.008], [.05, .985], [.15, .955], [.25, .915], [.35, .865], [.45, .806], [.53, .755], [.6, .695], [.45, .697], [.144, .7], [-.165, .72], [-.43, .738]];
const WS = [[-.505, .728], [-.4, .785], [-.25, .831], [0, .857], [.25, .831], [.4, .785], [.505, .728], [.526, .69], [.524, .638], [.488, .485], [.447, .32], [.424, .25], [.39, .227], [.31, .231], [.16, .234], [0, .235], [-.16, .234], [-.31, .231], [-.39, .227], [-.424, .25], [-.447, .32], [-.488, .485], [-.524, .638], [-.526, .69]];
const RG = [[0, -1.338], [.32, -1.332], [.45, -1.306], [.491, -1.268], [.499, -1.2], [.486, -1.12], [.457, -.99], [.43, -.87], [.388, -.797], [.33, -.775], [.13, -.765], [0, -.763], [-.13, -.765], [-.33, -.775], [-.388, -.797], [-.43, -.87], [-.457, -.99], [-.486, -1.12], [-.499, -1.2], [-.491, -1.268], [-.45, -1.306], [-.32, -1.332]];
const shrink = (P, d) => { let cx = 0, cy = 0; P.forEach(p => { cx += p[0] / P.length; cy += p[1] / P.length; }); return P.map(([x, y]) => { const l = hypot(x - cx, y - cy) || 1, k = 1 - d / l; return [cx + (x - cx) * k, cy + (y - cy) * k]; }); };
const flipX = (P, s) => s > 0 ? P : P.map(([a, b]) => [-a, b]);

export function makeEnv(renderer) { // 天空、一圈房子、地面：銀漆照到的東西；沒有顯示卡的電腦（soft）不做
  if (renderer.soft) return null; const s = new T.Scene(), c = document.createElement('canvas'); c.width = 64; c.height = 128; const x = c.getContext('2d'), g = x.createLinearGradient(0, 0, 0, 128);
  [[0, '#ffffff'], [.3, '#f4f6f8'], [.42, '#dfe5ea'], [.475, '#aab0b4'], [.5, '#7c7d7c'], [.54, '#8d877d'], [.7, '#a39c90'], [1, '#8d877c']].forEach(([a, k]) => g.addColorStop(a, k)); x.fillStyle = g; x.fillRect(0, 0, 64, 128);
  const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; s.add(new T.Mesh(new T.SphereGeometry(20, 24, 24), new T.MeshBasicMaterial({ map: t, side: T.BackSide })));
  const add = (w, h, x, y, z, c, i) => { const m = new T.Mesh(new T.PlaneGeometry(w, h), new T.MeshBasicMaterial({ color: new T.Color(c).multiplyScalar(i), side: T.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); };
  add(16, 6, 0, 11, 3, '#ffffff', 3.2); add(3, 8, -10, 4, 5, '#fff6e6', 1.5); add(4, 7, 10, 4, -3, '#e6eef6', 1.4);
  const p = new T.PMREMGenerator(renderer), o = p.fromScene(s, .02).texture; p.dispose(); return o;
}
const own = m => { m.onBeforeCompile = s => { s.fragmentShader = s.fragmentShader.replace('#include <emissivemap_fragment>', '#include <emissivemap_fragment>\ntotalEmissiveRadiance*=vColor.rgb;'); }; m.customProgramCacheKey = () => 'own'; return m; }; // 燈亮起來是燈殼自己的顏色

export class Charlie {
  constructor(renderer) {
    const env = makeEnv(renderer);
    this.paint = new T.MeshStandardMaterial({ color: '#ffffff', vertexColors: true, roughness: .3, metalness: .62, envMap: env, envMapIntensity: .8, transparent: false }); this.paint.shadowSide = T.DoubleSide;
    this.glass = new T.MeshStandardMaterial({ color: '#1d2728', roughness: .06, metalness: .25, envMap: env, envMapIntensity: .75 });
    this.chrome = new T.MeshStandardMaterial({ vertexColors: true, roughness: .24, metalness: .85, envMap: env });
    this.dark = new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, envMap: env, envMapIntensity: .35 }); this.dark.shadowSide = T.DoubleSide;
    this.lampOn = new T.MeshBasicMaterial({ color: '#fff4d6', toneMapped: false });
    this.tail = own(new T.MeshStandardMaterial({ vertexColors: true, roughness: .16, metalness: .1, envMap: env, envMapIntensity: .7, emissive: '#ff5a3a', emissiveIntensity: .06 }));
    for (const [m, k] of [[this.dark, 1], [this.chrome, 1.5], [this.tail, 1.5], [this.glass, 1.5]]) Object.assign(m, { polygonOffset: true, polygonOffsetFactor: -k, polygonOffsetUnits: -k * 2 }); // 貼在車身上的東西讓它壓過車身
    this.group = new T.Group(); this.body = new T.Group(); this.guts = new T.Group(); this.group.add(this.body, this.guts);
    this.build(); this.buildGuts(); this.guts.visible = false; this.x = 0; this.lid = 0;
  }
  mesh(g, m, name, parent = this.body) { const o = new T.Mesh(g, m); o.castShadow = true; o.receiveShadow = true; if (name) o.userData.part = name; parent.add(o); return o; }
  build() {
    const { side: SD, top: TP, nose: NS, tail: TL } = ON, P = new Skin(), D = new Skin(), C = new Skin();
    P.raw(shell([shrink(WS, .012), shrink(RG, .012), shrink(FRAME, .012)]), wear, true);
    // ── 車窗 ──
    this.windows = [];
    for (const s of [-1, 1]) { const S = SD(s); D.rib(S, FRAME, .02, .0035, RUB, { n: 90, closed: true, bead: .004 }).fill(S, shrink(FRAME, .004), .002, BLK, { n: 90, rings: 5 }).rib(S, [[-.905, .764], [-.43, .7315], [-.165, .7135], [.144, .694], [.6, .688]], .007, .004, '#6b7074', { n: 40, bead: .003 });
      for (const k of ['f', 'r', 'q']) { const G = new Skin(); G.fill(S, WIN[k], .0085, '#fff', { n: k === 'q' ? 28 : 48, rings: k === 'q' ? 2 : 4 }); for (let i = 0; i < G.p.length; i += 3) if (G.p[i + 1] < .82) { const m = nrmAt(...S(G.p[i + 2], .82)); G.n[i] = m[0]; G.n[i + 1] = m[1]; G.n[i + 2] = m[2]; } /* 靠近窗台的玻璃，反光照上面的走，才不會皺 */ this.windows.push(this.mesh(G.geo(true), this.glass)); }
      P.fill(S, [[.468, .79], [.53, .752], [.592, .705], [.6, .69], [.53, .69], [.466, .696], [.46, .75]], .0055, SIL, { n: 24, rings: 2 }); } // 後照鏡的底座
    const pane = (L, d) => { D.fill(TP, L, .003, BLK, { n: 96, rings: 7 }).rib(TP, L, .013, .003, RUB, { n: 96, closed: true, bead: .004 }); const g = new Skin(); g.fill(TP, shrink(L, d), .005, '#fff', { n: 72, rings: 7 }); return this.mesh(g.geo(true), this.glass); };
    for (const s of [-1, 1]) D.fill(TP, [[.46, .732], [.492, .74], [.517, .715], [.518, .68], [.505, .662], [.494, .69]].map(([x, z]) => [s * x, z]), .009, RUB, { n: 20, rings: 2 }); // 擋風玻璃下面兩個角
    this.windshield = pane(WS, .02); this.windshield.userData.part = 'windshield'; this.rearglass = pane(RG, .024); this.windows.push(this.windshield, this.rearglass);
    { const L = [[0, .118], [.2, .108], [.305, .085], [.322, .05], [.324, -.1], [.318, -.215], [.295, -.238], [0, -.24]], Q = [...L, ...L.slice(1, -1).reverse().map(([x, z]) => [-x, z])]; D.rib(TP, Q, .009, .001, GAP, { n: 64, closed: true }); const g = new Skin(); g.fill(TP, shrink(Q, .006), .003, '#fff', { n: 56, rings: 4 }); this.sunroof = this.mesh(g.geo(true), this.glass); }
    // ── 板金的縫 ──
    const gap = (sp, L, n = 24, w = .0058) => D.rib(sp, L, w, .0009, GAP, { n });
    for (const s of [-1, 1]) { const S = SD(s);
      gap(S, [[-.167, .716], [-.168, .65], [-.168, .54], [-.169, .4], [-.172, .3], [-.176, .222]]); gap(S, [[-.906, .765], [-.908, .7], [-.9, .63], [-.868, .553], [-.808, .49], [-.752, .43], [-.712, .355], [-.69, .27], [-.683, .222]], 34); gap(S, [[.604, .69], [.662, .664], [.695, .635], [.712, .585], [.706, .5], [.688, .4], [.69, .32], [.7, .26]], 28); // 三條門縫
      gap(S, [[-.683, .222], [-.4, .219], [-.17, .217], [.2, .214], [.69, .214]], 16, .005); // 門底
      gap(S, [[1.19, .431], [1.28, .4325], [1.36, .431], [1.46, .431]], 10); gap(S, [[-1.135, .468], [-1.25, .484], [-1.385, .5], [-1.49, .508], [-1.56, .514]], 14); // 保桿跟葉子板
      P.rib(S, [[-.685, .372], [-.43, .361], [-.179, .354]], .031, .001, SIL, { n: 14, bead: .0085 }).rib(S, [[-.163, .354], [.1, .349], [.4, .347], [.672, .35]], .031, .001, SIL, { n: 18, bead: .0085 }).rib(S, [[.69, .35], [.752, .356]], .031, .001, SIL, { n: 4, bead: .0085 }); D.rib(S, [[-.69, .3555], [-.43, .3445], [-.17, .337], [.1, .332], [.4, .33], [.752, .338]], .004, .001, GAP, { n: 30 }); // 側邊飾條
      for (const [c, h, r] of ARCH) { const e = [[c - r, .19]], q = []; for (let i = 0; i <= 26; i++) { const a = PI * (1 - i / 26); q.push([c + cos(a) * r, h + sin(a) * r]); } const K = [...e, ...q, [c + r, .2]].filter(([z, y]) => F(.35, y, z) < 0); P.rib(S, K.map(([z, y]) => y > h ? [c + (z - c) * 1.03, h + (y - h) * 1.03] : [c + (z - c) * 1.03, y]), .017, .0006, SIL, { raw: 1, bead: .004 }); // 輪拱的邊
        const o = D.p.length / 3, bk = rgb('#0e0f10'); K.forEach(([z, y]) => { const x = S(z, y)[0]; for (const [u, k] of [[x, 1], [x - s * .03, .985], [s * .36, .985]]) D.v([u, h + (y - h) * k, c + (z - c) * k], [0, y > h ? -.8 : 0, z > c ? -.6 : .6], bk); }); for (let i = 0; i < K.length - 1; i++) for (let j = 0; j < 2; j++) { const a = o + i * 3 + j, b = a + 3; D.tri(a, b, a + 1); D.tri(b, b + 1, a + 1); }
        const w = D.p.length / 3; D.v([s * .36, h, c], [s, 0, 0], bk); K.forEach(([z, y]) => D.v([s * .36, y, z], [s, 0, 0], bk)); for (let i = 1; i < K.length; i++) D.tri(w, w + i, w + i + 1); }
      // 門把：一塊同色的底，裡面凹下去是黑的，外面一片拉柄
      for (const [z, y, L] of [[-.777, .629, .146], [-.04, .588, .146]]) { const E = (a, b, w, h, p = 3.2) => Array.from({ length: 22 }, (_, i) => { const t = i / 22 * 2 * PI, c = cos(t), q = sin(t); return [a + sign(c) * abs(c) ** (2 / p) * w, b + sign(q) * abs(q) ** (2 / p) * h * (1 + .12 * c)]; }); P.rib(S, E(z, y, L / 2, .0275), .007, .001, SIL, { n: 36, closed: true, bead: .005 }).fill(S, E(z + .012, y + .008, L / 2 - .03, .0145), .009, '#b3bcc6', { n: 24, rings: 2, up: .002 }); D.fill(S, E(z + .012, y - .009, L / 2 - .028, .012), .0022, '#2b2e32', { n: 22, rings: 1 }); if (z > -.3) D.fill(S, E(z - .058, y - .004, .006, .006, 2), .003, '#33363a', { n: 10, rings: 1 }); }
    }
    { const L = [[-1.063, .672], [-1.085, .683], [-1.17, .683], [-1.191, .667], [-1.201, .58], [-1.182, .562], [-1.08, .562], [-1.06, .584]]; D.rib(SD(1), L, .0045, .0009, '#3b4046', { n: 40, closed: true }); } // 油箱蓋，左後，跟天線同一邊
    // 行李箱蓋：上面兩條，彎下來到尾燈中間
    for (const s of [-1, 1]) { const a = [[.487, -1.275], [.488, -1.33], [.476, -1.41], [.45, -1.5], [.428, -1.548]].map(([x, z]) => TP(s * x, z)), b = [[.597, .794], [.582, .778], [.568, .752], [.549, .713], [.527, .66], [.505, .571], [.485, .517]].map(([q, y]) => TL(s * q, y)); D.rib(null, line([...a, ...b], 44), .0062, .003, GAP, { raw: 1 }); gap(TL, [[s * .814, .572], [s * .812, .512]], 4, .0045); }
    gap(TL, Array.from({ length: 15 }, (_, i) => [lerp(-.87, .87, i / 14), .5165 - .006 * abs(i / 7 - 1)]), 40, .008);
    // ── 車頭 ──
    D.rib(null, line([...[[.516, .752], [.524, .85], [.521, .97], [.513, 1.17], [.5, 1.33], [.489, 1.41], [.482, 1.494]].map(([x, z]) => TP(-x, z))], 30), .006, .0026, GAP, { raw: 1 }).rib(null, line([...[[.516, .752], [.524, .85], [.521, .97], [.513, 1.17], [.5, 1.33], [.489, 1.41], [.482, 1.494]].map(([x, z]) => TP(x, z))], 30), .006, .0026, GAP, { raw: 1 });
    D.grid(NS, 30, 5, (u, v) => { const q = lerp(-1, 1, u), w = lerp(.345, .405, v); return [q * w, lerp(.4315, .4815, v)]; }, .0012, BLK); // 水箱罩的底
    for (const s of [-1, 1]) C.grid(NS, 5, 5, (u, v) => [s * lerp(lerp(.348, .407, v), lerp(.411, .4635, v), u), lerp(.4315, .4862, v)], .0025, DCH); // 兩側深色的鍍鉻
    C.rib(NS, [[-.4, .4845], [0, .4855], [.4, .4845]], .005, .002, CHR, { n: 40, bead: .003 }).rib(NS, [[-.405, .482], [-.395, .455], [-.376, .437], [-.335, .4322], [0, .4325], [.335, .4322], [.376, .437], [.395, .455], [.405, .482]], .006, .003, CHR, { n: 60, bead: .004 }); for (const y of [.4645, .4435]) C.rib(NS, [[-.382 + (.4645 - y) * .5, y], [0, y + .001], [.382 - (.4645 - y) * .5, y]], .006, .004, CHR, { n: 40, bead: .006 }); // 兩條橫柵和一圈框
    { const [, y, z] = NS(0, .4535), k = new Kit(); k.tor(.031, .0042, '#f2f4f5', { y, z: z + .013, sx: 1.18, sy: .82, sz: .8 }).sph(.0285, '#8b9297', { y, z: z + .01, sx: 1.14, sy: .78, sz: .16 }); C.kit(k); } // 廠徽的位置，只留橢圓
    // 大燈、角燈：直的稜紋，燈泡那裡深一點
    const lens = s => { const H = new Skin(), flute = a => (i, j) => i % 2 ? a : -a, tp = curve([[0, .486], [.14, .498], [.32, .5055], [.6, .5125], [1, .518]]);
      H.grid(NS, 74, 8, (u, v) => [s * lerp(lerp(.419, .705, u), lerp(.469, .7625, u), v), lerp(.4315, tp(u), v)], .003, (u, v) => { const b = hypot((u - .5) / .26, (v - .52) / .36), c = hypot((u - .86) / .1, (v - .55) / .3); let k = v < .16 ? .24 : lerp(.2, .52, ss(.5, 1.15, b)) * lerp(.7, 1, ss(.4, 1, c)); if (abs(v - .19) < .05) k = .7; if (v > .93 || u < .02 || u > .985) k *= .45; k *= .92 + .16 * sin(u * 23 + v * 5) * sin(v * 9); return new T.Color(k * .93, k * .97, k); }, flute(.34));
      H.grid(NS, 52, 7, (u, v) => [s * (lerp(lerp(.713, .938, u), lerp(.7705, .94, u), v) + .027 * sin(PI * v) * u ** 5), lerp(.4315, lerp(.519, .5225, u), v) + .012 * u ** 8 * (.5 - v) * 2], .003, (u, v) => { if (u > .845 && u < .985 && v > .1 && v < .84) return new T.Color('#e2761f'); let k = lerp(.34, .66, ss(.1, .5, v)) * (.86 + .2 * sin(u * 9 + 1) * sin(v * 6)); if (v < .06 || v > .94 || u < .03 || u > .97) k *= .35; return new T.Color(k * .96, k * .97, k * .97); }, flute(.3));
      H.grid(NS, 30, 5, (u, v) => { const lo = curve([[0, .2805], [.5, .2795], [.75, .2845], [.9, .297], [1, .3135]])(u), hi = lerp(.3245, .3215, u); return [s * lerp(lerp(.591, .897, u), lerp(.599, .908, u), v), lerp(lo, hi, v)]; }, .001, (u, v) => new T.Color('#b0491c').multiplyScalar(v < .08 || v > .92 ? .4 : .85 + .2 * v), flute(.16)); // 保桿裡琥珀色的那顆
      return H.geo(); };
    this.headlights = [-1, 1].map(s => this.mesh(lens(s), own(new T.MeshStandardMaterial({ vertexColors: true, roughness: .2, metalness: .55, envMap: this.glass.envMap, envMapIntensity: .8, polygonOffset: true, polygonOffsetFactor: -1.5, polygonOffsetUnits: -3, emissive: '#fff0c8', emissiveIntensity: 0 })), 'headlight'));
    for (const s of [-1, 1]) { D.rib(NS, flipX([[.416, .4312], [.56, .4305], [.7085, .4305], [.84, .4305], [.935, .4312], [.962, .448], [.968, .475], [.962, .505], [.938, .5255], [.86, .5245], [.766, .5205], [.66, .5145], [.56, .508], [.51, .5005], [.468, .488], [.441, .455]], s), .0045, .0012, '#16181a', { n: 90, closed: true, bead: .002 }).rib(NS, flipX([[.709, .4315], [.7665, .52]], s), .0065, .0035, '#1b1d1f', { n: 5 });
      P.rib(NS, flipX([[.583, .329], [.58, .3], [.585, .2745], [.67, .2735], [.755, .2725], [.83, .279], [.888, .2935], [.915, .315], [.925, .34]], s), .009, .001, SIL, { n: 36, bead: .0065 }); D.rib(NS, flipX([[.592, .3275], [.7, .329], [.82, .3265], [.912, .324]], s), .004, .001, '#3b3f44', { n: 18 }); }
    // 保桿：進氣口、中間一片、上緣的線
    D.grid(NS, 30, 4, (u, v) => { const q = lerp(-1, 1, u); return [q * lerp(.53, .572, v), lerp(.2745, .3275, v)]; }, .0012, BLK); P.rib(NS, [[-.565, .3045], [-.3, .3035], [0, .3045], [.3, .3035], [.565, .3045]], .0105, .002, SIL, { n: 48, bead: .009 }).rib(NS, [[-.56, .2745], [0, .2735], [.56, .2745]], .009, .001, SIL, { n: 40, bead: .006 }); for (const q of [-.42, -.26, .26, .42]) D.rib(NS, [[q, .279], [q * 1.02, .324]], .006, .0035, '#2c2f33', { n: 3 });
    for (const s of [-1, 1]) D.rib(NS, flipX([[.09, .362], [.35, .3595], [.7, .353], [.9, .355], [1.05, .366], [1.2, .373]], s), .0035, .0008, '#565e66', { n: 40 }); D.rib(NS, [[-.95, .236], [-.5, .2475], [0, .251], [.5, .2475], [.95, .236]], .004, .0008, '#4d545b', { n: 40 }).rib(TL, [[-1.15, .4335], [-.8, .4345], [0, .4375], [.8, .4345], [1.15, .4335]], .0038, .0008, '#5b6066', { n: 60 }).rib(TL, [[-.6, .2845], [-.3, .2805], [0, .28], [.3, .2805], [.6, .2845]], .006, .0008, '#3a3d40', { n: 40 });
    { const o = P.p.length / 3, k = rgb('#1b1c1e'); for (const [x, z] of [[-.5, -1.62], [.5, -1.62], [.5, 1.42], [-.5, 1.42]]) P.v([x, .205, z], [0, -1, 0], k); P.tri(o, o + 1, o + 2); P.tri(o, o + 2, o + 3); } // 車底
    { const k = new Kit(), pv = [NS(0, .309)[2], TL(0, .655)[2]]; k.box(.262, .128, .012, '#6f777e', { y: .309, z: pv[0] + .003, r: .004 }); P.kit(k); this.pz = pv; }
    // ── 車尾 ──
    const lampO = [[.552, .71], [.62, .7105], [.7, .7045], [.757, .693], [.795, .676], [.82, .643], [.832, .605], [.83, .584], [.814, .5725], [.768, .5685], [.71, .567], [.66, .5675], [.59, .5685], [.505, .57], [.5175, .615], [.534, .666]], lampI = [[.546, .713], [.443, .717], [.3235, .7205], [.307, .687], [.2895, .64], [.277, .5805], [.3985, .576], [.4945, .572], [.512, .62], [.527, .668]];
    for (const s of [-1, 1]) { D.rib(TL, flipX(lampI, s), .005, .001, '#17100f', { n: 40, closed: true }).rib(TL, flipX(lampO, s), .005, .001, '#17100f', { n: 60, closed: true }); }
    this.taillights = [-1, 1].map(s => { const H = new Skin(.008); H.fill(TL, flipX(shrink(lampO, .004), s), .003, '#56090e', { n: 60, rings: 6, up: .002 }).grid(TL, 14, 8, (u, v) => [s * lerp(lerp(.279, .4925, u), lerp(.325, .5445, u), v), lerp(.5815 - .0085 * u, .7195 - .007 * u, v)], .004, (u, v) => new T.Color('#56090e').multiplyScalar(u < .03 || u > .97 || v < .05 ? .4 : 1));
      const grey = (u, v) => { const k = .72 * (.13 + .13 * sin(u * 4 + .6) + (abs((v * 5) % 1 - .5) < .14 ? .07 : 0)) * (v < .06 || v > .94 || u < .025 || u > .975 ? .4 : 1); return new T.Color(k * 1.04, k, k * .95); };
      const hi = curve([[0, .695], [.35, .6965], [.64, .69], [.86, .678], [1, .6605]]), lo = curve([[0, .6462], [.45, .6495], [.8, .6455], [1, .6485]]); H.grid(TL, 34, 10, (u, v) => [s * lerp(lerp(.5385, .784, u), lerp(.5485, .779, u), v), lerp(lo(u), hi(u), v)], .0075, grey, (i, j) => i % 2 ? .18 : -.18).grid(TL, 22, 10, (u, v) => [s * lerp(lerp(.3025, .519, u), lerp(.316, .534, u), v), lerp(.655 - .0055 * u, .7045 - .006 * u, v)], .0075, grey, (i, j) => i % 2 ? .1 : -.1); return this.mesh(H.geo(), this.tail, 'taillight'); });
    P.grid(TL, 14, 5, (u, v) => { const q = lerp(-1, 1, u); return [q * lerp(.272, .314, v), lerp(.5815, .722, v)]; }, .0028, (u, v) => mix('#7f8891', '#5d646b', v)); D.rib(TL, [[-.322, .7255], [0, .7285], [.322, .7255]], .013, .002, '#1c1d1f', { n: 24, bead: .004 });
    { const [, y, z] = TL(0, .772), k = new Kit(); k.tor(.031, .0045, '#e6e9eb', { y, z: z - .012, rx: .38, sx: 1.12, sy: .84, sz: .8 }); C.kit(k); }
    // ── 小東西：後照鏡、雨刷、噴水頭、擋泥板、排氣管 ──
    { const k = new Kit(), b = new Kit(), wp = new Kit(); for (const s of [-1, 1]) { const g = new T.SphereGeometry(1, 22, 16), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const f = v => sign(v) * abs(v) ** .62; let x = f(p.getX(i)), y = f(p.getY(i)), z = f(p.getZ(i)); x *= 1 - .12 * max(0, y); z = z < -.55 ? -.55 : z; p.setXYZ(i, x * .078, y * .043 * (1 - .12 * x), z * .05 - x * x * .012); } g.computeVertexNormals(); if (s < 0) { g.scale(-1, 1, 1); const ix = g.index.array; for (let i = 0; i < ix.length; i += 3) [ix[i], ix[i + 1]] = [ix[i + 1], ix[i]]; g.computeVertexNormals(); } k.add(g, SIL, { x: s * .678, y: .744, z: .425, ry: s * -.1 }); k.add(new T.CylinderGeometry(.02, .032, .07, 12), SIL, { x: s * .59, y: .722, z: .475, rz: s * -1.15, ry: s * .3, sz: 1.5 }); b.add(new T.CircleGeometry(1, 24), '#3a4346', { x: s * .678, y: .744, z: .3965, sx: .066, sy: .034, ry: PI - s * .1 }); }
      P.kit(k); for (const [a, m, e] of [[[-.478, .705], [-.3, .775], [-.012, .862]], [[-.105, .81], [.09, .8], [.371, .797]]]) { const q = [a, m, e].map(([x, z]) => { const v = TP(x, z); return [v[0], v[1] + .012, v[2]]; }); wp.tube([q[0], [(q[0][0] + q[1][0]) / 2, q[0][1] + .006, (q[0][2] + q[1][2]) / 2], q[1]], .0055, '#141517', { seg: 8 }).tube([[(q[0][0] + q[1][0]) / 2, q[1][1] + .008, (q[0][2] + q[1][2]) / 2], [q[1][0], q[1][1] + .012, q[1][2]], q[2]], .0065, '#1b1c1f', { seg: 10 }).cyl(.013, .015, .016, '#1b1c1f', { x: q[2][0], y: q[2][1] - .004, z: q[2][2], n: 10 }); }
      for (const s of [-1, 1]) { const v = TP(s * .223, .955); b.box(.018, .009, .02, '#17181a', { x: v[0], y: v[1] + .004, z: v[2], r: .004 }); b.box(.105, .15, .012, '#17181a', { x: s * .585, y: .235, z: .728, rx: .12, r: .004 }); } // 前輪後面是黑的擋泥板
      const e = new Kit(); e.cyl(.024, .024, .09, '#55524d', { x: -.375, y: .25, z: -1.67, rx: PI / 2, n: 16, open: 1 }); b.cyl(.021, .021, .004, '#0b0b0b', { x: -.375, y: .25, z: -1.708, rx: PI / 2, n: 14 }); C.kit(e).kit(wp); D.kit(b);
      for (const s of [-1, 1]) { const g = new T.PlaneGeometry(.12, .2, 4, 6), p = g.attributes.position; for (let i = 0; i < p.count; i++) { const u = p.getX(i) / .12 + .5, v = p.getY(i) / .2 + .5; const w = lerp(.94, 1, v); p.setXYZ(i, s * (.645 - (1 - u) * .115 * w - .012 * (1 - v)), .165 + .03 * (2 * u - 1) ** 4 * (1 - v) + v * .22, -1.25 - .035 * (1 - v) + .012 * v); } g.computeVertexNormals(); const m = new Kit(); m.add(g, '#9ea6ae'); m.add(g.clone().scale(1, 1, 1).translate(0, 0, -.006), '#9ea6ae'); P.kit(m); } } // 後輪後面跟車同色
    this.shell = this.mesh(P.geo(), this.paint, 'body'); this.shell.material.side = T.FrontSide; this.trim = this.mesh(D.geo(), this.dark); this.bright = this.mesh(C.geo(), this.chrome);
    // ── 引擎蓋：自己一片，從擋風玻璃那邊掀起來 ──
    { const H = new Skin(), hx = .516, h1 = .481; H.grid((x, z) => TP(x, z), 26, 18, (u, v) => { const q = u * 2 - 1, zc = lerp(.73, 1.5, v), x = q * HOOD.side(zc), z = lerp(HOOD.rear(abs(q) * hx), HOOD.front(abs(q) * h1), v); return [x, z]; }, (u, v) => .0014 + .0022 * ss(.12, 0, v) * ss(.8, 1, abs(2 * u - 1)), (u, v) => mix('#a1aab4', '#9ba3ac', 1 - v)); this.hinge = new T.Group(); this.hinge.position.set(0, .705, .775); this.body.add(this.hinge); const g = H.geo(); g.translate(0, -.705, -.775); this.bonnet = this.mesh(g, this.paint, 'hood', this.hinge); }
    // 電動天線：左後葉子板、後擋下角旁邊，發動就升、熄火只剩一小截頭
    this.ant = new T.Group(); { const [x, y, z] = TP(.525, -1.278), k = new Kit(); k.cyl(.013, .02, .018, '#1b1c1e', { y: .006, n: 12 }).cyl(.007, .01, .014, '#c9ced2', { y: .02, n: 10 }).sph(.0075, '#c9ced2', { y: .029 }); const g = new Skin().kit(k).geo(); this.mesh(g, this.chrome, null, this.ant); this.rod = new T.Group(); const r = new Kit(); r.cyl(.0045, .0045, .2, '#cfd4d8', { y: .1, n: 6 }).cyl(.0034, .0034, .2, '#cfd4d8', { y: .3, n: 6 }).cyl(.0025, .0025, .2, '#cfd4d8', { y: .48, n: 6 }).cyl(.006, .006, .012, '#cfd4d8', { y: .585, n: 6 }); this.mesh(new Skin().kit(r).geo(), this.chrome, null, this.rod); this.ant.add(this.rod); this.ant.position.set(x, y - .002, z); this.ant.rotation.set(-.1, 0, -.04); this.body.add(this.ant); }
    // 車牌
    const pm = this.plateM = new T.MeshStandardMaterial({ roughness: .6 }); this.plate();
    this.plates = [[this.pz[0] + .0105, .309, 0], [this.pz[1] - .009, .655, PI]].map(([z, y, r]) => { const o = this.mesh(new T.PlaneGeometry(.25, .117), pm); o.position.set(0, y, z); o.rotation.y = r; return o; });
    // ── 輪子：14 吋原廠鋁圈，中間一片平的盤，外圈二十根短輻，縫裡是黑的 ──
    const w = new Kit(); w.add(new T.LatheGeometry([[.14, -.06], [.151, -.066], [.185, -.074], [.214, -.068], [.227, -.055], [.231, -.03], [.231, .03], [.227, .055], [.214, .068], [.185, .074], [.151, .066], [.14, .06]].map(p => new T.Vector2(...p)), 44), '#212224', { rz: PI / 2 });
    const wd = new Skin().kit(w).geo(), r = new Kit(), AL = '#adafad', A2 = '#7d7b76', L = (pts, c, n = 40, s = 1) => { const g = new T.LatheGeometry(pts.map(p => new T.Vector2(...p)), n); r.add(g, c, { rz: -s * PI / 2 }); };
    for (const s of [-1, 1]) { L([[.1545, .061], [.1515, .069], [.1445, .066], [.1395, .055], [.141, .03]], AL, 44, s); L([[.112, .03], [.1085, .046], [.09, .05], [.036, .049], [0, .049]], (x, y, z) => mix(AL, A2, .25 + .3 * sin(y * 40) * sin(z * 37)), 40, s); L([[.142, .022], [.105, .022]], '#0c0c0d', 30, s);
      const fin = new T.BoxGeometry(.02, .046, .0085), f2 = new T.BoxGeometry(.006, .036, .004); for (let i = 0; i < 20; i++) { const a = i * PI / 10, c = cos(a), q = sin(a); r.add(fin, AL, { x: s * .046, y: c * .1185, z: q * .1185, rx: a }).add(f2, '#c9cbc9', { x: s * .058, y: c * .116, z: q * .116, rx: a }); }
      for (let i = 0; i < 5; i++) { const a = i * PI * .4 + .3; r.cyl(.0125, .0125, .003, '#242424', { x: s * .0505, y: cos(a) * .0435, z: sin(a) * .0435, rz: PI / 2, n: 14 }).cyl(.0065, .0075, .008, '#8f918f', { x: s * .053, y: cos(a) * .0435, z: sin(a) * .0435, rz: s * -PI / 2, n: 6 }); }
      L([[.0135, .0495], [.0145, .0515], [.0155, .0495]], A2, 18, s); }
    const rm = new Skin().kit(r).geo();
    this.wheels = [[.563, 1.02], [-.563, 1.02], [.563, -.975], [-.563, -.975]].map(([x, z]) => { const g = new T.Group(), s = new T.Group(); g.position.set(x, .231, z); this.mesh(wd, this.dark, 'tire', s); this.mesh(rm, this.chrome, 'tire', s); g.add(s); g.spin = s; this.group.add(g); return g; });
  }
  // 引擎蓋：掀開那一刻才去讀引擎室、把它做出來；蓋回去就收掉。now 是不演、直接到位。車一開走自己會蓋回去（roll）
  async hood(open, now) {
    this.want = !!open; if (open && !this.bay) { const m = await import('./charlie-bay.js'); if (!this.want) return; this.bay ||= m.openBay(this, { ON, HOOD }); }
    if (now) this.swing(+this.want);
  }
  lift(dt) { const t = +!!this.want; if (this.lid === t || t && !this.bay) return false; this.swing(t ? min(1, this.lid + dt / 1.15) : max(0, this.lid - dt / .8)); return true; } // 每格走一點，還在動就回 true
  swing(v) { this.lid = v; const e = v * v * (3 - 2 * v); this.hinge.rotation.x = -1.13 * e; this.hinge.position.y = .705 + .012 * sin(PI * c01(e * 3)); this.bay?.pose(v); if (!v && this.bay) { this.bay.dispose(); this.bay = null; } }
  plate() { const cv = document.createElement('canvas'); cv.width = 384; cv.height = 180; const c = cv.getContext('2d'); c.fillStyle = '#f6f5f0'; c.fillRect(0, 0, 384, 180); c.fillStyle = '#6d6a64'; for (const x of [84, 300]) { c.beginPath(); c.arc(x, 24, 9, 0, 7); c.fill(); } this.plateM.map?.dispose(); this.plateM.map = new T.CanvasTexture(cv); this.plateM.map.colorSpace = T.SRGBColorSpace; this.plateM.map.anisotropy = 4; this.plateM.needsUpdate = true; }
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
    if (t > .3 && this.want) this.hood(false); this.x = t; this.guts.visible = t > .01; const o = 1 - t * .87;
    for (const m of [this.paint, this.glass]) { m.transparent = t > .01; m.opacity = m === this.glass ? 1 - t * .9 : o; m.depthWrite = t < .5; m.needsUpdate = m._t !== m.transparent; m._t = m.transparent; }
    for (const m of [this.dark, this.chrome]) { m.transparent = t > .01; m.opacity = 1 - t * .72; m.needsUpdate = m._t !== m.transparent; m._t = m.transparent; }
    this.shell.castShadow = true;
  }
  highlight(name) { for (const k in this.partMeshes) this.partMeshes[k].traverse(o => { if (o.isMesh && o.material.emissive && o.material !== this.fuelMat) { o.material.emissive.set(k === name ? '#7a3b10' : '#000000'); } }); }
  night(n) { this.headlights.forEach(h => { h.material.emissiveIntensity = n * 6; }); this.tail.emissiveIntensity = .06 + n * 4.5; }
  roll(d) { if (this.want && abs(d) > .004) this.hood(false); for (const w of this.wheels) w.spin.rotation.x += d / .231; }
  steer(a) { this.wheels[0].rotation.y = this.wheels[1].rotation.y = a; }
}
