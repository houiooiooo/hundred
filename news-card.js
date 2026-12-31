/* 百千NEWS（主編 2026-12-31「進首頁是不是要跳出一個百千NEWS」）：首頁跳出的小卡，台北時間 12/31、1/1 兩天，1/2 00:00 自己不再出現。
   右上角 × 或點卡片外面就關，關掉後同一台裝置不再跳（localStorage「hundred-news」）。先看用 ?news=1。
   整個拿掉：刪這個檔、index.html 最後那一行 script、img/news/。下次有新消息：改 ID、時間、ITEMS。 */
(function(){
  var ID = '2027-ny', FROM = Date.parse('2026-12-31T00:00:00+08:00'), TO = Date.parse('2027-01-02T00:00:00+08:00'), test = /[?&]news=1\b/.test(location.search), now = Date.now(), seen = null;
  try { seen = localStorage.getItem('hundred-news'); } catch (e) {}
  if (!test && (now < FROM || now >= TO || seen === ID)) return;
  function L(zh, en){ return '<span data-l="zh">' + zh + '</span><span data-l="en">' + en + '</span>'; }
  var MAP = 'https://www.google.com/maps/search/?api=1&query=25.126875,121.487308';
  var ITEMS = [
    '<a class="hn-i" href="world/"><img src="img/news/2027-fire-s.webp" alt="" width="96" height="124"><div><h3>' + L('百千世界放煙火', 'Fireworks in Hundred World') + '</h3><p>' + L('12/31 和 1/1，只有這兩天。<br>路上、書裡、動物世界都有。', '31 Dec and 1 Jan, two days only.<br>Over the road, the book and the animals.') + '</p></div></a>',
    '<div class="hn-i"><button type="button" class="hn-p"><img src="img/news/2027-poster-s.webp" alt="" width="96" height="124"></button><div><h3>' + L('元旦清晨，百千放歌', 'New Year\'s dawn, Hundred plays') + '</h3><p><b>DJ IOO</b>　' + L('1/1（五）04:30', 'Fri 1 Jan, 04:30') + '<br><a href="' + MAP + '" target="_blank" rel="noopener">' + L('關渡', 'Guandu') + '</a>' + L('，鋰烯惡魔舞台', ', Lithium Soundsystem stage') + '</p><small>' + L('自由入場，隨心付費', 'Free entry, pay what you want') + '</small></div></div>',
    '<a class="hn-i" href="world/#hall"><img src="img/news/2027-art-s.webp" alt="" width="96" height="124"><div><h3>' + L('新作品上線', 'New work') + '</h3><p>' + L('隨機在美術館刊出。<br>這期作品依然是無題，開放詮釋。', 'Turns up at random in the museum.<br>Untitled again, open to interpretation.') + '</p></div></a>',
    '<a class="hn-i" href="life.html"><img src="img/news/2027-life-s.webp" alt="" width="96" height="124"><div><h3>' + L('百千生活回顧', 'Looking Back') + '</h3><p>' + L('從小到現在的照片。', 'Photos, from childhood to now.') + '</p></div></a>'
  ];
  var css = '.hn{position:fixed;right:24px;bottom:24px;z-index:900;width:384px;max-width:calc(100vw - 28px);background:#f5f2ed;color:#1a1a1a;border:1px solid #1a1a1a;box-shadow:0 14px 44px rgba(20,18,14,.28);opacity:0;transform:translateY(18px);transition:opacity .5s ease,transform .6s cubic-bezier(.2,.7,.2,1);line-height:1.7;display:flex;flex-direction:column;max-height:min(600px,calc(100vh - 110px));max-height:min(600px,calc(100svh - 110px))}'
    + '.hn.on{opacity:1;transform:none}.hn-h{flex:none;display:flex;align-items:center;justify-content:space-between;padding:0 0 0 18px;height:54px;border-bottom:1px solid #1a1a1a}.hn-h h2{font-size:1.18rem;font-weight:700;letter-spacing:.12em;line-height:1}.hn-h h2 i{font-family:"Cormorant Garamond",serif;font-style:normal;font-weight:600;font-size:1.32rem;letter-spacing:.14em;margin-left:.1em}'
    + '.hn-x{width:54px;height:54px;flex:none;border:0;border-left:1px solid #1a1a1a;background:#1a1a1a;color:#f5f2ed;cursor:pointer;display:grid;place-items:center;-webkit-tap-highlight-color:transparent}.hn-x svg{width:22px;height:22px;fill:none;stroke:currentColor;stroke-width:1.7;stroke-linecap:round}'
    + '.hn-b{overflow-y:auto;overscroll-behavior:contain;-webkit-overflow-scrolling:touch;padding:0 16px}.hn-i{display:grid;grid-template-columns:96px 1fr;gap:15px;align-items:center;padding:14px 0;color:inherit;text-decoration:none}.hn-i+.hn-i{border-top:1px solid #d4d0cb}.hn-i img{display:block;width:96px;height:124px;object-fit:cover;background:#e6e1d8}.hn-p img{border-radius:4px}.hn-p{border:0;padding:0;background:none;cursor:zoom-in;-webkit-tap-highlight-color:transparent}'
    + '.hn h3{font-size:1.04rem;font-weight:700;letter-spacing:.04em;line-height:1.5;margin-bottom:.25rem}.hn p{font-size:.86rem;line-height:1.75;color:#3a3732}.hn p b{font-weight:700;letter-spacing:.04em}.hn p a{color:inherit;text-decoration:underline;text-underline-offset:.25em;text-decoration-thickness:1px;padding:.3em 0}.hn small{display:block;font-size:.78rem;color:#6d6862;margin-top:.15rem}'
    + '.hn-z{position:fixed;inset:0;z-index:950;background:rgba(10,10,10,.92);display:grid;place-items:center;cursor:zoom-out}.hn-z img{max-width:92vw;max-height:90vh;display:block;border-radius:3.8%/2.9%}'
    + '@media(max-width:768px){.hn{right:14px;left:14px;bottom:calc(14px + env(safe-area-inset-bottom));width:auto}}@media(prefers-reduced-motion:reduce){.hn{transition:none;transform:none}}';
  function start(){
    var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
    var el = document.createElement('aside'), big = null; el.className = 'hn'; el.setAttribute('aria-label', '百千NEWS');
    el.innerHTML = '<div class="hn-h"><h2>百千<i>NEWS</i></h2><button type="button" class="hn-x" aria-label="關閉 Close"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M19 5L5 19"/></svg></button></div><div class="hn-b">' + ITEMS.join('') + '</div>';
    document.body.appendChild(el); void el.offsetWidth; el.classList.add('on');
    function shut(){ document.removeEventListener('click', out, true); document.removeEventListener('keydown', key); if (big) { big.remove(); big = null; } el.classList.remove('on'); setTimeout(function(){ el.remove(); }, 500); try { localStorage.setItem('hundred-news', ID); } catch (e) {} }
    function out(e){ if (big) { e.preventDefault(); e.stopPropagation(); big.remove(); big = null; return; } if (el.contains(e.target) || e.target.closest && e.target.closest('.lang-btn')) return; shut(); if (!(e.target.closest && e.target.closest('a,button'))) { e.preventDefault(); e.stopPropagation(); } }
    function key(e){ if (e.key !== 'Escape') return; if (big) { big.remove(); big = null; } else shut(); }
    el.querySelector('.hn-x').onclick = shut;
    el.querySelector('.hn-p').onclick = function(){ setTimeout(function(){ big = document.createElement('div'); big.className = 'hn-z'; big.innerHTML = '<img src="img/news/2027-poster.jpg" alt="">'; document.body.appendChild(big); }, 0); };
    document.addEventListener('click', out, true); document.addEventListener('keydown', key);
    if (!test) setTimeout(shut, Math.min(2e9, Math.max(0, TO - Date.now())));
  }
  setTimeout(start, 1400);
})();
