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
POSE.doze = { ...POSE.sleep, shut: 1, grid: .026 }; // 深夜在路上睡的時候：眼睛全閉（主編 2026-12-26「深夜」）
// 三歲：花蓮石頭路那張舊照。毛色偏橘、還沒有白鬍子，身體瘦一點，嘴巴開開的，戴一條咖啡色皮項圈
POSE.young = { ...POSE.stand, mouth: 1, seg: POSE.stand.seg.map(q => { const s = [...q]; if (s[4] === 'body') { s[1] *= .94; s[3] *= .9; } return s; }), grid: .025, coat: { tan: '#8d5c38', gold: '#b28a63', dark: '#2a1c13', face: '#a5764c', white: '#efe6da', beard: '#c9b6a0' } };
// 頭：以頭骨中心為原點，往 +x 看
const HEAD = m => [
  [[-.02, .005, 0], .142, [.05, 0, 0], .128, 'head', 0, 0], [[.05, .015, .045], .07, [.05, .015, -.045], .07, 'head', 0, 0], [[.02, -.045, .07], .078, [.02, -.045, -.07], .078, 'cheek', .15, .15],
  [[.1, -.012, 0], .1, [.3, -.05, 0], .068, 'muzzle', 0, 0], ...(m ? [[[.06, -.095, 0], .06, [.25, -.17, 0], .036, 'jaw', .5, .6]] : [[[.06, -.08, 0], .066, [.27, -.092, 0], .044, 'jaw', .4, .6]])];

export const mix = (a, b, t) => a + (b - a) * t, cl = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, sm = (a, b, v) => { v = cl((v - a) / (b - a)); return v * v * (3 - 2 * v); };
const h3 = (x, y, z) => { let n = Math.imul(x, 374761393) ^ Math.imul(y, 668265263) ^ Math.imul(z, 1274126177); n = Math.imul(n ^ n >>> 13, 1274126177); return ((n ^ n >>> 16) >>> 0) / 4294967296; };
export const noise = (x, y, z) => { const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z), f = t => t * t * (3 - 2 * t), a = f(x - X), b = f(y - Y), c = f(z - Z), g = (i, j, k) => h3(X + i, Y + j, Z + k); return mix(mix(mix(g(0, 0, 0), g(1, 0, 0), a), mix(g(0, 1, 0), g(1, 1, 0), a), b), mix(mix(g(0, 0, 1), g(1, 0, 1), a), mix(g(0, 1, 1), g(1, 1, 1), a), b), c) * 2 - 1; };
export const spots = (x, y, z, s, keep) => { x *= s; y *= s; z *= s; const X = Math.floor(x), Y = Math.floor(y), Z = Math.floor(z); let m = 9; for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) { const a = X + i, b = Y + j, c = Z + k; if (h3(a + 91, b, c) > keep) continue; const d = Math.hypot(a + h3(a, b, c) - x, b + h3(a, b + 57, c) - y, c + h3(a, b, c + 31) - z) / (.32 + h3(a, b + 7, c + 9) * .3); if (d < m) m = d; } return m; };
export const hex = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, mx = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t), mix(a[2], b[2], t)];
const K0 = { beard: hex('#cdbfa8'), tan: hex('#8a6d4a'), gold: hex('#a88a62'), dark: hex('#33241a'), white: hex('#eee6d8'), tick: hex('#5a4535'), black: hex('#1f1916'), face: hex('#978368'), pink: hex('#94685a') };

function rc(p, s) { const [a, ra, b, rb] = s, bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = p[0] - a[0], py = p[1] - a[1], pz = p[2] - a[2], t = cl((px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz)); s.t = t; return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - mix(ra, rb, t); }

function skin(name, H) {
  const P = POSE[name], K = { ...K0, ...Object.fromEntries(Object.entries(P.coat || {}).map(([k, v]) => [k, hex(v)])) }, [hx, hy, hz, tilt, turn, roll = 0] = P.head, ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(turn), sy = Math.sin(turn), cr = Math.cos(roll), sr = Math.sin(roll), dn = P.dn;
  const toW = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; const X = x * ct - y * st, Y = x * st + y * ct; return [hx + X * cy + z * sy, hy + Y, hz - X * sy + z * cy]; };
  const toH = ([x, y, z]) => { x -= hx; y -= hy; z -= hz; const X = x * cy - z * sy, Z = x * sy + z * cy; const Y = -X * st + y * ct; return [X * ct + y * st, Y * cr + Z * sr, -Y * sr + Z * cr]; };
  const S = [...P.seg.map(s => [...s]), ...(P.skull || HEAD(P.mouth)).map(s => [toW(s[0]), s[1], toW(s[2]), ...s.slice(3)])], soft = { body: .07, chest: .07, neck: .08, thigh: .06, leg: .032, paw: .02, tail: .03, head: .05, cheek: .04, muzzle: .035, jaw: .014 };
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
  // 毛色
  const [A, B] = P.axis, ax = B.map((v, i) => v - A[i]), al = Math.hypot(...ax), n = V.length / 3, nor = new Float32Array(n * 3), col = new Float32Array(n * 3), e = .012;
  for (let i = 0; i < n; i++) {
    const p = [V[i * 3], V[i * 3 + 1], V[i * 3 + 2]], g = [0, 1, 2].map(j => { const a = [...p], b = [...p]; a[j] += e; b[j] -= e; return D(a) - D(b); }), gl = Math.hypot(...g) || 1, nx = g[0] / gl, ny = g[1] / gl; nor.set([nx, ny, g[2] / gl], i * 3);
    const w = {}; let W = 0, white = 0; for (const s of S) { const d = Math.max(0, rc(p, s)), u = Math.exp(-d / .022); w[s[4]] = (w[s[4]] || 0) + u; white += u * mix(s[5], s[6], s.t); W += u; } white /= W; for (const k in w) w[k] /= W;
    if (P.paint) { const hd = (w.head || 0) + (w.cheek || 0) + (w.muzzle || 0) + (w.jaw || 0); col.set(P.paint(p, w, hd, hd > .02 ? toH(p) : null, ny), i * 3); continue; }
    const s = p.reduce((o, v, j) => o + (v - A[j]) * ax[j], 0) / al, big = noise(p[0] * 5, p[1] * 5, p[2] * 5), fine = noise(p[0] * 17 + 5, p[1] * 17, p[2] * 17), up = dn ? -(p[2] - A[2] - ax[2] / al * s) : p[1] - (A[1] + ax[1] / al * s), hd = (w.head || 0) + (w.cheek || 0) + (w.muzzle || 0) + (w.jaw || 0);
    // 虎斑：沿著身體一條一條往下掛，不等寬
    const wob = noise(p[0] * 9, p[1] * 6 + 4, p[2] * 9), st1 = Math.sin((s * 12.5 + big * 1.1 + wob * .55 + p[2] * .5) * 6.283), dk = sm(-.15, .75, st1 * .5 + fine * .55 + wob * .45 + big * .2 + sm(0, .2, up) * .3 * (1 - hd)); let c = mx(mx(K.tan, K.gold, cl(.5 + fine * .6)), K.dark, dk * .88);
    c = mx(c, K.white, (1 - hd) * sm(-.05, -.35, s - .45 * al) * sm(.35, .62, noise(p[0] * 26, p[1] * 12, p[2] * 26 + 9)) * .6); // 屁股上的白絲
    // 白底灑斑：腿、肚子、胸口
    const belly = (w.body || 0) * sm(-.35, -.8, dn ? -g[2] / gl : ny) + (w.neck || 0) * sm(.35, .85, nx) * .75, wh = sm(.38, .62, cl(white + belly) + fine * .16 + big * .1);
    const sp = spots(p[0] + 3, p[1], p[2], 19, .68), tk = mx(K.white, K.tick, (1 - sm(.75, 1.15, sp)) * mix(.9, .55, belly)); c = mx(c, tk, wh * (1 - hd));
    if (hd > .02) { const [x, y, z] = toH(p); let f = mx(mx(K.tan, K.face, cl(.55 + fine * .5)), K.dark, sm(.15, .8, Math.sin((x * 9 + big * .8 + Math.abs(z) * 5) * 6.283) * .4 + fine * .5 + big * .3) * .75); // 臉
      f = mx(f, K.black, sm(.1, .24, x + fine * .03) * sm(-.075, -.02, y + x * .12) * .9); f = mx(f, K.black, sm(.27, .33, x) * .8); f = mx(f, K.beard, (w.jaw || 0) * .55 * (1 - sm(.12, .26, x) * .7)); f = mx(f, K.black, (1 - sm(.028, .05, Math.hypot(x - .115, y - .052, Math.abs(z) - .083))) * .9); c = mx(c, f, sm(.2, .7, hd)); }
    col.set(c, i * 3);
  }
  const G = new T.BufferGeometry(); G.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); G.setAttribute('normal', new T.BufferAttribute(nor, 3)); G.setAttribute('color', new T.BufferAttribute(col, 3)); G.setIndex(I);
  return { G: G.toNonIndexed(), toW, P, tilt, turn, roll };
}

// 耳朵：兩片捲起來的三角，外黑內粉
function ear(side, lean, yaw = -.38, big = 1, pink = K0.pink) {
  const V = [], C = [], U = 10, R = 12, pt = (u, v, o) => { const w = .1 * Math.pow(1 - v, .6) * (1 + .55 * v), a = u * 1.25 * (1 - v * .45); return [-.03 * v - Math.cos(a) * w * .75 + .03 + o * -.012, v * .3, Math.sin(a) * w]; };
  const put = (o, flip) => { for (let i = 0; i < U; i++) for (let j = 0; j < R; j++) { const q = [[i, j], [i + 1, j], [i + 1, j + 1], [i, j + 1]], T3 = flip ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]; for (const t of T3) { const [a, b] = q[t], u = a / U * 2 - 1, v = Math.min(b / R, .995); V.push(...pt(u, v, o)); C.push(...(o ? mx(K0.dark, K0.black, sm(.05, .4, v)) : mx(pink, K0.black, Math.max(sm(.45, .95, Math.abs(u)), sm(.35, .95, v)) * .9))); } } };
  put(0, true); put(1, false); const g = new T.BufferGeometry(); g.setAttribute('position', new T.BufferAttribute(new Float32Array(V), 3)); g.setAttribute('color', new T.BufferAttribute(new Float32Array(C), 3)); g.computeVertexNormals();
  g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(-.035, .085, side * .082), new T.Quaternion().setFromEuler(new T.Euler(side * lean, side * yaw, .06, 'YXZ')), new T.Vector3(big, big, big))); return g;
}

// 睡著的眼睛：上下眼皮沒閉緊，中間一條白白的、帶點粉紅。嘴邊黑黑的一條，腳掌的肉球朝外
function nap(k, hd, out, shut) {
  if (shut) for (const s of [1, -1]) k.tube([[.078, .068, .1 * s], [.094, .054, .1035 * s], [.114, .046, .101 * s], [.134, .047, .093 * s], [.148, .057, .083 * s]], .0052, '#1a120e', { seg: 18 }); // 眼睛全閉（深夜在外面睡的時候）
  else for (const s of [1, -1]) { const z = .098 * s, o = { ry: -.5 * s, rz: .42, order: 'YXZ' }; k.sph(.029, '#120d0b', { x: .11, y: .0535, z: z * .885, sx: 1.1, sy: .62, sz: .45, ...o }).sph(.0205, '#dfc3b9', { x: .1125, y: .0495, z: z * .955, sx: 1.45, sy: .34, sz: .52, ...o }).sph(.009, '#cf8f84', { x: .1305, y: .0565, z: z * .94, sx: 1, sy: .66, sz: .7, ...o }).cap(.0058, .038, '#1c1410', { x: .1105, y: .0615, z: z * .965, ry: -.5 * s, rz: 1.98, order: 'YXZ' });
    k.tube([[.325, -.078, .036 * s], [.27, -.092, .052 * s], [.21, -.105, .064 * s], [.16, -.119, .068 * s], [.125, -.131, .06 * s]], .0045, '#1d1512', { seg: 16 }); for (let i = 0; i < 7; i++) k.tube([[.255 + i % 4 * .022, -.045 - (i >> 2) * .022, .058 * s], [.27 + i % 4 * .026, -.052 - i * .004, .1 * s], [.262 + i % 4 * .034, -.075 - i * .006, .142 * s]], .0008, '#2a221e', { seg: 5 }); }
  k.base = out; const pad = (x, y, z, r, sy = 1, sx = 1) => k.sph(r, '#3a2e27', { x, y, z, sz: .55, sy, sx, rx: -.3 }); pad(.655, .088, .418, .03, .8, 1.15); [[-.052, .058, .0185], [-.021, .036, .0205], [.017, .034, .0205], [.05, .054, .0185]].forEach(([a, y, r]) => pad(.655 + a, y, .446 - Math.abs(a) * .28, r, 1.2)); k.base = hd;
}

export function marumaru(k, pose = 'stand', small = false) { // small：整個月那一頁用的，格子粗一點
  const { G, P, tilt, turn, roll } = skin(pose, small ? .042 : POSE[pose].grid || (POSE[pose].nap ? .0185 : .022)), out = new T.Matrix4().compose(new T.Vector3(P.off[0], 0, P.off[1]), new T.Quaternion().setFromEuler(new T.Euler(0, Math.PI, 0)), new T.Vector3(P.scale, P.scale, P.scale)), keep = k.base; if (keep) out.premultiply(keep);
  G.applyMatrix4(out); k.solid.push(G); if (P.face) { P.face(k, out, out.clone().multiply(new T.Matrix4().compose(new T.Vector3(...P.head.slice(0, 3)), new T.Quaternion().setFromEuler(new T.Euler(roll, turn, tilt, 'YZX')), new T.Vector3(1, 1, 1)))); k.base = keep; return; }
  const hd = out.clone().multiply(new T.Matrix4().compose(new T.Vector3(...P.head.slice(0, 3)), new T.Quaternion().setFromEuler(new T.Euler(roll, turn, tilt, 'YZX')), new T.Vector3(1, 1, 1)));
  (P.nap ? [[1, .5, -.85, 1.14, hex('#5d3d33')], [-1, -.12, -.38, 1.05]] : [[1, .34], [-1, .5]]).forEach(([s, ...l]) => { const g = ear(s, ...l); g.applyMatrix4(hd); if (k.tag && !P.nap) k.tag.push([k.solid.length, s > 0 ? 0 : 1, new T.Vector3(-.035, .085, s * .082).applyMatrix4(hd)]); if (P.nap && s > 0) k.ear = { i: k.solid.length, a: new T.Vector3(-.035, .085, .082).applyMatrix4(hd) }; k.solid.push(g); });
  k.base = hd; if (P.nap) nap(k, hd, out, P.shut); else for (const s of [1, -1]) k.sph(.03, '#5b3115', { x: .112, y: .05, z: .083 * s }).sph(.0185, '#120d0b', { x: .1275, y: .051, z: .0935 * s }).sph(.0055, '#fff', { x: .142, y: .063, z: .094 * s });
  k.sph(.041, '#171312', { x: .356, y: -.03, sx: .85, sy: .86, sz: 1.12 }); if (P.mouth && k.tag) k.tag.push([k.solid.length, 2, new T.Vector3(.2, -.1, .012).applyMatrix4(hd)], [k.solid.length + 1, 2, new T.Vector3(.2, -.1, .012).applyMatrix4(hd)]); if (P.mouth) k.cap(.034, .13, '#d9828a', { x: .245, y: -.13, z: .012, rz: 1.35, sz: 1.25, sx: .42 }).cap(.033, .08, '#d9828a', { x: .335, y: -.175, z: .016, rz: .35, sz: 1.25, sx: .4 });
  // 銀鍊子
  const [nx, ny, r, a] = P.neck, L = small ? 0 : 26, ring = new T.TorusGeometry(.021, .0075, 5, 9); k.base = out.clone().multiply(new T.Matrix4().compose(new T.Vector3(nx, ny, 0), new T.Quaternion().setFromEuler(new T.Euler(0, 0, a)), new T.Vector3(1, 1, 1)));
  for (let i = 0; i < L; i++) { const t = i / L * Math.PI * 2, c = Math.cos(t), s = Math.sin(t); k.add(ring, '#c9ced2', { x: c * r * -1, y: -.012 * c, z: s * r, rx: i % 2 ? 1.57 : .5, ry: Math.PI / 2 - Math.atan2(s, -c), sx: 1.25, order: 'YXZ' }); }
  if (P.coat) { const b = k.base; k.base = b.clone().multiply(new T.Matrix4().makeTranslation(-.012, .05, 0)); k.tag?.push([k.solid.length, 3], [k.solid.length + 1, 4]); k.tor(r - .008, .021, '#4a2f20', { rx: Math.PI / 2, sz: 1.5 }).box(.035, .05, .012, '#b9b2a4', { x: 0, z: r + .008, r: .004 }); k.base = b; } // 皮項圈
  k.base = keep;
}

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
    const k = new Kit(); marumaru(k, pose); const E = k.ear, i0 = E && k.solid.slice(0, E.i).reduce((s, q) => s + q.attributes.position.count, 0), i1 = E && i0 + k.solid[E.i].attributes.position.count, g = k.build().solid, P = POSE[pose], q = g.attributes.position, n = q.count, rig = new Float32Array(n * 2), to = ([x, y, z]) => new T.Vector3(-x * P.scale + P.off[0], y * P.scale, -z * P.scale + P.off[1]);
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
  const o = { group: grp, mesh, fade: u.uF, st: 'lie', t: 9, wag: 0, wagW: 0, hx: 0, hy: 0, hz: 0, pose(p) { const q = poses[p] ||= make(p); mesh.geometry = q.g; u.fz.value = POSE[p].nap ? .85 : 0; u.nk.value.copy(q.neck); u.tl.value.copy(q.tail); this.st = p; },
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
  if (walkG[pose]) return walkG[pose]; const k = new Kit(), young = pose === 'young'; if (young) k.tag = []; const [cnt, g0] = atonce(() => { marumaru(k, pose); return [k.solid.map(q => q.attributes.position.count), k.build().solid]; }); g0.userData.ears = cnt.slice(0, 3); g0.rotateY(Math.PI / 2);
  const nm = WB.map(q => q[0]), sg = [['chest', [.37, .75, 0], [.2, .76, 0], .2], ['spine', [.15, .76, 0], [-.15, .78, 0], .18], ['hips', [-.2, .79, 0], [-.42, .8, 0], .16], ['neck', [.42, .86, 0], [.6, 1.0, 0], .15], ['head', [.72, 1.13, 0], [1.05, 1.1, 0], .13], ['head', [.72, 1.2, 0], [.7, 1.5, 0], .1], ...nm.slice(5).map(n => { const i = nm.indexOf(n), c = WB.find(q => q[1] === n), a = WB[i].slice(2), b = c ? c.slice(2) : n[0] === 'p' ? [a[0] + .1, a[1] - .01, a[2]] : [a[0] + .03, a[1] - .16, a[2] + .01]; return [n, a, b, /^(ua|th)/.test(n) ? .085 : .045]; })].map(([n, a, b, r]) => [nm.indexOf(n), WT(...a), WT(...b), r * SC]);
  const P0 = g0.attributes.position, n = P0.count, si = new Uint8Array(n * 4), sw = new Float32Array(n * 4), w = new Float32Array(nm.length); for (let i = 0; i < n; i++) { const x = P0.getX(i), y = P0.getY(i), z = P0.getZ(i); w.fill(0); for (const [bi, a, b, r] of sg) { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], t = cl(((x - a[0]) * bx + (y - a[1]) * by + (z - a[2]) * bz) / (bx * bx + by * by + bz * bz)), e = Math.hypot(x - a[0] - bx * t, y - a[1] - by * t, z - a[2] - bz * t) - r; w[bi] = Math.max(w[bi], Math.exp(-Math.max(0, e) / .022)); } let p = 0, q = -1; for (let j = 1; j < w.length; j++) if (w[j] > w[p]) { q = p; p = j; } else if (q < 0 || w[j] > w[q]) q = j; if (q < 0) q = p; const s = w[p] + (q === p ? 0 : w[q]) || 1; si[i * 4] = p; si[i * 4 + 1] = q; sw[i * 4] = w[p] / s; sw[i * 4 + 1] = 1 - w[p] / s; }
  g0.setAttribute('skinIndex', new T.BufferAttribute(si, 4)); g0.setAttribute('skinWeight', new T.BufferAttribute(sw, 4)); g0.setAttribute('ty', new T.BufferAttribute(new Uint8Array(n).fill(4), 1)); g0.computeBoundingSphere(); if (young) { const E = new Float32Array(n * 4), v = new T.Vector3(), F = g0.userData.face = { eb: { value: new T.Vector3() }, tb: { value: new T.Vector3() } }; for (const [i, w, a] of k.tag) { let s = 0; for (let j = 0; j < i; j++) s += cnt[j]; if (a) { a.set(a.z, a.y, -a.x); if (w === 0) F.eb.value.copy(a); if (w === 2) F.tb.value.copy(a); } for (let j = s; j < s + cnt[i]; j++) if (w < 2) E[j * 4 + w] = sm(.0, .09, v.fromBufferAttribute(P0, j).distanceTo(a)); else if (w === 2) E[j * 4 + 2] = 1; else E[j * 4 + 3] = w === 3 ? 1 : -1; } g0.setAttribute('er', new T.BufferAttribute(E, 4)); } return walkG[pose] = g0;
}
export function walker(Kit, mats, material) {
  const g0 = walkSkin(Kit, mats), nm = WB.map(q => q[0]), rest = WB.map(q => [q[0], nm.indexOf(q[1]), ...WT(q[2], q[3], q[4])]), g = new T.Group(), b = {}, bones = rest.map(([n, p, x, y, z]) => { const q = new T.Bone(), u = p < 0 ? [0, 0, 0, 0, 0] : rest[p]; q.position.set(x - u[2], y - u[3], z - u[4]); (p < 0 ? g : b[u[0]]).add(q); b[n] = q; return q; }); g.updateMatrixWorld(true);
  const m = new T.SkinnedMesh(g0, material); m.bind(new T.Skeleton(bones), new T.Matrix4()); m.boundingSphere = new T.Sphere(g0.boundingSphere.center, g0.boundingSphere.radius * 1.5); m.castShadow = m.receiveShadow = true; g.add(m); return { g, b, rest, m, other(pose, mat) { const G = walkSkin(Kit, mats, pose), q = new T.SkinnedMesh(G, mat); q.bind(m.skeleton, new T.Matrix4()); q.boundingSphere = m.boundingSphere; q.castShadow = q.receiveShadow = true; q.visible = false; g.add(q); return q; } }; // other：同一副骨頭，換另一張皮
}
