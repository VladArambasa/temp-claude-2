// Vehicle paths against the buildings and props of the valley. In the browser console
// (or from tests/shot.cjs):
//   const V = await import('/tests/vehicles.js'); JSON.stringify(V.checkAll())
// Every static collider (wall, fence, kiosk, bench, pole, statue…) that the body of a
// vehicle would pass through somewhere along its way is reported, with where. (The bus from
// town that brings you, in its cutscene, too: checkIntroBus.)
import * as THREE from 'three';
import { G } from '/src/game.js';
import { BUS } from '/src/world/busModel.js';
import { animals } from '/src/entities/animals.js';
import { PARK } from '/src/entities/nuya.js';
import { TAXI } from '/src/world/taxiModel.js';
import { TAXI_STAND, SEGMENTS, chainPoints } from '/src/world/taxiNet.js';
import { makePath } from '/src/world/busRoute.js';
import { SERVICE_CARS } from '/src/world/serviceModels.js';
import { parkingSpots } from '/src/world/parking.js';
import { busRoutes, sampleAt, chordBack } from '/src/world/busRoute.js';
import { INTRO_BUS } from '/src/systems/cutscenes.js';
import { TUNNEL } from '/src/world/layout.js';

const _v = new THREE.Vector3();

// static shapes that overlap a circle at (x, z), within a band of heights
function hitsAt(col, x, z, r, lo, hi) {
  const out = [];
  for (const s of col.query(x - r, z - r, x + r, z + r)) {
    if (s.dyn || !s.on) continue;
    if (s.y1 <= lo || s.y0 >= hi) continue;
    if (col.overlaps(s, x, z, r)) out.push(s);
  }
  return out;
}

class Report {
  constructor() { this.map = new Map(); }
  add(s, where) {
    let e = this.map.get(s.id);
    if (!e) {
      e = { shape: s.t === 2 ? 'circle' : s.t === 1 ? 'obb' : 'box', tag: s.tag || undefined, at: [+((s.x0 + s.x1) / 2).toFixed(1), +((s.z0 + s.z1) / 2).toFixed(1)], size: [+(s.x1 - s.x0).toFixed(1), +(s.z1 - s.z0).toFixed(1)], y: [+s.y0.toFixed(2), +s.y1.toFixed(2)], where: [] };
      this.map.set(s.id, e);
    }
    if (!e.where.includes(where) && e.where.length < 4) e.where.push(where);
  }
  list() { return [...this.map.values()]; }
}

// a rectangle in an object's local frame (x across, z along), sampled as small circles
function rectHits(rep, col, obj, x0, x1, z0, z1, lo, hi, where) {
  const T = G.terrain;
  const r = 0.2;
  for (let z = z0 + r; z <= z1 - r + 1e-6; z += 0.4) {
    for (let x = x0 + r; x <= x1 - r + 1e-6; x += 0.4) {
      obj.localToWorld(_v.set(x, 0, z));
      const g = T.getHeight(_v.x, _v.z);
      for (const s of hitsAt(col, _v.x, _v.z, r, g + lo, g + hi)) rep.add(s, where);
    }
  }
}

// The Rodac Trac, both ways, front and rear section, every half metre of road.
export function checkBus(step = 0.5) {
  const bus = G.bus;
  const col = bus.cell.col;
  const rep = new Report();
  for (const key of ['out', 'in']) {
    const R = bus.R[key];
    for (let s = 0; s <= R.length; s += step) {
      bus.pose(R, s);
      const where = `${key}@${Math.round(s)}`;
      rectHits(rep, col, bus.front, -BUS.W / 2, BUS.W / 2, BUS.front.zb, BUS.front.zf, 0.15, 3.0, where);
      rectHits(rep, col, bus.rear, -BUS.W / 2, BUS.W / 2, BUS.rear.zb, BUS.rear.zf, 0.15, 3.0, where);
    }
  }
  bus.lastS = null; bus.update(0);
  return rep.list();
}

// Fulger and the cart, up and down the main road, on the road and pulled over for the bus.
export function checkCart() {
  const cart = animals.cart;
  const col = G.cells.get('exterior').col;
  const rep = new Report();
  const path = cart?.path || [[2.1, 98], [2.1, 46]];
  const T = G.terrain;
  for (let i = 0; i < path.length; i++) {
    const [ax, az] = path[i], [bx, bz] = path[(i + 1) % path.length];
    const L = Math.hypot(bx - ax, bz - az);
    const fx = (bx - ax) / L, fz = (bz - az) / L;
    for (let d = 0; d <= L; d += 0.5) {
      for (const off of [0, 2.3]) {
        for (const k of [-0.8, 0, 1.7, 3.3]) {
          const x = ax + fx * d + off + fx * k, z = az + fz * d + fz * k;
          const g = T.getHeight(x, z);
          for (const s of hitsAt(col, x, z, 0.75, g + 0.3, g + 2.2)) rep.add(s, `cart@${Math.round(az + fz * d)}${off ? '+pulled' : ''}`);
        }
      }
    }
  }
  return rep.list();
}

// Nuya's lap round the statue on the tricycle.
export function checkTrike() {
  const col = G.cells.get('exterior').col;
  const rep = new Report();
  // (as Nuya.startLap draws it)
  const RING = 7.7;
  const pts = [[PARK.x, PARK.z - 1.4], [PARK.x - 1.75, PARK.z - 1.0]];
  const a0 = Math.atan2(PARK.z - 1.4, PARK.x);
  for (let k = 1; k <= 26; k++) { const a = a0 - (k / 26) * Math.PI * 2; pts.push([Math.cos(a) * RING, Math.sin(a) * RING]); }
  pts.push([PARK.x - 0.8, PARK.z + 1.8], [PARK.x, PARK.z + 0.6], [PARK.x, PARK.z]);
  const T = G.terrain;
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    for (let d = 0; d <= L; d += 0.3) {
      const x = ax + (bx - ax) * d / L, z = az + (bz - az) * d / L;
      const g = T.getHeight(x, z);
      for (const s of hitsAt(col, x, z, 0.8, g + 0.25, g + 1.6)) rep.add(s, `lap@${i}`);
    }
  }
  return rep.list();
}

// Taxi Caxi: every route from its stand, the body sampled every half metre (the front axle
// on the path, the rear axle a wheelbase back along it), and where it stands at each stop.
export function checkTaxi(step = 0.5) {
  const taxi = G.taxi;
  const rep = new Report();
  if (!taxi?.routesForTest) return rep.list();
  const col = G.cells.get('exterior').col;
  const obj = new THREE.Object3D();
  const T = TAXI;
  const WB = T.axleF - T.axleR;
  const pose = (fx, fz, rx, rz) => {
    obj.position.set((fx + rx) / 2, 0, (fz + rz) / 2);
    obj.rotation.set(0, Math.atan2(fx - rx, fz - rz), 0);
    obj.updateMatrixWorld(true);
  };
  const body = (where) => rectHits(rep, col, obj, -T.W / 2, T.W / 2, T.back, T.front, 0.3, 1.4, where);
  for (const { id, R, missing } of [...taxi.routesForTest(), ...taxi.routesForTest(true)]) {
    if (missing) { rep.map.set('missing:' + id, { missing: id }); continue; }
    for (let s = 0; s <= R.length; s += step) {
      const f = sampleAt(R, s, {}), r = chordBack(R, s, WB, {});
      pose(f.x, f.z, r.x, r.z);
      body(`${id}@${Math.round(s)}`);
    }
  }
  // the stand itself
  const S = TAXI_STAND;
  pose(S.x + Math.sin(S.yaw) * T.axleF, S.z + Math.cos(S.yaw) * T.axleF, S.x + Math.sin(S.yaw) * T.axleR, S.z + Math.cos(S.yaw) * T.axleR);
  body('stand');
  return rep.list();
}

// Where a parked taxi stands at a stop: is it out of the way of the Rodac Trac? (the bus driven
// along both its routes, front and rear section; the taxi's outline, with a margin, sampled)
export function taxiVsBus(margin = 0.35) {
  const bus = G.bus;
  const T = TAXI;
  const parked = [];
  for (const { id, R, missing } of G.taxi.routesForTest()) {
    if (missing) continue;
    const f = sampleAt(R, R.length, {}), r = chordBack(R, R.length, T.axleF - T.axleR, {});
    const cx = (f.x + r.x) / 2, cz = (f.z + r.z) / 2, yaw = Math.atan2(f.x - r.x, f.z - r.z);
    const pts = [];
    for (let z = T.back - margin; z <= T.front + margin + 1e-6; z += 0.4) for (const x of [-T.W / 2 - margin, 0, T.W / 2 + margin]) {
      pts.push(new THREE.Vector3(cx + x * Math.cos(yaw) + z * Math.sin(yaw), 0, cz - x * Math.sin(yaw) + z * Math.cos(yaw)));
    }
    parked.push({ id, pts, at: [+cx.toFixed(1), +cz.toFixed(1)], hit: null });
  }
  const v = new THREE.Vector3();
  const inside = (g, sec, q) => { g.worldToLocal(v.set(q.x, g.position.y, q.z)); return Math.abs(v.x) <= BUS.W / 2 && v.z >= sec.zb && v.z <= sec.zf; };
  for (const key of ['out', 'in']) {
    const R = bus.R[key];
    for (let s = 0; s <= R.length; s += 0.5) {
      bus.pose(R, s);
      for (const P of parked) {
        if (P.hit) continue;
        const d = Math.hypot(P.pts[0].x - bus.F.x, P.pts[0].z - bus.F.z);
        if (d > 30) continue;
        for (const q of P.pts) if (inside(bus.front, BUS.front, q) || inside(bus.rear, BUS.rear, q)) { P.hit = `${key}@${Math.round(s)}`; break; }
      }
    }
  }
  bus.lastS = null; bus.update(0);
  return parked.filter((P) => P.hit).map(({ id, at, hit }) => ({ id, at, hit }));
}

// The cars that come when called (the patrol car, and the three vans, which are bigger than the
// taxi): every segment of the roads both ways, and every turn from one segment into another at
// each junction, the body sampled every metre; and every place where they may stop.
export function checkServices(step = 1) {
  const rep = new Report();
  const col = G.cells.get('exterior').col;
  const obj = new THREE.Object3D();
  const bodies = [...new Set(Object.values(SERVICE_CARS).map((d) => d.dims))].map((T) => ({ T, hi: T.roof + 0.2 }));
  const pose = (fx, fz, rx, rz) => {
    obj.position.set((fx + rx) / 2, 0, (fz + rz) / 2);
    obj.rotation.set(0, Math.atan2(fx - rx, fz - rz), 0);
    obj.updateMatrixWorld(true);
  };
  const path = (pts) => makePath(pts, { id: 'svc', back: 6, backDir: (() => { const dx = pts[1].x - pts[0].x, dz = pts[1].z - pts[0].z, l = Math.hypot(dx, dz) || 1; return [dx / l, dz / l]; })() });
  // (a run starts with the whole car on the road: the front axle a wheelbase in, since nothing
  // drives onto a segment from nowhere; how it got there is the turns' business, below)
  const run = (R, where) => {
    for (const { T, hi } of bodies) {
      const WB = T.axleF - T.axleR;
      for (let s = Math.min(WB, R.length); s <= R.length; s += step) {
        const f = sampleAt(R, s, {}), r = chordBack(R, s, WB, {});
        pose(f.x, f.z, r.x, r.z);
        rectHits(rep, col, obj, -T.W / 2, T.W / 2, T.back, T.front, 0.3, hi, `${where}@${Math.round(s)}`);
      }
    }
  };
  // each segment, both ways
  for (const seg of SEGMENTS) for (const rev of [false, true]) {
    const pts = chainPoints([{ seg, rev }]);
    if (pts.length >= 2) run(path(pts), seg.id + (rev ? '<' : '>'));
  }
  // each turn at a junction: the last 18 m of one segment into the first 18 m of the next
  const ends = new Map();
  for (const seg of SEGMENTS) for (const rev of [false, true]) {
    const a = rev ? seg.b : seg.a, b = rev ? seg.a : seg.b;
    if (!ends.has(b)) ends.set(b, { in: [], out: [] });
    if (!ends.has(a)) ends.set(a, { in: [], out: [] });
    ends.get(b).in.push({ seg, rev });
    ends.get(a).out.push({ seg, rev });
  }
  const clip = (pts, fromEnd, L) => {
    const out = [];
    const list = fromEnd ? [...pts].reverse() : pts;
    let acc = 0;
    out.push(list[0]);
    for (let i = 1; i < list.length && acc < L; i++) { acc += Math.hypot(list[i].x - list[i - 1].x, list[i].z - list[i - 1].z); out.push(list[i]); }
    return fromEnd ? out.reverse() : out;
  };
  for (const [node, { in: ins, out: outs }] of ends) {
    for (const A of ins) for (const B of outs) {
      if (A.seg === B.seg) continue;
      const pts = chainPoints([A, B]);
      // cut out the junction: from 18 m before it to 18 m after
      const pa = chainPoints([A]), lenA = pa.length;
      void lenA;
      const all = pts;
      // find the junction point (the end of A) in the joined list
      let j = 0, bd = Infinity;
      const nx = (A.rev ? A.seg.pts[0] : A.seg.pts[A.seg.pts.length - 1]);
      all.forEach((q, i) => { const d = Math.hypot(q.x - nx.x, q.z - nx.z); if (d < bd) { bd = d; j = i; } });
      const before = clip(all.slice(0, j + 1), true, 18), after = clip(all.slice(j), false, 18);
      const seq = [...before, ...after.slice(1)];
      if (seq.length >= 2) run(path(seq), `${A.seg.id}${A.rev ? '<' : '>'}${B.seg.id}${B.rev ? '<' : '>'}@${node}`);
    }
  }
  // and where they stop
  const T = SERVICE_CARS.ambulance.dims, WB = T.axleF - T.axleR;
  for (const sp of parkingSpots()) {
    pose(sp.x, sp.z, sp.x - Math.sin(sp.h) * WB, sp.z - Math.cos(sp.h) * WB);
    rectHits(rep, col, obj, -T.W / 2, T.W / 2, T.back, T.front, 0.3, T.roof + 0.2, `spot:${sp.seg.id}${sp.rev ? '<' : '>'}${Math.round(sp.d)}`);
  }
  return rep.list();
}

// The bus from town (systems/cutscenes.js): out of the tunnel (open for it), over the bridge, up to
// the old stop, and from the stop away through the village — driven as the cutscene drives it
// (turning towards each waypoint at the same rate), at full speed all the way, which is the worst case.
export function checkIntroBus() {
  const rep = new Report();
  const col = G.cells.get('exterior').col;
  const T = G.terrain;
  const roadY = (x, z) => { const g = T.getHeight(x, z); return z > 186 && z < TUNNEL.voidZ + 2 && Math.abs(x) < 6 ? Math.max(g, TUNNEL.y + 0.03) : g; };
  const was = G.tunnel?.state;
  G.tunnel?.open();
  const o = new THREE.Object3D();
  for (const [name, path, speed] of [['arrive', INTRO_BUS.ARRIVE, 9], ['depart', INTRO_BUS.DEPART, 10]]) {
    o.position.set(path[0][0], 0, path[0][1]);
    o.rotation.set(0, Math.atan2(path[1][0] - path[0][0], path[1][1] - path[0][1]), 0);
    let i = 1;
    for (let k = 0; k < 40000 && i < path.length; k++) {
      const dt = 0.05, [tx, tz] = path[i];
      const dx = tx - o.position.x, dz = tz - o.position.z, d = Math.hypot(dx, dz);
      if (d < 0.6) { i++; continue; }
      const st = Math.min(d, speed * dt);
      o.position.x += dx / d * st; o.position.z += dz / d * st;
      let dy = Math.atan2(dx, dz) - o.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      o.rotation.y += dy * Math.min(1, dt * 2.5);
      o.updateMatrixWorld(true);
      if (k % 4) continue;
      const where = `${name} ${o.position.x.toFixed(1)},${o.position.z.toFixed(1)}`;
      for (let z = -4.6; z <= 4.61; z += 0.4) {
        for (let x = -1.1; x <= 1.11; x += 0.44) {
          o.localToWorld(_v.set(x, 0, z));
          const g = roadY(_v.x, _v.z);
          for (const sh of hitsAt(col, _v.x, _v.z, 0.2, g + 0.3, g + 3.0)) rep.add(sh, where);
        }
      }
    }
  }
  if (was && was !== 'open') G.tunnel.collapse(false);
  return rep.list();
}

export function checkAll() {
  const out = { bus: checkBus(), cart: checkCart(), trike: checkTrike(), taxi: checkTaxi(), taxiVsBus: taxiVsBus(), services: checkServices(), introBus: checkIntroBus() };
  return out;
}
