/* 限動直式圖（1080×1920）在手機上現做，網站不再存限動圖檔（主編 2026-12-24 看過預覽後說「照這樣改」）。
   按鈕上的 data-story 寫著要畫什麼；打開頁面時先畫好放在記憶體，按限動鍵時直接交給分享選單。
   iPhone 要求分享選單在按下的當下叫出，所以不能等按了才開始畫。
   畫法跟原本 Python 產圖一樣（位置、字級、顏色相同）：百千報照 tools/build_og.py 的 render_story，
   作品照 tools/build_works.py 的 render_story 與 render_works_cover，文字作品照 tools/build_writing.py 的 render。
   字向 Google 字型只拿這張圖用到的字（約 10 KB），改名成 HundredStory 不影響頁面本身；拿不到時改用手機自己的字，圖照樣做得出來。
   data-story 裡的圖片路徑都是相對於那一頁。 */
(function () {
  var SW = 1080, SH = 1920;
  var FAMILY = 'HundredStory';
  var FALLBACK = '"Noto Serif TC","Songti TC","PMingLiU",serif';
  var made = {};

  function img(src) {
    return new Promise(function (ok, no) {
      var i = new Image();
      i.crossOrigin = 'anonymous';  // 圖從別的網域來（例如預覽網址）也能把畫好的圖交出去
      i.decoding = 'async';
      i.onload = function () { ok(i); };
      i.onerror = function () { no(new Error('img ' + src)); };
      i.src = src;
    });
  }

  function timeout(p, ms) {
    return Promise.race([p, new Promise(function (_, no) { setTimeout(function () { no(new Error('timeout')); }, ms); })]);
  }

  // 向 Google 字型拿這張圖用到的字，改名成 HundredStory，不影響頁面本身的字
  var fontReq = {};
  function webfont(text, weights) {
    var chars = Array.from(new Set(Array.from(text.replace(/\s/g, '')))).join('');
    var key = chars + '|' + weights.join(';');
    if (fontReq[key]) return fontReq[key];
    var url = 'https://fonts.googleapis.com/css2?family=Noto+Serif+TC:wght@' + weights.join(';') + '&text=' + encodeURIComponent(chars);
    fontReq[key] = timeout(fetch(url).then(function (r) { if (!r.ok) throw 0; return r.text(); }).then(function (css) {
      var s = document.createElement('style');
      s.textContent = css.replace(/font-family:\s*'Noto Serif TC'/g, "font-family:'" + FAMILY + "'");
      document.head.appendChild(s);
      return Promise.all(weights.map(function (w) { return document.fonts.load(w + ' 40px ' + FAMILY, chars); }));
    }).then(function (r) {
      if (!r.every(function (a) { return a && a.length; })) throw 0;
      return "'" + FAMILY + "'," + FALLBACK;
    }), 6000).catch(function () { return FALLBACK; });
    return fontReq[key];
  }

  // PIL 的 d.text((x, y)) 是以字的上緣（ascender）對齊 y；canvas 改用基線，所以往下推一個 ascender
  function text(ctx, s, x, y, font, color) {
    ctx.font = font;
    ctx.fillStyle = color;
    ctx.textBaseline = 'alphabetic';
    var m = ctx.measureText(s || '百');
    var asc = m.fontBoundingBoxAscent || m.actualBoundingBoxAscent || parseFloat(font) * 1.15;
    ctx.fillText(s, x, y + asc);
  }

  // 跟 build_og.py wrap_words 一樣：逐字換行，英文單字與數字不拆，行尾標點可以超出一點
  var PUNCT = '，。、：；！？」』）》〉…—,.';
  function wrapWords(ctx, s, maxw, simple) {
    var toks = s.match(/[A-Za-z0-9'’&.\-]+|\s+|[\s\S]/gu) || [];
    var lines = [], cur = '';
    var w = function (t) { return ctx.measureText(t).width; };
    var rstripP = function (t) { var k = t.length; while (k && PUNCT.indexOf(t[k - 1]) >= 0) k--; return t.slice(0, k); };
    toks.forEach(function (t) {
      if (w(cur + t) <= maxw || !cur.trim()) cur += t;
      else if (!t.trim()) { lines.push(cur.replace(/\s+$/, '')); cur = ''; }
      else if (t.length === 1 && PUNCT.indexOf(t) >= 0) cur += t;
      else { lines.push(cur.replace(/\s+$/, '')); cur = t; }
      while (!simple && w(rstripP(cur)) > maxw && cur.length > 1) {
        var k = cur.length;
        while (k > 1 && w(cur.slice(0, k)) > maxw) k--;
        lines.push(cur.slice(0, k)); cur = cur.slice(k);
      }
    });
    if (cur.trim()) lines.push(cur.trim());
    return lines;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y); ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }

  // 百千報：上半當期的畫（或這期的封面照），下半報頭、欄名・期數、篇名
  function news(o) {
    var DARK = '#121110', CREAM = '#ebe6dc', CREAM2 = '#b3ac9f', CREAM3 = '#7a7469', SEAL_D = '#d0574a';
    var all = '百 千 報The Hundred侯百千 主編' + o.col + (o.head || '') + o.title;
    return Promise.all([webfont(all, [400, 600, 900]), o.cover ? img(o.cover) : o.art ? img(o.art) : null]).then(function (r) {
      var F = r[0], pic = r[1];
      var c = document.createElement('canvas'); c.width = SW; c.height = SH;
      var ctx = c.getContext('2d');
      ctx.fillStyle = DARK; ctx.fillRect(0, 0, SW, SH);
      ctx.imageSmoothingQuality = 'high';
      var L = 110, R = SW - 110;
      // 大字只印標題（主編 2026-12-24）。一行放得下就用大字，兩行以內用次大字；整塊再往下移一點，下面不會空一大塊
      var size, lines, sizes = [[120, 1], [96, 2], [94, 1], [84, 2], [76, 5], [68, 5], [62, 5], [56, 5], [50, 5], [44, 99]];
      for (var i = 0; i < sizes.length; i++) {
        size = sizes[i][0]; ctx.font = '600 ' + size + 'px ' + F;
        lines = wrapWords(ctx, o.title || '', R - L);
        if (lines.length <= sizes[i][1] && lines[lines.length - 1].trim().length > 1) break;
      }
      var lh = Math.floor(size * 1.45);
      var dy = Math.max(0, Math.min(100, Math.floor((SH - 220 - (1230 + lines.length * lh + 90)) / 2)));
      if (pic && o.cover) {
        var w = pic.naturalWidth, h = pic.naturalHeight;
        if (h > 740) { var s = Math.min((SW - 280) / w, 740 / h); w = Math.round(w * s); h = Math.round(h * s); }
        var x = Math.floor((SW - w) / 2);
        ctx.save(); roundRect(ctx, x, 220 + dy, w, h, 24); ctx.clip(); ctx.drawImage(pic, x, 220 + dy, w, h); ctx.restore();
      } else if (pic) {
        var bw = 800, bh = 700, s2 = Math.min(1, bw / pic.naturalWidth, bh / pic.naturalHeight);
        var aw = Math.round(pic.naturalWidth * s2), ah = Math.round(pic.naturalHeight * s2);
        var t = document.createElement('canvas'); t.width = aw; t.height = ah;
        var tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high';
        tc.drawImage(pic, 0, 0, aw, ah);
        tc.globalCompositeOperation = 'source-in'; tc.fillStyle = CREAM; tc.fillRect(0, 0, aw, ah);  // 畫是透明底的線，染成米白
        ctx.drawImage(t, 140 + Math.floor((bw - aw) / 2), 230 + dy + Math.floor((bh - ah) / 2));
      }
      var brand = '900 60px ' + F, en = '400 32px ' + F, small = '400 38px ' + F, col = '600 38px ' + F;
      text(ctx, '百 千 報', L, 1020 + dy, brand, SEAL_D);
      ctx.font = brand; var bwid = ctx.measureText('百 千 報').width;
      text(ctx, 'The Hundred', L + bwid + 24, 1044 + dy, en, CREAM3);
      text(ctx, o.col, L, 1120 + dy, col, SEAL_D);
      ctx.font = col; var cw = ctx.measureText(o.col).width;
      if (o.head) text(ctx, o.head, L + cw + 22, 1120 + dy, small, CREAM2);
      lines.forEach(function (ln, k) { text(ctx, ln, L, 1230 + dy + k * lh, '600 ' + size + 'px ' + F, CREAM); });
      text(ctx, '侯百千 主編', L, 1230 + dy + lines.length * lh + 40, small, CREAM3);
      return c;
    });
  }

  // 跟 build_works.py 的 spaced(anchor_center=True) 一樣：一個字一個字排、字距拉開、整行置中
  function spaced(ctx, s, cx, yy, font, color, track) {
    ctx.font = font;
    var chars = Array.from(s), tw = chars.reduce(function (a, ch) { return a + ctx.measureText(ch).width; }, 0) + track * (chars.length - 1);
    var xx = cx - tw / 2;
    chars.forEach(function (ch) { text(ctx, ch, xx, yy, font, color); ctx.font = font; xx += ctx.measureText(ch).width + track; });
  }

  // 等比放大到蓋滿 box 再置中裁切（build_works.py 的 square、build_writing.py 的 paste_cover）
  function cover(ctx, im, x0, y0, bw, bh) {
    var r = Math.max(bw / im.naturalWidth, bh / im.naturalHeight);
    var w = im.naturalWidth * r, h = im.naturalHeight * r;
    ctx.save(); ctx.beginPath(); ctx.rect(x0, y0, bw, bh); ctx.clip();
    ctx.drawImage(im, x0 - (w - bw) / 2, y0 - (h - bh) / 2, w, h); ctx.restore();
  }

  // 作品頁本身的限動圖：上面九宮格，下面「作品」（build_works.py render_works_cover 直式）
  function grid(o) {
    var PAPER = 'rgb(245,242,237)', INK = 'rgb(26,26,26)', GREY = 'rgb(122,117,111)';
    return Promise.all([webfont('作品Works · 百 Hundred', [400]), Promise.all(o.imgs.map(img))]).then(function (r) {
      var F = r[0], ims = r[1];
      var c = document.createElement('canvas'); c.width = SW; c.height = SH;
      var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, SW, SH);
      var sz = 296, g = 6, x0 = 90, y0 = 240;
      ims.slice(0, 9).forEach(function (im, i) { cover(ctx, im, x0 + (i % 3) * (sz + g), y0 + Math.floor(i / 3) * (sz + g), sz, sz); });
      spaced(ctx, '作品', SW / 2, 1290, '400 86px ' + F, INK, 24);
      spaced(ctx, 'Works · 百 Hundred', SW / 2, 1430, '400 36px ' + F, GREY, 5);
      return c;
    });
  }

  // 文字作品（build_writing.py render 直式）：米白底，有圖就放上半，下面「百 Hundred」、合集名、篇名、作者與日期
  function writing(o) {
    var PAPER = 'rgb(245,242,237)', INK = 'rgb(26,26,26)', GREY = 'rgb(122,117,111)', LIGHT = 'rgb(212,208,203)';
    var line = '侯百千　' + o.date;
    return Promise.all([webfont('百 Hundred' + o.where + o.title + line, [400]), o.pic ? img(o.pic).catch(function () { return null; }) : null]).then(function (r) {
      var F = r[0], pic = r[1];
      var c = document.createElement('canvas'); c.width = SW; c.height = SH;
      var ctx = c.getContext('2d'); ctx.imageSmoothingQuality = 'high';
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, SW, SH);
      var L = 110, R = SW - 110, y0 = 560;
      if (pic) { cover(ctx, pic, 110, 200, SW - 220, 780); y0 = 1060; }
      text(ctx, '百 Hundred', L, y0, '400 44px ' + F, INK);
      text(ctx, o.where, L, y0 + 90, '400 38px ' + F, GREY);
      var size, lines, sizes = [84, 76, 68, 60, 52];
      for (var i = 0; i < sizes.length; i++) {
        size = sizes[i]; ctx.font = '400 ' + size + 'px ' + F;
        lines = wrapWords(ctx, o.title || '', R - L, true);
        if (lines.length <= 5 && (lines.length === 1 || lines[lines.length - 1].trim().length > 1)) break;
      }
      var lh = Math.floor(size * 1.5), ty = y0 + 230;
      lines.forEach(function (ln, k) { text(ctx, ln, L, ty + k * lh, '400 ' + size + 'px ' + F, INK); });
      var yy = ty + lines.length * lh + 50;
      ctx.strokeStyle = LIGHT; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(L, yy); ctx.lineTo(L + 80, yy); ctx.stroke();
      text(ctx, line, L, yy + 40, '400 38px ' + F, GREY);
      return c;
    });
  }

  // 作品：米白底，畫（或並排幾張）置中，下面編號與「百 Hundred」，字距拉開
  function work(o) {
    var PAPER = 'rgb(245,242,237)', INK = 'rgb(26,26,26)', GREY = 'rgb(122,117,111)';
    return Promise.all([webfont(o.label + '百 Hundred', [400]), Promise.all(o.imgs.map(img))]).then(function (r) {
      var F = r[0], ims = r[1];
      var c = document.createElement('canvas'); c.width = SW; c.height = SH;
      var ctx = c.getContext('2d');
      ctx.fillStyle = PAPER; ctx.fillRect(0, 0, SW, SH);
      ctx.imageSmoothingQuality = 'high';
      var x0 = 90, y0 = 180, x1 = 990, y1 = 1380, gap = 24, bw = x1 - x0, bh = y1 - y0;
      var ratio = ims.reduce(function (a, im) { return a + im.naturalWidth / im.naturalHeight; }, 0);
      var h = Math.min(bh, (bw - gap * (ims.length - 1)) / ratio);
      var ws = ims.map(function (im) { return Math.round(h * im.naturalWidth / im.naturalHeight); });
      h = Math.round(h);
      var x = x0 + Math.floor((bw - ws.reduce(function (a, b) { return a + b; }, 0) - gap * (ims.length - 1)) / 2), y = y0 + Math.floor((bh - h) / 2);
      ims.forEach(function (im, i) { ctx.drawImage(im, x, y, ws[i], h); x += ws[i] + gap; });
      spaced(ctx, o.label, 540, 1450, '400 70px ' + F, INK, 8);
      spaced(ctx, '百 Hundred', 540, 1560, '400 34px ' + F, GREY, 5);
      return c;
    });
  }

  window.hundredStoryBlob = function (spec) {
    var key = JSON.stringify(spec);
    if (!made[key]) {
      made[key] = ({ work: work, grid: grid, writing: writing }[spec.k] || news)(spec).then(function (c) {
        return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error('toBlob')); }, 'image/jpeg', 0.84); });
      });
    }
    return made[key];
  };
})();
