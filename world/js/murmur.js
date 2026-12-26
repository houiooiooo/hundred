// 百千世界平常的聲音：遠遠的風、晚上的蟲，和開車、碰到東西、開關頁面。
// 主編 2026-12-24：「現在安靜的太大聲了」「不用太複雜」。跟詩神的聲音（relic-voice.js）同一種做法：全部用算的，沒有錄音檔。
// 單音拿掉了，不要加回去（主編 2026-12-24：「拿掉單音」「百千的書那座島還是有單音？」）：自己隔一陣子響一顆的、遇到角色亮出篇名時的那顆琴、下雪起霧時底下一直響的兩個音。車子撞到東西、路邊東西冒出來那顆很輕的木頭音，他說留著。
// 這裡只看、不改別人的東西：每一格讀 world 的狀態，自己決定要出什麼聲音。裏表同一份。
import { room as R, voice } from './relic-voice.js';
import { stage } from './stage.js';

const clamp = (v, a = 0, b = 1) => v < a ? a : v > b ? b : v, rnd = (a, b) => a + Math.random() * (b - a), damp = (a, b, k, dt) => a + (b - a) * (1 - Math.exp(-k * dt)), on = (a, b, x) => { x = clamp((x - a) / (b - a)); return x * x * (3 - 2 * x); };
const mem = { get() { try { return localStorage.getItem('bw.mute') === '1'; } catch { return false; } }, set(v) { try { localStorage.setItem('bw.mute', v ? '1' : '0'); } catch { } } };

// 在哪裡：[環境多大聲, 悶不悶（高音留到多少）]。沒寫到的頁面（試貼、聲音、DJ 台、合成獸）整個安靜，讓給它們。
// 家裡沒有環境音（主編 2026-12-24：「表裏世界的家裡都給我安靜不要環境音」），不是調小，是沒有；從家裡點開的照片、書、畫也一樣，走回路上才有。
// 但不是無聲室：他自己點的、翻的、碰的都有小小一聲（同一天：「在家裡點開東西可以有音效啊」「我們之前說主動的可以不是嗎」），看 hands()
const PLACE = { road: [1, 9000], month: [.75, 5000], home: [0, 1500], gym: [.45, 1100], isle: [.6, 3800], page: [.42, 1200] }, SOFT = ['tarot', 'stars', 'books', 'art', 'ink', 'diary', 'wall'];
const WOOD = [440, 493.9, 554.4, 659.3, 740, 880, 987.8]; // 路邊的東西，一樣一顆

const HUM = .016; // 查理多大聲

export function murmur({ S, world, stage, busy = () => false }) {
  let N = null, mute = mem.get(), where = '', T = 0, last = 0, gone = 0, gust = .4, gustTo = .5, gustAt = 0, bird = 9, hush = 1, seen = new WeakSet(), tap = -9, holding = null, hops = new Map(), pace = 0, near = 0, ant = null, lid = 1, isle = null, swapped = false, bell = 0, inn = false, ride = 0;

  // ── 一直在的 ──
  function loop(sec, f) { const c = R.c, sr = c.sampleRate, n = sec * sr | 0, b = c.createBuffer(1, n, sr); f(b.getChannelData(0), sr, n); const s = c.createBufferSource(); s.buffer = b; s.loop = true; s.start(0, Math.random() * sec); return s; }
  const cricket = (sec, f, hz, n, gap) => loop(sec, (d, sr, N_) => { let t = .1; while (t < sec - 1.2) { const m = n + (Math.random() * 2 | 0), a = rnd(.6, 1); for (let k = 0; k < m; k++) { const i0 = (t + k / hz) * sr | 0, L = sr * .62 / hz | 0, q = f * rnd(.995, 1.005); for (let i = 0; i < L && i0 + i < N_; i++) d[i0 + i] += Math.sin(i / L * Math.PI) ** 2 * Math.sin(6.28318 * q * i / sr) * a * (.6 + .4 * k / m); } t += m / hz + (Math.random() < .2 ? rnd(1.2, 2.6) : rnd(gap, gap * 1.5)); } }); // 一隻：叫幾下，停一停
  const rain = () => loop(7.3, (d, sr, n) => { for (let k = 0; k < 520; k++) { const i0 = Math.random() * (n - 3000) | 0, L = sr * rnd(.004, .016) | 0, f = rnd(1400, 5200), a = Math.random() ** 3; for (let i = 0; i < L; i++) d[i0 + i] += a * Math.exp(-5 * i / L) * Math.sin(6.28318 * f * (1 + i / L * .3) * i / sr); } });
  function build() {
    const { c, G, F, P, noise, lfo, send } = R, bed = G(0), door = F('lowpass', 9000, .3), L = {}, put = (k, g) => { L[k] = g; g.connect(door); return g; }; door.connect(bed); send(bed, .35); const sky = G(1); send(sky, 1);
    { const a = noise(true, .6), f = F('lowpass', 520, .3), g = put('air', G(0)); a.connect(f).connect(g); lfo(.047, 140, f.frequency); } // 遠遠的城市
    { const a = noise(true, .9), f = F('bandpass', 1100, .45), g = put('wind', G(0)); a.connect(f).connect(g); L.windF = f.frequency; } // 風過樹葉
    { const g = put('bugs', G(0)); for (const [q, p, a] of [[cricket(6.7, 4180, 31, 3, .55), -.55, .5], [cricket(9.1, 4630, 27, 4, .8), .5, .34], [cricket(11.3, 3350, 44, 12, 2.2), .1, .2]]) q.connect(G(a)).connect(P(p)).connect(g); }
    { const a = noise(true, .8), b = noise(true, 1), f = F('bandpass', 620, .6), h = F('bandpass', 1700, .8), q = G(.3), m = G(.6), g = put('lake', G(0)); a.connect(f).connect(m).connect(g); b.connect(h).connect(q).connect(g); lfo(.19, .34, m.gain); lfo(.13, .22, q.gain); lfo(.11, 160, f.frequency); }
    { const a = noise(true, .7), b = noise(true, 1), f = F('lowpass', 560, .4), h = F('bandpass', 1900, .5), m = G(.6), q = G(.05), g = put('sea', G(0)); a.connect(f).connect(m).connect(g); b.connect(h).connect(q).connect(g); lfo(.083, 260, f.frequency); lfo(.083, .3, m.gain); lfo(.061, .035, q.gain); }
    { const a = noise(true, 1.1), f = F('highpass', 2600, .4), h = F('lowpass', 7000, .4), g = put('rain', G(0)); a.connect(f).connect(h).connect(G(.16)).connect(g); rain().connect(G(.5)).connect(g); }
    { const g = put('snow', G(0)), a = noise(true, .45), f = F('lowpass', 700, .2); a.connect(f).connect(g); }
    // 查理：不寫實，是一團柔柔的低鳴，跟詩神那些音同一個調。只有正弦波，沒有雜訊（主編：「引擎聲還是沙沙的」「有點夢幻的空間或許有一些些就好了」）
    const car = { mot: G(0), up: G(.3), o: [], turn: null }, warm = F('lowpass', 620, .3), sway = G(.86); { for (const [q, a, up] of [[82.4, .5, 0], [164.8, .85, 0], [247.2, .6, 1], [329.6, .42, 1], [494.4, .09, 1]]) for (const k of [-1, 1]) { const o = R.osc('sine', q), g = G(a * .5), p = P(k * .4); o.q = q * (1 + k * .0011); o.connect(g).connect(p).connect(up ? car.up : warm); lfo(rnd(.07, .19), a * .2, g.gain); car.o.push(o); } car.up.connect(warm); car.turn = lfo(3, .1, sway.gain); warm.connect(sway).connect(car.mot); send(car.mot, .8); }
    // 貓的機車：比查理小聲、高一點，一樣只有柔柔的正弦波；騎著才有（主編 2026-12-26：貓「好像可以騎機車」）
    const moto = { g: G(0), o: [], put: null, up: G(.25) }, mw = F('lowpass', 760, .3), ms = G(.72); { for (const [q, a, up] of [[110, .7, 0], [220, .8, 0], [330, .4, 1], [440, .24, 1]]) for (const k of [-1, 1]) { const o = R.osc('sine', q), g = G(a * .5); o.q = q * (1 + k * .0016); o.connect(g).connect(up ? moto.up : mw); moto.o.push(o); } moto.up.connect(mw); moto.put = lfo(8, .24, ms.gain); mw.connect(ms).connect(moto.g); send(moto.g, .45); }
    N = { bed, door, L, car, sky, moto };
  }

  // ── 一下就過的 ──
  const wood = (f, v, pan = 0) => R.ping(f, v, .42, pan, .55, [[1, 1], [3.93, .16], [9.2, .03]]), thud = (v, pan = 0) => { R.burst(230, 85, .13, v, .8, 'lowpass', pan, .25); R.burst(900, 420, .05, v * .22, .8, 'bandpass', pan, .3); };
  function chirp() { // 很遠的一隻鳥：兩三聲，大半是回音
    const { c, G, P, osc, F } = R, p = P(rnd(-.8, .8)), h = F('lowpass', 3400, .3), f = rnd(1900, 2700), n = 2 + (Math.random() * 3 | 0), v = rnd(.006, .012); h.connect(p); p.connect(N.sky); let t = c.currentTime + .05; for (let i = 0; i < n; i++) { const d = rnd(.07, .15), a = f * rnd(.94, 1.12), o = osc('sine', a), g = G(0); o.frequency.setValueAtTime(a, t); o.frequency.exponentialRampToValueAtTime(a * rnd(1.08, 1.22), t + d * .4); o.frequency.exponentialRampToValueAtTime(a * rnd(.82, .95), t + d); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + d * .3); g.gain.linearRampToValueAtTime(0, t + d); o.connect(g).connect(h); o.stop(t + d + .1); t += d + rnd(.05, .16); }
  }
  function touched(o, sp) { // 車開過去，路邊的東西讓開
    const k = clamp(sp / 9, .25, 1), d = world.d, pan = clamp(((o.x - d.x) * Math.cos(d.yaw) - (o.z - d.z) * Math.sin(d.yaw)) * .3, -.6, .6), kind = o.in?.e.k;
    if (kind === 'grass') return R.burst(rnd(1300, 1800), 700, .2, .014 * k, .5, 'bandpass', pan, .5); if (kind === 'stone') return wood(rnd(240, 280), .05 * k, pan); if (kind) { R.burst(rnd(2300, 3100), 900, .34, .13 * k, .45, 'bandpass', pan, .4); return void setTimeout(() => R.c && R.burst(3300, 1600, .3, .05 * k, .5, 'bandpass', pan, .5), 130); }
    if (o.m && o.spot && o.m === o.spot.coins) return [0, 60, 135].forEach((t, i) => setTimeout(() => voice.hit('jingle', .02 * k / (1 + i * .5)), t)); if (o.spot) return wood(WOOD[(o.spot.i * 3 + 1) % WOOD.length], .055 * k, pan); if (o.r < .2) return R.ping(612, .03 * k, 1.1, pan, .7, [[1, 1], [2.32, .5], [4.25, .2]]); thud(.2 * k, pan);
  }
  const paper = up => up ? R.burst(1500, 3400, .15, .042, .5, 'bandpass', 0, .35) : R.burst(2300, 900, .13, .03, .5, 'bandpass', 0, .3);
  const ready = () => N && !R.rest && R.c?.state === 'running' && hush > .02;
  const may = (gap = .07) => { if (!ready() || T - tap < gap) return false; tap = T; return true; };

  // ── 在哪裡 ──
  function spot() { const v = stage.view; if (busy()) return 'off'; if (v?.md && v.hero) return 'isle'; if (S.page === 'hall') return 'home'; if (S.page !== 'today') return SOFT.includes(S.page) ? inn ? 'home' : 'page' : 'off'; return (inn = !!(S.home || S.homeBusy)) ? 'home' : S.gym ? 'gym' : S.mode === 'month' ? 'month' : 'road'; }

  function frame(ms) {
    requestAnimationFrame(frame); const dt = Math.min(.4, (ms - last) / 1000); last = ms; T += dt; const w = spot(); if (w !== where) moved(w);
    if (!R.c || R.rest) return; if (where === 'off') { if ((gone += dt) > 1.4) { R.rest = true; return; } } else gone = 0; if (R.c.state !== 'running') return; if (!N) { if (where === 'off') return; build(); }
    events(); hands(); if ((slow += dt) > .08) { levels(slow); slow = 0; }
  }
  let slow = 0;
  function levels(dt) {
    const still = where === 'home', { L, car, bed, door } = N, { to } = R, d = world.d, isle_ = where === 'isle', md = where === 'isle' ? stage.view.md : null, [g, cut] = PLACE[where] || [0, 1200], held = document.getElementById('app').classList.contains('held'); hush = damp(hush, held ? .16 : 1, held ? 5 : 1.1, dt); // 拿起詩神的東西，這邊讓開
    to(bed.gain, g * hush * (where === 'road' && world.trip.y(d.x, d.z) > .05 ? .36 : .6), still ? .22 : where === 'off' ? .3 : 1.1); to(N.sky.gain, still ? 0 : 1, .15); to(door.frequency, cut, .5);
    if (T > gustAt) { gustAt = T + rnd(4, 11); gustTo = Math.random() ** 1.6; } gust = damp(gust, gustTo, .35, dt);
    const h = world.hour ?? 12, dark = md ? md.dark ? 1 : 0 : on(.55, 1, world.sky?.lamp ?? (h < 6 || h > 18 ? 1 : 0)), out = md ? 0 : 1, wx = md?.w; // 島上有自己的天氣
    to(L.air.gain, out * (.085 - .015 * dark), 1.5); to(L.wind.gain, out * (.014 + .085 * gust * gust * (1 - .35 * dark)), .8); to(L.windF, 900 + 700 * gust, 1);
    to(L.bugs.gain, dark * out * .1 * clamp(1.25 - gust), 2); to(L.sea.gain, md ? (.075 + .05 * md.wave) * (wx === 'rain' || wx === 'snow' || wx === 'mist' ? .35 : 1) : 0, 2); to(L.rain.gain, wx === 'rain' ? .08 : 0, 2); to(L.snow.gain, wx === 'snow' || wx === 'mist' ? .09 : 0, 2); // 島上只留一層：平常是浪，下雨下雪就換成雨雪、浪退到後面
    { const K = world.day?.lake; let e = 1e3; if (K && where === 'road') e = Math.hypot(Math.max(0, Math.abs(d.x - K.x) - K.hx), Math.max(0, K.z0 - d.z, d.z - K.z1)); to(L.lake.gain, .11 * clamp(1 - e / 9) ** 2, .5); } // 靠近湖才聽得到水
    // 查理
    const drive = (where === 'road' || world.isle && where === 'isle') && !S.car, sp = drive ? Math.min(13, Math.abs(d.v)) : 0; // 起步慢慢浮上來、音滑到準；越快越亮一點；停下來滑下去、淡掉
    pace = damp(pace, sp, sp > pace ? 1.5 : 1, dt); near = damp(near, sp > .3 ? .4 + .6 * clamp(sp / 9) : 0, sp > .3 ? 1.6 : 1.1, dt); const tune = (isle_ ? .891 : 1) * 2 ** (-3 * (1 - on(0, 5, pace)) / 12); for (const o of car.o) to(o.frequency, o.q * tune, .15); to(car.up.gain, .3 + .7 * clamp(pace / 11), .3); to(car.turn.frequency, 1.6 + pace * .22, .4); if (still) near = 0; to(car.mot.gain, near * hush * HUM, .25);
    { const m = isle_ ? stage.view.moto : null, v = m?.on ? Math.min(12, m.v) : 0, o = N.moto; ride = damp(ride, v, v > ride ? 3 : 2, dt); for (const q of o.o) to(q.frequency, q.q * (.8 + .055 * ride), .12); to(o.put.frequency, 7 + ride * 1.5, .2); to(o.up.gain, .2 + .5 * clamp(ride / 12), .2); to(o.g.gain, (m?.on ? .3 + .7 * clamp(ride / 7) : 0) * hush * HUM * .7, m?.on ? .3 : .5); }
    if (out && dark < .15 && (bird -= dt) < 0) { bird = rnd(14, 46); if (where === 'road' || where === 'month') chirp(); }
  }
  function events() { // 這一格發生了什麼
    const live = where === 'road' || where === 'isle', d = world.d, sp = Math.abs(d.v);
    if (where === 'road') {
      for (const o of world.wob.values()) if (!seen.has(o) && (o.hit || o.o.soft && o.on)) { seen.add(o); if (sp > .7 && may(o.o.soft ? .16 : .07)) touched(o.o, sp); }
      for (const p of world.day?.spots || []) if (p.born && p.pop < 1 && !seen.has(p)) { seen.add(p); if (sp > .3 && may(.09)) wood(WOOD[(p.i * 3 + 1) % WOOD.length], .02, clamp((p.pos.x - d.x) * .12, -.5, .5)); } // 路邊的東西冒出來
      const q = world.antT; if (q != null) { if (ant != null && Math.abs(q - ant) > .02 && !world.antOn) { world.antOn = 1; if (may(0)) mast(q > ant); } else if (Math.abs(q - ant) < .001) world.antOn = 0; ant = q; } // 電動天線
    }
    if (live) {
      const H = world.holding; if (H !== holding) { if (H && may(0)) voice.hit('lift'); holding = H; } for (const m of world.pets) { const h = m.hop, o = hops.get(m); if (o && !h && may(0)) thud(m.mode === 'ride' ? .2 : .11); hops.set(m, h); } // 拎起來、跳上車、落地
      const s = world.trip.swapped; if (s !== swapped) { swapped = s; if (s && may(0)) { R.burst(3200, 480, .75, .13, .45, 'bandpass', 0, .7); setTimeout(() => R.c && R.burst(260, 90, .3, .16, .7, 'lowpass', 0, .5), 260); } } // 過書脊：翻一大頁
    }
    if (where === 'isle') { const v = stage.view.bv || 0; if (v > 3 && bell < 3 && may(0)) R.ping(293.7, .05, 5, .2, 1, [[1, 1], [2.4, .6], [3, .4], [4.5, .25], [.5, .5]]); bell = v; }
    if (S.home) { const v = window.__bw?.homeView?.(), q = v?.lid ?? 1; if (q < lid && q < .1 && may(0)) { R.burst(170, 420, .5, .42, 1.4, 'bandpass', -.1, .5); R.burst(500, 1700, 1.1, .1, .5, 'bandpass', 0, .7); } lid = q; } else lid = 1; // 屋頂掀開
  }
  // 家裡的手：點東西、翻照片、舉相機、換水、換頁，都用原本就有的紙聲和輕輕一碰，不另外做音色。只看畫面變了沒有
  let aim = '', pg = '', pv = -1, cam = null, dn = false, wet = false; const touch = (v = .06) => R.burst(900, 420, .09, v, .8, 'bandpass', 0, .25), turn = () => R.burst(3000, 1000, .2, .035, .5, 'bandpass', rnd(-.25, .25), .35), $ = q => document.querySelector(q);
  function drip() { const { c, G, osc, send } = R, t = c.currentTime, o = osc('sine', 560), g = G(0); o.frequency.setValueAtTime(560, t); o.frequency.exponentialRampToValueAtTime(1480, t + .07); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.028, t + .004); g.gain.exponentialRampToValueAtTime(.0001, t + .13); send(o.connect(g), .8); o.stop(t + .2); } // 詩稿那滴水，小聲一點
  function hands() {
    if (where !== 'home') { aim = ''; pg = S.page; pv = -1; cam = null; dn = wet = false; return; }
    const V = S.home ? window.__bw?.homeView?.() : null, a = V ? `${V.tgW.x.toFixed(2)},${V.tgW.z.toFixed(2)}` : '', p = S.page, k = $('#pv:not([hidden]) .pv-s') || $('.wk-v .wk-t'), n = k ? Math.round(k.scrollLeft / (k.clientWidth || 1)) : -1, C = $('#cam.on'), m = !!C?.querySelector('.cam-m.dn'), w = !!V?.mid?.busy();
    if (p !== pg && pg && may(.2)) R.burst(700, 380, .09, .05, .8, 'bandpass', 0, .4);
    if (n !== pv && may(.1)) pv < 0 ? paper(true) : n < 0 ? paper(false) : turn();
    if (!!C !== !!cam && may(.1)) C ? paper(true) : paper(false); else if (C && m && !dn && may(.1)) turn();
    if (w && !wet && may(0)) drip();
    if (a !== aim && a && aim && !V?.quiet && may(.2)) touch(a === '0.00,0.00' ? .03 : .06);
    aim = a; pg = p; pv = n; cam = C; dn = m; wet = w;
  }
  document.addEventListener('click', e => { if (where !== 'home' || S.page === 'tarot' || S.page === 'diary' || !e.target.closest?.('button,a,[data-i]') || e.target.closest('#nav,#b-mute')) return; setTimeout(() => { if (where === 'home' && may(.25)) touch(.045); }, 110); }, true); // 其他按得到的：前一天、清單、分頁。剛剛已經響過就不再響；塔羅和日記本本來就有自己的紙聲
  function mast(up) { const { c, G, F, osc, send } = R, t = c.currentTime, o = osc('sawtooth', 150), f = F('bandpass', 1150, 1.3), g = G(0); o.frequency.setValueAtTime(up ? 118 : 150, t); o.frequency.linearRampToValueAtTime(up ? 152 : 124, t + 1); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.014, t + .07); g.gain.setValueAtTime(.014, t + .95); g.gain.linearRampToValueAtTime(0, t + 1.06); send(o.connect(f).connect(g), .15); o.stop(t + 1.2); setTimeout(() => ready() && R.burst(1900, 1100, .025, .05, 1.4, 'bandpass', 0, .2), 1040); }
  function moved(w) { const a = where; where = w; place(); if (w !== 'off') { gone = 0; if (!mute && R.rest) R.rest = false; } if (a && w !== 'isle' && a !== 'isle' && may(.2)) R.burst(700, 380, .09, .05, .8, 'bandpass', 0, .4); }

  // ── 靜音鍵：平常在右上角那排最左邊，到了島上跟著過去 ──
  const btn = Object.assign(document.createElement('button'), { id: 'b-mute', className: 'ic', innerHTML: '<svg viewBox="0 0 24 24"><path d="M4 9.700v4.600h3.100L11.500 18V6L7.100 9.700Z"/><path class="on" d="M14.800 9.300a4 4 0 0 1 0 5.400M17.400 6.900a7.400 7.400 0 0 1 0 10.200"/><path class="off" d="m15 9.700 5 4.900M20 9.700l-5 4.900"/></svg>' }); document.head.append(Object.assign(document.createElement('style'), { textContent: '#b-mute[aria-pressed=true] .on{display:none}' }));
  function place() { const bq = where === 'isle' && document.querySelector('.bq'), at = bq || document.querySelector('#p-today .tools'); if (at && btn.parentNode !== at) { at.prepend(btn); btn.style.right = bq ? bq.classList.contains('isle') ? '112px' : '62px' : ''; } }
  function label() { btn.setAttribute('aria-pressed', mute); btn.setAttribute('aria-label', mute ? '打開聲音' : '關掉聲音'); }
  btn.onclick = () => { mute = !mute; mem.set(mute); label(); if (mute) { if (N) R.to(N.bed.gain, 0, .05); R.rest = true; } else { R.rest = false; hush = 1; } }; label(); place(); if (mute) R.rest = true;
  // 面板打開、收起
  { const el = document.getElementById('sheet'); let was = false; if (el) new MutationObserver(() => { const q = el.classList.contains('on'); if (q === was) return; was = q; if (may(.05)) paper(q); }).observe(el, { attributes: true, attributeFilter: ['class'] }); }
  document.addEventListener('visibilitychange', () => { if (!R.c || R.rest) return; document.hidden ? R.c.suspend() : R.c.resume(); }); // 切到別的 App 就停
  requestAnimationFrame(t => { last = t; frame(t); }); return { get mute() { return mute; }, get where() { return where; }, get N() { return N; }, R };
}

// 自己接上去：index.html 在 app.js 後面多一行 <script type="module" src="js/murmur.js">，app.js 和合成獸用到的檔案都不用改
// app.js 會等圖（things-fine.js），比這裡晚跑完，所以要等到 __bw 有了再接，最多等五分鐘；不能只看一次，不然聲音和喇叭鍵都不見（2026-12-26 修）
{ let eng = null, ask = false; const go = B => { B.sound = murmur({ S: B.S, world: B.world, stage, busy: () => { if (!ask && B.S.page === 'sound') { ask = true; import('./audio.js').then(m => { eng = m.eng; }).catch(() => { ask = false; }); } return !!eng?.decks.some(d => d.playing); } }); }, hook = n => { const B = window.__bw; if (B?.S && B.world) { if (!B.sound) go(B); } else if (n < 3000) setTimeout(hook, 100, n + 1); }; hook(0); } // 轉盤還在轉的時候讓給它
