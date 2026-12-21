// Dialogue trees. Serious people, ridiculous material.
// Node: { text, options:[{text,next,cond,action,once,check:{skill,min},fail,end}], action, next, end, hub }
import { G, formatNum } from '../game.js';
import { priceBuy } from '../systems/inventory.js';
import { DIALOGUES_HAPPEN } from './dialoguesHappen.js';
import { DIALOGUES_SUNDAY } from './dialoguesSunday.js';
import { DIALOGUES_PHONE } from './dialoguesPhone.js';
import { DIALOGUES_NIGHT, IANCU_CROW, PRIMAR_PARTY } from './dialoguesNight.js';
import { PRIMAR_LIGHTS, COSTEL_LIGHTS, CEAPA_ANTENA } from './dialoguesLights.js';
import { canTreat, treatFailed, treatPoison, poisonState, ateSaormaLately } from '../systems/saorma.js';
import { applyStoryDialogues } from './dialoguesStoryAdd.js';
import { applyBenzDialogues } from './dialoguesBenz.js';
import { applyBonDialogues } from './dialoguesBon.js';
import { applyRoadsDialogues } from './dialoguesRoads.js';
import { applyPnmDialogues } from './dialoguesPnm.js';
import { applyPlmDialogues } from './dialoguesPlm.js';
import { applyBonRoadDialogues } from './dialoguesBonRoad.js';
import { applyBlocDialogues } from './dialoguesBloc.js';

const GOSSIP = [
  'Costel touched the transformer again. The lights in Borcanu de Sus flickered. They deserved it.',
  'The mayor bought a new car. Black. With what money, I ask. With what money.',
  'Doamna Floarea measured her rows with a ruler last spring. A metal ruler. She has two.',
  'Mitică and Tache have not spoken since 1998. They communicate through signs on the fence.',
  'Brother Paftenie came down to the shop on Tuesday and bought rice. RICE. For a monastery. Something is going on up there.',
  'Ionel\'s horse is called Fulger. Lightning. Last year Fulger lost a race against a tractor that was switched off.',
  'Domnul Sandu sends money to everyone except the road.',
  'Geta lost a jar of zacuscă. Gold lid. She says it was stolen. It was not stolen. She left it at the bus stop. Under the bench. I saw.',
  'The Paznic at the factory has been guarding nothing for thirty years. He is very good at it.',
  'Dr. Ceapă cried in the shop last week. He said it was the onion. He was buying bread.',
];

const ADVICE = [
  "Put on a jacket, you'll catch a cold.",
  "Don't sit on the concrete, you'll freeze your kidneys.",
  'Eat. You are too thin. Eat more.',
  "Don't drink cold water when you are sweaty. You'll die. My cousin died. Of something.",
  'Close the window. The draught will kill you.',
  'Wear slippers. In the house, always slippers.',
  'Marry a girl who can make zacuscă. Or a boy. These days, whoever can make zacuscă.',
  'Never borrow a jar you cannot return.',
];

const advice = (c) => {
  const n = c.inc('adviceTaken');
  c.G.stats.advice = (c.G.stats.advice || 0) + 1;
  c.event('advice', { from: c.npc.id, n: c.G.stats.advice });
  return ADVICE[n % ADVICE.length];
};

// Fence resolution shared by both neighbours
function fenceOptions(who) {
  return [
    { text: 'I found the Agricultural Register of 1948.', cond: (c) => c.quest('fence') === 50 && c.has('propertyRecords'), next: 'register' },
  ];
}
function fenceNodes(who, other) {
  return {
    register: {
      text: `Give it here! Read it! Read it out loud so that ${other} can hear it from across the fence!`,
      options: [
        { text: `[Fence Law, Vol. IV] "Measured from the walnut tree." You both moved it. Every night. It is exactly where it started.`, cond: (c) => c.G.inventory.read.has('bookFence'), next: 'resolvedGood', action: (c) => c.set('fenceResolution', 'both') },
        { text: `"Measured from the walnut tree. The fence is correct." You both moved it. Every night. It is exactly where it started.`, cond: (c) => !c.G.inventory.read.has('bookFence'), check: { skill: 'fenceLaw', min: 10 }, next: 'resolvedGood', fail: 'resolvedFail', action: (c) => c.set('fenceResolution', 'both') },
        { text: `The register says you are right, Nea ${who}.`, next: 'resolvedMine', action: (c) => c.set('fenceResolution', who) },
        { text: `The register says Nea ${other} is right.`, next: 'resolvedTheirs', action: (c) => c.set('fenceResolution', other) },
      ],
    },
    resolvedGood: {
      text: `…Exactly where it started? All those nights. All those shovels. Twenty-seven years… and the fence never moved at all? …${other}! ${other.toUpperCase()}! Come here! Bring the țuică! We have to talk about the walnut tree!`,
      action: (c) => { c.take('propertyRecords'); c.complete('fence'); c.rep('mitica', 10); c.rep('tache', 10); },
      end: true, endText: '(Leave them to their reconciliation.)',
    },
    resolvedFail: {
      text: 'The walnut tree? What does the walnut tree have to do with anything? You read it wrong. Read it again. No — read it the way I want.',
      options: [
        { text: `Fine. You are right, Nea ${who}.`, next: 'resolvedMine', action: (c) => c.set('fenceResolution', who) },
        { text: `Fine. Nea ${other} is right.`, next: 'resolvedTheirs', action: (c) => c.set('fenceResolution', other) },
      ],
    },
    resolvedMine: {
      text: `HA! I KNEW IT! ${other}! Do you hear? The Register! 1948! …He is pretending he cannot hear. He can hear. Here, for your trouble. And tell ${other} I said hello, with satisfaction.`,
      action: (c) => { c.take('propertyRecords'); c.complete('fence'); c.rep(who.toLowerCase().replace('ă', 'a'), 10); },
      end: true,
    },
    resolvedTheirs: {
      text: `…The Register is lying. Registers have always lied. In 1948 everything was lying. Take your reward from the Primărie and leave my fence alone. It is MY fence. Morally.`,
      action: (c) => { c.take('propertyRecords'); c.complete('fence'); },
      end: true,
    },
  };
}


// ---------------------------------------------------------------- Bank-Cor sings
// [voice, line]: D = Dorel (bass), R = Remus (the tune), M = Mihai (tenor), T = all three.
// A line starting with "(" is spoken, not sung: "(quietly): We do not talk about Costică."
const VOICE = { D: 'Dorel', R: 'Remus', M: 'Mihai', T: 'Toți' };
const sung = (...parts) => parts.map(([v, t]) => (t.startsWith('(') ? `${VOICE[v]} ${t}` : `${VOICE[v]}: ♪ ${t} ♪`)).join('\n');
const ONES = ['zero', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine', 'ten', 'eleven', 'twelve', 'thirteen', 'fourteen', 'fifteen', 'sixteen', 'seventeen', 'eighteen', 'nineteen'];
const TENS = ['', '', 'twenty', 'thirty', 'forty', 'fifty', 'sixty', 'seventy', 'eighty', 'ninety'];
function words(n) {
  n = Math.round(n);
  if (n < 20) return ONES[n];
  if (n < 100) return TENS[Math.floor(n / 10)] + (n % 10 ? '-' + ONES[n % 10] : '');
  if (n < 1000) return ONES[Math.floor(n / 100)] + ' hundred' + (n % 100 ? ' and ' + words(n % 100) : '');
  if (n < 1e6) return words(Math.floor(n / 1000)) + ' thousand' + (n % 1000 ? ' ' + words(n % 1000) : '');
  return words(Math.floor(n / 1e6)) + ' million' + (n % 1e6 ? ' ' + words(n % 1e6) : '');
}
const spellLei = (n) => words(n) + ' lei';
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const dueSung = (abs) => `five o'clock on ${WEEK[Math.floor(abs / 24) % 7]}`;
const inBank = (c) => c.G.cells.current?.id === 'bank';
const BALLAD = sung(
  ['T', 'On Monday he borrowed, on Tuesday he spent,'],
  ['D', 'On Wednesday he wondered where all of it went,'],
  ['M', 'On Thursday, on Friday, he hid in the hay,'],
  ['R', 'On Saturday Feri came looking his way…'],
  ['T', 'And Sunday, and Sunday, was se-ven days!'],
);

export const DIALOGUES = {
  // ------------------------------------------------------------------ VASILE
  vasile: {
    start: (c) => (c.flag('introDone') || c.G.quests.state.late ? 'hub' : 'intro1'),
    nodes: {
      intro1: { text: "You're late.", noEscape: true, options: [{ text: 'For what?', next: 'intro2' }] },
      intro2: { text: 'The peppers.', noEscape: true, options: [{ text: 'What peppers?', next: 'intro3' }, { text: 'I just got off the bus.', next: 'intro2b' }] },
      intro2b: { text: 'Everybody just got off the bus. Once. Some of us stayed. The peppers, though. The peppers do not wait.', options: [{ text: 'What peppers?', next: 'intro3' }] },
      intro3: {
        text: 'Doamna Floarea\'s peppers. The Great Boiling is near, and three peppers are missing. She said someone from the city would come. Late. As foretold.',
        options: [{ text: 'Foretold?', next: 'intro4' }],
      },
      intro4: {
        text: 'It is written on a receipt. Do not ask me which receipt. Go north along the road. The house with the big gate and the straight garden. You will know it by the fear.',
        action: (c) => { c.set('introDone'); c.startQuest('late'); },
        end: true, endText: 'I will go and see her.',
      },
      hub: {
        hub: true,
        text: (c) => {
          if (c.done('late') && !c.flag('vasileRepJoke')) { c.set('vasileRepJoke'); return 'Stranger. I hear you have +5 reputation with me now. I do not know what that means. I approve anyway.'; }
          // the way home, found (or not): data/dialoguesStoryAdd.js, tunEnd
          if (c.flag('endingHonest')) return ['Domnule Primar! (He does not take his hand off the fence.) I practised that. How did it sound?', 'The tunnel will be empty by the end of the month, they say. Then the bus comes, and I will have to find something else to wait for.'];
          if (c.flag('endingCorrupt')) return ['Ah. The Mayor\'s man. (He looks at the road, not at you.)', 'The black car brought you back. It brings everybody back, in the end.'];
          if (c.flag('endingProphecy')) return ['(He takes off his cap.) The stirrer. From the city. Late — and then, once, on time.', 'The tunnel emptied itself, and you came back down anyway. Everybody comes back. Sit. The fence has been asking about you.'];
          if (c.G.quests.isFailed('acasa')) return ['You are late. For three years, this time. (He makes room for you on the fence.)', 'Still here. Like the fence. Like me. Like you, now.'];
          return ['Stranger. You have the look of a man who has never stirred forty litres of zacuscă.', 'You again. The fence and I were just talking about you.', 'Still here. Like the fence. Like me.'];
        },
        options: [
          { text: 'What happened here?', next: 'what' },
          { text: 'Tell me about the monastery.', next: 'monastery' },
          { text: 'What do you know about the Sacred Borcan?', next: 'borcan' },
          { text: 'Is it safe to travel beyond the village?', next: 'road1' },
          { text: 'Why do you lean on this fence?', next: 'fence' },
          { text: 'Anything interesting going on?', check: { skill: 'gossip', min: 15 }, next: 'gossip', fail: 'gossipFail' },
          { text: 'Where can a person sleep around here?', next: 'sleep' },
        ],
      },
      what: { text: 'Nothing. Since 1989, nothing. Before that, also nothing, but organised.', next: 'hub' },
      monastery: { text: 'Up the hill, to the west. The monks of the Sacred Borcan guard the Original Recipe. Very serious men. They have a telephone.', next: 'hub' },
      borcan: { text: 'I know that it is sacred. And that it is a borcan. Beyond that, ask the monks. Or ask Baba Maria. She knows things the monks have not been told yet.', next: 'hub' },
      road1: { text: 'The road beyond the forest is dangerous.', options: [{ text: 'Bandits?', next: 'road2' }] },
      road2: { text: 'Worse.', options: [{ text: 'What could be worse than bandits?', next: 'road3' }] },
      road3: { text: 'Potholes.', next: 'hub' },
      fence: { text: 'If I stop, it falls. If it falls, I fall. We have an understanding, the fence and I. Thirty-nine years.', next: 'hub' },
      gossip: { text: (c) => GOSSIP[c.inc('gossipIdx') % GOSSIP.length], action: (c) => c.useSkill('gossip', 1), next: 'hub' },
      gossipFail: { text: 'Interesting? No. Nothing is interesting. Go and ask Maria. She makes things interesting.', next: 'hub' },
      sleep: { text: 'The inn has a bed. Nea Bebe will rent it to you for money. Or any bench in the village, if you are brave and the night is warm and you do not mind being found by grandmothers.', next: 'hub' },
      bye: { text: 'Everyone has to go somewhere. Yet eventually everyone comes back for the jars.', end: true },
    },
  },

  // ------------------------------------------------------------------ BABA MARIA
  maria: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Come, sit, sit. You look thin. Have you eaten?', 'Ah, the one from the city. Everyone knows. I told them.', 'Sit down, child. Not on the concrete. Your kidneys.'],
        options: [
          { text: 'Do you really know everything that happens here?', next: 'know' },
          { text: 'Tell me some gossip.', next: 'gossip' },
          { text: 'What do you know about Doamna Floarea?', next: 'floarea' },
          { text: 'What about Borcanu de Sus?', next: 'sus1' },
          { text: 'You listen to everyone. Teach me how.', cond: (c) => (c.flag('gossipHeard') || 0) >= 3 && !c.flag('power_baba'), next: 'teach' },
          { text: 'About the hundred jars in your shed…', cond: (c) => c.flag('countedJars') || c.flag('sawJarShed'), next: 'jars' },
          { text: 'Any advice?', next: 'advice' },
        ],
      },
      know: { text: 'Within thirty kilometres, everything. Beyond that, only the important things. For example: you did not sleep well. I can tell from the eyes.', next: 'hub' },
      gossip: { text: (c) => GOSSIP[c.inc('gossipIdx') % GOSSIP.length], action: (c) => { c.inc('gossipHeard'); c.useSkill('gossip', 1.5); }, next: 'hub' },
      floarea: { text: 'Floarea? A great woman. Terrible, but great. Her garden is straighter than the road will ever be. She is waiting for her peppers. Everyone knows.', next: 'hub' },
      sus1: { text: "Don't.", options: [{ text: "Don't what?", next: 'sus2' }] },
      sus2: { text: 'Do not ask. Do not go. And if you go, go with the Rodac Trac, from the autogara, not on foot on the provisional road. They put mushrooms in it. In the zacuscă. Mushrooms. Up there.', next: 'hub' },
      teach: {
        text: 'You listen well. That is rare in a man with shoes like yours. Very well. When you need to know what people are saying — call. Like a grandmother calls from the gate. They will tell you everything, even what they did not know they knew.',
        action: (c) => { c.learn('baba'); },
        next: 'hub',
      },
      jars: {
        text: 'Those are my jars. Empty. Waiting. One hundred. Do not touch them. …Unless you need some. Then ask. Then I say no. Then you take them anyway, like everyone. Count them twice.',
        action: (c) => c.set('allow_mariaShed'),
        next: 'hub',
      },
      advice: { text: (c) => advice(c), next: 'hub' },
      bye: { text: "Put on a jacket. You'll catch a cold.", end: true },
    },
  },

  // ------------------------------------------------------------------ DOAMNA FLOAREA
  floarea: {
    start: (c) => {
      if (c.active('late')) return 'late1';
      if (c.active('boiling') && c.quest('boiling') >= 20) return 'boil1';
      if (c.active('peppers')) return 'peppersHub';
      if (c.done('peppers') && !c.done('boiling') && !c.active('boiling')) return 'boilStart';
      if (c.active('boiling')) return 'boilWait';
      return 'hub';
    },
    nodes: {
      late1: {
        text: 'So. You came. Late, as foretold. Do you know what time of year it is?',
        noEscape: true,
        options: [{ text: 'Autumn?', next: 'late2' }, { text: 'Pepper season?', next: 'late2b' }],
      },
      late2: { text: 'It is the Season of the Boiling. Autumn is merely what the calendar calls it. And I am missing three peppers.', noEscape: true, options: [{ text: 'Three peppers?', next: 'late3' }] },
      late2b: { text: 'Correct. Finally someone from the city who knows something. And I am missing three peppers.', noEscape: true, options: [{ text: 'Which peppers?', next: 'late3' }] },
      late3: {
        text: 'One red pepper. One yellow pepper. And one suspicious pepper.',
        action: (c) => { c.complete('late'); c.startQuest('peppers'); },
        options: [{ text: 'What is a suspicious pepper?', next: 'susp' }, { text: 'Where do I find them?', next: 'where' }],
      },
      susp: { text: 'You will know it when you see it. It will look at you. Peppers should not look at you.', options: [{ text: 'Where do I find them?', next: 'where' }] },
      where: { text: 'Red: Tanti Leni sells them, if she is in the mood. Yellow: Dr. Ceapă took the last yellow one "for research". Suspicious: only one place grows peppers wrong. The old factory. Go.', next: 'peppersHub' },
      peppersHub: {
        hub: true,
        text: (c) => (c.has('pepperRed') && c.has('pepperYellow') && c.has('pepperSuspicious') ? 'I can smell them. All three. Give them here.' : ['Well? Where are my peppers?', 'Row three is crooked. And you are empty-handed. Two disappointments.', 'The Boiling waits for no one. Except for you, apparently.']),
        options: [
          { text: 'Here are the three peppers.', cond: (c) => c.has('pepperRed') && c.has('pepperYellow') && c.has('pepperSuspicious'), next: 'gotPeppers' },
          { text: 'Where do I find the red pepper?', cond: (c) => !c.has('pepperRed'), next: 'hintRed' },
          { text: 'Where do I find the yellow pepper?', cond: (c) => !c.has('pepperYellow'), next: 'hintYellow' },
          { text: 'Where do I find the suspicious pepper?', cond: (c) => !c.has('pepperSuspicious'), next: 'hintSusp' },
          { text: 'Why these three peppers exactly?', next: 'why' },
          { text: 'Do you roast the peppers before weighing them?', next: 'weigh' },
        ],
      },
      hintRed: { text: 'Tanti Leni\'s shop, by the square. Or the inn keeps one behind the bar, for decoration. Do not steal it. Unless nobody sees.', next: 'peppersHub' },
      hintYellow: { text: 'Dr. Ceapă. The tower west of the square, with the dish on it. He has had my yellow pepper for three weeks. "Research." Of a pepper. Answer his questions; he cannot resist people who answer his questions.', next: 'peppersHub' },
      hintSusp: { text: 'The old factory, east, past the water tower: the Combinatul. Go in by the small door at the west end of the big hall, the one with the lamp the Paznic keeps on. At the back of the hall, by the far wall, there is a bed of plants that glow; the pepper is the one that looks at you. Take a stick. Or a pan. The vegetables there fight back.', next: 'peppersHub' },
      why: { text: 'The red is for colour. The yellow is for sweetness. The suspicious one… the suspicious one is for courage. Every great zacuscă needs one ingredient you are slightly afraid of.', next: 'peppersHub' },
      weigh: {
        text: 'BEFORE. Always before. Those who weigh after the roasting are cheating the pepper of its water and themselves of their honour. There are schools in Moldavia who disagree. They are wrong, and they know it, and they do it anyway.',
        action: (c) => c.useSkill('zacusca', 1), next: 'peppersHub',
      },
      gotPeppers: {
        text: 'Red. Yellow. And… yes. It is looking at me. Good. Here, take this — my mother\'s wooden spoon. It has stirred more zacuscă than you have seen in your life. Now: tonight, we boil.',
        action: (c) => { c.take('pepperRed'); c.take('pepperYellow'); c.take('pepperSuspicious'); c.complete('peppers'); c.startQuest('boiling'); },
        next: 'boilStart2',
      },
      boilStart: { text: 'The peppers are ready. The pots are ready. The village is almost ready. Tonight, at sunset, in the square, we boil.', action: (c) => c.startQuest('boiling'), next: 'boilStart2' },
      boilStart2: { text: 'Come to the square after sunset. Do not be late. Not this time.', end: true },
      boilWait: {
        text: (c) => (c.hour >= 18.5 || c.hour < 2 ? 'Why are you here? The square! Go to the square! The cauldron is waiting!' : 'Sunset. In the square. Not before. The peppers know what time it is, and so should you.'),
        options: [{ text: 'Can we not start now?', next: 'boilNo' }],
      },
      boilNo: { text: 'Start the Boiling in daylight? Like the Pepper Reformists? Go home and think about what you said.', end: true },
      boil1: {
        text: 'It is time. Look at them. Thirty years ago there were two hundred of us at the Boiling. Tonight we are twelve, and a man from the city. It will be enough.',
        noEscape: true,
        options: [{ text: 'What do I do?', next: 'boil2' }],
      },
      boil2: {
        text: 'You stir. When I say stir, you stir. Clockwise. Steady. If it burns, it is your fault, forever, and your children\'s fault. People of Borcanu de Jos! For four hundred years we have boiled. Tonight… WE BOIL AGAIN!',
        noEscape: true,
        options: [{ text: 'I am ready. Give me the spoon.', action: (c) => { c.end(); c.event('boiling:stir'); } }],
      },
      hub: {
        hub: true,
        text: ['The jars are filled. For now.', 'You again. Good. Hold this hoe. No. Give it back. You are holding it wrong.'],
        options: [
          { text: 'What is the correct recipe for zacuscă?', next: 'recipe' },
          { text: 'Do beans belong in zacuscă?', next: 'beans' },
          { text: 'Is oil measured before or after the onions?', next: 'oil' },
          { text: 'Your garden is very… straight.', next: 'garden' },
        ],
      },
      recipe: { text: 'There is no correct recipe. There is only my recipe, and the wrong ones.', next: 'hub' },
      beans: { text: 'If you ask me that again, I will bury you in row four with the cabbages. With respect.', next: 'hub' },
      oil: { text: 'Before. The onions must enter warm oil like a bride enters a church: slowly, and to everyone\'s relief.', next: 'hub' },
      garden: { text: 'A row must be straight. A crooked row is the beginning of a crooked village. Look at Borcanu de Sus. Their rows are a disgrace.', next: 'hub' },
      bye: { text: 'Go. And do not step on the onions on your way out.', end: true },
    },
  },

  // ------------------------------------------------------------------ NEA GICĂ
  gica: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Since 1972, every government has deliberately destroyed agriculture. Every single one. Even the good ones. ESPECIALLY the good ones.', 'You. Yes, you. Do you know why the generator stopped?', 'They are watching us. Through the satellite dishes. Why else would everyone have one?'],
        options: [
          { text: 'What happened to the generator?', cond: (c) => !c.flag('power') && !c.active('generator') && !c.done('generator'), next: 'gen1' },
          { text: 'Who destroyed agriculture?', next: 'agri' },
          { text: 'Do you have a cigarette? Costel needs one.', cond: (c) => c.quest('generator') === 20 && !c.has('cigarette') && !c.flag('gicaCig'), next: 'cig' },
          { text: 'What do you think of the mayor?', next: 'mayor' },
          { text: 'What about beans in zacuscă?', next: 'beans' },
          { text: 'The generator works again.', cond: (c) => c.flag('power') && !c.flag('gicaPower'), next: 'power' },
          { text: 'Since when do you march against tomatoes?', cond: (c) => !!c.npc.slot?.protest, next: 'rosii' },
          { text: 'Who is right: the beans or the mushrooms?', next: 'zacuscari' },
        ],
      },
      rosii: { text: '(Without lowering the placard.) Since they changed the jars. The tomato is the vegetable of the government, young man. Red, round, everywhere, in everything, and always more expensive. Ask yourself who benefits. Then ask yourself why the Primărie has a tomato in its name. Then come back on Saturday.', next: 'hub' },
      zacuscari: { text: 'Both of them are paid. By whom? By the people who sell bats. Since 1979, who has sold the most bats in Borcanu de Jos? Nobody knows. Exactly. That is how you know it is big.', next: 'hub' },
      gen1: { text: 'Sabotage. Obviously. It stopped on a Tuesday. What else happens on a Tuesday? Exactly.', options: [{ text: 'Can it be fixed?', next: 'gen2' }, { text: 'What else happens on a Tuesday?', next: 'tuesday' }] },
      tuesday: { text: 'The bread van. The Council meeting. And the generator stopped. Three events. One Tuesday. Think about it.', options: [{ text: 'Can the generator be fixed?', next: 'gen2' }] },
      gen2: {
        text: 'In the old days, when the generator fell silent, the elders would summon Costel. Costel would come with wire. The wire did the rest. Find Costel. He is at the Vulcanizare, north of the square, unless he is in the tavern, which he is.',
        action: (c) => c.startQuest('generator'), next: 'hub',
      },
      agri: { text: 'The ones from 1972. And the ones after. And the ones after those. They took the tractors, then they gave back the tractors, then they took the land, then they gave back the land, then they gave us Europe. Now we have land, no tractors and Europe. You see?', next: 'hub' },
      cig: {
        text: 'A cigarette. For the generator. …I quit in 1990. I have quit every day since. Here. It is the last one. I was saving it for a disaster. This is a disaster.',
        action: (c) => { c.give('cigarette'); c.set('gicaCig'); }, next: 'hub',
      },
      mayor: { text: 'Pătlăgeanu? His father was mayor. His grandfather was mayor. The road was never paved. Coincidence? I think not.', next: 'hub' },
      beans: { text: 'A plot from the West. They want to weaken our peppers. First the beans. Then the mushrooms. Then — who knows — rice.', next: 'hub' },
      power: { text: 'It works? …For now. They will find a new way. They always do. And look: the houses have light, the street lamps do not. European lamps, dark since 2009. Ask the Mayor why. Watch his face when you ask.', action: (c) => c.set('gicaPower'), next: 'hub' },
      bye: { text: 'Watch out for the government. Any of them.', end: true },
    },
  },

  // ------------------------------------------------------------------ COSTEL
  costel: {
    start: (c) => {
      if (c.quest('generator') === 10) return 'gen1';
      if (c.quest('generator') === 20) return 'genHub';
      return 'hub';
    },
    nodes: {
      gen1: { text: 'The generator? Yes. I know. Everybody knows. Nobody came to tell me officially.', options: [{ text: 'I am telling you officially.', next: 'gen2' }, { text: 'Something else first, Costel.', next: 'hub' }] },
      gen2: { text: 'Then it is official. I need three things: copper wire, my electrical tape and one cigarette.', options: [{ text: 'Why a cigarette?', next: 'gen3' }, { text: 'Where do I find all that?', next: 'genHub', action: (c) => c.setStage('generator', 20) }] },
      gen3: { text: 'For the ritual. Every repair needs one cigarette. Without it, the generator knows you are not serious. Machines can tell.', action: (c) => c.setStage('generator', 20), next: 'genHub' },
      genHub: {
        hub: true,
        text: (c) => (c.has('copperWire') && c.has('electricalTape') && c.has('cigarette') ? 'Wire, tape, cigarette. I can see them in your pockets. You are ready. I am ready. The generator is not ready, but it will be.' : 'Wire. Tape. Cigarette. Bring them and we go.'),
        options: [
          { text: 'I have everything. Let\'s go.', cond: (c) => c.has('copperWire') && c.has('electricalTape') && c.has('cigarette'), next: 'fix' },
          { text: 'Where do I find copper wire?', cond: (c) => !c.has('copperWire'), next: 'hWire' },
          { text: 'Where is your electrical tape?', cond: (c) => !c.has('electricalTape'), next: 'hTape' },
          { text: 'Where do I get a cigarette?', cond: (c) => !c.has('cigarette'), next: 'hCig' },
          // (the rest of the Vulcanizare is open while the generator waits)
          { text: 'Something else, Costel.', next: 'hub' },
        ],
      },
      hWire: { text: (c) => (c.G.removed?.['factory:copperWire'] ? 'Copper? You already took the factory\'s, I can see it in your face. Then Mărsia, up in Borcanu de Sus: he sells it by the coil, at a welder\'s price, and he does not ask where it is going.' : 'The factory. East. The factory has copper the way the sea has fish. Just do not let the Paznic see you. He is still guarding it. From what, nobody knows. Or Mărsia, up in Borcanu de Sus, sells it by the coil, at a welder\'s price.'), next: 'genHub' },
      hTape: { text: 'I lent it to Ionel. For the harness. Two years ago. He says Fulger needs it. Fulger is a horse. Ionel drives the cart up and down the main road all day.', next: 'genHub' },
      hCig: { text: 'Tanti Leni sells them one at a time. Or ask Nea Gică — he has been quitting since 1990, he always has one.', next: 'genHub' },
      fix: {
        text: 'Good. Now watch, and learn, and tell no one how it is done, because then they will not need me.',
        action: (c) => { c.take('copperWire'); c.take('electricalTape'); c.take('cigarette'); c.end(); c.event('generator:fix'); },
      },
      hub: {
        hub: true,
        text: ['If it breaks, I fix it. If it does not break, I fix it anyway.', 'Wire.', 'Hello. Do not touch the transformer.'],
        options: [
          { text: 'Can you really repair anything?', next: 'any' },
          { text: 'Do you know what this key opens?', cond: (c) => c.has('daciaKey'), next: 'key' },
          { text: 'Teach me something about repair.', check: { skill: 'repair', min: 15 }, next: 'teach', fail: 'teachFail', once: true },
          { text: 'What happened with the transformer?', next: 'trans' },
          { text: 'About the generator…', cond: (c) => c.quest('generator') === 20, next: 'genHub' },
          { text: 'Why is your Dacia on bricks?', cond: (c) => !c.active('fourWheels') && !c.done('fourWheels'), next: 'dacia1' },
          { text: 'About the wheels for the Dacia…', cond: (c) => c.active('fourWheels') && !c.has('wheelDacia', 3), next: 'daciaWait' },
          { text: 'I have three Dacia wheels for you.', cond: (c) => c.active('fourWheels') && c.has('wheelDacia', 3), next: 'daciaDone' },
          { text: 'The Dacia looks good on four wheels.', cond: (c) => c.done('fourWheels'), next: 'daciaAfter' },
        ],
      },
      dacia1: {
        text: 'She is not broken. She is resting. Since 2003. The wheels went away one at a time, like sons to Italy, and she stayed on the bricks waiting for them. I would like her on four wheels again. Not to drive: she has no engine. For dignity. I know where the wheels are. I have never had the time. I have never had the time for anything, except everything else.',
        options: [
          { text: 'I will find them for you.', action: (c) => c.startQuest('fourWheels'), next: 'dacia2' },
          { text: 'Where are the wheels?', next: 'dacia2' },
        ],
      },
      dacia2: {
        text: 'One: Nea Ilie borrowed it in 1994 for the old bus, «until Tuesday». The bus got lost in the forest, past the forester\'s hut, and the wheel with it. Two: old Fănică had a Dacia like mine, at the abandoned house at the south end of the main road; the Dacia went to scrap, one wheel stayed in the yard. Three: the Ceaunari, on the road to the monastery, by the big fire. They have everything that is round. Their prices are also round.',
        action: (c) => { if (!c.active('fourWheels') && !c.done('fourWheels')) c.startQuest('fourWheels'); },
        next: 'hub',
      },
      daciaWait: { text: (c) => `${c.count('wheelDacia')} of three. The forest bus, Fănică's yard, the Ceaunari. She is patient. She has been patient since 2003. I am less patient. I am a mechanic.`, next: 'hub' },
      daciaDone: {
        text: 'Three! Round! Give, give. (He fits them in four minutes, with one wrench and a great deal of wire.) Look at her. On four wheels. She does not go anywhere, she has no engine, but she could. That is dignity. Here: my toolbox. Take it. I have another one. I have six.',
        action: (c) => { c.take('wheelDacia', 3); c.set('costelCarFixed'); c.complete('fourWheels'); },
        next: 'hub',
      },
      daciaAfter: { text: 'Every morning I say good morning to her, and she says nothing, on four wheels. Mitică offered me money for her. I said she is not for sale. She is not for anything. That is the point.', next: 'hub' },
      any: { text: 'Anything. Last week I repaired a radio with a fork. The radio now receives only one station, but it receives it with conviction.', next: 'hub' },
      key: { text: 'A Dacia key. Which Dacia? All of them. None of them. Try the one on the blocks beside my garage. The trunk, maybe. Maybe not. It is a mystery. I like mysteries. They pay well.', action: (c) => c.set('askedCostelKey'), next: 'hub' },
      teach: { text: 'Lesson one: wire. Lesson two: more wire. Lesson three: if it still does not work, it was broken from the factory, and you say that loudly. Here, take this. It is everything I know.', action: (c) => { c.give('bookWire'); c.useSkill('repair', 3); }, next: 'hub' },
      teachFail: { text: 'You are not ready. Your hands are too clean. Come back when you have touched something you should not have.', next: 'hub' },
      trans: { text: 'I did not touch the transformer. The transformer touched me. Big difference. Legally.', next: 'hub' },
      bye: { text: 'Wire. Remember that.', end: true },
    },
  },

  // ------------------------------------------------------------------ IONEL
  ionel: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Behold Fulger! Son of Fulger, grandson of Fulger. Fastest horse in the county, when he wants to be.', 'Fulger salutes you. That is what that face means.'],
        options: [
          { text: 'Tell me about Fulger.', next: 'fulger' },
          { text: 'Costel says you have his electrical tape.', cond: (c) => c.active('generator') && !c.has('electricalTape') && !c.flag('ionelTape'), next: 'tape' },
          { text: 'Can I ride the cart?', next: 'ride' },
          { text: 'Where are you going?', next: 'where' },
        ],
      },
      fulger: { text: 'He has carried potatoes to the market, brides to the church and the mayor to the hospital. Not in that order. He fears nothing except plastic bags and the bus.', next: 'hub' },
      tape: {
        text: 'Costel\'s tape? It holds Fulger\'s harness together. Fulger needs it. …But the village needs light. Fulger understands sacrifice. Fulger is a hero. Take it. Quickly, before he sees.',
        action: (c) => { c.give('electricalTape'); c.set('ionelTape'); }, next: 'hub',
      },
      ride: { text: 'Fulger carries only the worthy. Also, he is tired. Also, there is no seat. Next year, maybe.', next: 'hub' },
      where: { text: 'Up the road. Then down the road. It is important to be seen. A horse that is not seen is a horse that has been sold.', next: 'hub' },
      bye: { text: 'Make way for Fulger!', end: true },
    },
  },

  // ------------------------------------------------------------------ TANTI LENI
  leni: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['What can I get you? We have bread, zacuscă, cigarettes by the piece, and opinions.', 'Welcome to the Magazin Mixt. "Mixt" because we mix everything.'],
        options: [
          { text: 'Let me see what you have.', action: (c) => c.shop('leni') },
          { text: 'One cigarette, please. (2,500 LEI VECHI)', cond: (c) => !c.has('cigarette'), next: 'cig' },
          { text: 'Do you sell red peppers?', cond: (c) => c.active('peppers') && !c.has('pepperRed'), next: 'pepper' },
          { text: 'Somebody keeps selling you spoons?', next: 'spoons' },
          { text: 'Can I buy on credit?', next: 'credit1' },
        ],
      },
      cig: { text: (c) => (c.money() >= 2500 ? 'One. From the open pack. They taste better from the open pack.' : 'Two thousand five hundred. You do not have it. Nobody has it. Come back with it.'), action: (c) => { if (c.pay(2500)) c.give('cigarette'); }, next: 'hub' },
      // (the price on her shelf, which is the price you pay: systems/inventory.js)
      pepper: { text: () => { const n = formatNum(priceBuy('pepperRed')); return `I sell everything. Red peppers: ${n}. For you: also ${n}. Look on the shelf.`; }, action: (c) => c.shop('leni') },
      spoons: { text: 'Somebody keeps selling me my own spoons. I mark them, they come back. I sell them, they come back again. It is like a curse. A profitable curse.', next: 'hub' },
      credit1: { text: 'Read the sign.', options: [{ text: 'It says "Today no credit. Tomorrow, yes."', next: 'credit2' }] },
      credit2: { text: 'Then come back tomorrow.', options: [{ text: 'And tomorrow?', next: 'credit3' }] },
      credit3: { text: 'Tomorrow, the sign will still say tomorrow. It is a very good sign. My husband painted it in 1996.', next: 'hub' },
      bye: { text: 'Come again. Bring change.', end: true },
    },
  },

  // ------------------------------------------------------------------ NEA BEBE
  bebe: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Welcome to the Golden Jar. The beer is cold, the țuică is warm, the zacuscă is from Floarea, so do not complain.', 'Noroc! What will it be?'],
        options: [
          { text: 'What do you have?', action: (c) => c.shop('bebe') },
          { text: 'I would like to rent a bed for the night. (30,000 LEI VECHI)', next: 'bed' },
          { text: 'About that refrigerator…', next: 'fridge' },
          { text: 'What is behind the barrels in the back room?', cond: (c) => !c.flag('tavernBarrelsMoved'), next: 'barrels' },
          { text: 'Who is the man sleeping on the table?', next: 'mache' },
          { text: 'Pour me a țuică. On the house?', next: 'free' },
        ],
      },
      bed: { text: (c) => (c.money() >= 30000 ? 'Upstairs, second door. The first door is a cupboard; people try it anyway. Sleep well.' : 'Thirty thousand. You have less. The bench outside is free.'), action: (c) => { if (c.pay(30000)) { c.end(); c.event('sleep', { hours: null, bed: true }); } }, next: 'hub' },
      fridge: { text: 'What about it? It has always been here. Since before the inn. Since before the village, my grandfather said. Do not open it after midnight.', next: 'hub' },
      barrels: { text: 'Barrels. Behind the barrels: more barrels. Nothing else. Why would there be anything else? Drink your beer.', next: 'hub' },
      mache: { text: (c) => (c.G.npcById?.('mache')?.slot?.taxi ? 'Nobody, today. Today Mache drives the Părinte\'s taxi and Gelu drinks at the back table. Tomorrow it is the other way round. They have kept it up since the elections of 2004, and nobody can remember which of them started.' : 'Mache. He drives the Părinte\'s taxi, Taxi Caxi, one day out of two. The other day he sleeps on that table, as he has since the elections of 2004. We dust him on Fridays. He pays his tab in his sleep, somehow.'), next: 'hub' },
      free: { text: 'On the house? The house does not drink. The house is a house. …Fine. One. For the stranger who arrived late.', action: (c) => { if (!c.flag('bebeFree')) { c.set('bebeFree'); c.drunk(0.25); c.useSkill('drinking', 2); c.notify('You drink a țuică. The room becomes slightly more friendly.'); } }, next: 'hub' },
      bye: { text: 'Noroc! Mind the step. There is no step. Mind it anyway.', end: true },
    },
  },


  // ------------------------------------------------------------------ PRIMARUL
  primar: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.flag('electionWon')
          ? ['(He is packing a drawer: sandwiches, stamps, a calendar from 2016.) The handover is on the first of the month. Until then I am still the mayor. Administratively.', 'Congratulations. (He says it the way people say «bless you».)']
          : c.flag('endingCorrupt')
            ? ['My envoy! The Prefect telephoned. He said «quiet». I said «very». Sit, sit: a man who has been to the Prefecture sits in the soft chair.', 'Cucuieții din Deal suits you. Borcanu de Jos suits you too. Everything suits a useful man.']
            : c.flag('endingProphecy')
              ? ['The tunnel emptied itself. (He looks at the ceiling.) The county says rain. I say: the fund. Administratively, it was the fund.', 'You, again. With your receipt. Do not show it to me; I have a heart.']
            : c.flag('plmWon') && c.flag('electionCounted')
              ? ['Re-elected. Again. The people have spoken, and the cemetery seconded the motion.', 'The Primărie is open. I am in a meeting. With the next four years. Speak.']
              : ['Ah, a citizen! Or a tourist. Either way: welcome to Borcanu de Jos, World Capital of Zacuscă — unconfirmed.', 'The Primărie is open. I am in a meeting. With you. Speak.']),
        options: [
          { text: 'I need to see the old property records.', cond: (c) => c.quest('fence') === 10, next: 'rec1' },
          { text: 'Here is the stamped Form 27/B.', cond: (c) => (c.quest('fence') === 20 || c.quest('fence') === 30) && c.has('requestStamped'), next: 'key' },
          { text: 'Do you have any work for me?', cond: (c) => !c.active('bureau') && !c.done('bureau'), next: 'work' },
          { text: 'About Form 14b…', cond: (c) => c.active('bureau') && !c.has('form14bDone'), next: 'f14' },
          { text: 'Form 14b, stamped and signed.', cond: (c) => c.active('bureau') && c.has('form14bDone'), next: 'f14done' },
          { text: 'What exactly does a mayor do here?', next: 'job' },
          { text: 'When will the road be paved?', next: 'road1' },
          { text: 'Tell me about the Great Boiling.', next: 'boiling' },
        ],
      },
      rec1: {
        text: 'The Agricultural Register? It is in the Archive. The Archive is closed. To open the Archive you need Form 27/B, stamped. To stamp it you need the stamp. The stamp is with Doamna Mirela. Doamna Mirela is on break.',
        options: [{ text: 'When does her break end?', next: 'rec2' }],
      },
      rec2: { text: 'We do not know. Nobody has seen it end. Form 27/B is on the notice board in the square. Take one. They are free. Paper is not free. Take one.', action: (c) => c.setStage('fence', 20), next: 'hub' },
      key: {
        text: 'Stamped! Official! I am moved. This is the first Form 27/B completed in this Primărie since 1999. Here is the key to the Archive. Do not touch the jars. There are four hundred. We counted. Twice.',
        action: (c) => { c.take('requestStamped'); if (!c.has('archiveKey')) { c.give('archiveKey'); c.set('archiveKeyFrom', 'mayor'); } c.setStage('fence', 40); }, next: 'hub',
      },
      work: {
        text: 'Work! Yes! The Ocolul Silvic must sign Form 14b so that we can authorise the forester to authorise the cutting of the tree that fell on the road in 2016. Take the form to Pădurarul Silviu, at the edge of the forest. Bring it back signed.',
        action: (c) => { c.give('form14b'); c.startQuest('bureau'); }, next: 'hub',
      },
      f14: {
        text: 'The forester wants my signature first? Impossible. My signature comes after his stamp. It is the law. Which law? The one we always follow. Take it back to him.',
        options: [
          { text: '[Annex 14b] Article 9: in emergencies, the signature may precede the stamp.', cond: (c) => c.G.inventory.read.has('bookForester'), next: 'f14win' },
          { text: 'Article 9 allows the signature to precede the stamp in emergencies.', cond: (c) => !c.G.inventory.read.has('bookForester'), check: { skill: 'bureaucracy', min: 20 }, next: 'f14win', fail: 'f14lose' },
          { text: 'I will try again.', next: 'hub' },
        ],
      },
      f14win: { text: '…Article 9? Is there an Article 9? There is always an Article 9. Very well. Signed. Take it to the forester. And never tell anyone this happened.', action: (c) => { c.take('form14b'); c.give('form14bDone'); }, next: 'hub' },
      f14lose: { text: 'Article 9? Of what? We do not have an Article 9 in this Primărie. We have Articles 1 to 8 and then a gap for future expansion.', next: 'hub' },
      f14done: {
        text: 'Stamped AND signed. The circle is closed. The tree can be cut. Not yet — it needs Form 14c. But in principle. Here: you have earned the gratitude of the administration, and money from a fund I cannot name.',
        action: (c) => { c.take('form14bDone'); c.complete('bureau'); }, next: 'hub',
      },
      job: { text: 'Administrate. I administrate the road, which is not paved. I administrate the generator, which does not work. I administrate the budget, which is secret. It is a heavy burden. I carry it with dignity and a driver.', next: 'hub' },
      road1: { text: 'Next year.', options: [{ text: 'You said that last year.', next: 'road2' }] },
      road2: { text: 'And I was right then as well. It was next year then too. Consistency is the foundation of administration.', next: 'hub' },
      boiling: { text: 'The most important night of the year. More important than elections. Do not repeat that. Doamna Floarea organises it. Officially I organise it. Officially.', next: 'hub' },
      bye: { text: 'Vote for me! Not now. In general.', end: true },
    },
  },

  mirela: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['I am on break.', 'Window 2 is closed. There is no Window 1. Yes?'],
        options: [
          { text: 'When does your break end?', next: 'end1' },
          { text: 'I need a stamp on Form 27/B.', cond: (c) => c.has('request'), next: 'stamp1' },
          { text: 'The Paznic says you have the key to the Strategic Reserve.', cond: (c) => c.quest('vault') === 20, next: 'vault1' },
          { text: 'About Form 89/C…', cond: (c) => c.quest('vault') === 30, next: 'vaultWait' },
          { text: 'Form 89/C, signed by the guard of the site.', cond: (c) => c.quest('vault') === 40 && c.has('formVaultSigned'), next: 'vault3' },
          { text: 'How long have you worked here?', next: 'long' },
        ],
      },
      end1: { text: 'At the end.', next: 'hub' },
      vault1: { text: 'Dumitru is still there? Guarding? …Yes. I was the Director\'s secretary at the Combinat, 1981 to 1991. He gave me the key the day he left. I keep a copy of everything. It is in this drawer, between the stamp and the receipts.', options: [{ text: 'Can I have it?', next: 'vault2' }] },
      vault2: { text: 'Against Form 89/C, «Request for access to the Strategic Reserve», signed by the guard of the site. Here is a blank one. I have had a stack of them since 1989. Nobody ever asked for the Reserve. Everybody was afraid of the pumpkin.', action: (c) => { c.give('formVault'); c.setStage('vault', 30); }, next: 'hub' },
      vaultWait: { text: 'Signed by the guard of the site. Dumitru. At the gate of the Combinat. He sits in a plastic chair and has not received a piece of paper in thirty-five years. Be gentle with him.', next: 'hub' },
      vault3: { text: '«AM PRIMIT DISPOZIȚIA.» In capitals. That is him. …Here. The key of the Strategic Reserve, Director\'s copy. If the pumpkin asks, you never saw me. I am on break.', action: (c) => { c.take('formVaultSigned'); c.give('vaultKey'); c.setStage('vault', 50); }, next: 'hub' },
      stamp1: { text: 'The stamp is on the desk. I am on break. The stamp is not on break.', options: [{ text: 'So I can stamp it myself?', next: 'stamp2' }] },
      stamp2: { text: 'I did not say that. I said the stamp is not on break. What the stamp does on its own time is its business.', next: 'hub' },
      long: { text: 'Since 1998. On break since 1999.', next: 'hub' },
      bye: { text: 'Next!', end: true },
    },
  },

  // ------------------------------------------------------------------ DR. CEAPĂ
  ceapa: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Ah! A visitor! Do you know what is at the centre of an onion?', 'Shh. I am at a delicate layer.', 'Welcome to my laboratory. Do not cry. Or do. The onion permits it.'],
        options: [
          { text: 'Tell me about your research.', next: 'research' },
          { text: 'Doamna Floarea needs the yellow pepper.', cond: (c) => c.active('peppers') && !c.has('pepperYellow') && !c.G.removed['tower:yellowPepper'], next: 'yq' },
          { text: 'What is the Ceremonial Onion?', next: 'cer1' },
          { text: 'Why do you have a satellite dish?', next: 'dish' },
          { text: 'Can mushrooms enter the canonical recipe?', next: 'mush' },
        ],
      },
      research: { text: 'Nine years. One onion. I am peeling it layer by layer to reach the centre. The centre may contain the answer. To what? We will know when we get there. I estimate two more layers. I have estimated that for six years.', next: 'hub' },
      yq: {
        text: 'The yellow pepper? It is under study. Answer my question and I will consider the study complete. What is at the centre of the onion?',
        options: [
          { text: 'More onion.', next: 'yRight' },
          { text: 'Nothing.', next: 'yNothing' },
          { text: 'Tears.', next: 'yTears' },
          { text: 'Zacuscă.', check: { skill: 'zacusca', min: 18 }, next: 'yZac', fail: 'yZacFail' },
        ],
      },
      yRight: { text: 'YES. Finally! Someone who understands! Take the pepper. I have finished studying it. It is a pepper. Tell Floarea the research was conclusive.', action: (c) => { c.give('pepperYellow'); c.G.removed['tower:yellowPepper'] = true; c.event('removeWorldItem', 'tower:yellowPepper'); c.useSkill('cooking', 2); }, next: 'hub' },
      yNothing: { text: 'Nihilist. Out. …No, stay. But think about what you said. Think about it very hard. Then come back.', next: 'hub' },
      yTears: { text: 'Poetic. Wrong, but poetic. The tears are on the outside. Think deeper. Think inner.', next: 'hub' },
      yZac: { text: '…That is not correct. But it is so beautiful that I will give you the pepper anyway. Go. Before I start crying for unscientific reasons.', action: (c) => { c.give('pepperYellow'); c.G.removed['tower:yellowPepper'] = true; c.event('removeWorldItem', 'tower:yellowPepper'); }, next: 'hub' },
      yZacFail: { text: 'Zacuscă? At the centre of an onion? You have been talking to the monks. Or to Floarea. Either way: no.', next: 'hub' },
      cer1: { text: 'Eleven layers. One more than is safe. It is required for certain rites. Ancient doors. Monasteries. Weddings in Moldavia.', options: [{ text: 'Could I have it?', next: 'cer2' }] },
      cer2: {
        text: (c) => (c.done('peppers') ? 'You helped Floarea. She is terrifying, and she trusts you. So I trust you. Take it. It is on the table. Do not peel it. Promise me.' : 'No. You have not earned the trust of a man who trusts no vegetable.'),
        action: (c) => { if (c.done('peppers')) c.set('allow_ceapa'); }, next: 'hub',
      },
      dish: { text: 'To receive signals. From whom? From the onions of other worlds. Also, sports channels.', next: 'hub' },
      mush: { text: 'Mushrooms are not vegetables. They are a different kingdom. Fungi. They belong to the dark. If you put the dark into zacuscă, the zacuscă will look back at you.', next: 'hub' },
      bye: { text: 'Do not cry on your way out. Or do. It is allowed here.', end: true },
    },
  },

  // ------------------------------------------------------------------ MITICĂ & TACHE
  mitica: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (!c.done('fence')
          ? ['Forty centimetres. Do you know what forty centimetres is? It is my grandfather\'s walnut tree, my mother\'s roses and the dignity of this family.', 'Shh. He is listening. He is always listening.']
          : c.flag('fenceResolution') === 'Mitică'
            ? ['The Register of 1948. Read out loud, in front of witnesses. (He pats the fence.) Mine.', 'He still moves it at night. Two centimetres. I move it back in the morning. Some things are tradition.']
            : c.flag('fenceResolution') === 'Tache'
              ? ['The Register is lying. Registers have always lied. (He glares at the fence.) Morally, it is mine.', 'Forty centimetres. I gave them to history. History owes me.']
              : ['(He and Tache have one bottle between them, standing on the fence post.) Twenty-seven years. We could have been drinking since 1998.', 'Tache\'s țuică is terrible. I drink it anyway. That is friendship.']),
        options: [
          { text: 'What is the dispute about?', cond: (c) => !c.active('fence') && !c.done('fence'), next: 'what' },
          ...fenceOptions('Mitică'),
          { text: 'Why not just talk to Nea Tache?', next: 'talk' },
          { text: 'How is the fence?', cond: (c) => c.done('fence'), next: 'after' },
          { text: 'Do you smell burning at night?', cond: (c) => c.active('nightFire') && c.quest('nightFire') < 30, next: 'smoke' },
        ],
      },
      smoke: {
        text: 'Every night! Plastic! After one o\'clock, from over THERE. (He points at Tache\'s yard without looking at it.) I have said nothing. For a year I have said nothing. I am saying it now: behind his house, by the coop. Go after one, and do not let him see you coming. He has the ears of a bat and the morals of a goose.',
        action: (c) => c.set('trashHint'),
        next: 'hub',
      },
      what: { text: 'Tache moved the fence forty centimetres into my land. In 1998. Then I moved it back. Then he moved it. We are now in the twenty-seventh year.', options: [{ text: 'How can I help?', next: 'help' }] },
      help: {
        text: 'Find the property records. The ancient ones. The Primărie has them in the Archive, behind a door nobody has opened since the jar inventory of 1991. Prove I am right. Or prove he is wrong. Both are acceptable.',
        action: (c) => c.startQuest('fence'), next: 'hub',
      },
      talk: { text: 'Talk to Tache? I would rather talk to the fence. The fence, at least, does not lie.', next: 'hub' },
      after: { text: (c) => (c.flag('fenceResolution') === 'both' ? 'We drank. We cried. We moved the fence one more time, for old times\' sake, and then back. It is a good fence.' : 'The fence is where it is. For now. The night is long.'), next: 'hub' },
      ...fenceNodes('Mitică', 'Tache'),
      bye: { text: 'Tell Tache nothing.', end: true },
    },
  },
  tache: {
    start: (c) => (c.npc.slot?.burn ? 'burning' : 'hub'),
    nodes: {
      burning: {
        text: ['What? What are you looking at? I am… warming my hands. It is a cold night. (It is not a cold night.)', 'Go home. There is nothing to see. There is a little smoke to see. Go home.'],
        options: [
          { text: 'You are burning plastic, Nea Tache.', next: 'burning2' },
          { text: '(Call it in on the station.)', cond: (c) => c.has('statie') && c.active('nightFire') && c.quest('nightFire') < 30, action: (c) => { c.end(); setTimeout(() => c.G.trashFire?.radio(), 80); } },
          { text: 'Good night, Nea Tache.', end: true },
        ],
      },
      burning2: { text: 'Plastic? These are documents. Historical documents. Bags from 1987, slippers from 1974, a raincoat from the Revolution. Archives burn. That is what archives are for. Mitică burns leaves, why should I not burn history?', options: [{ text: 'Good night, Nea Tache.', end: true }] },
      hub: {
        hub: true,
        text: (c) => (!c.done('fence')
          ? ['You talked to Mitică. I can smell it. He smells of lies and walnuts.', 'This side of the fence is mine. That side is disputed. The fence itself is a matter for history.']
          : c.flag('fenceResolution') === 'Tache'
            ? ['1948! In ink! (He waves at Mitică\'s house.) He is pretending he cannot hear. He can hear.', 'My father put the fence there, and the Register says so. My geese approve.']
            : c.flag('fenceResolution') === 'Mitică'
              ? ['The Register. Pah. In 1948 everything was lying. (He moves a stone along the fence with his foot. Two centimetres.)', 'I have photographs from 1974. Somewhere. They will say a different thing.']
              : ['Mitică is not so bad. His țuică is terrible, but he is not so bad. (He fills two glasses.)', '(He nods across the fence.) We measured from the walnut tree. Twice. Then we stopped measuring.']),
        options: [
          { text: 'What is the dispute about?', cond: (c) => !c.active('fence') && !c.done('fence'), next: 'what' },
          ...fenceOptions('Tache'),
          { text: 'Do you have proof?', next: 'proof' },
          { text: 'How is the fence?', cond: (c) => c.done('fence'), next: 'after' },
        ],
      },
      what: { text: 'Mitică claims my fence is on his land. My fence has been where it is since my father put it there. Except for the times Mitică moved it. Which were all the times.', options: [{ text: 'How can I help?', next: 'help' }] },
      help: { text: 'The Register! The Agricultural Register of 1948, in the Primărie archive. Find it and read it to him. Loudly.', action: (c) => c.startQuest('fence'), next: 'hub' },
      proof: { text: 'I have photographs from 1974. Somewhere. In a box. In the attic. Under the other box. The other box is also important.', next: 'hub' },
      after: { text: (c) => (c.flag('fenceResolution') === 'both' ? 'Mitică is not so bad. His țuică is terrible, but he is not so bad.' : 'Ask me again in another twenty-seven years.'), next: 'hub' },
      ...fenceNodes('Tache', 'Mitică'),
      bye: { text: 'Tell Mitică nothing. And tell him I said that.', end: true },
    },
  },

  // ------------------------------------------------------------------ MONASTERY
  borcan: {
    // (the Recipe already on the plateau, in Mădălina Iuga's sleeve: there is nothing left to find)
    start: (c) => (!c.active('recipe') && !c.done('recipe') && !c.flag('recipeIuga') && !c.done('reteta') ? 'intro' : 'hub'),
    nodes: {
      intro: { text: 'Child. You arrive in a dark hour. The Original Recipe… has vanished from the Archive.', noEscape: true, options: [{ text: 'Vanished?', next: 'intro2' }] },
      intro2: {
        text: 'Four hundred years it rested in the cupboard of the Archive. On Tuesday, it was gone. Thieves! The jar bandits of Peștera Cepei, without doubt. Or the Pepper Reformists. Or both, working together, which would be worse.',
        options: [{ text: 'I will find it.', next: 'intro3' }, { text: 'Have you checked everywhere?', next: 'intro2b' }],
      },
      intro2b: { text: 'Everywhere? We are monks, not detectives. We checked the cupboard. Twice. It was empty both times.', options: [{ text: 'I will find it.', next: 'intro3' }] },
      intro3: { text: 'Bless you. Begin in the Archive — the building on the north side of the courtyard. Brother Chiril will let you pass. Do not touch the jars on the shelves. Or do, but quietly.', action: (c) => c.startQuest('recipe'), end: true },
      hub: {
        hub: true,
        // (given to Mădălina Iuga instead — A Recipe for the Plateau — the Recipe is not safe any more)
        text: (c) => (c.flag('recipeIuga')
          ? ['(He does not look up from his prayer book.) The Recipe is on the plateau, in an old woman\'s sleeve. Four hundred years in a cupboard, and it left in a sleeve.', 'We pray for the thief. It is the rule. We do not enjoy it.']
          : c.succeeded('recipe') ? ['Child. The Recipe is safe, in a dry cupboard, with a guard. Two guards. One is Paftenie, as penance.', 'Bless this jar, and the jar after it.'] : ['Any news of the Recipe, child?', '*on the brick phone* …yes, Your Eminence. Still missing. Yes, damp. — Ah. Child. News?']),
        options: [
          { text: 'I found the Original Recipe.', cond: (c) => c.has('recipe') && c.active('recipe'), next: 'found' },
          { text: 'The bandits had the recipe!', cond: (c) => c.has('fakeRecipe') && c.active('recipe'), next: 'fake' },
          { text: 'Any new information?', cond: (c) => c.active('recipe'), next: 'info' },
          { text: 'Tell me about the Order.', next: 'order' },
          { text: 'About your phone…', next: 'phone' },
          { text: 'Could you bless my jar?', cond: (c) => c.has('zacusca') && c.flag('blessDay') !== (c.G.clock?.day ?? 1), next: 'bless' },
          { text: 'What is the First Borcan?', cond: (c) => c.inventory?.read?.has?.('bookRecipeBefore') || c.flag('sawCellarBelow') || c.G.inventory.read.has('bookRecipeBefore'), next: 'first' },
        ],
      },
      info: { text: (c) => (c.quest('recipe') >= 30 ? 'Brother Paftenie has been… strange. He waters the garden at night. He hums. He has been eating in the kitchen and not at the table. I know nothing more.' : 'Brother Chiril saw nothing. Brother Paftenie saw nothing, very insistently. Perhaps you should speak with him.'), next: 'hub' },
      fake: {
        text: 'Let me see… "ZACUSCĂ — SECRET"… "FASOLE"… BEANS?! This is not the Recipe! This is HERESY wearing a seal! Take this filth away. …No, give it to me. I will burn it. With prayer.',
        action: (c) => { c.take('fakeRecipe'); c.set('fakeRecipeShown'); if (c.quest('recipe') < 30) c.setStage('recipe', 30); },
        options: [{ text: 'Then where is the real one?', next: 'fake2' }],
      },
      fake2: { text: 'Close. I feel it. Close and dry. Speak to Brother Paftenie. Look in his cell, by the refectory. He will forgive you. Eventually.', next: 'hub' },
      found: { text: 'The Recipe! Where?! Where was it?!', noEscape: true, options: [{ text: 'In the kitchen cupboard. Beside the stove. Where it is warm and dry.', next: 'found2' }] },
      found2: {
        text: 'The kitchen. Beside the stove. Where it is warm… and dry. …BROTHER PAFTENIE! …Forgive me, child. Take this, with the gratitude of the Order: our holy zacuscă, and the Blessing of the Borcan. May your food nourish you twice.',
        action: (c) => {
          c.take('recipe'); c.complete('recipe');
          // (promised to the old woman on the plateau as well: that promise cannot be kept now)
          if (c.active('reteta')) c.failQuest('reteta', 'The Original Recipe is back in the monks\' cupboard, with two guards, one of them Paftenie, as penance. Mădălina Iuga will have to grow old without it.');
        },
        next: 'hub',
      },
      order: { text: 'We are the Order of the Sacred Borcan. We guard the Recipe, bless the jars and argue about the oil. It is a holy life. Mostly the argument part.', next: 'hub' },
      phone: { text: 'A gift from the Metropolitan. It has one button. It calls him. He never answers. Still, I call. Faith is calling someone who does not answer.', next: 'hub' },
      bless: { text: 'Hold it up. …In the name of the harvest, the pepper and the patient lid: be blessed. There. It will taste the same, but you will know.', action: (c) => { if (c.take('zacusca')) { c.give('zacuscaMonastery'); c.set('blessDay', c.G.clock?.day ?? 1); c.achieve('blessed'); } }, next: 'hub' },
      first: { text: '…Who told you that name? No. Do not answer. Go in peace, child. And do not say those words again. Not here. Not anywhere with a cellar.', next: 'hub' },
      bye: { text: 'Go with God. And with lids.', end: true },
    },
  },
  pafnutie: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Ah. Hello. Beautiful weather. Dry. Very dry. Not damp at all. Why are you looking at me like that?', 'Peace be with you. I was just… gardening. Yes.'],
        options: [
          { text: 'Do you know anything about the missing Recipe?', cond: (c) => c.active('recipe') && c.quest('recipe') < 40, next: 'r1' },
          { text: 'You moved it, didn\'t you?', cond: (c) => c.active('recipe') && c.quest('recipe') >= 20 && c.quest('recipe') < 40, check: { skill: 'gossip', min: 18 }, next: 'confess', fail: 'deny' },
          { text: 'What do you grow here?', next: 'grow' },
          { text: 'Are you all right? You seem nervous.', next: 'nervous' },
        ],
      },
      r1: {
        text: 'The Recipe? Missing? Terrible. A terrible thing. I know nothing. I was in the garden. I am always in the garden. Except when I am in the kitchen. Which is warm. Very warm. And dry. I mention it for no reason.',
        action: (c) => { if (c.quest('recipe') < 30) c.setStage('recipe', 30); }, next: 'hub',
      },
      confess: {
        text: 'I… the Archive is damp. The water comes through the wall. The Recipe was getting soft at the corners. So I put it somewhere dry. The cupboard beside the stove, in the kitchen. I was going to tell Father Borcan. I told the cupboard. I meant to tell him. Please — let me tell him. No. You tell him. I will be in the garden. Forever.',
        action: (c) => { c.setStage('recipe', 40); }, next: 'hub',
      },
      deny: { text: 'Moved it? I? A humble gardener? I have never moved anything in my life except vegetables. And soil. And, once, a cupboard. Unrelated. Goodbye.', next: 'hub' },
      grow: { text: 'Peppers, eggplant, onions. The holy trinity. Also beans, but only for soup. ONLY for soup. Please write that down somewhere official.', next: 'hub' },
      nervous: { text: 'Nervous? No. It is the… coffee. We do not drink coffee. It is the lack of coffee.', next: 'hub' },
      bye: { text: 'Go in peace. Dry peace.', end: true },
    },
  },
  chiril: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Keep your hands where I can see them. Especially near the jars.', 'Pilgrim. You may enter. You may not touch.'],
        options: [
          { text: 'What is this place?', next: 'what' },
          { text: 'May I enter?', next: 'enter' },
          { text: 'Has anything been stolen recently?', cond: (c) => c.active('recipe'), next: 'stolen' },
        ],
      },
      what: { text: 'The Monastery of the Sacred Borcan. Founded 1612. Re-founded 1712. Re-re-founded in 1990, when we got the roof back.', next: 'hub' },
      enter: { text: 'Pilgrims may enter. Thieves may not. Which are you?', options: [{ text: 'A pilgrim.', next: 'enter2' }, { text: 'Depends on the jar.', next: 'enter3' }] },
      enter2: { text: 'Good. Go. I will be watching. I am always watching. It is my ministry.', next: 'hub' },
      enter3: { text: '…Honest, at least. Go in. I will be watching you specifically.', next: 'hub' },
      stolen: { text: 'Nothing gets past me. Nothing. Except, apparently, the Recipe. I do not wish to discuss it.', next: 'hub' },
      bye: { text: 'Hands. Visible.', end: true },
    },
  },

  // ------------------------------------------------------------------ FOREST & FACTORY
  silviu: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Ocolul Silvic. This forest is protected. By me. Mostly with paperwork.', 'Do you have Form 14b? Nobody has Form 14b.'],
        options: [
          { text: 'Is the forest dangerous?', next: 'danger' },
          { text: 'The Mayor sent Form 14b.', cond: (c) => c.active('bureau') && c.has('form14b'), next: 'f1' },
          { text: 'I have the Village Council Stamp. Shall we just… stamp it?', cond: (c) => c.active('bureau') && c.has('form14b') && c.has('stamp'), next: 'fStamp' },
          { text: 'Where is Borcanu de Sus?', next: 'sus' },
          { text: 'Can I cut some wood?', next: 'wood' },
        ],
      },
      danger: { text: 'Wolves in the north-east. Bandits near the cave in the north-west. Mushrooms everywhere. The mushrooms are the most dangerous. They do not look dangerous. That is their method.', next: 'hub' },
      f1: { text: 'Form 14b requires the signature of the Mayor before my stamp.', options: [{ text: 'He wants your stamp before his signature.', next: 'f2' }] },
      f2: { text: 'Then he must send Form 14c, requesting my stamp in advance of his signature.', options: [{ text: 'There is no Form 14c.', next: 'f3' }] },
      f3: {
        text: 'Exactly. You see the difficulty. It has been this way since 2016. The tree on the road has become part of the road.',
        options: [
          { text: '[Annex 14b] Article 9: in emergencies, the stamp may precede the signature.', cond: (c) => c.G.inventory.read.has('bookForester'), next: 'fWin' },
          { text: 'Article 9: in emergencies, the stamp may precede the signature.', cond: (c) => !c.G.inventory.read.has('bookForester'), check: { skill: 'bureaucracy', min: 20 }, next: 'fWin', fail: 'fLose' },
          { text: 'I will talk to the Mayor again.', next: 'hub' },
        ],
      },
      fWin: { text: '…Article 9. Of the Annex? There is an Article 9 in the Annex. You are right. I am shocked. Here: stamped. And signed, because I am also authorised to sign, which nobody ever asks.', action: (c) => { c.take('form14b'); c.give('form14bDone'); c.useSkill('bureaucracy', 3); }, next: 'hub' },
      fLose: { text: 'Article 9 of what? Please do not invent articles. Inventing articles is my job.', next: 'hub' },
      fStamp: { text: 'The Council Stamp? Then stamp both. Here, and here, and initial here. I did not see anything. I was doing paperwork.', action: (c) => { c.take('form14b'); c.give('form14bDone'); }, next: 'hub' },
      sus: { text: 'Up there, on the cliff, north-west. The old road is closed — landslide, 1994; I filed the report, the report is also closed. Since 1998 there is the provisional road, round the cliff. Provisionally. The Rodac Trac goes up every two hours, from the autogara.', next: 'hub' },
      wood: { text: 'With Form 14b.', next: 'hub' },
      bye: { text: 'Do not pick the red mushrooms. I say this every day. Every day somebody picks the red mushrooms.', end: true },
    },
  },
  ilarion: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Sit, traveller. The fire knows your name. It pronounces it wrong.', 'The receipt said you would come. It did not say when. Receipts never do.'],
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Tell me the prophecy.', next: 'prophecy' },
          { text: 'What is the Cellar Below the Cellar?', next: 'cellar' },
          { text: 'Teach me something.', cond: (c) => !c.flag('power_flame'), next: 'teach' },
          { text: 'Have you seen wolves?', next: 'wolves' },
        ],
      },
      who: { text: 'I was a cashier at the Universal Store in the city. One day in 1989 the register printed a prophecy instead of a receipt. I read it. I took off my apron. I walked here. I have been thinking ever since.', next: 'hub' },
      prophecy: {
        text: (c) => (c.flag('gotReceipt') ? 'You have it already. Read it again. It changes, if you are not looking.' : 'Here. Keep it. I know it by heart. Read it slowly. Especially the total.'),
        action: (c) => { if (!c.flag('gotReceipt')) { c.set('gotReceipt'); c.give('cosmicReceipt'); } }, next: 'hub',
      },
      cellar: { text: 'Some doors are closed because something is behind them. Some doors are closed because nothing is behind them. The worst doors are closed because something is behind them that is nothing.', next: 'hub' },
      teach: { text: 'Drink this. Then breathe out. Carefully. Away from the forest.', options: [{ text: 'Drink it.', next: 'teach2' }, { text: 'What is it?', next: 'teachWhat' }] },
      teachWhat: { text: 'It is the Moldavian Flame. Or it is very strong țuică. The distinction is theological.', options: [{ text: 'Drink it.', next: 'teach2' }] },
      teach2: { text: '…Good. Your eyes are watering. That is the flame finding its way out. When you need it, breathe — and it will come. Do not use it indoors. Do not use it near the monks.', action: (c) => { c.drunk(0.5); c.learn('flame'); }, next: 'hub' },
      wolves: { text: 'They come to the fire at night. I tell them about the prophecy. They leave. Everyone leaves when I tell them about the prophecy.', next: 'hub' },
      bye: { text: 'Go. The receipt has already been printed.', end: true },
    },
  },
  paznic: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.done('vault') ? ['Halt! …Ah, it is you. The Reserve is secure. I checked it twice. I have something to guard now. It is a good feeling.', 'Eighteen million jars, and one hero. Halt anyway. Practice.'] : ['Halt! Who goes there? …Ah. A visitor. Nobody visits. Carry on.', 'Halt. …I said halt mostly for practice.']),
        options: [
          { text: 'What are you guarding?', next: 'what' },
          { text: 'Can I go inside?', next: 'inside' },
          { text: 'Is there any copper wire in there?', next: 'copper' },
          { text: 'What are those… vegetables?', next: 'mutants' },
          { text: 'What is behind the steel door in the quarry?', cond: (c) => !c.active('vault') && !c.done('vault'), next: 'vaultWhat' },
          { text: 'Who has the key to the Strategic Reserve?', cond: (c) => c.quest('vault') === 10, next: 'vaultKey' },
          { text: 'Doamna Mirela needs your signature on Form 89/C.', cond: (c) => c.quest('vault') === 30 && c.has('formVault'), next: 'vaultSign' },
          { text: 'The Pumpkin King is dead. The Reserve is clear.', cond: (c) => c.quest('vault') === 70, next: 'vaultDone' },
        ],
      },
      vaultWhat: { text: 'The Strategic Reserve. Eighteen million jars of zacuscă, for the Fatherland, for a war, or for export, whichever came first. Locked since December 1989. At night something in there… sings. Low. Like a pumpkin.', action: (c) => c.startQuest('vault'), next: 'vaultKey' },
      vaultKey: { text: 'The key? The Director took it… no. The Director gave it to his secretary, the day he left for the city. A good secretary keeps a copy of everything. Her name was Mirela. She is at the Primărie now. On break, they say. Since 1999.', action: (c) => c.setStage('vault', 20), next: 'hub' },
      vaultSign: { text: '…A form? For me? Addressed to the guard of the site? Give it here. Let me see. «Dispoziție». A dispoziție! Thirty-five years I have waited for a piece of paper! Where do I sign? Here. And here. In capitals. With the date. And the hour. AM PRIMIT DISPOZIȚIA. There. Now I am guarding something officially.', action: (c) => { c.take('formVault'); c.give('formVaultSigned'); c.setStage('vault', 40); c.rep('paznic', 5); }, next: 'hub' },
      vaultDone: { text: 'Dead? The pumpkin? The one that sang? …Then the Reserve is secure. I will guard it. Every jar. I will count them, starting tomorrow, and I will finish in… in 2061. Thank you. Take these. Strategic. From the Fatherland. With interest.', action: (c) => c.complete('vault'), next: 'hub' },
      what: { text: 'The factory. From what? They never told me. In 1991 they said, "Guard it until further notice." The notice never came. I am still waiting for the notice.', next: 'hub' },
      inside: { text: 'Officially, no. Unofficially, I am asleep. I am asleep now. Look. Zzz.', next: 'hub' },
      copper: { text: 'Copper? This factory has more copper than the National Bank had gold. It just keeps it in strange places. Try the big hall. Mind the cauldron.', next: 'hub' },
      mutants: { text: 'They came in 1998, after the big storm, from the sludge pond. Peppers that walk. Eggplants that hold a grudge. Do not look them in the eye. They do not have eyes, but do not.', next: 'hub' },
      bye: { text: 'Halt. …Never mind. Go.', end: true },
    },
  },
  sandu: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Buongiorno! I mean — bună ziua. Welcome to my modest residence.', 'Look at that mud. Twelve metres of national shame. Not mine. The Primărie\'s.'],
        options: [
          { text: 'Why don\'t you pave the twelve metres in front of your house?', next: 'pave1' },
          { text: 'Your house is… impressive.', next: 'house' },
          { text: 'Can I come in?', next: 'in' },
          { text: 'What did you do in Italy?', next: 'italy' },
        ],
      },
      pave1: { text: 'It is twelve metres! Twelve! The Primărie must pave it. I pay taxes.', options: [{ text: 'Which taxes?', next: 'pave2' }] },
      pave2: { text: 'Taxes. In general. Somewhere. In Italy, maybe. The point is the principle. A man who paves his own road is a man who has given up on the state.', next: 'hub' },
      house: { text: 'Three floors, nine bedrooms, two lions. I live in the kitchen. The rest is for when people visit. Nobody visits. They cannot get through the mud.', next: 'hub' },
      in: { text: 'Not without an appointment. Appointments are made by my wife. My wife is in Italy.', next: 'hub' },
      italy: { text: 'Strawberries. Then construction. Then a bit more strawberries. Now I am retired. I retire in this house and look at the mud. It is very relaxing.', next: 'hub' },
      bye: { text: 'Ciao! I mean — pa!', end: true },
    },
  },

  // ------------------------------------------------------------------ GRANDMOTHERS & WALKERS
  veta: {
    start: 'hub',
    nodes: {
      hub: { hub: true, text: ['Come, come. I sell eggs. And advice. Which do you want?'], options: [{ text: 'Eggs, please.', action: (c) => c.shop('veta') }, { text: 'Advice.', next: 'advice' }, { text: 'Garlic zacuscă? What is it for?', next: 'garlicZac' }, { text: '(Hum «Nicăieri în Rigmani» while you browse)', cond: (c) => c.active('nuya') && !c.flag('vetaHummed'), next: 'hum' }] },
      garlicZac: { text: 'For walking home at night, child. A jar in the bag, and whatever gets up out of the cemetery stays down. My husband did not carry one, in 1998. Now he votes for the Mayor. Every time. (She crosses herself.) Buy two. One for you, one for the bag.', action: (c) => c.set('garlicHint'), next: 'hub' },
      advice: { text: (c) => advice(c), next: 'hub' },
      hum: { text: 'Nicăieri, nicăi… STOP. That song. Since that tricycle came, my hens lay square eggs. SQUARE. Do you know what a square egg does to a woman? …Fine. Buy your garlic. But you are buying it for yourself. I do not want to know who it is for.', action: (c) => c.set('vetaHummed'), next: 'hub' },
      bye: { text: 'Do not go out with wet hair!', end: true },
    },
  },
  ileana: {
    start: 'hub',
    nodes: {
      hub: { hub: true, text: ['Potatoes! Real potatoes! From the earth, not from a factory!'], options: [{ text: 'Let me see your potatoes.', action: (c) => c.shop('ileana') }, { text: 'Any advice?', next: 'advice' }, { text: 'Is the garlic for… anyone in particular?', cond: (c) => c.active('nuya') && !c.flag('ileanaGarlic'), next: 'garlic' }] },
      advice: { text: (c) => advice(c), next: 'hub' },
      garlic: { text: 'Garlic is for whoever pays. Even for a man with a tricycle and a radio that sings at my chickens all day. Rigmani, Rigmani. My rooster crows it now. In the morning. Off key. Here, one head for free, so he finishes the batch sooner. And tell him to learn a doina. Something sad. Something quiet.', action: (c) => { c.set('ileanaGarlic'); c.give('garlic', 1); }, next: 'hub' },
      bye: { text: 'Eat potatoes. They are good for the soul.', end: true },
    },
  },
  geta: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Floarea\'s zacuscă is too sweet. I would never say it to her face. I say it to everyone else.', 'Ah. You. Have you seen a jar? Gold lid?'],
        options: [
          { text: 'You lost a jar?', cond: (c) => !c.active('geta') && !c.done('geta'), next: 'lost' },
          { text: 'I found your jar.', cond: (c) => c.active('geta') && c.has('jarGeta'), next: 'found' },
          { text: 'Any advice?', next: 'advice' },
        ],
      },
      lost: { text: 'Stolen! A jar of my best zacuscă, gold lid. Taken in broad daylight. Probably by someone from Borcanu de Sus. If you find it, it is mine.', action: (c) => c.startQuest('geta'), next: 'hub' },
      found: { text: 'My jar! Where was it? …Under the bench at the bus stop? I never sit there. …I sat there once. On Tuesday. Never mind. Here, for your trouble — and do not tell Maria.', action: (c) => { c.take('jarGeta'); c.complete('geta'); }, next: 'hub' },
      advice: { text: (c) => advice(c), next: 'hub' },
      bye: { text: 'Close the window when you get home. The draught!', end: true },
    },
  },
  pantelimon: {
    start: 'hub',
    nodes: {
      hub: { hub: true, text: ['Good day. Or not. We will see.'], options: [{ text: 'Where are you going?', next: 'where' }, { text: 'Did you know Ion Borcănescu? The statue?', next: 'ion' }] },
      where: { text: 'To the shop. I go every day. I buy one bread. I come back. It is a good life. Long, but good.', next: 'hub' },
      ion: { text: 'Know him? He owed me a jar! Since 1974! He became a statue instead of paying. Typical Borcănescu. Look at him up there, holding MY jar.', next: 'hub' },
      bye: { text: 'Mind the potholes. They remember.', end: true },
    },
  },
  // ------------------------------------------------------------------ NUYA
  nuya: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metNuya');
          c.set('metNuya');
          return first
            ? 'Jó napot! Bună ziua! Stop, stop — you are standing in the presence of NUYA. Of the hit «Nicăieri în Rigmani». You know it. Everybody knows it. Even Rigmani knows it, and Rigmani is not happy.'
            : ['Jó napot, prietene! Back for more? You have taste.', 'Ah, my audience! The concert is free. The răcituri are not.', 'Hai, hai! Did you hear the bridge? Nobody listens to the bridge. The bridge is where the art is.'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Tell me about your hit.', next: 'song' },
          { text: 'Why Rigmani?', cond: (c) => c.flag('nuyaSong'), next: 'rigmani' },
          { text: 'Sing it again!', cond: (c) => c.G.nuya && !c.G.nuya.performing() && c.G.nuya.canSing(), action: (c) => { c.end(); c.event('nuya:sing'); } },
          { text: 'What are răcituri?', next: 'racituri' },
          { text: 'Show me your răcituri.', action: (c) => c.shop('nuya') },
          { text: 'Nice tricycle.', next: 'trike' },
          { text: 'Can I ride the tricycle?', cond: (c) => c.flag('nuyaTrike'), next: 'ride' },
          { text: 'You look worried.', cond: (c) => !c.active('nuya') && !c.done('nuya'), next: 'q1' },
          { text: 'Here is your garlic. Three heads.', cond: (c) => c.active('nuya') && c.has('garlic', 3), next: 'qdone' },
          { text: 'About the garlic…', cond: (c) => c.active('nuya') && !c.has('garlic', 3), next: 'qwait' },
        ],
      },
      who: { text: 'Nuya. Csángó, from the villages beyond Bacău, where my grandmother prayed in Latin, my mother sang in Hungarian, and the whole family argued in Romanian. I came to Borcanu de Jos for one concert. That was four years ago. The concert is still going.', next: 'hub' },
      song: {
        text: '«Nicăieri în Rigmani». A song about searching. I went everywhere looking for răcituri like my mother made. Bacău. Roman. Onești. Rigmani. Nowhere! Nicăieri! I wrote it on the tricycle, between Roman and a pothole. It went to number one. In the tricycle charts.',
        action: (c) => c.set('nuyaSong'),
        next: 'hub',
      },
      rigmani: { text: 'Because it rhymes with «mami». Art is ninety percent rhyme and ten percent suffering, and I had already done the suffering. People ask: is Rigmani a village near Onești? Is it Germany, said by a Csángó after the third pălincă? Rigmani is wherever they serve you a cold soup and call it răcituri. I have been to many Rigmanis.', next: 'hub' },
      racituri: { text: 'Piftie, the Wallachians say. Răcituri, we say in Moldova. Pig trotters, garlic, bay leaf, one cold night on the porch. It trembles on the plate like a bride before the wedding. You eat it cold, with vinegar, or mustard, or tears.', next: 'hub' },
      trike: { text: 'Yellow, like a pepper in August. Three wheels: one for the music, one for the răcituri, one for balance. I had a bicycle once. It fell over. The tricycle never falls. Like the Csángó.', action: (c) => c.set('nuyaTrike'), next: 'hub' },
      ride: { text: 'Nobody rides the tricycle. My cousin rode the tricycle once. To Rigmani. He came back on foot, with a song. Not this song. A sad one.', next: 'hub' },
      q1: {
        text: 'Worried? Nuya? …Yes. The răcituri finish at four o\'clock, and for the next batch there is no garlic. The babas who grow garlic will not sell to me. They say my music makes their hens stop laying. Slander! The hens dance. A dancing hen has no time for eggs.',
        options: [{ text: 'I can buy the garlic for you.', next: 'q2' }, { text: 'Good luck with that.', next: 'hub' }],
      },
      q2: { text: 'Three heads. Baba Veta has some, Baba Ileana has more. Do not mention my name. Do not hum the song. They will know. They always know.', action: (c) => c.startQuest('nuya'), next: 'hub' },
      qwait: { text: 'Three heads of garlic. Without garlic, răcituri are just… trembling meat. Nobody wants trembling meat. Except in Rigmani.', next: 'hub' },
      qdone: {
        text: 'GARLIC! Köszönöm! Mulțumesc! Thank you, in all three languages! Here — the great bowl, first of the new batch. And this: my cassette. The only copy. Well — the only copy I have on me.',
        action: (c) => { c.take('garlic', 3); c.complete('nuya'); },
        next: 'hub',
      },
      bye: { text: ['Isten áldjon! God bless! And remember: nicăieri!', 'Hai, pa! Come back for the second show. And the third.'], end: true },
    },
  },
  // ------------------------------------------------------------------ NEA ILIE, driver of the Rodac Trac
  ilie: {
    start: 'hub',
    bye: 'See you on the bend.',
    nodes: {
      hub: {
        hub: true,
        text: ['Rodac Trac. Tickets from the driver. I am the driver.', 'Get on or get out of the door. The door is not a waiting room.', 'Every two hours. The road decides the minutes.'],
        options: [
          { text: 'When do we leave?', next: 'when' },
          { text: 'Why "Rodac Trac"?', next: 'name' },
          { text: 'Tell me about the road.', next: 'road' },
          { text: 'Is that methane on the roof?', next: 'methane' },
          { text: 'Is there no other way up?', next: 'other' },
          { text: 'I want a season ticket.', cond: (c) => !c.has('abonamentRodac'), next: 'abon' },
          { text: 'What do they say in Borcanu de Sus?', next: 'sus' },
        ],
      },
      when: { text: (c) => busWhen(c), next: 'hub' },
      name: { text: 'RO from România, DAC from the factory in Brașov, 1987. TRAC from "tractor": in 1998, when the provisional road was new, we pulled the bus up the bend with a tractor. Twice. The name stayed. The tractor went home.', next: 'hub' },
      road: { text: 'The old road is under the landslide since 1994. The provisional one is from 1998: six months, they said. It runs along the foot of the cliff, turns on the terrace and climbs once round the rock. Twenty-two per cent. I go up in first gear and pray in second.', next: 'hub' },
      methane: { text: 'Four cylinders. Methane is cheap and the bus is old, so we understand each other. Do not smoke on the bus. Do not smoke near the bus. If you must smoke, smoke in Borcanu de Jos. It is used to it.', next: 'hub' },
      other: { text: 'On foot, on the provisional road, if you have the knees. Or Taxi Caxi, the Părinte\'s Dacia, if you have the money and Mache has had his coffee. But there is one licence for a bus on that road and it is in my pocket. I am the line. The line is me.', next: 'hub' },
      abon: {
        text: 'Sixty thousand. Valid for as long as I am. I stamp it with my thumb: the stamp is up in the old townhall, in a safe nobody can open.',
        options: [
          { text: 'Here. (Pay 60,000 LEI)', cond: (c) => c.money() >= 60000, action: (c) => { c.pay(60000); c.give('abonamentRodac'); }, next: 'abonOk' },
          { text: 'Too much for a bus.', next: 'hub' },
        ],
      },
      abonOk: { text: 'Done. You are a regular now. Regulars sit at the back and complain about the young.', next: 'hub' },
      sus: { text: 'That the mayor of Borcanu de Jos has not been up since the election. That Viorica puts mushrooms in the zacuscă and the zacuscă is better for it. That Relu and Feri collect for the bank now. Do not owe the bank money.', next: 'hub' },
      bye: { text: ['Hold on to something.', 'Next stop: wherever the road says.'], end: true },
    },
  },
  // ------------------------------------------------------------------ BANK-COR: three clerks, one harmony
  bankcor: {
    start: (c) => (c.flag('bankBankrupt') ? 'busk' : inBank(c) ? 'hub' : 'after'),
    speaker: (c) => (c.flag('bankBankrupt') ? 'Corul «Ex-Bank-Cor»' : 'Bank-Cor'),
    speakerTitle: (c) => (c.flag('bankBankrupt') ? 'Dorel · Remus · Mihai — retired bankers, working choristers' : 'Dorel · Remus · Mihai — windows 1, 2 and 3'),
    bye: 'Thank you, gentlemen.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metBankCor');
          c.set('metBankCor');
          if (first) return sung(['T', 'Good day, good day, a ve-ry good daaay!'], ['D', 'Welcome to Bank-Cor…'], ['M', '…where the interest is in harmony!'], ['R', 'How may we help you, dear client?']);
          return [
            sung(['T', 'Welcome back, welcome baaack!'], ['R', 'The bank is open, and so are we!']),
            sung(['M', 'A client! A client!'], ['D', 'A client with a face we know!'], ['T', 'How may we heeelp?']),
            sung(['R', 'Good day to you, good day!'], ['D', 'Good day to your wallet!'], ['T', 'How may we heeelp?']),
          ];
        },
        options: [
          { text: 'I would like a loan.', cond: (c) => !c.flag('loan'), next: 'loan' },
          { text: 'How much do I owe?', cond: (c) => !!c.flag('loan'), next: 'owe' },
          { text: (c) => `I want to repay my loan. (${c.fmt(c.G.bank?.owedNow() || 0)})`, cond: (c) => !!c.flag('loan'), next: 'repay' },
          { text: 'Why do you sing?', next: 'why' },
          { text: 'Who are Relu and Feri?', next: 'collectors' },
          { text: 'Shouldn\'t there be four of you?', next: 'four' },
          { text: 'Can I open a savings account?', next: 'savings' },
        ],
      },
      loan: {
        text: sung(['R', 'How much would you like to borrow?'], ['M', 'A hundred thousand?'], ['D', 'Three hundred thousaaand?'], ['T', 'Or a mi-li-ooon?']),
        options: [
          ...[100000, 300000, 1000000].map((a) => ({ text: (c) => c.fmt(a), action: (c) => c.set('_loanAmt', a), next: 'term' })),
          { text: 'Nothing, thank you. I was only listening.', next: 'hub' },
        ],
      },
      term: {
        text: sung(['T', 'For how many days?'], ['D', 'One day: ten per cent!'], ['R', 'Three days: twen-ty-five!'], ['M', 'Seven days: fif-ty!'], ['T', 'Not a day more — se-ven is the law!']),
        options: (c) => [
          ...[[1, 'One day'], [3, 'Three days'], [7, 'Seven days']].map(([d, label]) => ({
            text: (cc) => { const o = cc.G.bank.terms(cc.flag('_loanAmt'), d); return `${label}: repay ${cc.fmt(o.owed)} by ${cc.G.bank.dueText(o.due)}.`; },
            action: (cc) => cc.set('_loanDays', d),
            next: 'sign',
          })),
          { text: 'Eight days?', next: 'eight' },
          { text: 'Let me think about it.', next: 'hub' },
        ],
      },
      eight: { text: sung(['D', 'Eight?'], ['R', 'Eight!'], ['M', 'EIGHT?!'], ['T', 'Se-ven is the law, se-ven is the law!'], ['D', '(quietly): Costică asked for eight.']), next: 'term' },
      sign: {
        text: (c) => {
          const o = c.G.bank.terms(c.flag('_loanAmt'), c.flag('_loanDays'));
          return sung(['D', 'Sign here…'], ['R', '…and here…'], ['M', '…and here, in the bass clef.'], ['T', `You will pay back ${spellLei(o.owed)},`], ['T', `by ${dueSung(o.due)}.`], ['D', 'And if you do not pay…'], ['D', '(very low, spoken): Relu and Feri will come.']);
        },
        options: [
          { text: '[Sign] Take the money.', action: (c) => c.G.bank.take(c.flag('_loanAmt'), c.flag('_loanDays')), next: 'signed' },
          { text: 'On second thought, no.', next: 'hub' },
        ],
      },
      signed: { text: sung(['T', 'The money is yours!'], ['M', 'The debt is ours!'], ['R', 'No — the debt is yours!'], ['T', 'The debt is yooours!']), next: 'hub' },
      owe: {
        text: (c) => {
          const B = c.G.bank, L = c.flag('loan');
          if (!L) return sung(['T', 'You owe us no-thing!']);
          if (L.dispatched) return sung(['D', `You owe ${spellLei(B.lateOwed())},`], ['R', 'with Relu and Feri\'s travel expenses.'], ['M', 'They are already on the road…'], ['T', 'Pay, and we call them baaack!']);
          const h = B.hoursLeft();
          return sung(['R', `You owe ${spellLei(L.owed)}…`], ['D', `…by ${dueSung(L.due)}…`], ['M', h < 24 ? 'That is very, very soon!' : `That is in ${words(Math.floor(h / 24))} days!`], ['T', 'Do not be late, do not be laaate!']);
        },
        next: (c) => (inBank(c) ? 'hub' : 'after'),
      },
      repay: {
        text: sung(['M', 'You came back!'], ['R', 'You came back with the money?'], ['D', 'Relu will be so disappointed.']),
        options: [
          { text: (c) => `Pay ${c.fmt(c.G.bank.owedNow())}.`, cond: (c) => c.money() >= c.G.bank.owedNow(), action: (c) => c.G.bank.repay(), next: 'repaid' },
          { text: 'I do not have it all yet.', next: 'notyet' },
        ],
      },
      repaid: { text: sung(['T', 'Paid! Paid! Paid in fuuull!'], ['M', 'A good client, a good client!'], ['D', 'Relu will sit on his bench and sulk.'], ['R', 'Come back soon. With interest!']), next: 'hub' },
      notyet: { text: (c) => sung(['R', 'Then hurry, then hurry…'], ['D', c.flag('loan')?.dispatched ? 'They are coming already.' : 'Se-ven is the law.']), next: 'hub' },
      why: { text: sung(['R', 'In nineteen eighty-seven we won the county choir festival.'], ['M', 'In ninety-six the choir got a banking licence, by mistake.'], ['D', 'The form said «Cor». The man at the county read «Corp».'], ['T', 'We kept the licence, and we kept the sing-iiing!']), next: (c) => (inBank(c) ? 'hub' : 'after') },
      collectors: { text: sung(['D', 'Relu Pietricelu: small and hard, like a pebble in your shoe.'], ['R', 'Feri Sămădăul: he has a notebook, and you could be in it.'], ['M', 'They live in Borcanu de Sus…'], ['T', '…and they come down on the Rodac Trac!']), next: (c) => (inBank(c) ? 'hub' : 'after') },
      four: { text: sung(['M', 'There were four of us.'], ['R', 'Costică sang the lead.'], ['D', 'He took a loan.'], ['M', '(quietly): He did not pay.'], ['T', 'We do not talk about Costi-căăă!']), next: (c) => (inBank(c) ? 'hub' : 'after') },
      savings: { text: sung(['T', 'No.']), next: 'hub' },
      // ---- after five, in the inn
      after: {
        hub: true,
        text: [
          sung(['T', 'The bank is clo-osed, the bank is clo-osed!'], ['R', 'Come tomorrow at nine.'], ['M', 'After five we sing for free!']),
          sung(['D', 'After hours…'], ['M', '…we are only a choir.'], ['T', 'A small one. A good one!']),
        ],
        options: [
          { text: 'Sing me something.', next: 'song' },
          { text: 'How much do I owe?', cond: (c) => !!c.flag('loan'), next: 'owe' },
          { text: 'Why do you sing?', next: 'why' },
          { text: 'Who are Relu and Feri?', next: 'collectors' },
          { text: 'Shouldn\'t there be four of you?', next: 'four' },
        ],
      },
      song: { text: BALLAD, next: (c) => (c.flag('bankBankrupt') ? 'busk' : inBank(c) ? 'hub' : 'after') },
      // ---- after the bankruptcy: the square, a hat on the ground
      busk: {
        hub: true,
        text: (c) => {
          const first = !c.flag('buskMet');
          c.set('buskMet');
          if (first) return sung(['T', 'Bank-Cor has gone bank-ruuupt!'], ['D', 'Because of you…'], ['M', '…but we are free!'], ['R', 'A coin for the choir?']);
          return [sung(['T', 'A coin, a coin, for the ex-bank-eeers!']), sung(['M', 'Our ruin!'], ['R', 'Our client!'], ['D', 'Our audience!'])];
        },
        options: [
          { text: 'Give them 1,000 LEI.', cond: (c) => c.money() >= 1000, action: (c) => { c.pay(1000); c.inc('choirTips'); }, next: 'tip' },
          { text: 'Sing the ballad of the seven days.', next: 'song' },
          { text: 'What happened to Relu and Feri?', next: 'whatRelu' },
          { text: 'Do you miss the bank?', next: 'miss' },
        ],
      },
      tip: { text: sung(['T', 'Thank you, thank you, thank you ve-ry muuuch!'], ['M', 'You ruined us, and then you tip us!'], ['D', 'A gentleman.']), next: 'busk' },
      whatRelu: { text: sung(['R', 'They went back up to Borcanu de Sus.'], ['D', 'Feri burned the notebook.'], ['M', 'Relu kept the pebble.'], ['T', 'Now they grow to-ma-toes!']), next: 'busk' },
      miss: { text: sung(['D', 'The bank?'], ['R', 'No.'], ['M', 'The vault had good a-cous-tics.'], ['T', 'We miss the vaaault!']), next: 'busk' },
      bye: { text: [sung(['T', 'Good-bye, good-bye, good-byyye!']), sung(['D', 'Good-bye…'], ['M', '…and pay on tiiime!'])], end: true },
    },
  },
  // ------------------------------------------------------------------ AGENT-ȘEF BULĂ
  bula: {
    start: (c) => (c.npc.st.pose === 'sleep' ? 'asleep' : 'hub'),
    bye: 'Good day, Agent-șef.',
    nodes: {
      asleep: { text: 'Zzz… halt… in the name of the law… zzz… the sandwich is evidence… zzz…', options: [{ text: 'Wake him up.', next: 'woken' }, { text: '(Let him sleep.)', end: true }] },
      woken: { text: 'WHAT? Who? Hands where I can see them! …Ah. It is you. Speak. The night is short and the sandwich is getting cold.', next: 'hub' },
      hub: {
        hub: true,
        text: (c) => {
          if (c.flag('jailed')) return ['Good morning, prisoner. Slept well? The bed is from the hospital, 1978. The hospital wanted it back. We said no.', 'Still in there? A model prisoner. Never escapes, never complains, never brings a cake.'];
          const first = !c.flag('metBula');
          c.set('metBula');
          return first ? 'Agent-șef Bulă, Postul de Poliție Borcanu de Jos. Population: everybody. Criminals: nobody, officially. What can the law do for you?' : ['The law is listening. With one ear. The other is on the radio.', 'Speak. Slowly. I type with one finger, and it is tired.', 'Yes? If it is about the goose, the goose has been released.'];
        },
        options: [
          { text: 'Let me out.', cond: (c) => !!c.flag('jailed'), next: 'release' },
          { text: 'What is that cage?', next: 'cell' },
          { text: 'I want to report a crime.', next: 'report' },
          { text: 'Who are Relu and Feri?', next: 'cousins' },
          { text: 'Relu and Feri are after me!', cond: (c) => !!c.flag('collectorsOut'), next: 'help' },
          { text: 'Lock me in the cell. I want to see what it is like.', cond: (c) => !c.flag('jailed'), next: 'lockme' },
          { text: 'Is that a sandwich?', next: 'sandwich' },
          { text: 'Any complaints lately?', cond: (c) => !c.active('nightFire') && !c.done('nightFire') && !c.flag('jailed') && !c.flag('trashDoused'), next: 'fire1' },
          { text: 'Any complaints lately?', cond: (c) => !c.active('nightFire') && !c.done('nightFire') && !c.flag('jailed') && !!c.flag('trashDoused'), next: 'fireGone' },
          { text: 'About the night fire…', cond: (c) => c.active('nightFire') && c.quest('nightFire') < 30, next: 'fireWait' },
          { text: 'I caught the rubbish burner. It was Nea Tache.', cond: (c) => c.quest('nightFire') === 30, next: 'fireDone' },
          { text: 'The night fires have stopped. (Say nothing about the firemen.)', cond: (c) => c.quest('nightFire') === 40, next: 'fireQuiet' },
          { text: 'It was Nea Tache. The firemen put it out; I called them.', cond: (c) => c.quest('nightFire') === 40, next: 'fireTold' },
          { text: 'Relu and Feri were arrested. By the police from town.', cond: (c) => !!(c.flag('reluArrested') || c.flag('feriArrested')) && !c.flag('bulaArrestTalk'), action: (c) => c.set('bulaArrestTalk'), next: 'arrested' },
        ],
      },
      fire1: {
        text: 'Complaints? One. Every night. Somebody burns rubbish after midnight: plastic, bags, slippers. The whole village coughs till morning, and then they all come here and cough at me. I cannot go out at night: at night I am on duty. Here. At the desk. (He pats the desk. The desk is also his bed.) I need somebody young, with legs, to catch him in flagrant.',
        options: [
          { text: 'I will catch him.', action: (c) => { c.startQuest('nightFire'); c.give('statie'); }, next: 'fire2' },
          { text: 'Not my problem.', next: 'hub' },
        ],
      },
      fire2: { text: 'Take the station. Motorola, 1996, property of the post: one channel, which is me. When you see him burning, in flagrant, press the button and say «Agent-șef». The smoke comes from the north-west, somewhere around Ulița Gardului, after one o\'clock. And do not let him see you: a man who burns plastic at night has a guilty conscience and good ears.', next: 'hub' },
      fireWait: { text: 'In flagrant! Not «I think», not «Maria says». You see him burning, you call me on the station, the law is informed. After one o\'clock. North-west. Go.', next: 'hub' },
      fireGone: { text: 'Complaints? There was one: rubbish burning at night, the whole village coughing. Then one night the firemen came — from town, in the middle of the night, without telling me — and now nobody burns anything and nobody tells me anything. I am the law. I like to be told.', next: 'hub' },
      fireQuiet: {
        text: 'Stopped? By themselves? (He looks at the station, then at you, then at the sandwich.) …Then the law has prevailed. The law prevails even when it is at its desk. Give me the station. Here: something from the fund for civic vigilance. Half: you did half the vigilance.',
        action: (c) => { c.take('statie'); c.G.quests.complete('nightFire', { reward: c.G.quests.def('nightFire').rewardQuiet }); c.achieve('firemen'); },
        next: 'hub',
      },
      fireTold: {
        text: 'The firemen? From town? In MY village? At night? Without the station? …Tache. I knew it. I did not know it, but I knew it. And the firemen will send me a report in two copies, or I will send them one. Give me the station. Here, the reward. The firemen get nothing: they have water.',
        action: (c) => { c.take('statie'); c.complete('nightFire'); },
        next: 'hub',
      },
      arrested: { text: 'Arrested? My cousins? By the county? (He takes off his cap and puts it back on.) …They will be back by Sunday; they always are. Bank-Cor, though, will not. Without collectors a bank is a choir. Who telephoned the county? (He looks at you for a long time.) I am writing it down. In two copies.', next: 'hub' },
      fireDone: {
        text: 'Tache! I knew it. I did not know it, but I knew it. I will write it up in two copies, and one copy I will read to him, slowly. Give me the station. Here: the reward from the fund for civic vigilance. The fund was empty, so I filled it myself. Tell nobody, or everybody will want to be vigilant.',
        action: (c) => { c.take('statie'); c.complete('nightFire'); },
        next: 'hub',
      },
      cell: { text: 'The cell. Plasă de gard, from the cooperative, on a frame of water pipes. Costel welded it in 2004. It has held one goose, for three days. The goose left by itself, through the door. Nobody had told it the door was locked.', next: 'hub' },
      report: { text: ['Write it here, in two copies: one for me and one for the archive. The archive is also me. …Who did it? Somebody from Borcanu de Sus? It is usually somebody from Borcanu de Sus. Or Costel.', 'A crime? Today? I have just made coffee. Can the crime wait until tomorrow? Most of them can.'], next: 'hub' },
      cousins: { text: 'My cousins. Second cousins, on the bad side of the family. They collect for Bank-Cor. Collecting is not a crime. Hitting is a crime, but they say it is a collecting technique, and I am not a technician.', next: 'hub' },
      help: { text: 'Then pay. If you cannot pay, run. If you cannot run, fight — but not in my office, I have just mopped. And if they win… I will write a very sad report. In two copies. (And do not telephone the county about them. They are family.)', next: 'hub' },
      lockme: {
        text: 'Voluntarily? In twenty years nobody has asked. Not even Gică, and he lived in there for a year. …Fine. In you go. I keep the key next to the sandwich, so I always know where both of them are.',
        options: [
          { text: 'In I go.', action: (c) => { c.end(); setTimeout(() => c.G.police?.lockMeIn(), 60); } },
          { text: 'Actually, no.', next: 'hub' },
        ],
      },
      release: { text: 'Sign here that you will not steal again. And here, that you signed. …Free! Go, and steal nothing. If you must steal, steal in Borcanu de Sus: up there it is the county\'s problem.', action: (c) => c.G.police?.release(), next: 'hub' },
      sandwich: { text: 'Evidence.', next: 'hub' },
      bye: { text: ['Circulați. Circulați.', 'Go in peace, and in a straight line.'], end: true },
    },
  },
  // ------------------------------------------------------------------ DOAMNA LĂCRĂMIOARA, the teacher
  profesoara: {
    start: 'hub',
    bye: 'Thank you, doamna profesoară.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.hour >= 7.75 && c.hour < 13
          ? ['Shh! We are in the middle of the lesson. Sit at the back, next to Gigel. Do not wake Gigel.', 'Yes? Raise your hand before you speak. You are an adult: raise it higher.']
          : ['The lessons are over. The correcting is not. It never is.', 'Good afternoon. Have you come about Ionuț? Everybody comes about Ionuț.']),
        options: [
          { text: 'What are you teaching?', next: 'lesson' },
          { text: 'Tell me about the pupils.', next: 'pupils' },
          { text: 'Why only three pupils?', next: 'three' },
          { text: 'Test me.', cond: (c) => !c.flag('quizPassed'), next: 'q1' },
        ],
      },
      lesson: { text: 'Zacuscă and our history. Today: the peppers. Tomorrow: the eggplants. On Friday: patience, which nobody passes. Not even me.', next: 'hub' },
      pupils: { text: 'Maricica knows everything. Ionuț knows everything wrong, with conviction. Gigel can sleep with his eyes open, which is a skill, and in this village a career. Together they make a very average class.', next: 'hub' },
      three: { text: 'When the Rodac Trac is on time, five: two come down from Borcanu de Sus. The Rodac Trac is never on time, so three, and two who arrive for the last lesson and say they were at school all day.', next: 'hub' },
      q1: {
        text: 'Very well. Sit. No phones. No looking at Maricica. First question: what goes into zacuscă?',
        action: (c) => c.set('quizScore', 0),
        options: [
          { text: 'Eggplant, peppers, onion, oil. And patience.', action: (c) => c.inc('quizScore'), next: 'q2' },
          { text: 'Beans.', next: 'beans' },
          { text: 'Mushrooms.', next: 'q1mush' },
        ],
      },
      beans: { text: 'OUT. …No. Sit back down. You will be the example. Children, look: this is what happens when you do not do your homework. BEANS. Second question, and pray.', next: 'q2' },
      q1mush: { text: 'In Borcanu de Sus, yes. Here it is a matter for the county. No points. Second question.', next: 'q2' },
      q2: {
        text: 'When did the road to Borcanu de Sus fall into the valley?',
        options: [
          { text: 'In 1994.', action: (c) => c.inc('quizScore'), next: 'q3' },
          { text: 'In 1998.', next: 'q2wrong' },
          { text: 'It did not fall. It was taken.', next: 'q2gica' },
        ],
      },
      q2wrong: { text: 'In 1998 they built the provisional road. Provisionally. It is still there. Third question.', next: 'q3' },
      q2gica: { text: 'You have been talking to Nea Gică. Wrong, and also a conspiracy. Third question.', next: 'q3' },
      q3: {
        text: 'The last one. How often does the Rodac Trac go up to Borcanu de Sus?',
        options: [
          { text: 'Every two hours.', action: (c) => c.inc('quizScore'), next: 'result' },
          { text: 'When Nea Ilie feels like it.', next: 'result' },
          { text: 'Never. It is a legend.', next: 'result' },
        ],
      },
      result: { redirect: (c) => (c.flag('quizScore') >= 3 ? 'premiant' : !c.flag('quizScore') ? 'repetent' : 'average') },
      premiant: {
        text: 'Three out of three. …Maricica, close your mouth. Here: a diploma, «Premiul I». I had one left from 1989; nobody deserved it until now. Do not let it go to your head. Let it go to the wall.',
        action: (c) => { if (!c.flag('quizPassed')) { c.set('quizPassed'); c.give('diploma'); c.achieve('premiant'); } },
        next: 'hub',
      },
      average: { text: (c) => `${c.flag('quizScore') === 1 ? 'One' : 'Two'} out of three. Average. You would fit in nicely here. Come back when you have studied. The class register is on my desk, but do not read the class register: it is confidential.`, next: 'hub' },
      repetent: { text: 'Zero. ZERO. Not even Ionuț gets zero; he gets one, for handwriting. You will repeat the year. Sit next to Gigel. Do not wake Gigel.', action: (c) => c.achieve('repetent'), next: 'hub' },
      bye: { text: ['And do your homework!', 'Close the door. Gently. Gigel.'], end: true },
    },
  },
  // ------------------------------------------------------------------ ASISTENTA VIORICA, the clinic in Borcanu de Sus
  viorica: {
    start: 'hub',
    bye: 'Sărut-mâna, Doamna Asistentă.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metViorica');
          c.set('metViorica');
          return first ? 'Good day. Asistenta Viorica, Dispensarul Uman Borcanu de Sus: doctor, nurse, pharmacy and news agency, in one person. What hurts?' : ['What hurts? Do not tell me. Show me.', 'Sit. Not there: that chair is for the scale.', 'Wash your hands. Then we talk.'];
        },
        options: [
          // Gheri's shawarma: she treats it once, wherever she is (her bag goes with her), before it shows or after
          { text: (c) => (poisonState() === 'sick' ? 'I ate a shawarma at Gheri\'s, down in the square, and now…' : 'I ate a shawarma at Gheri\'s. Can you look at me?'), cond: () => canTreat(), next: 'saorma' },
          { text: 'I ate a shawarma at Gheri\'s. Can you look at me?', cond: () => ateSaormaLately() && !canTreat() && !treatFailed() && !poisonState(), next: 'saormaClean' },
          { text: 'The treatment did not work. Is there really nothing else?', cond: () => treatFailed() && poisonState() === 'sick', next: 'saormaNothing' },
          { text: 'Can you patch me up? (20,000 LEI)', cond: (c) => c.G.player.health < c.G.player.maxHealth - 1, next: 'heal' },
          { text: 'What medicine do you have?', action: (c) => c.shop('viorica') },
          { text: 'Mushrooms in zacuscă?', next: 'mush' },
          { text: 'Why is the townhall abandoned?', next: 'townhall' },
          { text: 'Who runs Borcanu de Sus?', next: 'mayor' },
          { text: 'Somebody beat up Relu and Feri.', cond: (c) => !!c.flag('bankBankrupt'), next: 'relu' },
        ],
      },
      heal: {
        text: 'Lie down. This will hurt, mostly your wallet.',
        options: [
          { text: 'Here. (Pay 20,000 LEI)', cond: (c) => c.money() >= 20000, action: (c) => { c.pay(20000); c.heal(999); c.time(0.25); }, next: 'healed' },
          { text: 'I cannot afford it.', next: 'poor' },
        ],
      },
      // Gheri's shawarma: once, and four times in five it works
      saormaClean: { text: '(She looks at your eyes, your tongue, your fingernails.) Nothing. Clean. You were lucky: one in five, his shawarma. Next time eat the hot dog at the Șapca, it is only tomatoes and a goose, it cannot hurt you. Much.', next: 'hub' },
      saorma: {
        text: (c) => (poisonState() === 'sick'
          ? '(She looks at your eyes, your tongue, your fingernails, and then for a long time at the ceiling.) Gheri. Of course Gheri. A day to show itself, a day to finish you: I know his shawarma better than his mother does. Lie down. I can try, once. I promise nothing.'
          : '(She looks at your eyes, your tongue, your fingernails.) It has not shown itself yet, but it is in there: I can see it in the whites of your eyes, like a mici in a window. Tomorrow it starts; the day after, it finishes you. Better now. Lie down. I can try, once. I promise nothing.'),
        options: [
          { text: 'Try. (Pay 20,000 LEI)', cond: (c) => c.money() >= 20000, action: (c) => { c.pay(20000); c.set('saormaTreat', treatPoison()); c.time(0.5); }, next: (c) => (c.flag('saormaTreat') === 'cured' ? 'saormaCured' : 'saormaFailed') },
          { text: 'I have no money left. Gheri has it.', cond: (c) => c.money() < 20000, action: (c) => { c.set('saormaTreat', treatPoison()); c.time(0.5); }, next: (c) => (c.flag('saormaTreat') === 'cured' ? 'saormaCured' : 'saormaFailed') },
        ],
      },
      saormaCured: { text: '(Activated charcoal, two litres of camomile, an injection of something with the instructions in Russian, and a bucket.) …You will live. Do not go back to Gheri. You will go back to Gheri. Everybody goes back to Gheri.', action: (c) => c.heal(999), next: 'hub' },
      saormaFailed: { text: '(Charcoal, camomile, the injection, the bucket. She takes your pulse twice; the second time she does not say the number.) It did not take. I am sorry. There is nothing more I can do here. Go home. Say goodbye to the people you like. And to Gheri, if you must.', next: 'hub' },
      saormaNothing: { text: 'Nothing. Medicine has done what medicine does. The rest is between you, the shawarma and the Lord. The church is open. I have the key; I will open it for you.', next: 'hub' },
      healed: { text: 'Iodine, a bandage, an Algocalmin and a lecture. The lecture is free: do not fall off things, do not get hit by things, do not owe the bank.', next: 'hub' },
      poor: { text: 'Then camomile. Free, from the garden. It does nothing, but it does it warmly.', action: (c) => { if (!c.flag('vioricaTea')) { c.set('vioricaTea'); c.give('ceaiMusetel'); } }, next: 'hub' },
      mush: { text: 'In Borcanu de Jos they say mushrooms in zacuscă are heresy. Up here we say it is Tuesday. The mushrooms are from the forest under the cliff, the recipe is from my grandmother, and the complaints are from Baba Maria, by post.', next: 'hub' },
      townhall: { text: 'Since the landslide of 1994 we are a village, not a commune: Borcanu de Jos administers us. The mayor comes up once every four years, before the elections, on the Rodac Trac, and goes back down on the next one. The townhall is full of pigeons. The pigeons hold meetings. They get more done.', next: 'hub' },
      mayor: { text: 'On paper, Primarul Pătlăgeanu, from down there. In practice, me: I have the only telephone, the only stamp that works — mine, from the dispensary — and the key to the church. Moș Pavel thinks he runs it. We let him.', next: 'hub' },
      relu: { text: 'I know. I stitched them. Relu came in with a black eye and a smile; he says he is retired now and will grow tomatoes. Feri asked me if notebooks burn well. They do.', next: 'hub' },
      bye: { text: ['And eat something, you are pale.', 'Next!'], end: true },
    },
  },
  // ------------------------------------------------------------------ FLORICA, Lenuța's daughter
  florica: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metFlorica');
          c.set('metFlorica');
          return first ? 'Bună ziua! You came up on the Rodac Trac? Brave. Most people come up once, and then they live here.' : ['Sit, sit. The bench is warm, I have been keeping it warm.', 'Did you see the church? Taller than theirs. Moș Pavel measured.'];
        },
        options: [
          { text: 'Your mother sends you this jar.', cond: (c) => c.quest('lenutaJar') === 10 && c.has('jarLenuta'), next: 'jar' },
          { text: 'I know your mother, Tanti Lenuța.', cond: (c) => !c.active('lenutaJar') && !c.done('lenutaJar'), next: 'mother' },
          { text: 'What is life like up here?', next: 'life' },
          { text: 'Why don\'t you visit your mother?', next: 'visit' },
        ],
      },
      jar: {
        text: 'From Mama? The jar… She was going to send it in 1994, on the road. The road went; the jar stayed. Thirty years she carried it around Borcanu de Jos… (She holds it for a long time.) Take this back to her: my zacuscă. Tell her it has no mushrooms. She will know. She will eat it anyway.',
        action: (c) => { c.take('jarLenuta'); c.give('jarFlorica'); c.setStage('lenutaJar', 20); },
        next: 'hub',
      },
      mother: { text: 'Mama! She carries a jar for me since 1994. She never brings it: the bus has the bend, and on the bend she sees her whole life. If you go down, tell her the bend is not so bad. It is bad, but not so bad.', next: 'hub' },
      life: { text: 'Quiet. The church bell, the bus horn and Relu\'s punching bag. In that order. On Sundays the punching bag rests.', next: 'hub' },
      visit: { text: 'I do! Every Easter, on the Rodac Trac. I sit at the back and Nea Ilie tells me about the methane. By the time we arrive I know more about methane than about my mother.', next: 'hub' },
      bye: { text: 'Drum bun! Hold on to something on the bend.', end: true },
    },
  },
  // ------------------------------------------------------------------ MOȘ PAVEL, the oldest man up there
  pavel: {
    start: 'hub',
    bye: 'Stay healthy, Moș Pavel.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metPavel');
          c.set('metPavel');
          return first ? 'Eh? A new face. In Borcanu de Sus a new face is an event; the last one was the Rodac Trac, in 1998. Sit. I am Pavel, the oldest man here, and the tallest, when I stand up.' : ['Sit, sit. The bench does not charge.', 'Eh? Speak up. The bees made me deaf, the bees and the bus.'];
        },
        options: [
          { text: 'Tell me about Borcanu de Sus.', next: 'history' },
          { text: 'Is your church tower really taller?', next: 'tower' },
          { text: 'What happened in 1994?', next: 'landslide' },
          { text: 'Do you sell honey?', action: (c) => c.shop('pavel') },
          { text: 'Who are Relu and Feri?', next: 'relu' },
        ],
      },
      history: { text: 'Borcanu de Sus was here first. Borcanu de Jos was where we kept the cows. Then the cows liked it down there, the people followed the cows, and now they have the primărie and the pharmacy and they call us «the ones up there». Up here we call them «the cows».', next: 'hub' },
      tower: { text: 'One metre and a half taller. We measured it with string, in 1972. Borcanu de Jos says the string stretched. String does not stretch. Borcanu de Jos stretches.', next: 'hub' },
      landslide: { text: '14 October 1994. I was walking down to the market, on the old road. Then I was walking down to the market much faster, because the road was walking with me. I walked home the long way. It took four years: I waited for the provisional road.', next: 'hub' },
      relu: { text: (c) => (c.flag('bankBankrupt') ? 'Two boys who used to collect for the singing bank. Somebody taught them a lesson. Now Relu grows tomatoes and Feri reads the newspaper with a pen in his hand, out of habit.' : 'Two boys from here who collect for the singing bank down there. Relu was a good boy; he hit only things. Then the bank gave him people. Do not owe money down there: they come for it, up and down the bend, standing in the bus.'), next: 'hub' },
      bye: { text: 'Go, go. And when you get down, tell them our tower is taller.', end: true },
    },
  },
  // ------------------------------------------------------------------ RELU PIETRICELU
  relu: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.flag('bankBankrupt')
          ? ['You. You are the one. …No hard feelings. I am retired. I grow tomatoes now. Do you want a tomato? I have many tomatoes. And pebbles.', 'Feri burned the notebook. I kept the pebble. A man needs something to hold.']
          : c.flag('loan')
            ? ['You have a loan with us. I saw you in the notebook. Seven days, not eight. Set your alarm.', 'Hello, client. How is your health? Keep it. You will need it on the due date.']
            : ['What do you want? Are you a client?', 'Pietricelu. Small and hard. Like a pebble. In your shoe.']),
        options: [
          { text: 'What do you do?', cond: (c) => !c.flag('bankBankrupt'), next: 'job' },
          { text: 'What is the punching bag for?', next: 'bag' },
          { text: 'Why «Pietricelu»?', next: 'name' },
          { text: 'Sorry about the bank.', cond: (c) => !!c.flag('bankBankrupt'), next: 'sorry' },
        ],
      },
      job: { text: 'Relații cu clienții, Bank-Cor. If you pay, we are friends. If you do not pay, we are also friends, but closer. Feri does the writing. I do the relations.', next: 'hub' },
      bag: { text: (c) => (c.flag('bankBankrupt') ? 'Now? For hanging the onions. It works.' : 'Training. For client relations. Every morning two hundred, every evening two hundred. On Sundays the bag rests: it is a Christian bag.'), next: 'hub' },
      name: { text: 'Pietricel: a little stone. When I was small I was small and hard. Now I am big and hard. The name stayed. Like a pebble in a shoe.', next: 'hub' },
      sorry: { text: 'Do not be. Thirty years I went down on the bus standing up. Now I sit on my bench, the bus goes down without me, and I wave. Sometimes Nea Ilie waves back.', next: 'hub' },
      bye: { text: (c) => (c.flag('bankBankrupt') ? 'Go well. Mind the bend.' : 'Pay on time. It is healthier.'), end: true },
    },
  },
  // ------------------------------------------------------------------ FERI SĂMĂDĂUL
  feri: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.flag('bankBankrupt')
          ? ['No more notebook. I burned it. It burned for two days; there were many names. Yours burned last.', 'I read the newspaper now. With a pen. Out of habit I underline the people who owe things.']
          : c.flag('loan')
            ? ['You are in the notebook. Page seven. In pencil, for now.', 'Due date: written down. Interest: written down. You: written down.']
            : ['Sămădău. From the sămădăi. Do not ask.', 'Are you a client, or are you just looking? Looking is free. For now.']),
        options: [
          { text: 'What is in the notebook?', next: 'book' },
          { text: 'What is a sămădău?', next: 'name' },
        ],
      },
      book: {
        text: (c) => {
          const L = c.flag('loan');
          if (c.flag('bankBankrupt')) return 'Ashes. Very well organised ashes.';
          if (L) return `Names, sums, days. Yours: ${c.fmt(L.owed)}, by ${c.G.bank.dueText(L.due)}. Underlined twice. Do not make me underline it three times.`;
          return 'Names, sums, days. Your name is not in it. Yet. I have left a space, just in case.';
        },
        next: 'hub',
      },
      name: { text: 'In the old days the sămădăi were the men who guarded the herds up in the mountains, and settled things between villages with sticks. My grandfather was one. I settle things between people and the bank, with a notebook. It is progress.', next: 'hub' },
      bye: { text: 'Noted.', end: true },
    },
  },
  lenuta: {
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.done('lenutaJar') ? ['Since you took the jar my hands do not know what to do. I have started knitting. Florica will get a scarf. In 2030.', 'Mushrooms! In the zacuscă! …It was good. Do not tell Maria.'] : c.active('lenutaJar') ? ['Did you give it to her? Is she well? Is she thin? She is thin, I know it.'] : ['I carry this jar to my daughter. She lives in Borcanu de Sus.']),
        options: [
          { text: 'Why not deliver it?', cond: (c) => !c.done('lenutaJar'), next: 'why' },
          { text: 'I can take the jar up to Florica for you.', cond: (c) => !c.active('lenutaJar') && !c.done('lenutaJar'), next: 'offer' },
          { text: 'Florica sends you this.', cond: (c) => c.quest('lenutaJar') === 20 && c.has('jarFlorica'), next: 'back' },
          { text: 'Any advice?', next: 'advice' },
        ],
      },
      offer: {
        text: 'You would do that? On the Rodac Trac? On the bend? …Here. Careful: it is not a jar, it is THE jar. Since 1994 I have carried it around the village, every day. It will be strange, with empty hands. Florica sits on the bench in front of her house, the one with the blue fence.',
        action: (c) => { c.give('jarLenuta'); c.startQuest('lenutaJar'); },
        next: 'hub',
      },
      back: {
        text: 'From Florica? … Mushrooms. She put mushrooms in it. Of course she did. (She smiles, and it takes some years off her.) She says the bend is not so bad? Then maybe at Easter I take the bus. Maybe. Here, for your trouble, and a jar for the road.',
        action: (c) => { c.take('jarFlorica'); c.complete('lenutaJar'); },
        next: 'hub',
      },
      why: { text: 'The old road is closed since 1994. There is the bus, the Rodac Trac. But the bus has the bend, and on the bend I see my whole life, and my life is not that interesting. So I carry the jar around the village. It is good exercise for the jar.', next: 'hub' },
      advice: { text: (c) => advice(c), next: 'hub' },
      bye: { text: 'Eat something, you are too thin!', end: true },
    },
  },
  // ------------------------------------------------------------------ CLANUL CEAUNARILOR
  aurel: {
    start: 'hub',
    bye: 'Farewell, meștere.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const first = !c.flag('metAurel');
          c.set('metAurel');
          if (first) return 'Welcome, welcome, come closer: the pots do not bite. I am Meșterul Aurel, vătaf of the Clanul Ceaunarilor. Cast iron, copper, stainless steel, silver and gold. If it is round and it holds zacuscă, we made it, or our grandfathers did.';
          if (c.hour >= 20 || c.hour < 6) return ['The table is closed, the fire is open. Sit, if you want. Business tomorrow.', 'At night we do not sell. At night we tell lies about the pots we sold.'];
          return ['Aha, the customer returns! The pots remembered you.', 'Good day! Something round today?', 'A ceaun is for life. Two ceaune are for a family. Five are for a clan.'];
        },
        options: [
          { text: 'Show me your ceaune.', action: (c) => c.shop('ceaunari') },
          { text: 'Why five metals?', next: 'metals' },
          { text: 'Why the pointed hats?', next: 'hats' },
          { text: 'How did the clan end up here?', next: 'clan' },
          { text: 'Who made the Communal Cauldron?', next: 'cauldron' },
          { text: 'I need a wheel for a Dacia.', cond: (c) => c.active('fourWheels') && !c.flag('wheelCeaunari'), next: 'wheel' },
        ],
      },
      metals: { text: 'Fontă, cast iron, for every day: it remembers every meal it ever cooked, and forgives most of them. Aramă, copper, for Sundays: the peppers cook evenly and you look rich. Inox for the daughter-in-law, who wants modern. Argint, silver, for the wedding. And aur, gold, for the one zacuscă in your life you will remember at the very end. Most people buy the iron one. The wise ones buy the iron one twice.', next: 'hub' },
      hats: { text: 'So that at the iarmaroc in Târgul Borcanelor a customer can find a Ceaunar from three streets away. Also, the rain runs off. Mostly it is the rain.', next: 'hub' },
      clan: { text: 'We went from fair to fair since before the roads had names. Then the vans got tired. The green one gave up first, in 1996, right here, in the middle of this meadow. We took it as a sign and stayed for the sign. The ground is flat, the road is close, and the monastery buys a cauldron every forty years. You plan a business around a client like that.', next: 'hub' },
      cauldron: { text: 'My grandfather, Meșterul Ilie, in 1952. Four hundred litres, one piece, cast in a pit right where Doamna Floarea grows her tomatoes today. Do not tell her. She would dig up the garden to check the receipt.', next: 'hub' },
      wheel: {
        text: 'A wheel? Hah. A wheel is only a pot that got tired and lay down on its side. We have one: it came off the green van when the green van decided to become a house. Bring me copper, a coil of copper wire, and the wheel is yours. Or buy it from the table, like a gentleman.',
        options: [
          { text: 'Here is a coil of copper wire.', cond: (c) => c.has('copperWire'), action: (c) => { c.take('copperWire', 1); c.give('wheelDacia', 1); c.set('wheelCeaunari'); c.rep('aurel', 3); }, next: 'wheelDone' },
          { text: 'I will think about it.', next: 'hub' },
        ],
      },
      wheelDone: { text: 'Copper! Smell it? That is the smell of a pot that has not been born yet. Take the wheel. Tell Costel the Ceaunari send their regards, and that tape is not a technology.', next: 'hub' },
      bye: { text: ['Go with God, and with a pot. Preferably with a pot.', 'Come back! The pots will be here. The pots are always here.'], end: true },
    },
  },
  nelu: {
    start: 'hub',
    bye: 'I will let you work.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.npc.st.pose === 'work' ? ['(He hits the pot. The pot rings.) Hm.', 'Hm. Customer?', '(Clang.) Speak. The hammer is listening.'] : ['Hm. The hammer is asleep. Speak quietly.', 'Evening. The hands rest, the ears work.']),
        options: [
          { text: 'What are you making?', next: 'making' },
          { text: 'How do you cast an iron pot?', next: 'cast' },
          { text: 'Can you make anything that is not round?', next: 'round' },
          { text: 'Teach me something about metal.', cond: (c) => !c.flag('neluLesson'), next: 'lesson' },
        ],
      },
      making: { text: 'Copper ceaun. Forty litres. For a wedding in Borcanu de Sus. Four thousand blows of the hammer, and every blow is a promise that the peppers will not stick. (Clang.) Three thousand nine hundred and ninety-nine.', next: 'hub' },
      cast: { text: 'Sand from the river, wet like a cake. A wooden pot pressed in, taken out. Iron from old radiators, in the crucible, until it is the colour of the sun when the sun is angry. Pour. Wait. Do not touch. Whoever touches learns to do everything with the other hand.', next: 'hub' },
      round: { text: 'Square things we leave to the Combinat. Look where squares got them.', next: 'hub' },
      lesson: {
        text: 'Hold the ceaun by the ear and flick it with your nail. Iron says «tunk». Copper says «ting». Silver says «tiiing». Gold says nothing: gold is too proud. And if it says «tuc», it is aluminium. Do not cook zacuscă in it. Cook soup for your enemies.',
        action: (c) => { c.set('neluLesson'); c.useSkill('cooking', 3); c.useSkill('repair', 3); c.notify('Skill practised: Cooking, Repair'); },
        next: 'hub',
      },
      bye: { text: 'Hm. (Clang.)', end: true },
    },
  },
  fanel: {
    start: 'hub',
    bye: 'Keep stirring.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.hour >= 21 ? 'Shh. The zacuscă is falling asleep. It is not done yet. It is never done yet.' : ['Clockwise in the morning, anticlockwise after lunch. That is how the eggplant knows what time it is.', 'Four hours. Wood fire. Cast-iron ceaun. Do not rush it: the zacuscă can smell a hurry.']),
        options: [
          { text: 'Can I taste it?', cond: (c) => !c.flag('fanelTaste'), next: 'taste' },
          { text: 'Why does it have to be a ceaun?', next: 'why' },
          { text: 'How long have you been stirring?', next: 'long' },
        ],
      },
      taste: {
        text: 'One spoon. (He watches you as if you were holding his child.) …Well? No, do not answer, your face answered. Here: take a jar home. It was cooked in iron by a man who did not hurry.',
        action: (c) => { c.set('fanelTaste'); c.give('zacusca', 1); c.heal(20); c.useSkill('zacusca', 2); },
        next: 'hub',
      },
      why: { text: 'In a thin pot the zacuscă burns at the bottom and stays raw at the top, like soup made by a student. In a ceaun the heat goes round and round, slowly, and arrives everywhere at the same time. Like gossip.', next: 'hub' },
      long: { text: 'Since nine o\'clock. And since 1987, in general. My father stirred before me. My arm has taken the shape of the spoon.', next: 'hub' },
      bye: { text: 'Go. I cannot wave: I am stirring.', end: true },
    },
  },
  iancu: {
    start: 'hub',
    bye: 'I will come back before the fire forgets me.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.npc.st.pose === 'sleep' ? '(He opens one eye.) I am not asleep. I am resting the eyes that watch the fire.' : ['Sit, sit. The fire is free. The wood is not, but the fire is.', 'Eh, a young one. Sit. I will tell you something true and something useful. You pick which is which.']),
        options: [
          { text: 'Tell me about the clan.', next: 'clan' },
          { text: 'What do you think of the Combinat?', next: 'combinat' },
          { text: 'Do you notice anything at night, out here?', next: 'night' },
          { text: 'Why does the fire never go out?', next: 'fire' },
        ],
      },
      clan: { text: 'Seven generations of Ceaunari. My grandfather made the cauldron of the monastery, my father the cauldron of the Primărie (they cook ciorbă in it at elections), and I made the pot your grandmother cooked in. Do not tell me. I know. It still has the dent from 1971.', next: 'hub' },
      combinat: { text: 'In 1989 they built a vault for eighteen million jars of zacuscă, and they did not buy one single pot from us. Tell me: how do you cook eighteen million jars without a pot? With a Plan. The Plan is still in there, behind a steel door, with something that grows.', next: 'hub' },
      night: {
        text: 'Every night, after midnight, when the wind comes from the village, I smell burning. Not wood. Plastic. Slippers, bags, an old raincoat. It comes from the north side, past Ulița Gardului, where the two neighbours fight about the fence. Somebody in Borcanu burns his rubbish at night, so the day will not see. The day sees everything. The night only smells.',
        action: (c) => c.set('trashHint'),
        next: 'hub',
      },
      fire: { text: 'Because I am here. When I am gone, Fănel will sit here, and the fire will not notice the difference. That is the secret of a good fire, and of a good clan.', next: 'hub' },
      bye: { text: 'Go. Come back before the fire forgets your face.', end: true },
    },
  },
};

Object.assign(DIALOGUES, DIALOGUES_HAPPEN, DIALOGUES_SUNDAY, DIALOGUES_PHONE, DIALOGUES_NIGHT);
// Moș Iancu sells his crow; the Mayor talks about his party (dialoguesNight.js)
DIALOGUES.iancu.nodes.hub.options.push(IANCU_CROW.option);
Object.assign(DIALOGUES.iancu.nodes, IANCU_CROW.nodes);
DIALOGUES.primar.nodes.hub.options.push(...PRIMAR_PARTY.options);
Object.assign(DIALOGUES.primar.nodes, PRIMAR_PARTY.nodes);
// the street lamps and the Antena Mare (dialoguesLights.js)
for (const [id, add] of [['primar', PRIMAR_LIGHTS], ['costel', COSTEL_LIGHTS], ['ceapa', CEAPA_ANTENA]]) {
  DIALOGUES[id].nodes.hub.options.push(...add.options);
  Object.assign(DIALOGUES[id].nodes, add.nodes);
}
// the story: Mădălina Iuga, the Șapca, the factions, the PNM and the election (dialoguesStory*.js)
applyStoryDialogues(DIALOGUES);
applyBenzDialogues(DIALOGUES);
// the receipt of prophecy, Nea Bebe's till, Moș Ilarion's pen, and the third road (dialoguesBon.js)
applyBonDialogues(DIALOGUES);
// Bloc A1, Scara A (1.2.0): its ten people, its intercom, its bulb, and its part in other people's words
// (dialoguesBloc.js; before the roads, which find Domnul Iosif awake at night and Nea Zenovie suspected)
applyBlocDialogues(DIALOGUES);
// the roads of 1.1.0: Sandu's ciorbă, the jar gang and the cămin, the chairs of every road (dialoguesRoads*.js)
applyRoadsDialogues(DIALOGUES);
applyPnmDialogues(DIALOGUES);
applyPlmDialogues(DIALOGUES);
applyBonRoadDialogues(DIALOGUES);

// What the driver says about the next departure.
function busWhen(c) {
  const B = c.G.bus;
  if (!B || !B.state) return 'When the road lets us.';
  const st = B.state, now = c.G.clock.hours;
  const fmt = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h - H) * 60); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };
  if (st.kind === 'jos' && st.sunday) return `Sunday. Nothing until ${fmt(now + st.left)}: the Liturgy, then lunch. In that order. Even the bus goes to church on Sunday; it waits outside.`;
  if (st.kind === 'jos') return `For Borcanu de Sus at ${fmt(now + st.left)}. Through the centre, through the forest, up the provisional road. Forty-five minutes, if nobody stands in the road.`;
  if (st.kind === 'sus') return `Down to Borcanu de Jos at ${fmt(now + st.left)}. Down is quicker. Down is always quicker.`;
  if (st.mid) return 'Now. We are leaving now. We were leaving a minute ago.';
  if (st.kind === 'park') return 'Not tonight. First one up is at six, from the Autogara.';
  return 'We are on our way. Look out of the window, it is free.';
}

void G;
