// 百千的書｜捏東西的工具：材質（每一塊地有自己的時間）、一千個名字的貓、人、動物。
import * as T from '../vendor/three.js';
import { Kit as K0, slow, atonce } from './kit.js';
import { air, HAZE } from './land-sky.js';

// 這個世界東西多，小零件用粗一點的形狀，手機才跑得順
const G0 = new Map(), geo = (k, f) => { if (slow.job && !G0.has(k)) return { key: 'L' + k, make: f }; if (!G0.has(k)) G0.set(k, f()); return G0.get(k); };
const tq = new T.Color(); export class Kit extends K0 {
  add(g0, color, o = {}) { let t = o.m || 0; if (typeof color === 'string' && color[1] === ':') { t = TY[color[0]] || 0; color = color.slice(2); } if (slow.job) { this[o.layer || 'solid'].push({ g: g0, c: color, o, b: this.base, dt: { t } }); return this; } super.add(g0, color, o); const L = this[o.layer || 'solid'], g = L[L.length - 1], src = g0.index ? g0.toNonIndexed() : g0, p = src.attributes.position, n = p.count, a = new Float32Array(n * 4), sx = o.sx ?? o.s ?? 1, sy = o.sy ?? o.s ?? 1, sz = o.sz ?? o.s ?? 1; g0.boundingBox || g0.computeBoundingBox(); const b = g0.boundingBox, d = [(b.max.x - b.min.x) * sx, (b.max.y - b.min.y) * sy, (b.max.z - b.min.z) * sz], q = d[1] > d[0] && d[1] >= d[2] ? 1 : d[2] > d[0] ? 2 : 0, sd = L.length * 1.37 % 11; for (let i = 0; i < n; i++) { const v = [p.getX(i) * sx, p.getY(i) * sy, p.getZ(i) * sz]; if (t === 6) { const l = v[q]; v[q] = v[0]; v[0] = l; a.set([v[0] + sd, v[1] + sd, v[2], t], i * 4); } else a.set([v[0] + (t === 8 ? 0 : sd), v[1] + (t === 8 ? 0 : sd), v[2], t], i * 4); } g.setAttribute('dt', new T.BufferAttribute(a, 4)); return this; }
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
export const realm = { z: zones, l: lamps, a: air, c: null }; export function realmNew() { return { z: { p: { value: Array.from({ length: N }, () => new T.Vector4(0, 0, 1, 0)) }, c: { value: Array.from({ length: N }, () => new T.Vector3(1, 1, 1)) }, b: { value: new T.Vector3(1, 1, 1) } }, l: { lP: { value: Array.from({ length: 16 }, () => new T.Vector4(0, -99, 0, 1)) }, lC: { value: Array.from({ length: 16 }, () => new T.Vector3()) }, amb: { value: 1 }, sat: { value: .9 } }, a: Object.fromEntries(Object.entries(air).map(([k, u]) => [k, { value: u.value.clone?.() ?? u.value }])), M: null }; }
export function inside(R, fn) { const o = { ...realm }, m = { ...M }; Object.assign(realm, { z: R.z, l: R.l, a: R.a, c: R.c || null }); if (R.M) Object.assign(M, R.M); try { return fn(); } finally { R.M = { ...M }; Object.assign(realm, o); Object.assign(M, m); } }
const LAMP = `uniform vec4 lP[${NL}];uniform vec3 lC[${NL}];uniform float amb,sat;uniform vec3 sp;vec3 gSp;vec3 lampAt(vec3 p,vec3 n,vec3 e,float gl){vec3 s=vec3(0.);gSp=vec3(0.);for(int i=0;i<${NL};i++){vec3 d=lP[i].xyz-p;float q=dot(d,d)/(lP[i].w*lP[i].w),k=max(0.,1.-q);if(k<=0.)continue;d=normalize(d);vec3 c=lC[i]*k*k/(1.+q*7.);s+=c*(.2+.8*max(0.,dot(n,d)));if(gl>.01)gSp+=c*gl*pow(max(0.,dot(n,normalize(d+e))),mix(12.,90.,gl));}return s;}`;
// ── 質地：近看才看得到的那一層。木紋、水泥、布、毛、鏽、烤漆，全部用算的，不用貼圖
export const TY = { '-': 0, f: 1, h: 2, g: 3, u: 4, m: 5, w: 6, s: 7, b: 8, l: 9, r: 10, k: 11, c: 12, a: 13, q: 14, x: 15 }; // 素 布 髮 烤漆 毛 金屬 木 石 磚 葉 皮革 皮膚 瓷 柏油 象皮 碳纖維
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
else if(t==15){vec2 q=vec2(p.x-p.y*.35,p.z+p.y)*210.;vec2 w=fwidth(q);float k=1.-smoothstep(.4,1.2,max(w.x,w.y)),e=mod(floor(q.x)+floor(q.y),4.)<2.?1.:-1.;c*=1.+.42*e*k+.1*(n-.5);gl=.7+.2*e*k;}
else if(t==14){vec3 q=p+(vf(p*13.)-.5)*.03,z=vec3(1.);if(p.y<.76){float u=max(smoothstep(.86,.92,p.z),smoothstep(.42,.3,p.y)*.6)*smoothstep(.76,.62,p.y);z=mix(z,vec3(.42,1.7,.42),u);}float a=abs(vf(q*z*31.)-.5),b=abs(vf(q*z*vec3(64.,56.,64.)+7.)-.5),e=abs(vf(q*z*vec3(128.,112.,128.)+3.)-.5),k=(1.-smoothstep(0.,.055,a))*.36+(1.-smoothstep(0.,.1,b))*.42+(1.-smoothstep(0.,.15,e))*.34;c*=1.1-.36*k;c*=.93+.14*n;h=-k*.0062+vf(p*230.)*.0012;gl=.05;}
else if(t==15){vec3 q=p+(vf(p*9.)-.5)*.05;float a=abs(vf(q*vec3(16.,22.,16.))-.5),b=abs(vf(q*vec3(52.,60.,52.)+7.)-.5),k=(1.-smoothstep(0.,.05,a))*.22+(1.-smoothstep(0.,.12,b))*.16;c*=1.03-.2*k;c*=.93+.14*n+.04*m;h=-k*.0024+vf(p*150.)*.0003;gl=.09;}
else if(t==16){float s=vf(vec3(p.x*210.,p.y*210.,p.z*26.)),u=vf(vec3(p.x*90.,p.y*90.,p.z*15.));c*=.66+.42*s+.24*u;h=s*.0016+u*.0016;gl=.42*(.4+s);}
else if(t==13){float s=vf(p*46.),w=smoothstep(.40,.66,vf(p*.55+vec3(3.,0.,9.))*.65+vf(p*2.3)*.4);c*=.72+.5*s*.8;c*=mix(1.,.5,w);h=s*.004*(1.-w);gl=mix(.1,.95,w);h+=w*vf(p*7.)*.004;}
}`;
// 動物世界的季節（realm.c 有給才用）：照位置讀小圖，樹葉變色、積雪、濕地、開花；擋在鏡頭前面的東西變透
const CL_V = 'uniform sampler2D cT,cS;uniform vec4 cP;varying vec4 vE;varying float vNt;', CL_F = `varying vec4 vE;varying float vNt;uniform vec4 cE,cQ;uniform float cW;
void season(inout vec3 c,inout float gl,vec3 p,vec3 n,float up){float g=c.g-max(c.r,c.b),N=vn(p*vec3(1.3,1.3,1.3)+2.),q=vn(p*9.),L=dot(c,vec3(.3,.59,.11));float gr=smoothstep(.0,.07,g);
if(vE.y>.01){float k=clamp(vE.y*1.5-N*.7,0.,1.)*gr;vec3 a=mix(vec3(.62,.16,.05),vec3(.86,.50,.10),smoothstep(.25,.75,N*.7+q*.4));a=mix(a,vec3(.50,.34,.14),CLG*.62);c=mix(c,a*(.35+L*2.3),k*mix(1.,.72,CLG));}
if(vE.w>.01){float k=vE.w;c=mix(c,c*vec3(1.10,1.10,.86),k*gr*.6);
#ifdef CLGR
vec2 u=p.xz*7.,i=floor(u);float r=hh(vec3(i,2.)),m=smoothstep(.42,.7,vn(vec3(p.xz*.5,7.)));vec2 f=fract(u)-.5-(vec2(hh(vec3(i,5.)),hh(vec3(i,9.)))-.5)*.5;float d=smoothstep(.2,.13,length(f))*step(1.-.42*k*m,r)*smoothstep(.0,.03,g);c=mix(c,r>.985?vec3(.95,.72,.18):r>.93?vec3(.90,.52,.62):vec3(.95,.93,.90),d*.92);
#else
float d=smoothstep(.56,.74,vn(p*vec3(5.))+.28*k-.14)*CLLF;c=mix(c,mix(vec3(.93,.60,.68),vec3(.98,.86,.88),q),d*k*.9);
#endif
}
if(vE.z>.01){float w=smoothstep(.86-vE.z*.42,1.02-vE.z*.3,vn(vec3(p.xz*.62,3.))*.65+vn(vec3(p.xz*2.1,8.))*.36)*step(.5,CLG)*smoothstep(.9,1.,n.y)*(1.-.75*gr);c*=1.-.2*vE.z*(1.-w)*(.35+.65*up);c=mix(c,c*.55,w);gl=max(gl,.12*vE.z*up);gPd=w*smoothstep(.2,.6,vE.z);}
if(vE.x>.01){float s=smoothstep(.62,.95,vE.x*1.15+(up-.72)*.9+(N-.5)*.42+(q-.5)*.18)*smoothstep(.1,.5,up);c=mix(c,vec3(.80,.85,.92)*(.92+.1*q),s*.94);gl*=1.-s;}}`;
const hzS = s => { s.fragmentShader = s.fragmentShader.replace('hazeC(vWp)', 'hzS(vWp)').replace('hazeC(wQ)', 'hzS(wQ)').replace('vec3 hazeC(vec3 p)', 'vec3 hzS(vec3 p){vec3 e=normalize(p-cameraPosition);return skyC(vec3(e.x,abs(e.y+.15)*.7,e.z));}\nvec3 hazeC(vec3 p)'); }; // 動物世界的地平線放低一點，霧跟天接起來
const seasoned = (s, C, kind) => { // kind：0 東西、1 地、2 動物
  hzS(s);   Object.assign(s.uniforms, C); s.vertexShader = s.vertexShader.replace('varying vec3 vWp,vZ,vNw;', 'varying vec3 vWp,vZ,vNw;' + CL_V).replace('vZ=zone(vWp.xz);', `{vec2 cu=vWp.xz*cP.xy+cP.zw;vec4 k=textureLod(cT,cu,0.);vZ=k.rgb*2.;vNt=k.a;vE=textureLod(cS,cu,0.);${kind === 2 ? 'float l=dot(vZ,vec3(.33));vZ=mix(vZ,vec3(max(l,.62)),.34)*mix(1.,1.24,k.a);' : ''}}`);
  if (kind === 2) { s.fragmentShader = s.fragmentShader.replace('varying vec3 vWp,vZ,vNw;', 'varying vec3 vWp,vZ,vNw;varying vec4 vE;varying float vNt;').replace('outgoingLight*=amb*vZ;', 'outgoingLight*=amb*vZ;outgoingLight+=diffuseColor.rgb*vNt*vec3(.10,.14,.24)+vec3(.20,.28,.46)*vNt*pow(1.-max(dot(gN,normalize(cameraPosition-vWp)),0.),3.)*.5;'); return; }
  s.fragmentShader = s.fragmentShader.replace('float gH,gG;', `float gH,gG,gPd;\n#define CLG ${kind === 1 ? '1.' : '0.'}\n${kind === 1 ? '#define CLGR' : '#define CLLF step(8.5,vDt.w)*step(vDt.w,9.5)'}\n${CL_F}`).replace('fine(vDt.xyz,vDt.w,diffuseColor.rgb,gH,gG);', `gPd=0.;${kind === 1 ? '' : 'if(cQ.w>0.){vec3 A=cE.xyz-cameraPosition;float l=length(A);A/=l;vec3 q=vWp-cameraPosition;float h=dot(q,A);if(h<l-.9&&vWp.y>cE.y-.1){float r=length(q-A*h);float k=smoothstep(.75,1.7,r-.35*(1.-h/l));if(k<fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))))discard;}}'}fine(vDt.xyz,vDt.w,diffuseColor.rgb,gH,gG);season(diffuseColor.rgb,gG,vWp,normalize(vNw),${kind === 1 ? '1.' : 'normalize(vNw).y*(gl_FrontFacing?1.:-1.)'});`)
    .replace('outgoingLight*=amb*vZ;', `outgoingLight*=amb*vZ;if(gPd>.01){vec3 v=normalize(vWp-cameraPosition),rf=reflect(v,normalize(vec3((vn(vWp*vec3(3.,1.,3.)+cW*.4)-.5)*.07,1.,(vn(vWp*vec3(3.,1.,3.)+vec3(5.,cW*.3,2.))-.5)*.07)));float fr=.24+.76*pow(1.-max(-v.y,0.),4.);outgoingLight=mix(outgoingLight,skyC(vec3(rf.x,abs(rf.y),rf.z)),gPd*min(.72,fr+.12));}`); };
export function tinted(m, more, key = '', det = 'vec4(position,0.)') { // det：質地用哪個座標、哪一種
  const R = { ...realm }, cl = R.c ? key === 'ptch' ? 1 : key === 'skin' || key === 'cartdog' || key[0] === 'f' && key.includes('_') ? 2 : 0 : -1; m.onBeforeCompile = s => {
    Object.assign(s.uniforms, { zP: R.z.p, zC: R.z.c, zB: R.z.b }, R.l, R.a);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp,vZ,vNw;varying vec4 vDt;${det.includes('dt') ? 'attribute vec4 dt;' : ''}${det.includes('ty') ? 'attribute float ty;' : ''}${ZONE}`).replace('#include <project_vertex>', `#include <project_vertex>\nvec4 wq=vec4(transformed,1.);vec3 wn=objectNormal;\n#ifdef USE_INSTANCING\nwq=instanceMatrix*wq;wn=mat3(instanceMatrix)*wn;\n#endif\nvWp=(modelMatrix*wq).xyz;vNw=mat3(modelMatrix)*wn;vZ=zone(vWp.xz);vDt=${det};`);
    s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 vWp,vZ,vNw;${LAMP}${FINE}${HAZE}float gH,gG;vec3 gN;`)
      .replace('#include <color_fragment>', '#include <color_fragment>\nfine(vDt.xyz,vDt.w,diffuseColor.rgb,gH,gG);{float g0=dot(diffuseColor.rgb,vec3(.3,.59,.11));diffuseColor.rgb=mix(vec3(g0),diffuseColor.rgb,sat);}')
      .replace('#include <normal_fragment_maps>', '#include <normal_fragment_maps>\n{gN=normalize(vNw)*(gl_FrontFacing?1.:-1.);vec3 dx=dFdx(vWp),dy=dFdy(vWp);float hx=dFdx(gH),hy=dFdy(gH);vec3 r1=cross(dy,gN),r2=cross(gN,dx);float de=dot(dx,r1);gN=normalize(abs(de)*gN-sign(de)*(hx*r1+hy*r2)*1.6);normal=normalize((viewMatrix*vec4(gN,0.)).xyz);}')
      .replace('#include <opaque_fragment>', `outgoingLight*=amb*vZ;vec3 ey=normalize(cameraPosition-vWp);outgoingLight+=diffuseColor.rgb*lampAt(vWp,gN,ey,gG);outgoingLight+=gSp*.8;if(gG>.02)outgoingLight+=sp*amb*vZ*gG*pow(max(0.,dot(gN,normalize(vec3(-.12,.42,-.9)+ey))),mix(14.,150.,gG))*.42;{float hz=hazeF(vWp);if(hz>.001)outgoingLight=mix(outgoingLight,hazeC(vWp),hz);}\n#include <opaque_fragment>`); if (cl >= 0) seasoned(s, R.c, cl); more?.(s);
  }; m.customProgramCacheKey = () => 'night' + key + det + (cl < 0 ? '' : '~' + cl); return mine(m);
}
export function hazy(m, k = .94) { const R = { ...realm }; m.onBeforeCompile = s => { Object.assign(s.uniforms, R.a); s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nvarying vec3 wQ;').replace('#include <project_vertex>', '#include <project_vertex>\n{vec4 q=vec4(transformed,1.);\n#ifdef USE_INSTANCING\nq=instanceMatrix*q;\n#endif\nwQ=(modelMatrix*q).xyz;}'); s.fragmentShader = s.fragmentShader.replace('#include <common>', `#include <common>\nvarying vec3 wQ;${HAZE}`).replace('#include <opaque_fragment>', `{float hz=hazeF(wQ)*${k.toFixed(2)};outgoingLight=mix(outgoingLight,hazeC(wQ),hz);}\n#include <opaque_fragment>`); if (R.c) hzS(s); }; m.customProgramCacheKey = () => 'hazy' + k + (R.c ? '~' : ''); return m; }
export const M = {};
export function materials() { M.solid = tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, 'kit', 'dt'); M.skin = tinted(new T.MeshLambertMaterial({ vertexColors: true }), null, 'skin', 'vec4(position,ty)'); M.glass = tinted(new T.MeshLambertMaterial({ vertexColors: true, transparent: true, opacity: .3, depthWrite: false }), null, 'kit', 'dt'); M.glow = hazy(mine(new T.MeshBasicMaterial({ vertexColors: true, toneMapped: false }))); M.metal = tinted(new T.MeshLambertMaterial({ color: '#9aa2a8' })); }
export function mesh(k, shadow = true) { const P = k.build(), g = new T.Group(); for (const n of ['solid', 'glass', 'glow']) if (P[n]) { const m = new T.Mesh(P[n], M[n]); m.castShadow = shadow && n === 'solid'; m.receiveShadow = n === 'solid'; if (n === 'glass') m.renderOrder = 2; g.add(m); } return g; }
export const make = (f, shadow) => { const k = new Kit(); f(k); return mesh(k, shadow); };
export const joint = (up, f, x = 0, y = 0, z = 0, shadow = true) => { const g = make(f, shadow); g.position.set(x, y, z); up.add(g); return g; };
export function word(draw, w = 512, h = 256) { const c = document.createElement('canvas'); c.width = w; c.height = h; const J = slow.job; if (!J) draw(c.getContext('2d'), w, h); const t = new T.CanvasTexture(c); if (J) J.add(() => { draw(c.getContext('2d'), w, h); t.needsUpdate = true; return true; }); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 4; return t; }
export const sign = (t, w, h, o = {}) => { const px = Math.round(w / h * 160), m = mine(new T.MeshBasicMaterial({ map: word((c, W, H) => { if (o.bg) { c.fillStyle = o.bg; c.fillRect(0, 0, W, H); } c.fillStyle = o.fg || '#23201d'; c.font = `${o.b || 600} ${H * (o.k || .56)}px "Noto Serif TC","Noto Serif CJK TC",serif`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(t, W / 2, H * .54); }, px, 160), transparent: !o.bg, side: T.DoubleSide })); return new T.Mesh(new T.PlaneGeometry(w, h), m); };
const halo = (() => { let t; return () => t ||= atonce(() => word((c, w) => { const q = c.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2); q.addColorStop(0, 'rgba(255,255,255,1)'); q.addColorStop(.18, 'rgba(255,255,255,.62)'); q.addColorStop(.5, 'rgba(255,255,255,.16)'); q.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = q; c.fillRect(0, 0, w, w); }, 128, 128)); })();
export function glow(c, s, a = .8) { const q = new T.Sprite(mine(new T.SpriteMaterial({ map: halo(), color: c, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); q.scale.setScalar(s); q.userData.air = true; return q; }
// ── 走近會亮（主編 2027-01-03「照三張圖做」）：離得最近、點得開的那一樣，腳下一圈很淡的光，亮起來的時候輕輕浮一下。整個世界同一套 ──
// 一次只有一圈、一張小圖，亮好就不動，不用一直重畫。藏著的東西不要拿來亮。
let ringT = null; const ringMap = () => { if (ringT) return ringT; const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), g = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (const [p, a] of [[0, .5], [.5, .62], [.68, .8], [.8, .42], [.91, .1], [1, 0]]) g.addColorStop(p, `rgba(255,255,255,${a})`); x.fillStyle = g; x.fillRect(0, 0, 128, 128); ringT = new T.CanvasTexture(c); return ringT; };
const DAYC = new T.Color('#eec98a'), NIGHTC = new T.Color('#ffe7bd');
export class Halo {
  constructor(scene) { const m = this.m = new T.Mesh(new T.PlaneGeometry(2, 2).rotateX(-Math.PI / 2), mine(new T.MeshBasicMaterial({ map: ringMap(), transparent: true, opacity: 0, depthWrite: false, fog: false }))); m.userData.air = true; m.renderOrder = 1; m.visible = false; this.k = 0; this.hit = 0; this.id = null; this.b = null; scene.add(m); }
  tick(dt, q, night = 0) { // q：{ id, x, y, z, r, rz }，沒有就暗掉。還在變的時候回傳 true
    if (q && q.id !== this.id && this.k < .04) { this.id = q.id; this.k = 0; } const on = q && q.id === this.id, k0 = this.k, m = this.m; if (on) { m.position.set(q.x, q.y, q.z); m.scale.set(q.r, 1, q.rz || q.r); } this.k = damp(this.k, on ? 1 : 0, on ? 3.2 : 7, dt); if (!on && this.k < .04) { this.k = 0; if (!q) this.id = null; } this.hit = Math.max(0, this.hit - dt * 1.6);
    m.visible = this.k > .01; if (m.visible) { m.material.opacity = Math.min(.9, this.k * lerp(.66, .34, night) * (1 + .7 * this.hit)); m.material.color.copy(DAYC).lerp(NIGHTC, night); } const b = this.bob_(dt); return b || this.hit > 0 || Math.abs(this.k - k0) > .002;
  }
  bob(L, a) { if (this.b || !L.length) return; this.b = { a, t: 0, L: L.map(g => ({ g, off: 0, y: null })) }; } // 浮一下
  bob_(dt) { const b = this.b; if (!b) return false; b.t += dt; const u = Math.min(1, b.t / .6), h = u < 1 ? b.a * Math.sin(Math.PI * u) : 0; for (const q of b.L) { const y = q.g.position.y, y0 = q.y !== null && Math.abs(y - q.y) < 1e-5 ? y - q.off : y; q.g.position.y = q.y = y0 + h; q.off = h; } if (u >= 1) this.b = null; return true; }
}
export function pool(c, s, a = .5) { const q = new T.Mesh(new T.PlaneGeometry(1, 1), mine(new T.MeshBasicMaterial({ map: halo(), color: c, transparent: true, opacity: a, depthWrite: false, blending: T.AdditiveBlending, fog: false }))); q.rotation.x = -Math.PI / 2; q.scale.setScalar(s); q.userData.air = true; return q; } // 地上的光
// ── 沒有盡頭的地（主編 2026-12-26：「和大地圖一樣」「走到邊緣會走到另一邊」）──
// 整塊地是一圈一圈接起來的：左右每 px、前後每 pz 就回到原地。東西的座標一直都是原本那一份（在正中間那一圈裡），只有「畫在哪」跟著鏡頭走：
// 每樣東西挑離鏡頭最近的那一份來畫，超過半圈就搬到另一邊。搬的那一刻不是在背後，就是已經化在霧裡；退得很遠、同一樣東西兩份都看得到的時候，copies() 再多畫一份，不會有空的。
// 怎麼用：場景裡 rd = new Round(px, pz, 中心 x, 中心 z)；每一格最後 rd.place(scene, 鏡頭看的地方)；算兩點多遠一律 rd.gx(a.x - b.x)、rd.gz(a.z - b.z)；查地面、查牆之前先 rd.x()、rd.z() 收回正中間那一圈。
const FR = new T.Frustum(), PM = new T.Matrix4(), BX = new T.Box3(), SP = new T.Sphere();
export class Round {
  constructor(px, pz, x0 = 0, z0 = 0) { Object.assign(this, { px, pz, x0, z0, cx: x0, cz: z0 }); }
  gx(d) { return d - Math.round(d / this.px) * this.px; } gz(d) { return d - Math.round(d / this.pz) * this.pz; } // 差多少，走近的那一邊
  x(x) { return this.x0 + this.gx(x - this.x0); } z(z) { return this.z0 + this.gz(z - this.z0); } // 收回正中間那一圈
  nx(x, to) { return to + this.gx(x - to); } nz(z, to) { return to + this.gz(z - to); } // 離 to 最近的那一份
  far(ax, az, bx, bz) { return Math.hypot(this.gx(ax - bx), this.gz(az - bz)); }
  home(p) { p.x = this.x(p.x); p.z = this.z(p.z); return p; }
  join(o, S) { // 這樣東西的中心在哪、多大。天、海、燈不算；自己在 shader 裡算位置的（鳥群），給 userData.at 和 userData.shift
    const u = o.userData; if (o.isLight || u.sky || u.sea || u.air && !u.at) return null; const q = { x: 0, z: 0, r: u.r || 0, y: 1.5, on: undefined }; let b = null; if (!q.r || !u.at && !o.position.x && !o.position.z) { o.updateMatrixWorld(true); b = BX.setFromObject(o); if (b.isEmpty()) b = null; }
    if (u.at) q.at = u.at; else if (!o.position.x && !o.position.z && b) q.at = [(b.min.x + b.max.x) / 2, (b.min.z + b.max.z) / 2]; const [x, z] = q.at || [o.position.x, o.position.z]; if (!q.r) q.r = b ? Math.min(18, Math.max(b.max.x - x, x - b.min.x, b.max.z - z, z - b.min.z) + 1) : 2; if (b) q.y = (b.min.y + b.max.y) / 2; q.h = b ? (b.max.y - b.min.y) / 2 : 2;
    if (!u.shift) { const up = Object.getPrototypeOf(o).updateMatrix; o.updateMatrix = function () { up.call(this); if (this.parent === S) { const e = this.matrix.elements; e[12] += q.x; e[14] += q.z; } }; } return q;
  }
  place(S, cx, cz) { // 每一格：每樣東西畫在離這裡最近的那一份
    this.S = S; this.cx = cx; this.cz = cz; const hx = this.px / 2 + 1, hz = this.pz / 2 + 1; for (const o of S.children) { const q = o.rd === undefined ? o.rd = this.join(o, S) : o.rd; if (!q) continue; const x = q.at ? q.at[0] : o.position.x, z = q.at ? q.at[1] : o.position.z; let k = 0; if (Math.abs(x + q.x - cx) > hx) { q.x = -Math.round((x - cx) / this.px) * this.px; k = 1; } if (Math.abs(z + q.z - cz) > hz) { q.z = -Math.round((z - cz) / this.pz) * this.pz; k = 1; } if (k) { o.matrixWorldNeedsUpdate = true; o.userData.shift?.(q.x, q.z); } }
  }
  flat() { for (const o of this.S?.children || []) if (o.rd && (o.rd.x || o.rd.z)) { o.rd.x = o.rd.z = 0; o.matrixWorldNeedsUpdate = true; o.userData.shift?.(0, 0); } } // 全部擺回原本那一份
  at(o) { const q = o.rd; return [(q.at ? q.at[0] : o.position.x) + q.x, (q.at ? q.at[1] : o.position.z) + q.z]; }
  copies(C, hx, hz, far, small = C.position.y > 90 ? 2.7 : 0) { // 還看得到第二份的有哪些；退得很遠的時候，小動物的第二份不畫
    const out = [], { px, pz, cx, cz } = this; C.updateMatrixWorld(); FR.setFromProjectionMatrix(PM.multiplyMatrices(C.projectionMatrix, C.matrixWorldInverse)); for (let i = -1; i < 2; i++) for (let j = -1; j < 2; j++) { if (!i && !j) continue; const X = i * px, Z = j * pz, x0 = cx + X - px / 2 - 6, x1 = x0 + px + 12, z0 = cz + Z - pz / 2 - 6, z1 = z0 + pz + 12; if (Math.hypot(Math.max(x0 - hx, 0, hx - x1), Math.max(z0 - hz, 0, hz - z1)) > far) continue; BX.min.set(x0, -1, z0); BX.max.set(x1, 14, z1); if (!FR.intersectsBox(BX)) continue;
      const L = new Set(); for (const o of this.S.children) { const q = o.rd; if (!q || !o.visible || q.r < small) continue; const [x, z] = this.at(o); if (Math.hypot(x + X - hx, z + Z - hz) > far + q.r) continue; SP.center.set(x + X, q.y, z + Z); SP.radius = q.r + q.h * .5; if (FR.intersectsSphere(SP)) L.add(o); } if (L.size) out.push([X, Z, L]); } return out;
  }
  paint(r, S, C, hP, far = hP.w) { // 先畫遠處的第二份（鏡頭往回搬一圈去看，光和影子就都是對的），再照平常畫
    const L = this.S === S ? this.copies(C, hP.x, hP.y, far) : []; this.n = L.length; if (!L.length) return r.render(S, C); S.updateMatrixWorld(); S.matrixWorldAutoUpdate = false; const A = r.shadowMap.autoUpdate, K = r.autoClear, x = C.position.x, z = C.position.z, hx = hP.x, hy = hP.y, v = S.children.map(o => o.visible); r.shadowMap.autoUpdate = false; r.autoClear = false; r.clear();
    for (const [X, Z, on] of L) { S.children.forEach((o, i) => { o.visible = v[i] && (o.isLight || on.has(o)); }); C.position.x = x - X; C.position.z = z - Z; hP.x = hx - X; hP.y = hy - Z; r.render(S, C); } S.children.forEach((o, i) => { o.visible = v[i]; }); C.position.x = x; C.position.z = z; hP.x = hx; hP.y = hy; r.shadowMap.autoUpdate = A; r.render(S, C); r.autoClear = K; S.matrixWorldAutoUpdate = true;
  }
}
export class Heap { // 找路用：每次拿最便宜的那一格
  constructor() { this.q = []; } get n() { return this.q.length; }
  push(c, k) { const Q = this.q, q = [c, k]; let i = Q.push(q) - 1; while (i) { const p = i - 1 >> 1; if (Q[p][0] <= c) break; Q[i] = Q[p]; i = p; } Q[i] = q; }
  pop() { const Q = this.q, t = Q[0], q = Q.pop(); if (Q.length) { let i = 0; for (; ;) { let c = 2 * i + 1; if (c >= Q.length) break; if (c + 1 < Q.length && Q[c + 1][0] < Q[c][0]) c++; if (Q[c][0] >= q[0]) break; Q[i] = Q[c]; i = c; } Q[i] = q; } return t[1]; }
}
