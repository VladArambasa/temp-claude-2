// AURICA, the hooded crow of Moș Iancu: grey and black, clever, and a thief. Until somebody buys
// her (300,000 lei, at the fire of the Ceaunari) she sits on the old man's shoulder. After that
// she follows you about — over your head while you walk, on the ground beside you while you
// stand — and waits outside the doors you go through (she does not do indoors). [G], or the
// crow in the bag: she flies off to the nearest villager (or the nearest roof), pecks at
// something shiny, and brings it back to you: a teaspoon, a thimble, a party badge, a medal,
// now and then a pocket watch or a gold tooth. Sell them where you like. One job an hour.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { ITEMS } from '../data/items.js';

const PI = Math.PI;
// what she brings, and how often (a bottle cap is easy; a gold tooth is a story)
const TRINKETS = [['capacBere', 22], ['insignaPLM', 13], ['insignaPNM', 13], ['degetar', 12], ['lingurita', 12], ['spoon', 7], ['moneda1966', 8], ['cheieVeche', 7], ['inelAlama', 7], ['cercelArgint', 5], ['medalie', 4], ['ceasBuzunar', 2], ['dinteAur', 1.5]];
const COOLDOWN = 1;                    // game hours between two jobs
const FLY = 9.5;                       // m/s: she keeps up with you at a run, and then some
const VICTIM = {
  baba: ['Hoața! The crow took my thimble! Thieving crow!', 'Shoo! SHOO! …It took something. What did it take? My teaspoon!', 'That crow! Twice this week! I will tell your mother!'],
  woman: ['Hey! My earring! Thief! Thief with feathers!', 'Get away! …Where is my ring? CROW!'],
  man: ['Hey! My… what was that? CROW! Come back here!', 'Thieving crow! That was my medal! From 1983!', 'Shoo! …My key. It took my key. Of course it did.'],
};

function crowModel() {
  const root = new THREE.Group();
  const grey = new THREE.MeshLambertMaterial({ color: 0x8e8e92 });
  const black = new THREE.MeshLambertMaterial({ color: 0x18181a });
  const beakM = new THREE.MeshLambertMaterial({ color: 0x222224 });
  const eyeM = new THREE.MeshBasicMaterial({ color: 0x0a0a0a });
  const body = new THREE.Group(); root.add(body);
  const torso = new THREE.Mesh(new THREE.SphereGeometry(0.09, 8, 6), grey); torso.scale.set(0.85, 0.85, 1.55); body.add(torso);
  const chest = new THREE.Mesh(new THREE.SphereGeometry(0.06, 7, 5), black); chest.position.set(0, 0.035, 0.1); chest.scale.set(1, 1, 0.9); body.add(chest);
  const head = new THREE.Group(); head.position.set(0, 0.075, 0.15); body.add(head);
  head.add(new THREE.Mesh(new THREE.SphereGeometry(0.058, 8, 6), black));
  const beak = new THREE.Mesh(new THREE.ConeGeometry(0.02, 0.085, 5), beakM); beak.rotation.x = PI / 2; beak.position.set(0, -0.008, 0.085); head.add(beak);
  for (const s of [-1, 1]) { const e = new THREE.Mesh(new THREE.SphereGeometry(0.011, 5, 4), eyeM); e.position.set(s * 0.042, 0.016, 0.03); head.add(e); }
  const tail = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.014, 0.15), black); tail.position.set(0, 0.0, -0.19); tail.rotation.x = 0.15; body.add(tail);
  const wings = [];
  for (const s of [-1, 1]) {
    const w = new THREE.Group(); w.position.set(s * 0.065, 0.035, 0.015); body.add(w);
    const blade = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.012, 0.15), black); blade.position.set(s * 0.12, 0, -0.02); w.add(blade);
    const tip = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.01, 0.1), black); tip.position.set(s * 0.27, 0, -0.05); w.add(tip);
    w.userData.s = s;
    wings.push(w);
  }
  const legs = [];
  for (const s of [-1, 1]) { const l = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.08, 0.012), beakM); l.position.set(s * 0.03, -0.1, 0.0); body.add(l); legs.push(l); }
  root.traverse((o) => { if (o.isMesh) o.castShadow = true; });
  return { root, body, head, wings, tail, legs };
}

export class Crow {
  constructor(cell) {
    this.cell = cell;
    this.m = crowModel();
    this.root = this.m.root;
    this.root.visible = false;
    cell.group.add(this.root);
    this.pos = new THREE.Vector3(0, -50, 0);
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.state = 'iancu';
    this.t = 0;
    this.stillT = 0;
    this.job = null;
    G.crow = this;
  }
  get owned() { return !!G.inventory?.has('cioara'); }
  ground(x, z) { return G.terrain.getHeight(x, z); }

  // ------------------------------------------------------------ [G]
  send() {
    if (!this.owned) return false;
    if (!G.cells.current?.exterior) { G.ui.notify('Aurica is waiting outside. She does not do indoors.'); return false; }
    if (this.state === 'out' || this.state === 'peck' || this.state === 'back') { G.ui.notify('Aurica is already out on a job.'); return false; }
    const next = G.flags.crowNext || 0, now = G.clock.abs();
    if (now < next) {
      const min = Math.ceil((next - now) * 60 / 30);         // (real minutes: half an hour of the valley is a minute)
      G.ui.notify(`Aurica looks at you, then at the sky. Not yet: one job an hour, she has her dignity. (Again in about ${min} minute${min > 1 ? 's' : ''}.)`);
      G.audio?.play('caw', 0.5);
      return false;
    }
    const tgt = this.pickTarget();
    if (!tgt) { G.ui.notify('Aurica circles once, finds nothing shiny for a long way round, and comes back to sulk.'); return false; }
    this.job = tgt;
    this.state = 'out';
    this.t = 0;
    G.flags.crowNext = now + COOLDOWN;
    G.audio?.play('caw');
    G.ui.notify(tgt.npc ? `Aurica takes off towards ${tgt.npc.def?.name || 'somebody'}, low and quick.` : 'Aurica takes off over the roofs, looking for something that shines.');
    return true;
  }
  // the nearest villager out of doors (not too near: they would see whose crow it is), or a roof
  pickTarget() {
    const P = G.player.pos;
    let best = null, bd = 55;
    for (const n of G.npcs || []) {
      if (n.cell !== G.cells.current || n.hidden || n._aboard || n.slot?.aboard || n.slot?.taxi) continue;
      const d = Math.hypot(n.pos.x - P.x, n.pos.z - P.z);
      if (d < 6 || d > bd) continue;
      bd = d; best = n;
    }
    if (best) return { npc: best, x: best.pos.x, z: best.pos.z };
    let door = null, dd = 70;
    for (const s of Object.values(G.doorSpawns || {})) {
      const d = Math.hypot(s.x - P.x, s.z - P.z);
      if (d < 8 || d > dd) continue;
      dd = d; door = s;
    }
    if (door) return { x: door.x, z: door.z, roof: true };
    return null;
  }
  deliver() {
    let sum = 0;
    for (const [, w] of TRINKETS) sum += w;
    let r = Math.random() * sum, id = TRINKETS[0][0];
    for (const [k, w] of TRINKETS) { r -= w; if (r <= 0) { id = k; break; } }
    G.inventory.add(id, 1, { silent: true });
    G.audio?.play('caw', 0.7);
    G.audio?.play('pickup');
    G.ui.notify(`Aurica drops <span class="hl">${ITEMS[id]?.name || id}</span> into your hand. «Cra!»`);
    stat('crowThefts');
    if ((G.stats.crowThefts || 0) >= 10) G.achieve?.('crowThief');
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    if (!dt) return;
    this.t += dt;
    const P = G.player;
    const out = G.cells.current === this.cell;
    if (!this.owned) {
      // on Moș Iancu's shoulder, until somebody pays
      const ia = G.npcById?.('iancu');
      if (ia && !ia.hidden && ia.cell === this.cell && out && ia.model?.arms) {
        const sh = ia.model.arms[0].pivot.getWorldPosition(new THREE.Vector3());
        this.pos.set(sh.x, sh.y + 0.13, sh.z);
        this.yaw = (ia.yaw ?? 0) + Math.sin(this.t * 0.4) * 0.5;
        this.state = 'iancu';
        this.pose('perched', dt);
        this.root.visible = true;
        this.root.position.copy(this.pos);
        this.root.rotation.set(0, this.yaw, 0);
      } else this.root.visible = false;
      return;
    }
    if (this.state === 'iancu') { this.state = 'follow'; this.vel.set(0, 1.5, 0); G.audio?.play('caw', 0.8); }
    if (!out) {
      // indoors: she waits by the door (where you went in)
      if (this.state === 'out' || this.state === 'peck' || this.state === 'back') { if (this.state !== 'back' && this.job) { this.state = 'back'; } }
      this.root.visible = false;
      return;
    }
    this.root.visible = true;
    // lost? (a bus ride, a night in a bathtub): she finds you
    const dP = Math.hypot(this.pos.x - P.pos.x, this.pos.z - P.pos.z);
    if (dP > 90 && this.state !== 'out' && this.state !== 'peck') {
      const a = P.yaw + Math.random() - 0.5;
      this.pos.set(P.pos.x + Math.sin(a) * 30, this.ground(P.pos.x, P.pos.z) + 14, P.pos.z + Math.cos(a) * 30);
      this.vel.set(0, 0, 0);
      if (this.state === 'perched' || this.state === 'land') this.state = 'follow';
    }
    const moving = Math.hypot(P.vel.x, P.vel.z) > 0.6 || P.mount;
    this.stillT = moving ? 0 : this.stillT + dt;
    switch (this.state) {
      case 'follow': {
        // over your shoulder, a little behind, bobbing
        const a = P.yaw + 0.7;
        const tx = P.pos.x + Math.sin(a) * 2.2, tz = P.pos.z + Math.cos(a) * 2.2;
        this.fly(tx, this.ground(tx, tz) + Math.max(2.4, P.pos.y - this.ground(tx, tz) + 2.4) + Math.sin(this.t * 1.3) * 0.3, tz, dt, FLY);
        if (this.stillT > 2.5 && !P.mount) {
          // land on the ground beside you, where you can see her
          const b = P.yaw - 0.45;
          const lx = P.pos.x - Math.sin(b) * 1.7, lz = P.pos.z - Math.cos(b) * 1.7;
          const col = this.cell.col, gy = col.baseGround(lx, lz);
          if (Math.abs(gy - P.pos.y) < 0.6 && !col.pointBlocked(lx, lz, gy + 0.3)) { this.perch = { x: lx, z: lz, y: gy }; this.state = 'land'; }
        }
        this.pose('fly', dt);
        break;
      }
      case 'land': {
        const p = this.perch;
        const arrived = this.fly(p.x, p.y + 0.1, p.z, dt, 5);
        if (arrived) { this.pos.set(p.x, p.y + 0.1, p.z); this.vel.set(0, 0, 0); this.state = 'perched'; this.hopT = 1; G.audio?.play('flap', 0.4); }
        if (moving) this.state = 'follow';
        this.pose('fly', dt);
        break;
      }
      case 'perched': {
        this.hopT -= dt;
        if (this.hopT <= 0) { this.hopT = 1.5 + Math.random() * 3; this.yaw += (Math.random() - 0.5) * 1.6; this.hop = 0.25; if (Math.random() < 0.15) G.audio?.play('caw', 0.35); }
        if (this.hop > 0) this.hop -= dt;
        if (Math.hypot(this.pos.x - P.pos.x, this.pos.z - P.pos.z) > 3.5 || moving) { this.state = 'follow'; this.vel.set(0, 2.2, 0); G.audio?.play('flap', 0.4); }
        this.pose('perched', dt);
        break;
      }
      case 'out': {
        const j = this.job;
        if (j.npc && !j.npc.hidden && j.npc.cell === this.cell) { j.x = j.npc.pos.x; j.z = j.npc.pos.z; }
        const ty = this.ground(j.x, j.z) + (j.roof ? 5.5 : 2.0);
        const arrived = this.fly(j.x, ty, j.z, dt, FLY * 1.1, 1.2);
        if (arrived || this.t > 25) { this.state = 'peck'; this.t = 0; G.audio?.play('caw', 0.5); }
        this.pose('fly', dt);
        break;
      }
      case 'peck': {
        // round their head, once, twice, and away with it
        const j = this.job;
        if (j.npc && !j.npc.hidden) { j.x = j.npc.pos.x; j.z = j.npc.pos.z; }
        const a = this.t * 4;
        const ty = this.ground(j.x, j.z) + (j.roof ? 5.2 : 2.0);
        this.fly(j.x + Math.sin(a) * 0.9, ty, j.z + Math.cos(a) * 0.9, dt, 6);
        if (this.t > 2.4) {
          if (j.npc && !j.npc.hidden && j.npc.cell === this.cell) {
            const lines = VICTIM[j.npc.kind] || (j.npc.def?.look?.sex === 'f' ? VICTIM.woman : VICTIM.man);
            j.npc.say(lines[Math.floor(Math.random() * lines.length)], { force: true });
            if (j.npc.st) j.npc.st.flinch = 0.8;
          }
          this.state = 'back'; this.t = 0;
        }
        this.pose('fly', dt);
        break;
      }
      case 'back': {
        const arrived = this.fly(P.pos.x, P.pos.y + 1.7, P.pos.z, dt, FLY * 1.1, 1.3);
        if (arrived || (this.t > 30 && dP < 10)) { this.deliver(); this.job = null; this.state = 'follow'; }
        this.pose('fly', dt);
        break;
      }
      default: this.state = 'follow';
    }
    this.root.position.copy(this.pos);
    this.root.rotation.set(0, this.yaw, 0);
  }
  // steer towards a point; returns true once there
  fly(tx, ty, tz, dt, vmax, r = 0.4) {
    const dx = tx - this.pos.x, dy = ty - this.pos.y, dz = tz - this.pos.z;
    const d = Math.hypot(dx, dy, dz);
    if (d < r) return true;
    const want = Math.min(vmax, d * 2.2);
    const k = Math.min(1, dt * 3.2);
    this.vel.x += (dx / d * want - this.vel.x) * k;
    this.vel.y += (dy / d * want - this.vel.y) * k;
    this.vel.z += (dz / d * want - this.vel.z) * k;
    this.pos.addScaledVector(this.vel, dt);
    // never through the ground
    const gy = this.ground(this.pos.x, this.pos.z) + 0.12;
    if (this.pos.y < gy) { this.pos.y = gy; this.vel.y = Math.max(0, this.vel.y); }
    const hv = Math.hypot(this.vel.x, this.vel.z);
    if (hv > 0.3) this.yaw = Math.atan2(this.vel.x, this.vel.z);
    return false;
  }
  pose(kind, dt) {
    const m = this.m;
    if (kind === 'fly') {
      const f = Math.sin(this.t * 19);
      for (const w of m.wings) w.rotation.set(0, 0, w.userData.s * f * 0.8);
      m.body.rotation.x = -Math.max(-0.4, Math.min(0.4, this.vel.y * 0.08));
      m.body.position.y = 0;
      for (const l of m.legs) l.rotation.x = 0.9;
      m.head.rotation.set(0, 0, 0);
    } else {
      // standing: wings folded along the sides, the head turning, a hop now and then
      for (const w of m.wings) w.rotation.set(0, 0.25 * w.userData.s, w.userData.s * -1.35);
      m.body.rotation.x = -0.25;
      m.body.position.y = 0.1 + (this.hop > 0 ? Math.sin((this.hop / 0.25) * PI) * 0.08 : 0);
      for (const l of m.legs) l.rotation.x = 0;
      m.head.rotation.y = Math.sin(this.t * 0.9) * 0.8;
      m.head.rotation.x = Math.sin(this.t * 2.3) > 0.8 ? 0.4 : 0;
    }
    void dt;
  }
}

export { crowModel };
