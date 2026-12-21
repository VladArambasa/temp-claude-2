// The quests of Benzinăria lui Petrișor and of the Vulcanizare: Roșiitas — Caritas, with tomatoes,
// Mădălina Iuga's — found out and reported (or sold to the neighbours, on commission); and Costel's
// Dacia, with the U-650's engine in her, on the road. Merged into QUESTS by quests.js.
// (The business: systems/benzinarie.js. The talk: data/dialoguesBenz.js. The car: entities/dacia.js.)
import { G } from '../game.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const F = () => G.flags;

// the three who already put money in (the honest road), and the four with money under the
// mattress (the corrupt road) with what each one puts in
export const ROS_WITNESSES = ['pantelimon', 'lenuta', 'bebe'];
export const ROS_MARKS = [['mitica', 300000], ['tache', 400000], ['geta', 150000], ['sandu', 500000]];
const NAMES = { pantelimon: 'Moș Pantelimon', lenuta: 'Tanti Lenuța', bebe: 'Nea Bebe', mitica: 'Nea Mitică', tache: 'Nea Tache', geta: 'Tanti Geta', sandu: 'Domnul Sandu' };

export const BENZ_QUESTS = {
  // ================================================================ ROȘIITAS: the honest road
  rosiitas: {
    title: 'Roșiitas', kind: 'side',
    desc: 'Petrișor, at the petrol station by the bridge, sells Roșiitas, «the mutual aid game of the tomato»: double your money in three days, eight times in all, a tranche every Friday. Half the village has put its savings in. Caritas, 1992 — with tomatoes.',
    stages: {
      10: {
        log: 'Petrișor says the first tranche of Roșiitas is double your money, after three days, and the rest comes «every Friday». Before anybody else puts money in, I should ask the ones who already did how they were paid: Moș Pantelimon, Tanti Lenuța and Nea Bebe.',
        objectives: () => ROS_WITNESSES.map((id) => ({ text: `Ask ${NAMES[id]} about Roșiitas`, done: !!F()['rosHeard_' + id] })),
        target: () => { const id = ROS_WITNESSES.find((k) => !F()['rosHeard_' + k]); return id ? npc(id) : null; },
        auto: () => (ROS_WITNESSES.every((k) => F()['rosHeard_' + k]) ? 20 : 0),
      },
      20: {
        log: 'Pantelimon was paid double once, and has been told «Friday» ever since. Lenuța was never paid; Bebe was — in Lenuța\'s own banknotes, which smell of her onions. Roșiitas pays the old deposits with the new ones. Every Friday evening Relu of Bank-Cor comes for what is left. Petrișor keeps a register on the desk in his kiosk, and leaves the kiosk for the pumps after lunch.',
        objectives: () => [{ text: 'Get the Roșiitas register from the desk in Petrișor\'s kiosk (he is out at the pumps from 2 to 9 in the afternoon)', done: has('registruRosiitas') }],
        target: () => (G.cells?.current?.id === 'benzinarie' ? { x: -2.25, z: 1.2, cell: 'benzinarie' } : door('benzinarie')),
        auto: () => (has('registruRosiitas') ? 30 : 0),
      },
      30: {
        log: 'The register: every payout is somebody else\'s deposit of the same week, and every Friday what is left goes through Bank-Cor to «Tanti M., Platou» — Mădălina Iuga, with a note in her own red ink. A pyramid, like Caritas. The authorities can seal it: the county police (22-22-22) or the Prefecture in Cucuieții din Deal (0234-555-100), from a telephone with signal.',
        objectives: () => [{ text: 'Report Roșiitas by telephone, with the register: the county police (22-22-22) or the Prefecture (0234-555-100)', done: !!F().rosClosed }],
        target: () => null,
      },
    },
    reward: {
      money: 150000, rep: { pantelimon: 10, lenuta: 15, bebe: 10, petrisor: -10 }, skills: { bureaucracy: 3, gossip: 2 }, factions: { cepari: 5 }, achievement: 'caritas',
      lines: ['Roșiitas is sealed: the county has the safe', 'Every depositor gets four lei back in ten', '+150,000 LEI VECHI (the county\'s reward for information)', '+15 Tanti Lenuța, +10 Moș Pantelimon, +10 Nea Bebe', 'The village remembers who closed it'],
    },
  },

  // ================================================================ ROȘIITAS: the corrupt road
  rosiitasAgent: {
    title: 'Agentul Nr. 2', kind: 'side',
    desc: 'Petrișor needs agents for Roșiitas: ten lei in every hundred your people put in, paid on the spot, and your own deposits paid every time. Agents are always paid. That is the whole secret.',
    stages: {
      10: {
        log: 'Petrișor has four names for me, people with money under the mattress: Nea Mitică and Nea Tache (sell to one and the other puts in more, out of spite), Tanti Geta, and Domnul Sandu, back from Italy. Tell them about Pantelimon\'s double. Never say «pyramid». If anybody says «Caritas», say «tomatoes».',
        objectives: () => ROS_MARKS.map(([id]) => ({ text: `Sell Roșiitas to ${NAMES[id]}`, done: !!F()['rosSold_' + id] })),
        target: () => { const m = ROS_MARKS.find(([id]) => !F()['rosSold_' + id]); return m ? npc(m[0]) : null; },
        auto: () => (ROS_MARKS.every(([id]) => F()['rosSold_' + id]) ? 20 : 0),
      },
      20: {
        log: 'Mitică, Tache, Geta and Sandu: one million three hundred and fifty thousand into Roșiitas in one week, and a tenth of it already in my pocket. Petrișor will want to hear it from me.',
        objectives: () => [{ text: 'Tell Petrișor about the four new depositors', done: false }],
        target: () => npc('petrisor'),
      },
    },
    reward: {
      money: 120000, corruption: 15, rep: { petrisor: 15, mitica: -5, tache: -5, geta: -5, sandu: -5 }, skills: { haggling: 4, gossip: 2 }, achievement: 'agent',
      lines: ['Agent nr. 2 of Roșiitas', '+120,000 LEI VECHI (the bonus)', 'Your own deposits are paid, every time', 'Mitică, Tache, Geta and Sandu will hear «Friday» for the rest of their lives'],
    },
  },

  // ================================================================ PE ROȚILE EI: Costel's Dacia, on the road
  daciaDrum: {
    title: 'Pe Roțile Ei', kind: 'side',
    desc: 'Costel\'s Dacia 1300 stands on four wheels again. «She could run,» says Costel. «Not for dignity: for real.» She needs an engine — the old U-650 in the field has one — a battery, and petrol.',
    stages: {
      10: {
        log: 'Costel measured it in 1997, with string: the engine of the U-650 tractor, rusting in the field west of the main road, fits the Dacia. I take it out (I have Costel\'s toolbox); Ionel\'s horse Fulger brings it to the Vulcanizare on the cart; and from Petrișor, at the petrol station by the bridge, a battery — and a canister of petrol, which means Saturday: the petrol comes «in the pipes» at ten, the queue starts at six, and at three it closes.',
        objectives: () => [
          { text: 'Take the engine out of the old U-650 tractor, in the field west of the main road (with Costel\'s toolbox)', done: !!F().engineOut },
          { text: 'Pay Ionel to bring the engine to Costel\'s yard on Fulger\'s cart', done: !!F().engineBrought },
          { text: 'Buy a car battery at Benzinăria lui Petrișor', done: has('acumulator') },
          { text: 'Queue for a canister of petrol at Benzinăria lui Petrișor (Saturday: the queue from 6, the petrol at 10, closed at 15)', done: has('canistraBenzina') },
        ],
        target: () => {
          const T = G.world?.tractorHood;
          if (!F().engineOut) return T ? { x: T.x, z: T.z } : null;
          if (!F().engineBrought) return npc('ionel');
          if (!has('acumulator')) return npc('petrisor');
          if (!has('canistraBenzina')) { const q = G.petrolQueue?.plan?.(); if (q) { const k = q.waiting.length; return { x: -13 + 5.45, z: 161.5 - (-0.35 + 1.05 * k) }; } return npc('petrisor'); }
          return npc('costel');
        },
        auto: () => (F().engineOut && F().engineBrought && has('acumulator') && has('canistraBenzina') ? 20 : 0),
      },
      20: {
        log: 'The engine of the U-650 is in Costel\'s yard, under a blanket, like a sleeping relative. The battery and the petrol are in my bag. Costel has to put her together.',
        objectives: () => [{ text: 'Bring the battery and the petrol to Costel', done: false }],
        target: () => npc('costel'),
      },
      30: {
        log: 'She runs! The U-650\'s engine is in her, the battery under the bonnet and ten litres of petrol in the tank. «She is yours to drive,» Costel says. «I am too old, and I never learnt.» W to go, S to brake and reverse, A and D to steer, Space for the handbrake, E to get in and out.',
        objectives: () => [{ text: 'Drive Costel\'s Dacia (sixty metres will do)', done: !!F().daciaDriven }],
        target: () => (G.dacia && !G.dacia.driving ? { x: G.dacia.pos.x, z: G.dacia.pos.z } : null),
      },
    },
    reward: {
      rep: { costel: 15 }, skills: { repair: 3 }, factions: { mesteri: 5 }, achievement: 'drive',
      lines: ['Costel\'s Dacia runs, and she is yours to drive', 'Petrol: Benzinăria lui Petrișor, on Saturdays, after the queue — 9,000 lei a litre, or a canister', '+15 Reputation with Costel'],
    },
  },
};
