// THE QUESTS OF 1.1.0, I: the ones every road has, the three roads' hubs, and the jar gang's quest of
// each road. Domnul Sandu's ciorbă; the jars that walk out of the cellars of Borcanu at night, into the
// cellar of the cămin; the Village Table (the PNM), the Family's Favours (the red ring), the Valley's
// Gifts (the hermit's receipt); the Village's Cămin, the Depot and the Change. The chairs of the roads
// are in questsPnm.js, questsPlm.js and questsBonRoad.js. Merged into QUESTS by quests.js.
import { G, formatLei } from '../game.js';
import { ROADS, CHAIR_IDS, CHAIR_NAMES, outcome, tally, TIER_HIGH, TIER_MID, TIER_TITLES } from './roads.js';
import { CAMIN_HATCH } from '../world/camin.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const read = (id) => !!G.inventory?.read?.has(id);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const Q = () => G.quests;
const stage = (q) => Q()?.stage(q) ?? 0;
const ok = (q) => !!Q()?.isSucceeded(q);
const hour = () => G.clock?.hours ?? 12;
const wd = () => (G.clock?.day ?? 1) % 7;
const side = () => G.fac?.side() || null;
void formatLei;

// ---------------------------------------------------------------- the jars that walk at night: who lost one, who saw
// (the dialogues set bf_v_<id> and bf_w_<id>: dialoguesRoads.js)
export const BF_VICTIMS = ['floarea', 'leni', 'veta', 'ileana', 'mitica', 'tache', 'geta', 'bebe', 'haralambie', 'profesoara'];
export const BF_WITNESSES = ['paznic', 'vasile', 'iancu', 'ionel', 'ilie', 'claudiu', 'gheri', 'nuya', 'turbo', 'lenuta', 'bula', 'iosif'];
const victims = () => BF_VICTIMS.filter((v) => F()['bf_v_' + v]).length;
const witnesses = () => BF_WITNESSES.filter((v) => F()['bf_w_' + v]).length;
const nextVictim = () => BF_VICTIMS.find((v) => !F()['bf_v_' + v]);
// the eight full jars in the crates of the cellar, and the doors they were taken from (the third road
// gives them back: questsRoads.js, restul)
export const STOLEN = [
  { id: 'floarea', who: 'Doamna Floarea', door: 'floarea', what: 'from the summer kitchen she never locks' },
  { id: 'leni', who: 'Tanti Leni', door: 'shop', what: 'from the storeroom of the Magazin Mixt' },
  { id: 'veta', who: 'Baba Veta', door: 'veta', what: 'her garlic zacuscă, for the cemetery road' },
  { id: 'ileana', who: 'Baba Ileana', door: 'ileana', what: 'the one she put by for her own funeral' },
  { id: 'mitica', who: 'Nea Mitică', door: 'mitica', what: 'from under the bed, beside the money' },
  { id: 'tache', who: 'Nea Tache', door: 'tache', what: 'from under the bed, beside the other money' },
  { id: 'geta', who: 'Tanti Geta', door: 'geta', what: 'the one with the silver lid (the gold one she lost herself)' },
  { id: 'bebe', who: 'Nea Bebe', door: 'tavern', what: 'from behind the bar of the inn' },
];

// ---------------------------------------------------------------- the hubs: the twelve chairs of a road, as objectives
const HINTS = {};          // filled by the chair quests themselves (their `hint`): who gives them, and when
function chairObjectives(r) {
  const R = ROADS[r], out = [];
  for (const k of CHAIR_IDS) {
    const q = R.chairs[k], def = Q().def(q);
    if (!def) continue;
    const s = Q().state[q];
    const o = ok(q) ? (outcome(q) || 'A') : null;
    let text = `${CHAIR_NAMES[k]} — «${def.title}»`;
    if (o) text += o === 'A' ? ` (${R.aWord})` : ` (${R.bWord})`;
    else if (s?.failed) text += ' (closed)';
    else if (!s) text += ` · ${def.hint || HINTS[q] || 'not begun'}`;
    out.push({ text, done: o === 'A' });
  }
  const g = Q().def(R.gang);
  out.push({ text: `The jar gang and the cămin — «${g?.title || '…'}» (the receipt's last part will not total without it)`, done: ok(R.gang) });
  return out;
}
function hubLog(r) {
  const t = tally(r), T = TIER_TITLES[r];
  return `${t.A} of twelve ${r === 'pnm' ? 'chairs filled at the village\'s table' : r === 'plm' ? 'favours done for the family' : 'gifts given with patience'}. When the receipt's TOTAL prints, the road ends with what is done by then: ${TIER_HIGH} or more — «${T.high}»; ${TIER_MID} to ${TIER_HIGH - 1} — «${T.mid}»; fewer — «${T.low}».`;
}

export const ROADS_QUESTS = {
  // ================================================================ SANDU'S CIORBĂ
  ciorbaLuiSandu: {
    title: 'Sandu\'s Ciorbă', kind: 'side',
    cast: ['sandu', 'aurel', 'nelu', 'maria', 'floarea', 'cipcip'],
    desc: 'Domnul Sandu, back from Italy, has decided to sell ciorbă at his gate: «Nobody visits me; they cannot get through the mud. For a ciorbă, a Romanian walks through anything.»',
    epilogue: {
      A: 'Sandu\'s Ciorbă sells at his gate from nine to seven, across the twelve metres on Cip-Cip\'s planks of 1998: thirty thousand a bowl, and it sobers anybody up at once.',
      none: 'Domnul Sandu stands at his gate from nine to seven, looking at his twelve metres of mud, with the meat, the parmigiano and the confidence, and no ciorbă.',
    },
    stages: {
      10: {
        log: 'Sandu\'s ciorbă is a ciorbă de perișoare, the recipe of a building site in Treviso. He has the meat, the parmigiano and the confidence. He needs a ceaun of the Ceaunari («not a pot from the Șapca»), borș («without borș a ciorbă is a soup, and a soup is an insult») — Baba Maria\'s is the best in thirty kilometres — and leuștean from Doamna Floarea\'s garden.',
        objectives: () => [
          { text: 'A ceaun from Meșterul Aurel, at the Ceaunari\'s fire', done: has('ceaunSandu') || !!F().ciorbaCooked },
          { text: 'Borș from Baba Maria', done: has('borsMaria') || !!F().ciorbaCooked },
          { text: 'Leuștean from Doamna Floarea', done: has('leustean') || !!F().ciorbaCooked },
        ],
        target: () => (!has('ceaunSandu') ? npc('aurel') : !has('borsMaria') ? npc('maria') : !has('leustean') ? npc('floarea') : npc('sandu')),
        auto: () => (has('ceaunSandu') && has('borsMaria') && has('leustean') ? 20 : 0),
      },
      20: {
        log: 'The ceaun, the borș and the leuștean. Domnul Sandu will want to cook it himself; he does not let anybody near a ciorbă since Treviso.',
        objectives: () => [{ text: 'Bring them to Domnul Sandu, at his gate' }],
        target: () => npc('sandu') || pt(14.2, -96),
      },
      30: {
        log: 'Sandu\'s Ciorbă is cooked, and it is good. Nobody comes: between the road and his gate there are twelve metres of mud, «AICI SE VA ASFALTA — 2009». Cip-Cip has had planks lying at Strada Principală 7 since 1998.',
        objectives: () => [
          { text: 'Ask Cip-Cip for planks', done: has('scanduri') || !!F().sanduPlanks },
          { text: 'Lay them across the Twelve Metres', done: !!F().sanduPlanks },
        ],
        target: () => (has('scanduri') ? pt(9.5, -96) : npc('cipcip')),
        auto: () => (F().sanduPlanks || F().roadPaved ? 40 : 0),
      },
      40: {
        log: () => (F().roadPaved ? 'The Twelve Metres are asphalted: the customers can come. The first is whoever brought him the pot.' : 'A walkway of planks over the mud, from the road to Sandu\'s gate. The first customer is whoever laid it.'),
        objectives: () => [{ text: 'Be Domnul Sandu\'s first customer' }],
        target: () => npc('sandu') || pt(14.2, -96),
      },
    },
    drops: [
      { id: 'planks', at: { x: 8.5, z: -96 }, radius: 2.4, verb: 'Pune Scândurile', sub: 'Cei Doisprezece Metri de noroi', cond: () => has('scanduri') && !F().sanduPlanks && !F().roadPaved,
        use: () => { G.inventory.remove('scanduri', 1); F().sanduPlanks = true; G.audio?.play('scrape'); G.ui.notify('Five planks of 1998, end to end, from the road to Domnul Sandu\'s gate. They sink a little, then think better of it. A walkway to a ciorbă.', 'skill'); } },
    ],
    reward: { items: [['ciorbaSandu', 3]], rep: { sandu: 15 }, skills: { cooking: 3 }, achievement: 'ciorbaSandu', lines: ['Sandu\'s Ciorbă, at his gate, nine to seven: 30,000 LEI VECHI', '+3 Sandu\'s Ciorbă', 'It heals, and it sobers you up'] },
  },

  // ================================================================ THE JARS THAT WALK AT NIGHT
  borcaneFurate: {
    title: 'The Jars That Walk at Night', kind: 'side',
    cast: [...BF_VICTIMS, ...BF_WITNESSES, 'tinel', 'relu', 'feri', 'ceapa', 'gica', 'petrisor', 'dorel', 'remus', 'mihai', 'pavel', 'viorica', 'florica', 'marsia', 'mirela', 'bebe', 'costel', 'pantelimon', 'gogu', 'maria'],
    desc: 'In the small hours of Tuesday and Friday, jars of zacuscă walk out of the cellars of Borcanu de Jos — the best ones, by name, as if somebody had a list — and in the place of each, an onion.',
    stages: {
      10: {
        log: 'An onion where every jar was: the sign of Peștera Cepei, says Baba Maria, the Onion Cave, where Gogu\'s bandits live. But the cave is an hour away, and the jars go on Tuesday and Friday nights. Somebody should ask the people who lost them.',
        objectives: () => [{ text: `Ask the people who lost a jar (${Math.min(3, victims())}/3)`, done: victims() >= 3 }],
        target: () => { const v = nextVictim(); return v ? (v === 'leni' ? door('shop') : npc(v)) : null; },
        auto: () => (victims() >= 3 ? 20 : 0),
      },
      20: {
        log: () => `Only full jars, only the good ones, always on a Tuesday or a Friday, between one and three in the morning, and never a lock broken. They do not go to the cave that night: somewhere in the village there must be a place to put them.${witnesses() ? ` Who was awake has said: ${witnesses()} of them. One said «the cămin».` : ' Who is awake at that hour? The watchman of the Combinat, Vasile at his fence, Moș Iancu at the fire…'}`,
        objectives: () => [
          { text: 'Ask who is awake at night (the watchman, Vasile, Moș Iancu, Ionel, Nea Ilie…)', done: witnesses() >= 2 },
          { text: 'Look at the back of the Căminul Cultural — or watch it in the small hours of a Tuesday or a Friday', done: !!F().hatchClue || !!F().sawDelivery26 },
        ],
        target: () => pt(CAMIN_HATCH.x, CAMIN_HATCH.z),
        auto: () => (F().hatchClue || F().sawDelivery26 ? 30 : 0),
      },
      30: {
        log: 'The cămin. Closed «for renovation» since 2004; its coal chute padlocked from inside, its step swept. The front door has a key, somewhere: the Primărie signed it out in 2004. Doamna Mirela keeps a copy of everything. Costel opens anything with a piece of wire. And on a delivery night, the chute is open.',
        objectives: () => [{ text: 'Get into the Căminul Cultural (Doamna Mirela\'s copy of the key, Costel and his wire, or the coal chute on a Tuesday or Friday night)', done: !!F().caminEntered || !!F().caminCellarSeen }],
        target: () => door('camin') || pt(-12, -25),
        auto: () => (F().caminEntered || F().caminCellarSeen ? 40 : 0),
      },
      40: {
        log: 'The hall of the cămin under its dust: the stage, the curtain, the rows of chairs, the office of the director. Under the stage, a small door.',
        objectives: () => [
          { text: 'Go down into the cellar of the cămin', done: !!F().caminCellarSeen },
          { text: 'Read the register on the table', done: read('caietBorcane') },
          { text: 'And the note under the lantern', done: read('biletGogu') },
        ],
        target: () => door('camin') || pt(-12, -25),
        auto: () => (read('caietBorcane') && read('biletGogu') ? 50 : 0),
      },
      50: {
        log: '«CAIETUL CU BORCANE. Gh. Pantelimon, Director, Căminul Cultural (1962–2004).» Every jar of his late wife Lucreția\'s zacuscă lent out full since 1950, and never given back; and since March, ticked off, one by one, «recovered by Gogu». «Grandpa,» the note begins.',
        objectives: () => [{ text: 'Talk to Moș Pantelimon about the cellar of the cămin' }],
        target: () => npc('pantelimon'),
      },
      60: {
        log: 'Moș Pantelimon, ninety-one, and his grandson Gogu, and four men of Borcanu de Sus that the Combinat let go in 2009. A jar is given back: that is the law of the valley. What to do about it depends on which road you are on.',
        objectives: () => [{ text: 'Decide what to do about it — once you have chosen a road (the PNM, the red ring, or the hermit\'s receipt)', done: !!side() }],
        target: () => null,
      },
    },
    reward: { rep: { pantelimon: 5 }, skills: { gossip: 4 }, lines: ['You know who walks the jars at night', 'The road you are on decides the rest'] },
  },

  // ================================================================ THE HUBS
  masaSatului: {
    title: 'The Village Table', kind: 'main',
    cast: ['claudiu'],
    desc: 'Claudiu V. Todor: «A mayor is elected by factions; he governs a table. At my table there will be a chair for every guild of this valley, one for the Liga, one for each of the three buildings of Borcanu that nobody has finished, and one for the only one anybody ever did — Bloc A1, Scara A. Twelve chairs. Fill them, and the valley will sit down together for the first time since 1947.»',
    stages: { 10: { log: () => hubLog('pnm'), objectives: () => chairObjectives('pnm'), target: () => null } },
    reward: { lines: ['The table of the commune of Borcanu'] },
  },
  favoruri: {
    title: 'The Family\'s Favours', kind: 'main',
    cast: ['iuga'],
    desc: 'Doamna Mădălina Iuga: «A family does not ask for votes. It collects favours. Every guild of this valley owes us one, and the Liga, and the three buildings nobody has finished, and the bloc, with its nineteen votes. Collect them for the family, and the family will remember you. Collect them for yourself, and the family will remember that too.»',
    stages: { 10: { log: () => hubLog('plm'), objectives: () => chairObjectives('plm'), target: () => null } },
    reward: { lines: ['The family\'s book of favours'] },
  },
  daruri: {
    title: 'The Valley\'s Gifts', kind: 'main',
    cast: ['ilarion'],
    desc: 'Moș Ilarion: «The First Borcan is empty, under the cellar under the cellar. The receipt fills it with zacuscă. The valley fills it with what it gives: one gift of every guild, of the Liga, of the three buildings that wait, and of the bloc that was finished. Given — not taken. NUMERAR: RĂBDARE. Patience is the price.»',
    stages: { 10: { log: () => hubLog('bon'), objectives: () => chairObjectives('bon'), target: () => null } },
    reward: { lines: ['The gifts of the valley, for the First Borcan'] },
  },

  // ================================================================ THE JAR GANG, ON EACH ROAD
  // ---- the honest road: in front of the village, or among neighbours
  caminSatului: {
    title: 'The Village\'s Cămin', kind: 'main', road: 'pnm',
    cast: ['pantelimon', 'bula', 'floarea', 'leni', 'veta', 'geta', 'ileana', 'maria', 'haralambie', 'bebe', 'mitica', 'tache', 'gogu', 'cipcip'],
    desc: 'The jar gang of Peștera Cepei, its depot in the cellar of the cămin, and Moș Pantelimon with the keys. The PNM does not do things in the dark — but the village can settle it two ways.',
    stages: {
      10: {
        log: 'In front of everybody: a complaint signed by the people robbed, Agent-șef Bulă, and a meeting of the village in the cămin. Or among neighbours: the village gives Moș Pantelimon back the jars it owes him, and he closes his book.',
        objectives: () => [{ text: 'Tell Moș Pantelimon how it will be settled' }],
        target: () => npc('pantelimon'),
      },
      // A: in front of the village
      20: {
        log: 'A complaint, says Agent-șef Bulă: «No complaint, no theft. That is the law.» Signed by three of the people robbed.',
        objectives: () => [
          { text: 'Get the form of a complaint from Agent-șef Bulă', done: has('plangere') || (F().plangereSigs || 0) >= 3 },
          { text: `Signatures of the robbed: Doamna Floarea, Tanti Leni, Baba Veta… (${Math.min(3, F().plangereSigs || 0)}/3)`, done: (F().plangereSigs || 0) >= 3 },
          { text: 'Give the signed complaint to Agent-șef Bulă' },
        ],
        target: () => (!has('plangere') ? npc('bula') : (F().plangereSigs || 0) >= 3 ? npc('bula') : (!F().plangere_floarea ? npc('floarea') : !F().plangere_leni ? door('shop') : !F().plangere_veta ? npc('veta') : npc('geta'))),
      },
      30: {
        log: 'Agent-șef Bulă: «Saturday, at six in the evening, a meeting of the village, in the cămin. I bring Moș Pantelimon. The gendarmes bring Gogu and his boys from the cave: they like a walk in the forest, and I have a cousin.»',
        objectives: () => [{ text: 'Be at the cămin on Saturday, from six in the evening (the meeting of the village)' }],
        target: () => door('camin') || pt(-12, -25),
        meet: { when: () => wd() === 5 && hour() >= 17.8 && hour() < 21, at: () => ({ x: -12, z: -27, r: 14 }), run: () => G.roads.gangPnmA() },
      },
      // B: among neighbours
      40: {
        log: 'Baba Maria has kept a hundred empty jars in her shed since 1998: Lucreția\'s, «to give back to Panti when he stops counting». And in the Jar Ledger the living still owe him: Floarea, Leni, Veta, Părintele Haralambie, Nea Bebe, Mitică and Tache.',
        objectives: () => [
          { text: 'Ask Baba Maria for Lucreția\'s hundred jars', done: !!F().mariaJarsBack },
          { text: `Get back the jars the living owe him (${Math.min(5, F().owedBack || 0)}/5 households)`, done: (F().owedBack || 0) >= 5 },
          { text: 'Bring it all to Moș Pantelimon', done: !!F().ledgerClosed },
        ],
        target: () => (!F().mariaJarsBack ? npc('maria') : (F().owedBack || 0) < 5 ? null : npc('pantelimon')),
        auto: () => (F().ledgerClosed ? 50 : 0),
      },
      50: {
        log: 'Moș Pantelimon has closed the Jar Ledger. «Tell Gogu: the jars are home. Tell him to come down, and to bring the boys. Cip-Cip needs hands; he has needed them since 1998.»',
        objectives: () => [{ text: 'Tell Gogu, in Peștera Cepei (he talks after a beating)' }],
        target: () => pt(-146, -279),
      },
    },
    epilogue: {
      A: 'The jar gang of Peștera Cepei did a month in Cucuieții, «for the record», and came back to an empty cave; the key of the cămin hangs at the Primărie now, on a nail with the village\'s name on it.',
      B: 'Gogu and his four men of Sus came down from the cave and lay bricks for Cip-Cip, for wages; Moș Pantelimon closed the Jar Ledger with a straight line, and walks to the shop in five minutes.',
      none: 'The jars still walk out of the cellars of Borcanu on Tuesdays and Fridays, and an onion comes back in their place.',
    },
    outcomes: {
      A: { reward: { factions: { biserica: 5, cepari: -10 }, rep: { bula: 10, pantelimon: -20 }, lines: ['The jars are back with their owners', 'Gogu and his men, a month in Cucuieții, for the record', 'The key of the cămin is the village\'s'] }, flags: { gangArrested: true, caminVillage: true } },
      B: { reward: { factions: { cepari: 10, mesteri: 5 }, rep: { pantelimon: 25, maria: 10 }, lines: ['Lucreția\'s jars are home, and the book is closed', 'Gogu and his men come down to work for Cip-Cip', 'The key of the cămin is the village\'s'] }, flags: { gangReformed: true, caminVillage: true }, after: () => { G.flags.goguReformedAt = G.clock.abs(); } },
    },
  },
  // ---- the corrupt road: the gang works for the family, or the Mayor catches it for the cameras
  depozitul: {
    title: 'The Depot', kind: 'main', road: 'plm',
    cast: ['rodica', 'gogu', 'pantelimon', 'tinel', 'primar', 'bula', 'lili'],
    desc: 'A depot of stolen jars in the cellar of a building the Primărie has paid to renovate every year since 2004. Doamna Rodica will know what it is worth.',
    stages: {
      10: {
        log: 'The family should know what is in the cellar of the cămin. Doamna Rodica is at the Șapca, eight to eight.',
        objectives: () => [{ text: 'Tell Doamna Rodica about the cellar of the cămin' }],
        target: () => npc('rodica') || door('sapca'),
      },
      // A: the gang works for the family
      20: {
        log: 'Doamna Rodica: «A gang that collects by list. We have lists.» The handcart goes on Tuesdays and Fridays — to the back door of the Șapca from now on, and from the cellars of the people who vote wrong. Gogu will want to hear it from somebody, and his grandfather will want something for it.',
        objectives: () => [
          { text: 'Put it to Gogu, in Peștera Cepei (he talks after a beating)', done: !!F().goguFamily },
          { text: 'Put it to Moș Pantelimon', done: !!F().pantelimonFamily },
          { text: 'Tell Doamna Rodica it is done' },
        ],
        target: () => (!F().goguFamily ? pt(-146, -279) : !F().pantelimonFamily ? npc('pantelimon') : npc('rodica')),
      },
      // B: the Mayor's catch
      30: {
        log: 'The Mayor: «The Primărie catches the jar thieves — the week before the election. With a photograph.» Agent-șef Bulă will be behind the cămin on the next delivery night, in the small hours of a Tuesday or a Friday, with the Mayor and a lantern, and they want you there to point.',
        objectives: () => [{ text: F().nightShiftDown ? 'Be at Moș Pantelimon\'s gate in the morning, from seven to ten (the night shift is dead: they arrest him at home)' : 'Be behind the cămin in the small hours of a Tuesday or a Friday (one to three)' }],
        target: () => (F().nightShiftDown ? pt(-12, -110) : pt(CAMIN_HATCH.x, CAMIN_HATCH.z)),
        meet: {
          when: () => (F().nightShiftDown ? hour() >= 7 && hour() < 10 : G.roads.deliveryNow()),
          at: () => (F().nightShiftDown ? { x: -12, z: -110, r: 16 } : { x: CAMIN_HATCH.x, z: CAMIN_HATCH.z, r: 18 }),
          run: () => G.roads.gangPlmB(),
        },
      },
    },
    epilogue: {
      A: 'The handcart of Peștera Cepei goes to the back door of the Șapca now, from the cellars of the people who vote wrong; Tinel relabels the jars «Zacuscă de Casă», and Moș Pantelimon has a title and a stamp.',
      B: 'The Mayor caught the jar thieves for a photograph the week before the election: Moș Pantelimon, ninety-one, spent a day and a night in the chain-link cell, and Gogu remembers your face.',
      none: 'The jars still walk out of the cellars of Borcanu on Tuesdays and Fridays, and the Primărie renovates the cămin they walk into.',
    },
    outcomes: {
      A: { reward: { money: 60000, corruption: 15, rep: { rodica: 15, pantelimon: 10 }, lines: ['The handcart goes to the back door of the Șapca now', 'Tinel relabels: «ZACUSCĂ DE CASĂ — ȘAPCA»', '+60,000 LEI VECHI'] }, flags: { gangFamily: true } },
      B: { reward: { money: 30000, corruption: 5, factions: { cepari: -30 }, rep: { primar: 15, pantelimon: -40 }, lines: ['The Mayor catches the jar thieves, for the photograph', 'Moș Pantelimon, ninety-one, at the police post', '+30,000 LEI VECHI'] }, flags: { gangCaught: true, goguGrudge: true } },
    },
  },
  // ---- the third road: the change given back
  restul: {
    title: 'The Change', kind: 'main', road: 'bon',
    cast: ['ilarion', 'gogu', 'pantelimon', 'floarea', 'leni', 'veta', 'ileana', 'mitica', 'tache', 'geta', 'bebe'],
    desc: 'REST: ZACUSCĂ. The receipt\'s change: whatever was taken in the valley goes back where it was taken from before the stirrer can go.',
    stages: {
      10: {
        log: 'In your pocket the receipt of prophecy has a new line, in faint purple, under the last part: «REST: BORCANE x8 ..... ÎNAPOI». Moș Ilarion will know what it means.',
        objectives: () => [{ text: 'Ask Moș Ilarion about the new line on the receipt' }],
        target: () => npc('ilarion'),
      },
      20: {
        log: 'Moș Ilarion: «Eight full jars, in the crates of the cellar of the cămin. Each goes back to the cellar it walked out of. How — that is yours. At night, as they went, unseen: then the jars came back by themselves, and the valley will believe it. Or by daylight, with the book read out: then everybody knows, and nothing is left to believe.»',
        objectives: () => [{ text: `Take the eight stolen jars from the crates in the cellar of the cămin (${Math.min(8, G.inventory?.count('borcanFurat') || 0)}/8)`, done: (G.inventory?.count('borcanFurat') || 0) >= 8 || G.roads?.returnedCount?.() > 0 }],
        target: () => door('camin') || pt(-12, -25),
        auto: () => ((G.inventory?.count('borcanFurat') || 0) >= 8 ? (F().restulWay === 'B' ? 40 : 30) : 0),
      },
      // A: at night, on the doorsteps, unseen
      30: {
        log: 'At night, from ten to five, every jar on the doorstep it walked from — and nobody to see you do it. Floarea, Leni, Veta, Ileana, Mitică, Tache, Geta, Nea Bebe.',
        objectives: () => [{ text: `Leave each jar on its doorstep, at night, unseen (${G.roads?.dropsDone('restul') || 0}/8)`, done: (G.roads?.dropsDone('restul') || 0) >= 8 }],
        target: () => G.roads?.nextDoorstep?.() || null,
        auto: () => ((G.roads?.dropsDone('restul') || 0) >= 8 ? 35 : 0),
      },
      35: {
        log: 'Eight jars on eight doorsteps. In the morning the village will find them.',
        objectives: () => [{ text: 'Be in Borcanu de Jos in the morning (from seven to eleven)' }],
        target: () => pt(0, 4),
        meet: { when: () => hour() >= 7 && hour() < 11 && G.clock.abs() - (F().restulLastAt || 0) >= 2, at: () => ({ x: 0, z: 30, r: 150 }), run: () => G.roads.gangBonA() },
      },
      // B: by daylight, in person, with the book read out
      40: {
        log: 'By daylight, in person: each jar into the hands it was taken from, and the name of the one who took it said out loud. Floarea, Leni, Veta, Ileana, Mitică, Tache, Geta, Nea Bebe.',
        objectives: () => [{ text: `Give each jar back, in person, by daylight (${Math.min(8, F().restulHanded || 0)}/8)`, done: (F().restulHanded || 0) >= 8 }],
        target: () => { const s = STOLEN.find((x) => !F()['restulHand_' + x.id]); return s ? (s.id === 'leni' ? door('shop') : s.id === 'bebe' ? door('tavern') : npc(s.id)) : null; },
        auto: () => ((F().restulHanded || 0) >= 8 ? 100 : 0),
      },
    },
    drops: STOLEN.map((s) => ({
      id: s.id, door: s.door, radius: 1.3,
      verb: 'Lasă Borcanul', sub: `Pragul: ${s.who}`,
      cond: () => stage('restul') === 30 && has('borcanFurat'),
      use: () => G.roads.leaveJar(s),
    })),
    epilogue: {
      A: 'The eight stolen jars came home by themselves in one night, on eight doorsteps, and the village believes it to this day; Moș Pantelimon closed his book, and nobody asked him why.',
      B: 'Every stolen jar went back by daylight into the hand it was taken from, with the name said out loud: everybody in Borcanu knows whose grandson Gogu is, and the jars are home.',
      none: 'The eight jars are still in the crates in the cellar of the cămin, under Moș Pantelimon\'s labels.',
    },
    outcomes: {
      A: { reward: { items: [['zacusca', 2]], factions: { biserica: 3, manastire: 3, ceaunari: 3, fasolari: 3, ciupercari: 3, cepari: 6, mesteri: 3 }, rep: { pantelimon: 20 }, lines: ['The jars came home by themselves, the village says', 'Moș Pantelimon has closed his book', 'REST: BORCANE x8 ..... ÎNAPOI ✓'] }, flags: { jarsMiracle: true } },
      B: { reward: { items: [['zacusca', 2]], factions: { biserica: 3, cepari: -10 }, rep: { pantelimon: -15 }, lines: ['Every jar back in the hand it was taken from', 'Everybody knows whose grandson Gogu is', 'REST: BORCANE x8 ..... ÎNAPOI ✓'] }, flags: { jarsOpen: true } },
    },
  },
};

// the gang quests are finished by systems/roads.js (finish) when their stage hits 100 by auto
for (const q of ['restul']) {
  const d = ROADS_QUESTS[q];
  d.onStage = (n) => { if (n === 100 && !G.quests.isDone(q)) setTimeout(() => G.roads?.finish(q, 'B'), 50); };
}
export { chairObjectives, hubLog };
