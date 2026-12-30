// 百千的書｜天和水：每次進來隨機一個時刻、一種天氣。天、霧、水面用同一套顏色，所以遠的東西會化進天裡，分不出哪邊是倒影。
import * as T from '../vendor/three.js';
import { mine, span, pick, chance, clamp, lerp, damp, smooth } from './land-kit.js';

const C = s => new T.Color(s), V = c => { const q = C(c); return new T.Vector3(q.r, q.g, q.b); };
// 時刻：天頂、中間、地平線、那一圈說不出哪裡來的光、天光（上、下、強度）、方向光、每塊地自己的時間有多明顯、燈、星星、飽和
const TIME = {
  night: { Z: '#16234a', M: '#33487c', H: '#7689b4', G: '#5a6da4', up: '#a9bae8', dn: '#6d6c86', hi: 3.1, sun: '#c3d1f4', si: 1.5, zB: [.84, .92, 1.12], zK: .62, lamp: .92, star: 1, sat: .8, moon: 1, body: '#22345c' },
  dawn: { Z: '#7084ad', M: '#aaa9c2', H: '#e6d2c8', G: '#f1cfae', up: '#efe6f2', dn: '#c0ab9c', hi: 3.2, sun: '#ffe2c8', si: 1.25, zB: [1.02, .98, 1], zK: .3, lamp: .42, star: .12, sat: .84, moon: .55, body: '#8f95a8' },
  day: { Z: '#8ba7ba', M: '#b7c8cd', H: '#dedfd8', G: '#fff2dc', up: '#ffffff', dn: '#d3cab9', hi: 3.35, sun: '#fff7e8', si: 1.3, zB: [1.02, 1.01, 1], zK: .18, lamp: .1, star: 0, sat: .86, moon: .42, body: '#a9bdc2' },
  dusk: { Z: '#4a5588', M: '#9688ae', H: '#e3b5a6', G: '#f2ae84', up: '#ddcbe8', dn: '#98808a', hi: 3.0, sun: '#ffcfa8', si: 1.3, zB: [1, .93, 1], zK: .42, lamp: .72, star: .3, sat: .84, moon: .85, body: '#7a7596' },
};
// 天氣：灰進去多少、霧多近（看得清楚的範圍、完全化掉的距離）、雲、雨、雪、水面多不平
const SKY = {
  clear: { grey: 0, near: 19, far: 84, cloud: .12, rain: 0, snow: 0, wave: .3 },
  cloud: { grey: .18, near: 17, far: 72, cloud: .75, rain: 0, snow: 0, wave: .5 },
  mist: { grey: .3, near: 9, far: 44, cloud: .2, rain: 0, snow: 0, wave: .12 },
  rain: { grey: .42, near: 12, far: 52, cloud: .55, rain: 1, snow: 0, wave: .55 },
  snow: { grey: .34, near: 11, far: 50, cloud: .4, rain: 0, snow: 1, wave: .16 },
};
export function mood(force) { let k = pick(['night', 'dawn', 'day', 'dusk']), w = pick(['clear', 'clear', 'cloud', 'mist', 'rain', 'snow']); if (force) [k, w] = force.split('-'); const a = TIME[k], b = SKY[w], g = c => { const q = C(c), l = q.r * .3 + q.g * .59 + q.b * .11, u = b.grey; q.lerp(C('#fff').setRGB(l * 1.02, l * 1.03, l * 1.07), u); if (b.snow || w === 'mist') q.lerp(C(a.H), .28); return new T.Vector3(q.r, q.g, q.b); }; return { ...a, ...b, k, w, id: k + '-' + w, Z: g(a.Z), M: g(a.M), H: g(a.H), G: g(a.G).multiplyScalar(1 - b.grey), body: g(a.body), si: a.si * (1 - b.grey * .8), hi: a.hi * (1 + b.grey * .1), star: a.star * (b.cloud > .3 ? .15 : 1) * (1 - b.grey), dark: k === 'night' || k === 'dusk' && b.grey > .3 }; }

// 大家共用的：天色、主角在哪裡、多遠開始化掉
export const air = { sZ: { value: new T.Vector3() }, sM: { value: new T.Vector3() }, sH: { value: new T.Vector3() }, sG: { value: new T.Vector3() }, gD: { value: new T.Vector3(-.3, .25, -.9).normalize() }, hP: { value: new T.Vector4(0, 0, 17, 74) }, hK: { value: 1 }, cA: { value: new T.Vector4(0, 0, 0, 0) }, sp: { value: new T.Vector3(.42, .52, .72) } };
export const SKYC = `uniform vec3 sZ,sM,sH,sG,gD;uniform vec4 cA;
vec3 skyC(vec3 d){float y=max(d.y,0.);vec3 c=mix(sH,sM,smoothstep(0.,.3,y));c=mix(c,sZ,smoothstep(.2,.9,y));float g=max(dot(d,gD)*.5+.5,0.);return c+sG*(pow(g,4.)*.12+pow(g,14.)*.13)*(1.-.6*y);}`;
export const HAZE = `uniform vec4 hP;uniform float hK;${SKYC}
float hazeF(vec3 p){float d=distance(p.xz,hP.xy);float k=clamp((d-hP.z)/(hP.w-hP.z),0.,1.);return hK*(1.-pow(1.-k,1.7));}
vec3 hazeC(vec3 p){vec3 e=normalize(p-cameraPosition);return skyC(vec3(e.x,abs(e.y)*.7,e.z));}`;
const CLOUD = `float ch(vec2 p){p=mod(p,512.);p=fract(p*vec2(123.34,456.21));p+=dot(p,p+45.32);return fract(p.x*p.y);}float cn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(ch(i),ch(i+vec2(1,0)),f.x),mix(ch(i+vec2(0,1)),ch(i+1.),f.x),f.y);}float cf(vec2 p){return cn(p)*.5+cn(p*2.1+3.1)*.27+cn(p*4.3+1.7)*.15+cn(p*8.9)*.08;}
vec3 clouds(vec3 d,vec3 c){if(cA.x<.02)return c;float y=max(d.y,0.);vec2 q=d.xz/(y+.22)*.9+cA.zw;float f=cf(q),e=cf(q+vec2(.05,.09));float a=smoothstep(.62-.34*cA.x,.86-.2*cA.x,f)*smoothstep(.015,.22,y);vec3 l=mix(sM,sH*1.06+.02,.62+clamp((f-e)*3.,-.4,.4));return mix(c,l,a*min(1.,cA.x+.25)*.85);}`;

export function dome(L) { // 天：星星、雲；下半球是上半球的倒影，天和水接起來沒有線
  const m = mine(new T.ShaderMaterial({ side: T.BackSide, depthWrite: false, fog: false, uniforms: { ...air, t: { value: 0 }, star: { value: 0 } }, vertexShader: 'varying vec3 d;void main(){d=position;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: `varying vec3 d;uniform float t,star;${SKYC}${CLOUD}float h3(vec3 p){p=fract(p*vec3(443.9,397.3,491.2));p+=dot(p,p.yzx+19.2);return fract((p.x+p.y)*p.z);}
void main(){vec3 n=normalize(d);n.y=abs(n.y);vec3 c=skyC(n);if(star>.01){vec3 g=n*96.,q=floor(g);float s=h3(q);c+=star*vec3(.62,.66,.72)*step(.968,s)*(1.-smoothstep(.04,.4,length(fract(g)-.5)))*(.65+.35*sin(t*1.1+s*900.))*smoothstep(.03,.3,n.y)*(.4+1.2*fract(s*77.));}c=clouds(n,c);gl_FragColor=vec4(c,1.);
#include <colorspace_fragment>
}` })), q = new T.Mesh(new T.SphereGeometry(420, 48, 32), m); q.renderOrder = -10; q.frustumCulled = false; q.userData.air = true; L.scene.add(q); return q;
}

// 水：很淺，像一面鏡子。鏡子裡是真的倒影（另外畫一次，畫小一點）；手機跟不上就只映天
export class Water {
  constructor(L, sea) {
    this.L = L; this.sea = sea; this.on = true; this.n = 0; this.cam = new T.PerspectiveCamera(); const rt = this.rt = new T.WebGLRenderTarget(8, 8, { samples: 0 }); rt.isXRRenderTarget = true; rt.texture.colorSpace = T.SRGBColorSpace; // 存的是已經轉好的顏色，程式不用另外編一份
    this.u = { ...air, t: { value: 0 }, wv: { value: .3 }, rn: { value: 0 }, mir: { value: rt.texture }, mM: { value: new T.Matrix4() }, mK: { value: 0 }, body: { value: new T.Vector3() }, lit: { value: 1 }, mo: { value: new T.Vector3() }, wd: { value: 0 }, cl: { value: 0 }, wO: { value: new T.Vector2() } }; // wO：鏡頭繞過幾圈了，水紋才不會在接起來的地方跳一下
    const m = this.m = mine(new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: this.u, vertexShader: 'varying vec3 w;varying vec4 q;uniform mat4 mM;void main(){vec4 p=modelMatrix*vec4(position,1.);w=p.xyz;q=mM*p;gl_Position=projectionMatrix*viewMatrix*p;}', fragmentShader: `varying vec3 w;varying vec4 q;uniform float t,wv,rn,mK,lit,hK,wd,cl;uniform vec3 body,mo;uniform vec2 wO;uniform vec4 hP;uniform sampler2D mir;${SKYC}${CLOUD}
float wh(vec2 p,float f){mat2 A=mat2(.8,.6,-.6,.8);return cn(A*p*.36+vec2(t*.10,t*.06))*.6+cn(p*1.05-vec2(t*.16,-t*.09))*.28+cn(A*p*2.7+vec2(-t*.3,t*.22))*.12*f;}
float drop(vec2 p){float s=0.;for(int i=0;i<2;i++){vec2 g=p*(1.3+float(i)*.5)+float(i)*7.3,c=floor(g),f=fract(g)-.5;float h=ch(c+float(i)),a=fract(t*.8+h*9.),r=length(f-(vec2(ch(c+3.),ch(c+8.))-.5)*.5);s+=sin((r-a*.45)*60.)*smoothstep(.07,0.,abs(r-a*.45))*(1.-a)*step(.35,h);}return s;}
void main(){vec3 V=w-cameraPosition;float D=length(V);V/=D;float f=exp(-D*.03),e=.1+D*.0025;vec2 p=w.xz+wO;vec2 g=vec2(wh(p+vec2(e,0.),f)-wh(p-vec2(e,0.),f),wh(p+vec2(0.,e),f)-wh(p-vec2(0.,e),f))/(2.*e)*wv*.34;
if(rn>.01&&D<34.){float k=rn*(1.-D/34.);float a=drop(p),b=drop(p+vec2(.03,0.)),c=drop(p+vec2(0.,.03));g+=vec2(b-a,c-a)*k*.75;}
vec3 n=normalize(vec3(-g.x,1.,-g.y)),r=reflect(V,n);r.y=abs(r.y);float cs=max(dot(-V,n),0.),F=mix(.16,1.,pow(1.-cs,2.2));F=max(F,wd*.55);vec3 s=clouds(r,skyC(r));
if(mK>.01){vec2 uv=q.xy/q.w+n.xz*vec2(.55,.4)*min(1.,9./D+.12);vec3 m=texture2D(mir,clamp(uv,.002,.998)).rgb;m=pow(m,vec3(2.2));s=mix(s,m,mK);}
float gl=pow(max(dot(r,normalize(mo-w)),0.),260.)*.8+pow(max(dot(r,normalize(mo-w)),0.),40.)*.06;s+=sH*gl*lit;
vec3 c=mix(body,s,F);float a=mix(.5,1.,smoothstep(.12,.75,F));float d=distance(w.xz,hP.xy),k=smoothstep(20.,70.,d);a=mix(a,1.,k*(1.-wd));a=mix(a,.88,wd);float hz=hK*smoothstep(30.,190.,D);c=mix(c,skyC(vec3(V.x,.0,V.z)),hz*hz);if(cl>.001){float q=1.-pow(1.-clamp((d-hP.z)/(hP.w-hP.z),0.,1.),1.7);c=mix(c,skyC(vec3(V.x,abs(V.y)*.7,V.z)),q*cl);a=mix(a,1.,q*cl);}gl_FragColor=vec4(c,a);
#include <colorspace_fragment>
}` })); sea.material = m; sea.renderOrder = -1; sea.receiveShadow = false;
  }
  size(w, h, pr) { const k = Math.min(1, 720 / Math.max(w * pr, h * pr) * 1.0) * pr * .62; this.rt.setSize(Math.max(8, w * k | 0), Math.max(8, h * k | 0)); }
  mirror(r) { // 從水面底下往上看
    const L = this.L; if (!L.sun.shadow.map) return; const C = L.camera, y0 = this.sea.position.y, M = this.cam, u = this.u, want = this.on && L.cam.d < 62 && !L.noMirror; u.mK.value = damp(u.mK.value, want ? 1 : 0, 8, .033); if (!want) return; if (this.lazy && this.n++ % 2) return;
    const p = P0.setFromMatrixPosition(C.matrixWorld), t = P1.set(0, 0, -1).applyQuaternion(C.quaternion).add(p); M.position.set(p.x, 2 * y0 - p.y, p.z); t.y = 2 * y0 - t.y; M.up.set(0, 1, 0); M.lookAt(t); M.near = C.near; M.far = C.far; M.projectionMatrix.copy(C.projectionMatrix); M.projectionMatrixInverse.copy(C.projectionMatrixInverse); M.updateMatrixWorld(); M.matrixWorldInverse.copy(M.matrixWorld).invert();
    u.mM.value.set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(M.projectionMatrix).multiply(M.matrixWorldInverse);
    PL.setFromNormalAndCoplanarPoint(P1.set(0, 1, 0), P0.set(0, y0 - .02, 0)).applyMatrix4(M.matrixWorldInverse); const c = P4.set(PL.normal.x, PL.normal.y, PL.normal.z, PL.constant), m = M.projectionMatrix, e = m.elements, q = Q4.set((Math.sign(c.x) + e[8]) / e[0], (Math.sign(c.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); c.multiplyScalar(2 / c.dot(q)); e[2] = c.x; e[6] = c.y; e[10] = c.z + 1; e[14] = c.w; // 水面以下的不畫
    const ball = L.moon?.children[0], soft = ball && (L.moon.userData.soft ||= softMoon(L.moon)); if (ball) { ball.visible = false; soft.visible = true; soft.material.opacity = ball.material.opacity; } const hide = L.noReflect || []; for (const o of hide) { o.userData.v0 = o.visible; o.visible = false; } this.sea.visible = false; const au = r.shadowMap.autoUpdate, old = r.getRenderTarget(); r.shadowMap.autoUpdate = false; r.setRenderTarget(this.rt); r.clear(); r.render(L.scene, M); r.setRenderTarget(old); r.shadowMap.autoUpdate = au; this.sea.visible = true; if (ball) { ball.visible = true; soft.visible = false; } for (const o of hide) o.visible = o.userData.v0;
  }
  free() { this.rt.dispose(); }
}
// 倒影裡的月亮：邊緣是化開的，水一晃才不會變成鋸齒。只在畫倒影的時候出現
const softMoon = g => { const c = document.createElement('canvas'); c.width = c.height = 128; const x = c.getContext('2d'), G = x.createRadialGradient(64, 64, 0, 64, 64, 64); for (let i = 0; i <= 12; i++) { const k = i / 12, a = Math.min(1, Math.max(0, (1 - k) / .52)); G.addColorStop(k, `rgba(233,227,210,${(a * a * (3 - 2 * a)).toFixed(3)})`); } x.fillStyle = G; x.fillRect(0, 0, 128, 128); const m = new T.CanvasTexture(c); m.colorSpace = T.SRGBColorSpace; const s = new T.Sprite(mine(new T.SpriteMaterial({ map: m, fog: false, toneMapped: false, transparent: true, depthWrite: false }))); s.scale.setScalar(8.2); s.visible = false; s.userData.air = true; g.add(s); return s; };
const P0 = new T.Vector3(), P1 = new T.Vector3(), P4 = new T.Vector4(), Q4 = new T.Vector4(), PL = new T.Plane();

// 雨和雪：跟著鏡頭，只下在附近
export function fall(L, md) {
  if (!md.rain && !md.snow) return null; const n = md.rain ? 900 : 1300, s = md.snow, box = 26; let g, m; const u = { ...air, t: { value: 0 }, o: { value: new T.Vector3() }, px: { value: 1 }, col: { value: md.rain ? (md.dark || md.k === 'dusk' ? md.H.clone().multiplyScalar(1.15) : md.M.clone().multiplyScalar(.62)) : new T.Vector3(1, 1, 1).lerp(md.H, .35).multiplyScalar(1.05) }, sea: { value: 0 }, wO: { value: new T.Vector2() } };
  if (s) { g = new T.BufferGeometry(); const p = new Float32Array(n * 3), a = new Float32Array(n); for (let i = 0; i < n; i++) { p.set([Math.random() * box, Math.random() * 15, Math.random() * box], i * 3); a[i] = Math.random(); } g.setAttribute('position', new T.BufferAttribute(p, 3)); g.setAttribute('s', new T.BufferAttribute(a, 1)); m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float s;uniform float t,px,sea;uniform vec3 o;uniform vec2 wO;varying float a;void main(){vec3 p=position;p.x+=sin(t*.5+s*30.)*.5+t*.22;p.z+=cos(t*.4+s*50.)*.4;p.y-=t*(.55+s*.4);p=vec3(mod(p.x-o.x-wO.x,${box}.)-${box / 2}.+o.x,mod(p.y,15.)+sea,mod(p.z-o.z-wO.y,${box}.)-${box / 2}.+o.z);vec4 v=viewMatrix*vec4(p,1.);float e=1.-smoothstep(${(box * .32).toFixed(2)},${(box * .5).toFixed(2)},length(p.xz-o.xz));a=e*(.35+.5*s)*smoothstep(0.,.5,p.y-sea);gl_PointSize=min(px*(.035+.045*s)/-v.z,14.);gl_Position=projectionMatrix*v;}`, fragmentShader: 'uniform vec3 col;varying float a;void main(){float d=length(gl_PointCoord-.5);gl_FragColor=vec4(col,a*(1.-smoothstep(.2,.5,d)));\n#include <colorspace_fragment>\n}' }); g = new T.Points(g, mine(m)); }
  else { const p = new Float32Array(n * 6), a = new Float32Array(n * 2); for (let i = 0; i < n; i++) { const x = Math.random() * box, y = Math.random() * 15, z = Math.random() * box, q = Math.random(); p.set([x, y, z, x, y, z], i * 6); a.set([q, q + 2], i * 2); } const b = new T.BufferGeometry(); b.setAttribute('position', new T.BufferAttribute(p, 3)); b.setAttribute('s', new T.BufferAttribute(a, 1)); m = new T.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: u, vertexShader: `attribute float s;uniform float t,sea;uniform vec3 o;uniform vec2 wO;varying float a;void main(){float k=step(1.5,s),q=s-k*2.;vec3 p=position;p.y-=t*(9.+q*3.);p=vec3(mod(p.x-o.x-wO.x,${box}.)-${box / 2}.+o.x,mod(p.y,15.)+sea+k*(.35+q*.25),mod(p.z-o.z-wO.y,${box}.)-${box / 2}.+o.z);float e=1.-smoothstep(${(box * .3).toFixed(2)},${(box * .5).toFixed(2)},length(p.xz-o.xz));a=e*(.10+.16*q)*(.3+.7*k);gl_Position=projectionMatrix*viewMatrix*vec4(p,1.);}`, fragmentShader: 'uniform vec3 col;varying float a;void main(){gl_FragColor=vec4(col,a);\n#include <colorspace_fragment>\n}' }); g = new T.LineSegments(b, mine(m)); }
  g.frustumCulled = false; g.userData.air = true; g.renderOrder = 4; L.scene.add(g); return { g, u };
}
