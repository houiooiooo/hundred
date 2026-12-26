// 認得三種字：開頭的時間、計時、健身的那一行（給「再一組」用）。不算錢、不算大卡、不統計（主編 2026-12-26「金額整個拿掉好了」「大卡蛋白質也拿掉」），是什麼由收到的 Claude 或 GPT 讀原文判斷。
{
  const flat = s => s.replace(/[０-９．]/g, c => String.fromCharCode(c.charCodeAt(0) - 65248)).replace(/[✕✖╳]/g, '×').replace(/　/g, ' ');
  const EXN = '器械胸推|機械式胸推|機械胸推|啞鈴平胸推|平胸推|上胸推|胸推|上斜臥推|下斜臥推|啞鈴臥推|臥推|平推|肩推|軍事推舉|推舉|側平舉|前平舉|反向飛鳥|飛鳥|夾胸|蝴蝶機|雙槓|伏地挺身|三頭肌?下壓|三頭|引體向上|引體|滑輪下拉|下拉|划船|硬舉|二頭彎舉|槌式彎舉|腿彎舉|彎舉|面拉|聳肩|深蹲|腿推|推蹬|腿部伸展|腿伸屈|腿屈伸|腿後勾|髖內收|髖外展|臀推|後踢|弓箭步|分腿蹲|提踵|捲腹|仰臥起坐|棒式|壺鈴|早安運動';
  const EX = new RegExp(EXN), BW = /引體|伏地挺身|雙槓|捲腹|仰臥起坐|棒式/;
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
  self.lastGym = text => { const L = text.split('\n'); for (let i = L.length - 1; i >= 0; i--) { const g = L[i].length < 160 && gym(flat(L[i]).trim()); if (g) return { i, ...g }; } return null; };
}
