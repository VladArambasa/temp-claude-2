// PARKING: where a car that comes for somebody (Taxi Caxi called on the phone, the police,
// the ambulance, the firemen, the gendarmes) can stop on the roads Taxi Caxi knows, and the
// way there; and the way on from wherever a car happens to stand on a road.
//
// A car may stop anywhere along a segment except: on the single tracks the Rodac Trac uses
// (the forest road, the provisional road), anywhere else in the Rodac Trac's way (the main
// road, its lane through the square, the street in Borcanu de Sus), in the taxi's own way out
// of its stand, too close to a junction, or where its body would touch something solid.
import { G } from '../game.js';
import { SEGMENTS, NODES, TAXI_DESTS, planTrip, chainPoints, tripPath } from './taxiNet.js';
import { busRoutes } from './busRoute.js';

const NARROW = new Set(['forest', 'bypass', 'legA', 'terrace', 'helix']);
const NO_PARK = new Set(['standOut', 'standRing']);
// the biggest of the cars that come (the vans): half-width, front and back of the body from
// the middle of the wheelbase, and the wheelbase (the front axle is on the path)
export const PARK_BODY = { hw: 0.98, front: 2.32, back: -2.32, wb: 2.48 };
const BUS_CLEAR = 3.7;          // from the centre of a parked car to the centre line of the bus
// the taxi's stops (each at the end of its lay-by or track) are places to stop as well
const STOPS = new Set(TAXI_DESTS.map((d) => d.node).filter((n) => n !== 'stand'));
const END_GAP = 6;              // metres kept free at each end of a segment (the junctions)
const STEP = 2;

// ---------------------------------------------------------------- the bus's way
let BUSG = null;
function busGrid() {
  if (BUSG) return BUSG;
  BUSG = new Map();
  const R = busRoutes();
  for (const key of ['out', 'in']) {
    const r = R[key];
    for (let i = 0; i < r.n; i++) {
      const q = r.S[i];
      const k = Math.floor(q.x / 4) + ',' + Math.floor(q.z / 4);
      let a = BUSG.get(k);
      if (!a) BUSG.set(k, (a = []));
      a.push(q.x, q.z);
    }
  }
  return BUSG;
}
// how far is (x, z) from the nearest point of the bus's way (up to `r`; Infinity beyond)
export function busDist(x, z, r = BUS_CLEAR) {
  const g = busGrid();
  let best = Infinity;
  const i0 = Math.floor((x - r) / 4), i1 = Math.floor((x + r) / 4), j0 = Math.floor((z - r) / 4), j1 = Math.floor((z + r) / 4);
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const a = g.get(i + ',' + j);
    if (!a) continue;
    for (let k = 0; k < a.length; k += 2) { const d = Math.hypot(a[k] - x, a[k + 1] - z); if (d < best) best = d; }
  }
  return best;
}

// ---------------------------------------------------------------- polylines
function lengths(pts) {
  const L = [0];
  for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i].x - pts[i - 1].x, pts[i].z - pts[i - 1].z));
  return L;
}
// the polyline from its start to distance d along it (the last point interpolated)
function cutTo(pts, L, d) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length; i++) {
    if (L[i] < d - 1e-6) { out.push(pts[i]); continue; }
    const t = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    out.push({ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t, tag: pts[i - 1].tag, r: 0 });
    break;
  }
  return out;
}
// …and from distance d to its end
function cutFrom(pts, L, d) {
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= d + 1e-6) continue;
    const t = (d - L[i - 1]) / Math.max(1e-6, L[i] - L[i - 1]);
    return [{ x: pts[i - 1].x + (pts[i].x - pts[i - 1].x) * t, z: pts[i - 1].z + (pts[i].z - pts[i - 1].z) * t, tag: pts[i - 1].tag, r: 0 }, ...pts.slice(i)];
  }
  return [pts[pts.length - 1]];
}
// a segment's centre line in the direction of travel
const centre = (seg, rev) => (rev ? [...seg.pts].reverse() : seg.pts);
const tagAt = (pts, L, d) => { for (let i = 1; i < pts.length; i++) if (L[i] >= d) return pts[i - 1].tag; return pts[pts.length - 1].tag; };

// is the body of a car with its front axle at (fx, fz), heading h, clear of everything solid?
export function bodyClear(fx, fz, h, B = PARK_BODY, col = G.cells?.get('exterior')?.col) {
  if (!col || !G.terrain) return true;
  const sx = Math.sin(h), cz = Math.cos(h);
  const mx = fx - sx * B.wb / 2, mz = fz - cz * B.wb / 2;          // the middle of the wheelbase
  const r = 0.2;
  for (let z = B.back + r; z <= B.front - r + 1e-6; z += 0.4) {
    for (let x = -B.hw + r; x <= B.hw - r + 1e-6; x += 0.4) {
      const wx = mx + x * cz + z * sx, wz = mz - x * sx + z * cz;
      const g = G.terrain.getHeight(wx, wz);
      for (const s of col.query(wx - r, wz - r, wx + r, wz + r)) {
        if (s.dyn || !s.on || s.y1 <= g + 0.3 || s.y0 >= g + 2.15) continue;
        if (col.overlaps(s, wx, wz, r)) return false;
      }
    }
  }
  return true;
}

// ---------------------------------------------------------------- the spots
let SPOTS = null;
// Every place a car may stop: { seg, rev, d (metres along the centre line), x, z (front axle,
// in its lane), h (heading), tag }.
export function parkingSpots() {
  if (SPOTS) return SPOTS;
  SPOTS = [];
  for (const seg of SEGMENTS) {
    if (NO_PARK.has(seg.id)) continue;
    for (const rev of [false, true]) {
      const c = centre(seg, rev), L = lengths(c), len = L[L.length - 1];
      const ds = [];
      for (let d = END_GAP; d <= len - END_GAP + 1e-6; d += STEP) ds.push(d);
      if (STOPS.has(rev ? seg.a : seg.b)) ds.push(len);
      for (const d of ds) {
        if (NARROW.has(tagAt(c, L, Math.min(d, len - 0.01)))) continue;
        const cut = cutTo(c, L, d);
        if (cut.length < 2) continue;
        const off = chainPoints([{ seg: { pts: cut, lane: seg.lane || 0 }, rev: false }]);
        const e = off[off.length - 1], p = off[off.length - 2];
        const h = Math.atan2(e.x - p.x, e.z - p.z);
        // the whole body, front axle to the back bumper, out of the bus's way
        const mx = e.x - Math.sin(h) * PARK_BODY.wb / 2, mz = e.z - Math.cos(h) * PARK_BODY.wb / 2;
        if (busDist(e.x, e.z) < BUS_CLEAR || busDist(mx, mz) < BUS_CLEAR || busDist(mx - Math.sin(h) * 1.2, mz - Math.cos(h) * 1.2) < BUS_CLEAR) continue;
        if (!bodyClear(e.x, e.z, h)) continue;
        SPOTS.push({ seg, rev, d, x: e.x, z: e.z, h, tag: tagAt(c, L, d) });
      }
    }
  }
  return SPOTS;
}

// The nearest spot to (x, z). o.skip(spot) can turn some down (a spot already taken).
export function nearestSpot(x, z, o = {}) {
  let best = null, bd = o.maxD ?? 900;
  for (const s of parkingSpots()) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < bd && !(o.skip && o.skip(s))) { bd = d; best = s; }
  }
  return best;
}

// The chain of segments from a junction to a spot: the way to the segment, then the segment
// up to the spot (where the path ends, and the car stops). null when there is no way, or
// when the way would come down the same segment from the other end and turn back on itself.
export function chainToSpot(fromNode, spot) {
  const a = spot.rev ? spot.seg.b : spot.seg.a;
  const head = fromNode === a ? [] : planTrip(fromNode, a);
  if (!head) return null;
  if (head.length && head[head.length - 1].seg === spot.seg) return null;
  const c = centre(spot.seg, spot.rev), L = lengths(c);
  return [...head, { seg: { pts: cutTo(c, L, spot.d), lane: spot.seg.lane || 0, len: spot.d }, rev: false }];
}
// The best place to stop for somebody at (x, z), coming from a junction: near them first of
// all, and then by the shorter way. → { spot, chain } or null.
export function bestSpot(x, z, fromNode, o = {}) {
  const near = [];
  for (const s of parkingSpots()) {
    const d = Math.hypot(s.x - x, s.z - z);
    if (d < (o.maxD ?? 900) && !(o.skip && o.skip(s))) near.push([d, s]);
  }
  near.sort((A, B) => A[0] - B[0]);
  let best = null, bs = Infinity;
  for (const [d, s] of near.slice(0, 40)) {
    if (best && d > near[0][0] + 25) break;
    const chain = chainToSpot(fromNode, s);
    if (!chain) continue;
    const score = d + 0.02 * chainLength(chain);
    if (score < bs) { bs = score; best = { spot: s, chain, dist: d }; }
  }
  return best;
}
export function chainLength(chain) { let L = 0; for (const e of chain) L += e.seg.len ?? lengths(e.seg.pts).at(-1); return L; }

// Where on the roads is a car whose front axle stands at (x, z), heading h? The closest point
// of a segment's centre line (within r), the way of travel along it that matches the heading.
export function onRoad(x, z, h, r = 7) {
  let best = null, bd = r;
  const hx = Math.sin(h), hz = Math.cos(h);
  for (const seg of SEGMENTS) {
    const c = seg.pts;
    let acc = 0;
    for (let i = 1; i < c.length; i++) {
      const ax = c[i - 1].x, az = c[i - 1].z, bx = c[i].x, bz = c[i].z;
      const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz, l = Math.sqrt(l2);
      if (l < 1e-6) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (z - az) * dz) / l2));
      const d = Math.hypot(ax + dx * t - x, az + dz * t - z);
      if (d < bd) { bd = d; best = { seg, d: acc + l * t, fwd: (dx * hx + dz * hz) >= 0, dist: d }; }
      acc += l;
    }
  }
  return best;
}

// The way from a car standing on a road (anywhere along a segment, not only at a junction) to
// a junction or stop: on along the segment the way it faces, or back the other way (turning
// the car round first), whichever is shorter. → { chain, len, turn } or null (not on a road).
export function chainFromRoad(x, z, h, toNode) {
  const at = onRoad(x, z, h);
  if (!at) return null;
  const seg = at.seg, total = lengths(seg.pts).at(-1);
  const opts = [];
  for (const fwdDir of [true, false]) {
    // travelling with the segment's own direction (a → b) or against it
    const withSeg = at.fwd === fwdDir;
    const rev = !withSeg;
    const c = centre(seg, rev), L = lengths(c);
    const dHere = withSeg ? at.d : total - at.d;
    const end = rev ? seg.a : seg.b;
    const tail = end === toNode ? [] : planTrip(end, toNode);
    if (!tail) continue;
    const rest = cutFrom(c, L, dHere);
    const part = rest.length >= 2 && total - dHere > 1.5 ? [{ seg: { pts: rest, lane: seg.lane || 0, len: total - dHere }, rev: false }] : [];
    const chain = [...part, ...tail];
    if (!chain.length) continue;
    opts.push({ chain, len: chainLength(chain) + (fwdDir ? 0 : 40), turn: !fwdDir, real: chainLength(chain) });
  }
  if (!opts.length) return null;
  opts.sort((a, b) => a.len - b.len);
  const o = opts[0];
  return { chain: o.chain, len: o.real, turn: o.turn };
}

// A drivable path along a chain, from where the front axle is.
export function pathFor(chain, start) { return chain && chain.length ? tripPath(chain, start) : null; }

export { NODES };
