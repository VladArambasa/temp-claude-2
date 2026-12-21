// THE HONEST ROAD'S CHAIRS (1.1.0): «Masa Satului», the Village Table of the late Claudiu V. Todor —
// one chair for each guild of the valley, one for the Liga, one for each of the three unfinished
// buildings — and Domnul Sandu's stone soup on the eve of the election. A: the chair is filled, the
// faction comes to the village's table; B: settled, but each to his own. (questsRoads.js has the hub
// and the jar gang; dialoguesPnm.js the words.) Merged into QUESTS by quests.js.
import { G } from '../game.js';
import { CIP_SPOTS } from '../world/santier.js';
import { CAMIN } from '../world/camin.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const Q = () => G.quests;
const ok = (q) => !!Q()?.isSucceeded(q);
const hour = () => G.clock?.hours ?? 12;
const day = () => G.clock?.day ?? 1;
const wd = () => day() % 7;
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${WEEK[((d % 7) + 7) % 7]}`);
const count = (ids, pre) => ids.filter((k) => F()[pre + k]).length;
const R = () => G.roads;
const CAMIN_DOOR = pt(CAMIN.x, CAMIN.z + 6.5);
const SQUARE = pt(0, 6);

// who stands at the Captain's pomană, who comes to the clacă, what goes into the stone soup, the
// programme of the reopening
export const POM_PEW = ['maria', 'veta', 'ileana', 'lenuta'];
export const CLACA = ['ionel', 'nelu', 'costel', 'mitica', 'tache', 'gica', 'turbo', 'bebe', 'haralambie'];
export const STONE = ['fasole', 'ciuperci', 'ceapa', 'cartofi', 'paine', 'leustean', 'smantana', 'ceaun', 'tuica', 'ardei', 'sare'];
export const ACTS = ['school', 'choir', 'nuya', 'sandu', 'bebe', 'film', 'turbo'];
export const clacaHands = () => count(CLACA, 'cm_') + (F().gangReformed ? 2 : 0);
export const stoneIn = () => count(STONE, 'sp_');
export const actsReady = () => count(ACTS.filter((a) => a !== 'film'), 'rd_') + (R()?.outcome('proiectia') === 'A' && ok('proiectia') ? 1 : 0);

export const PNM_QUESTS = {
  // ================================================================ THE CHURCH
  pomana: {
    title: 'The Captain\'s Pomană', kind: 'side', road: 'pnm', chair: 'biserica',
    hint: 'Părintele Haralambie, after the Captain\'s rally',
    cast: ['haralambie', 'maria', 'veta', 'ileana', 'lenuta', 'leni', 'sandu', 'mache', 'gelu', 'claudiu'],
    desc: 'Claudiu V. Todor died for the asphalt, in the square, with a jar of bulion. A man of the village gets a pomană: a Liturgy for his soul, colivă, and a meal for whoever comes. The Mayor would rather it waited until after the election.',
    stages: {
      20: {
        log: 'Părintele Haralambie: «After the election. For the peace of the village.» He means the Mayor\'s peace. The front pew of the church could change his mind — Baba Maria, Baba Veta, Baba Ileana, Tanti Lenuța — and a pomană needs colivă (Baba Maria makes it, if she has the wheat) and something hot for after: Sandu\'s ciorbă.',
        objectives: () => [
          { text: `The front pew: Baba Maria, Baba Veta, Baba Ileana, Tanti Lenuța (${count(POM_PEW, 'pom_g_')}/4)`, done: count(POM_PEW, 'pom_g_') >= 4 },
          { text: 'Colivă (wheat from Tanti Leni, to Baba Maria)', done: has('coliva') || !!F().pomColiva },
          { text: 'A ceaun of ciorbă for after (Domnul Sandu)', done: !!F().pomCiorba },
        ],
        target: () => { const g = POM_PEW.find((k) => !F()['pom_g_' + k]); if (g) return npc(g); if (!has('coliva') && !has('grau')) return door('shop'); if (!has('coliva')) return npc('maria'); if (!F().pomCiorba) return npc('sandu'); return npc('haralambie'); },
        auto: () => (count(POM_PEW, 'pom_g_') >= 4 && (has('coliva') || F().pomColiva) && F().pomCiorba ? 30 : 0),
      },
      30: {
        log: 'The front pew, the colivă and the ciorbă. Now the Părinte.',
        objectives: () => [{ text: 'Ask Părintele Haralambie again — or hold it without him' }],
        target: () => npc('haralambie'),
      },
      40: {
        log: 'Părintele Haralambie: «Sunday, after the Liturgy. In the churchyard. With his name in the pomelnic.»',
        objectives: () => [{ text: 'Be at the church on Sunday, after the Liturgy (eleven to half past one)' }],
        target: () => door('church') || pt(13, -26),
        meet: { when: () => wd() === 6 && hour() >= 11 && hour() < 13.5, at: () => ({ x: 13, z: -24, r: 22 }), run: () => R().pomanaScene('A') },
      },
      45: {
        log: 'Without the Părinte: in the square, by the statue, any evening — colivă, ciorbă, and the front pew to say the words.',
        objectives: () => [{ text: 'Be at the statue in the square in the evening (six to nine)' }],
        target: () => SQUARE,
        meet: { when: () => hour() >= 18 && hour() < 21, at: () => ({ x: 0, z: 4, r: 14 }), run: () => R().pomanaScene('B') },
      },
    },
    outcomes: {
      A: { reward: { factions: { biserica: 15 }, rep: { haralambie: 10, maria: 5 }, lines: ['The Captain\'s name in the pomelnic of Borcanu de Jos'] } },
      B: { reward: { factions: { biserica: -5 }, rep: { maria: 10 }, lines: ['A pomană in the square, without a priest'] } },
    },
    epilogue: {
      A: 'On the Sunday of the pomană Părintele Haralambie read the Captain\'s name from the ambo, among the grandmothers\' dead, and the front pew answered «Dumnezeu să-l ierte» as one voice.',
      B: 'The Captain had his pomană in the square, by the statue, with Sandu\'s ciorbă and no priest; the Church sent nobody, and noticed everybody.',
      none: 'Claudiu V. Todor had no pomană. Every Sunday the front pew leaves a candle for him anyway, without telling the Părinte.',
    },
  },

  // ================================================================ THE MONASTERY
  ardeiPlatou: {
    title: 'Peppers on the Plateau', kind: 'side', road: 'pnm', chair: 'manastire',
    hint: 'Father Borcan, once Mădălina Iuga has been beaten',
    cast: ['borcan', 'gogonea', 'patlagel', 'iuga', 'floarea', 'pafnutie', 'chiril', 'vanatoru'],
    desc: 'With Mădălina Iuga peeling onions in the refectory, the plateau behind the mountain is the Order\'s again: forty glasshouses of tomatoes, and three monks.',
    stages: {
      20: {
        log: 'Father Borcan: «The Lord gave us the land. He did not give us the arms.» The two men who worked the plateau for Doamna Iuga, Gogonea and Pătlăgel, are still up there, with nothing to carry. The glasshouses want peppers — and Doamna Floarea has the seedlings of the three peppers.',
        objectives: () => [
          { text: 'Gogonea will work for the Order', done: !!F().ap_gogonea },
          { text: 'Pătlăgel will work for the Order', done: !!F().ap_patlagel },
          { text: 'Pepper seedlings from Doamna Floarea', done: has('rasaduri') || !!F().ap_planted },
        ],
        target: () => (!F().ap_gogonea || !F().ap_patlagel ? (F().ap_patlagelAsked && !F().ap_iugaWord ? npc('iuga') : npc(!F().ap_gogonea ? 'gogonea' : 'patlagel')) : !has('rasaduri') ? npc('floarea') : npc('pafnutie')),
        auto: () => (F().ap_gogonea && F().ap_patlagel && has('rasaduri') ? 30 : 0),
      },
      30: {
        log: 'Two pairs of hands and a crate of seedlings. Brother Paftenie knows where a pepper wants to stand.',
        objectives: () => [{ text: 'Bring the seedlings to Brother Paftenie' }],
        target: () => npc('pafnutie'),
      },
      40: {
        log: 'The Liga Anti-Roșie would burn the tomatoes of the plateau, glasshouse by glasshouse, and leave the Order its land empty and clean.',
        objectives: () => [{ text: 'Be on the plateau with the Liga, by day (ten to six)' }],
        target: () => pt(-338, -78),
        meet: { when: () => hour() >= 10 && hour() < 18, at: () => ({ x: -338, z: -78, r: 40 }), run: () => R().ardeiScene('B') },
      },
    },
    outcomes: {
      A: { reward: { factions: { manastire: 15 }, rep: { gogonea: 10, patlagel: 10, borcan: 10 }, lines: ['Peppers in the glasshouses of the plateau'] } },
      B: { reward: { factions: { manastire: 5 }, rep: { vanatoru: 10 }, lines: ['The tomatoes of the plateau, burned by the Liga'] }, flags: { ligaPleased: true } },
    },
    epilogue: {
      A: 'On the plateau behind the mountain the glasshouses grow peppers now, in straight rows planted by Gogonea and crooked ones by Pătlăgel, so that Mădălina Iuga, peeling onions in the refectory, knows which are her boy\'s.',
      B: 'The Liga burned the tomatoes of the plateau on a Saturday, in a circle; the glasshouses stand empty, and the monks walk through them in the evening, saying it is very peaceful.',
      none: 'The plateau is the Order\'s on paper and nobody\'s in fact; the tomatoes ripen, and fall, and nobody picks them.',
    },
  },

  // ================================================================ THE CEAUNARI
  turboVolan: {
    title: 'Turbo at the Wheel', kind: 'side', road: 'pnm', chair: 'ceaunari',
    hint: 'Moș Iancu, at the Ceaunari\'s fire',
    cast: ['iancu', 'ilie', 'aurel', 'bula', 'nelu', 'turbo', 'fanel'],
    desc: 'Moș Iancu\'s grandson drives a black Dacia through the valley at two hundred, at night. «One night,» says Moș Iancu, «the road will drive him.»',
    stages: {
      20: {
        log: 'Something to drive slowly, in daylight, for somebody who needs him: Nea Ilie has driven the Rodac Trac alone since 1987. He would need to agree; Agent-șef Bulă would need to give Turbo a permit (and Turbo his key to Bulă, for the week); and a Dacia that has only ever known two hundred needs something on the throttle — Nelu Ciocan makes anything round.',
        objectives: () => [
          { text: 'Nea Ilie will take an apprentice', done: !!F().tv_ilie },
          { text: 'Meșterul Aurel tells Turbo to give Bulă his key', done: !!F().tv_aurel },
          { text: 'Agent-șef Bulă\'s provisional permit', done: !!F().tv_bula },
          { text: 'Something on the throttle (Nelu Ciocan)', done: has('limitator') || !!F().tv_limit },
        ],
        target: () => (!F().tv_ilie ? npc('ilie') : !F().tv_aurel ? npc('aurel') : !F().tv_bula ? npc('bula') : !has('limitator') ? npc('nelu') : npc('ilie')),
        auto: () => (F().tv_ilie && F().tv_aurel && F().tv_bula && (has('limitator') || F().tv_limit) ? 30 : 0),
      },
      30: {
        log: () => `Nea Ilie: «${F().tvDay ? `${when(F().tvDay)}, the eight o\'clock bus` : 'The first bus of the morning'}. He drives. I sit behind him and say nothing, which will be the hardest thing I have done since 1987.»`,
        objectives: () => [{ text: F().tvDay ? `Be at the Autogara ${when(F().tvDay)} morning (half past seven to ten)` : 'Tell Nea Ilie everything is ready' }],
        target: () => (F().tvDay ? pt(8, 150) : npc('ilie')),
        meet: { when: () => !!F().tvDay && day() >= F().tvDay && hour() >= 7.5 && hour() < 10, at: () => ({ x: 8, z: 150, r: 24 }), run: () => R().turboScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { ceaunari: 15 }, rep: { turbo: 10, ilie: 10, iancu: 10 }, lines: ['Turbo drives the Rodac Trac on Saturdays, at fifty'] } },
      B: { reward: { factions: { ceaunari: 5 }, rep: { turbo: 5 }, lines: ['Turbo races on the old forest road only'] } },
    },
    epilogue: {
      A: 'On Saturdays Turbo drives the Rodac Trac at exactly fifty, with Nelu\'s ceaun lid on the throttle, and arrives on time — which has made Nea Ilie suspicious of him for life.',
      B: 'Turbo races only on the old forest road now, at two hundred, at night; the wolves have learned the timetable.',
      none: 'Turbo\'s black Dacia still goes through Borcanu at two hundred, at night, and Moș Iancu still lies awake by the fire, listening for it.',
    },
  },

  // ================================================================ THE FASOLARI
  mosBob: {
    title: 'Moș Bob', kind: 'side', road: 'pnm', chair: 'fasolari',
    hint: 'Teofil Fasolescu, in the Tower of the Bean',
    cast: ['fasolar', 'fasolica', 'iahnie', 'pastaie', 'maria', 'pantelimon', 'hribu', 'mirela'],
    desc: 'In 1983, at the Third Congress of Vegetable Preservation, Moș Bob, founder of the Fasolari, put a bean on the table of the Presidium, and his name was «removed from all records». The Bean would like it back.',
    stages: {
      20: {
        log: 'The valley sent a delegation to the Congress of 1983, and the delegation kept its own minutes: Moș Pantelimon was its head, Baba Maria typed them. A copy may be in the director\'s cabinet at the cămin; Baba Maria keeps the third copy of everything.',
        objectives: () => [{ text: 'Find the minutes of the valley\'s delegation, 1983', done: has('procesVerbal1983') }],
        target: () => npc('maria'),
        auto: () => (has('procesVerbal1983') ? 30 : 0),
      },
      30: {
        log: '«A record can only be put back by those who took it away,» Moș Pantelimon wrote in the margin. Of the delegation: Moș Pantelimon (who abstained), Baba Maria (who typed), and Hribu senior, who voted to throw him out — and whose son is the Grand Mushroom.',
        objectives: () => [
          { text: 'Moș Pantelimon signs', done: !!F().mb_panti },
          { text: 'Baba Maria signs', done: !!F().mb_maria },
          { text: 'A Hribu signs (Nea Hribu, for his father — or the Primărie, for Nea Hribu)', done: !!F().mb_hribu || !!F().mb_forged },
        ],
        target: () => (!F().mb_panti ? npc('pantelimon') : !F().mb_maria ? npc('maria') : !F().mb_hribu && !F().mb_forged ? npc('hribu') : npc('fasolar')),
        auto: () => (F().mb_panti && F().mb_maria && (F().mb_hribu || F().mb_forged) ? 40 : 0),
      },
      40: {
        log: 'Three signatures under «the delegation of the commune of Borcanu requests that the name of Ion Fasolescu, called Moș Bob, be restored to the records».',
        objectives: () => [{ text: 'Bring it to Teofil Fasolescu' }],
        target: () => npc('fasolar'),
      },
    },
    outcomes: {
      A: { reward: { factions: { fasolari: 15, ciupercari: 5 }, rep: { fasolar: 10, hribu: 5 }, lines: ['Moș Bob\'s name, restored — signed by a Hribu'] } },
      B: { reward: { factions: { fasolari: 10, ciupercari: -10 }, rep: { fasolar: 10, hribu: -10 }, lines: ['Moș Bob\'s name, restored — under a signature Nea Hribu never made'] } },
    },
    epilogue: {
      A: 'Moș Bob\'s name is back in the records, signed by a Hribu; the two towers hung the paper in the cămin, between their two flags, and argue only about the frame.',
      B: 'Moș Bob\'s name is back in the records, under a signature of Nea Hribu\'s that Nea Hribu never made; the Ciupercari found out at the Wednesday fight, and the bats came out early.',
      none: 'Moș Bob is still «a delegate whose name has been removed from all records»; the Fasolari keep his chair empty at the long table, and his name on the tower.',
    },
  },

  // ================================================================ THE CIUPERCARI
  scoalaPadurii: {
    title: 'The School of the Forest', kind: 'side', road: 'pnm', chair: 'ciupercari',
    hint: 'Nea Hribu, in the Tower of the Mushroom',
    cast: ['hribu', 'profesoara', 'silviu', 'ionut', 'maricica', 'gigel', 'galbior', 'ghebe', 'zbarciog'],
    desc: 'Nea Hribu: «The children of Borcanu de Jos cannot tell a hrib from a pălăria-șarpelui. Bring them to the forest. The mushroom will teach them.»',
    stages: {
      20: {
        log: () => `${F().sp_way === 'B' ? 'In the tower, with drawings: the Ciupercari keep their places.' : 'In the forest, on the real places: Nea Hribu will show the children what the Ciupercari have shown nobody.'} Doamna Lăcrămioara will want it to be safe, and the ranger to come; and the children will want to come, or say so.`,
        objectives: () => [
          { text: 'Doamna Lăcrămioara agrees', done: !!F().sp_prof },
          { text: 'Pădurarul Silviu will walk with them', done: !!F().sp_silviu },
          { text: `The third class: Ionuț, Maricica, Gigel (${count(['ionut', 'maricica', 'gigel'], 'sp_kid_')}/3)`, done: count(['ionut', 'maricica', 'gigel'], 'sp_kid_') >= 3 },
        ],
        target: () => (!F().sp_prof ? npc('profesoara') : !F().sp_silviu ? npc('silviu') : npc(['ionut', 'maricica', 'gigel'].find((k) => !F()['sp_kid_' + k]) || 'profesoara')),
        auto: () => (F().sp_prof && F().sp_silviu && count(['ionut', 'maricica', 'gigel'], 'sp_kid_') >= 3 ? 30 : 0),
      },
      30: {
        log: () => `Doamna Lăcrămioara: «${F().spDay ? when(F().spDay) : 'The next school day'}, after classes, at one, at the edge of the forest by the ranger\'s hut. Sandwiches. No running.»`,
        objectives: () => [{ text: F().spDay ? `Be at the ranger's hut ${when(F().spDay)}, from one to four` : 'Tell Doamna Lăcrămioara everyone is ready' }],
        target: () => (F().spDay ? pt(-26, -139) : npc('profesoara')),
        meet: { when: () => !!F().spDay && day() >= F().spDay && hour() >= 13 && hour() < 16, at: () => ({ x: -26, z: -139, r: 24 }), run: () => R().forestScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { ciupercari: 15 }, rep: { hribu: 10, profesoara: 10 }, lines: ['The third class knows the real places'] } },
      B: { reward: { factions: { ciupercari: 5 }, rep: { profesoara: 5 }, lines: ['A lesson in the tower, with drawings'] } },
    },
    epilogue: {
      A: 'On Thursdays the third class goes into Pădurea Mare with the Ciupercari and the ranger; Gigel can tell a hrib from a pălăria-șarpelui at thirty metres, and has stopped reflecting on anything else.',
      B: 'The Ciupercari taught the third class in their tower, with drawings: the children know every mushroom there is, and not where a single one grows.',
      none: 'The children of Borcanu still cannot tell a hrib from a pălăria-șarpelui, and the grandmothers go through their baskets.',
    },
  },

  // ================================================================ THE BROTHERHOOD OF THE ONION
  proiectia: {
    title: 'The Screening', kind: 'side', road: 'pnm', chair: 'cepari',
    hint: 'Dr. Ceapă, once the cămin is open',
    cast: ['ceapa', 'gica', 'costel', 'pantelimon', 'veta', 'fasolar', 'hribu'],
    desc: 'Dr. Ceapă: «Every Saturday until 2004 Moș Pantelimon showed a film in the cămin. The Brotherhood would see one again — in the light, with the village.»',
    stages: {
      20: {
        log: 'The projector of the cămin — a Pentacon of 1971 — is in the director\'s office, with a reel or two in the cabinet. Its bulb is dead; Nea Gică mends anything electric, if he has a bulb, and Costel keeps bulbs from everything. And it wants somebody who knows it to run it.',
        objectives: () => [
          { text: 'The projector, from the director\'s office at the cămin', done: has('proiector') || !!F().pr_fixed },
          { text: 'A reel (the cabinet in the office)', done: has('rolaFilm') },
          { text: 'Nea Gică mends it (a bulb: ask Costel)', done: !!F().pr_fixed },
          { text: 'Moș Pantelimon will run it', done: !!F().pr_panti },
        ],
        target: () => (!has('proiector') && !F().pr_fixed ? door('camin') : !has('rolaFilm') ? door('camin') : !F().pr_fixed ? (has('becProiector') ? npc('gica') : npc('costel')) : !F().pr_panti ? npc('pantelimon') : npc('ceapa')),
        auto: () => ((has('proiector') || F().pr_fixed) && has('rolaFilm') && F().pr_fixed && F().pr_panti ? 30 : 0),
      },
      30: {
        log: 'The projector mended, the reel, the projectionist. Where — Dr. Ceapă will say: in the cămin, for the village; or in the temple under his rug, for the brothers.',
        objectives: () => [{ text: 'Tell Dr. Ceapă it is ready' }],
        target: () => npc('ceapa'),
      },
      40: {
        log: () => `«JURNALUL ZACUȘTII», 1979, in the cămin: ${F().prDay ? when(F().prDay) : 'tomorrow'}, at half past eight in the evening.`,
        objectives: () => [{ text: `Be at the cămin ${F().prDay ? when(F().prDay) : 'tomorrow'} evening (half past eight to eleven)` }],
        target: () => CAMIN_DOOR,
        meet: { when: () => !!F().prDay && day() >= F().prDay && hour() >= 20.5 && hour() < 23, at: () => (G.cells.current?.id === 'camin' ? { cell: 'camin' } : { x: CAMIN_DOOR.x, z: CAMIN_DOOR.z, r: 16 }), run: () => R().filmScene('A') },
      },
      45: {
        log: '«JURNALUL ZACUȘTII», 1979, on the wall of the temple, by the light of the Great Onion: on Thursday, at midnight.',
        objectives: () => [{ text: 'Be in the temple under Dr. Ceapă\'s tower on Thursday night, at midnight' }],
        target: () => npc('ceapa'),
        meet: { when: () => { const h = hour(), d = wd(); return (d === 3 && h >= 23.5) || (d === 4 && h < 0.75); }, at: () => ({ cell: 'onion_temple' }), run: () => R().filmScene('B') },
      },
    },
    outcomes: {
      A: { reward: { factions: { cepari: 15 }, rep: { ceapa: 10, pantelimon: 10 }, lines: ['The Brotherhood of the Onion, in the light'] } },
      B: { reward: { factions: { cepari: 5 }, rep: { ceapa: 5 }, lines: ['A film under the rug, for the brothers'] } },
    },
    epilogue: {
      A: 'The Brotherhood of the Onion came up from under the rug for the Jurnalul Zacuștii of 1979, in the cămin, in the light; Dr. Ceapă introduced the film in eleven layers, and the village stayed for all of them.',
      B: 'The Brotherhood watched the Jurnalul Zacuștii of 1979 on the wall of the temple at midnight, by the light of the Great Onion; nobody upstairs knows it was ever shown.',
      none: 'The projector of the cămin is still in the director\'s office, under a sheet, with the reel of 1979 beside it.',
    },
  },

  // ================================================================ THE MEȘTERI
  licitatia: {
    title: 'The Tender', kind: 'side', road: 'pnm', chair: 'mesteri',
    hint: 'Cip-Cip, at his building site',
    cast: ['cipcip', 'marsia', 'costel', 'mirela', 'primar', 'rodica'],
    desc: 'The Căminul Cultural has been «under renovation» since 2004 — on paper, by Pătlăgeanu Construct SRL, of Bacău: the Mayor\'s cousin Costică, who has never seen a brick. The Meșteri of the valley have seen nothing else.',
    stages: {
      20: {
        log: 'The contract of 2004 will be in the archive of the Primărie, in the «Dosare Speciale», where everything is that nobody is meant to read.',
        objectives: () => [
          { text: 'Get into the archive of the Primărie (Doamna Mirela has a copy of the key)', done: has('archiveKey') || !!F().unlocked_archiveDoor || has('contract2004') },
          { text: 'Find the renovation contract of 2004 in the «Dosare Speciale»', done: has('contract2004') },
        ],
        target: () => (has('archiveKey') || F().unlocked_archiveDoor ? door('primarie') : npc('mirela')),
        auto: () => (has('contract2004') ? 30 : 0),
      },
      30: {
        log: 'Contract nr. 12 / 2004: «renovation, Căminul Cultural Borcanu de Jos», paid every December for twenty-two years to Pătlăgeanu Construct SRL, «works in progress». The Prefecture in Cucuieții din Deal annuls contracts, if somebody telephones: 0234-555-100.',
        objectives: () => [{ text: 'Telephone the Prefecture (0234-555-100) about the contract' }],
        target: () => null,
      },
      40: {
        log: () => `A new tender, in public, in the square, ${F().tenderDay ? when(F().tenderDay) : 'tomorrow'} at noon. Cip-Cip will bid; whether alone or with Mărsia and Costel is up to Mărsia and Costel — and to an angle grinder lent in 2011.`,
        objectives: () => [
          { text: 'Mărsia bids with Cip-Cip (he will want his angle grinder back)', done: !!F().li_marsia },
          { text: 'Costel bids with them', done: !!F().li_costel },
          { text: `Be in the square ${F().tenderDay ? when(F().tenderDay) : 'tomorrow'} at noon (half past eleven to two)` },
        ],
        target: () => (!F().li_marsia ? (has('flexMarsia') ? npc('marsia') : (F().mesteriUnited ? npc('marsia') : npc('cipcip'))) : !F().li_costel ? npc('costel') : SQUARE),
        meet: { when: () => !!F().tenderDay && day() >= F().tenderDay && hour() >= 11.5 && hour() < 14, at: () => ({ x: 0, z: 4, r: 16 }), run: () => R().tenderScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { mesteri: 15 }, rep: { cipcip: 10, marsia: 10, costel: 5 }, lines: ['The Meșteri Asociați renovate the cămin'] }, flags: { caminRenovated: true } },
      B: { reward: { factions: { mesteri: 5 }, rep: { cipcip: 10 }, lines: ['Cip-Cip renovates the cămin, next week'] } },
    },
    epilogue: {
      A: 'The Meșteri Asociați — Cip-Cip, Mărsia and Costel — renovated the cămin in nine days, which in Borcanu is a record and possibly a crime; the board outside says «EXECUTANT: MEȘTERII», and under it, «TERMEN: RESPECTAT».',
      B: 'Cip-Cip won the tender for the cămin alone, and has started; the board outside says «TERMEN: SĂPTĂMÂNA VIITOARE».',
      none: 'The cămin is still «under renovation» by Pătlăgeanu Construct SRL of Bacău, which sends an invoice every December, and a photograph of a brick.',
    },
  },

  // ================================================================ THE LIGA ANTI-ROȘIE
  linieDreapta: {
    title: 'The March in a Straight Line', kind: 'side', road: 'pnm', chair: 'liga',
    hint: 'Domnul Vânătoru, in the square on a Saturday',
    cast: ['vanatoru', 'leni', 'maricica', 'costel', 'lili', 'sofica', 'marin', 'rodica', 'bula'],
    desc: 'The Liga Anti-Roșie has marched in a circle every Saturday since 1991: a circle cannot be dispersed, says Domnul Vânătoru; a circle also never arrives.',
    stages: {
      20: {
        log: 'Somewhere worth arriving: the cămin, to see it opened. A line needs placards that say where it is going — the best hand at the school could paint them, with paint from Tanti Leni — a megaphone that works (Costel), and the Șapca not knowing the route: Lili of the Liga tells Doamna Rodica everything.',
        objectives: () => [
          { text: 'New placards: «REDESCHIDEȚI CĂMINUL» (Maricica, with paint from Tanti Leni)', done: !!F().ld_placards },
          { text: 'The megaphone, mended (Costel)', done: !!F().ld_mega },
          { text: 'The Șapca must not know the route (Lili)', done: !!F().ld_lili || !!F().liliExposed },
        ],
        target: () => (!F().ld_placards ? (has('vopsea') ? npc('maricica') : door('shop')) : !F().ld_mega ? npc('costel') : npc('lili')),
        auto: () => (F().ld_placards && F().ld_mega && (F().ld_lili || F().liliExposed) ? 30 : 0),
      },
      30: {
        log: 'Saturday at ten, from the statue, in a straight line, to the door of the cămin. Domnul Vânătoru has not slept.',
        objectives: () => [{ text: 'Be in the square on Saturday morning, for the march (a quarter to ten to eleven)' }],
        target: () => SQUARE,
        meet: { when: () => wd() === 5 && hour() >= 9.75 && hour() < 11, at: () => ({ x: 0, z: 4, r: 18 }), run: () => R().ligaScene('A') },
      },
      35: {
        log: 'The circle, then — round the cămin this time instead of the statue. Saturday at ten.',
        objectives: () => [{ text: 'Be in the square on Saturday morning (a quarter to ten to eleven)' }],
        target: () => SQUARE,
        meet: { when: () => wd() === 5 && hour() >= 9.75 && hour() < 11, at: () => ({ x: 0, z: 4, r: 18 }), run: () => R().ligaScene('B') },
      },
    },
    outcomes: {
      A: { reward: { rep: { vanatoru: 20, sofica: 10, marin: 10 }, lines: ['The Liga marches in a straight line, and arrives'] }, after: () => { if (!G.fac?.liga()) G.fac.setLiga('won'); } },
      B: { reward: { rep: { vanatoru: 5 }, lines: ['The Liga marches in a bigger circle'] } },
    },
    epilogue: {
      A: 'On Saturdays the Liga Anti-Roșie marches in a straight line from the statue to the cămin, and arrives, every time; Domnul Vânătoru says it is the best thing that has happened to him since 1991, and has painted a placard about it.',
      B: 'The Liga still marches in a circle — round the cămin now, instead of the statue; it is a bigger circle, and it arrives nowhere further.',
      none: 'The Liga marches in its circle in the square, as it has since 1991: never dispersed, never arrived.',
    },
  },

  // ================================================================ STRADA PRINCIPALĂ 7
  casaMarian: {
    title: 'Marian\'s House', kind: 'side', road: 'pnm', chair: 'p7',
    hint: 'Vasile, at his fence by the bus stop',
    cast: ['vasile', 'cipcip', 'ionel', 'nelu', 'costel', 'mitica', 'tache', 'gica', 'turbo', 'bebe', 'haralambie', 'gogu'],
    desc: 'The red-brick house at Strada Principală 7, permit no. 7 of 1998, «beneficiary: —», is Vasile\'s son\'s. Marian is in Torino. He comes in August, stands in the yard and says «nu e gata». If it were ready, he would have to come home.',
    stages: {
      20: {
        log: () => `Cip-Cip: «A house is finished by a clacă: twenty people, one morning, a lamb and a band. Bricks I have. Hands I do not.» Hands so far: ${clacaHands()} of six.${F().gangReformed ? ' (Gogu and his boys count for two.)' : ''}`,
        objectives: () => [
          { text: `Hands for the clacă (${Math.min(6, clacaHands())}/6): Ionel and Fulger, Nelu, Costel, Mitică and Tache, Nea Gică, Turbo, Nea Bebe, the Părinte…`, done: clacaHands() >= 6 },
          { text: 'Tell Cip-Cip when there are enough hands — or start with whoever comes' },
        ],
        target: () => npc(CLACA.find((k) => !F()['cm_' + k]) || 'cipcip'),
      },
      30: {
        log: () => `The clacă: ${F().cmDay ? when(F().cmDay) : 'tomorrow'} at seven, at number seven.`,
        objectives: () => [{ text: `Be at Strada Principală 7 ${F().cmDay ? when(F().cmDay) : 'tomorrow'} morning (half past six to ten)` }],
        target: () => pt(CIP_SPOTS.brick.gate.x, CIP_SPOTS.brick.gate.z),
        meet: { when: () => !!F().cmDay && day() >= F().cmDay && hour() >= 6.5 && hour() < 10, at: () => ({ x: CIP_SPOTS.brick.gate.x, z: CIP_SPOTS.brick.gate.z, r: 22 }), run: () => R().clacaScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { mesteri: 5 }, rep: { vasile: 20, cipcip: 10 }, lines: ['Strada Principală 7: GATA', 'Marian is coming home at Easter'] }, flags: { p7Done: true } },
      B: { reward: { rep: { vasile: 5, cipcip: 5 }, lines: ['Strada Principală 7 has a roof, at least'] }, flags: { p7Roof: true } },
    },
    epilogue: {
      A: 'Strada Principală 7 has a roof, windows and a door, and over the door, in Cip-Cip\'s hand, «GATA». Marian comes home at Easter, for good; Vasile has moved his leaning to the new fence, which needs it more.',
      B: 'Strada Principală 7 has a roof now, and Cip-Cip has promised the rest for next week; Marian says he will come in August, to see.',
      none: 'Strada Principală 7 is not finished. Every August Marian stands in the yard and says «nu e gata»; the rest of the year Vasile waits at the bus stop.',
    },
  },

  // ================================================================ DRUMUL COMBINATULUI 4
  casaPaznic: {
    title: 'The Watchman\'s House', kind: 'side', road: 'pnm', chair: 'dc4',
    hint: 'Paznicul Dumitru, at the gate of the Combinat',
    cast: ['paznic', 'mirela', 'relu', 'feri', 'cipcip'],
    desc: 'The red-brick house at Drumul Combinatului 4, permit no. 4 of 2003, «beneficiary: the family (in Spain)», is Paznicul Dumitru\'s wife\'s, Mioara\'s, in Valencia: a house for when he stops guarding. He cannot stop. Nobody has given him the notice.',
    stages: {
      20: {
        log: 'A notice ending the guard of the Combinat: Doamna Mirela can draft it, but a State enterprise needs the Prefecture\'s word (0234-555-100) — or the Primărie\'s stamp, which is not the right stamp. And the house is collateral for a loan Mioara took from Bank-Cor in 2003, sung in three voices.',
        objectives: () => [
          { text: 'The notice (Doamna Mirela, with the Prefecture\'s word — or just her stamp)', done: !!F().cp_draft || !!F().cp_forged },
          { text: 'The house free of Bank-Cor', done: !!(F().cp_paid || F().bankBankrupt || F().feriJailed || F().enforcersDone) },
        ],
        target: () => (!F().cp_draft && !F().cp_forged ? npc('mirela') : npc('relu') || door('bank')),
        auto: () => ((F().cp_draft || F().cp_forged) && (F().cp_paid || F().bankBankrupt || F().feriJailed || F().enforcersDone) ? 30 : 0),
      },
      30: {
        log: 'A notice, and a house with nothing owed on it.',
        objectives: () => [{ text: 'Give the Paznic his notice' }],
        target: () => npc('paznic'),
      },
      40: {
        log: () => `The Paznic: «${F().cpDay ? when(F().cpDay) : 'Tomorrow'} at eight, at number four. The fifth pillar is for the man of the house to lay.»`,
        objectives: () => [{ text: `Be at Drumul Combinatului 4 ${F().cpDay ? when(F().cpDay) : 'tomorrow'} morning (half past seven to eleven)` }],
        target: () => pt(CIP_SPOTS.east.pillar.x, CIP_SPOTS.east.pillar.z),
        meet: { when: () => !!F().cpDay && day() >= F().cpDay && hour() >= 7.5 && hour() < 11, at: () => ({ x: CIP_SPOTS.east.pillar.x, z: CIP_SPOTS.east.pillar.z, r: 22 }), run: () => R().pillarScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { mesteri: 5 }, rep: { paznic: 20 }, lines: ['The Paznic\'s notice, with the Prefecture\'s stamp', 'Drumul Combinatului 4: the fifth pillar'] }, flags: { dc4Done: true } },
      B: { reward: { rep: { paznic: 10 }, lines: ['The Paznic\'s notice, with the Primărie\'s stamp'] }, flags: { dc4Guard: true } },
    },
    epilogue: {
      A: 'Paznicul Dumitru got his notice with the stamp of the Prefecture, after thirty-five years, and framed it; the fifth pillar at Drumul Combinatului 4 is finished, and Mioara comes home from Valencia at Easter.',
      B: 'Paznicul Dumitru got a notice with the stamp of the Primărie, which is not the right stamp; he guards the house at number four now instead of the Combinat, until further notice.',
      none: 'Paznicul Dumitru still guards the Combinat until further notice; the fifth pillar at Drumul Combinatului 4 is still in spirit.',
    },
  },

  // ================================================================ THE CĂMIN CULTURAL
  redeschiderea: {
    title: 'The Reopening', kind: 'side', road: 'pnm', chair: 'camin',
    hint: 'Doamna Floarea, once the jar gang is settled',
    cast: ['floarea', 'maria', 'profesoara', 'nuya', 'bebe', 'turbo', 'dorel', 'remus', 'mihai', 'sandu', 'veta', 'pantelimon'],
    desc: 'The cămin is the village\'s again. Doamna Floarea: «Then it is dirty. Saturday night we open it — with a programme, like in 1987.»',
    stages: {
      20: {
        log: () => `Twenty years of dust, and a programme: the school, Bank-Cor, Nuya, Sandu\'s ciorbă, Nea Bebe\'s bar, a film, a discotecă. Acts so far: ${actsReady()}. Four make an evening.`,
        objectives: () => [
          { text: 'The hall swept (Baba Maria will round up the grandmothers)', done: !!F().rd_swept },
          { text: `The programme (${Math.min(4, actsReady())}/4): the school, Bank-Cor, Nuya, Sandu, Nea Bebe, Turbo\'s car stereo, the Brotherhood\'s film`, done: actsReady() >= 4 },
          { text: 'Tell Doamna Floarea the programme is ready' },
        ],
        target: () => (!F().rd_swept ? npc('maria') : npc('floarea')),
      },
      30: {
        log: 'Saturday night, at the cămin. Doamna Floarea has bought a new tablecloth, and dares anybody to spill on it.',
        objectives: () => [{ text: 'Be at the cămin on Saturday evening (half past seven to eleven)' }],
        target: () => CAMIN_DOOR,
        meet: { when: () => wd() === 5 && hour() >= 19.5 && hour() < 23, at: () => (G.cells.current?.id === 'camin' ? { cell: 'camin' } : { x: CAMIN_DOOR.x, z: CAMIN_DOOR.z, r: 18 }), run: () => R().reopenScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { biserica: 3, manastire: 3, ceaunari: 3, fasolari: 3, ciupercari: 3, cepari: 3, mesteri: 3 }, quietFactions: true, lines: ['The Căminul Cultural is open', '+3 with every faction'] }, flags: { caminReopened: true } },
      B: { reward: { factions: { biserica: 1, mesteri: 1 }, lines: ['The cămin is open, more or less'] }, flags: { caminReopened: true } },
    },
    epilogue: {
      A: 'The Căminul Cultural reopened on a Saturday night with a programme: the third class recited, Bank-Cor sang, Nuya played until the grandmothers danced, and Sandu ran out of ciorbă at eleven. It has been open every Saturday since.',
      B: 'The cămin reopened with a broom and a few people; it is open on Saturdays, when somebody remembers the key.',
      none: 'The cămin is the village\'s now, and closed; the key hangs on a nail at the Primărie, «for the renovation».',
    },
  },

  // ================================================================ DOMNUL SANDU, ON THE HONEST ROAD
  ciorbaPiatra: {
    title: 'Stone Soup', kind: 'side', road: 'pnm', sandu: true,
    hint: 'Domnul Sandu, once his stand is open',
    cast: ['sandu', 'fasolica', 'iahnie', 'pastaie', 'galbior', 'ghebe', 'zbarciog', 'veta', 'ileana', 'leni', 'floarea', 'maria', 'fanel', 'aurel', 'bebe', 'gheri', 'ilarion'],
    desc: 'Domnul Sandu: «The evening before the election, before the debate, in the square: a ciorbă for everybody, free, out of one pot. Not for votes — for spite. I have a pot and a stone from my twelve metres. The rest, the village brings.»',
    stages: {
      20: {
        log: () => `What the village puts in so far: ${stoneIn()}. Six make a ciorbă; fewer make a soup. The Bean and the Mushroom, the Onion, Ileana\'s potatoes, Leni\'s bread, Floarea\'s leuștean, Maria\'s smântână, the Ceaunari\'s big pot, Bebe\'s țuică for the cooks, Gheri\'s hot peppers, and salt — Moș Ilarion says everybody forgets the salt.`,
        objectives: () => [
          { text: `What the village puts in (${Math.min(6, stoneIn())}/6)`, done: stoneIn() >= 6 },
          { text: F().electionDay ? `The evening before the election (${when(F().electionDay - 1)}), from half past four, in the square` : 'The evening before the election (once it is called), in the square' },
        ],
        target: () => (stoneIn() < 6 ? null : SQUARE),
        meet: { when: () => !!F().electionDay && day() === F().electionDay - 1 && hour() >= 16.5 && hour() < 18.7, at: () => ({ x: 0, z: 4, r: 16 }), run: () => R().stoneScene() },
      },
    },
    outcomes: {
      A: { reward: { rep: { sandu: 10 }, lines: ['The whole valley ate from one pot'] }, flags: { stoneSoup: true } },
      B: { reward: { rep: { sandu: 5 }, lines: ['A soup, in the square'] } },
    },
    epilogue: {
      A: 'The evening before the election the whole valley ate Sandu\'s stone ciorbă in the square, out of one ceaun, and argued about the beans; Sandu says it was the best ciorbă of his life, and that the stone was from the Twelve Metres.',
      B: 'Sandu\'s stone ciorbă fed a few people in the square the evening before the election; the rest ate at home, and voted the same.',
      none: null,
    },
  },
};
