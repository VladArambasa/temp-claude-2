// THE CORRUPT ROAD'S CHAIRS (1.1.0): «Favorurile Familiei» — the favour every guild of the valley
// owes the Pătlăgeni, and the Liga, and the three unfinished buildings, collected for Mădălina Iuga's
// family (A) or for yourself (B: the money in your pocket, and the family remembering that too); and
// Domnul Sandu's ciorbă on election day, with a sticker. (questsRoads.js has the hub and the jar gang;
// dialoguesPlm.js the words; systems/roadsPlm.js the evenings.) Merged into QUESTS by quests.js.
import { G } from '../game.js';
import { CIP_SPOTS } from '../world/santier.js';
import { CAMIN } from '../world/camin.js';
import { IUGA_TUNNEL } from '../world/layout.js';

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
const SQUARE = pt(0, 6);
const SANDU = pt(12.6, -97.5);
// a stage that waits for you on a day the dialogue set (flag), between two hours, somewhere
const onDay = (flag, h0, h1) => () => !!F()[flag] && day() >= F()[flag] && hour() >= h0 && hour() < h1;
const doorAt = (cell, r = 16) => () => { const d = door(cell); return d ? { x: d.x, z: d.z, r } : null; };

// the kids who follow the Ciupercari into the forest, for a hot dog each; the Liga, taken apart
export const KIDS = ['ionut', 'maricica', 'gigel'];
export const LIGA_AWAY = ['sofica', 'marin', 'lili'];
// what the family's banquet wants, and what it does not
export const BANQUET = ['bebe', 'bankcor', 'gheri', 'sweep', 'nuya'];
export const banquetReady = () => count(BANQUET, 'bq_');

export const PLM_QUESTS = {
  // ================================================================ THE CHURCH
  predica: {
    title: 'The Sermon', kind: 'side', road: 'plm', chair: 'biserica',
    hint: 'Doamna Rodica, at the Șapca',
    desc: 'Doamna Rodica: «On Sunday the Părinte preaches. On the Sunday before an election he preaches continuity. He knows the text; he only needs it typed, and an envelope, and the front pew somewhere else.»',
    cast: ['rodica', 'mirela', 'haralambie', 'mache', 'gelu', 'borcan', 'maria', 'veta', 'ileana', 'lenuta'],
    stages: {
      20: {
        log: 'Doamna Rodica\'s draft, in her own hand — «Dați Cezarului», with the Caesar named — and an envelope for the Părinte. The front pew walks out of any sermon that has a party in it, and when Baba Maria walks out, the village walks out behind her: so on Sunday morning the front pew had better be on a pilgrimage. Taxi Caxi drives pilgrims; the monastery receives them.',
        objectives: () => [
          { text: 'The sermon, typed (Doamna Mirela)', done: has('predicaText') },
          { text: 'Taxi Caxi will drive the front pew to the monastery on Sunday', done: !!F().pd_taxi },
          { text: 'Father Borcan will receive the pilgrims', done: !!F().pd_borcan },
          { text: 'Baba Maria accepts the pilgrimage (and so the rest of the pew)', done: !!F().pd_maria },
        ],
        target: () => (!has('predicaText') ? npc('mirela') : !F().pd_taxi ? (npc('mache') || npc('gelu')) : !F().pd_borcan ? npc('borcan') : npc('maria')),
        auto: () => (has('predicaText') && F().pd_taxi && F().pd_borcan && F().pd_maria ? 30 : 0),
      },
      30: {
        log: 'The front pew goes to the monastery on Sunday at eight, in two taxis, singing. The text and the envelope, now, to the Părinte — the envelope whole, or lighter by the half you keep, with your own name put in the sermon in the Mayor\'s place.',
        objectives: () => [{ text: 'Give the sermon and the envelope to Părintele Haralambie' }],
        target: () => npc('haralambie'),
      },
      40: {
        log: () => `Sunday, the Liturgy, the sermon${F().pd_way === 'B' ? ' — with your name in it' : ''}.`,
        objectives: () => [{ text: 'Be at the church on Sunday morning, for the sermon (half past nine to half past eleven)' }],
        target: () => door('church') || pt(13, -26),
        meet: { when: () => wd() === 6 && hour() >= 9.5 && hour() < 11.5, at: () => ({ x: 13, z: -24, r: 22 }), run: () => R().predicaScene(F().pd_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { factions: { biserica: -5 }, corruption: 6, rep: { rodica: 10, haralambie: 5 }, lines: ['«Dați Cezarului», with the Caesar named'] } },
      B: { reward: { money: 100000, factions: { biserica: -3 }, corruption: 4, rep: { haralambie: 5, rodica: -10 }, lines: ['Half an envelope, and your own name from the ambo', '+100,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'On the Sunday before the election Părintele Haralambie preached «Render unto Caesar», and the Caesar was called Pătlăgeanu; the front pew was at the monastery that morning, on a pilgrimage paid for by the Șapca, and found out by lunch.',
      B: 'The Părinte preached on the prodigal son, with your name in it instead of the Mayor\'s; half of a light envelope went into the Cutia Milei, and the family counted the other half.',
      none: 'The Sunday sermon was about the weather, and the weather was against everybody.',
    },
  },

  // ================================================================ THE MONASTERY
  poarta: {
    title: 'The Gate in the Rock', kind: 'side', road: 'plm', chair: 'manastire',
    hint: 'Mădălina Iuga, on the plateau',
    desc: 'Mădălina Iuga: «Since the business of the Recipe the monks padlock the gate in the rock at night as well, and my handcart waits in the dark like a poor relation. The week before an election the Șapca sells tomatoes to everybody. I need the gate open by day.»',
    cast: ['iuga', 'pafnutie', 'chiril', 'nelu', 'gogonea', 'patlagel', 'borcan'],
    stages: {
      20: {
        log: 'The padlock key of the old tunnel hangs on Brother Chiril\'s belt, and he opens only what the Abbot allows. Brother Paftenie, the gardener, can lift it off the nail in the gatehouse while Chiril is at Vespers, after six — for a price only a gardener would ask: Doamna Iuga\'s tomato seeds of 1921, which nobody has ever been given. Gogonea keeps the tin. Nelu Ciocan, at the Ceaunari\'s fire, copies any key in an hour.',
        objectives: () => [
          { text: 'The tin of seeds of 1921 (Gogonea, with Doamna Iuga\'s leave)', done: has('seminte1921') || !!F().po_seeds },
          { text: 'The padlock key, from Brother Paftenie, after six', done: has('cheiaPoarta') || !!F().po_copied },
          { text: 'A copy, made by Nelu Ciocan', done: has('cheiaCopie') },
          { text: 'The key back on Chiril\'s nail (Brother Paftenie)', done: !!F().po_back },
        ],
        target: () => (!has('seminte1921') && !F().po_seeds ? npc('gogonea') : !has('cheiaPoarta') && !F().po_copied ? npc('pafnutie') : !has('cheiaCopie') ? npc('nelu') : npc('pafnutie')),
        auto: () => (has('cheiaCopie') && F().po_back ? 30 : 0),
      },
      30: {
        log: 'A copy of the key of the gate in the rock, still warm from Nelu\'s file. For the family — to Gogonea and Pătlăgel, and the handcart goes by daylight; or for yourself: the gate opens for whoever pays you a toll, crate by crate.',
        objectives: () => [{ text: 'Give the copy to Gogonea and Pătlăgel — or keep it, and charge them' }],
        target: () => npc('gogonea'),
      },
      40: {
        log: () => `The handcart goes through the gate in the rock by daylight ${F().poDay ? when(F().poDay) : 'tomorrow'}, from ten.`,
        objectives: () => [{ text: `Be at the gate in the rock behind the monastery ${F().poDay ? when(F().poDay) : 'tomorrow'} (ten to four)` }],
        target: () => pt(IUGA_TUNNEL.east.out.x, IUGA_TUNNEL.east.out.z),
        meet: { when: onDay('poDay', 10, 16), at: () => ({ x: IUGA_TUNNEL.east.out.x, z: IUGA_TUNNEL.east.out.z, r: 22 }), run: () => R().poartaScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { manastire: -10 }, corruption: 6, rep: { iuga: 10, gogonea: 5, patlagel: 5 }, lines: ['The gate in the rock, open by day, for the family'] } },
      B: { reward: { money: 80000, factions: { manastire: -5 }, corruption: 3, rep: { gogonea: -5, patlagel: -5 }, lines: ['A toll on the family\'s handcart, crate by crate', '+80,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The handcart of the plateau goes through the gate in the rock by daylight now, squeaking past the monastery during the Hours; Brother Chiril counts the crates instead of praying, and has started to enjoy it.',
      B: 'The family\'s handcart pays a toll at the gate in the rock, crate by crate, into your pocket; Gogonea pays it with exact change, and looks at you the way he looks at a tomato with a worm.',
      none: 'The gate in the rock is padlocked by day and by night; the handcart waits for Brother Paftenie, who waters his garden at strange hours.',
    },
  },

  // ================================================================ THE CEAUNARI
  cazanPrimariei: {
    title: 'The Primărie\'s Cauldron', kind: 'side', road: 'plm', chair: 'ceaunari',
    hint: 'Primarul Pătlăgeanu, at the Primărie',
    desc: 'Primarul Pătlăgeanu: «Free bulion for the whole commune, from the Primărie, in the Communal Cauldron of 1952. The Ceaunari say the cauldron cooks for the village, not for a party. It IS for the village. From the party.»',
    cast: ['primar', 'bula', 'iancu', 'aurel', 'fanel', 'turbo', 'nelu', 'mirela'],
    stages: {
      20: {
        log: 'The Ceaunari do what Moș Iancu says, and Moș Iancu lies awake over one thing: his grandson\'s forty-seven fines, and the black Dacia Agent-șef Bulă has promised to keep. If the fines were lost — Bulă loses things for the Mayor — Moș Iancu might tell Meșterul Aurel to lend the cauldron. And the cauldron is not lent without Fănel, who stirs, clockwise, for six hours.',
        objectives: () => [
          { text: 'Turbo\'s forty-seven fines, lost (Agent-șef Bulă, on the Mayor\'s word)', done: !!F().cz_fines },
          { text: 'Moș Iancu agrees', done: !!F().cz_iancu },
          { text: 'Meșterul Aurel lends the Communal Cauldron', done: !!F().cz_aurel },
          { text: 'Fănel will stir', done: !!F().cz_fanel },
        ],
        target: () => (!F().cz_word ? npc('primar') : !F().cz_fines ? npc('bula') : !F().cz_iancu ? npc('iancu') : !F().cz_aurel ? npc('aurel') : npc('fanel')),
        auto: () => (F().cz_fines && F().cz_iancu && F().cz_aurel && F().cz_fanel ? 30 : 0),
      },
      30: {
        log: 'The cauldron, the stirrer, the fire. The bulion comes from the Șapca. Who pays for it, the Mayor will say: the family, ladled under the PLM\'s banner — or you, who buy it from the Șapca at cost and invoice the Primărie at three times, with Doamna Mirela\'s stamp.',
        objectives: () => [{ text: 'Tell the Mayor the cauldron is ready' }],
        target: () => npc('primar'),
      },
      40: {
        log: () => `Free bulion, in the square, ${F().czDay ? when(F().czDay) : 'tomorrow'} at noon.`,
        objectives: () => [{ text: `Be in the square ${F().czDay ? when(F().czDay) : 'tomorrow'} at noon (twelve to three)` }],
        target: () => SQUARE,
        meet: { when: onDay('czDay', 12, 15), at: () => ({ x: 0, z: 4, r: 16 }), run: () => R().cazanScene(F().cz_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { factions: { ceaunari: -10 }, corruption: 5, rep: { primar: 10, turbo: 10 }, lines: ['Free bulion, from the Primărie, in the Ceaunari\'s cauldron', 'Turbo\'s forty-seven fines, lost'] } },
      B: { reward: { money: 120000, factions: { ceaunari: -5 }, corruption: 4, rep: { primar: -5, turbo: 10 }, lines: ['The Primărie\'s bulion, invoiced at three times', 'Turbo\'s forty-seven fines, lost', '+120,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The commune ate the Primărie\'s free bulion out of the Communal Cauldron of 1952, under a banner; the Ceaunari ladled it with their eyes on the ground, and Turbo\'s forty-seven fines were never found.',
      B: 'The Primărie paid three times the price for its free bulion, to you, with a stamp; the Ceaunari got their cauldron back unwashed, and Turbo his fines lost, and nobody got a thank-you.',
      none: 'The Communal Cauldron of 1952 cooked for the village that year, and for no party; Turbo still has forty-seven fines and Bulă still wants the Dacia.',
    },
  },

  // ================================================================ THE FASOLARI
  fasoleaRosie: {
    title: 'Red Beans', kind: 'side', road: 'plm', chair: 'fasolari',
    hint: 'Tinel, at his hot-dog stand by the Șapca',
    desc: 'Tinel, the Mayor\'s nephew: «The Șapca has a new product. Fasole roșie: beans, in bulion. In a jar. With the Fasolari\'s seal on the label, so the Bean votes for the tomato without knowing it.»',
    cast: ['tinel', 'pastaie', 'fasolica', 'iahnie', 'fasolar', 'bebe', 'hribu'],
    stages: {
      20: {
        log: 'The recipe of the Fasolari\'s iahnie is written down nowhere, but the youngest of them, Mitruț Păstaie, knows it, and wants to be famous. The seal of the Tower of the Bean lives under Fasolică\'s hat, and Fasolică\'s hat comes off at Nea Bebe\'s after the third țuică. Costică Iahnie weighs every bean that goes in or out of the tower, and will notice a kilo going to the Șapca — unless the kilo goes in his name.',
        objectives: () => [
          { text: 'The iahnie of the Fasolari (Mitruț Păstaie)', done: has('retetaIahnie') },
          { text: 'The seal of the Tower of the Bean (Fasolică, after three țuici at Nea Bebe\'s)', done: has('sigiliuFasole') },
          { text: 'A kilo of the tower\'s beans (Costică Iahnie)', done: !!F().fr_kilo },
        ],
        target: () => (!has('retetaIahnie') ? npc('pastaie') : !has('sigiliuFasole') ? (F().fr_tuici >= 3 ? npc('fasolica') : npc('bebe')) : npc('iahnie')),
        auto: () => (has('retetaIahnie') && has('sigiliuFasole') && F().fr_kilo ? 30 : 0),
      },
      30: {
        log: 'Recipe, seal and beans. Tinel prints the labels. For the family: the Șapca\'s jars, «FASOLE ROȘIE — CU BINECUVÂNTAREA TURNULUI FASOLEI». For yourself: you sell Tinel the recipe, keep the seal, and stamp your own jars for the market.',
        objectives: () => [{ text: 'Tell Tinel the recipe and the seal are in hand' }],
        target: () => npc('tinel'),
      },
      40: {
        log: 'The jars of red beans go on sale on Wednesday, the day of the fight in the square, when the whole Fasolari tower is in town with its bats.',
        objectives: () => [{ text: 'Be in the square on Wednesday afternoon (three to seven)' }],
        target: () => SQUARE,
        meet: { when: () => wd() === 2 && hour() >= 15 && hour() < 19, at: () => ({ x: 0, z: 4, r: 20 }), run: () => R().fasoleScene(F().fr_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { factions: { fasolari: -15 }, corruption: 6, rep: { tinel: 10, rodica: 5, fasolar: -10 }, lines: ['«Fasole Roșie», with the seal of the Tower of the Bean'] } },
      B: { reward: { money: 90000, factions: { fasolari: -10 }, corruption: 3, rep: { tinel: -5, fasolar: -10 }, lines: ['The Fasolari\'s seal on your own jars, for the market', '+90,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The Șapca sells «Fasole Roșie, with the blessing of the Tower of the Bean»; the Fasolari broke three bats on the shelf and paid for the shelf, and Mitruț Păstaie\'s face is on every label, smiling at nobody.',
      B: 'Your jars of beans with the seal of the Tower sold out at the market in a morning; the Fasolari found out on the Wednesday, and Fasolică has worn his hat nailed on since.',
      none: 'The Fasolari\'s iahnie is still written down nowhere, and their seal is still under Fasolică\'s hat.',
    },
  },

  // ================================================================ THE CIUPERCARI
  ciuperciSapca: {
    title: 'Mushrooms for the Șapca', kind: 'side', road: 'plm', chair: 'ciupercari',
    hint: 'Doamna Rodica, at the Șapca',
    desc: 'Doamna Rodica: «The Șapca sells everything except mushrooms. The Ciupercari know where every mushroom in Pădurea Mare comes up, and tell nobody. Children see everything, and tell everybody.»',
    cast: ['rodica', 'silviu', 'tinel', 'ionut', 'maricica', 'gigel', 'hribu', 'galbior', 'ghebe', 'zbarciog', 'gogonea', 'patlagel'],
    stages: {
      20: {
        log: 'On Thursdays the Ciupercari go picking. Three children who followed them — at a distance, the way children do — could mark the places on the ranger\'s map of the Ocolul Silvic: Pădurarul Silviu would lend it against a form, and Doamna Mirela has every form. A hot dog each, from Tinel, for the children: they do not work for money; they are too young for money.',
        objectives: () => [
          { text: 'The ranger\'s map of Pădurea Mare (Pădurarul Silviu — he will want a form)', done: has('hartaPadurii') },
          { text: `Hot dogs for the children (Tinel): ${count(KIDS, 'cs_hot_')}/3`, done: count(KIDS, 'cs_hot_') >= 3 },
          { text: `The places marked: Ionuț, Maricica, Gigel (${count(KIDS, 'cs_kid_')}/3)`, done: count(KIDS, 'cs_kid_') >= 3 },
        ],
        target: () => (!has('hartaPadurii') ? (F().cs_form ? npc('silviu') : npc('mirela')) : count(KIDS, 'cs_hot_') < 3 ? npc('tinel') : npc(KIDS.find((k) => !F()['cs_kid_' + k]) || 'rodica')),
        auto: () => (has('hartaPadurii') && count(KIDS, 'cs_kid_') >= 3 ? 30 : 0),
      },
      30: {
        log: 'The map of Pădurea Mare, with the places in three children\'s hands: a hrib drawn by Maricica, an X by Ionuț, and a thing by Gigel that may be a mushroom or an idea. For the family, to Doamna Rodica, and the Șapca\'s pickers go in tomorrow at dawn; or for yourself — Nea Hribu would pay a great deal for a map he could burn.',
        objectives: () => [{ text: 'The map to Doamna Rodica — or to Nea Hribu, for a price' }],
        target: () => npc('rodica'),
      },
      40: {
        log: () => `Gogonea and Pătlăgel go into Pădurea Mare for the Șapca with baskets, ${F().csDay ? when(F().csDay) : 'tomorrow'} at dawn.`,
        objectives: () => [{ text: `Be at the edge of the forest by the ranger's hut ${F().csDay ? when(F().csDay) : 'tomorrow'} morning (six to ten)` }],
        target: () => pt(-26, -139),
        meet: { when: onDay('csDay', 6, 10), at: () => ({ x: -26, z: -139, r: 24 }), run: () => R().mushroomScene() },
      },
    },
    outcomes: {
      A: { reward: { factions: { ciupercari: -15 }, corruption: 6, rep: { rodica: 10, hribu: -15 }, lines: ['The places of the Ciupercari, for the Șapca'] } },
      B: { reward: { money: 100000, factions: { ciupercari: 5 }, corruption: 3, rep: { rodica: -10, hribu: 5 }, lines: ['A map, sold to the man who burned it', '+100,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The Șapca sells mushrooms now, from the places that were on no map; the Ciupercari found the children\'s marks on a tree and have not spoken to a child since, which the children consider a victory.',
      B: 'Nea Hribu bought the children\'s map from you for a sum he will not say and burned it in the tower stove, slowly, one place at a time; the Șapca still sells no mushrooms.',
      none: 'The places of the Ciupercari are on no map, and the Șapca sells no mushrooms.',
    },
  },

  // ================================================================ THE BROTHERHOOD OF THE ONION
  carteaCepei: {
    title: 'The Book of the Onion', kind: 'side', road: 'plm', chair: 'cepari',
    hint: 'Mădălina Iuga, on the plateau',
    desc: 'Mădălina Iuga: «Since 1948 four old fools have met under a rug and written down what they saw. What they saw in 1947 was me. Bring me their book. I have a good stove.»',
    cast: ['iuga', 'ceapa', 'gica', 'veta', 'pantelimon', 'mirela', 'primar'],
    stages: {
      20: {
        log: 'The Brotherhood of the Onion: Dr. Ceapă, Nea Gică, Baba Veta, Moș Pantelimon. Somebody among them keeps the minutes of every Thursday since 1948. Ask them — carefully; brothers do not say who writes.',
        objectives: () => [
          { text: `Find out who keeps the book (asked: ${count(['ceapa', 'gica', 'veta'], 'cc_')}/2)`, done: count(['ceapa', 'gica', 'veta'], 'cc_') >= 2 },
        ],
        target: () => npc(['gica', 'veta', 'ceapa'].find((k) => !F()['cc_' + k]) || 'pantelimon'),
        auto: () => (count(['ceapa', 'gica', 'veta'], 'cc_') >= 2 ? 30 : 0),
      },
      30: {
        log: 'Moș Pantelimon writes things down: jars, Thursdays, everything. He would give a brother\'s book to nobody — except, perhaps, for the thing he has wanted since 2004: to be a director again, with a title and a stamp. Doamna Mirela draws up decisions; the Mayor signs them.',
        objectives: () => [
          { text: 'A decision naming Moș Pantelimon Director of the Căminul Cultural (Doamna Mirela, signed by the Mayor)', done: has('decizieDirector') || has('carteaCepei') },
          { text: 'The book, from Moș Pantelimon', done: has('carteaCepei') },
        ],
        target: () => (!has('decizieDirector') && !has('carteaCepei') ? (F().cc_drafted ? npc('primar') : npc('mirela')) : npc('pantelimon')),
        auto: () => (has('carteaCepei') ? 40 : 0),
      },
      40: {
        log: 'The minutes of the Brotherhood of the Onion, 1948 to last Thursday, in eleven school registers tied with string. For the family, into Mădălina Iuga\'s stove. Or for yourself: you have read it, and a book like this keeps a man safe from any family.',
        objectives: () => [{ text: 'Bring the book to Mădălina Iuga — or tell her you are keeping it' }],
        target: () => npc('iuga'),
      },
    },
    outcomes: {
      A: { reward: { factions: { cepari: -20 }, corruption: 8, rep: { iuga: 10, pantelimon: -10, veta: -10 }, lines: ['The Book of the Onion, in Mădălina Iuga\'s stove'] } },
      B: { reward: { factions: { cepari: -10 }, corruption: 3, rep: { iuga: -15 }, lines: ['The Book of the Onion, in your bag: insurance'] }, flags: { plmInsurance: true } },
    },
    epilogue: {
      A: 'The Book of the Onion burned in Mădălina Iuga\'s stove for a whole afternoon, register by register, and smelled of onion; the Brotherhood still meets on Thursdays and writes nothing down, and Moș Pantelimon has a stamp and nothing to stamp.',
      B: 'You kept the Book of the Onion, with the year 1947 in it: the family has smiled at you very carefully ever since, and Moș Pantelimon has a stamp and no brothers.',
      none: 'The Book of the Onion is still kept, in pencil, by a brother who writes everything down.',
    },
  },

  // ================================================================ THE MEȘTERI
  devizul: {
    title: 'The Estimate', kind: 'side', road: 'plm', chair: 'mesteri',
    hint: 'Primarul Pătlăgeanu, at the Primărie',
    desc: 'Primarul Pătlăgeanu: «The county is sending an auditor about the renovation of the cămin. Twenty-two years of renovation want a paper: an estimate, signed by real builders. "Works executed: eighty-seven per cent."»',
    cast: ['primar', 'mirela', 'cipcip', 'marsia', 'costel', 'ilie'],
    stages: {
      20: {
        log: 'Doamna Mirela types the estimate. Three Meșteri sign it: Cip-Cip signs anything that ends «next week»; Mărsia signs nothing that Cip-Cip signs — unless he gets his angle grinder back, which Cip-Cip will give only if Mărsia signs first; Costel signs for twenty thousand, cash, and was never there.',
        objectives: () => [
          { text: 'The estimate, typed (Doamna Mirela)', done: has('devizCamin') },
          { text: 'Cip-Cip signs', done: !!F().dv_cip },
          { text: 'Mărsia signs', done: !!F().dv_marsia },
          { text: 'Costel signs', done: !!F().dv_costel },
        ],
        target: () => (!has('devizCamin') ? npc('mirela') : !F().dv_cip ? npc('cipcip') : !F().dv_marsia ? npc('marsia') : npc('costel')),
        auto: () => (has('devizCamin') && F().dv_cip && F().dv_marsia && F().dv_costel ? 30 : 0),
      },
      30: {
        log: 'Three signatures under eighty-seven per cent of nothing. For the family, to the Mayor, for the auditor. For yourself: a line at the bottom, «consultant», with your name, and a fee the commune will pay without reading.',
        objectives: () => [{ text: 'Bring the signed estimate to the Mayor' }],
        target: () => npc('primar'),
      },
      40: {
        log: () => `The county\'s auditor comes to the cămin ${F().dvDay ? when(F().dvDay) : 'tomorrow'} at ten, on Nea Ilie\'s bus.`,
        objectives: () => [{ text: `Be at the cămin ${F().dvDay ? when(F().dvDay) : 'tomorrow'} morning (ten to two)` }],
        target: () => CAMIN_DOOR,
        meet: { when: onDay('dvDay', 10, 14), at: () => ({ x: CAMIN_DOOR.x, z: CAMIN_DOOR.z, r: 16 }), run: () => R().devizScene(F().dv_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { factions: { mesteri: -15 }, corruption: 6, rep: { primar: 10, cipcip: -5 }, lines: ['Eighty-seven per cent of nothing, signed by the Meșteri'] } },
      B: { reward: { money: 150000, factions: { mesteri: -10 }, corruption: 4, rep: { primar: -5 }, lines: ['A consultant\'s fee, for eighty-seven per cent of nothing', '+150,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The county\'s auditor found the cămin eighty-seven per cent renovated, by the signatures of three real builders, and went back on the afternoon bus; Cip-Cip has not said «next week» since, and Mărsia uses his angle grinder on nothing.',
      B: 'The auditor approved the estimate and the consultant\'s fee at the bottom of it, which was yours; the Meșteri signed their eighty-seven per cent for the family and saw your name under theirs.',
      none: 'The renovation of the cămin is still «works in progress», with no estimate, and nobody has come from the county.',
    },
  },

  // ================================================================ THE LIGA ANTI-ROȘIE
  legeaZacustii: {
    title: 'The Zacuscă Law', kind: 'side', road: 'plm', chair: 'liga',
    hint: 'Primarul Pătlăgeanu, at the Primărie',
    desc: 'Primarul Pătlăgeanu: «Hotărârea Consiliului Local nr. 1/2026: "the zacuscă of the commune of Borcanu contains tomatoes, according to tradition". The council votes on Saturday. The Liga Anti-Roșie will march. A Liga of one is not a march; it is a man.»',
    cast: ['primar', 'sofica', 'viorica', 'marin', 'mirela', 'lili', 'vanatoru', 'bula'],
    stages: {
      20: {
        log: 'The Liga is four people. Doamna Sofica marches on knees that need the dispensary at Sus, where Asistenta Viorica has a waiting list until spring; Nea Marin has waited for his pension file since 2011, and Doamna Mirela has it in a drawer; Lili already tells the Șapca everything — she only needs to be told it is time to bring the megaphone with her.',
        objectives: () => [
          { text: 'Doamna Sofica at the dispensary on Saturday morning (Asistenta Viorica)', done: !!F().lz_sofica },
          { text: 'Nea Marin\'s pension file, found on Saturday morning (Doamna Mirela)', done: !!F().lz_marin },
          { text: 'Lili brings the Liga\'s megaphone to the Șapca', done: !!F().lz_lili || !!F().liliExposed },
        ],
        target: () => (!F().lz_sofica ? (F().lz_sofAsked ? npc('viorica') : npc('sofica')) : !F().lz_marin ? (F().lz_marAsked ? npc('mirela') : npc('marin')) : npc('lili')),
        auto: () => (F().lz_sofica && F().lz_marin && (F().lz_lili || F().liliExposed) ? 30 : 0),
      },
      30: {
        log: 'Domnul Vânătoru is alone. The council votes on Saturday at ten, at the Primărie; the Liga marches at ten. Tell the Mayor — for the family, the law passes over a Liga of one; for yourself, you could sell the old man back his own megaphone first.',
        objectives: () => [{ text: 'Tell the Mayor the Liga is taken apart — or sell Domnul Vânătoru his megaphone' }],
        target: () => npc('primar'),
      },
      40: {
        log: 'Saturday at ten: the council votes in the Primărie; the Liga, in the square, marches.',
        objectives: () => [{ text: 'Be in the square on Saturday morning (a quarter to ten to eleven)' }],
        target: () => SQUARE,
        meet: { when: () => wd() === 5 && hour() >= 9.75 && hour() < 11, at: () => ({ x: 0, z: 4, r: 20 }), run: () => R().legeScene(F().lz_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { corruption: 6, rep: { primar: 10, vanatoru: -20 }, lines: ['The Zacuscă Law: «contains tomatoes, according to tradition»', 'The Liga Anti-Roșie, a Liga of one'] }, after: () => { if (G.fac?.liga() !== 'won') G.fac?.setLiga('lost'); } },
      B: { reward: { money: 50000, corruption: 3, rep: { vanatoru: -10 }, lines: ['The Liga\'s own megaphone, sold back to it', '+50,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'The Zacuscă Law passed on a Saturday morning while Domnul Vânătoru marched round the statue alone, in a circle, with no megaphone; Agent-șef Bulă took his placard «for the archive», and the Liga Anti-Roșie has not marched since.',
      B: 'The Zacuscă Law passed anyway; Domnul Vânătoru bought his own megaphone back from you with the Liga\'s dues of 1991, and shouts at the law every Saturday, alone, very loudly.',
      none: 'The council never voted on the Zacuscă Law; the Liga marches on Saturdays, in its circle.',
    },
  },

  // ================================================================ STRADA PRINCIPALĂ 7
  casaTinel: {
    title: 'Tinel\'s House', kind: 'side', road: 'plm', chair: 'p7',
    hint: 'Doamna Rodica, at the Șapca',
    desc: 'Doamna Rodica: «Permit no. 7 of 1998, Strada Principală 7: "beneficiary: —". A blank, dear, is a vacancy. My husband\'s nephew needs a house. Tinel cannot sell hot dogs from a stand for ever; a man needs a gate.»',
    cast: ['rodica', 'tinel', 'mirela', 'vasile', 'ilie', 'cipcip', 'primar'],
    stages: {
      20: {
        log: 'The permit is in the archive of the Primărie (Doamna Mirela keeps the copy of everything). Vasile has stood at the fence of number seven since 1998; he would have to sign that the house is «abandoned by the beneficiary» — and Vasile signs whatever is handed to him at the bus stop, in case it is from Torino. Nea Ilie would hand it to him off the bus. Cip-Cip would have to say, for the record, that the site is abandoned; he has said many things for the record.',
        objectives: () => [
          { text: 'Permit no. 7 of 1998 (Doamna Mirela)', done: has('autorizatie7') },
          { text: 'Vasile\'s signature: «abandoned by the beneficiary» (handed to him off the bus by Nea Ilie)', done: !!F().ct_vasile },
          { text: 'Cip-Cip\'s word, for the record, that the site is abandoned', done: !!F().ct_cip },
        ],
        target: () => (!has('autorizatie7') ? npc('mirela') : !F().ct_vasile ? (F().ct_ilie ? npc('vasile') : npc('ilie')) : npc('cipcip')),
        auto: () => (has('autorizatie7') && F().ct_vasile && F().ct_cip ? 30 : 0),
      },
      30: {
        log: 'The permit, the signature, the word. The blank after «beneficiary» takes any name the Mayor stamps: Pătlăgeanu Constantin, called Tinel — or yours.',
        objectives: () => [{ text: 'Fill in the blank at the Primărie — Tinel\'s name, or your own (the Mayor stamps)' }],
        target: () => npc('primar'),
      },
      40: {
        log: () => `${F().ct_way === 'B' ? 'Your name' : 'Tinel\'s name'} after «beneficiary». The keys change hands at number seven ${F().ctDay ? when(F().ctDay) : 'tomorrow'} morning.`,
        objectives: () => [{ text: `Be at Strada Principală 7 ${F().ctDay ? when(F().ctDay) : 'tomorrow'} morning (eight to twelve)` }],
        target: () => pt(CIP_SPOTS.brick.gate.x, CIP_SPOTS.brick.gate.z),
        meet: { when: onDay('ctDay', 8, 12), at: () => ({ x: CIP_SPOTS.brick.gate.x, z: CIP_SPOTS.brick.gate.z, r: 22 }), run: () => R().casaTinelScene(F().ct_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { corruption: 10, rep: { rodica: 10, tinel: 15, vasile: -30 }, lines: ['Strada Principală 7: «beneficiary: Pătlăgeanu Constantin»'] }, flags: { p7Tinel: true } },
      B: { reward: { corruption: 6, rep: { rodica: -15, vasile: -30 }, lines: ['Strada Principală 7: «beneficiary:» you'] }, flags: { p7Yours: true } },
    },
    epilogue: {
      A: 'Strada Principală 7 is Tinel\'s: «beneficiary: Pătlăgeanu Constantin», stamped. He sells hot dogs from the window. Vasile still stands at the fence every morning, on the other side of it now, and Marian has stopped coming in August.',
      B: 'Strada Principală 7 is yours, «beneficiary:» in your hand, stamped by a Mayor who did not read it; Vasile leans on your fence every morning, and you have not had the heart to ask him to stop.',
      none: 'Permit no. 7 of 1998 still says «beneficiary: —»; Marian still comes in August and says «nu e gata».',
    },
  },

  // ================================================================ DRUMUL COMBINATULUI 4
  casaBancii: {
    title: 'The Bank\'s House', kind: 'side', road: 'plm', chair: 'dc4',
    hint: 'Relu, of Bank-Cor',
    desc: 'Relu Pietricelu, of Bank-Cor: «Mioara, Valencia, 2003: six hundred thousand, sung in three voices; the collateral, the house at Drumul Combinatului 4. Twenty-three years without a payment. The bank would like the house. The family would like the bank to have it.»',
    cast: ['relu', 'feri', 'dorel', 'remus', 'mihai', 'paznic', 'mirela', 'costel'],
    stages: {
      20: {
        log: 'A foreclosure, Bank-Cor style: it must be sung, in the vault, by the choir; it must be notified — the Paznic signs any paper with a stamp on it, Doamna Mirela stamps; and the lock of number four must change — Feri changes locks, Costel makes keys.',
        objectives: () => [
          { text: 'The foreclosure, sung by Bank-Cor', done: !!F().cb_sung },
          { text: 'The notice, stamped (Doamna Mirela), signed by the Paznic', done: !!F().cb_paznic },
          { text: 'A new lock on number four (Feri, with Costel\'s key)', done: !!F().cb_lock },
        ],
        target: () => (!F().cb_sung ? npc('dorel') : !F().cb_paznic ? (F().cb_stamped ? npc('paznic') : npc('mirela')) : !F().cb_lock ? (F().cb_key ? npc('feri') : npc('costel')) : npc('relu')),
        auto: () => (F().cb_sung && F().cb_paznic && F().cb_lock ? 30 : 0),
      },
      30: {
        log: 'Sung, signed, locked. Relu has two papers: one for the bank — the house goes to Bank-Cor, which is to say to the family — and one for a private buyer, who takes the debt off the bank\'s hands for a hundred thousand and owns a house with a Paznic in it.',
        objectives: () => [{ text: 'Tell Relu who takes the house: the bank, or you (100,000 lei)' }],
        target: () => npc('relu'),
      },
      40: {
        log: () => `The house at Drumul Combinatului 4 changes hands ${F().cbDay ? when(F().cbDay) : 'tomorrow'} morning, with the choir.`,
        objectives: () => [{ text: `Be at Drumul Combinatului 4 ${F().cbDay ? when(F().cbDay) : 'tomorrow'} morning (nine to twelve)` }],
        target: () => pt(CIP_SPOTS.east.pillar.x, CIP_SPOTS.east.pillar.z),
        meet: { when: onDay('cbDay', 9, 12), at: () => ({ x: CIP_SPOTS.east.pillar.x, z: CIP_SPOTS.east.pillar.z, r: 22 }), run: () => R().casaBanciiScene(F().cb_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { corruption: 8, rep: { relu: 10, paznic: -30 }, lines: ['Drumul Combinatului 4, to Bank-Cor'] }, flags: { dc4Bank: true } },
      B: { reward: { corruption: 5, rep: { relu: 5, paznic: -20 }, lines: ['Drumul Combinatului 4, bought with its debt, by you'] }, flags: { dc4Yours: true } },
    },
    epilogue: {
      A: 'Drumul Combinatului 4 belongs to Bank-Cor; Feri sleeps there on Tuesdays, and the fifth pillar is still in spirit. Mioara heard in Valencia, and stopped sending money; the Paznic guards the Combinat, and nothing else.',
      B: 'Drumul Combinatului 4 is yours, bought with its debt for a hundred thousand: the Paznic pays you rent for the yard of his own wife\'s house, on time, and salutes you when he does.',
      none: 'Drumul Combinatului 4 is still Mioara\'s, collateral for a loan nobody sings about any more.',
    },
  },

  // ================================================================ THE CĂMIN CULTURAL
  banchetul: {
    title: 'The Banquet', kind: 'side', road: 'plm', chair: 'camin',
    hint: 'Mădălina Iuga, once the depot is settled',
    desc: 'Mădălina Iuga: «The cămin is ours again. A family shows the village what it has: on Saturday night, a banquet, in the cămin, for the people who matter, and the village outside the windows, looking in.»',
    cast: ['iuga', 'bebe', 'dorel', 'remus', 'mihai', 'gheri', 'lenuta', 'geta', 'nuya', 'ilarion', 'mirela', 'pantelimon'],
    stages: {
      20: {
        log: () => `What a banquet wants: Nea Bebe\'s kitchen (paid in advance), Bank-Cor to sing, Gheri\'s shawarma for the end of the night, the hall swept (Tanti Lenuța and Tanti Geta, for a fee), and Nuya somewhere else — the family does not like Csángó songs. And a cashier at the door, for the tickets: Moș Ilarion was the cashier of till number one in 1989, the only honest cashier the valley has; or you. Ready: ${banquetReady()}/5.`,
        objectives: () => [
          { text: `The banquet (${banquetReady()}/5): Nea Bebe, Bank-Cor, Gheri, the hall swept, Nuya kept away`, done: banquetReady() >= 5 },
          { text: 'A cashier at the door: Moș Ilarion — or yourself', done: !!F().bq_cashier },
        ],
        target: () => (!F().bq_bebe ? npc('bebe') : !F().bq_bankcor ? npc('dorel') : !F().bq_gheri ? npc('gheri') : !F().bq_sweep ? npc('lenuta') : !F().bq_nuya ? npc('nuya') : npc('ilarion')),
        auto: () => (banquetReady() >= 5 && F().bq_cashier ? 30 : 0),
      },
      30: {
        log: () => `Saturday night, at the cămin: the family at the long table, the village at the windows. ${F().bq_cashier === 'ilarion' ? 'Moș Ilarion at the door with a cash box, for the family.' : 'You at the door, with a cash box, for yourself.'}`,
        objectives: () => [{ text: 'Be at the cămin on Saturday night (eight to eleven)' }],
        target: () => CAMIN_DOOR,
        meet: { when: () => wd() === 5 && hour() >= 20 && hour() < 23, at: () => (G.cells.current?.id === 'camin' ? { cell: 'camin' } : { x: CAMIN_DOOR.x, z: CAMIN_DOOR.z, r: 18 }), run: () => R().banchetScene(F().bq_cashier === 'ilarion' ? 'A' : 'B') },
      },
    },
    outcomes: {
      A: { reward: { factions: { biserica: -2, ceaunari: -2, fasolari: -2, ciupercari: -2, cepari: -2, mesteri: -2 }, quietFactions: true, corruption: 6, rep: { iuga: 10, rodica: 10 }, lines: ['The family\'s banquet, in the cămin', 'The village at the windows'] }, flags: { caminBanquet: true } },
      B: { reward: { money: 140000, corruption: 4, rep: { iuga: -10 }, lines: ['The family\'s banquet, and the door money, yours', '+140,000 LEI VECHI'] }, flags: { caminBanquet: true } },
    },
    epilogue: {
      A: 'The family held its banquet in the cămin on a Saturday night, with Bank-Cor singing and the village at the windows; Moș Ilarion sold the tickets, gave the right change to every Pătlăgeanu, and went back to the forest without a word.',
      B: 'The family\'s banquet filled the cămin, and you sold the tickets at the door and kept the box; Mădălina Iuga ate nothing, and watched you count.',
      none: 'The cămin is the family\'s, and dark; the family eats at home.',
    },
  },

  // ================================================================ DOMNUL SANDU, ON THE CORRUPT ROAD
  ciorbaElectorala: {
    title: 'The Electoral Ciorbă', kind: 'side', road: 'plm', sandu: true,
    hint: 'Tinel, once Sandu\'s stand is open',
    desc: 'Tinel: «Free ciorbă, a bowl for everybody, with a sticker on the bowl: «CU SPRIJINUL PLM». Sandu hates us. Sandu has twelve metres of mud. The Primărie has a lorry of asphalt, in theory.»',
    cast: ['tinel', 'sandu', 'mirela', 'primar', 'leni'],
    stages: {
      20: {
        log: 'Domnul Sandu would cook for the devil for asphalt — on paper, stamped: «The Primărie paves the twelve metres in front of no. 31 before the first snow», typed by Doamna Mirela, signed by the Mayor. Tinel prints the stickers. Tanti Leni sells the paper bowls, and does not like what they are for.',
        objectives: () => [
          { text: 'The promise of asphalt, typed (Doamna Mirela) and signed (the Mayor)', done: has('promisiuneAsfalt') },
          { text: 'Paper bowls (Tanti Leni)', done: has('bolurihartie') },
          { text: 'The stickers (Tinel)', done: has('stickerePLM') },
        ],
        target: () => (!has('promisiuneAsfalt') ? (F().ce_typed ? npc('primar') : npc('mirela')) : !has('bolurihartie') ? npc('leni') : npc('tinel')),
        auto: () => (has('promisiuneAsfalt') && has('bolurihartie') && has('stickerePLM') ? 30 : 0),
      },
      30: {
        log: 'Sandu reads the promise twice and puts it in his breast pocket. Stickers on the bowls: the PLM\'s, for the family — or your own, and you sell the bowls on election day at half Sandu\'s price and keep the difference.',
        objectives: () => [{ text: 'Give Sandu the promise — and choose the stickers' }],
        target: () => npc('sandu'),
      },
      40: {
        log: () => `Sandu\'s ciorbă, in paper bowls, ${F().ceDay ? when(F().ceDay) : 'tomorrow'}, from nine.`,
        objectives: () => [{ text: `Be at Sandu's stand ${F().ceDay ? when(F().ceDay) : 'tomorrow'} (nine to two)` }],
        target: () => SANDU,
        meet: { when: onDay('ceDay', 9, 14), at: () => ({ x: SANDU.x, z: SANDU.z, r: 16 }), run: () => R().ciorbaElectoralaScene(F().ce_way === 'B' ? 'B' : 'A') },
      },
    },
    outcomes: {
      A: { reward: { corruption: 5, rep: { tinel: 10, sandu: -10 }, lines: ['Sandu\'s ciorbă, «CU SPRIJINUL PLM»'] }, flags: { ciorbaPlm: true } },
      B: { reward: { money: 70000, corruption: 3, rep: { tinel: -10, sandu: -5 }, lines: ['Sandu\'s ciorbă, with your sticker, at half price', '+70,000 LEI VECHI'] } },
    },
    epilogue: {
      A: 'On election day the whole commune ate Sandu\'s ciorbă out of paper bowls that said «CU SPRIJINUL PLM»; the twelve metres are still mud, and Sandu keeps the Primărie\'s promise in his breast pocket, for the next election.',
      B: 'On election day Sandu\'s ciorbă went out in bowls with your sticker, at half his price; Sandu was paid, and asked, every bowl, whose face that was.',
      none: null,
    },
  },
};
