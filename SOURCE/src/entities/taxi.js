// TAXI CAXI. The fleet of Părintele Haralambie Hornescu: one Dacia 1310, two drivers who
// take turns, a day each (a taxi day runs from six in the morning to six in the morning).
// The one who is not driving is at the inn, drunk. The taxi waits at its stand by the
// church; you get in, say where, pay, and it drives you there along the roads, stopping
// for geese, grandmothers and the Rodac Trac. At the end it waits a little, then goes home
// to its stand when nobody is looking. Called on the telephone (555-2222), it comes to the
// road nearest to wherever you are, and waits there for you.
import * as THREE from 'three';
import { G, formatLei } from '../game.js';
import { events } from '../engine/events.js';
import { buildPropGroup } from '../world/propgroup.js';
import { TAXI, taxiBody, taxiWheel } from '../world/taxiModel.js';
import { TAXI_STAND, TAXI_DESTS, NODES, planTrip, tripPath, nodeAt } from '../world/taxiNet.js';
import { bestSpot, chainFromRoad, chainLength } from '../world/parking.js';
import { LOCATIONS } from '../world/layout.js';
import { sampleAt, chordBack } from '../world/busRoute.js';
import { addActivator } from '../systems/interaction.js';
import { animals } from './animals.js';

export const TAXI_BASE = 5000, TAXI_PER_M = 40;
const DRIVERS = ['mache', 'gelu'];
const WB = TAXI.axleF - TAXI.axleR;            // wheelbase
const NARROW = new Set(['forest', 'bypass', 'legA', 'terrace', 'helix']);   // single track, shared with the bus
const _v = new THREE.Vector3(), _w = new THREE.Vector3();
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

// who drives today (a taxi day runs from six to six); the other one is at the inn
// (no optional chaining in the default values: the bundler lowers it there wrongly)
export function taxiDriverId(t) {
  if (t == null) t = G.clock ? G.clock.abs() : 0;
  const d = Math.floor((t - 6) / 24);
  return DRIVERS[((d % 2) + 2) % 2];
}
export function taxiNight(h) {
  if (h == null) h = G.clock ? G.clock.hours : 12;
  return h >= 23 || h < 6;
}
export function taxiDest(id) { return TAXI_DESTS.find((d) => d.id === id) || null; }
// is this one at the wheel now? (the one whose day it is; but whoever is in the seat keeps it
// until the taxi is back at its stand, empty, and then goes off to the inn)
export function taxiOnDuty(id) { return G.taxi ? G.taxi.onDuty(id) : taxiDriverId() === id; }
// every frame, for each of the two drivers
export function taxiDriverUpdate(npc) {
  if (npc.slot?.taxi) G.taxi?.placeDriver(npc);
  npc.title = npc.slot?.taxi ? 'Taxi Caxi driver · at the wheel today' : npc.slot?.mass ? 'Taxi Caxi driver · at the Liturghie' : 'Taxi Caxi driver · day off';
}

const CHAT = {
  mache: [
    'Taxi Caxi, the fastest in the comună. And the only one.',
    'The seat belt? No, no, seat belts are for Pitești.',
    'Yesterday? Yesterday I did not drive. Yesterday I was at the han. Today I drive. Tomorrow, the han. It is a system.',
    'You see the little icon? She drives. I only hold the wheel.',
    'Părintele says not to honk at the geese. The geese say otherwise.',
    'The brakes are good. The second brake is prayer.',
  ],
  gelu: [
    'I changed the clutch in 1994. We have understood each other ever since.',
    'Mache drives tomorrow. Pray you have nowhere to go tomorrow.',
    'Părintele has a fleet: one taxi and two drivers. Like in the city, but with humility.',
    'The meter? It works. It says «LEI». The rest is trust.',
    'On the Drumul Provizoriu I drive slowly. Provisional is the most durable thing in this country.',
    'The car is Părintele\'s. The tips are ours.',
  ],
};

export class TaxiCaxi {
  constructor(W, cell) {
    this.cell = cell;
    this.state = 'stand';          // stand | driving | arrived
    this.node = 'stand';
    this.F = new THREE.Vector3();  // the front axle, on the ground
    this.yaw = 0; this.pitch = 0;
    this.R = null; this.s = 0; this.v = 0; this.speed = 0;
    this.riding = false; this.dest = null; this.fare = 0;
    this.idleT = 0; this.blockT = 0; this.honkT = 0; this.chatT = 12; this.busy = false;
    this.build(cell);
    this.parkAt('stand');
  }

  // ---------------------------------------------------------------- building
  build(cell) {
    this.group = new THREE.Group();
    this.group.name = 'taxi-caxi';
    this.group.rotation.order = 'YXZ';
    this.body = buildPropGroup((W) => taxiBody(W));
    this.group.add(this.body);
    this.wheels = [];
    for (const s of [1, -1]) for (const az of [TAXI.axleF, TAXI.axleR]) {
      const hold = new THREE.Group();
      hold.position.set(s * TAXI.track, TAXI.wheelR, az);
      hold.rotation.y = s > 0 ? 0 : Math.PI;
      const w = buildPropGroup((W) => taxiWheel(W));
      hold.add(w);
      this.group.add(hold);
      this.wheels.push({ w, s, front: az > 0, hold });
    }
    cell.group.add(this.group);
    this.cols = [1.05, -1.05].map((z) => ({ z, c: cell.col.addDynamicCircle(0, 0, 0.88, 0, 1.5, 'taxi') }));
    this.lightSign = cell.addLight(new THREE.Vector3(), { color: 0xffe08a, intensity: 1.6, distance: 4, on: () => (G.sky?.state.night || 0) > 0.35 && G.cells.current === this.cell });
    this.beam = cell.addLight(new THREE.Vector3(), { color: 0xfff0d0, intensity: 5, distance: 14, on: () => (G.sky?.state.night || 0) > 0.35 && this.state === 'driving' });
    // calling the driver from the kerb side
    this.act = addActivator(cell, {
      pos: new THREE.Vector3(), radius: 0.8, range: 3.0, priority: 0.25,
      verb: 'Taxi Caxi', sub: () => this.callSub(),
      cond: () => !this.riding && G.cells.current === this.cell,
      onUse: () => this.call(),
    });
    events.on('player:died', () => this.unmount());
  }

  driverId() {
    const h = this.seatId && G.npcById?.(this.seatId);
    if (h && h.slot?.taxi && !h.hidden) return this.seatId;
    return this.riding || this.state === 'driving' ? (this.rideDriver || taxiDriverId()) : taxiDriverId();
  }
  onDuty(id) {
    const want = taxiDriverId();
    const h = this.seatId && G.npcById?.(this.seatId);
    if (h && h.slot?.taxi && !h.hidden) {
      if (id !== this.seatId) return false;
      return id === want || this.riding || this.state !== 'stand';
    }
    return id === want;
  }
  driver() {
    const n = G.npcById?.(this.driverId());
    return n && !n.hidden && n.slot?.taxi ? n : null;
  }
  callSub() {
    const n = this.driver();
    if (!n) return 'nobody at the wheel';
    if (this.pickup?.arrived) return `${n.name} · waiting for you. Where to?`;
    return taxiNight() && this.state === 'stand' ? `${n.name} is asleep at the wheel` : `${n.name} · Where to?`;
  }
  call() {
    const n = this.driver();
    if (!n) { G.ui.notify('Nobody at the wheel. A note on the dashboard: «Revin imediat. — Taxi Caxi».'); return; }
    G.dialogue.start(n);
  }

  // ---------------------------------------------------------------- where it stands
  parkAt(node, yaw) {
    const S = TAXI_STAND;
    if (node === 'stand') {
      this.F.set(S.x + Math.sin(S.yaw) * TAXI.axleF, 0, S.z + Math.cos(S.yaw) * TAXI.axleF);
      this.yaw = S.yaw;
    } else {
      const q = NODES[node];
      if (q) this.F.set(q[0], 0, q[1]);
      if (yaw !== undefined) this.yaw = yaw;
    }
    this.node = node;
    this.state = node === 'stand' ? 'stand' : 'arrived';
    this.R = null; this.v = 0; this.speed = 0; this.idleT = 0;
    this.poseStill();
  }
  poseStill() {
    const T = G.terrain;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const rx = this.F.x - fx * WB, rz = this.F.z - fz * WB;
    const yF = T ? T.getHeight(this.F.x, this.F.z) : 0, yR = T ? T.getHeight(rx, rz) : 0;
    this.pitch = Math.atan2(yF - yR, WB);
    this.placeBody(this.F.x, yF, rx, yR, rz);
  }
  // the body's frame has the axles at ±1.24: its origin is half-way between them
  placeBody(fx, fy, rx, ry, rz) {
    const cx = (fx + rx) / 2, cz = (this.F.z + rz) / 2;
    this.group.position.set(cx, (fy + ry) / 2, cz);
    this.group.rotation.set(-this.pitch, this.yaw, 0);
    this.group.updateMatrixWorld(true);
    for (const c of this.cols) { this.group.localToWorld(_v.set(0, 0, c.z)); this.cell.col.moveDynamic(c.c, _v.x, _v.z, _v.y); }
    this.act.pos.copy(this.group.localToWorld(_v.set(-TAXI.W / 2 - 0.45, 1.0, -0.1)));
    this.lightSign.pos.copy(this.group.localToWorld(_v.set(0, TAXI.roof + 0.5, -0.42)));
    this.beam.pos.copy(this.group.localToWorld(_v.set(0, 0.9, TAXI.front + 6)));
  }
  poseOnPath() {
    const T = G.terrain, R = this.R;
    const f = sampleAt(R, this.s, this._f || (this._f = {}));
    const r = chordBack(R, this.s, WB, this._r || (this._r = {}));
    const yF = T.getHeight(f.x, f.z), yR = T.getHeight(r.x, r.z);
    this.F.set(f.x, 0, f.z);
    const yaw = Math.atan2(f.x - r.x, f.z - r.z);
    this.steer = wrap(yaw - this.yaw);
    this.yaw = yaw;
    this.pitch = Math.atan2(yF - yR, WB);
    this.placeBody(f.x, yF, r.x, yR, r.z);
  }

  // ---------------------------------------------------------------- the fare
  // the way from where the taxi stands to a junction or stop: from the junction it is at, or
  // from anywhere along a road (on the way it faces, or turned round), or — somewhere off the
  // roads it knows — from the nearest junction, which it goes to first (q.jump)
  from() { return NODES[this.node] && this.node !== '_road' ? this.node : nodeAt(this.F.x, this.F.z, 400, true); }
  routeTo(node) {
    if (this.node && this.node !== '_road' && NODES[this.node]) {
      if (this.node === node) return { here: true };
      const chain = planTrip(this.node, node);
      return chain && chain.length ? { chain, len: chainLength(chain) } : null;
    }
    const r = chainFromRoad(this.F.x, this.F.z, this.yaw, node);
    if (r) return { chain: r.chain, len: r.len, road: true };
    const from = nodeAt(this.F.x, this.F.z, 400, true);
    if (!from) return null;
    if (from === node) return { here: true };
    const chain = planTrip(from, node);
    return chain && chain.length ? { chain, len: chainLength(chain), jump: from } : null;
  }
  quote(id) {
    const d = taxiDest(id);
    if (!d) return null;
    const r = this.routeTo(d.node);
    if (!r) return null;
    if (r.here) return { here: true };
    let fare = Math.round((TAXI_BASE + r.len * TAXI_PER_M) / 1000) * 1000;
    if (taxiNight()) fare *= 2;
    return { chain: r.chain, len: r.len, fare, dest: d, jump: r.jump || null };
  }

  // You have paid: get in, and off we go.
  async hire(id) {
    const q = this.quote(id);
    if (!q || q.here) return false;
    const P = G.player;
    this.dest = q.dest; this.fare = q.fare;
    this.rideDriver = this.driverId();
    this.riding = true;
    this.pickup = null;
    P.mount = this;
    P.crouching = false; P.height = P.standHeight;
    this.busy = true;
    // stopped somewhere off the roads it knows: back to the nearest one first
    let chain = q.chain;
    if (q.jump) {
      await G.ui.fadeOut(0.35);
      const yaw = this.yaw;
      this.parkAt(q.jump, yaw);
      this.state = 'arrived';
      G.ui.fadeIn(0.4);
    }
    // the path from where the front axle stands; when it points backwards, he turns the car
    // round first (in seven moves, which you do not need to see)
    let R = tripPath(chain, { x: this.F.x, z: this.F.z });
    const h0 = sampleAt(R, 2, {}).h;
    if (Math.abs(wrap(h0 - this.yaw)) > 1.75) {
      await G.ui.fadeOut(0.35);
      const cx = this.F.x - Math.sin(this.yaw) * WB / 2, cz = this.F.z - Math.cos(this.yaw) * WB / 2;
      this.yaw = wrap(this.yaw + Math.PI);
      this.F.set(cx + Math.sin(this.yaw) * WB / 2, 0, cz + Math.cos(this.yaw) * WB / 2);
      // on a road (not at a stop), the way again from where it now stands, facing the other way
      if (this.node === '_road' || !NODES[this.node]) {
        const r2 = chainFromRoad(this.F.x, this.F.z, this.yaw, q.dest.node);
        if (r2 && !r2.turn) chain = r2.chain;
      }
      R = tripPath(chain, { x: this.F.x, z: this.F.z });
      this.poseStill();
      this.seatYaw = this.yaw;
      P.yaw = this.yaw + Math.PI;
      this.say(this.who() === 'mache' ? 'Hold on, I will turn her round. One, two… seven. Done.' : 'Turning round. Three moves, by the book. Or seven.');
      G.ui.fadeIn(0.45);
    }
    P.yaw = this.yaw + Math.PI; P.pitch = -0.04;
    this.seatYaw = this.yaw;
    this.R = R; this.s = 0; this.v = 0;
    this.state = 'driving';
    this.busy = false;
    this.chatT = 6;
    this.say(this.who() === 'mache' ? ['Let us hold on tight. I mean you hold on.', 'Off we go! Doamne-ajută!', 'Come on, Caxi, come on.'] : ['Off we go. Put your seat belt on, if you can find it.', 'Onward, with God.', 'Taxi Caxi thanks you.']);
    G.stats.taxiRides = (G.stats.taxiRides || 0) + 1;
    events.emit('taxi:hire', { dest: id, fare: q.fare });
    return true;
  }

  // ---------------------------------------------------------------- called on the telephone
  // Where the one who calls is: here, or (from inside a house) at its door outside.
  callerAt() {
    const c = G.cells.current;
    if (!c || c.exterior) return { x: G.player.pos.x, z: G.player.pos.z, cell: c?.id || 'exterior' };
    const d = G.doorSpawns?.[c.id] || (c.id === 'tavern_cellar' ? G.doorSpawns?.tavern : null) || G.lastExteriorPos;
    return d ? { x: d.x, z: d.z, cell: c.id } : null;
  }
  // 555-2222: come to the road nearest to whoever is calling, and wait there.
  // → 'coming' | 'near' (it is right there) | 'busy' | 'cave' (the bandits: no) | 'none'
  callFor() {
    if (this.riding) return 'near';
    if (this.state === 'driving') return this.pickup ? 'busy' : 'busy';
    const at = this.callerAt();
    if (!at) return 'none';
    const cave = LOCATIONS.find((L) => L.id === 'cave');
    if (at.cell === 'cave' || at.cell === 'grotto' || (cave && Math.hypot(at.x - cave.x, at.z - cave.z) < cave.r + 25)) return 'cave';
    // it can be seen from here, and it is close: come over
    const d = Math.hypot(this.F.x - at.x, this.F.z - at.z);
    if (d < 45 && G.cells.current === this.cell) return 'near';
    // wherever it was, it drives from its stand (it goes back there while nobody looks)
    if (this.state !== 'stand') {
      if (this.seen()) return d < 90 ? 'near' : 'busy';
      this.parkAt('stand');
    }
    const best = bestSpot(at.x, at.z, 'stand', { maxD: 700 });
    if (!best) return 'none';
    if (best.dist < 8 && Math.hypot(TAXI_STAND.x - at.x, TAXI_STAND.z - at.z) < 25) return 'near';
    const R = tripPath(best.chain, { x: this.F.x, z: this.F.z });
    this.pickup = { x: at.x, z: at.z, spot: best.spot, t: 0, arrived: false };
    this.dest = null;
    this.rideDriver = this.driverId();
    this.R = R; this.s = 0; this.v = 0;
    this.state = 'driving';
    this.node = '_road';
    this.idleT = 0;
    G.stats.taxiCalls = (G.stats.taxiCalls || 0) + 1;
    events.emit('taxi:called', { x: at.x, z: at.z });
    return 'coming';
  }
  // where it stops (or waits) for a pick-up, in words
  pickupWhere() {
    const s = this.pickup?.spot;
    if (!s) return null;
    return spotName(s);
  }

  who() { return this.driverId(); }
  say(text) {
    const n = this.driver();
    const t = Array.isArray(text) ? text[Math.floor(Math.random() * text.length)] : text;
    if (n) n.say(t, { force: true });
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (!G.clock) return;
    if (this.state === 'driving' && !this.busy) this.drive(dt);
    else if (this.state === 'arrived' && !this.riding) this.waitThere(dt);
    if (this.riding && this.state !== 'driving' && this.state !== 'arrived') this.unmount();
    this.group.visible = G.cells.current === this.cell && this.near(G.camera.position.x, G.camera.position.z, 420);
    this.engine(dt);
  }

  drive(dt) {
    const R = this.R;
    const q = sampleAt(R, this.s, this._q || (this._q = {}));
    // the speed the road allows here and a metre on (the profile is 0 where it starts and ends),
    // and a crawl for the last of it
    const left = R.length - this.s;
    let target = Math.max(q.v, sampleAt(R, Math.min(R.length, this.s + 1), this._q1 || (this._q1 = {})).v);
    if (left > 0.05) target = Math.max(target, Math.min(0.8, Math.sqrt(2 * 3.4 * left)));
    // somebody in the way? (and the Rodac Trac coming the other way on a single track)
    const brake = 2 + (this.v * this.v) / (2 * 3.4);
    const ahead = this.obstacleAhead(R, this.s, brake + 5);
    if (ahead.who === 'busHeadOn') { this.passBus(); return; }
    if (ahead.d < Infinity) {
      const room = ahead.d - 2.2;
      target = Math.min(target, room <= 0 ? 0 : Math.sqrt(2 * 3.4 * room));
    }
    if (target < 0.3 && ahead.d < Infinity) {
      this.blockT += dt;
      this.honkT -= dt;
      if (this.blockT > 1.4 && this.honkT <= 0) {
        this.honkT = 5;
        if (ahead.who === 'goose') this.say(['The geese. The geese again.', 'Come on, goose, come on. You are not on Părintele\'s list.']);
        else { this.horn(); if (ahead.who === 'player') this.say(['Hey! This is a road, not a pavement!', 'Taxi Caxi! Out of the way!']); }
      }
    } else this.blockT = 0;
    // the stop at the end is in the path's speed; the stop on request too
    if (this.stopReq) target = 0;
    const dv = target - this.v;
    this.v = dv > 0 ? Math.min(target, this.v + 2.6 * dt) : Math.max(target, this.v - 3.4 * dt);
    if (this.v < 0) this.v = 0;
    const ds = this.v * dt;
    this.s = Math.min(R.length, this.s + ds);
    this.speed = this.v;
    for (const wh of this.wheels) wh.w.rotation.x += (ds / TAXI.wheelR) * wh.s;
    this.poseOnPath();
    if (this.riding) {
      this.chatT -= dt;
      if (this.chatT <= 0) { this.chatT = 16 + Math.random() * 10; this.say(CHAT[this.who()] || CHAT.mache); }
    }
    if (this.stopReq && this.v < 0.05) { this.stopReq = false; this.arrive(true); return; }
    if (this.s >= R.length - 0.02) { this.v = 0; this.speed = 0; this.arrive(false); }
  }

  arrive(early) {
    this.state = 'arrived';
    this.v = 0; this.speed = 0;
    if (this.pickup && !this.riding) {
      this.pickup.arrived = true;
      this.node = nodeAt(this.F.x, this.F.z, 4, true) || '_road';
      if (this.node === '_road') NODES._road = [this.F.x, this.F.z];
      this.R = null; this.idleT = 0;
      // two short ones on the horn: here I am
      this.horn(); setTimeout(() => this.horn(), 420);
      const d = Math.hypot(G.player.pos.x - this.F.x, G.player.pos.z - this.F.z);
      if (G.cells.current === this.cell && d < 40) this.say(this.who() === 'mache' ? ['Taxi Caxi! Over here! Hurry, the meter is ticking… well, it is not, I have not switched it on.', 'Here I am! Where to?'] : ['Taxi Caxi. I am waiting for you.', 'I am here. Get in when you are ready.']);
      else G.ui?.notify(`<b>Taxi Caxi</b> is waiting for you: ${spotName(this.pickup.spot)}.`);
      events.emit('taxi:pickup', {});
      G.achieve?.('taxiPhone');
      return;
    }
    const node = early ? null : this.dest?.node;
    this.node = node || nodeAt(this.F.x, this.F.z, 6) || '_road';
    if (this.node === '_road') NODES._road = [this.F.x, this.F.z];
    this.R = null; this.idleT = 0;
    if (this.riding) {
      if (early) this.say(['Here? As you wish.', 'Stopping. There you are.']);
      else {
        this.say(this.dest?.walk || (this.dest?.id === 'borcanu' ? 'Here we are, at the church. Sărut-mâna to Părintele from me.' : `We are here: ${this.dest?.name || ''}. There you are. I will wait a little, if you are going on.`));
        G.ui.notify(`<b>${this.dest?.name || 'Taxi Caxi'}.</b> E: get out.`);
        events.emit('taxi:arrive', { dest: this.dest?.id });
        G.achieve?.('taxiCaxi');
      }
    }
    // back at the stand empty: parked straight away; with you in it, it stays as it came in
    // until you are out and nobody is looking (no turning the car round under you)
    if (this.node === 'stand' && !this.riding) this.parkAt('stand');
  }

  // waiting at a stop; when nobody is looking any more it goes back to its stand
  waitThere(dt) {
    this.idleT += dt;
    // called for: it waits a good while (four minutes), then goes home when nobody is looking
    const patience = this.pickup ? 240 : 45;
    if (this.idleT > patience && !this.seen()) { this.pickup = null; this.parkAt('stand'); }
  }
  seen() {
    if (G.cells.current !== this.cell) return false;
    const P = G.player, dx = this.F.x - P.pos.x, dz = this.F.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 70) return false;
    if (d < 15) return true;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    return (dx * fx + dz * fz) / d > 0.3;
  }
  near(x, z, r) { return Math.hypot(x - this.F.x, z - this.F.z) < r + 3; }

  // Who is in the way, how far along our path? (the Rodac Trac coming the other way on a
  // single track is reported as 'busHeadOn')
  obstacleAhead(R, s, look) {
    const cand = [];
    const P = G.player;
    if (!this.riding && G.cells.current === this.cell && !P.dead) cand.push([P.pos.x, P.pos.z, 0.35, 'player']);
    for (const n of G.npcs || []) {
      if (n.cell !== this.cell || n.hidden || n.dead || n.slot?.taxi || n.slot?.aboard || n._aboard) continue;
      cand.push([n.pos.x, n.pos.z, 0.35, 'npc']);
    }
    // the police, the Salvarea, the firemen, the gendarmes, wherever they have stopped
    for (const o of Object.values(G.services?.cars || {})) if (o.state !== 'off') for (const k of o.cols) cand.push([k.c.cx, k.c.cz, 0.95, 'car']);
    for (const c of G.cars || []) for (const o of c.obstacles()) cand.push(o);      // Costel's Dacia and the others, wherever you left them
    const cart = animals.cart;
    if (cart) { const fx = Math.sin(cart.yaw), fz = Math.cos(cart.yaw), ox = cart.off || 0; for (const k of [0, 1.7, 3.3]) cand.push([cart.pos.x + ox + fx * k, cart.pos.z + fz * k, 0.8, 'cart']); }
    if (G.nuya?.riding) cand.push([G.nuya.pos.x, G.nuya.pos.z, 0.9, 'trike']);
    for (const e of G.enemies || []) if (e.cell === this.cell && !e.dead && e.placed !== false) cand.push([e.pos.x, e.pos.z, e.isGoose ? 0.3 : 0.5, e.isGoose ? 'goose' : 'enemy']);
    const B = G.bus;
    if (B && B.F && Number.isFinite(B.F.x)) for (const q of [B.F, B.J, B.Rr]) if (q && Number.isFinite(q.x)) cand.push([q.x, q.z, 1.3, 'bus']);
    const F = this.F;
    const near = cand.filter(([x, z]) => (x - F.x) ** 2 + (z - F.z) ** 2 < (look + 14) ** 2);
    let best = { d: Infinity, who: null };
    if (!near.length) return best;
    const q = this._qa || (this._qa = {});
    for (let k = 0; k <= look; k += 1) {
      sampleAt(R, s + TAXI.front - TAXI.axleF + k, q);
      for (const [x, z, r, who] of near) {
        if ((x - q.x) ** 2 + (z - q.z) ** 2 < (0.9 + r) ** 2) {
          if (who === 'bus' && NARROW.has(this.tagAt(R, s)) && this.busHeadOn(q.h)) return { d: k, who: 'busHeadOn' };
          if (k < best.d) best = { d: k, who };
        }
      }
      if (best.d < Infinity) break;
    }
    return best;
  }
  tagAt(R, s) { const i = Math.max(0, Math.min(R.n - 1, Math.round(R.k0 + s))); return R.S[i]?.tag; }
  busHeadOn(h) {
    const B = G.bus;
    if (!B || !(B.state?.kind === 'out' || B.state?.kind === 'in')) return false;
    return Math.cos(wrap((B.yaw ?? 0) - h)) < -0.3;
  }

  // The Rodac Trac, head on, where there is room for one: Mache squeezes past (you close
  // your eyes for that part), and Nea Ilie says something about his mother.
  async passBus() {
    this.busy = true;
    const watch = this.riding;
    if (watch) await G.ui.fadeOut(0.3);
    const B = G.bus, R = this.R;
    let s = this.s;
    const q = {};
    const clear = (s2) => {
      sampleAt(R, s2, q);
      const fx = Math.sin(q.h), fz = Math.cos(q.h);
      return [B.F, B.J, B.Rr].every((b) => !b || ((b.x - q.x) * fx + (b.z - q.z) * fz < -3 && Math.hypot(b.x - q.x, b.z - q.z) > 7));
    };
    while (s < R.length && !clear(s)) s += 1;
    this.s = Math.min(R.length, s + 2);
    this.v = Math.min(this.v, 5);
    this.poseOnPath();
    if (watch) {
      G.ui.notify(this.who() === 'mache' ? 'Mache squeezes past the Rodac Trac with two centimetres to spare. Nea Ilie says something about Mache\'s mother. Mache says it back.' : 'Gelu pulls onto the verge, the Rodac Trac squeezes past, and both drivers wave without lifting a finger off the wheel.');
      await G.ui.fadeIn(0.4);
    }
    this.busy = false;
  }

  // ---------------------------------------------------------------- riding
  // called by the player every frame while seated (the front passenger seat)
  place(P) {
    const seat = this.group.localToWorld(_v.set(TAXI.seatPass.x, 0.47, TAXI.seatPass.z));
    const dYaw = wrap(this.yaw - (this.seatYaw ?? this.yaw));
    this.seatYaw = this.yaw;
    P.yaw += dYaw;
    const eye = seat.y + 0.74;
    P.pos.set(seat.x, eye - P.eye, seat.z);
    P.eyeY = eye;
    P.shake = Math.max(P.shake, Math.min(0.05, this.speed * 0.004));
  }

  // What E does while seated.
  interact() {
    const taxi = this;
    if (this.state === 'arrived') return { prompt: () => ({ verb: 'Coboară din taxi', sub: taxi.dest?.name || 'Taxi Caxi' }), activate: () => taxi.alight() };
    if (this.state === 'driving' && !this.stopReq) return { prompt: () => ({ verb: 'Oprește aici', sub: `To ${taxi.dest?.name || ''} · T: doze until there` }), activate: () => { taxi.stopReq = true; taxi.say(['Here? All right.', 'Stopping. Wait till I stop.']); } };
    return { prompt: () => ({ verb: 'Taxi Caxi', sub: 'Stopping…' }), activate: () => {} };
  }

  // T while seated: sleep until we are there.
  doze() {
    if (!this.riding || this.state !== 'driving' || this.busy) return;
    const R = this.R;
    const i0 = Math.max(0, Math.min(R.n - 1, Math.round(R.k0 + this.s)));
    const left = Math.max(0, R.duration - R.t[i0]);
    const hours = left * 1.25 / (3600 / (G.clock?.scale || 30)) + 1 / 120;
    G.clock.advance(hours);
    this.s = R.length; this.v = 0;
    this.poseOnPath();
    G.ui.notify(['You doze off against the window. The little fir tree swings over your dreams.', 'You sleep. Somewhere a goose is honked at. Somewhere a goose honks back.', 'You doze, and dream of a road that is not provisional.'][Math.floor(Math.random() * 3)]);
    this.arrive(false);
  }

  alight() {
    if (!this.riding) return;
    const p = this.group.localToWorld(_v.set(-TAXI.W / 2 - 1.0, 0, -0.1));
    const yaw = this.yaw - Math.PI / 2 + Math.PI;
    this.unmount();
    const y = G.cells.current.col.groundAt(p.x, p.z, 0.3, p.y + 2, 4);
    G.player.teleport(p.x, y, p.z, yaw);
    G.audio?.play('doorClose');
    this.idleT = 0;
    events.emit('taxi:alight', { dest: this.dest?.id });
  }
  unmount() {
    if (!this.riding) return;
    this.riding = false;
    this.stopReq = false;
    if (G.player.mount === this) G.player.mount = null;
  }

  // ---------------------------------------------------------------- the driver
  placeDriver(npc) {
    const h = this.seatId && this.seatId !== npc.id && G.npcById?.(this.seatId);
    if (h && h.slot?.taxi && !h.hidden) return;          // the other one is still in the seat
    this.seatId = npc.id;
    const p = this.group.localToWorld(_v.set(TAXI.seatDriver.x, 0.06, TAXI.seatDriver.z + 0.02));
    npc.pos.copy(p);
    npc.yaw = npc.baseYaw = this.yaw;
    npc.st.pose = this.state === 'stand' && taxiNight() && !npc.talking ? 'sleep' : 'drive';
    npc.st.steer = Math.max(-1, Math.min(1, (this.steer || 0) * 30));
    npc.st.look = npc.talking ? npc.st.look : 0;
    npc.syncTransform();
    npc.root.rotation.order = 'YXZ';
    npc.root.rotation.x = -(this.pitch || 0);
  }

  // ---------------------------------------------------------------- sound
  horn() {
    const A = G.audio;
    if (!A?.ready) return;
    const d = Math.hypot(G.camera.position.x - this.F.x, G.camera.position.z - this.F.z);
    const k = Math.max(0, 1 - d / 80);
    if (k <= 0.01) return;
    for (const t of [0, 0.22]) for (const [f, v] of [[440, 0.06], [554, 0.05]]) A.tone(f, 0.16, { type: 'square', vol: v * k, a: 0.01, t });
  }
  engine() {
    const A = G.audio;
    if (!A?.ready) return;
    if (!this.eng) {
      const ctx = A.ctx;
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.value = 0;
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.sfxBus);
      o1.start(); o2.start();
      this.eng = { o1, o2, lp, g };
    }
    const e = this.eng, ctx = A.ctx;
    const on = this.state === 'driving' && G.cells.current === this.cell && G.mode !== 'title';
    const cam = G.camera.position;
    const d = Math.hypot(cam.x - this.F.x, cam.z - this.F.z);
    const prox = this.riding ? 0.5 : Math.max(0, 1 - d / 55) ** 1.5;
    const f = 48 + Math.min(1, this.speed / 14) * 46 + Math.max(0, this.pitch || 0) * 40;
    e.o1.frequency.setTargetAtTime(f, ctx.currentTime, 0.2);
    e.o2.frequency.setTargetAtTime(f * 2.02, ctx.currentTime, 0.2);
    e.lp.frequency.setTargetAtTime(380 + this.speed * 50, ctx.currentTime, 0.25);
    e.g.gain.setTargetAtTime(on ? prox * (0.05 + Math.min(1, this.speed / 10) * 0.04) : 0, ctx.currentTime, 0.2);
  }

  // ---------------------------------------------------------------- saving
  serialize() {
    return { node: this.node, x: this.F.x, z: this.F.z, yaw: this.yaw, riding: this.riding, dest: this.dest?.id || null, driver: this.rideDriver || null };
  }
  load(d) {
    this.unmount();
    this.pickup = null;
    // a trip that was under way when you saved is over by the time you load: you are there
    const dest = d?.riding && d.dest ? taxiDest(d.dest) : null;
    if (!dest && (!d || d.node === 'stand' || !d.node)) { this.parkAt('stand'); return; }
    if (dest) {
      // the way it came in: a wheelbase back along the last of the route
      this.dest = dest;
      const chain = planTrip('stand', dest.node);
      const R = chain && chain.length ? tripPath(chain, null) : null;
      const f = R ? sampleAt(R, R.length, {}) : { x: NODES[dest.node][0], z: NODES[dest.node][1], h: d.yaw ?? 0 };
      this.F.set(f.x, 0, f.z);
      this.yaw = f.h;
      this.node = dest.node; this.state = 'arrived'; this.R = null; this.v = 0; this.idleT = 0;
      this.poseStill();
      // and you are still in it, there: E to get out
      if (G.cells.current === this.cell) {
        this.riding = true; this.rideDriver = d.driver || taxiDriverId();
        G.player.mount = this; this.seatYaw = this.yaw;
      }
      return;
    }
    if (d.node === '_road') NODES._road = [d.x, d.z];
    this.F.set(d.x, 0, d.z); this.yaw = d.yaw ?? 0;
    this.node = d.node; this.state = 'arrived'; this.R = null; this.v = 0;
    this.poseStill();
  }
  reset() { this.unmount(); this.pickup = null; this.parkAt('stand'); }

  // for tests/vehicles.js: every route from the stand, and every stop's parked pose
  routesForTest(back = false) {
    const out = [];
    if (back) {
      // and home again from every stop
      for (const d of TAXI_DESTS) {
        if (d.node === 'stand' || out.some((o) => o.node === d.node)) continue;
        const chain = planTrip(d.node, 'stand');
        if (!chain) { out.push({ id: 'back:' + d.id, node: d.node, missing: true }); continue; }
        // it came in nose first and turns round where it stands: the new front axle is the old rear one
        const S = TAXI_STAND;
        const fw = tripPath(planTrip('stand', d.node), { x: S.x + Math.sin(S.yaw) * TAXI.axleF, z: S.z + Math.cos(S.yaw) * TAXI.axleF });
        const r = chordBack(fw, fw.length, WB, {});
        let R = tripPath(chain, { x: r.x, z: r.z });
        const f = sampleAt(fw, fw.length, {});
        if (Math.abs(wrap(sampleAt(R, 2, {}).h - Math.atan2(f.x - r.x, f.z - r.z))) <= 1.75) R = tripPath(chain, { x: f.x, z: f.z });
        out.push({ id: 'back:' + d.id, node: d.node, R });
      }
      return out;
    }
    for (const d of TAXI_DESTS) {
      if (d.node === 'stand') continue;
      const chain = planTrip('stand', d.node);
      if (!chain) { out.push({ id: d.id, missing: true }); continue; }
      const S = TAXI_STAND;
      const R = tripPath(chain, { x: S.x + Math.sin(S.yaw) * TAXI.axleF, z: S.z + Math.cos(S.yaw) * TAXI.axleF });
      out.push({ id: d.id, R });
    }
    return out;
  }
}

export function taxiFare(n) { return formatLei ? formatLei(n) : String(n); }

// Where a car stands, in words (for the telephone): the stop's own name, or the road's.
const ROAD_NAMES = {
  ringSW: 'in the square, by the statue', ringNW: 'in the square, by the statue', ringN: 'in the square, by the statue', ringNE: 'in the square, by the statue', ringSE: 'in the square, by the statue',
  linkN: 'at the edge of the square', linkS: 'at the edge of the square', linkW: 'at the edge of the square', linkE: 'at the edge of the square',
  cemetery: 'on the way to the cemetery', gardului: 'on Ulița Gardului', mainS4: 'on the main road, south of the Autogara', mainS3: 'by the Autogara',
  mast: 'on the path to the Antena', ocol: 'by the Ocolul Silvic', trackB1: 'on the forest track', trackB2: 'on the forest track', trackB3: 'on the forest track, past the hermit', trackB4: 'on the track to the waterfall', lostBus: 'on the track to the lost bus',
  prunilor: 'on Ulița Prunilor', ciupercii: 'on the track to the Mushroom tower', view: 'on the path up the hill', view2: 'by the table on the hill', fasolei1: 'on the track to the Bean tower', fasolei2: 'on the track to the Bean tower', podului: 'on the track to the broken bridge',
  east: 'on the Combinat road', yard: 'in the Combinat yard', west1: 'on Ulița Mănăstirii', west2: 'on Ulița Mănăstirii, past the school', ceaunari: 'at the Ceaunari camp', west3: 'on the road to the monastery',
  susBay: 'in Borcanu de Sus, by the bus stop', provBay: 'where the provisional road begins',
};
export function spotName(s) {
  const end = s.rev ? s.seg.a : s.seg.b;
  const len = s.seg.len ?? 0;
  if (len && s.d >= len - 0.5) {
    const d = TAXI_DESTS.find((x) => x.node === end && !x.secret);
    if (d) return 'at ' + d.name;
  }
  return ROAD_NAMES[s.seg.id] || 'on the road nearest to you';
}
