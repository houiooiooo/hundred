// 路邊的東西。每一種只做一次，之後重複使用。
import * as T from '../vendor/three.js';
import { Kit } from './kit.js';
import { marumaru } from './marumaru.js';
import { Fine, FINE as ALL } from './things-fine.js'; // 做細過的（清單 objects/README.md），有同名、而且主編點過頭的用它的
import { has, NO } from './fine-on.js';

const C = {
  paper: '#f7f1e6', white: '#fffdf7', ink: '#23211f', grey: '#8d8780', lgrey: '#cfc9c0', steel: '#aab2b8', dsteel: '#5f686f',
  red: '#c8402f', brick: '#a8432f', orange: '#e08a3c', yellow: '#f0c04a', gold: '#e2ab3a', cream: '#f3dfb4',
  green: '#6d9a4b', dgreen: '#45683a', mint: '#a9cdb0', blue: '#3f6da3', navy: '#27405f', sky: '#8fbbd3', pink: '#e79aa0', purple: '#77618f',
  wood: '#b78653', dwood: '#7a5233', bread: '#d99b52', crust: '#b87333', toast: '#eac48b', choco: '#5a3422', coffee: '#4a2c1c', milk: '#c79f78',
  meat: '#8a4a2e', dmeat: '#6a3420', egg: '#fff8ea', yolk: '#f2a62e', rice: '#fbf7ec', skin: '#e2b38d', black: '#2a2826', rubber: '#34312f',
};
const plate = (k, r = .72) => k.lathe([[0, 0], [r * .55, 0], [r * .62, .05], [r, .13], [r * .98, .16], [r * .6, .09], [0, .09]], C.white);
const bowl = (k, c = C.white, r = .62, h = .5) => k.lathe([[0, 0], [r * .45, 0], [r * .5, .07], [r * .85, h * .55], [r, h], [r * .94, h], [r * .78, h * .55], [r * .4, .12], [0, .12]], c);
const eggs = (k, n, c, o = {}) => { const P = [[0, 0], [.34, .1], [-.3, .16], [.06, .38], [.42, -.24]]; for (let i = 0; i < n; i++) k.sph(.2, c, { x: P[i][0] + (o.x || 0), y: .2 + (o.y || 0), z: P[i][1] + (o.z || 0), sy: 1.24, rz: i * .5, rx: i * .3 }); };
const rnd = s => { let x = Math.sin(s * 127.1) * 43758.5453; return x - Math.floor(x); };

const B = {
  // ── 吃的 ──
  bento(k) {
    k.box(1.5, .3, 1.1, '#c9a26b', { y: .15, r: .05 }).box(1.4, .1, 1, '#efe3cb', { y: .28, r: .03 });
    k.box(.62, .16, .92, C.rice, { x: -.36, y: .33, r: .07 });
    for (let i = 0; i < 14; i++) k.sph(.05, C.rice, { x: -.6 + rnd(i) * .5, y: .41, z: -.38 + rnd(i + 9) * .76, sy: .6 });
    k.sph(.04, C.red, { x: -.36, y: .43, s: 1.5 });
    k.box(.05, .16, .92, '#c9a26b', { x: 0, y: .33 }).box(.62, .16, .05, '#c9a26b', { x: .34, y: .33, z: .02 });
    k.cap(.13, .3, C.meat, { x: .32, y: .42, z: -.24, rz: 1.45, ry: .3 }).cyl(.035, .035, .22, C.egg, { x: .58, y: .44, z: -.18, rz: 1.35 });
    k.sph(.13, C.meat, { x: .16, y: .4, z: -.3, sy: .8 });
    for (let i = 0; i < 7; i++) k.sph(.09, i % 2 ? C.green : C.dgreen, { x: .12 + rnd(i) * .2, y: .4, z: .14 + rnd(i + 3) * .26, sy: .8 });
    k.box(.24, .1, .22, C.yolk, { x: .5, y: .39, z: .2, r: .04, ry: .3 }).box(.2, .1, .18, C.yolk, { x: .46, y: .44, z: .34, r: .04, ry: -.4 });
  },
  rice(k) {
    bowl(k, '#b5543c', .62, .52); k.dome(.55, C.rice, { y: .44, sy: .55 });
    for (let i = 0; i < 16; i++) k.box(.11, .09, .11, i % 3 ? C.dmeat : C.meat, { x: (rnd(i) - .5) * .62, y: .72 - Math.abs(rnd(i) - .5) * .22, z: (rnd(i + 20) - .5) * .56, ry: i, rx: i * .4, r: .03 });
    k.cyl(.02, .02, 1.3, C.dwood, { x: .3, y: .62, z: .12, rz: 1.15, ry: .5 }).cyl(.02, .02, 1.3, C.dwood, { x: .3, y: .62, z: .24, rz: 1.15, ry: .42 });
  },
  soup(k) {
    bowl(k, '#e9e2d4', .68, .52); k.tor(.66, .02, C.navy, { y: .51, rx: Math.PI / 2 });
    k.cyl(.6, .56, .04, '#b0713a', { y: .43 });
    k.box(.3, .18, .2, C.meat, { x: -.2, y: .47, z: -.1, ry: .5, r: .06 }).box(.26, .18, .2, C.dmeat, { x: .2, y: .47, z: .08, ry: -.4, r: .06 }).cyl(.035, .035, .34, C.egg, { x: -.2, y: .53, z: -.1, rz: 1.5, ry: .5 });
    for (let i = 0; i < 9; i++) k.tor(.04, .014, C.green, { x: (rnd(i + 4) - .5) * .85, y: .465, z: (rnd(i + 44) - .5) * .8, rx: Math.PI / 2 });
    k.cap(.05, .5, C.white, { x: .5, y: .66, z: .1, rz: -.9 });
  },
  noodle(k) {
    bowl(k, C.navy, .68, .52); k.cyl(.6, .56, .04, '#a85f2c', { y: .43 });
    for (let i = 0; i < 9; i++) k.tor(.12 + rnd(i) * .28, .026, '#eccf8e', { x: (rnd(i + 1) - .5) * .3, y: .46 + rnd(i) * .05, z: (rnd(i + 7) - .5) * .3, rx: Math.PI / 2 + (rnd(i) - .5) * .4 });
    k.box(.3, .12, .24, C.dmeat, { x: .22, y: .53, z: -.1, ry: .5, r: .05 }).box(.26, .12, .22, C.meat, { x: .1, y: .54, z: .22, ry: -.3, r: .05 });
    for (let i = 0; i < 6; i++) k.sph(.07, C.green, { x: -.3 + rnd(i) * .2, y: .5, z: -.1 + rnd(i + 5) * .3, sy: .6 });
    k.cyl(.02, .02, 1.3, C.dwood, { x: -.2, y: .74, rz: -1.1, ry: .3 }).cyl(.02, .02, 1.3, C.dwood, { x: -.2, y: .74, z: .1, rz: -1.1, ry: .22 });
  },
  burger(k) {
    k.cyl(.52, .48, .16, C.bread, { y: .1 }).cyl(.56, .56, .05, C.green, { y: .21 }).cyl(.53, .53, .14, C.dmeat, { y: .3 });
    k.box(.84, .035, .84, C.yellow, { y: .39, ry: .4, r: .015 }).cyl(.5, .5, .07, C.red, { y: .44 });
    k.dome(.54, C.bread, { y: .48, sy: .74 });
    for (let i = 0; i < 16; i++) { const a = i * 2.4, r = .1 + .022 * i; k.sph(.026, C.cream, { x: Math.cos(a) * r, z: Math.sin(a) * r, y: .48 + .4 * Math.sqrt(Math.max(0, 1 - (r / .54) ** 2)) + .005, sy: .7 }); }
    k.box(1.15, .03, 1.15, '#f0e6d2', { y: .015, ry: .2, r: .01 });
  },
  sandwich(k) {
    const tri = [[-.62, 0], [.62, 0], [-.62, .62]];
    [['#f3ddb4', .14, 0], [C.green, .05, .11], [C.pink, .07, .18], [C.yellow, .05, .25], ['#f3ddb4', .14, .36]].forEach(([c, d, z]) => k.ext(tri, d, c, { z: z - .18, y: .04, b: .015 }));
  },
  pizza(k) { k.ext([[0, -.75], [.45, .45], [-.45, .45]], .08, C.yellow, { y: .1, rx: -Math.PI / 2, b: .02 }).cap(.09, .85, C.crust, { y: .13, z: -.52, rz: Math.PI / 2 }); [[0, .3], [.14, -.05], [-.16, -.12], [.06, -.3]].forEach(p => k.cyl(.1, .1, .04, C.red, { x: p[0], y: .17, z: p[1] })); },
  steak(k) {
    plate(k, .78); k.sph(.4, C.meat, { y: .2, sx: 1.25, sy: .32, sz: .85 }).tor(.32, .05, '#d9a679', { y: .21, rx: Math.PI / 2, sx: 1.35, sy: .92 });
    for (let i = 0; i < 3; i++) k.box(.05, .02, .6, C.dmeat, { x: -.24 + i * .22, y: .33, ry: .4, r: .01 });
    k.cap(.045, .26, C.green, { x: .5, y: .18, z: .3, rz: 1.4 }).cap(.045, .26, C.green, { x: .48, y: .18, z: .4, rz: 1.5 }).sph(.09, C.red, { x: -.5, y: .2, z: .36 });
  },
  egg(k) { plate(k, .6); eggs(k, 3, '#c98a56', { y: .08, z: -.06, x: -.05 }); k.sph(.2, C.egg, { x: .3, y: .26, z: -.24, sy: 1.1 }); },
  wrap(k) { plate(k, .74); for (let i = 0; i < 3; i++) k.cyl(.2, .2, .42, '#e6bd72', { x: -.36 + i * .36, y: .3, z: .02 * i, rx: Math.PI / 2, ry: .06 * i }).cyl(.15, .15, .44, C.meat, { x: -.36 + i * .36, y: .3, z: .02 * i, rx: Math.PI / 2 }).cyl(.07, .07, .46, C.green, { x: -.33 + i * .36, y: .33, z: .02 * i, rx: Math.PI / 2 }); },
  bun(k) {
    k.cyl(.66, .66, .2, C.wood, { y: .1 }).tor(.66, .05, C.dwood, { y: .2, rx: Math.PI / 2 }).cyl(.6, .6, .02, '#efe0bd', { y: .21 });
    [[-.2, .12], [.27, -.1]].forEach(([x, z]) => { k.sph(.31, C.white, { x, y: .4, z, sy: .74 }); for (let i = 0; i < 7; i++) k.cap(.025, .13, '#efe7da', { x: x + Math.cos(i * .9) * .09, z: z + Math.sin(i * .9) * .09, y: .6, rz: -Math.cos(i * .9) * 1.0, rx: Math.sin(i * .9) * 1.0 }); });
  },
  pudding(k) { plate(k, .6); k.lathe([[0, 0], [.42, 0], [.32, .42], [0, .42]], C.yellow, { y: .09 }).lathe([[0, 0], [.32, 0], [.335, -.05], [.31, .06], [0, .07]], '#7a3d16', { y: .5 }).sph(.07, C.red, { y: .62 }); },
  cake(k) { plate(k, .7); k.ext([[-.5, -.4], [.6, 0], [-.5, .4]], .16, '#f5d9a4', { y: .2, rx: -Math.PI / 2, b: .01 }).ext([[-.5, -.4], [.6, 0], [-.5, .4]], .06, C.pink, { y: .32, rx: -Math.PI / 2, b: .01 }).ext([[-.5, -.4], [.6, 0], [-.5, .4]], .16, '#f5d9a4', { y: .44, rx: -Math.PI / 2, b: .01 }).ext([[-.52, -.42], [.62, 0], [-.52, .42]], .06, C.white, { y: .56, rx: -Math.PI / 2, b: .02 }).sph(.1, C.red, { x: -.25, y: .68 }); },
  wheel(k) { [[0, 0, 0], [.1, .24, .1]].forEach(([x, y, z]) => k.cyl(.46, .46, .22, C.toast, { x, y: .13 + y, z }).cyl(.42, .42, .25, C.crust, { x, y: .13 + y, z }).cyl(.36, .36, .26, C.toast, { x, y: .13 + y, z })); k.cyl(.3, .3, .02, '#8f7aa8', { x: .1, y: .5, z: .1 }); },
  bread(k) { k.sph(.5, C.bread, { y: .3, sx: 1.4, sy: .62, sz: .85 }); for (let i = 0; i < 4; i++) k.cap(.03, .5, C.crust, { x: -.42 + i * .27, y: .59 - Math.abs(i - 1.5) * .05, rx: Math.PI / 2, ry: .5 }); },
  icecream(k) { k.cyl(.3, .03, .75, C.toast, { y: .5 }).tor(.3, .045, C.crust, { y: .87, rx: Math.PI / 2 }).sph(.32, '#b9b2ac', { y: 1.0 }).sph(.26, C.cream, { y: 1.28 }).cyl(.35, .4, .12, C.lgrey, { y: .06 }); },
  choco(k) { k.box(1.15, .1, .74, C.choco, { y: .09, r: .03 }); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) k.box(.22, .06, .18, '#6b4029', { x: -.4 + i * .27, y: .16, z: -.23 + j * .23, r: .03 }); k.box(.62, .14, .8, C.red, { x: .3, y: .1, r: .03 }).box(.64, .145, .3, C.gold, { x: .3, y: .1, r: .02 }); },
  banana(k) { for (let i = 0; i < 3; i++) k.tube([[-.5, .12, i * .16 - .1], [-.25, .3 + i * .03, i * .17 - .14], [.1, .36 + i * .03, i * .18 - .16], [.44, .28, i * .16 - .12], [.58, .5, -.02]], .11, C.yellow, { seg: 16 }); k.cyl(.06, .08, .16, C.dwood, { x: .6, y: .53, z: -.02, rz: -.3 }); },
  apple(k) { [[-.24, C.red, 0], [.3, C.orange, .16]].forEach(([x, c, z]) => k.sph(.32, c, { x, y: .3, z, sy: .92 }).cyl(.02, .02, .14, C.dwood, { x, y: .64, z, rz: .2 })); k.sph(.09, C.green, { x: -.14, y: .66, sy: .25, sx: 1.4 }); },
  cola(k) { [[-.2, 0], [.24, .12]].forEach(([x, z], i) => { k.lathe([[0, 0], [.2, 0], [.21, .05], [.19, .3], [.21, .55], [.2, .72], [.09, .92], [.08, 1.0], [0, 1.0]], '#3a1b12', { x, z }).cyl(.215, .205, .3, i ? '#201e1d' : C.ink, { x, y: .42, z }).cyl(.217, .212, .05, C.red, { x, y: .56, z }).cyl(.09, .09, .1, i ? C.red : '#201e1d', { x, y: 1.03, z }); }); },
  milk(k) { k.box(.56, .8, .5, C.white, { y: .42, r: .03 }).ext([[-.27, 0], [.27, 0], [0, .24]], .5, C.white, { y: .82, b: .01 }).box(.05, .12, .5, C.sky, { y: 1.1, r: .02 }).box(.57, .28, .51, C.blue, { y: .4, r: .03 }).sph(.1, C.white, { y: .42, z: .25, sz: .3 }); },
  iced(k) {
    k.cyl(.36, .28, .92, '#ffffff', { y: .48, layer: 'glass', n: 32 }).cyl(.335, .265, .76, C.coffee, { y: .42 }).cyl(.338, .33, .1, C.milk, { y: .77 });
    [[.1, .84, .1, .4], [-.12, .85, -.05, 1.1], [.02, .85, -.16, .2]].forEach(([x, y, z, r]) => k.box(.17, .17, .17, '#ffffff', { x, y, z, ry: r, rx: r, layer: 'glass', r: .03 }));
    k.cyl(.38, .38, .04, C.white, { y: .95 }).cyl(.035, .035, .75, C.green, { x: .06, y: 1.12, rz: -.16 });
  },
  coffee(k) { k.cyl(.34, .25, .72, C.white, { y: .37 }).cyl(.33, .295, .3, C.wood, { y: .38 }).cyl(.36, .36, .06, C.ink, { y: .75 }).cyl(.29, .33, .07, C.ink, { y: .81 }).box(.1, .02, .04, C.grey, { y: .85, z: .2 }); },
  tea(k) { k.lathe([[0, 0], [.22, 0], [.23, .05], [.23, .68], [.1, .92], [.095, 1.02], [0, 1.02]], '#c7d58a').cyl(.236, .236, .38, C.green, { y: .4 }).box(.18, .22, .02, C.paper, { y: .4, z: .235, r: .01 }).cyl(.11, .11, .12, C.white, { y: 1.06 }); },
  snack(k) { k.box(.8, 1.05, .32, C.yellow, { y: .55, r: .14 }).box(.86, .06, .06, C.gold, { y: 1.08 }).box(.86, .06, .06, C.gold, { y: .03 }).sph(.22, C.red, { y: .58, z: .14, sz: .3 }); },

  // ── 查理 ──
  fuel(k) {
    k.box(1.1, .1, .8, C.lgrey, { y: .05, r: .03 }).box(.72, 1.35, .5, C.red, { y: .78, r: .07 }).box(.74, .3, .52, C.white, { y: 1.42, r: .06 });
    k.box(.5, .3, .02, '#22302c', { y: 1.02, z: .255, r: .02 }).box(.34, .06, .02, '#7dffc0', { y: 1.06, z: .268, layer: 'glow', r: .01 }).box(.22, .05, .02, '#7dffc0', { y: .96, z: .268, layer: 'glow', r: .01 });
    k.box(.14, .3, .12, C.ink, { x: .43, y: .92, r: .04 }).tube([[.45, .8, 0], [.62, .5, .1], [.6, .35, .28], [.38, .3, .32]], .035, C.ink);
  },
  wrench(k) {
    k.box(1.3, .36, .6, C.red, { y: .2, r: .06 }).box(1.32, .05, .62, C.brick, { y: .4, r: .02 }).tor(.16, .03, C.steel, { y: .44, sx: 1.3 });
    k.box(.12, .05, 1.0, C.steel, { x: -.2, y: .5, z: .1, ry: .7, r: .02 }).cyl(.14, .14, .06, C.steel, { x: -.52, y: .5, z: -.28 }).cyl(.07, .07, .08, C.dsteel, { x: -.52, y: .5, z: -.28, n: 6 });
    k.cyl(.05, .05, .5, C.yellow, { x: .35, y: .5, z: .1, rx: Math.PI / 2, ry: -.4 }).cyl(.02, .02, .4, C.steel, { x: .52, y: .5, z: -.3, rx: Math.PI / 2, ry: -.4 });
  },
  oil(k) { k.box(.72, .95, .36, C.navy, { y: .5, r: .08 }).box(.5, .5, .02, C.yellow, { y: .48, z: .185, r: .03 }).cyl(.1, .1, .16, C.red, { x: .2, y: 1.05 }).sph(.09, '#7a4a12', { y: .5, z: .2, sy: 1.5, sz: .3 }); },
  radiator(k) { k.box(1.35, .95, .14, C.dsteel, { y: .56, r: .04 }).box(1.4, .13, .22, C.ink, { y: 1.06, r: .04 }).box(1.4, .13, .22, C.ink, { y: .09, r: .04 }); for (let i = 0; i < 13; i++) k.box(.03, .8, .16, C.steel, { x: -.58 + i * .097, y: .57, r: .01 }); k.cyl(.09, .09, .08, C.lgrey, { x: .4, y: 1.17 }); },
  paint(k) { k.cyl(.22, .22, .85, C.steel, { y: .43 }).cyl(.2, .22, .08, C.dsteel, { y: .89 }).cyl(.07, .07, .12, C.white, { y: .98 }).cyl(.225, .225, .36, C.white, { y: .42 }).box(.6, .1, .34, C.yellow, { x: .5, y: .06, z: .15, ry: .4, r: .03 }).box(.5, .22, .1, '#d1352b', { x: -.5, y: .13, z: .1, ry: .5, r: .04 }); },
  washcar(k) { k.cyl(.36, .28, .52, C.sky, { y: .27 }).tor(.36, .03, C.blue, { y: .53, rx: Math.PI / 2 }); for (let i = 0; i < 12; i++) k.sph(.1 + rnd(i) * .08, C.white, { x: (rnd(i) - .5) * .55, y: .56 + rnd(i + 5) * .14, z: (rnd(i + 9) - .5) * .5 }); k.box(.42, .18, .28, C.yellow, { x: .6, y: .1, z: .14, ry: .4, r: .06 }); },
  crash(k) { k.lathe([[0, 0], [.42, 0], [.42, .05], [.3, .06], [.08, 1.0], [0, 1.02]], C.orange).cyl(.232, .27, .14, C.white, { y: .3 }).cyl(.145, .185, .14, C.white, { y: .6 }).box(.95, .05, .95, C.ink, { y: .025, r: .02 }); },
  car(k) { k.box(1.0, .06, .7, C.lgrey, { y: .03 }).cyl(.05, .05, 1.3, C.grey, { y: .66 }).box(.72, .72, .06, C.blue, { y: 1.12, r: .1 }).box(.13, .46, .03, C.white, { x: -.12, y: 1.12, z: .04, r: .02 }).tor(.13, .055, C.white, { x: -.0, y: 1.23, z: .04, sx: 1.1 }); },
  truck(k) { k.box(1.3, .95, .85, C.white, { x: .25, y: .78, r: .04 }).box(.52, .72, .8, C.blue, { x: -.72, y: .6, r: .1 }).box(.06, .3, .66, '#33434d', { x: -.96, y: .74, r: .03 }).box(1.85, .1, .7, C.ink, { y: .26, r: .03 }); [[-.62, .4], [-.62, -.4], [.6, .4], [.6, -.4]].forEach(([x, z]) => k.cyl(.2, .2, .16, C.rubber, { x, y: .2, z, rx: Math.PI / 2 }).cyl(.09, .09, .17, C.lgrey, { x, y: .2, z, rx: Math.PI / 2 })); k.box(.9, .1, .02, C.orange, { x: .25, y: .78, z: .43, r: .01 }); },
  delivery(k) { k.box(1.0, .8, .8, '#3a4b45', { y: .44, r: .08 }).box(1.02, .1, .82, C.ink, { y: .8, r: .05 }).box(.6, .06, .02, C.mint, { y: .5, z: .405, r: .02 }).box(.6, .06, .02, C.mint, { y: .38, z: .405, r: .02 }).tor(.2, .035, C.ink, { y: .86, sx: 1.4 }); },

  // ── 工作、錢、日子 ──
  light(k) {
    for (const x of [-.62, .62]) { for (const [dx, dz] of [[-.08, -.08], [.08, -.08], [-.08, .08], [.08, .08]]) k.cyl(.02, .02, 1.5, C.steel, { x: x + dx, y: .75, z: dz, n: 8 }); for (let i = 0; i < 6; i++) k.cyl(.012, .012, .3, C.steel, { x, y: .15 + i * .25, z: .08, rz: i % 2 ? .7 : -.7, n: 6 }); }
    for (const [dy, dz] of [[-.08, -.08], [.08, -.08], [-.08, .08], [.08, .08]]) k.cyl(.02, .02, 1.5, C.steel, { y: 1.5 + dy, z: dz, rz: Math.PI / 2, n: 8 });
    [[-.35, C.red], [0, '#ffd86b'], [.35, '#6fb7ff']].forEach(([x, c]) => k.cyl(.1, .14, .24, C.ink, { x, y: 1.28, z: .06, rx: -.5 }).cyl(.115, .115, .03, c, { x, y: 1.18, z: .12, rx: -.5, layer: 'glow' }));
    k.box(1.6, .04, .5, C.ink, { y: .02 });
  },
  paper(k) { k.box(.95, .03, 1.25, C.white, { y: .5, z: .02, rx: .95, r: .01 }).box(1.02, .05, 1.32, C.dwood, { y: .47, rx: .95, r: .02 }); for (let i = 0; i < 5; i++) k.box(.62 - (i % 3) * .1, .01, .035, C.grey, { x: -.1 + (i % 3) * -.05, y: .85 - i * .115, z: -.24 + i * .16, rx: .95, r: .004 }); k.cyl(.09, .09, .02, C.red, { x: .24, y: .26, z: .42, rx: .95 }).cyl(.035, .035, .7, C.navy, { x: .55, y: .36, z: .35, rz: .5, rx: .5 }).box(.3, .1, .14, C.steel, { y: .99, z: -.42, rx: .95, r: .03 }); },
  tattoo(k) {
    k.cyl(.52, .56, .1, C.ink, { y: .05 }).cyl(.05, .05, .5, C.dsteel, { y: .32 });
    k.at(0, .78, 0, .5); k.box(.12, .5, .34, '#b98a3a', { y: .12, r: .04 }).cyl(.13, .13, .24, C.brick, { x: 0, y: .14, z: -.02, n: 20 }).cyl(.13, .13, .24, C.brick, { x: 0, y: .14, z: .24 }).box(.16, .05, .62, C.steel, { y: .4, z: .06, r: .02 }).cyl(.07, .09, .4, C.steel, { y: -.22, z: -.24, rx: .25 }).cyl(.02, .05, .22, C.dsteel, { y: -.5, z: -.32, rx: .25 }).tube([[0, .4, .36], [0, .62, .6], [.2, .3, .9], [.5, -.72, .8]], .025, C.ink); k.base = null;
  },
  speaker(k) { k.box(.86, 1.5, .7, '#332f2d', { y: .76, r: .05 }).cyl(.33, .33, .04, C.ink, { y: .5, z: .35, rx: Math.PI / 2 }).tor(.32, .04, C.grey, { y: .5, z: .36 }).lathe([[0, 0], [.12, .02], [.28, .1]], '#5b554f', { y: .5, z: .34, rx: Math.PI / 2 }).sph(.1, C.lgrey, { y: .5, z: .36, sz: .5 }).cyl(.15, .15, .04, C.ink, { y: 1.12, z: .35, rx: Math.PI / 2 }).tor(.15, .03, C.grey, { y: 1.12, z: .36 }).sph(.05, C.lgrey, { y: 1.12, z: .36, sz: .5 }).box(.5, .04, .02, C.gold, { y: 1.38, z: .355, r: .01 }); },
  plaza(k) { // 丸之屋廣場（主編 2026-12-31）：小小的廢棄國小，爬滿藤，操場上三隻狗
    const W = '#f0e3c2', W2 = '#d8c79e', G = '#8fb3a4', D = '#3d4440', B = '#c0714f', L = ['#6f9a4c', '#86ad58', '#5b8440']; k.cyl(1.5, 1.56, .06, '#a9bb6a', { y: .03, sz: .8 }).tor(.74, .1, '#cf8a68', { y: .055, z: .28, rx: Math.PI / 2, sy: .62, sz: .22 });
    k.box(2.3, 1.16, .5, W, { y: .63, z: -.72, r: .03 }).box(2.42, .08, .62, W2, { y: 1.24, z: -.7, r: .02 }).box(2.36, .06, .58, W2, { y: .66, z: -.66, r: .01 }).box(.42, 1.6, .56, W, { x: .98, y: .82, z: -.7, r: .03 }).box(.5, .08, .64, W2, { x: .98, y: 1.64, z: -.7, r: .02 }).cyl(.12, .12, .03, '#fff6de', { x: .98, y: 1.38, z: -.41, rx: Math.PI / 2 }).box(.015, .08, .01, D, { x: .98, y: 1.41, z: -.39, r: 0 }).box(.06, .015, .01, D, { x: 1.0, y: 1.38, z: -.39, r: 0 });
    for (let f = 0; f < 2; f++) for (let i = 0; i < 5; i++) k.box(.25, .27, .03, f && i === 1 || !f && i === 3 ? '#ffd98a' : i % 2 ? '#7e9b93' : D, { x: -.94 + i * .37, y: .36 + f * .58, z: -.465, r: .01, layer: f && i === 1 || !f && i === 3 ? 'glow' : 'solid' }).box(.05, .52, .06, W2, { x: -1.12 + i * .37, y: .36 + f * .58, z: -.45, r: .01 });
    for (let i = 0; i < 46; i++) { const u = rnd(i * 3.1), x = -1.15 + u * u * 2.1; k.sph(.05 + .045 * rnd(i * 5.3), L[i % 3], { x, y: 1.26 - rnd(i * 7.7) * (.95 - u * .75), z: -.42 + rnd(i) * .04, sz: .5 }); }
    k.cyl(.014, .02, 1.7, '#b9b3a4', { x: -.42, y: .87, z: -.3 }).sph(.03, '#d7b45a', { x: -.42, y: 1.73, z: -.3 }).box(.62, .13, .3, '#cbbd97', { x: .36, y: .11, z: -.24, r: .02 }).box(.7, .04, .36, '#d9cba4', { x: .36, y: .62, z: -.26, r: .02 }); for (const s of [-1, 1]) k.box(.045, .5, .045, W, { x: .36 + s * .28, y: .37, z: -.3, r: .01 });
    for (const s of [-1, 1]) k.box(.2, .56, .2, '#b5a88b', { x: s * .4, y: .32, z: 1.0, r: .02 }).box(.25, .05, .25, W2, { x: s * .4, y: .62, z: 1.0, r: .01 }).box(.09, .1, .02, B, { x: s * .4 + .04, y: .16, z: 1.097, r: .005 }).box(.62, .2, .07, W, { x: s * .82, y: .15, z: .97, r: .02 });
    const dog = (x, z, ry, c, c2, sit) => { const b = k.base; k.at(x, .06, z, ry, .92); k.cap(.07, .16, c, { y: sit ? .13 : .17, rx: sit ? -.9 : Math.PI / 2, z: sit ? 0 : -.02 }).sph(.075, c, { y: sit ? .3 : .27, z: .13, sz: 1.05 }).cap(.03, .05, c2, { y: sit ? .28 : .25, z: .21, rx: Math.PI / 2 }).sph(.016, '#1d1714', { y: sit ? .29 : .26, z: .255 }).tube([[0, .16, -.1], [0, .24, -.17], [0, .3, -.13]], .016, c, { seg: 6 }); for (const s of [-1, 1]) { k.add(new T.ConeGeometry(.026, .08, 4), c, { x: s * .042, y: sit ? .385 : .355, z: .12, rz: -s * .16 }).cyl(.017, .017, .13, c2, { x: s * .042, y: .065, z: .07, n: 8 }).sph(.009, '#1d1714', { x: s * .032, y: sit ? .325 : .295, z: .194 }); if (!sit) k.cyl(.017, .017, .13, c, { x: s * .042, y: .065, z: -.1, n: 8 }); else k.sph(.05, c, { x: s * .05, y: .05, z: -.05 }); } k.base = b; }; dog(-.12, .42, .5, '#2b2626', '#8a5a34', 1); dog(.42, .3, -1.1, '#d29a52', '#f3dfb8', 0); dog(-.62, .22, 1.3, '#f2e7d2', '#fbf5e8', 0);
    for (let i = 0; i < 16; i++) k.sph(.03 + .03 * rnd(i * 5.3), L[i % 3], { x: -.47 + .16 * rnd(i * 3.7), y: .1 + .54 * rnd(i * 7.7), z: 1.11, sz: .5 }); k.sph(.05, '#ffe9b8', { x: .4, y: .69, z: 1.0, layer: 'glow' });
    k.cyl(.06, .085, .62, '#7d6248', { x: -1.22, y: .33, z: .28 }); for (const [x, y, z, r] of [[-1.24, .82, .28, .3], [-1.02, .74, .4, .21], [-1.4, .72, .2, .2], [-1.18, 1.02, .22, .2]]) k.sph(r, L[Math.round(r * 40) % 3], { x, y, z, sy: .85 });
  },
  den(k) { // 一千個名字的貓窩（主編 2026-12-31）：屋頂一對貓耳朵、圓窗、尾巴一樣的煙囪，窗台上兩隻貓
    const W = '#f7ead2', R = '#e09a4a', R2 = '#c8752e', P = '#f2b3a6', G = '#ffdf9c', D = '#8a5a38'; k.cyl(1.02, 1.08, .06, '#cdbf9f', { y: .03, sz: .82 }).box(1.5, 1.0, 1.08, W, { y: .55, r: .05 }).box(1.54, .12, 1.12, '#c98a62', { y: .12, r: .03 });
    k.ext([[-.95, 0], [.95, 0], [0, .74]], 1.26, R, { y: 1.02, b: .03 }).ext([[-.7, .03], [.7, .03], [0, .56]], .04, W, { y: 1.02, z: .645, b: .005 }); for (const s of [-1, 1]) for (let i = 0; i < 4; i++) k.box(.3, .03, 1.34, i % 2 ? R2 : '#eab067', { x: s * (.14 + i * .235), y: 1.735 - i * .184, rz: -s * .66, r: .012 });
    for (const s of [-1, 1]) k.add(new T.ConeGeometry(.33, .72, 4), R, { x: s * .56, y: 1.62, z: .28, ry: Math.PI / 4, sz: .8, rz: -s * .16 }).add(new T.ConeGeometry(.2, .46, 4), P, { x: s * .555, y: 1.58, z: .415, ry: Math.PI / 4, sz: .8, rz: -s * .16 });
    k.tor(.17, .035, D, { y: 1.27, z: .69 }).cyl(.16, .16, .03, G, { y: 1.27, z: .68, rx: Math.PI / 2, layer: 'glow' }).box(.33, .02, .02, D, { y: 1.27, z: .7, r: .005 }).box(.02, .33, .02, D, { y: 1.27, z: .7, r: .005 });
    k.box(.36, .52, .05, D, { x: .4, y: .33, z: .55, r: .02 }).cyl(.18, .18, .05, D, { x: .4, y: .59, z: .55, rx: Math.PI / 2 }).cyl(.09, .09, .02, '#5a3a24', { x: .4, y: .22, z: .578, rx: Math.PI / 2 }).tor(.09, .014, '#e2ab3a', { x: .4, y: .22, z: .585 }).sph(.022, '#e2ab3a', { x: .52, y: .45, z: .59 }).box(.5, .05, .2, '#c9b590', { x: .4, y: .055, z: .64, r: .02 });
    k.box(.62, .5, .05, D, { x: -.3, y: .62, z: .54, r: .02 }).box(.53, .41, .03, G, { x: -.3, y: .62, z: .56, r: .01, layer: 'glow' }).box(.03, .42, .03, D, { x: -.3, y: .62, z: .575, r: .005 }).box(.72, .05, .18, D, { x: -.3, y: .36, z: .62, r: .015 });
    for (const [x, a, b] of [[-.44, '#26232a', '#26232a'], [-.18, '#d5843a', '#f6e6cc']]) { k.sph(.085, a, { x, y: .47, z: .63, sy: 1.25 }).sph(.07, a, { x, y: .6, z: .655 }).sph(.045, b, { x, y: .47, z: .685, sy: 1.1 }); for (const s of [-1, 1]) k.add(new T.ConeGeometry(.026, .06, 4), a, { x: x + s * .04, y: .67, z: .655 }).sph(.011, '#e8c84a', { x: x + s * .026, y: .61, z: .72 }); k.sph(.009, '#e09a90', { x, y: .588, z: .726 }); }
    { const Q = [[.46, 1.3, -.34], [.5, 1.7, -.36], [.68, 2.0, -.36], [.74, 2.3, -.36], [.6, 2.5, -.36], [.44, 2.42, -.36]].map(p => new T.Vector3(...p)); k.add(new T.TubeGeometry(new T.CatmullRomCurve3(Q), 30, .085, 12), (x, y) => y > 2.4 ? '#fbf0dc' : Math.floor(y * 9) % 2 ? '#c8752e' : '#e09a4a', {}).sph(.086, '#fbf0dc', { x: .44, y: 2.42, z: -.36 }); } // 尾巴
    for (const [x, z, s] of [[-.86, .62, 1], [.86, .5, .8]]) { k.cyl(.11 * s, .085 * s, .16 * s, '#cf7a55', { x, y: .11 * s, z }); for (let i = 0; i < 9; i++) k.add(new T.ConeGeometry(.018, .26 * s, 4), i % 2 ? '#7fae4e' : '#94c060', { x: x + Math.cos(i * 2.4) * .055 * s, y: .29 * s, z: z + Math.sin(i * 2.4) * .055 * s, rz: -Math.cos(i * 2.4) * .3, rx: Math.sin(i * 2.4) * .3 }); }
  },
  house(k) { k.box(1.3, .9, 1.0, C.paper, { y: .46, r: .03 }).ext([[-.8, 0], [.8, 0], [0, .62]], 1.12, C.brick, { y: .9, b: .02 }).box(.3, .54, .04, C.dwood, { x: .3, y: .28, z: .5, r: .02 }).box(.36, .32, .04, '#ffd98a', { x: -.28, y: .5, z: .5, r: .02, layer: 'glow' }).box(.42, .04, .06, C.white, { x: -.28, y: .5, z: .51 }).box(.04, .38, .06, C.white, { x: -.28, y: .5, z: .51 }).box(.18, .4, .18, C.grey, { x: .4, y: 1.35, z: -.1 }); },
  washer(k) { k.box(1.0, 1.15, .85, C.white, { y: .58, r: .06 }).box(1.0, .2, .02, C.lgrey, { y: 1.02, z: .425, r: .02 }).tor(.28, .06, C.steel, { y: .5, z: .43 }).cyl(.26, .26, .04, '#36566b', { y: .5, z: .42, rx: Math.PI / 2 }).sph(.2, C.sky, { y: .43, z: .4, sz: .25, sy: .7 }).cyl(.06, .06, .05, C.blue, { x: .32, y: 1.02, z: .44, rx: Math.PI / 2 }); for (let i = 0; i < 5; i++) k.sph(.07 + rnd(i) * .05, C.white, { x: -.4 + rnd(i) * .5, y: 1.2 + rnd(i + 2) * .1, z: .2 * rnd(i + 4) }); },
  smoke(k) { k.box(.56, .84, .24, C.white, { y: .43, r: .03 }).box(.57, .3, .25, C.navy, { y: .7, r: .03 }).box(.3, .06, .26, C.gold, { y: .52, r: .02 }); [[-.12, 0], [.02, .1]].forEach(([x, h]) => k.cyl(.045, .045, .3, C.white, { x, y: .92 + h * .8 }).cyl(.046, .046, .1, C.orange, { x, y: 1.04 + h * .8 })); k.cyl(.3, .24, .12, C.grey, { x: .55, y: .07, z: .1 }).cyl(.035, .035, .34, C.white, { x: .52, y: .16, z: .1, rz: 1.2 }).sph(.04, '#ff7a3a', { x: .36, y: .1, z: .1, layer: 'glow' }); },
  incense(k) { k.cyl(.46, .36, .42, '#b07a2e', { y: .42 }).tor(.46, .06, C.gold, { y: .64, rx: Math.PI / 2 }).cyl(.42, .42, .04, C.lgrey, { y: .62 }); for (let i = 0; i < 3; i++) k.cyl(.06, .04, .26, C.gold, { x: Math.cos(i * 2.1) * .28, y: .12, z: Math.sin(i * 2.1) * .28 }); [[-.1, .06], [0, -.05], [.1, .05]].forEach(([x, z]) => k.cyl(.018, .018, .8, C.brick, { x, y: 1.0, z, rz: -x * .8 }).sph(.03, '#ff7a3a', { x: x * 1.7, y: 1.41, z, layer: 'glow' })); },
  pill(k) { k.cyl(.3, .3, .62, C.white, { y: .32 }).cyl(.32, .32, .16, C.sky, { y: .7 }).box(.18, .06, .02, C.red, { y: .34, z: .3 }).box(.06, .18, .02, C.red, { y: .34, z: .3 }).cap(.09, .2, C.red, { x: .52, y: .09, z: .2, rz: 1.57, ry: .5 }).cap(.088, .1, C.white, { x: .6, y: .09, z: .16, rz: 1.57, ry: .5 }).cyl(.11, .11, .06, C.yellow, { x: -.48, y: .03, z: .3 }); },
  hat(k) { [['#8a7660', -.26, 0, 0], ['#c0683c', .34, .1, .12]].forEach(([c, x, y, z]) => k.lathe([[0, .46], [.24, .44], [.32, .22], [.52, .02], [.5, -.02], [.3, .16], [0, .2]], c, { x, y: y + .04, z }).tor(.32, .035, '#efe3d0', { x, y: y + .23, z, rx: Math.PI / 2 })); },
  scissors(k) { k.at(0, .7, 0, .4); k.box(.09, .85, .04, C.steel, { x: .1, y: .3, rz: -.24, r: .02 }).box(.09, .85, .04, C.steel, { x: -.1, y: .3, rz: .24, r: .02 }).tor(.17, .045, C.ink, { x: -.2, y: -.32 }).tor(.17, .045, C.ink, { x: .2, y: -.32 }).cyl(.05, .05, .1, C.dsteel, { y: 0, rx: Math.PI / 2 }); k.base = null; k.cyl(.3, .34, .14, C.lgrey, { y: .07 }).cyl(.04, .04, .2, C.grey, { y: .2 }); },
  bag(k) { k.box(.95, 1.0, .5, '#d6b27c', { y: .5, r: .03 }).tor(.18, .025, C.dwood, { y: 1.02, z: .2 }).tor(.18, .025, C.dwood, { y: 1.02, z: -.2 }).box(.5, .1, .02, C.white, { y: .55, z: .255, r: .01 }).cyl(.1, .1, .4, C.sky, { x: -.25, y: 1.08 }).box(.24, .36, .18, C.green, { x: .2, y: 1.06, ry: .3, r: .04 }); },
  bank(k) { k.box(1.0, .28, .62, C.dgreen, { y: .15, r: .06 }).box(1.02, .05, .64, '#3a5730', { y: .3, r: .03 }).box(.86, .03, .46, '#cbd8b0', { y: .335, z: .0, ry: .08, r: .01 }).cyl(.12, .12, .01, C.green, { y: .355 }).cyl(.07, .07, .04, C.gold, { x: .42, y: .3, z: .32, rx: Math.PI / 2 }); },
  pad(k) { k.box(1.25, .1, 1.0, '#a7d0a0', { y: .06, r: .04 }).box(1.1, .04, .85, '#c2e0b8', { y: .12, r: .02 }); [[-.3, -.15, 0], [.25, .15, 1]].forEach(([x, z, r]) => k.sph(.14, C.green, { x, y: .15, z, sy: .3, sx: 1.5, ry: r }).sph(.07, C.green, { x: x + .22, y: .15, z: z - .08, sy: .3 })); k.cyl(.13, .13, 1.05, '#a7d0a0', { y: .24, z: -.52, rz: Math.PI / 2 }); },
  dumbbell(k) { k.cyl(.05, .05, 1.0, C.steel, { y: .36, rz: Math.PI / 2 }); for (const s of [-1, 1]) k.cyl(.34, .34, .16, C.ink, { x: s * .36, y: .36, rz: Math.PI / 2, n: 6 }).cyl(.27, .27, .13, '#4a4643', { x: s * .52, y: .36, rz: Math.PI / 2, n: 6 }).cyl(.12, .12, .02, C.gold, { x: s * .59, y: .36, rz: Math.PI / 2 }); },
  scale(k) { k.box(1.05, .12, 1.05, C.white, { y: .08, r: .05 }).box(.5, .03, .2, '#22302c', { y: .145, z: -.32, r: .02 }).box(.3, .02, .08, '#7dffc0', { y: .165, z: -.32, layer: 'glow', r: .01 }); [[-.24, .12], [.24, .12]].forEach(([x, z]) => k.box(.24, .03, .6, C.lgrey, { x, y: .145, z, r: .1 })); },
  bed(k) { k.box(1.2, .22, 1.5, C.wood, { y: .16, r: .04 }).box(1.12, .2, 1.4, C.white, { y: .34, r: .08 }).box(1.16, .22, .92, C.blue, { y: .39, z: .28, r: .09 }).box(.7, .16, .32, C.white, { y: .5, z: -.48, r: .08 }).box(1.24, .6, .1, C.dwood, { y: .4, z: -.75, r: .05 }); },
  moon(k) { k.sph(.42, '#ffe9a8', { y: 1.0, layer: 'glow' }).sph(.13, '#f3d684', { x: -.14, y: 1.12, z: .3, layer: 'glow' }).sph(.08, '#f3d684', { x: .16, y: .9, z: .33, layer: 'glow' }); [[-.35, .3, 0, .3], [0, .26, .1, .36], [.36, .3, 0, .28], [.1, .4, -.12, .3]].forEach(([x, y, z, r]) => k.sph(r, C.white, { x, y, z, sy: .7 })); },
  book(k) { [[C.brick, 1.0, .16, .72, 0, .1], [C.navy, .92, .14, .66, .3, .26], [C.green, .84, .12, .6, -.2, .4]].forEach(([c, w, h, d, r, y]) => k.box(w, h, d, c, { y, ry: r, r: .02 }).box(w * .96, h * .7, d * .98, C.paper, { x: .03, y, ry: r, r: .01 })); },
  news(k) { k.box(1.05, .16, .75, C.paper, { y: .1, ry: .1, r: .05 }).box(1.05, .1, .75, '#efe7d6', { y: .23, ry: -.06, r: .04 }).box(.36, .02, .36, C.red, { x: -.28, y: .29, z: -.12, ry: -.06, r: .01 }); for (let i = 0; i < 4; i++) k.box(.42, .01, .03, C.grey, { x: .22, y: .285, z: -.24 + i * .12, ry: -.06, r: .004 }); for (let i = 0; i < 2; i++) k.box(.8, .01, .03, C.grey, { x: .02, y: .285, z: .18 + i * .1, ry: -.06, r: .004 }); },
  phone(k) { k.at(0, .1, 0, .35); k.box(.62, 1.2, .08, C.ink, { y: .62, rx: -.22, r: .04 }).box(.54, 1.06, .02, '#cfe6f2', { y: .625, z: .045, rx: -.22, r: .02, layer: 'glow' }).box(.3, .16, .02, C.white, { x: -.08, y: .84, z: .012, rx: -.22, layer: 'glow', r: .01 }).box(.3, .16, .02, '#9fd19a', { x: .08, y: .6, z: .066, rx: -.22, layer: 'glow', r: .01 }); k.base = null; k.box(.7, .1, .5, C.lgrey, { y: .05, ry: .35, r: .04 }); },
  tarot(k) { [[-.34, .28, '#4c3f73'], [0, 0, C.paper], [.34, -.28, '#4c3f73']].forEach(([x, r, c], i) => k.box(.5, .86, .03, C.white, { x, y: .56 - Math.abs(x) * .16, z: i === 1 ? .1 : 0, rz: r, r: .02 }).box(.42, .78, .035, c, { x, y: .56 - Math.abs(x) * .16, z: i === 1 ? .1 : 0, rz: r, r: .015 })); k.sph(.11, C.gold, { y: .66, z: .13, sz: .3 }); for (let i = 0; i < 8; i++) k.box(.02, .09, .01, C.gold, { x: Math.sin(i * .785) * .18, y: .66 + Math.cos(i * .785) * .18, z: .13, rz: -i * .785, r: .004 }); k.box(1.1, .08, .4, C.dwood, { y: .04, r: .03 }); },
  brush(k) { k.cyl(.34, .3, .5, C.navy, { y: .26 }); [[-.12, .15, C.wood], [.1, -.12, C.brick], [.02, .02, C.dwood]].forEach(([x, r, c]) => k.cyl(.035, .03, .9, c, { x: x * 1.6, y: .85, z: r * .5, rz: r }).cyl(.05, .05, .08, C.gold, { x: x * 1.6 - Math.sin(r) * .45, y: .85 + .46, z: r * .5, rz: r }).lathe([[0, .24], [.03, .16], [.06, .04], [.05, 0], [0, 0]], C.ink, { x: x * 1.6 - Math.sin(r) * .5, y: 1.35, z: r * .5, rz: r })); },
  rain(k) { [[-.35, .3], [0, .4], [.38, .3], [.12, .32]].forEach(([x, r], i) => k.sph(r, '#8f9aa5', { x, y: 1.25 + (i === 1 ? .1 : 0), z: i === 3 ? .15 : 0, sy: .75 })); for (let i = 0; i < 9; i++) k.cap(.025, .16, C.sky, { x: -.45 + (i % 3) * .42 + (i > 5 ? .1 : 0), y: .25 + Math.floor(i / 3) * .26, z: -.12 + (i % 2) * .24, rz: .2 }); k.cyl(.6, .6, .02, C.sky, { y: .01 }); },
  roller(k) { k.box(1.5, 1.3, .12, C.grey, { y: .66, r: .02 }).box(1.6, .22, .3, C.dsteel, { y: 1.36, r: .04 }); for (let i = 0; i < 9; i++) k.box(1.38, .1, .06, i % 2 ? C.lgrey : C.steel, { y: .3 + i * .11, z: .07, r: .02, rz: i < 3 ? .05 : 0 }); k.box(1.4, .1, .1, C.orange, { y: .2, z: .1, rz: .09, r: .02 }); },
  art(k) { k.box(1.1, .85, .07, C.dwood, { y: .95, r: .02 }).box(.98, .73, .08, C.white, { y: .95, r: .01 }).cyl(.2, .2, .09, C.red, { x: -.16, y: 1.02, rx: Math.PI / 2 }).box(.5, .08, .1, C.navy, { x: .12, y: .74, r: .01 }).box(.1, .4, .1, C.yellow, { x: .3, y: .98, r: .01 }); [[-.35, .2], [.35, -.2]].forEach(([x, r]) => k.cyl(.03, .03, 1.1, C.wood, { x, y: .5, z: -.05, rz: r })); k.cyl(.03, .03, 1.1, C.wood, { y: .5, z: -.3, rx: .4 }); },
  gift(k) { k.box(.95, .7, .95, C.pink, { y: .36, r: .04 }).box(1.02, .2, 1.02, C.red, { y: .78, r: .04 }).box(.16, .92, 1.04, C.white, { y: .46, r: .02 }).tor(.17, .05, C.white, { x: -.16, y: 1.0, rz: .5 }).tor(.17, .05, C.white, { x: .16, y: 1.0, rz: -.5 }); },
  ticket(k) { k.box(1.2, .04, .62, C.cream, { y: .5, rx: .9, r: .02 }).box(.03, .045, .62, C.grey, { x: .3, y: .503, rx: .9, r: .004 }).box(.6, .045, .1, C.red, { x: -.15, y: .6, z: -.12, rx: .9, r: .01 }).box(.7, .2, .5, C.dwood, { y: .1, r: .03 }); },
  heart(k) { k.sph(.27, C.red, { x: -.2, y: .86 }).sph(.27, C.red, { x: .2, y: .86 }).lathe([[0, 0], [.24, .3], [.4, .56], [.3, .68], [0, .7]], C.red, { y: .22, sz: .68 }).cyl(.28, .32, .1, C.white, { y: .05 }).cyl(.025, .025, .2, C.grey, { y: .16 }); },
  people(k) { [[-.26, C.navy, C.ink], [.28, C.orange, C.dwood]].forEach(([x, c, h]) => k.cap(.2, .42, c, { x, y: .44 }).sph(.2, C.skin, { x, y: .98 }).dome(.215, h, { x, y: 1.0 })); },
  dog(k, small) { marumaru(k, 'stand', small); }, // 丸丸
  doglie(k) { marumaru(k, 'lie'); },
  dogbath(k, small) { k.lathe([[0, 0], [.6, 0], [.78, .42], [.74, .42], [.58, .06], [0, .06]], C.sky).cyl(.7, .7, .03, '#dff1f6', { y: .35 }); k.at(0, .06, 0, 0, .98); marumaru(k, 'sit', small); k.base = null; for (let i = 0; i < 16; i++) k.sph(.06 + rnd(i) * .07, C.white, { x: Math.cos(i * 1.7) * .5, y: .39, z: Math.sin(i * 1.7) * .48 }); },
  note(k) { k.box(1.0, .06, .7, C.white, { y: .42, rx: .8, r: .02 }).ext([[-.48, 0], [.48, 0], [0, -.36]], .02, C.cream, { y: .67, z: -.2, rx: .8 - Math.PI / 2, b: .008 }).sph(.07, C.red, { y: .5, z: -.0 }).box(.8, .12, .5, C.dwood, { y: .06, r: .03 }); },
  coinIn(k) { k.cyl(.5, .5, .075, C.gold, { y: .05, n: 36 }).cyl(.46, .46, .1, '#b97f1c', { y: .05, n: 36 }).cyl(.38, .38, .104, '#f7d983', { y: .05, n: 36 }); },
  coinOut(k) { k.cyl(.5, .5, .075, '#c3beb6', { y: .05, n: 36 }).cyl(.46, .46, .1, '#85807a', { y: .05, n: 36 }).cyl(.38, .38, .104, '#e6e2da', { y: .05, n: 36 }); },

  // ── 百千報的欄目 ──
  record(k) { k.box(1.35, .22, 1.05, '#8a5a34', { y: .13, r: .05 }).box(1.28, .03, .98, '#c9a26b', { y: .25, r: .03 }).cyl(.42, .42, .03, '#1d1b1a', { x: -.16, y: .29, n: 48 }); for (const r of [.38, .32, .26, .2]) k.tor(r, .004, '#4a4643', { x: -.16, y: .307, rx: Math.PI / 2 }); k.cyl(.14, .14, .034, C.red, { x: -.16, y: .29, n: 36 }).cyl(.015, .015, .08, C.steel, { x: -.16, y: .33 }).cyl(.07, .08, .1, C.steel, { x: .48, y: .31, z: -.34 }).tube([[.48, .38, -.34], [.44, .4, -.05], [.2, .36, .2]], .018, C.steel).box(.07, .04, .11, C.ink, { x: .18, y: .345, z: .23, ry: .6, r: .01 }).cyl(.045, .045, .04, C.gold, { x: .5, y: .28, z: .32 }); },
  balance(k) { k.cyl(.36, .42, .1, C.dwood, { y: .05 }).cyl(.035, .05, 1.15, C.gold, { y: .66 }).sph(.075, C.gold, { y: 1.27 }).box(1.3, .05, .06, C.gold, { y: 1.18, rz: -.13, r: .02 }); [[-.62, 1.26, .5, C.white], [.62, 1.1, .34, C.ink]].forEach(([x, y, h, c]) => { for (const a of [0, 2.09, 4.19]) k.tube([[x, y, 0], [x + Math.cos(a) * .26, h, Math.sin(a) * .26]], .007, C.dsteel, { seg: 3 }); k.lathe([[0, 0], [.2, .02], [.29, .09], [.27, .09], [.19, .04], [0, .03]], C.gold, { x, y: h - .06 }).sph(.12, c, { x, y: h + .06, sy: .7 }); }); },
  globe(k) { k.cyl(.32, .36, .07, C.dwood, { y: .04 }).cyl(.035, .035, .2, C.gold, { y: .16 }).tor(.52, .022, C.gold, { y: .76, arc: Math.PI * 1.15, rz: -2.0 }).sph(.45, '#4f86a6', { y: .76 }); [[.3, .22, .26, .2], [-.2, .3, .3, .22], [-.34, -.05, .26, .17], [.1, -.2, .38, .19], [.36, -.08, .2, .12], [.0, .42, .1, .12], [-.1, .05, -.42, .24], [.28, .1, -.33, .16]].forEach(([x, y, z, r]) => k.sph(r, '#8fae62', { x: x * .92, y: .76 + y * .92, z: z * .92, s: .9 })); },
  mind(k) { k.cyl(.3, .34, .1, C.dwood, { y: .05 }).cyl(.13, .17, .28, '#e9dfcf', { y: .24 }).sph(.36, '#e9dfcf', { y: .74, sy: 1.12, sz: 1.04 }).sph(.16, '#e9dfcf', { y: .56, z: .22, sy: .8 }).sph(.05, '#e9dfcf', { y: .72, z: .38, sy: 1.5 }).sph(.2, '#ffd27a', { y: 1.02, layer: 'glow' }); for (let i = 0; i < 8; i++) { const a = i * .785; k.cap(.014, .12, '#ffd27a', { x: Math.cos(a) * .36, y: 1.12 + Math.sin(i * 2.1) * .04, z: Math.sin(a) * .36, rz: -Math.cos(a) * 1.0, rx: Math.sin(a) * 1.0, layer: 'glow' }); } },
  planet(k) { k.cyl(.26, .32, .08, C.ink, { y: .04 }).cyl(.02, .02, .5, C.steel, { y: .3 }).sph(.36, '#c98a56', { y: .88 }).tor(.56, .045, '#e8cf9c', { y: .88, rx: 1.25, sz: .3 }).tor(.68, .022, '#b9a27a', { y: .88, rx: 1.25, sz: .3 }).sph(.09, '#dfe6ee', { x: .66, y: 1.32, z: .1 }).sph(.045, '#ffe9a8', { x: -.6, y: 1.42, layer: 'glow' }).sph(.035, '#ffe9a8', { x: -.3, y: 1.6, z: .1, layer: 'glow' }); },
  pen(k) { k.box(1.0, .1, 1.25, '#2f3f55', { y: .07, r: .04 }).box(.92, .06, 1.17, C.white, { y: .14, r: .02 }).box(.94, .03, 1.19, '#2f3f55', { y: .02, r: .02 }); for (let i = 0; i < 6; i++) k.box(.62 - (i % 3) * .1, .006, .022, '#9aa3ad', { x: -.06 - (i % 3) * .05, y: .175, z: -.38 + i * .14, r: .003 }); k.at(.26, .22, .12, -.65); k.cyl(.05, .05, .78, C.brick, { rx: 1.42 }).cyl(.05, .012, .16, C.gold, { z: .46, y: -.07, rx: 1.42 }).cyl(.052, .052, .05, C.gold, { z: -.1, y: .015, rx: 1.42 }); k.base = null; },
  lantern(k) { k.cyl(.05, .07, 1.5, C.dwood, { x: -.4, y: .75 }).box(.62, .05, .05, C.dwood, { x: -.12, y: 1.48, r: .02 }).cyl(.008, .008, .16, C.ink, { x: .14, y: 1.4 }).cyl(.17, .17, .05, C.ink, { x: .14, y: 1.3 }).sph(.27, '#ffb765', { x: .14, y: 1.02, sy: 1.1, layer: 'glow' }).cyl(.17, .17, .05, C.ink, { x: .14, y: .74 }); for (let i = -2; i < 3; i++) k.tor(.272 * Math.sqrt(1 - (i * .2) ** 2) + .004, .007, '#b3462a', { x: .14, y: 1.02 + i * .1, rx: Math.PI / 2 }); k.cyl(.012, .03, .18, C.red, { x: .14, y: .62 }); },
  torso(k) { // 人台：刺青部位的入口
    k.cyl(.3, .34, .05, C.dwood, { y: .03 }).cyl(.035, .035, .6, C.gold, { y: .32 }).lathe([[0, 0], [.27, 0], [.3, .1], [.27, .26], [.23, .42], [.27, .62], [.33, .82], [.3, .95], [.15, 1.03], [.1, 1.08], [.1, 1.18], [0, 1.2]], '#e2bfa0', { y: .58, sz: .72 }).cyl(.105, .105, .03, C.dwood, { y: 1.78, sz: .8 });
    k.tube([[-.1, 1.0, .2], [-.02, 1.12, .215], [.03, 1.27, .235], [.13, 1.42, .215]], .012, C.ink, { seg: 16 }); [[-.12, 1.05, .19, .5], [.05, 1.13, .21, -.7], [-.05, 1.23, .225, .8], [.12, 1.3, .22, -.5]].forEach(([x, y, z, r]) => k.sph(.055, C.ink, { x, y, z, rz: r, sx: 1.3, sy: .42, sz: .2 })); k.sph(.075, C.brick, { x: .14, y: 1.45, z: .195, sz: .25 }); },

  // ── 景 ──
  tree(k) { k.cyl(.07, .1, .8, C.dwood, { y: .4 }).sph(.5, '#7f9e66', { y: 1.15 }).sph(.36, '#8fae74', { x: .3, y: .95, z: .1 }).sph(.34, '#6f8e58', { x: -.28, y: 1.0, z: -.05 }).sph(.3, '#93b27a', { x: .06, y: 1.5 }); },
  tree2(k) { k.cyl(.06, .08, .5, C.dwood, { y: .25 }); [[.52, .5, .4], [.42, .9, .38], [.3, 1.28, .34]].forEach(([r, y, h], i) => k.lathe([[0, h + .2], [r, 0], [0, .04]], ['#5f8057', '#6b8e62', '#7a9c70'][i], { y })); },
  bush(k) { [[0, .26, 0], [.28, .2, .08], [-.24, .2, .06]].forEach(([x, r, z], i) => k.sph(r, ['#8dab70', '#7f9e66', '#9bb67f'][i], { x, y: r * .7, z })); },
  grass(k) { for (let i = 0; i < 6; i++) k.lathe([[0, .28], [.03, 0], [0, 0]], '#93a878', { x: (rnd(i) - .5) * .3, z: (rnd(i + 8) - .5) * .25, rz: (rnd(i + 3) - .5) * .7 }); },
  stone(k) { k.sph(.2, '#b8b1a6', { y: .1, sx: 1.3, sy: .7 }).sph(.12, '#a8a196', { x: .24, y: .06, z: .1, sy: .7 }); },
  lamp(k) { k.cyl(.12, .16, .12, '#4c4a48', { y: .06 }).cyl(.04, .055, 2.5, '#4c4a48', { y: 1.3 }).tube([[0, 2.5, 0], [0, 2.78, 0], [.25, 2.88, 0], [.52, 2.82, 0]], .035, '#4c4a48', { seg: 14 }).lathe([[0, .14], [.1, .12], [.22, 0], [0, .02]], '#4c4a48', { x: .56, y: 2.7 }); },
  bulb(k) { k.sph(.13, '#ffe3a0', { x: .56, y: 2.69, sy: .7, layer: 'glow' }); },
};

const FINE = Object.fromEntries(Object.entries(ALL).filter(([k]) => has(NO[k]))); Object.assign(B, FINE); B.chicken ||= B.steak; if (FINE.easel) B.art = FINE.art = FINE.easel; // 這邊的畫架是空白的
const cache = new Map();
export function parts(kind, small = false) {
  if (!B[kind]) kind = 'note';
  const id = kind + (small ? '-s' : ''); if (!cache.has(id)) { const k = FINE[kind] ? new Fine() : new Kit(); B[kind](k, small); cache.set(id, k.build()); }
  return cache.get(id);
}
export const kinds = Object.keys(B);
