// The prop library: houses, fences, wells, Dacias, carts, poles with too many
// cables, troițe, haystacks and everything else a valley needs to feel lived in.
// Builders work in the local frame of W.p (a Placer). Front faces +z.
import * as THREE from 'three';
import { Batch, Placer, gableGeo, hipRoofGeo, latheGeo, mat4 } from '../engine/geometry.js';
import { paintSign, signQuadGeo, signMaterialName } from './signs.js';
import { RNG } from '../engine/rng.js';
import { G } from '../game.js';

export const PAL = {
  walls: [0xf2efe6, 0xeae2ca, 0xbcd4e6, 0xc9dcb4, 0xf0dc9c, 0xe9c6b9, 0xd6e0e8, 0xa3c8dc, 0xdcbc92, 0xe6e6d6],
  bands: [0x4f7fae, 0x6f925a, 0xa84a3a, 0x7a5a38, 0xc8a850, 0x3a5a8a],
  plinths: [0x6e6a60, 0x58687a, 0x80564a, 0x5a6a50],
  frames: [0xf4f4ee, 0x3a6aa0, 0x6a8a4a, 0x8a5a30, 0xece2c0],
  roofsTin: [0x6a8a5a, 0x9a3a2a, 0x3a5a7a, 0xa8a8a8, 0x7a4a2a],
  cars: [0xe8e4d8, 0xc8b88a, 0x8a2a20, 0x2a4a7a, 0x5a7a5a, 0xd8c040, 0x9a9a92],
};

const V = new THREE.Vector3();

export class WorldCtx {
  constructor(cell, terrain = null) {
    this.cell = cell;
    this.batch = new Batch(cell.exterior ? 96 : 48);
    this.p = new Placer(this.batch, cell.col);
    this.p.cellId = cell.id;
    this.terrain = terrain;
    this.smoke = [];
    this.cables = [];
    this.pools = [];
    this.doors = [];
    this.rng = new RNG(cell.id.length * 997 + 13);
    this.benches = [];
    this.wells = [];
  }
  ground(x, z) { return this.terrain ? this.terrain.getHeight(x, z) : 0; }
  groundMin(x, z, rot, w, d) {
    const c = Math.cos(rot), s = Math.sin(rot);
    let m = Infinity;
    for (const [lx, lz] of [[-w / 2, -d / 2], [w / 2, -d / 2], [-w / 2, d / 2], [w / 2, d / 2], [0, 0]]) {
      m = Math.min(m, this.ground(x + lx * c + lz * s, z - lx * s + lz * c));
    }
    return m;
  }
  at(x, z, rot, fn, o = {}) {
    const y = (o.y ?? (o.w ? this.groundMin(x, z, rot, o.w, o.d ?? o.w) : this.ground(x, z))) + (o.dy || 0);
    this.p.push(x, y, z, rot);
    const r = fn(this, o);
    this.p.pop();
    return r;
  }
  worldPos(x, y, z) { return this.p.world(x, y, z, new THREE.Vector3()); }
  worldYawOf(lx, lz) {
    // yaw (player convention, 0 = -z) of a local direction
    const a = this.p.world(0, 0, 0, new THREE.Vector3());
    const b = this.p.world(lx, 0, lz, new THREE.Vector3());
    return Math.atan2(-(b.x - a.x), -(b.z - a.z));
  }
}

// ------------------------------------------------------------ signs
export function signAt(W, text, style, w, h, x, y, z, o = {}) {
  // (tests/signs.js: where every sign went, to find the ones that hang in the air)
  if (globalThis.__signLog && W.p?.world) {
    const ry = o.ry || 0, rx = o.rx || 0, c = W.p.world(x, y, z, new THREE.Vector3());
    const at = (dx, dy, dz) => W.p.world(x + dx, y + dy, z + dz, new THREE.Vector3()).sub(c);
    const right = at(Math.cos(ry), 0, -Math.sin(ry)), up = at(Math.sin(rx) * Math.sin(ry), Math.cos(rx), Math.sin(rx) * Math.cos(ry)), nrm = at(Math.cos(rx) * Math.sin(ry), -Math.sin(rx), Math.cos(rx) * Math.cos(ry));
    globalThis.__signLog.push({ text, style, w, h, c: c.toArray(), right: right.toArray(), up: up.toArray(), n: nrm.toArray(), back: o.back !== false, cell: W.cell?.id });
  }
  const uv = paintSign(text, style, w / h, o.px || 64);
  const geo = signQuadGeo(w, h, uv);
  W.p.geo(uv.neon ? 'neonSigns' : signMaterialName(uv.page), geo, x, y, z, { ry: o.ry || 0, rx: o.rx || 0, cast: false });
  if (o.back !== false && !uv.neon) {
    // the board behind it, a centimetre back, so the two never fight over the same depth
    const ry = o.ry || 0;
    W.p.box('wood', w + 0.04, h + 0.04, 0.03, x - Math.sin(ry) * 0.025, y - h / 2 - 0.02, z - Math.cos(ry) * 0.025, { ry, color: o.backColor ?? 0x6a5a48, cast: false, tm: 1 });
  }
}

// An upright post or pole from the ground up to `top` (in the current frame, whose y = 0 is the
// ground where the frame was put down): on a slope the ground under the post itself is lower or
// higher than that, so the post goes down to it, and a little into it.
export function groundedPost(W, mat, w, d, x, z, top, o = {}) {
  const p = W.p;
  const wp = p.world(x, 0, z, new THREE.Vector3());
  const g = (W.ground(wp.x, wp.z) - wp.y);
  const y0 = Math.min(0, g) - (o.sink ?? 0.15);
  if (o.round) p.cyl(mat, w / 2, w / 2, top - y0, x, y0, z, o);
  else p.box(mat, w, top - y0, d, x, y0, z, o);
}

// sign on two posts, standing in the ground
export function postSign(W, text, style, w = 1.6, h = 0.5, o = {}) {
  const p = W.p;
  const top = o.height ?? 1.9;
  for (const s of [-1, 1]) groundedPost(W, o.metal ? 'metal' : 'wood', 0.07, 0.07, s * (w / 2 - 0.12), -0.04, top, { color: o.metal ? 0x8a8a8a : 0x7a6248 });
  signAt(W, text, style, w, h, 0, top - h / 2 - 0.05, 0.0, { back: true });
  W.cell.col.addCircle(...xz(W, 0, 0), 0.25, W.p.world(0, 0, 0).y, W.p.world(0, top, 0).y);
}

export function roofKey(r) { return r === 'tinRust' ? 'tin' : r === 'tiles' ? 'roofTiles' : r; }

function xz(W, x, z) { const v = W.p.world(x, 0, z, V); return [v.x, v.z]; }

// ------------------------------------------------------------ railings
// A metal railing along local +x from 0 to len, standing at y=0, z=0: top rail,
// bottom rail and bars. o.broken: [from, to] stretches (in metres) with no bars.
export function railing(W, len, o = {}) {
  const p = W.p;
  const h = o.h ?? 0.95, color = o.color ?? 0x3a3a3a, gap = o.gap ?? 0.14;
  if (o.top !== false) p.box('metal', len + 0.04, 0.05, 0.06, len / 2, h - 0.05, 0, { color, cast: false });
  p.box('metal', len, 0.03, 0.03, len / 2, 0.08, 0, { color, cast: false });
  const n = Math.max(1, Math.round(len / gap));
  for (let i = 0; i <= n; i++) {
    const x = i * (len / n);
    if (o.broken && o.broken.some(([a, b]) => x >= a && x <= b)) continue;
    p.box('metal', i === 0 || i === n ? 0.05 : 0.022, h - 0.08, i === 0 || i === n ? 0.05 : 0.022, x, 0.03, 0, { color, cast: false });
  }
}

// ------------------------------------------------------------ windows & doors
// Inside a wall frame: wall surface at local z=0 facing +z.
export function windowAt(W, x, y, o = {}) {
  const p = W.p;
  const w = o.w ?? 0.95, h = o.h ?? 1.15;
  const frame = o.frame ?? 0xf2f2ec;
  p.box('paint', w + 0.18, h + 0.18, 0.06, x, y - 0.09, 0.01, { color: frame, cast: false });
  p.quad(o.lit === false ? 'windowDark' : 'window', w, h, x, y + h / 2, 0.055, { cast: false });
  p.box('paint', w + 0.3, 0.07, 0.2, x, y - 0.14, 0.08, { color: o.sill ?? 0xd8d4c8, cast: false });
  if (o.shutters) {
    for (const s of [-1, 1]) p.box('wood', w * 0.52, h + 0.06, 0.04, x + s * (w * 0.78), y - 0.03, 0.05, { color: o.shutters, cast: false, tm: 1.2 });
  }
  if (o.pot) {
    p.cyl('paint', 0.1, 0.08, 0.16, x + (o.potX ?? 0.22), y - 0.08, 0.12, { color: 0xb05a30, cast: false, seg: 6 });
    p.sphere('leaves', 0.13, x + (o.potX ?? 0.22), y + 0.16, 0.12, { color: 0x4a7a3a, cast: false });
    p.sphere('paint', 0.06, x + (o.potX ?? 0.22) + 0.05, y + 0.24, 0.17, { color: 0xd02030, cast: false });
  }
  if (o.jar) { // jars cooling on the windowsill
    for (let i = 0; i < o.jar; i++) jarProp(W, x - 0.3 + i * 0.16, y - 0.07, 0.13, { contents: 0xa8401c, scale: 0.75 });
  }
  if (o.bars) {
    for (let i = 1; i < 4; i++) p.box('metal', 0.025, h, 0.025, x - w / 2 + (w / 4) * i, y, 0.11, { color: 0x3a3a3a, cast: false });
  }
}

export function doorSlab(W, x, y, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.0, h = o.h ?? 2.05;
  p.box('paint', w + 0.2, h + 0.12, 0.08, x, y, 0.0, { color: o.frame ?? 0x5a4a3a, cast: false });
  p.quad('door', w, h, x, y + h / 2, 0.05, { color: o.color ?? 0x8a6a4a, cast: false });
  p.box('metal', 0.12, 0.04, 0.06, x + w * 0.36, y + 1.0, 0.09, { color: 0x2a2a2a, cast: false });
  if (o.awning) p.box(o.awningMat ?? 'tin', w + 0.8, 0.06, 0.8, x, y + h + 0.3, 0.4, { rx: 0.18, color: o.awningColor ?? 0x8a8a8a });
}

// ------------------------------------------------------------ house
// o: w,d,h, wall, band, plinth, roof('tiles'|'tin'|'tinRust'|'eternit'), roofColor, roofType('gable'|'hip'),
//    door:{side,at}, porch:{side}, windows:{front,back,left,right}, chimney, dish, frames, shutters, lit (0..1)
export function house(W, o = {}) {
  const p = W.p, rng = W.rng;
  const w = o.w ?? 9, d = o.d ?? 7, h = o.h ?? 2.75;
  const pl = o.plinthH ?? 0.5;
  const floors = o.floors ?? 1;
  const H = h * floors;
  const wall = o.wall ?? rng.pick(PAL.walls);
  const band = o.band ?? rng.pick(PAL.bands);
  const frame = o.frame ?? rng.pick(PAL.frames);
  // plinth & walls
  p.box('concrete', w + 0.18, pl + 0.6, d + 0.18, 0, -0.6, 0, { color: o.plinth ?? rng.pick(PAL.plinths) });
  p.box(o.wallMat ?? 'plaster', w, H, d, 0, pl, 0, { color: wall, tm: 2.5 });
  p.box('paint', w + 0.04, 0.24, d + 0.04, 0, pl + H - 0.42, 0, { color: band, cast: false });
  if (floors > 1) p.box('paint', w + 0.05, 0.12, d + 0.05, 0, pl + h - 0.06, 0, { color: band, cast: false });
  // roof
  const ridgeX = w >= d;
  const span = ridgeX ? d : w, len = ridgeX ? w : d;
  const roofH = o.roofH ?? span * 0.4;
  const roof = o.roof ?? 'tiles';
  const roofMat = roofKey(roof);
  const roofColor = o.roofColor ?? (roof === 'tiles' ? new THREE.Color().setHSL(0.03 + rng.next() * 0.02, 0.5, 0.62 + rng.next() * 0.12) : roof === 'tin' ? rng.pick(PAL.roofsTin) : roof === 'tinRust' ? 0xb07040 : 0xd8d8d0);
  const top = pl + H;
  if ((o.roofType ?? 'gable') === 'hip') {
    p.geo(roofMat, hipRoofGeo(len / 2 + 0.5, span / 2 + 0.5, roofH, 2), 0, top, 0, { ry: ridgeX ? 0 : Math.PI / 2, color: roofColor });
    // a hip roof is only its top: underneath the eaves you would see the sky. Boards, painted.
    p.box('wood', w + 1.0, 0.05, d + 1.0, 0, top - 0.07, 0, { color: o.soffit ?? 0x6a5a48, cast: false, tm: 1.5 });
  } else {
    if (!ridgeX) p.push(0, 0, 0, Math.PI / 2);
    p.gableRoof(roofMat, len, span, roofH, top, { color: roofColor, overhang: 0.5 });
    for (const s of [-1, 1]) {
      p.geo(o.gableWood ? 'wood' : (o.wallMat ?? 'plaster'), gableGeo(span, roofH, 2, 0.16), s * (len / 2 - 0.08), top, 0, { ry: Math.PI / 2, color: o.gableWood ? 0x9a7a5a : wall });
      if (o.gableWood) {
        // little attic vent
        p.box('paint', 0.18, 0.25, 0.2, s * (len / 2 - 0.02), top + roofH * 0.35, 0, { color: 0x2a2018, cast: false });
      }
    }
    if (!ridgeX) p.pop();
  }
  W.cell.col.addOBB(...xz(W, 0, 0), w / 2 + 0.09, d / 2 + 0.09, p.rot(), p.world(0, -0.6, 0).y, p.world(0, top + roofH, 0).y, 'house');
  // gutter
  if (o.gutter !== false) {
    const gx = ridgeX ? 0 : 0;
    void gx;
    for (const s of [-1, 1]) {
      if (ridgeX) p.box('metal', w + 0.9, 0.08, 0.1, 0, top - 0.25, s * (d / 2 + 0.55), { color: 0x9a9a98, cast: false });
      else p.box('metal', 0.1, 0.08, d + 0.9, s * (w / 2 + 0.55), top - 0.25, 0, { color: 0x9a9a98, cast: false });
    }
    p.cyl('metal', 0.045, 0.045, top - 0.2, w / 2 + 0.05, 0, d / 2 + 0.05, { color: 0x9a9a98, cast: false, seg: 5 });
  }
  // chimney
  let chimney = null;
  if (o.chimney !== false) {
    const cxL = ridgeX ? (rng.next() - 0.5) * w * 0.5 : 0.5;
    const czL = ridgeX ? 0.5 : (rng.next() - 0.5) * d * 0.5;
    const ch = roofH + 1.0;
    p.box('brick', 0.56, ch, 0.56, cxL, top, czL, { tm: 1 });
    p.box('concrete', 0.72, 0.1, 0.72, cxL, top + ch, czL, { color: 0x8a8a80 });
    chimney = p.world(cxL, top + ch + 0.25, czL, new THREE.Vector3());
    if (o.smoke !== false) W.smoke.push(chimney);
  }
  // windows on each side
  const win = o.windows ?? { front: 2, back: 1, left: 1, right: 1 };
  const doorSide = o.door?.side ?? 'front';
  const doorAt = o.door?.at ?? 0;
  const sides = {
    front: { len: w, t: [0, 0, d / 2, 0] },
    back: { len: w, t: [0, 0, -d / 2, Math.PI] },
    right: { len: d, t: [w / 2, 0, 0, Math.PI / 2] },
    left: { len: d, t: [-w / 2, 0, 0, -Math.PI / 2] },
  };
  let doorInfo = null;
  const litChance = o.lit ?? 0.6;
  for (const [name, sd] of Object.entries(sides)) {
    p.push(...sd.t);
    const n = win[name] ?? 0;
    const hasDoor = name === doorSide && o.door !== false;
    const slots = [];
    if (n > 0) {
      for (let i = 0; i < n; i++) slots.push(-sd.len / 2 + (sd.len / (n + 1)) * (i + 1));
    }
    for (let f = 0; f < floors; f++) {
      for (const sx of slots) {
        if (hasDoor && f === 0 && Math.abs(sx - doorAt) < 1.2) continue;
        if (o.skipWindow && o.skipWindow(name, f, sx)) continue;        // a balcony door goes there instead
        windowAt(W, sx, pl + f * h + 0.95, { frame, lit: rng.chance(litChance), shutters: o.shutters, pot: rng.chance(0.3), jar: !hasDoor && rng.chance(0.15) ? 3 : 0, bars: o.bars });
      }
    }
    if (hasDoor) {
      doorSlab(W, doorAt, pl, { color: o.doorColor ?? 0x7a5a3a, awning: o.awning });
      // steps
      p.box('concrete', 1.5, pl * 0.5, 0.45, doorAt, 0, 0.65, { color: 0x9a968c, col: true });
      p.box('concrete', 1.5, pl, 0.42, doorAt, 0, 0.3, { color: 0x9a968c, col: true });
      const c = p.world(doorAt, pl + 1.0, 0.1, new THREE.Vector3());
      const out = p.world(doorAt, 0, 1.6, new THREE.Vector3());
      doorInfo = { pos: c, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
      // porch lamp
      p.box('metal', 0.08, 0.08, 0.25, doorAt + 0.8, pl + 2.25, 0.12, { color: 0x2a2a2a, cast: false });
      p.sphere('lamp', 0.09, doorAt + 0.8, pl + 2.2, 0.28, { color: 0xfff0c0, cast: false });
      W.cell.addLight(p.world(doorAt + 0.8, pl + 2.1, 0.5, new THREE.Vector3()), { color: 0xffc070, intensity: 3.5, distance: 7 });
    }
    p.pop();
  }
  // porch / prispă
  if (o.porch) {
    const ps = o.porch.side ?? doorSide;
    const sd = sides[ps];
    p.push(...sd.t);
    const len = sd.len, pd = o.porch.depth ?? 1.7;
    p.box('wood', len + 0.2, pl, pd, 0, 0, pd / 2 + 0.05, { color: 0x8a6a4a, col: true, tm: 1.5 });
    const posts = Math.max(2, Math.round(len / 2.2));
    for (let i = 0; i <= posts; i++) {
      const x = -len / 2 + 0.05 + (len - 0.1) * (i / posts);
      p.box('wood', 0.14, h - 0.15, 0.14, x, pl, pd - 0.05, { color: 0x6a4a30, col: true });
      if (i < posts && o.porch.rail !== false) p.box('wood', (len - 0.1) / posts - 0.1, 0.08, 0.06, x + (len - 0.1) / posts / 2, pl + 0.75, pd - 0.05, { color: 0x6a4a30, cast: false });
    }
    // steps up to the porch
    p.box('concrete', 1.4, pl * 0.5, 0.45, o.porch.stepAt ?? 0, 0, pd + 0.27, { color: 0x9a968c, col: true });
    // lean-to roof
    const rl = pd + 0.5;
    const ang = 0.28;
    p.boxC(roofMat, len + 0.6, 0.08, rl / Math.cos(ang), 0, pl + h - 0.05 - (rl / 2) * Math.tan(ang), rl / 2 - 0.05, { rx: ang, color: roofColor, tm: 2 });
    p.pop();
  }
  // satellite dish
  if (o.dish) {
    const side = sides[o.dish === true ? 'right' : o.dish];
    p.push(...side.t);
    satelliteDish(W, 0.4, pl + h - 0.6, 0.2);
    p.pop();
  }
  // house cable anchor (for electricity wires)
  const anchor = p.world(sides.front.len * 0.3, top - 0.1, d / 2 + 0.1, new THREE.Vector3());
  return { door: doorInfo, chimney, anchor, top, roofH };
}

export function satelliteDish(W, x, y, z) {
  const p = W.p;
  p.box('metal', 0.05, 0.05, 0.35, x, y, z + 0.15, { color: 0x8a8a8a, cast: false });
  p.cylC('paint', 0.42, 0.36, 0.06, x, y + 0.05, z + 0.36, { rx: Math.PI / 2 - 0.5, color: 0xe8e8e8, seg: 10 });
  p.box('metal', 0.04, 0.04, 0.4, x, y + 0.2, z + 0.58, { rx: -0.6, color: 0x6a6a6a, cast: false });
}

// simple box building with flat or gable roof, used for sheds, kiosks, bus stops
export function shed(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 3, d = o.d ?? 2.5, h = o.h ?? 2.2;
  p.box(o.mat ?? 'wood', w, h, d, 0, 0, 0, { color: o.color ?? 0x8a6c4c, tm: 1.6 });
  W.cell.col.addOBB(...xz(W, 0, 0), w / 2, d / 2, p.rot(), p.world(0, 0, 0).y, p.world(0, h + 1, 0).y);
  const roof = roofKey(o.roof ?? 'tin');
  if (o.flat) {
    p.box(roof, w + 0.5, 0.08, d + 0.5, 0, h, 0, { color: o.roofColor ?? 0xb07040, rx: 0.06, tm: 2 });
  } else {
    p.push(0, 0, 0, w >= d ? 0 : Math.PI / 2);
    const len = Math.max(w, d), sp = Math.min(w, d);
    p.gableRoof(roof, len, sp, sp * 0.35, h, { color: o.roofColor ?? 0xb07040, overhang: 0.3 });
    for (const s of [-1, 1]) p.geo(o.mat ?? 'wood', gableGeo(sp, sp * 0.35, 1.6, 0.1), s * (len / 2 - 0.05), h, 0, { ry: Math.PI / 2, color: o.color ?? 0x8a6c4c });
    p.pop();
  }
  if (o.door !== false) {
    p.box('wood', 0.9, 1.85, 0.05, o.doorX ?? 0, 0, d / 2 + 0.02, { color: o.doorColor ?? 0x6a4c34, cast: false, tm: 1 });
  }
}

export function outhouse(W) {
  const p = W.p;
  p.box('wood', 1.1, 2.1, 1.1, 0, 0, 0, { color: 0x8a6a48, col: true, tm: 1.2 });
  p.box('tin', 1.4, 0.06, 1.4, 0, 2.15, 0, { rx: 0.12, color: 0x9a6a4a });
  p.box('wood', 0.75, 1.8, 0.04, 0, 0.05, 0.56, { color: 0x6a4a30, cast: false });
  p.box('paint', 0.14, 0.12, 0.02, 0, 1.6, 0.585, { color: 0x1a1008, cast: false }); // the heart, roughly
}

export function coop(W) {
  const p = W.p;
  p.box('wood', 2.2, 0.5, 1.6, 0, 0, 0, { color: 0x6a5038, col: true });
  p.box('wood', 2.2, 1.0, 1.6, 0, 0.5, 0, { color: 0x9a7a54 });
  p.box('tin', 2.6, 0.06, 2.0, 0, 1.55, 0, { rx: 0.18, color: 0x8a6040 });
  p.box('paint', 0.35, 0.4, 0.04, 0.5, 0.5, 0.81, { color: 0x1a1008, cast: false });
  p.box('wood', 0.2, 0.04, 0.9, 0.5, 0.25, 1.15, { rx: 0.5, color: 0x6a5038 });
  // run with wire mesh
  p.quad('wireMesh', 3, 1.2, 0, 0.6, 2.6, { uv: [6, 2.4], cast: false });
  p.quad('wireMesh', 1.8, 1.2, 1.5, 0.6, 1.7, { ry: Math.PI / 2, uv: [3.6, 2.4], cast: false });
  p.quad('wireMesh', 1.8, 1.2, -1.5, 0.6, 1.7, { ry: Math.PI / 2, uv: [3.6, 2.4], cast: false });
  W.cell.col.addOBB(...xz(W, 0, 1.6), 1.5, 1.0, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.2, 0).y);
}

export function doghouse(W, o = {}) {
  const p = W.p;
  p.box('wood', 0.9, 0.7, 1.1, 0, 0, 0, { color: o.color ?? 0x9a6a3a, col: true });
  p.gableRoof('wood', 1.1, 0.9, 0.35, 0.7, { color: 0x6a4024, overhang: 0.1 });
  p.box('paint', 0.36, 0.42, 0.02, 0, 0.05, 0.56, { color: 0x100804, cast: false });
}

// ------------------------------------------------------------ fences
// pts in WORLD coordinates. style: boards | picket | wattle | wire | metal | concrete
// gaps: array of {i (segment index), at (0..1 along), w}
export function fence(W, pts, style = 'boards', o = {}) {
  const p = W.p;
  const color = o.color ?? (style === 'picket' ? W.rng.pick([0xe8e8e0, 0x6a9a6a, 0x5a7aa8, 0xc8a870]) : style === 'boards' ? 0x9a7a58 : 0xffffff);
  const height = o.h ?? (style === 'wire' ? 1.3 : style === 'concrete' ? 1.8 : 1.5);
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const len = Math.hypot(bx - ax, bz - az);
    const yaw = Math.atan2(-(bz - az), bx - ax); // rotation so that local +x points from a to b
    const gaps = (o.gaps || []).filter((g) => g.i === i).map((g) => [g.at * len - g.w / 2, g.at * len + g.w / 2]);
    const sect = 2.2;
    const n = Math.max(1, Math.round(len / sect));
    for (let k = 0; k < n; k++) {
      const s0 = (k / n) * len, s1 = ((k + 1) / n) * len;
      // cut by gaps
      let pieces = [[s0, s1]];
      for (const [g0, g1] of gaps) {
        const next = [];
        for (const [a, b] of pieces) {
          if (g1 <= a || g0 >= b) { next.push([a, b]); continue; }
          if (g0 > a) next.push([a, g0]);
          if (g1 < b) next.push([g1, b]);
        }
        pieces = next;
      }
      for (const [a, b] of pieces) {
        if (b - a < 0.15) continue;
        const mid = (a + b) / 2;
        const mx = ax + (bx - ax) * (mid / len), mz = az + (bz - az) * (mid / len);
        const gy = W.ground(mx, mz);
        const L = b - a;
        p.push(mx, gy, mz, yaw);
        fenceSection(W, style, L, height, color, o);
        p.pop();
        W.cell.col.addOBB(mx, mz, L / 2, 0.09, yaw, gy - 0.3, gy + height);
      }
      // post at section start
      const px = ax + (bx - ax) * (s0 / len), pz = az + (bz - az) * (s0 / len);
      if (!gaps.some(([g0, g1]) => s0 > g0 - 0.05 && s0 < g1 + 0.05)) {
        const gy = W.ground(px, pz);
        p.push(px, gy, pz, yaw);
        if (style === 'concrete') p.box('concrete', 0.2, height + 0.15, 0.2, 0, -0.1, 0, { color: 0xa8a49a });
        else if (style === 'metal' || style === 'wire') p.box('metal', 0.07, height + 0.1, 0.07, 0, -0.1, 0, { color: 0x5a5a58 });
        else p.box('wood', 0.11, height + 0.12, 0.11, 0, -0.1, 0, { color: 0x6a5038 });
        p.pop();
      }
    }
  }
}

function fenceSection(W, style, L, height, color, o) {
  const p = W.p;
  switch (style) {
    case 'boards':
      p.box('wood', L, height, 0.05, 0, 0, 0, { color, tm: 1.4 });
      p.box('wood', L, 0.1, 0.08, 0, height * 0.25, -0.05, { color: 0x5a4430, cast: false });
      p.box('wood', L, 0.1, 0.08, 0, height * 0.8, -0.05, { color: 0x5a4430, cast: false });
      break;
    case 'picket':
      p.quad('picket', L, height, 0, height / 2, 0, { uv: [L / 1.2, 1], color, cast: true });
      break;
    case 'wattle':
      p.box('wattle', L, height * 0.85, 0.12, 0, 0, 0, { color: 0xffffff, tm: 1.5 });
      break;
    case 'wire':
      p.quad('wireMesh', L, height, 0, height / 2, 0, { uv: [L * 2.5, height * 2.5], cast: false });
      p.box('metal', L, 0.03, 0.03, 0, height - 0.02, 0, { color: 0x6a6a68, cast: false });
      break;
    case 'metal':
      p.box('tin', L, height, 0.04, 0, 0.05, 0, { color: color === 0xffffff ? W.rng.pick([0x5a7a9a, 0x8a5a3a, 0x6a8a5a, 0xb0a890]) : color, tm: 1.2 });
      break;
    case 'concrete':
      p.box('concrete', L, height, 0.12, 0, 0, 0, { color: 0xb8b2a6, tm: 2 });
      break;
  }
  void o;
}

// Wooden carved gate (poartă) spanning width w at local origin, facing +z. Pedestrian door open.
export function bigGate(W, w = 4.4, o = {}) {
  const p = W.p;
  const h = o.h ?? 3.2;
  const c = o.color ?? 0x7a5636;
  for (const s of [-1, 1]) p.box('wood', 0.32, h, 0.32, s * (w / 2), 0, 0, { color: c, col: true });
  p.box('wood', w + 0.8, 0.3, 0.36, 0, h - 0.1, 0, { color: c });
  p.push(0, h + 0.2, 0, 0);
  p.gableRoof('roofTiles', w + 0.6, 0.9, 0.45, 0, { color: 0xc07050, overhang: 0.25 });
  p.pop();
  // carved rope motif
  for (let i = 0; i < 9; i++) p.box('wood', 0.1, 0.1, 0.4, -w / 2 + 0.3 + i * ((w - 0.6) / 8), h - 0.28, 0, { color: 0x5a3a20, ry: 0.78, cast: false });
  // closed wagon gate (left part) and open pedestrian gate (right part)
  const wl = w * 0.66;
  p.box('wood', wl, h - 0.6, 0.06, -w / 2 + wl / 2 + 0.16, 0.15, 0, { color: c, tm: 1.4 });
  W.cell.col.addOBB(...xz(W, -w / 2 + wl / 2 + 0.16, 0), wl / 2, 0.1, p.rot(), p.world(0, 0, 0).y, p.world(0, h, 0).y);
  // pedestrian leaf swung open inward
  p.push(w / 2 - 0.16, 0.15, 0, -1.3);
  p.box('wood', w - wl - 0.4, h - 0.9, 0.05, -(w - wl - 0.4) / 2, 0, 0, { color: c, tm: 1.4 });
  p.pop();
}

export function simpleGate(W, w = 3.6, o = {}) {
  const p = W.p;
  const c = o.color ?? 0x3a5a7a;
  for (const s of [-1, 1]) p.box('metal', 0.12, 1.8, 0.12, s * (w / 2), 0, 0, { color: 0x4a4a48, col: true });
  // a leaf left half-open, the other closed
  p.box('tin', w / 2 - 0.1, 1.5, 0.04, -w / 4, 0.1, 0, { color: c, tm: 1.2 });
  W.cell.col.addOBB(...xz(W, -w / 4, 0), w / 4, 0.08, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.7, 0).y);
  p.push(w / 2, 0.1, 0, -1.1);
  p.box('tin', w / 2 - 0.1, 1.5, 0.04, -(w / 4), 0, 0, { color: c, tm: 1.2 });
  p.pop();
}

// ------------------------------------------------------------ yard things
export function well(W, o = {}) { // fântână with a little roof and crank
  const p = W.p;
  p.cyl('concrete', 0.75, 0.8, 0.85, 0, 0, 0, { color: 0xb0aca2, seg: 10, col: true });
  p.cyl('paint', 0.62, 0.62, 0.05, 0, 0.82, 0, { color: 0x101418, seg: 10, cast: false });
  for (const s of [-1, 1]) p.box('wood', 0.12, 2.1, 0.12, s * 0.72, 0.6, 0, { color: 0x6a4a30 });
  p.cylC('wood', 0.09, 0.09, 1.4, 0, 1.55, 0, { rz: Math.PI / 2, color: 0x7a5a3a });
  p.box('metal', 0.04, 0.35, 0.04, 0.82, 1.4, 0.15, { color: 0x3a3a3a, cast: false });
  p.push(0, 2.6, 0, 0);
  p.gableRoof(o.roof ?? 'wood', 1.7, 1.2, 0.55, 0, { color: o.roofColor ?? 0x7a5a3a, overhang: 0.15 });
  p.pop();
  p.cyl('metal', 0.14, 0.12, 0.3, 0.25, 0.86, 0.2, { color: 0x8a8a8a, seg: 7, cast: false }); // bucket
  W.wells?.push(p.world(0, 0.9, 0, new THREE.Vector3()));
}

export function sweepWell(W) { // cumpănă: the long pole well of the plains
  const p = W.p;
  p.cyl('concrete', 0.7, 0.75, 0.8, 0, 0, 0, { color: 0xa8a49a, seg: 10, col: true });
  p.cyl('paint', 0.6, 0.6, 0.05, 0, 0.78, 0, { color: 0x101418, seg: 10, cast: false });
  p.cyl('wood', 0.14, 0.17, 4.2, -2.4, 0, 0, { color: 0x6a4a30, seg: 6, col: true });
  p.cylC('wood', 0.08, 0.1, 7.5, -1.6, 3.9, 0, { rz: -1.12, color: 0x7a5a3a, seg: 5 });
  p.cylC('wood', 0.04, 0.04, 3.6, 0.15, 2.4, 0, { color: 0x5a4028, seg: 4 });
  p.box('stoneWall', 0.5, 0.4, 0.4, -5.0, 2.3, 0, { color: 0xaaaaaa });
}

export function bench(W, o = {}) {
  const p = W.p;
  const c = o.color ?? 0x7a5a3a;
  p.box('wood', 1.8, 0.07, 0.42, 0, 0.44, 0, { color: c });
  for (const s of [-1, 1]) p.box('wood', 0.08, 0.44, 0.38, s * 0.75, 0, 0, { color: 0x5a4028 });
  if (o.back !== false) p.box('wood', 1.8, 0.4, 0.05, 0, 0.6, -0.2, { color: c, rx: -0.1 });
  W.cell.col.addOBB(...xz(W, 0, 0), 0.9, 0.22, p.rot(), p.world(0, 0, 0).y, p.world(0, 0.5, 0).y);
  W.benches?.push({ pos: p.world(0, 0.55, 0, new THREE.Vector3()), front: p.world(0, 0, 0.7, new THREE.Vector3()) });
}

export function table(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 1.4, d = o.d ?? 0.8, h = o.h ?? 0.76;
  p.box(o.top ?? 'wood', w, 0.05, d, 0, h - 0.05, 0, { color: o.color ?? 0x8a6a4a, tm: 1 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.06, h - 0.05, 0.06, sx * (w / 2 - 0.08), 0, sz * (d / 2 - 0.08), { color: 0x5a4028, cast: false });
  if (o.col !== false) W.cell.col.addOBB(...xz(W, 0, 0), w / 2, d / 2, p.rot(), p.world(0, 0, 0).y, p.world(0, h, 0).y);
}

export function plasticChair(W, o = {}) {
  const p = W.p;
  const c = o.color ?? W.rng.pick([0xf0f0ea, 0xd8d8d0, 0x2a6a3a, 0xc83a2a]);
  p.box('paint', 0.46, 0.05, 0.44, 0, 0.42, 0, { color: c });
  p.box('paint', 0.46, 0.45, 0.05, 0, 0.45, -0.21, { color: c, rx: -0.12 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('paint', 0.05, 0.42, 0.05, sx * 0.19, 0, sz * 0.18, { color: c, cast: false });
  for (const sx of [-1, 1]) p.box('paint', 0.05, 0.05, 0.4, sx * 0.22, 0.62, 0, { color: c, cast: false });
}

export function plasticTable(W, o = {}) {
  const p = W.p;
  const c = o.color ?? 0xf0f0ea;
  p.cyl('paint', 0.45, 0.45, 0.04, 0, 0.7, 0, { color: c, seg: 10 });
  for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + 0.78; p.box('paint', 0.05, 0.7, 0.05, Math.cos(a) * 0.32, 0, Math.sin(a) * 0.32, { color: c, cast: false }); }
  if (o.umbrella) {
    p.cyl('metal', 0.025, 0.025, 2.1, 0, 0, 0, { color: 0xcccccc, seg: 5, cast: false });
    p.cone('paint', 1.3, 0.45, 0, 2.0, 0, { color: o.umbrella, seg: 8 });
  }
  W.cell.col.addCircle(...xz(W, 0, 0), 0.45, p.world(0, 0, 0).y, p.world(0, 0.74, 0).y);
}

export function barrel(W, o = {}) {
  const p = W.p;
  const s = o.s ?? 1;
  p.cyl('wood', 0.3 * s, 0.27 * s, 0.85 * s, 0, 0, 0, { color: o.color ?? 0x8a5a34, seg: 9, col: o.col !== false });
  for (const y of [0.12, 0.72]) p.cyl('metal', 0.305 * s, 0.305 * s, 0.05 * s, 0, y * s, 0, { color: 0x3a3a3a, seg: 9, cast: false });
}

export function crate(W, o = {}) {
  const p = W.p;
  const s = o.s ?? 0.6;
  p.box('woodH', s, s * 0.75, s, 0, 0, 0, { color: o.color ?? 0xa88a5a, tm: 0.6, col: o.col !== false, ry: o.ry || 0 });
}

export function sack(W, o = {}) {
  const p = W.p;
  p.sphere('sacks', 0.32, 0, 0.3, 0, { sx: 1, sy: 1.15, sz: 0.85, color: o.color ?? 0xffffff, ry: o.ry || 0 });
  p.cyl('sacks', 0.1, 0.18, 0.18, 0, 0.62, 0, { color: o.color ?? 0xffffff, seg: 6, cast: false });
}

export function jarProp(W, x, y, z, o = {}) {
  const p = W.p;
  const s = o.scale ?? 1;
  p.cyl('glass', 0.075 * s, 0.07 * s, 0.17 * s, x, y, z, { seg: 8, cast: false, color: 0xd8e8e0 });
  p.cyl('paint', 0.068 * s, 0.064 * s, 0.13 * s, x, y + 0.005, z, { seg: 8, cast: false, color: o.contents ?? 0xa8401c });
  p.cyl('paint', 0.065 * s, 0.065 * s, 0.025 * s, x, y + 0.17 * s, z, { seg: 8, cast: false, color: o.lid ?? 0xc8a040 });
}

export function damigeana(W, o = {}) {
  const p = W.p;
  p.geo('glass', latheGeo([[0, 0], [0.22, 0.02], [0.3, 0.2], [0.28, 0.4], [0.12, 0.55], [0.05, 0.62], [0.05, 0.7], [0, 0.7]], 10), 0, 0, 0, { color: 0x6a9a6a, cast: false });
  p.geo('wattle', latheGeo([[0, 0], [0.24, 0.02], [0.32, 0.18], [0.3, 0.32], [0, 0.33]], 10), 0, 0, 0, { color: 0xc8a878 });
  p.cyl('paint', 0.2, 0.2, 0.18, 0, 0.12, 0, { color: o.contents ?? 0x7a2a3a, seg: 8, cast: false });
}

export function woodpile(W, o = {}) {
  const p = W.p;
  const w = o.w ?? 2.4, h = o.h ?? 1.4, d = 0.9;
  p.box('logEnd', w, h, d, 0, 0, 0, { tm: 0.3, col: true });
  p.box('bark', w + 0.05, 0.08, d + 0.05, 0, h, 0, { color: 0x7a6248, cast: false });
  p.box('tin', w + 0.4, 0.05, d + 0.5, 0, h + 0.3, 0, { color: 0x9a6a4a, rx: 0.15 });
  for (const s of [-1, 1]) p.box('wood', 0.08, h + 0.35, 0.08, s * (w / 2 + 0.1), 0, d / 2 + 0.15, { color: 0x5a4028, cast: false });
}

export function haystack(W, o = {}) {
  const p = W.p;
  const s = o.s ?? 1;
  p.cyl('hay', 1.25 * s, 1.35 * s, 1.0 * s, 0, 0, 0, { seg: 9, col: true });
  p.cone('hay', 1.3 * s, 2.0 * s, 0, 1.0 * s, 0, { seg: 9 });
  p.cyl('wood', 0.05, 0.05, 3.6 * s, 0, 0, 0, { color: 0x6a5038, seg: 4, cast: false });
}

export function troita(W, o = {}) { // roadside cross with a small roof
  const p = W.p;
  p.box('concrete', 1.0, 0.3, 1.0, 0, 0, 0, { color: 0xa8a49a, col: true });
  p.box('wood', 0.2, 3.2, 0.16, 0, 0.3, 0, { color: 0x5a3a20, col: true });
  p.box('wood', 1.4, 0.18, 0.16, 0, 2.6, 0, { color: 0x5a3a20 });
  p.quad('icon', 0.32, 0.46, 0, 2.15, 0.09, { cast: false });
  p.push(0, 3.4, 0, 0);
  p.gableRoof('tin', 1.6, 0.7, 0.4, 0, { color: 0x6a7a8a, overhang: 0.1 });
  p.pop();
  p.box('embroidery', 0.18, 0.7, 0.01, 0.55, 1.95, 0.1, { cast: false, color: 0xffffff });
  if (o.flowers !== false) {
    p.cyl('glass', 0.06, 0.05, 0.22, 0.3, 0.3, 0.35, { seg: 6, cast: false, color: 0xaad0c0 });
    p.sphere('paint', 0.1, 0.3, 0.6, 0.35, { color: 0xe04060, cast: false });
  }
}

export function scarecrow(W) {
  const p = W.p;
  p.cyl('wood', 0.05, 0.05, 2.3, 0, 0, 0, { color: 0x6a5038, seg: 4, col: true });
  p.box('wood', 1.5, 0.06, 0.06, 0, 1.6, 0, { color: 0x6a5038 });
  p.box('cloth', 0.5, 0.7, 0.25, 0, 1.15, 0, { color: 0x3a4a8a });
  p.sphere('sacks', 0.2, 0, 2.05, 0, { color: 0xffffff });
  p.cyl('cloth', 0.3, 0.3, 0.03, 0, 2.18, 0, { color: 0x2a2a2a, seg: 8 });
  p.cyl('cloth', 0.15, 0.17, 0.2, 0, 2.2, 0, { color: 0x2a2a2a, seg: 8 });
  // a plastic bag flag, naturally
  p.box('bagPlastic', 0.3, 0.35, 0.02, 0.85, 1.35, 0, { cast: false });
}

export function laundryLine(W, len = 5) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('metal', 0.06, 1.9, 0.06, s * len / 2, 0, 0, { color: 0x6a6a68 });
  p.box('paint', len, 0.015, 0.015, 0, 1.85, 0, { color: 0xdddddd, cast: false });
  const cols = [0xe8e8e8, 0x3a5aa0, 0xc03a3a, 0xe8d04a, 0x2a2a2a, 0x8ab0d0];
  for (let i = 0; i < 5; i++) {
    const x = -len / 2 + 0.6 + i * (len - 1.2) / 4;
    p.box('cloth', 0.45 + W.rng.next() * 0.3, 0.55 + W.rng.next() * 0.3, 0.02, x, 1.3, 0, { color: W.rng.pick(cols), cast: true });
  }
}

export function tireStack(W, n = 4) {
  const p = W.p;
  for (let i = 0; i < n; i++) p.cyl('paint', 0.36, 0.36, 0.2, (W.rng.next() - 0.5) * 0.08, i * 0.2, 0, { color: 0x1c1c1c, seg: 10, col: i === 0 });
}

export function brickPile(W) {
  const p = W.p;
  p.box('brick', 1.4, 0.7, 1.0, 0, 0, 0, { tm: 0.5, col: true });
  p.box('woodH', 1.5, 0.12, 1.1, 0, -0.04, 0, { color: 0x8a7050 });
}

export function trough(W) { // an old bathtub, promoted to cattle trough
  const p = W.p;
  p.box('paint', 1.6, 0.5, 0.7, 0, 0.1, 0, { color: 0xeeeeea, col: true });
  p.box('paint', 1.45, 0.02, 0.55, 0, 0.55, 0, { color: 0x3a5a5a, cast: false });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('metal', 0.08, 0.12, 0.08, sx * 0.65, 0, sz * 0.25, { color: 0x2a2a2a, cast: false });
}

export function beehive(W) {
  const p = W.p;
  p.box('wood', 0.55, 0.15, 0.55, 0, 0, 0, { color: 0x5a4028 });
  p.box('wood', 0.5, 0.65, 0.5, 0, 0.15, 0, { color: W.rng.pick([0x4a7ab0, 0xd8b040, 0x6a9a5a, 0xc05a3a]), col: true });
  p.box('tin', 0.62, 0.05, 0.62, 0, 0.82, 0, { color: 0xaaaaaa });
}

export function tombstone(W, o = {}) {
  const p = W.p;
  if (o.cross) {
    p.box(o.metal ? 'metal' : 'wood', 0.1, 1.2, 0.08, 0, 0, 0, { color: o.metal ? 0x2a2a2a : 0x4a3424, col: true });
    p.box(o.metal ? 'metal' : 'wood', 0.6, 0.08, 0.08, 0, 0.85, 0, { color: o.metal ? 0x2a2a2a : 0x4a3424 });
  } else {
    p.box('stoneWall', 0.6, 0.9, 0.15, 0, 0, 0, { color: 0xb0aca8, col: true, tm: 0.6 });
    p.box('concrete', 0.7, 0.12, 1.6, 0, 0, 0.75, { color: 0x9a968e });
  }
  if (o.candle) {
    p.cyl('paint', 0.03, 0.03, 0.15, 0.2, 0, 0.3, { color: 0xf0e8d0, seg: 5, cast: false });
    p.sphere('candle', 0.025, 0.2, 0.18, 0.3, { cast: false });
  }
}

export function rock(W, o = {}) {
  const p = W.p;
  const s = o.s ?? 1;
  p.sphere('rock', s, 0, s * 0.35, 0, { detail: 0, sx: o.sx ?? 1.3, sy: o.sy ?? 0.75, sz: o.sz ?? 1.1, ry: W.rng.next() * 6, color: o.color ?? 0xffffff });
  if (o.col !== false) W.cell.col.addCircle(...xz(W, 0, 0), s * 1.1, p.world(0, 0, 0).y - 1, p.world(0, s * 1.0, 0).y);
}

export function log(W, o = {}) {
  const p = W.p;
  const l = o.l ?? 3;
  p.cylC('bark', 0.25, 0.28, l, 0, 0.25, 0, { rz: Math.PI / 2, seg: 7, color: 0xffffff });
  W.cell.col.addOBB(...xz(W, 0, 0), l / 2, 0.28, p.rot(), p.world(0, 0, 0).y, p.world(0, 0.5, 0).y);
}

export function stump(W) {
  const p = W.p;
  p.cyl('bark', 0.32, 0.38, 0.45, 0, 0, 0, { seg: 7, col: true });
  p.cyl('logEnd', 0.32, 0.32, 0.02, 0, 0.45, 0, { seg: 7, tm: 0.6, cast: false });
}

// ------------------------------------------------------------ poles, lamps, cables
export function pole(W, o = {}) {
  const p = W.p;
  const h = o.h ?? 8.5;
  p.box('concrete', 0.28, h, 0.22, 0, -0.3, 0, { color: 0xb4b0a6, tm: 3 });
  p.box('metal', 1.4, 0.1, 0.1, 0, h - 0.9, 0, { color: 0x5a5a58, cast: false });
  for (const s of [-0.6, 0, 0.6]) p.cyl('paint', 0.04, 0.05, 0.12, s, h - 0.8, 0, { color: 0xe8e0d0, seg: 5, cast: false });
  W.cell.col.addCircle(...xz(W, 0, 0), 0.22, p.world(0, 0, 0).y, p.world(0, h, 0).y);
  if (o.lamp) {
    p.box('metal', 0.08, 0.08, 1.4, 0, h - 1.6, 0.65, { color: 0x4a4a48, cast: false });
    p.box('metal', 0.36, 0.12, 0.5, 0, h - 1.72, 1.35, { color: 0x6a6a68, cast: false });
    p.box('streetLamp', 0.28, 0.04, 0.4, 0, h - 1.75, 1.35, { color: 0xfff4d0, cast: false });
    const lp = p.world(0, h - 1.9, 1.35, new THREE.Vector3());
    // a street lamp: lit when the Iluminat Public is (world/streetLights.js), whatever the generator does
    W.cell.addLight(lp, { color: 0xffd090, intensity: 9, distance: 16, on: () => !!G.flags.streetLights, minor: true });
    W.pools.push(new THREE.Vector3(lp.x, 0, lp.z));
  }
  if (o.stork) { // a stork's nest on top, as tradition demands
    p.cyl('hay', 0.8, 0.6, 0.4, 0, h, 0, { seg: 8, color: 0x8a7050 });
    p.sphere('paint', 0.22, 0.1, h + 0.62, 0, { sx: 1.4, color: 0xf2f2ee });
    p.cyl('paint', 0.04, 0.05, 0.4, 0.38, h + 0.7, 0, { rz: -1.2, color: 0xe04020, seg: 4 });
    p.sphere('paint', 0.08, 0.32, h + 0.84, 0, { color: 0xf2f2ee });
    p.box('paint', 0.3, 0.12, 0.26, -0.18, h + 0.6, 0, { color: 0x1a1a1a });
  }
  return [p.world(-0.6, h - 0.7, 0, new THREE.Vector3()), p.world(0, h - 0.7, 0, new THREE.Vector3()), p.world(0.6, h - 0.7, 0, new THREE.Vector3())];
}

export function cable(W, a, b, sag = 0.6) { W.cables.push([a.clone(), b.clone(), sag]); }

export function buildCables(W, parent) {
  const pos = [];
  for (const [a, b, sag] of W.cables) {
    const n = 10;
    let prev = a;
    for (let i = 1; i <= n; i++) {
      const t = i / n;
      const pt = new THREE.Vector3().lerpVectors(a, b, t);
      pt.y -= sag * 4 * t * (1 - t) * (a.distanceTo(b) / 25 + 0.4);
      pos.push(prev.x, prev.y, prev.z, pt.x, pt.y, pt.z);
      prev = pt;
    }
  }
  if (!pos.length) return null;
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  const lines = new THREE.LineSegments(g, new THREE.LineBasicMaterial({ color: 0x1a1a1a }));
  lines.frustumCulled = true;
  parent.add(lines);
  return lines;
}

// ------------------------------------------------------------ vehicles
export function car(W, o = {}) { // the national sedan, approximately
  const p = W.p;
  const c = o.color ?? W.rng.pick(PAL.cars);
  const rust = o.rust;
  const bodyMat = rust ? 'metalRust' : 'paint';
  const lift = o.blocks ? 0.35 : 0;
  p.push(0, lift, 0, 0);
  p.box(bodyMat, 1.62, 0.62, 4.3, 0, 0.3, 0, { color: c, tm: 1.5 });
  p.box(bodyMat, 1.5, 0.12, 1.3, 0, 0.92, 1.35, { color: c, rx: 0.05, tm: 1.5 });        // hood
  p.box(bodyMat, 1.5, 0.55, 2.0, 0, 0.92, -0.35, { color: c, tm: 1.5 });                 // cabin
  p.box('windowDark', 1.52, 0.4, 1.86, 0, 0.98, -0.35, { cast: false });
  p.box('glass', 1.4, 0.5, 0.05, 0, 0.94, 0.68, { rx: -0.45, cast: false, color: 0x8899aa });
  p.box(bodyMat, 1.52, 0.06, 2.1, 0, 1.47, -0.38, { color: c });                         // roof
  for (const s of [-1, 1]) {
    p.box('paint', 0.3, 0.16, 0.05, s * 0.55, 0.55, 2.16, { color: 0xf8f4dc, cast: false });  // headlights
    p.box('paint', 0.25, 0.12, 0.05, s * 0.6, 0.6, -2.16, { color: 0xb02018, cast: false });   // tail
  }
  p.box('metal', 1.7, 0.14, 0.12, 0, 0.3, 2.18, { color: 0xb8b8b8, cast: false });
  p.box('metal', 1.7, 0.14, 0.12, 0, 0.3, -2.18, { color: 0xb8b8b8, cast: false });
  p.box('paint', 0.5, 0.11, 0.02, 0, 0.47, 2.25, { color: 0xf0f0f0, cast: false });          // plate
  p.pop();
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    if (o.blocks) {
      p.box('brick', 0.3, 0.35, 0.3, sx * 0.62, 0, sz * 1.3, { tm: 0.4 });
      if (sz < 0 || sx < 0) continue; // two wheels missing, obviously
    }
    p.cylC('paint', 0.31, 0.31, 0.2, sx * 0.72, 0.31 + lift, sz * 1.3, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 9 });
    p.cylC('metal', 0.15, 0.15, 0.22, sx * 0.72, 0.31 + lift, sz * 1.3, { rz: Math.PI / 2, color: 0x9a9a9a, seg: 7, cast: false });
  }
  W.cell.col.addOBB(...xz(W, 0, 0), 0.85, 2.2, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.5 + lift, 0).y);
}

export function cart(W, o = {}) { // căruță
  const p = W.p;
  const c = o.color ?? 0x7a5a38;
  p.box('wood', 1.3, 0.12, 3.2, 0, 0.75, 0, { color: c, tm: 1.2 });
  for (const s of [-1, 1]) p.box('wood', 0.06, 0.5, 3.3, s * 0.78, 0.85, 0, { rz: s * 0.35, color: c, tm: 1.2 });
  p.box('wood', 1.2, 0.4, 0.06, 0, 0.85, -1.6, { color: c });
  for (const sz of [-1, 1]) {
    const r = sz < 0 ? 0.55 : 0.45;
    for (const sx of [-1, 1]) {
      p.cylC('wood', r, r, 0.08, sx * 0.8, r, sz * 1.1, { rz: Math.PI / 2, color: 0x5a3e24, seg: 10 });
      p.cylC('metal', r + 0.02, r + 0.02, 0.06, sx * 0.8, r, sz * 1.1, { rz: Math.PI / 2, color: 0x2a2a2a, seg: 10, cast: false });
    }
  }
  if (!o.noShaft) for (const s of [-1, 1]) p.box('wood', 0.07, 0.07, 2.4, s * 0.35, 0.65, 2.7, { rx: 0.18, color: 0x6a4a30, cast: false });
  if (o.hay) p.box('hay', 1.4, 0.6, 2.8, 0, 0.85, 0, { tm: 1 });
  if (o.col !== false) W.cell.col.addOBB(...xz(W, 0, 0), 0.85, 1.7, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.4, 0).y);
}

export function tractor(W, o = {}) {
  const p = W.p;
  const c = o.color ?? 0xb02a1e;
  const m = o.rust ? 'metalRust' : 'paint';
  p.box(m, 0.9, 0.8, 2.1, 0, 0.75, 0.6, { color: c, tm: 1.5 });        // body / hood
  p.box(m, 1.1, 0.25, 1.0, 0, 0.75, -0.75, { color: c });               // seat platform
  p.box('paint', 0.5, 0.12, 0.45, 0, 1.0, -0.8, { color: 0x1a1a1a });  // seat
  p.cyl('metal', 0.04, 0.05, 0.7, 0, 1.0, -0.2, { color: 0x2a2a2a, rx: -0.5, seg: 5 }); // steering
  p.cylC('paint', 0.2, 0.2, 0.03, 0, 1.35, 0.0, { rx: -1.0, color: 0x1a1a1a, seg: 8 });
  p.cyl('metal', 0.06, 0.06, 1.0, 0.3, 1.5, 1.2, { color: 0x2a2a2a, seg: 6 });  // exhaust
  for (const s of [-1, 1]) {
    p.cylC('paint', 0.72, 0.72, 0.4, s * 0.85, 0.72, -0.75, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 12 });
    p.cylC(m, 0.4, 0.4, 0.42, s * 0.85, 0.72, -0.75, { rz: Math.PI / 2, color: c, seg: 9, cast: false });
    p.cylC('paint', 0.4, 0.4, 0.22, s * 0.62, 0.4, 1.35, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 10 });
    p.box(m, 0.5, 0.06, 0.9, s * 0.85, 1.48, -0.75, { color: c, cast: false }); // fenders
  }
  if (o.cab !== false) {
    for (const sx of [-1, 1]) for (const sz of [-1.25, -0.3]) p.box('metal', 0.05, 1.25, 0.05, sx * 0.55, 1.0, sz, { color: 0x3a3a3a, cast: false });
    p.box(m, 1.25, 0.06, 1.15, 0, 2.25, -0.78, { color: c });
  }
  W.cell.col.addOBB(...xz(W, 0, 0.2), 1.1, 1.7, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.3, 0).y);
}

export function busBody(W, o = {}) { // the rural bus (also used rusting in the forest)
  const p = W.p;
  const c = o.color ?? 0xd8c8a0;
  const m = o.rust ? 'metalRust' : 'paint';
  p.box(m, 2.5, 2.3, 9.5, 0, 0.55, 0, { color: c, tm: 2 });
  p.box(m, 2.52, 0.4, 9.52, 0, 0.55, 0, { color: o.stripe ?? 0x3a5a8a });
  p.box('windowDark', 2.54, 0.85, 7.6, 0, 1.75, -0.6, { cast: false });
  p.box('windowDark', 2.2, 1.0, 0.05, 0, 1.55, 4.76, { cast: false });
  p.box(m, 2.5, 0.3, 9.6, 0, 2.85, 0, { color: c });
  for (const s of [-1, 1]) {
    p.box('paint', 0.3, 0.18, 0.05, s * 0.9, 0.85, 4.77, { color: 0xf8f4dc, cast: false });
    for (const z of [-3.2, 3.0]) p.cylC('paint', 0.5, 0.5, 0.3, s * 1.15, 0.5, z, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 10 });
  }
  W.cell.col.addOBB(...xz(W, 0, 0), 1.3, 4.8, p.rot(), p.world(0, 0, 0).y, p.world(0, 3.2, 0).y);
}

export function bicycle(W, o = {}) {
  const p = W.p;
  const c = o.color ?? 0x8a2a2a;
  for (const z of [-0.5, 0.5]) p.cylC('paint', 0.33, 0.33, 0.04, 0, 0.34, z, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 10, cast: false });
  p.box(o.rust ? 'metalRust' : 'paint', 0.04, 0.04, 0.9, 0, 0.62, 0, { color: c, cast: false });
  p.box('paint', 0.04, 0.5, 0.04, 0, 0.35, -0.1, { color: c, rx: 0.3, cast: false });
  p.box('paint', 0.2, 0.05, 0.25, 0, 0.82, -0.2, { color: 0x1a1a1a, cast: false });
  p.box('metal', 0.5, 0.03, 0.03, 0, 0.95, 0.42, { color: 0x6a6a6a, cast: false });
}

// ------------------------------------------------------------ Nuya's tricycle
// A cylinder between two local points (frame tubes, forks, handlebars).
function tube(p, mat, a, b, r, o = {}) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const rx = Math.acos(Math.max(-1, Math.min(1, dy / len))), ry = Math.atan2(dx, dz);
  p.cylC(mat, r, r, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { rx, ry, seg: o.seg ?? 6, color: o.color, cast: o.cast });
}

export const TRIKE = { yellow: 0xf2c414, front: [0, 0.33, 0.8], rear: -0.5, rearX: 0.43, rRear: 0.3, rFront: 0.33, bb: [0, 0.32, 0.1], saddle: [0, 0.9, -0.02] };

// Wheel at the local origin, turning about the x axis.
export function tricycleWheel(W, r = 0.3) {
  const p = W.p;
  p.cylC('paint', r, r, 0.06, 0, 0, 0, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 12 });
  p.cylC('metal', r * 0.82, r * 0.82, 0.03, 0, 0, 0, { rz: Math.PI / 2, color: 0xb8b8b0, seg: 12, cast: false });
  p.cylC('metal', r * 0.7, r * 0.7, 0.035, 0, 0, 0, { rz: Math.PI / 2, color: 0x3a3a3a, seg: 12, cast: false });
  for (let i = 0; i < 4; i++) p.boxC('metal', 0.012, r * 1.5, 0.012, 0, 0, 0, { rx: i * Math.PI / 4, color: 0xd8d8d0, cast: false });
  p.cylC('metal', 0.04, 0.04, 0.08, 0, 0, 0, { rz: Math.PI / 2, color: 0x8a8a8a, seg: 6, cast: false });
}

// Chainring, cranks and pedals at the local origin, turning about the x axis.
export function tricycleCrank(W) {
  const p = W.p;
  p.cylC('metal', 0.1, 0.1, 0.015, 0.07, 0, 0, { rz: Math.PI / 2, color: 0x9a9a9a, seg: 12, cast: false });
  for (const s of [-1, 1]) {
    p.boxC('metal', 0.02, 0.17, 0.035, s * 0.09, s * 0.075, 0, { color: 0x8a8a8a, cast: false });
    p.boxC('paint', 0.1, 0.025, 0.06, s * 0.14, s * 0.155, 0, { color: 0x1a1a1a, cast: false });
  }
}

// Frame, saddle, cargo cooler, basket and flag (everything that does not turn).
export function tricycleBody(W, o = {}) {
  const p = W.p;
  const Y = o.color ?? TRIKE.yellow;
  const T = (a, b, r = 0.025, c = Y) => tube(p, 'paint', a, b, r, { color: c });
  const head = [0, 0.95, 0.62], headLow = [0, 0.82, 0.66], bb = TRIKE.bb, seat = [0, 0.8, 0.0];
  T(head, bb, 0.03);
  T(bb, seat, 0.028);
  T(head, [0, 0.8, 0.06], 0.024);
  T(head, headLow, 0.035);
  for (const s of [-1, 1]) T([s * 0.04, 0.82, 0.66], [s * 0.04, TRIKE.front[1], TRIKE.front[2]], 0.016);
  // rear axle and stays
  tube(p, 'metal', [-TRIKE.rearX, TRIKE.rRear, TRIKE.rear], [TRIKE.rearX, TRIKE.rRear, TRIKE.rear], 0.022, { color: 0x6a6a6a });
  for (const s of [-1, 1]) { T(bb, [s * 0.14, TRIKE.rRear, TRIKE.rear], 0.018); T(seat, [s * 0.14, TRIKE.rRear + 0.02, TRIKE.rear], 0.016); }
  // handlebar with grips and a bell
  T(head, [0, 1.1, 0.56], 0.02);
  T([-0.28, 1.1, 0.52], [0.28, 1.1, 0.52], 0.018, 0xc8c8c0);
  for (const s of [-1, 1]) p.cylC('paint', 0.024, 0.024, 0.1, s * 0.25, 1.1, 0.52, { rz: Math.PI / 2, color: 0x1a1a1a, seg: 6, cast: false });
  p.cylC('metal', 0.03, 0.035, 0.03, 0.14, 1.13, 0.53, { color: 0xd8d8d0, seg: 8, cast: false });
  // saddle on its springs
  p.box('paint', 0.2, 0.07, 0.27, 0, 0.84, -0.03, { color: 0x2a1a12 });
  for (const s of [-1, 1]) p.cyl('metal', 0.018, 0.018, 0.05, s * 0.06, 0.8, -0.1, { color: 0x8a8a8a, seg: 5, cast: false });
  // the front basket (wicker, open at the top), with the next batch of garlic in it
  p.push(0, 0.98, 0.8, 0);
  const wk = { color: 0xffffff, cast: false, tm: 0.25 };
  p.box('wicker', 0.4, 0.02, 0.3, 0, 0, 0, wk);
  for (const s of [-1, 1]) {
    p.box('wicker', 0.4, 0.18, 0.018, 0, 0.02, s * 0.141, wk);
    p.box('wicker', 0.018, 0.18, 0.264, s * 0.191, 0.02, 0, wk);
    p.box('paint', 0.42, 0.028, 0.03, 0, 0.19, s * 0.142, { color: 0xb88a50, cast: false });
    p.box('paint', 0.03, 0.028, 0.3, s * 0.192, 0.19, 0, { color: 0xb88a50, cast: false });
  }
  // a heap of garlic, the top layer peeking over the rim
  const garlic = [[-0.12, 0.06, -0.07], [-0.04, 0.06, -0.07], [0.04, 0.06, -0.07], [0.12, 0.06, -0.07], [-0.12, 0.06, 0.06], [-0.04, 0.06, 0.06], [0.04, 0.06, 0.06], [0.12, 0.06, 0.06],
    [-0.08, 0.13, 0], [0, 0.14, -0.03], [0.08, 0.13, 0.01], [-0.03, 0.17, 0.05], [0.05, 0.18, -0.06]];
  for (const [x, y, z] of garlic) {
    p.sphere('paint', 0.046, x, y, z, { color: 0xf2ede2, detail: 1, sy: 0.85, cast: false });
    p.box('paint', 0.012, 0.03, 0.012, x, y + 0.03, z, { color: 0xc8bfa0, cast: false });
  }
  p.pop();
  // rear platform, mudguards and the cooler of răcituri
  p.box('paint', 1.0, 0.04, 0.72, 0, 0.56, TRIKE.rear - 0.02, { color: Y });
  for (const s of [-1, 1]) p.boxC('paint', 0.1, 0.03, 0.62, s * TRIKE.rearX, TRIKE.rRear + 0.33, TRIKE.rear, { color: Y, cast: false });
  p.box('paint', 0.9, 0.48, 0.62, 0, 0.6, TRIKE.rear - 0.02, { color: 0xf2f0e8 });
  p.box('paint', 0.94, 0.07, 0.66, 0, 1.08, TRIKE.rear - 0.02, { color: 0x2a5aa8 });
  for (const s of [-1, 1]) {
    p.push(s * 0.452, 0, TRIKE.rear - 0.02, s * Math.PI / 2);
    signAt(W, 'RĂCITURI\nde casă', 'red', 0.5, 0.3, 0, 0.84, 0.0, { px: 56, back: false });
    p.pop();
  }
  p.push(0, 0, TRIKE.rear - 0.335, Math.PI);
  signAt(W, 'NUYA\n«NICĂIERI ÎN RIGMANI»', 'handRed', 0.8, 0.36, 0, 0.82, 0.0, { px: 56, back: false });
  p.pop();
  // the flag
  tube(p, 'metal', [0.4, 0.62, TRIKE.rear - 0.3], [0.4, 2.15, TRIKE.rear - 0.3], 0.012, { color: 0xb8b8b0 });
  p.push(0.4, 1.86, TRIKE.rear - 0.3, Math.PI / 2);
  signAt(W, '♪ NUYA ♪', 'neon', 0.46, 0.22, 0.24, 0.0, 0.0, { px: 48 });
  p.pop();
  if (o.col !== false) W.cell.col.addOBB(...xz(W, 0, 0.1), 0.55, 1.15, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.2, 0).y);
}

// The whole tricycle as one static piece (for scenery and the asset export).
export function tricycle(W, o = {}) {
  const p = W.p;
  tricycleBody(W, o);
  p.push(...TRIKE.front, 0); tricycleWheel(W, TRIKE.rFront); p.pop();
  for (const s of [-1, 1]) { p.push(s * TRIKE.rearX, TRIKE.rRear, TRIKE.rear, 0); tricycleWheel(W, TRIKE.rRear); p.pop(); }
  p.push(...TRIKE.bb, 0); tricycleCrank(W); p.pop();
  if (o.boombox !== false) { p.push(0, 1.15, TRIKE.rear - 0.02, Math.PI / 2); boombox(W); for (const s of [-1, 1]) { p.push(s * 0.18, 0.13, 0.082, 0); boomboxSpeaker(W); p.pop(); } p.pop(); }
}

// A silver boom box of the finest 1994 vintage. Front faces +z.
export function boombox(W) {
  const p = W.p;
  p.box('paint', 0.62, 0.3, 0.16, 0, 0, 0, { color: 0x9a9ea4 });
  p.box('paint', 0.6, 0.27, 0.01, 0, 0.015, 0.08, { color: 0x1c1c1e, cast: false });
  for (const s of [-1, 1]) p.cylC('paint', 0.105, 0.105, 0.012, s * 0.18, 0.13, 0.083, { rx: Math.PI / 2, color: 0x4a4a4e, seg: 14, cast: false });
  // cassette deck and the little window
  p.box('paint', 0.15, 0.1, 0.012, 0, 0.17, 0.086, { color: 0x2c2c30, cast: false });
  p.box('glass', 0.11, 0.05, 0.004, 0, 0.19, 0.093, { color: 0xb8c8d0, cast: false });
  for (const s of [-1, 1]) p.cylC('paint', 0.012, 0.012, 0.004, s * 0.028, 0.215, 0.094, { rx: Math.PI / 2, color: 0xf0f0e8, seg: 8, cast: false });
  // level lights and buttons
  for (let i = 0; i < 5; i++) p.box('lamp', 0.012, 0.012, 0.006, -0.035 + i * 0.018, 0.075, 0.086, { color: i < 3 ? 0x40ff60 : 0xff4030, cast: false });
  for (let i = 0; i < 6; i++) p.box('paint', 0.03, 0.012, 0.03, -0.09 + i * 0.036, 0.3, 0.03, { color: i === 1 ? 0xc83020 : 0x2a2a2a, cast: false });
  // handle and antenna
  for (const s of [-1, 1]) p.box('metal', 0.02, 0.06, 0.02, s * 0.22, 0.3, 0, { color: 0x6a6a6a, cast: false });
  p.box('paint', 0.48, 0.025, 0.03, 0, 0.355, 0, { color: 0x1a1a1a, cast: false });
  tube(p, 'metal', [0.26, 0.3, -0.05], [0.42, 0.78, -0.12], 0.006, { color: 0xd8d8d0, seg: 4 });
}

// One speaker cone (separate so it can thump to the bass). Faces +z.
export function boomboxSpeaker(W) {
  const p = W.p;
  p.cylC('paint', 0.085, 0.07, 0.025, 0, 0, 0.0, { rx: Math.PI / 2, color: 0x141414, seg: 14, cast: false });
  p.sphere('paint', 0.03, 0, 0, 0.012, { sz: 0.5, color: 0x2a2a2a });
}

// Nuya's folding table: bowls of răcituri, garlic, and the price.
export function racituriStand(W) {
  const p = W.p;
  plasticTable(W, { color: 0xf0f0ea });
  for (let i = 0; i < 5; i++) {
    const a = i * 1.26 + 0.3, r = i === 4 ? 0 : 0.24;
    p.push(Math.cos(a) * r, 0.74, Math.sin(a) * r - 0.04, 0);
    // white enamel bowl with a blue rim, the jelly standing proud of it
    p.cyl('paint', 0.075, 0.05, 0.05, 0, 0, 0, { color: 0xf2f2ee, seg: 10 });
    p.cyl('paint', 0.078, 0.077, 0.012, 0, 0.04, 0, { color: 0x2a4a8a, seg: 10, open: true, cast: false });
    p.cyl('paint', 0.066, 0.071, 0.016, 0, 0.046, 0, { color: 0xdcb878, seg: 10, cast: false });
    p.box('paint', 0.03, 0.01, 0.026, 0.02, 0.056, 0.012, { color: 0x9a5a42, cast: false });
    p.box('paint', 0.022, 0.01, 0.02, -0.025, 0.056, -0.02, { color: 0xb87a5a, cast: false });
    p.box('paint', 0.012, 0.006, 0.012, -0.01, 0.059, 0.03, { color: 0xc83a1a, cast: false });
    p.pop();
  }
  for (let i = 0; i < 3; i++) p.sphere('paint', 0.035, 0.32, 0.77, -0.25 + i * 0.07, { color: 0xf0ebe0, detail: 1 });
  // the price, on a stick at the back so it does not hide the merchandise
  p.push(0.04, 0.74, -0.36, 0);
  p.box('paint', 0.035, 0.36, 0.035, 0, 0, -0.025, { color: 0x6a4a30, cast: false });
  signAt(W, 'RĂCITURI\nca la mami\n15.000', 'cardboard', 0.42, 0.32, 0, 0.5, 0.0, { px: 48, back: false });
  p.pop();
}

// ------------------------------------------------------------ village furniture
export function busStop(W) {
  const p = W.p;
  p.box('concrete', 4.2, 0.15, 2.0, 0, 0, 0, { color: 0xa8a49a, col: true });
  p.box('concrete', 4.2, 2.5, 0.16, 0, 0.15, -0.9, { color: 0xc8c2b4, tm: 2 });
  for (const s of [-1, 1]) p.box('concrete', 0.16, 2.5, 1.9, s * 2.02, 0.15, -0.05, { color: 0xc8c2b4, tm: 2 });
  p.box('concrete', 4.6, 0.18, 2.3, 0, 2.62, -0.05, { color: 0xb0aaa0, rx: 0.06 });
  // mosaic: a heroic harvest, in tiles
  const cols = [0xd8a040, 0x3a6aa8, 0xc83a2a, 0x5a9a4a, 0xe8e0c8];
  for (let i = 0; i < 18; i++) for (let k = 0; k < 6; k++) {
    p.box('paint', 0.19, 0.19, 0.02, -1.7 + i * 0.2, 0.9 + k * 0.2, -0.81, { color: cols[(i * 7 + k * 3 + ((i * k) % 5)) % 5], cast: false });
  }
  bench(W, { back: false });
  W.cell.col.addOBB(...xz(W, 0, -0.9), 2.1, 0.1, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.7, 0).y);
  for (const s of [-1, 1]) W.cell.col.addOBB(...xz(W, s * 2.02, -0.05), 0.08, 0.95, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.7, 0).y);
}

export function noticeBoard(W) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('wood', 0.1, 2.1, 0.1, s * 0.95, 0, 0, { color: 0x5a4028 });
  p.box('wood', 2.0, 1.2, 0.06, 0, 0.8, 0, { color: 0x6a5038, tm: 1 });
  p.box('wood', 2.3, 0.08, 0.35, 0, 2.05, 0.05, { color: 0x4a3420, rx: 0.2 });
  const paper = [0xf0ece0, 0xe8e0c0, 0xf4f0f0, 0xd8e0e8];
  for (let i = 0; i < 6; i++) p.quad('posterOld', 0.42, 0.55, -0.7 + (i % 3) * 0.7, 1.2 + Math.floor(i / 3) * 0.55, 0.04, { color: paper[i % 4], cast: false, rz: (W.rng.next() - 0.5) * 0.12 });
  W.cell.col.addOBB(...xz(W, 0, 0), 1.0, 0.15, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.1, 0).y);
}

export function statue(W) { // Ion Borcănescu, Saviour of the Harvest, holding the Jar aloft
  const p = W.p;
  p.box('stoneWall', 3.2, 0.5, 3.2, 0, 0, 0, { color: 0xb8b2a6, tm: 1.2, col: true });
  p.box('concrete', 1.6, 2.1, 1.6, 0, 0.5, 0, { color: 0xc8c2b4, col: true });
  p.box('concrete', 1.9, 0.2, 1.9, 0, 2.6, 0, { color: 0xb0aaa0 });
  const bronze = 0x6a8a6a;
  p.push(0, 2.8, 0, 0);
  // legs & boots
  p.box('metal', 0.32, 1.2, 0.34, -0.22, 0, 0.05, { color: bronze });
  p.box('metal', 0.32, 1.2, 0.34, 0.22, 0, -0.2, { color: bronze, rx: -0.15 });
  p.box('metal', 0.95, 1.25, 0.55, 0, 1.15, 0, { color: bronze });          // coat
  p.box('metal', 1.0, 0.4, 0.6, 0, 1.15, 0.0, { color: bronze });
  p.box('metal', 0.36, 0.38, 0.38, 0, 2.42, 0, { color: bronze });           // head
  p.box('metal', 0.42, 0.08, 0.44, 0, 2.78, 0, { color: bronze });           // cap brim
  p.box('metal', 0.3, 0.14, 0.3, 0, 2.84, 0, { color: bronze });
  p.box('metal', 0.26, 0.06, 0.06, 0, 2.5, 0.2, { color: bronze });          // heroic moustache
  p.box('metal', 0.22, 0.85, 0.22, 0.6, 2.3, 0.05, { color: bronze, rz: -0.25 }); // raised arm
  p.box('metal', 0.22, 0.75, 0.22, -0.55, 1.5, 0.15, { color: bronze, rz: 0.2 });
  p.cyl('metal', 0.26, 0.24, 0.55, 0.78, 3.12, 0.05, { color: 0x8aa080, seg: 10 }); // THE JAR
  p.cyl('metal', 0.27, 0.27, 0.1, 0.78, 3.67, 0.05, { color: 0xb8a050, seg: 10 });
  p.pop();
  signAt(W, 'ION BORCĂNESCU\nSALVATOR AL RECOLTEI\n1912–1987', 'plaque', 1.25, 0.62, 0, 1.6, 0.83, { px: 72, backColor: 0x3a3226 });
  // flowers at the base
  for (let i = 0; i < 5; i++) p.sphere('paint', 0.12, -0.8 + i * 0.4, 0.55, 1.2, { color: [0xd03040, 0xf0d040, 0xf0f0f0][i % 3], cast: false });
}

export function waterTower(W) {
  const p = W.p;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('metalRust', 0.25, 16, 0.25, sx * 2.2, 0, sz * 2.2, { color: 0xffffff, col: true, tm: 2 });
  for (const y of [4, 8, 12]) {
    p.box('metal', 4.6, 0.12, 0.12, 0, y, 2.2, { color: 0x5a4a3a, cast: false });
    p.box('metal', 4.6, 0.12, 0.12, 0, y, -2.2, { color: 0x5a4a3a, cast: false });
    p.box('metal', 0.12, 0.12, 4.6, 2.2, y, 0, { color: 0x5a4a3a, cast: false });
    p.box('metal', 0.12, 0.12, 4.6, -2.2, y, 0, { color: 0x5a4a3a, cast: false });
  }
  p.cyl('metalRust', 3.4, 3.2, 4.5, 0, 16, 0, { seg: 12, tm: 3 });
  p.cone('metalRust', 3.6, 1.6, 0, 20.5, 0, { seg: 12 });
  p.cyl('metal', 0.08, 0.08, 18, 2.6, 0, 0, { color: 0x3a3a3a, seg: 4, cast: false }); // ladder-ish
  signAt(W, 'C.N.C.L.\n1974', 'rusty', 2.6, 1.1, 0, 18.6, 3.42, { px: 64, back: false });
}

export function radioMast(W) {
  const p = W.p;
  const H = 44;
  const seg = 11;
  for (let i = 0; i < seg; i++) {
    const y0 = i * (H / seg);
    const t = i / seg;
    const w = 2.4 * (1 - t * 0.75);
    const c = i % 2 ? 0xc83a2a : 0xf0ece4;
    for (let s = 0; s < 4; s++) {
      p.push(0, y0, 0, s * Math.PI / 2);
      p.quad('lattice', w, H / seg, 0, H / seg / 2, w / 2, { color: c, cast: false, uv: [1, 1] });
      p.pop();
    }
  }
  p.sphere('neon', 0.25, 0, H + 0.4, 0, { color: 0xff3020, cast: false });
  W.cell.col.addBox(...(() => { const v = p.world(0, 0, 0); return [v.x - 1.3, v.y, v.z - 1.3, v.x + 1.3, v.y + H, v.z + 1.3]; })());
  // equipment hut
  p.push(5, 0, 0, 0);
  shed(W, { mat: 'concrete', w: 3, d: 2.4, h: 2.4, color: 0xc0bab0, flat: true, roof: 'metalPlate', roofColor: 0x8a8a88 });
  p.pop();
}

export function transformer(W) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('concrete', 0.26, 7, 0.22, s * 0.9, -0.2, 0, { color: 0xb4b0a6, col: true });
  p.box('metal', 2.2, 0.12, 0.6, 0, 3.3, 0, { color: 0x4a4a48 });
  p.box('paint', 1.0, 1.2, 0.8, 0, 3.42, 0, { color: 0x6a7a6a });
  for (const s of [-0.3, 0, 0.3]) p.cyl('paint', 0.06, 0.08, 0.4, s, 4.62, 0, { color: 0x8a5030, seg: 5 });
  signAt(W, 'ATENȚIE!\nPERICOL DE MOARTE', 'danger', 0.7, 0.42, -0.9, 2.3, 0.152, { px: 48 });    // on the left post
}

export function pergola(W, w = 4, d = 3, o = {}) { // grapevine arbour
  const p = W.p;
  const h = 2.4;
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.1, h, 0.1, sx * w / 2, 0, sz * d / 2, { color: 0x6a5038, col: true });
  for (const sz of [-1, 0, 1]) p.box('wood', w + 0.3, 0.06, 0.06, 0, h, sz * d / 2, { color: 0x6a5038, cast: false });
  const rng = W.rng;
  for (let i = 0; i < 9; i++) {
    p.sphere('leaves', 0.7 + rng.next() * 0.4, (rng.next() - 0.5) * w, h + 0.15, (rng.next() - 0.5) * d, { sy: 0.35, color: 0x5a8a3a, ry: rng.next() * 3 });
  }
  if (o.grapes !== false) for (let i = 0; i < 7; i++) p.sphere('paint', 0.1, (rng.next() - 0.5) * w * 0.8, h - 0.2, (rng.next() - 0.5) * d * 0.8, { sy: 1.6, color: 0x4a2a5a, cast: false });
}

// rows of vegetables in a garden; local area w x d centred at origin
export function gardenBed(W, w, d, crop = 'mixed') {
  const p = W.p;
  const rng = W.rng;
  const rows = Math.max(1, Math.floor(d / 1.4));
  for (let r = 0; r < rows; r++) {
    const z = -d / 2 + 0.7 + r * 1.4;
    const kind = crop === 'mixed' ? ['cabbage', 'tomato', 'pepper', 'onion', 'beans', 'eggplant'][r % 6] : crop;
    const n = Math.floor(w / 0.8);
    for (let i = 0; i < n; i++) {
      const x = -w / 2 + 0.4 + i * 0.8 + (rng.next() - 0.5) * 0.1;
      switch (kind) {
        case 'cabbage':
          p.sphere('leaves', 0.26, x, 0.2, z, { color: 0x8ab06a, sy: 0.8, cast: false });
          break;
        case 'tomato':
          p.box('wood', 0.03, 1.2, 0.03, x, 0, z, { color: 0x8a7050, cast: false });
          p.sphere('leaves', 0.25, x, 0.6, z, { color: 0x3a6a2a, sy: 1.5, cast: false });
          if (rng.chance(0.7)) p.sphere('paint', 0.06, x + 0.12, 0.55, z + 0.1, { color: 0xd02a1a, cast: false });
          break;
        case 'pepper':
          p.sphere('leaves', 0.22, x, 0.3, z, { color: 0x4a7a32, cast: false });
          p.sphere('paint', 0.07, x + 0.1, 0.28, z + 0.08, { sy: 1.4, color: rng.pick([0xc82a1a, 0xe8c020, 0x3a8a2a]), cast: false });
          break;
        case 'eggplant':
          p.sphere('leaves', 0.24, x, 0.32, z, { color: 0x3e6a2e, cast: false });
          p.sphere('paint', 0.08, x - 0.08, 0.2, z + 0.1, { sy: 1.8, color: 0x3a1a4a, cast: false });
          break;
        case 'onion':
          for (let k = 0; k < 3; k++) p.cone('leaves', 0.05, 0.4, x + (k - 1) * 0.18, 0, z, { color: 0x5a9a4a, seg: 4, cast: false });
          break;
        case 'beans':
          p.cyl('wood', 0.02, 0.02, 2.0, x, 0, z, { color: 0x8a7050, seg: 3, cast: false });
          p.sphere('leaves', 0.18, x, 1.2, z, { sy: 3, color: 0x4a8a3a, cast: false });
          break;
        case 'corn':
          p.cyl('leaves', 0.03, 0.04, 2.0, x, 0, z, { color: 0x6a9a3a, seg: 4, cast: false });
          p.cone('leaves', 0.25, 0.9, x, 1.1, z, { color: 0x6a9a3a, seg: 4, cast: false });
          break;
      }
    }
  }
}

export function bridge(W, len = 26, w = 7.5) {
  const p = W.p;
  // deck along local z
  p.box('concrete', w, 0.5, len, 0, -0.5, 0, { color: 0xa8a49a, tm: 3, col: true });
  p.box('asphalt', w - 1.2, 0.05, len, 0, 0, 0, { tm: 4 });
  for (const s of [-1, 1]) {
    p.box('concrete', 0.6, 0.15, len, s * (w / 2 - 0.3), 0, 0, { color: 0xb8b2a6 });
    for (let i = 0; i <= 8; i++) p.box('metal', 0.08, 1.0, 0.08, s * (w / 2 - 0.15), 0.15, -len / 2 + i * (len / 8), { color: 0x6a7a8a, cast: false });
    p.box('metal', 0.1, 0.1, len, s * (w / 2 - 0.15), 1.1, 0, { color: 0x6a7a8a, cast: false });
    W.cell.col.addOBB(...xz(W, s * (w / 2 - 0.15), 0), 0.1, len / 2, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.2, 0).y);
  }
  for (const z of [-len / 4, len / 4]) p.box('concrete', w - 2, 6, 1.2, 0, -6.5, z, { color: 0x9a968c });
}
