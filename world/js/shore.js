// 兩個有水的地方，都是真的去過的（主編 2026-12-25 給的四張照片）。
// 野溪：石頭路的盡頭。「後來也真的讓他泡到了」。查理停在岸邊，丸丸自己走下去，水到肚子，站著泡，偶爾回頭看查理。水裡的人不做。
// 第一次看海：地圖邊緣一小段礫灘。「他在海邊第一次見海他一開始很怕後來有笑」。浪來就退，浪退了再探頭；查理停一會兒，牠就不退了，坐下來笑。
// 沒有牌子、沒有聲音。看不到就整組不畫；水不讓車開進去。丸丸是同一隻，在這兩個地方是三歲的樣子。
import * as T from '../vendor/three.js';
import { tinted, rnd, clamp, lerp, damp, smooth, TAU } from './land-kit.js';
import { vn } from './land-cat.js';
import { kind, geo } from './land-flora.js';
import { wrap } from './drive.js';
import { gravel, Trail, STONE, mixup, sparse } from './trail.js';

const K = .8, lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, mix3 = (a, b, t) => a.map((v, i) => lerp(v, b[i], t));
let SD = 40; const S = (a, b) => a + rnd(SD += 1.37) * (b - a);

kind('k-hang', (g, { S, hx, mx, pick2 }) => { // 岩壁上垂下來的長草：上面綠的，底下枯的
  for (let i = 0; i < 40; i++) { const dry = i % 5 < 2; g.leaf(S(.5, 1.15), S(.012, .02), { r: S(-1.15, 1.15), p: S(.2, .95), d: S(2.0, 3.1), sh: 'grass', col: pick2(dry ? ['#8c7f4e', '#a08d58', '#77683f'] : ['#6f8a34', '#86a044', '#587530', '#94a852']), nv: 5, nu: 1, f: 0, x: S(-.13, .13), z: S(-.05, .05), y: S(-.03, .05), vein: 0 }); }
});
kind('k-spray', (g, { S, hx, mx, pick2 }) => { // 貼著岩壁長的一小叢圓葉子
  for (let i = 0; i < 26; i++) g.leaf(S(.08, .15), S(.05, .08), { r: S(-1.4, 1.4), p: S(-.7, .7), d: S(.5, 1.3), x: S(-.22, .22), y: S(-.3, .14), z: S(0, .06), sh: 'oval', col: pick2(['#5b8a35', '#75a043', '#47702b', '#8fb556']), nv: 2, nu: 1, f: 0, vein: .3 });
});
kind('k-frond', (g, { S, hx, mx, pick2 }) => { // 那片枯黃的大蕨葉，直直掛著
  const L = 1.35, at = v => [.05 * Math.sin(v * 2), -L * v, .1 + .16 * Math.sin(v * 2.6)]; g.tube([at(0), at(.35), at(.7), at(1)], .011, .003, '#6b5a2e', 4);
  for (let j = 1; j < 25; j++) for (const s of [-1, 1]) { const v = j / 25, q = at(v), w = .34 * Math.pow(Math.sin(Math.PI * Math.min(1, v * .86 + .1)), .7), c = mx(hx('#8fa03e'), hx('#a8742f'), clamp(v * 1.25 - .15 + S(-.15, .15), 0, 1)); g.leaf(w, .05, { x: q[0], y: q[1], z: q[2], r: s * 1.5, p: -.35, d: .55, sh: 'pal', col: c, nv: 3, nu: 1, f: 0, vein: .5 }); }
});
kind('k-vine', (g, { S, hx, mx, pick2 }) => { // 一大束垂到水面的藤，尾巴往左邊飄
  for (let i = 0; i < 17; i++) { const a = S(-.09, .09), b = S(-.06, .06), e = S(-.16, .1), y1 = i % 4 ? 0 : S(.5, 1.4), at = v => [a * (1 + .5 * Math.sin(v * 7 + i)) - Math.max(0, v - .62) ** 2 * 3.2 + e * v * .4, 3.05 - 3.02 * v * (1 - y1 * .33), b + .1 + .5 * v + .04 * Math.sin(v * 9 + i * 2)]; g.tube([at(0), at(.2), at(.4), at(.6), at(.8), at(1)], .011, .005, pick2(['#8a7440', '#a08a52', '#6f5a30', '#b09a5e']), 4); }
  for (let i = 0; i < 30; i++) { const v = i < 12 ? S(.86, 1) : S(0, 1), x = -((Math.max(0, v - .62) ** 2) * 3.2) + S(-.1, .1); g.leaf(S(.08, .13), .075, { x, y: 3.05 - 3.0 * v + .02, z: .14 + .5 * v + S(0, .07), r: S(-1.3, 1.3), p: S(-.6, .5), d: .7, sh: 'heart', col: pick2(['#7fae3e', '#9cc654', '#639233']), nv: 2, nu: 1, f: 0, vein: .3 }); }
});

const leafy = u => tinted(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wT,lK;uniform vec4 lA;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
if(lK>0.){vec2 e=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz-lA.xy;float f=dot(e,lA.zw),l=abs(e.x*lA.w-e.y*lA.z);transformed*=1.-.985*lK*clamp((3.1-l)/.8,0.,1.)*clamp((f-.5)/.8,0.,1.)*clamp((10.-f)*.5,0.,1.);}
vec4 w0=instanceMatrix*vec4(position,1.);
#else
vec4 w0=vec4(position,1.);
#endif
{float a=sin(wT*1.1+w0.x*.7+w0.z*.4);transformed+=vec3(a*.02,sin(wT*2.7+position.x*19.)*.004,a*.012)*min(1.,length(position)*1.2);}`); }, 'shoreleaf', 'dt');
const inst = (g, k, seed, mat, L, shadow) => { L = mixup(L); const m = new T.InstancedMesh(geo(k, seed), mat, L.length), o = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); L.forEach(([x, y, z, s, ry, v = 1, lean = 0], i) => { m.setMatrixAt(i, o.compose(new T.Vector3(x, y, z), q.setFromEuler(e.set(lean, ry, 0, 'YXZ')), new T.Vector3(s, s, s))); const b = v * S(.84, 1.1); m.setColorAt(i, c.setRGB(b * S(.95, 1.05), b, b * S(.9, 1.02))); }); m.castShadow = !!shadow; m.receiveShadow = true; m.computeBoundingSphere(); m.userData.lod = /bush|fern|spray|hang/.test(k) ? .5 : 1; g.add(m); return m; };
const plain = (g, key, shadow) => ({ mesh(q, det = 'vec4(position*.8,7.)', o = {}) { const m = new T.Mesh(q, tinted(new T.MeshLambertMaterial({ vertexColors: true, ...o }), null, key, det)); m.receiveShadow = true; m.castShadow = !!shadow; g.add(m); return m; } });
// 一塊會跟著地形起伏的布：f(x,z) → [高, r, g, b, 透明]
const sheet = (x0, x1, z0, z1, nu, nv, f, uv = 2.1) => { const P = [], C = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = lerp(x0, x1, i / nu), z = lerp(z0, z1, j / nv), q = f(x, z); P.push(x, q[0], z); C.push(q[1], q[2], q[3], q[4]); U.push(x / uv, z / uv); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 4)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); g.computeVertexNormals(); return g; };
// 石頭：圓的，大小不一
const boulder = (() => { let G; return () => { if (G) return G; const q = new T.IcosahedronGeometry(1, 2), p = q.attributes.position; for (let i = 0; i < p.count; i++) { const x = p.getX(i), y = p.getY(i), z = p.getZ(i), f = 1 + .2 * vn(x * 1.1 + 4, y * 1.1, z * 1.1) + .06 * vn(x * 3.2, y * 3.2 + 7, z * 3.2); p.setXYZ(i, x * f, y * f * (y < 0 ? .7 : .86), z * f); } q.computeVertexNormals(); { const n = q.attributes.normal, M = new Map(), key = i => [p.getX(i), p.getY(i), p.getZ(i)].map(v => Math.round(v * 500)).join(); for (let i = 0; i < p.count; i++) { const k = key(i), a = M.get(k) || M.set(k, [0, 0, 0]).get(k); a[0] += n.getX(i); a[1] += n.getY(i); a[2] += n.getZ(i); } for (let i = 0; i < p.count; i++) { const a = M.get(key(i)), l = Math.hypot(...a); n.setXYZ(i, a[0] / l, a[1] / l, a[2] / l); } } q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); return G = q; }; })();
const pebble = (() => { let G; return () => { if (G) return G; const q = new T.IcosahedronGeometry(1, 0), p = q.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), f = seen.get(k) ?? seen.set(k, .82 + .34 * rnd(seen.size + 5)).get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } q.computeVertexNormals(); q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3)); return G = q; }; })();
const rocks = (g, q, L, key, shadow) => { const m = new T.InstancedMesh(q, tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, key, 'vec4(position*.5+instanceMatrix[3].xyz,7.)'), L.length), o = new T.Matrix4(), t = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); L.forEach(([x, y, z, sx, sy, sz, ry, col, tilt = 0], i) => { m.setMatrixAt(i, o.compose(new T.Vector3(x, y, z), t.setFromEuler(e.set(tilt, ry, tilt * .6)), new T.Vector3(sx, sy, sz))); m.setColorAt(i, c.set(col)); }); m.castShadow = !!shadow; m.receiveShadow = true; m.computeBoundingSphere(); g.add(m); return m; };
const ROCK = ['#8f8a7e', '#a39a88', '#7f7c74', '#b3a994', '#97897a', '#6f6d68', '#bdb7a8', '#a0866a'];

// ── 兩個地方共用：丸丸怎麼來、怎麼走、怎麼離開 ──
class Shore {
  constructor(side, r) { this.side = side; this.w = side.w; this.g = new T.Group(); this.c = new T.Group(); this.c.scale.setScalar(1 / K); this.g.add(this.c); this.wide = r; this.r = r; this.tag = new T.Group(); this.c.add(this.tag); this.u = { wT: { value: 0 }, lA: { value: new T.Vector4() }, lK: { value: 0 }, sky: { value: new T.Color('#f5f2ed') }, dP: { value: new T.Vector4(0, 0, 0, 0) } }; this.on = 0; this.kid = 0; this.obs = []; }
  block(L) { this.obs = L.map(([x, z, r]) => ({ x, z, r, box: true, dx: x, dz: z, wet: true })); }
  moved() { for (const o of this.obs) { o.x = this.x + o.dx; o.z = this.z + o.dz; } }
  let() { const m = this.w.maru; if (this.on && m?.lead?.fn) m.lead = null; this.on = 0; this.kid = 0; }
  tick(dt) {
    const w = this.w, d = w.d, m = w.maru, vis = this.g.visible, u = this.u; if (vis) { u.wT.value += dt; u.sky.value.copy(w.scene.background); const L = w.lowAt; u.lK.value = L ? L.k : 0; if (L) u.lA.value.set(L.x, L.z, L.s, L.c); this.live(dt); sparse(this.c, Math.hypot(d.x - this.x, d.z - this.z) > 14 ? 2 : +(Math.hypot(d.x - this.x, d.z - this.z) > 10.5), dt); }
    if (!m || m.gone) return vis; const cx = d.x - this.x, cz = d.z - this.z, near = this.inside(cx, cz) && !w.trip.busy && !w.walk;
    if (near && !this.on) { this.on = 1; this.took = 0; this.still = 0; this.t = 0; } if (this.on && (!near && this.away(cx, cz) || w.trip.busy)) { this.on = 0; if (m.lead?.fn) { m.lead = null; m.to = null; m.wait = 1; m.wag = 1; } }
    { const [p, q] = m.mode === 'ride' ? [cx, cz] : [m.p.x - this.x, m.p.z - this.z]; this.kid = this.on && Math.hypot(p, q) < this.r + 1.5 ? 1 : 0; }
    if (!this.on) { Trail.prototype.home.call(this, m, d, dt); return vis; } this.t += dt; this.still = Math.abs(d.v) < .3 ? this.still + dt : 0;
    if (!m.lead?.fn) { if (this.took || m.chat || m.hop || m.mode === 'held' || m.pull || this.side.ball?.mouth === m) return vis; if (m.mode === 'ride') { this.seat = m.seat; if (!m.down(...this.land())) return vis; } else { this.seat = null; if (m.mode === 'stay' && w.seen(m.p.x, m.p.z)) return vis; if (!w.seen(m.p.x, m.p.z)) this.pop(m); } this.took = 1; m.lead = { fn: q => this.act(m, q) }; m.to = null; m.wag = 1; this.begin(m); }
    return true;
  }
  pop(m) { // 從畫面外走進來
    const [tx, tz] = this.land(); let best = null, bd = 1e9; for (let i = 0; i < 60; i++) { const a = i * 2.4, r = 2 + i * .2, x = tx + Math.sin(a) * r, z = tz + Math.cos(a) * r; if (r < bd && !this.w.seen(x, z) && this.w.free(x, z, .3)) { best = [x, z]; bd = r; } } if (!best) return; m.p.set(best[0], 0, best[1]); m.yaw = Math.atan2(tx - best[0], tz - best[1]); m.v = 1.5; m.mode = 'roam';
  }
  // 往 (x,z) 走；face 有給就朝那邊（可以倒退走）
  step(m, dt, x, z, v, o = {}) {
    const a = x - m.p.x, b = z - m.p.z, e = Math.hypot(a, b), go = e > (o.near ?? .12) ? Math.min(v, e * 3) : 0, h = Math.atan2(a, b); let sp = go;
    if (o.face != null) { const y = wrap(o.face - m.yaw); m.yaw += y * (1 - Math.exp(-(o.turn || 5) * dt)); const c = Math.cos(h - m.yaw); m.sv = damp(m.sv || 0, go, 8, dt); m.p.x += a / (e || 1) * m.sv * dt; m.p.z += b / (e || 1) * m.sv * dt; sp = m.sv * (c < 0 ? -1 : 1); m.v = m.sv; } else { if (go) m.yaw += wrap(h - m.yaw) * (1 - Math.exp(-5 * dt)); const k = go * clamp(Math.cos(wrap(h - m.yaw)) * 1.3, .1, 1); m.v = damp(m.v || 0, k, go > m.v ? 4 : 7, dt); m.sv = m.v; m.p.x += Math.sin(m.yaw) * m.v * dt; m.p.z += Math.cos(m.yaw) * m.v * dt; sp = m.v; }
    m.p.y = damp(m.p.y, this.floor(m.p.x - this.x, m.p.z - this.z), 14, dt); m.g.rotation.set(0, m.yaw, 0); m.idle = 0; m.wait = 2; m.lost = 0; m.look = damp(m.look || 0, o.look || 0, 4, dt); m.J.move(dt, sp / m.size, { look: m.look, sit: o.sit || 0, stand: 1, low: o.low || 0, down: o.down || 0 }); return e;
  }
  glance(m, dt, on) { // 回頭看查理
    const d = this.w.d, q = wrap(Math.atan2(d.x - m.p.x, d.z - m.p.z) - m.yaw), s = this.gs ||= q < 0 ? -1 : 1; m.bk = damp(m.bk || 0, on ? 1 : 0, on ? 4 : 3, dt); if (!on && m.bk < .04) this.gs = 0; let a = q * s; if (a < -.6) a += TAU; m.glance(clamp(a, 0, 2.3) * s);
  }
}

// ── 野溪 ──
const zw = x => -1.75 + .2 * x + .22 * vn(x * .55, 2, 1), zb = x => 2.05 + .32 * Math.sin(x * .8 + 1.2) + .2 * vn(x * .9, 6, 1);
const deep = (x, z) => { const e = Math.min((zb(x) - z) / 1.45, (x + 4.0 + .3 * vn(z, 4, 2)) / 1.5, (4.35 - x + .3 * vn(z, 9, 2)) / 1.4, (z - zw(x) + 1.3) / .4); const s = smooth(0, 1, e); return .66 * s * (.8 + .2 * vn(x * .9, 3, z * .9)) * (1 - .42 * Math.exp(-(((x - 2.3) / 1.1) ** 2 + ((z - .7) / .55) ** 2))); };
export class Creek extends Shore {
  constructor(side) {
    super(side, 6.4); const c = this.c, u = this.u; this.tag.position.set(0, .4, 1.2);
    this.block([-3.1, -1.5, 0, 1.5, 3.2].flatMap(x => [[x, zb(x) - 1.5, 1.45], [x, zw(x) + .2, 1.5]]).concat([[-4.3, -.9, .8], [4.5, -.6, .8]]));
    // 岸和溪底
    const A = lin('#8d8674'), B = lin('#5b6a5c'), W = lin('#4a4438'), G = lin('#59603f');
    const bed = new T.Mesh(sheet(-5.6, 5.6, -3.2, 4.4, 62, 44, (x, z) => { const d = deep(x, z), n = vn(x * 1.5, 1, z * 1.5), e = Math.max(Math.abs(x) / 5.6, Math.abs(z - .6) / 3.8), wet = smooth(-.35, .02, (zb(x) - z) * .5 * -1 + .1), col = mix3(mix3(A, W, d > .004 ? 0 : clamp(.45 - Math.abs(zb(x) - z) * .8, 0, .45)), B, smooth(.05, .42, d) * .85), k = 2.3 + n * .3; const far = z > zb(x) || x < -4 || x > 4.4 ? smooth(1.0, .62 + .16 * vn(x * .7, 8, z * .7), e) : 1; return [.012 - d, ...mix3(col, G, clamp(vn(x * .8, 12, z * .8) * .5, 0, .3) * (d > .01 ? .3 : 1)).map(v => v * k), far]; }, 1.7), tinted(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, map: gravel() }), null, 'bed', 'vec4(position,0.)')); bed.receiveShadow = true; bed.renderOrder = -.5; c.add(bed);
    // 水：灰綠、半透明，近處看得到底。水紋、反光、腳邊的水花都在這裡算
    const q = sheet(-4.4, 4.7, -2.7, 2.9, 40, 28, (x, z) => [.016, deep(x, z) * 2, 0, 0, 1]), wm = tinted(new T.MeshLambertMaterial({ color: '#fff', transparent: true, depthWrite: false }), s => { Object.assign(s.uniforms, u); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute vec4 color;varying float vD;').replace('#include <begin_vertex>', '#include <begin_vertex>\nvD=color.x;'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>
varying float vD;uniform float wT;uniform vec3 sky;uniform vec4 dP;uniform vec2 og;`).replace('#include <opaque_fragment>', `{vec2 p=vDt.xz;float t=wT,d=vD;vec3 li=outgoingLight/max(vec3(.001),diffuseColor.rgb);
float r=0.,rg=0.;for(int i=0;i<7;i++){float f=float(i),k=fract(t*.42+f*.371),x0=-3.4+f*1.12+.3*sin(floor(t*.42+f*.371)*7.+f);vec2 q=p-vec2(x0,-1.35+.2*x0+.25*sin(f*3.));float l=length(q);rg+=sin((l-k*.75)*52.)*exp(-pow((l-k*.75)*9.,2.))*(1.-k)*(1.-k);}
vec2 q=p-dP.xy;float l=length(q*vec2(1.,1.));float ring=dP.z*sin(l*24.-t*9.)*exp(-l*1.7)+ .5*dP.w*sin(l*20.-t*3.2)*exp(-l*2.2);
float a=vn(vec3(p.x*1.1+t*.16,t*.22,p.y*4.2)),b=vn(vec3(p.x*2.6-t*.2,t*.3+4.,p.y*9.)),h=a*.65+b*.35+ring*.35+rg*.35;
vec3 c=mix(vec3(.30,.29,.21),vec3(.115,.185,.15),smoothstep(.08,.8,d))*li;float al=mix(.0,.86,smoothstep(.0,.72,d));
float fr=smoothstep(.62,.74,h)*(.35+.65*smoothstep(-2.4,2.6,p.x*-.6+p.y));c=mix(c,sky*(.55+.45*li),fr*.75);al=max(al,fr*.8*smoothstep(.02,.12,d));
c*=1.-.35*smoothstep(-.6,-2.,p.y-.2*p.x);
float edge=smoothstep(.0,.05,d)*smoothstep(.13,.05,d);float lace=smoothstep(.55,.72,vn(vec3(p*9.,t*.5)));c=mix(c,vec3(.9)*li,edge*lace*.5);al=max(al,edge*lace*.45);
float fo=(dP.z*smoothstep(.95,.12,l)+dP.w*.55*smoothstep(.42,.2,l))*smoothstep(.42,.66,vn(vec3(p*8.+vec2(0.,t*.6),t*1.6))+.12*dP.z);c=mix(c,vec3(.93,.95,.94)*li,clamp(fo,0.,1.));al=max(al,clamp(fo,0.,.95));
outgoingLight=c*amb*vZ;diffuseColor.a=al;}
#include <opaque_fragment>`); }, 'creek', 'vec4(position,0.)'), water = new T.Mesh(q, wm); water.renderOrder = .6; water.receiveShadow = true; c.add(water);
    this.wall(c); this.green(c); this.stones(c);
    // 岩壁上滴下來的水、丸丸踩起來的水花
    const drop = new T.SphereGeometry(1, 5, 4); drop.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(drop.attributes.position.count * 3).fill(1), 3)); const dm = tinted(new T.MeshLambertMaterial({ color: '#f2f6f6', emissive: '#59605f', transparent: true, opacity: .85, vertexColors: true }), null, 'drop', 'vec4(position,0.)');
    this.dr = new T.InstancedMesh(drop, dm, 26); this.dr.frustumCulled = false; c.add(this.dr); this.D = Array.from({ length: 26 }, () => ({ x: S(-3.4, 3.8), t: S(0, 1), h: S(1.1, 2.6), v: S(.5, .8) })); this.sp = new T.InstancedMesh(drop, dm, 34); this.sp.frustumCulled = false; c.add(this.sp); this.P = Array.from({ length: 34 }, () => ({ y: -9, x: 0, z: 0, vx: 0, vy: 0, vz: 0, s: 0 })); this.o = new T.Object3D();
  }
  wall(c) { // 斜斜的、濕亮發黑的岩壁
    const X = 5.3, nu = 112, nv = 46, P = [], C = [], I = [], H = x => (2.75 + .35 * vn(x * .5, 1, 3) + .16 * x * .5) * Math.pow(smooth(X, X - 1.7, Math.abs(x + .1)), .55), ca = Math.cos(.36), sa = Math.sin(.36), blk = lin('#141516'), gry = lin('#3b3d3f'), brn = lin('#2f261d'), mos = lin('#33401f'), top = lin('#36451f');
    const f = (x, v) => { const h = H(x), up = Math.min(1, v), y = h * up - .5 * (1 - up), bk = Math.max(0, v - 1), al = x * ca + y * sa, ac = y * ca - x * sa, led = Math.abs(((ac * 2.1 + .35 * vn(al * .6, 3, 2)) % 1 + 1) % 1 - .5) * 2, d = .17 * led + .3 * vn(al * .55, ac * 1.2, 5) + .1 * vn(al * 1.7, ac * 4.4, 9) + .045 * vn(al * 3.5, ac * 12, 1); return [x + .04 * vn(y * 2, x * 2, 4), bk ? h - bk * bk * h * 1.02 + .12 * vn(x * 1.5, bk * 3, 2) : y, zw(x) - .34 * up * h * .42 + d * smooth(0, .2, h) * (1 - bk) - bk * 1.9 - .5, led, ac, al]; };
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const x = lerp(-X, X, i / nu), v = j / nv * 1.62, q = f(x, v); P.push(q[0], q[1], q[2]); const n = vn(q[5] * .7, q[4] * 2.4, 3), m = vn(q[5] * 3, q[4] * 11, 6); let col = mix3(blk, gry, clamp(.16 + n * .45 + m * .32 + (q[3] - .5) * .3, 0, 1)); col = mix3(col, brn, clamp(vn(x * .9, q[1] * .9, 8) * .8, 0, .55)); col = mix3(col, mos, clamp(smooth(.66, 1, v) * .7 + vn(x * 1.4, q[1] * 1.8, 11) * .5 - .2, 0, .7)); if (v > .97) col = mix3(col, top, smooth(.97, 1.06, v)); C.push(...col); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + 1, k + nu + 1, k + 1, k + nu + 2, k + nu + 1); } }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('color', new T.Float32BufferAttribute(C, 3)); g.setIndex(I); g.computeVertexNormals(); const u = this.u, m = new T.Mesh(g, tinted(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wT;uniform vec3 sky;').replace('#include <opaque_fragment>', `{vec3 p=vDt.xyz;float al=p.x*.936+p.y*.352,ac=p.y*.936-p.x*.352;float s=vn(vec3(al*2.2,ac*26.,p.z*3.)),s2=vn(vec3(al*7.,ac*60.,p.z*5.)),run=vn(vec3(p.x*9.,p.y*.7+wT*.5,3.));vec3 li=outgoingLight/max(vec3(.004),diffuseColor.rgb);
outgoingLight*=.55+.75*s;vec3 e=normalize(cameraPosition-vWp),r=reflect(-e,normalize(gN+vec3(0.,(s-.5)*.9,(s2-.5)*.5)));float s3=vn(vec3(al*16.,ac*110.,p.z*9.)),pt=smoothstep(.4,.74,vn(vec3(al*.5+2.,ac*1.25,1.))*.8+.2*run),w=clamp(smoothstep(-.35,.8,r.y)*(pt*(.25+.95*smoothstep(.3,.72,s*.6+s2*.4))+.22*smoothstep(.6,.85,s2))*(.45+.85*s3),0.,1.)*smoothstep(2.95,2.2,p.y);outgoingLight=mix(outgoingLight,sky*vec3(.8,.87,1.)*(.3+.6*min(vec3(1.),li))*amb,w*.66);outgoingLight*=1.-.55*smoothstep(.34,.0,p.y);}
#include <opaque_fragment>`); }, 'cliff', 'vec4(position,0.)')); m.castShadow = m.receiveShadow = true; c.add(m); this.H = H; this.face = (x, y) => { const v = clamp(y / H(x), 0, 1); return f(x, v); };
  }
  green(c) {
    const L = leafy(this.u), H = this.H, top = x => { const q = this.face(x, H(x)); return [q[1], q[2]]; }, bush = [], hang = [], spray = [], fern = [], tree = [], vine = [];
    for (let x = -4.9; x < 5; x += .52) { const [y, z] = top(clamp(x, -4.6, 4.7)); bush.push([x, y - .1, z - .35 + S(-.1, .1), S(.62, .95), S(0, TAU), .95]); if (Math.abs(x) > 3.4) bush.push([x + .2, y * .72, z - 1.15, S(.9, 1.25), S(0, TAU), .82]); }
    for (let x = -5; x < 5.2; x += 1.9) bush.push([x, 0, zw(x) - 2.15 + S(-.2, .2), S(.8, 1.2), S(0, TAU), .85]); for (const [x, z, s] of [[-5.1, -1.3, 1], [-5.3, -.4, .8], [-4.8, -2, 1.2], [5.2, -.7, .95], [5.3, .3, .8], [4.9, -1.5, 1.15]]) bush.push([x, 0, z, s, S(0, TAU), .95]);
    for (let i = 0; i < 17; i++) { const x = lerp(-3.9, 4.2, i / 16) + S(-.15, .15), q = this.face(x, H(x) * S(.86, .99)); hang.push([x, q[1], q[2] + .05, S(.75, 1.15), S(-.25, .25)]); } for (const [x, k] of [[2.9, .62], [3.4, .5], [-3.2, .55], [-2.4, .72], [.9, .8]]) { const q = this.face(x, H(x) * k); hang.push([x, q[1], q[2] + .03, S(.5, .7), S(-.3, .3)]); }
    for (let i = 0; i < 15; i++) { const x = S(-3.7, 4), q = this.face(x, H(x) * S(.42, .9)); spray.push([x, q[1], q[2] + .05, S(.7, 1.2), S(-.3, .3)]); } for (const [x, k] of [[3.1, .72], [-3.5, .5], [-1.9, .9]]) { const q = this.face(x, H(x) * k); fern.push([x, q[1], q[2], .75, 0, 1.25, .5]); } for (const [x, z, s] of [[-4.6, .9, .8], [4.8, 1.3, .8], [-5, 1.9, .7]]) fern.push([x, 0, z, s, S(0, TAU), 1.1]);
    for (const [x, z, s] of [[-4.6, -2.3, 1.15], [-2.6, -2.9, 1.05], [4.5, -2.4, 1.1]]) { tree.push([x, 0, z, s, S(-.4, .4), .95, .08]); }
    inst(c, 't-bush', 1, L, bush.filter((_, i) => i % 2)); inst(c, 't-bush', 2, L, bush.filter((_, i) => !(i % 2))); inst(c, 'k-hang', 1, L, hang); inst(c, 'k-spray', 1, L, spray); inst(c, 'fern', 3, L, fern); inst(c, 't-tree', 1, L, tree, 1);
    { const q = this.face(.55, 2.7), k = (q[1] + .0) / 3.05; inst(c, 'k-vine', 1, L, [[.55, 0, q[2] + .02, k, 0]], 1); const f = this.face(-1.15, 1.95); inst(c, 'k-frond', 1, L, [[-1.15, f[1], f[2] + .1, .95, .1]], 1); }
  }
  stones(c) {
    const L = [], M = []; for (let i = 0; i < 44; i++) { const a = S(0, 1), x = -4.9 + a * 2.0 + S(-.15, .15), z = lerp(-1.1, 2.2, S(0, 1)) + a * .2, d = deep(x, z), s = lerp(.07, .36, Math.pow(S(0, 1), 1.7)); if (d > .3) continue; L.push([x, .02 - d * .7 + s * .24, z, s * S(1, 1.45), s * S(.6, .85), s * S(.85, 1.15), S(0, TAU), ROCK[Math.floor(S(0, 7.99))], S(-.15, .15)]); }
    for (const [x, z, s] of [[-2.1, .35, .24], [-1.55, 1.85, .2], [3.9, 1.1, .3], [4.3, .4, .38], [4.5, 1.7, .24], [3.4, 1.95, .17], [1.3, 2.35, .13], [-.7, 2.5, .15], [-3.1, 2.35, .26], [-2.5, 2.7, .16]]) L.push([x, .02 - deep(x, z) * .85 + s * .3, z, s * 1.35, s * .62, s, S(0, TAU), ROCK[Math.floor(S(0, 7.99))], S(-.1, .1)]);
    for (let i = 0; i < 420; i++) { const x = S(-5.1, 5), z = zb(x) + S(-.9, 1.35) * S(.3, 1), s = lerp(.014, .06, Math.pow(S(0, 1), 3)); M.push([x, .014 - deep(x, z) + s * .25, z, s * S(1, 1.5), s * S(.5, .8), s * S(.8, 1.1), S(0, TAU), STONE[Math.floor(S(0, 9.99))], S(-.3, .3)]); }
    rocks(c, boulder(), L, 'boul', 1); rocks(c, pebble(), M, 'pebb'); this.L = L;
  }
  floor(x, z) { return -deep(x, z); }
  inside(x, z) { return Math.abs(x) < 5.4 && z > .5 && z < 6.4; }
  away(x, z) { return Math.abs(x) > 7 || z > 8 || z < -.5; }
  land() { const d = this.w.d; return [this.x + clamp((d.x - this.x) * .5 - 1.1, -2.6, 2.6), this.z + 2.7]; }
  begin(m) { this.st = 'in'; this.k = 0; this.go = [-.75, .55]; this.lk = 0; }
  act(m, dt) { // 走下去、泡著、換個地方再站著
    this.k += dt; const x = m.p.x - this.x, z = m.p.z - this.z, d = -m.p.y; let v = 0, look = 0; if (this.st === 'in') { const top = z > 2.6 && Math.abs(x) < 4 ? [clamp(x, -1.8, 1.8), 2.2] : this.go; if (this.step(m, dt, this.x + top[0], this.z + top[1], z > 3 ? 2.6 : 1.35) < .2 && top === this.go) { this.st = 'soak'; this.k = 0; this.lk = 0; this.dur = 5; } }
    else if (this.st === 'soak') { const c = this.k > 1 && this.k % 6.5 < 3.1; look = c ? 1 : 0; this.step(m, dt, m.p.x, m.p.z, 0, { look: c ? 0 : Math.sin(this.k * .5) * .5 }); if (this.k > this.dur && this.still < 22) { const G = [[-.75, .55], [.5, .3], [-1.9, .3], [1.3, .1], [-.2, -.15]].filter(q => Math.hypot(q[0] - x, q[1] - z) > .7); this.go = G[Math.floor(Math.random() * G.length)]; this.st = 'in'; this.k = 0; } if (this.k > this.dur) this.dur += 6; }
    m.wag = Math.max(m.wag, this.st === 'soak' ? .45 : .7); m.tailUp = damp(m.tailUp || 0, 1, 3, dt); this.glance(m, dt, look); v = m.v; const wet = smooth(.03, .2, d); this.u.dP.value.set(x, z, damp(this.u.dP.value.z, wet * smooth(.15, .9, v), 6, dt), damp(this.u.dP.value.w, wet, 5, dt)); this.sm = (this.sm || 0) + dt * v * wet * 46; while (this.sm > 1) { this.sm--; const q = this.P.find(e => e.y < -1); if (!q) break; const a = Math.random() * TAU, f = .1 + Math.random() * .22; q.x = x + Math.sin(a) * f + Math.sin(m.yaw) * (Math.random() * .6 - .25); q.z = z + Math.cos(a) * f + Math.cos(m.yaw) * (Math.random() * .6 - .25); q.y = .02; q.vx = Math.sin(a) * .5 + Math.sin(m.yaw) * v * .5; q.vz = Math.cos(a) * .5 + Math.cos(m.yaw) * v * .5; q.vy = .7 + Math.random() * 1.3 * Math.min(1, v); q.s = .009 + Math.random() * .02; } return true;
  }
  live(dt) { const o = this.o; if (!this.on) { const p = this.u.dP.value; p.z = damp(p.z, 0, 3, dt); p.w = damp(p.w, 0, 3, dt); }
    this.D.forEach((q, i) => { q.t += dt / q.v * .9; if (q.t > 1.6) { q.t = 0; q.x = -3.4 + Math.random() * 7.2; q.h = 1 + Math.random() * 1.6; } const y = q.h - 4.4 * (q.t * q.v) ** 2, z = this.face(q.x, Math.max(.2, q.h))[2] + .1; o.position.set(q.x, y, z); o.scale.set(.007, y > 0 && q.t < 1.4 ? .03 + q.t * .05 : 0, .007); o.updateMatrix(); this.dr.setMatrixAt(i, o.matrix); }); this.dr.instanceMatrix.needsUpdate = true;
    let any = false; this.P.forEach((q, i) => { if (q.y > -1) { any = true; q.vy -= 9 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.z += q.vz * dt; if (q.y < 0) q.y = -9; } o.position.set(q.x, q.y, q.z); o.scale.setScalar(q.y > 0 ? q.s : 0); o.updateMatrix(); this.sp.setMatrixAt(i, o.matrix); }); if (any || this.spA) this.sp.instanceMatrix.needsUpdate = true; this.sp.visible = any; this.spA = any; }
}

// ── 第一次看海 ──
const PER = 6.4, REST = -.35, REACH = 1.45, wob = x => .2 * Math.sin(x * 1.3 + .5) + .12 * Math.sin(x * 2.9 + 2);
const swash = p => { const a = (p + .52) % 1; return a < .16 ? 1 - (1 - a / .16) ** 2.2 : a < .62 ? 1 - ((a - .16) / .46) ** 1.5 : 0; }; // 浪衝上來、再退下去；p=.48 打上來
export class Sea extends Shore {
  constructor(side) {
    super(side, 6.4); const c = this.c, u = this.u; Object.assign(u, { ph: { value: 0 }, fr: { value: REST }, wl: { value: .6 } }); this.p = .1; this.tag.position.set(.3, .4, 1.6); this.block([-3.3, -1.6, 0, 1.6, 3.3].flatMap(x => [[x, -1.65, 1.55], [x, -3.2, 1.4]]).concat([[-4.7, -2.6, 1.5], [4.8, -2.4, 1.4]]));
    // 礫灘：灰的，靠水的那一段是濕的
    const A = lin('#a9a8ab'), B = lin('#92939a'); const sand = new T.Mesh(sheet(-6.9, 7.1, -2.2, 5.8, 62, 42, (x, z) => { const n = vn(x * 1.1, 1, z * 1.1), m = vn(x * 3.4, 4, z * 3.4); let e = (Math.abs(x - .1) / 6.2) ** 2.6 + (Math.max(0, z + .5) / 5.4) ** 2.6; e = Math.pow(e, 1 / 2.6) + .13 * vn(x * .55, 5, z * .55) + .05 * vn(x * 1.7, 2, z * 1.7); return [.012 + .012 * n * smooth(0, 1.5, z), ...mix3(A, B, clamp(.5 + n * .5 + m * .25, 0, 1)).map(v => v * 3.3), smooth(1, .66, e) * smooth(-2.2, -1.5, z) * smooth(5.75, 4.6, z) * smooth(6.9, 6, Math.abs(x - .1))]; }, 1.25), tinted(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, map: gravel() }), s => { Object.assign(s.uniforms, u); s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform float wl;uniform vec3 sky;').replace('#include <opaque_fragment>', `{vec2 p=vDt.xz;float e=wl+.2*sin(p.x*1.3+.5)+.12*sin(p.x*2.9+2.)-p.y,w=smoothstep(-.12,.1,e);outgoingLight*=1.-.52*w;outgoingLight+=sky*w*.16*smoothstep(.45,.8,vn(vec3(p.x*2.,p.y*7.,1.)))*amb;}\n#include <opaque_fragment>`); }, 'beach', 'vec4(position,0.)')); sand.receiveShadow = true; sand.renderOrder = -.5; c.add(sand);
    // 海：一排浪從遠處推過來，碎成白的，衝上礫灘，再退回去。遠的那邊化在亮光裡
    const q = sheet(-6, 6.2, -5.2, 1.8, 84, 68, () => [.02, 1, 1, 1, 1]), sm = tinted(new T.MeshLambertMaterial({ color: '#fff', transparent: true, depthWrite: false }), s => { Object.assign(s.uniforms, u); const COM = `uniform float ph,fr,wT;float cr(float p){return mix(-5.4,-.55,pow(clamp(p/.5,0.,1.),.85));}float bump(float z,float p){float c=cr(p),h=.26*smoothstep(.0,.36,p)*(1.-smoothstep(.45,.6,p)),d=z-c;return h*exp(-pow(d/(d>0.?.2:.42),2.));}`;
      s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying float vH;${COM}`).replace('#include <beginnormal_vertex>', `vec3 P0=position;float wx=.3*sin(P0.x*.8+1.)+.16*sin(P0.x*2.1);float zz=P0.z+wx*.7;
#define HT(z) (bump(z,ph)+bump(z,ph-.5)+bump(z,ph+.5)*.0+.03*sin(z*3.1+wT*1.3+P0.x*.7)*smoothstep(.2,-1.5,z)+.018*sin(z*6.3-wT*1.9+P0.x*1.9)*smoothstep(.2,-1.2,z))
float h0=HT(zz),h1=HT(zz+.03);vec3 objectNormal=normalize(vec3(0.,1.,-(h1-h0)/.03));
#ifdef USE_TANGENT
vec3 objectTangent=vec3(1.,0.,0.);
#endif`).replace('#include <begin_vertex>', '#include <begin_vertex>\ntransformed.y+=max(0.,h0);vH=h0;');
      s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying float vH;uniform vec3 sky;${COM}`).replace('#include <opaque_fragment>', `{vec2 p=vDt.xz;vec3 li=outgoingLight/max(vec3(.001),diffuseColor.rgb);float t=wT,wx=.3*sin(p.x*.8+1.)+.16*sin(p.x*2.1),z=p.y+wx*.7,ed=fr+.2*sin(p.x*1.3+.5)+.12*sin(p.x*2.9+2.)+.07*vn(vec3(p.x*5.,t*.4,0.))-p.y;
if(ed<0.)discard;float dp=smoothstep(1.2,-1.6,p.y);vec3 c=mix(vec3(.42,.43,.38),vec3(.235,.34,.33),dp)*li;float al=mix(.22,.93,smoothstep(.0,1.5,ed)*.35+.65*dp);
vec3 e=normalize(cameraPosition-vWp),r=reflect(-e,normalize(vNw+vec3((vn(vec3(p.x*5.,p.y*13.,t*.8))-.5)*.3,0.,(vn(vec3(p.x*1.7+9.,p.y*9.+t*.4,t*.5))*.35+vn(vec3(p.x*5.+3.,p.y*27.-t*.6,t*.9))*.4-.375)*1.)));float gl=smoothstep(.1,.9,r.y*.5-r.z*.62);c=mix(c,sky*(.45+.6*li),gl*mix(.28,.74,smoothstep(-.5,-4.2,p.y)));
vec2 wp=p+.22*vec2(vn(vec3(p*4.,t*.3)),vn(vec3(p*4.+7.,t*.3)));float n=vn(vec3(wp.x*6.,wp.y*9.-t*.25,t*.5)),n2=vn(vec3(wp.x*17.+wp.y*6.,wp.y*21.-wp.x*5.,t*.9)),lace=smoothstep(.36,.62,n*.6+n2*.45);
float f=0.;for(int i=0;i<2;i++){float P=ph-(i==0?0.:.5);if(P<0.||P>.62)continue;float d=z-cr(P);f=max(f,smoothstep(.22,.4,P)*(smoothstep(.16,.02,d)*smoothstep(-.12,.02,d)+lace*.9*smoothstep(.05,-.05,d)*smoothstep(-1.1,-.05,d)));}
float up=smoothstep(.03,.0,abs(ed-.035))*.95+smoothstep(.9,.0,ed)*lace*.85*smoothstep(-.35,.5,fr+.3)+smoothstep(2.6,.5,ed)*smoothstep(.56,.74,n*.55+n2*.45)*.4;f=clamp(max(f,up),0.,1.);
c=mix(c,vec3(.95,.965,.96)*(li*.8+.2*sky),f);al=max(al,f*.96);float o=pow(pow(abs(p.x-.1)/6.,2.4)+pow(max(0.,-p.y)/5.15,2.4),1./2.4)+.09*vn(vec3(p.x*.6,3.,p.y*.8))-.04;al*=smoothstep(1.,.62,o);
float far=smoothstep(-1.8,-4.6,p.y);c=mix(c,sky*(.75+.3*li),far*.55);c+=sky*far*smoothstep(.7,.82,vn(vec3(p.x*11.,p.y*30.,t*1.8)))*.35*li;
outgoingLight=c*amb*vZ;diffuseColor.a=al;}
#include <opaque_fragment>`); }, 'sea', 'vec4(position,0.)'), sea = new T.Mesh(q, sm); sea.renderOrder = .6; sea.receiveShadow = true; sea.frustumCulled = false; c.add(sea);
    // 小石頭、那塊圓石頭
    const M = [], G2 = ['#b9b5ab', '#8e8b84', '#6d6a66', '#cfcac0', '#a08d78', '#d8d3c8', '#7c8287', '#b59a84']; for (let i = 0; i < 720; i++) { const x = S(-5.3, 5.5), z = S(-.2, 4.3), s = lerp(.012, .05, Math.pow(S(0, 1), 3.2)); if (Math.abs(x) / 5.9 + S(0, .15) > .98) continue; M.push([x, .012 + s * .3, z, s * S(1, 1.5), s * S(.5, .75), s * S(.8, 1.15), S(0, TAU), G2[Math.floor(S(0, 7.99))], S(-.3, .3)]); } rocks(c, pebble(), M, 'pebb'); rocks(c, boulder(), [[-2.9, .05, 1.2, .13, .08, .11, 1, '#8f8c86'], [3.3, .06, 2.9, .16, .09, .12, 2, '#a59f94'], [-3.5, .05, 2.6, .12, .07, .1, .6, '#77746f'], [-1.6, .04, 3.5, .1, .06, .08, .2, '#b6afa2']], 'boul', 1);
    { const q = new T.IcosahedronGeometry(1, 5), p = q.attributes.position, n = q.attributes.normal, h = 1e-3, at = (x, y, z) => 1 + .13 * vn(x * .9 + 2, y * .9, z * .9 + 5) + .03 * vn(x * 2.3, y * 2.3 + 4, z * 2.3); for (let i = 0; i < p.count; i++) { const v = new T.Vector3().fromBufferAttribute(p, i), f = at(v.x, v.y, v.z), a = new T.Vector3(at(v.x + h, v.y, v.z) - f, at(v.x, v.y + h, v.z) - f, at(v.x, v.y, v.z + h) - f).divideScalar(h), o = v.clone().multiplyScalar(f).sub(a.addScaledVector(v, -a.dot(v))).normalize(); n.setXYZ(i, o.x, o.y, o.z); p.setXYZ(i, v.x * f, v.y * f, v.z * f); } // 海邊那顆圓石頭：跟礫灘一樣的灰，被海磨得很平滑
      q.setAttribute('color', new T.Float32BufferAttribute(Float32Array.from({ length: p.count * 3 }, (_, i) => { const j = i - i % 3, m = vn(p.array[j] * 2 + 3, p.array[j + 1] * 2, p.array[j + 2] * 2), t = vn(p.array[j] * 7, p.array[j + 1] * 7 + 2, p.array[j + 2] * 7); return .95 + .13 * m + .06 * t; }), 3)); const m = new T.Mesh(q, tinted(new T.MeshLambertMaterial({ vertexColors: true, color: '#8d8c8b' }), null, 'round', 'vec4(position,0.)')); m.position.set(2.35, .1, 1.75); m.scale.set(.29, .17, .22); m.rotation.y = .4; m.castShadow = m.receiveShadow = true; c.add(m); }
    // 遠處：一堆消波塊、後面一點綠
    const tp = (() => { const V = [[0, 1, 0], [.943, -.333, 0], [-.471, -.333, .816], [-.471, -.333, -.816]], L = []; for (const v of V) { const g = new T.CylinderGeometry(.19, .29, .74, 12, 1); g.translate(0, .37, 0); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), new T.Vector3(...v).normalize())); L.push(g); } const q = T.mergeGeometries(L.map(g => { const n = g.toNonIndexed(); n.deleteAttribute('uv'); return n; })); q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(q.attributes.position.count * 3).fill(1), 3)); return q; })();
    const TP = []; for (let i = 0; i < 25; i++) { const a = i / 25, x = -5.2 + S(0, 1) * 2.5 * (1 - a * .35), z = -3.7 + S(0, 1) * 1.9 + (x + 4) * -.25, l = i > 16 ? .42 : 0; TP.push([x - l * .5, .2 + l + S(0, .08), z - l * .4, .62, .62, .62, S(0, TAU), ['#9a978f', '#86847d', '#a7a398', '#75736e'][i % 4], S(-.7, .7)]); } rocks(c, tp, TP, 'tetra', 1);
    const L = leafy(u), bush = []; for (let i = 0; i < 15; i++) { const a = i / 15; bush.push([-5.9 + S(0, 1.9), S(0, .22), -4.7 + a * 2.7 - S(0, .3), S(.85, 1.45), S(0, TAU), 1.02]); } inst(c, 't-bush', 1, L, bush, 1);
  }
  floor() { return 0; }
  inside(x, z) { return Math.abs(x) < 5 && z > -.6 && z < 5.4; }
  away(x, z) { return Math.abs(x) > 6.8 || z > 7.4 || z < -2; }
  land() { const d = this.w.d; return [this.x + clamp(d.x - this.x + (d.x - this.x > .4 ? -1.5 : 1.5), -2.8, 2.8), this.z + 2.4]; }
  begin(m) { this.st = 'fear'; this.calm = 0; this.sit = 0; this.px = clamp(this.land()[0] - this.x, -2.4, 2.4); this.near = 0; }
  live(dt) { const u = this.u; this.p = (this.p + dt / PER) % 1; u.ph.value = this.p; const f = u.fr.value = REST + REACH * swash(this.p); u.wl.value = Math.max(f, damp(u.wl.value, REST + .15, .12, dt)); }
  act(m, dt) {
    const x = m.p.x - this.x, z = m.p.z - this.z, p = this.p, w = this.w, d = w.d, f = this.u.fr.value + wob(this.px), E = m.ears; this.calm = this.still > .4 ? this.calm + dt : Math.max(0, this.calm - dt * 2); m.sat = 9;
    if (this.st === 'fear') { // 浪來就退，浪退了再探頭
      if (!this.near) { if (this.step(m, dt, this.x + this.px, this.z + 2.1, 2.4) < .35) this.near = 1; this.mood(m, dt, .4, 0, 0, .3); return true; }
      const back = p > .3 && p < .7, tz = back ? 2.35 : p >= .7 || p < .06 ? Math.max(1.0, f + .55) : 1.0, look = back ? 1 : .55; this.step(m, dt, this.x + this.px, this.z + tz, back ? (z < f + 1 ? 2.5 : 1.5) : .42, { face: Math.PI, low: back ? .8 : .38, down: back ? .1 : .75, near: .06 }); this.mood(m, dt, look, 0, .0, -.8); if (this.calm > PER * 2.05 && p > .74 && p < .95) { this.st = 'stay'; this.k = 0; } return true; }
    if (this.st === 'stay') { this.k += dt; const wet = f > z - .12; this.step(m, dt, this.x + this.px, this.z + 1.12, .5, { face: Math.PI + .5 * Math.sin(this.k * .9) * .3, low: Math.max(0, .35 - this.k * .06), down: .3 * Math.max(0, 1 - this.k * .2), near: .08 }); this.mood(m, dt, Math.max(0, .5 - this.k * .1), 0, smooth(1, 5, this.k), -.4 + this.k * .1); if (this.k > PER * .95) { this.st = 'smile'; this.k = 0; } return true; } // 這次浪來，牠沒有退
    this.k += dt; const yaw = wrap(Math.atan2(d.x - m.p.x, d.z - m.p.z)) * .55 + .28; this.step(m, dt, m.p.x, m.p.z, 0, { face: yaw, turn: 2.6, sit: this.k > .9 ? 1 : 0, look: Math.sin(this.k * .6) * .22 }); this.mood(m, dt, 0, smooth(1.2, 2.2, this.k), 1, .2); m.b.head.rotation.x -= .16 * smooth(1, 2.4, this.k); m.b.head.rotation.z += .13 * Math.sin(this.k * .5) * smooth(1, 2.4, this.k); m.wag = Math.max(m.wag, .8); return true;
  }
  mood(m, dt, back, tilt, tongue, tail) { const E = m.face; if (E) { E.back = damp(E.back, back, 7, dt); E.tilt = damp(E.tilt, tilt, 4, dt); E.tongue = damp(E.tongue, tongue, 4, dt); E.black = 1; } m.tailUp = damp(m.tailUp || 0, tail, 4, dt); m.bk = damp(m.bk || 0, 0, 4, dt); }
}
