// THE CARS OF THE VALLEY, ON THE ROAD. Every car in Borcanu can be driven — with its key. A key is
// with its owner: in a dowry chest, on a hook, in a wardrobe, at the police post; on Sundays,
// while the whole valley is at the Liturgy, the houses are left open (world/hooks.js), and a
// key is a key. Driving off in somebody's car in front of anybody is a theft, like a bicycle.
//   W accelerate · S brake, then reverse · A / D steer · Space handbrake · E get out (stopped)
// They run on petrol (the pumps at Benzinăria lui Petrișor, on Saturdays, or a canister), follow
// the ground, do not go through houses, fences, villagers or the Rodac Trac, and stay where you
// leave them (in the save, with what is left in the tank). Costel's Dacia (entities/dacia.js) is
// one of them, with a past.
//
// Not here: Taxi Caxi (it always has Mache or Gelu at the wheel), Turbo's Dacia (Turbo sleeps in
// it), the Rodac Trac (the line is Nea Ilie), and the county's cars (their crews keep the keys).
import * as THREE from 'three';
import { G, formatLei } from '../game.js';
import { buildPropGroup } from '../world/propgroup.js';
import { TAXI, taxiBody, taxiWheel } from '../world/taxiModel.js';
import { addActivator, commitCrime, ownerName } from '../systems/interaction.js';
import { CARS } from '../data/cars.js';
import { boundaryDist, onSusShelf, inTunnelCut, onIugaPlateau, roadAt } from '../world/layout.js';
import { BENZ_PRICE } from '../world/benzinarie.js';
import { h } from '../ui/ui.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const WB = TAXI.axleF - TAXI.axleR;
const BURN = 0.0016;                    // litres a metre (a Dacia of 1983, driven by somebody from the city)
const CANISTER = 10;
const wrap = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };
const _v = new THREE.Vector3();
let HUD = null;                         // the dashboard line, one for all of them


export class Car {
  // cfg: id, name (as the prompt says it), short (for the pump), body(W) or look (taxiBody's
  // options), at {x, z, rot, y?}, key (item id), owner (npc id, for the theft), ownerName,
  // tank (L), fuel0 (L in the tank to begin with), keyWhere (where its key is, in words)
  constructor(cell, cfg) {
    this.cell = cell;
    this.cfg = cfg;
    this.id = cfg.id;
    const at = cfg.at;
    this.home = { x: at.x, z: at.z, yaw: at.rot ?? 0, y: at.y ?? (G.terrain?.getHeight(at.x, at.z) ?? 0) };
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    this.body = buildPropGroup((w) => (cfg.body ? cfg.body(w) : taxiBody(w, cfg.look)));
    this.group.add(this.body);
    this.wheels = [];
    for (const s of [1, -1]) for (const az of [TAXI.axleF, TAXI.axleR]) {
      const hold = new THREE.Group();
      hold.position.set(s * TAXI.track, TAXI.wheelR, az);
      hold.rotation.y = s > 0 ? 0 : PI;
      const w = buildPropGroup((W2) => taxiWheel(W2));
      hold.add(w);
      this.group.add(hold);
      this.wheels.push({ w, s, front: az > 0, hold });
    }
    cell.group.add(this.group);
    this.beam = cell.addLight(V(), { color: 0xfff0d0, intensity: 4, distance: 13, on: () => this.driving && (G.sky?.state.night || 0) > 0.35 });
    this.cols = [1.05, -1.05].map((z) => ({ z, c: cell.col.addDynamicCircle(at.x, at.z, 0.9, this.home.y, this.home.y + 1.5, 'car:' + this.id) }));
    this.pos = V(at.x, this.home.y, at.z);
    this.yaw = this.home.yaw;
    this.speed = 0; this.steer = 0; this.pitch = 0; this.roll = 0; this.spin = 0;
    this.driving = false;
    this.dist = 0;
    // at the driver's door
    this.act = addActivator(cell, {
      pos: V(), radius: 0.8, range: 2.8, priority: 0.3,
      verb: () => this.verb(), sub: () => this.sub(),
      cond: () => !this.driving && this.shown() && G.cells.current === this.cell && !G.player.mount,
      onUse: () => this.use(),
    });
    events.on('player:died', () => { if (this.driving) this.unmount(); });
  }
  get name() { return this.cfg.name || 'Dacia 1300'; }
  get short() { return this.cfg.short || 'mașina'; }
  get tank() { return this.cfg.tank || 30; }

  // ---------------------------------------------------------------- state (G.flags.cars[id])
  st() { return (G.flags.cars || {})[this.id] || null; }
  stw() { const c = G.flags.cars || (G.flags.cars = {}); return c[this.id] || (c[this.id] = {}); }
  get fuel() { const s = this.st(); return s && Number.isFinite(s.fuel) ? s.fuel : (this.cfg.fuel0 ?? 8); }
  set fuel(v) { this.stw().fuel = Math.max(0, Math.min(this.tank, v)); }
  runs() { return true; }
  shown() { return true; }
  hasKey() { return !this.cfg.key || !!G.inventory?.has(this.cfg.key); }
  mine() { return !!this.st()?.taken; }
  load() {
    this.flagsRef = G.flags;
    const s = this.st();
    if (s && Number.isFinite(s.x)) { this.pos.set(s.x, s.y ?? this.home.y, s.z); this.yaw = s.yaw; } else { this.pos.set(this.home.x, this.home.y, this.home.z); this.yaw = this.home.yaw; }
    this.speed = 0; this.steer = 0;
    this.settle(1);
    this.syncShow();
  }
  save() {
    Object.assign(this.stw(), { x: +this.pos.x.toFixed(2), y: +this.pos.y.toFixed(2), z: +this.pos.z.toFixed(2), yaw: +this.yaw.toFixed(3) });
  }
  // put it somewhere, stopped
  park(at) {
    if (!at || this.driving) return;
    this.pos.set(at.x, this.ground(at.x, at.z), at.z);
    this.yaw = at.rot ?? this.yaw;
    this.speed = 0; this.steer = 0;
    this.settle(1);
    this.save();
  }
  syncShow() { this.group.visible = this.shown() && G.cells.current === this.cell; }

  // ---------------------------------------------------------------- at the door
  verb() {
    if (!this.hasKey()) return this.name;
    if (this.fuel < 0.2 && G.inventory.has('canistraBenzina')) return 'Toarnă benzina din canistră';
    return 'Urcă la volan';
  }
  sub() {
    if (!this.hasKey()) return `Locked · the key is with ${this.cfg.ownerName || ownerName(this.cfg.owner)}${this.cfg.plate ? ' · ' + this.cfg.plate : ''}`;
    return `${this.name} · ${this.fuel.toFixed(1)} L of ${this.tank} in the tank`;
  }
  use() {
    if (!this.hasKey()) { G.audio?.play('locked'); G.ui.notify(`Locked. ${this.cfg.keyWhere || (this.cfg.ownerName || ownerName(this.cfg.owner)) + ' has the key.'}`); return; }
    if (this.fuel < 0.2 && G.inventory.has('canistraBenzina')) { this.pour(); return; }
    this.mount();
  }
  pour() {
    if (!G.inventory.has('canistraBenzina')) return;
    G.inventory.remove('canistraBenzina', 1);
    this.fuel = this.fuel + CANISTER;
    G.audio?.play('drink');
    G.ui.notify(`Ten litres, glug by glug, through a funnel made of a bottle. ${this.fuel.toFixed(0)} litres in the tank.`);
  }

  // ---------------------------------------------------------------- the pumps (systems/petrolQueue.js)
  nearPump(x, z) { return this.runs() && this.shown() && !this.driving && Math.hypot(this.pos.x - x, this.pos.z - z) < 7.5 && G.cells.current === this.cell; }
  fuelSub() { const need = Math.max(0, this.tank - this.fuel); return need < 0.5 ? 'The tank is full' : `${need.toFixed(0)} L to fill · ${formatLei(Math.round(need * BENZ_PRICE / 100) * 100)}`; }
  refuel() {
    const need = this.tank - this.fuel;
    if (need < 0.5) { G.ui.notify('The tank is full. Petrișor taps it, to be sure: it sounds full.'); return; }
    const afford = Math.min(need, Math.floor(G.money / BENZ_PRICE));
    if (afford < 1) { G.ui.notify(`Petrol is ${formatLei(BENZ_PRICE)} a litre. You have less than a litre's worth.`, 'bad'); return; }
    const cost = Math.round(afford * BENZ_PRICE);
    G.inventory.addMoney(-cost);
    this.fuel = this.fuel + afford;
    G.audio?.play('drink');
    G.npcById?.('petrisor')?.say(afford >= need - 0.5 ? 'Full, chief! The drums go round, and round, and round. Drive carefully: the road was paved in 1987 and not since.' : `${afford} litres, chief. The rest when you are richer.`, { force: true });
    G.ui.notify(`${afford} litres of petrol: ${formatLei(cost)}. ${this.fuel.toFixed(0)} litres in the tank.`);
  }

  // ---------------------------------------------------------------- in and out
  mount() {
    const Pl = G.player;
    if (Pl.mount || Pl.dead) return;
    // somebody else's car, taken in front of anybody: a theft, like a bicycle
    if (this.cfg.owner && !this.mine()) {
      commitCrime(this.cfg.owner, 'car');
      this.stw().taken = true;
      G.flags.carTaken = true;
      G.stats.carsTaken = (G.stats.carsTaken || 0) + 1;
      G.achieve?.('joyride');
      events.emit('car:taken', { id: this.id, owner: this.cfg.owner });
    }
    // every car with a key, once (achievement «Parcul Auto»)
    const dr = G.flags.carsDriven || (G.flags.carsDriven = {});
    if (!dr[this.id]) { dr[this.id] = true; if (Object.keys(dr).length >= (G.cars?.length || 99)) G.achieve?.('allCars'); }
    this.driving = true;
    Pl.mount = this;
    Pl.crouching = false; Pl.height = Pl.standHeight;
    this.speed = 0;
    this.seatYaw = this.yaw;
    Pl.yaw = this.yaw + PI; Pl.pitch = -0.08;
    G.audio?.play('door');
    if (this.fuel > 0.05) setTimeout(() => G.audio?.play('busEngine'), 250);
    else G.ui.notify('The engine turns, coughs, and gives up. The tank is empty: petrol at Benzinăria lui Petrișor, on Saturdays — or a canister.', 'bad');
    if (!G.flags.daciaTold) { G.flags.daciaTold = true; G.ui.notify('Driving: <span class="keycap">W</span> accelerate · <span class="keycap">S</span> brake and reverse · <span class="keycap">A</span> <span class="keycap">D</span> steer · <span class="keycap">Space</span> handbrake · <span class="keycap">E</span> get out, when it has stopped.'); }
    this.showHud(true);
  }
  unmount() {
    const Pl = G.player;
    if (Pl.mount === this) Pl.mount = null;
    this.driving = false;
    this.showHud(false);
  }
  getOut() {
    const Pl = G.player;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const lx = fz, lz = -fx;                    // the driver's side (+x of the car)
    let x = this.pos.x + lx * 1.5 + fx * 0.1, z = this.pos.z + lz * 1.5 + fz * 0.1;
    if (this.cell.col.pointBlocked(x, z, this.pos.y + 1.0)) { x = this.pos.x - lx * 1.5; z = this.pos.z - lz * 1.5; }
    this.unmount();
    const y = this.cell.col.groundAt(x, z, 0.3, this.pos.y + 1.2, 1.4);
    Pl.teleport(x, y, z, this.yaw + PI + PI / 2);
    this.speed = 0;
    this.save();
    G.audio?.play('doorClose');
  }
  interact() {
    const car = this;
    if (Math.abs(this.speed) > 1.0) return { prompt: () => ({ verb: 'Oprește întâi', sub: 'S / Space: brake' }), activate: () => {} };
    return { prompt: () => ({ verb: 'Coboară din mașină', sub: `${car.name} · ${car.fuel.toFixed(1)} L` }), activate: () => car.getOut() };
  }
  doze() { G.ui.notify('Not at the wheel.'); }
  onMoved() {}

  // ---------------------------------------------------------------- driving (from the player's update)
  place(Pl, dt) {
    const inp = G.input;
    let thr = 0, steerIn = 0, hand = false;
    const can = G.mode === 'play' && !Pl.dead;
    if (can) {
      if (inp.down('KeyW') || inp.down('ArrowUp')) thr += 1;
      if (inp.down('KeyS') || inp.down('ArrowDown')) thr -= 1;
      if (inp.down('KeyA')) steerIn += 1;
      if (inp.down('KeyD')) steerIn -= 1;
      hand = inp.down('Space');
    }
    const engine = this.fuel > 0;
    const road = !!roadAt(this.pos.x, this.pos.z) || this.onPaved();
    const top = road ? (this.cfg.top || 21) : 9.5;
    let v = this.speed;
    if (thr > 0 && engine) v += (v < 0 ? 9 : 3.8 * Math.max(0, 1 - v / top)) * dt;
    else if (thr < 0) v = v > 0.2 ? Math.max(0, v - 9 * dt) : engine ? Math.max(-4.5, v - 2.6 * dt) : v;
    v -= Math.sign(v) * Math.min(Math.abs(v), (0.55 + 0.004 * v * v) * dt);
    if (hand) v -= Math.sign(v) * Math.min(Math.abs(v), 12 * dt);
    if (v > top) v -= 3.2 * dt;                         // off the asphalt: the potholes win
    v -= Math.sin(this.pitch) * 7.5 * dt;               // the hill
    this.speed = v;
    const maxSteer = 0.62 - Math.min(0.48, Math.abs(v) * 0.024);
    this.steer += (steerIn * maxSteer - this.steer) * Math.min(1, dt * 5);
    this.yaw = wrap(this.yaw + v * Math.tan(this.steer) / WB * dt);
    const moved = this.move(dt);
    if (engine && moved > 0) {
      this.fuel = this.fuel - moved * BURN;
      this.dist += moved;
      G.stats.carMetres = (G.stats.carMetres || 0) + moved;
      this.onMoved(moved);
      if (this.fuel <= 0) G.ui.notify('The engine coughs, twice, and stops. The tank is empty.', 'bad');
    }
    this.settle(dt);
    // the driver's seat; the eyes go where the mouse goes, the car turns them with it
    const dYaw = wrap(this.yaw - (this.seatYaw ?? this.yaw));
    this.seatYaw = this.yaw;
    Pl.yaw += dYaw;
    const seat = this.group.localToWorld(_v.set(TAXI.seatDriver.x, 0.47, TAXI.seatDriver.z));
    const eye = seat.y + 0.74;
    Pl.pos.set(seat.x, eye - Pl.eye, seat.z);
    Pl.eyeY = eye;
    Pl.vel.set(Math.sin(this.yaw) * this.speed, 0, Math.cos(this.yaw) * this.speed);
    Pl.shake = Math.max(Pl.shake, Math.min(0.04, Math.abs(this.speed) * 0.002 * (road ? 1 : 3)));
    if (HUD && G.time - (this._hudT || 0) > 0.2) { this._hudT = G.time; HUD.innerHTML = `<b>${Math.round(Math.abs(this.speed) * 3.6)}</b> km/h · ${this.fuel.toFixed(1)} L${this.fuel < 3 ? ' <span class="low">rezervă</span>' : ''}`; }
  }
  onPaved() {
    const B = G.world?.benzRect;
    if (B && this.pos.x > B.x0 && this.pos.x < B.x1 && this.pos.z > B.z0 && this.pos.z < B.z1) return true;
    // the Twelve Metres, once they are asphalted (systems/bon.js)
    return !!G.flags.roadPaved && this.pos.x > 2.5 && this.pos.x < 16.5 && Math.abs(this.pos.z + 96) < 2.4;
  }

  // one step forward (or back), against everything; returns the metres actually moved
  move(dt) {
    const col = this.cell.col, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const d = this.speed * dt;
    const nx = this.pos.x + fx * d, nz = this.pos.z + fz * d;
    for (const k of this.cols) k.c.on = false;
    let px = 0, pz = 0, hit = false;
    for (const off of [1.35, 0, -1.35]) {
      const cx = nx + fx * off, cz = nz + fz * off;
      const q = { x: cx, y: this.pos.y + 0.15, z: cz };
      if (col.resolve(q, 0.86, 1.35, 0.3)) { hit = true; px += q.x - cx; pz += q.z - cz; }
    }
    for (const k of this.cols) k.c.on = true;
    let x = nx, z = nz;
    if (hit) {
      const pl = Math.hypot(px, pz);
      const into = pl > 1e-4 ? -(px * fx + pz * fz) / pl * Math.sign(this.speed || 1) : 1;
      if (Math.abs(this.speed) > 4 && into > 0.4) { G.audio?.play('thud'); G.player.shake = Math.max(G.player.shake, Math.min(0.8, Math.abs(this.speed) * 0.05)); }
      // slide along what it touched; stop dead if it was straight ahead
      if (into > 0.75) { x = this.pos.x; z = this.pos.z; this.speed *= -0.12; }
      else { x = nx + px / 3; z = nz + pz / 3; this.speed *= 0.82; }
    }
    if (this.cell.exterior) {
      const bd = boundaryDist(x, z);
      if (bd > -16 && !onSusShelf(x, z) && !inTunnelCut(x, z) && !onIugaPlateau(x, z)) { x = this.pos.x; z = this.pos.z; this.speed = 0; }
    }
    // too steep a step up (a porch, a wall, the edge of the square): no
    const g = this.ground(x, z);
    if (g > this.pos.y + 0.42) { this.speed *= -0.1; return 0; }
    const moved = Math.hypot(x - this.pos.x, z - this.pos.z);
    this.pos.x = x; this.pos.z = z;
    return moved;
  }
  ground(x, z) { return this.cell.col.groundAt(x, z, 0.3, this.pos.y + 0.45, 0.42); }
  // the body on its four wheels: the height, the nose up or down, the lean
  settle(dt) {
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), lx = fz, lz = -fx;
    const t = TAXI.track, f = TAXI.axleF, r = TAXI.axleR;
    const gFL = this.ground(this.pos.x + fx * f + lx * t, this.pos.z + fz * f + lz * t);
    const gFR = this.ground(this.pos.x + fx * f - lx * t, this.pos.z + fz * f - lz * t);
    const gRL = this.ground(this.pos.x + fx * r + lx * t, this.pos.z + fz * r + lz * t);
    const gRR = this.ground(this.pos.x + fx * r - lx * t, this.pos.z + fz * r - lz * t);
    const y = (gFL + gFR + gRL + gRR) / 4;
    const k = Math.min(1, dt * 12);
    this.pos.y += (y - this.pos.y) * k;
    this.pitch += (Math.atan2((gFL + gFR) / 2 - (gRL + gRR) / 2, WB) - this.pitch) * k;
    this.roll += (Math.atan2((gFL + gRL) / 2 - (gFR + gRR) / 2, t * 2) - this.roll) * k;
    this.pose();
  }
  pose() {
    const g = this.group;
    g.position.set(this.pos.x, this.pos.y, this.pos.z);
    g.rotation.set(-this.pitch, this.yaw, this.roll);
    this.spin += this.speed * (G.dt || 0.016) / TAXI.wheelR;
    for (const w of this.wheels) {
      w.w.rotation.x = this.spin * (w.s > 0 ? 1 : -1);
      if (w.front) w.hold.rotation.y = (w.s > 0 ? 0 : PI) + this.steer;
    }
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw), lx = fz, lz = -fx;
    for (const k of this.cols) this.cell.col.moveDynamic(k.c, this.pos.x + fx * k.z, this.pos.z + fz * k.z, this.pos.y);
    this.act.pos.set(this.pos.x + lx * 1.2, this.pos.y + 1.0, this.pos.z + lz * 1.2);
    this.beam.pos?.set?.(this.pos.x + fx * 4, this.pos.y + 1.0, this.pos.z + fz * 4);
  }

  // ---------------------------------------------------------------- the dashboard line
  showHud(on) {
    if (!HUD) {
      HUD = h('div', 'drive-hud');
      (document.querySelector('.hud') || document.getElementById('ui-root'))?.appendChild(HUD);
    }
    HUD.classList.toggle('show', !!on);
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (this.flagsRef !== G.flags && !this.driving) this.load();
    if (this.driving && G.player.mount !== this) { this.driving = false; this.showHud(false); this.save(); }
    this.syncShow();
    if (!this.driving && Math.abs(this.speed) > 0.05) { this.speed *= Math.max(0, 1 - dt * 3); this.move(dt); this.settle(dt); }
    this.engine(dt);
    this.saveT = (this.saveT || 0) - dt;
    if (this.driving && this.saveT <= 0) { this.saveT = 2; this.save(); }
  }
  engine() {
    const A = G.audio;
    if (!A?.ready) return;
    if (!this.eng) {
      if (!this.driving) return;              // (no engine voice for a car nobody has driven)
      const ctx = A.ctx;
      const o1 = ctx.createOscillator(); o1.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 1.6;
      const g = ctx.createGain(); g.gain.value = 0;
      o1.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.sfxBus);
      o1.start(); o2.start();
      this.eng = { o1, o2, lp, g };
    }
    const e = this.eng, ctx = A.ctx;
    const on = this.driving && this.fuel > 0 && G.mode !== 'title';
    const v = Math.abs(this.speed);
    const f = 42 + Math.min(1, v / 16) * 52 + Math.max(0, this.pitch) * 40;
    e.o1.frequency.setTargetAtTime(f, ctx.currentTime, 0.15);
    e.o2.frequency.setTargetAtTime(f * 2.03, ctx.currentTime, 0.15);
    e.lp.frequency.setTargetAtTime(340 + v * 55, ctx.currentTime, 0.2);
    e.g.gain.setTargetAtTime(on ? 0.045 + Math.min(1, v / 10) * 0.04 : 0, ctx.currentTime, 0.2);
  }

  // what the Rodac Trac, the taxi and the cars of the county see in the road (a car still where it
  // was parked at the start, on its verge, was never in their way: only one that has been driven)
  obstacles() {
    if (!this.shown()) return [];
    const s = this.st();
    if (!this.driving && !(s && Number.isFinite(s.x))) return [];
    return this.cols.map((k) => [k.c.cx, k.c.cz, 0.95, 'car']);
  }
}

// ---------------------------------------------------------------- the cars of the valley (data/cars.js)
// (the lots the 'rng'-coloured ones belonged to, in world/village.js)
const LOT_OF = { vasile: 'vasile', primar: 'primar', stan: 'eastS2' };
const darker = (c, k = 0.78) => (Math.round(((c >> 16) & 255) * k) << 16) | (Math.round(((c >> 8) & 255) * k) << 8) | Math.round((c & 255) * k);
function rustBits(W) {
  const p = W.p;
  for (const s of [1, -1]) for (const z of [TAXI.axleF, TAXI.axleR]) p.box('metalRust', 0.07, 0.12, 0.5, s * (TAXI.W / 2 - 0.02), 0.6, z, { cast: false });
  p.box('metalRust', 0.32, 0.05, 0.24, 0.35, 0.92, -1.7, { cast: false });
}
export function carLook(id, W) {
  const d = CARS[id];
  if (d.police) return { color: 0xf0f0ec, colorDark: 0xc8c8c4, band: 'stripe', bandColor: 0x1e3a8a, signStyle: 'policeCar', doorText: 'POLIȚIA', doorText2: false, roof: 'lightbar', plate: d.plate, taxiBits: false };
  let color = d.color, rust = false;
  if (d.look === 'rng') { const L = W?.carLooks?.[LOT_OF[id]]; color = L?.color ?? 0x8a8a80; rust = !!L?.rust; }
  return { color, colorDark: d.colorDark ?? darker(color), band: false, doorText: false, doorText2: false, signStyle: d.plateStyle || 'plate', roof: 'none', plate: d.plate, taxiBits: false, glass: d.glass, rust };
}
export function spawnCars(W, cell) {
  const out = [];
  for (const [id, d] of Object.entries(CARS)) {
    const look = carLook(id, W);
    out.push(new Car(cell, {
      id, name: d.name, plate: d.plate, at: d.at, key: d.key, owner: d.owner, keyWhere: d.keyWhere,
      tank: d.tank ?? 35, fuel0: d.fuel0 ?? 6, top: d.top,
      body: (w) => { taxiBody(w, look); if (look.rust) rustBits(w); },
    }));
  }
  for (const c of out) c.load();
  return out;
}
