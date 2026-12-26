// 在百千世界裡讀百千報：單篇、整期、關於本報，都是同一個網站的頁面拿來顯示。文章裡連到百千報的連結也留在這裡，左上角一層一層退回去。
import { BASE, LIVE, store } from './store.js';
import { share, issues } from './app.js';
import { track } from './book.js';
import { label } from './press.js';
import { paper } from './feel.js';
import { leaf } from './aside.js';
const L_ = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', R_ = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
// 一筆可以是單篇 { p, k, t }、整期 { p, all, t }、或站上的一頁 { u, t }
let el = null, open = false, spot = null, list = [], cur = 0, onShut = null, deep = []; const got = new Map(), path = a => a.u || (a.all ? `news/p/${a.p.id}.html` : `news/a/${a.p.id}-${a.k}.html`);
const SITE = 'https://houiooiooo.github.io/hundred/', IN = /^news\/(?:[ap]\/[\w-]+|about)\.html$/;
const get = a => { const u = path(a); if (!got.has(u)) { const p = fetch(BASE + u).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => clean(t, BASE + u)).then(own); got.set(u, p); p.catch(() => got.delete(u)); } return got.get(u); };
async function own(h) { // 英文版的百千欄（主編 2026-12-26 說好）：書櫃裡有英文的那一篇，題名和內文換成英文；沒有的照舊是中文
  if (!store.own || !h.includes('zhwrap')) return h; const m = document.createElement('template'); m.innerHTML = h; let P = null; try { P = (await import('./books.js')).piece; } catch { return h; }
  for (const w of m.content.querySelectorAll('.zhwrap')) {
    w.querySelector('.cp')?.closest('p').remove(); const t = w.querySelector('.zhtext p')?.textContent.trim(), o = store.own[t], e = o && await P.page(o[1]).catch(() => null); if (!e) continue;
    const b = document.createElement('div'); b.className = 'body'; b.lang = 'en'; b.innerHTML = e.h + (o[3] ? `<p style="font-size:13px;opacity:.75">${o[3]}</p>` : ''); w.querySelector('aside.pre')?.remove(); w.querySelector('[lang="zh-Hant"]').replaceWith(b); const a = w.querySelector('.src a'); if (a && o[2]) a.textContent = `Hou Bai-Cian, ${o[2]}`;
    w.parentNode.querySelectorAll('h1,h2').forEach(q => { if (q.textContent.trim() === t) q.textContent = o[0]; });
  } m.content.querySelectorAll('.crumb a').forEach(a => { const o = store.own[a.textContent.replace(/^Special: /, '')]; if (o) a.textContent = `Special: ${o[0]}`; }); return m.innerHTML;
}
function clean(t, url) { // 只留文章；相對路徑補齊
  const d = new DOMParser().parseFromString(t, 'text/html'), m = d.querySelector('main'); if (!m) throw 0; m.querySelectorAll('.swipe').forEach(n => { if (n.querySelector('a[href*="#"]')) n.remove(); }); m.querySelectorAll('script,style,.brand,.share,nav.pn,footer,form,.letter,.meta,.mode,.wl').forEach(n => n.remove()); const fix = v => { try { const u = new URL(v, url).href; return u.startsWith(SITE) ? BASE + u.slice(SITE.length) : u; } catch { return v; } };
  m.querySelectorAll('[src]').forEach(n => n.setAttribute('src', fix(n.getAttribute('src')))); m.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (h.startsWith('#')) return; a.href = fix(h); const u = a.href.startsWith(BASE) ? a.href.slice(BASE.length).split('#')[0] : ''; if (IN.test(u)) { a.dataset.in = u; return; } a.target = '_blank'; a.rel = 'noopener'; }); m.querySelectorAll('*').forEach(n => { for (const x of [...n.attributes]) if (/^on/i.test(x.name)) n.removeAttribute(x.name); }); m.querySelectorAll('.art[style]').forEach(n => { n.setAttribute('style', n.getAttribute('style').replace(/url\(([^)]+)\)/g, (_, u) => `url(${fix(u.replace(/["']/g, ''))})`)); }); return m.innerHTML;
}
function find(u, t) { // 網址 → 哪一期、哪一篇
  const m = u.match(/^news\/([ap])\/(\d{8}-\d{4}(?:-en)?)(?:-(\w+))?\.html$/), p = m && store.issues.find(q => q.id === m[2]);
  if (p && m[1] === 'p') { const L = issues(); return [L, L.findIndex(a => a.p === p)]; }
  const L = p ? p.it.map(([k, , t]) => ({ p, k, t })) : [], i = p ? L.findIndex(a => a.k === m[3]) : -1; return i < 0 ? [[{ u, t }], 0] : [L, i];
}
function hop(u, t) { deep.push([list, cur, el.scrollTop]); show(...find(u, t)); }
export function read(L, i, shut, at) { deep = []; onShut = shut || null; spot = at || null; show(L, i); }
const out = () => { const [L, i, y] = deep.pop(); show(L, i, y); };
async function show(L, i, y = 0) {
  list = L; cur = i; open = true; const a = L[i], u = path(a);
  el = leaf.open('<article class="rd-a"><div class="busy"><i></i></div></article>', { cls: 'rdr', name: a.t, at: spot, back: deep.length ? out : null, share: () => share(`${a.t}｜百千報`, LIVE + u), done: gone, key: e => { if (e.key === 'ArrowLeft') cur && show(list, cur - 1); if (e.key === 'ArrowRight') list[cur + 1] && show(list, cur + 1); } }); paper(.4, 1900, .1); track('world_read', { article: u.replace(/^news\/(?:[ap]\/)?|\.html$/g, '') });
  if (!el.dataset.in) { el.dataset.in = 1; el.addEventListener('click', e => { const a = e.target.closest('a[data-in]'); if (!a || e.metaKey || e.ctrlKey || e.shiftKey) return; e.preventDefault(); hop(a.dataset.in, a.textContent); }); }
  const whole = a.p && !a.all && a.p.it.length > 1 ? `<div class="rd-f"><a class="pill dark" href="${BASE}news/p/${a.p.id}.html" data-in="news/p/${a.p.id}.html">${a.p.ed === 'day' ? esc(label(a.p)) + '，' : ''}整期一起讀</a></div>` : '', nav = L.length > 1 ? `<nav class="bk-n">${i ? `<button data-g="${i - 1}">${L_}<span>${esc(L[i - 1].t)}</span></button>` : '<s></s>'}${L[i + 1] ? `<button data-g="${i + 1}"><span>${esc(L[i + 1].t)}</span>${R_}</button>` : '<s></s>'}</nav>` : '';
  let h; try { h = await get(a); } catch { h = `<h1>${esc(a.t)}</h1><p>${(t => self.bwLang?.tr(t) || t)(`這${a.all ? '一期' : '篇'}沒有載到。`)}</p>`; } if (list !== L || cur !== i || !open) return;
  el.querySelector('.rd-a').innerHTML = `${h}${whole}${nav}<a class="rd-w" href="${BASE + u}" target="_blank" rel="noopener">在網站上看</a>`; el.scrollTop = y; el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => show(list, +b.dataset.g); }); if (L[i + 1] && !a.all) get(L[i + 1]).catch(() => { });
}
export const isOpen = () => open;
export const close = () => { if (open) leaf.close(); };
function gone() { const f = onShut, a = list[cur]; open = false; onShut = null; deep = []; f?.(a); }
