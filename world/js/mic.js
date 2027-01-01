// 錄一段：手機的麥克風。合成獸和 DJ 台共用，錄完交回一段聲音（聲音台清單的格式）
// 錄的時候整個聲音引擎停住：iPhone 一開麥克風，放出來的聲音會變小，喇叭聲也會被錄進去。錄完從停住的地方接著走
import { eng, shelf } from './audio.js';
import { toast } from './app.js';
import { tick } from './feel.js';

const MAX = 300, pad = n => String(n).padStart(2, '0'), sess = t => { try { if (navigator.audioSession) navigator.audioSession.type = t; } catch { } };
const KIND = ['audio/mp4;codecs=mp4a.40.2', 'audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'];
const IOS = /iPhone|iPad|iPod/.test(navigator.userAgent) || /Mac/.test(navigator.userAgent) && navigator.maxTouchPoints > 1;
const NO = { NotAllowedError: IOS ? '麥克風沒有開。到手機「設定」裡的 Safari，把「麥克風」改成「允許」，再按一次' : '麥克風沒有開。按網址旁邊的小圖示，把麥克風打開，再按一次', NotFoundError: '這裡找不到麥克風', NotReadableError: '麥克風被別的 App 用著，關掉再按一次' };
let busy = false;

async function shut() { // Claude app 裡的頁面拿不到麥克風，要用瀏覽器開
  if (!navigator.mediaDevices?.getUserMedia || !window.MediaRecorder) return true;
  try { const p = await window.claude?.use?.('permissions'); return !!p && await p.state('microphone') === 'unavailable'; } catch { return false; }
}
function face() { // 蓋住整個畫面：哪裡按都是停，錄的時候碰不到樂器
  const b = document.createElement('button'); b.className = 'mic'; b.setAttribute('aria-label', '停止錄音'); b.innerHTML = '<i></i><b>0:00</b><span>點一下停</span>'; document.querySelector('#app').append(b); return b;
}
function meter(stream) { // 圓圈跟著聲音大小，看得出來有沒有收到。拿不到就算了，不影響錄音
  try { const c = new (window.AudioContext || window.webkitAudioContext)(), a = c.createAnalyser(), q = new Float32Array(a.fftSize = 1024); c.resume().catch(() => { }); c.createMediaStreamSource(stream).connect(a); return { get v() { a.getFloatTimeDomainData(q); let p = 0; for (const x of q) p = Math.max(p, Math.abs(x)); return p; }, end() { c.close().catch(() => { }); } }; } catch { return { v: 0, end() { } }; }
}
export function trim(x, sr) { // 頭尾：安靜的地方和按停的那一下不算。只是記號，剪一段的時候拉得回來
  const w = Math.max(1, Math.round(sr * .01)), n = Math.floor(x.length / w), e = new Float32Array(n), len = x.length / sr, cut = len > .8 ? .16 : 0; let m = 0;
  for (let i = 0; i < n; i++) { let p = 0; for (let k = i * w, z = k + w; k < z; k++) p = Math.max(p, Math.abs(x[k])); e[i] = p; } const last = Math.max(1, Math.floor((len - cut) * 100)), f = Math.min(8, last >> 2); for (let i = f; i < last && i < n; i++) m = Math.max(m, e[i]);
  let a = f, b = Math.min(last, n) - 1; const t = m * .06; while (a < b && e[a] < t) a++; while (b > a && e[b] < t) b--; a = Math.max(0, a / 100 - .02); b = Math.min(len - cut, b / 100 + .12); if (b - a < .3) { a = 0; b = len; } return { a, b, pk: m };
}
// o 是合成獸的取樣鍵給的（不給就是蓋住整個畫面的那種，DJ 台用）：hold 引擎要停了、ready(停) 可以停了、on 真的收到聲音了、level 大小聲、free 麥克風放掉了、quit 還沒開始就不錄了
export async function record(o = null) { // 回傳一段聲音，或 null（沒錄成，已經說了為什麼）
  if (busy) return null; busy = true; let stream = null, ui = null, mt = null, raf = 0, held = false;
  try {
    if (await shut()) { toast('這裡開不了麥克風，用 Safari 打開百千世界就可以', 4200); return null; }
    await eng.start(); o?.hold(); await Promise.race([eng.ctx.suspend(), new Promise(r => setTimeout(r, 400))]); held = true; sess('play-and-record');
    const ask = navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); let left = false; stream = await (o ? Promise.race([ask, o.quit.then(() => { left = true; return null; })]) : ask);
    if (left) { ask.then(s => s.getTracks().forEach(t => t.stop())).catch(() => { }); return null; }
    const type = KIND.find(k => MediaRecorder.isTypeSupported?.(k)), r = new MediaRecorder(stream, { ...(type && { mimeType: type }), audioBitsPerSecond: 192000 }), bits = [], t0 = performance.now();
    const done = new Promise((ok, no) => { r.ondataavailable = e => { if (e.data?.size) bits.push(e.data); }; r.onstop = ok; r.onerror = e => no(e.error || e); }), stop = () => { if (r.state !== 'inactive') r.stop(); }, away = () => { if (document.hidden) stop(); };
    if (!o) tick(); r.start(); mt = meter(stream); if (o) o.ready(stop); else { ui = face(); ui.onclick = stop; } document.addEventListener('visibilitychange', away); stream.getAudioTracks().forEach(t => { t.onended = stop; });
    if (o) { let s = 0, lit = false; const draw = () => { const d = (performance.now() - t0) / 1000, v = mt.v; if (!lit && (v > 0 || d > .7)) { lit = true; o.on(); } s = Math.max(Math.min(1, v * 2.4) ** .6, s * .86); o.level(s); if (d > MAX) return stop(); raf = requestAnimationFrame(draw); }; draw(); } // iPhone 的麥克風開了還要一下才真的有聲音：收到第一個不是零的才亮燈；聽不到大小聲的手機，等 0.7 秒
    else { let s = 0, w = ''; const ring = ui.firstChild, clock = ui.children[1], draw = () => { const d = (performance.now() - t0) / 1000, q = `${Math.floor(d / 60)}:${pad(Math.floor(d % 60))}`; s = Math.max(Math.min(1, mt.v * 2.4) ** .6, s * .88); ring.style.transform = `scale(${(1 + s * .9).toFixed(3)})`; if (q !== w) clock.textContent = w = q; if (d > MAX) return stop(); raf = requestAnimationFrame(draw); }; draw(); }
    try { await done; } finally { document.removeEventListener('visibilitychange', away); }
    tick(); off(); const blob = new Blob(bits, { type: r.mimeType || type || '' }); if (!blob.size) throw { code: 'none' };
    if (!o) toast('聽一下這段聲音…', 9000); const buf = await eng.decode(await blob.arrayBuffer()); if (buf.duration < .3) throw { code: 'short' };
    const m = trim(buf.getChannelData(0), buf.sampleRate); if (m.pk < .0012) throw { code: 'none' }; const g = Math.min(14, .85 / m.pk), n = buf.numberOfChannels; // 沒有開自動音量，手機錄的都偏小聲，這裡補上
    const N = buf.length - (o && buf.duration > .8 ? Math.round(.16 * buf.sampleRate) : 0), ch = Array.from({ length: Math.min(2, n) }, (_, c) => { const x = buf.getChannelData(c).subarray(0, N), o = new Int16Array(x.length); /* 合成獸的可以框到後面去，按停的那一下不留 */ for (let i = 0; i < x.length; i++) o[i] = Math.max(-1, Math.min(1, x[i] * g)) * 32767; return o; }), d = new Date();
    const it = await eng.item({ name: `${pad(d.getHours())}:${pad(d.getMinutes())}:${pad(d.getSeconds())} 錄音 ${d.getMonth() + 1}-${d.getDate()}`, from: 'mic', ch, sr: buf.sampleRate, a: m.a, b: m.b }); if (!await shelf.put(it)) toast('手機空間不夠，這次可以用，關掉就沒了', 4200); return it;
  } catch (e) { console.warn('mic', e); toast(NO[e?.name] || { none: '沒有錄到聲音', short: '太短了，沒有存' }[e?.code] || '這段沒錄成，再按一次', 3600); return null; }
  finally { off(); busy = false; }
  function off() { // 順序不能換：先放掉麥克風，再把 iPhone 切回放音樂，最後聲音引擎接著走
    cancelAnimationFrame(raf); ui?.remove(); mt?.end(); stream?.getTracks().forEach(t => t.stop()); ui = mt = stream = null; if (held) { held = false; sess('playback'); eng.ctx.resume().catch(() => { }); o?.free(); }
  }
}
