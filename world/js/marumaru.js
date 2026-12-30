// 丸丸。骨架用一節一節的圓錐接起來，融成一張皮，再把虎斑、白腿上的斑點、黑耳朵畫在頂點上。
// 三個姿勢：stand 散步、lie 趴著（八卦山牌樓前那張）、sit 坐著。
import { atonce } from './kit.js';
import * as T from '../vendor/three.js';

// 一節：[起點, 起點粗, 終點, 終點粗, 哪一塊, 起點多白, 終點多白]
const two = (z, f) => [f(z), f(-z)].flat();
export const POSE = {
  stand: {
    seg: [
      [[.37, .75, 0], .212, [-.04, .765, 0], .188, 'body', 0, 0], [[-.04, .775, 0], .175, [-.42, .8, 0], .16, 'body', 0, 0], [[.46, .74, 0], .15, [.4, .62, 0], .14, 'chest', .8, .9],
      [[.42, .86, 0], .175, [.7, 1.09, 0], .122, 'neck', 0, 0],
      [[.42, .76, .1], .12, [.33, .5, .135], .07, 'leg', 0, .75], [[.33, .5, .135], .064, [.42, .25, .135], .043, 'leg', .8, 1], [[.42, .25, .135], .042, [.46, .06, .135], .045, 'leg', 1, 1], [[.46, .05, .135], .052, [.545, .042, .135], .044, 'paw', 1, 1],
      [[.4, .76, -.1], .12, [.27, .5, -.135], .07, 'leg', 0, .75], [[.27, .5, -.135], .064, [.24, .25, -.135], .043, 'leg', .8, 1], [[.24, .25, -.135], .042, [.2, .06, -.135], .045, 'leg', 1, 1], [[.2, .05, -.135], .052, [.285, .042, -.135], .044, 'paw', 1, 1],
      [[-.4, .78, .08], .15, [-.4, .52, .14], .09, 'thigh', 0, .8], [[-.4, .52, .14], .08, [-.62, .29, .14], .04, 'leg', .85, 1], [[-.62, .29, .14], .04, [-.61, .06, .14], .042, 'leg', 1, 1], [[-.61, .05, .14], .05, [-.525, .042, .14], .043, 'paw', 1, 1],
      [[-.4, .78, -.08], .15, [-.27, .53, -.14], .09, 'thigh', 0, .8], [[-.27, .53, -.14], .08, [-.42, .28, -.14], .04, 'leg', .85, 1], [[-.42, .28, -.14], .04, [-.36, .06, -.14], .042, 'leg', 1, 1], [[-.36, .05, -.14], .05, [-.275, .042, -.14], .043, 'paw', 1, 1],
      [[-.54, .85, 0], .05, [-.7, .72, .01], .044, 'tail', 0, .5], [[-.7, .72, .01], .044, [-.78, .52, .02], .04, 'tail', .6, 1], [[-.78, .52, .02], .04, [-.75, .36, .03], .024, 'tail', 1, 1]],
    head: [.79, 1.17, 0, -.2, .12], axis: [[-.5, .8, 0], [.5, .8, 0]], neck: [.57, .975, .16, -.82], scale: .84, off: [.12, 0], mouth: 0,
  },
  lie: {
    seg: [
      [[.3, .335, 0], .215, [-.06, .3, 0], .2, 'body', 0, 0], [[-.06, .3, 0], .19, [-.44, .235, 0], .19, 'body', 0, 0], [[.42, .3, 0], .15, [.36, .2, 0], .14, 'chest', .8, .9],
      [[.36, .44, 0], .175, [.56, .73, 0], .122, 'neck', 0, 0],
      [[.36, .28, .12], .12, [.24, .1, .17], .075, 'leg', 0, .8], [[.24, .09, .17], .064, [.62, .065, .16], .046, 'leg', .85, 1], [[.62, .055, .16], .046, [.8, .05, .15], .05, 'paw', 1, 1],
      [[.36, .28, -.12], .12, [.26, .1, -.17], .075, 'leg', 0, .8], [[.26, .09, -.17], .064, [.6, .065, -.13], .046, 'leg', .85, 1], [[.6, .055, -.13], .046, [.76, .05, -.1], .05, 'paw', 1, 1],
      [[-.42, .24, .1], .17, [-.12, .25, .22], .092, 'thigh', 0, .8], [[-.12, .24, .23], .08, [-.42, .075, .27], .045, 'leg', .85, 1], [[-.42, .055, .27], .044, [-.2, .05, .31], .048, 'paw', 1, 1],
      [[-.42, .24, -.1], .17, [-.14, .22, -.22], .092, 'thigh', 0, .8], [[-.14, .2, -.23], .08, [-.42, .07, -.27], .045, 'leg', .85, 1], [[-.42, .055, -.27], .044, [-.22, .05, -.3], .048, 'paw', 1, 1],
      [[-.58, .19, 0], .05, [-.74, .07, .06], .046, 'tail', 0, .6], [[-.74, .06, .06], .044, [-.82, .05, .24], .042, 'tail', .7, 1], [[-.82, .05, .24], .042, [-.72, .042, .42], .026, 'tail', 1, 1]],
    head: [.65, .82, 0, -.12, .5], axis: [[-.5, .25, 0], [.4, .35, 0]], neck: [.465, .59, .162, -.95], scale: .95, off: [.02, 0], mouth: 1,
  },
  sit: {
    seg: [
      [[.13, .64, 0], .2, [-.06, .45, 0], .195, 'body', 0, 0], [[-.06, .43, 0], .19, [-.24, .25, 0], .2, 'body', 0, 0], [[.22, .66, 0], .14, [.16, .5, 0], .14, 'chest', .8, .9],
      [[.15, .76, 0], .175, [.29, 1.05, 0], .124, 'neck', 0, 0],
      ...two(1, s => [[[.17, .64, .11 * s], .115, [.15, .42, .145 * s], .068, 'leg', 0, .75], [[.15, .42, .145 * s], .062, [.21, .2, .145 * s], .044, 'leg', .8, 1], [[.21, .2, .145 * s], .043, [.23, .06, .15 * s], .046, 'leg', 1, 1], [[.23, .05, .15 * s], .053, [.32, .042, .16 * s], .045, 'paw', 1, 1],
        [[-.22, .25, .1 * s], .17, [.03, .27, .23 * s], .092, 'thigh', 0, .8], [[.03, .25, .24 * s], .078, [-.2, .07, .27 * s], .045, 'leg', .85, 1], [[-.2, .055, .27 * s], .044, [.05, .05, .3 * s], .048, 'paw', 1, 1]]),
      [[-.4, .16, 0], .05, [-.58, .06, .06], .046, 'tail', 0, .6], [[-.58, .06, .06], .044, [-.64, .05, .24], .042, 'tail', .7, 1], [[-.64, .05, .24], .042, [-.54, .042, .42], .026, 'tail', 1, 1]],
    head: [.36, 1.14, 0, -.15, .25], axis: [[-.3, .2, 0], [.2, .8, 0]], neck: [.225, .915, .162, -1.05], scale: .86, off: [.08, 0], mouth: 0,
  },
  sleep: { // 側躺、背靠牆，睡到翻白眼（2026-12-25 18:34 那張）。+z 是肚子這邊，dn 是肚子朝哪；頭多一個往牆那邊倒的角度
    seg: [
      [[.3, .205, 0], .212, [-.06, .2, 0], .195, 'body', 0, 0], [[-.06, .195, 0], .188, [-.44, .185, 0], .172, 'body', 0, 0], [[.42, .2, .08], .14, [.36, .17, .13], .13, 'chest', .7, .9],
      [[.4, .225, -.01], .172, [.66, .205, -.03], .13, 'neck', 0, 0],
      [[.4, .27, .07], .11, [.25, .16, .32], .068, 'leg', .1, .85], [[.25, .15, .33], .062, [.6, .175, .3], .047, 'leg', .8, .9], [[.6, .175, .3], .049, [.655, .1, .375], .05, 'paw', .9, 1], [[.65, .105, .37], .058, [.655, .062, .4], .062, 'paw', .9, .75],
      [[.4, .13, .1], .1, [.36, .06, .36], .06, 'leg', .2, .8], [[.36, .055, .37], .055, [.2, .045, .56], .042, 'leg', .85, 1], [[.2, .045, .56], .044, [.27, .044, .65], .046, 'paw', 1, 1],
      [[-.42, .22, .05], .16, [-.17, .19, .3], .092, 'thigh', 0, .8], [[-.17, .18, .31], .08, [-.44, .1, .44], .045, 'leg', .85, 1], [[-.44, .09, .44], .044, [-.27, .07, .56], .047, 'paw', 1, 1],
      [[-.42, .13, .06], .13, [-.22, .08, .26], .08, 'thigh', 0, .8], [[-.22, .07, .27], .07, [-.52, .05, .36], .044, 'leg', .85, 1], [[-.52, .05, .36], .044, [-.42, .045, .5], .046, 'paw', 1, 1],
      [[-.57, .15, -.02], .05, [-.74, .06, .04], .044, 'tail', 0, .5], [[-.74, .055, .04], .044, [-.84, .045, .2], .04, 'tail', .6, 1], [[-.84, .045, .2], .04, [-.79, .035, .35], .024, 'tail', 1, 1]],
    head: [.81, .166, -.03, -.06, .4, -.4], axis: [[-.5, .19, 0], [.5, .21, 0]], dn: [0, 0, 1], neck: [.53, .22, .16, -1.57], scale: .95, off: [.12, 0], mouth: 0, nap: 1,
  },
};
POSE.doze = { ...POSE.sleep, shut: 1 }; // 深夜在路上睡的時候：眼睛全閉（主編 2026-12-26「深夜」）
// 趴在家裡的窩上：前腳搭在圓圈的邊上，不插進去
POSE.bed = { ...POSE.lie, seg: POSE.lie.seg.map((q, i) => { const F = { 4: [.24, .125], 5: [.60, .215], 6: [.80, .165] }; if (i < 4 || i > 9) return q; const n = 4 + (i - 4) % 3, z = i < 7 ? 1 : -1, s = [...q], P0 = F[n - 1], P1 = F[n]; if (P0) s[0] = [P0[0], P0[1], q[0][2]]; s[2] = [P1[0], P1[1], q[2][2]]; return s; }) };
// 三歲：花蓮石頭路那張舊照。毛色偏橘、還沒有白鬍子，身體瘦一點，嘴巴開開的，戴一條咖啡色皮項圈
POSE.young = { ...POSE.stand, mouth: 1, seg: POSE.stand.seg.map(q => { const s = [...q]; if (s[4] === 'body') { s[1] *= .94; s[3] *= .9; } return s; }), coat: { gold: '#b98d63', tan: '#8a5d3b', dark: '#2a1a12' } };
export const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), g = (i, j, k) => h3(X + i, Y + j, Z + k); return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), a), mix(g(0, 1, 0), g(1, 1, 0), a), b), mix(mix(g(0, 0, 1), g(1, 0, 1), a), mix(g(0, 1, 1), g(1, 1, 1), a), b), c) * 2 - 1; };
export const spots = (x, y, z, s, keep) => { x *= s; y *= s; z *= s; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k; if (h3(a + 91, b, c) > keep) continue; const d = Math.hypot(a + h3(a, b, c) - x, b + h3(a, b + 57, c) - y, c + h3(a, b, c + 31) - z) / (.32 + h3(a, b + 7, c + 9) * .3); if (d < m) m = d; } return m; };
export const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, mx = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];

function rc(p, s) { const [a, ra, b, rb] = s, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); s.t = t; return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t); }

function skin(name, H) { // 小丸丸用的（nap-dream.js 的 baby、tot），自己帶頭骨和畫法
  const P = POSE[name], [hx, hy, hz, tilt, turn, roll = 0] = P.head, ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(turn), sy = Math.sin(turn), cr = Math.cos(roll), sr = Math.sin(roll);
  const toW = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; const X = x * ct - y * st, Y = x * st + y * ct; return [hx + X * cy + z * sy, hy + Y, hz - X * sy + z * cy]; };
  const toH = ([x, y, z]) => { x -= hx; y -= hy; z -= hz; const X = x * cy - z * sy, Z = x * sy + z * cy; const Y = -X * st + y * ct; return [X * ct + y * st, Y * cr + Z * sr, -Y * sr + Z * cr]; };
  const S = [...P.seg.map(s => [...s]), ...P.skull.map(s => [toW(s[0]), s[1], toW(s[2]), ...s.slice(3)])], soft = { body: .07, chest: .07, neck: .08, thigh: .06, leg: .032, paw: .02, tail: .03, head: .05, cheek: .04, muzzle: .035, jaw: .014 };
  const D = p => { let d = 9; for (const s of S) { const e = rc(p, s), k = soft[s[4]] || .03, h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return Math.max(d, -p[1] + .004); };
  // 只在皮的附近細算
  const lo = [9, 9, 9], hi = [-9, -9, -9]; for (const s of S) for (const [q, r] of [[s[0], s[1]], [s[2], s[3]]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - r - .06); hi[i] = Math.max(hi[i], q[i] + r + .06); }
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / H / 4) * 4 + 1), id = (i, j, k) => i + N[0] * (j + N[1] * k), F = new Float32Array(N[0] * N[1] * N[2]).fill(1), q = [0, 0, 0], at = (i, j, k) => { q[0] = lo[0] + i * H; q[1] = lo[1] + j * H; q[2] = lo[2] + k * H; return q; };
  for (let k = 0; k < N[2]; k += 4) for (let j = 0; j < N[1]; j += 4) for (let i = 0; i < N[0]; i += 4) { const d = D(at(i + 2, j + 2, k + 2)); const far = Math.abs(d) > H * 4.6; for (let c = k; c < Math.min(k + 4, N[2]); c++) for (let b = j; b < Math.min(j + 4, N[1]); b++) for (let a = i; a < Math.min(i + 4, N[0]); a++) F[id(a, b, c)] = far ? d : D(at(a, b, c)); }
  const V = [], vi = new Int32Array(F.length).fill(-1), E = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], f = new Float32Array(8);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) {
    let m = 0; for (let c = 0; c < 8; c++) { f[c] = F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (f[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of E) if ((f[a] < 0) !== (f[b] < 0)) { const t = f[a] / (f[a] - f[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
    vi[id(i, j, k)] = V.length / 3; V.push(lo[0] + (i + x / n) * H, lo[1] + (j + y / n) * H, lo[2] + (k + z / n) * H);
  }
  const I = [], quad = (a, b, c, d, s) => s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const a = F[id(i, j, k)] < 0;
    if (a !== F[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], a);
    if (a !== F[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], a);
    if (a !== F[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], a); }
  // 毛色：P.paint 自己畫
  const n = V.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), e = .012;
  for (let i = 0; i < n; i++) {
    const p = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], g = [0, 1, 2].map(j => { const a = [...p], b = [...p]; a[j] += e; b[j] -= e; return D(a) - D(b); }), gl = Math.hypot(...g) || 1, nx = g[0] / gl, ny = g[1] / gl; nor.set([nx, ny, g[2] / gl], i * 3);
    const w = {}; let W = 0, white = 0; for (const s of S) { const d = Math.max(0, rc(p, s)), u = Math.exp(-d / .022); w[s[4]] = (w[s[4]] || 0) + u; white += u * mix(s[5], s[6], s.t); W += u; } white /= W; for (const k in w) w[k] /= W;
    const hd = (w.head || 0) + (w.cheek || 0) + (w.muzzle || 0) + (w.jaw || 0); col.set(P.paint(p, w, hd, hd > .02 ? toH(p) : null, ny), i * 3);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setIndex(I);
  return { G: G.toNonIndexed(), toW, P, tilt, turn, roll };
}

// ── 大丸丸現在的樣子：照牠年輕時的三張照片，跟網站首頁影片那隻同一個造型（主編 2026-12-30：「像，修好就換上」「接著做」）──
// 頭的形狀用公分寫（跟首頁影片的 dgeo.py 同一組數字：臉朝 -y、z 往上），HC 換成這裡的大小，HO 是頭骨中心對到哪裡
const HC = .028, HO = [.027, .004], ell = (x, y, z, cx, cy, cz, a, b, c) => { x -= cx; y -= cy; z -= cz; const k = Math.sqrt(x * x / (a * a) + y * y / (b * b) + z * z / (c * c)); return k * (k - 1) / Math.max(1e-6, Math.sqrt(x * x / a ** 4 + y * y / b ** 4 + z * z / c ** 4)); };
const con = (x, y, z, ax, ay, az, bx, by, bz, ra, rb) => { bx -= ax; by -= ay; bz -= az; x -= ax; y -= ay; z -= az; const t = cl((x * bx + y * by + z * bz) / (bx * bx + by * by + bz * bz)); return Math.hypot(x - bx * t, y - by * t, z - bz * t) - ra - (rb - ra) * t; }, smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * .25; };
const EC = [2.42, -3.02, .92], ER = 1.24, EF = [.3403, -.9351, .0995]; // 眼睛在哪、多大、朝哪
export const EYE = { p: [HO[0] - EC[1] * HC, HO[1] + EC[2] * HC, EC[0] * HC], r: ER * HC }; // 換成頭的座標：x 往前、y 往上、z 往旁邊（另一隻是 -z）
function skullD(hx, hy, hz, open) { // 頭骨、口鼻、下巴。open：嘴巴開著
  const x = Math.abs(hz) / HC, y = (HO[0] - hx) / HC, z = (hy - HO[1]) / HC; let d = ell(x, y, z, 0, 2, 1.45, 4.65, 6, 4.75);
  d = smin(d, ell(x, y, z, 2, 1.8, 2.2, 2.4, 4, 2.9), 1.4); d = smin(d, ell(x, y, z, 2.85, .3, -1, 2.1, 4, 3), 1.6); d = smin(d, ell(x, y, z, 0, -1.7, 1.7, 3.1, 2.9, 2.7), 1.4);
  d = smin(d, con(x, y, z, 0, -2.6, .2, 0, -11.7, -2.45, 2.5, 1.55), 1.6); d = smin(d, ell(x, y, z, 1.12, -7.6, -2.85, 1.7, 4.6, 1.65), 1.1); d = smin(d, ell(x, y, z, .8, -11.5, -3.35, 1.2, 1.55, 1.15), .8);
  d = smin(d, open ? con(x, y, z, 0, -.8, -2.9, 0, -9.6, -6.6, 2.4, .85) : con(x, y, z, 0, -.8, -2.9, 0, -10.5, -4.5, 2.55, .8), 1); d = smin(d, ell(x, y, z, 2.6, -1.6, -2.6, 1.6, 3.2, 1.9), 1.2);
  d = smin(d, ell(x, y, z, 1.95, -2.85, 2.3, 1.45, 1.35, .75), 1); d = smin(d, ell(x, y, z, 2.75, -2.3, -.55, 1.5, 2, 1), 1.5);
  return Math.max(d * HC - .003, 0 - (Math.hypot(x - EC[0] - EF[0] * 1.9, y - EC[1] - EF[1] * 1.9, z - EC[2] - EF[2] * 1.9) - 1.62) * HC); // 眼窩挖進去，眼球才露得出來
}
// 臉的花紋：56 格（後腦到鼻尖）× 72 格（從頭頂繞一圈），64 色。只有顏色，不是照片
const FACE = 'a59078a08d769f8a729b89749b856c95836e987c5c937e66967a5a91795d9076578e73558976608b7255897155887053876d51856c50846b4e806a5180684d7f674c7c654b7b644a79634a776147765f46755f47745d45725c44705c466f5a436d58426b57406a553f68564167533e66513c62513e624f3b604d3a5e4c385d4a375b4b385b49365947355647365545345344335141314d41334c3d2e483c2f46392b4236293e3226382e23332a202e261d2b231b272019211c161d18141a1613|pcXZkanlddlZdknZVkwnnngixghlogvkohioggXgfZgZYfZcglfkfSWgWkSWhXWchdnWYdXVGGGGGIKNPZicoxrvswpwvvwtwvvvvvvvvtorcgZVQXRSSVXXXXXZZXUSQLSUZggZXPLKKKIGNIGGGILPcnz32wicZWVVVVWVYdVQRPKKQSfkocbZcdnnponohdRLKIIIIQKKIIKPUPIIKKLNQKKKNRWadfhkoxqnYPSSVZcghifcbRNKIIPWfSPRVdhkkigZXRKPRgtmrswvvxxzomvz312VkaXZghgcYUXYZbZrpiZPSWVccdgkiYXPNPgnWPKUZfghfaUQLYrtrvwvlkSPZSZPNSftvt4342wopngVNLLPVXSQPRUkngZVVhntrnnaggooncUZinlniWNLZpSIIPgnifWXRNUPVlpxvxs31454sphRKIILSVURPNQUXdigcflpwxxxxzwtcbYckpqogXUiNIGGKLNGIILPXacSXZlsstssptx52oYNIGILUUUQPRVYZVQPUShfow111zqgUQSYhoqqnqzSIIKIGGIKLKPYfq1xwlpssssqotvz5zdKIGINSVSPPSYZYVSRSUXZfptxvqicUQQVdlopx1fLbmSGGILRSRUZilfZYcz2xssnVl1tx32xgPKNRSPLLQXVUQSVdfcaZfipqqlhZRRUbiozxbZrtRGGGIQYcYaftxpnYZgptvnYZcnxxkfYfiffYYVYZccaXYYZdhfbWWckqsqpdZVWgz1vZXkWIGIIKLQaiox11ztpikz3wszvVclppplkfVYaYVPLSRSURVbghgcXSSYkqsssplkltwsplvKGGGKUPNUds23pnspgVSgq3xhiLVilihkolhflcZSWZZSKIIKUffdiiacpvzzz1xlglstxoNIGGOovnVVk342inpphVQUfv3zWVVivohnqqnngYNKLQPNUQKLLKLakliksxxtttspkntzwcPIGKk01whbx34pnoqqkUPScfczidfgt3zxvssppfQLQSPIIIIKLNIPdhfciptzxxtplkstpaPIILSWgnkgz41pvoptlUPScgXSdxtill23xvxzvgUQWYUNKKKIINLRclkablpssssligkqpZPKLNNSalknzxovsolnfUNQZdSKNx3zgfo1321xtnkkhZSNPUPKIIPYglcXVanqsttvlnkz3zRUdaURgkpzzflqpnnkaSNScdVKb222zZWktvsvxtnnolfbYfaRKIKPZZYUQUckstskWZz332zwogVVkvzxrWdpqsvsXRQWcZRLWlx1rgYcptxzxphihffgilgZXVQNLQVUPNVgqtqhRdxzxtxgcaZa023nWVcisztrclocfZVNUWYZRVUaltwvskkhcVchnncSSdUPKPUVSSXhvxtpbXakvhSPUhqz11taVYXfxqlnlnsphcbcXYMJEGLWdnppnnnhWRRioodVYbYRRPXfdhddvzx0sUUovkaRWnx110QQVSPh1xnkhntzsgUZcWHCCGLShqssqpohWPQdliaWdhdSWbkoolkhvz1ztgkhnllsxzz1xOILUQSx1zvkklsxzvgdXYCCCESpnhdiptodUNQUgfZahlcUUZpqnhcbinzzuskRhlcYqz0xVKKKPPSxxxwqnrjnpmZNUYHEEEJhNPSalpnaQPRQUaZgnniffhnpqkWNPflphQLKbifSKVWLGGIINSZtxxxtprhUaXKGcWOKKJXxnpptvskdTQQNOWZgllkkntvvwkYKKNSPIGGIQfdUIGGGIGGIQbnotzopx1pUcOEGbRYWadf41WSi1zueQRRKINXdgdgiptwxqhSKIKNLIIIIKdoRKIIIGGGNqz30vxpbksogPaTLctpbYn21ujjivujfPNQKGGKQZZcgnoqpldVKIIKKIGGGIUfZVXbGINiw121flokXTgktgkUQptthcgswfpwwvrekZJOKGGIIKWYbZZcihcQLIIKLIIKNLNUUPKPSnw2xwwnVbolRRPxrvkRNvotsxs51YrvmokYRVELKIIIIGKQLQUUXZYSLINRYhnmttohZhvz011sntpcUnpicWivn1fGNpntieo13oouo5747hNONLLKKGGGIKKNPSUSQVfgdZchluwxz1gbXqstwxo3455hdYcJPZKLdolfgZYu2zru1hfdi4ukPVZfLKIGGGIIKNUfgdQNVcYUXgflZcXZntwwoobhhnonckTRtkccqpnonoepxxxxrYZXgy1w0y0wkXIGIININQQSQPKQXfgYPKIKNRYdissssPGkhkluldNgrwu23xncbgwwgmx8ZWVZ8800werwMMNPOPHRQKKPRLKPdnnhXLQNNSXahostUE3uspnk4WTgtz25544zmgvzw24137998534451rMTMVVJEIIGIPQPLPYlnkfXQIKQWhWWeYgjw46u45313zy32275466454571359872ymemjbJHJJCEEIGKNKONKKKTYebWTPPYkbifkeeemw1366641vtvww0476886663yy28862ojnlllYNGGEHTMJJOOJJJHHHJOTTOOTTWdknjhllpmeer466442zwxmv45998654wy1453tplkiffccYZceYMJHHHHEEEEEEEHMMMMHHReolnnkkoqpssrx5775442zy4899+78511553vpplhfdgglhkeTMFECCCCCCCCCFFFHFEFFHMWjnnpppppvtvru357765522799999865441rtttnhffipvtoeMFBAAAABBBBDDDDCCDDFFFFHThqvvttttvxzvz1667654559999997553312zrshihosxxmTFCBAAABAAADBBBBBDBDBBACFMTtxxzxzzz1zzx0566676769+++/9864430zzrjjkosxzrjMFDBBDDDDBBBAABBDBAAAAABEMWmz1213331zy22234668747/+++97652z3ugYbejnu1wmTMFDDDDDDDBAABDBAAAAAAABBDFTer34555331wy3224588659+/++977772xYWPTYcku0rTMHDDDDDDDBBBBDBAAAAAAAAADDFMTe16887751zw1213478679+/+++9872jeJOOOTYmombMFFFDDDDDDDDDDBAAAAAAAAAABDFHTYy4888765yuxz147799+9+/++++92oTHJJJJOTfbYMFFDDDDDDBBDBBBBBAAAAAAAAABDDFMTmu4677763roux199++++//+9++9wvbPJHEGJOTTOHFDDDDDDBBBBBBBBBBBBAAAAABDDFFMTeo36777752mrw57+++++//+9+954xgHHHEEGHMOMHFDDDDBBBBBBBBBBBDBBBBDDDDFFFFHTbu27766641wxy48/+++///+++85ywrJHEECCEHJJHFDDBBBBBABBBBBDDDDDDDDDDDDDDFMTju4666555341386/+++////++62rvmjOJECCCHMOHFDBBBBBAAAABBBDDDDFFDDDDDDDFFMMem0465555564+9++////////672mmmbOMECCEHMTMHFDDCCCDCBBBDDFFFFFFFFFFFFFFHHMYjv05556667899+++///////98yeurmgjHEECEJOOMMHFHFHFFFHHHMMHHHHMHHMHHMHHHMOYmv12345677899++////////+90ruuwvWNGGCBHJTTOMMMMHMMMMMMMTMTTTTTTYTMMTMMMTTemx2345557899+/////////9640y1zvnWGEECEHOjjjmjeejjmjemmmmmmrmmmrmrjjYegggrr245677788999+////////9500wvuukeTNECHMjjyyyyyyyyyyywyyyyy0000y0ywwuuuwy0266899999999++////////+86yuujmmyrmjjrr000yyyyyyyyyyyyy0yy0000000yyyyyy02468+////++++++++//////+/8989968989896554535678767879989868779866755313257799+/+///////////', FU = 56, FV = 72; let face_ = null;
function faceAt(x, y, z, o) { // 頭的座標 → 顏色
  if (!face_) { const A = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/', p = Array.from({ length: 64 }, (_, i) => hex('#' + FACE.substr(i * 6, 6))); face_ = new Float32Array(FU * FV * 3); for (let i = 0; i < FU * FV; i++) face_.set(p[A.indexOf(FACE[385 + i])], i * 3); }
  const Y = (HO[0] - x) / HC, Z = (y - HO[1]) / HC, X = z / HC, c = Y > -4 ? mix(-.4, .9, cl((Y + 4) / 12)) : Y > -9 ? mix(-2.6, -.4, (Y + 9) / 5) : mix(-2.9, -2.6, cl((Y + 13.2) / 4.2)); let u = cl((8.2 - Y) / 21.4) * (FU - 1), v = Math.atan2(X, Z - c) / 6.28319; v = (v - Math.floor(v)) * FV - .5; if (v < 0) v += FV;
  const i = Math.min(FU - 2, Math.floor(u)), j = Math.floor(v), a = u - i, b = v - j, q = (i, j) => (i * FV + j % FV) * 3; for (let k = 0; k < 3; k++) o[k] = mix(mix(face_[q(i, j) + k], face_[q(i, j + 1) + k], b), mix(face_[q(i + 1, j) + k], face_[q(i + 1, j + 1) + k], b), a); return o;
}
const YG = { tan: hex('#a9835c'), br: hex('#785639'), dk: hex('#291c14'), wh: hex('#ece2d3'), bk: hex('#1b1716') }, W3 = (c, v) => c.map((q, i) => q * v[i]);
const limbs = L => { // 每一節從虎斑（-1）到白底小斑點（1.4）：前腳慢慢散開，後腳大腿就白了
  const o = L.map(() => [-1, -1]); let a = -1; const done = b => { if (a < 0) return; const back = L[a][4] === 'thigh', len = []; let s = 0; for (let i = a; i < b; i++) { const q = L[i]; len.push(s); s += Math.hypot(q[2][0] - q[0][0], q[2][1] - q[0][1], q[2][2] - q[0][2]); } len.push(s); const g = t => back ? mix(-.75, 1.25, cl(t * 2.3)) : t < .3 ? mix(-.55, .2, t / .3) : mix(.2, 1.3, (t - .3) / .7); for (let i = a; i < b; i++) o[i] = [g(len[i - a] / s), g(len[i - a + 1] / s)]; a = -1; };
  L.forEach((q, i) => { const n = q[4], leg = n === 'leg' || n === 'thigh' || n === 'paw'; if (a >= 0 && (!leg || L[i - 1][4] === 'paw' && n !== 'paw')) done(i); if (a < 0 && leg) a = i; if (n === 'chest') o[i] = [.3, .6]; if (n === 'tail') o[i] = [mix(-.9, 1, q[5]), mix(-.9, 1, q[6])]; }); done(L.length); return o;
};
const dots = (x, y, z, s, keep, r0, r1) => { x *= s; y *= s; z *= s; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k; if (h3(a + 91, b, c) > keep) continue; const d = Math.hypot(a + h3(a, b, c) - x, b + h3(a, b + 57, c) - y, c + h3(a, b, c + 31) - z) - r0 - r1 * h3(a, b + 7, c + 9) ** 1.6; if (d < m) m = d; } return m; };

function hide(name, H, fine) { // 皮：形狀、毛色一次做好。先用細格子，顏色平的地方再併成粗的，點留給臉和斑點
  const P = POSE[name], T0 = P.coat ? { ...YG, tan: hex(P.coat.gold), br: hex(P.coat.tan), dk: hex(P.coat.dark) } : YG, tint = P.coat ? [1.3, .92, .66] : [1.07, .99, .89], [hx, hy, hz, tilt, turn, roll = 0] = P.head, ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(turn), sy = Math.sin(turn), cr = Math.cos(roll), sr = Math.sin(roll), dn = P.dn, hq = [0, 0, 0];
  const toH = (x, y, z) => { x -= hx; y -= hy; z -= hz; const X = x * cy - z * sy, Z = x * sy + z * cy, Y = -X * st + y * ct; hq[0] = X * ct + y * st; hq[1] = Y * cr + Z * sr; hq[2] = -Y * sr + Z * cr; return hq; };
  const L = P.seg, n0 = L.length, g_ = limbs(L), soft = { body: .07, chest: .07, neck: .09, thigh: .06, leg: .03, paw: .02, tail: .03, head: .055 }, E = L.map(s => { const [a, ra, b, rb] = s, x = b[0] - a[0], y = b[1] - a[1], z = b[2] - a[2]; return [a[0], a[1], a[2], x, y, z, 1 / (x * x + y * y + z * z), ra, rb - ra]; }), tt = new Float32Array(n0 + 1), open = P.mouth;
  const one = (i, x, y, z) => { if (i === n0) { const q = toH(x, y, z), r = Math.hypot(q[0] - .1, q[1], q[2]); return r > .55 ? r - .4 : skullD(q[0], q[1], q[2], open); } const e = E[i]; x -= e[0]; y -= e[1]; z -= e[2]; const t = tt[i] = cl((x * e[3] + y * e[4] + z * e[5]) * e[6]); return Math.sqrt((x - e[3] * t) ** 2 + (y - e[4] * t) ** 2 + (z - e[5] * t) ** 2) - e[7] - e[8] * t; };
  const kind = i => i === n0 ? 'head' : L[i][4], K = Float32Array.from({ length: n0 + 1 }, (_, i) => soft[kind(i)] || .03), D = (A, x, y, z) => { let d = 9; for (const i of A) { const e = one(i, x, y, z), k = K[i], h = Math.max(k - Math.abs(d - e), 0) / k; d = Math.min(d, e) - h * h * k * .25; } return Math.max(d, -y + .004); };
  const lo = [9, 9, 9], hi = [-9, -9, -9], all = Array.from({ length: n0 + 1 }, (_, i) => i); for (const s of L) for (const [q, r] of [[s[0], s[1]], [s[2], s[3]]]) for (let i = 0; i < 3; i++) { lo[i] = Math.min(lo[i], q[i] - r - .05); hi[i] = Math.max(hi[i], q[i] + r + .05); } { const f = [ct * cy, st, -ct * sy]; for (let i = 0; i < 3; i++) { const q = [hx, hy, hz][i], n = q + f[i] * .33; lo[i] = Math.min(lo[i], q - .27, n - .13); hi[i] = Math.max(hi[i], q + .27, n + .13); } } lo[1] = Math.max(lo[1], -.06);
  const N = lo.map((v, i) => Math.ceil((hi[i] - v) / H / 4) * 4 + 1), id = (i, j, k) => i + N[0] * (j + N[1] * k), F = new Float32Array(N[0] * N[1] * N[2]).fill(1), bl = [(N[0] - 1) / 4 + 1, (N[1] - 1) / 4 + 1], near = new Map(), R = H * 3.5, ds = new Float32Array(n0 + 1);
  for (let k = 0; k < N[2]; k += 4) for (let j = 0; j < N[1]; j += 4) for (let i = 0; i < N[0]; i += 4) { const x = lo[0] + (i + 1.5) * H, y = lo[1] + (j + 1.5) * H, z = lo[2] + (k + 1.5) * H; let m = 9; for (const a of all) { const e = ds[a] = one(a, x, y, z); if (e < m) m = e; } const far = m > R + .02 || m < -R - .07, A = far ? null : all.filter(a => ds[a] < m + 2 * R + .09); if (A) near.set(i / 4 + bl[0] * (j / 4 + bl[1] * (k / 4)), A); for (let c = k; c < Math.min(k + 4, N[2]); c++) for (let b = j; b < Math.min(j + 4, N[1]); b++) for (let a = i; a < Math.min(i + 4, N[0]); a++) F[id(a, b, c)] = A ? D(A, lo[0] + a * H, lo[1] + b * H, lo[2] + c * H) : Math.max(m, -(lo[1] + b * H) + .004); }
  const V = [], VA = [], cell = [], NG = [], vi = new Int32Array(F.length).fill(-1), EG = [[0, 1], [2, 3], [4, 5], [6, 7], [0, 2], [1, 3], [4, 6], [5, 7], [0, 4], [1, 5], [2, 6], [3, 7]], f = new Float32Array(8);
  for (let k = 0; k < N[2] - 1; k++) for (let j = 0; j < N[1] - 1; j++) for (let i = 0; i < N[0] - 1; i++) { let m = 0; for (let c = 0; c < 8; c++) { f[c] = F[id(i + (c & 1), j + (c >> 1 & 1), k + (c >> 2))]; if (f[c] < 0) m |= 1 << c; } if (!m || m === 255) continue;
    let x = 0, y = 0, z = 0, n = 0; for (const [a, b] of EG) if ((f[a] < 0) !== (f[b] < 0)) { const t = f[a] / (f[a] - f[b]); x += mix(a & 1, b & 1, t); y += mix(a >> 1 & 1, b >> 1 & 1, t); z += mix(a >> 2, b >> 2, t); n++; }
    x /= n; y /= n; z /= n; n = 1; for (const [a, b, c, u, v] of [[1, 2, 4, y, z], [2, 1, 4, x, z], [4, 1, 2, x, y]]) NG.push((f[a] - f[0]) * (1 - u) * (1 - v) + (f[a + b] - f[b]) * u * (1 - v) + (f[a + c] - f[c]) * (1 - u) * v + (f[7] - f[b + c]) * u * v); // 朝哪邊：直接從格子上的數字算
    vi[id(i, j, k)] = V.length / 3; V.push(lo[0] + (i + x / n) * H, lo[1] + (j + y / n) * H, lo[2] + (k + z / n) * H); VA.push(near.get((i >> 2) + bl[0] * ((j >> 2) + bl[1] * (k >> 2))) || all); cell.push((i >> 1) + 512 * ((j >> 1) + 512 * (k >> 1))); }
  const I = [], quad = (a, b, c, d, s) => s ? I.push(a, b, c, a, c, d) : I.push(a, c, b, a, d, c);
  for (let k = 1; k < N[2] - 1; k++) for (let j = 1; j < N[1] - 1; j++) for (let i = 1; i < N[0] - 1; i++) { const a = F[id(i, j, k)] < 0;
    if (a !== F[id(i + 1, j, k)] < 0) quad(vi[id(i, j - 1, k - 1)], vi[id(i, j, k - 1)], vi[id(i, j, k)], vi[id(i, j - 1, k)], a);
    if (a !== F[id(i, j + 1, k)] < 0) quad(vi[id(i - 1, j, k - 1)], vi[id(i - 1, j, k)], vi[id(i, j, k)], vi[id(i, j, k - 1)], a);
    if (a !== F[id(i, j, k + 1)] < 0) quad(vi[id(i - 1, j - 1, k)], vi[id(i, j - 1, k)], vi[id(i, j, k)], vi[id(i - 1, j, k)], a); }
  // ── 毛色 ──
  const [A, B] = P.axis, ax = B.map((v, i) => v - A[i]), al = Math.hypot(...ax), n = V.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), fc = [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const x = V[i * 3], y = V[i * 3 + 1], z = V[i * 3 + 2], a = VA[i], gx = NG[i * 3], gy = NG[i * 3 + 1], gz = NG[i * 3 + 2], gl = Math.hypot(gx, gy, gz) || 1, nx = gx / gl, ny = gy / gl, nz = gz / gl; nor.set([nx, ny, nz], i * 3);
    let W = 0, g = 0, hd = 0, body = 0, neck = 0, paw = 0, tail = 0, leg = 0; for (const q of a) { const d = Math.max(0, one(q, x, y, z)), u = Math.exp(-d / .018), k = kind(q); W += u; if (k === 'head') { hd += u; g -= u; continue; } const t = tt[q], G = g_[q]; g += u * mix(G[0], G[1], t); if (k === 'neck') neck += u; else if (k === 'paw') paw += u * t; else if (k === 'tail') tail += u; else if (k === 'body' || k === 'chest') body += u; if (k === 'leg' || k === 'paw' || k === 'thigh') leg += u; } g /= W; hd /= W; body /= W; neck /= W; paw /= W; tail /= W; leg /= W;
    const s = ((x - A[0]) * ax[0] + (y - A[1]) * ax[1] + (z - A[2]) * ax[2]) / al, big = noise(x * 4 + 7, y * 4, z * 4), mid = noise(x * 13 + 5, y * 11, z * 13), fin = noise(x * 34, y * 30 + 3, z * 34), tiny = noise(x * 75, y * 70, z * 75 + 2);
    // 虎斑：一道一道往下掛，會斷、會岔，深淺不一
    const l0 = s * al, u = l0 * 104 + big * 4.2 + mid * 2.1, brk = noise(l0 * 7 + 3, y * 15, z * 15), S = .8 * Math.sin(u) + 1.25 * noise(l0 * 31 + big * 1.5, y * 9 + 5, z * 9) + .5 * mid + .5 * fin, cut = sm(-.85, -.32, brk + .25 * mid), bb = sm(-.75, .5, noise(x * 3 + 11, y * 3, z * 3 + 4)); let c = mx(T0.tan, T0.br, sm(-.5, .6, noise(x * 9 + 2, y * 6, z * 9) + .45 * fin)); c = mx(c, T0.dk, sm(-.05, .42, S) * cut * (.72 + .25 * bb));
    if (tail > .3) c = mx(c, T0.dk, tail * sm(.1, .8, Math.sin(u * 2.6)) * .6);
    // 白底和斑點：g 越小斑點越大、連成一片，就變回虎斑
    const under = sm(-.25, -.85, dn ? -nz : ny), bel = body * under; let G = Math.max(g, mix(-1, .42, bel)) + .30 * noise(x * 8, y * 8, z * 8 + 6) + .1 * mid; { const w = (body + neck * .8 + leg * .35) * sm(-.1, .5, nx) * sm(.07, -.08, y - (P.seg[3][0][1] - .02)); G = Math.max(G, mix(-1, .62, w) + .5 * mid + .3 * big); G = Math.max(G, mix(-1, .1, body * sm(-.18, -.36, s - .45 * al)) + .7 * mid + .2 * fin); }
    if (G > -.85) { const k = sm(1.15, -.15, G), v = Math.min(dots(x + 3, y, z, 23, .72, .17 + k * .62, .36), dots(x, y + 5, z, 40, .5, .2 + k * .35, .3) + .06), sp = sm(.12, -.12, v), wh = mx(mx(T0.br, T0.wh, .74), T0.wh, sm(.1, 1.1, G + .25 * mid)).map(q => q * (.93 + .10 * fin)), dk = mx(T0.br, T0.dk, cl(.62 + .5 * mid)).map(q => q * .92); let q = mx(wh, mx(c, dk, sm(-.3, .45, G)), sp * .94); if (bel > .3) q = mx(q, W3(T0.wh, [.8, .67, .56]), (bel - .3) * .4 * (1 - sp)); c = mx(c, q, sm(-.72, -.18, G)); }
    c = mx(c, T0.bk, sm(.55, .95, paw + .34 * mid + .2 * fin) * .85); // 腳趾是黑的
    if (hd > .02) { const [a1, b1, c1] = toH(x, y, z); faceAt(a1, b1, c1, fc); const l = 1 + .12 * fin; { const m = (fc[0] * .3 + fc[1] * .6 + fc[2] * .1) / .105, g = .92 * m ** .42; for (let j = 0; j < 3; j++) fc[j] *= g; } let q = [fc[0] * tint[0] * l, fc[1] * tint[1] * l, fc[2] * tint[2] * l]; q = mx(q, T0.bk, sm(.11, .2, a1 + .03 * mid) * sm(.044, .012, Math.abs(c1 + .005) + .012 * mid + .006 * fin - .3 * Math.max(0, a1 - .31)) * sm(-.08, -.05, b1 + .1 * (a1 - .2)) * .8); const ed = Math.hypot(a1 - EYE.p[0], b1 - EYE.p[1], Math.abs(c1) - EYE.p[2]); q = mx(q, T0.bk.map(v => v * .55), sm(EYE.r * 1.5, EYE.r * 1.2, ed)); c = mx(c, q, sm(.25, .75, hd)); }
    const l = 1 + tiny * .10; col.set([c[0] * l, c[1] * l, c[2] * l], i * 3);
  }
  // ── 併：兩格合一格，顏色差不多、又是平的地方才併 ──
  const map = Int32Array.from({ length: n }, (_, i) => i); if (!fine) { const C = new Map(); for (let i = 0; i < n; i++) { const c = cell[i], q = C.get(c); q ? q.push(i) : C.set(c, [i]); } for (const q of C.values()) if (q.length > 1) { const m = new Float32Array(9); for (const i of q) for (let j = 0; j < 3; j++) { m[j] += V[i * 3 + j] / q.length; m[3 + j] += nor[i * 3 + j] / q.length; m[6 + j] += col[i * 3 + j] / q.length; } const lm = m[6] * .3 + m[7] * .6 + m[8] * .1; const hq_ = toH(m[0], m[1], m[2]), tl = Math.hypot(hq_[0] - .1, hq_[1], hq_[2]) < .34 ? [.02, .26] : [.028, .4]; let ok = Math.hypot(m[3], m[4], m[5]) > .93; for (const i of q) if (Math.abs(col[i * 3] * .3 + col[i * 3 + 1] * .6 + col[i * 3 + 2] * .1 - lm) > tl[0] + lm * tl[1]) { ok = false; break; } if (!ok) continue; const k = q[0], h = Math.hypot(m[3], m[4], m[5]); const d = D(VA[k], m[0], m[1], m[2]); for (let j = 0; j < 3; j++) { nor[k * 3 + j] = m[3 + j] / h; V[k * 3 + j] = m[j] - m[3 + j] / h * d; col[k * 3 + j] = m[6 + j]; } for (const i of q) map[i] = k; } }
  const J = []; for (let i = 0; i < I.length; i += 3) { const a = map[I[i]], b = map[I[i + 1]], c = map[I[i + 2]]; if (a !== b && b !== c && a !== c) J.push(a, b, c); }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setIndex(J);
  return { G: G.toNonIndexed(), P, tilt, turn, roll, D: (x, y, z) => D(all, x, y, z) };
}
// 耳朵：高、直、葉子形，尖端圓的；外面黑，裡面黑裡帶一點暖
const EI = { I: [3.2, 1.7, 5], O: [5, 3.4, .6], M: [6.5, 1.6, 5.2], T: [7.6, 1.9, 9.9], w: [1.12, .45, -.8] }, EB = [(EI.I[0] + EI.O[0]) / 2, (EI.I[1] + EI.O[1]) / 2, (EI.I[2] + EI.O[2]) / 2];
export const EARP = [HO[0] - EB[1] * HC, HO[1] + EB[2] * HC, EB[0] * HC]; // 耳根
function leaf(side, turn = [0, 0, 0], big = 1.45, coat) {
  const U = 10, R = 13, V = [], N = [], C = [], pt = (u, v) => { const w = cl(v), o = []; for (let i = 0; i < 3; i++) { const mid = (1 - w) ** 2 * EB[i] + 2 * w * (1 - w) * EI.M[i] + w * w * EI.T[i] + Math.min(v, 0) * (EI.M[i] - EB[i]) * 1.2, h = (1 - w ** 1.1) * (EI.O[i] - EI.I[i]) / 2 + w ** 1.1 * EI.w[i] * 1.35; o[i] = mid + u * h * (1 + .2 * Math.sin(Math.PI * Math.min(1, w * 1.15)) ) * Math.max(0, 1 - w ** 3) ** .68 * (1 + .1 * Math.sin(Math.PI * w)); } const c = (1 - u * u) * ((1 - w) ** .6 * 1.7 + .12) * (v < 0 ? 1 + v * 2 : 1); o[0] -= .25 * c; o[1] += c; o[2] -= .05 * c; return new T.Vector3(...o); };
  const M = new T.Matrix4().compose(new T.Vector3(EARP[0], EARP[1], side * EARP[2]), new T.Quaternion().setFromEuler(new T.Euler(turn[0] + side * -.13, turn[1], turn[2], 'YXZ')), new T.Vector3(big, big, big)), base = new T.Vector3(...EB), P = [], Q = [], a = new T.Vector3(), b = new T.Vector3(); // 公分 → 頭的座標
  const out = v => new T.Vector3(-v.y, v.z, v.x * side), uv = (i, j) => [i / U * 2 - 1, -.12 + 1.12 * (j / R) ** .9]; for (let j = 0; j <= R; j++) for (let i = 0; i <= U; i++) { const [u, v] = uv(i, j), p = pt(u, v), e = .02; a.copy(pt(u + e, Math.min(.95, v))).sub(pt(u - e, Math.min(.95, v))); b.copy(pt(u, Math.min(.96, v + e))).sub(pt(u, Math.min(.96, v + e) - 2 * e)); const m = a.clone().cross(b).normalize(); if (m.y > 0) m.negate(); P.push(p); Q.push(m); }
  for (const s of [1, -1]) for (let j = 0; j < R; j++) for (let i = 0; i < U; i++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], w = (s > 0) === side > 0 ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const t of w) { const [x, y] = q[t], k = y * (U + 1) + x, [u, v] = uv(x, y), th = .16 * Math.sqrt(Math.max(0, 1 - u * u)) * s, p = P[k].clone().addScaledVector(Q[k], th).sub(base).multiplyScalar(HC), m = Q[k].clone().multiplyScalar(s); V.push(...out(p).toArray()); N.push(...out(m).toArray()); const au = Math.abs(u), n = noise(u * 3 + side * 5, v * 9, s * 3); C.push(...(s > 0 ? mx(mx(hex('#2b2320'), hex('#6d5149'), (1 - au) ** .7 * sm(.0, .25, v) * sm(.92, .45, v)), YG.bk, sm(.2, -.08, v) * .6) : mx(mx(YG.bk, YG.br, sm(.2, -.06, v) * .5), YG.dk, .3 + .4 * n))); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('normal', new T.BufferAttribute(new Float32Array(N), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.applyMatrix4(M); return g;
}

// 睡著的眼睛：上下眼皮沒閉緊，中間一條白白的、帶點粉紅。腳掌的肉球朝外
function nap(k, hd, out, shut) {
  const [ex, ey, ez] = EYE.p, q = EYE.r;
  if (shut) for (const s of [1, -1]) k.tube([[-.034, .014, .026], [-.02, .002, .0325], [0, -.005, .0335], [.018, -.003, .027], [.03, .008, .015]].map(([x, y, z]) => [ex + x, ey + y, (ez + z) * s]), .0048, '#120d0b', { seg: 18 }); // 眼睛全閉（深夜在外面睡的時候）
  else for (const s of [1, -1]) { const o = { ry: -.42 * s, rz: .3, order: 'YXZ' }, f = (r, c, u, v, sx, sy, sz) => k.sph(r, c, { x: ex + .0125 * 1 + u, y: ey + v, z: (ez + .0125) * s, sx, sy, sz, ...o }); f(.029, '#0d0a09', -.006, 0, 1.05, .56, .92); f(.0225, '#dcc0b6', .0, -.0035, 1.0, .30, .98); f(.0085, '#c98a80', .0165, .002, .9, .6, 1.1); k.tube([[-.032, .012, .03], [-.016, .0165, .036], [.004, .014, .036], [.022, .006, .027]].map(([x, y, z]) => [ex + x, ey + y, (ez + z) * s]), .0052, '#120d0b', { seg: 14 }); for (let i = 0; i < 7; i++) k.tube([[.285 + i % 4 * .02, -.065 - (i >> 2) * .02, .046 * s], [.3 + i % 4 * .024, -.072 - i * .004, .088 * s], [.292 + i % 4 * .032, -.095 - i * .006, .13 * s]], .0008, '#2a221e', { seg: 5 }); }
  k.base = out; const pad = (x, y, z, r, sy = 1, sx = 1) => k.sph(r, '#2b2320', { x, y, z, sz: .55, sy, sx, rx: -.3 }); pad(.655, .088, .418, .03, .8, 1.15); [[-.052, .058, .0185], [-.021, .036, .0205], [.017, .034, .0205], [.05, .054, .0185]].forEach(([a, y, r]) => pad(.655 + a, y, .446 - Math.abs(a) * .28, r, 1.2)); k.base = hd;
}

const tint = (g, f) => { // 自己算顏色的小零件：f(點在自己座標的哪裡) → 顏色
  g = g.index ? g.toNonIndexed() : g; g.deleteAttribute('uv'); const p = g.attributes.position, c = new Float32Array(p.count * 3); for (let i = 0; i < p.count; i++) c.set(f(p.getX(i), p.getY(i), p.getZ(i)), i * 3); g.setAttribute('color', new T.BufferAttribute(c, 3)); return g;
};
const glue = (k, i) => { const L = k.solid.splice(i); k.solid.push(L.length > 1 ? T.mergeGeometries(L) : L[0]); }; // 從第 i 塊起黏成一塊
const BLK = hex('#0f0c0b'), IRI = hex('#65422a'), IRD = hex('#301d12'), LID = hex('#2a211c');
function eye(k, hd, s) { // 一隻眼睛三塊：眼球、上下眼皮、反光
  const r = EYE.r, F = new T.Matrix4().compose(new T.Vector3(EYE.p[0], EYE.p[1], EYE.p[2] * s), new T.Quaternion().setFromEuler(new T.Euler(0, -.33 * s, .06, 'YXZ')), new T.Vector3(1, 1, 1)).premultiply(hd), put = g => k.solid.push(g.applyMatrix4(F));
  const ball = new T.SphereGeometry(r, 18, 12); ball.rotateZ(-Math.PI / 2); put(tint(ball, (x, y, z) => { const a = Math.acos(cl(x / r, -1, 1)); return a < .47 ? BLK : a < .92 ? mx(IRD, IRI, sm(.35, -.5, y / r)) : BLK; }));
  const i = k.solid.length; for (const [d, t] of [[1, .46], [-1, -.55]]) { const g = new T.SphereGeometry(r * 1.075, 16, 5, 0, Math.PI * 2, 0, Math.PI / 2); if (d < 0) g.rotateX(Math.PI); g.rotateZ(t); put(tint(g, (x, y, z) => mx(BLK, LID, sm(.25, .9, Math.abs(y) / r)))); } glue(k, i);
  const h = new T.SphereGeometry(r * .13, 8, 6); h.translate(r * .90, r * .36, r * .2); put(tint(h, () => [.95, .95, .95]));
}
export function marumaru(k, pose = 'stand', small = false) { // small：整個月那一頁用的，格子粗一點
  const P = POSE[pose], keep = k.base, out = new T.Matrix4().compose(new T.Vector3(P.off[0], 0, P.off[1]), new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0)), new T.Vector3(P.scale, P.scale, P.scale)); if (keep) out.premultiply(keep);
  const { G, D, tilt, turn, roll } = P.skull ? skin(pose, small ? .042 : P.grid || .022) : hide(pose, small ? .03 : .0155, small);
  G.applyMatrix4(out); k.solid.push(G); const hd = out.clone().multiply(new T.Matrix4().compose(new T.Vector3(...P.head.slice(0, 3)), new T.Quaternion().setFromEuler(new T.Euler(roll, turn, tilt, 'YZX')), new T.Vector3(1, 1, 1))); if (P.face) { P.face(k, out, hd); k.base = keep; return; }
  (P.nap ? [[1, [.25, .1, .1]], [-1, [-.1, .2, .5]]] : [[1], [-1]]).forEach(([s, t]) => { const at = new T.Vector3(EARP[0], EARP[1], s * EARP[2]).applyMatrix4(hd), g = leaf(s, t).applyMatrix4(hd); if (k.tag && !P.nap) k.tag.push([k.solid.length, s > 0 ? 0 : 1, at]); if (P.nap && s > 0) k.ear = { i: k.solid.length, a: at }; k.solid.push(g); });
  k.base = hd; if (P.nap) nap(k, hd, out, P.shut); else for (const s of [1, -1]) eye(k, hd, s);
  { const i = k.solid.length, g = tint(new T.SphereGeometry(.0305, 18, 14), (x, y, z) => Math.hypot((x - .02) * .6, y + .004, Math.abs(z) - .0135) < .0085 ? [.003, .003, .003] : [.013, .0115, .011]); g.scale(.82, .78, 1.02); g.translate(HO[0] + 12.5 * HC, HO[1] - 2.02 * HC, 0); k.solid.push(g.applyMatrix4(hd)); // 鼻子和嘴線黏成一塊
    if (!P.mouth) for (const s of [1, -1]) k.tube([[0, -12.9, -3.3], [.12, -12.7, -4.15], [.85, -12.15, -4.55], [1.8, -10.6, -4.6], [2.55, -8.2, -4.3], [2.95, -5.9, -3.8], [2.9, -4.6, -3.4]].map(([x, y, z]) => [HO[0] - y * HC, HO[1] + z * HC, x * HC * s]), 0.0027, '#0f0c0b', { seg: 14 }); glue(k, i); }
  if (P.mouth && k.tag) k.tag.push([k.solid.length, 2, new T.Vector3(.2, -.1, .012).applyMatrix4(hd)], [k.solid.length + 1, 2, new T.Vector3(.2, -.1, .012).applyMatrix4(hd)]); if (P.mouth) k.cap(.034, .13, '#d9828a', { x: .265, y: -.14, z: .012, rz: 1.35, sz: 1.25, sx: .42 }).cap(.033, .08, '#d9828a', { x: .355, y: -.185, z: .016, rz: .35, sz: 1.25, sx: .4 });
  // 細銀鍊子：沿著脖子的表面走
  const [nx, ny, r, a] = P.neck, L = small ? 0 : 44, ring = new T.TorusGeometry(.0122, .0029, 4, 6), M = new T.Matrix4().compose(new T.Vector3(nx, ny, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, a)), new T.Vector3(1, 1, 1)), v = new T.Vector3(); k.base = out.clone().multiply(M);
  const far = L && Array.from({ length: L }, (_, i) => { const t = i / L * Math.PI * 2; for (let q = .08; q < .3; q += .004) { v.set(-Math.cos(t) * q, -.012 * Math.cos(t), Math.sin(t) * q).applyMatrix4(M); if (D(v.x, v.y, v.z) > .009) return Math.min(q, r * 1.75); } return r * 1.75; });
  for (let i = 0; i < L; i++) { const t = i / L * Math.PI * 2, c = Math.cos(t), s = Math.sin(t), q = far[i] * .5 + (far[(i + 1) % L] + far[(i + L - 1) % L]) * .25; k.add(ring, '#a9aeb2', { x: c * q * -1, y: -.012 * c, z: s * q, rx: i % 2 ? 1.57 : .5, ry: Math.PI / 2 - Math.atan2(s, -c), sx: 1.25, order: 'YXZ' }); }
  if (P.coat) { const b = k.base; k.base = b.clone().multiply(new T.Matrix4().makeTranslation(-.012, .05, 0)); k.tag?.push([k.solid.length, 3], [k.solid.length + 1, 4]); k.tor(r - .008, .021, '#4a2f20', { rx: Math.PI / 2, sz: 1.5 }).box(.035, .05, .012, '#b9b2a4', { x: 0, z: r + .008, r: .004 }); k.base = b; } // 皮項圈
  k.base = keep;
}

// 同一個點只留一份，手機少算好幾倍。cnt：每一塊各有幾點（一塊一塊分開併，順序不變），會改成併完的數目
export function weld(g, cnt) {
  const A = g.attributes, P = A.position.array, N = A.normal.array, C = A.color.array, n = A.position.count, I = new Uint16Array(n), keep = []; let i = 0, st = 0; for (let c = 0; c < cnt.length; c++) { const m = new Map(), k0 = keep.length, e = st + cnt[c]; for (; i < e; i++) { const a = i * 3, k = Math.round(P[a] * 3e4) + 1e5 + (Math.round(P[a + 1] * 3e4) + 1e5) * 2e5 + ',' + (Math.round(P[a + 2] * 3e4) + 1e5 + ((Math.round(N[a] * 12) + 12) + (Math.round(N[a + 1] * 12) + 12) * 25 + (Math.round(N[a + 2] * 12) + 12) * 625) * 2e5) + (C[a] * 999 | 0); let j = m.get(k); if (j === undefined) { j = keep.length; m.set(k, j); keep.push(i); } I[i] = j; } st = e; cnt[c] = keep.length - k0; }
  if (keep.length > 65535) return g; const o = new T.BufferGeometry(); for (const a of ['position', 'normal', 'color']) { const s = A[a].array, q = new Float32Array(keep.length * 3); keep.forEach((i, j) => { q[j * 3] = s[i * 3]; q[j * 3 + 1] = s[i * 3 + 1]; q[j * 3 + 2] = s[i * 3 + 2]; }); o.setAttribute(a, new T.BufferAttribute(q, 3)); } o.setIndex(new T.BufferAttribute(I, 1)); g.dispose(); return o;
}
export const FZ = .4; // 毛要多清楚：花紋已經很細，太重會蓋掉

// 毛一根一根的：黑的底、亮的尖。只在靠近看得出來的時候算
export const fur = s => { s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
uniform float fz;varying vec3 vR,vN;float fh(vec3 p){p=fract(p*.3183+.1);p*=17.;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}
float fn(vec3 x){vec3 p=floor(x),f=fract(x);f=f*f*(3.-2.*f);return mix(mix(mix(fh(p),fh(p+vec3(1,0,0)),f.x),mix(fh(p+vec3(0,1,0)),fh(p+vec3(1,1,0)),f.x),f.y),mix(mix(fh(p+vec3(0,0,1)),fh(p+vec3(1,0,1)),f.x),mix(fh(p+vec3(0,1,1)),fh(p+vec3(1,1,1)),f.x),f.y),f.z);}`).replace('#include <color_fragment>', `#include <color_fragment>
if(fz>0.){vec3 n=normalize(vN);float w=fn(vR*7.)*2.-1.;vec3 d=vec3(1.,-.38+w*.45,w*.4);d=normalize(d-n*dot(d,n)+vec3(1e-4));float t=0.,u=0.;for(int i=0;i<6;i++){vec3 q=vR+d*float(i)*.0025;t+=fn(q*500.);if(i<4)u+=fn(q*230.+9.);}t=(t/6.-.5)*2.6+(u/4.-.5)*1.3+.52;vec3 c=diffuseColor.rgb;float l=dot(c,vec3(.3,.6,.1)),k=smoothstep(.012,.05,l)*step(c.b,c.g*.985)*(1.-smoothstep(1.1,3.2,length(fwidth(vR))*230.));diffuseColor.rgb=mix(c,mix(c*.36,c*1.3+vec3(.1,.07,.036)*(1.-smoothstep(.2,.5,l)),smoothstep(.2,.8,t)),fz*k);}`); };

// 兩張皮互換：一點一點換過去
export const DITHER = (s, q) => { s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float uF;').replace('#include <clipping_planes_fragment>', `#include <clipping_planes_fragment>\n{float n=fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))));if(${q})discard;}`); };

// 會動的丸丸：頭和尾巴在皮上各有一個關節
const pups = {};
export function pup(Kit, mats) {
  const make = pose => {
    if (pose === 'lie') pose = 'bed'; const k = new Kit(); marumaru(k, pose); const E = k.ear, P = POSE[pose], cnt = k.solid.map(q => q.attributes.position.count); let g = k.build().solid; if (!P.skull) g = weld(g, cnt); const i0 = E && cnt.slice(0, E.i).reduce((s, q) => s + q, 0), i1 = E && i0 + cnt[E.i], q = g.attributes.position, n = q.count, rig = new Float32Array(n * 2), to = ([x, y, z]) => new T.Vector3(-x * P.scale + P.off[0], y * P.scale, -z * P.scale + P.off[1]);
    if (E) { const v = new T.Vector3(); for (let i = i0; i < i1; i++) rig[i * 2] = sm(.02, .13, v.fromBufferAttribute(q, i).distanceTo(E.a)); g.setAttribute('rig', new T.BufferAttribute(rig, 2)); return { g, neck: E.a, tail: E.a }; } // 睡著的時候只有一隻耳朵會動
    const nk = P.seg.find(z => z[4] === 'neck'), a = to(nk[0]), b = to(nk[2]), d = b.clone().sub(a), L = d.length(); d.divideScalar(L); const tl = P.seg.filter(z => z[4] === 'tail').map(z => [to(z[0]), to(z[2])]), t0 = tl[0][0], v = new T.Vector3(), w = new T.Vector3();
    for (let i = 0; i < n; i++) { v.fromBufferAttribute(q, i); const t = w.copy(v).sub(a).dot(d) / L; rig[i * 2] = sm(.05, .95, t); let best = 9, along = 0, sum = 0; for (const [p0, p1] of tl) { const l = p0.distanceTo(p1), u = cl(w.copy(v).sub(p0).dot(p1.clone().sub(p0)) / (l * l)), e = w.copy(p0).lerp(p1, u).distanceTo(v); if (e < best) { best = e; along = sum + l * u; } sum += l; } rig[i * 2 + 1] = best < .09 && t < .05 ? sm(.02, .16, along) : 0; }
    g.setAttribute('rig', new T.BufferAttribute(rig, 2)); return { g, neck: a.clone().lerp(b, .35), tail: t0 };
  };
  const u = { nk: { value: new T.Vector3() }, tl: { value: new T.Vector3() }, hd: { value: new T.Vector3() }, tw: { value: 0 }, fz: { value: 0 }, uF: { value: 0 } }, m = mats.solid.clone(); m.userData.rig = () => u;
  m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>
attribute vec2 rig;uniform vec3 nk,tl,hd;uniform float tw;varying vec3 vR,vN;
mat3 ry(float a){float c=cos(a),s=sin(a);return mat3(c,0.,-s,0.,1.,0.,s,0.,c);}mat3 rx(float a){float c=cos(a),s=sin(a);return mat3(1.,0.,0.,0.,c,s,0.,-s,c);}mat3 rz(float a){float c=cos(a),s=sin(a);return mat3(c,s,0.,-s,c,0.,0.,0.,1.);}`).replace('#include <beginnormal_vertex>', `#include <beginnormal_vertex>
mat3 hm=ry(hd.x*rig.x)*rz(hd.y*rig.x)*rx(hd.z*rig.x);mat3 tm=ry(tw*rig.y);objectNormal=tm*(hm*objectNormal);`).replace('#include <begin_vertex>', `#include <begin_vertex>
vR=position;vN=normal;transformed=hm*(transformed-nk)+nk;transformed=tm*(transformed-tl)+tl;`);
    // 睡著時鏡頭靠很近：毛一根一根的，黑的底、金的尖
    fur(s); DITHER(s, 'n<uF'); }; m.customProgramCacheKey = () => 'pup';
  const poses = pups, mesh = new T.Mesh(new T.BufferGeometry(), m); mesh.castShadow = true; const grp = new T.Group(); grp.add(mesh);
  const o = { group: grp, mesh, fade: u.uF, st: 'lie', t: 9, wag: 0, wagW: 0, hx: 0, hy: 0, hz: 0, pose(p) { const q = poses[p] ||= make(p); mesh.geometry = q.g; u.fz.value = POSE[p].nap ? FZ : 0; u.nk.value.copy(q.neck); u.tl.value.copy(q.tail); this.st = p; },
    poke() { this.t = 0; this.up = true; this.hop = null; }, rest() { this.up = false; if (this.st === 'sit') this.hop = { k: 0, to: 'lie' }; },
    sleep(on, as = 'sleep') { if (!!POSE[this.st].nap === !!on) return; this.up = false; this.hop = null; this.fk = 9; this.wag = this.hx = this.hy = this.hz = 0; this.pose(on ? as : 'lie'); }, flick() { if (this.fk > .12) this.fk = 0; },
    tick(dt, now) { if (POSE[this.st].nap) { const t = this.fk += dt, f = t < 1.1 ? Math.sin(Math.min(1, t / .13) * Math.PI) + (t > .24 ? .75 * Math.sin(Math.min(1, (t - .24) / .12) * Math.PI) : 0) : 0, b = Math.sin(now * 1.25), sy = 1 + (b > 0 ? b : b * .6) * .016; u.hd.value.set(f * .75, f * -.3, f * -.34); u.tw.value = 0; mesh.position.y = 0; mesh.scale.set(1, sy, 1 + (sy - 1) * .4); return t < 1.1; } // 睡著：只有呼吸；點一下，耳朵抖兩下
      // 抬頭、歪頭、搖尾巴，再坐起來
      this.t += dt; const S = (a, b, r) => a + (b - a) * (1 - Math.exp(-r * dt)), act = this.up; if (act && this.st === 'lie' && this.t > .75 && !this.hop) this.hop = { k: 0, to: 'sit' };
      let tx = 0, ty = 0, tz = Math.sin(now * .5) * .03; if (act) { const tilt = Math.sin(this.t * 1.15) > 0 ? 1 : -1; tz = this.t < .75 ? .1 : tilt * .33; ty = this.t < .75 ? -.42 : -.1; tx = this.st === 'sit' ? tilt * .12 : .1; } this.hx = S(this.hx, tx, 7); this.hy = S(this.hy, ty, 8); this.hz = S(this.hz, tz, 6); this.wag = S(this.wag, act ? 1 : 0, act ? 9 : 2.5); u.hd.value.set(this.hx, this.hy, this.hz); u.tw.value = this.wag * Math.sin(now * 19) * .62;
      let sy = 1 + Math.sin(now * 1.7) * .008, y = 0; if (this.hop) { const h = this.hop; h.k += dt / .42; if (h.k >= .5 && !h.done) { h.done = 1; this.pose(h.to); } const k = Math.min(1, h.k); y = Math.sin(k * Math.PI) * .13; sy *= k < .15 ? 1 - k * .9 : k > .85 ? 1 - (1 - k) * .9 + 0 : 1.05; if (h.k >= 1) this.hop = null; } mesh.position.y = y; mesh.scale.set(1 / Math.sqrt(sy), sy, 1 / Math.sqrt(sy)); return act || this.hop || this.wag > .02; } };
  o.pose('lie'); return o;
}

// 會走的丸丸：同一張皮，裝上骨頭（路上和書裡那座島共用）。回傳骨架，動作交給 land-rig.js 的 quad()
const walkG = {};
const SC = .84, WT = (x, y, z) => [-z * SC, y * SC, x * SC - .12], WB = [['hips', '', -.42, .8, 0], ['spine', 'hips', -.05, .78, 0], ['chest', 'spine', .34, .76, 0], ['neck', 'chest', .44, .88, 0], ['head', 'neck', .69, 1.09, 0], ['t0', 'hips', -.54, .85, 0], ['t1', 't0', -.7, .72, .01], ['t2', 't1', -.78, .52, .02], ['uaL', 'chest', .42, .76, .1], ['faL', 'uaL', .33, .5, .135], ['paL', 'faL', .455, .06, .135], ['uaR', 'chest', .4, .76, -.1], ['faR', 'uaR', .27, .5, -.135], ['paR', 'faR', .205, .06, -.135], ['thL', 'hips', -.4, .78, .08], ['shL', 'thL', -.4, .52, .14], ['hkL', 'shL', -.62, .29, .14], ['pbL', 'hkL', -.61, .055, .14], ['thR', 'hips', -.4, .78, -.08], ['shR', 'thR', -.27, .53, -.14], ['hkR', 'shR', -.42, .28, -.14], ['pbR', 'hkR', -.36, .055, -.14]];
export const WALK = { stand: [-.46 * SC - .12, .36 * SC - .12], tilt: 0 };
function walkSkin(Kit, mats, pose = 'stand') {
  if (walkG[pose]) return walkG[pose]; const k = new Kit(), young = pose === 'young'; if (young) k.tag = []; const [cnt, g0] = atonce(() => { marumaru(k, pose); const c = k.solid.map(q => q.attributes.position.count); return [c, weld(k.build().solid, c)]; }); g0.userData.ears = cnt.slice(0, 3); g0.rotateY(Math.PI / 2);
  const nm = WB.map(q => q[0]), sg = [['chest', [.37, .75, 0], [.2, .76, 0], .2], ['spine', [.15, .76, 0], [-.15, .78, 0], .18], ['hips', [-.2, .79, 0], [-.42, .8, 0], .16], ['neck', [.42, .86, 0], [.6, 1.0, 0], .15], ['head', [.72, 1.13, 0], [1.05, 1.1, 0], .13], ['head', [.72, 1.2, 0], [.7, 1.5, 0], .1], ...nm.slice(5).map(n => { const i = nm.indexOf(n), c = WB.find(q => q[1] === n), a = WB[i].slice(2), b = c ? c.slice(2) : n[0] === 'p' ? [a[0] + .1, a[1] - .01, a[2]] : [a[0] + .03, a[1] - .16, a[2] + .01]; return [n, a, b, /^(ua|th)/.test(n) ? .085 : .045]; })].map(([n, a, b, r]) => [nm.indexOf(n), WT(...a), WT(...b), r * SC]);
  const P0 = g0.attributes.position, n = P0.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), w = new Float32Array(nm.length); for (let i = 0; i < n; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i); w.fill(0); for (const [bi, a, b, r] of sg) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = cl(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)), e = Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - r; w[bi] = Math.max(w[bi], Math.exp(-Math.max(0, e) / .022)); } let p = 0, q = -1; for (let j = 1; j < w.length; j++) if (w[j] > w[p]) { q = p; p = j; } else if (q < 0 || w[j] > w[q]) q = j; if (q < 0) q = p; const s = w[p] + (q === p ? 0 : w[q]) || 1; si[i * 4] = p; si[i * 4 + 1] = q; sw[i * 4] = w[p] / s; sw[i * 4 + 1] = 1 - w[p] / s; }
  g0.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g0.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g0.setAttribute('ty', new T.BufferAttribute(new Uint8Array(n).fill(4), 1)); g0.computeBoundingSphere(); if (young) { const E = new Float32Array(n * 4), v = new T.Vector3(), F = g0.userData.face = { eb: { value: new T.Vector3() }, tb: { value: new T.Vector3() } }; for (const [i, w, a] of k.tag) { let s = 0; for (let j = 0; j < i; j++) s += cnt[j]; if (a) { a.set(a.z, a.y, -a.x); if (w === 0) F.eb.value.copy(a); if (w === 2) F.tb.value.copy(a); } for (let j = s; j < s + cnt[i]; j++) if (w < 2) E[j * 4 + w] = sm(.0, .09, v.fromBufferAttribute(P0, j).distanceTo(a)); else if (w === 2) E[j * 4 + 2] = 1; else E[j * 4 + 3] = w === 3 ? 1 : -1; } g0.setAttribute('er', new T.BufferAttribute(E, 4)); } return walkG[pose] = g0;
}
export function walker(Kit, mats, material) {
  const g0 = walkSkin(Kit, mats), nm = WB.map(q => q[0]), rest = WB.map(q => [q[0], nm.indexOf(q[1]), ...WT(q[2], q[3], q[4])]), g = new T.Group(), b = {}, bones = rest.map(([n, p, x, y, z]) => { const q = new T.Bone(), u = p < 0 ? [0, 0, 0, 0, 0] : rest[p]; q.position.set(x - u[2], y - u[3], z - u[4]); (p < 0 ? g : b[u[0]]).add(q); b[n] = q; return q; }); g.updateMatrixWorld(true);
  const m = new T.SkinnedMesh(g0, material); m.bind(new T.Skeleton(bones), new T.Matrix4()); m.boundingSphere = new T.Sphere(g0.boundingSphere.center, g0.boundingSphere.radius * 1.5); m.castShadow = m.receiveShadow = true; g.add(m); return { g, b, rest, m, other(pose, mat) { const G = walkSkin(Kit, mats, pose), q = new T.SkinnedMesh(G, mat); q.bind(m.skeleton, new T.Matrix4()); q.boundingSphere = m.boundingSphere; q.castShadow = q.receiveShadow = true; q.visible = false; g.add(q); return q; } }; // other：同一副骨頭，換另一張皮
}
