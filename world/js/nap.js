// 晚上回到家，丸丸靠著牆睡到翻白眼（2026-12-25 18:34 那張照片）。這裡是牠躺的那塊地方：靠牆鋪一塊米白的墊子、一團灰毛線的毯子、牆上舊油漆的裂紋。
// 位置自己找：離狗窩最近的那面直牆，挑一段沒有東西的。白天整組收起來，丸丸回窩裡（主編 2026-12-25：「其實123都可以先做」）
import * as T from '../vendor/three.js';
import { Kit, mats } from './kit.js';
import { walker, WALK, POSE, fur, DITHER, FZ } from './marumaru.js';
import { quad } from './land-rig.js';
import { wrap } from './drive.js';

const h1 = n => { n = Math.sin(n * 127.1) * 43758.5453; return n - Math.floor(n); }, h2 = (x, y) => { const n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453; return n - Math.floor(n); }, S = t => t * t * (3 - 2 * t), sm = (a, b, v) => S(Math.min(1, Math.max(0, (v - a) / (b - a))));
const vn = (x, y) => { const X = Math.floor(x), Y = Math.floor(y), a = S(x - X), b = S(y - Y), m = (p, q, t) => p + (q - p) * t; return m(m(h2(X, Y), h2(X + 1, Y), a), m(h2(X, Y + 1), h2(X + 1, Y + 1), a), b) * 2 - 1; };
const cv = (w, h, f, rep, col = true) => { const c = document.createElement('canvas'); c.width = w; c.height = h; f(c.getContext('2d')); const t = new T.CanvasTexture(c); if (rep) { t.wrapS = t.wrapT = T.RepeatWrapping; t.repeat.set(...rep); } if (col) t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; };
export const LEN = 1.36, WID = .62;

export function place(H, L) { // 找牆和空位
  const b = H.at.dogbed; if (!b) return null; const [cx, cz] = L.c, X = v => (v - cx) * .01, Z = v => (v - cz) * .01, V = L.walls.filter(w => Math.abs(w[0] - w[2]) < 1).map(w => ({ x: X(w[0]), a: Math.min(Z(w[1]), Z(w[3])) + .1, b: Math.max(Z(w[1]), Z(w[3])) - .1 }));
  let best = null; for (const w of V) { const d = Math.sign(b.x - w.x) || 1, f = w.x + .066 * d; for (let z = w.a + LEN / 2; z <= w.b - LEN / 2; z += .05) { if (Math.abs(f - b.x) > 1.5 || V.some(q => q !== w && (q.x - w.x) * d > 0 && (b.x - q.x) * d > 0 && q.a < z && q.b > z)) continue; const x0 = Math.min(f, f + WID * d), x1 = Math.max(f, f + WID * d), hit = Object.entries(H.at).some(([k, o]) => !/^(art|ink|photos|door|midori|cam)$/.test(k) && o.w && o.x + o.w / 2 + .03 > x0 && o.x - o.w / 2 - .03 < x1 && o.z + o.d / 2 + .04 > z - LEN / 2 && o.z - o.d / 2 - .04 < z + LEN / 2); if (hit) continue; const c = Math.abs(z - b.z) + Math.abs(f - b.x); if (!best || c < best.c) best = { c, x: f, z, d }; } }
  return best;
}
export function spot(P) { // 墊子、毯子、牆
  const g = new T.Group(); g.position.set(P.x, 0, P.z); g.rotation.y = P.d > 0 ? 0 : Math.PI; const lay = m => { m.castShadow = m.receiveShadow = true; g.add(m); return m; };
  // 棉墊：鬆餅格的布，被牠睡出皺褶，邊邊車一條線
  const waf = cv(64, 64, x => { x.fillStyle = '#8a8a8a'; x.fillRect(0, 0, 64, 64); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { x.fillStyle = `rgb(${[0, 1, 2].map(() => 175 + 50 * h2(i, j) | 0)})`; x.fillRect(i * 8 + 1.5, j * 8 + 1.5, 5.5, 5.5); } }, [WID * 13, LEN * 13], false);
  const nx = 46, nz = 96, q = new T.PlaneGeometry(WID, LEN, nx, nz); q.rotateX(-Math.PI / 2); const p = q.attributes.position, col = new Float32Array(p.count * 3), c = new T.Color(), A = new T.Color('#f0e4cc'), B = new T.Color('#c9b391');
  for (let i = 0; i < p.count; i++) { let x = p.getX(i), z = p.getZ(i); const ex = WID / 2 - Math.abs(x), ez = LEN / 2 - Math.abs(z), e = Math.min(ex, ez), wr = Math.pow(1 - Math.abs(vn(x * 7 + z * 2.4 + 3, z * 3.6 - x * 3)), 6) * .55 + Math.pow(1 - Math.abs(vn(x * 4 - z * 6 + 11, z * 2.2 + x * 9)), 8) * .45, seam = Math.exp(-(((e - .045) / .007) ** 2)); let y = .05 * Math.sqrt(sm(-.004, .05, e)) + (wr * .016 + vn(x * 9, z * 9) * .004) * sm(.02, .1, e) - seam * .007; p.setXYZ(i, x + WID / 2 + vn(z * 5, 2) * .008 * sm(.1, 0, WID / 2 - x), Math.max(.002, y), z + vn(x * 6, 7) * .006); c.copy(A).lerp(B, Math.min(1, Math.max(0, .18 + vn(x * 3 + 5, z * 3) * .22 + seam * .5 - wr * .28 + sm(.03, 0, e) * .3))); c.toArray(col, i * 3); }
  q.setAttribute('color', new T.BufferAttribute(col, 3)); q.computeVertexNormals(); lay(new T.Mesh(q, new T.MeshStandardMaterial({ vertexColors: true, roughness: .95, bumpMap: waf, bumpScale: .8 })));
  // 灰毛線毯子：隨手推到腳邊
  const kn = cv(256, 256, x => { x.fillStyle = '#4a4643'; x.fillRect(0, 0, 256, 256); for (let r = 0; r < 64; r++) for (let i = 0; i < 40; i++) { const u = h2(r, i), l = 5 + 16 * h2(i, r + 9); x.fillStyle = u > .62 ? '#a29a8e' : u > .36 ? '#6d6660' : '#2a2725'; x.fillRect(h2(r * 3, i * 7) * 256, r * 4 + .4, l, 3.1); } }, [2.2, 2.4]);
  const n = 58, r = new T.PlaneGeometry(1, 1, n, n), R = r.attributes.position, uv = r.attributes.uv; for (let i = 0; i < R.count; i++) { const u = uv.getX(i), v = uv.getY(i), edge = Math.min(u, 1 - u, v, 1 - v), a = u * 2.2 + vn(u * 3, v * 2) * .28, fold = Math.pow(Math.abs(Math.sin(a * 3.4 + vn(v * 2.3, 4) * 1.6)), 1.6), y = .008 + (.028 + .062 * fold + .035 * (vn(u * 4, v * 4 + 3) * .5 + .5)) * sm(-.02, .16, edge); R.setXYZ(i, WID - .1 + (u - .5) * .42 + vn(v * 2.4, 1) * .03, y, .33 + (v - .5) * .54 + vn(u * 2.2, 8) * .035); } r.computeVertexNormals(); lay(new T.Mesh(r, new T.MeshStandardMaterial({ map: kn, bumpMap: kn, bumpScale: .5, roughness: 1, side: T.DoubleSide })));
  // 牆：油漆刷了好幾層，細細的裂紋。四周淡出，跟原本的牆接起來
  const W = 1.5, HH = .74, wt = cv(1536, 758, x => { x.clearRect(0, 0, 1536, 758); x.lineCap = x.lineJoin = 'round'; const fade = (a, b) => sm(0, 260, Math.min(a, 1536 - a)) * sm(0, 130, b) * sm(758, 640, b);
    const line = (a, b, A, B, w, k) => { x.lineWidth = w; x.strokeStyle = `rgba(118,88,62,${.5 * k})`; x.beginPath(); x.moveTo(a, b); x.lineTo(A, B); x.stroke(); x.strokeStyle = `rgba(255,247,230,${.6 * k})`; x.beginPath(); x.moveTo(a + w * .8, b - w * .7); x.lineTo(A + w * .8, B - w * .7); x.stroke(); };
    const walk = (a, b, t, l, w, d, id) => { let i = 0; while (l > 0) { const e = 14 + 34 * h2(id, i), q = t + (h2(i, id + 3) - .5) * 1.5, A = a + Math.cos(q) * e, B = b + Math.sin(q) * e, k = fade(a, b); if (k > .02) line(a, b, A, B, w * (.6 + .5 * h2(i + 5, id)), k); if (d < 2 && i > 1 && h2(i + 31, id) > .72) walk(A, B, t + (h2(id, i + 8) > .5 ? 1 : -1) * (.8 + .5 * h2(i, 9)), l * .45, w * .75, d + 1, id * 7 + i); a = A; b = B; l -= e; i++; } };
    [[700, 40, 1.35, 520], [980, 60, 1.9, 480], [640, 330, -.2, 520], [430, 90, 1.5, 300]].forEach(([a, b, t, l], i) => walk(a, b, t, l, 2.3, 0, i + 2));
    for (let i = 0; i < 34; i++) { const a = h1(i) * 1536, b = h1(i + 70) * 700, k = fade(a, b) * .7, l = 10 + 30 * h1(i + 140), e = (h1(i + 9) - .5) * 14; line(a, b, a + e * .4, b + l * .5, 1.6, k); line(a + e * .4, b + l * .5, a + e, b + l, 1.3, k); }
    for (let i = 0; i < 900; i++) { const a = h1(i * 1.7) * 1536, b = h1(i * 2.3 + 4) * 758, k = fade(a, b); x.fillStyle = `rgba(${i % 2 ? '255,246,228' : '120,92,66'},${.075 * k})`; x.fillRect(a, b, 1.6, 20 + 60 * h1(i + 3)); } }); // 刷子的痕跡
  const w = new T.Mesh(new T.PlaneGeometry(W, HH), new T.MeshStandardMaterial({ map: wt, transparent: true, depthWrite: false, roughness: .9 })); w.rotation.y = Math.PI / 2; w.position.set(-.002, .1 + HH / 2, -.12); w.receiveShadow = true; g.add(w);
  g.userData.y = .05; return g;
}

// 丸丸醒來：睡著時點牠，耳朵先動、抬頭、翻過身、慢慢站起來，走回自己的窩，坐好（主編 2026-12-25 22:40：「我希望我點他他就醒來去坐著」）。
// 睡、趴、坐、站各記一副骨頭的位置，一個一個慢慢換過去；中間走路跟路上那隻同一套腳步。路自己找，繞開家具。沒有聲音

const SC = .84, HS = .62, clamp = (v, a, b) => v < a ? a : v > b ? b : v, ease = t => t * t * (3 - 2 * t), P3 = ([x, y, z]) => new T.Vector3(-z * SC, y * SC, x * SC - .12), D3 = ([x, y, z]) => new T.Vector3(-z, y, x);
const pair = f => ({ ...f('L', 1), ...f('R', -1) });
// 每個關節在哪裡（跟 marumaru.js 的 POSE 同一組座標）；e 開頭是末端朝哪
const J3 = {
  sleep: { lat: [0, 1, 0], hips: [-.44, .185, 0], spine: [-.06, .197, 0], chest: [.3, .205, 0], neck: [.4, .222, -.01], head: [.66, .205, -.03], t0: [-.57, .15, -.02], t1: [-.74, .057, .04], t2: [-.84, .045, .2], et: [-.79, .035, .35],
    uaL: [.4, .27, .07], faL: [.25, .155, .325], paL: [.62, .15, .33], epL: [.655, .062, .4], uaR: [.4, .13, .1], faR: [.36, .057, .365], paR: [.2, .045, .56], epR: [.27, .044, .65],
    thL: [-.42, .22, .05], shL: [-.17, .185, .305], hkL: [-.44, .095, .44], pbL: [-.27, .07, .56], ehL: [-.2, .06, .6], thR: [-.42, .13, .06], shR: [-.22, .075, .265], hkR: [-.52, .05, .36], pbR: [-.42, .045, .5], ehR: [-.38, .045, .56] },
  lie: { hips: [-.44, .235, 0], spine: [-.06, .3, 0], chest: [.3, .335, 0], neck: [.36, .44, 0], head: [.55, .72, 0], t0: [-.58, .19, 0], t1: [-.74, .065, .06], t2: [-.82, .05, .24], et: [-.72, .042, .42],
    ...pair((s, k) => ({ ['ua' + s]: [.36, .28, .12 * k], ['fa' + s]: [.25, .1, .17 * k], ['pa' + s]: [.61, .058, .145 * k], ['ep' + s]: [.78, .05, .13 * k], ['th' + s]: [-.42, .24, .1 * k], ['sh' + s]: [-.13, .235, .225 * k], ['hk' + s]: [-.42, .07, .27 * k], ['pb' + s]: [-.21, .05, .305 * k], ['eh' + s]: [-.14, .045, .315 * k] })) },
  sit: { hips: [-.24, .25, 0], spine: [-.06, .44, 0], chest: [.13, .64, 0], neck: [.15, .76, 0], head: [.29, 1.04, 0], t0: [-.4, .16, 0], t1: [-.58, .06, .06], t2: [-.64, .05, .24], et: [-.54, .042, .42],
    ...pair((s, k) => ({ ['ua' + s]: [.17, .64, .11 * k], ['fa' + s]: [.15, .42, .145 * k], ['pa' + s]: [.23, .055, .15 * k], ['ep' + s]: [.32, .042, .16 * k], ['th' + s]: [-.22, .25, .1 * k], ['sh' + s]: [.03, .26, .235 * k], ['hk' + s]: [-.2, .062, .27 * k], ['pb' + s]: [.05, .05, .3 * k], ['eh' + s]: [.12, .045, .31 * k] })) },
};
J3.up = { ...J3.sleep, neck: [.39, .235, 0], head: [.585, .43, .03], latN: [0, .62, .78] }; // 還躺著，頭先抬起來
const HEAD = { sleep: POSE.sleep.head.slice(3), up: [.1, .15, .1], lie: POSE.lie.head.slice(3), sit: POSE.sit.head.slice(3), stand: POSE.stand.head.slice(3) }, SIZE = { sleep: .95, up: .95, lie: .95, sit: .86, stand: .84 };
const NEXT = { hips: 'spine', spine: 'chest', chest: 'neck', neck: 'head', t0: 't1', t1: 't2', t2: 'et', ...pair(s => ({ ['ua' + s]: 'fa' + s, ['fa' + s]: 'pa' + s, ['pa' + s]: 'ep' + s, ['th' + s]: 'sh' + s, ['sh' + s]: 'hk' + s, ['hk' + s]: 'pb' + s, ['pb' + s]: 'eh' + s })) };
const basis = (d, l) => { const a = d.clone().normalize(), c = l.clone().addScaledVector(a, -l.dot(a)).normalize(), b = new T.Vector3().crossVectors(a, c); return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(c, b, a)); };
const skull = ([tilt, turn, roll = 0]) => { const ct = Math.cos(tilt), st = Math.sin(tilt), cy = Math.cos(turn), sy = Math.sin(turn), cr = Math.cos(roll), sr = Math.sin(roll), f = ([x, y, z]) => { [y, z] = [y * cr - z * sr, y * sr + z * cr]; const X = x * ct - y * st; return D3([X * cy + z * sy, x * st + y * ct, -X * sy + z * cy]); }; return new T.Quaternion().setFromRotationMatrix(new T.Matrix4().makeBasis(f([0, 0, -1]), f([0, 1, 0]), f([1, 0, 0]))); };

function frame(o, name) { // 一個姿勢 → 每根骨頭相對上一根的位置和方向
  const K = J3[name], R = {}, W = {}, Q = {}, out = {}; o.rest.forEach(([n, p, x, y, z]) => { R[n] = new T.Vector3(x, y, z); });
  o.rest.forEach(([n, pi]) => { const p = pi < 0 ? null : o.rest[pi][0]; W[n] = P3(K[n]); let q; if (n === 'head') q = skull(HEAD[name]).multiply(skull(HEAD.stand).invert()); else { const m = NEXT[n], d = P3(K[m]).sub(W[n]).normalize(), r = R[m] ? R[m].clone().sub(R[n]).normalize() : n === 't2' ? D3([.03, -.16, .01]).normalize() : D3([.1, -.01, 0]).normalize(); if (/^(hips|spine|chest|neck)$/.test(n)) q = basis(d, D3(n === 'neck' && K.latN || K.lat || [0, 0, 1])).multiply(basis(r, D3([0, 0, 1])).invert()); else { const u = r.applyQuaternion(Q[p]); q = new T.Quaternion().setFromUnitVectors(u, d).multiply(Q[p]); } }
    Q[n] = q; const i = p ? Q[p].clone().invert() : null; out[n] = { p: p ? W[n].clone().sub(W[p]).applyQuaternion(i) : W[n].clone(), q: p ? i.multiply(q) : q.clone() }; }); return out;
}

function route(V, S, E) { // 從睡的地方到窩：一格一格找最短、不踩家具的路。真的沒路，就挑碰得最少的
  const H = V.H, [cx, cz] = V.L.c, G = .06, m = 1.3, x0 = Math.min(S[0], E[0]) - m, z0 = Math.min(S[1], E[1]) - m, nx = Math.ceil((Math.max(S[0], E[0]) + m - x0) / G), nz = Math.ceil((Math.max(S[1], E[1]) + m - z0) / G), R = [], b = H.at.dogbed;
  for (const [k, o] of Object.entries(H.at)) if (o.w && !/^(art|ink|photos|door|midori|cam|nap|dogbed)$/.test(k)) R.push([o.x - o.w / 2, o.z - o.d / 2, o.x + o.w / 2, o.z + o.d / 2]); for (const w of V.L.walls) { const X = [w[0], w[2]].map(v => (v - cx) * .01), Z = [w[1], w[3]].map(v => (v - cz) * .01); R.push([Math.min(...X) - .06, Math.min(...Z) - .06, Math.max(...X) + .06, Math.max(...Z) + .06]); }
  const gap = (x, z) => { let g = 9; for (const r of R) { const a = Math.max(r[0] - x, 0, x - r[2]), c = Math.max(r[1] - z, 0, z - r[3]); g = Math.min(g, Math.hypot(a, c)); } return g; }, C = new Float32Array(nx * nz), X = i => x0 + (i % nx) * G, Z = i => z0 + Math.floor(i / nx) * G; for (let i = 0; i < nx * nz; i++) { const g = gap(X(i), Z(i)); C[i] = g < .02 ? 400 : g < .17 ? 14 : g < .26 ? 1.6 : 1; }
  const id = ([x, z]) => clamp(Math.round((x - x0) / G), 0, nx - 1) + nx * clamp(Math.round((z - z0) / G), 0, nz - 1), s = id(S), e = id(E), D = new Float32Array(nx * nz).fill(1e9), from = new Int32Array(nx * nz).fill(-1), done = new Uint8Array(nx * nz), Q = [s]; D[s] = 0;
  while (Q.length) { let bi = 0; for (let i = 1; i < Q.length; i++) if (D[Q[i]] < D[Q[bi]]) bi = i; const i = Q.splice(bi, 1)[0]; if (i === e) break; if (done[i]) continue; done[i] = 1; const a = i % nx, c = Math.floor(i / nx); for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) { if (!u && !v || a + u < 0 || a + u >= nx || c + v < 0 || c + v >= nz) continue; const j = i + u + v * nx, d = D[i] + Math.hypot(u, v) * (C[i] + C[j]) / 2; if (d < D[j] - 1e-6) { D[j] = d; from[j] = i; Q.push(j); } } }
  const L = []; for (let i = e; i >= 0; i = from[i]) L.unshift([X(i), Z(i)]); L[L.length - 1] = E; const P = []; for (let i = 0; i < L.length; i++) { const w = L.slice(Math.max(0, i - 2), i + 3); P.push([w.reduce((q, v) => q + v[0], 0) / w.length, w.reduce((q, v) => q + v[1], 0) / w.length]); } P.push(E); P.gap = gap; return P;
}

const TO = [['up', .85, .5], ['lie', 1.15, .3], ['sit', .95, .12]]; // 換成哪個姿勢、換多久、停多久
export class Wake {
  constructor(V) { // 先備好，點下去才不會頓
    this.V = V; const u = this.u = { fz: { value: FZ }, uF: { value: 0 } }, m = mats.solid.clone(); m.userData.rig = () => u; m.onBeforeCompile = s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 vR,vN;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvR=vec3(-position.z,position.y,position.x);vN=vec3(-normal.z,normal.y,normal.x);'); fur(s); DITHER(s, 'n>=uF'); }; m.customProgramCacheKey = () => 'wake';
    const o = this.o = walker(Kit, mats, m); this.g = o.g; o.m.frustumCulled = false; this.g.visible = false; this.J = quad(o, { sit: 0, stand: WALK.stand }); this.J.tail = (st, go) => { const w = this.wag || 0, s = Math.sin(this.t * 9); o.b.t0.rotation.set(-.15 * go, s * .3 * w, 0); o.b.t1.rotation.set(0, s * .25 * w, 0); o.b.t2.rotation.set(0, s * .2 * w, 0); };
    this.K = Object.fromEntries(['sleep', 'up', 'lie', 'sit'].map(n => [n, frame(o, n)])); this.r0 = Object.fromEntries(o.rest.map(([n, p, x, y, z]) => [n, new T.Vector3(x, y, z).sub(p < 0 ? new T.Vector3() : new T.Vector3(...o.rest[p].slice(2)))])); this.names = o.rest.map(r => r[0]); V.scene.add(this.g);
  }
  put(K, L, w) { for (const n of this.names) { const b = this.o.b[n]; b.position.lerpVectors(K[n].p, L[n].p, w); b.quaternion.slerpQuaternions(K[n].q, L[n].q, w); } }
  now() { return Object.fromEntries(this.names.map(n => [n, { p: this.o.b[n].position.clone(), q: this.o.b[n].quaternion.clone() }])); }
  size(s) { this.s = s; this.g.scale.setScalar(HS * s / SC); }
  root(d, ox, s) { const k = s / SC, q = d.group.rotation.y, p = (ox - .12 * k) * HS; return [d.group.position.x + Math.cos(q) * p, d.group.position.z - Math.sin(q) * p, d.group.position.y, q - Math.PI / 2]; }
  start(flick) { // 從睡著的樣子開始
    const V = this.V, d = V.dog, b = V.H.at.dogbed, [x, z, y, yaw] = this.root(d, POSE.sleep.off[0], SIZE.sleep); this.on = true; this.t = 0; this.st = 'ear'; this.k = 0; this.i = 0; this.wag = 0; this.v = 0; d.flick(true); this.p = new T.Vector3(x, y, z); this.yaw = yaw; const r = 1.1, k = SIZE.sit / SC, p = (POSE.sit.off[0] - .12 * k) * HS; this.E = { x: b.x + Math.cos(r) * p, y: .17, z: b.z - Math.sin(r) * p, yaw: r - Math.PI / 2, r: Math.min(b.w || .6, b.d || .6) / 2 }; this.path = route(V, [x, z], [this.E.x, this.E.z]); this.n = 1; this.size(SIZE.sleep); this.put(this.K.sleep, this.K.sleep, 0); this.pose(); this.u.fz.value = FZ; this.u.uF.value = d.fade.value = 0;
  }
  pose() { this.g.position.copy(this.p); this.g.rotation.set(0, this.yaw, 0); }
  walk(dt, v) { for (const n of this.names) { this.o.b[n].position.copy(this.r0[n]); this.o.b[n].rotation.set(0, 0, 0); } this.J.move(dt, v / HS, { sit: 0, stand: 1, look: this.look || 0 }); }
  tick(dt) { // 回傳現在做到哪
    const d = this.V.dog, u = this.u; this.t += dt; this.k += dt;
    if (this.st === 'ear') { if (this.k < .62) return; this.g.visible = true; const f = clamp((this.k - .62) / .22, 0, 1); u.uF.value = d.fade.value = f; if (f >= 1) { d.mesh.visible = false; this.st = 'pose'; this.k = 0; this.a = this.K.sleep; this.sa = SIZE.sleep; } this.pose(); return; }
    if (this.st === 'pose') { const [n, l, w] = TO[this.i], f = ease(clamp(this.k / l, 0, 1)); this.put(this.a, this.K[n], f); this.size(this.sa + (SIZE[n] - this.sa) * f); if (n === 'up' || f >= 1) { const q = Math.sin(this.t * 1.6) * .05; this.o.b.head.rotateY(q * f); } this.pose(); if (this.k > l + w) { this.a = this.K[n]; this.sa = SIZE[n]; this.k = 0; if (++this.i >= TO.length) { this.st = 'rise'; this.J.go = 0; } } return; }
    if (this.st === 'rise') { const f = ease(clamp(this.k / .85, 0, 1)); this.walk(dt, 0); const L = this.now(); this.put(this.a, L, f); this.size(this.sa + (SIZE.stand - this.sa) * f); u.fz.value = FZ; this.pose(); if (this.k > 1.05) { this.st = 'walk'; this.k = 0; } return; }
    if (this.st === 'walk') { const P = this.path, p = this.p; while (this.n < P.length - 1 && Math.hypot(P[this.n][0] - p.x, P[this.n][1] - p.z) < .17) this.n++; const [tx, tz] = P[this.n], E = this.E, e = Math.hypot(E.x - p.x, E.z - p.z), a = wrap(Math.atan2(tx - p.x, tz - p.z) - this.yaw), c = clamp((Math.cos(a) - .2) / .8, 0, 1); this.yaw += clamp(a * 4, -2.3, 2.3) * dt; const w = .44 * c; this.v += (w - this.v) * (1 - Math.exp(-5 * dt)); p.x += Math.sin(this.yaw) * this.v * dt; p.z += Math.cos(this.yaw) * this.v * dt; p.y += (0 - p.y) * (1 - Math.exp(-5 * dt)); this.look = clamp(a, -.8, .8); u.fz.value = Math.max(0, FZ - this.k * .25); this.walk(dt, Math.max(this.v, Math.min(.2, Math.abs(a) * .3))); this.pose();
      if (e < E.r + .2 && Math.abs(wrap(Math.atan2(E.x - p.x, E.z - p.z) - this.yaw)) < .5 || this.k > 12) { this.st = 'hop'; this.k = 0; this.a = p.clone(); } return; }
    if (this.st === 'hop') { const f = clamp(this.k / .62, 0, 1), q = ease(f), E = this.E; this.p.set(this.a.x + (E.x - this.a.x) * q, this.a.y + (E.y - this.a.y) * ease(clamp(f * 1.5, 0, 1)) + Math.sin(f * Math.PI) * .05, this.a.z + (E.z - this.a.z) * q); this.look = 0; for (const n of this.names) { this.o.b[n].position.copy(this.r0[n]); this.o.b[n].rotation.set(0, 0, 0); } this.J.move(dt, 0, { sit: 0, stand: 1, air: f > .08 && f < .7 ? .4 : 0 }); this.pose(); this.g.rotation.set(-.2 * Math.sin(Math.min(1, f * 1.4) * Math.PI), this.yaw, 0, 'YXZ'); if (f >= 1) { this.st = 'turn'; this.k = 0; } return; }
    if (this.st === 'turn') { const a = wrap(this.E.yaw - this.yaw), s = clamp(a * 5, -2.6, 2.6); this.yaw += s * dt; this.walk(dt, Math.min(.22, Math.abs(s) * .1)); this.pose(); if (Math.abs(a) < .03) { this.yaw = this.E.yaw; this.st = 'sit'; this.k = 0; this.a = this.now(); u.fz.value = 0; } return; }
    if (this.st === 'sit') { const f = ease(clamp(this.k / .8, 0, 1)); this.put(this.a, this.K.sit, f); this.size(SIZE.stand + (SIZE.sit - SIZE.stand) * f); this.pose(); if (this.k > .9) { this.st = 'swap'; this.k = 0; this.V.settle(); d.pose('sit'); d.wag = .5; d.mesh.visible = true; d.fade.value = 1; } return; }
    const f = clamp(this.k / .3, 0, 1); u.uF.value = d.fade.value = 1 - f; if (f >= 1) this.stop();
  }
  stop() { this.on = false; this.g.visible = false; this.V.dog.fade.value = 0; this.V.dog.mesh.visible = true; }
}

export const lying = o => ({ K: frame(o, 'lie'), names: o.rest.map(r => r[0]) }); // 趴著的那一副骨頭：丸之屋廣場的司令台上也用（plaza.js）
