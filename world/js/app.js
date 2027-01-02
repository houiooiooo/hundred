import * as T from '../vendor/three.js';
import { stage, clamp } from './stage.js';
import { WorldView, skyAt } from './world.js'; import * as wm from './world.js';
import { hang, seat, unseat, grown, FIGS } from './hall-hill.js';
import { MonthView } from './month.js';
import { store, today, pad, BASE, LIVE, J } from './store.js';
import { PARTS, XRAY } from './parts-info.js';
import { SITE, label } from './press.js';
import { album, fill, view, lean } from './photos.js';
import { beside, rectOf, CAR, close as putAway } from './aside.js';
import { read, isOpen as reading, close as shutReader } from './reader.js';
import { book, calendar, free, track, md } from './book.js';
import { tick as buzz } from './feel.js';
import { shade } from './taipei.js';
import * as fog from './fog.js';
import { trip } from './fog.js';
import { SEATS } from './maru.js';
import { fw } from './fireworks.js'; // 跨年煙火，兩天就收（2026-12-31）
import { soak, sip, breath, settled, room, bring, fetched, clear, stow } from './warm.js';

const $ = s => document.querySelector(s), app = $('#app'), en = self.bwLang?.get() === 'en'; // en：打開的時候是英文
export const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const mem = { get(k) { try { return localStorage.getItem('bwp.' + k); } catch { return null; } }, set(k, v) { try { localStorage.setItem('bwp.' + k, v); } catch { } } };
const nf = n => Math.round(n).toLocaleString('en-US');
let toastT; export const toast = (m, ms = 2200) => { const t = $('#toast'); t.textContent = m; t.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => t.classList.remove('on'), ms); };
export async function share(title, url) { track('world_share', { url }); if (navigator.share) { try { await navigator.share({ title, url }); return; } catch (e) { if (e?.name === 'AbortError') return; } } try { await navigator.clipboard.writeText(url); toast('連結複製好了'); } catch { prompt(en ? 'Copy this link' : '複製這個連結', url); } }

stage.init($('#gl'));
if (!$('#b-home')) $('.tools').insertAdjacentHTML('beforeend', '<button id="b-home" class="ic" aria-label="回家"><svg viewBox="0 0 24 24"><path d="M4 11.500 12 4.500l8 7"/><path d="M6.500 9.500V19h11V9.500"/><path d="M10.200 19v-5h3.600v5"/></svg></button>'); // 瀏覽器還留著舊頁面的那幾分鐘
if (!$('#p-wall')) $('#sheet').insertAdjacentHTML('beforebegin', '<section id="p-wall" class="page" data-page="wall" hidden></section>'); // 同上；合成獸那一頁也沒有這一格
if (!$('#p-hall')) $('#sheet').insertAdjacentHTML('beforebegin', '<section id="p-hall" class="page" data-page="hall" hidden></section>'); // 同上
// ── 書橋和路上的角色 ──
let cab = null, tourKit = null, kit = null, bk = null, bui = null, mistEl = null; const BOOK = { // 書橋問的事
  line: () => bui?.text() || [], async mood(id) { if (!bui) { bk = await import('./tome.js'); bk.source((await import('./books.js')).piece); bui = await bk.road(); } return bk.mood(id); }, land: (breath, md, deal) => bk.grow(['maru', ...(world.book?.away || [])], md, breath, [...new Set((world.cab?.L || []).map(q => cab.LIVE[q.key]).filter(k => k && k !== 'road'))], deal), tour: t => tourKit && new cab.Tour(t, tourKit),
  cover: () => fog.show('page', { soft: 1, ...air() }), hue: md => { fog.tint(bk.hue(md)); fog.at(.12); }, at: fog.at, uncover: fog.lift,
  start() { closeSheet(); bui?.hush(); app.classList.add('isle'); chrome(false); $('#b-close').hidden = true; }, mist(k, c) { mistEl ||= app.insertBefore(Object.assign(document.createElement('div'), { className: 'mist' }), $('#p-today')); mistEl.style.opacity = (k * .55).toFixed(3); if (c && k) mistEl.style.background = '#' + c.getHexString(); },
  isle(L) { S.isle = L; stage.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2)); bk.hide(false); bk.isle(L, () => world.trip.leave(true)); }, arrived() { bk.landed(true); track('world_island'); }, leaving() { bk.landed(false); },
  async out(L, [x, z]) { const { CAST } = await import('./land-cast.js'), land = (a, i) => { a.pop = 1; a.put?.(x - 1.5 - i * .5, z - .9 - i * .9); a.wait = 3; a.yaw = -2.6; a.pop = .6; }; let i = 0; for (const m of world.pets.filter(q => q.mode === 'ride')) { if (m === world.maru) { m.off(); m.gone = true; m.g.visible = false; L.scene.add(m.g); land(CAST.maru(L), i++); } else if (CAST[m.key]) { const k = m.key, n = L.cast.length; world.book.take(m); m.mode = 'gone'; L.deal?.who.push(k); CAST[k](L, 1, m.white); L.cast.slice(n).forEach(a => land(a, i++)); } } },
  aboard(L) { const m = world.maru, a = L?.P.maru; if (!m?.gone) return; m.gone = false; m.g.visible = true; if (a) { L.scene.add(m.g); m.g.position.copy(a.p); m.yaw = a.yaw; const c = world.car.group.position; if (Math.hypot(a.p.x - c.x, a.p.z - c.z) > 5) m.g.position.set(c.x - 2.6, 0, c.z - 1.6); a.g.removeFromParent(); L.cast.splice(L.cast.indexOf(a), 1); } m.sitOn('hatch', .6); },
  road() { S.isle = null; stage.r.setPixelRatio(Math.min(devicePixelRatio || 1, 2.5)); bk.back(); hud.x = null; lastFg = null; }, end(home) { app.classList.remove('isle'); if (S.page === 'today') chrome(true); if (home) goHome(); }, fail() { toast('島打不開，等一下再試'); },
};
const S = { page: 'today', date: today(), mode: 'road', events: [] };
const world = new WorldView(stage.r, { hud: hud, trip: BOOK, look: { gate: 'torso', sign: 'sec', hall: !stage.soft, trail: !stage.soft, water: !stage.soft }, hall: () => openHall(), hallStop: () => hallStop(), hallFar: () => hallFar(), hallNear: () => fetched(['js/hall.js', 'js/hall-out.js', ...FIGS.map(n => `sculpt/${n}.json`)], () => { }, 3) }), month = new MonthView({ labels });
const air = () => { const c = world.scene.background; return { bg: [c.r, c.g, c.b].map(x => 255 * (x <= .0031308 ? x * 12.92 : 1.055 * x ** (1 / 2.4) - .055)), night: world.sky.lamp || 0 }; }; // 現在路上的天光，讀取畫面跟著
// 從家裡、別的頁面出來：霧裡開過去，路重新備好才散（warm.js 的 room）。從美術館走上來只有一片淡淡的霧，散開就接著走
room(world, { cover: from => from && from === self.__hall ? ['haze', { bg: [236, 232, 223], night: 0 }] : ['map', air()], settle: async () => { if (world.walk) return; await breath(); for (let i = 0; i < 40; i++) world.tick(.04); } });

// ── 底部面板 ──
const sheet = $('#sheet'), sbody = sheet.querySelector('.body'); let onClose = null;
export function openSheet(html, close) { sbody.innerHTML = html; sheet.scrollTop = 0; sheet.classList.add('on'); onClose = close || null; sbody.querySelectorAll('[data-book]').forEach(b => { b.onclick = () => book(b.dataset.book); }); swap(); const h = Math.min(sheet.offsetHeight, app.clientHeight * .56); world.sheet = innerWidth < 900 ? h * .5 + 8 : 0; stage.draw(); return sbody; }
export function closeSheet(run = true) { putAway(); if (!sheet.classList.contains('on')) return; sheet.classList.remove('on'); const f = onClose; onClose = null; if (run) f?.(); }
sheet.querySelector('.x').onclick = () => closeSheet();
// 中英切換：放在有「分享」的面板右上角（選單、每個工具的分享、合成獸的怎麼玩）。記在網站同一個地方，兩邊一起換
function swap() { const L = self.bwLang; const g = sbody.querySelector('button[data-tl]'); if (!L || !g && !sbody.querySelector('.sh-r')) return; const z = L.get() === 'zh'; (g ? g.parentNode : sbody).insertAdjacentHTML(g ? 'beforeend' : 'afterbegin', `<button class="lt-sw bw-sw" aria-label="${z ? 'Switch to English' : '切換成中文'}">${z ? 'EN' : '中'}</button>`); sbody.querySelector('.bw-sw').onclick = () => L.set(z ? 'en' : 'zh').catch(() => toast(z ? 'It didn’t load. Tap again.' : '沒有載到，再按一次')); }
document.addEventListener('hundredlang', () => { track('world_lang', { lang: self.bwLang.get() }); const re = () => { const h = S.gym ? '#spots' : S.home ? (S.den === 2 ? '#dogs' : S.den ? '#cats' : '#home') : ''; history.replaceState(null, '', location.pathname + location.search + h); location.reload(); }; if (S.page === 'today') { if (!sbody.querySelector('.lt') || !sheet.classList.contains('on')) return re(); const f = onClose; onClose = () => { f?.(); re(); }; return; } sbody.querySelector('.bw-sw')?.remove(); swap(); if (S.seen) S.dirty = true; else store.lang(); }); // 工具頁當場換，手上的東西不動；路上的牌子是畫上去的，回到路上才重開

// ── 抬頭 ──
const MZ = ['一', '二', '三', '四', '五', '六', '七', '八', '九', '十', '十一', '十二'];
function head() { if (!$('#d-num')) return; const [y, m, d] = S.date.split('-').map(Number); $('#d-num').textContent = S.mode === 'month' ? m : d; $('#d-txt').textContent = S.mode === 'month' ? `${y}\n月` : `${MZ[m - 1]}月\n星期${'日一二三四五六'[new Date(y, m - 1, d).getDay()]}`; }
let lastFg = null, capAt = null;
function hud(h, p, sky) {
  const L = .2126 * sky.bg.r + .7152 * sky.bg.g + .0722 * sky.bg.b, dark = L < .22; if (dark !== lastFg) { lastFg = dark; app.style.setProperty('--fg', dark ? '#f7f2e8' : '#1a1a1a'); app.style.setProperty('--fg2', dark ? 'rgba(247,242,232,.7)' : 'rgba(26,26,26,.6)'); }
  const hx = '#' + sky.bg.getHexString(); if (hx !== hud.x) { hud.x = hx; app.style.setProperty('--sky', hx); }
  $('#scrub i').style.top = clamp(p, 0, 1) * 100 + '%'; if (S.car && world.f > .5) placeDots(); caption();
}
function caption() { // 開到哪裡，下面就寫那裡是什麼
  const D = world.day, d = world.d; if (!D) return; let e = null, bd = 3.5; if (!S.isle && !world.trip.busy && !world.focus) for (const q of D.spots) { if (!q.born) continue; const r = Math.hypot(q.pos.x - d.x, q.pos.z - d.z); if (r < bd) { bd = r; e = q; } } const end = !world.trip.busy && !world.focus && Math.hypot(D.park[0] - d.x, D.park[1] - d.z) < 2.6, den = !end && D.denDoor && !world.trip.busy && !world.focus && !S.isle && Math.hypot(D.denDoor[0] - d.x, D.denDoor[1] - d.z) < 3.4, plz = !end && !den && D.plazaDoor && !world.trip.busy && !world.focus && !S.isle && Math.hypot(D.plazaDoor[0] - d.x, D.plazaDoor[1] - d.z) < 3.4, k = end ? 'home' : plz ? 'plaza' : den ? 'den' : e ? S.date + e.e.id : null; if (k === capAt) return; capAt = k; const c = $('#cap'); c.classList.toggle('on', !!k); if (!k) return;
  c.innerHTML = end ? '<b>丸之屋</b><span>進來坐</span>' : plz ? '<b>丸之屋廣場</b><span>進來坐</span>' : den ? '<b>一千個名字的貓窩</b><span>進來坐</span>' : `<b>${esc(e.e.press ? prHead(e.e.press) : e.e.sec || '')}</b><span>${esc(e.e.press ? e.e.n : e.e.n)}</span>`; c.onclick = () => end ? openHome() : plz ? openPlaza() : den ? openDen() : openSpot(e);
}
function paintScrub() { const D = world.day, st = []; for (let i = 0; i <= 14; i++) { const z = world.max() * i / 14; st.push('#' + skyAt(shade(D.date, D.hourAt(z)).q).bg.clone().lerp(new T.Color('#8a7a66'), .18).getHexString() + ' ' + (i / 14 * 100).toFixed(0) + '%'); } $('#scrub').style.setProperty('--g', `linear-gradient(${st})`); }

// ── 重開後回到原地（主編 2026-12-26；記多久、什麼時候算新的一趟在 fog.js 的 trip）──
const spotNow = () => S.ready && !S.hallBusy && !S.homeBusy ? { d: S.date, H: location.hash, m: S.mode, p: S.page, w: [...world.here(), world.maru?.gone ? 'hatch' : world.maru?.mode === 'ride' ? world.maru.seat : 0], h: S.home ? { ...home.now(), den: +S.den || 0 } : 0, g: S.gym ? 1 : 0, c: S.car ? 1 : 0, f: S.from || 0, k: S.deck ? 1 : 0, r: S.hear ? 1 : 0, u: S.page === 'hall' ? S.up?.() || 0 : 0, i: world.trip.now() || 0 } : undefined; // 正在走進走出、還在讀的時候不記，留著上一次的
let BACK = (q => q && !self.START && q.H === location.hash && /^\d{4}-\d\d-\d\d$/.test(q.d) && Array.isArray(q.w) ? q : null)(trip.was('at')); trip.keep('at', spotNow); // 網址換了，就照網址去
const mark = () => { if (S.ready) trip.save(); }; setInterval(() => { if (!document.hidden) mark(); }, 4000); addEventListener('pagehide', mark); document.addEventListener('visibilitychange', mark);
async function resume(q, plain) { // 路上都備好了、霧還沒散：走回剛才在的那一頁
  if (q.m === 'month') return openMonth(q.d.slice(0, 7)); if (q.i) { if (plain) return; await kit; return world.trip.wake(q.i); }
  if (q.p === 'hall') { const g = !plain && world.hallGap(), D = world.d; if (!g) return; if (!world.parked()) { D.put(D.x - g[0], D.z - g[1], 0); world.snap(); } const m = await hallMod(); m.from(q.u?.f > 0 ? 1 : -1); clear(); await hallReady(); hallShut(); await openPage('hall'); S.up = m.now; m.wake(q.u); return; }
  if (q.p && q.p !== 'today') { await openPage(q.p); S.deck = !!q.k; S.hear = !!q.r; return; }
  if (q.h) { await openHome(true, 0, q.h.den); if (S.home) home.wake(q.h); return; } if (q.g) { await openGym(); if (q.f) S.from = q.f; return; } if (q.c) { openCar(); if (q.f) S.from = q.f; }
}

// ── 換日子 ──
async function go(date, dir = 0, opts = {}) { S.date = date; const ev = S.events = store.day(date); S.n = store.issues.length; capAt = null; const put = () => { world.setDay(date, ev, opts); head(); paintScrub(); }; if (dir) await fade(put); else put(); }

// ── 點到東西 ──
const quick = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
const arts = () => S.events.filter(e => e.art).map(e => ({ ...e.art, t: e.n, z: e.id }));
const back = a => { const q = world.day?.spots.find(s => s.e.id === a?.z); world.focusOn(null); if (q && !S.home && Math.hypot(q.pos.x - world.d.x, q.pos.z - world.d.z) > 5) world.goto(q.z); };
export function openArt(id) { const L = arts(), i = L.findIndex(a => a.z === id); if (i >= 0) { const q = !S.home && world.day?.spots.find(s => s.e.id === id); const at = q && (() => rectOf(q.holder, world.camera)); if (at) at.on = () => q.holder.parent && { gs: [q.holder] }; read(L, i, back, at); } }
const prHead = q => q.o && q.o === q.t ? (self.bwLang?.get() === 'en' ? 'Special' : '特輯') : label(q); // q.o 是標語，每期一個詞、整期的大標；特輯名就是標語時不重複（主編 2026-12-24）
export const pressHtml = q => `<h2>${q.o ? esc(q.o) : `百千報　${esc(prHead(q))}`}</h2>${q.o ? `<p>百千報　${esc(prHead(q))}</p>` : ''}<div class="p-list">${q.it.map(([k, s, t]) => `<a href="${SITE}a/${q.id}-${k}.html" data-a="${q.id}-${k}"><span>${esc(s)}</span>${esc(t)}</a>`).join('')}${q.it.length > 1 ? `<a class="all" href="${SITE}p/${q.id}.html" data-all="${q.id}">整期一起讀</a>` : ''}</div>`;
export const bindPress = b => (b.querySelectorAll('[data-a]').forEach(a => { a.onclick = e => { e.preventDefault(); openArt(a.dataset.a); }; }), b.querySelectorAll('[data-all]').forEach(a => { a.onclick = e => { e.preventDefault(); openIssue(a.dataset.all); }; }));
export const issues = () => store.issues.map(p => ({ p, all: 1, t: p.ed === 'sp' ? p.t : `${label(p)}　${p.o || p.it[0][2]}` })); // 所有期數，舊的在前
export function openIssue(id) { // 整期：翻到別期再收起來，就停在那一天
  const L = issues(), i = L.findIndex(a => a.p.id === id); if (i < 0) return; read(L, i, a => { const d = dayOf(a.p.id); if (d === S.date) return; if (S.home) homeDay(d); else { closeSheet(); go(d); } });
}
const dayOf = id => `${id.slice(0, 4)}-${id.slice(4, 6)}-${id.slice(6, 8)}`;
// 家以外的地方，照片浮在那樣東西旁邊；家裡照舊（主編 2026-12-26）
const float = (L, i, g, o = {}) => beside(L.map(lean), { i, at: () => rectOf(g, world.camera), car: () => g === world.car.group ? null : rectOf(world.car.group, world.camera, CAR), ...o }), aside = g => (L, i) => { if (S.home) return view(L, i); closeSheet(); float(L, i, g); };
function openSpot(p) {
  const e = p.e; closeSheet(false); world.focusOn({ spot: p }); const off = () => world.focusOn(null);
  if (e.art) return void setTimeout(() => openArt(e.id), quick() ? 0 : 420);
  if (e.press) return bindPress(openSheet(pressHtml(e.press), off));
  if (e.dog) return dogSheet(() => true, off, e.pic ? null : S.date, p.holder);
  if (e.pic) { const b = openSheet(`<img class="big" alt="侯百千的畫" src="${BASE}img/gallery/${e.pic[1]}"><div class="lib-top" style="margin-top:14px;padding:0"><button class="pill dark" data-try>試貼這張</button><button class="pill" data-all>看所有畫作</button></div>`, off); b.querySelector('[data-try]').onclick = () => openPage('tattoo', { work: e.pic[0] }); b.querySelector('[data-all]').onclick = () => openPage('art'); return; }
  openSheet(`<h2>${esc(e.n)}</h2><p>${esc(e.sec)}　${md(S.date)}</p>${e.url ? `<div class="lib-top" style="margin-top:14px"><a class="pill dark" href="${BASE + e.url}" target="_blank" rel="noopener">打開來聽</a></div>` : ''}`, off);
}
async function dogSheet(ok, close, day, g) { // 丸丸：照片，和幾件特別的事。日常的散步、洗澡、吃飯不放（主編 2026-12-24）
  await new Promise(r => setTimeout(r, quick() || day ? 0 : 1250)); if (!ok()) return; const D = store.dog; let m = '';
  const list = D.log.map(q => { const h = q.d.slice(0, 7) !== m ? `<h3>${+q.d.slice(5, 7)} 月</h3>` : ''; m = q.d.slice(0, 7); return `${h}<div class="ln"><time>${md(q.d)}</time><span>${esc(q.x)}</span><b></b></div>`; }).join('');
  const b = openSheet(`<h2>丸丸</h2>${album(D.pics).replace('class="album"', 'class="album row"')}<div class="dlog">${list}</div>`, close); fill(b, D.pics, aside(g));
}
function openDog() { // 路上的丸丸：抬頭搖尾巴、坐好，照片浮在牠旁邊。特別的那幾件事在家裡點牠看
  if (!world.maru) return; closeSheet(); const F = { dog: true }; world.focusOn(F); world.sheet = innerWidth < 900 ? -Math.round(innerHeight * .13) : 0; /* 牠往下挪一點，上面留給照片 */ const g = world.maru.g, o = { key: 'dog', name: '丸丸', car: null, at: () => rectOf(g, world.camera, { x: .5, y: 1.08, z: .72, only: 1 }), done: () => { if (world.focus === F) world.focusOn(null); } }; setTimeout(() => { if (world.focus === F) float(store.dog.pics, 0, world.maru.g, o); }, quick() ? 0 : 620);
}
$('#date').onclick = () => { if (S.gym) return shut(); if (S.mode === 'month') return closeMonth(); if (S.car) return; if (S.home) return closeHome(); openHome(); };

// ── 家 ──
let home = null, homeH = null; const fade = async f => { gl.style.opacity = 0; await new Promise(r => setTimeout(r, 170)); try { await f(); } finally { requestAnimationFrame(() => { gl.style.opacity = 1; }); } };
const homeHooks = { night: at => bk?.night?.(at) || false, dog: dogSheet, arts, page(p, o) { openPage(p, o).then(() => { S.deck = true; }).catch(e => { console.error(e); toast('打不開，再按一次'); }); }, shift(n) { const d = store.near(S.date, n); if (d) homeDay(d); }, near: n => store.near(S.date, n),
  car() { S.from = 'home'; fade(() => { closeHome(false); stage.show(world); openCar(); }); }, gym() { S.from = 'home'; openGym(); },
  tone(n, bg) { const d = n > .45; app.style.setProperty('--fg', d ? '#f7f2e8' : '#1a1a1a'); app.style.setProperty('--fg2', d ? 'rgba(247,242,232,.7)' : 'rgba(26,26,26,.6)'); app.style.setProperty('--sky', bg); hud.x = null; lastFg = null; } };
const openPlaza = quick_ => openHome(quick_, 0, 2); // 丸之屋廣場也是同一扇門，裡面換成 plaza-door.js
const openDen = quick_ => openHome(quick_, 0, 1); // 貓窩跟丸之屋同一扇門：進出、分享、重開都一樣，只是裡面換成 cat-door.js
async function openHome(quick_, tap, den) {
  if (S.home || S.homeBusy || S.mode === 'month') return; S.homeBusy = true; closeSheet(); world.drop(true); if (den && stage.soft) { S.homeBusy = false; return import(den === 2 ? './plaza-door.js' : './cat-door.js').then(m => m.flat(), () => toast(den === 2 ? '這台電腦沒有開 3D，廣場進不去' : '這台電腦沒有開 3D，貓窩進不去')); } const far = quick_ || (den === 2 ? world.plazaFar() : den ? world.denFar() : world.homeFar()); if (!far) world.focusOn(den === 2 ? { plaza: true } : den ? { den: true } : { home: true });
  try { const [m] = await Promise.all([den === 2 ? import('./plaza-door.js') : den ? import('./cat-door.js') : import('./home.js'), new Promise(r => setTimeout(r, far ? 0 : 620))]); home = m; if (S.page !== 'today' || S.car || S.gym) return; await fade(async () => { await home.open($('#home'), homeHooks, S.date, quick_); { const v = home.view(); stage.hold = true; try { await soak(v.scene, v.camera); } finally { stage.hold = false; } } S.home = true; S.den = +den || 0; homeH = home.hand(); chrome('home'); head(); }); track(den === 2 ? 'world_plaza' : den ? 'world_den' : 'world_home'); if (tap) home.tap(tap); } catch (e) { console.error(e); $('#home').hidden = true; if (den) home?.leave?.(); world.focusOn(null); toast(den === 2 ? '廣場打不開，再按一次' : den ? '貓窩打不開，再按一次' : '家打不開，再按一次'); } finally { S.homeBusy = false; }
}
function closeHome(show = true) { if (!S.home) return; if (show && home.dreaming()) return; S.home = S.den = false; homeH = null; closeSheet(); home.leave(); chrome(true); hud.x = null; lastFg = null; if (show) fade(() => { stage.show(world); if (S.stale) go(S.date); else world.focusOn(null); S.stale = false; }); head(); }
async function homeDay(d) { if (d === S.date) return; closeSheet(); S.date = d; S.events = store.day(d); S.stale = true; head(); await home.show(d); }

// ── 回家鍵：查理自己開回去，熄火收天線，車上的跳下來，屋頂掀開 ──
function goHome() { if (S.hallBusy || world.eaten) return; if (world.trip.busy) return world.trip.leave(true); if (S.home || S.homeBusy || S.car || S.gym || S.mode === 'month') return; buzz(); closeSheet(); world.drop(true); world.focusOn(null); const ok = () => world.home_ && S.page === 'today' && !S.car && !S.gym && !S.home && S.mode === 'road'; world.goHome(() => { const n = world.unload(); setTimeout(() => { if (ok()) openHome(); }, n ? 1050 : 480); }); }
$('#b-home').onclick = goHome;
wm.mapKey?.(world, app, { busy: () => S.page !== 'today' || S.home || S.homeBusy || S.hallBusy || S.car || S.gym || S.mode !== 'road' || S.win || world.eaten, close: () => closeSheet() }); // 看全圖（主編 2026-12-27）。?.：剛上線那幾分鐘，瀏覽器可能還留著舊的 world.js

// ── 美術館：查理停在草丘中央，點左邊走下去看畫、點右邊看雕塑；出來走原路，回到車旁邊 ──
// 開到門口才讀（主編 2026-12-26：「還是也做個讀取動畫？大地圖更穩」「就讓旁邊的小花小草慢慢讓路，查理緩緩停好車，四周漸漸白霧，讀取好了然後看向窗內畫」）。
// 停好 → 白霧圍上來 → 路先收起來、讀美術館 → 霧散，鏡頭已經在窗前往裡看（S.win）。點一下、按住或往上滑就走進去，左右滑看另一扇窗，往下滑或手機的返回就退回查理旁邊。走出來整間收掉
let hallJob = null; const hallMod = () => import('./hall.js'), hallReady = on => hallJob ||= (async () => { const m = await hallMod(); await m.prepare(on); await grown(breath); const o = m.outside(); hang(o.pics); seat(o.figs); world.lit_ = true; return m; })().catch(e => { hallJob = null; throw e; });
const hallShut = () => { hallJob = null; }, hallFar = () => { hang([]); stow(unseat(), [world.scene]); }; // 開遠了，玻璃裡面掛的也收
const PALE = '#ece8df', strolling = on => { app.classList.toggle('stroll', on); stage.resize(); if (stage.view === world && !stage.hold) stage.r.render(world.scene, world.camera); }; // 走路的時候整個畫面都是路
const mist = () => { const n = clamp((world.sky.lamp || 0) * 1.15 - .1, 0, 1), k = (a, b) => a + (b - a) * n; return { bg: [k(238, 150), k(235, 157), k(228, 173)], puff: k(.85, .34), night: 0 }; }; // 白霧，晚上暗一點才不刺眼
const hallFree = () => !(S.hallBusy || S.page !== 'today' || S.home || S.homeBusy || S.car || S.gym || S.mode === 'month' || world.trip.busy || world.eaten);
async function openHall(side) { // 還沒上去：先開上去停好，停好就會起霧。已經停著（剛走出來、剛退回來）：點哪邊就從哪邊進去
  if (!hallFree()) return; closeSheet(); world.drop(true); world.focusOn(null); if (!world.parked()) return world.goHall(); return hallAt(side, true);
}
function hallStop() { if (!hallFree() || sheet.classList.contains('on') || !S.ready || S.wait || stage.hold || stage.lazy) return false; hallAt(-1); } // 開上去停好了
async function hallAt(side, go) { // go：已經選好哪一邊，看一眼就走進去
  S.hallBusy = true; const c = world.car.group.position.clone().setY(.4).project(world.camera), at = [(c.x + 1) / 2 * stage.w, (1 - c.y) / 2 * stage.h], got = hallMod(); got.catch(() => { });
  try {
    world.settle(); await fog.show('haze', { gather: go ? 1.3 : 2, at, ...mist() }); stage.hold = true; world.gaze(side); strolling(true); const m = await got; m.from(side); clear(...world.near_); room(world, { up: true }); await breath(); // 霧蓋滿了：路上其他的先從顯示卡收掉
    await hallReady(); world.alone(true); for (let i = 0; i < 24; i++) world.tick(.05); await soak(world.scene, world.camera, () => { }, world.day.hallG); world.walk.t = 0; world.tick(.001); stage.r.render(world.scene, world.camera); await settled();
    S.win = { m, side }; m.atDoor(() => hallBack()); stage.hold = false; stage.draw(); const up = fog.lift(); if (go) { await up; await wait_(500); if (S.win) await hallIn(); }
  } catch (e) { console.error(e); toast('走不進去，再點一次'); await hallBack(true); }
}
const wait_ = ms => new Promise(r => setTimeout(r, ms));
async function hallIn() { // 從窗前走進去
  const w = S.win; if (!w || w.go) return; w.go = 1; const { m } = w;
  try { if (!quick()) await world.stepIn(); app.style.setProperty('--sky', PALE); await fade(async () => { m.from(w.side); await openPage('hall'); S.up = m.now; S.win = null; hallShut(); world.still_(); strolling(false); }); S.hallBusy = false; } catch (e) { console.error(e); toast('走不進去，再點一次'); await hallBack(true); }
}
async function hallOver() { const w = S.win; if (!w || w.go || w.t) return; w.t = 1; w.side = -w.side; await fade(() => { world.gaze(w.side); world.tick(.001); }); w.t = 0; } // 看另一扇窗
async function hallBack(bad) { // 不進去：退回查理旁邊，美術館收掉，路放回來
  const w = S.win; if (w?.go && !bad) return; if (w) w.go = 1; S.win = null; S.hallBusy = true; const m = w?.m || await hallMod().catch(() => null); m?.atDoor(null);
  try { if (!bad || !fog.up()) await fog.show('haze', { soft: 1, ...mist() }); stage.hold = true; world.still_(); strolling(false); hallShut(); m?.drop(); fog.at(.06); await bring(world, k => fog.at(.06 + .86 * k)); for (let i = 0; i < 40; i++) world.tick(.04); stage.r.render(world.scene, world.camera); await settled(); } catch (e) { console.error(e); }
  hud.x = null; lastFg = null; S.hallBusy = false; stage.hold = false; stage.draw(); fog.lift();
}
const winH = { // 窗前的手勢，跟裡面一樣：點、按住、往上滑是往前走，往下滑是退後，左右滑是轉
  down(e) { this.g = { x: e.clientX, y: e.clientY }; clearTimeout(this.t); this.t = setTimeout(() => { if (this.g) { this.g = null; hallIn(); } }, 340); },
  move(e) { const g = this.g; if (!g) return; const x = e.clientX - g.x, y = e.clientY - g.y; if (Math.hypot(x, y) < 26) return; this.g = null; clearTimeout(this.t); Math.abs(x) > Math.abs(y) ? hallOver() : y > 0 ? hallBack() : hallIn(); },
  up() { clearTimeout(this.t); if (this.g) { this.g = null; hallIn(); } },
};
export async function climb(side) { // 從裡面走上來
  S.hallBusy = true; strolling(true); app.style.setProperty('--sky', PALE); let up = Promise.resolve(); try { const m = await hallMod(); await fade(async () => { await openPage('today'); { const o = m.outside(); hang(o.pics); seat(o.figs); world.lit_ = true; } if (!quick()) up = world.stroll(side, -1); }); await up; } catch (e) { console.error(e); world.still_(); } finally { strolling(false); hud.x = null; lastFg = null; S.hallBusy = false; stage.draw(); }
}

// ── 刺青部位 ──
let gym = null, gymH = null;
export async function openGym() {
  if (S.gym || S.gymBusy) return; S.gymBusy = true; const tm = setTimeout(() => toast('身體載入中', 6000), 500);
  try { if (S.page !== 'today') { const f = S.from; await openPage('today'); S.from = f; } gym ||= await import('./spots.js'); closeSheet(); await gym.open($('#gym')); } catch (e) { console.error(e); toast('身體打不開，再按一次'); return; } finally { clearTimeout(tm); $('#toast').classList.remove('on'); S.gymBusy = false; }
  if (S.home) closeHome(false); S.gym = true; gymH = gym.hand(); chrome(false); app.style.setProperty('--fg', '#1a1a1a'); app.style.setProperty('--fg2', 'rgba(26,26,26,.6)'); app.style.setProperty('--sky', '#e4ddd0'); hud.x = null; lastFg = null; $('#date').innerHTML = '<b class="zt">刺青部位</b>'; track('world_spots');
}
const dateBack = () => { $('#date').innerHTML = '<b id="d-num"></b><span id="d-txt"></span>'; head(); };
function closeGym(show = true) { if (!S.gym) return; S.gym = false; gymH = null; closeSheet(); gym.leave(); chrome(true); if (show) stage.show(world); dateBack(); }
function chrome(k) { const on = k === true; if (!S.isle) bk?.hide(!on, k === 'home'); $('#scrub').style.opacity = on ? 1 : 0; $('#scrub').style.pointerEvents = on ? '' : 'none'; $('#b-month').hidden = $('#b-home').hidden = !on; $('#b-share').hidden = !k; $('#b-close').hidden = on; $('#cap').hidden = !on; app.classList.toggle('bodyon', !on && S.gym); }
$('#b-close').onclick = shut;
function shut() { const f = S.from; S.from = null; if (S.home) return closeHome(); S.gym ? closeGym(f !== 'home') : closeCar(); if (f === 'home') openHome(true); }

// ── 查理 ──
let car = null; J('data/charlie.json').then(c => { car = c; }).catch(() => { });
function openCar() {
  S.car = true; closeSheet(false); world.sheet = innerWidth < 900 ? 40 : 0; world.focusOn({ car: true, xray: false }); $('#odo').hidden = false; $('#xray').hidden = false; setX(0); chrome(false); track('world_charlie');
  const km = String(car?.odo || 0).padStart(6, '0'); $('#odo').innerHTML = [...km].map(() => `<span><i>${Array.from({ length: 10 }, (_, i) => i).join('<br>')}</i></span>`).join('') + '<em>km</em>'; requestAnimationFrame(() => requestAnimationFrame(() => [...km].forEach((d, i) => { $('#odo').children[i].firstChild.style.transform = `translateY(-${d * 10}%)`; })));
  $('#date').innerHTML = '<b class="zt">查理</b>';
}
function closeCar() { if (!S.car) return; S.car = false; closeSheet(false); world.car.highlight(null); world.focusOn(null); $('#odo').hidden = $('#xray').hidden = $('#dots').hidden = true; chrome(true); dateBack(); }
function setX(x) { document.querySelectorAll('#xray [data-x]').forEach(b => b.setAttribute('aria-pressed', b.dataset.x === String(x))); if (world.focus) world.focus.xray = !!x; $('#dots').hidden = false; $('#dots').innerHTML = (x ? XRAY : ['headlight', 'taillight', 'windshield', 'tire', 'body']).map(k => `<button data-p="${k}" aria-label="${PARTS[k][0]}" aria-pressed="false"></button>`).join(''); $('#dots').querySelectorAll('button').forEach(b => { b.onclick = () => openPart(b.dataset.p); }); closeSheet(); world.car.highlight(null); stage.draw(); }
document.querySelectorAll('#xray [data-x]').forEach(b => { b.onclick = () => setX(+b.dataset.x); });
// 車上的音響：跟家裡喇叭同一個播放器（主編 2026-12-24：「點開查理時也有播放器可按嗎」）
$('#xray')?.insertAdjacentHTML('beforeend', '<button id="b-mix" class="play" aria-label="DJ IOO"><svg viewBox="0 0 24 24"><path d="M7.5 5v14l11-7z"/></svg></button>'); if ($('#b-mix')) $('#b-mix').onclick = () => { closeSheet(); import('./mix.js').then(m => S.car && m.open(() => { if (S.car) world.sheet = innerWidth < 900 ? 40 : 0; stage.draw(); })).catch(e => { console.error(e); toast('沒有載到，再按一次'); }); };
const OUT = { headlight: [.45, .5, 1.5], taillight: [-.42, .6, -1.55], windshield: [0, .88, .6], tire: [.62, .24, 1.02], body: [0, .69, 1.05] }, v3 = new T.Vector3(), box = new T.Box3();
function placeDots() {
  const c = world.car, L = []; $('#dots').querySelectorAll('button').forEach(b => {
    const k = b.dataset.p; if (OUT[k]) v3.set(...OUT[k]); else { box.setFromObject(c.partMeshes[k]); box.getCenter(v3); c.group.worldToLocal(v3); if (k === 'brake') v3.set(.52, .24, 1.05); if (k === 'shock') v3.set(-.43, .55, 1.02); if (k === 'exhaust') v3.set(-.36, .22, -1.28); if (k === 'axle') v3.set(-.3, .24, 1.02); if (k === 'seat') v3.set(.27, .65, -.1); }
    c.group.localToWorld(v3); const d = v3.distanceTo(world.camera.position); v3.project(world.camera); const q = { b, x: (v3.x + 1) / 2 * stage.w, y: (1 - v3.y) / 2 * stage.h }; const vis = OUT[k] ? facing(k) : true; b.style.opacity = vis ? 1 : 0; b.style.pointerEvents = vis ? '' : 'none'; b.style.zIndex = Math.round(1000 - d * 10); if (vis) L.push(q);
  });
  for (let n = 0; n < 14; n++) for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { const a = L[i], b = L[j]; let dx = b.x - a.x, dy = b.y - a.y, r = Math.hypot(dx, dy); if (r >= 31) continue; if (r < .5) { dx = 1; dy = i - j; r = Math.hypot(dx, dy); } const m = (31 - r) / 2 / r * .8; a.x -= dx * m; a.y -= dy * m; b.x += dx * m; b.y += dy * m; } // 太擠就互相讓開
  L.forEach(q => { q.b.style.left = q.x + 'px'; q.b.style.top = q.y + 'px'; });
}
const N3 = { headlight: [.3, .2, 1], taillight: [-.3, .2, -1], windshield: [0, .8, .6], tire: [1, 0, .2], body: [0, 1, .2] }, n3 = new T.Vector3();
function facing(k) { n3.set(...N3[k]).applyQuaternion(world.car.group.quaternion); return n3.dot(V4.copy(world.camera.position).sub(world.car.group.position).normalize()) > .02; }
const V4 = new T.Vector3();
function openPart(k) {
  if (!PARTS[k]) return; world.car.highlight(k); $('#dots').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', b.dataset.p === k)); const st = car?.parts?.[k], P = k === 'body' ? car?.pics || [] : [];
  openSheet(`<h2>${PARTS[k][0]}</h2>${st ? `<div class="fold">${esc(st)}</div>` : ''}<p>${PARTS[k][1]}</p>${album(P)}`, () => { world.car.highlight(null); $('#dots').querySelectorAll('button').forEach(b => b.setAttribute('aria-pressed', false)); world.sheet = 40; stage.draw(); }); fill(sbody, P, aside(world.car.group));
}

// ── 整個月 ──
let monthN = 0; // 先把整個月備好再換過去，換過去那一下才不會頓
async function openMonth(m = S.date.slice(0, 7)) { closeCar(); closeSheet(); const L = store.last(); const k = ++monthN, w = () => [S.page, S.home, S.gym, S.car].join(), was = w(); month.set(m, store.month(m), L); await soak(month.scene, month.camera); if (k !== monthN || w() !== was) return; S.mode = 'month'; $('#b-home').hidden = true; bk?.hide(true); world.lift(); S.date = m === S.date.slice(0, 7) ? S.date : store.dates.find(d => d.startsWith(m)) || m + '-01'; stage.show(month); $('#mlabels').hidden = false; $('#scrub').hidden = true; $('#cap').hidden = true; app.style.setProperty('--fg', '#1a1a1a'); app.style.setProperty('--sky', '#dfe7e6'); hud.x = null; lastFg = null; $('#b-month').setAttribute('aria-pressed', 'true'); head(); }
function closeMonth(date) { if (S.mode !== 'month') return; S.mode = 'road'; $('#b-home').hidden = false; bk?.hide(false); $('#mlabels').hidden = true; $('#scrub').hidden = false; $('#cap').hidden = false; stage.show(world); $('#b-month').setAttribute('aria-pressed', 'false'); go(date || S.date); }
function shiftMonth(n) { const [y, m] = S.date.split('-').map(Number), d = new Date(y, m - 1 + n, 1), k = `${d.getFullYear()}-${pad(d.getMonth() + 1)}`; if (!store.dates.some(q => q.startsWith(k))) return; openMonth(k); }
function labels(L) { const el = $('#mlabels'); if (el.children.length !== L.length) el.innerHTML = L.map(q => `<span class="${q.now ? 'now' : ''}">${q.d}</span>`).join(''); L.forEach((q, i) => { const s = el.children[i]; s.style.transform = `translate(${q.x.toFixed(1)}px,${q.y.toFixed(1)}px) translateX(-50%)`; s.className = q.now ? 'now' : ''; }); }
$('#b-month').onclick = () => S.mode === 'month' ? closeMonth() : openMonth();

// ── 分享、加到主畫面、網站 ──
let ask = null; addEventListener('beforeinstallprompt', e => { e.preventDefault(); ask = e; });
const NAMES = { tattoo: '試貼', hear: '聲音', sound: '聲音台', creature: '合成獸', tarot: '塔羅桌', stars: '星盤', books: '文字作品', art: '畫作', ink: '刺青作品', wall: '照片' };
export const here = () => LIVE + 'world/' + (S.page !== 'today' ? '#' + S.page : S.gym ? '#spots' : S.home ? (S.den === 2 ? '#dogs' : S.den ? '#cats' : '#home') : '');
const pics = {}, pic = src => pics[src] ||= fetch(BASE + src).then(r => { if (!r.ok) throw 0; return r.blob(); }).then(b => (pics[src].b = b)).catch(() => { delete pics[src]; }); // 限動圖先載好，按下去才能馬上叫出分享面板
async function story(how, src, u, file) { // IG 限動：一張直式的圖，網址另外複製好，在 IG 用「連結」貼紙貼上
  const say = t => { how.hidden = false; how.textContent = t; }, b = pics[src]?.b; track('world_story', { url: u }); navigator.clipboard?.writeText(u).catch(() => { }); if (!b) { say('圖片準備中，請再按一次。'); return void pic(src); }
  const f = new File([b], file, { type: 'image/jpeg' }); if (navigator.canShare?.({ files: [f] })) { say('網址複製好了。選 Instagram 的限時動態，再加「連結」貼紙貼上。'); try { await navigator.share({ files: [f] }); } catch (e) { if (e?.name !== 'AbortError') say('沒有分享出去，再按一次。'); } }
  else { const a = document.createElement('a'); a.href = URL.createObjectURL(b); a.download = file; document.body.append(a); a.click(); a.remove(); say('限動圖下載好了，網址也複製好了。'); }
}
const inApp = () => matchMedia('(display-mode:standalone)').matches || navigator.standalone;
const shareRow = add => `<div class="lib-top sh-r"><button class="pill dark" data-s>分享</button><button class="pill" data-st>分享到限動</button>${add && !inApp() ? '<button class="pill" data-i>加到主畫面</button>' : ''}</div><p class="how" hidden></p>`;
function bindShare(b, name, u, src, file) {
  pic(src); const how = b.querySelector('.how'); b.querySelector('[data-s]').onclick = () => share(name, u); b.querySelector('[data-st]').onclick = () => story(how, src, u.split('#')[0], file);
  const i = b.querySelector('[data-i]'); if (i) i.onclick = async () => { if (ask) { ask.prompt(); ask = null; return; } how.hidden = false; how.textContent = /iphone|ipad|macintosh/i.test(navigator.userAgent) ? '按瀏覽器的分享鍵，選「加入主畫面」。' : '按瀏覽器右上角的選單，選「加到主畫面」。'; };
}
// 試貼、DJ 台、抽塔羅、星盤各自的分享：網址是單獨那一頁，限動圖也是那一頁的
const TOOL = { tattoo: ['刺青試貼', 'try'], sound: ['DJ 台', 'dj'], creature: ['合成獸', 'beast'], tarot: ['抽塔羅', 'draw'], stars: ['星盤', 'stars'] };
export const UP = '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v6h14v-6"/></svg>';
export function tell(k) { const [name, d] = TOOL[k], u = `${LIVE}${d}/`; bindShare(openSheet(`<div class="tell"><img alt="${name}的限動圖" src="${BASE}${d}/story.jpg"><div><h2>${name}</h2><p>${u.slice(8, -1).replace('/', '/<wbr>')}</p>${shareRow(self.START === k && !document.documentElement.classList.contains('emb'))}</div></div>`), name, u, `${d}/story.jpg`, `hundred-${d}.jpg`); }
$('#b-share').onclick = () => {
  const L = [['index.html', '侯百千', '首頁'], ['works.html', '作品集', '畫作、刺青'], ['news/', '百千報', '每天一期'], ['writing.html', '文字', '散文、小說、詩、報導'], ['sound.html', '聲音', '混音、活動'], ['tarot.html', '塔羅與占星', '占卜、課程、星盤']], b = openSheet(`<h2>百千世界</h2>${shareRow(true)}<div class="p-list">${L.map(([u, t, d]) => `<a href="${BASE + u}" target="_blank" rel="noopener"><span>${d}</span>${t}</a>`).join('')}</div><div class="cta"><button class="pill dark" data-book="tattoo">約刺青</button><button class="pill dark" data-book="tarot">約塔羅、占星</button></div><p class="note">你在這裡輸入的生日、上傳的圖和聲音，只留在你自己的手機。</p>`);
  bindShare(b, '百千世界', here(), 'world/story.jpg', 'hundred-world.jpg');
};

// ── 手指 ──
const gl = $('#gl'), P = new Map(); let g0 = null;
export const handlers = {}; // 試貼、塔羅、星盤、書裡的島接手畫布手勢
const DOWN = { t: 0 }, xy = e => { const r = gl.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top]; };
function drive(x, y) { if (sheet.classList.contains('on')) closeSheet(); world.press(x, y); }
function road(e, x, y) { if (world.trip.busy || S.hallBusy || world.eaten) return; // 路上：按住地上就開；按住丸丸三分之一秒拎起來；點到東西就打開
  const open = sheet.classList.contains('on'), h = open ? { sheet: true } : world.pick(x, y); g0 = { x, y, t: e.timeStamp, h, m: 0, still: world.rest, hm: world.home_ }; clearTimeout(DOWN.t); if (!h && world.low < .1) { g0.on = 1; return drive(x, y); }
  if (h?.pet) world.calm(h.pet); const g = g0; DOWN.t = setTimeout(() => { if (g0 !== g || g.m > 9 || P.size !== 1) return; if (h?.pet) { g.grab = 1; world.grab(g.cx ?? x, g.cy ?? y, h.pet); buzz(); } else if (!h?.car) { g.on = 1; drive(g.cx ?? x, g.cy ?? y); } }, !h ? 130 : h.pet ? 330 : g.still ? 550 : 280); // 停著的時候按在東西上久一點也算點；開到一半的照舊，按住就是開車
  // 低著頭的時候，等一下第二根手指再開
}
function roadMove(x, y) { const g = g0; g.cx = x; g.cy = y; g.m = Math.max(g.m, Math.hypot(x - g.x, y - g.y)); if (g.grab) return world.carry(x, y); if (!g.on && g.m > (g.h && g.still ? 14 : 9)) { clearTimeout(DOWN.t); g.on = 1; } if (g.on) drive(x, y); }
function roadUp(e, x, y) { const g = g0; clearTimeout(DOWN.t); if (g.grab) { buzz(); const H = world.holding; return g.m < 22 && !(H?.seat && H.was !== 'ride') ? world.hop() : world.drop(); } const T_ = e.timeStamp - g.t; if (g.on) return T_ < 260 && g.m <= 9 ? world.go(g.x, g.y) : world.lift(); if (!g.h) return world.go(g.x, g.y); if (T_ < 620) tap(g.x, g.y); }
gl.addEventListener('pointerdown', e => { try { gl.setPointerCapture(e.pointerId); } catch { } P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (S.win) return winH.down(e); if (S.gym) return gymH.down(e, P); if (S.home) return homeH?.down(e, P); if (S.page !== 'today') return handlers[S.page]?.down?.(e, P); if (S.isle) return world.trip.state === 'isle' ? S.isle.down(e, P) : 0; const v = S.mode === 'month' ? month : world; v.held = true; month.v = 0;
  if (P.size === 2) { clearTimeout(DOWN.t); if (g0?.grab) return; g0?.still && e.timeStamp - g0.t < 300 ? world.halt(g0.hm) : world.lift(); g0 = pinch0(); return; } if (P.size > 2) return;
  if (S.mode === 'road' && !S.car) return road(e, ...xy(e)); g0 = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, t: performance.now(), axis: null, vy: 0, vx: 0 }; });
gl.addEventListener('pointermove', e => {
  if (!P.has(e.pointerId)) return; P.set(e.pointerId, { x: e.clientX, y: e.clientY }); if (S.win) return winH.move(e); if (S.gym) return gymH.move(e, P); if (S.home) return homeH?.move(e, P); if (S.page !== 'today') return handlers[S.page]?.move?.(e, P); if (S.isle) return S.isle.move(e, P); if (!g0) return;
  if (P.size === 2 && g0.pinch && stoop()) return; if (P.size === 2 && g0.pinch) { const [a, b] = [...P.values()], r = Math.hypot(a.x - b.x, a.y - b.y) / g0.pinch; if (r < .72 && S.mode === 'road' && !S.car) { g0 = null; openMonth(); } else if (r > 1.35 && S.mode === 'month') { g0 = null; const h = month.pick((a.x + b.x) / 2, (a.y + b.y) / 2); closeMonth(store.by[h?.date] ? h.date : undefined); } return; }
  if (g0.pinch) return; if (g0.m != null) return roadMove(...xy(e)); const dx = e.clientX - g0.lx, dy = e.clientY - g0.ly, X = e.clientX - g0.x, Y = e.clientY - g0.y; if (!g0.axis && Math.hypot(X, Y) > 7) g0.axis = Math.abs(X) > Math.abs(Y) * 1.15 ? 'x' : 'y'; const dt = Math.max(1, performance.now() - (g0.pt || g0.t)); g0.vy = .7 * g0.vy + .3 * (dy / dt * 1000); g0.vx = .7 * g0.vx + .3 * (dx / dt * 1000); g0.pt = performance.now(); g0.lx = e.clientX; g0.ly = e.clientY;
  if (S.car) { if (g0.axis) world.turn(dx, dy); } else if (g0.axis === 'y' && S.mode === 'month') month.drag(-dy);
});
const up = e => {
  if (!P.has(e.pointerId)) return; P.delete(e.pointerId); if (S.win) return winH.up(e); unpinch(); if (S.gym) return gymH.up(e, P); if (S.home) return homeH?.up(e, P); if (S.page !== 'today') return handlers[S.page]?.up?.(e, P); if (S.isle) return world.trip.state === 'isle' ? S.isle.up_(e, P) : 0; const v = S.mode === 'month' ? month : world; if (!P.size) v.held = false; if (!g0 || g0.pinch) { if (!P.size) g0 = null; return; } const g = g0; if (g.m != null) { if (P.size) return; if (S.mode === 'road' && !S.car) roadUp(e, ...xy(e)); else world.lift(); g0 = null; return; } g0 = null; const X = e.clientX - g.x;
  if (!g.axis) { if (performance.now() - g.t < 500) tap(...xy(e)); return; }
  if (S.car || S.mode !== 'month') return; const old = performance.now() - (g.pt || 0) > 90;
  if (g.axis === 'x') { if (Math.abs(X) > 56 || Math.abs(g.vx) > 420) shiftMonth(X < 0 ? 1 : -1); } else if (!old) month.fling(-g.vy);
};
const gone = () => { clearTimeout(DOWN.t); unpinch(); if (g0?.grab) world.drop(true); else world.lift(); g0 = null; world.held = month.held = false; };
gl.addEventListener('pointerup', up); gl.addEventListener('pointercancel', e => { P.delete(e.pointerId); if (!P.size) { gone(); handlers[S.page]?.up?.(e, P); } }); addEventListener('blur', () => { world.keys = null; }); addEventListener('visibilitychange', () => { if (document.hidden && S.page === 'today') { P.clear(); gone(); } });
gl.addEventListener('gesturestart', e => e.preventDefault()); gl.addEventListener('wheel', e => { e.preventDefault(); if (S.gym) return gymH.wheel(e); if (S.home) return homeH?.wheel(e); if (S.page !== 'today') return handlers[S.page]?.wheel?.(e); if (S.isle) return S.isle.wheel(e); if (S.car || S.hallBusy || world.trip.busy) return; if (S.mode === 'month') month.drag(e.deltaY); else { closeSheet(); world.drag(e.deltaY * .9); } }, { passive: false });
// 兩指：張開是低頭看，低著的時候兩指一起拖可以左右、上下看一點；合起來回到高處，本來就在高處再合才是整個月
const two = () => { const [a, b] = [...P.values()]; return [Math.hypot(a.x - b.x, a.y - b.y) || 1, (a.x + b.x) / 2, (a.y + b.y) / 2]; }, pinch0 = () => { const [r, x, y] = two(), q = world.dip; return { pinch: r, x2: x, y2: y, w: q.w, a: q.aw, e: q.ew }; };
function stoop() { if (S.mode !== 'road' || S.car || S.hallBusy) return false; const [r, x, y] = two(); if (!g0.lo) { if (!(world.low > .02 && world.rest) && !(r / g0.pinch > 1.07 && world.rest)) return false; if (world.low < .02) world.peer(x, y); g0 = Object.assign(pinch0(), { lo: 1 }); world.pinch = 1; }
  if (!world.rest) return true; world.stoop(g0.w + Math.log2((r + 70) / (g0.pinch + 70)) * 1.3, g0.a - (x - g0.x2) / stage.w * 1.5, g0.e + (y - g0.y2) / stage.h * 1.3); return true; }
const unpinch = () => { if (world.pinch) { world.pinch = 0; stage.draw(); } };
function tap(x, y) {
  if (S.mode === 'month') { const h = month.pick(x, y); if (h && store.by[h.date]) closeMonth(h.date); return; }
  const h = world.pick(x, y); if (S.car) { if (h?.part === 'hood') { world.lid(); buzz(); } else if (h?.part) openPart(h.part); else if (sheet.classList.contains('on')) closeSheet(); else closeCar(); return; }
  if (!h || sheet.classList.contains('on')) return closeSheet(); if (h.hood) { buzz(); return world.lid(); } if (h.car) return openCar(); if (h.dog) return openDog(); if (h.pet) { const q = world.book.W.hots.find(b => b.g === h.pet.g); return q && world.book.touch(q); } if (h.being) return world.book.touch(h.being); if (h.gym) return openGym(); if (h.home) return openHome(); if (h.den) return openDen(); if (h.plaza) return openPlaza(); if (h.hall) return openHall(h.hall); openSpot(h.spot);
}
const sc = $('#scrub'); const scr = e => { const r = sc.getBoundingClientRect(); closeSheet(); world.scrub(clamp((e.clientY - r.top) / r.height, 0, 1) * world.max()); }; sc.addEventListener('pointerdown', e => { sc.setPointerCapture(e.pointerId); scr(e); }); sc.addEventListener('pointermove', e => { if (e.buttons) scr(e); });
addEventListener('keydown', e => { if (S.win && WIN[e.key]) { e.preventDefault(); return WIN[e.key](); } if (reading() || S.hallBusy || S.page !== 'today' || e.target.matches?.('input,textarea')) return; const k = e.key; if (S.home) { if (k === 'Escape') sheet.classList.contains('on') ? closeSheet() : closeHome(); if (S.den) return; if (k === 'ArrowLeft') homeHooks.shift(-1); if (k === 'ArrowRight') homeHooks.shift(1); return; } if (S.gym) { if (k === 'Escape') sheet.classList.contains('on') ? closeSheet() : shut(); return; } if (k === 'Escape') { S.car ? closeCar() : S.mode === 'month' ? closeMonth() : closeSheet(); } else if (S.mode === 'month') { if (k === 'ArrowLeft') shiftMonth(-1); if (k === 'ArrowRight') shiftMonth(1); } else if (!S.car && KEY[k]) { e.preventDefault(); keys.add(k); steer(); } });
const WIN = { ArrowUp: () => hallIn(), Enter: () => hallIn(), ArrowDown: () => hallBack(), Escape: () => hallBack(), ArrowLeft: () => hallOver(), ArrowRight: () => hallOver() }, KEY = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }, keys = new Set(), steer = () => { let x = 0, z = 0; keys.forEach(k => { x += KEY[k][0]; z += KEY[k][1]; }); if (x || z) { closeSheet(); world.keys = [x, z]; stage.draw(); } else { world.keys = null; world.lift(); } }; addEventListener('keyup', e => { if (keys.delete(e.key)) steer(); });

// ── 換頁 ──
const mods = {};
export async function openPage(p, opt) {
  if (p === 'today' && S.dirty) { history.replaceState(null, '', location.pathname + location.search); return self.START ? location.assign(BASE + 'world/') : location.reload(); } if (p === 'today') S.seen = true;
  if (p === 'today' && S.deck) { S.deck = false; S.skip = true; try { await openPage('today'); } finally { S.skip = false; } return openHome(true); } S.deck = false; if (p === 'today' && S.hear) { S.hear = false; return openPage('hear'); } S.hear = false; // 從家裡進去的，離開就回家裡
  if (p === 'today') { if (S.page === 'today') { S.from = null; if (S.home) closeHome(); else if (S.gym) closeGym(); else if (S.car) closeCar(); else if (S.mode === 'month') closeMonth(store.last()); else if (S.date !== store.last()) go(store.last(), 1); else if (world.trip.busy) world.trip.leave(false); else world.toNow(); closeSheet(); return; } }
  else if (!mods[p]) { const tm = setTimeout(() => toast('載入中', 8000), 500); try { const m = p === 'art' || p === 'ink' ? (await import('./gallery.js')).page(p === 'art' ? 'p' : 't') : await import({ tattoo: './tattoo.js', hear: './hear.js', sound: './sound.js', creature: './creature.js', tarot: './tarot.js', stars: './stars.js', books: './books.js', wall: './wall.js', hall: './hall.js' }[p]); await m.init?.($('#p-' + p)); mods[p] = m; } finally { clearTimeout(tm); $('#toast').classList.remove('on'); } }
  if (p !== 'today') { world.trip.quit(); bk?.hide(true); } S.from = null; if (S.home) { const st = S.stale; closeHome(false); if (st) { S.stale = false; S.late = true; } else world.focusOn(null); } closeGym(false); closeCar(); closeSheet(); if (S.page !== p) { mods[S.page]?.leave?.(); track('world_page', { page: p }); } S.page = p; document.querySelectorAll('.page').forEach(q => { q.hidden = q.dataset.page !== p; }); document.querySelectorAll('#nav button').forEach(b => b.dataset.go === (p === 'sound' || p === 'creature' ? 'hear' : p) ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current'));
  if (p === 'today') { if (S.mode !== 'month') bk?.hide(false); stage.show(S.skip ? null : S.mode === 'month' ? month : world); if (!S.out) { S.late = false; fog.show('map', { soft: 1 }).then(() => { stage.hold = true; return setOut(() => go(S.date, 0, { intro: true }), stage.soft || navigator.connection?.saveData); }); } else if (S.late) { S.late = false; go(S.date, 0, { intro: true }); } } else mods[p].enter?.(opt);
}
document.querySelectorAll('#nav button').forEach(b => { b.onclick = () => { S.hear = false; openPage(b.dataset.go).catch(e => { console.error(e); toast('這一頁打不開，再按一次'); }); }; });
export async function toRoad(k, q_) { // 小冊點了只在路上的那幾段（野溪、海、石頭路）：查理停在旁邊，之後自己開。在動物世界遇見的：直接過河進去，到牠旁邊
  for (let i = 0; i < 200 && !(S.ready && world.book?.side); i++) await new Promise(r => setTimeout(r, 100)); if (q_?.s === 'zoo') { world.d.stop(); world.line = null; world.book.toZoo(); return (await import('./tome.js')).zoo(q_.z); } const t = world.book?.side?.[k.slice(2)]; if (!t) return; const p = t.at?.(3.2), q = t.at?.(2.2); /* 石頭路兩邊是樹，停在路中間、順著路 */ const [x, z] = p || trip.near(t.x, t.z + 3.4, (x, z) => world.free(x, z, 1.05) && !world.day.wet(x, z, .2) && !world.day.onHill(x, z, .5)) || [t.x, t.z + 5]; world.d.stop(); world.line = null; world.d.put(x, z, p ? Math.atan2(q[0] - p[0], q[1] - p[1]) : Math.PI - .5); world.snap(); world.trackCut(); world.placeDog(z); stage.draw();
}
export const hear = k => openPage(k).then(() => { S.hear = true; }); // 從「聲音」那張桌子點進去的，離開就回到桌子前面

// ── 開場 ──
const HASH = { spots: () => openGym(), home: () => openHome(true), cats: () => openDen(true), dogs: () => openPlaza(true), calendar: () => openHome(true, 'door'), charlie: () => openCar(), mix: () => openHome(true, 'speaker'), hall: () => stage.soft || openHall() }; // hall：查理自己開到美術館（首頁百千NEWS 的新作品）
addEventListener('news-hall', () => HASH.hall()); // 世界裡的百千NEWS 點新作品
store.on(async w => {
  if (w === 'ready') {
    await Promise.race([Promise.all([document.fonts?.load('600 40px "Cormorant Garamond"', '0123456789'), document.fonts?.load('600 40px "Noto Serif TC"', '百千')]).catch(() => { }), new Promise(r => setTimeout(r, 1800))]);
    const h = location.hash.slice(1), a = h.match(/^(\d{8}-\d{4}(?:-en)?)(?:-([a-z0-9]+))?$/); if (a) { const id = a[1].replace('-en', ''); a[1] = store.issues.find(p => p.id.replace('-en', '') === id)?.id || a[1]; } if (BACK && !store.by[BACK.d]) BACK = null; S.date = BACK ? BACK.d : a ? dayOf(a[1]) : store.last(); if (!store.by[S.date]) S.date = store.last(); const boot = () => { $('#boot').classList.add('off'); setTimeout(() => $('#boot').remove(), 700); }, plain = stage.soft || navigator.connection?.saveData;
    const wk = h.match(/^(?:tattoo-)?(P\d{3})$/i), st = BACK ? null : self.START || (wk ? 'tattoo' : NAMES[h] ? h : null); // 單獨的工具頁（/try/、/dj/、/beast/、/draw/、/stars/），或網址指定某一頁、某一張圖
    if (st) { S.late = true; head(); try { await openPage(st, wk ? { work: wk[1].toUpperCase() } : st === 'tattoo' && /(^|-)lay$/.test(h) ? { lay: 1 } : undefined); stage.hold = false; fog.lift(); return boot(); } catch (e) { console.error(e); S.late = false; } }
    free(); S.seen = true; const at = a ? store.day(S.date).findIndex(e => e.id === 'press-' + a[1]) : -1; await setOut(async () => { await go(S.date, 0, BACK ? { at: BACK.w } : { intro: true, nowIndex: at >= 0 ? at : null }); if (BACK && SEATS[BACK.w[4]] && world.maru?.mode !== 'ride') world.maru?.sitOn(BACK.w[4], .02); }, plain, BACK); boot();
    if (BACK) { BACK = null; } else if (a?.[2]) openArt(`${a[1]}-${a[2]}`); else if (a) { // 從百千報來的：開到那一期旁邊停下，打開目錄
      const q = world.day.spots.find(s => s.e.id === 'press-' + a[1]); if (q) { setTimeout(() => { if (S.page === 'today' && !S.home && !S.car && S.date === dayOf(a[1]) && !sheet.classList.contains('on')) openSpot(q); }, quick() ? 0 : 1500); }
    } else if (HASH[h]) HASH[h](); else if (!mem.get('drive')) hint();
  }
  if (w === 'day' && !S.home && !world.trip.busy && S.mode === 'road' && !S.car && !S.gym && S.page === 'today' && !reading() && store.issues.length !== S.n) { const L = store.last(); if (L > S.date && world.day.canon(world.d.z) < 4) go(L); }
});
S.date = today(); stage.hold = true; world.setDay(S.date, [], { dry: true }); stage.show(world); stage.base = world.scene; fog.at(.08); store.init(); if (!self.START && !stage.soft && !navigator.connection?.saveData) import('./land.js').then(m => m.ready()).catch(() => { }); // 先讀不用等的
// ── 出門以前：路、丸丸、草丘、路上的角色，全部讀完、每一樣都先畫過一次，霧才散開 ──
// 這一趟點得到的照片、家裡和夢裡的程式：先下載好放著，走進去、點開才展開（主編 2026-12-26「既然都要讀取畫面了，就盡量都讀到」）
const dogs = () => store.dog.pics.map(p => 'photo/' + p.f), ahead = () => [...bk?.shots?.(world.book?.W.hots || []) || [], () => import('./home.js'), () => import('./nap-dream.js'), 'data/home.json', 'data/wall.json', 'art/w/index.json', 'works/index.json', 'skin/blue.webp', `fog/${world.sky.lamp > .5 ? 'night' : 'day'}-u.webp`, 'beast/wild.json', ...dogs()]; // 後面兩個：過書橋、換日子和丸丸的照片用
async function setOut(go_, plain, was) { if (S.out) return; S.out = 1; // 從單獨的工具頁走到路上的，也是這時候才準備
  const t = performance.now(), late = ms => new Promise(r => setTimeout(r, Math.max(0, ms - (performance.now() - t))));
  try {
    fog.at(.16); await breath(); world.wake(); fog.at(.24); await breath(); await go_(); fog.at(.3);
    if (!plain) { const p = [0, 0, 0], see = () => fog.at(.3 + .32 * p[0] + .28 * p[1] + .08 * p[2]); await grown(breath); p[0] = .3; see(); await Promise.race([people(k => { p[0] = .3 + .7 * k; see(); }), late(20000)]); if (was) world.land(); world.tick(.001); const got = fetched(ahead(), k => { p[2] = k; see(); }); await soak(world.scene, world.camera, k => { p[1] = k; see(); }); await Promise.race([got, late(30000)]); } // 網路很慢就先出門，剩下的路上再補。美術館開到門口才讀
    if (was && !trip.shy) { await Promise.race([resume(was, plain).catch(e => { console.error(e); }), new Promise(r => setTimeout(r, 20000))]); stage.hold = true; const v = stage.view; if (v?.scene && v.camera) await bring(v); /* 回到的不是路上，那邊也先備好 */ }
  } catch (e) { console.error(e); }
  S.ready = true; const v = stage.view; v?.tick(.001); if (!plain && v) { v.paint ? v.paint(stage.r) : stage.r.render(v.scene, v.camera); await settled(); } mark(); setTimeout(() => { trip.ok(); mark(); }, 20000); fog.at(1); stage.hold = false; stage.draw(); fog.lift();
}
function hint() { // 第一次來：光點示範一次（coach.js），沒有字。讀螢幕的人聽得到一句
  const el = $('#hint'); try { if (localStorage.getItem('bwp.coach')) return; } catch { } el.hidden = false; setTimeout(() => { el.hidden = true; }, 20000); import('./coach.js').then(m => m.show(world, () => S.ready && S.page === 'today' && S.mode === 'road' && !S.home && !S.car && !S.gym && !S.isle && !S.win && !S.homeBusy && !S.hallBusy && !sheet.classList.contains('on') && !app.classList.contains('lfon') && !document.querySelector('.hn'))).catch(() => { });
}
// 路先出來，角色和場景在背後慢慢放上去。單獨的工具頁沒走到路上就不載；沒有 3D 加速、開了省流量的也不載
let came = 0;
async function people(on = () => { }) { if (came || stage.soft || navigator.connection?.saveData) return; came = 1; try { const [m, b, k] = await Promise.all([import('./road-book.js'), import('./tome.js'), import('./books.js')]); bk = b; b.source(k.piece); bui = await b.road(); if (S.page !== 'today' || S.home || S.gym || S.car || S.mode !== 'road') b.hide(true, !!S.home); const rb = new m.RoadBook(world, { near: q => bui.near(q), say: (...a) => bui.say(...a) }); world.book = rb; await rb.fill(breath, on); import('./land.js').then(m => m.ready()).catch(() => { }); kit = Promise.all(['cab', 'land-places', 'land-cast', 'drive'].map(k => import(`./${k}.js`))).then(([c, p, q, d]) => { cab = c; tourKit = { road: p.road, at: p.at, ground: p.ground, SEA: p.SEA, CAST: q.CAST, plan: d.plan, Lane: d.Path }; }).catch(() => { }); } catch (e) { came = 0; console.error(e); } }
window.__bw = { openHome, openDen, openPlaza, closeHome, openDog, homeView: () => home?.view?.(), openGym, closeGym, world, month, S, store, go, openCar, openMonth, openPage, setX, openPart, openArt, shutReader, openSpot, gym: () => gym };
