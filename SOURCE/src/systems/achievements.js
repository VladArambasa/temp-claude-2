// Achievements ("Feats"). Mostly for doing silly things thoroughly.
import { G } from '../game.js';
import { events } from '../engine/events.js';

export const ACHIEVEMENTS = [
  { id: 'arrived', name: 'You\'re Late', desc: 'Arrive in Borcanu de Jos. Late.' },
  { id: 'firstJar', name: 'Borcănel', desc: 'Pick up your first jar.' },
  { id: 'jars25', name: 'Collector of Glass', desc: 'Collect 25 jars.' },
  { id: 'counted400', name: 'Inspector of Lids', desc: 'Count the 400 identical jars of the Primărie.' },
  { id: 'counted100', name: 'Count Them Twice', desc: 'Count Baba Maria\'s one hundred empty jars.' },
  { id: 'spoon', name: 'Spoon Economy', desc: 'Sell Tanti Leni one of her own spoons.' },
  { id: 'advice10', name: 'Unsolicited', desc: 'Receive 10 pieces of unsolicited advice.' },
  { id: 'advice40', name: 'Wisdom of the Babas', desc: 'Receive 40 pieces of unsolicited advice.' },
  { id: 'drunk', name: 'Țuică Tolerance', desc: 'Become thoroughly drunk.' },
  { id: 'heresy', name: 'Heretic', desc: 'Eat zacuscă with beans in it.', secret: true },
  { id: 'skeleton', name: 'Too Much Onion', desc: 'Read the last words of the skeleton in Peștera Cepei.', secret: true },
  { id: 'stoneDoor', name: 'The Vegetable Order', desc: 'Open the stone door in Peștera Cepei.' },
  { id: 'statue', name: 'Salvator al Recoltei', desc: 'Pay your respects to Ion Borcănescu.' },
  { id: 'generator', name: 'Let There Be Light', desc: 'Restore electricity to Borcanu de Jos.' },
  { id: 'fence', name: 'Forty Centimetres', desc: 'Settle the fence dispute.' },
  { id: 'fenceBoth', name: 'Fence Diplomat', desc: 'Settle the fence dispute so that both neighbours are happy.', secret: true },
  { id: 'recipe', name: 'Keeper of the Recipe', desc: 'Return the Original Recipe to the Order.' },
  { id: 'bureau', name: 'Article 9', desc: 'Complete Form 14b. Possibly a first in the county.' },
  { id: 'boiling', name: 'We Boil Again', desc: 'Complete the Great Boiling.' },
  { id: 'perfectEggplant', name: 'The Perfect Eggplant', desc: 'Find the perfect eggplant.', secret: true },
  { id: 'cellar', name: 'Nu.', desc: 'Find the hatch to the cellar below the cellar.', secret: true },
  { id: 'dacia', name: 'The Key That Opens Nothing', desc: 'Find out what the Dacia key opens.' },
  { id: 'thief', name: 'Five-Finger Discount', desc: 'Steal 10 things without being seen.' },
  { id: 'caught', name: 'The Whole Village Knows', desc: 'Get caught stealing.' },
  { id: 'reader', name: 'Literat', desc: 'Read 10 books.' },
  { id: 'rigmani', name: 'Nicăieri în Rigmani', desc: 'Listen to Nuya\'s hit from the first note to the last. Voluntarily.' },
  { id: 'garlicExpress', name: 'Usturoi Express', desc: 'Bring Nuya the garlic for his răcituri.' },
  { id: 'trikeBlock', name: 'Traffic Calming', desc: 'Stand in the way of a tricycle doing its lap of the square.', secret: true },
  { id: 'blessed', name: 'Blessed Jar', desc: 'Have a jar blessed by Father Borcan.' },
  { id: 'bench', name: 'Bench Philosopher', desc: 'Sleep on a bench.' },
  { id: 'firstKill', name: 'Self-Defence (Agricultural)', desc: 'Defeat an enemy.' },
  { id: 'mutant', name: 'Pest Control', desc: 'Defeat a mutant vegetable.' },
  { id: 'goose', name: 'Goose Survivor', desc: 'Defeat a goose. Few can say this.' },
  { id: 'gooseBit', name: 'Cincisprezece la Sută', desc: 'Get bitten by a goose that saw you coming. It happens to fifteen people in a hundred.', secret: true },
  { id: 'wolves', name: 'The Wolf and the Jar', desc: 'Defeat 3 wolves.' },
  { id: 'bandits', name: 'Jar Recovery Specialist', desc: 'Defeat the bandit chief of Peștera Cepei.' },
  { id: 'legend', name: 'The Sword of the Ancestral Pepper', desc: 'Obtain the legendary sword.' },
  { id: 'fireBreath', name: 'Moldavian Flame', desc: 'Breathe fire. Away from the monks.' },
  { id: 'sus', name: 'Don\'t.', desc: 'Look upon Borcanu de Sus from up close.', secret: true },
  { id: 'bus', name: 'The Bus Came', desc: 'See the bus arrive on time.', secret: true },
  { id: 'jailed', name: 'Plasă de Gard', desc: 'Spend some time in the cell of the police post of Borcanu de Jos.' },
  { id: 'premiant', name: 'Premiul I', desc: 'Answer all of Doamna Lăcrămioara\'s questions correctly.' },
  { id: 'repetent', name: 'Repetent', desc: 'Get every question of the school quiz wrong.', secret: true },
  { id: 'loanRepaid', name: 'Bun Platnic', desc: 'Repay a Bank-Cor loan on time. They sang about it.' },
  { id: 'paidCollectors', name: 'Plata la Domiciliu', desc: 'Pay Relu and Feri on the spot.', secret: true },
  { id: 'bankrupt', name: 'Criza Financiară', desc: 'Beat Relu Pietricelu and Feri Sămădăul. Bank-Cor will not recover.' },
  { id: 'lenuta', name: 'Coletărie', desc: 'Deliver Tanti Lenuța\'s jar to Borcanu de Sus, thirty years late.' },
  { id: 'rodac', name: 'Rodac Trac', desc: 'Ride the only bus there is to Borcanu de Sus.' },
  { id: 'rodacBoth', name: 'Return Ticket', desc: 'Ride the Rodac Trac up and down again.' },
  { id: 'busNap', name: 'Next Stop: Sleep', desc: 'Doze off on the Rodac Trac.', secret: true },
  { id: 'busBlock', name: 'This Is a Road, Not a Pavement', desc: 'Get honked at by the Rodac Trac.', secret: true },
  { id: 'taxiCaxi', name: 'Taxi Caxi', desc: 'Take the Părinte\'s taxi somewhere. Arrive.' },
  { id: 'liturgy', name: 'Duminica la Biserică', desc: 'Be in the church of Borcanu de Jos on a Sunday morning, when the whole valley is.' },
  { id: 'taxiPhone', name: '555-2222', desc: 'Telephone Taxi Caxi and have it come to wherever you are.' },
  { id: 'emergency', name: 'Linia Scurtă', desc: 'Telephone the police, the Salvarea, the firemen or the gendarmes, and have them actually come.' },
  { id: 'arrested', name: 'Rudele lui Bulă', desc: 'Have Relu and Feri taken away by the police from town. Agent-șef Bulă will write it down.' },
  { id: 'hospital', name: 'Patul Cinci', desc: 'Wake up in the hospital of Cucuieții din Deal, the capital of Urlați county, and come back on the bus.' },
  { id: 'protestBroken', name: 'Ordine Publică', desc: 'Call the gendarmes on the Liga Anti-Roșie.', secret: true },
  { id: 'firemen', name: 'Nimeni Nu Știe Nimic', desc: 'Have the firemen put out Nea Tache\'s fire, and tell Agent-șef Bulă nothing.', secret: true },
  { id: 'zac50', name: 'Master of Zacuscă', desc: 'Reach 50 in the Zacuscă skill.' },
  { id: 'rich', name: 'Millionaire (Old Lei)', desc: 'Own 1,000,000 LEI VECHI. Roughly the price of a sandwich.' },
  { id: 'explorer', name: 'Cartographer of Potholes', desc: 'Discover 12 locations.' },
  { id: 'waterfall', name: 'Behind the Water', desc: 'Find the grotto behind the waterfall.', secret: true },
  { id: 'pumpkinKing', name: 'Regicide (Vegetable)', desc: 'Defeat the Pumpkin King in the Strategic Reserve of the Combinat.' },
  { id: 'nightWatch', name: 'Stație, Recepție', desc: 'Catch the man who burns rubbish at night, in the act, and call it in.' },
  { id: 'fourWheels', name: 'Patru Roți', desc: 'Put Costel\'s Dacia back on four wheels.' },
  { id: 'papuc', name: 'Martorul Papucului', desc: 'Be there when Mărsia comes down from Borcanu de Sus to ask Cip-Cip about his angle grinder.' },
  { id: 'zacuscarSide', name: 'Bâta e a Mea', desc: 'Take a side in the war of the beans and the mushrooms.' },
  { id: 'turncoat', name: 'Fasolă, Ciupercă', desc: 'Change sides in the war of the beans and the mushrooms.' },
  { id: 'antiRosie', name: 'Jos Roșiile!', desc: 'March against tomatoes with the Liga Anti-Roșie, on a Saturday.' },
  { id: 'ceaunGold', name: 'Ceaunul de Aur', desc: 'Buy the golden ceaun from the Ceaunari.', secret: true },
  // the night (systems/night.js) and Aurica (entities/crow.js)
  { id: 'kidnapped', name: 'Consultație la Domiciliu', desc: 'Be taken away by the ambulanțieri in pink of the black ambulance. Wake up in ice.', secret: true },
  { id: 'runOver', name: 'Nu L-a Văzut', desc: 'Be run over by Turbo. He had his sunglasses on.', secret: true },
  { id: 'turboDodge', name: 'Torero', desc: 'Jump out of the way of Turbo\'s Dacia three times in one night.' },
  { id: 'garlicNight', name: 'Usturoi Electoral', desc: 'Drive the risen voters of the Partidul Liberal Muncitoresc back to the graveyard with a jar of garlic zacuscă.' },
  { id: 'drunksBeaten', name: 'Ultima Comandă', desc: 'Send three drunkards home in the middle of the night.' },
  { id: 'dogsBeaten', name: 'Hingher', desc: 'Survive the rabid dogs of the night, weapon in hand.' },
  { id: 'crow', name: 'Cioara Vorbitoare', desc: 'Buy Aurica the crow from Moș Iancu.' },
  { id: 'crowThief', name: 'Ciordeală Aeriană', desc: 'Have Aurica bring you ten shiny things.' },
  { id: 'claudiuV', name: 'V de la Victorie', desc: 'Find out what the V. in Claudiu V. Todor stands for.', secret: true },
  // the street lamps and the Antena Mare
  { id: 'streetLights', name: 'Să Fie Lumină', desc: 'Get the street lamps of Borcanu de Jos lit, for the second time since 2009.' },
  { id: 'antena', name: 'Ai Semnal', desc: 'Put the amplifier back in the Antena Mare: signal in the whole valley.' },
  // the story of the Pătlăgeni, Mădălina Iuga and the election
  { id: 'firstThrow', name: 'Borcan Balistic', desc: 'Throw a jar of your own zacuscă at something.' },
  { id: 'statute', name: 'Articolul Trei', desc: 'Bring the Statute of 1931 back into force: the elders of the guilds judge the Great Boiling again.' },
  { id: 'onion', name: 'Frate al Cepei', desc: 'Be initiated into the Brotherhood of the Onion, at midnight, on a Thursday.' },
  { id: 'sameNose', name: 'Același Nas', desc: 'Show Mărsia and Cip-Cip that they are father and son.' },
  { id: 'unire', name: 'Zacusca Unirii', desc: 'Cook Mama Tudora\'s zacuscă with the Grand Bean and the Grand Mushroom, at the Ceaunari\'s fire.' },
  { id: 'mole', name: 'Cârtița', desc: 'Find the mole of the Liga Anti-Roșie, with proof.' },
  { id: 'zero', name: 'Un Zero Mic', desc: 'Tell the parish where the money of the Cutia Milei went.', secret: true },
  { id: 'pnm', name: 'Legitimația 0004', desc: 'Join the Partidul Național Muncitoresc.' },
  { id: 'carryOn', name: 'Mai Departe', desc: 'Carry on the Captain\'s campaign.', secret: true },
  { id: 'army', name: 'Regele a Murit, Trăiască Regele', desc: 'Lead the Pumpkin King\'s court into battle, wearing his crown.' },
  { id: 'iuga', name: 'O Sută Cinci Ani', desc: 'Defeat Mădălina Iuga on her balcony, with your own zacuscă.' },
  { id: 'mayor', name: 'Primarul', desc: 'Win the election — mayor of the whole commune of Borcanu, Jos and Sus: the honest way out.' },
  { id: 'envoy', name: 'Trimisul', desc: 'Become so useful to the Mayor that he sends you to the Prefect: the other way out of Borcanu.', secret: true },
  // Benzinăria lui Petrișor, Costel's Dacia, the bicycles by the fences
  { id: 'drive', name: 'Pe Roțile Ei', desc: 'Drive Costel\'s Dacia 1300, with the U-650\'s engine in her.' },
  { id: 'bikeThief', name: 'Bicicleta Babei', desc: 'Ride off on somebody else\'s bicycle.', secret: true },
  { id: 'lozMare', name: 'Lozul cel Mare', desc: 'Scratch a winning card at Benzinăria lui Petrișor: two hundred thousand, or more.' },
  { id: 'caritas', name: 'Ca în \'92', desc: 'Bring down Roșiitas — Caritas with tomatoes — and get the village part of its money back.' },
  { id: 'agent', name: 'Agent de Vânzări', desc: 'Sell Roșiitas to four neighbours, on commission.', secret: true },
  // the receipt of prophecy, the third road, the night the story decides (systems/bon.js, systems/night.js)
  { id: 'bonPaid', name: 'Achitat', desc: 'Pay the receipt of prophecy in full: every part of the valley, every line.' },
  { id: 'client', name: 'Semnătura Clientului', desc: 'Sign Moș Ilarion\'s receipt: nobody\'s man, the receipt\'s.' },
  { id: 'stirrer', name: 'Amestecătorul de la Oraș', desc: 'Go down under the cellar of the inn with the receipt paid: the third way out of Borcanu.', secret: true },
  { id: 'blackBeaten', name: 'Externat pe Proprie Răspundere', desc: 'Beat off the ambulanțieri in pink of the black ambulance, the night they come for you by name.' },
  // the cars of the valley and the Sunday houses (entities/car.js, world/sundayHouses.js)
  { id: 'joyride', name: 'Cu Cheia în Contact', desc: 'Find the key of somebody else\'s car, and drive off in it.', secret: true },
  { id: 'sundayGuest', name: 'Duminica, Ușa Deschisă', desc: 'On a Sunday morning, while the valley is at the Liturgy, walk into a house that is always locked.' },
  { id: 'allCars', name: 'Parcul Auto', desc: 'Drive every car in the valley that has a key: all nine of them.', secret: true },
  { id: 'lostTwice', name: 'Încă Trei Ani', desc: 'Lose the election twice, the second time with the county watching: three more years in Borcanu.', secret: true },
  // ---- the roads of 1.1.0: Sandu's ciorbă, the jar gang, and the endings the chairs pick
  { id: 'ciorbaSandu', name: 'Primul Client', desc: 'Be the first customer of Sandu\'s Ciorbă.' },
  { id: 'jarLedger', name: 'Caietul cu Borcane', desc: 'Read Moș Pantelimon\'s book of the jars the village never gave back.' },
  { id: 'primarTuturor', name: 'Primarul Tuturor', desc: 'The honest way, with eight chairs or more at the village\'s table.', secret: true },
  { id: 'primarHartie', name: 'Primar de Hârtie', desc: 'The honest way, with almost nobody at the table.', secret: true },
  { id: 'mostenitor', name: 'Moștenitorul', desc: 'The other way, with eight favours or more done for the family: Mădălina Iuga\'s heir.', secret: true },
  { id: 'tapIspasitor', name: 'Țapul Ispășitor', desc: 'The other way, with almost nothing done for the family: the envelope was your own file.', secret: true },
  { id: 'restulVaii', name: 'Restul', desc: 'The third way, with eight gifts or more of the valley in the First Borcan.', secret: true },
  { id: 'intuneric', name: 'Întuneric', desc: 'The third way, with almost nothing given: the First Borcan stays empty.', secret: true },
  // ---- Bloc A1, Scara A (1.2.0): systems/bloc.js, data/questsBloc.js
  { id: 'scaraA', name: 'Scara A, Toată', desc: 'On Sunday mornings, while Bloc A1 is at the Liturgy, walk into all eight of its flats.' },
  { id: 'sedinta', name: 'Prezența Obligatorie', desc: 'Attend a meeting of the Asociația de Proprietari of Bloc A1: Tuesday at five, in front of the door.' },
  { id: 'interfon', name: 'Sunați Tare', desc: 'Make the intercom of Bloc A1 work again, for the first time since the eighth of March 1997.' },
  { id: 'bec2', name: 'Lumină la Etajul Doi', desc: 'Change the bulb of the second floor of Bloc A1, dark since 2011.' },
  { id: 'administrator', name: 'Administratorul', desc: 'Become the administrator of the Asociația de Proprietari of Bloc A1: the register, the keys, Tuesday at five.', secret: true },
];

export function initAchievements() {
  G.achievementsList = () => ACHIEVEMENTS;
  G.achieve = (id) => {
    if (G.achievements[id]) return false;
    const a = ACHIEVEMENTS.find((x) => x.id === id);
    if (!a) { console.warn('unknown achievement', id); return false; }
    G.achievements[id] = Date.now();
    G.ui?.questBanner('ACHIEVEMENT UNLOCKED', a.name.toUpperCase(), [a.desc]);
    events.emit('achievement', { id });
    return true;
  };
  const a = (id) => G.achieve(id);
  events.on('item:added', (e) => {
    if (e.def?.jar) {
      a('firstJar');
      if ((G.stats.jarsCollected || 0) >= 25) a('jars25');
    }
    if (e.id === 'eggplantPerfect') a('perfectEggplant');
    if (e.id === 'swordPepper') a('legend');
  });
  events.on('counted400', () => a('counted400'));
  events.on('counted100', () => a('counted100'));
  events.on('advice', () => { const n = G.stats.advice || 0; if (n >= 10) a('advice10'); if (n >= 40) a('advice40'); });
  events.on('heresy', () => a('heresy'));
  events.on('book:read', (e) => {
    if (e.book === 'skeletonNote') a('skeleton');
    const n = G.inventory.read.size;
    if (n >= 10) a('reader');
  });
  events.on('crime', () => a('caught'));
  events.on('item:taken', (e) => { if (e.stolen && (G.stats.crimesUnseen || 0) >= 10) a('thief'); });
  events.on('skill:up', (e) => { if (e.id === 'zacusca' && e.lvl >= 50) a('zac50'); });
  events.on('money:changed', (e) => { if (e.total >= 1000000) a('rich'); });
  // (Spoon Economy: Tanti Leni's own onSpoon, data/shops.js, when she buys her spoon back)
  events.on('discovered', () => { if (Object.keys(G.discovered).length >= 12) a('explorer'); });
  events.on('kill', (e) => {
    a('firstKill');
    if (e.kind === 'mutant') a('mutant');
    if (e.kind === 'goose') a('goose');
    if (e.kind === 'wolf' && (G.stats.wolves || 0) >= 3) a('wolves');
    if (e.boss === 'banditChief') a('bandits');
    if (e.boss === 'pumpkinKing') G.flags.pumpkinKingDead = true;
  });
  events.on('item:added', (e) => { if (e.id === 'ceaunAur') a('ceaunGold'); });
}
