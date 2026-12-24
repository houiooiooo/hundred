// 橫的尺：試貼和排圖共用。M() 回傳現在量的東西 {t,get,set,min,max,px,step,d,u,txt,still}
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));

export function ruler(el, M, { change, start, end } = {}) {
  const set = v => { const m = M(); m.set(clamp(v, m.min, m.max)); change?.(); };
  const draw = () => {
    const c = el.querySelector('canvas'), w = el.clientWidth, h = el.clientHeight, r = Math.min(3, devicePixelRatio || 1), m = M(); if (!w || !m) return; if (c.width !== Math.round(w * r)) { c.width = w * r; c.height = h * r; }
    const x = c.getContext('2d'), v = m.get(), on = m.max > m.min; x.setTransform(r, 0, 0, r, 0, 0); x.clearRect(0, 0, w, h); el.querySelector('output').textContent = m.txt ? m.txt(v) : (on ? v.toFixed(m.d) + ' ' : '') + m.u(); el.setAttribute('aria-valuenow', v.toFixed(m.d)); el.setAttribute('aria-label', m.t); if (!on) return;
    const st = m.step || .5, n = w / 2 / m.px + st; x.lineCap = 'round';
    for (let q = Math.ceil((v - n) / st) * st; q <= v + n; q += st) {
      if (q < m.min - 1e-6 || q > m.max + 1e-6) continue; const X = w / 2 + (q - v) * m.px, big = Math.abs(q / (st * 10) - Math.round(q / (st * 10))) < 1e-6, mid = Math.abs(q / (st * 2) - Math.round(q / (st * 2))) < 1e-6, f = 1 - Math.abs(X - w / 2) / (w / 2);
      x.globalAlpha = clamp(f * 1.6, 0, 1); x.strokeStyle = '#1a1a1a'; x.lineWidth = big ? 1.5 : 1; x.beginPath(); x.moveTo(X, 0); x.lineTo(X, big ? 22 : mid ? 14 : 8); x.stroke();
      if (big && !m.txt) { x.fillStyle = '#7a756f'; x.font = '500 13px "Cormorant Garamond",serif'; x.textAlign = 'center'; if (Math.abs(X - w / 2) > 34) x.fillText(String(Math.round(q * 10) / 10), X, 36); }
    } x.globalAlpha = 1;
  };
  let s = null, vv = 0, raf = 0, run = false; const stop = () => { cancelAnimationFrame(raf); if (run) { run = false; end?.(); } };
  el.onpointerdown = e => { stop(); el.setPointerCapture(e.pointerId); s = { x: e.clientX, v: M().get(), t: performance.now() }; vv = 0; start?.(); };
  el.onpointermove = e => { if (!s) return; const m = M(), v = s.v - (e.clientX - s.x) / m.px, n = performance.now(); vv = .6 * vv + .4 * (v - m.get()) / Math.max(1, n - s.t); s.t = n; set(v); };
  el.onpointerup = el.onpointercancel = () => { if (!s) return; s = null; const m = M(); let v = m.get(); if (m.still || Math.abs(vv) <= .004) { end?.(); return; } run = true; const go = () => { vv *= .92; if (Math.abs(vv) < .0006) return stop(); v += vv * 16; set(v); raf = requestAnimationFrame(go); }; go(); };
  el.onkeydown = e => { const d = { ArrowLeft: -1, ArrowRight: 1 }[e.key]; if (d) { e.stopPropagation(); start?.(); const m = M(); set(m.get() + d * (m.step || .1)); end?.(); } };
  return { draw, stop };
}
