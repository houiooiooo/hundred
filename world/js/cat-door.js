// 一千個名字的貓窩：進出、手勢、按鈕，和電腦上「等家的貓」（臺北市動物之家，農業部開放資料直接讀，主編 2026-12-31）。房子和貓在 cat-house.js
import { stage, clamp } from './stage.js';
import { room } from './warm.js';
import { trip } from './fog.js';
import { openSheet, closeSheet, esc } from './app.js';
import { ask, SITE, HOW, MAP, en, color, age, sex, say, pageOf, days, longest, met, near, sure } from './adopt.js';
import { like } from './cat-kin.js';
import { CatView } from './cat-house.js';

let V, el, on = false, was; const $ = s => el.querySelector(s);
const CSS = '.den-b{position:absolute;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;justify-content:center;pointer-events:none;transition:opacity .3s}.den-b .pill{pointer-events:auto;height:46px;font-weight:600}.den-b.off{opacity:0}.den-b.off .pill{pointer-events:none}.ad p{margin:0 0 12px;line-height:1.7}.ad-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px}.ad-g a{display:block;border-radius:14px;overflow:hidden;background:#fffaf0;color:var(--ink);text-decoration:none;box-shadow:0 1px 8px rgba(60,40,20,.14)}.ad-g i{position:relative;display:flex;flex-direction:column;justify-content:center;align-items:center;gap:4px;aspect-ratio:1;background:#eadfcb;color:#7d6a4e;font:600 17px/1.4 var(--zh);text-align:center;overflow:hidden}.ad-g i small{font:400 12px/1.5 var(--zh);opacity:.8}.ad-g img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;display:block;opacity:0;transition:opacity .3s}.ad-g img.ok{opacity:1}.ad-g b{display:block;padding:9px 12px 11px;font:600 14px/1.45 var(--zh)}.ad.ad-f{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.ad-f .pill{box-shadow:none;text-decoration:none}.ad-f .pill:not(.dark){background:#efe7d8}';
// ── 進出（跟 home.js 同一套名字，app.js 才能用同一扇門）──
export async function open(_, hooks, date, quick) {
  if (!el) { css(); el = document.createElement('div'); el.className = 'home'; el.id = 'den'; el.innerHTML = '<div class="den-b"><button class="pill">看等家的貓</button></div>'; document.querySelector('#home').after(el); $('button').onclick = () => tap('pc'); }
  if (!V) V = room(new CatView(), { own: 1 }); await V.make(); if (was === undefined) { was = trip.was('den') ?? null; trip.keep('den', () => on ? V.seed : undefined); }
  on = true; el.hidden = false; const n = V.light(); hooks.tone(n, '#' + V.scene.background.getHexString()); const seed = was ?? Math.floor(Math.random() * 1e9); was = null; await V.deal(seed, await homes(seed)); V.look(null); Object.assign(V, { az: 0, el: V.elW, zm: 1 }); V.tg.copy(V.tgW); stage.show(V); for (let i = 0; i < 30; i++) { V.tick(.05); V.scene.updateMatrixWorld(true); } if (!quick) { V.zm = 1.5; } return V;
}
let cs = 0; const css = () => { if (cs) return; cs = 1; const s = document.createElement('style'); s.textContent = CSS; document.head.append(s); };
export const view = () => V, dreaming = () => false, now = () => ({ a: V.azW }), wake = () => { }, show = async () => { };
export function leave() { on = false; clearTimeout(wait); if (el) el.hidden = true; }
// 等家的貓住進來：照當天的名單，等最久的那一隻一定在；三秒內問不到就先不放（主編 2026-12-31：「點他們就有資訊可以去」）
async function homes(seed) { pair = new Map(); used = new Set(); const L = await Promise.race([ask('貓').catch(() => null), new Promise(r => setTimeout(r, 3000))]); if (!L) return {}; const top = longest(L), S = L.map((q, i) => [q, Math.sin(seed * .001 + i * 12.9898 + String(q.animal_subid).charCodeAt(9)) * 43758.5 % 1]).sort((a, b) => a[1] - b[1]).map(q => q[0]).filter(q => q !== top && like(q)), pick = [], hu = new Set(); for (const q of S) { if (pick.length >= (Math.min(innerWidth, innerHeight) < 700 ? 2 : 3)) break; if (hu.has(q.animal_colour)) continue; hu.add(q.animal_colour); pick.push(q); } const all = [...(top && like(top) ? [top] : []), ...pick]; used = new Set(all.map(q => String(q.animal_subid))); return { homes: all.map(q => ({ id: q.animal_subid, o: like(q), home: q, top: q === top })), gone: met('貓', L, all).length > 0 }; }
const say_ = (h, p, btn = '', stay) => { $('.den-b').classList.add('off'); return openSheet(`<div class="ad"><h2>${esc(h)}</h2>${p ? `<p>${esc(p)}</p>` : ''}${btn ? `<div class="ad-f">${btn}</div>` : ''}</div>`, () => { if (on) stay ? $('.den-b').classList.remove('off') : off(); }); }, link = (u, t, dark) => `<a class="pill${dark ? ' dark' : ''}" href="${esc(u)}" target="_blank" rel="noopener noreferrer">${esc(t)}</a>`;
const LATE = () => ask('貓').then(L => L, () => null), soon = ms => new Promise(r => setTimeout(r, ms, null));
// 點哪一隻都到得了一隻真的在等家的貓；讀不到名單（裏世界一定讀不到）就給幫助頁面（主編 2027-01-01：「所有貓咪狗狗點下去都能連結到一隻狗狗貓貓或是幫助頁面，不用放我的作品沒關係」）
let pair = new Map(), used = new Set(); const RX = [[/^黑色?$/, o => o.fur === '黑' && !o.p && !o.w], [/三花/, o => o.two], [/玳瑁|黑[黃橘]|[黃橘]黑/, o => o.p === 'tortie'], [/黑.*白|白.*黑/, o => o.fur === '黑'], [/^[黃橘米]/, o => /橘|奶油/.test(o.fur)], [/^白/, o => o.fur === '白'], [/^虎斑/, o => o.p && o.p !== 'point'], [/[灰藍]/, o => o.fur === '藍']], hue_ = o => RX.find(([, f]) => o && f(o))?.[0]; // 場景裡的花色 → 名單上找什麼花色
async function other(k, rx) { const L = await Promise.race([LATE(), soon(3000)]); if (!L) return null; if (!pair.has(k)) pair.set(k, near(L, rx, used)); return pair.get(k); } // 同一趟點同一隻，是同一隻
const help = z => link(SITE, z ? 'Official adoption site' : '官方認養網站', 1) + link(HOW, z ? 'How to adopt' : '怎麼認養') + link(MAP + 'cat', z ? 'Taiwan adoption map' : '台灣認養地圖'), since = q => days(q) ? en() ? `, waiting ${days(q).toLocaleString('en')} days` : `，等了 ${days(q).toLocaleString('en')} 天` : '';
async function lives(k, h, rx, still) { const w = wait, q = await other(k, rx), stay = !!k.shy || V.at === 'two'; if (!on || w !== wait || !still()) return; const z = en(); // 住在這裡的：說清楚等家的是另一隻
  q ? say_(h, z ? `Another cat is waiting for a home: ${say(q).toLowerCase()}${since(q)}.` : `等家的是另一隻：${say(q)}${since(q)}。`, link(pageOf(q), z ? 'Its adoption page' : '去牠的認養頁', 1), stay) : say_(h, z ? 'The cats waiting for a home are on these sites.' : '等家的貓在這些網站上。', help(z), stay); }
async function tip(k, rx, h, p, more = '') { const w = wait, q = await other(k, rx); if (!on || w !== wait) return; const z = en(); say_(h, p, more + (q ? link(pageOf(q), z ? 'Meet a cat waiting for a home' : '看一隻等家的貓', !more) : help(z))); } // 小知識照舊，底下多一隻等家的
function meet(k) { const q = k.home, z = en(), go = link(pageOf(q), z ? 'Its adoption page' : '去牠的認養頁', 1) + (sure(q) ? '' : link(SITE, z ? 'Official adoption site' : '官方認養網站')); if (k.top && days(q)) return say_(z ? `Waiting for ${days(q).toLocaleString('en')} days` : `等了 ${days(q).toLocaleString('en')} 天`, '', go); say_(say(q), z ? 'Drawn from its colour only. Its own photo is on the adoption page.' : '這隻只照花色做，牠自己的照片在認養頁。', go); }
const TIP = 'https://www.tcapo.gov.taipei/News_Content.aspx?n=10457D24D71EC09E&sms=87415A8B9CE81B16&s=88342907A4A37AC3'; // 剪耳「公左母右」：臺北市動物保護處
export function tap(k) { clearTimeout(wait); const later = (f, ms = 950, me = k) => { V.look(k); wait = setTimeout(() => on && V.at === me && f(), ms); };
  if (k.ear) { const c = k.ear; V.look(c); wait = setTimeout(() => on && (en() ? tip(c, hue_(c.o), 'A clipped ear means it has been neutered.', 'Males on the left, females on the right.', link(TIP, 'Taipei City Animal Protection Office')) : tip(c, hue_(c.o), '剪掉一角的耳朵，是絕育過的記號。', '公的剪左耳，母的剪右耳。', link(TIP, '臺北市動物保護處'))), 500); return; }
  if (k === 'gone') return void tip('gone', null, en() ? 'No longer on the list' : '牠不在名單上了', ''); if (k.home) return later(() => meet(k));
  if (k === 'pc') { V.look('pc'); $('.den-b').classList.add('off'); setTimeout(() => on && adopt(), 520); return; }
  if (k === 'ju' || k === 'mi') return later(() => lives(k, en() ? 'This one has a home' : '這隻有家了', k === 'ju' ? /^[黃橘]/ : /^黑色?$/, () => V.at === 'two'), 2300, 'two'); // 先讓牠們動一下
  later(() => lives(k, k.shy ? en() ? 'This one is shy' : '牠怕生' : en() ? 'This one lives here' : '這隻住在這裡', hue_(k.o), () => V.at === k)); }
let wait = 0;
const off = () => { $('.den-b').classList.remove('off'); V.look(null); };
let g0 = null; const ptr = {
  down(e, P) { V.stir(); if (P.size === 2) { const [a, b] = [...P.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: V.zmW }; } else g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }; },
  move(e, P) { if (!g0) return; if (g0.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()]; V.zmW = clamp(g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch, 1, 6); return; } const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly; if (Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 7) g0.mv = 1; if (!g0.mv) return; V.drag(dx, dy); g0.lx = e.clientX; g0.ly = e.clientY; },
  up(e, P) { if (P.size) return; const g = g0; g0 = null; if (!g || g.pinch || g.mv || performance.now() - g.t > 600) return; if (document.querySelector('#sheet').classList.contains('on')) return closeSheet(); const k = V.pick(e.clientX, e.clientY); k ? tap(k) : V.look(null); },
  cancel() { g0 = null; }, wheel(e) { V.stir(); V.zmW = clamp(V.zmW * Math.exp(-e.deltaY * .0012), 1, 6); },
};
export const hand = () => ptr;

// ── 等家的貓 ── 每次打開都重新問官方，不存、不補、讀不到就說讀不到
// 照片還沒來、來不了的時候，格子裡寫花色和年紀，不留破圖（主編 2026-12-31：「想辦法解決」）
export { pageOf } from './adopt.js'; // 廣場（plaza-door.js）從這裡拿
export { near } from './adopt.js';
export { sure } from './adopt.js';
export const card = q => { const hu = color(q), ag = age(q); const u = String(q.album_file || ''), ok = /^https:\/\/([\w-]+\.)*gov\.tw\/[^\s"'<>]+$/i.test(u); return `<a href="${esc(pageOf(q))}" target="_blank" rel="noopener noreferrer"><i>${esc(hu)}${ag ? `<span>${esc(ag)}</span>` : ''}<small>照片在牠的認養頁</small>${ok ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</i><b>${esc([hu, sex(q), ag].filter(Boolean).join(en() ? ', ' : '・'))}</b></a>`; };
export const foot = '<div class="ad-f"><a class="pill dark" href="' + SITE + '" target="_blank" rel="noopener noreferrer">官方認養網站</a><a class="pill" href="' + HOW + '" target="_blank" rel="noopener noreferrer">怎麼認養</a><a class="pill" href="' + MAP + 'cat" target="_blank" rel="noopener noreferrer">台灣認養地圖</a></div><p class="note">資料：農業部動物認領養開放資料，直接讀取</p>';
export const list = (L, n) => `<div class="ad"><h2>等家的貓</h2><p><span>臺北市動物之家現在開放認養的貓。</span><br><span>點一隻，看牠在官方網站的那一頁。</span></p><div class="ad-g">${L.slice(0, n).map(card).join('')}</div>${L.length > n ? '<div class="ad-f"><button class="pill" data-more>再看一些</button></div>' : ''}${foot}</div>`;
export const none = `<div class="ad"><h2>等家的貓</h2><p>這裡現在讀不到官方的資料。牠們的照片和近況都在官方網站上。</p>${foot}</div>`;
let turn = 0; export function flat() { css(); return adopt(1); } // 沒開 3D 的電腦進不了屋子，還是看得到等家的貓
async function adopt(f) {
  const me = ++turn, live = () => me === turn && (on || f), back = () => { turn++; if (on) off(); }; openSheet('<div class="ad"><h2>等家的貓</h2><p>正在問臺北市動物之家…</p></div>', back);
  const fix = b => b.querySelectorAll('.ad-g img').forEach(m => { m.onload = () => m.classList.add('ok'); m.onerror = () => m.remove(); if (m.complete) m.naturalWidth ? m.onload() : m.onerror(); }), draw = (L, n) => { const b = openSheet(list(L, n), back); fix(b); const m = b.querySelector('[data-more]'); if (m) m.onclick = () => { const s = document.querySelector('#sheet'), y = s.scrollTop; draw(L, n + 24); s.scrollTop = y; }; };
  try { const L = await ask('貓'); if (live()) draw(L, 24); } catch { if (live()) openSheet(none, back); }
}
addEventListener('pointercancel', () => { if (on) ptr.cancel(); });
