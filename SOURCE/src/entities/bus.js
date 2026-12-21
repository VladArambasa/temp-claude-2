// The Rodac Trac (cooperativa Rodac Trac, 1987): one articulated DAC on methane,
// the only bus between Borcanu de Jos and Borcanu de Sus, every two hours.
// Its position is a pure function of the clock and of how late it is running,
// so it is always where the timetable says it is: after a sleep, a save or an
// evening at the inn it simply carries on. When somebody stands in its way it
// stops, honks, and the timetable waits with it; it makes the time up later.
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { buildPropGroup } from '../world/propgroup.js';
import { BUS, busFront, busRear, busBellows, busWheel, busDoorLeaf, busDest, busLights } from '../world/busModel.js';
import { busRoutes, sampleAt, sAtTime, chordBack } from '../world/busRoute.js';
import { buildNPC, animateNPC } from './npcModel.js';
import { addActivator } from '../systems/interaction.js';
import { animals } from './animals.js';

export const FARE = 5000;
const FIRST = 6;            // first departure from Borcanu de Jos
const SUNDAY_DOWN = 8;      // Sunday: the Liturgy bus leaves Borcanu de Sus at eight…
const SUNDAY_BACK = 14;     // …and the next departure from the Autogara is at two
// is absolute game time t (hours) on a Sunday? (day 1 is a Tuesday)
export function sundayAt(t) { const d = Math.floor(t / 24); return ((d - 1) % 7 + 7) % 7 === 5; }
const CYCLES = 8;           // from Jos at 6, 8, …, 20; from Sus at 7, 9, …, 21
const L1 = -BUS.midAxle;    // front axle → middle axle
const LJ = -BUS.joint;      // front axle → joint
const L2 = -BUS.rearAxle;   // joint → rear axle
const STOP_NAMES = { jos: 'Autogara Borcanu de Jos', sus: 'Borcanu de Sus', centru: 'Borcanu de Jos — Centru', biserica: 'Borcanu de Jos — Biserica' };
const _v = new THREE.Vector3(), _w = new THREE.Vector3();

function wrap(a) { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; }

export class RodacTrac {
  constructor(W, cell) {
    this.cell = cell;
    this.R = busRoutes();
    this.delay = 0;           // game hours behind the timetable
    this.hold = 0;            // real seconds spent holding the doors for the player
    this.holdR = 0;           // …and for villagers getting on
    this.doorT = 0;           // 0 closed … 1 open
    this.riding = false;
    this.ticket = null;       // the trip the player has paid for
    this.blockT = 0; this.honkT = 0; this.sayT = 0;
    this.lastS = null; this.lastKey = '';
    this.state = null;
    this.F = {}; this.M = {}; this.Rr = {};
    this.build(cell);
    this.update(0);
  }

  get rph() { return 3600 / (G.clock?.scale || 30); }   // real seconds in a game hour

  // ---------------------------------------------------------------- the timetable
  // Where should the bus be at absolute game time t (hours)? {kind, R, s, left (hours to departure)}
  phase(t) {
    const h = ((t % 24) + 24) % 24;
    const rph = this.rph;
    const To = this.R.out.duration / rph, Ti = this.R.in.duration / rph;
    // Sunday: up at six as always, but down from Sus only at eight (the Liturgy bus: the
    // people of Borcanu de Sus going to church), then nothing until two, because Nea Ilie
    // is at church too. From two o'clock the usual timetable.
    if (h >= FIRST && h < SUNDAY_BACK && sundayAt(t)) {
      const p = h - FIRST;
      if (p < To) return { kind: 'out', R: this.R.out, tau: p * rph, c: 0 };
      if (p < SUNDAY_DOWN - FIRST) return { kind: 'sus', R: this.R.in, tau: 0, c: 0, left: SUNDAY_DOWN - FIRST - p, since: p - To };
      if (p < SUNDAY_DOWN - FIRST + Ti) return { kind: 'in', R: this.R.in, tau: (p - (SUNDAY_DOWN - FIRST)) * rph, c: 0, sunday: true };
      return { kind: 'jos', R: this.R.out, tau: 0, c: (SUNDAY_BACK - FIRST) / 2 - 1, left: SUNDAY_BACK - h, since: p - (SUNDAY_DOWN - FIRST) - Ti, sunday: true };
    }
    if (h >= FIRST && h < FIRST + CYCLES * 2) {
      const c = Math.floor((h - FIRST) / 2), p = h - FIRST - 2 * c;
      if (p < To) return { kind: 'out', R: this.R.out, tau: p * rph, c };
      if (p < 1) return { kind: 'sus', R: this.R.in, tau: 0, c, left: 1 - p, since: p - To };
      if (p < 1 + Ti) return { kind: 'in', R: this.R.in, tau: (p - 1) * rph, c };
      if (c < CYCLES - 1) return { kind: 'jos', R: this.R.out, tau: 0, c, left: 2 - p, since: p - 1 - Ti };
    }
    const left = h < FIRST ? FIRST - h : 24 - h + FIRST;
    // a quarter of an hour before the first departure the driver opens up
    if (left < 0.25) return { kind: 'jos', R: this.R.out, tau: 0, c: -1, left, since: 0.25 - left };
    return { kind: 'park', R: this.R.out, tau: 0, left };
  }

  // The next departure from a stop ('jos' | 'sus' | 'centru'), as game hours from now (approximate, ignoring delays).
  nextDeparture(stop) {
    const now = G.clock.abs() - this.delay;
    for (let k = 0; k < 48 * 4; k++) {
      const t = now + k / 4 / 60 * 15;                 // look ahead in 1-minute steps
      const a = this.phase(t), b = this.phase(t + 1 / 60);
      if (stop === 'jos' && a.kind !== 'out' && b.kind === 'out') return t + 1 / 60 - now;
      if (stop === 'sus' && a.kind !== 'in' && b.kind === 'in') return t + 1 / 60 - now;
    }
    return null;
  }

  // ---------------------------------------------------------------- building
  build(cell) {
    const g = new THREE.Group();
    g.name = 'rodac-trac';
    this.front = buildPropGroup((W) => busFront(W));
    this.rear = buildPropGroup((W) => busRear(W));
    this.bellows = buildPropGroup((W) => busBellows(W));
    for (const o of [this.front, this.rear, this.bellows]) o.rotation.order = 'YXZ';
    // wheels
    this.wheels = [];
    const wheel = (parent, x, z, twin) => { const w = buildPropGroup((W) => busWheel(W, twin)); w.position.set(x, BUS.wheelR, z); parent.add(w); this.wheels.push(w); };
    for (const s of [-1, 1]) {
      wheel(this.front, s * 1.05, 0, false);
      wheel(this.front, s * 0.97, BUS.midAxle, true);
      wheel(this.rear, s * 0.97, BUS.rearAxle, true);
    }
    // door leaves (two per door, hinged at the outer edges of the opening)
    this.leaves = [];
    const door = (parent, c, w) => {
      for (const end of [1, -1]) {
        const leaf = buildPropGroup((W) => busDoorLeaf(W));
        leaf.position.set(-BUS.W / 2 - 0.005, 0.42, c + end * w / 2);
        leaf.userData.base = end > 0 ? Math.PI : 0;     // the front leaf reaches back, the rear leaf forward
        leaf.userData.end = end;
        leaf.rotation.y = leaf.userData.base;
        parent.add(leaf);
        this.leaves.push(leaf);
      }
    };
    for (const [c, w] of BUS.front.doors) door(this.front, c, w);
    for (const [c, w] of BUS.rear.doors) door(this.rear, c, w);
    // destination boards, one per direction
    this.dest = { sus: buildPropGroup((W) => busDest(W, 'BORCANU DE SUS')), jos: buildPropGroup((W) => busDest(W, 'BORCANU DE JOS')) };
    for (const d of Object.values(this.dest)) { d.position.z = BUS.front.zf - 0.01; this.front.add(d); }
    // lamps
    this.lampsF = buildPropGroup((W) => busLights(W, false), { cast: false });
    this.lampsR = buildPropGroup((W) => busLights(W, true), { cast: false });
    this.front.add(this.lampsF); this.rear.add(this.lampsR);
    // passengers: a grandmother with her bags, and a man who has been asleep since Bacău
    const pass = (parent, look, x, z, pose) => {
      const m = buildNPC(look);
      animateNPC(m, { pose, t: 1, look: 0 }, 0);
      m.root.position.set(x, BUS.floor, z);
      parent.add(m.root);
      return m;
    };
    pass(this.rear, { sex: 'f', skin: 0xe2b496, hair: 0xc8c8c8, hat: 'scarf', scarfColor: 0x6a2a4a, wrinkles: true, top: { kind: 'coat', color: 0x4a3a5a }, legs: { kind: 'skirt', color: 0x2a2a2a }, shoes: 'shoes', prop: 'jar' }, -0.88, -3.55, 'sit');
    pass(this.front, { sex: 'm', skin: 0xd8a688, hair: 0x9a9a9a, hairStyle: 'bald', hat: 'caciula', moustache: 'walrus', moustacheColor: 0xc8c8c8, wrinkles: true, top: { kind: 'coat', color: 0x3a3a2a }, legs: { color: 0x2a2a2a }, shoes: 'rubber' }, 0.88, -4.45, 'sleep');
    g.add(this.front, this.rear, this.bellows);
    cell.group.add(g);
    this.group = g;
    // colliders: a chain of circles along each half
    this.cols = [];
    for (const z of [1.7, -0.3, -2.3, -4.3, -6.2]) this.cols.push({ part: 'front', z, c: cell.col.addDynamicCircle(0, 0, 1.3, 0, 3.4, 'bus') });
    for (const z of [-1.4, -3.4, -5.4, -6.75]) this.cols.push({ part: 'rear', z, c: cell.col.addDynamicCircle(0, 0, 1.3, 0, 3.4, 'bus') });
    // lights that travel with the bus
    this.interior = cell.addLight(new THREE.Vector3(), { color: 0xd8e4ff, intensity: 3.5, distance: 7, on: () => this.lit() });
    this.beam = cell.addLight(new THREE.Vector3(), { color: 0xfff0d0, intensity: 7, distance: 16, on: () => this.lit() && this.state?.moving });
    // getting on, one handle per door
    this.boardActs = [];
    const doors = [['front', BUS.front.doors[0][0]], ['front', BUS.front.doors[1][0]], ['rear', BUS.rear.doors[0][0]]];
    for (const [part, z] of doors) {
      const act = addActivator(cell, {
        pos: new THREE.Vector3(), radius: 0.75, range: 3.2, priority: 0.3,
        verb: 'Urcă în Rodac Trac',
        sub: () => this.boardSub(),
        cond: () => this.canBoard(),
        onUse: () => this.board(),
      });
      act.part = part; act.z = z;
      this.boardActs.push(act);
    }
    events.on('player:died', () => this.unmount());
  }

  lit() { return (G.sky?.state.night || 0) > 0.35 && this.state && this.state.kind !== 'park'; }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const clock = G.clock;
    if (!clock) return;
    const rph = this.rph;
    const dtH = dt / rph;
    let st = this.phase(clock.abs() - this.delay);
    let s = st.tau ? sAtTime(st.R, st.tau) : 0;
    if (st.kind === 'out' || st.kind === 'in') for (const m of st.R.midStops) if (st.tau >= m.t0 && st.tau <= m.t1) { s = m.s; st.mid = m; }
    const moving = (st.kind === 'out' || st.kind === 'in') && !st.mid && st.tau > 0 && st.tau < st.R.duration;
    st.moving = moving;
    // ---- how much of this frame's time the bus may use
    let rate = 1;
    const watched = this.watched();
    if (moving && watched) {
      const v = Math.max(1, sampleAt(st.R, s, this._vs || (this._vs = {})).v);
      const brake = 2 + v * v / 5.6;                 // metres to stop from the timetable's speed
      const ahead = this.obstacleAhead(st.R, s, brake + 4);
      rate = Math.max(0, Math.min(1, (ahead.d - 2.5) / brake));
      if (rate < 0.15) { this.blockT += dt; if (ahead.who === 'player') this.complain(dt); else if (ahead.who === 'goose') this.geeseCrossing(dt); } else this.blockT = 0;
    } else this.blockT = 0;
    // ---- hold the doors for somebody running for the bus
    const dwell = st.kind === 'jos' || st.kind === 'sus';
    const onTheDot = !!G.flags?.ilieWatch && !G.flags.busCameOnTime;
    if (dwell && st.left * rph < 7 && this.hold < 40 && watched && !this.riding && this.playerNearDoors(9) && G.mode === 'play' && !onTheDot) {
      rate = 0; this.hold += dt;
      if (this.hold < dt * 1.5) this.say(['Come on, come on, we are leaving!', 'Are you getting on or staying?', 'We wait one more minute. One.'][Math.floor(Math.random() * 3)]);
    }
    if (!dwell) this.hold = 0;
    // and for villagers still getting on (the people of Borcanu de Sus, on Sunday), a while
    if (this.doorsOpen && (dwell || st.mid) && this.holdR < 25 && this.boardingNow()) { rate = 0; this.holdR += dt; }
    if (!this.doorsOpen) this.holdR = 0;
    // ---- lateness: the timetable waits while we wait, and we make it up later
    this.delay += dtH * (1 - rate);
    if (this.delay > 0 && rate >= 1) {
      const k = !watched ? 40 : dwell || st.kind === 'park' ? 3 : 0.15;
      this.delay = Math.max(0, this.delay - dtH * k);
    }
    if (this.delay > 0.45) this.delay = 0.45;
    // Nea Ilie with Turbo's watch on his wrist (the prophecy's «on time»: systems/bon.js) makes up
    // every lost minute — unless something stands in the road
    if (onTheDot && rate >= 1 && (!watched || dwell)) this.delay = Math.max(0, this.delay - dtH * 40);
    this.state = st; this.s = s;
    // ---- the doors
    let open = false;
    if (dwell) open = st.since * rph > 2.2 && st.left * rph > 4.5 && this.driverIn();
    if (st.mid) open = st.tau > st.mid.t0 + 1 && st.tau < st.mid.t1 - 1.8;
    const wantDoor = open ? 1 : 0;
    if (wantDoor !== this._doorWant) {
      this._doorWant = wantDoor;
      if (dt > 0 && this.near(G.camera.position.x, G.camera.position.z, 40)) { G.audio?.play('busDoor'); this.hiss(); }
    }
    this.doorT += Math.sign(wantDoor - this.doorT) * Math.min(Math.abs(wantDoor - this.doorT), dt * 1.6);
    this.doorsOpen = this.doorT > 0.85;
    // ---- departures and arrivals
    const key = st.kind + ':' + st.c;
    if (key !== this.lastKey) { this.onPhase(this.lastKey, st); this.lastKey = key; }
    // ---- place everything
    let ds = this.lastS == null || this.lastR !== st.R ? 0 : s - this.lastS;
    if (Math.abs(ds) > 25) ds = 0;                // a jump in time, not a journey
    this.lastS = s; this.lastR = st.R;
    this.pose(st.R, s);
    for (const w of this.wheels) w.rotation.x += ds / BUS.wheelR;
    for (const leaf of this.leaves) leaf.rotation.y = leaf.userData.base + (leaf.userData.end > 0 ? 1 : -1) * this.doorT * 1.45;
    this.dest.sus.visible = st.kind === 'out' || st.kind === 'jos' || st.kind === 'park';
    this.dest.jos.visible = !this.dest.sus.visible;
    const night = (G.sky?.state.night || 0) > 0.35;
    this.lampsF.visible = this.lampsR.visible = night && st.kind !== 'park';
    this.speed = dt > 0 ? Math.min(30, Math.abs(ds) / dt) : 0;
    this.updateColliders();
    this.updateActivators();
    this.engine(dt, st, moving);
    this.group.visible = G.cells.current === this.cell && this.near(G.camera.position.x, G.camera.position.z, 420);
  }

  // Who is in the way, how far along the road?
  obstacleAhead(R, s, look) {
    const cand = [];
    const P = G.player;
    if (!this.riding && G.cells.current === this.cell && !P.dead) cand.push([P.pos.x, P.pos.z, 0.35, 'player']);
    for (const n of G.npcs || []) {
      if (n.cell !== this.cell || n.hidden || n.dead || n.id === 'ilie' || n.slot?.aboard || n._aboard) continue;
      cand.push([n.pos.x, n.pos.z, 0.35, n.id]);
    }
    const cart = animals.cart;
    if (cart) { const fx = Math.sin(cart.yaw), fz = Math.cos(cart.yaw), ox = cart.off || 0; for (const k of [0, 1.7, 3.3]) cand.push([cart.pos.x + ox + fx * k, cart.pos.z + fz * k, 0.8, 'cart']); }
    if (G.nuya?.riding) cand.push([G.nuya.pos.x, G.nuya.pos.z, 0.9, 'nuya']);
    const TX = G.taxi;
    if (TX && TX.cell === this.cell) for (const k of TX.cols || []) if (Number.isFinite(k.c.cx)) cand.push([k.c.cx, k.c.cz, 0.9, 'taxi']);
    for (const o of Object.values(G.services?.cars || {})) if (o.state !== 'off') for (const k of o.cols) cand.push([k.c.cx, k.c.cz, 0.95, 'car']);
    for (const c of G.cars || []) for (const o of c.obstacles()) cand.push(o);      // Costel's Dacia and the others, wherever you left them
    for (const e of G.enemies || []) if (e.cell === this.cell && !e.dead && e.placed !== false) cand.push([e.pos.x, e.pos.z, e.isGoose ? 0.3 : 0.5, e.isGoose ? 'goose' : 'enemy']);
    const F = this.F;
    const near = cand.filter(([x, z]) => (x - F.x) ** 2 + (z - F.z) ** 2 < (look + 12) ** 2);
    let best = { d: Infinity, who: null };
    if (!near.length) return best;
    const q = this._q || (this._q = {});
    for (let k = 0; k <= look; k += 1) {
      sampleAt(R, s + BUS.front.zf + k, q);
      for (const [x, z, r, who] of near) {
        if ((x - q.x) ** 2 + (z - q.z) ** 2 < (1.3 + r) ** 2) { if (k < best.d) best = { d: k, who }; }
      }
      if (best.d < Infinity) break;
    }
    return best;
  }

  complain(dt) {
    this.honkT -= dt;
    if (this.blockT > 1.2 && this.honkT <= 0) {
      this.honkT = 4.5;
      this.horn();
      this.say(['Hey! This is a road, not a pavement!', 'Out of the way, I have a timetable!', 'I honk because I care!', 'Doamne-ajută… MOVE!'][Math.floor(Math.random() * 4)]);
      G.achieve?.('busBlock');
    }
  }

  // geese on the road: the Rodac Trac waits. Everybody waits for geese.
  geeseCrossing(dt) {
    this.gooseT = (this.gooseT || 0) - dt;
    if (this.blockT > 1.5 && this.gooseT <= 0) {
      this.gooseT = 9;
      this.say(['Geese have right of way. It says so in the Highway Code, in the chapter «Village».', 'Come on, goose, come on… No, do not look at me. Cross.', 'We wait for them. They have no ticket, but they have right of way.', 'Whose geese are these? Floarea\'s? Then we wait.'][Math.floor(Math.random() * 4)]);
    }
  }

  say(text) {
    const n = G.npcById?.('ilie');
    if (n && !n.hidden && this.near(G.player.pos.x, G.player.pos.z, 22)) n.say(text, { force: true });
  }

  watched() {
    if (G.cells.current !== this.cell) return false;
    return this.riding || this.near(G.player.pos.x, G.player.pos.z, 160);
  }

  near(x, z, r) {
    if (!this.F.x && this.F.x !== 0) return false;
    const J = this.J || this.F;
    return Math.min(Math.hypot(x - this.F.x, z - this.F.z), Math.hypot(x - J.x, z - J.z), Math.hypot(x - this.Rr.x, z - this.Rr.z)) < r;
  }

  playerNearDoors(r) {
    if (G.cells.current !== this.cell) return false;
    const P = G.player;
    return this.boardActs.some((a) => Math.hypot(P.pos.x - a.pos.x, P.pos.z - a.pos.z) < r);
  }

  // ---------------------------------------------------------------- pose
  pose(R, s) {
    const T = G.terrain;
    const F = sampleAt(R, s, this.F);
    const M = chordBack(R, s, L1, this.M);
    const yF = T.getHeight(F.x, F.z), yM = T.getHeight(M.x, M.z);
    const yawF = Math.atan2(F.x - M.x, F.z - M.z);
    const pF = Math.atan2(yF - yM, L1);
    const cp = Math.cos(pF);
    const J = this.J || (this.J = {});
    J.x = F.x - Math.sin(yawF) * LJ * cp; J.z = F.z - Math.cos(yawF) * LJ * cp; J.y = yF - LJ * Math.sin(pF);
    // the rear axle: on the road, L2 behind the joint
    let lo = s - LJ - L2 * 1.9, hi = s - L1 - 0.5;
    const q = this.Rr;
    for (let k = 0; k < 22; k++) {
      const m = (lo + hi) / 2;
      sampleAt(R, m, q);
      if (Math.hypot(q.x - J.x, q.z - J.z) > L2) lo = m; else hi = m;
    }
    sampleAt(R, (lo + hi) / 2, q);
    const yR = T.getHeight(q.x, q.z);
    const yawR = Math.atan2(J.x - q.x, J.z - q.z);
    const pR = Math.atan2(J.y - yR, Math.hypot(J.x - q.x, J.z - q.z));
    this.front.position.set(F.x, yF, F.z); this.front.rotation.set(-pF, yawF, 0);
    this.rear.position.set(J.x, J.y, J.z); this.rear.rotation.set(-pR, yawR, 0);
    this.bellows.position.set(J.x, J.y, J.z); this.bellows.rotation.set(-(pF + pR) / 2, yawF + wrap(yawR - yawF) / 2, 0);
    this.yaw = yawF; this.pitch = pF; this.yawR = yawR;
    this.front.updateMatrixWorld(true); this.rear.updateMatrixWorld(true);
    // lights travel along
    this.interior.pos.copy(this.front.localToWorld(_v.set(0, BUS.roof - 0.4, -2.5)));
    this.beam.pos.copy(this.front.localToWorld(_v.set(0, 1.2, BUS.front.zf + 7)));
  }

  updateColliders() {
    const col = this.cell.col;
    for (const c of this.cols) {
      const g = c.part === 'front' ? this.front : this.rear;
      g.localToWorld(_v.set(0, 0, c.z));
      col.moveDynamic(c.c, _v.x, _v.z, _v.y);
    }
  }

  updateActivators() {
    for (const a of this.boardActs) {
      const g = a.part === 'front' ? this.front : this.rear;
      a.pos.copy(g.localToWorld(_v.set(-BUS.W / 2 - 0.35, 1.25, a.z)));
    }
  }

  // Where somebody who gets off by the front door stands (world position).
  doorPoint(out = new THREE.Vector3()) {
    return this.front.localToWorld(out.set(-BUS.W / 2 - 1.2, 0, BUS.front.doors[0][0]));
  }

  // ---------------------------------------------------------------- stops
  stopHere() {
    const st = this.state;
    if (!st) return null;
    if (st.mid) return st.kind === 'in' ? 'biserica' : 'centru';
    if (st.kind === 'jos' || st.kind === 'park') return 'jos';
    if (st.kind === 'sus') return 'sus';
    return null;
  }
  destination() {
    const k = this.state?.kind;
    return k === 'out' || k === 'jos' || k === 'park' ? 'Borcanu de Sus' : 'Borcanu de Jos';
  }

  onPhase(prev, st) {
    const [pk, pc] = String(prev).split(':');
    const nearP = this.near(G.player.pos.x, G.player.pos.z, 45) && G.cells.current === this.cell;
    // which end of the line the bus stands at (null: on the road). A jump of the clock — a doze, a
    // wait, a night's sleep — can carry it over a departure and an arrival at once: what counts is
    // that it left one end, and that it stands at the other (or at the same one, a trip later).
    const term = (k) => (k === 'sus' ? 'sus' : k === 'jos' || k === 'park' ? 'jos' : null);
    const fresh = !prev;                        // (the first frame after a load or a new game: nothing moved)
    const was = term(pk), now = term(st.kind);
    const anotherTrip = !fresh && was && now === was && !(pk === 'park' && st.c === -1);
    const departed = !fresh && was && (now !== was || anotherTrip);
    const arrived = !fresh && now && (now !== was || anotherTrip);
    // a departure the clock jumped over: the fare is still the fare
    if (departed && st.kind !== 'out' && st.kind !== 'in' && this.riding) {
      const trip = (was === 'jos' ? 'out:' + (Number(pc) + 1) : 'in:' + pc) + ':' + G.clock.day;
      if (this.ticket !== trip) { this.pay(true); this.ticket = trip; }
    }
    // arrivals
    if (arrived) {
      if (nearP) { G.audio?.play('busBrake'); this.hiss(); }
      // (the receipt of prophecy waits for one of these to be on time: systems/bon.js)
      events.emit('bus:arrive', { stop: st.kind === 'sus' ? 'sus' : 'jos', nearP, riding: this.riding, delay: this.delay });
      if (this.riding) {
        const where = st.kind === 'sus' ? 'Borcanu de Sus' : 'Borcanu de Jos';
        this.say(st.kind === 'sus' ? 'Borcanu de Sus! End of the line! Off you get, the engine is cooling down.' : 'Autogara! End of the line! Do not forget your grannies, nor your bags!');
        G.ui.notify(`<b>${where}.</b> The doors open with a sigh of methane. E: get off.`);
        if (st.kind === 'sus') { G.achieve?.('rodac'); G.flags.rodSus = true; }
        if (st.kind !== 'sus') G.flags.rodJos = true;
        if (G.flags.rodSus && G.flags.rodJos) G.achieve?.('rodacBoth');
      }
    }
    // departures
    if ((st.kind === 'out' && (pk === 'jos' || pk === 'park')) || (st.kind === 'in' && pk === 'sus')) {
      if (nearP) { this.horn(0.6); }
      if (this.riding) {
        const trip = st.kind + ':' + st.c + ':' + G.clock.day;
        if (this.ticket !== trip && !this.pay(true)) { this.unmount(true); return; }
        this.ticket = trip;
      }
    }
    if (st.kind === 'park' && this.riding) {
      // last stop of the day: everybody out
      setTimeout(() => { if (this.riding && this.state?.kind === 'park') { this.say('That is it, that is it. Go home. I am going home too.'); this.alight(); } }, 6000);
    }
  }

  // ---------------------------------------------------------------- tickets, getting on and off
  canBoard() {
    return !this.riding && this.doorsOpen && this.state && this.state.kind !== 'park' && G.cells.current === this.cell && this.driverIn();
  }
  boardingNow() {
    for (const n of G.npcs || []) if ((n.slot?.sunday === 'board' || n.slot?.sunday === 'board2') && !n.hidden && n.cell === this.cell) return true;
    return false;
  }
  // is Nea Ilie at the wheel? (not on Sunday morning: then he is at church)
  driverIn() {
    const n = G.npcById?.('ilie');
    return !!(n && !n.hidden && n.slot?.bus);
  }
  boardSub() {
    const free = G.inventory.has('abonamentRodac');
    return `To ${this.destination()} · ${free ? 'abonament' : 'ticket 5,000 LEI'}`;
  }
  pay(silent = false) {
    if (G.inventory.has('abonamentRodac')) return true;
    if (G.money < FARE) {
      this.say('Five thousand. Methane is not free.');
      G.ui.notify('You do not have 5,000 LEI VECHI for the ticket. The driver looks at you, then at the road, then at you.');
      return false;
    }
    G.inventory.addMoney(-FARE, { silent });
    G.audio?.play('coins');
    G.stats.busFares = (G.stats.busFares || 0) + 1;
    return true;
  }
  board() {
    if (!this.canBoard()) return;
    if (!this.pay()) return;
    const st = this.state;
    // the trip this ticket is for: the one leaving from here
    this.ticket = st.mid ? `${st.kind}:${st.c}:${G.clock.day}` : st.kind === 'jos' ? `out:${st.c + 1}:${G.clock.day + (st.c < 0 ? 0 : 0)}` : `in:${st.c}:${G.clock.day}`;
    this.riding = true;
    const P = G.player;
    P.mount = this;
    P.crouching = false; P.height = P.standHeight;
    P.yaw = this.yaw + Math.PI;    // player yaw 0 looks along -z; the bus faces +z
    P.pitch = -0.05;
    this.seatYaw = this.yaw;
    this.say(['Tickets! Thank you. Take a seat, do not stand in the door.', 'Sit wherever you find a seat. Grannies first.', 'Hold on tight. The road is provisional.'][Math.floor(Math.random() * 3)]);
    G.audio?.play('coins');
    events.emit('bus:board', { stop: this.stopHere() });
  }
  alight() {
    if (!this.riding) return;
    const st = this.state;
    const door = BUS.front.doors[0][0];
    const p = this.front.localToWorld(_v.set(-BUS.W / 2 - 1.5, 0, door));
    const yaw = this.yaw - Math.PI / 2 + Math.PI;     // facing away from the bus, more or less
    this.unmount();
    const y = G.cells.current.col.groundAt(p.x, p.z, 0.3, p.y + 2, 4);
    G.player.teleport(p.x, y, p.z, yaw);
    G.audio?.play('busDoor');
    events.emit('bus:alight', { stop: st ? this.stopHere() : null });
  }
  unmount(kicked = false) {
    if (!this.riding) return;
    this.riding = false;
    if (G.player.mount === this) G.player.mount = null;
    if (kicked) {
      this.say('No ticket, no ride. That is the rule.');
      const p = this.front.localToWorld(_v.set(-BUS.W / 2 - 1.5, 0, BUS.front.doors[0][0]));
      G.player.teleport(p.x, G.terrain.getHeight(p.x, p.z), p.z, this.yaw + Math.PI / 2);
    }
  }

  // Called by the player every frame while seated.
  place(P) {
    const seat = this.front.localToWorld(_v.set(-0.88, BUS.floor + 0.45, -1.27));
    const dYaw = wrap(this.yaw - (this.seatYaw ?? this.yaw));
    this.seatYaw = this.yaw;
    P.yaw += dYaw;
    const eye = seat.y + 0.8;
    P.pos.set(seat.x, eye - P.eye, seat.z);
    P.eyeY = eye;
    P.shake = Math.max(P.shake, Math.min(0.06, this.speed * 0.005));
  }

  // What E does while seated.
  interact() {
    const bus = this;
    const at = this.stopHere();
    if (this.doorsOpen && at) {
      return { prompt: () => ({ verb: 'Coboară din autobuz', sub: STOP_NAMES[at] || '' }), activate: () => bus.alight() };
    }
    // looking at the driver?
    const n = G.npcById?.('ilie');
    if (n) {
      const cam = G.camera;
      cam.getWorldDirection(_w);
      _v.set(n.pos.x, n.pos.y + 1.3, n.pos.z).sub(cam.position);
      if (_v.length() < 4 && _v.normalize().dot(_w) > 0.96) {
        return { prompt: () => ({ verb: 'Vorbește cu Nea Ilie', sub: 'Do not talk to the driver' }), activate: () => n.say(['Do not talk to the driver. It says so up there.', 'We talk at the end of the line. Now I drive.', 'What is it? Can you not see I am climbing?'][Math.floor(Math.random() * 3)], { force: true }) };
      }
    }
    return { prompt: () => ({ verb: 'Rodac Trac', sub: `To ${bus.destination()} · T: doze until the stop` }), activate: () => G.ui.notify('The driver does not stop between stations. Press T to doze until the next one.') };
  }

  // T while seated: sleep until the next stop.
  doze() {
    if (!this.riding) return;
    const st = this.state;
    const rph = this.rph;
    let hours = 0;
    if (st.kind === 'out' || st.kind === 'in') {
      let target = st.R.duration;
      for (const m of st.R.midStops) if (st.tau < m.t0) { target = m.t0 + 1.5; break; }
      if (st.mid) target = st.R.duration;
      hours = Math.max(0, target - st.tau) / rph + 1 / 120;
    } else if (st.kind === 'jos' || st.kind === 'sus') {
      const trip = st.kind === 'jos' ? this.R.out : this.R.in;
      hours = st.left + trip.duration / rph + 1 / 120;
    } else return;
    G.clock.advance(hours);          // the delay stays as it is: we want the timetable's clock to land on the stop
    G.player.drunk = Math.max(0, G.player.drunk - hours * 0.3);
    G.ui.notify(['You doze off against the window. You wake up with the pattern of the curtain on your cheek.', 'You sleep. The bus does not. Somebody\'s grandmother has put her bag on your feet.', 'You doze. In your dream the road is permanent.'][Math.floor(Math.random() * 3)]);
    G.achieve?.('busNap');
  }

  // ---------------------------------------------------------------- the driver
  placeDriver(npc) {
    if (!this.front) return;
    const p = this.front.localToWorld(_v.set(0.65, BUS.floor, 1.42));
    npc.pos.copy(p);
    npc.yaw = npc.baseYaw = this.yaw;
    npc.st.pose = 'drive';
    npc.st.steer = wrap(this.yaw - (this._lastYaw ?? this.yaw)) * 25;
    this._lastYaw = this.yaw;
    npc.st.look = npc.talking ? npc.st.look : 0;
    npc.syncTransform();
    npc.root.rotation.order = 'YXZ';
    npc.root.rotation.x = -(this.pitch || 0);
  }

  // ---------------------------------------------------------------- sound
  horn(vol = 1) {
    const A = G.audio;
    if (!A?.ready || !this.F.x) return;
    const d = Math.hypot(G.camera.position.x - this.F.x, G.camera.position.z - this.F.z);
    const k = Math.max(0, 1 - d / 110) * vol;
    if (k <= 0.01) return;
    for (const [f, v] of [[311, 0.07], [392, 0.06]]) { A.tone(f, 0.55, { type: 'square', vol: v * k, a: 0.02 }); A.tone(f * 2.01, 0.5, { type: 'sawtooth', vol: v * 0.25 * k, a: 0.02 }); }
  }
  hiss() {
    const A = G.audio;
    if (!A?.ready || !this.F.x) return;
    const d = Math.hypot(G.camera.position.x - this.F.x, G.camera.position.z - this.F.z);
    const k = Math.max(0, 1 - d / 40);
    if (k > 0.02) A.burst(0.7, { f: 3800, q: 0.7, vol: 0.12 * k, type: 'highpass', slide: 0.6 });
  }
  engine(dt, st, moving) {
    const A = G.audio;
    if (!A?.ready) return;
    if (!this.eng) {
      const ctx = A.ctx;
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.2;
      const nz = ctx.createBufferSource(); nz.buffer = A.noise; nz.loop = true;
      const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.frequency.value = 220; bp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0;
      const gn = ctx.createGain(); gn.gain.value = 0.5;
      o1.connect(lp); o2.connect(lp); nz.connect(bp); bp.connect(gn); gn.connect(lp); lp.connect(g); g.connect(A.sfxBus);
      o1.start(); o2.start(); nz.start();
      this.eng = { o1, o2, lp, g };
    }
    const e = this.eng, ctx = A.ctx;
    const on = st.kind !== 'park' && G.cells.current === this.cell && G.mode !== 'title';
    const cam = G.camera.position;
    const d = this.F.x === undefined ? 999 : Math.hypot(cam.x - this.F.x, cam.z - this.F.z);
    const prox = this.riding ? 0.55 : Math.max(0, 1 - d / 75) ** 1.5;
    const climb = moving ? Math.max(0, this.pitch || 0) * 6 : 0;
    const f = 34 + Math.min(1, this.speed / 11) * 30 + climb * 8;
    e.o1.frequency.setTargetAtTime(f, ctx.currentTime, 0.25);
    e.o2.frequency.setTargetAtTime(f * 1.5 + 0.7, ctx.currentTime, 0.25);
    e.lp.frequency.setTargetAtTime(260 + this.speed * 40 + climb * 120, ctx.currentTime, 0.3);
    const vol = on ? prox * (0.085 + Math.min(1, this.speed / 8) * 0.06 + climb * 0.02) : 0;
    e.g.gain.setTargetAtTime(vol, ctx.currentTime, 0.2);
    void dt;
  }

  // ---------------------------------------------------------------- saving
  serialize() { return { delay: this.delay, riding: this.riding, ticket: this.ticket }; }
  load(d) {
    this.unmount();
    this.delay = d?.delay || 0;
    this.ticket = d?.ticket || null;
    this.lastS = null; this.lastKey = '';
    this.update(0);
    if (d?.riding && G.cells.current === this.cell) {
      this.riding = true;
      G.player.mount = this;
      this.seatYaw = this.yaw;
    }
  }
  reset() { this.unmount(); this.delay = 0; this.ticket = null; this.hold = 0; this.lastS = null; this.lastKey = ''; }
}
