// 後面的廚房：費力的事都在這裡算（咬碎、把敲的重算成一圈、算一段試聽），畫面和正在響的聲音不會卡。用的是同一個喉嚨
import { chew } from './creature-food.js';
let V = null; const N = 128, open = sr => V ||= (async () => { self.sampleRate = sr; self.AudioWorkletProcessor = class { constructor() { this.port = { postMessage() { } }; } }; let C; self.registerProcessor = (_, c) => { C = c; }; await import('./creature-voice.js'); return C; })();
const cook = async f => { const c = await chew(f); return { ...c, hit: c.hit && !!f.beat && !f.flow }; }, set = async (p, F) => { for (const f of F || []) p.msg({ t: 'food', id: f.id, beats: f.beats, ...await cook(f) }); };
const JOB = {
  chew: async m => cook(m.f),
  async bake(m) { const p = new (await open(m.sr))(); await set(p, m.foods); let r = null; p.port.postMessage = d => { if (d?.t === 'baked') r = d; }; p.msg({ t: 'bake', key: 0, bpm: m.bpm, src: m.src, A: new Float32Array(m.n), B: new Float32Array(m.n) }); while (p.jobs.length) p.bake(); return { A: r.A, B: r.B }; },
  async mix(m) { const p = new (await open(m.sr))(), n = Math.ceil(m.n / N) * N, A = new Int16Array(n), B = new Int16Array(n), L = new Float32Array(N), R = new Float32Array(N), z = m.sr * .9; await set(p, m.foods); for (const q of m.msgs) p.msg(q); for (let i = 0; i < n; i += N) { p.process([], [[L, R]]); for (let k = 0; k < N; k++) { const g = Math.min(1, (n - i - k) / z) * 32767; A[i + k] = L[k] * g; B[i + k] = R[k] * g; } } return { A, B }; },
};
let q = Promise.resolve(); onmessage = ({ data: m }) => { q = q.then(async () => { try { const r = await JOB[m.k](m), T = new Set(), walk = o => { if (ArrayBuffer.isView(o)) T.add(o.buffer); else if (o && typeof o === 'object') Object.values(o).forEach(walk); }; walk(r); postMessage({ n: m.n_, r }, [...T]); } catch (e) { postMessage({ n: m.n_, e: String(e?.stack || e) }); } }); };
