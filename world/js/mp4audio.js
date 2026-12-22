// 從影片裡只把聲音那條軌拿出來（不重新壓縮）。只讀檔案裡聲音那幾段，所以很大的螢幕錄影也不怕。
const u32 = (d, o) => d.getUint32(o), typ = (d, o) => String.fromCharCode(d.getUint8(o), d.getUint8(o + 1), d.getUint8(o + 2), d.getUint8(o + 3));
const BOX = new Set(['moov', 'trak', 'mdia', 'minf', 'stbl']);
async function read(f, a, b) { return new DataView(await f.slice(a, b).arrayBuffer()); }
function walk(d, a, b, out) { while (a + 8 <= b) { let s = u32(d, a), h = 8; const t = typ(d, a + 4); if (s === 1) { s = Number(d.getBigUint64(a + 8)); h = 16; } if (s === 0) s = b - a; if (s < 8) break; const n = { t, a: a + h, b: Math.min(b, a + s), k: [] }; out.push(n); if (BOX.has(t)) walk(d, n.a, n.b, n.k); a += s; } return out; }
const find = (k, ...p) => { let c = k; for (const t of p) { const n = c.find(x => x.t === t); if (!n) return null; if (t === p[p.length - 1]) return n; c = n.k; } return null; };
function esds(d, a, b) { // 找 AudioSpecificConfig
  let p = a + 4; const len = () => { let v = 0, c; do { c = d.getUint8(p++); v = v << 7 | c & 127; } while (c & 128); return v; }; while (p < b) { const tag = d.getUint8(p++), L = len(); if (tag === 3) { p += 3; } else if (tag === 4) { p += 13; } else if (tag === 5) { const c = []; for (let i = 0; i < L; i++) c.push(d.getUint8(p + i)); return c; } else p += L; } return null;
}
export async function extractAudio(file) {
  let p = 0, moov = null; while (p + 8 <= file.size) { const h = await read(file, p, Math.min(file.size, p + 16)); let s = u32(h, 0); const t = typ(h, 4); if (s === 1) s = Number(h.getBigUint64(8)); if (s === 0) s = file.size - p; if (t === 'moov') { moov = [p, p + s]; break; } if (s < 8) break; p += s; } if (!moov) return null;
  const d = await read(file, moov[0], moov[1]), root = walk(d, 0, d.byteLength, []), traks = root[0].k.filter(x => x.t === 'trak');
  for (const tr of traks) {
    const hd = find(tr.k, 'mdia', 'hdlr'); if (!hd || typ(d, hd.a + 8) !== 'soun') continue; const st = find(tr.k, 'mdia', 'minf', 'stbl'); if (!st) continue; const sd = st.k.find(x => x.t === 'stsd'); if (!sd || typ(d, sd.a + 12) !== 'mp4a') continue;
    const e0 = sd.a + 8, eEnd = e0 + u32(d, e0), ver = d.getUint16(e0 + 16); let ch = d.getUint16(e0 + 24), q = e0 + 36 + (ver === 1 ? 16 : ver === 2 ? 36 : 0), cfg = null; const seek = (a, b) => { while (a + 8 <= b && !cfg) { const s = u32(d, a), t = typ(d, a + 4); if (s < 8) break; if (t === 'esds') cfg = esds(d, a + 8, a + s); if (t === 'wave') seek(a + 8, a + s); a += s; } }; seek(q, eEnd); if (!cfg || cfg.length < 2) continue;
    let aot = cfg[0] >> 3, fi = (cfg[0] & 7) << 1 | cfg[1] >> 7, cc = cfg[1] >> 3 & 15; if (aot === 5 || aot === 29) { aot = 2; } if (fi === 15) continue;
    const G = n => st.k.find(x => x.t === n), sz = G('stsz'), sc = G('stsc'), co = G('stco') || G('co64'), big = co.t === 'co64'; const fixed = u32(d, sz.a + 4), n = u32(d, sz.a + 8), nc = u32(d, co.a + 4), ns = u32(d, sc.a + 4); if (!n) continue; const size = i => fixed || u32(d, sz.a + 12 + i * 4); const runs = []; let si = 0, s = 0;
    for (let c = 0; c < nc && s < n; c++) { while (si + 1 < ns && u32(d, sc.a + 8 + (si + 1) * 12) <= c + 1) si++; const per = u32(d, sc.a + 8 + si * 12 + 4); let off = big ? Number(d.getBigUint64(co.a + 8 + c * 8)) : u32(d, co.a + 8 + c * 4); const fr = []; let tot = 0; for (let k = 0; k < per && s < n; k++, s++) { const z = size(s); fr.push(z); tot += z; } const l = runs[runs.length - 1]; if (l && l.off + l.len === off) { l.len += tot; l.fr.push(...fr); } else runs.push({ off, len: tot, fr }); }
    let bytes = 0; runs.forEach(r => { bytes += r.len + r.fr.length * 7; }); const out = new Uint8Array(bytes); let o = 0;
    const put = (b, r) => { let a = 0; for (const z of r.fr) { const L = z + 7; out[o] = 255; out[o + 1] = 241; out[o + 2] = (aot - 1 & 3) << 6 | fi << 2 | cc >> 2 & 1; out[o + 3] = (cc & 3) << 6 | L >> 11 & 3; out[o + 4] = L >> 3 & 255; out[o + 5] = (L & 7) << 5 | 31; out[o + 6] = 252; out.set(b.subarray(a, a + z), o + 7); o += L; a += z; } };
    for (let i = 0; i < runs.length;) { let j = i, B = 0; while (j < runs.length && j - i < 48 && B < 8e6) { B += runs[j].len; j++; } const got = await Promise.all(runs.slice(i, j).map(r => file.slice(r.off, r.off + r.len).arrayBuffer())); got.forEach((b, k) => put(new Uint8Array(b), runs[i + k])); i = j; }
    const SR = [96000, 88200, 64000, 48000, 44100, 32000, 24000, 22050, 16000, 12000, 11025, 8000, 7350]; return { data: out.subarray(0, o), frames: n, rate: SR[fi], seconds: n * 1024 / SR[fi], channels: cc || ch, cfg };
  }
  return null;
}

// 原本的聲音直接裝進 .m4a，一個位元都不重新壓縮；a、b 是秒，只留這一段
export function toM4A({ data, rate, channels, cfg }, a = 0, b = 1e9) {
  const F = []; for (let p = 0; p + 7 <= data.length;) { const L = (data[p + 3] & 3) << 11 | data[p + 4] << 3 | data[p + 5] >> 5; if (L < 8) break; F.push([p + 7, p + L]); p += L; }
  const i0 = Math.max(0, Math.floor(a * rate / 1024)), i1 = Math.min(F.length, Math.ceil(b * rate / 1024) + 1), S = F.slice(i0, i1), n = S.length, dur = n * 1024, body = S.reduce((s, [x, y]) => s + y - x, 0);
  const u4 = (...v) => v.flatMap(x => [x >>> 24 & 255, x >>> 16 & 255, x >>> 8 & 255, x & 255]), u2 = (...v) => v.flatMap(x => [x >> 8 & 255, x & 255]), tx = t => [...t].map(c => c.charCodeAt(0)), box = (t, ...k) => { const c = k.flat(); return [...u4(c.length + 8), ...tx(t), ...c]; }, M = [...u4(0x10000, 0, 0, 0, 0x10000, 0, 0, 0, 0x40000000)], ms = Math.round(dur / rate * 1000);
  const dsi = [5, cfg.length, ...cfg], dcd = [4, 13 + dsi.length, 0x40, 0x15, 0, 0, 0, ...u4(256000, 192000), ...dsi], esd = [3, 3 + dcd.length + 3, 0, 1, 0, ...dcd, 6, 1, 2];
  const stbl = off => box('stbl', box('stsd', u4(0, 1), box('mp4a', [0, 0, 0, 0, 0, 0], u2(1), u4(0, 0), u2(channels, 16, 0, 0), u4(rate * 65536 >>> 0), box('esds', u4(0), esd))), box('stts', u4(0, 1, n, 1024)), box('stsc', u4(0, 1, 1, n, 1)), box('stsz', u4(0, 0, n), S.flatMap(([x, y]) => u4(y - x))), box('stco', u4(0, 1, off)));
  const moov = off => box('moov', box('mvhd', u4(0, 0, 0, 1000, ms, 0x10000), u2(0x100, 0), u4(0, 0), M, u4(0, 0, 0, 0, 0, 0, 2)), box('trak', box('tkhd', u4(7, 0, 0, 1, 0, ms, 0, 0), u2(0, 0, 0x100, 0), M, u4(0, 0)), box('mdia', box('mdhd', u4(0, 0, 0, rate, dur), u2(0x55c4, 0)), box('hdlr', u4(0, 0), tx('soun'), u4(0, 0, 0), tx('Sound'), [0]), box('minf', box('smhd', u4(0, 0)), box('dinf', box('dref', u4(0, 1), box('url ', u4(1)))), stbl(off)))));
  const ftyp = box('ftyp', tx('M4A '), u4(0), tx('M4A mp42isom')), off = ftyp.length + moov(0).length + 8, out = new Uint8Array(off + body); out.set([...ftyp, ...moov(off), ...u4(body + 8), ...tx('mdat')]); let o = off; for (const [x, y] of S) { out.set(data.subarray(x, y), o); o += y - x; } return new Blob([out], { type: 'audio/mp4' });
}
