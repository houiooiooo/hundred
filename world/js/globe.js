// 點星星，飛過去看那顆星球（裏表兩邊同一份）。
// 朝哪一面、光從哪裡來、月相，都照那一刻算。手指轉的是球，光留在原地；光另外用滑桿轉。
// 圖在 globe/，先看到小的，細的到了再換上；關掉就把細的丟掉，手機才不會塞滿。怎麼做的看 tools/mkglobe.py。
import * as T from '../vendor/three.js';
import * as A from '../vendor/astronomy.js';
import { stage, damp, clamp, lerp } from './stage.js';

const D = Math.PI / 180, PI = Math.PI, sin = x => Math.sin(x * D), cos = x => Math.cos(x * D), ease = t => t < .5 ? 4 * t ** 3 : 1 - (2 - 2 * t) ** 3 / 2, sm = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };

// 自轉軸和本初子午線，國際天文聯會 2015 年的數字：d 是離 2000 年元旦中午幾天，c 是幾個世紀。[赤經, 赤緯, 轉到幾度]
const SPIN = {
  太陽: d => [286.13, 63.87, 84.176 + 14.1844 * d],
  水星: (d, c) => [281.0103 - .0328 * c, 61.4155 - .0049 * c, 329.5988 + 6.1385108 * d],
  金星: d => [272.76, 67.16, 160.2 - 1.4813688 * d],
  火星: (d, c) => [317.269202 - .10927547 * c, 54.432516 - .05827105 * c, 176.049863 + 350.891982443297 * d],
  木星: (d, c) => [268.056595 - .006499 * c, 64.495303 + .002413 * c, 284.95 + 870.536 * d],
  土星: (d, c) => [40.589 - .036 * c, 83.537 - .004 * c, 38.9 + 810.7939024 * d],
  天王星: d => [257.311, -15.175, 203.81 - 501.1600928 * d],
  海王星: (d, c) => { const n = 357.85 + 52.316 * c; return [299.36 + .7 * sin(n), 43.46 - .51 * cos(n), 249.978 + 541.1397757 * d - .48 * sin(n)]; },
  冥王星: d => [132.993, -6.163, 302.695 + 56.3625225 * d],
  月亮: (d, c) => { // 月亮會微微搖頭（天平動），所以多這些項
    const E = [[125.045, -.0529921], [250.089, -.1059842], [260.008, 13.0120009], [176.625, 13.3407154], [357.529, .9856003], [311.589, 26.4057084], [134.963, 13.064993], [276.617, .3287146], [34.226, 1.7484877], [15.134, -.1589763], [119.743, .0036096], [239.961, .1643573], [25.053, 12.9590088]].map(([a, b]) => a + b * d), S = (K, f) => K.reduce((s, k, i) => s + (k ? k * f(E[i]) : 0), 0);
    return [269.9949 + .0031 * c + S([-3.8787, -.1204, .07, -.0172, 0, .0072, 0, 0, 0, -.0052, 0, 0, .0043], sin), 66.5392 + .013 * c + S([1.5419, .0239, -.0278, .0068, 0, -.0029, .0009, 0, 0, .0008, 0, 0, -.0009], cos), 38.3213 + 13.17635815 * d - 1.4e-12 * d * d + S([3.561, .1208, -.0642, .0158, .0252, -.0066, -.0047, -.0046, .0028, .0052, .004, .0019, -.0044], sin)];
  },
};
// f 扁的程度　R 半徑（公里）　kd 0 石頭 1 氣體 2 太陽　ls 像月亮那樣滿的時候整顆一樣亮的程度　ex 曝光　ring 環從幾倍半徑到幾倍半徑　hz 邊緣的薄霧
const KIT = {
  太陽: { id: 'sun', kd: 2, tint: '#ffb04a' },
  月亮: { id: 'moon', R: 1737.4, ls: .92, ex: 1.02, tint: '#b8b4ae' },
  水星: { id: 'mercury', R: 2439.7, ls: .7, ex: 1.95, tint: '#8c8680' },
  金星: { id: 'venus', R: 6051.8, ls: .3, ex: 1.35, tint: '#b98a4a' },
  火星: { id: 'mars', R: 3389.5, f: .9941, ls: .45, ex: 1.8, hz: [.62, .42, .3], tint: '#b5623c' },
  木星: { id: 'jupiter', kd: 1, f: .9351, ex: 1.06, tint: '#cdb698' },
  土星: { id: 'saturn', kd: 1, f: .902, ex: 1.02, ring: [74510 / 60268, 140245 / 60268], tint: '#d8c59b' },
  天王星: { id: 'uranus', kd: 1, f: .9771, ex: 1, ring: [41660 / 25559, 51800 / 25559], ra: 1, tint: '#b9d4d8' },
  海王星: { id: 'neptune', kd: 1, f: .9829, ex: 1.02, tint: '#7fb2cf' },
  冥王星: { id: 'pluto', R: 1188.3, ls: .6, ex: .88, tint: '#cbb79e' },
};
export const has = k => KIT[k]?.id;

const VS = 'varying vec3 p;varying vec2 u;void main(){p=position;u=uv;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}';
const HD = `precision highp float;varying vec3 p;varying vec2 u;uniform float k;uniform vec3 L,E;uniform float f;
float hash(vec2 q){return fract(sin(dot(q,vec2(12.9898,78.233)))*43758.5453);}
vec4 fin(vec3 c,float a){c=pow(max(c,0.),vec3(1./2.2));return vec4(c+(hash(gl_FragCoord.xy)-.5)/255.,a);}`;
const FS = HD + `uniform sampler2D a,b,nm,rg;uniform float q,nq,kd,ls,ex,Rk;uniform vec3 hz,tint;uniform vec4 H;uniform vec3 ring;
vec3 lin(vec3 c){return pow(c,vec3(2.2));}
float hgt(vec2 w,float l){return (textureLod(nm,w,l).b*255.-128.)/127.*H.y;}
float shade(vec2 u,float cl,vec3 l){ // 附近的高地有沒有擋住太陽
  float h0=hgt(u,1.),r=length(l.xy),t=l.z/max(r,1e-4),s=1.,px=6.2832*Rk/H.z;vec2 d=l.xy/max(r,1e-4);
  for(int i=0;i<15;i++){float x=px*2.2*pow(1.27,float(i));vec2 w=u+vec2(d.x/(cl*6.2832),-d.y/3.14159)*x/Rk;
    float o=hgt(w,max(log2(x/px)*.6,1.))-x*x/(2.*Rk)-h0-x*t-Rk*5e-5;s=min(s,1.-o/(x*.024+Rk*1.6e-4));}
  return clamp(s,0.,1.);}
void main(){
  vec3 n=normalize(p/vec3(1.,1.,f*f)),v=normalize(E-p),c=lin(mix(texture2D(a,u).rgb,texture2D(b,u).rgb,q));
  float mu=max(dot(n,v),0.),g=dot(n,L),lum;
  if(kd>1.5){ // 太陽自己會亮：中間亮、邊緣暗、偏紅
    float s=mix(texture2D(a,u).r,texture2D(b,u).r,q);float w=1.-pow(1.-mu,1.1)*.62;c=mix(vec3(.34,.045,.004),vec3(1.05,.62,.24),smoothstep(.05,.95,s))*mix(vec3(w*w*.92,w*w*w,w*w*w*w),vec3(1.),.12)*1.12;gl_FragColor=fin(c,k);return;}
  if(kd>.5){lum=pow(max(g,0.),.86)*(.5+.5*pow(mu,.55))*smoothstep(-.02,.1,g);}
  else{
    vec3 e=normalize(vec3(-p.y,p.x,0.)+vec3(1e-6,0.,0.)),o=cross(n,e),m=n;float s=1.;
    if(nq>0.){vec2 z=clamp((texture2D(nm,u).rg*255.-128.)/127.,-.985,.985);z=H.x*z/sqrt(1.-z*z)*nq*H.w;m=normalize(n-e*z.x-o*z.y);
      if(g>-.12&&g<.62)s=mix(1.,shade(u,max(sqrt(max(1.-n.z*n.z,0.)),.04),vec3(dot(L,e),dot(L,o),g)),nq*(1.-smoothstep(.45,.62,g)));}
    float d=max(dot(m,L),0.);lum=mix(d,min(2.*d/(d+mu+.02),1.5),ls)*s*smoothstep(-.09,.03,g);
    lum=mix(lum,max(g,0.)*1.02,0.);}
  if(ring.z>.5&&L.z*p.z<0.){vec3 h=p-L*p.z/L.z;float r=(length(h.xy)-ring.x)/(ring.y-ring.x);if(r>0.&&r<1.)lum*=1.-texture2D(rg,vec2(r,.5)).a*.8;}
  c=c*lum*ex+hz*pow(1.-mu,3.2)*max(g+.08,0.)*.55+c*vec3(.0035,.0042,.006);
  gl_FragColor=fin(c,k);}`;
const RF = HD + `uniform sampler2D rg;uniform vec3 ring;uniform float ra;
void main(){float r=length(p.xy),x=(r-ring.x)/(ring.y-ring.x);if(x<0.||x>1.)discard;vec4 t=texture2D(rg,vec2(x,.5));if(t.a<.004)discard;
  vec3 P=vec3(p.xy,p.z/f),d=vec3(L.xy,L.z/f);float aa=dot(d,d),b=dot(P,d),c=dot(P,P)-1.;float w=b<0.?smoothstep(-.03,.03,b*b/aa-c):0.;
  float up=step(0.,L.z*(E.z-p.z)),lit=mix(.16+.5*(1.-t.a),1.,up)*(.72+.28*pow(abs(L.z),.35))*(1.-w*.97);
  float w1=max(fwidth(x),1e-4)*1.2;gl_FragColor=fin(pow(t.rgb,vec3(2.2))*lit*1.5+.0015,min(t.a*ra,1.)*k*smoothstep(0.,w1,x)*smoothstep(0.,w1,1.-x));}`;

// 球面：x 朝經度 0、z 朝北
function ball(f) {
  const W = 192, H = 96, P = [], U = [], I = [];
  for (let j = 0; j <= H; j++) for (let i = 0; i <= W; i++) { const la = PI / 2 - j / H * PI, lo = i / W * 2 * PI - PI; P.push(Math.cos(la) * Math.cos(lo), Math.cos(la) * Math.sin(lo), Math.sin(la) * f); U.push(i / W, j / H); if (i < W && j < H) { const a = j * (W + 1) + i, b = a + W + 1; I.push(a, b, a + 1, a + 1, b, b + 1); } }
  const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g;
}
function band([a, b]) { const n = 200, P = [], U = [], I = []; for (let i = 0; i <= n; i++) { const t = i / n * 2 * PI; for (const r of [a * .995, b * 1.005]) { P.push(Math.cos(t) * r, Math.sin(t) * r, 0); U.push(0, 0); } if (i < n) { const o = i * 2; I.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); } } const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('uv', new T.Float32BufferAttribute(U, 2)); g.setIndex(I); return g; }

const KEEP = new Map(); let cfg = null;
export const conf = () => cfg ||= fetch('globe/globe.json').then(r => { if (!r.ok) throw r.status; return r.json(); }).catch(e => { cfg = null; throw e; });
async function load(file, { keep = false, data = false, line = false } = {}) {
  if (KEEP.has(file)) return KEEP.get(file); const r = await fetch('globe/' + file); if (!r.ok) throw new Error(file); const blob = await r.blob(), max = Math.min(stage.r.capabilities?.maxTextureSize || 4096, (navigator.deviceMemory || 8) <= 2 ? 2048 : 8192); let im;
  try { im = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none' }); if (im.width > max) { const s = await createImageBitmap(blob, { colorSpaceConversion: 'none', premultiplyAlpha: 'none', resizeWidth: max, resizeHeight: max / 2, resizeQuality: 'high' }); im.close(); im = s; } } catch { const u = URL.createObjectURL(blob); im = await new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; }); URL.revokeObjectURL(u); }
  const t = new T.Texture(im); t.flipY = false; t.premultiplyAlpha = false; t.colorSpace = T.NoColorSpace; t.wrapS = line ? T.ClampToEdgeWrapping : T.RepeatWrapping; t.minFilter = T.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = data ? 2 : line ? 1 : 8; t.needsUpdate = true; t.onUpdate = () => { im.close?.(); t.onUpdate = null; }; if (keep) KEEP.set(file, t); return t;
}
const one = c => { const t = new T.DataTexture(new Uint8Array(c), 1, 1); t.needsUpdate = true; return t; };

export class Globe {
  constructor(sky) {
    this.sky = sky; this.scene = new T.Scene(); this.cam = new T.PerspectiveCamera(22, 1, .05, 60); this.t = 0; this.dir = 0; this.on = false; this.U = new T.Quaternion(); this.Q = new T.Quaternion(); this.z = this.zW = 1; this.w = [0, 0]; this.sx = this.sy = 0; this.box = { l: 0, r: 0, t: 0, b: 0 };
    this.blank = one([128, 128, 128, 255]); this.none = one([0, 0, 0, 0]);
    this.g = new T.Group(); this.scene.add(this.g);
    this.halo = new T.Mesh(new T.PlaneGeometry(2, 2), new T.ShaderMaterial({ transparent: true, depthWrite: false, depthTest: false, blending: T.AdditiveBlending, uniforms: { k: { value: 0 } }, vertexShader: 'varying vec2 q;void main(){q=position.xy;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.);}', fragmentShader: 'varying vec2 q;uniform float k;void main(){float r=length(q)*4.;float a=r<1.?1.:exp(-(r-1.)*2.6)*.55+exp(-(r-1.)*14.)*.45;a*=smoothstep(4.,2.4,r);gl_FragColor=vec4(vec3(1.,.55,.2)*a*k*.46,1.);}' })); this.halo.renderOrder = -1; this.scene.add(this.halo);
  }
  get busy() { return this.on || this.t > 0; }
  // P 是星盤算好的那顆星；C 是那一刻
  open(P, C) {
    const s = this.sky, K = KIT[P.k]; this.clear(); this.K = K; this.P = P; this.on = true; this.dir = 1; this.t = Math.max(this.t, .001); const no = ++this.no || (this.no = 1);
    // 站在地上看的方向
    const eq = new T.Vector3(...P.eq), rot = new T.Matrix4().copy(s.sky.matrix), v = eq.clone().applyMatrix4(rot).normalize(); this.v = v; let az = Math.atan2(v.x, -v.z) / D, al = clamp(Math.asin(v.y) / D, -89, 89); this.from ||= { az: s.az, alt: s.alt, fov: s.fov }; const da = ((az - this.from.az) % 360 + 540) % 360 - 180; this.to = { az: this.from.az + da, alt: al, fov: 15 };
    // 球朝哪一面：身體座標 → 星空 → 地平
    const d = C.t.tt - (P.r || 0) * .0057755, [ra, de, w] = SPIN[P.k](d, d / 36525), m = new T.Matrix4().makeRotationZ((ra + 90) * D).multiply(new T.Matrix4().makeRotationX((90 - de) * D)).multiply(new T.Matrix4().makeRotationZ((w % 360) * D)); this.Q0 = new T.Quaternion().setFromRotationMatrix(new T.Matrix4().extractRotation(rot).multiply(m)); this.U.identity(); this.w = [0, 0]; this.z = this.zW = 1; this.home = false;
    // 太陽在哪
    const S = A.GeoVector(A.Body.Sun, C.t, true), l = new T.Vector3(S.x, S.y, S.z).addScaledVector(eq, -(P.r || 0)); this.L0 = (K.kd === 2 ? eq.clone().negate() : l).applyMatrix4(new T.Matrix4().extractRotation(rot)).normalize();
    { const y = Math.sin(this.to.az * D) * Math.cos(al * D), f = new T.Vector3(y, Math.sin(al * D), -Math.cos(this.to.az * D) * Math.cos(al * D)), R = f.clone().cross(new T.Vector3(0, 1, 0)).normalize(), U = R.clone().cross(f), B = f.clone().negate(); const N = new T.Vector3(0, -sin(23.4393), cos(23.4393)).applyMatrix4(new T.Matrix4().extractRotation(rot)), X = N.cross(B).normalize(); if (X.dot(R) < 0) X.negate(); // 太陽沿著黃道走，滑桿也沿著那條線轉，才會是真的月相
      this.ax = { R, U, B, X, Y: B.clone().cross(X) }; this.ly = this.L0.dot(this.ax.Y); this.lr = Math.sqrt(Math.max(0, 1 - this.ly ** 2)); this.th0 = Math.atan2(this.L0.dot(X), this.L0.dot(B)) / D; this.th = this.thW = this.th0; }
    const u = this.u = { k: { value: 0 }, L: { value: new T.Vector3(1, 0, 0) }, E: { value: new T.Vector3(1, 0, 0) }, f: { value: K.f || 1 }, a: { value: one([...new T.Color(K.tint).convertLinearToSRGB().toArray().map(x => Math.round(x * 255)), 255]) }, b: { value: this.blank }, nm: { value: this.blank }, rg: { value: this.none }, q: { value: 0 }, nq: { value: 0 }, kd: { value: K.kd || 0 }, ls: { value: K.ls || 0 }, ex: { value: K.ex || 1 }, Rk: { value: K.R || 6000 }, hz: { value: new T.Vector3(...(K.hz || [0, 0, 0])) }, tint: { value: new T.Color(K.tint) }, H: { value: new T.Vector4(2.2, 6, 4096, 1) }, ring: { value: new T.Vector3(...(K.ring || [0, 0]), K.ring ? 1 : 0) }, ra: { value: K.ra || 1 } };
    this.ball = new T.Mesh(ball(K.f || 1), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: FS, transparent: true })); this.g.add(this.ball); this.band = null; if (K.ring) { this.band = new T.Mesh(band(K.ring), new T.ShaderMaterial({ uniforms: u, vertexShader: VS, fragmentShader: RF, transparent: true, side: T.DoubleSide, depthWrite: false })); this.band.renderOrder = 2; this.g.add(this.band); }
    this.ready = this.fetch(K, u, no); stage.draw(); return this.ready;
  }
  async fetch(K, u, no) {
    const live = () => no === this.no && this.u === u, c = (await conf())[K.id] || {}, mine = t => { if (live()) { this.big.push(t); stage.draw(); return true; } t.dispose(); };
    const S = load(K.id + '-s.webp', { keep: true }).then(t => { if (live()) { u.a.value = t; stage.draw(); } }), R = c.r ? load(K.id + '-r.png', { keep: true, line: true }).then(t => { if (live()) { u.rg.value = t; stage.draw(); } }) : 0; await Promise.all([S, R]);
    await Promise.all([load(K.id + '.webp').then(t => { if (mine(t)) { stage.r.initTexture?.(t); u.b.value = t; this.qW = 1; } }), c.n ? load(K.id + '-n.jpg', { data: true }).then(t => { if (mine(t)) { stage.r.initTexture?.(t); u.nm.value = t; u.H.value.set(c.n[1], c.n[2], c.n[0], 1); this.nW = 1; } }) : 0]);
  }
  clear() { this.no = (this.no || 0) + 1; for (const t of this.big || []) t.dispose(); this.big = []; this.qW = this.nW = 0; for (const m of [this.ball, this.band]) if (m) { this.g.remove(m); m.geometry.dispose(); m.material.dispose(); } this.ball = this.band = this.u = null; }
  close(now) { if (!this.busy) return; this.on = false; this.dir = -1; if (now) { this.t = 0; this.done(); } stage.draw(); }
  done() { const s = this.sky; if (this.from) { s.az = s.azW = this.from.az; s.alt = s.altW = this.from.alt; s.fov = s.fovW = this.from.fov; } this.from = null; this.clear(); this.pose(0); this.closed?.(); }
  // 回到原本的樣子
  reset() { this.home = true; this.zW = 1; this.thW = this.th0; this.w = [0, 0]; stage.draw(); }
  get moved() { return 2 * Math.acos(Math.min(1, Math.abs(this.U.w))) > .03 || Math.abs(this.thW - this.th0) > 1 || Math.abs(this.zW - 1) > .04; }
  sun(th) { this.home = false; this.thW = th; stage.draw(); }
  spin(dx, dy) { const s = 1 / (this.px * this.z), q = new T.Quaternion(); this.U.premultiply(q.setFromAxisAngle(this.ax.U, dx * s)).premultiply(q.setFromAxisAngle(this.ax.R, dy * s)).normalize(); }
  pose(k) { const s = this.sky; s.u.sp.value = k; s.r1.position.y = s.r2.position.y = -k * k * 1600; s.r1.visible = s.r2.visible = k < .98; }
  tick(dt) {
    if (!this.busy) return false; let more = false; const s = this.sky, u = this.u, still = matchMedia('(prefers-reduced-motion:reduce)').matches;
    if (this.dir) { this.t = clamp(this.t + this.dir * dt / (still ? .3 : this.dir > 0 ? 1.7 : 1.25), 0, 1); more = true; if (this.t >= 1) this.dir = 0; if (this.dir < 0 && this.t < .42) this.nearly?.(); if (this.t <= 0) { this.dir = 0; this.done(); return true; } }
    const e = ease(clamp(this.t / .8, 0, 1)), f = this.from, o = this.to; s.az = s.azW = lerp(f.az, o.az, e); s.alt = s.altW = lerp(f.alt, o.alt, e); s.fov = s.fovW = lerp(f.fov, o.fov, e); s.vx = 0; this.pose(sm(.08, .7, this.t));
    this.e = ease(clamp((this.t - .3) / .7, 0, 1));
    const hot = Math.hypot(...this.w); if (!this.held && hot > 4) { this.spin(this.w[0] * dt, this.w[1] * dt); const q = Math.exp(-2.2 * dt); this.w[0] *= q; this.w[1] *= q; more = true; }
    if (this.home) { this.U.slerp(new T.Quaternion(), 1 - Math.exp(-6 * dt)); if (2 * Math.acos(Math.min(1, Math.abs(this.U.w))) > .002) more = true; else { this.U.identity(); this.home = false; } }
    const go = (k, r, eps) => { const v = damp(this[k], this[k + 'W'], r, dt); if (Math.abs(v - this[k + 'W']) > eps) { this[k] = v; more = true; } else this[k] = this[k + 'W']; }; go('z', 14, .001); go('th', 14, .02);
    if (u) { for (const [n, w] of [['q', this.qW], ['nq', this.nW]]) { const v = u[n]; if (v.value !== w) { v.value = Math.min(w, v.value + dt / .5); more = true; } } }
    // 畫面上留給星球的地方：上面是按鈕，下面是卡片
    const b = this.box, W = stage.w - b.l - b.r, H = stage.h - b.t - b.b, cx = b.l + W / 2 - stage.w / 2, cy = b.t + H / 2 - stage.h / 2, R = this.K.ring ? Math.min(W * .47 / this.K.ring[1], H * .4) : Math.min(W * .405, H * .43); this.px = this.px && this.t > .5 ? damp(this.px, R, 10, dt) : R; if (Math.abs(this.px - R) > .3) more = true;
    for (const [k, v] of [['sx', cx], ['sy', cy]]) { this[k] = this.t > .5 && !this.fresh ? damp(this[k], v, 10, dt) : v; if (Math.abs(this[k] - v) > .3) more = true; }
    return more;
  }
  paint(r) {
    const u = this.u; if (!this.busy || !u) return; const c = this.cam, k = this.e, d = 10; if (k <= 0) return;
    c.quaternion.copy(this.sky.camera.quaternion); c.aspect = stage.w / stage.h; c.setViewOffset(stage.w, stage.h, -this.sx * this.off, -this.sy * this.off, stage.w, stage.h); c.updateMatrixWorld();
    const ta = this.px * this.z * k * 2 / stage.h * Math.tan(c.fov * D / 2), rad = d * Math.sin(Math.atan(ta)); this.g.position.copy(this.v).multiplyScalar(d); this.g.scale.setScalar(Math.max(rad, 1e-4)); this.Q.copy(this.U).multiply(this.Q0); this.g.quaternion.copy(this.Q); this.g.updateMatrixWorld(true);
    const t = this.th * D, L = new T.Vector3().addScaledVector(this.ax.X, this.lr * Math.sin(t)).addScaledVector(this.ax.Y, this.ly).addScaledVector(this.ax.B, this.lr * Math.cos(t)), inv = this.Q.clone().invert(); u.L.value.copy(L).applyQuaternion(inv).normalize(); u.E.value.copy(this.v).multiplyScalar(-d / Math.max(rad, 1e-4)).applyQuaternion(inv); u.k.value = sm(0, .25, k);
    this.halo.visible = this.K.kd === 2; if (this.halo.visible) { this.halo.position.copy(this.g.position); this.halo.quaternion.copy(c.quaternion); this.halo.scale.setScalar(rad * 4); this.halo.material.uniforms.k.value = u.k.value; }
    r.autoClear = false; r.clearDepth(); r.render(this.scene, c); r.autoClear = true;
  }
  get off() { return ease(clamp(this.t / .8, 0, 1)); } // 星空的鏡頭也照這個比例偏過去，星星才會剛好長成那顆球
  // 手指
  down(e, P) { this.held = true; this.w = [0, 0]; this.home = false; const a = [...P.values()]; this.f = P.size >= 2 ? { d: Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y), z: this.zW } : { x: e.clientX, y: e.clientY, t: performance.now() }; }
  move(e, P) { const f = this.f; if (!f) return; const a = [...P.values()]; if (P.size >= 2 && f.d) { this.zW = clamp(f.z * Math.hypot(a[0].x - a[1].x, a[0].y - a[1].y) / f.d, .7, this.max); stage.draw(); return; } if (f.d) return; const n = performance.now(), dt = Math.max(8, n - f.t), dx = e.clientX - f.x, dy = e.clientY - f.y; this.spin(dx, dy); f.x = e.clientX; f.y = e.clientY; f.t = n; this.w = [lerp(this.w[0], dx / dt * 1000, .5), lerp(this.w[1], dy / dt * 1000, .5)]; stage.draw(); }
  up(e, P) { if (!P.size) { this.held = false; if (this.f && !this.f.d && performance.now() - this.f.t > 90) this.w = [0, 0]; this.f = null; } else { const q = [...P.values()][0]; this.f = { x: q.x, y: q.y, t: performance.now() }; this.w = [0, 0]; } stage.draw(); }
  wheel(e) { this.home = false; this.zW = clamp(this.zW * Math.exp(-e.deltaY * .0014), .7, this.max); stage.draw(); }
  get max() { return this.K?.ring ? 7 : 4.5; }
}
export const warm = () => { for (const k in KIT) load(KIT[k].id + '-s.webp', { keep: true }).catch(() => {}); conf().catch(() => {}); };
