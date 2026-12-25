// 合成獸的喉嚨：每一顆的敲、拉、滾、呼吸都在這裡算，跟畫面分開跑，手指一碰就出聲
const SR = sampleRate, TAU = Math.PI * 2, cl = (v, a, b) => v < a ? a : v > b ? b : v, sm = (a, b, x) => { x = cl((x - a) / (b - a), 0, 1); return x * x * (3 - 2 * x); }, co = ms => 1 - Math.exp(-1000 / (ms * SR)), N = 128;
let seed = 22222; const rnd = () => { seed ^= seed << 13; seed ^= seed >>> 17; seed ^= seed << 5; return (seed >>> 0) / 4294967296; }, nz = () => rnd() * 2 - 1;
const saw = (p, d) => { let v = 2 * p - 1; if (p < d) { const t = p / d; v -= t + t - t * t - 1; } else if (p > 1 - d) { const t = (p - 1) / d; v -= t * t + t + t + 1; } return v; };
class F2 { // 兩極濾波器
  constructor() { this.a = this.b = this.l = this.p = 0; this.set(1000, .7); }
  set(f, q) { const g = Math.tan(Math.PI * cl(f, 18, SR * .45) / SR), k = 1 / q; this.k = k; this.a1 = 1 / (1 + g * (g + k)); this.a2 = g * this.a1; this.a3 = g * this.a2; }
  run(x) { const v3 = x - this.b, v1 = this.a1 * this.a + this.a2 * v3, v2 = this.b + this.a2 * this.a + this.a3 * v3; this.a = 2 * v1 - this.a; this.b = 2 * v2 - this.b; this.p = v1; return this.l = v2; } // l 低、p 中
  hi(x) { this.run(x); return x - this.k * this.p - this.l; }
}
const MODE = [1, 1.593, 2.136, 2.653], MG = [1, .42, .3, .2];

class Pluck { // 敲一下
  constructor() { this.on = false; this.n = new F2(); this.lp = new F2(); this.ph = new Float64Array(4); this.sp = new Float64Array(8); this.fp = new Float64Array(4); }
  go(c, v, u, b) {
    const h = c.h, f = c.f, low = 1 - cl(Math.log2(f / 48) / 4.2, 0, 1); this.on = true; this.t = 0; this.v = v; this.b = b; this.low = low; this.ph.fill(0); this.fp.fill(0); for (let i = 0; i < 8; i++) this.sp[i] = rnd(); this.gd = 1 - sm(.3, .66, h); this.gf = sm(.18, .42, h) * (1 - sm(.6, .85, h)); this.gs = sm(.52, .84, h);
    this.td = cl(.34 * Math.sqrt(90 / f), .045, .5); this.tn = .022 + .1 * (1 - low) * (.4 + b) + (low > .35 && low < .75 ? .06 : 0); this.nk = (.06 + .8 * (1 - low) ** 1.3 + (low > .35 && low < .75 ? .3 : 0)) * (.55 + .7 * b); this.tf = cl(.5 * Math.sqrt(160 / f), .16, .7); this.ts = cl(.42 * Math.sqrt(120 / f), .15, .7); this.n.set(cl(f * (low > .75 ? 9 : 6), 900, 9500), .8); this.lp.a = this.lp.b = 0;
    this.s = c.L.map(l => { // 吃過東西的：手指碰到哪裡，就敲出 loop 的哪一段
      if (!l.fd) return null; const e = l.fd.e, m = [...Array(16).keys()].filter(i => l.mk >> i & 1); if (!m.length) return null; const E = i => { let s = 0; for (let q = 0; q < 3; q++) if (l.bd >> q & 1) s = Math.max(s, e[q][i]); return s; }; const top = Math.max(...m.map(E), 1e-5); let k = Math.min(m.length - 1, Math.floor(u * m.length)), best = m[k], bs = -1; for (let d = -2; d <= 2; d++) { const q = m[k + d]; if (q == null) continue; const s = E(q) / top - Math.abs(d) * .16; if (s > bs) { bs = s; best = q; } } return { p: best / 16 * l.fd.n, g: Math.min(5, .62 / Math.max(.03, E(best))) };
    }); this.tl = c.ck > 0 ? .1 + .16 * h : .1 + .5 * h; this.end = Math.max(this.gd * Math.max(this.td, this.tn) * 7, this.gf * this.tf * 7, this.gs * this.ts * 7, this.s.some(Boolean) ? this.tl * 6 : 0, .1);
  }
  add(c, A, B, n) {
    const L = c.L, dt = 1 / SR, atk = 1 / (SR * .0012); let t = this.t; const fe = Math.exp(-t / (this.ts * .55)); this.lp.set(cl(c.fs * (1.6 + (9 + 9 * this.b) * fe * (.5 + .5 * this.v)), 60, 13000), 1.6 + 2.2 * (1 - this.b)); const ed = Math.exp(-dt / this.td), en = Math.exp(-dt / this.tn), ef = Math.exp(-dt / this.tf), es = Math.exp(-dt / this.ts), el = Math.exp(-dt / this.tl), k0 = Math.exp(-t / this.td), kn = Math.exp(-t / this.tn), kf = Math.exp(-t / this.tf), ks = Math.exp(-t / this.ts), kl = Math.exp(-t / this.tl), out = 1 - sm(this.end * .8, this.end, t);
    let a = k0, q = kn, x = kf, y = ks, w = kl; const nl = Math.min(4, L.length), ng = 1 / Math.sqrt(nl), wet = nl ? L.reduce((s, l) => s + (l.fd ? l.dig : 0), 0) / nl : 0, dry = 1 - .72 * wet;
    for (let i = 0; i < n; i++) {
      const T = t + i * dt, f = c.F[i], env = Math.min(1, (this.t * SR + i) * atk) * this.v * out, noise = nz(); let o = 0;
      for (let j = 0; j < nl; j++) {
        const r = f * L[j].r; if (this.gd > .001) { const dv = r * (1 + this.low * (2.6 * Math.exp(-T / .014) + .5 * Math.exp(-T / .05))); let s = 0; if (j === 0) for (let m = 0; m < 4; m++) { this.ph[m] += dv * MODE[m] / SR; s += Math.sin(this.ph[m] * TAU) * MG[m] * (m ? a ** (1.6 + m * .8) * (.35 + this.b) : a); } else { this.fp[j] += dv / SR; s = Math.sin(this.fp[j] * TAU) * a; } o += s * this.gd * .95; }
        if (this.gf > .001) { this.sp[j] += r / SR; const p = this.sp[j] * TAU; o += Math.sin(p + Math.sin(p * 2) * (.5 + 2.6 * this.b) * x * x + Math.sin(p * 7) * .35 * x ** 6) * x * this.gf * .8; }
        if (this.gs > .001) { const z = 4 + j, d = r / SR; this.sp[z] += d; if (this.sp[z] >= 1) this.sp[z] -= 1; this.sp[j] += this.gf > .001 ? 0 : d * 1.004; const p2 = (this.sp[z] * 1 + .37) % 1; o += this.gs * y * (saw(this.sp[z], d) * .42 - saw(p2, d) * .2 + Math.sin(this.sp[z] * TAU) * .4); }
      }
      if (this.gs > .001) o = o * (1 - this.gs) + this.lp.run(o * this.gs) * 1.5; o += this.n.hi(noise) * q * this.nk * this.gd * .5; o *= env * dry * ng; a *= ed; q *= en; x *= ef; y *= es; let l = o, R = o;
      if (wet > .001) for (let j = 0; j < nl; j++) { const s = this.s[j], y0 = L[j]; if (!s || !y0.fd) continue; const p = s.p + (this.t * SR + i) * y0.pr * y0.fd.k, g = env * w * s.g * y0.dig * ng * y0.v; if (p < s.p + y0.fd.n) { l += y0.rd(p, 0) * g; R += y0.rd(p, 1) * g; } }
      w *= el; A[i] += l; B[i] += R;
    }
    this.t += n * dt; if (this.t > this.end) this.on = false;
  }
}

class Layer { // 一層聲音：原本的合成器，或一口音檔
  constructor(o, old) { Object.assign(this, { st: o.st || 0, fd: null, bd: o.bd, mk: o.mk, f0: o.f0 || 110, id: o.f, v: o.v ?? 1 }); this.r = 2 ** (this.st / 12); this.dig = old ? old.dig : o.dig ?? 1; this.ph = old?.ph || [rnd(), rnd(), rnd()]; this.gt = old?.gt || 0; this.g = old?.g || [{ i: 0, b: 0 }, { i: 1e9, b: 0 }]; this.mm = old?.mm || 0; this.l1 = old?.l1 || new Float32Array(4); this.pr = 1; this.vs = old?.vs ?? this.v; this.lp = old?.lp ?? 0; this.pa = old?.pa || 0; this.pb = old?.pb || 0; this.ra = this.rb = 0; this.es = -1; this.eb = -1; this.er = 1; this.eg = 1; }
  feed(fd) { if (fd !== this.fd) this.gt = 0; this.fd = fd; if (fd) { this.ch = this.bd === 7 ? fd.all() : [0, 1].map(c => [0, 1, 2].filter(b => this.bd >> b & 1).map(b => fd.b[b][c])); this.tb = fd.tab(this.bd); } }
  rd(p, c) { const n = this.fd.n; p %= n; if (p < 0) p += n; const i = p | 0, f = p - i, j = i + 1 < n ? i + 1 : 0; let s = 0; for (const b of this.ch[c]) s += b[i] + (b[j] - b[i]) * f; return s; }
  wt(p, f) { const o = cl(Math.log2(f / 40), 0, 4.999), k = o | 0, g = o - k, x = (p - Math.floor(p)) * 1024, i = x | 0, q = x - i, a = this.tb[k], b = this.tb[k + 1]; return (a[i] + (a[i + 1] - a[i]) * q) * (1 - g) + (b[i] + (b[i + 1] - b[i]) * q) * g; }
}

class Cell { // 一顆
  constructor(id) { this.id = id; this.f = this.fs = 110; this.h = .5; this.pan = 0; this.L = []; this.F = new Float32Array(N); this.pk = [new Pluck(), new Pluck(), new Pluck()]; this.pi = 0; this.amt = this.a = 0; this.wu = this.ws = this.wd = this.wh = 0; this.W = [0, 0, 0, 1]; this.zz = 0; this.M = 1; this.g = this.gs = 1; this.zg = 1; this.lv = 0; this.lb = 0; this.age = 0; this.rl = 0; this.vb = rnd(); this.gone = false; this.fb = new F2(); this.fb2 = new F2(); this.fs1 = new F2(); this.bd = [new F2(), new F2(), new F2(), new F2()]; this.fd = new F2(); this.fn = new F2(); this.hp = new F2(); this.hp.set(35, .7); this.pb = this.pt = 0; this.K = { f: .5, d: 0, r: 0 }; this.kf = .5; this.kd = this.kr = 0; this.fl = Array.from({ length: 6 }, () => new F2()); this.dl = null; this.di = 0; this.dt = 0; this.dq = 0; this.dw = new Float32Array(4); this.st = this.rv = this.sa = this.lf = this.lr = this.x = this.ck = 0; this.cg = 1; this.CG = new Float32Array(N); this.fq = null; [[290, 3], [560, 4], [1250, 3], [2700, 2.5]].forEach((q, i) => this.bd[i].set(...q)); this.sub = 0; }
  hit(v, u, b) { this.pk[this.pi = (this.pi + 1) % 3].go(this, v, u, b); }
  run(w, A, B, V0) { // A、B 是這一顆的左右，V0 是送去房間的
    const V = w.U; V.fill(0); this.pb += (this.pt - this.pb) * .3;
    const g = co(14); for (let i = 0; i < N; i++) { this.fs += (this.f - this.fs) * g; this.F[i] = this.fs; } A.fill(0); B.fill(0); for (const l of this.L) { if (l.fd) { l.pr = this.fs * l.r / l.f0; if (l.dig < 1) l.dig = Math.min(1, l.dig + N / SR / .4); } }
    this.zg += ((this.zz ? 0 : 1) - this.zg) * .02; for (const p of this.pk) if (p.on) p.add(this, A, B, N); for (let i = 0; i < N; i++) V[i] += (A[i] + B[i]) * .5 * (.05 + .13 * this.h); if (this.a > .0005 || this.amt > 0) this.long(A, B, V); for (let i = 0; i < N; i++) { const k = this.ck > 0 ? (this.ck--, .06) : 1; this.cg += (k - this.cg) * (k < 1 ? .02 : .006); this.CG[i] = this.cg; } this.x *= w.xd ?? 1; let bl = 0; if (w.rg > .0005 || w.run) for (const l of this.L) if (l.fd) bl = Math.max(bl, this.breathe(l, w, A, B, V)); this.lb = Math.max(bl, this.lb * .93);
    let m = 0; for (let i = 0; i < N; i += 4) m = Math.max(m, Math.abs(A[i]), Math.abs(B[i])); this.lv = Math.max(m, this.lv * .95); for (let i = 0; i < N; i++) { this.gs += (this.g - this.gs) * .0014; const g = this.gs; A[i] *= g; B[i] *= g; V[i] *= g; } this.fx(w, A, B, V, w.H); for (let i = 0; i < N; i++) V0[i] += V[i];
  }
  fx(w, A, B, V, H) { // 效果珠：濾波 → 延遲 → 殘響
    const K = this.K, s = .16; this.kf += (cl(K.f + this.lf, 0, 1) - this.kf) * s; this.kd += (K.d - this.kd) * s; this.kr += (Math.min(1, K.r + this.lr) - this.kr) * s; const q = (this.kf - .5) * 2, a = Math.abs(q), F = this.fl;
    if (a > .03) { const fc = q > 0 ? 24 * 330 ** q : 17000 * .0058 ** a, m = Math.min(1, (a - .03) / .07), hi = q > 0; F.forEach((f, i) => f.set(fc, i & 1 ? 1.15 : .62)); [A, B, V].forEach((X, c) => { const f = F[c * 2], g = F[c * 2 + 1]; for (let i = 0; i < N; i++) { const x = X[i], y = hi ? g.hi(f.hi(x)) : g.run(f.run(x)); X[i] = x + (y - x) * m; } }); }
    if (this.kd > .004 || this.dq > .0004) { // 四分之三拍的延遲，左右輪流彈
      if (!this.dl) { this.dl = [0, 1].map(() => new Float32Array(SR * 2 | 0)); this.dt = .75 * 60 / w.bpm * SR; } const [L, R] = this.dl, n = L.length, want = Math.min(n - 4, .75 * 60 / w.bpm * SR), fb = .22 + .46 * this.kd, wet = Math.min(1, this.kd * 1.6) * .62, z = this.dw; let pk = 0, di = this.di; for (let i = 0; i < N; i++) { this.dt += (want - this.dt) * .00012; let p = di - this.dt; if (p < 0) p += n; const j = p | 0, f = p - j, k = j + 1 < n ? j + 1 : 0, l = L[j] + (L[k] - L[j]) * f, r = R[j] + (R[k] - R[j]) * f; z[0] += (l - z[0]) * .34; z[1] += (r - z[1]) * .34; z[2] += (z[0] - z[2]) * .018; z[3] += (z[1] - z[3]) * .018; const x = (A[i] + B[i]) * .5 * wet; L[di] = x + (z[1] - z[3]) * fb; R[di] = (z[0] - z[2]) * fb; A[i] += l; B[i] += r; V[i] += (l + r) * .05; const m = Math.abs(l) + Math.abs(r); if (m > pk) pk = m; if (++di >= n) di = 0; } this.di = di; this.dq = Math.max(pk, this.dq * .995); }
    if (this.kr > .004) { const g = this.kr, dry = 1 - .42 * g * g; for (let i = 0; i < N; i++) { H[i] += (A[i] + B[i]) * .5 * g * .95; A[i] *= dry; B[i] *= dry; } }
  }
  long(A, B, V) { // 拉出來的長音：往上是管、往旁邊是弦、往下是悶住的管
    const up = this.amt > this.a, L = this.L, nl = Math.min(4, L.length); this.age = this.a < .004 && up ? 0 : this.age + N / SR; const W = this.W, k = .12; this.wu += (W[0] - this.wu) * k; this.ws += (W[1] - this.ws) * k; this.wd += (W[2] - this.wd) * k; this.wh += (W[3] - this.wh) * k; const a = this.a, f = this.fs, roll = 1 - sm(.16, .36, this.h), wet = L.reduce((s, l) => s + (l.fd ? l.dig : 0), 0) / nl;
    if (roll > .3 && this.amt > .04 && this.wh < .5) { this.rl += (10 + 11 * a) * N / SR; if (this.rl >= 1) { this.rl -= 1; this.hit((.12 + .5 * a) * (.85 + rnd() * .3) * roll, rnd(), .25 + .6 * a); } } // 左邊是鼓，拉長就是滾奏
    const bend = 2 ** (this.pb / 12), br = 1 + 10 * a ** 1.4 + 3 * Math.exp(-this.age / .05) * a; this.fb.set(cl(f * br + 160, 120, 11000), .95); this.fb2.set(cl(780 + f * .4, 500, 2600), 1.4); this.fs1.set(cl(f * (2.4 + 7 * a) + 500, 300, 10000), .8); this.fd.set(cl(260 + 1700 * a * a + f * .5, 200, 4000), 2.6); this.fn.set(cl(f * 4, 900, 7000), .9); const g = co(up ? 14 + 50 * this.ws : 70), tg = (1 - .8 * roll * (1 - this.wh)) * .52 / Math.sqrt(nl), sc = -.06 * Math.exp(-this.age / .055) * this.wu, vd = sm(.25, 1, this.age) * (.0032 * (this.wu + this.wd) + .0058 * this.ws) * (.5 + .8 * a);
    for (let i = 0; i < N; i++) {
      this.a += (this.amt - this.a) * g; this.vb += (4.9 + .9 * this.ws) / SR; if (this.vb > 1) this.vb -= 1; const vib = 1 + sc + vd * Math.sin(this.vb * TAU), F = this.F[i] * vib * bend, dt = .0016 + .0042 * this.ws; let s = 0, st = 0, fz = 0;
      for (let j = 0; j < nl; j++) { const l = L[j], r = F * l.r / SR, P = l.ph; P[0] += r; P[1] += r * (1 + dt); P[2] += r * (1 - dt); for (let q = 0; q < 3; q++) if (P[q] >= 1) P[q] -= 1; let x = saw(P[0], r) * .5, y = (saw(P[1], r) + saw(P[2], r)) * .5; if (l.fd && l.dig > .01) { const d = l.dig, u = l.wt(P[0], F * l.r) * 1.1, v = (l.wt(P[1], F * l.r) + l.wt(P[2], F * l.r)) * .8; x += (u - x) * d * .85; y += (v - y) * d * .85; } s += x + y * .35; st += y * .8 + x * .3; }
      this.sub += F / SR; if (this.sub >= 1) this.sub -= 1; const sn = Math.sin(this.sub * TAU); let o = 0;
      if (this.wu > .002) { const z = this.fb.run(s), q = Math.tanh((z + this.fb2.run(z) * .0 + this.fb2.p * .55) * (1.2 + 1.6 * a)); o += q * this.wu * .9; }
      if (this.ws > .002) { const z = this.fs1.run(st + nz() * .05 * (1 - a * .4)), y = z * .62 + this.bd[0].run(z) * 0 + this.bd[0].p * .34 + (this.bd[1].run(z), this.bd[1].p) * .22 + (this.bd[2].run(z), this.bd[2].p) * .3 + (this.bd[3].run(z), this.bd[3].p) * .22 + (this.fn.run(nz()), this.fn.p) * .06; o += y * this.ws * 1.05; }
      if (this.wd > .002) { this.fd.run(s); o += Math.tanh(this.fd.p * 1.5 + sn * .5) * this.wd * .85; } if (this.wh > .002) o += (sn * .75 + Math.sin(this.sub * TAU * 2) * .16 + s * .1) * this.wh * .8;
      o = this.hp.hi(o) * this.a * tg; A[i] += o; B[i] += o; V[i] += o * (.16 + .2 * this.ws + .06 * this.wu);
    }
  }
  lock(l, p, q, r) { // 新的一小段接上去之前，前後找一下，讓波形對齊舊的那段，換音高才不會抖。先粗找再細找
    const X = l.nr ||= new Float32Array(56), D = SR * .0125; for (let i = 0; i < 56; i++) X[i] = l.rd(q + i * 11 * r, 0); const f = d => { let s = 0, e = 1e-6; for (let i = 0; i < 56; i++) { const y = l.rd(p + d + i * 11 * r, 0); s += X[i] * y; e += y * y; } return s / Math.sqrt(e); }; let b = 0, m = f(0) * 1.03; for (let d = -D; d <= D; d += 14) { const v = f(d); if (v > m) { m = v; b = d; } } const c = b; for (let d = c - 12; d <= c + 12; d += 3) { const v = f(d); if (v > m) { m = v; b = d; } } return b;
  }
  breathe(l, w, A, B, V) { // 吃進去的那一口，一直在肚子裡轉
    const fd = l.fd, n = fd.n, be = fd.be / this.M; if (l.be !== be) { if (l.be) { l.gt = 0; l.g[0].i = l.g[1].i = 1e9; } l.be = be; } const rT = n / (be * 60 / w.bpm * SR), rP = l.pr * fd.k, dir = Math.abs(rP / rT - 1) < .004 ? 0 : 1, G = Math.round(SR * (l.bd === 1 ? .12 : .078)), dg = w.on ? w.bpm / 60 / SR : 0, dp = dg / be; const cut = fd.hit && dir, S = Math.max(1, Math.round(fd.be * 4)), wild = fd.hit && this.x > .14, sg = this.st && this.st < .2 ? this.st < .1 ? .6 : .76 : 1, { st, rv, sa } = this; let ph = 0, pk = 0; const gg = co(3), lp = l.dig < 1 ? 1 - Math.exp(-TAU * 160 * 110 ** l.dig / SR) : 1, z = l.l1, nl = this.L.length;
    for (let i = 0; i < N; i++) {
      let P0 = w.pos + i * dg; if (st) P0 = sa + ((P0 - sa) % st + st) % st; if (rv) { const k = Math.floor(P0 / rv); P0 = (2 * k + 1) * rv - P0; } ph = (P0 / be % 1 + 1) % 1; const s0 = Math.min(S - 1, ph * S | 0); if (s0 !== l.es) { l.es = s0; this.twist(l, w, s0, S, wild); } if (l.eb >= 0) { const o = (ph * S - s0) * l.er; ph = (l.eb + (o - Math.floor(o)) / l.er / S) % 1; } const jd = Math.abs(ph - l.lp), jump = Math.min(jd, 1 - jd) > dp * 3 + 1e-7; l.lp = ph; // 走到哪裡：平常照走；拿在手上會切碎、倒著走；被敲醒了會換格子
      const on = l.mk === 65535 || l.mk >> Math.min(15, ph * 16 | 0) & 1; l.gt += ((on ? 1 : 0) - l.gt) * gg; l.mm += (dir - l.mm) * .0012; l.vs += (l.v - l.vs) * .0016; const vol = l.gt * this.zg * sg * w.RG[i] * sm(0, .25, l.dig) * .74 * l.vs * this.CG[i] * l.eg * (nl > 2 ? .85 : 1); let a = 0, b = 0;
      if (l.mm < .999) { const p = ph * n, q = 1 - l.mm; a += l.rd(p, 0) * q; b += l.rd(p, 1) * q; }
      if (l.mm > .001 && cut) { const P = fd.hits(), m = P.length, x = ph * n; let q = l.oi || 0; const gap = k => (P[(k + 1) % m] - P[k] + n) % n || n; if (q >= m || (x - P[q] + n) % n >= gap(q)) { q = m - 1; while (q > 0 && P[q] > x) q--; if (P[q] > x) q = m - 1; l.oi = q; } const d = (x - P[q] + n) % n / rT, z = Math.min(1, d / (SR * .004)), rk = fd.k * l.pr, tl = (p, len) => cl((len - p) / (SR * .006), 0, 1), u = (p0, g) => { a += l.rd(p0, 0) * g * l.mm; b += l.rd(p0, 1) * g * l.mm; }; u(P[q] + d * rk, z * tl(d * rk, gap(q))); if (z < 1) { const o = (q + m - 1) % m, y = (gap(o) / rT + d) * rk; u(P[o] + y, (1 - z) * tl(y, gap(o))); } } // 換速度、換音高：每一下在該到的時候重敲，尾巴照原樣走完，不拉長，才不會糊
      else if (l.mm > .001) for (let k = 0; k < 2; k++) { const g = l.g[k]; if (g.i >= G) { g.i = k ? (l.g[0].i + (G >> 1)) % G : 0; g.b = ph * n - g.i * rP; const o = l.g[1 - k]; if (o.i > 0 && o.i < G) g.b += this.lock(l, g.b + g.i * rP, o.b + o.i * rP, rP); } const q = (.5 - .5 * Math.cos(TAU * g.i / G)) * l.mm, p = g.b + g.i * rP; a += l.rd(p, 0) * q; b += l.rd(p, 1) * q; g.i++; }
      if (jump) { l.ra = l.pa - a; l.rb = l.pb - b; } a += l.ra; b += l.rb; l.ra *= .986; l.rb *= .986; l.pa = a; l.pb = b;
      if (lp < 1) { z[0] += (a - z[0]) * lp; z[1] += (z[0] - z[1]) * lp; z[2] += (b - z[2]) * lp; z[3] += (z[2] - z[3]) * lp; a = z[1]; b = z[3]; } a *= vol; b *= vol; A[i] += a; B[i] += b; V[i] += (a + b) * .03; const m = Math.abs(a); if (m > pk) pk = m;
    } return pk;
  }
  twist(l, w, s, S, wild) { // 被敲醒的時候，這一格要不要變花樣。兩小節一輪，同一輪裡會重複，所以聽起來是節奏，不是亂掉
    l.eb = -1; l.er = 1; l.eg = 1; if (!wild) return; const b = Math.floor(w.pos / 4), q = ((w.pos % 4) + 4) % 4, H = k => { let h = (s * 374761393 + (b % 2) * 668265263 + Math.floor(b / 8) * 1274126177 + k * 974711 + this.id * 7919) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; }, x = this.x; if (H(1) > (x - .12) * .62 * (s % 4 ? 1 : .3) * (q >= 3 ? 2 : 1)) return;
    const P = l.fd.hits(), n = l.fd.n, k = H(2), here = P.find(p => (p / n * S | 0) === s), any = P[Math.floor(H(3) * P.length)] / n; if (k < .42) { l.eb = here != null ? here / n : any; l.er = x > .6 && H(4) > .6 ? 4 : x > .4 && H(4) > .5 ? 3 : 2; } else if (k < .86) l.eb = any; else l.eg = 0;
  }
}

class Room { // 房間：小的一直都在，大的給殘響珠用
  constructor(k = 1, g = .86, lp = .42, pre = .014) { this.g = g; this.lp = lp; this.d = [1123, 1361, 1597, 1847, 2089, 2383, 2659, 2971].map(n => new Float32Array(Math.round(n * k * SR / 44100))); this.i = new Int32Array(8); this.l = new Float32Array(8); this.o = new Float32Array(8); this.pre = new Float32Array(Math.round(SR * pre)); this.pi = 0; }
  run(V, L, R) { const { d, i, l, o, pre } = this; for (let n = 0; n < N; n++) { const x = pre[this.pi]; pre[this.pi] = V[n]; if (++this.pi >= pre.length) this.pi = 0; let s = 0; for (let k = 0; k < 8; k++) { const v = d[k][i[k]]; l[k] += (v - l[k]) * this.lp; o[k] = l[k] * this.g; s += o[k]; } s *= .25; for (let k = 0; k < 8; k++) { d[k][i[k]] = x * .5 + o[k] - s; if (++i[k] >= d[k].length) i[k] = 0; } L[n] += (o[0] - o[2] + o[4] - o[6]) * .8; R[n] += (o[1] - o[3] + o[5] - o[7]) * .8; } }
}

class Food { constructor(o) { Object.assign(this, o); this.k = o.sr / SR; this.be = o.beats; this.c = new Map(); }
  all() { return this.a ||= [0, 1].map(c => { const o = new Float32Array(this.n); for (const b of this.b) for (let i = 0; i < o.length; i++) o[i] += b[c][i]; return [o]; }); } // 三塊都在的時候讀這個，省力
  hits() { // 每一下從哪裡開始
    if (this.P) return this.P; const [x] = this.all().map(c => c[0]), n = this.n, h = Math.round(.003 * this.sr), m = Math.floor(n / h), E = new Float32Array(m); for (let i = 0; i < m; i++) { let s = 0; for (let k = i * h; k < i * h + h; k++) { const d = x[k] - (x[k - 1] || 0); s += d * d * 6 + x[k] * x[k] * .05; } E[i] = Math.log(s / h + 1e-7); }
    const at = i => E[(i + m) % m], F = E.map((_, i) => { let b = 0; for (let k = 2; k <= 6; k++) b += at(i - k); return Math.max(0, (at(i) + at(i + 1)) / 2 - b / 5); }), S = [...E].sort((a, b) => a - b), fl = S[Math.floor(m * .97)] - 5.5, gap = Math.round(.055 * this.sr / h), P = []; const o = [...F.keys()].filter(i => F[i] > 1.1 && Math.max(at(i), at(i + 1)) > fl).sort((a, b) => F[b] - F[a]); for (const i of o) if (P.every(q => Math.min(Math.abs(q - i), m - Math.abs(q - i)) > gap) && P.length < 40) P.push(i);
    return this.P = P.length ? P.sort((a, b) => a - b).map(i => (i * h - h + n) % n).sort((a, b) => a - b) : [0];
  }
  fit(bpm) { const r = bpm * this.n / (60 * this.sr * this.be); if (r < .69) this.be /= 2; else if (r > 1.45) this.be *= 2; } // 快慢差到一倍，就用一半或兩倍的拍子跟，不硬拉
  tab(bd) { if (!this.c.has(bd)) { const T = []; for (let k = 0; k < 6; k++) { const a = new Float32Array(1025); let m = 1e-6; for (let i = 0; i < 1025; i++) { for (let b = 0; b < 3; b++) if (bd >> b & 1) a[i] += this.w[b][k][i % 1024]; m = Math.max(m, Math.abs(a[i])); } for (let i = 0; i < 1025; i++) a[i] *= .8 / m; T.push(a); } this.c.set(bd, T); } return this.c.get(bd); } }

class Creature extends AudioWorkletProcessor {
  constructor() {
    super(); this.c = new Map(); this.fd = new Map(); this.bpm = 100; this.pos = 0; this.on = false; this.rg = 0; this.RG = new Float32Array(N); this.A = new Float32Array(N); this.B = new Float32Array(N); this.V = new Float32Array(N); this.room = new Room(); this.hall = new Room(1.83, .935, .5, .026); this.U = new Float32Array(N); this.H = new Float32Array(N); this.n = 0; this.out = 1; this.og = 1; this.jobs = []; this.bq = null; this.rc = null;
    this.port.onmessage = ({ data: m }) => this.msg(m);
  }
  msg(m) {
    if (m.t === 'bye') { this.bye = true; return; } // 換了一副新的，舊的就不再算
    if (m.t === 'bar') { const k = Math.floor(this.pos / 4); if (m.now || !this.on || (k % 16 + 16) % 16 === m.k) m.L.forEach(q => this.msg(q)); else { this.bq = m.L; this.bb = k; } return; } // 換場：等到小節頭才一起換
    if (m.t === 'rec') { if (m.v) { this.rc = { p: null, i: 0, L: new Int16Array(16384), R: new Int16Array(16384) }; } else if (this.rc) { this.flush(); this.rc = null; this.port.postMessage({ t: 'recend' }); } return; }
    if (m.t === 'bake') { const n = m.A.length, C = m.src.map(s => { const c = new Cell(0); c.L = s.L.map(o => { const l = new Layer(o); if (o.f) l.feed(this.fd.get(o.f) || null); return l; }); return { c, ev: s.ev, i: 0 }; }); this.jobs.push({ m, n, C, t: 0, end: n + Math.min(n, SR * 2.4 | 0), A: m.A, B: m.B, w: { rg: 0, run: false, bpm: m.bpm, U: new Float32Array(N), H: new Float32Array(N) }, a: new Float32Array(N), b: new Float32Array(N), v: new Float32Array(N) }); return; }
    if (m.t === 'food') { this.fd.set(m.id, new Food(m)); for (const c of this.c.values()) for (const l of c.L) if (l.id === m.id) l.feed(this.fd.get(m.id)); return; } if (m.t === 'unfood') return void this.fd.delete(m.id); if (m.t === 'run') { if (m.v && !this.on && this.rg < .01) this.pos = 0; this.on = m.v; return; } if (m.t === 'bpm') { this.bpm = m.v; return; } if (m.t === 'out') { this.out = m.v; return; } if (m.t === 'clear') { for (const c of this.c.values()) { c.gone = true; c.amt = 0; } return; }
    let c = this.c.get(m.id); if (m.t === 'cell') { if (!c || c.gone) { if (!m.L?.length) return; /* 換場還沒換過去就先碰到：還不認得這顆，也沒帶聲音，先不理；換過去時會整顆送來 */ c = new Cell(m.id); c.fs = m.f; this.c.set(m.id, c); } if (m.f) c.f = m.f; if (m.h != null) c.h = m.h; if (m.g != null) { c.g = m.g; if (!c.L.length) c.gs = m.g; } if (m.m) c.M = m.m; if (m.pan != null) c.pan = m.pan; if (m.zz != null) c.zz = m.zz; if (m.K) c.K = m.K; if (m.L) { const old = c.L; c.L = (m.L.length ? m.L : [{ f: null, st: 0 }]).map((o, i) => { /* 一層都沒有就當成空的蛋，不然敲下去會算壞 */ const l = new Layer(o, old.find(q => q.id === o.f && q.bd === o.bd) || (o.f ? old.find(q => q.id === o.f) : old[i] && !old[i].id ? old[i] : null)); if (o.dig != null) l.dig = o.dig; if (o.f) l.feed(this.fd.get(o.f) || null); return l; }); } return; }
    if (!c) return; if (m.t === 'hit') { if (m.x != null) { c.x = m.x; if (this.on) c.ck = Math.max(1, (Math.ceil((this.pos + .14) * 4) / 4 - this.pos) * 60 / this.bpm * SR | 0); } c.hit(m.v, m.u, m.b); } if (m.t === 'calm') { c.x = m.x; c.ck = 0; }
    if (m.t === 'fly') { if (m.land && this.on && this.pos % 1 > .1) { c.fq = m; c.fb0 = Math.floor(this.pos); } else { c.fq = null; if (m.st && !c.st) c.sa = Math.floor(this.pos); Object.assign(c, { st: m.st, rv: m.rv, lf: m.lf, lr: m.lr }); } } // 放手要等到下一拍才落地
    if (m.t === 'hush') for (const p of c.pk) if (p.on) p.end = Math.min(p.end, p.t * 1.25 + .05); if (m.t === 'pull') { c.amt = m.v; if (m.w) c.W = m.w; if (m.p != null) { c.pt = m.p; if (c.a < .004) c.pb = m.p; } } if (m.t === 'del') { c.gone = true; c.amt = 0; }
  }
  flush() { const r = this.rc; if (r.i) { const l = r.L.slice(0, r.i), q = r.R.slice(0, r.i); this.port.postMessage({ t: 'rec', l, r: q }, [l.buffer, q.buffer]); r.i = 0; } }
  bake() { // 把剛剛敲的那幾下重算成一圈，尾巴繞回開頭。每次只算一點點，不卡到正在響的
    const j = this.jobs[0], spb = 60 / j.m.bpm * SR; for (let z = 0; z < 4 && j.t < j.end; z++) { for (const s of j.C) { while (s.i < s.ev.length && s.ev[s.i].b * spb < j.t + N) { const e = s.ev[s.i++], c = s.c; c.f = e.f; if (e.t === 'hit') c.fs = e.f; c.h = e.h; if (e.t === 'hit') c.hit(e.v, e.u, e.k); else { c.amt = e.v; if (e.w) c.W = e.w; if (e.p != null) { c.pt = e.p; if (c.a < .004) c.pb = e.p; } } } if (j.t >= j.n) s.c.amt = 0; s.c.run(j.w, j.a, j.b, j.v); for (let i = 0; i < N; i++) { const p = (j.t + i) % j.n; j.A[p] += j.a[i]; j.B[p] += j.b[i]; } } j.t += N; }
    if (j.t >= j.end) { this.jobs.shift(); this.port.postMessage({ t: 'baked', key: j.m.key, A: j.A, B: j.B }, [j.A.buffer, j.B.buffer]); }
  }
  process(_, [[L, R]]) {
    if (this.bye) return false;
    if (this.bq) { const k = Math.floor(this.pos / 4); if (k !== this.bb || !this.on) { const q = this.bq; this.bq = null; q.forEach(m => this.msg(m)); } } if (this.rc && this.rc.p == null) { this.rc.p = this.pos; this.port.postMessage({ t: 'rec0', pos: this.pos, on: this.on, bpm: this.bpm }); } if (this.jobs.length) this.bake(); this.xd = Math.exp(-N / SR * this.bpm / 60 / 8);
    const { A, B, V } = this; V.fill(0); this.H.fill(0); L.fill(0); R.fill(0); this.run = this.on; for (const f of this.fd.values()) f.fit(this.bpm); for (let i = 0; i < N; i++) { this.rg += ((this.on ? 1 : 0) - this.rg) * .0011; this.RG[i] = this.rg; }
    for (const c of this.c.values()) { if (c.fq && (!this.on || Math.floor(this.pos) !== c.fb0)) this.msg({ ...c.fq, land: 0 }); if (c.gone) c.zz = 1; c.run(this, A, B, V); if (c.gone && c.a < .001 && c.zg < .01 && c.dq < .0006 && !c.pk.some(p => p.on)) this.c.delete(c.id); const p = (c.pan + 1) * Math.PI / 4, l = Math.cos(p) * 1.35, r = Math.sin(p) * 1.35; for (let i = 0; i < N; i++) { L[i] += A[i] * Math.min(1, l); R[i] += B[i] * Math.min(1, r); } }
    this.room.run(V, L, R); this.hall.run(this.H, L, R); for (let i = 0; i < N; i++) { this.og += (this.out - this.og) * .001; L[i] = Math.tanh(L[i] * .8 * this.og); R[i] = Math.tanh(R[i] * .8 * this.og); } if (this.rc) { const r = this.rc; for (let i = 0; i < N; i++) { r.L[r.i] = L[i] * 32767; r.R[r.i] = R[i] * 32767; if (++r.i >= 16384) this.flush(); } } if (this.on) this.pos += this.bpm / 60 * N / SR;
    if (++this.n >= 7) { this.n = 0; const o = new Float32Array(this.c.size * 3 + 1); let i = 0; o[i++] = this.pos % 64 + (L[N - 1] - L[N - 1]) + (R[N - 1] - R[N - 1]); /* 正常就是加零；聲音算壞了，這一格會變成 NaN，畫面那邊就知道 */ for (const c of this.c.values()) { o[i++] = c.id; o[i++] = c.lv; o[i++] = c.lb; } this.port.postMessage(o, [o.buffer]); } return true;
  }
}
registerProcessor('creature', Creature);
