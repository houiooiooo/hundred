// 牆上的畫：畫作與刺青照片，直接用網站作品集的圖。只有圖，不放說明。
import { stage } from './stage.js';
import { tick } from './feel.js';
import { store, BASE } from './store.js';
import { openPage } from './app.js';
import { book } from './book.js';
import { DONE } from './place.js';
const G = { p: { col: 8 }, t: { col: 5 } }, X = '<svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg>', still = () => matchMedia('(prefers-reduced-motion:reduce)').matches;
export const hall = { page: null, async on(el) { this.page ||= page('p'); return this.page.on(el).length; }, src: async i => `art/h/${store.gallery.p[i][0]}.webp`, view(ids, i, done) { this.page.view(i, ids, done); }, async shot(el, n, i, done) { this.ink ||= page('t'); const D = this.ink.on(el), L = n.map(x => D.findIndex(g => g[1] === `tattoo-${x}.jpg`)); this.ink.view(i, L, x => done(L.indexOf(x))); } }; // 美術館掛的那幾張：小圖在 art/h/，點開看的大圖跟畫廊同一份
export function page(k) {
  let el, D, io; const url = i => `${BASE}img/gallery/${D[i][1]}`;
  return {
    async init(root) {
      el = root; D = store.gallery[k]; const c = G[k].col, n = D.length, cell = i => { const s = Math.floor(i / (c * c)), j = i % (c * c), rows = Math.ceil(Math.min(c * c, n - s * c * c) / c), y = Math.floor(j / c); return `<button data-i="${i}" data-s="${s}" aria-label="第 ${i + 1} 張" style="background-size:${c * 100}% ${rows * 100}%;background-position:${j % c / (c - 1) * 100}% ${rows > 1 ? y / (rows - 1) * 100 : 0}%"></button>`; };
      el.innerHTML = `<div class="wk ${k}"><div class="wk-g">${Array.from({ length: n }, (_, i) => cell(i)).join('')}</div></div><button class="ic wk-x" aria-label="回到家裡">${X}</button>`; const box = el.firstChild; io = new IntersectionObserver(E => E.forEach(e => { if (e.isIntersecting) { e.target.style.backgroundImage = `url(art/${k}s${e.target.dataset.s}.webp)`; io.unobserve(e.target); } }), { root: box, rootMargin: '700px 0px' }); el.querySelectorAll('.wk-g button').forEach(b => io.observe(b));
      box.onclick = e => { const b = e.target.closest('[data-i]'); if (b) this.view(+b.dataset.i); }; el.querySelector('.wk-x').onclick = () => import('./app.js').then(m => m.openPage('today'));
    },
    enter() { stage.show(null); }, leave() { el.querySelector('.wk-v')?.remove(); },
    on(root) { el = root; return D = store.gallery[k]; },
    view(i0, ids, done) { // 大張：左右滑換，兩指放大，點兩下放大，點一下收起
      const own = !ids; ids ||= D.map((_, i) => i); const v = document.createElement('div'); v.className = 'wk-v ' + k; v.innerHTML = `<div class="wk-t">${ids.map(() => '<figure><img alt="" draggable="false"></figure>').join('')}</div><button class="ic wk-x" aria-label="收起">${X}</button>${own ? `<button class="pill wk-b">${k === 'p' ? '試貼這張' : '約刺青'}</button>` : ''}`; el.append(v); if (own) v.querySelector('.wk-b').onclick = () => { if (k === 'p') { const id = D[cur][0]; shut(); openPage('tattoo', { work: id }); } else { const f = D[cur][1].replace(/^tattoo-|\.jpg$/g, ''), g = Object.keys(DONE).find(z => DONE[z].includes(f)); book('tattoo', { note: self.bwLang?.t(`喜歡 ${D[cur][0]} 這個作品`, `I like ${D[cur][0]}（喜歡這個作品）`) || `喜歡 ${D[cur][0]} 這個作品`, place: g || '' }); } }; const t = v.firstChild, F = [...t.children]; let cur = -1, z = 1, x = 0, y = 0, g = null, last = 0, tm = 0; const im = () => F[cur].firstChild, set = a => { im().style.transition = a ? 'transform .28s' : ''; im().style.transform = z === 1 ? '' : `translate(${x}px,${y}px) scale(${z})`; t.classList.toggle('z', z > 1); };
      const load = i => { const f = F[i]; if (!f || f.dataset.on) return; f.dataset.on = 1; f.firstChild.src = url(ids[i]); }, at = i => { if (i === cur || !F[i]) return; if (cur >= 0) { z = 1; x = y = 0; im().style.transform = ''; t.classList.remove('z'); } cur = i; load(i); load(i + 1); load(i - 1); F.forEach((f, j) => { if (f.dataset.on && Math.abs(j - i) > 3) { delete f.dataset.on; f.firstChild.removeAttribute('src'); } }); };
      const shut = () => { removeEventListener('keydown', key, true); v.classList.remove('in'); el.querySelector(`[data-i="${cur}"]`)?.scrollIntoView({ block: 'nearest' }); setTimeout(() => v.remove(), still() ? 0 : 220); done?.(ids[cur]); }, to = n => t.scrollTo({ left: (cur + n) * t.clientWidth, behavior: 'smooth' }), key = e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'ArrowRight') to(1); if (e.key === 'ArrowLeft') to(-1); };
      const lim = () => { const b = im(), w = Math.max(0, (b.offsetWidth * z - t.clientWidth) / 2), h = Math.max(0, (b.offsetHeight * z - t.clientHeight) / 2); x = Math.max(-w, Math.min(w, x)); y = Math.max(-h, Math.min(h, y)); }, P = e => [...e.touches].map(q => [q.clientX, q.clientY]), zoomAt = (px, py, n) => { const cx = t.clientWidth / 2, cy = t.clientHeight / 2; x = px - cx - (px - cx - x) * n / z; y = py - cy - (py - cy - y) * n / z; z = n; if (z <= 1.02) { z = 1; x = y = 0; } lim(); };
      t.addEventListener('touchstart', e => { if (e.touches.length === 2) { e.preventDefault(); const [a, b] = P(e); g = { d: Math.hypot(a[0] - b[0], a[1] - b[1]), z, m: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2] }; } else if (e.touches.length === 1 && z > 1) g = { p: P(e)[0] }; }, { passive: false });
      t.addEventListener('touchmove', e => { if (!g) return; e.preventDefault(); if (g.d && e.touches.length === 2) { const [a, b] = P(e), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; x += m[0] - g.m[0]; y += m[1] - g.m[1]; zoomAt(m[0], m[1], Math.max(1, Math.min(5, g.z * Math.hypot(a[0] - b[0], a[1] - b[1]) / g.d))); g.m = m; set(); } else if (g.p) { const p = P(e)[0]; x += p[0] - g.p[0]; y += p[1] - g.p[1]; g.p = p; lim(); set(); } g.mv = true; }, { passive: false });
      t.addEventListener('touchend', e => { if (!e.touches.length) { if (g?.mv) last = -1; g = null; if (z === 1) set(true); } });
      t.onclick = e => { if (last === -1) { last = 0; return; } const n = performance.now(); if (n - last < 300) { clearTimeout(tm); last = 0; if (z > 1) { z = 1; x = y = 0; } else zoomAt(e.clientX, e.clientY, 2.6); set(true); return; } last = n; clearTimeout(tm); tm = setTimeout(() => { if (z === 1) shut(); }, 310); };
      t.onscroll = () => at(Math.round(t.scrollLeft / t.clientWidth)); v.querySelector('.wk-x').onclick = shut; addEventListener('keydown', key, true); t.scrollLeft = i0 * t.clientWidth; at(i0); requestAnimationFrame(() => v.classList.add('in')); tick();
    },
  };
}
