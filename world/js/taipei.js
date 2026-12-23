// 台北現在的天：太陽、月亮在哪裡，換成路上的顏色。北在畫面上方，東在右邊。
const LAT = 25.033, LON = 121.565, R = Math.PI / 180, { sin, cos, asin, atan2 } = Math, clamp = (v, a, b) => v < a ? a : v > b ? b : v;
function altaz(ra, dec, d) { const H = (280.46061837 + 360.98564736629 * d + LON) * R - ra, a = LAT * R; return { alt: asin(sin(a) * sin(dec) + cos(a) * cos(dec) * cos(H)) / R, az: atan2(-cos(dec) * sin(H), sin(dec) * cos(a) - cos(dec) * cos(H) * sin(a)) }; }
const equ = (l, b, d) => { const e = (23.439 - 4e-7 * d) * R; return [atan2(sin(l) * cos(e) - Math.tan(b) * sin(e), cos(l)), asin(sin(b) * cos(e) + cos(b) * sin(e) * sin(l))]; };
const sunLon = d => { const g = (357.529 + .98560028 * d) * R; return (280.459 + .98564736 * d + 1.915 * sin(g) + .02 * sin(2 * g)) * R; };
export function sun(ms) { const d = ms / 864e5 - 10957.5; return altaz(...equ(sunLon(d), 0, d), d); }
export function moon(ms) { const d = ms / 864e5 - 10957.5, M = (134.963 + 13.064993 * d) * R, F = (93.272 + 13.22935 * d) * R, D = (297.85 + 12.190749 * d) * R, l = (218.316 + 13.176396 * d + 6.289 * sin(M) - 1.274 * sin(M - 2 * D) + .658 * sin(2 * D)) * R, b = 5.128 * sin(F) * R; return { ...altaz(...equ(l, b, d), d), lit: (1 - cos(l - sunLon(d)) * cos(b)) / 2 }; }
// 某一天的某個時刻（台北時間，小數），是第幾毫秒
export const at = (date, h) => { const [y, m, d] = date.split('-').map(Number); return Date.UTC(y, m - 1, d) + (h - 8) * 36e5; };
export const nowHour = () => (Date.now() / 36e5 + 8) % 24;
// 顏色表是照一般的一天排的（六點半天亮、五點多天黑）。這裡照當天太陽的高度，找到對應的那一格
const AM = [[-16, 4.6], [-9, 5.2], [-1, 6.4], [9, 7.6], [27, 10]], PM = [[-18, 24], [-10, 19.6], [-4.5, 18.1], [.8, 17.1], [13, 15.6]];
export function shade(date, h) {
  const ms = at(date, h), s = sun(ms), east = sin(s.az) > 0, L = east ? AM : PM, a = s.alt; let q; if (a <= L[0][0]) q = east ? 4.6 * clamp(h / 5, 0, 1) : 24; else { const last = L[L.length - 1]; if (a >= last[0]) { const hi = 41; q = last[1] + (13 - last[1]) * clamp((a - last[0]) / (hi - last[0]), 0, 1); } else { let i = 1; while (L[i][0] < a) i++; const [p, u] = L[i - 1], [r, v] = L[i]; q = u + (v - u) * (a - p) / (r - p); } }
  const m = moon(ms); return { q, sun: s, moon: m, glow: clamp((m.alt + 2) / 22, 0, 1) * m.lit };
}
