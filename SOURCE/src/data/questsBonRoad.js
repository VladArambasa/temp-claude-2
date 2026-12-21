// THE THIRD ROAD'S CHAIRS (1.1.0): «Darurile Văii» — for the First Borcan, under the cellar under the
// cellar, one gift of every guild of the valley, of the Liga, and of the three buildings that wait:
// given, with patience (A — NUMERAR: RĂBDARE), or taken (B: the gift is in the bag all the same; the
// receipt knows how it got there). And Domnul Sandu's pot from Treviso. (questsRoads.js has the hub
// and the jar gang; dialoguesBonRoad.js the words; systems/roadsBon.js the nights.) Merged into QUESTS
// by quests.js.
import { G } from '../game.js';
import { CIP_SPOTS, MARSIA_SPOTS } from '../world/santier.js';
import { CAMIN } from '../world/camin.js';
import { CEAUNARI_SPOTS } from '../world/ceaunari.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const hour = () => G.clock?.hours ?? 12;
const day = () => G.clock?.day ?? 1;
const wd = () => day() % 7;
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${WEEK[((d % 7) + 7) % 7]}`);
const count = (ids, pre) => ids.filter((k) => F()[pre + k]).length;
const R = () => G.roads;
const CAMIN_DOOR = pt(CAMIN.x, CAMIN.z + 6.5);
const FIRE = pt(CEAUNARI_SPOTS.fire[0], CEAUNARI_SPOTS.fire[1]);
const GATE = pt(205, 31.5);                 // the gate of the Combinat, where the Paznic sits
const SANDU = pt(12.6, -97.5);
const SAPCA = pt(57, 43);
const OAK3 = pt(-34, -152);                 // the third oak past the ranger's hut
const onDay = (flag, h0, h1) => () => !!F()[flag] && day() >= F()[flag] && hour() >= h0 && hour() < h1;
const iugaAt = () => { const n = G.npcById?.('iuga'); if (!n?.cell) return null; return n.cell.exterior ? { x: n.pos.x, z: n.pos.z, r: 16 } : { cell: n.cell.id }; };
// a night that begins on the evening of day d: is it now hour h0–h1 of that night?
const nightOf = (d, h0, h1) => { const t = day() * 24 + hour(), s = d * 24; return t >= s + h0 && t < s + h1; };

// the four logs of the Ceaunari's night, the two watches of the Paznic's
export const LOGS = [[23, 24], [25, 26], [27, 28], [29, 30]];
export const WATCHES = [[24, 25.5], [27, 28.5]];
export const logsIn = () => LOGS.filter((_, i) => F()['tc_log' + i]).length;
export const watchesKept = () => WATCHES.filter((_, i) => F()['s5_watch' + i]).length;
export const PETITION = ['ionut', 'maricica', 'gigel', 'sofica', 'marin'];
export const PATIENCE = ['ceapa', 'gica', 'pantelimon', 'veta'];
export const DISCO = ['caseta', 'turbo', 'costel', 'nuya'];

export const BON_ROAD_QUESTS = {
  // ================================================================ THE CHURCH
  agheasma: {
    title: 'Agheasmă', kind: 'side', road: 'bon', chair: 'biserica',
    hint: 'Părintele Haralambie, at the church',
    desc: 'The receipt: «AGHEASMĂ x1 ....... DATĂ». Părintele Haralambie: «Holy water is given, never sold. To one who has fasted, from the morning bell to the evening bell.»',
    cast: ['haralambie', 'maria', 'veta', 'ileana', 'lenuta', 'mache', 'gelu'],
    stages: {
      20: {
        log: () => `Tell the Părinte in the morning, before nine, that you fast today; eat nothing until the evening bell at six; then come back to him. ${F().ag_fastDay === day() ? (F().ag_broken === day() ? 'Today you ate.' : hour() < 18 ? 'Today you fast.' : 'The evening bell has rung.') : ''} The grandmothers of the front pew are very good at feeding people who fast. (There is a bottle in the glovebox of Taxi Caxi, too, for blessing the clutch.)`,
        objectives: () => [
          { text: 'Tell the Părinte in the morning that you fast (before nine)', done: F().ag_fastDay === day() },
          { text: 'Eat nothing until the evening bell (six)', done: F().ag_fastDay === day() && F().ag_broken !== day() && hour() >= 18 },
          { text: 'Go back to the Părinte after six' },
        ],
        target: () => npc('haralambie') || door('church'),
      },
    },
    outcomes: {
      A: { reward: { factions: { biserica: 10 }, rep: { haralambie: 10, maria: 5 }, items: [['agheasma', 1]], lines: ['Agheasmă, given, after a day\'s fast'] } },
      B: { reward: { factions: { biserica: -5 }, rep: { mache: -5 }, items: [['agheasma', 1]], lines: ['Agheasmă, out of the glovebox of Taxi Caxi'] } },
    },
    epilogue: {
      A: 'Părintele Haralambie gave the agheasmă himself, after the evening bell, to one who had fasted from the morning bell; he had not seen anybody fast in Borcanu since 1989, and preached about it the Sunday after, without names.',
      B: 'The agheasmă in the First Borcan came out of the glovebox of Taxi Caxi, where the Părinte kept it for blessing the clutch; the clutch has screamed ever since.',
      none: 'Nobody fasted in Borcanu that autumn, and the agheasmă stayed in its bottle.',
    },
  },

  // ================================================================ THE MONASTERY
  sare1612: {
    title: 'The Salt of 1612', kind: 'side', road: 'bon', chair: 'manastire',
    hint: 'Father Borcan, at the monastery',
    desc: 'The receipt: «SARE (1612) x1». With the hrisov of 1612 Prince Radu Mihnea sent the Order a cellar of rock salt, «so that the Order should never be without savour». It left the archive in 1947, with the hrisov, under a basket of tomatoes.',
    cast: ['borcan', 'chiril', 'pafnutie', 'gogonea', 'patlagel', 'iuga'],
    stages: {
      20: {
        log: 'In the archive of the monastery there is an empty niche with a label, «SAREA DOMNEASCĂ». Brother Chiril keeps the archive; Brother Paftenie remembers what the old monks said; and whoever has seen the table of Mădălina Iuga — her two workers have — knows where the salt is now.',
        objectives: () => [
          { text: 'The empty niche (Brother Chiril)', done: !!F().sa_chiril },
          { text: 'What the old monks said (Brother Paftenie)', done: !!F().sa_pafnutie },
          { text: 'Where it is now (Gogonea or Pătlăgel)', done: !!F().sa_where },
        ],
        target: () => (!F().sa_chiril ? npc('chiril') : !F().sa_pafnutie ? npc('pafnutie') : npc('gogonea') || npc('patlagel')),
        auto: () => (F().sa_chiril && F().sa_pafnutie && F().sa_where ? 30 : 0),
      },
      30: {
        log: () => (F().iugaDefeated
          ? 'The salt cellar of 1612 is on the table of the refectory, by Mădălina Iuga\'s bowl of onions; she salts nothing, and keeps it by her. She gives nothing to anybody. She might give it to somebody who peels with her.'
          : 'The salt cellar of 1612 is on Mădălina Iuga\'s table on the plateau, by her rocking chair. She gives nothing to anybody. She might give it to somebody who sits with her until the sun goes down, and says nothing at all. (Pătlăgel could also simply bring it.)'),
        objectives: () => [{ text: F().iugaDefeated ? 'Peel onions with Mădălina Iuga, in the refectory' : (F().sa_wait === day() ? 'Sit with Mădălina Iuga until the sun goes down (half past seven)' : 'Sit with Mădălina Iuga, in the evening, until the sun goes down') }],
        target: () => npc('iuga'),
        meet: { when: () => F().sa_wait === day() && hour() >= 19.5 && hour() < 21, at: iugaAt, run: () => R().saltScene('A') },
      },
    },
    outcomes: {
      A: { reward: { factions: { manastire: 10 }, rep: { borcan: 10, iuga: 5 }, items: [['sare1612', 1]], lines: ['The salt of 1612, given by the hand that took it'] } },
      B: { reward: { factions: { manastire: 3 }, rep: { patlagel: -5, iuga: -10 }, items: [['sare1612', 1]], lines: ['The salt of 1612, brought off her table by Pătlăgel'] } },
    },
    epilogue: {
      A: 'Mădălina Iuga gave back the salt of 1612 herself, at sunset, after seventy-nine years; she said only: «It was never very good salt.» Father Borcan put a pinch of it in the First Borcan and the rest back in its niche, where it is.',
      B: 'The salt of 1612 went into the First Borcan off Mădălina Iuga\'s table, in Pătlăgel\'s pocket; she noticed in the morning, salted nothing that day, and has kept a jar of ordinary salt in its place since.',
      none: 'The salt of 1612 is still on Mădălina Iuga\'s table, and the niche in the archive is still empty.',
    },
  },

  // ================================================================ THE CEAUNARI
  taciunele: {
    title: 'The Ember', kind: 'side', road: 'bon', chair: 'ceaunari',
    hint: 'Moș Iancu, at the Ceaunari\'s fire',
    desc: 'The receipt: «TĂCIUNE x1». The fire of the Ceaunari has not gone out since 1952. An ember of it is given to the one who keeps it one whole night, from ten to six, while the clan sleeps.',
    cast: ['iancu', 'aurel', 'nelu', 'fanel', 'turbo'],
    drops: [
      ...LOGS.map(([h0, h1], i) => ({ id: 'log' + i, at: FIRE, radius: 1.8, verb: 'Pune un Lemn pe Foc', sub: () => `The fire of 1952 · ${['eleven', 'one', 'three', 'five'][i]} o'clock`, cond: () => !!F().tc_night && nightOf(F().tc_night, h0, h1), use: () => { F()['tc_log' + i] = true; G.ui.notify(['A log of beech on the fire. The clan snores. Turbo, asleep in the Dacia, plays manele in his sleep.', 'A log on the fire. Far off a dog has an opinion about the moon. The fire answers it.', 'A log on the fire. Three o\'clock: the hour when the fire is lowest and the night is longest. It takes the wood.', 'The last log. Five o\'clock, and the sky is starting behind the forest. The fire of 1952 has not noticed it was in danger.'][i]); } })),
      { id: 'ember', at: FIRE, radius: 1.8, verb: 'Ia un Tăciune', sub: 'In a tin, while they sleep', cond: () => (hour() >= 22 || hour() < 5) && logsIn() < 4, use: () => { G.ui.notify('You scoop an ember into a tin with Fănel\'s spoon. Nobody wakes. The fire does not seem to mind; fires never do.'); R().finish('taciunele', 'B'); } },
    ],
    stages: {
      20: {
        log: 'Moș Iancu decides who keeps the fire. Meșterul Aurel would have to agree to sleep through it; Nelu Ciocan will show you which wood is for the night; Fănel will lend you the bellows, which he has never lent. Turbo will try to keep you company and fall asleep in the Dacia.',
        objectives: () => [
          { text: 'Meșterul Aurel agrees', done: !!F().tc_aurel },
          { text: 'The wood for the night (Nelu Ciocan)', done: !!F().tc_nelu },
          { text: 'The bellows (Fănel)', done: !!F().tc_fanel },
          { text: 'Tell Moș Iancu, in the evening, that you keep the fire tonight', done: !!F().tc_night },
        ],
        target: () => (!F().tc_aurel ? npc('aurel') : !F().tc_nelu ? npc('nelu') : !F().tc_fanel ? npc('fanel') : npc('iancu')),
        auto: () => (F().tc_night ? 30 : 0),
      },
      30: {
        log: () => `Keep the fire tonight: a log at eleven, at one, at three and at five (${logsIn()}/4). At six, Moș Iancu wakes.`,
        objectives: () => [
          { text: `A log on the fire at eleven, one, three and five (${logsIn()}/4)`, done: logsIn() >= 4 },
          { text: 'At six, Moș Iancu' },
        ],
        target: () => (logsIn() >= 4 ? npc('iancu') : FIRE),
      },
    },
    outcomes: {
      A: { reward: { factions: { ceaunari: 10 }, rep: { iancu: 15, fanel: 5 }, items: [['taciune', 1]], lines: ['An ember of the fire of 1952, kept all night'] } },
      B: { reward: { factions: { ceaunari: -5 }, rep: { fanel: -10 }, items: [['taciune', 1]], lines: ['An ember of the fire of 1952, in a tin, while they slept'] } },
    },
    epilogue: {
      A: 'Moș Iancu gave you the ember himself at six in the morning, in a tin with holes in the lid, after a night you kept the fire of 1952 alone; the Ceaunari say you sleep like one of them now, which is badly.',
      B: 'The ember in the First Borcan was taken from the fire of 1952 in a tin, at night, while the Ceaunari slept; Fănel found the spoon in the morning, washed it twice, and said nothing.',
      none: 'The fire of the Ceaunari burns as it has since 1952, and nobody has kept it a night but them.',
    },
  },

  // ================================================================ THE FASOLARI
  bobulLuiBob: {
    title: 'Moș Bob\'s Bean', kind: 'side', road: 'bon', chair: 'fasolari',
    hint: 'Teofil Fasolescu, in the Tower of the Bean',
    desc: 'The receipt: «BOB (1983) x1». The bean Moș Bob carried into the Congress of 1983 in his shoe and put on the table of the Presidium: the only thing they gave him back, at the door. It is kept under glass in the Tower of the Bean.',
    cast: ['fasolar', 'iahnie', 'fasolica', 'pastaie'],
    stages: {
      20: {
        log: () => `Teofil Fasolescu: «A bean is given to one who has eaten beans.» Three days of the Fasolari\'s iahnie (Costică Iahnie serves one bowl a day): ${(F().bb_days || []).length}/3. One Wednesday fight in the square, watched to the end without a bat. And the story of 1983, heard from the one who tells it best.`,
        objectives: () => [
          { text: `A bowl of iahnie, three different days (${Math.min(3, (F().bb_days || []).length)}/3)`, done: (F().bb_days || []).length >= 3 },
          { text: 'Watch a Wednesday fight to the end, without a bat (Fasolică, in the square)', done: !!F().bb_watch },
          { text: 'The story of 1983 (Mitruț Păstaie)', done: !!F().bb_story },
        ],
        target: () => ((F().bb_days || []).length < 3 ? npc('iahnie') : !F().bb_watch ? npc('fasolica') : !F().bb_story ? npc('pastaie') : npc('fasolar')),
        auto: () => ((F().bb_days || []).length >= 3 && F().bb_watch && F().bb_story ? 30 : 0),
      },
      30: {
        log: 'Three bowls, one fight, one story. Teofil Fasolescu has the key of the glass.',
        objectives: () => [{ text: 'Go to Teofil Fasolescu' }],
        target: () => npc('fasolar'),
      },
    },
    outcomes: {
      A: { reward: { factions: { fasolari: 10 }, rep: { fasolar: 10, iahnie: 5 }, items: [['bobulLuiBob', 1]], lines: ['Moș Bob\'s bean, given by his son'] } },
      B: { reward: { factions: { fasolari: -10 }, rep: { pastaie: -10 }, items: [['bobulLuiBob', 1]], lines: ['Moș Bob\'s bean, out of its glass, in Mitruț Păstaie\'s pocket'] } },
    },
    epilogue: {
      A: 'Teofil Fasolescu opened the glass himself and gave you his father\'s bean of 1983 after three bowls of iahnie and a fight watched to the end; under the glass now there is a note in his hand: «Given.»',
      B: 'Moș Bob\'s bean left its glass in Mitruț Păstaie\'s pocket; the Fasolari found the glass empty on a Wednesday and fought the Ciupercari harder than ever, for the wrong reason.',
      none: 'Moș Bob\'s bean is still under its glass in the Tower of the Bean, beside his bat.',
    },
  },

  // ================================================================ THE CIUPERCARI
  ciupercaMiezului: {
    title: 'The Midnight Mushroom', kind: 'side', road: 'bon', chair: 'ciupercari',
    hint: 'Nea Hribu, in the Tower of the Mushroom',
    desc: 'The receipt: «CIUPERCĂ (MIEZUL NOPȚII) x1». Under the third oak past the ranger\'s hut a ring of small mushrooms comes up at midnight and shines for an hour. The Ciupercari give one to whoever waits with them in the dark, without a lamp, without a word.',
    cast: ['hribu', 'silviu', 'galbior', 'ghebe', 'zbarciog'],
    stages: {
      20: {
        log: 'After ten the forest is closed, by regulation: Pădurarul Silviu would have to call it «a scientific expedition». And the three who go with Nea Hribu at night — Gălbior, Ghebe, Zbârciog — would each have to agree to have you along; they do not like company that talks.',
        objectives: () => [
          { text: 'Pădurarul Silviu: «a scientific expedition» (by day)', done: !!F().cm_silviu },
          { text: `The three who go at night (${count(['galbior', 'ghebe', 'zbarciog'], 'cm_c_')}/3)`, done: count(['galbior', 'ghebe', 'zbarciog'], 'cm_c_') >= 3 },
          { text: 'Nea Hribu names the night', done: !!F().cmNight },
        ],
        target: () => (!F().cm_silviu ? npc('silviu') : count(['galbior', 'ghebe', 'zbarciog'], 'cm_c_') < 3 ? npc(['galbior', 'ghebe', 'zbarciog'].find((k) => !F()['cm_c_' + k])) : npc('hribu')),
        auto: () => (F().cmNight ? 30 : 0),
      },
      30: {
        log: () => `${F().cmNight ? (F().cmNight === day() ? 'Tonight' : `The night of ${WEEK[F().cmNight % 7]}`) : 'Tonight'}, under the third oak past the ranger\'s hut, from half past eleven to one: no lamp, no word.`,
        objectives: () => [{ text: 'Be under the third oak past the ranger\'s hut at midnight (half past eleven to one)' }],
        target: () => OAK3,
        meet: { when: () => !!F().cmNight && nightOf(F().cmNight, 23.5, 25), at: () => ({ x: OAK3.x, z: OAK3.z, r: 22 }), run: () => R().midnightScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { ciupercari: 10 }, rep: { hribu: 10, galbior: 5, ghebe: 5, zbarciog: 5 }, items: [['ciupercaMiezului', 1]], lines: ['The midnight mushroom, picked in the dark, without a word'] } },
      B: { reward: { factions: { ciupercari: -5 }, rep: { ghebe: -10 }, items: [['ciupercaMiezului', 1]], lines: ['Last year\'s midnight mushroom, out of a jar in the tower'] } },
    },
    epilogue: {
      A: 'You waited under the third oak with the Ciupercari in the dark, without a lamp and without a word, until the ring came up at midnight; Nea Hribu picked one and gave it to you, and on Thursdays now they leave a space for you on the path.',
      B: 'The mushroom in the First Borcan was last year\'s, out of a jar on the top shelf of the tower, handed down by Ghebe, who has not looked Nea Hribu in the eye since.',
      none: 'The ring under the third oak comes up at midnight and shines for an hour, and the Ciupercari watch it alone.',
    },
  },

  // ================================================================ THE BROTHERHOOD OF THE ONION
  stratul11: {
    title: 'The Eleventh Layer', kind: 'side', road: 'bon', chair: 'cepari',
    hint: 'Dr. Ceapă, at his tower',
    desc: 'The receipt: «CEAPĂ — STRATUL 11 x1». The Great Onion of the temple has eleven painted layers. The eleventh is given, once, by the four brothers together, on a Thursday — to one who has been patient with each of them.',
    cast: ['ceapa', 'gica', 'pantelimon', 'veta'],
    stages: {
      20: {
        log: () => `Each brother has his own patience. Dr. Ceapă\'s lecture on the eleven layers (it is long); a theory of Nea Gică\'s, heard to the end without a word; the walk to the shop with Moș Pantelimon, the long way, forty minutes; Baba Veta\'s bag, carried home from the cemetery road. ${count(PATIENCE, 'st_')}/4.`,
        objectives: () => [
          { text: 'Dr. Ceapă\'s lecture', done: !!F().st_ceapa },
          { text: 'A theory of Nea Gică\'s, to the end', done: !!F().st_gica },
          { text: 'The walk to the shop, the long way (Moș Pantelimon)', done: !!F().st_pantelimon },
          { text: 'Baba Veta\'s bag, home', done: !!F().st_veta },
        ],
        target: () => npc(PATIENCE.find((k) => !F()['st_' + k]) || 'ceapa'),
        auto: () => (count(PATIENCE, 'st_') >= 4 ? 30 : 0),
      },
      30: {
        log: 'Four patiences. Dr. Ceapă will say when: a Thursday, under the rug, at midnight.',
        objectives: () => [
          { text: 'Tell Dr. Ceapă', done: !!F().cepariInvited || !!F().cepariInitiated },
          { text: 'Be in the temple on Thursday night, at midnight' },
        ],
        target: () => npc('ceapa'),
        meet: { when: () => { const h = hour(), d = wd(); return (!!F().st_thursday) && ((d === 3 && h >= 23.5) || (d === 4 && h < 0.75)); }, at: () => ({ cell: 'onion_temple' }), run: () => R().layerScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { cepari: 10 }, rep: { ceapa: 10, gica: 5, pantelimon: 5, veta: 5 }, items: [['stratul11', 1]], lines: ['The eleventh layer, given by four brothers'] } },
      B: { reward: { factions: { cepari: -10 }, rep: { ceapa: -10 }, items: [['stratul11', 1]], lines: ['The eleventh layer, cut off the Great Onion with Nea Gică\'s knife'] } },
    },
    epilogue: {
      A: 'The four brothers peeled the eleventh layer of the Great Onion for you on a Thursday at midnight, and wept, as one does; the Great Onion has ten layers now, and is lit from inside a little more brightly.',
      B: 'The eleventh layer of the Great Onion was cut off with Nea Gică\'s knife when nobody was under the rug; on Thursday the brothers found ten layers, and Dr. Ceapă lectured on the subject until two.',
      none: 'The Great Onion has eleven layers, as it has since 1989.',
    },
  },

  // ================================================================ THE MEȘTERI
  capacul: {
    title: 'The Lid', kind: 'side', road: 'bon', chair: 'mesteri',
    hint: 'Cip-Cip, at his building site',
    desc: 'The receipt: «CAPAC x1». The First Borcan has a lid older than lids, rusted on. The Meșteri would make it a new one that closes «like a door», like Lucreția\'s — iron from Mărsia, the thread cut by Cip-Cip, a rubber ring from Costel — if the three of them could spend an afternoon at the same bench.',
    cast: ['cipcip', 'marsia', 'costel', 'ilie', 'nelu'],
    stages: {
      20: {
        log: () => `Mărsia works at Sus; Cip-Cip has never once gone up to him: it is always Mărsia who comes down, on the one o\'clock bus, with a slipper. ${F().mesteriUnited ? 'Since the Register of 1976 they are father and son; it may be easier.' : 'Nea Ilie would take Cip-Cip up on the one o\'clock, if Cip-Cip got on.'} Costel has a rubber ring from the door of the Dacia.`,
        objectives: () => [
          { text: 'Mărsia will have Cip-Cip at his bench', done: !!F().cp_marsia },
          { text: 'Nea Ilie takes Cip-Cip up on the one o\'clock', done: !!F().cp_ilie || !!F().mesteriUnited },
          { text: 'The rubber ring (Costel)', done: !!F().cp_costel },
          { text: 'Cip-Cip names the afternoon', done: !!F().cpDay2 },
        ],
        target: () => (!F().cp_ilie && !F().mesteriUnited ? npc('ilie') : !F().cp_marsia ? npc('marsia') : !F().cp_costel ? npc('costel') : npc('cipcip')),
        auto: () => (F().cpDay2 ? 30 : 0),
      },
      30: {
        log: () => `At Mărsia\'s workshop in Borcanu de Sus, ${F().cpDay2 ? when(F().cpDay2) : 'tomorrow'}, after the one o\'clock bus: three Meșteri, one bench, one lid.`,
        objectives: () => [{ text: `Be at Mărsia's workshop in Borcanu de Sus ${F().cpDay2 ? when(F().cpDay2) : 'tomorrow'} afternoon (half past one to five)` }],
        target: () => pt(MARSIA_SPOTS.weld.x, MARSIA_SPOTS.weld.z),
        meet: { when: onDay('cpDay2', 13.5, 17), at: () => ({ x: MARSIA_SPOTS.weld.x, z: MARSIA_SPOTS.weld.z, r: 16 }), run: () => R().lidScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { mesteri: 10 }, rep: { cipcip: 10, marsia: 10, costel: 5 }, items: [['capacNou', 1]], lines: ['A lid made by three Meșteri at one bench'] } },
      B: { reward: { factions: { mesteri: -3 }, rep: { nelu: 5 }, items: [['capacNou', 1]], lines: ['A lid, bought from Nelu Ciocan, made in an hour'] } },
    },
    epilogue: {
      A: 'The Meșteri made the lid of the First Borcan together, one afternoon at Mărsia\'s bench in Borcanu de Sus: Mărsia\'s iron, Cip-Cip\'s thread, Costel\'s ring. It closes like a door. Cip-Cip has taken the one o\'clock bus up twice since, with a slipper of his own.',
      B: 'The lid of the First Borcan was made by Nelu Ciocan, in an hour, for money; it closes well enough. The Meșteri heard, and agreed about something for the first time: that it was not their lid.',
      none: 'The First Borcan keeps its old lid, rusted on, older than lids.',
    },
  },

  // ================================================================ THE LIGA ANTI-ROȘIE
  faraRosii: {
    title: 'A Day Without Tomatoes', kind: 'side', road: 'bon', chair: 'liga',
    hint: 'Domnul Vânătoru, in the square on a Saturday',
    desc: 'The receipt: «ROȘII x0». Domnul Vânătoru: «Thirty-five years we have marched against them. The receipt asks for one day — ONE — in Borcanu without a single tomato sold.»',
    cast: ['vanatoru', 'sofica', 'marin', 'lili', 'ionut', 'maricica', 'gigel', 'rodica', 'tinel', 'costel'],
    drops: [
      { id: 'chain', at: SAPCA, radius: 1.8, verb: 'Pune Lanțul pe Ușă', sub: 'Costel\'s chain · the Șapca', cond: () => !!F().fr_chain && (hour() >= 22 || hour() < 5), use: () => { G.ui.notify('Costel\'s chain, twice round the handles of the Șapca, and his padlock, which has no key because he never made one. In the morning there will be no tomatoes sold in Borcanu. Nobody will have chosen it.'); R().finish('faraRosii', 'B'); } },
    ],
    stages: {
      20: {
        log: () => `A petition to Doamna Rodica, to close the Șapca for one Sunday: the children of the third class take it round their streets, Doamna Sofica and Nea Marin sign it, and Lili — who tells Doamna Rodica everything anyway — carries it to her. ${count(PETITION, 'fr_s_')}/5 signed.`,
        objectives: () => [
          { text: `Signatures: Ionuț, Maricica, Gigel (and their streets), Doamna Sofica, Nea Marin (${count(PETITION, 'fr_s_')}/5)`, done: count(PETITION, 'fr_s_') >= 5 },
          { text: 'Lili carries the petition to Doamna Rodica', done: !!F().fr_lili },
          { text: 'Doamna Rodica\'s answer', done: !!F().fr_rodica },
        ],
        target: () => (count(PETITION, 'fr_s_') < 5 ? npc(PETITION.find((k) => !F()['fr_s_' + k])) : !F().fr_lili ? npc('lili') : npc('rodica')),
        auto: () => (F().fr_rodica ? 30 : 0),
      },
      30: {
        log: 'Doamna Rodica said no. Domnul Vânătoru: «Then we stand. Saturday, eight in the morning to eight at night, in front of the Șapca, without a word, without a placard. A Liga that stands still for twelve hours is a thing nobody in Borcanu has ever seen.» (Costel has a chain, for those who do not like standing.)',
        objectives: () => [{ text: 'Stand with the Liga in front of the Șapca on Saturday, from eight in the morning' }],
        target: () => SAPCA,
        meet: { when: () => wd() === 5 && hour() >= 8 && hour() < 9.5, at: () => ({ x: SAPCA.x, z: SAPCA.z, r: 18 }), run: () => R().vigilScene() },
      },
    },
    outcomes: {
      A: { reward: { rep: { vanatoru: 15, sofica: 10, marin: 10, rodica: 5 }, items: [['afisInchis', 1]], lines: ['A Sunday in Borcanu without a tomato sold, asked for and given'] }, after: () => { F().sapcaClosedSunday = G.clock.day + 1; } },     // the Sunday after the Liga's Saturday (world/sitesRoads.js)
      B: { reward: { rep: { vanatoru: 5, rodica: -15 }, items: [['afisInchis', 1]], lines: ['A day without tomatoes, behind Costel\'s chain'] }, after: () => { F().sapcaChained = hour() >= 12 ? day() + 1 : day(); } },     // the morning it is shut until noon (world/sitesRoads.js)
    },
    epilogue: {
      A: 'The Liga stood in front of the Șapca from eight in the morning to eight at night without a word, and at eight Doamna Rodica closed the Șapca for the Sunday, «for inventory»; it was the only day in thirty-five years Domnul Vânătoru did not shout.',
      B: 'The day without tomatoes came behind Costel\'s chain on the doors of the Șapca; Doamna Rodica cut it at noon with the Mayor\'s bolt-cutters, and the Liga, who had nothing to do with it, was very proud of itself.',
      none: 'There was no day in Borcanu without a tomato sold.',
    },
  },

  // ================================================================ STRADA PRINCIPALĂ 7
  scrisoarea: {
    title: 'The Letter', kind: 'side', road: 'bon', chair: 'p7',
    hint: 'Vasile, at his fence by the bus stop',
    desc: 'The receipt: «SCRISOARE x1». Marian has written from Torino every Christmas since 1999. The Primărie keeps the letters in a folder, «Corespondență nepredată»: the address is «the fence», and the Primărie does not deliver to fences.',
    cast: ['vasile', 'mirela', 'primar', 'profesoara', 'ilie'],
    stages: {
      20: {
        log: () => `Doamna Mirela knows the folder. The Mayor has to sign its release, on Form 14b, and a Form 14b is signed the day after it is asked for («come back tomorrow»). Vasile would want the letters read to him by somebody who reads well — Doamna Lăcrămioara — and would want to answer them. Nea Ilie takes the post up to Sus on the bus.${F().sc_formDay && day() < F().sc_formDay ? ' (The Mayor signs tomorrow.)' : ''}`,
        objectives: () => [
          { text: 'The folder «Corespondență nepredată» (Doamna Mirela)', done: !!F().sc_mirela },
          { text: 'The Mayor signs its release — the day after you ask', done: has('scrisoriMarian') || !!F().sc_read },
          { text: 'Doamna Lăcrămioara reads them to Vasile', done: !!F().sc_read },
          { text: 'Vasile\'s answer, written down', done: has('scrisoareVasile') },
        ],
        target: () => (!F().sc_mirela ? npc('mirela') : !has('scrisoriMarian') && !F().sc_read ? npc('primar') : !F().sc_read ? npc('profesoara') : !has('scrisoareVasile') ? npc('vasile') : npc('ilie')),
        auto: () => (has('scrisoareVasile') ? 30 : 0),
      },
      30: {
        log: 'Vasile\'s answer, the first, in Doamna Lăcrămioara\'s handwriting, with his name at the bottom in his own. Nea Ilie takes the post up on the bus.',
        objectives: () => [{ text: 'Give the letter to Nea Ilie, for the post at Sus' }],
        target: () => npc('ilie'),
      },
    },
    outcomes: {
      A: { reward: { rep: { vasile: 20, profesoara: 5, ilie: 5 }, items: [['scrisoareCopie', 1]], lines: ['Vasile\'s answer, the first in twenty-seven years, on the bus to the post'] } },
      B: { reward: { rep: { vasile: 10, mirela: -10 }, items: [['scrisoareCopie', 1]], lines: ['Twenty-seven letters, taken out of the archive at night'] } },
    },
    epilogue: {
      A: 'Vasile answered his son\'s twenty-seven letters with one, read and written by Doamna Lăcrămioara, and posted at Sus by Nea Ilie; in January a twenty-eighth came, addressed properly for the first time: «Strada Principală 7».',
      B: 'Marian\'s twenty-seven letters were taken out of the archive of the Primărie at night and read to Vasile at his fence; he has not answered them, and keeps them in his coat, against the cold.',
      none: 'Marian\'s letters are in the folder «Corespondență nepredată», at the Primărie, addressed to a fence.',
    },
  },

  // ================================================================ DRUMUL COMBINATULUI 4
  stalpul5: {
    title: 'The Fifth Pillar', kind: 'side', road: 'bon', chair: 'dc4',
    hint: 'Paznicul Dumitru, at the gate of the Combinat',
    desc: 'The receipt: «STÂLP (5) x1». The fifth pillar of the fence at Drumul Combinatului 4 is «for the man of the house to lay». The man of the house guards the Combinat every night, and has since 1991. The gift is its first brick — if somebody keeps the gate one night in his place.',
    cast: ['paznic', 'gheri', 'petrisor', 'relu', 'cipcip'],
    drops: [
      ...WATCHES.map(([h0, h1], i) => ({ id: 'watch' + i, at: GATE, radius: 2, verb: 'Stai de Pază', sub: () => ['Midnight · the gate of the Combinat', 'Three o\'clock · the gate of the Combinat'][i], cond: () => !!F().s5_night && nightOf(F().s5_night, h0, h1), use: () => { F()['s5_watch' + i] = true; G.ui.notify(['Midnight at the gate of the Combinat. Gheri\'s coffee, the Paznic\'s lantern full of Petrișor\'s petrol, and nothing to guard. You guard it.', 'Three o\'clock. A fox crosses the yard of the Combinat, looks at you, and decides you are the Paznic. You are.'][i]); } })),
      { id: 'brick', at: pt(CIP_SPOTS.east.sand.x, CIP_SPOTS.east.sand.z), radius: 1.8, verb: 'Ia o Cărămidă', sub: 'Drumul Combinatului 4 · the pile', cond: () => (hour() >= 21 || hour() < 5) && watchesKept() < 2, use: () => { G.ui.notify('A brick off the pile at number four, at night. It is a good brick. It was meant for a pillar.'); R().finish('stalpul5', 'B'); } },
    ],
    stages: {
      20: {
        log: 'For a night at the gate: Gheri\'s coffee, in a thermos; petrol for the Paznic\'s lantern, from Petrișor; and Relu\'s word that a brick laid in the dark at number four is not the bank\'s — the house is collateral. Then tell the Paznic, in the evening, to go home.',
        objectives: () => [
          { text: 'A thermos of coffee (Gheri)', done: !!F().s5_gheri },
          { text: 'Petrol for the lantern (Petrișor)', done: !!F().s5_petrisor },
          { text: 'Relu\'s word about the brick', done: !!F().s5_relu },
          { text: 'Tell the Paznic, in the evening, to go home (ten to eleven)', done: !!F().s5_night },
        ],
        target: () => (!F().s5_gheri ? npc('gheri') : !F().s5_petrisor ? npc('petrisor') : !F().s5_relu ? (npc('relu') || door('bank')) : npc('paznic')),
        auto: () => (F().s5_night ? 30 : 0),
      },
      30: {
        log: () => `Keep the gate of the Combinat tonight — at midnight and at three (${watchesKept()}/2) — and at dawn go down to number four.`,
        objectives: () => [
          { text: `Keep the gate at midnight and at three (${watchesKept()}/2)`, done: watchesKept() >= 2 },
          { text: 'At dawn, Drumul Combinatului 4 (six to eight)' },
        ],
        target: () => (watchesKept() >= 2 ? pt(CIP_SPOTS.east.pillar.x, CIP_SPOTS.east.pillar.z) : GATE),
        meet: { when: () => !!F().s5_night && watchesKept() >= 2 && nightOf(F().s5_night, 30, 32), at: () => ({ x: CIP_SPOTS.east.pillar.x, z: CIP_SPOTS.east.pillar.z, r: 22 }), run: () => R().dawnPillarScene() },
      },
    },
    outcomes: {
      A: { reward: { rep: { paznic: 20, cipcip: 5 }, items: [['caramida5', 1]], lines: ['The first brick of the fifth pillar, laid at dawn by the man of the house'] }, flags: { dc4Pillar: true } },
      B: { reward: { rep: { cipcip: -5 }, items: [['caramida5', 1]], lines: ['A brick off the pile at number four, at night'] } },
    },
    epilogue: {
      A: 'One night you kept the gate of the Combinat, and Paznicul Dumitru went home for the first time since 1991 and at dawn laid the first brick of the fifth pillar at Drumul Combinatului 4; he gave you the second. Mioara heard, in Valencia, and bought a ticket.',
      B: 'The brick in the First Borcan came off the pile at number four, at night; the Paznic counts the pile every morning, out of habit, and came up one short.',
      none: 'The fifth pillar at Drumul Combinatului 4 is still in spirit, and the Paznic guards the Combinat.',
    },
  },

  // ================================================================ THE CĂMIN CULTURAL
  maiTarziu: {
    title: 'Later', kind: 'side', road: 'bon', chair: 'camin',
    hint: 'Moș Pantelimon, once the change is given',
    desc: 'The receipt: «MAI TÂRZIU x1». The discotecă of 17 October 1998 stopped at 23:47, in the middle of a word, when the power went; the last song never finished, and the cămin closed a few years after without finishing it. Moș Pantelimon was at the turntable.',
    cast: ['pantelimon', 'turbo', 'costel', 'nuya', 'bebe', 'gheri'],
    stages: {
      20: {
        log: () => `What the rest of that night wants: the cassette of 1998, from the director\'s cabinet; something to play it on — Turbo has his father\'s car stereo; the power, which went at 23:47 and was never looked at — Costel; and the end of the song, which Nuya wrote in 1998 standing outside the door. ${count(DISCO, 'mt_')}/4.`,
        objectives: () => [
          { text: 'The cassette of 1998 (the cabinet in the director\'s office)', done: has('caseta1998') || !!F().mt_caseta },
          { text: 'Turbo\'s father\'s car stereo', done: !!F().mt_turbo },
          { text: 'The power in the cămin (Costel)', done: !!F().mt_costel },
          { text: 'The end of the song (Nuya)', done: !!F().mt_nuya },
        ],
        target: () => (!has('caseta1998') && !F().mt_caseta ? door('camin') : !F().mt_turbo ? npc('turbo') : !F().mt_costel ? npc('costel') : !F().mt_nuya ? npc('nuya') : npc('pantelimon')),
        auto: () => ((has('caseta1998') || F().mt_caseta) && F().mt_turbo && F().mt_costel && F().mt_nuya ? 30 : 0),
      },
      30: {
        log: 'Saturday night, in the cămin, from eleven: the cassette, the stereo, the light; and at 23:47, where the tape stops, Nuya. (Turbo would rather play it in the Dacia, now, at two hundred.)',
        objectives: () => [{ text: 'Be in the cămin on Saturday night, from eleven to a quarter to twelve' }],
        target: () => CAMIN_DOOR,
        meet: { when: () => wd() === 5 && hour() >= 23 && hour() < 23.78, at: () => (G.cells.current?.id === 'camin' ? { cell: 'camin' } : { x: CAMIN_DOOR.x, z: CAMIN_DOOR.z, r: 16 }), run: () => R().discoScene('A') },
      },
    },
    outcomes: {
      A: { reward: { rep: { pantelimon: 10, nuya: 15, turbo: 5 }, items: [['casetaB', 1]], lines: ['The rest of the night of 17 October 1998, at 23:47 and after'] }, flags: { caminDisco: true } },
      B: { reward: { rep: { turbo: 10, pantelimon: -5 }, items: [['casetaB', 1]], lines: ['The end of the song of 1998, in a Dacia, at two hundred'] } },
    },
    epilogue: {
      A: 'On a Saturday night the cămin played the discotecă of 17 October 1998 to 23:47, and Nuya sang the rest from the stage; Moș Pantelimon stood at the turntable that was not there, and the last word of 1998 turned out to be «mâine».',
      B: 'The end of the song of 1998 was played in Turbo\'s black Dacia at two hundred on the forest road, with the windows down; the wolves heard it, and nobody else.',
      none: 'The tape of 17 October 1998 still stops at 23:47, in the middle of a word.',
    },
  },

  // ================================================================ DOMNUL SANDU, ON THE THIRD ROAD
  oalaTreviso: {
    title: 'The Pot from Treviso', kind: 'side', road: 'bon', sandu: true,
    hint: 'Domnul Sandu, once his stand is open',
    desc: 'The receipt: «OALĂ (TREVISO) x1». The pot Domnul Sandu cooked in for nine years on a building site in Treviso. He keeps it on his stand, empty, polished, as a monument. «I give it,» he says, «the day I have something to tell my wife.»',
    cast: ['sandu', 'maria', 'leni', 'mirela'],
    drops: [
      { id: 'pot', at: SANDU, radius: 1.8, verb: 'Ia Oala din Treviso', sub: 'Sandu\'s stand · at night', cond: () => !!F().ciorbaStand && (hour() >= 22 || hour() < 5), use: () => { G.ui.notify('The pot from Treviso, off Sandu\'s stand, at night: heavier than it looks, and still smelling, very faintly, of a building site in another country.'); R().finish('oalaTreviso', 'B'); } },
    ],
    stages: {
      20: {
        log: 'Baba Maria knows when Sandu\'s wife rings: Sunday at eight in the evening, on the telephone of the Magazin Mixt — the only telephone with a wire in Borcanu — and Sandu has never once gone to answer it. He has nothing to tell her. He has now: the ciorbă, the stand, the customers. Tanti Leni would keep the shop open for the call.',
        objectives: () => [
          { text: 'When does his wife ring? (Baba Maria)', done: !!F().ot_maria },
          { text: 'Tanti Leni keeps the shop open on Sunday at eight', done: !!F().ot_leni },
          { text: 'Sandu agrees to answer, this once', done: !!F().ot_sandu },
        ],
        target: () => (!F().ot_maria ? npc('maria') : !F().ot_leni ? npc('leni') : npc('sandu')),
        auto: () => (F().ot_maria && F().ot_leni && F().ot_sandu ? 30 : 0),
      },
      30: {
        log: 'Sunday at eight in the evening, at the Magazin Mixt: the telephone rings, from Treviso.',
        objectives: () => [{ text: 'Be at the Magazin Mixt with Sandu on Sunday evening (a quarter to eight to nine)' }],
        target: () => door('shop'),
        meet: { when: () => wd() === 6 && hour() >= 19.75 && hour() < 21, at: () => { const d = door('shop'); return G.cells.current?.id === 'shop' ? { cell: 'shop' } : d ? { x: d.x, z: d.z, r: 14 } : null; }, run: () => R().callScene() },
      },
    },
    outcomes: {
      A: { reward: { rep: { sandu: 15, leni: 5, maria: 5 }, items: [['oalaSandu', 1]], lines: ['The pot from Treviso, given after a telephone call'] }, flags: { ot_call: true } },
      B: { reward: { rep: { sandu: -15 }, items: [['oalaSandu', 1]], lines: ['The pot from Treviso, off the stand, at night'] } },
    },
    epilogue: {
      A: 'Sandu answered his wife\'s Sunday call on the telephone of the Mixt for the first time in four years and told her about the ciorbă for forty minutes; afterwards he gave you the pot from Treviso, and said she laughed twice.',
      B: 'The pot from Treviso went from Sandu\'s stand in the night; he stands at his gate as before, and when the telephone of the Mixt rings on Sunday evenings he does not go.',
      none: null,
    },
  },
};
