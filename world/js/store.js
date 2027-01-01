// 公開版的資料：百千報從同一個網站讀，其他是整理好的清單。訪客自己存的東西只在他的手機裡（IndexedDB），不上傳。
export const BASE = new URL('../../', import.meta.url).href, LIVE = 'https://houiooiooo.github.io/hundred/'; // 網站根目錄；分享用的正式網址
export const pad = n => String(n).padStart(2, '0');
export const taipei = (d = new Date()) => new Date(d.getTime() + (d.getTimezoneOffset() + 480) * 6e4);
export const iso = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
export const addDays = (s, n) => { const [y, m, d] = s.split('-').map(Number); return iso(new Date(y, m - 1, d + n)); };
export const today = () => iso(taipei());
export const hourOf = e => { const m = e.at?.match(/(\d+):(\d+)/); return m ? +m[1] + m[2] / 60 : e.h ?? null; };
export const J = u => fetch(u).then(r => { if (!r.ok) throw new Error(u); return r.json(); });
export const hash = s => { let h = 2166136261; for (const c of String(s)) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); h ^= h >>> 13; h = Math.imul(h, 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };

// 每一欄在路邊是什麼東西、整月那頁的小島是什麼顏色
export const SEC = { main: ['反方', 'balance', 'read'], news: ['新聞', 'news', 'read'], now: ['此刻', 'globe', 'car'], lesson: ['意識科學', 'mind', 'body'], craft: ['興趣的藝術', 'art', 'food'], music: ['音樂', 'record', 'music'], tattoo: ['刺青', 'tattoo', 'tattoo'], lit: ['文學', 'book', 'read'], far: ['遠方', 'planet', 'car'], astro: ['塔羅與占星', 'tarot', 'music'], work: ['停留', 'art', 'food'], own: ['百千', 'pen', 'life'], alt: ['反方', 'balance', 'read'] };
const ORDER = ['main', 'news', 'now', 'lesson', 'craft', 'music', 'tattoo', 'lit', 'far', 'astro', 'work', 'own'];
export function digest(id, d, meta = {}) { // 一期的 JSON → 路上要用的幾個字
  const at = id.slice(9, 11) + ':' + id.slice(11, 13), o = { id, at, ed: d.edition === 'night' ? 'night' : d.special ? 'sp' : 'day', no: +d.issue_no || meta.issue_no || null, art: d.art || null, o: d.opening || '', it: [] }; if (d.special) o.t = d.special;
  if (Array.isArray(d.items)) d.items.forEach((x, i) => x.title && x.public !== false && o.it.push(['n' + (i + 1), x.tag || '夜刊', x.title]));
  const seen = new Set(); for (const k of [...(d.order || []), ...ORDER]) { const x = d[k]; if (seen.has(k) || !x || typeof x !== 'object' || !x.title || x.public === false) continue; seen.add(k); o.it.push([k, d.special && x.tag ? x.tag : (SEC[k]?.[0] || x.tag || ''), x.title]); } return o;
}

let db = null; const open = () => db ||= new Promise((ok, no) => { const q = indexedDB.open('baiqian-world-public', 1); q.onupgradeneeded = () => q.result.createObjectStore('kv'); q.onsuccess = () => ok(q.result); q.onerror = () => no(q.error); });
const kv = async (mode, f) => { const d = await open(); return new Promise((ok, no) => { const t = d.transaction('kv', mode), r = f(t.objectStore('kv')); t.oncomplete = () => ok(r?.result); t.onerror = t.onabort = () => no(t.error); }); };

export const store = {
  local: true, // 訪客的東西只存在他自己的手機（排圖看這個決定存哪裡）
  issues: [], by: {}, dates: [], subs: new Set(), driveState: 'none',
  on(f) { this.subs.add(f); return () => this.subs.delete(f); }, emit(w) { this.subs.forEach(f => f(w)); },
  async init() {
    const [cat, dog, ev, pics] = await Promise.all([this.press(), J('data/dog.json').catch(() => ({ log: [], pics: [] })), J('data/events.json').catch(() => []), J('data/gallery.json').catch(() => ({ p: [], t: [] }))]);
    this.issues = cat.issues; this.dog = dog; this.events = ev; this.gallery = pics; this.index(); const fresh = this.pull(); // 清單之後才出的新刊，直接讀網站
    await Promise.race([fresh, new Promise(r => setTimeout(r, 2600))]); this.ready = true; this.emit('ready'); fresh.then(n => { if (n) this.emit('day'); });
  },
  async press() { this.en = self.bwLang?.get() === 'en'; const [c, o] = await Promise.all([J(`data/press${this.en ? '-en' : ''}.json`).catch(() => ({ issues: [] })), this.en ? J('books/own-en.json').catch(() => null) : null]); this.own = o; return c; }, // 英文讀英文版的標題，讀的也是英文版的頁；百千欄的題名和內文用書櫃裡的英文（own：中文題名 → [英文題名, 代號, 書名]，reader.js 換內文）
  async lang() { const c = await this.press(); this.issues = c.issues; this.index(); return this.pull(); },
  async pull() { try { const ix = (await J(BASE + 'news/issues/index.json')).issues, have = new Set(this.issues.map(p => p.id)), mine = ix.filter(p => this.en ? p.lang === 'en' || !ix.some(q => q.id === p.id + '-en') : p.lang !== 'en'), nu = mine.filter(p => !have.has(p.id)).slice(-12); const L = (await Promise.all(nu.map(p => J(`${BASE}news/issues/${p.id}.json`).then(d => digest(p.id, d, p)).then(o => { if (this.en && p.lang !== 'en') o.it.forEach(q => { q[1] = 'Chinese only'; }); return o; }).catch(() => null)))).filter(p => p?.it.length); if (L.length) { this.issues.push(...L); this.index(); } return L.length; } catch { return 0; } },
  index() { if (this.own) for (const p of this.issues) if (p.id.endsWith('-en')) { p.t = this.own[p.t]?.[0] || p.t; p.it.forEach(q => { q[2] = this.own[q[2]]?.[0] || q[2]; }); } this.issues.sort((a, b) => a.id < b.id ? -1 : 1); this.by = {}; for (const p of this.issues) (this.by[`${p.id.slice(0, 4)}-${p.id.slice(4, 6)}-${p.id.slice(6, 8)}`] ??= []).push(p); this.dates = Object.keys(this.by).sort(); },
  last() { const T = today(); return [...this.dates].reverse().find(d => d <= T) || this.dates[this.dates.length - 1] || T; }, // 今天還沒出刊，就停在最新一期
  near(d, n) { const i = this.dates.indexOf(d); if (i >= 0) return this.dates[i + n] || null; return n > 0 ? this.dates.find(x => x > d) || null : [...this.dates].reverse().find(x => x < d) || null; },
  day(date) { // 一天的路：先是封面，再來每一篇，中間有一張畫、丸丸的事、公開活動
    const L = this.by[date] || [], out = []; for (const p of L) { out.push({ id: 'press-' + p.id, kind: ['press'], g: 'read', n: p.o || p.t || p.it[0]?.[2] || '百千報', press: p }); p.it.forEach(([k, s, t]) => { const S = p.ed === 'night' ? [s, 'lantern', 'music'] : SEC[k] || [s, 'book', 'read']; out.push({ id: `${p.id}-${k}`, kind: [S[1]], g: S[2], n: t, sec: s || S[0], art: { p, k } }); }); }
    if (!out.length) return out; const put = (f, e) => out.splice(Math.max(1, Math.round(out.length * f)), 0, e), P = this.gallery.p, h = hash(date + 'p');
    if (P.length) { const q = P[Math.floor(h * P.length)]; put(.38, { id: 'pic-' + date, kind: ['frame'], g: 'food', n: '', sec: '畫作', pic: q }); }
    const w = this.dog.log.filter(q => q.d === date), D = this.dog.pics; if (w.length) put(.72, { id: 'dog-' + date, kind: ['dog'], g: 'dog', n: w.map(q => q.x).join('；'), sec: '丸丸', dog: true }); else if (D.length) put(.72, { id: 'dogp-' + date, kind: ['frame'], g: 'dog', n: '', sec: '丸丸', pic: D[Math.floor(h * 97) % D.length], dog: true });
    for (const e of this.events) if (e.d === date) put(.9, { id: 'ev-' + date, kind: [e.k || 'speaker'], g: 'music', n: e.t, sec: e.s || '活動', url: e.u });
    out.forEach((e, i) => { e.h = 7.4 + (out.length > 1 ? i / (out.length - 1) : 0) * 13.2; }); return out;
  },
  month(m) { const o = {}; for (const d of this.dates) if (d.startsWith(m)) o[d] = this.day(d).filter(e => !/press|frame/.test(e.kind[0])); return o; },
  plans() { return []; },
  // 訪客自己的東西
  async list(name) { try { const ks = await kv('readonly', s => s.getAllKeys()), L = []; for (const k of ks || []) if (String(k).startsWith(name + '/')) { const v = await kv('readonly', s => s.get(k)); if (v) L.push({ id: k.slice(name.length + 1), ...v }); } return L; } catch { return []; } },
  async put(name, id, data) { try { await kv('readwrite', s => s.put(JSON.parse(JSON.stringify(data)), `${name}/${id}`)); return true; } catch (e) { console.warn(e); return false; } },
  async drop(name, id) { try { await kv('readwrite', s => s.delete(`${name}/${id}`)); return true; } catch { return false; } },
};
