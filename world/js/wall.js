// 照片牆：從家裡房間牆上那張照片進來。一張一張掛著，點了放大，左右滑著看。不放字。
import { stage } from './stage.js';
import { wall, small, pic, view } from './photos.js';

const X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>';
let el, io, L = [], on = false;
function put() { // 兩欄，誰短就掛誰下面；最新的那張，還有夠寬的橫的，自己佔一排
  const box = el.firstChild, wide = innerWidth >= 900, N = wide ? 4 : 2, gap = 14, W = Math.min(box.clientWidth, 1180) - 28, cw = (W - gap * (N - 1)) / N, H = Array(N).fill(0), top = 64; io?.disconnect();
  const cells = L.map((p, i) => {
    const r = p.r, even = Math.max(...H.slice(0, 2)) - Math.min(...H.slice(0, 2)) < cw * .34, big = N === 2 ? (i === 0 || (r > 1.25 && even)) : (r > 1.25 && even), k = big ? 0 : H.indexOf(Math.min(...H)), w = big ? cw * 2 + gap : cw, y = big ? Math.max(H[0], H[1]) : H[k], h = Math.round((w - 14) / (big && r < 1 ? Math.max(r, .86) : r)) + 14; if (big) H[0] = H[1] = y + h + gap; else H[k] = y + h + gap;
    return `<button data-i="${i}" aria-label="第 ${i + 1} 張" style="left:${(k * (cw + gap)).toFixed(1)}px;top:${y}px;width:${w.toFixed(1)}px;height:${h}px"><img alt=""></button>`;
  });
  box.innerHTML = `<div class="wl-g" style="width:${W}px;height:${Math.max(...H)}px;margin-top:${top}px">${cells.join('')}</div>`; io = new IntersectionObserver(E => E.forEach(e => { if (!e.isIntersecting) return; io.unobserve(e.target); const i = e.target.firstChild, q = L[+e.target.dataset.i]; i.onload = () => i.classList.add('on'); i.onerror = () => e.target.classList.add('no'); i.src = devicePixelRatio * e.target.clientWidth > 700 ? pic(q).u : small(q); }), { root: box, rootMargin: '900px 0px' }); el.querySelectorAll('[data-i]').forEach(b => io.observe(b));
}
export async function init(root) {
  L = await wall(); el = root; el.innerHTML = `<div class="wl"></div><button class="ic wk-x" aria-label="回到家裡">${X}</button>`; el.firstChild.onclick = e => { const b = e.target.closest('[data-i]'); if (b) view(L, +b.dataset.i); }; el.lastChild.onclick = () => import('./app.js').then(m => m.openPage('today')); addEventListener('resize', () => { if (on) put(); });
}
export function enter() { stage.show(null); on = true; put(); }
export function leave() { on = false; const v = document.querySelector('#pv'); if (v && !v.hidden) v.querySelector('.ic')?.click(); }
