// 身上的點 → 部位名稱（給刺青部位和試貼共用）
export function placeName(body, a) { // a：{p, n, bone}
  const s = body.scale, J = body.J, S = a.p.x > 0 ? '左' : '右', k = a.bone?.k, y = a.p.y, sh = J.lsh[1] * s, hip = J.lul[1] * s, out = a.n.x * Math.sign(a.p.x), io = out < -.35 ? '內側' : out > .45 ? '外側' : '', B = a.bone, t = B ? ((a.p.x - B.a[0]) * (B.b[0] - B.a[0]) + (a.p.y - B.a[1]) * (B.b[1] - B.a[1]) + (a.p.z - B.a[2]) * (B.b[2] - B.a[2])) / ((B.b[0] - B.a[0]) ** 2 + (B.b[1] - B.a[1]) ** 2 + (B.b[2] - B.a[2]) ** 2) : 0;
  if (y > sh + 12 * s) return a.n.z < -.3 ? '後頸' : '頸部';
  if (k === 'ua') return t < .22 ? S + '肩' : `${S}上臂${io}`; if (k === 'fa') return t > 1.02 ? S + '手' : `${S}前臂${io}`; if (k === 'th') return y > hip + 4 * s ? (a.n.z < 0 ? '後腰' : '下腹') : `${S}大腿${io}`; if (k === 'ca') return t > 1 ? S + '腳' : `${S}小腿${io}`;
  const mid = hip + (sh - hip) * .5; if (y > sh - 4 * s && Math.abs(a.p.x) > 9 * s) return S + '肩'; if (Math.abs(a.n.x) > .78) return S + '側腰'; if (a.n.z < 0) return y > mid ? (Math.abs(a.p.x) > 6 * s ? S + '背' : '背中間') : '後腰'; return y > mid ? (Math.abs(a.p.x) > 5 * s ? S + '胸' : '胸口') : '腹部';
}
export const group = n => /前臂/.test(n) ? '前臂' : /上臂/.test(n) ? '上臂' : /肩/.test(n) ? '肩' : /側腰/.test(n) ? '側腰' : /後腰/.test(n) ? '後腰' : /背/.test(n) ? '背' : /大腿/.test(n) ? '大腿' : /小腿/.test(n) ? '小腿' : null;
// 每張刺青照片在哪裡（檔名去掉 tattoo- 和副檔名）
export const DONE = { 上臂: ['3', '11', '12', '14', '20', '26', '27', '29'], 前臂: ['8'], 肩: ['25', '15'], 背: ['28', '28b', '17', '21'], 後腰: ['13', '22', '23'], 側腰: ['24', '10', '19'], 大腿: ['16'], 小腿: ['18', '6'] };
