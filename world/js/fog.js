// 讀取的時候看到的：查理一直開，其他都是霧；讀完霧散開，他接著往前開。書世界是他一直在書頁上開（主編 2026-12-25）。
// 沒有百分比、沒有聲音。讀到哪裡，看霧退到哪裡，右下角小小一行倒數：路上還有幾公里，書裡還有幾頁，數到 0 就到了（主編 2026-12-26「到0km時就到了」）。
// 霧和車只動位置和透明度，這兩樣手機另外有人畫，後面在忙也不會頓。
// 這個檔案要最先跑，所以不碰 three.js；查理的圖是從 3D 那台拍下來的（fog/，牌照空白）。
import { shade, nowHour } from './taipei.js';

// ── 這一趟（主編 2026-12-26：重開後回到原本在的地方）──
// 頁面被手機收掉、換新版、重新讀取，三十分鐘以內回來都算同一趟：東西照同一次的排法，人回到原來的地方。離開更久再進來，才是新的一趟，重新排。
// 各個檔案用 keep 說自己要記什麼，用 was 拿上次記的（只給一次；新的一趟就沒有）。只存在這支手機裡。
export const trip = (() => {
  const KEY = 'bw.trip', AWAY = 30 * 6e4, box = () => [self.localStorage, self.sessionStorage], fns = {}, old = {}; let V = {}, tries = 0, t0 = 0;
  const get = () => { let b = null; for (const i of [0, 1]) try { const q = JSON.parse(box()[i].getItem(KEY)); if (q?.v === 1 && q.k && q.t > (b?.t || 0)) b = q; } catch { } return b; }, put = o => { const s = JSON.stringify(o); for (const i of [0, 1]) try { box()[i].setItem(KEY, s); return; } catch { } };
  try { const q = get(), a = q ? Date.now() - q.t : 1e12, ask = new URLSearchParams(location.search); if (a > -6e4 && a < AWAY && !ask.has('deal') && !ask.has('scene') && (q.n || 0) < 4) { V = q.k; Object.assign(old, q.k); tries = (q.n || 0) + 1; t0 = q.t; put({ ...q, n: tries }); } } catch { }
  return {
    back: tries > 0, shy: tries > 2, // shy：連著兩次都沒回成功（多半是手機記憶體不夠），這次先停在路上，排法不變
    was(k) { const v = old[k]; delete old[k]; return v ?? undefined; }, keep(k, f) { fns[k] = f; },
    save() { for (const k in fns) try { const v = fns[k](); if (v !== undefined) V[k] = v; } catch (e) { console.warn('trip', k, e); } put({ v: 1, t: Date.now(), n: tries, k: V }); }, ok() { tries = 0; },
    near(x, z, ok, far = 16) { if (ok(x, z)) return [x, z]; for (let r = .6; r < far; r += .6) for (let i = 0, n = Math.ceil(6 + r * 3); i < n; i++) { const a = i / n * 6.28318, X = x + Math.sin(a) * r, Z = z + Math.cos(a) * r; if (ok(X, Z)) return [X, Z]; } return null; }, // 最近的空地
  };
})();

const SKY = [[0, 31, 40, 56, 1], [5.2, 43, 50, 71, 1], [6.4, 207, 176, 164, .35], [7.6, 239, 220, 195, 0], [10, 243, 234, 219, 0], [13, 245, 242, 237, 0], [15.6, 242, 226, 200, 0], [17.1, 230, 180, 138, .3], [18.1, 135, 120, 154, .85], [19.6, 47, 58, 86, 1], [24, 31, 40, 56, 1]]; // 時刻、地面、路燈：跟 world.js 的 SKY 同一張表
const now = () => { const h = nowHour(), d = new Date(Date.now() + 288e5).toISOString().slice(0, 10), q = shade(d, h).q; let i = 1; while (i < SKY.length - 1 && SKY[i][0] < q) i++; const a = SKY[i - 1], b = SKY[i], t = Math.max(0, Math.min(1, (q - a[0]) / (b[0] - a[0]))); return a.map((v, k) => v + (b[k] - v) * t); };
const rgb = (c, a = 1) => `rgba(${c.map(v => Math.round(Math.max(0, Math.min(255, v))))},${a})`, mix = (a, b, t) => a.map((v, i) => v + (b[i] - v) * t), calm = matchMedia('(prefers-reduced-motion:reduce)').matches, wait = ms => new Promise(r => setTimeout(r, ms));
const CSS = `.fog{position:absolute;inset:0;z-index:70;overflow:hidden;pointer-events:auto;touch-action:none;opacity:1;contain:strict}.fog *{position:absolute;pointer-events:none}.fog .b,.fog .b2{inset:0}.fog .b2{opacity:0;transition:opacity .9s}
.fog .rd{left:var(--x);top:var(--y);width:0;height:0;transform:rotate(-8.4deg)}.fog .mv{left:0;top:0;width:0;height:0;will-change:transform;animation:fgm var(--s) linear infinite}@keyframes fgm{to{transform:translate3d(0,var(--d),0)}}
.fog .v{left:var(--x);top:var(--y);width:200px;height:200px;margin:-100px;will-change:transform;transition:transform 1.3s cubic-bezier(.3,.5,.3,1),opacity 1.1s}
.fog .w{inset:0;transition:transform 1.5s cubic-bezier(.4,0,.6,1),opacity 1.1s;transform-origin:var(--x) var(--y)}.fog .w i{left:0;top:0;width:128px;height:128px;margin:-64px;border-radius:50%;opacity:0;will-change:transform,opacity;animation:fgw 9s linear infinite}
@keyframes fgw{0%{transform:translate3d(var(--a),var(--p),0) scale(var(--k),calc(var(--k)*.55));opacity:0}22%{opacity:var(--o)}78%{opacity:var(--o)}100%{transform:translate3d(var(--c),var(--q),0) scale(calc(var(--k)*1.15),calc(var(--k)*.6));opacity:0}}
.fog .c{left:var(--x);top:var(--y);width:0;height:0;transition:opacity .35s .62s}.fog .c .y{animation:fgy 3.9s ease-in-out infinite alternate}.fog .c .o{animation:fgo .31s ease-in-out infinite alternate}@keyframes fgy{from{transform:translate3d(-1.6px,0,0) rotate(-.7deg)}to{transform:translate3d(1.6px,0,0) rotate(.7deg)}}@keyframes fgo{to{transform:translate3d(0,-.7px,0)}}
.fog img{transition:opacity .35s}.fog .un{animation:fgu var(--s) linear infinite;will-change:transform}@keyframes fgu{0%{transform:perspective(var(--e)) rotateX(-84deg);opacity:0}10%{opacity:1}56%{transform:perspective(var(--e)) rotateX(0deg)}100%{transform:perspective(var(--e)) rotateX(0deg);opacity:1}}
.fog.up .b,.fog.up .b2,.fog.up .rd{opacity:0;transition:opacity .85s ease-in}.fog.up .v,.fog.up .c{opacity:0}.fog.up .w{opacity:0;transform:scale(1.7)}.fog.off{display:none}
.fog .n{right:calc(24px + env(safe-area-inset-right));bottom:calc(max(env(safe-area-inset-bottom),18px) + 22px);font:500 21px/1 var(--num,serif);font-variant-numeric:lining-nums tabular-nums;white-space:nowrap;opacity:0;transition:opacity .5s,color .9s}.fog .n.on{opacity:1}.fog .n *{position:static}.fog .n small{font-size:17px;margin:0 .28em}.fog .n small:empty{display:none}.fog .n small:first-child{margin-left:0}.fog .n small:last-child{margin-right:0}.fog.up .n{opacity:0;transition:opacity .4s 1.05s}
.fog.ga .b{opacity:0;transition:opacity calc(var(--ga)*.3) ease-in-out calc(var(--ga)*.7)}.fog.ga .r{left:var(--x);top:var(--y);width:200px;height:200px;margin:-100px;transform:scale(var(--r0));will-change:transform,opacity;transition:transform var(--ga) cubic-bezier(.35,.1,.5,1),opacity calc(var(--ga)*.3)}.fog.ga .g{left:0;top:0;width:0;height:0;opacity:0;transform:translate3d(var(--a),var(--p),0);transition:transform calc(var(--ga)*1.25) cubic-bezier(.2,.5,.4,1),opacity calc(var(--ga)*.8);transition-delay:var(--w)}.fog.ga .g i{opacity:1;transform:scale(var(--k),calc(var(--k)*.6));animation:fgd var(--s) ease-in-out infinite alternate}
@keyframes fgd{from{transform:translate3d(calc(var(--m)*-1),6px,0) scale(var(--k),calc(var(--k)*.6))}to{transform:translate3d(var(--m),-10px,0) scale(calc(var(--k)*1.12),calc(var(--k)*.68))}}
.fog.ga.in .b{opacity:1}.fog.ga.in .r{transform:scale(var(--r1))}.fog.ga.in .g{opacity:var(--o);transform:translate3d(var(--c),var(--q),0)}
.fog.ga.up .b{opacity:0;transition:opacity 1s ease-in-out}.fog.ga.up .r{transform:scale(var(--r0));opacity:0;transition:transform 2.1s cubic-bezier(.4,0,.5,1),opacity 1s .9s}.fog.ga.up .w{opacity:1;transform:none}.fog.ga.up .g{opacity:0;transform:translate3d(var(--a),var(--p),0);transition:transform 2.3s cubic-bezier(.4,0,.6,1),opacity 1.7s .1s}
@media(prefers-reduced-motion:reduce){.fog.up .n{transition:none;opacity:1}.fog .mv,.fog .un,.fog .w i,.fog .c *{animation:none}.fog .w{display:none}}`;

let el = null, on = null, V = null, k0 = 0, B2 = null, C = null;

// ── 右下角的倒數 ── 跟著真的進度走（at），只往下；讀完（lift）才到 0，霧同時在散，不多等。
// 路上是公里，書裡是頁碼；haze 只有一片霧，沒有路和車（美術館走進走出）。別的地方要數別的：show('map', { count: { from: 46, zh: ['', '種動物'], en: ['', 'animals'] } })，前後的字放兩邊
const UNIT = { map: { from: 100, zh: ['', 'km'], en: ['', 'km'] }, page: { from: 100, zh: ['', '頁'], en: ['p.', ''] } }, en = () => document.documentElement.dataset.lang === 'en';
const lum = c => c.reduce((s, v, i) => s + [.2126, .7152, .0722][i] * (Math.max(0, Math.min(255, v)) / 255) ** 2.2, 0), ink = bg => rgb(lum(bg) > .2 ? mix(bg, [38, 48, 66], .74) : mix(bg, [255, 252, 244], .72)); // 跟霧同一個色調，讀得到就好
function count(f, u, bg) {
  const [a, z] = en() ? u.en : u.zh, d = div(f, 'n', `color:${ink(bg)}`), tag = (t, s) => { const e = document.createElement(t); e.textContent = s; d.append(e); return e; }; tag('small', a); const b = tag('span', u.from); tag('small', z);
  const c = { d, v: 1, s: u.from, t: 0, end: null, put(n) { if (n < this.s) b.textContent = this.s = n; } }, on = () => d.classList.add('on'); Promise.race([document.fonts?.load('500 21px "Cormorant Garamond"', '0123456789kmp.').catch(() => { }), wait(700)]).then(on);
  const step = t => { // 平常慢慢追上進度；讀完就順順地數到 0
    if (!f.isConnected) return; const dt = Math.min(.12, Math.max(0, (t - (c.t || t)) / 1e3)); c.t = t; if (c.end) { const e = c.end; e.t += dt; const k = Math.min(1, e.t / e.T); c.v = e.v * (1 - k) ** 2; c.put(k < 1 ? Math.ceil(c.v * u.from) : 0); if (k >= 1) return; } else { c.v += (1 - Math.max(best, pre) - c.v) * (1 - Math.exp(-3.4 * dt)); c.put(Math.max(1, Math.ceil(c.v * u.from - .02))); } requestAnimationFrame(step);
  }; requestAnimationFrame(step); c.done = () => { c.end = { v: c.v, t: 0, T: calm ? .16 : Math.min(.85, .32 + c.v * .6) }; setTimeout(() => c.put(0), calm ? 180 : 980); }; return c;
}
const div = (p, c, s = '') => { const d = document.createElement(c === 'i' ? 'i' : 'div'); if (c !== 'i') d.className = c; d.style.cssText = s; p.append(d); return d; };
function build(kind, o) {
  if (!document.getElementById('fog-css')) { const s = document.createElement('style'); s.id = 'fog-css'; s.textContent = CSS; document.head.append(s); }
  const app = document.getElementById('app'), gl = document.getElementById('gl'), W = gl.clientWidth || innerWidth, H = gl.clientHeight || innerHeight - 64, a = W / H, U = H / Math.max(11.6 / a, 14.5 * Math.min(1, 1.6 / a)); // 一單位是幾個像素，跟路上的鏡頭一樣
  const N = now(), night = o.night ?? N[4], bg = o.bg || N.slice(1, 4), x = W / 2 - .035 * U, y = H / 2 - .239 * U, full = Math.hypot(W, H + 80), page = kind === 'page', bare = kind === 'haze';
  const f = document.createElement('div'); f.className = 'fog ' + kind; f.setAttribute('aria-hidden', 'true'); f.style.setProperty('--x', x + 'px'); f.style.setProperty('--y', y + 'px'); div(f, 'b', `background:${rgb(bg)}`); B2 = div(f, 'b2');
  const r = div(f, 'rd'), L = full * 1.15;
  if (o.gather) { // 四周慢慢圍上來的白霧：中間（查理）最後才看不見。一樣只動位置和透明度，後面在讀也不會停格（主編 2026-12-26：「查理緩緩停好車，四周漸漸白霧」）
    const [X, Y] = o.at || [W / 2, H / 2], far = Math.hypot(Math.max(X, W - X), Math.max(Y, H + 80 - Y)), r1 = far * 1.5 / 100, rr = v => { const s = Math.sin(v) * 43758.5; return s - Math.floor(s); }; f.classList.add('ga'); f.style.setProperty('--x', X + 'px'); f.style.setProperty('--y', Y + 'px'); f.style.setProperty('--ga', (calm ? .3 : o.gather) + 's'); f.style.setProperty('--r1', r1.toFixed(2)); f.style.setProperty('--r0', (r1 * 5.4).toFixed(2));
    div(f, 'r', `background:radial-gradient(circle closest-side,${rgb(bg, 0)} 8%,${rgb(bg, .22)} 14%,${rgb(bg, .66)} 21%,${rgb(bg, .92)} 29%,${rgb(bg)} 38%)`); const q = div(f, 'w'), wc = mix(bg, [255, 255, 255], o.puff ?? .8);
    for (let i = 0; i < 9; i++) { const a = i / 9 * 6.283 + rr(i + 1.7) * .6, d0 = far * (1.05 + .3 * rr(i * 3.1 + 2)), d1 = far * (.16 + .62 * rr(i * 5.7 + 4)), g = div(q, 'g', `--a:${X + Math.cos(a) * d0}px;--p:${Y + Math.sin(a) * d0}px;--c:${X + Math.cos(a + .5) * d1}px;--q:${Y + Math.sin(a + .5) * d1}px;--o:${(.5 + rr(i * 9.3) * .4).toFixed(2)};--w:${(rr(i * 2.9 + 1) * .22 * o.gather).toFixed(2)}s`); div(g, 'i', `background:radial-gradient(closest-side,${rgb(wc, .95)},${rgb(wc, .5)} 45%,${rgb(wc, 0)});--k:${(2.6 + rr(i * 4.3) * 2.4).toFixed(2)};--s:${(4.5 + rr(i * 6.1) * 3).toFixed(1)}s;--m:${(14 + rr(i * 8.7) * 26).toFixed(0)}px;animation-delay:${(-rr(i * 7.3) * 6).toFixed(1)}s`); }
    V = div(f, 'v'); C = null; app.append(f); return f; }
  if (bare) { } else if (page) { // 書頁一張一張往前翻開，變成他的路
    const w = 6.4 * U, h = 6.6 * U, s = 1.85, dk = night > .5, P = o.paper || (dk ? [176, 186, 212] : [253, 249, 240]), c = t => rgb(mix(P, dk ? [38, 46, 74] : [150, 128, 96], t)), skin = `linear-gradient(${c(.34)},${c(.12)} 5%,${c(0)} 20%,${c(0)} 72%,${c(.1)} 93%,${c(.3)})`; r.style.setProperty('--e', 4.2 * w + 'px'); r.style.setProperty('--s', s + 's'); r.style.setProperty('--d', h + 'px'); const m = div(r, 'mv'), base = -1.05 * h, one = (cls, b) => div(m, 'pg ' + cls, `left:${-w / 2}px;top:${b - h}px;width:${w}px;height:${h + .6}px;background:${skin};transform-origin:50% 100%;box-shadow:${-.035 * w}px 0 0 -.4px ${rgb(dk ? [44, 54, 84] : [47, 61, 82])},${.035 * w}px 0 0 -.4px ${rgb(dk ? [44, 54, 84] : [47, 61, 82])}`);
    for (let b = base + h; b - h < L * .7; b += h) one('', b); one('un', base);
  } else { // 路：跟地圖上那條一樣寬、一樣的虛線
    const d = 1.5 * .679 * U, dash = .62 * .679 * U, w = 2.16 * U, s = d * 3 / (.679 * U * 5.4); div(r, '', `left:${-w / 2}px;top:${-L / 2}px;width:${w}px;height:${L}px;background:${rgb(mix(bg, [0, 0, 0], night > .5 ? .38 : .19))}`); r.style.setProperty('--s', s + 's'); r.style.setProperty('--d', -d * 3 + 'px'); const m = div(r, 'mv'), n = Math.ceil(L / d) + 4; div(m, '', `left:${-.035 * U}px;top:${-L / 2}px;width:${.07 * U}px;height:${n * d}px;background:repeating-linear-gradient(rgba(255,255,255,${.8 - .3 * night}) 0 ${dash}px,transparent ${dash}px ${d}px)`);
  }
  const k = Math.max(W, H + 80) * (page ? 2.9 : 2.05) / 200, fogc = night > .5 ? mix(bg, [255, 255, 255], .07) : mix(bg, [204, 204, 208], .3); k0 = k; V = div(f, 'v', bare ? '' : `background:radial-gradient(circle closest-side,${rgb(fogc, 0)} 5%,${rgb(fogc, .45)} 9.5%,${rgb(fogc, .86)} 14.5%,${rgb(fogc)} 22%);transform:scale(${k})`); // 查理四周看得到多遠
  const c = div(f, 'c'), up = page ? -1 : 1; if (bare) c.style.display = 'none'; if (night > .15) { const g = div(c, '', `left:0;top:0;width:0;height:0;transform:rotate(${up > 0 ? -8.4 : 171.6}deg)`); for (const e of [-1, 1]) { const b = new Image(); b.alt = ''; b.src = 'fog/beam.webp'; b.style.cssText = `left:${(e * .42 - 1.15) * U}px;top:${1.02 * U}px;width:${2.3 * U}px;height:${3.67 * U}px;opacity:${.55 * night}`; g.append(b); } } // 大燈照在霧上
  const z = U / 132.4; div(c, '', `left:${-1.35 * U}px;top:${-1.5 * U}px;width:${2.7 * U}px;height:${3.3 * U}px;transform:rotate(-8.4deg);background:radial-gradient(closest-side,rgba(12,14,24,${.3 + .16 * night}) 42%,rgba(12,14,24,0))`); const car = div(div(c, 'y'), 'o'), im = new Image(); im.alt = ''; im.decoding = 'async'; im.style.cssText = `left:${-160 * z}px;top:${-210 * z}px;width:${320 * z}px;height:${420 * z}px;opacity:0`; im.onload = () => { im.style.opacity = 1; }; im.src = `fog/${night < .15 ? 'day' : night < .95 ? 'dusk' : 'night'}-${page ? 'u' : 'd'}.webp`; car.append(im);
  const q = div(f, 'w'), wc = rgb(mix(bg, [255, 255, 255], night > .5 ? .2 : .72)), wo = rgb(mix(bg, [255, 255, 255], night > .5 ? .2 : .72), 0); for (let i = 0; i < 8; i++) { const r = v => { const s = Math.sin((i + 1) * v) * 43758.5; return s - Math.floor(s); }, X = r(12.9) * W, g = up * (H + 260), ln = 5.5 + r(3.7) * 5; div(q, 'i', `background:radial-gradient(closest-side,${wc},${wo});--a:${X}px;--c:${X + (r(7.1) - .5) * 160 + up * W * .12}px;--p:${H / 2 + g / 2}px;--q:${H / 2 - g / 2}px;--k:${(2.2 + r(5.3) * 2.6).toFixed(2)};--o:${(.34 + r(9.7) * .34).toFixed(2)};animation-duration:${ln.toFixed(1)}s;animation-delay:${(-r(2.3) * ln).toFixed(1)}s`); }
  f.append(c); C = o.count === false || bare && !o.count ? null : count(f, o.count || UNIT[kind] || UNIT.map, bg); app.append(f); return f; // 查理在最上面，霧從他底下流過去
}
export function show(kind = 'map', o = {}) { el?.remove(); el = build(kind, o); on = kind; best = pre = 0; if (o.gather) { const f = el; f.offsetWidth; f.classList.add('in'); return wait((calm ? .3 : o.gather) * 1000 + 60); } if (!o.soft) return Promise.resolve(); const f = el; f.style.opacity = 0; f.style.transition = 'opacity .42s'; f.offsetWidth; f.style.opacity = 1; return wait(460); } // soft：慢慢蓋上來
let best = 0, pre = 0; export function at(p) { if (!V || p <= best) return; best = p; pre = 0; V.style.transform = `scale(${(k0 * (1 + 2.1 * p * p * .6 + .9 * p)).toFixed(3)})`; } // 讀到哪裡，霧退到哪裡
export function tint(c) { if (!B2 || !el) return; B2.style.background = rgb(c); B2.style.opacity = 1; if (C) C.d.style.color = ink(c); }
export const up = () => !!el;
export async function lift() { // 都好了：霧散開，查理接上真的那一台
  const f = el; if (!f) return; el = null; on = null; f.style.pointerEvents = 'none'; V.style.transform = `scale(${k0 * 5.5})`; f.classList.add('up'); C?.done(); V = C = null; if (calm) f.style.transition = 'opacity .3s', f.style.opacity = 0; await wait(calm ? 320 : f.classList.contains('ga') ? 2350 : 1550); f.remove();
}
export function drop() { el?.remove(); el = V = on = C = null; }
// 一打開就先看到霧，後面的程式再慢慢來。後面整個壞掉的話，過一陣子自己收掉，不會一直停在霧裡
if (document.documentElement.dataset.fog) { show(document.documentElement.dataset.fog); try { let n = 0; const w = new PerformanceObserver(L => { if (best) return w.disconnect(); n += L.getEntries().length; pre = .07 * (1 - Math.exp(-n / 45)); }); w.observe({ type: 'resource', buffered: true }); } catch { } /* 程式還在下載的時候，每到一個檔案就近一點 */ let b = 0, n = 0; const t = setInterval(() => { if (!el || on !== 'map') return clearInterval(t); if (best !== b) { b = best; n = 0; } if (++n > 40) { clearInterval(t); drop(); } }, 1000); }
