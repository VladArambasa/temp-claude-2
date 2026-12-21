// BONUL PROFEȚIEI — the receipt of prophecy, the backbone of the story.
//
// In 1989 till number one of the Magazin Universal «Viitorul», in the city, printed a prophecy
// instead of a receipt; its cashier, Moș Ilarion, took off his apron and walked into the Great
// Forest to think about it, and is thinking still. Till number two of the same store was sold at
// the liquidation of 1991 to Nea Bebe, for the Hanul Borcanul de Aur, and it stands on his bar.
// The day the stirrer comes from the city, late, it prints the rest.
//
// The rest is long: eight parts («secții»), printed one at a time at Nea Bebe's till and paid
// there, line by line. Every line is a place of the valley or a thing that happens in it — every
// part of the map and every one of its curiosities, Mitică and Tache's fence included. Lines are
// paid by doing them, in any order, and whenever: a line done before it was printed is paid the
// moment it appears. Paying a part prints the next.
//
// What the receipt is FOR depends on the road (G.fac.side()):
//   'pnm'  the village's bill: the village votes for the man it has seen everywhere
//          (each part paid: votes in the village, a little goodwill with every faction);
//   'plm'  the family's account: Mădălina Iuga wants to know everything on it, and Doamna Rodica
//          pays by the part (lei, and corruption);
//   'bon'  the prophecy itself: you signed the receipt at Moș Ilarion's fire (the third road);
//          paid in full it opens the hatch marked NU, under the cellar of the inn;
//   none   a receipt: Nea Bebe gives you the change.
// The eighth part is the road's own: the honest road's Boiling and election, the corrupt road's
// favours and envelope, the prophecy's bus, road, peppers, onion and empty jar. No way out of
// Borcanu without the TOTAL (systems/story.js, systems/bon.js).
import { G } from '../game.js';
import { SONG_LENGTH } from '../audio/nuyaSong.js';
// the length of Nuya's hit, as the till prints it (m:ss)
const songTime = `${Math.floor(SONG_LENGTH / 60)}:${String(Math.round(SONG_LENGTH % 60)).padStart(2, '0')}`;

const F = () => G.flags;
const A = (id) => !!G.achievements?.[id];
const done = (q) => !!G.quests?.isDone(q);
const ok = (q) => !!G.quests?.isSucceeded(q);
const disc = (id) => !!G.discovered?.[id];
const read = (id) => !!G.inventory?.read?.has(id);
const npc = (id) => G.quests?.npcTarget(id);
const door = (cell) => G.quests?.doorTarget(cell);
const pt = (x, z) => ({ x, z });
export const side = () => G.fac?.side() || null;

// ---------------------------------------------------------------- the parts and their lines
// line: id, p (what the till prints), q (quantity and price, as printed), t (in plain words, for
// the journal), ok(), at() (the compass), night (a night it brings on: systems/night.js)
export const BON_SECTIONS = [
  {
    n: 1, ro: 'BORCANU DE JOS', en: 'Borcanu de Jos',
    lines: [
      { id: 'statuie', p: 'STATUIE', q: 'x1 ......... 0.00', t: 'Read the plaque of the only statue in the valley, in the square.', ok: () => A('statue'), at: () => pt(0, -1.6) },
      { id: 'gard', p: 'GARD', q: 'x1 ........ 40 CM', t: 'Settle the fence between Nea Mitică and Nea Tache — one way or the other.', ok: () => done('fence'), at: () => npc('mitica') },
      { id: 'borcane400', p: 'BORCANE IDENTICE', q: 'x400 ....... 0.00', t: 'Count the four hundred jars in the Archive of the Primărie.', ok: () => A('counted400'), at: () => door('primarie') },
      { id: 'borcane100', p: 'BORCANE GOALE', q: 'x100 ....... 0.00', t: 'Count Baba Maria\'s hundred empty jars, in her shed.', ok: () => A('counted100'), at: () => pt(-30.6, 80.5) },
      { id: 'manea', p: 'MANEA «NICĂIERI ÎN RIGMANI»', q: `x1 ........ ${songTime}`, t: 'Listen to Nuya\'s hit from the first note to the last. Voluntarily.', ok: () => A('rigmani'), at: () => npc('nuya') },
      { id: 'lingura', p: 'LINGURĂ', q: 'x1 ......... 1.00', t: 'Sell Tanti Leni one of her own spoons.', ok: () => A('spoon'), at: () => npc('leni') },
      { id: 'pivnita', p: 'PIVNIȚA DE SUB PIVNIȚĂ', q: 'x1 ........... NU', t: 'Behind the barrels in the back room of the inn there is a cellar, and under the cellar a hatch. Look at it.', ok: () => !!F().sawCellarBelow, at: () => door('tavern') },
      { id: 'tuica', p: 'ȚUICĂ', q: 'x?? ....... MULTĂ', t: 'Get properly drunk. The inn is the usual place.', ok: () => A('drunk'), at: () => door('tavern') },
      { id: 'sfaturi', p: 'SFATURI NECERUTE', q: 'x10 ...... GRATIS', t: 'Collect ten pieces of advice nobody asked for. The grandmothers give them away.', ok: () => A('advice10'), at: () => npc('maria') },
      { id: 'banca', p: 'BANCĂ', q: 'x1 ......... 0.00', t: 'Sleep on a bench, like a philosopher.', ok: () => A('bench'), at: () => pt(-9, 12) },
      // (1.2.0) Bloc A1: the Asociație meets every Tuesday at five, in front of the door (systems/bloc.js)
      { id: 'sedinta', p: 'ȘEDINȚĂ DE BLOC', q: 'x1 ....... 15 MIN', t: 'Attend the meeting of the Asociația de Proprietari of Bloc A1: Tuesday at five, in front of the door. Attendance compulsory.', ok: () => !!F().sedintaSeen || A('sedinta'), at: () => door('bloc') },
    ],
  },
  {
    n: 2, ro: 'ÎMPREJURIMI', en: 'Round the village',
    lines: [
      { id: 'morminte', p: 'ALEGĂTORI DECEDAȚI', q: 'x4 ......... 1990', t: 'Read the four gravestones of the voters who never miss an election, in the cemetery.', ok: () => [0, 1, 2, 3].every((i) => F()['graveRead_' + i] || F()['grave_' + i]), at: () => pt(62.4, -37.2) },
      { id: 'teza', p: 'TEZĂ', q: 'x1 ..... 10 SAU 1', t: 'Doamna Lăcrămioara\'s test at the school: every answer right, or every answer wrong.', ok: () => A('premiant') || A('repetent'), at: () => npc('profesoara') || door('school') },
      { id: 'arest', p: 'NOAPTE LA POLIȚIE', q: 'x1 ......... 0.00', t: 'Spend a while in the cell of the police post. Agent-șef Bulă will lock you in, if you ask him nicely.', ok: () => A('jailed'), at: () => npc('bula') },
      { id: 'generator', p: 'GENERATOR', q: 'x1 ...... 1 SEARĂ', t: 'Get the generator behind the Primărie going again: let there be light, eventually.', ok: () => done('generator'), at: () => npc('gica') },
      { id: 'felinare', p: 'BECURI STRADALE', q: 'x12 ........ 2009', t: 'Light the street lamps of Borcanu de Jos.', ok: () => done('lumini'), at: () => npc('primar') },
      { id: 'cheie', p: 'CHEIE DACIA', q: 'x1 ......... 0.00', t: 'Vasile\'s Dacia key opens nothing. Find out what it opens.', ok: () => ok('dacia'), at: () => (G.quests?.isActive('dacia') ? null : door('house_vasile')) },
      { id: 'sapca', p: 'ROȘII DE TOAMNĂ', q: 'x1000 ..... IEFTIN', t: 'Tanti Leni wants to know where the Șapca gets its tomatoes.', ok: () => done('sapca'), at: () => npc('leni') },
      { id: 'credit', p: 'CREDIT ARMONIOS', q: 'x1 ....... 3 VOCI', t: 'Borrow from Bank-Cor and hear the contract sung — then pay it back, on time or at your door, or see the bank go under.', ok: () => A('loanRepaid') || A('paidCollectors') || A('bankrupt') || A('arrested'), at: () => door('bank') },
      { id: 'liturghie', p: 'LITURGHIE', q: 'x1 .. DUMINICĂ 9:00', t: 'Be in the church on a Sunday morning, when the whole valley is there.', ok: () => A('liturgy'), at: () => door('church') },
      { id: 'geta', p: 'CAPAC DE AUR', q: 'x1 ......... 0.00', t: 'Tanti Geta has lost a jar with a golden lid.', ok: () => done('geta'), at: () => npc('geta') },
    ],
  },
  {
    n: 3, ro: 'SUDUL', en: 'The south',
    lines: [
      { id: 'rodac', p: 'BILET RODAC TRAC', q: 'x2 ... DUS-ÎNTORS', t: 'Ride the Rodac Trac up to Borcanu de Sus and back down again.', ok: () => A('rodacBoth'), at: () => pt(8, 152) },
      { id: 'loz', p: 'LOZ RĂZUIT', q: 'x1 ....... 10,000', t: 'Scratch a card from Petrișor\'s petrol station. The receipt does not care whether you win.', ok: () => (G.stats?.lozuri || 0) >= 1 || A('lozMare'), at: () => pt(-13, 161.5) },
      { id: 'roti', p: 'ROȚI DACIA 1300', q: 'x3 ......... 0.00', t: 'Costel\'s Dacia stands on bricks: find her three wheels.', ok: () => done('fourWheels'), at: () => npc('costel') },
      { id: 'motor', p: 'MOTOR U-650', q: 'x1 ... 1 CANISTRĂ', t: 'Then give her a heart, and drive her.', ok: () => A('drive'), at: () => npc('costel') },
      { id: 'poduri', p: 'PODURI', q: 'x2 .. 1 BUN, 1 ÎN REP.', t: 'Stand on the Good Bridge, and on the one under repair since 1996.', ok: () => disc('bridge') && disc('brokenbridge'), at: () => (disc('bridge') ? pt(-150, 200) : pt(0, 200)) },
      { id: 'masa', p: 'MASA DE PE DEAL', q: 'x1 ......... 0.00', t: 'Sit at the table on the hill west of the village, and look at the whole valley.', ok: () => !!F().viewSat, at: () => pt(-82, 98) },
      { id: 'gasca', p: 'GÂSCĂ', q: 'x1 .......... 15%', t: 'A goose of Borcanu: beat one — or get bitten by one that saw you coming.', ok: () => A('goose') || A('gooseBit'), at: () => pt(-44, 62) },
      { id: 'bicicleta', p: 'BICICLETĂ DE BABĂ', q: 'x1 ....... AMENDĂ', t: 'Ride off on somebody else\'s bicycle.', ok: () => A('bikeThief'), at: () => pt(-5.25, 84) },
      { id: 'pivnitaPar', p: 'PIVNIȚA CASEI PĂRĂSITE', q: 'x1 ......... 0.00', t: 'The abandoned house on the south road has a cellar. Go down into it.', ok: () => !!F().abandonedCellar, at: () => door('house_abandoned') },
    ],
  },
  {
    n: 4, ro: 'PĂDUREA', en: 'The forest',
    lines: [
      { id: 'formular', p: 'FORMULAR 14B', q: 'x1 ........ ART. 9', t: 'Get Form 14b completed. Possibly a first in the county.', ok: () => done('bureau'), at: () => (G.quests?.isActive('bureau') ? npc('silviu') : npc('primar')) },
      { id: 'semnal', p: 'SEMNAL', q: 'x1 .. ANTENA MARE', t: 'The Antena Mare on its hill has lost its amplifier. Put it back.', ok: () => done('antena'), at: () => pt(125.0, -109.4) },
      { id: 'flacara', p: 'FLACĂRA MOLDOVEI', q: 'x1 ..... 1 SUFLARE', t: 'Learn a breath from Moș Ilarion, and breathe it. Away from the monks.', ok: () => A('fireBreath'), at: () => npc('ilarion') },
      { id: 'autobuzPierdut', p: 'AUTOBUZ PIERDUT', q: 'x1 ......... 1994', t: 'The bus that never came back lies on the old road through the forest. Read what it left.', ok: () => read('busNote'), at: () => pt(170.8, -165.3) },
      { id: 'grota', p: 'GROTĂ', q: 'x1 . CASCADA ZEAMĂ', t: 'Find out what is behind the water of the Cascada Zeamă.', ok: () => A('waterfall'), at: () => pt(213.2, -266.2) },
      { id: 'lupi', p: 'LUPI', q: 'x3 .. DRUMUL VECHI', t: 'The three wolves of the old road.', ok: () => A('wolves'), at: () => pt(150, -204) },
      { id: 'ciuperca', p: 'CIUPERCĂ ROȘIE', q: 'x1 .......... 666', t: 'Eat a red-spotted mushroom from the Great Forest. Every grandmother told you not to.', ok: () => !!F().ateRedMushroom, at: () => pt(-20, -175) },
      { id: 'focul', p: 'FOC LA MIEZUL NOPȚII', q: 'x1 ........ 01:00', t: 'Somebody burns rubbish behind Nea Tache\'s fence at one in the morning. Catch him, or have it put out.', ok: () => done('nightFire') || !!F().trashDoused, at: () => npc('bula') },
    ],
  },
  {
    n: 5, ro: 'APUSUL', en: 'The west',
    lines: [
      { id: 'reteta', p: 'REȚETA ORIGINALĂ', q: 'x1 ....... SFÂNTĂ', t: 'The Recipe of the Order of the Sacred Borcan is missing. Find it, and hand it to somebody.', ok: () => ok('recipe') || done('reteta'), at: () => npc('borcan') },
      { id: 'clopot', p: 'CLOPOT', q: 'x1 ......... 1612', t: 'Ring the bell of the monastery.', ok: () => !!F().rangBell, at: () => pt(-222.3, -69) },
      { id: 'binecuvantare', p: 'BORCAN BINECUVÂNTAT', q: 'x1 ......... 0.00', t: 'Have a jar of zacuscă blessed by Father Borcan.', ok: () => !!(F().blessDay || F().blessHomeDay), at: () => npc('borcan') },
      { id: 'usa', p: 'UȘA DE PIATRĂ', q: 'x1 VÂNĂTĂ ARDEI CEAPĂ', t: 'In Peștera Cepei: open the stone door, and read what the skeleton beside it wrote.', ok: () => A('stoneDoor') && A('skeleton'), at: () => pt(-146, -279) },
      { id: 'gogu', p: 'ȘEFUL BANDEI', q: 'x1 ......... GOGU', t: 'Beat Gogu, the chief of the bandits of the cave.', ok: () => A('bandits'), at: () => pt(-146, -279) },
      { id: 'sus', p: 'PRIVELIȘTE: BORCANU DE SUS', q: 'x1 ........... NU', t: 'Look upon Borcanu de Sus from up close. Don\'t.', ok: () => A('sus'), at: () => pt(-182, -236) },
      { id: 'lenuta', p: 'BORCAN PENTRU SUS', q: 'x1 ....... 30 ANI', t: 'Take Tanti Lenuța\'s jar up to Borcanu de Sus, thirty years late.', ok: () => done('lenutaJar'), at: () => npc('lenuta') },
      { id: 'vanata', p: 'VÂNĂTA PERFECTĂ', q: 'x1 .......... ???', t: 'Somewhere in the wood below the provisional road there is an altar, and on it an eggplant.', ok: () => A('perfectEggplant'), at: () => pt(-236, -176) },
    ],
  },
  {
    n: 6, ro: 'ȚARA', en: 'The country',
    lines: [
      { id: 'bata', p: 'BÂTĂ', q: 'x1 FASOLE/CIUPERCĂ', t: 'The war of the beans and the mushrooms: take a side — or make them eat from one jar.', ok: () => A('zacuscarSide') || ok('unire') || ok('sabotajCiuperci') || ok('sabotajFasole'), at: () => npc('fasolar') },
      { id: 'erezie', p: 'ZACUSCĂ CU FASOLE', q: 'x1 ....... EREZIE', t: 'Eat zacuscă with beans in it. Heresy.', ok: () => A('heresy'), at: () => door('tower_fasole') },
      { id: 'aurica', p: 'CIOARĂ VORBITOARE', q: 'x1 ...... 300,000', t: 'Buy Aurica the crow from Moș Iancu, at the Ceaunari\'s fire.', ok: () => A('crow'), at: () => npc('iancu') },
      { id: 'ceaun', p: 'CEAUN DE AUR', q: 'x1 ....... PRIVIT', t: 'Admire the golden ceaun on the Ceaunari\'s stall. Buying it is optional, and dear.', ok: () => (F().goldCeaunLook || 0) >= 1 || A('ceaunGold'), at: () => pt(-135.6, 7.4) },
      { id: 'rege', p: 'REGELE DOVLEAC', q: 'x1 REZERVA STRAT.', t: 'Behind the quarry of the Combinat is the Strategic Reserve. Its king is a pumpkin.', ok: () => !!F().pumpkinKingDead || A('pumpkinKing'), at: () => npc('paznic') },
      { id: 'buton', p: 'BUTON ROȘU', q: 'x1 ... NU APĂSAȚI', t: 'In the hall of the Combinat there is a red button. It says not to.', ok: () => !!F().pressedRed, at: () => door('factory_hall') },
      { id: 'nas', p: 'ACELAȘI NAS', q: 'x2 CIP-CIP, MĂRSIA', t: 'Cip-Cip the builder and Mărsia the welder have the same nose. Find out why, and show them.', ok: () => done('mesteri'), at: () => npc('cipcip') },
      { id: 'duminica', p: 'UȘĂ DESCHISĂ', q: 'x1 ..... DUMINICĂ', t: 'On a Sunday morning, while the whole valley is at the Liturgy, walk into a house that is always locked.', ok: () => !!F().sundayHouse || A('sundayGuest'), at: () => door('house_tache') },
      { id: 'volan', p: 'CHEIE DE CONTACT', q: 'x1 ... MAȘINĂ STRĂINĂ', t: 'Every car in the valley runs — with its key. Find the key of somebody else\'s car, and drive it.', ok: () => !!F().carTaken || A('joyride'), at: () => npc('costel') },
    ],
  },
  {
    n: 7, ro: 'NOAPTEA', en: 'The night',
    lines: [
      { id: 'ambulanta', p: 'CONSULTAȚIE LA DOMICILIU', q: 'x1 .......... ROZ', t: 'The black ambulance comes for the stirrer, one night. Fight off the two in pink — or wake up in ice.', ok: () => !!F().blackBeaten || A('kidnapped'), night: 'black' },
      { id: 'alegatori', p: 'ALEGĂTORI ÎNVIAȚI', q: 'x4 ...... USTUROI', t: 'The dead of the PLM get up to vote, one night. Send them back with a jar of garlic zacuscă in your bag.', ok: () => A('garlicNight'), night: 'zombies', at: () => pt(72, -49) },
      { id: 'turbo', p: 'TURBO', q: 'x1 ...... 200 KM/H', t: 'Turbo\'s black Dacia, one night, at two hundred on the counter: jump out of the way three times — or be run over.', ok: () => A('turboDodge') || A('runOver'), night: 'turbo' },
      { id: 'betivi', p: 'BEȚIVI', q: 'x3 ULTIMA COMANDĂ', t: 'Closing time at the inn, one night: three drunkards with bottles. Fists will not do.', ok: () => A('drunksBeaten'), night: 'drunks' },
      { id: 'caini', p: 'CÂINI TURBAȚI', q: 'x3 ......... 0.00', t: 'Three rabid dogs, one night. Bring a weapon.', ok: () => A('dogsBeaten'), night: 'dogs' },
      { id: 'fratia', p: 'FRĂȚIA CEPEI', q: 'x1 ..... JOI 00:00', t: 'Under Dr. Ceapă\'s rug, on a Thursday at midnight: the Brotherhood of the Onion.', ok: () => done('cepari'), at: () => npc('ceapa') },
      { id: 'tunel', p: 'TUNELUL VECHI', q: 'x1 ........ 00:45', t: 'Behind the monastery a gate opens at a quarter to one, for a handcart. Go where the handcart goes.', ok: () => disc('platou'), at: () => pt(-269.5, -66.5) },
    ],
  },
];

// the eighth part: the road's own
export const BON_FINAL = {
  pnm: {
    ro: 'NOTA SATULUI', en: 'The village\'s bill', total: ['TOTAL:            PRIMAR', 'NUMERAR:          VOTURI', 'REST:             TUNELUL'],
    lines: [
      { id: 'legitimatie', p: 'LEGITIMAȚIA PNM NR. 0004', q: 'x1 ......... 0.00', t: 'Join the PNM: five signatures, and the list stamped at the Primărie.', ok: () => ok('todor') || side() === 'pnm', at: () => npc('claudiu') },
      { id: 'iuga', p: 'MĂDĂLINA IUGA', q: 'x1 ....... 105 ANI', t: 'Beat Mădălina Iuga on her balcony, with your own zacuscă.', ok: () => !!F().iugaDefeated, at: () => null },
      { id: 'statut', p: 'STATUTUL DIN 1931', q: 'x1 ......... 0.00', t: 'Bring the Statute of 1931 back into force.', ok: () => !!F().statut1931, at: () => npc('floarea') },
      { id: 'cazan', p: 'CAZANUL CEL MARE', q: 'x1 ........ 400 L', t: 'Stir the Great Boiling, whatever the jury says.', ok: () => done('boiling'), at: () => null },
      { id: 'alegeri', p: 'ALEGERI LOCALE', q: 'x1 COMUNA BORCANU', t: 'Win the election: mayor of the whole commune of Borcanu, Jos and Sus.', ok: () => !!F().electionWon, at: () => null },
      // 1.1.0: the jar gang and the cămin (data/questsRoads.js), the road's own way
      { id: 'camin', p: 'CĂMINUL CULTURAL', q: 'x1 ....... REDESCHIS', t: 'Settle the jar gang of the cămin: in front of the village, or among neighbours.', ok: () => ok('caminSatului'), at: () => (G.quests?.isActive('caminSatului') ? null : npc('pantelimon')) },
    ],
  },
  plm: {
    ro: 'CONTUL FAMILIEI', en: 'The family\'s account', total: ['TOTAL:            TRIMIS', 'NUMERAR:       CORUPȚIE', 'REST:      MAȘINA NEAGRĂ'],
    lines: [
      { id: 'inel', p: 'INEL ROȘU', q: 'x1 ....... SĂRUTAT', t: 'Kiss the red ring of Mădălina Iuga.', ok: () => ok('juramant'), at: () => null },
      { id: 'lazi', p: 'LĂZI VIN BULION KETCHUP', q: 'x3 ......... 0.00', t: 'Doamna Rodica\'s three deliveries.', ok: () => ok('livrare'), at: () => npc('rodica') },
      { id: 'ardei', p: 'ARDEI SPECIAL', q: 'x1 ......... 0.00', t: 'The special pepper, in Doamna Floarea\'s basket.', ok: () => ok('fierbere'), at: () => null },
      { id: 'urna', p: 'URNĂ PLINĂ', q: 'x1 ...... SAU 100', t: 'The PLM\'s ballot box in place of the real one — or corruption at a hundred.', ok: () => ok('urna') || (G.fac?.corruption() ?? 0) >= 100, at: () => null },
      { id: 'plic', p: 'PLIC, BORCAN', q: 'x1, x1 ..... 0.00', t: 'The Mayor\'s envelope and jar for the Prefect of Urlați.', ok: () => !!G.quests?.state.trimis, at: () => npc('primar') },
      // 1.1.0: the depot in the cellar of the cămin (data/questsRoads.js)
      { id: 'depozit', p: 'DEPOZIT BORCANE', q: 'x388 ....... PREDAT', t: 'The depot of the jar gang in the cellar of the cămin: for the family, or for the Mayor\'s photograph.', ok: () => ok('depozitul'), at: () => (G.quests?.isActive('depozitul') ? null : npc('pantelimon')) },
    ],
  },
  bon: {
    ro: 'PROFEȚIA', en: 'The prophecy', total: ['TOTAL:         ÎNTUNERIC', 'NUMERAR:         RĂBDARE', 'REST:            ZACUSCĂ'],
    lines: [
      { id: 'autobuz', p: '...WHEN THE BUS COMES ON TIME', q: 'x1 ......... 0.00', t: 'When the bus comes on time: Nea Ilie of the Rodac Trac has never been on time in his life.', ok: () => !!F().busCameOnTime, at: () => null },
      { id: 'drum', p: '...AND THE ROAD IS PAVED', q: 'x12 M ...... 0.00', t: 'And the road is paved: Domnul Sandu\'s twelve metres of mud, «AICI SE VA ASFALTA — 2009».', ok: () => !!F().roadPaved, at: () => null },
      { id: 'ardei3', p: '...AND THE THREE PEPPERS MEET IN THE GREAT POT', q: 'x3 ......... 0.00', t: 'And the three peppers meet in the great pot: the Great Boiling, stirred by the stirrer.', ok: () => done('boiling'), at: () => null },
      { id: 'ceapa', p: 'CEAPĂ (PLÂNGE)', q: 'x1 ......... 3.00', t: 'The onion weeps: three tears of the Great Onion, under Dr. Ceapă\'s tower.', ok: () => !!F().onionWept, at: () => null },
      { id: 'borcanGol', p: 'UN BORCAN GOL', q: 'x1 .......... ???', t: 'An empty jar. The price is not printed. Ask the man who prints the receipts.', ok: () => read('bookEmptyJar'), at: () => npc('bebe') },
      // 1.1.0: the change, given back (data/questsRoads.js)
      { id: 'rest', p: 'REST: BORCANE', q: 'x8 ........ ÎNAPOI', t: 'The change: the eight stolen jars in the cellar of the cămin, back where they were taken from.', ok: () => ok('restul'), at: () => (G.quests?.isActive('restul') ? null : npc('pantelimon')) },
    ],
  },
};
const UNDECIDED = { ro: 'CLIENT NEHOTĂRÂT', en: 'Undecided', total: [], lines: [] };

// ---------------------------------------------------------------- where it stands
// G.flags.bonSec: the part printed and being paid (1..8; 0 before the till has printed anything)
export const BON_STAGE = { 1: 40, 2: 45, 3: 50, 4: 55, 5: 60, 6: 65, 7: 70, 8: 90 };
export const bonSec = () => F().bonSec || 0;
export const bonTotal = () => !!F().bonTotal;
export function finalPart(s = side()) { return BON_FINAL[s] || UNDECIDED; }
export function sectionOf(n) { return n === 8 ? { n: 8, ...finalPart() } : BON_SECTIONS[n - 1]; }
export function linesOf(n) { return sectionOf(n)?.lines || []; }
const safe = (f) => { try { return !!f(); } catch (_) { return false; } };
export function lineOk(l) { return safe(l.ok); }
// the part in hand: everything on it done?
export function sectionDone(n = bonSec()) {
  if (n < 1) return false;
  if (n === 8 && !BON_FINAL[side()]) return false;
  const L = linesOf(n);
  return L.length > 0 && L.every(lineOk);
}
export function linesLeft(n = bonSec()) { return linesOf(n).filter((l) => !lineOk(l)); }
// every line on the receipt, printed or not (for the journal's count and for the walkthrough)
export function allLines() { const out = []; for (const s of BON_SECTIONS) out.push(...s.lines); return out; }
// the night lines not yet paid, in their order
export function nightsOwed() { return BON_SECTIONS[6].lines.filter((l) => l.night && !lineOk(l)).map((l) => l.night); }

// ---------------------------------------------------------------- what it is for (by road)
export const PURPOSE = {
  pnm: 'For the PNM, every line is a vote: the village votes for the man it has seen everywhere. Each part paid at Nea Bebe\'s till is worth votes in the village, and a little goodwill with every faction.',
  plm: 'For the family, every line is something Mădălina Iuga wants to have seen: everything on the hermit\'s receipt is hers to know. Doamna Rodica pays by the part — in lei, and in corruption.',
  bon: 'For you, who signed it, the receipt is the road itself. Paid in full, it opens the hatch marked NU under the cellar of the inn, and what is under it.',
  none: 'Every line is a place in this valley, or something that happens in it. Nea Bebe gives the change; the hermit says that paid in full, the receipt lets the stirrer go.',
};
export const purpose = () => PURPOSE[side() || 'none'] || PURPOSE.none;

// what a part is worth, paid (systems/bon.js applies it)
export function partReward(s = side()) {
  if (s === 'pnm') return { votes: 1, factions: 1, lines: ['The village has seen you: votes, in the village', '+1 with every faction'] };
  if (s === 'plm') return { money: 40000, corruption: 4, lines: ['Doamna Rodica\'s envelope: 40,000 LEI VECHI', '+4 Corruption'] };
  if (s === 'bon') return { money: 25000, items: [['zacusca', 1]], lines: ['REST: ZACUSCĂ — a jar, and 25,000 LEI VECHI'] };
  return { money: 10000, items: [['covrigi', 1]], lines: ['REST: a covrig and 10,000 LEI VECHI'] };
}

// ---------------------------------------------------------------- the receipt itself (the book)
const W = 32;
function row(name, q, mark) {
  // «PRODUS ........ PREȚ», wrapped to the width of a till roll, with the payment mark at the end
  const out = [];
  let words = name.split(' '), cur = '';
  for (const w of words) { if ((cur + ' ' + w).trim().length > W) { out.push(cur.trim()); cur = w; } else cur = (cur + ' ' + w).trim(); }
  if (cur) out.push(cur);
  out.push('   ' + q + (mark ? '  ' + mark : ''));
  return out.join('\n');
}
export function receiptText() {
  const sec = bonSec(), out = [];
  out.push('================================\nMAGAZIN UNIVERSAL «VIITORUL»\nCASA 1 (1989) + CASA 2 (AZI)\nCLIENT: DIN ORAȘ, ÎNTÂRZIAT\n================================');
  out.push('PROFEȚIE x1 ............. 0.00\n  ...when the bus comes on time\n  ...and the road is paved\n  ...and the three peppers meet\n  ...in the great pot\nTHE STIRRER WILL COME\n  FROM THE CITY, LATE ....... 0.00\nUN BORCAN GOL x1 .......... ???\nCEAPĂ (PLÂNGE) x1 ........ 3.00');
  if (!sec) { out.push('--------------------------------\n(CONTINUAREA LA CASA 2)'); return out; }
  for (let n = 1; n <= Math.min(sec, 8); n++) {
    const S = sectionOf(n), paid = n < sec || (n === 8 && bonTotal());
    if (n === 8 && !BON_FINAL[side()]) { out.push(`--------------------------------\nSECȚIA VIII · ${UNDECIDED.ro}\n(the till waits: join the PNM,\n kiss the red ring, or sign\n the hermit's receipt)`); continue; }
    const head = `--------------------------------\nSECȚIA ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][n]} · ${S.ro}${paid ? '\n*** ACHITAT ***' : ''}`;
    const rows = S.lines.map((l) => row(l.p, l.q, paid || lineOk(l) ? '✓' : ''));
    out.push(head + '\n' + rows.join('\n'));
  }
  if (bonTotal()) {
    const T = finalPart();
    out.push('--------------------------------\n' + (T.total || []).join('\n') + '\n--------------------------------\nVĂ MULȚUMIM! REVENIȚI!\n(NU ESTE BON FISCAL)');
  } else {
    const left = linesLeft(sec).length;
    out.push(`--------------------------------\nSUBTOTAL: SECȚIA ${['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'][sec]}\nDE PLATĂ: ${left ? left + (left === 1 ? ' RÂND' : ' RÂNDURI') : 'LA CASĂ'}`);
  }
  return out;
}
