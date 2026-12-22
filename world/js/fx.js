// BEAT FX：跟著拍子的效果器。關掉的時候，ECHO 和 REVERB 的尾巴會自己散完。
export const FX = [['echo', 'ECHO'], ['verb', 'REVERB'], ['flg', 'FLANGER'], ['flt', 'FILTER'], ['trans', 'TRANS'], ['roll', 'ROLL']];
export const BT = [1 / 8, 1 / 4, 1 / 2, 3 / 4, 1, 2, 4, 8];
const START = { echo: 3, verb: 4, flg: 6, flt: 6, trans: 2, roll: 2 };

export class BeatFX {
  constructor(c) {
    this.c = c; const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, B = (t, f, q) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q) b.Q.value = q; return b; };
    this.in = G(1); this.out = G(1); this.dry = G(1); this.in.connect(this.dry).connect(this.out); this.type = 'echo'; this.on = false; this.depth = .5; this.bi = { ...START }; this.bpm = 120; const n = this.n = {};
    const late = w => { const d = c.createDelay(.05); d.delayTime.value = 128 / c.sampleRate; d.connect(w); return d; }, send = () => { const g = G(0); this.in.connect(g); return g; }, wet = () => { const g = G(0); g.connect(this.out); return g; };
    { const s = send(), d = c.createDelay(8), fb = G(.5), hp = B('highpass', 90), lp = B('lowpass', 7500), w = wet(); s.connect(d); d.connect(hp).connect(lp).connect(fb).connect(d); d.connect(late(w)); n.echo = { s, d, fb, w }; }
    { const s = send(), pre = c.createDelay(.1), v = c.createConvolver(), hp = B('highpass', 160), w = wet(); pre.delayTime.value = .018; v.buffer = room(c, 2.8); s.connect(pre).connect(hp).connect(v).connect(w); n.verb = { s, w }; }
    { const s = send(), d = c.createDelay(.05), fb = G(.62), w = wet(), l = c.createOscillator(), a = G(.0023); d.delayTime.value = .0031; s.connect(d); d.connect(fb).connect(d); d.connect(w); l.type = 'sine'; l.connect(a).connect(d.delayTime); l.start(); n.flg = { s, w, l }; }
    { const s = send(), f = B('lowpass', 1100, 5), w = wet(), l = c.createOscillator(), a = G(2400); s.connect(f).connect(w); l.type = 'sine'; l.connect(a).connect(f.detune); l.start(); n.flt = { s, w, l, a }; }
    { const s = send(), g = G(.5), w = wet(), a = G(.5), soft = B('lowpass', 90, .5); s.connect(g).connect(w); soft.connect(a).connect(g.gain); n.trans = { s, w, g, a, soft }; }
    { const s = send(), d = c.createDelay(8), fb = G(0), w = wet(); s.gain.value = 1; s.connect(d); d.connect(fb).connect(d); d.connect(late(w)); n.roll = { s, d, fb, w }; } // 一直在聽，按下去就把剛剛那一段抓住
    this.time(true);
  }
  get beats() { return BT[this.bi[this.type]]; }
  sec() { return Math.min(7.9, this.beats * 60 / this.bpm); }
  p(param, v, k = .012) { const t = this.c.currentTime; param.cancelScheduledValues(t); if (k) param.setTargetAtTime(v, t, k); else param.setValueAtTime(v, t); }
  time(now) { // 換拍數或速度
    const s = this.sec(), n = this.n, sr = this.c.sampleRate, q = (Math.round(s * sr) - 128) / sr; // 回授繞一圈會多 128 個取樣，先扣掉，重複很多次也不會漂
    if (this.type === 'echo') this.p(n.echo.d.delayTime, q, now ? 0 : .05); if (this.type === 'roll') this.p(n.roll.d.delayTime, q, 0); if (this.type === 'flg') this.p(n.flg.l.frequency, 1 / s, 0); if (this.type === 'flt') this.p(n.flt.l.frequency, 1 / s, 0); if (this.type === 'trans' && this.on) this.gate();
  }
  gate(at) { const n = this.n.trans, l = this.c.createOscillator(); l.type = 'square'; l.frequency.value = 1 / this.sec(); l.connect(n.soft); try { n.l?.stop(); n.l?.disconnect(); } catch { } n.l = l; l.start(at ?? (this.at?.() ?? this.c.currentTime)); }
  tempo(b) { if (!(b > 20) || Math.abs(b - this.bpm) < .02) return; this.bpm = b; this.time(); }
  level(v) { this.depth = v; if (this.on) this.mix(); }
  mix(k) { const { echo, verb, flg, flt, trans, roll } = this.n, v = this.depth, t = this.type; let dry = 1;
    if (t === 'echo') { this.p(echo.s.gain, 1, k); this.p(echo.w.gain, .15 + v * .85, k); this.p(echo.fb.gain, .25 + v * .6, k); }
    if (t === 'verb') { this.p(verb.s.gain, 1, k); this.p(verb.w.gain, v * 1.15, k); dry = 1 - v * .45; }
    if (t === 'flg') { this.p(flg.s.gain, 1, k); this.p(flg.w.gain, v * .9, k); }
    if (t === 'flt') { this.p(flt.s.gain, 1, k); this.p(flt.w.gain, 1, k); this.p(flt.a.gain, 400 + v * 3200, k); dry = 0; }
    if (t === 'trans') { this.p(trans.s.gain, 1, k); this.p(trans.w.gain, 1, k); this.p(trans.g.gain, 1 - v / 2, k); this.p(trans.a.gain, v / 2, k); dry = 0; }
    if (t === 'roll') { this.p(roll.s.gain, 0, .002); this.p(roll.fb.gain, 1, .002); this.p(roll.w.gain, v < .5 ? v * 2 : 1, .002); dry = clamp((.5 - v) * 2, 0, 1); }
    this.p(this.dry.gain, dry, t === 'roll' ? .002 : k); }
  set(on) { this.on = on; const n = this.n; if (on) { this.time(true); if (this.type === 'trans') this.gate(); this.mix(); return; } this.p(this.dry.gain, 1, .006); this.p(n.echo.s.gain, 0, .006); this.p(n.verb.s.gain, 0, .006); for (const k of ['flg', 'flt', 'trans']) { this.p(n[k].s.gain, 0, .01); this.p(n[k].w.gain, 0, .006); } this.p(n.roll.w.gain, 0, .004); this.p(n.roll.fb.gain, 0, .004); this.p(n.roll.s.gain, 1, .004); try { n.trans.l?.stop(this.c.currentTime + .1); } catch { } n.trans.l = null; }
  pick(t) { const was = this.on; if (was) this.set(false); this.type = t; this.time(true); if (was) this.set(true); }
  step(d) { this.bi[this.type] = clamp(this.bi[this.type] + d, 0, BT.length - 1); this.time(); }
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
export function room(c, s) { const n = Math.floor(c.sampleRate * s), b = c.createBuffer(2, n, c.sampleRate); let sum = 0; for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); let y = 0, r = 12345 + k * 777; for (let i = 0; i < n; i++) { r = (r * 16807) % 2147483647; const w = r / 1073741823.5 - 1, t = i / n, cut = .75 - .6 * t; y += (w - y) * cut; d[i] = y * (1 - t) ** 3.2 * Math.min(1, i / (c.sampleRate * .004)); sum += d[i] * d[i]; } } const g = 1 / Math.sqrt(sum / 2); for (let k = 0; k < 2; k++) { const d = b.getChannelData(k); for (let i = 0; i < n; i++) d[i] *= g; } return b; }

// 簡單盤用的：每一軌自己一組 DELAY、REVERB，接在推桿後面，關掉以後尾巴自己散完
export const DT = [1 / 4, 1 / 2, 3 / 4, 1, 2];
export class DeckFX {
  constructor(c) {
    this.c = c; const G = v => { const g = c.createGain(); g.gain.value = v; return g; }, B = (t, f) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; return b; };
    this.in = G(1); this.out = G(1); this.in.connect(this.out); this.on = { d: false, r: false }; this.v = .5; this.bpm = 120; this.i = 1; const late = c.createDelay(.05); late.delayTime.value = 128 / c.sampleRate;
    this.ds = G(0); this.dl = c.createDelay(6); this.fb = G(.4); this.dw = G(0); const hp = B('highpass', 110), lp = B('lowpass', 6500); this.in.connect(this.ds).connect(this.dl); this.dl.connect(hp).connect(lp).connect(this.fb).connect(this.dl); this.dl.connect(late).connect(this.dw).connect(this.out);
    this.rs = G(0); this.rw = G(0); const pre = c.createDelay(.1), h2 = B('highpass', 180), v = c.createConvolver(); pre.delayTime.value = .02; v.buffer = room(c, 3.2); this.in.connect(this.rs).connect(pre).connect(h2).connect(v).connect(this.rw).connect(this.out); this.level(.5); this.time(true);
  }
  p(a, v, k = .012) { const t = this.c.currentTime; a.cancelScheduledValues(t); k ? a.setTargetAtTime(v, t, k) : a.setValueAtTime(v, t); }
  time(now) { const sr = this.c.sampleRate, s = Math.min(5.9, DT[this.i] * 60 / this.bpm); this.p(this.dl.delayTime, (Math.round(s * sr) - 128) / sr, now ? 0 : .05); }
  tempo(b) { if (!(b > 20) || Math.abs(b - this.bpm) < .02) return; this.bpm = b; this.time(); }
  beat(i) { this.i = i; this.time(); }
  level(v) { this.v = v; this.p(this.dw.gain, v * 1.05); this.p(this.fb.gain, .22 + v * .56); this.p(this.rw.gain, v * 1.3); }
  set(k, on) { this.on[k] = on; this.p((k === 'd' ? this.ds : this.rs).gain, on ? 1 : 0, .006); }
}
