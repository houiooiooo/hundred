// 每次打開換一張（主編 2026-12-24：「能不能選幾張隨機出現，不要每次都看見同一個？」）
// 同一次逛的途中不變；最近看過的先不抽，抽過大半才輪回來。離開十分鐘以上再回來，算重新打開
import { J } from './store.js';
import { trip } from './fog.js';
const cur = new Map(trip.was('mix') || []), fns = new Set(), get = k => { try { return JSON.parse(localStorage.getItem('bwp.mix.' + k)) || []; } catch { return []; } }, set = (k, v) => { try { localStorage.setItem('bwp.mix.' + k, JSON.stringify(v)); } catch { } };
export function pick(k, pool) {
  if (!pool.length) return null; if (pool.includes(cur.get(k))) return cur.get(k);
  const old = get(k).filter(x => pool.includes(x)), L = pool.filter(x => !old.includes(x)), x = (L.length ? L : pool)[Math.floor(Math.random() * (L.length || pool.length))]; cur.set(k, x); set(k, [x, ...old].slice(0, Math.min(60, Math.floor(pool.length * .6)))); return x;
}
trip.keep('mix', () => [...cur]);
export const renew = f => fns.add(f);
let gone = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) gone = Date.now(); else if (gone && Date.now() - gone > 6e5) { cur.clear(); fns.forEach(f => f()); } });

// 客廳牆上兩幅：畫作一張、刺青照一張。小圖和清單由 tools/build_world.py 產生（art/w/）
let IX = null; export async function hung(k) { const L = (await (IX ||= J('art/w/index.json').catch(e => { IX = null; throw e; })))[k]; return `art/w/${pick('wall-' + k, L)}.webp`; } // k：p 畫作、t 刺青照
