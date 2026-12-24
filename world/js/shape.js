// 形狀的算法：距離場、把小縫合起來的外形、描邊、從一張紙拆出每個小圖
const INF = 1e12;
// 每一格到最近的「有」有多遠（精確歐氏距離）
export function edt(on, W, H) {
  const n = Math.max(W, H), D = new Float64Array(W * H), f = new Float64Array(n), v = new Int32Array(n), z = new Float64Array(n + 1);
  for (let i = 0; i < D.length; i++) D[i] = on[i] ? 0 : INF;
  const line = (o, st, L) => { for (let i = 0; i < L; i++) f[i] = D[o + i * st]; let k = 0; v[0] = 0; z[0] = -INF; z[1] = INF; for (let q = 1; q < L; q++) { let s; for (;;) { const p = v[k]; s = (f[q] + q * q - f[p] - p * p) / (2 * q - 2 * p); if (s <= z[k] && k > 0) k--; else break; } if (s <= z[k]) { v[k] = q; z[k + 1] = INF; } else { k++; v[k] = q; z[k] = s; z[k + 1] = INF; } } k = 0; for (let q = 0; q < L; q++) { while (z[k + 1] < q) k++; D[o + q * st] = (q - v[k]) ** 2 + f[v[k]]; } };
  for (let x = 0; x < W; x++) line(x, W, H); for (let y = 0; y < H; y++) line(y * W, 1, W);
  const R = new Float32Array(W * H); for (let i = 0; i < R.length; i++) R[i] = Math.sqrt(Math.min(D[i], 1e10)); return R;
}
// 從邊界灌水，灌不到的就是被圍起來的洞
export function holes(f, W, H) {
  const S = new Uint8Array(W * H), Q = new Int32Array(W * H); let a = 0, b = 0; const put = i => { if (!S[i] && f[i] < 0) { S[i] = 1; Q[b++] = i; } };
  for (let x = 0; x < W; x++) { put(x); put((H - 1) * W + x); } for (let y = 0; y < H; y++) { put(y * W); put(y * W + W - 1); }
  while (a < b) { const i = Q[a++], x = i % W; if (x) put(i - 1); if (x < W - 1) put(i + 1); if (i >= W) put(i - W); if (i < W * (H - 1)) put(i + W); }
  for (let i = 0; i < S.length; i++) S[i] = !S[i] && f[i] < 0 ? 1 : 0; return S;
}
// 半徑 R 以內的縫合起來。回傳的場：0 以上是裡面。周圍要留 R+2 格空的
export function close(on, W, H, R) { const d = edt(on, W, H), o = new Uint8Array(W * H); for (let i = 0; i < o.length; i++) o[i] = d[i] > R ? 1 : 0; const f = edt(o, W, H); for (let i = 0; i < f.length; i++) f[i] -= R; return f; }

// 沿著 0 描出外形（走方格），每一圈是一串點
const SEG = { 8: 'LT', 4: 'TR', 2: 'RB', 1: 'BL', 12: 'LR', 6: 'TB', 3: 'RL', 9: 'BT', 14: 'LB', 7: 'TL', 11: 'RT', 13: 'BR', 10: 'LTRB', 5: 'TRBL' };
export function loops(f, W, H) {
  const nx = new Int32Array(W * H * 2).fill(-1), starts = [];
  for (let y = 0; y < H - 1; y++) for (let x = 0; x < W - 1; x++) { const i = y * W + x, c = (f[i] >= 0) * 8 + (f[i + 1] >= 0) * 4 + (f[i + W + 1] >= 0) * 2 + (f[i + W] >= 0); if (!c || c === 15) continue; const E = { T: 2 * i, L: 2 * i + 1, R: 2 * i + 3, B: 2 * (i + W) }, s = SEG[c]; for (let k = 0; k < s.length; k += 2) { nx[E[s[k]]] = E[s[k + 1]]; starts.push(E[s[k]]); } }
  const pt = e => { const i = e >> 1, x = i % W, y = i / W | 0, j = e & 1 ? i + W : i + 1, t = f[i] / (f[i] - f[j]) || 0; return e & 1 ? [x, y + t] : [x + t, y]; }, out = [];
  for (const s of starts) { if (nx[s] < 0) continue; const L = []; let e = s; while (e >= 0 && nx[e] >= 0) { L.push(pt(e)); const n = nx[e]; nx[e] = -1; e = n; } if (L.length > 3) out.push(L); } return out;
}
export function path(L) { const p = new Path2D(); for (const l of L) { const n = l.length, m = i => [(l[i % n][0] + l[(i + 1) % n][0]) / 2, (l[i % n][1] + l[(i + 1) % n][1]) / 2]; p.moveTo(...m(0)); for (let i = 1; i <= n; i++) p.quadraticCurveTo(...l[i % n], ...m(i)); p.closePath(); } return p; }
export function hull(P) { P = P.slice().sort((a, b) => a[0] - b[0] || a[1] - b[1]); const h = Q => { const r = []; for (const p of Q) { while (r.length > 1) { const a = r[r.length - 2], b = r[r.length - 1]; if ((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0]) <= 0) r.pop(); else break; } r.push(p); } r.pop(); return r; }; return h(P).concat(h(P.reverse())); }

const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, Math.round(w)); c.height = Math.max(1, Math.round(h)); return c; };
const px = c => c.getContext('2d', { willReadFrequently: true });

// 一張紙上的好幾個小圖：先把離得近的筆畫算成同一個，slider 決定「多近算同一個」
export function sheet(canvas) {
  const k = Math.min(1, 640 / Math.max(canvas.width, canvas.height)), W = Math.max(2, Math.round(canvas.width * k)), H = Math.max(2, Math.round(canvas.height * k)), c = cv(W, H); px(c).drawImage(canvas, 0, 0, W, H);
  const a = px(c).getImageData(0, 0, W, H).data, ink = new Uint8Array(W * H); for (let i = 0; i < ink.length; i++) ink[i] = a[i * 4 + 3] > 34 ? 1 : 0; const D = edt(ink, W, H), long = Math.max(W, H);
  const rim = b => (b.x0 < 2 || b.y0 < 2 || b.x1 > W - 3 || b.y1 > H - 3) && Math.min(b.x1 - b.x0, b.y1 - b.y0) < Math.max(3, long * .012);
  const split = r => { // 回傳每一格屬於誰，和每個小圖的範圍
    const L = new Int32Array(W * H), Q = new Int32Array(W * H), B = [null]; let n = 0; r = Math.max(1.6, r);
    for (let s = 0; s < L.length; s++) { if (L[s] || D[s] > r) continue; const b = { x0: W, y0: H, x1: 0, y1: 0, n: 0, id: ++n }; let i0 = 0, i1 = 0; Q[i1++] = s; L[s] = n; while (i0 < i1) { const i = Q[i0++], x = i % W, y = i / W | 0; if (ink[i]) { b.n++; if (x < b.x0) b.x0 = x; if (x > b.x1) b.x1 = x; if (y < b.y0) b.y0 = y; if (y > b.y1) b.y1 = y; } for (const j of [x ? i - 1 : -1, x < W - 1 ? i + 1 : -1, i - W, i + W]) if (j >= 0 && j < L.length && !L[j] && D[j] <= r) { L[j] = n; Q[i1++] = j; } } B.push(b); }
    const size = b => Math.max(b.x1 - b.x0, b.y1 - b.y0) + 1, top = Math.max(...B.slice(1).map(size), 1); return { L, B: B.slice(1).filter(b => size(b) > Math.max(4, top * .09) && b.n > 6 && !rim(b)) }; // 灰塵、墨點、照片邊上的黑線不算
  };
  const steps = []; for (let r = long * .003; r < long * .09; r *= 1.24) steps.push(r); const cnt = steps.map(r => split(r).B.length); let best = steps.length - 1, run = 0; // 數量最穩的那一段，就是畫的人心裡的那幾個
  for (let i = 0; i < cnt.length;) { let j = i; while (j + 1 < cnt.length && cnt[j + 1] === cnt[i]) j++; if (cnt[i] > 1 && j - i + 1 > run && cnt[i] < 90) { run = j - i + 1; best = i + j >> 1; } i = j + 1; }
  return { W, H, k, split, steps, cnt, best, one: Math.max(...cnt) < 2, cut(r) { // 真的剪開（原來的解析度）
      const { L, B } = split(r), w = canvas.width, h = canvas.height, S = px(canvas).getImageData(0, 0, w, h).data, out = new Map(), pad = Math.ceil(2 / k);
      for (const b of B) { const x0 = Math.max(0, Math.floor(b.x0 / k) - pad), y0 = Math.max(0, Math.floor(b.y0 / k) - pad), x1 = Math.min(w, Math.ceil((b.x1 + 1) / k) + pad), y1 = Math.min(h, Math.ceil((b.y1 + 1) / k) + pad), o = cv(x1 - x0, y1 - y0), im = px(o).createImageData(o.width, o.height); for (let y = y0; y < y1; y++) { const ly = Math.min(H - 1, y * k | 0) * W; for (let x = x0; x < x1; x++) { const q = (y * w + x) * 4; if (S[q + 3] && L[ly + Math.min(W - 1, x * k | 0)] === b.id) { const t = ((y - y0) * o.width + x - x0) * 4; im.data[t] = S[q]; im.data[t + 1] = S[q + 1]; im.data[t + 2] = S[q + 2]; im.data[t + 3] = S[q + 3]; } } } px(o).putImageData(im, 0, 0); out.set(b.id, { canvas: o, x: x0, y: y0 }); }
      return [...out.values()];
    } };
}

// 一個小圖的身體：細縫合起來、圍住的地方填滿。單位是圖自己的像素
export function solid(canvas) {
  const k = 150 / Math.max(canvas.width, canvas.height), w = Math.max(2, Math.round(canvas.width * k)), h = Math.max(2, Math.round(canvas.height * k)), R = 6, p = R + 3, W = w + 2 * p, H = h + 2 * p, c = cv(W, H); px(c).drawImage(canvas, p, p, w, h);
  const a = px(c).getImageData(0, 0, W, H).data, ink = new Uint8Array(W * H); let any = 0; for (let i = 0; i < ink.length; i++) if (a[i * 4 + 3] > 40) { ink[i] = 1; any++; } if (!any) ink[(H >> 1) * W + (W >> 1)] = 1;
  const f = close(ink, W, H, R), hole = holes(f, W, H), g = f.slice(); for (let i = 0; i < g.length; i++) if (hole[i]) g[i] = 1; const on = new Uint8Array(W * H); for (let i = 0; i < on.length; i++) on[i] = g[i] >= 0 ? 1 : 0;
  const sx = canvas.width / w, sy = canvas.height / h, un = L => L.map(l => l.map(q => [(q[0] + .5 - p) * sx, (q[1] + .5 - p) * sy])), full = un(loops(g, W, H)), open = un(loops(f, W, H)), D = edt(on, W, H), at = (x, y) => [Math.floor(x / sx + p), Math.floor(y / sy + p)];
  return { full: path(full), open: path(open), hull: hull(full.flat()), dist(x, y) { const [X, Y] = at(x, y), cx = Math.max(0, Math.min(W - 1, X)), cy = Math.max(0, Math.min(H - 1, Y)); return (D[cy * W + cx] + Math.hypot(X - cx, Y - cy)) * sx; }, inHole(x, y) { const [X, Y] = at(x, y); return X >= 0 && Y >= 0 && X < W && Y < H && !!hole[Y * W + X]; } };
}
