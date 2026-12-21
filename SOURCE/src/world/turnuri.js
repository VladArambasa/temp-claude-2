// THE TWO TOWERS. West of the western strip fields, the Turnul Fasolei, where the Bean
// Zacuscari live (beans in zacuscă: a heresy, they say, only until it is the law); east
// of the eastern fields, the Turnul Ciupercii of the Mushroom Zacuscari (who are from
// Borcanu de Sus in spirit, and in some cases in fact). Every day they meet in the
// square and settle the question with bats. Neither tower is taller than Bloc A1.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { latheGeo } from '../engine/geometry.js';
import { TOWERS } from './layout.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { spawnItem, addContainer, addActivator } from '../systems/interaction.js';
import { bannerTexture } from '../entities/npcModel.js';
import { numberPlate } from './streets.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
function xz(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// where the members stand round their tower in the evening (tower-local: door at +z)
const TL = (T, lx, lz) => { const c = Math.cos(T.rot), s = Math.sin(T.rot); return [T.x + lx * c + lz * s, T.z - lx * s + lz * c]; };
export const TOWER_SPOTS = {
  fasole: {
    bench: TL(TOWERS.fasole, -1.9, 4.4), bench2: TL(TOWERS.fasole, -1.0, 4.4), door: TL(TOWERS.fasole, 0, 4.6),
    yard: [TL(TOWERS.fasole, 2.6, 5.6), TL(TOWERS.fasole, 4.4, 4.2), TL(TOWERS.fasole, 3.4, 7.2)],
    face: TL(TOWERS.fasole, 0, 12),
  },
  ciuperci: {
    bench: TL(TOWERS.ciuperci, -1.9, 4.9), bench2: TL(TOWERS.ciuperci, -1.0, 4.9), door: TL(TOWERS.ciuperci, 0, 5.0),
    yard: [TL(TOWERS.ciuperci, 2.6, 6.0), TL(TOWERS.ciuperci, 4.6, 4.8), TL(TOWERS.ciuperci, 3.4, 7.6)],
    face: TL(TOWERS.ciuperci, 0, 12),
  },
};

// a hanging banner with the tower's sign, as its own mesh (it has its own painted texture)
function hangBanner(W, kind, w, h, x, y, z) {
  const geo = new THREE.PlaneGeometry(w, h);
  const m = new THREE.Mesh(geo, new THREE.MeshLambertMaterial({ map: bannerTexture(kind), side: THREE.DoubleSide }));
  m.position.copy(W.p.world(x, y, z, new THREE.Vector3()));
  m.rotation.y = W.p.rot();
  m.castShadow = true; m.receiveShadow = true;
  W.cell.group.add(m);
}
function batRack(W, color) {
  const p = W.p;
  p.box('wood', 1.2, 0.08, 0.3, 0, 0.9, 0, { color: 0x6a4a2a });
  for (const s of [-1, 1]) p.box('wood', 0.07, 0.95, 0.07, s * 0.55, 0, 0, { color: 0x5a3a20 });
  for (let i = 0; i < 4; i++) p.cyl('wood', 0.022, 0.04, 0.84, -0.4 + i * 0.27, 0.0, 0.12, { rx: -0.22, seg: 7, color: i % 2 ? color : 0xc8a066, cast: false });
  W.cell.col.addOBB(...xz(W, 0, 0), 0.62, 0.22, W.p.rot(), W.p.world(0, 0, 0).y, W.p.world(0, 1.0, 0).y);
}
// bean poles: three hazel rods tied at the top, the vines climbing, the pods hanging
function beanTeepee(W, rng) {
  const p = W.p;
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * PI * 2;
    const bx = Math.cos(a) * 0.5, bz = Math.sin(a) * 0.5;
    const len = 2.25, tilt = Math.atan2(0.5, 2.15);
    p.push(bx, 0, bz, 0);
    p.boxC('wood', 0.035, len, 0.035, -bx / 2, 1.07, -bz / 2, { rx: (bz / 0.5) * -tilt, rz: (bx / 0.5) * tilt, color: 0x8a6a40, cast: false });
    p.pop();
    for (let k = 0; k < 5; k++) {
      const t = 0.15 + k * 0.17, x = bx * (1 - t), z = bz * (1 - t), y = t * 2.1;
      p.sphere('leaves', 0.16, x, y, z, { color: 0x4a8a3a, sx: 1.2, sy: 0.8, cast: false });
      if (rng() < 0.6) p.box('paint', 0.025, 0.15, 0.025, x + 0.08, y - 0.15, z + 0.06, { color: 0x6aa04a, rz: 0.2, cast: false });
    }
  }
  W.cell.col.addCircle(...xz(W, 0, 0), 0.55, W.p.world(0, 0, 0).y, W.p.world(0, 2.2, 0).y);
}

// ---------------------------------------------------------------- Turnul Fasolei
function towerFasole(W) {
  const p = W.p;
  const s = 5.6, H = 9.0;
  p.box('stoneWall', s + 0.7, 0.45, s + 0.7, 0, -0.15, 0, { color: 0x8a8274, tm: 1.2 });
  p.box('stoneWall', s, H, s, 0, 0.3, 0, { color: 0xd8ceae, tm: 2.2 });
  W.cell.col.addOBB(...xz(W, 0, 0), s / 2 + 0.35, s / 2 + 0.35, p.rot(), p.world(0, -0.5, 0).y, p.world(0, 11.2, 0).y);
  // the green band of the order, with its white beans
  p.box('paint', s + 0.04, 0.55, s + 0.04, 0, 3.2, 0, { color: 0x2f6a2a, cast: false });
  for (let f = 0; f < 4; f++) {
    p.push(0, 0, 0, f * PI / 2);
    for (let i = 0; i < 4; i++) p.sphere('paint', 0.09, -2.0 + i * 1.33, 3.47, s / 2 + 0.03, { sx: 1.6, sy: 0.85, sz: 0.4, color: 0xf2ead2, cast: false });
    p.pop();
  }
  // the top: a floor slab, merlons, the hut of the stairs and the flag (11.2 m: under the Bloc)
  p.box('stoneWall', s + 0.5, 0.3, s + 0.5, 0, H + 0.3, 0, { color: 0xb8ae90, tm: 1.2 });
  const n = 4;
  for (let f = 0; f < 4; f++) {
    p.push(0, 0, 0, f * PI / 2);
    for (let i = 0; i <= n; i++) if (i % 1 === 0) p.box('stoneWall', 0.62, 0.75, 0.42, -(s + 0.5) / 2 + 0.31 + i * ((s + 0.5 - 0.62) / n), H + 0.6, (s + 0.5) / 2 - 0.21, { color: 0xd0c6a6, tm: 0.8 });
    p.pop();
  }
  p.box('woodH', 1.6, 1.0, 1.4, 1.3, H + 0.6, -1.3, { color: 0x7a5a38 });
  p.box('tin', 1.9, 0.06, 1.7, 1.3, H + 1.62, -1.3, { color: 0x4a6a3a });
  p.cyl('metal', 0.035, 0.035, 1.55, -1.9, H + 0.6, -1.9, { seg: 6, color: 0x8a8a84 });
  // windows, lit in the evening, on each floor and each side
  for (let f = 0; f < 4; f++) {
    p.push(0, 0, 0, f * PI / 2);
    for (const y of [4.3, 6.9]) { p.push(f === 0 ? -1.4 : 0, 0, s / 2, 0); P.windowAt(W, 0, y, { w: 0.7, h: 1.0, frame: 0x2f6a2a, lit: true }); p.pop(); }
    p.pop();
  }
  // the balcony of the Grand Bean, on the front, over the door
  p.push(0, 5.6, s / 2, 0);
  p.box('wood', 3.0, 0.12, 1.0, 0, 0, 0.5, { color: 0x6a4a2a });
  for (const sx of [-1, 1]) p.boxC('wood', 0.1, 0.1, 1.2, sx * 1.3, -0.35, 0.45, { rx: 0.7, color: 0x5a3a20 });
  p.push(-1.5, 0.12, 0.96, 0); P.railing(W, 3.0, { color: 0x5a3a20 }); p.pop();
  p.pop();
  // the door and its frame of green
  p.push(-1.35, 0.3, s / 2, 0);
  p.box('paint', 1.5, 2.35, 0.08, 0, 0, 0.02, { color: 0x2f6a2a, cast: false });
  P.doorSlab(W, 0, 0, { color: 0x6a4428, w: 1.15, h: 2.15 });
  p.pop();
  numberPlate(W, 1, -0.35, 2.55, s / 2 + 0.008);
  signAt(W, 'TURNUL FASOLEI\nSediul Zacuscarilor de Fasole', 'board', 2.2, 0.62, 1.15, 2.9, s / 2 + 0.06, { px: 56 });
  signAt(W, '«FASOLEA E VIITORUL.»', 'hand', 1.5, 0.3, 1.15, 2.15, s / 2 + 0.05, { px: 44, back: false });
  hangBanner(W, 'fasole', 1.5, 1.05, 1.6, 7.9, s / 2 + 0.03);
  const pos = p.world(-1.35, 1.3, s / 2 + 0.12, new THREE.Vector3());
  const out = p.world(-1.35, 0, s / 2 + 1.7, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

// ---------------------------------------------------------------- Turnul Ciupercii
function towerCiuperci(W) {
  const p = W.p;
  const r = 3.0;
  p.cyl('stoneWall', r + 0.5, r + 0.6, 0.45, 0, -0.15, 0, { seg: 16, color: 0x8a8274 });
  // the stem: white, a little fat at the bottom, as a porcini should be
  p.geo('plaster', latheGeo([[r + 0.25, 0.3], [r + 0.1, 1.6], [r - 0.05, 4.4], [r - 0.15, 7.2], [r - 0.12, 8.1], [0.001, 8.1]], 18), 0, 0, 0, { color: 0xeee6d2 });
  W.cell.col.addCircle(...xz(W, 0, 0), r + 0.3, p.world(0, -0.5, 0).y, p.world(0, 11, 0).y);
  // the cap: a porcini of eleven metres (10.95, to be exact: under the Bloc)
  p.geo('roofTiles', latheGeo([[0.001, 7.98], [4.75, 7.98], [5.0, 8.15], [4.85, 8.55], [4.15, 9.3], [3.0, 10.25], [1.6, 10.8], [0.001, 10.95]], 22), 0, 0, 0, { color: 0xa06a36 });
  p.cyl('paint', 4.7, 4.7, 0.05, 0, 7.97, 0, { seg: 22, color: 0xe2d4ac, cast: false });         // the pale underside
  for (let i = 0; i < 9; i++) { const a = i * 2.4, rr = 1.2 + (i % 3) * 1.0; p.sphere('paint', 0.35 + (i % 2) * 0.15, Math.cos(a) * rr, 10.62 - rr * 0.38, Math.sin(a) * rr, { sy: 0.25, color: 0xb88050, cast: false }); }
  // round windows on two floors
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * PI * 2 + PI / 6;
    for (const y of [3.9, 6.3]) {
      if (y === 3.9 && Math.abs(a - PI / 2) < 0.3) continue;
      p.push(Math.sin(a) * (r - 0.06), 0, Math.cos(a) * (r - 0.06), a);
      p.cylC('paint', 0.38, 0.38, 0.12, 0, y, 0.02, { rx: PI / 2, seg: 12, color: 0x6a4a2a, cast: false });
      p.cylC((i + (y > 5 ? 1 : 0)) % 2 ? 'window' : 'glass', 0.3, 0.3, 0.14, 0, y, 0.02, { rx: PI / 2, seg: 12, color: (i + (y > 5 ? 1 : 0)) % 2 ? 0xffffff : 0x6a8aa0, cast: false });
      p.pop();
    }
  }
  // the door, brown as a cap, in a frame of brown
  p.push(0, 0.3, r - 0.02, 0);
  p.box('paint', 1.6, 2.45, 0.1, 0, 0, 0.06, { color: 0x86552a, cast: false });
  P.doorSlab(W, 0, 0, { color: 0x5a3a20, w: 1.15, h: 2.15 });
  p.pop();
  numberPlate(W, 1, -1.12, 2.35, 2.93);
  hangBanner(W, 'ciuperci', 1.5, 1.05, 0, 6.95, r + 0.02);
  const pos = p.world(0, 1.3, r + 0.2, new THREE.Vector3());
  const out = p.world(0, 0, r + 1.8, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

// mushrooms drying on a rack, and logs with mushrooms growing out of them
function dryingRack(W) {
  const p = W.p;
  p.box('wood', 1.8, 0.06, 0.8, 0, 0.9, 0, { color: 0x8a6a48 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.06, 0.9, 0.06, sx * 0.82, 0, sz * 0.33, { color: 0x6a5038, cast: false });
  p.box('wicker', 1.6, 0.02, 0.62, 0, 0.97, 0, { color: 0xc8a070, cast: false });
  for (let i = 0; i < 16; i++) p.cyl('paint', 0.06, 0.04, 0.02, -0.7 + (i % 8) * 0.2, 1.0, -0.15 + Math.floor(i / 8) * 0.3, { seg: 6, color: 0xb88a5a, cast: false });
  W.cell.col.addOBB(...xz(W, 0, 0), 0.9, 0.4, W.p.rot(), W.p.world(0, 0, 0).y, W.p.world(0, 1.0, 0).y);
}
function mushroomLog(W) {
  const p = W.p;
  P.log(W, { l: 1.8 });
  for (let i = 0; i < 6; i++) {
    const x = -0.7 + i * 0.28, a = i * 1.7;
    p.cyl('paint', 0.025, 0.03, 0.08, x, 0.45 + Math.sin(a) * 0.05, Math.cos(a) * 0.2, { seg: 5, color: 0xe8dcc0, cast: false });
    p.sphere('paint', 0.07, x, 0.55 + Math.sin(a) * 0.05, Math.cos(a) * 0.2, { sy: 0.5, color: 0x8a5a2a, cast: false });
  }
}

// ---------------------------------------------------------------- for the exporter
export const TOWER_EXPORTS = {
  buildings: [
    ['tower_of_the_bean_turnul_fasolei', (W) => towerFasole(W), 'Turnul Fasolei, the tower of the Bean Zacuscari: stone, a green band with white beans, merlons, the Grand Bean\'s balcony and the flag; 11.15 m to the top of the flagpole, under the 11.7 m of Bloc A1 (door faces +Z)'],
    ['tower_of_the_mushroom_turnul_ciupercii', (W) => towerCiuperci(W), 'Turnul Ciupercii, the tower of the Mushroom Zacuscari: a porcini 10.95 m tall, round windows on two floors (door faces +Z)'],
  ],
  props: [
    ['bat_rack', (W) => batRack(W, 0x2f7a2a), 'A rack of bats with green grips, by the door of the Bean tower'],
    ['bean_poles_teepee', (W) => { let q = 77; beanTeepee(W, () => ((q = (q * 16807) % 2147483647) / 2147483647)); }, 'Beans climbing a teepee of poles'],
    ['mushroom_drying_rack', (W) => dryingRack(W), 'Mushrooms drying on a wicker rack'],
    ['log_with_mushrooms', (W) => mushroomLog(W), 'A log with mushrooms growing out of it'],
    ['tower_banner_bean', (W) => hangBanner(W, 'fasole', 1.5, 1.05, 0, 1.2, 0), 'The banner of the Bean Zacuscari'],
    ['tower_banner_mushroom', (W) => hangBanner(W, 'ciuperci', 1.5, 1.05, 0, 1.2, 0), 'The banner of the Mushroom Zacuscari'],
  ],
};

// ---------------------------------------------------------------- the interiors
let registered = false;
function registerTowerInteriors() {
  if (registered || !G.cells) return;
  registered = true;
  const env = { ambient: 0xa89a80, ground: 0x2e2a20, intensity: 1.15, fog: 0x0c0a08, fogDensity: 0.012 };
  const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);

  // ---- the Bean Zacuscari: the ground floor of the keep. A long table, the pot, the bunks.
  G.cells.register(mkCell('tower_fasole', 'Turnul Fasolei', { owner: 'fasolar', env }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -2.6, z0: -2.6, x1: 2.6, z1: 2.6, h: 3.2, wall: 'stoneWall', wallColor: 0xd8ceae, floor: 'floorBoards', floorColor: 0x9a8064 });
    exitDoor(W, cell, -1.35, 2.7, PI, 'Drumul Fasolei');
    winIn(W, 2.69, 0.4, -PI / 2, { curtain: false, jars: 3 });
    winIn(W, -2.69, -0.6, PI / 2, { curtain: false });
    // the long table, the pot of beans (iahnie), bread, jars
    p.push(0.2, 0, 0.1, PI / 2);
    p.box('wood', 2.4, 0.07, 0.9, 0, 0.74, 0, { color: 0x6a4428 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.07, 0.74, 0.07, sx * 1.1, 0, sz * 0.38, { color: 0x4a2a14, cast: false });
    for (const sx of [-1, 1]) p.box('wood', 2.3, 0.06, 0.32, 0, 0.42, sx * 0.72, { color: 0x6a4428 });
    p.pop();
    cell.col.addBox(-0.32, 0, -1.1, 0.72, 0.8, 1.3);
    p.cyl('metal', 0.22, 0.2, 0.26, 0.2, 0.81, -0.4, { color: 0x2a2a2c, seg: 10 });
    p.cyl('paint', 0.2, 0.2, 0.02, 0.2, 1.05, -0.4, { color: 0x8a5a2a, seg: 10, cast: false });
    item(cell, 'zacuscaBeans', 0.05, 0.81, 0.35, { owner: 'fasolar' });
    item(cell, 'bread', 0.4, 0.81, 0.6, { owner: 'fasolar' });
    // the bunks along the back wall, the rack of bats by the door
    p.push(-1.55, 0, -2.05, 0); F.bed(W); p.pop();
    p.push(-1.55, 1.15, -2.05, 0); p.box('wood', 1.0, 0.08, 2.0, 0, 0, 0, { color: 0x6a4428 }); p.box('cloth', 0.9, 0.12, 1.9, 0, 0.08, 0, { color: 0x3a6a3a }); p.pop();
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.07, 1.4, 0.07, -1.55 + sx * 0.48, 0, -2.05 + sz * 0.95, { color: 0x4a2a14, cast: false });
    p.push(1.9, 0, 2.35, PI); batRack(W, 0x2f6a2a); p.pop();
    // the ladder to the floors above (members only), the trapdoor
    p.push(2.2, 0, -1.9, -PI / 2);
    for (const s of [-1, 1]) p.box('wood', 0.06, 3.2, 0.05, s * 0.22, 0, 0, { color: 0x8a6a40 });
    for (let i = 0; i < 10; i++) p.box('wood', 0.44, 0.04, 0.04, 0, 0.3 + i * 0.3, 0, { color: 0x8a6a40, cast: false });
    p.pop();
    p.box('wood', 0.9, 0.04, 0.9, 2.05, 3.17, -1.9, { color: 0x5a3a20, cast: false });
    addActivator(cell, { pos: V(2.2, 1.6, -1.9), radius: 0.5, verb: 'Urcă', sub: 'Scara spre etaj', onUse: () => G.ui.notify('The trapdoor is bolted from above. Somebody up there shouts: «Parola!» You do not know the password. Somebody else shouts: «E fasole, prostule!» The bolt stays.') });
    // the jar shelf (the reserve), the stove, the founder on the wall
    p.push(-2.45, 0, 1.0, PI / 2); F.jarShelf(W, 1.4, 1.8, 3); p.pop();
    addContainer(cell, { id: 'tower_fasole:rezerva', name: 'Rezerva de Fasole', ro: 'Rezerva de Fasole', pos: V(-2.3, 1.0, 1.0), radius: 0.7, owner: 'fasolar', contents: [['zacuscaBeans', 3], ['beans', 4]] });
    p.push(2.25, 0, 1.1, -PI / 2); F.aragaz(W); p.pop();
    p.push(0, 0, -2.58, 0);
    signAt(W, 'MOȘ BOB\nFONDATORUL\n1974', 'monastery', 0.7, 0.8, 0.9, 1.4, 0.02, { px: 48, back: true, backColor: 0x5a3a20 });
    signAt(W, 'FASOLEA ESTE ADEVĂRUL.\nCIUPERCA ESTE O PĂRERE.', 'board', 2.0, 0.55, -0.6, 2.5, 0.02, { px: 52 });
    p.pop();
    item(cell, 'bookFasole', -0.1, 0.81, -0.75, { owner: 'fasolar' });
    F.ceilingBulb(W, 0.2, 3.2, 0.1, { shade: 0x3a6a3a });
    cell.addLight(V(0.2, 2.6, 0.1), { color: 0xffd8a0, intensity: 4.5, distance: 8 });
    cell.addLight(V(-1.4, 2.2, 1.6), { color: 0xffd8a0, intensity: 2.0, distance: 6 });
  }));

  // ---- the Mushroom Zacuscari: under the cap. Drying strings, baskets, the secret map.
  G.cells.register(mkCell('tower_ciuperci', 'Turnul Ciupercii', { owner: 'hribu', env }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -2.5, z0: -2.5, x1: 2.5, z1: 2.5, h: 3.1, wall: 'plaster', wallColor: 0xeee6d2, floor: 'floorBoards', floorColor: 0x8a7054, ceil: 'woodH', ceilColor: 0x7a5a38 });
    // the corners are round, really; the cabinets in them pretend
    for (const [x, z] of [[-2.2, -2.2], [2.2, -2.2], [-2.2, 2.2], [2.2, 2.2]]) p.cyl('plaster', 0.5, 0.5, 3.1, x, 0, z, { seg: 8, color: 0xe6dcc6, col: true });
    exitDoor(W, cell, -1.1, 2.6, PI, 'Drumul Ciupercii');
    // the round table, the basket of the day, the jars
    p.cyl('wood', 0.75, 0.75, 0.06, 0.2, 0.74, -0.1, { seg: 14, color: 0x6a4428 });
    p.cyl('wood', 0.09, 0.14, 0.74, 0.2, 0, -0.1, { seg: 8, color: 0x4a2a14, col: true });
    cell.col.addCircle(0.2, -0.1, 0.78, 0, 0.8);
    p.cyl('wicker', 0.24, 0.18, 0.2, 0.0, 0.8, -0.3, { seg: 10, color: 0xc8a070 });
    for (let i = 0; i < 7; i++) p.sphere('paint', 0.06, 0.0 + Math.cos(i) * 0.12, 1.0, -0.3 + Math.sin(i) * 0.12, { sy: 0.55, color: 0x8a5a2a, cast: false });
    item(cell, 'zacuscaCiuperci', 0.5, 0.78, 0.15, { owner: 'hribu' });
    for (const [x, z, r] of [[1.2, -0.4, -PI / 2], [-0.8, -0.3, PI / 2], [0.2, 0.9, PI]]) { p.push(x, 0, z, r); F.chair(W, { color: 0x6a4428 }); p.pop(); }
    // strings of drying mushrooms under the ceiling
    for (let k = 0; k < 3; k++) {
      p.box('paint', 4.0, 0.01, 0.01, 0, 2.7, -1.2 + k * 1.1, { color: 0xd8d0b8, cast: false });
      for (let i = 0; i < 14; i++) p.cyl('paint', 0.05, 0.05, 0.015, -1.8 + i * 0.27, 2.62, -1.2 + k * 1.1, { rx: PI / 2, seg: 6, color: 0xb08050, cast: false });
    }
    // the bunks, the bats, the map
    p.push(-1.4, 0, -1.8, 0); F.bed(W); p.pop();
    p.push(1.85, 0, 2.2, PI); batRack(W, 0x86552a); p.pop();
    p.push(0.3, 0, -2.48, 0);
    signAt(W, 'HARTA LOCURILOR\nSTRICT SECRET\n✕ ✕ ✕', 'forest', 1.3, 0.9, 0, 1.55, 0.02, { px: 48 });
    signAt(W, 'CIUPERCA NU SE GRĂBEȘTE.\nCIUPERCA AȘTEAPTĂ.', 'board', 1.9, 0.5, 0, 2.55, 0.02, { px: 52 });
    p.pop();
    addActivator(cell, { pos: V(0.3, 1.5, -2.4), radius: 0.6, verb: 'Studiază Harta', sub: 'Harta locurilor (strict secret)', onUse: () => G.ui.notify('A map of the valley with crosses where the mushrooms grow. Most of the crosses are in Pădurea Mare. One is on the roof of Bloc A1. One, circled three times, is in Doamna Floarea\'s garden. Underneath, in small letters: «DOAR NOAPTEA».') });
    p.push(2.45, 0, -0.2, -PI / 2); F.jarShelf(W, 1.2, 1.8, 3); p.pop();
    addContainer(cell, { id: 'tower_ciuperci:rezerva', name: 'Rezerva de Ciuperci', ro: 'Rezerva de Ciuperci', pos: V(2.3, 1.0, -0.2), radius: 0.7, owner: 'hribu', contents: [['zacuscaCiuperci', 2], ['mushroom', 4]] });
    item(cell, 'bookCiuperci', 0.0, 0.78, 0.25, { owner: 'hribu' });
    winIn(W, -2.49, 0.6, PI / 2, { curtain: false, w: 0.6, h: 0.6, y: 1.3 });
    F.ceilingBulb(W, 0.2, 3.1, -0.1, { shade: 0x86552a });
    cell.addLight(V(0.2, 2.5, -0.1), { color: 0xffd090, intensity: 4.5, distance: 8 });
    cell.addLight(V(-1.2, 2.1, 1.4), { color: 0xffd090, intensity: 1.8, distance: 6 });
  }));
}

// ---------------------------------------------------------------- builder
export function buildTowers(W, veg) {
  registerTowerInteriors();
  const p = W.p;
  const rng = (() => { let s = 77; return () => ((s = (s * 16807) % 2147483647) / 2147483647); })();
  // Turnul Fasolei
  {
    const T = TOWERS.fasole;
    p.push(T.x, W.groundMin(T.x, T.z, T.rot, 6.4, 6.4), T.z, T.rot);
    const d = towerFasole(W);
    W.doors.push({ lot: 'tower:fasole', pos: d.pos, spawn: d.spawn, yawIn: d.yawIn, interior: 'tower_fasole', owner: 'fasolar', name: 'Turnul Fasolei' });
    p.pop();
    const at = (lx, lz, r, fn) => { const [x, z] = TL(T, lx, lz); p.push(x, W.ground(x, z), z, T.rot + r); const o = fn(); p.pop(); return o; };
    at(-1.45, 4.55, 0, () => P.bench(W));
    at(1.9, 3.5, 0, () => batRack(W, 0x2f6a2a));
    for (const [lx, lz] of [[-4.6, 2.8], [4.8, 1.0], [-4.8, -1.2], [4.9, -3.2]]) at(lx, lz, 0, () => beanTeepee(W, rng));
    at(-4.8, 5.6, 0.2, () => P.woodpile(W, { w: 2.2, h: 1.1 }));
    at(3.2, -4.6, 0, () => P.barrel(W, { color: 0x3a6a3a }));
    // a garden of beans, of course
    at(4.6, -0.4, 0, () => P.gardenBed(W, 1.6, 6.0, 'mixed'));
    veg.tryTree?.('walnut', ...TL(T, -6.5, -5.5), W.ground(...TL(T, -6.5, -5.5)), 3, { s: 0.9 });
  }
  // Turnul Ciupercii
  {
    const T = TOWERS.ciuperci;
    p.push(T.x, W.groundMin(T.x, T.z, T.rot, 7, 7), T.z, T.rot);
    const d = towerCiuperci(W);
    W.doors.push({ lot: 'tower:ciuperci', pos: d.pos, spawn: d.spawn, yawIn: d.yawIn, interior: 'tower_ciuperci', owner: 'hribu', name: 'Turnul Ciupercii' });
    p.pop();
    const at = (lx, lz, r, fn) => { const [x, z] = TL(T, lx, lz); p.push(x, W.ground(x, z), z, T.rot + r); const o = fn(); p.pop(); return o; };
    at(-1.45, 5.05, 0, () => P.bench(W));
    at(2.7, 4.3, 0, () => P.postSign(W, 'TURNUL CIUPERCII\nSediul Zacuscarilor de Ciuperci\n«CIUPERCA VEDE TOT.»', 'board', 2.0, 0.78, { height: 2.2 }));
    at(2.0, 4.0, 0, () => batRack(W, 0x86552a));
    at(4.9, 1.5, PI / 2, () => dryingRack(W));
    at(-4.9, 1.2, PI / 2, () => dryingRack(W));
    at(-4.6, -3.2, 0.6, () => mushroomLog(W));
    at(4.4, -3.6, -0.5, () => mushroomLog(W));
    at(-5.2, 5.4, 0.3, () => P.woodpile(W, { w: 2.0, h: 1.0 }));
    for (const [lx, lz] of [[3.4, 5.6], [3.9, 6.1]]) at(lx, lz, 0, () => p.cyl('wicker', 0.26, 0.2, 0.32, 0, 0, 0, { seg: 10, color: 0xc8a070, col: true }));
    veg.tryTree?.('birch', ...TL(T, 6.8, -5.0), W.ground(...TL(T, 6.8, -5.0)), 3, { s: 0.9 });
    veg.tryTree?.('birch', ...TL(T, -6.4, -6.0), W.ground(...TL(T, -6.4, -6.0)), 3, { s: 0.85 });
  }
}

// trampled ground round the towers
export function paintTowers(ctx) {
  for (const T of Object.values(TOWERS)) {
    ctx.fillStyle = 'rgba(122,108,76,0.5)';
    ctx.beginPath(); ctx.ellipse(T.x, T.z - 2.0, 9.5, 8.5, 0, 0, PI * 2); ctx.fill();
    ctx.fillStyle = 'rgba(112,96,66,0.55)';
    ctx.beginPath(); ctx.ellipse(T.x, T.z - 4.6, 3.2, 2.2, 0, 0, PI * 2); ctx.fill();
  }
}
