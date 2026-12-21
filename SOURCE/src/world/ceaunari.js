// Tabăra Ceaunarilor: the camp of the pot-makers' clan, on the flat meadow just south
// of Ulița Mănăstirii, half way between Borcanu de Jos and the monastery. Vans that
// stopped travelling a long time ago, patched tents, a fire that never goes out, a
// forge under a tin roof, and ceaune in five metals: cast iron, copper, stainless
// steel, silver and gold.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { gableGeo, latheGeo, cylGeo, coneGeo } from '../engine/geometry.js';
import { Particles } from '../engine/particles.js';
import { addActivator } from '../systems/interaction.js';
import { campfire } from './forest.js';
import { CEAUNARI } from './layout.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const METALS = {
  fonta: { mat: 'metal', color: 0x2a2a2c, inside: 0x141416 },
  cupru: { mat: 'metal', color: 0xc0703a, inside: 0x5a3018 },
  inox: { mat: 'metal', color: 0xb6bcc2, inside: 0x5a5e62 },
  argint: { mat: 'metal', color: 0xe6e8ee, inside: 0x8a8c94 },
  aur: { mat: 'gold', color: 0xe8c040, inside: 0x8a6a1a },
};

// Where things are (world). The NPCs in data/npcs.js stand at these.
const F = { x: CEAUNARI.x, z: CEAUNARI.z };                 // the fire
export const CEAUNARI_SPOTS = {
  fire: [F.x, F.z],
  stall: { x: -135.6, z: 7.4, rot: PI },                     // the table by the road
  aurel: [-135.6, 8.4],                                       // behind the table
  armchair: [-138.4, 18.5],
  iancu: [-143.55, 19.75],                                    // on the log west of the fire
  neluEvening: [-140.4, 17.45],                               // on the log north of the fire
  fanel: [-142.05, 21.55],                                    // stirring the big ceaun
  forge: { x: -124.5, z: 16, rot: -PI / 2 },
};

// A ceaun: round belly, a rim, two lugs and a bail. s = radius of the rim (m).
export function pot(W, x, y, z, s, metal = 'fonta', o = {}) {
  const p = W.p, M = METALS[metal];
  const k = s / 0.17;
  const out = [[0.001, 0], [0.07, 0.005], [0.13, 0.04], [0.16, 0.1], [0.165, 0.16], [0.172, 0.18]];
  const inn = [[0.158, 0.18], [0.154, 0.16], [0.148, 0.1], [0.12, 0.05], [0.065, 0.02], [0.001, 0.015]];
  p.geo(M.mat, latheGeo(out.map(([r, h]) => [r * k, h * k]), o.seg ?? 12), x, y, z, { color: M.color, cast: o.cast });
  p.geo(M.mat, latheGeo(inn.map(([r, h]) => [r * k, h * k]), o.seg ?? 12), x, y, z, { color: M.inside, cast: false });
  p.geo(M.mat, latheGeo([[0.158 * k, 0.18 * k], [0.172 * k, 0.18 * k]], o.seg ?? 12), x, y, z, { color: M.color, cast: false });
  if (o.contents) p.cyl('paint', 0.15 * k, 0.15 * k, 0.01, x, y + 0.14 * k, z, { seg: o.seg ?? 12, color: o.contents, cast: false });
  for (const sd of [-1, 1]) p.box(M.mat, 0.034 * k, 0.03 * k, 0.045 * k, x + sd * 0.18 * k, y + 0.145 * k, z, { color: M.color, cast: false });
  if (o.bail !== false) p.geo('metal', new THREE.TorusGeometry(0.184 * k, 0.005 * k + 0.003, 3, 10, PI), x, y + 0.16 * k, z, { color: 0x3a3a38, rx: o.bailRx ?? 0, cast: false });
  return y + 0.16 * k + 0.184 * k;                            // the top of the bail
}

// a round pole between two points of the local frame
function stick(W, a, b, r, mat, color, seg = 5) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  W.p.cylC(mat, r, r, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { rx: Math.acos(dy / len), ry: Math.atan2(dx, dz), color, seg, cast: false });
}

const colOBB = (W, lx, lz, hx, hz, y0, y1) => {
  const c = W.p.world(lx, 0, lz, new THREE.Vector3());
  W.cell.col.addOBB(c.x, c.z, hx, hz, W.p.rot(), c.y + y0, c.y + y1);
};

// ---------------------------------------------------------------- vans
// A van that stopped travelling (a TV-41, more or less): flat nose, two round lamps,
// curtains, rust where the paint gave up, a stovepipe through the roof. Nose is +z,
// the sliding door is on +x.
export function van(W, o = {}) {
  const p = W.p, rng = W.rng;
  const c = o.color ?? 0x8a3a2a, c2 = o.color2 ?? c;
  const L = 4.7, Wd = 1.9, H = 1.75, y0 = 0.44, hw = Wd / 2, hl = L / 2;
  const win = o.lit ? 'window' : 'windowDark';
  // chassis, body in two colours, roof
  p.box('metal', Wd - 0.3, 0.2, L - 0.5, 0, 0.24, 0, { color: 0x1e1e1e, cast: false });
  p.box('paint', Wd, H * 0.45, L, 0, y0, 0, { color: c2, tm: 1.5 });
  p.box('paint', Wd, H * 0.55, L, 0, y0 + H * 0.45, 0, { color: c, tm: 1.5 });
  p.box('paint', Wd - 0.1, 0.09, L - 0.1, 0, y0 + H, 0, { color: c });
  // nose: split windscreen, round lamps, grille, bumper, plate
  p.quad('windowDark', Wd - 0.34, 0.6, 0, y0 + H - 0.4, hl + 0.006, { cast: false });
  p.box('paint', 0.05, 0.62, 0.02, 0, y0 + H - 0.71, hl + 0.012, { color: 0x1a1a1a, cast: false });
  for (const s of [-1, 1]) {
    p.cylC('metal', 0.13, 0.13, 0.03, s * 0.64, y0 + 0.42, hl + 0.01, { rx: PI / 2, seg: 10, color: 0x9a9a96, cast: false });
    p.cylC('paint', 0.105, 0.105, 0.03, s * 0.64, y0 + 0.42, hl + 0.025, { rx: PI / 2, seg: 10, color: o.blind === s ? 0x2a2a28 : 0xf2eed6, cast: false });
  }
  p.box('paint', 0.86, 0.22, 0.03, 0, y0 + 0.3, hl + 0.012, { color: 0x262626, cast: false });
  p.box('metal', Wd + 0.06, 0.14, 0.14, 0, 0.3, hl + 0.07, { color: 0x6a6a66 });
  p.box('paint', 0.5, 0.11, 0.02, 0, 0.32, hl + 0.145, { color: 0xf0f0ea, cast: false });
  // back: two doors, two little windows, a ladder to the roof
  p.box('paint', 0.03, H - 0.2, 0.02, 0, y0 + 0.1, -hl - 0.01, { color: 0x1a1a1a, cast: false });
  for (const s of [-1, 1]) p.quad('windowDark', 0.6, 0.42, s * 0.42, y0 + H - 0.42, -hl - 0.006, { ry: PI, cast: false });
  p.box('metal', Wd + 0.04, 0.12, 0.12, 0, 0.3, -hl - 0.06, { color: 0x6a6a66 });
  for (const s of [-1, 1]) p.box('metal', 0.03, H + 0.05, 0.03, 0.62 + s * 0.17, y0 + 0.1, -hl - 0.05, { color: 0x5a5a58, cast: false });
  for (let i = 0; i < 6; i++) p.box('metal', 0.34, 0.025, 0.025, 0.62, y0 + 0.3 + i * 0.27, -hl - 0.05, { color: 0x5a5a58, cast: false });
  // sides: the cab window, two living windows with curtains (or plywood), the sliding door
  for (const s of [-1, 1]) {
    const ry = s * PI / 2, x = s * (hw + 0.006);
    p.quad('windowDark', 0.75, 0.5, x, y0 + H - 0.38, hl - 0.55, { ry, cast: false });
    for (const zz of [-0.5, -1.55]) {
      if (o.ply === s && zz === -0.5) { p.box('woodH', 0.02, 0.6, 0.9, s * (hw + 0.012), y0 + H - 0.7, zz, { color: 0xb08a5a, cast: false, tm: 0.6 }); continue; }
      p.quad(win, 0.8, 0.5, x, y0 + H - 0.38, zz, { ry, cast: false });
      for (const cs of [-1, 1]) p.quad('floral', 0.24, 0.48, s * (hw + 0.009), y0 + H - 0.38, zz + cs * 0.27, { ry, color: o.curtain ?? 0xd86a5a, cast: false });
    }
  }
  for (const zz of [hl - 1.15, hl - 2.25]) p.box('paint', 0.012, H - 0.15, 0.03, hw + 0.004, y0 + 0.05, zz, { color: 0x1a1a1a, cast: false });
  p.box('metal', 0.03, 0.04, 0.16, hw + 0.02, y0 + 0.95, hl - 2.1, { color: 0x8a8a86, cast: false });
  // rust, where the paint gave up
  for (let i = 0; i < (o.rust ?? 7); i++) {
    const s = rng.chance(0.5) ? 1 : -1, w = rng.range(0.25, 0.8), h = rng.range(0.1, 0.32);
    p.box('metalRust', 0.012, h, w, s * (hw + 0.004), y0 + rng.range(0.02, 0.5), rng.range(-hl + 0.45, hl - 0.45), { color: 0xc08a60, cast: false, tm: 0.5 });
  }
  for (let i = 0; i < 3; i++) p.box('metalRust', rng.range(0.3, 0.6), 0.012, rng.range(0.3, 0.9), rng.range(-0.5, 0.5), y0 + H + 0.092, rng.range(-hl + 0.6, hl - 0.6), { color: 0xc08a60, cast: false, tm: 0.5 });
  // wheels: one flat, or cinder blocks where a wheel used to be
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    const wx = sx * (hw - 0.12), wz = sz * 1.55;
    if (o.blocks === 'all' || (o.blocks && sx === o.blocks[0] && sz === o.blocks[1])) {
      p.box('concrete', 0.4, 0.44, 0.42, wx, 0, wz, { color: 0x9a968c, tm: 0.4 });
      continue;
    }
    const flat = o.flat && sx === o.flat[0] && sz === o.flat[1];
    const yc = flat ? 0.25 : 0.36;
    p.geo('paint', cylGeo(0.36, 0.36, 0.22, 10), wx, yc, wz, { rz: PI / 2, sx: flat ? 0.7 : 1, color: 0x1a1a1a });
    p.cylC('metal', 0.17, 0.17, 0.24, wx, yc, wz, { rz: PI / 2, seg: 7, color: 0x8a8a86, cast: false });
  }
  // the stovepipe: people live in here
  if (o.stove !== false) {
    const sx = -0.45, sz = -1.25;
    p.cyl('metal', 0.07, 0.07, 0.8, sx, y0 + H + 0.05, sz, { seg: 7, color: 0x4a4a48 });
    p.cone('metal', 0.15, 0.12, sx, y0 + H + 0.86, sz, { seg: 7, color: 0x3a3a38 });
    W.smoke.push(p.world(sx, y0 + H + 0.95, sz, new THREE.Vector3()));
  }
  // roof rack: rails, a bundle under a blue tarp, a tyre, a pot
  if (o.rack) {
    for (const s of [-1, 1]) {
      p.box('metal', 0.04, 0.04, L - 0.9, s * (hw - 0.16), y0 + H + 0.24, 0.2, { color: 0x4a4a48, cast: false });
      for (const zz of [-1.6, 0.2, 2.0]) p.box('metal', 0.04, 0.16, 0.04, s * (hw - 0.16), y0 + H + 0.09, zz, { color: 0x4a4a48, cast: false });
    }
    p.box('sacks', 1.2, 0.42, 1.3, 0.05, y0 + H + 0.09, 1.1, { color: 0x8a7a5a, tm: 0.8 });
    p.box('cloth', 1.32, 0.04, 1.42, 0.05, y0 + H + 0.5, 1.1, { color: 0x2a5aa0, rz: 0.04 });
    p.cyl('paint', 0.34, 0.34, 0.18, -0.3, y0 + H + 0.09, -0.65, { color: 0x1a1a1a, seg: 10 });
    pot(W, -0.3, y0 + H + 0.27, -0.65, 0.2, 'fonta', { bailRx: 1.3 });
    if (o.dish) P.satelliteDish(W, 0.4, y0 + H + 0.1, -1.55);
  }
  // an awning of blue tarpaulin on the door side, on two poles, a carpet under it
  if (o.awning) {
    const dx = o.awning, top = y0 + H - 0.1, low = 1.95, len = Math.hypot(dx, top - low);
    p.boxC('cloth', len, 0.03, 3.0, hw + dx / 2, (top + low) / 2, -0.35, { rz: -Math.atan2(top - low, dx), color: o.awningColor ?? 0x2a5aa0 });
    for (const zz of [-1.75, 1.05]) {
      p.box('wood', 0.07, low, 0.07, hw + dx - 0.12, 0, zz, { color: 0x6a5a40, cast: false });
      const pc = p.world(hw + dx - 0.12, 0, zz, new THREE.Vector3());
      W.cell.col.addCircle(pc.x, pc.z, 0.1, pc.y, pc.y + low);
    }
    p.box('carpet', dx - 0.25, 0.02, 2.5, hw + dx / 2 + 0.05, 0.01, -0.35, { color: o.carpet ?? 0xa83a3a, cast: false });
  }
  colOBB(W, 0, 0, hw + 0.05, hl + 0.16, -0.2, y0 + H + 0.2);
}

// A caravan (rulotă) on one axle, propped on its drawbar: nose +z, door on +x.
export function caravan(W, o = {}) {
  const p = W.p, rng = W.rng;
  const c = o.color ?? 0xe8e2cc, band = o.band ?? 0x3a7a9a;
  const L = 3.8, Wd = 2.0, H = 1.55, y0 = 0.5, hw = Wd / 2, hl = L / 2;
  p.box('paint', Wd, H, L, 0, y0, 0, { color: c, tm: 1.5 });
  p.geo('paint', cylGeo(1, 1, L, 14), 0, y0 + H, 0, { rx: PI / 2, sx: hw, sz: 0.32, color: c });
  p.box('paint', Wd + 0.012, 0.16, L + 0.012, 0, y0 + 0.5, 0, { color: band, cast: false });
  // windows: a wide one at the nose, two each side; a door with a step
  p.quad(o.lit ? 'window' : 'windowDark', 1.3, 0.55, 0, y0 + 1.05, hl + 0.006, { cast: false });
  for (const s of [-1, 1]) {
    for (const zz of [1.0, -1.05]) {
      if (s > 0 && zz > 0) continue;
      p.quad(o.lit ? 'window' : 'windowDark', 0.7, 0.45, s * (hw + 0.006), y0 + 1.1, zz, { ry: s * PI / 2, cast: false });
      for (const cs of [-1, 1]) p.quad('floral', 0.2, 0.44, s * (hw + 0.009), y0 + 1.1, zz + cs * 0.24, { ry: s * PI / 2, color: 0xe0b040, cast: false });
    }
  }
  p.quad('door', 0.6, 1.45, hw + 0.007, y0 + 0.78, 0.75, { ry: PI / 2, color: 0xc8c0a8, cast: false });
  p.box('woodH', 0.4, 0.28, 0.6, hw + 0.25, 0, 0.75, { color: 0x8a6a48, tm: 0.6 });
  // rust streaks running down from the roof seam
  for (let i = 0; i < 6; i++) { const s = rng.chance(0.5) ? 1 : -1; p.box('metalRust', 0.01, rng.range(0.3, 0.8), rng.range(0.05, 0.12), s * (hw + 0.004), y0 + H - 0.8, rng.range(-hl + 0.3, hl - 0.3), { color: 0xb07a50, cast: false, tm: 0.4 }); }
  // axle and wheels, drawbar on bricks, a gas bottle
  for (const s of [-1, 1]) {
    p.cylC('paint', 0.3, 0.3, 0.2, s * (hw - 0.05), 0.3, -0.2, { rz: PI / 2, seg: 10, color: 0x1a1a1a });
    p.cylC('metal', 0.14, 0.14, 0.22, s * (hw - 0.05), 0.3, -0.2, { rz: PI / 2, seg: 7, color: 0x8a8a86, cast: false });
    p.box('metal', 0.07, 0.07, 1.4, s * 0.35, 0.36, hl + 0.55, { ry: -s * 0.24, color: 0x3a3a38, cast: false });
  }
  p.box('brick', 0.3, 0.3, 0.3, 0, 0, hl + 1.15, { tm: 0.4 });
  p.cyl('paint', 0.15, 0.15, 0.58, 0.45, 0, hl + 0.55, { seg: 8, color: 0xc8402a });
  colOBB(W, 0, 0.3, hw + 0.05, hl + 0.5, -0.2, y0 + H + 0.35);
}

// ---------------------------------------------------------------- tents
// A ridge tent, patched with whatever the clan had: door at +z, flap rolled up.
export function ridgeTent(W, o = {}) {
  const p = W.p, rng = W.rng;
  const w = o.w ?? 2.5, h = o.h ?? 1.7, l = o.l ?? 3.2, c = o.color ?? 0x6a6a42;
  p.geo('cloth', gableGeo(w, h, 1, l), 0, 0, 0, { color: c });
  for (const s of [-1, 1]) p.cyl('wood', 0.03, 0.03, h + 0.18, 0, 0, s * (l / 2 + 0.03), { seg: 5, color: 0x6a5a40, cast: false });
  p.geo('paint', gableGeo(w * 0.46, h * 0.78, 1, 0.01), 0, 0, l / 2 + 0.012, { color: 0x1a1612, cast: false });
  p.cylC('cloth', 0.07, 0.07, w * 0.42, 0, h * 0.8, l / 2 + 0.05, { rz: PI / 2, color: c, seg: 6, cast: false });
  const a = Math.atan2(h, w / 2);
  const cols = o.patches ?? [0x2a5aa0, 0x9a3a2a, 0x8a8a5a, 0x3a6a3a, 0xc8b070, 0x5a3a5a];
  for (let i = 0; i < (o.n ?? 7); i++) {
    const s = i % 2 ? 1 : -1, u = rng.range(0.12, 0.72), zz = rng.range(-l / 2 + 0.35, l / 2 - 0.35);
    p.boxC('cloth', rng.range(0.35, 0.7), 0.012, rng.range(0.3, 0.6), s * (w / 2) * (1 - u) + s * Math.sin(a) * 0.01, u * h + Math.cos(a) * 0.01, zz, { rz: -s * a, color: rng.pick(cols), cast: false });
  }
  for (const s of [-1, 1]) stick(W, [0, h + 0.15, s * (l / 2 + 0.03)], [0, 0.02, s * (l / 2 + 1.0)], 0.008, 'paint', 0xd8d0b8);
  for (const s of [-1, 1]) for (const zz of [-l / 3, l / 3]) stick(W, [s * w * 0.3, h * 0.42, zz], [s * (w / 2 + 0.8), 0.02, zz], 0.007, 'paint', 0xd8d0b8);
  colOBB(W, 0, 0, w / 2, l / 2 + 0.05, 0, h);
}

// A bell tent, round, with a low wall and a cone roof: door at +z.
export function bellTent(W, o = {}) {
  const p = W.p, rng = W.rng;
  const r = o.r ?? 2.3, wall = 1.35, h = o.h ?? 1.55, c = o.color ?? 0xb8a888, R = r + 0.14;
  p.cyl('cloth', r, r, wall, 0, 0, 0, { seg: 12, color: c, ry: PI / 12, open: true });
  p.cone('cloth', R, h, 0, wall, 0, { seg: 12, color: c, ry: PI / 12 });
  p.cyl('wood', 0.04, 0.04, 0.35, 0, wall + h - 0.06, 0, { seg: 5, color: 0x6a5a40, cast: false });
  p.box('cloth', 0.02, 0.18, 0.3, 0, wall + h + 0.12, 0.15, { color: 0xc03a2a, cast: false });
  const fz = r * Math.cos(PI / 12) + 0.008;
  p.quad('paint', 0.86, 1.3, 0, 0.65, fz, { color: 0x1a1612, cast: false });
  for (const s of [-1, 1]) p.box('cloth', 0.22, 1.28, 0.06, s * 0.56, 0.02, fz + 0.03, { color: c, rz: s * 0.06, cast: false });
  const beta = Math.atan2(h, R);
  const cols = [0x2a5aa0, 0x9a3a2a, 0x6a6a42, 0x3a6a3a, 0xd8c070, 0x7a4a6a];
  for (let i = 0; i < 9; i++) {
    const phi = rng.range(0, PI * 2), u = rng.range(0.12, 0.7), rho = R * (1 - u);
    p.boxC('cloth', rng.range(0.35, 0.7), 0.012, rng.range(0.3, 0.55), Math.sin(phi) * (rho + Math.sin(beta) * 0.012), wall + u * h + Math.cos(beta) * 0.012, Math.cos(phi) * (rho + Math.sin(beta) * 0.012), { ry: phi, rx: beta, color: rng.pick(cols), cast: false });
  }
  for (let i = 0; i < 4; i++) {
    const phi = [0.5, 0.85, 1.2, 1.5][i] * PI + rng.range(-0.2, 0.2);     // never on the door (+z)
    p.box('cloth', 0.012, rng.range(0.3, 0.5), rng.range(0.3, 0.6), Math.sin(phi) * (r * 0.97 + 0.012), rng.range(0.2, 0.7), Math.cos(phi) * (r * 0.97 + 0.012), { ry: phi + PI / 2, color: rng.pick(cols), cast: false });
  }
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2 + PI / 8; stick(W, [Math.sin(a) * R * 0.98, wall + 0.02, Math.cos(a) * R * 0.98], [Math.sin(a) * (r + 1.1), 0.02, Math.cos(a) * (r + 1.1)], 0.008, 'paint', 0xd8d0b8); }
  const c0 = p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addCircle(c0.x, c0.z, r + 0.05, c0.y, c0.y + wall + h);
}

// ---------------------------------------------------------------- the forge
// A lean-to of rusty tin on four posts: a brick hearth with live coals under a hood,
// bellows, an anvil on an oak stump, the quench barrel, the tools on the back wall, and
// in front the sand pit where the iron pots are cast. Open side is +z.
export function forge(W, cell) {
  const p = W.p, rng = W.rng;
  const wd = 4.4, dp = 3.0, hf = 2.45, hb = 2.0;
  for (const sx of [-1, 1]) {
    p.box('wood', 0.13, hf, 0.13, sx * (wd / 2 - 0.1), 0, dp / 2 - 0.1, { color: 0x5a4630, col: true });
    p.box('wood', 0.13, hb, 0.13, sx * (wd / 2 - 0.1), 0, -dp / 2 + 0.1, { color: 0x5a4630, col: true });
  }
  const ang = Math.atan2(hf - hb, dp - 0.2);
  p.boxC('tin', wd + 0.5, 0.04, dp + 0.7, 0, (hf + hb) / 2 + 0.05, 0, { rx: -ang, color: 0x9a6a4a, tm: 1 });
  p.box('tin', wd - 0.1, hb, 0.04, 0, 0, -dp / 2 + 0.05, { color: 0x7a6a5a, tm: 1.2 });
  p.box('tin', 0.04, hb, dp - 0.3, -wd / 2 + 0.05, 0, -0.1, { color: 0x6a7a7a, tm: 1.2 });
  colOBB(W, 0, -dp / 2 + 0.05, wd / 2, 0.08, 0, hb);
  colOBB(W, -wd / 2 + 0.05, -0.1, 0.08, dp / 2 - 0.15, 0, hb);
  // the hearth, the coals, the hood and its pipe
  const hx = -1.2, hz = -0.75;
  p.box('brick', 1.3, 0.85, 1.0, hx, 0, hz, { tm: 0.5, col: true });
  p.box('fire', 0.8, 0.05, 0.55, hx, 0.85, hz + 0.05, { color: 0xffffff, cast: false });
  for (let i = 0; i < 7; i++) p.box('rock', 0.14, 0.07, 0.12, hx + rng.range(-0.34, 0.34), 0.87, hz + rng.range(-0.2, 0.28), { ry: rng.range(0, 3), color: 0x2a2220, cast: false });
  p.cyl('metal', 0.12, 0.72, 0.55, hx, 1.45, hz, { seg: 4, ry: PI / 4, open: true, color: 0x3a3836 });
  p.cyl('metal', 0.11, 0.11, 1.05, hx, 1.98, hz, { seg: 7, color: 0x3a3836 });
  W.smoke.push(p.world(hx, 3.05, hz, new THREE.Vector3()));
  p.cyl('metal', 0.12, 0.09, 0.2, hx + 0.22, 0.88, hz, { seg: 8, color: 0x5a4a40, cast: false });   // the crucible
  p.cyl('fire', 0.1, 0.1, 0.01, hx + 0.22, 1.075, hz, { seg: 8, color: 0xffffff, cast: false });
  // the bellows on their stand, blowing into the hearth
  const bx = hx + 1.05, bz = hz - 0.05;
  for (const s of [-1, 1]) p.box('wood', 0.06, 0.62, 0.06, bx + s * 0.2, 0, bz, { color: 0x5a4630, cast: false });
  p.box('wood', 0.5, 0.05, 0.95, bx, 0.62, bz, { color: 0x6a4a2a });
  p.box('cloth', 0.44, 0.2, 0.8, bx, 0.67, bz, { color: 0x4a2e1a });
  p.box('wood', 0.5, 0.05, 0.95, bx, 0.88, bz, { color: 0x6a4a2a, rx: -0.12 });
  p.box('metal', 0.05, 0.05, 0.5, bx - 0.35, 0.7, bz, { ry: PI / 2, color: 0x3a3836, cast: false });
  // the anvil on an oak stump
  const ax = 0.5, az = 0.6;
  p.cyl('bark', 0.3, 0.36, 0.5, ax, 0, az, { seg: 8, col: true });
  p.cyl('logEnd', 0.3, 0.3, 0.02, ax, 0.5, az, { seg: 8, tm: 0.6, cast: false });
  p.box('metal', 0.26, 0.1, 0.2, ax, 0.52, az, { color: 0x262628 });
  p.box('metal', 0.14, 0.1, 0.12, ax, 0.62, az, { color: 0x262628 });
  p.box('metal', 0.42, 0.11, 0.17, ax - 0.04, 0.72, az, { color: 0x2c2c2e });
  p.geo('metal', coneGeo(0.08, 0.26, 6), ax + 0.3, 0.775, az, { rz: -PI / 2, color: 0x2c2c2e });
  pot(W, ax - 0.08, 0.83, az, 0.12, 'cupru', { bail: false });                         // the copper one, half beaten
  // the quench barrel
  p.push(1.55, 0, -0.75, 0); P.barrel(W, { color: 0x5a4a3a }); p.pop();
  p.cyl('paint', 0.27, 0.27, 0.01, 1.55, 0.8, -0.75, { color: 0x24302e, seg: 9, cast: false });
  // the tools on the back wall: hammers and tongs
  for (let i = 0; i < 6; i++) {
    const x = 0.25 + i * 0.28, tong = i % 2 === 1;
    if (tong) { for (const s of [-1, 1]) p.box('metal', 0.025, 0.6, 0.02, x + s * 0.03, 0.95, -dp / 2 + 0.1, { rz: s * 0.06, color: 0x2a2a2a, cast: false }); }
    else { p.box('wood', 0.03, 0.42, 0.03, x, 1.05, -dp / 2 + 0.1, { color: 0x7a5a38, cast: false }); p.box('metal', 0.14, 0.06, 0.06, x, 1.45, -dp / 2 + 0.1, { color: 0x2a2a2a, cast: false }); }
  }
  p.box('wood', 1.8, 0.04, 0.04, 0.95, 1.52, -dp / 2 + 0.08, { color: 0x5a4630, cast: false });
  // a plank shelf of finished pots along the -x wall
  p.box('woodH', 0.4, 0.05, 2.0, -wd / 2 + 0.3, 1.1, 0.25, { color: 0x8a6a48, tm: 0.6, cast: false });
  for (const [i, m] of ['fonta', 'fonta', 'cupru', 'fonta'].entries()) pot(W, -wd / 2 + 0.3, 1.15, -0.5 + i * 0.5, 0.15, m, { bailRx: 1.35 });
  // in front: the sand pit and its moulds, a fresh pot cooling on the sand
  p.box('dirt', 1.9, 0.26, 1.2, -1.0, 0, 2.25, { color: 0xc8b48a, tm: 1, col: true });
  for (const [mx, mz] of [[-1.55, 2.05], [-0.95, 2.45], [-0.4, 2.05]]) p.cyl('paint', 0.21, 0.21, 0.01, mx, 0.262, mz, { color: 0x2a1e14, seg: 10, cast: false });
  pot(W, -1.5, 0.26, 2.55, 0.16, 'fonta', { bail: false });
  // a pyramid of cast-iron pots waiting for customers
  for (const [px, pz, py, s] of [[1.55, 1.45, 0, 0.22], [1.95, 1.75, 0, 0.22], [1.2, 1.85, 0, 0.2], [1.6, 1.7, 0.31, 0.18]]) pot(W, px, py, pz, s, 'fonta', { bailRx: 1.2 + px * 0.1 });
  // a beam across the front, under the eave, and the sign nailed to it
  p.box('wood', wd - 0.07, 0.12, 0.1, 0, hf - 0.12, dp / 2 - 0.1, { color: 0x5a4630, cast: false });
  signAt(W, 'ATELIER\nNU ATINGEȚI\nNIMIC ROȘU', 'handRed', 0.8, 0.5, 1.2, hf - 0.25, dp / 2 - 0.003, { px: 40 });
  cell.addLight(p.world(hx, 1.2, hz + 0.6, new THREE.Vector3()), { color: 0xff7a30, intensity: 3.5, distance: 8, flicker: 0.3 });
  return { anvil: p.world(ax, 0.82, az, new THREE.Vector3()), coals: p.world(hx, 0.92, hz + 0.05, new THREE.Vector3()) };
}

// ---------------------------------------------------------------- the stall by the road
// A trestle table under a faded parasol: five ceaune in five metals on a red cloth, a
// card in front of each. The customer stands at +z; the vătaf sits behind it.
export function stall(W, cell) {
  const p = W.p;
  const L = 3.4, D = 0.9, H = 0.8;
  for (const s of [-1, 1]) for (const t of [-1, 1]) p.box('wood', 0.06, H, 0.06, s * (L / 2 - 0.25), 0, t * 0.33, { color: 0x6a5238, cast: false });
  p.box('woodH', L, 0.05, D, 0, H - 0.05, 0, { color: 0x8a6a48, tm: 0.8 });
  colOBB(W, 0, 0, L / 2, D / 2, 0, H);
  p.box('plaid', L + 0.06, 0.012, D + 0.06, 0, H, 0, { color: 0xc04a3a, cast: false });
  p.box('plaid', L + 0.06, 0.34, 0.012, 0, H - 0.33, D / 2 + 0.03, { color: 0xc04a3a, cast: false });
  const metals = ['fonta', 'cupru', 'inox', 'argint', 'aur'];
  const names = ['FONTĂ', 'ARAMĂ', 'INOX', 'ARGINT', 'AUR'];
  metals.forEach((m, i) => {
    const x = -L / 2 + 0.4 + i * ((L - 0.8) / 4);
    let y = H + 0.012;
    if (m === 'aur') { p.cyl('carpet', 0.21, 0.23, 0.07, x, y, -0.04, { seg: 8, color: 0x8a1a2a }); y += 0.07; }
    pot(W, x, y, -0.04, [0.22, 0.2, 0.19, 0.17, 0.16][i], m, { bailRx: 1.25 });
    signAt(W, names[i], 'cardboard', 0.36, 0.13, x, H + 0.1, D / 2 - 0.08, { px: 40, back: false, rx: -0.5 });
  });
  // the golden one is chained to the table, for its own good
  p.box('metal', 0.012, 0.012, 0.5, L / 2 - 0.4 + 0.12, H + 0.02, -0.2, { ry: 0.6, color: 0x8a8a86, cast: false });
  // the parasol, a lantern hanging from it, the price policy on its pole
  const ux = -L / 2 + 0.15, uz = -D / 2 - 0.15;
  p.cyl('metal', 0.03, 0.03, 2.35, ux, 0, uz, { seg: 6, color: 0xd8d8d0, col: true });
  p.cone('cloth', 1.75, 0.5, ux, 2.1, uz, { seg: 8, color: 0xe0c050 });
  p.cone('cloth', 1.76, 0.5, ux, 2.095, uz, { seg: 8, color: 0xc84a3a, ry: PI / 8, sx: 0.999 });
  p.box('paint', 0.12, 0.16, 0.12, ux + 0.55, 1.78, uz + 0.35, { color: 0x2a2a28, cast: false });
  p.box('lamp', 0.08, 0.1, 0.08, ux + 0.55, 1.8, uz + 0.35, { cast: false });
  cell.addLight(p.world(ux + 0.55, 1.75, uz + 0.4, new THREE.Vector3()), { color: 0xffc070, intensity: 2.6, distance: 7, flicker: 0.12 });
  signAt(W, 'PREȚURI\nLA VEDERE:\nVORBIM', 'cardboard', 0.5, 0.4, ux, 1.35, uz + 0.05, { px: 40, back: false });
  // the vătaf's chair, behind the table
  p.push(0, 0, -D / 2 - 0.55, 0); P.plasticChair(W, { color: 0x2a6a3a }); p.pop();
}

// A wooden frame hung with pots of every size, ringing a little in the wind.
export function potRack(W) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('wood', 0.14, 2.86, 0.14, s * 1.75, 0, 0, { color: 0x5a4630, col: true });
  p.boxC('wood', 3.8, 0.14, 0.14, 0, 2.43, 0, { color: 0x5a4630 });
  const list = [['fonta', 0.27, 1.05], ['cupru', 0.22, 1.3], ['inox', 0.2, 1.2], ['argint', 0.17, 1.45], ['fonta', 0.3, 0.95], ['cupru', 0.17, 1.5]];
  list.forEach(([m, s, y], i) => {
    const x = -1.4 + i * 0.56;
    const top = pot(W, x, y, 0, s, m);
    p.box('metal', 0.014, 2.36 - top, 0.014, x, top, 0, { color: 0x4a4a48, cast: false });
  });
  signAt(W, 'CEAUNE · CAZANE · TINGIRI', 'hand', 3.36, 0.3, 0, 2.68, 0.115, { px: 44 });    // a board from post to post, over the bar
}

// The scrap heap: what will become pots.
export function scrap(W) {
  const p = W.p;
  p.box('metalRust', 1.7, 0.35, 1.2, 0, 0, 0, { color: 0xa07050, ry: 0.2, tm: 0.8 });
  p.box('metalRust', 1.1, 0.3, 0.8, 0.15, 0.35, 0.1, { color: 0x8a6a50, ry: -0.35, tm: 0.8 });
  for (let i = 0; i < 9; i++) p.box('metal', 0.06, 0.6, 0.2, -0.55 + i * 0.075, 0.33, -0.25, { rz: 0.5, color: 0xd8d4c8, cast: false });   // a radiator
  p.geo('metal', new THREE.TorusGeometry(0.24, 0.045, 5, 12), 0.45, 0.7, 0.15, { rx: PI / 2, color: 0xc0703a });   // copper wire
  p.geo('metal', new THREE.TorusGeometry(0.18, 0.04, 5, 10), 0.35, 0.78, 0.2, { rx: PI / 2 - 0.3, color: 0xb86a38 });
  p.box('paint', 0.62, 0.85, 0.6, -0.95, 0, 0.55, { ry: 0.4, color: 0xe8e6de });                                  // a washing machine
  p.cylC('paint', 0.2, 0.2, 0.02, -0.95 + Math.sin(0.4) * 0.3, 0.5, 0.55 + Math.cos(0.4) * 0.3, { rx: PI / 2, ry: 0.4, color: 0x3a3a3a, seg: 10, cast: false });
  colOBB(W, -0.2, 0.15, 1.3, 0.85, 0, 0.9);
  p.box('wood', 0.05, 1.3, 0.05, 1.1, 0, -0.5, { color: 0x6a5238, cast: false });
  signAt(W, 'CUMPĂRĂM\nFIER · ARAMĂ · ALAMĂ', 'cardboard', 0.75, 0.42, 1.1, 1.25, -0.46, { px: 40 });
}

function armchair(W, color) {
  const p = W.p;
  p.box('cloth', 0.82, 0.42, 0.78, 0, 0, 0, { color });
  p.box('cloth', 0.82, 0.6, 0.2, 0, 0.42, -0.3, { color });
  for (const s of [-1, 1]) p.box('cloth', 0.15, 0.22, 0.74, s * 0.34, 0.42, 0.02, { color });
  p.box('lace', 0.36, 0.01, 0.24, 0, 1.025, -0.3, { color: 0xf2efe6, cast: false });
  colOBB(W, 0, 0, 0.42, 0.4, 0, 0.75);
}

// The big ceaun of the camp, on a tripod over the fire, full of zacuscă.
export function tripodPot(W) {
  const p = W.p;
  const apex = [0, 2.15, 0];
  for (let i = 0; i < 3; i++) { const a = (i / 3) * PI * 2 + 0.4; stick(W, [Math.cos(a) * 1.05, 0, Math.sin(a) * 1.05], apex, 0.045, 'wood', 0x5a4630, 6); }
  const top = pot(W, 0, 0.62, 0, 0.42, 'fonta', { contents: 0xa83c18, seg: 14 });
  p.box('metal', 0.02, 2.12 - top, 0.02, 0, top, 0, { color: 0x2a2a2a, cast: false });
}

// ---------------------------------------------------------------- the camp
export function buildCeaunari(W, veg) {
  const p = W.p, cell = W.cell;
  const at = (x, z, rot, fn) => { p.push(x, W.ground(x, z), z, rot); const r = fn(); p.pop(); return r; };
  // the fire, the tripod, the logs, the vătaf's armchair
  campfire(W, cell, F.x, F.z, { intensity: 8 });
  at(F.x, F.z, 0, () => tripodPot(W));
  at(-143.55, 20.0, PI / 2, () => P.log(W, { l: 2.0 }));
  at(-141.0, 17.45, 0, () => P.log(W, { l: 2.2 }));
  at(-138.9, 22.4, -0.75, () => P.log(W, { l: 1.8 }));
  const [ax, az] = CEAUNARI_SPOTS.armchair;
  at(ax, az, Math.atan2(F.x - ax, F.z - az), () => armchair(W, 0x6a2a3a));
  // the vans and the caravan, side doors towards the fire
  at(-151.5, 15.5, -0.4, () => van(W, { color: 0x9a3a2a, color2: 0x7a3022, awning: 2.3, lit: true, rack: true, flat: [-1, -1], curtain: 0xe0b040 }));
  at(-130.5, 14.5, -2.66, () => van(W, { color: 0xe8dcb8, color2: 0x3a6a9a, awning: 2.2, awningColor: 0x3a8a4a, carpet: 0x3a3a8a, lit: true, rack: true, dish: true, blind: 1 }));
  at(-155.2, 26.5, 0.43, () => van(W, { color: 0x5a7a4a, color2: 0x4a6a3a, blocks: 'all', ply: 1, rust: 12, curtain: 0x9ac0e0 }));
  at(-127.5, 25.6, 2.755, () => caravan(W, { lit: true }));
  // the tents
  at(-141.0, 31.2, PI, () => bellTent(W, { color: 0xbcae8e }));
  at(-148.6, 30.6, 2.52, () => ridgeTent(W, { color: 0x6a6a42 }));
  at(-133.4, 31.4, -2.55, () => ridgeTent(W, { color: 0x4a6a8a, w: 2.3, l: 2.9, h: 1.55 }));
  // the forge, with sparks when Nelu is at the anvil
  const { x: fx, z: fz, rot: fr } = CEAUNARI_SPOTS.forge;
  const fg = at(fx, fz, fr, () => forge(W, cell));
  at(-121.4, 19.6, -PI / 2, () => P.woodpile(W, { w: 2.2, h: 1.2 }));
  // the stall by the road, the pot rack, the sign
  const S = CEAUNARI_SPOTS.stall;
  at(S.x, S.z, S.rot, () => stall(W, cell));
  at(-147.2, 9.4, PI, () => potRack(W));
  at(-143.9, 5.2, PI, () => {
    P.postSign(W, 'CLANUL CEAUNARILOR\nCEAUNE PENTRU ZACUSCĂ\nFONTĂ · ARAMĂ · INOX · ARGINT · AUR', 'hand', 2.3, 0.8, { height: 2.3 });
    p.geo('metal', latheGeo([[0.001, 0], [0.12, 0.02], [0.2, 0.08], [0.22, 0.16], [0.2, 0.2]], 10), 0, 2.32, 0, { color: 0x2a2a2c, rx: PI });   // a ceaun upside down, as a hat
  });
  // the rest of a life on the road
  at(-158.4, 17.6, 0.2, () => {
    P.cart(W, { noShaft: false });
    for (const [x, z, m, s] of [[-0.3, -0.8, 'fonta', 0.22], [0.25, -0.5, 'cupru', 0.2], [-0.2, 0.3, 'fonta', 0.25], [0.3, 0.75, 'inox', 0.18]]) pot(W, x, 0.87, z, s, m, { bailRx: 1.3 });
  });
  at(-151.0, 22.6, 0.45, () => P.laundryLine(W, 5));
  at(-156.4, 9.2, 0.25, () => scrap(W));
  at(-152.6, 8.2, 0, () => P.tireStack(W, 3));
  at(-146.2, 25.4, 0.9, () => P.trough(W));
  at(-127.2, 11.0, 0.3, () => { for (let i = 0; i < 4; i++) p.box('paint', 0.3, 0.42, 0.22, i * 0.34, 0, 0, { color: [0x2a5aa0, 0x3a6ab0, 0xe8e2d0, 0x2a5aa0][i], col: i === 0 }); });   // water cans
  at(-136.6, 25.6, 0.4, () => { P.plasticTable(W); });
  at(-135.8, 26.4, 2.4, () => P.plasticChair(W, { color: 0xf0f0ea }));
  at(-137.6, 25.0, -1.2, () => P.plasticChair(W, { color: 0xc83a2a }));
  // shade: an old walnut, an oak, a birch on the edge of the camp
  veg.tryTree('walnut', -161.5, 31.5, W.ground(-161.5, 31.5), 3, { s: 1.15 });
  veg.tryTree('oak', -120.5, 33.5, W.ground(-120.5, 33.5), 3, { s: 1.0 });
  veg.tryTree('birch', -160.0, 5.0, W.ground(-160, 5), 3, { s: 0.95 });

  // sparks at the anvil while Nelu works; embers off the forge
  const sparks = new Particles(90, { texture: 'glow', additive: true, scale: 1 });
  cell.group.add(sparks.points);
  let st = 0, et = 0;
  cell.updaters.push({
    update(dt) {
      const cam = G.camera.position;
      if ((cam.x - fg.anvil.x) ** 2 + (cam.z - fg.anvil.z) ** 2 < 80 * 80) {
        st -= dt; et -= dt;
        const nelu = G.npcById?.('nelu');
        if (st <= 0) {
          st = 0.85 + Math.random() * 0.3;
          if (nelu && !nelu.hidden && nelu.st?.pose === 'work' && !nelu.talking) {
            for (let i = 0; i < 7; i++) sparks.emit(fg.anvil.x, fg.anvil.y + 0.05, fg.anvil.z, (Math.random() - 0.5) * 2.2, 0.8 + Math.random() * 1.6, (Math.random() - 0.5) * 2.2, { life: 0.45, s0: 0.12, s1: 0.03, alpha: 1, color: [1, 0.75, 0.3], drag: 0.4 });
            const d = Math.hypot(G.player.pos.x - fg.anvil.x, G.player.pos.z - fg.anvil.z);
            if (d < 30 && G.cells.current === cell) G.audio?.play('anvil', Math.min(0.9, 1.6 / Math.max(1, d * 0.5)));
          }
        }
        if (et <= 0) { et = 0.25; sparks.emit(fg.coals.x + (Math.random() - 0.5) * 0.5, fg.coals.y, fg.coals.z + (Math.random() - 0.5) * 0.3, 0, 0.5 + Math.random() * 0.4, 0, { life: 0.8, s0: 0.1, s1: 0.02, alpha: 0.9, color: [1, 0.5, 0.15], drag: 0.6 }); }
      }
      sparks.update(dt, null);
    },
  });
  // the gold one, not for touching
  const goldPos = (() => { p.push(S.x, W.ground(S.x, S.z), S.z, S.rot); const v = p.world(1.3, 1.0, -0.04, new THREE.Vector3()); p.pop(); return v; })();
  addActivator(cell, {
    pos: goldPos, radius: 0.35, verb: 'Admiră Ceaunul de Aur', sub: 'Gold. On a chain. Meșterul Aurel is watching you.',
    onUse: () => {
      const n = (G.flags.goldCeaunLook = (G.flags.goldCeaunLook || 0) + 1);
      const lines = [
        'Meșterul Aurel: "Look with the eyes. Gold is shy; it goes dull if you breathe on it."',
        'Meșterul Aurel: "Zacuscă made in that one tastes like the year you were happiest. Which year was yours? …Then you need the pot."',
        'Meșterul Aurel: "It is on the table so people know we can. It is chained so people know we are not stupid."',
      ];
      G.ui.notify(lines[(n - 1) % lines.length]);
    },
  });
}

// trampled earth round the fire and between the vans, a scorched ring, the forge's black ground
export function paintCeaunari(ctx, rng) {
  const { x, z } = F;
  ctx.fillStyle = 'rgba(122,104,72,0.5)';
  ctx.beginPath(); ctx.ellipse(x, z - 0.5, 15, 10, 0, 0, PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(112,94,64,0.55)';
  ctx.beginPath(); ctx.ellipse(x, z, 7, 5.2, 0.3, 0, PI * 2); ctx.fill();
  ctx.beginPath(); ctx.ellipse(-136, 9, 4.5, 2.4, 0, 0, PI * 2); ctx.fill();
  for (let i = 0; i < 70; i++) {
    const a = rng.range(0, PI * 2), r = Math.sqrt(rng.next()) * 13;
    ctx.fillStyle = `rgba(${96 + rng.int(0, 24)},${82 + rng.int(0, 18)},${56 + rng.int(0, 12)},${rng.range(0.2, 0.45)})`;
    ctx.beginPath(); ctx.ellipse(x + Math.cos(a) * r, z + Math.sin(a) * r * 0.7, rng.range(0.6, 2.2), rng.range(0.4, 1.5), rng.range(0, 3), 0, PI * 2); ctx.fill();
  }
  ctx.fillStyle = 'rgba(38,30,24,0.85)';
  ctx.beginPath(); ctx.arc(x, z, 1.4, 0, PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(46,40,36,0.6)';
  ctx.beginPath(); ctx.ellipse(CEAUNARI_SPOTS.forge.x, CEAUNARI_SPOTS.forge.z, 2.4, 3.2, 0, 0, PI * 2); ctx.fill();
}
