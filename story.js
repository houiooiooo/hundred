/* 限動直式圖（1080×1920）改成在手機上現做（2026-12-24 預覽，主編要先在 iPhone 上試）。
   按鈕上的 data-story 寫著要畫什麼；打開頁面時先畫好放在記憶體，按限動鍵時直接交給分享選單。
   iPhone 要求分享選單在按下的當下叫出，所以不能等按了才開始畫。
   畫法照 tools/build_og.py 的 render_story（百千報）與 tools/build_works.py 的 render_story（作品），位置、字級、顏色相同。
   百千報的中文字向 Google 字型只拿這張圖用到的字（約 10 KB）；拿不到時改用手機自己的字，圖照樣做得出來。 */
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
  function wrapWords(ctx, s, maxw) {
    var toks = s.match(/[A-Za-z0-9'’&.\-]+|\s+|[\s\S]/gu) || [];
    var lines = [], cur = '';
    var w = function (t) { return ctx.measureText(t).width; };
    var rstripP = function (t) { var k = t.length; while (k && PUNCT.indexOf(t[k - 1]) >= 0) k--; return t.slice(0, k); };
    toks.forEach(function (t) {
      if (w(cur + t) <= maxw || !cur.trim()) cur += t;
      else if (!t.trim()) { lines.push(cur.replace(/\s+$/, '')); cur = ''; }
      else if (t.length === 1 && PUNCT.indexOf(t) >= 0) cur += t;
      else { lines.push(cur.replace(/\s+$/, '')); cur = t; }
      while (w(rstripP(cur)) > maxw && cur.length > 1) {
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
      if (pic && o.cover) {
        var w = pic.naturalWidth, h = pic.naturalHeight;
        if (h > 740) { var s = Math.min((SW - 280) / w, 740 / h); w = Math.round(w * s); h = Math.round(h * s); }
        var x = Math.floor((SW - w) / 2);
        ctx.save(); roundRect(ctx, x, 220, w, h, 24); ctx.clip(); ctx.drawImage(pic, x, 220, w, h); ctx.restore();
      } else if (pic) {
        var bw = 800, bh = 700, s2 = Math.min(1, bw / pic.naturalWidth, bh / pic.naturalHeight);
        var aw = Math.round(pic.naturalWidth * s2), ah = Math.round(pic.naturalHeight * s2);
        var t = document.createElement('canvas'); t.width = aw; t.height = ah;
        var tc = t.getContext('2d'); tc.imageSmoothingQuality = 'high';
        tc.drawImage(pic, 0, 0, aw, ah);
        tc.globalCompositeOperation = 'source-in'; tc.fillStyle = CREAM; tc.fillRect(0, 0, aw, ah);  // 畫是透明底的線，染成米白
        ctx.drawImage(t, 140 + Math.floor((bw - aw) / 2), 230 + Math.floor((bh - ah) / 2));
      }
      var L = 110, R = SW - 110;
      var brand = '900 60px ' + F, en = '400 32px ' + F, small = '400 38px ' + F, col = '600 38px ' + F;
      text(ctx, '百 千 報', L, 1020, brand, SEAL_D);
      ctx.font = brand; var bwid = ctx.measureText('百 千 報').width;
      text(ctx, 'The Hundred', L + bwid + 24, 1044, en, CREAM3);
      text(ctx, o.col, L, 1120, col, SEAL_D);
      ctx.font = col; var cw = ctx.measureText(o.col).width;
      if (o.head) text(ctx, o.head, L + cw + 22, 1120, small, CREAM2);
      var size, lines, sizes = [76, 68, 62, 56, 50, 44];
      for (var i = 0; i < sizes.length; i++) {
        size = sizes[i]; ctx.font = '600 ' + size + 'px ' + F;
        lines = wrapWords(ctx, o.title || '', R - L);
        if (lines.length <= 5 && lines[lines.length - 1].trim().length > 1) break;
      }
      var lh = Math.floor(size * 1.45);
      lines.forEach(function (ln, k) { text(ctx, ln, L, 1230 + k * lh, '600 ' + size + 'px ' + F, CREAM); });
      text(ctx, '侯百千 主編', L, 1230 + lines.length * lh + 40, small, CREAM3);
      return c;
    });
  }

  // 作品：米白底，畫（或並排幾張）置中，下面編號與「百 Hundred」，字距拉開
  function work(o) {
    var PAPER = 'rgb(245,242,237)', INK = 'rgb(26,26,26)', GREY = 'rgb(122,117,111)';
    var F = '"Noto Serif TC",' + FALLBACK;
    var fonts = Promise.all(['400 70px ' + F, '400 34px ' + F].map(function (f) { return document.fonts.load(f, o.label + '百 Hundred'); })).catch(function () {});
    return Promise.all([timeout(fonts, 5000).catch(function () {}), Promise.all(o.imgs.map(img))]).then(function (r) {
      var ims = r[1];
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
      function spaced(s, cx, yy, font, color, track) {
        ctx.font = font;
        var chars = Array.from(s), tw = chars.reduce(function (a, ch) { return a + ctx.measureText(ch).width; }, 0) + track * (chars.length - 1);
        var xx = cx - tw / 2;
        chars.forEach(function (ch) { text(ctx, ch, xx, yy, font, color); ctx.font = font; xx += ctx.measureText(ch).width + track; });
      }
      spaced(o.label, 540, 1450, '400 70px ' + F, INK, 8);
      spaced('百 Hundred', 540, 1560, '400 34px ' + F, GREY, 5);
      return c;
    });
  }

  window.hundredStoryBlob = function (spec) {
    var key = JSON.stringify(spec);
    if (!made[key]) {
      made[key] = (spec.k === 'work' ? work(spec) : news(spec)).then(function (c) {
        return new Promise(function (ok, no) { c.toBlob(function (b) { b ? ok(b) : no(new Error('toBlob')); }, 'image/jpeg', 0.84); });
      });
    }
    return made[key];
  };
})();
