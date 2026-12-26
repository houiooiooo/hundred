// 百千的書｜捏東西的工具：材質（每一塊地有自己的時間）、一千個名字的貓、人、動物。
import * as T from '../vendor/three.js';
import { Kit as K0 } from './kit.js';
import { air, HAZE } from './land-sky.js';

// 這個世界東西多，小零件用粗一點的形狀，手機才跑得順
const G0 = new Map(), geo = (k, f) => { if (!G0.has(k)) G0.set(k, f()); return G0.get(k); };
const tq = new T.Color(); export class Kit extends K0 {
  add(g0, color, o = {}) { let t = o.m || 0; if (typeof color === 'string' && color[1] === ':') { t = TY[color[0]] || 0; color = color.slice(2); } super.add(g0, color, o); const L = this[o.layer || 'solid'], g = L[L.length - 1], src = g0.index ? g0.toNonIndexed() : g0, p = src.attributes.position, n = p.count, a = new Float32Array(n * 4), sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1; g0.boundingBox || g0.computeBoundingBox(); const b = g0.boundingBox, d = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz], q = d[1] > d[0] && d[1] >= d[2] ? 1 : d[2] > d[0] ? 2 : 0, sd = L.length * 1.37 % 11; for (let i = 0; i < n; i++) { const v = [p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz]; if (t === 6) { const l = v[q]; v[q] = v[0]; v[0] = l; a.set([v[0] + sd, v[1] + sd, v[2], t], i * 4); } else a.set([v[0] + (t === 8 ? 0 : sd), v[1] + (t === 8 ? 0 : sd), v[2], t], i * 4); } g.setAttribute('dt', new T.BufferAttribute(a, 4)); return this; }
  box(w, h, d, c, o = {}) { const r = Math.min(o.r ?? .06, w / 2, h / 2, d / 2) * .999; return this.add(geo(`b${w},${h},${d},${r}`, () => r < .024 ? new T.BoxGeometry(w, h, d) : new T.RoundedBoxGeometry(w, h, d, 1, r)), c, o); }
  sph(r, c, o = {}) { const [a, b] = Kit.low ? r < .02 ? [5, 4] : r < .075 ? [8, 5] : [12, 8] : r < .028 ? [8, 6] : r < .075 ? [12, 8] : [18, 12]; return this.add(geo(`s${r}${Kit.low ? 'l' : ''}`, () => new T.SphereGeometry(r, a, b)), c, o); }
  cyl(a, b, h, c, o = {}) { const r = Math.max(a, b); const n = o.n || (r < .035 ? 7 : r < .13 ? 12 : r < .5 ? 20 : 28); return super.cyl(a, b, h, c, { ...o, n: Kit.low ? Math.max(r < .012 ? 4 : 6, Math.round(n * .65)) : n }); }
  cap(r, h, c, o = {}) { return this.add(geo(`k${r},${h}`, () => new T.CapsuleGeometry(r, h, r < .035 ? 2 : 4, r < .035 ? 7 : 11)), c, o); }
  tor(r, t, c, o = {}) { return this.add(geo(`t${r},${t},${o.arc || 0}`, () => new T.TorusGeometry(r, t, r < .15 ? 6 : 8, r < .15 ? 14 : 26, o.arc || Math.PI * 2)), c, o); }
}

export const clamp = (v, a, b) => Math.max(a, Math.min(b, v)), lerp = (a, b, t) => a + (b - a) * t, damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), smooth = (a, b, x) => { x = clamp((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, TAU = Math.PI * 2;
export const rnd = s => { const q = Math.sin(s * 127.1 + 3.7) * 43758.5453; return q - Math.floor(q); }, R = Math.random, pick = a => a[Math.floor(R() * a.length)], span = (a, b) => a + R() * (b - a), chance = p => R() < p;

// ── 材質：整張地圖是夜裡，每塊地的深淺不同；亮的地方是有光照著 ──
const N = 16; export const zones = { p: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, 1, 0)) }, c: { value: Array.from({ length: N }, () => new T.Vector3(1, 1, 1)) }, b: { value: new T.Vector3(1, .92, .86) } };
export function zoneAt(x, z, out) { const B = zones.b.value; let w = 1, r = B.x, g = B.y, b = B.z; zones.p.value.forEach((p, i) => { const k = p.w * Math.exp(-((x - p.x) ** 2 + (z - p.y) ** 2) / (p.z * p.z)), c = zones.c.value[i]; r += c.x * k; g += c.y * k; b += c.z * k; w += k; }); return out.setRGB(r / w, g / w, b / w, T.LinearSRGBColorSpace); }
export const mine = m => { m.userData.mine = true; return m; };
const ZONE = `uniform vec4 zP[${N}];uniform vec3 zC[${N}],zB;vec3 zone(vec2 p){vec3 c=zB;float w=1.;for(int i=0;i<${N};i++){vec2 d=p-zP[i].xy;float k=zP[i].w*exp(-dot(d,d)/(zP[i].z*zP[i].z));c+=zC[i]*k;w+=k;}return c/w;}`;
// 每一盞光：[x,y,z,多遠]、顏色。前兩盞會動：0 跟著貓，1 照著你剛剛碰的東西
export const NL = 16, lamps = { lP: { value: Array.from({ length: NL }, () => new T.Vector4(0, -99, 0, 1)) }, lC: { value: Array.from({ length: NL }, () => new T.Vector3()) }, amb: { value: 1 }, sat: { value: .8 } };
// 同一套模型兩個地方用：島上一套光，首頁道路另一套
export const realm = { z: zones, l: lamps, a: air }; export function realmNew() { return { z: { p: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, 1, 0)) }, c: { value: Array.from({ length: N }, () => new T.Vector3(1, 1, 1)) }, b: { value: new T.Vector3(1, 1, 1) } }, l: { lP: { value: Array.from({ length: 16 }, () => new T.Vector4(0, -99, 0, 1)) }, lC: { value: Array.from({ length: 16 }, () => new T.Vector3()) }, amb: { value: 1 }, sat: { value: .9 } }, a: Object.fromEntries(Object.entries(air).map(([k, u]) => [k, { value: u.value.clone?.() ?? u.value }])), M: null }; }
export function inside(R, fn) { const o = { ...realm }, m = { ...M }; Object.assign(realm, { z: R.z, l: R.l, a: R.a }); if (R.M) Object.assign(M, R.M); try { return fn(); } finally { R.M = { ...M }; Object.assign(realm, o); Object.assign(M, m); } }
const LAMP = `uniform vec4 lP[${NL}];uniform vec3 lC[${NL}];uniform float amb,sat;uniform vec3 sp;vec3 gSp;vec3 lampAt(vec3 p,vec3 n,vec3 e,float gl){vec3 s=vec3(0.);gSp=vec3(0.);for(int i=0;i<${NL};i++){vec3 d=lP[i].xyz-p;float q=dot(d,d)/(lP[i].w*lP[i].w),k=max(0.,1.-q);if(k<=0.)continue;d=normalize(d);vec3 c=lC[i]*k*k/(1.+q*7.);s+=c*(.2+.8*max(0.,dot(n,d)));if(gl>.01)gSp+=c*gl*pow(max(0.,dot(n,normalize(d+e))),mix(12.,90.,gl));}return s;}`;
// ── 質地：近看才看得到的那一層。木紋、水泥、布、毛、鏽、烤漆，全部用算的，不用貼圖
export const TY = { '-': 0, f: 1, h: 2, g: 3, u: 4, m: 5, w: 6, s: 7, b: 8, l: 9, r: 10, k: 11, c: 12, a: 13, q: 14 }; // 素 布 髮 烤漆 毛 金屬 木 石 磚 葉 皮革 皮膚 瓷 柏油 象皮
const FINE = `varying vec4 vDt;float hh(vec3 p){p=fract(p*vec3(.1031,.11369,.13787));p+=dot(p,p.yzx+19.19);return fract((p.x+p.y)*p.z);}float vn(vec3 p){vec3 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(mix(hh(i),hh(i+vec3(1,0,0)),f.x),mix(hh(i+vec3(0,1,0)),hh(i+vec3(1,1,0)),f.x),f.y),mix(mix(hh(i+vec3(0,0,1)),hh(i+vec3(1,0,1)),f.x),mix(hh(i+vec3(0,1,1)),hh(i+vec3(1,1,1)),f.x),f.y),f.z);}
float fd(vec3 q){vec3 w=fwidth(q);return 1.-smoothstep(.35,1.1,max(w.x,max(w.y,w.z)));}float vf(vec3 q){float k=fd(q);return k>.01?mix(.5,vn(q),k):.5;}
void fine(vec3 p,float ty,inout vec3 c,out float h,out float gl){h=0.;gl=0.;int t=int(ty+.5);float n=vf(p*3.1),m=vf(p*17.);
if(t==0){c*=.9+.2*n;c*=.94+.12*m;}
else if(t==1){vec3 q=p*vec3(420.,420.,420.);float k=fd(q);float w=sin(q.x+q.z)*sin(q.y);c*=.86+.16*n+.12*m;c*=1.+w*.09*k;h=w*.0003*k+vf(p*60.)*.0009;}
else if(t==2){float s=vf(vec3(p.x*230.,p.y*18.,p.z*230.));c*=.62+.7*s;h=s*.0016;gl=.16*s;}
else if(t==3){float d=vf(p*7.+3.);c*=.9+.16*n;float ch=smoothstep(.66,.8,vf(p*13.)*.62+d*.5-.08)*smoothstep(.4,.62,m);c=mix(c,vec3(.10,.075,.06),ch*.6);h=-ch*.0012;gl=.62*(1.-ch)*(.7+.5*m);}
else if(t==4){float s=vf(vec3(p.x*330.,p.y*150.,p.z*95.)),u=vf(vec3(p.x*120.,p.y*70.,p.z*34.));c*=.72+.36*s+.22*u;h=s*.0011+u*.0009;}
else if(t==5){float r=smoothstep(.60,.80,vf(p*5.)*.66+vf(p*23.)*.4);float s=vf(p*vec3(300.,12.,300.));c*=.84+.3*s;c=mix(c,vec3(.20,.085,.035)*(.6+.8*m),r*.62);gl=.75*(1.-r);h=r*.001*m;}
else if(t==6){float g=vn(vec3(p.x*1.1,p.y*13.,p.z*13.)),r=fract(g*5.+p.x*.4),s=vf(vec3(p.x*9.,p.y*190.,p.z*190.));float l=smoothstep(0.,.25,r)*smoothstep(1.,.7,r);c*=.62+.34*l+.28*s;h=(l*.4+s)*.0012;gl=.07;}
else if(t==7){float a=vf(p*1.3+7.),s=vf(p*64.),st=smoothstep(.45,.8,vf(vec3(p.x*2.3,p.y*.5,p.z*2.3)));c*=.76+.3*a+.16*s;c*=1.-st*.24;float ck=abs(vf(p*2.1)-.5);ck=1.-smoothstep(0.,.012,ck);c*=1.-.35*ck*step(.52,a);h=s*.0026+m*.003-ck*.004*step(.52,a);}
else if(t==8){vec2 q=vec2(abs(p.x)>abs(p.z)?p.z:p.x,p.y);q=vec2(p.x+p.z,p.y)*vec2(4.6,13.);float r=floor(q.y);q.x+=mod(r,2.)*.5;vec2 f=fract(q);float j=smoothstep(0.,.05,f.x)*smoothstep(1.,.95,f.x)*smoothstep(0.,.12,f.y)*smoothstep(1.,.88,f.y);c*=mix(.42,.78+.4*vn(vec3(floor(q.x),r,3.)),j)*(.85+.3*m);h=j*.006+m*.002;}
else if(t==9){float s=vf(p*31.),v=vf(p*vec3(140.,140.,140.));c*=.62+.5*n+.3*s*.6;c*=.86+.28*v;h=s*.004+v*.0012;gl=.05;}
else if(t==10){float s=vf(p*70.);float w=smoothstep(.44,.5,vf(p*vec3(11.,17.,13.)));c*=.78+.24*n+.16*s;h=s*.0014+w*.0015;gl=.3*(.6+.6*n);}
else if(t==11){c*=.93+.1*n+.06*m;h=vf(p*150.)*.0003;gl=.1;}
else if(t==12){c*=.94+.08*n;gl=.85;}
else if(t==14){vec3 q=p+(vf(p*13.)-.5)*.03,z=vec3(1.);if(p.y<.76){float u=max(smoothstep(.86,.92,p.z),smoothstep(.42,.3,p.y)*.6)*smoothstep(.76,.62,p.y);z=mix(z,vec3(.42,1.7,.42),u);}float a=abs(vf(q*z*31.)-.5),b=abs(vf(q*z*vec3(64.,56.,64.)+7.)-.5),e=abs(vf(q*z*vec3(128.,112.,128.)+3.)-.5),k=(1.-smoothstep(0.,.055,a))*.36+(1.-smoothstep(0.,.1,b))*.42+(1.-smoothstep(0.,.15,e))*.34;c*=1.1-.36*k;c*=.93+.14*n;h=-k*.0062+vf(p*230.)*.0012;gl=.05;}
else if(t==13){float s=vf(p*46.),w=smoothstep(.40,.66,vf(p*.55+vec3(3.,0.,9.))*.65+vf(p*2.3)*.4);c*=.72+.5*s*.8;c*=mix(1.,.5,w);h=s*.004*(1.-w);gl=mix(.1,.95,w);h+=w*vf(p*7.)*.004;}
}`;
export function tinted(m, more, key = '', det = 'vec4(position,0.)') { // det：質地用哪個座標、哪一種
  const R = { ...realm }; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { zP: R.z.p, zC: R.z.c, zB: R.z.b }, R.l, R.a);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp,vZ,vNw;varying vec4 vDt;${det.includes('dt') ? 'attribute vec4 dt;' : ''}${det.includes('ty') ? 'attribute float ty;' : ''}${ZONE}`).replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nvWp=(modelMatrix*wq).xyz;vNw=mat3(modelMatrix)*wn;vZ=zone(vWp.xz);vDt=${det};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp,vZ,vNw;${LAMP}${FINE}${HAZE}float gH,gG;vec3 gN;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfine(vDt.xyz,vDt.w,diffuseColor.rgb,gH,gG);{float g0=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(g0),diffuseColor.rgb,sat);}')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{gN=normalize(vNw)*(gl_FrontFacing?1.:-1.);vec3 dx=dFdx(vWp),dy=dFdy(vWp);float hx=dFdx(gH),hy=dFdy(gH);vec3 r1=cross(dy,gN),r2=cross(gN,dx);float de=dot(dx,r1);gN=normalize(abs(de)*gN-sign(de)*(hx*r1+hy*r2)*1.6);normal=normalize((viewMatrix*vec4(gN,0.)).xyz);}')
      .replace('#include <opaque_fragment>', `outgoingLight*=amb*vZ;vec3 ey=normalize(cameraPosition-vWp);outgoingLight+=diffuseColor.rgb*lampAt(vWp,gN,ey,gG);outgoingLight+=gSp*.8;if(gG>.02)outgoingLight+=sp*amb*vZ*gG*pow(max(0.,dot(gN,normalize(vec3(-.12,.42,-.9)+ey))),mix(14.,150.,gG))*.42;{float hz=hazeF(vWp);if(hz>.001)outgoingLight=mix(outgoingLight,hazeC(vWp),hz);}\n#include <opaque_fragment>`); more?.(s);
  }; m.customProgramCacheKey = () => 'night' + key + det; return mine(m);
}
export function hazy(m, k = .94) { const R = { ...realm }; m.onBeforeCompile = s => { Object.assign(s.uniforms, R.a); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wQ;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nwQ=(modelMatrix*q).xyz;}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wQ;${HAZE}`).replace('#include <opaque_fragment>', `{float hz=hazeF(wQ)*${k.toFixed(2)};outgoingLight=mix(outgoingLight,hazeC(wQ),hz);}\n#include <opaque_fragment>`); }; m.customProgramCacheKey = () => 'hazy' + k; return m; }
export const M = {};
export function materials() { M.solid = tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, 'kit', 'dt'); M.skin = tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, 'skin', 'vec4(position,ty)'); M.glass = tinted(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false }), null, 'kit', 'dt'); M.glow = hazy(mine(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); M.metal = tinted(new T.MeshLambertMaterial({ color: '#9aa2a8' })); }
export function mesh(k, shadow = true) { const P = k.build(), g = new T.Group(); for (const n of ['solid', 'glass', 'glow']) if (P[n]) { const m = new T.Mesh(P[n], M[n]); m.castShadow = shadow && n === 'solid'; m.receiveShadow = n === 'solid'; if (n === 'glass') m.renderOrder = 2; g.add(m); } return g; }
export const make = (f, shadow) => { const k = new Kit(); f(k); return mesh(k, shadow); };
export const joint = (up, f, x = 0, y = 0, z = 0, shadow = true) => { const g = make(f, shadow); g.position.set(x, y, z); up.add(g); return g; };
export function word(draw, w = 512, h = 256) { const c = document.createElement('canvas'); c.width = w; c.height = h; draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export const sign = (t, w, h, o = {}) => { const px = Math.round(w / h * 160), m = mine(new T.MeshBasicMaterial({ map: word((c, W, H) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); } c.fillStyle = o.fg || '#23201d'; c.font = `${o.b || 600} ${H * (o.k || .56)}px "Noto Serif TC","Noto Serif CJK TC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H * .54); }, px, 160), transparent: !o.bg, side: T.DoubleSide })); return new T.Mesh(new T.PlaneGeometry(w, h), m); };
const halo = (() => { let t; return () => t ||= word((c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.62)'); q.addColorStop(.5, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }, 128, 128); })();
export function glow(c, s, a = .8) { const q = new T.Sprite(mine(new T.SpriteMaterial({ map: halo(), color: c, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); q.scale.setScalar(s); q.userData.air = true; return q; }
export function pool(c, s, a = .5) { const q = new T.Mesh(new T.PlaneGeometry(1, 1), mine(new T.MeshBasicMaterial({ map: halo(), color: c, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); q.rotation.x = -Math.PI / 2; q.scale.setScalar(s); q.userData.air = true; return q; } // 地上的光
