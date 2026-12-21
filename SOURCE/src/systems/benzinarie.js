// BENZINĂRIA LUI PETRIȘOR, the business side (the station itself: world/benzinarie.js).
//
// LOZUL CEL MARE — a scratch card, 10.000 lei: a million once in five hundred, two hundred
// thousand once in a hundred, fifty thousand once in twenty-five, your money back once in five.
//
// ROȘIITAS — «the mutual aid game of the tomato»: Caritas, with tomatoes, and Mădălina Iuga's.
// You deposit at Petrișor's counter; three days later the first deposit to come due pays double —
// out of the deposits of the people who came after you (the first ones are the advertisement) —
// and after that it is always «Friday». Every Friday evening Relu of Bank-Cor collects what is
// left and drives it west, to «Tanti M., Platou». Agents (the corrupt road) are always paid.
// Reported to the county police or the Prefecture with the register in hand, it is sealed, and
// everybody gets four lei in ten back. (Quests: rosiitas, rosiitasAgent in data/questsBenz.js.)
//
// THE ENGINE OF THE U-650 — out of the tractor in the field (Costel's toolbox), onto Ionel's cart,
// into Costel's yard, into the Dacia (quest «Pe Roțile Ei»; entities/dacia.js drives her).
import * as THREE from 'three';
import { G, formatLei } from '../game.js';
import { events } from '../engine/events.js';
import { buildPropGroup } from '../world/propgroup.js';
import { addActivator } from './interaction.js';

const PI = Math.PI;
const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ================================================================ Lozul cel Mare
const PRIZES = [[0.002, 1000000], [0.01, 200000], [0.04, 50000], [0.2, 10000]];
const WIN = {
  10000: 'Three horseshoes: ten thousand. Your money back. Petrișor\'s rack has paid you to scratch it.',
  50000: 'Three four-leaf clovers! Fifty thousand lei. You scratch the corner again, to be sure. Still three clovers.',
  200000: 'Three pigs in top hats! Two hundred thousand lei. Somewhere behind his counter Petrișor feels it, like a draught.',
  1000000: 'THREE GOLDEN JARS. One million lei. You read it four times. The pig in the top hat looks at you as if he had always known.',
};
const LOSE = [
  'Two pigs in top hats and a horseshoe. Nothing. «MAI ÎNCEARCĂ» — try again — says the bottom of the card, in Petrișor\'s voice.',
  'A pig, a clover, a horseshoe, a pig, a clover, a horseshoe. Nothing. The card is very lucky; it keeps all the luck for itself.',
  'Three pigs… no: two pigs and a goose. Nothing. The goose is Baba Maria\'s, probably.',
  'Nothing. Under the last silver square, in very small letters: «Statul vă mulțumește» — the State thanks you.',
  'A golden jar, another golden jar, and — a clover. Nothing. You hold it up to the light, in case. Still a clover.',
];
export function scratchLoz() {
  const inv = G.inventory;
  if (!inv?.has('lozRazuit')) return false;
  inv.remove('lozRazuit', 1);
  G.stats.lozuri = (G.stats.lozuri || 0) + 1;
  G.audio?.play('scrape');
  const r = Math.random();
  let acc = 0, win = 0;
  for (const [p, a] of PRIZES) { acc += p; if (r < acc) { win = a; break; } }
  if (!win) { G.ui?.notify(pick(LOSE)); return true; }
  inv.addMoney(win, { silent: true });
  G.stats.lozWon = (G.stats.lozWon || 0) + win;
  setTimeout(() => G.audio?.play('coins'), 250);
  G.ui?.notify(`${WIN[win]} <span class="hl">+${formatLei(win)}</span>`, win >= 200000 ? 'skill' : undefined);
  if (win >= 200000) G.achieve?.('lozMare');
  events.emit('loz', { win });
  return true;
}

// ================================================================ Roșiitas
const ros = () => F().ros || (F().ros = { deps: [], paidOnce: false, excuses: 0 });
export const rosOpen = () => !F().rosClosed;
export const rosUnpaid = () => (F().ros?.deps || []).filter((d) => !d.paid);
export const rosInvested = () => rosUnpaid().reduce((s, d) => s + d.a, 0);
export const rosMatured = () => rosUnpaid().filter((d) => day() - d.day >= 3);
export const rosNextDue = () => rosUnpaid().reduce((m, d) => Math.min(m, d.day + 3), Infinity);

export function rosDeposit(a) {
  if (!rosOpen() || G.money < a) return false;
  G.inventory.addMoney(-a);
  ros().deps.push({ a, day: day(), paid: false });
  F().rosLastIn = a;
  G.stats.rosIn = (G.stats.rosIn || 0) + a;
  G.audio?.play('coins');
  events.emit('ros:deposit', { a });
  return true;
}

// At Petrișor's counter. Returns { kind: 'early' | 'paid' | 'friday', paid, next }.
// The first deposit ever to come due is paid double; agents are paid every time, everything due.
export function rosCollect() {
  const S = ros();
  if (!rosUnpaid().length) return { kind: 'none', paid: 0 };
  const due = rosMatured();
  if (!due.length) return { kind: 'early', paid: 0, next: rosNextDue() };
  const agent = !!F().rosAgent;
  if (S.paidOnce && !agent) { S.excuses = (S.excuses || 0) + 1; return { kind: 'friday', paid: 0 }; }
  const pay = agent ? due : [due[0]];
  let out = 0;
  for (const d of pay) { d.paid = true; out += d.a * 2; }
  S.paidOnce = true;
  G.inventory.addMoney(out);
  G.stats.rosOut = (G.stats.rosOut || 0) + out;
  G.audio?.play('coins');
  return { kind: 'paid', paid: out, agent };
}

// The county seals the safe and gives back four lei in ten of whatever was still owed.
export function rosRefund() {
  let back = 0;
  for (const d of rosUnpaid()) { d.paid = true; d.refunded = true; back += Math.round(d.a * 0.4 / 100) * 100; }
  if (back > 0) G.inventory.addMoney(back);
  return back;
}

// Reported, with the register: by 'police' or 'prefectura' (data/dialoguesBenz.js)
export function rosReport(by) {
  if (F().rosClosed) return 0;
  F().rosClosed = true;
  F().rosReportedBy = by;
  const back = rosRefund();
  if (G.quests?.isActive('rosiitasAgent')) G.quests.fail('rosiitasAgent', 'Roșiitas is sealed. There is nothing left to sell.');
  G.quests?.complete('rosiitas');
  if (back > 0) setTimeout(() => G.ui?.notify(`Your own deposits in Roșiitas: <span class="hl">${formatLei(back)}</span> back — four lei in ten.`), 1600);
  events.emit('ros:closed', { by });
  return back;
}

// The corrupt road: agent number two
export function rosBecomeAgent() {
  if (F().rosAgent) return;
  F().rosAgent = true;
  if (G.quests?.isActive('rosiitas')) G.quests.fail('rosiitas', 'You sell Roșiitas now. Whoever sells it does not report it.');
  G.quests?.start('rosiitasAgent');
}

// ================================================================ the engine of the U-650
export function engineBlock(W) {
  const p = W.p;
  p.box('wood', 0.8, 0.08, 1.0, 0, 0, 0, { color: 0x8a6a4a });                                 // the pallet
  p.box('metalRust', 0.55, 0.42, 0.75, 0, 0.08, 0, { color: 0x4a4a46 });                       // the block
  p.box('metal', 0.5, 0.14, 0.7, 0, 0.5, 0, { color: 0x6a6a64 });                              // the head
  p.box('paint', 0.4, 0.06, 0.6, 0, 0.64, 0, { color: 0xb02a1e });                             // the rocker cover, U-650 red
  p.cylC('metal', 0.13, 0.13, 0.05, 0, 0.3, 0.4, { rx: PI / 2, seg: 10, color: 0x2a2a2a });    // the pulley
  p.cyl('metal', 0.12, 0.12, 0.1, 0.17, 0.7, -0.2, { seg: 9, color: 0x3a3a3a });               // the air filter
  for (let i = 0; i < 4; i++) p.cylC('metal', 0.025, 0.025, 0.18, 0.31, 0.38, -0.27 + i * 0.18, { rz: PI / 2, seg: 6, color: 0x5a5a56 }); // the manifold
}

// where the engine is: in the tractor, on the grass beside it, in Costel's yard, in the Dacia
function engineSpot(W) {
  const f = F();
  if (f.daciaRuns || !f.engineOut) return null;
  if (!f.engineBrought) {
    const t = W.tractorAt;
    if (!t) return null;
    const c = Math.cos(t.rot), s = Math.sin(t.rot), lx = 1.85, lz = 0.9;
    return { x: t.x + lx * c + lz * s, z: t.z - lx * s + lz * c, rot: t.rot + 0.4 };
  }
  // in Costel's yard, between the garage wall and the Dacia
  const a = W.costelCar;
  if (!a) return null;
  const c = Math.cos(a.rot), s = Math.sin(a.rot), lx = -2.5, lz = 0.6;
  return { x: a.x + lx * c + lz * s, z: a.z - lx * s + lz * c, rot: a.rot - 0.3 };
}

let eng = null;
export function initBenz(W, cell) {
  // the engine, as a thing you can see and walk round
  const g = buildPropGroup((w) => engineBlock(w));
  g.visible = false;
  cell.group.add(g);
  G.benzEngine = g;
  eng = { W, cell, g, col: cell.col.addDynamicCircle(0, 0, 0.55, -100, -99, 'engine'), key: '' };
  eng.col.on = false;
  // the bonnet of the U-650: four bolts, one that was never there, and the language of 1991
  if (W.tractorHood) {
    addActivator(cell, {
      pos: W.tractorHood, radius: 0.6, range: 2.6, priority: 0.4,
      verb: () => 'Scoate motorul U-650', sub: () => (G.inventory.has('toolboxCostel') || G.inventory.has('wrench') ? 'Under the bonnet: a tractor engine of 1991, and a nest' : 'You need tools: Costel\'s toolbox, or a wrench at least'),
      cond: () => !!G.quests?.isActive('daciaDrum') && !F().engineOut,
      onUse: () => {
        if (!G.inventory.has('toolboxCostel') && !G.inventory.has('wrench')) { G.audio?.play('locked'); G.ui.notify('The bolts of the U-650 have not turned since 1991. Not for fingers. Costel\'s toolbox would do it — he gave you one — or a wrench at least.', 'bad'); return; }
        F().engineOut = true;
        G.audio?.play('hitMetal');
        setTimeout(() => G.audio?.play('hitMetal'), 400);
        G.clock?.advance(1.5);
        G.skills?.use('repair', 3);
        G.ui.notify('An hour and a half, four rusted bolts, a fifth that was never there, and some words of 1991. The engine of the U-650 sits on the grass beside the tractor: a hundred and fifty kilos. You are not carrying that. Fulger might.');
        syncEngine();
      },
    });
  }
  events.on('side', ({ side }) => {
    if (side === 'plm' && G.quests?.isActive('rosiitas')) G.quests.fail('rosiitas', 'You have sworn to Mădălina Iuga. Roșiitas is hers.');
  });
  syncEngine();
}

function syncEngine() {
  if (!eng) return;
  const at = engineSpot(eng.W);
  const show = !!at && G.cells?.current === eng.cell;
  eng.g.visible = show;
  eng.col.on = !!at;
  if (!at) return;
  const key = `${at.x.toFixed(2)},${at.z.toFixed(2)}`;
  if (key === eng.key) return;
  eng.key = key;
  const y = eng.cell.col.groundAt(at.x, at.z, 0.4, (G.terrain?.getHeight(at.x, at.z) ?? 0) + 2, 3);
  eng.g.position.set(at.x, y, at.z);
  eng.g.rotation.y = at.rot;
  eng.cell.col.moveDynamic(eng.col, at.x, at.z, y);
  eng.col.y1 = y + 0.75;
}

let t = 0;
export function updateBenz(dt) {
  t -= dt;
  if (t > 0) return;
  t = 0.5;
  syncEngine();
}
