// HAPPENINGS: what goes on in the valley on top of the villagers' timetables.
//  · Mărsia the welder: every day there is a 15% chance that he takes the 13:00 Rodac
//    Trac down from Borcanu de Sus, walks to wherever Cip-Cip is building, gives him a
//    hiding with his slipper (about an angle grinder Cip-Cip borrowed in 2011) and takes the
//    16:00 back up. Nobody is hurt beyond his pride, and his pride is used to it.
//  · The Bean and the Mushroom Zacuscari fight with bats in the square on Wednesdays and
//    Fridays, from ten to one; the rest of the week they are in their towers.
//  · On Saturday mornings the Liga Anti-Roșie marches in the square and chants.
import * as THREE from 'three';
import { G } from '../game.js';
import { CIP_SPOTS, MARSIA_SPOTS, SUS_TO_ATELIER } from '../world/santier.js';
import { PROTEST, protestOn, isSaturday } from '../world/protest.js';
import { solidFor, clearLine, localRoute, detoursTo } from '../engine/localroute.js';

export { protestOn, isSaturday };
export const MARSIA_CHANCE = 0.15;
const PI = Math.PI;
const say = (npc, text, r = 30) => { if (npc && !npc.hidden && npc.cell === G.cells.current && Math.hypot(G.player.pos.x - npc.pos.x, G.player.pos.z - npc.pos.z) < r) npc.say(text, { force: true }); };
const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
const heard = (pos, r) => G.cells.current?.exterior && Math.hypot(G.player.pos.x - pos.x, G.player.pos.z - pos.z) < r;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ============================================================ Mărsia
// The dice, once a day (kept in the save, so a reload does not reroll the day).
export function marsiaComesToday() {
  const d = G.clock?.day ?? 1;
  const f = G.flags;
  // not on Sunday: there is no one o'clock bus down on Sundays, and he is at the Liturgy anyway
  if (G.clock?.weekday === 'Duminică') return false;
  // once he knows that the boy is his, he comes down on Sundays, for lunch, and leaves the slipper in the bag
  if (f.mesteriUnited) return false;
  if (f.marsiaForce === d) return true;
  if (!f.marsiaRoll || f.marsiaRoll.day !== d) f.marsiaRoll = { day: d, hit: Math.random() < MARSIA_CHANCE };
  return f.marsiaRoll.hit;
}
export function cipBeatenToday() { return G.flags.cipBeaten === (G.clock?.day ?? 1); }

// The Rodac Trac cycles: down from Sus at 13:00 is cycle 3, up from the Autogara at 16:00 is cycle 5.
const DOWN = 3, UP = 5;
// Where is Mărsia in today's trip? Follows the real bus, so he gets off when it stops.
export function marsiaStage() {
  if (!marsiaComesToday()) return 'none';
  const B = G.bus;
  if (!B?.phase) return 'none';
  // the timetable itself, not the bus's last frame: right even straight after a sleep
  const st = B.phase(G.clock.abs() - (B.delay || 0));
  const h = G.clock.hours, d = G.clock.day, k = st.kind, c = st.c;
  if (h < 11.5 || h >= 18.5) return 'none';
  const f = G.flags;
  if ((k === 'out' || k === 'sus') && c === DOWN) return h >= 12.35 ? (f.marsiaBoarded === d ? 'rideDown' : 'waitSus') : 'none';
  if (k === 'in' && c === DOWN) return 'rideDown';
  if (k === 'jos' && c === DOWN && st.since * B.rph < 2.6) return 'rideDown';       // the doors are not open yet
  if ((k === 'jos' && c === DOWN) || ((k === 'out' || k === 'sus' || k === 'in') && c === DOWN + 1)) return f.marsiaDone === d || h > 15.6 ? 'waitBus' : 'visit';
  if (k === 'jos' && c === DOWN + 1) return f.marsiaBoardedUp === d ? 'rideUp' : 'waitBus';
  if (k === 'out' && c === UP) return 'rideUp';
  if (k === 'sus' && c === UP) return 'walkHome';
  return 'none';
}

// where he steps off the bus (the front door, a step away from it)
const _d = new THREE.Vector3();
export function busDoor() {
  const B = G.bus;
  if (!B?.doorPoint) return { x: 10.7, z: 150.3 };
  B.doorPoint(_d);
  return { x: _d.x, z: _d.z };
}

// The road from the Autogara to the building site on the main road, and back.
export const VISIT_IN = [[9.6, 146.4, 0.05], [7.4, 142.6, 0.05], [4.7, 137.5, 0.05], [4.4, 126, 0.05], [4.6, 108, 0.05], [5.0, 94, 0.05], [7.6, 90.2, 0.05], [CIP_SPOTS.brick.gate.x, CIP_SPOTS.brick.gate.z, 999]];
// the visit starts again from the bus door whenever its slot is (re)applied
export function visitStart() { V.sub = null; BEAT.phase = 'none'; }
export const AUTOGARA_BENCH = { x: 14.95, z: 155.25, faceTo: [14.95 - 0.825 * 4, 155.25 - 0.565 * 4] };
const VISIT_OUT = [[CIP_SPOTS.brick.gate.x, CIP_SPOTS.brick.gate.z], [7.4, 91], [5.0, 95], [4.6, 108], [4.4, 126], [4.8, 137.8], [8.0, 143.5], [11.6, 149.0], [AUTOGARA_BENCH.x, AUTOGARA_BENCH.z]];

const LINES = {
  call: ['CIP-CIP!', 'CIP-CIIIIP!'],
  beat: ['Where is my angle grinder?!', 'Since 2011, Cip-Cip! SINCE 2011!', 'And the discs! And the chuck key!', '«Tomorrow, tomorrow»… TOMORROW IS TODAY!', 'There! Something to remember me by!', 'And that is for the welding on the gate, which you never paid for!'],
  done: ['And bring it back. Box and all.', 'Next time I come with both slippers.', 'Done. I have a gate to weld.'],
  cipAlarm: ['Mărsia?! What… what a pleasant surprise…', 'Mărsia, wait, I can explain! I have an explanation!', 'Mărsiaaa… I was just thinking about you!'],
  cipBeat: ['Ow! I will bring it tomorrow! Tomorrow!', 'Not on the head, that is where I keep the plans!', 'Ow! I said tomorrow!', 'Not in front of the clients!'],
  cipAfter: ['…He is an exceptional craftsman.', 'Next week I finish the house. And I take the grinder back then too.', 'That was just a discussion. Between professionals.'],
};

// what is going on between the two of them, this visit
export const BEAT = { phase: 'none', t: 0, line: 0, hitT: 0, marsia: null, said: {} };

// Mărsia's own update (NPC def.update): the walk in, the chase, the beating, the walk out.
export const V = { sub: null, day: -1, t: 0, spot: null, cipAt: null };
export function marsiaUpdate(npc, dt) {
  const tag = npc.slot?.marsia;
  const day = G.clock.day;
  if (tag === 'waitSus' || tag === 'waitBus') {
    // a few real seconds before the bus leaves, he gets on it
    const B = G.bus, st = B?.state;
    const leaving = st && ((tag === 'waitSus' && st.kind === 'sus' && st.c === DOWN) || (tag === 'waitBus' && st.kind === 'jos' && st.c === DOWN + 1)) && st.left * B.rph < 9;
    if (leaving) {
      const door = busDoor();
      if (!npc._boarding) { npc._boarding = true; npc.path = [{ x: door.x, z: door.z, wait: 999, pose: 'stand' }]; npc.pathIdx = 0; npc.waitT = 0; npc.st.pose = 'stand'; }
      else { npc.path[0].x = door.x; npc.path[0].z = door.z; }
      if (dist(npc.pos, door) < 0.9 || st.left * B.rph < 1.5) {
        if (tag === 'waitSus') G.flags.marsiaBoarded = day; else G.flags.marsiaBoardedUp = day;
        npc._boarding = false;
        const s = npc.slotFor(G.clock.hours);
        npc.applySlot(s, true);
      }
    } else npc._boarding = false;
    return;
  }
  if (tag !== 'visit') { V.sub = null; return; }
  if (V.day !== day || !V.sub) { V.day = day; V.sub = 'in'; V.t = 0; V.spot = null; BEAT.phase = 'none'; BEAT.marsia = npc; BEAT.said = {}; }
  V.t += dt;
  const cip = G.npcById('cipcip');
  const cipHere = cip && !cip.hidden && cip.cell === npc.cell && cip.slot?.site === 'brick';
  switch (V.sub) {
    case 'in': {
      const vas = G.npcById('vasile');
      if (vas && !BEAT.said.vasile && dist(npc.pos, vas.pos) < 5) { BEAT.said.vasile = true; say(vas, 'Mărsia. Coming down from Sus. Somebody owes somebody something.', 22); }
      const g = CIP_SPOTS.brick.gate;
      if (dist(npc.pos, g) < 0.8 || (!cipHere && V.t > 240)) {
        if (!cipHere) { V.sub = 'out'; startPath(npc, VISIT_OUT, 'sit', AUTOGARA_BENCH); break; }
        V.sub = 'chase'; V.t = 0;
        say(npc, pick(LINES.call), 40);
        BEAT.phase = 'alarm'; BEAT.t = 0;
        chaseTo(npc, cip);
      }
      break;
    }
    case 'chase': {
      if (!cipHere) { V.sub = 'out'; BEAT.phase = 'none'; startPath(npc, VISIT_OUT, 'sit', AUTOGARA_BENCH); break; }
      const dx = npc.pos.x - cip.pos.x, dz = npc.pos.z - cip.pos.z, l = Math.hypot(dx, dz) || 1;
      // he stands still (fear does that), but if he has moved, Mărsia looks again
      if (!V.spot || Math.hypot(cip.pos.x - V.cipAt.x, cip.pos.z - V.cipAt.z) > 0.6) chaseTo(npc, cip);
      if (!BEAT.said.alarm && l < 9) { BEAT.said.alarm = true; say(cip, pick(LINES.cipAlarm)); }
      const there = Math.hypot(npc.pos.x - V.spot.x, npc.pos.z - V.spot.z) < 0.45;
      if ((l < 1.2 || there) && !cip.talking) {
        V.sub = 'beat'; V.t = 0; BEAT.phase = 'beat'; BEAT.t = 0; BEAT.hitT = 0.3; BEAT.line = 0;
        npc.path = [{ x: npc.pos.x, z: npc.pos.z, wait: 999, pose: 'beat', yaw: Math.atan2(-dx, -dz) }]; npc.pathIdx = 0; npc.waitT = 0;
        npc.st.pose = 'beat';
      } else if (V.t > 14 && (!npc.visibleToPlayer() || V.t > 30)) {
        // whatever is in the way, Mărsia gets there (unseen, if at all possible)
        npc.pos.x = V.spot.x; npc.pos.z = V.spot.z;
        npc.pos.y = npc.cell.col.groundAt(V.spot.x, V.spot.z, 0.25, npc.pos.y + 0.5, 1.5, npc.collider);
      }
      break;
    }
    case 'beat': {
      npc.st.pose = 'beat';
      npc.targetYaw = Math.atan2(cip.pos.x - npc.pos.x, cip.pos.z - npc.pos.z);
      BEAT.t = V.t;
      BEAT.hitT -= dt;
      if (BEAT.hitT <= 0) {
        BEAT.hitT = 0.6;
        if (heard(npc.pos, 30)) {
          const d = Math.hypot(G.player.pos.x - npc.pos.x, G.player.pos.z - npc.pos.z);
          G.audio?.play('slap', Math.min(1, 2.6 / Math.max(1, d * 0.5)));
          if (Math.random() < 0.3) G.audio?.play('hurt', Math.min(0.5, 1.2 / Math.max(1, d * 0.6)));
        }
        if (cip) cip.st.flinch = 0.6;
      }
      // Mărsia talks, Cip-Cip answers
      const k = Math.floor(V.t / 3.2);
      if (k !== BEAT.line) { BEAT.line = k; if (k % 2) say(cip, pick(LINES.cipBeat)); else say(npc, pick(LINES.beat)); }
      if (V.t > 14) {
        V.sub = 'out'; BEAT.phase = 'after'; BEAT.t = 0;
        G.flags.cipBeaten = day;
        G.stats.cipBeatings = (G.stats.cipBeatings || 0) + 1;
        if (heard(npc.pos, 30)) G.achieve?.('papuc');           // you were there
        say(npc, pick(LINES.done), 40);
        startPath(npc, VISIT_OUT, 'sit', AUTOGARA_BENCH);
      }
      break;
    }
    case 'out': {
      const end = AUTOGARA_BENCH;
      if (dist(npc.pos, end) < 0.6) G.flags.marsiaDone = day;
      break;
    }
  }
}
// Where to stand to give him what he has coming: a free spot a step from him, the one
// Mărsia can reach most directly; and the way there, round the wheelbarrow and the sand.
function approachSpot(npc, cip) {
  const col = npc.cell.col, r = npc.radius * 0.95;
  let best = null, bestS = Infinity;
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * PI * 2;
    const x = cip.pos.x + Math.sin(a) * 0.85, z = cip.pos.z + Math.cos(a) * 0.85;
    if (solidFor(col, x, z, cip.pos.y, r)) continue;
    const s = Math.hypot(x - npc.pos.x, z - npc.pos.z) + (clearLine(col, npc.pos.x, npc.pos.z, x, z, npc.pos.y, r) ? 0 : 8);
    if (s < bestS) { bestS = s; best = { x, z }; }
  }
  if (best) return best;
  const dx = npc.pos.x - cip.pos.x, dz = npc.pos.z - cip.pos.z, l = Math.hypot(dx, dz) || 1;
  return { x: cip.pos.x + dx / l * 0.85, z: cip.pos.z + dz / l * 0.85 };
}
function chaseTo(npc, cip) {
  const spot = approachSpot(npc, cip);
  const end = { x: spot.x, z: spot.z, wait: 999, pose: 'beat', yaw: Math.atan2(cip.pos.x - spot.x, cip.pos.z - spot.z) };
  const route = localRoute(npc.cell.col, npc.pos, end, { r: npc.radius * 0.95, y: npc.pos.y, ignore: npc.collider });
  npc.path = [...detoursTo(route), end]; npc.pathIdx = 0; npc.waitT = 0;
  V.spot = spot; V.cipAt = { x: cip.pos.x, z: cip.pos.z };
}
function startPath(npc, pts, lastPose, face) {
  npc.path = pts.map(([x, z], i) => ({ x, z, wait: i === pts.length - 1 ? 1e6 : 0.05, pose: i === pts.length - 1 ? lastPose : 'stand', yaw: i === pts.length - 1 && face?.faceTo ? Math.atan2(face.faceTo[0] - x, face.faceTo[1] - z) : undefined }));
  npc.pathIdx = 0; npc.waitT = 0; npc.st.pose = 'stand'; npc.st.propDef = 'none';
}

// Cip-Cip's own update: whatever he is doing stops when Mărsia arrives.
export function cipUpdate(npc, dt) {
  const m = BEAT.marsia;
  if (BEAT.phase === 'after') BEAT.t += dt;
  if ((BEAT.phase === 'alarm' || BEAT.phase === 'beat') && m && !m.hidden) {
    npc.frozen = true;
    npc.targetYaw = Math.atan2(m.pos.x - npc.pos.x, m.pos.z - npc.pos.z);
    npc.st.pose = BEAT.phase === 'beat' ? 'cower' : 'stand';
    return;
  }
  if (BEAT.phase === 'after' && npc.slot?.site === 'brick') {
    npc.frozen = true;
    npc.st.pose = 'sitGround';
    if (BEAT.t > 24) {
      BEAT.phase = 'none';
      npc.frozen = false;
      npc.st.pose = 'stand';
      say(npc, pick(LINES.cipAfter), 25);
    }
    return;
  }
  if (BEAT.phase !== 'none' && (!m || m.hidden || npc.slot?.site !== 'brick')) BEAT.phase = 'none';
  npc.frozen = false;
}

// ============================================================ the Zacuscari
// The clans meet in the square on Wednesdays and Fridays, from ten to one. They set off a
// little before ten (set), come down the north road, fight from ten to one, and at one walk
// back up the road and home to their towers; their Grand ones keep the stands.
export const FIGHT_TIME = { days: ['Miercuri', 'Vineri'], from: 10, to: 13, set: 9.6 };
export function fightDay() { return FIGHT_TIME.days.includes(G.clock?.weekday); }
export function fightOn() {
  const h = G.clock?.hours ?? 0;
  return fightDay() && h >= FIGHT_TIME.from && h < FIGHT_TIME.to && !G.flags?.boilingGathered;
}
// where they come down the north road from (past the church), the middle of the road
// between the Cămin and the church, and where it reaches the square
export const FIGHT_ENTRY = { x: -2.05, z: -44, mid: [-2.05, -31], via: [0.6, -21.5] };
const fightOver = () => { const h = G.clock?.hours ?? 0; return !fightDay() || h >= FIGHT_TIME.to || h < FIGHT_TIME.set - 0.5; };
// One o'clock: whoever is still in the square (in view, so the schedule cannot take him home
// yet) stops and walks off up the north road the way he came. At the end of the road he is
// home as soon as nobody is watching, or from far enough away (see Npc.applySlot).
function leave(npc, out) {
  if (npc._leaving || !out) return;
  npc._leaving = true; npc._inFight = false; npc._restPos = null;
  npc.path = out.map(([x, z], i) => ({ x, z, wait: i === out.length - 1 ? 999 : 0.05, pose: 'stand' }));
  npc.pathIdx = 0; npc.waitT = 0; npc.targetYaw = undefined;
  npc.st.pose = 'stand';
}
// Three pairs in the north-west of the square: beans on the west side of each pair,
// mushrooms on the east. Each pair circles slowly and pushes back and forth; the two of
// a pair swing half a cycle apart, so each strike lands on a block.
export const FIGHT = {
  pairs: [
    { c: [-10.8, -5.0], a: 0.15, period: 1.85, ph: 0.0 },
    { c: [-14.6, -7.4], a: -0.45, period: 2.05, ph: 0.37 },
    { c: [-9.8, -9.5], a: 0.6, period: 1.72, ph: 0.71 },
  ],
  half: 0.82,
  leaders: {
    fasole: { x: -17.3, z: -3.6, faceTo: [-11.5, -7.0] },
    ciuperci: { x: -5.9, z: -8.9, faceTo: [-12.0, -6.5] },
  },
  truce: {
    fasole: [[-16.6, -15.2], [-15.6, -15.7], [-13.8, -15.6], [-17.6, -13.8]],
    ciuperci: [[-16.6, 15.4], [-15.2, 16.1], [-13.8, 16.6], [-17.6, 14.0]],
  },
};
const IMPACT = 0.42;
function pairFrame(P, t) {
  const ang = P.a + Math.sin(t * 0.11 + P.ph * 6) * 0.45;
  const ux = Math.cos(ang), uz = Math.sin(ang);
  const push = Math.sin(t * 0.37 + P.ph * 4) * 0.42;
  return { ux, uz, cx: P.c[0] + ux * push, cz: P.c[1] + uz * push };
}
// a pair stops now and then to get its breath back (and to insult each other)
function resting(P, t) { return Math.sin(t * 0.045 + P.ph * 9) > 0.9; }
export function fightSlotPos(pair, side) {
  const P = FIGHT.pairs[pair];
  const f = pairFrame(P, 0);
  return { x: f.cx + f.ux * side * FIGHT.half, z: f.cz + f.uz * side * FIGHT.half, yaw: Math.atan2(-f.ux * side, -f.uz * side) };
}

export function fighterUpdate(npc) {
  const F = npc.slot?.fight;
  if (!F) return;
  if (fightOver()) { leave(npc, F.out); return; }
  // still walking in from the road: the path brings him; at its end (a long wait) he is there
  if (!npc._inFight) {
    if (npc.path?.length && !(npc.waitT > 100)) return;
    npc._inFight = true; npc.path = null;
  }
  const P = FIGHT.pairs[F.pair];
  const vs = G.npcById(F.vs);
  const t = G.time || 0;
  const fr = pairFrame(P, t);
  const alone = !vs || vs.hidden || !vs.slot?.fight || vs.cell !== npc.cell || !vs._inFight;
  if (npc.talking) return;                 // turned to whoever is talking to them; the bat can wait
  // before ten they wait at their places, bats down, and look at each other
  const rest = alone || vs.talking || resting(P, t) || (G.clock?.hours ?? 0) < FIGHT_TIME.from;
  const x = fr.cx + fr.ux * F.side * FIGHT.half, z = fr.cz + fr.uz * F.side * FIGHT.half;
  if (!rest || !npc._restPos) {
    npc.pos.x = x; npc.pos.z = z;
    npc.pos.y = npc.cell.col.groundAt(x, z, 0.25, npc.pos.y + 0.3, 1.0, npc.collider);
    npc._restPos = !rest ? null : true;
  }
  npc.yaw = npc.targetYaw = Math.atan2(-fr.ux * F.side, -fr.uz * F.side);
  if (rest) { npc.st.pose = 'batRest'; npc._restPos = true; }
  else { npc.st.pose = 'batFight'; npc.st.fc = (((t / P.period) + P.ph + (F.side > 0 ? 0.5 : 0)) % 1 + 1) % 1; }
  npc.syncTransform();
}

// The noise of it all, the leaders' slogans, the protest's chants: one updater, in the square.
const SLOGANS = {
  fasole: ['FA-SO-LEA! FA-SO-LEA!', 'Beans are protein! The mushroom is an opinion!', 'Iahnie for everyone!', 'Mushrooms grow on rubbish! Beans grow on poles!', 'Forward, bean brothers! One more round!', 'Zacuscă de fasole! Pure protein! Buy it before it is gone!', 'One jar of beans and you last till spring!'],
  ciuperci: ['CIU-PER-CA! CIU-PER-CA!', 'Beans are for ciorbă, not for zacuscă!', 'The mushroom sees everything!', 'The forest is with us!', 'One more hrib, brothers! One more!', 'Zacuscă de ciuperci! The forest in a jar!', 'Real hribi, not town mushrooms!'],
  insults: [['Fasolist!', 'Ciupercar!'], ['Broad bean!', 'Toadstool!'], ['Bean pod!', 'Milk-cap!'], ['Will you be long?', 'Till Christmas!']],
};
const CHANTS = [
  ['What do we want?', 'ZACUSCĂ WITHOUT TOMATOES!'],
  ['When do we want it?', 'ON SATURDAYS!'],
  ['The tomato is…?', 'A FRUIT!'],
  ['Peppers, eggplant, onion…', 'AND THAT IS ALL!'],
  ['Down with tomatoes!', 'DOWN! DOWN! DOWN!'],
  ['Pătlăgele roșii?', 'NO, THANK YOU!'],
  ['Whose zacuscă is it?', 'OURS!'],
];

const S = { last: new Map(), leaderT: 6, chantT: 4, chant: 0, answerT: -1, insultT: 9 };
export function updateHappenings(dt) {
  if (!G.cells.current?.exterior || !G.npcs) return;
  const t = G.time || 0;
  const P = G.player.pos;
  const nearSquare = Math.hypot(P.x + 11, P.z + 4) < 60 || Math.hypot(P.x + 13, P.z - 10) < 60;
  if (!nearSquare) return;
  // ---- the clack of the bats
  for (let i = 0; i < FIGHT.pairs.length; i++) {
    const pr = FIGHT.pairs[i];
    const a = G.npcById(['fasolica', 'iahnie', 'pastaie'][i]), b = G.npcById(['galbior', 'ghebe', 'zbarciog'][i]);
    if (!fightOn() || !a || !b || a.hidden || b.hidden || !a.slot?.fight || !b.slot?.fight || !a._inFight || !b._inFight || a.talking || b.talking || resting(pr, t)) { S.last.delete(i); continue; }
    const ca = (t / pr.period + pr.ph) % 1;
    const prev = S.last.get(i);
    S.last.set(i, ca);
    if (prev === undefined) continue;
    const crossed = (x) => (prev <= x && ca > x) || (prev > ca && (prev <= x || ca > x));
    for (const [hitter, other, at] of [[a, b, IMPACT], [b, a, (IMPACT + 0.5) % 1]]) {
      if (!crossed(at)) continue;
      const d = Math.hypot(P.x - hitter.pos.x, P.z - hitter.pos.z);
      if (d > 45) continue;
      const v = Math.min(0.9, 3.0 / Math.max(1, d * 0.45));
      if (Math.random() < 0.12) {
        // the block came too late
        G.audio?.play('hit', v * 0.8);
        G.audio?.play('hurt', v * 0.35);
        other.st.flinch = 1;
      } else G.audio?.play('batClack', v);
    }
  }
  // ---- the leaders shout, in turns
  S.leaderT -= dt;
  if (S.leaderT <= 0) {
    S.leaderT = 7 + Math.random() * 6;
    const side = Math.random() < 0.5 ? 'fasole' : 'ciuperci';
    const L = G.npcById(side === 'fasole' ? 'fasolar' : 'hribu');
    if (L && L.slot?.leader && fightOn() && !L._leaving && !L.talking) say(L, pick(SLOGANS[side]), 28);
  }
  // ---- and a resting pair trades insults
  S.insultT -= dt;
  if (S.insultT <= 0) {
    S.insultT = 10 + Math.random() * 8;
    for (let i = 0; i < FIGHT.pairs.length; i++) {
      if (!resting(FIGHT.pairs[i], t)) continue;
      const a = G.npcById(['fasolica', 'iahnie', 'pastaie'][i]), b = G.npcById(['galbior', 'ghebe', 'zbarciog'][i]);
      if (!a?.slot?.fight || !b?.slot?.fight || !a._inFight || !b._inFight || a.talking || b.talking) continue;
      const [x, y] = pick(SLOGANS.insults);
      say(a, x, 16); setTimeout(() => say(b, y, 16), 1400);
      break;
    }
  }
  // ---- Saturday: the chants of the Liga Anti-Roșie
  if (protestOn()) {
    const L = G.npcById('vanatoru');
    if (L && !L.hidden && L.slot?.protest && !L.talking && Math.hypot(P.x - L.pos.x, P.z - L.pos.z) < 38) {
      S.chantT -= dt;
      if (S.chantT <= 0) {
        S.chantT = 8 + Math.random() * 3;
        S.chant = (S.chant + 1 + Math.floor(Math.random() * 2)) % CHANTS.length;
        L.say(CHANTS[S.chant][0], { force: true });
        L.st.beat = 0;
        S.answerT = 1.7;
      }
      if (S.answerT > 0) {
        S.answerT -= dt;
        if (S.answerT <= 0) {
          G.ui?.subtitle('The protesters', CHANTS[S.chant][1], 2.2);
          const crowd = ['sofica', 'marin', 'lili', 'gica'].map((id) => G.npcById(id)).filter((n) => n && !n.hidden && n.slot?.protest);
          for (const n of crowd) { G.audio?.mumble(n.voice, CHANTS[S.chant][1], n.pos, n.kind); n.st.talk = 1.5; }
          if (crowd.length) G.audio?.play('cheer', 0.35);
        }
      }
    }
  }
}

// The two Grand ones keep their stands while the clans fight (the flags fly from the
// stands); at the Great Boiling they hold them up themselves.
export function leaderUpdate(npc) {
  const s = npc.slot;
  if (s?.stand) { if (fightOver()) leave(npc, s.out); return; }
  if (s?.leader && !npc.talking) npc.st.pose = 'banner';
}
