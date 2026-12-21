// The street lamps of Borcanu de Jos (quests.js: lumini; world/streetLights.js) and the Antena
// Mare (quests.js: antena; systems/phone.js): the Mayor, Costel and Dr. Ceapă. Merged into their
// trees in dialogues.js.

// ---------------------------------------------------------------- the Mayor
export const PRIMAR_LIGHTS = {
  options: [
    { text: 'Why are the street lamps dark at night?', cond: (c) => !c.active('lumini') && !c.done('lumini'), next: 'lamps1' },
    { text: 'The street lamps are lit.', cond: (c) => c.done('lumini') && !c.flag('primarLamps'), next: 'lampsDone' },
    { text: 'Why does the telephone only work in the village?', cond: (c) => !c.done('antena'), next: 'signal1' },
  ],
  nodes: {
    lamps1: {
      text: 'The street lamps! A European project, 2009: forty lamps on paper — and on the poles, also some. They were lit once, for the inauguration: eleven minutes, the prefect came, there were speeches. Then the prefect left, and so did the bulbs, one per house. And the box by the transformer is locked. The key is in my drawer… (He searches three drawers. It is in the fourth.) Here. Costel knows what lamps need. Before the elections they must shine: Claudiu V. Todor is putting up posters about the dark.',
      action: (c) => { if (!c.has('cheieIluminat')) c.give('cheieIluminat', 1); c.startQuest('lumini'); },
      next: 'hub',
    },
    lampsDone: {
      text: 'I saw! Last night I walked from the Primărie to the inn and back, twice, in the light, like a European. My wife asked me where I was going. «Nowhere,» I said, «in the light.» Claudiu V. Todor will have to find another darkness to complain about.',
      action: (c) => c.set('primarLamps'),
      next: 'hub',
    },
    signal1: {
      text: 'In the village we have signal: the Primărie has its own little relay on the roof, for the telephone of the Mayor — which is me — and it covers the village and not a metre more. Out there, the valley belonged to the Antena Mare, on the hill north-east of here, up the Poteca Antenei. It has been dead for years. Go and look at it, if you like hills. I do not.',
      action: (c) => { if (!c.active('antena') && !c.done('antena')) c.startQuest('antena'); },
      next: 'hub',
    },
  },
};

// ---------------------------------------------------------------- Costel
export const COSTEL_LIGHTS = {
  options: [
    { text: 'The Mayor sent me about the street lamps.', cond: (c) => c.quest('lumini') === 10, next: 'lamp1' },
    { text: 'About the street lamps…', cond: (c) => c.quest('lumini') === 20 && !(c.has('becuriStradale') && c.has('sigurantaMare')), next: 'lampWait' },
    { text: 'I have the bulbs and the fuse.', cond: (c) => c.quest('lumini') === 20 && c.has('becuriStradale') && c.has('sigurantaMare'), next: 'lampGo' },
  ],
  nodes: {
    lamp1: {
      text: 'The street lamps? European. They are on the county grid, not on the generator — the project said so, and the project was right, once. They need two things. Bulbs: sodium, seventy watts, the yellow ones. The first ones walked away in 2009, one per house; Tanti Leni has a whole box under her counter and has been waiting fifteen years for somebody to ask. And the box by the transformer needs a fuse — a big one, ceramic, sixty-three amperes. The Combinat has one on the control panel of its main hall, under the red button. Do not press the red button. Bring me the bulbs: I do the poles. You do the box. I do not do boxes. Boxes bite.',
      action: (c) => c.setStage('lumini', 20),
      next: 'hub',
    },
    lampWait: {
      text: (c) => `${c.has('becuriStradale') ? 'The bulbs, good.' : 'Bulbs: Tanti Leni, under the counter. Ask her; she will pretend to be surprised.'} ${c.has('sigurantaMare') ? 'The fuse, good.' : 'The fuse: the Combinat, the main hall, on the panel under the red button.'} Bring them and I get the ladder.`,
      next: 'hub',
    },
    lampGo: {
      text: 'Bulbs! The yellow ones! (He opens the box and sniffs it.) 2009. A good year. Tonight I climb, pole by pole, with the ladder and with God. You: the box by the transformer. The key, the fuse, the lever up. In that order. Not in the other order.',
      action: (c) => { c.take('becuriStradale', 1); c.setStage('lumini', 30); },
      next: 'hub',
    },
  },
};

// ---------------------------------------------------------------- Dr. Ceapă
export const CEAPA_ANTENA = {
  options: [
    { text: 'Did you take the amplifier of the Antena Mare?', cond: (c) => c.quest('antena') === 20, next: 'amp1' },
    { text: 'About the amplifier of the Antena Mare…', cond: (c) => c.quest('antena') === 30, next: 'amp2' },
  ],
  nodes: {
    amp1: {
      text: '(He looks at you, then at his dish, then at the ceiling.) …Borrowed. In 2016. With it, my dish receives the onions of other worlds — and the sports channels. Without it: Radio Borcan FM, the price of peppers and a song about a jar. You want me to go back to the song about the jar?',
      action: (c) => c.setStage('antena', 30),
      next: 'amp2',
    },
    amp2: {
      text: 'Science has needs. The valley has needs. The difference is that science does not complain. …Very well. Fifty thousand lei, for the inconvenience to science, and the board goes back up the hill. Or, if you are so clever, make my dish receive without it.',
      options: [
        { text: 'Here are 50,000 lei.', cond: (c) => c.money() >= 50000, action: (c) => { c.pay(50000); c.give('amplificatorAntena', 1); c.setStage('antena', 40); }, next: 'ampPaid' },
        { text: 'Let me tune your dish instead.', check: { skill: 'repair', min: 15 }, action: (c) => { c.give('amplificatorAntena', 1); c.setStage('antena', 40); }, next: 'ampTuned', fail: 'ampFail' },
        { text: 'I will think about it.', next: 'hub' },
      ],
    },
    ampPaid: { text: 'Fifty thousand. (He counts it twice, then unscrews the board from the back of the dish, tenderly, like a man taking off a plaster.) Take it. Tonight I will listen to the price of peppers and think about what I have lost. It was a lot of football.', next: 'hub' },
    ampTuned: { text: '(You turn the dish four degrees east, tighten the clamp, and bend the feed horn back into a circle.) …It receives. Without the board. Better than with it! There is a match on, and also, faintly, Bulgaria. Take the board. Science thanks you. Science does not pay.', next: 'hub' },
    ampFail: { text: '(You turn the dish. The screen fills with snow, then with a Bulgarian weather forecast.) No. NO. Put it back as it was. Fifty thousand lei, or nothing — and do not touch the dish again.', next: 'hub' },
  },
};
