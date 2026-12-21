// THE BICYCLES OF BORCANU. Three lie on the verge of the main road, at the foot of the fences they
// used to lean into (Baba Maria's, Vasile's, Baba Veta's), and Asistenta Viorica's lies by the
// bench of the dispensary in Borcanu de Sus. Each belongs to somebody: get on one that is not yours
// and it is stolen, if anybody sees. Ride with W and S, steer with A and D (Shift pedals harder);
// [E] gets off, and the bicycle lies down where you leave it. A stolen bicycle is yours after that.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { buildPropGroup } from '../world/propgroup.js';
import { tricycleWheel } from '../world/props.js';
import { addActivator, commitCrime, ownerName } from '../systems/interaction.js';
import { boundaryDist, onSusShelf, inTunnelCut, onIugaPlateau } from '../world/layout.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const R = 0.33;                       // the wheels
const AF = 0.52, AR = -0.5;           // the axles (front, rear) along the bike
export const BIKE_DIMS = { R, AF, AR };
const WB = AF - AR;
const wrap = (a) => { while (a > PI) a -= PI * 2; while (a < -PI) a += PI * 2; return a; };

// where they lie, whose they are (the frame of each: x, z, the way it points, which side is up)
export const BIKES = [
  { id: 'maria', owner: 'maria', x: -5.25, z: 84.0, yaw: 0.04, side: 1, color: 0x6a2a2a, rust: true, basket: true },
  { id: 'vasile', owner: 'vasile', x: 5.25, z: 105.2, yaw: PI - 0.05, side: 1, color: 0x2a4a6a, rust: true },
  { id: 'veta', owner: 'veta', x: -5.25, z: -52.0, yaw: 0.02, side: 1, color: 0x3a5a2a },
  { id: 'viorica', owner: 'viorica', x: 0, z: 0, yaw: 0, side: 1, color: 0xe8e8e0, basket: true, sus: true },
];

// a tube between two points of the frame
function tube(p, a, b, r, color) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2];
  const len = Math.hypot(dx, dy, dz);
  const rx = Math.acos(Math.max(-1, Math.min(1, dy / len))), ry = Math.atan2(dx, dz);
  p.cylC('paint', r, r, len, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2, { rx, ry, seg: 6, color, cast: false });
}
// the frame, the saddle, the handlebars (the wheels are separate, to turn): nose to +z, on the ground at y 0
export function bikeFrame(W, o = {}) {
  const p = W.p, c = o.color ?? 0x8a2a2a;
  const rear = [0, R, AR], front = [0, R, AF], bb = [0, 0.3, -0.02], st = [0, 0.86, -0.16], ht = [0, 0.86, 0.38], hb = [0, 0.66, 0.44];
  tube(p, bb, st, 0.02, c); tube(p, bb, hb, 0.022, c); tube(p, st, ht, 0.018, c);
  for (const s of [-1, 1]) { tube(p, [s * 0.05, bb[1], bb[2]], [s * 0.06, R, AR], 0.012, c); tube(p, [s * 0.04, st[1] - 0.05, st[2]], [s * 0.06, R, AR], 0.012, c); }
  for (const s of [-1, 1]) tube(p, [s * 0.03, hb[1], hb[2]], [s * 0.055, R, AF], 0.013, 0x9a9a98);
  tube(p, ht, [0, 1.0, 0.36], 0.016, 0x9a9a98);
  tube(p, [-0.27, 1.0, 0.34], [0.27, 1.0, 0.34], 0.014, 0x9a9a98);
  for (const s of [-1, 1]) p.cylC('paint', 0.022, 0.022, 0.1, s * 0.25, 1.0, 0.34, { rz: PI / 2, seg: 6, color: 0x1a1a1a, cast: false });
  p.box('paint', 0.14, 0.05, 0.25, 0, 0.9, -0.2, { color: 0x1a1a1a, cast: false });                // the saddle
  tube(p, [0, 0.86, -0.18], [0, 0.92, -0.2], 0.012, 0x9a9a98);
  // mudguards, the chain guard, the crank and pedals
  p.box('paint', 0.07, 0.015, 0.42, 0, R + 0.35, AR, { color: c, rx: 0.1, cast: false });
  p.box('paint', 0.07, 0.015, 0.36, 0, R + 0.35, AF, { color: c, rx: -0.15, cast: false });
  p.box('paint', 0.02, 0.1, 0.5, 0.06, 0.26, -0.26, { color: 0x2a2a2a, cast: false });
  p.cylC('metal', 0.08, 0.08, 0.02, 0.07, 0.3, -0.02, { rz: PI / 2, seg: 10, color: 0x9a9a9a, cast: false });
  for (const s of [-1, 1]) { p.boxC('metal', 0.02, 0.16, 0.03, s * 0.09, 0.3 + s * 0.07, -0.02, { color: 0x8a8a8a, cast: false }); p.boxC('paint', 0.09, 0.02, 0.05, s * 0.14, 0.3 + s * 0.15, -0.02, { color: 0x1a1a1a, cast: false }); }
  if (o.rust) for (const [x, y, z] of [[0, 0.62, 0.1], [0.04, 0.45, -0.3], [0, 0.8, 0.3]]) p.box('metalRust', 0.045, 0.06, 0.08, x, y, z, { cast: false });
  if (o.basket) { p.box('wicker', 0.34, 0.2, 0.26, 0, 0.84, 0.56, { color: 0xc8a070, cast: false }); p.box('wicker', 0.3, 0.02, 0.22, 0, 0.84, 0.56, { color: 0x8a6a40, cast: false }); }
  if (o.lamp) p.sphere('lamp', 0.05, 0, 0.9, 0.5, { color: 0xf4f0d8, cast: false });
}
// the whole bicycle, for the exporter: frame and both wheels
export function bikeWhole(W, o = {}) {
  bikeFrame(W, o);
  for (const z of [AR, AF]) { W.p.push(0, R, z, 0); tricycleWheel(W, R); W.p.pop(); }
}

export class Bike {
  constructor(def, cell, at) {
    this.def = def;
    this.id = def.id;
    this.cell = cell;
    this.home = at;                              // {x, z, yaw}: where it lies at the start
    this.group = new THREE.Group();
    this.group.rotation.order = 'YXZ';
    this.body = buildPropGroup((W) => bikeFrame(W, def));
    this.group.add(this.body);
    this.wheels = [AR, AF].map((z) => {
      const hold = new THREE.Group(); hold.position.set(0, R, z);
      hold.add(buildPropGroup((W) => tricycleWheel(W, R)));
      this.group.add(hold);
      return hold;
    });
    this.group.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    cell.group.add(this.group);
    this.pos = V(at.x, 0, at.z);
    this.yaw = at.yaw;
    this.speed = 0; this.steer = 0; this.lean = 0; this.pitch = 0; this.spin = 0;
    this.ridden = false;
    this.act = addActivator(cell, {
      pos: V(), radius: 0.7, range: 2.6, priority: 0.32,
      verb: () => (this.stealing() ? 'Fură bicicleta' : 'Urcă pe bicicletă'),
      sub: () => (this.mine() ? 'Bicicleta ta · W/S, A/D, E: jos' : `Bicicleta: ${ownerName(this.def.owner)}`),
      steal: () => this.stealing(),
      cond: () => !this.ridden && G.cells.current === this.cell && !G.player.mount,
      onUse: () => this.mount(),
    });
    this.load();
  }

  st() { const b = G.flags.bikes || (G.flags.bikes = {}); return b[this.id] || null; }
  mine() { return !!this.st()?.stolen || this.def.owner === 'player'; }
  stealing() { return !this.mine() && !G.flags['allow_' + this.def.owner]; }

  // after a load (or at the start): where it was left
  load() {
    const s = this.st();
    this.flagsRef = G.flags;
    if (s && Number.isFinite(s.x)) { this.pos.set(s.x, 0, s.z); this.yaw = s.yaw; } else { this.pos.set(this.home.x, 0, this.home.z); this.yaw = this.home.yaw; }
    this.lieDown();
  }
  save() {
    const b = G.flags.bikes || (G.flags.bikes = {});
    b[this.id] = { ...(b[this.id] || {}), x: +this.pos.x.toFixed(2), z: +this.pos.z.toFixed(2), yaw: +this.yaw.toFixed(3) };
  }
  groundAt(x, z, from) { return this.cell.col.groundAt(x, z, 0.15, from ?? this.pos.y + 0.5, 0.6); }

  // lying on its side on the ground, the saddle towards whatever it was leaning on
  lieDown() {
    const g = this.groundAt(this.pos.x, this.pos.z, (G.terrain?.getHeight(this.pos.x, this.pos.z) ?? 0) + 1.5);
    this.pos.y = g;
    this.group.position.set(this.pos.x, g + 0.11, this.pos.z);
    this.group.rotation.set(0, this.yaw, (this.def.side ?? 1) * (PI / 2 - 0.2));
    for (const w of this.wheels) w.rotation.x = 0;
    this.act.pos.set(this.pos.x - Math.cos(this.yaw) * 0.45 * (this.def.side ?? 1), g + 0.35, this.pos.z + Math.sin(this.yaw) * 0.45 * (this.def.side ?? 1));
  }

  // ---------------------------------------------------------------- getting on and off
  mount() {
    const P = G.player;
    if (P.mount || P.dead) return;
    if (this.stealing()) {
      commitCrime(this.def.owner, 'bike');
      const b = G.flags.bikes || (G.flags.bikes = {});
      b[this.id] = { ...(b[this.id] || {}), stolen: true };
      stat('bikesStolen');
      events.emit('bike:stolen', { id: this.id, owner: this.def.owner });
      if (!G.achievements?.bikeThief) G.achieve?.('bikeThief');
    }
    this.ridden = true;
    P.mount = this;
    P.crouching = false; P.height = P.standHeight;
    this.speed = 0; this.steer = 0; this.lean = 0;
    // stand it up under you
    this.pos.y = this.groundAt(this.pos.x, this.pos.z, this.pos.y + 1);
    this.seatYaw = this.yaw;
    P.yaw = this.yaw + PI; P.pitch = -0.12;
    G.audio?.play('equip');
    if (!G.flags.bikeTold) { G.flags.bikeTold = true; G.ui.notify('On the bicycle: <span class="keycap">W</span> pedal, <span class="keycap">S</span> brake, <span class="keycap">A</span> <span class="keycap">D</span> steer, <span class="keycap">Shift</span> pedal hard. <span class="keycap">E</span> to get off.'); }
  }
  unmount() {
    const P = G.player;
    if (P.mount === this) P.mount = null;
    this.ridden = false;
  }
  getOff() {
    const P = G.player;
    // off to the left, if there is room; the bicycle lies down where it stands
    const lx = -Math.cos(this.yaw), lz = Math.sin(this.yaw);
    let x = this.pos.x + lx * 0.7, z = this.pos.z + lz * 0.7;
    if (this.cell.col.pointBlocked(x, z, this.pos.y + 0.8)) { x = this.pos.x - lx * 0.7; z = this.pos.z - lz * 0.7; }
    this.unmount();
    const y = this.cell.col.groundAt(x, z, 0.3, this.pos.y + 1.0, 1.2);
    P.teleport(x, y, z, P.yaw);
    this.speed = 0;
    this.lieDown();
    this.save();
    G.audio?.play('drop');
  }
  // what E does while riding
  interact() {
    const b = this;
    if (Math.abs(this.speed) > 1.2) return { prompt: () => ({ verb: 'Frânează întâi', sub: 'S: brake' }), activate: () => {} };
    return { prompt: () => ({ verb: 'Coboară de pe bicicletă', sub: b.mine() ? 'Bicicleta ta' : `Bicicleta: ${ownerName(b.def.owner)}` }), activate: () => b.getOff() };
  }
  doze() { G.ui.notify('Not on a bicycle.'); }

  // ---------------------------------------------------------------- riding (called from the player's update)
  place(P, dt) {
    const inp = G.input;
    let pedal = 0, steerIn = 0;
    const can = G.mode === 'play' && !P.dead;
    if (can) {
      if (inp.down('KeyW') || inp.down('ArrowUp')) pedal += 1;
      if (inp.down('KeyS') || inp.down('ArrowDown')) pedal -= 1;
      if (inp.down('KeyA')) steerIn += 1;
      if (inp.down('KeyD')) steerIn -= 1;
    }
    const hard = can && (inp.down('ShiftLeft') || inp.down('ShiftRight')) && pedal > 0 && P.stamina > 2;
    const top = hard ? 10.5 : 7.6;
    if (hard) { P.stamina = Math.max(0, P.stamina - 9 * dt); P.staminaDelay = 0.8; }
    if (pedal > 0) this.speed += (hard ? 3.6 : 2.6) * dt * Math.max(0, 1 - this.speed / top);
    else if (pedal < 0) this.speed = this.speed > 0.05 ? Math.max(0, this.speed - 7 * dt) : Math.max(-1.2, this.speed - 1.5 * dt);
    else this.speed -= Math.sign(this.speed) * Math.min(Math.abs(this.speed), 0.45 * dt);
    if (this.speed > top) this.speed -= 2.5 * dt;
    // the hill: down is quicker, up is slower
    this.speed -= Math.sin(this.pitch) * 5.5 * dt;
    // steering: less of it, the faster you go
    const maxSteer = 0.55 - Math.min(0.37, Math.abs(this.speed) * 0.04);
    this.steer += (steerIn * maxSteer - this.steer) * Math.min(1, dt * 7);
    this.yaw = wrap(this.yaw + this.speed * Math.tan(this.steer) / WB * dt);
    this.move(dt);
    // the rider: on the saddle, the eyes over the handlebars, looking where the mouse looks
    const dYaw = wrap(this.yaw - (this.seatYaw ?? this.yaw));
    this.seatYaw = this.yaw;
    P.yaw += dYaw;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const eye = this.pos.y + 1.66 + Math.abs(Math.sin(this.spin * 0.5)) * 0.01 * Math.min(1, Math.abs(this.speed));
    P.pos.set(this.pos.x - fx * 0.12, eye - P.eye, this.pos.z - fz * 0.12);
    P.eyeY = eye;
    P.vel.set(fx * this.speed, 0, fz * this.speed);
    this.pose(dt);
  }

  move(dt) {
    const col = this.cell.col, fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const nx = this.pos.x + fx * this.speed * dt, nz = this.pos.z + fz * this.speed * dt;
    const p = { x: nx, y: this.pos.y, z: nz };
    col.resolve(p, 0.32, 1.6, 0.4);
    const fp = { x: p.x + fx * 0.55, y: this.pos.y, z: p.z + fz * 0.55 };
    col.resolve(fp, 0.22, 1.2, 0.4);
    const push = Math.hypot(p.x - nx, p.z - nz) + Math.hypot(fp.x - (p.x + fx * 0.55), fp.z - (p.z + fz * 0.55));
    if (push > 0.02) {
      // into something: stop (bounce a little, if fast)
      if (Math.abs(this.speed) > 3.5) { G.audio?.play('thud'); G.player.shake = Math.max(G.player.shake, 0.25); }
      this.speed *= -0.15;
      p.x = this.pos.x; p.z = this.pos.z;
    }
    // the edge of the world (the same as on foot)
    if (this.cell.exterior) {
      const bd = boundaryDist(p.x, p.z);
      if (bd > -16 && !onSusShelf(p.x, p.z) && !inTunnelCut(p.x, p.z) && !onIugaPlateau(p.x, p.z)) { p.x = this.pos.x; p.z = this.pos.z; this.speed = 0; }
    }
    // the ground under both wheels: too steep up, and it will not go
    const gF = this.groundAt(p.x + fx * AF, p.z + fz * AF), gR = this.groundAt(p.x + fx * AR, p.z + fz * AR);
    const g = this.groundAt(p.x, p.z);
    if (g > this.pos.y + 0.45 || (gF - gR) / WB > 0.75) { this.speed = Math.min(this.speed, 0) * 0.3; return; }
    this.pos.x = p.x; this.pos.z = p.z;
    this.pos.y += (g - this.pos.y) * Math.min(1, dt * 14);
    this.pitch += (Math.atan2(gF - gR, WB) - this.pitch) * Math.min(1, dt * 10);
    // ticks of the freewheel, when coasting
    this.spin += this.speed * dt / R;
  }

  pose(dt) {
    const g = this.group;
    this.lean += (-this.steer * Math.min(1, Math.abs(this.speed) / 4) * 0.6 - this.lean) * Math.min(1, dt * 5);
    g.position.set(this.pos.x, this.pos.y, this.pos.z);
    g.rotation.set(-this.pitch, this.yaw, this.lean);
    for (const w of this.wheels) w.rotation.x = this.spin;
  }

  update() {
    if (this.flagsRef !== G.flags && !this.ridden) this.load();      // a game loaded
    if (this.ridden && G.player.mount !== this) { this.ridden = false; this.lieDown(); this.save(); }
    this.group.visible = G.cells.current === this.cell;
  }
}

// ---------------------------------------------------------------- spawning
export function spawnBikes(W, cell) {
  const list = [];
  for (const def of BIKES) {
    let at = { x: def.x, z: def.z, yaw: def.yaw };
    if (def.sus) { if (!W.vioricaBike) continue; at = W.vioricaBike; }
    list.push(new Bike(def, cell, at));
  }
  G.bikes = list;
  events.on('player:died', () => { for (const b of list) if (b.ridden) b.unmount(); });
  return list;
}
export function updateBikes(dt) { for (const b of G.bikes || []) b.update(dt); }
