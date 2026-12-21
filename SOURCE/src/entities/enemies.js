// Things that bite: wolves in the forest, jar bandits at the Onion Cave and
// mutant vegetables at the old factory. (The geese, which also bite, live in
// the yards of the village and have a module of their own: geese.js.)
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { buildNPC, animateNPC } from './npcModel.js';
import { addContainer } from '../systems/interaction.js';
import { getTexture } from '../engine/textures.js';

const MATS = new Map();
function mat(color, emissive = 0) {
  const k = color + ':' + emissive;
  if (!MATS.has(k)) MATS.set(k, new THREE.MeshLambertMaterial({ color, emissive }));
  return MATS.get(k);
}
function box(w, h, d, color, x = 0, y = 0, z = 0, parent = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color));
  m.position.set(x, y, z);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}
function ball(r, color, x = 0, y = 0, z = 0, parent = null, sx = 1, sy = 1, sz = 1, emissive = 0) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), mat(color, emissive));
  m.position.set(x, y, z);
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  if (parent) parent.add(m);
  return m;
}

// ---------------------------------------------------------------- models (face +z)
// (o: the rabid dogs of the night, systems/night.js: o.eyes, o.eyeGlow, o.foam, o.muzzle, o.patch)
export function wolfModel(color = 0x6a6660, o = {}) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.62; root.add(body);
  box(0.42, 0.42, 1.05, color, 0, 0, 0, body);
  box(0.46, 0.46, 0.45, color, 0, 0.04, 0.32, body);                // shoulders
  if (o.patch) { box(0.43, 0.2, 0.3, o.patch, 0, 0.12, -0.22, body); box(0.47, 0.18, 0.2, o.patch, 0, 0.16, 0.36, body); }
  const head = new THREE.Group(); head.position.set(0, 0.2, 0.62); body.add(head);
  box(0.3, 0.28, 0.32, color, 0, 0, 0, head);
  box(0.16, 0.14, 0.26, o.muzzle ?? 0x4a4640, 0, -0.05, 0.25, head);          // muzzle
  box(0.07, 0.12, 0.05, color, -0.1, 0.19, -0.04, head); box(0.07, 0.12, 0.05, color, 0.1, 0.19, -0.04, head);
  ball(0.03, o.eyes ?? 0xffd040, -0.08, 0.04, 0.16, head, 1, 1, 1, o.eyeGlow ?? 0x806010); ball(0.03, o.eyes ?? 0xffd040, 0.08, 0.04, 0.16, head, 1, 1, 1, o.eyeGlow ?? 0x806010);
  if (o.foam) {
    // froth at the corners of the mouth, and dripping from the jaw
    for (const [x, y, z, r] of [[-0.085, -0.09, 0.3, 0.035], [0.085, -0.09, 0.3, 0.035], [0, -0.13, 0.33, 0.03], [-0.05, -0.14, 0.24, 0.025], [0.06, -0.15, 0.27, 0.022]]) ball(r, 0xf4f4ee, x, y, z, head, 1, 0.8, 1, 0x303030);
    box(0.015, 0.08, 0.015, 0xecece4, 0.03, -0.2, 0.3, head);
  }
  const tail = box(0.1, 0.1, 0.45, color, 0, 0.12, -0.7, body); tail.rotation.x = 0.6;
  const legs = [];
  for (const [x, z] of [[-0.15, 0.36], [0.15, 0.36], [-0.15, -0.38], [0.15, -0.38]]) {
    const g = new THREE.Group(); g.position.set(x, -0.12, z); body.add(g);
    box(0.11, 0.55, 0.11, color, 0, -0.27, 0, g);
    legs.push(g);
  }
  return { root, body, head, legs, tail, height: 0.9 };
}

function gooseModel() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.34; root.add(body);
  ball(0.22, 0xf4f2ea, 0, 0, 0, body, 1, 0.85, 1.4);
  const neck = new THREE.Group(); neck.position.set(0, 0.12, 0.22); body.add(neck);
  box(0.08, 0.38, 0.08, 0xf4f2ea, 0, 0.19, 0, neck);
  const head = new THREE.Group(); head.position.set(0, 0.4, 0.02); neck.add(head);
  ball(0.08, 0xf4f2ea, 0, 0, 0, head);
  box(0.06, 0.05, 0.14, 0xe89020, 0, -0.01, 0.1, head);
  ball(0.015, 0x101010, -0.05, 0.03, 0.04, head); ball(0.015, 0x101010, 0.05, 0.03, 0.04, head);
  const legs = [];
  for (const x of [-0.07, 0.07]) { const g = new THREE.Group(); g.position.set(x, -0.15, 0); body.add(g); box(0.03, 0.2, 0.03, 0xe89020, 0, -0.1, 0, g); legs.push(g); }
  const wings = [];
  for (const s of [-1, 1]) { const w = box(0.04, 0.16, 0.36, 0xe4e2da, s * 0.2, 0.02, -0.02, body); wings.push(w); }
  return { root, body, head: neck, legs, wings, height: 0.75 };
}

// The mutant face: slanted eyes glowing green with red slit pupils, angry
// brows, a wide grin full of sharp green teeth that glow too. Built at the
// front of the body; `z` is where the skin is at eye height, `zm` at the mouth.
const EVIL = {
  eye: new THREE.MeshLambertMaterial({ color: 0x5aff3a, emissive: 0x3ae020 }),
  pupil: new THREE.MeshLambertMaterial({ color: 0xff2a10, emissive: 0xe01806 }),
  tooth: new THREE.MeshLambertMaterial({ color: 0x9aff60, emissive: 0x52d028 }),
  maw: new THREE.MeshLambertMaterial({ color: 0x140404 }),
  brow: new THREE.MeshLambertMaterial({ color: 0x0c0c0c }),
};
const EVIL_GEO = { ball: new THREE.IcosahedronGeometry(1, 1), fang: new THREE.ConeGeometry(1, 1, 4), box: new THREE.BoxGeometry(1, 1, 1) };
let glowMats = null;
function evilGlow(color, opacity) {
  if (!glowMats) glowMats = new Map();
  const k = color + ':' + opacity;
  if (!glowMats.has(k)) {
    let map = null;
    try { map = getTexture('glow'); } catch (_) { map = null; }
    glowMats.set(k, new THREE.SpriteMaterial({ map, color, transparent: true, opacity, blending: THREE.AdditiveBlending, depthWrite: false, fog: true }));
  }
  return glowMats.get(k);
}
function part(geo, mat, x, y, z, sx, sy, sz, parent, rz = 0) {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z); m.scale.set(sx, sy, sz); m.rotation.z = rz;
  m.castShadow = false;
  parent.add(m);
  return m;
}
function evilFace(body, z, zm, ey = 0.62, my = 0.38) {
  const face = new THREE.Group(); face.name = 'face'; body.add(face);
  for (const s of [-1, 1]) {
    // the eye: an almond, the inner corner lower
    const eye = part(EVIL_GEO.ball, EVIL.eye, s * 0.135, ey, z - 0.005, 0.1, 0.052, 0.045, face, s * 0.36);
    part(EVIL_GEO.ball, EVIL.pupil, 0, 0, 0.82, 0.17, 0.85, 0.4, eye);                       // the slit, in eye units
    part(EVIL_GEO.box, EVIL.brow, s * 0.13, ey + 0.085, z + 0.02, 0.17, 0.035, 0.035, face, s * 0.45);
    const halo = new THREE.Sprite(evilGlow(0x6aff40, 0.55)); halo.position.set(s * 0.135, ey, z + 0.06); halo.scale.set(0.3, 0.22, 1); face.add(halo);
    const dot = new THREE.Sprite(evilGlow(0xff3010, 0.6)); dot.position.set(s * 0.135, ey, z + 0.07); dot.scale.set(0.08, 0.1, 1); face.add(dot);
  }
  // the grin: a dark slot, its corners turned up
  part(EVIL_GEO.box, EVIL.maw, 0, my, zm, 0.2, 0.1, 0.04, face);
  for (const s of [-1, 1]) part(EVIL_GEO.box, EVIL.maw, s * 0.13, my + 0.03, zm - 0.008, 0.09, 0.07, 0.04, face, s * 0.55);
  // teeth: sharp, green, glowing; points down from above, up from below
  for (let i = 0; i < 7; i++) {
    const x = -0.12 + i * 0.04, lift = Math.max(0, Math.abs(x) - 0.08) * 0.75;
    const t = part(EVIL_GEO.fang, EVIL.tooth, x, my + 0.03 + lift, zm + 0.024, 0.016, 0.058, 0.012, face);
    t.rotation.x = Math.PI;
  }
  for (let i = 0; i < 6; i++) {
    const x = -0.1 + i * 0.04, lift = Math.max(0, Math.abs(x) - 0.08) * 0.75;
    part(EVIL_GEO.fang, EVIL.tooth, x, my - 0.03 + lift, zm + 0.024, 0.015, 0.05, 0.012, face);
  }
  const grin = new THREE.Sprite(evilGlow(0x6aff40, 0.4)); grin.position.set(0, my + 0.01, zm + 0.05); grin.scale.set(0.42, 0.16, 1); face.add(grin);
  return face;
}

// The tomatoes (Mădălina Iuga's, and every mutant tomato since): no green glow. Eyes the yellow of
// jaundice, without pupils; black teeth in a dark red grin; gold chains round the shoulders they
// do not have; rotten spots; and a smell you can see (systems/battle.js makes the smell).
const TOMF = {
  eye: new THREE.MeshLambertMaterial({ color: 0xd8c434, emissive: 0x4a3e06 }),
  tooth: new THREE.MeshLambertMaterial({ color: 0x0a0907 }),
  maw: new THREE.MeshLambertMaterial({ color: 0x5c0c08 }),
  gold: new THREE.MeshLambertMaterial({ color: 0xe8c040, emissive: 0x4a3000 }),
  rot: new THREE.MeshLambertMaterial({ color: 0x4a2a10 }),
};
const LINK = new THREE.TorusGeometry(0.032, 0.011, 4, 8);
function tomatoFace(body, z, zm, ey, my) {
  const face = new THREE.Group(); face.name = 'face'; body.add(face);
  for (const s of [-1, 1]) {
    part(EVIL_GEO.ball, TOMF.eye, s * 0.13, ey, z - 0.004, 0.105, 0.062, 0.05, face, s * 0.28);   // an almond, all yellow
    part(EVIL_GEO.box, EVIL.brow, s * 0.13, ey + 0.082, z + 0.02, 0.17, 0.032, 0.035, face, s * 0.5);
    const halo = new THREE.Sprite(evilGlow(0xd8c030, 0.22)); halo.position.set(s * 0.13, ey, z + 0.06); halo.scale.set(0.2, 0.14, 1); face.add(halo);
  }
  // the grin: wide, the inside dark red, the teeth black
  part(EVIL_GEO.box, TOMF.maw, 0, my, zm, 0.25, 0.11, 0.04, face);
  for (const s of [-1, 1]) part(EVIL_GEO.box, TOMF.maw, s * 0.155, my + 0.035, zm - 0.008, 0.1, 0.075, 0.04, face, s * 0.55);
  for (let i = 0; i < 8; i++) {
    const x = -0.14 + i * 0.04, lift = Math.max(0, Math.abs(x) - 0.09) * 0.75;
    const t = part(EVIL_GEO.fang, TOMF.tooth, x, my + 0.035 + lift, zm + 0.024, 0.017, 0.06, 0.013, face);
    t.rotation.x = Math.PI;
  }
  for (let i = 0; i < 7; i++) {
    const x = -0.12 + i * 0.04, lift = Math.max(0, Math.abs(x) - 0.09) * 0.75;
    part(EVIL_GEO.fang, TOMF.tooth, x, my - 0.035 + lift, zm + 0.024, 0.016, 0.05, 0.013, face);
  }
  return face;
}
// a gold chain round a body shaped like an ellipsoid (centre cy, radius r, squashed sy), lying
// higher at the back and hanging low at the front, where the medallion is
function goldChain(body, cy, r, sy, yBack, yFront, links = 18) {
  const rAt = (y) => r * Math.sqrt(Math.max(0.05, 1 - ((y - cy) / (r * sy)) ** 2)) + 0.022;
  for (let i = 0; i < links; i++) {
    const a = (i / links) * Math.PI * 2, front = (Math.cos(a) + 1) / 2;
    const y = yBack + (yFront - yBack) * front * front, rr = rAt(y);
    const m = new THREE.Mesh(LINK, TOMF.gold);
    m.position.set(Math.sin(a) * rr, y, Math.cos(a) * rr);
    m.rotation.set(i % 2 ? 0 : Math.PI / 2, a, 0);
    body.add(m);
  }
  const med = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.018, 10), TOMF.gold);
  med.rotation.x = Math.PI / 2;
  med.position.set(0, yFront - 0.07, rAt(yFront - 0.07) + 0.012);
  body.add(med);
}

export function mutantModel(kind) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.5; root.add(body);
  if (kind === 'pepper') {
    ball(0.42, 0xc8261a, 0, 0.45, 0, body, 1, 1.35, 1, 0x200400);
    box(0.08, 0.25, 0.08, 0x2a6a1a, 0, 1.08, 0, body);
    evilFace(body, 0.4, 0.405);
  } else if (kind === 'tomato') {
    ball(0.38, 0xb8281a, 0, 0.42, 0, body, 1, 0.9, 1, 0x1c0402);
    for (const [x, y, z, r] of [[0.22, 0.5, -0.24, 0.07], [-0.27, 0.32, -0.18, 0.06], [0.3, 0.26, 0.12, 0.05], [-0.12, 0.62, -0.28, 0.05]]) {
      const sp = new THREE.Mesh(EVIL_GEO.ball, TOMF.rot); sp.position.set(x, y, z); sp.scale.set(r, r * 0.5, r); sp.lookAt(0, 0.42, 0); body.add(sp);
    }
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const leaf = box(0.07, 0.025, 0.2, 0x4a5a1a, Math.sin(a) * 0.1, 0.76, Math.cos(a) * 0.1, body);
      leaf.rotation.y = a; leaf.rotation.x = 0.55;
    }
    box(0.05, 0.12, 0.05, 0x3a4a1a, 0, 0.8, 0, body);
    tomatoFace(body, 0.345, 0.37, 0.55, 0.36);
    goldChain(body, 0.42, 0.38, 0.9, 0.66, 0.44);
    goldChain(body, 0.42, 0.38, 0.9, 0.6, 0.32, 22);
    // two short arms of vine, fists up: they dance when they charge
    const arms = [];
    for (const s of [-1, 1]) {
      const g = new THREE.Group(); g.position.set(s * 0.36, 0.48, 0.02); body.add(g);
      const vine = box(0.06, 0.32, 0.06, 0x3a5a1a, 0, 0.12, 0, g); vine.rotation.z = -s * 0.3;
      ball(0.05, 0x3a5a1a, -s * 0.05, 0.28, 0, g);
      arms.push(g);
    }
    const legs = [];
    for (const x of [-0.16, 0.16]) { const g = new THREE.Group(); g.position.set(x, 0, 0); body.add(g); box(0.08, 0.5, 0.08, 0x3a5a1a, 0, -0.25, 0, g); legs.push(g); }
    return { root, body, head: body, legs, arms, height: 1.3, tomato: true };
  } else {
    ball(0.4, 0x3a1a4a, 0, 0.45, 0, body, 0.95, 1.5, 0.95, 0x0a0410);
    ball(0.2, 0x2a6a1a, 0, 1.08, 0, body, 1.2, 0.5, 1.2);
    evilFace(body, 0.364, 0.365);
  }
  const legs = [];
  for (const x of [-0.16, 0.16]) { const g = new THREE.Group(); g.position.set(x, 0, 0); body.add(g); box(0.08, 0.5, 0.08, 0x3a7a2a, 0, -0.25, 0, g); legs.push(g); }
  return { root, body, head: body, legs, height: 1.3 };
}

// The Pumpkin King: a pumpkin the size of a wardrobe, crowned, caped, with the
// face of his subjects twice as large, two vines for arms and the Golden Ladle.
function pumpkinKingModel() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.62; root.add(body);
  const C = 0xe0761a, cy = 0.85;
  ball(0.82, C, 0, cy, 0, body, 1.12, 0.8, 1.0, 0x2a1000);
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rib = ball(0.5, i % 2 ? 0xd06a14 : 0xe8841e, Math.sin(a) * 0.48, cy, Math.cos(a) * 0.42, body, 0.62, 1.22, 0.62, 0x200c00);
    rib.rotation.y = a;
  }
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.11, 0.3, 6), mat(0x4a5a1a)); stem.position.set(0, cy + 0.72, 0); stem.rotation.z = 0.25; body.add(stem);
  // the crown
  const gold = new THREE.MeshLambertMaterial({ color: 0xe8c040, emissive: 0x5a3a00 });
  const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.44, 0.2, 10, 1, true), gold); ring.position.set(0, cy + 0.66, 0); body.add(ring);
  ring.material.side = THREE.DoubleSide;
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    const spike = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.24, 4), gold); spike.position.set(Math.sin(a) * 0.41, cy + 0.88, Math.cos(a) * 0.41); body.add(spike);
    const gem = new THREE.Mesh(new THREE.IcosahedronGeometry(0.04, 0), new THREE.MeshLambertMaterial({ color: 0xd01a2a, emissive: 0x500008 })); gem.position.set(Math.sin(a) * 0.43, cy + 0.72, Math.cos(a) * 0.43); body.add(gem);
  }
  // the face of his subjects, twice as large
  const fg = new THREE.Group(); fg.scale.setScalar(2.0); fg.position.set(0, cy + 0.14 - 1.24, 0.12); body.add(fg);
  evilFace(fg, 0.36, 0.33);
  // a cape, red, from the back of the crown down to the floor
  const cape = box(1.5, 1.7, 0.06, 0x7a1018, 0, cy - 0.3, -0.86, body); cape.rotation.x = 0.12;
  // arms of vine, and the Golden Ladle
  const arms = [];
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); g.position.set(s * 0.9, cy + 0.05, 0.1); body.add(g);
    const vine = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.09, 0.9, 6), mat(0x3a7a2a)); vine.position.set(s * 0.25, -0.3, 0.15); vine.rotation.z = s * 0.7; g.add(vine);
    arms.push(g);
  }
  const ladle = new THREE.Group(); ladle.position.set(0.55, -0.62, 0.38); arms[1].add(ladle);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 1.4, 6), gold); handle.position.y = 0.45; ladle.add(handle);
  const bowl = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), gold); bowl.position.y = 1.2; bowl.rotation.x = Math.PI; ladle.add(bowl);
  bowl.material.side = THREE.DoubleSide;
  const legs = [];
  for (const x of [-0.34, 0.34]) { const g = new THREE.Group(); g.position.set(x, 0.12, 0); body.add(g); box(0.16, 0.7, 0.16, 0x3a7a2a, 0, -0.35, 0, g); legs.push(g); }
  return { root, body, head: body, legs, arms, height: 2.5, baseY: 0.62, bob: 0.4 };
}

const BANDIT_LOOKS = [
  { sex: 'm', skin: 0xd8a688, hair: 0x2a1a10, hairStyle: 'short', balaclava: true, hat: 'wool', hatColor: 0x1a1a1a, top: { kind: 'tracksuit', color: 0x2a2a2a, sleeves: 0x6a1a1a }, legs: { kind: 'tracksuit', color: 0x1a1a1a }, shoes: 'shoes', prop: 'club' },
  { sex: 'm', skin: 0xc89a7a, hair: 0x1a1a1a, hairStyle: 'short', balaclava: true, top: { kind: 'jacket', color: 0x3a4a2a, color2: 0x2a2a2a }, legs: { color: 0x2a2a20 }, shoes: 'rubber', prop: 'knife' },
  { sex: 'm', skin: 0xe2b496, hair: 0x5a3a1a, hairStyle: 'wild', moustache: 'big', brows: 'angry', hat: 'capBack', hatColor: 0x6a1a1a, top: { kind: 'tracksuit', color: 0x1a2a6a, sleeves: 0xffffff }, legs: { kind: 'tracksuit', color: 0x1a2a6a }, shoes: 'shoes', shoeColor: 0xe8e8e8, prop: 'club' },
];
const CHIEF_LOOK = { sex: 'm', skin: 0xd8a688, hair: 0x1a1a1a, hairStyle: 'short', moustache: 'walrus', brows: 'angry', nose: 'big', hat: 'caciula', top: { kind: 'coat', color: 0x4a3a2a, color2: 0x8a7a6a }, legs: { color: 0x2a2a2a }, shoes: 'rubber', body: 'fat', belly: true, prop: 'club', scale: 1.1 };

// ---------------------------------------------------------------- types
export const TYPES = {
  wolf: { name: 'Lup', hp: 40, dmg: 8, speed: 6.0, walk: 1.6, aggro: 22, reach: 1.7, cd: 1.3, flee: 0.22, loot: [['wolfPelt', 1]], respawnDays: 3, kind: 'wolf', sound: 'howl' },
  goose: { name: 'Gâscă', hp: 15, dmg: 3, speed: 4.4, walk: 0.9, aggro: 8, reach: 1.1, cd: 0.9, loot: [['gooseFeather', 2]], respawnDays: 2, kind: 'goose', sound: 'honk' },
  bandit: { name: 'Bandit', hp: 55, dmg: 9, speed: 4.3, walk: 1.3, aggro: 15, reach: 1.9, cd: 1.6, loot: [['moneyPile', 1], ['cigarettes', 1], ['club', 1]], respawnDays: 0, kind: 'bandit', human: true },
  chief: { name: 'Șeful Bandei', hp: 120, dmg: 14, speed: 3.9, walk: 1.2, aggro: 14, reach: 2.0, cd: 1.8, loot: [['banditKey', 1], ['moneyPile', 2], ['tuica', 1]], respawnDays: 0, kind: 'bandit', human: true, boss: 'banditChief' },
  mutantPepper: { name: 'Ardei Mutant', hp: 32, dmg: 7, speed: 3.0, walk: 0.7, aggro: 11, reach: 1.5, cd: 1.4, loot: [['mutantSeed', 1], ['pepperRed', 1]], respawnDays: 2, kind: 'mutant' },
  mutantEggplant: { name: 'Vânătă Mutantă', hp: 42, dmg: 8, speed: 2.6, walk: 0.6, aggro: 11, reach: 1.5, cd: 1.6, loot: [['mutantSeed', 1], ['eggplant', 1]], respawnDays: 2, kind: 'mutant' },
  mutantTomato: { name: 'Roșie Mutantă', hp: 24, dmg: 5, speed: 3.7, walk: 0.9, aggro: 12, reach: 1.3, cd: 1.0, loot: [['mutantSeed', 1], ['tomato', 1]], respawnDays: 2, kind: 'mutant' },
  pumpkinKing: { name: 'Regele Dovleac', hp: 280, dmg: 17, speed: 2.5, walk: 0.6, aggro: 15, reach: 2.4, cd: 1.7, r: 0.95, loot: [['crownPumpkin', 1], ['mutantSeed', 3], ['goldCoin', 2]], respawnDays: 0, kind: 'mutant', boss: 'pumpkinKing' },
};

const BARKS = {
  bandit: ['Hand over the jars!', 'Nice jar. Mine now.', 'Nobody leaves with a jar!', 'Metal lids only!'],
  chief: ['You came for the recipe? It has BEANS in it. You will never understand.', 'I am the Chief. Of jars.'],
  pumpkinKing: ['Who opens MY reserve? Eighteen million jars, and every one of them is MINE!', 'Kneel before the Pumpkin King! Or at least stop moving!', 'Since 1989 I have reigned here. The Plan made me. The sludge crowned me.'],
};

const _v = new THREE.Vector3();

export class Enemy {
  constructor(id, type, cellId, x, z, o = {}) {
    this.id = id;
    this.type = type;
    this.T = TYPES[type];
    this.cellId = cellId;
    this.home = new THREE.Vector3(x, 0, z);
    this.homeR = o.homeR ?? 6;
    this.pos = new THREE.Vector3(x, 0, z);
    this.yaw = o.yaw ?? Math.random() * 6;
    this.hp = this.T.hp;
    this.dead = false;
    this.aggro = false;
    this.cd = 0;
    this.windup = 0;
    this.stun = 0;
    this.fleeT = 0;
    this.wanderT = Math.random() * 3;
    this.target = null;
    this.deadDay = 0;
    this.anim = { t: Math.random() * 10, walk: 0 };
    this.name = o.name || this.T.name;
    this.court = !!o.court;            // the Pumpkin King's: loyal to whoever wears his crown
    // model (o.model: one built by whoever made this enemy, the rabid dogs of the night)
    if (o.model) this.model = o.model;
    else if (this.T.human) {
      this.npcModel = buildNPC(o.lookDef || (type === 'chief' ? CHIEF_LOOK : BANDIT_LOOKS[o.look ?? 0]));
      this.model = { root: this.npcModel.root, height: this.npcModel.height };
      this.st = { pose: 'stand', walk: 0, t: 0, talk: 0, look: 0 };
    } else if (type === 'wolf') this.model = wolfModel(o.color);
    else if (type === 'goose') this.model = gooseModel();
    else if (type === 'pumpkinKing') this.model = pumpkinKingModel();
    else this.model = mutantModel(type === 'mutantPepper' ? 'pepper' : type === 'mutantTomato' ? 'tomato' : 'eggplant');
    this.root = this.model.root;
    this.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    this.cell = null;
    this.collider = null;
    this.loot = null;
  }

  get cellObj() { return G.cells.get(this.cellId); }

  spawn() {
    const cell = this.cellObj;
    if (!cell) return;
    cell.build();
    this.cell = cell;
    if (!this.root.parent) cell.group.add(this.root);
    this.pos.copy(this.home);
    this.pos.y = cell.col.groundAt(this.pos.x, this.pos.z, 0.3, 200, 400);
    if (!this.collider) this.collider = cell.col.addDynamicCircle(this.pos.x, this.pos.z, this.T.r ?? (this.T.human ? 0.33 : 0.3), this.pos.y, this.pos.y + this.model.height);
    this.sync();
  }

  reset() {
    this.hp = this.T.hp; this.dead = false; this.aggro = false; this.deadDay = 0; this.fleeT = 0; this.stun = 0;
    this.root.rotation.set(0, this.yaw, 0);
    this.removeLoot();
    if (this.cell) this.spawn();
  }

  removeLoot() {
    if (this.loot) { this.cell?.removeInteractable(this.loot); this.loot = null; }
  }

  sync() {
    this.root.position.copy(this.pos);
    if (!this.dead) this.root.rotation.set(0, this.yaw, 0);
    if (this.collider && this.cell) {
      this.collider.on = !this.dead;
      this.cell.col.moveDynamic(this.collider, this.pos.x, this.pos.z, this.pos.y);
    }
  }

  // ---------------------------------------------------------------- combat
  hurt(dmg, from) {
    if (this.dead) return;
    this.hp -= dmg;
    this.aggro = true;
    this.stun = Math.max(this.stun, 0.25);
    G.ui?.setEnemy(this.name, Math.max(0, this.hp / this.T.hp));
    G.audio?.play('hit');
    if (from) { _v.copy(this.pos).sub(from).setY(0).normalize(); this.pos.addScaledVector(_v, this.type === 'goose' ? 0.8 : this.T.boss ? 0.06 : 0.35); }
    if (this.hp <= 0) this.die();
    else if (this.T.flee && this.hp / this.T.hp < this.T.flee) this.fleeT = 6;
  }

  die(silent = false) {
    this.dead = true;
    this.aggro = false;
    if (!silent) {
      this.deadDay = G.clock.day;
      stat('kills');
      if (this.type === 'wolf') stat('wolves');
      events.emit('kill', { kind: this.T.kind, type: this.type, boss: this.T.boss });
      if (this.type === 'goose') G.ui?.notify('The goose has been defeated. Its honour, however, remains intact.');
      if (this.type === 'chief') G.ui?.notify('The Chief falls. Somewhere, a jar is released from captivity.');
    }
    this.root.rotation.set(0, this.yaw, Math.PI / 2);
    this.root.position.y = this.pos.y + 0.15;
    if (this.collider) this.collider.on = false;
    this.makeLoot();
  }

  makeLoot() {
    if (!this.cell) return;
    const self = this;
    const contents = this.T.loot.map(([id, n]) => [id, n]);
    this.loot = addContainer(this.cell, {
      id: 'loot:' + this.id, name: this.name, ro: this.T.human ? 'Cadavrul' : 'Trupul', verb: 'Caută', pos: new THREE.Vector3(this.pos.x, this.pos.y + 0.4, this.pos.z), radius: 0.7, owner: null, contents,
    });
    // a fresh death means fresh loot
    if (!G.flags['looted_' + this.id + '_' + this.deadDay]) { delete G.containers['loot:' + this.id]; G.flags['looted_' + this.id + '_' + this.deadDay] = true; }
    void self;
  }

  // ---------------------------------------------------------------- update
  update(dt) {
    if (!this.cell || this.cell !== G.cells.current) return;
    const P = G.player;
    if (this.dead) {
      // respawn after a few days, out of sight
      if (this.T.respawnDays && G.clock.day - this.deadDay >= this.T.respawnDays && P.pos.distanceTo(this.home) > 60) this.reset();
      return;
    }
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    if (this.stun > 0) { this.stun -= dt; this.anim.walk = 0; this.animate(dt); this.sync(); return; }
    // the King's court does not touch whoever wears his crown (the tomatoes never recognise a crown)
    const loyal = this.court && this.type !== 'mutantTomato' && G.inventory?.equipped?.head === 'crownPumpkin';
    // notice the player
    if (!this.aggro && !P.dead && G.mode === 'play' && !loyal) {
      const r = this.T.aggro * (P.crouching ? 0.55 : 1);
      if (d < r && Math.abs(P.pos.y - this.pos.y) < 6 && !this.cell.col.segmentBlocked(this.pos.x, this.pos.z, P.pos.x, P.pos.z, this.pos.y + 0.8)) {
        this.aggro = true;
        if (this.T.sound) G.audio?.play(this.T.sound);
        const lines = BARKS[this.type === 'chief' ? 'chief' : this.type];
        if (lines && (this.T.human || this.T.boss)) G.ui?.subtitle(this.name, lines[Math.floor(Math.random() * lines.length)], 3.5);
        if (this.type === 'goose') G.ui?.subtitle('Gâscă', 'HONK.', 1.5);
      }
    }
    // give up if dragged too far from home, or the player is gone
    const fromHome = Math.hypot(this.pos.x - this.home.x, this.pos.z - this.home.z);
    if (this.aggro && (fromHome > 48 || P.dead || d > this.T.aggro * 2.6)) { this.aggro = false; this.hp = Math.min(this.T.hp, this.hp + this.T.hp * 0.5); }
    let speed = 0, tx = 0, tz = 0;
    if (this.fleeT > 0) {
      this.fleeT -= dt;
      tx = -dx; tz = -dz; speed = this.T.speed * 0.9;
    } else if (this.aggro) {
      this.cd -= dt;
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          if (d < this.T.reach + 0.35 && !P.dead) P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit');
          this.cd = this.T.cd;
        }
      } else if (d < this.T.reach) {
        if (this.cd <= 0) { this.windup = 0.38; G.audio?.play(this.type === 'goose' ? 'honk' : this.type === 'wolf' ? 'bark' : 'swing'); }
      } else { tx = dx; tz = dz; speed = this.T.speed; }
      this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 8);
    } else {
      // wander around home
      this.wanderT -= dt;
      if (this.wanderT <= 0) {
        this.wanderT = 3 + Math.random() * 5;
        this.target = Math.random() < 0.6 ? new THREE.Vector3(this.home.x + (Math.random() - 0.5) * this.homeR * 2, 0, this.home.z + (Math.random() - 0.5) * this.homeR * 2) : null;
      }
      if (this.target) {
        tx = this.target.x - this.pos.x; tz = this.target.z - this.pos.z;
        if (Math.hypot(tx, tz) < 0.4) this.target = null; else speed = this.T.walk;
      }
    }
    if (speed > 0) {
      const l = Math.hypot(tx, tz) || 1;
      const step = speed * dt;
      const nx = this.pos.x + tx / l * step, nz = this.pos.z + tz / l * step;
      const ny = this.cell.col.groundAt(nx, nz, 0.25, this.pos.y + 0.6, 1.0, this.collider);
      if (ny > this.pos.y - 2 && ny < this.pos.y + 0.7 && !this.cell.col.segmentBlocked(this.pos.x, this.pos.z, nx, nz, this.pos.y + 0.5)) {
        this.pos.x = nx; this.pos.z = nz; this.pos.y = ny;
      } else if (!this.aggro) this.target = null;
      if (!this.aggro || this.fleeT > 0) this.yaw = turn(this.yaw, Math.atan2(tx, tz), dt * 6);
    }
    this.anim.walk = speed;
    this.separate();
    this.animate(dt);
    this.sync();
  }

  // never inside another enemy, a villager, the cart or you (and never pushed into a wall for it)
  separate() {
    if (!this.collider || !this.cell || this.dead) return;
    const col = this.cell.col, p = this.pos, ox = p.x, oz = p.z, r = this.collider.r;
    col.resolve(p, r, (this.model?.height ?? 1.7) * 0.9, 0.45, this.collider, true);
    const P = G.player;
    if (G.cells.current === this.cell && !P.dead && !P.mount) {
      const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz), m = r + 0.34;
      if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); }
    }
    if ((p.x !== ox || p.z !== oz) && col.pointBlocked(p.x, p.z, p.y + 0.5)) { p.x = ox; p.z = oz; }
  }

  animate(dt) {
    const a = this.anim, m = this.model;
    a.t += dt;
    if (this.T.human) {
      const st = this.st;
      st.walk = a.walk > 0 ? a.walk * 0.6 : 0;
      st.pose = this.aggro ? 'arms' : 'stand';
      animateNPC(this.npcModel, st, dt);
      if (this.windup > 0) { const arm = this.npcModel.arms[1]; arm.pivot.rotation.x = -2.4 + (0.38 - this.windup) * 6; }
      return;
    }
    const ph = a.t * (a.walk > 3 ? 14 : 7);
    const sw = a.walk > 0 ? (a.walk > 3 ? 0.7 : 0.35) : 0;
    m.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * sw; });
    if (this.type === 'wolf') {
      m.body.position.y = 0.62 + (a.walk > 3 ? Math.abs(Math.sin(ph)) * 0.06 : 0);
      m.tail.rotation.y = Math.sin(a.t * 3) * 0.3;
      m.head.rotation.x = this.windup > 0 ? 0.4 : 0;
    } else if (this.type === 'goose') {
      m.head.rotation.x = this.aggro ? 0.9 + Math.sin(a.t * 12) * 0.1 : Math.sin(a.t * 1.5) * 0.2;
      m.wings.forEach((w, i) => { w.rotation.z = this.aggro ? (i ? -1 : 1) * (0.6 + Math.sin(a.t * 18) * 0.4) : 0; });
    } else {
      const k = m.bob ?? 1;
      m.body.position.y = (m.baseY ?? 0.5) + Math.abs(Math.sin(a.t * (a.walk > 0 ? 9 : 2) * (k < 1 ? 0.6 : 1))) * (a.walk > 0 ? 0.25 : 0.03) * k;
      m.body.rotation.z = Math.sin(a.t * 4 * (k < 1 ? 0.5 : 1)) * 0.08 * k;
      if (m.arms) {
        const swing = this.windup > 0 ? -1.6 + (0.38 - this.windup) * 6 : Math.sin(a.t * 2) * 0.15;
        m.arms[1].rotation.x = swing;
        m.arms[0].rotation.x = -Math.sin(a.t * 2) * 0.15;
      }
    }
  }

  serialize() { return { id: this.id, dead: this.dead, deadDay: this.deadDay, hp: this.hp }; }
  load(d) {
    if (!d) { this.reset(); return; }
    this.reset();
    if (d.dead) { this.hp = 0; this.deadDay = d.deadDay || 0; this.die(true); }
    else this.hp = d.hp ?? this.T.hp;
  }
}

function turn(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
}

// ---------------------------------------------------------------- who lives where
export function spawnEnemies() {
  const list = [];
  const add = (id, type, cell, x, z, o) => list.push(new Enemy(id, type, cell, x, z, o));
  // wolves: the den in the north-east, and a pair on the east edge of the forest
  add('wolf1', 'wolf', 'exterior', 150, -204, { homeR: 8 });
  add('wolf2', 'wolf', 'exterior', 153, -200, { homeR: 8, color: 0x5a5650 });
  add('wolf3', 'wolf', 'exterior', 147, -208, { homeR: 8, color: 0x7a746a });
  add('wolf4', 'wolf', 'exterior', 228, -182, { homeR: 12 });
  add('wolf5', 'wolf', 'exterior', 232, -176, { homeR: 12, color: 0x5a5650 });
  // (the geese belong to the households of the village now: see geese.js)
  // bandits outside the cave, and inside
  add('bandit1', 'bandit', 'exterior', -124, -258, { look: 0, homeR: 5 });
  add('bandit2', 'bandit', 'exterior', -133, -266, { look: 1, homeR: 5 });
  add('bandit3', 'bandit', 'cave', 0, -12, { look: 2, homeR: 2 });
  add('bandit4', 'bandit', 'cave', -5, -24, { look: 1, homeR: 3 });
  add('bandit5', 'bandit', 'cave', -24, -26, { look: 0, homeR: 2 });
  add('chief', 'chief', 'cave', 3, -30, { homeR: 2, name: 'Șeful Bandei, Gogu' });
  // mutant vegetables around the sludge pond and in the hall
  add('mutant1', 'mutantPepper', 'exterior', 231, 79, { homeR: 7 });
  add('mutant2', 'mutantEggplant', 'exterior', 261, 84, { homeR: 7 });
  add('mutant3', 'mutantPepper', 'exterior', 238, 70, { homeR: 7 });
  // the court of the Pumpkin King, in the Strategic Jar Reserve
  add('vault1', 'mutantPepper', 'factory_vault', -6.2, -11, { homeR: 3, court: true });
  add('vault2', 'mutantTomato', 'factory_vault', 0, -16, { homeR: 4 });
  add('vault3', 'mutantEggplant', 'factory_vault', 6.2, -20, { homeR: 3, court: true });
  add('vault4', 'mutantTomato', 'factory_vault', -6.2, -27, { homeR: 3 });
  add('vault5', 'mutantPepper', 'factory_vault', 0, -33, { homeR: 4, court: true });
  add('vault6', 'mutantEggplant', 'factory_vault', 6.2, -35, { homeR: 3, court: true });
  add('vault7', 'mutantTomato', 'factory_vault', -3, -39, { homeR: 3 });
  add('pumpkinKing', 'pumpkinKing', 'factory_vault', 0, -39.5, { homeR: 4, yaw: 0 });
  add('mutant4', 'mutantPepper', 'factory_hall', 0, -22, { homeR: 3 });
  add('mutant5', 'mutantEggplant', 'factory_hall', 5, -21, { homeR: 3 });
  add('mutant6', 'mutantEggplant', 'factory_hall', -6, -18, { homeR: 4 });
  G.enemies = list;
  // exterior ones exist right away; interior ones when their cell is built
  for (const e of list) if (e.cellId === 'exterior') e.spawn();
  events.on('cell:enter', ({ cell }) => { for (const e of list) if (e.cellId === cell.id && !e.cell) e.spawn(); });
}

export function updateEnemies(dt) {
  for (const e of G.enemies) e.update(dt);
}
