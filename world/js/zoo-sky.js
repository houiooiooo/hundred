// 動物世界：走到邊緣從另一邊出來，和每一區自己的季節、天氣、日夜（主編 2026-12-26「跟夢境一樣，有春夏秋冬還有適合各種動物的天氣日夜」「走到邊緣會走到另一邊」）。
// 世界是一張會接回來的地：左右 60、上下 66.5。人一直往前走，地、樹、動物整塊搬到前面去接，數字不會跳。
// 每一區一組天氣，用地圖上的一點一點慢慢混；存成三張小圖，畫的時候照位置去讀，所以走過去是慢慢變的，邊緣也接得回來。
import * as T from '../vendor/three.js';
import { clamp, lerp, damp, smooth, rnd, TAU } from './land-kit.js';
import { SKYC } from './land-sky.js';

export const PX = 60, PZ = 66.5, X0 = -32, Z0 = -45.5;
export const wx = x => x - PX * Math.floor((x - X0) / PX), wz = z => z - PZ * Math.floor((z - Z0) / PZ); // 收回那一張地裡
export const dx = d => d - PX * Math.round(d / PX), dz = d => d - PZ * Math.round(d / PZ); // 兩點之間，走近的那一邊
// 一張不會接回來的圖樣，靠近右邊、上邊的時候慢慢換成另一邊的，就接起來了
export const seam = (f, x, z, B = 5) => { x = wx(x); z = wz(z); const a = smooth(X0 + PX - B, X0 + PX, x), b = smooth(Z0 + PZ - B, Z0 + PZ, z), mix = (p, q, t) => typeof p === 'number' ? lerp(p, q, t) : p.map((v, i) => lerp(v, q[i], t)), row = zz => a > 0 ? mix(f(x, zz), f(x - PX, zz), a) : f(x, zz); return b > 0 ? mix(row(z), row(z - PZ), b) : row(z); };

// 一天裡的時刻：地上的光、天頂、中間、地平線、那圈光、太陽多強、天光多強、太陽的顏色、從哪裡來、星星、月亮、太陽
const TIME = {
  dawn: { t: [.95, .84, .84], Z: '#7f95bb', M: '#c4b6c8', H: '#ecc3a8', G: '#ff9d6e', s: 1.5, h: 1.45, sc: '#ffd6b4', d: [13, 9, 9], star: .12, body: .5, n: .1 },
  morning: { t: [.94, .94, .9], Z: '#7fa9c9', M: '#b2cdd8', H: '#d3dfd9', G: '#ffdca8', s: 2.2, h: 1.45, sc: '#fff0d6', d: [11, 14, 10], star: 0, body: 0, n: 0 },
  noon: { t: [.98, .98, .95], Z: '#5f9ccb', M: '#9cc7dc', H: '#c6e0e4', G: '#fff4dc', s: 2.6, h: 1.4, sc: '#fff6e4', d: [5, 19, 9], star: 0, body: 0, n: 0 },
  after: { t: [.94, .9, .82], Z: '#7ba0bd', M: '#b9c6c6', H: '#dfc9a2', G: '#ffd9a0', s: 2.2, h: 1.35, sc: '#ffe6bf', d: [-9, 13, 10], star: 0, body: 0, n: 0 },
  dusk: { t: [.98, .74, .58], Z: '#566a9c', M: '#c08f9c', H: '#ee9a5c', G: '#ff9a50', s: 2.3, h: 1.05, sc: '#ffbe82', d: [-14, 8.5, 6], star: .1, body: 1, n: .16 },
  eve: { t: [.62, .66, .86], Z: '#33467c', M: '#6a78a8', H: '#c0a9bd', G: '#d99a9a', s: 1.2, h: 1.5, sc: '#c8d0f0', d: [-10, 13, 9], star: .45, body: .2, n: .55 },
  night: { t: [.42, .5, .76], Z: '#0f1c3f', M: '#24386a', H: '#51679c', G: '#5e76b4', s: 1.35, h: 1.45, sc: '#bfd0ff', d: [-6, 15, 11], star: 1, body: 2, n: 1 },
};
const W = o => ({ g: 0, c: .2, near: 16, far: 33, sun: 1, wet: 0, snow: 0, aut: 0, blo: 0, fs: 0, fr: 0, fl: 0, fp: 0, ...o });
// [哪裡 x, z, 多大, 時刻, 天氣, 第幾區]。季節、天氣、時刻的字和住著誰寫在 tools/zoo-notes.json
export const CLIM = [
  [-15.5, 13, 5.2, 'dawn', W({ g: .28, c: .3, near: 9, far: 25, sun: .75, blo: .75, wet: .25, fp: .35 }), 1],
  [-6.4, 14.8, 4.4, 'eve', W({ g: .15, c: .5, near: 12, far: 27, sun: .9, snow: .72, fs: .45 }), 2],
  [4.6, 14.4, 4.3, 'morning', W({ g: .42, c: .8, near: 11, far: 25, sun: .5, snow: 1, fs: 1 }), 3],
  [13.8, 14.6, 4.6, 'after', W({ c: .4, aut: 1, fl: 1 }), 4],
  [21.4, 10.8, 4.0, 'dusk', W({ c: .25, aut: .85, fl: .4 }), 5],
  [22, 3.2, 4.0, 'morning', W({ g: .35, c: .5, near: 9, far: 24, sun: .6, blo: .85, wet: .2, fp: .7 }), 6],
  [19.5, -3, 3.6, 'noon', W({ g: .5, c: .95, sun: .3, wet: .75, near: 12, far: 27 }), 7],
  [8.4, 4.8, 3.9, 'noon', W({ g: .45, c: .9, sun: .4, wet: .85, fr: .35 }), 7],
  [-2.8, 5.4, 3.5, 'morning', W({ g: .3, c: .6, sun: .7, wet: .8 }), 8],
  [-10.8, 6.4, 3.9, 'morning', W({ c: .45, wet: .9, sun: 1.05 }), 9],
  [-20.4, 3, 4.6, 'after', W({ g: .3, c: .7, sun: .6, wet: .7, aut: .9, fl: .6 }), 10],
  [-7, -2.2, 4.4, 'dusk', W({ c: .15 }), 11],
  [4, -3.4, 5.0, 'dusk', W({ c: .25 }), 11],
  [2, -10.4, 5.0, 'dusk', W({ c: .35 }), 11],
  [15.4, -8.2, 4.2, 'night', W({ c: .2, wet: .3, near: 13, far: 28 }), 12],
  [21, -18.4, 5.2, 'dawn', W({ c: .2, sun: 1.1 }), 13],
  [22.6, -27.6, 4.4, 'after', W({ g: .42, c: .9, sun: .4, wet: .9 }), 14],
  [12.6, -28.6, 3.8, 'morning', W({ c: .2, blo: 1, fp: .5 }), 15],
  [2, -29.8, 5.6, 'noon', W({ c: .28, sun: 1.05 }), 16],
  [-8.6, -16.4, 5.2, 'after', W({ g: .5, c: 1, sun: .25, wet: 1, fr: 1, near: 11, far: 25 }), 17],
  [-16, -9.4, 4.4, 'night', W({ g: .1, c: .3, wet: .3, near: 11, far: 25 }), 18],
  [-23.6, -14.8, 4.6, 'night', W({ c: .15, wet: .35, near: 11, far: 25 }), 18],
  [2.6, -19.8, 4.4, 'after', W({ c: .3, blo: .55, sun: 1.05 }), 19],
  [-14.4, -29.8, 4.6, 'morning', W({ c: .3, blo: .8, fp: .3 }), 20],
  [-24, -23, 4.6, 'dusk', W({ c: .5, aut: 1, fl: .5 }), 21],
  [-15.6, -39.6, 4.8, 'dawn', W({ g: .35, c: .4, near: 9, far: 24, sun: .6, aut: .8, fl: .25 }), 22],
  [-4.4, -39.6, 4.3, 'eve', W({ c: .3, snow: .45, fs: .2 }), 23],
  [4.6, -39.6, 4.0, 'night', W({ c: .1, snow: .9, fs: .3 }), 24],
  [14, -39.4, 5.0, 'dawn', W({ c: .3, sun: 1 }), 25],
];
const col = s => { const q = new T.Color(s); return [q.r, q.g, q.b]; }, KEYS = ['t', 'Z', 'M', 'H', 'G', 'sc', 'd', 's', 'h', 'star', 'moon', 'orb', 'n', 'c', 'near', 'far', 'wet', 'snow', 'aut', 'blo', 'fs', 'fr', 'fl', 'fp'];
const LIST = CLIM.map(([x, z, r, tm, w]) => { const t = TIME[tm], grey = c => { const l = c[0] * .3 + c[1] * .59 + c[2] * .11; return c.map((v, i) => lerp(v, l * [.98, 1, 1.05][i], w.g)); }, dl = Math.hypot(...t.d); return { x, z, r, t: grey(t.t).map(v => v * (1 - w.g * .12)), Z: grey(col(t.Z)), M: grey(col(t.M)), H: grey(col(t.H)), G: col(t.G).map(v => v * (1 - w.g)), sc: grey(col(t.sc)), d: t.d.map(v => v / dl), s: t.s * w.sun * (1 - w.g * .5), h: t.h * (1 + w.g * .32), star: t.star * (1 - w.c * .7) * (1 - w.g), moon: t.body === 2 ? 1 : 0, orb: t.body < 2 ? t.body * (1 - w.g) : 0, n: t.n, c: w.c, near: w.near + (w.near < 12 ? 2.5 : 0), far: w.far + (w.far < 28 ? 4 : 0), wet: w.wet, snow: w.snow, aut: w.aut, blo: w.blo, fs: w.fs, fr: w.fr, fl: w.fl, fp: w.fp }; });
// 這一點上的天氣：附近幾區照距離混
export function clim(x, z) { const o = {}; let W = 0; for (const c of LIST) { const e = (dx(x - c.x) ** 2 + dz(z - c.z) ** 2) / (c.r * c.r), k = Math.exp(-e * 1.55); W += k; for (const n of KEYS) { const v = c[n]; if (typeof v === 'number') o[n] = (o[n] || 0) + v * k; else { const a = o[n] ||= [0, 0, 0]; a[0] += v[0] * k; a[1] += v[1] * k; a[2] += v[2] * k; } } } for (const n of KEYS) if (typeof o[n] === 'number') o[n] /= W; else for (let i = 0; i < 3; i++) o[n][i] /= W; return o; }

// 三張小圖：地上的光和夜、雪秋濕花、正在下什麼
export function climMaps(NX = 120, NZ = 133) { const mk = () => new Uint8Array(NX * NZ * 4), A = mk(), B = mk(), C = mk(), q = v => clamp(Math.round(v * 255), 0, 255); const L = LIST.map(c => [c.x, c.z, 1.55 / (c.r * c.r), c.t[0] / 2, c.t[1] / 2, c.t[2] / 2, c.n, c.snow, c.aut, c.wet, c.blo, c.fs, c.fr, c.fl, c.fp]), o = new Float64Array(15), f = v => clamp((v - .1) * 1.12, 0, 1); for (let j = 0, i = 0; j < NZ; j++) { const E = L.map(c => dz(Z0 + (j + .5) / NZ * PZ - c[1]) ** 2); for (let k = 0; k < NX; k++, i += 4) { const x = X0 + (k + .5) / NX * PX; let W = 0; o.fill(0); for (let m = 0; m < L.length; m++) { const c = L[m], w = Math.exp(-(dx(x - c[0]) ** 2 + E[m]) * c[2]); W += w; for (let n = 3; n < 15; n++) o[n] += c[n] * w; } for (let n = 0; n < 4; n++) { A[i + n] = q(o[3 + n] / W); B[i + n] = q(o[7 + n] / W); C[i + n] = q(f(o[11 + n] / W)); } } } return [A, B, C].map(d => { const t = new T.DataTexture(d, NX, NZ, T.RGBAFormat); t.wrapS = t.wrapT = T.RepeatWrapping; t.minFilter = t.magFilter = T.LinearFilter; t.needsUpdate = true; return t; }); }
// 給材質用的一組：land-kit 的 tinted 看到 realm.c 才會用
export function climRealm() { const [a, b, c] = climMaps(); return { cT: { value: a }, cS: { value: b }, cF: { value: c }, cP: { value: new T.Vector4(1 / PX, 1 / PZ, -X0 / PX, -Z0 / PZ) }, cE: { value: new T.Vector4(0, -99, 0, 0) }, cQ: { value: new T.Vector4(0, 0, 0, 0) }, cW: { value: 0 } }; }

// 天：天頂到地平線、雲、星星、月亮或夕陽。地平線放低一點，鏡頭往下看也看得到一條天
const CLOUD = `float ch(vec2 p){p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+1.),f.x),f.y);}float cf(vec2 p){return cn(p)*.5+cn(p*2.1+3.1)*.27+cn(p*4.3+1.7)*.15+cn(p*8.9)*.08;}`;
export const LO = .15, HZ = `vec3 hzS(vec3 p){vec3 e=normalize(p-cameraPosition);return skyC(vec3(e.x,abs(e.y+${LO})*.7,e.z));}`; // 地平線放低：霧和天用同一條線，接得起來
export class Sky {
  constructor(scene, R, C) {
    this.R = R; this.C = C; this.now = null; const u = this.u = { ...R.a, t: { value: 0 }, k: { value: new T.Vector4(0, 0, 0, 0) }, lo: { value: LO }, off: { value: new T.Vector2() } };
    const m = new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, depthTest: false, uniforms: u, vertexShader: 'varying vec3 v;void main(){v=position;gl_Position=projectionMatrix*vec4(mat3(viewMatrix)*position,1.);}', fragmentShader: `${SKYC}${CLOUD}uniform float t,lo;uniform vec4 k;uniform vec2 off;varying vec3 v;void main(){vec3 d=normalize(v);float y=d.y+lo;vec3 c=skyC(vec3(d.x,abs(y)*.7,d.z));if(y>0.){float a=atan(d.x,-d.z);vec2 p=vec2(a*6.5+off.x,y*17.+off.y);float w=smoothstep(.004,.05,y);
float n=cf(p*vec2(1.,1.5)+t*.006),q=smoothstep(.60-k.x*.40,.84-k.x*.36,n)*w;float s2=smoothstep(.60-k.x*.40,.84-k.x*.36,cf(p*vec2(1.,1.5)+vec2(.12,.2)+t*.006));vec3 cl=mix(mix(sH,vec3(1.),.35)+sG*.12,sM*.86,s2*.8);
if(k.y>.01){vec2 g=vec2(a*62.,y*62.),i=floor(g),f=fract(g)-.5;float r=ch(i+3.7);vec2 o=vec2(ch(i+1.3),ch(i+8.1))-.5;float st=smoothstep(.09*(.4+r),.0,length(f-o*.7))*step(.62,r)*(.55+.45*sin(t*(1.+r*2.)+r*40.));c+=vec3(.95,.97,1.)*st*k.y*w*(1.-q);}
if(k.z>.01){vec2 m2=vec2(a+.13,(y-.088));float l=length(m2);float disc=smoothstep(.034,.031,l);float cr=.86+.14*cn(m2*60.+4.);c=mix(c,vec3(1.,.97,.88)*cr,disc*k.z);c+=vec3(.62,.70,.92)*k.z*(exp(-l*13.)*.34);}
if(k.w>.01){vec2 m2=vec2(a+.2,(y-.045));float l=length(m2);c=mix(c,vec3(1.,.88,.62),smoothstep(.062,.055,l)*k.w*.92);c+=sG*k.w*exp(-l*7.)*.5;}
c=mix(c,cl,q*.82);}gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}`.replace(/\n#include/g, '\n#include') }); m.userData.mine = true; const g = new T.SphereGeometry(1, 40, 24), e = this.dome = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = -100; scene.add(e); this.fall(scene);
  }
  // 雪、雨、葉子、花瓣、螢火蟲：同一批小片，繞著鏡頭前面那一塊，落在哪一區就變成那一區的
  fall(scene) {
    const N = 640, g = new T.InstancedBufferGeometry(), P = [-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0]; g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setIndex([0, 1, 2, 0, 2, 3]); const s = new Float32Array(N * 4); for (let i = 0; i < N * 4; i++) s[i] = rnd(i * 1.37 + .5); g.setAttribute('sd', new T.InstancedBufferAttribute(s, 4)); g.instanceCount = N;
    const c = this.C, u = this.f = { t: { value: 0 }, c: { value: new T.Vector3() }, cF: c.cF, cT: c.cT, cP: c.cP };
    const m = new T.ShaderMaterial({ transparent: true, depthWrite: false, side: T.DoubleSide, uniforms: u, vertexShader: `attribute vec4 sd;uniform float t;uniform vec3 c;uniform sampler2D cF,cT;uniform vec4 cP;varying vec2 q;varying vec4 v;varying float a;
void main(){q=position.xy;vec3 B=vec3(17.,8.5,20.);vec4 S=fract(sd*vec4(7.13,3.77,5.31,9.7)+sd.yzwx);vec2 p0=(sd.xz-.5)*B.xz;vec2 w0=c.xz+mod(p0-c.xz+B.xz*.5,B.xz)-B.xz*.5;vec2 uv=w0*cP.xy+cP.zw;vec4 f=textureLod(cF,uv,0.),l=textureLod(cT,uv,0.);float r=S.x,k=0.;float e1=f.x*.95,e2=e1+f.y*.95,e3=e2+f.z*.11,e4=e3+f.w*.13,e5=e4+smoothstep(.75,1.,l.a)*.05;float n=e5;r*=max(1.,n);
if(r<e1)k=1.;else if(r<e2)k=2.;else if(r<e3)k=3.;else if(r<e4)k=4.;else if(r<e5)k=5.;if(k<.5){gl_Position=vec4(2.,2.,2.,1.);return;}
float sp=k<1.5?.75+S.y*.5:k<2.5?9.+S.y*3.:k<4.5?.42+S.y*.3:0.;float h=mod(sd.y*B.y-t*sp,B.y);vec3 p=vec3(w0.x,h,w0.y);float sw=t*(.7+S.z)+S.w*6.28;
if(k<1.5){p.x+=sin(sw)*.22;p.z+=cos(sw*.8)*.18;}else if(k<2.5){p.x-=(B.y-h)*.05;}else if(k<4.5){p.x+=sin(sw)*.5+mod(t*.35*(k<3.5?1.:.4),1.)*0.;p.z+=cos(sw*.7)*.3;}else{p.y=.35+S.y*1.5+sin(sw)*.2;p.x+=sin(sw*.6)*.6;p.z+=cos(sw*.5)*.6;}
vec4 mv=viewMatrix*vec4(p,1.);vec2 s=k<1.5?vec2(.02+S.y*.018):k<2.5?vec2(.0045,.13):k<3.5?vec2(.045+S.y*.03):k<4.5?vec2(.026+S.y*.014):vec2(.09);vec2 o=position.xy*s;
if(k>2.5&&k<4.5){float A=sw*1.7,C=t*2.2*(.6+S.y)+S.w*9.;o=vec2(o.x*cos(A)-o.y*sin(A),(o.x*sin(A)+o.y*cos(A))*(.35+.65*abs(cos(C))));}if(k>1.5&&k<2.5)o.x+=position.y*.006;mv.xy+=o;gl_Position=projectionMatrix*mv;
vec3 L=l.rgb*2.;vec3 K=k<1.5?vec3(1.)*mix(L,vec3(1.),.5):k<2.5?vec3(.80,.86,.92)*mix(L,vec3(1.),.3):k<3.5?mix(vec3(.72,.22,.08),vec3(.86,.55,.14),S.z)*L:k<4.5?mix(vec3(.98,.78,.84),vec3(1.,.92,.94),S.z)*L:vec3(.95,.95,.45);v=vec4(K,k);
float ed=smoothstep(.5,.40,abs(p0.x*0.+(w0.x-c.x)/B.x))*smoothstep(.5,.40,abs((w0.y-c.z)/B.z));a=ed*smoothstep(0.,.25,h+step(4.5,k))*smoothstep(B.y,B.y-1.,h)*(k<1.5?.9:k<2.5?.42:k<4.5?.96:.5+.5*sin(t*1.7+S.w*20.));}`,
      fragmentShader: `varying vec2 q;varying vec4 v;varying float a;void main(){float l=length(q),k=v.w,A=a;if(k<1.5)A*=smoothstep(1.,.35,l);else if(k<2.5)A*=smoothstep(1.,.2,abs(q.x))*smoothstep(1.,.3,abs(q.y));else if(k<3.5)A*=smoothstep(1.,.92,length(q*vec2(1.7,1.))+.25*q.y*q.y);else if(k<4.5)A*=smoothstep(1.,.9,length(q*vec2(1.35,1.)));else A*=pow(max(0.,1.-l),2.2)*1.3;if(A<.02)discard;gl_FragColor=vec4(v.rgb,A);
#include <colorspace_fragment>
}` }); m.userData.mine = true; const e = this.bits = new T.Mesh(g, m); e.frustumCulled = false; e.renderOrder = 6; scene.add(e);
  }
  // 每一格：走到哪裡，天慢慢換過去
  step(dt, x, z, t) {
    const c = clim(x, z), n = this.now ||= c, k = dt ? 1 - Math.exp(-1.3 * dt) : 1; if (n !== c) for (const q of KEYS) if (typeof n[q] === 'number') n[q] += (c[q] - n[q]) * k; else for (let i = 0; i < 3; i++) n[q][i] += (c[q][i] - n[q][i]) * k;
    const a = this.R.a; for (const [u, q] of [['sZ', 'Z'], ['sM', 'M'], ['sH', 'H'], ['sG', 'G']]) a[u].value.set(...n[q]); a.hP.value.z = n.near; a.hP.value.w = n.far; const L = n.M; a.sp.value.set(L[0] * 1.1, L[1] * 1.1, L[2] * 1.1); this.u.t.value = t; this.u.k.value.set(n.c, n.star, n.moon, n.orb); this.u.off.value.set(x * .02, 0); this.f.t.value = t % 4096; this.f.c.value.set(x, 0, z); return n;
  }
}
