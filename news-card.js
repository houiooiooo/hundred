/* 百千NEWS（主編 2026-12-31「進首頁是不是要跳出一個百千NEWS」）：首頁和百千世界（world/）跳出的小卡，跟煙火一起，台北時間 2027-01-11 01:11 自己不再出現；放歌那一則 1/2 00:00 先拿掉。
   右上角 × 或點卡片外面就關，關掉後同一台裝置不再跳（localStorage「hundred-news」）。兩邊共用。先看用 ?news=1。
   整個拿掉：刪這個檔、index.html 和 world/index.html 各一行 script、img/news/。下次有新消息：改 ID、時間、ITEMS。 改了內容要把那兩行 script 後面的數字加一，不然剛看過的人會拿到舊的。 */
(function(){
  var ID = '2027-ny', FROM = Date.parse('2026-12-31T00:00:00+08:00'), TO = Date.parse('2027-01-11T01:11:00+08:00'), test = /[?&]news=1\b/.test(location.search), now = Date.now(), seen = null;
  // B：網站根目錄；IN：現在在百千世界裡
  var B = new URL('.', document.currentScript.src).href, IN = location.href.indexOf(B + 'world/') === 0, via = null;
  try { seen = localStorage.getItem('hundred-news'); via = sessionStorage.getItem('hundred-news-via'); if (IN) sessionStorage.removeItem('hundred-news-via'); } catch (e) {}
  if (IN && !test && (via || location.hash.length > 1 || self !== top)) return; // 從首頁小卡點進來的、網址指定要看哪裡的，不再跳一次
  if (!test && (now < FROM || now >= TO || seen === ID)) return;
  function L(zh, en){ return '<span data-l="zh">' + zh + '</span><span data-l="en">' + en + '</span>'; }
  var MAP = 'https://www.google.com/maps/search/?api=1&query=25.126875,121.487308';
  var ITEMS = [
    '<a class="hn-i" href="world/"><img src="img/news/2027-fire-s.webp" alt="" width="96" height="124"><div><h3>' + L('百千世界放煙火', 'Fireworks in Hundred World') + '</h3><p>' + L('放到 1/11 凌晨 1:11。<br>路上、書裡、動物世界都有。', 'Until 1:11 am, 11 January, Taipei time.<br>Over the road, the book and the animals.') + '</p></div></a>',
    '<div class="hn-i"><button type="button" class="hn-p"><img src="img/news/2027-poster-s.webp" alt="" width="96" height="124"></button><div><h3>' + L('元旦清晨，四系統跨年', 'New Year\'s dawn, four sound systems') + '</h3><p>' + L('1/1（五）', 'Fri 1 Jan') + '<br><a href="' + MAP + '" target="_blank" rel="noopener">' + L('關渡', 'Guandu') + '</a>' + L('，鋰烯惡魔舞台', ', Lithium Soundsystem stage') + '</p><small>DJ IOO 04:30<br>' + L('自由入場，隨心付費', 'Free entry, pay what you want') + '</small></div></div>',
    '<a class="hn-i" href="world/#hall"><img src="img/news/2027-art-s.webp" alt="" width="96" height="124"><div><h3>' + L('新作品上線', 'New work') + '</h3><p>' + L('隨機在美術館刊出。<br>這期作品依然是無題，開放詮釋。', 'Turns up at random in the museum.<br>Untitled again, open to interpretation.') + '</p></div></a>',
    '<a class="hn-i" href="recent.html"><img src="img/news/2027-recent-s.webp" alt="" width="96" height="124"><div><h3>' + L('近期作品回顧', 'Recent work') + '</h3><p>' + L('演出、刺青、畫作、文字。', 'Shows, tattoos, paintings, writing.') + '</p></div></a>'
  ];
  if (now >= Date.parse('2027-01-02T00:00:00+08:00')) ITEMS.splice(1, 1); // 放歌那一則，過了就不掛
  ITEMS = ITEMS.map(function(h){ return h.replace(/(src|href)="(?!https?:)/g, '$1="' + B); });
  var css = 'html[data-lang=zh] .hn [data-l=en],html[data-lang=en] .hn [data-l=zh]{display:none!important}.hn{position:fixed;right:24px;bottom:24px;z-index:900;width:384px;max-width:calc(100vw - 28px);background:#f5f2ed;color:#1a1a1a;border:1px solid #1a1a1a;box-shadow:0 14px 44px rgba(20,18,14,.28);opacity:0;transform:translateY(18px);transition:opacity .5s ease,transform .6s cubic-bezier(.2,.7,.2,1);line-height:1.7;display:flex;flex-direction:column;max-height:min(600px,calc(100vh - 110px));max-height:min(600px,calc(100svh - 110px))}'
    + '.hn.on{opacity:1;transform:none}.hn-h{flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 18px;height:54px;border-bottom:1px solid #1a1a1a}.hn-h h2{font-size:1.18rem;font-weight:700;letter-spacing:.12em;line-height:1}.hn-h h2 i{font-family:"Cormorant Garamond",serif;font-style:normal;font-weight:600;font-size:1.32rem;letter-spacing:.14em;margin-left:.1em}'
    + '.hn-x{width:54px;height:54px;flex:none;border:0;border-left:1px solid #1a1a1a;background:#1a1a1a;color:#f5f2ed;cursor:pointer;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}.hn-x svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}'
    + '.hn-b{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 16px}.hn-i{display:grid;grid-template-columns:96px 1fr;gap:15px;align-items:center;padding:14px 0;color:inherit;text-decoration:none}.hn-i+.hn-i{border-top:1px solid #d4d0cb}.hn-i img{display:block;width:96px;height:124px;object-fit:cover;background:#e6e1d8}.hn-p img{border-radius:4px}.hn-p{border:0;padding:0;background:none;cursor:zoom-in;-webkit-tap-highlight-color:transparent}'
    + '.hn h3{font-size:1.04rem;font-weight:700;letter-spacing:.04em;line-height:1.5;margin-bottom:.25rem}.hn p{font-size:.86rem;line-height:1.75;color:#3a3732}.hn p b{font-weight:700;letter-spacing:.04em}.hn p a{color:inherit;text-decoration:underline;text-underline-offset:.25em;text-decoration-thickness:1px;padding:.3em 0}.hn small{display:block;font-size:.78rem;color:#6d6862;margin-top:.15rem}'
    + '.hn-z{position:fixed;inset:0;z-index:950;background:rgba(10,10,10,.92);display:grid;place-items:center;cursor:zoom-out}.hn-z img{max-width:92vw;max-height:90vh;display:block;border-radius:3.8%/2.9%}'
    + '@media(max-width:768px){.hn{right:14px;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:auto}}@media(prefers-reduced-motion:reduce){.hn{transition:none;transform:none}}'
    + (IN ? '.hn{font-family:"Noto Serif TC","Songti TC",serif;bottom:calc(88px + env(safe-area-inset-bottom));max-height:min(600px,calc(100vh - 190px));max-height:min(600px,calc(100svh - 170px - env(safe-area-inset-bottom)))}@media(max-width:768px){.hn{bottom:calc(76px + env(safe-area-inset-bottom))}}' : '');
  function start(){
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('aside'), big = null; el.className = 'hn'; el.setAttribute('aria-label', '百千NEWS');
    el.innerHTML = '<div class="hn-h"><h2>百千<i>NEWS</i></h2><button type="button" class="hn-x" aria-label="關閉 Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="hn-b">' + ITEMS.join('') + '</div>';
    document.body.appendChild(el); void el.offsetWidth; el.classList.add('on'); var t0 = Date.now();
    function shut(){ document.removeEventListener('click', out, true); window.removeEventListener('pointerdown', down, true); document.removeEventListener('keydown', key); if (big) { big.remove(); big = null; } el.classList.remove('on'); setTimeout(function(){ el.remove(); }, 500); try { localStorage.setItem('hundred-news', ID); } catch (e) {} }
    function out(e){ if (!big && e.target.id === 'gl') return; if (big) { e.preventDefault(); e.stopPropagation(); big.remove(); big = null; return; } if (el.contains(e.target) || e.target.closest && e.target.closest('.lang-btn')) return; shut(); if (!(e.target.closest && e.target.closest('a,button'))) { e.preventDefault(); e.stopPropagation(); } }
    // 世界裡按著地上就是開車：點外面只關卡片，這一下不開車。剛跳出來的 0.8 秒不算，免得還沒看到就關了
    function down(e){ if (big || el.contains(e.target) || e.target.id !== 'gl') return; e.preventDefault(); e.stopPropagation(); if (Date.now() - t0 > 800) shut(); }
    function key(e){ if (e.key !== 'Escape') return; if (big) { big.remove(); big = null; } else shut(); }
    el.querySelector('.hn-x').onclick = shut;
    var p = el.querySelector('.hn-p'); if (p) p.onclick = function(){ setTimeout(function(){ big = document.createElement('div'); big.className = 'hn-z'; big.innerHTML = '<img src="' + B + 'img/news/2027-poster.jpg" alt="">'; document.body.appendChild(big); }, 0); };
    el.addEventListener('click', function(e){
      var a = e.target.closest('a'); if (!a || a.href.indexOf(B + 'world/') !== 0) return;
      if (!IN) { try { sessionStorage.setItem('hundred-news-via', '1'); } catch (x) {} return; }
      e.preventDefault(); shut(); if (/#hall$/.test(a.href)) window.dispatchEvent(new Event('news-hall')); // 已經在世界裡：煙火抬頭就有；新作品，查理自己開到美術館
    });
    if (IN) window.addEventListener('pointerdown', down, true);
    document.addEventListener('click', out, true); document.addEventListener('keydown', key);
    if (!test) setTimeout(shut, Math.min(2e9, Math.max(0, TO - Date.now())));
  }
  if (!IN) return void setTimeout(start, 1400);
  var w = setInterval(function(){ if (document.querySelector('.boot,.fog')) return; clearInterval(w); setTimeout(start, 900); }, 300); // 世界：等霧散了、路看得到了再跳
})();
