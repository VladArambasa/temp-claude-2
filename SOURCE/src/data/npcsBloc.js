// THE PEOPLE OF BLOC A1, SCARA A (1.2.0), and their days. Eight flats (world/bloc.js: FLATS):
//   1 Doamna Rozalia Croitoru, administrator of the Asociația de Proprietari since 1991;
//   2 Colonelul (r.) Traian Pârvu, on a chair by the door from seven to nine, with the register;
//   3 Nea Ghiță and Tanti Saveta Pop, whose Sorin is in Stuttgart;
//   4 Inginerul Bujor Mănescu, chief engineer of the Combinat until it stopped;
//   5 Marius, Andreea and Darius Stoica, back from Valencia;
//   6 Nea Zenovie Porumbaru, postman of the commune for thirty-three years, and his pigeons;
//   7 Domnul Vânătoru and the Liga Anti-Roșie (data/npcs.js; his evenings and nights are here now);
//   8 Domnul Iosif Radu, YO2-IR, who talks to Australia at three in the morning.
// The yard in front of the bloc by day (the benches, the Colonel's chair, the bloc's table, the carpet rack,
// Marius's car), the flats in the evening, a bed at night; the shop in the morning; every Sunday the Liturgy
// (entities/spawn.js), and every Tuesday at five the meeting of the Asociație, in front of the door.
import { G } from '../game.js';
import { BLOC_YARD as Y, SPOTS, FLATS, ROOF_SPOTS, flatOfPerson } from '../world/bloc.js';

const F = () => G.flags;
const hour = () => (G.clock ? G.clock.hours : 12);
const wd = () => ((G.clock?.day ?? 1) % 7);              // day 1 is a Tuesday
const SKIN = [0xe2b496, 0xd8a688, 0xc89a7a, 0xe8c0a0, 0xd0a080];

// ---------------------------------------------------------------- the Tuesday meeting
// five to five until a quarter past, every Tuesday since 1991, in front of the door
export const MEETING = { from: 16.95, to: 17.3 };
export const meetingNow = () => wd() === 1 && hour() >= MEETING.from && hour() < MEETING.to;
// who comes: the administrator and the Colonel, always; the others once the bloc sits at the village's table
// (questsBloc.js: sedintaBloc, A), or once their flat has said it will come (sb_ap<n>), or for the PLM's vote
export const ALWAYS = ['rozalia', 'parvu'];
export function attends(pid) {
  const f = F();
  if (ALWAYS.includes(pid)) return true;
  if (f.blocTable || f.blocAdmin) return pid !== 'darius';
  const fl = flatOfPerson(pid);
  if (!fl || pid === 'darius') return false;
  if (G.quests?.isActive('sedintaBloc') && f['sb_ap' + fl.n]) return true;
  if (G.quests?.isActive('votulBlocului') && f.vbMeeting && (f['vb_debt_' + fl.owner] || pid === 'bujor' || pid === 'vanatoru')) return true;
  return false;
}
// where they stand: an arc in front of Doamna Rozalia (the engineer and Domnul Vânătoru at its two ends)
const ARC = ['bujor', 'ghita', 'saveta', 'marius', 'andreea', 'zenovie', 'iosif', 'vanatoru'];
export function meetSpot(pid) {
  if (pid === 'rozalia') return { x: Y.meet.x, z: Y.meet.z, face: 'W' };
  if (pid === 'parvu') return { x: Y.chair.x, z: Y.chair.z, face: 'W' };
  const i = Math.max(0, ARC.indexOf(pid)), a = (-70 + i * 20) * Math.PI / 180, r = 1.8;
  const x = Y.meet.x - r * Math.cos(a), z = Y.meet.z + r * Math.sin(a);
  return { x, z, faceTo: [Y.meet.x, Y.meet.z] };
}
function meetSlot(pid, extra = {}) {
  const s = meetSpot(pid);
  return { cond: () => meetingNow() && attends(pid), from: MEETING.from, to: MEETING.to, cell: 'exterior', x: s.x, z: s.z, ...(s.faceTo ? { faceTo: s.faceTo } : { face: s.face }), pose: 'stand', popR: 6, meeting: true, ...extra };
}
// a flat's own spot (flat coordinates), and a night in it
const home = (n, spot, o = {}) => ({ cell: 'bloc_ap' + n, x: spot.x, z: spot.z, face: spot.face, pose: spot.pose, ...o });
const asleep = (n) => ({ cell: 'bloc_ap' + n, x: SPOTS.bed.x, z: SPOTS.bed.z, face: 'E', pose: 'stand', hidden: true });
// the yard: the benches (two seats each), the bloc's table (four), the shop's floor
const benchSeat = (b, k) => ({ cell: 'exterior', x: b.x, z: b.z + (k ? 0.45 : -0.45), face: 'W', pose: 'sit' });
const tableSeat = (side) => {
  const T = Y.table;
  const S = { N: [0, -0.75, 'S'], S: [0, 0.75, 'N'], W: [-1.0, 0, 'E'], E: [1.0, 0, 'W'] }[side];
  return { cell: 'exterior', x: T.x + S[0], z: T.z + S[1], face: S[2], pose: 'sit' };
};
const shop = (x, z = 3.7) => ({ cell: 'shop', x, z, face: 'N', pose: 'stand' });
// Nea Zenovie's pigeons: on his balcony, or on the roof once they have moved there
const pigeonSpot = () => {
  if (F().porumbeiTerasa) { const s = ROOF_SPOTS.zenovie(); return { cell: 'exterior', x: s.x, z: s.z, y: s.y, faceTo: s.faceTo, pose: 'work' }; }
  return { cell: 'bloc_ap6', x: -1.6, z: 4.62, face: 'S', pose: 'work' };
};

// ---------------------------------------------------------------- the people
export const BLOC_NPCS = [
  {
    id: 'rozalia', name: 'Doamna Rozalia', title: 'Administrator · Asociația de Proprietari Bloc A1', kind: 'woman', voice: 1.22,
    look: { sex: 'f', skin: SKIN[3], hair: 0xc8b89a, hairStyle: 'perm', glasses: true, brows: 'normal', wrinkles: true, top: { kind: 'cardigan', color: 0x6a3a5a }, legs: { kind: 'skirt', color: 0x3a3a42 }, shoes: 'shoes', shoeColor: 0x3a2a2a, mouth: 'neutral' },
    barks: () => (F().blocTable
      ? ['Eight flats. Eight! I wrote it in the register in red, and then in blue, because red is for debts.', 'Tuesday at five. Everybody comes now. I have to bring chairs.', 'The intercom, the bulb, the pigeons — all minuted. Minuted!']
      : ['Tuesday. Five o\'clock. In front of the door. Attendance compulsory.', 'Thirty-five years I have kept that register. Nobody has ever asked to see it, except the Colonel, every day.', 'Ap. 3 owes for the water since 2003. I do not say it to shame them. I say it so it is said.', 'A bloc is a family that did not choose each other. With a register.']),
    barkEvery: 50,
    schedule: [
      meetSlot('rozalia', { prop: 'book' }),
      { from: 8, to: 12, ...benchSeat(Y.benchN, 0) },
      { from: 12, to: 14, ...home(1, SPOTS.stove) },
      { from: 14, to: 19, ...benchSeat(Y.benchN, 0) },
      { from: 19, to: 22, ...home(1, SPOTS.sofa) },
      { from: 22, to: 8, ...asleep(1) },
    ],
  },
  {
    id: 'parvu', name: 'Colonelul Pârvu', title: 'Col. (r.) · Ap. 2 · Registrul de Intrări-Ieșiri', kind: 'man', voice: 0.78,
    look: { sex: 'm', skin: SKIN[1], hair: 0xd8d8d8, hairStyle: 'short', hat: 'cap', hatColor: 0x4a5a3a, moustache: 'thin', moustacheColor: 0xd8d8d8, brows: 'heavy', browColor: 0xc8c8c8, wrinkles: true, top: { kind: 'jacket', color: 0x4a5a3a, color2: 0xd8d0c0 }, legs: { color: 0x3a3a32 }, shoes: 'shoes', shoeColor: 0x141414, body: 'thin', mouth: 'frown', prop: 'book' },
    barks: ['Name. Flat. Reason.', 'Entered, fourteen thirty-two. Noted.', 'Procedure is procedure. The rest is opinion.', 'In 1997 I did not sign. I would not sign again. I might sign now.', 'The bulb of the second floor: out since 2011, nineteen hundred and some days. Noted daily.'],
    barkEvery: 60,
    schedule: [
      { from: 7, to: 21, cell: 'exterior', x: Y.chair.x, z: Y.chair.z, face: 'W', pose: 'sit', prop: 'book' },
      { from: 21, to: 7, ...asleep(2) },
    ],
  },
  {
    id: 'ghita', name: 'Nea Ghiță', title: 'Ap. 3 · Strungar la Combinat (pensionar)', kind: 'man', voice: 1.0,
    look: { sex: 'm', skin: SKIN[2], hair: 0x9a9a9a, hairStyle: 'bald', hat: 'beret', hatColor: 0x2a2a3a, moustache: 'big', moustacheColor: 0x8a8a8a, brows: 'heavy', top: { kind: 'shirt', color: 0x8a9aaa }, vest: 0x5a4a3a, legs: { color: 0x4a4a52 }, shoes: 'slippers', shoeColor: 0x5a3a2a, body: 'fat', belly: true, mouth: 'smile' },
    barks: ['Sorin is coming at Christmas. He said.', 'Six-five. Six-five! Bujor, you count the dice like an engineer.', 'The television is too good to open. When Sorin comes, he will open it.', 'Forty years at the lathe. Now I turn the dice.'],
    barkEvery: 55,
    schedule: [
      meetSlot('ghita'),
      { from: 8, to: 9.5, ...shop(1.5, 3.7) },
      { from: 9.5, to: 12, ...tableSeat('N') },
      { from: 12, to: 14, ...home(3, SPOTS.kitchenTable) },
      { from: 14, to: 19, ...tableSeat('N') },
      { from: 19, to: 22, ...home(3, SPOTS.armchair) },
      { from: 22, to: 8, ...asleep(3) },
    ],
  },
  {
    id: 'saveta', name: 'Tanti Saveta', title: 'Ap. 3 · Bucătăreasă la cantina Combinatului (pensionară)', kind: 'woman', voice: 1.3,
    look: { sex: 'f', skin: SKIN[0], hair: 0x7a1a2a, hairStyle: 'perm', brows: 'normal', cheeks: true, top: { kind: 'shirt', color: 0x3a6a5a }, legs: { kind: 'skirt', color: 0x2a2a3a }, apron: 0xd8e8f0, shoes: 'slippers', shoeColor: 0x7a3a4a, body: 'fat', mouth: 'smile' },
    barks: ['Have you eaten? Come up, I have sarmale. There are always sarmale.', 'Five o\'clock is Tânăr și Neliniștit. Since 1995. I am not missing it for a meeting.', 'My tomatoes are for eating with salt, not for zacuscă. Tell that to the seventh floor. The third floor. Him.', 'Sorin sends money for the television. We put it by for the water. We will pay. In time.'],
    barkEvery: 50,
    schedule: [
      meetSlot('saveta'),
      { from: 8.5, to: 11, ...benchSeat(Y.benchN, 1) },
      { from: 11, to: 14, ...home(3, SPOTS.stove) },
      { from: 14, to: 16.9, ...benchSeat(Y.benchN, 1) },
      { from: 16.9, to: 22, ...home(3, SPOTS.sofa) },
      { from: 22, to: 8.5, ...asleep(3) },
    ],
  },
  {
    id: 'bujor', name: 'Inginerul Bujor', title: 'Ap. 4 · Inginer-Șef al Combinatului (1979–1991)', kind: 'man', voice: 0.95,
    look: { sex: 'm', skin: SKIN[0], hair: 0xe4e4e4, hairStyle: 'short', glasses: true, brows: 'heavy', browColor: 0xd0d0d0, wrinkles: true, top: { kind: 'suit', color: 0x5a5a62, color2: 0xe8e4d8, tie: 0x2a3a5a }, legs: { color: 0x4a4a52 }, shoes: 'shoes', shoeColor: 0x1a1a1a, body: 'thin', mouth: 'neutral', prop: 'newspaper' },
    barks: ['Four million jars a year. On paper. The paper was right; the year was wrong.', 'Everything can be calculated. Pigeons too. Especially pigeons.', 'The slab of this roof is fourteen centimetres. I know because I did not design it.', 'Forty watts. The wiring of 1981 does not know about sixty.'],
    barkEvery: 60,
    schedule: [
      meetSlot('bujor', { prop: 'none' }),
      { from: 7.5, to: 9.5, cell: 'exterior', x: 202.6, z: 28.6, face: 'E', pose: 'arms', prop: 'none' },
      { from: 9.5, to: 10.5, ...shop(-1.5, 3.8), prop: 'none' },
      { from: 10.5, to: 12.5, cell: 'bloc_ap4', x: -0.9, z: 2.72, face: 'S', pose: 'desk', prop: 'none' },
      { from: 12.5, to: 18.5, ...tableSeat('E') },
      { from: 18.5, to: 22, ...home(4, SPOTS.armchair) },
      { from: 22, to: 7.5, ...asleep(4) },
    ],
  },
  {
    id: 'marius', name: 'Marius', title: 'Ap. 5 · Întors din Valencia', kind: 'man', voice: 1.08,
    look: { sex: 'm', skin: SKIN[2], hair: 0x2a1a10, hairStyle: 'short', beard: 'stubble', beardColor: 0x2a1a10, brows: 'normal', top: { kind: 'shirt', color: 0xf2f2f0 }, legs: { color: 0x2a2a3a }, shoes: 'shoes', shoeColor: 0xe8e8e8, mouth: 'smile', prop: 'none' },
    barks: ['Fifteen years of «Rumano» and now I am «the one from Spain». In my own bloc.', 'In Valencia the bulbs work. The bulbs work everywhere. Except on our floor.', 'I fix cars. Unofficially. Costel says officially I am stealing his customers.', 'Darius! Not in the road!'],
    barkEvery: 55,
    schedule: [
      meetSlot('marius'),
      { from: 8, to: 9, ...home(5, SPOTS.kitchenTable) },
      { from: 9, to: 13, cell: 'exterior', x: Y.car.x, z: Y.car.z + 2.45, face: 'N', pose: 'work', prop: 'wrench' },
      { from: 13, to: 14, ...home(5, SPOTS.kitchenTable) },
      { from: 14, to: 18, cell: 'exterior', x: Y.car.x, z: Y.car.z + 2.45, face: 'N', pose: 'work', prop: 'wrench' },
      { from: 18, to: 22, ...home(5, SPOTS.sofa, { x: -1.4 }) },
      { from: 22, to: 8, ...asleep(5) },
    ],
  },
  {
    id: 'andreea', name: 'Andreea', title: 'Ap. 5 · Întoarsă din Valencia', kind: 'woman', voice: 1.36,
    look: { sex: 'f', skin: SKIN[3], hair: 0x3a2210, hairStyle: 'bun', brows: 'normal', top: { kind: 'shirt', color: 0xd85a6a }, legs: { color: 0x2a2a3a }, shoes: 'shoes', shoeColor: 0xe8e8e8, mouth: 'smile' },
    barks: ['Darius is afraid of the second floor. So am I, a little.', 'In Spain I cleaned for a family with three of everything. Here I beat one carpet. It is a holiday.', 'Mioara — the watchman\'s wife — cleaned for the same family. I have something of hers to give him. I keep not giving it.', 'We came back for my mother. Then we stayed for the bloc. Do not ask me why.'],
    barkEvery: 55,
    schedule: [
      meetSlot('andreea'),
      { from: 8, to: 10, cell: 'exterior', x: Y.rack.x, z: Y.rack.z + 0.75, face: 'N', pose: 'beat' },
      { from: 10, to: 13, ...home(5, SPOTS.stove) },
      { from: 13, to: 18, ...benchSeat(Y.benchS, 0) },
      { from: 18, to: 22, ...home(5, SPOTS.kitchenTable) },
      { from: 22, to: 8, ...asleep(5) },
    ],
  },
  {
    id: 'darius', name: 'Darius', title: 'Ap. 5 · Șase Ani și Jumătate', kind: 'child', voice: 1.85,
    look: { sex: 'm', scale: 0.62, skin: SKIN[3], hair: 0x3a2210, hairStyle: 'wild', top: { kind: 'tracksuit', color: 0xf07a1a, sleeves: 0xf07a1a }, legs: { kind: 'tracksuit', color: 0x2a3a6a }, shoes: 'shoes', shoeColor: 0xe8e8e8, mouth: 'smile' },
    barks: ['¡Hola! I mean: bună ziua.', 'The second floor has a monster. Mama says it is a bulb.', 'Nea Zenovie\'s pigeons know where they live. I knew where I lived in Spain too.', 'Have you got a ball? Mine went on the roof.'],
    barkEvery: 45,
    schedule: [
      { from: 9, to: 12, cell: 'exterior', x: Y.play.x, z: Y.play.z, face: 'E', pose: 'cheer' },
      { from: 12, to: 13, ...home(5, SPOTS.kitchenTable, { x: 1.62, z: 3.25 }) },
      { from: 13, to: 19, cell: 'exterior', x: Y.play.x, z: Y.play.z, face: 'E', pose: 'cheer' },
      { from: 19, to: 21, ...home(5, SPOTS.sofa, { x: -0.35 }) },
      { from: 21, to: 9, cell: 'bloc_ap5', x: -2.0, z: 1.2, face: 'E', pose: 'stand', hidden: true },
    ],
  },
  {
    id: 'zenovie', name: 'Nea Zenovie', title: 'Ap. 6 · Columbofil · Poștașul Comunei (1971–2004)', kind: 'man', voice: 0.9,
    look: { sex: 'm', skin: SKIN[4], hair: 0x8a8a8a, hairStyle: 'short', hat: 'cap', hatColor: 0x2a3a5a, moustache: 'walrus', moustacheColor: 0x9a9a9a, brows: 'heavy', wrinkles: true, top: { kind: 'jacket', color: 0x3a4a6a, color2: 0xd8d0c0 }, legs: { color: 0x3a3a42 }, shoes: 'rubber', mouth: 'smile', prop: 'none' },
    barks: () => (F().porumbeiTerasa
      ? ['On the roof they can see the whole valley. Thirty of them, and the Combinat, and Cucuieții, where the races start.', 'The engineer calculated them. Every gram. Fifty-two kilos a square metre. They have never been so respected.']
      : ['Thirty voyagers. Fulgerul flew from Cucuieții in forty-one minutes, in 1986. The bus takes two hours.', 'A pigeon always comes home. A postman, mostly.', 'The engineer says my pigeons dirty his balcony. His balcony is under mine. That is not my fault; that is architecture.', 'In 1995 no stamps came. I kept the letters. I still have them. A letter without a stamp is a request.']),
    barkEvery: 55,
    schedule: [
      meetSlot('zenovie'),
      { from: 7, to: 8.5, get cell() { return pigeonSpot().cell; }, get x() { return pigeonSpot().x; }, get z() { return pigeonSpot().z; }, get y() { return pigeonSpot().y; }, get face() { return pigeonSpot().face; }, get faceTo() { return pigeonSpot().faceTo; }, pose: 'work' },
      { from: 8.5, to: 12, ...tableSeat('W') },
      { from: 12, to: 17, ...home(6, SPOTS.armchair) },
      { from: 17, to: 19, get cell() { return pigeonSpot().cell; }, get x() { return pigeonSpot().x; }, get z() { return pigeonSpot().z; }, get y() { return pigeonSpot().y; }, get face() { return pigeonSpot().face; }, get faceTo() { return pigeonSpot().faceTo; }, pose: 'work' },
      { from: 19, to: 22, ...home(6, SPOTS.kitchenTable) },
      { from: 22, to: 7, ...asleep(6) },
    ],
  },
  {
    id: 'iosif', name: 'Domnul Iosif', title: 'Ap. 8 · Radioamator YO2-IR · Radioficarea (1974–1999)', kind: 'man', voice: 1.04,
    look: { sex: 'm', skin: SKIN[0], hair: 0x6a6a6a, hairStyle: 'wild', glasses: true, brows: 'normal', top: { kind: 'cardigan', color: 0x5a6a5a }, legs: { color: 0x3a3a3a }, shoes: 'slippers', shoeColor: 0x4a3a2a, body: 'thin', mouth: 'neutral' },
    barks: () => (F().interfonOk
      ? ['The intercom works. The relay is the relay of 1997. It was always going to work. It only needed paying.', 'CQ, CQ, de YO2-IR. Last night: Australia, Finland, and a man in Cucuieții who wanted to talk about the bus.']
      : ['Forty thousand lei. 1997. I do not want the money. I want it paid.', 'CQ, CQ, de YO2-IR. Last night: Australia, Finland, and a man in Cucuieții who wanted to talk about the bus.', 'The Colonel is right about procedure. That is what makes him unbearable.', 'Everything since 1989 is on tape. The Revolution on two cassettes. The penalties of 1994 on one, which I do not play.']),
    barkEvery: 60,
    schedule: [
      meetSlot('iosif'),
      { from: 23, to: 3, cell: 'bloc_ap8', x: -0.65, z: 3.05, face: 'S', pose: 'desk' },
      { from: 3, to: 10, cell: 'bloc_ap8', x: SPOTS.bed.x, z: SPOTS.bed.z, face: 'E', pose: 'stand', hidden: true },
      { from: 10, to: 11, ...shop(-0.5, 3.9) },
      { from: 11, to: 12, cell: 'bloc_ap8', x: -0.65, z: 3.05, face: 'S', pose: 'desk' },
      { from: 12, to: 18.5, ...tableSeat('S') },
      { from: 18.5, to: 23, cell: 'bloc_ap8', x: -0.65, z: 3.05, face: 'S', pose: 'desk' },
    ],
  },
];

// Domnul Vânătoru lives in Ap. 7: his evenings painting placards there, his nights, his meeting
// (data/npcs.js has his Saturday and his bench; spawn.js puts these in front of his own schedule)
export function blocSlots(id) {
  if (id === 'vanatoru') {
    return [
      meetSlot('vanatoru'),
      { cond: () => F().protestBroken === G.clock?.day && hour() >= 9 && hour() < 22, cell: 'bloc_ap7', x: -1.1, z: 2.62, face: 'S', pose: 'work' },
      { from: 18, to: 22, cell: 'bloc_ap7', x: -1.1, z: 2.62, face: 'S', pose: 'work' },
      { from: 22, to: 9, ...asleep(7) },
    ];
  }
  return [];
}
void FLATS;
