// 「遇見過的」：書櫃裡一本薄薄的小冊（主編 2026-12-26：「2就好」「點下去就前往書世界」「然後島會有那個物件」）。
// 在路上、在書世界，真的開到（走到）旁邊，篇名亮出來停了一下，或點了牠，才算遇見：當場拍一張小照片，貼進下一頁，寫上那天的日期。
// 頁面不另外維護名單：書裡有的篇名（books/book.json 的 w）加上真的發生過的那幾樣（real.js 的 PICS），新場景加進去，本子就自己多一頁。
// 照遇見的先後排，後面還沒寫到的是空白頁。沒有百分比、沒有還差幾個、不跳通知。只存在自己的手機。說明在 README「遇見過的」。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';
import { tick, paper } from './feel.js';
import { air } from './land-sky.js';

// ── 記下來 ──
// localStorage 'bw.book'：{ 頁: { t 第一次、k 碰到的那一樣、s 在哪個場景、w 是哪個角色 } }；照片放 IndexedDB 'bw-met'
const KEY = 'bw.book', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } };
let dbp; const db = () => dbp ||= new Promise((r, no) => { const q = indexedDB.open('bw-met', 1); q.onupgradeneeded = () => q.result.createObjectStore('pic'); q.onsuccess = () => r(q.result); q.onerror = () => no(q.error); }), box = async (mode, f) => { const d = await db(); return new Promise((r, no) => { const q = f(d.transaction('pic', mode).objectStore('pic')); q.onsuccess = () => r(q.result); q.onerror = () => no(q.error); }); };
const HOST = { swing: 'meadow', note: 'meadow', kid: 'school', stage: 'school' }; // 路上只搬了一部分的場景，書世界裡是哪一座島
let have = null; export const has = id => !!(have ||= get())[id];
// h：畫面上的那一樣；ctx：{ s, w, c 中心, r 多大 }，由 where() 找
export function meet(id, k, h) {
  if (!id || has(id)) return; const v = stage.view, a = h && (v?.book?.folk.flatMap(f => f.A) || v?.cast || []).find(a => a.g === h.g); if (a?.pop < .95) return false; /* 才剛冒出來，還沒長好，等一下再拍 */ const q = where(v, h); if (!q) return; have[id] = { t: Date.now(), k, ...(q.s && { s: q.s }), ...(q.w && { w: q.w }), ...(q.o && { o: q.o }) }; set(have);
  try { const c = shoot(v, q); c.toBlob(async b => { try { const a = await b.arrayBuffer(); await box('readwrite', s => s.put(a, id)); } catch { } }, 'image/jpeg', .84); /* 存位元組，不存 Blob：無痕模式的 Safari 不收 Blob */ } catch (e) { console.warn('met', e); }
}
const V = new T.Vector3(), B = new T.Box3(), Q = new T.Box3();
const bound = L => { B.makeEmpty(); for (const g of [].concat(L)) g.updateWorldMatrix(true, true), g.traverse(o => { if (!o.geometry || !o.visible || o.userData.air) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(Q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }); return B; };
function where(v, h) { // 這一樣屬於哪個場景、哪個角色，照片對著哪裡拍
  if (!v || !h?.g) return null; const R = v.book; if (R) { const s = R.sets.find(s => s.hots.includes(h)), f = R.folk.find(f => f.hots.includes(h) || f.A.some(a => a.g === h.g)); if (s) return { s: HOST[s.k] || s.k, ...round(s.L, 1, .5) }; h.g.getWorldPosition(V); if (/^x-(creek|sea|trail)$/.test(h.key)) return { c: [V.x, .3, V.z], r: 3.1 }; return { w: f?.k || h.key, ...round(h.g, .36) }; }
  const a = v.cast?.find(a => a.g === h.g); if (a) return { w: v.whoIs?.(h.key) || h.key, ...round(h.g, .8) }; if (h.g === v.hero?.g) return { w: 'cat', o: v.hero.J.o, ...round(h.g, .9) }; /* 那隻貓的毛色也記著，下次去牠還是牠 */ const s = v.sceneOf?.(h.g); return { s, ...round(h.g, 1.7) };
}
const round = (g, min, k = .62) => { const b = bound(g); if (b.isEmpty()) { [].concat(g)[0].getWorldPosition(V); return { c: [V.x, V.y + .4, V.z], r: min }; } const c = b.getCenter(new T.Vector3()), s = b.getSize(new T.Vector3()); return { c: c.toArray(), r: Math.min(4.6, Math.max(min, Math.max(s.x, s.y * 1.15, s.z * .8) * k)) }; };
const aside = (v, c, r, a0) => { const m = v.d; if (!m || v.hero) return a0; const x = m.x - c[0], z = m.z - c[2], l = Math.hypot(x, z); if (l > r + 4.5) return a0; const wrap = a => Math.atan2(Math.sin(a), Math.cos(a)), q = wrap(Math.atan2(x, z) - a0), w = r > 2 ? .75 : 1.25; return Math.abs(q) > w ? a0 : a0 + q - (q < 0 ? -1 : 1) * w; }; // 查理擋在前面就繞開一點，讓他在旁邊入鏡
const PW = 720, PH = 540; let lens;
function shoot(v, { c, r }) { // 跟他當下看到的同一個方向，走近一點、放低一點
  lens ||= new T.PerspectiveCamera(26, PW / PH, .3, 900); const C = v.camera, e = C.getWorldDirection(V), a0 = Math.atan2(-e.x, -e.z), az = aside(v, c, r, a0), el = Math.max(.42, Math.min(.62, Math.asin(-e.y) || .5)), d = r * 1.12 / Math.tan(13 * Math.PI / 180); lens.position.set(c[0] + Math.sin(az) * Math.cos(el) * d, c[1] + Math.sin(el) * d, c[2] + Math.cos(az) * Math.cos(el) * d); lens.near = Math.max(.3, d - r * 1.9); lens.updateProjectionMatrix(); lens.lookAt(...c); lens.updateMatrixWorld(); if (!v.hero) return stage.snap(v.scene, lens, PW, PH); const f = air.hP.value, x = f.x, z = f.y; f.x = c[0]; f.y = c[2]; try { return stage.snap(v.scene, lens, PW, PH); } finally { f.x = x; f.y = z; } // 書世界的霧以貓為中心，拍的時候挪到牠身上
}

// ── 本子 ──
// 直拿：上下兩頁，像記者的採訪本，往上翻。橫拿和電腦：左右兩頁。照片點下去就去書世界找它，篇名點了讀那篇。
const CSS = `
.mt{position:absolute;inset:0;z-index:8;display:grid;place-items:center;padding-bottom:var(--nav);overflow:hidden;touch-action:none;background:rgba(18,11,7,.62);opacity:0;transition:opacity .28s;--w:min(100vw - 34px,(100dvh - var(--nav) - 96px)*.535,430px);--h:calc(var(--w)*.93);--pp:#f3ecdc}
.mt.on{opacity:1}.mt[hidden]{display:none}
.mt-b{position:relative;width:var(--w);height:calc(var(--h)*2);perspective:calc(var(--w)*5);transform:translateY(30px) scale(.94);transition:transform .42s cubic-bezier(.2,.8,.2,1);filter:drop-shadow(0 16px 22px rgba(0,0,0,.5))}
.mt.on .mt-b{transform:none}.mt.shut .mt-b{transform:translateY(-25%)}
.mt-c{position:absolute;left:0;width:100%;height:50%;background:var(--cv);box-shadow:inset 0 0 0 1px rgba(0,0,0,.14)}
.mt{--cv:#b8976b url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='160' height='160'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.9' numOctaves='3'/%3E%3CfeColorMatrix values='0 0 0 0 .2 0 0 0 0 .12 0 0 0 0 .04 0 0 0 .34 0'/%3E%3C/filter%3E%3Crect width='160' height='160' filter='url(%23a)'/%3E%3C/svg%3E")}
.mt-p{position:absolute;left:4px;right:4px;height:calc(50% - 4px);overflow:hidden;background:var(--pp) url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='200' height='200'%3E%3Cfilter id='a'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='.6 .7' numOctaves='4'/%3E%3CfeColorMatrix values='0 0 0 0 .35 0 0 0 0 .25 0 0 0 0 .12 0 0 0 .13 0'/%3E%3C/filter%3E%3Crect width='200' height='200' filter='url(%23a)'/%3E%3C/svg%3E");color:#2b241d}
.mt .u{top:0;border-radius:13px 13px 0 0}.mt .d{bottom:0;border-radius:0 0 13px 13px}.mt-p.u{top:4px;border-radius:10px 10px 0 0}.mt-p.d{bottom:4px;border-radius:0 0 10px 10px}
.mt-p::after{content:'';position:absolute;inset:0;pointer-events:none}.mt-p.u::after{background:linear-gradient(transparent 82%,rgba(74,48,24,.09) 93%,rgba(60,36,16,.34))}.mt-p.d::after{background:linear-gradient(rgba(60,36,16,.3),rgba(74,48,24,.08) 6%,transparent 17%)}
.mt-f{position:absolute;left:0;right:0;top:50%;height:0;z-index:4;pointer-events:none}.mt-f i{position:absolute;top:-1.5px;width:15%;height:3px;border-radius:2px;background:linear-gradient(#e9e2d2,#a79a84);box-shadow:0 1px 1px rgba(0,0,0,.35)}.mt-f i:first-child{left:17%}.mt-f i:last-child{right:17%}
.mt-l{position:absolute;left:0;right:0;top:50%;height:50%;transform-origin:50% 0;transform-style:preserve-3d;z-index:3;will-change:transform}.mt-l>*{backface-visibility:hidden;-webkit-backface-visibility:hidden}.mt-l .mt-p{height:calc(100% - 4px)}.mt-l .mt-p.d{top:0;bottom:auto}.mt-l .mt-p.u{top:auto;bottom:4px;transform:rotateX(180deg)}.mt-l .mt-p.u{top:0;bottom:auto}
.mt-l .mt-c{height:100%;top:0;bottom:auto}.mt-l .mt-c.u{transform:rotateX(180deg)}
.mt-g{position:absolute;left:7.5%;right:7.5%;top:7.5%;aspect-ratio:4/3;padding:0;background:#fffdf7;box-shadow:0 1px 2px rgba(50,30,12,.35),0 3px 9px rgba(50,30,12,.18);transform:rotate(var(--r));display:block}.mt-g img{position:absolute;inset:5px;width:calc(100% - 10px);height:calc(100% - 10px);object-fit:cover;background:#d9cfbd}
.mt-g.e{background:none;box-shadow:none;border:1px solid rgba(84,62,38,.2);border-radius:1px;transform:none}
.mt-t{position:absolute;left:7.5%;right:7.5%;bottom:0;top:calc(7.5% + var(--w)*.622);display:flex;align-items:center;justify-content:space-between;gap:10px}.mt-t>button{min-height:44px;min-width:0;text-align:left;padding:0;color:inherit}
.mt-t b{display:block;font-size:17px;font-weight:600;line-height:1.35;overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.mt-t b{padding-bottom:4px}.mt-t u{text-decoration:underline;text-decoration-color:rgba(84,62,38,.32);text-decoration-thickness:1px;text-underline-offset:5px}.mt-t b.q{margin-left:-.5em}.mt-t time{display:block;font:500 15px/1.2 var(--num);font-variant-numeric:lining-nums;color:#7b6a55}
.mt-t>.go{flex:none;display:flex;align-items:center;gap:5px;font-size:15px;padding:0 2px 0 8px;color:#8d3a2b}.mt-t>.go svg{width:19px;height:19px;stroke:currentColor;fill:none;stroke-width:1.7;stroke-linecap:round;stroke-linejoin:round}
.mt-k{position:absolute;left:0;top:50%;width:100%;height:50%;border-radius:0 0 13px 13px;background:var(--cv)}
.mt-n{position:absolute;left:50%;top:40%;transform:translate(-50%,-50%) rotate(-.6deg);background:#f3ecdc;color:#2b241d;padding:13px 26px 12px;font-size:21px;font-weight:600;letter-spacing:.12em;white-space:nowrap;box-shadow:0 1px 2px rgba(0,0,0,.35);border:1px solid rgba(80,50,30,.22)}
.mt-a{position:absolute;left:0;right:0;top:0;height:11%;background:#2a211c;border-radius:3px 3px 0 0;box-shadow:0 1px 1px rgba(40,20,5,.35)}
.mt-c::after{content:'';position:absolute;inset:0;border-radius:inherit;pointer-events:none;background:linear-gradient(150deg,rgba(255,240,210,.22),transparent 38% 70%,rgba(50,25,5,.2));box-shadow:inset 0 0 12px rgba(80,45,15,.28)}
.mt-x{position:absolute;right:10px;top:12px;z-index:9;color:#f7f2e8;background:rgba(23,20,18,.55)}
@media (orientation:landscape) and (max-height:560px){.mt{--w:min(47vw,(100dvh - var(--nav) - 26px)*1.12);--h:calc(var(--w)*.86)}.mt-b{width:calc(var(--w)*2);height:var(--h)}.mt.shut .mt-b{transform:translateX(-25%)}.mt .mt-c,.mt .mt-p{height:100%;width:50%}.mt .u{top:0;bottom:auto;left:0;right:auto;border-radius:12px 0 0 12px}.mt .d{top:0;bottom:auto;left:50%;right:auto;border-radius:0 12px 12px 0}.mt .mt-p{height:calc(100% - 8px);width:calc(50% - 4px)}.mt .mt-p.u{top:4px;left:4px;border-radius:9px 0 0 9px}.mt .mt-p.d{top:4px;border-radius:0 9px 9px 0}.mt .mt-p.u::after{background:linear-gradient(90deg,transparent 84%,rgba(60,36,16,.28))}.mt .mt-p.d::after{background:linear-gradient(90deg,rgba(60,36,16,.26),transparent 15%)}.mt .mt-g{left:12%;right:12%;top:5.5%}.mt .mt-t{top:auto;bottom:2%;left:12%;right:12%}.mt-f{display:none}.mt .mt-l{left:50%;right:0;top:0;height:100%;transform-origin:0 50%}.mt .mt-l .mt-c,.mt .mt-l .mt-p{left:0;width:100%}.mt .mt-l .mt-p{width:calc(100% - 4px)}.mt .mt-l .u{transform:rotateY(180deg)}.mt .mt-l .mt-p.u{transform:rotateY(180deg);left:4px}.mt-a{width:9%;height:100%;border-radius:3px 0 0 3px}.mt-n{top:46%}}
@media(prefers-reduced-motion:reduce){.mt,.mt-b{transition:none}}`;
const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', GO = '<svg viewBox="0 0 24 24"><path d="M5 12h13M13 6.500 18.500 12 13 17.500"/></svg>', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const day = t => { const d = new Date(t + 288e5).toISOString().slice(0, 10).split('-'); return d.join('.'); }, tilt = i => ((Math.sin(i * 91.7 + 2) * 43758.5) % 1 * 1.5).toFixed(2) + 'deg', calm = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const side = () => matchMedia('(orientation:landscape) and (max-height:560px)').matches; // 橫拿：左右兩頁
let el, bk, P = [], at = 0, busy = false, urls = {}, on = {};
// P：一頁一樣，遇見過的照先後排，後面是空白。第 0 面是封面；翻到第 n 張，上面是 2n-2、下面是 2n-1
const page = (i, side) => { const q = P[i]; return `<div class="mt-p ${side}">${i < 0 || i >= P.length ? '' : q.t ? `<button class="mt-g" data-go="${i}" style="--r:${tilt(i)}" aria-label="去那裡">${`<img alt="" draggable="false"${urls[q.id] ? ` src="${urls[q.id]}"` : ''}>`}</button><div class="mt-t"><button data-rd="${i}"><b${q.name[0] === '〈' ? ' class="q"' : ''}>${esc(q.name).replace(/^〈(.*)〉$/, '〈<u>$1</u>〉').replace(/^[^〈].*$/, '<u>$&</u>')}</b><time>${day(q.t)}</time></button><button class="go" data-go="${i}"><span>去那裡</span>${GO}</button></div>` : '<div class="mt-g e"></div>'}</div>`; };
const front = '<div class="mt-c d"><div class="mt-a"></div><div class="mt-n">遇見過的</div></div>', last = () => Math.ceil((P.length + 1) / 2);
const upper = n => n ? `<div class="mt-c u"></div>${page(2 * n - 2 - 1 + 0, 'u')}` : '', lower = n => n ? `<div class="mt-c d"></div>${page(2 * n - 2, 'd')}` : front;
function draw() { bk.innerHTML = upper(at) + lower(at) + (at ? '<div class="mt-f"><i></i><i></i></div>' : ''); el.classList.toggle('shut', !at); pics(); }
async function pics() { for (const n of [at, at + 1, at - 1]) for (const i of [2 * n - 3, 2 * n - 2]) { const q = P[i]; if (!q?.t || urls[q.id]) continue; const b = await box('readonly', s => s.get(q.id)).catch(() => null); if (b) { urls[q.id] = URL.createObjectURL(new Blob([b], { type: 'image/jpeg' })); el.querySelectorAll(`[data-go="${i}"] img`).forEach(m => { m.src = urls[q.id]; }); } } }
export async function flip(d, quick) { // 往上翻：下面那頁掀起來，蓋到上面去
  const n = at + d; if (busy || n < 0 || n > last()) return; if (quick || calm()) { at = n; return draw(); } busy = true; paper(.28, 1900, .1); const a = Math.min(at, n), leaf = document.createElement('div'); leaf.className = 'mt-l'; bk.innerHTML = upper(a) + (a + 1 <= last() ? lower(a + 1) : '') + (at && n ? '<div class="mt-f"><i></i><i></i></div>' : ''); if (!a) bk.querySelectorAll('.mt-p.u,.mt-c.u').forEach(q => q.remove()); leaf.innerHTML = lower(a) + upper(a + 1); bk.append(leaf); el.classList.toggle('shut', !n); pics();
  const X_ = side() ? ['Y', '-'] : ['X', ''], k = [{ transform: `rotate${X_[0]}(0deg)` }, { transform: `rotate${X_[0]}(${X_[1]}180deg)` }]; await leaf.animate(d > 0 ? k : k.reverse(), { duration: 460, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' }).finished; at = n; busy = false; draw();
}
// L：[{ id, name }] 全部的頁；go(記下來的那一筆)、read(id)
export async function open(root, L, o) {
  on = o; if (!el) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); el = document.createElement('div'); el.className = 'mt'; el.hidden = true; el.innerHTML = `<div class="mt-b"></div><button class="ic mt-x" aria-label="放回書櫃">${X}</button>`; root.append(el); bk = el.querySelector('.mt-b'); hands(); }
  have = get(); P = [...L.filter(q => have[q.id]).map(q => ({ ...q, ...have[q.id] })).sort((a, b) => a.t - b.t), ...L.filter(q => !have[q.id])]; const n = P.filter(q => q.t).length; at = 0; draw(); el.hidden = false; el.offsetWidth; el.classList.add('on'); if (o.at != null) { at = o.at; draw(); return; } if (n) { await new Promise(r => setTimeout(r, 620)); if (el.hidden || at) return; if (n > 2) { at = Math.ceil((n + 1) / 2) - 1; } await flip(1); } // 翻到最近寫的那一頁
}
export const place = () => at; export function close(q) { if (!el || el.hidden) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 280); if (!q) paper(.35, 1300, .1); }
function hands() {
  let g = null; el.querySelector('.mt-x').onclick = () => { tick(); close(); }; el.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', e => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 34) { el.dataset.no = 1; setTimeout(() => { delete el.dataset.no; }, 60); return void flip((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1); } });
  el.addEventListener('click', e => { if (el.dataset.no) return; const b = e.target.closest('[data-go],[data-rd]'); if (b) { tick(); const q = P[b.dataset.go ?? b.dataset.rd]; return b.dataset.go ? on.go?.(q, b.closest('.mt-p').querySelector('.mt-g')) : on.read?.(q.id); } if (e.target === el) return close(); const r = bk.getBoundingClientRect(); if (e.target.closest('.mt-b')) flip(at && (side() ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2) ? -1 : 1); });
  el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 12) flip(e.deltaY > 0 ? 1 : -1); }, { passive: true });
}
