// 在百千世界裡讀百千報：同一個網站的單篇頁拿來顯示，文末連回網站。
import { BASE, LIVE } from './store.js';
import { share } from './app.js';
import { track } from './book.js';
import { paper } from './feel.js';
const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', L_ = '<svg viewBox="0 0 24 24"><path d="M15 5l-7 7 7 7"/></svg>', R_ = '<svg viewBox="0 0 24 24"><path d="M9 5l7 7-7 7"/></svg>', UP = '<svg viewBox="0 0 24 24"><path d="M12 15V4M8 7.500 12 4l4 3.500M5 13v6h14v-6"/></svg>', esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
let el = null, list = [], cur = 0, onShut = null; const got = new Map(), path = a => `news/a/${a.p.id}-${a.k}.html`;
const SITE = 'https://houiooiooo.github.io/hundred/';
const get = a => { const u = path(a); if (!got.has(u)) { const p = fetch(BASE + u).then(r => { if (!r.ok) throw 0; return r.text(); }).then(t => clean(t, BASE + u)); got.set(u, p); p.catch(() => got.delete(u)); } return got.get(u); };
function clean(t, url) { // 只留文章；相對路徑補齊
  const d = new DOMParser().parseFromString(t, 'text/html'), m = d.querySelector('main'); if (!m) throw 0; m.querySelectorAll('script,style,.brand,.share,nav.pn,footer,form,.letter,.meta,.mode').forEach(n => n.remove()); const fix = v => { try { const u = new URL(v, url).href; return u.startsWith(SITE) ? BASE + u.slice(SITE.length) : u; } catch { return v; } };
  m.querySelectorAll('[src]').forEach(n => n.setAttribute('src', fix(n.getAttribute('src')))); m.querySelectorAll('a[href]').forEach(a => { const h = a.getAttribute('href'); if (h.startsWith('#')) return; a.href = fix(h); a.target = '_blank'; a.rel = 'noopener'; }); m.querySelectorAll('*').forEach(n => { for (const x of [...n.attributes]) if (/^on/i.test(x.name)) n.removeAttribute(x.name); }); m.querySelectorAll('.art[style]').forEach(n => { n.setAttribute('style', n.getAttribute('style').replace(/url\(([^)]+)\)/g, (_, u) => `url(${fix(u.replace(/["']/g, ''))})`)); }); return m.innerHTML;
}
export async function read(L, i, shut) {
  list = L; cur = i; onShut = shut || onShut; if (!el) { el = document.createElement('div'); el.id = 'rd'; el.className = 'rdr'; el.setAttribute('role', 'dialog'); document.querySelector('#app').append(el); addEventListener('keydown', e => { if (el.hidden) return; if (e.key === 'Escape') close(); if (e.key === 'ArrowLeft' && cur) read(list, cur - 1); if (e.key === 'ArrowRight' && list[cur + 1]) read(list, cur + 1); e.stopPropagation(); }, true); }
  const a = L[i], on = !el.hidden && el.innerHTML; el.hidden = false; el.innerHTML = `<div class="rd-h"><button class="ic" data-x aria-label="收起">${X}</button><button class="ic" data-s aria-label="分享這篇">${UP}</button></div><article class="rd-a"><div class="busy"><i></i></div></article>`; if (!on) requestAnimationFrame(() => el.classList.add('on')); paper(.4, 1900, .1); el.scrollTop = 0; track('world_read', { article: `${a.p.id}-${a.k}` });
  const u = path(a), foot = `<div class="rd-f"><a class="pill dark" href="${BASE + u}" target="_blank" rel="noopener">在網站上讀這篇</a><a class="pill" href="${BASE}news/" target="_blank" rel="noopener">百千報</a></div><nav class="bk-n">${i ? `<button data-g="${i - 1}">${L_}<span>${esc(L[i - 1].t)}</span></button>` : '<s></s>'}${L[i + 1] ? `<button data-g="${i + 1}"><span>${esc(L[i + 1].t)}</span>${R_}</button>` : '<s></s>'}</nav>`;
  el.querySelector('[data-x]').onclick = close; el.querySelector('[data-s]').onclick = () => share(`${a.t}｜百千報`, LIVE + u); let h; try { h = await get(a); } catch { h = `<h1>${esc(a.t)}</h1><p>這篇沒有載到。</p>`; } if (list !== L || cur !== i || el.hidden) return; el.querySelector('.rd-a').innerHTML = h + foot; el.querySelectorAll('[data-g]').forEach(b => { b.onclick = () => read(list, +b.dataset.g); }); if (L[i + 1]) get(L[i + 1]).catch(() => { });
}
export const isOpen = () => !!el && !el.hidden;
export function close() { if (!el || el.hidden) return; el.classList.remove('on'); const f = onShut; onShut = null; setTimeout(() => { el.hidden = true; el.innerHTML = ''; }, matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 300); f?.(list[cur]); }
