// The two parties of Borcanu de Jos, face to face across Ulița Prunilor (vis-à-vis, as the
// valley says, and as they prefer to shout): on the north side the Partidul Liberal
// Muncitoresc — the Mayor's, the ladle and the hammer, orange — and on the south side the
// Partidul Național Muncitoresc of Căpitan (r.) Claudiu V. Todor, a former officer who added
// the V. because it sounds like a general — the eagle with the jar, green and gold.
// Each has its headquarters, its flag, its posters, and an inside: the PLM's (the Mayor is
// there in the late afternoon, between the Primărie and the inn) and the PNM's (Claudiu V.
// Todor, at his desk, from eight to nine, every day, like a garrison).
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addActivator } from '../systems/interaction.js';
import { pot } from './ceaunari.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// Ulița Prunilor runs from (36, 74) to (70, 84): the two buildings stand on its two sides,
// square to it, either side of the point (48, 77.53), their fronts 5.6 m from its middle.
const U = [34 / Math.hypot(34, 10), 10 / Math.hypot(34, 10)];         // along the lane, eastwards
const N = [U[1], -U[0]];                                               // across it, to the north
const P0 = [48, 74 + 12 * 10 / 34];
export const PARTIES = {
  plm: { x: P0[0] + N[0] * 9.1, z: P0[1] + N[1] * 9.1, rot: Math.atan2(-N[0], -N[1]), w: 10, d: 7, name: 'Sediul PLM' },
  pnm: { x: P0[0] - N[0] * 9.1, z: P0[1] - N[1] * 9.1, rot: Math.atan2(N[0], N[1]), w: 9, d: 7, name: 'Sediul PNM' },
};
const PLM_C = 0xe8761a, PNM_C = 0x1e3a2a, GOLD = 0xe8c040;

// ---------------------------------------------------------------- the emblems
// the PLM's: a soup ladle and a hammer, crossed, in gold on an orange disc (r: its radius;
// the disc faces +z, its centre at the origin)
export function emblemPLM(W, r = 0.5, o = {}) {
  const p = W.p;
  p.cylC('paint', r, r, 0.04, 0, 0, 0, { rx: PI / 2, seg: 20, color: o.bg ?? PLM_C, cast: false });
  p.cylC('paint', r * 0.88, r * 0.88, 0.045, 0, 0, 0.001, { rx: PI / 2, seg: 20, color: 0xf4ead0, cast: false });
  p.cylC('paint', r * 0.8, r * 0.8, 0.05, 0, 0, 0.002, { rx: PI / 2, seg: 20, color: o.bg ?? PLM_C, cast: false });
  // the ladle: a handle and a bowl
  p.boxC('gold', r * 0.09, r * 1.15, 0.02, -r * 0.05, r * 0.08, 0.035, { rz: -0.7, color: GOLD, cast: false });
  p.cylC('gold', r * 0.2, r * 0.16, 0.03, r * 0.33, -r * 0.33, 0.035, { rx: PI / 2, seg: 10, color: GOLD, cast: false });
  // the hammer: a handle and a head
  p.boxC('gold', r * 0.09, r * 1.15, 0.022, r * 0.05, r * 0.08, 0.04, { rz: 0.7, color: GOLD, cast: false });
  p.boxC('gold', r * 0.42, r * 0.17, 0.03, -r * 0.33, r * 0.47, 0.045, { rz: 0.7, color: GOLD, cast: false });
}
// the PNM's: an eagle (two wings in a V, a head) holding a jar, gold on green
export function emblemPNM(W, r = 0.5, o = {}) {
  const p = W.p;
  p.cylC('paint', r, r, 0.04, 0, 0, 0, { rx: PI / 2, seg: 20, color: o.bg ?? PNM_C, cast: false });
  p.cylC('paint', r * 0.88, r * 0.88, 0.045, 0, 0, 0.001, { rx: PI / 2, seg: 20, color: GOLD, cast: false });
  p.cylC('paint', r * 0.82, r * 0.82, 0.05, 0, 0, 0.002, { rx: PI / 2, seg: 20, color: o.bg ?? PNM_C, cast: false });
  for (const s of [-1, 1]) p.boxC('gold', r * 0.62, r * 0.14, 0.025, s * r * 0.3, r * 0.18, 0.04, { rz: s * 0.55, color: GOLD, cast: false });
  p.boxC('gold', r * 0.16, r * 0.42, 0.025, 0, r * 0.02, 0.042, { color: GOLD, cast: false });
  p.sphere('gold', r * 0.1, 0, r * 0.3, 0.05, { color: GOLD, cast: false });
  p.cylC('glass', r * 0.13, r * 0.12, 0.05, 0, -r * 0.35, 0.05, { rx: PI / 2, seg: 8, color: 0xd8e8e0, cast: false });
  p.cylC('paint', r * 0.12, r * 0.11, 0.055, 0, -r * 0.36, 0.05, { rx: PI / 2, seg: 8, color: 0xa8401c, cast: false });
}
// a flag on a pole: the pole at the origin, the flag out along +x, the emblem on both faces
function flagpole(W, o) {
  const p = W.p, H = o.h ?? 6.2;
  P.groundedPost(W, 'metal', 0.09, 0.09, 0, 0, H, { round: true, color: 0xd8d8d4 });
  p.sphere('gold', 0.08, 0, H + 0.05, 0, { color: GOLD });
  p.box('cloth', 1.6, 1.0, 0.03, 0.82, H - 1.15, 0, { color: o.color, cast: false });
  for (const s of [-1, 1]) {
    p.push(0.85, H - 0.65, s * 0.03, s > 0 ? 0 : PI);
    (o.pnm ? emblemPNM : emblemPLM)(W, 0.32, { bg: o.color });
    p.pop();
  }
  W.cell.col.addCircle(...xz(W, 0, 0), 0.12, W.p.world(0, 0, 0).y, W.p.world(0, H, 0).y);
}
function xz(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- the two houses
export function plmBody(W) {
  const p = W.p;
  const { w, d } = PARTIES.plm;
  const info = P.house(W, { w, d, h: 3.2, wall: 0xf4e6c8, band: PLM_C, plinth: 0x6a5a4a, roof: 'tin', roofColor: 0x8a3a1a, roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 4, back: 2, left: 1, right: 1 }, lit: 0.9, frame: 0xffffff, chimney: false, doorColor: 0x6a3a1a });
  p.push(0, 0, d / 2, 0);
  signAt(W, 'PARTIDUL LIBERAL MUNCITORESC', 'plm', 4.8, 0.52, 0, 3.12, 0.12, { px: 64 });
  signAt(W, 'PARTIDUL LIBERAL MUNCITORESC\nFiliala Borcanu de Jos\nPreședinte: Primarul Pătlăgeanu\nProgram: 8:00 – 20:00', 'plaque', 0.9, 0.5, 1.15, 1.55, 0.06, { px: 40, back: false });
  p.push(-4.3, 2.35, 0.08, 0); emblemPLM(W, 0.48); p.pop();
  // posters by the door, a little crooked, one pasted over the other
  signAt(W, 'VOTAȚI\nPĂTLĂGEANU!', 'plmPoster', 0.62, 0.8, -1.25, 1.35, 0.03, { px: 48, back: false });
  signAt(W, 'DRUMUL VA FI\nREPARAT.\n(ESTE ÎN PLAN.)', 'plmPoster', 0.62, 0.62, 4.3, 1.2, 0.03, { px: 44, back: false });
  p.push(2.3, 0, 1.8, 0); P.bench(W); p.pop();
  p.pop();
  // the side walls: the slogan, big
  p.push(w / 2, 0, 0, PI / 2);
  signAt(W, 'LIBERAL ȘI MUNCITOR.\nAMÂNDOUĂ.', 'plmPoster', 2.3, 0.85, -1.95, 2.3, 0.03, { px: 56, back: false });
  p.pop();
  p.push(-w / 2, 0, 0, -PI / 2);
  signAt(W, 'PLM — 34 DE ANI\nÎN SLUJBA COMUNEI\n(ȘI A PRIMĂRIEI)', 'plmPoster', 2.2, 0.9, 1.95, 2.3, 0.03, { px: 52, back: false });
  p.pop();
  // the flag, at the front corner
  p.push(w / 2 + 1.4, 0, d / 2 + 1.2, 0); flagpole(W, { color: PLM_C }); p.pop();
  return info.door;
}

export function pnmBody(W) {
  const p = W.p;
  const { w, d } = PARTIES.pnm;
  const info = P.house(W, { w, d, h: 3.0, wall: 0xdfe3d6, band: PNM_C, plinth: 0x4a4a42, roof: 'tiles', roofColor: 0x5a4a3a, roofType: 'gable', door: { side: 'front', at: 0 }, windows: { front: 4, back: 2, left: 1, right: 1 }, lit: 0.9, frame: PNM_C, chimney: true, doorColor: PNM_C, bars: true });
  p.push(0, 0, d / 2, 0);
  signAt(W, 'PARTIDUL NAȚIONAL MUNCITORESC', 'pnm', 4.4, 0.5, 0, 2.95, 0.12, { px: 64 });
  signAt(W, 'PARTIDUL NAȚIONAL MUNCITORESC\nFiliala Borcanu de Jos\nPreședinte: Căpitan (r.) Claudiu V. Todor\nProgram: 8:00 – 21:00 (fix)', 'plaque', 0.9, 0.5, 1.15, 1.55, 0.06, { px: 40, back: false });
  p.push(3.9, 2.25, 0.08, 0); emblemPNM(W, 0.45); p.pop();
  signAt(W, 'CLAUDIU V. TODOR\nORDINE. DISCIPLINĂ.\nASFALT.', 'pnmPoster', 0.7, 0.72, -1.3, 1.4, 0.03, { px: 44, back: false });
  signAt(W, 'V.\nDE LA\nVICTORIE', 'pnm', 0.5, 0.6, -3.9, 1.5, 0.03, { px: 48, back: false });
  p.pop();
  p.push(w / 2, 0, 0, PI / 2);
  signAt(W, 'NAȚIONAL ȘI MUNCITOR.\nNU LIBERAL.', 'pnmPoster', 2.2, 0.8, -1.95, 2.2, 0.03, { px: 56, back: false });
  p.pop();
  p.push(-w / 2, 0, 0, -PI / 2);
  signAt(W, 'UN DRUM. O ȚARĂ.\nUN CĂPITAN.', 'pnmPoster', 2.2, 0.8, 1.95, 2.2, 0.03, { px: 56, back: false });
  p.pop();
  p.push(-(w / 2 + 1.4), 0, d / 2 + 1.2, 0); flagpole(W, { color: PNM_C, pnm: true }); p.pop();
  return info.door;
}

// a strip of gravel from each door to the lane
export function paintParties(ctx) {
  ctx.fillStyle = 'rgba(150,140,118,0.8)';
  for (const B of Object.values(PARTIES)) {
    const fx = Math.sin(B.rot), fz = Math.cos(B.rot), rx = Math.cos(B.rot), rz = -Math.sin(B.rot);
    const f0 = B.d / 2, f1 = B.d / 2 + 4.3, hw = 1.2;
    const pts = [[-hw, f0], [hw, f0], [hw, f1], [-hw, f1]].map(([a, b]) => [B.x + rx * a + fx * b, B.z + rz * a + fz * b]);
    ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill();
  }
}

export function buildParties(W) {
  registerPartyInteriors();
  const p = W.p;
  const place = (B, fn) => { p.push(B.x, W.groundMin(B.x, B.z, B.rot, B.w, B.d), B.z, B.rot); const r = fn(); p.pop(); return r; };
  const plm = place(PARTIES.plm, () => plmBody(W));
  W.doors.push({ lot: 'plm', pos: plm.pos, spawn: plm.spawn, yawIn: plm.yawIn, interior: 'plm', owner: 'primar', name: PARTIES.plm.name });
  const pnm = place(PARTIES.pnm, () => pnmBody(W));
  W.doors.push({ lot: 'pnm', pos: pnm.pos, spawn: pnm.spawn, yawIn: pnm.yawIn, interior: 'pnm', owner: 'claudiu', name: PARTIES.pnm.name });
}

// ---------------------------------------------------------------- inside
let registered = false;
function registerPartyInteriors() {
  if (registered || !G.cells) return;
  registered = true;
  const cells = G.cells;

  // ---- the PLM: a desk under the Mayor's portrait, chairs for the faithful, the ballot box, the flour
  cells.register(mkCell('plm', 'Sediul Partidului Liberal Muncitoresc', { owner: 'primar', env: { ambient: 0xd8c8a8, ground: 0x3a3020, intensity: 1.25, fog: 0x0e0c0a, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4, z0: -3, x1: 4, z1: 3, h: 3.0, wall: 'wallRoller', wallColor: 0xf4e4c8, floor: 'linoleum', floorColor: 0xc89a60 });
    exitDoor(W, cell, 0, 3.1, PI, 'Ulița Prunilor');
    for (const x of [-2.6, 2.6]) winIn(W, x, 3.09, PI, { curtain: true });
    winIn(W, 3.99, 0.4, -PI / 2, { curtain: true });
    winIn(W, -3.99, 0.4, PI / 2, { curtain: true });
    // the president's desk, his chair, the telephone, the stamp
    p.push(0, 0, -1.9, 0); F.desk(W, { papers: true }); p.pop();
    p.push(0, 0, -2.62, 0); F.chair(W, { color: 0x5a2a1a }); p.pop();
    p.box('paint', 0.22, 0.1, 0.18, -0.5, 0.78, -1.95, { color: PLM_C });
    p.box('paint', 0.07, 0.09, 0.07, 0.55, 0.78, -1.75, { color: 0x2a2a2a });
    // the wall behind: the portrait of the Mayor, the emblem, the flag
    p.push(0, 0, -2.98, 0);
    p.box('gold', 0.78, 0.98, 0.04, 0, 1.45, 0.02, { color: 0xc8a040, cast: false });
    p.box('paint', 0.64, 0.84, 0.045, 0, 1.52, 0.025, { color: 0x6a5a4a, cast: false });
    p.sphere('paint', 0.17, 0, 2.08, 0.06, { sx: 0.9, sy: 1.1, sz: 0.3, color: 0xe2b496, cast: false });   // a face, in oils
    p.box('paint', 0.36, 0.06, 0.02, 0, 2.0, 0.11, { color: 0x1a1a1a, cast: false });                       // the moustache
    p.box('paint', 0.5, 0.42, 0.04, 0, 1.55, 0.06, { color: 0x3a3a42, cast: false });                        // the suit
    p.box('paint', 0.06, 0.32, 0.01, 0, 1.6, 0.085, { color: 0x8a1a2a, cast: false });                       // the tie
    signAt(W, 'PRIMARUL PĂTLĂGEANU', 'plaque', 0.7, 0.12, 0, 1.0, 0.06, { px: 40, back: false });
    p.push(2.2, 2.25, 0.03, 0); emblemPLM(W, 0.38); p.pop();
    p.push(-2.2, 2.25, 0.03, 0); emblemPLM(W, 0.38); p.pop();
    p.pop();
    p.push(-3.55, 0, -2.6, 0.5);
    p.cyl('metal', 0.03, 0.03, 2.3, 0, 0, 0, { seg: 6, color: 0xc8c8c4, col: true });
    p.box('cloth', 0.9, 0.6, 0.02, 0.47, 1.55, 0, { color: PLM_C, cast: false });
    p.push(0.47, 1.6, 0.02, 0); emblemPLM(W, 0.2); p.pop();
    p.pop();
    // the chairs of the faithful, in rows
    for (const z of [0.1, 1.2]) for (const x of [-2.4, -0.8, 0.8, 2.4]) { p.push(x, 0, z, PI); F.chair(W, { color: 0x8a5a2a }); p.pop(); }
    // the ballot box, on its own table, already working
    p.push(3.15, 0, -1.6, -PI / 2);
    p.box('wood', 0.9, 0.72, 0.6, 0, 0, 0, { color: 0x6a4a2a, col: true });
    p.box('glass', 0.5, 0.45, 0.4, 0, 0.72, 0, { color: 0xd8e4ea, cast: false });
    for (let i = 0; i < 6; i++) p.box('paint', 0.3, 0.008, 0.22, (i % 2) * 0.04 - 0.02, 0.73 + i * 0.012, 0.0, { ry: i * 0.3, color: 0xf2eee4, cast: false });
    p.box('metal', 0.52, 0.03, 0.42, 0, 1.17, 0, { color: 0x6a6a68, cast: false });
    p.box('paint', 0.22, 0.012, 0.03, 0, 1.2, 0, { color: 0x1a1a1a, cast: false });
    signAt(W, 'URNA', 'plm', 0.3, 0.1, 0, 0.98, 0.205, { px: 36, back: false });
    p.pop();
    // the flour for the voters, and the ceaun for the election ciorbă
    p.push(-3.25, 0, -1.0, 0.2); P.sack(W); p.pop();
    p.push(-3.25, 0, -0.35, -0.1); P.sack(W); p.pop();
    p.push(-3.2, 0.62, -0.7, 0.4); P.sack(W); p.pop();
    p.push(-3.98, 0, -0.7, PI / 2); signAt(W, 'FĂINĂ — CADOU ELECTORAL\n1 PUNGĂ / ALEGĂTOR\n(INCLUSIV DECEDAȚI)', 'paper', 0.9, 0.42, 0, 1.75, 0.02, { px: 36, back: false }); p.pop();
    pot(W, 3.2, 0, 2.2, 0.36, 'fonta');
    cell.col.addCircle(3.2, 2.2, 0.42, 0, 0.8);
    p.push(3.98, 0, 1.8, -PI / 2); signAt(W, 'CIORBA ELECTORALĂ\nSE SERVEȘTE\nÎN ZIUA VOTULUI', 'plmPoster', 0.8, 0.5, 0, 1.75, 0.02, { px: 40, back: false }); p.pop();
    p.push(-3.98, 0, 1.9, PI / 2); signAt(W, 'VOTAȚI\nPĂTLĂGEANU!', 'plmPoster', 0.7, 0.8, 0, 1.6, 0.02, { px: 48, back: false }); p.pop();
    F.ceilingBulb(W, -1.6, 3.0, 0.4, { intensity: 6 });
    F.ceilingBulb(W, 1.6, 3.0, 0.4, { intensity: 6 });
    F.ceilingBulb(W, 0, 3.0, -2.0, { intensity: 5 });
    spawnItem(cell, 'listaElectorala', 0.35, 0.78, -1.82, { uid: 'plm:lista', owner: 'primar' });
    addActivator(cell, {
      pos: V(3.15, 1.0, -1.6), radius: 0.5, verb: 'Examinează Urna', sub: 'Urna de vot',
      onUse() { G.ui.notify('A ballot box with a padlock and a little window. Inside, already, a neat stack of ballots, all for the PLM, all filled in with the same pen. The election is in two years.'); },
    });
    cell.spawns.desk = { x: 0, z: -2.66, yaw: 0 };
  }));

  // ---- the PNM: Claudiu V. Todor's command post
  cells.register(mkCell('pnm', 'Sediul Partidului Național Muncitoresc', { owner: 'claudiu', env: { ambient: 0xc8d0c0, ground: 0x2a3428, intensity: 1.2, fog: 0x0b0d0a, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -3.5, z0: -3, x1: 3.5, z1: 3, h: 2.9, wall: 'wallRoller', wallColor: 0xdfe4d4, floor: 'floorBoards', floorColor: 0x9a7a58 });
    exitDoor(W, cell, 0, 3.1, PI, 'Ulița Prunilor');
    for (const x of [-2.3, 2.3]) winIn(W, x, 3.09, PI, { curtain: false });
    winIn(W, 3.49, 0.3, -PI / 2, { curtain: false });
    winIn(W, -3.49, 0.3, PI / 2, { curtain: false });
    // the desk, squared to the wall to the millimetre; the typewriter, the cap, the little flag
    p.push(0, 0, -1.9, 0); F.desk(W, { papers: false }); p.pop();
    p.push(0, 0, -2.62, 0); F.chair(W, { color: 0x2a3a2a }); p.pop();
    p.box('paint', 0.45, 0.16, 0.36, -0.35, 0.78, -1.95, { color: 0x2e3a2e });
    p.box('paint', 0.3, 0.06, 0.25, 0.45, 0.78, -1.85, { color: 0xf0ece0, cast: false });
    p.cyl('paint', 0.13, 0.15, 0.07, 0.48, 0.78, -2.1, { seg: 10, color: 0x2e4a2e });
    p.box('paint', 0.2, 0.02, 0.12, 0.48, 0.83, -2.02, { color: 0x101010, cast: false });                     // the peak of the cap
    p.cyl('metal', 0.006, 0.006, 0.25, -0.65, 0.78, -1.7, { seg: 4, color: 0x8a8a8a });
    p.box('cloth', 0.14, 0.09, 0.005, -0.58, 0.96, -1.7, { color: PNM_C, cast: false });
    // the wall behind: the portrait in uniform, the emblem, the big V.
    p.push(0, 0, -2.98, 0);
    p.box('wood', 0.74, 0.94, 0.04, -1.5, 1.5, 0.02, { color: 0x3a2a1a, cast: false });
    p.box('paint', 0.6, 0.8, 0.045, -1.5, 1.57, 0.025, { color: 0x5a6a5a, cast: false });
    p.sphere('paint', 0.16, -1.5, 2.1, 0.06, { sx: 0.9, sy: 1.1, sz: 0.3, color: 0xd8a688, cast: false });
    p.box('paint', 0.34, 0.08, 0.02, -1.5, 2.25, 0.1, { color: 0x2e4a2e, cast: false });                     // the cap, in oils
    p.box('paint', 0.5, 0.46, 0.04, -1.5, 1.58, 0.06, { color: 0x3a4a32, cast: false });                     // the uniform
    for (let i = 0; i < 3; i++) p.box('gold', 0.06, 0.04, 0.01, -1.62 + i * 0.07, 1.78, 0.085, { color: GOLD, cast: false });
    signAt(W, 'CĂPITAN (R.) CLAUDIU V. TODOR', 'plaque', 0.72, 0.12, -1.5, 1.0, 0.06, { px: 40, back: false });
    signAt(W, 'V.', 'pnm', 0.9, 0.9, 1.4, 1.75, 0.03, { px: 96, back: false });
    p.push(0, 2.35, 0.03, 0); emblemPNM(W, 0.34); p.pop();
    p.pop();
    // the map of the commune: Operațiunea Asfalt
    p.push(-3.48, 0, -0.6, PI / 2);
    signAt(W, 'HARTA COMUNEI\nOPERAȚIUNEA ASFALT\n(după alegeri)', 'paper', 1.6, 1.1, 0, 1.6, 0.02, { px: 40, back: false });
    for (let i = 0; i < 9; i++) p.sphere('paint', 0.022, -0.6 + ((i * 37) % 11) / 10 * 1.2, 1.2 + ((i * 17) % 7) / 7 * 0.7, 0.05, { color: 0xc81a1a, cast: false });
    p.pop();
    // the dartboard, with the PLM pinned on it, and three darts in the ladle
    p.push(3.48, 0, -1.2, -PI / 2);
    p.cylC('paint', 0.3, 0.3, 0.04, 0, 1.6, 0.02, { rx: PI / 2, seg: 16, color: 0x1a1a1a, cast: false });
    p.cylC('paint', 0.2, 0.2, 0.045, 0, 1.6, 0.025, { rx: PI / 2, seg: 16, color: 0xd8c8a0, cast: false });
    p.push(0, 1.6, 0.03, 0); emblemPLM(W, 0.15); p.pop();
    for (let i = 0; i < 3; i++) p.boxC('metal', 0.008, 0.008, 0.12, -0.05 + i * 0.03, 1.52 + i * 0.02, 0.1, { color: 0x8a1a1a, cast: false });
    p.pop();
    // the files, the coat, the flag, the chairs
    p.push(3.15, 0, 1.4, -PI / 2); F.filingCabinet(W); signAt(W, 'DOSARE', 'pnm', 0.4, 0.12, 0, 1.15, 0.31, { px: 36, back: false }); p.pop();
    p.push(-3.3, 0, 2.3, PI / 2); F.pegCoats(W); p.pop();
    p.push(3.05, 0, -2.6, -0.5);
    p.cyl('metal', 0.03, 0.03, 2.2, 0, 0, 0, { seg: 6, color: 0xc8c8c4, col: true });
    p.box('cloth', 0.9, 0.6, 0.02, -0.47, 1.5, 0, { color: PNM_C, cast: false });
    p.push(-0.47, 1.52, 0.02, 0); emblemPNM(W, 0.2); p.pop();
    p.pop();
    for (const x of [-1.2, 0, 1.2]) { p.push(x, 0, 0.6, PI); F.chair(W, { color: 0x3a4a3a }); p.pop(); }
    F.ceilingBulb(W, 0, 2.9, 0.2, { intensity: 7, color: 0xf0f4ff });
    F.ceilingBulb(W, 0, 2.9, -2.0, { intensity: 4, color: 0xf0f4ff });
    addActivator(cell, {
      pos: V(-3.45, 1.6, -0.6), radius: 0.8, verb: 'Citește Harta', sub: 'Operațiunea Asfalt',
      onUse() { G.ui.notify('A map of the commune, every road marked with a pin: red where it is broken, green where it will be paved. There is no green. At the bottom, smaller: «după alegeri» — after the elections.'); },
    });
    addActivator(cell, {
      pos: V(3.45, 1.6, -1.2), radius: 0.4, verb: 'Examinează Ținta', sub: 'Ținta de darts',
      onUse() { G.ui.notify('The PLM\'s ladle and hammer, pinned to a dartboard. Three darts, all in the ladle. Claudiu V. Todor does not miss; he was in logistics.'); },
    });
    cell.spawns.desk = { x: 0, z: -2.66, yaw: 0 };
  }));
}

// ---------------------------------------------------------------- for the exporter (tools/export)
// the two headquarters as they stand on Ulița Prunilor (fronts to +Z; the insides are the
// interiors plm and pnm), and their emblems and flags on their own
export const PARTY_EXPORTS = {
  buildings: [
    ['party_hq_plm', (W) => plmBody(W), 'Sediul Partidului Liberal Muncitoresc, the Mayor\'s party, on the north side of Ulița Prunilor: cream walls with an orange band, a hipped tin roof, the sign, the plaque, the ladle-and-hammer emblem, the posters («VOTAȚI PĂTLĂGEANU!»), the slogans on the side walls, a bench and the orange flag (front faces +Z; its inside is interiors/plm.glb)'],
    ['party_hq_pnm', (W) => pnmBody(W), 'Sediul Partidului Național Muncitoresc of Căpitan (r.) Claudiu V. Todor, across the lane from the PLM: grey-green walls, a dark green band, barred windows, the sign, the plaque, the eagle-with-a-jar emblem, the posters («ORDINE. DISCIPLINĂ. ASFALT.»), the «V. DE LA VICTORIE» and the green flag (front faces +Z; its inside is interiors/pnm.glb)'],
  ],
  props: [
    ['emblem_plm', (W) => { W.p.push(0, 0.5, 0, 0); emblemPLM(W, 0.5); W.p.pop(); }, 'The emblem of the Partidul Liberal Muncitoresc: a soup ladle and a hammer, crossed, gold on an orange disc 1 m across (faces +Z)'],
    ['emblem_pnm', (W) => { W.p.push(0, 0.5, 0, 0); emblemPNM(W, 0.5); W.p.pop(); }, 'The emblem of the Partidul Național Muncitoresc: an eagle holding a jar, gold on a green disc 1 m across (faces +Z)'],
    ['flag_plm', (W) => flagpole(W, { color: PLM_C }), 'The orange flag of the PLM on its 6.2 m pole, the emblem on both faces'],
    ['flag_pnm', (W) => flagpole(W, { color: PNM_C, pnm: true }), 'The green flag of the PNM on its 6.2 m pole, the emblem on both faces'],
  ],
};
