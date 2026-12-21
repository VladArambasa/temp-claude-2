// BORCANU DE JOS. The houses, lots, square, poles, signs and yards.
// Lots are defined relative to the street: local +z points at the street,
// local x runs along it, and the yard extends to negative z.
import * as THREE from 'three';
import * as P from './props.js';
import { SUNDAY_BY_LOT, SUNDAY_HOUSES } from './sundayHouses.js';
import { PAL } from './props.js';
import { signAt } from './props.js';
import { RNG } from '../engine/rng.js';
import { ZONES, ROADS, riverZ, distToSegment, inJos, keepClear } from './layout.js';
import { resamplePolyline } from './terrain.js';
import { buildPropGroup } from './propgroup.js';
import { G } from '../game.js';

const R = new RNG(1977);
const PI = Math.PI;

// ---------------------------------------------------------------- lot data
// side: W/E of the main road (x=0), N/S of an east-west road. origin = street fence point.
export const LOTS = [
  // main road, west side (facing east)
  { id: 'gica', side: 'W', at: 31, w: 20, d: 24, house: { w: 9, d: 7, roof: 'eternit', porch: { side: 'front' } }, owner: 'gica', interior: null, gate: 'small', fence: 'picket', extras: ['woodpile', 'outhouse', 'coop'] },
  { id: 'floarea', side: 'W', at: 60, w: 30, d: 54, yardD: 26, house: { w: 11, d: 7.5, roof: 'tiles', porch: { side: 'front' }, wall: 0xf2efe6, band: 0x4f7fae }, owner: 'floarea', interior: 'house_floarea', gate: 'big', fence: 'boards', extras: ['well', 'woodpile', 'coop', 'pergola', 'laundry'] },
  { id: 'maria', side: 'W', at: 88, w: 22, d: 30, house: { w: 10, d: 7, roof: 'tinRust', porch: { side: 'front' }, wall: 0xa3c8dc, band: 0x3a5a8a }, owner: 'maria', interior: 'house_maria', gate: 'small', fence: 'picket', fenceColor: 0x5a7aa8, extras: ['jarShed', 'outhouse', 'garden', 'bench'] },
  { id: 'ileana', side: 'W', at: 113, w: 22, d: 28, house: { w: 9, d: 7, roof: 'tiles', wall: 0xf0dc9c, band: 0x7a5a38 }, owner: 'ileana', interior: null, gate: 'big', fence: 'wattle', extras: ['haystack', 'woodpile', 'bench', 'trough'] },
  { id: 'abandoned', side: 'W', at: 137, w: 20, d: 24, house: { w: 8, d: 6.5, roof: 'tinRust', wallMat: 'plasterOld', wall: 0xd8d0b8, band: 0x8a7a68, lit: 0 }, owner: null, interior: 'house_abandoned', gate: 'none', fence: 'wattle', broken: true, extras: ['deadTree', 'cart'] },
  { id: 'veta', side: 'W', at: -49, w: 18, d: 24, house: { w: 8.5, d: 7, roof: 'tin', porch: { side: 'front' }, wall: 0xe9c6b9 }, owner: 'veta', interior: null, gate: 'small', fence: 'picket', extras: ['woodpile', 'bench', 'garden'] },
  { id: 'pantelimon', side: 'W', at: -110, w: 22, d: 26, house: { w: 9, d: 7, roof: 'eternit', wall: 0xc9dcb4 }, owner: null, interior: null, gate: 'big', fence: 'boards', extras: ['haystack', 'coop', 'woodpile'] },
  // main road, east side (facing west)
  { id: 'ionel', side: 'E', at: 55, w: 24, d: 30, house: { w: 9, d: 7, roof: 'tiles', wall: 0xeae2ca, band: 0xa84a3a }, owner: 'ionel', interior: null, gate: 'big', fence: 'boards', extras: ['stable', 'haystack', 'woodpile'] },
  { id: 'brickhouse', side: 'E', at: 86, w: 22, d: 24, house: null, owner: null, interior: null, gate: 'none', fence: 'none', extras: ['unfinished'] },
  { id: 'vasile', side: 'E', at: 110, w: 22, d: 26, house: { w: 9.5, d: 7, roof: 'tin', porch: { side: 'front' }, wall: 0xc9dcb4, band: 0x6f925a, dish: true }, owner: 'vasile', interior: 'house_vasile', gate: 'small', fence: 'boards', fenceColor: 0x8a6a48, extras: ['car', 'woodpile', 'doghouse', 'garden'] },
  { id: 'costel', side: 'E', at: -61, w: 22, d: 24, house: null, owner: 'costel', interior: 'garage_costel', gate: 'slide', gateX: -2.2, gateW: 8, fence: 'concrete', extras: ['garage'] },
  // laneNW, north side (facing south)
  { id: 'mitica', side: 'N', road: -64, at: -20, w: 24, d: 26, skipSides: [3], house: { w: 9, d: 7, roof: 'tiles', porch: { side: 'front' }, wall: 0xf0dc9c, band: 0x4f7fae }, owner: 'mitica', interior: 'house_mitica', gate: 'small', fence: 'picket', fenceColor: 0x6a9a6a, extras: ['woodpile', 'garden', 'bench'] },
  { id: 'tache', side: 'N', road: -67, at: -44, w: 24, d: 26, house: { w: 9, d: 7, roof: 'tiles', porch: { side: 'front' }, wall: 0xd6e0e8, band: 0xa84a3a }, owner: 'tache', interior: null, gate: 'small', fence: 'picket', fenceColor: 0xc8a870, extras: ['woodpile', 'coop', 'bench'] },
  { id: 'geta', side: 'S', road: -66, at: -72, w: 22, d: 22, house: { w: 8.5, d: 7, roof: 'eternit', wall: 0xe6e6d6 }, owner: 'geta', interior: null, gate: 'small', fence: 'picket', extras: ['bench', 'garden', 'laundry'] },
  // west road (z ~ 0)
  { id: 'ceapa', side: 'N', road: -1, at: -50, w: 22, d: 24, house: null, owner: 'ceapa', interior: 'tower_ceapa', gate: 'small', fence: 'wire', extras: ['tower'] },
  { id: 'westS1', side: 'S', road: 3, at: -54, w: 20, d: 22, house: { w: 8.5, d: 7, roof: 'tin', wall: 0xdcbc92 }, owner: null, interior: null, gate: 'big', fence: 'boards', extras: ['woodpile', 'haystack'] },
  { id: 'westN2', side: 'N', road: -2, at: -82, w: 22, d: 24, house: { w: 9, d: 7, roof: 'tiles', wall: 0xbcd4e6 }, owner: null, interior: null, gate: 'big', fence: 'wattle', extras: ['coop', 'woodpile', 'cart'] },
  { id: 'westS2', side: 'S', road: 4, at: -84, w: 22, d: 22, house: { w: 9, d: 7, roof: 'eternit', wall: 0xf2efe6 }, owner: null, interior: null, gate: 'small', fence: 'picket', extras: ['garden', 'well'] },
  // east road
  { id: 'primar', side: 'N', road: -1, at: 56, w: 24, d: 24, house: { w: 10, d: 7.5, roof: 'tin', roofColor: 0x9a3a2a, floors: 2, wall: 0xf0dc9c, band: 0xa84a3a, dish: true }, owner: 'primar', interior: null, gate: 'big', fence: 'metal', extras: ['car', 'garden'] },
  { id: 'eastN2', side: 'N', road: 2, at: 86, w: 24, d: 22, house: { w: 9, d: 7, roof: 'tiles', wall: 0xeae2ca }, owner: null, interior: null, gate: 'big', fence: 'boards', extras: ['woodpile', 'haystack', 'coop'] },
  { id: 'eastS1', side: 'S', road: 5, at: 60, w: 22, d: 24, house: null, owner: null, interior: null, gate: 'none', fence: 'none', extras: ['unfinished2'] },
  { id: 'eastS2', side: 'S', road: 8, at: 88, w: 24, d: 22, house: { w: 9, d: 7, roof: 'tin', wall: 0xe9c6b9 }, owner: null, interior: null, gate: 'small', fence: 'metal', extras: ['car', 'woodpile', 'laundry'] },
];

function lotFrame(L) {
  // returns origin x,z and rotation so that local +z faces the street
  switch (L.side) {
    case 'W': return { x: -6.6, z: L.at, rot: PI / 2 };
    case 'E': return { x: 6.6, z: L.at, rot: -PI / 2 };
    case 'N': return { x: L.at, z: L.road - 3.2, rot: 0 };
    case 'S': return { x: L.at, z: L.road + 3.2, rot: PI };
  }
  return { x: 0, z: 0, rot: 0 };
}

// local (lx,lz) of a lot -> world
export function lotToWorld(L, lx, lz) {
  const f = lotFrame(L);
  const c = Math.cos(f.rot), s = Math.sin(f.rot);
  return { x: f.x + lx * c + lz * s, z: f.z - lx * s + lz * c, rot: f.rot };
}

// Painter for the ground texture: yards of packed earth.
export function paintYards(ctx) {
  for (const L of LOTS) {
    const pts = [[-L.w / 2, 0], [L.w / 2, 0], [L.w / 2, -L.d], [-L.w / 2, -L.d]].map(([a, b]) => lotToWorld(L, a, b));
    ctx.fillStyle = 'rgba(120,108,74,0.45)';
    ctx.beginPath(); ctx.moveTo(pts[0].x, pts[0].z); for (const p of pts) ctx.lineTo(p.x, p.z); ctx.closePath(); ctx.fill();
    if ((L.extras || []).includes('garden')) {
      const gz = -(L.yardD ?? L.d) + 6, gw = Math.min(L.w - 6, 12);
      const g = [[-gw / 2, gz - 2.8], [gw / 2, gz - 2.8], [gw / 2, gz + 2.8], [-gw / 2, gz + 2.8]].map(([a, b]) => lotToWorld(L, a, b));
      ctx.fillStyle = '#5a4430';
      ctx.beginPath(); ctx.moveTo(g[0].x, g[0].z); for (const q of g) ctx.lineTo(q.x, q.z); ctx.closePath(); ctx.fill();
    }
    // a packed dirt path from the gate to the door
    const a = lotToWorld(L, L.gateX ?? -L.w / 2 + 3, 0), b = lotToWorld(L, -L.w / 2 + 3, -8);
    ctx.strokeStyle = 'rgba(140,118,84,0.8)'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(a.x, a.z); ctx.lineTo(b.x, b.z); ctx.stroke();
  }
  // square paving underlay and public places
  ctx.fillStyle = 'rgba(130,120,100,0.6)';
  ctx.fillRect(-40, -46, 22, 24);   // in front of the cămin
  ctx.fillRect(18, -20, 22, 20);    // primărie forecourt
  ctx.fillRect(-40, -20, 22, 40);   // tavern & shop forecourt
}

// ---------------------------------------------------------------- builders
export function buildVillage(W, veg) {
  const doors = W.doors;
  for (const L of LOTS) buildLot(W, veg, L, doors);
  buildSquare(W, veg, doors);
  buildChurch(W, doors);
  buildCemetery(W, veg);
  buildRoadside(W, veg);
  buildFields(W, veg);
  buildPoles(W);
  buildBridges(W);
  buildViewpoint(W, veg);
}

function buildLot(W, veg, L, doors) {
  const p = W.p;
  const f = lotFrame(L);
  const gy = W.ground(f.x, f.z);
  const hw = L.w / 2;
  // fences around the lot. The fence builder takes WORLD coordinates, so it runs
  // before entering the lot's local frame.
  const gateX = L.gateX ?? (L.gate === 'big' ? hw - 3.4 : hw - 2.4);
  const gateW = L.gate === 'big' ? 4.6 : L.gate === 'small' ? 1.6 : L.gate === 'slide' ? (L.gateW ?? 7) : 0;
  if (L.fence !== 'none') {
    const corners = [[-hw, 0], [hw, 0], [hw, -L.d], [-hw, -L.d], [-hw, 0]].map(([a, b]) => { const w = lotToWorld(L, a, b); return [w.x, w.z]; });
    const gaps = [];
    if (gateW) gaps.push({ i: 0, at: (gateX + hw) / L.w, w: gateW });
    if (L.broken) { gaps.push({ i: 1, at: 0.4, w: 5 }); gaps.push({ i: 0, at: 0.25, w: 3 }); }
    for (const sk of L.skipSides || []) gaps.push({ i: sk, at: 0.5, w: 999 });
    P.fence(W, corners, L.fence, { gaps, color: L.fenceColor });
  }
  p.push(f.x, gy, f.z, f.rot);
  if (L.fence !== 'none') {
    // gate object (lot-local)
    if (gateW) {
      p.push(gateX, W.ground(lotToWorld(L, gateX, 0).x, lotToWorld(L, gateX, 0).z) - gy, 0, 0);
      if (L.gate === 'big') P.bigGate(W, 4.4, { color: R.pick([0x7a5636, 0x5a6a7a, 0x6a4a2a]) });
      else if (L.gate === 'slide') slidingGate(W, gateW);
      else {
        // small open gate leaf
        p.push(-0.75, 0, 0, -1.2);
        p.box(L.fence === 'metal' ? 'tin' : 'wood', 1.4, 1.3, 0.05, 0.7, 0.1, 0, { color: L.fenceColor ?? 0x7a6a50, tm: 1.2 });
        p.pop();
      }
      p.pop();
    }
  }
  // house
  let info = null;
  if (L.house) {
    const H = L.house;
    const setback = L.setback ?? 4.5;
    const hx = -hw + H.w / 2 + 2.5;
    const hz = -setback - H.d / 2;
    const y = W.groundMin(lotToWorld(L, hx, hz).x, lotToWorld(L, hx, hz).z, f.rot, H.w, H.d) - gy;
    p.push(hx, y, hz, 0);
    info = P.house(W, { ...H, door: { side: 'front', at: H.w / 2 - 1.6 }, windows: { front: 3, back: 2, left: 1, right: 1 }, shutters: R.chance(0.4) ? R.pick([0x3a6aa0, 0x6a8a4a, 0x8a5a30]) : null });
    p.pop();
    // (a house that is always locked has an inside too, open on Sunday mornings: world/sundayHouses.js)
    const sun = !L.interior && SUNDAY_BY_LOT[L.id];
    if (info.door) doors.push({ lot: L.id, pos: info.door.pos, spawn: info.door.spawn, yawIn: info.door.yawIn, interior: L.interior || sun || null, sunday: !!sun, owner: L.owner ?? SUNDAY_OWNER[L.id] ?? null, name: houseName(L) });
    L.anchor = info.anchor;
    // a walnut in the front yard, often
    if (R.chance(0.65)) { const t = lotToWorld(L, -hw + 2.2, -2.2); veg.tree('walnut', t.x, t.z, W.ground(t.x, t.z), { s: R.range(0.7, 0.95) }); }
  }
  // extras in local lot coordinates (behind the house)
  const ex = L.extras || [];
  let slot = 0;
  const backZ = -(L.yardD ?? L.d) + 3;
  const put = (lx, lz, rot, fn, o = {}) => {
    const w = lotToWorld(L, lx, lz);
    p.push(lx, W.ground(w.x, w.z) - gy, lz, rot);
    const r = fn(W, o);
    p.pop();
    return r;
  };
  for (const e of ex) {
    const sx = hw - 3 - (slot % 3) * 5.5, sz = backZ + 2 + Math.floor(slot / 3) * 5;
    switch (e) {
      case 'woodpile': put(-hw + 2, backZ + 6 + slot, PI / 2, P.woodpile, { w: R.range(2, 3), h: R.range(1.1, 1.6) }); break;
      case 'outhouse': put(-hw + 1.5, backZ + 0.5, 0, P.outhouse); break;
      case 'coop': put(sx, sz, R.next() * 0.4, P.coop); break;
      case 'well': put(hw - 4, -L.d * 0.45, 0, P.well); break;
      case 'haystack': put(sx, backZ + 1, 0, P.haystack, { s: R.range(0.8, 1.1) }); break;
      case 'doghouse': put(hw - 2.2, -3, -PI / 2, P.doghouse); break;
      case 'trough': put(sx, sz, 0.3, P.trough); break;
      case 'laundry': put(0, backZ + 5, 0, (w) => P.laundryLine(w, 5)); break;
      case 'pergola': put(hw - 4, -6, 0, (w) => P.pergola(w, 4, 3.5)); break;
      case 'bench': put(-hw + 2.5, 1.2, 0, P.bench); break;
      case 'car': {
        // the family car is not in the yard any more: it is on the road verge in front, where it can be
        // driven from (entities/car.js, data/cars.js). Its colour comes out of the same dice as before.
        R.next(); const rust = R.chance(0.3); const color = W.rng.pick(PAL.cars);
        (W.carLooks || (W.carLooks = {}))[L.id] = { color, rust };
        break;
      }
      case 'cart': put(sx, sz, 0.6, P.cart, { hay: R.chance(0.5) }); break;
      case 'garden': { const w = lotToWorld(L, 0, backZ + 3); p.push(0, W.ground(w.x, w.z) - gy, backZ + 3, 0); P.gardenBed(W, Math.min(L.w - 6, 12), 5.6, 'mixed'); p.pop(); break; }
      case 'deadTree': { const t = lotToWorld(L, 0, -L.d * 0.6); veg.tree('dead', t.x, t.z, W.ground(t.x, t.z)); break; }
      case 'jarShed': {
        // Maria's shed. It contains exactly one hundred empty jars.
        const w = lotToWorld(L, hw - 3.5, backZ + 3);
        p.push(hw - 3.5, W.ground(w.x, w.z) - gy, backZ + 3, 0);
        P.shed(W, { w: 3.6, d: 3, h: 2.3, color: 0x8a6c4c, door: false });
        p.pop();
        L.jarShed = { x: w.x, z: w.z, rot: f.rot, y: W.ground(w.x, w.z) };
        break;
      }
      case 'stable': {
        put(hw - 4.5, backZ + 4, 0, P.shed, { w: 6, d: 4, h: 2.6, color: 0x7a5a3a, roof: 'tiles', roofColor: 0xc07050 });
        break;
      }
      case 'unfinished': case 'unfinished2': {
        // the unfinished brick house: rebar on top, hope inside
        const w = lotToWorld(L, -2, -9);
        p.push(-2, W.ground(w.x, w.z) - gy, -9, 0);
        unfinishedHouse(W, e === 'unfinished2');
        p.pop();
        break;
      }
      case 'garage': {
        const w = lotToWorld(L, -2, -8);
        p.push(-2, W.ground(w.x, w.z) - gy, -8, 0);
        const g = garage(W);
        p.pop();
        doors.push({ lot: L.id, pos: g.pos, spawn: g.spawn, yawIn: g.yawIn, interior: L.interior, owner: L.owner, name: 'Vulcanizare Costel' });
        // inside the gate, facing the road: where Costel pushes the Dacia once she has an engine
        W.costelGate = lotToWorld(L, L.gateX ?? 0, -2.5);
        break;
      }
      case 'tower': {
        const w = lotToWorld(L, 0, -11);
        p.push(0, W.ground(w.x, w.z) - gy, -11, 0);
        const t = ceapaTower(W);
        p.pop();
        doors.push({ lot: L.id, pos: t.pos, spawn: t.spawn, yawIn: t.yawIn, interior: L.interior, owner: L.owner, name: 'Turnul Doctorului Ceapă' });
        L.anchor = t.anchor;
        break;
      }
    }
    slot++;
  }
  // gate signs
  if (L.owner && R.chance(0.45) && L.fence !== 'none' && L.fence !== 'wire') {
    signAt(W, 'ATENȚIE\nCÂINE RĂU', R.chance(0.5) ? 'handRed' : 'white', 0.62, 0.42, gateX - (gateW / 2 + 0.6), 1.45, 0.12, { px: 48 });
  }
  if (L.id === 'ileana') signAt(W, 'VÂND CARTOFI', 'cardboard', 1.1, 0.5, gateX - 3.2, 1.0, 0.15, { px: 48 });
  if (L.id === 'gica') signAt(W, 'ȚUICĂ DE CASĂ', 'hand', 1.2, 0.42, 3, 1.25, 0.15, { px: 48 });
  if (L.id === 'veta') signAt(W, 'VÂND OUĂ\nși sfaturi', 'cardboard', 0.9, 0.55, -3, 1.1, 0.15, { px: 48 });
  if (L.id === 'mitica') signAt(W, 'GARDUL ESTE\nAL MEU', 'handRed', 1.0, 0.55, -hw + 1.2, 1.35, 0.15, { px: 48 });
  if (L.id === 'tache') signAt(W, 'NU, ESTE\nAL MEU', 'handRed', 1.0, 0.55, hw - 1.2, 1.35, 0.15, { px: 48 });
  if (L.id === 'maria') signAt(W, 'NU PARCAȚI', 'white', 0.8, 0.3, -hw + 4, 1.0, 0.15, { px: 40 });
  p.pop();
}

// the families of the lots with no named owner (the Sunday houses' contents belong to them)
const SUNDAY_OWNER = Object.fromEntries(SUNDAY_HOUSES.filter((H) => !H.sus).map((H) => [H.lot, H.owner]));

function houseName(L) {
  const names = {
    floarea: 'Casa Doamnei Floarea', maria: 'Casa Mariei', vasile: 'Casa lui Vasile', mitica: 'Casa lui Nea Mitică',
    abandoned: 'Casa Părăsită', gica: 'Casa lui Nea Gică', ileana: 'Casa Babei Ileana', veta: 'Casa Babei Veta',
    tache: 'Casa lui Nea Tache', geta: 'Casa Tantei Geta', primar: 'Casa Primarului', ionel: 'Casa lui Ionel',
    pantelimon: 'Casa lui Moș Pantelimon', westS1: 'Casa Familiei Dobre', westN2: 'Casa Tantei Sevastița', westS2: 'Casa Familiei Popescu',
    eastN2: 'Casa lui Nea Fănel', eastS2: 'Casa Familiei Stan',
  };
  return names[L.id] || 'O casă';
}

export function unfinishedHouse(W, variant) {
  const p = W.p;
  const w = variant ? 10 : 9, d = 8;
  p.box('concrete', w + 0.3, 0.6, d + 0.3, 0, -0.3, 0, { color: 0x9a968c, col: true });      // (the floor you step up onto)
  // ground floor brick walls, with real holes where the windows and the door will go
  for (const [x, z, ww, dd] of [[0, -d / 2, w, 0.3], [w / 2, 0, 0.3, d - 0.3], [-w / 2, 0, 0.3, d - 0.3]]) {
    p.box('brick', ww, 2.8, dd, x, 0.3, z, { tm: 1.2, col: true });
  }
  const holes = [[-3.0, -1.8, 1.2, 2.3], [-0.05, 1.05, 0.3, 2.3], [1.8, 3.0, 1.2, 2.3]];      // x0, x1, y0, y1
  const piece = (x0, x1, y0, y1, col) => { if (x1 - x0 > 0.01 && y1 - y0 > 0.01) p.box('brick', x1 - x0, y1 - y0, 0.3, (x0 + x1) / 2, y0, d / 2, { tm: 1.2, col }); };
  let cur = -w / 2;
  for (const [x0, x1, y0, y1] of holes) {
    piece(cur, x0, 0.3, 3.1, true);
    piece(x0, x1, 0.3, y0, true);
    piece(x0, x1, y1, 3.1, false);
    // a rough concrete lintel over each hole
    p.box('concrete', x1 - x0 + 0.3, 0.2, 0.32, (x0 + x1) / 2, y1, d / 2, { color: 0x9a968c, cast: false });
    cur = x1;
  }
  piece(cur, w / 2, 0.3, 3.1, true);
  // inside: bare concrete, a bucket, and the bricks for the next forty years
  p.box('concrete', w - 0.4, 0.03, d - 0.4, 0, 0.3, 0, { color: 0x8a867c, cast: false });
  p.push(-2.2, 0.3, -2.2, 0.3); P.brickPile(W); p.pop();
  p.cyl('paint', 0.16, 0.13, 0.3, 2.6, 0.3, -2.6, { color: 0x3a3a38, seg: 8, col: true });
  p.box('concrete', w + 0.2, 0.25, d + 0.2, 0, 3.1, 0, { color: 0xa8a49a, col: true });
  if (!variant) {
    // second floor started in 1998, finished never
    p.box('brick', w, 1.2, 0.3, 0, 3.35, d / 2, { tm: 1.2 });
    p.box('brick', 0.3, 0.8, d, -w / 2, 3.35, 0, { tm: 1.2 });
  }
  // rebar forest
  for (let i = 0; i < 10; i++) {
    const x = -w / 2 + 0.2 + (i % 5) * (w - 0.4) / 4, z = i < 5 ? d / 2 - 0.15 : -d / 2 + 0.15;
    p.cyl('metalRust', 0.02, 0.02, 1.6, x, 3.35, z, { seg: 3, cast: false });
  }
  p.push(w / 2 + 2.5, 0, 2, 0.4); P.brickPile(W); p.pop();
  // the inevitable: a satellite dish already installed
  P.satelliteDish(W, -w / 2 - 0.1, 2.4, 1);
}

// A wide opening in a concrete fence: two pillars, a rail in the ground and a sliding
// leaf of welded sheet, pushed open along the inside of the fence (towards +x).
function slidingGate(W, w) {
  const p = W.p;
  for (const s of [-1, 1]) {
    p.box('concrete', 0.42, 2.05, 0.42, s * (w / 2 + 0.05), -0.1, 0, { color: 0xa8a49a, col: true });
    p.box('concrete', 0.5, 0.08, 0.5, s * (w / 2 + 0.05), 1.95, 0, { color: 0x9a968c, cast: false });
  }
  p.box('metal', w, 0.03, 0.07, 0, -0.01, 0, { color: 0x4a4a48, cast: false });
  const x0 = w / 2 - 0.2, len = w - 0.6, z = -0.38, c = 0x3a5a6a;
  p.box('metal', len, 0.07, 0.07, x0 + len / 2, 0.12, z, { color: c });
  p.box('metal', len, 0.07, 0.07, x0 + len / 2, 1.72, z, { color: c });
  for (let i = 0; i <= 6; i++) p.box('metal', 0.07, 1.6, 0.07, x0 + (len * i) / 6, 0.12, z, { color: c, cast: false });
  p.box('tin', len - 0.1, 1.15, 0.02, x0 + len / 2, 0.45, z - 0.01, { color: 0x5a7a8a, cast: false, tm: 1.3 });
  for (const t of [0.6, len - 0.6]) p.cylC('metal', 0.07, 0.07, 0.05, x0 + t, 0.07, z, { rx: PI / 2, seg: 8, color: 0x2a2a2a, cast: false });
  const c0 = p.world(x0 + len / 2, 0, z, new THREE.Vector3());
  W.cell.col.addOBB(c0.x, c0.z, len / 2, 0.06, p.rot(), c0.y, c0.y + 1.8);
  signAt(W, 'INTRAREA LIBERĂ\nPROGRAM: CÂND E COSTEL', 'handRed', 1.5, 0.42, x0 + len * 0.3, 1.2, z + 0.03, { px: 40, back: false });
}

// Costel's Dacia: where it stands, beside the garage, well clear of the fence. The car itself — on
// blocks with one wheel until «Patru Roți», on four after it, and driven by you after «Pe Roțile
// Ei» — is entities/dacia.js, which also keeps its colliders and its trunk with it.
function costelCar(W, at, rot) {
  W.daciaTrunk = new THREE.Vector3(at.x - Math.sin(rot) * 2.25, at.y + 1.0, at.z - Math.cos(rot) * 2.25);
  W.costelCar = { x: at.x, y: at.y, z: at.z, rot };
}

export function garage(W) {
  const p = W.p;
  const w = 9, d = 8, h = 3.6;
  p.box('concrete', w, h, d, 0, 0, 0, { color: 0xc8c0b0, tm: 2 });
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2, d / 2, p.rot(), p.world(0, 0, 0).y, p.world(0, h + 1, 0).y);
  p.box('tin', w + 0.6, 0.1, d + 0.6, 0, h, 0, { color: 0x9a6a4a, rx: 0.05 });
  // big rolling door
  p.box('tin', 4.0, 2.9, 0.06, -1.5, 0, d / 2 + 0.02, { color: 0x6a7a8a, cast: false });
  signAt(W, 'NU PARCAȚI', 'white', 1.4, 0.38, -1.5, 1.8, d / 2 + 0.07, { px: 48, back: false });
  signAt(W, 'VULCANIZARE', 'red', 4.2, 0.8, 0, h + 0.75, d / 2 + 0.2, { px: 80 });
  p.box('metal', 0.08, 0.9, 0.08, -1.6, h, d / 2 + 0.12, { color: 0x3a3a3a }); p.box('metal', 0.08, 0.9, 0.08, 1.6, h, d / 2 + 0.12, { color: 0x3a3a3a });
  // side door (the real entrance)
  p.push(3.0, 0, d / 2, 0); P.doorSlab(W, 0, 0, { color: 0x5a6a5a }); p.pop();
  const pos = p.world(3.0, 1.0, d / 2 + 0.1, new THREE.Vector3());
  const out = p.world(3.0, 0, d / 2 + 1.5, new THREE.Vector3());
  // yard clutter
  costelCar(W, p.world(8.8, 0, 1.0, new THREE.Vector3()), p.rot());   // beside the garage, well clear of the fence
  p.push(4.2, 0, d / 2 + 1.8, 0); P.tireStack(W, 5); p.pop();
  p.push(5.0, 0, d / 2 + 3.0, 0); P.tireStack(W, 3); p.pop();
  p.push(-6.5, 0, -1, 0); P.barrel(W, { color: 0x3a5a8a }); p.pop();
  p.push(-6.4, 0, 0.1, 0); P.barrel(W, { color: 0x8a3a2a }); p.pop();
  p.box('wood', 2.2, 0.9, 0.8, 5.6, 0, -1.5, { color: 0x6a5038, col: true }); // workbench outside
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

export function ceapaTower(W) {
  // A wizard tower, as far as the cadastre is concerned a "storage annex".
  const p = W.p;
  const r = 2.8, h = 13;
  p.cyl('stoneWall', r, r + 0.3, h, 0, 0, 0, { seg: 8, tm: 2, color: 0xc8c0b0 });
  W.cell.col.addCircle(...xzw(W, 0, 0), r + 0.3, p.world(0, 0, 0).y, p.world(0, h + 5, 0).y);
  p.cyl('wood', r + 0.4, r + 0.4, 0.3, 0, h, 0, { seg: 8, color: 0x5a3a24 });
  p.cone('roofTiles', r + 0.9, 4.2, 0, h + 0.3, 0, { seg: 8, color: 0x8a4a8a });
  // the satellite dish, proudly mounted
  p.push(0, h - 1.2, r, 0); P.satelliteDish(W, 0, 0, 0.1); p.pop();
  p.push(1.4, h - 3, r - 0.3, 0.6); P.satelliteDish(W, 0, 0, 0.1); p.pop();
  for (let i = 0; i < 4; i++) {
    const a = i * PI / 2 + 0.4;
    p.push(Math.sin(a) * r, 2.5 + i * 2.7, Math.cos(a) * r, a);
    P.windowAt(W, 0, 0, { w: 0.6, h: 0.9, frame: 0x5a3a24, lit: true });
    p.pop();
  }
  p.push(0, 0, r + 0.15, 0); P.doorSlab(W, 0, 0, { color: 0x4a2a4a, frame: 0x2a1a10 }); p.pop();
  signAt(W, 'DR. CEAPĂ — CERCETĂRI', 'plaque', 1.6, 0.34, 0, 2.45, r + 0.25, { px: 48 });
  signAt(W, 'NU DERANJAȚI.\nCEAPA GÂNDEȘTE.', 'paper', 0.6, 0.42, 0.95, 1.2, r + 0.22, { px: 40, back: false });
  // extension cable to the neighbour, naturally
  const a = p.world(0.6, h - 4, r + 0.1, new THREE.Vector3());
  const pos = p.world(0, 1.0, r + 0.25, new THREE.Vector3());
  const out = p.world(0, 0, r + 1.8, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1), anchor: a };
}

function xzw(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- the square
function buildSquare(W, veg, doors) {
  const p = W.p;
  // cobbled plaza
  const y0 = W.ground(0, 0);
  p.push(0, y0 - 0.06, 0, 0);
  p.box('cobble', 38, 0.12, 38, 0, 0, 0, { tm: 1.6, recv: true, cast: false });
  p.pop();
  W.cell.col.addBox(-19, y0 - 1, -19, 19, y0 + 0.06, 19);

  // central roundabout island with the statue of Ion Borcănescu
  p.push(0, y0, 0, PI);
  p.cyl('concrete', 5.6, 5.8, 0.25, 0, 0, 0, { seg: 16, color: 0xa8a49a, col: true });
  p.cyl('soil', 5.2, 5.2, 0.28, 0, 0, 0, { seg: 16, cast: false, color: 0x7a6a50 });
  P.statue(W);
  p.pop();
  for (let i = 0; i < 18; i++) { const a = i / 18 * PI * 2; veg.grass(Math.cos(a) * 4.4, Math.sin(a) * 4.4, y0 + 0.28, { flowers: i % 2 === 0, s: 0.5 }); }

  // benches, well, notice board
  // (the two on the east side stand back a little: the Rodac Trac comes through there)
  for (const [x, z, r] of [[-9, 12, 0], [9.9, 12, 0], [-9, -12, PI], [9.9, -12, PI]]) { p.push(x, y0, z, r); P.bench(W); p.pop(); }
  p.push(-13, y0, -13, 0.3); P.well(W, { roof: 'tin', roofColor: 0x5a7a9a }); p.pop();
  p.push(12, y0, 15, PI * 0.8); P.noticeBoard(W); p.pop();
  W.noticeBoard = { x: 12, z: 15, y: y0, rot: PI * 0.8 };
  // direction signs at the crossroads
  p.push(-5, y0, -17.5, 0);
  for (let i = 0; i < 2; i++) p.box('metal', 0.07, 3.2, 0.07, 0, 0, 0, { color: 0x6a6a6a });
  signAt(W, '← MĂNĂSTIREA SF. BORCAN 1 KM', 'blue', 2.6, 0.32, -1.25, 2.95, 0.05, { px: 40, back: false });
  signAt(W, '→ COMBINATUL 2 KM', 'blue', 2.0, 0.32, 1.0, 2.55, 0.05, { px: 40, back: false });
  signAt(W, '↑ PĂDUREA MARE', 'blue', 2.0, 0.32, 1.0, 2.15, 0.05, { px: 40, back: false });
  signAt(W, '↑ BORCANU DE SUS 3 KM', 'blue', 2.2, 0.32, -1.1, 1.75, 0.05, { px: 40, back: false });
  W.cell.col.addCircle(-5, -17.5, 0.2, y0, y0 + 3.2);
  p.pop();
  // the pole with the legendary knot of cables
  p.push(17, y0, -17, 0);
  const knot = P.pole(W, { h: 9 });
  for (let i = 0; i < 14; i++) p.box('paint', 0.05, 0.05, 1.6 + R.next() * 1.4, (R.next() - 0.5) * 0.8, 6.2 + R.next() * 1.6, (R.next() - 0.5) * 0.8, { color: 0x1a1a1a, ry: R.next() * 3, rx: (R.next() - 0.5) * 0.8, cast: false });
  p.box('metal', 0.5, 0.6, 0.25, 0, 4.2, 0.2, { color: 0x8a8a7a });
  p.pop();
  W.knotPole = knot;

  // ---- tavern: Hanul Borcanul de Aur (west side, north half), faces east
  p.push(-28.5, y0, -10.5, PI / 2);
  const tav = tavern(W);
  p.pop();
  doors.push({ lot: 'tavern', pos: tav.pos, spawn: tav.spawn, yawIn: tav.yawIn, interior: 'tavern', owner: 'bebe', name: 'Hanul Borcanul de Aur' });
  // ---- shop (west side, south half)
  p.push(-27.5, y0, 11, PI / 2);
  const shop = magazin(W);
  p.pop();
  doors.push({ lot: 'shop', pos: shop.pos, spawn: shop.spawn, yawIn: shop.yawIn, interior: 'shop', owner: 'leni', name: 'Magazin Mixt' });
  // ---- primăria (east side, north half), faces west
  p.push(29, y0, -10.5, -PI / 2);
  const prim = primarie(W);
  p.pop();
  doors.push({ lot: 'primarie', pos: prim.pos, spawn: prim.spawn, yawIn: prim.yawIn, interior: 'primarie', owner: 'primar', name: 'Primăria Comunei Borcanu' });
  // ---- bloc A1 (east side, south half)
  p.push(32, y0, 12, -PI / 2);
  const bl = bloc(W);
  p.pop();
  doors.push({ lot: 'bloc', pos: bl.pos, spawn: bl.spawn, yawIn: bl.yawIn, interior: 'bloc', owner: null, name: 'Bloc A1, Scara A' });
  // ---- cămin cultural (north side, west half), faces south
  p.push(-12, y0, -31, 0);
  const cam = camin(W);
  p.pop();
  doors.push({ lot: 'camin', pos: cam.pos, spawn: cam.spawn, yawIn: cam.yawIn, interior: 'camin', owner: null, name: 'Căminul Cultural' });
  // ---- kiosk + generator (south side, east half)
  p.push(13, y0, 25.5, PI);
  kiosk(W);
  p.pop();
  p.push(20, y0, 34, PI);
  const gen = generatorShed(W);
  p.pop();
  W.generator = gen;
  // trees around the square
  for (const [x, z] of [[-17, 17], [17, 17], [-17, -17], [-21, 21], [21, -21]]) veg.tree('walnut', x * 1.18, z * 1.18, W.ground(x * 1.18, z * 1.18), { s: 0.85 });
  for (const [x, z] of [[-30, 22], [-36, -24], [36, -24], [24, 24]]) veg.tree('oak', x, z, W.ground(x, z), { s: 0.7 });
}

export function tavern(W) {
  const p = W.p;
  const w = 14, d = 10;
  const info = P.house(W, { w, d, h: 3.0, wall: 0xe8dcc0, band: 0x5a3a20, plinth: 0x5a4a3a, roof: 'tiles', roofColor: 0xb06048, door: { side: 'front', at: -2 }, windows: { front: 4, back: 2, left: 2, right: 2 }, lit: 1, chimney: true, gutter: true, frame: 0x5a3a20 });
  // timber framing, because a proper inn has beams
  for (let i = 0; i <= 6; i++) p.box('wood', 0.18, 3.0, 0.08, -w / 2 + i * (w / 6), 0.5, d / 2 + 0.03, { color: 0x4a3020, cast: false });
  p.box('wood', w, 0.18, 0.08, 0, 2.0, d / 2 + 0.03, { color: 0x4a3020, cast: false });
  for (let i = 0; i < 6; i++) p.box('wood', 0.14, 1.7, 0.07, -w / 2 + 1.15 + i * (w / 6), 0.5, d / 2 + 0.04, { color: 0x4a3020, rz: 0.7, cast: false });
  // hanging sign on an iron bracket, from two hooks, painted on both sides of its board
  p.box('metal', 0.06, 0.06, 1.85, 3.17, 3.0, d / 2 + 0.9, { color: 0x1a1a1a, cast: false });
  p.boxC('metal', 0.04, Math.hypot(0.82, 0.39), 0.04, 3.17, 3.255, d / 2 + 0.44, { rx: Math.atan2(0.82, -0.39), color: 0x1a1a1a, cast: false });    // the strut
  for (const zz of [0.5, 1.6]) p.box('metal', 0.02, 0.2, 0.02, 3.17, 2.81, d / 2 + zz, { color: 0x1a1a1a, cast: false });
  signAt(W, 'HANUL\nBORCANUL DE AUR', 'monastery', 1.3, 0.75, 3.2, 2.45, d / 2 + 1.05, { px: 64, ry: PI / 2 });
  signAt(W, 'HANUL\nBORCANUL DE AUR', 'monastery', 1.3, 0.75, 3.2 - 0.053, 2.45, d / 2 + 1.05, { px: 64, ry: -PI / 2, back: false });
  // neon: the anachronism nobody acknowledges
  signAt(W, 'BERE RECE', 'neon', 2.0, 0.45, 2.6, 3.2, d / 2 + 0.07, { px: 64 });
  // terrace with plastic chairs and umbrellas
  for (let i = 0; i < 3; i++) {
    p.push(-4.5 + i * 4.2, 0, d / 2 + 4, 0);
    P.plasticTable(W, { umbrella: [0xc83a2a, 0x2a6a3a, 0xe8c040][i] });
    for (const a of [0, PI / 2, PI, -PI / 2]) { p.push(Math.sin(a) * 0.9, 0, Math.cos(a) * 0.9, a + PI); P.plasticChair(W); p.pop(); }
    p.pop();
  }
  for (let i = 0; i < 4; i++) { p.push(5.5, i * 0.32, d / 2 + 1.6, 0.1 * i); p.box('paint', 0.6, 0.32, 0.4, 0, 0, 0, { color: 0x2a6a3a, col: i === 0 }); p.pop(); } // beer crates
  return info.door;
}

export function magazin(W) {
  const p = W.p;
  const w = 12, d = 8;
  const info = P.house(W, { w, d, h: 3.0, wall: 0xf2efe6, band: 0x2f6a4a, plinth: 0x5a6a50, roof: 'tin', roofColor: 0x6a8a5a, door: { side: 'front', at: -2.5 }, windows: { front: 0, back: 1, left: 1, right: 1 }, chimney: false, frame: 0xf4f4ee });
  // big shop windows
  p.push(0, 0, d / 2, 0);
  for (const x of [1.0, 3.6]) {
    p.box('paint', 2.3, 1.9, 0.08, x, 0.95, 0.0, { color: 0xd8d8d0, cast: false });
    p.quad('window', 2.1, 1.7, x, 1.9, 0.06, { cast: false, uv: [2, 2] });
  }
  signAt(W, 'MAGAZIN MIXT', 'shop', 6.2, 0.95, 0.5, 3.35, 0.12, { px: 84 });
  signAt(W, 'PROGRAM\nLUNI–VINERI 8–16\nPAUZĂ DE MASĂ 10–14', 'paper', 0.62, 0.58, -1.2, 1.75, 0.07, { px: 54, back: false });
  signAt(W, 'AZI NU SE DĂ PE DATORIE.\nMÂINE DA.', 'paper', 1.7, 0.42, 2.3, 2.45, 0.1, { px: 48, back: false });
  // ice cream freezer and the bench of the regulars
  p.box('paint', 1.4, 0.9, 0.7, 4.8, 0, 1.0, { color: 0xf0f0f0, col: true });
  p.box('glass', 1.3, 0.05, 0.6, 4.8, 0.9, 1.0, { color: 0x99bbcc, cast: false });
  signAt(W, 'ÎNGHEȚATĂ', 'red', 1.2, 0.26, 4.8, 0.55, 1.37, { px: 40, back: false });
  p.push(-4.3, 0, 1.5, 0); P.plasticTable(W, {}); p.pop();
  for (const a of [0.6, 2.4, -1.5]) { p.push(-4.3 + Math.sin(a) * 0.9, 0, 1.5 + Math.cos(a) * 0.9, a + PI); P.plasticChair(W); p.pop(); }
  p.pop();
  return info.door;
}

export function primarie(W) {
  const p = W.p;
  const w = 14, d = 10;
  const info = P.house(W, { w, d, h: 3.0, floors: 2, wall: 0xf0e6c8, band: 0x8a6a40, plinth: 0x6e6a60, roof: 'tin', roofColor: 0x7a3a2a, roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 4, back: 3, left: 2, right: 2 }, lit: 0.3, frame: 0xf4f4ee, bars: false, awning: true,
    skipWindow: (side, f, x) => side === 'front' && f === 1 && Math.abs(x) < 2.2 });
  p.push(0, 0, d / 2, 0);
  const fy = 0.5 + 3.0;                                   // the upper floor
  // the balcony for speeches: a slab on two corbels, a balustrade on the sides,
  // the name of the commune on its parapet, and a French door behind it
  p.box('paint', 1.5, 2.36, 0.08, 0, fy, 0.0, { color: 0xf4f4ee, cast: false });
  for (const s of [-1, 1]) p.quad('window', 0.58, 1.6, s * 0.33, fy + 0.95 + 0.8, 0.05, { cast: false });
  p.quad('window', 1.24, 0.42, 0, fy + 2.02, 0.05, { cast: false });
  p.box('paint', 0.06, 2.2, 0.04, 0, fy + 0.06, 0.06, { color: 0xf4f4ee, cast: false });
  p.box('paint', 1.3, 0.05, 0.04, 0, fy + 1.78, 0.06, { color: 0xf4f4ee, cast: false });
  p.box('concrete', 3.8, 0.16, 1.2, 0, fy - 0.12, 0.6, { color: 0xd8d0bc });
  p.box('concrete', 3.9, 0.06, 1.26, 0, fy + 0.04, 0.6, { color: 0xc8c0aa, cast: false });
  for (const s of [-1, 1]) {
    p.box('concrete', 0.26, 0.3, 1.0, s * 1.6, fy - 0.42, 0.5, { color: 0xd8d0bc });
    p.box('concrete', 0.26, 0.26, 0.55, s * 1.6, fy - 0.68, 0.28, { color: 0xd8d0bc });
    // the balustrade on each side
    p.box('concrete', 0.16, 0.1, 1.18, s * 1.82, fy + 0.86, 0.6, { color: 0xe0d8c4 });
    for (let i = 0; i < 4; i++) p.cyl('concrete', 0.045, 0.06, 0.8, s * 1.82, fy + 0.06, 0.18 + i * 0.27, { color: 0xe8e0cc, seg: 6, cast: false });
  }
  p.box('concrete', 3.8, 0.92, 0.14, 0, fy + 0.04, 1.13, { color: 0xe0d8c4 });
  p.box('concrete', 3.9, 0.08, 0.2, 0, fy + 0.94, 1.12, { color: 0xc8c0aa, cast: false });
  signAt(W, 'PRIMĂRIA COMUNEI\nBORCANU DE JOS', 'board', 3.4, 0.7, 0, fy + 0.5, 1.225, { px: 72 });
  // flag poles: Romania and EU
  for (const [x, cols] of [[-2.75, [0x002b7f, 0xfcd116, 0xce1126]], [2.75, [0x0044aa, 0x0044aa, 0x0044aa]]]) {
    p.box('metal', 0.04, 0.04, 1.8, x, 4.2, 0.9, { rx: -0.6, color: 0x8a8a8a, cast: false });
    for (let i = 0; i < 3; i++) p.box('cloth', 0.28, 0.6, 0.02, x + (i - 1) * 0.28, 4.35, 1.95, { color: cols[i], cast: false });
  }
  p.pop();
  return info.door;
}

export function bloc(W) {
  const p = W.p;
  const w = 16, d = 9, floors = 4, fh = 2.8;
  const H = floors * fh;
  p.box('concrete', w + 0.2, 0.7, d + 0.2, 0, -0.5, 0, { color: 0x8a867c });
  p.box('panel', w, H, d, 0, 0.2, 0, { tm: 2.8 });
  // (its top is the roof, to be walked on: world/bloc.js puts a rim round it and the hatch on it)
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.2, d / 2 + 0.2, p.rot(), p.world(0, -0.5, 0).y, p.world(0, H + 0.5, 0).y);
  p.box('concrete', w + 0.4, 0.3, d + 0.4, 0, H + 0.2, 0, { color: 0x9a968c });
  p.box('tin', 3, 1.4, 2, 3, H + 0.5, 0, { color: 0x8a8a88 }); // roof hut
  // balconies, each closed differently, as is tradition: a slab, a parapet of
  // whatever was at hand, glazing above it up to the slab of the neighbours
  // upstairs, sides to match; behind each, the balcony door and a window
  const closes = ['glass', 'wood', 'open', 'tin', 'glass', 'brick', 'open', 'wood'];
  const BW = 3.4, BD = 1.3, PH = 1.0;
  let k = 0;
  for (let f = 1; f < floors; f++) {
    for (const x of [-4.5, 4.5]) {
      const kind = closes[k++ % closes.length];
      const by = 0.2 + f * fh, fl = by + 0.15, top = by + fh;
      p.push(x, 0, d / 2, 0);
      p.box('concrete', BW, 0.15, BD, 0, by, BD / 2, { color: 0xb0aaa0 });
      if (f === floors - 1) p.box('concrete', BW + 0.1, 0.14, BD + 0.05, 0, top - 0.02, BD / 2, { color: 0xb0aaa0 });
      // in the wall behind: the balcony door and the window next to it
      p.box('paint', 0.95, 2.18, 0.06, -0.85, fl, 0.02, { color: 0xe8e8e0, cast: false });
      p.quad(R.chance(0.5) ? 'window' : 'windowDark', 0.78, 1.25, -0.85, fl + 1.38, 0.055, { cast: false });
      p.box('paint', 0.8, 0.75, 0.03, -0.85, fl + 0.05, 0.05, { color: 0xe0e0d8, cast: false });
      P.windowAt(W, 0.75, fl + 0.85, { w: 1.25, h: 1.2, frame: 0xe8e8e0, lit: R.chance(0.6) });
      if (kind === 'open') {
        p.push(-BW / 2 + 0.02, fl, BD - 0.03, 0); P.railing(W, BW - 0.04, { color: 0x4a4a48 }); p.pop();
        for (const sx of [-1, 1]) { p.push(sx * (BW / 2 - 0.03), fl, 0.02, -PI / 2); P.railing(W, BD - 0.06, { color: 0x4a4a48 }); p.pop(); }
        // the washing, and a geranium
        p.box('metal', 0.02, 0.02, BD - 0.2, -1.2, fl + 1.75, BD / 2, { color: 0xd8d8d8, cast: false });
        p.box('metal', 0.02, 0.02, BD - 0.2, 1.2, fl + 1.75, BD / 2, { color: 0xd8d8d8, cast: false });
        p.box('metal', 2.4, 0.015, 0.015, 0, fl + 1.75, BD / 2, { color: 0xd8d8d8, cast: false });
        p.box('cloth', 0.5, 0.6, 0.02, 0.6, fl + 1.15, BD / 2, { color: 0x3a5aa0, cast: false });
        p.box('cloth', 0.4, 0.5, 0.02, -0.4, fl + 1.25, BD / 2, { color: 0xe8e8e8, cast: false });
        p.cyl('paint', 0.12, 0.09, 0.18, 1.2, fl + 0.95, BD - 0.03, { color: 0xb05a30, cast: false, seg: 6 });
        p.sphere('leaves', 0.15, 1.2, fl + 1.2, BD - 0.03, { color: 0x4a7a3a, cast: false });
        p.sphere('paint', 0.07, 1.25, fl + 1.3, BD + 0.05, { color: 0xd02030, cast: false });
      } else {
        const mat = kind === 'brick' ? 'brick' : kind === 'wood' ? 'wood' : kind === 'tin' ? 'tin' : 'concrete';
        const pc = kind === 'tin' ? 0x6a8a6a : kind === 'glass' ? 0xd8d2c4 : 0xffffff;
        const frame = kind === 'wood' ? 0x7a5432 : kind === 'tin' ? 0xb8bcc0 : 0xf2f2ee;
        const wallTop = kind === 'brick' ? top : fl + PH;
        // parapet (or, for the brick one, the whole wall), front and sides
        p.box(mat, BW, wallTop - fl, 0.08, 0, fl, BD - 0.04, { color: pc, tm: 1.2 });
        for (const sx of [-1, 1]) p.box(mat, 0.08, wallTop - fl, BD - 0.08, sx * (BW / 2 - 0.04), fl, BD / 2 - 0.04, { color: pc, tm: 1.2 });
        if (kind === 'brick') {
          p.box('paint', 1.0, 1.0, 0.04, 0, fl + 1.0, BD + 0.01, { color: 0xf2f2ee, cast: false });
          p.quad('windowDark', 0.86, 0.86, 0, fl + 1.5, BD + 0.035, { cast: false });
        } else {
          // the glazing above it: three panes in front, one on each side
          const gh = top - (fl + PH), gy = fl + PH;
          p.box('paint', BW, 0.06, 0.1, 0, gy, BD - 0.04, { color: frame, cast: false });
          p.box('paint', BW, 0.06, 0.1, 0, top - 0.06, BD - 0.04, { color: frame, cast: false });
          for (let i = 0; i < 3; i++) {
            const px = -BW / 2 + BW / 6 + i * (BW / 3);
            p.quad('window', BW / 3 - 0.08, gh - 0.12, px, gy + gh / 2, BD + 0.0, { cast: false });
          }
          for (let i = 0; i <= 3; i++) p.box('paint', 0.07, gh, 0.09, -BW / 2 + 0.035 + i * ((BW - 0.07) / 3), gy, BD - 0.04, { color: frame, cast: false });
          for (const sx of [-1, 1]) {
            p.push(sx * (BW / 2), gy, BD / 2 - 0.04, sx * PI / 2);
            p.quad('window', BD - 0.2, gh - 0.12, 0, gh / 2, 0.0, { cast: false });
            for (const zz of [-1, 1]) p.box('paint', 0.07, gh, 0.08, zz * (BD / 2 - 0.08), 0, -0.03, { color: frame, cast: false });
            p.pop();
          }
        }
      }
      if (k % 3 === 0) P.satelliteDish(W, 1.4, by + 2.0, BD + 0.05);
      p.pop();
    }
    // windows of the stairwell, and the kitchens at the ends
    p.quad('windowDark', 1.0, 1.2, 0, 0.2 + f * fh + 1.0, d / 2 + 0.01, { cast: false });
    for (const x of [-7.1, 7.1]) { p.push(x, 0, d / 2, 0); P.windowAt(W, 0, 0.2 + f * fh + 1.0, { w: 0.9, h: 1.0, frame: 0xe8e8e0, lit: R.chance(0.6) }); p.pop(); }
  }
  // the ground floor
  for (const x of [-7.1, -4.5, 4.5, 7.1]) { p.push(x, 0, d / 2, 0); P.windowAt(W, 0, 0.2 + 0.95, { w: Math.abs(x) > 6 ? 0.9 : 1.3, h: 1.1, frame: 0xe8e8e0, lit: R.chance(0.5), bars: Math.abs(x) < 6 }); p.pop(); }
  for (let f = 0; f < floors; f++) for (const x of [-6.5, -2.2, 2.2, 6.5]) {
    if (f === 0 && Math.abs(x) < 3) continue;
    p.push(x, 0, -d / 2, PI); P.windowAt(W, 0, 0.2 + f * fh + 0.9, { frame: 0xe8e8e0, lit: R.chance(0.6) }); p.pop();
  }
  // AC unit, mandatory
  p.box('paint', 0.8, 0.55, 0.3, -6.5, 0.2 + 2 * fh + 0.4, d / 2 + 0.15, { color: 0xeeeeee });
  // entrance
  p.box('concrete', 2.6, 0.12, 1.6, 0, 2.6, d / 2 + 0.8, { color: 0xa8a49a });
  p.push(0, 0, d / 2, 0);
  P.doorSlab(W, 0, 0.2, { color: 0x5a3a2a, w: 1.3 });
  signAt(W, 'BLOC A1 — SCARA A', 'street', 1.4, 0.3, 0, 2.55, 0.06, { px: 40, back: false });
  signAt(W, 'ASOCIAȚIA DE PROPRIETARI\nȘedință: marți 17:00–17:15\nPrezența obligatorie', 'paper', 0.8, 0.5, 1.4, 1.5, 0.05, { px: 48, back: false });
  p.pop();
  const pos = p.world(0, 1.2, d / 2 + 0.1, new THREE.Vector3());
  const out = p.world(0, 0, d / 2 + 1.8, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

export function camin(W) {
  const p = W.p;
  const w = 16, d = 11, h = 5;
  p.box('concrete', w + 0.4, 0.8, d + 0.4, 0, -0.4, 0, { color: 0x9a968c });
  p.box('plaster', w, h, d, 0, 0.4, 0, { color: 0xe0d8c4, tm: 3 });
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.2, d / 2 + 0.2, p.rot(), p.world(0, -0.4, 0).y, p.world(0, h + 3, 0).y);
  p.gableRoof('tin', w, d, 2.2, h + 0.4, { color: 0x8a8a7a, overhang: 0.4 });
  for (const s of [-1, 1]) p.geo('plaster', gableG(d, 2.2), s * (w / 2 - 0.08), h + 0.4, 0, { ry: PI / 2, color: 0xe0d8c4 });
  // socialist portico with columns
  p.box('concrete', 8, 0.3, 3, 0, 0.4, d / 2 + 1.5, { color: 0xb8b2a6, col: true });
  for (let i = 0; i < 4; i++) p.cyl('concrete', 0.25, 0.28, 3.6, -3 + i * 2, 0.7, d / 2 + 2.6, { color: 0xd8d2c4, seg: 8, col: true });
  p.box('concrete', 8.4, 0.5, 3.2, 0, 4.3, d / 2 + 1.4, { color: 0xc8c2b4 });
  signAt(W, 'CĂMIN CULTURAL', 'concreteLetters', 7.5, 1.0, 0, 5.3, d / 2 + 0.06, { px: 96, back: false });
  p.push(0, 0, d / 2, 0);
  P.doorSlab(W, 0, 0.4, { color: 0x6a4a2a, w: 1.8, h: 2.4 });
  signAt(W, 'ÎNCHIS PENTRU RENOVARE\n(din 2004)', 'paper', 1.2, 0.48, 1.6, 1.6, 0.06, { px: 48, back: false });
  for (const [x, t] of [[-3.6, 'DISCOTECĂ\nSÂMBĂTĂ\n1998'], [-2.6, 'CONCURS:\nCEA MAI BUNĂ\nZACUSCĂ']]) signAt(W, t, 'paper', 0.6, 0.8, x, 1.8, 0.05, { px: 40, back: false });
  p.pop();
  const pos = p.world(0, 1.4, d / 2 + 0.1, new THREE.Vector3());
  const out = p.world(0, 0, d / 2 + 4, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1) };
}

function gableG(span, h) {
  // local import to avoid cyclic helpers
  const hw = span / 2, t = 0.08;
  const g = new THREE.BufferGeometry();
  const pos = [-hw, 0, t, hw, 0, t, 0, h, t, hw, 0, -t, -hw, 0, -t, 0, h, -t];
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute([0, 0, span / 2.5, 0, span / 5, h / 2.5, 0, 0, span / 2.5, 0, span / 5, h / 2.5], 2));
  g.computeVertexNormals();
  return g;
}

export function kiosk(W) {
  const p = W.p;
  P.shed(W, { mat: 'tin', w: 3.4, d: 2.6, h: 2.4, color: 0x2a6a9a, flat: true, roof: 'tin', roofColor: 0x2a4a6a, door: false });
  p.quad('window', 2.6, 1.0, 0, 1.5, 1.32, { cast: false, uv: [2, 1] });
  signAt(W, 'ZIARE • ȚIGĂRI • SEMINȚE', 'white', 3.0, 0.36, 0, 2.15, 1.36, { px: 48, back: false });
  p.box('paint', 2.8, 0.06, 0.4, 0, 0.95, 1.5, { color: 0xd8d0b8, cast: false });
}

export function generatorShed(W) {
  const p = W.p;
  p.box('concrete', 4.5, 0.2, 3.5, 0, 0, 0, { color: 0x9a968c, col: true });
  // the generator: a green beast from 1981
  p.box('paint', 2.2, 1.2, 1.1, 0, 0.2, 0, { color: 0x4a6a3a, col: true });
  p.cylC('metal', 0.35, 0.35, 0.8, -0.6, 1.0, 0, { rz: PI / 2, color: 0x2a2a2a, seg: 8 });
  p.cyl('metalRust', 0.08, 0.08, 1.4, 0.8, 1.4, -0.3, { seg: 6, color: 0xffffff });
  p.box('metal', 0.5, 0.4, 0.06, 0.3, 0.8, 0.57, { color: 0xd8d0b0, cast: false });
  // fence of wire mesh around it
  p.quad('wireMesh', 4.5, 1.8, 0, 0.9, 1.75, { uv: [9, 3.6], cast: false });
  p.quad('wireMesh', 3.5, 1.8, 2.25, 0.9, 0, { ry: PI / 2, uv: [7, 3.6], cast: false });
  p.quad('wireMesh', 3.5, 1.8, -2.25, 0.9, 0, { ry: PI / 2, uv: [7, 3.6], cast: false });
  p.box('tin', 4.9, 0.06, 3.9, 0, 2.3, 0, { color: 0x8a8a7a, rx: 0.08 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('metal', 0.08, 2.3, 0.08, sx * 2.25, 0, sz * 1.75, { color: 0x4a4a48 });
  signAt(W, 'GENERATORUL COMUNAL\nNU ATINGEȚI', 'danger', 1.4, 0.5, -1.1, 1.85, 1.78, { px: 48, back: false });
  W.cell.col.addOBB(...xzw(W, 0, 0), 2.25, 1.75, p.rot(), p.world(0, 0, 0).y, p.world(0, 2.3, 0).y);
  const pos = p.world(0, 1.0, 0.6, new THREE.Vector3());
  return { pos, front: p.world(0, 0, 2.6, new THREE.Vector3()) };
}

// ---------------------------------------------------------------- church & cemetery
function buildChurch(W, doors) {
  const p = W.p;
  const x = 13, z = -36;
  const y = W.groundMin(x, z, 0, 10, 22);
  p.push(x, y, z, 0);
  const c = churchBody(W);
  doors.push({ lot: 'church', pos: c.pos, spawn: { x: c.out.x, z: c.out.z, yaw: PI }, yawIn: 0, interior: 'church', owner: 'church', name: 'Biserica Borcanu de Jos' });
  p.pop();
  W.churchBell = new THREE.Vector3(x, y + 13, z + c.d / 2 + 2);
}

// The village church in its own local frame (door to the south, +z).
export function churchBody(W) {
  const p = W.p;
  const y = p.world(0, 0, 0, new THREE.Vector3()).y;
  // nave (long axis along z), door facing south (+z)
  const w = 9, d = 15, h = 6;
  p.box('concrete', w + 0.4, 0.7, d + 0.4, 0, -0.4, 0, { color: 0x9a968c });
  p.box('plaster', w, h, d, 0, 0.3, 0, { color: 0xf4f2ea, tm: 3 });
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.2, d / 2 + 0.2, p.rot(), y - 0.4, y + 14);
  p.push(0, 0, 0, PI / 2);
  p.gableRoof('tin', d, w, 3.2, h + 0.3, { color: 0x3a6a7a, overhang: 0.6 });
  p.pop();
  for (const s of [-1, 1]) p.geo('plaster', gableG(w, 3.2), 0, h + 0.3, s * (d / 2 - 0.08), { color: 0xf4f2ea });
  // apse at the north end
  p.cyl('plaster', 3.6, 3.6, h - 0.5, 0, 0.3, -d / 2, { seg: 10, color: 0xf4f2ea, col: true });
  p.cone('tin', 4.1, 2.2, 0, h - 0.2, -d / 2, { seg: 10, color: 0x3a6a7a });
  // bell tower at the front (south)
  const tz = d / 2 + 2;
  p.box('plaster', 4.2, 12, 4.2, 0, 0.3, tz, { color: 0xf4f2ea, tm: 3, col: true });
  p.box('paint', 4.4, 0.3, 4.4, 0, 12.3, tz, { color: 0x3a6a7a });
  p.cyl('plaster', 1.9, 1.9, 2.4, 0, 12.6, tz, { seg: 8, color: 0xf4f2ea });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.box('paint', 0.5, 1.4, 0.1, Math.sin(a) * 1.92, 13.0, tz + Math.cos(a) * 1.92, { ry: a, color: 0x2a2a30, cast: false }); }
  p.geo('tin', latheGeo([[0, 0], [2.3, 0], [2.4, 0.5], [1.9, 1.3], [0.9, 2.2], [0.35, 3.2], [0.22, 4.2], [0, 4.6]], 8), 0, 15.0, tz, { color: 0x3a6a7a });
  p.box('gold', 0.12, 1.4, 0.12, 0, 19.5, tz, { color: 0xd8b040 });
  p.box('gold', 0.8, 0.12, 0.12, 0, 20.3, tz, { color: 0xd8b040 });
  // windows (tall, arched-ish)
  for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
    p.push(s * w / 2, 0, -4 + i * 4, s * PI / 2);
    P.windowAt(W, 0, 2.2, { w: 0.9, h: 2.0, frame: 0x8a6a40, lit: true });
    p.pop();
  }
  // door in the tower
  p.push(0, 0, tz + 2.1, 0);
  P.doorSlab(W, 0, 0.3, { color: 0x5a3a20, w: 1.5, h: 2.5 });
  p.quad('icon', 0.8, 1.1, 0, 3.6, 0.06, { cast: false });
  p.box('concrete', 2.4, 0.3, 1.2, 0, 0, 0.6, { color: 0x9a968c, col: true });
  p.pop();
  const pos = p.world(0, 1.3, tz + 2.2, new THREE.Vector3());
  const out = p.world(0, 0, tz + 3.8, new THREE.Vector3());
  return { pos, out, d };
}

function latheGeo(profile, seg) {
  return new THREE.LatheGeometry(profile.map(([r, y]) => new THREE.Vector2(r, y)), seg);
}

function buildCemetery(W, veg) {
  const p = W.p;
  const [x0, z0, x1, z1] = ZONES.find((z) => z.kind === 'cemetery').rect;
  // the gate is where the path from the church comes in: on the west side
  const path = ROADS.find((r) => r.id === 'cemetery').pts;
  let gateZ = (z0 + z1) / 2;
  for (let i = 0; i < path.length - 1; i++) {
    const [ax, az] = path[i], [bx, bz] = path[i + 1];
    if ((ax - x0) * (bx - x0) <= 0 && ax !== bx) { gateZ = az + (bz - az) * (x0 - ax) / (bx - ax); break; }
  }
  P.fence(W, [[x0, z1], [x0, z0], [x1, z0], [x1, z1], [x0, z1]], 'concrete', { h: 1.2, gaps: [{ i: 0, at: (gateZ - z1) / (z0 - z1), w: 3.2 }] });
  p.push(x0, W.ground(x0, gateZ), gateZ, -PI / 2);
  for (const s of [-1, 1]) p.box('concrete', 0.4, 2.6, 0.4, s * 1.8, 0, 0, { color: 0xb8b2a6, col: true });
  p.box('metal', 4.0, 0.12, 0.12, 0, 2.6, 0, { color: 0x2a2a2a });
  signAt(W, 'CIMITIR', 'plaque', 1.6, 0.4, 0, 2.95, 0.1, { px: 48 });
  p.pop();
  // the alley inside, from the gate to the end of the path: no graves on it
  const alley = (x, z) => { for (let i = 0; i < path.length - 1; i++) if (distToSegment(x, z, path[i][0], path[i][1], path[i + 1][0], path[i + 1][1]) < 2.4) return true; return distToSegment(x, z, x0, gateZ, x0 + 4, gateZ) < 2.4; };
  const rng = new RNG(3);
  for (let gz = z0 + 4; gz < z1 - 3; gz += 3.4) {
    for (let gx2 = x0 + 3; gx2 < x1 - 3; gx2 += 2.6) {
      if (rng.chance(0.25) || alley(gx2, gz)) continue;
      p.push(gx2 + rng.range(-0.3, 0.3), W.ground(gx2, gz), gz, rng.range(-0.08, 0.08));
      P.tombstone(W, { cross: rng.chance(0.55), metal: rng.chance(0.4), candle: rng.chance(0.25) });
      p.pop();
    }
  }
  for (let i = 0; i < 6; i++) { const tx = x0 + 2 + rng.next() * (x1 - x0 - 4), tz = z0 + 2 + rng.next() * (z1 - z0 - 4); if (alley(tx, tz)) continue; veg.tryTree(rng.chance(0.5) ? 'spruce' : 'birch', tx, tz, W.ground(tx, tz), 4, { s: 0.8 }); }
  // the skeleton-free crypt of the Borcănescu family
  p.push(x0 + 6, W.ground(x0 + 6, z0 + 5), z0 + 5, 0);
  P.shed(W, { mat: 'stoneWall', w: 3, d: 3.5, h: 2.4, color: 0xb8b2a6, roof: 'tin', roofColor: 0x5a6a6a, door: false });
  signAt(W, 'FAMILIA\nBORCĂNESCU', 'stone', 1.4, 0.5, 0, 1.9, 1.78, { px: 48, back: false });
  p.pop();
}

// ---------------------------------------------------------------- roadside
function buildRoadside(W, veg) {
  const p = W.p;
  // bus stop on the east side of the main road
  p.push(9.2, W.ground(9.2, 128), 128, -PI / 2);
  P.busStop(W);
  signAt(W, 'STAȚIA BORCANU DE JOS', 'blue', 2.2, 0.35, 0, 3.0, -0.75, { px: 48, back: false });
  signAt(W, 'AUTOBUZ:\n07:15  17:40\n(TEORETIC)', 'paper', 0.6, 0.5, -1.4, 1.8, -0.78, { px: 40, back: false });
  p.pop();
  W.busStop = { x: 8.5, z: 128 };
  // village entry sign (seen when arriving from the south), and the exit sign on its back
  p.push(5.4, W.ground(5.4, 172), 172, 0);
  for (const s of [-1, 1]) p.box('metal', 0.07, 2.3, 0.07, s * 0.9, 0, 0, { color: 0x6a6a6a });
  signAt(W, 'BORCANU DE JOS', 'village', 2.2, 0.75, 0, 1.95, 0.05, { px: 72, back: false });
  signAt(W, 'BORCANU DE JOS', 'villageExit', 2.2, 0.75, 0, 1.95, -0.05, { px: 72, back: false, ry: PI });
  signAt(W, 'Capitala mondială a zacuștii\n(neconfirmat)', 'white', 2.0, 0.42, 0, 1.25, 0.05, { px: 40, back: false });
  W.cell.col.addCircle(5.4, 172, 0.2, W.ground(5.4, 172), W.ground(5.4, 172) + 2.4);
  p.pop();
  // troiță at the village entrance
  p.push(-6.5, W.ground(-6.5, 156), 156, PI / 2 + 0.2); P.troita(W); p.pop();
  // poplars lining the road south of the village
  // (the autogara took the first ones on the east side, Petrișor's forecourt the first two on the west:
  // their dice are still thrown, so that every tree after them stays as it was)
  for (let z = 158; z < 196; z += 9) for (const x of [-8.5, 8.5]) {
    if (x > 0 && z < 172) continue;
    const jx = R.range(-0.4, 0.4), s = R.range(0.85, 1.05);
    if (keepClear(x, z, 1)) { const r = veg.rng; r.range(0.82, 1.12); r.range(0.92, 1.06); r.range(0.9, 1.04); r.next(); r.range(0.9, 1.15); continue; }
    veg.tree('poplar', x + jx, z, W.ground(x, z), { s });
  }
  // abandoned tractor in the field
  p.push(-58, W.ground(-58, 148), 148, 0.7); P.tractor(W, { rust: true, color: 0xb02a1e }); W.tractorBox = p.world(0.7, 0.9, -0.6, new THREE.Vector3());
  // its engine, under the bonnet (quest «Pe Roțile Ei»: it goes into Costel's Dacia; systems/benzinarie.js)
  W.tractorHood = p.world(0, 1.45, 1.25, new THREE.Vector3());
  W.tractorAt = { x: -58, z: 148, rot: 0.7 };
  p.pop();
  // (the two cars parked by the road, pointed nowhere — Doamna Floarea's yellow one and Nea Mitică's
  // red one — are cars now, with keys: data/cars.js, entities/car.js)
  // the horse cart parked at Ionel's
  // the 12 metres in front of Domnul Sandu's mansion
  buildMansion(W);
  // (the street plaques are on poles now: see streets.js)
  // benches by the road with grandmother potential
  // (outside the street fences, which run at x = ±6.6, like every proper gate bench)
  for (const [x, z, r] of [[5.4, 98, -PI / 2], [5.4, 70, -PI / 2], [-5.4, -36, PI / 2], [5.4, -43.5, -PI / 2]]) { p.push(x, W.ground(x, z), z, r); P.bench(W); p.pop(); }
  // forest edge: Ocolul Silvic signpost
  p.push(5, W.ground(5, -128), -128, PI);
  P.postSign(W, 'OCOL SILVIC\nPădurea Mare', 'forest', 1.4, 0.6);
  p.pop();
  // haystacks scattered in the meadows
  for (const [x, z] of [[-70, 110], [-95, 125], [115, 120], [130, 160], [-120, 60], [60, 160]]) { p.push(x, W.ground(x, z), z, 0); P.haystack(W, { s: R.range(0.9, 1.2) }); p.pop(); }
  // a sweep well in the fields
  p.push(-100, W.ground(-100, 100), 100, 0.5); P.sweepWell(W); p.pop();
  // (the bicycles that used to lean into the fences lie on the verge now, and can be ridden: entities/bikes.js)
  R.chance(0.5); R.chance(0.5); R.chance(0.5);          // (the same random numbers for everything after them)
  // beehives near the orchard
  for (let i = 0; i < 6; i++) { const x = 92 + (i % 3) * 1.6, z = 140 + Math.floor(i / 3) * 1.8; p.push(x, W.ground(x, z), z, 0); P.beehive(W); p.pop(); }
}

function buildMansion(W) {
  const p = W.p;
  const x = 34, z = -96;
  const y = W.groundMin(x, z, -PI / 2, 16, 12);
  p.push(x, y, z, -PI / 2);
  const info = mansionBody(W);
  p.pop();
  // fancy wrought-iron fence and gate at x=16
  P.fence(W, [[16, -118], [16, -74]], 'metal', { color: 0x1a1a1a, h: 2.2, gaps: [{ i: 0, at: 0.5, w: 4.4 }] });
  P.fence(W, [[16, -118], [54, -118], [54, -74], [16, -74]], 'concrete', { h: 2.0 });
  p.push(16, W.ground(16, -96), -96, -PI / 2);
  for (const s of [-1, 1]) { p.box('concrete', 0.6, 2.8, 0.6, s * 2.5, 0, 0, { color: 0xf0e8d8, col: true }); p.sphere('gold', 0.3, s * 2.5, 3.1, 0, { color: 0xd8b040 }); }
  p.pop();
  // the sign of hope
  p.push(9, W.ground(9, -100.5), -100.5, -PI / 2 + 0.3);
  P.postSign(W, 'AICI SE VA ASFALTA\n— 2009 —', 'white', 1.5, 0.6, { metal: true });
  p.pop();
  W.mansionDoor = info.door;
}

// Domnul Sandu's palace in its own local frame (front to +z).
export function mansionBody(W) {
  const p = W.p;
  // a palace with columns, lions and the confidence of a man returned from Italy
  const info = P.house(W, { w: 16, d: 11, h: 3.4, floors: 2, wall: 0xf4e4c4, band: 0xc8a050, plinth: 0x9a8a6a, roof: 'tin', roofColor: 0x4a6a9a, roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 5, back: 4, left: 3, right: 3 }, lit: 0.8, frame: 0xffffff, chimney: true });
  for (let i = 0; i < 6; i++) p.cyl('plaster', 0.3, 0.32, 6.6, -6.5 + i * 2.6, 0.5, 5.5 + 1.4, { seg: 10, color: 0xffffff, col: true });
  p.box('plaster', 16.5, 0.5, 2.0, 0, 7.0, 6.4, { color: 0xf8f0d8 });
  p.box('paint', 16.5, 0.6, 0.12, 0, 7.5, 7.35, { color: 0xc8a050 });
  for (let i = 0; i < 4; i++) { const tx = -7 + i * (14 / 3); p.cone('tin', 0.7, 1.8, tx, 7.5, 6.4, { seg: 8, color: 0xc8a050 }); }
  // lions
  for (const s of [-1, 1]) {
    p.box('concrete', 0.8, 1.0, 0.8, s * 3.2, 0, 10.5, { color: 0xd8d0c0, col: true });
    p.box('plaster', 0.5, 0.6, 1.0, s * 3.2, 1.0, 10.5, { color: 0xe8c860 });
    p.box('plaster', 0.45, 0.5, 0.4, s * 3.2, 1.45, 11.0, { color: 0xe8c860 });
  }
  return info;
}

// ---------------------------------------------------------------- fields, orchards
function buildFields(W, veg) {
  const rng = new RNG(55);
  for (const zn of ZONES) {
    const [x0, z0, x1, z1] = zn.rect;
    if (zn.kind === 'field_corn') {
      for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) for (let z = z0 + 0.5; z < z1 - 0.5; z += 0.9) if (rng.chance(0.82)) veg.crop('corn', x + rng.range(-0.15, 0.15), z, W.ground(x, z));
    } else if (zn.kind === 'field_sunflower') {
      for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) for (let z = z0 + 0.5; z < z1 - 0.5; z += 1.0) if (rng.chance(0.85)) veg.crop('sunflower', x + rng.range(-0.15, 0.15), z, W.ground(x, z), { rot: -0.3 + rng.range(-0.25, 0.25) });
    } else if (zn.kind === 'field_wheat') {
      for (let x = x0 + 0.3; x < x1; x += 0.7) for (let z = z0 + 0.3; z < z1; z += 0.7) if (rng.chance(0.75)) veg.grass(x + rng.range(-0.2, 0.2), z + rng.range(-0.2, 0.2), W.ground(x, z), { s: rng.range(0.7, 0.95), color: new THREE.Color().setRGB(rng.range(1.6, 1.9), rng.range(1.25, 1.45), rng.range(0.45, 0.6)) });
    } else if (zn.kind === 'field_potato') {
      for (let x = x0 + 0.6; x < x1 - 0.3; x += 1.2) for (let z = z0 + 0.5; z < z1 - 0.5; z += 0.8) if (rng.chance(0.7)) veg.tree('bush', x, z, W.ground(x, z) + 0.05, { s: rng.range(0.32, 0.42), col: false });
    } else if (zn.kind === 'orchard') {
      for (let x = x0 + 4; x < x1 - 2; x += 7) for (let z = z0 + 4; z < z1 - 2; z += 7) veg.tree(rng.chance(0.75) ? 'plum' : 'apple', x + rng.range(-0.8, 0.8), z + rng.range(-0.8, 0.8), W.ground(x, z), { s: rng.range(0.9, 1.2) });
    } else if (zn.kind === 'garden' && (x1 - x0) > 20) {
      // Doamna Floarea's garden: perfectly straight rows
      const p = W.p;
      p.push((x0 + x1) / 2, W.ground((x0 + x1) / 2, (z0 + z1) / 2), (z0 + z1) / 2, PI / 2);
      P.gardenBed(W, z1 - z0 - 2, x1 - x0 - 2, 'mixed');
      p.pop();
    }
  }
  // Floarea's garden gets its own scarecrow
  const p = W.p;
  p.push(-44, W.ground(-44, 62), 62, 0.4); P.scarecrow(W); p.pop();
}

// ---------------------------------------------------------------- electricity
function buildPoles(W) {
  const lines = [];
  const along = (pts, side, spacing, lampEvery = 2, opts = {}) => {
    const s = resamplePolyline(pts, spacing);
    const tops = [];
    s.forEach(([x, z], i) => {
      const n = s[Math.min(i + 1, s.length - 1)], pv = s[Math.max(i - 1, 0)];
      let dx = n[0] - pv[0], dz = n[1] - pv[1];
      const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
      const px = x - dz * side, pz = z + dx * side;
      if (Math.abs(px) < 22 && Math.abs(pz) < 22) return; // keep the square clear except the knot pole
      const rot = Math.atan2(dx, dz);
      W.p.push(px, W.ground(px, pz), pz, rot + PI / 2);
      const t = P.pole(W, { lamp: inJos(px, pz) || i % lampEvery === 0, stork: opts.stork === i });
      W.p.pop();
      tops.push(t);
    });
    for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 3; k++) P.cable(W, tops[i][k], tops[i + 1][k], 0.5);
    lines.push(tops);
    return tops;
  };
  const mainS = along([[0, 22], [0, 190]], 5.2, 26, 2, { stork: 4 });
  const mainN = along([[0, -22], [0, -124]], 5.2, 26, 2);
  const east = along([[22, 0], [60, 2], [110, 8], [160, 22], [196, 33]], 4.6, 28, 2);   // along the road, to the Combinat's gate
  const west = along([[-22, 0], [-60, 2], [-110, -1], [-150, -8]], -4.0, 28, 3);
  // connect lines to the knot pole in the square
  if (W.knotPole) for (const t of [mainS[0], mainN[0], east[0], west[0]]) if (t) P.cable(W, W.knotPole[1], t[1], 0.8);
  // house connections: one sagging wire from the nearest pole to each house
  const allTops = [...mainS, ...mainN, ...east, ...west];
  for (const L of LOTS) {
    if (!L.anchor) continue;
    let best = null, bd = Infinity;
    for (const t of allTops) { const d = t[1].distanceTo(L.anchor); if (d < bd) { bd = d; best = t; } }
    if (best && bd < 45) P.cable(W, best[2], L.anchor, 0.9);
  }
  // Dr. Ceapă's extension cable to the neighbour's house, at head height, across the yard
  // transformer near the generator
  W.p.push(26, W.ground(26, 40), 40, 0); P.transformer(W); W.p.pop();
}

// ---------------------------------------------------------------- bridges
function buildBridges(W) {
  const p = W.p;
  const z = riverZ(0);
  p.push(0, W.ground(0, z - 16) + 0.05, z, 0);
  P.bridge(W, 30, 8);
  p.pop();
  W.cell.col.addBox(-3.5, W.ground(0, z - 16) - 0.5, z - 15, 3.5, W.ground(0, z - 16) + 0.06, z + 15);
  // beyond the bridge the road goes into the mountain: the tunnel (world/tunnel.js)
  // the broken bridge toward the west
  const bz = riverZ(-150);
  p.push(-150, W.ground(-150, bz - 14) + 0.05, bz, 0);
  p.push(0, 0, -8, 0);
  p.box('wood', 3.5, 0.3, 14, 0, -0.3, 0, { color: 0x7a6248, col: true, tm: 1.4 });
  for (let i = 0; i < 3; i++) p.box('wood', 0.25, 4, 0.25, 1.6, -3.8, -5 + i * 5, { color: 0x5a4632 });
  p.pop();
  p.box('wood', 3.2, 0.3, 4, 0.3, -1.4, 4, { color: 0x7a6248, rx: 0.5, rz: 0.2, tm: 1.4 });
  p.pop();
  p.push(-150, W.ground(-150, bz - 24), bz - 24, 0);
  P.postSign(W, 'PODUL ÎN REPARAȚII\nTERMEN: 1996', 'white', 1.8, 0.6, { metal: true });
  p.pop();
}

function buildViewpoint(W, veg) {
  // the table on the hill, with bread, an onion, a knife and an open jar (title screen)
  const p = W.p;
  const x = -82, z = 98;
  const y = W.ground(x, z);
  p.push(x, y, z, -0.95);
  P.table(W, { w: 1.6, d: 0.9, top: 'oilcloth', color: 0xffffff });
  p.push(0, 0, -0.95, 0); P.bench(W, { back: false }); p.pop();
  p.push(0, 0, 0.95, PI); P.bench(W, { back: false }); p.pop();
  // the still life
  p.sphere('paint', 0.16, -0.35, 0.86, 0.05, { sx: 1.6, sy: 0.7, color: 0xc8904a });                 // bread
  p.sphere('paint', 0.08, 0.05, 0.84, 0.18, { color: 0xc89a5a, sy: 1.1 });                            // onion
  p.cone('paint', 0.03, 0.08, 0.05, 0.9, 0.18, { color: 0x8a6a3a, seg: 4 });
  p.box('metal', 0.03, 0.01, 0.22, 0.2, 0.765, -0.1, { ry: 0.5, color: 0xd8d8d8 });                   // knife
  p.box('wood', 0.03, 0.025, 0.1, 0.14, 0.765, -0.2, { ry: 0.5, color: 0x3a2a1a });
  p.cyl('glass', 0.075, 0.07, 0.17, 0.32, 0.76, 0.1, { seg: 8, color: 0xd8e8e0 });                   // jar, open
  p.cyl('paint', 0.068, 0.064, 0.14, 0.32, 0.765, 0.1, { seg: 8, color: 0xa8401c });
  p.cyl('paint', 0.07, 0.07, 0.02, 0.48, 0.76, 0.16, { seg: 8, color: 0xc8a040 });                    // lid beside it
  p.pop();
  for (let i = 0; i < 4; i++) veg.tree('oak', x - 10 + i * 4, z - 14 - (i % 2) * 3, W.ground(x - 10 + i * 4, z - 14), { s: 0.8 });
  veg.tree('walnut', x + 7, z + 5, W.ground(x + 7, z + 5), { s: 1.1 });
  W.titleTable = new THREE.Vector3(x, y, z);
}
