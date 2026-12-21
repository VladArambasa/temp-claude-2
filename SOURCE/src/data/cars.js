// THE CARS OF THE VALLEY, AND THEIR KEYS (entities/car.js drives them). Every car parked in
// Borcanu runs, and every one of them needs its key; the keys are with their owners — in a
// wardrobe, in a dowry chest, in a safe, on the desk of the police post. On a Sunday morning the
// whole valley is at the Liturgy and leaves its houses open (data/houses.js), and a key is a key.
// Not here: Taxi Caxi (always somebody at the wheel), Turbo's (Turbo sleeps in it), the Rodac
// Trac (the line is Nea Ilie's), and the county's cars (their crews keep the keys).
//
// Plates (Romanian rules): county UR, two digits (never 00), three letters — no Q anywhere, not
// starting with I or O, no III or OOO, no names, nothing rude, nothing official. The Interior
// Ministry's cars are MAI and five digits.
const PI = Math.PI;

// at: where it stands at the start of a game (world coordinates, yaw: 0 = facing +z). A car with
// look 'rng' takes the colour (and the rust) the old yard prop would have had (world/village.js),
// so the valley's random numbers come out the same.
export const CARS = {
  galbena: {
    name: 'Dacia 1300, galbenă', plate: 'UR 74 GAL', color: 0xd8c040, colorDark: 0xb09a2e,
    at: { x: -5.3, z: 64.5, rot: 0.05 }, owner: 'floarea', key: 'cheieGalbena',
    keyWhere: 'Doamna Floarea keeps its key on her bufet, for when her son comes back from Spain.', fuel0: 2,
  },
  rosie: {
    name: 'Dacia 1310, roșie', plate: 'UR 40 GRD', color: 0x8a2a20, colorDark: 0x6a1e18,
    at: { x: 5.3, z: -30, rot: PI }, owner: 'mitica', key: 'cheieRosie',
    keyWhere: 'Nea Mitică keeps its key at home, with the case files of the fence.', fuel0: 5,
  },
  vasile: {
    name: 'Dacia 1300 a lui Vasile', plate: 'UR 11 VSL', look: 'rng',
    at: { x: 5.0, z: 112.5, rot: PI }, owner: 'vasile', key: 'cheieVasile',
    keyWhere: 'Its key is in Vasile\'s house, on the bufet, by the țuică.', fuel0: 4,
  },
  primar: {
    name: 'Mașina Primarului', plate: 'UR 01 PTL', color: 0x121214, colorDark: 0x08080a, glass: 0x101214,
    at: { x: 50.5, z: -2.8, rot: PI / 2 }, owner: 'primar', key: 'cheiePrimar', top: 24,
    keyWhere: 'Its key is in the Mayor\'s safe, at home — and the Mayor\'s house is always locked. Almost always.', fuel0: 35, tank: 45,
  },
  stan: {
    name: 'Dacia 1300 a familiei Stan', plate: 'UR 23 STN', look: 'rng',
    at: { x: 92, z: 9.9, rot: 1.452 }, owner: 'stan', key: 'cheieStan',
    keyWhere: 'Its key is in the Stans\' house, and their house is always locked. Almost always.', fuel0: 8,
  },
  relu: {
    name: 'Mașina neagră a lui Relu', plate: 'UR 13 RAU', color: 0x1a1a1a, colorDark: 0x0e0e0e, glass: 0x0c0c0e,
    at: { x: -258.8, z: -259.18, rot: 3.822 }, owner: 'relu', key: 'cheieRelu', top: 23,
    keyWhere: 'Relu and Feri keep its key in their house, in Borcanu de Sus, next to the ledger.', fuel0: 30, tank: 45,
  },
  // Marius Stoica's, driven home from Valencia in 2025 with everything they had in it (Bloc A1, Ap. 5)
  marius: {
    name: 'Mașina lui Marius (din Spania)', plate: '4417 KLV', plateStyle: 'plateES', color: 0x9aa4ae, colorDark: 0x7a848e,
    at: { x: 23.4, z: 11.2, rot: 0 }, owner: 'stoica', key: 'cheieMarius', top: 21,
    keyWhere: 'Its key is with the Stoicas, in Bloc A1, Ap. 5, on the shoe cabinet by the door — and on a Sunday morning the whole bloc is at the Liturgy.', fuel0: 12, tank: 45,
  },
  politie: {
    name: 'Mașina Poliției', plate: 'MAI 10871', police: true,
    at: { x: 40.4, z: -2.5, rot: PI / 2 }, owner: 'bula', key: 'cheiePolitie',
    keyWhere: 'Its key is on Agent-șef Bulă\'s desk, at the police post. Bulă is almost always at the desk.', fuel0: 20, tank: 40,
  },
};

// the keys (merged into ITEMS by items.js)
const KEY = (name, ro, desc, o = {}) => ({ name, ro, cat: 'misc', w: 0.02, v: 0, model: 'key', quest: true, desc, ...o });
export const CAR_ITEMS = {
  cheieDaciaCostel: KEY('Key of Costel\'s Dacia', 'Cheia Daciei lui Costel', 'Handed over by Costel the day she got an engine, with a rag tied to it «so you do not lose it». UR 03 CST.'),
  cheieGalbena: KEY('Key of the Yellow Dacia', 'Cheia Daciei Galbene', 'On a ring with a plastic Virgin Mary and a tag in her son\'s hand: «UR 74 GAL — DE PORNIT O DATĂ PE SĂPTĂMÂNĂ». It has not been started once a week.'),
  cheieRosie: KEY('Key of the Red Dacia', 'Cheia Daciei Roșii', 'Nea Mitică\'s. The fob is a little tape measure, stuck at forty centimetres. UR 40 GRD.'),
  cheieMarius: KEY('Key of Marius\'s Car', 'Cheia lui Marius', 'A key on a ring with a little orange football and a supermarket token from Valencia. 4417 KLV: the only foreign plate in the valley, which the valley has already forgiven.'),
  cheieVasile: KEY('Key of Vasile\'s Dacia', 'Cheia lui Vasile', 'From Vasile\'s bufet, next to the țuică. The key ring is a bottle opener; the bottle opener is worn.'),
  cheiePrimar: KEY('Key of the Mayor\'s Car', 'Cheia Primarului', 'A heavy key on a leather fob stamped with the arms of the commune and «UR 01 PTL». The number one is the Mayor\'s. It has always been the Mayor\'s.'),
  cheieStan: KEY('Key of the Stans\' Dacia', 'Cheia Familiei Stan', 'In a saucer in the bufet, with a button, two screws and a 1994 coin. UR 23 STN.'),
  cheieRelu: KEY('Key of Relu\'s Black Car', 'Cheia lui Relu', 'On a ring with a little brass knuckle-duster. UR 13 RAU. The tag says «RECUPERĂRI».'),
  cheiePolitie: KEY('Key of the Police Car', 'Cheia Poliției', 'On a ring with a cardboard tag: «MAI 10871 — NU SE ÎMPRUMUTĂ». Underlined.'),
};
