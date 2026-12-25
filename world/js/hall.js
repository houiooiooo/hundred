// 美術館：一條 8 字形的路，走完一圈回到交叉點，直直往前就滑進另一圈。左圈掛畫、右圈是空的台座（主編 2026-12-24）。
// 從地圖上那座草丘走下來（hall-hill.js、world.js 的 stroll）。沒有字、沒有指標、沒有環境音。光都是先算好寫在頂點上，手機不用真的打十六盞燈。
import * as T from '../vendor/three.js';
import { stage, damp, lerp, clamp } from './stage.js';
import { handlers, climb } from './app.js';
import { hall as art } from './gallery.js';
import { at, outer, core, place, D, RO, RI, W, DOOR, N, LEN, LOOP } from './hall-out.js';
import * as mound from './hall-hill.js';
const NX = (W + .5) / (7 / D), HO = [[-10.4, 0, 2.75], [10.4, 0, 1.5]], POND = [null, [10.4, 0, 2.15]]; // 天井的洞、小的那池
const SKYU = mound.SKY, IN = `
float cap(vec2 p){ p.x = abs(p.x); vec2 a = vec2(${(D).toFixed(3)}, 0.), b = vec2(${NX.toFixed(3)}, 0.); float r1 = ${RI.toFixed(3)}, r2 = .5; vec2 q = vec2(abs(p.y), a.x - p.x); float h = a.x - b.x, k = (r1 - r2) / h, c = sqrt(1. - k * k), d = dot(q, vec2(-k, c)); if (d < 0.) return length(q) - r1; if (d > c * h) return length(q - vec2(0., h)) - r2; return dot(q, vec2(c, k)) - r1; }
float pond(vec2 p){ return p.x < 0. ? cap(p) : length(p - vec2(${POND[1][0]}, ${POND[1][1]})) - ${POND[1][2]}; }
float hole(vec2 p){ return p.x < 0. ? length(p - vec2(${HO[0][0]}, ${HO[0][1]})) - ${HO[0][2]} : length(p - vec2(${HO[1][0]}, ${HO[1][1]})) - ${HO[1][2]}; }
`;


const H = 4.4, EYE = 1.6, MID = 1.66, TAU = Math.PI * 2, { sin, cos, atan2, hypot, abs, max, min, PI } = Math, wrap = a => { a = (a + PI) % TAU; return a < 0 ? a + PI : a - PI; }, ss = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); };
const PIC = Array.from({ length: N }, (_, i) => place(i, RO)), STAND = Array.from({ length: N }, (_, i) => place(N + i, 8.35)); // 八張畫、八個台座。數量固定，多的都在池子裡
// 以後雕塑做好了，每一尊放在 STAND[i] 上（高 PH），一樣走過交叉點就換：在 pool.b 放清單、寫 put('b', i, 哪一尊)
export const PH = .42, pool = { a: 0, b: 0 };

// ── 燈 ──
const LAMPS = [...PIC.map((p, i) => { const q = place(i, RO - 2.9); return { p: [q.x, H - .3, q.z], t: [p.x, MID, p.z], w: .15, a: 9, b: 40, c: [1, .97, .9] }; }), ...STAND.map((p, i) => { const q = place(N + i, 7.5); return { p: [q.x, H - .3, q.z], t: [p.x, PH, p.z], w: .27, a: 8, b: 25, c: [1, .975, .91] }; })];
for (const l of LAMPS) { const d = l.t.map((v, i) => v - l.p[i]), r = hypot(...d); l.d = d.map(v => v / r); l.r = r; l.ca = cos(l.a * PI / 180); l.cb = cos(l.b * PI / 180); }
const PATH = Array.from({ length: 240 }, (_, i) => at(LEN * i / 240)), near = (x, z) => { let b = 1e9; for (const p of PATH) { const d = (p.x - x) ** 2 + (p.z - z) ** 2; if (d < b) b = d; } return Math.sqrt(b); };
const C = new T.Color();
function glow(x, y, z, nx, ny, nz, base, out) { // 這一點有多亮
  let r = base, g = base * .988, b = base * .967; for (const l of LAMPS) { const a = x - l.p[0], e = y - l.p[1], f = z - l.p[2], d2 = a * a + e * e + f * f; if (d2 > 90) continue; const d = Math.sqrt(d2) || 1, k = ss(l.cb, l.ca, (a * l.d[0] + e * l.d[1] + f * l.d[2]) / d); if (!k) continue; const m = max(0, -(a * nx + e * ny + f * nz) / d); if (!m) continue; const w = l.w * k * m ** .6 * (l.r * l.r / d2) ** .7; r += w * l.c[0]; g += w * l.c[1]; b += w * l.c[2]; }
  C.setRGB(min(1, r), min(1, g), min(1, b), T.SRGBColorSpace); out.push(C.r, C.g, C.b);
}
const room = (x, a, b) => lerp(a, b, ss(-1.5, 6, x)); // 雕塑那一圈稍微暗一點，燈才看得出來
function wall(P, flip, V = 13) { // 沿著牆的線往上拉
  const n = P.length, pos = [], col = [], ix = []; for (let i = 0; i <= n; i++) { const p = P[i % n], a = P[(i + n - 1) % n], b = P[(i + 1) % n]; let nx = -(b[1] - a[1]), nz = b[0] - a[0]; const l = hypot(nx, nz) || 1; nx *= flip / l; nz *= flip / l; for (let j = 0; j <= V; j++) { const y = H * j / V, u = 1 - .085 * (1 - clamp(y / .7, 0, 1)) ** 2 - .05 * clamp((y - H + .6) / .6, 0, 1); pos.push(p[0], y, p[1]); glow(p[0] + nx * .01, y, p[1] + nz * .01, nx, 0, nz, room(p[0], .875, .81) * u, col); } if (i < n) for (let j = 0; j < V; j++) { const k = i * (V + 1) + j, m = k + V + 1; (i + j) % 2 ? ix.push(k, m, k + 1, k + 1, m, m + 1) : ix.push(k, m, m + 1, k, m + 1, k + 1); } }
  return mesh(pos, col, ix);
}
function mesh(pos, col, ix) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new T.Float32BufferAttribute(col, 3)); if (ix) g.setIndex(ix); return g; }
function flat(y, up) { // 地板、天花板：一張方格，牆外面看不到
  const X = D + RO + .1, Z = RO + .1, s = up > 0 ? .23 : .26, a = Math.ceil(X * 2 / s), b = Math.ceil(Z * 2 / s), pos = [], col = [], ix = []; for (let j = 0; j <= b; j++) for (let i = 0; i <= a; i++) { const x = -X + X * 2 * i / a, z = -Z + Z * 2 * j / b, d = near(x, z); pos.push(x, y, z); glow(x, y, z, 0, up, 0, up > 0 ? room(x, .8, .735) + .035 * Math.exp(-d / 1.1) : room(x, .88, .825) + .1 * Math.exp(-d / .7), col); if (i < a && j < b) { const k = j * (a + 1) + i, m = k + a + 1; up > 0 ? ix.push(k, m, k + 1, k + 1, m, m + 1) : ix.push(k, k + 1, m, k + 1, m + 1, m); } } return mesh(pos, col, ix);
}
function paint(geo, base, o) { // 小東西：台座、燈，一樣先算好
  const m = new T.Matrix4().compose(new T.Vector3(...o.p), o.q || new T.Quaternion(), new T.Vector3(1, 1, 1)), g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), p = g.attributes.position, n = g.attributes.normal, col = []; for (let i = 0; i < p.count; i++) glow(p.getX(i), p.getY(i), p.getZ(i), n.getX(i), n.getY(i), n.getZ(i), typeof base === 'function' ? base(p.getY(i), n.getY(i)) : base, col); const r = new T.BufferGeometry(); r.setAttribute('position', p); r.setAttribute('color', new T.Float32BufferAttribute(col, 3)); return r;
}
function ribbon(y, w) { const n = 320, pos = [], col = [], ix = []; for (let i = 0; i <= n; i++) { const p = at(LEN * i / n); for (const e of [-w, w]) { pos.push(p.x - p.tz * e, y, p.z + p.tx * e); col.push(1, 1, 1); } if (i < n) { const a = i * 2; ix.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); } } return mesh(pos, col, ix).toNonIndexed(); }

// ── 房間 ──
const SHADE = { vertexShader: 'attribute vec3 color;varying vec3 vC,vV;varying vec2 vP;void main(){vC=color;vP=position.xz;vec4 p=modelViewMatrix*vec4(position,1.);vV=(inverse(mat3(viewMatrix))*(-p.xyz));gl_Position=projectionMatrix*p;}', fragmentShader: '#include <common>\n#include <dithering_pars_fragment>\n'+IN+'varying vec3 vC,vV;varying vec2 vP;uniform float uN;void main(){float w=pond(vP);if(w<0.)discard;float g=cap(vP),i=smoothstep(.02,-.02,g),c=abs(normalize(vV).y);vec3 o=vC;o*=1.-.5*exp(-abs(g)/.05)*.5;o=mix(o,o*mix(vec3(1.03),mix(vec3(.085,.098,.135),vec3(.42,.41,.4),exp(min(0.,g)/.9)),uN),i);o*=1.-.35*i*exp(-w/.06);gl_FragColor=vec4(o,mix(.95,.66,pow(1.-c,2.6)));\n#include <colorspace_fragment>\n#include <dithering_fragment>\n}' }; // 地板像磨亮的石頭，越斜看越映得出來
const BEAM = { vertexShader: 'varying vec3 vN,vV;varying float vY;void main(){vY=uv.y;vec4 p=modelViewMatrix*vec4(position,1.);vN=normalize(normalMatrix*normal);vV=normalize(-p.xyz);gl_Position=projectionMatrix*p;}', fragmentShader: '#include <common>\n#include <dithering_pars_fragment>\nvarying vec3 vN,vV;varying float vY;void main(){float a=pow(abs(dot(normalize(vN),normalize(vV))),2.2)*(.1+.9*vY)*.16;gl_FragColor=vec4(vec3(1.,.97,.9),a);\n#include <colorspace_fragment>\n#include <dithering_fragment>\n}' };
class Hall {
  constructor() {
    this.scene = new T.Scene(); this.scene.background = new T.Color('#e9e6e0'); this.camera = new T.PerspectiveCamera(70, 1, .05, 80); this.camera.rotation.order = 'YXZ'; this.ray = new T.Raycaster(); this.t = 0;
    const all = this.all = new T.Group(), geos = [wall(outer(.2), -1, 26)].map(g => g.toNonIndexed()), Z = new T.Vector3(0, 1, 0), q = l => new T.Quaternion().setFromUnitVectors(Z, new T.Vector3(...l.d).negate());
    for (const p of STAND) geos.push(paint(new T.CylinderGeometry(.56, .56, PH, 56, 3), (y, n) => n > .5 ? .86 : .77 + .1 * y / PH, { p: [p.x, PH / 2, p.z] }));
    for (const l of LAMPS) { geos.push(paint(new T.CylinderGeometry(.045, .055, .24, 18), .8, { p: l.p, q: q(l) }), paint(new T.CylinderGeometry(.012, .012, .2, 8), .78, { p: [l.p[0], H - .1, l.p[2]] })); const e = paint(new T.CircleGeometry(.043, 18).rotateX(PI / 2), 1, { p: l.p.map((v, i) => v + l.d[i] * .122), q: q(l) }); e.attributes.color.array.fill(1); geos.push(e); }
    geos.push(ribbon(H - .012, .085)); const solid = new T.MeshBasicMaterial({ vertexColors: true, dithering: true, side: T.DoubleSide }); all.add(new T.Mesh(T.mergeGeometries(geos), solid));
    { const p = [], u = []; for (const [cx, r, a] of STAND.map(s => [s.x, s.z, 0])) { const n = 28, R = .98; for (let i = 0; i < n; i++) { const f = TAU * i / n, g = TAU * (i + 1) / n, o = (t, r1, v) => { p.push(cx + cos(t) * r1, .004, r + sin(t) * r1); u.push(v); }; o(f, .54, .3); o(g, .54, .3); o(f, R, 0); o(g, .54, .3); o(g, R, 0); o(f, R, 0); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(p, 3)); const c = []; u.forEach(v => c.push(.12, .1, .08, v)); g.setAttribute('color', new T.Float32BufferAttribute(c, 4)); this.feet = new T.Mesh(g, new T.MeshBasicMaterial({ vertexColors: true, transparent: true, depthWrite: false, side: T.DoubleSide })); this.feet.renderOrder = 4; } // 台座腳邊的影子
    { const L = LAMPS.slice(N).map(l => { const h = l.r - .12, g = new T.CylinderGeometry(.05, .62, h, 40, 1, true).translate(0, -h / 2 - .12, 0); return g.applyMatrix4(new T.Matrix4().compose(new T.Vector3(...l.p), q(l), new T.Vector3(1, 1, 1))); }); this.beams = new T.Mesh(T.mergeGeometries(L), new T.ShaderMaterial({ ...BEAM, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.AdditiveBlending, dithering: true })); this.beams.renderOrder = 5; }
    { const top = new T.Mesh(flat(H, -1), new T.ShaderMaterial({ uniforms: { uN: SKYU.uN }, side: T.DoubleSide, dithering: true, vertexShader: 'attribute vec3 color;varying vec3 vC;varying vec2 vP;void main(){vC=color;vP=position.xz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: '#include <common>\n#include <dithering_pars_fragment>\n' + IN + 'varying vec3 vC;varying vec2 vP;uniform float uN;void main(){float h=hole(vP);if(h<0.)discard;float i=smoothstep(.03,-.03,cap(vP));vec3 o=vC;float sp=exp(min(0.,cap(vP))/.9);o=mix(o,o*mix(vec3(.9,.9,.89)+.12*exp(-h/.7),mix(vec3(.075,.088,.125),vec3(.36,.35,.34),sp),uN),i);gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n#include <dithering_fragment>\n}' })); all.add(top);
      const lipP = [], lipC = [], bl = [], bc = [], rr = i => { const v = Math.sin(i * 127.1 + 3.7) * 43758.5; return v - Math.floor(v); }; let q = 0; for (const [x, z, r] of HO) { const n = 96, A = (a, k, y) => [x + cos(a) * k, y, z + sin(a) * k]; for (let i = 0; i < n; i++) { const a = TAU * i / n, b = TAU * (i + 1) / n; for (const [P, t] of [[A(a, r, H), 1], [A(b, r, H), 1], [A(b, r, H + .34), .82], [A(a, r, H), 1], [A(b, r, H + .34), .82], [A(a, r, H + .34), .82]]) { lipP.push(...P); C.setRGB(.86 * t, .855 * t, .835 * t, T.SRGBColorSpace); lipC.push(C.r, C.g, C.b); } }
        for (let i = 0; i < r * 420; i++) { const a = rr(q++) * TAU, l = .1 + rr(q++) * .3, u = H + .3 + rr(q++) * .06, w = .012 + rr(q++) * .008, s = (rr(q++) - .5) * .12, k = .7 + rr(q++) * .45, B = A(a, r + .03, u), E = A(a + s, r - l, u + .1 - rr(q++) * .34); const e = [-sin(a) * w, 0, cos(a) * w]; bl.push(B[0] - e[0], B[1], B[2] - e[2], B[0] + e[0], B[1], B[2] + e[2], ...E); C.set('#7b8159').multiplyScalar(k); for (let j = 0; j < 3; j++) bc.push(C.r, C.g, C.b); } } // 洞口那一圈草，往裡面垂一點點
      const gm = this.rim = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }), lm = this.lip = new T.MeshBasicMaterial({ vertexColors: true, side: T.DoubleSide }); all.add(new T.Mesh(mesh(lipP, lipC), lm), new T.Mesh(mesh(bl, bc), gm));
      const sky = new T.Mesh(new T.PlaneGeometry(46, 26).rotateX(PI / 2).translate(0, H + 5, 0), new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...SKYU }, vertexShader: 'varying vec3 vL;void main(){vL=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform vec3 uTop,uLow;uniform float uN;varying vec3 vL;float h2(vec2 p){return fract(sin(dot(p,vec2(41.3,289.1)))*43758.5);}float ns(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h2(i),h2(i+vec2(1.,0.)),f.x),mix(h2(i+vec2(0.,1.)),h2(i+1.),f.x),f.y);}void main(){vec2 p=vL.xz*.32;float c=ns(p)*.55+ns(p*2.1+3.)*.28+ns(p*4.3+7.)*.17;vec3 o=mix(uTop,uLow,.35);o=mix(o,uLow*1.1+.06*(1.-uN),smoothstep(.42,.8,c)*mix(.75,.2,uN));vec2 g=vL.xz*1.6,i=floor(g);float s=h2(i+7.);o+=uN*step(.8,s)*smoothstep(.09,.0,length(fract(g)-.5+(vec2(h2(i),h2(i+3.))-.5)*.7))*vec3(.9,.92,1.)*(s-.75)*4.;gl_FragColor=vec4(o,1.);\n#include <colorspace_fragment>\n}` })); all.add(sky); }
    // 走進來的那片玻璃，沒有框：看得到草坡和停在上面的查理
    { const w = 2.5, h = 2.95, z = DOOR - .03, m = this.view = new T.MeshBasicMaterial({ color: '#dfe6e8' }), p = new T.Mesh(new T.PlaneGeometry(w, h), m); p.rotation.y = PI; p.position.set(0, h / 2, z - .01); p.userData.door = true; this.door = p; all.add(p); }
    // 畫：框、畫、牆上的影子
    this.fr = PIC.map((p, i) => { const g = new T.Group(), box = new T.Mesh(FRAME(), new T.MeshBasicMaterial({ vertexColors: true })), pic = new T.Mesh(new T.PlaneGeometry(1, 1), new T.MeshBasicMaterial({ color: '#cfcac1' })), sh = new T.Mesh(shadowGeo(), SHM()); g.position.set(p.x + p.nx * .085, MID, p.z + p.nz * .085); g.rotation.y = atan2(p.nx, p.nz); sh.renderOrder = 1; g.add(sh, box, pic); g.visible = false; pic.userData.i = i; all.add(g); return { i, p, g, box, pic, sh, id: null }; });
    // 地板底下有一間倒過來的，地板半透明，就像映出來
    const low = this.low = all.clone(); low.scale.y = -1; this.fr.forEach((f, i) => { f.b = low.children[all.children.indexOf(f.g)]; }); this.floor = new T.Mesh(flat(0, 1), new T.ShaderMaterial({ ...SHADE, uniforms: { uN: SKYU.uN }, transparent: true, dithering: true })); this.floor.renderOrder = 3; this.floor.userData.floor = true; this.scene.add(all, low, this.floor, this.feet, this.beams);
    { const P = [], ix = [], out = core(-1, .3), circ = Array.from({ length: 80 }, (_, i) => [POND[1][0] + cos(TAU * i / 80) * POND[1][2], POND[1][1] + sin(TAU * i / 80) * POND[1][2]]); const put = (L, c) => { const o = P.length / 3; P.push(c[0], -.05, c[1]); L.forEach(p => P.push(p[0], -.05, p[1])); L.forEach((_, i) => ix.push(o, o + 1 + i, o + 1 + (i + 1) % L.length)); }; put(core(1, .3), [-D, 0]); put(circ, POND[1]);
      const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex(ix); const water = new T.Mesh(g, new T.ShaderMaterial({ transparent: true, side: T.DoubleSide, uniforms: { ...SKYU, uT: this.uT = { value: 0 } }, vertexShader: 'varying vec3 vL,vW;void main(){vL=position;vW=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: '#include <common>\n' + IN + `uniform float uN,uT;uniform vec3 uLow;varying vec3 vL,vW;void main(){vec3 v=normalize(vW);float c=abs(v.y),f=.05+.95*pow(1.-c,3.6);float h=hole(vL.xz),e=pond(vL.xz);vec3 deep=mix(vec3(.052,.07,.068),vec3(.008,.012,.02),uN);deep+=mix(vec3(.05,.062,.058),vec3(.006,.009,.016),uN)*smoothstep(1.6,-1.2,h);vec2 q=vL.xz;float r=sin(q.x*1.7+q.y*2.6+uT*.5)*sin(q.x*2.9-q.y*1.3-uT*.35);f+=r*.018;f*=smoothstep(0.,-.12,e)*.25+.75;gl_FragColor=vec4(deep,1.-clamp(f*.86+.05,.06,.74));\n#include <colorspace_fragment>\n}` })); water.renderOrder = 3; this.water = water;
      const gp = [], gu = [], gi = []; for (const m of [1, -1]) { const L = core(m, .22), o = gp.length / 3; let u = 0; L.forEach((p, i) => { gp.push(p[0], 0, p[1], p[0], H, p[1]); gu.push(u, 0, u, 1); const n = L[(i + 1) % L.length]; u += hypot(n[0] - p[0], n[1] - p[1]); const a = o + i * 2, b = o + ((i + 1) % L.length) * 2; gi.push(a, b, a + 1, b, b + 1, a + 1); }); } const gg = new T.BufferGeometry(); gg.setAttribute('position', new T.Float32BufferAttribute(gp, 3)); gg.setAttribute('uv', new T.Float32BufferAttribute(gu, 2)); gg.setIndex(gi); gg.computeVertexNormals();
      const glass = new T.Mesh(gg, new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: { ...SKYU }, vertexShader: 'varying vec3 vN,vW;varying vec2 vU;void main(){vN=normal;vU=uv;vW=position-cameraPosition;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `uniform float uN;varying vec3 vN,vW;varying vec2 vU;void main(){float f=pow(1.-abs(dot(normalize(vN),normalize(vW))),3.),y=vU.y;float s=exp(-pow((y-.985)/.012,2.))*.6;float e=smoothstep(.006,.0,y)+smoothstep(.994,1.,y);vec3 c=mix(vec3(.80,.86,.85),vec3(.62,.66,.70),uN);float q=vU.x*.42+y*.35,st=smoothstep(.2,.26,fract(q))*smoothstep(.5,.44,fract(q));float a=.03+f*mix(.36,.3,uN)*(.55+.45*y)+st*mix(.045,.02,uN);c=mix(c,vec3(.42,.5,.48),e);a=max(a,e*.5);c=mix(c,vec3(1.),s);a=max(a,s*mix(.1,.35,uN));gl_FragColor=vec4(c,a);\n#include <colorspace_fragment>\n}` })); glass.renderOrder = 6; this.scene.add(water, glass); }
    this.seg = [outer(.5)].flatMap(P => P.map((p, i) => { const q = P[(i + 1) % P.length]; return [p[0], p[1], q[0], q[1]]; }));
  }
  resize(w, h) { const c = this.camera, a = w / h; c.aspect = a; c.fov = clamp(2 * Math.atan(Math.tan((a < 1 ? 23 : 30) * PI / 180) / a) * 180 / PI, 44, 86); this.hf = Math.atan(Math.tan(c.fov * PI / 360) * a); c.updateProjectionMatrix(); }

  // ── 走路 ──
  start(side = -1) { // 過了玻璃，慢慢走到交叉點前面。從左邊下來先看畫，從右邊下來先到雕塑那圈
    Object.assign(this, { s: side > 0 ? LOOP + 1.9 : 1.9, from: side, v: 0, dir: 1, q: 0, hx: PI, yaw: PI, yw: null, pitch: .02, pw: .02, in: 0, hold: null, goal: null, face: null, left: null, rest: 9, gone: false }); if (!this.next) this.deal(true);
  }
  pose() { // 站在哪裡
    const p = at(this.s), k = p.k; let x = p.x + p.ox * this.q * k, z = p.z + p.oz * this.q * k; const e = 1 - (1 - this.in) ** 2.4; if (this.in < 1) { x = lerp(0, x, e ** 1.5); z = lerp(4.3, z, e); } this.p = p; this.x = x; this.z = z; return p;
  }
  ahead(p, dir) { return atan2(p.tx * dir, p.tz * dir); }
  look() { const p = this.p, q = at(this.s + this.dir * (4.6 + 1.7 * (1 - p.k))), r = -2.8 * q.k; return atan2(q.x + q.ox * r - this.x, q.z + q.oz * r - this.z); } // 邊走邊看前面：頭往水那邊轉一點，一半是畫，一半是水
  tick(dt) {
    this.t += dt; this.uT.value = this.t; { const k = 1 - .62 * SKYU.uN.value; this.rim.color.setRGB(k * .95, k * .97, k); this.lip.color.setRGB(k, k, k * 1.03); } let more = false; if (this.gone) return false;
    if (this.in < 1) { this.in = min(1, this.in + dt / 2.6); more = true; }
    let want = 0; const G = this.goal, B = this.hold;
    if (G) { let d = G.s - this.s; d -= LEN * Math.round(d / LEN); const m = Math.sign(d) || 1; if (abs(d) < .06 || (G.last && G.last !== m)) { this.goal = null; if (!G.face) this.rest = 0; } else { G.last = m; if (!G.face) this.dir = m; want = m * min(G.top || 2.9, Math.sqrt(2 * 3.2 * abs(d)) + .05); } }
    if (B?.go) want = this.dir * 2.7 * (B.back ? -.55 : 1);
    const dv = want - this.v, a = (want ? 3.4 : 4.2) * dt * (G?.face ? 3 : 1); this.v += clamp(dv, -a, a); if (abs(this.v) > .002) { this.s = (this.s + this.v * dt + LEN) % LEN; more = true; } else this.v = 0;
    this.pose(); const walk = !!B?.go || (G && !G.face);
    // 走的時候靠外牆這邊，隔著玻璃看得到水和對面的畫；停在畫前面退到玻璃邊
    if (this.face) { const F = this.face, q = -1.75; this.q = damp(this.q, q, 4, dt); if (abs(this.q - q) > .004) more = true; const w = atan2(F.p.x - this.x, F.p.z - this.z); this.turn(w, 4.2, dt) && (more = true); } else { this.q = damp(this.q, .8, 1.6, dt); if (abs(this.q - .8) > .004) more = true; if (walk) { const w = this.look() + (B?.go ? B.st : 0); if (this.turn(w, 2.6, dt)) more = true; this.pw = .02; } else if (this.in < 1) { if (this.in < .22) this.turn(PI, 1.5, dt); else if (this.from > 0) this.turn(this.look(), 1.7, dt); else this.turn(atan2(PIC[0].x + .5 - this.x, PIC[0].z - this.z), 1.7, dt); } else if (this.v0) { this.yaw += this.v0 * dt; this.v0 *= Math.exp(-4.5 * dt); if (abs(this.v0) < .01) this.v0 = 0; more = true; } }
    this.pitch = damp(this.pitch, this.pw, 5, dt); if (abs(this.pitch - this.pw) > .0005) more = true;
    if (!walk && !B && !G && !this.face && this.in === 1 && !this.v && this.rest < 1) { this.rest += dt; more = true; if (this.rest > .35) { this.rest = 9; const f = this.best(); if (f) this.face = f; } } // 停下來，旁邊剛好有畫就轉過去看
    const c = this.camera; c.position.set(this.x, EYE, this.z); c.rotation.set(this.pitch, this.yaw + PI, 0); c.updateMatrixWorld(); this.crossed(); return more || !!B?.go;
  }
  turn(w, k, dt) { const d = wrap(w - this.yaw), z = clamp(d * (1 - Math.exp(-k * dt)), -2.6 * dt, 2.6 * dt); this.yaw = wrap(this.yaw + z); return abs(d) > .002; }
  best() { if (this.p.k < .9 || this.p.m < 0) return null; let b = null, bd = 2.1; for (const f of this.fr) { if (!f.g.visible) continue; const d = abs(f.p.s - this.s); if (d < bd) { bd = d; b = f; } } return b; }

  // ── 掛哪八張 ──
  // 全部的畫照網站的順序切成八段，一段抽一張：每次都有不同時期的，長得像的不會同時掛出來。看過的先不抽，一段抽完才重來
  deal(now) { // 先在背後把下一批載好，等看不到了再換上去
    const L = now && lot || deck(); if (L === lot) lot = null; L.keep(); this.lot = L; this.next = L.map(o => { o.now = now; grab(o).then(() => { if (this.lot === L) stage.draw(); }); return o; });
  }
  put(f, o) { // 掛上去：照畫的比例，不裁
    const r = o.im.naturalWidth / o.im.naturalHeight, k = 1.86, h = min(2.12, k / Math.sqrt(r), 2.05 / r), w = h * r, t = new T.Texture(o.im); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.generateMipmaps = true; t.needsUpdate = true; stage.r.initTexture?.(t); f.pic.material.map?.dispose(); f.pic.material.map = t; f.pic.material.color.set('#fffdf9'); f.pic.material.needsUpdate = true; f.id = o.n;
    f.sh.geometry.userData.fit(w, h); for (const g of [f.g, f.b]) { g.visible = true; g.children[1].scale.set(w + .036, h + .036, 1); g.children[2].scale.set(w, h, 1); g.children[2].position.z = .024; }
  }
  sees(f) { // 站在這裡（不管頭朝哪）看不看得到那一張：中間有沒有牆擋住
    const { p } = f; { const a = wrap(atan2(p.x - this.x, p.z - this.z) - this.yaw), d = hypot(p.x - this.x, p.z - this.z); if (abs(a) > this.hf + 1.4 / d + .12) return false; } for (let o = -1.35; o < 1.4; o += .27) { const x = p.x + p.nx * .12 - p.nz * o, z = p.z + p.nz * .12 + p.nx * o; if (!this.seg.some(q => cut(this.x, this.z, x, z, q))) return true; } return false;
  }
  crossed() { // 走過交叉點：剛離開的那圈換一批
    const m = this.s < LOOP ? 1 : -1, d = min(this.s % LOOP, LOOP - this.s % LOOP); if (this.side == null) this.side = m; if (m !== this.side && d > .8) { this.side = m; if (m < 0) this.deal(false); }
    if (this.next) for (const o of this.next) { if (!o.im || o.done) continue; const f = this.fr[o.i]; if (o.now || !f.g.visible || this.side < 0 && !this.sees(f)) { this.put(f, o); o.done = true; stage.draw(); } }
  }
  // ── 點 ──
  pick(px, py) { this.ray.setFromCamera(new T.Vector2(px / stage.w * 2 - 1, 1 - py / stage.h * 2), this.camera); const h = this.ray.intersectObjects([this.all.children[0], this.door, this.floor, ...this.fr.filter(f => f.g.visible).map(f => f.pic)], false)[0]; if (!h) return null; const u = h.object.userData; return u.i != null ? { f: this.fr[u.i] } : u.door ? { door: true } : u.floor ? { x: h.point.x, z: h.point.z, d: h.distance } : null; }
  to(x, z) { // 點地上：沿著路走過去
    let b = 1e9, s = 0; const n = 480; for (let i = 0; i < n; i++) { const q = LEN * i / n, p = at(q); let d = hypot(p.x + p.ox * this.q * p.k - x, p.z + p.oz * this.q * p.k - z), e = q - this.s; e = abs(e - LEN * Math.round(e / LEN)); d += e * .04; if (d < b) { b = d; s = q; } } this.face = null; this.goal = { s }; stage.draw();
  }
  toPic(f) { this.face = f; this.v0 = 0; const d = abs(f.p.s - this.s); this.goal = { s: f.p.s, face: true, top: max(3, d * 2.4) }; this.pw = 0; this.in = 1; stage.draw(); }
  free() { for (const f of this.fr) { f.pic.material.map?.dispose(); f.pic.material.map = null; f.g.visible = f.b.visible = false; f.id = null; } this.next = null; this.lot = null; this.view.map?.dispose(); this.view.map = null; this.side = null; }
}
let lot = null; // 下一次進去要掛的那八張
function deck() { const n = pool.a, g = () => { try { return JSON.parse(localStorage.getItem('bw.hall')) || []; } catch { return []; } }; let old = g(); const L = Array.from({ length: N }, (_, i) => { const a = Math.round(n * i / N), b = Math.round(n * (i + 1) / N), A = Array.from({ length: b - a }, (_, j) => a + j); let R = A.filter(x => !old.includes(x)); if (!R.length) { const last = old.filter(x => x >= a && x < b).slice(0, 6); old = old.filter(x => x < a || x >= b || last.includes(x)); R = A.filter(x => !last.includes(x)); } return R[Math.random() * R.length | 0]; }); for (let i = N - 1; i; i--) { const j = Math.random() * (i + 1) | 0;[L[i], L[j]] = [L[j], L[i]]; } const Q = L.map((n, i) => ({ n, i, im: null })); Q.keep = () => { try { localStorage.setItem('bw.hall', JSON.stringify([...L, ...old])); } catch { } }; return Q; } // 真的掛出來才算看過
const pic = o => art.src(o.n).then(u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; })).then(async m => { try { await m.decode(); } catch { } o.im = m; }), grab = o => o.got ||= pic(o).catch(() => new Promise(r => setTimeout(r, 1500)).then(() => pic(o)).catch(() => { o.got = null; }));
let count = null; const pools = () => count ||= art.on(document.querySelector('#p-hall')).then(n => pool.a = n).catch(e => { count = null; throw e; });
export async function peek() { await pools(); const L = lot ||= deck(), Q = L.slice(0, 3); await Promise.all(Q.map(grab)); return Q.map(o => o.im); } // 還在外面的時候，隔著玻璃看得到的三張
const cut = (ax, az, bx, bz, [cx, cz, dx, dz]) => { const o = (a, b, c, d, e, f) => (c - a) * (f - b) - (d - b) * (e - a); return o(ax, az, bx, bz, cx, cz) * o(ax, az, bx, bz, dx, dz) < 0 && o(cx, cz, dx, dz, ax, az) * o(cx, cz, dx, dz, bx, bz) < 0; };
let fg = null; const FRAME = () => { if (fg) return fg; fg = new T.BoxGeometry(1, 1, .045).toNonIndexed(); const n = fg.attributes.normal, c = []; for (let i = 0; i < n.count; i++) { C.set(n.getY(i) > .5 ? '#8d8073' : n.getY(i) < -.5 ? '#2b2520' : n.getZ(i) > .5 ? '#4a4038' : '#5d5248'); c.push(C.r, C.g, C.b); } fg.setAttribute('color', new T.Float32BufferAttribute(c, 3)); return fg; };
let sm = null; const SHM = () => sm ||= (() => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), im = x.createImageData(128, 128), e = (t, a) => ss(0, a, t) * ss(0, a, 1 - t); for (let j = 0; j < 128; j++) for (let i = 0; i < 128; i++) im.data[(j * 128 + i) * 4 + 3] = 255 * e((i + .5) / 128, .3) * e((j + .5) / 128, .3); x.putImageData(im, 0, 0); return new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), color: '#3b3026', transparent: true, opacity: .34, depthWrite: false }); })();
function shadowGeo() { // 牆是彎的，影子跟著彎
  const g = new T.PlaneGeometry(1, 1, 14, 1), u = g.attributes.uv, p = g.attributes.position; g.userData.fit = (w, h) => { for (let i = 0; i < p.count; i++) { const x = (u.getX(i) - .5) * (w + .75), y = (u.getY(i) - .5) * (h + .72) - .17; p.setXYZ(i, x, y, -.085 + .014 + RO - Math.sqrt(RO * RO - x * x)); } p.needsUpdate = true; g.computeBoundingSphere(); }; g.userData.fit(1, 1); return g;
}

// ── 這一頁 ──
let V = null, el = null, side = -1, g0 = null, tm = 0, busy = false; const XB = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', app = document.querySelector('#app');
let made = null; const make = () => made ||= (async () => { await pools(); const t = performance.now(); V = new Hall(); V.ms = performance.now() - t; window.__hall = V; })().catch(e => { made = null; throw e; });
export async function ready(ms = 2600) { await make(); V.gone = false; if (!V.next) V.deal(true); await Promise.race([Promise.all(V.next.map(o => o.got)), new Promise(r => setTimeout(r, ms))]); } // 進門前先把八張載好，進去就掛著
export async function init(root) { el = root; await make(); el.innerHTML = `<button class="ic wk-x" aria-label="回到查理">${XB}</button>`; el.firstChild.onclick = out; }
export function from(s) { side = s; } // 從哪一邊走下來
export function outside(c) { if (V && c) { const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; V.view.map?.dispose(); V.view.map = t; V.view.color.set('#fff'); V.view.needsUpdate = true; } } // 門外的樣子
export function enter() { app.classList.add('inhall'); V.start(side); busy = false; stage.show(V); addEventListener('keydown', key); }
export function leave() { app.classList.remove('inhall'); el.querySelector('.wk-v')?.remove(); removeEventListener('keydown', key); clearTimeout(tm); g0 = null; V.gone = true; V.free(); }
function out() { if (busy) return; busy = true; climb(side); } // 走原路上去，回到查理旁邊
function open(f) { V.toPic(f); busy = true; const ids = V.fr.map(q => q.id), L = V.fr.filter(q => q.id != null); setTimeout(() => { if (V.gone) return; busy = false; art.view(L.map(q => q.id), L.indexOf(f), id => { const q = V.fr[ids.indexOf(id)]; if (q && q !== f) { V.s = q.p.s; V.goal = null; V.v = 0; V.face = q; V.pose(); V.yaw = atan2(q.p.x - V.x, q.p.z - V.z); } stage.draw(); }); }, 620); }

// ── 手指：按著就往前走，往旁邊滑是轉頭，點地上走過去，點畫放大 ──
const XY = e => { const r = stage.canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function go(back) { if (!g0 || V.gone) return; const p = V.p, a = V.ahead(p, 1), f = cos(wrap(V.yaw - a)); if (!back && abs(f) > .3) V.dir = f > 0 ? 1 : -1; V.face = null; V.goal = null; V.v0 = 0; V.in = max(V.in, .999); V.hold = g0.b = { go: true, back, st: 0 }; stage.draw(); }
handlers.hall = {
  down(e, P) { if (busy || P.size > 1) { clearTimeout(tm); return; } const [x, y] = XY(e); V.v0 = 0; g0 = { x, y, lx: x, t: performance.now(), m: 0, ax: null, vx: 0 }; clearTimeout(tm); tm = setTimeout(() => { if (g0 && !g0.ax) go(false); }, 210); },
  move(e) { const g = g0; if (!g) return; const [x, y] = XY(e), dx = x - g.x, dy = y - g.y; g.m = max(g.m, hypot(dx, dy)); if (!g.ax && !g.b && g.m > 9) { g.ax = abs(dx) > abs(dy) ? 'x' : 'y'; clearTimeout(tm); if (g.ax === 'y') go(dy > 0); } const d = x - g.lx, n = performance.now(); g.lx = x;
    if (g.b) { g.b.st = clamp(-dx / stage.w * 2.4, -1.5, 1.5); if (g.ax === 'y' || abs(dy) > 60) g.b.back = dy > 34; stage.draw(); } else if (g.ax === 'x') { V.face = null; V.goal = null; const k = V.hf * 2 / stage.w * 1.25; V.yaw = wrap(V.yaw + d * k); V.pw = clamp((y - g.y) / stage.h * .5, -.3, .35); g.vx = .6 * g.vx + .4 * d * k / max(.004, (n - (g.pt || n - 16)) / 1000); g.pt = n; stage.draw(); } },
  up(e, P) { const g = g0; if (!g || P?.size) return; g0 = null; clearTimeout(tm); if (V.hold) { V.hold = null; V.rest = 0; stage.draw(); return; } if (g.ax === 'x') { V.v0 = performance.now() - (g.pt || 0) < 80 ? clamp(g.vx, -4, 4) : 0; V.rest = 9; stage.draw(); return; } if (g.m > 9 || busy) return; const h = V.pick(g.x, g.y); if (!h) return; if (h.f) return open(h.f); if (h.door) return out(); V.to(h.x, h.z); },
  wheel(e) { if (busy) return; V.face = null; V.goal = null; V.v = clamp(V.v + clamp(-e.deltaY, -60, 60) * .012 * V.dir, -3, 3); V.rest = 0; stage.draw(); },
};
function key(e) { if (el.querySelector('.wk-v')) return; const k = e.key; if (k === 'Escape') return out(); const m = { ArrowUp: 1, ArrowDown: -1 }[k]; if (m) { e.preventDefault(); V.face = null; V.dir = 1; V.to(...(() => { const p = at(V.s + m * 5.5); return [p.x + p.ox * V.q * p.k, p.z + p.oz * V.q * p.k]; })()); V.goal.s = (V.s + m * 5.5 + LEN) % LEN; } if (k === 'ArrowLeft' || k === 'ArrowRight') { V.face = null; V.v0 = k === 'ArrowLeft' ? 2 : -2; stage.draw(); } }
