// 百千的書：書櫃裡的一本，點進去是一個世界。沒有順序，愛去哪就去哪；去碰了什麼，才看得到那一句，想讀再點篇名。說明看 book/README.md
import { stage } from './stage.js';
import { nowHour } from './taipei.js';
import { tick, paper } from './feel.js';
import { handlers, esc } from './app.js';
import * as fog from './fog.js';
import { soak, breath, settled } from './warm.js';
import { PICS } from './real.js';
import { meet } from './met.js';
import { beside, spread, rectOf, CAR, close as putAway, open_, leaf } from './aside.js';

const HOME = '<svg viewBox="0 0 24 24"><path d="M4 11.500 12 4.500l8 7"/><path d="M6.500 9.500V19h11V9.500"/><path d="M10.200 19v-5h3.600v5"/></svg>', X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', ALL = '<svg viewBox="0 0 24 24"><path d="M9 4H4v5M15 4h5v5M9 20H4v-5M15 20h5v-5"/></svg>', NEAR = '<svg viewBox="0 0 24 24"><path d="M4 9h5V4M20 9h-5V4M4 15h5v5M20 15h-5v5"/></svg>', J = u => fetch(u).then(r => { if (!r.ok) throw 0; return r.json(); });
let el, card, D, view, app, shutCb, shelf, goHome = null, now = null, hideT, slow = 0, last = 0, raf = 0;
// ── 遇見過的（met.js）：一頁是一篇，或一樣真的發生過的；同一篇的場景和角色算同一頁 ──
const pageOf = k => { const q = PICS[k]; return q?.w && q.a ? q.a : D?.w[k]?.[0]; }, HOUR = { late: 1, latehome: 1 }; // HOUR：是時間，不是一個地方，沒有自己的頁
const hotOf = k => { const v = stage.view, R = v?.book, d = v?.d || v?.hero?.p; if (R?.nearH?.key === k) return R.nearH; return ((R?.W || v)?.hots || []).filter(h => h.key === k && h.g.parent).sort((p, q) => far(p.g, d, v) - far(q.g, d, v))[0]; };
function met(k, h, n = 0) { const id = k && !HOUR[k] && pageOf(k), v = stage.view; if (!id || !v) return; if (meet(id, k, h || hotOf(k)) === false && n < 20) setTimeout(() => { if (stage.view === v) met(k, h, n + 1); }, 250); } // 只有點過的才算遇見：點它，或點它的名字（主編 2026-12-26「只有點過的才算遇見」）。當下就拍，文章還沒浮出來；剛冒出來還沒長好的，等牠長好
export async function pages() { D = D || await J('books/book.json'); real(); const o = new Map(); for (const k in D.w) { const id = pageOf(k), a = D.a[id]; if (!a || HOUR[k] || REST[id] || o.has(id)) continue; o.set(id, { id, name: a.p && !a.w ? a.t : `〈${a.t}〉` }); } return [...o.values()]; }
const real = () => { for (const k in PICS) { D.w[k] = [k, []]; D.a[k] = PICS[k]; } };
const css = new Promise(r => { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'css/book.css'; l.onload = l.onerror = r; document.head.append(l); }), sharp = n => stage.r.setPixelRatio(Math.min(devicePixelRatio || 1, n)); // 場景不用太細，省電；離開書就還原

export async function open(root, from, onShut, go) { // go：小冊點的那一頁 { k, s, w }，直接到牠旁邊
  shutCb = onShut; shelf = root; make(); el.className = 'bq'; const calm = matchMedia('(prefers-reduced-motion:reduce)').matches, bk = root.querySelector('.bk'), [d, m] = await Promise.all([D || J('books/book.json'), import('./land.js').then(async m => { await m.ready(); return m; }), css]); D = d; app.classList.add('walk'); el.hidden = false; el.classList.add('dark');
  if (from && !calm) { const r = from.getBoundingClientRect(); bk.style.transformOrigin = `${r.left + r.width / 2}px ${r.top + r.height / 2}px`; bk.animate([{ transform: 'none', opacity: 1 }, { transform: 'scale(5)', opacity: 0 }], { duration: 560, easing: 'cubic-bezier(.5,0,.3,1)' }); await new Promise(r => setTimeout(r, 540)); } bk.style.visibility = 'hidden'; await document.fonts?.load('600 40px "Noto Serif TC"', '有間鎖店豆腐乳之戀故障便利商店').catch(() => { });
  try { // 查理先在書頁上開，整個世界讀完、每樣東西都先畫過一次，才進去
    const md = m.mood(), up = fog.show('page', { soft: 1, bg: hue(md), night: md.dark ? 1 : 0 }); await up; stage.show(null); stage.hold = true; sharp(2); dress(md); fog.at(.1); await breath(); view = await m.Land.grow({ word: say, near, ground: () => { }, drag: () => { }, wide }, { md, ...(go && { need: go.s ? [go.s] : [], call: go.w ? [go.w] : [] }) }, breath); if (go) await view.visit(go); fog.at(.6); view.resize(stage.w, stage.h); view.tick(.01); await soak(view.scene, view.camera, k => fog.at(.6 + .35 * k)); view.paint(stage.r); await settled(); fog.at(1);
  } catch (e) { stage.hold = false; fog.lift(); shut(); throw e; }
  handlers.books = { down: (e, P) => view?.down(e, P), move: (e, P) => view?.move(e, P), up: (e, P) => view?.up_(e, P), wheel: e => view?.wheel(e) }; stage.show(view); slow = 0; last = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(watch); stage.hold = false; el.classList.remove('dark'); fog.lift();
}
function make() {
  if (el) return; app = document.getElementById('app'); el = document.createElement('div'); el.className = 'bq'; el.hidden = true; el.innerHTML = `<button class="ic bq-x" aria-label="放回書櫃">${X}</button><button class="ic bq-m" aria-label="看整個世界">${ALL}</button><button class="ic bq-h1" aria-label="回家">${HOME}</button><button class="bq-n" hidden></button>`; app.append(el); card = el.querySelector('.bq-n'); app.addEventListener('scroll', e => { if (e.target === app) app.scrollTop = 0; }); // 整個畫面本來就不捲：翻開文章時被核心推上去 40 點，馬上放回來
  el.querySelector('.bq-x').onclick = shut; el.querySelector('.bq-m').onclick = () => { tick(); hush(); view?.overview(); }; el.querySelector('.bq-h1').onclick = () => { tick(); goHome?.(); }; card.onclick = () => { const k = [last_, nearK].find(k => D?.w[k]?.[0] === now); if (k) met(k); read(now); }; stage.canvas.addEventListener('contextmenu', e => { if (!el.hidden) e.preventDefault(); });
  addEventListener('keydown', e => { if (el.hidden || e.key !== 'Escape') return; if (el.className === 'bq') shut(); });
}
function shut() { if (!el || el.hidden) return; unread(true); nearK = null; hush(); delete handlers.books; cancelAnimationFrame(raf); stage.show(null); view?.free(); view = null; sharp(2.5); el.hidden = true; if (onRoad) { el.className = 'bq road'; el.style.removeProperty('--sky'); } app.classList.remove('walk'); const bk = shelf.querySelector('.bk'); bk.style.visibility = ''; bk.animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260 }); paper(.4, 1300, .1); shutCb?.(); }
export const leave = shut; // 從小冊點篇名：不用進世界，文章就浮在本子旁邊
export async function readPage(id) { D = D || await J('books/book.json'); real(); const a = D.a[id]; let h = a.h, u; if (a.p) { const L = a.few ? (await J('real/p-few.json'))[a.p] : await J(`real/p-${a.p}.json`); h = L.map(([w, h, b]) => `<img alt="" style="aspect-ratio:${w}/${h}" src="data:image/webp;base64,${b}">`).join(''); } else if (full) { const ex = await Promise.race([full(id).catch(() => null), new Promise(r => setTimeout(r, 2500))]); if (ex?.h) { h = ex.h; u = ex.u; } } tick(); paper(.4, 2000, .12); await css; leaf.open(`<article><h1>${esc(a.t)}</h1>${a.d ? `<time>${esc(a.d)}</time>` : ''}${h}${u ? `<p class="bq-w"><a href="${u}" target="_blank" rel="noopener">在網站上看</a></p>` : ''}</article>`, { cls: 'bq-r', name: a.t, at: () => null, done: q => { if (!q) paper(.3, 1300, .1); } }); }

// ── 首頁道路：右下角的篇名，和過橋以後的島 ──
const wide = w => { const b = el.querySelector('.bq-m'); b.innerHTML = w ? NEAR : ALL; b.setAttribute('aria-label', w ? '回到貓身邊' : '看整個世界'); };
let full = null; export const source = f => { full = f; }; // 公開版：全文（連照片）直接讀網站上的
const REST = { 'bairi-03': 1 }; // 場景收起來的那篇，書頁上的句子也不抽（land-places.js 的 rest）
let onRoad = false; export async function road() { make(); onRoad = true; D = D || await J('books/book.json'); real(); await css; if (el.hidden) { el.className = 'bq road'; el.hidden = false; } return { near, say, hush, text: () => { const L = Object.values(D.w).filter(([id]) => !REST[id]).flatMap(([id, t]) => t.filter(q => [...q].length < 31).map(t => ({ id, t }))), one = a => a[Math.floor(Math.random() * a.length)], a = one(L), rest = L.filter(q => q.t !== a.t), same = rest.filter(q => q.id === a.id); return [a.t, one(same.length ? same : rest).t]; } }; }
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
function title(k, ms) { const w = D.w[k]; if (!w) return; const id = w[0]; clearTimeout(hideT); if (ms) hideT = setTimeout(hush, ms); if (now === id && !card.hidden) return; now = id; card.toggleAttribute('data-ui', !!D.a[id].p && !D.a[id].w); /* 照片的名字有英文，篇名沒有 */ card.textContent = D.a[id].p && !D.a[id].w ? D.a[id].t : `〈${D.a[id].t}〉`; card.hidden = false; if (inHome) perch(); else card.style.cssText = ''; card.getAnimations?.().forEach(a => a.cancel()); card.animate([{ transform: 'translateY(8px)', opacity: 0 }, { transform: 'none', opacity: 1 }], { duration: 260, easing: 'cubic-bezier(.2,.8,.3,1)' }); }
const perch = () => { const p = document.querySelector('.h-panel')?.getBoundingClientRect(), a = app.getBoundingClientRect(); if (!p?.width) return; const side = p.width < a.width * .8; card.style.cssText = side ? `right:${(p.left > a.left + a.width / 2 ? a.right - p.left : 0) + 18}px;bottom:18px` : `right:14px;bottom:${(a.bottom - p.top + 1).toFixed(0)}px`; }; // 家裡：站在下面那張清單的上緣，不要壓到字
// 深夜（主編 2026-12-26）：十一點到清晨五點，旁邊沒有別的東西的時候，右下角是〈After Podcast〉；在家裡是〈於〉
let inHome = false; const late = () => { if (!el || el.hidden || view || !D) return null; const h = inHome ? nowHour() : stage.view?.hour ?? nowHour(), n = ((h % 24) + 24) % 24; return n >= 23 || n < 5 ? inHome ? 'latehome' : 'late' : null; };
const gone = () => { const b = late(); if (b) return title(b); now = null; if (card) card.hidden = true; }; let nearK = null, held = 0; setInterval(() => { if (!held && !nearK && !reading && onRoad) gone(); }, 15e3);
let last_ = null; function say(k, h) { /* h：手指點到的那一樣；自己報名字的（放牠下車）沒有 h，不算遇見 */ const m = /^(x-[a-z]+)([#>])(.+)$/.exec(k || ''); if (h) met(m ? m[1] : k, h); if (m) { last_ = m[1]; return m[2] === '>' ? void doors[m[3]]?.() : void look(D.a[m[1]], m[1], m[3]).then(() => { if (open_()) { held = 1; title(m[1], 6500); } }); } if (!D.w[k]) return hush(); tick(); held = 1; last_ = k; title(k, 6500); } // 碰到的，停久一點
function near(k) { nearK = k; if (k) last_ = k; if (held) return; k ? title(k) : gone(); }
function hush() { clearTimeout(hideT); held = 0; view?.mute(); nearK ? title(nearK) : gone(); }
let reading = false;
function spot(id) { // 那篇的場景或角色現在在畫面哪裡：剛才走近、碰到的那一樣，不然找最近的；找不到就看貓和查理
  const v = stage.view; if (!v) return null; const R = v.book, d = v.d || v.hero?.p, hero = v.hero ? { g: v.hero.g } : { g: v.car?.group, s: CAR }, ok = h => h?.g?.parent && D.w[h.key]?.[0] === id, L = (R?.W || v).hots?.filter(ok) || [], h = ok(R?.nearH) ? R.nearH : L.sort((p, q) => (q.key === last_) - (p.key === last_) || far(p.g, d, v) - far(q.g, d, v))[0]; return () => (h?.g.parent && rectOf(h.g, v.camera, h.s)) || rectOf(hero.g, v.camera, hero.s);
}
async function read(id, from) {
  const a = D.a[id]; if (!a) return; if (a.p) return look(a, id); tick(); paper(.4, 2000, .12); const r0 = inHome && card.getBoundingClientRect(), at = from || (r0 ? () => r0 : spot(id)), v0 = stage.view; if (v0?.d?.stop) { v0.finger = v0.keys = null; v0.d.stop(); } /* 開到一半點下去：查理停下來，才不會開走 */ hush(); const m = id.match(/^(reportage-2026)-0*(\d+)$/); let h = a.h, live = false, ex = null; if (full) { ex = await Promise.race([full(id).catch(() => null), new Promise(r => setTimeout(r, 2500))]); if (ex?.h) h = ex.h; } else if (m) try { h = (await J(`books/${m[1]}.json`)).p[m[2] - 1].h; live = true; } catch { } if (stage.view !== v0 || el.hidden) return; reading = true; const rd = leaf.open(`<article><h1>${esc(a.t)}</h1>${a.d ? `<time>${esc(a.d)}</time>` : ''}${h}${ex?.u ? `<p class="bq-w"><a href="${ex.u}" target="_blank" rel="noopener">在網站上看</a></p>` : ''}</article>`, { cls: 'bq-r', name: a.t, at, done: q => { reading = false; if (!q) paper(.3, 1300, .1); } });
  const I = live ? rd.querySelectorAll('img[data-i]') : []; if (I.length) { const o = await J(`books/${m[1]}-img.json`).catch(() => null); if (o) I.forEach(q => { if (o[q.dataset.i]) q.src = 'data:image/webp;base64,' + o[q.dataset.i]; }); }
}
// 真的發生過的那幾樣：照片浮在那樣東西旁邊，場景照樣看得到、照樣在動（aside.js）；好幾張就左右滑；書裡本來就有那篇的，下面可以接過去讀。照片點開才讀
const doors = { button: () => { const id = D.w.button?.[0]; tick(); paper(.4, 2000, .12); hush(); import('./land-poem.js').then(m => m.visit('button', { title: D.a[id]?.t, read: () => read(id, () => null) })).catch(() => { }); } }; // 點了會走進另一個地方的（鈕扣布偶 → 那間教室）
async function look(a, id, part = a.all ? '*' : '') { // part：只看其中一樣（玩具安全區的一隻）；* 是一次全部
  if (open_() === id + part) return putAway(); tick(); paper(.4, 2000, .12); const v = stage.view, n = D.a[a.a]; let L; try { L = a.im ||= a.few ? (await J('real/p-few.json'))[a.p] : await J(`real/p-${a.p}.json`); } catch { return L = null, wink('照片打不開，等一下再試'); } if (stage.view !== v || el.hidden) return;
  const R = v.book, H = (R?.W || v).hots?.filter(h => h.key === id && h.g.parent) || [], d = v.d || v.hero?.p, h = part && part !== '*' ? H.find(q => q.part === part) : R?.nearH?.key === id && !a.all ? R.nearH : H.sort((p, q) => far(p.g, d, v) - far(q.g, d, v))[0], at = () => { const w = R?.side?.[id.slice(2)], z = WIDE[id]; return z && w?.g ? rectOf(w.g, v.camera, z) : rectOf(h?.g, v.camera, h?.s); }; hush();
  if (a.all) { const P = L.map(([w, h, b, , n]) => ({ src: 'data:image/webp;base64,' + b, r: w / h, n, alt: a.t })), one = n => { const g = H.find(q => q.part === n)?.g; beside([P.find(p => p.n === n)], { key: id + n, name: a.t, at: () => rectOf(g, v.camera), car: v.car?.group && (() => rectOf(v.car.group, v.camera, CAR)) }); }; if (part !== '*') return one(part); const c = H.find(q => q.g.userData.under)?.g; return void spread(P, { key: id + part, name: a.t, at: () => rectOf(c, v.camera), pick: i => one(P[i].n) }); }
  beside(L.map(([w, h, b, v], i) => ({ v, src: 'data:image/webp;base64,' + b, r: w / h, alt: `${a.t}${L.length > 1 ? ' ' + (i + 1) : ''}` })), { key: id, name: a.t, at, car: v.car?.group && (() => rectOf(v.car.group, v.camera, CAR)), more: n && { t: `讀〈${n.t}〉`, go: () => read(a.a, at) }, done: q => { if (!q) paper(.3, 1300, .1); } });
}
const WIDE = { 'x-creek': { x: 6, y: .5, z: 3.4, dz: -.7, only: 1 }, 'x-sea': { x: 6, y: .5, z: 3.4, dz: -.7, only: 1 } }; // 野溪和海邊：整個場景都不擋
const far = (g, d, v) => { const e = g.matrixWorld.elements; return d ? Math.hypot(e[12] - d.x, e[14] - (d.z ?? 0)) : 0; }, wink = t => { card.textContent = t; card.hidden = false; now = null; clearTimeout(hideT); hideT = setTimeout(hush, 2400); };
const unread = quiet => { if (reading) leaf.close(quiet); };
if (location.search.includes('dev')) window.__bk = { get view() { return view; }, say, read };
