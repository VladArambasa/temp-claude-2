// THE NIGHT. Between ten in the evening and five in the morning, once a night, the valley
// rolls a die (a seeded PRNG, so a reloaded save gets the same night): thirty in a hundred,
// and something happens — one of five things, each as likely as the others:
//  · the black ambulance comes — pitch black, nothing written on it, nothing flashing on its
//    roof, and only ever at night — and two ambulanțieri in pink get out to take you away (they
//    cannot be beaten, only shaken off: hit them and they stagger, run and they tire; inside a
//    house they give up). Caught, you wake up at dawn in a bathtub of ice by the Good Bridge,
//    lighter by a consultation fee, with a pink receipt from the «Clinica Roz».
//  · three drunkards, thrown out of the inn at closing time, come at you with bottles. Fists
//    do nothing (they are too drunk to feel them): any weapon does, a ballistic jar of the
//    Strategic Reserve half as much again.
//  · the voters of the Partidul Liberal Muncitoresc rise from the graveyard and come to eat
//    you. They cannot be killed (they are already dead, and still voting). A jar of garlic
//    zacuscă in the bag drives them back into the ground; without one they keep coming —
//    out of the ground, wherever you are — until dawn.
//  · Iancuț «Turbo», the young Ceaunar in sunglasses, gold chains and five watches, comes down
//    the road at two hundred on the counter in his black Dacia, manele playing, and swerves
//    for you. Jump out of the way (three passes, if you keep jumping); hit, you are down, and
//    he is very sorry, and gone.
//  · three rabid dogs. Fists only annoy them: any weapon does, Mărsia's lead duct half as
//    much again.
// Inside a house you are safe (they wait at the door; the ones in pink go away). At dawn they all
// go home. G.night.force(kind) starts one at once (for testing).
//
// The story can decide a night instead of the dice (G.night.request(kind, why)): a line of the
// receipt of prophecy (data/bon.js, part VII), Mădălina Iuga sending the Clinica Roz for the man who
// beat her, the freshly registered dead getting up, the inn's celebration after the Boiling…
// The next night out of doors that has not had its encounter yet is that one, and it comes early.
// A black ambulance sent by the story can be fought: its two in pink can be beaten off.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { Enemy, TYPES, wolfModel } from '../entities/enemies.js';
import { buildNPC, animateNPC } from '../entities/npcModel.js';
import { NPCS } from '../data/npcs.js';
import { RNG } from '../engine/rng.js';
import { WORLD, boundaryDist } from '../world/layout.js';
import { bestSpot, chainFromRoad, onRoad } from '../world/parking.js';
import { tripPath, planTrip, chainPoints, NODES, TAXI_SPEED } from '../world/taxiNet.js';
import { makePath, sampleAt, nearestS } from '../world/busRoute.js';
import { buildPropGroup } from '../world/propgroup.js';
import * as PR from '../world/props.js';
import { Particles } from '../engine/particles.js';
import { ManeleLoop } from '../audio/manele.js';
import { placeAll } from '../entities/spawn.js';
import { animals } from '../entities/animals.js';

const PI = Math.PI;
export const NIGHT_FROM = 22, NIGHT_TO = 5;
// garlic zacuscă in the bag: the bought kind, or your own (systems/cooking.js)
export const hasGarlicJar = () => !!(G.inventory?.has('zacuscaUsturoi') || G.inventory?.has('zacuscaCasaUsturoi'));
export const NIGHT_CHANCE = 0.3;
export const NIGHT_KINDS = ['black', 'drunks', 'zombies', 'turbo', 'dogs'];
const ENTRY = 'bridge';                                    // the black ambulance comes from town too
const CEMETERY = { x0: 54, z0: -64, x1: 90, z1: -34, x: 72, z: -49 };
export const WAKE = { x: 12.5, z: 189.5, yaw: 1.85 };     // the bathtub of ice, by the Good Bridge
export const TURBO_PARK = { x: -144.4, z: -2.74, yaw: PI };  // Turbo's Dacia at the camp, by day (front axle), north of the camp's sign

const pick = (a) => a[Math.floor(Math.random() * a.length)];
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
function turn(a, b, k) {
  let d = b - a;
  while (d > PI) d -= PI * 2;
  while (d < -PI) d += PI * 2;
  return a + d * Math.min(1, k);
}
// can the player see (x, z)?
function seenAt(x, z, far = 90) {
  if (!G.cells.current?.exterior) return false;
  const P = G.player, dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz);
  if (d > far) return false;
  if (d < 12) return true;
  return (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / d > 0.2;
}
const extCol = () => G.cells.get('exterior').col;

// Somewhere `dist` metres from the player on open ground: behind them (o.dir: another bearing),
// preferably with a clear way to them (and, o.unseen, where they are not looking).
export function spawnPoint(dist, o = {}) {
  const P = G.player, col = extCol();
  const base = o.dir ?? P.yaw;
  for (let pass = 0; pass < 3; pass++) {
    for (let k = 0; k < 36; k++) {
      const a = base + (k % 2 ? 1 : -1) * Math.ceil(k / 2) * 0.2;
      const r = dist * (k < 18 ? 1 : 0.75) * (pass === 2 ? 0.6 : 1);
      const x = P.pos.x + Math.sin(a) * r, z = P.pos.z + Math.cos(a) * r;
      const y = col.baseGround(x, z);
      if (y < WORLD.waterLevel + 0.4 || Math.abs(y - P.pos.y) > 7 || boundaryDist(x, z) > -3) continue;
      let blocked = false;
      for (const [ox, oz] of [[0, 0], [0.45, 0], [-0.45, 0], [0, 0.45], [0, -0.45]]) if (col.pointBlocked(x + ox, z + oz, y + 1)) blocked = true;
      if (blocked || (o.avoid && o.avoid.some((q) => Math.hypot(x - q.x, z - q.z) < 1.5))) continue;
      if (pass === 0 && col.segmentBlocked(x, z, P.pos.x, P.pos.z, Math.max(y, P.pos.y) + 0.6, 0.15)) continue;
      if (o.unseen && pass < 2 && seenAt(x, z)) continue;
      return { x, z };
    }
  }
  return { x: P.pos.x + Math.sin(base) * 5, z: P.pos.z + Math.cos(base) * 5 };
}

// ---------------------------------------------------------------- who comes
TYPES.drunk = { name: 'Bețivul', hp: 70, dmg: 8, speed: 5.0, walk: 1.4, aggro: 999, reach: 1.75, cd: 1.6, loot: [], respawnDays: 0, kind: 'drunk', human: true, noFists: true, flee: 0.4 };
TYPES.zombie = { name: 'Alegătorul', hp: 1, dmg: 7, speed: 2.25, walk: 1.0, aggro: 999, reach: 1.45, cd: 1.8, loot: [], respawnDays: 0, kind: 'zombie', human: true, immune: true };
TYPES.rabid = { name: 'Câinele Turbat', hp: 34, dmg: 6, speed: 8.1, walk: 2.0, aggro: 999, reach: 1.35, cd: 1.05, loot: [], respawnDays: 0, kind: 'rabid', noFists: true, r: 0.32 };
TYPES.doctor = { name: 'Ambulanțierul în Roz', hp: 1, dmg: 0, speed: 5.1, walk: 1.5, aggro: 999, reach: 1.0, cd: 1, loot: [], respawnDays: 0, kind: 'doctor', human: true, immune: true };

const DRUNKS = [
  { name: 'Fane Pahar', voice: 0.85, look: { sex: 'm', skin: 0xd8a688, hair: 0x3a2a1a, hairStyle: 'wild', moustache: 'big', beard: 'stubble', beardColor: 0x3a2a1a, nose: 'red', cheeks: true, brows: 'heavy', top: { kind: 'shirt', color: 0xb8a888, sleeves: 0xb8a888 }, legs: { kind: 'tracksuit', color: 0x2a3a6a }, shoes: 'slippers', shoeColor: 0x3a3a3a, body: 'fat', belly: true, mouth: 'smile', prop: 'bottle' } },
  { name: 'Vasile Damigeană', voice: 0.74, look: { sex: 'm', skin: 0xc89a7a, hair: 0x8a8a8a, hairStyle: 'bald', hat: 'cap', hatColor: 0x4a4a52, moustache: 'walrus', moustacheColor: 0x9a9a9a, nose: 'red', cheeks: true, wrinkles: true, top: { kind: 'jacket', color: 0x5a4a3a, color2: 0xd8d0c0 }, legs: { color: 0x3a3a30 }, shoes: 'rubber', mouth: 'open', prop: 'bottle' } },
  { name: 'Ionică Halbă', voice: 1.06, look: { sex: 'm', skin: 0xe2b496, hair: 0x6a4a2a, hairStyle: 'short', beard: 'stubble', beardColor: 0x6a4a2a, nose: 'red', cheeks: true, top: { kind: 'tracksuit', color: 0x6a1a1a, sleeves: 0xffffff }, legs: { kind: 'tracksuit', color: 0x1a1a1a }, shoes: 'shoes', shoeColor: 0xf0f0f0, body: 'thin', mouth: 'smile', prop: 'bottle' } },
];
const ZSKIN = [0x9aa88a, 0x8f9c80, 0xa4ad92, 0x949e88];
const PLM = 0xe8761a;
const VOTERS = [
  { name: 'Popescu Ion (1931–1998)', voice: 0.7, vkind: 'man', look: { sex: 'm', skin: ZSKIN[0], hair: 0x8a8a84, hairStyle: 'short', sunken: true, mouth: 'open', eyeColor: '#c8c8b0', brows: 'heavy', top: { kind: 'suit', color: 0x4a4038, color2: 0xb8b0a0, tie: 0x5a2a2a }, legs: { color: 0x3a342e }, shoes: 'shoes', rosette: PLM } },
  { name: 'Ionescu Maria (1925–2003)', voice: 1.15, vkind: 'woman', look: { sex: 'f', skin: ZSKIN[1], hair: 0xb8b8b0, hairStyle: 'bun', hat: 'scarf', scarfColor: 0x2a2a2a, sunken: true, mouth: 'open', eyeColor: '#c8c8b0', wrinkles: true, top: { kind: 'cardigan', color: 0x3a3a3a }, legs: { kind: 'skirt', color: 0x2a2a2a }, shoes: 'shoes', rosette: PLM } },
  { name: 'Vasilescu Gheorghe (1940–2011)', voice: 0.82, vkind: 'man', look: { sex: 'm', skin: ZSKIN[2], hair: 0x5a5a54, hairStyle: 'bald', moustache: 'thin', moustacheColor: 0x6a6a64, sunken: true, mouth: 'open', eyeColor: '#d0d0b8', top: { kind: 'suit', color: 0x2e3440, color2: 0xd8d4c8, tie: 0x2a2a5a }, legs: { color: 0x2a2e38 }, shoes: 'shoes', body: 'fat', rosette: PLM } },
  { name: 'Dumitrescu Aurel (1919–1987)', voice: 0.66, vkind: 'man', look: { sex: 'm', skin: ZSKIN[3], hair: 0xd0d0c8, hairStyle: 'wild', sunken: true, mouth: 'open', eyeColor: '#c8c8b0', wrinkles: true, hat: 'caciula', top: { kind: 'coat', color: 0x3a3a30, color2: 0x8a8678 }, legs: { color: 0x2a2a24 }, shoes: 'rubber', body: 'thin', rosette: PLM } },
];
const PINK = 0xf2a0c8, PINK2 = 0xe888b8;
// the ambulanțieri of the black ambulance: the Salvarea's uniform, reflective bands and all, in pink
const PINKSUIT = { top: { kind: 'jacket', color: PINK, color2: PINK, sleeves: PINK }, legs: { color: PINK2 }, reflective: 0xe8e0e6, shoes: 'shoes', shoeColor: 0x161616 };
const DOCTORS = [
  { name: 'Ambulanțierul Trandafir', voice: 0.92, vkind: 'man', look: { ...PINKSUIT, sex: 'm', skin: 0xe2b496, hair: 0x2a1a10, hairStyle: 'short', brows: 'normal', glasses: true, mouth: 'smile' } },
  { name: 'Ambulanțiera Bujor', voice: 1.28, vkind: 'woman', look: { ...PINKSUIT, sex: 'f', skin: 0xe8c0a0, hair: 0x6a1a2a, hairStyle: 'bun', brows: 'normal', mouth: 'smile', prop: 'clipboard' } },
];
const DOGS = [[0x6a5a48, 0x3a3028], [0x4a4440, 0x2a2622], [0x8a7a62, 0x5a4a38]];
export const NIGHT_LOOKS = { drunks: DRUNKS, voters: VOTERS, doctors: DOCTORS, dogs: DOGS };

const L = {
  drunk: {
    come: ['You! Yes, you! You looked at my bottle!', 'Who are you? Do I know you? I am going to hit you anyway.', 'Nea Bebe threw us out! Somebody has to pay for the round!'],
    fight: ['I love you, brother! (He swings the bottle.)', 'One more round! On your head!', 'Stand still, you are moving! All of you are moving!', 'I am not drunk! The road is drunk!', 'Hold my bottle! …No, give it back!', 'This is for the cup final of 1994!', 'Come here, I want to tell you something!'],
    fist: ['(He does not even notice the punch. He is far beyond punches.)', '(He laughs.) That tickles! Again!', 'Is it raining? I felt a drop.'],
    miss: ['(He swings, and hits the night.)', '(The bottle goes one way. He goes the other.)', 'Missed! On purpose! That was a warning!'],
    beaten: ['Enough, enough! I have a wife! …Somewhere!', 'We were going home anyway!', 'This is not over! Tomorrow! After lunch!'],
    down: ['Ha! He is asleep! Let him sleep. Good night, brother!', 'Look, he lay down. Respect. More bottle for us.'],
    dawn: ['The sun! Who turned on the sun? Home, boys, home!', 'Morning already? Then it is breakfast. Țuică!'],
  },
  zombie: {
    rise: ['Vo-o-ote… P… L… M…', 'Is it… election day?', 'Where… is… my… bag of flour…', 'Present… at the… polls…'],
    fight: ['Pătlăgeanu… four… more… years…', 'Sign… here… and here…', 'We… always… vote…', 'Braaains… no… BALLOTS…', 'The list… says… you voted… for the other ones…', 'Liberal… AND… Workers\'…'],
    immune: ['(It does not even slow down. It has been dead since the last century.)', '(It looks at the weapon. It has seen worse. It has seen the Primărie.)'],
    garlic: ['GARLIC! Aaargh! Zacuscă… with GARLIC…!', 'It burns! It is… delicious… it BURNS!', 'Back… to the list… back… to the list…'],
    down: ['He… did not… vote…', 'Next… election…'],
    dawn: ['The polls… are… closed…', 'Back… to the… cemetery… until… next time…'],
  },
  doctor: {
    come: ['Good evening! Ambulanța! Routine check-up!', 'Nobody called us. We came anyway. We always come anyway.'],
    fight: ['Do not run, it raises the blood pressure!', 'Open wide! …Your arms. Open your arms.', 'We are ambulanțieri. We have a certificate. Somewhere.', 'The consultation is free! The ride is not!', 'Come, come, the bath is ready!', 'Ice? We have ice. We have a lot of ice.', 'A little prick! You will not feel a thing! You will not feel anything!'],
    hit: ['Ow! I am medical personnel!', 'Aggressive patient! Note it down, Bujor!', 'That is not how you treat an ambulanțier!', 'We will add that to the bill!'],
    giveUp: ['He ran away. Healthy, then. Next!', 'Fine! Stay sick!', 'He is in good shape. Pity.'],
    caught: ['Got you! Bujor, the stretcher!', 'Hold still… hold still… there. Good patient.'],
    grab: ['Hold still! It is for your own good!', 'Got you — hold still!', 'Bujor, his feet! His FEET!', 'Breathe in… and do not move…'],
    beaten: ['Discharged! At his own risk! Bujor, write it down!', 'Aggressive patient! We are leaving! We were leaving anyway!', 'This is not covered by the insurance!', 'Fine! Stay healthy! See how you like it!'],
  },
  turbo: {
    come: ['Make way! TURBO IS COMING!', 'Two hundred on the counter, boss!', 'Wooo! Borcanu de Jos, Turbo loves you!'],
    miss: ['Ha! Missed you, boss! Next time!', 'Olé! You jump like a goat, boss!', 'Mo-ment! I am coming back!'],
    hit: ['Sorry, boss! I did not see you! I had my shades on!', 'Oops! Ooops! I will pay for it! …Next week!'],
    giveUp: ['I am late for the disco in Bacău, boss! Next time!', 'Enough, boss, I am out of petrol! Respect!'],
  },
};

// ---------------------------------------------------------------- the ones on foot
class NightFoe extends Enemy {
  constructor(enc, key, type, o = {}) {
    super('night_' + key, type, 'exterior', 0, 0, { lookDef: o.look, name: o.name, model: o.model, yaw: 0 });
    this.enc = enc;
    this.key = key;
    this.voice = o.voice ?? 1;
    this.vkind = o.vkind ?? 'man';
    this.flankOff = o.flank ?? 0;
    this.active = false;
    this.phase = 'off';
    this.talkT = 2 + Math.random() * 4;
    this.leaveT = 0;
    this.detourT = 0;
    this.yOff = 0;
  }
  serialize() { return null; }
  load() {}
  reset() {}

  appear(x, z, phase = 'come') {
    this.cellId = 'exterior';
    this.home.set(x, 0, z);
    Object.assign(this, { hp: this.T.hp, dead: false, aggro: true, stun: 0, cd: 0.8 + Math.random(), windup: 0, fleeT: 0, phase, active: true, detourT: 0, stuckN: 0, lastD: null, progT: 2, yOff: 0, phaseT: 0 });
    this.spawn();
    this.root.visible = true;
    this.yaw = Math.atan2(G.player.pos.x - x, G.player.pos.z - z);
    this.root.rotation.set(0, this.yaw, 0);
    if (this.collider) this.collider.on = true;
    if (!G.enemies.includes(this)) G.enemies.push(this);
  }
  vanish() {
    this.active = false;
    this.phase = 'off';
    this.aggro = false;
    this.root.parent?.remove(this.root);
    if (this.collider) this.collider.on = false;
    const i = G.enemies.indexOf(this);
    if (i >= 0) G.enemies.splice(i, 1);
  }
  seen() {
    const P = G.player;
    if (!G.cells.current?.exterior) return false;
    const dx = this.pos.x - P.pos.x, dz = this.pos.z - P.pos.z, d = Math.hypot(dx, dz);
    if (d > 70) return false;
    if (d < 12) return true;
    return (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / d > 0.3;
  }
  say(text, dur = 3.2) {
    if (!text) return;
    this.talkT = 5 + Math.random() * 5;
    if (this.st) this.st.talk = 1.2;
    if (Math.hypot(G.player.pos.x - this.pos.x, G.player.pos.z - this.pos.z) < 32 && G.cells.current?.exterior) G.ui?.subtitle(this.name, text, dur);
    G.audio?.mumble(this.voice, text, this.pos, this.vkind);
  }
  lines() { return L[this.T.kind] || {}; }
  // one step, with a little feeling for obstacles (as Relu and Feri walk)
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

  // ------------------------------------------------------------ being hit
  hurt(dmg, from) {
    if (!this.active || this.dead || this.phase !== 'come') return;
    this.hp -= dmg;
    this.stun = Math.max(this.stun, 0.25);
    if (this.st) this.st.flinch = 0.9;
    G.ui?.setEnemy(this.name, Math.max(0, this.hp / this.T.hp));
    G.audio?.play('hit');
    if (from) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1; this.step(dx / l, dz / l, 1, 0.35); }
    if (this.hp <= 0) this.die();
    else if (this.T.flee && this.hp / this.T.hp < this.T.flee) this.flee('beaten');
  }
  // bare hands on somebody who does not feel them
  fistHit() {
    if (!this.active || this.phase !== 'come') return;
    this.stun = Math.max(this.stun, 0.08);
    if (this.st) this.st.flinch = 0.3;
    if (Math.random() < 0.5 || this.talkT <= 0) this.say(pick(this.lines().fist || ['(Nothing.)']), 2.6);
    this.enc.tip('fist');
  }
  // anything at all, on somebody who cannot be hurt
  immuneHit(from, armed, how) {
    if (!this.active || this.phase !== 'come') return;
    this.stun = Math.max(this.stun, this.T.kind === 'doctor' ? 1.3 : 0.3);
    if (this.st) this.st.flinch = 1;
    if (from) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1; this.step(dx / l, dz / l, 1, this.T.kind === 'doctor' ? 1.1 : 0.4); }
    const Ls = this.lines();
    if (this.T.kind === 'doctor') this.say(pick(Ls.hit), 2.6);
    else if (Math.random() < 0.5) this.say(pick(Ls.immune || ['(Nothing.)']), 2.6);
    this.enc.tip(how === 'fire' && this.T.kind !== 'doctor' ? 'fire' : this.T.kind === 'doctor' ? 'immuneDoc' : 'immune');
  }
  die() {
    this.dead = true;
    this.aggro = false;
    this.phase = 'dead';
    this.deadT = 0;
    stat('kills');
    events.emit('kill', { kind: this.T.kind, type: this.type });
    this.root.rotation.set(0, this.yaw, PI / 2);
    this.root.position.y = this.pos.y + 0.15;
    if (this.collider) this.collider.on = false;
    G.ui?.setEnemy(null);
    this.onDie?.();
  }
  flee(why) {
    if (!this.active || this.dead) return;
    this.phase = 'flee';
    this.why = why;
    this.aggro = false;
    this.windup = 0;
    this.leaveT = 3 + Math.random() * 2;
    const Ls = this.lines();
    const line = Ls[why];
    if (line && (why !== 'garlic' || Math.random() < 0.7)) setTimeout(() => this.active && this.say(pick(line), 3), Math.random() * 900);
    if (why === 'beaten') G.ui?.setEnemy(null);
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    if (!this.active || !this.cell || this.cell !== G.cells.current) return;     // inside, you are safe; they wait at the door
    const P = G.player;
    this.phaseT = (this.phaseT || 0) + dt;
    if (this.dead) { this.deadT += dt; if (this.deadT > 20 && !this.seen()) this.vanish(); return; }
    const dx = P.pos.x - this.pos.x, dz = P.pos.z - this.pos.z;
    const d = Math.hypot(dx, dz);
    this.talkT -= dt;
    if (this.special(dt, d)) return;
    if (this.stun > 0) { this.stun -= dt; this.anim.walk = 0; this.animate(dt); this.sync(); return; }
    // you are down: they lose interest
    if (P.dead && this.phase === 'come') this.flee('down');
    let speed = 0, tx = dx, tz = dz, face = true;
    const busy = P.mount || (G.mode !== 'play' && G.mode !== 'dead');
    if (this.phase === 'flee') {
      tx = -dx; tz = -dz; face = false;
      speed = this.fleeSpeed();
      this.leaveT -= dt;
      if (this.leaveT <= 0 && (d > 32 || !this.seen())) { this.gone(); return; }
    } else if (busy) {
      speed = 0;
    } else {
      this.cd -= dt;
      if (this.windup > 0) {
        this.windup -= dt;
        if (this.windup <= 0) { this.strike(d); this.cd = this.T.cd * (0.8 + Math.random() * 0.4); }
      } else if (d < this.T.reach) {
        if (this.cd <= 0) { this.windup = this.windupT(); this.onWindup(); }
      } else {
        speed = this.T.speed * this.speedK();
        // close in from different sides, not one inside the other
        if (d < 7) {
          const a = Math.atan2(-dx, -dz) + this.flankOff;
          const fx = P.pos.x + Math.sin(a) * this.T.reach * 0.8, fz = P.pos.z + Math.cos(a) * this.T.reach * 0.8;
          tx = fx - this.pos.x; tz = fz - this.pos.z;
          if (Math.hypot(tx, tz) < 0.15) { tx = dx; tz = dz; }
        }
      }
      if (this.talkT <= 0 && Math.random() < dt * 0.25) { const f = this.lines().fight; if (f) this.say(pick(f), 2.6); }
    }
    if (speed > 0) {
      if (this.detourT > 0) {
        this.detourT -= dt;
        const a = this.detourSide * 1.25, c = Math.cos(a), s = Math.sin(a);
        const rx = tx * c - tz * s, rz = tx * s + tz * c;
        tx = rx; tz = rz;
      }
      this.weave?.(dt, (v) => { tx += v[0]; tz += v[1]; }, tx, tz);
      this.step(tx, tz, speed, dt);
      if (!face) this.yaw = turn(this.yaw, this.mvYaw ?? this.yaw, dt * 6);
    }
    // are we getting anywhere? (every two seconds while coming)
    if (this.phase === 'come' && !busy) {
      this.progT -= dt;
      if (this.progT <= 0) {
        this.progT = 2;
        const gained = (this.lastD ?? d) - d;
        this.lastD = d;
        if (speed > 0 && d > this.T.reach + 1 && gained < 0.8) {
          this.stuckN = (this.stuckN || 0) + 1;
          if (this.stuckN >= 2 && !this.seen()) { this.enc.catchUp(this, d); this.stuckN = 0; this.lastD = null; }
          else { this.detourT = 1.8; this.detourSide = Math.random() < 0.5 ? -1 : 1; }
        } else this.stuckN = 0;
        // left far behind, and out of sight: they know the short cuts
        if (d > this.farD() && !this.seen()) { this.enc.catchUp(this, d); this.lastD = null; }
      }
    }
    if (face) this.yaw = turn(this.yaw, Math.atan2(dx, dz), dt * 7);
    this.anim.walk = speed;
    this.separate();
    this.animate(dt);
    this.sync();
    if (this.yOff) this.root.position.y = this.pos.y + this.yOff;
  }
  gone() { this.vanish(); }
  special() { return false; }
  speedK() { return 1; }
  fleeSpeed() { return this.T.speed * 0.75; }
  farD() { return 38; }
  windupT() { return 0.42; }
  onWindup() { G.audio?.play('swing'); }
  strike(d) {
    const P = G.player;
    if (d < this.T.reach + 0.35 && !P.dead && !P.mount) {
      this.enc.lastHit = G.time;
      P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit');
      this.onHit?.();
    }
  }
  animate(dt) {
    this.anim.t += dt;
    const st = this.st;
    st.walk = this.anim.walk > 0 ? this.anim.walk * 0.6 : 0;
    st.pose = this.pose();
    st.gait = this.gait;
    animateNPC(this.npcModel, st, dt);
    if (this.windup > 0) { const arm = this.npcModel.arms[1]; arm.pivot.rotation.x = -2.5 + (this.windupT() - this.windup) * 6; }
  }
  pose() { return 'stand'; }
}

// three of them, out of the inn at closing time, with a bottle each
class Drunk extends NightFoe {
  constructor(enc, i) {
    const D = DRUNKS[i % DRUNKS.length];
    super(enc, 'drunk' + i, 'drunk', { look: D.look, name: D.name, voice: D.voice, flank: (i - 1) * 0.9 });
    this.gait = 'drunk';
    this.wob = Math.random() * 10;
  }
  speedK() { return 0.85 + 0.25 * Math.max(0, Math.sin(this.anim.t * 0.8 + this.wob)); }
  // they come at you in a zigzag, and it slows them down less than it should
  weave(dt, add, tx, tz) {
    const l = Math.hypot(tx, tz) || 1, w = Math.sin(this.anim.t * 1.7 + this.wob) * 0.55;
    add([-tz / l * w * l * 0.25, tx / l * w * l * 0.25]);
  }
  strike(d) {
    const P = G.player;
    if (d < this.T.reach + 0.35 && !P.dead && !P.mount) {
      if (Math.random() < 0.35) { if (this.talkT <= 0 || Math.random() < 0.3) this.say(pick(L.drunk.miss), 2.4); G.audio?.play('swing'); return; }
      this.enc.lastHit = G.time;
      P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit');
      G.audio?.play('bottle');
    }
  }
  fleeSpeed() { return 3.6; }
  pose() { return this.phase === 'flee' ? 'stand' : 'stand'; }
}

// the voters of the Partidul Liberal Muncitoresc: out of the ground, arms out, slow, tireless
class Zombie extends NightFoe {
  constructor(enc, i) {
    const V = VOTERS[i % VOTERS.length];
    super(enc, 'voter' + i, 'zombie', { look: V.look, name: V.name, voice: V.voice, vkind: V.vkind, flank: (i - 1.5) * 0.7 });
    this.gait = 'zombie';
  }
  appear(x, z, phase = 'rise') {
    super.appear(x, z, phase);
    this.yOff = phase === 'rise' ? -1.8 : 0;
    this.phaseT = 0;
    if (phase === 'rise') { this.enc.dirt(x, z); G.audio?.play('dig', this.seen() ? 0.8 : 0.3); }
  }
  special(dt, d) {
    const P = G.player;
    if (this.phase === 'rise') {
      // out of the earth, a little at a time
      this.yOff = Math.min(0, -1.8 + this.phaseT * 0.85);
      if (Math.random() < dt * 6) this.enc.dirt(this.pos.x, this.pos.z, 1);
      this.anim.walk = 0; this.animate(dt); this.sync(); this.root.position.y = this.pos.y + this.yOff;
      if (this.yOff >= 0) { this.phase = 'come'; this.yOff = 0; if (Math.random() < 0.6) this.say(pick(L.zombie.rise), 3); G.audio?.play('groan', 0.7); }
      return true;
    }
    if (this.phase === 'sink') {
      this.yOff = -this.phaseT * 0.9;
      if (Math.random() < dt * 5) this.enc.dirt(this.pos.x, this.pos.z, 1);
      this.anim.walk = 0; this.animate(dt); this.sync(); this.root.position.y = this.pos.y + this.yOff;
      if (this.yOff < -1.9) this.vanish();
      return true;
    }
    // the jar of garlic zacuscă in the bag: they cannot come near it
    if (this.phase === 'come' && !P.dead && d < 5.5 && hasGarlicJar()) {
      this.enc.garlic = true;
      this.flee('garlic');
      this.stun = 0.6;
      if (this.st) this.st.flinch = 1;
      G.audio?.play('groan');
    }
    return false;
  }
  fleeSpeed() { return this.why === 'garlic' ? 2.8 : 1.6; }
  // when they leave, they leave downwards
  gone() { this.phase = 'sink'; this.phaseT = 0; this.collider && (this.collider.on = false); }
  farD() { return 30; }
  windupT() { return 0.6; }
  onWindup() { G.audio?.play('groan', 0.8); }
  onHit() { if (Math.random() < 0.3) G.audio?.play('groan', 0.6); }
  animate(dt) {
    super.animate(dt);
    // the bite: lean in, arms closing
    if (this.windup > 0) { const k = 1 - this.windup / 0.6; this.npcModel.torso.rotation.x += k * 0.35; for (const a of this.npcModel.arms) a.pivot.rotation.z *= 1 - k; }
    if (this.phase === 'sink' || this.phase === 'rise') for (const a of this.npcModel.arms) a.pivot.rotation.x = -2.6;
    if (this.why === 'garlic' && this.phase === 'flee') { const m = this.npcModel; m.arms[0].pivot.rotation.set(-2.2, 0, -0.5); m.arms[1].pivot.rotation.set(-2.2, 0, 0.5); m.arms[0].elbow.rotation.x = -1.6; m.arms[1].elbow.rotation.x = -1.6; }
  }
}

// rabid dogs: fast, foaming, and a fist only annoys them
class RabidDog extends NightFoe {
  constructor(enc, i) {
    const [c, patch] = DOGS[i % DOGS.length];
    const model = wolfModel(c, { eyes: 0xff3a1a, eyeGlow: 0xb01a08, foam: true, muzzle: 0x2a2420, patch });
    model.root.scale.setScalar(0.78);
    model.height = 0.75;
    super(enc, 'dog' + i, 'rabid', { model, name: 'Câinele Turbat', flank: (i - 1) * 1.1 });
    this.root.traverse((m) => { if (m.isMesh) m.castShadow = true; });
  }
  say() {}
  fistHit() {
    if (!this.active || this.phase !== 'come') return;
    this.stun = Math.max(this.stun, 0.06);
    G.audio?.play('growl', 0.8);
    this.enc.tip('fist');
  }
  windupT() { return 0.3; }
  onWindup() { G.audio?.play('rabidBark', 0.9); }
  strike(d) {
    const P = G.player;
    if (d < this.T.reach + 0.35 && !P.dead && !P.mount) {
      if (Math.random() < 0.3) return;
      this.enc.lastHit = G.time;
      P.hurt(this.T.dmg * (0.85 + Math.random() * 0.3), this.pos, 'hit');
    }
  }
  fleeSpeed() { return 7; }
  farD() { return 45; }
  onDie() { G.audio?.play('growl', 0.4); }
  animate(dt) {
    const a = this.anim, m = this.model;
    a.t += dt;
    const ph = a.t * (a.walk > 3 ? 15 : 7);
    const sw = a.walk > 0 ? (a.walk > 3 ? 0.75 : 0.35) : 0;
    m.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? PI : 0) + (i > 1 ? PI / 2 : 0)) * sw; });
    m.body.position.y = 0.62 + (a.walk > 3 ? Math.abs(Math.sin(ph)) * 0.07 : 0);
    m.tail.rotation.y = Math.sin(a.t * 9) * 0.15;
    m.tail.rotation.x = -0.45;                      // down, between the legs: not a happy dog
    m.head.rotation.x = this.windup > 0 ? 0.45 : Math.sin(a.t * 11) * 0.06 + 0.15;
    if (Math.random() < dt * 0.4 && this.phase === 'come') G.audio?.play(Math.random() < 0.5 ? 'growl' : 'rabidBark', Math.max(0.15, 1 - Math.hypot(G.player.pos.x - this.pos.x, G.player.pos.z - this.pos.z) / 30));
  }
}

// the ambulanțieri in pink: they do not hurt you. They take you.
class Doctor extends NightFoe {
  constructor(enc, i) {
    const D = DOCTORS[i];
    super(enc, 'doctor' + i, 'doctor', { look: D.look, name: D.name, voice: D.voice, vkind: D.vkind, flank: i ? 0.7 : -0.7 });
    this.i = i;
    // sent by the story, they are only flesh, pink flesh: they can be beaten off
    if (enc.story) this.T = { ...TYPES.doctor, hp: 85, immune: false, flee: 0.32 };
  }
  // (the story's) hit: they stagger, and below a third of their wits they run for the van
  hurt(dmg, from) {
    if (!this.enc.story) { super.hurt(dmg, from); return; }
    if (!this.active || this.dead || this.phase !== 'come') return;
    this.grabT = 0;
    this.hp = Math.max(1, this.hp - dmg);
    this.stun = Math.max(this.stun, 0.45);
    if (this.st) this.st.flinch = 1;
    G.ui?.setEnemy(this.name, Math.max(0, this.hp / this.T.hp));
    G.audio?.play('hit');
    if (from) { const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1; this.step(dx / l, dz / l, 1, 0.5); }
    if (this.talkT <= 0 || Math.random() < 0.3) this.say(pick(L.doctor.hit), 2.4);
    if (this.hp / this.T.hp < this.T.flee) this.beaten();
  }
  beaten() {
    this.phase = 'back';
    this.leaveT = 0;
    this.aggro = false;
    this.windup = 0;
    this.grabT = 0;
    this.beatenOff = true;
    G.ui?.setEnemy(null);
    setTimeout(() => this.active && this.say(pick(L.doctor.beaten), 3), 300);
  }
  special(dt, d) {
    const P = G.player;
    if (this.phase === 'aboard') return true;
    if (this.phase === 'back') {
      // back to the van, and in
      const s = this.enc.car.doorSpot(this.i);
      const tx = s.x - this.pos.x, tz = s.z - this.pos.z, dd = Math.hypot(tx, tz);
      this.leaveT += dt;
      if (dd < 0.8 || (this.leaveT > 25 && !this.seen()) || this.leaveT > 45) { this.vanish(); this.phase = 'in'; return true; }
      this.step(tx, tz, 2.2, dt);
      this.yaw = turn(this.yaw, this.mvYaw ?? this.yaw, dt * 6);
      this.anim.walk = 2.2; this.separate(); this.animate(dt); this.sync();
      return true;
    }
    // sent by the story: no catch on contact, but a grab — arms round you, a second to wriggle
    // out of it or knock them off (a hit stops it); a grab that holds is a kidnapping
    if (this.enc.story && this.phase === 'come' && !P.dead) {
      if (this.stun > 0) { this.grabT = 0; return false; }
      if (!P.mount && d < this.T.reach + 0.15) {
        if (!this.grabT) { this.grabT = 0.85; this.say(pick(L.doctor.grab), 1.6); G.audio?.play('swing'); }
        this.grabT -= dt;
        if (this.grabT <= 0) { this.grabT = 0; if (d < this.T.reach + 0.6) { this.enc.kidnap(this); return true; } }
        this.yaw = turn(this.yaw, Math.atan2(P.pos.x - this.pos.x, P.pos.z - this.pos.z), dt * 8);
        this.anim.walk = 0; this.separate(); this.animate(dt); this.sync();
        return true;
      }
      this.grabT = 0;
      return false;
    }
    if (this.phase === 'come' && !P.mount && d < this.T.reach + 0.15 && this.stun <= 0) { this.enc.kidnap(this); return true; }
    // you are down: how convenient. Straight to you, and onto the stretcher
    if (this.phase === 'come' && P.dead) {
      if (d < 1.3) { this.enc.kidnap(this); return true; }
      this.step(P.pos.x - this.pos.x, P.pos.z - this.pos.z, 2.6, dt);
      this.yaw = turn(this.yaw, this.mvYaw ?? this.yaw, dt * 6);
      this.anim.walk = 2.6; this.separate(); this.animate(dt); this.sync();
      return true;
    }
    return false;
  }
  strike() {}
  windupT() { return 0.01; }
  onWindup() {}
  farD() { return Infinity; }          // no short cuts: run, and they lose you
  pose() { return 'stand'; }
  animate(dt) {
    super.animate(dt);
    // arms out, to catch you
    if (this.phase === 'come' && this.anim.walk > 0) { const m = this.npcModel; m.arms[0].pivot.rotation.x = -1.2; m.arms[1].pivot.rotation.x = -1.25; m.arms[0].elbow.rotation.x = -0.3; m.arms[1].elbow.rotation.x = -0.3; }
  }
}

// ---------------------------------------------------------------- an encounter
class Encounter {
  constructor(sys, kind, o = {}) {
    this.sys = sys; this.kind = kind;
    this.story = !!o.story;
    this.foes = [];
    this.t = 0;
    this.done = false;
    this.tips = new Set();
    this.lastHit = -99;
  }
  start() { return false; }
  update(dt) {
    this.t += dt;
    if (G.mode === 'dead') for (const f of this.foes) f.update(dt);       // (in play, they are updated with the other enemies)
    if (this.foes.length && !this.foes.some((f) => f.active)) this.finish('gone');
  }
  tip(what) {
    if (this.tips.has(what)) return;
    this.tips.add(what);
    const T = {
      fist: this.kind === 'dogs' ? 'Bare hands against a rabid dog: it does not even blink. Any weapon will do — Mărsia\'s lead duct best of all.' : 'Your fists do nothing: they are too drunk to feel anything. Any weapon will do — a ballistic jar best of all.',
      immune: 'You cannot kill what is already dead (and still voting). Only a jar of garlic zacuscă keeps them off — or run, and stay inside until dawn.',
      immuneDoc: 'You cannot fight them off tonight: they come and go as they please, and only take. Run — they tire of chasing — or get indoors, and they give up.',
      fire: 'The flame goes straight through. They were cremated once already, some of them, and voted the year after.',
    };
    if (T[what]) G.ui?.notify(T[what], 'bad');
  }
  // out of sight and left behind: they come round another way
  catchUp(f, d) {
    const p = spawnPoint(Math.min(18, Math.max(10, d * 0.5)), { unseen: true, avoid: this.foes.filter((o) => o !== f && o.active).map((o) => o.pos) });
    f.pos.set(p.x, f.cell.col.groundAt(p.x, p.z, 0.3, 200, 400), p.z);
  }
  dawn() {
    for (const f of this.foes) {
      if (!f.active || f.dead) continue;
      if (G.cells.current?.exterior) f.flee('dawn'); else f.vanish();
    }
  }
  finish(how) {
    if (this.done) return;
    this.done = true;
    this.how = how;
    for (const f of this.foes) if (f.active) f.vanish();
    // a night cut short by a wait, a sleep or the hospital pays what was already won (and says it
    // ended); one cut short by a load or a new game pays nothing and says nothing: that game is gone
    if (!(how === 'reset' && this.silent)) this.onFinish?.(how);
    if (!this.silent) events.emit('night:end', { kind: this.kind, how, story: this.story, won: !!this.won });
  }
}

class DrunkEncounter extends Encounter {
  start() {
    const dir = G.player.yaw + (Math.random() - 0.5) * 1.2;
    const used = [];
    for (let i = 0; i < 3; i++) {
      const f = new Drunk(this, i);
      const p = spawnPoint(30 + i * 1.5, { dir, avoid: used, unseen: true });
      used.push(p);
      f.appear(p.x, p.z);
      this.foes.push(f);
    }
    setTimeout(() => this.foes[0]?.active && this.foes[0].say(pick(L.drunk.come), 3.4), 1200);
    setTimeout(() => this.foes[2]?.active && this.foes[2].say(pick(L.drunk.come), 3.4), 4800);
    G.ui.notify('Singing, broken glass, and three voices that Nea Bebe threw out of the Hanul Borcanul de Aur at closing time. They have seen you.', 'bad');
    return true;
  }
  onFinish() {
    if (this.foes.every((f) => f.why === 'beaten' || f.dead)) { G.achieve?.('drunksBeaten'); stat('drunksBeaten'); G.ui.notify('The three of them stagger off into the dark, singing something about the cup final of 1994. You are still standing, which is more than they are.'); }
  }
}

class ZombieEncounter extends Encounter {
  constructor(sys, kind, o) { super(sys, kind, o); this.dirtP = sys.dirtP; }
  dirt(x, z, n = 6) {
    const y = G.terrain.getHeight(x, z);
    for (let i = 0; i < n; i++) this.dirtP.emit(x + (Math.random() - 0.5) * 0.8, y + 0.1, z + (Math.random() - 0.5) * 0.8, (Math.random() - 0.5) * 1.5, 1.5 + Math.random() * 2, (Math.random() - 0.5) * 1.5, { life: 1.2, s0: 0.25, s1: 0.5, alpha: 0.85, color: [0.32, 0.25, 0.18], drag: 0.6, grav: -7 });
  }
  start() {
    const P = G.player;
    const near = Math.hypot(P.pos.x - CEMETERY.x, P.pos.z - CEMETERY.z) < 75;
    const used = [];
    const graves = near ? this.graves(4) : [];
    for (let i = 0; i < 4; i++) {
      const f = new Zombie(this, i);
      const p = graves[i] || spawnPoint(16 + i * 2.5, { unseen: true, avoid: used, dir: P.yaw + (i - 1.5) * 0.6 });
      used.push(p);
      f.appear(p.x, p.z, 'rise');
      f.phaseT = -i * 0.7;                      // one after another
      this.foes.push(f);
    }
    const garlic = hasGarlicJar();
    G.ui.notify((near ? 'In the cemetery, the ground breaks open, grave after grave.' : 'Behind you, the ground breaks open.') + ' The voters of the Partidul Liberal Muncitoresc are getting up, as they do before every election, and they are coming for you.' + (garlic ? ' (The jar of garlic zacuscă in your bag feels warm.)' : ''), 'bad');
    G.audio?.play('groan');
    return true;
  }
  // free ground among the graves, nearest the player first, a few metres apart
  graves(n) {
    const col = extCol(), P = G.player, out = [];
    const cand = [];
    for (let x = CEMETERY.x0; x <= CEMETERY.x1; x += 2.5) for (let z = CEMETERY.z0; z <= CEMETERY.z1; z += 2.5) {
      const jx = x + (Math.random() - 0.5) * 1.2, jz = z + (Math.random() - 0.5) * 1.2;
      const y = col.baseGround(jx, jz);
      if (col.pointBlocked(jx, jz, y + 1) || col.pointBlocked(jx + 0.4, jz, y + 1) || col.pointBlocked(jx - 0.4, jz, y + 1)) continue;
      cand.push({ x: jx, z: jz, d: Math.hypot(jx - P.pos.x, jz - P.pos.z) });
    }
    cand.sort((a, b) => a.d - b.d);
    for (const c of cand) {
      if (c.d < 6) continue;
      if (out.some((o) => Math.hypot(o.x - c.x, o.z - c.z) < 3)) continue;
      out.push(c);
      if (out.length >= n) break;
    }
    return out;
  }
  // they do not walk round: they go down here and come up there
  catchUp(f, d) {
    const p = spawnPoint(Math.min(16, Math.max(9, d * 0.45)), { unseen: true, avoid: this.foes.filter((o) => o !== f && o.active).map((o) => o.pos) });
    f.pos.set(p.x, f.cell.col.groundAt(p.x, p.z, 0.3, 200, 400), p.z);
    f.phase = 'rise'; f.phaseT = 0; f.yOff = -1.8;
    this.dirt(p.x, p.z);
    G.audio?.play('dig', 0.35);
  }
  onFinish() {
    if (this.garlic) { G.achieve?.('garlicNight'); stat('votersRepelled'); G.ui.notify('The garlic zacuscă in your bag has done what no election ever could: the voters of the Partidul Liberal Muncitoresc have gone back into the ground. The jar stays in your bag, smelling of victory.'); }
  }
}

class DogEncounter extends Encounter {
  start() {
    const dir = G.player.yaw + (Math.random() - 0.5) * 1.6;
    const used = [];
    for (let i = 0; i < 3; i++) {
      const f = new RabidDog(this, i);
      const p = spawnPoint(36 + i, { dir, avoid: used, unseen: true });
      used.push(p);
      f.appear(p.x, p.z);
      this.foes.push(f);
    }
    G.audio?.play('rabidBark');
    G.ui.notify('Barking, then growling, then foam: three rabid dogs have come out of the dark, and they have your scent.', 'bad');
    return true;
  }
  onFinish() {
    if (this.foes.every((f) => f.dead)) { G.achieve?.('dogsBeaten'); stat('rabidDogs', 3); }
  }
}

// ---------------------------------------------------------------- the black ambulance
class KidnapEncounter extends Encounter {
  start() {
    if (!G.cells.current?.exterior) return false;
    const P = G.player.pos;
    this.car = G.services?.cars?.blackAmbulance;
    if (!this.car || this.car.state !== 'off') return false;
    // a spot on the road a little way off (they get out and walk; they do not run you down)
    const best = bestSpot(P.x, P.z, ENTRY, { maxD: 140, skip: (sp) => Math.hypot(sp.x - P.x, sp.z - P.z) < 9 });
    if (!best) return false;
    const R = tripPath(best.chain, null);
    let s0 = Math.max(0, R.length - 260);
    for (let s = s0; ; s -= 20) {
      if (s <= 0) { s0 = 0; break; }
      const q = sampleAt(R, s, {});
      if (!seenAt(q.x, q.z, 140)) { s0 = s; break; }
    }
    this.spot = best.spot;
    this.car.onArrive = () => { this.arrived = true; };
    this.car.onGone = () => { this.carGone = true; };
    this.car.startOn(R, s0, { lamps: false, siren: true });
    this.foes = [new Doctor(this, 0), new Doctor(this, 1)];
    for (const f of this.foes) { f.phase = 'aboard'; f.active = false; this.car.group.add(f.root); f.root.visible = true; }
    this.seat();
    this.phase = 'coming';
    this.chaseT = 0; this.farT = 0; this.inT = 0;
    G.ui.notify('An ambulance is coming up the road: black, pitch black, from the wheels to the roof — no stripe, no name, no number, nothing flashing. Nobody called it.', 'bad');
    if (this.story) setTimeout(() => G.ui.notify('Somebody sent for you by name tonight: they are not untouchable this time. Knock them off when they grab you — a hit breaks the grab — and beat them back to their van.', 'bad'), 3500);
    return true;
  }
  // the two of them in the front seats, while it drives
  seat() {
    const T = this.car.T;
    this.foes.forEach((f, i) => {
      if (f.phase !== 'aboard') return;
      f.root.position.set((i ? -1 : 1) * Math.abs(T.seatDriver.x), this.car.D.seatY, T.seatDriver.z + 0.02);
      f.root.rotation.set(0, 0, 0);
      f.st.pose = i ? 'sit' : 'drive'; f.st.walk = 0; f.st.steer = Math.max(-1, Math.min(1, (this.car.steer || 0) * 30));
      animateNPC(f.npcModel, f.st, G.dt || 0.016);
    });
  }
  update(dt) {
    this.t += dt;
    const car = this.car;
    if (this.phase === 'coming') {
      this.seat();
      // stopped by somebody standing in the road, near enough: this will do
      if (!this.arrived && car.state === 'driving' && car.v < 0.05 && car.blockT > 1.5 && car.near(G.player.pos.x, G.player.pos.z, 30)) { car.state = 'parked'; car.sirenOn = false; this.arrived = true; }
      if (this.t > 75 && !this.arrived) { this.finish('late'); return; }
      if (this.arrived) this.getOut();
      return;
    }
    if (G.mode === 'dead') for (const f of this.foes) f.update(dt);
    if (this.phase === 'chase') {
      this.chaseT += dt;
      const P = G.player.pos;
      const nearest = Math.min(...this.foes.filter((f) => f.active).map((f) => Math.hypot(f.pos.x - P.x, f.pos.z - P.z)));
      this.farT = nearest > 55 ? this.farT + dt : 0;
      this.inT = G.cells.current?.exterior ? 0 : this.inT + dt;
      if (G.player.dead && !this.kidnapping) { const f = this.foes.find((o) => o.active && !o.beatenOff); if (f && nearest < 3) this.kidnap(f); }
      // the story's two: both beaten off, back to the van they go, and away
      if (this.story && this.foes.every((f) => f.beatenOff || !f.active)) { this.won = true; this.phase = 'back'; G.ui.setEnemy(null); return; }
      if (this.inT > 15) { this.goneQuietly(); return; }
      if (this.farT > 5 || this.chaseT > (this.story ? 240 : 90) || G.player.mount) this.giveUp();
      return;
    }
    if (this.phase === 'back') {
      if (this.foes.every((f) => f.phase === 'in' || !f.active)) this.leave();
      return;
    }
    if (this.phase === 'leaving') {
      if (this.carGone || car.state === 'off') this.finish('left');
    }
  }
  getOut() {
    this.phase = 'chase';
    this.car.lampsOn = false;
    this.foes.forEach((f, i) => {
      this.car.group.remove(f.root);
      const d = this.car.doorSpot(i);
      f.appear(d.x, d.z, 'come');
      f.cd = 1;
    });
    setTimeout(() => this.foes[0]?.active && this.foes[0].say(L.doctor.come[0], 3), 600);
    setTimeout(() => this.foes[1]?.active && this.foes[1].say(L.doctor.come[1], 3.4), 3200);
  }
  giveUp() {
    if (this.phase !== 'chase') return;
    this.phase = 'back';
    const f = this.foes.find((o) => o.active);
    if (f) f.say(pick(L.doctor.giveUp), 3);
    for (const o of this.foes) if (o.active && o.phase !== 'back') { o.phase = 'back'; o.leaveT = 0; o.aggro = false; }
  }
  // you stayed inside: off stage, they pack up and go
  goneQuietly() {
    for (const f of this.foes) if (f.active) f.vanish();
    this.car.hide();
    this.finish('left');
  }
  leave() {
    const car = this.car;
    this.phase = 'leaving';
    car.lampsOn = false; car.sirenOn = false;
    const r = chainFromRoad(car.F.x, car.F.z, car.yaw, ENTRY);
    let chain = r && !r.turn ? r.chain : null;
    if (!chain) {
      const fwd = chainFromRoad(car.F.x, car.F.z, car.yaw, this.spot.rev ? this.spot.seg.a : this.spot.seg.b);
      chain = fwd && !fwd.turn ? fwd.chain : null;
    }
    if (!chain || !chain.length) { car.state = 'leaving'; car.leaveT = 0; return; }
    car.startOn(tripPath(chain, { x: car.F.x, z: car.F.z }), 0, { leaving: true, lamps: false, siren: false });
  }
  dawn() { if (this.phase === 'chase') this.giveUp(); else if (this.phase === 'coming') this.finish('late'); }
  onFinish(how) {
    if (!this.won || how === 'kidnapped') return;
    G.flags.blackBeaten = true;
    stat('ambulanceBeaten');
    G.achieve?.('blackBeaten');
    if (!G.inventory.has('fisaInternare')) G.inventory.add('fisaInternare', 1);
    G.ui.notify('The black ambulance goes back the way it came, without its siren, without you. In the road, where Ambulanțiera Bujor stood, a pink clipboard: an admission form, with your name on it already.', 'skill');
  }
  finish(how) {
    if (this.done) return;
    super.finish(how);
    for (const f of this.foes) f.root.parent?.remove(f.root);
    if (how !== 'kidnapped' && how !== 'left' && this.car.state !== 'off' && !(this.car.state === 'leaving')) this.car.hide();
  }

  // ------------------------------------------------------------ caught
  async kidnap(by) {
    if (this.kidnapping) return;
    this.kidnapping = true;
    const P = G.player, ui = G.ui;
    by.say(pick(L.doctor.caught), 2.6);
    G.mode = 'cutscene';
    ui.closeAll();
    P.frozen = true;
    G.cutsceneUpdater = null;
    for (const f of this.foes) { f.windup = 0; f.anim.walk = 0; }
    await wait(1300);
    await ui.fadeOut(1.1);
    G.camera.rotation.z = 0;
    this.finish('kidnapped');
    G.services?.reset();
    G.taxi?.unmount?.(); G.bus?.unmount?.();
    // the night passes: half past six in the morning
    const h = G.clock.hours;
    let until = h >= 6.5 ? 24 - h + 6.5 : 6.5 - h;
    while (until >= 1) { G.clock.advance(1); G.weather.update(0.016, 1); until -= 1; }
    G.clock.advance(until);
    // the consultation, the ice, the receipt
    const fee = Math.min(G.money, Math.round((G.money * 0.35 + 50000) / 1000) * 1000);
    if (fee > 0) G.inventory.addMoney(-fee);
    G.inventory.add('bonRoz', 1, { silent: true });
    P.dead = false; P.health = Math.max(30, P.maxHealth * 0.55); P.stamina = P.maxStamina * 0.4; P.drunk = 0;
    P.crouching = false; P.height = P.standHeight; P.lookFrozen = false; P.lookTarget = null; P.mount = null; P.frozen = false;
    placeAll(true);
    this.sys.placeTub();
    G.cells.activate('exterior', { x: WAKE.x, z: WAKE.z, yaw: WAKE.yaw });
    // waking up: in the tub, looking at the sky, then sitting up (by the clock on the wall, not the frames)
    const t0 = performance.now();
    G.cutsceneUpdater = {
      update() {
        const t = (performance.now() - t0) / 1000;
        const k = Math.min(1, Math.max(0, (t - 1.4) / 2.4));
        G.camera.position.set(P.pos.x, P.pos.y + 0.55 + k * (P.eye - 0.55), P.pos.z);
        G.camera.rotation.set(0.9 * (1 - k) + 0.02, WAKE.yaw, 0.25 * (1 - k), 'YXZ');
      },
    };
    ui.showHud(true);
    if (ui.el?.sub) ui.el.sub.classList.remove('show');
    await wait(300);
    await ui.fadeIn(1.6);
    await wait(2300);
    G.cutsceneUpdater = null;
    G.camera.rotation.z = 0;
    P.yaw = WAKE.yaw; P.pitch = 0.02;
    G.mode = 'play';
    ui.relock();
    ui.setLocation('Podul cel Bun · dawn');
    ui.notify(`You wake up at dawn in a bathtub full of ice, by the Good Bridge. You count your kidneys: two. Somebody has counted them before you. On your chest, a pink receipt from a «Clinica Roz»${fee > 0 ? `; in your wallet, ${fee.toLocaleString('en-US')} lei fewer` : ''}.`, 'bad');
    setTimeout(() => G.ui.notify('A pink plaster on your arm says you have been vaccinated. Against what, the receipt says, is confidential.'), 6000);
    G.achieve?.('kidnapped');
    stat('kidnappings');
    events.emit('night:kidnapped', { fee });
    setTimeout(() => G.game?.autoSave?.('kidnapped', true), 3500);
  }
}

// ---------------------------------------------------------------- Turbo
const TURBO_V = 34;                                        // m/s: a little over two hundred on his counter, which lies
const TURBO_SPEEDS = Object.fromEntries(Object.keys(TAXI_SPEED).map((k) => [k, TURBO_V]));
const NO_TURBO = new Set(['standOut', 'standRing', 'susBay', 'provBay', 'ceaunari']);

// the chain of roads that runs into node `node` (way 'in') or out of it ('out') from far enough
// away, without coming down the player's own segment (no U-turns)
const FAR = new Map();
function farChain(node, seg, way) {
  const key = node + '|' + seg.id + '|' + way;
  if (FAR.has(key)) return FAR.get(key);
  let best = null, bl = Infinity;
  for (const k of Object.keys(NODES)) {
    if (k === node) continue;
    const ch = way === 'in' ? planTrip(k, node) : planTrip(node, k);
    if (!ch || !ch.length || ch.some((e) => e.seg === seg)) continue;
    const Lc = ch.reduce((a, e) => a + e.seg.len, 0);
    if (Lc < 150 || Lc > bl) continue;
    bl = Lc; best = ch;
  }
  FAR.set(key, best);
  return best;
}
// a run past the player: the path, and where on it the player is
export function turboRun(px, pz, dir = Math.random() < 0.5 ? 1 : -1) {
  const at = onRoad(px, pz, 0, 9);
  if (!at || NO_TURBO.has(at.seg.id)) return null;
  for (const sgn of [dir, -dir]) {
    const seg = at.seg, rev = sgn < 0;
    const entry = rev ? seg.b : seg.a, exit = rev ? seg.a : seg.b;
    const up = farChain(entry, seg, 'in'), down = farChain(exit, seg, 'out');
    if (!up || !down) continue;
    const chain = [...up, { seg, rev }, ...down];
    const pts = chainPoints(chain);
    const dx = pts[1].x - pts[0].x, dz = pts[1].z - pts[0].z, l = Math.hypot(dx, dz) || 1;
    const R = makePath(pts, { id: 'turbo', speeds: TURBO_SPEEDS, back: 6, backDir: [dx / l, dz / l], acc: 7, dec: 9, lat: 7.5 });
    const sP = nearestS(R, px, pz);
    if (sP < 140 || R.length - sP < 100) continue;
    return { R, sP, seg, dir: sgn };
  }
  return null;
}

class TurboEncounter extends Encounter {
  start() {
    if (!G.cells.current?.exterior) return false;
    this.car = G.services?.cars?.turbo;
    if (!this.car) return false;
    this.passes = 0; this.dodges = 0; this.dir = Math.random() < 0.5 ? 1 : -1;
    if (!this.newPass()) return false;
    // Iancuț at the wheel
    const def = NPCS.find((n) => n.id === 'turbo');
    this.driver = buildNPC(def.look);
    this.driver.root.traverse((m) => { if (m.isMesh) m.castShadow = false; });
    this.dst = { pose: 'drive', walk: 0, t: 0, talk: 0, look: 0 };
    this.car.group.add(this.driver.root);
    this.driver.root.position.set(Math.abs(TAXI_SEAT.x), this.car.D.seatY, TAXI_SEAT.z + 0.02);
    if (G.audio?.ready) this.music = new ManeleLoop(G.audio);
    G.ui.notify('Manele, far away, and coming fast. Somewhere on the road, a black Dacia has its lights off and its music on.', 'bad');
    return true;
  }
  newPass() {
    const P = G.player.pos;
    const run = turboRun(P.x, P.z, this.dir);
    if (!run) return false;
    this.dir = -run.dir;                          // next time, from the other end
    this.R = run.R;
    let s0 = Math.max(0, run.sP - 190);
    for (let s = s0; s > 0; s -= 15) { const q = sampleAt(this.R, s, {}); if (!seenAt(q.x, q.z, 160)) { s0 = s; break; } s0 = s; }
    this.s = s0; this.off = 0; this.passed = false; this.closest = Infinity; this.phase = 'run';
    this.clear = null; this.clearAt = -999;
    this.car.hide();
    this.car.lampsOn = false; this.car.sirenOn = false;
    this.passes++;
    this.shouted = false;
    this.pose(0);
    return true;
  }
  // whatever is on the road in the next thirty metres (the cart, a villager, the bus, a car): he
  // aims at you, but he goes round them
  avoid(want, rm) {
    const R = this.R, car = this.car;
    const near = [];
    const add = (x, z, r) => { if ((x - car.F.x) ** 2 + (z - car.F.z) ** 2 < 45 * 45) near.push([x, z, r]); };
    const cart = animals.cart;
    if (cart) { const fx = Math.sin(cart.yaw), fz = Math.cos(cart.yaw); for (const k of [0, 1.7, 3.3]) add(cart.pos.x + (cart.off || 0) + fx * k, cart.pos.z + fz * k, 0.9); }
    for (const n of G.npcs || []) if (n.cell === car.cell && !n.hidden && !n._aboard) add(n.pos.x, n.pos.z, 0.4);
    const B = G.bus;
    if (B?.F && Number.isFinite(B.F.x)) for (const q of [B.F, B.J, B.Rr]) if (q && Number.isFinite(q.x)) add(q.x, q.z, 1.4);
    if (G.taxi?.cols) for (const k of G.taxi.cols) if (Number.isFinite(k.c.cx)) add(k.c.cx, k.c.cz, 1.0);
    for (const o of Object.values(G.services?.cars || {})) if (o !== car && o.state !== 'off') for (const k of o.cols) add(k.c.cx, k.c.cz, 1.0);
    for (const [x, z, r] of near) {
      const so = nearestS(R, x, z);
      if (so < this.s - 2 || so > this.s + 32) continue;
      const q = sampleAt(R, so, {});
      const lo = (x - q.x) * -Math.cos(q.h) + (z - q.z) * Math.sin(q.h);
      const gap = car.T.W / 2 + r + 0.6;
      if (Math.abs(want - lo) >= gap) continue;
      const a = lo + gap, b = lo - gap;                                     // pass it on the right, or on the left
      const okA = a <= rm.r + 0.01, okB = -b <= rm.l + 0.01;
      want = okA && (!okB || Math.abs(a - want) < Math.abs(b - want)) ? a : okB ? b : want;
    }
    return want;
  }
  // free room on either side of the road, at arc length s (the car will not go through a fence for you)
  room(s) {
    if (this.clear && Math.abs(this.clearAt - s) < 3) return this.clear;
    const q = sampleAt(this.R, s, {}), rx = -Math.cos(q.h), rz = Math.sin(q.h), col = extCol();
    const y = G.terrain.getHeight(q.x, q.z) + 0.8;
    const side = (sg) => { let m = 0; for (let k = 0.5; k <= 7; k += 0.5) { if (col.pointBlocked(q.x + rx * k * sg, q.z + rz * k * sg, y)) break; m = k; } return Math.max(0, m - 1.0); };
    this.clear = { r: side(1), l: side(-1) };
    this.clearAt = s;
    return this.clear;
  }
  // put the car where it is: s along the path, off metres to its right
  pose(dt) {
    const q = sampleAt(this.R, this.s, this._q || (this._q = {}));
    const rx = -Math.cos(q.h), rz = Math.sin(q.h);
    const yaw = q.h + Math.atan2(this.offV || 0, Math.max(4, this.v || 4)) * -1;
    this.car.driveTo(q.x + rx * this.off, q.z + rz * this.off, yaw, this.v || 0, dt);
    this.car.group.visible = G.cells.current === this.car.cell;
  }
  update(dt) {
    this.t += dt;
    if (!dt) return;
    const P = G.player, R = this.R;
    // the music, out of the car, louder as it comes
    const cam = G.camera.position;
    const dCam = this.car.state === 'off' ? 9999 : Math.hypot(cam.x - this.car.F.x, cam.z - this.car.F.z);
    this.music?.update(G.cells.current?.exterior ? Math.max(0, 1 - dCam / 260) ** 1.4 : 0, Math.max(0, 1 - dCam / 70));
    if (this.driver) { this.dst.steer = Math.max(-1, Math.min(1, (this.car.steer || 0) * 25)); animateNPC(this.driver, this.dst, dt); }
    if (this.phase === 'wait') {
      this.waitT -= dt;
      if (this.waitT <= 0) {
        if (this.passes >= 3 || !G.cells.current?.exterior || P.dead || P.mount || !this.newPass()) { this.finish('done'); return; }
      }
      return;
    }
    // drive: as fast as the road allows (and the road allows a lot)
    const target = Math.min(TURBO_V, sampleAt(R, Math.min(R.length, this.s + 8), {}).v + 4);
    this.v = this.v === undefined ? target : this.v + Math.max(-12 * dt, Math.min(8 * dt, target - this.v));
    // where the player is, along the way and across it (indoors: where he was)
    const outside = G.cells.current?.exterior;
    const sP = outside ? nearestS(R, P.pos.x, P.pos.z) : (this.sP ?? 0);
    const qP = sampleAt(R, sP, {});
    const lat = outside ? (P.pos.x - qP.x) * -Math.cos(qP.h) + (P.pos.z - qP.z) * Math.sin(qP.h) : 99;
    this.sP = sP;
    const along = sP - this.s;
    const tt = along / Math.max(1, this.v);
    const rm = this.room(sP);
    const want = this.avoid(Math.max(-rm.l, Math.min(rm.r, lat)), rm);
    const before = this.off;
    if (!P.dead && G.cells.current?.exterior && along > -2 && tt > 0.5) this.off += Math.max(-3.4 * dt, Math.min(3.4 * dt, want - this.off));
    else if (along < -4) this.off += Math.max(-2 * dt, Math.min(2 * dt, -this.off));
    this.offV = (this.off - before) / Math.max(1e-3, dt);
    if (!this.shouted && along > 0 && along < 70 && G.cells.current?.exterior) { this.shouted = true; this.shout(pick(L.turbo.come)); G.audio?.play('screech', 0.3); }
    // move, in small steps (he covers a lot of ground in a frame), and see what he hits
    const n = Math.max(1, Math.ceil((this.v * dt) / 0.4));
    for (let k = 0; k < n; k++) {
      this.s = Math.min(R.length - 0.5, this.s + (this.v * dt) / n);
      if (!this.passed && !P.dead && G.cells.current?.exterior && !P.mount && this.hits()) { this.hitPlayer(); break; }
    }
    this.pose(dt);
    if (Math.abs(along) < Math.abs(this.closestAlong ?? Infinity)) this.closestAlong = along;
    this.closest = Math.min(this.closest, Math.hypot(P.pos.x - this.car.F.x, P.pos.z - this.car.F.z));
    // past you: a near miss, or he is gone
    if (!this.passed && this.s > sP + 4) {
      this.passed = true;
      if (!this.hit) {
        // (a jump out of the way, on foot: a car, the bus or the taxi he cannot hit, so it is no dodge)
        if (Math.abs(lat) < 8 && G.cells.current?.exterior && !P.dead && !P.mount) {
          this.dodges++;
          stat('turboDodges');
          setTimeout(() => this.shout(pick(L.turbo.miss)), 500);
          if (this.dodges >= 3) G.achieve?.('turboDodge');
        }
      }
    }
    if (this.passed && (this.s >= R.length - 1 || (this.s > sP + 60 && !this.car.seen()))) {
      this.car.hide();
      if (this.hit || this.passes >= 3 || P.dead) {
        if (!this.hit && this.passes >= 3) setTimeout(() => G.ui.subtitle('Iancuț «Turbo»', pick(L.turbo.giveUp), 3.5), 200);
        this.finish('done');
        return;
      }
      this.phase = 'wait'; this.waitT = 6 + Math.random() * 6;
    }
  }
  // the body of the car (an oblong round the middle of the axles), against the player's circle
  hits() {
    const P = G.player.pos, car = this.car;
    const q = sampleAt(this.R, this.s, this._h || (this._h = {}));
    const fx = Math.sin(q.h), fz = Math.cos(q.h), rx = -Math.cos(q.h), rz = Math.sin(q.h);
    const Fx = q.x + rx * this.off, Fz = q.z + rz * this.off;
    const cx = Fx - fx * car.WB / 2, cz = Fz - fz * car.WB / 2;
    const a = (P.x - cx) * fx + (P.z - cz) * fz, b = (P.x - cx) * rx + (P.z - cz) * rz;
    const gy = G.terrain.getHeight(P.x, P.z);
    return Math.abs(a) < car.T.front + 0.3 && Math.abs(b) < car.T.W / 2 + 0.3 && P.y < gy + 1.4;
  }
  hitPlayer() {
    this.hit = true;
    const P = G.player;
    G.audio?.play('thud');
    G.audio?.play('screech', 0.6);
    P.shake = 1.2;
    this.lastHit = G.time;
    this.sys.cause = { kind: 'runover', t: G.time };
    P.hurt(400, null, 'runover');
    G.flags.turboHitMe = true;
    G.achieve?.('runOver');
    stat('runOver');
    setTimeout(() => this.shout(pick(L.turbo.hit), 4), 700);
  }
  shout(text, dur = 3) {
    if (!G.cells.current?.exterior) return;
    const d = Math.hypot(G.player.pos.x - this.car.F.x, G.player.pos.z - this.car.F.z);
    if (d < 120) G.ui.subtitle('Iancuț «Turbo»', text, dur);
    G.audio?.mumble(1.1, text, null, 'man');
  }
  dawn() { if (this.phase === 'wait') this.finish('done'); else this.passes = 3; }
  finish(how) {
    if (this.done) return;
    super.finish(how);
    this.music?.stop();
    this.music = null;
    if (this.driver) { this.driver.root.parent?.remove(this.driver.root); this.driver = null; }
    if (this.car.state === 'external') this.car.hide();
  }
}
const TAXI_SEAT = { x: 0.36, z: -0.12 };

const ENCOUNTERS = { black: KidnapEncounter, drunks: DrunkEncounter, zombies: ZombieEncounter, turbo: TurboEncounter, dogs: DogEncounter };

// ---------------------------------------------------------------- the system
export class NightSystem {
  constructor(cell) {
    this.cell = cell;
    this.enc = null;
    this.outT = 0;
    this.waitOut = 6 + Math.random() * 14;
    this._t = 0;
    this.tub = null;
    this.cause = null;
    // the earth thrown up by the risen
    this.dirtP = new Particles(160, { texture: 'puff', scale: 1 });
    cell.group.add(this.dirtP.points);
    G.night = this;
  }
  // which night it is: the evening's day, from ten at night to five in the morning (null by day)
  nightId() {
    const h = G.clock.hours;
    if (h >= NIGHT_FROM) return G.clock.day;
    if (h < NIGHT_TO) return G.clock.day - 1;
    return null;
  }
  // what tonight holds: the same for a given game and night, however often it is loaded
  roll(id) {
    if (G.flags.nightSeed == null) G.flags.nightSeed = Math.floor(Math.random() * 1e9);
    const rng = new RNG(`${G.flags.nightSeed}:${id}`);
    const hit = rng.next() < NIGHT_CHANCE;
    const kind = NIGHT_KINDS[Math.floor(rng.next() * NIGHT_KINDS.length)];
    const at = id * 24 + NIGHT_FROM + rng.next() * (24 - NIGHT_FROM + NIGHT_TO - 0.6);
    G.flags.night = { id, hit, kind, at, done: false };
    return G.flags.night;
  }
  // may something start now?
  canStart(kind) {
    const P = G.player;
    if (G.mode !== 'play' || !G.cells.current?.exterior || P.dead || P.mount || G.cutsceneUpdater) return false;
    if (G.flags.collectorsOut || Object.keys(G.services?.missions || {}).length) return false;
    if (G.cells.transitioning) return false;
    if (kind === 'turbo') return !!turboRun(P.pos.x, P.pos.z);
    if (kind === 'black') return G.services?.cars?.blackAmbulance?.state === 'off' && !!bestSpot(P.pos.x, P.pos.z, ENTRY, { maxD: 140, skip: (sp) => Math.hypot(sp.x - P.pos.x, sp.z - P.pos.z) < 9 });
    return true;
  }
  // ------------------------------------------------------------ the nights the story decides
  // G.flags.nightQueue: [{kind, from (the first night id it may come), why}], in order
  request(kind, why = '') {
    if (!ENCOUNTERS[kind]) return false;
    const q = G.flags.nightQueue || (G.flags.nightQueue = []);
    if (q.some((r) => r.kind === kind)) return false;
    const id = this.nightId();
    q.push({ kind, from: id ?? G.clock.day, why });
    return true;
  }
  storyFor(id) { return (G.flags.nightQueue || []).find((r) => r.from <= id) || null; }
  unqueue(kind) { const q = G.flags.nightQueue; if (q) G.flags.nightQueue = q.filter((r) => r.kind !== kind); }
  start(kind, o = {}) {
    if (this.enc) return false;
    const E = ENCOUNTERS[kind];
    if (!E) return false;
    const e = new E(this, kind, o);
    let ok = false;
    try { ok = e.start(); } catch (err) { console.error(err); ok = false; }
    if (!ok) { try { e.finish('failed'); } catch (_) { /* nothing to undo */ } return false; }
    this.enc = e;
    G.flags['nightSeen_' + kind] = true;
    if (o.story) this.unqueue(kind);
    stat('nightEncounters');
    events.emit('night:start', { kind, story: !!o.story });
    return true;
  }
  // for testing (and the curious): start one now, whatever the dice say (story: as the story would)
  force(kind = NIGHT_KINDS[Math.floor(Math.random() * NIGHT_KINDS.length)], o = {}) {
    if (this.enc) this.reset();
    if (!this.canStart(kind)) return 'cannot start ' + kind + ' here';
    return this.start(kind, o) ? 'started ' + kind : 'failed ' + kind;
  }
  get active() { return this.enc && !this.enc.done ? this.enc.kind : null; }
  update(dt) {
    this.dirtP.update(dt, null);
    this.tubCheck();
    this.parkTurbo();
    if (this.enc) {
      if (dt) { try { this.enc.update(dt); } catch (err) { console.error(err); this.enc.finish('error'); } }
      // dawn: everybody home
      const h = G.clock.hours;
      if (!this.enc.done && h >= NIGHT_TO + 0.4 && h < NIGHT_FROM && !this.enc.dawned) { this.enc.dawned = true; this.enc.dawn(); }
      if (this.enc.done) { this.lastEnc = this.enc; this.enc = null; }
      return;
    }
    this._t -= dt;
    if (this._t > 0 || !dt) return;
    this._t = 0.5;
    const id = this.nightId();
    if (id == null) { this.outT = 0; return; }
    let N = G.flags.night;
    if (!N || N.id !== id) N = this.roll(id);
    // a night the story has decided: not the dice's, and early (from a quarter past ten)
    if (!N.done) {
      const S = this.storyFor(id);
      if (S && N.story !== S.kind) { N.hit = true; N.kind = S.kind; N.story = S.kind; N.at = Math.min(N.at, id * 24 + NIGHT_FROM + 0.25); }
      else if (!S && N.story) { N.story = null; }
    }
    if (!N.hit || N.done || G.clock.abs() < N.at) return;
    if (!this.canStart(N.kind)) { this.outT = 0; return; }
    this.outT += 0.5;                                  // a little while out of doors first
    if (this.outT < (N.story ? Math.min(this.waitOut, 8) : this.waitOut)) return;
    if (this.start(N.kind, { story: !!N.story })) { N.done = true; this.outT = 0; this.waitOut = 6 + Math.random() * 14; }
  }
  // the cause of a death a moment ago, if it was the night's doing
  deathCause() {
    if (this.cause && G.time - this.cause.t < 8) return this.cause.kind;
    for (const e of [this.enc, this.lastEnc]) if (e && G.time - e.lastHit < 8) return e.kind;
    return null;
  }
  deathLine() {
    const k = this.deathCause();
    const L2 = k && NIGHT_DEATH_LINES[k];
    return L2 ? L2[Math.floor(Math.random() * L2.length)] : null;
  }
  // a load, a new game, a night's sleep, the hospital: whatever was under way is over
  reset(o = {}) {
    if (this.enc) { this.lastEnc = null; this.enc.silent = !!o.silent; try { this.enc.finish('reset'); } catch (err) { console.error(err); } this.enc = null; }
    if (this.tub && G.time - this.tub.placed > 2) this.removeTub();
  }

  // ------------------------------------------------------------ the bathtub of ice, by the bridge
  placeTub() {
    this.removeTub();
    const x = WAKE.x, z = WAKE.z, y = G.terrain.getHeight(x, z);
    const g = buildPropGroup((W) => {
      PR.trough(W);
      const p = W.p;
      for (let i = 0; i < 16; i++) p.box('glass', 0.15, 0.12, 0.15, (Math.random() - 0.5) * 1.15, 0.5 + Math.random() * 0.05, (Math.random() - 0.5) * 0.38, { ry: Math.random() * 3, rx: Math.random() * 0.6, color: 0xf0f8ff, cast: false });
      p.box('paint', 1.42, 0.012, 0.52, 0, 0.568, 0, { color: 0xc8dce4, cast: false });
    });
    g.position.set(x, y, z);
    g.rotation.y = WAKE.yaw + PI / 2;
    this.cell.group.add(g);
    this.tub = { g, day: G.clock.day, placed: G.time };
  }
  removeTub() { if (this.tub) { this.tub.g.parent?.remove(this.tub.g); this.tub = null; } }
  tubCheck() {
    if (!this.tub) return;
    const P = G.player.pos;
    if (G.time - this.tub.placed > 10 && (G.clock.day !== this.tub.day || (G.cells.current?.exterior && Math.hypot(P.x - WAKE.x, P.z - WAKE.z) > 120))) this.removeTub();
  }

  // ------------------------------------------------------------ Turbo's Dacia at the camp, by day
  parkTurbo() {
    const car = G.services?.cars?.turbo;
    if (!car) return;
    const h = G.clock.hours;
    const home = h >= NIGHT_TO && h < NIGHT_FROM && !(this.enc && this.enc.kind === 'turbo');
    if (home && car.state === 'off') car.parkAt(TURBO_PARK.x, TURBO_PARK.z, TURBO_PARK.yaw);
    else if (!home && car.state === 'parked') car.hide();
  }
}

// the lines for the death screen (ui/screens.js)
export const NIGHT_DEATH_LINES = {
  drunks: ['Three drunkards and one bottle each. The bottles survived.', 'Fane Pahar says he loves you. He says it to the bottle, too.'],
  zombies: ['The voters of the Partidul Liberal Muncitoresc have voted. Unanimously. On you.', 'Bitten by the electoral roll.'],
  dogs: ['Rabid dogs. Somewhere, a vet sighs and reaches for the big needle.', 'The dogs of the night have eaten well.'],
  runover: ['Iancuț «Turbo» did not see you. He had his sunglasses on. At night.', 'Two hundred on the counter. You, on the bonnet. Him, already in Bacău.'],
};

void THREE;
