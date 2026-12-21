// Interiors: houses, the tavern, the shop, the Primărie, the church, Costel's
// garage, Dr. Ceapă's tower and the monastery's archive and refectory.
// Each is its own cell behind a load door (with a loading tip, as is proper).
import * as THREE from 'three';
import { G } from '../game.js';
import { Cell } from './cells.js';
import { WorldCtx, doorSlab, windowAt, jarProp, barrel, crate, sack, damigeana, signAt, plasticChair, plasticTable, table as tableProp, bench } from './props.js';
import * as F from './furniture.js';
import { signTextures } from './signs.js';
import { spawnItem, addContainer, addLoadDoor, addActivator, addSwingDoor, respawnDropped, takeItem } from '../systems/interaction.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- room kit
// Builds floor, ceiling and walls of a rectangle with openings (doorways).
// openings: [{ side: 'N'|'S'|'E'|'W', at, w, h }]
export function room(W, r) {
  const p = W.p;
  const { x0, z0, x1, z1 } = r;
  const h = r.h ?? 2.8, t = 0.2;
  const w = x1 - x0, d = z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
  p.box(r.floor ?? 'floorBoards', w, 0.1, d, cx, -0.1, cz, { color: r.floorColor ?? 0xffffff, tm: r.floorTm ?? 2, cast: false });
  if (!r.noCeil) p.box(r.ceil ?? 'plaster', w + 0.4, 0.1, d + 0.4, cx, h, cz, { color: r.ceilColor ?? 0xf0ece0, tm: 3, cast: false });
  const sides = {
    N: { a: x0, b: x1, fixed: z0 - t / 2, axis: 'x' },
    S: { a: x0, b: x1, fixed: z1 + t / 2, axis: 'x' },
    W: { a: z0, b: z1, fixed: x0 - t / 2, axis: 'z' },
    E: { a: z0, b: z1, fixed: x1 + t / 2, axis: 'z' },
  };
  for (const [name, s] of Object.entries(sides)) {
    if (r.skip?.includes(name)) continue;
    const ops = (r.openings || []).filter((o) => o.side === name).map((o) => [o.at - (o.w ?? 1.1) / 2, o.at + (o.w ?? 1.1) / 2, o.h ?? 2.15]);
    ops.sort((A, B) => A[0] - B[0]);
    let cur = s.a - t;
    const end = s.b + t;
    const O = p.world(0, 0, 0, new THREE.Vector3()); // rooms are only ever translated
    const piece = (a, b, y0, y1, collide) => {
      if (b - a < 0.02 || y1 - y0 < 0.02) return;
      const m = (a + b) / 2, L = b - a;
      if (s.axis === 'x') {
        p.box(r.wall ?? 'wallRoller', L, y1 - y0, t, m, y0, s.fixed, { color: r.wallColor ?? 0xffffff, tm: 2.2, cast: false });
        if (collide) W.cell.col.addBox(O.x + a, O.y + y0, O.z + s.fixed - t / 2, O.x + b, O.y + y1, O.z + s.fixed + t / 2);
      } else {
        p.box(r.wall ?? 'wallRoller', t, y1 - y0, L, s.fixed, y0, m, { color: r.wallColor ?? 0xffffff, tm: 2.2, cast: false });
        if (collide) W.cell.col.addBox(O.x + s.fixed - t / 2, O.y + y0, O.z + a, O.x + s.fixed + t / 2, O.y + y1, O.z + b);
      }
    };
    for (const [a, b, oh] of ops) {
      piece(cur, a, 0, h, true);
      piece(a, b, oh, h, false);
      cur = b;
    }
    piece(cur, end, 0, h, true);
  }
  // skirting board
  if (r.skirting !== false) {
    p.box('wood', w, 0.1, 0.03, cx, 0, z0 + 0.015, { color: 0x5a3a20, cast: false });
    p.box('wood', w, 0.1, 0.03, cx, 0, z1 - 0.015, { color: 0x5a3a20, cast: false });
  }
}

// window quad on an inner wall, facing into the room. (x,z) on the wall surface, ry facing.
export function winIn(W, x, z, ry, o = {}) {
  const off = wallFace(W, x, z, ry, (o.y ?? 1.0) + (o.h ?? 1.15) / 2);
  x += Math.sin(ry) * off; z += Math.cos(ry) * off;
  W.p.push(x, 0, z, ry);
  W.p.box('paint', (o.w ?? 0.95) + 0.16, (o.h ?? 1.15) + 0.16, 0.05, 0, (o.y ?? 1.0) - 0.08, 0.0, { color: o.frame ?? 0xf2f2ec, cast: false });
  W.p.quad('windowIn', o.w ?? 0.95, o.h ?? 1.15, 0, (o.y ?? 1.0) + (o.h ?? 1.15) / 2, 0.03, { cast: false });
  W.p.box('paint', (o.w ?? 0.95) + 0.3, 0.05, 0.22, 0, (o.y ?? 1.0) - 0.12, 0.1, { color: 0xd8d4c8, cast: false });
  if (o.curtain !== false) for (const s of [-1, 1]) W.p.box('lace', 0.35, (o.h ?? 1.15) + 0.3, 0.01, s * ((o.w ?? 0.95) / 2 + 0.05), (o.y ?? 1.0) - 0.1, 0.06, { color: 0xffffff, cast: false });
  if (o.jars) for (let i = 0; i < o.jars; i++) jarProp(W, -0.3 + i * 0.17, (o.y ?? 1.0) - 0.1, 0.14, { contents: [0xa8401c, 0x3a1022, 0x6a8a3a][i % 3] });
  W.p.pop();
}

// How far something set into a wall at (x,z) (a door, a window) must come
// forward, towards the room (along ry), to sit on the inside face of that wall.
// Drawn inside the wall, it cannot be seen from the room.
export function wallFace(W, x, z, ry, y = 1.0) {
  const col = W.cell.col;
  const o = W.p.world(x, y, z, new THREE.Vector3());
  const wy = W.p.rot() + ry, fx = Math.sin(wy), fz = Math.cos(wy);
  const inWall = (d) => col.pointBlocked(o.x + fx * d, o.z + fz * d, o.y);
  if (!inWall(0)) return 0;
  let d = 0;
  while (d < 0.8 && inWall(d)) d += 0.01;
  return d < 0.8 ? d : 0;
}

export function exitDoor(W, cell, x, z, ry, name = 'Afară') {
  const fx = Math.sin(ry), fz = Math.cos(ry);
  const off = wallFace(W, x, z, ry);
  W.p.push(x + fx * off, 0, z + fz * off, ry);
  doorSlab(W, 0, 0, { color: 0x7a5a3a });
  W.p.pop();
  x += fx * off; z += fz * off;
  const pos = W.p.world(x, 1.0, z, new THREE.Vector3());
  addLoadDoor(cell, {
    pos: new THREE.Vector3(pos.x + fx * 0.15, 1.0, pos.z + fz * 0.15), target: 'exterior', name,
    get spawn() { return G.doorSpawns[cell.id]; },
  });
  // spawn just inside, facing into the room
  cell.spawns.door = { x: x + fx * 1.0, z: z + fz * 1.0, yaw: Math.atan2(-fx, -fz) };
}

export function mkCell(id, name, opts, fn) {
  return new Cell(id, {
    name, env: opts.env, surface: opts.surface ?? 'wood', owner: opts.owner ?? null, ceil: opts.ceil ?? 2.8, ambience: opts.ambience ?? 'interior', music: opts.music,
    build: (cell) => {
      const W = new WorldCtx(cell, null);
      fn(W, cell);
      W.batch.build(cell.group);
      signTextures();          // the signs painted for this room go to the GPU
      respawnDropped(cell);
    },
  });
}

const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);

// ---------------------------------------------------------------- peasant house
export function peasantHouse(W, cell, o) {
  // kitchen (south) and the good room (north), entrance on the south wall
  room(W, { x0: -3.2, z0: 0, x1: 3.2, z1: 4.2, wall: 'wallRoller', wallColor: o.kitchenWall ?? 0xf2f0e6, floor: 'linoleum', openings: [{ side: 'N', at: -1.6, w: 1.0 }], skip: [] });
  room(W, { x0: -3.2, z0: -4.6, x1: 3.2, z1: 0, wall: 'wallRoller', wallColor: o.roomWall ?? 0xd8e4f0, floor: 'floorBoards', skip: ['S'] });
  exitDoor(W, cell, 1.6, 4.3, PI, o.extName);
  winIn(W, -1.2, 4.29, PI, { jars: 3 });
  winIn(W, 3.29, 1.8, -PI / 2, {});
  winIn(W, 3.29, -2.5, -PI / 2, {});
  winIn(W, -3.29, -2.5, PI / 2, {});
  // kitchen
  const p = W.p;
  p.push(-2.55, 0, 3.4, PI / 2); F.aragaz(W); p.pop();
  p.push(-2.6, 0, 1.6, PI / 2); F.sink(W); p.pop();
  p.push(0.4, 0, 2.0, 0); const kt = F.kitchenTable(W, { chairs: 3 }); p.pop();
  p.push(2.9, 0, 3.0, -PI / 2); F.pegCoats(W); p.pop();
  p.push(2.6, 0, 0.6, -PI / 2); const buf = F.bufet(W, { w: 1.4 }); p.pop();
  p.push(-3.15, 0, 0.5, PI / 2); F.iconCorner(W); p.pop();
  p.push(-0.6, 0, 0.05, 0); F.calendarWall(W, 0, 1.7); p.pop();
  F.ceilingBulb(W, 0, 2.8, 2.1, { shade: 0xe8dcc0 });
  // good room
  p.push(-1.8, 0, -3.5, 0); F.bed(W); p.pop();
  p.push(-1.8, 0, -4.58, 0); F.wallCarpet(W, 2.4, 1.5, 0.75); p.pop();
  p.push(2.4, 0, -3.9, 0); F.wardrobe(W); p.pop();
  p.push(2.75, 0, -1.2, -PI / 2); F.tv(W); p.pop();
  p.push(0.6, 0, -2.0, 0); F.rug(W, 2.2, 1.6); p.pop();
  p.push(-2.6, 0, -0.9, PI / 2); F.teracota(W); p.pop();
  p.push(0.2, 0, -4.58, 0); F.photoFrame(W, 0, 1.6); F.photoFrame(W, 0.45, 1.75, { color: 0x7a7a6a }); p.pop();
  p.push(-3.18, 0, -3.0, PI / 2); F.wallClock(W); p.pop();
  F.ceilingBulb(W, 0, 2.8, -2.2, { shade: 0xd8c8a8 });
  // dowry chest (ladă de zestre)
  p.push(0.3, 0, -4.1, 0);
  p.box('wood', 1.1, 0.55, 0.5, 0, 0, 0, { color: 0x7a3a1a, col: true });
  p.box('paint', 1.12, 0.05, 0.52, 0, 0.5, 0, { color: 0x3a6a3a });
  p.pop();
  addContainer(cell, { id: cell.id + ':zestre', name: 'Lada de Zestre', ro: 'Lada de Zestre', pos: V(0.3, 0.4, -4.1), radius: 0.55, contents: o.chest ?? [['wallet', 1], ['doily', 2]] });
  addContainer(cell, { id: cell.id + ':bufet', name: 'Bufet', ro: 'Bufetul', pos: V(2.6, 0.5, 0.6), radius: 0.6, contents: o.bufet ?? [['plate', 2], ['spoon', 3], ['fork', 2]] });
  addContainer(cell, { id: cell.id + ':wardrobe', name: 'Șifonier', ro: 'Șifonierul', pos: V(2.4, 1.0, -3.6), radius: 0.6, contents: o.wardrobe ?? [['slippers', 1], ['batic', 1]] });
  return { kt, buf };
}

// ---------------------------------------------------------------- registry
export function registerInteriors(cells) {
  const homeEnv = { ambient: 0xa89880, ground: 0x3a2a20, intensity: 1.15, fog: 0x0c0906, fogDensity: 0.01 };

  // ---- Maria
  cells.register(mkCell('house_maria', 'Casa Mariei', { owner: 'maria', env: homeEnv }, (W, cell) => {
    const r = peasantHouse(W, cell, { extName: 'Borcanu de Jos', roomWall: 0xe0d0e8, chest: [['wallet', 1], ['doily', 2], ['icon', 1]], bufet: [['spoon', 4], ['plate', 3], ['jarJam', 1]] });
    const t = r.kt.top;
    item(cell, 'zacusca', t.x - 0.3, t.y, t.z - 0.1);
    item(cell, 'bread', t.x + 0.2, t.y, t.z + 0.1);
    item(cell, 'spoon', t.x + 0.45, t.y, t.z - 0.2);
    item(cell, 'onion', t.x - 0.5, t.y, t.z + 0.2);
    item(cell, 'radio', 2.6, 0.94, 0.6 + 0.05);
    item(cell, 'figurine', 2.75, 1.71, -1.2, { rot: -PI / 2 });
    item(cell, 'calendar', -1.4, 0.0, 3.6, { rot: 0.4 });
    item(cell, 'egg', -2.5, 0.88, 3.25);
    item(cell, 'newspaper', 0.6, 0.0, -1.5);
    item(cell, 'bagOfBags', 3.0, 1.22, 3.45, { rot: -PI / 2 });
  }));

  // ---- Doamna Floarea
  cells.register(mkCell('house_floarea', 'Casa Doamnei Floarea', { owner: 'floarea', env: homeEnv }, (W, cell) => {
    const r = peasantHouse(W, cell, { kitchenWall: 0xf4ecd8, roomWall: 0xc8dcc0, chest: [['cozonac', 1], ['doily', 3]], bufet: [['jarPickles', 1], ['zacusca', 1], ['plate', 2]] });
    const t = r.kt.top;
    item(cell, 'zacuscaFloarea', t.x, t.y, t.z);
    item(cell, 'eggplant', t.x - 0.4, t.y, t.z + 0.15);
    item(cell, 'eggplant', t.x - 0.25, t.y, t.z - 0.2);
    item(cell, 'knife', t.x + 0.35, t.y, t.z + 0.1);
    item(cell, 'bookGrandma', t.x + 0.4, t.y, t.z - 0.22);
    item(cell, 'woodenSpoon', -2.5, 1.06, 3.05, { rot: 0.3, uid: 'floarea:spoonOnStove', owner: 'floarea' });
    item(cell, 'cheieGalbena', 2.45, 0.94, 0.85, { rot: 0.6, uid: 'floarea:carKey', owner: 'floarea' });      // the yellow Dacia's (data/cars.js)
    // jars everywhere: the windowsill, the floor, the floor again
    for (let i = 0; i < 6; i++) jarProp(W, -2.9 + i * 0.17, 0, 2.6, { contents: 0xa8401c });
    for (let i = 0; i < 6; i++) jarProp(W, -2.9 + i * 0.17, 0, 2.4, { contents: 0xa8401c });
  }));

  // ---- Vasile
  cells.register(mkCell('house_vasile', 'Casa lui Vasile', { owner: 'vasile', env: homeEnv }, (W, cell) => {
    const r = peasantHouse(W, cell, { kitchenWall: 0xe8e4c8, roomWall: 0xe8d8b8, chest: [['daciaKey', 1], ['cigarettes', 1]], bufet: [['beer', 3], ['plate', 1]], wardrobe: [['workJacket', 1], ['capFlat', 1]] });
    const t = r.kt.top;
    item(cell, 'beer', t.x - 0.2, t.y, t.z);
    item(cell, 'beer', t.x + 0.1, t.y, t.z + 0.2);
    item(cell, 'seminte', t.x + 0.4, t.y, t.z - 0.1);
    item(cell, 'tuica', 2.7, 0.94, 0.45);
    item(cell, 'cheieVasile', 2.5, 0.94, 0.8, { rot: 1.1, uid: 'vasile:carKey', owner: 'vasile' });             // his Dacia's, on the verge outside (data/cars.js)
    item(cell, 'shoe', -1.0, 0.0, 3.6);
    item(cell, 'bottleEmpty', -2.8, 0, 1.0);
    item(cell, 'bottleEmpty', -2.7, 0, 1.2);
  }));

  // ---- Nea Mitică (with the case files)
  cells.register(mkCell('house_mitica', 'Casa lui Nea Mitică', { owner: 'mitica', env: homeEnv }, (W, cell) => {
    const r = peasantHouse(W, cell, { kitchenWall: 0xf0e8d0, roomWall: 0xd0d8e8, chest: [['wallet', 1]], bufet: [['zacusca', 1], ['spoon', 1]] });
    const t = r.kt.top;
    item(cell, 'bookFence', t.x - 0.2, t.y, t.z);
    item(cell, 'newspaper', t.x + 0.3, t.y, t.z + 0.1);
    item(cell, 'slanina', t.x + 0.4, t.y, t.z - 0.2);
    item(cell, 'cheieRosie', t.x - 0.45, t.y, t.z + 0.18, { rot: 0.4, uid: 'mitica:carKey', owner: 'mitica' });   // the red Dacia's, with the case files (data/cars.js)
    signAt(W, 'GARDUL — 40 CM\n(DOVEZI)', 'paper', 0.8, 0.6, 0.6, 1.7, 0.05, { px: 48, back: false });
  }));

  // ---- the abandoned house (and its cellar)
  cells.register(mkCell('house_abandoned', 'Casa Părăsită', { owner: null, env: { ambient: 0x6a6a72, ground: 0x1a1a1a, intensity: 0.75, fog: 0x0a0a0a, fogDensity: 0.05 }, ambience: 'abandoned' }, (W, cell) => {
    const p = W.p;
    cell.col.floorY = -3.2;
    cell.col.addBox(-3.2, -1, -3.2, 3.2, 0, 3.2); // the floor you stand on, above the cellar
    room(W, { x0: -3, z0: -3, x1: 3, z1: 3, wall: 'plasterOld', wallColor: 0xb8b0a0, floor: 'floorBoards', floorColor: 0x9a9080 });
    exitDoor(W, cell, 1.5, 3.1, PI, 'Borcanu de Jos');
    winIn(W, -1.5, 3.09, PI, { curtain: false });
    p.push(-1.5, 0, -2.3, 0.3); F.bed(W, { wood: 0x4a3a2a }); p.pop();
    p.push(1.5, 0, -1.0, 0.1); F.kitchenTable(W, { chairs: 1 }); p.pop();
    p.push(2.6, 0, 1.6, -PI / 2 + 0.2); F.wardrobe(W, { color: 0x4a3a2a }); p.pop();
    // a broken chair, lying down
    p.push(-1.0, 0.2, 1.0, 0.7); p.box('wood', 0.42, 0.05, 0.42, 0, 0, 0, { color: 0x6a5a40, rz: 1.4 }); p.pop();
    // trapdoor to the cellar
    p.box('wood', 1.0, 0.04, 0.8, -1.6, 0.0, 1.4, { color: 0x4a3a28, cast: false });
    p.box('metal', 0.15, 0.03, 0.04, -1.6, 0.04, 1.75, { color: 0x2a2a2a, cast: false });
    // the cellar, three metres below
    p.push(0, -3.2, 0, 0);
    room(W, { x0: -2.5, z0: -2, x1: 2.5, z1: 2.5, h: 2.3, wall: 'stoneWall', wallColor: 0x9a9488, floor: 'dirt', ceil: 'wood', ceilColor: 0x5a4a38, skirting: false });
    p.push(0, 0, -1.8, 0); F.jarShelf(W, 3, 1.8, 4, { colors: [0x8a6a5a, 0xa8401c, 0x5a7a3a] }); p.pop();
    p.push(-2.0, 0, 1.6, 0); barrel(W); p.pop();
    p.push(1.8, 0, 1.8, 0); damigeana(W); p.pop();
    p.pop();
    F.ceilingBulb(W, 0, 2.8, 0, { intensity: 3 });
    cell.addLight(V(0, -1.5, 0), { color: 0xffc080, intensity: 3, distance: 6 });
    item(cell, 'zacusca1997', 0.3, -3.2 + 1.27, -1.8 + 0.05, { rot: 0 });
    item(cell, 'jarSuspicious', -0.8, -3.2 + 0.68, -1.8 + 0.05);
    item(cell, 'bookMinistry', 1.5, 0.76, -1.0);
    item(cell, 'moneyPile', 1.2, 0.76, -0.8);
    item(cell, 'radio', -2.4, 0, -0.5);
    // ladder down / up
    addActivator(cell, { pos: V(-1.6, 0.3, 1.4), radius: 0.6, verb: 'Coboară în Pivniță', sub: 'Trapa', onUse() { G.audio?.play('creak'); G.flags.abandonedCellar = true; G.player.teleport(-1.2, -3.2, 1.6, 0); } });
    p.push(-1.6, -3.2, 2.3, 0);
    for (let i = 0; i < 6; i++) p.box('wood', 0.6, 0.05, 0.05, 0, 0.4 + i * 0.45, 0, { color: 0x6a5038 });
    for (const s of [-1, 1]) p.box('wood', 0.05, 3.2, 0.05, s * 0.3, 0, 0, { color: 0x6a5038 });
    p.pop();
    addActivator(cell, { pos: V(-1.6, -2.2, 2.2), radius: 0.6, verb: 'Urcă', sub: 'Scara', onUse() { G.player.teleport(-1.0, 0, 0.8, PI); } });
    cell.spawns.cellar = { x: -1.2, y: -3.2, z: 1.6, yaw: 0 };
  }));

  // ---- the tavern: Hanul Borcanul de Aur
  cells.register(mkCell('tavern', 'Hanul Borcanul de Aur', { owner: 'bebe', env: { ambient: 0xb09070, ground: 0x3a2818, intensity: 1.1, fog: 0x100a06, fogDensity: 0.012 }, ambience: 'tavern', music: 'tavern' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -6, z0: 0, x1: 6, z1: 9, h: 3.0, wall: 'plaster', wallColor: 0xe8d8b8, floor: 'floorBoards', floorColor: 0xc0a080, openings: [{ side: 'E', at: 2.2, w: 1.2 }] });
    room(W, { x0: 6, z0: 0, x1: 10, z1: 4.5, h: 3.0, wall: 'plaster', wallColor: 0xd8c8a8, floor: 'floorBoards', skip: ['W'] });
    exitDoor(W, cell, -2, 9.1, PI, 'Borcanu de Jos');
    winIn(W, 2.5, 9.09, PI, { curtain: false });
    winIn(W, -4.5, 9.09, PI, {});
    // ceiling beams
    for (let i = -5; i <= 5; i += 2.5) p.box('wood', 0.25, 0.25, 9, i, 2.75, 4.5, { color: 0x4a3020, cast: false });
    // bar counter along the north
    p.push(-1.5, 0, 2.1, 0); F.counter(W, 6, { color: 0x6a4024, top: 0x4a2a14 }); p.pop();
    p.push(-1.5, 0, 0.25, 0); F.shelf(W, 5, 2.2, 4, { color: 0x5a3a20 }); p.pop();
    for (let i = 0; i < 18; i++) {
      const x = -3.8 + (i % 9) * 0.55, y = 0.13 + Math.floor(i / 9) * 0.69 + 0.69;
      p.cyl('glass', 0.04, 0.045, 0.28, x, y, 0.25, { seg: 6, color: [0x5a8a5a, 0x8a5a2a, 0xd8d8c8, 0x7a2a3a][i % 4], cast: false });
    }
    p.push(3.3, 0, 0.45, 0); F.fridge(W, { h: 1.7 }); p.pop();            // the inn has a refrigerator
    signAt(W, 'BERE RECE', 'neon', 1.6, 0.4, 3.3, 2.35, 0.05, { px: 64 });
    p.push(-5.4, 0, 1.0, PI / 2); damigeana(W); p.pop();
    p.push(-5.4, 0, 1.8, PI / 2); damigeana(W, { contents: 0xd8c070 }); p.pop();
    // tables: wooden, with checked cloths and plastic chairs, because both
    const tables = [[-3.5, 5.0], [0.5, 5.2], [3.8, 5.0], [-3.5, 7.6], [3.8, 7.6]];
    const tops = [];
    tables.forEach(([x, z], i) => {
      p.push(x, 0, z, 0);
      F.kitchenTable(W, { w: 1.4, d: 0.9, chairs: 0 });
      for (const a of [0, PI / 2, PI, -PI / 2]) { p.push(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.75, a + PI); if (i % 2) plasticChair(W, { color: 0xf0f0ea }); else F.chair(W); p.pop(); }
      p.pop();
      tops.push([x, z]);
    });
    // TV with the football, and the dart board
    p.push(5.85, 0, 7.0, -PI / 2); p.box('paint', 0.7, 0.55, 0.5, 0, 2.0, 0, { color: 0x2a2a2a }); p.box('crt', 0.56, 0.42, 0.02, 0, 2.06, 0.26, { cast: false }); p.pop();
    p.push(-5.98, 0, 6.0, PI / 2); p.cylC('paint', 0.3, 0.3, 0.04, 0, 1.7, 0.03, { rx: PI / 2, seg: 12, color: 0x2a4a2a }); p.cylC('paint', 0.12, 0.12, 0.045, 0, 1.7, 0.035, { rx: PI / 2, seg: 10, color: 0xc83a2a }); p.pop();
    p.push(-5.98, 0, 3.5, PI / 2); F.wallCarpet(W, 1.8, 1.2, 1.2, { green: true }); p.pop();
    p.push(5.5, 0, 2.8, -PI / 2); F.teracota(W); p.pop();
    p.push(0, 0, 8.98, PI); signAt(W, 'REGULAMENTUL\nHANULUI', 'paper', 0.5, 0.4, 2.9, 1.6, 0.0, { px: 40, back: false }); p.pop();
    for (const x of [-3, 0, 3]) F.ceilingBulb(W, x, 3.0, 5.5, { shade: 0x8a2a1a, intensity: 7 });
    F.ceilingBulb(W, -1.5, 3.0, 2.0, { intensity: 6 });
    // back room with the barrels
    for (let i = 0; i < 5; i++) { p.push(7.0 + (i % 3) * 0.75, 0, 3.6 - Math.floor(i / 3) * 0.8, 0); barrel(W, { col: false }); p.pop(); }
    p.push(8.6, 0, 1.0, 0); crate(W, { s: 0.7 }); p.pop();
    p.push(9.2, 0, 1.0, 0.3); sack(W); p.pop();
    F.ceilingBulb(W, 8, 3.0, 2.2, { intensity: 4 });
    // movable barrels hiding the trapdoor
    const bar = new THREE.Group();
    const bm = [];
    const bW = new WorldCtx(cell, null);
    for (let i = 0; i < 3; i++) { bW.p.push(-0.4 + i * 0.6, 0, 0, 0); barrel(bW, { col: false }); bW.p.pop(); }
    bW.batch.build(bar);
    bar.position.set(8.1, 0, 0.7);
    cell.group.add(bar);
    bm.push(bar);
    const barCol = cell.col.addBox(7.2, 0, 0.3, 9.0, 0.9, 1.1);
    p.box('wood', 1.0, 0.03, 0.8, 8.1, 0.0, 0.75, { color: 0x3a2818, cast: false });
    const moved = () => !!G.flags.tavernBarrelsMoved;
    const applyMoved = () => { if (moved()) { bar.position.set(8.1, 0, 2.0); barCol.on = false; } };
    applyMoved();
    addActivator(cell, { pos: V(8.1, 0.6, 0.9), radius: 0.8, verb: 'Împinge Butoaiele', sub: 'Butoaie suspect de așezate', cond: () => !moved(), onUse() { G.flags.tavernBarrelsMoved = true; G.audio?.play('scrape'); applyMoved(); G.ui.notify('You push the barrels aside. There is a trapdoor underneath. Of course there is.'); events.emit('secret', { id: 'tavernCellar' }); } });
    addLoadDoor(cell, { pos: V(8.1, 0.2, 0.75), radius: 0.6, target: 'tavern_cellar', spawn: 'ladder', name: 'Pivnița Hanului', verb: 'Coboară', cond: moved });
    cell.spawns.cellarReturn = { x: 8.1, z: 1.9, yaw: PI };
    // things to take
    const T = (i, id, dx = 0, dz = 0) => item(cell, id, tops[i][0] + dx, 0.76, tops[i][1] + dz);
    T(0, 'beer', -0.3, 0.1); T(0, 'covrigi', 0.3, 0); T(1, 'mici', 0, 0); T(1, 'beer', 0.45, 0.2); T(2, 'seminte', 0, 0.2); T(3, 'tuica', 0.2, -0.1); T(4, 'ciorba', 0, 0);
    item(cell, 'bookTavern', 2.9, 0.0, 8.7, { uid: 'tavern:rules' });
    item(cell, 'pepperRed', -3.4, 1.05, 2.1);
    item(cell, 'palinca', 0.6, 1.05, 2.0);
    item(cell, 'cigarette', -0.4, 1.05, 2.2);
    // a glass of țuică, poured, waiting on the bar
    p.cyl('glass', 0.035, 0.03, 0.09, 1.25, 1.05, 2.25, { seg: 7, color: 0xe8f0e8, cast: false });
    p.cyl('paint', 0.03, 0.026, 0.06, 1.25, 1.055, 2.25, { seg: 7, color: 0xe0c070, cast: false });
    addActivator(cell, {
      pos: V(1.25, 1.12, 2.25), radius: 0.22, verb: 'Bea Țuică', sub: 'Un păhărel · 3,000 LEI VECHI',
      onUse() {
        if (G.money < 3000) { G.ui.notify('Nea Bebe looks at your empty pockets, then at the glass, then back at your pockets.'); return; }
        G.inventory.addMoney(-3000, { silent: true });
        const P = G.player;
        P.drunk = Math.min(1.2, P.drunk + 0.3 * Math.max(0.3, 1 - G.skills.level('drinking') / 140));
        P.heal(5);
        G.skills.use('drinking', 1.5);
        G.stats.drinks = (G.stats.drinks || 0) + 1;
        G.audio?.play('drink');
        G.ui.notify(['You drink. It burns politely.', 'You drink. Somewhere, a plum tree is proud of you.', 'You drink. The room agrees with you, slightly later than you.'][Math.floor(Math.random() * 3)]);
        G.npcById('bebe')?.say('Noroc!', { force: true });
      },
    });
    addContainer(cell, { id: 'tavern:fridge', name: 'Frigiderul Hanului', ro: 'Frigiderul', pos: V(3.3, 0.9, 0.7), radius: 0.5, contents: [['beer', 6], ['telemea', 1], ['slanina', 1], ['jarPickles', 1]], owner: 'bebe' });
    // the till: number two of the Magazin Universal «Viitorul», bought at the liquidation of 1991.
    // It prints receipts, and once in thirty-five years the rest of a prophecy (systems/bon.js)
    {
      const tx = -2.55, ty = 1.05, tz = 2.05;
      p.push(tx, ty, tz, PI);
      p.box('paint', 0.46, 0.15, 0.4, 0, 0, 0, { color: 0x66705f, cast: false });                       // the body
      p.box('paint', 0.44, 0.05, 0.03, 0, 0.03, 0.2, { color: 0x4e564a, cast: false });                 // the drawer
      p.box('metal', 0.08, 0.02, 0.02, 0, 0.055, 0.215, { color: 0xb8b0a0, cast: false });
      p.box('paint', 0.4, 0.035, 0.2, 0, 0.15, 0.08, { rx: 0.32, color: 0x58614f, cast: false });       // the keyboard, sloping
      for (let r = 0; r < 4; r++) for (let k = 0; k < 7; k++) p.box('paint', 0.035, 0.02, 0.03, -0.16 + k * 0.053, 0.19 - r * 0.012, 0.16 - r * 0.042, { color: r === 0 && k > 4 ? 0xc84a3a : 0xe8e0c8, cast: false });
      p.box('paint', 0.18, 0.13, 0.07, 0.08, 0.15, -0.13, { color: 0x4e564a, cast: false });           // the display tower
      p.box('paint', 0.13, 0.04, 0.005, 0.08, 0.22, -0.166, { color: 0x1c2a1c, cast: false });
      p.box('paint', 0.07, 0.015, 0.002, 0.08, 0.233, -0.17, { color: 0x6ad070, cast: false });          // «0.00», green
      p.cylC('paint', 0.045, 0.045, 0.12, -0.15, 0.2, -0.12, { rz: PI / 2, seg: 10, color: 0xf2efe6, cast: false });   // the roll
      p.box('paint', 0.07, 0.16, 0.004, -0.15, 0.1, -0.2, { rx: -0.1, color: 0xf6f4ee, cast: false });  // and the paper, out of the back
      p.pop();
      addActivator(cell, { pos: V(tx, ty + 0.25, tz + 0.15), radius: 0.4, priority: 0.2, verb: () => G.bon?.tillVerb() ?? 'Casa de Marcat Nr. 2', sub: () => G.bon?.tillSub() ?? '', onUse: () => G.bon?.tillUse() });
    }
  }));

  cells.register(mkCell('tavern_cellar', 'Pivnița Hanului', { owner: 'bebe', env: { ambient: 0x8a7a68, ground: 0x1a1410, intensity: 0.8, fog: 0x080604, fogDensity: 0.04 }, surface: 'stone', ambience: 'cellar' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4, z0: -3, x1: 4, z1: 3, h: 2.4, wall: 'stoneWall', wallColor: 0xa8a090, floor: 'dirt', ceil: 'wood', ceilColor: 0x6a5038, skirting: false });
    p.push(-2.2, 0, -1.6, 0.4); F.cazanTuica(W); p.pop();
    p.push(3.2, 0, -2.2, 0); damigeana(W); p.pop();
    p.push(2.4, 0, -2.4, 0); damigeana(W); p.pop();
    p.push(0.5, 0, -2.6, 0); F.jarShelf(W, 2.2, 1.6, 3); p.pop();
    for (let i = 0; i < 4; i++) { p.push(3.3, 0, -0.5 + i * 0.7, 0); barrel(W); p.pop(); }
    // ladder up
    p.push(-3.2, 0, 2.6, 0);
    for (let i = 0; i < 5; i++) p.box('wood', 0.6, 0.05, 0.05, 0, 0.4 + i * 0.45, 0, { color: 0x6a5038 });
    for (const s of [-1, 1]) p.box('wood', 0.05, 2.4, 0.05, s * 0.3, 0, 0, { color: 0x6a5038 });
    p.pop();
    addLoadDoor(cell, { pos: V(-3.2, 1.2, 2.6), radius: 0.7, target: 'tavern', spawn: 'cellarReturn', name: 'Hanul Borcanul de Aur', verb: 'Urcă' });
    cell.spawns.ladder = { x: -3.0, z: 1.8, yaw: PI };
    // the hatch below the hatch
    p.box('metal', 1.0, 0.06, 1.0, 0.5, 0.0, 1.2, { color: 0x3a3a3a, cast: false });
    for (const a of [0.6, -0.6]) p.box('metal', 1.3, 0.05, 0.06, 0.5, 0.07, 1.2, { ry: a, color: 0x5a5a58, cast: false });
    signAt(W, 'NU', 'handRed', 0.4, 0.25, 0.5, 0.09, 1.2, { rx: -PI / 2, px: 64, back: false });
    addActivator(cell, {
      pos: V(0.5, 0.2, 1.2), radius: 0.7, verb: () => G.bon?.hatchVerb?.() ?? 'Examinează Trapa', sub: 'Pivnița de sub pivniță',
      onUse() {
        // the receipt paid in full, by the one who signed it, with the key from under the till: the third way (systems/bon.js)
        if (G.bon?.hatchUse?.()) return;
        G.ui.notify(G.flags.sawCellarBelow && G.flags.bonTotal ? 'The hatch marked NU, chained shut. Below, the hum of a jar lid in autumn, louder than before. It knows the receipt is paid. It does not know you.' : 'A heavy iron hatch, chained shut. Someone has painted one word on it: NU. Below, very faintly, something hums like a jar lid in autumn.');
        G.flags.sawCellarBelow = true;
        events.emit('secret', { id: 'cellarBelow' });
      },
    });
    cell.addLight(V(-2.2, 0.5, -0.8), { color: 0xff7030, intensity: 3, distance: 6, flicker: 0.5 });
    F.ceilingBulb(W, 1, 2.4, 0, { intensity: 3 });
    item(cell, 'tuica', -1.0, 0, -2.5);
    item(cell, 'palinca', -0.6, 0, -2.6);
    item(cell, 'jarPickles', 0.1, 0.13, -2.6);
    addContainer(cell, { id: 'cellar:barrel', name: 'Butoi', ro: 'Butoiul', verb: 'Caută în', pos: V(3.3, 0.6, 0.2), radius: 0.4, contents: [['wine', 2], ['goldCoin', 1]] });
  }));

  // ---- Magazin Mixt
  cells.register(mkCell('shop', 'Magazin Mixt', { owner: 'leni', env: { ambient: 0xc0c0b0, ground: 0x404038, intensity: 1.25, fog: 0x101010, fogDensity: 0.01 } }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4.5, z0: 0, x1: 4.5, z1: 6.5, h: 3.0, wall: 'kitchenTiles', wallColor: 0xffffff, floor: 'linoleum' });
    exitDoor(W, cell, -2.5, 6.6, PI, 'Borcanu de Jos');
    winIn(W, 1.0, 6.59, PI, { w: 2.0, h: 1.6, y: 0.9, curtain: false });
    winIn(W, 3.6, 6.59, PI, { w: 2.0, h: 1.6, y: 0.9, curtain: false });
    p.push(0, 0, 2.6, 0); F.counter(W, 5.5, { color: 0x8a6a4a, top: 0x6a7a6a, mat: 'woodH' }); p.pop();
    p.push(-2.6, 0, 0.3, 0); F.jarShelf(W, 3.2, 2.2, 5); p.pop();
    p.push(1.6, 0, 0.3, 0); const sh = F.shelf(W, 3.6, 2.2, 5); p.pop();
    // bottles, bread, boxes on the right shelves
    for (let lv = 0; lv < 4; lv++) for (let i = 0; i < 9; i++) {
      const x = 0.0 + i * 0.38, y = sh.slots[lv];
      if (lv % 2) p.box('paint', 0.25, 0.3, 0.2, x, y, 0.3, { color: [0xe8c040, 0xc83a2a, 0x3a6aa8, 0xf0f0e8, 0x3a8a4a][(i + lv) % 5], cast: false });
      else p.cyl('glass', 0.05, 0.05, 0.3, x, y, 0.3, { seg: 6, color: [0x9ab89a, 0xe8d8a0, 0xd8d8d8][(i + lv) % 3], cast: false });
    }
    p.push(3.8, 0, 4.8, -PI / 2); p.box('paint', 1.4, 0.85, 0.7, 0, 0, 0, { color: 0xf4f4f4, col: true }); p.box('glass', 1.3, 0.04, 0.6, 0, 0.85, 0, { color: 0x99bbcc, cast: false }); p.pop();
    for (let i = 0; i < 3; i++) { p.push(-3.8, 0, 4.0 + i * 0.7, 0); sack(W, { color: i === 1 ? 0xf0f0f0 : 0xd8c8a0 }); p.pop(); }
    p.box('paint', 0.5, 0.3, 0.4, -1.8, 1.05, 2.6, { color: 0xd8d8d0 });   // cash register
    p.box('metal', 0.4, 0.2, 0.3, 1.5, 1.05, 2.6, { color: 0x8a8a8a });   // scale
    p.push(0, 0, 0.02, 0);
    signAt(W, 'AZI NU SE DĂ PE DATORIE.\nMÂINE DA.', 'paper', 1.4, 0.38, -2.6, 2.6, 0.04, { px: 48, back: false });
    p.pop();
    p.push(-4.48, 0, 3.2, PI / 2);
    signAt(W, 'PREȚURI:\nPâine ........ 12.000\nZacuscă ...... 78.000\nȚigară (buc.) .. 2.500\nArdei ......... 18.000', 'paper', 1.3, 1.0, 0, 1.7, 0.03, { px: 40, back: false });
    p.pop();
    F.ceilingBulb(W, -2, 3.0, 3.2, { intensity: 8, color: 0xe8f0ff });
    F.ceilingBulb(W, 2, 3.0, 3.2, { intensity: 8, color: 0xe8f0ff });
    item(cell, 'covrigi', 2.2, 1.05, 2.6);
    item(cell, 'seminte', 2.5, 1.05, 2.4);
    item(cell, 'spoon', -0.6, 1.05, 2.7);
    addContainer(cell, { id: 'shop:freezer', name: 'Lada Frigorifică', ro: 'Lada Frigorifică', pos: V(3.8, 0.7, 4.8), radius: 0.7, contents: [['telemea', 2], ['sausage', 2], ['mici', 1]], owner: 'leni' });
  }));

  // ---- Primăria
  cells.register(mkCell('primarie', 'Primăria Comunei Borcanu', { owner: 'primar', env: { ambient: 0xb8b0a0, ground: 0x383430, intensity: 1.2, fog: 0x0e0d0c, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    // corridor
    room(W, { x0: -2, z0: 0, x1: 2, z1: 8, h: 3.0, wall: 'plaster', wallColor: 0xe8e0c8, floor: 'linoleum', openings: [{ side: 'E', at: 3.0, w: 1.1 }, { side: 'W', at: 3.0, w: 1.1 }, { side: 'N', at: 0, w: 1.1 }] });
    exitDoor(W, cell, 0, 8.1, PI, 'Borcanu de Jos');
    // mayor's office (east)
    room(W, { x0: 2, z0: 0, x1: 7.5, z1: 5.5, h: 3.0, wall: 'wallRoller', wallColor: 0xe8dcc0, floor: 'floorBoards', skip: ['W'] });
    p.push(5.2, 0, 1.8, 0); F.desk(W, { crt: true, papers: true }); p.pop();
    p.push(5.2, 0, 0.9, 0); F.chair(W, { color: 0x3a1a10 }); p.pop();
    p.push(7.4, 0, 3.2, -PI / 2); F.filingCabinet(W); p.pop();
    p.push(7.4, 0, 4.2, -PI / 2); F.filingCabinet(W); p.pop();
    p.push(5.2, 0, 0.02, 0); F.photoFrame(W, 0, 2.0, { color: 0x8a6a4a }); p.pop();   // portrait of the mayor, by the mayor
    p.push(3.2, 0, 0.6, 0);
    for (const [k, c] of [[-0.25, 0x002b7f], [0, 0xfcd116], [0.25, 0xce1126]]) p.box('cloth', 0.24, 1.0, 0.02, k, 1.3, 0, { color: c });
    p.box('metal', 0.03, 2.4, 0.03, -0.4, 0, 0, { color: 0xc8a040 });
    p.pop();
    p.push(7.48, 0, 1.4, -PI / 2); signAt(W, 'HARTA COMUNEI', 'paper', 1.4, 1.0, 0, 1.6, 0.02, { px: 40, back: false }); p.pop();
    winIn(W, 7.49, 2.0, -PI / 2, {});
    F.ceilingBulb(W, 4.8, 3.0, 2.7, { intensity: 7 });
    item(cell, 'bookExcuses', 4.7, 0.78, 1.7);
    item(cell, 'bookMinutes', 5.6, 0.78, 2.0);
    // secretary (west): Mirela, on break
    room(W, { x0: -7.5, z0: 0, x1: -2, z1: 5.5, h: 3.0, wall: 'wallRoller', wallColor: 0xd8e0e0, floor: 'linoleum', skip: ['E'] });
    p.push(-4.8, 0, 2.4, PI); F.desk(W, { papers: true }); p.pop();
    p.box('paint', 0.45, 0.15, 0.35, -5.3, 0.78, 2.5, { color: 0x3a3a3a }); // typewriter
    p.push(-7.4, 0, 1.5, PI / 2); F.filingCabinet(W); p.pop();
    p.push(-7.4, 0, 2.5, PI / 2); F.filingCabinet(W); p.pop();
    p.push(-4.8, 0, 0.02, 0); signAt(W, 'PAUZĂ', 'red', 0.8, 0.3, 0, 2.0, 0.02, { px: 48, back: false }); p.pop();
    winIn(W, -7.49, 3.8, PI / 2, {});
    F.ceilingBulb(W, -4.8, 3.0, 2.7, { intensity: 7 });
    item(cell, 'stamp', -4.4, 0.78, 2.3, { uid: 'primarie:stamp', owner: 'primar' });
    item(cell, 'bookForester', -4.0, 0.78, 2.6);
    addActivator(cell, {
      pos: V(-4.4, 0.95, 2.3), radius: 0.35, priority: 0.5,
      cond: () => G.inventory.has('request') && !G.removed['primarie:stamp'],
      verb: 'Ștampilează Cererea', sub: 'Ștampila Consiliului',
      onUse() {
        G.inventory.remove('request', 1);
        G.inventory.add('requestStamped', 1);
        G.audio?.play('stamp');
        G.skills.use('bureaucracy', 3);
        G.ui.notify('Ka-CHUNK. The request is now official. You feel slightly more Romanian.');
        events.emit('stamped');
      },
    });
    // archive (north), behind a locked door
    room(W, { x0: -3, z0: -6, x1: 3, z1: 0, h: 3.0, wall: 'plaster', wallColor: 0xc8c0b0, floor: 'concrete', skip: ['S'] });
    addSwingDoor(cell, { id: 'archiveDoor', x: -0.5, y: 0, z: -0.1, rot: 0, w: 1.0, color: 0x5a4a3a, locked: { key: 'archiveKey', msg: 'Locked. A cardboard sign on the door says "ARHIVA — NU".' }, sub: 'Arhiva' });
    // 400 identical jars, instanced, on shelves
    const shelfW = 5.6;
    for (const [z, rot] of [[-5.8, 0], [-3.4, 0], [-3.2, PI]]) { p.push(0, 0, z, rot); F.shelf(W, shelfW, 2.4, 5, { d: 0.4, color: 0x7a7060 }); p.pop(); }
    const jg = new THREE.CylinderGeometry(0.075, 0.07, 0.17, 8);
    const jm = new THREE.MeshLambertMaterial({ color: 0xa8401c });
    const lidm = new THREE.MeshLambertMaterial({ color: 0xc8a040 });
    const lg = new THREE.CylinderGeometry(0.068, 0.068, 0.03, 8);
    const N = 400;
    const im = new THREE.InstancedMesh(jg, jm, N), il = new THREE.InstancedMesh(lg, lidm, N);
    const m4 = new THREE.Matrix4();
    let k = 0;
    for (const [z0, dir] of [[-5.8, 1], [-3.4, 1], [-3.2, -1]]) {
      for (let lv = 0; lv < 5 && k < N; lv++) {
        const y = 0.13 + lv * ((2.4 - 0.15) / 4);
        for (let i = 0; i < 34 && k < N; i++) {
          const x = -shelfW / 2 + 0.12 + i * 0.16;
          for (const dz of [-0.1, 0.1]) {
            if (k >= N) break;
            m4.makeTranslation(x, y + 0.085, z0 + dz * dir);
            im.setMatrixAt(k, m4);
            m4.makeTranslation(x, y + 0.185, z0 + dz * dir);
            il.setMatrixAt(k, m4);
            k++;
          }
        }
      }
    }
    im.count = il.count = k;
    cell.group.add(im, il);
    addActivator(cell, { pos: V(0, 1.2, -4.4), radius: 1.2, verb: 'Numără Borcanele', sub: '400 de borcane identice', onUse() { G.ui.notify('You count the jars. 400. You count them again. 400. Somewhere, an inspector of lids smiles.'); G.skills.use('bureaucracy', 1); G.skills.use('preservation', 1); events.emit('counted400'); } });
    item(cell, 'propertyRecords', 2.2, 0.0, -1.0, { uid: 'primarie:register', owner: null, rot: 0.4 });
    item(cell, 'bookCongress', -2.2, 0.0, -1.2, { owner: 'primar' });
    addActivator(cell, { pos: V(-2.6, 1.5, -0.2), radius: 0.4, verb: 'Citește Biletul', sub: 'Inventar', onUse() { G.ui.openBook('mayorInventory'); } });
    p.box('paint', 0.3, 0.4, 0.01, -2.6, 1.3, -0.21, { color: 0xf0ece0, cast: false });
    F.ceilingBulb(W, 0, 3.0, -3.0, { intensity: 5, color: 0xe8f0ff });
  }));

  // ---- the church
  cells.register(mkCell('church', 'Biserica Borcanu de Jos', { owner: 'church', env: { ambient: 0xc0a070, ground: 0x302010, intensity: 1.0, fog: 0x0c0804, fogDensity: 0.012 }, surface: 'stone', ambience: 'church', music: 'church' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4.2, z0: -8, x1: 4.2, z1: 8, h: 6.0, wall: 'plaster', wallColor: 0xf0e4c8, floor: 'cobble', floorTm: 1.2, ceil: 'fresco', ceilColor: 0xffffff });
    exitDoor(W, cell, 0, 8.1, PI, 'Borcanu de Jos');
    p.push(0, 0, -6.5, 0); F.iconostasis(W, 8.2, 4.4); p.pop();
    p.push(0, 0, 1.0, 0); F.rug(W, 1.4, 12); p.pop();
    p.push(-1.6, 0, -4.2, 0); F.candleStand(W); p.pop();
    p.push(1.6, 0, 5.5, 0); F.candleStand(W); p.pop();
    F.chandelier(W, 0, 6.0, -1);
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      p.push(s * 4.15, 0, -4 + i * 3, -s * PI / 2);
      p.quad('icon', 0.7, 1.0, 0, 2.6, 0.02, { cast: false });
      F.stasidie(W);
      p.pop();
    }
    for (const s of [-1, 1]) winIn(W, s * 4.19, -1.0, -s * PI / 2, { w: 0.8, h: 2.2, y: 2.6, curtain: false, frame: 0x6a4a2a });
    // the candle table near the door
    p.push(-3.0, 0, 6.5, PI / 2); tableProp(W, { w: 1.2, d: 0.6, color: 0x5a3a20 }); p.pop();
    item(cell, 'candle', -3.0, 0.76, 6.2, { owner: 'church' });
    item(cell, 'candle', -3.0, 0.76, 6.5, { owner: 'church' });
    item(cell, 'candle', -3.1, 0.76, 6.8, { owner: 'church' });
    signAt(W, 'LUMÂNĂRI\n5.000 LEI', 'paper', 0.5, 0.35, -4.15, 1.4, 6.5, { ry: PI / 2, px: 40, back: false });
    addActivator(cell, { pos: V(-3.0, 1.0, 6.5), radius: 0.5, verb: 'Cumpără o Lumânare', sub: '5,000 LEI VECHI', priority: -0.5, onUse() { if (G.money >= 5000) { G.inventory.addMoney(-5000); G.inventory.add('candle', 1); G.audio?.play('coins'); } else G.ui.notify('You do not have 5,000 LEI VECHI. You light a candle in your heart instead.'); } });
    events.on('item:taken', (e) => { if (e.owner === 'church' && G.cells.current === cell) G.ui.notify('You feel watched. Kindly, but firmly.', 'bad'); });
  }));

  // ---- Costel's garage
  cells.register(mkCell('garage_costel', 'Vulcanizare Costel', { owner: 'costel', env: { ambient: 0xa8a8a0, ground: 0x2a2a28, intensity: 1.15, fog: 0x0c0c0c, fogDensity: 0.012 }, surface: 'stone', ambience: 'garage' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4.3, z0: -3.8, x1: 4.3, z1: 3.8, h: 3.4, wall: 'concrete', wallColor: 0xd8d0c0, floor: 'concrete', floorColor: 0x9a968c });
    exitDoor(W, cell, 3.0, 3.9, PI, 'Borcanu de Jos');
    p.box('tin', 4.0, 2.9, 0.06, -1.5, 0, 3.76, { color: 0x6a7a8a, cast: false }); // inside of the rolling door
    // the pit and a car over it
    p.box('paint', 1.0, 0.02, 3.6, -1.5, 0.0, -0.4, { color: 0x1a1a1a, cast: false });
    p.push(-1.5, 0, -0.4, 0);
    const wc = new WorldCtx(cell, null); void wc;
    p.box('paint', 1.62, 0.62, 4.3, 0, 0.3, 0, { color: 0x2a4a7a });
    p.box('paint', 1.5, 0.55, 2.0, 0, 0.92, -0.35, { color: 0x2a4a7a });
    p.box('windowDark', 1.52, 0.4, 1.86, 0, 0.98, -0.35, { cast: false });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.cylC('paint', 0.31, 0.31, 0.2, sx * 0.72, 0.31, sz * 1.3, { rz: PI / 2, color: 0x1a1a1a, seg: 9 });
    p.box('paint', 1.5, 0.05, 1.3, 0, 1.15, 1.6, { rx: -0.9, color: 0x2a4a7a }); // hood open
    p.pop();
    cell.col.addBox(-2.35, 0, -2.6, -0.65, 1.5, 1.8);
    // workbench with tools
    p.push(2.6, 0, -3.3, 0);
    p.box('wood', 2.6, 0.9, 0.8, 0, 0, 0, { color: 0x6a5038, col: true });
    p.box('metal', 2.6, 1.2, 0.04, 0, 1.1, -0.38, { color: 0x6a7060 });
    for (let i = 0; i < 9; i++) p.box('metal', 0.04, 0.25 + (i % 3) * 0.08, 0.02, -1.1 + i * 0.27, 1.5, -0.35, { color: 0x9a9a9a, cast: false });
    p.pop();
    for (let i = 0; i < 3; i++) { p.push(3.6, 0, 0.5 + i * 0.85, 0); for (let k = 0; k < 4; k++) p.cyl('paint', 0.36, 0.36, 0.2, 0, k * 0.2, 0, { color: 0x1a1a1a, seg: 10, col: k === 0 }); p.pop(); }
    p.push(3.9, 0, -1.4, -PI / 2); p.box('paint', 0.6, 1.0, 0.6, 0, 0, 0, { color: 0xc83a2a, col: true }); p.pop(); // compressor
    p.push(-4.28, 0, 1.5, PI / 2); F.calendarWall(W, 0, 1.8); p.pop();
    p.push(0, 0, -3.78, 0); signAt(W, 'DACĂ NU MERGE\nCU SÂRMĂ,\nNU MERGE.', 'hand', 1.4, 0.8, 0, 2.2, 0.02, { px: 48, back: false }); p.pop();
    F.ceilingBulb(W, -1.5, 3.4, 0, { intensity: 8, color: 0xe8f0ff });
    F.ceilingBulb(W, 2.5, 3.4, -1.8, { intensity: 6, color: 0xe8f0ff });
    item(cell, 'wrench', 2.0, 0.9, -3.2, { owner: 'costel' });
    item(cell, 'weldingMask', 3.3, 0.9, -3.1, { owner: 'costel' });
    item(cell, 'bookWire', 1.6, 0.9, -3.0);
    item(cell, 'bookTractor', 2.6, 0.9, -3.0);
    item(cell, 'radio', 3.6, 0.9, -3.2, { owner: 'costel' });
    addContainer(cell, { id: 'garage:toolbox', name: 'Lada cu Scule', ro: 'Lada cu Scule', pos: V(1.4, 0.4, -3.2), radius: 0.45, contents: [['wrench', 1], ['lighter', 1], ['horseshoe', 1]], owner: 'costel' });
  }));

  // ---- Dr. Ceapă's tower
  cells.register(mkCell('tower_ceapa', 'Turnul Doctorului Ceapă', { owner: 'ceapa', env: { ambient: 0xb0a0c8, ground: 0x302838, intensity: 1.1, fog: 0x0c0a10, fogDensity: 0.012 }, ambience: 'tower', music: 'tower' }, (W, cell) => {
    const p = W.p;
    // octagonal room built from wall segments
    const R = 3.0, h = 3.2;
    p.cyl('floorBoards', R + 0.2, R + 0.2, 0.1, 0, -0.1, 0, { seg: 8, color: 0xb8a080, tm: 2, cast: false });
    p.cyl('wood', R + 0.3, R + 0.3, 0.1, 0, h, 0, { seg: 8, color: 0x5a3a2a, cast: false });
    for (let i = 0; i < 8; i++) {
      const a = (i + 0.5) / 8 * PI * 2;
      const L = 2 * R * Math.tan(PI / 8) + 0.05;
      p.push(Math.sin(a) * (R + 0.1), 0, Math.cos(a) * (R + 0.1), a);
      if (i !== 0) p.box('stoneWall', L, h, 0.2, 0, 0, 0, { color: 0xd0c8b8, tm: 2, cast: false });
      else { p.box('stoneWall', (L - 1.1) / 2, h, 0.2, -L / 4 - 0.275, 0, 0, { color: 0xd0c8b8, cast: false }); p.box('stoneWall', (L - 1.1) / 2, h, 0.2, L / 4 + 0.275, 0, 0, { color: 0xd0c8b8, cast: false }); p.box('stoneWall', 1.1, h - 2.15, 0.2, 0, 2.15, 0, { color: 0xd0c8b8, cast: false }); }
      p.pop();
      if (i !== 0) cell.col.addOBB(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), L / 2, 0.1, a, 0, h);
    }
    cell.col.ceilY = h;
    // the door segment is i=0, at angle (0.5/8)*2pi
    const da = 0.5 / 8 * PI * 2;
    exitDoor(W, cell, Math.sin(da) * (R + 0.05), Math.cos(da) * (R + 0.05), da + PI, 'Borcanu de Jos');
    for (const i of [3, 5]) { const a = (i + 0.5) / 8 * PI * 2; winIn(W, Math.sin(a) * R, Math.cos(a) * R, a + PI, { w: 0.6, h: 0.9, y: 1.2 }); }
    // the lab
    p.push(0, 0, -0.6, 0); tableProp(W, { w: 1.6, d: 0.9, color: 0x5a3a2a }); p.pop();
    for (let i = 0; i < 7; i++) { p.sphere('paint', 0.05 + (i % 3) * 0.015, -0.6 + i * 0.2, 0.82, -0.6 + (i % 2) * 0.2, { color: 0xc8964a }); }
    for (let i = 0; i < 6; i++) p.sphere('paint', 0.06, 0.4 + (i % 3) * 0.04, 0.78, -0.75 + i * 0.03, { sy: 0.2, color: 0xe8d8b8, cast: false }); // peeled layers
    // chalkboard: the equation
    { const a = (6.5 / 8) * PI * 2; p.push(Math.sin(a) * (R - 0.05), 0, Math.cos(a) * (R - 0.05), a + PI); signAt(W, 'CEAPA = CEAPA + (CEAPA − 1)\n∴ CENTRUL = ?', 'forest', 1.8, 0.9, 0, 1.7, 0.02, { px: 48, back: false }); p.pop(); }
    { const a = (2.5 / 8) * PI * 2; p.push(Math.sin(a) * (R - 0.25), 0, Math.cos(a) * (R - 0.25), a + PI); F.bookshelf(W, 1.4); p.pop(); }
    { const a = (4.5 / 8) * PI * 2; p.push(Math.sin(a) * (R - 0.45), 0, Math.cos(a) * (R - 0.45), a + PI); F.desk(W, { crt: true }); p.pop(); }
    // the yellow pepper, under a glass dome, on a pedestal
    p.push(1.5, 0, 1.0, 0);
    p.cyl('stoneWall', 0.25, 0.3, 1.0, 0, 0, 0, { seg: 8, color: 0xd8d0c0, col: true });
    p.sphere('glass', 0.22, 0, 1.12, 0, { sy: 1.2, color: 0xddeeff, cast: false });
    p.pop();
    item(cell, 'pepperYellow', 1.5, 1.0, 1.0, { uid: 'tower:yellowPepper', owner: 'ceapa', rot: 0 });
    item(cell, 'bookOnion', -0.3, 0.76, -0.4);
    item(cell, 'onion', 0.6, 0.76, -0.5);
    item(cell, 'onionCeremonial', 0.0, 0.76, -0.8, { uid: 'tower:ceremonialOnion', owner: 'ceapa' });
    // ladder to the forbidden upper floor
    p.push(-2.2, 0, 1.2, 0);
    for (let i = 0; i < 6; i++) p.box('wood', 0.6, 0.05, 0.05, 0, 0.4 + i * 0.45, 0, { color: 0x6a5038 });
    for (const s of [-1, 1]) p.box('wood', 0.05, h, 0.05, s * 0.3, 0, 0, { color: 0x6a5038 });
    p.pop();
    addActivator(cell, { pos: V(-2.2, 1.4, 1.2), radius: 0.6, verb: 'Urcă', sub: 'Etajul de sus', onUse() { G.ui.notify('The upper floor is reserved for the onion. You hear it thinking.'); } });
    // extension cables everywhere
    for (let i = 0; i < 5; i++) p.box('paint', 0.03, 0.03, 2.5, -1 + i * 0.5, 0.01, 0.5, { ry: i * 0.6, color: [0xf0f0f0, 0xe8a020, 0x2a2a2a][i % 3], cast: false });
    F.ceilingBulb(W, 0, h, 0, { shade: 0x6a4a8a, intensity: 8, color: 0xe8d8ff });
  }));

  // ---- Monastery: the Archive of Recipes
  cells.register(mkCell('monastery_archive', 'Arhiva Rețetelor', { owner: 'order', env: { ambient: 0x9a8a70, ground: 0x2a2014, intensity: 0.95, fog: 0x0a0806, fogDensity: 0.02 }, surface: 'stone', ambience: 'archive', music: 'church' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -3.5, z0: -12, x1: 3.5, z1: 0, h: 4.0, wall: 'stoneWall', wallColor: 0xc8c0b0, floor: 'cobble', floorTm: 1.2, ceil: 'wood', ceilColor: 0x5a3a20 });
    exitDoor(W, cell, 0, 0.1, PI, 'Mănăstirea Sfântului Borcan');
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) {
      p.push(s * 3.2, 0, -2.2 - i * 2.5, -s * PI / 2);
      F.jarShelf(W, 2.0, 2.8, 5, { colors: [0xa8401c, 0x8a3018, 0x5a1a0e, 0xc8501c] });
      p.pop();
    }
    // the great stone jar
    p.push(0, 0, -10.6, 0);
    p.box('stoneWall', 1.6, 0.4, 1.6, 0, 0, 0, { color: 0xb8b0a0, col: true });
    p.cyl('stoneWall', 0.55, 0.5, 1.4, 0, 0.4, 0, { seg: 10, color: 0xc8c0b0, col: true });
    p.cyl('gold', 0.5, 0.5, 0.18, 0, 1.8, 0, { seg: 10, color: 0xd8b040 });
    p.pop();
    signAt(W, 'ORDINUL SFÂNTULUI BORCAN\nRețeta este răbdătoare.', 'monastery', 2.6, 0.7, 0, 3.2, -11.95, { px: 56 });
    // lectern
    p.push(-1.2, 0, -8.5, 0.3); p.box('wood', 0.5, 1.1, 0.4, 0, 0, 0, { color: 0x5a3a20, col: true }); p.box('wood', 0.6, 0.05, 0.5, 0, 1.1, 0.05, { rx: 0.4, color: 0x5a3a20 }); p.pop();
    item(cell, 'bookHistory', -1.2, 1.17, -8.4, { owner: 'order', rx: 0.4 });
    item(cell, 'bookSmoked', 1.6, 0.0, -1.5, { owner: 'order' });
    // the damp cupboard
    p.push(1.8, 0, -7.0, -PI / 2 + 0.1);
    p.box('wood', 1.0, 1.9, 0.55, 0, 0, 0, { color: 0x4a3018, col: true });
    p.box('wood', 0.48, 1.7, 0.02, -0.25, 0.1, 0.29, { color: 0x3a2412, ry: -0.9, cast: false });
    p.box('paint', 0.9, 0.04, 0.5, 0, 1.2, 0, { color: 0x4a5a3a, cast: false }); // mould
    p.pop();
    p.box('paint', 1.2, 0.01, 0.8, 1.6, 0.0, -7.0, { color: 0x2a3a4a, cast: false }); // puddle
    addActivator(cell, {
      pos: V(1.8, 1.0, -7.0), radius: 0.7, verb: 'Examinează Dulapul', sub: 'Dulapul Rețetei',
      onUse() {
        G.ui.notify('The cupboard is empty and very damp. Water drips from the wall into it. On the floor: wet footprints in monastery sandals, leading toward the refectory.');
        G.flags.sawCupboard = true;
        events.emit('clue', { id: 'cupboard' });
      },
    });
    for (let i = 0; i < 4; i++) cell.addLight(V(i % 2 ? 2.6 : -2.6, 2.0, -2 - i * 2.8), { color: 0xffb060, intensity: 3.5, distance: 6, flicker: 0.3 });
    for (let i = 0; i < 4; i++) { p.cyl('paint', 0.02, 0.02, 0.25, i % 2 ? 3.3 : -3.3, 1.8, -2 - i * 2.8, { seg: 4, color: 0xe8d8a0, cast: false }); p.sphere('candle', 0.02, i % 2 ? 3.3 : -3.3, 2.08, -2 - i * 2.8, { sy: 1.6, cast: false }); }
  }));

  // ---- Monastery: Chiliile, the long house of the monks' cells. One long room with a wide
  // walk down the middle: the cells are alcoves along the back wall behind low partitions
  // (no doors to squeeze through), the common corner with the stove at one end, the pantry
  // of counted jars at the other, and a bed for pilgrims.
  cells.register(mkCell('monastery_chilii', 'Chiliile Mănăstirii', { owner: 'order', env: { ambient: 0xb8a888, ground: 0x302418, intensity: 1.05, fog: 0x0c0906, fogDensity: 0.012 }, surface: 'wood', ambience: 'archive', music: 'church' }, (W, cell) => {
    const p = W.p;
    const X = 7.6, D = 4.6, H = 3.0;
    room(W, { x0: -X, z0: -D, x1: X, z1: 0, h: H, wall: 'plaster', wallColor: 0xf2ecdc, floor: 'floorBoards', floorColor: 0xc8a878, ceil: 'wood', ceilColor: 0x6a4a30 });
    exitDoor(W, cell, 0, 0.1, PI, 'Mănăstirea Sfântului Borcan');
    // beams across the ceiling
    for (let x = -6.6; x <= 6.6; x += 2.2) p.box('wood', 0.16, 0.18, D, x, H - 0.18, -D / 2, { color: 0x5a3a22, cast: false });
    // windows to the courtyard
    for (const x of [-5.4, -2.6, 2.6, 5.4]) winIn(W, x, 0.01, PI, { curtain: false, frame: 0x6a4a2a });
    // the cells: four alcoves along the back wall, open to the room
    const CELLS = [
      { x: -3.9, name: 'FRATELE CHIRIL' },
      { x: -1.3, name: 'FRATELE PAFTENIE' },
      { x: 1.3, name: 'FRATELE GHENADIE\n(ÎN PELERINAJ DIN 1997)' },
      { x: 3.9, name: 'PENTRU PELERINI' },
    ];
    const PD = 1.55;                      // how far the partitions come out from the back wall
    for (const x of [-5.2, -2.6, 0, 2.6, 5.2]) {
      p.box('wood', 0.08, 1.5, PD, x, 0, -D + PD / 2, { color: 0x6a4a2a, col: true });
      p.box('wood', 0.14, 0.08, PD + 0.04, x, 1.5, -D + PD / 2, { color: 0x4a3018, cast: false });
    }
    for (const [i, c] of CELLS.entries()) {
      p.push(c.x, 0, -D + 0.62, PI / 2); F.bed(W, { w: 0.85, l: 1.9, wood: 0x5a3a22 }); p.pop();
      p.push(c.x, 0, -D + 0.01, 0); p.quad('icon', 0.34, 0.46, 0, 1.75, 0.02, { cast: false }); p.pop();
      signAt(W, c.name, 'plaque', 1.25, i === 2 ? 0.34 : 0.22, c.x, i === 2 ? 2.38 : 2.3, -D + 0.025, { px: 40, back: false });
      // a stool with a candle at the foot of the bed
      p.box('wood', 0.32, 0.45, 0.32, c.x + 0.85, 0, -D + 1.15, { color: 0x6a4a2a, col: true });
    }
    // Brother Ghenadie's cell: made, and dusty, and waiting
    p.box('paint', 0.8, 0.005, 1.7, 1.3 - 0.0, 0.59, -D + 0.62, { color: 0xc8c0b0, cast: false });
    p.push(1.3 - 0.95, 0, -D + 0.02, 0); F.calendarWall(W, 0, 1.55); p.pop();
    // the common corner, at the west end: stove, table, benches, the icon corner, a lectern
    p.push(-X + 0.55, 0, -D + 0.9, PI / 2); F.teracota(W); p.pop();
    p.push(-6.1, 0, -1.6, 0);
    tableProp(W, { w: 0.8, d: 1.8, color: 0x5a3a20 });
    for (const s of [-1, 1]) {
      p.box('wood', 0.3, 0.06, 1.7, s * 0.7, 0.42, 0, { color: 0x5a3a20 });
      for (const z of [-0.7, 0.7]) p.box('wood', 0.24, 0.42, 0.06, s * 0.7, 0, z, { color: 0x4a2a14, cast: false });
    }
    p.pop();
    cell.col.addBox(-6.1 - 0.9, 0, -1.6 - 0.9, -6.1 + 0.9, 0.48, -1.6 + 0.9);
    p.push(-X + 0.02, 0, -0.6, PI / 2); F.iconCorner(W); p.pop();
    p.push(-4.7, 0, -0.75, -0.4);
    p.box('wood', 0.45, 1.05, 0.35, 0, 0, 0, { color: 0x5a3a20, col: true });
    p.box('wood', 0.55, 0.04, 0.42, 0, 1.06, 0.03, { rx: 0.35, color: 0x5a3a20 });
    p.pop();
    item(cell, 'candle', -6.0, 0.76, -1.9, { owner: 'order' });
    item(cell, 'bread', -6.2, 0.76, -1.2, { owner: 'order' });
    // the pantry, at the east end: the jars are counted
    for (const [x, z, r] of [[X - 0.3, -1.3, -PI / 2], [X - 0.3, -3.4, -PI / 2]]) { p.push(x, 0, z, r); F.jarShelf(W, 1.8, 2.0, 5, { colors: [0xa8401c, 0x8a3018, 0xc8501c, 0x6a8a3a] }); p.pop(); }
    p.push(6.4, 0, -D + 0.3, 0); F.jarShelf(W, 1.2, 2.0, 5); p.pop();
    signAt(W, 'CĂMARA\nBORCANELE SUNT NUMĂRATE', 'paper', 1.1, 0.42, 6.2, 2.35, -D + 0.02, { px: 40, back: false });
    item(cell, 'zacuscaMonastery', 6.5, 0.0, -1.5, { owner: 'order' });
    item(cell, 'jarEmpty', 6.8, 0.0, -2.2, { owner: 'order' });
    events.on('item:taken', (e) => { if (e.owner === 'order' && G.cells.current === cell) G.ui.notify('Somewhere in the monastery, somebody counts the jars again.', 'bad'); });
    // the pilgrims' bed: free, and the brothers do not snore (they say)
    addActivator(cell, {
      pos: V(3.9, 0.7, -D + 0.62), radius: 0.9, verb: 'Odihnește-te', sub: 'Patul pelerinilor',
      onUse() { G.ui.notify('You lie down on the pilgrims\' bed. The mattress is straw and conviction.'); events.emit('sleep', { hours: null, bed: true }); },
    });
    // light: oil lamps along the room
    for (const x of [-5.4, -1.3, 2.6, 6.0]) {
      p.cyl('metal', 0.012, 0.012, 0.5, x, H - 0.5, -2.3, { seg: 4, color: 0x2a2a2a, cast: false });
      p.cyl('paint', 0.07, 0.05, 0.12, x, H - 0.62, -2.3, { seg: 8, color: 0xc8a040, cast: false });
      p.sphere('candle', 0.03, x, H - 0.5, -2.3, { sy: 1.4, cast: false });
      cell.addLight(V(x, H - 0.7, -2.3), { color: 0xffb060, intensity: 3.6, distance: 6.5, flicker: 0.3 });
    }
  }));

  // ---- Monastery: refectory, kitchen and monks' cells
  cells.register(mkCell('monastery_refectory', 'Trapeza Mănăstirii', { owner: 'order', env: { ambient: 0xb09878, ground: 0x302418, intensity: 1.05, fog: 0x0c0906, fogDensity: 0.012 }, surface: 'stone', ambience: 'archive', music: 'church' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -4, z0: -9, x1: 4, z1: 0, h: 3.4, wall: 'plaster', wallColor: 0xf0e4cc, floor: 'cobble', floorTm: 1.2, ceil: 'wood', ceilColor: 0x5a3a20, openings: [{ side: 'W', at: -2.0, w: 1.0 }, { side: 'W', at: -6.5, w: 1.0 }] });
    exitDoor(W, cell, 0, 0.1, PI, 'Mănăstirea Sfântului Borcan');
    // long table with benches
    p.push(0, 0, -4.0, 0);
    tableProp(W, { w: 1.2, d: 5.0, color: 0x5a3a20 });
    for (const s of [-1, 1]) {
      p.box('wood', 0.4, 0.06, 4.8, s * 0.95, 0.42, 0, { color: 0x5a3a20 });
      for (const z of [-2, 0, 2]) p.box('wood', 0.3, 0.42, 0.06, s * 0.95, 0, z, { color: 0x4a2a14, cast: false });
      cell.col.addBox(s * 0.95 - 0.2, 0, -6.4, s * 0.95 + 0.2, 0.48, -1.6);
    }
    p.pop();
    for (let i = 0; i < 6; i++) F.tablePlate(W, i % 2 ? 0.35 : -0.35, 0.76, -6 + i * 0.8, { food: i % 3 === 0 ? 0xa8401c : null });
    // icons and windows
    for (let i = 0; i < 3; i++) { p.push(3.98, 0, -2 - i * 2.5, -PI / 2); p.quad('icon', 0.6, 0.85, 0, 2.2, 0.02, { cast: false }); p.pop(); }
    winIn(W, -2.0, 0.01, PI, {});
    // kitchen at the north end: big stove and THE DRY CUPBOARD
    p.push(-2.6, 0, -8.4, 0);
    p.box('brick', 1.8, 1.0, 1.0, 0, 0, 0, { tm: 0.6, col: true });
    p.box('metal', 1.8, 0.05, 1.0, 0, 1.0, 0, { color: 0x2a2a2a });
    p.box('fire', 0.4, 0.25, 0.02, 0, 0.3, 0.51, { cast: false });
    p.cyl('paint', 0.3, 0.28, 0.4, 0.3, 1.05, 0, { seg: 10, color: 0x6a4a3a });
    p.pop();
    cell.addLight(V(-2.6, 0.6, -7.6), { color: 0xff8040, intensity: 3, distance: 6, flicker: 0.45 });
    p.push(-0.4, 0, -8.6, 0);
    p.box('wood', 1.0, 1.9, 0.5, 0, 0, 0, { color: 0x7a5232, col: true });
    p.box('paint', 0.02, 1.7, 0.01, 0, 0.1, 0.255, { color: 0x3a2412, cast: false });
    p.pop();
    addContainer(cell, { id: 'refectory:dryCupboard', name: 'Dulapul de lângă Sobă', ro: 'Dulapul Uscat', pos: V(-0.4, 1.0, -8.5), radius: 0.6, contents: [['recipe', 1], ['zacuscaMonastery', 1], ['salt', 1]], owner: 'orderKitchen' });
    p.push(2.6, 0, -8.6, 0); F.jarShelf(W, 2.2, 2.0, 4); p.pop();
    F.ceilingBulb(W, 0, 3.4, -2.5, { intensity: 6 });
    F.ceilingBulb(W, 0, 3.4, -6.5, { intensity: 6 });
    // corridor of cells to the west
    room(W, { x0: -8, z0: -4.3, x1: -4, z1: 0, h: 2.8, wall: 'plaster', wallColor: 0xe8dcc4, floor: 'floorBoards', skip: ['E'] });
    room(W, { x0: -8, z0: -9, x1: -4, z1: -4.5, h: 2.8, wall: 'plaster', wallColor: 0xe8dcc4, floor: 'floorBoards', skip: ['E'] });
    // cell 1: Brother Chiril (tidy), cell 2: Brother Paftenie (suspicious)
    p.push(-7.2, 0, -2.2, PI / 2); F.bed(W, { w: 0.9, l: 1.9 }); p.pop();
    p.push(-7.2, 0, -6.8, PI / 2); F.bed(W, { w: 0.9, l: 1.9 }); p.pop();
    p.push(-5.0, 0, -8.4, 0); tableProp(W, { w: 0.9, d: 0.6, color: 0x5a3a20 }); p.pop();
    p.push(-7.98, 0, -5.5, PI / 2); p.quad('icon', 0.4, 0.55, 0, 1.9, 0.02, { cast: false }); p.pop();
    p.push(-7.98, 0, -1.0, PI / 2); p.quad('icon', 0.4, 0.55, 0, 1.9, 0.02, { cast: false }); p.pop();
    item(cell, 'pafnutieNote', -5.0, 0.76, -8.4, { uid: 'refectory:pafnutieNote', owner: null });
    item(cell, 'candle', -5.3, 0.76, -8.3, { owner: 'order' });
    item(cell, 'phone', -7.0, 0.6, -2.4, { owner: 'order' });
    F.ceilingBulb(W, -6, 2.8, -6.7, { intensity: 4 });
    F.ceilingBulb(W, -6, 2.8, -2.2, { intensity: 4 });
  }));
}
