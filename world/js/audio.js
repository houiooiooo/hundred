// 聲音引擎：匯入、分析、兩個轉盤、混音、錄音
import { extractAudio, toM4A } from './mp4audio.js';
import { BeatFX, DeckFX } from './fx.js';

export const eng = {
  ctx: null, decks: [], items: [], x: .5,
  async start() {
    if (this.ctx) { if (this.ctx.state !== 'running') await this.ctx.resume(); return this; }
    try { if (navigator.audioSession) navigator.audioSession.type = 'playback'; } catch { }
    const c = this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); c.resume(); await this.mods(c); return this.wire(c);
  },
  mods: c => c.audioWorklet.addModule(new URL('./deck-worklet.js', import.meta.url)),
  wire(c) { // 把盤、效果、總輸出接到引擎上
    this.master = c.createGain(); this.master.gain.value = .9; const lim = c.createDynamicsCompressor(); Object.assign(lim, {}); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .002; lim.release.value = .12; this.master.connect(lim); lim.connect(c.destination); this.rec = new AudioWorkletNode(c, 'rec', { numberOfInputs: 1, numberOfOutputs: 0 }); lim.connect(this.rec); this.out = lim; this.level = 0; this.rec.port.onmessage = ({ data }) => { if (typeof data === 'number') this.level = data; else if (data === 'done') this.recDone?.(); else this.chunks.push(data); };
    this.decks = [0, 1].map(i => new Deck(c, i, this.master)); this.decks.forEach(d => { d.efx = new DeckFX(c); d.fade.disconnect(); d.fade.connect(d.efx.in); d.efx.out.connect(this.master); d.tail = d.efx.out; }); this.cross(this.x); this.lim = lim; this.fx = new BeatFX(c); this.fx.at = () => { const d = this.fxDeck(); if (!d?.beat()) return c.currentTime; const B = d.B(), r = B - ((d.now() - d.first * d.sr) % B + B) % B; return c.currentTime + r / d.sr / Math.max(.1, d.tempo); }; this.fxTo(this.fxc); return this;
  },
  // 引擎整個停掉、叫不醒的時候才用（合成獸按播放時的保險，creature.js 的 rebuild）：另開一個，取樣率照舊，接好了才把舊的關掉。兩個盤是新的，下次碰 DJ 台會自己把原本那首放回去，停在第一拍
  fresh() { const C = window.AudioContext || window.webkitAudioContext, o = { latencyHint: 'interactive' }; let c; try { c = new C({ ...o, sampleRate: this.ctx.sampleRate }); } catch { c = new C(o); } c.resume().catch(() => { }); return c; },
  renew(c) {
    const { ctx, lim, fx } = this; this.ctx = c; this.wire(c); if (this.mv != null) this.vol(this.mv); if (this.recording) this.rec.port.postMessage('on');
    if (fx) { const f = this.fx; Object.assign(f, { bi: { ...fx.bi }, bpm: fx.bpm, type: fx.type, depth: fx.depth, w: fx.w }); f.time(true); if (fx.on) f.set(true); }
    try { lim?.disconnect(); } catch { } ctx?.close?.().catch(() => { });
  },
  // BEAT FX 接在哪裡：1、2 接在推桿後面，MST 接在總輸出前面
  fxc: 'M', fxDeck() { if (this.fxc !== 'M') return this.decks[this.fxc]; const w = d => (d.it ? 1 : 0) + (d.playing ? 10 : 0) + d.fade.gain.value; return w(this.decks[1]) > w(this.decks[0]) ? this.decks[1] : this.decks[0]; },
  fxTo(ch) { this.fxc = ch; if (!this.fx) return; const f = this.fx, src = [this.decks[0].tail, this.decks[1].tail]; for (const n of [...src, this.master, f.out]) { try { n.disconnect(); } catch { } } src.forEach((s, i) => s.connect(ch === i ? f.in : this.master)); this.master.connect(ch === 'M' ? f.in : this.lim); f.out.connect(ch === 'M' ? this.lim : this.master); },
  fxTick() { const d = this.fx && this.fxDeck(); if (d?.it?.bpm) this.fx.tempo(d.it.bpm * d.tempo); for (const q of this.decks) if (q.it?.bpm) q.efx.tempo(q.it.bpm * q.tempo); },
  cross(x) { this.x = x; if (!this.ctx) return; const t = this.ctx.currentTime, a = Math.cos(x * Math.PI / 2), b = Math.sin(x * Math.PI / 2), k = 1 / Math.max(.7071, 0); this.decks[0].fade.gain.setTargetAtTime(Math.min(1, a * k), t, .008); this.decks[1].fade.gain.setTargetAtTime(Math.min(1, b * k), t, .008); },
  vol(v) { this.mv = v; if (this.ctx) this.master.gain.setTargetAtTime(.9 * (v / .8) ** 1.6, this.ctx.currentTime, .01); },
  recording: false, chunks: [],
  recStart() { this.chunks = []; this.rec.port.postMessage('on'); this.recording = true; this.recAt = performance.now(); },
  async recStop() { this.recording = false; await new Promise(r => { this.recDone = r; this.rec.port.postMessage('off'); setTimeout(r, 800); }); const n = this.chunks.reduce((s, c) => s + c[0].length, 0), L = new Int16Array(n), R = new Int16Array(n); let o = 0; for (const [a, b] of this.chunks) { L.set(a, o); R.set(b, o); o += a.length; } this.chunks = []; return { ch: [L, R], sr: this.ctx.sampleRate }; },
  // ── 匯入 ──
  async decode(buf) { const c = this.ctx || new OfflineAudioContext(2, 1, 48000); const b = await new Promise((ok, no) => { const p = c.decodeAudioData(buf, ok, no); p?.catch?.(no); }); return b; },
  async importFile(file, name) {
    await this.start(); const nm = (name || file.name || '聲音').replace(/\.[^.]+$/, ''), isVid = /^video\//.test(file.type) || /\.(mov|mp4|m4v)$/i.test(file.name || ''); let buf = null, from = 'file', aac = null;
    if (isVid) { let x = null; try { x = await extractAudio(file); } catch (e) { console.warn(e); } if (x) { if (x.seconds > 1200) throw { code: 'long' }; from = 'video'; aac = { data: x.data, rate: x.rate, channels: x.channels, cfg: x.cfg }; try { buf = await this.decode(x.data.buffer.slice(x.data.byteOffset, x.data.byteOffset + x.data.byteLength)); } catch { buf = null; } } if (!buf && file.size > 4e8) throw { code: 'big' }; }
    if (!buf) { if (file.size > 3e8) throw { code: 'big' }; try { buf = await this.decode(await file.arrayBuffer()); } catch { throw { code: isVid ? 'silent' : 'format' }; } } let pk = 0; const d = buf.getChannelData(0); for (let i = 0; i < d.length; i += 64) pk = Math.max(pk, Math.abs(d[i])); if (pk < .0008) throw { code: 'silent' };
    return this.fromBuffer(buf, nm, from, aac && { aac });
  },
  async fromBuffer(buf, name, from, more) { const ch = []; for (let c = 0; c < Math.min(2, buf.numberOfChannels); c++) ch.push(to16(buf.getChannelData(c))); return this.item({ name, from, ch, sr: buf.sampleRate, ...more }); },
  async item(o) { const it = { id: o.id || 'a' + Date.now() + Math.random().toString(36).slice(2, 6), t: o.t || Date.now(), ...o, len: o.ch[0].length / o.sr, a: o.a || 0, b: o.b || o.ch[0].length / o.sr, cues: o.cues || [] }; if (!it.wave) Object.assign(it, await analyze(it)); return it; },
};
export function to16(f) { const o = new Int16Array(f.length); for (let i = 0; i < f.length; i++) { const v = f[i]; o[i] = v >= 1 ? 32767 : v <= -1 ? -32768 : v * 32767; } return o; }
let wk, seq = 0; const wait = new Map();
function analyze(it) { wk ||= Object.assign(new Worker(new URL('./analyze-worker.js', import.meta.url)), { onmessage: ({ data }) => { wait.get(data.id)?.(data); wait.delete(data.id); } }); return new Promise(ok => { const id = ++seq; wait.set(id, d => ok({ wave: { lo: d.lo, mi: d.mi, hi: d.hi, pps: d.pps }, bpm: d.bpm, off: d.off })); wk.postMessage({ id, L: it.ch[0], R: it.ch[1], sr: it.sr }); }); }

class Deck {
  constructor(c, i, out) {
    this.c = c; this.i = i; this.node = new AudioWorkletNode(c, 'deck', { numberOfInputs: 0, outputChannelCount: [2] }); const F = (t, f, q) => { const b = c.createBiquadFilter(); b.type = t; b.frequency.value = f; if (q) b.Q.value = q; return b; }; this.trim = c.createGain(); this.lo = F('lowshelf', 180); this.mi = F('peaking', 1100, .8); this.hi = F('highshelf', 4200); this.lp = F('lowpass', 20000, .9); this.hp = F('highpass', 10, .9); this.fade = c.createGain(); this.ch = c.createGain(); this.an = c.createAnalyser(); this.an.fftSize = 512; this.buf = new Float32Array(512); this.hp.connect(this.an); [this.node, this.trim, this.lo, this.mi, this.hi, this.lp, this.hp, this.ch, this.fade, out].reduce((a, b) => (a.connect(b), b));
    this.pos = 0; this.rate = 0; this.at = 0; this.tempo = 1; this.playing = false; this.cue = 0; this.loop = null; this.k = { lo: .5, mi: .5, hi: .5, f: .5, tr: .5 }; this.base = 1; this.q = true; this.last = null; this.inP = null; this.node.port.onmessage = ({ data: m }) => { if (m.t === 'pos') { this.pos = m.v; this.rate = m.r; this.at = c.currentTime; } if (m.t === 'end') { this.playing = false; this.onend?.(); } };
  }
  send(t, v) { this.node.port.postMessage({ t, v }); }
  load(it) { this.it = it; const a = Math.round(it.a * it.sr), b = Math.round(it.b * it.sr), ch = it.ch.map(x => a === 0 && b >= x.length ? x : x.slice(a, b)); this.sr = it.sr; this.k0 = it.sr / this.c.sampleRate; this.n = ch[0].length; this.node.port.postMessage({ t: 'load', ch, pos: 0, k0: this.k0 }); this.playing = false; this.loop = this.last = this.inP = null; this.rev = false; this.pos = 0; this.rate = 0; this.setTempo(1); this.cues = it.cues ||= []; const bt = this.beat(); this.first = bt ? ((it.off - it.a) % bt + bt) % bt : 0; this.cue = this.first * this.sr; this.seek(this.cue); let pk = 0; for (let i = 0; i < ch[0].length; i += 40) pk = Math.max(pk, Math.abs(ch[0][i])); this.base = Math.min(2.5, .82 / Math.max(.12, pk / 32768)); this.knob('tr', this.k.tr); this.dur = this.n / this.sr; }
  beat() { return this.it?.bpm ? 60 / this.it.bpm : 0; }
  now() { return clamp(this.pos + this.rate * (this.c.currentTime - this.at) * this.c.sampleRate, 0, this.n || 0); }
  get over() { return this.n > 0 && !this.playing && this.now() >= this.n - this.sr * .03; } // 放到底了
  play(v) { if (v && this.over && !this.rev) this.seek(0); this.playing = v; this.send('play', v); } // 放到底再按 PLAY，從頭放
  seek(p) { p = clamp(p, 0, this.n - 1); this.send('seek', p); this.pos = p; if (!this.playing) this.rate = 0; this.at = this.c.currentTime; }
  setTempo(v) { this.tempo = v; this.send('tempo', v * (this.k0 || 1)); }
  bend(v) { this.send('bend', v); } grab() { this.held = true; this.send('grab'); } move(sec) { this.send('move', sec * this.sr); } drop() { this.held = false; this.send('drop'); }
  scratch(r) { this.send('scr', r == null ? null : r * (this.k0 || 1)); }
  setLoop(l) { if (l) this.last = l; this.loop = l; this.send('loop', l); }
  set(k, v) { this[k] = v; this.send(k, v); } // rev、mt、slip、sl、sh
  B() { return (this.beat() || .5) * this.sr; }
  snap(p) { if (!this.beat()) return p; const b = this.B(), F = this.first * this.sr, q = F + Math.round((p - F) / b) * b; return q < 0 ? F : q; }
  go(p) { // QUANTIZE 開著又在播的時候，跳過去還在拍子上
    if (this.q && this.playing && this.beat()) { const b = this.B(); let d = (this.now() - p) % b; if (d < 0) d += b; if (d > b / 2) d -= b; p += d; if (p < 0) p += b; } this.seek(p);
  }
  jump(beats) { const d = beats * this.B(); if (this.loop) { const [a, b] = this.loop; if (a + d < 0 || b + d > this.n) return; this.setLoop([a + d, b + d]); } const p = this.now() + d; if (p >= 0 && p < this.n) this.seek(p); }
  loopIn() { this.inP = this.q ? this.snap(this.now()) : this.now(); }
  loopOut() { if (this.inP == null) return false; let e = this.q ? this.snap(this.now()) : this.now(); if (e <= this.inP) e = this.inP + this.B(); e = Math.min(e, this.n); this.beats = Math.max(1 / 16, (e - this.inP) / this.B()); this.setLoop([this.inP, e]); if (this.now() >= e) this.seek(this.inP + (this.now() - e) % (e - this.inP)); return true; }
  reloop() { if (this.loop) this.setLoop(null); else if (this.last) { this.setLoop(this.last); this.go(this.last[0]); } }
  edge(i, d) { if (!this.loop) return; const l = [...this.loop]; l[i] = clamp(l[i] + d, i ? l[0] + 200 : 0, i ? this.n : l[1] - 200); this.beats = (l[1] - l[0]) / this.B(); this.setLoop(l); if (this.now() >= l[1]) this.seek(l[0]); }
  peak() { this.an.getFloatTimeDomainData(this.buf); let m = 0; for (const v of this.buf) { const a = Math.abs(v); if (a > m) m = a; } return m; }
  vol(v) { this.ch.gain.setTargetAtTime(v * v * (3 - 2 * v) * .35 + v * .65, this.c.currentTime, .008); }
  autoLoop(beats) { const B = this.B(); let s = this.now(); if (this.q) s = beats < 1 && this.beat() ? this.first * this.sr + Math.floor((s - this.first * this.sr) / (B * beats)) * B * beats : this.snap(s); s = clamp(s, 0, this.n - 1); const e = Math.min(this.n, s + B * beats); this.beats = beats; this.setLoop([s, e]); if (this.now() > e) this.seek(s); }
  halve(k) { if (!this.loop) return; const b = clamp((this.beats || 4) * k, 1 / 32, 64); this.beats = b; const s = this.loop[0], e = Math.min(this.n, s + (this.beat() || .5) * this.sr * b); const p = this.now(); this.setLoop([s, e]); if (p >= e) this.seek(s + (p - s) % (e - s)); }
  knob(n, v) { this.k[n] = v; const t = this.c.currentTime, S = (p, x) => p.setTargetAtTime(x, t, .012); if (n === 'f') { const d = (v - .5) * 2; S(this.lp.frequency, d < -.03 ? 20000 * Math.pow(.006, -d) : 20000); S(this.hp.frequency, d > .03 ? 20 * Math.pow(300, d) : 10); } else if (n === 'tr') { const dB = v < .5 ? (v < .01 ? -90 : 40 * Math.log10(v / .5)) : (v - .5) * 18; S(this.trim.gain, this.base * 10 ** (dB / 20)); } else S(this[n].gain, v < .5 ? -26 * (1 - v / .5) : (v - .5) * 12); } // EQ：−26 到 +6
}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

// ── 存成檔案：影片來的聲音原封不動裝成 M4A，其他的壓成 320k 的 MP3 ──
export const kindOf = it => it.aac ? 'm4a' : 'mp3';
export async function pack(it, on) {
  if (it.aac) return toM4A(it.aac, it.a > .02 ? it.a : 0, it.b < it.len - .02 ? it.b : 1e9); const a = Math.round(it.a * it.sr), b = Math.round(it.b * it.sr), ch = it.ch.map(x => x.slice(a, b));
  return new Promise((ok, no) => { const w = new Worker(new URL('../vendor/mp3-worker.js', import.meta.url)); w.onmessage = ({ data }) => { if (data.done) { w.terminate(); ok(data.done); } else on?.(data.p); }; w.onerror = e => { w.terminate(); no(e); }; w.postMessage({ ch, sr: it.sr }, ch.map(x => x.buffer)); });
}

// ── 手機裡的小倉庫：只存在這台裝置 ──
export const shelf = {
  open() { return this.p ||= new Promise((ok, no) => { try { const r = indexedDB.open('baiqian-sound', 1); r.onupgradeneeded = () => r.result.createObjectStore('a', { keyPath: 'id' }); r.onsuccess = () => ok(r.result); r.onerror = () => no(r.error); } catch (e) { no(e); } }); },
  async all() { try { const d = await this.open(); return await new Promise((ok, no) => { const r = d.transaction('a').objectStore('a').getAll(); r.onsuccess = () => ok(r.result); r.onerror = no; }); } catch { return []; } },
  async put(it) { try { const d = await this.open(); const { ...o } = it; await new Promise((ok, no) => { const t = d.transaction('a', 'readwrite'); t.objectStore('a').put(o); t.oncomplete = ok; t.onerror = t.onabort = () => no(t.error); }); return true; } catch { return false; } },
  async del(id) { try { const d = await this.open(); d.transaction('a', 'readwrite').objectStore('a').delete(id); } catch { } },
};

// ── 示範：沒有匯入東西時也能馬上玩 ──
export async function demo(kind) {
  const sr = 44100, bpm = kind === 'beat' ? 124 : 120, B = 60 / bpm, bars = 16, T = bars * 4 * B, c = new OfflineAudioContext(2, Math.ceil(T * sr), sr), g = c.createGain(); g.gain.value = .8; g.connect(c.destination); const nb = c.createBuffer(1, sr, sr), nd = nb.getChannelData(0); let s = 7; for (let i = 0; i < sr; i++) { s = s * 16807 % 2147483647; nd[i] = s / 1073741823 - 1; }
  const noise = (t, d, f, v, type = 'highpass', pan = 0) => { const n = c.createBufferSource(), q = c.createBiquadFilter(), a = c.createGain(), p = c.createStereoPanner(); n.buffer = nb; q.type = type; q.frequency.value = f; a.gain.setValueAtTime(v, t); a.gain.exponentialRampToValueAtTime(.0008, t + d); p.pan.value = pan; n.connect(q).connect(a).connect(p).connect(g); n.start(t, (t * 7) % .5, d + .02); }; const osc = (type, f, t, d, v, o = {}) => { const x = c.createOscillator(), a = c.createGain(), q = c.createBiquadFilter(); x.type = type; x.frequency.setValueAtTime(f, t); if (o.to) x.frequency.exponentialRampToValueAtTime(o.to, t + (o.td || .09)); x.detune.value = o.det || 0; q.type = 'lowpass'; q.frequency.setValueAtTime(o.cut || 18000, t); if (o.cut2) q.frequency.linearRampToValueAtTime(o.cut2, t + d); a.gain.setValueAtTime(.0001, t); a.gain.linearRampToValueAtTime(v, t + (o.a || .003)); a.gain.setValueAtTime(v, t + Math.max(o.a || .003, d * (o.h || .05))); a.gain.exponentialRampToValueAtTime(.0006, t + d); x.connect(q).connect(a).connect(g); x.start(t); x.stop(t + d + .02); };
  if (kind === 'beat') for (let b = 0; b < bars * 4; b++) { const t = b * B, bar = b >> 2; osc('sine', 150, t, .34, .95, { to: 46 }); if (bar >= 2) noise(t + B / 2, .09, 7500, .3, 'highpass', .2); if (bar >= 4 && b % 2) { noise(t, .16, 1700, .42, 'bandpass', -.1); } if (bar >= 1) for (let q = 0; q < 4; q++) noise(t + q * B / 4, .03, 9500, q % 2 ? .06 : .11, 'highpass', -.3); if (bar >= 4) for (const [q, n] of [[.5, 0], [.75, 0], [1.5, 3], [2.5, 0], [3.25, -2]]) if (b % 4 === Math.floor(q)) osc('sawtooth', 55 * 2 ** (n / 12), t + (q % 1) * B, .2, .3, { cut: 420, cut2: 160 }); }
  else { const P = [[0, 3, 7, 10], [-4, 3, 8, 12], [-7, 0, 5, 9], [-2, 2, 5, 10]]; for (let b = 0; b < bars; b += 2) { const t = b * 4 * B, ch = P[b / 2 % 4]; for (const n of ch) for (const d of [-7, 6]) osc('sawtooth', 220 * 2 ** (n / 12), t, 8 * B, .05, { det: d, cut: 500 + b * 90, cut2: 1700, a: 1.2, h: .7 }); osc('sine', 55 * 2 ** (ch[0] / 12), t, 8 * B, .28, { a: .4, h: .7 }); for (let k = 0; k < 16; k++) if ((k * 5) % 7 < 3) osc('triangle', 440 * 2 ** ((ch[k % 4] + (k % 3 === 0 ? 12 : 0)) / 12), t + k * B / 2, .5, .11, { a: .004 }); } for (let b = 0; b < bars * 4; b++) if (b >= 16) noise(b * B, .05, 6000, .07); }
  const buf = await c.startRendering(); const it = await eng.item({ id: 'demo-' + kind, t: 0, name: kind === 'beat' ? '示範　鼓' : '示範　和弦', from: 'demo', ch: [to16(buf.getChannelData(0)), to16(buf.getChannelData(1))], sr });
  it.bpm = bpm; it.off = 0; return it;
}
