// 星盤計算：行星位置用 astronomy-engine（MIT），宮位是普拉西度。角度都是當日黃道。
import * as A from '../vendor/astronomy.js';
const D = Math.PI / 180, mod = x => ((x % 360) + 360) % 360, atan = (y, x) => mod(Math.atan2(y, x) / D);
export const PL = ['太陽', '月亮', '水星', '金星', '火星', '木星', '土星', '天王星', '海王星', '冥王星'], BD = ['Sun', 'Moon', 'Mercury', 'Venus', 'Mars', 'Jupiter', 'Saturn', 'Uranus', 'Neptune', 'Pluto'];
export const SG = ['牡羊座', '金牛座', '雙子座', '巨蟹座', '獅子座', '處女座', '天秤座', '天蠍座', '射手座', '魔羯座', '水瓶座', '雙魚座'];
export const diff = (a, b) => { const d = mod(a - b); return d > 180 ? d - 360 : d; };
// 當地時間 → 世界時。時區資料用系統的，民國 34 到 68 年間台灣的日光節約時間也在裡面
export function toUTC(date, time, tz) { const [y, m, d] = date.split('-').map(Number), [h, n] = (time || '12:00').split(':').map(Number), want = Date.UTC(y, m - 1, d, h, n), f = new Intl.DateTimeFormat('en-US', { timeZone: tz, hourCycle: 'h23', era: 'short', year: 'numeric', month: 'numeric', day: 'numeric', hour: 'numeric', minute: 'numeric', second: 'numeric' }), off = t => { const p = Object.fromEntries(f.formatToParts(new Date(t)).map(q => [q.type, q.value])); return Date.UTC(+p.year, p.month - 1, +p.day, +p.hour, +p.minute, +p.second) - Math.floor(t / 1000) * 1000; }; let t = want - off(want); t = want - off(t); return new Date(t); }
const lonOf = (b, t) => { const v = A.RotateVector(A.Rotation_EQJ_ECT(t), A.GeoVector(b, t, true)); return atan(v.y, v.x); };
export function eps(t) { const v = A.RotateVector(A.Rotation_EQD_ECT(t), new A.Vector(0, 0, 1, t)); return Math.atan2(v.y, v.z); } // 真黃赤交角
export function houses(ramc, e, lat) { // 普拉西度；高緯度算不出來就用整宮
  const th = ramc * D, ph = lat * D, mc = atan(Math.sin(th), Math.cos(th) * Math.cos(e)); let asc = atan(Math.cos(th), -(Math.sin(th) * Math.cos(e) + Math.tan(ph) * Math.sin(e))); if (mod(asc - mc) > 180) asc = mod(asc + 180);
  const c = new Array(13); c[1] = asc; c[10] = mc; let ok = Math.abs(lat) < 90 - e / D; if (ok) for (const [k, base, fr, day] of [[11, 0, 1 / 3, 1], [12, 0, 2 / 3, 1], [2, 180, -2 / 3, 0], [3, 180, -1 / 3, 0]]) { let ra = ramc + (day ? fr * 90 : 180 + fr * 90); for (let i = 0; i < 60; i++) { const ad = Math.asin(Math.max(-1, Math.min(1, Math.tan(ph) * Math.tan(e) * Math.sin(ra * D)))) / D; ra = ramc + base + fr * (day ? 90 + ad : 90 - ad); } c[k] = atan(Math.sin(ra * D), Math.cos(ra * D) * Math.cos(e)); if (!isFinite(c[k])) ok = false; }
  if (ok) { c[4] = mod(mc + 180); c[5] = mod(c[11] + 180); c[6] = mod(c[12] + 180); c[7] = mod(asc + 180); c[8] = mod(c[2] + 180); c[9] = mod(c[3] + 180); } else { const s = Math.floor(asc / 30) * 30; for (let i = 1; i <= 12; i++) c[i] = mod(s + (i - 1) * 30); }
  return { asc, mc, c, whole: !ok };
}
export const inHouse = (c, l) => { for (let i = 1; i <= 12; i++) { const a = c[i], w = mod(c[i % 12 + 1] - a); if (mod(l - a) < w) return i; } return 1; };
export const AS = [['合相', 0, 8, '融合'], ['六分相', 60, 5, '機會'], ['四分相', 90, 7, '張力'], ['三分相', 120, 7, '順流'], ['對分相', 180, 8, '拉扯']];
export function cast({ date, time, tz, lat, lon }) {
  const utc = toUTC(date, time, tz), t = A.MakeTime(utc), P = BD.map((b, i) => { const B = A.Body[b], l = lonOf(B, t), v = A.GeoVector(B, t, true), r = Math.hypot(v.x, v.y, v.z), m = diff(lonOf(B, t.AddDays(.25)), lonOf(B, t.AddDays(-.25))) * 2; return { k: PL[i], l, m, back: m < 0, r, eq: [v.x / r, v.y / r, v.z / r] }; });
  { const s = A.RotateState(A.Rotation_EQJ_ECT(t), A.GeoMoonState(t)), hx = s.y * s.vz - s.z * s.vy, hy = s.z * s.vx - s.x * s.vz; P.push({ k: '北交點', l: atan(hx, -hy), node: true }); }
  const gst = A.SiderealTime(t) * 15, e = eps(t), H = time ? houses(mod(gst + lon), e, lat) : null; for (const p of P) { p.s = Math.floor(p.l / 30); p.d = p.l % 30; p.h = H ? inHouse(H.c, p.l) : null; }
  const pts = H ? [{ k: '上升', l: H.asc, ax: 1 }, { k: '天頂', l: H.mc, ax: 1 }] : []; for (const p of pts) { p.s = Math.floor(p.l / 30); p.d = p.l % 30; }
  const all = [...P.filter(p => !p.node), ...pts], asp = []; for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) { if (all[i].ax && all[j].ax) continue; const q = Math.abs(diff(all[i].l, all[j].l)); for (const [n, a, o, w] of AS) { const orb = Math.abs(q - a), mx = all[i].ax || all[j].ax ? Math.min(o, 5) : o; if (orb <= mx) asp.push({ a: all[i], b: all[j], n, g: a, w, orb }); } }
  return { utc, t, P, pts, H, asp, gst, e, lat, lon };
}
export const dms = d => { let m = Math.floor((d % 30) * 60 + 1e-6); return [Math.floor(m / 60), m % 60]; };
