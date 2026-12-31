// 丸之屋廣場：進出、手勢、小卡、公布欄（等家的狗，農業部開放資料直接讀）、捐款箱（主編 2026-12-31：「一樣可以連結讓狗狗被認養」「四間都放」「設計一些機制讓人理解相關資訊與議題但別說教」「把字都拿掉」「還是美感先行好嗎」：場景裡沒有字，點了才有小卡）。地方和狗在 plaza.js
import { stage, clamp } from './stage.js';
import { room } from './warm.js';
import { openSheet, closeSheet, esc, toast } from './app.js';
import { taipei } from './store.js';
import { PlazaView, drawBoard, Pal } from './plaza.js';
import { coatOf } from './dog-body.js';
import { pageOf } from './cat-door.js';

let V, el, on = false, wait = 0; const $ = s => el.querySelector(s), en = () => self.bwLang?.get() === 'en';
const CSS = '.pz-b{position:absolute;left:0;right:0;bottom:calc(84px + env(safe-area-inset-bottom));display:flex;justify-content:center;gap:10px;pointer-events:none;transition:opacity .3s}.pz-b .pill{pointer-events:auto;width:48px;height:48px;padding:0;display:grid;place-items:center;border-radius:50%}.pz-b.off{opacity:0}.pz-b.off .pill{pointer-events:none}.pz p{margin:0 0 12px;line-height:1.7}.pz h2 small{font:500 14px/1.5 var(--zh);opacity:.65;margin-left:8px}.pz-g{display:grid;grid-template-columns:repeat(auto-fill,minmax(148px,1fr));gap:12px}.pz-g a{display:block;border-radius:14px;overflow:hidden;background:#fffaf0;color:var(--ink);text-decoration:none;box-shadow:0 1px 8px rgba(60,40,20,.14)}.pz-g i{position:relative;display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;aspect-ratio:1;background:#e3e2c6;color:#5b563c;font:600 19px/1.4 var(--zh);overflow:hidden}.pz-g i span{font-weight:500;font-size:15px}.pz-g i small{font:400 11.5px/1.4 var(--zh);opacity:.7}.pz-g img{position:absolute;inset:0;width:100%;height:100%;object-fit:cover;opacity:0;transition:opacity .3s}.pz-g img.ok{opacity:1}.pz-g b{display:block;padding:9px 12px 0;font:600 14px/1.45 var(--zh)}.pz-g em{display:block;padding:1px 12px 11px;font:400 12.5px/1.5 var(--zh);opacity:.7}.pz-f{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}.pz-f .pill{box-shadow:none;text-decoration:none}.pz-f .pill:not(.dark){background:#efe7d8}.pz-d{display:grid;gap:10px}.pz-d a{display:grid;grid-template-columns:14px 1fr;gap:2px 12px;align-items:baseline;padding:14px 16px;border-radius:14px;background:#fffaf0;color:var(--ink);text-decoration:none;box-shadow:0 1px 8px rgba(60,40,20,.14)}.pz-d a i{width:12px;height:12px;border-radius:4px;background:var(--c)}.pz-d a b{font:600 16px/1.5 var(--zh)}.pz-d a span{grid-column:2;font:400 13.5px/1.6 var(--zh);opacity:.75}';
const css = () => { if (document.querySelector('#pz-css')) return; const s = document.createElement('style'); s.id = 'pz-css'; s.textContent = CSS; document.head.append(s); };
// ── 進出（跟 home.js、cat-door.js 同一套名字）──
export async function open(_, hooks, date, quick) {
  if (!el) { css(); el = document.createElement('div'); el.className = 'home'; el.id = 'plaza'; el.innerHTML = '<div class="pz-b"><button class="pill" aria-label="等家的狗"><svg viewBox="0 0 24 24" width="24" height="24" fill="currentColor" aria-hidden="true"><ellipse cx="6" cy="10.6" rx="2" ry="2.7" transform="rotate(-24 6 10.6)"/><ellipse cx="9.8" cy="6.5" rx="2" ry="2.9" transform="rotate(-6 9.8 6.5)"/><ellipse cx="14.2" cy="6.5" rx="2" ry="2.9" transform="rotate(6 14.2 6.5)"/><ellipse cx="18" cy="10.6" rx="2" ry="2.7" transform="rotate(24 18 10.6)"/><path d="M12 11.2c-3 0-5.6 3.1-5.6 5.6 0 1.7 1.3 2.5 2.8 2.5 1.1 0 1.8-.5 2.8-.5s1.7.5 2.8.5c1.5 0 2.8-.8 2.8-2.5 0-2.5-2.6-5.6-5.6-5.6z"/></svg></button></div>'; document.querySelector('#home').after(el); $('button').onclick = () => tap('board'); }
  if (!V) V = room(new PlazaView(), { own: 1 }); await V.make(); on = true; el.hidden = false; $('.pz-b').classList.remove('off'); const n = V.light(); hooks.tone(n, '#' + V.scene.background.getHexString()); V.look(null); Object.assign(V, { az: 0, el: V.elW, zm: 1, shut: 0, calm: 0 }); V.tg.copy(V.tgW); stage.show(V); for (let i = 0; i < 20; i++) { V.tick(.05); V.scene.updateMatrixWorld(true); } if (!quick) V.zm = 1.45; arrive(); return V;
}
export const view = () => V, dreaming = () => false, now = () => ({ a: V.azW }), wake = () => { }, show = async () => { };
export function leave() { on = false; clearTimeout(wait); if (el) el.hidden = true; if (V) V.shut = 1; }

// ── 今天誰在這裡 ── 等最久的一定在，其他每次挑幾隻；一樣的花色、體型、年紀，不是牠本人
const KEY = 'bw-plaza', seen = () => { try { const o = JSON.parse(localStorage.getItem(KEY)); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch { return {}; } }, keep = o => { try { localStorage.setItem(KEY, JSON.stringify(o)); } catch { } }; // 只記在這台手機上
const num = s => [...String(s)].reduce((a, c) => (a * 31 + c.charCodeAt(0)) % 9973, 7);
export const bodyOf = q => { const n = num(q.animal_subid), pup = young(q), size = { SMALL: .84, MEDIUM: .95, BIG: 1.08 }[q.animal_bodytype] || .95, e = /([左右])剪耳/.exec(q.animal_remark || ''); return { q, kind: pup ? 'pup' : n % 5 < 3 ? 'tai' : 'mix', coat: coatOf(q.animal_colour, n), size: pup ? Math.min(.95, size) : size, notch: e ? e[1] === '左' ? 'L' : 'R' : '' }; }; // 備註欄只看有沒有剪耳，其他一律不讀不顯示
let L0 = null, busy = null; async function arrive() {
  const L = L0 = await (busy ||= ask().catch(() => null).finally(() => { busy = null; })); if (!on || !V) return; drawBoard(V.A, L);
  if (!L) { if (!V.shy) await V.guests([{ kind: 'mix', coat: 'yelwhite', size: .92, shy: 1 }]); return; } // 讀不到資料的時候，只留那隻怕生的
  const S = seen(), here = new Set(L.map(q => String(q.animal_subid))), gone = Object.keys(S).filter(k => !here.has(k)), rest = L.slice(1), pick = []; for (let i = 0; i < 40 && pick.length < 3 && rest.length; i++) { const q = rest[Math.floor(Math.random() * rest.length)]; if (!pick.includes(q) && (i > 24 || !pick.some(p => p.animal_colour === q.animal_colour))) pick.push(q); }
  await V.guests([{ ...bodyOf(L[0]), first: 1 }, ...pick.slice(1).map(bodyOf), ...(pick[0] ? [{ ...bodyOf(pick[0]), shy: 1 }] : [])]); V.dent(gone); if (!on) return; for (const q of [L[0], ...pick]) S[q.animal_subid] = 1; const K = Object.keys(S).slice(-24); keep(Object.fromEntries(K.map(k => [k, 1])));
}

// ── 點到什麼 ──
export function tap(k) {
  clearTimeout(wait); const later = (f, ms = 850) => { $('.pz-b').classList.add('off'); wait = setTimeout(() => on && f(), ms); };
  if (k.ear) return say('', '耳朵剪一角，是結紮過的記號。', '', 1); if (k.mat) { V.look(k); return later(() => { const S = seen(); delete S[k.mat]; keep(S); say('', '牠不在名單上了。'); }); }
  V.look(k); if (k === 'board') return later(board, 560); if (k === 'box') return later(boxes, 560); if (k === 'maru') { V.bother(.3); return; }
  if (k instanceof Pal) { if (k.o.gang) return later(() => V.at === k && tale('material-54'), 1100); if (k === V.shy && k.st !== 'near') { V.bother(.3); return later(() => say('', '牠怕生。先別動。')); } later(() => V.at === k && guest(k), 950); }
}
const off = () => { $('.pz-b').classList.remove('off'); V.look(null); }, shutBack = () => { if (on) off(); };
const say = (h, p, f = '', stay) => { $('.pz-b').classList.add('off'); return openSheet(`<div class="pz">${h ? `<h2>${h}</h2>` : ''}<p>${p}</p>${f}</div>`, stay ? () => { if (on) $('.pz-b').classList.remove('off'); } : shutBack); };
const days = q => { const m = /^(\d{4})[-/](\d\d?)[-/](\d\d?)/.exec(q.animal_opendate || ''); if (!m) return 0; const d = taipei(); return Math.round((Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) - Date.UTC(+m[1], m[2] - 1, +m[3])) / 864e5); }; // 從開放認養那天算到今天
const wait_ = q => { const n = days(q); return n > 0 ? en() ? `Waiting for ${n.toLocaleString('en')} ${n > 1 ? 'days' : 'day'}` : `等了 ${n.toLocaleString('en')} 天` : en() ? 'Opened for adoption today' : '今天開放認養'; };
function guest(p) { const q = p.o.q; if (!q) return say('', '牠過來了。'); const b = say(p.o.first ? esc(wait_(q)) : esc(who(q)), '同花色的樣子，不是牠本人。', `<div class="pz-f"><a class="pill dark" href="${esc(pageOf(q))}" target="_blank" rel="noopener noreferrer">看牠本人</a><button class="pill" data-all>今天全部</button></div>`); b.querySelector('[data-all]').onclick = () => tap('board'); }
let D = null; async function tale(id) { // 太狗幫：跳小卡寫篇名，點了翻開〈細節〉；看完還在廣場
  D = D || await fetch('books/book.json').then(r => r.json()).catch(() => null); const a = D?.a[id]; if (!a || !on) return; const k = await import('./books.js').catch(() => null); await k?.piece?.ready?.(); const e = k?.piece?.en?.(id); if (!on || k?.piece?.off?.(id)) return;
  const b = say(e ? esc(e.t) : esc(a.t), '草地上有太狗幫在休息。', '<div class="pz-f"><button class="pill dark" data-go>讀這一篇</button></div>'); b.querySelector('[data-go]').onclick = async () => { closeSheet(); try { const t = await import('./tome.js'); if (k?.piece) t.source(k.piece); await t.readPage(id); } catch (e) { console.error(e); toast('這一篇打不開，再按一次'); } };
}
let g0 = null; const ptr = {
  down(e, P) { if (P.size === 2) { const [a, b] = [...P.values()]; g0 = { pinch: Math.hypot(a.x - b.x, a.y - b.y), z: V.zmW }; } else g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now() }; },
  move(e, P) { if (!g0) return; if (g0.pinch) { if (P.size < 2) return; const [a, b] = [...P.values()]; V.zoom(clamp(g0.z * Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch, 1, 7)); return; } const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly; if (Math.hypot(e.clientX - g0.x, e.clientY - g0.y) > 7) g0.mv = 1; if (!g0.mv) return; V.drag(dx, dy); g0.lx = e.clientX; g0.ly = e.clientY; },
  up(e, P) { if (P.size) return; const g = g0; g0 = null; if (!g || g.pinch || g.mv || performance.now() - g.t > 600) return; if (document.querySelector('#sheet').classList.contains('on')) return closeSheet(); const k = V.pick(e.clientX, e.clientY); k ? tap(k) : (clearTimeout(wait), off()); },
  cancel() { g0 = null; }, wheel(e) { V.zoom(clamp(V.zmW * Math.exp(-e.deltaY * .0012), 1, 7)); },
};
export const hand = () => ptr;

// ── 等家的狗 ── 每次打開都重新問官方，不存、不補、讀不到就說讀不到
const API = 'https://data.moa.gov.tw/Service/OpenData/TransService.aspx?UnitId=QcbUEzN6E6DL&IsTransData=1&$top=600&animal_kind=%E7%8B%97&animal_shelter_pkid=49', SITE = 'https://www.pet.gov.tw/AnimalApp/AnnounceMent_Announce.aspx', HOW = 'https://www.tcapo.gov.taipei/cp.aspx?n=191BFCF7B68FA59A', MAP = 'https://www.meetpets.org.tw/pets/dog'; // MAP：台灣認養地圖，只放一個門
const HUE = { 黑: 'black', 白: 'white', 黃: 'yellow', 橘: 'orange', 灰: 'grey', 虎斑: 'brindle', 三花: 'tricolour', 棕: 'brown', 咖啡: 'brown', 褐: 'brown', 藍: 'blue', 花: 'mixed', 米: 'cream', 紅: 'red', 金: 'golden' }, hue = s => { const L = []; for (let q = String(s || '').replace(/色/g, ''); q;) { const k = Object.keys(HUE).find(k => q.startsWith(k)); if (!k) return ''; L.push(HUE[k]); q = q.slice(k.length); } const o = L.join(' and '); return o && o[0].toUpperCase() + o.slice(1); };
const young = q => q.animal_age === 'CHILD' && days(q) < 365, age = q => q.animal_age === 'CHILD' && !young(q) ? '' : AGE[q.animal_age]?.[+en()] || ''; // 官方的「幼犬」是進來那天填的，等了一年以上就不是了，不寫年紀、也不畫成小狗
const AGE = { CHILD: ['幼犬', 'puppy'], ADULT: ['成犬', 'adult'] }, SEX = { M: ['公', 'male'], F: ['母', 'female'] }, hu = q => en() ? hue(q.animal_colour) : String(q.animal_colour || '').trim(), who = q => [hu(q), SEX[q.animal_sex]?.[+en()], age(q)].filter(Boolean).join(en() ? ', ' : '・');
const day = q => String(q.animal_opendate || '').slice(0, 10).replace(/\//g, '-');
export const waiting = (L, today) => L.filter(q => q.animal_kind === '狗' && +q.animal_shelter_pkid === 49 && q.animal_status === 'OPEN' && /^\d{4}-\d\d-\d\d$/.test(day(q)) && day(q) <= today).sort((a, b) => day(a) < day(b) ? -1 : day(a) > day(b) ? 1 : 0); // 等最久的排前面；還在等飼主來找的，不列
async function ask() { const c = new AbortController(), t = setTimeout(() => c.abort(), 15000); try { const r = await fetch(API, { signal: c.signal, referrerPolicy: 'no-referrer', credentials: 'omit' }); if (!r.ok) throw 0; const L = await r.json(); if (!Array.isArray(L)) throw 0; const d = taipei(), out = waiting(L, [d.getFullYear(), d.getMonth() + 1, d.getDate()].map(v => String(v).padStart(2, '0')).join('-')); if (!out.length) throw 0; return out; } finally { clearTimeout(t); } }
const cardOf = q => { const u = String(q.album_file || ''), ok = /^https:\/\/([\w-]+\.)*gov\.tw\/[^\s"'<>]+$/i.test(u); return `<a href="${esc(pageOf(q))}" target="_blank" rel="noopener noreferrer"><i>${esc(hu(q))}<span>${esc(age(q))}</span><small>照片在牠的認養頁</small>${ok ? `<img src="${esc(u)}" alt="" loading="lazy" decoding="async" referrerpolicy="no-referrer">` : ''}</i><b>${esc(who(q))}</b><em>${esc(wait_(q))}</em></a>`; };
const A_ = (u, t, d) => `<a class="pill${d ? ' dark' : ''}" href="${u}" target="_blank" rel="noopener noreferrer">${t}</a>`, foot = `<div class="pz-f">${A_(SITE, '官方認養網站', 1)}${A_(HOW, '怎麼認養')}${A_(MAP, '台灣認養地圖')}</div><p class="note">資料來自農業部，天數從開放認養那天算起。</p>`;
export const list = L => `<div class="pz"><h2>等家的狗</h2><p>在臺北市動物之家，等最久的排前面。</p><div class="pz-g">${L.map(cardOf).join('')}</div>${foot}</div>`, none = `<div class="pz"><h2>等家的狗</h2><p>現在讀不到名單，官方網站上看得到。</p>${foot}</div>`;
let turn = 0; export function flat() { css(); return board(1); } // 沒開 3D 的電腦進不了廣場，還是看得到等家的狗
async function board(f) { const me = ++turn, live = () => me === turn && (on || f === 1), back = () => { turn++; shutBack(); }; if (!L0) openSheet('<div class="pz"><h2>等家的狗</h2><p>正在問臺北市動物之家…</p></div>', back); const L = L0 || await ask().catch(() => null); if (!live()) return; if (L && !L0) { L0 = L; if (V?.A) drawBoard(V.A, L); } const b = openSheet(L ? list(L) : none, back); b.querySelectorAll('.pz-g img').forEach(m => { m.onload = () => m.classList.add('ok'); m.onerror = () => m.remove(); if (m.complete) m.naturalWidth ? m.onload() : m.onerror(); }); }
// ── 捐款箱 ── 四間都直接到他們自己的網站，錢不經過這裡；介紹照他們網站上寫的，不替誰背書
export const GIVE = [['浪浪別哭', 'https://www.langlangdontcry.com.tw/story', '認購物資給救援人。', '#6f4638'], ['金汪汪', 'https://www.cawia.org/', '拯救、照護和送養。', '#4b585c'], ['幸福狗流浪中途', 'https://lovedog.tw/', '有狗園和貓舍，可以助養。', '#786948'], ['台灣動物緊急救援小組', 'https://donation.savedogs.org/', '救援受傷的狗和貓。', '#545e4a']];
const boxes = () => openSheet(`<div class="pz"><h2>捐款</h2><p>點了到他們自己的網站。</p><div class="pz-d">${GIVE.map(([n, u, t, c]) => `<a href="${u}" target="_blank" rel="noopener noreferrer" style="--c:${c}"><i></i><b>${n}</b><span>${t}</span></a>`).join('')}</div></div>`, shutBack);
addEventListener('pointercancel', () => { if (on) ptr.cancel(); });
