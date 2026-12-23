// 寄信給百千：桌上的信封。訪客寫一封，寄到百千的信箱，只有他看得到，不公開。
// 跟網站的預約表單走同一條路（Formspree）。中英跟網站共用 hundred-lang。
import { openSheet, esc } from './app.js';
import { track } from './book.js';

const ENDPOINT = 'https://formspree.io/f/mreyadad', K = 'hundred-lang', DRAFT = 'hundred-letter';
const W = {
  zh: { h: '寄信給百千', sub: 'A letter to Hundred', ph: '想跟我說的話⋯', name: '署名（可不填）', back: '怎麼回你（可不填，Email、IG 或 LINE）', send: '寄出', small: '我會讀每一封，但不一定每封都回。', empty: '信還是空的。', sending: '寄出中⋯', done: '寄出了', doneP: '信已經在路上。謝謝你寫給我。', again: '再寫一封', fail: '沒寄出去，再按一次；或寄到 monbaician@gmail.com。', sw: 'EN', swL: 'Switch to English' },
  en: { h: 'A letter to Hundred', sub: '寄信給百千', ph: 'Whatever you want to tell me…', name: 'Your name (optional)', back: 'How to reply (optional: email, IG or LINE)', send: 'Send', small: 'I read every letter, but may not reply to each one.', empty: 'The letter is still empty.', sending: 'Sending…', done: 'Sent', doneP: 'Your letter is on its way. Thank you for writing.', again: 'Write another', fail: 'It didn’t go through. Try again, or write to monbaician@gmail.com.', sw: '中', swL: '切換成中文' },
};
function lang() { let l = null; try { l = localStorage.getItem(K); } catch { } if (l === 'zh' || l === 'en') return l; const L = navigator.languages?.length ? navigator.languages : [navigator.language || '']; return L.some(x => /^zh/i.test(x || '')) ? 'zh' : 'en'; }
const keep = d => { try { d ? sessionStorage.setItem(DRAFT, JSON.stringify(d)) : sessionStorage.removeItem(DRAFT); } catch { } };
const draft = () => { try { return JSON.parse(sessionStorage.getItem(DRAFT) || 'null') || {}; } catch { return {}; } };
const SEAL = '<svg class="lt-seal" viewBox="0 0 40 40" aria-hidden="true"><circle cx="20" cy="20" r="17"/><path d="M13 14v12M27 14v12M13 20h14"/></svg>';

export function open(close) {
  let l = lang(); const d = draft(), b = openSheet('<div class="lt"></div>', close), el = b.querySelector('.lt'); track('world_letter_open');
  const draw = (sent) => {
    const w = W[l]; el.innerHTML = `<button type="button" class="lt-sw" aria-label="${w.swL}">${w.sw}</button><h2>${w.h}</h2><span class="lt-sub">${w.sub}</span>` + (sent ? `<div class="lt-env sent">${SEAL}</div><p class="lt-done"><b>${w.done}</b>${w.doneP}</p><div class="cta"><button type="button" class="pill" data-again>${w.again}</button></div>`
      : `<form class="lt-f" novalidate><div class="lt-env"><textarea name="msg" rows="7" maxlength="5000" aria-label="${w.ph}" placeholder="${w.ph}">${esc(d.msg || '')}</textarea>${SEAL}</div><input name="name" maxlength="80" autocomplete="name" aria-label="${w.name}" placeholder="${w.name}" value="${esc(d.name || '')}"><input name="back" maxlength="160" aria-label="${w.back}" placeholder="${w.back}" value="${esc(d.back || '')}"><div class="lt-hp" aria-hidden="true"><input name="_gotcha" tabindex="-1" autocomplete="off"></div><div class="lt-go"><button class="pill dark" type="submit">${w.send}</button><p class="lt-st" role="status"></p></div><p class="lt-small">${w.small}</p></form>`);
    el.querySelector('.lt-sw').onclick = () => { l = l === 'zh' ? 'en' : 'zh'; try { localStorage.setItem(K, l); } catch { } draw(sent); };
    if (sent) return void (el.querySelector('[data-again]').onclick = () => draw(false));
    const f = el.querySelector('form'), st = el.querySelector('.lt-st'), btn = f.querySelector('[type=submit]'), v = n => f.elements[n].value.trim();
    f.oninput = () => { Object.assign(d, { msg: f.elements.msg.value, name: f.elements.name.value, back: f.elements.back.value }); keep(d); };
    f.onsubmit = e => {
      e.preventDefault(); const msg = v('msg'); if (!msg) { st.className = 'lt-st err'; st.textContent = w.empty; f.elements.msg.focus(); return; }
      const fd = new FormData(); fd.append('信', msg); if (v('name')) fd.append('署名', v('name')); if (v('back')) fd.append('回信方式', v('back')); fd.append('來自', '百千世界'); fd.append('_gotcha', f.elements._gotcha.value);
      fd.append('_subject', '百千世界來信｜' + (v('name') || (l === 'zh' ? '沒有署名' : 'unsigned')));
      btn.disabled = true; st.className = 'lt-st'; st.textContent = w.sending;
      fetch(ENDPOINT, { method: 'POST', body: fd, headers: { Accept: 'application/json' } }).then(r => { if (!r.ok) throw new Error(r.status); for (const k in d) delete d[k]; keep(null); track('world_letter_sent'); draw(true); })
        .catch(() => { btn.disabled = false; st.className = 'lt-st err'; st.textContent = w.fail; });
    };
  };
  draw(false); return b;
}
