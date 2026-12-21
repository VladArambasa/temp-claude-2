// Lossless PNG optimisation for the exported assets, with nothing but Node's zlib.
// The browser writes every PNG as RGBA with its own filters and compression: most of
// ours have no transparency at all. Here each PNG (standalone, or inside a GLB) is
// decoded, stored as RGB when every pixel is opaque, re-filtered row by row (the
// filter with the smallest sum of differences) and deflated at level 9. The pixels
// stay exactly the same; a file is only replaced when it gets smaller.
'use strict';
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const SIG = Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]);
const CRC = (() => { const t = new Int32Array(256); for (let n = 0; n < 256; n++) { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; t[n] = c; } return t; })();
function crc32(b) { let c = -1; for (let i = 0; i < b.length; i++) c = CRC[(c ^ b[i]) & 0xff] ^ (c >>> 8); return (c ^ -1) >>> 0; }
function chunk(type, data) {
  const head = Buffer.alloc(8); head.writeUInt32BE(data.length, 0); head.write(type, 4, 'ascii');
  const crc = Buffer.alloc(4); crc.writeUInt32BE(crc32(Buffer.concat([head.subarray(4), data])), 0);
  return Buffer.concat([head, data, crc]);
}
function paeth(a, b, c) { const p = a + b - c, pa = Math.abs(p - a), pb = Math.abs(p - b), pc = Math.abs(p - c); return pa <= pb && pa <= pc ? a : pb <= pc ? b : c; }

// returns a smaller PNG with the same pixels, or null
function optimizePNG(buf) {
  if (buf.length < 8 || !buf.subarray(0, 8).equals(SIG)) return null;
  let o = 8, ihdr = null;
  const idat = [], keep = [];
  while (o + 8 <= buf.length) {
    const len = buf.readUInt32BE(o), type = buf.toString('ascii', o + 4, o + 8), data = buf.subarray(o + 8, o + 8 + len);
    if (type === 'IHDR') ihdr = data; else if (type === 'IDAT') idat.push(data); else if (type === 'IEND') break; else keep.push([type, data]);
    o += 12 + len;
  }
  if (!ihdr || !idat.length) return null;
  const w = ihdr.readUInt32BE(0), h = ihdr.readUInt32BE(4), depth = ihdr[8], ctype = ihdr[9], interlace = ihdr[12];
  if (depth !== 8 || interlace !== 0 || (ctype !== 6 && ctype !== 2) || keep.some(([t]) => t === 'PLTE' || t === 'tRNS')) return null;
  const bpp = ctype === 6 ? 4 : 3, stride = w * bpp;
  let raw;
  try { raw = zlib.inflateSync(Buffer.concat(idat)); } catch (_) { return null; }
  if (raw.length < (stride + 1) * h) return null;
  // undo the filters
  const px = Buffer.alloc(stride * h);
  for (let y = 0; y < h; y++) {
    const f = raw[y * (stride + 1)], s = y * (stride + 1) + 1, d = y * stride;
    for (let i = 0; i < stride; i++) {
      const x = raw[s + i], a = i >= bpp ? px[d + i - bpp] : 0, b = y ? px[d - stride + i] : 0, c = y && i >= bpp ? px[d - stride + i - bpp] : 0;
      px[d + i] = (f === 0 ? x : f === 1 ? x + a : f === 2 ? x + b : f === 3 ? x + ((a + b) >> 1) : x + paeth(a, b, c)) & 255;
    }
  }
  // opaque RGBA is RGB
  let img = px, obpp = bpp, otype = ctype;
  if (ctype === 6) {
    let opaque = true;
    for (let i = 3; i < px.length; i += 4) if (px[i] !== 255) { opaque = false; break; }
    if (opaque) {
      img = Buffer.alloc(w * h * 3);
      for (let i = 0, j = 0; i < px.length; i += 4, j += 3) { img[j] = px[i]; img[j + 1] = px[i + 1]; img[j + 2] = px[i + 2]; }
      obpp = 3; otype = 2;
    }
  }
  // filter again, each row with whichever filter leaves the smallest differences
  const os = w * obpp, out = Buffer.alloc((os + 1) * h), cand = [0, 1, 2, 3, 4].map(() => Buffer.alloc(os));
  for (let y = 0; y < h; y++) {
    const r = y * os, q = r - os;
    let best = 0, bestSum = Infinity;
    for (let f = 0; f < 5; f++) {
      const cb = cand[f];
      let sum = 0, i = 0;
      for (; i < os; i++) {
        const x = img[r + i], a = i >= obpp ? img[r + i - obpp] : 0, b = y ? img[q + i] : 0, c = y && i >= obpp ? img[q + i - obpp] : 0;
        const v = (f === 0 ? x : f === 1 ? x - a : f === 2 ? x - b : f === 3 ? x - ((a + b) >> 1) : x - paeth(a, b, c)) & 255;
        cb[i] = v; sum += v < 128 ? v : 256 - v;
        if (sum >= bestSum) break;
      }
      if (i === os && sum < bestSum) { bestSum = sum; best = f; }
    }
    out[y * (os + 1)] = best;
    cand[best].copy(out, y * (os + 1) + 1);
  }
  const head = Buffer.from(ihdr); head[9] = otype;
  const parts = [SIG, chunk('IHDR', head)];
  for (const [t, d] of keep) parts.push(chunk(t, d));
  parts.push(chunk('IDAT', zlib.deflateSync(out, { level: 9, memLevel: 9 })), chunk('IEND', Buffer.alloc(0)));
  const res = Buffer.concat(parts);
  return res.length < buf.length ? res : null;
}

// the PNGs inside a binary glTF; returns a smaller GLB, or null
function optimizeGLB(buf) {
  if (buf.length < 28 || buf.readUInt32LE(0) !== 0x46546c67) return null;
  const jl = buf.readUInt32LE(12);
  if (buf.readUInt32LE(16) !== 0x4e4f534a) return null;
  const json = JSON.parse(buf.toString('utf8', 20, 20 + jl));
  const bh = 20 + jl;
  if (bh + 8 > buf.length || buf.readUInt32LE(bh + 4) !== 0x004e4942) return null;
  const bin = buf.subarray(bh + 8, bh + 8 + buf.readUInt32LE(bh));
  if (!json.images || !json.bufferViews || json.bufferViews.some((v) => (v.buffer || 0) !== 0)) return null;
  const view = (v) => bin.subarray(v.byteOffset || 0, (v.byteOffset || 0) + v.byteLength);
  const swap = new Map();
  for (const im of json.images) {
    if (im.bufferView == null || im.mimeType !== 'image/png' || swap.has(im.bufferView)) continue;
    const opt = optimizePNG(Buffer.from(view(json.bufferViews[im.bufferView])));
    if (opt) swap.set(im.bufferView, opt);
  }
  if (!swap.size) return null;
  const parts = [];
  let off = 0;
  json.bufferViews.forEach((v, i) => {
    const data = swap.get(i) || view(v);
    const pad = (4 - (off % 4)) % 4;
    if (pad) { parts.push(Buffer.alloc(pad)); off += pad; }
    v.byteOffset = off; v.byteLength = data.length;
    parts.push(data); off += data.length;
  });
  const tail = (4 - (off % 4)) % 4;
  if (tail) { parts.push(Buffer.alloc(tail)); off += tail; }
  json.buffers[0].byteLength = off;
  let js = Buffer.from(JSON.stringify(json), 'utf8');
  const jp = (4 - (js.length % 4)) % 4;
  if (jp) js = Buffer.concat([js, Buffer.alloc(jp, 0x20)]);
  const hdr = Buffer.alloc(12); hdr.writeUInt32LE(0x46546c67, 0); hdr.writeUInt32LE(2, 4); hdr.writeUInt32LE(12 + 8 + js.length + 8 + off, 8);
  const jhd = Buffer.alloc(8); jhd.writeUInt32LE(js.length, 0); jhd.writeUInt32LE(0x4e4f534a, 4);
  const bhd = Buffer.alloc(8); bhd.writeUInt32LE(off, 0); bhd.writeUInt32LE(0x004e4942, 4);
  const res = Buffer.concat([hdr, jhd, js, bhd, ...parts]);
  return res.length < buf.length ? res : null;
}

// every .png and .glb under dir; returns { files, before, after, changed: [relative paths] }
function optimizeTree(dir) {
  const st = { files: 0, before: 0, after: 0, changed: [] };
  const walk = (d) => {
    for (const e of fs.readdirSync(d, { withFileTypes: true })) {
      const p = path.join(d, e.name);
      if (e.isDirectory()) { walk(p); continue; }
      const png = e.name.endsWith('.png'), glb = e.name.endsWith('.glb');
      if (!png && !glb) continue;
      const buf = fs.readFileSync(p);
      let res = null;
      try { res = png ? optimizePNG(buf) : optimizeGLB(buf); } catch (err) { console.log('  !! could not optimise', path.relative(dir, p), err.message); }
      st.files++; st.before += buf.length; st.after += res ? res.length : buf.length;
      if (res) { fs.writeFileSync(p, res); st.changed.push(path.relative(dir, p).split(path.sep).join('/')); }
    }
  };
  walk(dir);
  return st;
}

module.exports = { optimizePNG, optimizeGLB, optimizeTree };
