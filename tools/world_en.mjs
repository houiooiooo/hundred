#!/usr/bin/env node
// 百千世界：哪些中文還沒有英文。加了新的字，推之前跑 node tools/world_en.mjs；沒有列出東西就是都有了。
// 做法：把 world/js 裡寫在引號中的中文找出來，照瀏覽器會切成的一段一段，用 world/js/en.js 查一遍。變動的地方（數字、名字）先用 7 和 Ann 代替。
import fs from 'fs'; import path from 'path'; import vm from 'vm'; import { fileURLToPath } from 'url';
const R = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..'), W = R + '/world/', CJ = /[\u3400-\u9fff]/, H = '\u0001';
let E; vm.runInNewContext(fs.readFileSync(W + 'js/en.js', 'utf8'), { bwLang: { en: o => { E = o; } } });
// 不會出現在畫面上、或刻意留中文的
const SKIP = { 'zoo-cards.js': '動物小卡，英文在 zoo-cards-en.js', 'zoo-cards-en.js': '那就是英文', 'fog.js': '讀取畫面的倒數自己有中英', 'land-cat.js': '貓的毛色，程式用的代號', 'land-cast.js': '毛色代號', 'land-scenes.js': '島上招牌是書裡的篇名', 'land-more.js': '島上的路牌', 'land-dream.js': '島上的招牌', 'land-wild.js': '店招牌', 'land-demon.js': '招牌', 'land-poem.js': '招牌', 'land-toys.js': '招牌', 'land-prose.js': '招牌', 'creature-skin.js': '', 'soft.js': '', 'letter.js': '自己有中英兩份', 'en.js': '', 'lang.js': '' };
const OK = new Set(['日一二三四五六', '東南西北', '火土風水', '百千報夜刊', '第期', '百', '台北', '有間鎖店豆腐乳之戀故障便利商店', '初', '酸屋記', '腦內的聲音01', '關於一齣叫做《初》的戲再次演出', '信', '署名', '回信方式', '來自',
  // 拼在一起用的零件：整句的說法在 en.js 的 R 裡，單獨不會出現
  '七', '八', '九', '十', '十一', '十二', '期', '左', '右', '秒', '在', '的根', '的大地', '的資訊', '（逆位）', '權杖', '聖杯', '寶劍', '錢幣', '侍者', '騎士', '國王', '一期', '篇', '感受、關係、直覺', '思考、語言、判斷', '身體、金錢、日常',
  '白', '隻', // 動物世界：毛色代號；水獺的隻數自己有中英
  '切換成中文', '中', '沒有載到，再按一次', // 只有切換鈕用
  ...['喜歡 … 這個作品', 'I like …（喜歡這個作品）', '…圖：…', '…，…裡的…', '…元素…', '… 顆蛋', '… 顆光球', '…。換手機、換瀏覽器，用「打開檔案」就全部回來。', '。有幾顆光球找不到聲音', '這…沒有載到。'].map(x => x.replaceAll('…', H))]);
function strings(s) { // 找出所有引號裡的字；`${}` 換成 H，裡面的另外找
  const out = []; let i = 0, last = '';
  const quote = q => { let t = ''; i++; while (s[i] !== q) { if (s[i] === '\\') { t += s[i + 1] === 'n' ? '\n' : s[i + 1]; i += 2; } else t += s[i++]; } i++; return t; };
  const tpl = () => { let t = ''; i++; while (s[i] !== '`') { if (s[i] === '\\') { t += s[i + 1] === 'n' ? '\n' : s[i + 1]; i += 2; } else if (s[i] === '$' && s[i + 1] === '{') { i += 2; t += H; code('}'); i++; } else t += s[i++]; } i++; return t; };
  const code = end => { let dep = 0; while (i < s.length) { const c = s[i]; if (c === '/' && s[i + 1] === '/') { while (i < s.length && s[i] !== '\n') i++; } else if (c === '/' && s[i + 1] === '*') { i = s.indexOf('*/', i) + 2; } else if (c === "'" || c === '"') { out.push(quote(c)); last = 'x'; } else if (c === '`') { out.push(tpl()); last = 'x'; }
    else if (c === '/' && (!last || /[(,=:\[!&|?{};+\-*%~^<>]/.test(last) || /(?:return|typeof|case)\s*$/.test(s.slice(Math.max(0, i - 9), i)))) { i++; let cl = false; while (s[i] !== '/' || cl) { if (s[i] === '\\') i++; else if (s[i] === '[') cl = true; else if (s[i] === ']') cl = false; i++; } i++; last = 'x'; }
    else { if (c === end && !dep) return; if (c === '{') dep++; if (c === '}') dep--; if (!/\s/.test(c)) last = c; i++; } } }; code(); return out;
}
const segs = t => { if (/#version|gl_FragColor|uniform /.test(t)) return []; if (!/<[a-z/!]/i.test(t)) return [t]; const L = []; for (const m of t.matchAll(/(?:aria-label|alt|placeholder|title|content|label)="([^"]*)"/g)) L.push(m[1]); return L.concat(t.replace(/<(script|style)[\s\S]*?<\/\1>/g, '').replace(/<[^>]*>/g, '\u0002').replace(/^[^<>]*>|<[^<>]*$/g, '\u0002').split('\u0002')); };
const look = (t, S) => { if (S && Object.hasOwn(S, t)) return S[t]; if (Object.hasOwn(E.D, t)) return E.D[t]; for (const [re, f] of E.R) { const q = t.match(re); if (q) { const r = f(q, x => CJ.test(x) ? look(x, S) : x); if (r != null) return r; } } for (const a of ['　', '，', '、']) if (t.includes(a)) { const P = t.split(a).map(x => CJ.test(x) ? look(x.trim(), S) : x); if (P.every(x => x != null)) return P.join(' '); } return null; };
const amp = t => t.replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&nbsp;/g, ' ');
const has = t => { t = amp(t).trim(); if (!CJ.test(t) || OK.has(t)) return true; const V = t.includes(H) ? ['7', 'Ann', '', '7.5', '2026', '四', '火', '水星'].map(x => t.replaceAll(H, x).trim()) : [t]; return V.some(x => !CJ.test(x) || look(x) != null || E.S.some(q => look(x, q[1]) != null)); };
let bad = 0; const say = (f, L) => { L = [...new Set(L)].filter(t => !has(t)); if (L.length) { console.log(`\n${f}`); L.forEach(t => console.log('  ' + t.trim().replaceAll(H, '…').replaceAll('\n', '⏎'))); bad += L.length; } };
for (const f of fs.readdirSync(W + 'js').sort()) if (f.endsWith('.js') && !(f in SKIP)) { const s = fs.readFileSync(W + 'js/' + f, 'utf8'); if (f === 'tarot-data.js') { say(f, strings(s).flatMap(t => t.split('\n').flatMap(r => { const c = r.split('|'), big = c.length > 6; return c.length < 2 ? c : c.flatMap((x, i) => i === (big ? 3 : 1) ? [] : i === (big ? 5 : 2) ? x.split(' ') : [x]); }))); continue; } say(f, strings(s).flatMap(segs).flatMap(t => f === 'stars.js' && /^\S+( \S+){2,}$/.test(t) && !t.includes(H) ? t.split(' ') : [t])); }
for (const f of ['world/index.html', ...['try', 'dj', 'beast', 'draw', 'stars'].map(d => d + '/index.html')]) say(f, segs(fs.readFileSync(`${R}/${f}`, 'utf8').replace(/<!--[\s\S]*?-->|<script[\s\S]*?<\/script>|<meta (?:name="description"|property)[^>]*>/g, '')));
say('beast/off.js', strings(fs.readFileSync(R + '/beast/off.js', 'utf8')).flatMap(segs));
const J = f => JSON.parse(fs.readFileSync(W + f, 'utf8')), c = J('data/charlie.json'), g = J('globe/globe.json');
say('data/charlie.json', Object.values(c.parts)); say('data/dog.json', J('data/dog.json').log.map(q => q.x)); say('data/events.json', J('data/events.json').flatMap(q => [q.t, q.s])); say('globe/globe.json', Object.values(g).flatMap(q => typeof q === 'string' ? [q] : [q.say || '', q.by || '']));
console.log(bad ? `\n還有 ${bad} 處沒有英文` : '百千世界的英文都有了'); process.exit(bad ? 1 : 0);
