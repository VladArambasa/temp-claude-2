// Shared material library. Static geometry is merged per material, so keeping
// this list short keeps draw calls low. Colors come from vertex colors, which
// lets one plaster texture become every pastel house in the valley.
import * as THREE from 'three';
import { getTexture } from './textures.js';

const mats = new Map();
export const nightMaterials = []; // { mat, base, kind }

const DEFS = {
  plaster: { map: 'plaster' },
  plasterOld: { map: 'plasterOld' },
  wood: { map: 'wood' },
  woodH: { map: 'woodH' },
  logEnd: { map: 'logEnd' },
  roofTiles: { map: 'roofTiles' },
  tin: { map: 'tin' },
  eternit: { map: 'eternit' },
  brick: { map: 'brick' },
  concrete: { map: 'concrete' },
  panel: { map: 'panel' },
  cobble: { map: 'cobble' },
  stoneWall: { map: 'stoneWall' },
  asphalt: { map: 'asphalt' },
  dirt: { map: 'dirt' },
  bark: { map: 'bark' },
  birch: { map: 'birch' },
  leaves: { map: 'leaves' },
  needles: { map: 'needles' },
  carpet: { map: 'carpet' },
  carpetGreen: { map: 'carpetGreen' },
  embroidery: { map: 'embroidery' },
  oilcloth: { map: 'oilcloth' },
  wallRoller: { map: 'wallRoller' },
  floorBoards: { map: 'floorBoards' },
  linoleum: { map: 'linoleum' },
  kitchenTiles: { map: 'kitchenTiles' },
  stoveTiles: { map: 'stoveTiles' },
  metalRust: { map: 'metalRust' },
  metalPlate: { map: 'metalPlate' },
  rock: { map: 'rock' },
  hay: { map: 'hay' },
  fur: { map: 'fur' },
  stripes: { map: 'stripes' },
  floral: { map: 'floral' },
  plaid: { map: 'plaid' },
  newspaper: { map: 'newspaper' },
  sacks: { map: 'sacks' },
  rust: { map: 'rust' },
  soil: { map: 'soil' },
  bookCover: { map: 'bookCover' },
  bagPlastic: { map: 'bagPlastic' },
  posterOld: { map: 'posterOld' },
  fresco: { map: 'fresco' },
  icon: { map: 'icon' },
  crt: { map: 'crt', emissive: 0x334455, emissiveIntensity: 0.6 },
  door: { map: 'door' },
  picket: { map: 'picket', alphaTest: 0.5, side: THREE.DoubleSide },
  wireMesh: { map: 'wireMesh', alphaTest: 0.5, side: THREE.DoubleSide },
  wattle: { map: 'wattle' },
  wicker: { map: 'wicker' },
  lattice: { map: 'lattice', alphaTest: 0.5, side: THREE.DoubleSide },
  paint: {},
  cloth: {},
  skin: {},
  metal: {},
  window: { map: 'window', emissiveMap: 'windowEmissive', emissive: 0xffc070, night: 'window' },
  windowDark: { map: 'window' },
  windowIn: { map: 'window', emissiveMap: 'window', emissive: 0xd8e4f4, night: 'day' },
  lamp: { emissive: 0xffe0a0, night: 'lamp' },
  streetLamp: { emissive: 0xffd890, night: 'street' },     // the street lamps (world/streetLights.js)
  busLamp: { emissive: 0xfff0c8, night: 'headlight' },
  neon: { emissive: 0xff3a6a, night: 'neon' },
  candle: { emissive: 0xffb050, emissiveIntensity: 1.2 },
  fire: { emissive: 0xff7a20, emissiveIntensity: 1.6 },
  lace: { map: 'lace', alphaTest: 0.5, side: THREE.DoubleSide },
  grass: { map: 'grassBlade', alphaTest: 0.45, side: THREE.DoubleSide },
  flowers: { map: 'flowers', alphaTest: 0.45, side: THREE.DoubleSide },
  sunflower: { map: 'sunflowerFace', alphaTest: 0.45, side: THREE.DoubleSide },
  water: { map: 'water', transparent: true, opacity: 0.86 },
  glass: { transparent: true, opacity: 0.38, depthWrite: false },
  gold: { emissive: 0x553300, emissiveIntensity: 0.4 },
  jarRows: { map: 'jarRows' },
  glowGreen: { emissive: 0x58e030, emissiveIntensity: 0.9 },
  // the night (systems/night.js): Turbo's underglow, the pink of the Clinica Roz
  glowViolet: { emissive: 0x7a3aff, emissiveIntensity: 1.1 },
  glowPink: { emissive: 0xff4aa8, emissiveIntensity: 0.9 },
};

export function getMaterial(key) {
  let m = mats.get(key);
  if (m) return m;
  const d = DEFS[key];
  if (!d) throw new Error('Unknown material: ' + key);
  const opts = { color: 0xffffff, vertexColors: true };
  if (d.map) opts.map = getTexture(d.map);
  if (d.emissiveMap) opts.emissiveMap = getTexture(d.emissiveMap);
  if (d.emissive !== undefined) opts.emissive = new THREE.Color(d.emissive);
  if (d.emissiveIntensity !== undefined) opts.emissiveIntensity = d.emissiveIntensity;
  if (d.alphaTest) opts.alphaTest = d.alphaTest;
  if (d.side) opts.side = d.side;
  if (d.transparent) { opts.transparent = true; opts.opacity = d.opacity ?? 1; }
  if (d.depthWrite === false) opts.depthWrite = false;
  m = new THREE.MeshLambertMaterial(opts);
  m.name = key;
  if (d.night) {
    m.emissiveIntensity = 0;
    nightMaterials.push({ mat: m, kind: d.night });
  }
  mats.set(key, m);
  return m;
}

export function hasMaterial(key) { return !!DEFS[key] || mats.has(key); }

// Register a ready-made material under a key (used for the sign atlas).
export function registerMaterial(key, material, night = null) {
  material.name = key;
  mats.set(key, material);
  if (night) nightMaterials.push({ mat: material, kind: night });
  return material;
}

// A material for one-off meshes that do not use vertex colors.
export function plainMaterial(color, extra = {}) {
  return new THREE.MeshLambertMaterial({ color, ...extra });
}

// Night lighting for windows, lamps and the tavern's proud neon sign.
// level: 0 (day) .. 1 (full night). powerOn: village generator works.
export function updateNightMaterials(level, powerOn, t, streetOn = false) {
  for (const n of nightMaterials) {
    if (n.kind === 'window') n.mat.emissiveIntensity = level * 0.95;
    else if (n.kind === 'day') n.mat.emissiveIntensity = (1 - level) * 0.85 + 0.05;
    else if (n.kind === 'lamp') n.mat.emissiveIntensity = powerOn ? 0.3 + level * 1.4 : 0;
    else if (n.kind === 'street') n.mat.emissiveIntensity = streetOn ? level * 1.7 : 0;     // the photocell: only in the dark
    else if (n.kind === 'headlight') n.mat.emissiveIntensity = 0.25 + level * 1.6;
    else if (n.kind === 'neon') {
      const flicker = (Math.sin(t * 37) > 0.97 || Math.sin(t * 3.1 + 1) > 0.995) ? 0.25 : 1;
      n.mat.emissiveIntensity = powerOn ? (0.6 + level * 1.4) * flicker : 0.05;
    }
  }
}
