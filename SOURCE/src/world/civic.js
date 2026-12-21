// The institutions of Borcanu de Jos that were missing: the police post (one
// officer, one cell made of fence wire), the school (one classroom, three
// pupils) and Bank-Cor (one counter, three clerks, who sing).
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { buildPropGroup } from './propgroup.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addContainer, addActivator, addSwingDoor } from '../systems/interaction.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const xzw = (W, x, z) => { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; };

// where they stand (world), and which way their front door faces
export const CIVIC = {
  police: { x: 39.5, z: -7.2, rot: 0, w: 6.5, d: 5.8 },
  school: { x: -112, z: -18, rot: 0, w: 14, d: 8 },
  bank: { x: 43, z: 10.5, rot: PI, w: 9, d: 8 },
};
export const SQUARE_CHOIR = { x: -15.5, z: 15.2 };     // where the choir sings for coins, after the bank

// ---------------------------------------------------------------- ground paint
export function paintCivic(ctx) {
  const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill(); };
  // the schoolyard, and the hopscotch drawn in chalk
  poly([[-119.5, -14], [-104.5, -14], [-104.5, -3.8], [-119.5, -3.8]], 'rgba(132,116,86,0.75)');
  ctx.strokeStyle = 'rgba(236,232,220,0.85)'; ctx.lineWidth = 0.08;
  const hx = -110.2, hz = -9.5;
  for (const [x, z, w, h] of [[0, 0, 0.6, 0.6], [0, -0.6, 0.6, 0.6], [-0.3, -1.2, 0.6, 0.6], [0.3, -1.2, 0.6, 0.6], [0, -1.8, 0.6, 0.6], [-0.3, -2.4, 0.6, 0.6], [0.3, -2.4, 0.6, 0.6], [0, -3.0, 0.6, 0.6]]) ctx.strokeRect(hx + x - w / 2, hz + z - h / 2, w, h);
  ctx.beginPath(); ctx.arc(hx, hz - 3.75, 0.45, Math.PI, 0); ctx.stroke();
  // pavement in front of the police and the bank
  poly([[35.6, -4.4], [43.4, -4.4], [43.4, -2.0], [35.6, -2.0]], 'rgba(140,136,126,0.75)');
  poly([[38.2, 6.4], [47.8, 6.4], [47.8, 4.0], [38.2, 4.0]], 'rgba(140,136,126,0.75)');
}

export function buildCivic(W, veg) {
  registerCivicInteriors();
  const p = W.p;
  const place = (B, fn) => { p.push(B.x, W.groundMin(B.x, B.z, B.rot, B.w, B.d), B.z, B.rot); const r = fn(); p.pop(); return r; };
  // ---- police
  const pol = place(CIVIC.police, () => policeBody(W));
  W.doors.push({ lot: 'police', pos: pol.pos, spawn: pol.spawn, yawIn: pol.yawIn, interior: 'police', owner: 'bula', name: 'Postul de Poliție' });
  // (the patrol car, parked half on the road, as is the law, is a car now: data/cars.js — its key
  // is on Agent-șef Bulă's desk)
  // ---- school
  const sch = place(CIVIC.school, () => schoolBody(W));
  W.doors.push({ lot: 'school', pos: sch.pos, spawn: sch.spawn, yawIn: sch.yawIn, interior: 'school', owner: 'scoala', name: 'Școala Gimnazială' });
  schoolYard(W, veg);
  // ---- Bank-Cor
  const bank = place(CIVIC.bank, () => bankBody(W));
  W.doors.push({ lot: 'bank', pos: bank.pos, spawn: bank.spawn, yawIn: bank.yawIn, interior: 'bank', owner: 'bankcor', name: 'Bank-Cor' });
  W.bankFront = bank.front;
  bankOverlays(W);
}

// ---------------------------------------------------------------- the police post
export function policeBody(W) {
  const p = W.p;
  const { w, d } = CIVIC.police;
  const info = P.house(W, { w, d, h: 2.8, wall: 0xe4ecf0, band: 0x1e3f8a, plinth: 0x3a4a6a, roof: 'tin', roofColor: 0x4a5a6a, roofType: 'hip', door: { side: 'front', at: -1.6 }, windows: { front: 2, back: 1, left: 1, right: 1 }, bars: true, lit: 0.85, frame: 0xf4f4ee, chimney: false, doorColor: 0x2a3a5a });
  p.push(0, 0, d / 2, 0);
  signAt(W, 'POLIȚIA', 'blue', 1.9, 0.44, 1.1, 3.0, 0.12, { px: 56 });
  signAt(W, 'POSTUL DE POLIȚIE\nBORCANU DE JOS', 'plaque', 0.9, 0.34, -0.25, 1.6, 0.06, { px: 40, back: false });
  p.box('lamp', 0.22, 0.22, 0.22, -1.6, 2.78, 0.22, { color: 0x4070e0, cast: false });
  // the notice board of the law
  p.push(2.35, 0, 0.3, 0);
  for (const s of [-1, 1]) p.box('wood', 0.08, 1.9, 0.08, s * 0.7, 0, 0, { color: 0x4a3a2a });
  p.box('wood', 1.5, 0.9, 0.05, 0, 0.95, 0, { color: 0x6a5038 });
  signAt(W, 'CĂUTAT:\nborcanul cu\ncapac auriu', 'paper', 0.42, 0.4, -0.45, 1.42, 0.04, { px: 36, back: false });
  signAt(W, 'PIERDUT: CAPRĂ.\nRăspunde la\n«Capră».', 'paper', 0.42, 0.4, 0.05, 1.38, 0.04, { px: 36, back: false });
  signAt(W, 'NU ÎMPRUMUTAȚI\nDE LA BANK-COR', 'red', 0.44, 0.26, 0.52, 1.5, 0.04, { px: 36, back: false });
  p.pop();
  p.push(1.9, 0, 1.5, 0); P.bench(W); p.pop();
  p.pop();
  return info.door;
}


// ---------------------------------------------------------------- the school
export function schoolBody(W) {
  const p = W.p;
  const { w, d } = CIVIC.school;
  const info = P.house(W, { w, d, h: 3.2, wall: 0xf0dc9c, band: 0x7a5a38, plinth: 0x6e6a60, roof: 'tiles', roofColor: 0xb06048, door: { side: 'front', at: 0 }, windows: { front: 4, back: 3, left: 2, right: 2 }, lit: 0.6, frame: 0xf4f4ee, chimney: true, doorColor: 0x2a5a3a });
  p.push(0, 0, d / 2, 0);
  signAt(W, 'ȘCOALA GIMNAZIALĂ\n«ION BORCĂNESCU»', 'board', 3.4, 0.7, 0, 3.3, 0.12, { px: 64 });
  // the school bell, rung by hand since 1931
  p.box('metal', 0.05, 0.05, 0.4, 1.1, 2.75, 0.2, { color: 0x2a2a2a, cast: false });
  p.cone('metal', 0.14, 0.2, 1.1, 2.52, 0.4, { seg: 8, color: 0xc8a040 });
  p.pop();
  return info.door;
}

function schoolYard(W, veg) {
  const p = W.p;
  // the fence, with its gate to the road
  P.fence(W, [[-119.5, -14], [-119.5, -3.8], [-104.5, -3.8], [-104.5, -14]], 'picket', { color: 0x5a8a5a, h: 1.2, gaps: [{ i: 1, at: 0.5, w: 2.6 }] });
  // the flag
  const fx = -117.6, fz = -6.4, fy = W.ground(fx, fz);
  p.push(fx, fy, fz, 0);
  p.cyl('metal', 0.06, 0.07, 7.2, 0, 0, 0, { seg: 6, color: 0xe8e8e8, col: true });
  for (const [k, c] of [[0, 0x002b7f], [1, 0xfcd116], [2, 0xce1126]]) p.box('cloth', 0.42, 0.9, 0.02, 0.27 + k * 0.42, 6.1, 0, { color: c, cast: false });
  p.pop();
  // the basketball hoop, older than the ball
  const bx = -106.8, bz = -8.6, by = W.ground(bx, bz);
  p.push(bx, by, bz, -PI / 2);
  p.box('metal', 0.12, 3.0, 0.12, 0, 0, -0.6, { color: 0x4a6a8a, col: true });
  p.box('metal', 0.08, 0.08, 0.7, 0, 2.95, -0.3, { color: 0x4a6a8a, cast: false });
  p.box('paint', 1.2, 0.8, 0.04, 0, 2.7, 0.05, { color: 0xf0f0ea });
  p.box('paint', 0.5, 0.36, 0.045, 0, 2.82, 0.05, { color: 0xc83a2a, cast: false });
  p.cyl('metal', 0.23, 0.23, 0.03, 0, 2.9, 0.33, { seg: 10, open: true, color: 0xe06020, cast: false });
  p.pop();
  // the board with the motto, and two benches for the parents who wait
  p.push(-113.6, W.ground(-113.6, -4.6), -4.6, 0);
  P.postSign(W, 'ÎNVĂȚĂTURA E LUMINĂ.\nZACUSCA E VITAMINĂ.', 'white', 1.9, 0.5, { height: 1.7 });
  p.pop();
  for (const [x, z, r] of [[-118.4, -10.5, PI / 2], [-105.6, -12.4, -PI / 2]]) { p.push(x, W.ground(x, z), z, r); P.bench(W); p.pop(); }
  veg.tree('walnut', -108.6, -4.9, W.ground(-108.6, -4.9), { s: 0.75 });
}

// ---------------------------------------------------------------- Bank-Cor
export function bankBody(W) {
  const p = W.p;
  const { w, d } = CIVIC.bank;
  const info = P.house(W, { w, d, h: 3.3, wall: 0xdde6ee, band: 0x1a3a6a, plinth: 0x4a4a52, roof: 'tin', roofColor: 0x3a4a5a, roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 0, back: 2, left: 2, right: 2 }, lit: 0.9, frame: 0x2a2a30, chimney: false, bars: true, awning: true, awningColor: 0x1a3a6a, doorColor: 0x2a2a34 });
  p.push(0, 0, d / 2, 0);
  // the glass front of a bank that believed in the future (1996)
  for (const x of [-2.6, 2.6]) {
    p.box('paint', 2.5, 2.1, 0.08, x, 0.75, 0.0, { color: 0x2a2a30, cast: false });
    p.quad('window', 2.3, 1.9, x, 1.8, 0.06, { cast: false, uv: [2, 2] });
  }
  signAt(W, 'BANCA CORALĂ DE CREDIT RURAL\nfondată 1996 · «Creditul e muzică»', 'plaque', 2.3, 0.4, 0, 3.14, 0.08, { px: 44, backColor: 0x2a2a30 });
  signAt(W, 'PROGRAM: 9:00 – 17:00\nSE CÂNTĂ ÎN SURDINĂ', 'paper', 0.62, 0.3, -1.2, 1.55, 0.08, { px: 40, back: false });
  // the cash machine, out of order since the euro
  p.box('paint', 0.62, 0.95, 0.22, 4.05, 0.85, 0.11, { color: 0x6a7a8a });
  p.box('paint', 0.36, 0.26, 0.02, 4.05, 1.4, 0.23, { color: 0x102030, cast: false });
  p.box('paint', 0.3, 0.2, 0.05, 4.05, 1.02, 0.24, { color: 0x3a3a40, cast: false });
  signAt(W, 'BANCOMAT\nDEFECT', 'paper', 0.34, 0.2, 4.05, 1.72, 0.23, { px: 36, back: false });
  p.pop();
  const front = p.world(0, 0, d / 2, new THREE.Vector3());
  return { ...info.door, front };
}

// the neon that sings, and the planks that end the song
function bankOverlays(W) {
  const B = CIVIC.bank;
  const y = W.groundMin(B.x, B.z, B.rot, B.w, B.d);
  const make = (fn) => { const g = buildPropGroup(fn); g.position.set(B.x, y, B.z); g.rotation.y = B.rot; W.cell.group.add(g); return g; };
  // out in front of the eaves, on two brackets, so the roof does not eat its bottom half
  const neon = make((w) => {
    signAt(w, 'BANK-COR ♪', 'neon', 2.6, 0.62, 0, 4.2, B.d / 2 + 0.66, { px: 72 });
    for (const s of [-1, 1]) {
      w.p.box('metal', 0.05, 0.05, 0.7, s * 1.0, 3.95, B.d / 2 + 0.3, { color: 0x3a3a3a, cast: false });
      w.p.box('metal', 0.05, 0.75, 0.05, s * 1.0, 3.85, B.d / 2 + 0.63, { color: 0x3a3a3a, cast: false });
    }
    w.p.box('metal', 2.7, 0.7, 0.04, 0, 3.85, B.d / 2 + 0.62, { color: 0x101014, cast: false });
  });
  const broke = make((w) => {
    const p = w.p;
    for (const [r, yy] of [[0.5, 1.7], [-0.45, 1.2]]) p.box('wood', 1.7, 0.16, 0.05, 0, yy, B.d / 2 + 0.16, { rz: r, color: 0x8a6a48 });
    signAt(w, 'FALIMENT', 'red', 1.3, 0.34, 0, 2.25, B.d / 2 + 0.2, { px: 56 });
    signAt(w, 'Corul cântă acum la nunți,\nbotezuri și înmormântări.\nÎntrebați în piață.', 'paper', 0.8, 0.42, 1.3, 1.4, B.d / 2 + 0.1, { px: 36, back: false });
  });
  W.cell.updaters.push({ t: 0, update(dt) { this.t -= dt; if (this.t > 0) return; this.t = 0.5; const b = !!G.flags.bankBankrupt; broke.visible = b; neon.visible = !b; } });
}

// ---------------------------------------------------------------- interiors
let registered = false;
function registerCivicInteriors() {
  if (registered || !G.cells) return;
  registered = true;
  const cells = G.cells;
  const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);

  // ---- the police post: a desk, a typewriter, a cell made of fence wire
  cells.register(mkCell('police', 'Postul de Poliție', { owner: 'bula', env: { ambient: 0xb8c0c8, ground: 0x3a3c40, intensity: 1.2, fog: 0x0c0d0e, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -3.5, z0: -3, x1: 3.5, z1: 3, h: 2.8, wall: 'wallRoller', wallColor: 0xdfe6ea, floor: 'linoleum', floorColor: 0x8a9a8a });
    exitDoor(W, cell, -1.6, 3.1, PI, 'Borcanu de Jos');
    winIn(W, 1.1, 3.09, PI, { curtain: false });
    winIn(W, 3.49, -1.6, -PI / 2, { curtain: false });
    // the officer's desk
    p.push(1.4, 0, 0.2, 0); F.desk(W, { papers: true }); p.pop();
    p.push(1.4, 0, -0.62, 0); F.chair(W, { color: 0x2a2a34 }); p.pop();
    p.push(1.4, 0, 1.15, PI); F.chair(W, { color: 0x6a5a4a }); p.pop();
    p.box('paint', 0.45, 0.16, 0.36, 0.95, 0.78, 0.1, { color: 0x3a3a3a });                  // the typewriter
    p.box('paint', 0.22, 0.1, 0.18, 1.95, 0.78, 0.05, { color: 0xb02020 });                  // the red telephone
    p.push(3.35, 0, -1.4, -PI / 2); F.filingCabinet(W); p.pop();
    p.push(3.35, 0, -0.75, -PI / 2); F.filingCabinet(W); p.pop();
    p.push(3.15, 0, 1.6, -PI / 2); p.box('wood', 0.5, 0.75, 0.5, 0, 0, 0, { color: 0x5a4a3a, col: true }); p.box('paint', 0.22, 0.3, 0.2, 0, 0.75, 0, { color: 0x1a1a1a }); p.pop(); // the coffee machine, and its stand
    p.push(1.4, 0, -2.98, 0); F.photoFrame(W, 0, 1.95, { color: 0x8a8a7a }); signAt(W, 'HARTA COMUNEI', 'paper', 1.2, 0.8, 1.1, 1.55, 0.02, { px: 40, back: false }); p.pop();
    p.push(3.48, 0, 0.6, -PI / 2); signAt(W, 'REGULAMENT:\n1. Nu se fură.\n2. Dacă se fură,\nse aduce înapoi.\n3. Cafeaua e a mea.', 'paper', 0.8, 0.8, 0, 1.6, 0.02, { px: 36, back: false }); p.pop();
    F.ceilingBulb(W, 1.2, 2.8, 0.4, { intensity: 7, color: 0xe8f0ff });
    F.ceilingBulb(W, -2.0, 2.8, -1.7, { intensity: 4, color: 0xe8f0ff });
    // ---- the cell: two walls of chain-link fence on a frame of pipes, and a door of the same
    const x0 = -3.5, x1 = -0.6, z0 = -3, z1 = -0.5, H = 2.5;
    const wire = (L, cx, cz, ry) => p.quad('wireMesh', L, H, cx, H / 2, cz, { ry, uv: [L * 2.6, H * 2.6], cast: false, color: 0xd8d8d0 });
    const post = (x, z) => p.box('metal', 0.06, H + 0.05, 0.06, x, 0, z, { color: 0x6a6a68 });
    wire(-2.55 - x0, (x0 - 2.55) / 2, z1, 0);                 // front, left of the door
    wire(x1 - -1.55, (x1 + -1.55) / 2, z1, 0);                // front, right of the door
    wire(z1 - z0, x1, (z0 + z1) / 2, PI / 2);                 // the side
    for (const [x, z] of [[x0 + 0.03, z1], [-2.55, z1], [-1.55, z1], [x1, z1], [x1, z0 + 0.03]]) post(x, z);
    p.box('metal', x1 - x0, 0.05, 0.05, (x0 + x1) / 2, H, z1, { color: 0x6a6a68 });
    p.box('metal', 0.05, 0.05, z1 - z0, x1, H, (z0 + z1) / 2, { color: 0x6a6a68 });
    cell.col.addBox(x0, 0, z1 - 0.04, -2.55, H, z1 + 0.04);
    cell.col.addBox(-1.55, 0, z1 - 0.04, x1, H, z1 + 0.04);
    cell.col.addBox(x1 - 0.04, 0, z0, x1 + 0.04, H, z1);
    cell.col.addBox(x0, H, z0, x1, H + 0.3, z1);              // no climbing out over the top
    addSwingDoor(cell, {
      id: 'policeCell', x: -2.55, y: 0, z: z1, rot: 0, w: 1.0, h: H - 0.05, mat: 'wireMesh', color: 0xd8d8d0, uv: [2.6, 6.4], thick: 0.03, swing: -1.5,
      sub: 'Celula (plasă de gard)',
      locked: () => (G.flags.jailed ? { msg: 'Locked. The padlock is from Costel\'s garage and the key is in Agentul Bulă\'s pocket, next to a sandwich.' } : null),
    });
    p.push(-2.45, 0, -2.5, PI / 2); F.bed(W, { w: 0.8, l: 1.9, wood: 0x5a5a58 }); p.pop();
    p.cyl('metal', 0.16, 0.13, 0.3, -1.05, 0, -2.6, { seg: 8, color: 0x6a6a6a, col: true });
    signAt(W, 'IIII IIII IIII II\nAICI A STAT GICĂ\n1998 — 1998', 'stone', 1.1, 0.5, -2.0, 1.45, -2.98, { px: 40, back: false });
    cell.spawns.jail = { x: -2.0, y: 0, z: -1.5, yaw: 0 };
    item(cell, 'bookPoliceLog', 0.9, 0.78, 0.35, { uid: 'police:log', owner: 'bula' });
    item(cell, 'cheiePolitie', 1.3, 0.78, 0.2, { rot: 0.5, uid: 'police:carKey', owner: 'bula' });      // MAI 10871, outside (data/cars.js)
    addContainer(cell, { id: 'police:evidence', name: 'Dulapul cu Probe', ro: 'Probele', pos: V(3.35, 0.7, -1.1), radius: 0.6, owner: 'bula', contents: [['jarSuspicious', 1], ['cigarettes', 1], ['horseshoe', 1], ['moneyPile', 1]] });
  }));

  // ---- the school: one classroom, three pupils, one map, one stove
  cells.register(mkCell('school', 'Școala Gimnazială «Ion Borcănescu»', { owner: 'scoala', env: { ambient: 0xc8c0a8, ground: 0x3a3428, intensity: 1.25, fog: 0x0e0c0a, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4.5, z0: -4, x1: 4.5, z1: 4, h: 3.2, wall: 'wallRoller', wallColor: 0xe8e4c8, floor: 'floorBoards', floorColor: 0xb89870 });
    exitDoor(W, cell, 2.9, 4.1, PI, 'Borcanu de Jos');
    for (const z of [-1.8, 1.8]) { winIn(W, -4.49, z, PI / 2, { curtain: true }); winIn(W, 4.49, z, -PI / 2, { curtain: true }); }
    // the platform, the catedra and the blackboard
    p.box('floorBoards', 9, 0.18, 1.8, 0, 0, -3.1, { color: 0x9a7a58, tm: 2, cast: false });
    cell.col.addBox(-4.5, 0, -4, 4.5, 0.18, -2.2);
    p.push(1.6, 0.18, -2.9, 0); F.desk(W, { papers: true }); p.pop();
    p.push(1.6, 0.18, -3.65, 0); F.chair(W, { color: 0x5a3a20 }); p.pop();
    p.box('paint', 3.7, 1.5, 0.05, -0.9, 0.95, -3.97, { color: 0x5a3a20, cast: false });
    signAt(W, 'Marți\nLecția: ZACUSCA ȘI ISTORIA NOASTRĂ\n1. Ardeii   2. Vinetele   3. Răbdarea\nTemă: un borcan, de acasă.', 'chalk', 3.5, 1.3, -0.9, 1.7, -3.93, { px: 48, back: false });
    p.box('paint', 1.0, 0.04, 0.08, -0.9, 0.95, -3.9, { color: 0xe8e4d8, cast: false });     // chalk on the ledge
    // the globe on the catedra, and the abacus
    p.cyl('wood', 0.03, 0.08, 0.12, 2.1, 0.96, -2.95, { seg: 6, color: 0x5a3a20 });
    p.sphere('paint', 0.16, 2.1, 1.24, -2.95, { color: 0x3a7ab0, detail: 1 });
    p.push(-3.6, 0.18, -3.6, 0.6);
    p.box('wood', 0.6, 0.5, 0.05, 0, 0.6, 0, { color: 0x6a4a2a });
    for (let r = 0; r < 5; r++) for (let k = 0; k < 6; k++) p.sphere('paint', 0.025, -0.2 + k * 0.05, 0.7 + r * 0.08, 0.03, { color: [0xc83a2a, 0xe8c040, 0x3a8a4a, 0x3a6aa8, 0xf0f0f0][r], cast: false });
    p.pop();
    // pupils' benches: three rows, two columns; the bench is part of the desk
    const banca = (x, z) => {
      p.push(x, 0, z, 0);
      p.box('wood', 1.25, 0.05, 0.42, 0, 0.58, 0, { color: 0x6a4a2a });
      p.box('wood', 1.25, 0.4, 0.04, 0, 0.18, -0.2, { color: 0x5a3a20 });
      p.box('wood', 1.25, 0.04, 0.3, 0, 0.32, 0.46, { color: 0x6a4a2a });
      for (const s of [-1, 1]) { p.box('wood', 0.05, 0.58, 0.05, s * 0.58, 0, -0.18, { color: 0x3a2a1a, cast: false }); p.box('wood', 0.05, 0.32, 0.05, s * 0.58, 0, 0.55, { color: 0x3a2a1a, cast: false }); }
      p.pop();
      cell.col.addBox(x - 0.63, 0, z - 0.22, x + 0.63, 0.62, z + 0.62);
    };
    for (const x of [-1.9, 1.9]) for (const z of [-0.8, 0.8, 2.4]) banca(x, z);
    // the stove, the map, the pegs, the drawings, a plant that has seen things
    p.push(-4.1, 0, 3.4, PI / 2); F.teracota(W); p.pop();
    p.push(-4.48, 0, 0.0, PI / 2); signAt(W, 'ROMÂNIA\n(harta fizică)', 'forest', 1.6, 1.1, 0, 1.75, 0.02, { px: 48, back: false }); p.pop();
    p.push(4.2, 0, 3.4, -PI / 2); F.pegCoats(W); p.pop();
    const draw = [0xe8c040, 0x3a8a4a, 0xc83a2a, 0x3a6aa8, 0xe86a20];
    for (let i = 0; i < 5; i++) p.quad('paint', 0.42, 0.32, 4.47, 1.9, -2.4 + i * 0.55, { ry: -PI / 2, color: draw[i], cast: false, rz: (i % 2 ? 0.06 : -0.05) });
    for (let i = 0; i < 4; i++) { p.push(-2.6 + i * 1.1, 0, -3.97, 0); F.photoFrame(W, 0, 2.55, { color: 0x7a6a5a }); p.pop(); }
    p.push(3.9, 0.18, -3.5, 0); p.cyl('paint', 0.2, 0.15, 0.35, 0, 0, 0, { color: 0xb05a30, seg: 7, col: true }); p.sphere('leaves', 0.38, 0, 0.7, 0, { color: 0x4a7a3a }); p.pop();
    F.ceilingBulb(W, -1.8, 3.2, 0.4, { intensity: 6 });
    F.ceilingBulb(W, 1.8, 3.2, 0.4, { intensity: 6 });
    F.ceilingBulb(W, 0, 3.2, -2.8, { intensity: 5 });
    addActivator(cell, { pos: V(-0.9, 1.7, -3.85), radius: 1.0, verb: 'Citește Tabla', sub: 'Lecția de azi', onUse() { G.ui.notify('«Zacusca și istoria noastră. 1. Ardeii. 2. Vinetele. 3. Răbdarea.» Below, in a child\'s hand: «4. Fasolea» — crossed out three times, and a note: «SĂ NU MAI SCRII ASTA, IONUȚ».'); } });
    item(cell, 'bookSchool', 1.3, 0.96, -2.85, { uid: 'school:catalog', owner: 'scoala' });
    item(cell, 'chalk', -0.6, 0.99, -3.88, { uid: 'school:chalk', owner: 'scoala' });
    cell.desks = { ionut: [-2.2, 1.24], maricica: [1.6, -0.36], gigel: [-1.6, 2.84] };
  }));

  // ---- Bank-Cor: three windows, three clerks, one vault, one harmony
  cells.register(mkCell('bank', 'Bank-Cor', { owner: 'bankcor', env: { ambient: 0xc0c8d0, ground: 0x30343a, intensity: 1.25, fog: 0x0c0d10, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4, z0: -3.5, x1: 4, z1: 3.5, h: 3.2, wall: 'wallRoller', wallColor: 0xd8e2ea, floor: 'kitchenTiles', floorColor: 0xc8c8c0, floorTm: 1.2 });
    exitDoor(W, cell, 0, 3.6, PI, 'Borcanu de Jos');
    winIn(W, -2.6, 3.59, PI, { w: 2.0, h: 1.6, y: 0.8, curtain: false });
    winIn(W, 2.6, 3.59, PI, { w: 2.0, h: 1.6, y: 0.8, curtain: false });
    // the counter with its glass and three windows
    p.push(0, 0, -0.9, 0); F.counter(W, 6.6, { color: 0x3a4a5a, top: 0x8a8a84 }); p.pop();
    p.box('glass', 6.6, 1.0, 0.03, 0, 1.06, -0.82, { color: 0xb8c8d8, cast: false });
    for (let i = 0; i < 4; i++) p.box('metal', 0.05, 1.0, 0.05, -3.3 + i * 2.2, 1.06, -0.82, { color: 0x6a6a68, cast: false });
    for (let i = 0; i < 3; i++) {
      const x = -2.2 + i * 2.2;
      p.box('metal', 0.46, 0.03, 0.36, x, 1.05, -0.8, { color: 0x9a9a96, cast: false });   // the money tray under the glass
      p.box('paint', 0.4, 0.008, 0.3, x, 1.074, -0.8, { color: 0x6a6a66, cast: false });
      signAt(W, `GHIȘEUL ${i + 1}`, 'blue', 0.7, 0.18, x, 2.25, -0.8, { px: 36, back: false });
    }
    cell.col.addBox(-3.3, 0, -0.84, 3.3, 2.1, -0.8);
    // behind: the vault, the music stand, the diploma
    p.push(0, 0, -3.48, 0);
    p.cylC('metal', 1.0, 1.0, 0.14, 0, 1.25, 0.07, { rx: PI / 2, seg: 16, color: 0x8a8a86 });
    p.cylC('metal', 0.82, 0.82, 0.15, 0, 1.25, 0.08, { rx: PI / 2, seg: 16, color: 0x9a9a96 });
    for (let k = 0; k < 3; k++) p.boxC('metal', 0.9, 0.06, 0.06, 0, 1.25, 0.2, { rz: k * PI / 3, color: 0x4a4a48 });
    signAt(W, 'DIPLOMĂ — LOCUL I\nFestivalul Coral\nJudețean, 1987', 'plaque', 0.95, 0.56, 2.4, 1.9, 0.02, { px: 40, back: false });
    p.pop();
    p.push(-2.9, 0, -2.6, 0.3);
    p.cyl('metal', 0.02, 0.02, 1.15, 0, 0, 0, { seg: 4, color: 0x1a1a1a });
    p.box('metal', 0.5, 0.36, 0.02, 0, 1.15, 0.0, { rx: -0.35, color: 0x1a1a1a });
    p.box('paint', 0.42, 0.3, 0.01, 0, 1.16, 0.015, { rx: -0.35, color: 0xf0ece0, cast: false });
    p.pop();
    // the waiting room: chairs, a plant, the queue ticket machine, posters
    for (let i = 0; i < 4; i++) { p.push(-3.6, 0, 0.6 + i * 0.7, PI / 2); F.chair(W, { color: 0x2a4a6a }); p.pop(); }
    p.push(3.5, 0, 2.9, 0); p.cyl('paint', 0.22, 0.17, 0.4, 0, 0, 0, { color: 0xb05a30, seg: 7, col: true }); p.sphere('leaves', 0.45, 0, 0.8, 0, { color: 0x3a7a3a }); p.pop();
    p.push(3.4, 0, 0.6, -PI / 2); p.cyl('metal', 0.03, 0.03, 1.1, 0, 0, 0, { seg: 5, color: 0x6a6a6a }); p.box('paint', 0.3, 0.32, 0.22, 0, 1.1, 0, { color: 0xd84a20 }); p.pop();
    p.push(3.98, 0, 1.6, -PI / 2);
    signAt(W, 'CREDITE RAPIDE\nPÂNĂ LA 7 ZILE\nDOBÂNDĂ ARMONIOASĂ', 'red', 1.2, 0.8, 0, 1.75, 0.02, { px: 48, back: false });
    p.pop();
    p.push(-3.98, 0, -0.1, PI / 2);
    signAt(W, 'NU ÎNTÂRZIAȚI CU RATA.\nRELU ȘI FERI NU CÂNTĂ.', 'paper', 1.1, 0.42, 0, 1.75, 0.02, { px: 40, back: false });
    p.pop();
    F.ceilingBulb(W, -2, 3.2, 1.5, { intensity: 6, color: 0xeef4ff });
    F.ceilingBulb(W, 2, 3.2, 1.5, { intensity: 6, color: 0xeef4ff });
    F.ceilingBulb(W, 0, 3.2, -2.2, { intensity: 6, color: 0xeef4ff });
    addActivator(cell, {
      pos: V(3.4, 1.25, 0.6), radius: 0.3, verb: 'Ia un Bon de Ordine', sub: 'Aparatul de bonuri',
      onUse() { G.flags.bankTicket = (G.flags.bankTicket || 0) + 1; G.audio?.play('page'); G.ui.notify(`Bon nr. ${String(G.flags.bankTicket).padStart(3, '0')}. You are the only customer. "PLEASE WAIT", says the screen, in four-part harmony.`); },
    });
    addActivator(cell, {
      pos: V(0, 1.25, -3.3), radius: 1.0, verb: 'Examinează Seiful', sub: 'Seiful Bank-Cor',
      onUse() { G.ui.notify(G.flags.bankBankrupt ? 'The vault is open. Inside: a tuning fork, three bow ties and a receipt for a bus season ticket. That was the bank.' : 'A vault door, painted to look heavier than it is. Somebody has scratched a C major chord on the handle.'); },
    });
  }));

  // being taken in: a night in the cell of fence wire
  events.on('arrest', () => arrest());
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
let arresting = false;

// Taken in: the shop window (if any) closes, the screen goes dark, and you wake
// up at half past seven behind the fence wire.
async function arrest() {
  if (arresting || G.flags.jailed) return;
  arresting = true;
  try {
    await sleep(900);                                  // let the witness finish the sentence
    if (G.mode === 'ui') G.ui.closeAll();
    for (let i = 0; i < 40 && G.mode !== 'play'; i++) await sleep(100);
    if (G.mode !== 'play' || G.player.dead) return;
    await lockUp(true);
    G.stats.arrests = (G.stats.arrests || 0) + 1;
    G.ui.notify('Agent-șef Bulă brought you in: a theft, and no money for the fine. You spent the night behind the fence wire. Talk to him to get out.', 'bad');
    G.achieve?.('jailed');
  } finally { arresting = false; }
}

async function lockUp(overnight) {
  G.mode = 'cutscene';
  await G.ui.fadeOut(0.6);
  G.player.mount?.unmount?.();
  G.flags.jailed = true;
  G.doors.policeCell = false;
  G.cells.activate('police', 'jail');
  events.emit('cell:entered', { cell: G.cells.current });
  if (overnight) {
    const h = G.clock.hours;
    G.clock.advance(h < 7 ? 7.5 - h : 24 - h + 7.5);
    G.player.drunk = 0;
    G.player.health = G.player.maxHealth;
  }
  await sleep(300);
  G.mode = 'play';
  await G.ui.fadeIn(0.8);
  G.ui.relock?.();
}

// what Agent-șef Bulă can do about it
G.police = {
  async lockMeIn() {
    if (G.flags.jailed) return;
    await lockUp(false);
    G.ui.notify('Agent-șef Bulă closes the padlock, solemnly, and goes back to his sandwich. Talk to him when you have had enough.');
    G.achieve?.('jailed');
  },
  release() {
    if (!G.flags.jailed) return;
    G.flags.jailed = false;
    G.doors.policeCell = true;
    G.audio?.play('unlock');
  },
};
