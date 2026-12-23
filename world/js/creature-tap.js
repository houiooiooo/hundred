// 剛剛敲了什麼：記下每一下，抓出是幾拍的一圈，把歪掉的推回拍子上。只有算，沒有畫面
// 一筆：{ at 毫秒, g 第幾個動作, id 哪一顆, t: 'hit'|'pull', ... }；同一個動作裡的（敲下去再拉長）一起移
const near = (b, s) => Math.abs(b - Math.round(b / s) * s);
export function guess(T) { // 沒有拍子的時候敲的：從間隔猜速度。T 是秒，第一下當第一拍
  if (T.length < 2) return 100; let best = 100, bs = 1e9; for (let v = 70; v <= 165; v++) { let e = 0; for (const t of T) { const b = (t - T[0]) * v / 60, d = near(b, .25) / .125, h = near(b, .5) > .13 ? .10 : near(b, 1) > .13 ? .035 : 0; e += d * d * .9 + h; } e = e / T.length + Math.abs(Math.log2(v / 112)) * .06; if (e < bs) { bs = e; best = v; } } return best;
}
export function phrase(ev, clock) { // clock：{ run, bpm, beat(ms), lag 毫秒 }
  if (!ev.length) return null; const G = new Map(); for (const e of ev) if (!G.has(e.g)) G.set(e.g, e.at); let bpm = clock.bpm, B;
  if (clock.run) B = at => clock.beat(at - clock.lag); else { const T = [...G.values()].map(t => t / 1000); if (T.length < 3) return null; bpm = guess(T); B = at => (at / 1000 - T[0]) * bpm / 60; }
  let S = [...G].map(([g, at]) => [g, B(at)]).sort((a, b) => a[1] - b[1]); for (let i = S.length - 1; i > 0; i--) if (S[i][1] - S[i - 1][1] > 4.3) { S = S.slice(i); break; } // 停超過一小節，前面的就不算
  const end = S[S.length - 1][1], s0 = clock.run ? Math.floor((S[0][1] + .3) / 4) * 4 : 0, need = end - s0; let N = need <= 3.88 ? 4 : need <= 7.88 ? 8 : 16; if (!clock.run) for (const n of [4, 8]) if (Math.abs(need - n) < .2) N = n; S = S.filter(q => q[1] > end - N + .12);
  const m = f => S.reduce((s, q) => s + near(q[1], f), 0) / S.length, st = S.length > 3 && m(1 / 3) < m(.25) * .6 ? 1 / 3 : .25, to = new Map(S.map(([g, b]) => { const d = Math.round(b / st) * st - b; return [g, d * .85]; }));
  const out = ev.filter(e => to.has(e.g)).map(e => { const b = B(e.at) + to.get(e.g); return { ...e, b: ((b % N) + N) % N, abs: b }; }).sort((a, b) => a.abs - b.abs); return { N, bpm, ev: out, n: S.length, long: out.some(e => e.t === 'pull'), tri: st !== .25 };
}
export function ring(cv, p, ph, w = 44) { // 上面那顆圈：每一下在圈上的位置，跟現在轉到哪
  const D = Math.min(3, devicePixelRatio || 1); if (cv.width !== Math.round(w * D)) cv.width = cv.height = Math.round(w * D); const x = cv.getContext('2d'), c = w / 2, r = w * .34; x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, w); x.fillStyle = '#b3271e'; x.beginPath(); x.arc(c, c, w * .47, 0, 7); x.fill(); x.strokeStyle = 'rgba(255,250,242,.4)'; x.lineWidth = 1.5; x.beginPath(); x.arc(c, c, r, 0, 7); x.stroke(); const seen = new Set();
  for (const e of p.ev) { if (seen.has(e.g)) continue; seen.add(e.g); const a = e.b / p.N * Math.PI * 2 - Math.PI / 2; x.fillStyle = '#fffaf2'; x.beginPath(); x.arc(c + Math.cos(a) * r, c + Math.sin(a) * r, w * .055, 0, 7); x.fill(); } const a = ph * Math.PI * 2 - Math.PI / 2; x.strokeStyle = '#fffaf2'; x.lineWidth = 2; x.lineCap = 'round'; x.beginPath(); x.moveTo(c + Math.cos(a) * w * .1, c + Math.sin(a) * w * .1); x.lineTo(c + Math.cos(a) * w * .23, c + Math.sin(a) * w * .23); x.stroke();
}
