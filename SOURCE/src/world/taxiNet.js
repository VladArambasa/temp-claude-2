// TAXI CAXI: the roads it knows. Părintele Haralambie's fleet (one Dacia, two drivers)
// waits at its stand by the church and goes anywhere on the map that has a name, except
// to the bandits of Peștera Cepei ("the Părinte forbids it, and so does the clutch").
//
// The network is a handful of centre lines (segments) that meet at junctions; a trip is
// the shortest chain of segments from where the taxi stands to the stop of a destination.
// On the two-lane roads the taxi keeps to the right, in the lanes the Rodac Trac uses;
// everywhere else it drives down the middle, as everybody does. Round the statue in the
// square it goes on a ring, which is also where it turns round. Every stop is off the
// bus's way, so that a waiting taxi never blocks the Rodac Trac.
import { MAKESHIFT, MAKESHIFT_TOP, susAt } from './layout.js';
import { makePath } from './busRoute.js';

const DEG = Math.PI / 180;

// metres per second: faster than the Rodac Trac where it can, slower where Mache says so
export const TAXI_SPEED = { ring: 6.5, link: 7.5, town: 18, dirt: 12, path: 7.5, track: 10, forest: 14, bypass: 6.5, legA: 13, terrace: 5, helix: 9, street: 7.5, bay: 3.5, field: 7, yard: 7, lane: 6 };

// the stand: in front of the church, nose to the square
export const TAXI_STAND = { x: 8.0, z: -25.0, yaw: 0 };
// the parking spot during the Liturgy is the stand itself (the Părinte likes to see it)

const RING_R = 9;
const ringPt = (a) => [Math.cos(a * DEG) * RING_R, Math.sin(a * DEG) * RING_R];
function arc(a0, a1, step = 9) {
  const out = [], n = Math.max(1, Math.round(Math.abs(a1 - a0) / step));
  for (let i = 0; i <= n; i++) out.push(ringPt(a0 + ((a1 - a0) * i) / n));
  return out;
}
const R_N = -90, R_STAND = -62, R_E = -14, R_S = 90, R_W = 180;

// ---------------------------------------------------------------- junctions and stops
const P = {
  stand: [TAXI_STAND.x, TAXI_STAND.z],
  standOut: [8.0, -19.0],
  rN: ringPt(R_N), rStand: ringPt(R_STAND), rE: ringPt(R_E), rS: ringPt(R_S), rW: ringPt(R_W),
  qN: [0, -19], qS: [0, 19], qW: [-18, 0], qE: [18.5, 0],
  mGard: [0, -62], mMast: [0, -100], mOcol: [0, -121], mEnd: [0.8, -126], gardEnd: [-100, -76],
  fB: [4, -172], fC: [-52, -236],
  mk0: [MAKESHIFT[0][0], MAKESHIFT[0][1]], mkJ: [MAKESHIFT[2][0], MAKESHIFT[2][1]], mk6: [MAKESHIFT[6][0], MAKESHIFT[6][1]],
  mkTop: [MAKESHIFT_TOP[0], MAKESHIFT_TOP[1]],
  susJ: susAt(30, 0),
  mSE: [0, 72], mView: [0, 100.5],
  jCiu: [95.5, 97.7], jFas: [-61.5, 99.6], jField: [-151.2, 112.95], jLB: [140, -236], jCea: [-139.4, -6.15],
  // stops
  monastery: [-189.6, -50.3], forest: [24, -184.5], factory: [196, 33], sus: susAt(23, 5.7), cemetery: [50, -44],
  hermit: [79, -215], ocol: [-21, -130.5], mast: [108, -107.7], waterfall: [188, -251.1], bridge: [0, 187.5],
  brokenbridge: [-151.2, 185], viewpoint: [-72, 98.4], bus: [161.5, -180.5],
  autogara: [0, 143], makeshift: [-187.74, -203.83], school: [-110, -1], ceaunari: [-140, 4.6], quarry: [262, 47],
  turnFasole: [-195.4, 137.2], turnCiuperci: [191, 137.2],
};

// [x, z] → {x, z} with a tag (speed class) and a corner radius
const pts = (list, tag, r) => list.map((q) => ({ x: q[0], z: q[1], tag: q[2] ?? tag, r: q[3] ?? r }));
const mk = (i0, i1) => MAKESHIFT.slice(i0, i1 + 1).map(([x, z, y], i) => [x, z, i0 + i < 8 ? 'legA' : y != null && i0 + i < 21 ? 'terrace' : 'helix', i0 + i < 8 ? 12 : 0]);

// segments: a centre line between two junctions, its lane (how far right of the centre the
// taxi keeps, on two-lane roads) and its speed class
export const SEGMENTS = [
  // the square
  { id: 'standOut', a: 'stand', b: 'standOut', pts: pts([P.stand, P.standOut], 'link', 6) },
  { id: 'standRing', a: 'standOut', b: 'rStand', pts: pts([P.standOut, [6.6, -13.0], P.rStand], 'link', 6) },
  { id: 'ringN', a: 'rN', b: 'rStand', pts: pts(arc(R_N, R_STAND), 'ring', 9) },
  { id: 'ringNE', a: 'rStand', b: 'rE', pts: pts(arc(R_STAND, R_E), 'ring', 9) },
  { id: 'ringSE', a: 'rE', b: 'rS', pts: pts(arc(R_E, R_S), 'ring', 9) },
  { id: 'ringSW', a: 'rS', b: 'rW', pts: pts(arc(R_S, R_W), 'ring', 9) },
  { id: 'ringNW', a: 'rW', b: 'rN', pts: pts(arc(R_W, 270), 'ring', 9) },
  { id: 'linkN', a: 'rN', b: 'qN', pts: pts([P.rN, P.qN], 'link', 6) },
  { id: 'linkS', a: 'rS', b: 'qS', pts: pts([P.rS, P.qS], 'link', 6) },
  { id: 'linkW', a: 'rW', b: 'qW', pts: pts([P.rW, P.qW], 'link', 6) },
  // (north of Nuya's table and his tricycle)
  { id: 'linkE', a: 'rE', b: 'qE', pts: pts([P.rE, [11.6, -2.2], [15, -1.6], P.qE], 'link', 5) },
  { id: 'cemetery', a: 'standOut', b: 'cemetery', pts: pts([P.standOut, [11.0, -17.4], [14, -16], [30, -34], P.cemetery], 'path', 5) },
  // the main road north, the forest, Drumul Provizoriu, Borcanu de Sus (the bus's way)
  { id: 'mainN1', a: 'qN', b: 'mGard', lane: 1.6, pts: pts([P.qN, [0, -60], P.mGard], 'town', 9) },
  { id: 'mainN1b', a: 'mGard', b: 'mMast', lane: 1.6, pts: pts([P.mGard, P.mMast], 'town', 9) },
  // Ulița Gardului, west off the main road (the firemen's way to Nea Tache's yard)
  { id: 'gardului', a: 'mGard', b: 'gardEnd', pts: pts([P.mGard, [-40, -64], [-78, -68], P.gardEnd], 'lane', 6) },
  { id: 'mainN2', a: 'mMast', b: 'mOcol', lane: 1.6, pts: pts([P.mMast, [0, -118], P.mOcol], 'town', 9) },
  { id: 'mainN3', a: 'mOcol', b: 'mEnd', lane: 0.8, pts: pts([P.mOcol, P.mEnd], 'forest', 10) },
  { id: 'forestA', a: 'mEnd', b: 'fB', pts: pts([P.mEnd, [3, -149, 'forest', 6], [8.2, -155.5, 'bypass', 5], [9.6, -162.5, 'bypass', 5], [7, -169, 'bypass', 5], P.fB], 'forest', 14) },
  { id: 'forestB', a: 'fB', b: 'fC', pts: pts([P.fB, [-14, -205], P.fC], 'forest', 14) },
  { id: 'trackC', a: 'fC', b: 'mk0', pts: pts([P.fC, [-92, -226], [-140, -222], P.mk0], 'forest', 14) },
  { id: 'mk1', a: 'mk0', b: 'mkJ', pts: pts(mk(0, 2), 'legA', 12) },
  { id: 'mk2', a: 'mkJ', b: 'mk6', pts: pts(mk(2, 6), 'legA', 12) },
  { id: 'mk3', a: 'mk6', b: 'mkTop', pts: pts(mk(6, MAKESHIFT.length - 1), 'helix', 0) },
  { id: 'susStreet', a: 'mkTop', b: 'susJ', lane: 1.5, pts: pts([P.mkTop, susAt(37.5, 0), P.susJ], 'street', 7) },
  // (on the side away from the bus's lane, by the road down to the church)
  { id: 'susBay', a: 'susJ', b: 'sus', pts: pts([P.susJ, susAt(29, 3.2), susAt(26.5, 5.6), P.sus], 'bay', 4) },
  // the lay-by where the provisional road begins (further up it is all embankment, terrace and
  // cliff, the Rodac Trac's, with nowhere to stop; the altar is down in the wood, on foot)
  { id: 'provBay', a: 'mkJ', b: 'makeshift', pts: pts([P.mkJ, [-180.73, -208.27], [-183.44, -205.14], P.makeshift], 'bay', 4) },
  { id: 'ocol', a: 'mOcol', b: 'ocol', pts: pts([P.mOcol, [-3.5, -121.6], [-10, -125.2], P.ocol], 'path', 5) },
  // (round the north side of Domnul Sandu's fence: the footpath goes through his garden)
  { id: 'mast', a: 'mOcol', b: 'mast', pts: pts([P.mOcol, [8, -120.6], [56, -120.3], [66, -116], [80, -108], P.mast], 'path', 5) },
  { id: 'trackB1', a: 'fB', b: 'forest', pts: pts([P.fB, P.forest], 'path', 5) },
  { id: 'trackB2', a: 'forest', b: 'hermit', pts: pts([P.forest, [36, -192], [70, -212], P.hermit], 'path', 5) },
  { id: 'trackB3', a: 'hermit', b: 'jLB', pts: pts([P.hermit, [86, -215.3], [92.5, -215.8], [98.5, -219.6], [104, -223.6], P.jLB], 'path', 5) },
  { id: 'trackB4', a: 'jLB', b: 'waterfall', pts: pts([P.jLB, [182, -250], P.waterfall], 'path', 5) },
  { id: 'lostBus', a: 'jLB', b: 'bus', pts: pts([P.jLB, [150, -204], [158, -190], P.bus], 'track', 6) },
  // the main road south
  { id: 'mainS1', a: 'qS', b: 'mSE', lane: 1.6, pts: pts([P.qS, P.mSE], 'town', 9) },
  { id: 'mainS2', a: 'mSE', b: 'mView', lane: 1.6, pts: pts([P.mSE, P.mView], 'town', 9) },
  { id: 'mainS3', a: 'mView', b: 'autogara', lane: 1.6, pts: pts([P.mView, [0, 129], P.autogara], 'town', 9) },
  { id: 'mainS4', a: 'autogara', b: 'bridge', lane: 1.6, pts: pts([P.autogara, P.bridge], 'town', 9) },
  { id: 'prunilor', a: 'mSE', b: 'jCiu', pts: pts([P.mSE, [36, 74], [70, 84], P.jCiu], 'dirt', 8) },
  { id: 'ciupercii', a: 'jCiu', b: 'turnCiuperci', pts: pts([P.jCiu, [118, 106], [150, 108.4], [174, 109], [186, 113], [190, 124], [191, 133], P.turnCiuperci], 'track', 8) },
  { id: 'view', a: 'mView', b: 'jFas', pts: pts([P.mView, [-40, 100.5], P.jFas], 'path', 5) },
  { id: 'view2', a: 'jFas', b: 'viewpoint', pts: pts([P.jFas, P.viewpoint], 'path', 5) },
  { id: 'fasolei1', a: 'jFas', b: 'jField', pts: pts([P.jFas, [-74.4, 104.8], [-90, 108.4], [-130, 112.4], P.jField], 'track', 8) },
  { id: 'fasolei2', a: 'jField', b: 'turnFasole', pts: pts([P.jField, [-170, 113.4], [-186, 117], [-194, 126], [-195.6, 135], P.turnFasole], 'track', 8) },
  { id: 'podului', a: 'jField', b: 'brokenbridge', pts: pts([P.jField, [-151.6, 150], P.brokenbridge], 'field', 6) },
  // east and west
  { id: 'east', a: 'qE', b: 'factory', pts: pts([P.qE, [60, 2], [110, 8], [160, 22], P.factory], 'town', 9) },
  { id: 'yard', a: 'factory', b: 'quarry', pts: pts([P.factory, [204, 33.5], [208, 43], [236, 45], P.quarry], 'yard', 6) },
  { id: 'west1', a: 'qW', b: 'school', pts: pts([P.qW, [-60, 2], P.school], 'dirt', 8) },
  { id: 'west2', a: 'school', b: 'jCea', pts: pts([P.school, P.jCea], 'dirt', 8) },
  { id: 'ceaunari', a: 'jCea', b: 'ceaunari', pts: pts([P.jCea, [-139.8, 2], P.ceaunari], 'track', 4) },
  { id: 'west3', a: 'jCea', b: 'monastery', pts: pts([P.jCea, [-150, -8], [-172, -26], [-186, -46], P.monastery], 'dirt', 8) },
];

// The destinations: the places on the map, each with its stop (and what the driver says).
export const TAXI_DESTS = [
  { id: 'borcanu', node: 'stand', group: 'sat', name: 'Borcanu de Jos (the stand, by the church)' },
  { id: 'school', node: 'school', group: 'sat', name: 'Școala Gimnazială' },
  { id: 'cemetery', node: 'cemetery', group: 'sat', name: 'Cimitirul' },
  { id: 'autogara', node: 'autogara', group: 'sat', name: 'Autogara Rodac Trac' },
  { id: 'bridge', node: 'bridge', group: 'sat', name: 'Podul cel Bun' },
  { id: 'ceaunari', node: 'ceaunari', group: 'sat', name: 'Tabăra Ceaunarilor' },
  { id: 'monastery', node: 'monastery', group: 'sat', name: 'Mănăstirea Sfântului Borcan' },
  { id: 'viewpoint', node: 'viewpoint', group: 'campuri', name: 'Masa de pe Deal' },
  { id: 'turnFasole', node: 'turnFasole', group: 'campuri', name: 'Turnul Fasolei' },
  { id: 'brokenbridge', node: 'brokenbridge', group: 'campuri', name: 'Podul în Reparații' },
  { id: 'turnCiuperci', node: 'turnCiuperci', group: 'campuri', name: 'Turnul Ciupercii' },
  { id: 'factory', node: 'factory', group: 'est', name: 'Combinatul Abandonat' },
  { id: 'quarry', node: 'quarry', group: 'est', name: 'Cariera Combinatului' },
  { id: 'mast', node: 'mast', group: 'est', name: 'Antena Mare' },
  { id: 'ocol', node: 'ocol', group: 'padure', name: 'Ocolul Silvic' },
  { id: 'forest', node: 'forest', group: 'padure', name: 'Pădurea Mare' },
  { id: 'hermit', node: 'hermit', group: 'padure', name: 'Tabăra Pustnicului' },
  { id: 'bus', node: 'bus', group: 'padure', name: 'Autobuzul Pierdut' },
  { id: 'waterfall', node: 'waterfall', group: 'padure', name: 'Cascada Zeamă' },
  { id: 'makeshift', node: 'makeshift', group: 'sus', name: 'Drumul Provizoriu', walk: 'Drumul Provizoriu. This is where it starts; the terrace is up there, twenty minutes on foot. Further up there is nowhere to stop: the road is the Rodac Trac\'s.' },
  { id: 'shrine', node: 'makeshift', group: 'sus', name: 'Altarul Vinetei', secret: true, walk: 'The altar? Down in the wood, below the provisional road. From here on foot: up the road to where the embankment begins, then down on the left, towards the smell of eggplant. I do not go down there; the car is the Părinte\'s.' },
  { id: 'sus', node: 'sus', group: 'sus', name: 'Borcanu de Sus' },
];
export const TAXI_GROUPS = [
  ['sat', 'Around the village'],
  ['campuri', 'Over the fields, to the towers'],
  ['est', 'East: the Combinat, the Antena'],
  ['padure', 'Through Pădurea Mare'],
  ['sus', 'Up the Drumul Provizoriu, to Borcanu de Sus'],
];
// (Peștera Cepei is not on the list: the bandits' camp. «I do not go there. Even Părintele does not go there.»)

export const NODES = P;

// ---------------------------------------------------------------- planning
const adj = new Map();
for (const s of SEGMENTS) {
  let L = 0;
  for (let i = 1; i < s.pts.length; i++) L += Math.hypot(s.pts[i].x - s.pts[i - 1].x, s.pts[i].z - s.pts[i - 1].z);
  s.len = L;
  for (const [from, to, rev] of [[s.a, s.b, false], [s.b, s.a, true]]) {
    if (!adj.has(from)) adj.set(from, []);
    adj.get(from).push({ to, seg: s, rev });
  }
}

// the shortest chain of segments between two junctions (Dijkstra; the map is small)
export function planTrip(from, to) {
  if (from === to) return [];
  const dist = new Map([[from, 0]]), prev = new Map(), done = new Set();
  for (;;) {
    let u = null, du = Infinity;
    for (const [k, d] of dist) if (!done.has(k) && d < du) { du = d; u = k; }
    if (u == null) return null;
    if (u === to) break;
    done.add(u);
    for (const e of adj.get(u) || []) {
      const nd = du + e.seg.len;
      if (nd < (dist.get(e.to) ?? Infinity)) { dist.set(e.to, nd); prev.set(e.to, e); }
    }
  }
  const chain = [];
  for (let n = to; n !== from;) { const e = prev.get(n); chain.unshift(e); n = e.rev ? e.seg.b : e.seg.a; }
  return chain;
}

// The points of a chain of segments, each traversed in its direction, the lanes laid off to
// the right of the way of travel (and eased in and out over a dozen metres).
export function chainPoints(chain) {
  const out = [];
  for (const { seg, rev } of chain) {
    const p = rev ? [...seg.pts].reverse() : seg.pts;
    const lane = seg.lane || 0;
    // a junction: the lane of the narrower road, and a tight corner (no cutting across the yards)
    p.forEach((q, i) => { if (out.length && i === 0) { const j = out[out.length - 1]; j.lane = Math.min(j.lane, lane); j.r = Math.min(j.r ?? 6, q.r ?? 6, 5); return; } out.push({ ...q, lane }); });
  }
  // ease the lane in and out: never more than 1 m of lane change per 7 m of road
  const L = [0];
  for (let i = 1; i < out.length; i++) L.push(L[i - 1] + Math.hypot(out[i].x - out[i - 1].x, out[i].z - out[i - 1].z));
  const want = out.map((q) => q.lane);
  for (let i = 1; i < out.length; i++) want[i] = Math.min(want[i], want[i - 1] + (L[i] - L[i - 1]) / 7);
  for (let i = out.length - 2; i >= 0; i--) want[i] = Math.min(want[i], want[i + 1] + (L[i + 1] - L[i]) / 7);
  // and lay it off: to the right of the direction of travel is (-dz, dx)
  return out.map((q, i) => {
    const a = out[Math.max(0, i - 1)], b = out[Math.min(out.length - 1, i + 1)];
    let dx = b.x - a.x, dz = b.z - a.z;
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    // at a corner the offset point sits on the bisector, a little further out
    let k = 1;
    if (i > 0 && i < out.length - 1) {
      const ux = q.x - a.x, uz = q.z - a.z, lu = Math.hypot(ux, uz) || 1, vx = b.x - q.x, vz = b.z - q.z, lv = Math.hypot(vx, vz) || 1;
      const c = (ux * vx + uz * vz) / (lu * lv);
      k = 1 / Math.max(0.6, Math.sqrt((1 + c) / 2));
    }
    const off = want[i] * k;
    return { x: q.x - dz * off, z: q.z + dx * off, tag: q.tag, r: q.r };
  });
}

// A drivable path (see busRoute.makePath) for a chain, starting where the taxi stands.
export function tripPath(chain, start) {
  const p = chainPoints(chain);
  if (start) { p[0] = { ...p[0], x: start.x, z: start.z }; }
  const dx = p[1].x - p[0].x, dz = p[1].z - p[0].z, l = Math.hypot(dx, dz) || 1;
  return makePath(p, { id: 'taxi', speeds: TAXI_SPEED, back: 6, backDir: [dx / l, dz / l], acc: 2.6, dec: 3.4, lat: 3.4 });
}

// the junction (or stop) where something standing at (x, z) is, if it is at one
// (graphOnly: only the junctions and stops the roads lead to, not a place it stopped on request)
export function nodeAt(x, z, r = 3, graphOnly = false) {
  let best = null, bd = r;
  for (const [k, q] of Object.entries(P)) {
    if (graphOnly && !adj.has(k)) continue;
    const d = Math.hypot(q[0] - x, q[1] - z);
    if (d < bd) { bd = d; best = k; }
  }
  return best;
}
