// 手感：輕輕震一下、紙牌的聲音
let hap = null, ctx = null;
export function tick() { try { if (navigator.vibrate) return void navigator.vibrate(8); if (!hap) { hap = document.createElement('label'); hap.innerHTML = '<input type="checkbox" switch>'; hap.style.cssText = 'position:fixed;left:-99px;opacity:0;pointer-events:none'; document.body.append(hap); } hap.click(); } catch { } }
export function paper(v = .5, f = 2400, d = .07) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); const n = ctx.sampleRate * d | 0, b = ctx.createBuffer(1, n, ctx.sampleRate), a = b.getChannelData(0); for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 3 * Math.min(1, i / 60);
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; q.type = 'bandpass'; q.frequency.value = f; q.Q.value = .7; g.gain.value = v * .22; s.connect(q).connect(g).connect(ctx.destination); s.start();
  } catch { }
}
// 小石頭掉進水裡：撲通，小小聲
export function plop(v = .16) {
  try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); const t = ctx.currentTime, g = ctx.createGain(); g.connect(ctx.destination); g.gain.value = v;
    for (const [d, f0, f1, l, a] of [[0, 210, 620, .11, 1], [.075, 330, 900, .08, .5], [.15, 420, 1050, .06, .25]]) { const o = ctx.createOscillator(), e = ctx.createGain(); o.type = 'sine'; o.frequency.setValueAtTime(f0, t + d); o.frequency.exponentialRampToValueAtTime(f1, t + d + l); e.gain.setValueAtTime(0, t + d); e.gain.linearRampToValueAtTime(a, t + d + .008); e.gain.exponentialRampToValueAtTime(.001, t + d + l); o.connect(e).connect(g); o.start(t + d); o.stop(t + d + l + .02); }
  } catch { }
}
// 貓：點了才有，很小聲。關掉聲音的時候也不出聲（貓窩和〈夜貓子〉，主編 2026-12-31）
const hushed = () => { try { return localStorage.getItem('bw.mute') === '1'; } catch { return false; } };
export function meow(f = 1, v = .05) { // f：高低，橘的高一點、黑的低一點
  if (hushed()) return; try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); const t = ctx.currentTime + .02, l = .34 + Math.random() * .2, o = ctx.createOscillator(), h = ctx.createGain(), a = ctx.createBiquadFilter(), b = ctx.createBiquadFilter(), g = ctx.createGain(), p = 560 * f * (.94 + Math.random() * .12); o.type = 'sawtooth';
    o.frequency.setValueAtTime(p * .82, t); o.frequency.linearRampToValueAtTime(p * 1.22, t + l * .35); o.frequency.exponentialRampToValueAtTime(p * .8, t + l); a.type = 'bandpass'; a.Q.value = 2.2; a.frequency.setValueAtTime(700, t); a.frequency.linearRampToValueAtTime(1500 * f, t + l * .4); a.frequency.linearRampToValueAtTime(800, t + l); b.type = 'lowpass'; b.frequency.value = 2600;
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + l * .22); g.gain.setValueAtTime(v, t + l * .5); g.gain.exponentialRampToValueAtTime(.0004, t + l + .08); h.gain.value = 1.6; o.connect(a).connect(b).connect(h).connect(g).connect(ctx.destination); o.start(t); o.stop(t + l + .12);
  } catch { }
}
export function purr(sec = 3, v = .05) {
  if (hushed()) return; try {
    ctx ||= new (window.AudioContext || window.webkitAudioContext)(); if (ctx.state !== 'running') ctx.resume(); const sr = ctx.sampleRate, n = sr * sec | 0, b = ctx.createBuffer(1, n, sr), d = b.getChannelData(0); let z = 0, p = 0; for (let i = 0; i < n; i++) { const s = i / sr, br = .5 + .5 * Math.sin(s * 2.6 - 1.2), hz = 23 + 3 * br; p += hz / sr; const u = p % 1, e = Math.exp(-u * 7) * (.45 + .55 * br); z += ((Math.random() * 2 - 1) - z) * .09; d[i] = (z * 3.2 + .5 * Math.sin(u * 40) * Math.exp(-u * 11)) * e * Math.min(1, s / .5, (sec - s) / .7); }
    const s = ctx.createBufferSource(), q = ctx.createBiquadFilter(), g = ctx.createGain(); s.buffer = b; q.type = 'lowpass'; q.frequency.value = 620; g.gain.value = v; s.connect(q).connect(g).connect(ctx.destination); s.start();
  } catch { }
}
