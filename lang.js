/* 中英切換（2026-12-16）
   用法：頁面 <head> 放 <script src="lang.js"></script>（子資料夾用 ../lang.js）。
   中文標 data-l="zh"，對應的英文標 data-l="en"；沒標的內容兩種語言都顯示（例如只有中文的作品）。
   輸入框的英文提示寫在 data-ph-en；按鈕、標籤之外的英文文字寫在 data-en（只換純文字）。
   選擇存在 localStorage「hundred-lang」；沒選過時看瀏覽器語言，任何一個是 zh 開頭就先顯示中文。
   頁面 JS 可用 hundredLang.t('中文','English') 取目前語言的字，或聽 document 的 hundredlang 事件。
   原則（2026-12-16 他定）：大標、小標維持中英並列，不標；只有比較長的說明段落才標 data-l 切換。 */
(function(){
  var K = 'hundred-lang', d = document.documentElement, l = null;
  try { l = localStorage.getItem(K); } catch (e) {}
  if (l !== 'zh' && l !== 'en') {
    var ua = navigator.userAgent || '';
    var ls = (navigator.languages && navigator.languages.length) ? navigator.languages : [navigator.language || ''];
    var zh = /bot|crawl|spider|slurp|google|bing|baidu|yandex|duckduck|facebookexternalhit|line\//i.test(ua);
    for (var i = 0; i < ls.length && !zh; i++) if (/^zh/i.test(ls[i] || '')) zh = true;
    l = zh ? 'zh' : 'en';
  }
  d.setAttribute('data-lang', l);

  var css = 'html[data-lang=zh] [data-l=en],html[data-lang=en] [data-l=zh]{display:none!important}'
    + '.lang-btn{position:fixed;top:1.5rem;right:3rem;z-index:100;background:none;border:0;padding:0;margin:0;cursor:pointer;'
    + 'font-family:"Cormorant Garamond",serif;font-size:.85rem;letter-spacing:.15em;line-height:1.6;color:inherit;-webkit-tap-highlight-color:transparent}'
    + '.lang-btn span{opacity:.45;transition:opacity .3s}.lang-btn span.on{opacity:1}.lang-btn:hover span{opacity:1}.lang-btn .sep{opacity:.35;margin:0 .35em}'
    + '.lang-btn.in-nav{position:static;margin-right:1.5rem}'
    + '@media(max-width:768px){.lang-btn{right:1.5rem}.lang-btn.in-nav{margin-right:.75rem}}';
  var st = document.createElement('style');
  st.textContent = css;
  (document.head || d).appendChild(st);

  var btn = null;
  function apply(){
    d.setAttribute('data-lang', l);
    d.lang = l === 'en' ? 'en' : 'zh-Hant';
    var ph = document.querySelectorAll('[data-ph-en]');
    for (var i = 0; i < ph.length; i++) {
      var el = ph[i];
      if (el.getAttribute('data-ph-zh') === null) el.setAttribute('data-ph-zh', el.getAttribute('placeholder') || '');
      el.setAttribute('placeholder', l === 'en' ? el.getAttribute('data-ph-en') : el.getAttribute('data-ph-zh'));
    }
    var tx = document.querySelectorAll('[data-en]');
    for (var j = 0; j < tx.length; j++) {
      var t = tx[j];
      if (t.getAttribute('data-zh') === null) t.setAttribute('data-zh', t.textContent);
      t.textContent = l === 'en' ? t.getAttribute('data-en') : t.getAttribute('data-zh');
    }
    if (l === 'en') matchText();
    if (btn) {
      btn.children[0].className = l === 'zh' ? 'on' : '';
      btn.children[2].className = l === 'en' ? 'on' : '';
      btn.setAttribute('aria-label', l === 'en' ? '切換成中文' : 'Switch to English');
      btn.title = btn.getAttribute('aria-label');
    }
  }
  // 英文模式：英文段落改成跟它取代的中文同樣大小、顏色，不再是斜體小字
  var matched = false;
  function matchText(){
    if (matched || document.readyState === 'loading') return;
    matched = true;
    var en = document.querySelectorAll('[data-l=en]');
    for (var i = 0; i < en.length; i++) {
      var e = en[i], z = e.previousElementSibling;
      while (z && (z.tagName === 'BR' || z.getAttribute('data-l') !== 'zh')) {
        if (z.getAttribute('data-l') === 'en') { z = null; break; }
        z = z.previousElementSibling;
      }
      if (!z) continue;
      var cs = getComputedStyle(z);
      e.style.fontSize = (parseFloat(cs.fontSize) * 1.03).toFixed(2) + 'px';
      e.style.color = cs.color;
      e.style.lineHeight = cs.lineHeight;
      e.style.fontStyle = 'normal';
      if (e.tagName !== 'SPAN' || getComputedStyle(e).display === 'block') e.style.marginTop = cs.marginTop;
    }
  }
  function matchBack(){
    if (!btn || btn.classList.contains('in-nav')) return;
    var b = document.querySelector('.back,.back-home');
    if (!b) return;
    var cs = getComputedStyle(b);
    btn.style.color = cs.color;
    if (cs.position === 'fixed' || cs.position === 'absolute') {
      btn.style.position = cs.position;
      btn.style.top = cs.top;
      btn.style.right = cs.left;
    }
  }
  function build(){
    if (document.querySelector('.lang-btn')) return;
    btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'lang-btn';
    btn.innerHTML = '<span>中</span><span class="sep">/</span><span>EN</span>';
    var slot = document.getElementById('lang-slot');
    if (slot) { btn.classList.add('in-nav'); slot.appendChild(btn); }
    else document.body.appendChild(btn);
    btn.addEventListener('click', function(){ set(l === 'en' ? 'zh' : 'en'); });
    matchBack();
    window.addEventListener('resize', matchBack);
    apply();
  }
  function set(v){
    if (v !== 'zh' && v !== 'en') return;
    l = v;
    try { localStorage.setItem(K, l); } catch (e) {}
    apply();
    try { document.dispatchEvent(new CustomEvent('hundredlang', {detail: l})); } catch (e) {}
  }
  window.hundredLang = {
    get: function(){ return l; },
    set: set,
    t: function(zh, en){ return l === 'en' ? en : zh; }
  };
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', build);
  else build();
  apply();
})();
