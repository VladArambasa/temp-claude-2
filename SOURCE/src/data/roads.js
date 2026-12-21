// THE ROADS AND THEIR CHAIRS (1.1.0). Each of the three roads out of Borcanu has its own quests:
// one for each of the seven factions, one for the Liga Anti-Roșie, one for each of the three
// unfinished buildings (Strada Principală 7, Drumul Combinatului 4 and the Căminul Cultural, closed
// «for renovation» since 2004), and (1.2.0) one for Bloc A1, Scara A, the only building in Borcanu
// that was ever finished — twelve «chairs» — and, above them, the quest of the jar gang and
// the cămin, which the receipt's last part will not print the TOTAL without (data/bon.js).
// Every chair ends one of two ways: A, the road's own (the village round one table; the family's
// favour; the gift given, with patience), or B, the other way. How many chairs end the road's
// own way decides which of the road's three endings it is (systems/story.js, data/endings.js).
import { G } from '../game.js';

const F = () => G.flags;

export const CHAIR_IDS = ['biserica', 'manastire', 'ceaunari', 'fasolari', 'ciupercari', 'cepari', 'mesteri', 'liga', 'p7', 'dc4', 'camin', 'bloc'];
export const CHAIR_NAMES = {
  biserica: 'The Church', manastire: 'The Monastery', ceaunari: 'The Ceaunari', fasolari: 'The Fasolari', ciupercari: 'The Ciupercari',
  cepari: 'The Brotherhood of the Onion', mesteri: 'The Meșteri', liga: 'The Liga Anti-Roșie',
  p7: 'Strada Principală 7', dc4: 'Drumul Combinatului 4', camin: 'The Căminul Cultural', bloc: 'Bloc A1, Scara A',
};

export const ROADS = {
  pnm: {
    name: 'The honest road', hub: 'masaSatului', gang: 'caminSatului', sandu: 'ciorbaPiatra',
    chairs: { biserica: 'pomana', manastire: 'ardeiPlatou', ceaunari: 'turboVolan', fasolari: 'mosBob', ciupercari: 'scoalaPadurii', cepari: 'proiectia', mesteri: 'licitatia', liga: 'linieDreapta', p7: 'casaMarian', dc4: 'casaPaznic', camin: 'redeschiderea', bloc: 'sedintaBloc' },
    aWord: 'at the village\'s table', bWord: 'their own way',
  },
  plm: {
    name: 'The corrupt road', hub: 'favoruri', gang: 'depozitul', sandu: 'ciorbaElectorala',
    chairs: { biserica: 'predica', manastire: 'poarta', ceaunari: 'cazanPrimariei', fasolari: 'fasoleaRosie', ciupercari: 'ciuperciSapca', cepari: 'carteaCepei', mesteri: 'devizul', liga: 'legeaZacustii', p7: 'casaTinel', dc4: 'casaBancii', camin: 'banchetul', bloc: 'votulBlocului' },
    aWord: 'for the family', bWord: 'for yourself',
  },
  bon: {
    name: 'The third road', hub: 'daruri', gang: 'restul', sandu: 'oalaTreviso',
    chairs: { biserica: 'agheasma', manastire: 'sare1612', ceaunari: 'taciunele', fasolari: 'bobulLuiBob', ciupercari: 'ciupercaMiezului', cepari: 'stratul11', mesteri: 'capacul', liga: 'faraRosii', p7: 'scrisoarea', dc4: 'stalpul5', camin: 'maiTarziu', bloc: 'becul' },
    aWord: 'given, with patience', bWord: 'taken',
  },
};
// the quests every road has: Sandu's ciorbă, the jars that walk at night, and the intercom of Bloc A1
export const NEUTRAL_QUESTS = ['ciorbaLuiSandu', 'borcaneFurate', 'interfon'];

// every quest of a road, and the road a quest belongs to
export function roadQuests(r) { const R = ROADS[r]; return R ? [R.hub, R.gang, R.sandu, ...Object.values(R.chairs)] : []; }
const BY_QUEST = {};
for (const [r, R] of Object.entries(ROADS)) {
  for (const q of roadQuests(r)) BY_QUEST[q] = r;
}
export const roadOfQuest = (q) => BY_QUEST[q] || null;
export function chairOfQuest(q) {
  const r = BY_QUEST[q];
  if (!r) return null;
  return Object.entries(ROADS[r].chairs).find(([, id]) => id === q)?.[0] || null;
}

// ---------------------------------------------------------------- outcomes
// F().roadOut: { questId: 'A' | 'B' }, written once, when the quest is completed
export const outcome = (q) => F().roadOut?.[q] || null;
export function setOutcome(q, o) {
  const f = F();
  f.roadOut = f.roadOut || {};
  if (!f.roadOut[q]) f.roadOut[q] = o;
  return f.roadOut[q];
}
// the chairs of a road: how many ended the road's way, the other way, or not at all
export function tally(r = G.fac?.side()) {
  const R = ROADS[r];
  const out = { A: 0, B: 0, none: 0, rows: [] };
  if (!R) return out;
  for (const k of CHAIR_IDS) {
    const q = R.chairs[k];
    const o = G.quests?.isSucceeded(q) ? (outcome(q) || 'A') : null;
    if (o === 'A') out.A++; else if (o === 'B') out.B++; else out.none++;
    out.rows.push({ chair: k, quest: q, o });
  }
  return out;
}
// which of the road's three endings: 'high' (8 or more of the 12 the road's way), 'mid' (4 to 7), 'low'
export const TIER_HIGH = 8, TIER_MID = 4;
export function tier(r = G.fac?.side()) {
  const a = tally(r).A;
  return a >= TIER_HIGH ? 'high' : a >= TIER_MID ? 'mid' : 'low';
}
export const TIER_TITLES = {
  pnm: { high: 'PRIMARUL TUTUROR', mid: 'PRIMARUL COMUNEI BORCANU', low: 'PRIMAR DE HÂRTIE' },
  plm: { high: 'MOȘTENITORUL', mid: 'TRIMISUL PRIMARULUI', low: 'ȚAPUL ISPĂȘITOR' },
  bon: { high: 'RESTUL', mid: 'BONUL', low: 'ÎNTUNERIC' },
};
