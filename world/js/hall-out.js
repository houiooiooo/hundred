// 美術館的平面。形狀是一個躺著的 8：一條線走兩圈，中間交叉（主編 2026-12-24 定）。
// 地圖上那座草丘在 hall-hill.js：它的腰在這裡的交叉點正上方。

// ── 平面，單位公尺。x 往右、z 往南（門在南邊）。左圈掛畫，右圈放雕塑 ──
export const D = 10.5, RM = 7, W = 2.6, RO = RM + W, RI = RM - W, DOOR = 5.2, N = 8; // 兩圈的中心離交叉點多遠、路的半徑、路到牆、外牆、中間那塊牆、門那面牆、每圈幾個位置
const AL = Math.asin(RM / D), SW = Math.PI + 2 * AL, LEG = Math.sqrt(D * D - RM * RM), F0 = -(Math.PI / 2 - AL); // 斜線的角度、每圈繞多少、斜線多長、從哪裡接上圈
export const LOOP = LEG * 2 + RM * SW, LEN = LOOP * 2;
export function at(s) { // 走了多遠 → 在哪裡、朝哪邊。0 在交叉點，先走左圈
  s = (s % LEN + LEN) % LEN; const m = s < LOOP ? 1 : -1, q = m > 0 ? s : s - LOOP, c = Math.cos(AL), n = Math.sin(AL); let x, z, tx, tz, k = 0; // k：在圈上是 1，在斜線上往 0 退
  if (q < LEG) { x = -c * q; z = -n * q; tx = -c; tz = -n; k = q / LEG; } else if (q > LOOP - LEG) { const e = LOOP - q; x = -c * e; z = n * e; tx = c; tz = -n; k = e / LEG; } else { const f = F0 - (q - LEG) / RM; x = -D + RM * Math.cos(f); z = RM * Math.sin(f); tx = Math.sin(f); tz = -Math.cos(f); k = 1; }
  k = k * k * (3 - 2 * k); return { x: x * m, z, tx: tx * m, tz, m, k, ox: -tz * m, oz: tx }; // ox、oz：往外牆那邊。左圈在右手邊，右圈在左手邊
}
const arc = (cx, r, a, b, st) => { const n = Math.max(2, Math.ceil(Math.abs(b - a) * r / st)); return Array.from({ length: n + 1 }, (_, i) => { const f = a + (b - a) * i / n; return [cx + r * Math.cos(f), r * Math.sin(f)]; }); };
const fill = (P, st, loop) => { const o = []; P.forEach((p, i) => { o.push(p); const q = P[i + 1] || (loop && P[0]); if (!q) return; const l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.ceil(l / st - .001); for (let j = 1; j < n; j++) o.push([p[0] + (q[0] - p[0]) * j / n, p[1] + (q[1] - p[1]) * j / n]); }); return o; };
export function outer(st = .4) { // 外牆一整圈；南邊那段平的是門
  const h = (DOOR - W / Math.cos(AL)) / Math.tan(AL), L = arc(-D, RO, F0, F0 - SW, st); return fill([...L, [-h, DOOR], [h, DOOR], ...L.map(([x, z]) => [-x, z]).reverse(), [h, -DOOR], [-h, -DOOR]], st, true);
}
export function core(m = 1, st = .4) { // 圈中間的牆，朝交叉點那頭收成圓角
  const r = .5, x = -W / Math.sin(AL) - r / Math.sin(AL); return fill([...arc(-D, RI, F0, F0 - SW, st), ...arc(x, r, -F0, F0, st * .3)], st, true).map(([a, b]) => [a * m, b]);
}
// 第二扇門：雕塑那圈的起點，北邊斜線的外牆（主編 2026-12-25：「應該會有兩個入口看見兩面查理」）。跟左邊那扇一南一北，不會兩扇一起看到、出現兩台車。e：離交叉點多遠，x、z：門的中間，nx、nz：往裡面
export const GATE = (() => { const c = Math.cos(AL), n = Math.sin(AL), a = [RO * n, RO * c], h = (DOOR - W / c) / Math.tan(AL), x = (D - RO * Math.cos(F0) + h) / 2, z = (RO * Math.sin(F0) - DOOR) / 2; return { x, z, nx: n, nz: c, s: LOOP + x * c - z * n }; })();
export const place = (i, r) => { const f = F0 - SW * ((i % N) + .5) / N, m = i < N ? 1 : -1, c = Math.cos(f), n = Math.sin(f); return { x: (-D + r * c) * m, z: r * n, nx: -c * m, nz: -n, s: (m > 0 ? 0 : LOOP) + LEG + RM * SW * ((i % N) + .5) / N }; }; // 第幾個位置（0–7 畫、8–15 雕塑）在離圓心 r 的地方
