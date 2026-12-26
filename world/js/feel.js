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
