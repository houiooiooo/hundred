// 一千個名字的貓窩：進出、手勢、按鈕，和電腦上「等家的貓」（臺北市動物之家，農業部開放資料直接讀，主編 2026-12-31）。房子和貓在 cat-house.js
import { stage, clamp } from './stage.js';
import { room } from './warm.js';
import { trip } from './fog.js';
import { openSheet, closeSheet, esc, toast } from './app.js';
import { taipei } from './store.js';
import { CatView } from './cat-house.js';

let V, el, on = false, was; const $ = s => el.querySelector(s);
const CSS = '.den-b{position:absolute;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;transition:opacity .3s}.den-b .pill{pointer-events:auto;height:46px;font-weight:600}.den-b.off{opacity:0}.den-b.off .pill{pointer-events:none}.ad p{margin:0 0 12px;line-height:1.7}.ad-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px}.ad-g a{display:block;border-radius:14px;overflow:hidden;background:#fffaf0;color:var(--ink);text-decoration:none;box-shadow:0 1px 8px rgba(60,40,20,.14)}.ad-g i{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;aspect-ratio:1;background:#eadfcb;color:#7d6a4e;font:600 17px/1.4 var(--zh);text-align:center;overflow:hidden}.ad-g i small{font:400 12px/1.5 var(--zh);opacity:.8}.ad-g img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .3s}.ad-g img.ok{opacity:1}.ad-g b{display:block;padding:9px 12px 11px;font:600 14px/1.45 var(--zh)}.ad-f{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.ad-f .pill{box-shadow:none;text-decoration:none}.ad-f .pill:not(.dark){background:#efe7d8}';
// ── 進出（跟 home.js 同一套名字，app.js 才能用同一扇門）──
export async function open(_, hooks, date, quick) {
  if (!el) { css(); el = document.createElement('div'); el.className = 'home'; el.id = 'den'; el.innerHTML = '<div class="den-b"><button class="pill">看等家的貓</button></div>'; document.querySelector('#home').after(el); $('button').onclick = () => tap('pc'); }
  if (!V) V = room(new CatView(), { own: 1 }); await V.make(); if (was === undefined) { was = trip.was('den') ?? null; trip.keep('den', () => on ? V.seed : undefined); }
  on = true; el.hidden = false; const n = V.light(); hooks.tone(n, '#' + V.scene.background.getHexString()); await V.deal(was ?? Math.floor(Math.random() * 1e9)); was = null; V.look(null); Object.assign(V, { az: 0, el: V.elW, zm: 1 }); V.tg.copy(V.tgW); stage.show(V); for (let i = 0; i < 30; i++) { V.tick(.05); V.scene.updateMatrixWorld(true); } if (!quick) { V.zm = 1.5; } return V;
}
let cs = 0; const css = () => { if (cs) return; cs = 1; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };
export const view = () => V, dreaming = () => false, now = () => ({ a: V.azW }), wake = () => { }, show = async () => { };
export function leave() { on = false; clearTimeout(wait); if (el) el.hidden = true; }
export function tap(k) { clearTimeout(wait); if (k.tale) { V.look(k); wait = setTimeout(() => on && V.at === k && tale(k.tale), 950); return; } if (k === 'pc') { V.look('pc'); $('.den-b').classList.add('off'); setTimeout(() => on && adopt(), 520); return; } V.look(k); }
let wait = 0, D = null; // 故事裡的貓：先動一下，再跳小卡寫篇名，點了才翻開；看完還在貓窩（主編 2026-12-31：「點到我的故事的貓則是文章」）
async function tale(id) {
  D = D || await fetch('books/book.json').then(r => r.json()).catch(() => null); const a = D?.a[id]; if (!a || !on) return; const k = await import('./books.js').catch(() => null); await k?.piece?.ready?.(); const e = k?.piece?.en?.(id); if (!on || k?.piece?.off?.(id)) return;
  $('.den-b').classList.add('off'); const b = openSheet(`<div class="ad"><h2>${e ? esc(e.t) : esc(a.t)}</h2>${a.d ? `<p>${esc(e?.d || a.d)}</p>` : ''}<div class="ad-f"><button class="pill dark" data-go>讀這一篇</button></div></div>`, () => { if (on) off(); });
  b.querySelector('[data-go]').onclick = async () => { closeSheet(); try { const t = await import('./tome.js'); if (k?.piece) t.source(k.piece); await t.readPage(id); } catch (e) { console.error(e); toast('這一篇打不開，再按一次'); } };
}
const off = () => { $('.den-b').classList.remove('off'); V.look(null); };
let g0 = null; const ptr = {
  down(e, P) { if (P.size === 2) { const [a, b] = [...P.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: V.zmW }; } else g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }; },
  move(e, P) { if (!g0) return; if (g0.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()]; V.zmW = clamp(g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch, 1, 6); return; } const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly; if (Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 7) g0.mv = 1; if (!g0.mv) return; V.drag(dx, dy); g0.lx = e.clientX; g0.ly = e.clientY; },
  up(e, P) { if (P.size) return; const g = g0; g0 = null; if (!g || g.pinch || g.mv || performance.now() - g.t > 600) return; if (document.querySelector('#sheet').classList.contains('on')) return closeSheet(); const k = V.pick(e.clientX, e.clientY); k ? tap(k) : V.look(null); },
  cancel() { g0 = null; }, wheel(e) { V.zmW = clamp(V.zmW * Math.exp(-e.deltaY * .0012), 1, 6); },
};
export const hand = () => ptr;

// ── 等家的貓 ── 每次打開都重新問官方，不存、不補、讀不到就說讀不到
const API = 'https://data.moa.gov.tw/Service/OpenData/TransService.aspx?UnitId=QcbUEzN6E6DL&IsTransData=1&$top=600&animal_kind=%E8%B2%93&animal_shelter_pkid=49', SITE = 'https://www.pet.gov.tw/AnimalApp/AnnounceMent_Announce.aspx', HOW = 'https://www.tcapo.gov.taipei/cp.aspx?n=191BFCF7B68FA59A', MAP = 'https://www.meetpets.org.tw/pets/cat'; // MAP：台灣認養地圖，只放一個門，不拿他們的照片和文字
const en = () => self.bwLang?.get() === 'en', HUE = { 黑: 'black', 白: 'white', 黃: 'orange', 橘: 'orange', 灰: 'grey', 虎斑: 'tabby', 三花: 'calico', 玳瑁: 'tortoiseshell', 棕: 'brown', 咖啡: 'brown', 藍: 'blue', 花: 'mixed', 米: 'cream' }, hue = s => { const L = []; for (let q = String(s || '').replace(/色/g, ''); q;) { const k = Object.keys(HUE).find(k => q.startsWith(k)); if (!k) return ''; L.push(HUE[k]); q = q.slice(k.length); } const o = L.join(L.includes('tabby') ? ' ' : ' and '); return o && o[0].toUpperCase() + o.slice(1); };
const AGE = { CHILD: ['幼貓', 'kitten'], ADULT: ['成貓', 'adult'] }, SEX = { M: ['公', 'male'], F: ['母', 'female'] }, b64 = s => encodeURIComponent(btoa(s));
export const pageOf = q => { const id = String(q.animal_subid || ''); return /^[A-Z0-9]{6,20}$/i.test(id) ? `https://www.pet.gov.tw/AnimalApp/AnnounceSingle.aspx?PageType=Adopt&AcNum=${b64(id)}&UT=${b64(/^[A-Z]+/.exec(id)?.[0] || 'VAAAG')}` : SITE; }; // 牠自己的那一頁
export const open_ = (L, today) => L.filter(q => q.animal_kind === '貓' && +q.animal_shelter_pkid === 49 && q.animal_status === 'OPEN' && String(q.animal_opendate || '').slice(0, 10).replace(/\//g, '-') <= today); // 還在等飼主來找的，不列
async function ask() { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(API, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw 0; const L = await r.json(); if (!Array.isArray(L)) throw 0; const d = taipei(), today = [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-'), out = open_(L, today); if (!out.length) throw 0; for (let i = out.length; i-- > 1;) { const j = Math.floor(Math.random() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; } return out; } finally { clearTimeout(t); } }
// 照片還沒來、來不了的時候，格子裡寫花色和年紀，不留破圖（主編 2026-12-31：「想辦法解決」）
export const card = q => { const hu = en() ? hue(q.animal_colour) : String(q.animal_colour || '').trim(), ag = AGE[q.animal_age]?.[+en()] || ''; const u = String(q.album_file || ''), ok = /^https:\/\/([\w-]+\.)*gov\.tw\/[^\s"'<>]+$/i.test(u); return `<a href="${esc(pageOf(q))}" target="_blank" rel="noopener noreferrer"><i>${esc(hu)}${ag ? `<span>${esc(ag)}</span>` : ''}<small>照片在牠的認養頁</small>${ok ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</i><b>${esc([hu, SEX[q.animal_sex]?.[+en()], ag].filter(Boolean).join(en() ? ', ' : '・'))}</b></a>`; };
export const foot = '<div class="ad-f"><a class="pill dark" href="' + SITE + '" target="_blank" rel="noopener noreferrer">官方認養網站</a><a class="pill" href="' + HOW + '" target="_blank" rel="noopener noreferrer">怎麼認養</a><a class="pill" href="' + MAP + '" target="_blank" rel="noopener noreferrer">台灣認養地圖</a></div><p class="note">資料：農業部動物認領養開放資料，直接讀取</p>';
export const list = (L, n) => `<div class="ad"><h2>等家的貓</h2><p><span>臺北市動物之家現在開放認養的貓。</span><br><span>點一隻，看牠在官方網站的那一頁。</span></p><div class="ad-g">${L.slice(0, n).map(card).join('')}</div>${L.length > n ? '<div class="ad-f"><button class="pill" data-more>再看一些</button></div>' : ''}${foot}</div>`;
export const none = `<div class="ad"><h2>等家的貓</h2><p>這裡現在讀不到官方的資料。牠們的照片和近況都在官方網站上。</p>${foot}</div>`;
let turn = 0; export function flat() { css(); return adopt(1); } // 沒開 3D 的電腦進不了屋子，還是看得到等家的貓
async function adopt(f) {
  const me = ++turn, live = () => me === turn && (on || f), back = () => { turn++; if (on) off(); }; openSheet('<div class="ad"><h2>等家的貓</h2><p>正在問臺北市動物之家…</p></div>', back);
  const fix = b => b.querySelectorAll('.ad-g img').forEach(m => { m.onload = () => m.classList.add('ok'); m.onerror = () => m.remove(); if (m.complete) m.naturalWidth ? m.onload() : m.onerror(); }), draw = (L, n) => { const b = openSheet(list(L, n), back); fix(b); const m = b.querySelector('[data-more]'); if (m) m.onclick = () => { const s = document.querySelector('#sheet'), y = s.scrollTop; draw(L, n + 24); s.scrollTop = y; }; };
  try { const L = await ask(); if (live()) draw(L, 24); } catch { if (live()) openSheet(none, back); }
}
addEventListener('pointercancel', () => { if (on) ptr.cancel(); });
