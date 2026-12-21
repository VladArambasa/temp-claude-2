import { G } from '../game.js';
import { susBench, susPlace } from '../world/sus.js';
import { SQUARE_CHOIR } from '../world/civic.js';
import { CEAUNARI_SPOTS as CS } from '../world/ceaunari.js';
import { TRASH_FIRE } from '../world/layout.js';
import { CIP_SPOTS, cipPath, MARSIA_SPOTS, SUS_STOP_WAIT, SUS_TO_ATELIER } from '../world/santier.js';
import { PROTEST, protestPath, protestOn } from '../world/protest.js';
import { marsiaStage, marsiaUpdate, cipUpdate, busDoor, VISIT_IN, AUTOGARA_BENCH, visitStart, FIGHT, fightSlotPos, fighterUpdate, leaderUpdate, BEAT, fightDay, FIGHT_TIME, FIGHT_ENTRY } from '../systems/happenings.js';
import { STANDS, GHERI_SPOTS } from '../world/piata.js';
import { taxiOnDuty, taxiDriverUpdate } from '../entities/taxi.js';
import { TAXI_STAND } from '../world/taxiNet.js';
import { isSunday, priestService, priestOut, priestOutDone, CH_OUT } from '../systems/mass.js';
import { SERVICE_NPCS } from './npcsServices.js';
import { STORY_NPCS } from './npcsStory.js';
import { ROADS_NPCS } from './npcsRoads.js';
import { BLOC_NPCS, blocSlots } from './npcsBloc.js';

// The people of Borcanu de Jos and surroundings.
// Positions: exterior metres; interiors use local room coordinates.
// face: compass direction the NPC looks (N = towards the forest, S = the river).

const SKIN = [0xe2b496, 0xd8a688, 0xc89a7a, 0xe8c0a0, 0xd0a080];

// A Matter of Fence, settled (data/quests.js: fence): 'both' (measured from the walnut tree, and
// friends since), 'Mitică' or 'Tache' (the Register read the one way): their titles, where they
// stand, how they stand and what they say change with it.
const fenceRes = () => (G.quests?.isDone('fence') ? G.flags.fenceResolution || 'both' : null);
const FENCE_TITLE = {
  mitica: { none: 'Owner of the Fence (Disputed)', both: 'Owner of the Fence (Settled, from the Walnut Tree)', 'Mitică': 'Owner of the Fence (Right, by the Register of 1948)', Tache: 'Owner of the Fence (Wrong, by the Register of 1948)' },
  tache: { none: 'Owner of the Fence (Also Disputed)', both: 'Owner of the Fence (Settled, from the Walnut Tree)', Tache: 'Owner of the Fence (Right, by the Register of 1948)', 'Mitică': 'Owner of the Fence (Wrong, Morally Right)' },
};
const fenceTitle = (id) => () => FENCE_TITLE[id][fenceRes() || 'none'] || FENCE_TITLE[id].none;
const FENCE_BARKS = {
  mitica: {
    day: ['Forty centimetres. We measured them from the walnut tree. They were never missing.', 'Tache! Did you sleep? I slept. The first time since 1998.', 'A good fence. Exactly where it started.'],
    eve: ['To the walnut tree!', 'Tache\'s țuică is terrible. Pour me another.', 'Twenty-seven years. We could have been drinking since 1998.'],
    won: ['The Register of 1948. Read out loud. Mine.', 'He still moves it at night. Two centimetres. I move it back. It is tradition.', 'History is on my side. In ink.'],
    lost: ['The Register is lying. Registers have always lied.', 'Morally, it is my fence.', 'Forty centimetres. I lent them to history.'],
  },
  tache: {
    day: ['Mitică is not so bad. Do not tell him.', 'We measured from the walnut tree. Twice. Then we stopped measuring.', 'A good fence. A good neighbour. In that order.'],
    eve: ['Mitică! The glasses!', 'To the walnut tree, and to the Register, and to whoever reads it next.', 'His țuică is worse than mine. That is why we drink mine.'],
    won: ['1948. In ink. My father was right.', 'He pretends he cannot hear. He can hear.', 'My geese walk along MY fence now. Officially.'],
    lost: ['In 1948 everything was lying. Especially the registers.', 'I have photographs from 1974. Somewhere. They will say a different thing.', 'Two centimetres a night. He will not notice. He notices.'],
  },
};
// their day at the fence, once it is settled: friends lean on it and drink across it in the evening;
// the one the Register proved right stands like a landlord, the other one sulks
function fenceSlots(id, at) {
  const me = id === 'mitica' ? 'Mitică' : 'Tache', B = FENCE_BARKS[id];
  return [
    { cond: () => fenceRes() === 'both', from: 18, to: 21, ...at, pose: 'drink', barks: B.eve },
    { cond: () => fenceRes() === 'both', from: 7, to: 18, ...at, pose: 'stand', barks: B.day },
    { cond: () => fenceRes() === me, from: 7, to: 21, ...at, pose: 'hips', barks: B.won },
    { cond: () => !!fenceRes() && fenceRes() !== 'both' && fenceRes() !== me, from: 7, to: 21, ...at, pose: 'arms', barks: B.lost },
  ];
}

// Relu and Feri, taken to the county by the police (systems/services.js): at the county until
// the next Sunday ("They will be back by Sunday; they always are." — Bulă), then on their
// bench again, collectors of a bank that is no more.
function inCustody(who) {
  if (!G.flags[who + 'Arrested'] || !G.clock) return false;
  let d = Math.floor((G.flags.collectorsArrested || 0) / 24) + 1;
  while (d % 7 !== 6) d++;
  return G.clock.day < d;
}

// Where Nuya sings, on the east side of the square (his tricycle parks beside him).
export const NUYA_SPOT = { x: 10.2, z: 2.6 };

export const NPCS = [
  {
    id: 'vasile', name: 'Vasile', title: 'Leans Against Fences', kind: 'man', voice: 0.85,
    look: { sex: 'm', skin: SKIN[1], hair: 0x3a2a1a, hairStyle: 'short', hat: 'cap', hatColor: 0x3a3a46, moustache: 'big', brows: 'heavy', nose: 'big', top: { kind: 'jacket', color: 0x2a3a5a, color2: 0xc8c0b0 }, legs: { color: 0x2a2a30 }, shoes: 'rubber', mouth: 'frown' },
    barks: ['Everyone has to go somewhere.', 'I have been leaning on this fence since 1987. It is a good fence.', 'The bus is late. The bus is always late. That is how you know it is the bus.', 'Floarea is waiting. Floarea is always waiting.'],
    schedule: [{ cell: 'exterior', x: 6.12, z: 120.2, face: 'W', pose: 'lean' }],
    noTurn: true,
  },
  {
    id: 'maria', name: 'Baba Maria', title: 'Knows Everything Within 30 km', kind: 'baba', voice: 1.45,
    look: { sex: 'f', skin: SKIN[3], hair: 0xd8d8d8, hairStyle: 'bun', hat: 'scarf', scarfColor: 0x1a1a3a, wrinkles: true, cheeks: true, top: { kind: 'cardigan', color: 0x6a3a4a }, legs: { kind: 'skirt', color: 0x1a1a1a }, shoes: 'slippers', shoeColor: 0x5a2a3a, apron: 0x8ab0d8, mouth: 'smile' },
    barks: ['Did you hear about Costel and the transformer? Of course you did. I told everyone.', 'The mayor bought a new car. With what money, I ask. With what money.', 'Geta says her zacuscă is better than Floarea\'s. Geta is wrong, and also a liar.', 'Somebody in Borcanu de Sus put mushrooms in it. I will not say who. It was Viorica.', 'My geese go to the river at half past six. They come home before the mayor does. Every day.'],
    schedule: [
      { from: 7, to: 20.5, cell: 'exterior', x: -5.45, z: 96.5, face: 'E', pose: 'sit' },
      { from: 20.5, to: 7, cell: 'house_maria', x: -1.6, z: -0.3, face: 'W', pose: 'sit' },
    ],
  },
  {
    id: 'floarea', name: 'Doamna Floarea', title: 'Supervisor of the Garden', kind: 'woman', voice: 1.25,
    look: { sex: 'f', skin: SKIN[0], hair: 0x5a3a2a, hairStyle: 'perm', hat: 'scarf', scarfColor: 0x8a1a1a, brows: 'angry', cheeks: true, top: { kind: 'shirt', color: 0x4a6a3a }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'rubber', apron: 0xe8e0d0, mouth: 'frown', prop: 'hoe', body: 'fat' },
    barks: ['Row three is crooked. I will find who did it.', 'A tomato that is not staked is a tomato that has given up.', 'Do not step on the onions. I am watching. I am always watching.', 'The peppers know when you are lazy.', 'The geese go out at half past six and come back at a quarter to eight. Like decent people.'],
    schedule: [
      { from: 6, to: 20, cell: 'exterior', x: -40, z: 50, face: 'W', speed: 0.9, path: [[-40, 50, 3, 'hoe'], [-40, 70, 4, 'work'], [-46, 70, 2, 'hoe'], [-46, 50, 4, 'work'], [-52, 50, 3, 'hoe'], [-52, 70, 3, 'work'], [-56, 62, 4, 'hoe'], [-44, 60, 3, 'work']] },
      { from: 20, to: 6, cell: 'house_floarea', x: 0.4, z: 2.8, face: 'N', pose: 'sit' },
    ],
  },
  {
    id: 'gica', name: 'Nea Gică', title: 'Has Theories', kind: 'man', voice: 0.78,
    look: { sex: 'm', skin: SKIN[2], hair: 0x9a9a9a, hairStyle: 'bald', hat: 'wool', hatColor: 0x5a2a2a, moustache: 'walrus', moustacheColor: 0xb8b8b8, brows: 'heavy', nose: 'red', wrinkles: true, top: { kind: 'jacket', color: 0x5a5a4a, color2: 0x8a7a6a }, legs: { color: 0x3a3a2a }, shoes: 'shoes', body: 'fat', mouth: 'frown', prop: ['none', 'placard'], placard: 'JOS ROȘIILE!\n(ȘI GUVERNUL)', placardColor: 'white' },
    barks: ['Since 1972, every government. Every single one.', 'They want us to buy peppers from abroad. Abroad! Peppers!', 'The generator was sabotaged. By whom? Ask yourself who benefits.', 'In my time, the bus came. Twice! On time! Under the old ones!'],
    schedule: [
      // Saturday mornings he marches against tomatoes (and, on his own placard, the government)
      { cond: protestOn, protest: true, cell: 'exterior', x: protestPath(7)[0][0], z: protestPath(7)[0][1], path: protestPath(7), prop: 'placard' },
      { from: 9, to: 17, cell: 'exterior', x: 19.5, z: 29.8, face: 'S', pose: 'arms', cond: () => !G.flags.power },
      { from: 9, to: 17, cell: 'exterior', x: -22.4, z: 12.6, face: 'N', pose: 'sitDrink' },
      { from: 17, to: 23.5, cell: 'tavern', x: 0.5, z: 4.45, face: 'S', pose: 'sitDrink' },
      { from: 23.5, to: 9, cell: 'tavern', x: 0.5, z: 4.45, face: 'S', pose: 'sleep', hidden: false },
    ],
  },
  {
    id: 'ionel', name: 'Ionel', title: 'Master of the Warhorse Fulger', kind: 'man', voice: 1.0,
    look: { sex: 'm', skin: SKIN[4], hair: 0x2a1a10, hairStyle: 'short', hat: 'capBack', hatColor: 0x2a5a2a, moustache: 'thin', top: { kind: 'tracksuit', color: 0x1a2a6a, sleeves: 0x1a2a6a }, legs: { kind: 'tracksuit', color: 0x1a2a6a }, shoes: 'shoes', shoeColor: 0xe8e8e8, mouth: 'smile' },
    barks: ['Fulger! Faster! …Fulger. Please.', 'This horse has pulled the cart of three generations. All of them mine.', 'Make way for Fulger, son of Fulger!', 'Fulger is afraid of exactly one thing. My gander.'],
    schedule: [{ cell: 'exterior', x: 1.6, z: 66, face: 'N', pose: 'sit', cart: true }],
    cart: true,
  },
  {
    id: 'primar', name: 'Primarul Pătlăgeanu', title: () => (G.flags.electionWon ? 'Mayor of the Commune of Borcanu (Until the Handover)' : G.flags.plmWon && G.flags.electionCounted ? 'Mayor of the Commune of Borcanu (Re-elected)' : 'Mayor of the Commune of Borcanu'), kind: 'man', voice: 0.9,
    look: { sex: 'm', skin: SKIN[0], hair: 0x1a1a1a, hairStyle: 'short', moustache: 'thin', brows: 'normal', nose: 'big', top: { kind: 'suit', color: 0x3a3a42, color2: 0xf0f0f0, tie: 0x8a1a2a }, legs: { color: 0x3a3a42 }, shoes: 'shoes', body: 'fat', belly: true, mouth: 'smile' },
    // after the count (systems/story.js): out at the end of the month, or in for four more years
    barks: () => (G.flags.electionWon
      ? ['The handover is on the first of the month. Until then: administratively, me.', 'Future asphalt. Somebody else\'s future, now.', 'Form 27/B. Somebody will have to fill it in after me. Good luck to them.']
      : G.flags.plmWon && G.flags.electionCounted
        ? ['Re-elected. The people have spoken. Some of them twice.', 'The road will be repaired. It is in the plan. The plan is in a drawer, for four more years.', 'Have you filled in Form 27/B? Everybody must fill in Form 27/B.']
        : ['The road will be repaired. It is in the plan. The plan is in a drawer.', 'Vote for me. Not now. But in general.', 'Have you filled in Form 27/B? Everybody must fill in Form 27/B.']),
    schedule: [
      { from: 8, to: 16, cell: 'primarie', x: 5.2, z: 0.85, face: 'S', pose: 'sit' },
      // the party, between the Primărie and the inn (world/parties.js)
      { from: 16, to: 18, cell: 'plm', x: 0, z: -2.66, face: 'S', pose: 'sit' },
      { from: 18, to: 22, cell: 'tavern', x: -2.6, z: 3.2, face: 'N', pose: 'drink' },
      { from: 22, to: 8, cell: 'primarie', x: 5.2, z: 0.85, face: 'S', pose: 'sleep' },
    ],
  },
  {
    id: 'mirela', name: 'Doamna Mirela', title: 'Secretary (On Break)', kind: 'woman', voice: 1.3,
    look: { sex: 'f', skin: SKIN[3], hair: 0x8a1a2a, hairStyle: 'perm', brows: 'normal', glasses: true, top: { kind: 'cardigan', color: 0x7a5a8a }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'shoes', shoeColor: 0x2a1a1a, mouth: 'frown' },
    barks: ['I am on break.', 'The break ends when the break ends.', 'Window 2 is closed. There is no Window 1.'],
    schedule: [{ from: 8, to: 16, cell: 'primarie', x: -4.8, z: 3.25, face: 'N', pose: 'sit' }, { from: 16, to: 8, cell: 'primarie', x: -4.8, z: 3.25, face: 'N', pose: 'sit', hidden: true }],
  },
  {
    id: 'leni', name: 'Tanti Leni', title: 'Magazin Mixt', kind: 'woman', voice: 1.3,
    look: { sex: 'f', skin: SKIN[0], hair: 0x7a1a3a, hairStyle: 'perm', brows: 'normal', cheeks: true, top: { kind: 'shirt', color: 0x5a8ab0 }, legs: { kind: 'skirt', color: 0x3a3a3a }, apron: 0xf0f0f0, shoes: 'slippers', body: 'fat', mouth: 'smile' },
    barks: ['Somebody keeps selling me my own spoons.', 'We have bread. Yesterday\'s. Tomorrow we will have today\'s.', 'No credit today. Tomorrow, yes.'],
    schedule: [{ cell: 'shop', x: 0.5, z: 1.5, face: 'S', pose: 'stand' }],
  },
  {
    id: 'bebe', name: 'Nea Bebe', title: 'Innkeeper', kind: 'man', voice: 0.9,
    look: { sex: 'm', skin: SKIN[2], hair: 0x2a2a2a, hairStyle: 'short', moustache: 'big', brows: 'heavy', top: { kind: 'shirt', color: 0xe8e8e0 }, vest: 0x2a2a2a, legs: { color: 0x2a2a2a }, apron: 0x8a1a1a, body: 'fat', mouth: 'smile' },
    barks: ['Cold beer. Colder than the beer in Borcanu de Sus.', 'The refrigerator? It has always been there.', 'No beans in my establishment.'],
    schedule: [{ cell: 'tavern', x: -1.5, z: 1.2, face: 'S', pose: 'stand' }],
  },
  // ---------------------------------------------------------------- Taxi Caxi: the Părinte's two drivers
  // One day one drives, the next day the other (a taxi day runs from six to six); the one who
  // is not driving is at the inn. Whoever is at the wheel waits at the stand by the church.
  {
    id: 'mache', name: 'Mache', title: 'Șofer, Taxi Caxi', kind: 'drunk', voice: 0.75, silent: false, barkEvery: 25, dialogue: 'taxi', taxiDriver: true,
    look: { sex: 'm', skin: SKIN[4], hair: 0x4a3a2a, hairStyle: 'wild', moustache: 'thin', nose: 'red', top: { kind: 'shirt', color: 0x8a6a3a }, legs: { color: 0x3a3a3a }, shoes: 'slippers', mouth: 'smile' },
    barks: [],
    schedule: [
      { cond: () => taxiOnDuty('mache'), taxi: true, cell: 'exterior', x: TAXI_STAND.x, z: TAXI_STAND.z, face: 'S', pose: 'drive', barks: ['Taxi! Taxi Caxi! Anywhere, except to the bandits.', 'Get in, it does not bite. The car, I mean.', 'Today I drive. Tomorrow Gelu. The day after, me again. It is a system.', 'Părintele says not to honk near the church. So I honk quietly.'] },
      { cell: 'tavern', x: -3.5, z: 6.85, face: 'S', pose: 'sleep', barks: ['Zzz… Gelu… not third gear on the hill… zzz…', 'Zzz… five thousand to start… zzz…', 'Zzz… beans… zzz…', 'Hrrrm… tomorrow I drive… zzz…'] },
    ],
    massPose: () => 'sway',
    update: (npc) => taxiDriverUpdate(npc),
  },
  {
    id: 'gelu', name: 'Gelu Ambreiaj', title: 'Șofer, Taxi Caxi', kind: 'drunk', voice: 0.95, barkEvery: 30, dialogue: 'taxi', taxiDriver: true,
    look: { sex: 'm', skin: SKIN[1], hair: 0x2a2a2a, hairStyle: 'short', hat: 'cap', hatColor: 0x222226, moustache: 'big', moustacheColor: 0x2a2a2a, brows: 'heavy', nose: 'red', cheeks: true, top: { kind: 'jacket', color: 0x3b2618, color2: 0xd8ccb4 }, legs: { color: 0x2a2a30 }, shoes: 'shoes', shoeColor: 0x1a1a1a, body: 'fat', belly: true, mouth: 'smile', prop: ['none', 'bottle'] },
    barks: [],
    schedule: [
      { cond: () => taxiOnDuty('gelu'), taxi: true, cell: 'exterior', x: TAXI_STAND.x, z: TAXI_STAND.z, face: 'S', pose: 'drive', barks: ['Taxi Caxi. Free. Like me, tomorrow.', 'Where to? Anywhere. Not to Peștera Cepei.', 'The clutch is good. I am Ambreiaj. Gelu Ambreiaj. Ambreiaj means clutch. Hence the name.', 'Christian prices. At night, double: even the Lord is asleep.'] },
      { from: 6, to: 23, cell: 'tavern', x: 4.7, z: 7.6, face: 'W', pose: 'sitDrink', barks: ['Today is my day off. Tomorrow I drive.', 'Noroc! Mache is driving today. Doamne ferește.', 'Nea Bebe, one more. On the slate. On Părintele\'s slate.', 'Do not tell Părintele you saw me here. He knows anyway.'] },
      { from: 23, to: 6, cell: 'tavern', x: 4.7, z: 7.6, face: 'W', pose: 'sleep' },
    ],
    massPose: () => 'sway',
    update: (npc) => taxiDriverUpdate(npc),
  },
  {
    id: 'costel', name: 'Costel', title: 'Repairs Anything (With Wire)', kind: 'man', voice: 1.0,
    look: { sex: 'm', skin: SKIN[1], hair: 0x2a1a10, hairStyle: 'short', hat: 'capBack', hatColor: 0xc83a2a, moustache: 'thin', brows: 'normal', top: { kind: 'overalls', color: 0x2a4a7a, color2: 0x2a4a7a, sleeves: 0x2a4a7a }, legs: { color: 0x2a4a7a }, shoes: 'rubber', mouth: 'smile', prop: 'wrench' },
    barks: ['Wire.', 'If it moves and it should not: tape. If it does not move and it should: wire.', 'I did not touch the transformer. The transformer touched me.'],
    schedule: [
      { from: 8, to: 18, cell: 'exterior', x: 12.45, z: -56.55, faceTo: [12.35, -54.9], pose: 'work' },
      { from: 18, to: 23, cell: 'tavern', x: 2.4, z: 3.3, face: 'N', pose: 'drink' },
      { from: 23, to: 8, cell: 'garage_costel', x: 2.6, z: -2.4, face: 'N', pose: 'sit', hidden: true },
    ],
  },
  {
    id: 'ceapa', name: 'Dr. Ceapă', title: 'Scholar of Onions', kind: 'man', voice: 1.1,
    look: { sex: 'm', skin: SKIN[3], hair: 0xe8e8e8, hairStyle: 'wild', glasses: true, beard: 'stubble', beardColor: 0xc8c8c8, brows: 'heavy', browColor: 0xe8e8e8, top: { kind: 'coat', color: 0x6a5a3a, color2: 0xe8e0c8 }, legs: { color: 0x4a3a2a }, shoes: 'shoes', prop: 'onion', body: 'thin' },
    barks: ['Layers. Everything is layers.', 'Do not cry. Or do. The onion permits it.', 'I am close to the centre. Very close. Nine years close.'],
    schedule: [{ cell: 'tower_ceapa', x: 0.5, z: 0.4, face: 'N', pose: 'stand' }],
  },
  {
    id: 'mitica', name: 'Nea Mitică', title: fenceTitle('mitica'), kind: 'man', voice: 0.85,
    look: { sex: 'm', skin: SKIN[2], hair: 0x8a8a8a, hairStyle: 'bald', hat: 'cap', hatColor: 0x4a4a3a, moustache: 'big', moustacheColor: 0x9a9a9a, brows: 'angry', wrinkles: true, top: { kind: 'vest', color: 0x5a6a3a }, vest: 0x5a6a3a, legs: { color: 0x3a3a30 }, shoes: 'rubber', mouth: 'frown' },
    barks: ['Forty centimetres. FORTY.', 'Tache moved it again in the night. I heard the shovel.', 'My grandfather planted that walnut tree as a witness.'],
    schedule: [...fenceSlots('mitica', { cell: 'exterior', x: -31, z: -77, face: 'W' }), { from: 7, to: 21, cell: 'exterior', x: -31, z: -77, face: 'W', pose: 'arms' }, { from: 21, to: 7, cell: 'house_mitica', x: 0.4, z: 2.8, face: 'N', pose: 'sit' }],
  },
  {
    id: 'tache', name: 'Nea Tache', title: fenceTitle('tache'), kind: 'man', voice: 0.95,
    look: { sex: 'm', skin: SKIN[1], hair: 0x3a3a3a, hairStyle: 'short', hat: 'beret', hatColor: 0x2a2a2a, moustache: 'thin', brows: 'angry', nose: 'big', top: { kind: 'jacket', color: 0x6a4a2a, color2: 0xd8d0c0 }, legs: { color: 0x2a2a2a }, shoes: 'shoes', body: 'thin', mouth: 'frown' },
    barks: ['Mitică is a liar. His father was a liar. His dog is honest, I will give him that.', 'Forty centimetres of MY land.', 'I have photographs from 1974. Somewhere.', 'My geese walk to the river and back every day. Mitică\'s geese do not. Mitică has no geese.'],
    schedule: [
      ...fenceSlots('tache', { cell: 'exterior', x: -33.2, z: -78.4, face: 'E' }),
      { from: 7, to: 21, cell: 'exterior', x: -33.2, z: -78.4, face: 'E', pose: 'hips' },
      // every night he burns his rubbish in the barrel behind the house, if nobody is watching
      { from: 1, to: 3.5, cond: () => !G.flags.trashCaught && !G.flags.trashDoused, cell: 'exterior', x: TRASH_FIRE.x - 0.95, z: TRASH_FIRE.z + 0.55, faceTo: [TRASH_FIRE.x, TRASH_FIRE.z], pose: 'stir', burn: true, popR: 9 },
      { from: 21, to: 7, cell: 'exterior', x: -33.2, z: -78.4, face: 'E', pose: 'hips', hidden: true },
    ],
  },
  {
    id: 'veta', name: 'Baba Veta', title: 'Grandmother', kind: 'baba', voice: 1.5,
    look: { sex: 'f', skin: SKIN[3], hair: 0xe0e0e0, hat: 'scarf', scarfColor: 0x3a1a1a, wrinkles: true, top: { kind: 'cardigan', color: 0x2a2a2a }, legs: { kind: 'skirt', color: 0x1a1a1a }, shoes: 'slippers', mouth: 'smile', apron: 0x6a2a3a },
    barks: ['I sell eggs. And advice. The advice is free. You will take it anyway.', 'If a goose looks at you, look at the ground. If it looks at you twice, walk home.'],
    schedule: [{ from: 8, to: 19, cell: 'exterior', x: -5.45, z: -42.5, face: 'E', pose: 'sit' }, { from: 19, to: 8, cell: 'exterior', x: -5.45, z: -42.5, face: 'E', pose: 'sit', hidden: true }],
  },
  {
    id: 'ileana', name: 'Baba Ileana', title: 'Sells Potatoes', kind: 'baba', voice: 1.4,
    look: { sex: 'f', skin: SKIN[0], hair: 0xd0d0d0, hat: 'scarf', scarfColor: 0x2a4a2a, wrinkles: true, cheeks: true, top: { kind: 'cardigan', color: 0x5a3a2a }, legs: { kind: 'skirt', color: 0x2a1a1a }, shoes: 'rubber', apron: 0xc8b090 },
    barks: ['Potatoes! Real potatoes! From the earth, not from a factory!', 'My gander is called Domnul Primar. Do not tell the mayor.'],
    schedule: [{ from: 8, to: 19, cell: 'exterior', x: -5.45, z: 121.5, face: 'E', pose: 'sit' }, { from: 19, to: 8, cell: 'exterior', x: -5.45, z: 121.5, face: 'E', pose: 'sit', hidden: true }],
  },
  {
    id: 'geta', name: 'Tanti Geta', title: 'Rival of Doamna Floarea', kind: 'baba', voice: 1.35,
    look: { sex: 'f', skin: SKIN[2], hair: 0x6a2a4a, hairStyle: 'perm', wrinkles: true, top: { kind: 'shirt', color: 0xb05a3a }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'slippers', mouth: 'smile' },
    barks: ['Floarea\'s zacuscă is too sweet. I would never say it to her face. I say it to everyone else.', 'I lost a jar. Gold lid. If you find it, it is mine.'],
    schedule: [{ from: 8, to: 18, cell: 'exterior', x: -63.5, z: -63.9, face: 'N', pose: 'sit' }, { from: 18, to: 8, cell: 'exterior', x: -63.5, z: -63.9, face: 'N', pose: 'sit', hidden: true }],
  },
  {
    id: 'sandu', name: 'Domnul Sandu', title: 'Returned from Italy', kind: 'man', voice: 0.95,
    look: { sex: 'm', skin: SKIN[4], hair: 0x1a1a1a, hairStyle: 'short', brows: 'normal', glasses: true, top: { kind: 'shirt', color: 0xf0f0f0 }, vest: null, legs: { color: 0xe8e0c8 }, shoes: 'shoes', shoeColor: 0x8a5a2a, mouth: 'smile', body: 'fat', belly: true },
    barks: ['In Italia, the roads are like glass. Here, like soup.', 'Paving it myself? Why? I pay taxes. Somewhere.', 'Mamma mia. I mean, mamă.'],
    schedule: [{ from: 9, to: 19, cell: 'exterior', x: 14.2, z: -96, face: 'W', pose: 'hips' }, { from: 19, to: 9, cell: 'exterior', x: 14.2, z: -96, face: 'W', pose: 'hips', hidden: true }],
  },
  {
    id: 'pantelimon', name: 'Moș Pantelimon', title: 'Walks to the Shop', kind: 'man', voice: 0.8,
    look: { sex: 'm', skin: SKIN[2], hair: 0xd8d8d8, hairStyle: 'bald', hat: 'caciula', moustache: 'walrus', moustacheColor: 0xe0e0e0, wrinkles: true, top: { kind: 'coat', color: 0x3a3a3a, color2: 0x8a8a8a }, legs: { color: 0x2a2a2a }, shoes: 'rubber', prop: 'cane' },
    barks: ['In my day the walk to the shop took five minutes. Now it takes forty. The shop has not moved.', 'Good day. Or not. We will see.', 'I knew Ion Borcănescu. He owed me a jar.'],
    speed: 0.7,
    schedule: [{ from: 8, to: 19, cell: 'exterior', x: -3.5, z: -104, face: 'S', path: [[-3.5, -104, 6], [-2.6, -60, 2], [-2.6, -23, 2], [-11.6, -23.4, 14, 'stand', Math.PI], [-21, 8, 20, 'stand'], [-4.75, 20, 0], [-4.5, 24, 3], [-2.4, -14, 0], [-2.6, -40, 2]] }, { from: 19, to: 8, cell: 'exterior', x: -3.5, z: -104, face: 'S', hidden: true }],
  },
  {
    id: 'lenuta', name: 'Tanti Lenuța', title: 'Carries Bags', kind: 'baba', voice: 1.4,
    look: { sex: 'f', skin: SKIN[0], hair: 0xa0a0a0, hat: 'scarf', scarfColor: 0x5a2a6a, wrinkles: true, top: { kind: 'coat', color: 0x5a4a6a }, legs: { kind: 'skirt', color: 0x2a2a2a }, shoes: 'shoes', prop: 'jar' },
    speed: 0.8,
    schedule: [{ from: 8, to: 19, cell: 'exterior', x: 3.8, z: 100, face: 'N', path: [[3.8, 100, 4], [3.8, 40, 2], [4.5, 22, 2], [20, 14, 12], [4.5, 22, 2], [3.6, 70, 2], [4.2, 110.5, 0], [3.8, 140, 6], [5.3, 123.5, 0]] }, { from: 19, to: 8, cell: 'exterior', x: 3.8, z: 100, face: 'N', hidden: true }],
  },
  {
    id: 'paznic', name: 'Paznicul Dumitru', title: 'Night Watchman since 1991', kind: 'man', voice: 0.82,
    look: { sex: 'm', skin: SKIN[2], hair: 0x5a5a5a, hairStyle: 'short', hat: 'cap', hatColor: 0x2a3a2a, moustache: 'big', moustacheColor: 0x7a7a7a, brows: 'heavy', wrinkles: true, top: { kind: 'coat', color: 0x3a4a2a, color2: 0x6a6a5a }, legs: { color: 0x2a3a2a }, shoes: 'rubber', mouth: 'frown' },
    barks: ['Halt. Who goes there. …Ah. Carry on.', 'I guard the factory. From what, they never told me.', 'They stopped paying me in 1993. I stayed out of principle.'],
    schedule: [{ cell: 'exterior', x: 205, z: 29.5, face: 'W', pose: 'sit' }],
  },
  {
    id: 'silviu', name: 'Pădurarul Silviu', title: 'Ranger of Ocolul Silvic', kind: 'man', voice: 0.95,
    look: { sex: 'm', skin: SKIN[1], hair: 0x3a2a1a, hairStyle: 'short', hat: 'cap', hatColor: 0x2a4a2a, beard: 'stubble', beardColor: 0x3a2a1a, brows: 'normal', top: { kind: 'jacket', color: 0x3a5a2a, color2: 0x6a7a4a }, legs: { color: 0x3a4a2a }, shoes: 'rubber', prop: 'clipboard' },
    barks: ['Do you have Form 14b? Nobody has Form 14b.', 'The wolves are not my department.', 'This forest is protected. By me. With paperwork.'],
    schedule: [{ from: 7, to: 19, cell: 'exterior', x: -26, z: -139, face: 'S', pose: 'stand' }, { from: 19, to: 7, cell: 'exterior', x: -26, z: -139, face: 'S', hidden: true }],
  },
  {
    id: 'ilarion', name: 'Moș Ilarion', title: 'Hermit of the Great Forest', kind: 'man', voice: 0.7,
    look: { sex: 'm', skin: SKIN[2], hair: 0xe8e8e8, hairStyle: 'long', beard: 'long', beardColor: 0xe8e8e8, brows: 'heavy', browColor: 0xe8e8e8, wrinkles: true, top: { kind: 'coat', color: 0x6a5a3a, color2: 0x8a7a5a }, legs: { kind: 'robe', color: 0x5a4a32 }, shoes: 'shoes', prop: 'cane' },
    barks: ['The receipt does not lie. The receipt is never wrong. Only late.', 'Sit. The fire knows your name. It mispronounces it.', 'I came to the forest in 1989 to think. I am still thinking.'],
    schedule: [
      // the receipt paid, by the one who signed it: he comes down from the forest, for the first
      // time since 1989, and waits at the inn (systems/bon.js)
      { cond: () => !!G.flags.bonTotal && G.flags.side === 'bon' && !G.flags.endingProphecy, cell: 'tavern', x: -2.6, z: 7.6, face: 'W', pose: 'sitDrink', barks: ['Thirty-seven years. The inn has not changed. The beer has.', 'Go down. The cellar is waiting. Cellars are patient; that is what they are for.'] },
      { cell: 'exterior', x: 86.2, z: -221.6, faceTo: [88, -224], pose: 'sit' },
    ],
  },
  {
    id: 'borcan', name: 'Părintele Borcan', title: 'Abbot of the Order of the Sacred Borcan', kind: 'monk', voice: 0.75,
    look: { sex: 'm', skin: SKIN[3], hair: 0x8a8a8a, hairStyle: 'long', hat: 'kamilavka', beard: 'long', beardColor: 0x9a9a9a, brows: 'heavy', browColor: 0x8a8a8a, wrinkles: true, top: { kind: 'robe', color: 0x141418 }, legs: { kind: 'robe', color: 0x141418 }, shoes: 'shoes', prop: 'phone' },
    barks: ['The Recipe has been safe for four hundred years. Until Tuesday.', 'Bless this jar, and the jar after it.', '*on the brick phone* …yes, Your Eminence. No, still missing. Yes. Damp.'],
    schedule: [{ from: 6, to: 21, cell: 'exterior', x: -205, z: -67, face: 'E', pose: 'phone' }, { from: 21, to: 6, cell: 'monastery_refectory', x: 0.0, z: -2.0, face: 'N', pose: 'pray' }],
  },
  {
    id: 'pafnutie', name: 'Fratele Paftenie', title: 'Gardener of the Monastery', kind: 'monk', voice: 1.05,
    look: { sex: 'm', skin: SKIN[0], hair: 0x5a3a2a, hairStyle: 'short', hat: 'kamilavka', beard: 'long', beardColor: 0x5a3a2a, brows: 'normal', cheeks: true, top: { kind: 'robe', color: 0x1c1c22 }, legs: { kind: 'robe', color: 0x1c1c22 }, shoes: 'shoes', mouth: 'smile' },
    barks: ['Beautiful weather. Very dry. Dry is good. For things. In general.', 'I know nothing about any recipe. Why do you ask. Nobody asked.', 'The kitchen is warm. Warm and dry. I mention it for no reason.'],
    schedule: [{ from: 6, to: 20, cell: 'exterior', x: -229, z: -52, face: 'W', speed: 0.6, path: [[-229, -52, 6, 'work'], [-233, -52, 5, 'work'], [-233, -48, 5, 'work'], [-229, -48, 6, 'work']] }, { from: 20, to: 6, cell: 'monastery_refectory', x: -6.2, z: -6.6, face: 'E', pose: 'pray' }],
  },
  {
    id: 'chiril', name: 'Fratele Chiril', title: 'Keeper of the Gate', kind: 'monk', voice: 0.85,
    look: { sex: 'm', skin: SKIN[1], hair: 0x1a1a1a, hairStyle: 'short', hat: 'kamilavka', beard: 'long', beardColor: 0x1a1a1a, brows: 'angry', top: { kind: 'robe', color: 0x18181c }, legs: { kind: 'robe', color: 0x18181c }, shoes: 'shoes', body: 'fat', mouth: 'frown' },
    barks: ['Keep your hands where I can see them. Especially near the jars.', 'Pilgrim. You may enter. You may not touch.', 'I have guarded this gate for twenty years. Nobody has stolen the gate.'],
    schedule: [{ cell: 'exterior', x: -196.2, z: -57.2, face: 'E', pose: 'arms' }],
  },
  // ---------------------------------------------------------------- the parish
  {
    id: 'haralambie', name: 'Părintele Haralambie Hornescu', title: 'Parohul Bisericii · Patronul Taxi Caxi', kind: 'priest', voice: 0.82, barkEvery: 60,
    look: { sex: 'm', scale: 1.04, skin: SKIN[1], hair: 0x2a2420, hairStyle: 'long', hat: 'kamilavka', beard: 'long', beardColor: 0x3a322c, moustache: 'big', moustacheColor: 0x3a322c, brows: 'heavy', browColor: 0x2a2420, nose: 'big', cheeks: true, top: { kind: 'robe', color: 0x121216 }, legs: { kind: 'robe', color: 0x121216 }, shoes: 'shoes', shoeColor: 0x141414, stole: 0xd8b448, stoleTrim: 0x8a1a1a, cross: 0xe0c050, mouth: 'smile', prop: ['none', 'censer'] },
    barks: ['Taxi Caxi: one car, two drivers, and the Lord as dispatcher.', 'Sunday at nine. Not ten past nine. Nine.', 'Mache! Wash the car! …Gelu, then.', 'The church needs a new roof. The taxi needs a new clutch. The Lord provides, slowly.', 'A stranger. Are you baptised? Do you need a taxi?'],
    schedule: [
      // Sunday: ready at the altar before the bell, the Liturgy from nine, the people out at twelve, then at the door
      { cond: isSunday, from: 7.5, to: 8.9, quiet: true, cell: 'church', x: 0, z: -5.75, face: 'N', pose: 'pray' },
      { cond: isSunday, from: 8.9, to: 12, mass: true, priest: true, quiet: true, fromHere: true, cell: 'church', x: 0, z: -5.75, face: 'N', pose: 'pray', path: priestService() },
      { cond: () => isSunday() && !priestOutDone() && G.clock.hours < priestOut(), from: 12, to: 13, cell: 'church', x: 0, z: -5.55, face: 'S', pose: 'bless', fromHere: true, barks: ['Go with God.', 'A blessed Sunday.'], path: [[0, -5.55, 1e9, 'bless', 0]] },
      { cond: () => isSunday() && !priestOutDone(), from: 12, to: 13, massOut: true, quiet: true, cell: 'church', x: 0, z: -5.55, pose: 'stand', fromHere: true, path: [{ x: 0, z: -4.9, wait: 0.05, ghost: true }, { x: 0, z: 6.6, wait: 0.05, ghost: true }, { x: 0, z: 7.7, wait: 0, ghost: true, vanish: true, onVanish: () => priestOutDone(true) }] },
      { cond: isSunday, from: 12, to: 13.25, cell: 'exterior', x: CH_OUT.door.x - 1.0, z: CH_OUT.door.z + 1.1, face: 'S', pose: 'bless', popR: 0, barks: ['A blessed Sunday!', 'Go with God. And with the Rodac Trac, at two.', 'Taxi Caxi is at the stand, if you need it. Christian prices.', 'I expect you next Sunday too. Earlier.'] },
      // the rest of the week: the church in the morning, the taxi stand in the afternoon, Vespers
      { from: 7, to: 8, cell: 'exterior', x: 9.9, z: -22.4, face: 'W', pose: 'arms' },
      { from: 8, to: 12, cell: 'church', x: 0, z: -5.75, face: 'N', pose: 'pray' },
      { from: 12, to: 14, cell: 'exterior', x: CH_OUT.door.x, z: CH_OUT.door.z, hidden: true },
      { from: 14, to: 17, cell: 'exterior', x: 9.9, z: -22.4, face: 'W', pose: 'arms' },
      { from: 17, to: 19, cell: 'church', x: 0, z: -5.75, face: 'N', pose: 'pray' },
      { from: 19, to: 7, cell: 'exterior', x: CH_OUT.door.x, z: CH_OUT.door.z, hidden: true },
    ],
  },
  {
    id: 'nuya', name: 'Nuya', title: 'Csángó Troubadour · Răcituri', kind: 'man', voice: 1.05, speed: 1.3,
    look: { sex: 'm', skin: SKIN[2], hair: 0x2a1a10, hairStyle: 'short', hat: 'felt', hatColor: 0x161414, hatBand: 0xb0201a, moustache: 'big', moustacheColor: 0x2a1a10, brows: 'heavy', nose: 'big', glasses: 'sun', mouth: 'smile', top: { kind: 'shirt', color: 0xf2efe6, sleeves: 0xf2efe6 }, vest: 0x4a2e1c, vestTrim: 0xc8302a, belt: 0xb0201a, belt2: 0x2a6a3a, legs: { color: 0x22222a }, shoes: 'shoes', shoeColor: 0x141414, prop: 'mic' },
    barks: [
      'Jó napot! Bună ziua! Good day in every language I have!',
      'Răcituri! Trembling fresh! Ca la mami!',
      'Next concert: in a moment. And a moment after that. And so on.',
      'The tricycle is not for sale. The răcituri are.',
      'In Rigmani they put carrots in it. CARROTS. I wrote a song about it.',
      'Köszönöm, köszönöm. Mulțumesc. Thank you. I accept applause in all currencies.',
    ],
    barkEvery: 70,
    schedule: [
      { from: 8.5, to: 21.5, cell: 'exterior', x: NUYA_SPOT.x, z: NUYA_SPOT.z, face: 'W', pose: 'sing' },
      { from: 21.5, to: 1, cell: 'tavern', x: 3.8, z: 8.35, face: 'N', pose: 'sitDrink' },
      { from: 1, to: 8.5, cell: 'tavern', x: 3.8, z: 8.35, face: 'N', pose: 'sleep', hidden: true },
    ],
    noTurn: true,
    update: (npc, dt) => G.nuya?.updateNpc(npc, dt),
  },
  {
    id: 'ilie', name: 'Nea Ilie', title: 'Driver of the Rodac Trac (since 1987)', kind: 'man', voice: 0.8,
    look: { sex: 'm', skin: SKIN[2], hair: 0x4a4a4a, hairStyle: 'short', hat: 'cap', hatColor: 0x2a3a5a, moustache: 'big', moustacheColor: 0x5a5a5a, brows: 'heavy', nose: 'big', wrinkles: true, top: { kind: 'shirt', color: 0x9ab8d0 }, vest: 0x3a3a40, legs: { color: 0x2a2a34 }, shoes: 'shoes', body: 'fat', belly: true, mouth: 'frown' },
    barks: [
      'Rodac Trac. Every two hours. The road decides the minutes.',
      'Methane. Cheap, quiet, and once a year it tries to kill me.',
      'Do not talk to the driver. I am the driver. I am telling you.',
      'The bend after the terrace. Hold on to your grandmother.',
      'Five thousand. The ticket, not the speed.',
    ],
    barkEvery: 80,
    schedule: [
      { from: 5.75, to: 22.25, bus: true, cell: 'exterior', x: 8, z: 150, face: 'N', pose: 'drive' },
      { from: 22.25, to: 5.75, cell: 'exterior', x: 8, z: 150, face: 'N', pose: 'drive', hidden: true },
    ],
    noTurn: true, noCrime: true,
    update: (npc, dt) => { if (npc.slot?.bus) G.bus?.placeDriver(npc, dt); },
  },
  // ---------------------------------------------------------------- Borcanu de Jos: the law
  {
    id: 'bula', name: 'Agent-șef Bulă', title: 'Postul de Poliție Borcanu de Jos', kind: 'man', voice: 0.88,
    look: { sex: 'm', skin: SKIN[1], hair: 0x3a2a1a, hairStyle: 'short', hat: 'police', hatColor: 0x1e2a44, moustache: 'big', brows: 'heavy', nose: 'big', cheeks: true, top: { kind: 'jacket', color: 0x2a3a5a, color2: 0x9ab8d8 }, legs: { color: 0x22283a }, shoes: 'shoes', body: 'fat', belly: true, mouth: 'smile' },
    barks: ['The law is the law. Except on Sundays.', 'I have not arrested anybody since 2009. It was a goose.', 'The cell is open. It is always open. Do not tell anybody.', 'Coffee? No. The coffee is evidence.'],
    schedule: [
      { from: 7, to: 21.5, cell: 'police', x: 1.4, z: -0.66, face: 'S', pose: 'sit' },
      { from: 21.5, to: 7, cell: 'police', x: 1.4, z: -0.66, face: 'S', pose: 'sleep' },
    ],
    noTurn: true, noOcclusion: true, talkRange: 3.4,
  },
  // ---------------------------------------------------------------- the school
  {
    id: 'profesoara', name: 'Doamna Lăcrămioara', title: 'Profesoară (de toate)', kind: 'woman', voice: 1.3,
    look: { sex: 'f', skin: SKIN[3], hair: 0x5a3a2a, hairStyle: 'bun', glasses: true, brows: 'normal', top: { kind: 'cardigan', color: 0x7a4a5a }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'shoes', shoeColor: 0x3a2a1a, mouth: 'frown' },
    barks: ['Silence! Ionuț, I can hear you thinking.', 'Maricica, I know you know. Let the others not know for a while.', 'Gigel is not asleep. Gigel is reflecting.', 'Who wrote "beans" on the blackboard? IONUȚ.'],
    schedule: [
      { from: 7.75, to: 13, cell: 'school', x: -1.4, z: -3.0, y: 0.18, face: 'S', pose: 'teach' },
      { from: 13, to: 15, cell: 'school', x: 1.6, z: -3.62, y: 0.18, face: 'S', pose: 'sit' },
      { from: 15, to: 7.75, cell: 'school', x: 1.6, z: -3.62, y: 0.18, face: 'S', pose: 'sit', hidden: true },
    ],
  },
  {
    id: 'ionut', name: 'Ionuț', title: 'Clasa a III-a, banca a doua', kind: 'child', voice: 1.75, fallbackLine: 'Are you the inspector? I did not write beans. Maybe I wrote beans.',
    look: { sex: 'm', scale: 0.68, skin: SKIN[0], hair: 0x6a4a2a, hairStyle: 'wild', top: { kind: 'tracksuit', color: 0xc83a2a, sleeves: 0xc83a2a }, legs: { kind: 'tracksuit', color: 0x1a2a6a }, shoes: 'shoes', shoeColor: 0xe8e8e8, mouth: 'smile' },
    barks: ['Are you a new teacher? Are you an inspector? Are you from the TV?', 'I did not write beans. Somebody else wrote beans with my hand.', 'When I grow up I will drive the Rodac Trac. Faster.'],
    schedule: [
      { from: 7.9, to: 13, cell: 'school', x: -2.2, z: 1.26, y: 0.04, face: 'N', pose: 'desk' },
      { from: 13, to: 19, cell: 'exterior', x: -107.8, z: -9.4, face: 'E', pose: 'cheer' },
      { from: 19, to: 7.9, cell: 'exterior', x: -107.8, z: -9.4, face: 'E', pose: 'stand', hidden: true },
    ],
  },
  {
    id: 'maricica', name: 'Maricica', title: 'Premiantă', kind: 'child', voice: 1.85, fallbackLine: 'Ask me anything. Anything! …Not about mushrooms.',
    look: { sex: 'f', scale: 0.66, skin: SKIN[3], hair: 0xc8a050, hairStyle: 'bun', top: { kind: 'cardigan', color: 0x3a6aa8 }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'shoes', shoeColor: 0x8a1a1a, apron: 0xf0f0f0, mouth: 'smile' },
    barks: ['I know the answer. I always know the answer. It is a burden.', 'Zacuscă has three peppers in the recipe. In the old recipe, four.', 'Do not tell Ionuț the answers. He writes them on his hand and then eats the hand.'],
    schedule: [
      { from: 7.9, to: 13, cell: 'school', x: 1.6, z: -0.34, y: 0.04, face: 'N', pose: 'desk' },
      { from: 13, to: 19, cell: 'exterior', x: -110.2, z: -11.2, face: 'S', pose: 'stand' },
      { from: 19, to: 7.9, cell: 'exterior', x: -110.2, z: -11.2, face: 'S', pose: 'stand', hidden: true },
    ],
  },
  {
    id: 'gigel', name: 'Gigel', title: 'Reflectează', kind: 'child', voice: 1.7, barkEvery: 90, fallbackLine: 'Zzz… prezent… zzz…',
    look: { sex: 'm', scale: 0.7, skin: SKIN[2], hair: 0x1a1a1a, hairStyle: 'short', top: { kind: 'shirt', color: 0xe8e0c8 }, vest: 0x5a6a3a, legs: { color: 0x3a3a3a }, shoes: 'rubber', mouth: 'smile' },
    barks: ['Zzz… the capital… zzz… Borcanu de Jos…', 'Zzz… not me… zzz…'],
    schedule: [
      { from: 7.9, to: 13, cell: 'school', x: -1.6, z: 2.86, y: 0.04, face: 'N', pose: 'sleep' },
      { from: 13, to: 19, cell: 'exterior', x: -118.35, z: -10.5, face: 'E', pose: 'sit' },
      { from: 19, to: 7.9, cell: 'exterior', x: -118.35, z: -10.5, face: 'E', pose: 'sit', hidden: true },
    ],
  },
  // ---------------------------------------------------------------- Bank-Cor: the singing clerks
  ...[
    ['dorel', 'Dorel', 'Bas · Ghișeul 1', 0.62, -2.2, { moustache: 'walrus', body: 'fat', belly: true, hair: 0x4a3a2a, hairStyle: 'bald', skin: SKIN[2] }],
    ['remus', 'Remus', 'Bariton · Ghișeul 2', 0.85, 0, { moustache: 'big', hair: 0x1a1a1a, hairStyle: 'short', skin: SKIN[1], brows: 'heavy' }],
    ['mihai', 'Mihai', 'Tenor · Ghișeul 3', 1.12, 2.2, { glasses: true, body: 'thin', hair: 0x8a5a2a, hairStyle: 'short', skin: SKIN[0] }],
  ].map(([id, name, title, voice, x, extra], k) => ({
    id, name, title, kind: 'choir', voice, dialogue: 'bankcor', sing: true, noOcclusion: true, talkRange: 3.6,
    look: { sex: 'm', hat: 'boater', hatColor: 0xe0cc90, hatBand: 0x1a3a6a, top: { kind: 'shirt', color: 0xf4f4f0 }, vest: 0xc8302a, vestStripes: true, bowtie: 0x1a1a1a, legs: { color: 0x2a2a34 }, shoes: 'shoes', mouth: 'smile', ...extra },
    barks: [
      ['Good daaay, good daaay…', 'Quick credit, harmonious interest-aaah!', 'Do not fear the interest-aaah…'][k],
      ['…at fifty per ceeent…', 'Seven days, not eight! Not eight! Nooot eight!', '…and Relu and Feri come hooome…'][k],
    ],
    barkEvery: 45,
    schedule: [
      { cond: () => !!G.flags.bankBankrupt, from: 9, to: 20, cell: 'exterior', x: SQUARE_CHOIR.x + (k - 1) * 0.85, z: SQUARE_CHOIR.z, faceTo: [SQUARE_CHOIR.x + 4, SQUARE_CHOIR.z - 6], pose: 'choir' },
      { cond: () => !!G.flags.bankBankrupt, from: 20, to: 9, cell: 'tavern', x: -5.25 + (k === 1 ? 0.22 : 0), z: 2.85 + k * 0.72, face: 'E', pose: 'choir', hidden: true },
      { from: 9, to: 17, cell: 'bank', x, z: -1.6, face: 'S', pose: 'choir' },
      { from: 17, to: 22, cell: 'tavern', x: -5.25 + (k === 1 ? 0.22 : 0), z: 2.85 + k * 0.72, face: 'E', pose: 'choir' },
      { from: 22, to: 9, cell: 'tavern', x: -5.25 + (k === 1 ? 0.22 : 0), z: 2.85 + k * 0.72, face: 'E', pose: 'choir', hidden: true },
    ],
    noTurn: true,
    update: (npc) => G.choir?.animate(npc),
  })),
  // ---------------------------------------------------------------- Borcanu de Sus
  {
    id: 'viorica', name: 'Asistenta Viorica', title: 'Dispensarul Uman Borcanu de Sus', kind: 'woman', voice: 1.22,
    look: { sex: 'f', skin: SKIN[0], hair: 0x2a1a10, hairStyle: 'perm', brows: 'normal', cheeks: true, top: { kind: 'coat', color: 0xf4f4f0, color2: 0xd8e4f0 }, legs: { kind: 'skirt', color: 0xe8e8e4 }, shoes: 'slippers', shoeColor: 0xf0f0f0, mouth: 'smile', body: 'fat' },
    barks: ['What hurts? Do not tell me. Show me.', 'Mushrooms are medicine. In zacuscă they are also dinner.', 'Wash your hands. Not for me. For the hands.', 'Relu! Your stitches! Monday!'],
    schedule: [
      { from: 8, to: 16, cell: 'clinic_sus', x: 1.5, z: -4.05, face: 'S', pose: 'sit' },
      { from: 16, to: 20.5, cell: 'exterior', ...(() => { const [x, z] = susPlace('clinic', 2.4, 3.5 + 1.15); const [fx, fz] = susPlace('clinic', 2.4, 3.5 + 5); return { x, z, faceTo: [fx, fz] }; })(), pose: 'sit' },
      { from: 20.5, to: 8, cell: 'clinic_sus', x: 1.5, z: -4.05, face: 'S', pose: 'sit', hidden: true },
    ],
  },
  {
    id: 'florica', name: 'Florica', title: 'Fiica Tantei Lenuța', kind: 'woman', voice: 1.2,
    look: { sex: 'f', skin: SKIN[3], hair: 0x6a4a2a, hairStyle: 'bun', hat: 'scarf', scarfColor: 0x3a6aa8, top: { kind: 'cardigan', color: 0x8a5a3a }, legs: { kind: 'skirt', color: 0x2a2a3a }, shoes: 'rubber', apron: 0xd8c8a8, mouth: 'smile' },
    barks: ['Mama is in Borcanu de Jos. She carries a jar for me. Since 1994.', 'I sell eggs and mushrooms. The mushrooms are not for the zacuscă. Officially.', 'The Rodac Trac brings the news, the bread and the bills.'],
    schedule: [
      { from: 8, to: 19.5, cell: 'exterior', ...(() => { const b = susBench('florica'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), pose: 'sit' },
      { from: 19.5, to: 8, cell: 'house_florica', x: 0.4, z: 2.8, face: 'N', pose: 'sit' },
    ],
  },
  {
    id: 'pavel', name: 'Moș Pavel', title: 'The Oldest Man in Borcanu de Sus', kind: 'man', voice: 0.7,
    look: { sex: 'm', skin: SKIN[2], hair: 0xe8e8e8, hairStyle: 'bald', hat: 'caciula', moustache: 'walrus', moustacheColor: 0xe8e8e8, beard: 'stubble', beardColor: 0xd8d8d8, brows: 'heavy', browColor: 0xe0e0e0, wrinkles: true, top: { kind: 'coat', color: 0x5a4a3a, color2: 0x8a7a6a }, legs: { color: 0x3a3a30 }, shoes: 'rubber', prop: 'cane' },
    barks: ['Our tower is taller. One metre and a half. We measured it with string.', 'I walked home after the landslide. The long way. It took four years.', 'Honey. From my bees. They are older than the road.'],
    schedule: [
      { from: 7, to: 20, cell: 'exterior', ...(() => { const b = susBench('pavel'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), pose: 'sit' },
      { from: 20, to: 7, cell: 'exterior', ...(() => { const b = susBench('pavel'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), pose: 'sit', hidden: true },
    ],
  },
  {
    id: 'relu', name: 'Relu Pietricelu', title: 'Relații cu Clienții, Bank-Cor', kind: 'man', voice: 0.78,
    look: { sex: 'm', skin: SKIN[1], hair: 0x1a1a1a, hairStyle: 'bald', moustache: 'thin', brows: 'angry', nose: 'big', top: { kind: 'tracksuit', color: 0x1a1a1e, sleeves: 0x1a1a1e }, legs: { kind: 'tracksuit', color: 0x1a1a1e }, shoes: 'shoes', shoeColor: 0xf0f0f0, body: 'fat', belly: true, mouth: 'frown', prop: 'club' },
    barks: ['What are you looking at? Are you a client?', 'Pietricelu. Small and hard. Like a pebble. In your shoe.', 'Bank-Cor thanks you for your trust. For now.'],
    schedule: [
      { cond: () => inCustody('relu'), from: 0, to: 24, cell: 'exterior', ...(() => { const b = susBench('relu'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), hidden: true },
      { cond: () => !G.flags.collectorsOut, from: 9, to: 23, cell: 'exterior', ...(() => { const b = susBench('relu'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), pose: 'sit' },
      { from: 0, to: 24, cell: 'exterior', ...(() => { const b = susBench('relu'); return { x: b.x, z: b.z, faceTo: b.faceTo }; })(), pose: 'sit', hidden: true },
    ],
    noCrime: true,
  },
  {
    id: 'feri', name: 'Feri Sămădăul', title: 'Recuperări, Bank-Cor', kind: 'man', voice: 0.95,
    look: { sex: 'm', scale: 1.08, skin: SKIN[4], hair: 0x101010, hairStyle: 'short', glasses: 'sun', brows: 'angry', beard: 'stubble', beardColor: 0x1a1a1a, top: { kind: 'jacket', color: 0x2a1e16, color2: 0x1a1a1a }, legs: { color: 0x1a1a1e }, shoes: 'shoes', body: 'thin', mouth: 'frown', prop: 'book' },
    barks: ['Sămădău. From the sămădăi. Do not ask.', 'I have a notebook. Are you in the notebook?', 'Relu, is this one a client or just looking?'],
    schedule: [
      { cond: () => inCustody('feri'), from: 0, to: 24, cell: 'exterior', ...(() => { const b = susBench('relu'); const [x, z] = feriSpot(b); return { x, z, faceTo: b.faceTo }; })(), hidden: true },
      { cond: () => !G.flags.collectorsOut, from: 9, to: 23, cell: 'exterior', ...(() => { const b = susBench('relu'); const [x, z] = feriSpot(b); return { x, z, faceTo: b.faceTo }; })(), pose: 'arms' },
      { from: 0, to: 24, cell: 'exterior', ...(() => { const b = susBench('relu'); const [x, z] = feriSpot(b); return { x, z, faceTo: b.faceTo }; })(), pose: 'arms', hidden: true },
    ],
    noCrime: true,
  },
  // ---------------------------------------------------------------- Clanul Ceaunarilor
  {
    id: 'aurel', name: 'Meșterul Aurel', title: 'Vătaful Clanului Ceaunarilor', kind: 'man', voice: 0.8,
    look: { sex: 'm', scale: 1.04, skin: SKIN[4], hair: 0x16110c, hairStyle: 'long', hat: 'pointy', hatColor: 0x121214, hatBand: 0x6a4a1a, beard: 'flowing', beardColor: 0x1a140f, moustache: 'big', moustacheColor: 0x1a140f, brows: 'heavy', browColor: 0x16110c, nose: 'big', top: { kind: 'coat', color: 0x1c1a1a, color2: 0xd8cfb8 }, vest: 0x6a2a1e, vestTrim: 0xd8a040, legs: { color: 0x1a1a1e }, shoes: 'shoes', shoeColor: 0x141414, mouth: 'smile' },
    barks: ['Ceaune! Cast iron, copper, stainless, silver and gold!', 'A ceaun is for life. A saucepan is for a week.', 'Come closer, the pots do not bite. The gold one bites a little.', 'Round things! Everything round! Square things: try the Combinat.'],
    schedule: [
      { from: 8, to: 20, cell: 'exterior', x: CS.aurel[0], z: CS.aurel[1], face: 'N', pose: 'sit' },
      { from: 20, to: 23.5, cell: 'exterior', x: CS.armchair[0], z: CS.armchair[1], faceTo: CS.fire, pose: 'sit' },
      { from: 23.5, to: 8, cell: 'exterior', x: CS.armchair[0], z: CS.armchair[1], faceTo: CS.fire, pose: 'sit', hidden: true },
    ],
    noTurn: true, noOcclusion: true, talkRange: 3.3,
  },
  {
    id: 'nelu', name: 'Nelu Ciocan', title: 'Fierarul Clanului', kind: 'man', voice: 0.72,
    look: { sex: 'm', skin: SKIN[2], hair: 0x120e0a, hairStyle: 'long', hat: 'pointy', hatColor: 0x101012, beard: 'flowing', beardColor: 0x120e0a, moustache: 'big', moustacheColor: 0x120e0a, brows: 'angry', browColor: 0x120e0a, top: { kind: 'shirt', color: 0x6a5a48, sleeves: 0x6a5a48 }, apron: 0x4a2e1a, legs: { color: 0x22201e }, shoes: 'rubber', mouth: 'frown' },
    barks: ['(Clang.)', 'Hm.', 'Four thousand blows for one ceaun. (Clang.) Three thousand nine hundred and ninety-nine.', 'Iron says «tunk». Copper says «ting». Listen.'],
    schedule: [
      { from: 7, to: 19, cell: 'exterior', x: -124.2, z: 16.5, faceTo: [-125.1, 16.5], pose: 'work' },
      { from: 19, to: 23, cell: 'exterior', x: CS.neluEvening[0], z: CS.neluEvening[1], faceTo: CS.fire, pose: 'sit' },
      { from: 23, to: 7, cell: 'exterior', x: CS.neluEvening[0], z: CS.neluEvening[1], faceTo: CS.fire, pose: 'sit', hidden: true },
    ],
    noTurn: true,
  },
  {
    id: 'fanel', name: 'Fănel', title: 'Păzitorul Ceaunului', kind: 'man', voice: 1.05,
    look: { sex: 'm', skin: SKIN[1], hair: 0x1e160e, hairStyle: 'short', hat: 'pointy', hatColor: 0x141416, beard: 'flowing', beardColor: 0x22180e, moustache: 'big', moustacheColor: 0x22180e, brows: 'normal', cheeks: true, top: { kind: 'jacket', color: 0x2a2a30, color2: 0xc8b8a0 }, legs: { color: 0x2a2a2e }, shoes: 'shoes', mouth: 'smile', prop: 'spoon' },
    barks: ['Clockwise in the morning, anticlockwise after lunch.', 'Do not rush the zacuscă. It can smell a hurry.', 'Four hours. Wood fire. Cast iron. That is the whole secret, and nobody believes me.'],
    schedule: [
      { from: 9, to: 23, cell: 'exterior', x: CS.fanel[0], z: CS.fanel[1], faceTo: CS.fire, pose: 'stir' },
      { from: 23, to: 9, cell: 'exterior', x: CS.fanel[0], z: CS.fanel[1], faceTo: CS.fire, pose: 'stir', hidden: true },
    ],
    noTurn: true,
  },
  {
    id: 'iancu', name: 'Moș Iancu', title: 'Cel Mai Bătrân Ceaunar', kind: 'man', voice: 0.66,
    look: { sex: 'm', skin: SKIN[2], hair: 0x2a2624, hairStyle: 'long', hat: 'pointy', hatColor: 0x161618, beard: 'flowing', beardColor: 0x262220, moustache: 'walrus', moustacheColor: 0x262220, brows: 'heavy', browColor: 0x3a3634, wrinkles: true, top: { kind: 'coat', color: 0x262420, color2: 0xb8b0a0 }, legs: { color: 0x1e1e20 }, shoes: 'shoes', body: 'thin', prop: 'cane', mouth: 'smile' },
    barks: ['Sit. The fire is free.', 'Seven generations of pots. Not one of them square.', 'The night smells of everything the day hides.'],
    schedule: [
      { from: 6, to: 24, cell: 'exterior', x: CS.iancu[0], z: CS.iancu[1], faceTo: CS.fire, pose: 'sit' },
      { from: 0, to: 6, cell: 'exterior', x: CS.iancu[0], z: CS.iancu[1], faceTo: CS.fire, pose: 'sleep' },
    ],
    noTurn: true,
  },
  // Iancuț «Turbo», Moș Iancu's grandson: shades, a leather jacket, three gold chains and five
  // watches (three on the left, two on the right). By day he leans on his black Dacia at the camp;
  // from ten at night he is out on the roads (systems/night.js), and nobody knows where, which
  // is the problem.
  {
    id: 'turbo', name: 'Iancuț «Turbo»', title: 'Nepotul lui Moș Iancu', kind: 'man', voice: 1.12, dialogue: 'turbo', noSunday: true,
    look: { sex: 'm', scale: 1.02, skin: SKIN[2], hair: 0x101010, hairStyle: 'short', glasses: 'sun', brows: 'normal', moustache: 'thin', moustacheColor: 0x101010, beard: 'stubble', beardColor: 0x141414, top: { kind: 'jacket', color: 0x161412, color2: 0xf0f0ea }, legs: { kind: 'tracksuit', color: 0x1a1a1e }, shoes: 'shoes', shoeColor: 0xf4f4f0, body: 'thin', mouth: 'smile', chains: 3, watches: [3, 2] },
    barks: ['Two hundred on the counter, boss. Downhill. With the wind.', 'Five watches. One for every time zone: Jos, Sus, Bacău, Italy and my mother.', 'Do not touch the car. Look at the car. Looking is allowed.', '(He polishes a watch on his sleeve. Then the next one. Then the next one.)'],
    barkEvery: 55,
    schedule: [
      { from: 5, to: 11, cell: 'exterior', x: -143.3, z: -1.0, hidden: true },                          // asleep in the car
      { from: 11, to: 22, cell: 'exterior', x: -143.3, z: -1.0, face: 'E', pose: 'lean' },
      { from: 22, to: 5, cell: 'exterior', x: -143.3, z: -1.0, hidden: true },                           // out on the roads
    ],
    noTurn: true,
  },
  // Căpitan (r.) Claudiu V. Todor, of the Partidul Național Muncitoresc (world/parties.js): twenty
  // years in the Army, in logistics; the V. he added himself, because it sounds like a general
  {
    id: 'claudiu', name: 'Claudiu V. Todor', title: 'Președintele PNM · Căpitan (r.)', kind: 'man', voice: 0.86, dialogue: 'claudiu', noSunday: true,
    look: { sex: 'm', skin: SKIN[1], hair: 0x3a3a38, hairStyle: 'short', moustache: 'thin', moustacheColor: 0x2a2a28, brows: 'heavy', nose: 'big', top: { kind: 'suit', color: 0x2a382a, color2: 0xf0f0e8, tie: 0x1e3a2a }, legs: { color: 0x2a382a }, shoes: 'shoes', shoeColor: 0x0a0a0a, mouth: 'frown', rosette: 0x1e5a3a },
    barks: ['Claudiu V. Todor. The V. is silent. Like discipline.', 'Order. Discipline. Asphalt. In that order.', 'Twenty years in the Army. Logistics. I counted boots. Now I count votes: the same skill.', '(He straightens a pencil on the desk. It was already straight.)'],
    barkEvery: 60,
    schedule: [
      { from: 8, to: 21, cell: 'pnm', x: 0, z: -2.66, face: 'S', pose: 'sit' },
      { from: 21, to: 8, cell: 'pnm', x: 0, z: -2.66, face: 'S', pose: 'sit', hidden: true },
    ],
  },
  // ---------------------------------------------------------------- the builder and the welder
  {
    id: 'cipcip', name: 'Cip-Cip', title: 'Constructor (din 1998)', kind: 'man', voice: 1.22, speed: 1.3,
    look: { sex: 'm', scale: 0.93, skin: SKIN[4], hair: 0x2a1a10, hairStyle: 'short', hat: 'paper', moustache: 'thin', beard: 'stubble', beardColor: 0x2a1a10, brows: 'normal', nose: 'big', top: { kind: 'shirt', color: 0xf0eee6, sleeves: SKIN[4] }, legs: { kind: 'tracksuit', color: 0x2a3a6a }, shoes: 'slippers', shoeColor: 0x1a1a1a, body: 'thin', mouth: 'smile', prop: ['trowel', 'shovel', 'bread', 'bottle'] },
    barks: ['(He whistles: cip-cip, cip-cip.)', 'Next week. Both of them. Next week.', 'A house is not built. A house grows. Slowly. Like a beard.', 'Do you know anybody with an angle grinder? Asking for a friend.', 'Cement is expensive. Patience is free. I build mostly with patience.', '(He looks up the road towards the Autogara, then pretends he did not.)'],
    barkEvery: 50,
    schedule: [
      // Sunday he only supervises, from the crate, with a beer
      { cond: () => G.clock?.weekday === 'Duminică', from: 9, to: 18, cell: 'exterior', x: CIP_SPOTS.brick.lunch.x, z: CIP_SPOTS.brick.lunch.z, yaw: CIP_SPOTS.brick.lunch.yaw, pose: 'sitDrink', site: 'brick' },
      { from: 7.5, to: 11.5, cell: 'exterior', x: CIP_SPOTS.east.pillar.x, z: CIP_SPOTS.east.pillar.z, yaw: CIP_SPOTS.east.pillar.yaw, site: 'east', path: cipPath('east') },
      { from: 11.5, to: 12.5, cell: 'exterior', x: CIP_SPOTS.brick.lunch.x, z: CIP_SPOTS.brick.lunch.z, yaw: CIP_SPOTS.brick.lunch.yaw, pose: 'sitEat', site: 'lunch' },
      { from: 12.5, to: 17.5, cell: 'exterior', x: CIP_SPOTS.brick.wallA.x, z: CIP_SPOTS.brick.wallA.z, yaw: CIP_SPOTS.brick.wallA.yaw, site: 'brick', path: cipPath('brick') },
      { from: 17.5, to: 22, cell: 'tavern', x: 4.7, z: 5.0, face: 'W', pose: 'sitDrink' },
      { from: 22, to: 7.5, cell: 'exterior', x: CIP_SPOTS.brick.lunch.x, z: CIP_SPOTS.brick.lunch.z, hidden: true },
    ],
    update: (npc, dt) => cipUpdate(npc, dt),
    quiet: () => BEAT.phase !== 'none',          // no small talk while Mărsia is explaining things
  },
  {
    id: 'marsia', name: 'Mărsia', title: 'Atelier de Sudură, Borcanu de Sus', kind: 'man', voice: 0.8, speed: 1.4,
    look: { sex: 'm', scale: 1.1, skin: SKIN[1], hair: 0xa8321a, hairStyle: 'short', hat: 'weldMask', hatColor: 0x26282a, moustache: 'big', moustacheColor: 0x9a2c16, beard: 'stubble', beardColor: 0x8a2a14, brows: 'angry', browColor: 0x8a2a14, nose: 'big', top: { kind: 'overalls', color: 0x2a3a5a, color2: 0x2a3a5a, sleeves: SKIN[1] }, legs: { color: 0x2a3a5a }, shoes: 'rubber', body: 'fat', belly: true, mouth: 'frown', prop: ['torch', 'slipper', 'bottle'] },
    barks: ['Do not look at the arc.', 'Everything in Borcanu de Sus that holds, I welded.', 'Some people return what they borrow. Some people are Cip-Cip.', '(He flips the mask down. The world turns blue.)'],
    barkEvery: 60,
    schedule: [
      { cond: () => marsiaStage() === 'waitSus', marsia: 'waitSus', cell: 'exterior', x: SUS_STOP_WAIT.x, z: SUS_STOP_WAIT.z, faceTo: SUS_STOP_WAIT.faceTo, pose: 'arms', prop: 'none', barks: ['Going down to Jos. On business.', 'Somebody down there has something of mine.', 'Thirteen hundred hours. If the Rodac Trac remembers.'] },
      { cond: () => { const st = marsiaStage(); return st === 'rideDown' || st === 'rideUp'; }, cell: 'exterior', x: SUS_STOP_WAIT.x, z: SUS_STOP_WAIT.z, hidden: true },
      { cond: () => marsiaStage() === 'visit', marsia: 'visit', quiet: true, cell: 'exterior', get x() { return busDoor().x; }, get z() { return busDoor().z; }, face: 'E', prop: 'none', popR: 0, path: VISIT_IN, onApply: () => visitStart() },
      { cond: () => marsiaStage() === 'waitBus', marsia: 'waitBus', cell: 'exterior', x: AUTOGARA_BENCH.x, z: AUTOGARA_BENCH.z, faceTo: AUTOGARA_BENCH.faceTo, pose: 'sit', prop: 'none', barks: ['The four o\'clock. Then home. The gate will not weld itself.', 'Down here everybody is in a hurry to do nothing.', 'If you see Cip-Cip with an angle grinder, it is mine.'] },
      { cond: () => marsiaStage() === 'walkHome', marsia: 'walkHome', quiet: true, cell: 'exterior', get x() { return busDoor().x; }, get z() { return busDoor().z; }, prop: 'none', popR: 0, path: [...SUS_TO_ATELIER.map(([x, z]) => [x, z, 0.05]), [MARSIA_SPOTS.weld.x, MARSIA_SPOTS.weld.z, 1e6, 'weld', MARSIA_SPOTS.weld.yaw]] },
      { from: 7.5, to: 12.5, cell: 'exterior', x: MARSIA_SPOTS.weld.x, z: MARSIA_SPOTS.weld.z, yaw: MARSIA_SPOTS.weld.yaw, path: marsiaWork() },
      { from: 12.5, to: 13.5, cell: 'exterior', x: MARSIA_SPOTS.bench.x, z: MARSIA_SPOTS.bench.z, yaw: MARSIA_SPOTS.bench.yaw, pose: 'sitDrink' },
      { from: 13.5, to: 18, cell: 'exterior', x: MARSIA_SPOTS.weld.x, z: MARSIA_SPOTS.weld.z, yaw: MARSIA_SPOTS.weld.yaw, path: marsiaWork() },
      { from: 18, to: 21, cell: 'exterior', x: MARSIA_SPOTS.bench.x, z: MARSIA_SPOTS.bench.z, yaw: MARSIA_SPOTS.bench.yaw, pose: 'sit', prop: 'none' },
      { from: 21, to: 7.5, cell: 'exterior', x: MARSIA_SPOTS.inside.x, z: MARSIA_SPOTS.inside.z, hidden: true },
    ],
    update: (npc, dt) => marsiaUpdate(npc, dt),
  },
  // ---------------------------------------------------------------- the two towers
  ...zacuscari(),
  // ---------------------------------------------------------------- the Liga Anti-Roșie (Saturdays)
  {
    id: 'vanatoru', name: 'Domnul Vânătoru', title: 'Președintele Ligii Anti-Roșie', kind: 'man', voice: 1.05,
    look: { sex: 'm', skin: SKIN[0], hair: 0x8a8a8a, hairStyle: 'short', glasses: true, moustache: 'big', moustacheColor: 0x7a7a7a, brows: 'heavy', nose: 'big', top: { kind: 'suit', color: 0x5a4a62, color2: 0xe8e4d8, tie: 0x8a1a1a }, legs: { color: 0x3a3a42 }, shoes: 'shoes', body: 'thin', mouth: 'frown', prop: ['newspaper', 'megaphone'] },
    barks: ['Saturday. Ten o\'clock. The square.', 'Eggplant, pepper, onion, oil, salt. Five. Not six.', '(He reads the newspaper and underlines the word «roșii» every time.)'],
    barkEvery: 70,
    schedule: [
      { cond: protestOn, protest: true, cell: 'exterior', x: PROTEST.leader.x, z: PROTEST.leader.z, get y() { return (G.terrain?.getHeight(PROTEST.leader.x, PROTEST.leader.z) ?? 0) + 0.06 + PROTEST.leader.crate; }, faceTo: PROTEST.leader.faceTo, pose: 'megaphone' },
      // at home, in Bloc A1, Ap. 7 (npcsBloc.js): the Tuesday meeting, the rest of the day after the gendarmes
      // (writing to the newspapers), his evenings painting placards, his nights
      ...blocSlots('vanatoru'),
      { from: 9, to: 18, cell: 'exterior', x: PROTEST.bench.x, z: PROTEST.bench.z, face: 'S', pose: 'sit' },
    ],
    noTurn: true,
  },
  ...[
    ['sofica', 'Doamna Sofica', 'woman', 1.32, { sex: 'f', skin: SKIN[3], hair: 0xc8c8c8, hairStyle: 'perm', hat: 'scarf', scarfColor: 0x8a1a2a, wrinkles: true, top: { kind: 'cardigan', color: 0x3a5a3a }, legs: { kind: 'skirt', color: 0x2a2a2a }, shoes: 'shoes' }, 'JOS ROȘIILE!', 'cardboard', 1],
    ['marin', 'Nea Marin', 'man', 0.86, { sex: 'm', skin: SKIN[2], hair: 0x6a6a6a, hairStyle: 'bald', hat: 'cap', hatColor: 0x3a4a3a, moustache: 'big', moustacheColor: 0x8a8a8a, top: { kind: 'jacket', color: 0x4a3a2a, color2: 0xc8c0b0 }, legs: { color: 0x2a2a30 }, shoes: 'rubber', body: 'fat' }, 'ZACUSCA NU E\nKETCHUP!', 'white', 4],
    ['lili', 'Lili', 'woman', 1.45, { sex: 'f', skin: SKIN[0], hair: 0x2a1a10, hairStyle: 'long', top: { kind: 'tracksuit', color: 0xc8302a, sleeves: 0xc8302a }, legs: { kind: 'tracksuit', color: 0x1a1a2a }, shoes: 'shoes', shoeColor: 0xf0f0f0, mouth: 'smile' }, 'ROȘIA ESTE\nFRUCT!', 'yellow', 9],
  ].map(([id, name, kind, voice, look, placard, placardColor, k]) => ({
    id, name, title: 'Liga Anti-Roșie', kind, voice, dialogue: 'protestatar', speed: 0.72,
    look: { ...look, mouth: look.mouth ?? 'frown', prop: 'placard', placard, placardColor },
    barks: ['DOWN WITH TOMATOES!', 'Zacuscă without tomatoes!', 'The tomato is a fruit! A FRUIT!'],
    barkEvery: 40,
    schedule: [
      { cond: protestOn, protest: true, cell: 'exterior', x: protestPath(k)[0][0], z: protestPath(k)[0][1], path: protestPath(k), prop: 'placard', off: k * 0.7 },
      { from: 0, to: 24, cell: 'exterior', x: -24.5, z: 19.5, hidden: true },
    ],
  })),
  // ---------------------------------------------------------------- Ghereta lui Gheri
  {
    id: 'gheri', name: 'Gheri', title: 'Ghereta lui Gheri · Șaorma', kind: 'man', voice: 0.9, dialogue: 'gheri',
    look: { sex: 'm', skin: SKIN[2], hair: 0x1a1a1a, hairStyle: 'short', hat: 'cap', hatColor: 0xeeeee8, moustache: 'big', moustacheColor: 0x1a1a1a, beard: 'stubble', beardColor: 0x1a1a1a, brows: 'heavy', browColor: 0x1a1a1a, nose: 'big', top: { kind: 'shirt', color: 0xf2f2ee, sleeves: SKIN[2] }, apron: 0xf4f0e2, legs: { color: 0x2a2a30 }, shoes: 'shoes', shoeColor: 0x1a1a1a, body: 'fat', belly: true, mouth: 'smile', prop: ['none', 'longKnife'] },
    barks: ['Șaorma! With mici, with zacuscă, with everything!', 'Large? They are all large.', 'Garlic? Of course garlic. Always garlic.', 'Fresh! Mostly fresh. Fresh enough.', '(He sharpens the long knife on the steel, slowly, looking at you.)', 'Two hundred and fifty thousand. For strength like this? A gift.'],
    barkEvery: 40,
    schedule: [
      { from: 10, to: 2, cell: 'exterior', x: GHERI_SPOTS.counter.x, z: GHERI_SPOTS.counter.z, yaw: GHERI_SPOTS.counter.yaw, pose: 'work', path: [[GHERI_SPOTS.counter.x, GHERI_SPOTS.counter.z, 7, 'work', GHERI_SPOTS.counter.yaw], [GHERI_SPOTS.spit.x, GHERI_SPOTS.spit.z, 4.5, 'carve', GHERI_SPOTS.spit.yaw]] },
      { from: 2, to: 10, cell: 'exterior', x: GHERI_SPOTS.counter.x, z: GHERI_SPOTS.counter.z, hidden: true },
    ],
    noTurn: true,
  },
  // ---------------------------------------------------------------- the story: Mădălina Iuga, the Șapca, the plateau (npcsStory.js)
  ...STORY_NPCS,
  // ---------------------------------------------------------------- the roads of 1.1.0: Gogu, beaten, talking (npcsRoads.js)
  ...ROADS_NPCS,
  // ---------------------------------------------------------------- Bloc A1, Scara A (1.2.0): the eight flats (npcsBloc.js)
  ...BLOC_NPCS,
  // ---------------------------------------------------------------- who comes when you telephone, and the hospital
  ...SERVICE_NPCS,
];

// Mărsia at work: mostly the gate, now and then the bench inside, now and then the gauges.
function marsiaWork() {
  const W = MARSIA_SPOTS;
  return [[W.weld.x, W.weld.z, 45, 'weld', W.weld.yaw], [W.inside.x, W.inside.z, 9, 'work', W.inside.yaw], [W.weld.x, W.weld.z, 38, 'weld', W.weld.yaw], [W.door.x, W.door.z, 4, 'hips', W.door.yaw]];
}

// The Zacuscari: a Grand Bean and a Grand Mushroom with their flags, and three fighters a side,
// paired off in the square: Fasolică and Gălbior, Iahnie and Ghebe, Păstaie and Zbârciog.
function zacuscari() {
  // Where each of the Zacuscari is in his tower when the clans are not in the square:
  // [cell, x, z, facing, pose]. The Grand ones sit at the heads of their tables.
  const TOWER_SEATS = {
    fasolica: ['tower_fasole', 0.92, -0.45, 'W', 'sitEat'],
    iahnie: ['tower_fasole', 0.92, 0.75, 'W', 'sitDrink'],
    pastaie: ['tower_fasole', -1.85, -0.45, 'E', 'batRest'],
    galbior: ['tower_ciuperci', 1.2, -0.4, 'W', 'sitEat'],
    ghebe: ['tower_ciuperci', 0.2, 0.9, 'N', 'sitDrink'],
    zbarciog: ['tower_ciuperci', 1.55, 1.1, 'W', 'batRest'],
  };
  // The clans come down to the square on Wednesdays and Fridays, by the north road, setting
  // off from the towers a little before ten so as to be in their places at ten; somebody
  // placed there later (a reload, a long sleep) is simply there. At one they walk back.
  const lateIn = () => (G.clock?.hours ?? 0) > FIGHT_TIME.set + 0.15;
  const CAUL = [-11.1, 2.6];          // (the cauldron: world/hooks.js CAULDRON)
  const out = [];
  const E = FIGHT_ENTRY;
  // each walks his own lane down the road (eight men do not fit through one point): from up
  // the road, one behind the other, down the middle of it, into the square
  const ORDER = ['fasolica', 'galbior', 'iahnie', 'ghebe', 'pastaie', 'zbarciog', 'fasolar', 'hribu'];
  const lane = (id) => {
    const k = ORDER.indexOf(id), dx = (k - 3.5) * 0.85;
    return {
      x: E.x + ((k % 3) - 1) * 0.8, z: E.z - k * 0.75,
      mx: E.mid[0] + ((k % 3) - 1) * 0.7, mz: E.mid[1] - (k % 2) * 0.6,
      vx: E.via[0] + dx * 0.9, vz: E.via[1] + (k % 3) * 0.45,
    };
  };
  const make = (faction, id, name, title, voice, look, i, vs, side, barks) => {
    const p0 = fightSlotPos(i, side);
    const truce = FIGHT.truce[faction][i];
    const seat = TOWER_SEATS[id];
    const L = lane(id);
    out.push({
      id, name, title, kind: 'man', voice, dialogue: faction === 'fasole' ? 'fasolist' : 'ciupercist', barks, barkEvery: 35,
      look,
      schedule: [
        { cond: () => !!G.flags.boilingGathered, cell: 'exterior', x: truce[0], z: truce[1], faceTo: CAUL, pose: 'batRest' },
        {
          cond: fightDay, from: FIGHT_TIME.set, to: FIGHT_TIME.to, cell: 'exterior', popR: 6, yaw: p0.yaw,
          fight: { pair: i, side, vs, out: [[L.vx, L.vz], [L.mx, L.mz], [L.x, L.z]] },
          get x() { return lateIn() ? p0.x : L.x; }, get z() { return lateIn() ? p0.z : L.z; }, get pose() { return lateIn() ? 'batRest' : 'stand'; },
          get path() { return lateIn() ? null : [[L.mx, L.mz, 0.05], [L.vx, L.vz, 0.05], [p0.x, p0.z, 999, 'batRest', p0.yaw]]; },
          onApply: (n) => { n._inFight = lateIn(); },
        },
        { from: 8, to: 22, cell: seat[0], x: seat[1], z: seat[2], face: seat[3], pose: seat[4], prop: seat[4] === 'batRest' ? undefined : 'none' },
        { from: 22, to: 8, cell: seat[0], x: seat[1], z: seat[2], hidden: true },
      ],
      noTurn: true,
      update: (npc) => fighterUpdate(npc),
    });
  };
  const bean = (extra) => ({ sex: 'm', hat: 'bandana', hatColor: 0x2f7a2a, hatBand: 0xf2ead2, legs: { kind: 'tracksuit', color: 0x2a3a22 }, shoes: 'rubber', mouth: 'frown', brows: 'angry', prop: 'bat', batColor: 0xc8a066, gripColor: 0x2f7a2a, ...extra });
  const mush = (extra) => ({ sex: 'm', hat: 'mushroomCap', hatColor: 0x86552a, hatBand: 0xe8dcbc, legs: { color: 0x4a3420 }, shoes: 'shoes', shoeColor: 0x3a2a1a, mouth: 'frown', brows: 'angry', prop: 'bat', batColor: 0x8a5a2a, gripColor: 0x3a2a1a, ...extra });
  const BB = ['FASOLEA!', 'Pentru Moș Bob!', 'Iahnie! IAHNIE!'], MB = ['CIUPERCA!', 'Pentru pădure!', 'Hrib! HRIB!'];
  make('fasole', 'fasolica', 'Fasolică', 'Zacuscar de Fasole', 1.12, bean({ skin: SKIN[0], hair: 0x6a4a2a, hairStyle: 'short', top: { kind: 'tracksuit', color: 0x3a7a2a, sleeves: 0x3a7a2a } }), 0, 'galbior', -1, BB);
  make('fasole', 'iahnie', 'Costică Iahnie', 'Zacuscar de Fasole', 0.9, bean({ skin: SKIN[2], hair: 0x2a2a2a, hairStyle: 'short', moustache: 'big', body: 'fat', belly: true, top: { kind: 'shirt', color: 0xf2ead2, sleeves: 0xf2ead2 }, vest: 0x2f6a2a }), 1, 'ghebe', -1, BB);
  make('fasole', 'pastaie', 'Mitruț Păstaie', 'Zacuscar de Fasole', 1.0, bean({ skin: SKIN[1], hair: 0x8a6a3a, hairStyle: 'wild', beard: 'stubble', beardColor: 0x6a4a2a, body: 'thin', top: { kind: 'jacket', color: 0x4a6a2a, color2: 0xf2ead2 } }), 2, 'zbarciog', -1, BB);
  make('ciuperci', 'galbior', 'Gălbior', 'Zacuscar de Ciuperci', 1.15, mush({ skin: SKIN[3], hair: 0xc89a3a, hairStyle: 'short', top: { kind: 'shirt', color: 0xe8d8a8, sleeves: 0xe8d8a8 }, vest: 0x6a4420 }), 0, 'fasolica', 1, MB);
  make('ciuperci', 'ghebe', 'Ghebe', 'Zacuscar de Ciuperci', 0.88, mush({ skin: SKIN[4], hair: 0x3a2a1a, hairStyle: 'short', beard: 'long', beardColor: 0x3a2a1a, body: 'fat', top: { kind: 'jacket', color: 0x6a4420, color2: 0xe8dcbc } }), 1, 'iahnie', 1, MB);
  make('ciuperci', 'zbarciog', 'Zbârciog', 'Zacuscar de Ciuperci', 1.02, mush({ skin: SKIN[2], hair: 0x5a3a1a, hairStyle: 'short', moustache: 'thin', wrinkles: true, body: 'thin', top: { kind: 'shirt', color: 0xd8c8a0, sleeves: 0xd8c8a0 }, vest: 0x86552a }), 2, 'pastaie', 1, MB);
  // the Grand ones: at their stands while the clans fight, at the heads of their tables the
  // rest of the time
  const leader = (faction, id, name, title, voice, look, cellId, seat) => {
    const truce = FIGHT.truce[faction][3];
    const S = STANDS[faction], Vd = S.vendor, L = lane(id);
    // round the back of the stands to the counter (and at one, the same way back)
    const behind = faction === 'fasole' ? [[-9.9, -18.7, 0.05], [-12.7, -18.6, 0.05]] : [[-9.4, -18.25, 0.05]];
    const home = [...behind].reverse().map(([x, z]) => [x, z]).concat([[L.vx, L.vz], [L.mx, L.mz], [L.x, L.z]]);
    out.push({
      id, name, title, kind: 'man', voice, barkEvery: 45,
      barks: faction === 'fasole' ? ['FA-SO-LEA!', 'History is a bean. It grows slowly, then all at once.'] : ['CIU-PER-CA!', 'The mushroom sees everything.'],
      look,
      schedule: [
        { cond: () => !!G.flags.boilingGathered, cell: 'exterior', x: truce[0], z: truce[1], faceTo: CAUL, pose: 'banner' },
        {
          cond: fightDay, from: FIGHT_TIME.set, to: FIGHT_TIME.to, cell: 'exterior', popR: 6, leader: true, stand: faction, out: home, prop: 'none', faceTo: [Vd.x, Vd.z + 4],
          get x() { return lateIn() ? Vd.x : L.x; }, get z() { return lateIn() ? Vd.z : L.z; }, get pose() { return lateIn() ? 'hips' : 'stand'; },
          get path() { return lateIn() ? null : [[L.mx, L.mz, 0.05], [L.vx, L.vz, 0.05], ...behind, [Vd.x, Vd.z, 999, 'hips', 0]]; },
        },
        { from: 8, to: 23, cell: cellId, x: seat[0], z: seat[1], face: seat[2], pose: 'sitDrink', prop: 'none' },
        { from: 23, to: 8, cell: cellId, x: seat[0], z: seat[1], face: seat[2], pose: 'sit', hidden: true },
      ],
      noTurn: true,
      update: (npc) => leaderUpdate(npc),
    });
  };
  leader('fasole', 'fasolar', 'Teofil Fasolescu', 'Marele Fasolar · Turnul Fasolei', 0.8, { sex: 'm', scale: 1.04, skin: SKIN[1], hair: 0x9a9a9a, hairStyle: 'short', hat: 'bandana', hatColor: 0x2f7a2a, hatBand: 0xf2ead2, moustache: 'walrus', moustacheColor: 0xa8a8a8, brows: 'heavy', browColor: 0x9a9a9a, wrinkles: true, nose: 'big', top: { kind: 'coat', color: 0x2f5a2a, color2: 0xf2ead2 }, legs: { color: 0x2a3a22 }, shoes: 'rubber', body: 'fat', belly: true, mouth: 'frown', prop: 'banner', banner: 'fasole' }, 'tower_fasole', [-0.52, 0.2, 'E']);
  leader('ciuperci', 'hribu', 'Nea Hribu', 'Marele Ciupercar · Turnul Ciupercii', 0.74, { sex: 'm', scale: 1.02, skin: SKIN[2], hair: 0x5a3a1a, hairStyle: 'long', hat: 'mushroomCap', hatColor: 0x86552a, hatBand: 0xe8dcbc, beard: 'long', beardColor: 0x6a4a2a, moustache: 'big', moustacheColor: 0x6a4a2a, brows: 'heavy', wrinkles: true, top: { kind: 'coat', color: 0x6a4420, color2: 0xe8dcbc }, legs: { color: 0x3a2a1a }, shoes: 'shoes', shoeColor: 0x2a1a10, mouth: 'frown', prop: 'banner', banner: 'ciuperci' }, 'tower_ciuperci', [-0.8, -0.3, 'E']);
  return out;
}

// Feri stands beside the bench, never on it: he says benches are for customers.
function feriSpot(b) {
  const dx = b.faceTo[0] - b.x, dz = b.faceTo[1] - b.z, l = Math.hypot(dx, dz) || 1;
  return [b.x + (dz / l) * 1.25 + (dx / l) * 0.5, b.z - (dx / l) * 1.25 + (dz / l) * 0.5];
}

