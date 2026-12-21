// SATURDAY, AT PETRIȘOR'S: THE QUEUE FOR PETROL. Petrol comes to Benzinăria lui Petrișor once a
// week, on Saturday, at ten — «it comes in the pipes» — and at three the pump closes. The queue
// starts at six: Moș Pantelimon first (he has been first since 1985), then Mitică and Tache, who
// argue all morning about which of them was first, Baba Ileana for her motocultor, Domnul Sandu
// for his Italian lawnmower, Costel for the commune's generator, Tanti Geta for her lamp. Each of
// them holds the pump of 1983 for half an hour. You get in at the back of the queue, wherever it
// has got to, and wait your turn; walk away and your place is gone. On your turn: the Dacia, if she
// is by the pump, and canisters to take away. Whoever has not been served by three goes home.
//
// Everything here is worked out from the clock — who came when, who is at the pump, who is
// walking home — so a wait on a bench (T) or a game loaded at noon finds the queue where it should
// be. The villagers' places in it are their timetable slots (data/npcsStory.js).
import * as THREE from 'three';
import { G, formatLei } from '../game.js';
import { benzWorld, BENZ_PRICE } from '../world/benzinarie.js';
import { addActivator } from './interaction.js';
import { h as el } from '../ui/ui.js';

const PI = Math.PI;
const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const hour = () => G.clock?.hours ?? 12;
const wd = () => day() % 7;                       // day 1 is a Tuesday: Saturday is 5
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const hm = (x) => `${String(Math.floor(x)).padStart(2, '0')}:${String(Math.floor((x % 1) * 60)).padStart(2, '0')}`;

export const SAT = { day: 5, queue: 6, open: 10, close: 15, serve: 0.55 };
export const CANISTER_PRICE = 90000;
// [who, when they come, how they stand in the queue]
export const QUEUERS = [
  ['pantelimon', 6.0, 'stand'], ['mitica', 6.3, 'arms'], ['tache', 6.35, 'hips'], ['ileana', 6.9, 'stand'],
  ['sandu', 7.5, 'hips'], ['costel', 8.1, 'arms'], ['geta', 8.7, 'stand'],
];
const QUEUER_IDS = QUEUERS.map((q) => q[0]);
const LINES = {
  pantelimon: ['I have been here since six. In 1985 I was here since four. Standards are falling.', 'First. Always first. A man of ninety-one has nowhere else to be at six.'],
  mitica: ['I was before Tache.', 'Write it down: Mitică, then Tache. In that order. For once.'],
  tache: ['Mitică was not before me. Mitică was BESIDE me. Beside is not before.', 'Forty centimetres in front of me. Like the fence.'],
  ileana: ['Ten litres for the motocultor. It drinks like Nea Bebe.', 'In my day the petrol came on Thursdays. Then they moved Thursday.'],
  sandu: ['In Italia the petrol is every day. Here it is an event.', 'Twenty litres for the tagliaerba. The lawnmower. It is Italian; it is offended.'],
  costel: ['Twenty litres for the generator. No petrol, no light; no light, no Saturday night.', 'I could make petrol. I would need wire.'],
  geta: ['Floarea sent her nephew at five. Her nephew is asleep on the bench.', 'One canister. For the lamp. And to be seen in the queue.'],
};

// ---------------------------------------------------------------- where: the line, the pump
// The customer stands in front of the petrol pump (red, road side of the island); the queue runs
// north from there along the forecourt, a metre apart, facing the pump.
const W2 = (lx, lz) => { const [x, z] = benzWorld(lx, lz); return { x, z }; };
export const CUST = { ...W2(-1.5, 4.75), yaw: -PI / 2 };                 // facing the pump (west)
export const PET_PUMP = { ...W2(-0.55, 4.3), yaw: PI };                  // Petrișor, beside it, facing the customer
export const PET_WAIT = { ...W2(-0.8, 5.0), yaw: 0 };                     // before ten: arms folded, watching the queue
export const spotAt = (k) => ({ ...W2(-0.35 + 1.05 * k, 5.45), yaw: 0 });  // facing the pump (south)
const ARRIVE = { x: -6.4, z: 130 };                                          // up the road, where they come from
export const LEAVE_PATH = [[...benzWorld(3.8, 6.7), 0], [-6.3, 141, 0], { x: -6.0, z: 124, vanish: true }];

const isSat = () => wd() === SAT.day;
export const queueHours = () => { const h = hour(); return isSat() && h >= SAT.queue - 0.25 && h < SAT.close; };
export const petrolNow = () => { const h = hour(); return isSat() && h >= SAT.open && h < SAT.close; };
export const satMorning = () => { const h = hour(); return isSat() && h >= SAT.queue - 0.25 && h < SAT.open; };

// ---------------------------------------------------------------- who is where, from the clock
// the player's places in today's queue: [{ join, done, left, atPump }]
function today() {
  const f = F();
  if (!f.satQ || f.satQ.day !== day()) f.satQ = { day: day(), p: [] };
  return f.satQ;
}
let cache = { key: '', plan: null };
export function queuePlan() {
  if (!isSat()) return null;
  const h = hour(), S = today();
  const key = `${day()}|${h.toFixed(3)}|${S.p.map((e) => `${e.join}:${e.done ?? ''}:${e.left ?? ''}`).join(',')}`;
  if (cache.key === key) return cache.plan;
  const list = QUEUERS.map(([id, arr]) => ({ id, arr }));
  S.p.forEach((e, i) => { if (e.left == null || e.left > h) list.push({ id: 'player', i, arr: e.join, done: e.done }); });
  list.sort((a, b) => a.arr - b.arr);
  const res = { npc: {}, player: null, waiting: [], serving: null, open: h >= SAT.open && h < SAT.close };
  let t = SAT.open;
  for (const m of list) {
    const isP = m.id === 'player';
    if (m.arr > h) { if (!isP) res.npc[m.id] = { s: 'home' }; continue; }
    const start = Math.max(t, m.arr, SAT.open);
    let end = isP ? (m.done ?? Infinity) : start + SAT.serve;
    if (start >= SAT.close) end = start;                      // not served today
    let s;
    if (h >= SAT.close && h < end) s = 'closed';              // three o'clock: home, with an empty canister
    else if (start >= SAT.close) s = h < SAT.close ? 'wait' : 'closed';
    else if (h < start) s = 'wait';
    else if (h < end) s = 'serve';
    else s = 'done';
    if (isP) res.player = { s, start, end, i: m.i };
    else {
      const out = Math.min(end, SAT.close);
      if (s === 'done' || s === 'closed') s = h < out + 0.6 ? 'leave' : 'gone';
      res.npc[m.id] = { s, start, end, arr: m.arr };
    }
    if (s === 'wait') res.waiting.push(m.id);
    if (s === 'serve') res.serving = m.id;
    t = end;
  }
  cache = { key, plan: res };
  return res;
}
export const queueNpc = (id) => queuePlan()?.npc?.[id]?.s || 'home';
// where somebody in the queue should stand: at the pump, or their place in the line
export function queueSpot(id) {
  const P = queuePlan();
  if (!P) return CUST;
  if (P.serving === id) return CUST;
  const k = P.waiting.indexOf(id);
  return spotAt(Math.max(0, k));
}
// for a villager just arrived (the first few minutes), the road they come down; then their place
export function arrivalSpot(id) {
  const n = queuePlan()?.npc?.[id];
  return n && hour() - n.arr < 0.25 ? ARRIVE : queueSpot(id);
}
export const playerQueued = () => { const p = queuePlan()?.player; return !!p && (p.s === 'wait' || p.s === 'serve'); };
export const playerServing = () => queuePlan()?.player?.s === 'serve';
export const pumpBusy = () => { const P = queuePlan(); if (!P?.serving) return false; if (P.serving !== 'player') return true; return Math.hypot(G.player.pos.x - CUST.x, G.player.pos.z - CUST.z) < 4; };
export const petrolQueueIds = QUEUER_IDS;

// ---------------------------------------------------------------- you, in the queue
function current() { const S = today(); return S.p.find((e) => e.done == null && e.left == null) || null; }
function join() {
  const S = today();
  if (current()) return;
  S.p.push({ join: hour(), done: null, left: null, atPump: false });
  cache.key = '';
  const P = queuePlan();
  // (with nobody waiting you go straight to the pump: you are not in the line at all)
  const at = P.waiting.indexOf('player');
  const ahead = Math.max(0, at) + (P.serving && P.serving !== 'player' ? 1 : 0);
  G.audio?.play('uiClick');
  G.ui.notify(P.serving === 'player'
    ? 'Nobody in the queue: the pump is yours. Petrișor is already unscrewing the cap.'
    : hour() < SAT.open
      ? `You get in the queue. ${ahead ? `${ahead} ${ahead === 1 ? 'person' : 'people'} ahead of you` : 'Nobody ahead of you'}. The petrol comes at ten. (Stay in the line; <span class="keycap">T</span> to wait.)`
      : `You get in the queue: ${ahead ? `${ahead} ahead of you` : 'you are next'}. Stay in the line; walk off and the place is gone.`);
  const tail = at > 0 ? G.npcById(P.waiting[at - 1]) : null;
  tail?.say(pick(['You are behind me. Behind.', 'The end of the queue is here. Here. Behind me.', 'Did you bring a canister? Everybody brings a canister.']), { force: true });
}
function leave(why) {
  const e = current();
  if (!e) return;
  const h = hour();
  if (playerServing()) e.done = h; else e.left = h;
  cache.key = '';
  if (why) G.ui.notify(why);
}

// the line from the pump to the back of the queue: how far you are from it
function distToLine(x, z) {
  const P = queuePlan();
  const n = Math.max(1, (P?.waiting.length || 0));
  const a = CUST, b = spotAt(0), c = spotAt(n);
  const seg = (p, q) => { const dx = q.x - p.x, dz = q.z - p.z, L = dx * dx + dz * dz || 1; const t = Math.max(0, Math.min(1, ((x - p.x) * dx + (z - p.z) * dz) / L)); return Math.hypot(x - p.x - dx * t, z - p.z - dz * t); };
  return Math.min(seg(a, b), seg(b, c));
}

// ---------------------------------------------------------------- the pumps (world/benzinarie.js asks)
// the car standing at the pump, with room in its tank (Costel's Dacia, or any other you have the key of)
function carHere(x, z) { return (G.cars || []).find((c) => c.nearPump?.(x, z) && c.hasKey() && c.fuel < c.tank - 0.5) || null; }
export const pumpHooks = {
  verb(pump) {
    if (!pump.petrol) return 'Pompa de motorină';
    if (!petrolNow()) return 'Pompa de benzină';
    if (!playerServing()) return 'Pompa de benzină · e coadă';
    const car = carHere(pump.x, pump.z);
    return car ? `Alimentează ${car.short === 'mașina' ? 'Mașina' : car.short}` : `Umple o canistră (10 L)`;
  },
  sub(pump) {
    if (!pump.petrol) return 'Motorină · for tractors; the only tractor has no engine now';
    if (!petrolNow()) return isSat() && hour() < SAT.open ? `Benzina vine la 10 · coada: ${queuePlan()?.waiting.length || 0} oameni` : 'Fără benzină · sâmbăta, 10–15 · coada de la 6';
    if (!playerServing()) { const P = queuePlan(); if (playerQueued()) return `${P.waiting.indexOf('player') + (P.serving ? 1 : 0)} în fața ta`; return `${P.waiting.length + (P.serving ? 1 : 0)} la coadă · capătul cozii e în spate`; }
    const car = carHere(pump.x, pump.z);
    return car ? car.fuelSub() : `${formatLei(CANISTER_PRICE)} · ${formatLei(BENZ_PRICE)} / litru`;
  },
  use(pump) {
    if (!pump.petrol) { G.ui.notify('Motorină: diesel, for tractors. The only tractor in Borcanu is the U-650, and its engine is in Costel\'s yard. The green pump has been waiting since 1991.'); return; }
    if (!petrolNow()) {
      G.ui.notify(isSat() && hour() < SAT.open
        ? 'Not yet. The petrol comes in the pipes at ten. The queue is already there; the end of it is at the back.'
        : 'No petrol. Petrol comes once a week: on Saturday, at ten, «in the pipes». The queue starts at six; at three it closes. (A hand-written sign on the post says the same, with more underlining.)');
      return;
    }
    if (!playerServing()) {
      G.ui.notify(playerQueued() ? 'It is not your turn. In a queue, you wait your turn: that is what a queue is.' : 'There is a queue. The end of it is at the back, and the back is where you go.', 'bad');
      const n = G.npcById(queuePlan()?.waiting?.[0]);
      n?.say(pick(['Hey! There is a queue!', 'Where do you think you are going? The queue is that way.', 'I have been here since six!']), { force: true });
      return;
    }
    const car = carHere(pump.x, pump.z);
    if (car) { car.refuel(); return; }
    if (G.money < CANISTER_PRICE) { G.ui.notify(`A canister of ten litres is ${formatLei(CANISTER_PRICE)}, the tin included. You do not have it.`, 'bad'); return; }
    G.inventory.addMoney(-CANISTER_PRICE);
    G.inventory.add('canistraBenzina', 1);
    G.audio?.play('drink');
    G.npcById('petrisor')?.say(pick(['Ten litres, chief! The drums go round, and round.', 'Ten litres. Do not drink it.', 'Ten! Next week, ten more, if the pipes are in a good mood.']), { force: true });
  },
};
export const canSellPetrol = () => playerServing();

// ---------------------------------------------------------------- per frame
let joinAct = null, hud = null, last = { s: null, ahead: -1, away: 0, said: 0, open: null };
export function initPetrolQueue(W, cell) {
  // the back of the queue: «Stai la coadă»
  joinAct = addActivator(cell, {
    pos: new THREE.Vector3(), radius: 0.7, range: 2.4, priority: 0.2,
    verb: () => 'Stai la coadă', sub: () => { const P = queuePlan(); const n = (P?.waiting.length || 0) + (P?.serving ? 1 : 0); return hour() < SAT.open ? `${n} la coadă · benzina vine la 10` : `${n} la coadă · se închide la 15`; },
    cond: () => queueHours() && !current() && !G.player.mount && G.cells.current === cell,
    onUse: () => join(),
  });
  G.petrolQueue = { plan: queuePlan, join, leave, serving: playerServing };
  G.pumpHooks = pumpHooks;                   // the two pumps of world/benzinarie.js ask these
}

export function updatePetrolQueue(dt) {
  if (!joinAct) return;
  const P = queuePlan();
  // where the back of the queue is
  if (P) { const s = spotAt(P.waiting.length); joinAct.pos.set(s.x, (G.world?.benzY ?? 0) + 1.0, s.z); }
  if (!P) { last.open = null; showHud(null); return; }
  const pl = G.player, h = hour();
  const near = G.cells.current?.exterior && Math.hypot(pl.pos.x - CUST.x, pl.pos.z - CUST.z) < 60;
  // ten o'clock, and three
  if (last.open !== null && last.open !== P.open && near) {
    const pet = G.npcById('petrisor');
    if (P.open) { pet?.say('It has come! The petrol is in the pipes! One at a time! ONE AT A TIME!', { force: true }); G.ui.notify('Ten o\'clock: the petrol has come «in the pipes». The queue moves.'); }
    else if (h >= SAT.close) { pet?.say('That is it! Finished! Next Saturday! Next Saturday!', { force: true }); }
  }
  last.open = P.open;
  // what the queue says while it waits
  if (near && (P.waiting.length || P.serving) && G.time - last.said > 22 + Math.random() * 10) {
    last.said = G.time;
    const ids = [...P.waiting, P.serving].filter((id) => id && id !== 'player' && LINES[id]);
    const id = pick(ids.length ? ids : ['pantelimon']);
    const n = G.npcById(id);
    if (n && !n.hidden && n.cell === G.cells.current) n.say(pick(LINES[id]));
  }
  // you
  const me = P.player, e = current();
  if (!me || !e) { last.s = null; last.ahead = -1; showHud(null); return; }
  if (me.s === 'closed') { leave('Three o\'clock. «Finished! Next Saturday!» The queue goes home, with its canisters as empty as it brought them. So do you.'); showHud(null); return; }
  const ahead = me.s === 'wait' ? P.waiting.indexOf('player') + (P.serving ? 1 : 0) : 0;
  if (me.s === 'serve' && last.s !== 'serve') {
    G.audio?.play('discover');
    G.ui.notify('Your turn! Petrișor waves you to the red pump. The Dacia, if she is beside it, and canisters to take away: ten litres for 90,000.', 'skill');
    G.npcById('petrisor')?.say(pick(['Next! Chief, it is you! Come, come!', 'NEXT! …You, chief. You.']), { force: true });
  } else if (me.s === 'wait' && ahead !== last.ahead && last.ahead >= 0) {
    G.ui.notify(ahead ? `The queue moves: ${ahead} ahead of you.` : 'You are next.');
  }
  last.s = me.s; last.ahead = ahead;
  showHud(me.s === 'wait' ? `<b>${ahead}</b> în fața ta · ${h < SAT.open ? `benzina vine la 10 (acum ${hm(h)})` : 'se închide la 15'}` : me.s === 'serve' ? '<b>Rândul tău</b> · la pompa roșie' : null);
  if (G.mode !== 'play') return;
  // walking off: a place left is a place lost (a few seconds of grace, for an errand behind the kiosk)
  if (me.s === 'wait') {
    const d = distToLine(pl.pos.x, pl.pos.z);
    last.away = d > 3.2 || pl.mount ? last.away + dt : 0;
    if (last.away > 5) { leave('You walked off. In a queue, a place left is a place lost: Tache has already closed the gap, and is looking at Mitică.'); last.away = 0; }
  } else if (me.s === 'serve') {
    const d = Math.hypot(pl.pos.x - CUST.x, pl.pos.z - CUST.z);
    if (d < 4) e.atPump = true;
    const gone = e.atPump ? d > 9 : distToLine(pl.pos.x, pl.pos.z) > 12;
    last.away = gone ? last.away + dt : 0;
    if (last.away > (e.atPump ? 1.5 : 6)) { leave(e.atPump ? 'You leave the pump. «Next!» Behind you the queue moves up one, and argues about it.' : 'Your turn came and went. «Next!» shouts Petrișor, twice, and then somebody else is at the pump.'); last.away = 0; }
  }
}

function showHud(html) {
  if (!hud) {
    if (!html) return;
    hud = el('div', 'drive-hud queue-hud');
    (document.querySelector('.hud') || document.getElementById('ui-root'))?.appendChild(hud);
  }
  hud.classList.toggle('show', !!html && G.mode === 'play');
  if (html && hud._h !== html) { hud.innerHTML = html; hud._h = html; }
}
