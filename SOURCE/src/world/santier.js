// ȘANTIERUL. The two red-brick houses of Borcanu de Jos that are not finished yet
// (the one at Strada Principală 7 since 1998, the one at Drumul Combinatului 4 since
// 2003) have a builder: Cip-Cip, who whistles. And up in Borcanu de Sus, beside the
// abandoned townhall, the welding workshop of Mărsia, who lent him his angle grinder
// in 2011 and comes down now and then to ask for it back, with a slipper.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import * as FUR from './furniture.js';
import { signAt } from './props.js';
import { latheGeo } from '../engine/geometry.js';
import { buildPropGroup } from './propgroup.js';
import { Particles } from '../engine/particles.js';
import { LOTS, lotToWorld } from './village.js';
import { SUS, susAt } from './layout.js';
import { numberPlate } from './streets.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- frames
// The frame of a lot's unfinished house: it stands at lot (-2, -9), front to the street.
function houseFrame(id) {
  const L = LOTS.find((l) => l.id === id);
  const o = lotToWorld(L, -2, -9);
  const c = Math.cos(o.rot), s = Math.sin(o.rot);
  return {
    L, x: o.x, z: o.z, rot: o.rot,
    toW: (hx, hz) => [o.x + hx * c + hz * s, o.z - hx * s + hz * c],
    yaw: (dx, dz) => Math.atan2(dx * c + dz * s, -dx * s + dz * c),     // NPC yaw for a local direction
  };
}
// Mărsia's workshop, behind the townhall of Borcanu de Sus, its doors towards the church
const ATELIER_LOCAL = [13.5, -30.5];
function atelierFrame() {
  const [x, z] = susAt(...ATELIER_LOCAL);
  const rot = Math.atan2(SUS.x - x, SUS.z - z);
  const c = Math.cos(rot), s = Math.sin(rot);
  return { x, z, rot, toW: (lx, lz) => [x + lx * c + lz * s, z - lx * s + lz * c], yaw: (dx, dz) => Math.atan2(dx * c + dz * s, -dx * s + dz * c) };
}
const BRICK = houseFrame('brickhouse'), EAST = houseFrame('eastS1'), ATL = atelierFrame();
// the frames of the two houses, for what the roads of 1.1.0 add to them (world/sitesRoads.js), and the
// fifth pillar of the fence at Drumul Combinatului 4: a footing, since 2003 (buildEastSite)
export const SITE_FRAMES = { brick: BRICK, east: EAST };
export const PILLAR5 = { hx: 8.5, hz: 8.6, h: 0.18 };

const spot = (F, hx, hz, fx, fz) => { const [x, z] = F.toW(hx, hz); return { x, z, yaw: F.yaw(fx, fz) }; };

// ---------------------------------------------------------------- where everybody stands
export const CIP_SPOTS = {
  brick: {
    wallA: spot(BRICK, 8.25, -0.5, 1, 0),        // the side wall of the extension
    wallB: spot(BRICK, 6.6, -2.6, 0, -1),        // its back wall
    pile: spot(BRICK, 8.45, 1.9, -1, 0),         // the bricks
    sand: spot(BRICK, 8.5, 3.7, 0, 1),           // the sand heap, the mixer on his left
    lunch: spot(BRICK, -1.0, 6.4, 0, 1),         // a crate by the street, bread and salami
    gate: spot(BRICK, 1.5, 8.6, 0, -1),          // where you walk onto the site from the street
  },
  east: {
    pillar: spot(EAST, 4.5, 7.75, 0, 1),         // the fence pillar he is building
    done: spot(EAST, 0.5, 7.75, 0, 1),           // the one he finished, for admiring
    sand: spot(EAST, 7.6, 6.65, 1, 0),
  },
};
// a path for the NPC system: [x, z, wait, pose, yaw]
const P5 = (s, wait, pose) => [s.x, s.z, wait, pose, s.yaw];
export function cipPath(site) {
  const S = CIP_SPOTS[site];
  if (site === 'brick') return [P5(S.wallA, 11, 'lay'), P5(S.pile, 3, 'work'), P5(S.wallB, 11, 'lay'), P5(S.sand, 7, 'shovel'), P5(S.wallA, 10, 'lay'), P5(S.sand, 6, 'shovel')];
  return [P5(S.pillar, 12, 'lay'), P5(S.sand, 7, 'shovel'), P5(S.pillar, 11, 'lay'), P5(S.done, 4, 'work')];
}

export const MARSIA_SPOTS = {
  weld: spot(ATL, 0.35, 5.3, 0, -1),             // at the gate on the trestles
  bench: spot(ATL, 2.75, 4.65, 0, 1),            // his plastic chair, for the breaks
  inside: spot(ATL, -1.25, -0.55, 0, -1),        // the workbench at the back
  door: spot(ATL, 0, 2.9, 0, 1),
};
// The tip of the electrode while he welds (for the sparks and the blue light).
export const WELD_TIP = (() => { const [x, z] = ATL.toW(0.33, 4.62); return { x, z }; })();
// Up in Borcanu de Sus: from the Rodac Trac's stop to the workshop.
export const SUS_STOP_WAIT = (() => { const [x, z] = susAt(-2.6, -16.2); return { x, z, faceTo: susAt(-2.6, -10) }; })();
export const SUS_TO_ATELIER = [susAt(-2.6, -16.6), susAt(3.6, -20.4), susAt(9.0, -25.8), ATL.toW(0.4, 7.2)];

// ---------------------------------------------------------------- props
// The betonieră: an orange drum on a red frame, two wheels and a tow bar. The drum is
// its own group so it can turn while Cip-Cip is on the site.
function mixerFrame(W) {
  const p = W.p;
  for (const s of [-1, 1]) {
    p.cylC('paint', 0.22, 0.22, 0.09, s * 0.48, 0.22, 0, { rz: PI / 2, seg: 12, color: 0x1e1e1e });
    p.cylC('metal', 0.1, 0.1, 0.1, s * 0.48, 0.22, 0, { rz: PI / 2, seg: 8, color: 0xb8b8b0, cast: false });
  }
  p.boxC('metal', 1.0, 0.06, 0.06, 0, 0.22, 0, { color: 0x3a3a3a });
  // the A-frame and the stand
  for (const s of [-1, 1]) {
    p.boxC('paint', 0.06, 1.05, 0.06, s * 0.3, 0.72, -0.05, { rz: -s * 0.12, color: 0xb02a1e });
    p.boxC('paint', 0.06, 0.06, 0.8, s * 0.3, 0.26, -0.3, { color: 0xb02a1e });
  }
  p.boxC('paint', 0.66, 0.06, 0.06, 0, 1.2, -0.05, { color: 0xb02a1e });
  p.box('paint', 0.06, 0.26, 0.06, 0, 0, -0.66, { color: 0xb02a1e });          // the foot at the back
  p.boxC('paint', 0.05, 0.05, 0.9, 0, 0.3, -1.05, { rx: -0.2, color: 0xb02a1e });  // tow bar
  // the motor under its hood, and its cable to somebody's socket
  p.box('paint', 0.32, 0.26, 0.28, 0.0, 0.42, -0.42, { color: 0xd8b02a });
  p.box('paint', 0.012, 0.012, 1.6, 0.12, 0.02, -1.2, { ry: 0.3, color: 0x1a1a1a, cast: false });
  W.cell.col.addOBB(...xz(W, 0, -0.2), 0.62, 0.72, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.45, 0).y);
}
function mixerDrum(W) {
  const p = W.p;
  const prof = [[0.001, -0.42], [0.2, -0.4], [0.36, -0.28], [0.4, -0.05], [0.38, 0.12], [0.24, 0.36], [0.17, 0.46], [0.17, 0.5]];
  p.geo('paint', latheGeo(prof, 14), 0, 0, 0, { color: 0xe0701e });
  p.geo('metal', new THREE.TorusGeometry(0.405, 0.035, 5, 18), 0, -0.04, 0, { rx: PI / 2, color: 0x5a3a20 });       // the ring gear
  for (let i = 0; i < 6; i++) p.boxC('paint', 0.03, 0.18, 0.02, Math.cos(i) * 0.3, 0.2, Math.sin(i) * 0.3, { ry: -i, color: 0xc8601a, cast: false });   // the welded seams
  p.cyl('concrete', 0.15, 0.15, 0.01, 0, 0.48, 0, { color: 0x8a867c, cast: false, seg: 10 });   // old concrete in the mouth
}
function wheelbarrow(W, o = {}) {
  const p = W.p;
  p.cylC('paint', 0.18, 0.18, 0.08, 0, 0.18, 0.62, { rz: PI / 2, seg: 10, color: 0x1e1e1e });
  p.geo('metal', latheGeo([[0.001, 0], [0.28, 0.02], [0.36, 0.3], [0.38, 0.32]], 4), 0, 0.32, 0.05, { ry: PI / 4, sx: 1.0, sz: 1.5, color: o.color ?? 0x5a7a4a });
  if (o.load) p.sphere('concrete', 0.3, 0, 0.58, 0.05, { sx: 1.0, sy: 0.28, sz: 1.4, color: o.load });
  for (const s of [-1, 1]) {
    p.boxC('metal', 0.035, 0.035, 1.5, s * 0.22, 0.38, -0.1, { rx: -0.12, color: 0x3a3a3a });
    p.box('metal', 0.03, 0.3, 0.03, s * 0.2, 0, -0.32, { color: 0x3a3a3a, cast: false });
  }
  W.cell.col.addOBB(...xz(W, 0, 0), 0.4, 0.82, p.rot(), p.world(0, 0, 0).y, p.world(0, 0.62, 0).y);
}
function mortarTub(W) {
  const p = W.p;
  p.box('paint', 0.9, 0.24, 0.62, 0, 0, 0, { color: 0x1e1e20 });
  p.box('concrete', 0.84, 0.01, 0.56, 0, 0.2, 0, { color: 0x9a968a, cast: false });
  p.box('paint', 0.1, 0.02, 0.12, 0.2, 0.215, 0.1, { ry: 0.5, color: 0xb0b0aa, cast: false });     // a spare trowel in the mortar
}
function heap(W, color, r = 0.95, h = 0.7) {
  // sand and gravel: a light, grainy texture under the tint (soil is too dark for sand)
  W.p.geo('concrete', latheGeo([[r * 1.02, 0], [r, 0.02], [r * 0.75, h * 0.38], [r * 0.35, h * 0.85], [0.001, h]], 9), 0, 0, 0, { color });
}
function ladder(W, len) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('wood', 0.06, len, 0.05, s * 0.22, 0, 0, { color: 0x8a6a40 });
  for (let i = 0; i < Math.floor(len / 0.3); i++) p.box('wood', 0.44, 0.04, 0.04, 0, 0.25 + i * 0.3, 0, { color: 0x8a6a40, cast: false });
}
// a low wall of fresh brick, stepped where today's work stops; the last course still
// has its line of mortar on top
function freshWall(W, len, h, o = {}) {
  const p = W.p;
  const steps = o.steps ?? 3;
  p.box('brick', len - steps * 0.25, h, 0.25, -(steps * 0.25) / 2, 0, 0, { tm: 0.9, col: true });
  for (let i = 0; i < steps; i++) {
    const x = len / 2 - (steps - i) * 0.25 + 0.125, hh = h - (i + 1) * (h / (steps + 1));
    p.box('brick', 0.25, hh, 0.25, x, 0, 0, { tm: 0.9 });
  }
  p.box('concrete', len - steps * 0.25, 0.02, 0.2, -(steps * 0.25) / 2, h, 0, { color: 0x9a968a, cast: false });
  for (let i = 0; i < 3; i++) p.box('brick', 0.24, 0.07, 0.115, -len / 2 + 0.6 + i * 0.6, h + 0.02, 0.04, { ry: 0.05 * i, tm: 0.3, cast: false });   // loose bricks on top
}
function stringLine(W, a, b) {
  const p = W.p;
  for (const [x, z] of [a, b]) p.box('metalRust', 0.02, 1.3, 0.02, x, 0, z, { cast: false });
  const L = Math.hypot(b[0] - a[0], b[1] - a[1]);
  p.boxC('paint', L, 0.006, 0.006, (a[0] + b[0]) / 2, 1.18, (a[1] + b[1]) / 2, { ry: -Math.atan2(b[1] - a[1], b[0] - a[0]), color: 0xe8401a, cast: false });
}
// the board every building site must show by law, kept up to date since 1998
function siteBoard(W, text) {
  const p = W.p;
  for (const s of [-1, 1]) p.box('wood', 0.09, 2.4, 0.09, s * 0.85, 0, -0.03, { color: 0x6a5038 });
  signAt(W, text, 'white', 1.9, 1.15, 0, 2.3, 0.02, { px: 40, backColor: 0x2a4a8a });
  W.cell.col.addOBB(...xz(W, 0, 0), 0.95, 0.12, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.4, 0).y);
}
function bucketRadio(W) {
  const p = W.p;
  p.cyl('paint', 0.15, 0.13, 0.3, 0, 0, 0, { color: 0x2a2a2c, seg: 8, col: true });
  p.push(0, 0.3, 0, 0.3); P.boombox(W); p.pop();
}
function xz(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }
// enter a frame tilted about local x (the Placer itself only turns about y); pop() to leave
function tilt(p, rx) { p.push(0, 0, 0, 0); p.top().multiply(new THREE.Matrix4().makeRotationX(rx)); }

// a fence pillar of brick, with its concrete cap when it is finished
function pillar(W, h, done) {
  const p = W.p;
  p.box('brick', 0.42, h, 0.42, 0, 0, 0, { tm: 0.6, col: true });
  if (done) { p.box('concrete', 0.5, 0.08, 0.5, 0, h, 0, { color: 0xa8a49a }); p.cone('concrete', 0.3, 0.14, 0, h + 0.08, 0, { seg: 4, ry: PI / 4, color: 0xa8a49a }); }
}

// ---------------------------------------------------------------- the two sites
function buildBrickSite(W, drums) {
  const p = W.p, F = BRICK;
  const at = (hx, hz, r, fn) => { const [x, z] = F.toW(hx, hz); p.push(x, W.ground(x, z), z, F.rot + r); const out = fn(); p.pop(); return out; };
  // the extension: a room for guests (who are in Italy) or a garage (for a car that is in Italy)
  at(6.9, -3.55, 0, () => freshWall(W, 4.5, 1.35, { steps: 3 }));
  at(9.2, -1.05, -PI / 2, () => freshWall(W, 5.0, 0.95, { steps: 4 }));
  at(0, 0, 0, () => stringLine(W, [9.2, -3.2], [9.2, 1.6]));
  at(8.15, -1.5, 0.15, () => mortarTub(W));
  at(8.6, 5.0, 0, () => heap(W, 0xc8b078, 1.0, 0.72));          // sand
  at(11.0, 5.4, 0, () => heap(W, 0x8a8a86, 0.7, 0.45));         // gravel
  at(9.75, 3.7, -PI / 2 + 0.25, () => { mixerFrame(W); drums.push(mixerDrumAt(W, 'brick')); });
  at(6.2, 4.6, 0.5, () => wheelbarrow(W, { load: 0xc8b078 }));
  // the ladder up to the slab where the first floor will be
  at(-3.4, 5.1, 0, () => { tilt(p, -0.28); ladder(W, 3.6); p.pop(); });
  { const [x, z] = F.toW(-3.4, 4.75); W.cell.col.addOBB(x, z, 0.3, 0.4, F.rot, W.ground(x, z), W.ground(x, z) + 3.4); }
  // lunch: a crate, a radio on a bucket, a bag with bread in it
  at(-1.0, 6.4, 0, () => P.crate(W, { s: 0.62 }));
  at(0.25, 6.7, 0.4, () => bucketRadio(W));
  at(-1.9, 6.6, 0, () => P.sack(W, { color: 0xd8d0b8 }));
  // the board, for the inspectors who will come one day
  at(-6.2, 8.2, 0, () => siteBoard(W, 'AUTORIZAȚIE DE CONSTRUIRE\nNR. 7 / 1998\nBENEFICIAR: —\nEXECUTANT: CIP-CIP\nTERMEN: SĂPTĂMÂNA VIITOARE'));
  // pallets of the future, under a sheet of plastic
  at(11.3, 0.6, 0.1, () => { p.box('woodH', 1.2, 0.14, 1.0, 0, 0, 0, { color: 0x8a7050 }); p.box('brick', 1.1, 0.75, 0.9, 0, 0.14, 0, { tm: 0.5, col: true }); p.box('paint', 1.16, 0.02, 0.96, 0, 0.9, 0, { color: 0x3a6a9a, cast: false, rx: 0.04 }); });
}

function buildEastSite(W, drums) {
  const p = W.p, F = EAST;
  const at = (hx, hz, r, fn) => { const [x, z] = F.toW(hx, hz); p.push(x, W.ground(x, z), z, F.rot + r); const out = fn(); p.pop(); return out; };
  // the fence on the street, pillar by pillar: three done, one under way, one to come
  for (const [hx, h, done] of [[-7.5, 1.75, true], [-3.5, 1.75, true], [0.5, 1.75, true], [4.5, 1.0, false], [PILLAR5.hx, PILLAR5.h, false]]) at(hx, PILLAR5.hz, 0, () => pillar(W, h, done));
  at(0.5, 8.6, 0, () => p.box('concrete', 16.0, 0.22, 0.3, 0, 0, 0, { color: 0x9a968c, cast: false }));    // the footing
  at(0, 0, 0, () => stringLine(W, [-8.0, 8.95], [9.0, 8.95]));
  at(5.65, 7.75, 0, () => mortarTub(W));
  at(8.9, 6.65, 0, () => heap(W, 0xc8b078, 0.95, 0.65));
  at(7.6, 5.35, PI, () => { mixerFrame(W); drums.push(mixerDrumAt(W, 'east')); });
  at(2.6, 6.2, -0.4, () => wheelbarrow(W, { color: 0x8a3a2a }));
  at(-4.2, 6.4, 0.2, () => { p.box('woodH', 1.2, 0.14, 1.0, 0, 0, 0, { color: 0x8a7050 }); p.box('brick', 1.1, 0.6, 0.9, 0, 0.14, 0, { tm: 0.5, col: true }); });
  at(-9.0, 7.8, 0, () => siteBoard(W, 'AUTORIZAȚIE DE CONSTRUIRE\nNR. 4 / 2003\nBENEFICIAR: FAMILIA (ÎN SPANIA)\nEXECUTANT: CIP-CIP\nTERMEN: DUPĂ PAȘTE'));
}

// the drum of a mixer, as a movable group placed at the current frame
function mixerDrumAt(W, site) {
  const g = buildPropGroup((w) => mixerDrum(w));
  const pivot = new THREE.Group();
  const pos = W.p.world(0, 0.86, -0.02, new THREE.Vector3());
  pivot.position.copy(pos);
  pivot.rotation.order = 'YXZ';
  pivot.rotation.set(0.55, W.p.rot() + PI, 0);
  pivot.add(g);
  W.cell.group.add(pivot);
  return { site, pivot, drum: g, pos };
}

// ---------------------------------------------------------------- Mărsia's workshop
function gasBottle(W, color) {
  const p = W.p;
  p.cyl('paint', 0.11, 0.11, 1.15, 0, 0, 0, { color, seg: 10, col: true });
  p.sphere('paint', 0.11, 0, 1.15, 0, { sy: 0.6, color });
  p.cyl('metal', 0.035, 0.035, 0.12, 0, 1.2, 0, { color: 0xc8a040, seg: 6, cast: false });
}
function weldingMachine(W) {
  const p = W.p;
  p.box('paint', 0.5, 0.6, 0.38, 0, 0.12, 0, { color: 0x2a5a8a, col: true });
  for (const s of [-1, 1]) p.cylC('paint', 0.07, 0.07, 0.05, s * 0.2, 0.07, -0.12, { rz: PI / 2, seg: 8, color: 0x1a1a1a });
  p.cylC('paint', 0.05, 0.05, 0.03, 0.1, 0.5, 0.2, { rx: PI / 2, seg: 10, color: 0xe8e8e0, cast: false });
  p.box('paint', 0.1, 0.06, 0.02, -0.12, 0.55, 0.2, { color: 0x1a1a1a, cast: false });
  p.box('metal', 0.3, 0.04, 0.04, 0, 0.75, 0, { color: 0x6a6a6a, cast: false });
}
// a gate: a frame of square tube, bars, and the curls that make it a gate for a good family
function ironGate(W, w, h, color) {
  const p = W.p;
  p.box('metal', w, 0.05, 0.05, 0, 0, 0, { color });
  p.box('metal', w, 0.05, 0.05, 0, h - 0.05, 0, { color });
  for (const s of [-1, 1]) p.box('metal', 0.05, h, 0.05, s * (w / 2 - 0.025), 0, 0, { color });
  const n = Math.round(w / 0.16);
  for (let i = 1; i < n; i++) p.box('metal', 0.018, h - 0.1, 0.018, -w / 2 + i * (w / n), 0.05, 0, { color, cast: false });
  for (let i = 0; i < 4; i++) p.geo('metal', new THREE.TorusGeometry(0.12, 0.012, 4, 10, PI * 1.6), -w / 2 + w * (i + 0.5) / 4, h * 0.7, 0, { color, cast: false });
}
function trestle(W) {
  const p = W.p;
  p.box('wood', 0.12, 0.1, 1.2, 0, 0.66, 0, { color: 0x7a5a38 });
  for (const s of [-1, 1]) for (const k of [-1, 1]) p.boxC('wood', 0.05, 0.78, 0.05, s * 0.18, 0.36, k * 0.45, { rz: s * 0.25, color: 0x6a4a2a, cast: false });
}
function buildAtelier(W, cell) {
  const p = W.p, F = ATL;
  const gy = W.groundMin(F.x, F.z, F.rot, 7.2, 5.6);
  p.push(F.x, gy, F.z, F.rot);
  atelierBody(W, cell);
  p.pop();
  cell.addLight(V(WELD_TIP.x, gy + 1.05, WELD_TIP.z), { color: 0xc4d8ff, intensity: 7.5, distance: 9, flicker: 0.95, on: () => marsiaWelding() });
  return gy;
}
// The workshop itself, built round the current frame (its doors face +z): the shed, the
// bench inside, the gate on the trestles and everything in the yard.
export function atelierBody(W, cell = W.cell) {
  const p = W.p;
  const w = 6.2, d = 4.6, h = 2.9;
  const gy = p.world(0, 0, 0, new THREE.Vector3()).y;
  // the shed: brick, never plastered, a roof of corrugated tin falling to the back
  p.box('concrete', w + 0.3, 0.2, d + 0.3, 0, -0.12, 0, { color: 0x9a968c, col: true });
  for (const [x, z, ww, dd] of [[0, -d / 2, w, 0.24], [-w / 2, 0, 0.24, d], [w / 2, 0, 0.24, d]]) p.box('brick', ww, h, dd, x, 0.08, z, { tm: 0.9, col: true });
  // the front: two short walls either side of the big opening
  for (const s of [-1, 1]) p.box('brick', 1.4, h, 0.24, s * (w / 2 - 0.7), 0.08, d / 2, { tm: 0.9, col: true });
  p.box('concrete', 3.6, 0.22, 0.3, 0, h - 0.14, d / 2, { color: 0xa8a49a });     // the lintel
  p.boxC('tin', w + 0.7, 0.05, d + 0.9, 0, h + 0.38, 0.05, { rx: -0.13, color: 0x8a8a84, tm: 1.5 });
  // the doors: two leaves of sheet metal, open wide, painted once
  for (const s of [-1, 1]) {
    p.push(s * 1.62, 0.08, d / 2 + 0.16, s * 2.8);
    p.box('tin', 1.55, 2.5, 0.04, -s * 0.78, 0, 0, { color: 0x3a5a6a, tm: 1.2 });
    p.box('metal', 1.55, 0.05, 0.06, -s * 0.78, 1.2, 0.02, { color: 0x2a3a40, cast: false });
    p.pop();
  }
  // signs: the name, the promise and the warning
  signAt(W, 'ATELIER DE SUDURĂ\nMĂRSIA', 'red', 2.8, 0.7, 0, h + 0.18, d / 2 + 0.17, { px: 64 });
  signAt(W, 'SUDEZ ORICE.\nMAI PUȚIN INIMI.', 'hand', 1.1, 0.42, -2.35, 1.95, d / 2 + 0.14, { px: 44 });
  signAt(W, 'NU PRIVIȚI\nARCUL ELECTRIC!', 'danger', 0.9, 0.4, 2.35, 1.95, d / 2 + 0.14, { px: 44, back: false });
  signAt(W, 'PORȚI · GARDURI · BALUSTRADE\nEȘAPAMENTE RODAC TRAC (LUNAR)', 'paper', 1.0, 0.42, 2.35, 1.35, d / 2 + 0.14, { px: 40, back: false });
  numberPlate(W, 6, -2.35, 2.5, d / 2 + 0.135);
  // inside: the bench with its vise, the anvil, tools on the wall, a calendar of 1998
  p.box('wood', 2.6, 0.08, 0.7, -1.2, 0.86, -d / 2 + 0.5, { color: 0x6a5038 });
  for (const s of [-1, 1]) p.box('metal', 0.06, 0.86, 0.6, -1.2 + s * 1.2, 0, -d / 2 + 0.5, { color: 0x3a3a3a, cast: false });
  cell.col.addOBB(...xz(W, -1.2, -d / 2 + 0.5), 1.3, 0.35, p.rot(), gy, gy + 0.95);
  p.box('metal', 0.18, 0.16, 0.14, -0.4, 0.94, -d / 2 + 0.42, { color: 0x2a4a6a });
  p.box('metal', 0.2, 0.06, 0.22, -0.4, 1.1, -d / 2 + 0.42, { color: 0x2a4a6a, cast: false });
  p.push(1.3, 0.08, -0.9, 0.3);
  p.cyl('bark', 0.28, 0.3, 0.5, 0, 0, 0, { seg: 8, color: 0x6a4a2a, col: true });
  p.box('metal', 0.55, 0.18, 0.2, 0, 0.5, 0, { color: 0x2a2a2c });
  p.cone('metal', 0.1, 0.25, 0.37, 0.59, 0, { rz: -PI / 2, seg: 6, color: 0x2a2a2c });
  p.pop();
  for (let i = 0; i < 6; i++) p.box('metal', 0.04, 0.32 + (i % 3) * 0.1, 0.02, -2.3 + i * 0.32, 1.45, -d / 2 + 0.14, { color: [0x5a5a5a, 0x8a2a1a, 0x3a3a3a][i % 3], cast: false });
  p.push(1.6, 0.08, -d / 2 + 0.13, 0); FUR.calendarWall(W, 0.4, 1.7); p.pop();
  // the yard: the gate he is welding, on two trestles; the machine and its bottles
  p.push(0.35, 0.08, 4.25, 0);
  for (const s of [-1, 1]) { p.push(s * 1.0, 0, 0, 0); trestle(W); p.pop(); }
  p.push(0, 0.76, -0.67, 0); tilt(p, PI / 2); ironGate(W, 2.5, 1.35, 0x2a2a2c); p.pop(); p.pop();
  cell.col.addOBB(...xz(W, 0, 0), 1.3, 0.72, p.rot(), gy, gy + 0.84);
  p.pop();
  p.push(-1.9, 0.08, 3.1, 0.6); weldingMachine(W); p.pop();
  p.box('paint', 0.02, 0.02, 2.3, -1.0, 0.1, 3.8, { ry: 0.9, color: 0x1a1a1a, cast: false });   // the cable, across the yard
  p.push(2.75, 0.08, 2.75, 0); gasBottle(W, 0x2a5aa8); p.pop();
  p.push(3.12, 0.08, 2.62, 0); gasBottle(W, 0xb02a1e); p.pop();
  p.push(2.75, 0.08, 4.65, 0); P.plasticChair(W, { color: 0xf0f0ea }); p.pop();
  // a finished gate leaning on the side wall, waiting for a customer from Borcanu de Jos
  p.push(w / 2 + 0.3, 0.08, 0.2, PI / 2); tilt(p, -0.12); ironGate(W, 2.1, 1.5, 0x3a5a2a); p.pop(); p.pop();
  // the scrap behind: radiators, a bed frame, half a Dacia door
  p.push(-w / 2 - 1.3, 0.08, -0.6, 0.4);
  p.box('metalRust', 1.6, 0.35, 1.1, 0, 0, 0, { color: 0x9a6a4a, tm: 0.8, col: true });
  for (let i = 0; i < 7; i++) p.box('metal', 0.05, 0.55, 0.18, -0.5 + i * 0.07, 0.33, -0.2, { rz: 0.4, color: 0xd8d4c8, cast: false });
  p.box('paint', 0.9, 0.55, 0.06, 0.25, 0.35, 0.25, { rx: -0.6, color: 0xe8e4d8 });
  p.pop();
}

// Is Mărsia at the gate with the mask down?
function marsiaWelding() {
  const n = G.npcById?.('marsia');
  return !!(n && !n.hidden && n.cell?.exterior && n.st?.pose === 'weld' && !n.talking && Math.hypot(n.pos.x - MARSIA_SPOTS.weld.x, n.pos.z - MARSIA_SPOTS.weld.z) < 1.2);
}
export function marsiaIsWelding() { return marsiaWelding(); }

// ---------------------------------------------------------------- for the exporter
// The pieces of the two sites and of the workshop, each on its own at the origin.
export const SANTIER_EXPORTS = {
  buildings: [
    ['welding_atelier_marsia', (W) => atelierBody(W), 'Atelier de Sudură Mărsia, behind the abandoned townhall of Borcanu de Sus: the brick shed with its tin roof and open doors, the bench and vise, the anvil, the gate on its trestles, the welding machine and its bottles, a finished gate and the scrap (doors face +Z)'],
  ],
  props: [
    ['concrete_mixer', (W) => { mixerFrame(W); W.p.push(0, 0.86, -0.02, PI); tilt(W.p, 0.55); mixerDrum(W); W.p.pop(); W.p.pop(); }, 'The betonieră of Cip-Cip: orange drum (tilted as it turns), red frame, motor, tow bar and the cable to somebody\'s socket'],
    ['wheelbarrow_with_sand', (W) => wheelbarrow(W, { load: 0xc8b078 }), 'Wheelbarrow with a load of sand'],
    ['wheelbarrow', (W) => wheelbarrow(W, { color: 0x8a3a2a }), 'Wheelbarrow, empty'],
    ['mortar_tub', (W) => mortarTub(W), 'Black mortar tub with a trowel in it'],
    ['sand_heap', (W) => heap(W, 0xc8b078, 1.0, 0.72), 'Heap of sand'],
    ['gravel_heap', (W) => heap(W, 0x8a8a86, 0.7, 0.45), 'Heap of gravel'],
    ['fresh_brick_wall', (W) => freshWall(W, 4.5, 1.35, { steps: 3 }), 'A wall of fresh brick, stepped where today\'s work stops, mortar on top, 4.5 m'],
    ['brick_fence_pillar_finished', (W) => pillar(W, 1.75, true), 'Brick fence pillar with its concrete cap'],
    ['brick_fence_pillar_unfinished', (W) => pillar(W, 1.0, false), 'Brick fence pillar, half built'],
    ['building_site_board', (W) => siteBoard(W, 'AUTORIZAȚIE DE CONSTRUIRE\nNR. 7 / 1998\nBENEFICIAR: —\nEXECUTANT: CIP-CIP\nTERMEN: SĂPTĂMÂNA VIITOARE'), 'The building permit board of Strada Principală 7, kept up to date since 1998'],
    ['radio_on_a_bucket', (W) => bucketRadio(W), 'Cip-Cip\'s lunch radio on an upturned bucket'],
    ['welding_machine', (W) => weldingMachine(W), 'Mărsia\'s welding machine'],
    ['gas_bottles', (W) => { W.p.push(-0.19, 0, 0, 0); gasBottle(W, 0x2a5aa8); W.p.pop(); W.p.push(0.19, 0, -0.1, 0); gasBottle(W, 0xb02a1e); W.p.pop(); }, 'Oxygen and acetylene bottles'],
    ['iron_gate_on_trestles', (W) => { const p = W.p; for (const s of [-1, 1]) { p.push(s * 1.0, 0, 0, 0); trestle(W); p.pop(); } p.push(0, 0.76, -0.67, 0); tilt(p, PI / 2); ironGate(W, 2.5, 1.35, 0x2a2a2c); p.pop(); p.pop(); }, 'A gate for a good family, lying on two trestles, being welded'],
    ['iron_gate', (W) => ironGate(W, 2.1, 1.5, 0x3a5a2a), 'A finished iron gate with curls, 2.1 m'],
  ],
};

// ---------------------------------------------------------------- builder
export function buildSantier(W, veg) {
  const cell = W.cell;
  const drums = [];
  buildBrickSite(W, drums);
  buildEastSite(W, drums);
  const gy = buildAtelier(W, cell);
  W.drums = drums;
  void veg;
  // the mixers turn while Cip-Cip is on their site; the arc spits sparks while Mărsia welds
  const sparks = new Particles(120, { texture: 'glow', additive: true, scale: 1 });
  cell.group.add(sparks.points);
  let wt = 0, rt = 0;
  const tip = V(WELD_TIP.x, gy + 0.86, WELD_TIP.z);
  cell.updaters.push({
    update(dt) {
      const cip = G.npcById?.('cipcip');
      const site = cip && !cip.hidden ? cip.slot?.site : null;
      const cam = G.camera.position;
      for (const d of drums) {
        if (site === d.site && !cip.frozen) d.drum.rotation.y += dt * 1.6;
      }
      // the rumble of the running mixer, when you are near
      rt -= dt;
      if (rt <= 0 && site) {
        rt = 0.42;
        const d = drums.find((q) => q.site === site);
        const dist = d ? Math.hypot(G.player.pos.x - d.pos.x, G.player.pos.z - d.pos.z) : 99;
        if (dist < 24 && G.cells.current === cell && !cip.frozen) G.audio?.play('mixer', Math.min(0.8, 2.2 / Math.max(1, dist)));
      }
      if ((cam.x - tip.x) ** 2 + (cam.z - tip.z) ** 2 < 90 * 90) {
        wt -= dt;
        if (wt <= 0) {
          wt = 0.07 + Math.random() * 0.08;
          if (marsiaWelding()) {
            const n = 3 + Math.floor(Math.random() * 5);
            for (let i = 0; i < n; i++) sparks.emit(tip.x, tip.y, tip.z, (Math.random() - 0.5) * 2.6, 0.4 + Math.random() * 1.8, (Math.random() - 0.5) * 2.6, { life: 0.35 + Math.random() * 0.4, s0: 0.07, s1: 0.02, alpha: 1, color: [1, 0.85 + Math.random() * 0.15, 0.55], drag: 0.3 });
            const dist = Math.hypot(G.player.pos.x - tip.x, G.player.pos.z - tip.z);
            if (dist < 28 && G.cells.current === cell && Math.random() < 0.6) G.audio?.play('weld', Math.min(0.9, 2.4 / Math.max(1, dist * 0.6)));
          }
        }
      }
      sparks.update(dt, null);
    },
  });
}

// trampled dust on the sites, the yard of the workshop
export function paintSantier(ctx) {
  const blot = (F, hx, hz, rx, rz, col) => { const [x, z] = F.toW(hx, hz); ctx.fillStyle = col; ctx.beginPath(); ctx.ellipse(x, z, rx, rz, -F.rot, 0, PI * 2); ctx.fill(); };
  blot(BRICK, 8.2, 1.2, 4.2, 5.2, 'rgba(150,140,118,0.55)');
  blot(BRICK, 1.0, 6.8, 6.5, 2.2, 'rgba(140,128,100,0.45)');
  blot(BRICK, 9.4, 4.2, 1.8, 1.3, 'rgba(120,118,112,0.6)');
  blot(EAST, 3.0, 7.4, 8.0, 2.2, 'rgba(150,140,118,0.55)');
  blot(EAST, 7.6, 5.6, 1.8, 1.4, 'rgba(120,118,112,0.6)');
  blot(ATL, 0, 3.6, 4.6, 3.0, 'rgba(110,104,92,0.6)');
  blot(ATL, 0.35, 4.3, 1.6, 1.0, 'rgba(60,56,52,0.55)');
}
