// 客廳的喇叭：他的混音。播放器用聲音頁那兩個。
import { openSheet } from './app.js';
import { BASE, J } from './store.js';
import { track } from './book.js';
const P = { mc: ['Mixcloud', 120, 'https://player-widget.mixcloud.com/widget/iframe/?hide_cover=1&feed=%2Fhouiooiooo%2F'], sc: ['SoundCloud', 300, 'https://w.soundcloud.com/player/?url=https%3A//soundcloud.com/baiqian-hou&color=%231a1a1a&auto_play=false&hide_related=true&show_comments=false&show_user=true&show_reposts=false&show_teaser=false&visual=true'] };
let L = null;
export async function open(close) {
  track('world_mix'); L ||= await J('data/events.json').catch(() => []); const b = openSheet(`<h2>DJ IOO</h2><div class="seg2" style="margin:12px 0"><button data-m="mc" aria-pressed="true">Mixcloud</button><button data-m="sc" aria-pressed="false">SoundCloud</button></div><div class="mixp"></div><div class="p-list">${L.filter(e => e.u).map(e => `<a href="${BASE + e.u}" target="_blank" rel="noopener"><span>${e.d.replace(/-/g, '.')}</span>${e.t}</a>`).join('')}<a class="all" href="${BASE}sound.html" target="_blank" rel="noopener">聲音頁</a></div>`, () => { b.innerHTML = ''; close?.(); });
  const set = k => { const [t, h, u] = P[k]; b.querySelector('.mixp').innerHTML = `<iframe title="${t}" width="100%" height="${h}" src="${u}" allow="autoplay; encrypted-media; fullscreen" style="border:0;display:block"></iframe>`; b.querySelectorAll('[data-m]').forEach(q => q.setAttribute('aria-pressed', q.dataset.m === k)); }; b.querySelectorAll('[data-m]').forEach(q => { q.onclick = () => set(q.dataset.m); }); set('mc'); return b;
}
