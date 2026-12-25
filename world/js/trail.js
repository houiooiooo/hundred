// 花蓮的石頭路：地圖邊緣、湖的另一邊，一小段林間碎石路。查理開進去，三歲的丸丸走在前面，回頭看一眼；離開這片樹林又是現在的牠。
// 照他那張舊照（主編 2026-12-24：「丸丸石頭路是在花蓮，海或那時候」「應該快9年前了丸丸大概三歲左右」）。沒有牌子、沒有聲音；樹和草都不擋車，車過去自己往旁邊讓。
// 整段是一組，畫面裡看不到就整組不畫。丸丸還是同一隻：在哪裡都是牠自己走進來，只有在樹林裡是三歲的樣子（maru.js 的 lead 和 young）
import * as T from '../vendor/three.js';
import { tinted, rnd, clamp, lerp, damp, smooth, TAU } from './land-kit.js';
import { vn } from './land-cat.js';
import { kind, geo } from './land-flora.js';

const Z = 8, K = .8, mid = z => .55 * Math.sin(z * .33 + .6) + .16 * Math.sin(z * .81), slope = z => .1815 * Math.cos(z * .33 + .6) + .13 * Math.cos(z * .81);
const G1 = ['#4c742c', '#5d8a35', '#3d6126', '#6d9a42', '#476b2f'], G2 = ['#7ba24a', '#5f8a38', '#8cb055', '#54792f'], DK = [.012, .026, .01];
let SD = 5; const S = (a, b) => a + rnd(SD += 1.37) * (b - a);

kind('t-bush', (g, { S, hx, mx, pick2 }) => { // 一叢灌木：葉子一層疊一層，裡面是黑的
  for (let i = 0; i < 176; i++) { const b = Math.acos(1 - S(0, 1.12)), a = S(0, TAU), q = .55 + .45 * Math.sqrt(S(0, 1)), r = .5 * q, x = Math.sin(b) * Math.sin(a) * r, z = Math.sin(b) * Math.cos(a) * r, y = .1 + Math.max(-.08, Math.cos(b)) * r * 1.25; const k = smooth(.55, 1, q) * (.35 + .65 * smooth(0, .55, y)); g.leaf(S(.11, .2), S(.055, .09), { x, y, z, r: a + S(-.7, .7), p: S(-.15, .75), d: S(.6, 1.3), sh: 'oval', col: mx(DK, hx(pick2(i % 6 ? G1 : G2)), k), nv: 2, nu: 1, f: 0, vein: .25 }); }
  for (let i = 0; i < 5; i++) { const a = i * 2.4; g.tube([[Math.sin(a) * .06, 0, Math.cos(a) * .06], [Math.sin(a) * .22, .3, Math.cos(a) * .22], [Math.sin(a) * .36, S(.45, .62), Math.cos(a) * .36]], .008, .003, '#3b3322', 3, 6); }
});
kind('t-lance', (g, { S, hx, mx, pick2 }) => { // 照片右邊垂下來的長葉子
  for (let i = 0; i < 9; i++) { const a = S(-1.25, 1.25), L = S(.75, 1.15), h = S(.75, 1.25), at = v => [Math.sin(a) * L * v * (.4 + .6 * v), h * (1.75 * v - .95 * v * v), Math.cos(a) * L * v * (.4 + .6 * v)]; g.tube([at(0), at(.4), at(.75), at(1)], .011, .003, '#4b5a2c', 4); for (let j = 0; j < 26; j++) { const v = .2 + j / 26 * .82, q = at(Math.min(1, v)), r = a + (j % 2 ? 1 : -1) * S(.35, 1.25); g.leaf(S(.16, .27), .03, { x: q[0], y: q[1], z: q[2], r, p: S(-.35, .45), d: S(.8, 1.5), sh: 'lance', col: mx(DK, hx(pick2(j % 4 ? G1 : G2)), .45 + .55 * smooth(.1, .9, q[1])), nv: 3, nu: 1, f: 0, vein: .4 }); } }
});
kind('t-cover', (g, { S, hx, mx, pick2 }) => { // 路邊貼著地長的
  for (let i = 0; i < 64; i++) { const a = S(0, TAU), r = Math.sqrt(S(0, 1)) * .42, L = S(.06, .115), y = .015 + S(0, .11) * (1 - r); g.leaf(L, L * .72, { x: Math.sin(a) * r, y, z: Math.cos(a) * r, r: S(0, TAU), p: S(0, .5), d: S(.3, .9), sh: i % 3 ? 'heart' : 'oval', col: mx(DK, hx(pick2(i % 5 ? G1 : G2)), .5 + y * 4), nv: 2, nu: 1, f: 0, vein: .3 }); }
  for (let i = 0; i < 12; i++) g.leaf(S(.14, .3), .011, { x: S(-.35, .35), z: S(-.35, .35), r: S(0, TAU), p: S(.8, 1.4), d: S(.5, 1.4), sh: 'grass', col: pick2(['#6f8a3c', '#587530', '#8a9450']), nv: 3, nu: 1, f: 0, vein: 0 });
});
kind('t-tree', (g, { S, hx, mx, pick2 }) => { // 路邊往中間靠的樹，枝葉垂得很低
  const col = '#4a4132', st = [[0, -.05, 0], [.05, .9, .05], [.02, 1.8, .16], [.05, 2.5, .34]]; g.tube(st, .1, .05, col, 7, 6); const tips = []; for (let b = 0; b < 9; b++) { const a = b * 2.4, y0 = .95 + b * .17, L = S(.55, .95), e = [Math.sin(a) * L, y0 + S(.12, .5), Math.cos(a) * L + .2]; g.tube([[.03, y0, .1], [e[0] * .5, y0 + .2, e[2] * .5 + .06], e], .03, .008, col, 4, 6); tips.push(e, [e[0] * .55, e[1] + .1, e[2] * .55]); } tips.push([.05, 2.7, .4], [.1, 2.45, .2]);
  for (let i = 0; i < 620; i++) { const t = tips[i % tips.length], b = Math.acos(1 - 2 * S(0, 1)), a = S(0, TAU), q = Math.cbrt(S(0, 1)), r = .4 * q, x = t[0] + Math.sin(b) * Math.sin(a) * r, y = t[1] + Math.cos(b) * r * .75, z = t[2] + Math.sin(b) * Math.cos(a) * r, k = clamp((y - t[1]) / .4 * .55 + .62 * q + .1, .1, 1); g.leaf(S(.13, .22), .07, { x, y, z, r: a + S(-.8, .8), p: S(-.5, .4), d: 1.1, sh: 'oval', col: mx(DK, hx(pick2(i % 7 ? G1 : G2)), k), nv: 2, nu: 1, f: 0, vein: 0 }); }
});

// 碎石：灰的、偏藍的、白的，夾幾顆土黃色
export const STONE = ['#a9a8a2', '#959692', '#b9b8b1', '#858a8b', '#b0aca1', '#7a7e7e', '#cbc9c2', '#a09a8c', '#ab9270', '#9aa1a3'];
export const gravel = (() => { let t; return () => { if (t) return t; const N = 512, c = document.createElement('canvas'); c.width = c.height = N; const x = c.getContext('2d'); x.fillStyle = '#8e8b83'; x.fillRect(0, 0, N, N); let s = 3; const r = () => rnd(s += 1.913), poly = (X, Y, P, k) => { x.beginPath(); P.forEach(([a, b], i) => x[i ? 'lineTo' : 'moveTo'](X + a * k, Y + b * k)); x.closePath(); x.fill(); };
  for (let i = 0; i < 6400; i++) { const f = i / 6400, L = lerp(1.1, 8.5, Math.pow(f, 9)) * (.7 + r() * .6), a = r() * N, b = r() * N, n = 5 + Math.floor(r() * 3), q = r() * 6.28, sq = .6 + r() * .4, P = Array.from({ length: n }, (_, j) => { const w = j / n * 6.283, k = L * (.72 + r() * .42), u = Math.cos(w) * k, v = Math.sin(w) * k * sq; return [u * Math.cos(q) - v * Math.sin(q), u * Math.sin(q) + v * Math.cos(q)]; }), cl = STONE[Math.floor(r() * (r() > .8 ? 10 : 8))], lit = .1 + r() * .2; // 有稜有角，不是鵝卵石
    for (const ox of a < 14 ? [0, N] : a > N - 14 ? [0, -N] : [0]) for (const oy of b < 14 ? [0, N] : b > N - 14 ? [0, -N] : [0]) { const X = a + ox, Y = b + oy; x.fillStyle = 'rgba(52,47,40,.5)'; poly(X + L * .14, Y + L * .22, P, 1.06); x.fillStyle = cl; poly(X, Y, P, 1); if (L > 2) { x.fillStyle = `rgba(255,255,250,${lit})`; poly(X - L * .12, Y - L * .16, P, .62); } } }
  t = new T.CanvasTexture(c); t.wrapS = t.wrapT = T.RepeatWrapping; t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; return t; }; })();

// 離得遠的那一半，草少長幾叢（一叢一叢慢慢收放，順序打散，看不出來）
export const mixup = L => L.map((q, i) => [rnd(i * 7.7 + 1.3), q]).sort((a, b) => a[0] - b[0]).map(q => q[1]);
export const sparse = (g, far, dt) => { for (const m of g.children) { const k = m.userData.lod; if (!k || k === 1) continue; const n = m.userData.n ||= m.count, to = far ? Math.ceil(n * k * (far > 1 ? .5 : 1)) : n; if (m.count === to) continue; m.userData.w = (m.userData.w || 0) + dt * n * 1.4; const s = Math.floor(m.userData.w); if (s) { m.userData.w -= s; m.count = to > m.count ? Math.min(to, m.count + s) : Math.max(to, m.count - s); } } };
export class Trail {
  constructor(side) {
    this.side = side; this.w = side.w; this.wide = 9.5; const g = this.g = new T.Group(), u = this.u = { wT: { value: 0 }, cP: { value: new T.Vector4(0, 0, 0, 1) }, lA: { value: new T.Vector4() }, lK: { value: 0 } }; this.r = 8; this.tag = new T.Group(); g.add(this.tag);
    // 地：樹底下的土和落葉、中間的碎石
    const strip = (nu, nv, hw, Zz, f, map) => { const P = [], C = [], U = [], I = []; for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) { const a = i / nu * 2 - 1, z = (j / nv * 2 - 1) * Zz, x = mid(z) + a * hw, q = f(a, z, x); P.push(x / K, q[0] / K, z / K); C.push(q[1], q[2], q[3], q[4]); U.push(x / 2.1, z / 2.1); if (i < nu && j < nv) { const k = j * (nu + 1) + i; I.push(k, k + nu + 1, k + 1, k + 1, k + nu + 1, k + nu + 2); } } const q = new T.BufferGeometry(); q.setAttribute('position', new T.Float32BufferAttribute(P, 3)); q.setAttribute('color', new T.Float32BufferAttribute(C, 4)); q.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); q.setIndex(I); q.computeVertexNormals(); const m = new T.Mesh(q, tinted(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, depthWrite: false, ...(map ? { map } : {}) }), null, map ? 'gravel' : 'soil', 'vec4(position,0.)')); m.receiveShadow = true; g.add(m); return m; };
    const lin = h => { const c = new T.Color(h); return [c.r, c.g, c.b]; }, A = lin('#4d5a34'), B = lin('#5c4a33'), D = lin('#35421f');
    strip(30, 60, 4.5, 9.6, (a, z, x) => { const n = vn(x * 1.4, 1, z * 1.4), m = vn(x * 5, 3, z * 5), t = clamp(.5 + n * .7, 0, 1), c = A.map((v, i) => lerp(lerp(v, D[i], t), B[i], clamp(m * .8 + .1, 0, .7))), e = Math.hypot(a, 0), al = smooth(.98, .62 + vn(z * .5, a > 0 ? 2 : 8, 3) * .2, e) * smooth(9.6, 7.2 + n * 1.2, Math.abs(z)); return [.009, ...c, al * .92]; }).renderOrder = -.6;
    strip(22, 90, 1.72, 9.0, (a, z, x) => { const n = vn(x * 2.2, 5, z * 2.2), rut = Math.exp(-(((Math.abs(a) - .42) / .16) ** 2)), k = 1.34 + n * .16 + rut * .1 - Math.abs(a) * .16; return [.014 + .02 * (1 - a * a) + n * .006, k, k, k * 1.0, smooth(1, .74 + vn(z * 1.9, a > 0 ? 3 : 9, 1) * .2, Math.abs(a)) * smooth(9, 6.6 + n * 1.2, Math.abs(z))]; }, gravel()).renderOrder = -.5;
    this.stones(g);
    // 樹、草
    const coat = low => tinted(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), s => { Object.assign(s.uniforms, u, low ? null : { lK: { value: 0 } }); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nuniform float wT,lK;uniform vec4 cP,lA;').replace('#include <begin_vertex>', `#include <begin_vertex>
#ifdef USE_INSTANCING
if(lK>0.){vec2 e=(modelMatrix*instanceMatrix*vec4(0.,0.,0.,1.)).xz-lA.xy;float f=dot(e,lA.zw),l=abs(e.x*lA.w-e.y*lA.z);transformed*=1.-.985*lK*clamp((3.1-l)/.8,0.,1.)*clamp((f-.5)/.8,0.,1.)*clamp((10.-f)*.5,0.,1.);}
#endif
{vec4 w0=vec4(position,1.);
#ifdef USE_INSTANCING
w0=instanceMatrix*w0;
#endif
w0=modelMatrix*w0;float h=clamp(w0.y,0.,3.);float a=sin(wT*1.1+w0.x*.55+w0.z*.4)*.6+sin(wT*2.7+w0.x*1.9+w0.y*3.)*.25;vec3 mv=vec3(a*h*.02*(1.+h*.4),sin(wT*3.3+position.x*21.+position.z*17.)*.003*min(h,1.),a*h*.013);
vec2 d=w0.xz-cP.xy;float f=clamp(dot(d,cP.zw),-1.15,1.15);d-=cP.zw*f;float l=length(d)+1e-3,q=smoothstep(1.35,.45,l)*smoothstep(0.,.35,w0.y)*smoothstep(2.6,1.2,w0.y);mv.xz+=d/l*q*.62;mv.y-=q*w0.y*.25;
#ifdef USE_INSTANCING
mat3 im=mat3(instanceMatrix);transformed+=(transpose(im)*mv)/dot(im[0],im[0])*${(1 / K).toFixed(3)};
#else
transformed+=mv*${(1 / K).toFixed(3)};
#endif
}`); }, 'trail' + (low ? 'L' : ''), 'dt'), mat = coat(false), tall = coat(true); // tall：低頭看的時候，擋在鏡頭和查理中間的樹讓開
    const put1 = (k, seed, L, shadow) => { const m = new T.InstancedMesh(geo(k, seed), /^t-(tree|bush|lance)$|banana/.test(k) ? tall : mat, L.length), o = new T.Matrix4(), q = new T.Quaternion(), e = new T.Euler(), c = new T.Color(); L.forEach(([x, z, s, ry, v = 1, lean = 0], i) => { m.setMatrixAt(i, o.compose(new T.Vector3(x / K, -.015, z / K), q.setFromEuler(e.set(lean, ry, 0, 'YXZ')), new T.Vector3(s, s, s))); const b = v * S(.8, 1.12); m.setColorAt(i, c.setRGB(b * S(.94, 1.06), b, b * S(.88, 1.02))); }); m.castShadow = !!shadow; m.receiveShadow = true; m.computeBoundingSphere(); m.frustumCulled = true; m.userData.lod = { 't-bush': .55, 't-lance': .5, fern: .4, 't-cover': .35 }[k] || 1; m.userData.half = L[0][1] < 0 ? -1 : 1; g.add(m); return m; }, put = (k, seed, L, sh) => { for (const h of [(L = mixup(L)).filter(q => q[1] < 0), L.filter(q => q[1] >= 0)]) if (h.length) put1(k, seed, h, sh); }; // 前後兩半分開，看不到的那半不畫
    const side2 = f => { for (const s of [-1, 1]) f(s, (z, off) => [mid(z) + s * off, z], s > 0 ? -Math.PI / 2 : Math.PI / 2); }, bush = [[], []], fern = [], cover = [], lance = [], tree = [], taro = [], ban = [], thin = z => 1 - smooth(6.2, 8.4, Math.abs(z)) * .55;
    const edge = (s, z) => 1 + .34 * vn(z * .42, s * 3, 2) + .16 * vn(z * 1.3, s * 7, 5); // 外緣長長短短，不要像修剪過的籬笆
    side2((s, at, face) => {
      for (let z = -8.6; z < 8.6; z += .34) cover.push([...at(z + S(-.1, .1), S(1.36, 1.72)), S(.75, 1.2) * thin(z), S(0, TAU)]); for (let z = -7.8; z < 8; z += .85) cover.push([...at(z + S(-.2, .2), S(1.08, 1.3)), S(.35, .62), S(0, TAU)]); for (let z = -8.6; z < 8.7; z += .95) cover.push([...at(z + S(-.3, .3), 3.55 * edge(s, z) + S(-.2, .35)), S(.7, 1.2), S(0, TAU)]);
      for (let z = -8.2; z < 8.3; z += 1.02) fern.push([...at(z + S(-.3, .3), S(1.7, 2.02)), S(.75, 1.1) * thin(z), S(0, TAU)]);
      for (let z = -8; z < 8.1; z += .8) bush[z * 7 & 1].push([...at(z + S(-.15, .15), S(2.06, 2.38)), S(.95, 1.35) * thin(z), S(0, TAU)]);
      for (let z = -7.6; z < 7.9; z += 1.0) bush[z * 5 & 1].push([...at(z + S(-.2, .2), S(2.7, 3.0)), S(1.45, 1.95) * thin(z), S(0, TAU), .86]);
      for (let z = -7.2 + (s > 0 ? .7 : 0); z < 7.6; z += 1.45) { const e = 3.35 * edge(s, z); if (e > 3.15) bush[z * 3 & 1].push([...at(z + S(-.35, .35), Math.min(3.95, e + S(-.1, .25))), S(.7, 1.5) * thin(z), S(0, TAU), .95]); }
      for (let z = -6.9 + (s > 0 ? 1.1 : 0), i = 0; z < 7.6; z += 1.95, i++) { const big = (i + (s > 0 ? 1 : 0)) % 3 === 1; tree.push([...at(z + S(-.4, .4), big ? 2.9 : S(2.7, 3.25)), (big ? S(1.22, 1.36) : S(.85, 1.2)) * thin(z), face + S(-.4, .4), .95, big ? .2 : S(-.04, .12)]); } // 幾棵大的往路中間靠過去
      for (let z = -7 + (s < 0 ? 1.6 : 0); z < 7.4; z += s > 0 ? 1.25 : 3.1) lance.push([...at(z + S(-.2, .2), S(2.0, 2.25)), S(.85, 1.15) * thin(z), face + S(-.3, .3), 1.08]);
    }); taro.push([mid(-3.1) - 1.95, -3.1, .85, .9], [mid(4.4) + 1.9, 4.4, .8, 3.2]); ban.push([mid(-6.4) + 2.7, -6.4, .85, .4]);
    put('t-bush', 1, bush[0]); put('t-bush', 2, bush[1]); put('t-tree', 1, tree, 1); put('t-lance', 1, lance); put('fern', 3, fern); put('t-cover', 1, cover); put('taro', 5, taro); put('banana', 2, ban, 1);
    this.lead = 0; this.rest = 0; this.H = {};
  }
  stones(g) { // 真的石頭：踩得到的那一層
    const L = []; for (let i = 0; i < 620; i++) { const z = S(-8.6, 8.6), a = S(-1, 1), e = Math.abs(a), r = lerp(.012, .05, Math.pow(S(0, 1), 3.6)) * (1 + e * .5); if (e > .92 + S(-.2, .1)) continue; L.push([mid(z) + a * 1.6, z, r]); } for (let i = 0; i < 26; i++) { const z = S(-8, 8), s = i % 2 ? 1 : -1; L.push([mid(z) + s * S(1.3, 1.62), z, S(.055, .105)]); }
    const q = new T.IcosahedronGeometry(1, 0), p = q.attributes.position, seen = new Map(); for (let i = 0; i < p.count; i++) { const k = [p.getX(i), p.getY(i), p.getZ(i)].map(v => v.toFixed(2)).join(), f = seen.get(k) ?? seen.set(k, .78 + .4 * rnd(seen.size + 2)).get(k); p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f); } q.computeVertexNormals(); q.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(p.count * 3).fill(1), 3));
    const m = new T.InstancedMesh(q, tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, 'peb', 'vec4(position*.06,7.)'), L.length), o = new T.Matrix4(), e = new T.Euler(), t = new T.Quaternion(), c = new T.Color(); L.forEach(([x, z, r], i) => { m.setMatrixAt(i, o.compose(new T.Vector3(x / K, (.03 + r * .18) / K, z / K), t.setFromEuler(e.set(S(-.4, .4), S(0, TAU), S(-.4, .4))), new T.Vector3(r * S(.95, 1.5), r * S(.5, .8), r * S(.8, 1.15)).multiplyScalar(1 / K))); m.setColorAt(i, c.set(STONE[Math.floor(S(0, 9.99))]).multiplyScalar(1.12)); }); m.receiveShadow = true; m.castShadow = false; m.computeBoundingSphere(); g.add(m);
    // 掉在路上的幾片黃葉
    const lf = new T.PlaneGeometry(.075, .045, 2, 1); lf.rotateX(-Math.PI / 2); const lp = lf.attributes.position; for (let i = 0; i < lp.count; i++) { const x = lp.getX(i); if (Math.abs(x) > .02) lp.setZ(i, lp.getZ(i) * .15); else lp.setY(i, .008); } lf.computeVertexNormals(); lf.setAttribute('color', new T.Float32BufferAttribute(new Float32Array(lp.count * 3).fill(1), 3)); const n = new T.InstancedMesh(lf, tinted(new T.MeshLambertMaterial({ vertexColors: true, side: T.DoubleSide }), null, 'fall', 'vec4(position,9.)'), 46); for (let i = 0; i < 46; i++) { const z = S(-8, 8), a = i % 3 ? (i % 2 ? 1 : -1) * S(.75, 1.05) : S(-.9, .9); n.setMatrixAt(i, o.compose(new T.Vector3((mid(z) + a * 1.45) / K, .058, z / K), t.setFromEuler(e.set(S(-.2, .2), S(0, TAU), S(-.2, .2))), new T.Vector3().setScalar(S(.9, 1.7)))); n.setColorAt(i, c.set(['#b5672e', '#c98a3a', '#8a5a34', '#a8482c'][i % 4])); } n.receiveShadow = true; n.computeBoundingSphere(); g.add(n);
  }
  rel(x, z) { const b = z - this.z; return [x - this.x - mid(clamp(b, -9, 9)), b]; } // 離路中間多遠、在路的哪一段
  at(b, a = 0) { return [this.x + mid(clamp(b, -9.5, 9.5)) + a, this.z + b]; }
  let() { const m = this.w.maru; if (m?.lead) { m.lead = null; m.seatTo = null; } this.on = 0; }
  tick(dt) {
    const w = this.w, d = w.d, m = w.maru, [a, b] = this.rel(d.x, d.z), vis = this.g.visible; if (vis) { this.tag.visible = !this.hush; this.u.wT.value += dt; this.u.cP.value.set(d.x, d.z, Math.sin(d.yaw), Math.cos(d.yaw)); { const L = w.lowAt; this.u.lK.value = L ? L.k : 0; if (L) this.u.lA.value.set(L.x, L.z, L.s, L.c); } const q = this.at(clamp(b, -7, 7)); for (const h of [-1, 1]) sparse({ children: this.H[h] ||= g_(this.g, h) }, Math.abs(b) > 14.5 ? 2 : +(h * b < -5 || Math.abs(a) > 8 || Math.abs(b) > 13), dt); this.tag.position.set((q[0] - this.x) / K, 0, (q[1] - this.z) / K); }
    if (!m || m.gone) return vis; if (this.hush) { if (this.on) { this.on = 0; if (m.lead && !m.lead.fn) m.lead = null; } this.kid = 0; this.seat = null; return vis; }
    const hd = Math.cos(d.yaw) * (d.v < -.1 ? -1 : 1) < 0 ? -1 : 1, inn = !w.trip.busy && !w.walk && (Math.abs(a) < 1.9 && Math.abs(b) < 7.2 && (this.on || Math.abs(Math.cos(d.yaw)) > .45) || Math.abs(a) < 2.6 && b * hd < -7 && b * hd > -13 && d.v > .8 && Math.abs(Math.cos(d.yaw)) > .72); // 快到入口、車頭朝裡面，牠就先跑起來
    if (inn && !this.on) { this.on = 1; this.dir = hd; this.t = 0; this.took = 0; } if (this.on && (Math.abs(a) > 3.2 || b * this.dir > 8.1 || b * this.dir < -13.6 || w.trip.busy)) { this.on = 0; if (m.lead) { m.lead = null; m.to = null; m.wait = 1; m.wag = 1; } }
    { const [p, q] = m.mode === 'ride' ? [a, b] : this.rel(m.p.x, m.p.z); this.kid = this.on && Math.abs(p) < 2.6 && Math.abs(q) < 7.9 ? 1 : 0; } // 在樹林裡是三歲，出去就是現在
    if (!this.on) { this.home(m, d, dt); return vis; } this.t += dt; if (Math.abs(d.v) > .6 && Math.abs(b) < 7) this.dir = hd;
    if (!m.lead) { if (this.took) return vis; if (m.chat || m.hop || m.mode === 'held' || m.pull || this.side.ball?.mouth === m) return vis; const A = clamp(b + this.dir * 4.9, -8, 8); // 牠怎麼到前面：坐在車上的跳下來；看不到的，從前面的草叢裡走出來；看得到的，自己跑過去
      if (m.mode === 'ride') { this.seat = m.seat; const q = this.at(clamp(b + this.dir * 3.6, -8.4, 8.4), .2); if (!m.down(...q)) return vis; } else { this.seat = null; if (m.mode === 'stay' && w.seen(m.p.x, m.p.z)) return vis; const e = Math.hypot(m.p.x - d.x, m.p.z - d.z); if (e > 2.2 && !w.seen(m.p.x, m.p.z)) this.pop(m, A); } this.took = 1; m.lead = { look: 0, n: 0, still: 0 }; m.to = null; m.wag = 1; }
    const L = m.lead, [p0, q] = this.rel(m.p.x, m.p.z), gap = (q - b) * this.dir, v = Math.abs(d.v), stop = v < .35; if (q * this.dir > 8.7) { m.lead = null; m.wait = 1.5; return true; } L.dir = this.dir; if (gap < -3 && !w.seen(m.p.x, m.p.z)) this.pop(m, clamp(b + this.dir * 4.9, -8, 8));
    const aside = gap < 2.6 ? (L.s ||= p0 < a ? -1 : 1) * 1.12 : (L.s = 0, .22 * Math.sin(q * .9)); L.go = this.at(q + this.dir * (gap < 2.6 ? 1.1 : .8), aside); // 從車子旁邊跑過去，不從底下穿
    // 走一段，停下來回頭看一眼，再往前走。車停了，牠就停在前面回頭等
    L.still = stop ? L.still + dt : 0; if (!L.n && gap > 4.7 && this.t > .5 && w.seen(m.p.x, m.p.z)) { L.look = 2.1; L.n = 1; } L.look = gap < 2.7 ? 0 : Math.max(0, L.look - dt); L.back = L.look > 0 || L.still > .3 && gap > 2.9 ? 1 : 0; const left = (L.n ? 4.6 : 5.6) - gap; L.v = L.back ? (stop ? 0 : v * .5) : gap < 2.6 ? Math.max(7.6, v * 1.9) : clamp(v + left * 1.6, stop ? .9 : 1.05, 9); L.face = Math.atan2(d.x - m.p.x, d.z - m.p.z); return true;
  }
  pop(m, b) { const q = this.at(b, 1.7 * (Math.random() > .5 ? 1 : -1)); m.p.set(q[0], 0, q[1]); m.yaw = this.dir > 0 ? 0 : Math.PI; m.v = 1; m.mode = 'roam'; } // 從草叢裡走出來
  home(m, d, dt) { // 本來坐在車上的，出來以後跟上來，跳回原來的位子
    if (!this.seat) return; if (m.mode !== 'roam' || m.chat || m.hop) { if (m.mode !== 'hop') this.seat = null; return; } const e = Math.hypot(m.p.x - d.x, m.p.z - d.z); this.wait = (this.wait || 0) + dt; if (e < 3.6 && Math.abs(d.v) < 4.5 || e < 5 && this.wait > 3 || !this.w.seen(m.p.x, m.p.z)) { if (this.w.taken(this.seat, m)) this.seat = null; else { m.to = null; m.sitOn(this.seat, .55); this.seat = null; } this.wait = 0; } else if (e < 7.4) { m.to = [d.x, d.z]; m.wait = 2; }
  }
}
const g_ = (g, h) => g.children.filter(m => m.userData.half === h);
export { mid, Z };
