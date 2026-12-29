// 先備好：手機第一次畫到一樣東西，才會臨時編材質、上傳形狀和貼圖，那一格就頓一下（主編 2026-12-25：「經常都是遇到新東西會卡一下」「我寧願一開始都下載好」）。
// 這裡把一個場景裡的每樣東西，連藏著的、還沒冒出來的，都先真的畫一次，畫在畫布角落幾個點上，畫完馬上被正常的畫面蓋掉。不寫名單：場景裡有什麼就備什麼。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';
import * as fog from './fog.js';
import { Job } from './kit.js';

const L = 30, EACH = 1.6e6, MATS = 5; // 用第 30 層挑東西；一批最多多少形狀（位元組）、幾種新材質
const seen = new WeakMap(), up = new WeakSet(), texs = m => { const L = []; for (const k in m) if (m[k]?.isTexture) L.push(m[k]); for (const k in m.uniforms) { const v = m.uniforms[k]?.value; if (v?.isTexture) L.push(v); } return L.filter(t => !t.isRenderTargetTexture && t.image); }, bytes = g => { let n = g.index?.array.byteLength || 0; for (const k in g.attributes) n += (g.attributes[k].array || g.attributes[k].data?.array)?.byteLength || 0; return n; };
export const breath = () => new Promise(r => { const c = new MessageChannel(); c.port1.onmessage = () => { c.port1.close(); r(); }; c.port2.postMessage(0); }); // 讓一下，畫面和手指先走

function batches(root, scene, each = EACH, mats = MATS) { // 沒畫過的東西，分成一批一批
  let S = seen.get(scene); if (!S) seen.set(scene, S = new WeakMap()); const out = []; let q = [], w = 0, m = 0; // S：這個場景裡編過的材質；up：現在在顯示卡上的形狀和貼圖
  root.traverse(o => {
    if (!o.material || !(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; const M = [o.material].flat().filter(x => x.visible); if (!M.length) return; const g = o.geometry, kind = (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.castShadow ? 4 : 0) + (o.receiveShadow ? 8 : 0), fresh = M.filter(x => { const k = S.get(x) || S.set(x, new Set()).get(x), id = kind + '/' + (x.map?.uuid || '') + (x.map?.version || ''); if (k.has(id)) return false; k.add(id); return true; }), nu = !up.has(g), im = (o.isInstancedMesh || o.isSkinnedMesh) && !up.has(o), tx = M.flatMap(texs).filter(t => !up.has(t));
    if (!fresh.length && !nu && !im && !tx.length) return; up.add(g); if (im) up.add(o); tx.forEach(t => up.add(t)); q.push(o); w += (nu ? bytes(g) : 0) + tx.reduce((s, t) => s + (t.image.width || 0) * (t.image.height || 0) * 2, 0); m += fresh.length; if (w > each || m >= mats) { out.push(q); q = []; w = m = 0; }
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
export const bits = (root, scene, cam) => stage.soft ? [] : batches(root, scene).flat().map(o => () => dip([o], scene, cam)); // 拆成一件一件，自己排什麼時候做
export const lots = (L, scene, cam) => stage.soft ? [] : L.flatMap(g => batches(g, scene, 2.5e5, 2)).map(b => () => dip(b, scene, cam)); // 拆成一小份一小份（一份約 0.25 MB）
export const load = t => later(() => { stage.r.initTexture?.(t); return t; });
export function settled(ms = 1500) { // 等顯示卡真的做完
  const g = stage.r.getContext?.(), s = g?.fenceSync?.(g.SYNC_GPU_COMMANDS_COMPLETE, 0); if (!s) return breath(); g.flush(); const t = performance.now(); return new Promise(r => { const k = () => { const q = g.clientWaitSync(s, 0, 0); if (q === g.TIMEOUT_EXPIRED && performance.now() - t < ms) return setTimeout(k, 8); g.deleteSync(s); r(); }; k(); });
}

// 先下載好：只把檔案抓下來放著，用到才展開，不佔顯示卡。一次抓幾個，抓不到就算了，點到的時候會再抓一次
export async function fetched(L, on = () => { }, wide = 4) { L = [...new Set(L)]; let i = 0, n = 0; const go = async () => { while (i < L.length) { const u = L[i++]; try { typeof u === 'function' ? await u() : await fetch(u).then(r => r.ok && r.blob()); } catch { } on(++n / L.length); } }; await Promise.all(Array.from({ length: Math.min(wide, L.length) }, go)); }

// ── 換地方（主編 2026-12-26：「以不會當掉重開，又順為主」「切換場景等一下可以接受」）──
// 路上、家、美術館、書世界、動物世界，每一個是一間 room。一次只有一間在顯示卡上：stage.show 換到另一間的時候，離開的那間先收起來，進去的那間在讀取畫面底下備好才開門。
// 收起來只是把顯示卡上的形狀、貼圖、影子圖還掉；東西本身、站的位置、這一趟的排法都沒動，編好的材質也留著。所以不用重新下載、不用重蓋，拿出來只要重新放上去。
// 新的地方這樣接：room(view, { cover: from => ['map', { count: … }] })，之後照常 stage.show(view) 就好；整個不要了用 room(view, null)。
//   off(v)：這一間收起來、換到 v 的時候叫一次。
//   cover：讀取畫面用哪一種（fog.show 的兩個參數），from 是剛剛離開的那間。own：打開它的人自己會備好、自己有遮的畫面（家）。settle：備好以後、開門以前，讓鏡頭先站定。
const rooms = new Map(); let job = 0, mine = false;
export const room = (v, o = {}) => { if (o) rooms.set(v, Object.assign(rooms.get(v) || { up: false }, o)); else rooms.delete(v); return v; };
export function stow(out, stay = []) { const g = stowing(out, stay); while (!g.next().done); } // out 裡面、stay 沒有在用的，從顯示卡收掉
export function* stowing(out, stay = []) { // 一段一段收：路上換場景用，一次只看一百多樣東西
  if (stage.soft) return; const G = new Set(), A = new Set(), X = new Set(), I = new Set(), at = g => [g.index, ...Object.values(g.attributes)].filter(Boolean), all = function* (L) { const Q = L.filter(Boolean); while (Q.length) { const o = Q.pop(); yield o; for (const c of o.children) Q.push(c); } }; let n = 0;
  for (const o of all(stay)) { if (o.geometry) { G.add(o.geometry); at(o.geometry).forEach(a => A.add(a)); } if (o.material) for (const m of [o.material].flat()) texs(m).forEach(t => X.add(t)); I.add(o); if (++n % 120 === 0) yield; }
  for (const o of all(out)) { if (o.isLight && o.shadow?.map && !I.has(o)) { o.shadow.map.dispose(); o.shadow.map = null; } const g = o.geometry; if (g && !G.has(g) && !at(g).some(a => A.has(a))) { g.dispose(); up.delete(g); } if (!I.has(o)) { if (o.isInstancedMesh) { o.dispose(); up.delete(o); } if (o.isSkinnedMesh && o.skeleton) { o.skeleton.dispose(); up.delete(o); } } if (o.material) for (const m of [o.material].flat()) for (const t of texs(m)) if (!X.has(t)) { t.dispose(); up.delete(t); }  if (++n % 20 === 0) yield; }
}
export function clear(...stay) { for (const [v, q] of rooms) if (q.up) { q.up = false; stow([v.scene], stay); } } // 每一間都先收起來（stay 裡的東西等一下還要用，留著）
export async function bring(v, on) { const q = rooms.get(v); if (q) q.up = true; await soak(v.scene, v.camera, on); } // 自己遮著的時候用：把這一間放回來
stage.turn = v => { // 每次換畫面都會走到這裡
  const q = rooms.get(v); let from = null; if (mine) { job++; if (!q || q.up || q.own) free(); } if (!q || stage.soft) return;
  for (const [w, o] of rooms) if (w !== v && o.up) { from = w; o.up = false; stow([w.scene], [v.scene]); o.off?.(v); }
  if (q.up) return; q.up = true; if (q.own || stage.hold && !mine) return; come(v, q, from);
};
const free = () => { mine = stage.hold = false; stage.canvas.style.visibility = ''; stage.draw(); fog.lift(); };
async function come(v, q, from) {
  const my = ++job, ok = () => my === job; mine = stage.hold = true; stage.canvas.style.visibility = 'hidden'; await null; if (!ok()) return;
  try {
    const [k, o] = q.cover?.(from) || ['map']; await fog.show(k, { soft: 1, ...o }); if (!ok()) return; fog.at(.06); await breath(); await v.restock?.(breath); if (!ok()) return;
    await soak(v.scene, v.camera, p => ok() && fog.at(.06 + .86 * p)); if (!ok()) return; await q.settle?.(from); v.tick(.001); v.paint ? v.paint(stage.r) : stage.r.render(v.scene, v.camera); await settled(); if (ok()) fog.at(1);
  } catch (e) { console.error(e); } if (ok()) free(); else if (stage.view !== v) q.up = false;
}

// ── 場景輪替（主編 2026-12-27：「隨機場景有可能在這樣一直前進的過程中切換嗎」「書世界也要」）──
// 蓋一個場景多半要 0.1 到 0.4 秒，不能邊開邊蓋：進門前多蓋幾個、材質先編好，再從顯示卡收掉、站到旁邊等（bench）。
// 換的時候：舊的先收掉（tuck、stow），新的搬到位置上（untuck），形狀一小份一小份送上去（lots），送完才看得到。
// 大地圖的在 road-book.js 的 turn()，書世界的在 land.js 的 turn()。
const OWN = ['hots', 'spots', 'acts', 'sw', 'ks', 'trees', 'boxes', 'texts', 'still'];
export function grab(W, fn) { const n = OWN.map(k => W[k]?.length || 0), own = { L: fn() }; OWN.forEach((k, i) => { own[k] = (W[k] || []).slice(n[i]); }); return own; } // 蓋一個場景，記下它帶來的東西
export function tuck(W, own) { own.L.forEach(g => g.removeFromParent()); for (const k of OWN) if (own[k].length && W[k]) { const S = new Set(own[k]), L = W[k]; let n = 0; for (const q of L) if (!S.has(q)) L[n++] = q; L.length = n; } }
export function untuck(W, own) { own.L.forEach(g => W.scene.add(g)); for (const k of OWN) if (own[k].length) (W[k] ||= []).push(...own[k]); }
export const heft = L => { const S = new Set(); let n = 0, top = 0; const add = (q, b) => { if (S.has(q)) return; S.add(q); n += b; top = Math.max(top, b); }; L.forEach(g => g.traverse(o => { if (o.geometry) add(o.geometry, bytes(o.geometry)); for (const m of [o.material || []].flat()) for (const t of texs(m)) add(t, (t.image.width || 0) * (t.image.height || 0) * 5.3); })); return { mb: n / 1e6, big: top > 6e6 || n > 26e6 }; }; // 上了顯示卡多少 MB；big：有一塊特別大的（一次要送超過 6 MB，會頓）或整個很重
export const go = q => { const t = performance.now(); do { if (!q.J[0]()) q.J.shift(); } while (q.J.length && (q.now || performance.now() - t < 1.5)); return !q.J.length; }; // 換場景要做的事一格做一點；回 true 的那件還沒做完，下一格再來
export const evict = (own, put) => own.spots.forEach(p => { const a = p.busy; if (!a) return; a.sit ? a.leave() : a.going = null; p.busy = null; put(a); }); // 坐在上面的先起來
export const BENCH = { n: 2, mb: 45, // 備幾個、總共多大
  not: ['toys', 'tower', 'goats', 'cliff', 'lingo', 'mirror', 'studio', 'monster', 'dino', 'squirrel'], // 太重的、會跟路上的角色重複的不備（一開始抽到還是會來）
  cover: ['owls', 'dolphin', 'flowers', 'orange', 'room', 'dust', 'bakery', 'ideal', 'dustbath', 'rail', 'button', 'years', 'angel', 'summer', 'elephant', 'brick', 'rolls', 'maze', 'redway', 'dance', 'aries', 'spring', 'tender', 'detail', 'micro', 'bank', 'fire', 'breathe'], // 有一整段拆不開的（可能到 0.05 秒以上）：只在讀取畫面底下蓋
  halt: ['stage', 'ghost', 'moonsea', 'stain', 'green', 'paper', 'brulee', 'bird', 'hollow'] }; // 那一段短一點的：車停著、貓站著的時候才開始蓋
// ── 工地（主編 2026-12-27：「好，做無限版」）：路上一次慢慢蓋一個新的，蓋好就去旁邊等著換上去 ──
// 一格只做幾毫秒：讀檔 → 排好要做的事（head）→ 一點一點算形狀、畫貼圖、上色（kit.js 的 Job）→ 一格編一種材質 → 好了。送上顯示卡等換上去那時候再一小份一小份送（lots）。
// next(快慢)→場景名字或 null；get(名字)→讀檔，讀不到回 true；build(名字)→蓋（記在 slow.job 裡）；done(s)：好了；drop(名字)：沒要了。wrap：用哪一套材質
export function* boxes(L) { L.forEach(g => g.updateMatrixWorld(true)); const Q = []; L.forEach(g => g.traverse(o => { if (o.geometry) Q.push(o); })); for (const o of Q) { if (!o.geometry.boundingBox) { o.geometry.computeBoundingBox(); yield; } if (o.boundingBox === null) { if (o.isSkinnedMesh) o.boundingBox = o.geometry.boundingBox.clone().expandByScalar(.2); /* 有骨頭的一點一點算很慢，用站著的樣子就夠 */ else o.computeBoundingBox(); yield; } } } // 每樣東西多大先量好，搬上去那一格就不用量
export class Yard {
  constructor(o) { Object.assign(this, o); this.st = 'idle'; this.rest = 0; }
  step(ms, pace) { // pace：0 在開車、在走，1 停著，2 蓋著讀取畫面。一格只前進一小步
    if (stage.soft) return; const q = this;
    if (q.st === 'idle') { if ((q.rest -= 1) > 0) return; const k = q.next(pace); if (!k) { q.rest = 90; return; } q.k = k; q.st = 'get'; q.get(k).then(bad => { q.st = bad ? 'idle' : 'head'; if (bad) q.rest = 90; }, () => { q.st = 'idle'; q.rest = 600; }); return; }
    if (q.st === 'head') { if (!pace && BENCH.halt.includes(q.k)) { q.st = 'idle'; return; } /* 挑的時候停著，現在又走了：換一個好蓋的 */ q.job = new Job(); try { q.s = q.wrap(() => q.job.during(() => q.build(q.k))); q.st = 'fill'; } catch (e) { console.error(e); q.quit(); } return; }
    if (q.st === 'fill') { try { if (q.wrap(() => q.job.step(ms))) q.st = 'heft'; } catch (e) { console.error(e); q.quit(); } return; }
    if (q.st === 'heft') { Object.assign(q.s, heft(q.s.L)); if (q.s.big) { q.quit(); return; } const S = new Set(); q.C = []; q.s.L.forEach(g => g.traverse(o => { if (!o.material || !(o.isMesh || o.isPoints || o.isSprite || o.isLine)) return; const k = [o.material].flat().map(m => m.uuid).join() + (o.isSkinnedMesh ? 1 : 0) + (o.isInstancedMesh ? 2 : 0) + (o.receiveShadow ? 4 : 0) + (o.instanceColor ? 8 : 0); if (!S.has(k)) { S.add(k); q.C.push(o); } })); q.n = 0; q.Z = boxes(q.s.L); q.st = 'size'; return; }
    if (q.st === 'size') { const end = performance.now() + ms; do { if (q.Z.next().done) { q.st = 'mix'; break; } } while (performance.now() < end); return; }
    if (q.st === 'mix') { if ((q.gap = (q.gap || 0) - 1) > 0) return; const r = stage.r, end = performance.now() + ms; if (!pace && !r.extensions.has('KHR_parallel_shader_compile')) return; /* 不能在旁邊編的機器，停下來才編 */ do { const o = q.C.pop(); if (!o) break; const n = r.info.programs.length, f = { traverse: g => g(o), traverseVisible() { } }; try { r.compile(f, q.cam, q.scene); } catch { } /* 只發出去，先不問好了沒：一問，iPhone 那種瀏覽器就會停下來等它編完 */ (q.D ||= []).push(o); if (r.info.programs.length > n) { q.gap = 20; q.t = 90; break; } } while (performance.now() < end); if (!q.C.length) q.st = 'dry'; return; }
    if (q.st === 'dry' && (q.t = (q.t || 0) - 1) > 0) return; // 過一兩秒，應該編好了，再問一次
    if (q.st === 'dry' && q.D) { const L = q.D; q.D = null; q.n = 1; stage.r.compileAsync({ traverse: g => L.forEach(g), traverseVisible() { } }, q.cam, q.scene).catch(() => { }).then(() => { q.n = 0; }); return; }
    if (q.st === 'dry' && !q.n) { const s = q.s; q.s = q.job = null; q.st = 'idle'; q.rest = 30; q.done(s); }
  }
  finish() { if (this.job && this.st === 'fill') try { this.wrap(() => this.job.step(1e9)); this.st = 'heft'; } catch (e) { console.error(e); this.quit(); } } // 有東西蓋著的時候，把手上這個一次做完
  quit() { const k = this.k; if (this.job) try { this.wrap(() => this.job.step(1e9)); } catch { } const had = this.s; this.s = this.job = null; this.st = 'idle'; this.rest = 60; if (had) this.drop(k); } // 做一半的不要了：共用的貼圖、葉子還是要算完，不然別人用到會是空的
}
