// 筆記本：一頁一頁空白，寫什麼就原樣留著，全部存在這支手機裡，沒有任何往外傳的程式。交出去＝複製全文、分享照片，由本人按。
// e 紀錄（文字，開機一次讀進來）、p 照片小圖與資料、b 照片大圖、m 雜項（開頭的話、交過的幾批、刪掉但交過的）
{
  const VER = '12/26 17:34', $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), P2 = n => String(n).padStart(2, '0'), WK = '日一二三四五六';
  const key = t => { const d = new Date(t); return `${d.getFullYear()}-${P2(d.getMonth() + 1)}-${P2(d.getDate())}`; }, hm = t => { const d = new Date(t); return `${P2(d.getHours())}:${P2(d.getMinutes())}`; }, noon = k => new Date(k + 'T12:00').getTime();
  const full = k => `${k}（${WK[new Date(noon(k)).getDay()]}）`, md = k => `${+k.slice(5, 7)}/${+k.slice(8)}`, fmt = n => (Math.round(n * 10) / 10).toLocaleString('en-US'), clock = ms => { const s = Math.max(0, Math.floor(ms / 1000)), h = Math.floor(s / 3600); return (h ? h + ':' + P2(Math.floor(s / 60) % 60) : Math.floor(s / 60)) + ':' + P2(s % 60); }, dur = ms => { const m = Math.floor(ms / 60000), h = Math.floor(m / 60); return h ? `${h} 小時${m % 60 ? ` ${m % 60} 分` : ''}` : `${m} 分`; };
  const RULE = 'life/NOTEBOOK.md'; // 收到的 AI 照這份做，做法不寫在複製的文字裡（主編 2026-12-25）

  // ── 存 ──
  let db = null, mem = null;
  const open = () => new Promise((ok, no) => { const r = indexedDB.open('note', 1); r.onupgradeneeded = () => { for (const s of ['e', 'p', 'b']) r.result.createObjectStore(s, { keyPath: 'id' }); r.result.createObjectStore('m'); }; r.onsuccess = () => { db = r.result; db.onclose = () => { db = null; }; db.onversionchange = () => { db.close(); db = null; }; ok(db); }; r.onerror = r.onblocked = () => no(r.error || new Error('blocked')); });
  async function tx(stores, mode, fn, again) { // iPhone 放到背景久了資料庫會斷線，斷了就重接再做一次
    try { const d = db || await open(); return await new Promise((ok, no) => { const t = d.transaction(stores, mode), q = fn(s => t.objectStore(s)); t.oncomplete = () => ok(q?.result); t.onerror = t.onabort = () => no(t.error || new Error('abort')); }); }
    catch (e) { db = null; if (again || e?.name === 'QuotaExceededError') throw e; return tx(stores, mode, fn, true); }
  }
  const put = (s, ...v) => mem ? v.forEach(x => mem[s].set(x.id, x)) : tx([s], 'readwrite', o => { for (const x of v) o(s).put(x); }), get = (s, id) => mem ? mem[s].get(id) : tx([s], 'readonly', o => o(s).get(id)), all = s => mem ? [...mem[s].values()] : tx([s], 'readonly', o => o(s).getAll()), del = (s, ...ids) => mem ? ids.forEach(i => mem[s].delete(i)) : tx([s], 'readwrite', o => { for (const i of ids) o(s).delete(i); });
  const setm = (k, v) => mem ? void mem.m.set(k, v) : tx(['m'], 'readwrite', o => { o('m').put(v, k); }), getm = k => mem ? mem.m.get(k) : tx(['m'], 'readonly', o => o('m').get(k));
  const ls = { get(k) { try { return JSON.parse(localStorage.getItem(k)); } catch { return null; } }, set(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch { } } };

  const E = new Map(), INFO = new Map(), URLS = new Map(); let day = key(Date.now()), today = day, gone = [], past = [], reps = null;
  const uid = t => `${key(t).replace(/-/g, '')}-${hm(t).replace(':', '')}-${Math.random().toString(36).slice(2, 6)}`;
  let tt; const say = (t, undo, word = '復原') => { const el = $('#toast'), b = el.lastElementChild; el.firstElementChild.textContent = t; b.hidden = !undo; b.textContent = word; b.onclick = () => { el.classList.remove('on'); undo(); }; el.classList.add('on'); clearTimeout(tt); tt = setTimeout(() => el.classList.remove('on'), undo ? 6000 : 2600); };
  const oops = e => { console.warn(e); say(e?.name === 'QuotaExceededError' ? '手機空間不夠，沒存進去。字還在，先別關' : '沒存進去。字還在，先別關，再按一次'); };

  // ── 一頁空白：按「寫」就跳出來，字印在上面，收起來就存好，寫什麼留什麼，不拆不改。寫到一半被關掉，下次打開回到原來那頁 ──
  let W = null, wt, busy = false; const WT = $('#w-t'), wide = matchMedia('(min-width:860px)'), wk = k => `${md(k)}（${WK[new Date(noon(k)).getDay()]}）`;
  const hold = () => { if (!W) return; W.s = WT.value; W.u = Date.now(); ls.set('note.w', W); clearTimeout(wt); wt = setTimeout(() => { if (W) Promise.resolve(setm('w', { ...W })).catch(() => { }); }, 600); }, free = async () => { clearTimeout(wt); const x = { u: Date.now(), done: true }; ls.set('note.w', x); await setm('w', x); };
  function page(id, text, quiet, stay) {
    const e = id && E.get(id), t = Date.now(); reps = null; W = { id: e ? id : null, ph: e ? [...e.ph] : [], day, back: !e && day !== today, lt: e?.lt ? [...e.lt] : [], s: text ?? (e ? e.text : ''), gym: false, set: 0 }; if (W.s && !W.lt.length) W.lt = W.s.split('\n').map(() => e ? e.t : t);
    if (!stay) $('#toast').classList.remove('on'); show(); if (!quiet && !e) { WT.focus(); WT.setSelectionRange(WT.value.length, WT.value.length); }
  }
  function show() { $('#w').hidden = false; $('#w-menu').hidden = true; WT.value = W.s; WT.scrollTop = 0; if (W.back || !fresh) $('#w-day').textContent = W.back ? `補記 ${wk(W.day)}` : ''; pics(); tool(); }
  const pics = () => { $('#w-ph').innerHTML = W.ph.map(i => `<div><img data-p="${i}" alt="照片"><button data-x="${i}" aria-label="拿掉這張"></button></div>`).join(''); thumbs($('#w-ph')); };
  function typed() { // 每一行記下是幾點開始打的，交出去的時候附在旁邊
    const n = WT.value.split('\n').length, at = WT.value.slice(0, WT.selectionStart).split('\n').length, d = n - W.lt.length, t = Date.now(); if (d > 0) W.lt.splice(Math.max(0, at - d), 0, ...Array(d).fill(t)); else if (d < 0) W.lt.splice(at, -d); hold();
  }
  async function store(w, s, run) { // 存好，回傳 id
    const old = w.id && E.get(w.id), t0 = Date.now(), ts = w.lt[0] || t0, back = w.back ? w.day : null, tm = !old && timerOf(s); let t = old?.t ?? (back ? new Date(`${back}T${hm(ts)}`).getTime() : ts), mt = old ? !!old.mt : !!back;
    if (!old) { const r = [...E.values()].filter(e => e.run); if (r.length && stopWord(s)) { await stop(r.at(-1).id); return r.at(-1).id; } }
    const c = !tm && s.length <= 40 && clockOf(s); if (c) { const d = new Date(noon(key(t)) - (old || back ? 0 : c[0]) * 864e5); d.setHours(c[1], c[2], 0, 0); if (d.getTime() <= t0 + 3e5) { t = d.getTime(); mt = true; } } // 還沒到的時間是預定，不拿來用
    else if (!old && s.length <= 40 && !/\n/.test(s)) { const x = w.ph.map(i => INFO.get(i)?.shot).find(x => x && key(x) === key(t) && x <= t0); if (x) t = x; } // 當天拍的照片用拍照的時間
    const e = { ...(old || { id: uid(t), c: t0 }), t, mt, u: t0, text: s, ph: w.ph, lt: w.lt }; if (tm || run) e.run = true; if (old) { e.was = given(old); e.sent = null; delete e.hm; delete e.had; }
    await put('e', e); E.set(e.id, e); const d = key(t), moved = d !== day; day = d; if (old && old.text.length > 20 && s.length < old.text.length / 2) say('少了很多字', () => keep({ ...old, u: Date.now() })); else if (moved) say(`記在 ${wk(d)}`); return e.id;
  }
  async function shut(next, run) { // 收起；next：存好接著開下一頁，鍵盤不收
    if (!W || busy) return null; busy = true; const w = W, s = WT.value.replace(/\s+$/, '').replace(/^\n+/, ''), old = w.id && E.get(w.id), same = old && s === old.text && w.ph.join() === old.ph.join(); let id = old ? old.id : null;
    try { if (old && !s.trim() && !w.ph.length) { id = null; W = null; await kill(old.id); } else if ((!same || run) && (s.trim() || w.ph.length)) id = await store(w, s, run); await free(); } catch (x) { oops(x); W = w; busy = false; return null; }
    W = null; busy = false; if (!next) { WT.blur(); $('#w').hidden = true; } draw(id); if (next || wide.matches) page(null, '', !next, true); return id;
  }
  function tool() { // 平常沒有，從「⋯」叫出來才有。按「再一組」是在健身那一行後面接著寫
    const g = W?.gym && lastGym(WT.value), el = $('#w-tool'); if (!g) { el.innerHTML = ''; return; } reps ??= g.sets.at(-1).r || 8; const old = [...E.values()].filter(e => e.id !== W.id && key(e.t) < today).sort((a, b) => b.t - a.t).map(e => [e, e.text.split('\n').find(l => plain(l).startsWith(plain(g.ex)))]).find(x => x[1]);
    el.innerHTML = `<button data-r="-1" aria-label="少一下">−</button><b>${reps} 下</b><button data-r="1" aria-label="多一下">＋</button><button class="go" data-again>再一組</button><span id="rest2"></span>${old ? `<p>上次 ${md(key(old[0].t))}　${esc(old[1])}</p>` : ''}`; tick();
  }
  function menu() { const m = $('#w-menu'), e = W.id && E.get(W.id), s = WT.value.trim(), t = e ? `${wk(key(e.t))} ${hm(e.t)}` : `${wk(W.day)} ${hm(W.lt[0] || Date.now())}`, now = !W.back && (!e || key(e.t) === today); m.innerHTML = `<p>${t}　${fmt(s.replace(/\s/g, '').length)} 字</p>${s ? '<button data-all>複製全文</button>' : ''}${s && now && !e?.end && !e?.run ? '<button data-run>開始計時</button>' : ''}${s && now && lastGym(s) ? `<button data-gym>${W.gym ? '收起再一組' : '再一組'}</button>` : ''}<button data-del class="red">刪掉</button>`; m.hidden = !m.hidden; $('#w-more').setAttribute('aria-expanded', String(!m.hidden)); }
  async function keep(e) { try { await put('e', e); } catch (x) { oops(x); return false; } E.set(e.id, e); draw(e.id); return true; }
  // sent 交過的時間；hm 是他自己標的，不是從這裡交的；had 交過、後來他標回還沒交；was 交過以後又改過
  const given = e => !!(e.sent && !e.hm || e.was || e.had);
  async function stop(id) { const e = E.get(id); if (!e?.run) return; const n = { ...e, end: Date.now(), u: Date.now(), was: given(e), sent: null }; delete n.run; delete n.hm; delete n.had; if (await keep(n)) say(`${label(n)}，${dur(n.end - n.t)}`); }
  async function kill(id) {
    const e = E.get(id), g = gone; if (!e) return; try { await del('e', id); if (given(e)) { gone = [...gone, { id, t: e.t, n: label(e) }]; await setm('gone', gone); } } catch (x) { return oops(x); }
    E.delete(id); draw(null); say('刪掉了', async () => { try { await put('e', e); gone = g; await setm('gone', g); E.set(id, e); draw(id); } catch (x) { oops(x); } });
  }

  // ── 照片 ──
  function shotAt(buf) { // 從照片裡找拍攝時間（EXIF DateTimeOriginal）
    try {
      const v = new DataView(buf); if (v.getUint16(0) !== 0xFFD8) return null; let i = 2;
      while (i < v.byteLength - 12) {
        const m = v.getUint16(i), n = v.getUint16(i + 2); if (m === 0xFFE1 && v.getUint32(i + 4) === 0x45786966) {
          const b = i + 10, le = v.getUint16(b) === 0x4949, u2 = o => v.getUint16(b + o, le), u4 = o => v.getUint32(b + o, le), find = (d, tag) => { for (let k = 0, c = u2(d); k < c; k++) if (u2(d + 2 + k * 12) === tag) return u4(d + 2 + k * 12 + 8); return 0; }, x = find(u4(4), 0x8769), at = x && find(x, 0x9003) || find(u4(4), 0x0132); if (!at) return null;
          const s = String.fromCharCode(...new Uint8Array(buf, b + at, 19)), r = s.match(/^(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)$/); const t = r && new Date(+r[1], r[2] - 1, +r[3], +r[4], +r[5], +r[6]).getTime(); return t > 0 ? t : null;
        } if ((m & 0xFF00) !== 0xFF00 || m === 0xFFDA) return null; i += 2 + n;
      }
    } catch { } return null;
  }
  async function shrink(im, max, q) { const k = Math.min(1, max / Math.max(im.naturalWidth, im.naturalHeight)), c = document.createElement('canvas'); c.width = Math.max(1, Math.round(im.naturalWidth * k)); c.height = Math.max(1, Math.round(im.naturalHeight * k)); const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(im, 0, 0, c.width, c.height); const b = await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('blob')), 'image/jpeg', q)), r = { b: await b.arrayBuffer(), w: c.width, h: c.height }; c.width = c.height = 0; return r; }
  async function photos(files) {
    let bad = 0; for (const f of files) {
      const url = URL.createObjectURL(f); try {
        const shot = shotAt(await f.slice(0, 262144).arrayBuffer()), im = new Image(); im.src = url; await im.decode(); const big = await shrink(im, 2400, .87), sm = await shrink(im, 420, .78), id = 'p' + uid(Date.now());
        const p = { id, s: sm.b, w: big.w, h: big.h, n: big.b.byteLength, shot, c: Date.now() }; await put('b', { id, b: big.b }); await put('p', p); INFO.set(id, { shot, n: p.n }); if (W) { W.ph.push(id); if (!W.lt.length) W.lt = [Date.now()]; pics(); hold(); }
      } catch (e) { console.warn(e); if (e?.name === 'QuotaExceededError') return oops(e); bad++; } finally { URL.revokeObjectURL(url); }
    } if (bad) say(`${bad} 張讀不到，換一張試試`);
  }
  const img = b => URL.createObjectURL(new Blob([b], { type: 'image/jpeg' }));
  function thumbs(root) { for (const el of root.querySelectorAll('img[data-p]')) { const id = el.dataset.p; if (URLS.has(id)) el.src = URLS.get(id); else get('p', id)?.then?.(p => { if (p) { if (!URLS.has(id)) URLS.set(id, img(p.s)); el.src = URLS.get(id); } }).catch(() => { }); } }
  async function look(ids, at) { const v = $('#view'), r = $('#v-row'); r.innerHTML = ids.map(() => '<div><img alt="照片"></div>').join(''); v.hidden = false; const us = []; for (const [i, id] of ids.entries()) { const p = await get('b', id) || await get('p', id); if (p) { const u = img(p.b || p.s); us.push(u); r.children[i].firstChild.src = u; } } r.scrollLeft = at * r.clientWidth; v.querySelector('.x').onclick = () => { v.hidden = true; r.innerHTML = ''; us.forEach(u => URL.revokeObjectURL(u)); }; }

  // ── 一天 ──
  const label = e => { const l = (e.text || '').split('\n').find(x => x.trim())?.trim() || '（照片）'; return l.length > 18 ? l.slice(0, 18) + '…' : l; }, of = k => [...E.values()].filter(e => key(e.t) === k).sort((a, b) => a.t - b.t || a.c - b.c), count = () => [...E.values()].filter(e => !e.sent && !e.run).length + gone.length;
  const tag = e => e.sent ? ' class="ok" aria-label="' + hm(e.t) + ' 交過"' : '', whole = L => L.length > 0 && L.every(e => e.sent); // 交過的，時間下面一個小勾；改過就沒有了
  function row(e) { // 原文照寫，計過時的下面多一小行
    const b = []; if (e.end) b.push(`${hm(e.t)}–${hm(e.end)}，${dur(e.end - e.t)}`); if (e.run) b.push('計時中');
    return `<div class="e${e.sent ? '' : ' new'}" data-id="${e.id}" role="button" tabindex="0"><time${tag(e)}>${hm(e.t)}</time><div>${e.text ? `<p>${esc(e.text)}</p>` : ''}${b.length ? `<small>${b.join('　')}</small>` : ''}${e.ph.length ? `<div class="ph">${e.ph.map(i => `<img data-p="${i}" alt="照片">`).join('')}</div>` : ''}</div></div>`;
  }
  function tick() { const d = key(Date.now()); if (d !== today) { const was = day === today; today = d; if (was) day = d; draw(); return; } const b = $('#rest2'); if (b) b.textContent = W?.set ? `休息 ${clock(Date.now() - W.set)}` : ''; for (const x of document.querySelectorAll('#run b')) x.textContent = clock(Date.now() - x.dataset.t); }
  const TIP = { preview: '試用版，這裡寫的不會帶到正式版。', web: '按分享，選「加入主畫面」，再從主畫面打開寫。這裡寫的不會帶過去。', mem: '這裡存不住東西（可能是無痕模式），關掉就不見。' }; let ready = '';
  function draw(to) {
    const L = of(day), d = new Date(noon(day)); $('#h-num').textContent = d.getDate(); $('#h-txt').textContent = `${day.slice(0, 4) === today.slice(0, 4) ? '' : day.slice(0, 4) + ' 年 '}${d.getMonth() + 1} 月\n星期${WK[d.getDay()]}`; $('#h-txt').classList.toggle('ok', whole(L));
    const n = count(); $('#n-send').textContent = n || ''; $('#b-send').classList.toggle('on', !!n); stock();
    $('#run').innerHTML = [...E.values()].filter(e => e.run).map(e => `<div><span>${esc(label(e))}</span><b data-t="${e.t}"></b><button data-stop="${e.id}">結束</button></div>`).join('');
    const back = day === today ? '' : `<button class="back" data-today>回到今天</button>`;
    $('#list').innerHTML = L.map(row).join('') + back + `<div class="ver">${ready}</div>`;
    thumbs($('#list')); tick(); const el = to && $(`[data-id="${to}"]`), m = $('#list'); if (el) el.scrollIntoView({ block: 'nearest' }); else if (to === undefined || to === 'end') m.scrollTop = day === today ? m.scrollHeight : 0;
  }
  const go = d => { day = d > today ? today : d; draw('end'); if (W && !W.id && !WT.value && !W.ph.length) page(null, '', true); }, step = n => go(key(noon(day) + n * 864e5));

  // ── 交出去 ──
  let S = null;
  function build(ids, dead) { // 每一頁都是全文，前面只加時間和代號，怎麼讀寫在 RULE 那份檔案
    const L = ids.map(i => E.get(i)).filter(Boolean).sort((a, b) => a.t - b.t), ph = [], out = [], tz = -new Date().getTimezoneOffset() / 60, no = id => '#' + id.split('-').pop(), cap = (x, n) => x.length > n ? x.slice(0, n) + '…' : x;
    for (const e of L) {
      const k = key(e.t), h = [`${full(k)}${hm(e.t)}${e.end ? `–${hm(e.end)} 計時` : ''}${e.mt ? ' 自填' : ''}`]; if (e.was) h.push('更正'); if (e.ph.length) h.push('照片 ' + e.ph.map(i => { ph.push([i, e]); return ph.length; }).join('、')); h.push(no(e.id)); out.push('', '── ' + h.join('　'), e.text);
      const m = []; let last = e.lt?.[0] || e.t; if (!e.mt) e.text.split('\n').forEach((x, i) => { const t = e.lt?.[i], y = x.trim(); if (i && y && t - last >= 3e5) { m.push(`${key(t) === k ? '' : md(key(t)) + ' '}${hm(t)} ${cap(y, 6)}`); last = t; } }); if (m.length) out.push(`〔${m.join('｜')}〕`);
    }
    if (dead?.length) out.push('', '── 刪掉', ...dead.map(g => `${no(g.id)} ${g.n}`));
    const used = {}, pics = ph.map(([id, e]) => { const t = INFO.get(id)?.shot || e.t, x = (e.text ? label(e) : '').replace(/[^\p{L}\p{N} ]+/gu, ' ').replace(/\s+/g, ' ').trim().slice(0, 16).trim(); let n = `${key(t)} ${hm(t).replace(':', '')}${x ? ' ' + x : ''}`; used[n] = (used[n] || 0) + 1; if (used[n] > 1) n += ' ' + used[n]; return { id, name: n + '.jpg', tag: no(e.id) }; });
    if (pics.length) out.push('', '── 照片', ...pics.map((p, i) => `${i + 1}. ${p.name}`));
    return { text: [`【筆記本】${L.length} 頁${pics.length ? `、照片 ${pics.length} 張` : ''}${tz === 8 ? '' : `，時間是 UTC${tz < 0 ? '' : '+'}${tz}`}，照 ${RULE}（共筆或 Google 雲端都有）`, ...out].join('\n'), pics, ids: L.map(e => e.id), n: L.length + (dead?.length || 0) };
  }
  // 交出去的照片下面加一條白邊，印「編號　#代號」，跟文字對得起來，檔名不見、順序亂了也不怕（主編 2026-12-26「加編號」）。存著的原圖不動。白邊高是照片長邊的 4%
  const fresh_ = () => [...E.values()].filter(e => !e.sent && !e.run), COVER = document.createElement('canvas');
  async function stamp(buf, word) {
    const u = URL.createObjectURL(new Blob([buf], { type: 'image/jpeg' })), im = new Image(), c = COVER; try {
      im.src = u; await im.decode(); const w = im.naturalWidth, h = im.naturalHeight, z = Math.max(24, Math.round(Math.max(w, h) * .04)), f = Math.min(z * .66, w / 8); c.width = w; c.height = h + z; const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, w, h + z); g.drawImage(im, 0, 0, w, h); g.fillStyle = '#c8c8c8'; g.fillRect(0, h, w, Math.max(1, Math.round(z / 50)));
      g.fillStyle = '#111'; g.font = `500 ${f}px ui-monospace,Menlo,monospace`; g.textBaseline = 'middle'; g.fillText(word, z * .5, h + z * .54); return await new Promise((ok, no) => c.toBlob(x => x ? ok(x) : no(new Error('blob')), 'image/jpeg', .9));
    } finally { URL.revokeObjectURL(u); c.width = c.height = 0; }
  }
  // 照片先印好放著，按「交」的那一下才來得及一起分享（iPhone 只認按下去的那一刻）。MADE：哪張照片、第幾號、哪一頁 → 印好的；編號變了就重做，正在挑的先做
  const MADE = new Map(), seal = (p, i) => `${p.id} ${i + 1} ${p.tag || ''}`; let making = false;
  function wants() { const A = [], add = L => L.forEach((p, i) => A.push([seal(p, i), p, i])); if (S?.pick?.on.size) add(build([...S.pick.on], []).pics); if (S && !S.pick && !S.files) add(S.pics || []); add(build(fresh_().map(e => e.id), []).pics); return A; }
  async function stock() {
    if (making) return; making = true; try {
      for (; ;) {
        const A = wants(), K = new Set(A.map(a => a[0])); for (const k of MADE.keys()) if (!K.has(k)) MADE.delete(k); if (S && !S.pick && !S.files && S.pics && S.n) { const f = pack(S.pics); if (f) { S.files = f; paper(); } }
        const x = A.find(a => !MADE.has(a[0])); if (!x) break; const [k, p, i] = x; let o = false; const b = await get('b', p.id) || await get('p', p.id); if (b) try { o = await stamp(b.b || b.s, `${i + 1}　${p.tag || ''}`); } catch (e) { console.warn(e); o = b.b || b.s; } MADE.set(k, o);
      }
    } catch (e) { console.warn(e); } making = false;
  }
  const pack = L => { const f = []; for (const [i, p] of L.entries()) { const b = MADE.get(seal(p, i)); if (b == null) return null; if (b) f.push(Object.assign(new File([b], p.name, { type: 'image/jpeg' }), { i })); } return f; }; // 還有沒印好的就先不給
  async function hand(range) { // 按「交」：文字直接複製好；有照片就同時叫出分享，選 GPT 或 Claude，把文字貼上去就好
    if (W && (WT.value.trim() || W.ph.length)) await shut();
    if (range === 'new') { const L = fresh_(); if (!L.length && !gone.length) { S = past[0] ? { range: 'old', ...past[0], files: null } : { range: 'new', n: 0, pics: [] }; if (past[0]) old(S); sheet('send'); return paper(); }
      S = { range, ...build(L.map(e => e.id), gone), files: null }; S.files = pack(S.pics); const c = copy(), h = S.files?.length ? share(S.files) : null; if (!S.files) stock(); const s = S; sheet('send'); paper(); await c; if (await h === 'no') await unmark(s); return; }
    const w = noon(today) - 6 * 864e5; S = { range, ...build([...E.values()].filter(e => !e.run && noon(key(e.t)) >= w).map(e => e.id), []), files: null }; paper(); stock();
  }
  // 挑幾頁：新的舊的都能勾，照片一勾就先備好，按「交出去」才來得及一起分享。S.pick 有東西就是正在挑：on 勾了哪些、n 列到第幾頁
  const canPick = () => [...E.values()].filter(e => !e.run).sort((a, b) => b.t - a.t || b.c - a.c);
  function pickRow(e) { const on = S.pick.on.has(e.id), n = e.ph.length; return `<div class="k${e.sent ? ' old' : ''}" data-k="${e.id}" role="checkbox" aria-checked="${on}" tabindex="0"><u></u><time${tag(e)}>${hm(e.t)}</time><div>${e.text ? `<p>${esc(e.text)}</p>` : ''}${n ? `<div class="ph">${e.ph.slice(0, 4).map(i => `<img data-p="${i}" alt="照片">`).join('')}${n > 4 ? `<span>＋${n - 4}</span>` : ''}</div>` : ''}</div></div>`; }
  function picker() {
    const L = canPick(); let d = ''; $('#s-send .body').innerHTML = `<h2>挑幾頁</h2>${L.slice(0, S.pick.n).map(e => { const k = key(e.t); return (k === d ? '' : `<h3>${full(d = k)}</h3>`) + pickRow(e); }).join('')}${L.length > S.pick.n ? '<button class="wide" data-older>更早的</button>' : ''}`; thumbs($('#s-send .body')); foot();
  }
  function foot() { const f = $('#s-send .foot'), n = S?.pick?.on.size; f.hidden = !S?.pick; $('#s-send').classList.toggle('full', !!S?.pick); f.innerHTML = S?.pick ? `<button data-nopick>取消</button><button data-mark ${n ? '' : 'disabled'}>${n && [...S.pick.on].every(i => E.get(i)?.sent) ? '標回還沒交' : '標成交過'}</button><button data-hand ${n ? '' : 'disabled'}>交出去${n ? ` ${n} 頁` : ''}</button>` : ''; }
  function pickNew(from) { S = { ...(S && !from ? S : { range: 'new', n: 0, pics: [] }), from, pick: { on: new Set(fresh_().map(e => e.id)), n: 60 } }; picker(); $('#s-send .body').scrollTop = 0; stock(); }
  function tickPage(el) { const k = S.pick, id = el.dataset.k, on = !k.on.has(id); if (!E.has(id)) return; if (on) k.on.add(id); else k.on.delete(id); el.setAttribute('aria-checked', String(on)); foot(); stock(); }
  async function handPick() {
    const k = S.pick; if (!k?.on.size) return; const s = S = { range: 'pick', ...build([...k.on], []), files: null }; if (!s.n) return hand('new'); s.files = pack(s.pics);
    const c = copy(), h = s.files?.length ? share(s.files) : null; await c; if (!s.files) stock(); $('#s-send .body').scrollTop = 0; if (await h === 'no') await unmark(s);
  }
  function old(s) { const m = {}; for (const [, a, t] of s.text.matchAll(/^── .*?照片 ([\d、]+)　(#\w+)$/gm)) for (const n of a.split('、')) m[n] ??= t; s.pics = s.pics.map((p, i) => ({ ...p, tag: p.tag || m[i + 1] || '' })); stock(); } // 更早那幾批沒存代號，從文字裡找
  function paper() {
    if (S.pick) return; foot(); /* 正在挑的時候，背後備好照片也不要把清單蓋掉 */ const b = $('#s-send .body'), y = b.scrollTop, k = S.pics.length, big = [...INFO.values()].reduce((a, p) => a + (p.n || 0), 0), old = S.range === 'old', h = S.raw ? '長按字，自己選' : S.done ? '複製好了' : old ? `${md(key(S.t))} ${hm(S.t)} 交的` : S.n ? `最近七天，${S.n} 頁` : '還沒有東西';
    b.innerHTML = `<h2>${h}</h2>${S.raw ? `<div class="pre">${esc(S.text)}</div>` : ''}${S.n ? `${S.done ? '' : `<button class="wide" data-copy>${old ? '再複製一次' : '複製'}</button>`}${k ? `<button class="wide" data-share ${S.files ? '' : 'disabled'}>照片 ${k} 張</button>` : ''}${k > TEN ? `<div class="go2">${Array.from({ length: Math.ceil(k / TEN) }, (_, i) => { const a = i * TEN + 1, z = Math.min(k, a + TEN - 1); return `<button data-part="${i}" ${S.files ? '' : 'disabled'}>${i ? '' : '照片 '}${a}${z > a ? `–${z}` : ''}</button>`; }).join('')}</div>` : ''}<div class="go2"><a href="claude://">Claude</a><a href="chatgpt://">ChatGPT</a></div>` : ''}${canPick().length ? '<button class="wide" data-pick>挑幾頁</button>' : ''}
<details${S.open ? ' open' : ''}><summary>其他</summary>
${past.slice(old ? 1 : S.done ? 1 : 0, 5).map(p => `<div class="row"><span>${md(key(p.t))} ${hm(p.t)}，${p.n} 頁</span><button data-old="${past.indexOf(p)}">再拿一次</button></div>`).join('')}
<div class="row"><span>最近七天</span><button data-range="week">拿出來</button></div>
<div class="row"><span>備份</span><button data-back>${S.bk ? '存到檔案' : '做一份'}</button></div><div class="row"><span>放回備份</span><label class="pick">選檔案<input type="file" id="i-back"></label></div>${big > 2e7 ? `<div class="row"><span>照片佔 ${Math.round(big / 1e6)} MB</span><button data-slim>${S.sure ? '再按一次就清' : '交過的只留小圖'}</button></div>` : ''}
<p>刪掉圖示，裡面的東西就沒了。</p></details>`; b.scrollTop = y; b.querySelector('details').ontoggle = e => { S.open = e.target.open; };
  }
  async function copy() {
    const s = S; let ok = false; try { await navigator.clipboard.writeText(s.text); ok = true; } catch { const a = document.createElement('textarea'); a.value = s.text; a.style.cssText = 'position:fixed;top:0;opacity:0'; document.body.append(a); a.select(); a.setSelectionRange(0, 1e7); try { ok = document.execCommand('copy'); } catch { } a.remove(); }
    if (!ok) { s.raw = true; paper(); return say('複製不了，長按字自己選'); } const again = s.range === 'old' || s.done; s.done = true; if (!again) { await mark(s); draw(null); } paper();
  }
  async function mark(s) { // 標成交過。挑到早就交過的，原本的紀錄不動
    const t = Date.now(), L = s.ids.map(i => E.get(i)).filter(e => e && !(s.range === 'pick' && e.sent)); s.back = { t, L, gone }; try { await swap(L.map(e => ({ ...e, sent: t, hm: undefined }))); if (s.range === 'new') { gone = []; await setm('gone', gone); } past = [{ t, n: s.n, text: s.text, pics: s.pics }, ...past].slice(0, 12); await setm('past', past); } catch (e) { console.warn(e); }
  }
  async function unmark(s) { // 分享按了取消：剛剛標的拿掉。字已經複製好了，他可能照樣貼過去，所以留一個按的
    const k = s.back; if (!k) return; s.back = null; try { await swap(k.L.filter(e => E.get(e.id)?.sent === k.t)); if (s.range === 'new') { gone = [...k.gone, ...gone]; await setm('gone', gone); } past = past.filter(p => p.t !== k.t); await setm('past', past); } catch (e) { console.warn(e); } draw(null);
    say('取消了，還沒標', async () => { if (!s.back) { await mark(s); draw(null); } }, '照樣標');
  }
  const swap = async L => { L = L.map(e => { const n = { ...e }; for (const k of ['hm', 'had']) if (!n[k]) delete n[k]; return n; }); if (L.length) await put('e', ...L); L.forEach(e => E.set(e.id, e)); };
  async function flip() { // 挑幾頁裡自己標：有還沒交的就全標成交過；勾的都交過，就標回還沒交
    const L = [...S.pick.on].map(i => E.get(i)).filter(Boolean), up = L.some(e => !e.sent), t = Date.now(), A = L.filter(e => up ? !e.sent : true); if (!A.length) return;
    const N = A.map(e => up ? { ...e, sent: t, hm: !given(e) } : { ...e, sent: null, hm: false, had: !!(e.had || e.sent && !e.hm) }), on = new Set(S.pick.on), show = o => { draw(null); if (S?.pick) { S.pick.on = o; const y = $('#s-send .body').scrollTop; picker(); $('#s-send .body').scrollTop = y; stock(); } };
    try { await swap(N); } catch (e) { return oops(e); } show(new Set()); say(up ? `${A.length} 頁標成交過` : `${A.length} 頁標回還沒交`, async () => { try { await swap(A.filter((e, i) => E.get(e.id)?.sent === N[i].sent)); } catch (e) { return oops(e); } show(on); });
  }
  // 一次太多張，ChatGPT 不會出現在 iPhone 的分享裡（每個 app 自己訂收幾張），所以超過十張多一排分批的；每批按下去字也重新複製，因為 ChatGPT 每次分享都開新對話
  const TEN = 10;
  async function part(n) {
    const s = S, was = s.done, L = (s.files || []).filter(f => Math.floor(f.i / TEN) === n); if (!L.length) return;
    const c = copy(), h = share(L); await c; const r = await h; if (!r) say('這裡不能直接分享照片，加到主畫面以後可以'); else if (r === 'no') { if (!was) await unmark(s); } else if (s.done && s.back === null) { await mark(s); draw(null); }
  }
  async function share(files, title) { const d = { files }; if (!navigator.canShare?.(d)) return false; try { await navigator.share(d); } catch (e) { if (e?.name === 'AbortError') return 'no'; console.warn(e); return false; } return true; }

  // ── 備份：一行一筆，照片也在裡面 ──
  const b64 = buf => new Promise(ok => { const r = new FileReader(); r.onload = () => ok(r.result.split(',')[1]); r.readAsDataURL(new Blob([buf])); }), unb = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)).buffer;
  async function backup() {
    if (S.bk) { const f = S.bk; if (await share([f])) return; const a = document.createElement('a'); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); return; }
    say('做備份中'); const parts = [JSON.stringify({ note: 1, t: Date.now() }) + '\n']; for (const e of E.values()) parts.push(JSON.stringify({ e }) + '\n'); for (const id of INFO.keys()) { const p = await get('p', id), b = await get('b', id); if (p) parts.push(new Blob([JSON.stringify({ p: { ...p, s: await b64(p.s) }, b: b ? await b64(b.b) : null }) + '\n'])); }
    const n = `筆記本備份 ${key(Date.now())}`, f = new File(parts, n + '.json', { type: 'application/json' }); S.bk = navigator.canShare && !navigator.canShare({ files: [f] }) ? new File([f], n + '.txt', { type: 'text/plain' }) : f; paper(); say('做好了，按「存到檔案」');
  }
  async function restore(file) {
    let n = 0, m = 0, buf = '', first = true; const rd = file.stream().getReader(), dec = new TextDecoder(), one = async l => {
      if (!l.trim()) return; const o = JSON.parse(l); if (first) { first = false; if (!o.note) throw new Error('not a backup'); return; }
      if (o.e) { const h = E.get(o.e.id); if (!h || h.u < o.e.u) { await put('e', o.e); E.set(o.e.id, o.e); n++; } } if (o.p && !INFO.has(o.p.id)) { await put('p', { ...o.p, s: unb(o.p.s) }); if (o.b) await put('b', { id: o.p.id, b: unb(o.b) }); INFO.set(o.p.id, { shot: o.p.shot, n: o.b ? o.p.n : 0 }); m++; }
    };
    try { for (; ;) { const { value, done } = await rd.read(); buf += done ? dec.decode() : dec.decode(value, { stream: true }); let i; while ((i = buf.indexOf('\n')) >= 0) { await one(buf.slice(0, i)); buf = buf.slice(i + 1); } if (done) break; } await one(buf); say(`放回 ${n} 頁、照片 ${m} 張`); } catch (e) { console.warn(e); say(n || m ? `放回 ${n} 頁、照片 ${m} 張，後面讀不到了` : '這個檔讀不懂，要選「筆記本備份」'); } draw(null); hand('new');
  }
  async function slim() { if (!S.sure) { S.sure = true; return paper(); } const keep = new Set([...E.values()].filter(e => !e.sent || e.hm).flatMap(e => e.ph).concat(W?.ph || [])), L = [...INFO.keys()].filter(i => !keep.has(i) && INFO.get(i).n); try { await del('b', ...L); for (const i of L) { const p = await get('p', i); await put('p', { ...p, n: 0 }); INFO.set(i, { ...INFO.get(i), n: 0 }); } } catch (e) { return oops(e); } S.sure = false; paper(); say(`${L.length} 張只留小圖了`); }

  // ── 整個月、找 ──
  let mon = day.slice(0, 7); const sheet = id => { for (const s of document.querySelectorAll('.sheet')) s.classList.toggle('on', s.id === 's-' + id); $('#shade').classList.toggle('on', !!id); };
  function month(m) { mon = m; const [y, k] = m.split('-').map(Number), a = new Date(y, k - 1, 1).getDay(), n = new Date(y, k, 0).getDate(), H = {}; for (const e of E.values()) (H[key(e.t)] ||= []).push(e); const f = fresh_().length; const A = r => `<svg viewBox="0 0 24 24"><path d="${r ? 'm9 5 7 7-7 7' : 'm15 5-7 7 7 7'}"/></svg>`;
    $('#s-cal .body').innerHTML = `<div class="mon"><b>${k}</b><span>${y} 年</span><button class="ic" data-m="-1" aria-label="上個月">${A(0)}</button><button class="ic" data-m="1" aria-label="下個月">${A(1)}</button></div><div class="grid">${[...WK].map(w => `<em>${w}</em>`).join('')}${'<span></span>'.repeat(a)}${Array.from({ length: n }, (_, i) => { const d = `${m}-${P2(i + 1)}`, h = H[d]; return `<button data-d="${d}" class="${h ? 'has' : ''}${d === day ? ' sel' : ''}${d === today ? ' today' : ''}">${i + 1}<i${h && whole(h) ? ' class="ok"' : ''}></i></button>`; }).join('')}</div>${f ? `<button class="wide" data-new>還沒交 ${f} 頁</button>` : ''}`; }
  function find() { const q = $('#q').value.trim().toLowerCase(), W = q.split(/\s+/).filter(Boolean), R = W.length ? [...E.values()].filter(e => { const s = e.text.toLowerCase(); return W.every(w => s.includes(w)); }).sort((a, b) => b.t - a.t).slice(0, 80) : []; let d = ''; $('#found').innerHTML = R.map(e => { const k = key(e.t), h = k === d ? '' : `<h3>${full(d = k)}</h3>`; return h + row(e); }).join('') || (q ? '<p>找不到。</p>' : ''); thumbs($('#found')); }

  // ── 按 ──
  $('#b-new').onclick = () => W && (WT.value.trim() || W.ph.length) ? (WT.focus(), shut(true)) : page(null); $('#w-close').onclick = () => shut(); $('#w-more').onclick = menu; WT.addEventListener('input', typed); WT.addEventListener('pointerdown', () => { $('#w-menu').hidden = true; });
  $('#i-photo').addEventListener('change', async e => { const L = [...e.target.files]; e.target.value = ''; await photos(L); }); $('#w-ph').addEventListener('click', e => { const x = e.target.dataset.x, p = e.target.dataset.p; if (x) { W.ph = W.ph.filter(i => i !== x); pics(); hold(); } else if (p) look(W.ph, W.ph.indexOf(p)); });
  $('#w-menu').addEventListener('click', async e => { const d = e.target.dataset; if ('all' in d) { try { await navigator.clipboard.writeText(WT.value); say('複製好了'); } catch { say('複製不了，長按自己選'); } $('#w-menu').hidden = true; } else if ('run' in d) shut(false, true); else if ('gym' in d) { W.gym = !W.gym; reps = null; W.set ||= Date.now(); $('#w-menu').hidden = true; WT.blur(); tool(); } else if ('del' in d) { const w = W, s = WT.value, id = w.id; W = null; await free(); WT.blur(); $('#w').hidden = true; if (id) kill(id); else if (s.trim() || w.ph.length) say('刪掉了', () => { W = { ...w, s }; show(); hold(); }); if (wide.matches) page(null, '', true); } });
  $('#w-tool').addEventListener('click', e => { const d = e.target.dataset; if (d.r) { reps = Math.max(1, reps + +d.r); tool(); } else if ('again' in d) { const g = lastGym(WT.value), L = WT.value.split('\n'); if (!g) return; const l = L[g.i].replace(/\s+$/, ''); L[g.i] = l + (/\/\s*\d+$|[×x*]\s*\d+$/i.test(l) ? ' / ' : ' ') + reps; WT.value = L.join('\n'); W.set = Date.now(); hold(); tool(); } });
  { let x, y; const w = $('#w'); w.addEventListener('touchstart', e => { x = e.touches[0].clientX; y = e.touches[0].clientY; }, { passive: true }); w.addEventListener('touchend', e => { const c = e.changedTouches[0]; if (x < 28 && c.clientX - x > 80 && Math.abs(c.clientY - y) < 60) shut(); }, { passive: true }); } // 從左邊滑回去，跟備忘錄一樣
  $('#run').addEventListener('click', e => e.target.dataset.stop && stop(e.target.dataset.stop));
  const tapE = e => { const b = e.target.closest('button'), d = b?.dataset || {}, r = e.target.closest('.e'), im = e.target.closest('.ph img'); if ('today' in d) go(today); else if (im) { const L = E.get(r.dataset.id).ph; look(L, L.indexOf(im.dataset.p)); } else if (r) return r.dataset.id; }, turn = async id => { if (W && (WT.value.trim() || W.ph.length) && W.id !== id) await shut(); page(id); };
  $('#list').addEventListener('click', e => { const id = tapE(e); if (id) turn(id); }); $('#found').addEventListener('click', e => { const id = tapE(e); if (id) { sheet(); go(key(E.get(id).t)); draw(id); } }); $('#list').addEventListener('keydown', e => { if (e.key === 'Enter' && e.target.classList.contains('e')) turn(e.target.dataset.id); });
  $('#b-date').onclick = () => { month(day.slice(0, 7)); sheet('cal'); }; $('#b-send').onclick = () => hand('new'); $('#b-find').onclick = () => { sheet('find'); $('#q').focus(); find(); }; $('#q').addEventListener('input', find); $('#shade').onclick = () => sheet(); for (const b of document.querySelectorAll('.sheet>.x')) b.onclick = () => { document.activeElement?.blur(); sheet(); };
  $('#s-cal').addEventListener('click', e => { const b = e.target.closest('button'); if (!b) return; if (b.dataset.m) { const [y, m] = mon.split('-').map(Number), d = new Date(y, m - 1 + +b.dataset.m, 1); month(`${d.getFullYear()}-${P2(d.getMonth() + 1)}`); } else if (b.dataset.d) { sheet(); go(b.dataset.d); } else if ('new' in b.dataset) { sheet('send'); pickNew(true); } });
  $('#s-send').addEventListener('click', async e => { const k = S?.pick && e.target.closest('.k'); if (k) return tickPage(k); const b = e.target.closest('button'), d = b?.dataset; if (!d) return; if ('pick' in d) pickNew(); else if ('mark' in d) flip(); else if ('nopick' in d) { S.pick = null; if (S.from) sheet(); else paper(); } else if ('older' in d) { const y = $('#s-send .body').scrollTop; S.pick.n += 60; picker(); $('#s-send .body').scrollTop = y; } else if ('hand' in d) handPick(); else if (d.range) hand(d.range); else if ('copy' in d) copy(); else if (d.part) part(+d.part); else if ('share' in d) { const s = S, h = await share(s.files); if (!h) say('這裡不能直接分享照片，加到主畫面以後可以'); else if (h === true && s.done && s.back === null) { await mark(s); draw(null); } } else if (d.old) { const p = past[d.old]; S = { range: 'old', ...p, files: null }; old(S); copy(); } else if ('back' in d) backup().catch(oops); else if ('slim' in d) slim(); });
  $('#s-send').addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.classList.contains('k')) { e.preventDefault(); tickPage(e.target); } });
  $('#s-send').addEventListener('change', e => { if (e.target.id === 'i-back' && e.target.files[0]) restore(e.target.files[0]); });
  { let x, y; const m = $('#list'); m.addEventListener('touchstart', e => { x = e.touches.length === 1 ? e.touches[0].clientX : null; y = e.touches[0].clientY; }, { passive: true }); m.addEventListener('touchend', e => { if (x == null) return; const dx = e.changedTouches[0].clientX - x, dy = e.changedTouches[0].clientY - y; if (Math.abs(dx) > 70 && Math.abs(dy) < 45) step(dx > 0 ? -1 : 1); }, { passive: true }); }
  document.addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!wide.matches && W) shut(); else if (!$('#view').hidden) $('#view .x').click(); else sheet(); });
  // 鍵盤出來的時候，整頁縮到鍵盤上面
  const vv = self.visualViewport, fit = () => { const kb = vv && vv.height < innerHeight - 120; document.documentElement.classList.toggle('kb', !!kb); const a = $('#app').style; if (kb) { a.setProperty('--vh', vv.height + 'px'); a.top = vv.offsetTop + 'px'; } else { a.removeProperty('--vh'); a.top = ''; if (scrollY) scrollTo(0, 0); } }; vv?.addEventListener('resize', fit); vv?.addEventListener('scroll', fit);
  let left = 0; document.addEventListener('visibilitychange', () => { if (document.hidden) { left = Date.now(); if (W && WT.value) hold(); } else { tick(); if (!W && !busy && Date.now() - left > 6e4 && !$('.sheet.on') && $('#view').hidden) { if (day !== today) { day = today; draw(); } page(null); } // 離開超過一分鐘再打開，又是一頁空白；剛剛才離開的話留在原來的畫面
    reg?.update().catch(() => { }); } }); addEventListener('online', () => draw(null)); addEventListener('offline', () => draw(null)); setInterval(() => { if (!document.hidden) tick(); }, 1000);

  // ── 離線：整頁先存進手機；新版在背後存好，下次打開才換。字型一塊一塊補，沒補完也能用 ──
  let touched = false; for (const e of ['pointerdown', 'keydown', 'input']) addEventListener(e, () => { touched = true; }, { capture: true, passive: true }); let reg = null, next = '', base = '', fresh = false; /* 第一次裝、還沒存好的時候，空白頁上面會說 */ const alone = navigator.standalone === true || matchMedia('(display-mode: standalone)').matches, note = t => { base = t; ready = next ? `ver ${VER} → ${next}　下次打開換上` : t; for (const v of document.querySelectorAll('.ver')) v.textContent = ready; if (fresh) { const [a, b] = t.split('　'); if (!W?.back) $('#w-day').textContent = b ? a : ''; if (!b) fresh = false; } };
  async function offline() {
    if (self !== top || !('serviceWorker' in navigator) || !self.caches) return note(VER.includes('_') ? '' : `ver ${VER}`);
    navigator.serviceWorker.addEventListener('message', e => { if (e.data?.ver) { next = e.data.ver; note(base); } });
    fresh = !navigator.serviceWorker.controller; reg = await navigator.serviceWorker.register('sw.js'); // 打開之後還沒碰過，新版一存好就直接換上；碰過就等下次打開
    let turn = 0; const still = () => !touched && !(W && (WT.value || W.ph.length)), swap = () => { // 喊一次有時候會被漏掉，喊到換好為止；中途他開始寫就停，也不重新整理
      if (turn || !reg.waiting || !navigator.serviceWorker.controller || !still()) return; let n = 0; const go = () => { if (++n > 20 || !still() || !reg.waiting) { clearInterval(turn); turn = 0; } else reg.waiting.postMessage('go'); };
      navigator.serviceWorker.addEventListener('controllerchange', () => { clearInterval(turn); if (still()) location.reload(); }, { once: true }); turn = setInterval(go, 500); go(); }, watch = () => { const n = reg.installing; if (!n) return swap(); /* 存得太快，聽到的時候已經好了 */ n.addEventListener('statechange', () => { if (n.state === 'installed') swap(); }); };
    reg.addEventListener('updatefound', watch); watch(); swap();
    if (!reg.active) note(`正在存進手機，先別關　ver ${VER}`); await Promise.race([navigator.serviceWorker.ready, new Promise((_, no) => setTimeout(() => no(new Error('sw')), 45000))]); navigator.storage?.persist?.().catch(() => { }); note(`ver ${VER}`);
    try { // 字型在背後補，補不到不吵他，下次連網再補；看得到版本就是能用
      const c = await caches.open('note-font'), L = await (await fetch('font/files.json')).json(), have = new Set((await c.keys()).map(r => new URL(r.url).pathname.split('/').pop())), Q = L.filter(f => !have.has(f));
      const lane = async () => { for (let f; f = Q.shift();) { const r = await fetch('font/' + f); if (!r.ok) throw new Error(f); await c.put(new URL('font/' + f, location.href).href, r); } }; await Promise.all([0, 1, 2, 3].map(lane));
    } catch (e) { console.warn('font', e); }
  }
  (async () => {
    try { for (const e of await all('e')) { E.set(e.id, e); } for (const p of await all('p')) INFO.set(p.id, { shot: p.shot, n: p.n }); gone = await getm('gone') || []; past = (await getm('past') || []).map(p => ({ ...p, text: p.text.replace(/^【筆記本】[^\n]*\n下面每[\s\S]*?\n(?=\n━━)/, `【筆記本】${p.n} 頁，照 ${RULE}（共筆或 Google 雲端都有）\n`) })); /* 早一版複製的文字前面有一大段說明，再拿一次時也換短 */ } catch (e) { console.warn(e); mem = { e: new Map(), p: new Map(), b: new Map(), m: new Map() }; }
    const w = [ls.get('note.w'), await Promise.resolve(getm('w')).catch(() => null)].filter(Boolean).sort((a, b) => (b.u || 0) - (a.u || 0))[0], on = w && !w.done && (w.s?.trim() || w.ph?.length) && (!w.id || E.has(w.id)); if (on) { w.ph = (w.ph || []).filter(i => INFO.has(i)); w.lt ||= []; if (w.id) day = key(E.get(w.id).t); }
    const used = new Set([...E.values()].flatMap(e => e.ph).concat(on ? w.ph : [])), lost = [...INFO.keys()].filter(i => !used.has(i)); if (lost.length && !mem) { del('p', ...lost).catch(() => { }); del('b', ...lost).catch(() => { }); lost.forEach(i => INFO.delete(i)); } // 沒人用的照片（刪掉的紀錄留下的）
    const tip = mem ? 'mem' : self !== top ? 'preview' : alone ? '' : 'web'; if (tip) { $('#tip').textContent = TIP[tip]; $('#tip').hidden = false; }
    draw(); if (on) { W = w; show(); } else if (wide.matches) page(null, '', true); else if (!tip || tip === 'preview') page(null); offline().catch(e => { console.warn(e); note(`還沒存進手機，連著網路再打開一次　ver ${VER}`); });
  })();
}
