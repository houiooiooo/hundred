// 人體模型（MakeHuman 基礎網格，CC0）。單位是公分，圖會沿著皮膚攤開來貼。
import * as T from '../vendor/three.js';

const dec = (s, A) => { const b = atob(s), u = new Uint8Array(b.length); for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i); return new A(u.buffer); };
const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sst = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

export class Body {
  static async load() { const r = await fetch('data/body.json'); return new Body(await r.json()); }
  constructor(d) {
    this.n = d.n; this.keys = d.keys; this.q = d.q.map(s => dec(s, Int16Array)); this.joints = d.joints; this.F = dec(d.f, Uint16Array); this.topo();
    this.geo = new T.BufferGeometry(); this.pos = new Float32Array(this.N * 3); this.geo.setAttribute('position', new T.BufferAttribute(this.pos, 3)); this.geo.setIndex(new T.BufferAttribute(this.index, 1)); this.cov = new Float32Array(this.N); this.geo.setAttribute('cov', new T.BufferAttribute(this.cov, 1));
    this.o = { sex: 'm', build: 0, height: 0, thick: { ua: 1, fa: 1, th: 1, ca: 1 } };
  }
  topo() { // 把四邊形再細分一次，曲面才會圓
    const F = this.F, nf = F.length / 4, n = this.n, E = new Map(), ev = [], ef = []; const fe = new Uint32Array(F.length);
    for (let i = 0; i < nf; i++) for (let k = 0; k < 4; k++) { const a = F[i * 4 + k], b = F[i * 4 + (k + 1) % 4], key = a < b ? a * n + b : b * n + a; let e = E.get(key); if (e === undefined) { e = ev.length / 2; E.set(key, e); ev.push(a, b); ef.push(i, -1); } else ef[e * 2 + 1] = i; fe[i * 4 + k] = e; }
    const ne = ev.length / 2; this.ev = new Uint32Array(ev); this.ef = new Int32Array(ef); this.nf = nf; this.ne = ne; this.N = n + ne + nf; const ix = new Uint32Array(nf * 24); let p = 0;
    for (let i = 0; i < nf; i++) for (let k = 0; k < 4; k++) { const a = F[i * 4 + k], e1 = n + fe[i * 4 + k], e0 = n + fe[i * 4 + (k + 3) % 4], f = n + ne + i; ix[p++] = a; ix[p++] = e1; ix[p++] = f; ix[p++] = a; ix[p++] = f; ix[p++] = e0; }
    this.index = ix; // 鄰接表
    const deg = new Uint32Array(this.N + 1); for (let i = 0; i < ix.length; i++) deg[ix[i] + 1]++; for (let i = 0; i < this.N; i++) deg[i + 1] += deg[i]; const vt = new Uint32Array(ix.length), c = deg.slice(); for (let i = 0; i < ix.length; i++) vt[c[ix[i]]++] = i / 3 | 0; this.vtO = deg; this.vt = vt;
  }
  bones() {
    const s = this.scale, j = this.J, out = []; const g = k => j[k].map(x => x * s);
    for (const d of 'lr') out.push({ k: 'ua', a: g(d + 'sh'), b: g(d + 'el') }, { k: 'fa', a: g(d + 'el'), b: g(d + 'ha') }, { k: 'th', a: g(d + 'ul'), b: g(d + 'kn') }, { k: 'ca', a: g(d + 'kn'), b: g(d + 'an') });
    const hy = g('lul')[1], ny = g('lsh')[1] + 8; out.push({ k: 'sp', a: [0, ny, 0], b: [0, hy, 1] }); return out;
  }
  shape(o = {}) {
    Object.assign(this.o, o); const O = this.o, n = this.n, m = O.sex === 'm', base = m ? 0 : 4, w = O.build, q0 = this.q[base]; const add = w > 0 ? (w <= 1 ? [[base + 1, w]] : [[base + 1, Math.max(0, 2 - w)], [base + 2, w - 1]]) : w < 0 ? [[base + 3, -w]] : [];
    const p = new Float32Array(n * 3); for (let i = 0; i < p.length; i++) { let v = q0[i]; for (const [k, a] of add) v += (this.q[k][i] - q0[i]) * a; p[i] = v / 100; }
    this.J = {}; const jk = this.joints[this.keys[base]]; for (const k in jk) this.J[k] = jk[k].map((v, i) => { let r = v; for (const [b, a] of add) r += (this.joints[this.keys[b]][k][i] - v) * a; return r; });
    const H0 = m ? 172 : 160; this.scale = (O.height || H0) / H0; const s = this.scale; if (s !== 1) for (let i = 0; i < p.length; i++) p[i] *= s;
    const B = this.B = this.bones(); // 粗細
    if (Object.values(O.thick).some(v => Math.abs(v - 1) > .001)) for (let i = 0; i < n; i++) { const x = p[i * 3], y = p[i * 3 + 1], z = p[i * 3 + 2]; let bd = 1e9, bb = null, bt = 0; for (const b of B) { const [d, t] = segD(x, y, z, b); if (d < bd) { bd = d; bb = b; bt = t; } } const f = O.thick[bb.k]; if (!f || f === 1) continue; const e = bb.k === 'fa' || bb.k === 'ca' ? sst(-.05, .16, bt) * (1 - sst(.92, 1.08, bt)) : sst(.02, .3, bt) * (1 - sst(.86, 1.06, bt)), g = 1 + (f - 1) * e; for (let k = 0; k < 3; k++) { const c = bb.a[k] + (bb.b[k] - bb.a[k]) * bt; p[i * 3 + k] = c + (p[i * 3 + k] - c) * g; } }
    this.subdivide(p); this.cover(); this.geo.attributes.position.needsUpdate = true; this.geo.attributes.cov.needsUpdate = true; this.geo.computeVertexNormals(); this.nor = this.geo.attributes.normal.array; this.geo.computeBoundingSphere(); this.geo.computeBoundingBox(); return this;
  }
  subdivide(p) {
    const { n, nf, ne, F, ev, ef, pos: P } = this, fo = (n + ne) * 3, eo = n * 3; const sF = new Float32Array(n * 3), sE = new Float32Array(n * 3), cF = new Uint16Array(n), cE = new Uint16Array(n), bd = new Uint8Array(n), sB = new Float32Array(n * 3);
    for (let i = 0; i < nf; i++) for (let k = 0; k < 3; k++) { let v = 0; for (let j = 0; j < 4; j++) v += p[F[i * 4 + j] * 3 + k]; v /= 4; P[fo + i * 3 + k] = v; for (let j = 0; j < 4; j++) { const a = F[i * 4 + j]; sF[a * 3 + k] += v; if (!k) cF[a]++; } }
    for (let e = 0; e < ne; e++) { const a = ev[e * 2], b = ev[e * 2 + 1], f0 = ef[e * 2], f1 = ef[e * 2 + 1]; cE[a]++; cE[b]++; if (f1 < 0) { bd[a]++; bd[b]++; } for (let k = 0; k < 3; k++) { const m = (p[a * 3 + k] + p[b * 3 + k]) / 2; sE[a * 3 + k] += m; sE[b * 3 + k] += m; if (f1 < 0) { sB[a * 3 + k] += p[b * 3 + k]; sB[b * 3 + k] += p[a * 3 + k]; P[eo + e * 3 + k] = m; } else P[eo + e * 3 + k] = (m * 2 + P[fo + f0 * 3 + k] + P[fo + f1 * 3 + k]) / 4; } }
    for (let i = 0; i < n; i++) { const c = cF[i]; for (let k = 0; k < 3; k++) { const o = i * 3 + k; if (bd[i] || c < 3) P[o] = bd[i] === 2 ? (6 * p[o] + sB[o]) / 8 : p[o]; else P[o] = (sF[o] / c + 2 * sE[o] / cE[i] + (c - 3) * p[o]) / c; } }
  }
  cover() { // 短褲與胸衣，只是一塊顏色
    const P = this.pos, s = this.scale, hy = this.J.lul[1] * s, sy = this.J.lsh[1] * s, f = this.o.sex === 'f';
    for (let i = 0; i < this.N; i++) { const x = Math.abs(P[i * 3]), y = P[i * 3 + 1]; let d = -9; if (x < 26 * s) { const leg = y - (hy - 13 * s - x * .12), top = (hy + 9 * s) - y; d = Math.min(leg, top); } if (f && x < 17.2 * s) d = Math.max(d, Math.min(y - (sy - 19 * s), (sy - 7.5 * s) - y)); this.cov[i] = d; }
  }
  axisAt(x, y, z, out) { // 這個位置的「往上」：沿著骨頭往身體中心
    let sx = 0, sy = 0, sz = 0, bk = null, bd = 1e9; for (const b of this.B) { const [d] = segD(x, y, z, b), r = b.k === 'sp' ? Math.max(1, d - 8) : Math.max(1, d), w = 1 / r ** 5; const l = Math.hypot(b.a[0] - b.b[0], b.a[1] - b.b[1], b.a[2] - b.b[2]); sx += w * (b.a[0] - b.b[0]) / l; sy += w * (b.a[1] - b.b[1]) / l; sz += w * (b.a[2] - b.b[2]) / l; if (r < bd) { bd = r; bk = b; } } out.set(sx, sy, sz).normalize(); return bk;
  }
  // 從一點開始，沿著皮膚量距離，把附近攤平（離散指數映射）
  unfold(tri, pt, nrm, up, R) {
    const { pos: P, nor: N, index: I, vtO, vt } = this; const n0 = nrm, t2 = V1.copy(up).addScaledVector(n0, -up.dot(n0)).normalize(), t1 = V2.crossVectors(t2, n0).normalize(); const ux = t1.x, uy = t1.y, uz = t1.z, vx = t2.x, vy = t2.y, vz = t2.z, nx = n0.x, ny = n0.y, nz = n0.z;
    const D = this.D ||= new Float32Array(this.N), S = this.S ||= new Uint8Array(this.N), U = this.U ||= new Float32Array(this.N * 2), W = this.W ||= new Float32Array(this.N); if (this.touched) for (const i of this.touched) { S[i] = 0; W[i] = 0; U[i * 2] = U[i * 2 + 1] = 0; } const touched = this.touched = [], heap = new Heap(D);
    const proj = (dx, dy, dz, ax, ay, az, len) => { // 把 a 的法線轉到 n0，再投影
      const c = ax * nx + ay * ny + az * nz, kx = ay * nz - az * ny, ky = az * nx - ax * nz, kz = ax * ny - ay * nx; let rx, ry, rz; if (c > -.995) { const g = 1 / (1 + c), kd = (kx * dx + ky * dy + kz * dz) * g; rx = dx * c + (ky * dz - kz * dy) + kx * kd; ry = dy * c + (kz * dx - kx * dz) + ky * kd; rz = dz * c + (kx * dy - ky * dx) + kz * kd; } else { rx = dx; ry = dy; rz = dz; }
      let a = rx * ux + ry * uy + rz * uz, b = rx * vx + ry * vy + rz * vz; const m = Math.hypot(a, b); if (m > 1e-6) { a *= len / m; b *= len / m; } PR[0] = a; PR[1] = b; };
    for (let k = 0; k < 3; k++) { const i = I[tri * 3 + k], dx = P[i * 3] - pt.x, dy = P[i * 3 + 1] - pt.y, dz = P[i * 3 + 2] - pt.z, l = Math.hypot(dx, dy, dz); proj(dx, dy, dz, nx, ny, nz, l); D[i] = l; W[i] = 1; U[i * 2] = PR[0]; U[i * 2 + 1] = PR[1]; S[i] = 1; touched.push(i); heap.push(i); }
    const done = []; while (heap.a.length) { const r = heap.pop(); if (S[r] === 2) continue; S[r] = 2; done.push(r); const w = W[r]; const ru = U[r * 2] /= w, rv = U[r * 2 + 1] /= w; W[r] = 1; if (D[r] > R) continue; const px = P[r * 3], py = P[r * 3 + 1], pz = P[r * 3 + 2], ax = N[r * 3], ay = N[r * 3 + 1], az = N[r * 3 + 2];
      for (let h = vtO[r]; h < vtO[r + 1]; h++) { const t = vt[h]; for (let k = 0; k < 3; k++) { const q = I[t * 3 + k]; if (q === r || S[q] === 2) continue; const dx = P[q * 3] - px, dy = P[q * 3 + 1] - py, dz = P[q * 3 + 2] - pz, l = Math.hypot(dx, dy, dz) || 1e-5; proj(dx, dy, dz, (ax + N[q * 3]) / 2, (ay + N[q * 3 + 1]) / 2, (az + N[q * 3 + 2]) / 2, l); const g = 1 / l; U[q * 2] += g * (ru + PR[0]); U[q * 2 + 1] += g * (rv + PR[1]); W[q] += g; const d = D[r] + l; if (!S[q]) { S[q] = 1; touched.push(q); D[q] = d; heap.push(q); } else if (d < D[q]) { D[q] = d; heap.push(q); } } } }
    this.done = done; return done;
  }
  // 圖的範圍內的三角形 → 貼紙
  sticker(w, h, rot, flip) {
    const { S, U, D, pos: P, nor: N, index: I, vtO, vt, done } = this, c = Math.cos(rot), s = Math.sin(rot), seen = new Set(), pos = [], nor = [], uv = []; const X = new Float32Array(6);
    for (const r of done) for (let q = vtO[r]; q < vtO[r + 1]; q++) { const t = vt[q]; if (seen.has(t)) continue; seen.add(t); let ok = true, x0 = 9, x1 = -9, y0 = 9, y1 = -9; for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; if (S[i] !== 2) { ok = false; break; } const u = U[i * 2], v = U[i * 2 + 1], a = (u * c + v * s) / w, b = (-u * s + v * c) / h; X[k * 2] = a; X[k * 2 + 1] = b; x0 = Math.min(x0, a); x1 = Math.max(x1, a); y0 = Math.min(y0, b); y1 = Math.max(y1, b); } if (!ok || x0 > .5 || x1 < -.5 || y0 > .5 || y1 < -.5 || (x1 - x0) * w > 4 || (y1 - y0) * h > 4) continue;
      for (let k = 0; k < 3; k++) { const i = I[t * 3 + k]; pos.push(P[i * 3] + N[i * 3] * .035, P[i * 3 + 1] + N[i * 3 + 1] * .035, P[i * 3 + 2] + N[i * 3 + 2] * .035); nor.push(N[i * 3], N[i * 3 + 1], N[i * 3 + 2]); uv.push(flip ? .5 - X[k * 2] : .5 + X[k * 2], .5 + X[k * 2 + 1]); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new T.Float32BufferAttribute(nor, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(uv, 2)); return g;
  }
  girth(tri, pt, axis) { // 這裡繞一圈幾公分
    const { pos: P, index: I, vtO, vt } = this, d0 = pt.dot(axis), sd = i => P[i * 3] * axis.x + P[i * 3 + 1] * axis.y + P[i * 3 + 2] * axis.z - d0; const seen = new Set([tri]), st = [tri]; let sum = 0;
    while (st.length && seen.size < 9000) { const t = st.pop(), v = [I[t * 3], I[t * 3 + 1], I[t * 3 + 2]], d = v.map(sd), cut = []; for (let k = 0; k < 3; k++) { const a = k, b = (k + 1) % 3; if ((d[a] >= 0) !== (d[b] >= 0)) { const f = d[a] / (d[a] - d[b]), A = v[a] * 3, B = v[b] * 3; cut.push([P[A] + (P[B] - P[A]) * f, P[A + 1] + (P[B + 1] - P[A + 1]) * f, P[A + 2] + (P[B + 2] - P[A + 2]) * f]); } } if (cut.length !== 2) continue; sum += Math.hypot(cut[0][0] - cut[1][0], cut[0][1] - cut[1][1], cut[0][2] - cut[1][2]); for (const i of v) for (let h = vtO[i]; h < vtO[i + 1]; h++) if (!seen.has(vt[h])) { seen.add(vt[h]); st.push(vt[h]); } }
    return sum;
  }
}
function segD(x, y, z, b) { const ax = b.a[0], ay = b.a[1], az = b.a[2], dx = b.b[0] - ax, dy = b.b[1] - ay, dz = b.b[2] - az, L = dx * dx + dy * dy + dz * dz; const t = clamp(((x - ax) * dx + (y - ay) * dy + (z - az) * dz) / L, 0, 1); return [Math.hypot(x - ax - dx * t, y - ay - dy * t, z - az - dz * t), t]; }
class Heap { constructor(D) { this.a = []; this.k = []; this.D = D; } push(i) { const a = this.a, K = this.k; let c = a.length; const d = this.D[i]; a.push(i); K.push(d); while (c) { const p = c - 1 >> 1; if (K[p] <= d) break; a[c] = a[p]; K[c] = K[p]; c = p; } a[c] = i; K[c] = d; } pop() { const a = this.a, K = this.k, r = a[0], i = a.pop(), d = K.pop(), n = a.length; if (n) { let c = 0; for (;;) { let l = c * 2 + 1; if (l >= n) break; if (l + 1 < n && K[l + 1] < K[l]) l++; if (K[l] >= d) break; a[c] = a[l]; K[c] = K[l]; c = l; } a[c] = i; K[c] = d; } return r; } }
const V1 = new T.Vector3(), V2 = new T.Vector3(), PR = [0, 0];
