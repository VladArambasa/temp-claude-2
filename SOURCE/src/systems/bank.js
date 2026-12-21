// Bank-Cor: loans for at most seven days, contracts sung in three voices, and
// the two men who come when you do not pay — Relu Pietricelu and Feri
// Sămădăul, of Borcanu de Sus. If they get you, the game starts again from the
// beginning: Bank-Cor does not reschedule. Beat them and they limp home — or, while
// they are at it, telephone the police (22-22-22: Agent-șef Bulă is their cousin), and
// a patrol from town takes them away; either way, with nobody left to collect, the bank
// goes bankrupt (and the choir is free).
import * as THREE from 'three';
import { G, stat, formatLei } from '../game.js';
import { events } from '../engine/events.js';
import { Enemy, TYPES } from '../entities/enemies.js';
import { animateNPC } from '../entities/npcModel.js';
import { NPCS } from '../data/npcs.js';
import { WORLD, SUS } from '../world/layout.js';

export const LOAN_AMOUNTS = [100000, 300000, 1000000];
export const LOAN_TERMS = [{ days: 1, rate: 0.1 }, { days: 3, rate: 0.25 }, { days: 7, rate: 0.5 }];
export const MAX_DAYS = 7;
const DUE_HOUR = 17;          // the bank closes at five, and so does your luck
const LATE_FEE = 0.25;        // Relu and Feri's travel expenses (two Rodac Trac tickets and a bag of seeds)
const TRAVEL_H = 0.5;         // game hours from Borcanu de Sus, standing up on the bus
const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

TYPES.relu = { name: 'Relu Pietricelu', hp: 120, dmg: 10, speed: 4.9, walk: 1.5, aggro: 90, reach: 1.9, cd: 1.8, loot: [], respawnDays: 0, kind: 'collector', human: true };
TYPES.feri = { name: 'Feri Sămădăul', hp: 100, dmg: 8, speed: 5.3, walk: 1.6, aggro: 90, reach: 1.8, cd: 1.5, loot: [], respawnDays: 0, kind: 'collector', human: true };

const LINES = {
  relu: {
    arrive: 'Good day. Bank-Cor, customer relations. You forgot something. The rata.',
    fight: ['Nothing personal! It is the interest!', 'Pietricelu! Small and hard!', 'I stood the whole way down, in the Rodac Trac!', 'You pay, or we pay you a visit!'],
    beaten: 'All right, all right! We understand each other! We are going!',
    paid: 'Thank you. Bank-Cor appreciates clients who pay. Especially afterwards.',
  },
  feri: {
    arrive: 'You are in the notebook. Page seven. In red pen.',
    fight: ['The rata! Plus penalties!', 'The notebook never forgets!', 'Sămădău, from the sămădăi! Do not ask!', 'Interest is charged on bruises too!'],
    beaten: 'I am taking you out of the notebook! Out! Look, I am crossing you out!',
    paid: 'I cross you out of the notebook. With a ruler. Nicely.',
  },
};

function turn(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
}

// ---------------------------------------------------------------- the two men
class Collector extends Enemy {
  constructor(who, bank) {
    const def = NPCS.find((n) => n.id === who);
    super('collector_' + who, who, 'exterior', 0, 0, { lookDef: def.look, name: def.name });
    this.who = who;
    this.bank = bank;
    this.active = false;
    this.phase = 'off';
    this.it = null;
    this.talkT = 0;
    this.leaveT = 0;
    this.detourT = 0;
  }

  // they are not part of the save: the bank puts them back from its flags
  serialize() { return null; }
  load() {}
  reset() {}

  appear(x, z) {
    const cell = G.cells.get('exterior');
    this.cellId = 'exterior';
    this.home.set(x, 0, z);
    Object.assign(this, { hp: this.T.hp, dead: false, aggro: false, stun: 0, cd: 0.8, windup: 0, fleeT: 0, phase: 'arrive', active: true, talkT: 0, detourT: 0, stuckN: 0, lastD: null, progT: 2 });
    this.spawn();
    this.root.visible = true;
    if (this.collider) { this.collider.on = true; this.collider.r = this.who === 'relu' ? 0.4 : 0.37; }
    this.flankT = 0;
    if (!G.enemies.includes(this)) G.enemies.push(this);
    if (!this.it) {
      const self = this;
      this.it = {
        kind: 'npc', pos: new THREE.Vector3(), radius: 0.6, range: 3.2, priority: 0.15, noOcclusion: true,
        cond: () => self.active && (self.phase === 'arrive' || self.phase === 'fight') && !!G.flags.loan,
        prompt: () => ({ verb: 'Plătește Datoria', sub: `${formatLei(self.bank.lateOwed())} · ${self.name}` }),
        activate: () => self.bank.payCollectors(self),
      };
      cell.addInteractable(this.it);
    }
  }

  vanish() {
    this.active = false;
    this.phase = 'off';
    this.aggro = false;
    this.root.parent?.remove(this.root);
    if (this.collider) this.collider.on = false;
    const i = G.enemies.indexOf(this);
    if (i >= 0) G.enemies.splice(i, 1);
    if (this.it) { G.cells.get('exterior')?.removeInteractable(this.it); this.it = null; }
  }

  seen() {
    const P = G.player;
    const dx = this.pos.x - P.pos.x, dz = this.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 70) return false;
    if (d < 12) return true;
    return (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / d > 0.3;
  }

  say(text, dur = 3.2) {
    this.talkT = 5 + Math.random() * 4;
    if (Math.hypot(G.player.pos.x - this.pos.x, G.player.pos.z - this.pos.z) < 30) G.ui?.subtitle(this.name, text, dur);
    G.audio?.mumble(this.who === 'relu' ? 0.78 : 0.95, text, this.pos, 'man');
  }

  hurt(dmg, from) {
    if (!this.active || this.phase === 'beaten' || this.phase === 'leave' || this.phase === 'arrested') return;
    this.hp -= dmg;
    this.stun = Math.max(this.stun, 0.22);
    if (this.phase === 'arrive') this.bank.confront(this);
    G.ui?.setEnemy(this.name, Math.max(0, this.hp / this.T.hp));
    G.audio?.play('hit');
    if (from) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1; this.step(dx / l, dz / l, 1, 0.3); }
    if (this.hp <= this.T.hp * 0.25) this.bank.beaten(this);
  }

  die() { this.hp = 1; }     // nobody dies at Bank-Cor; they only go bankrupt

  // the police from town: hands up, and along behind the policeman to the car
  arrest(by) {
    if (!this.active) return;
    this.phase = 'arrested';
    this.escort = by;
    this.aggro = false; this.windup = 0; this.stun = 0;
    G.ui?.setEnemy(null);
  }
  followEscort(dt) {
    const e = this.escort;
    if (!e) return 0;
    // a step behind him, on his right
    const fx = Math.sin(e.yaw), fz = Math.cos(e.yaw);
    const tx = e.pos.x - fx * 1.0 + fz * 0.5, tz = e.pos.z - fz * 1.0 - fx * 0.5;
    const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
    if (d < 0.25) { this.yaw = turn(this.yaw, Math.atan2(e.pos.x - this.pos.x, e.pos.z - this.pos.z), dt * 5); return 0; }
    const sp = Math.min(2.4, 0.8 + d * 0.9);
    if (d > 9) { this.pos.set(tx, this.cell.col.groundAt(tx, tz, 0.3, this.pos.y + 1, 2), tz); return 0; }
    this.step(dx, dz, sp, dt);
    this.yaw = turn(this.yaw, this.mvYaw ?? this.yaw, dt * 6);
    return sp;
  }

  // one step with a little feeling for obstacles; returns how well it went
  step(tx, tz, speed, dt) {
    const col = this.cell.col;
    const l = Math.hypot(tx, tz) || 1, ux = tx / l, uz = tz / l, st = speed * dt;
    for (const a of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6, 2.3, -2.3]) {
      const c = Math.cos(a), s = Math.sin(a);
      const vx = ux * c - uz * s, vz = ux * s + uz * c;
      const nx = this.pos.x + vx * st, nz = this.pos.z + vz * st;
      const ny = col.groundAt(nx, nz, 0.25, this.pos.y + 0.6, 1.0, this.collider);
      if (ny > this.pos.y - 2 && ny < this.pos.y + 0.7 && ny > WORLD.waterLevel - 0.3 && !col.segmentBlocked(this.pos.x, this.pos.z, nx + vx * 0.35, nz + vz * 0.35, this.pos.y + 0.5, 0.1)) {
        this.pos.set(nx, ny, nz);
        this.mvYaw = Math.atan2(vx, vz);
        return a === 0 ? 1 : 0.6;
      }
    }
    return 0;
  }

  update(dt) {
    if (!this.active || !this.cell || this.cell !== G.cells.current) return;   // inside, you are safe; they wait at the door
    const P = G.player;
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    this.talkT -= dt;
    if (this.stun > 0) { this.stun -= dt; this.anim.walk = 0; this.animate(dt); this.sync(); this._it(); return; }
    if (this.phase === 'arrested') {
      const sp = this.followEscort(dt);
      this.anim.walk = sp;
      this.animate(dt);
      this.sync();
      this._it();
      return;
    }
    let speed = 0, tx = dx, tz = dz, face = true;
    const busy = P.dead || P.mount || G.mode !== 'play';
    if (this.phase === 'leave' || this.phase === 'beaten') {
      tx = -dx; tz = -dz; face = false;
      speed = this.phase === 'beaten' ? 2.1 : this.T.walk * 1.2;
      this.leaveT -= dt;
      if (this.leaveT <= 0 && (d > 30 || !this.seen())) { this.vanish(); this.bank.onGone(this); return; }
    } else if (busy) {
      speed = 0;        // they wait. Waiting is half the job.
    } else if (this.phase === 'arrive') {
      speed = d > 24 ? this.T.speed * 0.85 : this.T.walk * 1.9;
      // the two of them walk up side by side, a step apart: Relu on the left, Feri on the right
      if (d > 0.5) { const side = this.who === 'relu' ? -0.55 : 0.55; tx = dx + (dz / d) * side * Math.min(1, d / 6) * 1.6; tz = dz - (dx / d) * side * Math.min(1, d / 6) * 1.6; }
      if (d < 8.5) this.bank.confront(this);
    } else {
      this.aggro = true;
      this.cd -= dt;
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) {
          if (d < this.T.reach + 0.35 && !P.dead && !P.mount) { this.bank.lastHit = G.time; P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit'); }
          this.cd = this.T.cd;
        }
      } else if (d < this.T.reach) {
        if (this.cd <= 0) { this.windup = 0.42; G.audio?.play('swing'); }
      } else {
        speed = this.T.speed;
        // close in from two sides, Relu on your left and Feri on your right, not one inside the other
        if (d < 7) {
          this.flankT -= dt;
          if (this.flankT <= 0 || this.flankA === undefined) { this.flankT = 2.5; this.flankA = Math.atan2(-dx, -dz) + (this.who === 'relu' ? -0.65 : 0.65); }
          const fx = P.pos.x + Math.sin(this.flankA) * this.T.reach * 0.8, fz = P.pos.z + Math.cos(this.flankA) * this.T.reach * 0.8;
          tx = fx - this.pos.x; tz = fz - this.pos.z;
          if (Math.hypot(tx, tz) < 0.15) { tx = dx; tz = dz; }
        } else this.flankA = undefined;
      }
      if (this.talkT <= 0 && Math.random() < dt * 0.2) { const L = LINES[this.who].fight; this.say(L[Math.floor(Math.random() * L.length)], 2.4); }
    }
    if (speed > 0) {
      // blocked straight ahead: keep going round the obstacle on one side for a while
      if (this.detourT > 0) {
        this.detourT -= dt;
        const a = this.detourSide * 1.25, c = Math.cos(a), s = Math.sin(a);
        const rx = tx * c - tz * s, rz = tx * s + tz * c;
        tx = rx; tz = rz;
      }
      this.step(tx, tz, speed, dt);
      if (!face) this.yaw = turn(this.yaw, this.mvYaw ?? this.yaw, dt * 6);
    }
    // are we getting anywhere? (checked every two seconds while chasing)
    if (this.phase === 'arrive' || this.phase === 'fight') {
      this.progT = (this.progT ?? 2) - dt;
      if (this.progT <= 0) {
        this.progT = 2;
        const gained = (this.lastD ?? d) - d;
        this.lastD = d;
        if (speed > 0 && d > this.T.reach + 1 && gained < 0.8) {
          this.stuckN = (this.stuckN || 0) + 1;
          if (this.stuckN >= 2 && !this.seen()) {
            // out of sight and hopelessly stuck behind something: come round another way
            const p = this.bank.spawnPoint(Math.min(16, Math.max(8, d * 0.6)));
            this.pos.set(p.x, this.cell.col.groundAt(p.x, p.z, 0.3, 200, 400), p.z);
            this.stuckN = 0; this.lastD = null;
          } else { this.detourT = 1.8; this.detourSide = Math.random() < 0.5 ? -1 : 1; }
        } else this.stuckN = 0;
      }
    }
    // a step apart: the two of them circle round you, one on each side, never in a heap
    const mate = this.bank.men.find((m) => m !== this && m.active && m.phase === this.phase);
    if (mate && (this.phase === 'fight' || this.phase === 'arrive') && !busy && this.windup <= 0) {
      const mx = this.pos.x - mate.pos.x, mz = this.pos.z - mate.pos.z, md = Math.hypot(mx, mz);
      if (md < 1.3) {
        const pd = d || 1;
        let ux = -dz / pd, uz = dx / pd;                       // round you, on the circle
        const side = md > 1e-3 ? Math.sign(ux * mx + uz * mz) || 1 : (this.who === 'relu' ? -1 : 1);
        ux *= side; uz *= side;
        if (this.step(ux, uz, 1.8 * (1.3 - md) / 1.3 + 0.4, dt) > 0) speed = Math.max(speed, 0.8);
      }
    }
    if (face) this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 7);
    this.anim.walk = speed;
    this.separate();          // (not inside each other, nor inside you)
    this.animate(dt);
    this.sync();
    this._it();
  }

  _it() { if (this.it) this.it.pos.set(this.pos.x, this.pos.y + 1.2, this.pos.z); }

  animate(dt) {
    this.anim.t += dt;
    const st = this.st;
    st.walk = this.anim.walk > 0 ? this.anim.walk * (this.phase === 'beaten' ? 0.35 : 0.6) : 0;
    st.pose = this.phase === 'fight' ? 'stand' : this.phase === 'arrive' ? 'hips' : this.phase === 'arrested' ? 'handsUp' : 'stand';
    animateNPC(this.npcModel, st, dt);
    if (this.windup > 0) { const arm = this.npcModel.arms[1]; arm.pivot.rotation.x = -2.4 + (0.42 - this.windup) * 6; }
    if (this.phase === 'beaten') { this.npcModel.torso.rotation.x = 0.35; this.npcModel.headG.rotation.x = 0.3; }
  }
}

// ---------------------------------------------------------------- the bank
export class Bank {
  constructor() {
    this.relu = new Collector('relu', this);
    this.feri = new Collector('feri', this);
    this.spawned = false;
    this.lastHit = -99;
    this._t = 0;
    this.confronted = false;
  }

  get loan() { return G.flags.loan || null; }
  get men() { return [this.relu, this.feri]; }
  isOpen() { return !G.flags.bankBankrupt; }

  // ------------------------------------------------------------ the contract
  terms(amount, days) {
    const t = LOAN_TERMS.find((x) => x.days === days);
    if (!t) return null;
    return { amount, days, rate: t.rate, owed: Math.round((amount * (1 + t.rate)) / 1000) * 1000, due: (G.clock.day + days) * 24 + DUE_HOUR };
  }

  dueText(abs) {
    const day = Math.floor(abs / 24), h = abs - day * 24;
    const H = Math.floor(h), M = Math.round((h - H) * 60);
    return `${DAYS[day % 7]} (ziua ${day}), ${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`;
  }

  hoursLeft() { const L = this.loan; return L ? L.due - G.clock.abs() : 0; }
  owedNow() { const L = this.loan; return L ? (L.dispatched ? this.lateOwed() : L.owed) : 0; }
  lateOwed() { const L = this.loan; return L ? Math.round((L.owed * (1 + LATE_FEE)) / 1000) * 1000 : 0; }

  take(amount, days) {
    if (this.loan || G.flags.bankBankrupt || days > MAX_DAYS) return false;
    const t = this.terms(amount, days);
    if (!t) return false;
    G.flags.loan = { amount, owed: t.owed, days, rate: t.rate, taken: G.clock.abs(), due: t.due, warned: 0 };
    G.inventory.addMoney(amount);
    if (G.quests.state.bankLoan?.done) delete G.quests.state.bankLoan;
    G.quests.start('bankLoan');
    stat('loans');
    events.emit('bank:loan', { amount, days });
    return true;
  }

  repay() {
    const L = this.loan;
    if (!L) return false;
    const late = !!L.dispatched;
    const sum = late ? this.lateOwed() : L.owed;
    if (G.money < sum) return false;
    G.inventory.addMoney(-sum);
    G.flags.loan = null;
    if (late) this.recall();
    G.quests.complete('bankLoan');
    if (!late) G.achieve?.('loanRepaid');
    stat('loansRepaid');
    return true;
  }

  // paying on the spot, to the men themselves
  payCollectors(c) {
    const sum = this.lateOwed();
    if (G.money < sum) {
      this.feri.say(`You still owe ${formatLei(sum - G.money)}. The notebook does not do discounts.`, 3.5);
      return;
    }
    G.inventory.addMoney(-sum);
    G.flags.loan = null;
    this.recall();
    c.say(LINES[c.who].paid, 3.5);
    const o = c === this.relu ? this.feri : this.relu;
    if (o.active) setTimeout(() => o.say(LINES[o.who].paid, 3.5), 2600);
    G.quests.complete('bankLoan');
    G.achieve?.('paidCollectors');
  }

  recall() {
    for (const c of this.men) if (c.active && c.phase !== 'beaten') { c.phase = 'leave'; c.leaveT = 2.5; c.aggro = false; c.windup = 0; }
    if (!this.men.some((c) => c.active)) { G.flags.collectorsOut = false; this.spawned = false; }
  }

  // ------------------------------------------------------------ the men
  confront(c) {
    for (const m of this.men) if (m.active && m.phase === 'arrive' && (m === c || Math.hypot(m.pos.x - G.player.pos.x, m.pos.z - G.player.pos.z) < 30)) { m.phase = 'fight'; m.aggro = true; }
    if (this.confronted) return;
    this.confronted = true;
    this.relu.say(LINES.relu.arrive, 3.6);
    setTimeout(() => { if (this.feri.active && this.feri.phase === 'fight') this.feri.say(LINES.feri.arrive, 3.2); }, 3700);
    G.ui?.notify(`Relu Pietricelu and Feri Sămădăul have come for the debt: <span class="hl">${formatLei(this.lateOwed())}</span>. Pay them (talk to them) or fight. If they win, everything starts again from the beginning.`, 'bad');
  }

  beaten(c) {
    c.phase = 'beaten';
    c.aggro = false;
    c.windup = 0;
    c.leaveT = 4;
    c.hp = Math.max(1, c.hp);
    G.flags[c.who + 'Beaten'] = true;
    c.say(LINES[c.who].beaten, 3.2);
    G.ui?.setEnemy(null);
    if (G.flags.reluBeaten && G.flags.feriBeaten) setTimeout(() => this.bankrupt(), 2500);
  }

  // both of them taken away by the patrol from town
  arrested() {
    G.flags.collectorsOut = false;
    this.spawned = false;
    this.confronted = false;
    G.flags.collectorsArrested = G.clock.abs();
    G.achieve?.('arrested');
    setTimeout(() => this.bankrupt('police'), 2500);
  }

  bankrupt(how = 'beaten') {
    if (G.flags.bankBankrupt) return;
    G.flags.bankBankrupt = true;
    G.flags.loan = null;
    const s = G.quests.state.bankLoan;
    if (s && !s.done) { s.done = true; s.stage = 100; s.order = Date.now(); G.quests.tracked = G.quests.mostRecentActive(); }
    G.ui?.notify(how === 'police'
      ? 'Relu Pietricelu and Feri Sămădăul spend the night at the county police, for «recovering debts with the hands». With nobody left to collect from anybody, Bank-Cor declares bankruptcy before the evening. Your debt went down with it.'
      : 'Relu Pietricelu and Feri Sămădăul limp back to Borcanu de Sus. With nobody left to collect from anybody, Bank-Cor declares bankruptcy before the evening. Your debt went down with it.', 'skill');
    G.ui?.questBanner('BANK-COR', 'A DAT FALIMENT', ['The debt is gone, and so is the bank', 'Relu and Feri have retired', 'The choir is free']);
    G.achieve?.('bankrupt');
    stat('banksRuined');
    events.emit('bank:bankrupt', {});
    setTimeout(() => G.game?.autoSave?.('bankrupt', true), 4000);
  }

  onGone() {
    if (this.men.some((c) => c.active)) return;
    this.spawned = false;
    this.confronted = false;
    G.flags.collectorsOut = false;
  }

  // somewhere behind the player, on open ground, preferably with a clear way to them
  spawnPoint(dist, avoid = null) {
    const P = G.player, col = G.cells.get('exterior').col;
    for (let pass = 0; pass < 2; pass++) {
      for (let k = 0; k < 36; k++) {
        const a = P.yaw + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2;
        const r = dist * (k < 18 ? 1 : 0.7);
        const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r;
        const y = col.baseGround(x, z);
        if (y < WORLD.waterLevel + 0.4 || Math.abs(y - P.pos.y) > 7) continue;
        let blocked = false;
        for (const [ox, oz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) if (col.pointBlocked(x + ox, z + oz, y + 1)) blocked = true;
        if (blocked || (avoid && Math.hypot(x - avoid.x, z - avoid.z) < 1.6)) continue;
        if (pass === 0 && col.segmentBlocked(x, z, P.pos.x, P.pos.z, Math.max(y, P.pos.y) + 0.6, 0.15)) continue;
        return { x, z };
      }
    }
    return { x: P.pos.x + Math.sin(P.yaw) * 5, z: P.pos.z + Math.cos(P.yaw) * 5 };
  }

  spawnBoth() {
    const P = G.player;
    const nearSus = Math.hypot(P.pos.x - SUS.x, P.pos.z - SUS.z) < 170;
    let prev = null;
    for (const c of this.men) {
      if (G.flags[c.who + 'Beaten']) continue;
      const npc = G.npcById?.(c.who);
      if (nearSus && npc && !npc.hidden && npc.cell === G.cells.current) {
        // they get up from the bench and come
        c.appear(npc.pos.x, npc.pos.z);
      } else {
        const p = this.spawnPoint(34 + (prev ? 2 : 0), prev);
        prev = p;
        c.appear(p.x, p.z);
      }
      if (npc) npc.applySlot(npc.slotFor(G.clock.hours), true);    // (the bench is empty now)
    }
    this.spawned = true;
  }

  dispatch() {
    const L = this.loan;
    L.dispatched = G.clock.abs();
    G.flags.collectorsOut = true;
    G.flags.reluBeaten = false;          // a new file, two fresh men
    G.flags.feriBeaten = false;
    G.ui?.notify(`<span class="hl">Bank-Cor</span>: ♪ the deadline has passed ♪. Your file is now with Relu Pietricelu and Feri Sămădăul, who are taking the Rodac Trac down. They will find you. You still owe ${formatLei(this.lateOwed())}, late fee included.`, 'bad');
    G.quests.setStage('bankLoan', 20);
    G.audio?.play('bell');
  }

  killedPlayer() { return this.men.some((c) => c.active && (c.phase === 'fight' || c.phase === 'arrive')) && G.time - this.lastHit < 8; }

  update(dt) {
    this._t -= dt;
    if (this._t <= 0) {
      this._t = 0.5;
      const L = this.loan;
      if (L && !G.flags.bankBankrupt && !L.dispatched) {
        const left = L.due - G.clock.abs();
        if (left <= 0) this.dispatch();
        else if (left <= 3 && !(L.warned & 2)) {
          L.warned |= 3;
          G.ui?.notify(`Somewhere in Borcanu de Sus, Relu Pietricelu puts on his shoes. <span class="hl">${Math.max(1, Math.round(left))} hours</span> left to repay ${formatLei(L.owed)} at Bank-Cor (closes at 17:00).`, 'bad');
        } else if (left <= 24 && !(L.warned & 1)) {
          L.warned |= 1;
          G.ui?.notify(`A postcard from <span class="hl">Bank-Cor</span>, with notes on it: ♪ Tomorrow at five, tomorrow at five, the rata is due… ♪ You owe ${formatLei(L.owed)}.`);
        }
      }
    }
    if (G.flags.collectorsOut && !this.spawned && G.mode === 'play' && G.cells.current?.exterior && !G.player.mount && !G.player.dead) {
      const L = this.loan;
      if (!L || G.flags.bankBankrupt) { G.flags.collectorsOut = false; return; }
      const P = G.player;
      const nearSus = Math.hypot(P.pos.x - SUS.x, P.pos.z - SUS.z) < 170;
      if (nearSus || G.clock.abs() - (L.dispatched || 0) >= TRAVEL_H) this.spawnBoth();
    }
  }

  // ------------------------------------------------------------ saves
  reset() {
    for (const c of this.men) if (c.active || c.root.parent) c.vanish();
    this.spawned = false;
    this.confronted = false;
    this.lastHit = -99;
  }
  afterLoad() {
    this.reset();
    if (G.flags.collectorsOut && (!G.flags.loan || G.flags.bankBankrupt)) G.flags.collectorsOut = false;
  }
}
