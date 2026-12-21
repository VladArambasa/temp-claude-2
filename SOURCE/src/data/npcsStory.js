// The people of the story of the Pătlăgeni: Mădălina Iuga on her plateau, Doamna Rodica at the
// Șapca, Tinel at its hot dog stand, Gogonea and Pătlăgel with their handcart; and the extra hours
// the story adds to everybody else's timetable — the jury of the Great Boiling, the PNM's rally,
// the Brotherhood of the Onion on Thursday nights, the mole of the Liga at the Șapca.
import { G } from '../game.js';
import { ROCKER, BALCONY, CONAC } from '../world/plateau.js';
import { SAPCA_NIGHT, HOTDOG } from '../world/sapca.js';
import { TEMPLE_SPOTS, ONION, ritualNow } from '../world/onionTemple.js';
import { CAULDRON } from '../world/hooks.js';
import { CIP_SPOTS } from '../world/santier.js';
import { CEAUNARI } from '../world/layout.js';
import { BENZ_SPOTS, benzWorld } from '../world/benzinarie.js';
import { QUEUERS, queueNpc, queueSpot, arrivalSpot, CUST, PET_PUMP, PET_WAIT, LEAVE_PATH, satMorning, petrolNow, pumpBusy } from '../systems/petrolQueue.js';

const F = () => G.flags || {};
const day = () => G.clock?.day ?? 1;
const hour = () => G.clock?.hours ?? 12;
const wd = () => day() % 7;                         // day 1 is a Tuesday: Saturday is 5, Sunday 6

// ---------------------------------------------------------------- when
export const battleOn = () => !!F().battleOn;
export const iugaDown = () => !!F().iugaDefeated;
// the night deliveries to the Șapca: one to a quarter to three, while there is a Mădălina and a Șapca
export const deliveryNow = () => { const h = hour(); return h >= 1 && h < 2.75 && !iugaDown(); };
// the PNM's rally in the square: the evening after you joined, from a quarter to six
export const mitingNow = () => { const f = F(); return !!f.mitingDay && day() === f.mitingDay && hour() >= 17.75 && hour() < 19.25 && !f.todorDead && !f.mitingDone; };
// the body, where it fell, until the Salvarea takes it
export const todorBody = () => { const f = F(); return !!f.todorDiedAt && G.clock && G.clock.abs() - f.todorDiedAt < 1.2; };
// the jury of 1931 sits at its table while the village boils
export const juryOn = () => !!F().boilingGathered && !!F().statut1931;
// the debate, the evening before the election, by the statue
export const debateOn = () => { const f = F(); return !!f.electionDay && day() === f.electionDay - 1 && hour() >= 18.75 && hour() < 21.5 && !f.debateDone && !!G.quests?.isActive('dezbatere'); };
// the two Grand Zacuscari at the Ceaunari's fire, to cook Mama Tudora's zacuscă (not on a fighting day)
export const unireNight = () => G.quests?.stage('unire') === 30 && G.quests.isActive('unire') && hour() >= 20 && hour() < 23 && wd() !== 2 && wd() !== 4;
// the mole of the Liga reports at the Șapca on Saturday afternoon
export const liliAtSapca = () => wd() === 5 && hour() >= 14 && hour() < 16 && !F().liliExposed && !iugaDown();

// the rally: the Captain on the edge of the statue's island, the crowd on the cobbles facing him
export const RALLY = { todor: { x: 0, z: 5.55 }, crowd: [[-3.0, 9.4], [-1.1, 9.9], [1.0, 9.5], [3.0, 10.0], [-2.1, 11.4], [0.2, 11.7], [2.4, 11.6]], feri: { x: 4.7, z: 13.7 } };
export const RALLY_CROWD = ['gica', 'costel', 'mitica', 'tache', 'sofica', 'marin', 'pantelimon'];
// the jury table of the Great Boiling, south of the cauldron (the story draws it when the Boiling gathers)
export const JURY = { z: 10.4, x0: -14.6, dx: 1.15, table: { x: -11.15, z: 9.65 } };
const JURORS = ['haralambie', 'borcan', 'aurel', 'fasolar', 'hribu', 'ceapa', 'marsia'];
export const RODICA_BOILING = { x: CAULDRON.x - 2.9, z: CAULDRON.z - 3.3 };

const SKIN = [0xe2b496, 0xd8a688, 0xc89a7a, 0xe8c0a0, 0xd0a080];

// Petrișor's afternoon: on the road side of his pumps, arms folded, watching for cars that never
// come; round the end of the island to the kiosk side; and back (station-local → world)
const bw = (lx, lz) => benzWorld(lx, lz);
const PUMP_PATH = [
  [...bw(0, 4.9), 30, 'arms', Math.PI / 2],
  [...bw(3.4, 4.9), 0], [...bw(3.4, 2.1), 0],
  [...bw(0.4, 2.1), 18, 'stand', -Math.PI / 2],
  [...bw(3.4, 2.1), 0], [...bw(3.4, 4.9), 0],
];
// Friday evening, at closing time: Relu of Bank-Cor collects the week of Roșiitas, and drives west
export const reluFriday = () => { const f = F(); return wd() === 4 && hour() >= 20.4 && hour() < 21 && !f.rosClosed && !iugaDown() && !f.reluArrested && !f.collectorsOut; };

// ---------------------------------------------------------------- the new people
export const STORY_NPCS = [
  // Doamna Mădălina Iuga, born 1921, on her plateau. Small, very straight, in black with a red shawl,
  // two gold chains and a cane she does not need. By day in her rocking chair by the door of the
  // conac, watching the tunnel; after lunch, asleep; in the evening in her salon; at night in bed.
  {
    // (no Liturgy for her, nor for her two men, nor for Rodica's till: the plateau and the Șapca keep
    // their own Sundays, and a battle on a Sunday morning finds Iuga on her balcony)
    id: 'iuga', name: 'Doamna Mădălina Iuga', title: 'Born 1921 · Conacul Iuga', kind: 'baba', voice: 1.18, speed: 0.7, noSunday: true,
    look: { sex: 'f', scale: 0.86, skin: 0xe8ccb8, hair: 0xf2f2ec, hairStyle: 'bun', hat: 'scarf', scarfColor: 0x141012, wrinkles: true, brows: 'angry', glasses: true, top: { kind: 'coat', color: 0x16110f, color2: 0xa8201a }, legs: { kind: 'skirt', color: 0x120e0c }, shoes: 'shoes', shoeColor: 0x141414, body: 'thin', mouth: 'smile', chains: 2, prop: ['cane', 'jar'] },
    barks: ['A hundred and five years, and every one of them red.', 'The tunnel brings me everything. Even you.', 'Sit. Have a tomato. Everybody has a tomato, in the end.', 'Pătlăgeanu was a good boy. His grandson is a good boy. Good boys are very useful.'],
    barkEvery: 50,
    schedule: [
      // on the balcony, for the battle (systems/battle.js moves her and makes her throw)
      { cond: battleOn, cell: 'exterior', get x() { return BALCONY.x; }, get z() { return BALCONY.z; }, get y() { return BALCONY.y; }, yaw: CONAC.rot, pose: 'stand', prop: 'jar', now: true, quiet: true },
      // defeated: the monks took her in; she peels onions in the refectory, by day
      { cond: iugaDown, from: 8, to: 20, cell: 'monastery_refectory', x: 0.95, z: -3.2, face: 'W', pose: 'sit', prop: 'none' },
      { cond: iugaDown, cell: 'monastery_refectory', x: 0.95, z: -3.2, hidden: true },
      { from: 7, to: 14, cell: 'exterior', x: ROCKER.x, z: ROCKER.z, faceTo: ROCKER.faceTo, pose: 'sit', prop: 'none' },
      { from: 14, to: 16, cell: 'conac_iuga', x: 4.6, z: -3.0, face: 'N', pose: 'sleep', prop: 'none' },
      { from: 16, to: 20, cell: 'exterior', x: ROCKER.x, z: ROCKER.z, faceTo: ROCKER.faceTo, pose: 'sit', prop: 'none' },
      { from: 20, to: 22.5, cell: 'conac_iuga', x: -4.25, z: -1.0, face: 'E', pose: 'sit', prop: 'none' },
      { from: 22.5, to: 7, cell: 'conac_iuga', x: 4.6, z: -3.0, face: 'N', pose: 'sleep', prop: 'none' },
    ],
    noTurn: true, talkRange: 3.4,
  },
  // Doamna Rodica Pătlăgeanu, the Mayor's wife, manager of the Șapca: bleached hair, red lipstick,
  // a red apron with the cap on it, a laugh you can hear from the bank.
  {
    id: 'rodica', name: 'Doamna Rodica Pătlăgeanu', title: 'Gestionar, Șapca · Soția Primarului', kind: 'woman', voice: 1.22, noSunday: true,
    look: { sex: 'f', skin: SKIN[0], hair: 0xe8d47a, hairStyle: 'perm', brows: 'normal', cheeks: true, top: { kind: 'shirt', color: 0xc8261a }, legs: { kind: 'skirt', color: 0x1a1a1a }, apron: 0xf4efe2, shoes: 'shoes', shoeColor: 0xc8261a, body: 'fat', belly: true, mouth: 'smile', chains: 1, prop: ['none', 'clipboard', 'jar'] },
    barks: ['Bulion! Fresh bulion! From the plateau — I mean, from the factory.', 'Seventy-nine Golden Cauldrons. My husband\'s family. My recipe.', 'Have you tried the prăjitură cu bulion? Everybody has tried it. Some came back.', 'The Magazin Mixt? Is it still open? How sweet.'],
    barkEvery: 45,
    schedule: [
      { cond: () => !!F().boilingGathered, cell: 'exterior', x: RODICA_BOILING.x, z: RODICA_BOILING.z, faceTo: [CAULDRON.x, CAULDRON.z], pose: 'stand', prop: 'jar' },
      { cond: () => deliveryNow(), cell: 'exterior', x: SAPCA_NIGHT.rodica.x, z: SAPCA_NIGHT.rodica.z, faceTo: SAPCA_NIGHT.rodica.faceTo, pose: 'stand', prop: 'clipboard' },
      { from: 8, to: 20, cell: 'sapca', x: -3.6, z: 0.6, face: 'S', pose: 'stand', prop: 'none' },
      { from: 20, to: 8, cell: 'sapca', x: -3.6, z: 0.6, hidden: true },
    ],
  },
  // Tinel Pătlăgeanu, the Mayor's nephew, at the hot dog stand by the door of the Șapca
  {
    id: 'tinel', name: 'Tinel', title: 'Hot Dog Șapca · Nepotul Primarului', kind: 'man', voice: 1.18,
    look: { sex: 'm', scale: 0.96, skin: SKIN[3], hair: 0x3a2414, hairStyle: 'short', hat: 'capBack', hatColor: 0xc8261a, brows: 'normal', top: { kind: 'tracksuit', color: 0xc8261a, sleeves: 0xf4efe2 }, apron: 0xf4f0e6, legs: { kind: 'tracksuit', color: 0x1a1a1e }, shoes: 'shoes', shoeColor: 0xf0f0f0, body: 'thin', mouth: 'smile' },
    barks: ['Hot dog! Goose sausage, tomato roll! Ketchup or muștar cu bulion!', 'Half as strong again for twelve hours, boss. And no shawarma surprises.', 'Local goose. Very local. Do not ask Baba Maria.', 'My uncle is the Mayor. The sausage is not related.'],
    barkEvery: 40,
    schedule: [
      { from: 9, to: 19, cell: 'exterior', x: HOTDOG.vendor.x, z: HOTDOG.vendor.z, faceTo: HOTDOG.vendor.faceTo, pose: 'stand' },
      { from: 19, to: 9, cell: 'exterior', x: HOTDOG.vendor.x, z: HOTDOG.vendor.z, hidden: true },
    ],
    noTurn: true,
  },
  // Petrișor, of Benzinăria lui Petrișor: overalls in the blue of his station with yellow cuffs, a
  // cap, a moustache and a belly; behind his counter in the morning, on his bench at lunch, at the
  // pumps all afternoon, selling Roșiitas to whoever stops (systems/benzinarie.js)
  {
    id: 'petrisor', name: 'Petrișor', title: 'Benzinăria lui Petrișor · Agent Roșiitas', kind: 'man', voice: 1.04,
    look: { sex: 'm', skin: SKIN[2], hair: 0x2a2018, hairStyle: 'short', hat: 'cap', hatColor: 0x1e4a8a, moustache: 'big', moustacheColor: 0x2a2018, beard: 'stubble', beardColor: 0x3a3028, brows: 'normal', nose: 'big', cheeks: true, top: { kind: 'overalls', color: 0x1e4a8a, color2: 0x1e4a8a, sleeves: 0xf2c418 }, legs: { color: 0x1e4a8a }, shoes: 'rubber', body: 'fat', belly: true, mouth: 'smile', prop: ['none', 'fuelNozzle'] },
    barks: ['Petrol on Saturday! At ten! The queue starts at six!', 'Lozul cel Mare, ten thousand! Last week a man from Sus won fifty. He put it in Roșiitas.', 'Eight times, chief. Eight! Tomatoes do not fall, they ripen.', 'The last petrol station before the tunnel. Also the first after it. Also the only one.', 'Caritas? Caritas was with paper. We are with tomatoes.', 'No petrol today, chief. Saturday. It comes in the pipes.'],
    barkEvery: 45,
    schedule: [
      // Saturday (systems/petrolQueue.js): from a quarter to six by the pumps with the queue, arms
      // folded — «at ten!» — and from ten to three at the red pump, filling canisters
      { cond: satMorning, cell: 'exterior', x: PET_WAIT.x, z: PET_WAIT.z, face: 'N', pose: 'arms', prop: 'none', popR: 0 },
      { cond: petrolNow, cell: 'exterior', x: PET_PUMP.x, z: PET_PUMP.z, faceTo: [CUST.x, CUST.z], prop: 'none', popR: 0,
        path: [{ x: PET_PUMP.x, z: PET_PUMP.z, wait: 0.8, get pose() { return pumpBusy() ? 'fill' : 'arms'; }, yaw: Math.atan2(CUST.x - PET_PUMP.x, CUST.z - PET_PUMP.z) }] },
      { from: 7, to: 13, cell: 'benzinarie', x: BENZ_SPOTS.counter.x, z: BENZ_SPOTS.counter.z, face: 'S', pose: 'stand', prop: 'none' },
      { from: 13, to: 14, cell: 'exterior', x: BENZ_SPOTS.bench.x, z: BENZ_SPOTS.bench.z, face: 'E', pose: 'sitEat', popR: 0 },
      { from: 14, to: 21, cell: 'exterior', x: PUMP_PATH[0][0], z: PUMP_PATH[0][1], path: PUMP_PATH, pose: 'arms', popR: 0 },
      { from: 21, to: 7, cell: 'benzinarie', x: BENZ_SPOTS.counter.x, z: BENZ_SPOTS.counter.z, hidden: true },
    ],
    talkRange: 3.2,
  },
  // Gogonea and Pătlăgel: by day in the fields of the plateau, at night with the handcart at the
  // back door of the Șapca
  ...[
    ['gogonea', 'Gogonea', 0.82, { sex: 'm', scale: 1.06, skin: SKIN[2], hair: 0x2a1a10, hairStyle: 'short', hat: 'wool', hatColor: 0x6a1a14, moustache: 'big', beard: 'stubble', beardColor: 0x2a1a10, brows: 'heavy', nose: 'big', top: { kind: 'overalls', color: 0x4a5a3a, color2: 0x4a5a3a, sleeves: 0x8a5a3a }, legs: { color: 0x3a4a2a }, shoes: 'rubber', body: 'fat', mouth: 'frown', prop: ['none', 'hoe'] },
      [[-356.2, -45.2, 9, 'hoe', 0], [-356.2, -39.2, 9, 'hoe', Math.PI]], [65.4, 40.9]],
    ['patlagel', 'Pătlăgel', 1.08, { sex: 'm', scale: 0.92, skin: SKIN[1], hair: 0x6a3a1a, hairStyle: 'wild', hat: 'cap', hatColor: 0xc8261a, moustache: 'thin', beard: 'stubble', beardColor: 0x6a3a1a, top: { kind: 'shirt', color: 0xd8c8a8, sleeves: 0xd8c8a8 }, vest: 0x3a2a1a, legs: { color: 0x2a2a30 }, shoes: 'rubber', body: 'thin', mouth: 'smile', prop: 'none' },
      [[-333.0, -74.6, 7, 'work', Math.PI], [-329.6, -74.6, 7, 'work', Math.PI]], [66.5, 42.3]],
  ].map(([id, name, voice, look, field, yard]) => ({
    id, name, title: 'Muncitor, Platoul Iugăi', kind: 'man', voice, dialogue: 'muncitor', noSunday: true,
    look,
    barks: id === 'gogonea' ? ['Tomatoes. Tomatoes. Tomatoes. Then sleep. Then tomatoes.', 'The handcart has one wheel that squeaks. It is my wheel.'] : ['We carry at night. The tomatoes do not like the sun on the road.', 'Pătlăgel. Like the vegetable, but small. Like me.'],
    barkEvery: 60,
    schedule: [
      { cond: battleOn, cell: 'exterior', x: -341, z: -96, hidden: true },
      { cond: () => deliveryNow(), cell: 'exterior', x: 63.4, z: 49.3, pose: 'stand', prop: 'none', path: [[63.6, 47.0, 0.05], [yard[0], yard[1], 9999, 'work', Math.PI / 2]], popR: 6 },
      { from: 8, to: 18, cell: 'exterior', x: field[0][0], z: field[0][1], path: field, popR: 10 },
      { from: 18, to: 8, cell: 'exterior', x: -341, z: -96, hidden: true },
    ],
    noTurn: true,
  })),
];

// ---------------------------------------------------------------- the extra hours of everybody else
// Slots put in front of a villager's own timetable (the first whose cond holds wins).
export function storySlots(id) {
  const out = [];
  // the Captain: his rally, his body, and nothing after
  if (id === 'claudiu') {
    out.push({ cond: () => todorBody(), cell: 'exterior', x: RALLY.todor.x, z: RALLY.todor.z + 0.9, yaw: 0.3, pose: 'dead', quiet: true, now: true });
    out.push({ cond: () => !!F().todorDead, cell: 'pnm', x: 0, z: -2.66, hidden: true });
    out.push({ cond: mitingNow, cell: 'exterior', x: RALLY.todor.x, z: RALLY.todor.z, faceTo: [0, 14], pose: 'megaphone', prop: 'none', popR: 0, quiet: true });
  }
  if (id === 'feri') {
    out.push({ cond: () => !!F().feriJailed, cell: 'exterior', x: -240, z: -260, hidden: true });
    out.push({ cond: mitingNow, cell: 'exterior', x: RALLY.feri.x, z: RALLY.feri.z, faceTo: [RALLY.todor.x, RALLY.todor.z], pose: 'arms', popR: 0, quiet: true });
  }
  const k = RALLY_CROWD.indexOf(id);
  if (k >= 0) out.push({ cond: mitingNow, cell: 'exterior', x: RALLY.crowd[k][0], z: RALLY.crowd[k][1], faceTo: [RALLY.todor.x, RALLY.todor.z], pose: k % 3 === 0 ? 'arms' : 'stand', popR: 0 });
  // the debate: the teacher with her microphone, the Mayor beside her, the same crowd
  if (id === 'profesoara') out.push({ cond: debateOn, cell: 'exterior', x: RALLY.todor.x + 0.9, z: RALLY.todor.z, faceTo: [0, 14], pose: 'megaphone', prop: 'none', popR: 0, quiet: true });
  if (id === 'primar') out.push({ cond: debateOn, cell: 'exterior', x: RALLY.todor.x - 1.4, z: RALLY.todor.z + 0.3, faceTo: [0, 14], pose: 'arms', popR: 0, quiet: true });
  if (k >= 0) out.push({ cond: debateOn, cell: 'exterior', x: RALLY.crowd[k][0], z: RALLY.crowd[k][1], faceTo: [RALLY.todor.x, RALLY.todor.z], pose: 'stand', popR: 0 });
  // Mama Tudora's zacuscă: a bean and a mushroom on either side of the Ceaunari's fire
  if (id === 'fasolar') out.push({ cond: unireNight, cell: 'exterior', x: CEAUNARI.x + 2.5, z: CEAUNARI.z + 0.9, faceTo: [CEAUNARI.x, CEAUNARI.z], pose: 'arms', prop: 'none', popR: 0 });
  if (id === 'hribu') out.push({ cond: unireNight, cell: 'exterior', x: CEAUNARI.x + 2.0, z: CEAUNARI.z + 2.6, faceTo: [CEAUNARI.x, CEAUNARI.z], pose: 'arms', prop: 'none', popR: 0 });
  // the Brotherhood of the Onion, Thursday at midnight, round the Great Onion, with candles
  if (TEMPLE_SPOTS[id]) {
    const [x, z] = TEMPLE_SPOTS[id];
    out.push({ cond: () => ritualNow() && !F().boilingGathered, cell: 'onion_temple', x, z, faceTo: [ONION.x, ONION.z], pose: id === 'ceapa' ? 'bless' : 'pray', prop: 'candle', now: true });
  }
  // the jury of the Great Boiling (the Statute of 1931): seven elders in a row behind their table
  const j = JURORS.indexOf(id);
  if (j >= 0 || id === 'maria') {
    const seat = id === 'maria' ? 0 : j;
    const may = id === 'maria' ? () => juryOn() && !!F().priestExposed : id === 'haralambie' ? () => juryOn() && !F().priestExposed : juryOn;
    out.push({ cond: may, cell: 'exterior', x: JURY.x0 + seat * JURY.dx, z: JURY.z, faceTo: [JURY.x0 + seat * JURY.dx, CAULDRON.z], pose: 'stand', prop: 'none', now: true });
  }
  // Lili, the mole of the Liga: at the Șapca on Saturday afternoons; once found out, behind its till
  if (id === 'lili') {
    out.push({ cond: () => !!F().liliExposed && hour() >= 8 && hour() < 20, cell: 'sapca', x: -1.3, z: 2.9, face: 'S', pose: 'stand', prop: 'none' });
    out.push({ cond: liliAtSapca, cell: 'sapca', x: -2.5, z: 2.1, face: 'W', pose: 'stand', prop: 'none' });
  }
  // Relu at the pumps on a Friday evening, for the week's envelope of Roșiitas
  if (id === 'relu') { const [x, z] = benzWorld(-1.3, 5.8); const [fx, fz] = benzWorld(0, 4.9); out.push({ cond: reluFriday, cell: 'exterior', x, z, faceTo: [fx, fz], pose: 'stand', prop: 'clipboard', popR: 0 }); }
  // Saturday at Petrișor's: in the queue for petrol from early morning, a canister in hand; at the
  // pump for half an hour; then home up the road (systems/petrolQueue.js works out who is where)
  const qd = QUEUERS.find((q) => q[0] === id);
  if (qd) {
    const pt = { get x() { return queueSpot(id).x; }, get z() { return queueSpot(id).z; }, get yaw() { return queueSpot(id).yaw; }, wait: 0.7, get pose() { return queueNpc(id) === 'serve' ? 'stand' : qd[2]; } };
    out.push({ cond: () => queueNpc(id) === 'leave', cell: 'exterior', fromHere: true, x: CUST.x, z: CUST.z, prop: 'canister', path: LEAVE_PATH, popR: 0 });
    out.push({ cond: () => { const st = queueNpc(id); return st === 'wait' || st === 'serve'; }, cell: 'exterior', get x() { return arrivalSpot(id).x; }, get z() { return arrivalSpot(id).z; }, get yaw() { return queueSpot(id).yaw; }, path: [pt], prop: 'canister', popR: 0 });
  }
  // Agent-șef Bulă at the door of the polling station on election day
  if (id === 'bula') out.push({ cond: () => !!F().electionDay && day() === F().electionDay && hour() >= 7 && hour() < 20, cell: 'primarie', x: 0.6, z: 7.1, face: 'S', pose: 'stand' });
  // Mărsia, once he knows: he comes down on Sundays and sits with his son at lunch
  if (id === 'marsia') {
    const L = CIP_SPOTS.brick.lunch;
    out.push({ cond: () => !!F().mesteriUnited && wd() === 6 && hour() >= 12.3 && hour() < 15, cell: 'exterior', x: L.x + Math.cos(L.yaw ?? 0) * 1.15, z: L.z - Math.sin(L.yaw ?? 0) * 1.15, yaw: L.yaw ?? 0, pose: 'sitDrink', prop: 'none' });
  }
  return out;
}

// what some villagers need to hold for their new hours (an NPC's props are built with it)
export const EXTRA_PROPS = { ceapa: 'candle', gica: 'candle', pantelimon: ['candle', 'canister'], veta: 'candle' };
for (const [id] of QUEUERS) EXTRA_PROPS[id] = [...new Set([...[].concat(EXTRA_PROPS[id] || []), 'canister'])];
// Mitică and Tache, the fence settled from the walnut tree: a bottle across it in the evening (data/npcs.js)
for (const id of ['mitica', 'tache']) EXTRA_PROPS[id] = [...new Set([...[].concat(EXTRA_PROPS[id] || []), 'bottle'])];
