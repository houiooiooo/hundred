// 預約：把訪客剛才選的部位、尺寸、圖、日期、生日帶到預約表單。資料放在他自己的瀏覽器裡，不寫在網址上。
import { BASE, J, today, addDays, pad } from './store.js';
import { openSheet, esc } from './app.js';
export const WK = '日一二三四五六', wd = d => WK[new Date(d + 'T00:00:00').getDay()], md = d => self.bwLang?.get() === 'en' ? `${+d.slice(8, 10)} ${'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ')[d.slice(5, 7) - 1]}` : `${+d.slice(5, 7)}/${+d.slice(8, 10)}`, long = d => `${+d.slice(5, 7)}月${+d.slice(8, 10)}日（${wd(d)}）`;
export const track = (n, p = {}) => { try { window.gtag?.('event', n, p); } catch { } };
let day = null; export const picked = () => day;
export function book(kind, o = {}) { // kind：tattoo、tarot、astro
  const d = { ...o }; if (day && !d.time) d.time = long(day); if (self.bwLang?.get() === 'en') for (const k of ['time', 'place', 'btime', 'bplace', 'bdate']) if (d[k]) { const e = self.bwLang.tr(d[k]); if (e !== d[k]) d[k] = `${e}（${d[k]}）`; } /* 英文的人看得懂，主編收到的還是有中文 */ try { localStorage.setItem('hundred-book', JSON.stringify({ t: Date.now(), kind, ...d })); } catch { } track('world_book', { kind });
  const u = BASE + (kind === 'tattoo' ? 'tattoo-booking.html' + (o.ref ? '?ref=' + o.ref : '') : 'tarot-booking.html'); const w = window.open(u, '_blank', 'noopener'); return w;
}
// 有空的日子：只有日期。live 是主編 Google 帳號裡的小程式，照行事曆算；連不上就用檔案裡的
const tidy = c => ({ to: c.to, days: c.days.filter(d => d >= today()) }), none = { to: null, days: [] }; let F = null, C0 = null; const file = () => C0 ||= J('data/free.json').catch(() => { C0 = null; return none; });
export const free = () => F ||= file().then(async c => { if (c.live) try { const n = await Promise.race([J(c.live), new Promise((_, no) => setTimeout(no, 6000))]); if (n?.days) return { ...c, ...n }; } catch { } return c; }).then(tidy);
export const soon = () => Promise.race([free(), new Promise(r => setTimeout(r, 600)).then(file).then(tidy)]); // 進門的時候不等太久
const grid = (y, m, D, to) => { const n = new Date(y, m, 0).getDate(), f = new Date(y, m - 1, 1).getDay(), T = today(); return `<div class="cal"><h3>${m} 月</h3><div class="cal-g">${[...WK].map(w => `<i>${w}</i>`).join('')}${'<s></s>'.repeat(f)}${Array.from({ length: n }, (_, i) => { const d = `${y}-${pad(m)}-${pad(i + 1)}`, on = D.has(d); return on ? `<button data-d="${d}" aria-pressed="${d === day}" aria-label="${long(d)} 有空">${i + 1}</button>` : `<span${d < T || d > to ? ' class="p"' : ''}>${i + 1}</span>`; }).join('')}</div></div>`; };
export async function calendar(close) { // 哪幾天有空
  const c = await free(), D = new Set(c.days), T = today(), ms = []; for (let d = T.slice(0, 7); d <= (c.to || T).slice(0, 7);) { ms.push(d); const [y, m] = d.split('-').map(Number); d = m === 12 ? `${y + 1}-01` : `${y}-${pad(m + 1)}`; }
  if (day && !D.has(day)) day = null; const b = openSheet(`<h2>有空的日子</h2><div class="cals">${ms.map(m => grid(+m.slice(0, 4), +m.slice(5, 7), D, c.to || T)).join('')}</div><div class="cta"><p class="pk"></p><button class="pill dark" data-k="tattoo">約刺青</button><button class="pill dark" data-k="tarot">約塔羅、占星</button></div>`, close);
  const pk = () => { b.querySelector('.pk').textContent = day ? `${long(day)}` : '先點一天，或直接去填表。'; b.querySelectorAll('[data-d]').forEach(q => q.setAttribute('aria-pressed', q.dataset.d === day)); }; pk();
  b.querySelectorAll('[data-d]').forEach(q => { q.onclick = () => { day = day === q.dataset.d ? null : q.dataset.d; pk(); }; }); b.querySelectorAll('[data-k]').forEach(q => { q.onclick = () => book(q.dataset.k); }); return b;
}
export const cta = (k, t) => `<button class="pill dark" data-book="${k}">${esc(t)}</button>`;
