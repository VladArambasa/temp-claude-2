// Dialogues for the builder, the welder, the two towers and the Saturday protest.
import { BEAT, cipBeatenToday, marsiaComesToday, marsiaStage, protestOn, fightOn } from '../systems/happenings.js';
import { saormaActive, poisonState } from '../systems/saorma.js';
import { MARSIA_SHOP } from './dialoguesNight.js';

// where a Zacuscar is talking to you from: at the stand, in his tower, or in the fight
const inTower = (c) => /^tower_/.test(c.npc.cell?.id || '');
// a Grand one behind his stand while it is open (not before ten, not on his way home at one)
const atStand = (c) => !!c.npc.slot?.stand && fightOn() && !c.npc._leaving;
const beforeTen = (c) => !!c.npc.slot?.stand && !c.npc._leaving && !fightOn() && c.hour < 10.5;

const side = (c) => c.flag('zacuscariSide');

export const DIALOGUES_HAPPEN = {
  // ------------------------------------------------------------------ CIP-CIP
  cipcip: {
    start: () => (BEAT.phase === 'beat' || BEAT.phase === 'alarm' ? 'busy' : 'hub'),
    bye: 'I will let you build.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (cipBeatenToday()) return ['(He has a red mark on his cheek, the exact shape of a slipper.) Good day. Do not look at my face. Look at the wall. The wall is straight.', '(He works with one eye on the road from the Autogara.) Hm? Nothing happened. Mărsia came, Mărsia went. Like the weather.'];
          if (c.npc.slot?.site === 'lunch' || c.npc.st.pose === 'sitDrink') return ['(Bread, salami, half an onion, a beer.) Lunch. The mortar can wait; it is very patient, like me.', 'Sit, sit. There is a crate for everybody. There is a crate for nobody, actually. Stand.'];
          return ['(He whistles: cip-cip, cip-cip.) Good day! Mind the mortar, it is fresh. Since this morning.', 'Cip-Cip, builder. Houses, fences, extensions. Next week, all of them.', '(He taps a brick into place with the handle of the trowel.) Perfect. Almost. From far away.'];
        },
        options: [
          { text: 'Why are you called Cip-Cip?', next: 'name' },
          { text: 'What are you building?', next: 'building' },
          { text: 'When will the houses be finished?', next: 'when' },
          { text: 'Whose houses are they?', next: 'owners' },
          { text: 'Do you know a welder called Mărsia?', next: 'marsia' },
          { text: 'I saw what happened today.', cond: () => cipBeatenToday(), next: 'saw' },
        ],
      },
      name: { text: 'Because I whistle while I work. Cip-cip, cip-cip. My mother says I whistled before I could talk. My father says I whistled instead of working. They are both right, and they are both still waiting for their extension.', next: 'hub' },
      building: {
        text: (c) => (c.npc.slot?.site === 'east'
          ? 'The fence of the family at number four, on Drumul Combinatului. They are in Spain. Five pillars: three finished, one half, one in spirit. A fence takes time. A good fence takes the rest of your life.'
          : 'Strada Principală, number seven. The ground floor since 1998, the first floor since 1998 also, and now an extension, because the owner saw an extension in Italy and wants one. The windows are holes, but they are very good holes. Level. I checked.'),
        next: 'hub',
      },
      when: { text: 'Next week. (He says it with the calm of a man who has said it every week since 1998.) The bricks are here, the sand is here, I am here. What is missing is the next week. It keeps moving.', next: 'hub' },
      owners: { text: 'In Italy, in Spain, in Germany. They send money at Easter and photographs at Christmas, and every August they come for two weeks, stand in the yard and say «nu e gata?». It is not ready. It is never ready. If it were ready, they would have to come back for good.', next: 'hub' },
      marsia: {
        text: 'Mărsia? (He looks up the road, towards the forest, the way the geese look at the sky.) A great welder. A great man. In 2011 he lent me his angle grinder for one afternoon. I will give it back. I have it. Somewhere. In a safe place. So safe I do not know where it is. If he asks: you have not seen me.',
        options: [
          { text: 'Why not just give it back?', next: 'giveBack' },
          { text: 'Does he come down often?', next: 'often' },
        ],
      },
      giveBack: { text: 'Because the day I give it back, he stops coming down. And then who visits me? …Do not tell him I said that. Tell him I said: next week.', next: 'hub' },
      often: { text: 'Not every day. One day in six, seven. He takes the one o\'clock Rodac Trac, he gets off at the Autogara, he walks up the main road like the end of a film, and I am always here, because where else would I be? Around two o\'clock I listen for the bus. It is the most exciting part of my day.', next: 'hub' },
      saw: { text: 'You saw nothing. It was a conversation. Between craftsmen. He has his arguments and I have mine; his are made of rubber and he brings them in a bag.', next: 'hub' },
      busy: { text: 'AU! Not now! I am in a meeting! AU! …Next week!', end: true },
      bye: { text: 'Next week, then. Cip-cip!', end: true },
    },
  },

  // ------------------------------------------------------------------ MĂRSIA
  marsia: {
    start: 'hub',
    bye: 'I will not look at the arc.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const st = marsiaStage();
          if (st === 'waitSus') return 'I am going down. Business. (He pats his bag. Something in the bag has the shape of a slipper.)';
          if (st === 'visit') return 'Do not stand between me and the man who has my angle grinder.';
          if (st === 'waitBus') return 'Done. Now I wait for the bus. The bus is slow. Justice is quick.';
          if (c.npc.st.pose === 'weld') return '(He flips up the mask. The arc is still in your eyes.) Yes? If it is about a gate, wait. If it is about Cip-Cip, wait longer.';
          return ['(He wipes his hands on his overalls, which makes the overalls dirtier.) Mărsia. Welding. What do you need held together?', 'Sit. No, not on the gate, the gate is still hot.'];
        },
        options: [
          { text: 'What do you weld?', next: 'weld' },
          { text: 'Why are you called Mărsia?', next: 'name' },
          { text: 'What happened with the angle grinder?', next: 'flex' },
          { text: 'Are you going down to Borcanu de Jos today?', cond: (c) => c.hour < 13.2 && marsiaStage() !== 'visit', next: 'today' },
          { ...MARSIA_SHOP.option, cond: () => marsiaStage() !== 'visit' },
          // (the generator's copper, once the Combinat's coil is gone: data/quests.js)
          { text: 'Costel says you sell copper wire.', cond: (c) => marsiaStage() !== 'visit' && c.active('generator') && !c.has('copperWire'), next: 'wire' },
        ],
      },
      ...MARSIA_SHOP.nodes,
      wire: {
        text: 'Copper. (He pulls a coil off a nail without looking, the way other men find their keys.) Costel. The transformer, the generator, the street lamps: everything in Borcanu de Jos that has ever lit up has some of my copper in it, and Costel takes the credit. By the coil, at a welder\'s price. Look.',
        options: [
          { text: 'Show me.', action: (c) => c.shop('marsia') },
          { text: 'Another time.', next: 'hub' },
        ],
      },
      weld: { text: 'Gates for the good families, fences for the bad neighbours, the railings of the balconies of Bloc A1, and every month the exhaust of the Rodac Trac, which Nea Ilie drives as if it were a tank. Everything metal in Borcanu de Sus that still holds, I held it together.', next: 'hub' },
      name: { text: 'Because my name is Mărsia. What, you expected a story? My father wanted Marcel, my grandfather wanted Ilie, my mother wanted it to be over, and the priest was deaf. Nobody won. I weld.', next: 'hub' },
      flex: {
        text: 'Two thousand and eleven. Cip-Cip comes up on the Rodac Trac: «Mărsia, lend me the flex for one afternoon, I have to cut a piece of rebar.» One afternoon. Fifteen years. In fifteen years I bought another flex. That is not the point. The point is the point.',
        options: [
          { text: 'So you go down and beat him?', next: 'beat' },
          { text: 'Isn\'t that a bit much?', next: 'much' },
        ],
      },
      beat: { text: 'Beat? I ask. Politely. With the slipper, so it stays with him. Some days I take the one o\'clock down, most days I do not. It depends on the day, on the weather, on how much I miss that particular flex. He never knows which day. That is the art of it.', next: 'hub' },
      much: { text: 'He has been building two houses since 1998. He has time for a hiding. I have no time for patience. Also, he likes it. He will never say so, but at two o\'clock every afternoon he is looking at the road.', next: 'hub' },
      today: {
        text: () => (marsiaComesToday()
          ? 'Today? (He looks at the slipper in his bag, then at the sky.) Today, yes. The one o\'clock. Tell nobody. Especially nobody whose name sounds like a bird.'
          : 'Today, no. Today I have a gate. Cip-Cip can sleep. Tell him nothing: let him worry.'),
        next: 'hub',
      },
      bye: { text: 'Do not look at the arc. Nobody listens. Everybody sees spots for a week.', end: true },
    },
  },

  // ------------------------------------------------------------------ THE BEAN ZACUSCARI
  fasolar: {
    start: 'hub',
    bye: 'The Bean salutes you!',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (atStand(c)) return ['(Behind the counter of the stand, one eye on the fight.) Zacuscă de fasole! Proteină curată! …Ah, a citizen. Buy, taste, convert.', 'Teofil Fasolescu, Grand Bean. Speak, but quickly: there is a mushroom on the ground over there who needs encouraging.'];
          if (beforeTen(c)) return '(He is lining up the jars under the tarpaulin.) At ten, citizen. The zacuscă opens at ten, with the fight. Not one minute before: we are not mushrooms.';
          if (c.npc.slot?.stand) return '(On his way back up the road to the tower.) One o\'clock: the fight is over, and so is the zacuscă. Wednesday or Friday, at ten.';
          if (inTower(c)) return ['(At the head of the long table, a spoon in the iahnie.) Welcome to the Tower of the Bean. Sit. Not there: that is Moș Bob\'s place. Moș Bob is dead. It is still his place.', 'Teofil Fasolescu, Grand Bean. On Wednesdays and Fridays we fight, in the square. The other days we prepare. Today we prepare. Mostly with iahnie.'];
          return ['(He plants the flag.) FASOLEA! …Ah. A citizen. Welcome to the side of history that is right.', 'Teofil Fasolescu, Grand Bean of the Tower. Speak, but quickly.'];
        },
        options: [
          { text: 'I would like to buy some zacuscă.', cond: atStand, action: (c) => c.shop('fasoleStand') },
          { text: 'Where can I buy your zacuscă?', cond: (c) => !atStand(c), next: 'buyWhere' },
          { text: 'Who are you people?', next: 'who' },
          { text: 'Why beans in zacuscă?', next: 'why' },
          { text: 'Why fight with bats?', next: 'bats' },
          { text: 'What do you have against mushrooms?', next: 'mush' },
          { text: 'Can I taste it?', cond: (c) => !c.flag('fasoleTaste'), next: 'taste' },
          { text: 'I want to join the Bean Zacuscari.', cond: (c) => side(c) !== 'fasole', next: 'join' },
          { text: 'Where is your tower?', next: 'tower' },
        ],
      },
      who: { text: 'The Zacuscari of the Bean. Founded in 1974 by Moș Bob, who put the first bean in the first jar and was thrown out of the Third Congress of Vegetable Preservation for it. We have a tower west of the fields, a flag, and the truth. The truth is a bean.', next: 'hub' },
      why: { text: 'Because the bean is protein, fibre, history! Our grandmothers put beans in everything, and they won the war. Some of them. The eggplant is a vegetable; the bean is a promise. A jar of zacuscă with beans lasts until spring. A jar without lasts until somebody opens it.', next: 'hub' },
      bats: { text: 'We tried debates. 1979, at the cămin: the mushrooms brought a professor, we brought a professor, the professors fought. Since then we leave out the professors. Wednesdays and Fridays, in the square, ten to one; the rest of the week we sharpen the bats and eat iahnie. Nobody has won yet. Nobody has lost either. That is how you know it is a serious question.', next: 'hub' },
      buyWhere: { text: 'At our stand, in the square, by the fighting ground: Wednesdays and Fridays, from ten to one, while we fight. Where else? Zacuscă is sold where it is defended.', next: 'hub' },
      mush: { text: 'Mushrooms grow in the dark, on dead things, without anybody planting them. You want that in your jar? Something nobody planted? The bean you plant, you stake, you water, you pick. The bean is work. The mushroom is luck. This country has had enough luck.', next: 'hub' },
      taste: {
        text: '(He hands you a jar, watching the mushrooms over your shoulder.) Do not eat it here, they will say we poisoned you. Eat it at home, with bread, and think about your life.',
        action: (c) => { c.set('fasoleTaste'); c.give('zacuscaBeans', 1); },
        next: 'hub',
      },
      join: {
        text: (c) => (side(c) === 'ciuperci'
          ? 'A mushroom! In front of my flag! …A former mushroom? Good. The bean forgives. The bean is generous. Give me that oak stick; here is a proper bat. The last man who carried it became a mushroom too. It happens. It un-happens.'
          : 'Welcome, brother of the pod! Here is your bat. We fight on Wednesdays and Fridays, ten to one, in the square; you may start this week, or never. The bean is patient. The bean is in no hurry. The bean has been in jars since 1974.'),
        action: (c) => {
          const was = side(c);
          if (was === 'ciuperci') { c.take('batCiuperci'); c.achieve('turncoat'); }
          c.set('zacuscariSide', 'fasole');
          if (!c.has('batFasole')) c.give('batFasole', 1);
          c.rep('fasolar', 10); if (was === 'ciuperci') c.rep('hribu', -15);
          c.achieve('zacuscarSide');
        },
        next: 'hub',
      },
      tower: { text: 'West of the fields, past the last strip of corn. Take Drumul Fasolei from Poteca Dealului. You will know the tower by the beans growing up it and the smell of iahnie. Visitors welcome. Mushrooms: we have bats.', next: 'hub' },
      bye: { text: 'The Bean salutes you! FA-SO-LEA!', end: true },
    },
  },
  fasolist: {
    start: 'hub',
    bye: 'Back to the fight with you.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (side(c) === 'ciuperci') return '(He sees the oak bat in your belt and lifts his own.) A MUSHROOM. Speak, mushroom. Quickly.';
          if (inTower(c)) return ['(He is oiling his bat with a rag and a great deal of love.) Wednesday. Wednesday we fight again. Today we rest, and hate them quietly.', '(Eating iahnie.) …What? It is not a fighting day. On the other days I am a civilian.', '(Polishing the bat.) Friday. Ten o\'clock. The square. Bring a chair.'];
          if (c.npc._leaving) return '(On his way home up the road, the bat on his shoulder.) One o\'clock. Finished until the next time. We won, by the way. Ask anybody. Ask a bean.';
          if (c.npc.slot?.fight && c.hour < 10) return '(Waiting for ten, swinging the bat to loosen the shoulder.) Ten o\'clock. Not one minute before. We are not animals.';
          return ['(He lowers the bat for one second.) What? I am busy defending the bean!', 'FASOLEA! …Sorry. Habit. What do you want?', '(Breathing hard.) Round forty-seven thousand. Or eight. We stopped counting in 1983.'];
        },
        options: [
          { text: 'Who is winning?', next: 'win' },
          { text: 'Does it hurt?', next: 'hurt' },
          { text: 'Who is that you are fighting?', next: 'who' },
        ],
      },
      win: { text: 'We are. Since 1979. They say they are. They are lying; it is a mushroom thing, it comes from growing in the dark.', next: 'hub' },
      hurt: { text: 'Only when they hit. Mostly they hit the bat. The bat is used to it. The bat is a Bean Zacuscar too.', next: 'hub' },
      who: { text: (c) => `${c.npc.slot?.fight ? (c.npcs(c.npc.slot.fight.vs)?.name || 'A mushroom') : 'A mushroom'}. We went to school together. He sat behind me. He put mushrooms in my lunch. In 1979. I remember.`, next: 'hub' },
      bye: { text: 'FASOLEA! (The bat goes up again.)', end: true },
    },
  },

  // ------------------------------------------------------------------ THE MUSHROOM ZACUSCARI
  hribu: {
    start: 'hub',
    bye: 'The Mushroom sees you!',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (atStand(c)) return ['(Behind the stand, arms folded over the jars.) Zacuscă de ciuperci! Pădurea în borcan! …A customer. The mushroom saw you coming.', 'Nea Hribu, Grand Mushroom. Quick, quick: buy, or step aside; the beans are regrouping.'];
          if (beforeTen(c)) return '(He is arranging the jars, labels to the front, under the tarpaulin.) At ten. The mushroom does not hurry; the mushroom arrives.';
          if (c.npc.slot?.stand) return '(On his way back to the tower, slowly.) Closed. The forest closes at one, on Wednesdays and Fridays. Come back on the next one.';
          if (inTower(c)) return ['(At the round table, sorting the day\'s mushrooms.) The mushroom sees you. Come in, close the door, the spores do not like draughts.', 'Nea Hribu, Grand Mushroom of the Tower. Wednesdays and Fridays we go down to the square. Today we wait. The mushroom is good at waiting.'];
          return ['(He waves the flag of the porcini.) CIUPERCA! …A visitor. The mushroom sees you. The mushroom sees everything.', 'Nea Hribu, Grand Mushroom of the Tower.'];
        },
        options: [
          { text: 'I would like to buy some zacuscă.', cond: atStand, action: (c) => c.shop('ciuperciStand') },
          { text: 'Where can I buy your zacuscă?', cond: (c) => !atStand(c), next: 'buyWhere' },
          { text: 'Who are you people?', next: 'who' },
          { text: 'Why mushrooms in zacuscă?', next: 'why' },
          { text: 'What is wrong with beans?', next: 'beans' },
          { text: 'Why fight with bats?', next: 'bats' },
          { text: 'Can I taste it?', cond: (c) => !c.flag('ciuperciTaste'), next: 'taste' },
          { text: 'I want to join the Mushroom Zacuscari.', cond: (c) => side(c) !== 'ciuperci', next: 'join' },
          { text: 'Where is your tower?', next: 'tower' },
        ],
      },
      who: { text: 'The Zacuscari of the Mushroom. Founded in 1975, one year after the beans, because somebody had to. Our grandparents were from Borcanu de Sus; they brought down the true recipe: eggplant, pepper, onion, and the mushrooms of Pădurea Mare. We built a tower east of the fields to keep an eye on the beans. And on the Combinat. Mostly on the beans.', next: 'hub' },
      why: { text: 'The mushroom is the forest in the jar. Hrib, gălbior, ghebe: you go into Pădurea Mare at dawn and come back with the forest in a basket. Zacuscă without mushrooms is a field. Zacuscă with mushrooms is a landscape.', next: 'hub' },
      beans: { text: 'Beans! In zacuscă! It sits in your stomach like a tax inspector. The bean belongs in ciorbă, in iahnie, in the army. Not at the bottom of a jar of zacuscă, waiting for you like a debt.', next: 'hub' },
      bats: { text: 'Since 1979. Somebody has to defend the forest. Wednesdays and Fridays, ten to one, in the square. The beans have more bats; we have better bats, oak from Pădurea Mare. Nobody has won. We are getting close. We have been getting close for forty-seven years.', next: 'hub' },
      buyWhere: { text: 'At our stand in the square, next to the beans\' (so the people can compare): Wednesdays and Fridays, from ten to one. The rest of the week the forest is closed.', next: 'hub' },
      taste: {
        text: '(He looks left, looks right, and puts a jar in your hands as if it were contraband.) Mushrooms from the forest, from the places on the map. Do not tell Baba Maria. She smells mushrooms through glass.',
        action: (c) => { c.set('ciuperciTaste'); c.give('zacuscaCiuperci', 1); },
        next: 'hub',
      },
      join: {
        text: (c) => (side(c) === 'fasole'
          ? 'A BEAN. In front of my flag. …You have seen the light? It is always dark in the forest, but you have seen the light. Give me that green stick. Here: oak. The mushroom does not hold grudges. The mushroom only remembers everything.'
          : 'Welcome, child of the forest! Here is your bat: oak, from Pădurea Mare. We fight on Wednesdays and Fridays, ten to one, in the square. Come when the moss tells you.'),
        action: (c) => {
          const was = side(c);
          if (was === 'fasole') { c.take('batFasole'); c.achieve('turncoat'); }
          c.set('zacuscariSide', 'ciuperci');
          if (!c.has('batCiuperci')) c.give('batCiuperci', 1);
          c.rep('hribu', 10); if (was === 'fasole') c.rep('fasolar', -15);
          c.achieve('zacuscarSide');
        },
        next: 'hub',
      },
      tower: { text: 'East of the fields, past the potatoes. Take Drumul Ciupercii from Ulița Prunilor. The tower looks like a mushroom because it is a mushroom: eleven metres, not one centimetre taller than the Bloc. We checked. With string.', next: 'hub' },
      bye: { text: 'The Mushroom sees you! CIU-PER-CA!', end: true },
    },
  },
  ciupercist: {
    start: 'hub',
    bye: 'Back to the fight with you.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (side(c) === 'fasole') return '(He sees the green bat in your belt.) A BEAN. Do not come closer. Or do; I have two hands.';
          if (inTower(c)) return ['(He is sorting dried mushrooms by size, and then by attitude.) Friday. Friday the forest strikes again.', '(He polishes the oak bat with beeswax.) Today is peace. Peace is when we prepare.', '(Chewing.) The beans are in their tower too, eating iahnie and lying about Wednesday.'];
          if (c.npc._leaving) return '(Walking home up the road, the bat under his arm.) Done for today. The forest will be back. The forest is always back.';
          if (c.npc.slot?.fight && c.hour < 10) return '(Stretching, his eyes on the bean opposite.) At ten. The mushroom waits for its hour.';
          return ['(Without taking his eyes off the bean in front of him.) Make it quick. He is pretending to rest.', 'CIUPERCA! …Yes? I am defending the forest.', '(Breathing hard.) He cheats. He swings on the off-beat. Beans have no rhythm.'];
        },
        options: [
          { text: 'Who is winning?', next: 'win' },
          { text: 'Does it hurt?', next: 'hurt' },
          { text: 'Who is that you are fighting?', next: 'who' },
        ],
      },
      win: { text: 'The forest. Always the forest. The beans think they are winning because they are louder. Mushrooms grow in silence.', next: 'hub' },
      hurt: { text: 'Less than iahnie. Have you eaten iahnie? Then you know about pain.', next: 'hub' },
      who: { text: (c) => `${c.npc.slot?.fight ? (c.npcs(c.npc.slot.fight.vs)?.name || 'A bean') : 'A bean'}. His mother and my mother were sisters. Then his mother put beans in the zacuscă. My mother never spoke to her again. We, at least, speak. With bats.`, next: 'hub' },
      bye: { text: 'CIUPERCA! (Oak meets wood.)', end: true },
    },
  },

  // ------------------------------------------------------------------ GHERI
  gheri: {
    start: 'hub',
    bye: 'Thank you, șefu\'.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          if (poisonState() === 'sick') return '(He looks at your face and puts the knife down, slowly.) …You do not look well, șefu\'. It was not the shawarma. It is never the shawarma. Maybe the weather. Go up to the clinic; Viorica is good. Then come back.';
          if (saormaActive()) return ['(He sees the look in your eyes.) Strong, eh? Like a bull. Like two bulls. Gheri\'s shawarma: from the inside out.', 'Back already? The first one is still working. You can feel it working.'];
          return ['Șaorma? With mici, with zacuscă, with everything. Large. They are all large.', '(He wipes the counter with a rag that has seen things.) Hello, șefu\'! What can I give you?', 'Gheri. Ghereta lui Gheri. Since 2004, with a pause in 2007, for the inspection.'];
        },
        options: [
          { text: 'One shawarma, with everything. (250,000 LEI)', cond: (c) => c.money() >= 250000, action: (c) => { c.pay(250000); c.give('saorma', 1); }, next: 'bought' },
          { text: 'What do you have?', action: (c) => c.shop('gheri') },
          { text: 'Mici in a shawarma?', next: 'mici' },
          { text: 'Zacuscă in a shawarma?', next: 'zac' },
          { text: '250,000? For a shawarma?', next: 'price' },
          { text: 'Is it… safe?', next: 'safe' },
          { text: 'Garlic zacuscă? In a shawarma kiosk?', next: 'garlicZac' },
        ],
      },
      garlicZac: { text: 'Not for the shawarma, șefu\'. For the road home. People go out at night here and come back… changed. Or they do not come back; they vote. A jar of garlic zacuscă in the bag and nothing that is dead comes near you. I sell six a night. The Părinte buys two. He does not ask why; I do not ask why.', action: (c) => c.set('garlicHint'), next: 'hub' },
      bought: { text: '(He carves, he wraps, he sauces, he wraps again, and hands you something with the size and the weight of a newborn.) Poftă bună! Eat it while it is hot. Eat it while you are young.', next: 'hub' },
      mici: { text: 'Why not? Mici are meat, shawarma is meat. I put meat in the meat. The customer is happy, the mici are happy, the shawarma is happy. Only the cardiologist in Bacău is unhappy, but Bacău is far.', next: 'hub' },
      zac: { text: 'Instead of the ketchup. Ketchup is for tourists; zacuscă is for us. Whose zacuscă? Mine. Beans or mushrooms? Neither. I am neutral, like Switzerland. Both clans eat here; they come on different days and wipe the counter after each other.', next: 'hub' },
      price: { text: 'For THIS shawarma. Eat it, and for a day you hit like three men and a half and you can carry the Rodac Trac by the bumper. Ask the Zacuscari why they come here on Tuesdays and Thursdays. The power of the mici, the power of the zacuscă, and a secret sauce. The secret is garlic.', next: 'hub' },
      safe: { text: '(He stops carving.) Safe. Of course safe. Nobody has ever come back to complain. (He resumes carving.) Not once. Not one of them.', next: 'hub' },
      bye: { text: 'Poftă bună! Come again! Most people come again.', end: true },
    },
  },

  // ------------------------------------------------------------------ THE LIGA ANTI-ROȘIE
  vanatoru: {
    start: 'hub',
    bye: 'Down with tomatoes!',
    nodes: {
      hub: {
        hub: true,
        text: () => (protestOn()
          ? '(He lowers the megaphone and speaks to you as if the megaphone were still on.) CITIZEN! Have you come to march for a zacuscă without tomatoes?'
          : '(He folds the newspaper. On the front page somebody has circled the word «roșii» in red, four times.) Saturday. In the square. Ten o\'clock. Be there.'),
        options: [
          { text: 'What are you against, exactly?', next: 'against' },
          { text: 'Why only on Saturdays?', next: 'why' },
          { text: 'Isn\'t the tomato a fruit?', next: 'fruit' },
          { text: 'There are mutant tomatoes at the Combinat.', next: 'mutant' },
          { text: 'And the Bean and Mushroom Zacuscari?', next: 'zac' },
          { text: 'The mayor\'s name is Pătlăgeanu…', next: 'mayor' },
          { text: 'Can I have a leaflet?', cond: (c) => !c.flag('pliantTaken'), next: 'leaflet' },
        ],
      },
      against: { text: 'The tomato, citizen! The tomato is creeping into the zacuscă. First one spoon of paste «for the colour». Then a jar of juice «for the consistency». Then the whole tomato. A zacuscă with tomatoes is a ketchup with ambitions. Eggplant, pepper, onion, oil, salt. Five things. Not six.', next: 'hub' },
      why: { text: 'On Saturday people come to the square. On Sunday they go to church, and the Lord already knows our position. From Monday to Friday I paint the placards. Painting placards is slow; the letter R takes the most time, and «roșii» has two of them, if you count the ș, which I do.', next: 'hub' },
      fruit: { text: 'EXACTLY! Botanically, a fruit! A berry, even! What is a fruit doing in a jar of vegetables? Would you put a strawberry in zacuscă? No. Then why a tomato? Think about it. I have thought about it since 1991.', next: 'hub' },
      mutant: { text: 'You see? YOU SEE? The tomato, left to itself, grows teeth. I have been saying it for thirty years. In 1988 they put tomato paste in the Strategic Reserve of the Combinat, and look at the result. Write that down. No: take a leaflet, it is written there.', next: 'hub' },
      zac: { text: 'Sectarians! They fight over the sixth ingredient while the tomato takes the fifth! The day they understand that the enemy is red and round, they will put down the bats and pick up placards. I am ready for that day. I have spare placards. Not many. One.', next: 'hub' },
      mayor: { text: 'Pătlăgeanu. From «pătlăgea». And what do they call the tomato in the villages? Pătlăgea roșie. I say nothing. I only ask questions. Loudly. Through a megaphone.', next: 'hub' },
      leaflet: {
        text: 'Here. (He hands you a leaflet, warm from his inside pocket.) Read it, then give it to somebody who needs it. Everybody needs it.',
        action: (c) => { c.set('pliantTaken'); c.give('pliantRosii', 1); },
        next: 'hub',
      },
      bye: { text: 'Jos roșiile! (Through the megaphone, although you are standing next to him.)', end: true },
    },
  },
  protestatar: {
    start: 'hub',
    bye: 'Keep marching.',
    nodes: {
      hub: {
        hub: true,
        text: ['(Without stopping marching.) JOS ROȘIILE! …Hello. Do you support tomatoes?', '(Waving the placard.) Zacuscă fără roșii! Join us! We go round in a circle; it is very good for the knees.', '(Slightly out of breath.) Round and round. If we marched in a line we would arrive somewhere, and then what?'],
        options: [
          { text: 'I am against tomatoes too.', next: 'yes' },
          { text: 'Actually, I like tomatoes.', next: 'no' },
          { text: 'Why the circle?', next: 'circle' },
        ],
      },
      yes: {
        text: 'Then shout with us! We have no spare placards, but shouting is free. JOS ROȘIILE! …Louder. JOS ROȘIILE!',
        action: (c) => { c.set('antiRosie'); if (protestOn()) c.achieve('antiRosie'); },
        next: 'hub',
      },
      no: { text: '(The whole circle stops. Somebody gasps.) …In ketchup, I hope. Only in ketchup. (They start marching again, a little faster, away from you.)', next: 'hub' },
      circle: { text: 'A circle never arrives anywhere. A circle cannot be dispersed. A circle is a protest that can go on for ever, or until two o\'clock, when the shop closes for lunch.', next: 'hub' },
      bye: { text: 'The tomato is a fruit! THE TOMATO IS A FRUIT!', end: true },
    },
  },
};
