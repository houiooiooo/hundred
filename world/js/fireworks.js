// 跨年煙火（主編 2026-12-31「做個煙火，這兩日限定，在整個百千世界放」）：台北時間 12/31 00:00 起；同一天 15:36 他改「放到1月11日的1:11分好了」，2027-01-11 01:11 自己收掉。
// 整個拿掉：刪這個檔、app.js 的 import、stage.js 的 this.fire 那一句。先看用 ?fw=1，關掉用 ?fw=0。
// 沒有聲音。路、書世界、動物世界、家（屋子外面）。每一朵是一個 mesh、一次繪製；同時最多六朵；畫面沒在畫就不算時間。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';

const FROM = Date.parse('2026-12-31T00:00:00+08:00'), TO = Date.parse('2027-01-11T01:11:00+08:00'), NOON = Date.parse('2027-01-01T00:00:00+08:00'), Q = new URLSearchParams(location.search).get('fw');
const open = () => Q === '0' ? false : Q === '1' || Date.now() >= FROM && Date.now() < TO, big = () => { const d = Date.now() - NOON; return d >= 0 && d < 3e5; }; // 1/1 00:00 起五分鐘放得密一點
const calm = matchMedia?.('(prefers-reduced-motion:reduce)').matches, R1 = Math.random, rr = (a, b) => a + (b - a) * R1(), of = L => L[Math.floor(R1() * L.length)], TAU = Math.PI * 2, clamp = (v, a, b) => Math.max(a, Math.min(b, v)), sm = (a, b, v) => { v = clamp((v - a) / (b - a), 0, 1); return v * v * (3 - 2 * v); };

// ── 形狀：每顆星往哪裡飛（x 右、y 上、z 朝鏡頭）、快慢、第幾種顏色 ──
const ball = (n, r0 = .86, c = () => 0) => Array.from({ length: n }, (_, i) => { const y = 1 - 2 * (i + .5) / n, a = i * 2.39996, r = Math.sqrt(1 - y * y), k = rr(r0, 1); return [Math.cos(a) * r * k, y * k, Math.sin(a) * r * k, c(i)]; });
const line = (P, gap, c = 0, shut) => { const o = []; if (shut) P = [...P, P[0]]; let left = 0; for (let i = 1; i < P.length; i++) { const [x, y] = P[i - 1], dx = P[i][0] - x, dy = P[i][1] - y, l = Math.hypot(dx, dy); let s = left; for (; s < l; s += gap) o.push([x + dx * s / l, y + dy * s / l, 0, c]); left = s - l; } return o; };
const curve = (P, shut, m = 12) => { const n = P.length, o = [], g = i => shut ? P[(i + n) % n] : P[clamp(i, 0, n - 1)]; for (let i = 0; i < (shut ? n : n - 1); i++) for (let j = 0; j < m; j++) { const t = j / m, [a, b, c, d] = [g(i - 1), g(i), g(i + 1), g(i + 2)]; o.push([0, 1].map(k => .5 * (2 * b[k] + (c[k] - a[k]) * t + (2 * a[k] - 5 * b[k] + 4 * c[k] - d[k]) * t * t + (3 * b[k] - a[k] - 3 * c[k] + d[k]) * t ** 3))); } if (!shut) o.push(P[n - 1]); return o; };
const both = P => [...P, ...P.map(([x, y]) => [-x, y]).reverse()], oval = (x, y, a, b, n, c) => Array.from({ length: n }, (_, i) => [x + Math.cos(i / n * TAU) * a, y + Math.sin(i / n * TAU) * b, 0, c]);
const KIND = {
  peony: { L: () => ball(230), life: 2.5, tau: .34, g: .34, k: 2.5, w: 1 },
  double: { L: () => [...ball(170), ...ball(80, .5, () => 1).map(p => [p[0] * .55, p[1] * .55, p[2] * .55, 1])], life: 2.5, tau: .3, g: .32, k: 2.7, w: 1 },
  willow: { L: () => ball(150, .7), life: 3.9, tau: 1.15, g: .52, k: 1.75, w: .8, gold: 1 },
  ring: { L: () => { const a = rr(.25, .5), e = rr(-.6, .6), C = Math.cos(e), S = Math.sin(e); return [...Array.from({ length: 84 }, (_, i) => { const t = i / 84 * TAU, x = Math.cos(t) * 1.12, y = Math.sin(t) * a, z = Math.sin(t); return [x * C - y * S, x * S + y * C, z, 0]; }), ...ball(76, .9, () => 1).map(p => [p[0] * .52, p[1] * .52, p[2] * .52, 1])]; }, life: 2.6, tau: .3, g: .26, k: 2.8, w: 1 },
  cat: { L: () => [...line(curve(both([[.0, .5], [.3, .56], [.5, 1], [.78, .5], [.86, .02], [.62, -.48], [.2, -.7]]), 1), 0.055, 0, 1), ...oval(.34, .06, .09, .14, 7, 1), ...oval(-.34, .06, .09, .14, 7, 1), ...line([[-.08, -.2], [.08, -.2], [0, -.29]], .07, 1, 1), ...[-1, 1].flatMap(s => [[.1, .02], [-.02, -.02], [-.14, -.08]].flatMap(([a, b]) => line([[s * .62, -.2 + a * .9], [s * 1.2, -.2 + a * 1.4 + b]], .12, 1)))], life: 3.2, tau: .2, g: .12, k: 4.2, w: 1.1, flat: 1 },
  dog: { L: () => [...line(curve(both([[0, .3], [.16, .32], [.3, .62], [.56, 1.16], [.62, .7], [.52, .2], [.42, -.16], [.24, -.6], [.12, -.8]]), 1), 0.055, 0, 1), ...oval(.23, .02, .065, .065, 5, 1), ...oval(-.23, .02, .065, .065, 5, 1), ...oval(0, -.6, .1, .07, 8, 1), ...line([[.44, .92], [.34, .5]], .1, 1), ...line([[-.44, .92], [-.34, .5]], .1, 1)], life: 3.2, tau: .2, g: .12, k: 4.2, w: 1.1, flat: 1 },
  whale: { L: () => [...line(curve([[-1.05, -.02], [-.9, .3], [-.45, .46], [.05, .38], [.5, .12], [.82, .1], [1.0, .42], [1.24, .5], [1.1, .16], [1.26, -.12], [.98, -.06], [.72, -.16], [.3, -.42], [-.3, -.5], [-.85, -.36]], 1), 0.055, 0, 1), ...oval(-.68, .04, .05, .05, 5, 1), ...line(curve([[-1.0, -.12], [-.7, -.16], [-.42, -.08]]), .09, 1), ...line(curve([[-.35, .52], [-.36, .78], [-.55, .98], [-.74, .86]]), .085, 1), ...line(curve([[-.35, .52], [-.32, .78], [-.12, .98], [.06, .86]]), .085, 1)], life: 3.2, tau: .2, g: .12, k: 4.2, w: 1.1, flat: 1 },
};
// 夜裡是光，白天是顏料一樣的彩煙（顏色深、慢慢暈開），中間的時刻兩種各一點
const NIGHT = [['#ffb84d', '#ff6a3c'], ['#ff7d92', '#ffd1a1'], ['#7fe0c2', '#6fa8ff'], ['#b89bff', '#ff9ad0'], ['#ffe9c2', '#8fc4ff'], ['#ff5d4a', '#ffd76a']], DAY = [['#c8321f', '#e79a1b'], ['#1f4d9e', '#2f9a86'], ['#d8527a', '#7a4fa8'], ['#1d7f66', '#d9a016'], ['#6a48a6', '#d44a35'], ['#d97a12', '#b4283c']];

const N = 9, base = (() => { const p = [], ix = []; for (let i = 0; i < N; i++) { const y = i === 0 ? -1 : (i - 1) / (N - 2); p.push(-1, y, 0, 1, y, 0); if (i) { const a = i * 2; ix.push(a - 2, a - 1, a, a - 1, a + 1, a); } } return { p: new T.Float32BufferAttribute(p, 3), i: ix }; })(), quad = new T.PlaneGeometry(2, 2);
function geo(L) { const g = new T.InstancedBufferGeometry(), a = new Float32Array(L.length * 4), e = new Float32Array(L.length); L.forEach((q, i) => { a.set(q, i * 4); e[i] = R1(); }); g.setAttribute('position', base.p); g.setIndex(base.i); g.setAttribute('d', new T.InstancedBufferAttribute(a, 4)); g.setAttribute('e', new T.InstancedBufferAttribute(e, 1)); g.instanceCount = L.length; return g; }
const VS = `attribute vec4 d;attribute float e;uniform vec3 c;uniform mat3 B;uniform float R,t,life,g,k,tau,wd,px,day,up,H;varying vec2 q;varying vec4 col;uniform vec3 A0,A1;
vec3 P(float u){if(up>.5){float s=clamp(u/up,0.,1.);float h=1.-pow(1.-s,1.8);return c+vec3(sin(s*9.+e*6.)*.012*R,(h-1.)*H,cos(s*7.)*.012*R);}float x=1.-exp(-k*u);return c+B*d.xyz*R*x*(.97+.06*e)-vec3(0.,1.,0.)*g*R*(u-x/k);}
void main(){float y=position.y,s=max(y,0.),T=tau*(.75+.5*e),u=max(t-s*T,0.);vec4 a=projectionMatrix*viewMatrix*vec4(P(u),1.),b=projectionMatrix*viewMatrix*vec4(P(u+.03),1.);float asp=projectionMatrix[1][1]/projectionMatrix[0][0];vec2 m=b.xy/b.w-a.xy/a.w;m.x*=asp;m=length(m)>1e-5?normalize(m):vec2(0.,1.);
float w=R*wd*projectionMatrix[1][1]/a.w*mix(1.,.95+t*.8,day);w=max(w,px);w*=1.-.45*s;vec2 o=vec2(-m.y,m.x)*position.x*w-m*min(y,0.)*w;o.x/=asp;a.xy+=o*a.w;gl_Position=a;q=vec2(position.x,y);
float f=up>.5?1.-smoothstep(up-.12,up+.1,t):(1.-smoothstep(life*.52,life,t+e*life*.22))*smoothstep(0.,.05,t)*mix(.4,1.,smoothstep(0.,.3,t));float tw=up>.5?.8+.2*sin(t*50.):mix(1.,.55+.45*sin(t*26.+e*80.),smoothstep(life*.35,life*.75,t)*(1.-day));
vec3 h=d.w>.5?A1:mix(A0,A1,smoothstep(.25,.75,t/life+e*.2-.1));h=mix(h,vec3(1.,.9,.72),(1.-day)*(1.-smoothstep(.02,.32,t))*.6);col=vec4(h,f*tw);}`;
const FS = `varying vec2 q;varying vec4 col;uniform float day;
void main(){float r=length(vec2(q.x,min(q.y,0.))),s=max(q.y,0.);float core=exp(-r*r*14.),halo=exp(-r*r*3.6)-.027;float tail=pow(1.-s,mix(1.5,.9,day));vec3 k=pow(col.rgb,vec3(.4545));vec3 n=(k*(halo*.5+core*.75)+vec3(1.,.95,.86)*pow(core,3.)*(1.-smoothstep(0.,.3,s))*.3)*tail*col.a;float a=clamp(halo*1.2,0.,1.)*tail*col.a*mix(.72,.66,day);gl_FragColor=vec4(mix(n,k*a,day),a);}`;
// 炸開那一下的光暈（flat：照在路面上的那一圈）。慢慢亮、慢慢暗，不閃
const VG = 'uniform vec3 c;uniform float r,flat_;varying vec2 q;void main(){q=position.xy;vec4 v;if(flat_>.5)v=viewMatrix*vec4(c+vec3(q.x,0.,q.y)*r,1.);else{v=viewMatrix*vec4(c,1.);v.xy+=q*r;}gl_Position=projectionMatrix*v;}', FG = 'uniform vec3 col;uniform float o,day;varying vec2 q;void main(){float a=max(0.,1.-length(q));a=a*a*(3.-2.*a)*a*o;gl_FragColor=vec4(pow(col,vec3(.4545))*a,a*day);}';
const mat = (v, f, u) => new T.ShaderMaterial({ vertexShader: v, fragmentShader: f, uniforms: u, transparent: true, depthWrite: false, side: T.DoubleSide, blending: T.CustomBlending, blendSrc: T.OneFactor, blendDst: T.OneMinusSrcAlphaFactor, premultipliedAlpha: true, toneMapped: false, fog: false });
const U = v => ({ value: v }), M = new T.Matrix4(), X = new T.Vector3(), Y = new T.Vector3(), Z = new T.Vector3(), D = new T.Vector3(), O = new T.Vector3(), last = new T.Vector3();
class Shell {
  constructor(G) {
    const u = this.u = { c: U(new T.Vector3()), B: U(new T.Matrix3()), R: U(1), t: U(0), life: U(2), g: U(.3), k: U(2), tau: U(.3), wd: U(.02), px: U(.003), day: U(0), up: U(0), H: U(1), A0: U(new T.Color()), A1: U(new T.Color()) };
    this.m = new T.Mesh(quad, mat(VS, FS, u)); this.gl = [0, 1].map(f => new T.Mesh(quad, mat(VG, FG, { c: U(new T.Vector3()), r: U(1), flat_: U(f), col: u.A0, o: U(0), day: U(0) }))); for (const m of [this.m, ...this.gl]) { m.frustumCulled = false; m.renderOrder = 7; m.raycast = () => { }; m.visible = false; m.castShadow = m.receiveShadow = false; m.userData.air = true; G.add(m); } this.gl[1].renderOrder = 2;
  }
  go(kind, at, R, H, day, cam, floor) {
    const K = KIND[kind], u = this.u, P = of(day > .5 ? DAY : NIGHT), gold = K.gold && day < .5; this.K = K; this.on = 1; this.t = 0; this.rise = clamp(.95 + H / R * .12, 1, 1.5); this.floor = floor; this.R = R; this.geo = K.geo ||= geo(K.L());
    u.c.value.copy(at); u.R.value = R; u.H.value = H; u.day.value = day; u.A0.value.set(gold ? '#ffc46a' : P[0]); u.A1.value.set(gold ? '#ff9a3d' : P[1]); cam.matrixWorld.extractBasis(X, Y, Z); if (!K.flat && !floor) { X.set(1, 0, 0); Y.set(0, 1, 0); Z.set(0, 0, 1); } M.makeBasis(X, Y, Z); u.B.value.setFromMatrix4(M); this.m.geometry = RISE; u.up.value = this.rise; u.tau.value = .42; u.wd.value = .03; this.m.visible = true; this.step(0);
  }
  step(dt) {
    const u = this.u, K = this.K; this.t += dt; const b = this.t - this.rise; if (b > .06 && u.up.value) { u.up.value = 0; this.m.geometry = this.geo; Object.assign(u.life, { value: K.life }); u.g.value = K.g; u.k.value = K.k; u.wd.value = .024 * K.w * (K.flat ? 1.75 : 1); } if (!u.up.value) u.tau.value = K.tau * (1 + .8 * u.day.value) ; u.t.value = u.up.value ? this.t : b; u.px.value = 1.7 / Math.max(200, stage.h || 700);
    const L = u.day.value, o = b < 0 ? 0 : sm(0, .16, b) * (1 - sm(.15, K.life * .8, b)); this.gl.forEach((m, i) => { const v = m.material.uniforms; m.visible = o > .004 && (!i || this.floor && L < .6); v.o.value = o * (i ? .2 * (1 - L) : L > .5 ? .1 : .2) * (calm ? .4 : 1); v.day.value = L; v.r.value = this.R * (i ? 2.4 : 1.35); v.c.value.copy(u.c.value); if (i) v.c.value.y = .035; });
    if (b > K.life) this.stop();
  }
  stop() { this.on = 0; this.m.visible = false; this.gl.forEach(m => { m.visible = false; }); }
}
const RISE = geo([[0, 0, 0, 0], [0, 0, 0, 0]]), G = new T.Group(), S = []; G.name = 'fireworks'; let wait = 1.2, burst = 0, side = 1, solo = false, slow = 0, bag = [], home = null;
const lum = c => { const [r, g, b] = c.isColor ? [c.r, c.g, c.b] : [c.x, c.y, c.z]; return .3 * r + .59 * g + .11 * b; };
const tone = v => v.zoo ? 1 - sm(.1, .5, v.now?.n || 0) : sm(.07, .36, lum(v.roof ? v.scene.background : v.dome ? v.dome.material.uniforms.sM.value : v.day && v.scene.fog ? v.scene.fog.color : v.scene.background?.isColor ? v.scene.background : { x: .8, y: .8, z: .8 })); // 天有多亮（線性）
const place = v => v.zoo ? 'zoo' : v.dome && v.hero ? 'land' : v.day && v.car ? 'road' : v.roof && v.relics !== undefined ? 'home' : null;
const next = () => { if (!bag.length) { bag = ['peony', 'willow', 'ring', 'double', 'peony', 'willow', of(['cat', 'dog', 'whale'])]; for (let i = bag.length; i-- > 1;) { const j = Math.floor(R1() * (i + 1)); [bag[i], bag[j]] = [bag[j], bag[i]]; } } return bag.pop(); };
function launch(v, w) {
  const C = v.camera, s = S.find(q => !q.on) || (S.length < (slow > 40 ? 3 : 6) && (S[S.length] = new Shell(G))); if (!s) return; const f = 1 / C.projectionMatrix.elements[5], asp = C.aspect, kind = next(), flat = KIND[kind].flat, day = tone(v); C.updateMatrixWorld(); O.setFromMatrixPosition(C.matrixWorld); C.getWorldDirection(Z);
  const ray = (x, y) => D.set(x, y, .5).unproject(C).sub(O).normalize(), yh = Z.y < -.98 ? 9 : D.copy(O).addScaledVector(X.set(Z.x, 0, Z.z).normalize(), 500).project(C).y, fit = Math.min(asp, 1) * f, sky = yh < .72 && w !== 'home'; let R, H, floor = false, x = flat ? rr(-.2, .2) : (side = -side) * rr(.08, .66);
  if (sky) { const top = .95 - Math.min(asp, 1) * (flat ? .5 : .3), y = rr(Math.min(Math.max(yh + .22, .1), top), top); ray(x, y); const d = Math.min(62, C.far * .7); D.multiplyScalar(d / -D.dot(Z.set(0, 0, 1).transformDirection(C.matrixWorld))); R = d * fit * (flat ? rr(.34, .42) : rr(.36, .6)) * (KIND[kind].gold ? 1.15 : 1); D.add(O); H = Math.max(R * 1.3, D.y - (O.y - 2)); }
  else { const h = v.H, inn = () => { const l = -O.y / D.y, a = O.x + D.x * l, b = O.z + D.z * l; return Math.abs(a) < h.W / 2 + .9 && Math.abs(b) < h.D / 2 + .9; }; let n = 0; if (w === 'home') do ray(x = rr(-.9, .9), rr(-.95, .95)); while ((D.y > -.05 || inn()) && ++n < 24); else ray(x, Math.abs(x) < .3 || w !== 'road' ? rr(.4, .74) : rr(-.05, .78)); if (D.y > -.05 || n > 23) return; /* 家：放在屋子外面，不蓋到屋裡；路上：不擋著查理 */ const d = -O.y / D.y, k = w === 'home' ? .965 : rr(.74, .84); D.multiplyScalar(d * k).add(O); R = d * k * fit * (w === 'home' ? rr(.26, .38) : flat ? rr(.36, .44) : rr(.42, .66)); H = w === 'home' ? R * 1.4 : D.y; floor = w === 'road'; }
  s.go(kind, D, R, H, day, C, floor || !sky);
  s.floor = floor; solo = !!flat;
}
stage.fire = (dt, v) => {
  if (!v || stage.soft) return; const w = place(v); if (!w || !open()) { if (G.parent) { S.forEach(s => s.stop()); if (!S.some(s => s.on)) G.removeFromParent(); } return; }
  const C = v.camera; if (G.parent !== v.scene) { v.scene.add(G); S.forEach(s => s.stop()); wait = 1.6; burst = 0; last.copy(C.position); }
  D.copy(C.position).sub(last); if (D.length() > 14 && dt < .2) S.forEach(s => s.on && s.u.c.value.add(D)); last.copy(C.position); // 地是一整圈，接縫那一下跟著搬
  slow = dt > .034 ? Math.min(90, slow + 1) : Math.max(0, slow - .5); const k = dt * (calm ? .7 : 1); let on = 0; for (const s of S) if (s.on) { s.step(k); on++; }
  if (stage.lazy || stage.close || v.trip?.busy) return on > 0; wait -= dt; if (wait <= 0) { launch(v, w); const B = big(); if (solo) { solo = false; burst = 0; wait = rr(2.6, 3.4); /* 貓、狗、鯨魚自己一朵，看清楚了才放下一朵 */ } else if (burst > 0) { burst--; wait = rr(.28, .6); } else { wait = calm ? rr(6, 9) : B ? rr(.6, 1.3) : rr(1.5, 3.4); if (!calm && slow < 40 && R1() < (B ? .5 : .24)) burst = 2; } }
  return on > 0;
};
if (globalThis.__lab) globalThis.__fw = { S, KIND, launch: (v, kind) => { kind && bag.push(kind); launch(v, place(v)); }, hold: s => { wait = s; }, place, tone, G, get bag() { return bag; } };
export const fw = 1;
