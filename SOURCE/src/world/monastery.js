// Mănăstirea Sfântului Borcan: the Order of the Sacred Borcan on its hill.
// White walls, a shingled church, the Archive (damp) and the Refectory (dry).
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { addLoadDoor, addActivator } from '../systems/interaction.js';
import { RNG } from '../engine/rng.js';
import { gableGeo } from '../engine/geometry.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const MON = { cx: -215, cz: -68, x0: -238, x1: -194, z0: -90, z1: -46, gateZ: -55.5 };
// Chiliile: the long house of the monks' cells, against the west wall behind the church and
// north of it, its door to the courtyard; the way round the back of the church stays open.
export const CHILII = { x: -234.75, z: -81.2, rot: PI / 2, w: 15.6, d: 5.2 };

function wallRun(W, ax, az, bx, bz, gaps = []) {
  // a white monastery wall with a little shingle roof on top
  const p = W.p;
  const len = Math.hypot(bx - ax, bz - az);
  const rot = Math.atan2(-(bz - az), bx - ax);
  const H = 4.2, T = 0.8;
  let segs = [[0, len]];
  for (const [g0, g1] of gaps) {
    const out = [];
    for (const [a, b] of segs) {
      if (g1 <= a || g0 >= b) { out.push([a, b]); continue; }
      if (g0 > a) out.push([a, g0]);
      if (g1 < b) out.push([g1, b]);
    }
    segs = out;
  }
  const dx = (bx - ax) / len, dz = (bz - az) / len;
  for (const [a, b] of segs) {
    const m = (a + b) / 2, L = b - a;
    const x = ax + dx * m, z = az + dz * m;
    const y = W.groundMin(x, z, rot, L, T) - 0.4;
    p.push(x, y, z, rot);
    p.box('plaster', L, H + 0.4, T, 0, 0, 0, { color: 0xf2efe6, tm: 3 });
    p.box('stoneWall', L + 0.02, 0.6, T + 0.06, 0, 0, 0, { color: 0xa8a296, tm: 1.4, cast: false });
    p.boxC('wood', L + 0.3, 0.12, T + 0.9, 0, H + 0.5, 0, { color: 0x5a4030, rx: 0.0 });
    p.pop();
    W.cell.col.addOBB(x, z, L / 2, T / 2, rot, y, y + H + 0.6);
  }
}

function church(W, cell) {
  const p = W.p;
  const x = -222, z = -69;
  const y = W.groundMin(x, z, 0, 16, 9);
  p.push(x, y, z, 0);
  // nave along x; entrance at the west, altar (apse) at the east
  p.box('stoneWall', 15.4, 0.6, 8.4, 0, -0.3, 0, { color: 0xa8a296, tm: 1.4 });
  p.box('plaster', 15, 7, 8, 0, 0.3, 0, { color: 0xf4f0e6, tm: 3 });
  W.cell.col.addOBB(x, z, 7.6, 4.1, 0, y - 0.5, y + 12);
  p.gableRoof('wood', 15, 8, 3.4, 7.3, { color: 0x6a4a32, overhang: 0.7 });
  for (const s of [-1, 1]) p.geo('plaster', gableGeo(8, 3.4, 2, 0.16), s * 7.45, 7.3, 0, { ry: PI / 2, color: 0xf4f0e6 });
  // apse
  p.cyl('plaster', 3.4, 3.4, 6.2, 7.5, 0.3, 0, { seg: 10, color: 0xf4f0e6, col: true });
  p.cone('wood', 3.9, 2.4, 7.5, 6.5, 0, { seg: 10, color: 0x6a4a32 });
  // the tower over the narthex, with a shingled spire and a cross
  p.box('plaster', 5, 13, 5, -5.5, 0.3, 0, { color: 0xf4f0e6, tm: 3, col: true });
  for (const s of [-1, 1]) p.box('paint', 0.9, 1.6, 0.06, -5.5 + s * 1.2, 10, 2.53, { color: 0x2a2018, cast: false });
  p.cone('wood', 3.6, 6.5, -5.5, 13.3, 0, { seg: 8, color: 0x5a3e2a });
  p.box('gold', 0.12, 1.6, 0.12, -5.5, 19.6, 0, { color: 0xd8b040 });
  p.box('gold', 0.9, 0.12, 0.12, -5.5, 20.6, 0, { color: 0xd8b040 });
  // painted band and windows
  p.box('paint', 15.05, 0.5, 8.05, 0, 5.4, 0, { color: 0x8a2a2a, cast: false });
  for (let i = 0; i < 4; i++) for (const s of [-1, 1]) p.box('paint', 0.6, 1.4, 0.06, -1.5 + i * 2.6, 2.6, s * 4.02, { color: 0x2a3a5a, cast: false });
  // west door
  p.push(-8.04, 0.3, 0, -PI / 2);
  P.doorSlab(W, 0, 0, { color: 0x5a3a20 });
  p.pop();
  const dp = p.world(-8.2, 1.3, 0, V(0, 0, 0));
  // the bell rope, down the west face of the tower beside the door, through an iron ring
  p.box('metal', 0.06, 0.06, 0.22, -8.1, 3.5, 1.75, { color: 0x2a2a2a, cast: false });
  p.cyl('wood', 0.025, 0.025, 2.5, -8.16, 1.0, 1.75, { seg: 6, color: 0xc8b088, cast: false });
  p.cyl('wood', 0.05, 0.035, 0.18, -8.16, 0.95, 1.75, { seg: 6, color: 0xb09868, cast: false });
  p.pop();
  addLoadDoor(cell, { pos: dp, target: null, name: 'Biserica Mănăstirii', id: 'ext:monChurch', locked: { msg: 'A service is in progress. It has been in progress since 1612. Please come back later, or in a hundred years.' } });
  // the bell: rings when you ask nicely (the rope hangs outside, by the west door: x - 8.16)
  addActivator(cell, {
    pos: V(x - 8.25, y + 1.45, z + 1.75), radius: 0.45, verb: 'Trage de Funia Clopotului', sub: 'Bell rope',
    onUse: () => { G.audio?.play('bell'); setTimeout(() => G.audio?.play('bell'), 900); G.flags.rangBell = true; G.npcById('chiril')?.say('Who rang the bell? WHO RANG THE BELL?', { force: true }); },
  });
}

function bigBuilding(W, x, z, rot, o) {
  const p = W.p;
  const y = W.groundMin(x, z, rot, o.w, o.d);
  p.push(x, y, z, rot);
  const info = P.house(W, { w: o.w, d: o.d, h: 3.0, wall: 0xf2efe6, band: 0x8a2a2a, roof: 'roofTiles', roofColor: 0x7a4a32, gableWood: true, door: { side: 'front', at: o.doorAt ?? 0 }, windows: o.windows ?? { front: 3, back: 2, left: 1, right: 1 }, porch: o.porch ? { side: 'front', depth: 2.0 } : null, chimney: o.chimney ?? false, dish: false, lit: 0.8, shutters: 0x5a3a2a });
  p.pop();
  return info;
}

export function buildMonastery(W, veg) {
  const cell = W.cell;
  const p = W.p;
  const { x0, x1, z0, z1, gateZ } = MON;
  // walls with the gate in the east wall
  wallRun(W, x0, z0, x1, z0);
  wallRun(W, x1, z1, x0, z1);
  wallRun(W, x0, z1, x0, z0);
  wallRun(W, x1, z0, x1, z1, [[gateZ - z0 - 2.2, gateZ - z0 + 2.2]]);
  // gate tower
  const gy = W.ground(x1, gateZ);
  p.push(x1, gy, gateZ, PI / 2);
  for (const s of [-1, 1]) p.box('plaster', 1.6, 6.0, 1.6, s * 3.0, 0, 0, { color: 0xf2efe6, tm: 2, col: true });
  p.box('plaster', 7.6, 2.0, 1.6, 0, 4.8, 0, { color: 0xf2efe6, tm: 2 });
  p.gableRoof('wood', 7.8, 2.4, 1.4, 6.8, { color: 0x5a3e2a, overhang: 0.4 });
  p.box('paint', 0.9, 1.0, 0.06, 0, 5.72, 0.83, { color: 0xd8b040, cast: false });   // icon over the gate
  p.box('paint', 0.7, 0.8, 0.07, 0, 5.82, 0.84, { color: 0x6a3a2a, cast: false });
  signAt(W, 'MĂNĂSTIREA SFÂNTULUI BORCAN\nORDINUL BORCANULUI SFÂNT · 1612', 'monastery', 3.8, 0.75, 0, 5.24, 0.845, { px: 56 });   // on the lintel
  p.pop();
  p.push(x1 + 3.2, W.ground(x1 + 3.2, gateZ + 3.4), gateZ + 3.4, -PI / 2);
  P.postSign(W, 'VIZITATORII SUNT RUGAȚI\nSĂ NU ATINGĂ BORCANELE', 'white', 1.9, 0.55);
  p.pop();

  church(W, cell);

  // the Archive (north), facing the courtyard
  const arch = bigBuilding(W, -210, -83.4, 0, { w: 13, d: 7, windows: { front: 2, back: 0, left: 1, right: 1 } });
  if (arch.door) W.doors.push({ lot: 'monArchive', pos: arch.door.pos, spawn: arch.door.spawn, yawIn: arch.door.yawIn, interior: 'monastery_archive', owner: 'order', name: 'Arhiva Rețetelor' });
  p.push(-210, W.ground(-210, -79.2), -79.2, 0);
  signAt(W, 'ARHIVA', 'monastery', 1.6, 0.4, 0, 3.15, 0.04, { px: 48, back: false });
  p.pop();
  // the Refectory (south), facing the courtyard
  const ref = bigBuilding(W, -212, -51.5, PI, { w: 15, d: 7.5, chimney: true, porch: true, windows: { front: 3, back: 2, left: 1, right: 1 } });
  if (ref.door) W.doors.push({ lot: 'monRefectory', pos: ref.door.pos, spawn: ref.door.spawn, yawIn: ref.door.yawIn, interior: 'monastery_refectory', owner: 'order', name: 'Trapeza' });
  // the monks' cells: one long house against the west wall, behind the church
  {
    const C = CHILII;
    const info = bigBuilding(W, C.x, C.z, C.rot, { w: C.w, d: C.d, chimney: true, windows: { front: 4, back: 0, left: 1, right: 1 } });
    if (info.door) W.doors.push({ lot: 'monChilii', pos: info.door.pos, spawn: info.door.spawn, yawIn: info.door.yawIn, interior: 'monastery_chilii', owner: 'order', name: 'Chiliile Mănăstirii' });
    const fx = C.x + C.d / 2;
    p.push(fx, W.groundMin(C.x, C.z, C.rot, C.w, C.d), C.z, C.rot);
    signAt(W, 'CHILIILE', 'monastery', 1.5, 0.36, 0, 2.86, 0.03, { px: 48, back: false });
    p.pop();
  }
  // the garden of Brother Paftenie
  const rng = new RNG(1612);
  for (let r = 0; r < 4; r++) {
    p.push(-230.5 + r * 2.6, W.ground(-230.5, -50), -50, PI / 2);
    P.gardenBed(W, 7, 1.6, ['pepper', 'eggplant', 'onion', 'tomato'][r]);
    p.pop();
  }
  // well, the great stone jar, and the monks' graves
  p.push(-205.5, W.ground(-205.5, -74), -74, 0.4); P.well(W, { roof: 'wood', roofColor: 0x5a3e2a }); p.pop();
  const jy = W.ground(-207.5, -60.5);
  p.push(-207.5, jy, -60.5, 0.2);
  p.box('stoneWall', 2.2, 0.6, 2.2, 0, 0, 0, { color: 0xb0aa9e, col: true });
  p.cyl('stoneWall', 0.8, 0.72, 1.5, 0, 0.6, 0, { seg: 12, color: 0xc8c2b4, col: true });
  p.cyl('stoneWall', 0.55, 0.55, 0.25, 0, 2.1, 0, { seg: 12, color: 0xb8b2a4 });
  p.cyl('gold', 0.6, 0.6, 0.18, 0, 2.35, 0, { seg: 12, color: 0xc8a040 });
  signAt(W, 'BORCANUL CEL DINTÂI', 'stone', 1.4, 0.3, 0, 0.3, 1.12, { px: 40, back: false });
  p.pop();
  addActivator(cell, {
    pos: V(-207.5, jy + 1.6, -60.5), radius: 1.0, verb: 'Examinează Borcanul de Piatră', sub: '"The First Jar"',
    onUse: () => G.ui.notify('A stone jar taller than a monk. "The First Jar," carved into its base. The lid is sealed with lead. Something inside shifts slightly. You decide it was the wind.'),
  });
  for (let i = 0; i < 6; i++) {
    const gx = -201 + (i % 3) * 2.4, gz = -86 + Math.floor(i / 3) * 2.6;
    p.push(gx, W.ground(gx, gz), gz, PI + rng.range(-0.1, 0.1)); P.tombstone(W, { cross: true }); p.pop();
  }
  // trees inside the walls
  for (const [x, z] of [[-226, -84], [-200, -50], [-222, -50.5]]) veg.tree('walnut', x, z, W.ground(x, z), { s: 0.9 });
  for (const [x, z] of [[-188, -40], [-243, -95], [-244, -42], [-190, -96]]) veg.tryTree('spruce', x, z, W.ground(x, z), 3, { s: 1.2 });
  // the road sign at the foot of the hill
  p.push(-150, W.ground(-150, -12), -12, -0.6);
  P.postSign(W, '↑ MĂNĂSTIREA SF. BORCAN\nLiniște, vă rugăm.', 'monastery', 1.9, 0.6);
  p.pop();
}
