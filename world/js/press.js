// 百千報：當天那一期立在路邊。封面是那一期用的畫，標題是真的標題。
import * as T from '../vendor/three.js';
import { stage } from './stage.js';
import { meshOf, Kit } from './kit.js';

import { BASE } from './store.js';
export const SITE = BASE + 'news/';
export const label = p => p.ed === 'night' ? '夜刊' : p.ed === 'sp' ? p.t : `第 ${p.no} 期`;
let covers = null; const cover = () => covers ||= Promise.all([fetch('data/covers.json').then(r => r.json()), new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = no; i.src = 'data/covers.webp'; })]).catch(e => { covers = null; throw e; });
const fonts = () => Promise.race([Promise.all([document.fonts?.load('900 60px "Noto Serif TC"', '百千報夜刊'), document.fonts?.load('600 22px "Noto Serif TC"', '第期')]).catch(() => { }), new Promise(r => setTimeout(r, 2500))]);
const W = 512, H = 700;
function wrap(x, t, w, n) { const L = []; let c = ''; for (const ch of self.bwLang?.get() === 'en' && !/[\u3400-\u9fff]/.test(t) ? t.match(/\S+\s*/g) || [] : t) { if (x.measureText(c + ch).width > w && !/[，。、：；！？」』）》〉…]/.test(ch)) { L.push(c); c = ch; if (L.length === n) break; } else c += ch; } if (L.length < n && c) L.push(c); else if (L.length === n) L[n - 1] = L[n - 1].slice(0, -1) + '…'; return L; }
async function paint(c, p) {
  const x = c.getContext('2d'), night = p.ed === 'night', bg = night ? '#1b1f2a' : '#f7f2e6', ink = night ? '#ece6d8' : '#1a1a1a', soft = night ? 'rgba(236,230,216,.55)' : 'rgba(26,26,26,.55)', zh = '"Noto Serif TC","Noto Serif CJK TC",serif';
  const draw = (C) => {
    x.fillStyle = bg; x.fillRect(0, 0, W, H); x.fillStyle = ink; x.textBaseline = 'alphabetic'; x.textAlign = 'left'; x.font = `900 92px ${zh}`; x.fillText('百千報', 30, 108);
    x.textAlign = 'right'; x.font = `600 25px ${zh}`; x.fillStyle = night ? '#e0a45a' : '#b23a2a'; const s = p.ed === 'sp' ? '特輯' : p.ed === 'night' ? '夜刊' : `第${String(p.no).padStart(3, '0')}期`; x.fillText(s, W - 30, 74); x.fillStyle = soft; x.font = `400 21px ${zh}`; x.fillText(p.id.slice(0, 4) + '.' + p.id.slice(4, 6) + '.' + p.id.slice(6, 8), W - 30, 106);
    x.fillStyle = ink; x.fillRect(30, 128, W - 60, 4); x.fillRect(30, 136, W - 60, 1);
    if (C && p.art && C[0].i[p.art] != null) { const [m, im] = C, k = m.i[p.art], t = document.createElement('canvas'); t.width = m.w; t.height = m.h; const y = t.getContext('2d'); y.drawImage(im, k % m.c * m.w, Math.floor(k / m.c) * m.h, m.w, m.h, 0, 0, m.w, m.h); y.globalCompositeOperation = 'source-in'; y.fillStyle = ink; y.fillRect(0, 0, m.w, m.h); x.imageSmoothingQuality = 'high'; const s = Math.min(330 / m.h, 420 / m.w); x.drawImage(t, W / 2 - m.w * s / 2, 156, m.w * s, m.h * s); }
    else { x.fillStyle = night ? '#a03a2c' : '#b23a2a'; x.fillRect(W / 2 - 95, 220, 190, 190); x.fillStyle = '#f7f2e6'; x.textAlign = 'center'; x.font = `900 130px ${zh}`; x.fillText('百', W / 2, 362); }
    x.fillStyle = ink; x.textAlign = 'left'; x.fillRect(30, 504, W - 60, 1.5); x.font = `600 31px ${zh}`; const L = wrap(x, p.o || p.t || p.it[0]?.[2] || '', W - 60, 2); L.forEach((l, i) => x.fillText(l, 30, 548 + i * 41)); let yy = 548 + L.length * 41 + 4; x.font = `400 19px ${zh}`; x.fillStyle = soft; for (const it of [...(p.o && p.t && p.t !== p.o ? [[0, 0, p.t]] : []), ...p.it.slice(p.o || p.t ? 0 : 1, 4)]) { if (yy > H - 22) break; x.fillText(wrap(x, it[2], W - 60, 1)[0], 30, yy); yy += 28; }
  };
  draw(null); let [C] = await Promise.all([cover().catch(() => null), fonts()]); if (p.art && C?.[0].i[p.art] == null) C = await new Promise(ok => { const i = new Image(); i.onload = () => ok([{ w: i.naturalWidth, h: i.naturalHeight, c: 1, i: { [p.art]: 0 } }, i]); i.onerror = () => ok(C); i.src = `${SITE}art/${String(p.art).padStart(2, '0')}.webp`; }); draw(C); return true;
}
export const back = (() => { let p; return () => { if (p) return p; const k = new Kit(); for (const s of [-1, 1]) k.box(.07, 1.75, .07, '#a07c52', { x: s * .58, y: .84, z: -.46, rx: .22, r: .02 }); k.box(1.36, .07, .2, '#a07c52', { y: .15, z: .2, r: .02 }).box(1.36, .13, .05, '#8d6b45', { y: .2, z: .3, r: .02 }); for (const s of [-1, 1]) k.box(.07, 2.05, .07, '#b08c60', { x: s * .58, y: .98, z: -.18, rx: -.42, r: .02 }); return p = k.build(); }; })();
const fronts = new Map(); export function front(p) { // 封面貼圖
  if (fronts.has(p.id)) return fronts.get(p.id); const c = document.createElement('canvas'); c.width = W; c.height = H; const tex = new T.CanvasTexture(c); tex.colorSpace = T.SRGBColorSpace; tex.anisotropy = 8; paint(c, p).then(() => { tex.needsUpdate = true; stage.draw(); }); if (fronts.size > 12) fronts.delete(fronts.keys().next().value); fronts.set(p.id, tex); return tex;
}
export function paper(p) { // 一份報紙，靠在小木架上
  const g = new T.Group(), tex = front(p);
  const geo = new T.PlaneGeometry(1.42, 1.94, 14, 18), P = geo.attributes.position; for (let i = 0; i < P.count; i++) { const x = P.getX(i), y = P.getY(i); P.setZ(i, .055 * Math.cos(x * 2.2) + .02 * Math.sin(y * 3 + x) - (y > .7 ? (y - .7) ** 2 * .5 : 0)); } geo.computeVertexNormals();
  const night = p.ed === 'night', face = new T.Mesh(geo, new T.MeshStandardMaterial({ map: tex, roughness: .95, side: T.DoubleSide })), sheet = new T.MeshStandardMaterial({ color: night ? '#2a2f3d' : '#e9e1cf', roughness: 1, side: T.DoubleSide }); face.castShadow = true; const u = new T.Group(); u.add(face); [.03, .055].forEach((d, i) => { const m = new T.Mesh(geo, sheet); m.position.set(.018 * (i + 1), .012 * (i + 1), -d); m.rotation.z = -.008 * (i + 1); u.add(m); }); u.position.set(0, 1.2, -.12); u.rotation.x = -.42; g.add(u, meshOf(back())); return g;
}
