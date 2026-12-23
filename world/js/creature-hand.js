// 手勢：點是玩、按住是拿起來、往上是多。碰身體：點、上下推大小聲、左右換快慢（空的蛋是拉長音）、抓著邊邊往外扯是拉長音、按住搬、兩指開合；碰珠子：推；碰空地：上下總音量、左右快慢。只管手指，不管畫面和聲音，數字都在 T 裡調
export const T = { hold: 340, slop: 9 }; // 毫秒、像素（以 393 寬的手機算）
export class Hand {
  // w.find(x, y) 碰到哪一顆；w.near(c, x, y) 第二根手指算不算在同一顆上；w.R(c) 半徑
  constructor(w) { this.w = w; this.P = new Map(); this.G = new Map(); this.k = 1; }
  of(c) { return [...this.P.values()].filter(p => p.c === c && p.m !== 'idle'); }
  down(id, x, y, t) {
    const w = this.w, two = this.straddle(id, x, y); if (two) return true; const kb = w.bead(x, y); if (kb) { this.P.set(id, { id, x, y, x0: x, y0: y, t0: t, c: null, b: kb, m: 'bead' }); kb.x = x; kb.y = y; w.beadDown(kb); return true; }
    let c = null; for (const p of this.P.values()) if (p.c && p.m !== 'idle' && p.m !== 'pinch' && w.near(p.c, x, y)) { const o = w.find(x, y); if (!o || o === p.c) { c = p.c; break; } } c ||= w.find(x, y); const p = { id, x, y, x0: x, y0: y, t0: t, c, m: 'new' }; this.P.set(id, p); if (!c) { p.m = [...this.P.values()].some(q => q !== p && (q.m === 'air' || q.m === 'sky')) ? 'idle' : 'sky'; return false; }
    const o = this.of(c).filter(q => q !== p); if (o.length > 1) { p.m = 'idle'; return true; } if (o.length) { const a = o[0]; if (a.m === 'take') { p.m = 'idle'; return true; } if (a.m === 'pull') w.pullEnd(c); if (a.m === 'push') w.pushEnd(c); if (a.m === 'gait') w.gaitEnd(c); if (a.m === 'move') w.moveEnd(c, true); if (a.m === 'take') return true; a.m = p.m = 'pinch'; const d = Math.hypot(a.x - x, a.y - y), g = { a, b: p, c, d0: d, R0: w.R(c) }; this.G.set(c, g); w.pinch(c, g.R0, (a.x + x) / 2, (a.y + y) / 2, true); return true; }
    w.hit(c, x, y); return true;
  }
  straddle(id, x, y) { // 蛋很小的時候手指蓋不準：兩指夾著牠，中間那顆就算
    const w = this.w; for (const a of this.P.values()) { if (!['new', 'sky', 'bead'].includes(a.m)) continue; const mx = (a.x + x) / 2, my = (a.y + y) / 2, c = w.find(mx, my); if (!c || a.m === 'new' && a.c !== c || this.G.has(c) || !w.small(c)) continue; const o = w.find(x, y); if (o && o !== c || a.c == null && a.m === 'sky' && w.find(a.x, a.y) || !w.near(c, a.x, a.y) || !w.near(c, x, y)) continue;
      if (a.m === 'bead') w.slideEnd(a.b, false, true); a.c = c; const p = { id, x, y, x0: x, y0: y, t0: a.t0, c, m: 'pinch' }; a.m = 'pinch'; this.P.set(id, p); const g = { a, b: p, c, d0: Math.hypot(a.x - x, a.y - y), R0: w.R(c) }; this.G.set(c, g); w.pinch(c, g.R0, mx, my, true); return true; } return false;
  }
  move(id, x, y, t) {
    const p = this.P.get(id), w = this.w; if (!p) return; p.x = x; p.y = y; if (!p.c && p.m !== 'idle') return this.loose(p, t); const c = p.c; if (!c || p.m === 'idle') return; const dx = x - p.x0, dy = y - p.y0;
    if (p.m === 'new') { this.tick(t); if (p.m === 'new' && Math.hypot(dx, dy) > T.slop * this.k) { if (w.edge(c, p.x0, p.y0, dx, dy)) p.m = 'pull'; else if (Math.abs(dy) > Math.abs(dx)) { p.m = 'push'; p.y0 = y; w.push(c, 0, true); } else if (w.gait(c, 0, true)) { p.m = 'gait'; p.x0 = x; } else p.m = 'pull'; } }
    if (p.m === 'pull') w.pull(c, x, y, dx, dy); else if (p.m === 'push') w.push(c, y - p.y0); else if (p.m === 'gait') w.gait(c, x - p.x0); else if (p.m === 'move') w.move(c, x, y); else if (p.m === 'take') w.carry(x, y); else if (p.m === 'pinch') this.pinch(this.G.get(c));
  }
  loose(p, t) { // 珠子和空地
    const w = this.w, dx = p.x - p.x0, dy = p.y - p.y0, n = Math.hypot(dx, dy), k = this.k; if (p.m === 'bead') { this.tick(t); if (p.m === 'bead' && n > 5 * k) p.m = 'slide'; } if (p.m === 'slide') return w.slide(p.b, dy); if (p.m === 'gem') return w.gemMove(p.x, p.y);
    if (p.m === 'sky' && n > 13 * k) { p.m = 'air'; p.ax = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; p.x0 = p.x; p.y0 = p.y; w.airDown(p.ax); } else if (p.m === 'air') w.air(p.ax, p.ax === 'x' ? dx : dy); // 一開始往哪邊就鎖住哪一邊，不會兩個一起動
  }
  pinch(g) {
    if (!g) return; const { a, b, c } = g, w = this.w, soft = 60 * this.k, R = g.R0 * (Math.hypot(a.x - b.x, a.y - b.y) + soft) / (g.d0 + soft);
    w.pinch(c, R, (a.x + b.x) / 2, (a.y + b.y) / 2);
  }
  up(id, t) {
    const p = this.P.get(id), w = this.w; if (!p) return; this.P.delete(id); if (p.m === 'air') return w.airEnd(p.ax); if (p.m === 'slide' || p.m === 'bead') return w.slideEnd(p.b, p.m === 'slide'); if (p.m === 'gem') return w.gemEnd(p.x, p.y); const c = p.c; if (!c || p.m === 'idle') return; if (p.m === 'pull') w.pullEnd(c); else if (p.m === 'push') w.pushEnd(c); else if (p.m === 'gait') w.gaitEnd(c); else if (p.m === 'take') w.put(p.x, p.y); else if (p.m === 'move') w.moveEnd(c, false, Math.hypot(p.x - p.x0, p.y - p.y0) < 10 * this.k && !p.far); else if (p.m === 'pinch') { const g = this.G.get(c); this.G.delete(c); const o = g?.a === p ? g.b : g?.a; if (o) o.m = 'idle'; w.pinchEnd(c); } else w.tapEnd?.(c, p);
  }
  tick(t) { for (const p of this.P.values()) if (p.m === 'bead' && t - p.t0 > T.hold) { p.m = 'gem'; this.w.gemUp(p.b, p.x, p.y); } else if (p.m === 'new' && t - p.t0 > T.hold) { if (this.w.take(p.c, p.x, p.y)) p.m = 'take'; else { p.m = 'move'; this.w.lift(p.c, p.x, p.y); } } else if (p.m === 'move' && Math.hypot(p.x - p.x0, p.y - p.y0) > 10 * this.k) p.far = true; }
  drop(c) { for (const p of this.P.values()) if (p.c === c) { p.m = 'idle'; } this.G.delete(c); }
  swap(a, b) { for (const p of this.P.values()) if (p.c === a) p.c = b; }
}
