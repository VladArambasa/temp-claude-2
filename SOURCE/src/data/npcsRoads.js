// The people of 1.1.0 and their new hours: Gogu, the chief of the jar gang of Peștera Cepei, who sits
// down when he is beaten and talks (systems/roads.js: goguDown) — and where everybody stands when the
// roads need them: Moș Pantelimon with his lantern behind the cămin on a delivery night, at the police
// post after the Mayor's photograph, and back on his five-minute walk to the shop once his book is
// closed. (spawn.js puts these first in every schedule.)
import { G } from '../game.js';
import { CAMIN_HATCH, CAMIN_NIGHT } from '../world/camin.js';
import { CIP_SPOTS, PILLAR5 } from '../world/santier.js';
import { siteSpot, DC4_CHAIR } from '../world/sitesRoads.js';
import { watchesKept } from './questsBonRoad.js';
import { MASS, isSunday } from '../systems/mass.js';

const F = () => G.flags;
const hour = () => (G.clock ? G.clock.hours : 12);
const SKIN = [0xe2b496, 0xd8a688, 0xc89a7a, 0xe8c0a0, 0xd0a080];

// where Gogu is: nowhere (still the boss of his cave), sitting in his cave, gone to Cucuieții for a
// month, or down at Strada Principală 7 with his boys, working for Cip-Cip
export function goguWhere() {
  const f = F();
  if (!f.goguBeaten) return null;
  if (f.gangArrested) return 'away';
  // (reformed while you stand in his cave: he waits for you to go before he goes down)
  if (f.gangReformed && G.cells?.current?.id === 'cave' && G.clock && G.clock.abs() - (f.goguReformedAt || 0) < 1.5) return 'cave';
  if (f.gangReformed) return hour() >= 8 && hour() < 18 ? 'site' : 'away';
  return 'cave';
}
const pantiArrested = () => { const t = F().pantelimonArrested; return !!t && G.clock && G.clock.abs() - t < 30; };
const pantiFree = () => { const f = F(); return !!(f.ledgerClosed || f.jarsMiracle || f.gangResolved); };

export const ROADS_NPCS = [
  {
    id: 'gogu', name: 'Gogu', title: 'Șeful Bandei · Nepotul lui Moș Pantelimon', kind: 'man', voice: 0.8, noSunday: true, speed: 1.0,
    look: { sex: 'm', scale: 1.08, skin: SKIN[1], hair: 0x1a1a1a, hairStyle: 'short', moustache: 'walrus', moustacheColor: 0x1a1a1a, brows: 'heavy', nose: 'big', hat: 'caciula', top: { kind: 'coat', color: 0x4a3a2a, color2: 0x8a7a6a }, legs: { color: 0x2a2a2a }, shoes: 'rubber', body: 'fat', belly: true, mouth: 'frown', prop: 'none' },
    barks: ['Enough. I said enough.', 'Grandpa writes the list on Mondays. I only carry.', 'Nineteen years at the Combinat. Then a cave. Then you.', 'The boys are not bad. The boys are from Sus.'],
    barkEvery: 55,
    schedule: [
      { cond: () => goguWhere() === 'cave', cell: 'cave', x: 3, z: -30, face: 'S', pose: 'sit', prop: 'none' },
      { cond: () => goguWhere() === 'site', cell: 'exterior', get x() { return CIP_SPOTS.brick.pile.x + 0.9; }, get z() { return CIP_SPOTS.brick.pile.z + 0.6; }, get yaw() { return CIP_SPOTS.brick.pile.yaw; }, pose: 'work', prop: 'none' },
      { from: 0, to: 24, cell: 'cave', x: 3, z: -30, hidden: true },
    ],
    noTurn: false,
  },
];

export function roadSlots(id) {
  const out = [];
  if (id === 'paznic') {
    const t = () => (G.clock ? G.clock.day * 24 + G.clock.hours : 0);
    const church = () => isSunday() && hour() >= MASS.come - 0.2 && hour() < MASS.yard + 0.3;
    const night = () => (G.quests?.isActive('stalpul5') && F().s5_night) || null;
    const P5 = siteSpot('east', PILLAR5.hx, PILLAR5.hz - 0.8, 0, 1), at5 = siteSpot('east', PILLAR5.hx, PILLAR5.hz, 0, 1);
    // the third road (questsBonRoad.js: stalpul5): told to go home for a night, he goes; at six he is at
    // number four, at the fifth pillar, if the gate was kept
    out.push({ cond: () => { const d = night(); return !!d && t() >= d * 24 + 21 && t() < d * 24 + 30; }, cell: 'exterior', x: 205, z: 29.5, face: 'W', hidden: true });
    out.push({ cond: () => { const d = night(); return !!d && watchesKept() >= 2 && t() >= d * 24 + 30 && t() < d * 24 + 33; }, cell: 'exterior', x: P5.x, z: P5.z, faceTo: [at5.x, at5.z], pose: 'work', prop: 'none' });
    // the honest road (questsPnm.js: casaPaznic): with the Prefecture's stamp he stops guarding, and by day
    // he builds the fifth pillar; with the Primărie's he guards number four instead, from his chair at its fence
    out.push({ cond: () => !!F().dc4Done && !church() && hour() >= 8 && hour() < 18, cell: 'exterior', x: P5.x, z: P5.z, faceTo: [at5.x, at5.z], pose: 'work', prop: 'none' });
    out.push({ cond: () => !!F().dc4Done && !church(), cell: 'exterior', x: P5.x, z: P5.z, hidden: true });
    const C = siteSpot('east', DC4_CHAIR.hx, DC4_CHAIR.hz, 0, 1);
    out.push({ cond: () => !!F().dc4Guard && !F().dc4Done && !church(), cell: 'exterior', x: C.x, z: C.z, face: C.yaw, pose: 'sit' });
  }
  if (id === 'pantelimon') {
    // a delivery night: the lantern and the iron leaf, behind the cămin (while his grandson's boys work)
    const L = CAMIN_NIGHT.lantern;
    out.push({ cond: () => !!G.roads?.deliveryNow?.() && !G.roads.shift?.some((s) => s.aggro), cell: 'exterior', x: L.x, z: L.z, faceTo: [CAMIN_HATCH.x, CAMIN_HATCH.z], pose: 'stand', prop: 'candle', popR: 0, quiet: true });
    // after the Mayor's photograph: a day and a night in the cell of the police post
    out.push({ cond: pantiArrested, cell: 'police', x: -2.3, z: -1.8, face: 'S', pose: 'sit', prop: 'none' });
    // his book closed: the walk to the shop takes five minutes again
    out.push({ cond: () => pantiFree() && hour() >= 8 && hour() < 19, cell: 'exterior', x: -3.5, z: -104, face: 'S', path: [[-3.5, -104, 40], [-2.6, -60, 1], [-2.6, -23, 1], [-21, 8, 25, 'stand'], [-4.5, 24, 2], [-2.4, -14, 1], [-2.6, -40, 1]] });
  }
  return out;
}
