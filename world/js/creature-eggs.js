// 現成的蛋：裡面已經放好鼓、低、中、高四顆光球。[食材, 第幾段, 多大聲]，第一個帶拍子；K 是先嵌好的珠子
import { bands, colour } from './creature-orb.js';
export const EGGS = [
  { id: 'tech', name: '直拍 130', bpm: 130, F: [['tkd', 0, 1], ['acid', 0, .9], ['stab', 0, .42], ['arp', 3, .3]], K: {} },
  { id: 'house', name: '暖 122', bpm: 122, F: [['hsd', 0, 1], ['round', 0, .9], ['organ', 0, .4], ['arp', 1, .28]], K: {} },
  { id: 'dnb', name: '快 170', bpm: 170, F: [['dnd', 0, 1], ['reese', 0, .95], ['air', 0, .38], ['vib', 0, .33]], K: {} },
  { id: 'jazz', name: '搖擺 120', bpm: 120, F: [['jzd', 0, .7], ['walk', 0, 1], ['ep', 0, .55], ['fl', 0, .47]], K: {} },
  { id: 'lofi', name: '慢 84', bpm: 84, F: [['lfd', 0, 1], ['warm', 0, .9], ['soft', 0, .5], ['vinyl', 0, .45]], K: {} },
  { id: 'dub', name: '空 140', bpm: 140, F: [['dbd', 0, 1], ['sub', 0, .85], ['stab', 3, .32], ['drip', 0, .5]], K: { d: .3 } },
  { id: 'brk', name: '碎 130', bpm: 130, F: [['arD', 0, 1], ['round', 3, .95], ['mar', 0, .45], ['box', 2, .35]], K: { r: .2 } },
  { id: 'amb', name: '環境', bpm: 65, still: 1, F: [['air', 1, .9], ['sea', 0, .32], ['box', 0, .43], ['bird', 0, .27]], K: { r: .5 } },
];
export const PACE = [[.25, '×¼'], [.5, '×½'], [.75, '×¾'], [1, '×1'], [1.5, '×1½'], [2, '×2'], [4, '×4']]; // 一顆自己的快慢
const AT = [[-.17, -.02], [.17, -.02], [-.15, .2], [.15, .2]], B = new Float32Array(8);
export function peek(cv, L, t) { // 下面那排的小蛋：看得到裡面四顆在跳。L 是四個食材
  const D = Math.min(2, devicePixelRatio || 1), w = cv.clientWidth, h = cv.clientHeight; if (!w) return; if (cv.width !== Math.round(w * D)) { cv.width = Math.round(w * D); cv.height = Math.round(h * D); } const x = cv.getContext('2d'); x.setTransform(D, 0, 0, D, 0, 0); x.clearRect(0, 0, w, h);
  L.forEach((it, i) => { if (!it) return; bands(it, t % it.len, B); let e = 0; for (const v of B) e = Math.max(e, v); e *= e; const c = colour(B).map(v => Math.round(255 * v ** .6)), X = w * (.5 + AT[i][0]), Y = h * (.52 + AT[i][1]), R = w * (.085 + .06 * e), g = x.createRadialGradient(X, Y, 0, X, Y, R * 2.1); g.addColorStop(0, `rgba(${c.map(v => Math.round(v + (255 - v) * (.3 + .6 * e)))},1)`); g.addColorStop(.42, `rgba(${c},.95)`); g.addColorStop(.5, `rgba(${c},${.15 + .4 * e})`); g.addColorStop(1, `rgba(${c},0)`); x.fillStyle = g; x.beginPath(); x.arc(X, Y, R * 2.1, 0, 7); x.fill(); });
}
