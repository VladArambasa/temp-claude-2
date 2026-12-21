// THE ȘAPCA. A franchise shop, opened by the Mayor «to bring choice to the commune» — that is, to
// close Tanti Leni's Magazin Mixt — and run by his wife, Doamna Rodica Pătlăgeanu. It sells
// tomatoes, and everything that can be made of tomatoes: bulion, ketchup, tomato juice, tomato
// wine (sacramental grade), gogonele, the Zacusca Pătlăgenilor and the prăjitură cu bulion. Nobody
// has ever seen the lorry that brings it all, because there is none: two men with a handcart bring
// it at night, from the west, from a plateau that is on no map.
//
// It stands on the meadow east of the bank, on its own new road, Aleea Prosperității — the only
// asphalt laid in Borcanu de Jos since 1989, paid for (says a leaflet that should not have said so)
// out of the European money for the street lamps of 2009. On its flat roof sits its sign: a red
// peaked cap three metres across, with a tomato on the front.
import * as THREE from 'three';
import { G } from '../game.js';
import { signAt, groundedPost, crate, barrel, fence } from './props.js';
import * as F from './furniture.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addActivator, addContainer } from '../systems/interaction.js';
import { streetPole } from './streets.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const RED = 0xc8261a, RED2 = 0x9a1a12, CREAM = 0xf4efe2, GREEN = 0x3a7a2a;

// the building: its middle, its turn (its front, local +z, faces the road to the west), its size
// (w along the road, d deep), and the yard behind it where the handcart comes at night
export const SAPCA = { x: 57, z: 41, rot: -PI / 2, w: 12, d: 9, h: 4.2 };
export const SAPCA_YARD = { x0: 61.6, x1: 71.5, z0: 34.2, z1: 47.8, door: { x: 61.9, z: 42.5 } };
// where Doamna Rodica stands to count the crates, and where they are stacked (back yard)
export const SAPCA_NIGHT = { rodica: { x: 63.2, z: 43.0, faceTo: [67, 40] }, stack: [[65.5, 39.2], [66.6, 39.2], [65.5, 40.4]], drop: [64.6, 40.0] };

// local (along the front, out of the front) → world
function toWorld(lx, lz) {
  const c = Math.cos(SAPCA.rot), s = Math.sin(SAPCA.rot);
  return [SAPCA.x + lx * c + lz * s, SAPCA.z - lx * s + lz * c];
}

// ---------------------------------------------------------------- the cap
// A red peaked cap, the crown a squashed dome, the peak out over the front, a button on top and
// the tomato on the front of the crown. r: the radius of the crown. Origin: the bottom middle of
// the crown; the peak points to +z.
export function bigCap(W, r = 1.5, o = {}) {
  const p = W.p;
  p.sphere('paint', r, 0, 0, 0, { sy: 0.62, sz: 1.05, color: o.color ?? RED, detail: 2 });
  // the band round the bottom, and the six seams
  p.cyl('paint', r * 1.005, r * 1.005, r * 0.12, 0, 0, 0, { seg: 18, color: RED2, cast: false });
  for (let i = 0; i < 6; i++) p.boxC('paint', 0.03, r * 0.66, r * 0.03, Math.sin(i * PI / 3) * r * 0.62, r * 0.36, Math.cos(i * PI / 3) * r * 0.62, { rx: Math.cos(i * PI / 3) * 0.75, rz: -Math.sin(i * PI / 3) * 0.75, color: RED2, cast: false });
  // the peak: a flat, curved shelf in front
  p.boxC('paint', r * 1.45, r * 0.06, r * 0.95, 0, r * 0.03, r * 1.08, { rx: 0.08, color: o.peak ?? RED2 });
  p.boxC('paint', r * 1.3, r * 0.065, r * 0.6, 0, r * 0.028, r * 1.42, { rx: 0.14, color: o.peak ?? RED2 });
  // the button
  p.sphere('paint', r * 0.1, 0, r * 0.62, 0, { sy: 0.5, color: CREAM });
  // the tomato on the front, with its little green crown
  p.sphere('paint', r * 0.26, 0, r * 0.3, r * 0.88, { sy: 0.85, sz: 0.5, color: 0xe8341e, detail: 1 });
  for (let i = 0; i < 5; i++) { const a = i / 5 * PI * 2; p.boxC('paint', r * 0.05, r * 0.02, r * 0.14, Math.sin(a) * r * 0.08, r * 0.52, r * 0.93 + Math.cos(a) * r * 0.04, { ry: a, rx: 0.5, color: GREEN, cast: false }); }
}

// ---------------------------------------------------------------- the building (front +z)
export function sapcaBody(W) {
  const p = W.p;
  const { w, d, h } = SAPCA;
  const pl = 0.25;
  // plinth, walls (white panels with a red band), flat roof with a parapet
  p.box('concrete', w + 0.2, pl + 0.6, d + 0.2, 0, -0.6, 0, { color: 0x8a8680 });
  p.box('plaster', w, h, d, 0, pl, 0, { color: CREAM, tm: 2.5 });
  p.box('paint', w + 0.04, 0.55, d + 0.04, 0, pl + h - 0.75, 0, { color: RED, cast: false });
  p.box('paint', w + 0.04, 0.08, d + 0.04, 0, pl + h - 0.82, 0, { color: 0xf8f8f4, cast: false });
  p.box('concrete', w + 0.3, 0.45, d + 0.3, 0, pl + h, 0, { color: 0xd8d4cc });          // parapet
  p.box('tin', w - 0.2, 0.05, d - 0.2, 0, pl + h + 0.12, 0, { color: 0x5a5a5a, cast: false });  // the roof inside it
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.1, d / 2 + 0.1, p.rot(), p.world(0, -0.6, 0).y, p.world(0, pl + h + 0.45, 0).y, 'house');
  // the shop window: three big panes either side of the door, aluminium frames
  const front = d / 2;
  for (const s of [-1, 1]) {
    p.box('metal', 3.9, 2.55, 0.08, s * 3.45, pl + 0.35, front + 0.02, { color: 0xb8bcc0, cast: false });
    p.box('windowDark', 3.7, 2.35, 0.02, s * 3.45, pl + 0.45, front + 0.07, { color: 0xffffff, cast: false });
    for (const k of [-1, 1]) p.box('metal', 0.06, 2.4, 0.04, s * 3.45 + k * 0.62, pl + 0.42, front + 0.09, { color: 0xb8bcc0, cast: false });
    // posters stuck to the glass
    signAt(W, s < 0 ? 'BULION IUGA\n2 BORCANE =\nO ȘAPCĂ!' : 'PRĂJITURĂ\nCU BULION\n— CALDĂ —', 'red', 1.05, 0.95, s * (s < 0 ? 4.3 : 2.55), pl + 1.6, front + 0.1, { px: 44, back: false });
    // the lit shelves seen through the glass: rows of red
    for (let r = 0; r < 3; r++) p.box('paint', 3.3, 0.06, 0.02, s * 3.45, pl + 0.75 + r * 0.55, front + 0.05, { color: 0xb8241a, cast: false });
  }
  // the door: aluminium and glass, double
  p.box('metal', 1.8, 2.45, 0.08, 0, pl, front + 0.02, { color: 0xb8bcc0, cast: false });
  p.box('windowDark', 1.62, 2.3, 0.02, 0, pl + 0.05, front + 0.07, { color: 0xd8e8f0, cast: false });
  p.box('metal', 0.04, 2.3, 0.03, 0, pl + 0.05, front + 0.09, { color: 0x9a9ea2, cast: false });
  for (const s of [-1, 1]) p.box('metal', 0.03, 0.5, 0.05, s * 0.18, pl + 0.9, front + 0.12, { color: 0xd8d8d8, cast: false });
  signAt(W, 'PROGRAM\n8:00 – 20:00', 'white', 0.42, 0.24, 0.5, pl + 1.55, front + 0.11, { px: 36, back: false });
  // the step, the mat
  p.box('concrete', 2.6, pl, 0.9, 0, 0, front + 0.45, { color: 0x9a968c, col: true });
  p.box('paint', 1.4, 0.02, 0.6, 0, pl, front + 0.45, { color: RED2, cast: false });
  const c = p.world(0, pl + 1.0, front + 0.1, new THREE.Vector3());
  const out = p.world(0, 0, front + 1.7, new THREE.Vector3());
  const door = { pos: c, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
  // the name, big, over the windows; the small print under it
  signAt(W, 'ȘAPCA', 'red', 4.6, 1.0, 0, pl + h - 0.45, front + 0.14, { px: 96, back: false });
  signAt(W, 'MAGAZIN DE FRANCIZĂ · TOTUL DIN ROȘII', 'white', 4.4, 0.3, 0, pl + h - 1.3, front + 0.12, { px: 40, back: false });
  // a canopy over the door
  p.box('paint', 3.2, 0.12, 1.3, 0, pl + 2.75, front + 0.65, { color: RED, cast: false });
  p.box('paint', 3.2, 0.06, 0.03, 0, pl + 2.7, front + 1.3, { color: CREAM, cast: false });
  W.cell.addLight(p.world(0, pl + 2.6, front + 1.0, new THREE.Vector3()), { color: 0xfff0d8, intensity: 3.5, distance: 8 });
  // the giant cap on the roof, peak to the road
  p.push(0, pl + h + 0.45, 0.2, 0); bigCap(W, 1.55); p.pop();
  // the side walls: the slogan; the back: the back door and the bins
  p.push(w / 2, 0, 0, PI / 2);
  signAt(W, 'TOTUL DIN ROȘII.\nTOTUL PENTRU TINE.', 'red', 3.6, 0.9, 0.6, pl + 2.4, 0.03, { px: 56, back: false });
  p.pop();
  p.push(-w / 2, 0, 0, -PI / 2);
  signAt(W, 'BULION · KETCHUP · VIN\nSUC · GOGONELE · ZACUSCĂ', 'white', 3.6, 0.7, -0.6, pl + 2.4, 0.03, { px: 48, back: false });
  p.pop();
  p.push(0, 0, -d / 2, PI);
  p.box('metal', 1.1, 2.1, 0.06, -1.5, pl, 0.02, { color: 0x6a6e72, cast: false });            // the back door (to the yard)
  signAt(W, 'INTRAREA MĂRFII\nNOAPTEA', 'white', 0.7, 0.32, -1.5, pl + 2.35, 0.06, { px: 36, back: false });
  p.box('metal', 0.5, 0.06, 0.35, -1.5, pl + 2.15, 0.2, { color: 0x3a3a3a, cast: false });
  p.sphere('lamp', 0.08, -1.5, pl + 2.08, 0.32, { color: 0xfff0c0, cast: false });
  W.cell.addLight(p.world(-1.5, pl + 2.0, 0.6, new THREE.Vector3()), { color: 0xffd090, intensity: 3, distance: 7 });
  p.pop();
  return door;
}
function xzw(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- the forecourt, the pylon, the yard
function forecourt(W) {
  const p = W.p;
  // the pylon by the road: a red cap on a white post, «ȘAPCA» down it
  const [px, pz] = [49.6, 33.6];
  const y = W.ground(px, pz);
  p.push(px, y, pz, PI / 2);
  groundedPost(W, 'metal', 0.5, 0.5, 0, 0, 5.2, { color: 0xf2f0ea });
  signAt(W, 'ȘAPCA', 'red', 0.9, 2.2, 0, 3.0, 0.27, { px: 64, back: false, ry: 0 });
  signAt(W, 'ȘAPCA', 'red', 0.9, 2.2, 0, 3.0, -0.27, { px: 64, back: false, ry: PI });
  p.push(0, 5.2, 0, 0); bigCap(W, 0.75); p.pop();
  p.pop();
  W.cell.col.addCircle(px, pz, 0.36, y, y + 6.5);
  // a parking sign and two white lines
  const [sx, sz] = [49.3, 48.6];
  const sy = W.ground(sx, sz);
  p.push(sx, sy, sz, PI / 2);
  groundedPost(W, 'metal', 0.06, 0.06, 0, 0, 2.1, { round: true, color: 0x9a9a9a });
  signAt(W, 'P\nCLIENȚI ȘAPCA', 'blue', 0.5, 0.6, 0, 1.75, 0.04, { px: 48 });
  p.pop();
  W.cell.col.addCircle(sx, sz, 0.06, sy, sy + 2.1);
  // the bench for husbands, by the window
  const [bx, bz] = toWorld(4.6, SAPCA.d / 2 + 1.5);
  p.push(bx, W.ground(bx, bz), bz, SAPCA.rot + PI);
  p.box('wood', 1.6, 0.06, 0.4, 0, 0.42, 0, { color: 0x8a5a3a });
  for (const s of [-1, 1]) p.box('metal', 0.06, 0.42, 0.36, s * 0.7, 0, 0, { color: 0x3a3a3a, cast: false });
  p.pop();
  W.cell.col.addOBB(bx, bz, 0.8, 0.22, SAPCA.rot, W.ground(bx, bz), W.ground(bx, bz) + 0.5);
  // the hot dog stand: a red cart under a striped umbrella, by the door (Tinel sells from it)
  hotdogStand(W);
  // the back yard: a wire fence, the stack of empty crates, a handcart, the bins
  const Y = SAPCA_YARD;
  const gy = (x, z) => W.ground(x, z);
  // (a gap at the north-west corner, between the shop and the fence: the handcart's way in)
  fence(W, [[Y.x0 + 0.15, Y.z0], [Y.x1, Y.z0], [Y.x1, Y.z1], [Y.x0 + 3.4, Y.z1]], 'wire', { h: 1.6 });
  for (let i = 0; i < 7; i++) {
    const x = 69.4 + (i % 2) * 0.7, z = 36.2 + Math.floor(i / 2) * 0.72;
    p.push(x, gy(x, z) + Math.floor(i / 4) * 0.42, z, (i % 3) * 0.2); crate(W, { s: 0.56, color: 0xb8925a, col: i < 4 }); p.pop();
  }
  // the handcart, parked by the back door
  const [hx, hz] = [66.6, 45.4];
  p.push(hx, gy(hx, hz), hz, 0.3);
  p.box('wood', 0.9, 0.08, 1.5, 0, 0.55, 0, { color: 0x8a6a42 });
  for (const s of [-1, 1]) p.box('wood', 0.05, 0.3, 1.5, s * 0.43, 0.6, 0, { color: 0x7a5a38, cast: false });
  for (const s of [-1, 1]) p.cylC('wood', 0.38, 0.38, 0.06, s * 0.55, 0.38, 0.2, { rz: PI / 2, seg: 10, color: 0x5a4028 });
  for (const s of [-1, 1]) p.box('wood', 0.05, 0.05, 1.1, s * 0.32, 0.62, -1.2, { color: 0x7a5a38, cast: false });
  p.pop();
  W.cell.col.addOBB(hx, hz, 0.65, 1.0, 0.3, gy(hx, hz), gy(hx, hz) + 1.0);
  for (const [x, z] of [[62.5, 36.0], [63.5, 36.0]]) { p.push(x, gy(x, z), z, 0); p.box('paint', 0.7, 1.05, 0.7, 0, 0, 0, { color: 0x3a5a3a, col: true }); p.pop(); }
  p.push(70.7, gy(70.7, 46.9), 46.9, 0); barrel(W, { color: 0x6a2a1a }); p.pop();
  // where the crates are left, at night (there is nothing there by day but the marks)
  void SAPCA_NIGHT;
}

// ---------------------------------------------------------------- the hot dog stand
// A red cart with a grill, two squeeze bottles (ketchup, and muștar cu bulion), a stack of tomato
// rolls and a sign, under a red and white umbrella. Its middle; its front faces the road (west).
export const HOTDOG = { x: 49.9, z: 37.4, rot: -PI / 2, vendor: { x: 51.15, z: 37.4, faceTo: [44, 37.4] } };
export function hotdogCart(W) {
  const p = W.p;
  p.box('paint', 1.5, 0.85, 0.8, 0, 0.12, 0, { color: RED });
  p.box('metal', 1.56, 0.05, 0.86, 0, 0.97, 0, { color: 0xc8ccd0 });
  for (const s of [-1, 1]) p.cylC('paint', 0.22, 0.22, 0.06, s * 0.6, 0.22, 0.42, { rz: PI / 2, seg: 10, color: 0x1a1a1a });
  p.box('metal', 0.06, 0.06, 0.5, 0.9, 0.62, 0, { color: 0x9a9a9a });                        // the handle
  // the grill and the sausages on it, the rolls, the bottles
  p.box('metal', 0.6, 0.05, 0.4, -0.35, 1.02, 0, { color: 0x2a2a2a });
  for (let i = 0; i < 5; i++) p.cylC('paint', 0.022, 0.022, 0.3, -0.35, 1.07, -0.14 + i * 0.07, { rz: PI / 2, seg: 6, color: 0xa86a3a });
  for (let i = 0; i < 4; i++) p.box('paint', 0.18, 0.06, 0.08, 0.32, 1.02 + (i % 2) * 0.06, -0.12 + Math.floor(i / 2) * 0.12, { color: 0xc86a3a });   // tomato rolls
  p.cyl('paint', 0.035, 0.035, 0.22, 0.62, 1.0, 0.18, { seg: 8, color: RED });                // ketchup
  p.cyl('paint', 0.035, 0.035, 0.22, 0.62, 1.0, 0.06, { seg: 8, color: 0xc89a2a });           // muștar cu bulion
  // the umbrella
  p.cyl('metal', 0.025, 0.025, 2.4, 0.0, 0.97, -0.3, { seg: 6, color: 0xd8d8d8 });
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * PI * 2;
    p.boxC('cloth', 0.62, 0.02, 1.0, Math.sin(a) * 0.48, 3.12, -0.3 + Math.cos(a) * 0.48, { ry: a, rx: 0.32, color: i % 2 ? CREAM : RED, cast: false });
  }
  signAt(W, 'HOT DOG ȘAPCA\ncu cârnat de gâscă', 'red', 1.3, 0.42, 0, 0.6, 0.41, { px: 44, back: false });
  signAt(W, 'KETCHUP SAU\nMUȘTAR CU BULION', 'white', 0.62, 0.3, -0.45, 1.58, -0.3, { px: 36, back: true, ry: 0 });
}
function hotdogStand(W) {
  const p = W.p;
  const y = W.ground(HOTDOG.x, HOTDOG.z);
  p.push(HOTDOG.x, y, HOTDOG.z, HOTDOG.rot);           // its front (+z) to the road
  hotdogCart(W);
  p.pop();
  W.cell.col.addOBB(HOTDOG.x, HOTDOG.z, 0.8, 0.46, HOTDOG.rot, y, y + 1.1);
  W.cell.addLight(V(HOTDOG.x, y + 2.6, HOTDOG.z), { color: 0xffe0b0, intensity: 2, distance: 6 });
}

// the road's name, where it leaves the Drumul Combinatului and where it reaches Ulița Prunilor
function poles(W) {
  streetPole(W, 55.2, 6.6, [['ALEEA PROSPERITĂȚII', 0, 1]]);
  streetPole(W, 37.4, 71.2, [['ALEEA PROSPERITĂȚII', 0.04, -1]]);
  // and the plaque nobody was supposed to read
  const [x, z] = [55.0, 9.6], y = W.ground(x, z);
  W.p.push(x, y, z, -PI / 2);
  groundedPost(W, 'metal', 0.06, 0.06, -0.3, 0, 1.3, { round: true, color: 0x9a9a9a });
  groundedPost(W, 'metal', 0.06, 0.06, 0.3, 0, 1.3, { round: true, color: 0x9a9a9a });
  signAt(W, 'ALEEA PROSPERITĂȚII\nAsfaltată 2024 din fonduri europene\n(Proiect: Iluminat Public, 2009)', 'blue', 1.1, 0.55, 0, 1.55, 0.04, { px: 40 });
  W.p.pop();
  W.cell.col.addCircle(x, z, 0.45, y, y + 1.8);
}

// the concrete of the forecourt and the gravel of the yard, on the ground texture
export function paintSapca(ctx) {
  ctx.fillStyle = 'rgba(150,146,138,0.95)';
  ctx.beginPath(); ctx.moveTo(47.0, 33.0); ctx.lineTo(52.8, 33.0); ctx.lineTo(52.8, 49.4); ctx.lineTo(47.6, 49.4); ctx.closePath(); ctx.fill();
  ctx.strokeStyle = 'rgba(240,240,232,0.9)'; ctx.lineWidth = 0.12;
  for (let z = 36; z < 48; z += 2.6) { ctx.beginPath(); ctx.moveTo(48.4, z); ctx.lineTo(51.6, z); ctx.stroke(); }
  ctx.fillStyle = 'rgba(128,120,104,0.85)';
  const Y = SAPCA_YARD;
  ctx.fillRect(Y.x0, Y.z0, Y.x1 - Y.x0, Y.z1 - Y.z0);
  ctx.fillStyle = 'rgba(120,40,30,0.25)';
  for (let i = 0; i < 18; i++) { ctx.beginPath(); ctx.arc(63 + (i * 37 % 70) / 10, 37 + (i * 53 % 90) / 10, 0.25 + (i % 3) * 0.1, 0, PI * 2); ctx.fill(); }   // squashed tomatoes
}

export function buildSapca(W) {
  registerSapcaInterior();
  const p = W.p;
  p.push(SAPCA.x, W.groundMin(SAPCA.x, SAPCA.z, SAPCA.rot, SAPCA.w, SAPCA.d), SAPCA.z, SAPCA.rot);
  const door = sapcaBody(W);
  p.pop();
  W.doors.push({ lot: 'sapca', pos: door.pos, spawn: door.spawn, yawIn: door.yawIn, interior: 'sapca', owner: 'rodica', name: 'Șapca' });
  forecourt(W);
  poles(W);
  // the back door: locked by day and by night (the crates come through it between one and three)
  const [dx, dz] = [SAPCA_YARD.door.x, SAPCA_YARD.door.z];
  addActivator(W.cell, {
    pos: V(dx + 0.2, W.ground(dx, dz) + 1.2, dz), radius: 0.6, verb: 'Bate la ușa din spate', sub: 'Intrarea mărfii',
    onUse() { G.ui.notify(G.clock && (G.clock.hours >= 1 && G.clock.hours < 3) ? 'Behind the door, somebody counts crates out loud, and stops counting. «Who is it? We do not deliver to the public.»' : 'Locked from inside. «INTRAREA MĂRFII — NOAPTEA». Goods come in at night. Interesting.'); },
  });
}

// ---------------------------------------------------------------- inside
let registered = false;
function registerSapcaInterior() {
  if (registered || !G.cells) return;
  registered = true;
  G.cells.register(mkCell('sapca', 'Șapca — Magazin de Franciză', { owner: 'rodica', env: { ambient: 0xfff2e8, ground: 0x4a2a24, intensity: 1.35, fog: 0x100808, fogDensity: 0.008 }, ambience: 'shop' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -5.6, z0: -4.2, x1: 5.6, z1: 4.2, h: 3.4, wall: 'wallRoller', wallColor: 0xfaf6ee, floor: 'linoleum', floorColor: 0xe8d8d0, ceilColor: 0xffffff });
    exitDoor(W, cell, 0, 4.3, PI, 'Aleea Prosperității');
    for (const x of [-3.45, 3.45]) winIn(W, x, 4.29, PI, { w: 3.0, h: 2.0, y: 0.5, curtain: false, frame: 0xb8bcc0 });
    // the red band round the walls, the floor stripes to the till
    for (const [w, d, x, z, ry] of [[11.2, 0, 0, -4.18, 0], [8.4, 0, -5.58, 0, PI / 2], [8.4, 0, 5.58, 0, -PI / 2]]) { p.push(x, 0, z, ry); p.box('paint', w, 0.35, 0.02, 0, 2.45, 0.01, { color: RED, cast: false }); p.pop(); void d; }
    p.box('paint', 0.5, 0.012, 7.0, -0.9, 0.0, 0.4, { color: RED, cast: false });
    // the till: a counter by the door (Doamna Rodica behind it, facing the door)
    p.push(-3.6, 0, 1.4, PI); F.counter(W, 2.4, { color: 0xf2f0ea, top: RED2 }); p.pop();
    p.box('paint', 0.42, 0.32, 0.36, -3.2, 1.05, 1.42, { color: 0x2a2a2e });                 // the till
    p.box('paint', 0.3, 0.05, 0.2, -3.2, 1.37, 1.42, { color: 0x6a8a6a, cast: false });
    p.box('paint', 0.5, 0.3, 0.05, -4.2, 1.05, 1.2, { color: CREAM, cast: false });          // the prăjitură display
    for (let i = 0; i < 6; i++) p.box('paint', 0.07, 0.06, 0.06, -4.42 + i * 0.09, 1.1, 1.3, { color: i % 2 ? 0xd8b070 : RED2, cast: false });
    cell.spawns.till = { x: -3.6, z: 0.75, yaw: 0 };
    // the shelves of red: bulion, bulion, bulion
    const reds = [0xb81e12, 0xc8261a, 0xa41a10, 0xd8361c];
    for (const [x, z, ry, w] of [[-5.25, -1.6, PI / 2, 3.0], [5.25, -1.4, -PI / 2, 3.6], [0.6, -3.85, 0, 3.4], [-3.2, -3.85, 0, 3.4]]) {
      p.push(x, 0, z, ry); F.jarShelf(W, w, 2.1, 5, { d: 0.42, color: 0xf2f0ea, colors: reds }); p.pop();
    }
    // the middle gondola: ketchup and tomato juice, both sides
    p.push(1.6, 0, 0.0, PI / 2);
    F.shelf(W, 3.2, 1.5, 4, { d: 0.8, color: 0xf2f0ea });
    for (let lv = 0; lv < 3; lv++) for (let i = 0; i < 14; i++) for (const s of [-1, 1]) p.cyl('paint', 0.035, 0.035, 0.18, -1.45 + i * 0.22, 0.13 + lv * 0.47, s * 0.2, { seg: 7, color: lv === 1 ? 0xa8241a : RED, cast: false });
    p.pop();
    // the fridge of tomato juice; the rack of tomato wine; the caps
    p.push(5.2, 0, 2.6, -PI / 2); F.fridge(W, { h: 1.9 }); p.pop();
    p.push(3.6, 0, -3.85, 0);
    p.box('wood', 1.2, 1.8, 0.4, 0, 0, 0, { color: 0x5a2a1a, col: true });
    for (let r = 0; r < 4; r++) for (let i = 0; i < 5; i++) p.cylC('glass', 0.04, 0.04, 0.3, -0.48 + i * 0.24, 0.3 + r * 0.38, 0.12, { rx: PI / 2, seg: 7, color: 0x5a1010, cast: false });
    signAt(W, 'VIN DE ROȘII\ngrad sacramental', 'white', 1.0, 0.28, 0, 1.95, 0.22, { px: 40, back: false });
    p.pop();
    p.push(-1.2, 0, -2.4, 0);
    p.cyl('metal', 0.03, 0.03, 1.7, 0, 0, 0, { seg: 6, color: 0xb8b8b8, col: true });
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.push(Math.sin(a) * 0.28, 0.9 + (i % 3) * 0.3, Math.cos(a) * 0.28, a); p.sphere('cloth', 0.1, 0, 0, 0, { sy: 0.62, color: RED }); p.box('cloth', 0.15, 0.01, 0.09, 0, 0, 0.11, { color: RED2, cast: false }); p.pop(); }
    p.pop();
    // the posters
    p.push(0, 0, -4.18, 0);
    signAt(W, 'TOTUL DIN ROȘII.\nTOTUL PENTRU TINE.', 'red', 2.4, 0.6, -1.2, 2.95, 0.02, { px: 52, back: false });
    p.pop();
    p.push(-5.58, 0, 2.6, PI / 2);
    signAt(W, 'CEAUNUL DE AUR\n79 DE EDIȚII\nFAMILIA PĂTLĂGEANU', 'plmPoster', 1.1, 0.8, 0, 1.75, 0.02, { px: 44, back: false });
    p.pop();
    // the office, behind a partition, back right: PRIVAT
    p.box('paint', 0.08, 2.4, 2.4, 2.6, 0, 2.95, { color: 0xe8e0d8, col: true });
    p.box('paint', 2.0, 2.4, 0.08, 3.6, 0, 1.75, { color: 0xe8e0d8, col: true });
    signAt(W, 'BIROU\nPRIVAT', 'red', 0.5, 0.3, 3.6, 1.95, 1.7, { px: 40, back: false, ry: PI });
    p.push(4.1, 0, 3.6, PI); F.desk(W, { papers: true }); p.pop();
    p.push(4.1, 0, 2.95, 0); F.chair(W, { color: RED2 }); p.pop();
    spawnItem(cell, 'registruSapca', 4.4, 0.78, 3.5, { uid: 'sapca:ledger', owner: 'rodica', rot: 0.3 });
    spawnItem(cell, 'pliantSapca', -3.9, 1.05, 1.6, { uid: 'sapca:pliant' });
    // the back room door (locked) and the crate marked LOT 47
    p.box('metal', 1.0, 2.1, 0.05, 4.4, 0, -4.15, { color: 0x6a6e72, cast: false });
    signAt(W, 'DEPOZIT', 'white', 0.5, 0.2, 4.4, 2.25, -4.12, { px: 36, back: false });
    p.push(2.3, 0, 3.4, 0.2); crate(W, { s: 0.6, color: 0xb8925a }); p.pop();
    signAt(W, 'LOT 47\nNU SE VINDE', 'handRed', 0.42, 0.24, 2.3, 0.3, 3.71, { px: 36, back: false, ry: 0.2 });
    addContainer(cell, { id: 'sapca:lot47', name: 'Lada «Lot 47»', ro: 'Lada «Lot 47»', pos: V(2.3, 0.45, 3.4), radius: 0.5, owner: 'rodica', contents: [['bulion', 2]] });
    addActivator(cell, {
      pos: V(4.4, 1.1, -4.0), radius: 0.5, verb: 'Deschide Depozitul', sub: 'Încuiat',
      onUse() { G.ui.notify('Locked. Through the crack under the door: crates, and crates, and the smell of a field in August. The stamp on the nearest says «IUGA — PLATOU — 1921».'); G.flags.sawIugaStamp = true; },
    });
    for (const [x, z] of [[-2.5, -1.5], [2.5, -1.5], [-2.5, 2.0], [2.5, 2.0], [0, 0.3]]) F.ceilingBulb(W, x, 3.4, z, { intensity: 7, color: 0xfff6ee });
    cell.spawns.counter = { x: -3.6, z: 0.75, yaw: 0 };
  }));
}

// ---------------------------------------------------------------- for the exporter (tools/export)
export const SAPCA_EXPORTS = {
  buildings: [
    ['sapca_shop', (W) => sapcaBody(W), 'The Șapca, the franchise shop of Doamna Rodica Pătlăgeanu on Aleea Prosperității: white panels with a red band, a glass front with posters, a canopy, the name in red, the slogans on the side walls, the back door «INTRAREA MĂRFII — NOAPTEA», and on the flat roof the giant red cap with the tomato (front faces +Z; its inside is interiors/sapca.glb)'],
  ],
  props: [
    ['sapca_cap_sign', (W) => { W.p.push(0, 0, 0, 0); bigCap(W, 1.55); W.p.pop(); }, 'The sign of the Șapca: a red peaked cap 3.1 m across with a white button and a tomato on the front (the peak points +Z)'],
    ['sapca_hotdog_stand', (W) => hotdogCart(W), 'The hot dog stand of the Șapca: a red cart with a grill of goose sausages, tomato rolls, ketchup and muștar cu bulion, under a red and white umbrella (front faces +Z)'],
  ],
};
void SAPCA_NIGHT; void spawnItem;
