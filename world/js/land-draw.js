// 百千的書｜這次誰來。地的位置不動，每次進來抽誰站上去；場景和角色分開抽，沒遇過的先出來，最近遇過的排後面。
// 新的場景加進 land-places.js 的 SETS、land-scenes.js 的 MAKE，就在池子裡了。
import { SETS, PLOTS, FIXED, road } from './land-places.js';
import { CAST } from './land-cast.js';
import { raw } from './land-skin.js';

export const mem = (k = 'bw.isle') => ({ get() { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } }, set(o) { try { localStorage.setItem(k, JSON.stringify(o)); } catch { } } });
export const rare = (L, met) => L.map(k => [k, (met[k] || 0) + Math.random() * 3.2e8]).sort((a, b) => a[1] - b[1]).map(q => q[0]); // 沒遇過的先，最近遇過的後
const HOW = 12, WHO = 16, SLOTS = 12, FRONT = ['bench', 'bird', 'store', 'temple']; // 一次幾個場景、幾種角色、場景最多用幾盞燈；下橋先看到的幾塊地
const ALWAYS = ['maru'], AIR = ['cloud', 'flocks']; // 一定在的；天上的，不算在名額裡

let P = null; const path = () => P ||= road.getSpacedPoints(360);
const rim = (x, z, w, d, q) => Math.pow(Math.pow(Math.abs(q.x - x) / w, 2.4) + Math.pow(Math.abs(q.z - z) / d, 2.4), 1 / 2.4);
const apart = (a, b, g) => Math.max(Math.abs(a[0] - b[0]) - a[2] - b[2], Math.abs(a[1] - b[1]) - a[3] - b[3]) >= g;
const fit = {}; // 這個場景放這塊地，會不會壓到路、壓到固定的小島、跑出世界
function fits(k, i) {
  const id = k + i; if (id in fit) return fit[id]; const s = SETS[k], p = PLOTS[i]; if (s.only) return fit[id] = s.only === p[2]; if (p[2] === s.plot) return fit[id] = true;
  const [x, z] = p, m = 1 + 1.55 / Math.min(s.w, s.d); return fit[id] = Math.abs(x) + s.w < 42.5 && z - s.d > -82 && FIXED.every(f => apart([x, z, s.w, s.d], f, .7)) && path().every(q => rim(x, z, s.w, s.d, q) > m);
}
const side = i => { const [x, z] = PLOTS[i]; return Math.min(...path().map(q => Math.hypot(q.x - x, q.z - z))); }; // 離路多遠
function seat(list, need = []) { // 大的先挑地
  const on = {}, used = [], left = PLOTS.map((_, i) => i); for (const k of list) { const s = SETS[k], L = left.filter(i => fits(k, i) && used.every(u => apart([PLOTS[i][0], PLOTS[i][1], s.w, s.d], u, 1.1))); if (!L.length) continue; const f = L.filter(i => FRONT.includes(PLOTS[i][2])), i = need.includes(k) ? L.map(j => [side(j), j]).sort((a, b) => a[0] - b[0])[Math.floor(Math.random() * Math.min(3, L.length))][1] : f.length && Math.random() < .45 ? f[Math.floor(Math.random() * f.length)] : L[Math.floor(Math.random() * L.length)]; on[k] = i; used.push([PLOTS[i][0], PLOTS[i][1], s.w, s.d]); left.splice(left.indexOf(i), 1); } return on;
}
// need：查理載著的客人要去的地方，一定要有
export function deal({ away = [], need = [], only, who, how = HOW } = {}) { // → { on: { 場景: 第幾塊地 }, who: [角色] }
  const M = mem(), met = M.get(), now = Date.now(), all = Object.keys(SETS).filter(k => !SETS[k].rest && (SETS[k].skin || []).every(raw)); let want = only || [...need.filter(k => all.includes(k)), ...rare(all.filter(k => !need.includes(k)), met)], lamp = 0; const pick = []; for (const k of want) { const n = SETS[k].lamp?.length || 0; if (!only && (pick.length >= how || lamp + n > SLOTS)) continue; lamp += n; pick.push(k); }
  const size = k => SETS[k].w * SETS[k].d + (SETS[k].only ? 999 : 0), big = [...pick].sort((a, b) => size(b) - size(a)); let best = null, bs = -1; for (let n = 0; n < 24; n++) { const on = seat(big, need), front = Object.values(on).filter(i => FRONT.includes(PLOTS[i][2])).length, s = Object.keys(on).length * 3 + Math.min(front, 3) * 2 + need.filter(k => k in on).length * 40 + Math.random(); if (s > bs) { bs = s; best = on; } }
  const L = Object.keys(CAST).filter(k => !away.includes(k) && !CAST[k].rest), cast = who || [...L.filter(k => ALWAYS.includes(k) || AIR.includes(k)), ...rare(L.filter(k => !ALWAYS.includes(k) && !AIR.includes(k)), met).slice(0, WHO)];
  if (!only) { for (const k of [...Object.keys(best), ...cast]) met[k] = now; M.set(met); } return { on: best, who: L.filter(k => cast.includes(k)) };
}
