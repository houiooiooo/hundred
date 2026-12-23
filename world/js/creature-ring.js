// 打開一顆光球：牠身邊排出一圈，每一下一個點，從最上面順時針走。只有排、認、畫，不碰聲音
const TAU = Math.PI * 2, turn = (a, b) => { const d = Math.abs(a - b) % 1; return Math.min(d, 1 - d); };
const force = f => f.e16 ||= (() => { const c = f.ch[0], n = c.length, E = Array.from({ length: 16 }, (_, k) => { let p = 0; for (let i = Math.floor(k / 16 * n), z = Math.floor((k + 1) / 16 * n); i < z; i += 5) p = Math.max(p, Math.abs(c[i])); return p; }), m = Math.max(...E, 1); return E.map(v => v / m); })();
export const taps = T => { const G = new Map(); for (const s of T.S) for (const e of s.ev) { const g = G.get(e.g); if (!g || e.b < g.b) G.set(e.g, { g: e.g, b: e.b, a: e.b / T.N % 1, on: !e.off, e: e.v ?? .5, s }); } return [...G.values()]; };
export const dots = (l, f, T) => T ? taps(T) : force(f).map((e, i) => ({ i, a: i / 16, on: !!(l.mk >> i & 1), e }));
export const near = (D, a, w) => { let b = null, m = w; for (const d of D) { const q = turn(d.a, a); if (q < m) { m = q; b = d; } } return b; };
export const flick = (T, g, on) => { for (const s of T.S) for (const e of s.ev) if (e.g === g) { if (on) delete e.off; else e.off = 1; } };
export function add(T, i) { // 空的地方加一下：學離它最近的那一下
  const b = i / 16 * T.N, L = taps(T); let s = null, m = null, md = 9; for (const q of T.S) for (const e of q.ev) if (e.t === 'hit') { const d = turn(e.b / T.N, i / 16) + (e.off ? 2 : 0); if (d < md) { md = d; m = e; s = q; } } if (!m) return null; const g = Math.max(0, ...L.map(q => q.g)) + 1, { off, ...e } = m; s.ev.push({ ...e, b, g, t: 'hit', neu: 1 }); s.ev.sort((x, y) => x.b - y.b); return g;
}
export const drop = (T, g) => { for (const s of T.S) s.ev = s.ev.filter(e => e.g !== g); };
export function draw(cv, o) { // o：{ x, y, R, K, D 點, ph 走到哪, dark }；空的 o 就擦掉
  const Q = Math.min(2.5, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight, x = cv.getContext('2d'); if (cv.width !== Math.round(w * Q) || cv.height !== Math.round(h * Q)) { cv.width = Math.round(w * Q); cv.height = Math.round(h * Q); } x.setTransform(Q, 0, 0, Q, 0, 0); x.clearRect(0, 0, w, h); if (!o) return; const { R, K, D, ph } = o, k = o.k; x.translate(o.x, o.y); x.globalAlpha = k; const r0 = R * (.8 + .2 * k), P = (a, r = r0) => { const t = a * TAU - Math.PI / 2; return [Math.cos(t) * r, Math.sin(t) * r]; };
  x.strokeStyle = 'rgba(22,19,25,.86)'; x.lineWidth = 42 * K; x.beginPath(); x.arc(0, 0, r0, 0, TAU); x.stroke();
  x.strokeStyle = 'rgba(243,238,230,.2)'; x.lineWidth = 1.5; for (let i = 0; i < 16; i++) { const l = i % 4 ? 4 : 11, [a, b] = P(i / 16, r0 - 18 * K), [c, d] = P(i / 16, r0 - 18 * K + l * K); x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  if (ph != null) { const [a, b] = P(ph, r0 - 20 * K), [c, d] = P(ph, r0 + 20 * K); x.strokeStyle = '#ff6a55'; x.lineWidth = 2.5 * K; x.lineCap = 'round'; x.beginPath(); x.moveTo(a, b); x.lineTo(c, d); x.stroke(); }
  for (const d of D) { const [a, b] = P(d.a), age = ph == null ? 1 : (ph - d.a + 1) % 1, hot = d.on ? Math.max(0, 1 - age * 9) : 0, s = (3.5 + 6.5 * Math.min(1, d.e) + 3 * hot) * K; x.beginPath(); x.arc(a, b, d.on ? s : 4.5 * K, 0, TAU); if (d.on) { x.fillStyle = hot > .05 ? '#ff6a55' : '#fffaf2'; x.fill(); } else { x.strokeStyle = 'rgba(255,250,242,.5)'; x.lineWidth = 1.5; x.stroke(); } }
}
