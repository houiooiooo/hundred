// 合成獸的身體：整隻是一團會黏、會抖的肉，皮是主編的畫
export const MAX = 12, SKINS = [['blue', '藍', '#ece4d7', '#cdbfae'], ['red', '紅', '#dcd9d2', '#b9b1a8'], ['neon', '夜', '#15131f', '#06060c']];
const VS = `#version 300 es
in vec2 a;void main(){gl_Position=vec4(a,0,1);}`;
const FS = `#version 300 es
precision highp float;precision highp int;out vec4 O;
uniform vec2 S;uniform float K,tm,kk;uniform int N;uniform vec4 C[12],D[12],L[12],M[12],H[12],U[12],Q[12];uniform int ON;uniform vec4 OP[48],OC[48],OW[48],LT;uniform int BN;uniform vec4 BP[36],BT[36];uniform sampler2D X;uniform vec3 g0,g1;uniform float dark;
// C 位置 半徑 軟硬｜D 變形xy 亮度 睡｜L 拉到哪 有多長 相位｜M 管 弦 悶 張力｜H 碰到哪 多久 多大力｜U 畫的位置 角度 離地｜Q 手指壓xy 壓多深 肚子裡的東西
int I[7];int n;
float smn(float a,float b,float k){float h=max(k-abs(a-b),0.)/k;return min(a,b)-h*h*h*k*(1./6.);}
float limb(vec3 p,int i,vec3 c,float R){vec4 l=L[i],m=M[i];vec2 ab=l.xy;float ln=length(ab)+.001;vec2 u=ab/ln,v=vec2(-u.y,u.x);vec2 q=p.xy-c.xy;float s=dot(q,u),t=clamp(s/ln,0.,1.),w=dot(q,v);float br=sin(3.1416*t);
 float th=mix(R*.62,2.6,smoothstep(0.,.34,t))+6.*smoothstep(.93,1.,t);float sw=abs(w-br*m.w*sin(l.w))-br*min(9.,ln*.05);
 float hb=mix(R*.66,R*.17+5.,smoothstep(0.,.5,t))+(R*.34+6.)*smoothstep(.66,1.,t)*smoothstep(.66,1.,t);
 float md=mix(R*.66,R*.36,smoothstep(0.,.45,t))+R*.12*smoothstep(.6,1.,t);
 float z=p.z-mix(c.z,max(14.,c.z*.8),t);float e=s-t*ln;float ds=length(vec3(sw,z,e))-th,dh=length(vec3(w,z,e*1.6))-hb,dm=length(vec3(w,z,e))-md;
 float d=(dh*m.x+ds*m.y+dm*m.z)/max(.001,m.x+m.y+m.z);if(m.x>.02){vec3 bp=vec3(p.xy-(c.xy+u*(ln+hb*.12)),p.z-max(14.,c.z*.8)-hb*.62);d=mix(d,max(d,hb*.74-length(bp)),m.x);}return d*.8;}
float cell(vec3 p,int i){vec4 c=C[i],f=D[i],h=H[i],k=Q[i];vec3 o=vec3(c.xy,U[i].w);vec3 q=p-o;float e=length(f.xy);if(e>.002){float a=.5*atan(f.y,f.x);vec2 u=vec2(cos(a),sin(a));float s=dot(q.xy,u),t=dot(q.xy,vec2(-u.y,u.x));q.xy=u*s/(1.+e)+vec2(-u.y,u.x)*t*(1.+e*.6);q.z*=1.+e*.4;}
 q.z/=.93;float r=c.z;q.x*=1.-.12*q.y/r+.01;q.y*=.95;float d=length(q)-r;d*=.9;float rl=length(p.xy-c.xy-h.xy);if(h.w>.004)d-=h.w*r*sin(rl*mix(.30,.13,c.w)*60./(r+24.)-h.z*mix(52.,30.,c.w))*exp(-rl/r*1.1)*exp(-h.z*mix(7.,3.6,c.w))*smoothstep(0.,.03,h.z);
 if(k.z>.01)d+=k.z*exp(-dot(p.xy-c.xy-k.xy,p.xy-c.xy-k.xy)/(r*r*.12+120.))*smoothstep(0.,r*.4,q.z);
 if(k.w>.01){vec3 b=q/r;d-=k.w*r*.075*(sin(b.x*7.+tm*3.1)*sin(b.y*6.-tm*2.3)+sin(b.z*8.+b.x*4.+tm*2.7)*.6);}
 if(L[i].z>.5)d=smn(d*.85,limb(p,i,o,r),r*.42);return d;}
float mp(vec3 p){float d=1e5;for(int j=0;j<n;j++){float c=cell(p,I[j]);d=smn(d,c,kk);}return d;}
float flat2(vec2 p,int i){vec4 c=C[i];float d=length(p-c.xy)-c.z*(1.+length(D[i].xy)*.6);if(L[i].z>.5){vec2 q=p-c.xy,ab=L[i].xy;float t=clamp(dot(q,ab)/dot(ab,ab),0.,1.);float r=mix(mix(c.z*.6,5.,smoothstep(0.,.4,t)),mix(c.z*.6,c.z*.54+10.,t),M[i].x+M[i].z);d=min(d,length(q-ab*t)-r-M[i].w*M[i].y*.6);}return d;}
vec3 tex(vec3 p,int i,float lod){vec2 q=(p.xy-C[i].xy);float R=C[i].z,e=length(q)/R;q*=1.+.35*smoothstep(.35,1.,e);float a=U[i].z;q=mat2(cos(a),sin(a),-sin(a),cos(a))*q;return pow(textureLod(X,q/330.+U[i].xy,lod+1.6*smoothstep(.75,1.,e)).rgb,vec3(2.2));}
float hs(vec2 p){return fract(sin(dot(p,vec2(12.989,78.233)))*43758.545);}
vec3 env(vec3 r,float g){float b=smoothstep(.62,.12+.2*g,length(vec2((r.x+.40)*.9,r.y+.52)))*smoothstep(-.1,.5,r.z);float s=smoothstep(-.2,.9,-r.y)*.32;return vec3(1.,.97,.92)*(b*1.5+s)+vec3(.55,.6,.8)*.12*smoothstep(.1,.9,r.y);}
void main(){vec2 p=vec2(gl_FragCoord.x,S.y*K-gl_FragCoord.y)/K;n=0;float f=1e5,sh=0.,ao=0.,zt=0.;vec3 gl=vec3(0);
 for(int i=0;i<N;i++){float d=flat2(p,i),R=C[i].z;if(d<R*(.14+Q[i].w*.1)+34.&&n<7){I[n++]=i;zt=max(zt,U[i].w+R*1.12);}f=min(f,d);float pr=R*.42+10.;float s=flat2(p-vec2(.26,.34)*R-3.,i);sh=max(sh,(1.-smoothstep(-pr*.9,pr,s))*.62);ao=max(ao,(1.-smoothstep(-4.,R*.34+6.,d))*.5);if(D[i].z>.01||dark>.5){float w=D[i].z*.9+dark*.08;gl+=tex(vec3(C[i].xy+(p-C[i].xy)*min(1.,R*.8/max(1.,length(p-C[i].xy))),0.),i,7.)*w*exp(-max(d,0.)/(R*.5+12.));}}
 vec2 uv=p/S;float side=smoothstep(.05,.95,uv.x);vec3 g=mix(g0,g1,.55*smoothstep(.2,1.25,length((uv-vec2(.42,.36))*vec2(1.,1.25))));float gr=hs(floor(p*K*.7))-.5;g*=1.+gr*mix(.05,.012,side)+(1.-side)*.012*sin(p.y*1.9+sin(p.x*.05)*2.);g+=side*side*.05*smoothstep(.75,1.,sin((p.x*.6-p.y)*.012+1.2));
 g=pow(g,vec3(2.2));{float lr=length((p-LT.xy)*vec2(1.,.94)),lo=1.-smoothstep(LT.z*.84,LT.z*1.14+4.,lr),hl=exp(-pow(max(0.,lr-LT.z)/(LT.z*.35+20.),2.));if(dark>.5)g=g*.8+vec3(.075,.065,.13)*lo*(.75+.5*LT.w)+vec3(.02,.02,.045)*hl;else g*=mix(vec3(.47,.46,.48),vec3(1.10,1.06,.99)*(1.+.07*LT.w),lo*.88+hl*.12);} // 背後的光：多大就是多大聲，跟著拍子跳一下
 vec3 col=g*(1.-sh*(dark>.5?.8:.72))*(1.-ao*.55)+gl*(dark>.5?.55:.16);
 if(n>0){float z=zt+2.,md=1e4,zm=0.;bool hit=false;vec3 q=vec3(p,z);for(int s=0;s<36;s++){q.z=z;float d=mp(q);if(d<md){md=d;zm=z;}if(d<.25){hit=true;break;}z-=max(d*.92,.45);if(z<0.)break;}
  float al=hit?1.:1.-smoothstep(.1,1.5/K+.25,md);if(al>.003&&zm>=0.){q.z=zm;vec2 e=vec2(.9,-.9);vec3 nn=normalize(e.xyy*mp(q+e.xyy)+e.yyx*mp(q+e.yyx)+e.yxy*mp(q+e.yxy)+e.xxx*mp(q+e.xxx));
   float w1=1e5,w2=1e5;int a=I[0],b=I[0];for(int j=0;j<n;j++){float d=cell(q,I[j]);if(d<w1){w2=w1;b=a;w1=d;a=I[j];}else if(d<w2){w2=d;b=I[j];}}
   float t=n>1?.5*exp(-max(0.,w2-w1)/max(3.,kk*.3)):0.;float lod=log2(1024./330./K)-.2;lod=max(0.,lod);vec3 A=mix(tex(q,a,lod),tex(q,b,lod),t);float hd=mix(C[a].w,C[b].w,t),lv=mix(D[a].z,D[b].z,t),zz=mix(D[a].w,D[b].w,t);
   float lum=dot(A,vec3(.3,.6,.1));vec2 bx=vec2(dFdx(lum),-dFdy(lum));nn=normalize(nn+vec3(-bx*mix(1.6,.7,hd),0.)*.9);
   vec3 ld=normalize(vec3(-.48,-.62,.78)),v=vec3(0,0,1);float nl=dot(nn,ld),wr=clamp((nl+.45)/1.45,0.,1.),fr=pow(1.-clamp(nn.z,0.,1.),3.);float occ=clamp(.35+.65*zm/max(1.,zt*.8),0.,1.);
   vec3 sk=mix(vec3(.55,.42,.40),vec3(1.),wr);vec3 c=A*(wr*wr*1.12*vec3(1.,.96,.9)+.22*occ*vec3(.9,.95,1.1)+.13*max(0.,nn.y)*g*2.)*sk;c+=A*A*mix(.05,.30,hd)*(1.-abs(nn.z))*.9+A*fr*mix(.05,.35,hd);
   vec3 hf=normalize(ld+v);float ss=pow(max(0.,dot(nn,hf)),mix(9.,260.,hd));c+=ss*mix(.05,1.1,hd);vec3 rr=reflect(-v,nn);c+=env(vec3(rr.xy,rr.z),hd)*mix(.015,.34,hd*hd)*(.3+fr*1.6);
   c+=A*lv*(dark>.5?1.5:.75)*(.35+.65*nn.z)+(dark>.5?A*.42:vec3(0));for(int j=0;j<ON;j++){vec4 o=OP[j],w=OW[j];int k=int(o.w+.5);if(k!=a&&(k!=b||t<.02))continue;vec2 v=p-C[k].xy-o.xy;float r=length(v),e=OC[j].a,an=atan(v.y,v.x);float rr=o.z*(.86+.3*e)*(1.+w.y*cos(w.x*an+w.z));float s=r/rr;vec3 h=OC[j].rgb;float in_=1.-smoothstep(.80,1.12,s);
   float u=r/o.z;c*=1.-.55*exp(-u*u*.32);c+=h*(.10+.75*e)*exp(-u*u*.42);c=mix(c,h*(.34+.95*e)+vec3(1.)*(.18+.9*e)*exp(-s*s*5.),in_*.9);c+=h*(.25+.6*e)*smoothstep(.16,0.,abs(s-.97))*.6;} // 肚子裡的光球，隔著皮透出來
   float gy=dot(c,vec3(.3,.6,.1));if(zz<0.){vec3 b_=1.-clamp(c,0.,1.);c=max(c,1.-b_*mix(vec3(1.),b_,-zz*.75));}else c=mix(c,vec3(gy)*.5+g*.10,zz*.86);col=mix(col,c,al);}}
 for(int j=0;j<BN;j++){vec4 b=BP[j],q=BT[j];vec2 v=p-b.xy;float R=b.z;vec2 u=vec2(p.x-q.x,p.y-clamp(p.y,q.z,q.y));float gd=length(u),ga=(.48+.45*q.w);col*=1.-ga*.75*smoothstep(2.1,.7,gd);col+=ga*.10*smoothstep(1.5,.3,length(u-vec2(1.6,1.)));if(abs(v.x)>R*2.2||abs(v.y)>R*2.2)continue;
  col*=1.-.62*smoothstep(R*1.55,R*.75,length(v-vec2(.2,.3)*R));float r=length(v);if(r<R+1.){vec3 nn=vec3(v/R,sqrt(max(.0,1.-r*r/(R*R))));vec3 ld=normalize(vec3(-.48,-.62,.78));float wr=clamp((dot(nn,ld)+.3)/1.3,0.,1.),fr=pow(1.-nn.z,3.);vec3 e=env(reflect(vec3(0,0,-1),nn),1.);float sp=pow(max(0.,dot(nn,normalize(ld+vec3(0,0,1)))),180.)*2.4;vec3 c;if(b.w<.5)c=vec3(.78,.46,.12)*(.10+.75*wr*wr+e*1.5+fr*.7)+sp*vec3(1.,.9,.6);else if(b.w<1.5)c=vec3(.012,.013,.02)+e*.55+fr*vec3(.16,.2,.32)+sp;else c=vec3(.80,.74,.70)*(.20+.85*wr)+e*.28+fr*vec3(.25,.18,.26)+sp*.8;col=mix(col,c,smoothstep(R+.6,R-.6,r));}} // 效果珠和它的溝
 col=col/(1.+max(0.,max(col.r,max(col.g,col.b))-.92)*.6);O=vec4(pow(max(col,0.),vec3(1./2.2)),1.);}`;
export class Skin {
  constructor(cv) {
    this.cv = cv; const g = this.g = cv.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' }); if (!g) throw { code: 'gl' }; cv.addEventListener('webglcontextlost', e => { e.preventDefault(); this.lost = true; }); cv.addEventListener('webglcontextrestored', () => { this.lost = false; this.make(); this.load(this.name); }); this.O = [0, 0, 0].map(() => new Float32Array(192)); this.BP = new Float32Array(144); this.BT = new Float32Array(144); this.make(); this.q = Math.min(2, devicePixelRatio || 1); this.ms = 0; this.k = 0; this.D = 'CDLMHUQ'.split('').map(() => new Float32Array(MAX * 4));
  }
  make() {
    const g = this.g, P = g.createProgram(); for (const [t, s] of [[g.VERTEX_SHADER, VS], [g.FRAGMENT_SHADER, FS]]) { const h = g.createShader(t); g.shaderSource(h, s); g.compileShader(h); if (!g.getShaderParameter(h, g.COMPILE_STATUS) && !g.isContextLost()) throw new Error(g.getShaderInfoLog(h)); g.attachShader(P, h); } g.bindAttribLocation(P, 0, 'a'); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS) && !g.isContextLost()) throw new Error(g.getProgramInfoLog(P)); g.useProgram(P); const b = g.createBuffer(); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 2, g.FLOAT, false, 0, 0);
    this.u = {}; for (const n of ['S', 'K', 'tm', 'kk', 'N', 'X', 'g0', 'g1', 'dark', 'LT', 'BN', 'BP', 'BT', 'ON', 'OP', 'OC', 'OW', ...'CDLMHUQ']) this.u[n] = g.getUniformLocation(P, 'CDLMHUQ OP OC OW BP BT'.includes(n) ? n + '[0]' : n); this.t = g.createTexture(); g.bindTexture(g.TEXTURE_2D, this.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([120, 130, 170, 255]));
  }
  async load(name) {
    const s = SKINS.find(q => q[0] === name) || SKINS[0]; this.name = s[0]; const h = c => [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16) / 255); this.g0 = h(s[2]); this.g1 = h(s[3]); this.dark = s[0] === 'neon' ? 1 : 0; const im = new Image(); im.src = `skin/${s[0]}.webp`; await im.decode(); if (this.name !== s[0]) return; const g = this.g; g.bindTexture(g.TEXTURE_2D, this.t); g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, im); g.generateMipmap(g.TEXTURE_2D); for (const [k, v] of [[g.TEXTURE_WRAP_S, g.MIRRORED_REPEAT], [g.TEXTURE_WRAP_T, g.MIRRORED_REPEAT], [g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]]) g.texParameteri(g.TEXTURE_2D, k, v);
  }
  size() { const w = this.cv.clientWidth, h = this.cv.clientHeight, W = Math.round(w * this.q), Hh = Math.round(h * this.q); if (this.cv.width !== W || this.cv.height !== Hh) { this.cv.width = W; this.cv.height = Hh; } this.w = w; this.h = h; }
  pace(ms) { if (ms > 100) return; this.ms += (ms - this.ms) * .05; if (++this.k > 70 && this.ms > 21 && this.q > 1) { this.q = Math.max(1, this.q - .35); this.k = 0; this.ms = 16; } } // 手機跟不上就把畫質調低，手感先
  draw(cells, t, kk, lt = [0, 0, 1e4, 0]) {
    if (this.lost) return; const g = this.g, u = this.u, n = Math.min(MAX, cells.length); this.size(); g.viewport(0, 0, this.cv.width, this.cv.height); const [C, D, L, M, H, U, Q] = this.D, [OP, OC, OW] = this.O; let on = 0, bn = 0;
    for (let i = 0; i < n; i++) { const c = cells[i], k = i * 4; C.set([c.x, c.y, c.r, c.h], k); D.set([c.ex, c.ey, c.glow, c.zs], k); L.set([c.lx, c.ly, c.ll, c.lp], k); M.set([c.wu, c.ws, c.wd, c.va], k); H.set([c.hx, c.hy, c.ht, c.hv], k); U.set([c.u, c.v, c.a, c.z], k); Q.set([c.px, c.py, c.pz, c.lump], k); for (const o of c.orbs || []) if (on < 48) { const q = on++ * 4; OP.set([o.x, o.y, o.r, i], q); OC.set([...(o.c || [1, 1, 1]), o.e * (1 - .85 * Math.max(0, c.zs))], q); OW.set([Math.round(o.n), .03 + .13 * o.e, o.p, 0], q); } for (const b of c.bd || []) if (bn < 36) { const q = bn++ * 4; this.BP.set([b.x, b.y, b.r, b.t], q); this.BT.set([b.x, b.y0, b.y1, b.on], q); } } g.uniform4fv(u.LT, lt); g.uniform1i(u.BN, bn); if (bn) { g.uniform4fv(u.BP, this.BP); g.uniform4fv(u.BT, this.BT); } g.uniform1i(u.ON, on); if (on) { g.uniform4fv(u.OP, OP); g.uniform4fv(u.OC, OC); g.uniform4fv(u.OW, OW); }
    g.uniform2f(u.S, this.w, this.h); g.uniform1f(u.K, this.cv.width / this.w); g.uniform1f(u.tm, t % 1000); g.uniform1f(u.kk, kk); g.uniform1i(u.N, n); g.uniform3fv(u.g0, this.g0 || [.9, .9, .85]); g.uniform3fv(u.g1, this.g1 || [.8, .75, .7]); g.uniform1f(u.dark, this.dark || 0); [C, D, L, M, H, U, Q].forEach((a, i) => g.uniform4fv(u['CDLMHUQ'[i]], a)); g.drawArrays(g.TRIANGLES, 0, 3);
  }
}
