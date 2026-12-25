// 美術館的平面。裡面就是外面那座草丘的底下：一大一小兩圈，腰從查理停的草坡底下穿過去（主編 2026-12-25：「不能就按照這樣外觀去畫嗎」「是兩片小窗在上方」）。
// 輪廓、天井、小窗、屋頂的高低全部問 hall-hill.js，放大 S 倍；地板比外面的地面低 G，人才走得過去。
import { form8 as F } from './hall-hill.js';
const { sin, cos, asin, acos, atan2, hypot, sqrt, PI, min, max, abs } = Math, TAU = PI * 2;
export const S = 2.75, G = 2.8, SLAB = .3, N = 8, HW = 3.3; // 地圖上一格是幾公尺、地板比外面低多少、屋頂多厚、每圈幾個位置、腰的一半寬
const E = .9; // 牆在丘的輪廓往內縮多少
export const RING = [0, 1].map(i => { const [x, z, r] = F.LOBE[i], [a, b, h] = F.HOLE[i]; return { x: x * S, z: z * S, R: r * S * E, px: a * S, pz: b * S, h: h * S, g: h * S + .2 }; }); // 每一圈：外牆的圓、天井和水池的圓心、天井半徑、水池玻璃半徑
const [A, B] = RING;
// 腰兩邊的弧：跟兩圈剛好相切
const fil = k => { const f = r => { const a = A.R + r, b = B.R + r, d = hypot(B.x - A.x, B.z - A.z), t = (a * a - b * b + d * d) / (2 * d), h = sqrt(max(0, a * a - t * t)), ux = (B.x - A.x) / d, uz = (B.z - A.z) / d; return [A.x + ux * t - uz * h * k, A.z + uz * t + ux * h * k, r]; }; let lo = 2.4, hi = 60; for (let i = 0; i < 60; i++) { const m = (lo + hi) / 2, c = f(m); abs(c[1]) - m > HW ? hi = m : lo = m; } return f((lo + hi) / 2); };
export const FIL = [fil(-1), fil(1)]; // 北、南
export const inside = (x, z) => { const a = A.R - hypot(x - A.x, z - A.z), b = B.R - hypot(x - B.x, z - B.z); let d = max(a, b); if (x > A.x && x < B.x) { const f = FIL[z < 0 ? 0 : 1], s = z < 0 ? -1 : 1, za = A.z + (f[1] - A.z) * (x - A.x) / (f[0] - A.x), zb = B.z + (f[1] - B.z) * (x - B.x) / (f[0] - B.x), l = x < f[0] ? za : zb; if (s * z < s * l) d = max(d, hypot(x - f[0], z - f[1]) - f[2]); } return d; }; // 離牆多遠，裡面是正的
// 屋頂的底面：就是草丘，薄薄一層。小窗那條線的裡外高低不一樣
export const top = (x, z, side) => { const u = x / S, w = z / S, [s, a, b] = F.inv(u, w), t = abs(b) < F.AW && a > F.A0 && a < F.A1, y = t ? (side ? side > 0 : a >= F.AG) ? F.roof(s, max(a, side > 0 ? F.AG : 0), b) : F.run(s, min(a, F.AG), b) : F.base(u, w); return G - SLAB + S * y - .42 * Math.exp(-(u * u / .9 + w * w / 2.6)); }; // 查理正下方厚一點，車底才不會露出來
export const land = (x, z) => G + S * F.height(x / S, z / S);
export const WIN = { w: 1.2, h: 1.02 }; // 小窗：半寬、多高（地圖的格）
export const pt = (s, a, b) => F.arm(s, a, b).map(v => v * S);

// 路：正中央 → 往北切進圓 → 繞水池 → 從南邊切出來 → 回正中央。左圈逆時針、右圈順時針，走起來是一個 8
const PR = [{ x: (A.x + A.px) / 2, z: (A.z + A.pz) / 2, r: (A.R + A.g) / 2 - .35 }, { x: (B.x + B.px) / 2 + .1, z: (B.z + B.pz) / 2, r: (B.R - 2.05 + B.g) / 2 }];
const half = ({ x, z, r }, m) => { const P = [], d = hypot(x, z), a = asin(r / d), l = sqrt(d * d - r * r), c = atan2(z, x), n1 = 150, n2 = 520, a0 = c - m * -a, a1 = c + m * -a, T0 = [l * cos(a0), l * sin(a0)], T1 = [l * cos(a1), l * sin(a1)]; for (let i = 0; i < n1; i++) P.push([T0[0] * i / n1, T0[1] * i / n1]); let f0 = atan2(T0[1] - z, T0[0] - x), f1 = atan2(T1[1] - z, T1[0] - x); if (m > 0) while (f1 > f0) f1 -= TAU; else while (f1 < f0) f1 += TAU; for (let i = 0; i <= n2; i++) { const f = f0 + (f1 - f0) * i / n2; P.push([x + r * cos(f), z + r * sin(f)]); } for (let i = 1; i <= n1; i++) P.push([T1[0] * (1 - i / n1), T1[1] * (1 - i / n1)]);
  const Q = [0]; for (let i = 1; i < P.length; i++) Q.push(Q[i - 1] + hypot(P[i][0] - P[i - 1][0], P[i][1] - P[i - 1][1])); return { P, S: Q, L: Q[Q.length - 1] }; };
const HL = half(PR[0], 1), HR = half(PR[1], -1);
export const LOOP = HL.L, LEN = HL.L + HR.L;
export function at(s) { // 走了多遠 → 在哪裡、朝哪邊。0 在交叉點，先走左圈
  s = (s % LEN + LEN) % LEN; const m = s < LOOP ? 1 : -1, q = m > 0 ? s : s - LOOP, H = m > 0 ? HL : HR, { P, S } = H; let a = 0, b = S.length - 1; while (b - a > 1) { const c = (a + b) >> 1; S[c] <= q ? a = c : b = c; }
  const w = (q - S[a]) / (S[b] - S[a] || 1), g = i => { const A = P[max(0, i - 3)], B = P[min(P.length - 1, i + 3)], l = hypot(B[0] - A[0], B[1] - A[1]); return [(B[0] - A[0]) / l, (B[1] - A[1]) / l]; }, U = g(a), V = g(b); let tx = U[0] + (V[0] - U[0]) * w, tz = U[1] + (V[1] - U[1]) * w; const l = hypot(tx, tz); tx /= l; tz /= l;
  let k = max(0, min(1, (min(q, H.L - q) - 4) / 6)); k = k * k * (3 - 2 * k); return { x: P[a][0] + (P[b][0] - P[a][0]) * w, z: P[a][1] + (P[b][1] - P[a][1]) * w, tx, tz, m, k, d: min(q, H.L - q), ox: -tz * m, oz: tx * m }; // ox、oz：往外牆那邊
}
export const nearest = (x, z, m) => { let b = 1e9, s = 0; const L = m > 0 ? HL.L : HR.L; for (let i = 0; i < 600; i++) { const q = (m > 0 ? 0 : LOOP) + L * i / 600, p = at(q), d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) { b = d; s = q; } } return s; };
const arc = (cx, cz, r, a, b, st) => { const n = max(2, Math.ceil(abs(b - a) * r / st)); return Array.from({ length: n + 1 }, (_, i) => { const f = a + (b - a) * i / n; return [cx + r * cos(f), cz + r * sin(f)]; }); };
const ang = (C, D) => atan2(D[1] - C.z, D[0] - C.x), [FN, FS] = FIL;
export function outer(st = .4) { // 一整圈牆：左圈、南邊的弧、右圈、北邊的弧
  const aN = ang(A, FN), aS = ang(A, FS), bN = ang(B, FN), bS = ang(B, FS), back = (D, r) => atan2(r.z - D[1], r.x - D[0]); const un = (a, b, up) => { while (up ? b < a : b > a) b += up ? TAU : -TAU; return b; };
  const l = arc(A.x, A.z, A.R, aN, un(aN, aS, false), st), s = arc(FS[0], FS[1], FS[2], back(FS, A), un(back(FS, A), back(FS, B), true), st), r = arc(B.x, B.z, B.R, bS, un(bS, bN, false), st), n = arc(FN[0], FN[1], FN[2], back(FN, B), un(back(FN, B), back(FN, A), true), st); return [...l, ...s.slice(1), ...r.slice(1), ...n.slice(1)]; }
export function core(m = 1, st = .4) { const q = m > 0 ? A : B; return arc(q.px, q.pz, q.g, 0, -TAU, st).slice(1); } // 水池外面那圈玻璃
// 從小窗走下來的樓梯：一片一片的踏板。左邊沿著窗下往南，右邊沿著北牆往東
export const STAIR = { [-1]: [pt(-1, 3.02, .4), pt(-1, 3.24, .28), [-8.55, -1.9], [-8.75, 1.4]], [1]: [pt(1, 3.02, -.4), pt(1, 3.24, -.45), [10, -5.35], [13, -5.95]] };
export const flight = (s, n = 200) => { const Q = STAIR[s], P = []; for (let i = 0; i <= n; i++) { const t = i / n * (Q.length - 1), k = min(Q.length - 2, t | 0), u = t - k, p = j => Q[max(0, min(Q.length - 1, j))]; P.push([0, 1].map(e => .5 * (2 * p(k)[e] + (p(k + 1)[e] - p(k - 1)[e]) * u + (2 * p(k - 1)[e] - 5 * p(k)[e] + 4 * p(k + 1)[e] - p(k + 2)[e]) * u * u + (3 * p(k)[e] - p(k - 1)[e] - 3 * p(k + 1)[e] + p(k + 2)[e]) * u ** 3))); } return P; };
export const GATE = s => { const Q = STAIR[s], e = Q[Q.length - 1]; return { x: Q[0][0], z: Q[0][1], s: nearest(e[0], e[1], -s) }; };
const span = [[-.82, .82 - TAU + .12], [-1.0, 2.25]]; { const a = ang(A, FN), b = ang(A, FS); span[0] = [b - TAU + .13, a - .13]; }
export const place = (i, r) => { const L = i < N, q = L ? A : B, [a, b] = span[L ? 0 : 1], f = a + (b - a) * ((i % N) + .5) / N, R = r > 0 ? r : q.R + r, c = cos(f), n = sin(f), x = q.x + R * c, z = q.z + R * n; return { x, z, nx: -c, nz: -n, s: nearest(x, z, L ? 1 : -1) }; }; // 第幾個位置（0–7 畫、8–15 雕塑）。r 是離圓心，負的是離牆
