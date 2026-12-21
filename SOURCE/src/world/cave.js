// Peștera Cepei: the Onion Cave. Jar bandits, a skeleton with regrets, a stone
// door that only opens to the correct order of vegetables, and a sword kept
// beside a jar of pickles, for reasons.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { addActivator, addContainer, spawnItem } from '../systems/interaction.js';
import { mkCell, room, exitDoor } from './interiors.js';
import { RNG } from '../engine/rng.js';
import { campfire } from './forest.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const CAVE = { mouth: { x: -148, z: -282.4 }, camp: { x: -128, z: -262 } };

function caveMouth(W) {
  const p = W.p;
  const { x, z } = CAVE.mouth;
  const y = W.ground(x, z);
  p.push(x, y, z, 0);
  // a rough arch of boulders against the cliff
  p.box('rock', 7, 7, 3, 0, -1.5, -1.6, { color: 0x6a6660, col: true });
  for (const s of [-1, 1]) {
    p.box('rock', 2.2, 7.5, 3.2, s * 2.6, -2.4, 0.2, { color: 0x7a756e, col: true, ry: s * 0.15 });
    p.sphere('rock', 1.4, s * 3.4, 0.6, 1.4, { color: 0x8a847c, sx: 1.2, sy: 0.8 });
  }
  p.box('rock', 6.2, 1.6, 3.4, 0, 3.7, 0.2, { color: 0x7a756e });
  p.box('paint', 2.9, 3.6, 0.05, 0, -0.1, -0.05, { color: 0x030303, cast: false });
  // onion braids hanging at the entrance (a warning, or a welcome)
  for (let i = 0; i < 5; i++) p.sphere('paint', 0.1, -1.2 + i * 0.6, 3.0 - (i % 2) * 0.3, 1.75, { color: 0xc89a5a, sy: 1.2 });
  p.pop();
  p.push(x + 4.5, W.ground(x + 4.5, z + 5), z + 5, 0.3);
  P.postSign(W, 'PEȘTERA CEPEI\nNU INTRAȚI CU BORCANE', 'handRed', 1.6, 0.6);
  p.pop();
  W.doors.push({ lot: 'cave', pos: V(x, y + 1.2, z + 0.4), spawn: { x, z: z + 3.0, yaw: 0 }, yawIn: PI, interior: 'cave', owner: null, name: 'Peștera Cepei' });
}

function banditCamp(W, cell) {
  const p = W.p;
  const { x, z } = CAVE.camp;
  const rng = new RNG(4040);
  campfire(W, cell, x, z, { intensity: 8 });
  const tents = [[-5, -3, 0.4, 0x6a5a3a], [4.5, -4, -0.5, 0x5a6a4a], [-2, 5, 2.6, 0x7a4a3a]];
  for (const [dx, dz, r, c] of tents) {
    const tx = x + dx, tz = z + dz, ty = W.ground(tx, tz);
    p.push(tx, ty, tz, r);
    p.cone('cloth', 1.8, 2.2, 0, 0, 0, { seg: 4, color: c });
    p.box('paint', 0.6, 1.2, 0.04, 0, 0, 1.26, { color: 0x1a1612, cast: false });
    p.pop();
    cell.col.addCircle(tx, tz, 1.4, ty, ty + 2.2);
  }
  // loot: crates, sacks, and a mountain of stolen jars
  for (let i = 0; i < 5; i++) { const cx = x + 6 + (i % 2) * 0.8, cz = z + 2 + Math.floor(i / 2) * 0.8; p.push(cx, W.ground(cx, cz), cz, rng.next()); P.crate(W, { s: 0.75 }); p.pop(); }
  const jx = x - 6, jz = z + 3, jy = W.ground(jx, jz);
  p.push(jx, jy, jz, 0.3);
  p.box('wood', 1.6, 0.12, 1.2, 0, 0, 0, { color: 0x6a4a2a });
  for (let i = 0; i < 30; i++) P.jarProp(W, -0.65 + (i % 8) * 0.18, 0.12 + Math.floor(i / 8) * 0.18, -0.3 + (Math.floor(i / 8) % 2) * 0.12, { contents: [0xa8401c, 0x3a1022, 0x6a8a3a, 0xc8a040][i % 4], lid: [0xc8a040, 0x8a8a8a][i % 2] });
  p.pop();
  // banner between two poles
  p.push(x + 1, W.ground(x + 1, z - 8), z - 8, 0.1);
  for (const s of [-1, 1]) P.groundedPost(W, 'bark', 0.12, 0.12, s * 2.2, 0, 3.2, { color: 0x5a4028 });
  signAt(W, 'BANDA BORCANELOR\nBorcane primim. Nu returnăm.', 'cardboard', 4.0, 1.0, 0, 2.4, 0.05, { px: 56 });
  p.pop();
  addContainer(cell, { id: 'bandits:loot', name: 'Bandits\' Loot', ro: 'Prada Banditilor', verb: 'Caută în', pos: V(x + 6.4, W.ground(x + 6.4, z + 2.4) + 0.4, z + 2.4), radius: 0.9, owner: 'bandits', contents: [['zacusca', 3], ['jarEmpty', 6], ['moneyPile', 1], ['beer', 2], ['cigarettes', 1]] });
}

// ---------------------------------------------------------------- inside the cave
function registerCave() {
  G.cells.register(mkCell('cave', 'Peștera Cepei', { owner: null, env: { ambient: 0x8a7860, ground: 0x2a1e14, intensity: 1.0, fog: 0x070504, fogDensity: 0.045 }, surface: 'stone', ambience: 'cave', ceil: 4.5 }, (W, cell) => {
    const p = W.p;
    const R = { floor: 'rock', floorColor: 0x8a8278, floorTm: 3, wall: 'rock', wallColor: 0x8a8278, ceil: 'rock', ceilColor: 0x5a544c, skirting: false };
    // A: entrance chamber; B: tunnel north; C: the bandits' hall; D/E: the skeleton's chamber (west); F: behind the stone door (north)
    room(W, { ...R, x0: -4, z0: -8, x1: 4, z1: 2, h: 3.6, openings: [{ side: 'N', at: 0, w: 3 }] });
    exitDoor(W, cell, 0, 2.1, PI, 'Pădurea Mare');
    room(W, { ...R, x0: -1.5, z0: -20, x1: 1.5, z1: -8, h: 3.0, skip: ['S', 'N'] });
    room(W, { ...R, x0: -9, z0: -34, x1: 9, z1: -20, h: 4.5, openings: [{ side: 'S', at: 0, w: 3 }, { side: 'W', at: -27.5, w: 2.8 }, { side: 'N', at: 0, w: 2.6, h: 2.6 }] });
    room(W, { ...R, x0: -20, z0: -29, x1: -9, z1: -26, h: 2.6, skip: ['E', 'W'] });
    room(W, { ...R, x0: -29, z0: -36, x1: -20, z1: -21, h: 3.4, openings: [{ side: 'E', at: -27.5, w: 2.8 }] });
    room(W, { ...R, x0: -5, z0: -46, x1: 5, z1: -34, h: 3.8, openings: [{ side: 'S', at: 0, w: 2.6, h: 2.6 }] });
    // stalagmites and fallen rocks for texture
    const rng = new RNG(1313);
    for (let i = 0; i < 26; i++) {
      const spots = [[-3.2, -6.5], [3.2, -1.5], [-7.8, -21.5], [7.5, -32.5], [-8, -33], [7.6, -21], [-27.5, -23], [-21.5, -35], [-4, -45], [4, -44.5]];
      const [sx, sz] = spots[i % spots.length];
      const jx = sx + rng.range(-0.6, 0.6), jz = sz + rng.range(-0.6, 0.6);
      p.cone('rock', rng.range(0.2, 0.5), rng.range(0.6, 1.8), jx, 0, jz, { seg: 5, color: 0x9a9288 });
    }
    // boulders along the walls, so it looks less like a corridor and more like a cave
    const walls = [[-4, -8, 2, 'x'], [4, -8, 2, 'x'], [-1.5, -20, -8, 'x'], [1.5, -20, -8, 'x'], [-9, -34, -20, 'x'], [9, -34, -20, 'x'], [-29, -36, -21, 'x'], [-20, -36, -29, 'x'], [-5, -46, -34, 'x'], [5, -46, -34, 'x']];
    for (const [wx, za, zb] of walls) {
      for (let zz = za + 0.8; zz < zb - 0.4; zz += rng.range(1.2, 2.2)) {
        const r = rng.range(0.5, 1.1);
        p.sphere('rock', r, wx + Math.sign(wx || 1) * -0.1, rng.range(-0.2, 1.8), zz, { detail: 0, sx: 0.7, sy: rng.range(0.8, 1.4), sz: 1.2, color: 0x8a8278 });
      }
    }
    for (let i = 0; i < 14; i++) p.sphere('rock', rng.range(0.6, 1.4), rng.range(-8, 8), rng.range(3.4, 4.2), rng.range(-33, -21), { detail: 0, sy: 0.6, color: 0x6a645c, cast: false });
    // braziers
    for (const [bx, bz] of [[-6.5, -22], [6.5, -22], [-6.5, -32], [6.5, -32], [0, -4], [-24.5, -28]]) {
      p.cyl('metal', 0.35, 0.2, 0.9, bx, 0, bz, { seg: 6, color: 0x2a2826, col: true });
      p.sphere('fire', 0.25, bx, 1.0, bz, { color: 0xffa040, cast: false, sy: 1.4 });
      cell.addLight(V(bx, 1.4, bz), { color: 0xff9a40, intensity: 5, distance: 9, flicker: 0.4 });
    }
    // the bandits' hall: table with the "recipe", stolen jars on shelves
    p.box('wood', 2.4, 0.08, 1.2, 0, 0.78, -27, { color: 0x6a4a2a });
    for (const s of [-1, 1]) for (const t of [-1, 1]) p.box('wood', 0.08, 0.78, 0.08, s * 1.1, 0, -27 + t * 0.5, { color: 0x5a3a20 });
    W.cell.col.addBox(-1.2, 0, -27.6, 1.2, 0.86, -26.4);
    spawnItem(cell, 'fakeRecipe', 0.2, 0.83, -27.1, { uid: 'cave:fakeRecipe', owner: 'free' });
    spawnItem(cell, 'tuica', -0.8, 0.83, -26.8, { uid: 'cave:tuica', owner: 'free' });
    for (let i = 0; i < 3; i++) {
      p.box('wood', 3.0, 0.06, 0.4, -7.2, 0.6 + i * 0.6, -26, { ry: PI / 2, color: 0x6a4a2a });
      for (let k = 0; k < 12; k++) P.jarProp(W, -7.2, 0.66 + i * 0.6, -27.3 + k * 0.22, { contents: [0xa8401c, 0x3a1022, 0x6a8a3a][k % 3] });
    }
    W.cell.col.addBox(-7.5, 0, -27.6, -6.9, 2.0, -24.4);
    addContainer(cell, { id: 'cave:chiefChest', name: 'The Chief\'s Chest', ro: 'Lada Șefului', pos: V(5.5, 0.4, -33), radius: 0.6, owner: null, locked: { key: 'banditKey', msg: 'Locked with a lock older than the bandits. The chief keeps the key on him.' }, contents: [['moneyPile', 3], ['goldCoin', 2], ['zacuscaSmoked', 1], ['bookHeresy', 1]] });
    p.box('wood', 1.1, 0.6, 0.6, 5.5, 0, -33, { color: 0x5a3a20, col: true });
    // the skeleton, and its last words
    p.push(-25.5, 0, -32.5, 0.4);
    p.box('paint', 0.35, 0.12, 0.6, 0, 0.02, 0, { color: 0xe8e2d0, cast: false });
    p.sphere('paint', 0.13, 0, 0.12, 0.42, { color: 0xeee8d8 });
    for (const s of [-1, 1]) { p.box('paint', 0.05, 0.05, 0.75, s * 0.12, 0.03, -0.6, { color: 0xe8e2d0, cast: false }); p.box('paint', 0.5, 0.04, 0.05, s * 0.3, 0.05, 0.2, { ry: s * 0.4, color: 0xe8e2d0, cast: false }); }
    for (let i = 0; i < 14; i++) p.sphere('paint', 0.07, -0.6 + (i % 5) * 0.25, 0.06, 0.6 + Math.floor(i / 5) * 0.2, { color: 0xc89a5a, sy: 1.15, cast: false });
    p.pop();
    spawnItem(cell, 'boneNote', -25.1, 0.05, -32.0, { uid: 'cave:boneNote', owner: 'free' });
    spawnItem(cell, 'onion', -24.4, 0.05, -33.0, { uid: 'cave:onion1', owner: 'free' });
    // the stone door: EGGPLANT, PEPPER, ONION
    stoneDoor(W, cell);
    // behind the door: a sword, beside a jar of pickles
    p.box('stoneWall', 1.6, 0.9, 0.8, 0, 0, -43.5, { color: 0xa8a296, col: true });
    signAt(W, 'NU ATINGEȚI MURĂTURILE', 'stone', 1.4, 0.25, 0, 0.6, -43.08, { px: 40, back: false });
    spawnItem(cell, 'rustySword', -0.35, 0.92, -43.5, { uid: 'cave:sword', owner: 'free', rot: 0.1 });
    spawnItem(cell, 'jarPickles', 0.45, 0.92, -43.5, { uid: 'cave:pickles', owner: 'free' });
    for (const s of [-1, 1]) cell.addLight(V(s * 3.5, 2.2, -42), { color: 0xffd090, intensity: 4, distance: 8, flicker: 0.2 });
    p.box('paint', 0.06, 1.2, 0.06, -3.6, 0, -40, { color: 0x2a2018 });
    p.box('paint', 0.06, 1.2, 0.06, 3.6, 0, -40, { color: 0x2a2018 });
    addContainer(cell, { id: 'cave:inner', name: 'Ancient Jar Rack', ro: 'Raftul Străvechi', pos: V(-3.8, 0.8, -44.5), radius: 0.8, owner: null, contents: [['zacuscaBeans', 1], ['onionCeremonial', 1], ['goldCoin', 4]] });
    p.box('wood', 1.6, 1.4, 0.5, -3.8, 0, -44.8, { color: 0x4a3420, col: true });
  }));
}

function stoneDoor(W, cell) {
  const p = W.p;
  const z = -34;
  // the slab (moves down into the floor when solved)
  const slab = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.6, 0.5), new THREE.MeshLambertMaterial({ color: 0x8a847a }));
  slab.position.set(0, 1.3, z);
  slab.castShadow = slab.receiveShadow = true;
  cell.group.add(slab);
  // carved symbols
  const carve = (cx, color) => { const m = new THREE.Mesh(new THREE.CircleGeometry(0.22, 10), new THREE.MeshLambertMaterial({ color })); m.position.set(cx, 1.7, z + 0.26); slab.parent.add(m); return m; };
  const marks = [carve(-0.75, 0x4a2a5a), carve(0, 0xa8321a), carve(0.75, 0xc89a5a)];
  const shape = cell.col.addBox(-1.3, 0, z - 0.25, 1.3, 2.6, z + 0.25);
  const ORDER = ['eggplant', 'pepper', 'onion'];
  const NAMES = { eggplant: 'Vânăta', pepper: 'Ardeiul', onion: 'Ceapa' };
  const itemFor = (kind) => {
    const inv = G.inventory;
    if (kind === 'eggplant') return ['eggplant', 'eggplantPerfect'].find((i) => inv.has(i));
    if (kind === 'pepper') return ['pepperRed', 'pepperHot', 'pepperYellow', 'pepperSuspicious'].find((i) => inv.has(i));
    return ['onion', 'onionCeremonial'].find((i) => inv.has(i));
  };
  const state = () => G.flags.stoneDoor || (G.flags.stoneDoor = { placed: [], items: [] });
  // a mark is lit while its vegetable sits in its hollow (and so after a load, too)
  const BASE = { eggplant: 'eggplant', pepper: 'pepperRed', onion: 'onion' };
  const base = marks.map((m) => m.material.color.clone());
  let litKey = null;
  const lit = () => {
    const pl = G.flags.stoneDoor?.placed || [];
    litKey = pl.join(',');
    marks.forEach((m, j) => { m.material.color.copy(base[j]); if (pl.includes(ORDER[j])) m.material.color.offsetHSL(0, 0, 0.25); });
  };
  const apply = () => {
    const open = !!G.flags.stoneDoorOpen;
    shape.on = !open;
    slab.position.y = open ? -1.3 : 1.3;
    for (const m of marks) m.visible = !open;
    lit();
  };
  apply();
  cell.updaters.push({ update() { if (shape.on === !!G.flags.stoneDoorOpen || litKey !== (G.flags.stoneDoor?.placed || []).join(',')) apply(); } });
  addActivator(cell, {
    pos: V(0, 1.2, z + 0.4), radius: 0.9, verb: 'Citește Inscripția', sub: 'The stone door', priority: -0.3, cond: () => !G.flags.stoneDoorOpen,
    onUse: () => G.ui.openBook('doorRiddle'),
  });
  ORDER.forEach((kind, i) => {
    addActivator(cell, {
      pos: V(-0.75 + i * 0.75, 1.7, z + 0.4), radius: 0.22, verb: () => `Pune ${NAMES[kind]}`, sub: () => (state().placed.includes(kind) ? 'Already placed' : `Hollow shaped like ${kind === 'eggplant' ? 'an eggplant' : kind === 'pepper' ? 'a pepper' : 'an onion'}`), cond: () => !G.flags.stoneDoorOpen,
      onUse: () => {
        const st = state();
        if (st.placed.includes(kind)) return;
        const id = itemFor(kind);
        if (!id) { G.ui.notify(`The hollow waits for ${kind === 'eggplant' ? 'an eggplant' : kind === 'pepper' ? 'a pepper' : 'an onion'}. You have none.`); G.audio?.play('locked'); return; }
        G.inventory.remove(id, 1);
        st.items = st.items || [];
        // (old saves did not keep which vegetable went in: the plain one comes back)
        while (st.items.length < st.placed.length) st.items.push(BASE[st.placed[st.items.length]]);
        st.placed.push(kind);
        st.items.push(id);
        G.audio?.play('stamp');
        const ok = st.placed.every((k, j) => k === ORDER[j]);
        if (!ok) {
          // every vegetable in the stone comes back out, not just the last one, and the marks go dark
          for (const it of st.items) G.inventory.add(it, 1, { silent: true });
          st.placed = []; st.items = [];
          lit();
          G.ui.notify('The stone grinds. The vegetables are pushed back out, slightly bruised, and the marks go dark. "As the world was cooked, so it opens." The order is wrong.', 'bad');
          return;
        }
        lit();
        if (st.placed.length === 3) {
          G.flags.stoneDoorOpen = true;
          G.audio?.play('scrape');
          G.player.shake = 0.6;
          G.ui.notify('FIRST the aubergine, THEN the pepper, LAST the onion. The stone door sinks into the floor with the sound of 1612.');
          G.achieve('stoneDoor');
          events.emit('stoneDoor');
          apply();
        } else {
          G.ui.notify(`The ${kind} settles into its hollow. The stone hums.`);
        }
      },
    });
  });
}

export function buildCave(W, veg) {
  caveMouth(W);
  banditCamp(W, W.cell);
  registerCave();
  void veg;
}
