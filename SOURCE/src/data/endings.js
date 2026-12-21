// THE NINE ENDINGS (1.1.0). Each of the three roads out of Borcanu ends one of three ways, by how many
// of its twelve chairs ended the road's own way when the receipt's TOTAL printed (data/roads.js: tier):
// eight or more, four to seven, fewer. After the ending, the valley afterwards: every chair, the jar
// gang and Domnul Sandu, as their quests ended (the quests' epilogues). systems/story.js shows them.
import { G } from '../game.js';
import { QUESTS } from './quests.js';
import { ROADS, CHAIR_IDS, CHAIR_NAMES, tier, tally, outcome, TIER_TITLES } from './roads.js';

const F = () => G.flags;
const Q = () => G.quests;
const ok = (q) => !!Q()?.isSucceeded(q);
const out = (q) => (ok(q) ? outcome(q) || 'A' : null);
const list = (a) => (a.length <= 1 ? a.join('') : `${a.slice(0, -1).join(', ')} and ${a[a.length - 1]}`);
// the chairs of a road that ended its own way (A) or the other (B), by name
const chairsBy = (r, o) => CHAIR_IDS.filter((k) => out(ROADS[r].chairs[k]) === o);

// ---------------------------------------------------------------- the valley, afterwards
export function afterwards(r) {
  const R = ROADS[r];
  if (!R) return [];
  const lines = [];
  for (const k of CHAIR_IDS) {
    if (k === 'bloc') continue;                 // (the bloc has a page of its own, below)
    const q = R.chairs[k], o = out(q);
    const t = QUESTS[q]?.epilogue?.[o || 'none'];
    if (t) lines.push(`${CHAIR_NAMES[k]}. ${t}`);
  }
  // Bloc A1, Scara A: its chair on this road, and the intercom of 1997 (every road's)
  const bq = R.chairs.bloc;
  const bloc = [QUESTS[bq]?.epilogue?.[out(bq) || 'none'], QUESTS.interfon?.epilogue?.[ok('interfon') ? 'A' : 'none']].filter(Boolean);
  const g = QUESTS[R.gang]?.epilogue?.[out(R.gang) || 'none'];
  const sandu = QUESTS[R.sandu]?.epilogue?.[out(R.sandu) || 'none'] || QUESTS.ciorbaLuiSandu?.epilogue?.[ok('ciorbaLuiSandu') ? 'A' : 'none'];
  return [
    { head: 'THE VALLEY, AFTERWARDS', items: lines },
    { head: 'BLOC A1, SCARA A', items: bloc },
    { head: 'THE JARS THAT WALKED AT NIGHT', items: [g].filter(Boolean) },
    { head: 'DOMNUL SANDU', items: [sandu].filter(Boolean) },
  ].filter((s) => s.items.length);
}

// ---------------------------------------------------------------- the honest road
function honest(t) {
  const f = F(), T = tally('pnm');
  const lamps = ok('lumini') ? ', which work' : ', which did not come on';
  const boiling = f.boilingWinner === 'player'
    ? 'The Golden Cauldron is on Doamna Floarea\'s sideboard. She dusts it twice a day: once for herself, once for her mother.'
    : 'The Golden Cauldron stayed with the Pătlăgeni, for the eightieth time. The village elected you anyway, which nobody in Borcanu had ever done to a man who lost the Boiling.';
  const tunnel = f.mesteriUnited
    ? 'On Monday the Meșteri go to the tunnel: Mărsia welds the arches, Cip-Cip lays the bricks, Costel does the wiring out of habit. For once, «next week» is this week.'
    : 'Your first paper as mayor: the fund for the tunnel, back where it belongs. The county sends men; the river sends sand; the Mayor\'s cousin sends nothing, for once.';
  const extra = [
    f.iugaDefeated && `Mădălina Iuga peels onions in the refectory of the monastery. The plateau is the Order's again${f.hrisovReturned ? ', on paper and in fact' : ', in fact if not on paper'}${out('ardeiPlatou') === 'A' ? ', and the glasshouses grow peppers, in straight rows and crooked ones' : ''}.`,
    ok('unire') && 'On Wednesdays and Fridays the two towers still fight in the square, for the exercise. On Sundays they eat from the same jar.',
    (f.priestExposed || f.priestRepented) && 'On Sunday the Cutia Milei is full, and the communion wine is made of grapes.',
    f.feriJailed && 'Feri Sămădăul has a cell with a window in Cucuieții din Deal. Relu waves at the bus.',
  ].filter(Boolean);
  const seated = chairsBy('pnm', 'A').map((k) => CHAIR_NAMES[k].replace(/^The /, 'the '));
  if (t === 'high') {
    return {
      title: TIER_TITLES.pnm.high, sub: `THE HONEST WAY · THE VILLAGE TABLE: ${T.A} OF TWELVE CHAIRS`,
      paras: [
        `The commune of Borcanu — Borcanu de Jos and Borcanu de Sus — has elected its first mayor since 1947 who is not a Pătlăgeanu. The count was read out in the square at nine, by the light of the street lamps${lamps}, and for the first time anybody can remember there was nobody standing on the other side of the square.`,
        `On the first Saturday the Captain's long table goes into the cămin, under the stage, and the chairs are filled: ${list(seated)}. Doamna Floarea sits at the head of it, because somebody has to, and says grace, because nobody else will.`,
        boiling,
        'Borcanu de Sus sends its congratulations down on the Rodac Trac, in an envelope, with a list: the road, the scale at the dispensary, the safe of the old townhall, and somebody to come up on Wednesdays from ten to a quarter past. At the bottom, in another hand: «The road first.»',
        tunnel,
        ...extra,
        `At the end of the month the tunnel is empty, and nobody needs a stretcher to leave any more. The bus that brought you stops at the old stop, and the driver leans out and says: «Borcanu de Jos. Nobody gets ON at Borcanu de Jos.» ${f.p7Done ? 'Vasile is not at his fence. He is at number seven, with Marian, hanging a gate.' : 'Vasile, at his fence, says nothing at all. He waves.'}`,
      ],
      achievement: 'primarTuturor',
    };
  }
  if (t === 'low') {
    return {
      title: TIER_TITLES.pnm.low, sub: `THE HONEST WAY · THE VILLAGE TABLE: ${T.A} OF TWELVE CHAIRS`,
      paras: [
        `The commune of Borcanu has elected a mayor who is not a Pătlăgeanu. On paper. The count is read out in the square at nine, by the light of the street lamps${lamps}; the square applauds, politely, and goes home to its own kitchens.`,
        `On Monday you sit in the Mayor's office with the Captain's green notebook, and nobody comes. The guilds of the valley settled their affairs their own way${T.B ? '' : ', or not at all'}; the Captain's long table stands in the cămin with ${T.A ? `${T.A === 1 ? 'one chair' : `${T.A} chairs`} at it besides yours` : 'one chair at it, yours'}.`,
        'The Pătlăgeni stay where they were: in the Șapca, in the bank, in the second pew. Doamna Rodica sends you a jar of bulion with a card: «For the new mayor, from the old family.» Agent-șef Bulă salutes you in the street, and goes and asks the other Mayor what to do.',
        boiling,
        tunnel,
        'At the end of the month the county empties the tunnel, because a paper says so. The bus comes, on a Tuesday. You could get on it. Vasile, at his fence, says: «They elected you. Now they will see.» He does not say who will see what.',
      ],
      achievement: 'primarHartie',
    };
  }
  return {
    title: TIER_TITLES.pnm.mid, sub: `THE HONEST WAY: THE GREAT BOILING AND THE ELECTION · THE VILLAGE TABLE: ${T.A} OF TWELVE`,
    paras: [
      `The commune of Borcanu — Borcanu de Jos and Borcanu de Sus — has elected its first mayor since 1947 who is not a Pătlăgeanu. The count was read out in the square at nine, by the light of the street lamps${lamps}.`,
      'Borcanu de Sus sends its congratulations down on the Rodac Trac, in an envelope, with a list: the road, the scale at the dispensary, the safe of the old townhall, and somebody to come up on Wednesdays from ten to a quarter past.',
      boiling,
      tunnel,
      ...extra,
      `The Captain's long table stands in the cămin with ${T.A} chairs filled — ${list(seated)} — and the rest pushed in, waiting, the way chairs wait in Borcanu: for years, and without complaint.`,
      'At the end of the month the tunnel is empty, and nobody needs a stretcher to leave any more. The bus that brought you — stuck on this side since the day you came — stops at the old stop, and the driver leans out and says: «Borcanu de Jos. Nobody gets ON at Borcanu de Jos.» Vasile, at his fence, says nothing at all. He waves.',
    ],
    achievement: null,
  };
}

// ---------------------------------------------------------------- the corrupt road
// what you did for yourself, the way the family's file puts it
const SELF = {
  predica: 'half of the Părinte\'s envelope', poarta: 'a toll on the family\'s handcart', cazanPrimariei: 'the Primărie\'s bulion invoiced at three times',
  fasoleaRosie: 'the Fasolari\'s seal on your own jars', ciuperciSapca: 'the children\'s map sold to Nea Hribu', carteaCepei: 'the Book of the Onion, kept',
  devizul: 'a consultant\'s fee', legeaZacustii: 'the Liga\'s own megaphone, sold back to it', casaTinel: 'Strada Principală 7 in your own name',
  casaBancii: 'Drumul Combinatului 4, bought with its debt', banchetul: 'the door money of the banquet',
  votulBlocului: 'the register and the keys of Bloc A1',
};
function corrupt(t) {
  const f = F(), T = tally('plm'), c = G.fac?.corruption?.() ?? 0;
  const self = CHAIR_IDS.map((k) => ROADS.plm.chairs[k]).filter((q) => out(q) === 'B').map((q) => SELF[q]).filter(Boolean);
  const village = `In Borcanu the Pătlăgeni have their ${f.boilingWinner === 'rodica' ? 'eightieth Cauldron and their ' : ''}tenth term. The tomatoes come at night${out('poarta') === 'A' ? ', and now by day' : ''}. The dead vote. Doamna Floarea hoes her rows as if they owed her money.`;
  if (t === 'high') {
    return {
      title: TIER_TITLES.plm.high, sub: `THE OTHER WAY · CORRUPTION ${c} / 100 · THE FAMILY'S FAVOURS: ${T.A} OF TWELVE`,
      paras: [
        `The Mayor's black car waits at the door of the Primărie with the engine running and the driver asleep, and does not take you to the Prefect. It takes you west, past the monastery, ${out('poarta') === 'A' ? 'through the gate in the rock, which opens by day now,' : 'through the gate in the rock'} and up the old tunnel to the plateau.`,
        'Mădălina Iuga receives you in her rocking chair, in black and red, with a tomato of 1921 on a saucer. «Every guild of this valley owed us a favour,» she says, «and you collected them for the family. Nearly all of them. Nobody has done that since 1947. Not even I.» She takes the red ring off her finger, slowly, as if it had grown there, and holds it out.',
        'The Prefect gets his envelope and his jar by post. You do not go back to the city. You are the family now: the Șapca, the bank, the second pew, the tunnel and the plateau. The Mayor calls you «nepoate». Doamna Rodica keeps your ledger. Tinel brings you hot dogs.',
        village,
        'Somewhere on a plateau behind the mountain a very old woman rocks, and smiles, and watches her tunnel. Beside her there is a second rocking chair. It is yours.',
      ],
      achievement: 'mostenitor',
    };
  }
  if (t === 'low') {
    return {
      title: TIER_TITLES.plm.low, sub: `THE OTHER WAY · CORRUPTION ${c} / 100 · FOR YOURSELF: ${T.B} OF TWELVE`,
      paras: [
        'The Mayor\'s black car waits at the door of the Primărie with the engine running and Agent-șef Bulă in the back seat, awake.',
        `In Cucuieții din Deal the Prefect receives you on a Thursday, which he never does. He takes the envelope and the jar, and then a file from Doamna Rodica, thick as a register, in Doamna Mirela's typing: every favour the family asked of you, and what you did with each${self.length ? ` — ${list(self)}` : ''}. «Pătlăgeanu,» says the Prefect, «has sent us the guilty party. A good boy.»`,
        'The family was never in any of it. The family asked; you collected, for yourself. It says so in the file, under the stamp of the Primărie, which is not the right stamp, and nobody checks.',
        f.plmInsurance
          ? 'Then you take the Book of the Onion out of your bag and lay it on the Prefect\'s desk, open at 1948. He reads one line, and closes the file, and the book, and looks at you for a long time. «Go home,» he says. You keep the money. You do not go back to Borcanu; a book like that is safer in a city.'
          : 'You keep the money; the county keeps you, in a cell in Cucuieții with a window on the bus station, from which you can watch the Rodac Trac not come.',
        village,
        'Somewhere on a plateau behind the mountain a very old woman rocks, and smiles, and watches her tunnel. Scapegoats, she says to nobody, are the only thing the family has never had to buy.',
      ],
      achievement: 'tapIspasitor',
    };
  }
  return {
    title: TIER_TITLES.plm.mid, sub: `THE OTHER WAY: CORRUPTION ${c} / 100 · THE FAMILY'S FAVOURS: ${T.A} OF TWELVE`,
    paras: [
      'The Mayor\'s black car waits at the door of the Primărie with the engine running and the driver asleep. The tunnel has been emptied for it, the way it is always emptied for it. Nobody in Borcanu watches you go. Everybody knows.',
      'In Cucuieții din Deal, the capital of Urlați county, the Prefect receives you on a Thursday, which he never does. He takes the envelope without looking at it, and the jar with both hands. «Pătlăgeanu,» he says. «A good boy.»',
      `You do not go back to Borcanu de Jos. A man like you does not go back: the county has a fund for men like you, and by spring a Șapca on every corner.${self.length ? ` The family keeps a page on you, too, in Doamna Rodica's ledger: ${list(self)}.` : ''}`,
      village,
      'Somewhere on a plateau behind the mountain a very old woman rocks, and smiles, and watches her tunnel.',
    ],
    achievement: null,
  };
}

// ---------------------------------------------------------------- the third road
const GIFT = {
  agheasma: 'agheasmă from Boboteaza', sare1612: 'the salt of 1612', taciunele: 'an ember of 1952', bobulLuiBob: 'Moș Bob\'s bean',
  ciupercaMiezului: 'the midnight mushroom', stratul11: 'the eleventh layer of the Great Onion', capacul: 'the lid of the Meșteri',
  faraRosii: 'a Sunday without tomatoes', scrisoarea: 'a letter to Torino', stalpul5: 'a brick of the fifth pillar', maiTarziu: 'the end of the song of 1998',
  becul: 'the bulb of the second floor, from 2011',
};
function prophecy(t) {
  const f = F(), T = tally('bon');
  const boiled = f.boilingWinner === 'player' ? 'the zacuscă of the Golden Cauldron' : 'a spoonful of the Great Boiling';
  const gifts = (o) => CHAIR_IDS.map((k) => ROADS.bon.chairs[k]).filter((q) => out(q) === o && q !== 'capacul').map((q) => GIFT[q]);
  const given = gifts('A'), taken = gifts('B');
  const lid = out('capacul') === 'A' ? 'the lid of the Meșteri, which closes like a door' : out('capacul') === 'B' ? 'Nelu\'s lid, which closes well enough' : 'its old lid, older than lids, which does not quite close';
  const pot = out('oalaTreviso') ? ' Domnul Sandu\'s pot from Treviso waits beside it, empty, polished, for the change.' : '';
  if (t === 'high') {
    return {
      title: TIER_TITLES.bon.high, sub: `THE THIRD WAY · TOTAL: ÎNTUNERIC · REST: ZACUSCĂ · THE VALLEY'S GIFTS: ${T.A} OF TWELVE, GIVEN`,
      paras: [
        `Below the cellar below the cellar there is no light, and then there is a little: a jar on a stone, older than jars. The First Borcan. It is empty, and the emptiness is not nothing.${pot}`,
        `Into it, one by one, the gifts of the valley, given: ${list(given)}${taken.length ? `; and, last, what was taken — ${list(taken)} — which the jar takes too, more slowly` : ''}. Then ${boiled}, three tears of the onion, and the ticket of the bus that came on time. You close it with ${lid}.`,
        'NUMERAR: RĂBDARE. You wait in the dark until waiting is done. Somewhere above you, behind a bar, a till prints its last lines: VĂ MULȚUMIM! REVENIȚI! — and then one more, which nobody has ever seen it print: «REST: VALEA».',
        'In the morning the tunnel is empty. Nobody emptied it. And in every cellar of Borcanu, Jos and Sus, every jar is full, and every one is where it belongs: Lucreția\'s hundred in Moș Pantelimon\'s kitchen, Floarea\'s six in her summer kitchen, the priest\'s three in the sacristy, blessed.',
        'At seven the Rodac Trac comes down to the old stop, on time, and the whole valley is at the stop: the four brothers, the two towers with their bats, the Ceaunari with a tin of embers, the Liga standing still, the third class, the grandmothers of the front pew. Nobody says goodbye; the receipt says REVENIȚI. Nea Ilie drives you through the tunnel and out of the valley. Moș Ilarion gets on with you, and looks out of the window the whole way, like a child.',
        'In the city, at till number one, a girl prints you a receipt for a bottle of water. At the bottom, under the total, very small, it says: ZACUSCĂ. And under that, smaller: REST — VALEA.',
      ],
      achievement: 'restulVaii',
    };
  }
  if (t === 'low') {
    return {
      title: TIER_TITLES.bon.low, sub: `THE THIRD WAY · TOTAL: ÎNTUNERIC · REST: — · THE VALLEY'S GIFTS: ${T.A} OF TWELVE, GIVEN`,
      paras: [
        'Below the cellar below the cellar there is no light, and then there is none. The First Borcan is on its stone. You find it by touch.',
        `You put into it what you have: ${taken.length || given.length ? list([...given, ...taken]) : 'nothing the valley gave'}${taken.length ? ' — most of it taken, in the night, in a tin, off a table, out of a glass' : ''}. Then ${boiled}, three tears of the onion, and the ticket of the bus. You close it with ${lid}.`,
        'NUMERAR: RĂBDARE. You had none; the receipt knows. Behind a bar above you a till prints its last line, and it is not VĂ MULȚUMIM. It is a single word, very small: ÎNTUNERIC.',
        'In the morning the tunnel is empty, as the receipt promised: the receipt is never wrong, only exact. The Rodac Trac comes on time. Moș Ilarion does not get on. He stands at the stop with the other half of the receipt, tears it in two, very slowly, and walks back up into his forest.',
        'In the city, at till number one, a girl prints you a receipt for a bottle of water. At the bottom, under the total, there is nothing at all, and for the rest of your life you will look.',
      ],
      achievement: 'intuneric',
    };
  }
  return {
    title: TIER_TITLES.bon.mid, sub: `THE THIRD WAY: THE PROPHECY · TOTAL: ÎNTUNERIC · REST: ZACUSCĂ · THE GIFTS: ${T.A} OF TWELVE, GIVEN`,
    paras: [
      `Below the cellar below the cellar there is no light, and then there is a little: a jar on a stone, sealed with a lid older than lids. The First Borcan. It is empty, and the emptiness is not nothing.${pot}`,
      `You do what the receipt says. NUMERAR: RĂBDARE — you wait, in the dark, until waiting is done. REST: ZACUSCĂ — you open the First Borcan and put in it ${list([...given, ...taken].length ? [...given, ...taken] : ['nothing of the valley\'s'])}, ${boiled}, three tears of the onion, and the ticket of the bus that came on time. You close it with ${lid}. Somewhere above you, behind a bar, a till prints its last line: VĂ MULȚUMIM! REVENIȚI!`,
      'In the morning the tunnel is empty. Nobody emptied it. The county says it was the rain; the Mayor says it was the fund; Vasile, at his fence, says nothing at all, and takes off his cap.',
      'At seven the Rodac Trac comes down to the old stop, on time, and Nea Ilie drives it through the tunnel and out of the valley for the first time since 1994, because the timetable, he says, never said that he could not. Moș Ilarion gets on with you. He has stopped thinking. He looks out of the window the whole way, like a child.',
      'In the city, in what was the Magazin Universal «Viitorul», there is a supermarket now. At till number one a girl prints you a receipt for a bottle of water. At the bottom, under the total, very small, it says: ZACUSCĂ.',
    ],
    achievement: null,
  };
}

// the ending of a road, by its tier (the tier as it stands now, unless one is given)
export function roadEnding(r, t = tier(r)) {
  const E = r === 'pnm' ? honest(t) : r === 'plm' ? corrupt(t) : prophecy(t);
  return { ...E, tier: t, after: afterwards(r) };
}
