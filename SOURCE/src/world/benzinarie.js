// BENZINĂRIA LUI PETRIȘOR. The last petrol station before the tunnel — and the first after it,
// and the only one either way — on the west side of the main road, between the last houses and
// the river. Two pumps from 1983 under a canopy, a kiosk with a counter, oil, seeds, coffee from a
// machine and scratch cards (LOZUL CEL MARE), and, on every wall, the posters of Roșiitas: «the
// mutual aid game of the tomato», Petrișor says, that gives back eight times what you put in —
// Caritas, with tomatoes. (It is Mădălina Iuga's, and it is a pyramid: systems/benzinarie.js.)
import * as THREE from 'three';
import { G } from '../game.js';
import { signAt, groundedPost, crate, barrel, tireStack } from './props.js';
import * as F from './furniture.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addActivator } from '../systems/interaction.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const BLUE = 0x1e4a8a, YEL = 0xf2c418, WHITE = 0xf4f2ec, RED = 0xc8261a;

// The station's frame: local +z towards the road (east), local +x along it (north). The kiosk at
// the back, the canopy over the pump island in front, the forecourt down to the edge of the asphalt.
export const BENZ = { x: -13, z: 161.5, rot: PI / 2, x0: -10.2, x1: 10.2, z0: -8.4, z1: 9.6 };
export const BENZ_KIOSK = { lx: -0.6, lz: -5.0, w: 6.0, d: 4.4, h: 3.0 };
export const BENZ_PUMPS = [{ lx: -1.5, lz: 3.5 }, { lx: 1.5, lz: 3.5 }];
export const BENZ_PRICE = 9000;                // lei a litre, painted on the board in 1998
export function benzWorld(lx, lz) {
  const c = Math.cos(BENZ.rot), s = Math.sin(BENZ.rot);
  return [BENZ.x + lx * c + lz * s, BENZ.z - lx * s + lz * c];
}
// the world corners of the forecourt (for the ground texture, the vegetation and the map)
export function benzRect() {
  const pts = [[BENZ.x0, BENZ.z0], [BENZ.x1, BENZ.z0], [BENZ.x1, BENZ.z1], [BENZ.x0, BENZ.z1]].map(([a, b]) => benzWorld(a, b));
  const xs = pts.map((q) => q[0]), zs = pts.map((q) => q[1]);
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs), pts };
}
// where Petrișor stands: behind the counter inside, by the pumps outside, on the bench at lunch
export const BENZ_SPOTS = {
  counter: { x: 0.2, z: -0.75 },
  pumps: (() => { const [x, z] = benzWorld(0, 5.0); return { x, z }; })(),
  pumpsB: (() => { const [x, z] = benzWorld(0, 2.05); return { x, z }; })(),
  bench: (() => { const [x, z] = benzWorld(3.6, -2.95); return { x, z }; })(),     // facing the road (east)
};

// ---------------------------------------------------------------- the kiosk (front +z, its middle)
export function benzKiosk(W) {
  const p = W.p;
  const { w, d, h } = BENZ_KIOSK;
  const pl = 0.2;
  p.box('concrete', w + 0.2, pl + 0.5, d + 0.2, 0, -0.5, 0, { color: 0x8a8680 });
  p.box('plaster', w, h, d, 0, pl, 0, { color: WHITE, tm: 2 });
  p.box('paint', w + 0.04, 0.42, d + 0.04, 0, pl + h - 0.5, 0, { color: BLUE, cast: false });
  p.box('paint', w + 0.04, 0.07, d + 0.04, 0, pl + h - 0.56, 0, { color: YEL, cast: false });
  p.box('tin', w + 0.5, 0.12, d + 0.5, 0, pl + h, 0, { color: 0x6a6a68 });
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.1, d / 2 + 0.1, p.rot(), p.world(0, -0.5, 0).y, p.world(0, pl + h + 0.2, 0).y, 'house');
  const front = d / 2;
  // the door (glass, aluminium) and the window either side of it
  const dx = -1.2;
  p.box('metal', 1.1, 2.25, 0.07, dx, pl, front + 0.02, { color: 0xb8bcc0, cast: false });
  p.box('windowDark', 0.96, 2.1, 0.02, dx, pl + 0.05, front + 0.06, { color: 0xd8e8f0, cast: false });
  p.box('metal', 0.03, 0.4, 0.05, dx + 0.36, pl + 0.95, front + 0.1, { color: 0xd8d8d8, cast: false });
  signAt(W, 'DESCHIS\n7 – 21', 'white', 0.4, 0.24, dx - 0.2, pl + 1.6, front + 0.09, { px: 36, back: false });
  p.box('metal', 2.6, 1.5, 0.07, 1.25, pl + 0.75, front + 0.02, { color: 0xb8bcc0, cast: false });
  p.box('windowDark', 2.45, 1.36, 0.02, 1.25, pl + 0.82, front + 0.06, { color: 0xffffff, cast: false });
  // Roșiitas, stuck to the inside of the glass, and the lottery
  signAt(W, 'ROȘIITAS\n×8 ÎN 3 ZILE!', 'red', 1.0, 0.62, 0.7, pl + 1.55, front + 0.09, { px: 44, back: false });
  signAt(W, 'LOZUL\nCEL MARE', 'danger', 0.7, 0.42, 1.95, pl + 1.5, front + 0.09, { px: 40, back: false });
  // the step
  p.box('concrete', 1.6, pl, 0.8, dx, 0, front + 0.4, { color: 0x9a968c, col: true });
  const c = p.world(dx, pl + 1.0, front + 0.1, new THREE.Vector3());
  const out = p.world(dx, 0, front + 1.5, new THREE.Vector3());
  // the name over the front
  signAt(W, 'BENZINĂRIA LUI PETRIȘOR', 'blue', w - 0.6, 0.42, 0, pl + h - 0.29, front + 0.04, { px: 64, back: false });
  // the side wall towards the village: the big Roșiitas poster
  p.push(w / 2, 0, 0, PI / 2);
  signAt(W, 'ROȘIITAS — jocul de întrajutorare\nInvestiți azi — încasați de opt ori!\nAgent autorizat: PETRIȘOR', 'red', 3.6, 1.1, 0.2, pl + 1.5, 0.03, { px: 52, back: false });
  p.pop();
  // the back: the air compressor's little hut and the bins
  p.push(0, 0, -d / 2, PI);
  p.box('metal', 0.9, 1.1, 0.6, 1.6, 0, 0.32, { color: 0x6a6e72, col: true });
  p.box('paint', 0.6, 0.9, 0.5, -1.4, 0, 0.3, { color: 0x3a6a3a, col: true });
  p.pop();
  W.cell.addLight(p.world(dx, pl + 2.6, front + 0.9, new THREE.Vector3()), { color: 0xfff0d8, intensity: 2.6, distance: 7 });
  return { pos: c, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

// ---------------------------------------------------------------- a pump of 1983 (front +z)
export function benzPump(W, o = {}) {
  const p = W.p;
  p.box('paint', 0.62, 1.5, 0.42, 0, 0, 0, { color: o.color ?? RED });
  p.box('paint', 0.64, 0.12, 0.44, 0, 1.5, 0, { color: WHITE });
  p.box('paint', 0.5, 0.36, 0.44, 0, 1.62, 0, { color: o.color ?? RED });
  p.sphere('lamp', 0.16, 0, 2.12, 0, { sy: 0.9, color: 0xf4f0d8, cast: false });              // the glass globe on top
  for (const s of [1, -1]) {
    p.box('paint', 0.42, 0.34, 0.02, 0, 0.95, s * 0.215, { color: 0xe8e4d4, cast: false });      // the dials
    p.box('paint', 0.3, 0.08, 0.02, 0, 1.12, s * 0.222, { color: 0x1a1a1a, cast: false });
  }
  signAt(W, o.label ?? 'BENZINĂ', 'white', 0.5, 0.14, 0, 1.68, 0.225, { px: 36, back: false });
  // the hose and the nozzle, hung on its hook
  p.box('metal', 0.06, 0.1, 0.12, 0.36, 1.05, 0.05, { color: 0x3a3a3a, cast: false });
  p.cylC('paint', 0.025, 0.025, 1.1, 0.36, 0.55, 0.1, { seg: 6, color: 0x1a1a1a, cast: false });
}

// ---------------------------------------------------------------- the canopy over the island (front +z)
export function benzCanopy(W) {
  const p = W.p;
  const H = 4.3;
  // the island: a raised curb, yellow and black at the ends
  p.box('concrete', 5.4, 0.16, 1.1, 0, 0, 0, { color: 0xb8b4aa, col: true });
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) p.box('paint', 0.12, 0.165, 1.12, s * (2.64 - i * 0.12), 0, 0, { color: i % 2 ? 0x1a1a1a : YEL, cast: false });
  // the posts
  for (const s of [-1, 1]) p.box('metal', 0.26, H, 0.26, s * 2.55, 0.16, 0, { color: WHITE, col: true });
  // the roof: white underneath, blue and yellow round the edge
  p.box('metal', 9.0, 0.08, 7.4, 0, H + 0.16, 0, { color: 0xe8e8e2 });
  p.box('paint', 9.1, 0.55, 0.06, 0, H + 0.1, 3.72, { color: BLUE, cast: false });
  p.box('paint', 9.1, 0.55, 0.06, 0, H + 0.1, -3.72, { color: BLUE, cast: false });
  for (const s of [-1, 1]) p.box('paint', 0.06, 0.55, 7.5, s * 4.55, H + 0.1, 0, { color: BLUE, cast: false });
  p.box('paint', 9.12, 0.08, 7.52, 0, H + 0.62, 0, { color: YEL, cast: false });
  signAt(W, 'BENZINĂRIA LUI PETRIȘOR', 'blue', 6.0, 0.42, 0, H + 0.38, 3.76, { px: 64, back: false });
  signAt(W, 'BENZINĂRIA LUI PETRIȘOR', 'blue', 6.0, 0.42, 0, H + 0.38, -3.76, { px: 64, back: false, ry: PI });
  // lamps under the roof
  for (const s of [-1, 1]) for (const t of [-1, 1]) p.box('lamp', 0.9, 0.05, 0.3, s * 2.2, H + 0.1, t * 1.8, { color: 0xfffbe8, cast: false });
  // the two pumps
  p.push(-1.5, 0.16, 0, 0); benzPump(W, { label: 'BENZINĂ' }); p.pop();
  p.push(1.5, 0.16, 0, 0); benzPump(W, { label: 'MOTORINĂ', color: 0x2a6a3a }); p.pop();
  // the notices on the posts; and, taped under them, the one everybody reads
  signAt(W, 'OPRIȚI\nMOTORUL', 'red', 0.36, 0.3, -2.55, 1.6, 0.14, { px: 36, back: false });
  signAt(W, 'BENZINĂ NUMAI SÂMBĂTA!\nVINE LA ORA 10\nSE ÎNCHIDE LA 15\nCOADA DE LA 6', 'cardboard', 0.62, 0.5, -2.55, 0.95, 0.14, { px: 36, back: false });
  signAt(W, 'FUMATUL\nINTERZIS', 'red', 0.36, 0.3, 2.55, 1.6, 0.14, { px: 36, back: false });
}

// ---------------------------------------------------------------- the price board by the road
export function benzPylon(W) {
  const p = W.p;
  groundedPost(W, 'metal', 0.2, 0.2, -0.6, 0, 4.2, { color: 0x9a9a98 });
  groundedPost(W, 'metal', 0.2, 0.2, 0.6, 0, 4.2, { color: 0x9a9a98 });
  p.box('paint', 1.7, 2.2, 0.22, 0, 2.2, 0, { color: BLUE });
  signAt(W, 'PETRIȘOR', 'danger', 1.55, 0.36, 0, 4.0, 0.12, { px: 56, back: false });
  signAt(W, 'BENZINĂ  9.000 (SÂMB.)\nMOTORINĂ  8.500\nLOZURI  10.000', 'white', 1.5, 0.9, 0, 2.95, 0.12, { px: 44, back: false });
  signAt(W, 'ROȘIITAS\n×8', 'red', 1.5, 0.5, 0, 2.35, 0.12, { px: 44, back: false });
  signAt(W, 'PETRIȘOR', 'danger', 1.55, 0.36, 0, 4.0, -0.12, { px: 56, back: false, ry: PI });
  signAt(W, 'ULTIMA BENZINĂRIE\nÎNAINTE DE TUNEL', 'white', 1.5, 0.9, 0, 2.95, -0.12, { px: 44, back: false, ry: PI });
}

function xzw(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- the whole station
export function buildBenzinarie(W) {
  registerBenzInterior();
  const p = W.p;
  const R = benzRect();
  // the slab of the forecourt: level with the ground under the kiosk and the pumps, a curb's height
  // above the asphalt where it meets it. Towards the bridge the field rises a little; there the
  // slab goes into it, and the ground itself is painted concrete (paintBenzinarie)
  let top = -Infinity;
  for (let i = 0; i <= 8; i++) for (let j = 0; j <= 8; j++) {
    const lx = -3.8 + 6.4 * i / 8, lz = BENZ_KIOSK.lz - BENZ_KIOSK.d / 2 + (4.2 - BENZ_KIOSK.lz + BENZ_KIOSK.d / 2) * j / 8;
    const [x, z] = benzWorld(lx, lz);
    top = Math.max(top, W.ground(x, z));
  }
  const y0 = top + 0.04;
  W.benzY = y0;
  p.push(BENZ.x, y0, BENZ.z, BENZ.rot);
  const sw = BENZ.x1 - BENZ.x0, sd = BENZ.z1 - BENZ.z0;
  p.box('concrete', sw, 0.9, sd, 0, -0.9, (BENZ.z0 + BENZ.z1) / 2, { color: 0x9a968c, tm: 3, recv: true, cast: false });
  W.cell.col.addBox(R.x0, y0 - 2, R.z0, R.x1, y0, R.z1);
  // the kiosk, the canopy and its island
  p.push(BENZ_KIOSK.lx, 0, BENZ_KIOSK.lz, 0);
  const door = benzKiosk(W);
  p.pop();
  p.push(0, 0, 3.5, 0);
  benzCanopy(W);
  p.pop();
  W.cell.col.addOBB(...xzw(W, 0, 3.5), 2.75, 0.6, p.rot(), y0, y0 + 1.95);
  for (const s of [-1, 1]) { const q = p.world(s * 2.55, 0, 3.5, new THREE.Vector3()); W.cell.col.addCircle(q.x, q.z, 0.2, y0, y0 + 4.5); }
  W.cell.addLight(p.world(0, 4.0, 3.5, new THREE.Vector3()), { color: 0xfff6e0, intensity: 4.5, distance: 14 });
  // the bench (Petrișor eats on it, watching the pumps), the oil cans, the tyres, the water and air
  p.push(3.6, 0, -2.9, 0);
  p.box('wood', 1.6, 0.06, 0.42, 0, 0.42, 0, { color: 0x8a5a3a });
  p.box('wood', 1.6, 0.36, 0.05, 0, 0.5, -0.2, { color: 0x8a5a3a, cast: false });
  for (const s of [-1, 1]) p.box('metal', 0.06, 0.42, 0.38, s * 0.7, 0, 0, { color: 0x3a3a3a, cast: false });
  p.pop();
  W.cell.col.addOBB(...xzw(W, 3.6, -2.9), 0.82, 0.24, p.rot(), y0, y0 + 0.9);
  p.push(-4.2, 0, -2.5, 0.2);
  for (let i = 0; i < 6; i++) p.cyl('paint', 0.11, 0.11, 0.32, (i % 3) * 0.24 - 0.24, Math.floor(i / 3) * 0.33, 0, { seg: 8, color: i % 2 ? 0x1e4a8a : 0xc8a020 });
  p.pop();
  W.cell.col.addCircle(...xzw(W, -4.2, -2.5), 0.45, y0, y0 + 0.7);
  p.push(-6.4, 0, -4.6, 0); tireStack(W, 4); p.pop();
  p.push(-7.3, 0, -3.8, 0); tireStack(W, 2); p.pop();
  p.push(-5.6, 0, 0.6, PI / 2);
  p.box('paint', 0.5, 1.2, 0.35, 0, 0, 0, { color: 0x2a6aa8, col: true });
  signAt(W, 'AER · APĂ', 'white', 0.42, 0.16, 0, 1.0, 0.18, { px: 36, back: false });
  p.pop();
  p.push(5.6, 0, -6.6, 0); barrel(W, { color: 0x3a3a3a }); p.pop();
  p.push(6.6, 0, -6.4, 0.3); crate(W, { s: 0.7, color: 0x9a7a4a }); p.pop();
  p.pop();
  // the price board, at the edge of the asphalt
  const [px, pz] = benzWorld(-8.4, 8.6);
  p.push(px, W.ground(px, pz), pz, BENZ.rot);
  benzPylon(W);
  p.pop();
  W.cell.col.addOBB(px, pz, 0.9, 0.2, BENZ.rot, W.ground(px, pz), W.ground(px, pz) + 4.4);
  W.doors.push({ lot: 'benzinarie', pos: door.pos, spawn: door.spawn, yawIn: door.yawIn, interior: 'benzinarie', owner: 'petrisor', name: 'Benzinăria lui Petrișor', lockFn: () => { const h = G.clock?.hours ?? 12; return h < 7 || h >= 21; } });
  // the pumps: petrol on Saturdays, ten to three, after the queue (systems/petrolQueue.js), into a
  // canister or into whatever car is parked by them and you have the key of (entities/car.js); the green one is
  // diesel, for a tractor that has no engine any more
  for (const [i, P] of BENZ_PUMPS.entries()) {
    const [x, z] = benzWorld(P.lx, P.lz);
    const pump = { x, z, petrol: i === 0 };
    addActivator(W.cell, {
      pos: V(x, y0 + 1.1, z), radius: 0.55, range: 2.6,
      verb: () => G.pumpHooks?.verb(pump) ?? 'Pompa de benzină', sub: () => G.pumpHooks?.sub(pump) ?? `Benzină · ${BENZ_PRICE.toLocaleString('ro-RO')} lei / litru`,
      onUse: () => G.pumpHooks?.use(pump),
    });
  }
}

// the concrete and the oil stains, on the ground texture
export function paintBenzinarie(ctx) {
  const R = benzRect();
  ctx.fillStyle = 'rgba(150,146,138,0.96)';
  ctx.beginPath(); R.pts.forEach(([x, z], i) => (i ? ctx.lineTo(x, z) : ctx.moveTo(x, z))); ctx.closePath(); ctx.fill();
  ctx.fillStyle = 'rgba(40,36,30,0.35)';
  for (let i = 0; i < 14; i++) { const [x, z] = benzWorld(-4 + (i * 37 % 80) / 10, 1.2 + (i * 53 % 50) / 10); ctx.beginPath(); ctx.arc(x, z, 0.3 + (i % 3) * 0.18, 0, PI * 2); ctx.fill(); }
}

// ---------------------------------------------------------------- inside the kiosk
let registered = false;
function registerBenzInterior() {
  if (registered || !G.cells) return;
  registered = true;
  G.cells.register(mkCell('benzinarie', 'Benzinăria lui Petrișor', { owner: 'petrisor', env: { ambient: 0xf8f2e6, ground: 0x3a3428, intensity: 1.3, fog: 0x0e0c08, fogDensity: 0.01 }, ambience: 'shop' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -2.8, z0: -2.0, x1: 2.8, z1: 2.0, h: 2.8, wall: 'wallRoller', wallColor: 0xf2eee2, floor: 'linoleum', floorColor: 0xc8c0a8, ceilColor: 0xffffff });
    exitDoor(W, cell, -1.2, 2.1, PI, 'Strada Principală');
    winIn(W, 1.25, 2.09, PI, { w: 2.4, h: 1.3, y: 0.85, curtain: false, frame: 0xb8bcc0 });
    // the counter, across the room; Petrișor behind it, facing the door
    p.push(0.2, 0, -0.1, 0); F.counter(W, 2.6, { color: 0xe8e4d8, top: 0x1e4a8a }); p.pop();
    p.box('paint', 0.36, 0.26, 0.3, 0.9, 1.05, -0.1, { color: 0x2a2a2e });                  // the till
    // the scratch cards in their rack, and the Roșiitas leaflets in theirs
    p.box('paint', 0.5, 0.36, 0.06, -0.55, 1.05, 0.05, { color: 0xf2c418, cast: false });
    for (let i = 0; i < 8; i++) p.box('paint', 0.1, 0.07, 0.01, -0.73 + (i % 4) * 0.12, 1.12 + Math.floor(i / 4) * 0.12, 0.09, { color: i % 2 ? 0xe8c040 : 0xc8261a, cast: false });
    signAt(W, 'LOZUL CEL MARE\n10.000 lei', 'danger', 0.5, 0.18, -0.55, 1.5, 0.09, { px: 32, back: false });
    p.box('paint', 0.3, 0.22, 0.06, 0.1, 1.05, 0.05, { color: 0xc8261a, cast: false });
    // the shelves behind: motor oil, antifreeze, seeds, a pyramid of canisters
    p.push(-1.2, 0, -1.8, 0); F.shelf(W, 2.0, 1.9, 4, { d: 0.35, color: 0x8a8a84 }); p.pop();
    for (let r = 0; r < 3; r++) for (let i = 0; i < 7; i++) p.cyl('paint', 0.06, 0.06, 0.22, -2.0 + i * 0.26, 0.12 + r * 0.47, -1.78, { seg: 7, color: [0x1e4a8a, 0xc8a020, 0x2a7a3a][(i + r) % 3], cast: false });
    for (let i = 0; i < 3; i++) p.box('paint', 0.18, 0.3, 0.1, 1.6 + (i % 2) * 0.22, Math.floor(i / 2) * 0.31, -1.7, { color: 0xb81e14 });
    // the coffee machine
    p.box('paint', 0.5, 1.6, 0.45, 2.4, 0, 0.6, { color: 0x6a1a14, col: true });
    signAt(W, 'CAFEA', 'white', 0.4, 0.14, 2.17, 1.35, 0.6, { px: 32, back: false, ry: -PI / 2 });
    // the Roșiitas corner: a little desk, a poster, the register
    p.push(-2.2, 0, 1.0, PI / 2); F.desk(W, { papers: true }); p.pop();
    p.push(-2.75, 0, 1.0, PI / 2);
    signAt(W, 'ROȘIITAS\nRANDAMENT GARANTAT\n×8 ÎN 3 ZILE', 'red', 1.1, 0.75, 0, 1.75, 0.02, { px: 44, back: false });
    p.pop();
    spawnItem(cell, 'registruRosiitas', -2.25, 0.78, 1.2, { uid: 'benz:register', owner: 'petrisor', rot: 1.2 });
    spawnItem(cell, 'pliantRosiitas', 0.1, 1.08, 0.05, { uid: 'benz:pliant' });
    spawnItem(cell, 'lozRazuit', -0.4, 1.0, 0.1, { uid: 'benz:loz', owner: 'petrisor', rot: 0.3 });
    F.ceilingBulb(W, 0, 2.8, 0, { intensity: 6, color: 0xfff4e4 });
    cell.spawns.counter = { x: 0.2, z: -0.75, yaw: 0 };
  }));
}

// ---------------------------------------------------------------- for the exporter (tools/export)
export const BENZ_EXPORTS = {
  buildings: [
    ['benzinaria_kiosk', (W) => benzKiosk(W), 'The kiosk of Benzinăria lui Petrișor: white with a blue band, a glass door and window with the Roșiitas and «Lozul cel Mare» posters, the name over the front (front faces +Z; its inside is interiors/benzinarie.glb)'],
  ],
  props: [
    ['benzinaria_canopy', (W) => benzCanopy(W), 'The canopy of Benzinăria lui Petrișor over its pump island: white posts, a blue and yellow edge with the name, and two pumps of 1983 (petrol, red; diesel, green) with glass globes'],
    ['benzinaria_pump', (W) => benzPump(W), 'A petrol pump of 1983, red, with a glass globe, drum dials and the hose on its hook (front faces +Z)'],
    ['benzinaria_price_board', (W) => benzPylon(W), 'The price board of Benzinăria lui Petrișor: petrol 9.000, diesel 8.500, scratch cards 10.000, and Roșiitas ×8'],
  ],
};
