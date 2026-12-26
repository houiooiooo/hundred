// 百千世界的中英切換（主編 2026-12-24「交給你翻英文了」）。跟網站同一個選擇：localStorage「hundred-lang」，規則照網站根目錄的 lang.js。
// 做法：程式照舊只寫中文。選英文的時候才載 en.js（中文 → 英文的對照），畫面要出現中文字之前把它換成英文；中文的時候這支什麼都不做，畫面跟沒有它一樣。
// 新加中文字：跑 node tools/world_en.mjs，它會列出 en.js 裡還沒有的，補上去。詩、文章、書名不換，標 Chinese only（css/public.css）。
(() => {
  const K = 'hundred-lang', d = document.documentElement, CJ = /[\u3400-\u9fff]/, AT = ['aria-label', 'alt', 'placeholder', 'title'], HERE = document.currentScript.src;
  let l = null; try { l = localStorage.getItem(K); } catch { }
  if (l !== 'zh' && l !== 'en') { const L = navigator.languages?.length ? navigator.languages : [navigator.language || '']; l = /bot|crawl|spider|slurp|google|bing|baidu|yandex|duckduck|facebookexternalhit|line\//i.test(navigator.userAgent) || L.some(x => /^zh/i.test(x || '')) ? 'zh' : 'en'; }
  d.dataset.lang = l;

  // ── 查對照 ──
  let E = null, on = false; const memo = new Map(), miss = new Set();
  const look = (t, S) => { // t 已經去掉頭尾空白；S 是只在某個地方才用的說法
    if (S && Object.hasOwn(S, t)) return S[t]; if (Object.hasOwn(E.D, t)) return E.D[t];
    for (const [re, f] of E.R) { const q = t.match(re); if (!q) continue; const r = f(q, x => CJ.test(x) ? look(x, S) : x); if (r != null) return r; }
    for (const [a, b] of [['　', '\u2002'], ['，', ', '], ['、', ', ']]) if (t.includes(a)) { const P = t.split(a).map(x => { const k = x.trim(); return CJ.test(k) ? look(k, S) : k; }); if (P.every(x => x != null)) return P.join(b); } return null;
  };
  function tr(s, el) { // 查不到就回 null，畫面留中文
    if (typeof s !== 'string' || !CJ.test(s) || !E) return s; let S = null, n = -1; if (el) for (let i = 0; i < E.S.length; i++) if (el.closest(E.S[i][0])) { S = E.S[i][1]; n = i; break; }
    const k = n + '|' + s; if (memo.has(k)) return memo.get(k); const m = s.match(/^(\s*)([\s\S]*?)(\s*)$/), r = look(m[2], S), v = r == null ? null : m[1] + r + m[3]; if (memo.size > 4000) memo.clear(); memo.set(k, v); return v;
  }

  // ── 換畫面上的字；原本的中文記著，切回來用 ──
  const Z = new WeakMap(), W = new WeakMap(); let raw = new Set();
  const put = (n, zh, en) => { Z.set(n, [zh, en]); raw.add(new WeakRef(n)); if (raw.size > 6000) raw = new Set([...raw].filter(r => r.deref()?.isConnected)); };
  const keepOut = p => p.closest(E.no) && !p.closest(E.yes);
  function text(n, typed) {
    if (!CJ.test(n.data)) return; const p = n.parentElement; if (!p || /^(SCRIPT|STYLE|TEXTAREA)$/.test(p.tagName) || typed && p.isContentEditable || keepOut(p)) return;
    const r = tr(n.data, p); if (r == null) { miss.add(n.data.trim()); return; } if (r === n.data) return; if (p.tagName === 'OPTION' && !p.hasAttribute('value')) p.setAttribute('value', n.data); put(n, n.data, r); n.data = r;
  }
  function attr(e, a) { const v = e.getAttribute(a); if (!v || !CJ.test(v) || keepOut(e)) return; const r = tr(v, e); if (r == null) { miss.add(`${a}: ${v}`); return; } if (r === v) return; if (!W.has(e)) W.set(e, {}); W.get(e)[a] = [v, r]; put(e, 0, 0); e.setAttribute(a, r); }
  function elem(e) { for (const a of AT) if (e.hasAttribute(a)) attr(e, a); if (e.tagName === 'OPTGROUP' && CJ.test(e.label)) { const r = tr(e.label); if (r) { if (!W.has(e)) W.set(e, {}); W.get(e).label = [e.label, r]; put(e, 0, 0); e.label = r; } } if (e.tagName === 'INPUT' && CJ.test(e.defaultValue) && E.name.test(e.defaultValue)) e.value = tr(e.defaultValue); }
  function walk(n) { if (n.nodeType === 3) return text(n); if (n.nodeType !== 1) return; elem(n); for (const e of n.querySelectorAll('[aria-label],[alt],[placeholder],[title],optgroup,input')) elem(e); const T = document.createTreeWalker(n, 4), L = []; while (T.nextNode()) L.push(T.currentNode); L.forEach(t => text(t)); }
  const eat = L => { for (const m of L) { if (m.type === 'childList') m.addedNodes.forEach(n => n.isConnected && walk(n)); else if (m.type === 'characterData') text(m.target, true); else attr(m.target, m.attributeName); } };
  const ob = new MutationObserver(eat), flush = () => { if (on) { const L = ob.takeRecords(); if (L.length) eat(L); } };
  function back() { for (const r of raw) { const n = r.deref(); if (!n) continue; if (n.nodeType === 3) { const z = Z.get(n); if (z && n.data === z[1]) n.data = z[0]; } else { const o = W.get(n); for (const a in o) if (n.getAttribute(a) === o[a][1]) n.setAttribute(a, o[a][0]); W.delete(n); } } raw = new Set(); }

  // 量大小之前先換完字，牌子才會照英文的寬度排；畫在圖上的字（路面、星盤圖、試貼圖）也換
  let hooked = false; function hook() {
    if (hooked) return; hooked = true;
    for (const [P, L] of [[HTMLElement.prototype, ['offsetWidth', 'offsetHeight']], [Element.prototype, ['clientWidth', 'clientHeight', 'scrollWidth', 'scrollHeight']]]) for (const k of L) { const o = Object.getOwnPropertyDescriptor(P, k); if (o?.get) Object.defineProperty(P, k, { ...o, get() { flush(); return o.get.call(this); } }); }
    const g = Element.prototype.getBoundingClientRect; Element.prototype.getBoundingClientRect = function () { flush(); return g.call(this); };
    const C = CanvasRenderingContext2D.prototype, ink = t => { if (!on || typeof t !== 'string' || t.length < 2) return t; if (CJ.test(t) && !E.ink.has(t)) t = tr(t) ?? t; return t.replace(/[‘’]/g, "'").replace(/[“”]/g, '"'); }; // 畫布用的是中文字型，彎引號會變全形 // 一個字一個字畫的是他的文章，不碰
    for (const k of ['fillText', 'strokeText', 'measureText']) { const o = C[k]; C[k] = function (t, ...a) { return o.call(this, ink(t), ...a); }; }
    if (navigator.share) { const o = navigator.share.bind(navigator); try { navigator.share = q => o(on && q?.title ? { ...q, title: tr(q.title) ?? q.title } : q); } catch { } }
  }

  // ── 開關 ──
  const HEAD = { title: null, app: null, man: null };
  function head() { const t = document.title, a = document.querySelector('meta[name="apple-mobile-web-app-title"]'), m = document.querySelector('link[rel=manifest]'); if (on) { HEAD.title ??= t; document.title = tr(HEAD.title) ?? t; if (a) { HEAD.app ??= a.content; a.content = tr(HEAD.app) ?? a.content; } if (m) { HEAD.man ??= m.getAttribute('href'); m.setAttribute('href', HEAD.man.replace('manifest.json', 'manifest-en.json')); } } else { if (HEAD.title) document.title = HEAD.title; if (a && HEAD.app) a.content = HEAD.app; if (m && HEAD.man) m.setAttribute('href', HEAD.man); } }
  const go = () => { if (!E || on) return; on = true; hook(); ob.observe(d, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: AT }); if (document.body) walk(document.body); head(); };
  const off = () => { if (!on) return; ob.takeRecords(); ob.disconnect(); on = false; back(); head(); };
  let wait = null; const load = () => wait ||= new Promise((ok, no) => { if (E) return ok(); const s = document.createElement('script'); s.src = new URL('en.js', HERE).href; s.onload = () => ok(); s.onerror = () => { wait = null; no(new Error('en')); }; document.head.append(s); });
  async function set(v) {
    if (v !== 'zh' && v !== 'en' || v === l) return; if (v === 'en') { await load(); face(); } l = v; try { localStorage.setItem(K, v); } catch { } d.dataset.lang = v; d.lang = v === 'en' ? 'en' : 'zh-Hant'; v === 'en' ? go() : off(); document.dispatchEvent(new CustomEvent('hundredlang', { detail: v }));
  }
  self.bwLang = {
    get: () => l, set, t: (zh, en) => l === 'en' ? en : zh, tr: s => on ? tr(s) ?? s : s, miss, flush,
    raw: e => { if (!e) return ''; const n = e.firstChild, z = n && Z.get(n); return e.childNodes.length === 1 && z && n.data === z[1] ? z[0] : e.textContent; }, // 畫面上這個字原本是什麼
    en(o) { E = o; if (l === 'en') go(); },
  };
  const face = () => { if (document.querySelector('#en-f')) return; const k = document.createElement('link'); k.id = 'en-f'; k.rel = 'stylesheet'; k.href = 'https://fonts.googleapis.com/css2?family=Source+Serif+4:opsz,wght@8..60,400;8..60,600;8..60,900&display=swap'; document.head.append(k); }; // 英文字型跟網站英文版一樣
  if (l === 'en') { d.lang = 'en'; face(); document.write(`<script src="${new URL('en.js', HERE).href}"><\/script>`); addEventListener('DOMContentLoaded', () => { flush(); if (on) head(); }); }
})();
