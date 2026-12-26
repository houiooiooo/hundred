// 只做一件事：從他寫的字裡認出寫了單位的金額、熱量和健身的那一行，算給他看。不分類、不拆、不改原文；是日記、創作還是紀錄，由收到的 Claude 或 GPT 判斷。
{
  const CN = { 半: .5, 一: 1, 二: 2, 兩: 2, 三: 3, 四: 4, 五: 5, 六: 6, 七: 7, 八: 8, 九: 9, 十: 10 }, num = s => CN[s] ?? +s;
  const U = '顆|個|根|杯|瓶|罐|片|碗|份|盒|包|條|塊|隻|支|串|粒|球|匙|盤|張|貫|組|下|次|趟|頁|期|章|篇|段|行|字|幅|首|件|雙|本|集|人|位|樓|號|點|分|秒|小時|分鐘|天|日|週|周|月|年|歲|度|公里|公尺|公分|公升|公斤|公克|克|倍|成|折|格|步|圈|場|班|台|輛|坪|層|排|歳|kg|km|cm|mm|ml|cc|l|g|k|gb|mb|%|％|am|pm|x|×|\\*';
  const isU = new RegExp('^\\s*(' + U + ')', 'i'), Q = '[半一二兩三四五六七八九十]|\\d+(?:\\.\\d+)?', FU = '顆|個|根|杯|瓶|罐|片|碗|份|盒|包|條|塊|隻|支|串|粒|球|匙|盤|貫|大杯|小杯|大碗|小碗';
  const flat = s => s.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[✕✖╳]/g, '×').replace(/　/g, ' ');
  const names = FOOD.flatMap(f => f.n.map(n => [n.toLowerCase(), f])).sort((a, b) => b[0].length - a[0].length);
  const NOTFOOD = /咖啡(店|廳|館|機|豆|色)|麵包(店|車)|蛋糕店|飯店|餅乾盒|巧克力色|火鍋店|牛排館|早餐店|便當店|飲料店|水果刀|蛋黃色/g;
  const GIVE = /給(丸丸|狗|貓|客人|朋友|同事|別人|他|她|媽|爸)|餵|丸丸(吃|的)|請客人|飼料|罐頭/, MEAL = /早餐|早午餐|午餐|晚餐|宵夜|消夜|點心|下午茶|吃了|喝了|便當/;
  const INCOME = /收入|入帳|進帳|薪水|薪資|工資|日薪|領(錢|薪|到)|尾款|收(到|了)?(訂金|現金|款)|退款|稿費|講師費|中獎/, PAY = /付|繳|買|還(款|了|他|她|錢)|刷卡/;
  const EXN = '器械胸推|機械式胸推|機械胸推|啞鈴平胸推|平胸推|上胸推|胸推|上斜臥推|下斜臥推|啞鈴臥推|臥推|平推|肩推|軍事推舉|推舉|側平舉|前平舉|反向飛鳥|飛鳥|夾胸|蝴蝶機|雙槓|伏地挺身|三頭肌?下壓|三頭|引體向上|引體|滑輪下拉|下拉|划船|硬舉|二頭彎舉|槌式彎舉|腿彎舉|彎舉|面拉|聳肩|深蹲|腿推|推蹬|腿部伸展|腿伸屈|腿屈伸|腿後勾|髖內收|髖外展|臀推|後踢|弓箭步|分腿蹲|提踵|捲腹|仰臥起坐|棒式|壺鈴|早安運動';
  const EX = new RegExp(EXN), BW = /引體|伏地挺身|雙槓|捲腹|仰臥起坐|棒式/, CARDIO = /跑步|慢跑|跑步機|飛輪|滑步機|游泳|健走|登山機|樓梯機/, BODY = /體重|體脂|骨骼肌|inbody/i;
  // 花費只認寫了單位的數字：120 元、120 塊、$120、NT$120（主編 2026-12-26「除非我特別說幾元不然不要計算」）。塊也是份量，十以上才當錢。其他數字（36.15、10k15下、45）不算錢
  const YUAN = /^\s*(元(?![素件氣])|圓(?![形盤圈弧])|塊錢|塊(?=$|[\s,，、。．.;；+＋)）]))/, isCash = (nt, before, after, v) => nt ? !(/^n/i.test(nt) && /[a-z]$/i.test(before)) : YUAN.test(after) ? v >= 10 || !/^\s*塊(?!錢)/.test(after) : v >= 10 && /^\s*塊/.test(after);
  function money(s) { // 回傳 { amt, num, kcal, prot, name }；num 是有沒有看起來像價錢的數字（沒寫單位的也算），只拿來判斷這行是不是紀錄；name 是拿掉數字之後的字，拿去認食物
    let amt = null, total = null, num = false, kcal = null, prot = null; const cut = [], long = s.length > 60;
    for (const m of s.matchAll(/(NT[$＄]?|[$＄])?\s*([+＋])?\s*(\d[\d,]*(?:\.\d+)?)/gi)) {
      const i = m.index + m[0].length, a = s.slice(i), b = s.slice(0, m.index + m[0].length - m[3].length), v = +m[3].replace(/,/g, ''); let r;
      const from = m.index + m[0].match(/^\s*/)[0].length;
      if (r = a.match(/^\s*(大卡|千卡|kcal|cal\b|卡(?!片|住|通|車|拉))/i)) { kcal = (kcal || 0) + v; cut.push([from, i + r[0].length]); continue; }
      if (r = b.match(/蛋白質?\s*$/)) { prot = (prot || 0) + v; const g = a.match(/^\s*(克|g)/i); cut.push([from - r[0].length, i + (g ? g[0].length : 0)]); continue; }
      if (r = a.match(/^\s*(克|g)\s*(的)?蛋白質?/i)) { prot = (prot || 0) + v; cut.push([from, i + r[0].length]); continue; }
      const cash = isCash(m[1], s.slice(0, m.index), a, v), e = m[1] ? [''] : a.match(YUAN) || cash && a.match(/^\s*塊/);
      if (!e) {
        if (/[:：\/\-~–.a-z×*]$/i.test(b) || /^[:：\/\-~–]\s*\d/.test(a) || isU.test(a) || /^[^\s,，、。;；+＋)）]/.test(a) || long || !/\D/.test(s.replace(/[\d\s,.]/g, 'x').replace(/x/g, ''))) { if (!/^[\s\d,.+＋$]+$/.test(s)) continue; }
        if (v < 1 || /(里程|電話|編號|統編|第|密碼|序號|溫度|血壓|心跳)\s*$/.test(b)) continue;
      }
      num = true; if (cash) { if (/(共|總共|合計|總計|實付)\s*$/.test(s.slice(0, m.index))) total = v; else amt = (amt || 0) + v; }
      cut.push([from, i + (e ? e[0].length : 0)]);
    }
    let name = s; for (const [a, b] of cut.sort((x, y) => y[0] - x[0])) name = name.slice(0, a) + ' ' + name.slice(b);
    name = name.replace(/^\s*(共|總共|合計|總計|實付)\s+/, '').replace(/\s*(共|總共|合計|總計|實付)\s*(?=$|[,，、。])/g, ' ').replace(/[(（]\s*[)）]/g, ' ').replace(/\s+([,，、。])/g, '$1').replace(/([,，、]){2,}/g, '$1').replace(/\s{2,}/g, ' ').replace(/^[\s,，、+＋]+|[\s,，、+＋]+$/g, '');
    return { amt: total ?? amt, num, kcal, prot, name };
  }
  function foods(s) {
    let t = s.toLowerCase().replace(NOTFOOD, m => '□'.repeat(m.length)); const hit = [], used = new Uint8Array(t.length);
    for (const [n, f] of names) for (let i; (i = t.indexOf(n)) >= 0;) { hit.push([i, i + n.length, f, n]); t = t.slice(0, i) + '■'.repeat(n.length) + t.slice(i + n.length); }
    hit.sort((a, b) => a[0] - b[0]); let k = 0, p = 0; const got = [], src = s.toLowerCase();
    for (const [a, b, f, n] of hit) {
      let q = null, r = src.slice(0, a).match(new RegExp(`(${Q})\\s*(${FU})\\s*的?\\s*$`)); const free = (x, y) => { for (let i = x; i < y; i++) if (used[i]) return false; return true; }, take = (x, y) => used.fill(1, x, y);
      if (r && free(a - r[0].length, a)) { q = num(r[1]); take(a - r[0].length, a); }
      else if ((r = src.slice(b).match(new RegExp(`^\\s*[（(]?\\s*(?:[×x*]\\s*(${Q})|(${Q})\\s*(?:${FU}))`))) && free(b, b + r[0].length)) { q = num(r[1] ?? r[2]); take(b, b + r[0].length); }
      if (f.q && q == null) continue;
      if (f.ml && (r = src.slice(b).match(/^[^、，,+＋]{0,8}?(\d{3,4})\s*(ml|cc|毫升)/))) q = (q || 1) * r[1] / f.ml;
      k += f.k * (q ?? 1); p += f.p * (q ?? 1); got.push(n);
    }
    return got.length ? { kcal: Math.round(k), prot: Math.round(p * 10) / 10, got } : null;
  }
  function gym(s) { // 臥推 60 8 8 8／臥推 60kg×8/8/8／臥推 60 8下 3組／引體 8 7 6；前面不是數字的都當動作名稱
    const m = s.match(/(^|[^a-z\-\d.])(\d)/i); if (!m) return null; const at = m.index + m[1].length, ex = s.slice(0, at).replace(/[\s,，、:：×x*]+$/i, '').trim(); if (!EX.test(ex)) return null;
    const bw = BW.test(ex), sets = []; let w0 = null;
    for (let g of s.slice(at).split(/[,，、;；\n]|\s(?=\d+(?:\.\d+)?\s*(?:kg|公斤))/i)) {
      g = g.replace(/公斤/g, 'kg').replace(/（.*?）|\(.*?\)/g, ' '); if (!/\d/.test(g)) continue; let w = null, reps = [], n = 0, r;
      if (r = g.match(/(\d+(?:\.\d+)?)\s*kg/i)) { w = +r[1]; g = g.replace(r[0], ' '); }
      if (r = g.match(/(\d+)\s*組/)) { n = +r[1]; g = g.replace(r[0], ' '); }
      if (r = g.match(/^\s*(\d+(?:\.\d+)?)\s*[×x*]\s*(\d+)\s*[×x*]\s*(\d+)\s*$/i)) { w ??= +r[1]; reps = Array(Math.min(+r[3], 30)).fill(+r[2]); }
      else if (r = g.match(/^\s*[×x*]?\s*(\d+)\s*[×x*]\s*(\d+)\s*$/i) && (w != null || bw) ? g.match(/(\d+)\s*[×x*]\s*(\d+)/i) : null) reps = Array(Math.min(+r[2], 30)).fill(+r[1]);
      else { const v = [...g.matchAll(/\d+(?:\.\d+)?/g)].map(x => +x[0]); if (w == null && !bw && !(w0 != null && v.length === 1 && /下|次/.test(g))) w = v.shift() ?? null; reps = v; if (n && reps.length === 1) reps = Array(Math.min(n, 30)).fill(reps[0]); }
      if (w == null && !bw) w = w0; w0 = w; if (reps.length) for (const x of reps) sets.push({ w, r: x }); else if (w != null) sets.push({ w, r: null });
    }
    return sets.length ? { ex, sets } : null;
  }
  self.plain = s => flat(s).toLowerCase().replace(/[\s,，、。]+/g, '');
  // 整頁只有一行、開頭打了 14:30 或「昨天 19:20」，那一頁就用那個時間。回傳 [幾天前, 時, 分]
  self.clockOf = raw => { const m = flat(raw).match(/^\s*(昨天|昨晚|前天|今天)?\s*(\d{1,2})[:：](\d{2})(?!\s*[-–~～:：到至]|\d)/); if (!m || /\n/.test(raw.trim()) || +m[2] > 23 || +m[3] > 59) return null; return [{ 昨天: 1, 昨晚: 1, 前天: 2 }[m[1]] || 0, +m[2] + (m[1] === '昨晚' && +m[2] < 12 ? 12 : 0), +m[3]]; };
  // 「計時 散步」「散步 計時」是開始計時；計時中只打「結束」就停
  self.timerOf = s => { const m = s.match(/^\s*(?:開始)?計時[\s:：,，]*(?=\S)/) || s.match(/[\s,，]*(?:開始)?計時\s*$/); return !m || /\n/.test(s) ? null : (s.slice(0, m.index) + s.slice(m.index + m[0].length)).trim() || '計時'; };
  self.stopWord = s => /^\s*(計時)?(結束|停止|停)(計時)?[。.]?\s*$/.test(s);
  const read = s => { // 一行：{ log 是不是紀錄, eat, amt, io, kcal, prot, est }
    const o = { log: false, eat: false, amt: null, io: 'out', kcal: null, prot: null, est: false }, m = money(s), earn = INCOME.test(s) && !PAY.test(s); o.amt = m.amt; if (m.amt != null && (earn || /(^|\s)[+＋]\s*((NT)?[$＄]\s*\d|\d[\d,.]*\s*[元圓塊])/i.test(s))) o.io = 'in';
    if (BODY.test(s) && /\d/.test(s) || gym(s) || CARDIO.test(s) && /\d/.test(s) && !/元|塊/.test(s)) return { ...o, log: true };
    const give = GIVE.test(s), f = give ? null : foods(m.name); Object.assign(o, { kcal: m.kcal, prot: m.prot, log: m.num || m.kcal != null }); if (f && m.kcal == null) { o.kcal = f.kcal; o.prot ??= f.prot; o.est = true; } o.eat = !give && !!(f || m.kcal != null || MEAL.test(s));
    if (m.num && (/(^|\s)[+＋]\s*\d/.test(s) || earn)) { o.kcal = o.prot = null; o.eat = false; } return o;
  };
  // 一頁：短的行裡有錢、組數、體重，或每行都是吃的，才算數字；文章、日記、詩不算
  self.tally = text => {
    const L = flat(text).split('\n').map(x => x.trim()).filter(Boolean), P = L.filter(x => x.length <= 40).map(read), n = { out: 0, in: 0, kcal: null, prot: 0, est: false }; if (!P.some(p => p.log) && !(P.length && P.length === L.length && P.every(p => p.eat))) return n;
    for (const p of P) { n[p.io] += p.amt || 0; if (p.kcal != null) { n.kcal = (n.kcal || 0) + p.kcal; n.prot += p.prot || 0; n.est ||= p.est; } } n.prot = Math.round(n.prot * 10) / 10; return n;
  };
  self.lastGym = text => { const L = text.split('\n'); for (let i = L.length - 1; i >= 0; i--) { const g = L[i].length < 160 && gym(flat(L[i]).trim()); if (g) return { i, ...g }; } return null; };
}
