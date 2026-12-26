// 家的俯瞰：屋外的牌子怎麼排、線怎麼畫。裏表同一份。
// 牌子一排放不下就分兩排；誰在哪一排、前後怎麼排，挑線最不交叉、最不壓到別的牌子和圓點的那一種。排好以後房子轉動不重排，牌子才不會跳來跳去。
const over = (a, b, c, d) => { const s = (p, q, r) => (q[0] - p[0]) * (r[1] - p[1]) - (q[1] - p[1]) * (r[0] - p[0]); return s(a, b, c) * s(a, b, d) < 0 && s(c, d, a) * s(c, d, b) < 0; };
const off = (p, a, b) => { const x = b[0] - a[0], y = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * x + (p[1] - a[1]) * y) / (x * x + y * y || 1))); return Math.hypot(a[0] + x * t - p[0], a[1] + y * t - p[1]); };
const sum = R => R.reduce((s, o) => s + o.w, 0);
function line(R, a, b, two) { // 一排：盡量靠近自己的東西，不重疊；兩排的時候中間留寬一點，讓另一排的線過得去
  const g = Math.max(6, R.length > 1 ? Math.min(two ? 20 : 10, (b - a - sum(R)) / (R.length - 1)) : 6); R.forEach(o => { o.x = o.ax; });
  for (let n = 0; n < 24; n++) { for (let i = 0; i < R.length - 1; i++) { const p = R[i], q = R[i + 1], o = (p.w + q.w) / 2 + g - (q.x - p.x); if (o > 0) { p.x -= o / 2; q.x += o / 2; } } if (R[0]) R[0].x = Math.max(R[0].x, a + R[0].w / 2); const z = R[R.length - 1]; if (z) z.x = Math.min(z.x, b - z.w / 2); }
}
const put = (rows, a, b, y, up) => rows.forEach((R, i) => { line(R, a, b, rows.length > 1); R.forEach(o => { o.y = y + (up ? -1 : 1) * (17 + i * 28); o.s = [o.x, o.y + (up ? 12 : -12)]; o.e = [o.ax, o.ay]; }); });
function bad(rows) { // 分數越低越好
  const L = rows.flat(); let c = 0; for (let i = 0; i < L.length; i++) { const p = L[i]; c += Math.abs(p.x - p.ax) * .25 + Math.max(0, Math.abs(p.x - p.ax) - 45) * .9; for (let j = 0; j < L.length; j++) { if (i === j) continue; const q = L[j]; if (j > i && over(p.s, p.e, q.s, q.e)) c += 100; const d = off(q.e, p.s, p.e); if (d < 8) c += (8 - d) * 2.5; if (Math.abs(q.y - p.y) > 9 && (over(p.s, p.e, [q.x - q.w / 2 - 3, q.y], [q.x + q.w / 2 + 3, q.y]))) c += 90; } } return c;
}
function plan(L, a, b, y, up) { // → 每一排有誰
  const S = [...L].sort((p, q) => p.ax - q.ax); if (sum(S) + 6 * (S.length - 1) <= b - a) return best([S], a, b, y, up)[0];
  const C = []; for (let k = 1; k < 2 ** Math.min(9, S.length) - 1; k++) { const R = [S.filter((_, i) => k >> i & 1), S.filter((_, i) => !(k >> i & 1))]; if (R.some(r => sum(r) + 6 * (r.length - 1) > b - a)) continue; put(R, a, b, y, up); C.push([R, bad(R)]); }
  return (C.sort((p, q) => p[1] - q[1]).slice(0, 4).map(q => best(q[0], a, b, y, up)).sort((p, q) => p[1] - q[1])[0] || [[S]])[0];
}
function best(rows, a, b, y, up) {
  const val = R => { if (R.some(r => sum(r) + 6 * (r.length - 1) > b - a)) return 1e9; put(R, a, b, y, up); return bad(R); }; let now = val(rows);
  for (let n = 0; n < 40; n++) { let to = null, v = now; const tryIt = R => { const q = val(R); if (q < v - .01) { v = q; to = R; } }; rows.forEach((r, i) => r.forEach((o, j) => { const rest = rows.map(q => q.filter(p => p !== o)); rest.forEach((q, k) => { for (let m = 0; m <= q.length; m++) { if (k === i && m === j) continue; tryIt(rest.map((z, l) => l === k ? [...z.slice(0, m), o, ...z.slice(m)] : z)); } }); })); if (!to) break; rows = to; now = v; } return [rows, now];
}
export function arrange(memo, O, a, b, top, bot) { // O: [{ i, side, w, ax, ay }]；memo 記住這一次怎麼排
  const id = `${a} ${b} ${O.map(o => o.i + ':' + o.w)}`; if (memo.id !== id) { memo.id = id; memo.r = {}; }
  for (const s of ['t', 'b']) { const L = O.filter(o => o.side === s), y = s === 't' ? top : bot, up = s === 't'; if (!L.length) continue; const R = (memo.r[s] ||= plan(L, a, b, y, up).map(r => r.map(o => o.i))).map(r => r.map(i => L.find(o => o.i === i))); put(R, a, b, y, up); }
}
export function napLine(memo, L, e, a, b, top, bot) { // 睡著的丸丸那條線：線頭放哪裡（只挑一次，房子轉動不換位子）。牌子之間的空位、兩頭的外面，挑最短、不跟別條線交叉的
  const row = s => { const y = s === 't' ? top - 17 : bot + 17; return { y: s === 't' ? top - 9 : bot + 9, R: L.filter(o => o.side === s && Math.abs(o.y - y) < 2).sort((p, q) => p.x - q.x) }; }, x = (R, i) => { const l = i ? R[i - 1].x + R[i - 1].w / 2 : a, r = i < R.length ? R[i].x - R[i].w / 2 : b; return i && i < R.length ? (l + r) / 2 : Math.max(l + (i ? 9 : 0), Math.min(r - (i ? 0 : 9), e[0])); };
  let k = memo.nap?.id === memo.id && memo.nap.k; if (!k) { let v = 1e9; for (const s of ['t', 'b']) { const { y, R } = row(s); for (let i = 0; i <= R.length; i++) { const p = [x(R, i), y], w = i && i < R.length ? R[i].x - R[i].w / 2 - R[i - 1].x - R[i - 1].w / 2 : 99, c = Math.hypot(p[0] - e[0], p[1] - e[1]) + (w < 5 ? 400 : 0) + (p[0] < a || p[0] > b ? 300 : 0) + L.reduce((n, o) => n + (over(p, e, o.s, o.e) ? 120 : 0) + Math.max(0, 8 - off(o.e, p, e)) * 6, 0); if (c < v) { v = c; k = [s, i]; } } } }
  const { y, R } = row(k[0]); return { id: memo.id, k, s: [x(R, Math.min(k[1], R.length)), y] };
}
const n1 = v => v.toFixed(1);
export const lines = O => { const d = O.map(o => `M${n1(o.s[0])} ${n1(o.s[1])}L${n1(o.e[0])} ${n1(o.e[1])}`).join(''), c = r => O.map(o => `<circle cx="${n1(o.e[0])}" cy="${n1(o.e[1])}" r="${r}"/>`).join(''); return `<g class="lo"><path d="${d}"/>${c(2.6)}</g><g class="li"><path d="${d}"/>${c(1.6)}</g>`; }; // 底下墊一條更淡的亮線，壓在深色家具上也看得到
