// CĂMINUL CULTURAL BORCANU DE JOS (1.1.0). On the north side of the square, «ÎNCHIS PENTRU RENOVARE
// (din 2004)». Inside: the hall with its stage and its curtain, the rows of chairs under twenty years
// of dust, the buffet, and in the corner the office of the director — Moș Pantelimon, from 1962 to
// 2004, who never gave the keys back. Under the stage, the cellar: since March the depot of the jar
// gang of Peștera Cepei, and before that, for fifty years, nothing — then four hundred empty jars,
// every one with a name and a year on its label (data/questsRoads.js: borcaneFurate).
// Behind the building, the coal chute, padlocked from inside, except on Tuesday and Friday nights.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt, jarProp, crate, barrel, sack } from './props.js';
import * as F from './furniture.js';
import { mkCell, room, exitDoor, winIn } from './interiors.js';
import { Cell } from './cells.js';
import { spawnItem, addActivator, addContainer, addLoadDoor } from '../systems/interaction.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FL = () => G.flags;

// the building, in the frame the square put it in (world/village.js: camin, at (-12, -31), front to +z)
export const CAMIN = { x: -12, z: -31, w: 16, d: 11 };
const toW = (lx, lz) => [CAMIN.x + lx, CAMIN.z + lz];
// the coal chute at the back (north wall), and where you stand when you come up out of it
const [HX, HZ] = toW(4.2, -CAMIN.d / 2 - 0.35);
export const CAMIN_HATCH = { x: HX, z: HZ, out: { x: HX, z: HZ - 1.4, yaw: 0 } };
// where the handcart stands on a delivery night (along the back wall: behind the cămin there are three
// metres of grass before the neighbour's fence), the two men unloading it, the old man with the lantern
export const CAMIN_NIGHT = {
  cart: { x: HX - 4.0, z: HZ - 1.3, rot: Math.PI / 2 },
  men: [[HX - 1.3, HZ - 0.9], [HX - 2.5, HZ - 1.9]],
  lantern: { x: HX + 1.0, z: HZ - 0.9 },
};

// Tuesday and Friday nights, from one to three, while the gang still comes down (systems/roads.js)
export const deliveryNight = () => !!G.roads?.deliveryNow?.();
// the chute: open from outside on a delivery night, or once somebody has lifted the bar from inside —
// until the gang is dealt with and a board is nailed across it (systems/roads.js: hatchLook)
export const hatchOpen = () => deliveryNight() || (!!FL().caminHatchOpen && !FL().gangResolved);

const LABELS = ['MARIA — 1971', 'FLOAREA — 1983', 'ION B. — 1974', 'LENI (MAGAZIN) — 1979', 'MITICĂ — 1998', 'TACHE — 1998', 'BEBE (HAN) — 1991', 'PĂR. HARALAMBIE — 1975', 'VETA — 1966', 'ILEANA — 1999', 'GETA — 1983', 'COSTEL — 2003', 'DR. CEAPĂ — 1988', 'PRIMĂRIA — 1989 (2 BUC.)', 'LENUȚA — 1994', 'VASILE — 1987', 'GICĂ — 1977', 'IONEL — 2001', 'SANDU — 2009 (DIN ITALIA)', 'LUCREȚIA — 1950 (PRIMUL)'];

// ---------------------------------------------------------------- outside: the chute
export function buildCaminExterior(W) {
  const p = W.p, cell = W.cell;
  const y = W.ground(HX, HZ);
  p.push(HX, y, HZ, PI);
  // a low concrete box against the wall, two iron leaves sloping down to it, a padlock (inside)
  p.box('concrete', 1.5, 0.45, 1.0, 0, 0, -0.1, { color: 0x8a867c, col: true });
  for (const s of [-1, 1]) p.boxC('metalRust', 0.7, 0.04, 1.02, s * 0.36, 0.52, -0.1, { rx: -0.3, color: 0x6a4a34, tm: 0.8 });
  p.boxC('metal', 0.06, 0.06, 1.0, 0, 0.56, -0.1, { rx: -0.3, color: 0x3a3a3a });
  signAt(W, 'CĂRBUNE', 'paper', 0.5, 0.16, 0, 0.62, -0.62, { px: 32, back: false, rx: -0.3 });
  p.pop();
  addActivator(cell, {
    pos: V(HX, y + 0.6, HZ), radius: 1.0, priority: 0.1,
    verb: () => (hatchOpen() ? 'Coboară prin Trapă' : 'Examinează Trapa'),
    sub: () => (hatchOpen() ? 'Pivnița Căminului' : 'Trapa de cărbune a căminului'),
    onUse: () => {
      if (hatchOpen()) {
        if (deliveryNight() && !FL().caminHatchOpen) G.roads?.sawDelivery?.('hatch');
        G.cells.enter('camin_cellar', 'chute');
        return;
      }
      G.roads?.hatchLook?.();
    },
  });
}

// ---------------------------------------------------------------- the empty jars, and their labels
function emptyJar(W, x, y, z, o = {}) {
  const p = W.p;
  const s = o.s ?? 1;
  p.cyl('glass', 0.075 * s, 0.07 * s, 0.17 * s, x, y, z, { seg: 7, cast: false, color: 0xd0e2dc });
  p.cyl('paint', 0.066 * s, 0.066 * s, 0.022 * s, x, y + 0.17 * s, z, { seg: 7, cast: false, color: o.lid ?? 0xb89a3a });
  p.box('paint', 0.07 * s, 0.05 * s, 0.004, x, y + 0.06 * s, z + 0.072 * s, { color: 0xf0e8d0, cast: false });
}
function emptyJarShelf(W, w, h, levels, o = {}) {
  const r = F.shelf(W, w, h, levels, { color: 0x5a4430, d: 0.32 });
  let k = 0;
  for (const yy of r.slots) {
    for (let x = -w / 2 + 0.1; x < w / 2 - 0.08; x += 0.15) {
      k++;
      if (o.full && k % 9 === 0) { jarProp(W, x, yy, 0, { contents: [0xa8401c, 0x9a3a18, 0x6a8a3a][k % 3] }); continue; }
      if (k % 13 === 0) continue;
      emptyJar(W, x, yy, 0, { lid: [0xb89a3a, 0xc8a040, 0x9a8a6a, 0xc84a3a][k % 4] });
    }
  }
  return r;
}

// ---------------------------------------------------------------- inside
export function registerCamin(cells) {
  const hallEnv = { ambient: 0xa89c88, ground: 0x2a2620, intensity: 1.05, fog: 0x0b0a08, fogDensity: 0.012 };
  cells.register(mkCell('camin', 'Căminul Cultural', { owner: null, env: hallEnv, ceil: 4.2 }, (W, cell) => {
    const p = W.p;
    const X0 = -7.6, X1 = 7.6, Z0 = -5.2, Z1 = 5.2;
    room(W, { x0: X0, z0: Z0, x1: X1, z1: Z1, h: 4.2, wall: 'plasterOld', wallColor: 0xe6dcc4, floor: 'floorBoards', floorColor: 0xc8b090, ceilColor: 0xe8e0cc });
    exitDoor(W, cell, 0, Z1 + 0.1, PI, 'Borcanu de Jos');
    for (const z of [-1.6, 1.8]) { winIn(W, X0 - 0.1, z, PI / 2, { w: 1.2, h: 1.6, y: 1.1 }); winIn(W, X1 + 0.1, z, -PI / 2, { w: 1.2, h: 1.6, y: 1.1 }); }
    // the stage: eighty centimetres of boards, steps either side, the curtain, and the banner of 1987
    const SZ = -2.7;                       // its front edge
    p.box('floorBoards', X1 - X0, 0.8, SZ - Z0, 0, 0, (Z0 + SZ) / 2, { color: 0xa88a64, col: true });
    p.box('wood', X1 - X0, 0.8, 0.06, 0, 0, SZ + 0.03, { color: 0x6a4a2a, cast: false });
    for (const s of [-1, 1]) {
      p.box('wood', 0.9, 0.4, 0.5, s * 6.4, 0, SZ + 0.25, { color: 0x7a5a38, col: true });
      for (const k of [0, 1]) p.box('cloth', 0.7, 3.4, 0.12, s * (6.9 - k * 0.55), 0.8, Z0 + 0.3 + k * 0.08, { color: 0x7a1418, cast: false });
      p.box('cloth', 1.6, 3.4, 0.1, s * 5.6, 0.8, SZ - 0.15, { color: 0x8a1a1e, cast: false, ry: s * 0.12 });
    }
    p.box('cloth', X1 - X0, 0.55, 0.1, 0, 3.65, SZ - 0.12, { color: 0x6a1216, cast: false });
    signAt(W, 'CĂMINUL CULTURAL BORCANU DE JOS', 'paper', 6.0, 0.5, 0, 3.05, Z0 + 0.12, { px: 60, back: false });
    signAt(W, '«CÂNTAREA ROMÂNIEI» — FAZA PE COMUNĂ — 1987', 'red', 4.4, 0.4, 0, 2.45, Z0 + 0.12, { px: 44, back: false });
    // a piano under a sheet, on the stage, and a microphone stand that has not heard a voice since 2004
    p.push(-3.6, 0.8, -4.2, 0.1);
    p.box('wood', 1.5, 1.25, 0.6, 0, 0, 0, { color: 0x2a1a12, col: true });
    p.box('cloth', 1.6, 0.05, 0.7, 0, 1.25, 0, { color: 0xe8e4d8, cast: false });
    p.box('cloth', 1.6, 1.0, 0.03, 0, 0.3, 0.33, { color: 0xe8e4d8, cast: false, rx: 0.05 });
    p.pop();
    p.cyl('metal', 0.012, 0.012, 1.5, 0.6, 0.8, -3.6, { seg: 5, color: 0x2a2a2a, cast: false });
    p.sphere('metal', 0.04, 0.6, 2.33, -3.6, { color: 0x1a1a1a, cast: false });
    // the rows of chairs, facing the stage, every one under its dust
    for (let r = 0; r < 4; r++) for (let i = 0; i < 8; i++) {
      if (r === 3 && (i === 0 || i === 7)) continue;
      const x = -4.9 + i * 1.4 + (r % 2) * 0.2, z = -0.9 + r * 1.15;
      p.push(x, 0, z, PI + (((i * 7 + r * 3) % 5) - 2) * 0.03); F.chair(W, { color: 0x6a4a2c }); p.pop();
    }
    // the buffet in the south-east corner: a counter, a fridge from 1986 that still hums, bottles
    p.push(5.6, 0, 3.9, PI); const buf = F.counter(W, 2.8, { color: 0x8a6a4a, top: 0x5a4a3a }); p.pop();
    p.push(7.1, 0, 2.2, -PI / 2); F.fridge(W); p.pop();
    for (let i = 0; i < 5; i++) p.cyl('glass', 0.035, 0.035, 0.24, 4.6 + i * 0.22, 1.05, 3.9, { seg: 6, color: [0x6a9a6a, 0xe8f0e8, 0x7a4a2a][i % 3], cast: false });
    signAt(W, 'BUFET', 'paper', 0.8, 0.3, 5.6, 2.3, Z1 - 0.12, { px: 40, back: false, ry: PI });
    // the director's office (south-west corner): two partitions, a desk, the typewriter, the cabinet
    p.box('plasterOld', 0.12, 2.6, 3.0, -4.2, 0, 3.7, { color: 0xd8ccb4, col: true });
    p.box('plasterOld', 2.3, 2.6, 0.12, -6.45, 0, 2.2, { color: 0xd8ccb4, col: true });
    signAt(W, 'DIRECTOR\nGH. PANTELIMON', 'plaque', 0.7, 0.3, -4.12, 1.75, 2.9, { px: 40, back: false, ry: PI / 2 });
    p.push(-6.1, 0, 4.4, PI); const desk = F.desk(W, { papers: true }); p.pop();
    p.push(-5.9, desk.top.y, 4.35, PI);
    p.box('paint', 0.36, 0.12, 0.3, 0, 0, 0, { color: 0x2a3a2a });
    p.box('paint', 0.32, 0.1, 0.04, 0, 0.12, -0.1, { color: 0x1a2a1a, rx: -0.4 });
    p.pop();
    p.push(-7.2, 0, 2.9, PI / 2); F.filingCabinet(W); p.pop();
    p.push(-4.7, 0, 2.7, PI); F.bookshelf(W, 0.9); p.pop();
    p.push(-6.2, 0, 2.32, 0);
    signAt(W, 'CONCURS:\nCEA MAI BUNĂ\nZACUSCĂ\n— 1998 —', 'paper', 0.55, 0.75, -0.5, 1.4, 0.0, { px: 40, back: false });
    signAt(W, 'FILM, SÂMBĂTĂ:\n«JURNALUL ZACUȘTII»\nDEZBATEREA DIN 1979', 'paper', 0.6, 0.75, 0.4, 1.4, 0.0, { px: 40, back: false });
    p.pop();
    F.ceilingBulb(W, -6.0, 2.6, 3.7, { intensity: 3 });
    // the noticeboard of the cămin, by the door: the programme of the week the renovation began
    p.push(1.6, 0, Z1 - 0.1, PI);
    signAt(W, 'PROGRAMUL CĂMINULUI\nSÂMBĂTĂ: DISCOTECĂ\nDUMINICĂ: FILM\nLUNI: RENOVARE\n— MAI 2004 —', 'paper', 0.9, 0.85, 0, 1.3, 0.0, { px: 40, back: false });
    p.pop();
    // the light: four bulbs, three working
    for (const [x, z] of [[-3.5, -1], [3.5, -1], [-3.5, 2.6], [3.5, 2.6]]) F.ceilingBulb(W, x, 4.2, z, { intensity: x > 0 && z > 2 ? 0.0 : 5 });
    // the door under the stage, to the cellar
    p.push(4.6, 0, SZ + 0.02, 0);
    p.box('wood', 0.75, 0.72, 0.04, 0, 0.02, 0.0, { color: 0x4a3420 });
    p.box('metal', 0.08, 0.03, 0.03, 0.25, 0.4, 0.03, { color: 0x8a8a7a, cast: false });
    p.pop();
    addLoadDoor(cell, { pos: V(4.6, 0.45, SZ + 0.3), radius: 0.6, target: 'camin_cellar', spawn: 'ladder', name: 'Pivnița Căminului', verb: 'Coboară' });
    cell.spawns.cellarReturn = { x: 4.6, z: SZ + 1.1, yaw: PI };
    // things to touch
    addActivator(cell, { pos: V(-5.9, desk.top.y + 0.15, 4.35), radius: 0.45, verb: 'Bate la Mașină', sub: 'Mașina de scris a căminului', onUse: () => G.roads?.caminTypewriter?.() });
    addActivator(cell, { pos: V(-3.6, 1.9, -4.0), radius: 0.9, verb: 'Ridică Cearșaful', sub: 'Pianul căminului', onUse: () => { G.audio?.play('discover'); G.ui.notify(FL().caminReopened ? 'The piano of the cămin, tuned for the reopening by Remus of Bank-Cor, who has a fork for it. It plays in tune, apart from the F, which has opinions.' : 'An upright piano under a bedsheet. You lift a corner and press a key: a note comes out, and then a moth. Nobody has played it since the discotecă of 1998, which did not have a piano either.'); } });
    addActivator(cell, { pos: V(1.6, 1.3, Z1 - 0.2), radius: 0.5, verb: 'Citește', sub: 'Programul căminului, mai 2004', onUse: () => G.ui.notify('PROGRAMUL CĂMINULUI, MAI 2004. Saturday: discotecă. Sunday: film. Monday: renovation. — Under it, in pencil, in a hand that shakes a little: «Tuesday: later».') });
    addContainer(cell, { id: 'camin:dulap', name: 'Dulapul Directorului', ro: 'Dulapul', verb: 'Caută în', pos: V(-7.1, 0.9, 2.9), radius: 0.55, owner: 'pantelimon', contents: [['caseta1998', 1], ['rolaFilm', 1], ['procesVerbal1983', 1]] });
    spawnItem(cell, 'proiector', -4.7, 1.32, 2.72, { uid: 'camin:projector', owner: 'pantelimon', rot: 0.4 });
    void buf;
    // the two faces of the hall: under its dust (sheets on the chairs, the dust itself), and on a night
    // that something happens in it (garlands, a long table with a white cloth) — systems/roads.js
    cell.caminDust = buildDust(cell);
    cell.caminFeast = buildFeast(cell);
    syncCaminHall(cell);
  }));

  cells.register(mkCell('camin_cellar', 'Pivnița Căminului', { owner: 'pantelimon', env: { ambient: 0x8a7e6a, ground: 0x18140e, intensity: 0.8, fog: 0x070604, fogDensity: 0.04 }, surface: 'stone', ambience: 'cellar' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -6, z0: -4, x1: 6, z1: 4, h: 2.5, wall: 'stoneWall', wallColor: 0xa8a090, floor: 'dirt', ceil: 'wood', ceilColor: 0x5a4430, skirting: false });
    // the ladder up, under the stage
    p.push(5.2, 0, -3.5, 0);
    for (let i = 0; i < 5; i++) p.box('wood', 0.6, 0.05, 0.05, 0, 0.4 + i * 0.45, 0, { color: 0x6a5038 });
    for (const s of [-1, 1]) p.box('wood', 0.05, 2.5, 0.05, s * 0.3, 0, 0, { color: 0x6a5038 });
    p.pop();
    addLoadDoor(cell, { pos: V(5.2, 1.2, -3.5), radius: 0.7, target: 'camin', spawn: 'cellarReturn', name: 'Căminul Cultural', verb: 'Urcă' });
    cell.spawns.ladder = { x: 4.9, z: -2.6, yaw: PI };
    // the coal chute, up to the yard behind the cămin: a slope of boards and a bar across the leaves
    p.push(-5.4, 0, 2.6, PI / 2);
    p.boxC('woodH', 1.0, 0.06, 2.2, 0, 1.0, 0.2, { rx: 0.75, color: 0x5a4a3a });
    p.box('metal', 1.1, 0.06, 0.06, 0, 2.2, 0.9, { color: 0x3a3a3a });
    p.pop();
    addLoadDoor(cell, {
      pos: V(-5.2, 1.0, 2.6), radius: 0.8, target: 'exterior', name: 'Curtea căminului', verb: 'Ieși prin Trapă',
      spawn: { ...CAMIN_HATCH.out },
      cond: () => true,
    });
    cell.spawns.chute = { x: -4.4, z: 2.4, yaw: -PI / 2 };
    // the shelves: four hundred empty jars, every one with a name and a year
    const shelves = [[-3.6, -3.75, 0, 2.6], [-0.6, -3.75, 0, 2.6], [2.2, -3.75, 0, 2.0], [-5.75, -1.4, PI / 2, 2.6], [5.75, 0.4, -PI / 2, 2.6], [5.75, 2.9, -PI / 2, 1.8]];
    for (const [x, z, r, w] of shelves) { p.push(x, 0, z, r); emptyJarShelf(W, w, 2.1, 6, { full: x > 5 }); p.pop(); }
    // the bandits' pantry: crates of full jars, not yet eaten
    for (const [x, z, s] of [[2.6, 1.8, 0.62], [3.3, 1.9, 0.62], [2.9, 2.6, 0.62], [3.6, 2.7, 0.55]]) { p.push(x, 0, z, 0.2); crate(W, { s }); p.pop(); for (let i = 0; i < 4; i++) jarProp(W, x - 0.18 + (i % 2) * 0.32, s * 0.75, z - 0.12 + Math.floor(i / 2) * 0.24, { contents: 0xa8401c }); }
    // onion braids on the beams: the gang's signature
    for (let i = 0; i < 6; i++) { for (let k = 0; k < 6; k++) p.sphere('paint', 0.05, -4 + i * 1.5, 2.2 - k * 0.09, 3.6 + (k % 2) * 0.03, { color: 0xc8963a, cast: false }); }
    // the table: the ledger, a note, a lantern, a pencil on a string
    p.push(-1.2, 0, 1.4, 0.15); const t = P.table(W); p.pop();
    void t;
    p.push(-1.2, 0.78, 1.4, 0.15);
    p.cyl('metal', 0.06, 0.07, 0.22, 0.5, 0, 0.1, { seg: 6, color: 0x3a3a34, cast: false });
    p.pop();
    cell.addLight(V(-0.7, 1.1, 1.5), { color: 0xffb060, intensity: 3.2, distance: 7, flicker: 0.6 });
    F.ceilingBulb(W, 1.5, 2.5, -1.5, { intensity: 1.6 });
    spawnItem(cell, 'caietBorcane', -1.35, 0.8, 1.3, { uid: 'camin:ledger', owner: 'pantelimon', rot: 0.2 });
    spawnItem(cell, 'biletGogu', -0.95, 0.8, 1.55, { uid: 'camin:note', owner: 'pantelimon', rot: -0.3 });
    addActivator(cell, { pos: V(-0.6, 1.2, -3.4), radius: 1.6, verb: 'Citește Etichetele', sub: 'Borcane goale, cu nume', onUse: () => G.roads?.readLabels?.() });
    addContainer(cell, { id: 'camin:prada', name: 'Lăzile Bandei', ro: 'Lăzile', verb: 'Caută în', pos: V(3.1, 0.6, 2.2), radius: 0.9, owner: 'bandits', contents: [['zacusca', 2], ['onion', 3]] });
    void LABELS;
  }));
}
export { LABELS as CAMIN_LABELS };

// ---------------------------------------------------------------- the hall, dusty or festive
function group(cell, fn) {
  const g = new THREE.Group();
  const tmp = new Cell('camin-tmp-' + Math.random().toString(36).slice(2), {});
  const Wc = new P.WorldCtx(tmp, null);
  fn(Wc);
  Wc.batch.build(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  cell.group.add(g);
  return g;
}
function buildDust(cell) {
  return group(cell, (W) => {
    const p = W.p;
    // sheets over three rows, a drift of plaster under the window, a ladder left by the renovation of 2004
    for (let r = 0; r < 3; r++) {
      const z = -0.9 + r * 1.15;
      p.box('cloth', 11.2, 0.03, 0.66, 0.1, 0.95, z, { color: 0xd8d4c8 });
      p.box('cloth', 11.2, 0.5, 0.02, 0.1, 0.46, z + 0.33, { color: 0xd0ccc0, cast: false });
      p.box('cloth', 11.2, 0.42, 0.02, 0.1, 0.96, z - 0.3, { color: 0xd4d0c4, cast: false });
    }
    p.box('plasterOld', 1.2, 0.08, 0.7, -6.8, 0, -1.6, { color: 0xe8e0d0 });
    p.push(6.6, 0, -1.4, -0.4); p.boxC('wood', 0.5, 3.0, 0.06, 0, 1.45, 0, { rx: -0.25, color: 0x8a7a5a }); p.pop();
    signAt(W, 'RENOVARE\nÎN CURS', 'paper', 0.6, 0.4, 6.55, 1.6, -1.2, { px: 32, back: false, ry: -PI / 2 });
  });
}
function buildFeast(cell) {
  return group(cell, (W) => {
    const p = W.p;
    // the long table down the middle, with its white cloth, plates and jars; garlands under the ceiling
    p.box('wood', 9.0, 0.06, 1.1, 0, 0.74, 3.35, { color: 0x6a4428 });
    p.box('cloth', 9.1, 0.02, 1.2, 0, 0.8, 3.35, { color: 0xf4f2ea, cast: false });
    for (let i = 0; i < 14; i++) { p.cyl('paint', 0.11, 0.1, 0.015, -4.2 + i * 0.65, 0.82, 3.35 + ((i % 2) ? 0.3 : -0.3), { seg: 9, color: 0xf8f8f4, cast: false }); if (i % 3 === 0) jarProp(W, -4.2 + i * 0.65, 0.82, 3.35, {}); }
    for (const s of [-1, 1]) {
      p.box('paint', 13.6, 0.012, 0.012, 0, 3.84, s * 1.6, { color: 0x3a3a3a, cast: false });
      for (let i = 0; i < 18; i++) p.boxC('paint', 0.16, 0.22, 0.01, -6.4 + i * 0.75, 3.72, s * 1.6, { color: [0xc8261a, 0xf2c418, 0x1e4a8a][i % 3], cast: false });
    }
    signAt(W, 'BINE AȚI REVENIT', 'paper', 3.2, 0.45, 0, 3.4, -2.6, { px: 52, back: false });
  });
}
// which face the hall shows: festive after a reopening, a banquet or a night of «later»
export function caminFestive() { const f = FL(); return !!(f.caminReopened || f.caminBanquet || f.caminDisco); }
// (the cell is looked up in the body, not in a default parameter: esbuild lowers an optional call in a
// default parameter into code that loses its receiver, and the web build threw here every half second)
export function syncCaminHall(cell) {
  cell = cell || G.cells?.get?.('camin');
  if (!cell || !cell.caminDust) return;
  const fest = caminFestive();
  cell.caminFeast.visible = fest;
  cell.caminDust.visible = !fest;
}
events.on('cell:enter', ({ cell }) => { if (cell?.id === 'camin') syncCaminHall(cell); });
