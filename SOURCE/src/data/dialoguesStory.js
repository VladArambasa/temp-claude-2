// The people of the story who are new to the valley: Mădălina Iuga on her plateau (and, once she
// has lost, in the refectory of the monastery), Doamna Rodica behind the till of the Șapca, Tinel
// at its hot dog stand, the two men of the handcart, and the Prefecture of Cucuieții din Deal on
// the telephone. (What everybody else says about the story: dialoguesStoryAdd.js.)
import { G } from '../game.js';
import { deliveryNow } from './npcsStory.js';
import { homemadeCount } from '../systems/cooking.js';

const F = () => G.flags;
const fac = () => G.fac;
const read = (id) => !!G.inventory?.read?.has(id);
const has = (id, n = 1) => !!G.inventory?.has(id, n);

// what the Prefecture counts as proof that the election was stolen
export function electionProofs() {
  const Q = G.quests;
  return [
    { name: 'the dead on the electoral roll', ok: Q?.isDone('morti') || has('listaElectorala') || has('listaAdnotata') || [0, 1, 2, 3].every((i) => F()['grave_' + i]) },
    { name: 'the jar of lot 47', ok: has('borcanCrima') },
    { name: 'the Șapca\'s black ledger', ok: has('registruSapca') },
    { name: 'Feri\'s notebook', ok: has('carnetFeri') || !!F().feriJailed },
    { name: 'the PLM\'s ballot box', ok: has('urnaPLM') },
  ];
}

export const STORY_TREES = {
  // ================================================================ MĂDĂLINA IUGA
  iuga: {
    speakerTitle: (c) => (c.flag('iugaDefeated') ? 'Born 1921 · Penitent at the Monastery' : 'Born 1921 · Conacul Iuga'),
    bye: 'Good day, Doamna Iuga.',
    start: (c) => {
      if (c.flag('iugaDefeated')) return 'monk';
      if (c.flag('battleOn')) return 'battle';
      if (c.npc.st.pose === 'sleep') return 'asleep';
      if (!c.flag('metIuga')) return 'meet1';
      return 'hub';
    },
    nodes: {
      asleep: {
        text: '(She sleeps very straight, on her back, with her hands crossed over a jar of bulion. One eye opens, and it is not sleepy at all.) I do not sleep. At my age one waits with the eyes shut. Speak, or let an old woman wait.',
        options: [{ text: 'Forgive me. I will come back in the daytime.', end: true }, { text: 'I need to talk to you.', next: (c) => (c.flag('metIuga') ? 'hub' : 'meet1') }],
      },
      battle: { text: '(From the balcony, a jar of bulion in each hand.) Talk? Now you want to talk? Throw, child. THROW.', end: true },
      meet1: {
        text: '(The rocking chair stops.) So the tunnel brought me the man from the city. Everything comes through my tunnel, sooner or later: tomatoes, bulion, mayors, and young men who ask questions. Sit. On the crate. The chair is mine. It has been mine since 1921, like everything you can see from it.',
        noEscape: true,
        options: [{ text: 'Who are you?', next: 'meet2' }],
      },
      meet2: {
        text: 'Mădălina Iuga. Born on this plateau in 1921, in that house, in that bed, the year my father planted the first tomato in the valley. They laughed at him in Borcanu. «A tomato in a jar is a guest who will not leave,» said Borcănescu. (She smiles with all her teeth, which are her own.) Well. I am the guest. And I have not left.',
        action: (c) => c.set('metIuga'),
        options: [{ text: 'You send the tomatoes to the Șapca.', next: 'sapca' }, { text: 'What happened in 1947?', next: 'y1947' }, { text: 'What do you want with Borcanu?', next: 'want' }],
      },
      hub: {
        hub: true,
        text: (c) => (c.side() === 'plm'
          ? ['(She holds out the hand with the ring, out of habit, and takes it back.) My boy. Sit. Have a tomato.', 'The Pătlăgeni speak well of you. They speak well of everybody who is useful.']
          : ['(She rocks.) Ask. At a hundred and five one has answers, and nobody to give them to.', 'Have a tomato. Everybody has a tomato, in the end.', '(She watches the tunnel, not you.) Speak.']),
        options: [
          { text: 'I have come with jars. My own. Come out on your balcony.', cond: (c) => c.active('batalia') && c.quest('batalia') >= 20 && !c.flag('iugaDefeated'), next: (c) => (c.npc.cell?.exterior ? 'fight' : 'fightNo') },
          { text: 'I will kiss the ring.', cond: (c) => c.active('juramant'), next: 'kiss' },
          { text: 'I have the Original Recipe of the Order.', cond: (c) => c.active('reteta') && c.has('recipe'), next: 'retetaDone' },
          { text: 'You send the tomatoes to the Șapca.', next: 'sapca' },
          { text: 'What happened in 1947?', next: 'y1947' },
          { text: 'Why do the Pătlăgeni always win the Boiling?', next: 'why' },
          { text: 'Who works for you?', next: 'who' },
          { text: 'What do you want with Borcanu?', next: 'want' },
          { text: 'I am going to stop you.', cond: (c) => c.side() !== 'plm' && !c.active('batalia') && !c.done('batalia'), next: 'stop' },
          { text: 'What would you have me do?', cond: (c) => c.side() !== 'pnm' && !c.active('juramant') && !c.done('juramant') && !c.G.quests.isFailed('juramant'), next: 'offer' },
          { text: 'Is there anything else I can do for you?', cond: (c) => c.side() === 'plm' && !c.active('reteta') && !c.done('reteta') && !c.G.quests.isFailed('reteta') && !c.succeeded('recipe'), next: 'retetaOffer' },
          { text: 'The glass case in your salon: is that the hrisov of the monks?', cond: (c) => c.flag('sawHrisov') || c.active('hrisov'), next: 'hrisov' },
        ],
      },
      sapca: {
        text: 'I send tomatoes to whoever eats. The Șapca is my granddaughter\'s shop — Rodica is not my granddaughter, but she will do; one cannot be choosy at a hundred and five. Gogonea and Pătlăgel carry at night, when the road is cool and Agent-șef Bulă is asleep. The tomato does not like to be looked at. Neither do I.',
        next: 'hub',
      },
      y1947: {
        text: 'Borcănescu wanted a valley without tomatoes. I wanted a valley without Borcănescu. I wrote one letter — one, child; I was twenty-six and my handwriting was beautiful — and in March they took him away in a cart, with the snow still on, and Grigore Pătlăgeanu was mayor. A good boy. No opinions. I gave him mine. His son was a good boy. His grandson is a good boy. Good boys are very useful.',
        next: 'hub',
      },
      why: {
        text: 'Because the jury eats at the Mayor\'s table, by the Statute of 1947. My Statute: I dictated it, Grigore wrote it, he had a lovely hand. And because every year, the night before the Boiling, something happens to the other cauldrons. A tomato falls in. From the sky. (She spreads her hands.) Tomatoes are very clumsy.',
        action: (c) => c.set('iugaSabotageHint'),
        next: 'hub',
      },
      who: {
        text: 'Who does not? Agent-șef Bulă guards my road and sleeps on it. Bank-Cor pays for the Șapca and lends to whoever cannot pay, and Relu and Feri collect from them; Relu has a soft heart and Feri a hard notebook. The priest of Borcanu buys my wine and calls it the blood of Christ; it is the blood of the tomato, which is nearer. And the Mayor signs. He signs very well. (She rocks.) Write it down, if you like. Paper is how I won, in 1947. Paper is patient.',
        action: (c) => c.set('iugaBragged'),
        next: 'hub',
      },
      want: {
        text: 'Want? I am a hundred and five. I want what I have: the valley, red, every autumn. When I die — not soon — Rodica will have the Șapca, the Mayor will have the Primărie, the bank will have everybody else, and the tomato will have Borcanu. That is a will, child. It is already signed.',
        next: 'hub',
      },
      stop: {
        text: '(She laughs, a small dry laugh, like a lid coming off.) Stop me. With what? A shovel? You do not hit a woman of a hundred and five with a shovel, child; they would talk about it in Borcanu de Sus for a hundred years. Bring jars. Your own zacuscă, made with your own hands, without one single tomato in it — that is the only thing that ever frightened me. Six jars, at least. I will be on my balcony. At my age one waits well.',
        action: (c) => { if (!c.active('batalia') && !c.done('batalia')) c.startQuest('batalia'); },
        next: 'hub',
      },
      fightNo: { text: 'In my salon? Among my portraits? Tomorrow, child, in the daylight, by my door, like people. (She rings a little bell for nobody.)', next: 'hub' },
      fight: {
        text: (c) => (homemadeCount() < 6
          ? `${homemadeCount() ? 'That many?' : 'With what?'} (She counts your jars without looking at them.) ${homemadeCount()}. Against my children? Go and cook, child. I will still be here. I am always still here.`
          : '(She stands. Without the cane. The cane was never for walking.) Very well. On my balcony. GOGONEA! PĂTLĂGEL! Wake the children!'),
        action: (c) => { if (homemadeCount() >= 6) { c.end(); c.event('battle:start', {}); } },
        next: 'hub',
      },
      offer: {
        text: '(She holds out her hand. On the third finger, a ring with a red stone, the colour of bulion in a good year.) Kiss it. Just once. Then the tomatoes step aside for you, the Pătlăgeni open their doors, the bank forgets your name, and when the time comes, the tunnel opens for you too. The Captain will not have you after, of course. Captains are like that. Think about it. I have time; I have had time since 1921.',
        action: (c) => { if (!c.active('juramant') && !c.done('juramant')) c.startQuest('juramant'); },
        next: 'hub',
      },
      kiss: {
        text: '(You kiss the ring. It smells of bulion and of a hundred and five years.) Good boy. Keep it: it opens the gate of my tunnel, and other doors. Go and see Rodica at the Șapca; tell her I sent you. She will find you work. She always finds work for the useful.',
        action: (c) => {
          c.complete('juramant');
          c.G.fac.setSide('plm');
          if (c.active('todor')) c.failQuest('todor', 'Claudiu V. Todor has heard where you have been, and what you kissed. He has crossed you off his list, with a ruler.');
          if (c.active('batalia')) c.failQuest('batalia', 'You kissed her ring instead.');
          if (c.active('miting')) c.failQuest('miting', 'You kissed the ring. The PNM\'s rally goes on without you, and so does what happens at it.');
          // (whoever cares hears it as the «side» event: systems/factions.js)
        },
        next: 'hub',
      },
      retetaOffer: {
        text: 'The Original Recipe of those monks on the hill. Four hundred years they have kept it in a cupboard, like a grudge. I want it by me. For my old age. Bring it, and I will teach you the zacuscă of the plateau, with tomatoes, the one that has won every Boiling since 1947.',
        action: (c) => { if (!c.active('reteta') && !c.done('reteta')) c.startQuest('reteta'); },
        next: 'hub',
      },
      retetaDone: {
        text: '(She reads it slowly, moving her lips, and then she laughs until she has to hold the arm of the chair.) No tomatoes. Four hundred years, and not one. Poor men. (She folds it into her sleeve.) Here — mine. Read it in your old age.',
        action: (c) => {
          c.take('recipe');
          c.complete('reteta');
          if (c.active('recipe')) c.failQuest('recipe', 'The Original Recipe is in Mădălina Iuga\'s sleeve, on the plateau. Father Borcan will pray for you. Not kindly.');
        },
        next: 'hub',
      },
      hrisov: {
        text: '(She does not look at the house.) That is a piece of paper from 1612 that says the plateau belongs to some monks. Possession, child, is nine tenths of the law. The hrisov is the other tenth, and I keep it under glass, where I can see it. It is the only thing in the valley I am afraid of, and I am not very afraid of it.',
        action: (c) => c.set('sawHrisov'),
        next: 'hub',
      },
      // after the battle: the monks have taken her in
      monk: {
        text: ['(She peels onions, very fast, without looking at the knife.) The monks took me in. At a hundred and five, one is taken in. They gave me onions to peel, for penance. I am very good at it. I peel them the way I peeled Borcanu: one layer at a time.', '(A bowl of peeled onions, a bowl of skins, and a knife that never stops.) You again. Have you come to watch an old woman cry? It is the onions. Only the onions.'],
        options: [
          { text: 'Do you regret anything?', next: 'regret' },
          { text: 'Who will carry on, without you?', next: 'carry' },
          { text: 'Why did you surrender?', next: 'surrender' },
        ],
      },
      regret: { text: 'One thing. In 1947 I should have burned the file, not filed it. Paper outlives everybody. Ask Borcănescu. (She cuts an onion in half, cleanly.) And perhaps the tomato in the zacuscă. Perhaps. A little. Do not tell the Pătlăgeni.', next: 'monk' },
      carry: { text: 'Rodica. Bulă. The bank. They carry on already; they were always going to. Without my tomatoes they will be slower, and slower is how one loses an election. (She looks at you over the onion.) Hurry.', next: 'monk' },
      surrender: { text: 'Because you threw well, and because I am a hundred and five, and because your jars had no tomatoes in them and tasted, from where I stood, of 1920. Of my mother\'s. (She peels.) Go away now. The onions are watching.', next: 'monk' },
      bye: { text: (c) => (c.flag('iugaDefeated') ? '(She does not look up.) Go with God, and with lids.' : 'Go. The tunnel will bring you back. It always does.'), end: true },
    },
  },

  // ================================================================ DOAMNA RODICA
  rodica: {
    bye: 'Good day, Doamna Rodica.',
    start: (c) => (c.flag('boilingGathered') ? 'boiling' : c.npc.cell?.exterior && deliveryNow() ? 'night' : 'hub'),
    nodes: {
      night: {
        text: '(She puts the clipboard behind her back.) What are you doing here at this hour? This is a delivery. Of… newspapers. The Șapca sells newspapers now. Very heavy newspapers. Go home, dear. Go home and sleep, it is good for the skin.',
        action: (c) => { if (!c.flag('sawDelivery')) { c.set('sawDelivery'); c.notify('Two men with a handcart, crates stamped in red, Doamna Rodica with a clipboard, at the back door of the Șapca at half past one in the morning.'); } },
        end: true,
      },
      boiling: {
        text: ['Seventy-nine Golden Cauldrons. Tonight, eighty. (She pats a jar.) Good luck, dear. Luck is all you have.', '(She waves at the crowd as if they were hers.) My husband\'s family has never lost. Never. It would be rude to start now.'],
        end: true,
      },
      hub: {
        hub: true,
        text: (c) => (c.side() === 'pnm'
          ? ['The opposition! Shopping! How democratic. Buy something; it costs the same for traitors.', '(She smiles the smile of a woman who knows how much you owe the bank.) Welcome to the Șapca, comrade.']
          : c.side() === 'plm'
            ? ['Our boy! Tanti Mădălina says such things about you. Come, come, have a prăjitură, on the house. The house is ours.', 'There he is, the useful one. What can the Șapca do for you today?']
            : ['Welcome to the Șapca! Everything from tomatoes, nothing from anywhere else. What can I get you?', 'Bulion is on offer. Bulion is always on offer.', '(She is counting something on a clipboard.) Yes? Quickly, dear, the prăjitură is in the oven.']),
        options: [
          { text: 'Let me see what you have.', action: (c) => c.shop('sapca') },
          { text: 'The deliveries are done. Three crates, three envelopes.', cond: (c) => c.quest('livrare') === 20, next: 'workDone' },
          { text: 'Do you have any work?', cond: (c) => c.side() !== 'pnm' && !c.active('livrare') && !c.done('livrare'), next: 'work' },
          { text: 'Is there anything else I can do for the family?', cond: (c) => c.side() === 'plm' && c.done('livrare') && !c.active('fierbere') && !c.done('fierbere') && !c.flag('boilingWinner') && !c.flag('boilingDay'), next: 'fier' },
          { text: 'Where do your tomatoes come from?', next: 'from' },
          { text: 'Who owns the Șapca?', next: 'own' },
          { text: 'What is a prăjitură cu bulion?', next: 'praj' },
          { text: 'What is behind the locked door in the back?', next: 'depot' },
          { text: 'Lili of the Liga comes here on Saturdays.', cond: (c) => c.flag('sawLiliSapca') && !c.flag('liliExposed'), next: 'lili' },
          { text: 'Tanti Leni says hello.', cond: (c) => c.done('sapca'), next: 'leni' },
        ],
      },
      work: {
        text: 'Work? For a young man with legs, always. Three crates, three customers, cash on delivery, no questions — questions are extra. The wine to the Părinte, for the sacristy. The bulion to Nea Bebe at the inn. The ketchup to Gheri, at his kiosk; he does not like it, he pays anyway. Bring me the envelopes, unopened.',
        action: (c) => { c.give('ladaVin'); c.give('ladaBulion'); c.give('ladaKetchup'); c.startQuest('livrare'); },
        next: 'hub',
      },
      workDone: {
        text: '(She weighs each envelope on her palm, and her lips move.) All there. You have honest hands, dear. That is very rare, and very useful, and I will tell my husband. He likes to know who has honest hands.',
        action: (c) => c.complete('livrare'),
        next: 'hub',
      },
      fier: {
        text: '(She lowers her voice to the level of the bulion.) There is something. Floarea — that woman — is boiling again this year, and talking about statutes. Her peppers wait in a basket by her summer stove, at the edge of her garden. (A paper bag of red powder appears on the counter.) A pinch of this over them, one night, when she is not looking. It looks like paprika. It is not paprika. Then my husband sets the date, and the eightieth Cauldron comes home where it belongs.',
        options: [
          { text: 'Give me the bag.', action: (c) => { c.give('ardeiSpecial'); c.startQuest('fierbere'); }, next: 'fierYes' },
          { text: 'No. Not Floarea.', next: 'fierNo' },
        ],
      },
      fierYes: { text: 'Good boy. And wash your hands after. Do not rub your eyes. Do not eat anything. Do not ask me how I know.', next: 'hub' },
      fierNo: { text: '(The bag disappears.) Of course not. I was joking. We joke a lot, in the family. (She does not smile.)', next: 'hub' },
      from: {
        text: (c) => (c.flag('metIuga')
          ? '(She looks at you for a long moment.) You have been on the plateau. (She smiles a little less.) Then you know. Tanti Mădălina sends, the Șapca sells, everybody eats, nobody asks. It is the oldest business in the valley.'
          : 'From the factory, dear. A factory. Tomatoes come from factories; where did you think, trees? (She writes something on the clipboard.) What is your name again? For the loyalty card.'),
        next: 'hub',
      },
      own: { text: 'The commune, through a public-private partnership. The public part is my husband. The private part is me. The partnership is very happy; we have been married twenty-six years.', next: 'hub' },
      praj: { text: 'My own recipe! From my godmother. A sponge, a layer of something sweet, a layer of bulion, and icing. It should not work. It works. People come back. Some of them come back many times; one of them is Bulă.', next: 'hub' },
      depot: { text: 'Stock, dear. Iuga stock. The depot is locked because stock is shy. (She stands between you and the door without seeming to move.) Would you like a loyalty card?', next: 'hub' },
      lili: { text: 'Lili? A loyal customer. She loves… tomatoes. (She smiles very wide.) What a strange thing for you to notice, dear. People who notice strange things in Borcanu end up working for the bank.', next: 'hub' },
      leni: { text: 'Tanti Leni! How sweet. Is the Magazin Mixt still open? Tell her the Șapca is hiring. Tell her there is a stool behind the till with her name on it. A little stool.', next: 'hub' },
      bye: { text: ['Come again! Bring friends! Bring money!', 'Bye, dear. Mind the step, it is new. European funds.'], end: true },
    },
  },

  // ================================================================ TINEL, HOT DOG ȘAPCA
  tinel: {
    bye: 'Pa, Tinel.',
    start: 'hub',
    nodes: {
      hub: {
        hub: true,
        text: ['Hot dog, boss? Goose sausage, tomato roll, ketchup or muștar cu bulion. Half as strong again for twelve hours, and no surprises: not like at Gheri\'s.', '(He turns three sausages with his fingers, faster than the fire.) Boss! One? Two? You look like a two.', 'Tinel, Hot Dog Șapca. My uncle is the Mayor; the sausage is not related.'],
        options: [
          { text: 'One hot dog with ketchup. (40,000 lei)', cond: (c) => c.money() >= 40000, action: (c) => { c.pay(40000); c.give('hotdogKetchup', 1); }, next: 'bought' },
          { text: 'One hot dog with muștar cu bulion. (40,000 lei)', cond: (c) => c.money() >= 40000, action: (c) => { c.pay(40000); c.give('hotdogMustar', 1); }, next: 'bought' },
          { text: 'What do you have?', action: (c) => c.shop('hotdog') },
          { text: 'What exactly is in it?', next: 'what' },
          { text: 'Is it safe? Gheri\'s shawarma nearly killed me.', next: 'safe' },
          { text: 'Where is the goose from?', next: 'goose' },
          { text: 'What is muștar cu bulion?', next: 'mustar' },
          { text: 'Your uncle is the Mayor?', next: 'uncle' },
        ],
      },
      bought: { text: '(Roll, sausage, a zigzag, a paper napkin with a cap on it.) Poftă bună, boss! Eat it while it is hot. It is strongest while it is hot. That is science.', next: 'hub' },
      what: { text: 'A roll made with tomato, baked this morning by my aunt — red, soft, it does not fall apart. A goose sausage off the grill. And on top: ketchup, for the tourists, or muștar cu bulion, for men. Eat one, and for twelve hours: half as much health again, half as much vlagă, and you hit half as hard again. Ask anybody. Ask my uncle. Do not ask Bulă, he eats six.', next: 'hub' },
      safe: { text: 'Boss. (He puts his hand on his heart, then on the grill, then quickly back on his heart.) Gheri keeps his meat on a stick in the sun for three days. I keep my sausages in the Șapca\'s fridge, which is new, European funds. Nobody has ever gone to Asistenta Viorica because of Tinel. I swear on the goose.', next: 'hub' },
      goose: { text: 'Local. Very local. (He looks at the yards across the road, where the geese are, and lowers his voice.) Do not ask Baba Maria. She counts them.', next: 'hub' },
      mustar: { text: 'Mustard, with bulion stirred in. My aunt\'s invention. It bites, then it apologises. The Liga Anti-Roșie says it is a crime against two condiments. They buy it anyway, on Sundays, when nobody marches.', next: 'hub' },
      uncle: { text: 'Primarul Pătlăgeanu. He gave me the stand, for my first job, and the cap. (He touches the red cap.) My grandfather was mayor, his grandfather was mayor. Me, I do hot dogs. Somebody in the family has to make something people actually want.', next: 'hub' },
      bye: { text: ['Pa, boss! Come back hungry!', 'Twelve hours, boss! Then come back for the next twelve!'], end: true },
    },
  },

  // ================================================================ GOGONEA AND PĂTLĂGEL
  muncitor: {
    bye: 'Good work.',
    start: (c) => (c.flag('iugaDefeated') ? 'free' : c.npc.cell?.exterior && deliveryNow() && Math.hypot(c.npc.pos.x - 65, c.npc.pos.z - 42) < 20 ? 'night' : 'hub'),
    nodes: {
      night: {
        text: (c) => (c.npc.id === 'gogonea' ? '(He steps in front of the handcart.) Newspapers. For the Șapca. Very heavy newspapers. Move along, boss.' : '(He is carrying a crate stamped IUGA — PLATOU — 1921 in red.) Shh. We carry at night. The tomatoes do not like the sun on the road. Neither do we. Neither does Bulă.'),
        action: (c) => { if (!c.flag('sawDelivery')) { c.set('sawDelivery'); c.notify('Crates stamped «IUGA — PLATOU — 1921», a handcart that squeaks on one wheel, the back door of the Șapca, half past one in the morning.'); } },
        end: true,
      },
      hub: {
        hub: true,
        text: (c) => (c.npc.id === 'gogonea' ? ['Tomatoes. Tomatoes. Tomatoes. Then sleep. Then tomatoes.', '(He leans on the hoe.) Yes?'] : ['Pătlăgel. Like the vegetable, but small. Like me.', '(He wipes his hands on his shirt, which is the colour of everything he has ever wiped on it.) Yes, boss?']),
        options: [
          { text: 'Who do you work for?', next: 'who' },
          { text: 'What do you grow here?', next: 'grow' },
          { text: 'How do the tomatoes get to the village?', next: 'how' },
          { text: 'Do you like the work?', next: 'like' },
        ],
      },
      who: { text: 'Doamna Iuga. Since always. My father worked for her. His father worked for her. She is a hundred and five; we are the third shift. She pays on the first of the month, in cash, through the bank, and she remembers everything, especially what you owe her.', next: 'hub' },
      grow: { text: 'Tomatoes. Before, tomatoes. After, tomatoes. In the glasshouses, the early ones; in the fields, the big ones; in the cauldron, all of them, as bulion. Peppers? (He looks around.) Once I planted a pepper, behind the hut. She found it. She did not say anything. She looked at it until it died.', next: 'hub' },
      how: {
        text: 'Through the old tunnel, east, behind the monastery, with the handcart. The gate opens at a quarter to one in the night and we close it after three. The key is with Doamna Iuga, on a string. There was another key once; the onion people had it, old Borcănescu\'s. Nobody has seen it since 1947.',
        action: (c) => c.set('tunnelHint'),
        next: 'hub',
      },
      like: { text: (c) => (c.npc.id === 'gogonea' ? 'Like? (He thinks for a long time.) The handcart has one wheel that squeaks. It is my wheel. I like my wheel.' : 'I like the night part. At night the village is asleep and the road is ours, and nobody asks where the tomatoes come from. In the day everybody asks. Nobody listens to the answer.'), next: 'hub' },
      free: {
        text: (c) => (c.npc.id === 'gogonea' ? '(He has planted something behind the hut, in a straight row.) Gogoșari. Peppers. She is with the monks now, Doamna Iuga, and I planted peppers. They have not died. (He looks at them as if they might.) Not yet.' : 'We are free, boss. Free! Doamna Iuga peels onions for the monks, the handcart is in the shed, and nobody has told us what to do since Tuesday. (He looks lost.) It is terrible. Do you know anybody who buys gogoșari?'),
        end: true,
      },
      bye: { text: 'Go well, boss. Not through the tunnel, if you can help it.', end: true },
    },
  },

  // ================================================================ 0234-555-100, THE PREFECTURE
  phone_prefectura: {
    nodes: {
      hub: {
        text: ['Prefectura Județului Urlați, Cucuieții din Deal. Registratura. (Typing.) Go ahead.', 'Prefectura. (A radio in the background, playing the news from 1997.) Go ahead, citizen.'],
        options: [
          { text: 'There are dead people on the electoral roll of Borcanu de Jos. One hundred and forty.', cond: (c) => c.quest('morti') === 30, next: 'morti' },
          { text: 'There are dead people voting in Borcanu de Jos.', cond: (c) => c.active('morti') && c.quest('morti') < 30, next: 'mortiSoon' },
          { text: 'I want to appeal the election in Borcanu de Jos.', cond: (c) => c.active('contestatie'), next: 'appeal' },
          { text: 'Who is the Prefect?', next: 'who' },
          { text: 'Nothing. Wrong number.', next: 'wrong' },
        ],
      },
      morti: {
        text: '(The typing stops.) How many? …One hundred and forty. (The typing starts again, faster.) Names? You have them, with the dates off the gravestones. Good. The Prefecture will strike them off the roll of Borcanu de Jos and send the Mayor a letter, which he will not open. They will still get up at night, citizen. But they will not count.',
        action: (c) => c.complete('morti'),
        end: true, endText: '(Hang up.)',
      },
      mortiSoon: { text: 'Dead people voting? Everywhere, citizen. Everywhere. We need names, dates, and the gravestones to match. Call us back when you have checked them. The Prefecture does not dig.', next: 'hub' },
      appeal: {
        text: () => {
          const P = electionProofs().filter((p) => p.ok);
          return P.length >= 2
            ? `(A long silence, and a chair creaking.) ${P.map((p) => p.name).join(', ')}. (Papers.) The Prefecture annuls the election in Borcanu de Jos, Secția de Votare Nr. 1, for irregularities. It will be held again in two days, with the county watching, and with the cemetery struck off. Do not make us come down there. The road is very bad.`
            : `Proof, citizen. Two things, at least, that the county can hold in its hand: ${electionProofs().map((p) => p.name).join(', ')}. ${P.length ? `You have ${P[0].name}. One is a complaint. Two is an appeal.` : 'You have a feeling. The Prefecture does not annul feelings.'}`;
        },
        action: (c) => { if (electionProofs().filter((p) => p.ok).length >= 2) { c.complete('contestatie'); c.event('story:rerun', {}); } },
        end: true, endText: '(Hang up.)',
      },
      who: { text: 'The Prefect is the Prefect. He receives citizens on Tuesdays and envelopes on any day. (A cough.) I did not say that. Go ahead, citizen.', next: 'hub' },
      wrong: { text: 'Then hang up, citizen. The line is for the county.', end: true },
    },
  },
};

void fac; void read;
