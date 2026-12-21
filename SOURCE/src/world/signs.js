// Romanian signage. Every sign in the valley is painted into an atlas texture
// so that MAGAZIN MIXT, ATENȚIE CÂINE RĂU and friends cost a single draw call
// (two, now that the valley has a bank, a school, a police post and a bus: when
// a page is full, the next one starts, with its own material, 'signs2', …).
import * as THREE from 'three';
import { makeCanvas, canvasTexture } from '../engine/textures.js';
import { registerMaterial } from '../engine/materials.js';
import { RNG } from '../engine/rng.js';

const ATLAS = 2048;

export const STYLES = {
  // bg, fg, font, border
  board: { bg: '#2f4f7a', fg: '#f4eedc', font: '700 {s}px Cinzel, serif', border: '#d8c89a', grain: true },
  shop: { bg: '#1f5a3a', fg: '#f6efd4', font: '700 {s}px "EB Garamond", serif', border: '#e3d39c' },
  white: { bg: '#f2f0e8', fg: '#1a1a1a', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#1a1a1a' },
  village: { bg: '#f4f2ea', fg: '#111111', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#111111', thick: 0.06 },
  villageExit: { bg: '#f4f2ea', fg: '#111111', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#111111', thick: 0.06, slash: '#c0201a' },
  street: { bg: '#1e3f8a', fg: '#ffffff', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#ffffff' },
  hand: { bg: '#c8b28a', fg: '#2a1a0a', font: 'italic 700 {s}px "EB Garamond", serif', border: null, wood: true },
  handRed: { bg: '#d8ccb0', fg: '#a01810', font: 'italic 700 {s}px "EB Garamond", serif', border: null, wood: true },
  cardboard: { bg: '#b89868', fg: '#1a120a', font: '700 {s}px "Comic Sans MS", "EB Garamond", sans-serif', border: null },
  danger: { bg: '#f0d020', fg: '#111111', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#111111' },
  taxi: { bg: '#f2c418', fg: '#111111', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  // the liveries of the cars that come when called: police, ambulance, firemen, gendarmes
  policeCar: { bg: '#f0f0ec', fg: '#1e3a8a', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  ambulance: { bg: '#f2f2ee', fg: '#c41e1e', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  fireTruck: { bg: '#c41e1e', fg: '#ffffff', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  gendarmes: { bg: '#24303f', fg: '#f2f2ea', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  red: { bg: '#b02018', fg: '#ffffff', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#ffffff' },
  // the night: Turbo's Dacia; the two parties of Ulița Prunilor
  turbo: { bg: '#0c0c0e', fg: '#e8c040', font: 'italic 900 {s}px Arial, Helvetica, sans-serif', border: null },
  plm: { bg: '#e8761a', fg: '#ffffff', font: '900 {s}px Arial, Helvetica, sans-serif', border: '#ffffff' },
  plmPoster: { bg: '#f4ead0', fg: '#c8501a', font: '900 {s}px Arial, Helvetica, sans-serif', border: '#e8761a', thick: 0.05 },
  pnm: { bg: '#1e3a2a', fg: '#e8c870', font: '700 {s}px Cinzel, serif', border: '#e8c870' },
  pnmPoster: { bg: '#e8e4d8', fg: '#1e3a2a', font: '900 {s}px Arial, Helvetica, sans-serif', border: '#1e3a2a', thick: 0.05 },
  // brass, with the letters engraved and blacked in: readable from across the street
  plaque: { bg: '#b89442', fg: '#24170a', font: '700 {s}px Cinzel, serif', border: '#4a3410', thick: 0.035, brass: true, carved: true, minPx: 80 },
  stone: { bg: '#8a867c', fg: '#2a2a28', font: '700 {s}px Cinzel, serif', border: null, carved: true },
  forest: { bg: '#2f5a2a', fg: '#f8e8a0', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#f8e8a0' },
  rusty: { bg: '#8a4a2a', fg: '#f0e0c0', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#d0b090', rust: true },
  concreteLetters: { bg: '#c8c2b4', fg: '#7a2018', font: '900 {s}px Arial, Helvetica, sans-serif', border: null },
  neon: { bg: '#0a0608', fg: '#ff4a7a', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#ff4a7a', neon: true },
  paper: { bg: '#ece6d4', fg: '#2a2418', font: '600 {s}px "EB Garamond", serif', border: null },
  monastery: { bg: '#3a2012', fg: '#e8c870', font: '700 {s}px Cinzel, serif', border: '#c8a050' },
  blue: { bg: '#2a5a9a', fg: '#ffffff', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#ffffff' },
  dest: { bg: '#141210', fg: '#ffb428', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#2a2620' },
  busBand: { bg: '#f4f2ea', fg: '#c81e1e', font: 'italic 900 {s}px Arial, Helvetica, sans-serif', border: null },
  // a Romanian number plate: the blue band of the Union on the left, with its stars and «RO»
  plate: { bg: '#f6f6f2', fg: '#141414', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#141414', thick: 0.07, eu: true },
  // a Spanish one (Marius's, from Valencia: data/cars.js): the same band, «E»
  plateES: { bg: '#f6f6f2', fg: '#141414', font: '700 {s}px Arial, Helvetica, sans-serif', border: '#141414', thick: 0.07, eu: true, euText: 'E' },
  chalk: { bg: '#2c3a30', fg: '#e8ecdf', font: 'italic 600 {s}px "EB Garamond", serif', border: '#6a4a2a', thick: 0.05 },
  // the blue house-number plate: white inset frame, a little tricolour on top, two screws
  houseNo: { bg: '#1b3f93', fg: '#ffffff', font: '700 {s}px Arial, Helvetica, sans-serif', border: null, houseNo: true, minPx: 72 },
};

class Page {
  constructor() {
    this.canvas = makeCanvas(ATLAS, ATLAS);
    this.ctx = this.canvas.getContext('2d');
    this.ctx.fillStyle = '#808080';
    this.ctx.fillRect(0, 0, ATLAS, ATLAS);
    this.texture = null;
  }
}

export const signMaterialName = (page) => (page ? 'signs' + (page + 1) : 'signs');

class Atlas {
  constructor() {
    this.pages = [new Page()];
    this.page = 0;
    this.x = 0; this.y = 0; this.rowH = 0;
    this.neonCanvas = makeCanvas(1024, 512);
    this.nctx = this.neonCanvas.getContext('2d');
    this.nx = 0; this.ny = 0; this.nRowH = 0;
  }
  // the first page keeps its old names (the exporter and older code use them)
  get canvas() { return this.pages[0].canvas; }
  get ctx() { return this.pages[this.page].ctx; }
  get texture() { return this.pages[0].texture; }
  set texture(t) { this.pages[0].texture = t; }
  alloc(w, h, neon = false) {
    if (neon) {
      if (this.nx + w > 1024) { this.nx = 0; this.ny += this.nRowH + 2; this.nRowH = 0; }
      const r = { x: this.nx, y: this.ny, w, h, neon: true };
      this.nx += w + 2; this.nRowH = Math.max(this.nRowH, h);
      return r;
    }
    if (this.x + w > ATLAS) { this.x = 0; this.y += this.rowH + 2; this.rowH = 0; }
    if (this.y + h > ATLAS) {
      // this page is full: turn it
      this.page++;
      this.x = 0; this.y = 0; this.rowH = 0;
      if (!this.pages[this.page]) {
        const pg = new Page();
        this.pages.push(pg);
        if (this.pages[0].texture) {
          pg.texture = pageTexture(pg);
          registerMaterial(signMaterialName(this.page), new THREE.MeshLambertMaterial({ map: pg.texture, vertexColors: true }));
        }
      }
    }
    const r = { x: this.x, y: this.y, w, h, page: this.page };
    this.x += w + 2; this.rowH = Math.max(this.rowH, h);
    return r;
  }
  // start painting from the top of the first page again (the asset exporter does this)
  rewind() { this.page = 0; this.x = 0; this.y = 0; this.rowH = 0; this.nx = 0; this.ny = 0; this.nRowH = 0; SHARED.clear(); }
}

function pageTexture(pg) {
  const t = canvasTexture(pg.canvas, { repeat: false, nearest: false, mip: true });
  t.anisotropy = 4;
  t.flipY = false;
  return t;
}

let atlas = null;
export function signAtlas() { if (!atlas) atlas = new Atlas(); return atlas; }

function fitFont(ctx, style, lines, w, h) {
  let s = Math.floor(h / (lines.length * 1.12));
  for (; s > 6; s--) {
    ctx.font = style.font.replace('{s}', s);
    const maxW = Math.max(...lines.map((l) => ctx.measureText(l).width));
    if (maxW < w * 0.9 && s * lines.length * 1.15 < h * 0.88) break;
  }
  return s;
}

// Paint a sign into the atlas. Returns UV rect {u0,v0,u1,v1, neon}
const SHARED = new Map();     // street plates and house numbers repeat: paint each once
export function paintSign(text, styleName = 'board', aspect = 3, px = 64) {
  const A = signAtlas();
  const style = STYLES[styleName] || STYLES.board;
  const key = (style.houseNo || styleName === 'street') ? `${styleName}|${text}|${aspect.toFixed(3)}|${px}` : null;
  if (key && SHARED.has(key)) return SHARED.get(key);
  const res = paintSignNow(A, style, text, aspect, px);
  if (key) SHARED.set(key, res);
  return res;
}

function paintSignNow(A, style, text, aspect, px) {
  const lines = String(text).split('\n');
  px = Math.max(px, style.minPx || 0);
  let h = Math.max(32, Math.round(px * Math.max(1, lines.length * 0.8)));
  let w = Math.round(h * aspect);
  if (w > 1000) { h = Math.max(24, Math.round(h * 1000 / w)); w = 1000; }   // keep the shape, lose a little sharpness
  // every sign gets a border of its own background around it in the atlas, so that
  // from far away (small mipmaps) it never borrows colour from its neighbours
  const PAD = style.neon ? 2 : 3;
  const r = A.alloc(w + PAD * 2, h + PAD * 2, !!style.neon);
  const ctx = style.neon ? A.nctx : A.ctx;
  if (style.neon) A.neonDirty = true; else A.pages[r.page].dirty = true;
  ctx.save();
  ctx.translate(r.x + PAD, r.y + PAD);
  ctx.fillStyle = style.bg;
  if (style.brass) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, '#dcb862'); g.addColorStop(0.45, '#c09a46'); g.addColorStop(1, '#8e6c26');
    ctx.fillStyle = g;
  }
  ctx.fillRect(-PAD, -PAD, w + PAD * 2, h + PAD * 2);
  const rng = new RNG(text.length * 31 + w);
  if (style.wood || style.grain) {
    for (let i = 0; i < h; i += 2) {
      ctx.fillStyle = `rgba(0,0,0,${0.04 + rng.next() * 0.06})`;
      ctx.fillRect(0, i, w, 1);
    }
  }
  if (style.wood) {
    ctx.fillStyle = 'rgba(60,40,20,0.35)';
    for (let i = 1; i < 3; i++) ctx.fillRect(0, (h / 3) * i, w, 1);
  }
  if (style.rust) {
    for (let i = 0; i < 40; i++) { ctx.fillStyle = `rgba(90,40,10,${rng.next() * 0.5})`; ctx.fillRect(rng.next() * w, rng.next() * h, rng.next() * 8 + 2, rng.next() * 6 + 1); }
  }
  if (style.brass) {
    // a few broad, soft streaks of polish, a bevel of light along the top edge, shadow along the bottom
    const rb = new RNG(w * 7 + h);
    for (let i = 0; i < 5; i++) { ctx.fillStyle = `rgba(255,244,210,${0.05 + rb.next() * 0.06})`; ctx.fillRect(0, Math.round(rb.next() * h), w, Math.max(2, Math.round(h * 0.05))); }
    const bv = Math.max(2, Math.round(h * 0.045));
    ctx.fillStyle = 'rgba(255,245,210,0.45)'; ctx.fillRect(0, 0, w, bv); ctx.fillRect(0, 0, bv, h);
    ctx.fillStyle = 'rgba(40,24,4,0.45)'; ctx.fillRect(0, h - bv, w, bv); ctx.fillRect(w - bv, 0, bv, h);
  }
  if (style.metal) {
    const g = ctx.createLinearGradient(0, 0, 0, h);
    g.addColorStop(0, 'rgba(255,255,255,0.12)'); g.addColorStop(1, 'rgba(0,0,0,0.2)');
    ctx.fillStyle = g; ctx.fillRect(0, 0, w, h);
  }
  let textBox = null;
  if (style.eu) {
    const bw = Math.round(h * 0.6);
    ctx.fillStyle = '#1d3f9a'; ctx.fillRect(0, 0, bw, h);
    ctx.fillStyle = '#f6d21c';
    const cx = bw / 2, cy = h * 0.36, rr = h * 0.17, dot = Math.max(0.8, h * 0.028);
    for (let i = 0; i < 12; i++) { const a = (i / 12) * Math.PI * 2; ctx.beginPath(); ctx.arc(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr, dot, 0, Math.PI * 2); ctx.fill(); }
    ctx.fillStyle = '#ffffff'; ctx.font = `700 ${Math.max(6, Math.round(h * 0.3))}px Arial, Helvetica, sans-serif`;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(style.euText || 'RO', cx, h * 0.77);
    textBox = { x: bw, y: 0, w: w - bw, h };
  }
  if (style.houseNo) {
    // white frame with rounded corners, inset; the flag at the top inside it; a screw each side
    const t = Math.max(2, Math.round(h * 0.045)), m = Math.round(h * 0.09), rr = h * 0.12;
    const x0 = m, y0 = m, x1 = w - m, y1 = h - m;
    ctx.strokeStyle = '#ffffff'; ctx.lineWidth = t;
    ctx.beginPath();
    ctx.moveTo(x0 + rr, y0); ctx.lineTo(x1 - rr, y0); ctx.quadraticCurveTo(x1, y0, x1, y0 + rr);
    ctx.lineTo(x1, y1 - rr); ctx.quadraticCurveTo(x1, y1, x1 - rr, y1); ctx.lineTo(x0 + rr, y1);
    ctx.quadraticCurveTo(x0, y1, x0, y1 - rr); ctx.lineTo(x0, y0 + rr); ctx.quadraticCurveTo(x0, y0, x0 + rr, y0);
    ctx.closePath(); ctx.stroke();
    const fw = h * 0.28, fh = h * 0.12, fx = w / 2 - fw / 2, fy = y0 + t * 1.5;
    ['#1d4fb8', '#f6d21c', '#d4202a'].forEach((c, i) => { ctx.fillStyle = c; ctx.fillRect(fx + (i * fw) / 3, fy, fw / 3 + 0.5, fh); });
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'; ctx.lineWidth = Math.max(1, t * 0.35); ctx.strokeRect(fx, fy, fw, fh);
    const sr = Math.max(2, h * 0.045);
    for (const sx of [m * 0.5 + 0.5, w - m * 0.5 - 0.5]) {
      ctx.fillStyle = '#121212'; ctx.beginPath(); ctx.arc(sx, h / 2, sr, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = '#5a5a5a'; ctx.beginPath(); ctx.arc(sx - sr * 0.25, h / 2 - sr * 0.25, sr * 0.45, 0, Math.PI * 2); ctx.fill();
    }
    textBox = { x: x0 + t, y: fy + fh, w: x1 - x0 - t * 2, h: y1 - (fy + fh) - t * 0.5, big: true };
  }
  if (style.border) {
    const t = Math.max(2, Math.round(h * (style.thick || 0.04)));
    ctx.strokeStyle = style.border; ctx.lineWidth = t;
    ctx.strokeRect(t * 1.5, t * 1.5, w - t * 3, h - t * 3);
    if (style.brass) {
      // the engraved frame catches the light on its lower edge; four screws hold the plate
      ctx.strokeStyle = 'rgba(255,240,200,0.4)'; ctx.lineWidth = Math.max(1, t * 0.4);
      ctx.strokeRect(t * 1.5 + t * 0.6, t * 1.5 + t * 0.6, w - t * 3, h - t * 3);
      const sr = Math.max(2.5, h * 0.035), m = t * 1.5 + sr * 2.2;
      for (const [sx, sy] of [[m * 0.55, m * 0.55], [w - m * 0.55, m * 0.55], [m * 0.55, h - m * 0.55], [w - m * 0.55, h - m * 0.55]]) {
        if (sr * 4 > h * 0.5) break;
        ctx.fillStyle = '#6a5020'; ctx.beginPath(); ctx.arc(sx, sy, sr, 0, Math.PI * 2); ctx.fill();
        ctx.fillStyle = '#e8cc80'; ctx.beginPath(); ctx.arc(sx - sr * 0.2, sy - sr * 0.2, sr * 0.62, 0, Math.PI * 2); ctx.fill();
        ctx.strokeStyle = '#4a3410'; ctx.lineWidth = Math.max(1, sr * 0.3); ctx.beginPath(); ctx.moveTo(sx - sr * 0.6, sy + sr * 0.3); ctx.lineTo(sx + sr * 0.6, sy - sr * 0.3); ctx.stroke();
      }
    }
  }
  const tb = textBox || { x: 0, y: 0, w, h };
  let s = fitFont(ctx, style, lines, tb.w, tb.h);
  if (tb.big) {
    // house numbers: the digits fill the plate (cap height, not the whole em box)
    s = Math.floor(tb.h * 1.18);
    ctx.font = style.font.replace('{s}', s);
    while (s > 8 && Math.max(...lines.map((l) => ctx.measureText(l).width)) > tb.w * 0.86) { s--; ctx.font = style.font.replace('{s}', s); }
  }
  ctx.font = style.font.replace('{s}', s);
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const lh = s * 1.12;
  const y0 = tb.y + tb.h / 2 - (lines.length - 1) * lh / 2 + s * 0.04;
  lines.forEach((ln, i) => {
    if (style.neon) {
      ctx.shadowColor = style.fg; ctx.shadowBlur = s * 0.5;
    }
    if (style.carved) {
      const o = Math.max(1, Math.round(s * 0.045));
      ctx.fillStyle = style.brass ? 'rgba(255,244,214,0.55)' : 'rgba(255,255,255,0.35)';
      ctx.fillText(ln, tb.x + tb.w / 2 + o, y0 + i * lh + o);
    }
    ctx.fillStyle = style.fg;
    ctx.fillText(ln, tb.x + tb.w / 2, y0 + i * lh);
  });
  ctx.shadowBlur = 0;
  if (style.slash) {
    ctx.strokeStyle = style.slash; ctx.lineWidth = h * 0.09;
    ctx.beginPath(); ctx.moveTo(w * 0.06, h * 0.9); ctx.lineTo(w * 0.94, h * 0.1); ctx.stroke();
  }
  // weathering
  if (!style.brass && !style.houseNo) for (let i = 0; i < 12; i++) { ctx.fillStyle = `rgba(0,0,0,${rng.next() * 0.08})`; ctx.fillRect(rng.next() * w, rng.next() * h, rng.next() * 20, rng.next() * 10); }
  ctx.restore();
  const size = style.neon ? [1024, 512] : [ATLAS, ATLAS];
  const ax = r.x + PAD, ay = r.y + PAD;
  return { u0: ax / size[0], v0: ay / size[1], u1: (ax + w) / size[0], v1: (ay + h) / size[1], neon: !!style.neon, page: r.page || 0 };
}

export function signTextures() {
  const A = signAtlas();
  if (!A.texture) {
    A.pages.forEach((pg, i) => {
      pg.texture = pageTexture(pg);
      if (i) registerMaterial(signMaterialName(i), new THREE.MeshLambertMaterial({ map: pg.texture, vertexColors: true }));
    });
    A.neonTexture = canvasTexture(A.neonCanvas, { repeat: false, nearest: false, mip: true });
    A.neonTexture.flipY = false;
  }
  // only the pages painted on since the last upload go to the GPU again
  for (const pg of A.pages) if (pg.texture && pg.dirty) { pg.texture.needsUpdate = true; pg.dirty = false; }
  if (A.neonDirty) { A.neonTexture.needsUpdate = true; A.neonDirty = false; }
  return A;
}

// Quad geometry (facing +z) mapped to a sign UV rect. flipY=false atlas: v grows downward.
export function signQuadGeo(w, h, uv) {
  const g = new THREE.PlaneGeometry(w, h);
  const a = g.attributes.uv;
  // PlaneGeometry uv: (0,1) top-left, (1,1) top-right, (0,0) bottom-left, (1,0) bottom-right
  for (let i = 0; i < a.count; i++) {
    const u = a.getX(i), v = a.getY(i);
    a.setXY(i, uv.u0 + (uv.u1 - uv.u0) * u, uv.v0 + (uv.v1 - uv.v0) * (1 - v));
  }
  return g;
}
