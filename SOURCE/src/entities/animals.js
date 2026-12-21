// The animals of Borcanu de Jos: chickens with places to be, dogs with opinions,
// and Fulger, son of Fulger, pulling Ionel's cart up and down the main road.
import * as THREE from 'three';
import { G } from '../game.js';
import { buildPropGroup } from '../world/propgroup.js';
import { cart as cartProp } from '../world/props.js';
import { addActivator } from '../systems/interaction.js';
import { RNG } from '../engine/rng.js';
import { crowd } from './crowd.js';

const MATS = new Map();
const mat = (c) => { if (!MATS.has(c)) MATS.set(c, new THREE.MeshLambertMaterial({ color: c })); return MATS.get(c); };
function box(w, h, d, c, x, y, z, parent) { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(c)); m.position.set(x, y, z); m.castShadow = true; parent.add(m); return m; }

// ---------------------------------------------------------------- chickens
export function chickenModel(color) {
  const root = new THREE.Group();
  const body = new THREE.Group(); root.add(body);
  box(0.2, 0.2, 0.28, color, 0, 0.26, 0, body);
  box(0.12, 0.13, 0.12, color, 0, 0.42, 0.14, body);
  box(0.03, 0.05, 0.06, 0xc82a1a, 0, 0.51, 0.15, body);
  box(0.04, 0.03, 0.06, 0xe0a020, 0, 0.42, 0.23, body);
  box(0.16, 0.14, 0.05, color, 0, 0.34, -0.16, body).rotation.x = -0.5;
  const legs = [];
  for (const s of [-1, 1]) { const g = new THREE.Group(); g.position.set(s * 0.05, 0.16, 0); body.add(g); box(0.02, 0.16, 0.02, 0xe0a020, 0, -0.08, 0, g); legs.push(g); }
  return { root, body, legs };
}

class Chicken {
  constructor(x, z, rng) {
    this.home = new THREE.Vector3(x, 0, z);
    this.pos = this.home.clone();
    this.m = chickenModel(rng.pick([0xf2eee4, 0xc88a4a, 0x8a5a3a, 0xf2eee4, 0x3a3a3a]));
    this.yaw = rng.next() * 6;
    this.t = rng.next() * 5;
    this.target = null;
    this.speed = 0;
    this.peck = 0;
  }
  update(dt, cell) {
    const P = G.player;
    const d = Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
    this.t -= dt;
    let tx = 0, tz = 0, sp = 0;
    if (d < 2.6 && cell === G.cells.current) {
      tx = this.pos.x - P.pos.x; tz = this.pos.z - P.pos.z; sp = 3.2;
      if (Math.random() < dt * 2) G.audio?.play('cluck');
    } else {
      if (this.t <= 0) {
        this.t = 1.5 + Math.random() * 4;
        this.target = Math.random() < 0.6 ? new THREE.Vector3(this.home.x + (Math.random() - 0.5) * 7, 0, this.home.z + (Math.random() - 0.5) * 7) : null;
        this.peck = this.target ? 0 : 1.5;
        if (Math.random() < 0.15 && d < 15) G.audio?.play('cluck');
      }
      if (this.target) { tx = this.target.x - this.pos.x; tz = this.target.z - this.pos.z; if (Math.hypot(tx, tz) < 0.2) this.target = null; else sp = 0.9; }
    }
    if (sp > 0) {
      const l = Math.hypot(tx, tz) || 1;
      const nx = this.pos.x + tx / l * sp * dt, nz = this.pos.z + tz / l * sp * dt;
      if (Math.hypot(nx - this.home.x, nz - this.home.z) < 7 && !cell.col.segmentBlocked(this.pos.x, this.pos.z, nx, nz, this.pos.y + 0.2, 0.2)) { this.pos.x = nx; this.pos.z = nz; }
      else this.target = null;
      let dy = Math.atan2(tx, tz) - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      this.yaw += dy * Math.min(1, dt * 10);
    }
    this.pos.y = cell.col.groundAt(this.pos.x, this.pos.z, 0.1, this.pos.y + 0.3, 0.5);
    const near = Math.abs(G.camera.position.x - this.pos.x) < 60 && Math.abs(G.camera.position.z - this.pos.z) < 60;
    this.m.root.visible = near;
    if (!near) return;
    this.m.root.position.copy(this.pos);
    this.m.root.rotation.y = this.yaw;
    const ph = G.time * 16;
    this.m.legs[0].rotation.x = sp ? Math.sin(ph) * 0.6 : 0;
    this.m.legs[1].rotation.x = sp ? -Math.sin(ph) * 0.6 : 0;
    this.m.body.rotation.x = this.peck > 0 && Math.sin(G.time * 9) > 0.3 ? 0.5 : 0;
    if (this.peck > 0) this.peck -= dt;
  }
}

// ---------------------------------------------------------------- dogs
export function dogModel(color) {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 0.35; root.add(body);
  box(0.26, 0.26, 0.6, color, 0, 0, 0, body);
  const head = new THREE.Group(); head.position.set(0, 0.16, 0.34); body.add(head);
  box(0.2, 0.2, 0.2, color, 0, 0, 0, head);
  box(0.1, 0.09, 0.14, 0x2a2018, 0, -0.04, 0.14, head);
  for (const s of [-1, 1]) box(0.05, 0.1, 0.04, 0x2a2018, s * 0.08, 0.12, -0.02, head);
  const tail = box(0.05, 0.05, 0.25, color, 0, 0.1, -0.38, body); tail.rotation.x = 0.8;
  for (const [x, z] of [[-0.09, 0.2], [0.09, 0.2], [-0.09, -0.2], [0.09, -0.2]]) box(0.07, 0.3, 0.07, color, x, -0.27, z, body);
  return { root, body, head, tail };
}

class Dog {
  constructor(x, z, yaw, color) {
    this.pos = new THREE.Vector3(x, 0, z);
    this.yaw = yaw;
    this.m = dogModel(color);
    this.barkT = 0;
    this.barking = 0;
  }
  update(dt, cell) {
    const P = G.player;
    const d = cell === G.cells.current ? Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) : 999;
    this.barkT -= dt;
    if (d < 9 && this.barkT <= 0) {
      this.barkT = 0.6 + Math.random() * 1.2;
      this.barking = 0.4;
      G.audio?.play('bark');
      if (Math.random() < 0.15) G.ui?.subtitle('Câine', ['Ham! Ham!', 'HAM.', 'Ham ham ham ham.', 'Grrr… ham.'][Math.floor(Math.random() * 4)], 1.2);
    }
    if (this.barking > 0) this.barking -= dt;
    this.pos.y = cell.col.groundAt(this.pos.x, this.pos.z, 0.2, this.pos.y + 0.5, 0.5);
    this.m.root.position.copy(this.pos);
    let want = this.yaw;
    if (d < 12) want = Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
    this.m.root.rotation.y += (want - this.m.root.rotation.y) * Math.min(1, dt * 4);
    this.m.head.rotation.x = this.barking > 0 ? -0.3 : 0;
    this.m.body.position.y = 0.35 + (this.barking > 0 ? Math.abs(Math.sin(G.time * 20)) * 0.05 : 0);
    this.m.tail.rotation.y = Math.sin(G.time * (d < 12 ? 16 : 4)) * 0.6;
  }
}

// ---------------------------------------------------------------- Fulger and the cart
export function horseModel() {
  const root = new THREE.Group();
  const body = new THREE.Group(); body.position.y = 1.15; root.add(body);
  const c = 0x6a4428, dark = 0x3a2416;
  box(0.55, 0.62, 1.55, c, 0, 0, 0, body);
  const neck = new THREE.Group(); neck.position.set(0, 0.25, 0.7); neck.rotation.x = -0.6; body.add(neck);
  box(0.3, 0.75, 0.32, c, 0, 0.35, 0, neck);
  box(0.06, 0.6, 0.2, dark, 0, 0.42, -0.18, neck);                     // mane
  const head = new THREE.Group(); head.position.set(0, 0.72, 0.08); neck.add(head);
  box(0.26, 0.26, 0.55, c, 0, 0, 0.18, head);
  box(0.2, 0.18, 0.2, dark, 0, -0.06, 0.42, head);
  for (const s of [-1, 1]) box(0.06, 0.14, 0.05, c, s * 0.09, 0.18, -0.02, head);
  const tail = box(0.1, 0.55, 0.1, dark, 0, -0.05, -0.85, body); tail.rotation.x = 0.35;
  const legs = [];
  for (const [x, z] of [[-0.18, 0.6], [0.18, 0.6], [-0.18, -0.6], [0.18, -0.6]]) {
    const g = new THREE.Group(); g.position.set(x, -0.25, z); body.add(g);
    box(0.13, 0.9, 0.13, c, 0, -0.45, 0, g);
    box(0.15, 0.08, 0.16, 0x1a1a1a, 0, -0.9, 0.01, g);
    legs.push(g);
  }
  // harness, held together by Costel's tape (or not, if you took it)
  box(0.62, 0.08, 0.12, 0x2a2018, 0, 0.1, 0.45, body);
  return { root, body, neck, head, legs, tail };
}

class FulgerCart {
  constructor(cell) {
    this.cell = cell;
    this.path = [[2.1, 98], [2.1, 46]];
    this.off = 0;           // how far Ionel has pulled over for the Rodac Trac
    this.i = 1;
    this.pos = new THREE.Vector3(2.1, 0, 66);
    this.yaw = Math.PI;
    this.wait = 0;
    this.group = new THREE.Group();
    this.cartG = buildPropGroup((W) => cartProp(W, { hay: true, col: false }));
    this.group.add(this.cartG);
    this.horse = horseModel();
    this.horse.root.position.set(0, 0, 3.2);
    this.group.add(this.horse.root);
    cell.group.add(this.group);
    this.cols = [0, 1, 2].map(() => cell.col.addDynamicCircle(0, 0, 0.75, 0, 2.2, 'cart'));
    this.t = 0;
    const self = this;
    this.pet = addActivator(cell, {
      pos: new THREE.Vector3(), radius: 0.6, verb: 'Mângâie-l pe Fulger', sub: 'Fulger, son of Fulger',
      onUse: () => {
        G.ui.notify(['Fulger accepts. Fulger has accepted worse.', 'Fulger snorts. It might be affection. It might be an opinion about your shoes.', 'Fulger leans into your hand. For a moment, Fulger is fast.'][Math.floor(Math.random() * 3)]);
        G.player.stamina = G.player.maxStamina;
        G.npcById('ionel')?.say('He likes you! He likes nobody. Except the mayor\'s car, which he bit.', { force: true });
        self.wait = Math.max(self.wait, 3);
      },
    });
  }
  update(dt) {
    const cell = this.cell;
    const ionel = G.npcById('ionel');
    const P = G.player;
    // stop for conversations, for people in the way, and at each end of the road
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const hx = this.pos.x + fx * 3.6, hz = this.pos.z + fz * 3.6;
    const blocked = cell === G.cells.current && (Math.hypot(P.pos.x - hx, P.pos.z - hz) < 2.6
      || !!crowd.ahead(hx + this.off - fx * 1.2, hz - fz * 1.2, fx, fz, 3.2, 0.95, [this, ionel], ['npc', 'goose', 'enemy', 'trike', 'taxi']));
    let moving = false;
    // Ionel away (Sunday morning, at church): Fulger waits on the verge, as he was told
    const onCart = !!(ionel && ionel.cell === cell && !ionel.hidden && ionel.slot?.cart);
    if (this.wait > 0) this.wait -= dt;
    else if (onCart && !(ionel && ionel.talking) && !blocked && G.mode === 'play') {
      const [tx, tz] = this.path[this.i];
      const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
      if (d < 0.3) { this.i = (this.i + 1) % this.path.length; this.wait = 12; }
      else {
        const sp = 1.35;
        this.pos.x += dx / d * Math.min(d, sp * dt);
        this.pos.z += dz / d * Math.min(d, sp * dt);
        let dy = Math.atan2(dx, dz) - this.yaw; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
        this.yaw += dy * Math.min(1, dt * 0.8);
        moving = true;
      }
    }
    // the Rodac Trac is coming: pull over onto the verge, Fulger, and let the methane pass
    const realBus = !!G.bus?.near(this.pos.x, this.pos.z + fz * 1.6, 42);
    // and for the cars with the lights on top (systems/services.js), which do not wait for horses
    const siren = Object.values(G.services?.cars || {}).some((c) => c.state === 'driving' && c.near(this.pos.x, this.pos.z, 34));
    // (and Turbo, at night, who waits for nobody: systems/night.js)
    const turbo = G.services?.cars?.turbo?.state === 'external' && G.services.cars.turbo.near(this.pos.x, this.pos.z, 90);
    const busNear = realBus || siren || turbo || (G.taxi?.state === 'driving' && G.taxi.near(this.pos.x, this.pos.z, 26));
    if (busNear && !this.pulled) { this.pulled = true; if (cell === G.cells.current && Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) < 25) ionel?.say((realBus ? ['Pull over, Fulger! The Rodac Trac is coming!', 'Ilie! Slowly, you will scare the horse!'] : turbo ? ['Pull over, Fulger! It is Turbo!', 'Iancuț! Slow down, you animal! …Not you, Fulger.'] : siren ? ['Pull over, Fulger! Flashing lights!', 'Whoa, Fulger, whoa! Let it pass, it has a siren!'] : ['Pull over, Fulger! Taxi Caxi is coming!', 'Mache, do not honk at the horse! He is a family horse!'])[Math.floor(Math.random() * 2)], { force: true }); }
    if (!busNear) this.pulled = false;
    const prevOff = this.off;
    this.off += ((busNear || !onCart ? 2.3 : 0) - this.off) * Math.min(1, dt * 1.1);
    const ox = this.off;
    this.pos.y = G.terrain.getHeight(this.pos.x + ox, this.pos.z);
    this.group.position.set(this.pos.x + ox, this.pos.y, this.pos.z);
    this.group.rotation.y = this.yaw + Math.max(-0.35, Math.min(0.35, (this.off - prevOff) / Math.max(dt, 1e-3) * fz * 0.25));
    // walk cycle
    this.t += dt * (moving ? 1 : 0);
    const ph = this.t * 5.5;
    this.horse.legs.forEach((l, i) => { l.rotation.x = moving ? Math.sin(ph + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4 : 0; });
    this.horse.neck.rotation.x = -0.6 + (moving ? Math.sin(ph * 2) * 0.05 : Math.sin(G.time * 0.6) * 0.15 + 0.2);
    this.horse.tail.rotation.z = Math.sin(G.time * 2) * 0.25;
    // colliders: cart, middle, horse
    [[0, 0], [0, 1.7], [0, 3.3]].forEach(([, off], k) => cell.col.moveDynamic(this.cols[k], this.pos.x + ox + fx * off, this.pos.z + fz * off, this.pos.y));
    this.pet.pos.set(hx + ox, this.pos.y + 1.7, hz);
    // Ionel rides on the front of the cart
    if (onCart) {
      ionel.pos.set(this.pos.x + ox + fx * 1.05, this.pos.y + 0.45, this.pos.z + fz * 1.05);
      ionel.yaw = ionel.talking ? ionel.yaw : this.yaw;
      ionel.baseYaw = this.yaw;
      ionel.st.pose = 'sit';
      ionel.syncTransform();
    }
  }
}

// ---------------------------------------------------------------- setup
export const animals = { chickens: [], dogs: [], cart: null };

export function spawnAnimals(W, cell) {
  const rng = new RNG(808);
  const houseDoors = W.doors.filter((d) => d.lot && !['tavern', 'shop', 'primarie', 'bloc', 'camin', 'church', 'grotto', 'cave', 'factoryHall', 'monArchive', 'monRefectory', 'police', 'school', 'bank'].includes(d.lot) && Math.abs(d.pos.x) < 140 && Math.abs(d.pos.z) < 140);
  for (let i = 0; i < houseDoors.length; i++) {
    const d = houseDoors[i];
    if (i % 2 === 0) {
      // chickens in front of every other house
      const n = 2 + (i % 3);
      for (let k = 0; k < n; k++) {
        const ch = new Chicken(d.spawn.x + rng.range(-3, 3), d.spawn.z + rng.range(-3, 3), rng);
        cell.group.add(ch.m.root);
        animals.chickens.push(ch);
      }
    } else if (i % 4 === 1) {
      const dg = new Dog(d.spawn.x + rng.range(-2.5, 2.5), d.spawn.z + rng.range(-1.5, 1.5), rng.next() * 6, rng.pick([0x8a6a4a, 0x3a3a3a, 0xc8a878, 0x6a4a2a]));
      cell.group.add(dg.m.root);
      animals.dogs.push(dg);
    }
  }
  animals.cart = new FulgerCart(cell);
  const ionel = G.npcById?.('ionel');
  if (ionel) ionel.def.noTurn = true;
}

export function updateAnimals(dt, cell) {
  if (G.cells.current !== cell) { if (animals.cart && G.mode === 'play') animals.cart.update(dt); return; }
  for (const c of animals.chickens) c.update(dt, cell);
  for (const d of animals.dogs) d.update(dt, cell);
  animals.cart?.update(dt);
}
