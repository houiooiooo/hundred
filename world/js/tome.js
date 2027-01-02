// 百千的書：書櫃裡的一本，點進去是一個世界。沒有順序，愛去哪就去哪；去碰了什麼，才看得到那一句，想讀再點篇名。說明看 book/README.md
import { stage } from './stage.js';
import { nowHour } from './taipei.js';
import { tick, paper } from './feel.js';
import { handlers, esc } from './app.js';
import * as fog from './fog.js';
import { soak, breath, settled, room, clear } from './warm.js';
import { PICS } from './real.js';
import * as T from '../vendor/three.js';
import { air } from './land-sky.js';
import { beside, spread, rectOf, CAR, close as putAway, open_, leaf, scope } from './aside.js';
// ── 原本是 met.js（併進來省檔案數）──
const { meet, open: noteOpen, place: notePlace, close: noteClose } = (() => {
// 「遇見過的」：書櫃裡一本薄薄的小冊（主編 2026-12-26：「2就好」「點下去就前往書世界」「然後島會有那個物件」）。
// 在路上、在書世界，手指點了牠（或點了牠的名字），才算遇見（主編 2026-12-26「只有點過的才算遇見」）；開到旁邊、自己報名字的都不算。點的當下拍一張小照片，貼進下一頁。
// 頁面不另外維護名單：書裡有的篇名（books/book.json 的 w）加上真的發生過的那幾樣（real.js 的 PICS），新場景加進去，本子就自己多一頁。
// 照遇見的先後排，後面還沒寫到的是空白頁。沒有百分比、沒有還差幾個、不跳通知。只存在自己的手機。說明在 README「遇見過的」。

// ── 記下來 ──
// localStorage 'bw.book'：{ 頁: { t 第一次、k 碰到的那一樣、s 在哪個場景、w 是哪個角色 } }；照片放 IndexedDB 'bw-met'
const KEY = 'bw.book', get = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {}; } catch { return {}; } }, set = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } };
let dbp; const db = () => dbp ||= new Promise((r, no) => { const q = indexedDB.open('bw-met', 1); q.onupgradeneeded = () => q.result.createObjectStore('pic'); q.onsuccess = () => r(q.result); q.onerror = () => no(q.error); }), box = async (mode, f) => { const d = await db(); return new Promise((r, no) => { const q = f(d.transaction('pic', mode).objectStore('pic')); q.onsuccess = () => r(q.result); q.onerror = () => no(q.error); }); };
const HOST = { swing: 'meadow', note: 'meadow', kid: 'school', stage: 'school' }; // 路上只搬了一部分的場景，書世界裡是哪一座島
let have = null; const has = id => !!(have ||= get())[id];
// h：畫面上的那一樣；ctx：{ s, w, c 中心, r 多大 }，由 where() 找
function meet(id, k, h) {
  if (!id || has(id)) return; const v = stage.view, a = h && (v?.book?.folk.flatMap(f => f.A) || v?.cast || []).find(a => a.g === h.g); if (a?.pop < .95) return false; /* 才剛冒出來，還沒長好，等一下再拍 */ const q = where(v, h); if (!q) return; have[id] = { t: Date.now(), k, ...(q.s && { s: q.s }), ...(q.w && { w: q.w }), ...(q.o && { o: q.o }), ...(q.z && { z: q.z }) }; set(have);
  try { const c = shoot(v, q); c.toBlob(async b => { try { const a = await b.arrayBuffer(); await box('readwrite', s => s.put(a, id)); } catch { } }, 'image/jpeg', .84); /* 存位元組，不存 Blob：無痕模式的 Safari 不收 Blob */ } catch (e) { console.warn('met', e); }
}
const V = new T.Vector3(), B = new T.Box3(), Q = new T.Box3();
const bound = L => { B.makeEmpty(); for (const g of [].concat(L)) g.updateWorldMatrix(true, true), g.traverse(o => { if (!o.geometry || !o.visible || o.userData.air) return; if (!o.geometry.boundingBox) o.geometry.computeBoundingBox(); B.union(Q.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld)); }); return B; };
function where(v, h) { // 這一樣屬於哪個場景、哪個角色，照片對著哪裡拍
  if (!v || !h?.g) return null; if (v.zoo) return { s: 'zoo', z: h.kind, ...round(h.g, .34) }; /* 動物世界裡點到的那隻 */ const R = v.book; if (R) { const s = R.sets.find(s => s.hots.includes(h)), f = R.folk.find(f => f.hots.includes(h) || f.A.some(a => a.g === h.g)); if (s) return { s: HOST[s.k] || s.k, ...round(s.L, 1, .5) }; h.g.getWorldPosition(V); if (/^x-(creek|sea|trail)$/.test(h.key)) return { c: [V.x, .3, V.z], r: 3.1 }; return { w: f?.k || h.key, ...round(h.g, .36) }; }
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
async function flip(d, quick) { // 往上翻：下面那頁掀起來，蓋到上面去
  const n = at + d; if (busy || n < 0 || n > last()) return; if (quick || calm()) { at = n; return draw(); } busy = true; paper(.28, 1900, .1); const a = Math.min(at, n), leaf = document.createElement('div'); leaf.className = 'mt-l'; bk.innerHTML = upper(a) + (a + 1 <= last() ? lower(a + 1) : '') + (at && n ? '<div class="mt-f"><i></i><i></i></div>' : ''); if (!a) bk.querySelectorAll('.mt-p.u,.mt-c.u').forEach(q => q.remove()); leaf.innerHTML = lower(a) + upper(a + 1); bk.append(leaf); el.classList.toggle('shut', !n); pics();
  const X_ = side() ? ['Y', '-'] : ['X', ''], k = [{ transform: `rotate${X_[0]}(0deg)` }, { transform: `rotate${X_[0]}(${X_[1]}180deg)` }]; await leaf.animate(d > 0 ? k : k.reverse(), { duration: 460, easing: 'cubic-bezier(.4,.1,.3,1)', fill: 'both' }).finished; at = n; busy = false; draw();
}
// L：[{ id, name }] 全部的頁；go(記下來的那一筆)、read(id)
async function open(root, L, o) {
  on = o; if (!el) { const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); el = document.createElement('div'); el.className = 'mt'; el.hidden = true; el.innerHTML = `<div class="mt-b"></div><button class="ic mt-x" aria-label="放回書櫃">${X}</button>`; root.append(el); bk = el.querySelector('.mt-b'); hands(); }
  have = get(); L = L.filter(q => !q.shut || have[q.id]); P = [...L.filter(q => have[q.id]).map(q => ({ ...q, ...have[q.id] })).sort((a, b) => a.t - b.t), ...L.filter(q => !have[q.id])]; const n = P.filter(q => q.t).length; at = 0; draw(); el.hidden = false; el.offsetWidth; el.classList.add('on'); if (o.at != null) { at = o.at; draw(); return; } if (n) { await new Promise(r => setTimeout(r, 620)); if (el.hidden || at) return; if (n > 2) { at = Math.ceil((n + 1) / 2) - 1; } await flip(1); } // 翻到最近寫的那一頁
}
const place = () => at;
function close(q) { if (!el || el.hidden) return; el.classList.remove('on'); setTimeout(() => { if (!el.classList.contains('on')) el.hidden = true; }, 280); if (!q) paper(.35, 1300, .1); }
function hands() {
  let g = null; el.querySelector('.mt-x').onclick = () => { tick(); close(); }; el.addEventListener('pointerdown', e => { g = { x: e.clientX, y: e.clientY }; });
  el.addEventListener('pointerup', e => { if (!g) return; const dx = e.clientX - g.x, dy = e.clientY - g.y; g = null; if (Math.max(Math.abs(dx), Math.abs(dy)) > 34) { el.dataset.no = 1; setTimeout(() => { delete el.dataset.no; }, 60); return void flip((Math.abs(dy) > Math.abs(dx) ? dy : dx) < 0 ? 1 : -1); } });
  el.addEventListener('click', e => { if (el.dataset.no) return; const b = e.target.closest('[data-go],[data-rd]'); if (b) { tick(); const q = P[b.dataset.go ?? b.dataset.rd]; return b.dataset.go ? on.go?.(q, b.closest('.mt-p').querySelector('.mt-g')) : on.read?.(q.id); } if (e.target === el) return close(); const r = bk.getBoundingClientRect(); if (e.target.closest('.mt-b')) flip(at && (side() ? e.clientX < r.left + r.width / 2 : e.clientY < r.top + r.height / 2) ? -1 : 1); });
  el.addEventListener('wheel', e => { if (Math.abs(e.deltaY) > 12) flip(e.deltaY > 0 ? 1 : -1); }, { passive: true });
}
return { meet, open, place, close };
})();

const HOME = '<svg viewBox="0 0 24 24"><path d="M4 11.500 12 4.500l8 7"/><path d="M6.500 9.500V19h11V9.500"/><path d="M10.200 19v-5h3.600v5"/></svg>', X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', ALL = '<svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>', NEAR = '<svg viewBox="0 0 24 24"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>', J = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
export const note = { open: noteOpen, place: notePlace, close: noteClose }; // 「遇見過的」那本小冊（books.js 開的）
let el, card, D, view, app, shutCb, shelf, goHome = null, now = null, hideT, slow = 0, last = 0, raf = 0;
// ── 遇見過的：一頁是一篇，或一樣真的發生過的；同一篇的場景和角色算同一頁 ──
const pageOf = k => { const q = PICS[k]; return q?.w && q.a ? q.a : D?.w[k]?.[0]; }, HOUR = { late: 1, latehome: 1 }; // HOUR：是時間，不是一個地方，沒有自己的頁
const hotOf = k => { const v = stage.view, R = v?.book, d = v?.d || v?.hero?.p; if (R?.nearH?.key === k) return R.nearH; return ((R?.W || v)?.hots || []).filter(h => h.key === k && h.g.parent).sort((p, q) => far(p.g, d, v) - far(q.g, d, v))[0]; };
function met(k, h, n = 0) { const id = k && !HOUR[k] && pageOf(k), v = stage.view; if (!id || !v) return; if (meet(id, k, h || hotOf(k)) === false && n < 20) setTimeout(() => { if (stage.view === v) met(k, h, n + 1); }, 250); } // 只有點過的才算遇見：點它，或點它的名字（主編 2026-12-26「只有點過的才算遇見」）。當下就拍，文章還沒浮出來；剛冒出來還沒長好的，等牠長好
export async function pages() { D = D || await J('books/book.json'); await full?.ready?.(); real(); const o = new Map(); for (const k in D.w) { const id = pageOf(k), a = D.a[id]; if (!a || HOUR[k] || REST[id] || o.has(id) || off(id)) continue; o.set(id, { id, shut: SHUT[id], name: a.p && !a.w ? a.t : qt(id) }); } return [...o.values()]; }
const real = () => { for (const k in PICS) { D.w[k] = [k, []]; D.a[k] = PICS[k]; } D.w.owls = ['x-owls', []]; D.a['x-owls'] = { get t() { return document.documentElement.dataset.lang === 'en' ? 'Night Owls' : '夜貓子'; }, only: 1 }; /* 只有名字、沒有文章的場景 */ };
const css = new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/book.css'; l.onload = l.onerror = r; document.head.append(l); }), sharp = n => stage.r.setPixelRatio(Math.min(devicePixelRatio || 1, n)); // 場景不用太細，省電；離開書就還原

export async function open(root, from, onShut, go) { // go：小冊點的那一頁 { k, s, w }，直接到牠旁邊
  shutCb = onShut; shelf = root; make(); el.className = 'bq'; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, bk = root.querySelector('.bk'), [d, m] = await Promise.all([D || J('books/book.json'), import('./land.js').then(async m => { await m.ready(); return m; }), css]); D = d; real(); app.classList.add('walk'); el.hidden = false; el.classList.add('dark');
  if (from && !calm) { const r = from.getBoundingClientRect(); bk.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`; bk.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(5)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.5,0,.3,1)' }); await new Promise(r => setTimeout(r, 540)); } bk.style.visibility = 'hidden'; await document.fonts?.load('600 40px "Noto Serif TC"', '有間鎖店豆腐乳之戀故障便利商店').catch(() => { });
  try { // 查理先在書頁上開，整個世界讀完、每樣東西都先畫過一次，才進去
    const md = m.mood(), up = fog.show('page', { soft: 1, bg: hue(md), night: md.dark ? 1 : 0 }); await up; stage.show(null); stage.hold = true; clear(); sharp(2); dress(md); fog.at(.1); await breath(); view = await m.Land.grow({ word: say, near, ground: () => { }, drag: () => { }, wide }, { md, ...(go && { need: go.s ? [go.s] : [], call: go.w ? [go.w] : [] }) }, breath); if (go) await view.visit(go); fog.at(.6); view.resize(stage.w, stage.h); view.tick(.01); await soak(view.scene, view.camera, k => fog.at(.6 + .35 * k)); view.paint(stage.r); await settled(); fog.at(1);
  } catch (e) { stage.hold = false; fog.lift(); shut(); throw e; }
  handlers.books = { down: (e, P) => view?.down(e, P), move: (e, P) => view?.move(e, P), up: (e, P) => view?.up_(e, P), wheel: e => view?.wheel(e) }; room(view); stage.show(view); slow = 0; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(watch); stage.hold = false; el.classList.remove('dark'); fog.lift();
}
function make() {
  if (el) return; app = document.getElementById('app'); el = document.createElement('div'); el.className = 'bq'; el.hidden = true; el.innerHTML = `<button class="ic bq-x" aria-label="放回書櫃">${X}</button><button class="ic bq-m" aria-label="看整個世界">${ALL}</button><button class="ic bq-h1" aria-label="回家">${HOME}</button><button class="bq-n" aria-live="polite" hidden></button>`; app.append(el); card = el.querySelector('.bq-n'); stage.canvas.addEventListener('pointerdown', () => clearTimeout(openT), true); app.addEventListener('scroll', e => { if (e.target === app) app.scrollTop = 0; }); // 整個畫面本來就不捲：翻開文章時被核心推上去 40 點，馬上放回來
  el.querySelector('.bq-x').onclick = shut; el.querySelector('.bq-m').onclick = () => { tick(); hush(); view?.overview(); }; el.querySelector('.bq-h1').onclick = () => { tick(); goHome?.(); }; card.onclick = () => { const k = [last_, nearK].find(k => D?.w[k]?.[0] === now); if (k) met(k); read(now); }; stage.canvas.addEventListener('contextmenu', e => { if (!el.hidden) e.preventDefault(); });
  addEventListener('keydown', e => { if (el.hidden || e.key !== 'Escape') return; if (el.className === 'bq') shut(); });
}
function shut() { if (!el || el.hidden) return; unread(true); nearK = null; hush(); delete handlers.books; cancelAnimationFrame(raf); stage.show(null); if (view) room(view, null); view?.free(); view = null; sharp(2.5); el.hidden = true; if (onRoad) { el.className = 'bq road'; el.style.removeProperty('--sky'); } app.classList.remove('walk'); const bk = shelf.querySelector('.bk'); bk.style.visibility = ''; bk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); paper(.4, 1300, .1); shutCb?.(); }
export const leave = shut; // 從小冊點篇名：不用進世界，文章就浮在本子旁邊
export async function readPage(id) { D = D || await J('books/book.json'); real(); const a = D.a[id]; if (a.only) return; const m = id.match(/^(reportage-2026)-0*(\d+)$/); let h = a.h, ex; if (a.p) { const L = a.few ? (await J('real/p-few.json'))[a.p] : await J(`real/p-${a.p}.json`); h = L.map(([w, h, b]) => `<img alt="" style="aspect-ratio:${w}/${h}" src="data:image/webp;base64,${b}">`).join(''); } else if (full) { ex = await Promise.race([full(id).catch(() => null), new Promise(r => setTimeout(r, 2500))]); if (ex?.h) h = ex.h; } else if (m) try { h = (await J(`books/${m[1]}.json`)).p[m[2] - 1].h; } catch { } tick(); paper(.4, 2000, .12); await css; const rd = leaf.open(`${art(a, ex)}${h}${more(ex)}</article>`, { cls: 'bq-r', name: ex?.t || a.t, at: () => null, done: q => { if (!q) paper(.3, 1300, .1); } }); if (m && !full) { const o = await J(`books/${m[1]}-img.json`).catch(() => null); if (o) rd.querySelectorAll('img[data-i]').forEach(q => { if (o[q.dataset.i]) q.src = 'data:image/webp;base64,' + o[q.dataset.i]; }); } }

// ── 首頁道路：右下角的篇名，和過橋以後的島 ──
const wide = w => { const b = el.querySelector('.bq-m'); b.innerHTML = w ? NEAR : ALL; b.setAttribute('aria-label', w ? '回到貓身邊' : '看整個世界'); };
let full = null; export const source = f => { full = f; f.ready?.(); }; const nm = id => full?.en?.(id)?.t || D.a[id].t, off = id => !!full?.off?.(id), qt = id => full?.en?.(id) || D.a[id].only && document.documentElement.dataset.lang === 'en' ? nm(id) : `〈${D.a[id].t}〉`; // 英文版有翻的，篇名用英文、不加〈〉；英文版不出現的那幾篇跳過（books.js 的 piece）
const art = (a, ex) => `<article${ex?.en ? ' class="en"' : ''}><h1>${esc(ex?.t || a.t)}</h1>${ex?.en ? ex.d ? `<time>${esc(ex.d)}</time>` : '' : a.d ? `<time>${esc(a.d)}</time>` : ''}`, more = ex => ex?.u ? `<p class="bq-w"><a href="${ex.u}" target="_blank" rel="noopener">${ex.en ? 'Original (in Chinese)' : '在網站上看'}</a></p>` : ''; // 公開版：全文（連照片）直接讀網站上的
const SHUT = { 'wo-05': 1, 'material-04': 1, 'dj-15': 1, 'material-43': 1, 'dj-16': 1 }; // 原本只有動物世界裡遇得到的五篇；12/26 起整個園子共用〈動物園路線指引〉，小冊不再留空白頁給牠們。以前遇見過的照樣在
const REST = { 'bairi-03': 1, 'material-03': 1, 'material-70': 1 }; // 場景收起來的那幾篇，書頁上的句子不抽、小冊也沒有那一頁（land-places.js 的 rest）
export const shots = H => [...new Set(H.map(h => D?.a[h.key]).filter(a => a?.p).map(a => a.few ? 'real/p-few.json' : `real/p-${a.p}.json`))]; // 路上這一趟點得到的照片放在哪幾個檔
let onRoad = false; export async function road() { make(); onRoad = true; D = D || await J('books/book.json'); real(); await css; if (el.hidden) { el.className = 'bq road'; el.hidden = false; } return { near, say, hush, text: () => { const E = full?.lines?.(), L = E ? Object.entries(E).filter(([id]) => !REST[id] && !off(id)).flatMap(([id, t]) => t.map(t => ({ id, t }))) : Object.values(D.w).filter(([id]) => !REST[id] && !off(id)).flatMap(([id, t]) => t.filter(q => [...q].length < 31).map(t => ({ id, t }))), one = a => a[Math.floor(Math.random() * a.length)], a = one(L), rest = L.filter(q => q.t !== a.t), same = rest.filter(q => q.id === a.id); return [a.t, one(same.length ? same : rest).t]; } }; }
export async function mood(id) { const m = await import('./land.js'); await m.ready(); return m.mood(id); }
export async function grow(away, md, breath, need, deal) { const m = await import('./land.js'); return m.Land.grow({ word: say, near, ground: () => { }, drag: () => { }, wide }, { md, away, need, deal }, breath); }
export function isle(L, home) { nearK = null; hush(); view = L; goHome = home; dress(L.md); wide(false); el.className = `bq isle wait${!L.md.dark && L.md.k !== 'dusk' ? ' lt' : ''}`; slow = 0; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(watch); }
export const landed = on => el.classList.toggle('wait', !on);
export function back() { nearK = null; view = null; hush(); goHome = null; cancelAnimationFrame(raf); el.className = 'bq road'; el.style.removeProperty('--sky'); }
export const hide = (on, home = false) => { if (!el || !/road|isle/.test(el.className)) return; inHome = home; if (on) { unread(true); nearK = null; } el.hidden = on && !home; el.classList.toggle('home', home); hush(); }; // home：在家裡，只留深夜那篇的篇名
function watch(t) { raf = requestAnimationFrame(watch); if (last && !document.hidden) { const d = t - last; if (d > 27 && d < 300) slow++; else if (slow > 0) slow -= .5; if (slow > 60) { slow = -300; const p = stage.r.getPixelRatio(); const w = view?.water; if (w && !w.lazy) w.lazy = true; else if (p > 1.5) { sharp(1.5); stage.resize(); } else if (w?.on) w.on = false; else if (p > 1) { sharp(1); stage.resize(); } } } last = t; } // 手機跟不上：倒影先畫慢一點，再把畫面調粗

// 走近、或碰到了什麼，右下角亮出那篇的篇名；想讀再點
export const hue = m => [m.H.x, m.H.y, m.H.z].map(x => Math.round(255 * Math.min(1, x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055))); // 那座島的天是什麼顏色
const dress = m => { el.style.setProperty('--sky', `rgb(${hue(m)})`); el.classList.toggle('lt', !m.dark && m.k !== 'dusk'); }; // 字的顏色跟著天色
// 角落的篇名平常不顯示（主編 2027-01-03）：東西自己會亮，點了就打開。鍵盤按 Tab 會出現，讀螢幕的照樣念。只有名字沒有文章的、點了有自己的事的，才在角落出現一下
let openT = 0; const EGG = { roofmouse: 1, note: 1 }; // 藏著的：那扇不暗的窗、地上的筆記本，點了只有它自己的反應
function title(k, ms, see) { const w = D.w[k]; if (!w) return; const id = w[0]; card.classList.toggle('see', !!see || !!D.a[id].only); clearTimeout(hideT); if (ms) hideT = setTimeout(hush, ms); if (now === id && !card.hidden) return; now = id; card.toggleAttribute('data-ui', !!D.a[id].p && !D.a[id].w); /* 照片的名字有英文，篇名沒有 */ card.textContent = D.a[id].p && !D.a[id].w ? D.a[id].t : qt(id); card.hidden = false; if (inHome) perch(); else card.style.cssText = ''; card.getAnimations?.().forEach(a => a.cancel()); card.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
const perch = () => { const p = document.querySelector('.h-panel')?.getBoundingClientRect(), a = app.getBoundingClientRect(); if (!p?.width) return; const side = p.width < a.width * .8; card.style.cssText = side ? `right:${(p.left > a.left + a.width / 2 ? a.right - p.left : 0) + 18}px;bottom:18px` : `right:14px;bottom:${(a.bottom - p.top + 1).toFixed(0)}px`; }; // 家裡：站在下面那張清單的上緣，不要壓到字
// 深夜（主編 2026-12-26）：十一點到清晨五點，路上有一盞路燈腳下亮著，點了是〈After Podcast〉（road-book.js 的 lampOf）；在家裡是紅沙發，點了是〈於〉（home.js）。角落不掛字（主編 2027-01-03）
let inHome = false; const late = () => { if (!el || el.hidden || view || !D) return null; const h = inHome ? nowHour() : stage.view?.hour ?? nowHour(), n = ((h % 24) + 24) % 24; return n >= 23 || n < 5 ? inHome ? 'latehome' : 'late' : null; };
const gone = () => { const b = late(); if (b) return title(b); now = null; if (card) card.hidden = true; }; let nearK = null, held = 0; setInterval(() => { if (!held && !nearK && !reading && onRoad) gone(); }, 15e3);
export const night = at => { if (late() !== 'latehome' || reading) return false; if (at) read(D.w.latehome[0], at); return true; }; // 家裡的紅沙發：現在是不是深夜；給了 at 就翻開
let last_ = null; function say(k, h, own) { /* h：手指點到的那一樣；自己報名字的（放牠下車）沒有 h，不算遇見 */ const m = /^(x-[a-z]+)([#>])(.+)$/.exec(k || ''); if (h) met(m ? m[1] : k, h); if (m) { last_ = m[1]; return m[2] === '>' ? void doors[m[3]]?.() : void look(D.a[m[1]], m[1], m[3]).then(() => { if (open_()) { held = 1; title(m[1], 6500); } }); } if (!D.w[k]) return hush(); tick(); held = 1; last_ = k; const id = D.w[k][0], egg = h?.fn && EGG[h.key]; title(k, 6500, own || !h); if (!h || own || egg || D.a[id].only) return; const v = stage.view; clearTimeout(openT); openT = setTimeout(() => { if (stage.view === v && !el.hidden && !reading && !open_() && !v?.trip?.busy) read(id); }, h.fn ? 650 : 260); } // 碰到的，停久一點
function near(k) { nearK = k; if (k) last_ = k; if (held) return; k ? title(k) : gone(); }
function hush() { clearTimeout(hideT); held = 0; view?.mute(); nearK ? title(nearK) : gone(); }
let reading = false;
function spot(id) { // 那篇的場景或角色現在在畫面哪裡：剛才走近、碰到的那一樣，不然找最近的；找不到就看貓和查理
  const v = stage.view; if (!v) return null; const R = v.book, d = v.d || v.hero?.p, hero = v.hero ? { g: v.hero.g } : { g: v.car?.group, s: CAR }, ok = h => h?.g?.parent && D.w[h.key]?.[0] === id, L = (R?.W || v).hots?.filter(ok) || [], h = ok(R?.nearH) ? R.nearH : L.sort((p, q) => (q.key === last_) - (p.key === last_) || far(p.g, d, v) - far(q.g, d, v))[0]; const at = () => (h?.g.parent && rectOf(h.g, v.camera, h.s)) || rectOf(hero.g, v.camera, hero.s); if (h) at.on = () => (R?.boards?.(h) ?? h.cab) && v.car ? { gs: [v.car.group], s: CAR } : h.g.parent && { gs: scope(h, L), s: h.s }; return at; // on：鏡頭要靠近的是哪些東西；坐上車的就看查理
}
async function read(id, from) {
  const a = D.a[id]; if (!a || a.only) return; if (a.p) return look(a, id); tick(); paper(.4, 2000, .12); const r0 = inHome && card.getBoundingClientRect(), at = from || (r0 ? () => r0 : spot(id)), v0 = stage.view; if (v0?.d?.stop) { v0.finger = v0.keys = null; v0.d.stop(); } /* 開到一半點下去：查理停下來，才不會開走 */ hush(); const m = id.match(/^(reportage-2026)-0*(\d+)$/); let h = a.h, live = false, ex = null; if (full) { ex = await Promise.race([full(id).catch(() => null), new Promise(r => setTimeout(r, 2500))]); if (ex?.h) h = ex.h; } else if (m) try { h = (await J(`books/${m[1]}.json`)).p[m[2] - 1].h; live = true; } catch { } if (stage.view !== v0 || el.hidden) return; reading = true; const rd = leaf.open(`${art(a, ex)}${h}${more(ex)}</article>`, { cls: 'bq-r', name: ex?.t || a.t, at, done: q => { reading = false; if (!q) paper(.3, 1300, .1); at?.back?.(); } });
  const I = live ? rd.querySelectorAll('img[data-i]') : []; if (I.length) { const o = await J(`books/${m[1]}-img.json`).catch(() => null); if (o) I.forEach(q => { if (o[q.dataset.i]) q.src = 'data:image/webp;base64,' + o[q.dataset.i]; }); }
}
// 真的發生過的那幾樣：照片浮在那樣東西旁邊，場景照樣看得到、照樣在動（aside.js）；好幾張就左右滑；書裡本來就有那篇的，下面可以接過去讀。照片點開才讀
const doors = { button: () => { const id = D.w.button?.[0]; tick(); paper(.4, 2000, .12); hush(); import('./land-poem.js').then(m => m.visit('button', { title: D.a[id] && nm(id), read: () => read(id, () => null) })).catch(() => { }); },
  zoo: to => { const w = k => { const i = D.w[k]?.[0]; return k === 'runner' && off(i) ? D.w.years[0] : i; }, /* 英文版：還沒翻的〈不善言詞的少年〉，長頸鹿接〈貓年〉 */ id = w('zoo'), v = stage.view, car = v?.car || v?.trip?.w.car, done = () => v?.book?.outZoo?.(), nm_ = i => i && D.a[i] && qt(i); tick(); hush(); import('./land-zoo.js').then(m => m.enter({ title: nm_(id), art: k => nm_(w(k)), read: (k, at) => read(w(k) || id, at || (() => null)), met, car, done, to })).catch(done); } };
export const zoo = to => doors.zoo(to); // 直接進動物世界；doors：點了會走進另一個地方的（鈕扣布偶 → 那間教室）
async function look(a, id, part = a.all ? '*' : '') { // part：只看其中一樣（玩具安全區的一隻）；* 是一次全部
  if (open_() === id + part) return putAway(); tick(); paper(.4, 2000, .12); const v = stage.view, n = D.a[a.a]; let L; try { L = a.im ||= a.few ? (await J('real/p-few.json'))[a.p] : await J(`real/p-${a.p}.json`); } catch { return L = null, wink('照片打不開，等一下再試'); } if (stage.view !== v || el.hidden) return;
  const R = v.book, H = (R?.W || v).hots?.filter(h => h.key === id && h.g.parent) || [], d = v.d || v.hero?.p, h = part && part !== '*' ? H.find(q => q.part === part) : R?.nearH?.key === id && !a.all ? R.nearH : H.sort((p, q) => far(p.g, d, v) - far(q.g, d, v))[0], at = () => { const w = R?.side?.[id.slice(2)], z = WIDE[id]; return z && w?.g ? rectOf(w.g, v.camera, z) : rectOf(h?.g, v.camera, h?.s); }; at.on = () => { const w = R?.side?.[id.slice(2)], z = WIDE[id]; return z && w?.g ? { gs: [w.g], s: z } : h?.g.parent && { gs: scope(h, H), s: h.s }; }; hush();
  if (a.all) { const P = L.map(([w, h, b, , n]) => ({ src: 'data:image/webp;base64,' + b, r: w / h, n, alt: a.t })), one = n => { const g = H.find(q => q.part === n)?.g; beside([P.find(p => p.n === n)], { key: id + n, name: a.t, at: () => rectOf(g, v.camera), car: v.car?.group && (() => rectOf(v.car.group, v.camera, CAR)) }); }; if (part !== '*') return one(part); const c = H.find(q => q.g.userData.under)?.g; return void spread(P, { key: id + part, name: a.t, at: () => rectOf(c, v.camera), pick: i => one(P[i].n) }); }
  beside(L.map(([w, h, b, v], i) => ({ v, src: 'data:image/webp;base64,' + b, r: w / h, alt: `${a.t}${L.length > 1 ? ' ' + (i + 1) : ''}` })), { key: id, name: a.t, at, car: v.car?.group && (() => rectOf(v.car.group, v.camera, CAR)), more: n && { t: full?.en?.(a.a) ? `Read ${nm(a.a)}` : `讀〈${n.t}〉`, go: () => read(a.a, at) }, done: q => { if (!q) paper(.3, 1300, .1); } });
}
const WIDE = { 'x-creek': { x: 6, y: .5, z: 3.4, dz: -.7, only: 1 }, 'x-sea': { x: 6, y: .5, z: 3.4, dz: -.7, only: 1 } }; // 野溪和海邊：整個場景都不擋
const far = (g, d, v) => { const e = g.matrixWorld.elements; return d ? v?.rd ? v.rd.far(e[12], e[14], d.x, d.z) : Math.hypot(e[12] - d.x, e[14] - (d.z ?? 0)) : 0; }, wink = t => { card.textContent = t; card.hidden = false; now = null; clearTimeout(hideT); hideT = setTimeout(hush, 2400); };
const unread = quiet => { if (reading) leaf.close(quiet); };
if (location.search.includes('dev')) window.__bk = { get view() { return view; }, say, read };
