// THE EMERGENCY SERVICES. Telephone 22-22-22, 33-33-33, 44-44-44 or 55-55-55 (systems/
// phone.js) and, when there is something to come for, they come: from town, over the Good
// Bridge, along the roads Taxi Caxi knows, lamps flashing, siren going; they stop on the road
// nearest to the trouble, get out, do what they came for, get back in and drive off.
//  · Poliția, when Relu and Feri of Bank-Cor are beating you (Agent-șef Bulă will not help:
//    they are his cousins): two policemen arrest them and take them away. With nobody left to
//    collect, Bank-Cor goes bankrupt, and your debt with it.
//  · Salvarea, when you are down: the ambulance takes you to the Spitalul Municipal in Cucuieții din Deal, the capital of Urlați county (UR)
//    (world/hospital.js), and you come back on the bus.
//  · Pompierii, when Nea Tache burns his rubbish at night: they put it out, fine him, and do
//    not tell the police — Agent-șef Bulă never finds out who it was.
//  · Jandarmeria, when the Liga Anti-Roșie marches on a Saturday: four gendarmes with shields
//    and truncheons, and the protest is over for the day.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { ServiceCar } from '../entities/serviceCar.js';
import { SERVICE_CARS } from '../world/serviceModels.js';
import { bestSpot, chainFromRoad } from '../world/parking.js';
import { tripPath, planTrip } from '../world/taxiNet.js';
import { sampleAt } from '../world/busRoute.js';
import { localRoute, detoursTo, solidFor } from '../engine/localroute.js';
import { TRASH_FIRE, ROADS, LOCATIONS } from '../world/layout.js';
import { protestOn } from '../world/protest.js';
import { Particles } from '../engine/particles.js';

const PI = Math.PI;
export const CREWS = { police: ['pol1', 'pol2'], ambulance: ['med2', 'med1'], fire: ['pom1', 'pom2'], gendarmes: ['jan1', 'jan2', 'jan3', 'jan4'] };
const ENTRY = 'bridge';                 // from the far end of the bridge: the crews come over the rubble in the tunnel on foot (over
                                        // the heap the gendarmes let through nobody else) and take the cars the county keeps on this side
const APPROACH = { police: 340, ambulance: 260, fire: 300, gendarmes: 300 };
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const here = (npc) => npc && G.cells.current === npc.cell && !npc.hidden;
function say(npc, text, r = 38) {
  if (!npc || npc.hidden || npc.cell !== G.cells.current) return;
  if (Math.hypot(G.player.pos.x - npc.pos.x, G.player.pos.z - npc.pos.z) < r) npc.say(text, { force: true });
}
// can the player see (x, z)?
function seenAt(x, z, far = 140) {
  if (!G.cells.current?.exterior) return false;
  const P = G.player, dx = x - P.pos.x, dz = z - P.pos.z, d = Math.hypot(dx, dz);
  if (d > far) return false;
  if (d < 25) return true;
  return (dx * -Math.sin(P.yaw) + dz * -Math.cos(P.yaw)) / d > 0.25;
}

// ---------------------------------------------------------------- the crew, in and out of the car
function board(npc) {
  if (!npc) return;
  npc._aboard = true; npc.hidden = true; npc.root.visible = false; npc.path = null; npc.frozen = false;
  npc.root.rotation.x = 0;
  if (npc.collider) npc.collider.on = false;
}
function seat(car, npc, i) {
  if (!npc) return;
  if (i > 1) { board(npc); return; }
  const T = car.T, side = i === 0 ? 1 : -1;
  const p = car.at(side * Math.abs(T.seatDriver.x), car.D.seatY, T.seatDriver.z + 0.02);
  npc._aboard = true;
  if (npc.cell !== car.cell) npc.moveToCell(car.cell);
  npc.pos.copy(p);
  npc.yaw = npc.baseYaw = npc.targetYaw = car.yaw;
  npc.st.pose = i === 0 ? 'drive' : 'sit'; npc.st.walk = 0; npc.st.steer = Math.max(-1, Math.min(1, (car.steer || 0) * 30));
  npc.hidden = false; npc.root.visible = car.group.visible; npc.path = null;
  if (npc.collider) npc.collider.on = false;
  npc.syncTransform();
  npc.root.rotation.order = 'YXZ'; npc.root.rotation.x = -(car.pitch || 0);
}
function getOut(car, npc, i) {
  if (!npc) return;
  const d = car.doorSpot(i);
  npc._aboard = false;
  npc.hidden = false; npc.root.visible = true; npc.root.rotation.x = 0;
  npc.place('exterior', d.x, d.z, car.yaw + (i % 2 ? -PI / 2 : PI / 2), 'stand');
  npc.path = null; npc.frozen = false; npc.targetYaw = undefined;
  if (npc.collider) npc.collider.on = true;
  npc._speed0 = npc._speed0 ?? npc.speed;
}
// walk (or run) somewhere, round whatever is in the way
function walkTo(npc, x, z, o = {}) {
  if (!npc || npc.hidden) return;
  const end = { x, z, wait: o.wait ?? 999, pose: o.pose || 'stand', yaw: o.yaw };
  const route = localRoute(npc.cell.col, npc.pos, end, { r: npc.radius * 0.95, y: npc.pos.y, ignore: npc.collider });
  npc.path = [...detoursTo(route), end]; npc.pathIdx = 0; npc.waitT = 0; npc.targetYaw = undefined;
  npc.st.pose = 'stand';
  npc.speed = (npc._speed0 ?? npc.speed) * (o.run ? 1.6 : 1);
}
const reached = (npc, x, z, r = 0.6) => !!npc && (Math.hypot(npc.pos.x - x, npc.pos.z - z) < r || (npc.path && npc.pathIdx === npc.path.length - 1 && npc.waitT > 100 && Math.hypot(npc.pos.x - x, npc.pos.z - z) < 2.5));
// a free spot a step from somebody (or something), the one easiest to get to
function besideSpot(from, who, r = 0.9) {
  const col = G.cells.get('exterior').col;
  let best = null, bs = Infinity;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    const x = who.x + Math.sin(a) * r, z = who.z + Math.cos(a) * r;
    const y = col.baseGround(x, z);
    if (solidFor(col, x, z, y, 0.3)) continue;
    const s = Math.hypot(x - from.x, z - from.z);
    if (s < bs) { bs = s; best = { x, z }; }
  }
  return best || { x: who.x + (from.x - who.x) / (dist(from, who) || 1) * r, z: who.z + (from.z - who.z) / (dist(from, who) || 1) * r };
}

// ---------------------------------------------------------------- a call-out
class Mission {
  constructor(svc, kind, target) {
    this.svc = svc; this.kind = kind; this.target = target;
    this.car = svc.cars[kind];
    this.crew = CREWS[kind].map((id) => G.npcById(id));
    this.phase = 'coming';
    this.t = 0; this.pt = 0;
  }
  status() { return this.phase === 'coming' ? 'coming' : this.phase === 'leaving' || this.phase === 'done' ? 'leaving' : 'there'; }
  // the way from the bridge to the road nearest the trouble, entered half way along it out of
  // sight (they were already on their way)
  start() {
    const best = bestSpot(this.target.x, this.target.z, ENTRY, { maxD: 1200, skip: this.skipSpot ? (sp) => this.skipSpot(sp) : null });
    if (!best) return false;
    const R = tripPath(best.chain, null);
    let s0 = Math.max(0, R.length - (APPROACH[this.kind] || 300));
    for (let s = s0; ; s -= 20) {
      if (s <= 0) { s0 = 0; break; }
      const q = sampleAt(R, s, {});
      if (!seenAt(q.x, q.z)) { s0 = s; break; }
    }
    this.spot = best.spot;
    this.car.onArrive = () => { this.phase = 'arrived'; };
    this.car.onGone = () => { this.phase = 'done'; for (const n of this.crew) board(n); };
    this.car.startOn(R, s0);
    this.crew.forEach((n, i) => seat(this.car, n, i));
    return true;
  }
  update(dt) {
    this.t += dt; this.pt += dt;
    const car = this.car;
    if (this.phase === 'coming') { this.crew.forEach((n, i) => seat(car, n, i)); return; }
    if (this.phase === 'arrived') { this.phase = 'there'; this.pt = 0; this.arrive(); return; }
    if (this.phase === 'there') { this.there(dt); return; }
    if (this.phase === 'back') { this.back(dt); return; }
    if (this.phase === 'leaving') { this.crew.forEach((n, i) => seat(car, n, i)); }
  }
  arrive() {}
  there() {}
  // everybody back to the car, and off
  goBack() {
    this.phase = 'back'; this.pt = 0;
    this.crew.forEach((n, i) => { if (n && !n._aboard) { const d = this.car.doorSpot(i); walkTo(n, d.x, d.z); } });
  }
  back() {
    let all = true;
    this.crew.forEach((n, i) => {
      if (!n || n._aboard) return;
      const d = this.car.doorSpot(i);
      if (reached(n, d.x, d.z, 0.7) || (this.pt > 25 && !n.visibleToPlayer()) || this.pt > 45) board(n); else all = false;
    });
    if (all) this.leave();
  }
  leave() {
    const car = this.car;
    this.phase = 'leaving';
    this.crew.forEach((n, i) => seat(car, n, i));
    for (const n of this.crew) if (n) n.speed = n._speed0 ?? n.speed;
    // on along the road the way it faces, and gone once out of sight
    const r = chainFromRoad(car.F.x, car.F.z, car.yaw, ENTRY);
    let chain = r && !r.turn ? r.chain : null;
    if (!chain) {
      const fwd = chainFromRoad(car.F.x, car.F.z, car.yaw, this.spot.rev ? this.spot.seg.a : this.spot.seg.b);
      chain = fwd && !fwd.turn ? fwd.chain : null;
    }
    if (!chain || !chain.length) {
      // nowhere to go on to without turning round in the road: it waits where it is until nobody looks
      if (!car.R) { car.hide(); this.phase = 'done'; return; }
      car.state = 'leaving'; car.leaveT = 0; car.lampsOn = false; car.sirenOn = false;
      return;
    }
    car.startOn(tripPath(chain, { x: car.F.x, z: car.F.z }), 0, { leaving: true });
  }
  // all at once (nobody to see it, or the clock has jumped): the outcome, and away. A load or a new
  // game (quiet) ends it with no outcome at all: that game is gone, and nothing of it may land in the next
  finish(o = {}) {
    if (!o.quiet) this.resolve?.();
    for (const n of this.crew) { if (n) { board(n); n.speed = n._speed0 ?? n.speed; } }
    this.car.hide();
    this.phase = 'done';
  }
}

// ---------------------------------------------------------------- 22-22-22: the patrol
class PoliceMission extends Mission {
  men() { return (G.bank?.men || []).filter((m) => m.active && m.phase !== 'off'); }
  arrive() {
    const car = this.car;
    // the player is not out here (the men wait at a door, frozen): it all happens off stage
    if (!G.cells.current?.exterior) { this.finish(); G.ui.notify('Outside: a siren, two doors, «Poliția! Hands up!», two more doors, the siren again. Through the window, the patrol car drives away with Relu and Feri in the back.'); return; }
    this.crew.forEach((n, i) => getOut(car, n, i));
    say(this.crew[0], pick(['Poliția! Nobody move!', 'Poliția! Stay where you are! All of you!']), 60);
    const men = this.men().filter((m) => m.phase === 'arrive' || m.phase === 'fight');
    this.pairs = [];
    men.forEach((m, k) => this.pairs.push({ cop: this.crew[k % 2], man: m, st: 'chase', t: 0 }));
    if (!this.pairs.length) { this.sub = 'nobody'; setTimeout(() => say(this.crew[1], pick(['Where are they? Nobody. Again.', 'They ran. Or they were never here. We write «never here».']), 50), 1800); }
  }
  there(dt) {
    if (this.sub === 'nobody') { if (this.pt > 6) this.goBack(); return; }
    let done = true;
    for (const p of this.pairs) {
      const { cop, man } = p;
      p.t += dt;
      if (!cop || p.st === 'in') continue;
      done = false;
      if (!man.active || man.phase === 'beaten' || man.phase === 'leave' || man.phase === 'off') { p.st = 'in'; continue; }
      if (p.st === 'chase') {
        if (p.t > 0.8 || !cop.path) { p.t = 0; const s = besideSpot(cop.pos, man.pos, 1.0); walkTo(cop, s.x, s.z, { run: true }); }
        if (dist(cop.pos, man.pos) < 1.6) {
          p.st = 'escort'; p.t = 0;
          man.arrest?.(cop);
          man.say?.(man.who === 'relu' ? 'Officer, this is a misunderstanding! We are from the bank!' : 'But we have a notebook! It is all written in the notebook!', 3);
          setTimeout(() => say(cop, man.who === 'relu' ? 'And I am from the police. Hands where I can see them. And the pebble.' : 'The notebook comes with us. As evidence. Red pen and all.', 40), 2600);
          const d = this.car.doorSpot(p === this.pairs[0] ? 2 : 3);
          walkTo(cop, d.x, d.z);
        }
      } else if (p.st === 'escort') {
        const d = this.car.doorSpot(p === this.pairs[0] ? 2 : 3);
        if (dist(cop.pos, d) < 0.9 && (dist(man.pos, d) < 2.2 || p.t > 14)) {
          man.vanish(); man._aboard = true;
          G.flags[man.who + 'Arrested'] = true;
          p.st = 'in';
          const k = this.crew.indexOf(cop);
          const s = this.car.doorSpot(k);
          walkTo(cop, s.x, s.z);
        } else if (p.t > 30 && !cop.visibleToPlayer()) { cop.pos.set(d.x, cop.pos.y, d.z); }
      }
    }
    if (done && !this.saidBye) {
      this.saidBye = true;
      if (this.pairs.length) {
        G.bank?.arrested?.();
        setTimeout(() => say(this.crew[0], pick(['And you: next time, do not borrow money from a choir.', 'Done. Agent-șef Bulă gets a copy. Just the one. So he can see how it is done.']), 60), 1200);
      }
      this.byeT = this.pt;
    }
    if (this.saidBye && this.pt - this.byeT > 4) this.goBack();
  }
  resolve() {
    const men = this.men().filter((m) => m.phase === 'arrive' || m.phase === 'fight' || m.phase === 'arrested');
    if (!men.length) return;
    for (const m of men) { m.vanish(); G.flags[m.who + 'Arrested'] = true; }
    G.bank?.arrested?.();
  }
}

// ---------------------------------------------------------------- 44-44-44: the firemen
class FireMission extends Mission {
  arrive() {
    const car = this.car;
    if (!G.cells.current?.exterior) { this.finish(); G.ui.notify('Outside: a siren, a hiss, men shouting «Water!» and Nea Tache shouting louder. Then the siren again, going away.'); return; }
    const [a, b] = this.crew;
    getOut(car, a, 0); getOut(car, b, 1);
    if (!G.trashFire?.burning()) {
      // too late for the fire, not for the fine
      this.cold = true;
      say(a, 'The fire? It went out by itself? …The barrel is still warm. Nea Tache, the fine comes anyway.', 50);
      this.resolve();
      return;
    }
    say(a, 'Where is the fire? Ah, there. Udrea, the hose!', 50);
    this.fire = { x: TRASH_FIRE.x, z: TRASH_FIRE.z };
    this.stand = besideSpot(car.F, this.fire, 2.6);
    walkTo(a, this.stand.x, this.stand.z, { pose: 'hose', yaw: Math.atan2(this.fire.x - this.stand.x, this.fire.z - this.stand.z) });
    const back = car.doorSpot(2);
    walkTo(b, back.x, back.z, { pose: 'work', yaw: car.yaw + PI });
    this.spray = 0;
    this.hose = this.svc.hoseLine();
    this.water = this.svc.water();
  }
  there(dt) {
    const [a, b] = this.crew;
    const car = this.car;
    if (this.cold) { if (this.pt > 6) this.goBack(); return; }
    // the hose, from the reel at the back to the branch-pipe in his hands
    if (a && !a.hidden) {
      const reel = car.at(0.38, 1.4, car.T.back - 0.2);
      const tip = (a.model.props.nozzle || a.model.prop)?.localToWorld(new THREE.Vector3(0, 0.06, 0.03)) || new THREE.Vector3(a.pos.x, a.pos.y + 1.2, a.pos.z);
      this.svc.drawHose(reel, tip);
    }
    const atFire = a && (reached(a, this.stand.x, this.stand.z, 0.6) || this.pt > 40);
    if (!atFire) {
      if (this.pt > 26 && a && !a.visibleToPlayer()) { a.pos.set(this.stand.x, a.pos.y, this.stand.z); }
      return;
    }
    if (a && this.spray === 0) { a.path = null; a.st.pose = 'hose'; a.targetYaw = a.yaw = Math.atan2(this.fire.x - a.pos.x, this.fire.z - a.pos.z); say(b, 'Water!', 50); }
    a.st.pose = 'hose';
    this.spray += dt;
    // the water, in an arc onto the barrel
    const tip = a.model.props.nozzle?.localToWorld(new THREE.Vector3(0, -0.34, 0.03)) || new THREE.Vector3(a.pos.x, a.pos.y + 1.2, a.pos.z);
    const fy = G.terrain.getHeight(this.fire.x, this.fire.z) + 0.9;
    const dx = this.fire.x - tip.x, dz = this.fire.z - tip.z, L = Math.hypot(dx, dz) || 1, T = 0.55;
    if (this.spray < 7) for (let k = 0; k < 3; k++) this.water.emit(tip.x, tip.y, tip.z, dx / T + (Math.random() - 0.5) * 0.6, (fy - tip.y) / T + 0.5 * 6 * T + (Math.random() - 0.5) * 0.5, dz / T + (Math.random() - 0.5) * 0.6, { life: T * 1.1, s0: 0.12, s1: 0.32, alpha: 0.75, color: [0.78, 0.86, 0.95], drag: 0.05, grav: -6 });
    void L;
    if (this.spray > 2.2 && !this.steamed) { this.steamed = true; G.audio?.play('burn', 0.6); }
    if (this.spray > 2.2 && this.spray < 9 && Math.random() < 0.5) this.water.emit(this.fire.x + (Math.random() - 0.5) * 0.4, fy + 0.2, this.fire.z + (Math.random() - 0.5) * 0.4, 0, 1.2, 0, { life: 2.4, s0: 0.5, s1: 2.0, alpha: G.sky?.state?.night > 0.5 ? 0.28 : 0.42, color: G.sky?.state?.night > 0.5 ? [0.55, 0.56, 0.58] : [0.92, 0.92, 0.92], drag: 0.2 });
    if (this.spray > 4.5 && !this.out) {
      this.out = true;
      this.resolve();
      const tache = G.npcById('tache');
      say(tache, 'Who called you?! Mitică! It was Mitică! …What fine? For a barrel?!', 50);
      if (tache && !tache.hidden) { tache.path = [{ x: -33.2, z: -78.4, wait: 0, vanish: true }]; tache.pathIdx = 0; tache.waitT = 0.8; tache.frozen = false; }
      setTimeout(() => say(a, 'Done. Nea Tache: a fine, five hundred thousand, at the Primărie. And if you burn plastic again, we come with the police. …No, we will not tell them. This time.', 50), 2600);
    }
    if (this.spray > 12) { this.svc.drawHose(null); a.st.pose = 'stand'; this.goBack(); }
  }
  resolve() {
    if (G.flags.trashDoused) return;
    G.flags.trashDoused = true;
    stat('firesOut');
    // Bulă's quest: put out, and Bulă knows nothing
    if (G.quests.isActive('nightFire') && G.quests.stage('nightFire') < 30) { G.flags.trashSeen = true; G.quests.setStage('nightFire', 40); }
    events.emit('trash:doused', {});
  }
}

// ---------------------------------------------------------------- 55-55-55: the gendarmes
const PROTESTERS = ['vanatoru', 'gica', 'sofica', 'marin', 'lili'];
const FLEE = { vanatoru: [27.6, 12.2], gica: [-31, 26], sofica: [-26.5, 21.5], marin: [-23, 24.5], lili: [-28.5, 16.5] };
const SHOUTS = {
  vanatoru: ['Abuse! ABUSE! I will write to the newspaper! To ALL the newspapers!', 'Peppers, eggplant, onion… OW!'],
  gica: ['This comes from the government! I knew it! I knew it!', 'Since 1972, all of them! All the same!'],
  sofica: ['Ow! Ow, my kidneys!', 'They beat us over a vegetable!'],
  marin: ['The tomato is a fruit! OW! It is a fruit, domnule jandarm!', 'Not on the head, that is where I keep my arguments!'],
  lili: ['Film it! Somebody film it!', 'Run! The Liga is retreating strategically!'],
};
const GENDARME = ['Jandarmeria! Clear the area!', 'Move along, move along!', 'No tomatoes, no problems!', 'The demonstration is over! Go home!', 'Banner down!'];
class GendarmesMission extends Mission {
  arrive() {
    const car = this.car;
    const people = PROTESTERS.map((id) => G.npcById(id)).filter((n) => n && !n.hidden && n.slot?.protest && n.cell === G.cells.get('exterior'));
    if (!G.cells.current?.exterior || !people.length) {
      this.finish();
      if (!G.cells.current?.exterior) G.ui.notify('From the square: a siren, boots, «Clear the area!», a megaphone falling on the cobbles. Then quiet. The Liga Anti-Roșie has gone home.');
      return;
    }
    this.crew.forEach((n, i) => getOut(car, n, i));
    say(this.crew[0], GENDARME[0], 70);
    this.people = people;
    this.pairs = people.map((p, k) => ({ g: this.crew[k % this.crew.length], p, st: 'run', t: 0, hitT: 0 }));
    // the leader on his crate goes to the first two
    this.chase();
    G.audio?.play('cheer', 0.25);
  }
  chase() {
    const used = new Set();
    for (const pr of this.pairs) {
      if (pr.st !== 'run' || used.has(pr.g)) continue;
      used.add(pr.g);
      const s = besideSpot(pr.g.pos, pr.p.pos, 0.85);
      walkTo(pr.g, s.x, s.z, { run: true, pose: 'baton', yaw: Math.atan2(pr.p.pos.x - s.x, pr.p.pos.z - s.z) });
    }
  }
  there(dt) {
    if (this.fled) {
      if (this.pt - this.fledT > 5 && !this.backed) { this.backed = true; say(this.crew[1], GENDARME[3], 60); this.goBack(); }
      return;
    }
    let beating = 0;
    const busy = new Set();
    for (const pr of this.pairs) {
      pr.t += dt;
      const { g, p } = pr;
      if (pr.st === 'run') {
        if (busy.has(g)) continue;
        busy.add(g);
        if (dist(g.pos, p.pos) < 1.25) { pr.st = 'beat'; pr.t = 0; g.path = null; say(p, pick(SHOUTS[p.id] || ['Ow!']), 40); }
        else if (pr.t > 1.2) { pr.t = 0; const s = besideSpot(g.pos, p.pos, 0.85); walkTo(g, s.x, s.z, { run: true }); }
        // the others see it coming and cower where they stand
        if (dist(g.pos, p.pos) < 6) { p.frozen = true; p.st.pose = 'cower'; p.targetYaw = Math.atan2(g.pos.x - p.pos.x, g.pos.z - p.pos.z); }
      }
      if (pr.st === 'beat') {
        beating++;
        busy.add(g);
        g.path = null; g.st.pose = 'baton'; g.targetYaw = g.yaw = Math.atan2(p.pos.x - g.pos.x, p.pos.z - g.pos.z);
        p.frozen = true; p.st.pose = 'cower';
        pr.hitT -= dt;
        if (pr.hitT <= 0) {
          pr.hitT = 0.55 + Math.random() * 0.2;
          p.st.flinch = 0.8;
          const d = Math.hypot(G.player.pos.x - p.pos.x, G.player.pos.z - p.pos.z);
          if (d < 40) G.audio?.play(Math.random() < 0.5 ? 'hit' : 'slap', Math.min(1, 3 / Math.max(1, d * 0.4)));
        }
        if (pr.t > 2.5 && pr.t - dt <= 2.5) say(p, pick(SHOUTS[p.id] || ['Ow!']), 40);
        if (pr.t > 4.5) {
          // this one runs; the gendarme takes the next
          pr.st = 'done'; this.flee(p);
          const next = this.pairs.find((q) => q.st === 'run' && q.g === g);
          if (next) next.t = 2;
        }
      }
    }
    if (this.pt > 3.5 && this.pt - dt <= 3.5) say(this.crew[2], GENDARME[1], 60);
    if (this.pt > 8 && this.pt - dt <= 8) say(this.crew[3], pick(GENDARME.slice(2)), 60);
    // all beaten and gone (or the time is up): the protest is over
    if (this.pairs.every((q) => q.st === 'done') || this.pt > 40) {
      for (const pr of this.pairs) if (pr.st !== 'done') this.flee(pr.p);
      this.resolve();
      this.fled = true; this.fledT = this.pt;
      for (const g of this.crew) if (g) { g.path = null; g.st.pose = 'stand'; }
    }
  }
  flee(p) {
    const [x, z] = FLEE[p.id] || [-26, 20];
    p.frozen = false; p._leaving = true;
    p.path = [{ x, z, wait: 999, pose: 'stand' }]; p.pathIdx = 0; p.waitT = 0; p.targetYaw = undefined;
    p.st.pose = 'stand';
    p._speed0 = p._speed0 ?? p.speed;
    p.speed = 3.1;
    (this.svc.fled ||= new Set()).add(p);
    say(p, pick(SHOUTS[p.id] || ['Run!']), 40);
  }
  resolve() {
    if (G.flags.protestBroken === G.clock.day) return;
    G.flags.protestBroken = G.clock.day;
    stat('protestsBroken');
    G.achieve?.('protestBroken');
    events.emit('protest:broken', {});
  }
}

// ---------------------------------------------------------------- 33-33-33: the Salvarea
class AmbulanceMission extends Mission {
  // not on top of the one they came for, who may be lying on the road
  skipSpot(sp) {
    const P = G.player.pos, cx = sp.x - Math.sin(sp.h) * 1.24, cz = sp.z - Math.cos(sp.h) * 1.24;
    return Math.hypot(cx - P.x, cz - P.z) < 3.6;
  }
  start() {
    // inside somewhere (a cellar, the cave): they come in on foot; you hear the siren outside
    if (!G.cells.current?.exterior) { this.virtual = true; this.phase = 'virtual'; this.svc.cars.ambulance.hide(); return true; }
    const ok = super.start();
    if (ok) this.watch();
    return ok;
  }
  // the camera, lying on the ground, turns to the siren
  watch() {
    const P = G.player, cam = G.camera, mission = this;
    let yaw = cam.rotation.y, roll = cam.rotation.z || 0.9;
    G.cutsceneUpdater = {
      update(dt) {
        const car = mission.car, med = mission.crew[1];
        let L = null;
        if (med && !med.hidden && !med._aboard) L = med.pos;
        else if (car.state !== 'off' && car.near(P.pos.x, P.pos.z, 90)) L = car.F;
        if (L) {
          let want = Math.atan2(-(L.x - P.pos.x), -(L.z - P.pos.z)), d = want - yaw;
          while (d > PI) d -= PI * 2; while (d < -PI) d += PI * 2;
          yaw += d * Math.min(1, dt * 0.9);
        }
        roll += (0.55 - roll) * Math.min(1, dt * 0.5);
        cam.position.set(P.pos.x, P.pos.y + 0.32, P.pos.z);
        cam.rotation.set(0.06, yaw, roll, 'YXZ');
      },
    };
  }
  update(dt) {
    this.t += dt; this.pt += dt;
    if (this.phase === 'virtual') {
      // the siren, coming closer, from outside
      this.svc.virtualSiren(Math.min(1, this.t / 10));
      if (this.t > 11 && !this.steps) { this.steps = true; G.audio?.play('door'); G.ui.subtitle('Asistentul Florin', 'Where is he? Ah, here. Easy… easy… onto the stretcher. One, two, three!', 4); }
      if (this.t > 15) { this.svc.virtualSiren(0); this.admit(); }
      return;
    }
    super.update(dt);
    if (this.phase === 'coming' && this.t > 70) this.admit();
  }
  arrive() {
    const car = this.car;
    const [drv, med] = this.crew;
    getOut(car, med, 1); getOut(car, drv, 0);
    say(med, 'Salvarea! Where is the casualty? …Ah. That one.', 60);
    const P = G.player.pos;
    this.spot = besideSpot(med.pos, P, 1.0);
    walkTo(med, this.spot.x, this.spot.z, { run: true, pose: 'kneel', yaw: Math.atan2(P.x - this.spot.x, P.z - this.spot.z) });
    const s2 = besideSpot(drv.pos, P, 1.4);
    walkTo(drv, s2.x, s2.z, { pose: 'stand', yaw: Math.atan2(P.x - s2.x, P.z - s2.z) });
  }
  there() {
    const med = this.crew[1];
    const ok = reached(med, this.spot.x, this.spot.z, 0.7);
    if (ok && !this.kneelT) { this.kneelT = this.pt; med.st.pose = 'kneel'; say(med, 'Breathing. Good. Onto the stretcher with him. Nea Costică, the stretcher!', 30); }
    if ((this.kneelT && this.pt - this.kneelT > 3.5) || this.pt > 30) this.admit();
  }
  admit() {
    if (this.admitted) return;
    this.admitted = true;
    G.hospital?.admit({ from: 'salvare', cause: G.flags.lastDeath || null });
  }
}

const MISSIONS = { police: PoliceMission, ambulance: AmbulanceMission, fire: FireMission, gendarmes: GendarmesMission };

// ---------------------------------------------------------------- the switchboard
export class Services {
  constructor(cell) {
    this.cell = cell;
    this.cars = {};
    for (const k of Object.keys(SERVICE_CARS)) this.cars[k] = new ServiceCar(k, cell);
    this.missions = {};
    // the water and the steam, and the hose
    this.waterP = new Particles(220, { texture: 'puff', scale: 1 });
    cell.group.add(this.waterP.points);
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(14 * 3), 3));
    this.hoseObj = new THREE.Line(g, new THREE.LineBasicMaterial({ color: 0x8a1e16 }));
    this.hoseObj.frustumCulled = false;
    this.hoseObj.visible = false;
    cell.group.add(this.hoseObj);
  }
  water() { return this.waterP; }
  hoseLine() { return this.hoseObj; }
  // the hose sags between the reel and the nozzle
  drawHose(a, b) {
    const h = this.hoseObj;
    if (!a) { h.visible = false; return; }
    const pos = h.geometry.attributes.position;
    for (let i = 0; i < 14; i++) {
      const t = i / 13;
      const x = a.x + (b.x - a.x) * t, z = a.z + (b.z - a.z) * t;
      const g = G.terrain.getHeight(x, z) + 0.05;
      const line = a.y + (b.y - a.y) * t - Math.sin(t * PI) * 1.6;
      pos.setXYZ(i, x, Math.max(g, line), z);
    }
    pos.needsUpdate = true;
    h.visible = true;
  }
  status(kind) { const m = this.missions[kind]; return m ? m.status() : 'idle'; }
  // a promise made on the telephone: send them (→ 'coming', or the state of the one already out)
  request(kind) {
    if (this.missions[kind]) return this.status(kind);
    const M = MISSIONS[kind];
    if (!M) return 'none';
    const target = this.targetFor(kind);
    if (!target) return 'none';
    const m = new M(this, kind, target);
    if (!m.start()) return 'none';
    this.missions[kind] = m;
    stat('emergencyCalls');
    G.achieve?.('emergency');
    events.emit('service:sent', { kind });
    // lying on the ground: the telephone goes back in the pocket, and you wait
    if (kind === 'ambulance') setTimeout(() => { G.ui.closeAll(); G.ui.notify('The Salvarea is on its way. Lie still. You are good at it.'); }, 1400);
    return 'coming';
  }
  // where they are sent to
  targetFor(kind) {
    if (kind === 'fire') return { x: TRASH_FIRE.x, z: TRASH_FIRE.z };
    if (kind === 'gendarmes') return { x: -13.8, z: 10.4 };
    if (kind === 'police') {
      const m = (G.bank?.men || []).find((c) => c.active && (c.phase === 'arrive' || c.phase === 'fight'));
      if (m) return { x: m.pos.x, z: m.pos.z };
    }
    const c = G.cells.current;
    if (c?.exterior) return { x: G.player.pos.x, z: G.player.pos.z };
    const d = G.doorSpawns?.[c?.id] || (c?.id === 'tavern_cellar' ? G.doorSpawns?.tavern : null) || G.lastExteriorPos;
    return d ? { x: d.x, z: d.z } : { x: 0, z: 10 };
  }
  update(dt) {
    if (!dt) return;
    for (const car of Object.values(this.cars)) car.update(dt);
    for (const [k, m] of Object.entries(this.missions)) {
      try { m.update(dt); } catch (e) { console.error(e); m.finish(); }
      if (m.phase === 'done') { for (const n of m.crew) if (n && !n.hidden) board(n); delete this.missions[k]; }
    }
    this.waterP.update(dt, null);
    // the protesters who ran: their own pace again, once they are home
    if (this.fled) for (const p of [...this.fled]) if (!p.slot?.protest || p.hidden) { p.speed = p._speed0 ?? p.speed; p._leaving = false; this.fled.delete(p); }
  }
  // a siren somewhere outside, at a loudness of k (for the ambulance that comes into a house)
  virtualSiren(k) {
    const A = G.audio;
    if (!A?.ready) return;
    if (!this.vs) {
      const ctx = A.ctx;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 900;
      const g = ctx.createGain(); g.gain.value = 0;
      o.connect(lp); lp.connect(g); g.connect(A.sfxBus); o.start();
      this.vs = { o, g, t: 0 };
    }
    this.vs.t += G.dt || 0.016;
    this.vs.o.frequency.setTargetAtTime(Math.floor(this.vs.t / 0.62) % 2 ? 880 : 660, A.ctx.currentTime, 0.02);
    this.vs.g.gain.setTargetAtTime(k * 0.03, A.ctx.currentTime, 0.2);
  }
  // everything back where it belongs (a new game, a load, a night's sleep): what was under
  // way happens at once
  // o.silent: the game state is about to be replaced (a load, a new game): whatever is under way ends
  // without paying or ordering anything
  reset(o = {}) {
    for (const m of Object.values(this.missions)) { try { m.finish({ quiet: !!o.silent }); } catch (e) { console.error(e); } }
    this.missions = {};
    for (const car of Object.values(this.cars)) car.hide();
    for (const ids of Object.values(CREWS)) for (const id of ids) board(G.npcById(id));
    this.drawHose(null);
    this.virtualSiren(0);
    if (this.fled) for (const p of this.fled) { p.speed = p._speed0 ?? p.speed; p._leaving = false; }
    this.fled = null;
    G.night?.reset(o);           // (and the night's: the black ambulance, Turbo, whoever was out)
  }
  // where the one calling is, in words (for the dispatchers)
  whereName() {
    const c = G.cells.current;
    if (c && !c.exterior) return c.name;
    const P = G.player.pos;
    let best = null, bd = 9;
    for (const r of ROADS) {
      for (let i = 1; i < r.pts.length; i++) {
        const [ax, az] = r.pts[i - 1], [bx, bz] = r.pts[i];
        const dx = bx - ax, dz = bz - az, l2 = dx * dx + dz * dz || 1;
        const t = Math.max(0, Math.min(1, ((P.x - ax) * dx + (P.z - az) * dz) / l2));
        const d = Math.hypot(ax + dx * t - P.x, az + dz * t - P.z);
        if (d < bd) { bd = d; best = r.name; }
      }
    }
    let loc = null, lr = Infinity;
    for (const L of LOCATIONS) { const d = Math.hypot(P.x - L.x, P.z - L.z); if (d < L.r && L.r < lr && !L.secret) { lr = L.r; loc = L.name; } }
    if (best && loc && loc !== best) return `${best}, ${loc}`;
    return best || loc || 'somewhere near Borcanu de Jos';
  }
}

export { protestOn, planTrip };
