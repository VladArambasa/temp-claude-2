// Interior furniture. Every Romanian house is legally required to contain a
// tiled stove, a carpet on the wall, a display cabinet and a television
// wearing a lace doily.
import * as THREE from 'three';
import { jarProp } from './props.js';

const PI = Math.PI;

function colOBB(W, x, z, hx, hz, y0, y1) {
  const v = W.p.world(x, 0, z, new THREE.Vector3());
  const b = W.p.world(0, y0, 0, new THREE.Vector3()).y;
  W.cell.col.addOBB(v.x, v.z, hx, hz, W.p.rot(), b, b + (y1 - y0));
}

export function bed(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.1, l = o.l ?? 2.0;
  p.box('wood', w + 0.1, 0.4, l + 0.1, 0, 0, 0, { color: o.wood ?? 0x6a4428 });
  p.box('plaid', w, 0.18, l - 0.1, 0, 0.4, 0.05, { color: 0xffffff, tm: 1.2 });
  p.box('wood', w + 0.1, 1.0, 0.08, 0, 0, -l / 2, { color: o.wood ?? 0x6a4428 });
  // the sacred pyramid of pillows
  for (let i = 0; i < 3; i++) p.box('embroidery', w * (0.8 - i * 0.18), 0.16, 0.42 - i * 0.05, 0, 0.58 + i * 0.15, -l / 2 + 0.3, { color: 0xffffff, tm: 0.6 });
  colOBB(W, 0, 0, w / 2 + 0.05, l / 2 + 0.05, 0, 0.62);
  return { sleep: W.p.world(0, 0.6, 0, new THREE.Vector3()) };
}

export function wardrobe(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.2;
  p.box('wood', w, 2.1, 0.6, 0, 0, 0, { color: o.color ?? 0x5a3a22, tm: 1 });
  p.box('paint', 0.02, 1.9, 0.01, 0, 0.1, 0.305, { color: 0x2a1a10, cast: false });
  p.box('paint', w * 0.35, 1.2, 0.01, -w * 0.24, 0.5, 0.306, { color: 0xb8c8d0, cast: false }); // mirror
  for (const s of [-1, 1]) p.box('paint', 0.03, 0.12, 0.03, s * 0.06, 1.05, 0.32, { color: 0xc8a050, cast: false });
  p.box('woodH', w * 0.7, 0.3, 0.45, w * 0.1, 2.1, 0, { color: 0xb8a070, tm: 0.6 }); // suitcases on top, forever
  colOBB(W, 0, 0, w / 2, 0.3, 0, 2.4);
  return { pos: W.p.world(0, 1.0, 0.35, new THREE.Vector3()) };
}

// glass-fronted display cabinet: plates, crystal, figurines, jars
export function bufet(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.6;
  p.box('wood', w, 0.9, 0.55, 0, 0, 0, { color: 0x6a4428, tm: 1 });
  p.box('wood', w + 0.04, 0.04, 0.6, 0, 0.9, 0, { color: 0x5a3a20 });
  p.box('wood', w, 1.1, 0.35, 0, 0.94, -0.1, { color: 0x6a4428, tm: 1 });
  p.box('lace', w * 0.9, 0.02, 0.4, 0, 0.92, 0.05, { color: 0xffffff, cast: false });
  for (const y of [1.3, 1.68]) p.box('wood', w - 0.08, 0.02, 0.3, 0, y, -0.1, { color: 0x5a3a20, cast: false });
  // plates standing up
  for (let i = 0; i < 4; i++) p.cylC('paint', 0.12, 0.12, 0.015, -w / 2 + 0.3 + i * 0.3, 1.47, -0.2, { rx: PI / 2, seg: 10, color: 0xf2f0e8, cast: false });
  // crystal glasses
  for (let i = 0; i < 5; i++) p.cyl('glass', 0.035, 0.025, 0.1, -w / 2 + 0.25 + i * 0.25, 1.32, -0.05, { seg: 6, color: 0xddeeff, cast: false });
  p.box('glass', w - 0.04, 1.0, 0.02, 0, 0.98, 0.075, { color: 0xc8d8e8, cast: false });
  colOBB(W, 0, 0, w / 2, 0.28, 0, 2.05);
  // slots for jars/figurines (world positions)
  const slots = [];
  for (let i = 0; i < 4; i++) slots.push(W.p.world(-w / 2 + 0.25 + i * (w - 0.5) / 3, 1.7, -0.1, new THREE.Vector3()));
  for (let i = 0; i < 3; i++) slots.push(W.p.world(-w / 2 + 0.35 + i * (w - 0.7) / 2, 0.94, 0.12, new THREE.Vector3()));
  return { slots };
}

export function chair(W, o = {}) {
  const p = W.p;
  const c = o.color ?? 0x7a5232;
  p.box('wood', 0.42, 0.05, 0.42, 0, 0.44, 0, { color: c });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.04, 0.44, 0.04, sx * 0.18, 0, sz * 0.18, { color: c, cast: false });
  p.box('wood', 0.42, 0.45, 0.04, 0, 0.49, -0.19, { color: c });
}

export function kitchenTable(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.2, d = o.d ?? 0.8;
  p.box('oilcloth', w + 0.06, 0.04, d + 0.06, 0, 0.72, 0, { color: 0xffffff, tm: 0.5 });
  p.box('oilcloth', w + 0.06, 0.18, 0.01, 0, 0.56, d / 2 + 0.03, { color: 0xffffff, tm: 0.5, cast: false });
  p.box('oilcloth', w + 0.06, 0.18, 0.01, 0, 0.56, -d / 2 - 0.03, { color: 0xffffff, tm: 0.5, cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.06, 0.72, 0.06, sx * (w / 2 - 0.06), 0, sz * (d / 2 - 0.06), { color: 0x6a4a2a, cast: false });
  colOBB(W, 0, 0, w / 2, d / 2, 0, 0.76);
  if (o.chairs !== false) {
    const n = o.chairs ?? 4;
    const spots = [[0, d / 2 + 0.35, PI], [0, -d / 2 - 0.35, 0], [w / 2 + 0.35, 0, -PI / 2], [-w / 2 - 0.35, 0, PI / 2]];
    for (let i = 0; i < n && i < 4; i++) { p.push(spots[i][0], 0, spots[i][1], spots[i][2]); chair(W); p.pop(); }
  }
  return { top: W.p.world(0, 0.76, 0, new THREE.Vector3()), w, d };
}

export function teracota(W) { // tiled stove: the heart of the house
  const p = W.p;
  p.box('stoveTiles', 1.0, 1.9, 0.7, 0, 0.1, 0, { color: 0xc8dcc0, tm: 0.5 });
  p.box('concrete', 1.1, 0.12, 0.8, 0, 0, 0, { color: 0x8a7a6a });
  p.box('stoveTiles', 1.1, 0.12, 0.8, 0, 2.0, 0, { color: 0xb8ccb0, tm: 0.5 });
  p.box('metal', 0.32, 0.28, 0.03, 0, 0.45, 0.36, { color: 0x2a2a2a });
  p.box('fire', 0.2, 0.12, 0.01, 0, 0.5, 0.375, { color: 0xffffff, cast: false });
  colOBB(W, 0, 0, 0.55, 0.4, 0, 2.1);
  W.cell.addLight(W.p.world(0, 0.6, 0.7, new THREE.Vector3()), { color: 0xff9040, intensity: 2.2, distance: 4, flicker: 0.4 });
}

export function aragaz(W) { // gas stove with the obligatory gas bottle
  const p = W.p;
  p.box('paint', 0.6, 0.85, 0.6, 0, 0, 0, { color: 0xf0eee6 });
  p.box('paint', 0.62, 0.02, 0.62, 0, 0.85, 0, { color: 0x2a2a2a });
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) p.cyl('paint', 0.07, 0.07, 0.02, x, 0.87, z, { seg: 8, color: 0x3a3a3a, cast: false });
  p.box('glass', 0.45, 0.3, 0.01, 0, 0.3, 0.305, { color: 0x404040, cast: false });
  p.cyl('paint', 0.15, 0.15, 0.6, 0.55, 0, 0.1, { seg: 9, color: 0x3a5aa8 }); // butelie
  p.cyl('metal', 0.04, 0.04, 0.08, 0.55, 0.6, 0.1, { seg: 6, color: 0x9a9a9a });
  colOBB(W, 0.15, 0, 0.5, 0.3, 0, 0.9);
  // a pot on the stove
  p.cyl('paint', 0.13, 0.11, 0.17, -0.15, 0.87, -0.15, { seg: 9, color: 0xe8e8e0 });
  p.cyl('paint', 0.133, 0.133, 0.015, -0.15, 1.03, -0.15, { seg: 9, color: 0x2a4a8a, cast: false });
}

export function fridge(W, o = {}) {
  const p = W.p;
  const h = o.h ?? 1.5;
  p.box('paint', 0.62, h, 0.62, 0, 0, 0, { color: 0xf2f0ea });
  p.box('paint', 0.62, 0.02, 0.01, 0, h * 0.62, 0.312, { color: 0xb0b0a8, cast: false });
  p.box('metal', 0.04, 0.3, 0.05, 0.25, h * 0.7, 0.33, { color: 0xb8b8b8, cast: false });
  p.box('paint', 0.18, 0.05, 0.01, -0.15, h - 0.12, 0.312, { color: 0x3a6aa8, cast: false }); // ARCTIC
  // magnets
  for (let i = 0; i < 4; i++) p.box('paint', 0.05, 0.05, 0.01, -0.2 + i * 0.12, h * 0.8 - (i % 2) * 0.1, 0.315, { color: [0xc83a2a, 0xe8c040, 0x3a8a4a, 0x2a5aa8][i], cast: false });
  colOBB(W, 0, 0, 0.31, 0.31, 0, h);
  return { pos: W.p.world(0, h / 2, 0.4, new THREE.Vector3()) };
}

export function tv(W) { // CRT on a little table, wearing its lace doily and a figurine
  const p = W.p;
  p.box('wood', 0.8, 0.6, 0.5, 0, 0, 0, { color: 0x5a3a22 });
  p.box('paint', 0.62, 0.5, 0.48, 0, 0.6, -0.02, { color: 0x3a3a38 });
  p.box('crt', 0.48, 0.38, 0.02, -0.03, 0.66, 0.225, { color: 0xffffff, cast: false });
  p.box('paint', 0.06, 0.35, 0.02, 0.24, 0.66, 0.226, { color: 0x2a2a2a, cast: false });
  p.box('lace', 0.55, 0.01, 0.45, 0, 1.1, -0.02, { color: 0xffffff, cast: false });
  p.cone('paint', 0.04, 0.09, -0.1, 1.11, 0, { seg: 6, color: 0xf8f8f8 });
  p.sphere('paint', 0.025, -0.1, 1.23, 0, { color: 0xf8f8f8 });
  p.cylC('metal', 0.005, 0.005, 0.5, 0.15, 1.3, -0.1, { rz: 0.5, color: 0x9a9a9a, seg: 3, cast: false }); // antenna
  p.cylC('metal', 0.005, 0.005, 0.5, 0.05, 1.3, -0.1, { rz: -0.5, color: 0x9a9a9a, seg: 3, cast: false });
  colOBB(W, 0, 0, 0.4, 0.25, 0, 1.1);
}

export function wallCarpet(W, w = 2.2, h = 1.5, y = 0.9, o = {}) {
  W.p.box(o.green ? 'carpetGreen' : 'carpet', w, h, 0.02, 0, y, 0.01, { color: 0xffffff, tm: Math.max(w, h), cast: false });
}

export function rug(W, w = 2, d = 1.4, o = {}) {
  W.p.box(o.green ? 'carpetGreen' : 'carpet', w, 0.012, d, 0, 0.002, 0, { color: 0xffffff, tm: Math.max(w, d), cast: false });
}

export function iconCorner(W) {
  const p = W.p;
  p.quad('icon', 0.36, 0.5, 0, 1.85, 0.03, { cast: false });
  p.box('embroidery', 0.65, 0.12, 0.02, 0, 2.12, 0.05, { color: 0xffffff, tm: 0.6, cast: false });
  for (const s of [-1, 1]) p.box('embroidery', 0.12, 0.6, 0.02, s * 0.3, 1.55, 0.05, { color: 0xffffff, tm: 0.6, cast: false });
  p.cyl('paint', 0.04, 0.03, 0.07, 0, 1.52, 0.12, { seg: 6, color: 0xa01a1a, cast: false }); // candelă
  p.sphere('candle', 0.018, 0, 1.6, 0.12, { cast: false });
  W.cell.addLight(W.p.world(0, 1.62, 0.2, new THREE.Vector3()), { color: 0xff6a3a, intensity: 1.2, distance: 3, flicker: 0.3 });
}

export function wallClock(W) {
  const p = W.p;
  p.box('wood', 0.3, 0.7, 0.12, 0, 1.5, 0.06, { color: 0x5a3a22 });
  p.cylC('paint', 0.11, 0.11, 0.01, 0, 2.02, 0.125, { rx: PI / 2, seg: 12, color: 0xf2eee0, cast: false });
  p.box('paint', 0.01, 0.07, 0.005, 0, 2.05, 0.132, { color: 0x1a1a1a, cast: false });
  p.box('metal', 0.04, 0.25, 0.01, 0, 1.6, 0.125, { color: 0xc8a040, cast: false });
}

export function photoFrame(W, x, y, o = {}) {
  W.p.box('wood', 0.32, 0.42, 0.02, x, y, 0.01, { color: 0x3a2412, cast: false });
  W.p.box('paint', 0.26, 0.36, 0.005, x, y + 0.03, 0.022, { color: o.color ?? 0x9a8e7a, cast: false });
}

export function calendarWall(W, x, y) {
  W.p.box('paint', 0.3, 0.42, 0.01, x, y, 0.005, { color: 0xf0ece0, cast: false });
  W.p.box('paint', 0.28, 0.16, 0.005, x, y + 0.24, 0.012, { color: 0x3a6aa0, cast: false });
}

export function shelf(W, w = 1.6, h = 1.8, levels = 4, o = {}) {
  const p = W.p;
  const d = o.d ?? 0.35;
  for (const s of [-1, 1]) p.box('wood', 0.04, h, d, s * (w / 2), 0, 0, { color: o.color ?? 0x7a5a38 });
  const slots = [];
  for (let i = 0; i < levels; i++) {
    const y = 0.1 + i * ((h - 0.15) / (levels - 1 || 1));
    p.box('wood', w, 0.03, d, 0, y, 0, { color: o.color ?? 0x7a5a38, cast: false });
    slots.push(y + 0.03);
  }
  colOBB(W, 0, 0, w / 2, d / 2, 0, h);
  return { slots, w, d };
}

// a shelf full of decorative (non-pickable) jars
export function jarShelf(W, w = 1.6, h = 1.8, levels = 4, o = {}) {
  const r = shelf(W, w, h, levels, o);
  const cols = o.colors ?? [0xa8401c, 0x9a3a18, 0x6a8a3a, 0x3a1022, 0xd8901c, 0xa8401c];
  let k = 0;
  for (const y of r.slots) {
    if (o.skipTop && y === r.slots[r.slots.length - 1]) continue;
    for (let x = -w / 2 + 0.12; x < w / 2 - 0.08; x += 0.16) {
      if ((k++ * 7) % 11 === 0 && o.gaps !== false) continue;
      jarProp(W, x, y, 0, { contents: cols[k % cols.length], scale: 1 });
    }
  }
  return r;
}

export function counter(W, w = 3, o = {}) {
  const p = W.p;
  p.box(o.mat ?? 'wood', w, 1.0, 0.6, 0, 0, 0, { color: o.color ?? 0x7a5232, tm: 1.2 });
  p.box('wood', w + 0.06, 0.05, 0.7, 0, 1.0, 0, { color: o.top ?? 0x5a3a20 });
  colOBB(W, 0, 0, w / 2, 0.3, 0, 1.05);
  return { top: W.p.world(0, 1.05, 0, new THREE.Vector3()) };
}

export function desk(W, o = {}) {
  const p = W.p;
  p.box('wood', 1.5, 0.05, 0.75, 0, 0.73, 0, { color: 0x6a4428 });
  p.box('wood', 0.45, 0.73, 0.7, -0.5, 0, 0, { color: 0x5a3a20 });
  p.box('wood', 0.04, 0.73, 0.7, 0.72, 0, 0, { color: 0x5a3a20 });
  colOBB(W, 0, 0, 0.75, 0.38, 0, 0.78);
  if (o.crt) {
    p.box('paint', 0.42, 0.36, 0.4, 0.3, 0.78, -0.1, { color: 0xd8d0b8 });
    p.box('crt', 0.32, 0.25, 0.01, 0.3, 0.83, 0.105, { color: 0xffffff, cast: false });
    p.box('paint', 0.45, 0.03, 0.15, 0.3, 0.78, 0.22, { color: 0xd8d0b8, cast: false });
  }
  if (o.papers) for (let i = 0; i < 3; i++) p.box('paint', 0.22, 0.04 + i * 0.03, 0.3, -0.4 + i * 0.05, 0.78, -0.05, { color: 0xf0ece0, ry: i * 0.2, cast: false });
  return { top: W.p.world(0, 0.78, 0, new THREE.Vector3()) };
}

export function filingCabinet(W) {
  const p = W.p;
  p.box('metal', 0.5, 1.3, 0.6, 0, 0, 0, { color: 0x7a8070 });
  for (let i = 0; i < 4; i++) p.box('metal', 0.12, 0.03, 0.02, 0, 0.25 + i * 0.3, 0.31, { color: 0x3a3a3a, cast: false });
  colOBB(W, 0, 0, 0.25, 0.3, 0, 1.3);
}

export function bookshelf(W, w = 1.2, o = {}) {
  const r = shelf(W, w, 2.0, 5, { color: 0x4a3018 });
  const cols = [0x7a2a1a, 0x2a4a7a, 0x3a5a2a, 0x6a5a3a, 0x1a1a1a, 0x8a6a2a, 0x5a2a4a];
  let k = 0;
  for (const y of r.slots.slice(0, 4)) {
    for (let x = -w / 2 + 0.06; x < w / 2 - 0.05;) {
      const bw = 0.03 + ((k * 13) % 5) * 0.012, bh = 0.22 + ((k * 7) % 4) * 0.03;
      W.p.box('bookCover', bw, bh, 0.22, x + bw / 2, y, 0, { color: cols[k % cols.length], tm: 0.2, cast: false });
      x += bw + 0.004;
      k++;
    }
  }
  void o;
  return r;
}

export function sofa(W) {
  const p = W.p;
  p.box('cloth', 1.9, 0.45, 0.8, 0, 0, 0, { color: 0x6a3a2a });
  p.box('cloth', 1.9, 0.5, 0.2, 0, 0.45, -0.3, { color: 0x6a3a2a });
  for (const s of [-1, 1]) p.box('cloth', 0.15, 0.6, 0.8, s * 0.95, 0, 0, { color: 0x5a2a1a });
  p.box('lace', 1.5, 0.01, 0.5, 0, 0.955, -0.3, { color: 0xffffff, cast: false });
  colOBB(W, 0, 0, 1.0, 0.4, 0, 0.6);
}

export function sink(W) {
  const p = W.p;
  p.box('paint', 0.8, 0.85, 0.5, 0, 0, 0, { color: 0xe8e8e0 });
  p.box('metal', 0.5, 0.05, 0.35, 0, 0.83, 0.02, { color: 0x9a9a9a, cast: false });
  p.cyl('metal', 0.02, 0.02, 0.25, 0, 0.85, -0.18, { seg: 5, color: 0xb8b8b8, cast: false });
  colOBB(W, 0, 0, 0.4, 0.25, 0, 0.88);
}

export function ceilingBulb(W, x, y, z, o = {}) {
  const p = W.p;
  p.cyl('paint', 0.006, 0.006, 0.5, x, y - 0.5, z, { seg: 3, color: 0x1a1a1a, cast: false });
  p.sphere('lamp', 0.06, x, y - 0.55, z, { color: 0xfff4d8, cast: false });
  if (o.shade) p.cone('paint', 0.22, 0.14, x, y - 0.5, z, { seg: 8, color: o.shade });
  W.cell.addLight(W.p.world(x, y - 0.65, z, new THREE.Vector3()), { color: o.color ?? 0xffd8a0, intensity: o.intensity ?? 9, distance: o.distance ?? 9 });
}

export function candleStand(W) { // sfeșnic with sand and burning candles
  const p = W.p;
  p.cyl('metal', 0.06, 0.12, 1.0, 0, 0, 0, { seg: 8, color: 0xc8a040, col: true });
  p.cyl('gold', 0.45, 0.4, 0.12, 0, 1.0, 0, { seg: 10, color: 0xc8a040 });
  p.cyl('paint', 0.42, 0.42, 0.02, 0, 1.1, 0, { seg: 10, color: 0xd8c8a0, cast: false });
  for (let i = 0; i < 9; i++) {
    const a = i * 2.4, r = 0.1 + (i % 3) * 0.1;
    p.cyl('paint', 0.008, 0.008, 0.18, Math.cos(a) * r, 1.1, Math.sin(a) * r, { seg: 4, color: 0xe8d8a0, cast: false });
    p.sphere('candle', 0.012, Math.cos(a) * r, 1.3, Math.sin(a) * r, { sy: 1.6, cast: false });
  }
  W.cell.addLight(W.p.world(0, 1.5, 0, new THREE.Vector3()), { color: 0xffb060, intensity: 4, distance: 6, flicker: 0.35 });
}

export function iconostasis(W, w = 7, h = 4.2) {
  const p = W.p;
  p.box('wood', w, h, 0.25, 0, 0, 0, { color: 0x6a4020, tm: 2 });
  p.box('gold', w + 0.1, 0.2, 0.3, 0, h, 0, { color: 0xd8b040 });
  const cols = 5;
  for (let r = 0; r < 2; r++) for (let c = 0; c < cols; c++) {
    const x = -w / 2 + 0.7 + c * ((w - 1.4) / (cols - 1));
    if (r === 0 && c === 2) continue; // the royal doors
    const y = r === 0 ? 1.4 : 3.1, ih = r === 0 ? 1.6 : 1.0, iw = r === 0 ? 0.9 : 0.6;
    p.box('gold', iw + 0.1, ih + 0.1, 0.02, x, y - ih / 2 - 0.05, 0.13, { color: 0xd8b040, cast: false });
    p.quad('icon', iw, ih, x, y, 0.15, { cast: false });
  }
  p.box('gold', 1.2, 2.2, 0.06, 0, 0, 0.14, { color: 0xc8a040 });
  W.cell.col.addOBB(...(() => { const v = p.world(0, 0, 0, new THREE.Vector3()); return [v.x, v.z]; })(), w / 2, 0.15, p.rot(), p.world(0, 0, 0).y, p.world(0, h, 0).y);
}

// A stasidie: a tall wooden stall against the wall (local z = 0), its seat facing +z, for the
// old people at the Liturgy.
export function stasidie(W) {
  const p = W.p;
  p.box('wood', 0.9, 1.62, 0.08, 0, 0, 0.09, { color: 0x4e321c });                       // back
  p.box('wood', 0.98, 0.07, 0.3, 0, 1.62, 0.2, { color: 0x4e321c });                      // the little roof
  for (const ax of [-1, 1]) {
    p.box('wood', 0.08, 0.92, 0.5, ax * 0.41, 0, 0.3, { color: 0x5a3a20 });               // sides
    p.box('wood', 0.11, 0.05, 0.54, ax * 0.41, 0.92, 0.31, { color: 0x6a4a2a });          // arm rests
  }
  p.box('wood', 0.74, 0.06, 0.44, 0, 0.39, 0.32, { color: 0x6a4a2a });                    // seat
  p.box('wood', 0.74, 0.39, 0.04, 0, 0, 0.52, { color: 0x4e321c });                       // front, under the seat
  const c = p.world(0, 0, 0.3, new THREE.Vector3());
  W.cell.col.addOBB(c.x, c.z, 0.45, 0.25, p.rot(), c.y, c.y + 0.92);
}

export function chandelier(W, x, y, z) {
  const p = W.p;
  p.cyl('metal', 0.01, 0.01, 1.0, x, y - 1.0, z, { seg: 3, color: 0xc8a040, cast: false });
  p.geo('gold', new THREE.TorusGeometry(0.5, 0.03, 4, 12), x, y - 1.05, z, { rx: PI / 2, color: 0xd8b040, cast: false });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.sphere('candle', 0.025, x + Math.cos(a) * 0.5, y - 0.98, z + Math.sin(a) * 0.5, { sy: 1.5, cast: false }); }
  W.cell.addLight(W.p.world(x, y - 1.2, z, new THREE.Vector3()), { color: 0xffc070, intensity: 7, distance: 10, flicker: 0.15 });
}

export function cazanTuica(W) { // the copper still
  const p = W.p;
  p.box('brick', 1.3, 0.8, 1.3, 0, 0, 0, { tm: 0.6, col: true });
  p.box('fire', 0.4, 0.25, 0.02, 0, 0.15, 0.66, { cast: false });
  p.cyl('paint', 0.6, 0.55, 0.8, 0, 0.8, 0, { seg: 12, color: 0xc07040 });
  p.sphere('paint', 0.45, 0, 1.6, 0, { sy: 0.6, color: 0xc07040 });
  p.cylC('paint', 0.05, 0.05, 1.6, 0.8, 1.8, 0, { rz: -1.1, seg: 6, color: 0xc07040 });
  p.cyl('wood', 0.38, 0.35, 0.9, 1.6, 0, 0, { seg: 9, color: 0x6a4a2a, col: true });
  W.cell.addLight(W.p.world(0, 0.3, 0.9, new THREE.Vector3()), { color: 0xff7030, intensity: 3, distance: 5, flicker: 0.5 });
}

export function pegCoats(W) {
  const p = W.p;
  p.box('wood', 1.0, 0.08, 0.04, 0, 1.75, 0.02, { color: 0x5a3a20, cast: false });
  const cols = [0x3a4a6a, 0x6a3a2a, 0x4a4a42];
  for (let i = 0; i < 3; i++) p.box('cloth', 0.3, 0.8, 0.12, -0.3 + i * 0.3, 0.95, 0.08, { color: cols[i] });
  // the bag containing other bags, hanging on its hook
  p.box('bagPlastic', 0.25, 0.32, 0.1, 0.45, 1.3, 0.08, { color: 0xffffff });
}

export function tablePlate(W, x, y, z, o = {}) {
  W.p.cyl('paint', 0.11, 0.08, 0.02, x, y, z, { seg: 10, color: 0xf2f0e8, cast: false });
  if (o.food) W.p.sphere('paint', 0.06, x, y + 0.04, z, { sy: 0.5, color: o.food, cast: false });
}
