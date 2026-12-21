// JARS OF YOUR OWN, THROWN — and the Battle of the Tomatoes on Mădălina Iuga's plateau.
//
// [Q] throws the jar of your own zacuscă you have in hand, [Z] picks another kind. It flies in an
// arc, smashes on whatever it meets, and does what its kind does (data/itemsStory.js throwJar):
// beans knock back, mushrooms keep working, hot ones burn, garlic sends the dead voters back into
// the ground, a tomato one feeds whatever is a tomato. Mărsia's sling throws further and harder.
//
// The battle: Mădălina Iuga on her balcony throwing bulion, her tomatoes in gold chains coming out
// of the glasshouses screaming manele; while any of them stands she laughs behind them. Wearing the
// Pumpkin King's crown (and having sat on his throne), the King's court of peppers and aubergines
// comes through the tunnel behind you and takes on her tomatoes. At half her strength she calls
// the rest of her children. Walk away, or fall, and it all starts again another day.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { Enemy, TYPES, mutantModel } from '../entities/enemies.js';
import { itemMesh } from '../world/itemModels.js';
import { Particles } from '../engine/particles.js';
import { homemadeJars } from './cooking.js';
import { ITEMS } from '../data/items.js';
import { dmgMul } from './saorma.js';
import { ammoHud } from '../ui/storyUI.js';
import { ManeleLoop } from '../audio/manele.js';
import { BALCONY, ARENA, GH_DOORS, CRATE_YARD, GUARDS } from '../world/plateau.js';
import { onIugaPlateau } from '../world/layout.js';
import { placeAll } from '../entities/spawn.js';

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const GRAV = 13;
const F = () => G.flags;
const npc = (id) => G.npcById?.(id);
const pick = (a) => a[Math.floor(Math.random() * a.length)];
function turn(a, b, k) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return a + d * Math.min(1, k);
}

// what her tomatoes scream as they charge: manele, in the valley's English
const MANELE = [
  'My enemies are dying of envy! AAAAH!',
  'Money, money, money — and bulion!',
  'Gold on my neck and bulion in my heart!',
  'Who is the boss of the plateau? IUGA! IUGA!',
  'The haters will boil! THE HATERS WILL BOIL!',
  'Ooo-ooo, my lady of the plateau, ooo!',
  'Golden chain, golden chain, the tomato is the king again!',
  'I am red, I am rich, I am coming for your jars!',
  'Put your hands up for Tanti Mădălina!',
];
const IUGA_THROW = ['Have some bulion, child!', 'Eat! You are too thin!', 'From the plateau, with love!', 'Red! Everything red!', 'Catch!', 'A hundred and five years of practice!'];
const IUGA_SHIELD = ['(She laughs behind her children.) Not while they dance for me!', 'Hit my children first, if you can catch them!', 'Throw at me? Through THEM?'];
const IUGA_HIT = {
  garlic: ['GARLIC! (She spits over the balustrade.) In my house!', 'Garlic… since 1921 nobody has… GARLIC!'],
  beans: ['(She staggers back against the door.) Beans! Like a peasant!', 'Beans! A bean in my balcony!'],
  spores: ['Mushrooms… from the dark… (She coughs, and keeps coughing.)', 'It is growing on me. It is GROWING on me.'],
  fire: ['Hot! HOT! You put the seeds in!', '(Her shawl smokes.) Seeds and all! Barbarian!'],
  holy: ['(She crosses herself, backwards.)', 'Blessed? Who blessed this? BORCAN!'],
  unity: ['(She sways.) Beans AND mushrooms… Tudora… that is Tudora\'s…', 'Ana and Lina… in one jar… (She grips the rail.)'],
  recipe: ['The Recipe… they let you READ it?', '(She sways.) Four hundred years of it, in my face.'],
  classic: ['Hm. Not bad. (She wipes her cheek.) Not bad at all.', 'Homemade. (She tastes her finger.) Too much oil.', 'Oof!'],
};

// ---------------------------------------------------------------- her children
TYPES.iugaTomato = { name: 'Roșia Iugăi', hp: 36, dmg: 6, speed: 4.1, walk: 1.0, aggro: 80, reach: 1.35, cd: 1.05, loot: [['lantAur', 1], ['tomato', 1]], respawnDays: 0, kind: 'tomato' };

class IugaTomato extends Enemy {
  constructor(i, x, z, battle) {
    super('iugaT' + i, 'iugaTomato', 'exterior', x, z, { model: mutantModel('tomato'), name: 'Roșia Iugăi' });
    this.battle = battle;
    this.singT = 1 + Math.random() * 3;
    this.stinkT = Math.random();
  }
  serialize() { return null; }
  load() {}
  reset() {}
  vanish() {
    this.root.parent?.remove(this.root);
    if (this.collider) this.collider.on = false;
    const i = G.enemies.indexOf(this);
    if (i >= 0) G.enemies.splice(i, 1);
  }
  die(silent) { super.die(silent); this.battle.onMinionDown(this); }
  update(dt) {
    if (!this.cell || this.cell !== G.cells.current || this.dead) return;
    const P = G.player;
    if (this.stun > 0) { this.stun -= dt; this.anim.walk = 0; this.animate(dt); this.sync(); return; }
    // the nearest of you and the King's army
    let tgt = null, tx = P.pos.x, tz = P.pos.z;
    let best = P.dead ? Infinity : Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z);
    for (const a of this.battle.allies) {
      if (a.dead) continue;
      const d = Math.hypot(a.pos.x - this.pos.x, a.pos.z - this.pos.z);
      if (d < best - 1.5) { best = d; tgt = a; tx = a.pos.x; tz = a.pos.z; }
    }
    this.aggro = best < Infinity;
    const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
    let speed = 0;
    this.cd -= dt;
    if (this.windup > 0) {
      this.windup -= dt;
      if (this.windup <= 0) {
        if (d < this.T.reach + 0.4) {
          if (tgt) tgt.hurt(this.T.dmg * (0.8 + Math.random() * 0.4), this.pos);
          else if (!P.dead) P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit');
        }
        this.cd = this.T.cd;
      }
    } else if (d < this.T.reach) {
      if (this.cd <= 0) { this.windup = 0.35; G.audio?.play('swing'); }
    } else if (this.aggro) speed = this.T.speed;
    this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 8);
    if (speed > 0) {
      const l = d || 1, step = speed * dt, col = this.cell.col;
      for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
        const c = Math.cos(a), s = Math.sin(a), ux = (dx / l) * c - (dz / l) * s, uz = (dx / l) * s + (dz / l) * c;
        const nx = this.pos.x + ux * step, nz = this.pos.z + uz * step;
        const ny = col.groundAt(nx, nz, 0.25, this.pos.y + 0.6, 1.0, this.collider);
        if (ny > this.pos.y - 2 && ny < this.pos.y + 0.7 && !col.segmentBlocked(this.pos.x, this.pos.z, nx, nz, this.pos.y + 0.5)) { this.pos.set(nx, ny, nz); break; }
      }
    }
    // manele, as they come
    this.singT -= dt;
    if (this.singT <= 0 && d < 30) { this.singT = 5 + Math.random() * 6; this.battle.sing(this); }
    this.anim.walk = speed;
    this.separate();
    this.animate(dt);
    // the dance: fists up and down, out of step with each other
    const m = this.model;
    if (m.arms && this.windup <= 0) { const k = Math.sin(this.anim.t * 9 + this.yaw) * 0.7; m.arms[0].rotation.z = 0.4 + k; m.arms[1].rotation.z = -0.4 + k; }
    this.sync();
  }
}

// ---------------------------------------------------------------- the King's army
class Ally {
  constructor(kind, x, z, battle) {
    this.kind = kind;
    this.battle = battle;
    this.model = mutantModel(kind);
    this.root = this.model.root;
    this.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
    this.cell = G.cells.get('exterior');
    this.pos = V(x, 0, z);
    this.pos.y = this.cell.col.groundAt(x, z, 0.3, 200, 400);
    this.max = this.hp = kind === 'pepper' ? 44 : 56;
    this.yaw = Math.random() * 6;
    this.cd = Math.random(); this.windup = 0; this.dead = false;
    this.anim = { t: Math.random() * 10, walk: 0 };
    this.cell.group.add(this.root);
    this.sync();
  }
  hurt(d) {
    if (this.dead) return;
    this.hp -= d;
    if (this.hp <= 0) {
      this.dead = true;
      this.root.rotation.set(0, this.yaw, Math.PI / 2);
      this.root.position.y = this.pos.y + 0.15;
      G.audio?.play('hit');
    }
  }
  remove() { this.root.parent?.remove(this.root); }
  sync() { this.root.position.copy(this.pos); if (!this.dead) this.root.rotation.set(0, this.yaw, 0); }
  update(dt) {
    if (this.dead || G.cells.current !== this.cell) return;
    const P = G.player;
    // the nearest of her tomatoes; or, with nothing to fight, at the King's heel
    let tgt = null, best = 32;
    for (const m of this.battle.minions) {
      if (m.dead) continue;
      const d = Math.hypot(m.pos.x - this.pos.x, m.pos.z - this.pos.z);
      if (d < best) { best = d; tgt = m; }
    }
    let tx, tz, stop;
    if (tgt) { tx = tgt.pos.x; tz = tgt.pos.z; stop = 1.3; } else { tx = P.pos.x + Math.sin(P.yaw) * 3; tz = P.pos.z + Math.cos(P.yaw) * 3; stop = 2.5; }
    const dx = tx - this.pos.x, dz = tz - this.pos.z, d = Math.hypot(dx, dz);
    let speed = 0;
    this.cd -= dt;
    if (this.windup > 0) {
      this.windup -= dt;
      if (this.windup <= 0 && tgt && !tgt.dead && d < 1.9) { tgt.hurt(7 + Math.random() * 6, this.pos); this.cd = 1.15; }
    } else if (tgt && d < 1.5) {
      if (this.cd <= 0) { this.windup = 0.4; G.audio?.play('swing', 0.6); }
    } else if (d > stop) speed = tgt ? 3.6 : Math.min(4.2, 1 + d * 0.6);
    this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 7);
    if (speed > 0) {
      const col = this.cell.col, l = d || 1, step = speed * dt;
      for (const a of [0, 0.6, -0.6, 1.2, -1.2]) {
        const c = Math.cos(a), s = Math.sin(a), ux = (dx / l) * c - (dz / l) * s, uz = (dx / l) * s + (dz / l) * c;
        const nx = this.pos.x + ux * step, nz = this.pos.z + uz * step;
        const ny = col.groundAt(nx, nz, 0.25, this.pos.y + 0.6, 1.0);
        if (ny > this.pos.y - 2 && ny < this.pos.y + 0.7 && !col.segmentBlocked(this.pos.x, this.pos.z, nx, nz, this.pos.y + 0.5)) { this.pos.set(nx, ny, nz); break; }
      }
    }
    // keep out of each other and of you
    for (const o of this.battle.allies) {
      if (o === this || o.dead) continue;
      const ox = this.pos.x - o.pos.x, oz = this.pos.z - o.pos.z, od = Math.hypot(ox, oz);
      if (od < 0.8 && od > 1e-3) { this.pos.x += ox / od * (0.8 - od) * 0.5; this.pos.z += oz / od * (0.8 - od) * 0.5; }
    }
    const px = this.pos.x - P.pos.x, pz = this.pos.z - P.pos.z, pd = Math.hypot(px, pz);
    if (pd < 0.75 && pd > 1e-3) { this.pos.x += px / pd * (0.75 - pd); this.pos.z += pz / pd * (0.75 - pd); }
    // walk like the court walks
    const a = this.anim, m = this.model;
    a.t += dt;
    const ph = a.t * (speed > 3 ? 14 : 7), sw = speed > 0 ? (speed > 3 ? 0.7 : 0.35) : 0;
    m.legs.forEach((leg, i) => { leg.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0)) * sw; });
    m.body.position.y = 0.5 + Math.abs(Math.sin(a.t * (speed > 0 ? 9 : 2))) * (speed > 0 ? 0.25 : 0.03);
    m.body.rotation.z = Math.sin(a.t * 4) * 0.08 + (this.windup > 0 ? 0.3 : 0);
    this.sync();
  }
}

// ---------------------------------------------------------------- the system
export class Battle {
  constructor(cell) {
    this.ext = cell;
    this.jars = [];
    this.dots = [];
    this.parts = new Particles(600, { texture: 'puff' });
    this.glow = new Particles(260, { texture: 'glow', additive: true });
    this.stink = new Particles(360, { texture: 'puff' });
    for (const p of [this.parts, this.glow, this.stink]) { p.points.frustumCulled = false; G.scene.add(p.points); }
    this.sel = null;
    this.cd = 0;
    this.hudT = 0;
    this.on = false;
    this.minions = [];
    this.allies = [];
    this.iuga = { hp: 0, max: 320, cd: 3, lineT: 0, shieldT: 0, dots: [] };
    this.wave = 0;
    this.music = null;
    this.singT = 0;
    this.stinkT = 0;
    events.on('battle:start', () => this.start());
  }

  // ---------------------------------------------------------------- throwing
  mult() {
    const sling = G.inventory?.has('prastie') ? 1.5 : 1;
    return sling * (1 + (G.skills?.level('zacusca') || 0) / 200) * dmgMul() * (0.88 + Math.random() * 0.24);
  }
  cycle() {
    const L = homemadeJars();
    if (!L.length) return;
    const i = L.findIndex((j) => j.id === this.sel);
    this.sel = L[(i + 1) % L.length].id;
    G.audio?.play('uiClick');
    this.hudT = 0;
  }
  throwJar() {
    const L = homemadeJars();
    const P = G.player;
    if (!L.length) { if (!this.noJarsTold) { this.noJarsTold = true; G.ui.notify('You have no jars of your own to throw. Cook some: Doamna Floarea\'s summer stove, the Ceaunari\'s fire.'); } return; }
    if (this.cd > 0 || P.dead) return;
    if (P.stamina < 5) { G.ui.notify('Too tired to throw.', 'bad'); return; }
    const j = L.find((x) => x.id === this.sel) || L[0];
    this.sel = j.id;
    P.stamina -= 6; P.staminaDelay = 0.6;
    this.cd = 0.65;
    G.inventory.remove(j.id, 1);
    const cam = G.camera, dir = V();
    cam.getWorldDirection(dir);
    const start = cam.position.clone().addScaledVector(dir, 0.55).add(V(0, -0.12, 0));
    const speed = G.inventory.has('prastie') ? 21 : 17;
    const v = dir.clone().multiplyScalar(speed);
    v.y += 3.0;
    this.launch(j.id, start, v, 'player');
    G.audio?.play('throw');
    stat('jarsThrown');
    this.hudT = 0;
    if (!G.achievements?.firstThrow) G.achieve?.('firstThrow');
  }
  launch(id, p, v, by) {
    const m = itemMesh(id);
    m.scale.setScalar(by === 'iuga' ? 1.25 : 1.3);
    const cell = G.cells.current;
    cell.group.add(m);
    m.position.copy(p);
    this.jars.push({ m, p: p.clone(), v, id, def: ITEMS[id], by, cell, t: 0 });
  }

  updateJars(dt) {
    const P = G.player;
    for (let i = this.jars.length - 1; i >= 0; i--) {
      const j = this.jars[i];
      if (j.cell !== G.cells.current) { j.m.parent?.remove(j.m); this.jars.splice(i, 1); continue; }
      j.t += dt;
      const ox = j.p.x, oz = j.p.z;
      j.v.y -= GRAV * dt;
      j.p.addScaledVector(j.v, dt);
      j.m.position.copy(j.p);
      j.m.rotation.x += dt * 12; j.m.rotation.z += dt * 7;
      let hit = null, target = null;
      if (j.by === 'player') {
        // Mădălina Iuga, on her balcony
        if (this.on) {
          const ip = this.iugaPos();
          if (ip && j.p.distanceTo(ip) < 1.05) { hit = j.p.clone(); target = 'iuga'; }
        }
        if (!hit) for (const e of G.enemies) {
          if (e.dead || e.cell !== j.cell) continue;
          const h = e.model?.height ?? 1.3, r = (e.T?.r ?? 0.35) + 0.3;
          if (Math.hypot(e.pos.x - j.p.x, e.pos.z - j.p.z) < r && j.p.y > e.pos.y - 0.2 && j.p.y < e.pos.y + h + 0.2) { hit = j.p.clone(); target = e; break; }
        }
        if (!hit) for (const n of G.npcs) {
          if (n.cell !== j.cell || n.hidden) continue;
          if (Math.hypot(n.pos.x - j.p.x, n.pos.z - j.p.z) < 0.45 && j.p.y > n.pos.y && j.p.y < n.pos.y + (n.model?.height ?? 1.7) + 0.1) { hit = j.p.clone(); target = n; break; }
        }
      } else if (!P.dead && j.p.distanceTo(V(P.pos.x, P.pos.y + 1.0, P.pos.z)) < 0.95) { hit = j.p.clone(); target = 'player'; }
      else for (const a of this.allies) {
        if (!a.dead && Math.hypot(a.pos.x - j.p.x, a.pos.z - j.p.z) < 0.6 && j.p.y < a.pos.y + 1.4) { hit = j.p.clone(); target = a; break; }
      }
      // the ground, or a wall
      if (!hit) {
        const g = j.cell.exterior ? G.terrain.getHeight(j.p.x, j.p.z) : j.cell.col.groundAt(j.p.x, j.p.z, 0.2, j.p.y + 0.4, 30);
        if (j.p.y <= g + 0.05) { hit = j.p.clone(); hit.y = g + 0.05; }
        else if (j.cell.col.segmentBlocked(ox, oz, j.p.x, j.p.z, j.p.y)) hit = j.p.clone();
        else if (j.t > 6) { j.m.parent?.remove(j.m); this.jars.splice(i, 1); continue; }
      }
      if (hit) {
        j.m.parent?.remove(j.m);
        this.jars.splice(i, 1);
        this.smash(j, hit, target);
      }
    }
  }

  // ---------------------------------------------------------------- impact
  colorOf(kind) {
    return { classic: [0.62, 0.24, 0.08], beans: [0.5, 0.32, 0.18], spores: [0.36, 0.22, 0.1], garlic: [0.7, 0.36, 0.16], fire: [0.86, 0.2, 0.05], tomato: [0.85, 0.1, 0.05], unity: [0.55, 0.3, 0.12], recipe: [0.64, 0.28, 0.1], holy: [0.66, 0.3, 0.1] }[kind] || [0.8, 0.12, 0.05];
  }
  splat(p, color, n = 22, up = 3) {
    for (let k = 0; k < n; k++) {
      const a = Math.random() * Math.PI * 2, s = 0.8 + Math.random() * 3;
      this.parts.emit(p.x, p.y + 0.05, p.z, Math.cos(a) * s, 0.6 + Math.random() * up, Math.sin(a) * s, { life: 0.6 + Math.random() * 0.6, s0: 0.16, s1: 0.06, alpha: 0.95, color: [color[0] * (0.8 + Math.random() * 0.35), color[1] * (0.8 + Math.random() * 0.4), color[2]], drag: 0.8, grav: 10 });
    }
    // glass
    for (let k = 0; k < 8; k++) {
      const a = Math.random() * Math.PI * 2, s = 1.5 + Math.random() * 3;
      this.glow.emit(p.x, p.y + 0.05, p.z, Math.cos(a) * s, 1 + Math.random() * 2.5, Math.sin(a) * s, { life: 0.35 + Math.random() * 0.3, s0: 0.05, s1: 0.02, alpha: 0.7, color: [0.75, 0.85, 0.9], drag: 0.5, grav: 12 });
    }
  }
  smash(j, at, target) {
    const T = j.def?.throwJar || {};
    const kind = j.by === 'iuga' ? 'tomato' : T.kind;
    this.splat(at, this.colorOf(kind), j.by === 'iuga' ? 18 : 24);
    if (kind === 'holy') for (let k = 0; k < 14; k++) this.glow.emit(at.x, at.y + 0.3, at.z, (Math.random() - 0.5) * 2, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 2, { life: 1.1, s0: 0.25, s1: 0.05, alpha: 0.8, color: [1, 0.85, 0.4], drag: 0.6 });
    if (kind === 'fire') for (let k = 0; k < 14; k++) this.glow.emit(at.x, at.y + 0.2, at.z, (Math.random() - 0.5) * 1.5, 1 + Math.random() * 2, (Math.random() - 0.5) * 1.5, { life: 0.7, s0: 0.4, s1: 0.8, alpha: 0.8, color: [1, 0.45, 0.1], drag: 1 });
    if (kind === 'spores') for (let k = 0; k < 16; k++) this.stink.emit(at.x, at.y + 0.3, at.z, (Math.random() - 0.5) * 1.2, 0.3 + Math.random() * 0.6, (Math.random() - 0.5) * 1.2, { life: 2.2, s0: 0.3, s1: 1.2, alpha: 0.35, color: [0.78, 0.76, 0.6], drag: 0.8 });
    G.audio?.play('jarSmash');
    G.audio?.play('splat');
    if (j.by === 'iuga') {
      if (target === 'player') {
        G.player.hurt(9 + Math.random() * 5, this.iugaPos() || at, 'hit');
        if (!this.bulionTold) { this.bulionTold = true; G.ui.notify('Bulion. In your eyes, in your ears, down your collar. It is warm.', 'bad'); }
      } else if (target && target.hurt) target.hurt(10);
      return;
    }
    if (target === 'iuga') { this.hitIuga(j); return; }
    if (target && target.say && !target.T) {
      // a villager
      target.say(target.kind === 'baba' ? 'A JAR? At a grandmother? Who raised you? Eat it, at least!' : 'Hey! Are you from Borcanu de Sus?', { force: true });
      target.alarm?.();
      return;
    }
    if (target) this.damage(target, j, 1, at);
    // the splash catches whoever stands close
    for (const e of G.enemies) {
      if (e === target || e.dead || e.cell !== j.cell) continue;
      if (Math.hypot(e.pos.x - at.x, e.pos.z - at.z) < 1.8 && Math.abs(e.pos.y - at.y) < 2) this.damage(e, j, 0.45, at);
    }
  }
  damage(e, j, k, at) {
    const T = j.def.throwJar;
    if (T.heals) {
      if (e.type === 'iugaTomato' || e.type === 'mutantTomato') { e.hp = Math.min(e.T.hp, e.hp + T.heals * 0.5 * k); G.ui?.subtitle(e.name, '(It eats the jar. Glass and all.)', 2); }
      return;
    }
    // the dead voters: a garlic jar sends them back where they came from; nothing else touches them
    if (e.T?.immune) {
      // (a jar thrown counts for the night as much as one carried: night.js)
      if (j.def.garlic && e.flee) { e.flee('garlic'); e.stun = 0.8; if (e.enc) e.enc.garlic = true; }
      else e.immuneHit?.(at, true);
      return;
    }
    const dmg = T.dmg * k * this.mult();
    e.hurt(dmg, at);
    if (e.dead) return;
    if (T.knock && k > 0.9) {
      const dx = e.pos.x - at.x, dz = e.pos.z - at.z, l = Math.hypot(dx, dz) || 1, col = e.cell?.col;
      for (let s = 0; s < 8; s++) {
        const nx = e.pos.x + (dx / l) * T.knock / 8, nz = e.pos.z + (dz / l) * T.knock / 8;
        if (col && col.pointBlocked(nx, nz, e.pos.y + 0.5)) break;
        e.pos.x = nx; e.pos.z = nz;
      }
      e.stun = Math.max(e.stun || 0, 0.7);
    }
    if (T.dot) this.dots.push({ e, dps: T.dot[0] * this.mult() * k, t: T.dot[1], tick: 0.5, kind: 'spores' });
    if (T.burn) this.dots.push({ e, dps: T.burn[0] * this.mult() * k, t: T.burn[1], tick: 0.5, kind: 'fire' });
  }
  updateDots(dt) {
    for (let i = this.dots.length - 1; i >= 0; i--) {
      const d = this.dots[i];
      d.t -= dt; d.tick -= dt;
      const e = d.e;
      if (e.dead || d.t <= 0 || e.cell !== G.cells.current) { this.dots.splice(i, 1); continue; }
      if (Math.random() < dt * 8) {
        if (d.kind === 'fire') this.glow.emit(e.pos.x + (Math.random() - 0.5) * 0.4, e.pos.y + 0.4 + Math.random() * 0.6, e.pos.z + (Math.random() - 0.5) * 0.4, 0, 1.2, 0, { life: 0.5, s0: 0.3, s1: 0.6, alpha: 0.8, color: [1, 0.45, 0.1] });
        else this.stink.emit(e.pos.x + (Math.random() - 0.5) * 0.5, e.pos.y + 0.6 + Math.random() * 0.6, e.pos.z + (Math.random() - 0.5) * 0.5, 0, 0.4, 0, { life: 1.4, s0: 0.2, s1: 0.7, alpha: 0.4, color: [0.8, 0.78, 0.62] });
      }
      if (d.tick <= 0) { d.tick = 0.5; e.hurt(d.dps * 0.5); if (d.kind === 'fire') G.audio?.play('sizzle'); }
    }
    // on her
    const I = this.iuga;
    for (let i = I.dots.length - 1; i >= 0; i--) {
      const d = I.dots[i];
      d.t -= dt; d.tick -= dt;
      if (d.t <= 0 || !this.on) { I.dots.splice(i, 1); continue; }
      if (d.tick <= 0) { d.tick = 0.5; this.hurtIuga(d.dps * 0.5, true); }
    }
  }

  // ---------------------------------------------------------------- Mădălina Iuga
  iugaPos() {
    const n = npc('iuga');
    if (n && n.cell === G.cells.current && !n.hidden) return V(n.pos.x, n.pos.y + 0.8, n.pos.z);
    return this.on ? V(BALCONY.x, BALCONY.y + 0.8, BALCONY.z) : null;
  }
  shielded() { return this.minions.some((m) => !m.dead); }
  iugaSay(t, dur = 3.2) {
    const n = npc('iuga');
    if (n) n.say(t, { force: true, dur }); else G.ui?.subtitle('Doamna Mădălina Iuga', t, dur);
  }
  hitIuga(j) {
    const T = j.def.throwJar, I = this.iuga;
    if (T.heals) {
      I.hp = Math.min(I.max, I.hp + T.heals);
      G.ui?.setEnemy('Doamna Mădălina Iuga', I.hp / I.max);
      this.iugaSay('(She catches it, opens it with her teeth and eats it, glass and all.) Tomato! Thank you, child. Throw another.');
      return;
    }
    if (this.shielded()) {
      if (G.time - I.shieldT > 4) { I.shieldT = G.time; this.iugaSay(pick(IUGA_SHIELD)); }
      return;
    }
    this.hurtIuga(T.dmg * this.mult() * (T.vsIuga || 1));
    if (T.dot) I.dots.push({ dps: T.dot[0] * this.mult(), t: T.dot[1], tick: 0.5 });
    if (T.burn) I.dots.push({ dps: T.burn[0] * this.mult(), t: T.burn[1], tick: 0.5 });
    if (G.time - I.lineT > 3.5) { I.lineT = G.time; this.iugaSay(pick(IUGA_HIT[T.kind] || IUGA_HIT.classic)); }
    const n = npc('iuga');
    if (n) n.st.flinch = 1;
  }
  hurtIuga(d, quiet = false) {
    const I = this.iuga;
    if (!this.on || I.hp <= 0) return;
    I.hp -= d;
    G.ui?.setEnemy('Doamna Mădălina Iuga', Math.max(0, I.hp / I.max));
    if (!quiet) G.audio?.play('hit');
    if (this.wave === 1 && I.hp <= I.max * 0.5) this.spawnWave(2);
    if (I.hp <= 0) this.victory();
  }
  iugaThrows(dt) {
    const I = this.iuga, P = G.player;
    I.cd -= dt;
    if (I.cd > 0 || P.dead) return;
    const from = this.iugaPos();
    if (!from) return;
    I.cd = (this.wave >= 2 ? 1.9 : 2.6) + Math.random() * 1.3;
    from.y += 0.5;
    const to = V(P.pos.x + P.vel.x * 0.6, P.pos.y + 1.0, P.pos.z + P.vel.z * 0.6);
    const dist = Math.hypot(to.x - from.x, to.z - from.z);
    if (dist > 48) return;
    const t = Math.max(0.75, Math.min(1.7, dist / 13));
    const v = V((to.x - from.x) / t, (to.y - from.y + 0.5 * GRAV * t * t) / t, (to.z - from.z) / t);
    // not always where you are: she is a hundred and five
    v.x += (Math.random() - 0.5) * 1.6; v.z += (Math.random() - 0.5) * 1.6;
    this.launch('bulion', from, v, 'iuga');
    if (Math.random() < 0.35) this.iugaSay(pick(IUGA_THROW), 2.4);
  }

  // ---------------------------------------------------------------- the battle
  start() {
    if (this.on) return;
    const P = G.player;
    if (!G.cells.current?.exterior || !onIugaPlateau(P.pos.x, P.pos.z)) return;
    this.on = true;
    this.flagsRef = G.flags;
    F().battleOn = true;
    const Q = G.quests;
    if (Q.isActive('batalia') && Q.stage('batalia') < 30) Q.setStage('batalia', 30);
    this.iuga.hp = this.iuga.max;
    this.iuga.cd = 3.5;
    this.iuga.dots = [];
    this.wave = 0;
    this.bulionTold = false;
    for (const id of ['iuga', 'gogonea', 'patlagel']) { const n = npc(id); if (n) n.applySlot(n.slotFor(G.clock.hours), true); }
    this.spawnWave(1);
    // the King's court, out of the tunnel behind you
    if (F().armyPledged && G.inventory.equipped?.head === 'crownPumpkin') {
      const back = V(Math.sin(P.yaw), 0, Math.cos(P.yaw));
      const kinds = ['pepper', 'eggplant', 'pepper', 'eggplant', 'pepper', 'eggplant'];
      kinds.forEach((k, i) => {
        const side = (i % 3 - 1) * 1.6, row = 3 + Math.floor(i / 3) * 1.6;
        this.allies.push(new Ally(k, P.pos.x + back.x * row + back.z * side, P.pos.z + back.z * row - back.x * side, this));
      });
      setTimeout(() => G.ui.notify('Behind you, out of the tunnel, at a run: the court of the Pumpkin King — peppers and aubergines, teeth and all — for the one who wears the crown.'), 900);
      G.achieve?.('army');
    } else if (F().armyPledged) setTimeout(() => G.ui.notify('The King\'s court does not come for a man without a crown on his head.'), 1200);
    if (G.audio?.ready) { try { this.music = new ManeleLoop(G.audio); } catch (_) { this.music = null; } }
    G.ui.questBanner('THE BATTLE OF THE TOMATOES', 'MĂDĂLINA IUGA', ['Her tomatoes first: she laughs behind them. Then her, with your own jars.']);
    setTimeout(() => this.iugaSay('Children! Dance for our guest!', 3), 1200);
  }

  spawnWave(n) {
    this.wave = n;
    const spots = n === 1
      ? [...GH_DOORS.map(([x, z]) => [x, z + (z < -68 ? 2 : -2)]), [CRATE_YARD.x, CRATE_YARD.z], GUARDS[2]]
      : [...GUARDS, [CRATE_YARD.x - 2, CRATE_YARD.z + 1]];
    spots.forEach(([x, z], i) => {
      const m = new IugaTomato(n * 10 + i, x, z, this);
      m.spawn();
      m.aggro = true;
      m.yaw = Math.atan2(G.player.pos.x - x, G.player.pos.z - z);
      if (!G.enemies.includes(m)) G.enemies.push(m);
      this.minions.push(m);
    });
    if (n === 2) {
      this.iugaSay('My children! ALL of you! Gogonea, open the big glasshouse!', 3.5);
      G.ui.notify('Out of the glasshouses: more of them, gold chains swinging, screaming.', 'bad');
    }
  }

  sing(m) {
    if (G.time - this.singT < 1.6) return;
    this.singT = G.time;
    const line = pick(MANELE);
    if (Math.hypot(G.player.pos.x - m.pos.x, G.player.pos.z - m.pos.z) < 28) G.ui?.subtitle(m.name, line, 2.6);
    G.audio?.mumble?.(1.3 + Math.random() * 0.3, line, m.pos, 'man');
  }

  onMinionDown(m) {
    if (!this.on) return;
    if (!this.minions.some((x) => !x.dead)) {
      if (!F().minionsDown) { F().minionsDown = true; G.ui.notify('Her tomatoes are down, chains and all. Now she has nobody to laugh behind.'); }
      this.iugaSay(this.wave === 1 ? '(She stops laughing.) Very well. Come, then. Come to grandmother.' : 'My children… my red children…', 3);
    }
    void m;
  }

  clearField() {
    for (const m of this.minions) m.vanish();
    this.minions = [];
    for (const a of this.allies) a.remove();
    this.allies = [];
    this.dots = this.dots.filter((d) => !(d.e instanceof IugaTomato));
    if (this.music) { this.music.stop(); this.music = null; }
  }

  victory() {
    const f = F();
    this.on = false;
    f.battleOn = false;
    f.iugaDefeated = true;
    f.tunnelOpen = true;
    f.minionsDown = true;
    for (const m of this.minions) if (!m.dead) m.die(true);
    if (this.music) { this.music.stop(); this.music = null; }
    G.ui?.setEnemy(null);
    const n = npc('iuga');
    if (n) n.st.pose = 'sit';
    this.iugaSay('ENOUGH! (She sits down on the floor of the balcony, very straight.) Enough. I surrender. At a hundred and five one surrenders well. Tell the monks to come for me. Tell them to bring a chair.', 7);
    G.audio?.play('cheer');
    for (const a of this.allies) if (!a.dead) a.windup = 0;
    setTimeout(() => {
      G.quests.complete('batalia');
      G.ui.notify('The gate of the old tunnel stays open now, day and night. The handcart will not go through it again.');
    }, 4500);
    // the court goes home; the old woman goes to the monks
    setTimeout(() => { for (const a of this.allies) a.remove(); this.allies = []; }, 30000);
    setTimeout(() => placeAll(false), 9000);
  }

  reset(why) {
    if (!this.on) return;
    this.on = false;
    F().battleOn = false;
    this.clearField();
    this.jars = this.jars.filter((j) => { if (j.by === 'iuga') { j.m.parent?.remove(j.m); return false; } return true; });
    G.ui?.setEnemy(null);
    for (const id of ['iuga', 'gogonea', 'patlagel']) { const n = npc(id); if (n) n.applySlot(n.slotFor(G.clock.hours), true); }
    if (why) G.ui.notify(why);
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const m = G.mode;
    this.parts.update(dt, null); this.glow.update(dt, null); this.stink.update(dt, null);
    if (m === 'title' || m === 'loading') { ammoHud(null); return; }
    // a game loaded in the middle of a battle: there is no battle
    if (F().battleOn && (!this.on || this.flagsRef !== G.flags)) { if (this.on) { this.on = false; this.clearField(); } F().battleOn = false; for (const id of ['iuga', 'gogonea', 'patlagel']) { const n = npc(id); if (n) n.applySlot(n.slotFor(G.clock.hours), true); } }
    if (m === 'play' || m === 'ui') this.updateJars(dt);
    if (m !== 'play') { if (m !== 'ui') ammoHud(null); return; }
    const P = G.player;
    this.cd -= dt;
    if (G.input.hit('KeyZ')) this.cycle();
    if (G.input.hit('KeyQ') && !P.noclip && !P.mount) this.throwJar();      // not from the saddle, not from the wheel
    this.updateDots(dt);
    // the HUD: the jar in hand
    this.hudT -= dt;
    if (this.hudT <= 0) {
      this.hudT = 0.3;
      const L = homemadeJars();
      if (!L.length) ammoHud(null);
      else {
        let j = L.find((x) => x.id === this.sel);
        if (!j) { j = L[0]; this.sel = j.id; }
        ammoHud({ name: j.def.name, n: j.n, kinds: L.length });
      }
    }
    // the smell of every mutant tomato near you
    this.stinkT -= dt;
    if (this.stinkT <= 0) {
      this.stinkT = 0.12;
      for (const e of G.enemies) {
        if (e.dead || e.cell !== G.cells.current || !e.model?.tomato) continue;
        const d = Math.hypot(e.pos.x - P.pos.x, e.pos.z - P.pos.z);
        if (d > 35) continue;
        this.stink.emit(e.pos.x + (Math.random() - 0.5) * 0.7, e.pos.y + 0.5 + Math.random() * 0.6, e.pos.z + (Math.random() - 0.5) * 0.7, (Math.random() - 0.5) * 0.3, 0.35 + Math.random() * 0.2, (Math.random() - 0.5) * 0.3, { life: 2.2, s0: 0.35, s1: 1.15, alpha: 0.26, color: [0.44, 0.42, 0.13], drag: 0.4 });
        if (d < 4 && !this.stinkTold) { this.stinkTold = true; G.ui.notify('The smell: rotten tomatoes, a cellar in August, the bins behind the Șapca. Your eyes water before your nose understands.'); }
      }
    }
    if (!this.on) return;
    // the battle
    for (const a of this.allies) a.update(dt);
    this.iugaThrows(dt);
    if (this.music) {
      let near = 0;
      for (const mm of this.minions) if (!mm.dead) near = Math.max(near, 1 - Math.hypot(mm.pos.x - P.pos.x, mm.pos.z - P.pos.z) / 60);
      this.music.update(near * 0.9, 0.8);
    }
    // walked away, or fell
    const away = !G.cells.current?.exterior || !onIugaPlateau(P.pos.x, P.pos.z) || Math.hypot(P.pos.x - ARENA.x, P.pos.z - ARENA.z) > 75;
    if (P.dead) this.reset(null);
    else if (away) this.reset('She goes back inside, and her tomatoes back into the glasshouses. «Come back when you have the stomach, child.»');
  }
}
