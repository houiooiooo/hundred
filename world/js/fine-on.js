// 做細的物件，哪幾號已經換上去。號碼看 objects/README.md；主編看過對照圖點頭，才把號碼加進來。
// 沒在裡面的，路邊和家裡都還是原來的樣子。測試時在頁面先設 window.__fineAll = 1，就全部換上。
const LIVE = new Set([...Array.from({ length: 34 }, (_, i) => String(i + 1)), '24b', '25b']); // 主編 2026-12-25 21:33「其他都可以」、22:05「全都要啊很棒」：1 到 32 全部換上；33 燭台是他 22:10 拍來要換的，34 廁所是他 22:18 拍的
export const has = n => !!globalThis.__fineAll || LIVE.has(String(n));
// 路邊每一種東西是哪一號
export const NO = { tree: 1, tree2: 1, bush: 1, tattoo: 2, egg: 3, house: 4, bento: 5, tarot: 6, pen: 7, news: 8, coffee: 9, mind: 10, torso: 11, art: 12, easel: 12, rice: 13, steak: 14, chicken: 14, note: 15, fuel: 16, car: 17, globe: 18, planet: 19, banana: 20, wrench: 21, balance: 23 };
// 家裡的
export const NOH = { tarot: 6, toolbox: 21, tyre: 22, shelf: 24, counter: 25, dj: 26, sofa: 27, lamp: 28, lounge: 29, gas: '25b', toilet: 34 };
