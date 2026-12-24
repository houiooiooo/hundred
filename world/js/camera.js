// 記者時期的相機（主編 2026-12-24「好做」「在家裡不用特別標示」「有按到再去看就好」）。裏表同一份。
// 放在沙發扶手上，沒有牌子。按到了就拿起來，畫面變成觀景窗，翻他 2015 到 2019 年在《焦點事件》拍的照片。
// 照他當時那種黑色小單眼配短鏡頭的感覺做，不放廠牌字樣，也不是哪一台的複製品。照片清單在 data/reporter.json（裏表各一份，tools/mkcam.py 產生）。沒有聲音。
import { Kit, meshOf } from './kit.js';

const PI = Math.PI, B = '#262321', B2 = '#34302d', K = '#171514', S = '#a9aeb0';
export function camera() { // 正面朝 +Z，底在 y=0，寬 .31
  const k = new Kit();
  k.box(.3, .17, .095, B, { y: .09, r: .028 }).box(.296, .105, .101, B2, { y: .08, r: .02 }).box(.082, .172, .15, B2, { x: -.115, y: .088, z: .014, r: .034 }); // 機身、握把
  k.box(.12, .06, .11, B, { y: .188, z: -.004, r: .024 }).box(.085, .034, .085, B, { y: .218, z: -.006, r: .015 }).box(.05, .008, .045, S, { y: .236, z: -.018, r: .003 }).box(.088, .03, .014, K, { y: .19, z: .05, r: .006 }).box(.05, .034, .03, K, { y: .186, z: -.062, r: .008 }); // 五稜鏡、熱靴、觀景窗
  k.cyl(.026, .027, .026, K, { x: -.088, y: .186, z: -.014 }).cyl(.022, .022, .004, S, { x: -.088, y: .2, z: -.014 }).cyl(.013, .015, .016, S, { x: -.121, y: .178, z: .052, rx: .3 }).cyl(.012, .012, .012, K, { x: -.126, y: .178, z: .016 }).cyl(.012, .012, .006, '#c94f36', { x: .104, y: .15, z: .05, rx: PI / 2 }); // 轉盤、快門、小燈
  const z = q => ({ x: .024, y: .092, z: q, rx: PI / 2 });
  k.cyl(.079, .079, .016, S, z(.054)).cyl(.071, .074, .04, K, z(.078)).cyl(.075, .075, .046, '#201d1b', z(.118)).cyl(.0725, .0725, .008, S, z(.146)).cyl(.071, .07, .034, K, z(.163)); // 鏡頭
  for (let i = 0; i < 30; i++) { const a = i * PI / 15; k.box(.0065, .0065, .04, '#3a3532', { x: .024 + Math.cos(a) * .0755, y: .092 + Math.sin(a) * .0755, z: .118, rz: a, r: .002 }); }
  k.cyl(.056, .056, .004, '#0c1016', z(.1795)).cyl(.044, .044, .004, '#1d2c42', z(.181)).cyl(.026, .026, .004, '#35466b', z(.1825)).cyl(.009, .009, .004, '#dfe8f2', { ...z(.184), x: .008, y: .11, layer: 'glow' });
  // 背帶：兩邊的耳環，一條繞到後面，一條垂到扶手外側
  for (const s of [-1, 1]) k.tor(.012, .0035, S, { x: s * .152, y: .148, ry: PI / 2 });
  k.tube([[.152, .14, 0], [.2, .09, -.012], [.215, .012, -.05], [.13, .008, -.09], [.02, .008, -.098], [-.1, .006, -.105], [-.2, -.05, -.112], [-.215, -.17, -.11], [-.15, -.235, -.108], [-.085, -.17, -.11], [-.12, -.03, -.106], [-.19, .012, -.06], [-.186, .09, -.012], [-.152, .14, 0]], .0085, '#3b3733', { seg: 90 });
  const g = meshOf(k.build()); return g;
}

// ── 拿起來看：觀景窗 ──
const css = `.cam{position:absolute;inset:0;z-index:60;background:#0c0b0a;color:#f7f2e8;display:grid;grid-template-rows:1fr auto 1fr;place-items:center;touch-action:none;overflow:hidden;opacity:0;transition:opacity .32s}.cam.on{opacity:1}.cam[hidden]{display:none}
.cam-f{grid-row:2;position:relative;--r:1.5;width:min(100%,calc((100vh - 232px)*var(--r)),1080px);width:min(100%,calc((100dvh - 232px)*var(--r)),1080px);aspect-ratio:var(--r);overflow:hidden;border-radius:7px;background:#060505;cursor:pointer}
.cam-f img{position:absolute;inset:0;width:100%;height:100%;object-fit:contain;filter:blur(9px);transform:scale(1.03);transition:filter .5s cubic-bezier(.2,.7,.3,1),transform .5s cubic-bezier(.2,.7,.3,1);-webkit-user-drag:none}.cam-f img.ok{filter:none;transform:none}
.cam-f::after{content:'';position:absolute;inset:0;border-radius:7px;box-shadow:inset 0 0 26px 4px rgba(0,0,0,.42);pointer-events:none}
.cam-f svg{position:absolute;inset:0;width:100%;height:100%;fill:none;stroke:#fff;stroke-width:.35;opacity:0;transition:opacity .5s .35s;pointer-events:none;filter:drop-shadow(0 0 .5px rgba(0,0,0,.9))}.cam-f.af svg{opacity:.75;transition:opacity .08s}
.cam-m{position:absolute;inset:0;background:#050404;opacity:0;pointer-events:none}.cam-m.dn{opacity:1}
.cam-b{grid-row:3;align-self:start;width:min(100%,1080px);display:grid;grid-template-columns:44px 1fr 44px;align-items:start;gap:6px;padding:12px 10px 0}
.cam-b .ar{width:44px;height:44px;display:grid;place-items:center;color:rgba(247,242,232,.62)}.cam-b .ar[disabled]{opacity:.22}.cam-b svg,.cam .ic svg{width:24px;height:24px;fill:none;stroke:currentColor;stroke-width:1.6;stroke-linecap:round;stroke-linejoin:round}
.cam-t{display:block;min-height:44px;padding:9px 2px 0;text-align:center;color:inherit;text-decoration:none;opacity:0;pointer-events:none;transition:opacity .25s}.cam-t.on{opacity:1;pointer-events:auto}.cam-t time{display:block;font:500 17px/1.2 var(--num);font-variant-numeric:lining-nums;color:rgba(247,242,232,.66);letter-spacing:.02em}.cam-t b{display:block;margin:5px 0 7px;font:500 15px/1.55 var(--zh);text-wrap:balance}.cam-t i{font:400 13px/1 var(--zh);font-style:normal;color:rgba(247,242,232,.72);border-bottom:1px solid rgba(247,242,232,.35);padding-bottom:3px}
.cam .ic{position:absolute;right:10px;top:12px;color:#f7f2e8;background:rgba(40,36,33,.6)}
@media (max-height:520px){.cam-f{width:min(100%,calc((100dvh - 84px)*var(--r)));border-radius:5px}.cam{grid-template-rows:8px auto 1fr}.cam-b{padding-top:2px}.cam-t{padding-top:3px}.cam-t time{display:inline}.cam-t b{display:inline;margin:0 8px;font-size:14px}}
@media (prefers-reduced-motion:reduce){.cam,.cam-f img,.cam-t{transition:none}}
.h-lb .q-cam{pointer-events:auto}.h-lb.off .q-cam{pointer-events:none}.h-lb .q-cam::after{left:-21px;right:-21px;top:-21px;bottom:-19px}`;
export const style = () => { if (document.querySelector('#cam-css')) return; const s = document.createElement('style'); s.id = 'cam-css'; s.textContent = css; document.head.append(s); };
const AF = [[50, 50], [50, 36], [50, 64], [36, 43], [36, 57], [64, 43], [64, 57], [25, 50], [75, 50]].map(([x, y]) => `M${x * 1.5 - 1.5} ${y - 1.5}h3v3h-3z`).join(''), esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const still = () => matchMedia('(prefers-reduced-motion:reduce)').matches, load = u => new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = u; });
let at = 0, told = false;
export function open(L, url, done) { // L: [{u, d, t, e, h}]；url(u) → 圖的網址；done：放下以後
  if (!L?.length) return done?.(); style(); let el = document.querySelector('#cam'); if (!el) { el = document.createElement('div'); el.id = 'cam'; el.className = 'cam'; el.setAttribute('role', 'dialog'); el.setAttribute('aria-label', '相機'); document.querySelector('#app').append(el); }
  el.hidden = false; el.innerHTML = `<div class="cam-f"><img alt=""><svg viewBox="0 0 150 100"><path d="${AF}"/></svg><div class="cam-m"></div></div><div class="cam-b"><button class="ar" data-n="-1" aria-label="上一張"><svg viewBox="0 0 24 24"><path d="m15 5-7 7 7 7"/></svg></button><a class="cam-t" target="_blank" rel="noopener"></a><button class="ar" data-n="1" aria-label="下一張"><svg viewBox="0 0 24 24"><path d="m9 5 7 7-7 7"/></svg></button></div><button class="ic" aria-label="放下相機"><svg viewBox="0 0 24 24"><path d="m6 6 12 12M18 6 6 18"/></svg></button>`;
  const q = s => el.querySelector(s), f = q('.cam-f'), im = q('img'), mir = q('.cam-m'), tx = q('.cam-t'), ar = [...el.querySelectorAll('.ar')], wait = ms => new Promise(r => setTimeout(r, ms)); let n = 0, on = true, tm = 0, g = null;
  const words = p => { const [y, m, d] = p.d.split('-'); tx.href = p.h; tx.innerHTML = `<time>${y}.${m}.${d}</time><b>${esc(self.bwLang?.get() === 'en' ? p.e || p.t : p.t)}</b><i>看原文</i>`; }, say = v => { clearTimeout(tm); tx.classList.toggle('on', v); tx.tabIndex = v ? 0 : -1; };
  const show = async (i, first) => { // 反光鏡彈起來，黑一下，再對焦
    if (i < 0 || i >= L.length) return; at = i; const my = ++n, p = L[i]; ar[0].disabled = !i; ar[1].disabled = i === L.length - 1; words(p); mir.classList.add('dn'); f.classList.remove('af'); im.classList.remove('ok');
    try { const [x] = await Promise.all([load(url(p.u)), wait(first ? 0 : 110)]); if (my !== n || !on) return; im.src = x.src; f.style.setProperty('--r', x.naturalWidth < x.naturalHeight ? .75 : 1.5); } catch { if (my !== n || !on) return; im.removeAttribute('src'); say(true); }
    void im.offsetWidth; mir.classList.remove('dn'); im.classList.add('ok'); if (!still()) { f.classList.add('af'); setTimeout(() => f.classList.remove('af'), 420); } for (const k of [i + 1, i - 1]) if (L[k]) load(url(L[k].u)).catch(() => { });
  };
  const shut = () => { if (!on) return; on = false; removeEventListener('keydown', key, true); clearTimeout(tm); el.classList.remove('on'); setTimeout(() => { if (!on && !el.classList.contains('on')) { el.hidden = true; el.innerHTML = ''; } }, still() ? 0 : 330); done?.(); };
  const key = e => { e.stopPropagation(); if (e.key === 'Escape') shut(); if (e.key === 'ArrowRight') show(at + 1); if (e.key === 'ArrowLeft') show(at - 1); if ((e.key === 'Enter' || e.key === ' ') && !e.target.closest?.('button,a')) { e.preventDefault(); say(!tx.classList.contains('on')); } };
  ar.forEach(b => { b.onclick = () => show(at + +b.dataset.n); }); q('.ic').onclick = shut; addEventListener('keydown', key, true);
  el.onpointerdown = e => { if (e.isPrimary && !e.target.closest('button,a')) g = { x: e.clientX, y: e.clientY, f: !!e.target.closest('.cam-f') }; };
  el.onpointercancel = () => { g = null; };
  el.onpointerup = e => { const s = g; g = null; if (!s || !e.isPrimary) return; const dx = e.clientX - s.x, dy = e.clientY - s.y; if (Math.abs(dx) > 34 && Math.abs(dx) > Math.abs(dy)) return show(at + (dx < 0 ? 1 : -1)); if (dy > 90) return shut(); if (s.f && Math.hypot(dx, dy) < 9) say(!tx.classList.contains('on')); }; // 往左右滑換張，往下是放下，點一下看是哪天、哪一篇
  requestAnimationFrame(() => el.classList.add('on')); show(Math.min(at, L.length - 1), true); if (!told) { told = true; say(true); tm = setTimeout(() => say(false), 3200); }
  return { show, say, shut };
}
