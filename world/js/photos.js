// 公開版的照片：丸丸、查理、畫作。只用整理好的檔案，不連私人資料。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';
import { meshOf } from './kit.js';
import { back } from './press.js';
import { BASE, J } from './store.js';

export const pic = q => q.u ? { u: BASE + q.u, r: q.r } : Array.isArray(q) ? { u: `${BASE}img/gallery/${q[1]}`, r: q[2], id: q[0] } : { u: 'photo/' + q.f, r: q.r }; // [編號, 檔名, 比例] 或 {f, r}；照片牆的是 {u, s, r}，s 是小張的
let W = null; export const wall = () => W ||= J('data/wall.json').catch(e => { W = null; throw e; }); // 照片牆：放哪幾張寫在這份清單，順序就是翻的順序
export const small = q => `photo/s/${q.s}.jpg`;
export const load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
export function framed(q) { // 立在路邊的一張
  const p = pic(q), g = new T.Group(), r = p.r, h = r > 1 ? 1.5 / r : 1.72, w = h * r, u = new T.Group(), mat = new T.MeshStandardMaterial({ color: '#d8cfc0', roughness: .55 }), m = new T.Mesh(new T.PlaneGeometry(w, h), mat), bd = new T.Mesh(new T.BoxGeometry(w + .16, h + .16, .05), new T.MeshStandardMaterial({ color: '#fffdf6', roughness: .9 }));
  bd.castShadow = m.receiveShadow = true; bd.position.z = -.03; u.add(bd, m); u.position.set(0, .28 + (h + .16) / 2 * .92, -.12); u.rotation.x = -.42; g.add(u, meshOf(back())); load(p.u).then(i => { const t = new T.Texture(i); t.colorSpace = T.SRGBColorSpace; t.anisotropy = 8; t.needsUpdate = true; mat.color.set('#fff'); mat.map = t; mat.needsUpdate = true; stage.draw(); }).catch(() => { }); return g;
}
export const album = L => L.length ? `<div class="album">${L.map((p, i) => `<button data-p="${i}" aria-label="照片 ${i + 1}"><img alt="" loading="lazy" src="${pic(p).u}"></button>`).join('')}</div>` : '';
export const lean = p => { const q = pic(p); return { src: q.u, r: q.r }; }; // 給 aside.js 的
export const fill = (el, L, open = view) => el.querySelectorAll('.album [data-p]').forEach(b => { b.onclick = () => open(L, +b.dataset.p); });
export function view(L, i = 0) { // 看大張：左右滑換，點一下收起
  if (!L.length) return; let el = document.querySelector('#pv'); if (!el) { el = document.createElement('div'); el.id = 'pv'; el.className = 'pv'; document.querySelector('#app').append(el); }
  el.hidden = false; el.innerHTML = `<div class="pv-s">${L.map(() => '<figure><img alt=""></figure>').join('')}</div><button class="ic" aria-label="收起照片"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`; const s = el.firstChild, F = [...s.children], load = k => { const f = F[k]; if (!f || f.dataset.on) return; f.dataset.on = 1; f.firstChild.src = pic(L[k]).u; };
  let cur = -1; const at = k => { if (k === cur || !L[k]) return; cur = k; load(k); load(k + 1); load(k - 1); }, shut = () => { el.hidden = true; el.innerHTML = ''; removeEventListener('keydown', key, true); }, key = e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'ArrowRight') s.scrollTo({ left: (cur + 1) * s.clientWidth, behavior: 'smooth' }); if (e.key === 'ArrowLeft') s.scrollTo({ left: (cur - 1) * s.clientWidth, behavior: 'smooth' }); };
  s.scrollLeft = i * s.clientWidth; at(i); s.onscroll = () => at(Math.round(s.scrollLeft / s.clientWidth)); s.onclick = shut; el.querySelector('.ic').onclick = shut; addEventListener('keydown', key, true);
}
