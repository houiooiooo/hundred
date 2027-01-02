// 百千的書｜地方。每一個都是他文章裡寫過的，疊在同一塊地上；沒寫顏色的，每次打開隨便配一個說得過去的。
import * as T from '../vendor/three.js';
import { Kit, M, mesh, make, joint, word, sign, glow, pool, mine, hazy, tinted, Round, rnd, pick, span, chance, clamp, lerp, damp, smooth, TAU } from './land-kit.js';
import { air, HAZE } from './land-sky.js';

// 很淺的水面上，一塊一塊分開的地。場景裡面寫的還是原本的座標；這次抽到誰、站在哪塊地，由 land-draw.js 決定，lay() 照著搬。
// 每個場景：plot 自己原本的地、w/d 佔多大（半寬、半長）、g 地面、mv [原本的範圍 x0,x1,z0,z1, 站在自己的地上時往 x 移, 往 z 移]、
// lamp 自己的燈 [x, y, z, 多遠, 顏色]（原本的座標）、skin 要用到哪些烤好的身體（檔案還是舊的就先不抽它）、tree 旁邊的大樹 [離中心 x, z, 哪一種]、only 只能待在自己的地
export const SETS = { // rest：收起來休息的場景（後面是篇名代號），島上、路上都不抽，書頁上也不寫那篇的句子；拿掉 rest 就回來（主編 2026-12-26「奇幻場景收起來」「76、還有佛寺收起來」）。book.js 的 REST 要一起改
  store: { plot: 'store', w: 8.8, d: 5.8, g: 'stone', mv: [[-14.8, -4.6, 22.6, 29.4, -10.4, 18]], lamp: [[-10.6, 2.3, 28.6, 8.5, [2.5, 2.45, 2]]], tree: [[-7.4, 2.6, 'bamboo']] },
  temple: { rest: 'material-03', plot: 'temple', w: 8, d: 5.8, g: 'stone', mv: [[5.2, 14.2, 22.4, 28.9, 12.4, 19.4]], lamp: [[9.6, 2.7, 25.9, 7, [2.1, 1.05, .42]]], tree: [[-6.4, 2.2, 'bamboo'], [6.6, -2.6, 'banyan']] },
  bench: { plot: 'bench', w: 3.7, d: 2.9, g: 'grass', mv: [[-13.2, -9.8, 13.2, 15.2, 4.6, 14.8]], tree: [[2, 1.4, 'frangi']] },
  shop: { plot: 'shop', w: 9.4, d: 9.2, g: 'stone', mv: [[4.8, 16.4, 4.2, 18, 13.6, 10]], lamp: [[10.4, 2.1, 6.9, 7.5, [.5, 1.75, 1.95]], [7.2, 3.3, 17.6, 6.5, [2.3, 1.85, 1.15]], [10.4, 3.4, 12.4, 8, [1.0, .82, .55]]], tree: [[8, 6.4, 'camphor'], [7.6, -6, 'banana'], [-7.4, 6.2, 'datura']] },
  meadow: { w: 4.6, d: 3.6, g: 'stone', lamp: [[1.9, 2.7, -.75, 7, [6.4, 3.8, 1.55]], [-2.5, 2.4, 1, 4.4, [.3, .42, .8]]] }, // 〈鞦韆〉，land-linger.js
  shed: { w: 4.6, d: 3.6, g: 'stone', lamp: [[1.2, 1.7, -.4, 4.6, [2.2, 1.65, .9]]] }, // 〈新貓〉，land-linger.js
  redmoon: { w: 4.6, d: 3.6, g: 'stone', lamp: [[1.6, 3.0, -1.0, 4.6, [1.35, .3, .26]], [.5, 2.3, 1.9, 2.9, [1.7, 1.8, 2.2]]] }, // 〈與月光〉，land-linger.js
  tinsea: { w: 4.6, d: 3.6, g: 'stone', lamp: [[-2.3, 2.3, 2.7, 6.4, [2.5, 1.75, 1.08]], [2.6, 2.4, 2.4, 4.6, [.5, .5, .66]]] }, // 〈麵包與馬〉，land-linger.js
  bird: { plot: 'bird', w: 4.9, d: 4.4, g: 'grass', mv: [[-5.8, -2, 2.8, 7.8, 3.9, 8.4]], lamp: [[-4, 3.4, 7.4, 5.5, [1.2, .7, .32]]], tree: [[3.2, -2.4, 'banyan']] },
  hut: { plot: 'hut', w: 5.6, d: 5, g: 'grass', mv: [[-16.9, -11.4, 2.6, 8.3, -18.8, -2.4]], tree: [[-3.6, -2.6, 'camphor']] },
  school: { plot: 'school', w: 13.4, d: 8.8, g: 'track', mv: [[-4.8, 13.8, -14.8, -.8, 5, -5]], lamp: [[1.6, 5.2, -12, 11, [.75, .7, 1.05]]], tree: [[11.8, 4, 'frangi'], [-11.8, -.6, 'camphor'], [9.4, -6, 'pandan']] },
  hill: { plot: 'hill', w: 8.6, d: 8.4, g: 'grass', mv: [], hill: 1, lamp: [[1.6, 4.4, .55, 5.5, [2.6, 1.05, .32]]], tree: [[-6.4, 4.6, 'bamboo'], [5.4, -5.4, 'bamboo'], [5.6, 5, 'datura']] },
  ufo: { plot: 'ufo', w: 6.8, d: 5.6, g: 'stone', mv: [[-13.8, -6.15, -22, -13.4, -20.4, -24.6]], lamp: [[-9.6, 1.9, -18.4, 6.5, [.75, 1.5, 1.95]]], tree: [[-5.2, 2.6, 'pandan'], [5.4, -3, 'pandan']] },
  tv: { plot: 'tv', w: 2.5, d: 2.1, g: 'sand', mv: [[-6.15, -2.9, -22.6, -18.8, -4.4, -16.6]], lamp: [[-4.6, 1.5, -20.2, 4, [.35, 1.05, .75]]] },
  brulee: { plot: 'brulee', w: 6, d: 5, g: 'sand', mv: [[10.9, 17.6, -22.1, -15.9, 16.6, -13.8]], tree: [[4.6, 2.6, 'pandan'], [-4.4, 2, 'datura']] },
  shell: { plot: 'shell', w: 4.2, d: 3, g: 'sand', mv: [[6.4, 10.9, -22.8, -18.6, 10.8, -19.4]] },
  market: { plot: 'pier', only: 'pier', w: 3.4, d: 3, g: 'sand', mv: [[9.9, 19.4, -54, -23.4, 9, -26]], lamp: [[14.6, 3.2, -46, 12, [2.9, 1.75, .8]]] },
  flags: { plot: 'flags', w: 11.5, d: 2.1, g: 'sand', mv: [[-20.2, 2.4, -25.2, -22.4, -2, -36]] },
  tetra: { w: 4.6, d: 4.1, g: 'sand', lamp: [[1.6, 2.2, 2.4, 5.6, [1.9, 1.35, 1.25]], [1.9, 1.5, -3.6, 4.2, [1.5, .75, .4]]] }, // 〈海浪與骨折〉，land-linger.js
  roofmouse: { w: 4.6, d: 3.6, g: 'stone', lamp: [[-1.1, 3.1, .15, 1.7, [1.7, 1.0, .45]], [-.1, 2.95, 1.75, 2.2, [.75, .50, .36]]] }, // 〈小老鼠〉，land-linger.js
  piano: { plot: 'piano', w: 2.3, d: 2.3, g: '', mv: [[-17.8, -13.4, -29.8, -25.1, -14.4, -39]] },
  // 以下在 land-more.js：自己的座標，(0, 0) 就是地的中心，燈和樹也是
  suan: { w: 5.6, d: 5.4, g: 'stone', lamp: [[0, 2.4, .2, 7.5, [2.3, 1.05, .7]]], tree: [[-4.7, -.6, 'banyan']] },
  aqua: { w: 4.9, d: 4.1, g: 'stone', skin: ['gold', 'seal'], lamp: [[-.4, 2.0, -.2, 7, [.55, 1.7, 1.75]]] },
  lake: { w: 4.6, d: 4.6, g: '', lamp: [[0, 2.2, .3, 6.5, [.5, 1.35, 1.45]]] },
  studio: { w: 4.1, d: 3, g: 'stone', skin: ['hen'], lamp: [[1.1, 1.9, .5, 4.5, [2.3, 1.7, .9]]], tree: [[-3.1, -1.3, 'camphor']] },
  brick: { w: 2.9, d: 2.6, g: 'stone' },
  valley: { w: 6.6, d: 5.2, g: 'grass' },
  view: { w: 7, d: 2.4, g: '', lamp: [[3.9, 2.2, .8, 6, [1.9, 1.4, .7]]] },
  blank: { w: 4.2, d: 3, g: 'sand' },
  bank: { w: 5.7, d: 4.9, g: 'stone', skin: ['robber'], lamp: [[0, 2.2, .7, 6, [2.0, 1.5, .85]]] },
  years: { w: 7.6, d: 3.6, g: 'grass', skin: ['swimmer'], lamp: [[-2.3, 1.2, 1.4, 3.4, [2.4, 1.9, 1.1]], [-3.5, 1.5, 1.75, 1.5, [2.2, 1.7, 1.1]]] },
  monster: { w: 6.4, d: 6.2, g: 'stone', skin: ['monster'], lamp: [[0, 1.2, -1.6, 4.6, [2.6, .9, 1.0]], [-3.6, 1.8, 3.2, 5, [2.6, 1.8, 1.0]]] },
  elephant: { w: 6.6, d: 5, g: 'stone' },
  flowers: { w: 4.2, d: 3.4, g: 'grass' },
  button: { w: 4.4, d: 3.8, g: 'grass', lamp: [[.1, 1.9, .4, 5, [2.1, 1.6, .95]]] },
  toys: { w: 4.6, d: 3.8, g: 'grass', tree: [[-3.5, -2.1, 'camphor']] },
  maze: { w: 4.1, d: 3.8, g: 'stone' },
  moonsea: { w: 4.1, d: 3.5, g: '', lamp: [[-.2, 2.6, -.8, 6, [1.5, 1.45, 1.3]]] },
  dolphin: { w: 3.8, d: 3.4, g: '', lamp: [[1.1, 2.3, .4, 4, [.5, 1.2, 1.35]]] },
  cliff: { w: 3.9, d: 3.7, g: 'grass' },
  ghost: { w: 3.9, d: 3.5, g: '' },
  dustbath: { w: 4, d: 3.3, g: 'grass' },
  aries: { w: 4.1, d: 3.5, g: 'stone', lamp: [[0, 2.1, -.7, 4.5, [2.2, 1.6, .9]]] },
  zoo: { w: 4.2, d: 3.8, g: 'grass' },
  dust: { w: 3.9, d: 3.1, g: 'stone', lamp: [[1.2, 2.2, .6, 4, [1.9, 1.5, .9]]] },
  // 首頁道路才有的；從「遇見過的」去找牠的時候，書世界才為牠多一座島（call）
  wall: { call: 1, w: 3.2, d: 2.2, g: 'stone' }, dino: { call: 1, w: 3.6, d: 3.6, g: 'stone', lamp: [[-.6, 3.2, 2.6, 5.5, [2.2, 2, 1.4]]] },
  // 55 到 62（land-prose.js）
  room: { w: 4.1, d: 3.5, g: 'grass' },
  rail: { w: 6.5, d: 4.6, g: 'grass' },
  ideal: { w: 4.4, d: 3.3, g: 'grass' },
  goats: { w: 4.4, d: 4, g: 'grass' },
  stain: { w: 4.4, d: 2.8, g: 'grass' },
  bakery: { w: 4.4, d: 3.2, g: 'grass', lamp: [[-1.26, 1.7, -1.05, 2.4, [.85, .55, .28]], [.35, 1.7, -1.05, 2.1, [.8, .5, .25]]] },
  lingo: { w: 4.4, d: 3.8, g: 'sand' },
  squirrel: { w: 3.7, d: 3.2, g: 'grass' },
  // 71 到 80（land-far.js）
  taishan: { w: 5.1, d: 2.6, g: 'grass' },
  nianhuo: { w: 3.9, d: 5.2, g: 'stone' },
  angel: { w: 3.6, d: 3.1, g: 'grass' },
  tower: { w: 4.4, d: 3.8, g: 'stone' },
  river: { w: 5.2, d: 3.4, g: 'stone' },
  soup: { rest: 'material-70', w: 4.7, d: 3.5, g: 'sand' },
  busstop: { w: 4.6, d: 3.6, g: '' },
  breathe: { w: 4.4, d: 3.7, g: '' },
  scenery: { w: 4.6, d: 3.5, g: 'sand' },
  pool: { w: 4.5, d: 3.4, g: 'stone' },
  // 81 到 90（land-far-b.js）
  spring: { w: 4.4, d: 3.3, g: 'grass' },
  green: { w: 4.5, d: 3.5, g: 'grass' },
  meteor: { w: 4.3, d: 3.2, g: 'grass' },
  summer: { w: 4.4, d: 3.2, g: 'sand' },
  fly: { w: 3.6, d: 3.0, g: '' },
  detail: { w: 4.6, d: 3.6, g: 'grass' },
  alone: { w: 4.6, d: 3.4, g: 'stone' },
  paper: { w: 3.3, d: 2.7, g: '' },
  tender: { w: 4.5, d: 3.4, g: 'grass' },
  bluebed: { w: 4.4, d: 3.4, g: '' },
  redway: { w: 4.4, d: 3.4, g: 'sand' },
  hues: { w: 4.5, d: 3.4, g: 'sand' },
  // 91 到 100（land-far-c.js）
  micro: { w: 4.3, d: 3.0, g: 'stone' },
  hollow: { w: 4.3, d: 3.5, g: 'grass' },
  mirror: { w: 4.4, d: 3.4, g: '' },
  quanta: { w: 4.0, d: 3.2, g: 'sand' },
  await: { w: 4.1, d: 3.1, g: 'grass' },
  owls: { w: 3.6, d: 2.9, g: 'grass', lamp: [[2.1, 1.8, -.4, 2.1, [2.0, 1.05, .42]], [.36, 2.97, -.45, 3.1, [1.5, .9, .46]], [-.9, 2.65, .5, 3, [2.5, 1.62, .92]]] }, // 〈夜貓子〉，land-two.js。沒有連到哪一篇，名字寫在 book.js 的 real()
  orange: { w: 3.9, d: 3.2, g: 'grass' },
  fire: { w: 4.4, d: 2.9, g: 'stone' },
  dance: { w: 4.2, d: 3.3, g: 'grass' },
  love: { w: 4.5, d: 3.3, g: 'stone' },
  rolls: { w: 4.4, d: 3.5, g: 'sand' },
  carn: { w: 2.4, d: 2.1, g: 'sand', lamp: [[.4, 1.9, .5, 4, [1.0, .95, 1.3]]] },
};
// 地的位置，從來不動：[x, z, 名字]。最後兩個在水裡
export const PLOTS = [[-21, 43, 'store'], [22, 45, 'temple'], [-6.8, 29, 'bench'], [24, 20, 'shop'], [-22, 19.8, 'meadow'], [0, 13, 'bird'], [-33, 3, 'hut'], [8.2, -13.4, 'school'], [-25, -18, 'hill'], [-30, -43, 'ufo'], [-9, -37, 'tv'], [30, -33, 'brulee'], [20, -40, 'shell'], [23.6, -48.4, 'pier'], [-11, -60, 'flags'], [4.2, -55, 'tetra'], [-30, -66, 'piano']];
// 一直都在的：下橋的那塊、和水中間只有一棵樹的小島 [x, z, 半寬, 半長, 地面, 名字]
export const FIXED = [[0, 54.5, 6.6, 4.6, 'sand', 'land'], [14, 35.4, 1.9, 1.7, 'grass'], [-38.5, -55, 2, 1.8, 'grass'], [39, 5, 2.1, 1.9, 'grass'], [-1.4, -2.2, 1.7, 1.5, 'grass'], [-37, 30, 1.8, 1.6, 'grass'], [35.5, 34, 1.7, 1.5, 'grass'], [8, -45, 1.6, 1.5, 'sand']];
export const SEA = -.16, HILL = [0, 900, 5.6, 0], DEEP = -.6, SIZE = [90, 158, -9], ISLES = []; // ISLES：這次有的地 [x, z, 半寬, 半長, 地面, 名字]
let MOVE = []; const home = k => PLOTS.find(p => p[2] === SETS[k].plot);
export const at = {}; // 這次每個場景的中心在哪
export function lay(on) { // 照抽到的擺好：on = { 場景: 第幾塊地 }
  H = null; for (const k in at) delete at[k]; MOVE = []; ISLES.length = 0; HILL.splice(0, 4, 0, 900, 5.6, 0); for (const k in on) { const s = SETS[k], [hx, hz] = home(k) || [], [x, z] = PLOTS[on[k]]; at[k] = [x, z]; for (const [a, b, c, d, u, v] of s.mv || []) MOVE.push([a, b, c, d, u + x - hx, v + z - hz]); if (s.g) ISLES.push([x, z, s.w, s.d, s.g, k]); if (s.hill) HILL.splice(0, 4, x, z, 5.6, 3.3); } ISLES.push(...FIXED);
}
export function MV(x, z) { for (const [a, b, c, d, u, v] of MOVE) if (x >= a && x <= b && z >= c && z <= d) return [x + u, z + v]; return [x, z]; }
const ROAD = [[3, 49], [7, 39], [9.4, 29], [10.6, 19], [13, 8.6], [21, 3.4], [31, .6], [36, -9], [34, -20], [25, -26], [12, -27.4], [-2, -28.6], [-12, -29], [-21, -31.4], [-32, -31], [-38, -21], [-36.6, -9], [-28, -5.4], [-19, -3.6], [-11, 2], [-8.4, 10], [-8.8, 19], [-13, 29], [-9.6, 38], [-3, 46.4]];
export const road = new T.CatmullRomCurve3(ROAD.map(([x, z]) => new T.Vector3(x, 0, z)), true, 'catmullrom', .5);
export const rd = new Round(SIZE[0], SIZE[1], 0, SIZE[2]); // 書世界一圈有多大：走到邊緣，就從另一邊走出來
const CELL = .5, GX = Math.round(SIZE[0] / CELL) + 1, GZ = Math.round(SIZE[1] / CELL) + 1, X0 = -SIZE[0] / 2, Z0 = SIZE[2] - SIZE[1] / 2; let H = null;
export const shape = (q, x, z) => { const dx = (x - q[0]) / q[2], dz = (z - q[1]) / q[3], a = Math.atan2(dz, dx), s = q[0] * 1.7 + q[1]; return Math.pow(Math.pow(Math.abs(dx), 2.4) + Math.pow(Math.abs(dz), 2.4), 1 / 2.4) * (1 + .06 * Math.sin(a * 3 + s) + .035 * Math.sin(a * 7 + s * 2)); };
const cell = (i, j) => ((i % (GX - 1)) + GX - 1) % (GX - 1) + (((j % (GZ - 1)) + GZ - 1) % (GZ - 1)) * GX;
function field() { // 高低先算好放在格子裡，之後查就好
  H = new Float32Array(GX * GZ).fill(0); const P = road.getSpacedPoints(700), R = 5; for (const q of P) { const i0 = Math.round((q.x - R - X0) / CELL), i1 = Math.round((q.x + R - X0) / CELL), j0 = Math.round((q.z - R - Z0) / CELL), j1 = Math.round((q.z + R - Z0) / CELL); for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const d = Math.hypot(X0 + i * CELL - q.x, Z0 + j * CELL - q.z), e = smooth(3.7, 2.1, d), k = cell(i, j); if (e > H[k]) H[k] = e; } }
  for (const q of ISLES) { const w = q[2] * 1.45, d = q[3] * 1.45; for (let j = Math.floor((q[1] - d - Z0) / CELL); j <= Math.ceil((q[1] + d - Z0) / CELL); j++) for (let i = Math.floor((q[0] - w - X0) / CELL); i <= Math.ceil((q[0] + w - X0) / CELL); i++) { const k = shape(q, X0 + i * CELL, Z0 + j * CELL), e = smooth(1 + 1.1 / Math.min(q[2], q[3]), 1 - .5 / Math.min(q[2], q[3]), k), c = cell(i, j); if (e > H[c]) H[c] = e; } }
  for (let j = 0; j < GZ; j++) H[GX - 1 + j * GX] = H[j * GX]; for (let i = 0; i < GX; i++) H[i + (GZ - 1) * GX] = H[i]; // 兩邊同高，接起來沒有縫
  for (let j = 0; j < GZ; j++) for (let i = 0; i < GX; i++) { const x = X0 + i * CELL, z = Z0 + j * CELL, k = i + j * GX; H[k] = lerp(DEEP, 0, H[k]) + HILL[3] * Math.exp(-((x - HILL[0]) ** 2 + (z - HILL[1]) ** 2) / (HILL[2] ** 2)) * H[k]; }
}
export function ground(x, z) { if (!H) field(); x = rd.x(x); z = rd.z(z); const u = clamp((x - X0) / CELL, 0, GX - 1.001), v = clamp((z - Z0) / CELL, 0, GZ - 1.001), i = u | 0, j = v | 0, a = u - i, b = v - j, k = i + j * GX; return (H[k] * (1 - a) + H[k + 1] * a) * (1 - b) + (H[k + GX] * (1 - a) + H[k + GX + 1] * a) * b; }
export const onLand = (x, z) => ground(x, z) > SEA + .03;

export function* terrain(W) {
  const [w, d, cz] = SIZE, g = new T.PlaneGeometry(w, d, w * 2, d * 2); g.rotateX(-Math.PI / 2); g.translate(0, 0, cz); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setY(i, ground(p.getX(i), p.getZ(i))); yield; g.computeVertexNormals(); yield;
  const px = 17, X = x => (x + w / 2) * px, Y = z => (z - cz + d / 2) * px, P = road.getSpacedPoints(700), path = c => { c.beginPath(); P.forEach((q, i) => c[i ? 'lineTo' : 'moveTo'](X(q.x), Y(q.z))); c.closePath(); }, blob = (c, x, z, rx, rz, cs, n, al = .8, r0 = .3, r1 = 1.1) => { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, q = Math.sqrt(Math.random()); c.globalAlpha = al * (.35 + .65 * Math.random()); c.fillStyle = pick(cs); const r = span(r0, r1) * px, r2 = r * span(.5, 1), o = Math.random() * 3, W_ = w * px, H_ = d * px, x_ = X(x + Math.cos(a) * rx * q), y_ = Y(z + Math.sin(a) * rz * q); for (const u of x_ < r ? [0, W_] : x_ > W_ - r ? [0, -W_] : [0]) for (const v of y_ < r ? [0, H_] : y_ > H_ - r ? [0, -H_] : [0]) { c.beginPath(); c.ellipse(x_ + u, y_ + v, r, r2, o, 0, TAU); c.fill(); } } /* 壓到邊的，另一邊補畫一次，兩邊接得起來 */ c.globalAlpha = 1; };
  const COL = { sand: ['#9d9079', '#aa9d86', '#92856e', '#a3978a'], grass: ['#5d6845', '#6a7450', '#525d3c', '#737a56'], stone: ['#7d786f', '#89847a', '#716c64'], track: ['#8d8069', '#998c75', '#837660'] }, SW = MV(4.4, -7.2);
  const map = word((c, CW, CH) => {
    c.fillStyle = '#8d8370'; c.fillRect(0, 0, CW, CH); blob(c, 0, cz, w * .74, d * .74, ['#948a77', '#857b69', '#9a907d', '#7d7463'], 3000, .4, .6, 2.4); for (const q of ISLES) { const n = q[2] * q[3], cs = COL[q[4]]; blob(c, q[0], q[1], q[2] * 1.06, q[3] * 1.06, COL.sand, n * 9, .6); blob(c, q[0], q[1], q[2] * (q[4] === 'grass' ? .93 : .9), q[3] * (q[4] === 'grass' ? .93 : .9), cs, n * 22, .75); }
    if (W.has.school) { blob(c, SW[0], SW[1], 9.2, 5.9, ['#7c4838', '#865040', '#76432f', '#8a5545'], 5200, .5, .12, .5); c.strokeStyle = '#cfc7b6'; for (let i = 0; i < 4; i++) for (let k = 0; k < 90; k++) { c.globalAlpha = .25 + .5 * Math.random(); c.lineWidth = span(.05, .1) * px; const a = k / 90 * TAU; c.beginPath(); c.ellipse(X(SW[0]), Y(SW[1]), (7.9 - i * .75) * px, (4.9 - i * .75) * px, 0, a, a + TAU / 90 * .94); c.stroke(); } c.globalAlpha = 1; } if (W.has.meadow) { const [a, b] = MV(-8.6, 9.2); for (const q of [-.95, .95]) blob(c, a + q, b, .5, 1.2, ['#7a6b52', '#86765c'], 60, .7, .1, .4); }
    c.lineJoin = c.lineCap = 'round'; path(c); c.globalAlpha = .55; c.strokeStyle = '#8f887c'; c.lineWidth = 3.9 * px; c.stroke(); c.globalAlpha = 1; path(c); c.strokeStyle = '#85807a'; c.lineWidth = 3.3 * px; c.stroke(); path(c); c.strokeStyle = '#4c4c50'; c.lineWidth = 3 * px; c.stroke(); for (let i = 0; i < 6400; i++) { const q = pick(P); c.globalAlpha = .16; c.fillStyle = pick(['#3a3a3e', '#5f5f63', '#47474b']); const r = span(.05, .5) * px; c.beginPath(); c.ellipse(X(q.x + span(-1.2, 1.2)), Y(q.z + span(-1.2, 1.2)), r, r * .6, Math.random() * 3, 0, TAU); c.fill(); } c.globalAlpha = 1; path(c); c.strokeStyle = '#c4bdac'; c.lineWidth = .1 * px; c.setLineDash([1.6 * px, 2.2 * px]); c.globalAlpha = .7; c.stroke(); c.setLineDash([]); c.globalAlpha = 1;
  }, w * px, d * px); map.anisotropy = 8; map.wrapS = map.wrapT = T.RepeatWrapping;
  yield; const mk = word((c, CW, CH) => { const k = CW / (w * px); c.scale(k, k); c.fillStyle = '#000'; c.fillRect(0, 0, w * px, d * px); for (const q of ISLES) if (q[4] !== 'sand') blob(c, q[0], q[1], q[2] * .9, q[3] * .9, [q[4] === 'grass' ? '#0f0' : '#00f'], q[2] * q[3] * 8, 9); c.globalAlpha = 1; path(c); c.strokeStyle = '#f00'; c.lineWidth = 3.2 * px; c.lineJoin = 'round'; c.stroke(); }, 540, 948); mk.colorSpace = T.NoColorSpace; mk.wrapS = mk.wrapT = T.RepeatWrapping;
  const m = tinted(new T.MeshLambertMaterial({ map }), s => { s.uniforms.tM = { value: mk }; s.fragmentShader = s.fragmentShader.replace('#include <common>', '#include <common>\nuniform sampler2D tM;').replace('fine(vDt.xyz,vDt.w,', `vec3 mk=texture2D(tM,vec2(vDt.x/${w.toFixed(1)}+.5,.5-(vDt.z-(${cz.toFixed(1)}))/${d.toFixed(1)})+(vf(vDt.xyz*3.)-.5)*.004).rgb;vec3 vR=vec3(abs(vDt.x)+sin(vDt.z*${(TAU * 2 / d).toFixed(6)})*3.,vDt.y,abs(vDt.z-(${cz.toFixed(1)}))+sin(vDt.x*${(TAU * 2 / w).toFixed(6)})*3.);fine(vR,mk.r>.5?13.:mk.g>.5?9.:mk.b>.5?7.:0.,`).replace('{float g0=', '{float wt=1.-smoothstep(-.16,-.05,vDt.y);diffuseColor.rgb*=1.-.3*wt*(1.-smoothstep(-.3,-.16,vDt.y)*.0);if(mk.g>.5)gG=.05;}{float g0='); }, 'ground'), out = [], NX = 4, NZ = 6, ix = g.index.array; // 切成 24 塊：看不到的不畫，走到邊緣時一塊一塊接到前面去
  for (let a = 0; a < NX; a++) for (let b = 0; b < NZ; b++) { const i0 = Math.round(w * 2 * a / NX), i1 = Math.round(w * 2 * (a + 1) / NX), j0 = Math.round(d * 2 * b / NZ), j1 = Math.round(d * 2 * (b + 1) / NZ), L = new Uint32Array((i1 - i0) * (j1 - j0) * 6); let n = 0; for (let j = j0; j < j1; j++) { const k = (j * w * 2 + i0) * 6, e = (i1 - i0) * 6; L.set(ix.subarray(k, k + e), n); n += e; } const G = new T.BufferGeometry(); for (const k of ['position', 'normal', 'uv']) G.setAttribute(k, g.attributes[k]); G.setIndex(new T.BufferAttribute(L, 1)); const x = -w / 2 + (i0 + i1) / 4, z = cz - d / 2 + (j0 + j1) / 4, hx = (i1 - i0) / 4, hz = (j1 - j0) / 4; G.boundingBox = new T.Box3(new T.Vector3(x - hx, DEEP, z - hz), new T.Vector3(x + hx, 3.6, z + hz)); G.boundingSphere = G.boundingBox.getBoundingSphere(new T.Sphere()); const q = new T.Mesh(G, m); q.receiveShadow = true; q.userData.land = true; q.userData.at = [x, z]; q.userData.r = Math.hypot(hx, hz); W.scene.add(q); out.push(q); }
  const far = new T.Mesh(new T.PlaneGeometry(700, 700).rotateX(-Math.PI / 2), tinted(new T.MeshLambertMaterial({ color: '#8d8370' }), s => { s.fragmentShader = s.fragmentShader.replace('{float g0=', 'diffuseColor.rgb*=.7;{float g0='); }, 'bed')); far.position.y = DEEP - .03; far.userData.air = true; W.scene.add(far); W.bed = far; return out;
}
export function sea(W) { const q = new T.Mesh(new T.PlaneGeometry(1500, 1500).rotateX(-Math.PI / 2)); q.position.y = SEA; q.userData.sea = true; W.scene.add(q); return q; } // 水面的樣子在 land-sky.js 的 Water

// ── 鞦韆：真的擺，會慢慢盪上去 ──
export class Swing {
  constructor(up, x, top, len, wood) {
    this.g = new T.Group(); this.g.position.set(x, top, 0); this.len = len; this.q = span(-.1, .1); this.v = 0; this.a = .06; up.add(this.g); const n = Math.round(len / .062), I = new T.InstancedMesh(new T.TorusGeometry(.032, .0085, 5, 9), M.metal, n * 2), m = new T.Matrix4(), e = new T.Euler(), qt = new T.Quaternion(), one = new T.Vector3(1, 1.35, 1), p = new T.Vector3();
    for (let s = 0; s < 2; s++) for (let i = 0; i < n; i++) I.setMatrixAt(s * n + i, m.compose(p.set(s ? .27 : -.27, -i * .062 - .02, 0), qt.setFromEuler(e.set(0, i % 2 ? Math.PI / 2 : 0, 0)), one)); I.castShadow = true; this.g.add(I); joint(this.g, k => { k.box(.64, .038, .115, wood, { y: -len, z: -.062, r: .012 }).box(.64, .038, .115, wood, { y: -len, z: .062, r: .012 }); for (const s of [-1, 1]) { k.box(.04, .012, .25, 'm:#6a6c6e', { x: .27 * s, y: -len + .024, r: .003 }).tor(.03, .008, 'm:#6a6c6e', { x: .27 * s, y: -len + .06 }); for (const z of [-.09, .09]) k.sph(.011, 'm:#8a8d90', { x: .27 * s, y: -len + .033, z }); } });
  }
  step(dt) { const w2 = 9.8 / this.len, n = Math.max(1, Math.ceil(dt / .01)), h = dt / n; for (let i = 0; i < n; i++) { const E = .5 * this.v * this.v + w2 * (1 - Math.cos(this.q)), E0 = w2 * (1 - Math.cos(this.a)); if (E0 > .01 && Math.abs(this.v) + Math.abs(this.q) < .02) this.v += .05; this.v += (-w2 * Math.sin(this.q) + clamp((E0 - E) * .4, -.45, .7) * this.v) * h; this.q += this.v * h; } this.q = clamp(this.q, -1.55, 1.55); this.g.rotation.x = -this.q; this.pump = damp(this.pump || 0, clamp(this.v * .9, -1, 1) * clamp(this.a / 1.2, 0, 1), 7, dt); }
}

// ── 上千隻熱帶魚：平常一缸一種顏色；有時候會整群游出來，在天上繞一圈 ──
const FC = ['#ff7a2f', '#ffd23e', '#2fa8ff', '#ff4f6d', '#39d3a7', '#f4f7ff', '#b07cff', '#ff9ec0', '#c6e94a', '#e8402c', '#5ce0ff', '#ffb35a', '#7f8cff', '#ff6bd0', '#8be36b', '#ffe9a8'];
export function shoal(tanks, path) {
  const per = 63, N = tanks.length * per, P = [], ns = [], f = (a, b, c, s) => { P.push(...a, ...b, ...c); ns.push(s, s, s); }, n = [.5, 0, 0], u = [.08, .3, 0], d = [.05, -.27, 0], t = [-.36, 0, 0]; for (const q of [[.1, 0, .1], [.1, 0, -.1]]) { f(n, u, q, 1.05); f(u, t, q, .95); f(n, d, q, .72); f(d, t, q, .62); } f(t, [-.66, .26, 0], [-.55, 0, 0], .9); f(t, [-.66, -.26, 0], [-.55, 0, 0], .7); f([.02, .28, 0], [-.22, .4, 0], [-.18, .17, 0], .85);
  const g = new T.InstancedBufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(P, 3)); g.setAttribute('sh', new T.Float32BufferAttribute(ns, 1)); g.instanceCount = N; const col = new T.Color(), A = (k, n_, fn) => { const a = new Float32Array(N * n_); for (let i = 0; i < N; i++) a.set(fn(i, tanks[Math.floor(i / per)]), i * n_); g.setAttribute(k, new T.InstancedBufferAttribute(a, n_)); };
  A('c0', 4, (i, q) => [q.x, q.y, q.z, q.a]); A('m', 4, i => [rnd(i) * 6.283, .5 + rnd(i + .3) * .8, (rnd(i + .6) - .5) * .4, (rnd(i + .9) - .5) * .3]); A('z', 3, (i, q) => [q.s * (.8 + rnd(i + .2) * .45), rnd(i + .45), rnd(i + .77)]); A('k1', 3, (i, q) => col.set(q.c).offsetHSL((rnd(i + .7) - .5) * .03, 0, (rnd(i + .8) - .5) * .12).toArray()); A('k2', 3, i => col.set(FC[Math.floor(rnd(i + .11) * FC.length)]).toArray());
  const m = mine(new T.ShaderMaterial({ side: T.DoubleSide, uniforms: { ...air, t: { value: 0 }, mix_: { value: 0 }, scat: { value: 0 }, out_: { value: 0 }, trip: { value: 0 }, path: { value: path } }, vertexShader: `varying vec3 wQ;attribute float sh;attribute vec4 c0,m;attribute vec3 z,k1,k2;uniform float t,mix_,scat,out_,trip;uniform vec3 path[24];varying vec3 vc;
vec3 way(float u){u=fract(u)*24.;int i=int(floor(u));float f=fract(u);vec3 a=path[(i+23)%24],b=path[i%24],c=path[(i+1)%24],d=path[(i+2)%24];return .5*((2.*b)+(-a+c)*f+(2.*a-5.*b+4.*c-d)*f*f+(-a+3.*b-3.*c+d)*f*f*f);}
void main(){float p=m.x+t*m.y,d=clamp(cos(p)*5.,-1.,1.),a=(1.-d)*1.5708,x=asin(sin(p)*.999)/1.5708*(.52-z.x*.55);float go=smoothstep(z.y*.55,z.y*.55+.45,out_);vec3 s=position*z.x*(1.+.25*scat+go*1.5);s.z+=sin(position.x*5.+t*9.*m.y+m.x)*.10*z.x*(1.+go*1.5)*smoothstep(.3,-.6,position.x);
vec3 q=vec3(s.x*cos(a)+s.z*sin(a),s.y,-s.x*sin(a)+s.z*cos(a))+vec3(x,m.z+sin(t*.9*m.y+m.x*3.)*.035,m.w+sin(p*.7+m.x)*.05);q=vec3(q.x*cos(c0.w)+q.z*sin(c0.w),q.y,-q.x*sin(c0.w)+q.z*cos(c0.w))+c0.xyz;
float w=trip-z.z*.16;vec3 e=way(w),n=normalize(way(w+.004)-e),r=normalize(cross(n,vec3(0.,1.,0.))),b=cross(r,n);float o=m.x+t*.35;vec3 y=e+r*(sin(o*2.+z.y*9.)*1.5+m.w*5.)+b*(cos(o*1.7+z.z*20.)*.95+m.z*3.)+n*s.x+b*s.y+r*s.z;q=mix(q,y,go);vc=mix(k1,k2,mix_)*sh;wQ=(modelMatrix*vec4(q,1.)).xyz;gl_Position=projectionMatrix*viewMatrix*vec4(wQ,1.);}`, fragmentShader: 'varying vec3 vc,wQ;' + HAZE + 'void main(){gl_FragColor=vec4(mix(vc,hazeC(wQ),hazeF(wQ)),1.);\n#include <colorspace_fragment>\n}' })), q = new T.Mesh(g, m); q.frustumCulled = false; q.userData.air = true; q.userData.at = [tanks[0].x, tanks[0].z]; q.userData.r = 18; q.renderOrder = 2; return q;
}

export function flag(w, h, c, shell) { const g = new T.PlaneGeometry(w, h, 14, 5); g.translate(w / 2 + .03, 0, 0); const m = tinted(new T.MeshLambertMaterial({ side: T.DoubleSide, map: word((x, W, H) => { x.fillStyle = c; x.fillRect(0, 0, W, H); if (shell) { for (let i = 0; i < 900; i++) { x.fillStyle = i % 2 ? 'rgba(0,0,0,.05)' : 'rgba(255,255,255,.04)'; x.fillRect(Math.random() * W, 0, 1.2, H); } x.strokeStyle = '#b9a3c2'; x.lineWidth = 7; x.lineCap = 'round'; x.beginPath(); for (let i = 0; i < 70; i++) { const a = i * .24, r = 6 + i * 1.05; x.lineTo(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r * .86); } x.stroke(); } }, 256, 180) })), q = new T.Mesh(g, m); q.castShadow = true; q.userData.b = g.attributes.position.array.slice(); q.userData.w = w; return q; }
export function wave(q, t, k = 1) { const p = q.geometry.attributes.position, b = q.userData.b, w = q.userData.w; for (let i = 0; i < p.count; i++) { const x = b[i * 3], u = x / w; p.array[i * 3 + 2] = Math.sin(x * 4.2 - t * 6 * k + (q.userData.o || 0)) * .16 * u * (.7 + .5 * k); p.array[i * 3 + 1] = b[i * 3 + 1] - u * u * .1 / k; } p.needsUpdate = true; q.geometry.computeVertexNormals(); }
