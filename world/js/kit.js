// 積木：把很多小形狀合成一件東西，顏色直接寫在頂點上，手機畫起來快。
import * as T from '../vendor/three.js';

const cGeo = new Map();
const cached = (key, make) => { if (!cGeo.has(key)) cGeo.set(key, make()); return cGeo.get(key); };
const tmpC = new T.Color(), tmpM = new T.Matrix4(), tmpQ = new T.Quaternion(), tmpE = new T.Euler(), tmpP = new T.Vector3(), tmpS = new T.Vector3();

export class Kit {
  constructor() { this.solid = []; this.glass = []; this.glow = []; this.base = null; }
  // 之後加的東西都相對於這個位置
  at(x = 0, y = 0, z = 0, ry = 0, s = 1) { this.base = new T.Matrix4().compose(new T.Vector3(x, y, z), new T.Quaternion().setFromEuler(new T.Euler(0, ry, 0)), new T.Vector3(s, s, s)); return this; }
  add(geo, color, o = {}) {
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
  tube(pts, r, c, o = {}) { return this.add(new T.TubeGeometry(new T.CatmullRomCurve3(pts.map(p => new T.Vector3(...p)), !!o.closed), o.seg || 24, r, 8, !!o.closed), c, o); }
  build() {
    const out = {};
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
