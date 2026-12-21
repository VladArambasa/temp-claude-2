// What the merchants of the valley sell, and what they will buy.
import { G } from '../game.js';
import { ITEMS } from './items.js';

export const SHOPS = {
  leni: {
    id: 'leni', name: 'Magazin Mixt', vendorName: 'Tanti Leni', cats: null, money: 4000000,
    stock: [
      ['bread', 6], ['zacusca', 4], ['jarEmpty', 12], ['pepperRed', 3], ['onion', 8], ['eggplant', 4], ['tomato', 6], ['oil', 3], ['salt', 4],
      ['seminte', 10], ['covrigi', 6], ['telemea', 2], ['sausage', 3], ['beer', 10], ['tuica', 2], ['cigarette', 9], ['spoon', 4], ['candle', 5],
      ['bag', 8], ['newspaper', 2], ['lighter', 2], ['slippers', 1], ['batic', 2], ['capFlat', 1],
      // from a crate of the Strategic Reserve that "fell off" a lorry in 1991
      ['borcanBalistic', 2],
      // under the counter since 2009: the bulbs of the street lamps (quests.js: lumini)
      ['becuriStradale', 1],
      // between the matches and the mousetraps: forty watts, printed 1998 (questsBloc.js: becul)
      ['becNou', 3],
    ],
    onSpoon() {
      G.ui.notify('Tanti Leni turns the spoon over. "This is my spoon." She buys it anyway. "Business is business."');
      G.achieve('spoon');
    },
  },
  // Doamna Floarea's garden, once you have brought her the peppers: the straightest vegetables in the valley
  floarea: {
    id: 'floarea', name: 'Grădina Doamnei Floarea', vendorName: 'Doamna Floarea', cats: ['food', 'ingredients', 'borcane'], money: 800000,
    stock: [['eggplant', 10], ['pepperRed', 8], ['pepperYellow', 8], ['onion', 8], ['garlic', 9], ['pepperHot', 4], ['oil', 4], ['salt', 3], ['jarEmpty', 10]],
  },
  // Domnul Sandu's ciorbă, at his gate (questsRoads.js: ciorbaLuiSandu)
  sandu: {
    id: 'sandu', name: 'Sandu\'s Ciorbă', vendorName: 'Domnul Sandu', cats: ['food'], money: 5000000,
    stock: [['ciorbaSandu', 12], ['bread', 6], ['pepperHot', 6]],
  },
  nuya: {
    id: 'nuya', name: 'Răcituri de la Nuya', vendorName: 'Nuya', cats: ['food', 'books'], money: 900000,
    stock: [['racituri', 12], ['racituriMare', 2], ['casetaNuya', 3]],
  },
  bebe: {
    id: 'bebe', name: 'Hanul Borcanul de Aur', vendorName: 'Nea Bebe', cats: ['food', 'borcane'], money: 2500000,
    stock: [['beer', 12], ['tuica', 4], ['palinca', 2], ['wine', 4], ['mici', 6], ['ciorba', 3], ['sarmale', 3], ['mamaliga', 3], ['zacuscaFloarea', 2], ['cozonac', 1]],
  },
  veta: {
    id: 'veta', name: 'Ouă și Sfaturi', vendorName: 'Baba Veta', cats: ['food', 'ingredients'], money: 400000,
    stock: [['egg', 12], ['telemea', 2], ['apple', 6], ['plum', 8], ['garlic', 4], ['zacuscaUsturoi', 2]],
  },
  viorica: {
    id: 'viorica', name: 'Dispensarul Uman', vendorName: 'Asistenta Viorica', cats: ['food', 'ingredients'], money: 600000,
    stock: [['algocalmin', 10], ['ceaiMusetel', 4], ['zacuscaCiuperci', 3], ['mushroom', 6], ['egg', 6], ['tuica', 1]],
  },
  pavel: {
    id: 'pavel', name: 'Mierea lui Moș Pavel', vendorName: 'Moș Pavel', cats: ['food', 'borcane'], money: 300000,
    stock: [['jarHoney', 4], ['palinca', 1], ['apple', 6], ['plum', 6], ['jarEmpty', 3]],
  },
  ceaunari: {
    id: 'ceaunari', name: 'Ceaunele Clanului', vendorName: 'Meșterul Aurel', cats: ['misc', 'weapons'], money: 6000000,
    stock: [
      ['ceaunFonta', 3], ['ceaunCupru', 2], ['ceaunInox', 2], ['ceaunArgint', 1], ['ceaunAur', 1],
      ['wheelDacia', 1], ['potEnamel', 2], ['pan', 2], ['bucket', 2], ['horseshoe', 3],
    ],
  },
  // the clans' stands in the square (open Wednesdays and Fridays, ten to one)
  fasoleStand: {
    id: 'fasoleStand', name: 'Zacuscă de Fasole', vendorName: 'Teofil Fasolescu', cats: ['food', 'borcane', 'ingredients'], money: 900000,
    stock: [['zacuscaBeans', 12], ['beans', 8], ['jarEmpty', 4]],
  },
  ciuperciStand: {
    id: 'ciuperciStand', name: 'Zacuscă de Ciuperci', vendorName: 'Nea Hribu', cats: ['food', 'borcane', 'ingredients'], money: 1400000,
    stock: [['zacuscaCiuperci', 8], ['mushroom', 8], ['jarEmpty', 4]],
  },
  // Ghereta lui Gheri
  gheri: {
    id: 'gheri', name: 'Ghereta lui Gheri', vendorName: 'Gheri', cats: ['food'], money: 5000000,
    stock: [['saorma', 30], ['zacuscaUsturoi', 6]],
  },
  // Mărsia's workshop in Borcanu de Sus: what he welds, bends and cuts for the night
  marsia: {
    id: 'marsia', name: 'Atelierul lui Mărsia', vendorName: 'Mărsia', cats: ['weapons', 'misc'], money: 1500000,
    stock: [['teavaPlumb', 4], ['baionetaKuK', 2], ['wrench', 1], ['electricalTape', 2], ['copperWire', 2]],
  },
  // the Șapca (world/sapca.js): everything is tomato
  sapca: {
    id: 'sapca', name: 'Șapca — Magazin de Franciză', vendorName: 'Doamna Rodica', cats: ['food', 'borcane', 'ingredients'], money: 9000000,
    stock: [
      ['bulion', 30], ['ketchup', 20], ['sucRosii', 15], ['prajituraBulion', 12], ['vinRosii', 12], ['zacuscaPatlageni', 8], ['gogonele', 6], ['supaRosii', 20],
      ['mustarBulion', 10], ['tomato', 30], ['sapcaHat', 5], ['cardSapca', 3], ['pliantSapca', 10],
    ],
  },
  // the hot dog stand by its door: Tinel, the Mayor's nephew, and a grill of goose sausages
  hotdog: {
    id: 'hotdog', name: 'Hot Dog Șapca', vendorName: 'Tinel', cats: ['food'], money: 1500000,
    stock: [['hotdogKetchup', 20], ['hotdogMustar', 20], ['mustarBulion', 6]],
  },
  // Benzinăria lui Petrișor (world/benzinarie.js): a battery, coffee from the machine, Lozul cel
  // Mare, and the things a petrol station sells to people with no car. (Petrol is not on the shelf:
  // it is at the pump, on Saturdays, after the queue: systems/petrolQueue.js.)
  petrisor: {
    id: 'petrisor', name: 'Benzinăria lui Petrișor', vendorName: 'Petrișor', cats: ['food', 'misc'], money: 2500000,
    stock: [['acumulator', 1], ['lozRazuit', 30], ['cafeaAutomat', 20], ['seminte', 12], ['covrigi', 8], ['beer', 12], ['cigarette', 10], ['lighter', 3], ['candle', 4]],
  },
  ileana: {
    id: 'ileana', name: 'Cartofi Adevărați', vendorName: 'Baba Ileana', cats: ['food', 'ingredients'], money: 400000,
    stock: [['potato', 20], ['cabbage', 4], ['onion', 10], ['garlic', 6], ['tomato', 5], ['pepperHot', 3]],
  },
};

// money out of a shop's till (Tanti Leni's tax on mixt, collected for the Mayor)
export function tillTake(id, n) {
  const def = SHOPS[id];
  if (!def) return;
  const st = G.shops[id] || (G.shops[id] = { stock: def.stock.map(([i, k]) => [i, k]), money: def.money ?? 3000000 });
  st.money = Math.max(0, st.money - n);
}

// Every morning the shops that sell food and vegetables fill their shelves again, up to what they
// had to begin with (the van comes, the garden grows, the plateau sends its crates). What was
// only ever there once (a box of street-lamp bulbs, a ballistic jar) does not come back.
const RESTOCK = new Set(['food', 'ingredients', 'borcane']);
export function restockShops() {
  for (const def of Object.values(SHOPS)) {
    const st = G.shops[def.id];
    if (!st) continue;
    for (const [id, n] of def.stock) {
      const d = ITEMS[id];
      if (!d || !(RESTOCK.has(d.cat) || d.restock) || d.quest) continue;     // restock: the scratch cards, the canisters
      const e = st.stock.find((x) => x[0] === id);
      if (!e) st.stock.push([id, n]);
      else if (e[1] < n) e[1] = n;
    }
    st.money = Math.max(st.money, def.money ?? 3000000);
  }
}
