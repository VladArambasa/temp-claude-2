// BORCANU DE SUS: the village on its shelf of rock above Pădurea Mare.
// Since the landslide of 1994 the old road ends in a pile of rocks; since 1998
// the village is reached by the Drumul Provizoriu ("for six months") and, every
// two hours, by the Rodac Trac. It is administered — in principle — by Borcanu
// de Jos, so its townhall has stood empty ever since. The clinic has not,
// because people still get ill.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { gableGeo, latheGeo } from '../engine/geometry.js';
import { RNG } from '../engine/rng.js';
import { SUS, SUS_RING, susAt, susPolar, MAKESHIFT, MAKESHIFT_TERRACE, MAKESHIFT_TOP } from './layout.js';
import { resamplePolyline } from './terrain.js';
import { busRoutes } from './busRoute.js';
import { mkCell, room, exitDoor, winIn, peasantHouse } from './interiors.js';
import { SUNDAY_BY_LOT, SUNDAY_HOUSES } from './sundayHouses.js';
import { spawnItem, addContainer, addActivator } from '../systems/interaction.js';
import { events } from '../engine/events.js';

const PI = Math.PI, DEG = PI / 180;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const xzw = (W, x, z) => { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; };
// the yaw that turns local +z from world (x, z) towards the church
const toChurch = (x, z) => Math.atan2(SUS.x - x, SUS.z - z);

// ---------------------------------------------------------------- the lots
// Round the ring street: every front fence on the same circle, every gate turned
// to the church. a: polar angle (0 = east, 90 = south). Lot frame as in Borcanu de
// Jos: +z faces the street, the yard runs to -z. flip puts the house on the other side.
const LOT_R = 17.4;
export const SUS_LOTS = [
  {
    id: 'pavel', a: -38, w: 14, d: 14, owner: 'pavel', name: 'Casa lui Moș Pavel', fence: 'wattle', gate: 'small',
    house: { w: 8, d: 6.4, h: 2.6, wallMat: 'woodH', wall: 0xe8d4b4, band: 0x6a4a2a, plinth: 0x6e6a60, roof: 'tin', roofColor: 0x6a8a5a, porch: { side: 'front' }, gableWood: true, frame: 0x6a8a4a },
    extras: ['woodpile', 'beehives', 'bench', 'plum'],
    msg: 'Locked. Moș Pavel locks his door with a nail bent over. The nail is on the inside. Nobody knows how.',
  },
  {
    id: 'florica', a: 38, w: 14, d: 14, flip: true, owner: 'florica', interior: 'house_florica', name: 'Casa Floricăi', fence: 'picket', fenceColor: 0x5a7aa8, gate: 'small',
    house: { w: 8.5, d: 6.6, wall: 0xa3c8dc, band: 0x3a5a8a, roof: 'tiles', frame: 0xf4f4ee, shutters: 0x3a6aa0 },
    extras: ['garden', 'well', 'laundry', 'bench', 'walnut'],
  },
  {
    id: 'ursu', a: 90, w: 14, d: 14, owner: null, name: 'Casa Familiei Ursu', fence: 'boards', gate: 'big',
    house: { w: 8.5, d: 6.8, wallMat: 'woodH', wall: 0xdcc4a4, band: 0x8a3a2a, plinth: 0x58687a, roof: 'tin', roofColor: 0x9a3a2a, gableWood: true, porch: { side: 'front' }, frame: 0x8a5a30 },
    extras: ['haystack', 'coop', 'woodpile', 'cart'],
    msg: 'Locked. A note on the door: "Plecați la Borcanu de Jos cu Rodac Trac-ul. Ne întoarcem cu următorul. Sau cu cel de după."',
  },
  {
    id: 'relu', a: 141, w: 14, d: 14, flip: true, owner: 'relu', name: 'Casa lui Relu și Feri', fence: 'metal', fenceColor: 0x3a3a3a, gate: 'big',
    house: { w: 8.5, d: 7, wall: 0x9a968c, band: 0x2a2a2a, plinth: 0x3a3a3a, roof: 'tinRust', dish: true, frame: 0x3a3a3a, bars: true },
    extras: ['car', 'tires', 'bench', 'doghouse', 'punchbag'],
    msg: 'Locked. From inside comes the sound of something being sharpened, slowly, by someone who enjoys it.',
  },
  {
    id: 'viorica', a: -141, w: 14, d: 14, owner: 'viorica', name: 'Casa Asistentei Viorica', fence: 'picket', fenceColor: 0xe8e8e0, gate: 'small',
    house: { w: 8, d: 6.4, wall: 0xf2efe6, band: 0x4f7fae, roof: 'tiles', frame: 0xf4f4ee },
    extras: ['garden', 'mushrooms', 'woodpile', 'walnut'],
    msg: 'Locked. A note: "Sunt la dispensar. Dacă e urgent, tot la dispensar. — Viorica"',
  },
];
for (const L of SUS_LOTS) {
  const [ox, oz] = susPolar(L.a, LOT_R);
  const rot = toChurch(ox, oz), c = Math.cos(rot), s = Math.sin(rot);
  L.f = L.flip ? -1 : 1;
  L.frame = { x: ox, z: oz, rot, toW: (a, b) => [ox + a * c + b * s, oz - a * s + b * c] };
}
const lotById = (id) => SUS_LOTS.find((l) => l.id === id);

// Where somebody sits on the bench by a lot's gate: world position, and a point
// straight ahead of them (the church, more or less).
export function susBench(id) {
  const L = lotById(id);
  const bx = L.f * (-L.w / 2 + 2.4);
  const [x, z] = L.frame.toW(bx, 0.95);
  const [fx, fz] = L.frame.toW(bx, 5);
  return { x, z, faceTo: [fx, fz] };
}

// The public buildings, in village-local coordinates (x east, z south of the church).
export const SUS_PLACES = {
  townhall: { x: 0, z: -25.5, rot: 0, w: 12, d: 9 },
  clinic: { x: -23, z: 0, rot: PI / 2, w: 10, d: 7 },
  church: { x: -0.8, z: 0, rot: PI / 2 },
  stop: { x: -3.8, z: -17.4 },          // the shelter of the Rodac Trac, north of the ring
};
export function susPlace(id, lx = 0, lz = 0) {
  // a point in a building's own frame (+z out of its front door) → world [x, z]
  const B = SUS_PLACES[id];
  const c = Math.cos(B.rot), s = Math.sin(B.rot);
  return susAt(B.x + lx * c + lz * s, B.z - lx * s + lz * c);
}

// ---------------------------------------------------------------- ground paint
export function paintSus(ctx) {
  const poly = (pts, fill) => { ctx.fillStyle = fill; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]); for (const q of pts) ctx.lineTo(q[0], q[1]); ctx.closePath(); ctx.fill(); };
  const line = (a, b, w, col) => { ctx.strokeStyle = col; ctx.lineWidth = w; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(a[0], a[1]); ctx.lineTo(b[0], b[1]); ctx.stroke(); };
  // the plateau: a lighter, drier meadow than the forest below
  ctx.fillStyle = 'rgba(128,140,74,0.55)';
  ctx.beginPath(); ctx.arc(SUS.x, SUS.z, 40, 0, PI * 2); ctx.fill();
  // the churchyard island
  ctx.fillStyle = 'rgba(78,112,52,0.85)';
  ctx.beginPath(); ctx.arc(SUS.x, SUS.z, 9.7, 0, PI * 2); ctx.fill();
  line(susAt(-0.8 + 7.4, 0), susAt(9.8, 0), 1.6, 'rgba(150,140,120,0.9)');
  // yards of packed earth, and the path from each gate to the door
  for (const L of SUS_LOTS) {
    const T = L.frame.toW, hw = L.w / 2;
    poly([T(-hw, 0), T(hw, 0), T(hw, -L.d), T(-hw, -L.d)], 'rgba(122,108,76,0.5)');
    const gx = L.f * (hw - (L.gate === 'big' ? 3.4 : 2.4));
    line(T(gx, 1.6), T(gx, 0), 1.4, 'rgba(140,124,96,0.85)');
    line(T(gx, 0), T(gx, -3.2), 1.2, 'rgba(140,118,84,0.8)');
    line(T(gx, -2.6), T(L.f * (-hw + L.house.w + 0.6), -2.6), 1.0, 'rgba(140,118,84,0.75)');
    if (L.extras.includes('garden')) {
      const gzc = -L.d + 2.1, gw = L.house.w;
      const cx = L.f * (-hw + L.house.w / 2 + 2.0);
      poly([T(cx - gw / 2, gzc - 1.5), T(cx + gw / 2, gzc - 1.5), T(cx + gw / 2, gzc + 1.5), T(cx - gw / 2, gzc + 1.5)], '#5a4430');
    }
  }
  // the townhall's forecourt (once paved, now mostly opinion) and the clinic's
  const B = SUS_PLACES;
  poly([susAt(-7, -21), susAt(7, -21), susAt(7, -15.6), susAt(-7, -15.6)], 'rgba(150,146,134,0.75)');
  poly([susAt(B.clinic.x + 3.5, -5.5), susAt(-15.6, -5.5), susAt(-15.6, 5.5), susAt(B.clinic.x + 3.5, 5.5)], 'rgba(150,146,134,0.7)');
  // the turning terrace: landslide rubble, rolled flat by the Rodac Trac
  const T = MAKESHIFT_TERRACE;
  const TR = T.turn + 3.6;
  ctx.fillStyle = 'rgba(130,122,106,0.9)';
  ctx.beginPath(); ctx.arc(T.x, T.z, TR, 0, PI * 2); ctx.fill();
  ctx.fillStyle = 'rgba(96,88,76,0.5)';
  for (let i = 0; i < 160; i++) { const a = (i * 2.399) % (PI * 2), r = Math.sqrt((i * 37) % 100 / 100) * TR; ctx.fillRect(T.x + Math.cos(a) * r, T.z + Math.sin(a) * r, 0.3, 0.3); }
}

// ---------------------------------------------------------------- the builder
export function buildSus(W, veg) {
  registerSusInteriors();
  const p = W.p;
  const R = new RNG(1994);
  const ground = (lx, lz) => { const [x, z] = susAt(lx, lz); return W.ground(x, z); };
  const at = (lx, lz, rot, fn) => { const [x, z] = susAt(lx, lz); p.push(x, W.ground(x, z), z, rot); const r = fn(); p.pop(); return r; };

  // ---- the church on its island, "a little taller than the one in Borcanu de Jos"
  {
    const C = SUS_PLACES.church;
    const [x, z] = susAt(C.x, C.z);
    p.push(x, W.groundMin(x, z, C.rot, 6, 15), z, C.rot);
    const c = churchSus(W);
    p.pop();
    W.doors.push({ lot: 'sus:church', pos: c.pos, spawn: c.spawn, yawIn: c.yawIn, interior: null, owner: 'church', name: 'Biserica Borcanu de Sus', msg: 'Locked. A note pinned to the door: "SLUJBA: când vine părintele din Borcanu de Jos. Cu Rodac Trac-ul de la 9. Dacă îl prinde."' });
    W.susBell = c.bell;
    // the churchyard wall, with its gap towards the street
    for (let a = 14; a < 346; a += 9) {
      const a0 = a * DEG, a1 = Math.min(a + 9, 346) * DEG, rr = 9.25;
      const [x0, z0] = susPolar(a0 / DEG, rr), [x1, z1] = susPolar(a1 / DEG, rr);
      const mx = (x0 + x1) / 2, mz = (z0 + z1) / 2, L = Math.hypot(x1 - x0, z1 - z0) + 0.08;
      const yaw = Math.atan2(-(z1 - z0), x1 - x0), gy = W.ground(mx, mz);
      p.push(mx, gy, mz, yaw);
      p.box('stoneWall', L, 0.6, 0.38, 0, -0.1, 0, { color: 0xc8c0b0, tm: 0.8 });
      p.box('concrete', L, 0.06, 0.46, 0, 0.5, 0, { color: 0xb0aaa0, cast: false });
      p.pop();
      W.cell.col.addOBB(mx, mz, L / 2, 0.2, yaw, gy - 0.2, gy + 0.56);
    }
    for (const s of [-1, 1]) at(9.1, s * 2.25, PI / 2, () => p.box('stoneWall', 0.5, 1.1, 0.5, 0, 0, 0, { color: 0xc8c0b0, col: true, tm: 0.5 }));
    // the old graves, their crosses leaning towards the valley
    for (const [lx, lz] of [[-3.4, -6.2], [-1.6, -6.8], [0.4, -7.0], [2.3, -6.6], [-5.6, 5.2], [-3.6, 6.3], [-1.6, 6.9]]) {
      at(lx, lz, toChurch(...susAt(lx, lz)) + PI + R.range(-0.15, 0.15), () => P.tombstone(W, { cross: R.chance(0.7), metal: R.chance(0.3), candle: R.chance(0.3) }));
    }
    for (const [lx, lz, t, s] of [[3.4, 6.6, 'walnut', 0.85], [-6.6, -4.6, 'birch', 0.8]]) { const [tx, tz] = susAt(lx, lz); veg.tree(t, tx, tz, W.ground(tx, tz), { s }); }
    for (let i = 0; i < 22; i++) { const a = R.range(0, PI * 2), r = R.range(6.2, 8.8); const [gx, gz] = susPolar(a / DEG, r); veg.grass(gx, gz, W.ground(gx, gz), { flowers: i % 3 === 0, s: R.range(0.4, 0.65) }); }
  }

  // ---- the lots
  for (const L of SUS_LOTS) buildLot(W, veg, L, R);

  // ---- the townhall, abandoned since the administration moved downhill
  {
    const B = SUS_PLACES.townhall;
    const [x, z] = susAt(B.x, B.z);
    p.push(x, W.groundMin(x, z, B.rot, B.w, B.d), z, B.rot);
    const t = townhallSus(W, veg);
    p.pop();
    W.doors.push({ lot: 'sus:townhall', pos: t.pos, spawn: t.spawn, yawIn: t.yawIn, interior: 'townhall_sus', owner: null, name: 'Primăria Borcanu de Sus' });
    W.susTownhall = t;
  }

  // ---- the clinic
  {
    const B = SUS_PLACES.clinic;
    const [x, z] = susAt(B.x, B.z);
    p.push(x, W.groundMin(x, z, B.rot, B.w, B.d), z, B.rot);
    const c = clinicSus(W);
    p.pop();
    W.doors.push({ lot: 'sus:clinic', pos: c.pos, spawn: c.spawn, yawIn: c.yawIn, interior: 'clinic_sus', owner: 'viorica', name: 'Dispensarul Uman' });
  }

  // ---- the Rodac Trac stop, north of the ring, in front of the townhall
  {
    const S = SUS_PLACES.stop;
    at(S.x, S.z, 0, () => {
      P.busStop(W);
      signAt(W, 'STAȚIA BORCANU DE SUS', 'blue', 2.2, 0.35, 0, 3.0, -0.75, { px: 48, back: false });
      signAt(W, 'RODAC TRAC\nspre Borcanu de Jos:\n07  09  11  13\n15  17  19  21\nDUMINICĂ: 08 · 15 17 19 21', 'paper', 0.72, 0.7, -1.3, 1.79, -0.78, { px: 44, back: false });
      signAt(W, 'BILETUL SE CUMPĂRĂ\nDE LA ȘOFER.\nȘOFERUL NU DĂ REST.', 'paper', 0.66, 0.42, 1.25, 1.85, -0.78, { px: 40, back: false });
    });
    const [sx, sz] = susAt(S.x, S.z);
    W.susStop = { x: sx, z: sz, y: W.ground(sx, sz) };
  }

  // ---- the street to the top of the road, and the entrance to the village
  at(37, -4.4, PI / 2, () => {
    for (const s of [-1, 1]) p.box('metal', 0.07, 2.3, 0.07, s * 0.9, 0, 0, { color: 0x6a6a6a });
    signAt(W, 'BORCANU DE SUS', 'village', 2.2, 0.75, 0, 1.95, 0.05, { px: 72, back: false });
    signAt(W, 'BORCANU DE SUS', 'villageExit', 2.2, 0.75, 0, 1.95, -0.05, { px: 72, back: false, ry: PI });
    signAt(W, 'Sat aparținător\ncomunei Borcanu', 'white', 2.0, 0.42, 0, 1.25, 0.05, { px: 40, back: false });
    const [cx, cz] = xzw(W, 0, 0);
    W.cell.col.addCircle(cx, cz, 0.2, W.ground(cx, cz), W.ground(cx, cz) + 2.4);
  });
  at(33.5, 4.6, PI, () => P.troita(W));
  // the sign they painted for the valley to read, large on purpose
  {
    const [x, z] = susAt(38.2, 10.5);
    p.push(x, W.ground(x, z), z, Math.atan2(-SUS.x, -SUS.z));
    for (const s of [-1, 1]) P.groundedPost(W, 'wood', 0.14, 0.14, s * 2.5, 0, 3.9, { color: 0x5a4028, sink: 0.3 });
    signAt(W, 'BORCANU DE SUS', 'board', 5.6, 1.9, 0, 3.15, 0.08, { px: 72 });
    for (const s of [-1, 1]) W.cell.col.addCircle(...xzw(W, s * 2.5, 0), 0.15, W.ground(x, z), W.ground(x, z) + 4);
    p.pop();
  }
  // a bench at the edge, for looking at Borcanu de Jos and feeling superior
  at(31.5, 13.5, Math.atan2(-SUS.x, -SUS.z), () => P.bench(W));

  // ---- the railing along the cliff (wherever the ground drops away)
  {
    const rr = 37.8;
    let prev = null;
    for (let a = -180; a <= 180; a += 4) {
      const [ox, oz] = susPolar(a, 44.5);
      const cliff = W.ground(ox, oz) < SUS.y - 4;
      const gap = Math.abs(a - 4) < 11;
      if (!cliff || gap) { prev = null; continue; }
      const [x, z] = susPolar(a, rr);
      const y = W.ground(x, z);
      p.push(x, y, z, 0);
      p.box('wood', 0.12, 1.15, 0.12, 0, -0.2, 0, { color: 0x6a5038 });
      p.pop();
      if (prev) {
        const mx = (x + prev[0]) / 2, mz = (z + prev[1]) / 2, L = Math.hypot(x - prev[0], z - prev[1]);
        const yaw = Math.atan2(-(z - prev[1]), x - prev[0]), my = (y + prev[2]) / 2;
        p.push(mx, my, mz, yaw);
        p.box('wood', L + 0.1, 0.09, 0.07, 0, 0.88, 0, { color: 0x7a5a3a, cast: false });
        p.box('wood', L + 0.1, 0.07, 0.06, 0, 0.45, 0, { color: 0x7a5a3a, cast: false });
        p.pop();
        W.cell.col.addOBB(mx, mz, L / 2 + 0.05, 0.08, yaw, my - 0.2, my + 1.0);
      }
      prev = [x, z, y];
    }
  }

  // ---- electricity: an old line up the cliff, a ring of poles, a wire to every house
  {
    const tops = [];
    const pole = (lx, lz, rot) => at(lx, lz, rot, () => P.pole(W, { h: 8 }));
    const street = [[38.5, -4.6], [28, -4.6], [18.6, -4.4]].map(([lx, lz]) => pole(lx, lz, PI / 2));
    for (let i = 0; i < street.length - 1; i++) for (let k = 0; k < 3; k++) P.cable(W, street[i][k], street[i + 1][k], 0.5);
    for (const a of [-14, -66, -115, -165, 160, 115, 64, 14]) {
      const [lx, lz] = [16.3 * Math.cos(a * DEG), 16.3 * Math.sin(a * DEG)];
      tops.push(pole(lx, lz, -a * DEG));
    }
    for (let i = 0; i < tops.length - 1; i++) for (let k = 0; k < 3; k++) P.cable(W, tops[i][k], tops[i + 1][k], 0.5);
    for (let k = 0; k < 3; k++) P.cable(W, street[street.length - 1][k], tops[0][k], 0.5);
    const all = [...street, ...tops];
    for (const a of [W.susTownhall?.anchor, ...SUS_LOTS.map((L) => L.anchor), W.susClinicAnchor]) {
      if (!a) continue;
      let best = null, bd = Infinity;
      for (const t of all) { const d = t[1].distanceTo(a); if (d < bd) { bd = d; best = t; } }
      if (best && bd < 30) P.cable(W, best[2], a, 0.9);
    }
  }

  // ---- the mountain behind: spruces on the slopes, rocks at the foot
  for (let i = 0; i < 260; i++) {
    const a = R.range(150, 380), r = R.range(45, 74);
    const [x, z] = susPolar(a, r);
    const y = W.ground(x, z);
    if (y < SUS.y + 2 || y > 105) continue;
    if (W.terrain.slopeAt(x, z) > 1.25) continue;
    veg.tryTree(R.chance(0.75) ? 'spruce' : 'pine', x, z, y, 4.5, { s: R.range(0.8, 1.25) });
  }
  for (let i = 0; i < 9; i++) {
    const a = R.range(185, 345), r = R.range(41, 44);
    const [x, z] = susPolar(a, r);
    p.push(x, W.ground(x, z) - 0.2, z, R.next() * 6); P.rock(W, { s: R.range(0.6, 1.3), color: 0xd0c8b8 }); p.pop();
  }
  // grass and flowers on the commons
  for (let i = 0; i < 260; i++) {
    const [x, z] = susPolar(R.range(-180, 180), R.range(15.8, 38));
    if (W.cell.col.query(x - 0.4, z - 0.4, x + 0.4, z + 0.4).some((s) => W.cell.col.overlaps(s, x, z, 0.4))) continue;
    veg.grass(x, z, W.ground(x, z), { flowers: R.chance(0.15) });
  }

  buildMakeshiftRoad(W, veg);
}

// ---------------------------------------------------------------- a lot with its house
function buildLot(W, veg, L, R) {
  const p = W.p;
  const { x: ox, z: oz, rot, toW } = L.frame;
  const hw = L.w / 2, f = L.f;
  const gy = W.ground(ox, oz);
  const gateX = f * (hw - (L.gate === 'big' ? 3.4 : 2.4));
  const gateW = L.gate === 'big' ? 4.6 : 1.6;
  const corners = [[-hw, 0], [hw, 0], [hw, -L.d], [-hw, -L.d], [-hw, 0]].map(([a, b]) => toW(a, b));
  P.fence(W, corners, L.fence, { gaps: [{ i: 0, at: (gateX + hw) / L.w, w: gateW }], color: L.fenceColor });
  p.push(ox, gy, oz, rot);
  // gate
  {
    const [wx, wz] = toW(gateX, 0);
    p.push(gateX, W.ground(wx, wz) - gy, 0, 0);
    if (L.gate === 'big') P.bigGate(W, 4.4, { color: L.id === 'relu' ? 0x2a2a2a : R.pick([0x7a5636, 0x5a6a7a, 0x6a4a2a]) });
    else { p.push(-0.75, 0, 0, -1.2); p.box(L.fence === 'metal' ? 'tin' : 'wood', 1.4, 1.3, 0.05, 0.7, 0.1, 0, { color: L.fenceColor ?? 0x7a6a50, tm: 1.2 }); p.pop(); }
    p.pop();
  }
  // house
  const H = L.house;
  const hx = f * (-hw + H.w / 2 + 2.0), hz = -3.0 - H.d / 2;
  const [hwx, hwz] = toW(hx, hz);
  const hy = W.groundMin(hwx, hwz, rot, H.w, H.d) - gy;
  p.push(hx, hy, hz, 0);
  const info = P.house(W, { ...H, door: { side: 'front', at: f * (H.w / 2 - 1.6) }, windows: { front: 2, back: 2, left: 1, right: 1 }, lit: 0.55 });
  p.pop();
  // (a house that is always locked has an inside too, open on Sunday mornings: world/sundayHouses.js)
  const sun = !L.interior && SUNDAY_BY_LOT['sus:' + L.id];
  W.doors.push({ lot: 'sus:' + L.id, pos: info.door.pos, spawn: info.door.spawn, yawIn: info.door.yawIn, interior: L.interior || sun || null, sunday: !!sun, owner: L.owner ?? (sun ? SUNDAY_HOUSES.find((H) => H.id === sun)?.owner : null) ?? null, name: L.name, msg: L.msg });
  L.anchor = info.anchor;
  // yard
  const put = (lx, lz, r, fn, o = {}) => { const [wx, wz] = toW(lx, lz); p.push(lx, W.ground(wx, wz) - gy, lz, r); const out = fn(W, o); p.pop(); return out; };
  const side = f * (hw - 1.9);                // the strip beside the house
  for (const e of L.extras) {
    switch (e) {
      case 'woodpile': put(f * (hw - 0.75), -8.6, f * PI / 2, P.woodpile, { w: 2.6, h: 1.3 }); break;
      case 'coop': put(side, -12.2, 0, P.coop); break;
      case 'haystack': put(f * (-hw + 2.2), -11.8, 0, P.haystack, { s: 0.9 }); break;
      case 'well': put(side, -4.8, 0.3, P.well); break;
      case 'laundry': put(side, -11.2, PI / 2, (w) => P.laundryLine(w, 4.0)); break;
      case 'garden': { const cx = f * (-hw + H.w / 2 + 2.0); const [wx, wz] = toW(cx, -L.d + 2.1); p.push(cx, W.ground(wx, wz) - gy, -L.d + 2.1, 0); P.gardenBed(W, H.w - 0.6, 2.8, 'mixed'); p.pop(); break; }
      case 'bench': put(f * (-hw + 2.4), 1.0, 0, P.bench); break;
      case 'beehives': for (let i = 0; i < 3; i++) put(f * (-hw + 2 + i * 1.5), -12.6, 0, P.beehive); break;
      case 'cart': put(side - f * 0.2, -11.6, 0.4, P.cart, { hay: true }); break;
      case 'car': break;           // Relu's black car waits outside the gate, keys in the house (data/cars.js)
      case 'tires': put(side, -9.6, 0, (w) => P.tireStack(w, 5)); put(side - f * 0.9, -10.2, 0, (w) => P.tireStack(w, 3)); break;
      case 'doghouse': put(f * (hw - 1.3), -2.4, -f * PI / 2, P.doghouse, { color: 0x3a3a3a }); break;
      case 'punchbag': put(f * (-hw + 3.2), -11.8, 0, () => {
        // Relu's punching bag, hung from a beam between two posts
        for (const s of [-1, 1]) p.box('wood', 0.14, 2.6, 0.14, s * 1.2, 0, 0, { color: 0x4a3420 });
        p.box('wood', 2.6, 0.14, 0.14, 0, 2.5, 0, { color: 0x4a3420 });
        p.box('metal', 0.02, 0.5, 0.02, 0, 2.0, 0, { color: 0x6a6a6a, cast: false });
        p.cyl('paint', 0.22, 0.22, 0.95, 0, 1.05, 0, { color: 0x6a1a14, seg: 8 });
        const [cx, cz] = xzw(W, 0, 0); W.cell.col.addOBB(cx, cz, 1.3, 0.2, p.rot(), W.ground(cx, cz), W.ground(cx, cz) + 2.6);
      }); break;
      case 'mushrooms': put(side, -5.0, 0, () => {
        // a drying rack of mushrooms. In the jar they go. Into the zacuscă. Yes.
        p.box('wood', 1.6, 0.06, 0.8, 0, 0.85, 0, { color: 0x8a6a48 });
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.06, 0.85, 0.06, sx * 0.72, 0, sz * 0.33, { color: 0x6a5038, cast: false });
        p.box('wicker', 1.4, 0.02, 0.6, 0, 0.92, 0, { color: 0xc8a070, cast: false });
        for (let i = 0; i < 14; i++) { const mx = -0.6 + (i % 7) * 0.2, mz = -0.15 + Math.floor(i / 7) * 0.3; p.cyl('paint', 0.06, 0.04, 0.02, mx, 0.95, mz, { seg: 6, color: 0xb88a5a, cast: false }); }
        const [cx, cz] = xzw(W, 0, 0); W.cell.col.addOBB(cx, cz, 0.8, 0.4, p.rot(), W.ground(cx, cz), W.ground(cx, cz) + 0.95);
      }); break;
      case 'walnut': case 'plum': { const [tx, tz] = toW(f * (-hw + 1.8), -L.d + 1.8); veg.tree(e, tx, tz, W.ground(tx, tz), { s: R.range(0.75, 0.95) }); break; }
    }
  }
  // gate signs
  if (L.id === 'relu') {
    signAt(W, 'ATENȚIE\nCÂINE RĂU', 'handRed', 0.62, 0.42, gateX - f * (gateW / 2 + 0.6), 1.45, 0.12, { px: 48 });
    signAt(W, 'ȘI STĂPÂNI RĂI', 'handRed', 0.8, 0.22, gateX - f * (gateW / 2 + 0.6), 1.05, 0.12, { px: 40 });
  }
  if (L.id === 'florica') signAt(W, 'VÂND OUĂ\nși ciuperci', 'cardboard', 0.9, 0.55, gateX + f * 2.2, 1.1, 0.15, { px: 48 });
  if (L.id === 'pavel') signAt(W, 'MIERE', 'hand', 0.7, 0.3, gateX + f * 1.8, 1.15, 0.15, { px: 48 });
  p.pop();
}

// ---------------------------------------------------------------- buildings
export function churchSus(W) {
  const p = W.p;
  const wall = 0xf4f0e4, roofC = 0x2a4a5a;
  const w = 5.6, d = 9, h = 5.0;
  const y = p.world(0, 0, 0, new THREE.Vector3()).y;
  p.box('concrete', w + 0.4, 0.7, d + 0.4, 0, -0.5, 0, { color: 0x8a867c });
  p.box('plaster', w, h, d, 0, 0.2, 0, { color: wall, tm: 3 });
  W.cell.col.addOBB(...xzw(W, 0, 0), w / 2 + 0.2, d / 2 + 0.2, p.rot(), y - 0.5, y + 9);
  p.push(0, 0, 0, PI / 2); p.gableRoof('tin', d, w, 2.6, h + 0.2, { color: roofC, overhang: 0.5 }); p.pop();
  for (const s of [-1, 1]) p.geo('plaster', gableGeo(w, 2.6, 2, 0.16), 0, h + 0.2, s * (d / 2 - 0.08), { color: wall });
  // apse at the back
  p.cyl('plaster', 2.2, 2.2, h - 0.6, 0, 0.2, -d / 2, { seg: 10, color: wall, col: true });
  p.cone('tin', 2.6, 1.8, 0, h - 0.4, -d / 2, { seg: 10, color: roofC });
  // bell tower at the front, 13.5 m of plaster and conviction
  const tz = d / 2 + 1.7;
  p.box('plaster', 3.4, 13.5, 3.4, 0, 0.2, tz, { color: wall, tm: 3, col: true });
  p.box('paint', 3.6, 0.3, 3.6, 0, 13.7, tz, { color: roofC });
  p.cyl('plaster', 1.55, 1.55, 2.1, 0, 14.0, tz, { seg: 8, color: wall });
  for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.box('paint', 0.45, 1.3, 0.1, Math.sin(a) * 1.57, 14.4, tz + Math.cos(a) * 1.57, { ry: a, color: 0x2a2a30, cast: false }); }
  p.geo('tin', latheGeo([[0, 0], [1.85, 0], [1.95, 0.5], [1.55, 1.3], [0.75, 2.2], [0.3, 3.2], [0.2, 4.3], [0, 4.7]], 8), 0, 16.1, tz, { color: roofC });
  p.box('gold', 0.12, 1.5, 0.12, 0, 20.7, tz, { color: 0xd8b040 });
  p.box('gold', 0.8, 0.12, 0.12, 0, 21.55, tz, { color: 0xd8b040 });
  // windows
  for (const s of [-1, 1]) for (let i = 0; i < 2; i++) { p.push(s * w / 2, 0, -2.2 + i * 3.6, s * PI / 2); P.windowAt(W, 0, 2.0, { w: 0.85, h: 1.9, frame: 0x8a6a40, lit: true }); p.pop(); }
  // the door, in the tower
  p.push(0, 0, tz + 1.7, 0);
  P.doorSlab(W, 0, 0.2, { color: 0x5a3a20, w: 1.3, h: 2.35 });
  p.quad('icon', 0.7, 0.95, 0, 3.35, 0.06, { cast: false });
  p.box('concrete', 2.2, 0.2, 1.0, 0, 0, 0.5, { color: 0x9a968c, col: true });
  signAt(W, 'SLUJBA: CÂND VINE\nPĂRINTELE DIN JOS', 'paper', 0.62, 0.4, 0.95, 1.3, 0.06, { px: 40, back: false });
  p.pop();
  const pos = p.world(0, 1.2, tz + 1.8, new THREE.Vector3());
  const out = p.world(0, 0, tz + 3.0, new THREE.Vector3());
  return { pos, spawn: { x: out.x, z: out.z, yaw: W.worldYawOf(0, 1) }, yawIn: W.worldYawOf(0, -1), bell: p.world(0, 14.8, tz, new THREE.Vector3()) };
}

export function townhallSus(W, veg) {
  const p = W.p;
  const w = 12, d = 9;
  const info = P.house(W, { w, d, h: 3.0, floors: 2, wallMat: 'plasterOld', wall: 0xd8ccb0, band: 0x8a6a4a, plinth: 0x6e6a60, roof: 'tinRust', roofType: 'hip', door: { side: 'front', at: 0 }, windows: { front: 4, back: 3, left: 2, right: 2 }, lit: 0, frame: 0xc8c0b0, chimney: false, gutter: false,
    skipWindow: (side, f, x) => side === 'front' && f === 1 && Math.abs(x) < 2 });
  const top = info.top;
  p.push(0, 0, d / 2, 0);
  // the old sign, rusted; the new note, in a plastic sleeve
  signAt(W, 'PRIMĂRIA COMUNEI\nBORCANU DE SUS', 'rusty', 3.0, 0.6, 0, 3.02, 0.12, { px: 72 });
  signAt(W, 'PRIMĂRIA ESTE ÎNCHISĂ.\nSatul ține de comuna Borcanu:\nprimăria, la Borcanu de Jos.\nProgram cu publicul: miercuri,\n10:00–10:15, o dată pe lună,\ndacă vine autobuzul.', 'paper', 1.05, 0.82, 1.55, 1.25, 0.07, { px: 40, back: false });
  // planks over the ground-floor windows, and over half of the upper ones
  for (const [x, y] of [[-3.6, 1.45], [3.6, 1.45], [3.6, 4.45]]) {
    p.box('wood', 1.35, 0.15, 0.04, x, y + 0.75, 0.12, { rz: 0.55, color: 0x8a6a48, cast: false });
    p.box('wood', 1.35, 0.15, 0.04, x, y + 0.3, 0.14, { rz: -0.5, color: 0x7a5a3a, cast: false });
  }
  // the balcony for speeches, from which nobody has spoken since 1994: its door
  // boarded up, one corbel cracked, half of the railing gone downhill with the rest
  const fy = 0.5 + 3.0;
  p.box('paint', 1.4, 2.3, 0.08, 0, fy, 0.0, { color: 0xb8b0a0, cast: false });
  p.quad('windowDark', 1.2, 2.15, 0, fy + 1.1, 0.05, { color: 0x1a1a18, cast: false });
  for (const [yy, r] of [[fy + 1.65, 0.3], [fy + 1.0, -0.28], [fy + 0.4, 0.08]]) p.box('wood', 1.55, 0.16, 0.04, 0, yy, 0.1, { rz: r, color: 0x8a6a48, cast: false });
  p.box('concrete', 3.6, 0.15, 1.1, 0, fy - 0.12, 0.55, { color: 0xb8b2a4 });
  for (const s of [-1, 1]) {
    p.push(s * 1.66, 0, 0, 0);
    const crack = s > 0 ? 0.06 : 0;
    p.box('concrete', 0.24, 0.3, 0.9, 0, fy - 0.42, 0.45, { color: 0xb0aa9c, rx: crack });
    p.box('concrete', 0.24, 0.24, 0.5, 0, fy - 0.66, 0.25, { color: 0xb0aa9c });
    p.pop();
  }
  const rail = { color: 0x5a4030, h: 0.95 };
  p.push(-1.78, fy + 0.03, 1.06, 0); P.railing(W, 2.0, { ...rail, broken: [[1.55, 2.0]] }); p.pop();
  p.push(-1.78, fy + 0.03, 0.04, -PI / 2); P.railing(W, 1.0, rail); p.pop();
  p.box('metal', 1.9, 0.05, 0.05, 1.0, 3.75, 1.05, { rz: -0.45, color: 0x5a4030, cast: false });   // what is left of the top rail
  for (const [x, l, r] of [[0.55, 0.5, 0.2], [0.95, 0.35, -0.5], [1.7, 0.6, 0.35]]) p.box('metal', 0.022, l, 0.022, x, fy + 0.04, 1.06, { rz: r, color: 0x5a4030, cast: false });
  // the flag pole, and what is left of the flag
  p.box('metal', 0.04, 0.04, 1.8, -2.4, 4.2, 0.9, { rx: -0.6, color: 0x7a7a7a, cast: false });
  for (const [k, c] of [[-1, 0x5a6a8a], [0, 0xc8b878]]) p.box('cloth', 0.26, 0.42, 0.02, -2.4 + k * 0.27, 4.5, 1.95, { color: c, cast: false });
  // the steps, cracked, and a pile of what fell off the roof
  p.box('paint', 0.04, 0.02, 0.9, 0.3, 0.51, 0.35, { ry: 0.6, color: 0x5a5650, cast: false });
  for (let i = 0; i < 7; i++) p.box(i % 3 ? 'roofTiles' : 'brick', 0.42, 0.07, 0.28, 4.3 + Math.sin(i * 2.1) * 0.35, 0.02 + (i % 3) * 0.05, 1.3 + Math.cos(i * 1.7) * 0.3, { ry: i * 0.9, rx: (i % 2 ? 0.25 : -0.2), color: 0xb87a5a, cast: false, tm: 0.3 });
  p.pop();
  // a birch seedling in the gutter, the only new employee in thirty years
  { const v = p.world(-4.8, top + 0.1, d / 2 + 0.2, new THREE.Vector3()); veg.tree('birch', v.x, v.z, v.y, { s: 0.22, col: false }); }
  { const v = p.world(5.0, top + 0.1, -d / 2 - 0.2, new THREE.Vector3()); veg.tree('bush', v.x, v.z, v.y, { s: 0.35, col: false }); }
  return { ...info.door, anchor: info.anchor };
}

export function clinicSus(W) {
  const p = W.p;
  const w = 10, d = 7;
  const info = P.house(W, { w, d, h: 2.9, wall: 0xf4f4ee, band: 0x3a7ab0, plinth: 0x58687a, roof: 'tin', roofColor: 0x8a9aa0, door: { side: 'front', at: -2.6 }, windows: { front: 3, back: 2, left: 1, right: 1 }, lit: 0.9, frame: 0xf4f4ee, awning: true });
  W.susClinicAnchor = info.anchor;
  p.push(0, 0, d / 2, 0);
  signAt(W, 'DISPENSAR UMAN', 'white', 3.3, 0.42, 1.0, 3.06, 0.12, { px: 56 });
  signAt(W, 'PROGRAM: 8–16\nURGENȚE: STRIGAȚI TARE', 'paper', 0.82, 0.42, -1.25, 1.25, 0.07, { px: 40, back: false });
  // the white box with the red cross, on a bracket, visible from the ring
  p.box('metal', 0.05, 0.05, 0.55, 4.6, 2.75, 0.28, { color: 0x3a3a3a, cast: false });
  p.box('paint', 0.08, 0.72, 0.72, 4.6, 2.2, 0.75, { color: 0xf8f8f8 });
  for (const s of [-1, 1]) {
    p.box('paint', 0.02, 0.5, 0.15, 4.6 + s * 0.05, 2.31, 0.75, { color: 0xc81e1e, cast: false });
    p.box('paint', 0.02, 0.15, 0.5, 4.6 + s * 0.05, 2.485, 0.75, { color: 0xc81e1e, cast: false });
  }
  // a bench to wait on, and Viorica's bicycle with the basket
  p.push(2.4, 0, 1.2, 0); P.bench(W); p.pop();
  // (her bicycle lies on the ground by the wall, and can be ridden — or stolen: entities/bikes.js)
  { const q = p.world(-4.3, 0, 1.5, new THREE.Vector3()); W.vioricaBike = { x: q.x, z: q.z, yaw: p.rot() - PI / 2 }; }
  p.pop();
  return info.door;
}

// ---------------------------------------------------------------- the makeshift road
// Drumul Provizoriu, built in 1998 out of the landslide itself: a signpost where it
// leaves the old road, painted tyres along the drop, a turning terrace with a
// mirror and a troiță, and a lot of signs nobody reads twice.
function buildMakeshiftRoad(W, veg) {
  const p = W.p;
  const R = new RNG(1998);
  const T = MAKESHIFT_TERRACE;
  // where it leaves the old road
  p.push(-146.5, W.ground(-146.5, -219.4), -219.4, PI / 2 + 0.55);
  P.postSign(W, '← BORCANU DE SUS 2 KM\nDRUM PROVIZORIU (1998)', 'blue', 2.0, 0.55, { metal: true, height: 2.3 });
  p.pop();
  p.push(-152.5, W.ground(-152.5, -228.6), -228.6, PI / 2);
  P.postSign(W, 'RODAC TRAC\n← SUS   JOS →', 'white', 1.1, 0.42, { metal: true });
  p.pop();
  // along the foot of the cliff: fallen stones and one honest sign
  p.push(-198, W.ground(-198, -201.8), -201.8, PI / 2);
  P.postSign(W, 'ATENȚIE!\nCAD PIETRE', 'danger', 0.9, 0.62, { metal: true });
  p.pop();
  for (let i = 0; i < 14; i++) {
    const x = R.range(-246, -176), z = -205.5 - R.range(3.4, 7.5) + (x + 246) * -0.05;
    p.push(x, W.ground(x, z) - 0.15, z, R.next() * 6); P.rock(W, { s: R.range(0.35, 0.9), color: 0xd0c8b8 }); p.pop();
  }
  // the terrace: tyres round the outside of the hairpin, boulders beyond, a troiță in the middle
  for (let a = 105; a <= 255; a += 10) {
    const x = T.x + Math.cos(a * DEG) * 9.7, z = T.z + Math.sin(a * DEG) * 9.7, y = W.ground(x, z);
    p.push(x, y, z, Math.atan2(Math.cos(a * DEG), Math.sin(a * DEG)));
    tyre(W, a % 20 === 5 ? 0xd02a20 : 0xf0f0ea);
    p.pop();
    W.cell.col.addCircle(x, z, 0.4, y - 0.2, y + 0.55);
  }
  for (let a = 115; a <= 245; a += 26) {
    const x = T.x + Math.cos(a * DEG) * 12.2, z = T.z + Math.sin(a * DEG) * 12.2;
    p.push(x, W.ground(x, z) - 0.3, z, R.next() * 6); P.rock(W, { s: R.range(1.0, 1.7), color: 0xd0c8b8 }); p.pop();
  }
  p.push(T.x - 1.2, T.y, T.z, PI / 2); P.troita(W); p.pop();
  p.push(T.x + 1.4, T.y, T.z - 1.6, PI / 2 + 0.6);
  P.postSign(W, 'ÎNTOARCERE\nAUTOBUZ', 'white', 1.0, 0.42, { metal: true });
  p.pop();
  // the convex mirror at the hairpin, so you can see the Rodac Trac coming (you will hear it first)
  {
    const x = T.x - 9.2, z = T.z - 4.4, y = W.ground(x, z);
    p.push(x, y, z, Math.atan2(T.x + 2 - x, T.z - z));
    p.box('metal', 0.08, 2.6, 0.08, 0, 0, 0, { color: 0x6a6a6a });
    p.cylC('paint', 0.42, 0.42, 0.08, 0, 2.75, 0.06, { rx: PI / 2, seg: 12, color: 0xe86020 });
    p.cylC('glass', 0.36, 0.36, 0.05, 0, 2.75, 0.1, { rx: PI / 2, seg: 12, color: 0xb8c8d8 });
    p.pop();
    W.cell.col.addCircle(x, z, 0.12, y, y + 3);
  }
  // round the cliff face: painted tyres along the drop, every few metres
  const helix = MAKESHIFT.filter((q) => q[2] != null && Math.hypot(q[0] - T.x, q[1] - T.z) > T.turn + 0.5).map(([x, z]) => [x, z]);
  // (not where the Rodac Trac swings out at the top, turning in and out of the street)
  const BR = busRoutes();
  const onBusPath = (x, z) => [BR.out, BR.in].some((R) => R.S.some((q) => {
    if ((q.x - x) ** 2 + (q.z - z) ** 2 > 100) return false;
    // the front section of the bus, from its bumper to its back, over the front axle here
    const fx = Math.sin(q.h), fz = Math.cos(q.h), dx = x - q.x, dz = z - q.z;
    const along = dx * fx + dz * fz, across = dx * fz - dz * fx;
    return along > -7.35 && along < 3.1 && Math.abs(across) < 1.25 + 0.55;
  }));
  let k = 0;
  for (const [x, z] of resamplePolyline(helix, 6.5)) {
    const dx = x - SUS.x, dz = z - SUS.z, l = Math.hypot(dx, dz);
    const ox = x + dx / l * 2.75, oz = z + dz / l * 2.75, y = W.ground(ox, oz);
    if (onBusPath(ox, oz)) continue;
    p.push(ox, y, oz, Math.atan2(dx, dz));
    tyre(W, k++ % 2 ? 0xd02a20 : 0xf0f0ea);
    p.pop();
    W.cell.col.addCircle(ox, oz, 0.4, y - 0.2, y + 0.55);
  }
  // signs at the bottom and the top of the climb
  {
    const [x, z] = susPolar(102, 59.6);
    p.push(x, W.ground(x, z), z, Math.atan2(-1, 0.25));
    P.postSign(W, 'PANTĂ 22%\nFOLOSIȚI FRÂNA DE MOTOR\nȘI RUGĂCIUNEA', 'white', 1.6, 0.7, { metal: true, height: 2.2 });
    p.pop();
  }
  {
    const [x, z] = susPolar(-3, 45.2);
    p.push(x, W.ground(x, z), z, PI - 0.4);
    P.postSign(W, 'DRUM PROVIZORIU\n1998 — 1998', 'handRed', 1.3, 0.5);
    p.pop();
  }
  void veg; void MAKESHIFT_TOP; void SUS_RING;
}

// a half-buried tyre, painted, as every proper mountain road demands (front faces +z)
function tyre(W, color) {
  const p = W.p;
  p.cylC('paint', 0.38, 0.38, 0.24, 0, 0.16, 0, { rx: PI / 2, seg: 10, color });
  p.cylC('paint', 0.19, 0.19, 0.26, 0, 0.16, 0, { rx: PI / 2, seg: 8, color: 0x1a1a1a, cast: false });
}

// ---------------------------------------------------------------- interiors
let registered = false;
function registerSusInteriors() {
  if (registered || !G.cells) return;
  registered = true;
  const cells = G.cells;
  const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);

  // ---- the abandoned townhall
  cells.register(mkCell('townhall_sus', 'Primăria Borcanu de Sus', { owner: null, env: { ambient: 0x8a8c94, ground: 0x24221e, intensity: 0.9, fog: 0x0c0c0c, fogDensity: 0.035 }, ambience: 'abandoned' }, (W, cell) => {
    const p = W.p;
    const old = { wall: 'plasterOld', floor: 'linoleum', floorColor: 0x8a8274 };
    // the hall
    room(W, { x0: -2, z0: 0, x1: 2, z1: 7, h: 3.0, ...old, wallColor: 0xc8c0a8, openings: [{ side: 'E', at: 2.6, w: 1.1 }, { side: 'W', at: 2.6, w: 1.1 }, { side: 'N', at: 0, w: 1.4 }] });
    exitDoor(W, cell, 0, 7.1, PI, 'Borcanu de Sus');
    // the mayor's office (east)
    room(W, { x0: 2, z0: 0, x1: 6.5, z1: 5, h: 3.0, wall: 'plasterOld', wallColor: 0xd0c4a4, floor: 'floorBoards', floorColor: 0x9a8a74, skip: ['W'] });
    p.push(4.6, 0, 1.6, 0); F.desk(W, { papers: true }); p.pop();
    p.push(4.2, 0.22, 0.75, 0.4); p.box('wood', 0.42, 0.05, 0.42, 0, 0, 0, { color: 0x3a1a10, rz: 1.45 }); p.box('wood', 0.42, 0.42, 0.05, 0, 0, -0.2, { color: 0x3a1a10, rz: 1.45 }); p.pop();   // the mayor's chair, on its back
    p.push(6.4, 0, 3.2, -PI / 2); F.filingCabinet(W); p.pop();
    p.push(6.4, 0, 4.1, -PI / 2); F.filingCabinet(W); p.box('metal', 0.44, 0.26, 0.5, 0, 0.92, 0.35, { color: 0x7a8070 }); p.pop();   // a drawer, open since 1994
    p.push(4.6, 0, 0.02, 0); p.box('paint', 0.62, 0.8, 0.005, 0, 1.75, 0.0, { color: 0xe4dcc4, cast: false }); p.box('metal', 0.03, 0.03, 0.06, 0, 2.2, 0.03, { color: 0x3a3a3a, cast: false }); p.pop();   // where the portrait was
    p.push(2.2, 0, 4.6, PI / 2); p.box('metal', 0.6, 0.75, 0.6, 0, 0, 0, { color: 0x4a4a46, col: true }); p.box('metal', 0.08, 0.08, 0.04, 0.12, 0.45, 0.31, { color: 0xb8a040, cast: false }); p.pop(); // the safe
    winIn(W, 6.49, 1.8, -PI / 2, { curtain: false });
    F.ceilingBulb(W, 4.4, 3.0, 2.4, { intensity: 0.01 });
    addContainer(cell, { id: 'townhallSus:safe', name: 'Seiful Primăriei', ro: 'Seiful', verb: 'Deschide', pos: V(2.2, 0.5, 4.6), radius: 0.5, contents: [['stampSus', 1], ['lei1994', 3]] });
    addActivator(cell, { pos: V(4.6, 1.75, 0.1), radius: 0.4, verb: 'Examinează', sub: 'Un dreptunghi mai curat pe perete', onUse() { G.ui.notify('A clean rectangle where the portrait of the mayor used to hang. The portrait went to Borcanu de Jos in 1996, with the typewriter and the bulbs. The nail stayed. The nail is loyal.'); } });
    item(cell, 'bookRoadFile', 4.3, 0.78, 1.5, { uid: 'townhallSus:roadFile' });
    item(cell, 'lei1994', 5.0, 0.78, 1.8, { uid: 'townhallSus:lei' });
    // the secretariat (west)
    room(W, { x0: -6.5, z0: 0, x1: -2, z1: 5, h: 3.0, wall: 'plasterOld', wallColor: 0xc8ccc0, floor: 'linoleum', floorColor: 0x8a8274, skip: ['E'] });
    p.push(-4.4, 0, 2.2, PI); F.desk(W, { papers: true }); p.pop();
    p.box('paint', 0.45, 0.04, 0.35, -4.9, 0.78, 2.3, { color: 0x6a6a64, cast: false });   // the dust shape of a typewriter
    p.push(-6.4, 0, 1.4, PI / 2); F.filingCabinet(W); p.pop();
    p.push(-6.4, 0, 3.6, PI / 2); F.shelf(W, 1.6, 2.0, 4, { color: 0x5a4a3a }); p.pop();
    for (let i = 0; i < 7; i++) p.box('paint', 0.3, 0.005, 0.22, -5.6 + (i % 4) * 0.6, 0.005 + i * 0.001, 0.8 + Math.floor(i / 4) * 1.4, { ry: i * 0.9, color: 0xe8e2d0, cast: false });
    p.push(-4.4, 0, 0.02, 0); F.calendarWall(W, 0.4, 1.7); p.pop();
    winIn(W, -6.49, 3.0, PI / 2, { curtain: false });
    item(cell, 'bookSusMinutes', -4.0, 0.78, 2.0, { uid: 'townhallSus:minutes' });
    addActivator(cell, { pos: V(-4.0, 1.85, 0.1), radius: 0.3, verb: 'Citește Calendarul', sub: 'Calendar, 1994', onUse() { G.ui.notify('A calendar from 1994, open at October. On the 14th, in pen: "ȘEDINȚĂ. ALUNECAREA." On the 15th: "ALUNECAREA." After that, nothing. Nobody turned the page.'); } });
    // the council room (north): long table, the last agenda, pigeons
    room(W, { x0: -4.5, z0: -6, x1: 4.5, z1: 0, h: 3.0, wall: 'plasterOld', wallColor: 0xd0c8b4, floor: 'floorBoards', floorColor: 0x8a7a64, skip: ['S'] });
    p.push(0, 0, -3.2, 0);
    p.box('wood', 1.2, 0.05, 4.2, 0, 0.73, 0, { color: 0x5a3a20 });
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.06, 0.73, 0.06, sx * 0.5, 0, sz * 1.95, { color: 0x4a2a14, cast: false });
    p.pop();
    cell.col.addBox(-0.62, 0, -5.3, 0.62, 0.78, -1.1);
    for (const [x, z, r, down] of [[-1.0, -4.6, PI / 2, false], [-1.0, -3.2, PI / 2, false], [-1.4, -1.9, 2.2, true], [1.0, -4.6, -PI / 2, false], [1.1, -3.3, -PI / 2 + 0.4, false], [1.0, -1.9, -PI / 2, false]]) {
      p.push(x, down ? 0.22 : 0, z, r);
      if (down) { p.box('wood', 0.42, 0.05, 0.42, 0, 0, 0, { color: 0x6a4a2a, rz: 1.45 }); p.box('wood', 0.42, 0.42, 0.05, 0, 0, -0.2, { color: 0x6a4a2a, rz: 1.45 }); } else F.chair(W, { color: 0x6a4a2a });
      p.pop();
    }
    p.push(0, 0, -5.98, 0);
    signAt(W, 'ȘEDINȚA DIN 14.X.1994\n1. Alunecarea.\n2. Alunecarea (continuare).\n3. Cine ia mașina de scris.', 'forest', 2.2, 1.1, 0, 1.4, 0.02, { px: 44, back: false });
    p.pop();
    // pigeons, who hold the quorum now
    for (const [x, z, r] of [[0.2, -4.4, 0.3], [-0.3, -2.4, 2.0], [0.1, -1.6, 4.1]]) {
      p.push(x, 0.78, z, r);
      p.sphere('paint', 0.11, 0, 0.1, 0, { sx: 0.8, sz: 1.3, color: 0x8a8a92 });
      p.sphere('paint', 0.06, 0, 0.22, 0.1, { color: 0x6a6a74 });
      p.box('paint', 0.03, 0.02, 0.04, 0, 0.21, 0.17, { color: 0xc89a4a, cast: false });
      p.pop();
    }
    // the hole in the ceiling, and the daylight that comes through it
    p.box('paint', 1.2, 0.02, 0.9, 1.9, 2.99, -4.4, { color: 0xf8f4e0, cast: false });
    p.box('paint', 1.3, 0.005, 1.0, 1.9, 0.004, -4.3, { color: 0xd8d0b0, cast: false });
    for (let i = 0; i < 5; i++) p.box('plasterOld', 0.25, 0.08, 0.2, 1.5 + (i % 3) * 0.35, 0.0, -4.0 - (i % 2) * 0.5, { ry: i, color: 0xc8c0a8, cast: false });
    cell.addLight(V(1.9, 2.2, -4.4), { color: 0xe8f0ff, intensity: 5, distance: 7 });
    cell.addLight(V(0, 2.4, 3.5), { color: 0xc8d0e0, intensity: 2.5, distance: 7 });
    cell.addLight(V(4.4, 2.2, 2.6), { color: 0xd8e0e8, intensity: 2.2, distance: 6 });
    cell.addLight(V(-4.4, 2.2, 2.6), { color: 0xd8e0e8, intensity: 2.2, distance: 6 });
    addActivator(cell, { pos: V(0, 1.4, -5.9), radius: 0.9, verb: 'Citește Tabla', sub: 'Ordinea de zi', onUse() { G.ui.notify('The last agenda of the Council of Borcanu de Sus, in chalk. Point 3 has been ticked. The typewriter is in Borcanu de Jos, in Doamna Mirela\'s office, where it is also not used.'); G.flags.readSusAgenda = true; } });
    // the hall: a dead plant, a bench, the old notice board
    p.push(1.75, 0, 5.4, -PI / 2); P.bench(W, { back: true }); p.pop();
    p.push(-1.6, 0, 6.3, 0); p.cyl('paint', 0.18, 0.14, 0.35, 0, 0, 0, { color: 0xa85a30, seg: 7, col: true }); p.cyl('wood', 0.015, 0.015, 0.8, 0, 0.35, 0, { color: 0x5a4a30, seg: 3, cast: false }); p.pop();
    p.push(-1.98, 0, 4.4, PI / 2); signAt(W, 'AVIZIER\n— Taxa pe câini: 15 lei\n— Ședință marți\n— S-a găsit o capră', 'paper', 1.1, 0.8, 0, 1.5, 0.02, { px: 40, back: false }); p.pop();
  }));

  // ---- the clinic: waiting room in front, consulting room behind
  cells.register(mkCell('clinic_sus', 'Dispensarul Uman Borcanu de Sus', { owner: 'viorica', env: { ambient: 0xc8d0d0, ground: 0x404448, intensity: 1.25, fog: 0x0c0e10, fogDensity: 0.01 }, ambience: 'office' }, (W, cell) => {
    const p = W.p;
    room(W, { x0: -3.6, z0: 0, x1: 3.6, z1: 4.4, h: 2.9, wall: 'kitchenTiles', wallColor: 0xf0f4f4, floor: 'linoleum', floorColor: 0xd0dcd8, openings: [{ side: 'N', at: 1.8, w: 1.1 }] });
    room(W, { x0: -3.6, z0: -4.6, x1: 3.6, z1: 0, h: 2.9, wall: 'wallRoller', wallColor: 0xe4eef0, floor: 'linoleum', floorColor: 0xd0dcd8, skip: ['S'] });
    exitDoor(W, cell, -1.8, 4.5, PI, 'Borcanu de Sus');
    winIn(W, 1.4, 4.49, PI, { curtain: false });
    winIn(W, 3.59, -2.4, -PI / 2, { curtain: true });
    // waiting room: chairs along the walls, posters, and the ashtray under the no-smoking sign
    for (let i = 0; i < 4; i++) { p.push(-3.2, 0, 0.9 + i * 0.75, PI / 2); F.chair(W, { color: 0x3a6a8a }); p.pop(); }
    for (let i = 0; i < 3; i++) { p.push(3.2, 0, 1.8 + i * 0.75, -PI / 2); F.chair(W, { color: 0x3a6a8a }); p.pop(); }
    p.push(-3.58, 0, 2.0, PI / 2);
    signAt(W, 'SPĂLAȚI-VĂ\nPE MÂINI!', 'white', 0.7, 0.45, -0.9, 1.75, 0.02, { px: 48, back: false });
    signAt(W, 'FUMATUL\nINTERZIS', 'red', 0.6, 0.4, 0.6, 1.75, 0.02, { px: 48, back: false });
    p.pop();
    p.push(-3.0, 0, 3.6, 0); p.box('wood', 0.5, 0.55, 0.5, 0, 0, 0, { color: 0x6a5038, col: true }); p.cyl('glass', 0.09, 0.08, 0.04, 0, 0.55, 0, { seg: 8, color: 0x8a9a9a, cast: false }); p.pop();
    p.push(0, 0, 0.02, 0);
    signAt(W, 'CIUPERCILE SE CULEG\nNUMAI CU ASISTENTA', 'paper', 1.1, 0.45, -1.4, 1.7, 0.02, { px: 40, back: false });
    p.pop();
    p.push(3.58, 0, 3.2, -PI / 2); signAt(W, 'VACCINAȚI-VĂ!\n(sau măcar\nveniți la control)', 'paper', 0.75, 0.6, 0, 1.75, 0.02, { px: 40, back: false }); p.pop();
    p.push(2.6, 0, 4.0, PI); p.cyl('paint', 0.22, 0.18, 0.4, 0, 0, 0, { color: 0xb05a30, seg: 7, col: true }); p.sphere('leaves', 0.42, 0, 0.75, 0, { color: 0x4a7a3a }); p.pop();
    F.ceilingBulb(W, 0, 2.9, 2.2, { intensity: 7, color: 0xe8f4ff });
    // consulting room
    p.push(1.5, 0, -3.4, PI); F.desk(W, { papers: true }); p.pop();
    p.push(1.5, 0, -4.1, PI); F.chair(W, { color: 0xe8e8e8 }); p.pop();
    p.push(1.2, 0, -2.6, 0); F.chair(W, { color: 0x3a6a8a }); p.pop();
    p.push(-2.6, 0, -2.6, PI / 2);
    p.box('metal', 0.75, 0.62, 1.9, 0, 0, 0, { color: 0xd8d8d8 });
    p.box('cloth', 0.72, 0.08, 1.85, 0, 0.62, 0, { color: 0xf4f4f4 });
    p.box('cloth', 0.5, 0.12, 0.35, 0, 0.7, -0.7, { color: 0xf8f8f8 });
    p.pop();
    cell.col.addBox(-3.6, 0, -3.5, -1.65, 0.75, -1.7);
    p.push(-1.4, 0, -4.35, 0);   // the medicine cabinet
    p.box('paint', 1.2, 1.8, 0.4, 0, 0, 0, { color: 0xf4f4f4, col: true });
    p.box('glass', 1.1, 1.0, 0.02, 0, 0.7, 0.21, { color: 0xc8d8e8, cast: false });
    for (let i = 0; i < 10; i++) p.box('paint', 0.08, 0.14, 0.08, -0.45 + (i % 5) * 0.22, 0.75 + Math.floor(i / 5) * 0.45, 0.05, { color: [0xf0f0f0, 0xd8a040, 0x5a8ab0, 0xc84a3a][i % 4], cast: false });
    p.pop();
    p.push(3.2, 0, -0.7, -PI / 2);   // the column scale, older than the nurse
    p.box('metal', 0.5, 0.08, 0.6, 0, 0, 0, { color: 0x3a3a3a });
    p.box('metal', 0.08, 1.7, 0.08, 0, 0.08, -0.25, { color: 0xd8d8d8, col: true });
    p.box('metal', 0.5, 0.04, 0.04, 0, 1.5, -0.2, { color: 0xb8b8b8, cast: false });
    p.pop();
    p.push(3.58, 0, -1.8, -PI / 2); for (let i = 0; i < 12; i++) p.box('paint', i % 2 ? 0.1 : 0.2, 0.012, 0.01, 0, 0.8 + i * 0.1, 0.01, { color: 0x2a2a2a, cast: false }); p.pop();   // height chart
    p.push(-3.3, 0, -0.6, PI / 2); F.sink(W); p.pop();
    p.push(3.2, 0, -3.6, -PI / 2); F.jarShelf(W, 1.4, 1.6, 3, { colors: [0x6a4a2a, 0x8a5a2a, 0x7a3a1a] }); p.pop();   // the mushroom zacuscă, for medicinal purposes
    p.push(1.5, 0, -4.58, 0); signAt(W, 'ASIST. MED. VIORICA\nORAR: 8–16', 'plaque', 0.9, 0.3, 0, 1.9, 0.02, { px: 40, back: false }); p.pop();
    F.ceilingBulb(W, 0, 2.9, -2.3, { intensity: 7, color: 0xe8f4ff });
    item(cell, 'algocalmin', 1.1, 0.78, -3.2, { owner: 'viorica', uid: 'clinic:algo1' });
    item(cell, 'zacuscaCiuperci', 3.2, 0.68, -3.55, { owner: 'viorica', uid: 'clinic:zac1' });
    addContainer(cell, { id: 'clinic:cabinet', name: 'Dulapul cu Medicamente', ro: 'Dulapul', pos: V(-1.4, 1.1, -4.2), radius: 0.6, contents: [['algocalmin', 2], ['ceaiMusetel', 2]], owner: 'viorica' });
    addActivator(cell, {
      pos: V(3.2, 1.0, -0.75), radius: 0.45, verb: 'Cântărește-te', sub: 'Cântarul dispensarului', priority: -0.3,
      onUse() {
        const kg = 74 + Math.round(G.inventory.weight?.() ?? 0);
        G.audio?.play('scrape');
        G.ui.notify(kg > 100 ? `${kg} kg. The scale sighs. Most of it is jars. Viorica writes it down anyway.` : `${kg} kg, with boots. The scale is from 1979 and has never lied, except about Nea Pavel.`);
      },
    });
  }));

  // ---- Florica's house
  cells.register(mkCell('house_florica', 'Casa Floricăi', { owner: 'florica', env: { ambient: 0xa89880, ground: 0x3a2a20, intensity: 1.15, fog: 0x0c0906, fogDensity: 0.01 } }, (W, cell) => {
    const r = peasantHouse(W, cell, { extName: 'Borcanu de Sus', kitchenWall: 0xf0ecd8, roomWall: 0xd8e8f0, chest: [['doily', 2], ['wallet', 1]], bufet: [['jarEmpty', 3], ['plate', 2]], wardrobe: [['batic', 1]] });
    const t = r.kt.top;
    item(cell, 'zacuscaCiuperci', t.x - 0.3, t.y, t.z, { owner: 'florica', uid: 'florica:zac' });
    item(cell, 'mushroom', t.x + 0.2, t.y, t.z + 0.15, { owner: 'florica' });
    item(cell, 'mushroom', t.x + 0.35, t.y, t.z - 0.1, { owner: 'florica' });
    item(cell, 'bread', t.x + 0.45, t.y, t.z + 0.2, { owner: 'florica' });
    W.p.push(0.3, 0, -4.58, 0); F.photoFrame(W, -0.6, 1.6, { color: 0x8a7a6a }); W.p.pop();
    addActivator(cell, { pos: V(-0.3, 1.8, -4.5), radius: 0.3, verb: 'Privește Poza', sub: 'O fotografie de familie', onUse() { G.ui.notify('A photograph from 1993: a young woman with a jar, and an older one with two. Behind them, a road that is not there any more. On the back: "Florica și mama, înainte de alunecare."'); } });
  }));
  void events;
}
