// COMBINATUL NAȚIONAL DE CONSERVARE A LEGUMELOR: eighteen million jars a year,
// none of which arrived. Now: rust, a night watchman, and vegetables that walk.
// It stands on the valley floor at the end of its road, in a yard levelled into
// the foot of the mountain; behind it the mountain is a quarry, eight metres to
// a bench, and in the first face is the steel door of the Strategic Jar Reserve.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { addActivator, addContainer, spawnItem } from '../systems/interaction.js';
import { mkCell, room, exitDoor } from './interiors.js';
import { RNG } from '../engine/rng.js';
import { Particles } from '../engine/particles.js';
import { QUARRY, FACTORY_POND } from './layout.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const PY = QUARRY.pad.y;

export const FACTORY = {
  hall: { x: 232, z: 25, w: 44, d: 26, h: 9 },
  door: { x: 210, z: 31 },                                  // the small door in the west gable
  gate: { x: 200, z0: 30.4, z1: 37.6 },                     // the opening in the west fence, where the road arrives
  fence: { x0: 200, x1: 269.5, z0: 1, z1: 97 },             // concrete on three sides; the quarry closes the fourth
  pond: FACTORY_POND,
  vault: QUARRY.vault,
};

// A triangular prism: a triangle in the (z, y) plane, extruded along x from x0
// to x1, every face wound outwards. (The gable ends of the sawtooth roof.)
function prismGeo(tri, x0, x1, tm = 4) {
  const cz = (tri[0][0] + tri[1][0] + tri[2][0]) / 3, cy = (tri[0][1] + tri[1][1] + tri[2][1]) / 3, cx = (x0 + x1) / 2;
  const at = (q, x) => [x, q[1], q[0]];
  const tris = [[at(tri[0], x0), at(tri[1], x0), at(tri[2], x0)], [at(tri[0], x1), at(tri[1], x1), at(tri[2], x1)]];
  for (let i = 0; i < 3; i++) {
    const u = tri[i], v = tri[(i + 1) % 3];
    tris.push([at(u, x0), at(u, x1), at(v, x1)], [at(u, x0), at(v, x1), at(v, x0)]);
  }
  const pos = [], uv = [];
  for (const t of tris) {
    const [a, b, c] = t;
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2], vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
    const mx = (a[0] + b[0] + c[0]) / 3 - cx, my = (a[1] + b[1] + c[1]) / 3 - cy, mz = (a[2] + b[2] + c[2]) / 3 - cz;
    const q = nx * mx + ny * my + nz * mz < 0 ? [a, c, b] : [a, b, c];
    const side = Math.abs(nx) > Math.max(Math.abs(ny), Math.abs(nz));
    for (const p of q) { pos.push(p[0], p[1], p[2]); uv.push((side ? p[2] : p[0]) / tm, (side || Math.abs(ny) < Math.abs(nz) ? p[1] : p[2]) / tm); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// ---------------------------------------------------------------- the hall
// Forty-eight metres of concrete under a sawtooth roof: four north lights, the
// glass facing north, the slopes falling south, the profile showing on both
// gables. The way in is the small door in the west gable, next to the big
// sliding door that has not slid since 1990.
function hall(W, cell) {
  const p = W.p;
  const { x, z, w, d, h: H } = FACTORY.hall;
  const R = new RNG(1987);
  p.push(x, PY, z, 0);
  p.box('concrete', w, H, d, 0, 0, 0, { color: 0xb8b2a6, tm: 4 });
  p.box('concrete', w + 0.14, 0.7, d + 0.14, 0, 0, 0, { color: 0x8a867c, tm: 2 });            // plinth
  p.box('concrete', w + 0.4, 0.35, d + 0.4, 0, H - 0.35, 0, { color: 0xa8a296, tm: 2 });      // cornice
  W.cell.col.addBox(x - w / 2 - 0.07, PY, z - d / 2 - 0.07, x + w / 2 + 0.07, PY + 12.5, z + d / 2 + 0.07);
  // the sawtooth
  const teeth = 4, td = d / teeth, rise = 2.8, ang = Math.atan2(rise, td), L = Math.hypot(td, rise);
  for (let i = 0; i < teeth; i++) {
    const zN = -d / 2 + i * td, zS = zN + td;
    p.geo('concrete', prismGeo([[zN, H], [zN, H + rise], [zS, H]], -w / 2, w / 2), 0, 0, 0, { color: 0xb0aa9e });
    p.boxC('eternit', w + 0.5, 0.12, L + 0.14, 0, H + rise / 2 + 0.07, (zN + zS) / 2 + 0.0, { rx: ang, color: 0x9a968c, tm: 2 });
    // the north light: glass in steel frames, some of it gone
    p.quad('windowDark', w - 0.3, rise - 0.3, 0, H + 0.12 + (rise - 0.3) / 2, zN - 0.04, { ry: PI, color: 0xb8c6cc, cast: false });   // (dirty glass, and nobody inside to light it)
    for (let k = 0; k <= 16; k++) p.box('metal', 0.09, rise - 0.2, 0.06, -w / 2 + 0.15 + k * ((w - 0.3) / 16), H + 0.05, zN - 0.07, { color: 0x3e3e3a, cast: false });
    p.box('metal', w - 0.2, 0.08, 0.06, 0, H + 0.1 + (rise - 0.3) / 2, zN - 0.07, { color: 0x3e3e3a, cast: false });
    for (let k = 0; k < 5; k++) {
      const bx = -w / 2 + 1.6 + R.next() * (w - 3.2);
      p.quad('windowDark', 2.6 + R.next() * 2.4, 0.9 + R.next() * 1.1, bx, H + 0.4 + R.next() * 1.2, zN - 0.05, { ry: PI, color: 0x101210, cast: false });
    }
  }
  // gutters at the foot of each slope, and the downpipes on the south side
  for (let i = 1; i <= teeth; i++) p.boxC('metal', w + 0.3, 0.14, 0.2, 0, H + 0.08, -d / 2 + i * td - (i === teeth ? -0.12 : 0.1), { color: 0x5a5a54, cast: false });
  for (const gx of [-17.1, -5.7, 5.7, 17.1]) p.cyl('metal', 0.08, 0.08, H, gx, 0, d / 2 + 0.14, { color: 0x5a5a54, seg: 6, cast: false });
  // rows of windows on the long sides, most of them broken
  for (const s of [-1, 1]) {
    for (let i = 0; i < 11; i++) {
      const wx = -w / 2 + 3 + i * ((w - 6) / 10);
      p.push(wx, 0, s * (d / 2), s > 0 ? 0 : PI);
      p.box('concrete', 2.9, 0.14, 0.3, 0, 3.0, 0.08, { color: 0x9a968c, cast: false });
      p.quad('windowDark', 2.6, 2.4, 0, 4.25, 0.03, { color: 0x2a302e, cast: false });
      for (let k = 1; k < 4; k++) p.box('metal', 0.06, 2.4, 0.05, -1.3 + k * 0.65, 3.05, 0.05, { color: 0x3e3e3a, cast: false });
      p.box('metal', 2.6, 0.06, 0.05, 0, 4.25, 0.05, { color: 0x3e3e3a, cast: false });
      if (R.next() < 0.45) p.quad('windowDark', 0.6, 1.1, -0.97 + Math.floor(R.next() * 4) * 0.65, 3.65 + Math.floor(R.next() * 2) * 1.2, 0.05, { color: 0xa8b4b8, cast: false });
      p.pop();
    }
  }
  // the yard side: the slogan, still optimistic
  p.push(0, 0, d / 2, 0);
  signAt(W, 'PATRIA ARE NEVOIE DE ZACUSCĂ!', 'concreteLetters', 30, 1.3, 0, 7.15, 0.06, { px: 64, back: false });
  p.pop();
  // the west gable: the letters, the sliding door, the small door
  p.push(-w / 2, 0, 0, -PI / 2);          // local +z: west (out), local +x: south
  signAt(W, 'COMBINATUL NAȚIONAL DE\nCONSERVARE A LEGUMELOR', 'concreteLetters', 21, 2.0, 0, 7.5, 0.06, { px: 80, back: false });
  // the sliding door, chained shut
  p.box('metalPlate', 7.2, 5.8, 0.16, -2, 0, 0.1, { color: 0x6a7a6a, tm: 1.5 });
  for (let k = 0; k < 5; k++) p.box('metal', 7.2, 0.1, 0.06, -2, 0.6 + k * 1.2, 0.21, { color: 0x4a5a4a, cast: false });
  p.box('metal', 16, 0.22, 0.24, 0.5, 5.85, 0.14, { color: 0x3a3a38 });                         // its rail
  p.box('metal', 0.1, 0.5, 0.06, 1.5, 1.0, 0.22, { color: 0x2a2a28, cast: false });             // chain
  p.box('metal', 0.16, 0.2, 0.08, 1.5, 0.82, 0.25, { color: 0x8a7a3a, cast: false });           // padlock
  signAt(W, 'SECȚIA 1', 'white', 1.4, 0.4, -2, 4.6, 0.19, { px: 40, back: false });
  // the small door: a step, a canopy, a lamp, a sign
  const dz = FACTORY.door.z - z;
  p.box('concrete', 2.0, 0.16, 1.0, dz, 0, 0.5, { color: 0x9a968c, cast: false });
  P.doorSlab(W, dz, 0.16, { color: 0x4a6a5a, frame: 0x3a3a36, w: 1.1, h: 2.2 });
  p.box('concrete', 2.1, 0.14, 1.1, dz, 2.75, 0.55, { color: 0x9a968c });
  p.box('metal', 0.3, 0.16, 0.22, dz, 2.58, 0.25, { color: 0x3a3a38, cast: false });
  p.sphere('lamp', 0.1, dz, 2.5, 0.3, { color: 0xfff0c0, cast: false });
  W.cell.addLight(p.world(dz, 2.35, 0.9, new THREE.Vector3()), { color: 0xffc070, intensity: 3.2, distance: 8, flicker: 0.05 });   // the Paznic keeps one bulb on
  signAt(W, 'SECȚIA 1 — ZACUSCĂ\nINTRAREA PERSONALULUI', 'rusty', 2.6, 0.62, dz, 3.35, 0.06, { px: 48, back: false });
  const door = p.world(dz, 1.1, 0.25);
  const out = p.world(dz, 0, 1.9);
  const yawOut = W.worldYawOf(0, 1);
  // the poster, still optimistic
  p.quad('posterOld', 2.2, 1.6, dz + 4.0, 2.2, 0.03, { color: 0xd8c8a8, cast: false });
  const poster = p.world(dz + 4.0, 2.2, 0.15);
  p.pop();
  p.pop();
  W.doors.push({ lot: 'factoryHall', pos: door, spawn: { x: out.x, z: out.z, yaw: yawOut }, yawIn: PI, interior: 'factory_hall', owner: null, name: 'Hala Principală' });
  addActivator(cell, { pos: poster, radius: 0.9, verb: 'Citește Afișul', sub: 'Faded poster', onUse: () => G.ui.openBook('factoryPoster') });
}

// ---------------------------------------------------------------- the yard
function yard(W, cell) {
  const p = W.p;
  const rng = new RNG(1974);
  const F = FACTORY.fence, Gt = FACTORY.gate;
  // concrete fence on three sides, from the quarry face round to the gate
  P.fence(W, [[F.x0, Gt.z0 - 0.35], [F.x0, F.z0], [F.x1, F.z0]], 'concrete', { h: 2.2 });
  P.fence(W, [[F.x1, F.z1], [F.x0, F.z1], [F.x0, Gt.z1 + 0.35]], 'concrete', { h: 2.2 });
  // the gate: two pillars, two leaves rusted open
  for (const zc of [Gt.z0 - 0.35, Gt.z1 + 0.35]) {
    p.push(F.x0 + 0.1, PY, zc, 0);
    p.box('concrete', 0.7, 3.2, 0.7, 0, 0, 0, { color: 0xb0aaa0, col: true });
    p.box('concrete', 0.86, 0.16, 0.86, 0, 3.2, 0, { color: 0x9a948a, cast: false });
    p.pop();
  }
  for (const [zc, s] of [[Gt.z0 + 0.12, 1], [Gt.z1 - 0.12, -1]]) {
    const L = 3.5, yaw = s > 0 ? 0.08 : -0.1;          // swung back against the inside of the fence
    p.push(F.x0 + 0.5, PY, zc, yaw);
    for (const y of [0.18, 2.0]) p.box('metalRust', L, 0.08, 0.06, L / 2, y, 0, { color: 0x8a8a80 });
    for (const xx of [0.04, L - 0.04]) p.box('metalRust', 0.08, 1.9, 0.06, xx, 0.18, 0, { color: 0x8a8a80 });
    for (let k = 1; k < 22; k++) p.box('metal', 0.03, 1.82, 0.03, k * (L / 22), 0.22, 0, { color: 0x5a5a52, cast: false });
    p.box('paint', 1.3, 0.8, 0.03, L / 2, 0.85, 0.04, { color: 0x7a2a1a, cast: false });
    p.pop();
    W.cell.col.addOBB(F.x0 + 0.5 + Math.cos(yaw) * L / 2, zc - Math.sin(yaw) * L / 2, L / 2, 0.06, yaw, PY, PY + 2.1);
  }
  p.push(F.x0 - 0.22, PY, Gt.z0 - 3.0, -PI / 2);
  signAt(W, 'C.N.C.L. — INTRAREA INTERZISĂ\nPERSOANELOR STRĂINE', 'red', 3.2, 0.7, 0, 1.45, 0, { px: 48, back: false });
  p.pop();
  // the guard booth, the Paznic's chair, his bulb
  p.push(206.5, PY, 26.6, 0);
  P.shed(W, { mat: 'panel', w: 2.2, d: 2.0, h: 2.4, color: 0xc8c0a8, flat: true, roof: 'metalPlate', roofColor: 0x7a7a72, door: false });
  p.box('window', 1.2, 0.9, 0.06, 0, 1.2, 1.02, { cast: false });
  signAt(W, 'POARTA 1', 'white', 1.0, 0.3, 0, 2.15, 1.03, { px: 40, back: false });
  p.box('metal', 0.08, 0.08, 0.3, -0.7, 2.25, 1.12, { color: 0x2a2a2a, cast: false });
  p.sphere('lamp', 0.09, -0.7, 2.2, 1.28, { color: 0xfff0c0, cast: false });
  W.cell.addLight(p.world(-0.7, 2.1, 1.8, new THREE.Vector3()), { color: 0xffc070, intensity: 3.5, distance: 8 });
  p.pop();
  p.push(205, PY, 29.5, -PI / 2); P.plasticChair(W, { color: 0x3a6a3a }); p.pop();
  p.push(204, PY, 28.4, 0); P.barrel(W, { color: 0x3a4a6a, s: 0.8 }); p.pop();
  p.push(203.2, PY, 25.4, -PI / 2);
  P.postSign(W, 'STOP\nCONTROL', 'red', 0.8, 0.5, { metal: true, height: 1.8 });
  p.pop();
  // the north side: four tanks and the pipe bridge between them and the hall
  for (let i = 0; i < 4; i++) {
    const tx = 216 + i * 9, tz = 6.4;
    p.push(tx, PY, tz, 0);
    p.cyl('metalRust', 2.5, 2.5, 6.5, 0, 0.6, 0, { seg: 12, tm: 2, col: true });
    p.cone('metalRust', 2.6, 1.2, 0, 7.1, 0, { seg: 12 });
    for (const s of [-1, 1]) p.box('metal', 0.3, 0.6, 0.3, s * 1.8, 0, 0, { color: 0x4a4a48 });
    p.pop();
  }
  for (let k = 0; k < 6; k++) {
    const sx = 214 + k * 8;
    p.push(sx, PY, 10.4, 0);
    for (const s of [-1, 1]) p.box('metal', 0.22, 5.6, 0.22, 0, 0, s * 0.62, { color: 0x5a5a54, col: true });
    p.box('metal', 0.22, 0.22, 1.6, 0, 5.4, 0, { color: 0x5a5a54 });
    p.pop();
  }
  p.cylC('metalRust', 0.32, 0.32, 44, 234, PY + 5.95, 10.1, { rz: PI / 2, seg: 8, tm: 2 });
  p.cylC('metalRust', 0.2, 0.2, 44, 234, PY + 5.85, 10.75, { rz: PI / 2, seg: 8, tm: 2, color: 0xc8b8a0 });
  // the pipe that feeds the basin, from the hall across the yard
  p.cylC('metalRust', 0.2, 0.2, 35.6, 247, PY + 2.75, 55.9, { rx: PI / 2, seg: 8, tm: 2, color: 0xc8b8a0 });
  for (const sz of [44, 52, 60, 68]) { p.push(247, PY, sz, 0); p.box('metal', 0.16, 2.6, 0.16, 0, 0, 0, { color: 0x5a5a54, col: true }); p.pop(); }
  p.cylC('metalRust', 0.2, 0.2, 1.4, 247, PY + 2.15, 73.6, { seg: 8, color: 0xc8b8a0 });
  p.box('neon', 0.09, 1.55, 0.09, 247, PY - 0.1, 73.6, { color: 0x7ad030, cast: false });
  // chimney, between the hall and the quarry
  p.push(262, PY, 22, 0);
  p.cyl('brick', 2.2, 1.5, 34, 0, 0, 0, { seg: 12, tm: 3, col: true });
  for (const h of [10, 20, 30]) p.cyl('paint', 1.95 - h * 0.018, 1.95 - h * 0.018, 1.2, 0, h, 0, { seg: 12, color: h === 30 ? 0xd8d0c0 : 0xc84a3a, cast: false });
  p.pop();
  // water tower, transformer
  p.push(214, PY, 62, 0.2); P.waterTower(W); p.pop();
  p.push(258, PY, 62, PI / 2); P.transformer(W); p.pop();
  // the 17 barrels (the inventory says 18)
  const bx = 214, bz = 84;
  let n = 0;
  for (let row = 0; row < 3 && n < 17; row++) for (let i = 0; i < 6 && n < 17; i++, n++) {
    p.push(bx + i * 0.66 + (row % 2) * 0.33, PY + row * 0.86, bz, 0);
    P.barrel(W, { color: [0x3a5a8a, 0x8a3a2a, 0x3a6a3a][(i + row) % 3], col: row === 0 });
    p.pop();
  }
  p.push(bx + 1.6, PY, bz + 1.6, PI);
  P.postSign(W, 'INVENTAR 1989:\n18 BUTOAIE', 'paper', 1.2, 0.5, { height: 1.4 });
  p.pop();
  addActivator(cell, {
    pos: V(bx + 1.6, PY + 1.2, bz), radius: 1.6, verb: 'Numără Butoaiele', sub: 'A stack of barrels',
    onUse: () => {
      G.flags.barrelCount = (G.flags.barrelCount || 0) + 1;
      G.ui.notify(G.flags.barrelCount < 3 ? 'You count seventeen barrels. The inventory sheet says eighteen. You count again. Seventeen.' : 'Seventeen. Somewhere in this valley there is an eighteenth barrel, and it knows what it did.');
      G.skills.use('bureaucracy', 0.5);
    },
  });
  // piles of jars that never shipped
  for (const [jx, jz] of [[216, 50], [226, 52.5], [234, 50.5], [240, 54]]) {
    p.push(jx, PY, jz, rng.next() * 0.4);
    p.box('wood', 1.2, 0.15, 1.0, 0, 0, 0, { color: 0x8a6a4a, col: true });
    for (let i = 0; i < 18; i++) P.jarProp(W, -0.45 + (i % 6) * 0.18, 0.15 + Math.floor(i / 6) * 0.18, -0.2 + Math.floor(i / 6) * 0.05, { contents: 0x3a2a1a, lid: 0x8a6a3a });
    p.pop();
  }
  // a dead lorry by the quarry, pallets, a forklift with no forks
  p.push(263, PY, 66, 0.12);
  p.box('metalRust', 2.4, 1.2, 6.5, 0, 0.6, 0, { color: 0x6a7a5a, tm: 2, col: true });
  p.box('metalRust', 2.4, 1.4, 2.0, 0, 1.8, 2.3, { color: 0x6a7a5a });
  p.box('windowDark', 2.42, 0.6, 1.0, 0, 2.3, 2.5, { cast: false });
  for (const sx of [-1, 1]) for (const sz of [-2, 2]) p.cylC('paint', 0.5, 0.5, 0.3, sx * 1.2, 0.5, sz, { rz: PI / 2, seg: 10, color: 0x1a1a1a });
  p.pop();
  for (const [px, pz, n2] of [[257, 4.4, 3], [259.5, 4.6, 2], [262, 5, 4]]) {
    for (let i = 0; i < n2; i++) { p.push(px, PY + i * 0.15, pz, 0.05 * i); p.box('woodH', 1.2, 0.14, 1.0, 0, 0, 0, { color: 0x9a7a52, col: i === 0, tm: 0.6 }); p.pop(); }
  }
  for (let i = 0; i < 5; i++) { p.push(258 + (i % 3) * 0.95, PY + Math.floor(i / 3) * 0.68, 9.2 + (i % 2) * 0.2, 0.1 * i); P.crate(W, { s: 0.9 }); p.pop(); }
  p.push(266, PY, 7, 0.6);
  p.box('paint', 1.2, 1.0, 2.0, 0, 0.25, 0, { color: 0xd8a020, col: true });
  p.box('metal', 1.1, 0.06, 1.0, 0, 2.2, -0.2, { color: 0x3a3a38 });
  for (const s of [-1, 1]) p.box('metal', 0.08, 2.2, 0.08, s * 0.5, 0.25, 0.3, { color: 0x3a3a38 });
  for (const s of [-1, 1]) for (const zz of [-0.7, 0.6]) p.cylC('paint', 0.3, 0.3, 0.22, s * 0.55, 0.3, zz, { rz: PI / 2, seg: 8, color: 0x1a1a1a });
  p.pop();
}

// ---------------------------------------------------------------- the quarry
// Rubble at the foot of the faces and on the benches, a warning, and in the
// first face the door of the Strategic Jar Reserve: a round steel door in a
// concrete portal, locked since December 1989.
function quarryFloor(W) {
  const p = W.p;
  const R = new RNG(1971), Q = QUARRY, Pd = Q.pad, PER = Q.face + Q.bench;
  // rubble at the foot of the east face, and on the first three benches
  for (let i = 0; i < 26; i++) {
    const z = R.range(4, 94);
    if (Math.abs(z - Q.vault.z) < 7) continue;
    const x = Pd.x1 - R.range(0.6, 2.4);
    p.push(x, W.ground(x, z) - 0.2, z, R.next() * 6); P.rock(W, { s: R.range(0.4, 1.1), color: 0xc8c0b0 }); p.pop();
  }
  for (let k = 1; k <= 3; k++) for (let i = 0; i < 10; i++) {
    const z = R.range(-2, 100), x = Pd.x1 + k * PER - R.range(0.5, 3.2);
    p.push(x, W.ground(x, z) - 0.2, z, R.next() * 6); P.rock(W, { s: R.range(0.5, 1.3), color: 0xc0b8a8, col: false }); p.pop();
  }
  p.push(264.5, PY, 30, -PI / 2);
  P.postSign(W, 'CARIERA C.N.C.L.\nPERICOL DE SURPARE', 'danger', 1.6, 0.62, { metal: true });
  p.pop();
}

// What a combine leaves in its yard: two shipping containers that never shipped, a
// stack of concrete pipes for a sewer that was never dug, and a mountain of crates.
function yardClutter(W) {
  const p = W.p;
  const container = (x, z, rot, color, y = PY, open = false) => {
    p.push(x, y, z, rot);
    p.box('tin', 6.1, 2.6, 2.44, 0, 0, 0, { color, tm: 1.6 });
    p.box('metalRust', 6.12, 0.14, 2.46, 0, 2.5, 0, { color: 0x9a7a5a, cast: false, tm: 1 });
    for (const s of [-1, 1]) p.box('metal', 0.12, 2.6, 0.12, s * 3.0, 0, 1.17, { color: 0x4a4a46, cast: false });
    if (open) {
      p.box('paint', 0.03, 2.4, 2.3, -3.06, 0.1, 0, { color: 0x101010, cast: false });                        // the dark inside
      p.push(-3.05, 0.05, 1.2, 0.0); p.box('tin', 0.06, 2.45, 1.18, -0.6, 0, 0.55, { ry: -1.0, color, tm: 1.2 }); p.pop();
    } else {
      p.box('metal', 0.05, 2.3, 2.2, -3.07, 0.15, 0, { color: new THREE.Color(color).multiplyScalar(0.8).getHex(), cast: false });
      for (const zz of [-0.5, 0.5]) p.box('metal', 0.06, 2.2, 0.04, -3.1, 0.2, zz, { color: 0x3a3a38, cast: false });
    }
    signAt(W, 'C.N.C.L. EXPORT', 'white', 1.6, 0.34, 0, 1.9, 1.235, { px: 40, back: false });
    p.pop();
    const c = p.world(x, 0, z, new THREE.Vector3());
    W.cell.col.addOBB(x, z, 3.05, 1.22, rot, y, y + 2.6);
    void c;
  };
  container(223, 54, 0.08, 0x8a3a24, PY, true);
  container(223.4, 57.4, 0.05, 0x2a5a7a);
  container(223.2, 57.3, -0.03, 0x6a7a3a, PY + 2.6);
  // concrete pipes, in a pyramid, one rolled away
  for (const [dx, dy] of [[-0.75, 0], [0.75, 0], [0, 1.25]]) p.cylC('concrete', 0.72, 0.72, 2.4, 206 + dx, PY + 0.72 + dy, 74, { rx: PI / 2, seg: 12, color: 0xa8a49a });
  p.cylC('concrete', 0.72, 0.72, 2.4, 209.2, PY + 0.72, 77.5, { rx: PI / 2, ry: 0.6, seg: 12, color: 0xa8a49a });
  W.cell.col.addOBB(206, 74, 1.5, 1.2, 0, PY, PY + 2.7);
  W.cell.col.addOBB(209.2, 77.5, 0.75, 1.2, 0.6, PY, PY + 1.44);
  // crates of empty jars, never filled
  const R = new RNG(1985);
  for (let i = 0; i < 14; i++) {
    const x = 226 + (i % 5) * 1.05 + R.range(-0.1, 0.1), z = 93 + Math.floor(i / 5) * 1.0, h = i >= 10 ? 0.75 : 0;
    p.push(x, PY + h, z, R.range(-0.1, 0.1)); P.crate(W, { s: 0.9, col: i < 5 }); p.pop();
  }
  W.cell.col.addOBB(228.1, 94, 2.7, 1.5, 0, PY, PY + 1.5);
}

function vaultDoor(W, cell) {
  const p = W.p;
  const { x, z } = FACTORY.vault;
  p.push(x, PY, z, -PI / 2);                 // local +z: west, out of the rock; local +x: south
  p.box('concrete', 8, 6.6, 3.2, 0, -0.2, -0.2, { color: 0xa8a294, tm: 2.5 });
  const c0 = p.world(0, 0, -0.2, new THREE.Vector3());
  W.cell.col.addOBB(c0.x, c0.z, 4, 1.6, p.rot(), PY - 0.2, PY + 6.4);
  p.box('concrete', 8.5, 0.4, 3.5, 0, 6.2, -0.2, { color: 0x8e897e, cast: false });                 // the lintel
  p.box('paint', 5.0, 4.8, 0.06, 0, 0.1, 1.41, { color: 0x1a1c1a, cast: false });                  // the recess
  // the door: a steel disc with a ring of bolts, a hub and a wheel
  const cy = 2.5, dz = 1.62;
  p.cylC('metalPlate', 2.15, 2.15, 0.36, 0, cy, dz, { rx: PI / 2, seg: 24, color: 0x9a9c98 });
  p.cylC('metal', 1.75, 1.75, 0.08, 0, cy, dz + 0.2, { rx: PI / 2, seg: 24, color: 0x7a7c78, cast: false });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    p.cylC('metal', 0.08, 0.08, 0.1, Math.cos(a) * 1.95, cy + Math.sin(a) * 1.95, dz + 0.2, { rx: PI / 2, seg: 6, color: 0x4a4a46, cast: false });
  }
  p.cylC('metal', 0.32, 0.32, 0.3, 0, cy, dz + 0.32, { rx: PI / 2, seg: 10, color: 0x3a3a38 });
  for (let i = 0; i < 3; i++) p.boxC('metal', 1.5, 0.08, 0.08, 0, cy, dz + 0.42, { rz: (i / 3) * PI, color: 0xb8a048 });
  for (const yy of [1.2, 3.8]) p.box('metal', 0.5, 0.5, 0.3, -2.2, yy - 0.25, dz - 0.05, { color: 0x4a4a46 });          // hinges
  signAt(W, 'DEPOZITUL STRATEGIC DE BORCANE NR. 1', 'concreteLetters', 7.4, 0.62, 0, 5.55, 1.42, { px: 64, back: false });
  signAt(W, 'ACCES STRICT INTERZIS\nC.N.C.L. — 1974', 'red', 1.0, 0.5, 3.25, 2.2, 1.42, { px: 48, back: false });
  signAt(W, 'STOC: 18.000.000\nBORCANE', 'white', 1.0, 0.45, -3.25, 2.2, 1.42, { px: 48, back: false });
  p.box('concrete', 6.0, 0.25, 2.0, 0, 0, 2.4, { color: 0x9a968c, cast: false });                     // the apron
  const door = p.world(0, 1.3, 2.05, new THREE.Vector3());
  const out = p.world(0, 0, 4.0, new THREE.Vector3());
  const yawOut = W.worldYawOf(0, 1);
  p.pop();
  W.doors.push({ lot: 'vault', pos: door, spawn: { x: out.x, z: out.z, yaw: yawOut }, yawIn: PI, interior: 'factory_vault', owner: null, name: 'Depozitul Strategic Nr. 1' });
  void cell;
}

// ---------------------------------------------------------------- the basin
// The settling basin: a shallow concrete-edged bowl let into the terrace, full
// of something green and warm that is not on any map. The sludge lies level a
// hand below the curb; the mutant vegetables come up out of it.
function basin(W, cell) {
  const p = W.p;
  const Pd = FACTORY_POND;
  const sy = PY - 0.1;
  const geo = new THREE.CircleGeometry(1, 48);
  const sludge = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ color: 0x5a7a2a, emissive: 0x1a3008 }));
  sludge.rotation.x = -PI / 2;
  sludge.scale.set(Pd.rx * 0.995, Pd.rz * 0.995, 1);
  sludge.position.set(Pd.x, sy, Pd.z);
  sludge.receiveShadow = true;
  sludge.name = 'sludge';
  cell.group.add(sludge);
  // the curb
  const N = 56, k = 1.065;
  for (let i = 0; i < N; i++) {
    const a0 = (i / N) * PI * 2, a1 = ((i + 1) / N) * PI * 2;
    const ax = Pd.x + Math.cos(a0) * Pd.rx * k, az = Pd.z + Math.sin(a0) * Pd.rz * k;
    const bx = Pd.x + Math.cos(a1) * Pd.rx * k, bz = Pd.z + Math.sin(a1) * Pd.rz * k;
    const L = Math.hypot(bx - ax, bz - az);
    p.push((ax + bx) / 2, PY, (az + bz) / 2, Math.atan2(-(bz - az), bx - ax));
    p.box('concrete', L + 0.06, 0.24, 0.32, 0, -0.04, 0, { color: 0x8e8a80, cast: false });
    p.pop();
  }
  const bub = new Particles(60, { texture: 'glow', additive: true, scale: 1 });
  cell.group.add(bub.points);
  let bt = 0;
  cell.updaters.push({
    update(dt) {
      const d2 = (G.camera.position.x - Pd.x) ** 2 + (G.camera.position.z - Pd.z) ** 2;
      if (d2 < 90 * 90) {
        bt -= dt;
        if (bt <= 0) {
          bt = 0.15;
          const a = Math.random() * PI * 2, r = Math.sqrt(Math.random()) * 0.9;
          bub.emit(Pd.x + Math.cos(a) * Pd.rx * r, sy + 0.05, Pd.z + Math.sin(a) * Pd.rz * r, 0, 0.25, 0, { life: 1.2, s0: 0.25, s1: 0.05, alpha: 0.6, color: [0.6, 1, 0.3], drag: 0.5 });
        }
        sludge.material.emissive.setRGB(0.1 + Math.sin(G.time * 1.3) * 0.03, 0.2 + Math.sin(G.time * 1.3) * 0.05, 0.03);
      }
      bub.update(dt, null);
    },
  });
  p.push(Pd.x - 16, PY, Pd.z - 8, -PI / 2);
  P.postSign(W, 'BAZIN DE DECANTARE\nNU GUSTAȚI', 'danger', 1.6, 0.6);
  p.pop();
  p.push(Pd.x + 6, PY, Pd.z - Pd.rz * 1.2 - 0.6, PI);
  P.postSign(W, 'SCĂLDATUL INTERZIS\nINCLUSIV PENTRU LEGUME', 'white', 1.8, 0.55, { metal: true });
  p.pop();
}


// ---------------------------------------------------------------- the hall inside
function registerHall() {
  G.cells.register(mkCell('factory_hall', 'Hala Principală — Secția Zacuscă', { owner: 'state', env: { ambient: 0xa8aca4, ground: 0x3a3a36, intensity: 1.35, fog: 0x161816, fogDensity: 0.012 }, surface: 'stone', ambience: 'factory', ceil: 9 }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -20, z0: -26, x1: 20, z1: 2, h: 9, floor: 'concrete', floorColor: 0x9a968c, floorTm: 4, wall: 'concrete', wallColor: 0xb8b2a6, ceil: 'eternit', ceilColor: 0x6a6a64, skirting: false });
    exitDoor(W, cell, 6, 2.1, PI, 'Curtea Combinatului');
    // light shafts from the broken roof
    for (let i = 0; i < 5; i++) cell.addLight(V(-16 + i * 8, 8, -12), { color: 0xd8e0e8, intensity: 5, distance: 18 });
    // conveyor lines with jars that never left
    for (const lz of [-6, -14]) {
      p.box('metal', 30, 0.12, 1.0, 0, 0.95, lz, { color: 0x4a4a46, col: true });
      for (let i = 0; i < 10; i++) p.box('metal', 0.1, 0.95, 0.9, -14.5 + i * 3.2, 0, lz, { color: 0x3a3a38 });
      for (let i = 0; i < 40; i++) P.jarProp(W, -14 + i * 0.72, 1.07, lz, { contents: i % 7 === 0 ? 0x6a8a2a : 0x3a2a1a, lid: 0x8a6a3a });
    }
    // CAZANUL NR. 1
    p.push(12, 0, -20, 0);
    p.cyl('metalRust', 3.2, 2.6, 4.2, 0, 0, 0, { seg: 16, tm: 2, col: true });
    p.cyl('metal', 3.3, 3.3, 0.25, 0, 4.2, 0, { seg: 16, color: 0x3a3a38 });
    p.box('metal', 0.8, 5.5, 0.8, 4.2, 0, 0, { color: 0x4a4a46, col: true });
    signAt(W, 'CAZANUL NR. 1\n18.000.000 BORCANE PENTRU PATRIE', 'rusty', 3.4, 0.9, 0, 2.4, 3.25, { px: 48, back: false });
    p.pop();
    addActivator(cell, { pos: V(12, 2.4, -16.6), radius: 1.2, verb: 'Examinează Cazanul', sub: 'Cazanul Nr. 1', onUse: () => G.ui.notify('A cauldron the size of a house. Inside, at the very bottom, a dried crust of zacuscă from 1989. It is still, somehow, slightly warm.') });
    // the control panel
    p.push(-17.5, 0, -22, PI / 2);
    p.box('metalPlate', 3.0, 1.4, 0.8, 0, 0, 0, { color: 0x5a6a5a, col: true });
    for (let i = 0; i < 8; i++) p.sphere('lamp', 0.06, -1.1 + i * 0.3, 1.25, 0.42, { color: [0xff3020, 0x30ff40, 0xffd020][i % 3], cast: false });
    p.box('paint', 0.3, 0.3, 0.1, 0.9, 0.8, 0.42, { color: 0xc81a10, cast: false });
    p.pop();
    // on top of the panel, in its box since 1987: the big fuse the street lamps need (quests.js: lumini)
    spawnItem(cell, 'sigurantaMare', -17.5, 1.4, -20.9, { uid: 'factory:fuse', owner: 'free', rot: 0.3 });
    addActivator(cell, {
      pos: V(-17.1, 0.9, -21.1), radius: 0.4, verb: 'Apasă Butonul Roșu', sub: '"NU APĂSAȚI"',
      onUse: () => { G.audio?.play('generator'); G.player.shake = 0.4; G.ui.notify(G.flags.pressedRed ? 'Nothing happens. Nothing has happened since 1989.' : 'A siren wails once, coughs, and dies. Somewhere outside, the Paznic wakes up, says "Halt," and goes back to sleep.'); G.flags.pressedRed = true; },
    });
    // copper wire, liberated
    p.push(-12, 0, -24.5, 0);
    p.cylC('wood', 0.6, 0.6, 0.5, 0, 0.6, 0, { rx: PI / 2, seg: 10, color: 0x7a5a3a, col: true });
    p.cylC('metal', 0.45, 0.45, 0.42, 0, 0.6, 0, { rx: PI / 2, seg: 10, color: 0xb87333 });
    p.pop();
    spawnItem(cell, 'copperWire', -10.6, 0.0, -24.2, { uid: 'factory:copperWire', owner: 'free' });
    // the bed of mutant plants and the suspicious pepper
    p.box('soil', 4, 0.15, 3, 2, 0, -24, { color: 0x4a3a28, cast: false });
    for (let i = 0; i < 9; i++) {
      p.sphere('leaves', 0.3 + (i % 3) * 0.1, 0.6 + (i % 3) * 1.1, 0.35, -25 + Math.floor(i / 3) * 0.9, { color: 0x4a9a2a, sy: 1.8 });
      p.sphere('neon', 0.06, 0.8 + (i % 3) * 1.1, 0.9, -24.8 + Math.floor(i / 3) * 0.9, { color: 0x9aff40, cast: false });
    }
    cell.addLight(V(2, 1.0, -24), { color: 0x9aff40, intensity: 4, distance: 7, flicker: 0.15 });
    // the suspicious pepper itself: at the front of the bed, in the gap between two plants, on a
    // crate lid so it sits above the leaves, lit from above (it used to lie inside a bush)
    p.box('wood', 0.42, 0.22, 0.32, 2.25, 0.15, -22.55, { color: 0x6a5038, cast: false });
    cell.addLight(V(2.25, 1.15, -22.4), { color: 0xc8ff70, intensity: 2.2, distance: 3.2, flicker: 0.25 });
    spawnItem(cell, 'pepperSuspicious', 2.25, 0.38, -22.55, { uid: 'factory:suspiciousPepper', owner: 'free', rot: 0.5 });
    spawnItem(cell, 'mutantSeed', 3.4, 0.2, -24.6, { uid: 'factory:seed1', owner: 'free' });
    // crates, pallets, a desk for the shift foreman
    for (let i = 0; i < 8; i++) { p.push(-18 + (i % 4) * 1.0, (Math.floor(i / 4)) * 0.75, -2.2, 0); P.crate(W, { s: 0.9 }); p.pop(); }
    addContainer(cell, { id: 'factory:locker', name: 'Foreman\'s Locker', ro: 'Dulapul Maistrului', pos: V(17.5, 1.0, -2.0), radius: 0.6, owner: null, contents: [['wrench', 1], ['workJacket', 1], ['cigarettes', 1], ['newspaper', 1]] });
    p.box('metalPlate', 0.9, 2.0, 0.5, 17.5, 0, -2.0, { color: 0x6a7a6a, col: true });
    p.box('concrete', 1.2, 4.5, 1.2, -8, 0, -10, { color: 0xa8a296, col: true });
    p.box('concrete', 1.2, 4.5, 1.2, 8, 0, -10, { color: 0xa8a296, col: true });
    signAt(W, 'PROTECȚIA MUNCII\nE DATORIA TA', 'red', 2.0, 0.6, -19.85, 2.5, -10, { px: 48, back: false, ry: PI / 2 });
    signAt(W, 'PLANUL CINCINAL ÎN 4 ANI ȘI JUMĂTATE', 'concreteLetters', 9, 0.6, 0, 6.5, -25.85, { px: 56, back: false });
  }));
}


// ---------------------------------------------------------------- the vault inside
// Depozitul Strategic Nr. 1: a gallery cut into the rock, racks of jars from
// the floor to the vault, eighteen million on paper, and at the far end, on a
// throne of crates, the Pumpkin King and his court.
function rack(W, x, z, len, faces) {
  const p = W.p, d = 0.62, h = 2.9;
  p.push(x, 0, z, 0);
  const n = Math.max(1, Math.round(len / 2));
  for (let i = 0; i <= n; i++) for (const s of [-1, 1]) p.box('metal', 0.07, h, 0.07, s * (d / 2 - 0.035), 0, -len / 2 + i * (len / n), { color: 0x4a5a6a, cast: false });
  for (const y of [0.02, 0.82, 1.62, 2.42]) p.box('metal', d, 0.05, len, 0, y, 0, { color: 0x5a6a7a, cast: false });
  p.box('metal', d, 0.05, len, 0, h - 0.05, 0, { color: 0x5a6a7a, cast: false });
  for (const s of faces) p.quad('jarRows', len - 0.08, 2.4, s * (d / 2 - 0.1), 0.07 + 1.2, 0, { ry: s * PI / 2, uv: [(len - 0.08) / 0.8, 3], cast: false });
  p.pop();
  W.cell.col.addBox(x - d / 2, 0, z - len / 2, x + d / 2, h, z + len / 2);
}

function registerVault() {
  G.cells.register(mkCell('factory_vault', 'Depozitul Strategic Nr. 1', { owner: 'state', env: { ambient: 0xa4b4a0, ground: 0x2a302a, intensity: 1.3, fog: 0x0c120c, fogDensity: 0.018 }, surface: 'stone', ambience: 'cave', ceil: 7 }, (W, cell) => {
    const p = W.p;
    const X = 10, Z0 = -48;
    room(W, { x0: -X, z0: Z0, x1: X, z1: 2, h: 7, floor: 'concrete', floorColor: 0x8a8a80, floorTm: 4, wall: 'stoneWall', wallColor: 0xa8a090, ceil: 'stoneWall', ceilColor: 0x6a665c, skirting: false });
    exitDoor(W, cell, 0, 2.1, PI, 'Curtea Combinatului');
    // racks along the walls and down the middle
    for (const z of [-9, -21, -33]) { rack(W, -X + 0.42, z, 10, [1]); rack(W, X - 0.42, z, 10, [-1]); }
    for (const z of [-12, -20, -28]) { rack(W, -3.4, z, 6, [-1, 1]); rack(W, 3.4, z, 6, [-1, 1]); }
    // the labels of the zones, the plan, the stock
    const lab = [['ZONA A — ZACUSCĂ', -X + 0.05, -3.6], ['ZONA B — ZACUSCĂ', X - 0.05, -3.6]];
    for (const [t, x, z] of lab) signAt(W, t, 'white', 2.0, 0.34, x, 3.3, z, { px: 40, back: false, ry: x < 0 ? PI / 2 : -PI / 2 });
    signAt(W, 'ZONA C — CU FASOLE\nNU DESCHIDEȚI', 'red', 1.2, 0.42, -3.4, 3.2, -8.92, { px: 40, back: false });
    signAt(W, 'ZONA D — EXPORT\n(NU A PLECAT)', 'white', 1.2, 0.42, 3.4, 3.2, -8.92, { px: 40, back: false });
    p.push(0, 0, 1.9, PI);
    signAt(W, 'DEPOZITUL STRATEGIC NR. 1\nSTOC: 18.000.000 BORCANE', 'concreteLetters', 5.4, 1.0, -5.0, 4.8, 0, { px: 56, back: false });
    p.pop();
    signAt(W, 'TOVARĂȘI! ZACUSCA ESTE O ARMĂ.', 'red', 8.0, 0.8, 0, 5.6, Z0 + 0.06, { px: 56, back: false });
    // the court: a dais, a throne of crates, jars piled as tribute, vines everywhere
    const tz = Z0 + 4.2;
    p.box('concrete', 9, 0.3, 6.4, 0, 0, tz, { color: 0x6a6a62, col: true });
    p.box('concrete', 5.4, 0.3, 4, 0, 0.3, tz - 0.6, { color: 0x5e5e56, col: true });
    p.push(0, 0.6, tz - 1.4, 0);
    for (let i = 0; i < 6; i++) { p.push(-1.1 + (i % 3) * 1.1, Math.floor(i / 3) * 1.0, 0, 0.05 * i); P.crate(W, { s: 1.0 }); p.pop(); }
    for (let i = 0; i < 3; i++) { p.push(-1.1 + i * 1.1, 0, 1.15, 0.1 * i); P.crate(W, { s: 0.9 }); p.pop(); }
    p.box('wood', 3.6, 0.2, 0.3, 0, 2.15, 0, { color: 0x8a6a3a });
    for (const s of [-1, 1]) p.box('glowGreen', 0.12, 0.12, 0.12, s * 1.6, 2.4, 0, { color: 0xffffff, cast: false });
    p.pop();
    const R = new RNG(1990);
    for (let i = 0; i < 40; i++) {
      const a = R.next() * PI * 2, r = 2.6 + R.next() * 1.4;
      P.jarProp(W, Math.cos(a) * r, 0.3, tz + Math.sin(a) * r * 0.6, { contents: R.chance(0.15) ? 0x58c030 : 0xa8401c, lid: R.chance(0.7) ? 0xc8a040 : 0x9a9a92 });
    }
    for (let i = 0; i < 14; i++) {
      const s = i % 2 ? 1 : -1, z = -2 - i * 3.3;
      p.cylC('paint', 0.07, 0.09, 7.2, s * (X - 0.15), 3.4, z, { rx: 0.3 * (R.next() - 0.5), seg: 5, color: 0x3a7a2a, cast: false });
      p.sphere('glowGreen', 0.12, s * (X - 0.25), 1.2 + R.next() * 4, z + R.range(-1, 1), { color: 0xffffff, cast: false });
    }
    for (let i = 0; i < 8; i++) p.cylC('paint', 0.08, 0.08, 20, R.range(-6, 6), 6.9, -24 + R.range(-10, 10), { rx: PI / 2, ry: R.range(-0.4, 0.4), seg: 5, color: 0x3a6a2a, cast: false });
    // the pods the court grows from
    for (const [x, z] of [[-6.5, -40], [6.5, -40], [-6, -16], [6, -24]]) {
      p.sphere('glowGreen', 0.55, x, 0.4, z, { sy: 0.7, color: 0xffffff, cast: false });
      p.sphere('leaves', 0.8, x, 0.2, z, { sy: 0.4, color: 0x3a6a2a, cast: false });
    }
    // light: what is left of the bulbs, and the green of the court
    for (const z of [-6, -18, -30]) cell.addLight(V(0, 6.2, z), { color: 0xd8e0c8, intensity: 3.2, distance: 13, flicker: 0.05 });
    cell.addLight(V(0, 3.0, tz + 1), { color: 0x9aff40, intensity: 7, distance: 16, flicker: 0.12 });
    cell.addLight(V(-6.5, 1.2, -40), { color: 0x9aff40, intensity: 3, distance: 8 });
    cell.addLight(V(6.5, 1.2, -40), { color: 0x9aff40, intensity: 3, distance: 8 });
    // the Director's chest, and the reserve itself
    p.push(-7.6, 0, tz + 1.2, PI / 2);
    p.box('metalPlate', 1.2, 0.7, 0.7, 0, 0, 0, { color: 0x5a6a5a, col: true });
    p.box('metal', 1.24, 0.08, 0.74, 0, 0.62, 0, { color: 0x3a3a38, cast: false });
    p.pop();
    addContainer(cell, { id: 'vault:director', name: 'Lada Directorului', ro: 'Lada Directorului', pos: V(-7.6, 0.5, tz + 1.2), radius: 0.7, owner: null, contents: [['zacusca1989', 2], ['borcanBalistic', 1], ['moneyPile', 4], ['goldCoin', 1], ['bookReserve', 1]] });
    for (const [x, z] of [[-1.8, tz + 2.6], [1.6, tz + 2.9], [0.2, tz + 3.2]]) spawnItem(cell, 'zacusca1989', x, 0.32, z, { uid: `vault:jar:${x}`, owner: 'free' });
    // on its board, standing on the beam over the throne
    signAt(W, 'AICI DOMNEȘTE\nREGELE DOVLEAC', 'handRed', 1.6, 0.6, 0, 3.27, tz - 1.3, { px: 48 });
  }));
}


export function buildFactory(W, veg) {
  hall(W, W.cell);
  yard(W, W.cell);
  basin(W, W.cell);
  quarryFloor(W);
  yardClutter(W);
  vaultDoor(W, W.cell);
  registerHall();
  registerVault();
  // weeds through the concrete, birches where nobody parks any more
  const rng = new RNG(1989);
  const Pd = FACTORY_POND, H = FACTORY.hall;
  const clear = (x, z, m) =>
    (x > H.x - H.w / 2 - 1.5 - m && x < H.x + H.w / 2 + 1.5 + m && z > H.z - H.d / 2 - 1.5 - m && z < H.z + H.d / 2 + 1.5 + m) ||
    Math.hypot((x - Pd.x) / (Pd.rx + 1.2 + m), (z - Pd.z) / (Pd.rz + 1.2 + m)) < 1 ||
    (z < 12.5 + m && x > 211 - m && x < 250 + m) ||                           // tanks and the pipe bridge
    (Math.abs(x - 247) < 1.2 + m && z > 38 && z < 75) ||                      // the pipe to the basin
    Math.hypot(x - 214, z - 62) < 3.5 + m ||                                  // water tower
    (x > 212 && x < 219 + m && z > 82.5 - m && z < 87 + m) ||                 // barrels
    (x > 201 && x < 210 && z > 23 && z < 40) ||                               // gate and booth
    (x > 255 - m && z < 13 + m) ||                                            // pallets, forklift
    Math.hypot(x - 258, z - 62) < 2 + m ||                                    // transformer
    Math.hypot(x - 262, z - 22) < 3 + m ||                                    // chimney
    (x > 259 - m && z > 61 - m && z < 71 + m) ||                              // the lorry
    (x > 262 - m && Math.abs(z - FACTORY.vault.z) < 6 + m) ||                 // in front of the vault
    (x > 219 - m && x < 227 + m && z > 52 - m && z < 59.5 + m) ||              // containers
    (x > 204 - m && x < 211 + m && z > 72 - m && z < 79 + m) ||                // concrete pipes
    (x > 225 - m && x < 231.5 + m && z > 92 - m && z < 96 + m) ||              // crates
    x > 267.5;
  for (let i = 0; i < 220; i++) {
    const x = rng.range(202, 268), z = rng.range(2.5, 95.5);
    if (clear(x, z, 0)) continue;
    veg.grass(x, z, PY, { color: new THREE.Color().setRGB(0.7, 0.8, 0.45) });
  }
  for (let i = 0; i < 16; i++) {
    const x = rng.range(203, 265), z = rng.range(42, 95);
    if (clear(x, z, 2.5)) continue;
    veg.tryTree(rng.pick(['birch', 'bush', 'dead']), x, z, PY, 3);
  }
}
