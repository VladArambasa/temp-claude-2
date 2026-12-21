// Pădurea Mare: the great forest north of the village, and everything hiding in
// it — the forester's hut, the hermit, the lost bus, the shrine of the perfect
// eggplant, the waterfall, the radio mast, the landslide, and Borcanu de Sus on
// its cliff, which you can see from everywhere and reach from nowhere.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { roadAt, boundaryDist, WORLD, SUS, MAKESHIFT_TERRACE } from './layout.js';
import { makeNoise2D } from '../engine/noise.js';
import { RNG } from '../engine/rng.js';
import { Particles } from '../engine/particles.js';
import { addActivator, addContainer, addLoadDoor, spawnItem } from '../systems/interaction.js';
import { getTexture } from '../engine/textures.js';
import { mkCell, room, exitDoor } from './interiors.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const CLEARINGS = [
  [-30, -138, 17], [88, -224, 13], [168, -168, 12], [-236, -176, 9], [206, -258, 22], [-146, -280, 24], [-128, -262, 15],
  [-176, -228, 15], [122, -110, 24], [150, -204, 9], [-215, -68, 40], [3.5, -162, 7],
];

function inClearing(x, z, pad = 0) {
  for (const [cx, cz, r] of CLEARINGS) if (Math.hypot(x - cx, z - cz) < r + pad) return true;
  // Borcanu de Sus is a village, not a forest; the terrace is gravel
  if (Math.hypot(x - SUS.x, z - SUS.z) < 47 + pad) return true;
  if (Math.hypot(x - MAKESHIFT_TERRACE.x, z - MAKESHIFT_TERRACE.z) < MAKESHIFT_TERRACE.r + 5.5 + pad) return true;
  return false;
}
function nearRoad(x, z, m = 2.5) {
  return roadAt(x, z) || roadAt(x + m, z) || roadAt(x - m, z) || roadAt(x, z + m) || roadAt(x, z - m);
}

// ---------------------------------------------------------------- a campfire you can build anywhere
export function campfire(W, cell, x, z, o = {}) {
  const y = W.ground(x, z);
  const p = W.p;
  p.push(x, y, z, 0);
  for (let i = 0; i < 9; i++) { const a = i / 9 * PI * 2; p.box('rock', 0.26, 0.18, 0.2, Math.cos(a) * 0.55, 0, Math.sin(a) * 0.55, { ry: -a, color: 0x8a8580 }); }
  for (let i = 0; i < 4; i++) { const a = i / 4 * PI * 2 + 0.3; p.box('bark', 0.1, 0.1, 0.8, Math.cos(a) * 0.15, 0.06, Math.sin(a) * 0.15, { ry: -a, rx: 0.35, color: 0x6a5038 }); }
  p.box('logEnd', 0.5, 0.04, 0.5, 0, 0, 0, { color: 0x2a2018, cast: false });
  p.pop();
  cell.col.addCircle(x, z, 0.6, y - 0.5, y + 0.4);
  const fire = new Particles(90, { texture: 'glow', additive: true, scale: 1 });
  const smoke = new Particles(60, { texture: 'puff', scale: 1 });
  cell.group.add(fire.points, smoke.points);
  cell.addLight(V(x, y + 0.7, z), { color: 0xff8a3a, intensity: o.intensity ?? 7, distance: 11, flicker: 0.4 });
  let ft = 0, st = 0;
  cell.updaters.push({
    update(dt) {
      const d2 = (G.camera.position.x - x) ** 2 + (G.camera.position.z - z) ** 2;
      if (d2 < 120 * 120) {
        ft -= dt; st -= dt;
        if (ft <= 0) { ft = 0.05; fire.emit(x + (Math.random() - 0.5) * 0.35, y + 0.15, z + (Math.random() - 0.5) * 0.35, 0, 0.8 + Math.random() * 0.5, 0, { life: 0.6, s0: 0.55, s1: 0.1, alpha: 0.9, color: [1, 0.5 + Math.random() * 0.25, 0.18], drag: 0.6 }); }
        if (st <= 0) { st = 0.35; smoke.emit(x, y + 0.9, z, 0.1, 0.6, 0.05, { life: 4, s0: 0.4, s1: 2.0, alpha: 0.2, color: [0.5, 0.5, 0.5], drag: 0.2 }); }
      }
      fire.update(dt, null);
      smoke.update(dt, null);
    },
  });
}

// ---------------------------------------------------------------- the trees
function plantForest(W, veg) {
  const rng = new RNG(4242);
  const N = makeNoise2D(777);
  const step = 5.2;
  for (let z = -134; z > -312; z -= step) {
    for (let x = -296; x < 296; x += step) {
      const px = x + rng.range(-2, 2), pz = z + rng.range(-2, 2);
      const bd = boundaryDist(px, pz);
      if (bd > -6) continue;
      const dens = 0.55 + N(px / 60, pz / 60) * 0.35 + Math.min(0.25, (-134 - pz) / 300);
      if (rng.next() > dens) continue;
      if (inClearing(px, pz) || nearRoad(px, pz, 3)) continue;
      const y = W.ground(px, pz);
      if (y > 40) continue;
      if (W.terrain.slopeAt(px, pz) > 1.15) continue;
      const deep = pz < -200;
      const r = rng.next();
      const type = deep ? (r < 0.55 ? 'spruce' : r < 0.8 ? 'pine' : r < 0.92 ? 'birch' : 'oak') : (r < 0.35 ? 'oak' : r < 0.6 ? 'birch' : r < 0.85 ? 'spruce' : 'pine');
      veg.tryTree(type, px, pz, y, 2.6, { s: rng.range(0.85, 1.35) });
    }
  }
  // undergrowth
  for (let i = 0; i < 900; i++) {
    const x = rng.range(-285, 285), z = rng.range(-300, -136);
    if (boundaryDist(x, z) > -8 || inClearing(x, z, -4) || nearRoad(x, z, 1.5)) continue;
    const y = W.ground(x, z);
    if (y > 40) continue;
    veg.tree('bush', x, z, y, { s: rng.range(0.6, 1.1), col: false });
  }
  // dead trees, for atmosphere
  for (let i = 0; i < 40; i++) {
    const x = rng.range(-280, 280), z = rng.range(-300, -150);
    if (boundaryDist(x, z) > -10 || inClearing(x, z) || nearRoad(x, z)) continue;
    veg.tryTree('dead', x, z, W.ground(x, z), 3);
  }
}

// ---------------------------------------------------------------- places
function ocolSilvic(W, cell) {
  const p = W.p;
  const x = -36, z = -147;
  const y = W.groundMin(x, z, 0, 7, 6);
  p.push(x, y, z, 0);
  const info = P.house(W, { w: 6.4, d: 5.2, h: 2.6, wallMat: 'woodH', wall: 0x8a6a46, band: 0x3a5a2a, roof: 'tin', roofColor: 0x4a6a3a, porch: { side: 'front' }, door: { side: 'front', at: 1.2 }, windows: { front: 1, back: 1, left: 1, right: 1 }, smoke: true, dish: false });
  p.pop();
  if (info?.door) addLoadDoor(cell, { pos: info.door.pos, target: null, name: 'Ocolul Silvic', id: 'ext:ocol', locked: { msg: 'Locked. A note: "Închis pentru inventar." The inventory started in 2016.' } });
  p.push(-24.5, W.ground(-24.5, -134), -134, -PI / 2.4);
  P.postSign(W, 'OCOLUL SILVIC\nBORCANU DE JOS', 'forest', 1.6, 0.6);
  p.pop();
  p.push(-28, W.ground(-28, -150), -150, 0.3); P.woodpile(W, { w: 3, h: 1.3 }); p.pop();
  p.push(-41, W.ground(-41, -141), -141, 0); P.stump(W); p.pop();
  p.push(-20, W.ground(-20, -143), -143, 0.2);
  P.postSign(W, 'TĂIEREA COPACILOR\nNUMAI CU FORMULARUL 14B', 'white', 1.8, 0.5);
  p.pop();
}

function fallenTree(W) {
  // the tree that fell on the road in 2016 and is waiting for Form 14b
  const x = 3.2, z = -162;
  const p = W.p;
  p.push(x, W.ground(x, z), z, PI / 2 + 0.35);
  P.log(W, { l: 6.5 });
  p.box('bark', 0.5, 1.0, 0.6, 3.4, 0, 0, { color: 0x6a5038 });         // root ball
  p.sphere('leaves', 0.9, -3.3, 0.6, 0, { color: 0x6a7a3a, sx: 1.4, sy: 0.8 });
  p.pop();
  p.push(-1.8, W.ground(-1.8, -157.5), -157.5, 0.2);
  P.postSign(W, 'COPAC CĂZUT — 2016\nSE AȘTEAPTĂ FORMULARUL 14B', 'handRed', 1.9, 0.6);
  p.pop();
}

function hermitCamp(W, cell) {
  const p = W.p;
  const cx = 88, cz = -224;
  campfire(W, cell, cx, cz, { intensity: 8 });
  // log seats
  p.push(86.0, W.ground(86, -221.4), -221.4, 0.6); P.log(W, { l: 1.8 }); p.pop();
  p.push(90.4, W.ground(90.4, -225.8), -225.8, 0.9); P.log(W, { l: 1.6 }); p.pop();
  // lean-to with a blue tarp
  const lx = 92, lz = -219, ly = W.ground(lx, lz);
  p.push(lx, ly, lz, -0.5);
  for (const s of [-1, 1]) p.box('bark', 0.1, 2.0, 0.1, s * 1.4, 0, 1.0, { color: 0x6a5038 });
  p.box('cloth', 3.0, 0.04, 2.6, 0, 1.15, 0, { rx: 0.65, color: 0x2a5aa0 });
  p.box('hay', 2.2, 0.15, 1.6, 0, 0, -0.2, { color: 0xb0985a });
  p.pop();
  cell.col.addCircle(lx, lz, 1.2, ly, ly + 2);
  // a pot, books, and a sign
  p.push(cx, W.ground(cx, cz), cz, 0);
  p.cyl('metal', 0.18, 0.15, 0.22, 0, 0.35, 0, { color: 0x2a2a2a, seg: 8 });
  for (const s of [-1, 1]) p.box('bark', 0.04, 0.9, 0.04, s * 0.45, 0, 0, { color: 0x5a4028, rz: -s * 0.25 });
  p.box('bark', 1.0, 0.04, 0.04, 0, 0.82, 0, { color: 0x5a4028 });
  p.pop();
  p.push(94.5, W.ground(94.5, -226), -226, -0.8);
  P.postSign(W, 'NU DERANJAȚI.\nGÂNDESC.', 'hand', 1.3, 0.5);
  p.pop();
  addContainer(cell, { id: 'hermit:chest', name: 'Hermit\'s Crate', ro: 'Lada Pustnicului', verb: 'Caută în', pos: V(93.2, W.ground(93.2, -218.2) + 0.3, -218.2), radius: 0.5, owner: 'ilarion', contents: [['mushroom', 4], ['bookOnion', 1], ['tuica', 1], ['candle', 2]] });
  p.push(93.2, W.ground(93.2, -218.2), -218.2, 0.2); P.crate(W, { s: 0.7 }); p.pop();
}

function lostBus(W, cell) {
  const p = W.p;
  const x = 168, z = -168, y = W.ground(x, z);
  p.push(x, y - 0.25, z, 0.42);
  P.busBody(W, { rust: true, color: 0x9a8a6a, stripe: 0x4a5a6a });
  for (let i = 0; i < 6; i++) p.sphere('leaves', 0.5 + (i % 3) * 0.2, (i - 2.5) * 1.4, 2.95, (i % 2) * 0.4, { color: 0x4a6a2a, sy: 0.5 });
  p.pop();
  p.push(x, y, z, 0.42);
  P.postSign(W, 'BORCANU DE JOS\n↔ ORAȘ', 'blue', 1.4, 0.45, { height: 1.4 });
  p.pop();
  const doorPos = p.world(0, 0, 0, V(0, 0, 0));
  void doorPos;
  // the note on the driver's seat, readable through the door
  const nx = x + Math.cos(0.42) * 1.5 + Math.sin(0.42) * 3.6, nz = z - Math.sin(0.42) * 1.5 + Math.cos(0.42) * 3.6;
  addActivator(cell, { pos: V(nx, y + 1.3, nz), radius: 0.7, verb: 'Citește Biletul', sub: 'A note on the driver\'s seat', onUse: () => G.ui.openBook('busNote') });
}

function shrine(W, cell) {
  const p = W.p;
  const x = -236, z = -176, y = W.ground(x, z);
  p.push(x, y, z, 0.3);
  p.box('stoneWall', 1.6, 0.9, 1.0, 0, 0, 0, { color: 0xb0aa9e, col: true });
  p.box('stoneWall', 1.8, 0.12, 1.2, 0, 0.9, 0, { color: 0x9a948a });
  for (const s of [-1, 1]) p.box('wood', 0.1, 1.6, 0.1, s * 0.85, 1.0, -0.4, { color: 0x5a4028 });
  p.box('wood', 2.0, 0.08, 1.2, 0, 2.55, -0.1, { color: 0x6a4a2a, rx: -0.2 });
  for (let i = 0; i < 5; i++) p.cyl('candle', 0.025, 0.025, 0.12 + (i % 3) * 0.04, -0.6 + i * 0.3, 1.02, 0.35, { color: 0xf0e8d0, seg: 5, cast: false });
  for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; p.box('rock', 0.3, 0.25, 0.3, Math.cos(a) * 2.4, 0, Math.sin(a) * 2.4, { color: 0x8a8580, ry: a }); }
  p.pop();
  cell.addLight(V(x, y + 1.4, z), { color: 0xffd090, intensity: 3, distance: 6, flicker: 0.25 });
  spawnItem(cell, 'eggplantPerfect', x, y + 1.02, z, { uid: 'shrine:eggplant', owner: 'free', rot: 0.3 });
}

function waterfall(W, cell) {
  const x = 206, zTop = -276.5, zBot = -265.0;
  const yBot = WORLD.waterLevel + 0.05;
  const w = 6;
  // the falling water: a strip that follows the cliff a little above it, scrolling downward
  const g = new THREE.BufferGeometry();
  const SEG = 18;
  const verts = [], uvs = [], idx = [];
  for (let i = 0; i <= SEG; i++) {
    const t = i / SEG;
    const z = zTop + (zBot - zTop) * t;
    const lift = 1.1 + Math.sin(t * PI) * 0.6;
    const y = Math.max(W.ground(x, z), yBot) + lift * (1 - t * 0.85) + (t === 1 ? 0 : 0);
    const yy = i === SEG ? yBot : y;
    verts.push(x - w / 2, yy, z, x + w / 2, yy, z);
    uvs.push(0, (1 - t) * 5, 1, (1 - t) * 5);
    if (i < SEG) { const k = i * 2; idx.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
  }
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(verts), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array(uvs), 2));
  g.setIndex(idx);
  g.computeVertexNormals();
  const tex = getTexture('water').clone();
  tex.needsUpdate = true;
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1.5, 1);
  const mat = new THREE.MeshLambertMaterial({ map: tex, color: 0xd8eef8, emissive: 0x24343c, transparent: true, opacity: 0.82, side: THREE.DoubleSide, depthWrite: false });
  const sheet = new THREE.Mesh(g, mat);
  sheet.renderOrder = 2;
  cell.group.add(sheet);
  // mist and foam
  const mist = new Particles(140, { texture: 'puff', scale: 1 });
  cell.group.add(mist.points);
  let mt = 0;
  cell.updaters.push({
    update(dt) {
      tex.offset.y += dt * 1.6;
      const d2 = (G.camera.position.x - x) ** 2 + (G.camera.position.z - zBot) ** 2;
      if (d2 < 140 * 140) {
        mt -= dt;
        if (mt <= 0) { mt = 0.06; mist.emit(x + (Math.random() - 0.5) * w, yBot + 0.3, zBot + 0.8 + Math.random(), (Math.random() - 0.5) * 0.4, 0.5 + Math.random() * 0.5, 0.4, { life: 3, s0: 0.8, s1: 3.5, alpha: 0.28, color: [0.92, 0.95, 1], drag: 0.3 }); }
      }
      mist.update(dt, null);
      if (G.audio?.ready && d2 < 45 * 45 && Math.random() < dt * 3) G.audio.burst(0.5, { f: 900, q: 0.3, vol: 0.05 * (1 - Math.sqrt(d2) / 45), type: 'lowpass' });
    },
  });
  // rocks around the pond
  const p = W.p;
  const rng = new RNG(99);
  for (let i = 0; i < 14; i++) {
    const a = rng.range(-0.3, PI + 0.3), r = rng.range(11, 15);
    const rx = 206 + Math.cos(a) * r, rz = -254 + Math.sin(a) * r * 0.8;
    p.push(rx, W.ground(rx, rz), rz, 0); P.rock(W, { s: rng.range(0.6, 1.4) }); p.pop();
  }
  p.push(196, W.ground(196, -246), -246, 0.4);
  P.postSign(W, 'CASCADA ZEAMĂ\nApa nu e zeamă.', 'forest', 1.5, 0.55);
  p.pop();
  // the grotto beside the falls
  const gx = 213.2, gz = -266.4, gy = W.ground(gx, gz);
  p.push(gx, gy, gz, 0);
  p.box('rock', 3.6, 3.2, 1.4, 0, 0, -0.9, { color: 0x6a6660, col: true });
  for (const s of [-1, 1]) p.box('rock', 1.0, 2.8, 1.8, s * 1.4, 0, 0.1, { color: 0x7a756e, col: true });
  p.box('rock', 3.6, 0.8, 1.8, 0, 2.5, 0.1, { color: 0x7a756e });
  p.box('paint', 1.7, 2.4, 0.05, 0, 0, -0.15, { color: 0x050403, cast: false });
  p.pop();
  W.doors.push({ lot: 'grotto', pos: V(gx, gy + 1.0, gz + 0.2), spawn: { x: gx, z: gz + 2.2, yaw: 0 }, yawIn: PI, interior: 'grotto', owner: null, name: 'Grota din Spatele Cascadei' });
}

function radioMastHill(W, cell) {
  const p = W.p;
  const x = 122, z = -112;
  p.push(x, W.groundMin(x, z, 0, 6, 6), z, 0.2);
  P.radioMast(W);
  p.push(RELAY_LOCAL.x, 0, RELAY_LOCAL.z, 0);
  relayCabinet(W, cell);
  // its cables, along to the mast and up it
  p.box('metal', 0.12, 0.12, 1.6, -0.6, 1.62, -0.75, { color: 0x3a3a3a, cast: false });
  p.box('metal', 0.1, 6.0, 0.1, -1.38, 0.0, -1.5, { color: 0x3a3a3a, cast: false });
  p.pop();
  p.pop();
  const hut = p.world(0, 0, 0, V(0, 0, 0));
  void hut;
  const hx = x + Math.cos(0.2) * 5, hz = z - Math.sin(0.2) * 5;
  const BROADCASTS = [
    '"…Radio Borcan FM. The price of peppers rose again today. The price of onions remained emotionally stable…"',
    '"…and now, a song about a jar. The next song is also about a jar…"',
    '"…weather: rain is coming. Nea Gică\'s knee confirms. The Meteorological Institute does not…"',
    '"…the road to the city will be repaired next year, said the mayor, as he has said since 1994…"',
    '"…a reminder from the Primărie: Form 27/B is available on the notice board. Take one. They are free…"',
  ];
  addActivator(cell, {
    pos: V(hx, W.ground(hx, hz) + 1.4, hz), radius: 1.4, verb: 'Ascultă Radioul', sub: 'Antena Mare — receives one station, with conviction', noOcclusion: true,
    onUse: () => { G.audio?.play('radio'); G.ui.notify(BROADCASTS[Math.floor(Math.random() * BROADCASTS.length)]); },
  });
  cell.addLight(V(x, W.ground(x, z) + 44.4, z), { color: 0xff3020, intensity: 4, distance: 30, on: () => G.sky?.state.night > 0.3 });
}

// The relay cabinet of the Antena Mare, between the mast and the hut: the GSM relay that gave
// the whole valley signal, until its amplifier went to Dr. Ceapă's satellite dish (quests.js:
// antena). A lamp on the door: red, blinking, until the board is back; then green.
const RELAY_LOCAL = { x: 2.4, z: 2.2 };
export const RELAY = { x: 122 + RELAY_LOCAL.x * Math.cos(0.2) + (RELAY_LOCAL.z + 0.9) * Math.sin(0.2), z: -112 - RELAY_LOCAL.x * Math.sin(0.2) + (RELAY_LOCAL.z + 0.9) * Math.cos(0.2) };
export function relayCabinet(W, cell = null) {
  const p = W.p;
  P.groundedPost(W, 'concrete', 1.0, 0.6, 0, 0, 0.25, { color: 0xb0aca2 });
  p.box('metalPlate', 0.86, 1.55, 0.48, 0, 0.25, 0, { color: 0x9aa0a2 });
  { const c = p.world(0, 0, 0); W.cell.col.addCircle(c.x, c.z, 0.5, c.y - 0.3, c.y + 1.85); }
  p.box('metal', 0.9, 0.05, 0.52, 0, 1.8, 0, { color: 0x7a8082, cast: false });
  p.box('metal', 0.012, 1.48, 0.01, 0, 0.28, 0.245, { color: 0x5a6062, cast: false });
  for (let i = 0; i < 6; i++) p.box('metal', 0.3, 0.012, 0.01, 0.2, 0.5 + i * 0.05, 0.246, { color: 0x6a7072, cast: false });    // the vents
  signAt(W, 'ZACUSCAFON\nRELEU GSM 900\nANTENA MARE', 'white', 0.5, 0.26, -0.18, 1.45, 0.245, { px: 36, back: false });
  signAt(W, '⚡ PERICOL', 'danger', 0.24, 0.12, -0.18, 1.08, 0.245, { px: 36, back: false });
  if (!cell) return;
  // the lamp: its own little mesh, so it can blink and turn green
  const lp = p.world(0.25, 1.55, 0.255, new THREE.Vector3());
  const mat = new THREE.MeshBasicMaterial({ color: 0xff3020 });
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 6), mat);
  lamp.position.copy(lp);
  cell.group.add(lamp);
  cell.updaters.push({ update() { const ok = !!G.flags.antenaFixed; mat.color.setHex(ok ? 0x30ff50 : Math.sin(G.time * 5) > 0 ? 0xff3020 : 0x3a0a08); } });
  addActivator(cell, {
    pos: p.world(0, 1.0, 0.45, new THREE.Vector3()), radius: 0.6,
    verb: () => (G.flags.antenaFixed ? 'Examinează Releul' : 'Deschide Dulapul'), sub: 'Releul GSM al Antenei Mari',
    onUse: () => useRelay(),
  });
}
function useRelay() {
  const Q = G.quests, ui = G.ui;
  if (G.flags.antenaFixed) { ui.notify('The lamp on the door is green and steady; inside, a fan hums. Five bars, from the bridge to Borcanu de Sus.'); return; }
  if (Q.stage('antena') === 40 && G.inventory.has('amplificatorAntena')) {
    G.inventory.remove('amplificatorAntena', 1);
    G.audio?.play('unlock');
    G.audio?.play('radio', 0.5);
    ui.notify('You slide the board into the slot marked AMPLIFICATOR and tighten the four screws. A relay clicks, a fan starts, the red lamp blinks once more and turns green. In your pocket the telephone finds the network, bar by bar: the whole valley has signal again.');
    Q.complete('antena');
    return;
  }
  if (!Q.isActive('antena') && !Q.isDone('antena')) Q.start('antena');
  if (Q.stage('antena') < 20) {
    Q.setStage('antena', 20);
    G.audio?.play('unlock');
    ui.notify('The relay cabinet stands half open. There is power (a red lamp blinks on the door), the cables are all there, and the slot marked AMPLIFICATOR is empty: four screw holes, no board. In the dust in front of it, footprints — and one dry onion skin.');
    return;
  }
  ui.notify('The slot marked AMPLIFICATOR is still empty. The onion skin is still there, as evidence.');
}

function landslide(W, cell) {
  const p = W.p;
  const rng = new RNG(1994);
  const cx = -180, cz = -230;
  for (let i = 0; i < 26; i++) {
    const a = rng.range(0, PI * 2), r = rng.range(0, 7);
    const x = cx + Math.cos(a) * r - 2, z = cz + Math.sin(a) * r;
    p.push(x, W.ground(x, z) - 0.3, z, rng.next() * 6); P.rock(W, { s: rng.range(0.7, 2.0), color: 0xd8ccb8 }); p.pop();
  }
  p.push(-171, W.ground(-171, -228), -228, PI / 2 + 0.1);
  for (const s of [-1, 1]) p.box('metal', 0.08, 1.1, 0.08, s * 1.6, 0, 0, { color: 0x8a8a8a });
  p.box('paint', 3.4, 0.25, 0.06, 0, 0.9, 0, { color: 0xffffff, tm: 1 });
  signAt(W, 'DRUM ÎNCHIS\nALUNECARE DE TEREN — 1994', 'danger', 2.2, 0.7, 0, 1.75, 0.05, { px: 48 });
  p.pop();
  W.cell.col.addBox(-172, W.ground(-171, -228), -230, -170, W.ground(-171, -228) + 1.4, -226);
  p.push(-169.5, W.ground(-169.5, -233), -233, PI / 2);
  P.postSign(W, '↑ BORCANU DE SUS 3 KM\n(TEORETIC)', 'blue', 1.6, 0.55);
  p.pop();
  p.push(-169, W.ground(-169, -223.5), -223.5, PI / 2 - 0.3);
  P.postSign(W, 'NU URCAȚI.\n— Primăria', 'handRed', 1.2, 0.45);
  p.pop();
}

function mushrooms(cell) {
  const rng = new RNG(31337);
  let n = 0;
  for (let i = 0; i < 400 && n < 46; i++) {
    const x = rng.range(-270, 270), z = rng.range(-290, -140);
    if (boundaryDist(x, z) > -10 || nearRoad(x, z, 1) || inClearing(x, z, -6)) continue;
    const y = G.terrain.getHeight(x, z);
    if (y > 38) continue;
    const red = rng.chance(0.3);
    spawnItem(cell, red ? 'mushroomRed' : 'mushroom', x, y + 0.02, z, { uid: `forest:mush:${i}`, owner: 'free' });
    n++;
  }
}

// ---------------------------------------------------------------- the grotto (an interior)
function registerGrotto() {
  G.cells.register(mkCell('grotto', 'Grota din Spatele Cascadei', { owner: null, env: { ambient: 0x8aaab8, ground: 0x24343a, intensity: 1.2, fog: 0x0a1418, fogDensity: 0.04 }, surface: 'stone', ambience: 'cave', ceil: 3.2 }, (W, cell) => {
    room(W, { x0: -3, z0: -6, x1: 3, z1: 2, h: 3.2, floor: 'rock', floorColor: 0x8a8a84, wall: 'rock', wallColor: 0x8a8a84, ceil: 'rock', ceilColor: 0x6a6a64, skirting: false });
    exitDoor(W, cell, 0, 2.1, PI, 'Cascada Zeamă');
    const p = W.p;
    // glowing mushrooms, wet stone, a stone bench and a chest left by somebody patient
    for (let i = 0; i < 9; i++) p.sphere('neon', 0.08, -2.6 + (i % 3) * 0.2, 0.08, -5.5 + Math.floor(i / 3) * 0.25, { color: 0x6affc0, cast: false });
    p.box('rock', 2.2, 0.45, 0.6, 0, 0, -5.2, { color: 0x7a7a74, col: true });
    p.box('wood', 1.0, 0.6, 0.55, 1.6, 0, -4.9, { color: 0x6a4a2a, col: true });
    cell.addLight(V(-2.4, 0.6, -5.2), { color: 0x6affc0, intensity: 3, distance: 7, flicker: 0.1 });
    cell.addLight(V(0, 2.4, 0.5), { color: 0xc0e0ff, intensity: 2, distance: 8 });
    addContainer(cell, { id: 'grotto:chest', name: 'Old Chest', ro: 'Lada Veche', pos: V(1.6, 0.4, -4.9), radius: 0.55, owner: null, contents: [['zacusca1997', 1], ['goldCoin', 3], ['bookRecipeBefore', 1], ['jarHoney', 1]] });
    p.box('rock', 0.8, 0.7, 0.8, -1.8, 0, -1.2, { color: 0x6a6a64, col: true });
    cell.onEnter = () => G.achieve('waterfall');
  }));
}

export function buildForest(W, veg) {
  const cell = W.cell;
  plantForest(W, veg);
  ocolSilvic(W, cell);
  fallenTree(W);
  hermitCamp(W, cell);
  lostBus(W, cell);
  shrine(W, cell);
  waterfall(W, cell);
  radioMastHill(W, cell);
  landslide(W, cell);
  mushrooms(cell);
  registerGrotto();
}
