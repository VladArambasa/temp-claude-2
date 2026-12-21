// A car of the emergency services (the patrol car, the Salvarea, the Pompierii, the
// Jandarmeria): it drives in along the roads Taxi Caxi knows, with its lamps flashing and its
// siren going, stops where it was sent, waits for its crew, and drives off again until nobody
// can see it any more. It is driven like the taxi (the same paths, the same manners with
// geese, people and the Rodac Trac), only nobody pays.
import * as THREE from 'three';
import { G } from '../game.js';
import { buildPropGroup } from '../world/propgroup.js';
import { SERVICE_CARS } from '../world/serviceModels.js';
import { sampleAt, chordBack } from '../world/busRoute.js';
import { animals } from './animals.js';

const NARROW = new Set(['forest', 'bypass', 'legA', 'terrace', 'helix']);
const _v = new THREE.Vector3();
const wrap = (a) => { while (a > Math.PI) a -= Math.PI * 2; while (a < -Math.PI) a += Math.PI * 2; return a; };

export class ServiceCar {
  constructor(kind, cell) {
    this.kind = kind;
    this.D = SERVICE_CARS[kind];
    this.T = this.D.dims;
    this.WB = this.T.axleF - this.T.axleR;
    this.cell = cell;
    this.state = 'off';            // off | driving | parked | leaving
    this.F = new THREE.Vector3();
    this.yaw = 0; this.pitch = 0; this.steer = 0;
    this.R = null; this.s = 0; this.v = 0; this.speed = 0;
    this.lampsOn = false; this.sirenOn = false;
    this.blockT = 0; this.honkT = 0; this.t = 0;
    this.build(cell);
    this.hide();
  }

  // ---------------------------------------------------------------- building
  build(cell) {
    const T = this.T;
    this.group = new THREE.Group();
    this.group.name = 'service-' + this.kind;
    this.group.rotation.order = 'YXZ';
    this.body = buildPropGroup((W) => this.D.body(W));
    this.group.add(this.body);
    this.wheels = [];
    for (const s of [1, -1]) for (const az of [T.axleF, T.axleR]) {
      const hold = new THREE.Group();
      hold.position.set(s * T.track, T.wheelR, az);
      hold.rotation.y = s > 0 ? 0 : Math.PI;
      const w = buildPropGroup((W) => this.D.wheel(W));
      hold.add(w);
      this.group.add(hold);
      this.wheels.push({ w, s });
    }
    // the lamps, each its own: they flash in turn
    this.lamps = this.D.lamps.map(([x, y, z], i) => {
      const m = new THREE.Mesh(new THREE.BoxGeometry(...this.D.lampSize), new THREE.MeshBasicMaterial({ color: this.D.lampOff ?? 0x1a2440 }));
      m.position.set(x, y, z);
      m.userData.i = i;
      this.group.add(m);
      return m;
    });
    cell.group.add(this.group);
    const r = T.W / 2 + 0.04;
    this.cols = [T.front * 0.48, T.back * 0.48].map((z) => ({ z, c: cell.col.addDynamicCircle(0, 0, r, 0, 1.6, 'service') }));
    this.flashL = cell.addLight(new THREE.Vector3(), { color: this.D.flash ?? 0x2a5aff, intensity: 5, distance: 12, on: () => !this.D.noFlash && this.lampsOn && this.lamps.length && this.group.visible && Math.sin(this.t * 13) > 0 });
    this.beam = cell.addLight(new THREE.Vector3(), { color: 0xfff0d0, intensity: 5, distance: 14, on: () => (G.sky?.state.night || 0) > 0.35 && (this.state === 'driving' || this.state === 'leaving' || this.state === 'external') && this.group.visible });
  }

  hide() {
    this.silence();
    this.state = 'off';
    this.group.visible = false;
    this.lampsOn = false; this.sirenOn = false;
    this.R = null; this.v = 0; this.speed = 0;
    for (const c of this.cols) c.c.on = false;
  }

  // set off along path R from s0 (already moving, if it starts out of sight half way along)
  startOn(R, s0 = 0, o = {}) {
    this.R = R;
    this.s = Math.max(0, Math.min(R.length - 1, s0));
    this.v = s0 > 0 ? sampleAt(R, this.s, {}).v * 0.85 : 0;
    this.state = o.leaving ? 'leaving' : 'driving';
    this.lampsOn = o.lamps ?? !o.leaving;
    this.sirenOn = o.siren ?? !o.leaving;
    this.blockT = 0;
    this.leaveT = 0;
    for (const c of this.cols) c.c.on = true;
    this.poseOnPath();
  }

  // standing still somewhere, lamps off, nobody in a hurry (Turbo's Dacia at the camp, by day)
  parkAt(x, z, yaw) {
    this.R = null; this.state = 'parked'; this.v = 0; this.speed = 0; this.lampsOn = false; this.sirenOn = false;
    this.F.set(x, 0, z); this.yaw = yaw;
    for (const c of this.cols) c.c.on = true;
    this.poseStill();
  }
  // driven from outside (Turbo, systems/night.js): front axle at (fx, fz), heading yaw
  driveTo(fx, fz, yaw, speed, dt) {
    this.state = 'external';
    for (const c of this.cols) c.c.on = true;
    this.steer = wrap(yaw - this.yaw);
    this.F.set(fx, 0, fz); this.yaw = yaw; this.speed = speed; this.v = speed;
    for (const wh of this.wheels) wh.w.rotation.x += (speed * dt / this.T.wheelR) * wh.s;
    this.poseStill();
  }

  // ---------------------------------------------------------------- where it is
  poseStill() {
    const T = G.terrain;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const rx = this.F.x - fx * this.WB, rz = this.F.z - fz * this.WB;
    const yF = T.getHeight(this.F.x, this.F.z), yR = T.getHeight(rx, rz);
    this.pitch = Math.atan2(yF - yR, this.WB);
    this.placeBody(this.F.x, yF, rx, yR, rz);
  }
  poseOnPath() {
    const T = G.terrain, R = this.R;
    const f = sampleAt(R, this.s, this._f || (this._f = {}));
    const r = chordBack(R, this.s, this.WB, this._r || (this._r = {}));
    const yF = T.getHeight(f.x, f.z), yR = T.getHeight(r.x, r.z);
    this.F.set(f.x, 0, f.z);
    const yaw = Math.atan2(f.x - r.x, f.z - r.z);
    this.steer = wrap(yaw - this.yaw);
    this.yaw = yaw;
    this.pitch = Math.atan2(yF - yR, this.WB);
    this.placeBody(f.x, yF, r.x, yR, r.z);
  }
  placeBody(fx, fy, rx, ry, rz) {
    const cx = (fx + rx) / 2, cz = (this.F.z + rz) / 2;
    this.group.position.set(cx, (fy + ry) / 2, cz);
    this.group.rotation.set(-this.pitch, this.yaw, 0);
    this.group.updateMatrixWorld(true);
    for (const c of this.cols) { this.group.localToWorld(_v.set(0, 0, c.z)); this.cell.col.moveDynamic(c.c, _v.x, _v.z, _v.y); }
    const L = this.D.lamps[0];
    if (L) this.flashL.pos.copy(this.group.localToWorld(_v.set(0, L[1] + 0.2, L[2])));
    this.beam.pos.copy(this.group.localToWorld(_v.set(0, 0.9, this.T.front + 6)));
  }
  // a point in the car's own frame, in the world
  at(x, y, z, out = new THREE.Vector3()) { return this.group.localToWorld(out.set(x, y, z)); }
  // where somebody gets out: beside the door of seat i (0 the driver, 1 the passenger, 2 3 the back)
  doorSpot(i) {
    const T = this.T, side = i % 2 === 0 ? 1 : -1;
    // the front doors, then (in the patrol car) the back doors, or (in a van) the back of it
    const front = i < 2 || this.D.sedan;
    const x = front ? side * (T.W / 2 + 0.7) : side * 0.5;
    const z = i < 2 ? (T.seatDriver?.z ?? 0) : front ? -0.7 : T.back - 0.75;
    const p = this.at(x, 0, z);
    return { x: p.x, z: p.z };
  }

  near(x, z, r) { return Math.hypot(x - this.F.x, z - this.F.z) < r; }
  seen() {
    if (G.cells.current !== this.cell) return false;
    const P = G.player, dx = this.F.x - P.pos.x, dz = this.F.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 110) return false;
    if (d < 18) return true;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    return (dx * fx + dz * fz) / d > 0.25;
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (this.state === 'off') return;
    this.t += dt;
    if (this.state === 'driving' || this.state === 'leaving') this.drive(dt);
    // the lamps: two by two, in turns
    const ph = Math.floor(this.t * 6) % 2;
    for (const m of this.lamps) m.material.color.setHex(this.lampsOn && (m.userData.i % 2) === ph ? (this.D.lampOn ?? 0x5a8aff) : (this.D.lampOff ?? 0x1a2440));
    // gone, once out of sight on the way out
    if (this.state === 'leaving') {
      this.leaveT += dt;
      const far = !this.near(G.player.pos.x, G.player.pos.z, 90) || G.cells.current !== this.cell;
      if ((!this.seen() && (far || this.s >= this.R.length - 0.5)) || this.leaveT > 150) { this.hide(); this.onGone?.(); return; }
    }
    this.group.visible = G.cells.current === this.cell && this.near(G.camera.position.x, G.camera.position.z, 420);
    this.sound(dt);
  }

  drive(dt) {
    const R = this.R;
    const q = sampleAt(R, this.s, this._q || (this._q = {}));
    const left = R.length - this.s;
    let target = Math.max(q.v, sampleAt(R, Math.min(R.length, this.s + 1), this._q1 || (this._q1 = {})).v);
    if (left > 0.05) target = Math.max(target, Math.min(0.8, Math.sqrt(2 * 3.4 * left)));
    // somebody in the way? (and the Rodac Trac coming the other way, where there is room for one)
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
      // the one they came for, lying on the road: this is where the ambulance stops
      if (ahead.who === 'down' && this.state === 'driving' && this.v < 0.05) { this.v = 0; this.speed = 0; this.state = 'parked'; this.sirenOn = false; this.onArrive?.(); return; }
      if (this.blockT > 1.4 && this.honkT <= 0 && ahead.who !== 'down') { this.honkT = 4; this.horn(); }
      // stuck behind somebody for a long while, out of sight: through
      if (this.blockT > 20 && !this.seen()) { this.s = Math.min(R.length, this.s + 6); this.blockT = 0; }
    } else this.blockT = 0;
    const dv = target - this.v;
    this.v = dv > 0 ? Math.min(target, this.v + 2.6 * dt) : Math.max(target, this.v - 3.4 * dt);
    if (this.v < 0) this.v = 0;
    const ds = this.v * dt;
    this.s = Math.min(R.length, this.s + ds);
    this.speed = this.v;
    for (const wh of this.wheels) wh.w.rotation.x += (ds / this.T.wheelR) * wh.s;
    this.poseOnPath();
    if (this.s >= R.length - 0.02) {
      this.v = 0; this.speed = 0;
      if (this.state === 'driving') { this.state = 'parked'; this.sirenOn = false; this.onArrive?.(); }
    }
  }

  // Who is in the way, how far along the path? (the bus head on, on a single track: 'busHeadOn')
  obstacleAhead(R, s, look) {
    const cand = [];
    const P = G.player;
    if (G.cells.current === this.cell && !P.mount) {
      if (!P.dead) cand.push([P.pos.x, P.pos.z, 0.35, 'player']);
      else if (this.kind === 'ambulance') cand.push([P.pos.x, P.pos.z, 0.9, 'down']);
    }
    for (const n of G.npcs || []) {
      if (n.cell !== this.cell || n.hidden || n.dead || n.slot?.aboard || n.slot?.taxi || n.slot?.cart || n._aboard) continue;
      cand.push([n.pos.x, n.pos.z, 0.35, 'npc']);
    }
    const cart = animals.cart;
    if (cart) { const fx = Math.sin(cart.yaw), fz = Math.cos(cart.yaw), ox = cart.off || 0; for (const k of [0, 1.7, 3.3]) cand.push([cart.pos.x + ox + fx * k, cart.pos.z + fz * k, 0.8, 'cart']); }
    if (G.nuya?.riding) cand.push([G.nuya.pos.x, G.nuya.pos.z, 0.9, 'trike']);
    for (const e of G.enemies || []) if (e.cell === this.cell && !e.dead && e.placed !== false && !e._aboard) cand.push([e.pos.x, e.pos.z, e.isGoose ? 0.3 : 0.5, e.isGoose ? 'goose' : 'enemy']);
    const TX = G.taxi;
    if (TX && TX.cell === this.cell) for (const k of TX.cols || []) if (Number.isFinite(k.c.cx)) cand.push([k.c.cx, k.c.cz, 0.9, 'car']);
    for (const o of Object.values(G.services?.cars || {})) if (o !== this && o.state !== 'off') for (const k of o.cols) cand.push([k.c.cx, k.c.cz, 0.95, 'car']);
    for (const c of G.cars || []) for (const o of c.obstacles()) cand.push(o);      // Costel's Dacia and the others, wherever you left them
    const B = G.bus;
    if (B && B.F && Number.isFinite(B.F.x)) for (const qq of [B.F, B.J, B.Rr]) if (qq && Number.isFinite(qq.x)) cand.push([qq.x, qq.z, 1.3, 'bus']);
    const F = this.F;
    const near = cand.filter(([x, z]) => (x - F.x) ** 2 + (z - F.z) ** 2 < (look + 14) ** 2);
    let best = { d: Infinity, who: null };
    if (!near.length) return best;
    const q = this._qa || (this._qa = {});
    const hw = this.T.W / 2 + 0.05;
    for (let k = 0; k <= look; k += 1) {
      sampleAt(R, s + this.T.front - this.T.axleF + k, q);
      for (const [x, z, r, who] of near) {
        if ((x - q.x) ** 2 + (z - q.z) ** 2 < (hw + r) ** 2) {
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
  // the Rodac Trac, head on, where there is room for one: pull over and let it by (in a blink)
  passBus() {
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
  }

  // ---------------------------------------------------------------- sound
  horn() {
    const A = G.audio;
    if (!A?.ready) return;
    const d = Math.hypot(G.camera.position.x - this.F.x, G.camera.position.z - this.F.z);
    const k = Math.max(0, 1 - d / 80);
    if (k > 0.01) for (const t of [0, 0.25]) A.tone(392, 0.18, { type: 'square', vol: 0.06 * k, a: 0.01, t });
  }
  // the siren (and, without it, the engine): one oscillator each, made the first time it sounds
  sound() {
    const A = G.audio;
    if (!A?.ready) return;
    const ctx = A.ctx;
    if (!this.snd) {
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const o2 = ctx.createOscillator(); o2.type = 'square';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2200; lp.Q.value = 0.8;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(lp); o2.connect(lp); lp.connect(g); g.connect(A.sfxBus);
      const e = ctx.createOscillator(); e.type = 'sawtooth';
      const elp = ctx.createBiquadFilter(); elp.type = 'lowpass'; elp.frequency.value = 400;
      const eg = ctx.createGain(); eg.gain.value = 0;
      e.connect(elp); elp.connect(eg); eg.connect(A.sfxBus);
      o.start(); o2.start(); e.start();
      this.snd = { o, o2, lp, g, e, eg };
    }
    const S = this.snd, now = ctx.currentTime;
    const sirenK = this.D.siren === 'manele' ? 0 : this.D.siren === 'creep' ? 0.6 : 1;
    const cam = G.camera.position;
    const here = G.cells.current === this.cell;
    const d = here ? Math.hypot(cam.x - this.F.x, cam.z - this.F.z) : 9999;
    // the siren: how it goes for each service
    let f = 700;
    const t = this.t;
    switch (this.D.siren) {
      case 'wail': f = 640 + 620 * (0.5 - 0.5 * Math.cos((t / 3.4) * Math.PI * 2)); break;
      case 'yelp': f = 700 + 560 * (0.5 - 0.5 * Math.cos((t / 0.42) * Math.PI * 2)); break;
      case 'hilo': f = Math.floor(t / 0.62) % 2 ? 880 : 660; break;
      case 'fire': f = Math.floor(t / 0.8) % 2 ? 588 : 440; break;
      // the Clinica Roz: a slow wail, low, out of tune, like a music box running down
      case 'creep': f = 300 + 70 * Math.sin(t * 0.9) + 18 * Math.sin(t * 6.1); break;
      case 'manele': f = 0; break;          // (no siren: the music is the siren; systems/night.js)
    }
    S.o.frequency.setTargetAtTime(f, now, 0.02);
    S.o2.frequency.setTargetAtTime(f * 1.005, now, 0.02);
    const k = Math.max(0, 1 - d / 320) ** 1.6;
    S.g.gain.setTargetAtTime(this.sirenOn && here ? k * 0.045 * sirenK : 0, now, 0.12);
    S.lp.frequency.setTargetAtTime(900 + 1800 * k, now, 0.2);
    const ek = Math.max(0, 1 - d / 60) ** 1.5;
    const moving = this.state === 'driving' || this.state === 'leaving' || (this.state === 'external' && this.speed > 0.3);
    // (Turbo's engine screams: the revs go up with the speed, and so does the noise)
    const rev = this.D.siren === 'manele' ? 46 + Math.min(1, this.speed / 30) * 150 : 46 + Math.min(1, this.speed / 14) * 50;
    S.e.frequency.setTargetAtTime(rev, now, 0.2);
    const loud = this.D.siren === 'manele' ? Math.max(0, 1 - d / 140) ** 1.5 * 1.6 : ek;
    S.eg.gain.setTargetAtTime(moving && here ? loud * (0.04 + Math.min(1, this.speed / 10) * 0.03) : 0, now, 0.25);
  }
  silence() { if (this.snd && G.audio?.ctx) { const now = G.audio.ctx.currentTime; this.snd.g.gain.setTargetAtTime(0, now, 0.05); this.snd.eg.gain.setTargetAtTime(0, now, 0.05); } }
}
