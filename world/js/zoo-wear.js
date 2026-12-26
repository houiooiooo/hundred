// 動物園其他動物的衣服和個性（主編 2026-12-26「我希望動物穿不同的衣服和個性」「我希望動物在那裡自在快樂」）。形狀在 tools/today-wear.mjs，套上去用 zoo-today.js 的 attire(e, 衣服, WEAR2[衣服])
// 不是每一隻都穿：null 就是什麼都沒穿。同一種的每一隻不一樣
import { furry, coat } from './land-wild.js';
import { WEAR } from './zoo-today.js';
// 一件一件的顏色：[主色, 邊, 配件, 配件二]，前面的字母是布料（f 布 c 亮面 r 皮 w 木）
export const WEAR2 = {
  wkoala: ['f:#8fa3b0', 'f:#ebe4d3'], wtort: ['f:#b5553c', 'f:#ece2cc', 'f:#c99a3e', 'f:#5f7f78'], wlynx: ['f:#c8692f', 'f:#efe6d2', 'f:#4f7472'],
  wbearh: ['f:#c79a35', 'f:#a97a24', 'f:#efe6d0'], wredp: ['f:#6d7850', 'f:#4d5638', 'r:#7a5232', 'f:#c9b48a'], wotter: ['c:#dba92c', 'c:#a97a1c'],
  wele: ['l:#5f8a4c', 'l:#a3b978', 'l:#86a06a', 'c:#dcebf0'], woryx: ['f:#a34a30', 'f:#e6d6b4', 'f:#d29a4a', 'f:#4b3a4a'], wmonk: ['f:#2f4a72', 'f:#b23a3c', 'f:#d97f8c', 'f:#f0dfa8'],
  wlion: ['f:#aebfcf', 'f:#f1ede2'], whippo: ['f:#9fc3b8', 'f:#efeadc', 'f:#d98a7c', 'f:#f2e3ae'], wgir: ['l:#6f8a48', 'l:#5a6f3a', 'l:#93a860', 'f:#f3ecd8'], wtig: ['c:#2c4460', 'c:#cf9f3a', 'w:#8a6236'],
  wcloud: ['f:#6b5f86', 'f:#d9d2c2', 'f:#a89cb8'], wlcat: ['f:#df6a2a', 'f:#c8cf4a', 'c:#e3e6e6'], wroo: ['f:#7d8f9c', 'f:#5d6d7a', 'f:#eee7d8'], wemu: ['f:#b4532f', 'f:#ecdfc4', 'f:#3f6470'],
  wrab: ['l:#6f9348', 'l:#557a3a', 'f:#f7f4ea', 'f:#e2b13a'], wmouse: ['f:#d98795', 'f:#efc0bd', 'l:#6f8f4a'], wsq: ['w:#8a6238', 'w:#6a4826'], wigu: ['f:#d8644a', 'f:#f0e6cf', 'f:#f3d9a0', 'f:#2f6a62'],
  worang: ['f:#3f6f78', 'f:#325a62', 'w:#c9a06a'], wpig: ['r:#8a5a34', 'r:#6f4526', 'r:#4d3320', 'c:#d8b04a'], wgoose: ['c:#b83a30', 'c:#efe6d4'], whorse: ['f:#3f5a44', 'f:#e2d6b8', 'f:#2f4534', 'f:#b0583a'],
  wgoat: ['f:#dcc07e', 'f:#4c6a7c'], wkid: ['f:#86aac4', 'f:#f0eadc', 'f:#f0eadc'], wcoon: ['c:#df8d84', 'c:#efc2b8'], wfox: ['f:#33513f', 'f:#263d30'], wsloth: ['f:#aebfcf', 'f:#f1ede2'], wjack: ['f:#d9674f', 'f:#f1e6d0', 'f:#f3e2c0', 'f:#4f8a86'],
};
// 穿衣服的地方不長毛，毛才不會從布裡穿出來。照「哪一件」分，同一種沒穿的那幾隻毛還是完整的
const A = Math.abs, H = Math.hypot;
export const SHAVE = {
  wkoala: (x, y, z) => y > .452 + (z - .03) * .12 && A(x) < .1, wtort: null, wlynx: (x, y) => y < .17, wbearh: (x, y, z) => H(x, z - .85) < .14 && y > .98,
  wredp: (x, y, z) => A(x) < .068 && y > .24 && z > -.115 && z < .115 || A(z - .062 - (y - .3) * -.42) < .02 && y < .33 && y > .07 || A(z + .052) < .018 && y > .07 && y < .33, wotter: (x, y, z) => y > .247 && z > .24,
  woryx: (x, y, z) => z > .02 && z < .69 + (1.1 - y) * .75 && y > .72, wmonk: (x, y, z) => y > .15 && y < .335 - Math.max(0, z) * .5 && !(z > 0 && A(x) < .02 + Math.max(0, .31 - y) * .16) && !(A(x) > .085 && H((y - .285) / .06, (z - .012) / .056) < 1) && A(x) < .115,
  wlion: (x, y, z) => z < -.21 && y > .2 && y < 1.07, wgir: null, wtig: (x, y, z) => z > -.2 && z < .57 + (.85 - y) * .65 && y > .35, wcloud: (x, y, z) => z < -.55, wlcat: (x, y, z) => z > -.09 && z < .22 + (y - .3) * .5 && y > (z > .085 ? .235 : .19),
  wroo: (x, y, z) => y > .72 && y < 1.13 && z < .4 && A(x) < .16, wemu: null, wrab: (x, y, z) => A(y - .2275 - (z - .086) * .06) < .008 && z > .02 && A(x) < .05, wmouse: (x, y, z) => y > .06 && y < .163, wsq: (x, y, z) => y > .127 && z > .07 && A(x) < .015,
  worang: (x, y, z) => A(x) > .3 && y < .66 ? y > .46 : y > .3 && y < .83 && A(x) > (z > .05 ? .08 + Math.max(0, .72 - y) * .2 : 0), whorse: (x, y, z) => z > -.63 && z < .46 && y > .99, wgoat: (x, y, z) => y > .92 && z > .43 && z < .58, wkid: (x, y, z) => z > -.11 && z < .34 + (.66 - y) * .75 && y > (z > .16 ? .11 : .31),
  whyb: (x, y) => y < .24, whyc: (x, y, z) => z > -.15 && z < .42 && y > .48, wbear: (x, y, z) => z > .3 && z < .72 && y > .86 || z > -.26 && z < .58 && y > .4 && !(z > .3 && y < .72 && A(x) > .1 && y < .6), wpuma: (x, y, z) => y > .3 && y < .7 && !(y > .66 && z > .12) || z > .07 && y > .12 && y < .6,
  wcoon: (x, y, z) => z > .05 && y < .09, wfox: (x, y, z) => y > .47 && z < .345 && z > .25 && A(x) < .04, wsloth: (x, y, z) => z > -.1 && (z < .165 || y > -.18) && y < -.07,
};
for (const k in SHAVE) if (!SHAVE[k]) delete SHAVE[k];
// 代替 coat(e)：穿著 g 這一件的那隻長毛（g 是 null 就照常長）
export function coatIn(e, g) { const f = furry[e.k], u = SHAVE[g]; if (!f || !u) return coat(e); const l = f.len; furry[e.k] = { ...f, len: (x, y, z, s) => u(x, y, z, s) ? 0 : l(x, y, z, s) }; try { return coat(e); } finally { furry[e.k] = f; } }
// ── 誰穿什麼、什麼個性。照順序發給同一種的每一隻；wear null＝什麼都沒穿。pose 是骨頭轉多少 [x, y, z] ──
const step = (a, o = {}) => ({ uaL: [-a, 0, 0], uaR: [a * .9, 0, 0], faL: [a * .35, 0, 0], faR: [a * .5, 0, 0], thL: [a * .9, 0, 0], thR: [-a, 0, 0], shL: [a * .4, 0, 0], shR: [a * .3, 0, 0], ...o });
const V = (...L) => L.map(([wear, pose = {}]) => ({ wear, pose })); // 名字、穿什麼、個性寫在 tools/zoo-notes.json
export const OUTFIT = {
  koala: V(['wkoala', { head: [.22, .25, .16] }], [null, { head: [-.15, -.5, 0] }], [null, { head: [.3, .5, -.1] }]),
  tortoise: V(['wtort', { head: [-.12, .3, 0] }], [null, { head: [-.2, -.2, 0] }]),
  crane: V([null, { head: [-.35, .2, 0] }], [null, { head: [.35, -.3, 0] }]),
  king: V([null], ['wkingb'], ['wking']),
  beaver: V(['wbeaver']), rhino: V(['wrhino']), pumasit: V(['wpuma']), blackbear: V(['wbear']),
  hyena: V(['whyb'], ['whyc']),
  jackass: V(['wjack', { wL: [0, 0, .75], wR: [0, 0, -.75], head: [-.3, .15, 0] }], [null, { neck: [.35, 0, 0], head: [.35, -.2, 0] }], [null, { wL: [.4, 0, .25], wR: [.4, 0, -.25] }]),
  lynx: V(['wlynx', step(.3, { head: [.12, .4, .1] })]),
  bear: V(['wbearh', step(.2, { neck: [.2, .1, 0], head: [.15, .25, 0] })], [null, step(.25)], [null, step(.35, { head: [-.4, 0, 0] })]),
  napanda: V([null, { head: [.25, .25, .1] }]),
  redpanda: V(['wredp', step(.3, { head: [-.12, .35, .08] })], [null, { head: [-.1, -.4, 0] }]),
  otter: V(['wotter', step(.25, { head: [-.15, .3, .1] })], [null, { head: [.25, -.2, 0] }], [null, { head: [-.3, .2, 0] }]),
  lemur: V([null, { head: [-.1, .3, 0] }], [null, step(.35)]),
  elephant: V(['wele', step(.18, { head: [.06, .12, .03] })]),
  oryx: V(['woryx', { head: [.05, .3, 0] }], [null, { neck: [.5, 0, 0], head: [.4, .1, 0] }]),
  gorilla: V([null, { head: [.1, .3, 0] }]),
  ape: V([null, { head: [.2, .4, 0] }], [null, { head: [-.2, -.3, .1] }]),
  monkey: V(['wmonk', { head: [.05, .5, 0], uaL: [-.25, 0, 0] }], [null, { head: [0, -.5, 0] }], [null, { head: [-.3, .2, 0] }]),
  lion: V(['wlion', step(.2, { neck: [.1, 0, 0], head: [.1, .25, .06] })]),
  lioness: V([null, step(.35, { neck: [0, .4, 0], head: [0, .5, 0] })], [null, { neck: [.5, 0, 0], head: [.3, 0, 0] }]),
  hippo: V(['whippo', { head: [-.05, .1, 0] }], [null, { head: [-.1, -.2, 0] }]),
  yawn: V([null]),
  giraffe: V(['wgir', step(.15, { neck: [.12, .1, 0], head: [.2, .3, 0] })], [null, { neck: [-.05, -.2, 0], head: [.1, -.2, 0] }]),
  zebra: V([null, { head: [.05, .3, 0] }], [null, step(.3, { head: [-.25, -.2, 0] })]),
  tiger: V(['wtig', step(.3, { neck: [.1, 0, 0], head: [.05, .3, 0] })], [null, { neck: [.35, 0, 0], head: [-.2, .1, 0] }]),
  cloud: V(['wcloud', step(.25, { head: [.05, .5, 0] })]),
  lcat: V(['wlcat', step(.3, { neck: [0, .3, 0], head: [0, .45, 0] })], [null, { neck: [.3, 0, 0], head: [-.15, 0, 0] }]),
  roo: V(['wroo', { head: [.2, .3, 0], uaL: [-.1, 0, .1] }], [null, { head: [-.1, -.3, .12] }], [null, { head: [-.2, .2, 0] }]),
  emu: V(['wemu', { thL: [-.35, 0, 0], shL: [.25, 0, 0], thR: [.45, 0, 0], neck: [.12, 0, 0], head: [-.1, .2, 0] }], [null, { neck: [.5, .2, 0], head: [.3, 0, 0] }]),
  whale: V([null]),
  dolph: V([null], [null]),
  seal: V([null, { head: [-.3, .3, 0] }], [null, { head: [-.5, -.2, 0] }]),
  gold: V([null]),
  rabbit: V(['wrab', { head: [-.1, .3, .08] }], [null, { head: [.3, -.2, 0] }], [null, { head: [0, .5, 0] }]),
  mouse: V(['wmouse', { hips: [0, 0, .1], thL: [-.35, 0, 0], head: [-.1, .3, -.15], uaL: [-.25, 0, .3], uaR: [-.1, 0, -.35] }]),
  squirrel: V(['wsq', { head: [.1, .4, .1] }], [null, { head: [-.1, -.3, 0] }]),
  meow: V([null, { head: [-.1, .3, .08] }]),
  shiro: V([null, step(.25, { head: [.1, .4, 0] })]),
  kuro: V([null, { head: [0, .6, 0] }], [null, step(.2)]),
  iguana: V(['wigu', { head: [-.15, .25, 0] }]),
  orang: V(['worang', { head: [.12, .3, .05] }]),
  pigeon: V(['wpig', { head: [.1, .3, 0] }], [null, { head: [.25, -.2, 0] }], [null, { head: [0, .6, 0] }]),
  macaw: V([null, { head: [0, .3, .2] }], [null, { head: [0, -.4, -.2] }]),
  goose: V(['wgoose', { thL: [-.35, 0, 0], thR: [.3, 0, 0], head: [0, .3, 0] }]),
  horse: V(['whorse', { head: [.12, .2, 0] }]),
  goat: V(['wgoat', step(.15, { head: [-.05, .3, 0] })], [null, { head: [-.1, -.3, 0] }]),
  goatg: V([null]),
  kid: V(['wkid', step(.3, { head: [-.1, .2, 0] })], [null, { head: [0, .6, 0] }]),
  coon: V(['wcoon', { neck: [.2, 0, 0], head: [.25, .2, 0], uaL: [-.25, 0, 0] }], [null, { neck: [.2, 0, 0], head: [.2, -.2, 0] }]),
  hedge: V([null, { head: [-.15, .2, 0] }], [null, { head: [.3, 0, 0] }]),
  fox: V(['wfox', { neck: [.15, .1, 0], head: [.1, .25, .28], uaL: [-.2, 0, 0], faL: [.35, 0, 0] }]),
  pango: V([null, step(.2, { head: [.1, .3, 0] })], [null, { head: [.3, 0, 0] }]),
  sloth: V(['wsloth', { head: [0, .35, 0] }]),
  smonk: V([null, { head: [0, .4, 0] }], [null, { head: [-.1, -.4, .1] }]),
  heron: V([null, { head: [-.2, .2, 0] }]),
  egret: V([null, { head: [.1, .4, 0] }]),
  barbet: V([null]), bulbul: V([null, { head: [-.1, .4, 0] }]), mynah: V([null, { head: [0, -.4, 0] }]),
  babbler: V([null, { head: [-.1, .3, 0] }]), munia: V([null, { head: [0, .4, 0] }]), sparrow: V([null, { head: [.1, .5, 0] }]),
};
// ── 園子裡的第 i 隻：身體用哪一種花色、穿哪一件（沒有就是沒穿）。沃夫、蘿拉、大小丸丸、酷龍不穿 ──
const BODY = { king: () => 'zking', elephant: () => 'zele', blackbear: () => 'bearblack', hyena: i => [0, 3, 5].includes(i) ? 'hyplain' : 'hyspot' };
export const PALS = { ...WEAR, ...WEAR2 }, dressed = (k, i) => [BODY[k]?.(i) || k, OUTFIT[k]?.[i]?.wear || null];
