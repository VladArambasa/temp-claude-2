// Dialogues for Taxi Caxi (both its drivers, at the wheel and at the inn) and for its
// owner, Părintele Haralambie Hornescu, who serves the Liturgy on Sundays.
import { G } from '../game.js';
import { TAXI_DESTS, TAXI_GROUPS } from '../world/taxiNet.js';
import { taxiDriverId, taxiNight, taxiDest } from '../entities/taxi.js';
import { massOn, isSunday } from '../systems/mass.js';

const NAME = { mache: 'Mache', gelu: 'Gelu' };
const other = (id) => (id === 'mache' ? 'gelu' : 'mache');
let pick = null;                     // the destination being asked about

// can he take you there from where the taxi stands? (the secret shrine only once you know it)
const known = (d) => !d.secret || !!G.discovered?.[d.id];

export const DIALOGUES_SUNDAY = {
  // ------------------------------------------------------------------ TAXI CAXI (Mache, Gelu)
  taxi: {
    start: (c) => {
      const n = c.npc;
      if (n.slot?.mass) return 'church';
      if (!n.slot?.taxi) return n.id === 'mache' ? 'innM' : 'innG';
      if (c.G.taxi?.riding) return 'riding';
      return taxiNight() && n.st.pose === 'sleep' ? 'woken' : 'hub';
    },
    bye: 'Another time.',
    speakerTitle: (c) => (c.npc.slot?.taxi ? 'Taxi Caxi · at the wheel today' : 'Taxi Caxi · day off'),
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.npc.id === 'mache'
          ? ['Taxi Caxi! Where to? Anywhere on the map. Except the bandits.', '(He wipes the windscreen with his sleeve, which makes it worse.) Taxi Caxi, at your service. Where are we going?', 'Get in, get in. The meter is running. The meter is always running. It says «LEI».']
          : ['Taxi Caxi, good day. Where can I take you?', '(He pats the dashboard.) She is warm, she is ready, she is the Părinte\'s. Where to?', 'Gelu Ambreiaj, Taxi Caxi. Anywhere with a road. And a few places without.']),
        options: [
          ...TAXI_GROUPS.map(([g, label]) => ({ id: 'g_' + g, text: label + '…', next: 'g_' + g })),
          { text: 'How much does it cost?', next: 'price' },
          { text: 'Can I telephone you?', next: 'phone' },
          { text: 'Whose taxi is this?', next: 'owner' },
          { text: 'And to Peștera Cepei?', next: 'cave' },
        ],
      },
      ...Object.fromEntries(TAXI_GROUPS.map(([g, label]) => ['g_' + g, {
        text: (c) => `${label}. Where exactly?${taxiNight() ? ' (At night it is double. The Lord sleeps; the meter does not.)' : ''}`,
        options: (c) => [
          ...TAXI_DESTS.filter((d) => d.group === g && known(d)).map((d) => {
            const q = c.G.taxi?.quote(d.id);
            const label = q && !q.here ? `${d.name} — ${c.fmt(q.fare)}` : d.name;
            return { id: 'to_' + d.id, text: label, cond: () => !!q && !q.here, action: () => { pick = d.id; }, next: 'confirm' };
          }),
          { id: 'back', text: 'Somewhere else…', next: 'hub' },
        ],
      }])),
      confirm: {
        text: (c) => {
          const q = c.G.taxi?.quote(pick);
          if (!q) return 'There? No road goes there. Not even a provisional one.';
          const night = taxiNight() ? ' Night rate.' : '';
          return `${q.dest.name}: ${c.fmt(q.fare)}.${night} ${c.npc.id === 'mache' ? 'We go?' : 'Shall we?'}`;
        },
        options: [
          {
            id: 'go', text: (c) => `Let's go. (Pay ${c.fmt(c.G.taxi?.quote(pick)?.fare || 0)})`,
            cond: (c) => !!c.G.taxi?.quote(pick) && c.money() >= (c.G.taxi.quote(pick).fare || 0),
            action: (c) => {
              const q = c.G.taxi.quote(pick);
              if (!q || !c.pay(q.fare)) return;
              c.G.audio?.play('coins');
              c.end();
              setTimeout(() => c.G.taxi.hire(q.dest.id), 60);
            },
          },
          { id: 'poor', text: 'I do not have that much.', cond: (c) => c.money() < (c.G.taxi?.quote(pick)?.fare || 0), next: 'poor' },
          { id: 'no', text: 'Somewhere else.', next: 'hub' },
        ],
      },
      poor: { text: ['Then walk. Walking is healthy. The Părinte says so, and he takes the taxi.', 'No money, no meter. The bus is five thousand, if you can wait two hours.'], next: 'hub' },
      phone: { text: (c) => `555-2222. The telephone goes with the car: whoever drives has it in his pocket${c.npc.id === 'mache' ? ', next to the sandwich' : ''}. Call from wherever you are, and I come to the nearest road and wait. Coming is free. The meter starts when you get in.`, next: 'hub' },
      price: { text: 'Five thousand to start, and forty lei the metre. From eleven at night to six in the morning, double. The Părinte says it is a Christian price. I say it is a price.', next: 'hub' },
      owner: {
        text: (c) => `Părintele Haralambie's. Taxi Caxi: one Dacia, two drivers — me and ${NAME[other(c.npc.id)]}. One day me, one day him, from six to six. The one who is not driving is at the inn. That is the rule. The Părinte made it, we keep it, especially the part with the inn.`,
        options: [{ text: 'And who drives tomorrow?', next: 'tomorrow' }, { text: 'I see.', next: 'hub' }],
      },
      cave: { text: 'Peștera Cepei? The bandits\' camp? No. I do not go there, the Părinte does not go there, and the clutch does not go there either, if you ask it.', next: 'hub' },
      tomorrow: {
        text: (c) => {
          const t = taxiDriverId(c.G.clock.abs() + 24);
          return t === c.npc.id ? 'Tomorrow? Me again? No. Tomorrow is me only if today is not. …It is me tomorrow? Then today is a mistake. Get in anyway.' : `Tomorrow, ${NAME[t]}. Pray you have nowhere to go tomorrow.`;
        },
        next: 'hub',
      },
      woken: {
        text: (c) => (c.npc.id === 'mache' ? 'Hrr… wha— a client! Good evening. At night it is double, you know. I sleep double too.' : '(He wakes with both hands already on the wheel.) Taxi Caxi. Night rate. Where to?'),
        next: 'hub',
      },
      riding: { text: 'We are on our way. Look out of the window. It is included in the price.', end: true },
      church: { text: ['(whispers) Shh. I am at the Liturgy. I mean, I am here. The taxi is outside, with the other one.', '(He sways gently, like a candle in a draught.) (whispers) Doamne-ajută. Is it twelve yet?'], end: true },
      // ---- the one who is not driving, at the inn
      innM: {
        text: ['Zzz… not today… today is Gelu… zzz… five thousand to start…', '(Asleep on the table, one hand on an imaginary gear stick.) Zzz… third… third… zzz…'],
        options: [{ text: 'Wake him up.', next: 'innM2' }, { text: 'Let him sleep.', end: true }],
      },
      innM2: {
        text: (c) => `Wha—? Is it the elections? …No? Today I do not drive. Today ${NAME[taxiDriverId()] === 'Mache' ? 'is a mistake' : 'Gelu drives, at the stand by the church'}. Tomorrow I drive. Today I sleep. It is also work, if you do it properly.`,
        end: true,
      },
      innG: {
        text: ['My day off. Tomorrow I drive. Today, Mache drives. Pray for your bones.', '(He raises his glass to you.) Noroc! The taxi is at the church, with Mache. I am at the inn, with my thoughts.'],
        options: [
          { text: 'Why don\'t you both drive?', next: 'both' },
          { text: 'Why "Ambreiaj"?', next: 'ambreiaj' },
          { text: 'Noroc.', end: true },
        ],
      },
      both: { text: 'One car, two drivers. If we both drove, where would we sit? One at the wheel, one at the inn. Balance. The Părinte calls it a fleet.', next: 'innG' },
      ambreiaj: { text: 'Because of the clutch. In 1994 I changed it myself, on the provisional road, in the rain, with a spoon. Since then we understand each other, the clutch and I. Mache does not understand it. That is why it screams.', next: 'innG' },
      bye: { text: ['Drum bun. On foot, I mean.', 'Come back when you have somewhere to go.'], end: true },
    },
  },

  // ------------------------------------------------------------------ PĂRINTELE HARALAMBIE HORNESCU
  haralambie: {
    start: (c) => (massOn() && c.npc.slot?.priest ? 'mass' : 'hub'),
    bye: 'Bless me, Părinte.',
    nodes: {
      mass: {
        text: ['(He does not stop. He blesses you in passing, without looking, with the precision of thirty years.) After the Liturgy, child. After.', '(The censer swings past your nose.) Not now. Now the Lord. Then you.'],
        end: true,
      },
      hub: {
        hub: true,
        text: (c) => (isSunday() && c.hour >= 12 && c.hour < 13.5
          ? ['Duminică binecuvântată! You were at the Liturgy? I saw you. I see everybody. That is the job.', 'Ah, the stranger. Did you stand through all of it? Good. Your knees will remember, and so will the Lord.']
          : ['Doamne-ajută, child. You are not from here: you stand like someone who has never queued at the Primărie.', 'Părintele Haralambie Hornescu. Parish priest of Borcanu de Jos, of Borcanu de Sus by bus, and owner of a fleet.', 'Ah. A new soul in the parish. Do you need a blessing, a confession or a taxi?']),
        options: [
          { text: 'A fleet?', next: 'fleet' },
          { text: 'When is the Liturgy?', next: 'when' },
          { text: 'Why does a priest own a taxi?', next: 'why' },
          { text: 'Tell me about your drivers.', next: 'drivers' },
          { text: 'Do you bless jars?', next: 'jars' },
          { text: 'What do you think of beans in zacuscă?', next: 'beans' },
        ],
      },
      fleet: { text: 'Taxi Caxi. One Dacia 1310, yellow, nineteen eighty-seven, blessed every Epiphany with the rest of the parish. Two drivers. One car, two drivers, one priest: the Holy Trinity of transport in this valley, after the Rodac Trac, which is more of a penance.', next: 'hub' },
      when: { text: 'Sunday, from nine to twelve. The bell rings at a quarter to. The whole valley comes: Borcanu de Jos on foot, Borcanu de Sus on the eight o\'clock bus, the monks from the hill, even the hermit, when he remembers which day it is. Come. Stand at the back if you must. Everybody stands; we are Orthodox.', next: 'hub' },
      why: { text: 'Because the Lord gave us a valley with one road, one bus and many old women with bags. The bus goes up and down. The old women go everywhere else. Somebody had to. The parish council voted. I was the parish council.', next: 'hub' },
      drivers: {
        text: (c) => `Mache and Gelu. Good men. Thirsty men. One drives one day, the other the next — today it is ${taxiDriverId() === 'mache' ? 'Mache' : 'Gelu'}. The one who does not drive is at the inn, and I have stopped asking why, because the answer is always the same and it is always the inn. They pray for each other. It is the only thing they do sober.`,
        next: 'hub',
      },
      jars: { text: 'Every year, at the Boiling. Floarea brings them, I bless them, the Mayor makes a speech nobody blesses. A blessed jar does not go mouldy. An unblessed one also does not, if Floarea made it. I do not ask too many questions about that.', next: 'hub' },
      beans: { text: '(He looks at you for a long time.) Child. There are things a priest must not say in front of the parish. The Fasolari come to the Liturgy too. So do the Ciupercari. They stand on opposite sides of the nave and they both say «Amin» louder than the other. Who am I to take that away from them?', next: 'hub' },
      bye: { text: ['Go with God. And if God is busy, Taxi Caxi is at the stand.', 'Doamne-ajută.'], end: true },
    },
  },
};

void taxiDest;
