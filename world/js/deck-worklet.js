// 轉盤的心臟：從任意位置、用任意速度（可以倒轉）讀聲音；加上 SLIP、REV 和 MASTER TEMPO
class Deck extends AudioWorkletProcessor {
  constructor() {
    super(); this.ch = null; this.n = 0; this.pos = 0; this.rate = 0; this.tempo = 1; this.k0 = 1; this.bend = 0; this.play = false; this.scr = null; this.loop = null; this.cnt = 0; this.jump = null; this.xf = 0; this.dg = false; this.tg = 0; this.spin = false; // 手抓著轉盤：聲音跟著手的位置走，手動多少就走多少
    this.rev = false; this.slip = false; this.sl = false; this.sh = false; this.dv = false; this.sp = 0; // SLIP：影子播放頭
    this.mt = false; this.mm = 0; this.gs = false; this.ga = 0; this.gb = 0; this.go = 0; this.gc = 0; this.SQ = Math.round(sampleRate * .055); this.OV = Math.round(sampleRate * .012); this.SK = Math.round(sampleRate * .012); // MASTER TEMPO：切成小段重疊接起來
    this.port.onmessage = ({ data: m }) => {
      const v = m.v;
      switch (m.t) {
        case 'load': this.ch = m.ch; this.n = m.ch ? m.ch[0].length : 0; this.pos = m.pos || 0; this.k0 = m.k0 || 1; this.play = false; this.loop = null; this.rate = 0; this.scr = null; this.dg = false; this.rev = false; this.sl = this.sh = this.dv = false; this.gs = false; this.mm = 0; break;
        case 'play': this.play = v; break; case 'tempo': this.tempo = v; break; case 'bend': this.bend = v; break; case 'seek': this.jump = v; break; case 'loop': this.loop = v; break; case 'scr': this.scr = v; break; case 'grab': this.dg = true; this.spin = false; this.tg = this.pos; break; case 'move': this.tg = Math.max(0, Math.min(this.n - 1, this.tg + v)); break; case 'drop': this.dg = false; this.spin = !this.play && Math.abs(this.rate) > .7; break;
        case 'rev': this.rev = v; break; case 'mt': this.mt = v; break; case 'slip': this.slip = v; if (!v) this.back(); break; case 'sl': this.sl = v; if (!v && !this.slip) this.back(); break; case 'sh': this.sh = v; break;
      }
    };
  }
  back() { if (this.dv) { this.dv = false; this.jump = Math.min(this.sp, this.n - 1); } }
  at(c, p) { // 四點內插
    const a = this.ch[c], i = Math.floor(p), f = p - i, n = this.n; if (i < 0 || i >= n) return 0; const y0 = i > 0 ? a[i - 1] : a[0], y1 = a[i], y2 = i + 1 < n ? a[i + 1] : 0, y3 = i + 2 < n ? a[i + 2] : 0; const c1 = .5 * (y2 - y0), c2 = y0 - 2.5 * y1 + 2 * y2 - .5 * y3, c3 = .5 * (y3 - y0) + 1.5 * (y1 - y2); return (((c3 * f + c2) * f + c1) * f + y1) / 32768;
  }
  best(from, to) { // 在 to 附近找跟 from 接得最順的位置
    const a = this.ch[0], n = this.n, K = this.k0, A = Math.round(from), T = Math.round(to), L = Math.round(this.OV * K), S = Math.round(this.SK * K); if (A < 0 || A + L >= n || T - S < 0 || T + S + L >= n) return to; let bd = 0, bv = -1e18;
    const score = d => { let x = 0, y = 1; const o = T + d; for (let i = 0; i < L; i += 4) { const q = a[o + i]; x += a[A + i] * q; y += q * q; } return x / Math.sqrt(y); };
    for (let d = -S; d <= S; d += 6) { const v = score(d); if (v > bv) { bv = v; bd = d; } } const c = bd; for (let d = c - 5; d <= c + 5; d++) { if (d < -S || d > S) continue; const v = score(d); if (v > bv) { bv = v; bd = d; } } return T + bd;
  }
  process(_, [out]) {
    const L = out[0], R = out[1] || out[0], N = L.length; if (!this.ch) { this.tell(); return true; } const st = this.ch.length > 1 ? 1 : 0;
    for (let i = 0; i < N; i++) {
      const hand = this.dg || this.scr != null, base = this.play ? this.tempo * (1 + this.bend) : 0, want = this.dg ? (this.tg - this.pos) / 420 : this.scr != null ? this.scr : this.rev ? -base : base, k = this.dg ? .016 : hand ? .004 : this.play ? .0025 : this.spin ? .00007 : .0009; this.rate += (want - this.rate) * k; if (Math.abs(this.rate) < 1e-4 && want === 0) { this.rate = 0; this.spin = false; }
      if (this.slip || this.sl) { if (hand || this.rev || this.loop || this.sh) { if (!this.dv) { this.dv = true; this.sp = this.pos; } this.sp += base; } else this.back(); } // 影子照原來的速度往前走，放手就回到影子
      if (this.jump != null) { this.xf -= .01; if (this.xf <= 0) { this.pos = this.jump; this.jump = null; this.xf = 0; this.gs = false; if (!this.play && !hand) this.rate = 0; } } else if (this.xf < 1) this.xf = Math.min(1, this.xf + .01);
      const v = Math.min(1, Math.abs(this.rate) * 6) * this.xf, key = this.mt && this.play && !hand && !this.rev && Math.abs(this.tempo / this.k0 - 1) > .0004 && this.rate > this.k0 * .25; this.mm = key ? Math.min(1, this.mm + .006) : Math.max(0, this.mm - .006); let l = 0, r = 0;
      if (v > 0) {
        if (this.mm < 1) { l = this.at(0, this.pos); r = st ? this.at(1, this.pos) : l; }
        if (this.mm > 0) {
          if (!this.gs) { this.gs = true; this.ga = this.pos; this.go = 0; this.gc = 0; } const far = Math.abs(this.ga - this.pos) > sampleRate * .06 * this.k0;
          if (far || this.gc >= this.SQ) { this.gb = this.ga; this.ga = far ? this.pos : this.best(this.ga, this.pos); this.go = this.OV; this.gc = 0; }
          let x = this.at(0, this.ga), y = st ? this.at(1, this.ga) : x; if (this.go > 0) { const w = this.go / this.OV, x2 = this.at(0, this.gb), y2 = st ? this.at(1, this.gb) : x2; x += (x2 - x) * w; y += (y2 - y) * w; this.gb += this.k0; this.go--; } this.ga += this.k0; this.gc++; l += (x - l) * this.mm; r += (y - r) * this.mm;
        } else this.gs = false;
      }
      L[i] = l * v; R[i] = r * v; const p0 = this.pos; this.pos += this.rate;
      if (this.loop && !hand) { const [a, b] = this.loop; if (this.rate > 0 && this.pos >= b && p0 < b + this.rate * 2 + 1) this.pos -= b - a; else if (this.rate < 0 && this.pos < a && p0 >= a) this.pos += b - a; }
      if (this.pos < 0) this.pos = 0; if (this.pos >= this.n) { this.pos = this.n - 1; if (this.play && this.jump == null) { this.play = false; this.port.postMessage({ t: 'end' }); } }
    }
    this.tell(); return true;
  }
  tell() { if (++this.cnt % 6 === 0) this.port.postMessage({ t: 'pos', v: this.pos, r: this.rate }); }
}
registerProcessor('deck', Deck);
class Rec extends AudioWorkletProcessor {
  constructor() { super(); this.on = false; this.b = []; this.k = 0; this.port.onmessage = ({ data }) => { if (data === 'on') { this.on = true; this.k = 0; this.b = [new Int16Array(8192), new Int16Array(8192)]; } if (data === 'off') { this.on = false; this.flush(); this.port.postMessage('done'); } }; }
  flush() { if (!this.k) return; const a = this.b[0].slice(0, this.k), b = this.b[1].slice(0, this.k); this.port.postMessage([a, b], [a.buffer, b.buffer]); this.k = 0; }
  process([inp]) { let pk = 0; const L = inp[0], R = inp[1] || inp[0]; if (L) { for (let i = 0; i < L.length; i++) { const a = Math.abs(L[i]); if (a > pk) pk = a; } if (this.on) { for (let i = 0; i < L.length; i++) { this.b[0][this.k] = Math.max(-1, Math.min(1, L[i])) * 32767; this.b[1][this.k] = Math.max(-1, Math.min(1, R[i])) * 32767; if (++this.k === 8192) this.flush(); } } } this.c = (this.c || 0) + 1; this.p = Math.max((this.p || 0) * .9, pk); if (this.c % 8 === 0) this.port.postMessage(this.p); return true; }
}
registerProcessor('rec', Rec);
