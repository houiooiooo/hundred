// 效果珠：不發光的硬珠子，嵌在皮上。位置固定（濾波左、延遲右、殘響中間），推上去多、推下來少
export const KINDS = [['f', '濾波'], ['d', '延遲'], ['r', '殘響']], DEF = { f: .72, d: .4, r: .4 }, TRACK = { f: [-.72, .42, -.42], d: [.72, .42, -.42], r: [0, -.1, -.8] }, TYPE = { f: 0, d: 1, r: 2 }; // 橫的位置、最下面、最上面，都以半徑算
export const zero = k => k === 'f' ? .5 : 0;
const LOOK = { f: ['#fff3c8', '#d9a440', '#6b4310', '#2c1a05'], d: ['#dfe6f5', '#434858', '#191b25', '#07080c'], r: ['#ffffff', '#eee6df', '#b9adb0', '#7d7079'] };
export function draw(cv, k) { // 下面那排和手上拿著的
  const D = Math.min(3, devicePixelRatio || 1), w = cv.clientWidth; if (!w) return; cv.width = cv.height = Math.round(w * D); const x = cv.getContext('2d'), R = w * .25, c = LOOK[k]; x.setTransform(D, 0, 0, D, w * D / 2, w * D / 2);
  let g = x.createRadialGradient(R * .15, R * .35, R * .4, R * .15, R * .35, R * 1.5); g.addColorStop(0, 'rgba(0,0,0,.6)'); g.addColorStop(1, 'rgba(0,0,0,0)'); x.fillStyle = g; x.fillRect(-w / 2, -w / 2, w, w);
  g = x.createRadialGradient(-R * .3, -R * .38, 0, 0, 0, R); g.addColorStop(0, c[0]); g.addColorStop(.3, c[1]); g.addColorStop(.82, c[2]); g.addColorStop(1, c[3]); x.fillStyle = g; x.beginPath(); x.arc(0, 0, R, 0, 7); x.fill();
  g = x.createLinearGradient(0, R * .2, 0, R); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, k === 'd' ? 'rgba(165,185,235,.75)' : 'rgba(255,240,220,.4)'); x.strokeStyle = g; x.lineWidth = R * .13; x.beginPath(); x.arc(0, 0, R * .86, .35, 2.8); x.stroke(); x.save(); x.translate(-R * .34, -R * .42); x.rotate(-.6); x.scale(1, .55); x.fillStyle = 'rgba(255,255,255,.95)'; x.filter = 'blur(.6px)'; x.beginPath(); x.arc(0, 0, R * .2, 0, 7); x.fill(); x.restore();
}
