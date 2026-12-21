// The line of the Rodac Trac, both ways:
//   OUT: Autogara (Borcanu de Jos) → Centru → Pădurea Mare → Drumul Provizoriu → Borcanu de Sus
//   IN:  Borcanu de Sus → Drumul Provizoriu → Pădurea Mare → Biserica → Autogara
// A route is built from straight lines and arcs, its corners rounded with real
// fillets, then sampled every metre. Each sample knows its position, heading,
// height, the speed the driver allows himself there, and the time (in real
// seconds since departure) at which the timetable expects the front axle there.
import { MAKESHIFT, AUTOGARA, susAt, susPolar, SUS_RING } from './layout.js';

const DEG = Math.PI / 180;

// speed classes, m/s. (Faster than any DAC ever went: the valley's clock runs thirty
// times faster than ours, and the timetable says every two hours.)
export const SPEED = { loop: 8.5, town: 23, square: 9, forest: 18, bypass: 8, legA: 15, terrace: 5.5, helixUp: 9, helixDown: 10.5, street: 10, ring: 8.5 };
export const A_ACC = 2.1, A_DEC = 2.8, A_LAT = 3.8;

// where the front axle stands at each stop (the front door is 1.75 m further on)
export const STOP_POINTS = {
  jos: [AUTOGARA.x - AUTOGARA.r, AUTOGARA.z],
  centru: [1.6, 27.75],
  // on the way down: by the church, north of the Cămin (the people of Sus going to the Liturgy get off here)
  biserica: [-1.6, -40.35],
  sus: susPolar(-99.4, SUS_RING),
};
export const DWELL_CENTRU = 5;        // real seconds at the Centru stop (and at the church)

// ---------------------------------------------------------------- building
class Builder {
  constructor() { this.pts = []; }
  to(x, z, tag, r = 8) { this.pts.push({ x, z, tag, r }); return this; }
  many(list, tag, r = 8) { for (const [x, z] of list) this.to(x, z, tag, r); return this; }
  arc(cx, cz, rad, a0, a1, tag, step = 6) {
    // corners on an arc are filleted with the arc's own radius, so it stays an arc and joins smoothly
    const n = Math.max(1, Math.round(Math.abs(a1 - a0) / step));
    for (let i = 0; i <= n; i++) { const a = (a0 + ((a1 - a0) * i) / n) * DEG; this.to(cx + Math.cos(a) * rad, cz + Math.sin(a) * rad, tag, rad); }
    return this;
  }
}

// Replace every corner by an arc tangent to both legs (radius per vertex, shrunk to fit).
function fillet(pts) {
  const out = [pts[0]];
  for (let i = 1; i < pts.length - 1; i++) {
    const A = pts[i - 1], B = pts[i], C = pts[i + 1];
    const ux = B.x - A.x, uz = B.z - A.z, lu = Math.hypot(ux, uz);
    const vx = C.x - B.x, vz = C.z - B.z, lv = Math.hypot(vx, vz);
    if (lu < 1e-6 || lv < 1e-6) continue;
    const cos = (ux * vx + uz * vz) / (lu * lv);
    const phi = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (phi < 2 * DEG || !B.r) { out.push(B); continue; }
    let t = B.r * Math.tan(phi / 2);
    t = Math.min(t, lu * 0.48, lv * 0.48);
    const R = t / Math.tan(phi / 2);
    const p1 = { x: B.x - (ux / lu) * t, z: B.z - (uz / lu) * t }, p2 = { x: B.x + (vx / lv) * t, z: B.z + (vz / lv) * t };
    const cross = ux * vz - uz * vx;               // >0: turning towards +90° (clockwise on the map)
    const s = cross > 0 ? 1 : -1;
    // centre: from p1, perpendicular to u, on the inside of the turn
    const nx = -uz / lu * s, nz = ux / lu * s;
    const cx = p1.x + nx * R, cz = p1.z + nz * R;
    const a0 = Math.atan2(p1.z - cz, p1.x - cx), a1 = Math.atan2(p2.z - cz, p2.x - cx);
    let da = a1 - a0;
    while (da > Math.PI) da -= Math.PI * 2;
    while (da < -Math.PI) da += Math.PI * 2;
    const n = Math.max(2, Math.ceil(Math.abs(da) * R / 1.0));
    for (let k = 0; k <= n; k++) { const a = a0 + (da * k) / n; out.push({ x: cx + Math.cos(a) * R, z: cz + Math.sin(a) * R, tag: B.tag }); }
  }
  out.push(pts[pts.length - 1]);
  return out;
}

// Resample at 1 m; each sample: x, z, s, tag. s = 0 at the sample nearest `zero`.
function resample(pts, zero) {
  const S = [];
  let acc = 0;
  for (let i = 0; i < pts.length - 1; i++) {
    const a = pts[i], b = pts[i + 1];
    const l = Math.hypot(b.x - a.x, b.z - a.z);
    if (l < 1e-6) continue;
    while (acc <= l) {
      const t = acc / l;
      S.push({ x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t, tag: a.tag });
      acc += 1;
    }
    acc -= l;
  }
  const last = pts[pts.length - 1];
  S.push({ x: last.x, z: last.z, tag: last.tag });
  let k0 = 0, bd = Infinity;
  S.forEach((p, i) => { const d = Math.hypot(p.x - zero[0], p.z - zero[1]); if (d < bd) { bd = d; k0 = i; } });
  return { S, k0 };
}

function makeRoute(id, builder, zero, stops, opts) {
  const pts = fillet(builder.pts);
  const { S, k0 } = resample(pts, zero);
  const n = S.length;
  // heading
  for (let i = 0; i < n; i++) {
    const a = S[Math.max(0, i - 1)], b = S[Math.min(n - 1, i + 1)];
    S[i].h = Math.atan2(b.x - a.x, b.z - a.z);
  }
  // speed limits: the class of road, then the curve
  const v = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    let lim = (opts.speeds ?? SPEED)[S[i].tag] ?? 6;
    const a = S[Math.max(0, i - 3)], b = S[Math.min(n - 1, i + 3)];
    let dh = b.h - a.h;
    while (dh > Math.PI) dh -= Math.PI * 2;
    while (dh < -Math.PI) dh += Math.PI * 2;
    const k = Math.abs(dh) / Math.max(1, Math.min(i, 3) + Math.min(n - 1 - i, 3));
    if (k > 1e-4) lim = Math.min(lim, Math.sqrt((opts.lat ?? A_LAT) / k));
    v[i] = Math.max(1.2, lim);
  }
  // the stops: standstill at the start, at the end, and at intermediate stops
  const stopIdx = [k0, n - 1];
  const mids = [];
  for (const sp of stops) {
    let ki = k0, bd = Infinity;
    S.forEach((p, i) => { if (i <= k0) return; const d = Math.hypot(p.x - sp[0], p.z - sp[1]); if (d < bd) { bd = d; ki = i; } });
    stopIdx.push(ki); mids.push(ki);
  }
  for (const i of stopIdx) v[i] = 0;
  for (let i = 0; i < k0; i++) v[i] = 0;     // the run-in behind the start is never driven
  // acceleration and braking limits
  for (let i = k0 + 1; i < n; i++) v[i] = Math.min(v[i], Math.sqrt(v[i - 1] * v[i - 1] + 2 * (opts.acc ?? A_ACC)));
  for (let i = n - 2; i >= k0; i--) v[i] = Math.min(v[i], Math.sqrt(v[i + 1] * v[i + 1] + 2 * (opts.dec ?? A_DEC)));
  // the timetable
  const t = new Float32Array(n);
  for (let i = k0 + 1; i < n; i++) {
    const vm = Math.max(0.35, (v[i] + v[i - 1]) / 2);
    t[i] = t[i - 1] + 1 / vm;
    if (mids.includes(i)) t[i] += opts.dwell ?? 0;
  }
  for (let i = 0; i < k0; i++) t[i] = 0;
  const midStops = mids.map((i) => ({ i, s: i - k0, t0: t[i] - (opts.dwell ?? 0), t1: t[i] }));
  return { id, S, v, t, k0, n, length: n - 1 - k0, duration: t[n - 1], midStops, heights: null };
}

// ---------------------------------------------------------------- the two routes
function buildOut() {
  const b = new Builder();
  b.arc(AUTOGARA.x, AUTOGARA.z, AUTOGARA.r, 90, 180, 'loop', 7.5);                      // run-in: the last of the loop
  b.many([[7.2, 145], [4.6, 139], [2.3, 133]], 'loop', 6);
  b.many([[1.6, 126], [1.6, 34], [1.6, 22]], 'town', 9);
  b.many([[7.2, 13], [7.2, -12]], 'square', 9);
  b.many([[1.6, -21], [1.6, -118]], 'town', 10);
  b.many([[1.0, -126]], 'forest', 10);
  b.many([[3, -149]], 'forest', 6);
  b.many([[8.2, -155.5], [9.6, -162.5], [7, -169]], 'bypass', 5);
  b.many([[4, -172], [-14, -205], [-52, -236], [-92, -226], [-140, -222]], 'forest', 14);
  for (let i = 0; i < MAKESHIFT.length; i++) {
    const [x, z, y] = MAKESHIFT[i];
    const terrace = y != null && i < 21;
    b.to(x, z, i < 8 ? 'legA' : terrace ? 'terrace' : 'helixUp', i < 8 ? 12 : 0);
  }
  b.many([susAt(37.5, -1.5), susAt(17, -1.5)], 'street', 7);
  b.arc(...susAt(0, 0), SUS_RING, -14, -99.4, 'ring', 6);
  return makeRoute('out', b, STOP_POINTS.jos, [STOP_POINTS.centru], { dwell: DWELL_CENTRU });
}

function buildIn() {
  const b = new Builder();
  const [cx, cz] = susAt(0, 0);
  b.arc(cx, cz, SUS_RING, -14, -99.4, 'ring', 6);                                          // run-in: how it arrived
  b.arc(cx, cz, SUS_RING, -99.4, -346, 'ring', 6);
  b.many([susAt(17, 1.5), susAt(37.5, 1.5)], 'street', 7);
  for (let i = MAKESHIFT.length - 1; i >= 0; i--) {
    const [x, z, y] = MAKESHIFT[i];
    const terrace = y != null && i < 21;
    b.to(x, z, i < 8 ? 'legA' : terrace ? 'terrace' : 'helixDown', i < 8 ? 12 : 0);
  }
  b.many([[-140, -222], [-92, -226], [-52, -236], [-14, -205], [4, -172]], 'forest', 14);
  b.many([[7, -169], [9.6, -162.5], [8.2, -155.5]], 'bypass', 5);
  b.many([[3, -149], [0.6, -126]], 'forest', 6);
  b.many([[-1.6, -118], [-1.6, -24]], 'town', 10);
  b.many([[7.2, -12], [7.2, 13]], 'square', 9);
  b.many([[4.2, 21.5], [-1.6, 34], [-1.6, 120]], 'town', 9);
  b.many([[0.3, 129], [5, 135.5], [12, 140]], 'loop', 6);
  b.arc(AUTOGARA.x, AUTOGARA.z, AUTOGARA.r, -90, 180, 'loop', 7.5);
  return makeRoute('in', b, STOP_POINTS.sus, [STOP_POINTS.biserica], { dwell: DWELL_CENTRU });
}

// A path for anything else that drives (Taxi Caxi) through a list of points {x, z, tag, r}:
// its corners filleted, sampled every metre, with the speed it allows itself (o.speeds by
// tag) and the time it takes, from a standstill at the first point to a standstill at the
// last. o.back metres of run-in are laid behind the start along o.backDir, so that a rear
// axle has somewhere to be when it sets off.
export function makePath(pts, o = {}) {
  const b = new Builder();
  if (o.back) { const [dx, dz] = o.backDir; b.to(pts[0].x - dx * o.back, pts[0].z - dz * o.back, pts[0].tag, 0); }
  for (const q of pts) b.to(q.x, q.z, q.tag, q.r ?? 6);
  return makeRoute(o.id ?? 'path', b, [pts[0].x, pts[0].z], [], { speeds: o.speeds, acc: o.acc, dec: o.dec, lat: o.lat });
}

let ROUTES = null;
export function busRoutes() {
  if (!ROUTES) ROUTES = { out: buildOut(), in: buildIn() };
  return ROUTES;
}

// ---------------------------------------------------------------- sampling
// position at arc length s (metres from the start stop; may be negative into the run-in)
export function sampleAt(R, s, out = {}) {
  const f = Math.max(0, Math.min(R.n - 1.0001, R.k0 + s));
  const i = Math.floor(f), k = f - i;
  const a = R.S[i], b = R.S[i + 1];
  out.x = a.x + (b.x - a.x) * k;
  out.z = a.z + (b.z - a.z) * k;
  let dh = b.h - a.h;
  while (dh > Math.PI) dh -= Math.PI * 2;
  while (dh < -Math.PI) dh += Math.PI * 2;
  out.h = a.h + dh * k;
  out.v = R.v[i] + (R.v[i + 1] - R.v[i]) * k;
  return out;
}

// arc length at which the timetable expects the front axle, tau real seconds after departure
export function sAtTime(R, tau) {
  if (tau <= 0) return 0;
  if (tau >= R.duration) return R.length;
  let lo = R.k0, hi = R.n - 1;
  while (hi - lo > 1) { const m = (lo + hi) >> 1; if (R.t[m] <= tau) lo = m; else hi = m; }
  const t0 = R.t[lo], t1 = R.t[hi];
  const k = t1 > t0 ? (tau - t0) / (t1 - t0) : 0;
  return lo - R.k0 + Math.max(0, Math.min(1, k));
}

// the sample a given chord length behind arc length s (for the axles of a rigid body)
export function chordBack(R, s, L, out = {}) {
  const p = sampleAt(R, s, {});
  let lo = s - L * 1.6, hi = s - L * 0.98;
  for (let k = 0; k < 24; k++) {
    const m = (lo + hi) / 2;
    const q = sampleAt(R, m, out);
    if (Math.hypot(q.x - p.x, q.z - p.z) > L) lo = m; else hi = m;
  }
  return sampleAt(R, (lo + hi) / 2, out);
}

// the point on a route's path closest to (x, z), as arc length (coarse; for tests and debugging)
export function nearestS(R, x, z) {
  let best = 0, bd = Infinity;
  for (let i = 0; i < R.n; i++) { const d = Math.hypot(R.S[i].x - x, R.S[i].z - z); if (d < bd) { bd = d; best = i; } }
  return best - R.k0;
}
