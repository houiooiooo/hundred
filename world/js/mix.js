// 客廳的喇叭、查理的車上音響：他的混音，兩邊是同一個播放器。播放器用聲音頁那兩個。
// 按了播放再去別的地方，音樂繼續放（主編 2026-12-24：「按播放鍵放音樂之後，按別的地方能背景播放」）。
// 做法：播放器一搬動位置就會重載、斷掉，所以從頭到尾放在面板裡同一格（#mixbox），離開只是收起來。沒按過播放就離開，什麼都不留。
import { openSheet } from './app.js';
import { BASE, J } from './store.js';
import { track } from './book.js';
const P = { mc: ['Mixcloud', 120, 'https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&feed=%2Fhouiooiooo%2F'], sc: ['SoundCloud', 300, 'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/baiqian-hou&color=%231a1a1a&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true'] };
let L = null, box = null, stop = null, tab = 'mc', open_ = false, late = [];
const F = {}, on = {}, heard = {}; // 播放器、正在放、放過

// ── 跟播放器說話：兩家官方的做法，都是傳訊息 ──
const org = k => new URL(P[k][2]).origin, say = (k, o) => F[k]?.contentWindow?.postMessage(JSON.stringify(o), org(k));
const hush = k => say(k, k === 'mc' ? { type: 'method', data: { methodId: 1, methodName: 'pause', args: [] } } : { method: 'pause', value: null });
addEventListener('message', e => {
  const k = Object.keys(F).find(k => F[k].contentWindow === e.source); if (!k || e.origin !== org(k)) return; let m; try { m = JSON.parse(e.data); } catch { return; } let v = '';
  if (k === 'mc') { if (m.mixcloud !== 'playerWidget') return; if (m.type === 'ready') say(k, { type: 'getApi' }); if (m.type === 'event') v = m.data?.eventName; }
  else { if (m.method === 'ready') for (const q of ['play', 'pause', 'finish']) say(k, { method: 'addEventListener', value: q }); v = m.method; }
  if (v === 'play') { if (!heard[k]) track('world_mix_play', { from: k }); on[k] = heard[k] = true; const o = k === 'mc' ? 'sc' : 'mc'; if (on[o]) hush(o); key(); } else if (v === 'pause' || v === 'finish' || v === 'ended') { on[k] = false; key(); }
});

// ── 停止鍵：音樂在放、面板收起來的時候才有 ──
const live = () => on.mc || on.sc, key = () => { if (!stop) return; const h = open_ || !live(); if (h !== stop.hidden) { stop.hidden = h; if (!h) { seen = ''; look(); } } };
// 每一頁的按鈕不一樣，所以換地方時自己找空位：最上面那排從左邊找起，沒有就到那排下面的左邊緣
const TAP = 'button,a,input,select,textarea,[role=slider]', shows = e => e.checkVisibility ? e.checkVisibility({ opacityProperty: true, visibilityProperty: true }) : getComputedStyle(e).visibility !== 'hidden'; let seen = '', tick = 0;
function seat() {
  const app = document.querySelector('#app'), A = app.getBoundingClientRect(), T = []; for (const e of app.querySelectorAll('*')) { if (e === stop || stop.contains(e) || !(e.matches(TAP) || [...e.childNodes].some(n => n.nodeType === 3 && n.data.trim()))) continue; const r = e.getBoundingClientRect(); if (!r.width || !r.height || r.bottom < A.top || r.top > A.bottom || r.width > 90 && r.height > 90 || !shows(e)) continue; T.push(r); }
  const free = (x, y) => { stop.style.left = x + 'px'; stop.style.top = `calc(${y}px + env(safe-area-inset-top))`; const q = stop.getBoundingClientRect(); return !T.some(r => r.left < q.right + 3 && r.right > q.left - 3 && r.top < q.bottom - 1 && r.bottom > q.top + 1); };
  for (const y of [14, 6]) for (let x = 6; x < A.width - 50; x += 4) if (free(x, y)) return; for (let y = 62; y < A.height * .7; y += 8) if (free(8, y)) return; free(8, 62);
}
function look() { // 只在換地方、打開或關掉一層的時候找，不跟著捲動跑
  clearTimeout(tick); if (stop.hidden) return; const S = window.__bw?.S || {}, app = document.querySelector('#app'), k = [S.page, !!S.home, !!S.gym, !!S.car, S.mode, !!S.isle, innerWidth, innerHeight, app.className, [...app.children].filter(e => e !== stop && e.id !== 'toast' && !e.hidden).length].join(); if (k !== seen) { seen = k; seat(); for (const t of [1200, 3200]) setTimeout(() => stop.hidden || seat(), t); } tick = setTimeout(look, 300);
}
function halt() { for (const k of ['mc', 'sc']) if (on[k]) { hush(k); setTimeout(() => { if (on[k]) drop(k); }, 1500); } stop.hidden = true; } // 播放器沒回應，就整個拿掉，一定要停得下來
function drop(k) { F[k]?.parentNode.remove(); delete F[k]; on[k] = heard[k] = false; key(); }

function make() {
  document.head.append(Object.assign(document.createElement('style'), { textContent: '#mixbox.away,#mixbox .off{height:0;min-height:0;overflow:hidden}#mixbox iframe{border:0;display:block;width:100%}#mix-stop{position:absolute;z-index:70;width:44px;height:44px;display:grid;place-items:center;left:8px;top:6px}#mix-stop[hidden]{display:none}#mix-stop i{width:32px;height:32px;border-radius:50%;background:rgba(251,247,238,.92);box-shadow:0 1px 6px rgba(30,20,10,.2);display:grid;place-items:center}#mix-stop i::after{content:"";width:10px;height:10px;border-radius:1px;background:#1a1a1a}' }));
  box = Object.assign(document.createElement('div'), { id: 'mixbox', className: 'away', innerHTML: '<h2>DJ IOO</h2><div class="seg2" style="margin:12px 0"><button data-m="mc">Mixcloud</button><button data-m="sc">SoundCloud</button></div><div class="mixp"></div>' });
  const S = document.querySelector('#sheet'), B = S.querySelector('.body'); B.before(box); box.querySelectorAll('[data-m]').forEach(q => { q.onclick = () => set(q.dataset.m); });
  new MutationObserver(() => { if (open_ && !B.querySelector('.mix-l')) leave(0); }).observe(B, { childList: true }); // 面板換成別的東西
  new MutationObserver(() => { if (open_ && !S.classList.contains('on')) leave(360); }).observe(S, { attributes: true, attributeFilter: ['class'] }); // 面板被收掉（關掉查理時不會另外通知）
  stop = Object.assign(document.createElement('button'), { id: 'mix-stop', hidden: true, innerHTML: '<i></i>', onclick: halt }); stop.setAttribute('aria-label', '停止混音'); document.querySelector('#app').append(stop);
}
function set(k) {
  tab = k; const [t, h, u] = P[k]; if (!F[k]) { const d = document.createElement('div'), f = F[k] = Object.assign(document.createElement('iframe'), { title: t, height: h, allow: 'autoplay; encrypted-media; fullscreen', src: u }); d.append(f); box.querySelector('.mixp').append(d); }
  for (const q in F) F[q].parentNode.classList.toggle('off', F[q].parentNode.inert = q !== k); box.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', q.dataset.m === k));
}
function leave(ms) { // 收起來；放過的留著，沒放過的拿掉
  if (!open_) return; open_ = false; key(); if (box.contains(document.activeElement)) document.activeElement.blur(); late = [setTimeout(() => { box.classList.add('away'); box.inert = true; }, ms), setTimeout(() => { for (const k in F) if (!heard[k]) drop(k); }, ms + 1500)];
}
export async function open(close) {
  track('world_mix'); L ||= await J('data/events.json').catch(() => []); if (!box) make(); late.forEach(clearTimeout); open_ = true; box.classList.remove('away'); box.inert = false; set(on.sc ? 'sc' : on.mc ? 'mc' : heard[tab] ? tab : 'mc'); key();
  return openSheet(`<div class="p-list mix-l">${L.filter(e => e.u).map(e => `<a href="${BASE + e.u}" target="_blank" rel="noopener"><span>${e.d.replace(/-/g, '.')}</span>${e.t}</a>`).join('')}<a class="all" href="${BASE}sound.html" target="_blank" rel="noopener">聲音頁</a></div>`, () => { leave(360); close?.(); });
}
