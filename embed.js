/* 把百千世界的工具嵌進網站其他頁：<div class="hw-embed" data-src="dj/" data-t="DJ 台" data-go="打開 DJ 台"></div>
   先放一張圖，按了才載入。電腦上在原地打開；手機上全螢幕打開，才不會跟捲動打架。
   加 data-full：電腦上也開滿整個視窗，跟單獨打開一樣（合成獸用滾輪和拖曳，嵌在頁面裡會跟捲動打架）。 */
(function(){
  var css = '.hw-embed{position:relative;aspect-ratio:1100/680;border-radius:14px;overflow:hidden;background:#111;margin:2rem 0 1.6rem}'
    + '.hw-embed>button{position:absolute;inset:0;width:100%;height:100%;padding:0;border:0;background:none;cursor:pointer;color:#1a1a1a;font-family:"Noto Serif TC",serif}'
    + '.hw-embed>button img{width:100%;height:100%;object-fit:cover;display:block;opacity:.82;transition:opacity .4s,transform .8s}'
    + '.hw-embed>button:hover img{opacity:1;transform:scale(1.015)}'
    + '.hw-embed>button span{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);display:inline-flex;align-items:center;height:54px;padding:0 28px;border-radius:27px;background:#f7f0e2;font-size:17px;font-weight:500;letter-spacing:.1em;white-space:nowrap;box-shadow:0 6px 28px rgba(0,0,0,.45)}'
    + '.hw-embed iframe,.hw-full iframe{display:block;width:100%;height:100%;border:0;background:#111}'
    + '@media(min-width:900px){.hw-on body::before{display:none!important}.hw-full{z-index:10000!important}}' // 工具開著的時候，收起蓋在整頁最上面的顆粒：它每一格都要跟會動的畫面重疊，會拖慢
    + '.hw-full{position:fixed;inset:0;z-index:2000;background:#111;display:flex;flex-direction:column}'
    + '.hw-full header{flex:none;display:flex;align-items:center;justify-content:space-between;height:calc(46px + env(safe-area-inset-top));padding:env(safe-area-inset-top) 4px 0 16px;color:#f7f0e2;font:500 16px/1 "Noto Serif TC",serif;letter-spacing:.12em}'
    + '.hw-full header button{width:46px;height:46px;border:0;background:none;color:inherit;display:grid;place-items:center;cursor:pointer}'
    + '.hw-full header[hidden]{display:none}.hw-full iframe{flex:1;min-height:0}'
    + '@media(min-width:900px){.hw-embed{width:min(1100px,calc(100vw - 6rem));margin-left:50%;transform:translateX(-50%)}}'
    + '@media(max-width:899px){.hw-embed{aspect-ratio:4/3}}';
  var st = document.createElement('style'); st.textContent = css; document.head.appendChild(st);
  function busy(){ document.documentElement.classList.toggle('hw-on', !!document.querySelector('.hw-embed iframe,.hw-full iframe')); }
  function frame(src, t){ var f = document.createElement('iframe'); f.src = src + '?embed'; f.title = t; f.allow = 'autoplay; microphone; fullscreen; clipboard-write; web-share; accelerometer; gyroscope'; f.onload = function(){ try { var d = f.contentDocument; d.documentElement.style.overscrollBehavior = d.body.style.overscrollBehavior = 'auto'; } catch(e){} }; return f; } // 滑鼠停在工具上，滾輪照樣捲得動外面的頁面
  function full(src, t, bare){
    var o = document.createElement('div'); o.className = 'hw-full'; o.setAttribute('role', 'dialog'); o.setAttribute('aria-label', t);
    o.innerHTML = '<header><b></b><button type="button" aria-label="關閉"><svg viewBox="0 0 24 24" width="26" height="26" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round"><path d="m6 6 12 12M18 6 6 18"/></svg></button></header>';
    o.querySelector('b').textContent = t; if (bare) o.querySelector('header').hidden = true; o.appendChild(frame(src, t)); var y = document.documentElement.style.overflow; document.documentElement.style.overflow = 'hidden';
    var shut = function(){ o.remove(); busy(); document.documentElement.style.overflow = y; document.removeEventListener('keydown', key); }, key = function(e){ if (e.key === 'Escape') shut(); };
    o.querySelector('button').onclick = shut; o._shut = shut; document.addEventListener('keydown', key); document.body.appendChild(o); busy();
  }
  addEventListener('message', function(e){ if (e.origin !== location.origin || e.data !== 'hw-close') return; // 工具自己的離開鍵
    Array.prototype.forEach.call(document.querySelectorAll('.hw-embed iframe,.hw-full iframe'), function(f){ if (f.contentWindow !== e.source) return; if (f._back) f._back(); else f.parentNode._shut(); }); });
  function build(){ Array.prototype.forEach.call(document.querySelectorAll('.hw-embed[data-src]'), function(b){
    var src = b.dataset.src, t = b.dataset.t, en = b.dataset.en, k = document.createElement('button'); k.type = 'button'; b.removeAttribute('data-en'); // 不拿掉的話，切換語言時 lang.js 會把整塊換成字，圖和按鈕就不見了
    k.innerHTML = '<img alt="" loading="lazy" src="' + src + 'poster.webp"><span></span>'; var say = function(){ k.lastChild.textContent = window.hundredLang ? hundredLang.t(b.dataset.go, en || b.dataset.go) : b.dataset.go; }; say(); document.addEventListener('hundredlang', say);
    k.onclick = function(){ if (innerWidth < 900 || b.hasAttribute('data-full')) full(src, t, b.hasAttribute('data-bare')); else { var f = frame(src, t); f._back = function(){ b.replaceChildren(k); busy(); }; b.replaceChildren(f); busy(); } }; b.replaceChildren(k);
  }); }
  document.readyState === 'loading' ? document.addEventListener('DOMContentLoaded', build) : build();
})();
