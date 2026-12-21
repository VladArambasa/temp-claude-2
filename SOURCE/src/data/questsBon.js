// The quests of the receipt of prophecy (data/bon.js, systems/bon.js): the receipt itself, the
// backbone of every road, and the three errands of the prophecy's own part — the bus that comes on
// time, the road that is paved, the onion that weeps. Merged into QUESTS by quests.js.
import { G } from '../game.js';
import { BON_STAGE, bonSec, sectionOf, linesOf, lineOk, sectionDone, purpose, side } from './bon.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${WEEK[((d % 7) + 7) % 7]}`);
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

// the part in hand, as objectives: its lines, and, once they are all done, the till
function partObjectives() {
  const n = bonSec();
  const out = linesOf(n).map((l) => ({ text: `«${l.p}» ${l.t}`, done: lineOk(l) }));
  if (sectionDone(n)) out.push({ text: n === 8 ? 'Everything is paid: the till prints the TOTAL by itself' : 'Pay this part at Nea Bebe\'s till, at the inn', done: false });
  return out;
}
// the nearest line still owed that can be pointed at; the inn when they are all done
function partTarget() {
  const n = bonSec();
  if (sectionDone(n)) return n === 8 ? null : door('tavern');
  const P = G.player?.pos;
  let best = null, bd = Infinity;
  for (const l of linesOf(n)) {
    if (lineOk(l) || !l.at) continue;
    let t = null;
    try { t = l.at(); } catch (_) { t = null; }
    if (!t) continue;
    const d = P ? Math.hypot(t.x - P.x, t.z - P.z) : 0;
    if (d < bd) { bd = d; best = t; }
  }
  return best;
}
const partStage = (n) => ({
  log: () => {
    const S = sectionOf(n);
    return S ? `Part ${ROMAN[n]} of the receipt: ${S.en}.` : '';
  },
  objectives: partObjectives,
  target: partTarget,
});

export const BON_QUESTS = {
  bon: {
    title: 'The Receipt of Prophecy', kind: 'main',
    desc: () => `In 1989 till number one of the Magazin Universal «Viitorul» printed a prophecy instead of a receipt, and its cashier walked into the forest. Till number two, on Nea Bebe's bar at the inn, prints the rest — for me, a line at a time. ${purpose()}`,
    stages: {
      10: {
        log: 'The first time I walked into the Hanul Borcanul de Aur, the old till on the bar rattled and printed something by itself. Nea Bebe looked at it, and then at me, for a long time.',
        objectives: () => [{ text: 'Ask Nea Bebe what his till printed' }],
        target: () => npc('bebe'),
      },
      20: {
        log: 'Nea Bebe: «The other half of a receipt. The first half is with the man who printed it — the cashier of till number one, in the city, in 1989. He lives in the forest now. They call him the hermit.» Moș Ilarion\'s camp is on the Poteca Pustnicului, in the Great Forest north of the village.',
        objectives: () => [{ text: 'Take the receipt that printed itself to Moș Ilarion, in the Great Forest' }],
        target: () => npc('ilarion'),
      },
      30: {
        log: 'Moș Ilarion read both halves twice, and wept a little. «The same paper. The same ink. The same customer. Take them to the till that is still printing, and pay. Pay everything. The receipt is never wrong; only late.»',
        objectives: () => [{ text: 'Take both halves of the receipt to Nea Bebe\'s till, at the inn' }],
        target: () => npc('bebe') || door('tavern'),
      },
      40: partStage(1),
      45: partStage(2),
      50: partStage(3),
      55: partStage(4),
      60: partStage(5),
      65: partStage(6),
      70: partStage(7),
      80: {
        log: 'Seven parts paid. The till waits for the eighth: the last part depends on who is paying. The PNM, the old woman on the plateau, or the receipt itself — Moș Ilarion keeps a pen for it.',
        objectives: () => [{ text: 'Choose a road: join the PNM, kiss Mădălina Iuga\'s ring, or sign Moș Ilarion\'s receipt', done: !!side() }],
        target: () => null,
        auto: () => (side() ? 90 : 0),
      },
      90: { ...partStage(8), log: () => `The last part of the receipt: ${sectionOf(8)?.en || ''}.` },
    },
    reward: { achievement: 'bonPaid', lines: ['The receipt of prophecy: paid in full'] },
  },

  // ================================================================ the prophecy's own part
  autobuz: {
    title: 'On Time', kind: 'side',
    desc: 'The receipt: «...when the bus comes on time». Nea Ilie has driven the Rodac Trac since 1987, and never once on time.',
    stages: {
      10: {
        log: 'Nea Ilie is at the wheel of the Rodac Trac from a quarter to six in the morning; between runs the bus waits at the Autogara, on the south road.',
        objectives: () => [{ text: 'Ask Nea Ilie why the Rodac Trac is never on time' }],
        target: () => npc('ilie') || pt(8, 152),
      },
      20: {
        log: 'Nea Ilie: «On time? By whose watch? I have no watch. I go by the bell of the church, and the bell goes by the Părinte, and the Părinte goes by God.» Turbo, at the Ceaunari\'s fire, wears five watches — one for every time zone, and one of them is Borcanu de Jos.',
        objectives: () => [{ text: 'Get Turbo\'s Borcanu de Jos watch', done: has('ceasTurbo') }],
        target: () => npc('turbo') || pt(-143.3, -1.0),
        auto: () => (has('ceasTurbo') ? 30 : 0),
      },
      30: {
        log: 'A watch set to Borcanu de Jos, from Turbo\'s left wrist. It is one minute behind Borcanu de Sus, as it should be.',
        objectives: () => [{ text: 'Give the watch to Nea Ilie' }],
        target: () => npc('ilie') || pt(8, 152),
      },
      40: {
        log: 'Nea Ilie wears the watch. «Once,» he says. «Once, on time. To see what it is like. Be at the Autogara, and you will see it too.» The bus comes down from Borcanu de Sus every two hours, from seven.',
        objectives: () => [{ text: 'Be at the Autogara when the Rodac Trac comes in from Borcanu de Sus', done: !!F().busCameOnTime }],
        target: () => pt(8, 152),
        auto: () => (F().busCameOnTime ? 100 : 0),
      },
    },
    reward: { achievement: 'bus', lines: ['The Rodac Trac, on time, once', 'Nea Ilie keeps the watch'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('autobuz'), 50); },
  },

  asfalt: {
    title: 'The Twelve Metres', kind: 'side',
    desc: 'The receipt: «...and the road is paved». In front of Domnul Sandu\'s mansion, twelve metres of mud and a sign: «AICI SE VA ASFALTA — 2009».',
    stages: {
      10: {
        log: 'Domnul Sandu, back from Italy, stands at his gate from nine to seven, looking at his twelve metres of mud.',
        objectives: () => [{ text: 'Ask Domnul Sandu about his twelve metres' }],
        target: () => npc('sandu') || pt(14.2, -96),
      },
      20: {
        log: 'Sandu: «Four times I paid, from Italy, by Western Union. The asphalt came — I saw the lorry! — and it went into the forest, «for inventory».» The hut of the Ocolul Silvic has been «closed for inventory» since 2009. Pădurarul Silviu has the key, from seven to seven.',
        objectives: () => [{ text: 'Get the asphalt out of the Ocolul Silvic hut', done: has('asfaltSaci') }],
        target: () => npc('silviu') || pt(-26, -139),
        auto: () => (has('asfaltSaci') ? 30 : 0),
      },
      30: {
        log: 'Four sacks of asphalt, from 2009, hard as a sermon. Asphalt goes on hot, and the only fire in the valley big enough is the Ceaunari\'s.',
        objectives: () => [{ text: 'Ask Meșterul Aurel to melt it, at the Ceaunari\'s fire' }],
        target: () => npc('aurel') || pt(-135.6, 8.4),
      },
      40: {
        log: () => `Meșterul Aurel: «The big ceaun, for the stirrer of the prophecy. At seven in the morning, at the twelve metres. Bring nothing: we bring everything.»`,
        objectives: () => [{ text: F().asfaltDay ? `Be at the Twelve Metres ${when(F().asfaltDay)}, from seven in the morning` : 'Be at the Twelve Metres in the morning', done: !!F().roadPaved }],
        target: () => pt(9.5, -96),
        auto: () => (F().roadPaved ? 100 : 0),
      },
    },
    reward: { lines: ['The Twelve Metres are asphalted', 'Domnul Sandu weeps, in Italian'], rep: { sandu: 20 } },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('asfalt'), 50); },
  },

  lacrimi: {
    title: 'Three Tears', kind: 'side',
    desc: 'The receipt: «CEAPĂ (PLÂNGE) x1 ...... 3.00». An onion that weeps, at three.',
    stages: {
      10: {
        log: 'The onion is Dr. Ceapă\'s department.',
        objectives: () => [{ text: 'Ask Dr. Ceapă how an onion weeps' }],
        target: () => npc('ceapa'),
      },
      20: {
        log: 'Dr. Ceapă: «It is not the onion that weeps, brother: it is the one who cuts it. Three tears, the receipt says. Three point zero zero. The Great Onion, in the temple. Only a brother may cut it, and only once.»',
        objectives: () => [{ text: 'Cut the Great Onion, in the temple under Dr. Ceapă\'s tower', done: !!F().onionWept }],
        target: () => door('tower_ceapa'),
        auto: () => (F().onionWept ? 100 : 0),
      },
    },
    reward: { lines: ['Three tears, in a little bottle'], factions: { cepari: 10 } },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('lacrimi'), 50); },
  },
};

void BON_STAGE;
