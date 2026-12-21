// Procedural low-resolution textures, painted on canvases at startup.
// Everything is intentionally small and pixel-y: this is 2004 and we are proud.
import * as THREE from 'three';
import { RNG } from './rng.js';
import { makeNoise2D, fbm } from './noise.js';

const cache = new Map();
const N = makeNoise2D(9001);

export function getTexture(key) {
  let t = cache.get(key);
  if (!t) {
    const gen = GENERATORS[key];
    if (!gen) throw new Error('Unknown texture: ' + key);
    t = gen();
    t.name = key;
    cache.set(key, t);
  }
  return t;
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

export function canvasTexture(c, { repeat = true, nearest = true, mip = true, srgb = true } = {}) {
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  t.wrapS = t.wrapT = repeat ? THREE.RepeatWrapping : THREE.ClampToEdgeWrapping;
  t.magFilter = nearest ? THREE.NearestFilter : THREE.LinearFilter;
  t.minFilter = mip ? (nearest ? THREE.NearestMipmapLinearFilter : THREE.LinearMipmapLinearFilter) : THREE.LinearFilter;
  t.generateMipmaps = mip;
  t.anisotropy = 4;
  t.needsUpdate = true;
  return t;
}

// ---------------------------------------------------------------- helpers
const clamp255 = (v) => (v < 0 ? 0 : v > 255 ? 255 : v | 0);

function pixels(c, fn) {
  const ctx = c.getContext('2d');
  const img = ctx.getImageData(0, 0, c.width, c.height);
  const d = img.data;
  for (let y = 0; y < c.height; y++) {
    for (let x = 0; x < c.width; x++) {
      const i = (y * c.width + x) * 4;
      const out = fn(x, y, d[i], d[i + 1], d[i + 2], d[i + 3]);
      if (out) {
        d[i] = clamp255(out[0]); d[i + 1] = clamp255(out[1]); d[i + 2] = clamp255(out[2]);
        if (out.length > 3) d[i + 3] = clamp255(out[3]);
      }
    }
  }
  ctx.putImageData(img, 0, 0);
}

// tileable noise: sample on a torus by blending 4 offsets
function tnoise(x, y, w, h, scale) {
  const u = x / w, v = y / h;
  const a = fbm(N, u * scale, v * scale, 3);
  const b = fbm(N, (u - 1) * scale, v * scale, 3);
  const c2 = fbm(N, u * scale, (v - 1) * scale, 3);
  const d = fbm(N, (u - 1) * scale, (v - 1) * scale, 3);
  return (a * (1 - u) + b * u) * (1 - v) + (c2 * (1 - u) + d * u) * v;
}

function noisy(c, base, amp, scale, grain, seed = 1) {
  const rng = new RNG(seed);
  pixels(c, (x, y) => {
    const n = tnoise(x, y, c.width, c.height, scale) * amp + (rng.next() - 0.5) * grain;
    return [base[0] + n, base[1] + n, base[2] + n, 255];
  });
}

function fill(ctx, color, x = 0, y = 0, w = ctx.canvas.width, h = ctx.canvas.height) {
  ctx.fillStyle = color; ctx.fillRect(x, y, w, h);
}

const rgb = (r, g, b, a = 1) => `rgba(${r | 0},${g | 0},${b | 0},${a})`;

// ---------------------------------------------------------------- generators
const GENERATORS = {
  plaster() {
    const c = makeCanvas(64, 64);
    noisy(c, [234, 230, 220], 9, 3, 7, 2);
    const ctx = c.getContext('2d');
    const rng = new RNG(5);
    // stains
    for (let i = 0; i < 4; i++) {
      ctx.fillStyle = rgb(150, 140, 120, 0.05);
      ctx.beginPath();
      ctx.ellipse(rng.range(0, 64), rng.range(30, 64), rng.range(3, 10), rng.range(6, 16), 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // cracks
    ctx.strokeStyle = rgb(110, 105, 95, 0.3);
    ctx.lineWidth = 1;
    for (let i = 0; i < 1; i++) {
      let x = rng.range(5, 59), y = rng.range(5, 40);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 6; k++) { x += rng.range(-3, 3); y += rng.range(1, 4); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    return canvasTexture(c);
  },

  plasterOld() {
    const c = makeCanvas(64, 64);
    noisy(c, [222, 214, 198], 18, 3, 12, 3);
    const ctx = c.getContext('2d');
    const rng = new RNG(8);
    for (let i = 0; i < 3; i++) {
      const x = rng.range(0, 48), y = rng.range(0, 48), w = rng.range(10, 18), h = rng.range(6, 12);
      ctx.fillStyle = rgb(150, 75, 55);
      ctx.fillRect(x, y, w, h);
      ctx.strokeStyle = rgb(190, 180, 160); ctx.lineWidth = 1;
      for (let yy = y + 3; yy < y + h; yy += 3) { ctx.beginPath(); ctx.moveTo(x, yy + 0.5); ctx.lineTo(x + w, yy + 0.5); ctx.stroke(); }
      ctx.strokeStyle = rgb(110, 100, 85, 0.6); ctx.strokeRect(x - 0.5, y - 0.5, w + 1, h + 1);
    }
    return canvasTexture(c);
  },

  wood() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(11);
    const ctx = c.getContext('2d');
    const planks = 4, pw = 16;
    for (let p = 0; p < planks; p++) {
      const b = rng.range(0.82, 1.06);
      for (let x = p * pw; x < (p + 1) * pw; x++) {
        for (let y = 0; y < 64; y++) {
          const g = Math.sin((x * 0.9 + N(x * 0.3, y * 0.05 + p * 7) * 4)) * 8;
          const v = (205 + g + (rng.next() - 0.5) * 10) * b;
          ctx.fillStyle = rgb(v, v * 0.93, v * 0.84);
          ctx.fillRect(x, y, 1, 1);
        }
      }
      ctx.fillStyle = rgb(60, 50, 40, 0.75);
      ctx.fillRect(p * pw, 0, 1, 64);
      // knots
      if (rng.chance(0.6)) {
        ctx.fillStyle = rgb(110, 90, 70, 0.8);
        ctx.beginPath(); ctx.ellipse(p * pw + rng.range(4, 12), rng.range(4, 60), 1.5, 2.5, 0, 0, Math.PI * 2); ctx.fill();
      }
      // nail
      ctx.fillStyle = rgb(70, 70, 70);
      ctx.fillRect(p * pw + 7, 6, 1, 1); ctx.fillRect(p * pw + 7, 56, 1, 1);
    }
    return canvasTexture(c);
  },

  woodH() { // horizontal planks (floors, crates)
    const c = makeCanvas(64, 64);
    const src = getTexture('wood').image;
    const ctx = c.getContext('2d');
    ctx.translate(32, 32); ctx.rotate(Math.PI / 2); ctx.drawImage(src, -32, -32);
    return canvasTexture(c);
  },

  logEnd() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(120, 85, 55));
    for (let r = 15; r > 0; r -= 2) {
      ctx.strokeStyle = r % 4 === 1 ? rgb(170, 130, 85) : rgb(140, 100, 65);
      ctx.beginPath(); ctx.arc(16, 16, r, 0, Math.PI * 2); ctx.stroke();
    }
    return canvasTexture(c);
  },

  roofTiles() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(21);
    fill(ctx, rgb(120, 50, 35));
    const rows = 5, cols = 6, th = 64 / rows, tw = 64 / cols;
    for (let r = 0; r < rows; r++) {
      for (let k = 0; k < cols; k++) {
        const v = rng.range(0.78, 1.1);
        const x = k * tw + (r % 2) * tw * 0.5;
        for (let pass = 0; pass < 2; pass++) {
          const xx = pass ? x - 64 : x;
          const grad = ctx.createLinearGradient(xx, 0, xx + tw, 0);
          grad.addColorStop(0, rgb(150 * v, 62 * v, 40 * v));
          grad.addColorStop(0.45, rgb(205 * v, 95 * v, 60 * v));
          grad.addColorStop(1, rgb(130 * v, 52 * v, 34 * v));
          ctx.fillStyle = grad;
          ctx.fillRect(xx + 0.5, r * th, tw - 1, th - 1.5);
        }
        ctx.fillStyle = rgb(60, 25, 18, 0.6);
        ctx.fillRect(0, r * th + th - 1.5, 64, 1.5);
        if (rng.chance(0.15)) { // moss
          ctx.fillStyle = rgb(90, 110, 60, 0.5);
          ctx.fillRect(x + rng.range(0, tw - 4), r * th + rng.range(0, th - 3), 3, 2);
        }
      }
    }
    return canvasTexture(c);
  },

  tin() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(31);
    pixels(c, (x, y) => {
      const w = Math.sin((x / 64) * Math.PI * 2 * 8) * 22;
      const n = tnoise(x, y, 64, 64, 4) * 10 + (rng.next() - 0.5) * 8;
      const v = 195 + w + n;
      return [v, v, v + 4, 255];
    });
    const ctx = c.getContext('2d');
    // rust streaks from nails
    for (let i = 0; i < 6; i++) {
      const x = rng.int(0, 63);
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, rgb(140, 70, 30, 0.5)); g.addColorStop(1, rgb(140, 70, 30, 0));
      ctx.fillStyle = g; ctx.fillRect(x, rng.range(0, 20), 2, rng.range(20, 50));
    }
    return canvasTexture(c);
  },

  eternit() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(41);
    pixels(c, (x, y) => {
      const w = Math.sin((x / 64) * Math.PI * 2 * 6) * 18;
      const n = tnoise(x, y, 64, 64, 3) * 14 + (rng.next() - 0.5) * 8;
      const v = 168 + w + n;
      return [v, v * 0.99, v * 0.96, 255];
    });
    const ctx = c.getContext('2d');
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rng.chance(0.5) ? rgb(170, 160, 70, 0.55) : rgb(70, 75, 60, 0.35);
      ctx.beginPath(); ctx.arc(rng.range(0, 64), rng.range(0, 64), rng.range(1, 3.5), 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = rgb(60, 60, 55, 0.5);
    ctx.fillRect(0, 62, 64, 2);
    return canvasTexture(c);
  },

  brick() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(51);
    fill(ctx, rgb(175, 165, 150));
    const rows = 8, bh = 8, bw = 16;
    for (let r = 0; r < rows; r++) {
      const off = (r % 2) * bw / 2;
      for (let k = -1; k < 5; k++) {
        const v = rng.range(0.75, 1.1);
        ctx.fillStyle = rgb(170 * v, 72 * v, 48 * v);
        ctx.fillRect(k * bw + off + 1, r * bh + 1, bw - 1.5, bh - 1.5);
        if (rng.chance(0.2)) { ctx.fillStyle = rgb(90, 40, 30, 0.4); ctx.fillRect(k * bw + off + 3, r * bh + 3, 4, 2); }
      }
    }
    return canvasTexture(c);
  },

  concrete() {
    const c = makeCanvas(64, 64);
    noisy(c, [158, 156, 150], 18, 4, 16, 61);
    const ctx = c.getContext('2d');
    const rng = new RNG(62);
    for (let i = 0; i < 25; i++) { ctx.fillStyle = rgb(80, 80, 78, 0.6); ctx.fillRect(rng.int(0, 63), rng.int(0, 63), 1, 1); }
    for (let i = 0; i < 3; i++) {
      const g = ctx.createLinearGradient(0, 0, 0, 64);
      g.addColorStop(0, rgb(70, 65, 55, 0.25)); g.addColorStop(1, rgb(70, 65, 55, 0));
      ctx.fillStyle = g; ctx.fillRect(rng.int(0, 60), 0, rng.int(3, 8), 64);
    }
    return canvasTexture(c);
  },

  panel() { // block-of-flats prefabricated panels
    const c = makeCanvas(64, 64);
    noisy(c, [176, 172, 160], 14, 3, 12, 71);
    const ctx = c.getContext('2d');
    ctx.fillStyle = rgb(70, 68, 62, 0.85);
    ctx.fillRect(0, 0, 64, 2); ctx.fillRect(0, 0, 2, 64);
    const rng = new RNG(72);
    for (let i = 0; i < 4; i++) {
      const x = rng.int(4, 60);
      const g = ctx.createLinearGradient(0, 2, 0, 64);
      g.addColorStop(0, rgb(120, 70, 40, 0.35)); g.addColorStop(1, rgb(120, 70, 40, 0));
      ctx.fillStyle = g; ctx.fillRect(x, 2, 1, rng.int(10, 50));
    }
    return canvasTexture(c);
  },

  cobble() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(81);
    fill(ctx, rgb(70, 66, 58));
    for (let y = 0; y < 8; y++) {
      for (let x = 0; x < 8; x++) {
        const v = rng.range(0.75, 1.15);
        ctx.fillStyle = rgb(140 * v, 132 * v, 118 * v);
        const ox = (y % 2) * 4;
        ctx.beginPath();
        ctx.ellipse((x * 8 + ox + 4) % 64, y * 8 + 4, 3.5, 3.2, rng.range(0, 3), 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = rgb(190, 185, 170, 0.35);
        ctx.fillRect((x * 8 + ox + 2) % 64, y * 8 + 2, 2, 1);
      }
    }
    return canvasTexture(c);
  },

  stoneWall() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(91);
    fill(ctx, rgb(95, 90, 80));
    let y = 0;
    while (y < 64) {
      const h = rng.int(7, 12);
      let x = -rng.int(0, 10);
      while (x < 64) {
        const w = rng.int(9, 18);
        const v = rng.range(0.7, 1.15);
        ctx.fillStyle = rgb(150 * v, 145 * v, 132 * v);
        ctx.fillRect(x + 1, y + 1, w - 2, h - 2);
        ctx.fillStyle = rgb(200, 195, 180, 0.25);
        ctx.fillRect(x + 1, y + 1, w - 2, 1);
        x += w;
      }
      y += h;
    }
    return canvasTexture(c);
  },

  asphalt() {
    const c = makeCanvas(64, 64);
    noisy(c, [78, 78, 80], 12, 5, 26, 101);
    const ctx = c.getContext('2d');
    const rng = new RNG(102);
    ctx.fillStyle = rgb(55, 55, 58);
    ctx.fillRect(10, 20, 20, 14); // patch
    ctx.strokeStyle = rgb(40, 40, 40, 0.8);
    ctx.beginPath(); ctx.moveTo(rng.range(0, 64), 0);
    for (let i = 0; i < 8; i++) ctx.lineTo(rng.range(0, 64), i * 9);
    ctx.stroke();
    return canvasTexture(c);
  },

  dirt() {
    const c = makeCanvas(64, 64);
    noisy(c, [128, 102, 72], 22, 4, 22, 111);
    const ctx = c.getContext('2d');
    const rng = new RNG(112);
    for (let i = 0; i < 40; i++) {
      const v = rng.range(110, 190);
      ctx.fillStyle = rgb(v, v * 0.92, v * 0.8);
      ctx.fillRect(rng.int(0, 63), rng.int(0, 63), rng.chance(0.3) ? 2 : 1, 1);
    }
    return canvasTexture(c);
  },

  bark() {
    const c = makeCanvas(32, 64);
    const rng = new RNG(121);
    pixels(c, (x, y) => {
      const s = Math.sin(x * 1.3 + N(x * 0.2, y * 0.08) * 5) * 20;
      const v = 95 + s + (rng.next() - 0.5) * 18;
      return [v, v * 0.82, v * 0.65, 255];
    });
    return canvasTexture(c);
  },

  birch() {
    const c = makeCanvas(32, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(131);
    noisy(c, [225, 222, 210], 10, 3, 10, 132);
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = rgb(30, 30, 30, rng.range(0.5, 0.9));
      ctx.fillRect(rng.int(0, 28), rng.int(0, 63), rng.int(3, 10), rng.int(1, 2));
    }
    return canvasTexture(c);
  },

  leaves() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(141);
    pixels(c, (x, y) => {
      const n = tnoise(x, y, 64, 64, 6) * 30;
      const r = rng.next();
      const v = 185 + n + (r < 0.15 ? -60 : r > 0.9 ? 40 : 0);
      return [v * 0.95, v, v * 0.9, 255];
    });
    return canvasTexture(c);
  },

  needles() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(151);
    pixels(c, (x, y) => {
      const stripe = ((x + y * 2) % 7 < 2) ? -30 : 0;
      const v = 175 + stripe + (rng.next() - 0.5) * 50;
      return [v * 0.9, v, v * 0.92, 255];
    });
    return canvasTexture(c);
  },

  carpet() { // the legendary wall carpet
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(135, 22, 28));
    ctx.fillStyle = rgb(25, 30, 70); ctx.fillRect(0, 0, 64, 6); ctx.fillRect(0, 58, 64, 6); ctx.fillRect(0, 0, 6, 64); ctx.fillRect(58, 0, 6, 64);
    ctx.fillStyle = rgb(225, 200, 150);
    for (let i = 0; i < 64; i += 4) { ctx.fillRect(i, 2, 2, 2); ctx.fillRect(i + 2, 60, 2, 2); ctx.fillRect(2, i, 2, 2); ctx.fillRect(60, i + 2, 2, 2); }
    // medallion
    ctx.save(); ctx.translate(32, 32); ctx.rotate(Math.PI / 4);
    ctx.fillStyle = rgb(25, 30, 70); ctx.fillRect(-14, -14, 28, 28);
    ctx.fillStyle = rgb(225, 200, 150); ctx.fillRect(-9, -9, 18, 18);
    ctx.fillStyle = rgb(135, 22, 28); ctx.fillRect(-5, -5, 10, 10);
    ctx.restore();
    ctx.fillStyle = rgb(220, 150, 40);
    for (const [x, y] of [[14, 14], [50, 14], [14, 50], [50, 50]]) { ctx.beginPath(); ctx.arc(x, y, 3, 0, Math.PI * 2); ctx.fill(); }
    return canvasTexture(c);
  },

  carpetGreen() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    ctx.drawImage(getTexture('carpet').image, 0, 0);
    pixels(c, (x, y, r, g, b) => [g * 0.8 + 20, r * 0.65 + 30, b * 0.6 + 10, 255]);
    return canvasTexture(c);
  },

  embroidery() { // ștergar
    const c = makeCanvas(64, 32);
    const ctx = c.getContext('2d');
    noisy(c, [236, 232, 220], 6, 3, 6, 171);
    ctx.fillStyle = rgb(170, 20, 25);
    for (let x = 0; x < 64; x += 8) {
      for (let k = 0; k < 4; k++) {
        ctx.fillRect(x + k, 12 + k, 1, 1); ctx.fillRect(x + 7 - k, 12 + k, 1, 1);
        ctx.fillRect(x + k, 19 - k, 1, 1); ctx.fillRect(x + 7 - k, 19 - k, 1, 1);
      }
      ctx.fillRect(x + 3, 15, 2, 2);
    }
    ctx.fillStyle = rgb(30, 25, 25);
    ctx.fillRect(0, 9, 64, 1); ctx.fillRect(0, 22, 64, 1);
    ctx.fillStyle = rgb(170, 20, 25);
    ctx.fillRect(0, 7, 64, 1); ctx.fillRect(0, 24, 64, 1);
    return canvasTexture(c);
  },

  lace() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.fillStyle = rgb(245, 242, 235);
    for (let y = 0; y < 32; y += 4) for (let x = 0; x < 32; x += 4) {
      ctx.fillRect(x, y, 4, 1); ctx.fillRect(x, y, 1, 4);
      if ((x + y) % 8 === 0) ctx.fillRect(x + 1, y + 1, 2, 2);
    }
    return canvasTexture(c);
  },

  oilcloth() { // mușama
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      ctx.fillStyle = (x + y) % 2 ? rgb(196, 40, 40) : rgb(240, 236, 226);
      ctx.fillRect(x * 8, y * 8, 8, 8);
    }
    ctx.fillStyle = rgb(240, 200, 60);
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) if ((x + y) % 2 === 0) ctx.fillRect(x * 8 + 3, y * 8 + 3, 2, 2);
    return canvasTexture(c);
  },

  wallRoller() { // roller-painted wall motifs, a lost art
    const c = makeCanvas(64, 64);
    noisy(c, [222, 226, 230], 6, 3, 5, 181);
    const ctx = c.getContext('2d');
    ctx.fillStyle = rgb(150, 160, 175, 0.55);
    for (let y = 0; y < 64; y += 16) {
      for (let x = (y / 16) % 2 * 8; x < 64; x += 16) {
        ctx.beginPath();
        for (let p = 0; p < 4; p++) {
          const a = p * Math.PI / 2;
          ctx.ellipse(x + 4 + Math.cos(a) * 2.5, y + 4 + Math.sin(a) * 2.5, 2, 1.2, a, 0, Math.PI * 2);
        }
        ctx.fill();
        ctx.fillRect(x + 3, y + 3, 2, 2);
      }
    }
    return canvasTexture(c);
  },

  floorBoards() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(191);
    const ctx = c.getContext('2d');
    for (let r = 0; r < 4; r++) {
      const v = rng.range(0.8, 1.05);
      for (let y = r * 16; y < r * 16 + 16; y++) for (let x = 0; x < 64; x++) {
        const g = Math.sin(y * 0.9 + N(x * 0.05, y * 0.3 + r * 5) * 4) * 7;
        const b = (135 + g + (rng.next() - 0.5) * 8) * v;
        ctx.fillStyle = rgb(b, b * 0.75, b * 0.52); ctx.fillRect(x, y, 1, 1);
      }
      ctx.fillStyle = rgb(40, 28, 18, 0.8); ctx.fillRect(0, r * 16, 64, 1);
      ctx.fillRect(rng.int(10, 54), r * 16, 1, 16);
    }
    return canvasTexture(c);
  },

  linoleum() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    noisy(c, [196, 176, 140], 6, 3, 6, 201);
    ctx.strokeStyle = rgb(120, 90, 60, 0.6);
    for (let i = 0; i < 64; i += 16) {
      ctx.strokeRect(i + 0.5, 0.5, 16, 64);
      ctx.beginPath(); ctx.moveTo(i, i); ctx.lineTo(i + 16, i + 16); ctx.stroke();
    }
    ctx.fillStyle = rgb(150, 70, 50, 0.5);
    for (let y = 8; y < 64; y += 16) for (let x = 8; x < 64; x += 16) ctx.fillRect(x - 2, y - 2, 4, 4);
    return canvasTexture(c);
  },

  kitchenTiles() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(211);
    fill(ctx, rgb(150, 150, 145));
    for (let y = 0; y < 4; y++) for (let x = 0; x < 4; x++) {
      const deco = rng.chance(0.15);
      ctx.fillStyle = deco ? rgb(90, 120, 175) : rgb(232, 232, 226);
      ctx.fillRect(x * 16 + 1, y * 16 + 1, 15, 15);
      if (deco) { ctx.fillStyle = rgb(235, 235, 230); ctx.fillRect(x * 16 + 6, y * 16 + 6, 5, 5); }
    }
    return canvasTexture(c);
  },

  stoveTiles() { // teracotă
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(80, 75, 65));
    for (let y = 0; y < 2; y++) for (let x = 0; x < 2; x++) {
      const ox = x * 32, oy = y * 32;
      const g = ctx.createRadialGradient(ox + 16, oy + 14, 2, ox + 16, oy + 16, 20);
      g.addColorStop(0, rgb(250, 248, 240)); g.addColorStop(1, rgb(205, 200, 185));
      ctx.fillStyle = g; ctx.fillRect(ox + 1, oy + 1, 30, 30);
      ctx.strokeStyle = rgb(150, 140, 120, 0.8); ctx.lineWidth = 2;
      ctx.beginPath(); ctx.arc(ox + 16, oy + 16, 8, 0, Math.PI * 2); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(ox + 16, oy + 4); ctx.lineTo(ox + 16, oy + 28); ctx.moveTo(ox + 4, oy + 16); ctx.lineTo(ox + 28, oy + 16); ctx.stroke();
    }
    return canvasTexture(c);
  },

  window() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 32, 32);
    g.addColorStop(0, rgb(120, 140, 160)); g.addColorStop(0.5, rgb(45, 55, 70)); g.addColorStop(1, rgb(70, 85, 100));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    // lace curtain lower half
    ctx.fillStyle = rgb(220, 218, 210, 0.75);
    for (let y = 17; y < 30; y += 2) for (let x = 3; x < 29; x += 2) if ((x + y) % 4 !== 1) ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = rgb(235, 235, 230);
    ctx.fillRect(0, 0, 32, 2); ctx.fillRect(0, 30, 32, 2); ctx.fillRect(0, 0, 2, 32); ctx.fillRect(30, 0, 2, 32);
    ctx.fillRect(15, 0, 2, 32); ctx.fillRect(0, 15, 32, 2);
    return canvasTexture(c);
  },

  windowEmissive() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(255, 200, 110));
    ctx.fillStyle = rgb(200, 140, 70);
    for (let y = 17; y < 30; y += 2) for (let x = 3; x < 29; x += 2) if ((x + y) % 4 !== 1) ctx.fillRect(x, y, 1, 1);
    ctx.fillStyle = rgb(0, 0, 0);
    ctx.fillRect(0, 0, 32, 2); ctx.fillRect(0, 30, 32, 2); ctx.fillRect(0, 0, 2, 32); ctx.fillRect(30, 0, 2, 32);
    ctx.fillRect(15, 0, 2, 32); ctx.fillRect(0, 15, 32, 2);
    return canvasTexture(c);
  },

  door() {
    const c = makeCanvas(32, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(221);
    pixels(c, (x, y) => {
      const v = 200 + Math.sin(x * 1.1 + N(x * 0.2, y * 0.1) * 3) * 6 + (rng.next() - 0.5) * 8;
      return [v, v * 0.95, v * 0.88, 255];
    });
    ctx.strokeStyle = rgb(70, 60, 50, 0.7); ctx.lineWidth = 1;
    ctx.strokeRect(4.5, 5.5, 23, 22); ctx.strokeRect(4.5, 33.5, 23, 25);
    ctx.fillStyle = rgb(255, 255, 255, 0.15); ctx.fillRect(5, 6, 22, 1); ctx.fillRect(5, 34, 22, 1);
    ctx.fillStyle = rgb(60, 55, 45); ctx.fillRect(25, 31, 3, 2);
    return canvasTexture(c);
  },

  metalRust() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(231);
    pixels(c, (x, y) => {
      const n = tnoise(x, y, 64, 64, 4);
      const r = rng.next();
      if (n > 0.05) return [140 + n * 80 + r * 20, 70 + n * 30 + r * 10, 35 + r * 10, 255];
      const v = 120 + n * 60 + r * 14;
      return [v, v, v * 1.02, 255];
    });
    return canvasTexture(c);
  },

  metalPlate() {
    const c = makeCanvas(64, 64);
    noisy(c, [150, 152, 150], 10, 3, 10, 241);
    const ctx = c.getContext('2d');
    ctx.fillStyle = rgb(80, 80, 80);
    ctx.fillRect(0, 0, 64, 1); ctx.fillRect(0, 32, 64, 1); ctx.fillRect(0, 0, 1, 64); ctx.fillRect(32, 0, 1, 64);
    ctx.fillStyle = rgb(100, 100, 100);
    for (const p of [3, 29, 35, 61]) for (const q of [3, 29, 35, 61]) ctx.fillRect(p, q, 1, 1);
    return canvasTexture(c);
  },

  rock() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(251);
    pixels(c, (x, y) => {
      const n = tnoise(x, y, 64, 64, 5) * 30 + tnoise(x, y, 64, 64, 12) * 14;
      const v = 125 + n + (rng.next() - 0.5) * 16;
      return [v, v * 0.96, v * 0.88, 255];
    });
    const ctx = c.getContext('2d');
    ctx.strokeStyle = rgb(50, 45, 40, 0.55);
    for (let i = 0; i < 4; i++) {
      let x = rng.range(0, 64), y = rng.range(0, 64);
      ctx.beginPath(); ctx.moveTo(x, y);
      for (let k = 0; k < 5; k++) { x += rng.range(-6, 6); y += rng.range(-6, 6); ctx.lineTo(x, y); }
      ctx.stroke();
    }
    return canvasTexture(c);
  },

  water() {
    const c = makeCanvas(64, 64);
    const rng = new RNG(261);
    pixels(c, (x, y) => {
      const n = tnoise(x, y, 64, 64, 4);
      const r = Math.sin((x + n * 20) * 0.3) * Math.sin((y + n * 20) * 0.25);
      const hl = r > 0.85 ? 40 : 0;
      return [55 + n * 20 + hl, 95 + n * 25 + hl, 105 + n * 25 + hl + rng.next() * 6, 255];
    });
    return canvasTexture(c);
  },

  fresco() {
    const c = makeCanvas(128, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(271);
    noisy(c, [40, 85, 150], 22, 4, 18, 272); // the famous blue
    for (let row = 0; row < 2; row++) {
      for (let k = 0; k < 8; k++) {
        const x = k * 16 + 8, y = row * 32 + 4;
        ctx.fillStyle = rgb(225, 180, 70, 0.9); // halo
        ctx.beginPath(); ctx.arc(x, y + 5, 4, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = rgb(225, 190, 160); ctx.fillRect(x - 2, y + 3, 4, 4);
        ctx.fillStyle = rng.pick([rgb(150, 40, 40), rgb(60, 110, 70), rgb(230, 220, 200), rgb(120, 60, 100)]);
        ctx.beginPath(); ctx.moveTo(x - 5, y + 26); ctx.lineTo(x, y + 8); ctx.lineTo(x + 5, y + 26); ctx.fill();
      }
      ctx.fillStyle = rgb(200, 170, 110); ctx.fillRect(0, row * 32 + 30, 128, 2);
    }
    // weathering
    pixels(c, (x, y, r, g, b) => {
      const n = tnoise(x, y, 128, 64, 6);
      if (n > 0.32) return [r * 0.6 + 80, g * 0.6 + 76, b * 0.6 + 68, 255];
      return null;
    });
    return canvasTexture(c);
  },

  icon() {
    const c = makeCanvas(32, 48);
    const ctx = c.getContext('2d');
    const g = ctx.createLinearGradient(0, 0, 32, 48);
    g.addColorStop(0, rgb(230, 190, 90)); g.addColorStop(1, rgb(170, 120, 40));
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 48);
    ctx.fillStyle = rgb(250, 220, 120); ctx.beginPath(); ctx.arc(16, 14, 8, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(200, 160, 130); ctx.fillRect(13, 10, 6, 8);
    ctx.fillStyle = rgb(120, 30, 30);
    ctx.beginPath(); ctx.moveTo(6, 46); ctx.lineTo(16, 18); ctx.lineTo(26, 46); ctx.fill();
    ctx.fillStyle = rgb(40, 60, 110); ctx.fillRect(12, 24, 8, 20);
    ctx.strokeStyle = rgb(90, 60, 20); ctx.lineWidth = 2; ctx.strokeRect(1, 1, 30, 46);
    return canvasTexture(c);
  },

  grassBlade() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(281);
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 22; i++) {
      const x = rng.range(4, 60), h = rng.range(28, 62), lean = rng.range(-10, 10);
      const v = rng.range(0.75, 1.15);
      ctx.strokeStyle = rgb(110 * v, 150 * v, 60 * v);
      ctx.lineWidth = rng.range(1.5, 3);
      ctx.beginPath(); ctx.moveTo(x, 64); ctx.quadraticCurveTo(x + lean * 0.3, 64 - h * 0.6, x + lean, 64 - h); ctx.stroke();
    }
    return canvasTexture(c, { repeat: false, mip: false });
  },

  flowers() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(291);
    ctx.clearRect(0, 0, 64, 64);
    for (let i = 0; i < 10; i++) {
      const x = rng.range(6, 58), h = rng.range(20, 50);
      ctx.strokeStyle = rgb(80, 120, 50); ctx.lineWidth = 1.5;
      ctx.beginPath(); ctx.moveTo(x, 64); ctx.lineTo(x + rng.range(-4, 4), 64 - h); ctx.stroke();
      ctx.fillStyle = rng.pick([rgb(240, 240, 240), rgb(240, 210, 60), rgb(200, 60, 160), rgb(130, 120, 230), rgb(230, 60, 50)]);
      ctx.beginPath(); ctx.arc(x, 64 - h, rng.range(2, 4), 0, Math.PI * 2); ctx.fill();
    }
    return canvasTexture(c, { repeat: false, mip: false });
  },

  puff() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(16, 16, 1, 16, 16, 15);
    g.addColorStop(0, 'rgba(255,255,255,0.9)'); g.addColorStop(0.6, 'rgba(255,255,255,0.35)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 32, 32);
    return canvasTexture(c, { repeat: false, nearest: false, mip: false });
  },

  glow() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 1, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.25, 'rgba(255,255,255,0.45)'); g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return canvasTexture(c, { repeat: false, nearest: false, mip: false });
  },

  lightPool() { // fake light on the ground under lamps
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const g = ctx.createRadialGradient(32, 32, 2, 32, 32, 31);
    g.addColorStop(0, 'rgba(255,220,150,0.55)'); g.addColorStop(0.5, 'rgba(255,200,120,0.22)'); g.addColorStop(1, 'rgba(255,190,110,0)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, 64, 64);
    return canvasTexture(c, { repeat: false, nearest: false, mip: false });
  },

  hay() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(301);
    fill(ctx, rgb(170, 140, 70));
    for (let i = 0; i < 260; i++) {
      const v = rng.range(0.7, 1.2);
      ctx.strokeStyle = rgb(210 * v, 180 * v, 95 * v);
      const x = rng.range(0, 64), y = rng.range(0, 64), a = rng.range(-0.6, 0.6) + Math.PI / 2, l = rng.range(4, 10);
      ctx.beginPath(); ctx.moveTo(x, y); ctx.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); ctx.stroke();
    }
    return canvasTexture(c);
  },

  fur() {
    const c = makeCanvas(32, 32);
    const rng = new RNG(311);
    pixels(c, (x, y) => {
      const v = 60 + (rng.next() < 0.3 ? 40 : 0) + Math.sin(x * 2 + y) * 8;
      return [v, v * 0.9, v * 0.8, 255];
    });
    return canvasTexture(c);
  },

  stripes() { // tracksuit: three stripes, as any reasonable tracksuit should have
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(200, 200, 205));
    ctx.fillStyle = rgb(255, 255, 255);
    ctx.fillRect(2, 0, 2, 32); ctx.fillRect(6, 0, 2, 32); ctx.fillRect(10, 0, 2, 32);
    return canvasTexture(c);
  },

  floral() { // headscarf / batic
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    const rng = new RNG(321);
    fill(ctx, rgb(200, 200, 200));
    for (let i = 0; i < 9; i++) {
      const x = rng.range(0, 32), y = rng.range(0, 32);
      ctx.fillStyle = rgb(255, 255, 255);
      for (let p = 0; p < 5; p++) { const a = p * 1.256; ctx.fillRect(x + Math.cos(a) * 2, y + Math.sin(a) * 2, 2, 2); }
      ctx.fillStyle = rgb(120, 120, 120); ctx.fillRect(x, y, 1, 1);
    }
    return canvasTexture(c);
  },

  plaid() { // pătură
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(150, 40, 40));
    ctx.fillStyle = rgb(40, 40, 90, 0.6);
    ctx.fillRect(0, 8, 32, 6); ctx.fillRect(8, 0, 6, 32);
    ctx.fillStyle = rgb(230, 210, 120, 0.5);
    ctx.fillRect(0, 20, 32, 2); ctx.fillRect(20, 0, 2, 32);
    return canvasTexture(c);
  },

  newspaper() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(331);
    fill(ctx, rgb(214, 208, 190));
    ctx.fillStyle = rgb(40, 40, 40); ctx.fillRect(4, 3, 56, 6);
    for (let col = 0; col < 3; col++) for (let y = 13; y < 60; y += 3) {
      ctx.fillStyle = rgb(80, 80, 80, 0.8);
      ctx.fillRect(4 + col * 19, y, rng.int(10, 17), 1);
    }
    ctx.fillStyle = rgb(120, 120, 120); ctx.fillRect(24, 14, 16, 12);
    return canvasTexture(c);
  },

  crt() {
    const c = makeCanvas(32, 32);
    const rng = new RNG(341);
    pixels(c, (x, y) => {
      const v = 40 + rng.next() * 70 + (y % 2) * -15;
      return [v * 0.8, v * 0.95, v * 1.15, 255];
    });
    return canvasTexture(c);
  },

  rust() {
    const c = makeCanvas(32, 32);
    noisy(c, [130, 70, 40], 30, 4, 25, 351);
    return canvasTexture(c);
  },

  soil() {
    const c = makeCanvas(64, 64);
    noisy(c, [85, 62, 42], 18, 4, 22, 361);
    return canvasTexture(c);
  },

  sunflowerFace() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.fillStyle = rgb(240, 190, 30);
    for (let p = 0; p < 14; p++) {
      const a = p / 14 * Math.PI * 2;
      ctx.beginPath(); ctx.ellipse(16 + Math.cos(a) * 9, 16 + Math.sin(a) * 9, 5, 2.2, a, 0, Math.PI * 2); ctx.fill();
    }
    ctx.fillStyle = rgb(80, 50, 25); ctx.beginPath(); ctx.arc(16, 16, 7, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = rgb(50, 30, 15);
    for (let i = 0; i < 12; i++) ctx.fillRect(12 + (i % 4) * 2, 12 + Math.floor(i / 4) * 3, 1, 1);
    return canvasTexture(c, { repeat: false, mip: false });
  },

  bookCover() {
    const c = makeCanvas(32, 32);
    noisy(c, [200, 200, 200], 14, 3, 10, 371);
    const ctx = c.getContext('2d');
    ctx.strokeStyle = rgb(240, 210, 120); ctx.lineWidth = 1;
    ctx.strokeRect(3.5, 3.5, 25, 25);
    ctx.fillStyle = rgb(240, 210, 120); ctx.fillRect(8, 10, 16, 2); ctx.fillRect(10, 14, 12, 1);
    return canvasTexture(c);
  },

  bagPlastic() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    noisy(c, [235, 235, 235], 10, 3, 8, 381);
    ctx.fillStyle = rgb(30, 90, 170); ctx.fillRect(8, 10, 16, 3);
    ctx.fillStyle = rgb(200, 30, 30); ctx.fillRect(10, 15, 12, 6);
    return canvasTexture(c);
  },

  sacks() {
    const c = makeCanvas(32, 32);
    const rng = new RNG(391);
    pixels(c, (x, y) => {
      const v = 175 + ((x + y) % 2) * 12 + (rng.next() - 0.5) * 14;
      return [v, v * 0.9, v * 0.72, 255];
    });
    return canvasTexture(c);
  },

  // four shelves of jars, four jars to a shelf: a tile of the Strategic Reserve (0.8 m square)
  jarRows() {
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(1989);
    ctx.fillStyle = rgb(34, 30, 26); ctx.fillRect(0, 0, 64, 64);
    for (let lv = 0; lv < 4; lv++) {
      const y0 = lv * 16;
      ctx.fillStyle = rgb(24, 20, 18); ctx.fillRect(0, y0, 64, 3);                       // shadow under the shelf above
      ctx.fillStyle = rgb(96, 84, 70); ctx.fillRect(0, y0 + 14, 64, 2);                 // the shelf
      for (let j = 0; j < 4; j++) {
        const x0 = j * 16 + 2 + Math.floor(rng.next() * 2);
        const r = rng.next();
        const cont = r < 0.08 ? [70, 170, 40] : r < 0.3 ? [120, 30, 16] : r < 0.65 ? [168, 56, 24] : [190, 84, 34];
        ctx.fillStyle = rgb(170, 190, 180); ctx.fillRect(x0, y0 + 4, 11, 10);            // glass
        ctx.fillStyle = rgb(...cont); ctx.fillRect(x0 + 1, y0 + 5, 9, 9);                 // zacuscă
        ctx.fillStyle = rgb(cont[0] * 0.75, cont[1] * 0.75, cont[2] * 0.75); ctx.fillRect(x0 + 7, y0 + 5, 3, 9);
        ctx.fillStyle = rgb(238, 232, 214); ctx.fillRect(x0 + 2, y0 + 8, 7, 3);           // the label
        ctx.fillStyle = rgb(60, 50, 40); ctx.fillRect(x0 + 3, y0 + 9, 4, 1);
        const lid = rng.next() < 0.7 ? [200, 160, 64] : rng.next() < 0.5 ? [170, 170, 165] : [160, 40, 30];
        ctx.fillStyle = rgb(...lid); ctx.fillRect(x0, y0 + 2, 11, 2);                     // the lid
        ctx.fillStyle = rgb(230, 240, 236); ctx.fillRect(x0 + 1, y0 + 5, 1, 7);           // a glint
      }
    }
    return canvasTexture(c);
  },

  posterOld() {
    const c = makeCanvas(32, 48);
    const ctx = c.getContext('2d');
    noisy(c, [210, 195, 160], 18, 3, 14, 401);
    ctx.fillStyle = rgb(170, 30, 30); ctx.fillRect(3, 3, 26, 10);
    ctx.fillStyle = rgb(40, 40, 40);
    for (let y = 17; y < 44; y += 4) ctx.fillRect(4, y, 24, 2);
    return canvasTexture(c);
  },

  picket() { // vertical slats with gaps (alpha)
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 64, 64);
    const rng = new RNG(411);
    for (let i = 0; i < 6; i++) {
      const x = i * 10.6 + 1;
      const v = rng.range(0.85, 1.05);
      ctx.fillStyle = rgb(215 * v, 205 * v, 190 * v);
      ctx.beginPath(); ctx.moveTo(x, 64); ctx.lineTo(x, 6); ctx.lineTo(x + 3.5, 1); ctx.lineTo(x + 7, 6); ctx.lineTo(x + 7, 64); ctx.fill();
      ctx.fillStyle = rgb(90, 80, 70, 0.6); ctx.fillRect(x, 6, 1, 58);
    }
    ctx.fillStyle = rgb(170, 160, 140);
    ctx.fillRect(0, 16, 64, 4); ctx.fillRect(0, 48, 64, 4);
    return canvasTexture(c);
  },

  wireMesh() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.strokeStyle = rgb(150, 150, 150); ctx.lineWidth = 1;
    for (let i = -32; i < 64; i += 8) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i + 32, 32); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(i + 32, 0); ctx.lineTo(i, 32); ctx.stroke();
    }
    return canvasTexture(c);
  },

  wattle() { // woven branch fence, gard de nuiele
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(421);
    fill(ctx, rgb(60, 45, 30));
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 16) {
        const off = ((y / 4) % 2) * 8;
        const v = rng.range(0.8, 1.15);
        ctx.fillStyle = rgb(130 * v, 100 * v, 65 * v);
        ctx.beginPath(); ctx.ellipse(x + off + 8, y + 2, 9, 1.8, 0, 0, Math.PI * 2); ctx.fill();
      }
    }
    ctx.fillStyle = rgb(80, 60, 40);
    for (let x = 4; x < 64; x += 16) ctx.fillRect(x, 0, 3, 64);
    return canvasTexture(c);
  },

  wicker() { // a basket weave, pale willow (coș de nuiele)
    const c = makeCanvas(64, 64);
    const ctx = c.getContext('2d');
    const rng = new RNG(977);
    fill(ctx, rgb(120, 86, 48));
    ctx.fillStyle = rgb(165, 122, 70);
    for (let x = 0; x < 64; x += 8) ctx.fillRect(x + 3, 0, 2, 64);   // the stakes, under the weave
    for (let y = 0; y < 64; y += 4) {
      for (let x = 0; x < 64; x += 8) {
        const off = ((y / 4) % 2) * 4;
        const v = rng.range(0.88, 1.1);
        ctx.fillStyle = rgb(226 * v, 186 * v, 122 * v);
        ctx.beginPath(); ctx.ellipse(x + off + 4, y + 2, 3.6, 1.7, 0, 0, Math.PI * 2); ctx.fill();
        if (x + off + 4 > 60) { ctx.beginPath(); ctx.ellipse(x + off + 4 - 64, y + 2, 3.6, 1.7, 0, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = rgb(255, 238, 190, 0.4);
        ctx.fillRect(x + off + 2, y + 1, 3, 1);
      }
    }
    return canvasTexture(c);
  },

  lattice() { // steel lattice for the radio mast
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.strokeStyle = rgb(230, 230, 230); ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, 30, 30);
    ctx.beginPath(); ctx.moveTo(1, 1); ctx.lineTo(31, 31); ctx.moveTo(31, 1); ctx.lineTo(1, 31); ctx.stroke();
    return canvasTexture(c);
  },

  note() { // a quaver, for music floating out of a boom box
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 32, 32);
    ctx.fillStyle = '#ffffff';
    ctx.beginPath(); ctx.ellipse(11, 24, 6, 4.4, -0.45, 0, Math.PI * 2); ctx.fill();
    ctx.fillRect(15.2, 5, 2.6, 19.5);
    ctx.beginPath(); ctx.moveTo(17.8, 5); ctx.quadraticCurveTo(27, 8, 25, 18); ctx.quadraticCurveTo(24.5, 11.5, 17.8, 11); ctx.closePath(); ctx.fill();
    return canvasTexture(c, { repeat: false, nearest: false, mip: false });
  },

  skyClouds() {
    const c = makeCanvas(32, 32);
    const ctx = c.getContext('2d');
    fill(ctx, rgb(255, 255, 255));
    return canvasTexture(c);
  },
};

export function registerTexture(key, fn) { GENERATORS[key] = fn; }
export function textureKeys() { return Object.keys(GENERATORS); }
