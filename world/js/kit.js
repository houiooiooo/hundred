// 積木：把很多小形狀合成一件東西，顏色直接寫在頂點上，手機畫起來快。
import * as T from '../vendor/three.js';

const cGeo = new Map();
const cached = (key, make) => { if (slow.job && !cGeo.has(key)) return { key, make }; if (!cGeo.has(key)) cGeo.set(key, make()); return cGeo.get(key); };
const tmpC = new T.Color(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpP = new T.Vector3(), tmpS = new T.Vector3();

// ── 慢慢蓋（主編 2026-12-27：「好，做無限版」）：slow.job 有東西的時候，積木、貼圖、上色都先記下來，不當場算；之後每一格用 job.step(幾毫秒) 算一點，算完的結果跟一次蓋好的一樣 ──
// 只有從頭到尾同步的一段（蓋場景的函式）裡面才開著，出來就關掉。形狀先給空的，算完才填進去，所以還沒算完的不能畫。
export const slow = { job: null, env: [] }; // env：蓋場景時臨時改的設定（land-wild.js 的 LITE），記下當時的值，之後算的時候先擺回去
export class Job {
  constructor() { this.T = []; this.m = new Map(); } // m：這次才用到的小形狀，蓋完就丟，不留在共用的抽屜裡（不然越積越多）
  get(q) { if (q.isBufferGeometry) return q; const k = q.key; if (cGeo.has(k)) return cGeo.get(k); let g = k && this.m.get(k); if (!g) { g = q.make(); if (k) this.m.set(k, g); } return g; }
  add(f) { const E = slow.env.map(g => g()); this.T.push(end => { const U = E.map(g => g()); try { return f(end); } finally { U.forEach(u => u()); } }); }
  during(f) { const o = slow.job; slow.job = this; try { return f(); } finally { slow.job = o; } }
  step(ms) { const end = performance.now() + ms; while (this.T.length) { if (this.T[0](end)) this.T.shift(); if (performance.now() >= end) break; } if (!this.T.length) this.m.clear(); return !this.T.length; } // 做完了回傳 true
}
export const atonce = f => { const o = slow.job; slow.job = null; try { return f(); } finally { slow.job = o; } }; // 這一小段一定要當場算好（後面馬上要讀它的點）
export const later = f => { if (slow.job) slow.job.add(() => { f(); return true; }); else f(); };
export const drip = g => { if (slow.job) slow.job.add(end => { do if (g.next().done) return true; while (performance.now() < end); return false; }); else while (!g.next().done); }; // 一段一段做的：慢慢蓋的時候分好幾格，平常一口氣做完
const NM = new T.Matrix3();
function fill(L, out, J) { // 一堆積木合成一個形狀：先數有幾點，再一點一點寫進去
  let i = 0, n = 0, st = 0, P, N, C, D, at = 0, v = 0, r = null; return end => {
    for (; st === 0;) { if (i === L.length) { st = 1; P = new Float32Array(n * 3); N = new Float32Array(n * 3); C = new Float32Array(n * 3); if (L[0].dt) D = new Float32Array(n * 4); i = 0; break; } const q = L[i++]; q.g = J.get(q.g); q.n = q.g.index ? q.g.index.count : q.g.attributes.position.count; n += q.n; if (performance.now() >= end) return false; }
    for (; i < L.length;) {
      const q = L[i], o = q.o, g = q.g; if (!r) { v = 0; tmpE.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ'); const sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1; tmpM.compose(tmpP.set(o.x || 0, o.y || 0, o.z || 0), tmpQ.setFromEuler(tmpE), tmpS.set(sx, sy, sz)); if (q.b) tmpM.premultiply(q.b); r = { e: tmpM.elements.slice(), m: NM.getNormalMatrix(tmpM).elements.slice(), sx, sy, sz, f: typeof q.c === 'function' }; if (!r.f) { tmpC.set(q.c); r.c = [tmpC.r, tmpC.g, tmpC.b]; } if (q.dt) { g.boundingBox || g.computeBoundingBox(); const b = g.boundingBox, d = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz]; r.q = d[1] > d[0] && d[1] >= d[2] ? 1 : d[2] > d[0] ? 2 : 0; r.sd = (i + 1) * 1.37 % 11; } }
      const { e, m, c, sx, sy, sz } = r, I = g.index?.array, p = g.attributes.position.array, s = g.attributes.normal.array, k1 = Math.min(q.n, v + 512), t = q.dt?.t;
      for (; v < k1; v++, at++) { const a = (I ? I[v] : v) * 3, x = p[a], y = p[a + 1], z = p[a + 2], u = s[a], w = s[a + 1], h = s[a + 2], j = at * 3; P[j] = e[0] * x + e[4] * y + e[8] * z + e[12]; P[j + 1] = e[1] * x + e[5] * y + e[9] * z + e[13]; P[j + 2] = e[2] * x + e[6] * y + e[10] * z + e[14]; const X = m[0] * u + m[3] * w + m[6] * h, Y = m[1] * u + m[4] * w + m[7] * h, Z = m[2] * u + m[5] * w + m[8] * h, l = 1 / (Math.sqrt(X * X + Y * Y + Z * Z) || 1); N[j] = X * l; N[j + 1] = Y * l; N[j + 2] = Z * l; if (c) { C[j] = c[0]; C[j + 1] = c[1]; C[j + 2] = c[2]; } else { tmpC.set(q.c(P[j], P[j + 1], P[j + 2], v)); C[j] = tmpC.r; C[j + 1] = tmpC.g; C[j + 2] = tmpC.b; }
        if (D) { let A = x * sx, B = y * sy, E = z * sz; const d = at * 4; if (t === 6) { if (r.q === 1) { const o_ = B; B = A; A = o_; } else if (r.q === 2) { const o_ = E; E = A; A = o_; } } const sd = t === 8 ? 0 : r.sd; D[d] = A + sd; D[d + 1] = B + sd; D[d + 2] = E; D[d + 3] = t; } }
      if (v >= q.n) { r = null; i++; q.g = q.c = null; } if (performance.now() >= end) return false;
    }
    out.setAttribute('position', new T.BufferAttribute(P, 3)); out.setAttribute('normal', new T.BufferAttribute(N, 3)); out.setAttribute('color', new T.BufferAttribute(C, 3)); if (D) out.setAttribute('dt', new T.BufferAttribute(D, 4)); return true;
  };
}
export class Kit {
  constructor() { this.solid = []; this.glass = []; this.glow = []; this.base = null; }
  // 之後加的東西都相對於這個位置
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)); return this; }
  add(geo, color, o = {}) {
    if (slow.job) { this[o.layer || 'solid'].push({ g: geo, c: color, o, b: this.base }); return this; }
    let g = geo.clone();
    if (g.index) g = g.toNonIndexed();
    for (const n of Object.keys(g.attributes)) if (n !== 'position' && n !== 'normal') g.deleteAttribute(n);
    tmpE.set(o.rx || 0, o.ry || 0, o.rz || 0, o.order || 'XYZ');
    tmpM.compose(tmpP.set(o.x || 0, o.y || 0, o.z || 0), tmpQ.setFromEuler(tmpE), tmpS.set(o.sx ?? o.s ?? 1, o.sy ?? o.s ?? 1, o.sz ?? o.s ?? 1));
    if (this.base) tmpM.premultiply(this.base);
    g.applyMatrix4(tmpM);
    const n = g.attributes.position.count, col = new Float32Array(n * 3);
    if (typeof color === 'function') {
      const p = g.attributes.position;
      for (let i = 0; i < n; i++) { tmpC.set(color(p.getX(i), p.getY(i), p.getZ(i))); col.set([tmpC.r, tmpC.g, tmpC.b], i * 3); }
    } else { tmpC.set(color); for (let i = 0; i < n; i++) { col[i * 3] = tmpC.r; col[i * 3 + 1] = tmpC.g; col[i * 3 + 2] = tmpC.b; } }
    g.setAttribute('color', new T.BufferAttribute(col, 3));
    this[o.layer || 'solid'].push(g);
    return this;
  }
  box(w, h, d, c, o = {}) {
    const r = Math.min(o.r ?? .06, w / 2, h / 2, d / 2) * .999;
    return this.add(cached(`b${w},${h},${d},${r}`, () => new T.RoundedBoxGeometry(w, h, d, 2, r)), c, o);
  }
  cyl(rt, rb, h, c, o = {}) { const n = o.n || 28; return this.add(cached(`c${rt},${rb},${h},${n},${o.open || 0}`, () => new T.CylinderGeometry(rt, rb, h, n, 1, !!o.open)), c, o); }
  sph(r, c, o = {}) { return this.add(cached(`s${r}`, () => new T.SphereGeometry(r, 20, 14)), c, o); }
  dome(r, c, o = {}) { return this.add(cached(`d${r}`, () => new T.SphereGeometry(r, 22, 10, 0, Math.PI * 2, 0, Math.PI / 2)), c, o); }
  tor(r, t, c, o = {}) { return this.add(cached(`t${r},${t},${o.arc || 0}`, () => new T.TorusGeometry(r, t, 10, 28, o.arc || Math.PI * 2)), c, o); }
  cap(r, h, c, o = {}) { return this.add(cached(`k${r},${h}`, () => new T.CapsuleGeometry(r, h, 6, 14)), c, o); }
  lathe(pts, c, o = {}) { return this.add(cached('l' + pts.flat().join(), () => new T.LatheGeometry(pts.map(p => new T.Vector2(p[0], p[1])), 32)), c, o); }
  ext(pts, depth, c, o = {}) {
    return this.add(cached('e' + pts.flat().join() + depth, () => {
      const s = new T.Shape(pts.map(p => new T.Vector2(p[0], p[1])));
      const g = new T.ExtrudeGeometry(s, { depth, bevelEnabled: true, bevelSize: o.b ?? .03, bevelThickness: o.b ?? .03, bevelSegments: 2, curveSegments: 10 });
      g.translate(0, 0, -depth / 2); return g;
    }), c, o);
  }
  tube(pts, r, c, o = {}) { const make = () => new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed), o.seg || 24, r, 8, !!o.closed); return this.add(slow.job ? { make } : make(), c, o); }
  build() {
    const out = {}, J = slow.job; if (J) { for (const k of ['solid', 'glass', 'glow']) { const L = this[k]; out[k] = L.length ? new T.BufferGeometry() : null; if (L.length) J.add(fill(L, out[k], J)); this[k] = []; } return out; }
    for (const k of ['solid', 'glass', 'glow']) out[k] = this[k].length ? T.mergeGeometries(this[k]) : null;
    return out;
  }
}

export const mats = {
  solid: new T.MeshStandardMaterial({ vertexColors: true, roughness: .72, metalness: 0 }),
  glass: new T.MeshStandardMaterial({ vertexColors: true, roughness: .12, metalness: .05, transparent: true, opacity: .42, depthWrite: false }),
  glow: new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
  ghost: new T.MeshStandardMaterial({ color: '#fffdf8', roughness: .95, transparent: true, opacity: .92 }),
};

export function meshOf(parts, { ghost = false, shadow = true } = {}) {
  const g = new T.Group();
  for (const k of ['solid', 'glass', 'glow']) if (parts[k]) {
    const m = new T.Mesh(parts[k], ghost ? mats.ghost : k === 'solid' && parts.mat || mats[k]);
    m.castShadow = shadow && k !== 'glow'; m.receiveShadow = k === 'solid';
    if (k === 'glass') m.renderOrder = 2;
    g.add(m);
  }
  return g;
}
