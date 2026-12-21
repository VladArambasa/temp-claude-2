// THE HOUSES THAT ARE ALWAYS LOCKED, from the inside. Their doors open only on a Sunday morning,
// from half past eight to a quarter to one, while the whole valley — Borcanu de Sus too, on the
// eight o'clock Rodac Trac — is at the Liturgy (systems/mass.js) and nobody locks anything:
// what is there to steal, the television? (world/hooks.js keeps the doors; systems/sundayHouses.js
// sends you out when they come back.) Each one is a peasant house (interiors.js), and each family
// keeps something of its own in it: papers, jars, grudges, and the keys of the cars (data/cars.js).
import * as THREE from 'three';
import { mkCell, peasantHouse } from './interiors.js';
import { signAt, jarProp, sack, crate } from './props.js';
import * as F from './furniture.js';
import { spawnItem, addActivator, addContainer } from '../systems/interaction.js';
import { G } from '../game.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);
const homeEnv = { ambient: 0xa89880, ground: 0x3a2a20, intensity: 1.15, fog: 0x0c0906, fogDensity: 0.01 };
// a sheet of paper on the kitchen side of the partition wall, or on the good room's side
const kitchenSign = (W, text, x = 0.7, y = 1.7, o = {}) => signAt(W, text, o.style ?? 'paper', o.w ?? 0.8, o.h ?? 0.6, x, y, 0.05, { px: 48, back: false, ...o });
const roomSign = (W, text, x = 0.8, y = 1.6, o = {}) => signAt(W, text, o.style ?? 'paper', o.w ?? 0.8, o.h ?? 0.6, x, y, -0.05, { px: 48, back: false, ry: PI, ...o });

// id: the cell; lot: the lot it belongs to (village.js LOTS, or sus.js SUS_LOTS with sus: true)
export const SUNDAY_HOUSES = [
  {
    id: 'house_gica', lot: 'gica', name: 'Casa lui Nea Gică', owner: 'gica',
    kitchenWall: 0xeae6d6, roomWall: 0xd8d0c0,
    chest: [['wallet', 1], ['newspaper', 2]], bufet: [['tuica', 1], ['plate', 1]], wardrobe: [['capFlat', 1], ['workJacket', 1]],
    build(W, cell, r) {
      // the wall of theories: clippings, and red wool between them
      const p = W.p;
      kitchenSign(W, 'ANTENA\n= RODAC TRAC\n= GUVERNUL', 0.35, 1.75, { w: 0.6, h: 0.45 });
      kitchenSign(W, 'BONUL 1989\nE ADEVĂRAT', 1.15, 1.45, { w: 0.5, h: 0.35 });
      kitchenSign(W, 'TURBO = 3', 1.25, 1.95, { w: 0.4, h: 0.22 });
      for (const [x0, y0, x1, y1] of [[0.35, 1.75, 1.15, 1.45], [0.35, 1.75, 1.25, 1.95], [1.15, 1.45, 1.25, 1.95]]) {
        const l = Math.hypot(x1 - x0, y1 - y0);
        p.box('paint', l, 0.008, 0.006, (x0 + x1) / 2, (y0 + y1) / 2, 0.065, { color: 0xc01818, rz: Math.atan2(y1 - y0, x1 - x0), cast: false });
      }
      const t = r.kt.top;
      item(cell, 'bookGica', t.x - 0.1, t.y, t.z, { owner: 'gica' });
      item(cell, 'newspaper', t.x + 0.35, t.y, t.z + 0.15);
      item(cell, 'radio', 2.6, 0.94, 0.6);
    },
  },
  {
    id: 'house_ileana', lot: 'ileana', name: 'Casa Babei Ileana', owner: 'ileana',
    kitchenWall: 0xf0ead8, roomWall: 0xe4d8c0,
    chest: [['doily', 2], ['lei1994', 1]], bufet: [['potato', 4], ['salt', 1]], wardrobe: [['batic', 1], ['opinci', 1]],
    build(W, cell, r) {
      const p = W.p;
      // potatoes: the kitchen is a store, the store is a kitchen
      for (const [x, z] of [[-1.6, 3.7], [-1.0, 3.75], [-1.3, 3.2]]) { p.push(x, 0, z, x * 2); sack(W, { color: 0xd8c8a0 }); p.pop(); }
      kitchenSign(W, 'CARTOFI\n2 LEI KG\n(1 LEU PT. CINE ÎNTREABĂ FRUMOS)', 0.7, 1.7, { style: 'cardboard', w: 0.8, h: 0.5 });
      const t = r.kt.top;
      for (let i = 0; i < 4; i++) item(cell, 'potato', t.x - 0.4 + i * 0.22, t.y, t.z + (i % 2 ? 0.15 : -0.12));
      item(cell, 'knife', t.x + 0.45, t.y, t.z);
    },
  },
  {
    id: 'house_veta', lot: 'veta', name: 'Casa Babei Veta', owner: 'veta',
    kitchenWall: 0xf2ece0, roomWall: 0xe8d4d0,
    chest: [['zacuscaUsturoi', 1], ['doily', 1]], bufet: [['egg', 6], ['garlic', 3]], wardrobe: [['batic', 2]],
    build(W, cell, r) {
      // the husband, in 1998, and on every voters' list since
      roomSign(W, 'IORGU\n1931 – 1998\n(VOTEAZĂ)', 0.6, 1.65, { style: 'paper', w: 0.5, h: 0.6 });
      kitchenSign(W, 'USTUROI LA ZACUSCĂ\nPENTRU DRUMUL DE NOAPTE', 0.7, 1.7, { w: 0.9, h: 0.4 });
      const t = r.kt.top;
      item(cell, 'garlic', t.x - 0.3, t.y, t.z);
      item(cell, 'garlic', t.x - 0.15, t.y, t.z + 0.15);
      item(cell, 'egg', t.x + 0.25, t.y, t.z - 0.1);
      item(cell, 'egg', t.x + 0.35, t.y, t.z + 0.05);
      item(cell, 'zacuscaUsturoi', 2.6, 0.94, 0.55, { owner: 'veta' });
    },
  },
  {
    id: 'house_pantelimon', lot: 'pantelimon', name: 'Casa lui Moș Pantelimon', owner: 'pantelimon',
    kitchenWall: 0xe4e0d0, roomWall: 0xd0d8c8,
    chest: [['wallet', 1], ['moneda1966', 1]], bufet: [['bottleEmpty', 3], ['bread', 1]], wardrobe: [['caciula', 1], ['cojoc', 1]],
    build(W, cell, r) {
      const t = r.kt.top;
      item(cell, 'bookPantelimon', t.x, t.y, t.z, { owner: 'pantelimon' });
      item(cell, 'bag', t.x + 0.4, t.y, t.z + 0.1);
      for (let i = 0; i < 5; i++) item(cell, 'bottleEmpty', -2.8 + (i % 3) * 0.2, 0, 0.9 + Math.floor(i / 3) * 0.25);
      kitchenSign(W, 'MAGAZINUL:\n8 – 20\n(LENI ZICE MÂINE)', 0.7, 1.7, { w: 0.6, h: 0.45 });
    },
  },
  {
    id: 'house_ionel', lot: 'ionel', name: 'Casa lui Ionel', owner: 'ionel',
    kitchenWall: 0xeae2ca, roomWall: 0xdcc8b0,
    chest: [['horseshoe', 2]], bufet: [['apple', 4], ['plate', 1]], wardrobe: [['rubberBoots', 1], ['workJacket', 1]],
    build(W, cell, r) {
      roomSign(W, 'FULGER\nLOCUL I\nRUSALII 1999', 0.6, 1.65, { style: 'board', w: 0.55, h: 0.55 });
      kitchenSign(W, 'OVĂZ: SÂMBĂTA\nFULGER NU MĂNÂNCĂ\nDUMINICA (POST)', 0.7, 1.7, { w: 0.8, h: 0.45 });
      const t = r.kt.top;
      item(cell, 'apple', t.x - 0.2, t.y, t.z);
      item(cell, 'apple', t.x, t.y, t.z + 0.15);
      item(cell, 'horseshoe', t.x + 0.35, t.y, t.z - 0.1);
    },
  },
  {
    id: 'house_tache', lot: 'tache', name: 'Casa lui Nea Tache', owner: 'tache',
    kitchenWall: 0xe0e6ea, roomWall: 0xd0dce4,
    chest: [['wallet', 1], ['doily', 1]], bufet: [['slanina', 1], ['plate', 2]], wardrobe: [['capFlat', 1]],
    build(W, cell, r) {
      // the other half of the fence's case files (Mitică's half is across it: interiors.js)
      kitchenSign(W, 'GARDUL — 40 CM\n(AI MEI)', 0.6, 1.7, { w: 0.8, h: 0.6 });
      const p = W.p;
      p.box('paint', 0.8, 0.02, 0.03, 1.55, 1.25, 0.07, { color: 0xe8c840, cast: false });          // a folding rule, nailed to the wall, open at 40
      const t = r.kt.top;
      item(cell, 'bookTache', t.x - 0.1, t.y, t.z, { owner: 'tache' });
      item(cell, 'newspaper', t.x + 0.35, t.y, t.z + 0.1);
    },
  },
  {
    id: 'house_geta', lot: 'geta', name: 'Casa Tantei Geta', owner: 'geta',
    kitchenWall: 0xeee6f0, roomWall: 0xe0d0e4,
    chest: [['doily', 3]], bufet: [['zacusca', 2], ['jarPickles', 1]], wardrobe: [['batic', 1], ['slippers', 1]],
    build(W, cell, r) {
      roomSign(W, 'CEAUNUL DE AUR\n2003\nLOCUL II', 0.6, 1.65, { style: 'board', w: 0.55, h: 0.55 });
      for (let i = 0; i < 6; i++) jarProp(W, -2.9 + i * 0.17, 0, 2.6, { contents: 0xa8401c });
      const t = r.kt.top;
      item(cell, 'bookGeta', t.x - 0.15, t.y, t.z, { owner: 'geta' });
      item(cell, 'eggplant', t.x + 0.3, t.y, t.z + 0.1);
      item(cell, 'pepperRed', t.x + 0.4, t.y, t.z - 0.15);
    },
  },
  {
    id: 'house_dobre', lot: 'westS1', name: 'Casa Familiei Dobre', owner: 'dobre',
    kitchenWall: 0xf0e4d0, roomWall: 0xdcbc92,
    chest: [['gooseFeather', 3], ['doily', 1]], bufet: [['egg', 4], ['plate', 2]], wardrobe: [['tracksuit', 1]],
    build(W, cell, r) {
      kitchenSign(W, 'GÂȘTELE DOBRE\nCAMPIOANE 1996\n(NU INTRAȚI ÎN CURTE)', 0.7, 1.7, { style: 'board', w: 0.8, h: 0.5 });
      const t = r.kt.top;
      item(cell, 'gooseFeather', t.x - 0.2, t.y, t.z);
      item(cell, 'egg', t.x + 0.2, t.y, t.z + 0.1);
    },
  },
  {
    id: 'house_sevastita', lot: 'westN2', name: 'Casa Tantei Sevastița', owner: 'sevastita',
    kitchenWall: 0xf2efe6, roomWall: 0xbcd4e6,
    chest: [['doily', 4], ['degetar', 1]], bufet: [['cozonac', 1], ['plate', 2]], wardrobe: [['batic', 1]],
    build(W, cell, r) {
      const p = W.p;
      // the sewing machine, under its doily, on its own table
      p.push(1.2, 0, -1.0, 0); p.box('wood', 0.9, 0.72, 0.5, 0, 0, 0, { color: 0x6a4428, col: true }); p.box('paint', 0.42, 0.28, 0.2, 0, 0.72, 0, { color: 0x1a1a1a }); p.box('cloth', 0.5, 0.02, 0.3, 0, 1.0, 0, { color: 0xf4f0e8, cast: false }); p.pop();
      for (let i = 0; i < 4; i++) item(cell, 'doily', -0.4 + i * 0.25, 0.01, -2.1);
      const t = r.kt.top;
      item(cell, 'degetar', t.x, t.y, t.z);
      kitchenSign(W, 'COMENZI DE MILIEURI\nLUNI – SÂMBĂTĂ', 0.7, 1.7, { w: 0.8, h: 0.4 });
    },
  },
  {
    id: 'house_popescu', lot: 'westS2', name: 'Casa Familiei Popescu', owner: 'popescu',
    kitchenWall: 0xf2efe6, roomWall: 0xe8e0d0,
    chest: [['lei1994', 1], ['doily', 1]], bufet: [['wine', 1], ['plate', 2]], wardrobe: [['tracksuit', 1]],
    build(W, cell, r) {
      // gone to Italy; the house waits, with a doily on the television
      roomSign(W, 'SALUTI DA TORINO!\nVENIM DE CRĂCIUN', 0.7, 1.6, { style: 'board', w: 0.7, h: 0.45 });
      kitchenSign(W, 'MAMA: UDĂ FLORILE\nMARȚEA ȘI VINEREA', 0.7, 1.7, { w: 0.8, h: 0.4 });
      W.p.box('cloth', 0.5, 0.01, 0.32, 2.75, 1.27, -1.2, { color: 0xf4f0e8, cast: false });
    },
  },
  {
    id: 'house_primar', lot: 'primar', name: 'Casa Primarului', owner: 'primar',
    kitchenWall: 0xf4ead8, roomWall: 0xf0dc9c,
    chest: [['wallet', 1], ['goldCoin', 1]], bufet: [['wine', 2], ['palinca', 1]], wardrobe: [['cojoc', 1], ['capFlat', 1]],
    build(W, cell, r) {
      const p = W.p;
      // the good room is better than other good rooms: a sofa, a portrait, a safe
      p.push(-0.2, 0, -1.4, PI); F.sofa(W); p.pop();
      roomSign(W, 'PRIMARUL\nPĂTLĂGEANU\n1990 – PREZENT', 0.9, 1.7, { style: 'board', w: 0.6, h: 0.7 });
      p.push(-2.75, 0, -1.9, PI / 2); p.box('metal', 0.55, 0.7, 0.5, 0, 0, 0, { color: 0x3a4a3a, col: true }); p.cyl('metal', 0.06, 0.06, 0.03, 0, 0.42, 0.26, { rx: PI / 2, color: 0xc8b070, seg: 10 }); p.pop();
      addContainer(cell, { id: 'house_primar:seif', name: 'Seiful Primarului', ro: 'Seiful', verb: 'Deschide', pos: V(-2.6, 0.45, -1.9), radius: 0.5, owner: 'primar', contents: [['cheiePrimar', 1], ['moneyPile', 2], ['bookPlicuri', 1]],
        onOpen: () => { if (!G.flags.primarSafeSeen) { G.flags.primarSafeSeen = true; G.ui.notify('The safe is open. It is Sunday, and the Mayor left for church in a hurry: he reads the Apostle.'); } } });
      kitchenSign(W, 'NU SE INTRĂ\nCU PLICURI\nÎN BUCĂTĂRIE', 0.7, 1.7, { w: 0.6, h: 0.45 });
      const t = r.kt.top;
      item(cell, 'wine', t.x - 0.2, t.y, t.z);
      item(cell, 'insignaPLM', t.x + 0.3, t.y, t.z + 0.1);
    },
  },
  {
    id: 'house_fanel', lot: 'eastN2', name: 'Casa lui Nea Fănel', owner: 'fanel',
    kitchenWall: 0xeae2ca, roomWall: 0xd8ccb0,
    chest: [['wallet', 1]], bufet: [['mamaliga', 1], ['plate', 1]], wardrobe: [['workJacket', 1]],
    build(W, cell, r) {
      kitchenSign(W, 'CEAUNUL\nNU SE SPALĂ\nCU DETERGENT', 0.7, 1.7, { style: 'hand', w: 0.6, h: 0.45 });
      const p = W.p;
      p.push(-2.5, 0.93, 3.4, 0); p.cyl('metal', 0.2, 0.15, 0.2, 0, 0, 0, { color: 0x1a1a1a, seg: 10 }); p.pop();     // a ceaun on the stove, seasoned since 1971
      const t = r.kt.top;
      item(cell, 'mamaliga', t.x, t.y, t.z);
    },
  },
  {
    id: 'house_stan', lot: 'eastS2', name: 'Casa Familiei Stan', owner: 'stan',
    kitchenWall: 0xf2ece4, roomWall: 0xe9c6b9,
    chest: [['doily', 2]], bufet: [['cheieStan', 1], ['plate', 2], ['beer', 2]], wardrobe: [['tracksuit', 1]],
    build(W, cell, r) {
      roomSign(W, 'DACIA 1300\nMÂNDRIA FAMILIEI\nUR 23 STN', 0.7, 1.6, { style: 'board', w: 0.7, h: 0.5 });
      const t = r.kt.top;
      item(cell, 'beer', t.x - 0.2, t.y, t.z);
      item(cell, 'seminte', t.x + 0.2, t.y, t.z + 0.1);
    },
  },
  // ---- Borcanu de Sus (they come down on the eight o'clock Rodac Trac)
  {
    id: 'house_pavel', lot: 'pavel', sus: true, name: 'Casa lui Moș Pavel', owner: 'pavel', ext: 'Borcanu de Sus',
    kitchenWall: 0xe8e0c8, roomWall: 0xd8c8a8,
    chest: [['jarHoney', 2], ['moneda1966', 1]], bufet: [['jarHoney', 1], ['bread', 1]], wardrobe: [['caciula', 1], ['cojoc', 1]],
    build(W, cell, r) {
      kitchenSign(W, 'MIERE\nDE SALCÂM\n1 BORCAN = 1 POVESTE', 0.7, 1.7, { style: 'hand', w: 0.6, h: 0.45 });
      roomSign(W, 'CALENDAR 1956', 0.6, 1.6, { style: 'paper', w: 0.45, h: 0.6 });
      const t = r.kt.top;
      item(cell, 'jarHoney', t.x - 0.1, t.y, t.z);
      item(cell, 'spoon', t.x + 0.2, t.y, t.z + 0.1);
      // the nail
      addActivator(cell, { pos: V(2.2, 1.1, 4.1), radius: 0.25, verb: 'Examinează Cuiul', sub: 'Pe dinăuntru', onUse() { G.ui.notify('The nail Moș Pavel locks his door with, from the inside. Today it is straight: he went to church. On every other day it is bent over, here, on the inside — and Moș Pavel is outside. There is no other door. You look at it for a while. It does not explain itself.'); G.flags.pavelNail = true; } });
    },
  },
  {
    id: 'house_ursu', lot: 'ursu', sus: true, name: 'Casa Familiei Ursu', owner: 'ursu', ext: 'Borcanu de Sus',
    kitchenWall: 0xe8dcc4, roomWall: 0xdcc4a4,
    chest: [['pelt', 1]], bufet: [['palinca', 1], ['plate', 2]], wardrobe: [['caciula', 1]],
    build(W, cell, r) {
      const p = W.p;
      // the bear on the floor (Ursu: the family, and the rug)
      p.box('cloth', 1.4, 0.03, 1.0, 0.6, 0, -2.0, { color: 0x4a3020, cast: false });
      p.sphere('cloth', 0.18, 0.6, 0.12, -1.55, { sx: 1, sy: 0.7, sz: 1.2, color: 0x3a2418 });
      kitchenSign(W, 'PLECAȚI LA BORCANU\nDE JOS. CU RODAC.\nNE ÎNTOARCEM.', 0.7, 1.7, { w: 0.8, h: 0.45 });
    },
  },
  {
    id: 'house_relu', lot: 'relu', sus: true, name: 'Casa lui Relu și Feri', owner: 'relu', ext: 'Borcanu de Sus',
    kitchenWall: 0xb8b4ac, roomWall: 0x9a968c,
    chest: [['moneyPile', 1], ['club', 1]], bufet: [['beer', 4]], wardrobe: [['tracksuit', 2]],
    build(W, cell, r) {
      const p = W.p;
      p.push(1.6, 0, -2.6, 0); crate(W, { s: 0.55 }); p.pop();
      kitchenSign(W, 'TOȚI DATOREAZĂ.\n— BANK-COR', 0.7, 1.7, { style: 'handRed', w: 0.7, h: 0.4 });
      const t = r.kt.top;
      item(cell, 'bookDatornici', t.x - 0.15, t.y, t.z, { owner: 'relu' });
      item(cell, 'cheieRelu', t.x + 0.3, t.y, t.z + 0.12, { owner: 'relu', uid: 'house_relu:carKey' });
      item(cell, 'beer', t.x + 0.45, t.y, t.z - 0.15);
    },
  },
  {
    id: 'house_viorica', lot: 'viorica', sus: true, name: 'Casa Asistentei Viorica', owner: 'viorica', ext: 'Borcanu de Sus',
    kitchenWall: 0xf4f4ee, roomWall: 0xf2efe6,
    chest: [['doily', 1]], bufet: [['ceaiMusetel', 2], ['algocalmin', 1]], wardrobe: [['batic', 1]],
    build(W, cell, r) {
      kitchenSign(W, 'DISPENSARUL:\n8 – 16\nACASĂ: TOT DISPENSAR', 0.7, 1.7, { w: 0.6, h: 0.45 });
      const t = r.kt.top;
      item(cell, 'bookViorica', t.x - 0.1, t.y, t.z, { owner: 'viorica' });
      item(cell, 'mushroom', t.x + 0.3, t.y, t.z + 0.1);
      item(cell, 'mushroom', t.x + 0.4, t.y, t.z - 0.1);
    },
  },
];

export const SUNDAY_BY_LOT = Object.fromEntries(SUNDAY_HOUSES.map((H) => [(H.sus ? 'sus:' : '') + H.lot, H.id]));
export const SUNDAY_IDS = new Set(SUNDAY_HOUSES.map((H) => H.id));

export function registerSundayHouses(cells) {
  for (const H of SUNDAY_HOUSES) {
    cells.register(mkCell(H.id, H.name, { owner: H.owner, env: homeEnv }, (W, cell) => {
      const r = peasantHouse(W, cell, { extName: H.ext ?? 'Borcanu de Jos', kitchenWall: H.kitchenWall, roomWall: H.roomWall, chest: H.chest, bufet: H.bufet, wardrobe: H.wardrobe });
      H.build?.(W, cell, r);
    }));
  }
}

void F;
