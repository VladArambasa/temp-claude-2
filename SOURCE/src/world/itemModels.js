// Little low-poly models for every item. Built once, cached, cloned on demand.
// Origin is the bottom centre; units are metres (a jar is 17 cm tall).
import * as THREE from 'three';
import { MeshBuilder, Placer } from '../engine/geometry.js';
import { ITEMS } from '../data/items.js';

const cache = new Map();

function torus(r, t, rs = 6, ts = 10, arc = Math.PI * 2) { return new THREE.TorusGeometry(r, t, rs, ts, arc); }
function lathe(profile, seg = 8) { return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg); }

const B = {
  box(p) { p.box('paint', 0.2, 0.2, 0.2, 0, 0, 0, { color: 0x8a6a4a }); },

  jar(p, o = {}) {
    const s = o.s ?? 1;
    p.cyl('glass', 0.075 * s, 0.07 * s, 0.17 * s, 0, 0, 0, { seg: 9, color: 0xdfeee8 });
    p.cyl('paint', 0.069 * s, 0.065 * s, o.fill ?? 0.135 * s, 0, 0.004, 0, { seg: 9, color: o.contents ?? 0xa8401c });
    if (o.lid !== false) p.cyl('paint', 0.068 * s, 0.068 * s, 0.028 * s, 0, 0.168 * s, 0, { seg: 9, color: o.lidColor ?? 0xc8a040 });
    if (o.label !== false) p.box('paint', 0.07 * s, 0.05 * s, 0.006, 0, 0.06 * s, 0.071 * s, { color: o.labelColor ?? 0xf2eedc });
    if (o.ribbon) p.cyl('paint', 0.071 * s, 0.071 * s, 0.012 * s, 0, 0.155 * s, 0, { seg: 9, color: o.ribbon });
  },
  jarOld(p) { B.jar(p, { contents: 0x6e2a16, lidColor: 0x8a5a30, labelColor: 0xd8c8a0 }); },
  jarBeans(p) { B.jar(p, { contents: 0x8a5a3a, labelColor: 0xe8e8e8 }); for (let i = 0; i < 5; i++) p.sphere('paint', 0.012, Math.cos(i * 1.3) * 0.06, 0.03 + i * 0.022, Math.sin(i * 1.3) * 0.06, { color: 0xf0e8d0, sx: 1.4 }); },
  jarSmoked(p) { B.jar(p, { contents: 0x5a1a0e, lidColor: 0x2a2a2a }); },
  jarHoly(p) { B.jar(p, { contents: 0xa83a18, lidColor: 0xe8c860, ribbon: 0x2a4aa0 }); },
  jarGreat(p) { B.jar(p, { s: 1.35, contents: 0xb8441c, lidColor: 0xf0d070, ribbon: 0xc81a1a }); },
  jarCloth(p) { B.jar(p, { lid: false }); p.cyl('paint', 0.087, 0.074, 0.04, 0, 0.15, 0, { seg: 9, color: 0xc83a3a }); p.cyl('paint', 0.0755, 0.0755, 0.012, 0, 0.142, 0, { seg: 9, color: 0xf0e8d8 }); p.box('paint', 0.03, 0.03, 0.03, 0.06, 0.15, 0.05, { color: 0xc83a3a }); },
  jarEmpty(p) { B.jar(p, { fill: 0.0001, contents: 0xdfeee8, label: false, lidColor: 0xb8b8b0 }); },
  jarPickles(p) {
    p.cyl('glass', 0.095, 0.09, 0.24, 0, 0, 0, { seg: 9, color: 0xdfeee8 });
    p.cyl('paint', 0.088, 0.085, 0.2, 0, 0.004, 0, { seg: 9, color: 0x9aa860 });
    for (let i = 0; i < 4; i++) p.cyl('paint', 0.02, 0.02, 0.17, Math.cos(i * 1.6) * 0.045, 0.02, Math.sin(i * 1.6) * 0.045, { seg: 5, color: 0x4a6a2a });
    p.cyl('paint', 0.085, 0.085, 0.03, 0, 0.24, 0, { seg: 9, color: 0xc8a040 });
  },
  jarStrategic(p) { B.jar(p, { contents: 0x8a2a12, lidColor: 0xb02018, labelColor: 0xe8e0c0, ribbon: 0xb02018 }); },
  // garlic zacuscă: a head of garlic tied on the lid with string
  jarGarlic(p) {
    B.jar(p, { contents: 0xa8481e, lidColor: 0xe8e2d0, labelColor: 0xf4f0e0, ribbon: 0x6a8a3a });
    p.sphere('paint', 0.03, 0, 0.215, 0, { color: 0xf2ece0, detail: 1, sy: 0.85 });
    p.cone('paint', 0.012, 0.035, 0, 0.24, 0, { seg: 5, color: 0xe4dccb });
  },
  // the ballistic jar of 1987: thick glass, a welded steel lid, in a net bag of army string with a loop to swing it by
  jarBallistic(p) {
    p.cyl('glass', 0.092, 0.088, 0.2, 0, 0, 0, { seg: 10, color: 0xc8dcd0 });
    p.cyl('paint', 0.078, 0.075, 0.16, 0, 0.012, 0, { seg: 10, color: 0x8a2a12 });
    p.cyl('metal', 0.086, 0.086, 0.035, 0, 0.198, 0, { seg: 10, color: 0x4a5a42 });
    p.cyl('metal', 0.07, 0.07, 0.012, 0, 0.233, 0, { seg: 10, color: 0x3a4a34 });
    p.box('paint', 0.08, 0.06, 0.006, 0, 0.08, 0.091, { color: 0xd8d0a8 });
    p.box('paint', 0.03, 0.03, 0.007, 0, 0.08, 0.092, { color: 0xb02018 });
    for (let i = 0; i < 6; i++) { const a = (i / 6) * Math.PI * 2; p.box('cloth', 0.006, 0.26, 0.006, Math.cos(a) * 0.095, 0, Math.sin(a) * 0.095, { color: 0x5a5a3a, cast: false }); }
    for (const y of [0.06, 0.14]) p.geo('cloth', torus(0.095, 0.004, 3, 12), 0, y, 0, { rx: Math.PI / 2, color: 0x5a5a3a });
    p.cyl('cloth', 0.006, 0.006, 0.16, 0, 0.24, 0, { seg: 4, color: 0x5a5a3a });
    p.geo('cloth', torus(0.035, 0.006, 3, 10), 0, 0.43, 0, { color: 0x5a5a3a });
  },
  // Mărsia's lead duct: grey pipe, the hand end bent and wrapped in black inner tube
  leadPipe(p) {
    p.cylC('metal', 0.022, 0.022, 0.62, 0, 0.022, 0.08, { rx: Math.PI / 2, seg: 8, color: 0x8a8e92 });
    p.cylC('paint', 0.026, 0.026, 0.2, 0, 0.022, -0.24, { rx: Math.PI / 2, seg: 8, color: 0x1a1a1a });
    p.cylC('metal', 0.022, 0.022, 0.14, 0, 0.07, 0.42, { rx: Math.PI / 4, seg: 8, color: 0x7a7e82 });
    p.cylC('metal', 0.027, 0.027, 0.03, 0, 0.022, 0.39, { rx: Math.PI / 2, seg: 8, color: 0x6a6e72 });
  },
  // the ersatz bayonet: a leaf-spring blade with a saw-back, a crossguard, a wooden grip, a ring for the muzzle
  bayonet(p) {
    p.box('metal', 0.026, 0.006, 0.32, 0, 0.012, 0.2, { color: 0xb8bcc0 });
    for (let i = 0; i < 7; i++) p.box('metal', 0.008, 0.008, 0.012, 0.016, 0.012, 0.1 + i * 0.022, { color: 0x9a9ea2, ry: 0.6 });
    p.box('metal', 0.07, 0.014, 0.016, 0, 0.012, 0.035, { color: 0x6a6a6a });
    p.box('wood', 0.024, 0.026, 0.12, 0, 0.012, -0.03, { color: 0x6a4224 });
    p.geo('metal', torus(0.012, 0.003, 3, 8), 0.026, 0.012, 0.035, { ry: Math.PI / 2, color: 0x6a6a6a });
  },
  // the crow, folded up in the inventory: Aurica sitting
  crowItem(p) {
    p.sphere('paint', 0.07, 0, 0.09, 0, { sx: 0.9, sy: 0.9, sz: 1.5, color: 0x8a8a8c });
    p.sphere('paint', 0.05, 0, 0.17, 0.08, { color: 0x141416 });
    p.cone('paint', 0.014, 0.06, 0, 0.165, 0.15, { rx: Math.PI / 2, seg: 5, color: 0x1a1a1a });
    p.box('paint', 0.05, 0.01, 0.12, 0, 0.08, -0.13, { rx: -0.3, color: 0x141416 });
    for (const s of [-1, 1]) p.box('paint', 0.012, 0.09, 0.15, s * 0.06, 0.1, -0.01, { rx: -0.15, color: 0x161618 });
    for (const s of [-1, 1]) p.box('paint', 0.008, 0.05, 0.008, s * 0.025, 0, 0.0, { color: 0x2a2a2a });
  },
  bottleCap(p) { p.cyl('metal', 0.014, 0.014, 0.006, 0, 0, 0, { seg: 12, color: 0xc8b048 }); p.cyl('paint', 0.0125, 0.0125, 0.0065, 0, 0.0005, 0, { seg: 12, color: 0xb02018 }); },
  ring(p, o = {}) { p.geo('metal', torus(0.011, 0.0025, 4, 12), 0, 0.011, 0, { color: o.tint ?? 0xc8a040 }); p.sphere('paint', 0.004, 0, 0.022, 0, { color: 0xc81a2a }); },
  pocketWatch(p) {
    p.cylC('metal', 0.024, 0.024, 0.012, 0, 0.024, 0, { rx: Math.PI / 2, seg: 14, color: 0xc8c8c4 });
    p.cylC('paint', 0.02, 0.02, 0.013, 0, 0.024, 0.0005, { rx: Math.PI / 2, seg: 14, color: 0xf4f0e2 });
    p.box('paint', 0.002, 0.014, 0.001, 0, 0.03, 0.007, { color: 0x1a1a1a }); p.box('paint', 0.01, 0.002, 0.001, 0.004, 0.024, 0.007, { color: 0x1a1a1a });
    p.cyl('metal', 0.004, 0.004, 0.008, 0, 0.048, 0, { seg: 6, color: 0xb8b8b4 });
    p.geo('metal', torus(0.006, 0.0015, 3, 8), 0, 0.058, 0, { color: 0xb8b8b4 });
  },
  medal(p) {
    p.box('cloth', 0.028, 0.036, 0.004, 0, 0.04, 0, { color: 0xb02018 });
    p.cylC('gold', 0.016, 0.016, 0.004, 0, 0.016, 0, { rx: Math.PI / 2, seg: 10, color: 0xd8b040 });
    p.cylC('paint', 0.008, 0.008, 0.005, 0, 0.016, 0.001, { rx: Math.PI / 2, seg: 5, color: 0xc81a1a });
  },
  badge(p, o = {}) { p.cylC('metal', 0.012, 0.012, 0.004, 0, 0.012, 0, { rx: Math.PI / 2, seg: 10, color: 0xd8b040 }); p.cylC('paint', 0.0095, 0.0095, 0.0045, 0, 0.012, 0.0005, { rx: Math.PI / 2, seg: 10, color: o.tint ?? 0xe8801a }); },
  goldTooth(p) { p.box('gold', 0.009, 0.011, 0.008, 0, 0, 0, { color: 0xe8c040 }); p.cone('gold', 0.003, 0.007, -0.0025, -0.007, 0, { rx: Math.PI, seg: 4, color: 0xe8c040 }); p.cone('gold', 0.003, 0.007, 0.0025, -0.007, 0, { rx: Math.PI, seg: 4, color: 0xe8c040 }); },
  earring(p) { p.geo('metal', torus(0.008, 0.0012, 3, 10, Math.PI * 1.7), 0, 0.016, 0, { color: 0xe4e6ea }); p.sphere('metal', 0.004, 0, 0.004, 0, { color: 0xe4e6ea }); },
  thimble(p) { p.cyl('metal', 0.008, 0.009, 0.018, 0, 0, 0, { seg: 10, color: 0xc8a040 }); p.sphere('metal', 0.008, 0, 0.018, 0, { sy: 0.5, color: 0xc8a040 }); },
  // a ceaun: round-bottomed, with lugs and a bail handle; the tint is the metal
  ceaun(p, o = {}) {
    const c = o.tint ?? 0x2c2c2e;
    p.geo('metal', lathe([[0.001, 0.0], [0.07, 0.005], [0.13, 0.04], [0.16, 0.1], [0.165, 0.16], [0.17, 0.18], [0.155, 0.18]], 12), 0, 0.0, 0, { color: c });
    p.cyl('metal', 0.172, 0.172, 0.014, 0, 0.17, 0, { seg: 12, color: c, open: true });
    for (const s of [-1, 1]) p.box('metal', 0.03, 0.03, 0.04, s * 0.175, 0.15, 0, { color: c });
    p.geo('metal', torus(0.18, 0.006, 3, 10, Math.PI), 0, 0.18, 0, { color: 0x3a3a38 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; p.cyl('metal', 0.012, 0.008, 0.05, Math.cos(a) * 0.07, -0.03, Math.sin(a) * 0.07, { seg: 4, color: c }); }
  },
  crown(p) {
    p.cyl('gold', 0.11, 0.12, 0.07, 0, 0, 0, { seg: 10, color: 0xe8c040, open: true });
    for (let i = 0; i < 5; i++) { const a = (i / 5) * Math.PI * 2; p.cone('gold', 0.022, 0.07, Math.cos(a) * 0.11, 0.07, Math.sin(a) * 0.11, { seg: 4, color: 0xe8c040 }); p.sphere('paint', 0.012, Math.cos(a) * 0.118, 0.035, Math.sin(a) * 0.118, { color: 0xd01a2a }); }
  },
  statie(p) {
    p.box('paint', 0.06, 0.16, 0.035, 0, 0, 0, { color: 0x1a1a1c });
    p.box('paint', 0.045, 0.05, 0.004, 0, 0.09, 0.019, { color: 0x3a4a3a });
    p.cyl('paint', 0.006, 0.008, 0.12, 0.02, 0.16, 0, { seg: 5, color: 0x101010 });
    p.cyl('paint', 0.008, 0.008, 0.012, -0.018, 0.16, 0, { seg: 6, color: 0x3a3a3a });
  },
  wheel(p) {
    p.cylC('paint', 0.28, 0.28, 0.17, 0, 0.28, 0, { rx: Math.PI / 2, seg: 14, color: 0x1c1c1c });
    p.cylC('metal', 0.16, 0.16, 0.18, 0, 0.28, 0, { rx: Math.PI / 2, seg: 10, color: 0xa8a8a4 });
    p.cylC('metal', 0.05, 0.05, 0.19, 0, 0.28, 0, { rx: Math.PI / 2, seg: 6, color: 0x5a5a58 });
  },
  toolbox(p) {
    p.box('paint', 0.42, 0.18, 0.2, 0, 0, 0, { color: 0xc02a1a });
    p.box('metal', 0.3, 0.025, 0.03, 0, 0.24, 0, { color: 0x2a2a2a });
    for (const s of [-1, 1]) p.box('metal', 0.025, 0.06, 0.03, s * 0.14, 0.18, 0, { color: 0x2a2a2a });
    p.box('metal', 0.424, 0.012, 0.204, 0, 0.17, 0, { color: 0x6a6a68 });
  },
  jarSuspicious(p) { B.jar(p, { contents: 0x58d040, lidColor: 0x6a6a6a, labelColor: 0x9a9a8a }); },
  jarJam(p) { B.jar(p, { contents: 0x3a1022, lidColor: 0xc83a2a }); },
  jarHoney(p) { B.jar(p, { contents: 0xd8901c, lidColor: 0xe8c040 }); },

  bread(p) { p.sphere('paint', 0.11, 0, 0.07, 0, { sx: 1.7, sy: 0.75, color: 0xc88a44, detail: 1 }); p.sphere('paint', 0.1, 0, 0.1, 0, { sx: 1.5, sy: 0.4, color: 0xa86a30, detail: 1 }); },
  mamaliga(p) { p.box('wood', 0.3, 0.03, 0.22, 0, 0, 0, { color: 0x9a7a5a }); p.cyl('paint', 0.08, 0.08, 0.11, 0, 0.03, 0, { seg: 10, color: 0xf0c040 }); },
  // Gheri's shawarma: a lavash roll the size of a forearm, foil round the bottom half,
  // the filling showing at the top (cabbage, mici, the red of the zacuscă)
  saorma(p) {
    p.cyl('paint', 0.05, 0.045, 0.24, 0, 0, 0, { seg: 9, color: 0xe8d4a4 });
    p.cyl('metal', 0.053, 0.048, 0.12, 0, 0, 0, { seg: 9, color: 0xd0d0cc });
    p.cyl('paint', 0.046, 0.046, 0.02, 0, 0.235, 0, { seg: 9, color: 0x7aa04a });
    p.sphere('paint', 0.02, 0.018, 0.255, 0.008, { color: 0x6a3a20 });
    p.sphere('paint', 0.018, -0.02, 0.252, -0.006, { color: 0xa8401c });
    p.sphere('paint', 0.012, 0.004, 0.258, -0.022, { color: 0xf4f0e0 });
  },
  mici(p) { B.plate(p); for (let i = 0; i < 5; i++) p.cylC('paint', 0.018, 0.018, 0.1, -0.06 + i * 0.03, 0.03, 0, { rx: Math.PI / 2, seg: 6, color: 0x6a3a20 }); p.sphere('paint', 0.02, 0.07, 0.025, 0.05, { color: 0xd8b020 }); },
  sarmale(p) { B.pot(p, { color: 0xe8e8e0 }); },
  ciorba(p) { p.cyl('paint', 0.09, 0.06, 0.07, 0, 0, 0, { seg: 10, color: 0xf0f0ea }); p.cyl('paint', 0.085, 0.085, 0.005, 0, 0.06, 0, { seg: 10, color: 0xc86a2a }); p.cylC('paint', 0.012, 0.004, 0.09, 0.03, 0.08, 0, { rz: 1.1, seg: 5, color: 0x4a8a2a }); },
  cozonac(p) { p.box('paint', 0.24, 0.1, 0.11, 0, 0, 0, { color: 0xb8783a }); p.box('paint', 0.005, 0.08, 0.1, 0.121, 0.01, 0, { color: 0x6a3a1a }); },
  telemea(p) { p.box('paint', 0.12, 0.06, 0.09, 0, 0, 0, { color: 0xf4f2e8 }); },
  slanina(p) { p.box('paint', 0.14, 0.05, 0.08, 0, 0, 0, { color: 0xf2e6d8 }); p.box('paint', 0.141, 0.012, 0.081, 0, 0.02, 0, { color: 0xd88a7a }); p.box('paint', 0.141, 0.01, 0.081, 0, 0.05, 0, { color: 0x8a5a2a }); },
  covrig(p) { p.geo('paint', torus(0.05, 0.016, 5, 10), 0, 0.016, 0, { rx: Math.PI / 2, color: 0xb87a3a }); },
  seeds(p) { p.box('paint', 0.07, 0.11, 0.03, 0, 0, 0, { color: 0xf0f0e8 }); p.box('paint', 0.05, 0.05, 0.002, 0, 0.04, 0.016, { color: 0xe8b020 }); },
  sausage(p) { p.geo('paint', torus(0.08, 0.018, 5, 8, Math.PI * 1.2), 0, 0.018, 0, { rx: Math.PI / 2, color: 0x8a3a24 }); },
  egg(p) { p.sphere('paint', 0.025, 0, 0.03, 0, { sy: 1.3, color: 0xf2e6d0, detail: 1 }); },
  apple(p) { p.sphere('paint', 0.04, 0, 0.04, 0, { color: 0xc8301e, detail: 1 }); p.cyl('paint', 0.003, 0.003, 0.02, 0, 0.075, 0, { seg: 3, color: 0x4a3020 }); },
  plum(p) { p.sphere('paint', 0.022, 0, 0.022, 0, { sy: 1.2, color: 0x3a2050, detail: 1 }); },
  tomato(p) { p.sphere('paint', 0.04, 0, 0.035, 0, { sy: 0.85, color: 0xd02a1a, detail: 1 }); p.cone('paint', 0.015, 0.01, 0, 0.068, 0, { seg: 5, color: 0x3a7a2a }); },
  onion(p, o = {}) { p.sphere('paint', 0.045, 0, 0.042, 0, { sy: 0.95, color: o.color ?? 0xc8964a, detail: 1 }); p.cone('paint', 0.02, 0.04, 0, 0.075, 0, { seg: 6, color: o.color ?? 0xb88440 }); },
  onionGold(p) { B.onion(p, { color: 0xe8c050 }); },
  pepper(p, o = {}) { p.sphere('paint', 0.05, 0, 0.05, 0, { sy: 1.15, color: o.tint ?? 0xc8261a, detail: 1 }); p.cyl('paint', 0.008, 0.01, 0.03, 0, 0.1, 0, { seg: 5, color: 0x3a6a2a }); },
  pepperHot(p) { p.cone('paint', 0.012, 0.11, 0, 0, 0, { seg: 6, rx: Math.PI / 2, color: 0xc81a10 }); },
  eggplant(p, o = {}) { p.sphere('paint', 0.045, 0, 0.045, 0, { sx: 1, sy: 1, sz: 2.0, color: o.color ?? 0x3a1a4a, detail: 1, rx: 0.2 }); p.cone('paint', 0.03, 0.04, 0, 0.06, -0.09, { rx: -1.2, seg: 6, color: 0x3a6a2a }); },
  eggplantPerfect(p) { B.eggplant(p, { color: 0x5a2a8a }); p.sphere('candle', 0.012, 0.03, 0.08, 0.03, { color: 0xffffff }); },
  cabbage(p) { p.sphere('leaves', 0.11, 0, 0.1, 0, { color: 0x9ac87a, detail: 1 }); },
  potato(p) { p.sphere('paint', 0.04, 0, 0.03, 0, { sx: 1.35, sy: 0.85, color: 0xa8804a }); },
  garlic(p) { p.sphere('paint', 0.025, 0, 0.022, 0, { color: 0xf0ebe0, detail: 1 }); p.cone('paint', 0.01, 0.03, 0, 0.04, 0, { seg: 5, color: 0xe0d8c8 }); },
  bottleOil(p) { B.bottlePlastic(p, { tint: 0xe8c030 }); },
  beansBag(p) { p.box('sacks', 0.1, 0.14, 0.06, 0, 0, 0, { color: 0xffffff }); },
  saltBag(p) { p.box('paint', 0.1, 0.15, 0.05, 0, 0, 0, { color: 0xf0f0f0 }); p.box('paint', 0.1, 0.04, 0.051, 0, 0.06, 0, { color: 0x2a5aa8 }); },

  woodenSpoon(p, o = {}) {
    const s = o.s ?? 1;
    p.box('wood', 0.025 * s, 0.012 * s, 0.3 * s, 0, 0, 0, { color: 0xb0884a });
    p.sphere('wood', 0.04 * s, 0, 0.01 * s, 0.17 * s, { sx: 1, sy: 0.35, sz: 1.3, color: 0xb0884a });
  },
  giantSpoon(p) { B.woodenSpoon(p, { s: 4 }); },
  pan(p) { p.cyl('paint', 0.13, 0.11, 0.04, 0, 0, 0, { seg: 12, color: 0x2a2a2a }); p.box('paint', 0.03, 0.02, 0.22, 0, 0.02, 0.22, { color: 0x1a1a1a }); },
  knife(p) { p.box('metal', 0.022, 0.003, 0.14, 0, 0, 0.07, { color: 0xd8d8d8 }); p.box('wood', 0.026, 0.02, 0.1, 0, -0.008, -0.05, { color: 0x3a2a1a }); },
  bat(p, o = {}) { p.cylC('wood', 0.022, 0.042, 0.84, 0, 0.042, 0, { rz: Math.PI / 2, seg: 8, color: o.tint ?? 0xc8a066 }); p.cylC('paint', 0.024, 0.024, 0.2, -0.27, 0.042, 0, { rz: Math.PI / 2, seg: 8, color: 0x2a2a2a }); },
  club(p) { p.cylC('wood', 0.045, 0.025, 0.7, 0, 0.04, 0, { rx: Math.PI / 2, seg: 6, color: 0x7a5a3a }); },
  axe(p) { p.box('wood', 0.03, 0.03, 0.7, 0, 0, 0, { color: 0x9a7a4a }); p.box('metal', 0.03, 0.16, 0.08, 0, -0.06, 0.3, { color: 0x6a6a6a }); },
  pitchfork(p) { p.box('wood', 0.03, 0.03, 1.4, 0, 0, 0, { color: 0x9a7a4a }); p.box('metal', 0.18, 0.015, 0.02, 0, 0, 0.7, { color: 0x5a5a5a }); for (const x of [-0.08, 0, 0.08]) p.box('metal', 0.012, 0.012, 0.25, x, 0, 0.82, { color: 0x5a5a5a }); },
  shovel(p) { p.box('wood', 0.03, 0.03, 1.1, 0, 0, 0, { color: 0x9a7a4a }); p.box('metal', 0.2, 0.01, 0.25, 0, 0, 0.66, { color: 0x6a6a68 }); },
  scythe(p) { p.box('wood', 0.03, 0.03, 1.5, 0, 0, 0, { color: 0x9a7a4a }); p.box('metal', 0.6, 0.008, 0.06, 0.28, 0, 0.73, { ry: 0.25, color: 0x8a8a8a }); },
  wrench(p) { p.box('metal', 0.03, 0.015, 0.22, 0, 0, 0, { color: 0x8a8a8a }); p.box('metal', 0.06, 0.016, 0.04, 0.01, 0, 0.12, { color: 0x8a8a8a }); },
  sword(p, o = {}) {
    p.box('metal', 0.04, 0.008, 0.75, 0, 0, 0.42, { color: o.blade ?? 0x9a8a7a });
    p.box('paint', 0.2, 0.025, 0.025, 0, 0, 0.04, { color: o.guard ?? 0x5a4a3a });
    p.box('paint', 0.025, 0.025, 0.14, 0, 0, -0.04, { color: 0x3a2a1a });
    p.sphere('paint', 0.025, 0, 0, -0.12, { color: o.pommel ?? 0x5a4a3a });
  },
  swordLegend(p) { B.sword(p, { blade: 0xd8e0e8, guard: 0xe8c040, pommel: 0xd8261a }); p.sphere('candle', 0.01, 0, 0.01, 0.6, { color: 0xffe0a0 }); },

  capFlat(p) { p.cyl('cloth', 0.11, 0.11, 0.05, 0, 0, 0, { seg: 10, color: 0x4a4a52, sz: 1.15 }); p.box('cloth', 0.16, 0.012, 0.08, 0, 0.0, 0.11, { color: 0x3a3a42 }); },
  caciula(p) { p.cyl('fur', 0.1, 0.11, 0.22, 0, 0, 0, { seg: 9, color: 0x6a5a4a }); },
  weldingMask(p) { p.box('paint', 0.24, 0.28, 0.12, 0, 0, 0, { color: 0x3a4a3a }); p.box('paint', 0.12, 0.05, 0.01, 0, 0.14, 0.061, { color: 0x101810 }); },
  batic(p) { p.cone('floral', 0.15, 0.04, 0, 0, 0, { seg: 3, color: 0x3a3a8a, sz: 0.6 }); },
  tracksuit(p) { B.garment(p, 0x1a2a6a, 'stripes'); },
  cojoc(p) { B.garment(p, 0xe8dcc0, 'cloth', 0x8a2a1a); },
  workJacket(p) { B.garment(p, 0x2a4a7a); },
  vest(p) { B.garment(p, 0x5a6a3a); },
  garment(p, color, mat = 'cloth', trim = null) {
    p.box(mat, 0.4, 0.06, 0.3, 0, 0, 0, { color });
    p.box('cloth', 0.12, 0.05, 0.25, -0.22, 0.005, 0.02, { color, ry: 0.3 });
    p.box('cloth', 0.12, 0.05, 0.25, 0.22, 0.005, 0.02, { color, ry: -0.3 });
    if (trim) p.box('cloth', 0.4, 0.062, 0.03, 0, 0, 0.15, { color: trim });
  },
  boots(p) { for (const x of [-0.07, 0.07]) { p.box('paint', 0.09, 0.3, 0.12, x, 0, 0, { color: 0x1a2a1a }); p.box('paint', 0.09, 0.08, 0.26, x, 0, 0.06, { color: 0x1a2a1a }); } },
  slippers(p) { for (const x of [-0.07, 0.07]) p.box('cloth', 0.09, 0.04, 0.26, x, 0, 0, { color: 0x8a3a5a }); },
  opinci(p) { for (const x of [-0.07, 0.07]) { p.box('paint', 0.1, 0.06, 0.26, x, 0, 0, { color: 0x7a5232 }); p.box('paint', 0.1, 0.02, 0.05, x, 0.06, 0.1, { color: 0x5a3a20 }); } },
  shoe(p) { p.box('paint', 0.09, 0.08, 0.26, 0, 0, 0, { color: 0x2a1a10 }); p.box('paint', 0.09, 0.06, 0.12, 0, 0.08, -0.06, { color: 0x2a1a10 }); },

  spoon(p) { p.box('metal', 0.012, 0.004, 0.13, 0, 0, 0, { color: 0xc8c8c8 }); p.sphere('metal', 0.018, 0, 0.004, 0.08, { sy: 0.3, sz: 1.3, color: 0xc8c8c8 }); },
  fork(p) { p.box('metal', 0.012, 0.004, 0.13, 0, 0, 0, { color: 0xc8c8c8 }); for (const x of [-0.008, 0, 0.008]) p.box('metal', 0.003, 0.004, 0.05, x, 0, 0.085, { color: 0xc8c8c8 }); },
  racituri(p, o = {}) {
    // enamel bowl, blue rim, trembling amber aspic with meat and garlic in it
    const s = o.s ?? 1;
    p.cyl('paint', 0.085 * s, 0.055 * s, 0.065 * s, 0, 0, 0, { seg: 12, color: 0xf2f2ee });
    p.cyl('paint', 0.088 * s, 0.088 * s, 0.008 * s, 0, 0.062 * s, 0, { seg: 12, color: 0x2a4a8a });
    p.cyl('paint', 0.078 * s, 0.078 * s, 0.012 * s, 0, 0.048 * s, 0, { seg: 12, color: 0xd8b06a });
    for (let i = 0; i < 4; i++) p.box('paint', 0.03 * s, 0.012 * s, 0.022 * s, Math.cos(i * 1.7) * 0.04 * s, 0.056 * s, Math.sin(i * 1.7) * 0.04 * s, { ry: i, color: i % 2 ? 0x9a5a42 : 0xb87858 });
    for (let i = 0; i < 3; i++) p.box('paint', 0.008 * s, 0.006 * s, 0.012 * s, Math.cos(i * 2.2 + 0.5) * 0.02 * s, 0.059 * s, Math.sin(i * 2.2 + 0.5) * 0.02 * s, { color: 0xf8f4e8 });
  },
  racituriMare(p) { B.racituri(p, { s: 1.5 }); p.box('metal', 0.02, 0.005, 0.16, 0.06, 0.1, 0.0, { rx: -0.4, color: 0xc8c8c0 }); },
  cassette(p) {
    p.box('paint', 0.1, 0.012, 0.064, 0, 0, 0, { color: 0x1a1a1c });
    p.box('paint', 0.086, 0.002, 0.04, 0, 0.012, -0.004, { color: 0xf0c418 });
    p.box('paint', 0.05, 0.003, 0.012, 0, 0.0125, -0.004, { color: 0x2a2a2a });
    for (const x of [-0.016, 0.016]) p.cyl('paint', 0.005, 0.005, 0.003, x, 0.012, -0.004, { seg: 6, color: 0xf8f8f0 });
    p.box('paint', 0.07, 0.002, 0.01, 0, 0.0125, 0.024, { color: 0xb0201a });
  },
  plate(p) { p.cyl('paint', 0.11, 0.08, 0.02, 0, 0, 0, { seg: 12, color: 0xf2f0e8 }); p.cyl('paint', 0.112, 0.112, 0.004, 0, 0.018, 0, { seg: 12, color: 0x3a5aa8 }); },
  pot(p, o = {}) {
    p.cyl('paint', 0.14, 0.12, 0.18, 0, 0, 0, { seg: 10, color: o.color ?? 0xf0f0ea });
    p.cyl('paint', 0.145, 0.145, 0.015, 0, 0.17, 0, { seg: 10, color: 0x2a4a8a });
    p.cyl('paint', 0.13, 0.13, 0.02, 0, 0.185, 0, { seg: 10, color: o.color ?? 0xf0f0ea });
    for (const s of [-1, 1]) p.box('paint', 0.04, 0.02, 0.03, s * 0.15, 0.13, 0, { color: 0x2a2a2a });
  },
  broom(p) { p.box('wood', 0.025, 0.025, 1.2, 0, 0.05, 0, { color: 0xb0905a }); p.cone('hay', 0.12, 0.35, 0, 0, 0.75, { rx: -Math.PI / 2, seg: 6, sz: 0.4, color: 0xd8b860 }); },
  bucket(p) { p.cyl('metal', 0.14, 0.11, 0.26, 0, 0, 0, { seg: 10, color: 0xa8aaa8 }); p.geo('metal', torus(0.14, 0.005, 3, 8, Math.PI), 0, 0.26, 0, { color: 0x6a6a6a }); },
  radio(p) { p.box('wood', 0.38, 0.24, 0.16, 0, 0, 0, { color: 0x6a4224 }); p.box('cloth', 0.2, 0.15, 0.01, -0.06, 0.05, 0.081, { color: 0xd8c8a0 }); p.box('paint', 0.1, 0.05, 0.01, 0.12, 0.13, 0.081, { color: 0xe8d890 }); for (const x of [0.09, 0.15]) p.cylC('paint', 0.015, 0.015, 0.02, x, 0.05, 0.09, { rx: Math.PI / 2, seg: 8, color: 0x2a1a10 }); },
  candle(p) { p.cyl('paint', 0.008, 0.008, 0.22, 0, 0, 0, { seg: 6, color: 0xe8d8a0 }); p.sphere('candle', 0.008, 0, 0.235, 0, { sy: 1.6, color: 0xffffff }); },
  newspaper(p) { p.box('newspaper', 0.3, 0.012, 0.22, 0, 0, 0, { color: 0xffffff, tm: 0.3 }); },
  bottlePlastic(p, o = {}) {
    p.geo('glass', lathe([[0, 0], [0.05, 0.005], [0.052, 0.18], [0.03, 0.24], [0.015, 0.27], [0, 0.27]], 9), 0, 0, 0, { color: 0xe8f0f0 });
    p.cyl('paint', 0.047, 0.047, 0.15, 0, 0.006, 0, { seg: 9, color: o.tint ?? 0xe8d8a0 });
    p.cyl('paint', 0.016, 0.016, 0.02, 0, 0.27, 0, { seg: 8, color: 0x2a8a3a });
    p.box('paint', 0.07, 0.05, 0.006, 0, 0.1, 0.052, { color: 0x3aa04a });
  },
  bottleGlass(p) {
    p.geo('glass', lathe([[0, 0], [0.04, 0.005], [0.042, 0.2], [0.016, 0.26], [0.014, 0.3], [0, 0.3]], 9), 0, 0, 0, { color: 0x8ab090 });
    p.cyl('paint', 0.038, 0.038, 0.17, 0, 0.006, 0, { seg: 9, color: 0xf0e8c0 });
  },
  beer(p) {
    p.geo('glass', lathe([[0, 0], [0.032, 0.005], [0.033, 0.16], [0.014, 0.22], [0.012, 0.26], [0, 0.26]], 8), 0, 0, 0, { color: 0x6a3a10 });
    p.box('paint', 0.05, 0.06, 0.004, 0, 0.07, 0.033, { color: 0xe8d070 });
  },
  bag(p) { p.box('bagPlastic', 0.16, 0.06, 0.12, 0, 0, 0, { color: 0xffffff, ry: 0.4 }); },
  bagFull(p) { p.box('bagPlastic', 0.24, 0.2, 0.14, 0, 0, 0, { color: 0xffffff }); p.box('bagPlastic', 0.2, 0.06, 0.12, 0.02, 0.2, 0.01, { color: 0xf0d8d8, ry: 0.3 }); },
  wire(p) { for (let i = 0; i < 4; i++) p.geo('paint', torus(0.09, 0.006, 3, 12), 0, 0.006 + i * 0.012, 0, { rx: Math.PI / 2, color: 0xc0703a }); },
  tape(p) { p.geo('paint', torus(0.03, 0.012, 4, 10), 0, 0.012, 0, { rx: Math.PI / 2, color: 0x1a1a1a }); },
  cigarette(p) { p.cylC('paint', 0.004, 0.004, 0.08, 0, 0.004, 0, { rx: Math.PI / 2, seg: 5, color: 0xf4f4f0 }); p.cylC('paint', 0.0042, 0.0042, 0.022, 0, 0.004, -0.03, { rx: Math.PI / 2, seg: 5, color: 0xd8902a }); },
  cigarettes(p) { p.box('paint', 0.055, 0.085, 0.022, 0, 0, 0, { color: 0xe8e8e0 }); p.box('paint', 0.056, 0.03, 0.023, 0, 0.05, 0, { color: 0xc81a1a }); },
  key(p) { p.box('metal', 0.012, 0.003, 0.05, 0, 0, 0.02, { color: 0xc8b070 }); p.cyl('paint', 0.015, 0.015, 0.006, 0, 0, -0.012, { seg: 8, color: 0x1a1a1a }); },
  keyBig(p) { p.box('metal', 0.016, 0.006, 0.11, 0, 0, 0.04, { color: 0x4a4a48 }); p.geo('metal', torus(0.02, 0.005, 3, 8), 0, 0.003, -0.03, { rx: Math.PI / 2, color: 0x4a4a48 }); p.box('paint', 0.04, 0.002, 0.03, 0.03, 0, -0.04, { color: 0xd8c8a0 }); },
  stamp(p) { p.box('paint', 0.07, 0.025, 0.05, 0, 0, 0, { color: 0x2a2a2a }); p.cyl('wood', 0.015, 0.02, 0.08, 0, 0.025, 0, { seg: 8, color: 0x7a4a2a }); p.sphere('wood', 0.022, 0, 0.11, 0, { color: 0x7a4a2a }); },
  note(p) { p.box('paint', 0.15, 0.003, 0.2, 0, 0, 0, { color: 0xeee6cc, ry: 0.2 }); },
  scroll(p) { p.cylC('paint', 0.025, 0.025, 0.24, 0, 0.025, 0, { rz: Math.PI / 2, seg: 8, color: 0xe0d0a0 }); p.cylC('paint', 0.027, 0.027, 0.02, 0, 0.025, 0, { rz: Math.PI / 2, seg: 8, color: 0xa01a1a }); },
  chalk(p) { p.cylC('paint', 0.0075, 0.0075, 0.08, 0, 0.0075, 0, { rz: Math.PI / 2, seg: 6, color: 0xf4f2ea }); },
  receipt(p, o = {}) { p.box('paint', 0.06, 0.002, 0.24, 0, 0, 0, { color: o.tint ?? 0xf8f6f0, ry: 0.1 }); },
  figurine(p) { p.cone('paint', 0.035, 0.07, 0, 0, 0, { seg: 8, color: 0xf8f8f8 }); p.cyl('paint', 0.012, 0.015, 0.05, 0, 0.065, 0, { seg: 6, color: 0xf8f8f8 }); p.sphere('paint', 0.014, 0, 0.125, 0, { color: 0xf8f8f8 }); p.box('paint', 0.07, 0.006, 0.006, 0, 0.1, 0, { color: 0xf8f8f8 }); },
  doily(p) { p.cyl('lace', 0.12, 0.12, 0.003, 0, 0, 0, { seg: 12, color: 0xffffff }); },
  calendar(p) { p.box('paint', 0.22, 0.004, 0.3, 0, 0, 0, { color: 0xf0ece0 }); p.box('paint', 0.2, 0.005, 0.12, 0, 0, -0.08, { color: 0x3a6aa0 }); },
  // the street lamps and the Antena Mare
  bulbBox(p) {
    p.box('paint', 0.3, 0.2, 0.22, 0, 0, 0, { color: 0xc8a878 });
    p.box('paint', 0.302, 0.012, 0.222, 0, 0.1, 0, { color: 0xa88858 });
    for (let i = 0; i < 3; i++) { p.sphere('glass', 0.035, -0.08 + i * 0.08, 0.235, 0, { sy: 1.4, color: 0xfff0c0 }); p.cyl('metal', 0.016, 0.016, 0.035, -0.08 + i * 0.08, 0.2, 0, { seg: 6, color: 0xb8a060 }); }
  },
  fuse(p) {
    p.cylC('paint', 0.022, 0.022, 0.1, 0, 0.022, 0, { rz: Math.PI / 2, seg: 8, color: 0xf2eee4 });
    for (const s of [-1, 1]) p.cylC('metal', 0.025, 0.025, 0.022, s * 0.058, 0.022, 0, { rz: Math.PI / 2, seg: 8, color: 0xc8a050 });
    p.box('paint', 0.04, 0.002, 0.02, 0, 0.044, 0, { color: 0xc81a1a });
  },
  circuitBoard(p) {
    p.box('paint', 0.2, 0.012, 0.14, 0, 0, 0, { color: 0x2a6a3a });
    p.box('metal', 0.09, 0.05, 0.1, -0.04, 0.012, 0, { color: 0x9aa0a4 });
    for (let i = 0; i < 6; i++) p.box('metal', 0.006, 0.05, 0.1, -0.08 + i * 0.016, 0.012, 0, { color: 0x8a9094 });
    for (let i = 0; i < 4; i++) p.cyl('paint', 0.008, 0.008, 0.02, 0.04 + (i % 2) * 0.03, 0.012, -0.03 + Math.floor(i / 2) * 0.05, { seg: 6, color: [0x1a1a6a, 0x6a1a1a][i % 2] });
    p.box('paint', 0.04, 0.004, 0.03, 0.06, 0.012, 0.04, { color: 0xf0f0e8 });
  },
  phone(p) { p.box('paint', 0.05, 0.022, 0.13, 0, 0, 0, { color: 0x2a2a30 }); p.box('paint', 0.035, 0.023, 0.03, 0, 0, -0.03, { color: 0x6a8a6a }); p.cyl('paint', 0.004, 0.004, 0.04, 0.015, 0.02, 0.06, { seg: 4, color: 0x1a1a1a }); },
  iconItem(p) { p.box('wood', 0.18, 0.02, 0.24, 0, 0, 0, { color: 0x6a4a2a }); p.quad('icon', 0.16, 0.22, 0, 0.0205, 0, { rx: -Math.PI / 2 }); },
  wallet(p) { p.box('paint', 0.1, 0.02, 0.08, 0, 0, 0, { color: 0x4a2a14 }); },
  money(p) { for (let i = 0; i < 4; i++) p.box('paint', 0.13, 0.008, 0.06, (i % 2) * 0.01, i * 0.008, 0, { color: [0x8a6aa8, 0x6a9a6a, 0xc88a4a, 0x5a8ab0][i], ry: i * 0.2 }); },
  bandana(p) { p.cone('cloth', 0.12, 0.02, 0, 0, 0, { seg: 3, color: 0xa81a1a, sz: 0.6 }); },
  pelt(p) { p.box('fur', 0.6, 0.03, 0.9, 0, 0, 0, { color: 0x8a8a88 }); },
  feather(p) { p.box('paint', 0.02, 0.002, 0.18, 0, 0, 0, { color: 0xf8f8f8, ry: 0.4 }); },
  seedGlow(p) { p.sphere('candle', 0.02, 0, 0.02, 0, { color: 0x7aff5a }); },
  ledger(p) { p.box('bookCover', 0.25, 0.06, 0.33, 0, 0, 0, { color: 0x5a3a20, tm: 0.3 }); p.box('paint', 0.24, 0.05, 0.32, 0.006, 0.005, 0, { color: 0xe8e0c8 }); },
  book(p, o = {}) { p.box('bookCover', 0.16, 0.04, 0.22, 0, 0, 0, { color: o.tint ?? 0x7a2a1a, tm: 0.22 }); p.box('paint', 0.15, 0.032, 0.215, 0.006, 0.004, 0, { color: 0xeae2c8 }); },
  notebook(p) { p.box('paint', 0.15, 0.012, 0.2, 0, 0, 0, { color: 0x3a6aa8 }); p.box('paint', 0.145, 0.01, 0.195, 0.004, 0.001, 0, { color: 0xf0ece0 }); },
  horseshoe(p) { p.geo('metal', torus(0.06, 0.012, 3, 8, Math.PI * 1.3), 0, 0.012, 0, { rx: Math.PI / 2, color: 0x4a4a48 }); },
  lighter(p) { p.box('paint', 0.025, 0.07, 0.012, 0, 0, 0, { color: 0xc81a1a }); },
  shard(p) { p.box('paint', 0.09, 0.012, 0.06, 0, 0, 0, { ry: 0.5, color: 0xa8582a }); p.box('paint', 0.05, 0.013, 0.03, 0.01, 0.001, 0.005, { ry: 0.5, color: 0xe8c040 }); },
  coin(p, o = {}) { p.cyl('gold', 0.015, 0.015, 0.004, 0, 0, 0, { seg: 10, color: o.tint ?? 0xd8b040 }); },
  mushroom(p, o = {}) { p.cyl('paint', 0.012, 0.015, 0.05, 0, 0, 0, { seg: 6, color: 0xf0e8d8 }); p.sphere('paint', 0.035, 0, 0.05, 0, { sy: 0.55, color: o.cap ?? 0x8a5a2a }); },
  mushroomRed(p) { B.mushroom(p, { cap: 0xd01a1a }); for (let i = 0; i < 4; i++) p.sphere('paint', 0.006, Math.cos(i * 1.6) * 0.022, 0.065, Math.sin(i * 1.6) * 0.022, { color: 0xffffff }); },

  // ---------------------------------------------------------------- the story of the Pătlăgeni (data/itemsStory.js)
  // your own zacuscă: no lid, a square of checked cloth tied with string, a label in your handwriting
  jarHome(p, o = {}) {
    B.jar(p, { lid: false, contents: o.tint ?? 0xa8401c, labelColor: 0xf6f0de });
    p.cyl('paint', 0.086, 0.074, 0.035, 0, 0.152, 0, { seg: 9, color: o.cloth ?? 0x2a5aa0 });
    for (let i = 0; i < 4; i++) p.box('paint', 0.03, 0.008, 0.03, Math.cos(i * 1.57 + 0.4) * 0.07, 0.15, Math.sin(i * 1.57 + 0.4) * 0.07, { color: 0xf2f0ea });  // the checks
    p.cyl('paint', 0.0755, 0.0755, 0.01, 0, 0.142, 0, { seg: 9, color: 0xd8c8a0 });                                                                   // the string
    p.box('paint', 0.045, 0.004, 0.007, 0, 0.065, 0.0745, { color: 0x2a3a6a });                                                                       // the handwriting
  },
  jarHomeGarlic(p, o = {}) { B.jarHome(p, { tint: o.tint, cloth: 0x6a8a3a }); p.sphere('paint', 0.028, 0, 0.2, 0, { color: 0xf2ece0, detail: 1, sy: 0.85 }); },
  jarHomeHoly(p, o = {}) { B.jarHome(p, { tint: o.tint, cloth: 0xe8d070 }); p.cyl('paint', 0.0715, 0.0715, 0.012, 0, 0.125, 0, { seg: 9, color: 0x2a4aa0 }); p.box('gold', 0.006, 0.03, 0.004, 0, 0.1, 0.073, { color: 0xe8c040 }); p.box('gold', 0.018, 0.006, 0.004, 0, 0.108, 0.073, { color: 0xe8c040 }); },
  // the Zacusca Unirii: a green ribbon and a brown one, crossed over the cloth
  jarUnity(p, o = {}) {
    B.jarHome(p, { tint: o.tint, cloth: 0xf0e8d8 });
    p.box('paint', 0.176, 0.006, 0.014, 0, 0.17, 0, { color: 0x2f7a2a });
    p.box('paint', 0.014, 0.006, 0.176, 0, 0.172, 0, { color: 0x86552a });
    p.cyl('paint', 0.0715, 0.0715, 0.012, 0, 0.12, 0, { seg: 9, color: 0x2f7a2a });
    p.cyl('paint', 0.0715, 0.0715, 0.012, 0, 0.105, 0, { seg: 9, color: 0x86552a });
  },
  // the Șapca's: a small jar of bulion with a red lid and a white cap printed on it
  jarBulion(p) {
    p.cyl('glass', 0.05, 0.047, 0.11, 0, 0, 0, { seg: 9, color: 0xdfeee8 });
    p.cyl('paint', 0.045, 0.043, 0.09, 0, 0.004, 0, { seg: 9, color: 0xb81e12 });
    p.cyl('paint', 0.046, 0.046, 0.022, 0, 0.108, 0, { seg: 9, color: 0xc8261a });
    p.box('paint', 0.05, 0.035, 0.005, 0, 0.04, 0.047, { color: 0xf4f0e6 });
    p.box('paint', 0.022, 0.01, 0.006, 0, 0.05, 0.049, { color: 0xc8261a });
  },
  ketchup(p) {
    p.geo('paint', lathe([[0, 0], [0.034, 0.004], [0.036, 0.14], [0.026, 0.17], [0.012, 0.18], [0, 0.18]], 9), 0, 0, 0, { color: 0xc8261a });
    p.cyl('paint', 0.014, 0.012, 0.04, 0, 0.18, 0, { seg: 8, color: 0xf2f2ec });
    p.box('paint', 0.05, 0.05, 0.005, 0, 0.07, 0.035, { color: 0xf4f0e6 });
  },
  bottleJuice(p, o = {}) {
    p.geo('glass', lathe([[0, 0], [0.036, 0.004], [0.038, 0.16], [0.018, 0.21], [0.016, 0.24], [0, 0.24]], 9), 0, 0, 0, { color: 0xdfeee8 });
    p.cyl('paint', 0.034, 0.034, 0.18, 0, 0.004, 0, { seg: 9, color: o.tint ?? 0xc8261a });
    p.cyl('paint', 0.018, 0.018, 0.02, 0, 0.24, 0, { seg: 8, color: 0xc8a040 });
  },
  bottleWine(p, o = {}) {
    p.geo('glass', lathe([[0, 0], [0.038, 0.004], [0.039, 0.2], [0.015, 0.25], [0.013, 0.31], [0, 0.31]], 9), 0, 0, 0, { color: 0x3a1a14 });
    p.cyl('paint', 0.036, 0.036, 0.19, 0, 0.006, 0, { seg: 9, color: o.tint ?? 0x9a1a14 });
    p.box('paint', 0.05, 0.06, 0.005, 0, 0.09, 0.039, { color: 0xf0e8c8 });
    p.cyl('paint', 0.015, 0.015, 0.03, 0, 0.29, 0, { seg: 8, color: 0x8a1a1a });
  },
  prajitura(p) {
    p.box('paint', 0.12, 0.004, 0.12, 0, 0, 0, { color: 0xf2f2ec });                    // the napkin
    p.box('paint', 0.08, 0.02, 0.06, 0, 0.004, 0, { color: 0xd8b070 });                  // sponge
    p.box('paint', 0.08, 0.012, 0.06, 0, 0.024, 0, { color: 0xb8241a });                 // bulion
    p.box('paint', 0.08, 0.02, 0.06, 0, 0.036, 0, { color: 0xd8b070 });
    p.box('paint', 0.082, 0.008, 0.062, 0, 0.056, 0, { color: 0xf6eee0 });               // icing
  },
  jarPatlageni(p) { B.jar(p, { contents: 0xd23a1e, lidColor: 0xc8261a, labelColor: 0xf4f0e6, ribbon: 0xe8c040 }); },
  jarGogonele(p) {
    p.cyl('glass', 0.095, 0.09, 0.24, 0, 0, 0, { seg: 9, color: 0xdfeee8 });
    p.cyl('paint', 0.088, 0.085, 0.2, 0, 0.004, 0, { seg: 9, color: 0xb8c070 });
    for (let i = 0; i < 6; i++) p.sphere('paint', 0.03, Math.cos(i * 1.1) * 0.05, 0.04 + (i % 3) * 0.06, Math.sin(i * 1.1) * 0.05, { color: 0x6a9a3a, detail: 1 });
    p.cyl('paint', 0.085, 0.085, 0.03, 0, 0.24, 0, { seg: 9, color: 0xc8261a });
  },
  packet(p, o = {}) { p.box('paint', 0.09, 0.12, 0.012, 0, 0, 0, { color: o.tint ?? 0xd8361c }); p.box('paint', 0.06, 0.04, 0.013, 0, 0.05, 0, { color: 0xf4f0e6 }); },
  sapcaCap(p) {
    p.sphere('cloth', 0.1, 0, 0.0, 0, { sy: 0.62, color: 0xc8261a });
    p.box('cloth', 0.15, 0.008, 0.09, 0, 0.004, 0.11, { color: 0xb01e14 });
    p.sphere('paint', 0.022, 0, 0.045, 0.085, { color: 0xe8341e, detail: 1 });
    p.cone('paint', 0.012, 0.012, 0, 0.065, 0.085, { seg: 5, color: 0x3a7a2a });
  },
  card(p, o = {}) { p.box('paint', 0.085, 0.002, 0.054, 0, 0, 0, { color: o.tint ?? 0xc8261a }); p.box('paint', 0.03, 0.0025, 0.03, -0.02, 0, 0, { color: 0xf4f0e6 }); },
  dossier(p) { p.box('paint', 0.24, 0.03, 0.32, 0, 0, 0, { color: 0x8a8a7a }); p.box('paint', 0.23, 0.026, 0.31, 0.004, 0.002, 0, { color: 0xe8e0c8 }); p.box('paint', 0.25, 0.006, 0.01, 0, 0.03, 0, { color: 0xd8c8a0 }); p.box('paint', 0.1, 0.002, 0.04, 0, 0.031, -0.08, { color: 0xf4f0e6 }); },
  certificate(p) { p.box('paint', 0.21, 0.002, 0.29, 0, 0, 0, { color: 0xe8dcb8, ry: 0.15 }); p.cyl('paint', 0.025, 0.025, 0.003, 0.05, 0.001, 0.09, { seg: 10, color: 0x6a3a8a }); },
  clipboardItem(p) { p.box('wood', 0.23, 0.008, 0.32, 0, 0, 0, { color: 0x8a6a3a }); p.box('paint', 0.21, 0.004, 0.29, 0, 0.008, 0.01, { color: 0xf4f0e6 }); p.box('metal', 0.09, 0.012, 0.03, 0, 0.01, -0.145, { color: 0xb8b8b4 }); },
  chainGold(p) { for (let i = 0; i < 9; i++) p.geo('gold', torus(0.012, 0.004, 3, 8), Math.cos(i * 0.7) * 0.05, 0.004, Math.sin(i * 0.7) * 0.05, { rx: i % 2 ? Math.PI / 2 : 0, ry: i * 0.7, color: 0xe8c040 }); p.sphere('gold', 0.018, 0.06, 0.006, 0, { color: 0xe8c040 }); },
  sling(p) {
    p.box('metal', 0.14, 0.012, 0.1, 0, 0.0, 0, { color: 0x4a4a48 });
    p.box('paint', 0.12, 0.014, 0.08, 0, 0.006, 0, { color: 0x1a1a1a });
    for (const s of [-1, 1]) for (let i = 0; i < 6; i++) p.geo('metal', torus(0.01, 0.003, 3, 6), s * (0.08 + i * 0.022), 0.006, 0, { ry: Math.PI / 2 * (i % 2), color: 0x6a6a68 });
  },
  trophyCauldron(p) {
    p.geo('gold', lathe([[0.001, 0.04], [0.06, 0.045], [0.1, 0.07], [0.115, 0.12], [0.11, 0.16], [0.1, 0.16]], 12), 0, 0, 0, { color: 0xe8c040 });
    for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI * 2; p.cyl('gold', 0.008, 0.006, 0.06, Math.cos(a) * 0.07, 0, Math.sin(a) * 0.07, { seg: 5, color: 0xd8b030 }); }
    for (const s of [-1, 1]) p.geo('gold', torus(0.025, 0.005, 3, 8, Math.PI), s * 0.115, 0.13, 0, { ry: Math.PI / 2, color: 0xe8c040 });
    p.box('paint', 0.06, 0.03, 0.004, 0, 0.1, 0.108, { color: 0x5a3a10 });
  },
  envelope(p) { p.box('paint', 0.23, 0.012, 0.16, 0, 0, 0, { color: 0xb8915a }); p.cyl('paint', 0.018, 0.018, 0.004, 0, 0.012, 0.03, { seg: 10, color: 0xa81a1a }); },
  bagPowder(p) { p.box('paint', 0.08, 0.11, 0.05, 0, 0, 0, { color: 0xd8c8a0 }); p.box('paint', 0.081, 0.02, 0.051, 0, 0.09, 0, { color: 0xc0301a }); },
  crateTomatoes(p, o = {}) {
    p.box('wood', 0.5, 0.06, 0.34, 0, 0, 0, { color: 0xb8925a });
    for (const s of [-1, 1]) { p.box('wood', 0.5, 0.18, 0.02, 0, 0.06, s * 0.16, { color: 0xc8a06a }); p.box('wood', 0.02, 0.18, 0.34, s * 0.24, 0.06, 0, { color: 0xc8a06a }); }
    for (let i = 0; i < 12; i++) p.sphere('paint', 0.045, -0.18 + (i % 4) * 0.12, 0.13, -0.09 + Math.floor(i / 4) * 0.09, { sy: 0.85, color: o.tint ?? 0xd02a1a, detail: 1 });
  },
  crateBottles(p, o = {}) {
    p.box('paint', 0.42, 0.2, 0.3, 0, 0, 0, { color: 0x6a8a4a });
    for (let i = 0; i < 12; i++) p.cyl('glass', 0.03, 0.03, 0.26, -0.15 + (i % 4) * 0.1, 0.05, -0.1 + Math.floor(i / 4) * 0.1, { seg: 7, color: o.tint ?? 0x5a1a14 });
  },
  megaphone(p) {
    p.cylC('paint', 0.12, 0.04, 0.3, 0, 0.12, 0, { rx: Math.PI / 2, seg: 10, color: 0xf2f0ea });
    p.box('paint', 0.04, 0.12, 0.05, 0, 0.0, -0.06, { color: 0x2a2a2a });
    p.cylC('paint', 0.122, 0.122, 0.02, 0, 0.12, 0.15, { rx: Math.PI / 2, seg: 10, color: 0xc8261a });
  },
  // the hot dog of the Șapca: a pink roll (tomato in the dough), a goose sausage, a zigzag of sauce (the tint)
  hotdog(p, o = {}) {
    p.box('paint', 0.07, 0.035, 0.17, 0, 0, 0, { color: 0xd88a6a });
    for (const s of [-1, 1]) p.box('paint', 0.022, 0.03, 0.17, s * 0.026, 0.03, 0, { color: 0xe09a78 });
    p.cylC('paint', 0.016, 0.016, 0.2, 0, 0.045, 0, { rx: Math.PI / 2, seg: 7, color: 0x9a5a34 });
    for (let i = 0; i < 6; i++) p.box('paint', 0.03, 0.006, 0.012, (i % 2 ? 0.008 : -0.008), 0.062, -0.075 + i * 0.03, { ry: i % 2 ? 0.6 : -0.6, color: o.tint ?? 0xc8261a });
  },
  // Benzinăria lui Petrișor: a scratch card, a canister of petrol, a car battery, a coffee from the machine
  lozCard(p) {
    p.box('paint', 0.1, 0.002, 0.065, 0, 0, 0, { color: 0xf2c418 });
    p.box('metal', 0.07, 0.0025, 0.026, 0.008, 0, -0.012, { color: 0xb8bcc0 });
    p.cyl('paint', 0.009, 0.009, 0.003, -0.032, 0, 0.018, { seg: 8, color: 0xe89aa8 });
    p.box('paint', 0.05, 0.0028, 0.008, 0.012, 0, 0.022, { color: 0xc8261a });
  },
  canister(p) {
    p.box('paint', 0.17, 0.44, 0.34, 0, 0, 0, { color: 0xb81e14 });
    for (const s of [-1, 1]) p.box('paint', 0.176, 0.03, 0.36, 0, 0.21, 0, { rx: s * 0.9, color: 0x981810, cast: false });
    for (const z of [-0.08, 0.04]) p.box('paint', 0.035, 0.06, 0.035, 0, 0.44, z, { color: 0xb81e14 });
    p.box('paint', 0.035, 0.03, 0.16, 0, 0.5, -0.02, { color: 0xb81e14 });
    p.cyl('metal', 0.022, 0.022, 0.05, 0, 0.44, 0.125, { seg: 7, color: 0x8a8a88 });
  },
  battery(p) {
    p.box('paint', 0.25, 0.18, 0.17, 0, 0, 0, { color: 0x1a1a1c });
    p.box('paint', 0.255, 0.02, 0.175, 0, 0.18, 0, { color: 0x2a2a2e });
    p.cyl('metal', 0.012, 0.012, 0.025, 0.09, 0.2, 0.05, { seg: 6, color: 0xc8261a });
    p.cyl('metal', 0.012, 0.012, 0.025, -0.09, 0.2, 0.05, { seg: 6, color: 0x3a3a3a });
    p.cyl('paint', 0.01, 0.01, 0.004, 0, 0.2, -0.03, { seg: 8, color: 0x3ac83a });
    p.box('paint', 0.12, 0.05, 0.004, 0, 0.08, 0.086, { color: 0xf2f2ec });
  },
  cupCoffee(p) {
    p.cyl('paint', 0.035, 0.027, 0.085, 0, 0, 0, { seg: 9, color: 0xf4f0e6 });
    p.cyl('paint', 0.032, 0.032, 0.004, 0, 0.078, 0, { seg: 9, color: 0x4a2a14 });
    p.box('paint', 0.03, 0.02, 0.002, 0, 0.04, 0.032, { color: 0x6a1a14 });
  },
  urn(p) {
    p.box('wood', 0.5, 0.4, 0.36, 0, 0, 0, { color: 0x6a4a2a });
    p.box('glass', 0.3, 0.22, 0.25, 0, 0.4, 0, { color: 0xd8e4ea });
    for (let i = 0; i < 5; i++) p.box('paint', 0.22, 0.006, 0.16, 0, 0.41 + i * 0.012, 0, { ry: i * 0.3, color: 0xf2eee4 });
    p.box('metal', 0.32, 0.02, 0.27, 0, 0.62, 0, { color: 0x6a6a68 });
    p.box('metal', 0.04, 0.06, 0.02, 0, 0.3, 0.19, { color: 0xc8a040 });
  },
};

// for the exporter (tools/export): the models of the story's items
export const STORY_ITEM_MODELS = ['jarHome', 'jarHomeGarlic', 'jarHomeHoly', 'jarUnity', 'jarBulion', 'ketchup', 'bottleJuice', 'bottleWine', 'prajitura', 'jarPatlageni', 'jarGogonele', 'packet', 'sapcaCap', 'card', 'dossier', 'certificate', 'clipboardItem', 'chainGold', 'sling', 'trophyCauldron', 'envelope', 'bagPowder', 'crateTomatoes', 'crateBottles', 'megaphone', 'urn', 'hotdog', 'lozCard', 'canister', 'battery', 'cupCoffee'];

// Returns a NEW Object3D (cloned from a cached prototype) for an item id.
export function itemMesh(id) {
  const def = ITEMS[id] || { model: 'box' };
  const key = def.model + '|' + (def.tint ?? '');
  let proto = cache.get(key);
  if (!proto) {
    const mb = new MeshBuilder();
    const p = new Placer(mb);
    (B[def.model] || B.box)(p, { tint: def.tint });
    proto = mb.build({ cast: true, recv: true });
    proto.userData.itemModel = def.model;
    cache.set(key, proto);
  }
  const m = proto.clone();
  return m;
}

export function modelExists(name) { return !!B[name]; }
