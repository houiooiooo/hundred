// 合成獸的身世：黏起來、吃下去之後，每一顆身上帶著哪些聲音。只有規則，沒有畫面
export const RMAX = 128, RMIN = 24, CAP = 12, FULL = 65535;
export const freq = R => 110 * (92 / R) ** 2; // 半徑小一半，高兩個八度
export const settle = R => { const n = Math.round(12 * Math.log2(freq(R) / 110)); return lim(92 * 2 ** (-n / 24)); };
export const lim = R => Math.max(RMIN, Math.min(RMAX, R));
export const NAMES = ['A', '♯A', 'B', 'C', '♯C', 'D', '♯D', 'E', 'F', '♯F', 'G', '♯G'];
export const note = R => { const n = Math.round(12 * Math.log2(freq(R) / 110)); return NAMES[(n % 12 + 12) % 12] + Math.floor((n + 45 - 12 + 12) / 12); };
export const bare = (st = 0) => ({ f: null, st });
const bits = n => { let c = 0; for (; n; n &= n - 1) c++; return c; }, fed = l => !!l.f;
// 換了大小，吃進去的那一口音高不要跟著跳：記住原本的比例
const carry = (l, from, to) => fed(l) ? { ...l, f0: l.f0 * freq(to) / freq(from) } : { ...l };
function tidy(L) { // 同一口的碎片碰在一起，就合回去
  L = L.map(l => ({ ...l })); for (let go = true; go;) { go = false; out: for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; if (fed(a) !== fed(b) || a.f !== b.f) continue; if (!fed(a)) { if (Math.abs(a.st - b.st) > .3) continue; } else { if (Math.abs(a.f0 / b.f0 - 1) > .012) continue; if (a.bd === b.bd) a.mk |= b.mk; else if (a.mk === b.mk) a.bd |= b.bd; else continue; } L.splice(j, 1); go = true; break out; } } return L;
}
export function join(a, b) { // a、b：{R, L}
  const R = lim(Math.sqrt(a.R ** 2 + b.R ** 2)), S = []; for (const q of [a, b]) { const p = 12 * Math.log2(freq(q.R) / 110); for (const l of q.L) if (!fed(l)) S.push(p + l.st); } const root = Math.min(...S), L = []; for (const q of [a, b]) for (const l of q.L) L.push(fed(l) ? carry(l, q.R, R) : null); let k = 0; const M = L.map(l => l || bare(+(S[k++] - root).toFixed(3))), own = a.own || b.own; return { R, K: studs(melt(a, b), R), L: tidy(M).slice(0, 4), own: own || null };
}
// 珠子：黏起來同樣的取平均（大顆算重一點）；太小的身體只嵌得下一顆
export const SMALL = 40; const far = k => k.k === 'f' ? Math.abs(k.v - .5) * 2 : k.v;
export const studs = (K, R) => { K = (K || []).map(k => ({ ...k })); return R < SMALL && K.length > 1 ? [K.sort((a, b) => far(b) - far(a))[0]] : K; };
const melt = (a, b) => { const wa = a.R ** 2, wb = b.R ** 2, o = (a.K || []).map(k => ({ ...k })); for (const k of b.K || []) { const m = o.find(z => z.k === k.k); m ? m.v = (m.v * wa + k.v * wb) / (wa + wb) : o.push({ ...k }); } return o; };
// 速度：第一顆有拍子的當底，後來每一顆拉過去兩成；差一倍的當成同樣快。seen 是已經算在底裡的
export const fold = (b, t) => { while (b / t > 1.4143) b /= 2; while (b / t < .7071) b *= 2; return b; };
export function tempo(tp, L, now) { // L：[{ item, bpm }]，只放有拍子的
  if (!L.length) { if (!tp.user) { tp.base = null; tp.seen = []; } return tp.base ?? now; } if (tp.base == null) { tp.base = L[0].bpm; tp.seen = [L[0].item]; } let t = tp.base; for (const q of [...L].sort((a, b) => a.item < b.item ? -1 : 1)) if (!tp.seen.includes(q.item)) t += (fold(q.bpm, t) - t) * .2; return Math.max(50, Math.min(200, t));
}
// 放一顆光球進去：原本的聲音收在 own，光球全拿出來就回來。l 有給就是從別顆拿來的（帶著它的頻段和格子）
export function eat(c, id, l) { const old = c.L.filter(fed), own = c.own || c.L.filter(q => !fed(q)), n = l ? { ...l, f0: l.f0 } : { f: id, st: 0, bd: 7, mk: FULL, f0: freq(c.R) }; return { R: c.R, own: own.length ? own : [bare()], L: tidy([...(l ? old : old.filter(q => q.f !== id)), n]).slice(-4) }; }
export function take(c, l) { const L = c.L.filter(q => q !== l); return L.length ? { L } : { L: c.own || [bare()], own: null }; }
export const move = (l, from, to) => carry(l, from, to); // 換身體，音高不變
