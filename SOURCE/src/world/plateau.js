// THE PLATEAU OF MĂDĂLINA IUGA. Behind the monastery the mountain hides a meadow in a cirque of
// rock, on no map: the Iuga family's since 1921 «by possession», the Order's since 1612 by a
// charter that has hung in a glass case in Mădălina Iuga's salon since 1947. Here the tomatoes of
// the valley grow: in two long glasshouses and in staked rows, round the old manor (conac) where
// she has lived for a hundred and five years. At night her tomatoes guard it — the ones in gold
// chains, with yellow eyes and black teeth (systems/battle.js) — and two men with a handcart take
// the crates down through the old tunnel to the Șapca.
//
// The way in is the old tunnel: an iron gate in a rock face in the slope behind the monastery,
// and its other mouth at the foot of the cirque's eastern wall. Going through it is a short walk
// in the dark (a fade), from one mouth to the other.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt, groundedPost, crate, barrel } from './props.js';
import * as F from './furniture.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addActivator, addContainer } from '../systems/interaction.js';
import { events } from '../engine/events.js';
import { IUGA, IUGA_TUNNEL, iugaOut } from './layout.js';
import { Particles } from '../engine/particles.js';
import { pot } from './ceaunari.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const TOM = 0xd8301c;

// ---------------------------------------------------------------- where things stand
export const CONAC = { x: -369, z: -68, rot: PI / 2, w: 15, d: 10 };          // front (local +z) faces east, to the tunnel
export const GLASSHOUSES = [{ x: -344, z: -84, l: 18, w: 7 }, { x: -344, z: -52, l: 18, w: 7 }];   // long side along x
export const FIELDS = [{ x0: -372, x1: -357, z0: -46, z1: -38 }, { x0: -372, x1: -357, z0: -98, z1: -90 }];
export const CAULDRON_IUGA = { x: -357.5, z: -79.0 };
export const HUT = { x: -341, z: -96, rot: 0 };
export const CRATE_YARD = { x: -331, z: -77 };
// the yard between the glasshouses, where the battle is fought: its middle and its half-sizes
export const ARENA = { x: -344, z: -68, hx: 16, hz: 10 };
// where her tomatoes stand guard at night, and where they come out of the glasshouses
export const GUARDS = [[-344, -77.5], [-344, -58.5], [-334, -68.5], [-355, -64]];
export const GH_DOORS = [[-353.6, -84], [-334.4, -84], [-353.6, -52], [-334.4, -52]];
// the balcony of the conac, where she stands to throw (filled in when the conac is built)
export const BALCONY = { x: -362.9, y: 0, z: -68 };
// her rocking chair, by the door, in front of the conac (filled in when it is built)
export const ROCKER = { x: -362.2, z: -64.6, faceTo: [-340, -68] };

const conacFrame = (lx, lz) => {
  const c = Math.cos(CONAC.rot), s = Math.sin(CONAC.rot);
  return [CONAC.x + lx * c + lz * s, CONAC.z - lx * s + lz * c];
};

// ---------------------------------------------------------------- the old tunnel
// Can the gate behind the monastery be opened? (the inside one always opens)
export function tunnelGateOpen() {
  const F = G.flags;
  if (F.tunnelOpen) return true;
  if (G.inventory?.has('cheieTunel') || G.inventory?.has('inelRosu')) return true;
  const h = G.clock?.hours ?? 12;
  return h >= 0.75 && h < 3.25;              // the handcart goes in and out: the padlock hangs open
}
export async function goThroughTunnel(to) {
  if (G.cells.transitioning || G.mode !== 'play') return;
  const T = IUGA_TUNNEL[to];
  const ui = G.ui;
  G.mode = 'cutscene';
  G.audio?.play('door');
  await ui.fadeOut(0.5);
  ui.showLoading(to === 'west' ? 'Tunelul Vechi — spre Platoul Iugăi' : 'Tunelul Vechi — spre Mănăstire');
  G.player.teleport(T.out.x, G.terrain.getHeight(T.out.x, T.out.z), T.out.z, T.out.yaw);
  G.player.pitch = 0;
  G.clock?.advance(0.15);                    // ten minutes in the dark, uphill, mostly
  await new Promise((r) => setTimeout(r, 900));
  ui.hideLoading();
  G.mode = 'play';
  await ui.fadeIn(0.6);
  G.ui.relock();
  events.emit('tunnel:through', { to });
  if (to === 'west' && !G.discovered.platou) {
    G.discovered.platou = true;
    G.discovered.tunelIuga = true;
    G.ui.questBanner('LOCATION DISCOVERED', 'PLATOUL IUGĂI', ['A meadow in the mountains, on no map.']);
    events.emit('discovered', { id: 'platou' });
  }
}

// A rock face with a stone arch and an iron gate in it. Built in its own frame: the opening faces
// +z, its sill at y = 0. o.open: the gate stands open (drawn ajar).
export function tunnelPortal(W, o = {}) {
  const p = W.p;
  const rk = (x, y, z, s, sx, sy, sz, c = 0x9a948a) => p.sphere('rock', s, x, y, z, { sx, sy, sz, ry: (x * 7 + z) % 6, color: c });
  // the rock: a heap of boulders round and over the arch, the back of it sunk in the slope
  rk(-3.6, 1.6, -1.2, 2.6, 1.2, 1.15, 1.0);
  rk(3.7, 1.4, -1.0, 2.5, 1.25, 1.1, 1.0, 0x8e887e);
  rk(0, 4.6, -1.6, 3.2, 1.35, 0.85, 1.0, 0xa49c90);
  rk(-2.2, 5.4, -3.0, 2.8, 1.1, 1.0, 1.1, 0x857a6c);
  rk(2.6, 5.0, -3.2, 2.7, 1.2, 1.0, 1.1, 0x9a948a);
  rk(0, 2.0, -3.8, 3.4, 1.2, 1.1, 1.0, 0x7a756e);
  // the arch: two jambs of dressed stone, a lintel arch, the keystone with «1947» and an onion
  for (const s of [-1, 1]) p.box('stoneWall', 0.75, 3.0, 0.9, s * 1.75, 0, 0.15, { color: 0xb8b0a0, tm: 1 });
  for (let i = 0; i < 7; i++) {
    const a = PI * (i / 6), r = 1.75;
    p.boxC('stoneWall', 0.62, 0.42, 0.9, Math.cos(a) * r, 3.0 + Math.sin(a) * 1.0, 0.15, { rz: a - PI / 2, color: 0xb8b0a0 });
  }
  p.box('stoneWall', 0.55, 0.5, 0.95, 0, 3.85, 0.15, { color: 0xc8c0b0 });
  signAt(W, '1947', 'stone', 0.5, 0.2, 0, 4.1, 0.64, { px: 40, back: false });
  p.sphere('paint', 0.11, 0, 3.92, 0.62, { sy: 0.9, sz: 0.4, color: 0xc8964a });           // the onion, carved, and painted later by somebody
  // the dark inside
  p.box('paint', 2.9, 3.2, 0.1, 0, 0, -0.35, { color: 0x060504, cast: false });
  p.boxC('paint', 2.9, 0.9, 0.1, 0, 3.4, -0.35, { color: 0x060504, cast: false });
  // the gate: iron bars, a crossbar, a padlock
  const open = !!o.open;
  p.push(-1.4, 0, 0.42, open ? -1.2 : 0);
  for (let i = 0; i < 9; i++) p.box('metal', 0.04, 2.95, 0.04, 0.12 + i * 0.32, 0, 0, { color: 0x2a2826, cast: false });
  for (const y of [0.25, 1.5, 2.75]) p.box('metal', 2.8, 0.06, 0.05, 1.4, y, 0, { color: 0x2a2826, cast: false });
  if (!open) { p.box('metal', 0.12, 0.16, 0.08, 2.6, 1.42, 0.06, { color: 0x6a5a3a, cast: false }); }
  p.pop();
  // the notices
  signAt(W, 'PROPRIETATE PRIVATĂ\nACCES INTERZIS', 'red', 1.1, 0.42, -2.9, 2.0, 1.25, { px: 40, ry: 0.35 });
  // (on a stake in front of the right-hand boulder: nailed to the rock it was inside the rock)
  p.push(2.75, 0, 1.75, -0.35);
  groundedPost(W, 'wood', 0.07, 0.07, 0, -0.07, 1.42, { color: 0x6a5038 });
  signAt(W, 'IUGA — 1921', 'hand', 0.8, 0.26, 0, 1.25, 0, { px: 40 });
  p.pop();
  // the lantern on its hook
  p.box('metal', 0.04, 0.04, 0.4, 1.95, 2.6, 0.75, { color: 0x2a2826, cast: false });
  p.box('metal', 0.18, 0.28, 0.18, 1.95, 2.3, 0.95, { color: 0x3a3632, cast: false });
  p.sphere('lamp', 0.07, 1.95, 2.44, 0.95, { color: 0xffd890, cast: false });
}

function portalAt(W, which) {
  const T = IUGA_TUNNEL[which];
  const p = W.p;
  const y = W.ground(T.x, T.z);
  // the opening faces out of the mountain: east behind the monastery, west into the cirque
  p.push(T.x, y - 0.1, T.z, T.face);
  tunnelPortal(W, { open: which === 'west' });
  p.pop();
  W.cell.addLight(V(T.x + Math.sin(T.face) * 1.2, y + 2.3, T.z + Math.cos(T.face) * 1.2), { color: 0xffc070, intensity: 2.5, distance: 7 });
  // the rock stops you; the gate is the only way
  const c = Math.cos(T.face), s = Math.sin(T.face);
  const wp = (lx, lz) => [T.x + lx * c + lz * s, T.z - lx * s + lz * c];
  for (const [lx, lz, r] of [[-3.6, -1.2, 2.6], [3.7, -1.0, 2.6], [0, -3.8, 3.6], [-2.4, -3.2, 2.6], [2.6, -3.2, 2.6]]) { const [x, z] = wp(lx, lz); W.cell.col.addCircle(x, z, r, y - 2, y + 7); }
  const [gx, gz] = wp(0, 0.2);
  W.cell.col.addOBB(gx, gz, 1.5, 0.3, T.face, y - 1, y + 3.5);
  const [ax, az] = wp(0, 1.0);
  addActivator(W.cell, {
    pos: V(ax, y + 1.4, az), radius: 0.9, priority: 0.6,
    verb: which === 'east' ? 'Intră în tunel' : 'Ieși prin tunel',
    sub: () => (which === 'east' ? (tunnelGateOpen() ? 'Tunelul Vechi — deschis' : 'Tunelul Vechi — încuiat') : 'Tunelul Vechi — spre Mănăstire'),
    onUse() {
      if (which === 'east' && !tunnelGateOpen()) {
        G.audio?.play('locked');
        G.flags.sawTunnelGate = true;
        events.emit('tunnel:locked', {});
        G.ui.notify('A gate of iron bars, padlocked, in a rock face that has no business being here. Beyond it, the dark, and a smell of tomato leaves. Fresh handcart tracks go in under it.');
        return;
      }
      goThroughTunnel(which === 'east' ? 'west' : 'east');
    },
  });
}


// ---------------------------------------------------------------- the conac
export function conacBody(W) {
  const p = W.p;
  const { w, d } = CONAC;
  const info = P.house(W, { w, d, h: 3.0, floors: 2, wall: 0xf0e2c4, band: 0xa8301c, plinth: 0x6a5e50, roof: 'tiles', roofColor: 0x8a3a24, roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 4, back: 3, left: 2, right: 2 }, lit: 0.7, frame: 0x2f5a2a, shutters: true, chimney: true, doorColor: 0x4a2a1a,
    skipWindow: (side, f, x) => side === 'front' && f === 1 && Math.abs(x) < 2.2 });
  p.push(0, 0, d / 2, 0);
  const fy = 0.5 + 3.0;
  // the balcony over the door, from which she addresses her tomatoes: a slab on corbels, a
  // balustrade of turned columns all round, and the French door behind it
  p.box('paint', 1.5, 2.36, 0.08, 0, fy, 0.0, { color: 0x2f5a2a, cast: false });
  for (const s of [-1, 1]) p.quad('window', 0.58, 1.6, s * 0.33, fy + 0.95 + 0.8, 0.05, { cast: false });
  p.box('stoneWall', 4.2, 0.16, 1.6, 0, fy - 0.12, 0.8, { color: 0xd8d0bc });
  p.box('stoneWall', 4.3, 0.06, 1.66, 0, fy + 0.04, 0.8, { color: 0xc8c0aa, cast: false });
  for (const s of [-1, 1]) {
    p.box('stoneWall', 0.3, 0.32, 1.4, s * 1.8, fy - 0.44, 0.7, { color: 0xd8d0bc });
    p.box('stoneWall', 0.16, 0.1, 1.58, s * 2.02, fy + 0.86, 0.8, { color: 0xe0d8c4 });
    for (let i = 0; i < 5; i++) p.cyl('stoneWall', 0.045, 0.06, 0.8, s * 2.02, fy + 0.06, 0.15 + i * 0.32, { color: 0xe8e0cc, seg: 6, cast: false });
  }
  p.box('stoneWall', 4.2, 0.1, 0.14, 0, fy + 0.86, 1.56, { color: 0xe0d8c4 });
  for (let i = 0; i < 11; i++) p.cyl('stoneWall', 0.045, 0.06, 0.8, -1.9 + i * 0.38, fy + 0.06, 1.56, { color: 0xe8e0cc, seg: 6, cast: false });
  // a red and gold cloth hung over the front of the balcony, with a tomato
  p.box('cloth', 2.2, 0.75, 0.02, 0, fy - 0.62, 1.64, { color: 0xa8201a, cast: false });
  p.box('cloth', 2.2, 0.06, 0.025, 0, fy - 0.64, 1.645, { color: 0xe8c040, cast: false });
  p.sphere('paint', 0.18, 0, fy - 0.25, 1.66, { sy: 0.85, sz: 0.3, color: 0xe8341e });
  // the porch over the door: two columns and a little pediment
  for (const s of [-1, 1]) p.cyl('stoneWall', 0.13, 0.15, 2.9, s * 1.25, 0.5, 1.15, { color: 0xe8e0cc, seg: 8, col: true });
  p.box('stoneWall', 3.0, 0.2, 1.5, 0, 3.35, 0.8, { color: 0xd8d0bc });
  // the plaque by the door
  signAt(W, 'CONACUL IUGA\n1921', 'plaque', 0.9, 0.45, -1.9, 1.7, 0.06, { px: 40, back: false });
  p.pop();
  return info.door;
}

// ---------------------------------------------------------------- the glasshouses and the fields
function glasshouse(W, G0) {
  const p = W.p;
  const y = W.groundMin(G0.x, G0.z, 0, G0.l, G0.w);
  p.push(G0.x, y, G0.z, 0);
  const L = G0.l, Wd = G0.w, h = 2.4, rh = 1.4;
  // a low brick base, a frame of white-painted iron, glass on the sides and the pitched roof
  p.box('brick', L, 0.5, Wd, 0, 0, 0, { color: 0xb87a5a, tm: 1.2 });
  for (const s of [-1, 1]) {
    p.box('glass', L, h - 0.5, 0.03, 0, 0.5, s * Wd / 2, { color: 0xe8f4ee, cast: false });
    p.boxC('glass', L, 0.03, Math.hypot(Wd / 2, rh), 0, h + rh / 2, s * Wd / 4, { rx: -s * Math.atan2(rh, Wd / 2), color: 0xe8f4ee, cast: false });
  }
  for (const s of [-1, 1]) {
    p.box('glass', 0.03, h - 0.5, Wd, s * L / 2, 0.5, 0, { color: 0xe8f4ee, cast: false });
    p.geo('glass', new THREE.ShapeGeometry(new THREE.Shape([new THREE.Vector2(-Wd / 2, 0), new THREE.Vector2(Wd / 2, 0), new THREE.Vector2(0, rh)])), s * L / 2, h, 0, { ry: PI / 2, color: 0xe8f4ee, cast: false });
  }
  // the frame
  for (let i = 0; i <= 6; i++) {
    const x = -L / 2 + (L / 6) * i;
    for (const s of [-1, 1]) {
      p.box('metal', 0.06, h, 0.06, x, 0, s * Wd / 2, { color: 0xf2f2ec, cast: false });
      p.boxC('metal', 0.06, 0.06, Math.hypot(Wd / 2, rh), x, h + rh / 2, s * Wd / 4, { rx: -s * Math.atan2(rh, Wd / 2), color: 0xf2f2ec, cast: false });
    }
  }
  p.box('metal', L, 0.07, 0.07, 0, h + rh - 0.04, 0, { color: 0xf2f2ec, cast: false });
  // the doors at both ends (a dark gap in the glass)
  for (const s of [-1, 1]) p.box('paint', 0.04, 2.0, 1.1, s * (L / 2 + 0.02), 0.0, 0, { color: 0x3a4a3a, cast: false });
  // inside: four rows of tomato plants on canes, red all over
  for (let r = 0; r < 4; r++) {
    const z = -Wd / 2 + 1.0 + r * ((Wd - 2) / 3);
    p.box('soil', L - 1.2, 0.18, 0.8, 0, 0.5, z, { color: 0x5a3a24, cast: false });
    for (let i = 0; i < 12; i++) {
      const x = -L / 2 + 1.0 + i * ((L - 2) / 11);
      p.cyl('wood', 0.015, 0.015, 1.7, x, 0.68, z, { seg: 3, color: 0x9a8058, cast: false });
      p.sphere('leaves', 0.28, x, 1.25, z, { sx: 0.9, sy: 1.5, sz: 0.9, color: 0x4a7a2a, cast: false });
      for (let k = 0; k < 4; k++) p.sphere('paint', 0.06, x + Math.cos(i + k * 1.7) * 0.2, 0.95 + k * 0.17, z + Math.sin(i * 2 + k) * 0.2, { color: k === 3 ? 0x6a9a3a : TOM, cast: false });
    }
  }
  p.pop();
  // the glass stops you; the doors at the ends let the tomatoes out (they walk through the frame)
  W.cell.col.addOBB(G0.x, G0.z, L / 2, Wd / 2, 0, y, y + h + rh);
}

function fieldRows(W, Fd) {
  const p = W.p;
  for (let z = Fd.z0 + 0.6; z <= Fd.z1 - 0.4; z += 1.6) {
    for (let x = Fd.x0 + 0.5; x <= Fd.x1 - 0.4; x += 0.9) {
      const y = W.ground(x, z);
      p.push(x, y, z, (x * 13 + z * 7) % 1);
      p.cyl('wood', 0.014, 0.014, 1.35, 0, 0, 0, { seg: 3, color: 0x9a8058, cast: false });
      p.sphere('leaves', 0.24, 0, 0.75, 0, { sx: 0.9, sy: 1.4, sz: 0.9, color: 0x4a7a2a, cast: false });
      for (let k = 0; k < 3; k++) p.sphere('paint', 0.055, Math.cos(k * 2.1 + x) * 0.18, 0.5 + k * 0.18, Math.sin(k * 2.1 + z) * 0.18, { color: TOM, cast: false });
      p.pop();
    }
    // the wire the plants are tied to, the length of the row
    const y0 = W.ground(Fd.x0, z), y1 = W.ground(Fd.x1, z);
    p.boxC('metal', Fd.x1 - Fd.x0, 0.01, 0.01, (Fd.x0 + Fd.x1) / 2, (y0 + y1) / 2 + 1.25, z, { color: 0x6a6a68, cast: false });
  }
}

// ---------------------------------------------------------------- the bulion cauldron
function bulionCauldron(W) {
  const p = W.p;
  const { x, z } = CAULDRON_IUGA;
  const y = W.ground(x, z);
  p.push(x, y, z, 0);
  // the hearth: a ring of stones, the fire, an iron tripod, a copper cauldron of bulion
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; p.sphere('rock', 0.28, Math.cos(a) * 1.15, 0.15, Math.sin(a) * 1.15, { sy: 0.6, color: 0x8a847a }); }
  for (let i = 0; i < 3; i++) { const a = i / 3 * PI * 2 + 0.3; p.boxC('metal', 0.06, 2.0, 0.06, Math.cos(a) * 0.8, 1.0, Math.sin(a) * 0.8, { rz: Math.cos(a) * 0.35, rx: -Math.sin(a) * 0.35, color: 0x2a2826 }); }
  pot(W, 0, 0.55, 0, 0.62, 'cupru', { contents: 0xa81a10 });
  for (let i = 0; i < 5; i++) p.cylC('bark', 0.07, 0.08, 1.1, Math.cos(i * 1.3) * 0.25, 0.18, Math.sin(i * 1.3) * 0.25, { rz: PI / 2, ry: i * 1.3, seg: 6, color: 0xffffff });
  p.box('wood', 0.06, 1.6, 0.06, 0.6, 0.9, 0.2, { rz: -0.5, color: 0x7a5a38, cast: false });                      // the paddle
  p.pop();
  W.cell.col.addCircle(x, z, 1.35, y, y + 1.6);
  // the warning, on a stake by the hearth
  p.push(x + 1.4, W.ground(x + 1.4, z - 1.0), z - 1.0, PI / 2 + 0.6);
  groundedPost(W, 'wood', 0.06, 0.06, 0, -0.07, 1.22, { color: 0x6a5038 });
  signAt(W, 'BULION\nNU ATINGEȚI', 'handRed', 0.6, 0.3, 0, 1.08, 0, { px: 36 });
  p.pop();
  // fire and steam
  const glow = new Particles(140, { texture: 'glow', additive: true, scale: 1 });
  const steam = new Particles(120, { texture: 'puff', scale: 1 });
  glow.points.frustumCulled = false; steam.points.frustumCulled = false;
  W.cell.group.add(glow.points, steam.points);
  W.cell.addLight(V(x, y + 0.6, z), { color: 0xff8a3a, intensity: 4, distance: 10 });
  let t = 0;
  W.cell.updaters.push({
    update(dt) {
      if (G.player.pos.distanceToSquared(V(x, G.player.pos.y, z)) > 120 * 120) return;
      t -= dt;
      if (t <= 0) {
        t = 0.06;
        glow.emit(x + (Math.random() - 0.5) * 0.6, y + 0.35, z + (Math.random() - 0.5) * 0.6, 0, 0.6 + Math.random() * 0.5, 0, { life: 0.6, s0: 0.35, s1: 0.1, alpha: 0.8, color: [1, 0.5 + Math.random() * 0.2, 0.15] });
        if (Math.random() < 0.4) steam.emit(x + (Math.random() - 0.5) * 0.5, y + 1.3, z + (Math.random() - 0.5) * 0.5, 0.1, 0.5, 0.05, { life: 3.5, s0: 0.5, s1: 1.8, alpha: 0.25, color: [0.95, 0.85, 0.82], drag: 0.2 });
      }
      glow.update(dt); steam.update(dt);
    },
  });
}

// ---------------------------------------------------------------- the whole plateau
export function buildPlateau(W, veg) {
  registerConacInterior();
  const p = W.p;
  portalAt(W, 'east');
  portalAt(W, 'west');
  // the conac
  p.push(CONAC.x, W.groundMin(CONAC.x, CONAC.z, CONAC.rot, CONAC.w, CONAC.d), CONAC.z, CONAC.rot);
  const base = p.world(0, 0, 0).y;
  const door = conacBody(W);
  p.pop();
  BALCONY.y = base + 0.5 + 3.0 + 0.04;
  [BALCONY.x, BALCONY.z] = conacFrame(0, CONAC.d / 2 + 0.75);
  W.doors.push({ lot: 'conac', pos: door.pos, spawn: door.spawn, yawIn: door.yawIn, interior: 'conac_iuga', owner: 'iuga', name: 'Conacul Iuga',
    lockFn: Object.assign(() => { const h = G.clock?.hours ?? 12; return !G.flags.tunnelOpen && !G.inventory?.has('inelRosu') && (h < 7 || h >= 21); }, { msg: 'Locked. A brass knocker in the shape of a tomato. Inside, a clock strikes, and somebody very old says, quite clearly: «Not at this hour.»' }) });
  // her rocking chair, on the flagstones by the door
  const ry = W.ground(ROCKER.x, ROCKER.z);
  p.push(ROCKER.x, ry, ROCKER.z, PI / 2);
  p.box('wood', 0.62, 0.06, 0.56, 0, 0.42, 0, { color: 0x5a2a1a });
  p.box('wood', 0.62, 0.8, 0.06, 0, 0.45, -0.27, { rx: -0.15, color: 0x5a2a1a });
  for (const s of [-1, 1]) p.boxC('wood', 0.05, 0.06, 0.95, s * 0.3, 0.06, 0, { color: 0x4a2414 });
  for (const s of [-1, 1]) p.box('wood', 0.05, 0.28, 0.5, s * 0.31, 0.62, 0, { color: 0x4a2414, cast: false });
  p.box('cloth', 0.5, 0.04, 0.5, 0, 0.48, 0.02, { color: 0xa8201a, cast: false });
  p.pop();
  // flagstones in front of the conac
  { const [fx, fz] = conacFrame(0, CONAC.d / 2 + 2.2); p.push(fx, W.ground(fx, fz), fz, CONAC.rot); p.box('stoneWall', 8, 0.08, 3.4, 0, -0.04, 0, { color: 0xb8b0a0, cast: false }); p.pop(); }
  // the glasshouses, the fields, the cauldron
  for (const G0 of GLASSHOUSES) glasshouse(W, G0);
  for (const Fd of FIELDS) fieldRows(W, Fd);
  bulionCauldron(W);
  // the crates waiting for the night, by the tunnel
  for (let i = 0; i < 10; i++) {
    const x = CRATE_YARD.x + (i % 3) * 0.75 - 0.75, z = CRATE_YARD.z + Math.floor(i / 3) * 0.75 - 1;
    const y = W.ground(x, z) + (i >= 9 ? 0.42 : 0);
    p.push(x, y, z, (i % 2) * 0.1);
    crate(W, { s: 0.58, color: 0xb8925a, col: i < 9 });
    for (let k = 0; k < 4; k++) p.sphere('paint', 0.08, -0.13 + (k % 2) * 0.26, 0.44, -0.13 + Math.floor(k / 2) * 0.26, { color: TOM, cast: false });
    p.pop();
  }
  signAt(W, 'IUGA — PLATOU — 1921', 'hand', 0.9, 0.24, CRATE_YARD.x, W.ground(CRATE_YARD.x, CRATE_YARD.z) + 0.25, CRATE_YARD.z + 1.33, { px: 36, back: false });
  // the workers' hut
  p.push(HUT.x, W.groundMin(HUT.x, HUT.z, HUT.rot, 5, 4), HUT.z, HUT.rot);
  P.shed(W, { w: 5, d: 4, h: 2.4, color: 0x8a6c4c, roof: 'tin', roofColor: 0x7a5a4a });
  signAt(W, 'GOGONEA & PĂTLĂGEL\nMUNCITORI', 'hand', 1.1, 0.4, 0, 1.95, 2.06, { px: 36, back: false });
  p.pop();
  // the well
  { const x = -359, z = -52.5, y = W.ground(x, z); p.push(x, y, z, 0); p.cyl('stoneWall', 0.75, 0.8, 0.85, 0, 0, 0, { color: 0xa8a090, col: true }); for (const s of [-1, 1]) p.box('wood', 0.1, 1.9, 0.1, s * 0.7, 0.8, 0, { color: 0x6a4a30 }); p.boxC('wood', 1.6, 0.1, 0.1, 0, 2.62, 0, { color: 0x6a4a30 }); p.box('tin', 1.9, 0.06, 1.2, 0, 2.75, 0, { rx: 0.1, color: 0x8a3a24 }); p.pop(); }
  // lanterns along the path, lit at night
  for (const x of [-333, -341, -349]) {
    for (const s of [-1, 1]) {
      const z = -68 + s * 2.4, y = W.ground(x, z);
      p.push(x, y, z, 0);
      groundedPost(W, 'wood', 0.1, 0.1, 0, 0, 2.2, { color: 0x5a3a20 });
      p.box('metal', 0.2, 0.3, 0.2, 0, 2.2, 0, { color: 0x2a2826, cast: false });
      p.sphere('lamp', 0.08, 0, 2.35, 0, { color: 0xffd890, cast: false });
      p.pop();
      W.cell.col.addCircle(x, z, 0.08, y, y + 2.5);
      W.cell.addLight(V(x, y + 2.3, z), { color: 0xffb860, intensity: 2, distance: 8 });
    }
  }
  // trees: walnuts behind the conac, plums by the hut, spruces on the slopes
  if (veg) {
    for (const [x, z] of [[-381, -76], [-380, -60], [-377, -88], [-378, -48]]) veg.tree('walnut', x, z, W.ground(x, z), { s: 1.05 });
    for (const [x, z] of [[-334, -93], [-347, -98], [-336, -40]]) veg.tree('plum', x, z, W.ground(x, z), { s: 0.9 });
    // grass and flowers on the open ground
    const rng = W.rng;
    for (let i = 0; i < 900; i++) {
      const x = IUGA.x + (rng.next() * 2 - 1) * IUGA.rx, z = IUGA.z + (rng.next() * 2 - 1) * IUGA.rz;
      if (iugaOut(x, z) > -1) continue;
      if (Math.abs(z + 68) < 2.2 && x > -362) continue;                                   // the path
      if (FIELDS.some((Fd) => x > Fd.x0 - 0.5 && x < Fd.x1 + 0.5 && z > Fd.z0 - 0.5 && z < Fd.z1 + 0.5)) continue;
      const list = W.cell.col.query(x - 0.3, z - 0.3, x + 0.3, z + 0.3);
      if (list.some((s) => W.cell.col.overlaps(s, x, z, 0.3))) continue;
      veg.grass(x, z, W.ground(x, z), { flowers: rng.chance(0.12) });
    }
    // and a ring of spruces up the slopes of the cirque
    for (let i = 0; i < 120; i++) {
      const a = rng.next() * PI * 2, k = 1.05 + rng.next() * 0.45;
      const x = IUGA.x + Math.cos(a) * IUGA.rx * k, z = IUGA.z + Math.sin(a) * IUGA.rz * k;
      if (Math.hypot(x - IUGA_TUNNEL.west.x, z - IUGA_TUNNEL.west.z) < 9) continue;
      if (W.terrain.slopeAt(x, z) > 1.6) continue;
      veg.tryTree(rng.chance(0.7) ? 'spruce' : 'pine', x, z, W.ground(x, z), 4, { col: false, s: rng.range(0.9, 1.3) });
    }
  }
}

// the ground: fields of red earth, the gravel path and the yard, the flagstones
export function paintPlateau(ctx) {
  ctx.fillStyle = 'rgba(106,72,44,0.92)';
  for (const Fd of FIELDS) ctx.fillRect(Fd.x0 - 0.6, Fd.z0 - 0.6, Fd.x1 - Fd.x0 + 1.2, Fd.z1 - Fd.z0 + 1.2);
  ctx.fillStyle = 'rgba(80,52,30,0.9)';
  for (const Fd of FIELDS) for (let z = Fd.z0 + 0.6; z <= Fd.z1 - 0.4; z += 1.6) ctx.fillRect(Fd.x0, z - 0.35, Fd.x1 - Fd.x0, 0.7);
  ctx.fillStyle = 'rgba(150,136,112,0.85)';
  ctx.fillRect(-362, -70.2, 37, 4.4);                                 // the path from the tunnel to the conac
  ctx.fillStyle = 'rgba(138,124,100,0.55)';
  ctx.beginPath(); ctx.ellipse(-344, -68, 15, 9, 0, 0, PI * 2); ctx.fill();            // the trodden yard
  ctx.fillStyle = 'rgba(120,96,70,0.7)';
  for (const G0 of GLASSHOUSES) ctx.fillRect(G0.x - G0.l / 2 - 1, G0.z - G0.w / 2 - 1, G0.l + 2, G0.w + 2);
  ctx.beginPath(); ctx.arc(CAULDRON_IUGA.x, CAULDRON_IUGA.z, 2.4, 0, PI * 2); ctx.fill();
}

// ---------------------------------------------------------------- inside the conac
let registered = false;
function registerConacInterior() {
  if (registered || !G.cells) return;
  registered = true;
  G.cells.register(mkCell('conac_iuga', 'Conacul Iuga', { owner: 'iuga', env: { ambient: 0xd8b898, ground: 0x3a2018, intensity: 1.05, fog: 0x0e0806, fogDensity: 0.014 }, ambience: 'interior', music: 'tower' }, (W, cell) => {
    const p = W.p;
    // the salon (west) and her bedroom (east), a wall with a doorway between them
    room(W, { x0: -6, z0: -4.5, x1: 6, z1: 4.5, h: 3.4, wall: 'wallRoller', wallColor: 0xe8d4b4, floor: 'floorBoards', floorColor: 0x9a6a48, ceilColor: 0xf4ead8 });
    p.box('wallRoller', 0.2, 3.4, 3.7, 2.1, 0, -2.65, { color: 0xe8d4b4, tm: 2.2, col: true });
    p.box('wallRoller', 0.2, 3.4, 3.7, 2.1, 0, 2.65, { color: 0xe8d4b4, tm: 2.2, col: true });
    p.box('wallRoller', 0.2, 1.25, 1.6, 2.1, 2.15, 0, { color: 0xe8d4b4, cast: false });
    exitDoor(W, cell, -2.0, 4.6, PI, 'Platoul Iugăi');
    for (const x of [-4.4, 0.2, 4.2]) winIn(W, x, 4.49, PI, { curtain: true });
    winIn(W, -5.99, 0, PI / 2, { curtain: true });
    winIn(W, 5.99, -1.5, -PI / 2, { curtain: true });
    // the salon: carpet, sofa, two armchairs, a round table with a red cloth, the piano
    p.push(-2.2, 0, -0.5, 0); F.rug(W, 3.6, 2.8, { color: 0xa8301c }); p.pop();
    p.push(-2.2, 0, -3.6, 0); F.sofa(W); p.pop();
    for (const [x, z, r] of [[-4.6, -1.0, PI / 2], [0.2, -1.0, -PI / 2]]) { p.push(x, 0, z, r); F.chair(W, { color: 0x7a1a14 }); p.pop(); }
    p.push(-2.2, 0, -1.0, 0);
    p.cyl('wood', 0.6, 0.6, 0.06, 0, 0.72, 0, { seg: 14, color: 0x5a2a14, col: true });
    p.cyl('wood', 0.07, 0.12, 0.72, 0, 0, 0, { seg: 8, color: 0x4a2414 });
    p.cyl('cloth', 0.66, 0.7, 0.3, 0, 0.5, 0, { seg: 14, color: 0xa8201a, open: true, cast: false });
    p.pop();
    p.push(-5.4, 0, 2.6, PI / 2);
    p.box('wood', 1.5, 1.0, 0.6, 0, 0, 0, { color: 0x1a1210, col: true });                  // the piano
    p.box('paint', 1.3, 0.05, 0.2, 0, 0.78, 0.35, { color: 0xf2f0ea, cast: false });
    p.box('wood', 1.5, 0.7, 0.08, 0, 1.0, -0.26, { color: 0x1a1210 });
    p.pop();
    // the tomato chandelier: red globes on brass arms
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.sphere('lamp', 0.1, -2.2 + Math.cos(a) * 0.45, 2.6, -1.0 + Math.sin(a) * 0.45, { color: 0xff6a4a, cast: false }); }
    p.cyl('gold', 0.02, 0.02, 0.6, -2.2, 2.8, -1.0, { seg: 5, color: 0xc8a040, cast: false });
    W.cell.addLight(W.p.world(-2.2, 2.4, -1.0, new THREE.Vector3()), { color: 0xffb090, intensity: 9, distance: 10 });
    // the portraits on the north wall: herself in 1947, the three Pătlăgeni, the boy on her knee
    const portrait = (x, label, face, coat, w = 0.7, hgt = 0.9) => {
      p.push(x, 0, -4.48, 0);
      p.box('gold', w + 0.12, hgt + 0.12, 0.04, 0, 1.45, 0.02, { color: 0xc8a040, cast: false });
      p.box('paint', w, hgt, 0.045, 0, 1.51, 0.025, { color: 0x3a2a20, cast: false });
      p.sphere('paint', 0.13, 0, 1.51 + hgt * 0.62, 0.06, { sx: 0.9, sy: 1.1, sz: 0.3, color: face, cast: false });
      p.box('paint', w * 0.7, hgt * 0.45, 0.04, 0, 1.51 + hgt * 0.05, 0.06, { color: coat, cast: false });
      signAt(W, label, 'plaque', w + 0.1, 0.12, 0, 1.28, 0.06, { px: 36, back: false });
      p.pop();
    };
    portrait(-4.8, 'M. IUGA — 1947', 0xe8c0a0, 0xc8201a, 0.8, 1.05);
    portrait(-3.4, 'GRIGORE PĂTLĂGEANU', 0xd8a688, 0x2a2a30);
    portrait(-2.2, 'ION PĂTLĂGEANU', 0xd8a688, 0x3a3a42);
    portrait(-1.0, 'PRIMARUL (1964)', 0xe2b496, 0x5a7aa8, 0.6, 0.75);
    // the glass case with the hrisov, on its pedestal
    p.push(0.9, 0, 1.6, 0);
    p.cyl('wood', 0.25, 0.3, 0.95, 0, 0, 0, { seg: 8, color: 0x4a2414, col: true });
    p.box('glass', 0.62, 0.32, 0.46, 0, 0.95, 0, { color: 0xddeeff, cast: false });
    p.box('gold', 0.66, 0.04, 0.5, 0, 1.27, 0, { color: 0xc8a040, cast: false });
    p.pop();
    spawnItem(cell, 'hrisov', 0.9, 0.97, 1.6, { uid: 'conac:hrisov', owner: 'iuga', rot: 0.2 });
    // the secretaire with her letters
    p.push(-5.7, 0, -1.6, PI / 2); F.desk(W, { papers: true }); p.pop();
    addActivator(cell, {
      pos: V(-5.4, 1.0, -1.6), radius: 0.5, verb: 'Citește scrisorile', sub: 'Secretaire',
      onUse() {
        G.flags.readIugaLetters = true;
        G.ui.notify('Letters, in a beautiful old hand, to «Rodica, my godchild»: the prices of bulion; «the Boiling, as every year»; «the Liga: Lili tells us everything, pay her»; «Todor: Feri will see to it, after the rally, if he is still standing». And one to the Prefect in Cucuieții din Deal, never sent: «…the valley is quiet, the Pătlăgeni are loyal, the tomatoes are ripe.»');
        events.emit('iuga:letters', {});
      },
    });
    // the gramophone
    p.push(1.4, 0, -3.9, 0); p.box('wood', 0.5, 0.75, 0.4, 0, 0, 0, { color: 0x4a2414, col: true }); p.box('wood', 0.4, 0.12, 0.36, 0, 0.75, 0, { color: 0x5a2a14 }); p.cone('gold', 0.28, 0.5, 0.1, 0.95, -0.05, { rx: -1.0, seg: 10, color: 0xc8a040 }); p.pop();
    // the bedroom: the old bed with its posts, the wardrobe, the icon with a tomato in front of it
    p.push(4.6, 0, -3.0, 0); F.bed(W); for (const sx of [-0.55, 0.55]) for (const sz of [-1.0, 1.0]) p.cyl('wood', 0.04, 0.04, 2.1, sx, 0, sz, { seg: 6, color: 0x4a2414, cast: false }); p.box('cloth', 1.3, 0.04, 2.1, 0, 2.1, 0, { color: 0xa8201a, cast: false }); p.pop();
    p.push(5.6, 0, 1.8, -PI / 2); F.wardrobe(W); p.pop();
    p.push(3.0, 0, 3.9, PI); F.iconCorner(W); p.pop();
    p.sphere('paint', 0.07, 3.0, 1.6, 3.7, { color: TOM, cast: false });
    addContainer(cell, { id: 'conac:chest', name: 'Lada de Zestre (1939)', ro: 'Lada de Zestre', pos: V(3.2, 0.4, -3.8), radius: 0.55, owner: 'iuga', contents: [['goldCoin', 2], ['lantAur', 1], ['vinRosii', 1]] });
    p.push(3.2, 0, -3.8, 0); p.box('wood', 1.0, 0.55, 0.5, 0, 0, 0, { color: 0x7a3a1a, col: true }); p.box('paint', 1.02, 0.05, 0.52, 0, 0.5, 0, { color: 0x2f5a2a }); p.pop();
    F.ceilingBulb(W, 4.2, 3.4, 0, { shade: 0xa8201a, intensity: 5 });
    cell.spawns.salon = { x: -2.2, z: 2.6, yaw: 0 };
  }));
}

// ---------------------------------------------------------------- for the exporter (tools/export)
export const PLATEAU_EXPORTS = {
  buildings: [
    ['conac_iuga', (W) => conacBody(W), 'Conacul Iuga, the manor of Mădălina Iuga on her plateau: two storeys, cream walls with a red band, green shutters, a hipped tile roof, the porch on two columns and over it the balcony with its balustrade and the red cloth with the tomato (front faces +Z; its inside is interiors/conac_iuga.glb)'],
    ['glasshouse_iuga', (W) => glasshouse(W, { x: 0, z: 0, l: 18, w: 7 }), 'One of the two glasshouses of the plateau: a brick base, a white iron frame, glass, and four rows of staked tomato plants inside'],
  ],
  props: [
    ['tunnel_gate_iuga', (W) => tunnelPortal(W), 'A mouth of the old tunnel to the plateau: boulders, a dressed-stone arch with «1947» and a carved onion on the keystone, an iron gate with a padlock, the notices and a lantern (the opening faces +Z)'],
  ],
};
void barrel;
