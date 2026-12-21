// SUNDAY, for the people of Borcanu de Sus: the Rodac Trac at eight to the Liturgy (they
// wait at the stop from a quarter to, get on, ride down, and get off at the church stop on
// the way down), the Liturgy, lunch at the inn, and the two o'clock back up (from the Centru
// stop, a few minutes past two), then home from the stop up there.
// Everything follows the bus's own timetable, so it is right after a sleep or a reload too.
import * as THREE from 'three';
import { G } from '../game.js';
import { isSunday, CH_OUT } from './mass.js';
import { busRoutes, sampleAt, STOP_POINTS } from '../world/busRoute.js';
import { BUS } from '../world/busModel.js';

export const SUS_RIDERS = ['viorica', 'florica', 'pavel', 'relu', 'feri', 'marsia'];
const PI = Math.PI;

// where each of them sits in the bus: [section, x, z] (the seats of busModel)
export const RIDER_SEATS = {
  viorica: ['front', 0.42, -1.9], florica: ['front', 0.88, -1.9], pavel: ['front', 0.88, -2.75],
  relu: ['front', -0.42, -2.15], feri: ['front', -0.88, -2.15], marsia: ['rear', 0.88, -2.7],
};
// lunch at the Golden Jar, two tables: [x, z, facing]
const LUNCH = {
  viorica: [-3.5, 5.75, 'N'], florica: [-2.6, 5.0, 'W'], pavel: [-3.5, 4.25, 'S'], marsia: [-4.4, 5.0, 'E'],
  relu: [1.4, 5.2, 'W'], feri: [-0.4, 5.2, 'E'],
};

// ---------------------------------------------------------------- where the doors are
// the inn's door, outside and inside
const tavernOut = () => G.doorSpawns?.tavern || { x: -14, z: 20 };
const tavernIn = () => { const c = G.cells?.get('tavern'); c?.build?.(); return c?.spawns?.door || { x: 0, z: 8.5 }; };
// the front door of the bus standing at a stop, and the way out from it (away from the bus)
let DOORS = null;
export function stopDoors() {
  if (DOORS) return DOORS;
  const R = busRoutes();
  const at = (route, s) => {
    const q = sampleAt(route, s, {});
    const h = q.h, c = Math.cos(h), sn = Math.sin(h);
    const lx = -BUS.W / 2 - 1.2, lz = BUS.front.doors[0][0];
    return { x: q.x + lx * c + lz * sn, z: q.z - lx * sn + lz * c, out: [-c, sn], fwd: [sn, c] };
  };
  DOORS = {
    sus: at(R.out, R.out.length),
    centru: at(R.out, R.out.midStops[0].s),
    biserica: at(R.in, R.in.midStops[0].s),
  };
  return DOORS;
}
// standing places round a door, for six
function waitSpot(key, k) {
  const D = stopDoors()[key];
  const row = k < 3 ? 0 : 1, col = k % 3;
  const o = 0.9 + row * 0.85, f = (col - 1) * 0.85 + (row ? 0.4 : 0);
  return { x: D.x + D.out[0] * o + D.fwd[0] * f, z: D.z + D.out[1] * o + D.fwd[1] * f, faceTo: [D.x - D.out[0] * 2, D.z - D.out[1] * 2] };
}

// ---------------------------------------------------------------- where they are in the day
// per day, per rider: what has already happened
const F = { day: -1, m: new Map() };
export function riderFlags(id) {
  const d = G.clock?.day ?? 0;
  if (F.day !== d) { F.day = d; F.m.clear(); }
  let f = F.m.get(id);
  if (!f) { f = {}; F.m.set(id, f); }
  return f;
}
const busNow = () => { const B = G.bus; return B?.phase ? B.phase(G.clock.abs() - (B.delay || 0)) : null; };

// none | waitSus | board | aboard | alight | mass | (the Liturgy's own slots) | lunch | waitCentru | board2 | aboard2 | home
export function riderStage(id) {
  if (!isSunday() || !G.clock) return 'none';
  if ((id === 'relu' || id === 'feri') && G.flags.collectorsOut) return 'none';
  const h = G.clock.hours;
  if (h < 7.6) return 'none';
  const st = busNow();
  if (!st) return 'none';
  const f = riderFlags(id);
  const R = busRoutes();
  // ---- the morning: up at the stop, on the bus, off at the church
  if (h < 9.0) {
    const atSus = (st.kind === 'out' || st.kind === 'sus') && st.c === 0;
    if (atSus && !f.boarded) return st.kind === 'sus' && h >= 7.75 && G.bus.driverIn() && st.since * G.bus.rph > 2.2 ? 'board' : 'waitSus';
    if (f.boarded && !f.off) {
      const m = R.in.midStops[0];
      if (st.kind === 'sus' || (st.kind === 'in' && st.tau < m.t0 + 1)) return 'aboard';
      return 'alight';
    }
    if (f.off && !f.inChurch) return 'alight';
    if (!f.boarded && !f.inChurch && h < 8.9) return st.kind === 'in' ? 'none' : 'waitSus';
  }
  if (h < 12) return 'mass';
  // ---- after: (the Liturgy's own slots bring them out to the square) lunch, the stop, home
  if (h < 13.6) return 'lunch';
  if (h < 15.5) {
    const m = R.out.midStops[0];
    const before = (st.kind === 'jos' && st.c === 3) || (st.kind === 'out' && st.c === 4 && st.tau < m.t0 + 1);
    if (!f.boarded2) {
      if (st.kind === 'out' && st.c === 4 && st.tau >= m.t0 + 0.3 && st.tau <= m.t1 - 1.8) return 'board2';
      if (before) return 'waitCentru';
      return 'none';
    }
    if (st.kind === 'out' && st.c === 4) return 'aboard2';
    if (!f.home) return 'home';
  }
  return 'none';
}

// ---------------------------------------------------------------- the slots
export function riderSlots(def, k) {
  const id = def.id;
  const is = (s) => () => riderStage(id) === s;
  const seat = RIDER_SEATS[id];
  const lunch = LUNCH[id];
  const W1 = waitSpot('sus', k), W2 = waitSpot('centru', k);
  const D = () => stopDoors();
  return {
    morning: [
      { cond: is('waitSus'), sunday: 'waitSus', prop: 'none', cell: 'exterior', x: W1.x, z: W1.z, faceTo: W1.faceTo, pose: 'stand', barks: ['To the Liturgy. Once a week the bus is full.', 'Eight o\'clock. Nea Ilie is never early on a Sunday.', 'Down for the Liturgy, back with the two o\'clock.'] },
      {
        cond: is('board'), sunday: 'board', quiet: true, prop: 'none', cell: 'exterior', x: W1.x, z: W1.z, pose: 'stand', fromHere: true, now: true,
        onApply: (npc) => {
          const d = D().sus;
          if (npc.cell !== G.cells.current || Math.hypot(npc.pos.x - d.x, npc.pos.z - d.z) > 12) { riderFlags(id).boarded = true; npc.goOut(); return; }
          npc.path = [{ x: d.x, z: d.z, wait: 0, pose: 'stand', vanish: true, onVanish: () => { riderFlags(id).boarded = true; } }];
          npc.pathIdx = 0; npc.waitT = 0;
        },
      },
      { cond: is('aboard'), aboard: seat, sunday: 'aboard', quiet: true, now: true, prop: 'none', cell: 'exterior', x: D().sus.x, z: D().sus.z, pose: 'sit' },
      {
        cond: is('alight'), sunday: 'alight', quiet: true, now: true, prop: 'none', cell: 'exterior', x: D().biserica.x, z: D().biserica.z, pose: 'stand', popR: 0,
        onApply: (npc, force) => {
          const f = riderFlags(id);
          f.off = true;
          const P = G.player;
          if (force || G.cells.current !== npc.cell || Math.hypot(P.pos.x - npc.pos.x, P.pos.z - npc.pos.z) > 120) { f.inChurch = true; npc.goOut(); return; }
          const off = (k - 2.5) * 0.35;
          npc.path = [[-2.9, -37.6 + off], [3.9, -34.4 + off * 0.5], [4.05, -27.0], [5.6, -23.5], [9.4, -21.6], [11.9, -22.1]].map(([x, z]) => ({ x, z, wait: 0.05 }))
            .concat([{ x: CH_OUT.door.x, z: CH_OUT.door.z, wait: 0, vanish: true, onVanish: () => { f.inChurch = true; } }]);
          npc.pathIdx = 0; npc.waitT = 0;
        },
      },
    ],
    afternoon: [
      // lunch at the Golden Jar: in through its door (and to the table) if you are in there
      {
        cond: is('lunch'), sunday: 'lunch', prop: 'none', cell: 'tavern', get x() { return tavernIn().x; }, get z() { return tavernIn().z; }, face: lunch[2], pose: 'sitEat', popR: 0,
        barks: ['The Liturgy was long. The lunch will be longer.', 'Nea Bebe, more bread. The Părinte talked about bread.', 'The two o\'clock. We have time. We always have time.'],
        onApply: (npc, force) => {
          const yaw = { N: PI, S: 0, E: PI / 2, W: -PI / 2 }[lunch[2]];
          const seat = { x: lunch[0], z: lunch[1], wait: 1e9, pose: 'sitEat', yaw, ghost: true, snap: true };
          if (force || G.cells.current !== npc.cell) { npc.place('tavern', lunch[0], lunch[1], yaw, 'sitEat'); npc.path = [seat]; }
          else npc.path = [{ x: lunch[0] * 0.5, z: (tavernIn().z + lunch[1]) / 2, wait: 0.05 }, seat];
          npc.pathIdx = 0; npc.waitT = 0;
        },
      },
      // to the Centru stop: out of the inn's door and down the square, if you are about
      {
        cond: is('waitCentru'), sunday: 'waitCentru', prop: 'none', cell: 'exterior', get x() { return tavernOut().x; }, get z() { return tavernOut().z; }, pose: 'stand', popR: 0,
        barks: ['Seven minutes past two, the sign says. The sign is an optimist.', 'Home. The Liturgy, the lunch, and home.', 'We could have walked. In 1998 we did.'],
        onApply: (npc, force) => {
          const P = G.player;
          const end = { x: W2.x, z: W2.z, wait: 1e9, pose: 'stand', yaw: Math.atan2(W2.faceTo[0] - W2.x, W2.faceTo[1] - W2.z) };
          if (force || G.cells.current !== npc.cell || Math.hypot(P.pos.x - W2.x, P.pos.z - W2.z) > 90) { npc.place('exterior', W2.x, W2.z, end.yaw, 'stand'); npc.path = [end]; }
          else npc.path = [end];
          npc.pathIdx = 0; npc.waitT = 0;
        },
      },
      {
        cond: is('board2'), sunday: 'board2', quiet: true, prop: 'none', cell: 'exterior', x: W2.x, z: W2.z, pose: 'stand', fromHere: true, now: true,
        onApply: (npc) => {
          const d = D().centru;
          if (npc.cell !== G.cells.current || Math.hypot(npc.pos.x - d.x, npc.pos.z - d.z) > 6) { riderFlags(id).boarded2 = true; npc.goOut(); return; }
          npc.path = [{ x: d.x, z: d.z, wait: 0, pose: 'stand', vanish: true, onVanish: () => { riderFlags(id).boarded2 = true; } }];
          npc.pathIdx = 0; npc.waitT = 0;
        },
      },
      { cond: is('aboard2'), aboard: seat, sunday: 'aboard2', quiet: true, now: true, prop: 'none', cell: 'exterior', x: D().centru.x, z: D().centru.z, pose: 'sit' },
      {
        cond: is('home'), sunday: 'home', quiet: true, now: true, prop: 'none', cell: 'exterior', x: D().sus.x, z: D().sus.z, pose: 'stand', popR: 0,
        onApply: (npc, force) => {
          const f = riderFlags(id);
          f.home = true;
          if (force || G.cells.current !== npc.cell) { npc.goOut(); return; }
          // off the bus and a few steps towards home; the rest of the way when nobody is looking
          const d = D().sus;
          npc.path = [{ x: d.x + d.out[0] * 3 + d.fwd[0] * (k - 2.5), z: d.z + d.out[1] * 3 + d.fwd[1] * (k - 2.5), wait: 999, pose: 'stand' }];
          npc.pathIdx = 0; npc.waitT = 0;
          npc._leaving = true;
        },
      },
    ],
  };
}

// While aboard: in his seat, wherever the bus is.
const _seat = new THREE.Vector3();
export function placeRider(npc) {
  const B = G.bus;
  const seat = npc.slot?.aboard;
  if (!B?.front || !seat) return false;
  const g = seat[0] === 'rear' ? B.rear : B.front;
  const p = g.localToWorld(_seat.set(seat[1], BUS.floor, seat[2] + 0.05));
  npc.pos.copy(p);
  npc.yaw = npc.baseYaw = seat[0] === 'rear' ? (B.yawR ?? B.yaw) : B.yaw;
  npc.st.pose = 'sit';
  npc.st.look = 0;
  npc.syncTransform();
  npc.root.rotation.order = 'YXZ';
  npc.root.rotation.x = -(B.pitch || 0);
  return true;
}
void PI; void STOP_POINTS;
