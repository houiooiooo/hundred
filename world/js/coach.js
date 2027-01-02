// 第一次來的示範（主編 2027-01-03「照三張圖做」）：一個光點按住地上，查理跟著開一小段；再滑到旁邊一樣東西上點一下，那樣東西亮起來。
// 沒有字。一支手機只有一次：開始放就記下來；手一碰（或按鍵盤）就消失。這支手機不讓記的話，就不放，免得每次都跳出來。只有表世界有。
import { stage } from './stage.js';
import * as T from '../vendor/three.js';
const KEY = 'bwp.coach', V = new T.Vector3(), calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches, ease = t => t < 0 ? 0 : t > 1 ? 1 : t * t * (3 - 2 * t);
const fresh = () => { try { return !localStorage.getItem(KEY) && !localStorage.getItem('bwp.drive'); } catch { return false; } }, mark = () => { try { localStorage.setItem(KEY, '1'); return localStorage.getItem(KEY) === '1'; } catch { return false; } };
const CSS = '.coach{position:absolute;left:0;top:0;z-index:6;width:0;height:0;pointer-events:none;opacity:0;will-change:transform}.coach i{position:absolute;left:-17px;top:-17px;width:34px;height:34px;border-radius:50%;background:radial-gradient(circle,rgba(255,253,246,.95) 30%,rgba(255,247,226,.7) 62%,rgba(255,240,205,0) 100%);box-shadow:0 0 0 1px rgba(90,70,40,.16),0 2px 12px rgba(60,40,15,.28)}.coach b{position:absolute;left:-30px;top:-30px;width:60px;height:60px;border-radius:50%;border:2px solid rgba(255,253,246,.95);box-shadow:0 0 6px rgba(60,40,15,.3);opacity:0}';
const px = (x, y, z, C) => { V.set(x, y, z).project(C); return V.z > 1 ? null : [(V.x + 1) / 2 * stage.w, (1 - V.y) / 2 * stage.h]; }, seen = p => p && p[0] > 34 && p[0] < stage.w - 46 && p[1] > 110 && p[1] < stage.h - 70;
export function show(world, clear) { // clear()：現在是不是路上、沒有別的東西擋著
  if (!fresh()) return; let t = 0, last = 0, raf = 0, el = null, hold = false, A = null, tap = false, goal = null, wait = 0, over = false;
  const end = () => { if (over) return; over = true; cancelAnimationFrame(raf); if (hold) { hold = false; world.lift(); } for (const k of EV) removeEventListener(k, touched, true); if (el) { const q = el; q.style.transition = 'opacity .25s'; q.style.opacity = 0; setTimeout(() => q.remove(), 300); } }, EV = ['pointerdown', 'keydown', 'wheel'], touched = () => { if (!el && !mine()) return; mark(); end(); }, mine = () => clear() && !stage.hold;
  const find = () => { const d = world.d, L = world.day.spots.filter(s => s.born).map(s => ({ x: s.pos.x, z: s.pos.z, h: .7 })), b = L.map(s => ({ s, p: px(s.x, s.h, s.z, world.camera), l: Math.hypot(s.x - d.x, s.z - d.z) })).filter(q => seen(q.p)).sort((p, q) => p.l - q.l)[0]; return b?.s || null; };
  const step = now => {
    if (over) return; raf = requestAnimationFrame(step); const dt = Math.min(.05, (now - (last || now)) / 1000); last = now;
    if (!mine()) { if (el) end(); wait = 0; return; } if (!el) { wait = world.rest && !world.trip.busy ? wait + dt : 0; if (wait < 1.1) return; goal = find(); if (!goal || !mark()) return end(); el = document.createElement('div'); el.className = 'coach'; el.setAttribute('aria-hidden', 'true'); el.innerHTML = '<b></b><i></i>'; document.getElementById('app').append(el); if (!document.getElementById('coach-css')) document.head.append(Object.assign(document.createElement('style'), { id: 'coach-css', textContent: CSS })); }
    t += dt; const C = world.camera, G = px(goal.x, goal.h, goal.z, C), d = world.d; if (!G) return end(); const q = calm(), T1 = q ? 0 : .5, T2 = q ? 0 : 2, T3 = q ? .5 : 2.9, T4 = T3 + 1.5;
    if (!A) { const s = Math.sin(d.yaw), c = Math.cos(d.yaw), g = [goal.x - d.x, goal.z - d.z], l = Math.hypot(...g) || 1; A = { x: d.x + (s * .6 + g[0] / l * .4) * 3.6, z: d.z + (c * .6 + g[1] / l * .4) * 3.6 }; } const P0 = px(A.x, .05, A.z, C); if (!P0) return end(); // 按住的那一點在地上，查理朝那裡開
    if (!q && t > T1 && t < T2) { if (!hold) hold = true; world.press(...P0); } else if (hold) { hold = false; world.lift(); }
    const k = ease((t - T2) / (T3 - T2)), x = P0[0] + (G[0] - P0[0]) * k, y = P0[1] + (G[1] - P0[1]) * k - Math.sin(Math.PI * k) * 22, down = hold || t > T3 && t < T3 + .22; if (t > T3 && !tap) { tap = true; world.book?.flash?.(goal.x, goal.z); stage.draw(); }
    el.style.opacity = Math.min(ease(t / .4), 1 - ease((t - T4 + .5) / .5)); el.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px)`; el.lastChild.style.transform = `scale(${down ? .8 : 1})`; el.lastChild.style.transition = 'transform .15s'; const r = t > T3 ? (t - T3) / .8 : hold ? ((t - T1) % 1) : 1, R = el.firstChild; R.style.opacity = r < 1 ? .9 * (1 - r) : 0; R.style.transform = `scale(${.5 + r * .9})`; if (t > T4) end();
  };
  for (const k of EV) addEventListener(k, touched, { capture: true, passive: true }); raf = requestAnimationFrame(step); setTimeout(() => { if (!el) end(); }, 90e3);
}
