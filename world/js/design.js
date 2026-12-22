// 圖稿：從作品庫、相簿來；自動去底；算留白
const img = src => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = src; });
// 先抓成自己的檔案再畫，畫布才讀得回來
const load = async src => { if (/^(blob|data):/.test(src)) return img(src); try { const r = await fetch(src); if (!r.ok) throw 0; const u = URL.createObjectURL(await r.blob()); const i = await img(u); setTimeout(() => URL.revokeObjectURL(u), 5000); return i; } catch { return img(src); } };
const cv = (w, h) => { const c = document.createElement('canvas'); c.width = Math.max(1, w | 0); c.height = Math.max(1, h | 0); return c; };
export { cv, load };

// 作品庫
let idx = null;
export const worksIndex = () => idx ||= fetch('works/index.json').then(r => r.json());
export async function fromWork(id) { const i = await load(`works/${id}.webp`); const c = cv(i.naturalWidth, i.naturalHeight); c.getContext('2d').drawImage(i, 0, 0); return finish(c, { src: 'work', id }); }

export async function fromFile(file, max = 1100) {
  const url = URL.createObjectURL(file); try { const i = await load(url), k = Math.min(1, max / Math.max(i.naturalWidth, i.naturalHeight)), c = cv(i.naturalWidth * k, i.naturalHeight * k), x = c.getContext('2d', { willReadFrequently: true }); x.drawImage(i, 0, 0, c.width, c.height); return cut(c); } finally { URL.revokeObjectURL(url); } }

// 去底：先估紙的亮度（避開陰影），比紙暗的才算墨
export function cut(c, strength = .5) {
  const w = c.width, h = c.height, x = c.getContext('2d', { willReadFrequently: true }), im = x.getImageData(0, 0, w, h), d = im.data; let clear = 0; for (let i = 3; i < d.length; i += 4 * 37) if (d[i] < 200) clear++; const hasA = clear > d.length / (4 * 37) * .08;
  if (!hasA) {
    const S = 64, s = cv(S, S), sx = s.getContext('2d', { willReadFrequently: true }); sx.drawImage(c, 0, 0, S, S); const p = sx.getImageData(0, 0, S, S).data, L = new Float32Array(S * S); for (let i = 0; i < L.length; i++) L[i] = (p[i * 4] * .299 + p[i * 4 + 1] * .587 + p[i * 4 + 2] * .114) / 255;
    let M = new Float32Array(S * S); const R = 6; for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) { let m = 0; for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) { const a = Math.min(S - 1, Math.max(0, y + j)), b = Math.min(S - 1, Math.max(0, X + k)); m = Math.max(m, L[a * S + b]); } M[y * S + X] = m; }
    for (let t = 0; t < 3; t++) { const B = new Float32Array(S * S); for (let y = 0; y < S; y++) for (let X = 0; X < S; X++) { let a = 0, n = 0; for (let j = -3; j <= 3; j++) for (let k = -3; k <= 3; k++) { const q = y + j, r = X + k; if (q >= 0 && r >= 0 && q < S && r < S) { a += M[q * S + r]; n++; } } B[y * S + X] = a / n; } M = B; }
    const hi = 1.0 - .04 - strength * .26, lo = .24; for (let y = 0; y < h; y++) { const fy = y / h * (S - 1), y0 = fy | 0, ty = fy - y0; for (let X = 0; X < w; X++) { const fx = X / w * (S - 1), x0 = fx | 0, tx = fx - x0, x1 = Math.min(S - 1, x0 + 1), y1 = Math.min(S - 1, y0 + 1); const bg = Math.max(.25, (M[y0 * S + x0] * (1 - tx) + M[y0 * S + x1] * tx) * (1 - ty) + (M[y1 * S + x0] * (1 - tx) + M[y1 * S + x1] * tx) * ty); const o = (y * w + X) * 4, r = d[o] / 255, g = d[o + 1] / 255, b = d[o + 2] / 255, l = (r * .299 + g * .587 + b * .114) / bg, sat = Math.max(r, g, b) - Math.min(r, g, b); let a = Math.max(0, Math.min(1, (hi - l) / (hi - lo))); a = Math.max(a, Math.min(1, Math.max(0, sat - .22) * 3)); if (a < .04) a = 0; if (sat > .2) { d[o] = Math.min(255, d[o] / bg); d[o + 1] = Math.min(255, d[o + 1] / bg); d[o + 2] = Math.min(255, d[o + 2] / bg); } else { d[o] = 24; d[o + 1] = 26; d[o + 2] = 29; } d[o + 3] = a * 255; } }
    x.putImageData(im, 0, 0);
  }
  let x0 = w, y0 = h, x1 = 0, y1 = 0; const D = x.getImageData(0, 0, w, h).data; for (let y = 0; y < h; y += 2) for (let X = 0; X < w; X += 2) if (D[(y * w + X) * 4 + 3] > 50) { if (X < x0) x0 = X; if (X > x1) x1 = X; if (y < y0) y0 = y; if (y > y1) y1 = y; } if (x1 <= x0) { x0 = y0 = 0; x1 = w; y1 = h; }
  const p = 4; x0 = Math.max(0, x0 - p); y0 = Math.max(0, y0 - p); x1 = Math.min(w, x1 + p); y1 = Math.min(h, y1 + p); const o = cv(x1 - x0, y1 - y0); o.getContext('2d').drawImage(c, -x0, -y0); return finish(o, { src: 'mine' });
}
function finish(c, meta) { return { ...meta, canvas: c, w: c.width, h: c.height, ratio: c.width / c.height }; }

// 留白：圖佔住的範圍裡，沒有下墨的皮膚
export function gaps(design) {
  const W = 256, H = Math.max(8, Math.round(W / design.ratio)), a = cv(W, H), x = a.getContext('2d', { willReadFrequently: true }); x.drawImage(design.canvas, 0, 0, W, H); const src = x.getImageData(0, 0, W, H).data, A = new Float32Array(W * H); for (let i = 0; i < A.length; i++) A[i] = src[i * 4 + 3] / 255;
  const box = (I, r) => { const O = new Float32Array(I.length), Q = new Float32Array(I.length); for (let y = 0; y < H; y++) { let s = 0; for (let k = -r; k <= r; k++) s += I[y * W + Math.min(W - 1, Math.max(0, k))]; for (let X = 0; X < W; X++) { O[y * W + X] = s / (2 * r + 1); s += I[y * W + Math.min(W - 1, X + r + 1)] - I[y * W + Math.max(0, X - r)]; } } for (let X = 0; X < W; X++) { let s = 0; for (let k = -r; k <= r; k++) s += O[Math.min(H - 1, Math.max(0, k)) * W + X]; for (let y = 0; y < H; y++) { Q[y * W + X] = s / (2 * r + 1); s += O[Math.min(H - 1, y + r + 1) * W + X] - O[Math.max(0, y - r) * W + X]; } } return Q; };
  const r = Math.round(W * .045); let M = box(box(A, r), r); for (let i = 0; i < M.length; i++) M[i] = M[i] > .045 ? 1 : 0; M = box(M, r); for (let i = 0; i < M.length; i++) M[i] = M[i] > .82 ? 1 : 0; M = box(M, 2);
  const o = x.createImageData(W, H); let ink = 0, all = 0; for (let i = 0; i < A.length; i++) { const v = M[i] * (1 - Math.min(1, A[i] * 1.6)); o.data[i * 4] = 214; o.data[i * 4 + 1] = 74; o.data[i * 4 + 2] = 48; o.data[i * 4 + 3] = v * 150; if (M[i] > .5) { all++; ink += Math.min(1, A[i] * 1.2); } } x.putImageData(o, 0, 0); return { canvas: a, open: all ? 1 - ink / all : 0 };
}
