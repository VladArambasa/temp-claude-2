// SUNDAY MORNING, THE OPEN HOUSES (world/sundayHouses.js builds them, world/hooks.js opens their
// doors from half past eight to a quarter to one). Walking into one is a line of the receipt and
// an achievement; still being in one when the family comes back from church is a scandal: a minute
// of warning — the gate, the dog, the voices — and then the owner, in the kitchen, showing you the
// door. The whole village knows by supper.
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { SUNDAY_HOUSES, SUNDAY_IDS } from '../world/sundayHouses.js';
import { sundayOpen } from '../world/hooks.js';
import { ownerName } from './interaction.js';

const BACK = 0.2;               // game hours between the gate and the kitchen
const now = () => (G.clock ? G.clock.day * 24 + G.clock.hours : 0);
// the families (one verb for many)
const MANY = new Set(['popescu', 'stan', 'dobre', 'ursu', 'relu']);
const v = (owner, one, many) => (MANY.has(owner) ? many : one);

export function initSundayHouses() {
  events.on('cell:enter', ({ cell }) => {
    if (!cell || !SUNDAY_IDS.has(cell.id)) return;
    const H = SUNDAY_HOUSES.find((x) => x.id === cell.id);
    const seen = G.flags.sundaySeen || (G.flags.sundaySeen = {});
    if (!seen[cell.id]) { seen[cell.id] = true; G.stats.sundayHouses = (G.stats.sundayHouses || 0) + 1; }
    if (!G.flags.sundayHouse) {
      G.flags.sundayHouse = true;
      G.achieve?.('sundayGuest');
      setTimeout(() => G.ui?.notify(`The door was open. ${ownerName(H.owner)} ${v(H.owner, 'is', 'are')} at church, like everybody. Nobody locks a door on a Sunday morning: what is there to steal, the television?`), 900);
    }
  });
}

export function updateSundayHouses() {
  const cell = G.cells?.current;
  const S = G.flags;
  if (!cell || !SUNDAY_IDS.has(cell.id)) { if (S.sundayWarn) S.sundayWarn = null; return; }
  if (G.mode !== 'play') return;
  const H = SUNDAY_HOUSES.find((x) => x.id === cell.id);
  if (sundayOpen() || G.flags['guest_' + H.owner]) { S.sundayWarn = null; return; }
  if (!S.sundayWarn || S.sundayWarn.cell !== cell.id) {
    S.sundayWarn = { cell: cell.id, at: now() };
    G.audio?.play('doorClose');
    G.ui?.notify(`The gate. The dog. Voices in the yard: ${ownerName(H.owner)}, back from church. Time to go.`, 'bad');
    return;
  }
  if (now() - S.sundayWarn.at < BACK) return;
  // caught in the kitchen
  S.sundayWarn = null;
  G.rep[H.owner] = (G.rep[H.owner] || 0) - 10;
  G.stats.sundayCaught = (G.stats.sundayCaught || 0) + 1;
  events.emit('crime', { owner: H.owner, what: 'house', witness: H.owner });
  G.ui?.notify(`${ownerName(H.owner)} ${v(H.owner, 'comes', 'come')} into the kitchen, ${v(H.owner, 'finds', 'find')} you there, and ${v(H.owner, 'shows', 'show')} you the door. The whole village will know by supper.`, 'bad');
  G.cells.enter('exterior', G.doorSpawns?.[cell.id]);
}
