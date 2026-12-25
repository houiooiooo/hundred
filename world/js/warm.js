// 先備好：手機第一次畫到一樣東西，才會臨時編材質、上傳形狀和貼圖，那一格就頓一下（主編 2026-12-25：「經常都是遇到新東西會卡一下」「我寧願一開始都下載好」）。
// 這裡把一個場景裡的每樣東西，連藏著的、還沒冒出來的，都先真的畫一次，畫在畫布角落幾個點上，畫完馬上被正常的畫面蓋掉。不寫名單：場景裡有什麼就備什麼。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';

const L = 30, EACH = 1.6e6, MATS = 5; // 用第 30 層挑東西；一批最多多少形狀（位元組）、幾種新材質
const seen = new WeakMap(), bytes = g => { let n = g.index?.array.byteLength || 0; for (const k in g.attributes) n += (g.attributes[k].array || g.attributes[k].data?.array)?.byteLength || 0; return n; };
export const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // 讓一下，畫面和手指先走

function batches(root, scene) { // 沒畫過的東西，分成一批一批
  let S = seen.get(scene); if (!S) seen.set(scene, S = new WeakMap()); const out = []; let q = [], w = 0, m = 0;
  root.traverse(o => {
    if (!o.material || !(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; const M = [o.material].flat().filter(x => x.visible); if (!M.length) return; const g = o.geometry, kind = (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.castShadow ? 4 : 0) + (o.receiveShadow ? 8 : 0), fresh = M.filter(x => { const k = S.get(x) || S.set(x, new Set()).get(x), id = kind + '/' + (x.map?.uuid || '') + (x.map?.version || ''); if (k.has(id)) return false; k.add(id); return true; }), nu = !S.has(g), im = o.isInstancedMesh && !S.has(o);
    if (!fresh.length && !nu && !im) return; S.set(g, 1); if (im) S.set(o, 1); q.push(o); w += nu ? bytes(g) : 0; m += fresh.length; if (w > EACH || m >= MATS) { out.push(q); q = []; w = m = 0; }
  }); if (q.length) out.push(q); return out;
}
function dip(list, scene, cam) { // 真的畫一次，只畫這幾樣
  const r = stage.r, up = new Map(), back = [], put = (o, k, v) => { back.push([o, k, o[k]]); o[k] = v; }, lights = []; scene.traverse(o => { if (o.isLight) { lights.push([o, o.layers.mask]); o.layers.enable(L); } });
  for (const o of list) { up.set(o, o.layers.mask); o.layers.enable(L); put(o, 'frustumCulled', false); if (o.isInstancedMesh && !o.count) put(o, 'count', 1); for (let p = o; p; p = p.parent) if (!p.visible) put(p, 'visible', true); }
  const m0 = cam.layers.mask, sz = r.getViewport(new T.Vector4()), t = r.getRenderTarget(); cam.layers.set(L); r.setRenderTarget(null); r.setViewport(0, 0, 8, 8); r.setScissor(0, 0, 8, 8); r.setScissorTest(true);
  try { r.render(scene, cam); } finally { r.setScissorTest(false); r.setViewport(sz); r.setRenderTarget(t); cam.layers.mask = m0; for (const [o, k, v] of back.reverse()) o[k] = v; up.forEach((k, o) => { o.layers.mask = k; }); lights.forEach(([o, k]) => { o.layers.mask = k; }); }
}
// 開門以前用：一口氣備好，中間讓一讓，回報做了幾分之幾
export async function soak(scene, cam, on = () => { }, root = scene) {
  if (stage.soft) return 0; // 沒有顯示卡、自己算畫面的，不用備
  const B = batches(root, scene); cam.updateMatrixWorld(); if (B.length > 3) await Promise.race([stage.r.compileAsync(scene, cam).catch(() => { }), new Promise(r => setTimeout(r, 4000))]); // 編譯可以同時好幾個一起來，先發出去
  for (let i = 0; i < B.length; i++) { dip(B[i], scene, cam); on((i + 1) / B.length); await breath(); } return B.length;
}
// 已經在裡面逛的時候用：一格做一小件，做完再輪到下一件
export const later = f => new Promise((ok, no) => { (stage.jobs ||= []).push(() => { try { ok(f()); } catch (e) { no(e); } }); });
export async function sip(root, scene, cam) { if (!stage.soft) for (const b of batches(root, scene)) for (const o of b) await later(() => dip([o], scene, cam)); }
export const load = t => later(() => { stage.r.initTexture?.(t); return t; });
export function settled(ms = 1500) { // 等顯示卡真的做完
  const g = stage.r.getContext?.(), s = g?.fenceSync?.(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return breath(); g.flush(); const t = performance.now(); return new Promise(r => { const k = () => { const q = g.clientWaitSync(s, 0, 0); if (q === g.TIMEOUT_EXPIRED && performance.now() - t < ms) return setTimeout(k, 8); g.deleteSync(s); r(); }; k(); });
}
