// What the rest of the valley says once there is a story: the tunnel and the way home, the
// Pătlăgeni and the Șapca, the Statute of 1931 and the Great Boiling, the seven factions and the
// Liga, the PNM's signatures, the rally, the debate and the election, and the road of the tomato.
// applyStoryDialogues() is called by dialogues.js once every tree is in DIALOGUES.
import { G } from '../game.js';
import { STORY_TREES } from './dialoguesStory.js';
import { dayName } from './questsStory.js';
import { homemadeCount } from '../systems/cooking.js';
import { electionTally } from '../systems/factions.js';
import { CEAUNARI } from '../world/layout.js';
import { tillTake } from './shops.js';

const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const hour = () => G.clock?.hours ?? 12;
const fac = (id) => G.fac?.get(id) ?? 0;
const sigs = () => F().semnaturi || [];
const read = (id) => !!G.inventory?.read?.has(id);
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${dayName(d)}`);
const fmtN = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ',');

// ---------------------------------------------------------------- the Great Boiling: what Floarea waits for
export function boilingReady() {
  const f = F();
  // (the one who signed the hermit's receipt needs no candidate: the receipt, printed to its last
  // part, says the three peppers meet in the great pot — data/bon.js)
  return { statut: !!f.statut1931, iuga: !!f.iugaDefeated, pnm: !!f.pnmRegistered || (G.fac?.side() === 'bon' && (f.bonSec || 0) >= 8) };
}
export const boilingToday = () => { const d = F().boilingDay; return !!d && (day() === d || (day() === d + 1 && hour() < 2.5)); };

// ---------------------------------------------------------------- the five signatures
// [willing(c), yes, no]
const SIGN = {
  gica: [() => true, 'Against the Mayor? I am against the Mayor, the bank, the Șapca, the weather and the Americans. Give it here. (He signs with a flourish that takes two lines.) There. Now they will put me on a list. I am on all the lists already.'],
  vasile: [() => true, '(He signs against the fence, the only table he trusts.) Vasile. Just Vasile. The surname is on the fence somewhere, from 1987.'],
  maria: [(c) => (c.flag('gossipHeard') || 0) >= 1, 'Give it. (She signs, reads the whole list, and signs again underneath, smaller: «and Maria».) I sign everything. I signed for the Beatles in 1966. They never wrote back.', 'Papers? You have not even sat with me once. Sit. Listen to an old woman for five minutes, ask her what people say. Then papers.'],
  leni: [(c) => c.done('sapca'), 'Against the man who opened the Șapca on a road paved with my taxes? (She signs in the account book first, out of habit, then on the list.) Leni, Magazin Mixt. Underline «Mixt».', 'Sign? Against the Mayor? His wife\'s shop is killing mine, and you want me to make them angry as well? Find out where the Șapca\'s tomatoes come from first. Then I will sign anything.'],
  costel: [(c) => c.done('generator'), '(He signs with the pencil from behind his ear and puts it back behind his ear.) We fixed the generator, you and me. That is a friendship. Wire is a friendship.', 'Sign? Last time I signed something it was for the generator, and the generator is still broken. Fix the generator with me, and we will talk.'],
  mitica: [(c) => ['Mitică', 'both'].includes(c.flag('fenceResolution')), 'You read the Register for me. For you I sign, and for the Captain, and against Tache, if there is a box for it.', 'Sign? Whose side are you on? The fence\'s side? Settle the fence, then come with papers.'],
  tache: [(c) => ['Tache', 'both'].includes(c.flag('fenceResolution')), '(He signs on the fence post, so that Mitică can see.) Tache. With a T as big as the injustice.', 'Sign? Mitică would sign too, and then my name would be on the same paper as his. Settle the fence first.'],
  pantelimon: [() => true, 'I signed for everybody: for Iliescu, for Constantinescu, for the goat man who moved to Spain. (He signs very slowly, in pencil.) Tell the Captain he owes me nothing. Borcănescu owes me a jar.'],
  sandu: [() => true, 'Asphalt? For asphalt I sign. I have paid for this road four times from Italy, by Western Union, and the road has received none of it. (He signs with a pen from Milan.)'],
  ileana: [() => true, '(She signs with an X, and under the X her whole name, in capitals, perfectly.) The X is for the Mayor. The name is for the Captain.'],
  geta: [(c) => c.done('geta'), 'You found my jar. I sign — not for the Captain: for you. And do not tell Floarea I signed after her.', 'Sign? For a stranger who has not even found my jar?'],
  veta: [(c) => !!c.flag('cepariInitiated'), '(She signs with a hand like an onion skin.) For a brother, anything. Thursday at midnight we decide; Sunday at the polls we forget nothing.', 'I sign nothing for people I have not seen by candlelight. (She looks at you strangely, and then at Dr. Ceapă\'s tower.)'],
  vanatoru: [(c) => c.liga() === 'won', 'The Liga signs! (He signs four times, once for each side of the square.) Down with tomatoes. Up with the Captain.', 'The Liga signs nothing until somebody proves who tells the Șapca where we march.'],
  ionel: [() => false, '', 'Sign? Fulger is in the PLM. My horse. They gave him a bag of oats in 2020. I cannot go against my horse.'],
  bebe: [() => false, '', 'The Mayor drinks here, on credit. If I sign, I never see the money. If I do not sign, I also never see it, but more politely.'],
  mirela: [() => false, '', 'I work for the Primărie. I am on break, but I work for it. A clerk who signs lists ends up on them.'],
  haralambie: [() => false, '', 'The Church does not sign lists, child. The Church signs icons, and only on Sundays.'],
  bula: [() => false, '', '(He puts the sandwich down for the first time.) Sign? I am the police. The police is neutral, like Switzerland, where the Mayor keeps his money.'],
};
const signOption = (id) => ({ text: 'Will you sign for the PNM? Claudiu V. Todor needs five houses.', cond: (c) => c.quest('todor') === 10 && !sigs().includes(id), next: 'pnmSign' });
const signNodes = (id) => ({
  pnmSign: {
    text: (c) => (SIGN[id][0](c) ? SIGN[id][1] : SIGN[id][2]),
    action: (c) => {
      if (!SIGN[id][0](c) || sigs().includes(id)) return;
      F().semnaturi = [...sigs(), id];
      c.notify(`Signature <span class="hl">${Math.min(5, sigs().length)}/5</span>: ${c.npc.name}.`);
      c.G.audio?.play('page');
    },
    next: 'hub',
  },
});

// ---------------------------------------------------------------- the debate, the evening before the election
const debateNow = () => !!F().electionDay && day() === F().electionDay - 1 && hour() >= 18.75 && hour() < 21.5;
const debScore = (c, d) => c.set('debTmp', (c.flag('debTmp') || 0) + d);

// ---------------------------------------------------------------- the tools
function add(D, id, o) {
  const T = D[id];
  if (!T) { console.warn('story dialogue: no tree', id); return; }
  const hub = T.nodes.hub;
  if (o.front?.length && hub && Array.isArray(hub.options)) hub.options.unshift(...o.front);
  if (o.options?.length && hub && Array.isArray(hub.options)) hub.options.push(...o.options);
  Object.assign(T.nodes, o.nodes || {});
  if (o.start) { const old = T.start; T.start = (c) => o.start(c, () => (typeof old === 'function' ? old(c) : old || 'hub')); }
}
// wrap an option's action (the first option whose next is `next`)
function wrapOption(D, id, next, after) {
  const opt = D[id]?.nodes?.hub?.options?.find?.((o) => o.next === next);
  if (!opt) return;
  const a = opt.action;
  opt.action = (c) => { a?.(c); after(c); };
}
function wrapNode(D, id, node, after) {
  const n = D[id]?.nodes?.[node];
  if (!n) return;
  const a = n.action;
  n.action = (c) => { a?.(c); after(c); };
}

export function applyStoryDialogues(D) {
  Object.assign(D, STORY_TREES);

  // ================================================================ the signatures
  for (const id of Object.keys(SIGN)) add(D, id, { options: [signOption(id)], nodes: signNodes(id) });

  // ================================================================ VASILE: the tunnel
  add(D, 'vasile', {
    front: [
      { text: 'The tunnel came down behind the bus. How do I get home?', cond: (c) => !c.flag('askedTunnel') && !c.done('acasa'), next: 'tun1' },
      // the way home found, or lost: what Vasile makes of it
      { text: (c) => (c.flag('endingHonest') ? 'The tunnel will be emptied, Vasile.' : c.flag('endingCorrupt') ? 'I went to Cucuieții din Deal. And I came back.' : c.flag('endingProphecy') ? 'The tunnel emptied itself, Vasile. And the bus came on time.' : 'Three more years, then.'), cond: (c) => c.done('acasa'), next: 'tunEnd' },
    ],
    options: [
      { text: 'Why does the tunnel keep coming down?', cond: (c) => !!c.flag('askedTunnel'), next: 'tunWhy' },
      { text: 'Who are the Pătlăgeni, really?', cond: (c) => !!c.flag('mayorTunnel'), next: 'patl' },
    ],
    nodes: {
      tun1: {
        text: 'Home. (He looks down the road, at the dust still hanging over the tunnel, and then at the fence.) The tunnel comes down every three years. Then the Primărie empties it, when the Mayor remembers there is a fund for it. The fund always remembers him first. Until then, nobody leaves Borcanu de Jos. Nobody comes, either, except the bus. Once. With you.',
        options: [{ text: 'There must be another way out.', next: 'tun2' }],
      },
      tun2: {
        text: 'Over the mountains, with the bears. Through the forest, with the bandits. Lying down, on the Salvarea\'s stretcher: over the rubble the gendarmes let nothing through but a stretcher, and the stretcher goes to the hospital in Cucuieții din Deal — and comes back. Everybody comes back. In Borcanu you leave lying down and come back lying down. Or go and ask the Mayor when he will empty it: the Primărie, by the square, eight to four. He will say «after the elections». He always says «after the elections». In 2019 he said it before the elections, by mistake, and we had to have them twice.',
        action: (c) => { c.set('askedTunnel'); if (!c.active('acasa') && !c.done('acasa')) c.startQuest('acasa'); },
        next: 'hub',
      },
      tunEnd: {
        text: (c) => (c.flag('endingHonest')
          ? 'So I hear. Twenty-seven years I have leaned on this fence and watched the road, and now there will be a road. (He thinks about it.) I will lean on it anyway. A man needs a fence more than he needs a road.'
          : c.flag('endingCorrupt')
            ? 'In the black car. (He nods, slowly.) They emptied the tunnel for one car, and filled it again behind it. Nobody saw you go. Everybody saw you come back. That is how it is done here; that is how it was always done.'
            : c.flag('endingProphecy')
              ? '(He takes off his cap, and holds it.) I saw it. Seven o\'clock, on the dot, and the tunnel empty, and nobody with a shovel. Twenty-seven years at this fence, waiting — and it turns out I was waiting for a receipt. (He puts the cap back on.) You came back down, though. They all come back. Even from the prophecy.'
              : 'Three years, until the next fund. (He moves along the fence, to make room.) It is a good fence. You will get used to it. I did, in 1987.'),
        next: 'hub',
      },
      tunWhy: { text: 'Sand from the river and money from the county. The county sends half, the river sends the other half, and the Mayor sends the difference to his cousin\'s asphalt company. Do not repeat it. Everybody repeats it.', next: 'hub' },
      patl: { text: 'Mayors since 1947: the grandfather, the father, the son. Before them, Borcănescu — the one in bronze in the square, holding a jar. Ask Baba Maria what happened in 1947. Ask quietly. Some of the people who were there are still alive. One of them is very much alive.', next: 'hub' },
    },
  });

  // ================================================================ BABA MARIA: what she saw
  add(D, 'maria', {
    front: [
      { text: 'Claudiu V. Todor… he had a notebook.', cond: (c) => c.flag('todorDead') && !c.has('agendaTodor') && !c.done('miting') && c.side() !== 'plm', next: 'agenda' },
      { text: 'What did you see at the rally?', cond: (c) => c.quest('borcanul') === 10, next: 'rally' },
    ],
    options: [
      { text: 'How would the village vote, if it voted today?', cond: (c) => c.side() === 'pnm' || c.active('alegeri') || c.active('agenda'), next: 'poll' },
      { text: 'What happened here in 1947?', cond: (c) => !!c.flag('mayorTunnel') || c.has('dosar1947') || !!c.flag('metIuga'), next: 'y1947' },
    ],
    nodes: {
      agenda: {
        text: 'He said to give it to the one from the city. Before the Salvarea came. He said «carry on», and «not the gates». I do not know what the gates are. (She gives you a green notebook, warm from her pocket, and a jar with a broken lid.) And this. Bulă wanted it, for evidence. I took it first. Bulă loses evidence.',
        action: (c) => { c.give('agendaTodor'); if (!c.has('borcanCrima')) c.give('borcanCrima'); },
        next: 'hub',
      },
      rally: {
        text: 'I saw. I always see. A tall one, at the back, in sunglasses at six in the evening — who wears sunglasses at six in the evening? A man with something to hide, or a man from Bucharest. He had a notebook. He threw, he wrote something in the notebook, and he got on the half past six Rodac Trac to Borcanu de Sus. Feri. The bank\'s Feri. Everybody saw. Nobody will say. Except me. I say everything; that is why nobody listens.',
        action: (c) => c.set('mariaSawFeri'),
        next: 'hub',
      },
      poll: {
        text: (c) => {
          const T = electionTally({ rigged: false });
          c.set('pollDay', day());
          const worst = T.rows.filter((r) => r.plm > r.you).sort((a, b) => (b.plm - b.you) - (a.plm - a.you)).slice(0, 2).map((r) => r.name.toLowerCase());
          return `(She counts on her fingers, then on yours.) If they voted today: you, ${fmtN(T.you)}; the Mayor, ${fmtN(T.plm)}. ${T.won ? 'You win. Do not tell anybody: they would change their minds out of spite.' : `You lose. Where? ${worst.join(', and ')}. Go and be nice to them. Or useful. Useful is better; nice is forgotten by Tuesday.`} (It is in your journal, child, on the Factions page. I wrote it there myself.)`;
        },
        next: 'hub',
      },
      y1947: { text: '1947? I was eight. They took Borcănescu away in a cart, in March, with the snow still on. Everybody looked at the cart. I looked at the young woman with red hands who stood by the Primărie and watched it go, smiling. I still see her, sometimes, at night, in a dream: rocking. Rocking.', next: 'hub' },
    },
  });

  // ================================================================ DOAMNA FLOAREA: the Great Boiling, the Statute, her garden
  {
    const T = D.floarea;
    T.start = (c) => {
      if (c.active('late')) return 'late1';
      if (c.active('boiling') && c.quest('boiling') >= 20 && c.quest('boiling') < 40 && c.flag('boilingGathered')) return 'boil1';
      if (c.active('peppers')) return 'peppersHub';
      if (c.done('peppers') && !c.done('boiling') && !c.active('boiling')) return 'boilWhy';
      if (c.active('boiling') && boilingToday() && c.quest('boiling') >= 12) return 'boilWait';
      if (c.active('boiling')) return 'boilHub';
      return 'hub';
    };
    T.nodes.gotPeppers.text = 'Red. Yellow. And… yes. It is looking at me. Good. Here, take this — my mother\'s wooden spoon. It has stirred more zacuscă than you have seen in your life. And now: the Boiling.';
    T.nodes.gotPeppers.action = (c) => { c.take('pepperRed'); c.take('pepperYellow'); c.take('pepperSuspicious'); c.complete('peppers'); if (!c.active('boiling') && !c.done('boiling')) c.startQuest('boiling'); };
    T.nodes.gotPeppers.next = 'boilWhy';
    T.nodes.boilStart = { redirect: () => 'boilWhy', text: '' };
    T.nodes.hub.text = (c) => (c.flag('boilingWinner') === 'player'
      ? ['The Golden Cauldron is on my sideboard. I dust it twice a day: once for me, once for my mother.', 'You again. Good. Hold this hoe. No. Give it back. You are holding it like a mayor.']
      : c.flag('boilingWinner') === 'rodica'
        ? ['Eighty. Eighty Cauldrons. (She hoes the row as if it owed her money.)', 'Next year. Next year I boil with a jury of goats, if I have to.']
        : ['The jars are filled. For now.', 'You again. Good. Hold this hoe. No. Give it back. You are holding it wrong.']);
    const extra = [
      { text: 'Can I buy vegetables from your garden?', cond: (c) => c.done('peppers'), action: (c) => c.shop('floarea') },
      { text: 'Can I cook on your summer stove?', cond: (c) => c.done('peppers'), next: 'stove' },
      { text: 'Teach me to make zacuscă.', cond: (c) => c.done('peppers') && !c.active('gatit') && !c.done('gatit'), next: 'teach' },
    ];
    T.nodes.hub.options.unshift(...extra);
    Object.assign(T.nodes, {
      boilWhy: {
        text: '(She looks towards the square, and her face closes like a jar.) Seventy-nine years the Pătlăgeni have won the Golden Cauldron. Seventy-nine. With tomatoes in their zacuscă, and a jury that eats at the Mayor\'s table. And every year, the night before, something happens to my cauldron. It burns. A jar breaks. A tomato falls into it from nowhere. This year I do not boil for them.',
        noEscape: true,
        options: [{ text: 'Then what?', next: 'boilFair' }],
      },
      boilFair: {
        text: 'Three things, and then I set the date. A jury that is not the Mayor\'s household: before 1947 there was another Statute — Borcănescu\'s — and something happened to it, and to him; the Primărie keeps everything, in its Archive. Whoever sends the tomatoes, stopped: they come from somewhere, at night. And somebody on the ballot against the Mayor, because the Boiling decides the election, and I will not win the Cauldron for a village that can only vote for Pătlăgeanu. (She turns back to her rows.) And learn to make zacuscă. You will need it.',
        action: (c) => {
          if (!c.active('borcanescu') && !c.done('borcanescu')) c.startQuest('borcanescu');
          if (!c.active('gatit') && !c.done('gatit')) c.startQuest('gatit');
          c.set('floareaTold');
        },
        next: 'boilHub',
      },
      boilHub: {
        hub: true,
        text: (c) => {
          const R = boilingReady();
          if (F().boilingDay && c.quest('boiling') >= 12) return `The Great Boiling: ${when(F().boilingDay)}, after sunset, in the square. Go and wash. Then come and stir.`;
          if (R.statut && R.iuga && R.pnm) return '(She has her gloves off.) Well? Everything is ready but the date. Say the word.';
          return ['(Hoeing.) Well? Is it fair yet?', 'Seventy-nine Cauldrons. Not eighty. Not while I live.', 'The peppers are waiting. I am waiting. The Pătlăgeni are not waiting; they never wait.'];
        },
        options: [
          { text: 'Here is the Statute of 1931, stamped by the Primărie.', cond: (c) => c.has('statut1931Stamped'), next: 'statute' },
          { text: 'The tomatoes come from a plateau behind the mountain. From an old woman called Mădălina Iuga.', cond: (c) => !!c.flag('metIuga') && !c.flag('floareaKnowsIuga') && !c.flag('iugaDefeated'), next: 'iuga' },
          { text: 'How do I beat her? Mădălina Iuga.', cond: (c) => !!c.flag('floareaKnowsIuga') && !c.flag('iugaDefeated') && c.side() !== 'plm' && !c.G.quests.isFailed('batalia'), next: 'beat' },
          { text: 'Set the date of the Boiling.', cond: (c) => !F().boilingDay, next: 'setDate' },
          { text: 'Who sits on the jury of 1931?', cond: (c) => !!c.flag('statut1931'), next: 'jury' },
          { text: 'What do you still need, before you set the date?', cond: (c) => !F().boilingDay, next: 'needs' },
          { text: 'Can I buy vegetables from your garden?', action: (c) => c.shop('floarea') },
          { text: 'Can I cook on your summer stove?', next: 'stove' },
          { text: 'Teach me to make zacuscă.', cond: (c) => !c.active('gatit') && !c.done('gatit'), next: 'teach' },
          { text: 'What is the correct recipe for zacuscă?', next: 'recipe' },
          { text: 'Do beans belong in zacuscă?', next: 'beans' },
        ],
      },
      needs: {
        text: (c) => {
          const R = boilingReady(), out = [];
          out.push(R.statut ? 'The jury of the guilds: yes, by the Statute of 1931.' : F().statutBurned ? 'A fair jury: the Statute burned in the Mayor\'s stove, they say. In this valley burned paper has a way of turning up again. Ask the people who keep things: Dr. Ceapă keeps everything.' : 'A fair jury: the old Statute, before 1947. Look in the Archive of the Primărie.');
          out.push(R.iuga ? 'The tomatoes: stopped.' : 'Whoever sends the tomatoes: stopped. They come at night, from the west.');
          if (c.side() === 'bon') out.push(R.pnm ? 'The hermit\'s receipt: printed to the end. My mother kept one like it in the icon corner.' : 'The hermit\'s receipt, printed to the end: if it says the three peppers meet in the great pot, they meet. Not before.');
          else out.push(R.pnm ? 'A candidate against the Mayor: registered.' : 'Somebody on the ballot against the Mayor: Claudiu V. Todor wants to stand, and cannot find five people to sign for him.');
          return out.join(' ') + (R.statut && R.iuga && R.pnm ? ' …So: nothing. Say the word.' : '');
        },
        next: 'boilHub',
      },
      setDate: {
        redirect: (c) => {
          if (c.side() === 'plm') return 'datePlm';
          const R = boilingReady();
          return R.statut && R.iuga && R.pnm ? 'dateOk' : 'dateNo';
        },
        text: '',
      },
      datePlm: { text: '(She sniffs.) You smell of bulion. By the Statute of 1947 the Mayor sets the date, and you know it, and you know who tells him. Go and ask your friends.', next: 'boilHub' },
      dateNo: {
        text: (c) => {
          const R = boilingReady(), miss = [];
          if (!R.statut) miss.push('a jury that does not eat at the Mayor\'s table');
          if (!R.iuga) miss.push('the tomatoes stopped');
          if (!R.pnm) miss.push(c.side() === 'bon' ? 'the hermit\'s receipt, printed to its last part' : 'somebody on the ballot against the Mayor');
          return `No. Not yet. ${miss.length > 1 ? miss.slice(0, -1).join(', ') + ' and ' + miss[miss.length - 1] : miss[0]}. Then I set the date. I have waited seventy-nine years; I can wait a week. You cannot, I know. That is your problem.`;
        },
        next: 'boilHub',
      },
      dateOk: {
        text: (c) => `(She takes off her gloves. She has never taken off her gloves in front of you.) Then it is decided. The Great Boiling: ${c.hour < 16 ? 'tonight' : 'tomorrow night'}, after sunset, in the square. I will tell the village; the village will tell the Mayor; the Mayor will pretend he decided it. Come with your hands clean and your jars ready. Elders do not like to wait.`,
        action: (c) => c.event('story:setBoiling', { by: 'floarea' }),
        next: 'boilHub',
      },
      statute: {
        text: '(She reads it standing up, in the garden, then again sitting down, on the bench she never sits on.) Article three. «The elders of the guilds. Never the mayor. Never his family.» (She folds it like a flag.) This is the law again: it has the stamp. Seven elders — the parish, the monastery, the pot-makers, the beans, the mushrooms, the onion, and the craftsmen — and each one votes the way his people feel about you, or for the better jar. Make friends, Domnule. Many friends. And make good jars.',
        action: (c) => {
          c.take('statut1931Stamped');
          c.set('statut1931');
          c.rep('floarea', 10);
          if (c.active('borcanescu')) c.complete('borcanescu');
          c.event('story:statuteInForce', {});
        },
        next: 'boilHub',
      },
      iuga: {
        text: 'Iuga. (She sits down on the bench.) Mădălina Iuga. My mother used to say that name at night to make us sleep, the way you say «wolf». She is alive? She would be… a hundred and five. Of course she is alive. Evil keeps, like zacuscă. (She stands up.) You do not hit a woman of a hundred and five with a shovel. You throw jars at her. Your own, homemade. It is the only thing that ever frightened her: a zacuscă without one tomato in it, made by somebody who means it.',
        action: (c) => {
          c.set('floareaKnowsIuga');
          if (c.side() !== 'plm' && !c.active('batalia') && !c.done('batalia')) c.startQuest('batalia');
          if (!c.active('gatit') && !c.done('gatit')) c.startQuest('gatit');
        },
        next: 'boilHub',
      },
      beat: {
        text: 'Jars. Six, at least, of your own. Garlic she cannot abide; beans knock her back; mushrooms keep working after; the hot ones burn; a blessed jar — Father Borcan blesses for nothing — hits like a sermon; and Mama Tudora\'s, if you ever find out what that was, hits hardest of all. Never a tomato: she eats them. And her tomatoes will come at you first; the old woman never fights alone. Neither should you.',
        next: 'boilHub',
      },
      jury: { text: 'Părintele Haralambie for the parish, Father Borcan for the monastery, Meșterul Aurel for the pot-makers, Teofil Fasolescu for the beans, Nea Hribu for the mushrooms, Dr. Ceapă for the onion, and Mărsia for the craftsmen. Each votes the way his people feel about you; and those who feel nothing, taste. If no jar gets four, by Article 7 we boil again the next night. (She says «journal» the way other people say «underwear»:) Look in your journal, on the Factions page.', next: 'boilHub' },
      teach: {
        text: 'Every fool in this valley has an opinion about zacuscă. Have a jar instead. A batch: two eggplants, two peppers — red or yellow, never green, green is for people in a hurry — an onion, a bottle of oil, and two empty jars. Tanti Leni sells all of it; I sell from my garden to people I trust, which is you, today. Cook it at my summer stove at the edge of the garden, or at the Ceaunari\'s fire. Stir. Do not let it catch.',
        action: (c) => { if (!c.active('gatit') && !c.done('gatit')) c.startQuest('gatit'); },
        next: (c) => (c.active('boiling') ? 'boilHub' : 'hub'),
      },
      stove: { text: 'At the edge of the garden, by the fence: the summer stove. You may use it; you brought the peppers. Bring your own vegetables, your own oil, your own jars, and do not touch my spoons. (She looks at the spoon in your bag.) That one you may touch.', next: (c) => (c.active('boiling') ? 'boilHub' : 'hub') },
    });
    // the day of the Boiling
    T.nodes.boilWait.text = (c) => (c.hour >= 18.5 || c.hour < 2.5 ? 'Why are you here? The square! Go to the square! The cauldron is waiting, and so are seven elders!' : 'Tonight. After sunset. In the square. Not before. The peppers know what time it is, and so should you.');
  }

  // ================================================================ TANTI LENI: the Șapca
  add(D, 'leni', {
    front: [
      { text: 'The Șapca\'s crates say «Iuga — Platou — 1921». They come at night.', cond: (c) => c.quest('sapca') === 20, next: 'sapcaDone' },
      { text: 'The Mayor sends me. For the «taxa pe mixt».', cond: (c) => c.active('colectare') && !c.flag('colectat'), next: 'tax' },
    ],
    options: [
      { text: 'How is business?', cond: (c) => !c.active('sapca') && !c.done('sapca'), next: 'biz' },
    ],
    nodes: {
      biz: {
        text: 'Business? (She looks round the empty shop.) Since the Mayor\'s franchise opened on the new road — the Șapca, east of the bank, with a cap on the roof — nobody buys anything here but cigarettes by the piece and opinions. They sell tomatoes, in autumn, cheap, a mountain of them, and no lorry ever comes to the Șapca. I have watched. Where do they come from? Find out, and you will have a friend in the Magazin Mixt. That is worth more than it sounds.',
        action: (c) => c.startQuest('sapca'),
        next: 'hub',
      },
      sapcaDone: {
        text: 'Iuga? (She puts the bread down.) My grandmother said that name to make us go to sleep. Not in a good way. A plateau… behind the mountain? There is nothing behind the mountain. (She thinks.) There is the old tunnel, behind the monastery. My grandfather said it was bricked up in \'47. Bricks come out, Domnule. Bricks always come out.',
        action: (c) => c.complete('sapca'),
        next: 'hub',
      },
      tax: {
        text: '(She looks at you for a long time.) Three hundred thousand. For «mixt». The Mayor\'s mother bought her bread here for forty years, on credit, and the sign said «tomorrow» every day. (She opens the till. There is not much in it.)',
        options: [
          { text: 'Pay it, Tanti Leni. (Take the money for the Mayor.)', action: (c) => { c.set('colectat'); c.rep('leni', -20); tillTake('leni', 300000); c.give('plicMixt'); c.notify('Tanti Leni counts out three hundred thousand in small notes, one at a time, looking at you after each one, and puts them in an envelope.'); }, next: 'taxPaid' },
          { text: 'Keep your money. I could not find you.', action: (c) => { c.failQuest('colectare', 'You did not collect. The Mayor will send somebody else. He always has somebody else.'); c.rep('leni', 10); }, next: 'taxNo' },
        ],
      },
      taxPaid: { text: '(The till closes with a small bell.) Tell him the sign still says «tomorrow». Tell him I said so.', next: 'hub' },
      taxNo: { text: '(She closes the till, and then she puts a covrig in your hand, which she has never done.) Tomorrow, the sign says. For you, today.', next: 'hub' },
    },
  });

  // ================================================================ DOAMNA MIRELA: the Archive key, for a hot dog
  add(D, 'mirela', {
    front: [
      { text: 'I need to get into the Archive.', cond: (c) => !c.has('archiveKey') && (c.active('borcanescu') || c.active('mesteri') || c.active('ceaun') || (c.active('fence') && c.quest('fence') < 40)), next: 'arch' },
    ],
    nodes: {
      arch: {
        text: 'The key of the Archive is with the Mayor. I have a copy, between the stamp and the receipts. I do not give copies: copies are the only power a secretary has. (She sniffs the air.) …Is that Tinel\'s hot dog? With muștar cu bulion?',
        options: [
          { text: 'Here. With muștar cu bulion.', cond: (c) => c.has('hotdogMustar'), action: (c) => { c.take('hotdogMustar'); c.give('archiveKey'); c.set('archiveKeyFrom', 'mirela'); }, next: 'archYes' },
          { text: 'With ketchup.', cond: (c) => c.has('hotdogKetchup') && !c.has('hotdogMustar'), next: 'archKetchup' },
          { text: 'I will be back.', next: 'hub' },
        ],
      },
      archYes: { text: '(She eats it in four bites, without taking her eyes off the window.) The key. If the Mayor asks, you found it in a hot dog. It happens. It is Borcanu.', next: 'hub' },
      archKetchup: { text: 'Ketchup is for tourists. Muștar cu bulion, from Tinel, by the Șapca. I am on break; I can wait.', next: 'hub' },
    },
  });

  // ================================================================ PRIMARUL: the tunnel fund, the errands of the PLM, the envoy
  add(D, 'primar', {
    front: [
      { text: 'When will the tunnel be emptied?', cond: (c) => !c.flag('mayorTunnel') && !c.done('acasa') && !c.flag('electionCounted'), next: 'mtun1' },
      { text: 'Here is Tanti Leni\'s tax.', cond: (c) => c.quest('colectare') === 20, next: 'mcolDone' },
      { text: 'The roll is up to date: ten new voters.', cond: (c) => c.quest('lista') === 20, next: 'mlistaDone' },
      { text: 'The Ceaunari have a contract for their meadow. From 1952.', cond: (c) => c.quest('ceaun') === 20 && c.has('contract1952'), next: 'mceaun' },
      { text: 'Somebody has found the old Statute of the Great Boiling.', cond: (c) => (c.has('statut1931Stamped') || c.has('statut1931')) && !c.flag('statut1931') && !c.flag('statutBurned'), next: 'mstat' },
      { text: 'I have the Hrisov of 1612. The plateau belongs to the monks.', cond: (c) => c.has('hrisov') && !c.flag('hrisovSold'), next: 'mhrisov' },
      { text: 'I am ready to serve the commune. Wherever you need me.', cond: (c) => c.side() === 'plm' && !!c.flag('plmWon') && !c.active('trimis') && !c.done('trimis'), next: 'mtrimis' },
      { text: 'About the envelope for the Prefect…', cond: (c) => c.active('trimis'), next: 'mtrimisWait' },
    ],
    options: [
      { text: 'Do you have any work for me? The kind that pays.', cond: (c) => c.side() !== 'pnm' && (c.corrupt() >= 10 || c.done('livrare') || c.side() === 'plm') && !c.active('colectare') && !c.done('colectare') && !c.G.quests.isFailed('colectare'), next: 'mcol1' },
      { text: 'Any more work for a man of initiative?', cond: (c) => c.side() !== 'pnm' && (c.done('colectare') || c.G.quests.isFailed('colectare')) && !c.active('lista') && !c.done('lista'), next: 'mlista' },
      { text: 'When is the Great Boiling this year?', cond: (c) => c.side() === 'plm' && !F().boilingDay && !c.done('boiling'), next: 'mboil' },
      // (while the box can still be had: the PLM's door closes at eight on the eve, and the swap is before eight)
      { text: 'The election. What can I do?', cond: (c) => c.side() === 'plm' && !!F().electionDay && (day() < F().electionDay - 1 || (day() === F().electionDay - 1 && (c.G.clock?.hours ?? 12) < 20)) && !c.active('urna') && !c.done('urna'), next: 'murna' },
      { text: 'Where did the fund for the tunnel go?', cond: (c) => !!c.flag('mayorTunnel'), next: 'mfund' },
      { text: 'Who is Mădălina Iuga?', cond: (c) => !!c.flag('metIuga'), next: 'miuga' },
    ],
    nodes: {
      mtun1: {
        text: 'Emptied? (He looks at a calendar from 2016.) After the Boiling. And after the elections. These things take a fund, and the fund for the tunnel is… allocated.',
        options: [{ text: 'Allocated to what?', next: 'mtun2' }],
      },
      mtun2: {
        text: 'To asphalt. Future asphalt. You cannot see it yet; that is how you know it is future. (He leans across the desk.) There are two ways out of Borcanu for a man from the city, young man. Win — nobody has won anything here against my family since 1947. Or be useful. Being useful is a career. My car goes to the county twice a year, and for my car, the tunnel is always empty.',
        action: (c) => { c.set('mayorTunnel'); if (!c.active('acasa') && !c.done('acasa')) c.startQuest('acasa'); },
        next: 'hub',
      },
      mfund: { text: 'The fund is a living thing. It moves. Last year it moved into a road; this year, into a franchise; next year, God willing, into a tunnel. Do not write that down. (He watches you not write it down.)', action: (c) => c.set('mayorFundHint'), next: 'hub' },
      miuga: { text: '(He drops his pen, and does not pick it up.) Who? …A great-aunt. Of somebody. We do not speak of her in the Primărie. She speaks of us. (He picks up the pen.) Next question.', next: 'hub' },
      mcol1: {
        text: 'Work? For a man of initiative, always. The Primărie has discovered a tax: the «taxa pe mixt», for shops that sell more than one kind of thing. Tanti Leni owes three hundred thousand. Collect it. Today. I cannot go myself: she knew my mother.',
        action: (c) => c.startQuest('colectare'),
        next: 'hub',
      },
      mcolDone: { text: 'Three hundred thousand. (He counts it twice, the second time with love.) A third is yours, for the trouble. The other two thirds belong to the commune, which is me, administratively.', action: (c) => { if (c.has('plicMixt')) c.take('plicMixt'); c.complete('colectare'); }, next: 'hub' },
      mlista: {
        text: 'The electoral roll needs updating. People die; it happens; it is no reason to stop voting. Take the roll. Go to the cemetery at night, and copy the names off the ten newest graves into it. Good people. They always voted for us; why should a small thing like that change their habits?',
        action: (c) => { if (!c.has('listaElectorala')) c.give('listaElectorala'); c.startQuest('lista'); },
        next: 'hub',
      },
      mlistaDone: { text: 'Ten new voters! Born before the war, died before the election, and still civic. (He takes the roll back and puts it in the drawer where he keeps the important things and the sandwiches.) From the fund for civic participation.', action: (c) => { c.take('listaElectorala'); c.complete('lista'); }, next: 'hub' },
      mceaun: {
        text: '(He reads the contract with his lips.) «As long as the cauldron holds.» …It holds?',
        options: [
          { text: 'It holds. Withdraw the eviction.', action: (c) => { c.setStage('ceaun', 30); c.rep('primar', -5); }, next: 'mceaunYes' },
          { text: 'What contract? (Give it to him, and hold out your hand.)', action: (c) => { c.take('contract1952'); c.addMoney(50000); c.corrupt(10); c.fac('ceaunari', -40); c.set('ceaunEvictionStands'); c.failQuest('ceaun', 'Contract nr. 4 / 1952 went into the Mayor\'s stove. The eviction stands. The Ceaunari do not know who; they will.'); }, next: 'mceaunNo' },
        ],
      },
      mceaunYes: { text: '(In a voice like a tyre going down.) The eviction is withdrawn. Administratively it never existed. Tell them the Primărie loves its craftsmen. Tell them from a distance.', next: 'hub' },
      mceaunNo: { text: '(The contract goes into the stove, page by page.) What contract? I see no contract. (He puts fifty thousand on the desk, exactly where the contract was.) Nor do you.', next: 'hub' },
      mstat: {
        text: '(He goes pale, then red, then the colour of bulion.) A statute? Of 1931? That is… a historical document. It belongs in a museum. I have a museum. (He nods at the stove.) It is warm.',
        options: [
          { text: 'Burn it, then. For a price.', action: (c) => { const st = c.has('statut1931Stamped') ? 'statut1931Stamped' : 'statut1931'; c.take(st); c.addMoney(100000); c.corrupt(10); c.set('statutBurned'); if (c.active('borcanescu')) c.complete('borcanescu', { reward: { lines: ['The Statute of 1931 burns in the Mayor\'s stove', '+100,000 LEI VECHI'] } }); }, next: 'mstatBurn' },
          { text: 'It belongs to Doamna Floarea.', next: 'mstatNo' },
        ],
      },
      mstatBurn: { text: '(Page by page, he warms his hands on it.) Article three: lovely paper. Article seven: very dry. There. History. (A hundred thousand on the desk.) For the museum.', next: 'hub' },
      mstatNo: { text: 'Then go. Before I remember that I have a stove and two hands.', next: 'hub' },
      mhrisov: {
        text: '(He gets up, closes the door, sits down again.) The plateau, to the monks? Two hundred thousand, and you never saw it, and I never saw you, and the monks never saw anything, which is their natural state.',
        options: [
          { text: 'Sold.', action: (c) => { c.take('hrisov'); c.addMoney(200000); c.corrupt(10); c.set('hrisovSold'); c.fac('manastire', -15); if (c.active('hrisov')) c.failQuest('hrisov', 'The Hrisov of 1612 went into the Mayor\'s stove. The Order will never know what it lost; it will feel it.'); }, next: 'mhrisovYes' },
          { text: 'No.', next: 'hub' },
        ],
      },
      mhrisovYes: { text: '(The red seal of Radu Mihnea melts in the stove with a small, princely hiss.) Four hundred years. It burned in a minute. Paper is very honest, in the end.', next: 'hub' },
      mboil: { text: 'When I say. By the Statute of 1947 the Mayor sets the date. (He looks at the ceiling.) When Floarea\'s peppers are… ready. Rodica will tell you what that means.', next: 'hub' },
      murna: {
        text: 'Election day, before eight, the polling station in the corridor. There is a ballot box in our headquarters on Ulița Prunilor that is already full of the right opinions. Take it, and put it where the empty one is. Bulă will be looking at the ceiling. He is very good at ceilings.',
        action: (c) => c.startQuest('urna'),
        next: 'hub',
      },
      // (a redirect node runs no action: the action belongs to the node it sends you to)
      mtrimis: { redirect: (c) => (c.corrupt() >= 100 || (c.succeeded('juramant') && c.succeeded('fierbere') && c.succeeded('urna')) ? 'mtrimisYes' : 'mtrimisNot'), text: '' },
      mtrimisYes: {
        text: '(He closes the door, and the window, and for a moment his eyes.) The Prefect, in Cucuieții din Deal, expects a man. My man. An envelope, a jar, and a face he can trust with both. They have emptied the tunnel for my car. Go. And when they ask you in Cucuieții what Borcanu de Jos is like — say «quiet».',
        action: (c) => { c.give('plicPrefect'); c.give('borcanPrefect'); c.startQuest('trimis'); },
        next: 'hub',
      },
      mtrimisNot: { text: (c) => `Serve? (He looks at you over his glasses.) You are useful, young man, I do not deny it. ${c.corrupt()} useful. But the Prefect is a man who wants a hundred. Do something for the family. Rodica always has something. Bulă always has something. I always have something.`, next: 'hub' },
      mtrimisWait: { text: 'The car is at the door of the Primărie, with the engine running and the driver asleep. Envelope, jar, Prefect. Do not open either. Do not come back.', next: 'hub' },
    },
  });
  // Form 14b: the fund that cannot be named has a name
  D.primar.nodes.f14done = {
    text: 'Stamped AND signed. The circle is closed. The tree can be cut — not yet: it needs Form 14c. But in principle. Here: the gratitude of the administration, and a hundred and fifty thousand from a fund I cannot name.',
    options: [
      { text: 'Which fund?', next: 'f14fund' },
      { text: 'Thank you.', action: (c) => { c.take('form14bDone'); c.complete('bureau'); }, next: 'hub' },
    ],
  };
  D.primar.nodes.f14fund = {
    text: '(He lowers his voice.) The fund for the tunnel. It is the only fund we have, and it is very flexible. Take it. The tunnel will not notice. It has not noticed anything since 2016.',
    action: (c) => c.set('mayorFundHint'),
    options: [
      { text: 'Then I will take it.', action: (c) => { c.take('form14bDone'); c.complete('bureau', { reward: { money: 150000, skills: { bureaucracy: 5 }, achievement: 'bureau', corruption: 5, lines: ['+150,000 LEI VECHI, from the fund for the tunnel', 'Skill increased: Bureaucracy'] } }); }, next: 'hub' },
      { text: 'Keep it. Empty the tunnel with it.', action: (c) => { c.take('form14bDone'); c.set('tunnelFundRefused'); c.complete('bureau', { reward: { skills: { bureaucracy: 5 }, achievement: 'bureau', lines: ['You refused the money of the tunnel', 'The Mayor will remember it. So will the village.'] } }); }, next: 'f14refused' },
    ],
  };
  D.primar.nodes.f14refused = { text: '(He stares at the money, then at you, as if one of you had insulted the other.) Empty the tunnel. With a hundred and fifty thousand. (He laughs, without joy.) Young man, a tunnel costs a fund. This is a tip.', next: 'hub' };

  // ================================================================ DR. CEAPĂ: the Brotherhood, and the ritual in the temple
  add(D, 'ceapa', {
    front: [
      { text: 'What is the Brotherhood of the Onion?', cond: (c) => !c.flag('cepariInvited') && !c.active('cepari') && !c.done('cepari') && (c.flag('sawTunnelGate') || c.flag('sawTrapdoor') || c.active('rosii') || c.done('antena') || c.flag('tunnelHint') || (c.flag('statutBurned') && !c.flag('statut1931'))), next: 'bro' },
      // the Statute burned in the Mayor's stove: the Brotherhood's copy, with his leave (world/onionTemple.js)
      { text: 'The Mayor burned the Statute of 1931. They say the Brotherhood keeps copies.', cond: (c) => c.npc.cell?.id !== 'onion_temple' && !!c.flag('statutBurned') && !c.flag('statut1931') && !c.flag('tookStatuteCopy') && !c.has('statut1931') && !c.has('statut1931Stamped') && !c.flag('templeOpen') && (c.flag('cepariInvited') || c.active('cepari') || c.done('cepari')), next: 'statLeave' },
    ],
    start: (c, old) => (c.npc.cell?.id === 'onion_temple' ? (c.flag('cepariInitiated') ? 'templeHub' : 'ritual0') : old()),
    nodes: {
      statLeave: {
        text: (c) => (c.flag('cepariInitiated')
          ? '(He smiles, for the first time in eleven layers.) Brother. Burned? Look in the niche, behind the Great Onion. We have had a copy since 1931. Stamped then, it needs stamping now.'
          : '(He takes off his glasses and cleans them with the end of his tie, slowly.) Burned. Of course burned: Pătlăgeanu has the warmest office in the county. (He puts the glasses back on.) Under my rug there is a trapdoor, and under the trapdoor a ladder. Behind the Great Onion there is a niche, and in the niche a folded paper. You may take the paper. Only the paper. The Onion will be watching, and so will I. Stamped then, it needs stamping now.'),
        action: (c) => { if (!c.flag('cepariInitiated')) c.set('templeOpen'); },
        next: 'hub',
      },
      bro: {
        text: '(He goes very still, like a man at a delicate layer.) Who told you that word? …No. Do not tell me. (He looks at you through the onion.) Thursday. Midnight. Come alone. Bring the Ceremonial Onion. The rug will know you.',
        action: (c) => { c.set('cepariInvited'); if (!c.active('cepari') && !c.done('cepari')) c.startQuest('cepari'); if (c.done('peppers')) c.set('allow_ceapa'); },
        next: 'hub',
      },
      ritual0: {
        text: (c) => (c.has('onionCeremonial')
          ? '(The Great Peeler raises a small knife, and an onion, and the candles lean towards him.) Who comes down the ladder on the night of the Onion?'
          : '(He lowers the knife.) Without the Ceremonial Onion? Go up the ladder, and come back next Thursday with it. It is on my table. The Onion waits; it is the only thing it does.'),
        options: (c) => (c.has('onionCeremonial')
          ? [{ text: 'One who seeks the centre.', action: (c2) => c2.set('ritRight', 1), next: 'ritual1' }, { text: 'The man from the city.', action: (c2) => c2.set('ritRight', 0), next: 'ritual1' }]
          : [{ text: '(Go back up the ladder.)', end: true }]),
      },
      ritual1: {
        text: '(The others murmur. Baba Veta says «Hm».) Answer the Onion. What is at the centre of the onion?',
        options: [
          { text: 'More onion.', action: (c) => c.inc('ritRight'), next: 'ritual2' },
          { text: 'Nothing.', next: 'ritual2' },
          { text: 'Tears.', next: 'ritual2' },
        ],
      },
      ritual2: {
        text: 'Why does the onion make us cry?',
        options: [
          { text: 'Because it is honest, and we are not.', action: (c) => c.inc('ritRight'), next: 'ritual3' },
          { text: 'Because of the sulphur.', next: 'ritual3' },
          { text: 'It does not make me cry.', next: 'ritual3' },
        ],
      },
      ritual3: {
        text: 'How many layers has the Great Onion?',
        options: [
          { text: 'Eleven. One more than is safe.', action: (c) => c.inc('ritRight'), next: 'ritual4' },
          { text: 'Seven, like the guilds.', next: 'ritual4' },
          { text: 'As many as it needs.', next: 'ritual4' },
        ],
      },
      ritual4: {
        text: (c) => `${(c.flag('ritRight') || 0) >= 3 ? '(A long silence. Moș Pantelimon wipes his eyes and says it is the onion.) Correct. All of it.' : (c.flag('ritRight') || 0) >= 2 ? '(Nea Gică nods slowly.) Near enough. The Onion is patient with beginners.' : '(Nea Gică coughs. Baba Veta sighs.) The Onion forgives. The Onion has eleven layers of forgiving.'} Now: lay the Ceremonial Onion before the Great Onion. And eat the raw one. Whole. Without bread. Without water. Without complaint.`,
        options: [
          { text: '(Lay down the Ceremonial Onion, and eat a raw onion.)', cond: (c) => c.has('onion'), action: (c) => { c.take('onionCeremonial'); c.take('onion'); }, next: 'ritual5' },
          { text: '(You have no raw onion.)', cond: (c) => !c.has('onion'), next: 'ritualVeta' },
        ],
      },
      ritualVeta: {
        text: '(Baba Veta puts an onion in your hand, without looking.) Here. I always bring a spare. Somebody always forgets. Eat.',
        action: (c) => c.give('onion'),
        options: [{ text: '(Lay down the Ceremonial Onion, and eat the onion.)', action: (c) => { c.take('onionCeremonial'); c.take('onion'); }, next: 'ritual5' }],
      },
      ritual5: {
        text: '(It is the longest minute of your life. Your eyes stream. Nobody laughs. When it is over, Dr. Ceapă lays the flat of the knife on your shoulder, very gently.) Rise, Brother of the Onion. You have reached no centre; nobody has. That is the point. (He gives you a key, old, heavy, black.) Borcănescu\'s. The old tunnel, behind the monastery. He gave it to the Brotherhood the night before they took him, in 1947. «For when somebody comes who can use it.»',
        action: (c) => { c.fac('cepari', 5 * (c.flag('ritRight') || 0)); c.complete('cepari'); c.G.player.drunk = Math.min(1.2, (c.G.player.drunk || 0) + 0.2); },
        next: 'templeHub',
      },
      templeHub: {
        hub: true,
        text: ['Brother. The Onion sees you.', '(By candlelight, Dr. Ceapă looks a hundred years older and somehow happier.) Brother.'],
        options: [
          { text: 'What does the Brotherhood do?', next: 'tWhat' },
          { text: 'Why Thursday?', next: 'tThu' },
          { text: 'Borcănescu was one of you?', next: 'tBorc' },
          { text: 'The Statute of 1931 was burned.', cond: (c) => !!c.flag('statutBurned') && !c.flag('statut1931'), next: 'tStatute' },
        ],
      },
      tWhat: { text: 'We keep things. The onion keeps layers; we keep papers. A copy of everything the Primărie ever burned, folded small, in the niche behind the Great Onion. In 1947 the Primărie burned a great deal.', next: 'templeHub' },
      tThu: { text: 'Because on Thursdays the Primărie closes at noon, the priest goes to Cucuieții for the bishop, and Bulă sleeps from eight. On Thursday nights this valley belongs to nobody. So it belongs to us.', next: 'templeHub' },
      tBorc: { text: 'Ion Borcănescu, Great Peeler from 1926 to 1947. He wrote the Statute of 1931 at this table. He knew they would come for him; he gave us his key and hid the Statute in his own denunciation file, where she would never look. She never looked. Nobody looks in their own file.', next: 'templeHub' },
      tStatute: { text: '(He smiles, for the first time in eleven layers.) Burned? Brother. Look in the niche. We have had a copy of the Statute since 1931. Stamped then, it needs stamping now. Paper is patient; so are we.', next: 'templeHub' },
      bye: { text: 'Do not cry on your way out. Or do. It is allowed here.', end: true },
    },
  });
  // the other brothers, in the temple
  for (const id of ['gica', 'pantelimon', 'veta']) {
    add(D, id, {
      start: (c, old) => (c.npc.cell?.id === 'onion_temple' ? 'temple' : old()),
      nodes: { temple: { text: (c) => (c.flag('cepariInitiated') ? ['(In a whisper.) Brother. Not here. Up there we do not know each other. Up there, I have theories.', '(A candle in both hands.) The Onion sees you, brother.'] : ['Shh. The Great Peeler speaks.', '(Without turning round.) Shh.']), end: true } },
    });
  }

  // ================================================================ FATHER BORCAN: the hrisov, the blessing of your own jars, the penitent
  add(D, 'borcan', {
    front: [
      { text: 'Here is the Hrisov of 1612.', cond: (c) => c.has('hrisov') && c.active('hrisov'), next: 'hrisDone' },
    ],
    options: [
      { text: 'Does the Order own anything besides the Recipe?', cond: (c) => (c.done('recipe') || fac('manastire') >= 10) && !c.active('hrisov') && !c.done('hrisov') && !c.G.quests.isFailed('hrisov'), next: 'hris' },
      { text: 'Will you bless the zacuscă I made myself?', cond: (c) => c.has('zacuscaCasa') && c.flag('blessHomeDay') !== day(), next: 'blessHome' },
      { text: 'Mădălina Iuga is here, at the monastery?', cond: (c) => !!c.flag('iugaDefeated'), next: 'penitent' },
    ],
    nodes: {
      hris: {
        text: 'Own? Monks own nothing. (He looks out of the window, westwards.) Except, on paper, a meadow: the high meadow behind the mountain, given to the Order by Radu Mihnea in 1612, with its spring. The hrisov — the charter — was in our Archive until 1947. A young woman came to confession that year with a basket of tomatoes, and did not confess anything, and after she left, the hrisov was gone. I have prayed for her every day since. Not kindly.',
        action: (c) => c.startQuest('hrisov'),
        next: 'hub',
      },
      hrisDone: {
        text: '(He holds the red seal up to the window, and his hands shake.) Radu Voievod. The meadow, the spring, the curse of the three hundred and eighteen fathers of Nicaea. (He sits down.) The plateau is the Order\'s again. On paper. Paper is where we live. Take this — the poor box, for once, is full, and I do not know what else to do with my hands.',
        action: (c) => { c.take('hrisov'); c.complete('hrisov'); },
        next: 'hub',
      },
      blessHome: {
        text: (c) => `Your own? (He looks at the cloth lids and the bad handwriting, and something in his face softens.) Hold them up. All ${c.count('zacuscaCasa')} of them. …In the name of the harvest, the pepper and the patient lid: be blessed. A blessing is not counted in jars, child. Go. Throw them at whoever needs it.`,
        action: (c) => { const n = c.count('zacuscaCasa'); if (n > 0) { c.G.inventory.remove('zacuscaCasa', n); c.give('zacuscaCasaSfanta', n); c.set('blessHomeDay', day()); c.G.audio?.play('bless'); c.achieve('blessed'); } },
        next: 'hub',
      },
      penitent: { text: 'She peels onions in the refectory, by day. At a hundred and five, penance is the only thing left that is new. She is very good at it. I watch her hands sometimes, and I pray, and I count the knives.', next: 'hub' },
    },
  });

  // ================================================================ BROTHER PAFTENIE: the lanterns at night
  add(D, 'pafnutie', {
    front: [
      { text: 'You water the garden at night. Do you ever see lanterns?', cond: (c) => c.active('rosii') && !c.flag('paftenieLanterns'), next: 'lant' },
    ],
    nodes: {
      lant: {
        text: 'Lanterns? (He looks into the watering can.) Two. Every night but Sunday, between one and three, coming up from the village with a handcart that squeaks on one wheel, going west, behind the monastery, under the rock. There is an old gate there, with bars, and an onion carved on the stone. I do not ask. I water. A gardener who asks questions ends up in the Archive, counting jars.',
        action: (c) => c.set('paftenieLanterns'),
        next: 'hub',
      },
    },
  });

  // ================================================================ PĂRINTELE HARALAMBIE: the wine, and the zero
  add(D, 'haralambie', {
    front: [
      { text: 'Doamna Rodica sends you this crate.', cond: (c) => c.active('livrare') && c.has('ladaVin') && !c.flag('delivVin'), next: 'wine' },
      { text: 'The communion wine is tomato wine. And the register says you paid ten times its price.', cond: (c) => c.quest('vinul') === 20, next: 'vin1' },
    ],
    nodes: {
      wine: {
        text: '(He takes the crate as if it were a newborn.) Ah. The… sacramental. Put it in the sacristy, by the iconostasis. Here is the envelope for Doamna Rodica. Do not open it; it is sealed with prayer.',
        action: (c) => { c.take('ladaVin'); c.set('delivVin'); },
        next: 'hub',
      },
      vin1: {
        text: '(He closes the door of the sacristy, slowly, and then the other door, which does not exist.) Child. A zero is a small thing. It is round, like a jar lid. The roof leaks on the left side. The Metropolitan does not send money; he sends blessings, and blessings do not fix roofs. The Șapca… is generous to the parish.',
        options: [
          { text: 'Then the parish will hear about the zero. On Sunday, from the front pews.', next: 'vinExpose' },
          { text: 'Put it back. Every leu, into the Cutia Milei, and buy real wine.', next: 'vinRepent' },
          { text: 'I could forget the zero. For a consideration.', next: 'vinBlack' },
        ],
      },
      vinExpose: {
        text: '(He sits down on a crate of tomato wine.) The front pews. Maria. Veta. Ileana. (He takes off the epitrachelion and folds it.) They will not shout. They will be disappointed. That is much worse. …Tell them yourself. I will be in the taxi business.',
        action: (c) => {
          c.set('priestExposed');
          c.complete('vinul', { reward: { factions: { biserica: 25 }, achievement: 'zero', lines: ['The parish knows where its money went', 'Baba Maria takes the Părinte\'s seat on the jury of the Boiling'] } });
        },
        next: 'hub',
      },
      vinRepent: {
        text: '(A long breath.) Every leu. (He opens a drawer you had not noticed and takes out an envelope that is much too fat.) The Cutia Milei will be full on Sunday, and the grandmothers will think it is a miracle, and they will be right; it is. And wine — real wine, from grapes, from Cotnari. (He crosses himself.) Thank you, child. I think.',
        action: (c) => { c.set('priestRepented'); c.complete('vinul', { reward: { factions: { biserica: 15 }, rep: { haralambie: 10 }, lines: ['The Cutia Milei is full again', 'Communion wine: from grapes'] } }); },
        next: 'hub',
      },
      vinBlack: {
        text: '(He looks at you for a long time, the way he looks at the Mayor during sermons.) A consideration. (The fat envelope again, but only half of it.) And at the Boiling, if there is a jury of elders, I will remember who considers. God will remember too; but God is patient, and I am not.',
        action: (c) => { c.set('priestBlackmailed'); c.addMoney(100000); c.corrupt(10); c.complete('vinul', { reward: { lines: ['+100,000 LEI VECHI', 'The Părinte owes you his vote at the jury'] } }); },
        next: 'hub',
      },
    },
  });
  // Baba Veta starts it
  add(D, 'veta', {
    options: [{ text: 'Is something wrong at the church?', cond: (c) => !c.active('vinul') && !c.done('vinul'), next: 'church' }],
    nodes: {
      church: {
        text: 'The communion wine, child. It tastes of bulion. (She crosses herself twice.) And the Cutia Milei is empty every Sunday, although every grandmother in the front pews puts in five thousand. I put in five thousand. Maria puts in five thousand. Ileana puts in five thousand and takes back two for the bus. Where does it go? Somebody should look. Somebody young, with knees.',
        action: (c) => c.startQuest('vinul'),
        next: 'hub',
      },
    },
  });

  // ================================================================ NEA BEBE and GHERI: Doamna Rodica's crates
  add(D, 'bebe', {
    front: [{ text: 'Doamna Rodica sends you a crate of bulion.', cond: (c) => c.active('livrare') && c.has('ladaBulion') && !c.flag('delivBulion'), next: 'bulion' }],
    nodes: { bulion: { text: 'Bulion. For the ciorbă. (He sighs.) My grandmother made ciorbă with borș and a prayer. Now it is bulion and a receipt. Here: the envelope. Tell her the ciorbă says thank you. The ciorbă is lying.', action: (c) => { c.take('ladaBulion'); c.set('delivBulion'); }, next: 'hub' } },
  });
  add(D, 'gheri', {
    front: [{ text: 'Doamna Rodica sends you a crate of ketchup.', cond: (c) => c.active('livrare') && c.has('ladaKetchup') && !c.flag('delivKetchup'), next: 'ketchup' }],
    nodes: { ketchup: { text: '(He looks at the crate, at you, at the Șapca across the road.) Ketchup. For tourists. She sends it every month; every month I put it behind the kiosk, and every month I pay, because if I do not, Relu and Feri come for a shawarma and do not pay either. Here. (An envelope, greasy.)', action: (c) => { c.take('ladaKetchup'); c.set('delivKetchup'); }, next: 'hub' } },
  });

  // ================================================================ AGENT-ȘEF BULĂ: the crate for Vânătoru, the jar that fell
  add(D, 'bula', {
    front: [
      { text: 'The crate is in Vânătoru\'s shed, under the placards.', cond: (c) => c.quest('raport') === 20, next: 'rapDone' },
    ],
    options: [
      { text: 'Any work for a citizen of initiative?', cond: (c) => c.side() !== 'pnm' && (c.corrupt() >= 10 || c.side() === 'plm') && !c.active('raport') && !c.done('raport') && c.liga() !== 'won', next: 'rap' },
      { text: 'Who threw the jar at the Captain?', cond: (c) => !!c.flag('todorDead'), next: 'jar' },
      { text: 'Your cousin Feri…', cond: (c) => !!c.flag('feriJailed'), next: 'feri' },
    ],
    nodes: {
      rap: {
        text: '(He looks left, right, and at the sandwich.) Initiative. Good. The Liga Anti-Roșie is a danger to public order: every Saturday they shout at vegetables. I need proof. (A crate of tomatoes appears from under the desk.) Put this in Vânătoru\'s shed — behind the grey house by the bank — under the placards. On Saturday I find it. Surprise. A man who hoards tomatoes cannot lead a league against them. Logic.',
        action: (c) => { c.give('ladaRosii'); c.startQuest('raport'); },
        next: 'hub',
      },
      rapDone: { text: 'Excellent. (He writes «found» in two copies, before finding it.) From the fund for civic vigilance. And if anybody asks, you were never in Vânătoru\'s yard; you were here, with me, discussing sandwiches.', action: (c) => c.complete('raport'), next: 'hub' },
      jar: { text: 'Jars fall. In Borcanu, jars fall all the time; it is gravity. I have written «accident», in two copies. (He does not look at you.) Do not make me write a third copy. The third copy goes to the county.', next: 'hub' },
      feri: { text: 'In Cucuieții din Deal. In a cell with a window. He always wanted a window. (He eats the sandwich, slowly, without pleasure.) Relu sits on the bench alone now. He waves at the bus.', next: 'hub' },
    },
  });

  // ================================================================ DOAMNA LĂCRĂMIOARA: the debate
  add(D, 'profesoara', {
    front: [{ text: 'I am here for the debate.', cond: (c) => c.active('dezbatere') && debateNow() && !c.flag('debateDone'), next: 'deb0' }],
    start: (c, old) => (c.active('dezbatere') && debateNow() && c.npc.cell?.exterior && !c.flag('debateDone') ? 'deb0' : old()),
    nodes: {
      deb0: {
        text: '(She taps the microphone, which is not connected to anything.) Good evening, Borcanu. Three questions, two candidates, one microphone, which does not work, so speak up. Domnule Primar, you have thirty seconds. (He takes four minutes, about asphalt.) And now the challenger. Question one: the road. When will it be paved?',
        noEscape: true,
        action: (c) => c.set('debTmp', 0),
        options: [
          { text: 'Next year.', next: 'deb1a' },
          { text: 'When the fund for the tunnel stops paying for asphalt that goes to the Șapca. The accounts on the notice board, every month.', cond: (c) => !!c.flag('mayorFundHint') || !!c.flag('tunnelFundRefused'), action: (c) => debScore(c, 1), next: 'deb1b' },
          { text: 'With Form 14c, which nobody has filled in since 2016. I have read Annex 14b.', check: { skill: 'bureaucracy', min: 25 }, action: (c) => debScore(c, 1), next: 'deb1b', fail: 'deb1a' },
        ],
      },
      deb1a: { text: '(Laughter. The Mayor laughs loudest, and wipes his eyes.) Thank you. Question two — from the Liga Anti-Roșie, in capitals: THE TOMATO. In zacuscă: yes or no?', noEscape: true, options: [] },
      deb1b: { text: '(A silence, then Moș Pantelimon claps, alone, and then not alone.) Thank you. Question two — from the Liga Anti-Roșie, in capitals: THE TOMATO. In zacuscă: yes or no?', noEscape: true, options: [] },
      deb3: {
        text: '(The Liga\'s placards go up, or stay down.) Question three, from Moș Pantelimon, written on a paper bag: «What will you do for the dead?»',
        noEscape: true,
        options: [
          { text: 'Let them rest. They have voted enough.', action: (c) => { if (c.flag('mortiStopped')) debScore(c, 1); }, next: 'deb4' },
          { text: 'Pave the road to the cemetery.', next: 'deb4' },
          { text: 'Ask Baba Maria. She knows which of them still get up.', check: { skill: 'gossip', min: 30 }, action: (c) => debScore(c, 1), next: 'deb4', fail: 'deb4' },
        ],
      },
      deb4: {
        text: (c) => `${(c.flag('debTmp') || 0) >= 2 ? '(The square applauds, and somebody at the back shouts «PNM!», and is shushed, and shouts it again.)' : (c.flag('debTmp') || 0) >= 1 ? '(Polite applause, and a dog.)' : '(The Mayor applauds you, which is the worst thing that can happen.)'} Thank you both. The village has heard you. Tomorrow it will pretend it did not. Polls open at eight.`,
        action: (c) => { c.set('debateScore', Math.min(3, c.flag('debTmp') || 0)); c.set('debateDone'); c.complete('dezbatere', { reward: { lines: [`The debate: ${['a disaster', 'a draw', 'a win', 'a triumph'][Math.min(3, c.flag('debTmp') || 0)]}`] } }); },
        end: true,
      },
    },
  });
  D.profesoara.nodes.deb1a.options = D.profesoara.nodes.deb1b.options = [
    { text: 'No. Eggplant, peppers, onion, oil, and what a household adds out of conviction. Never a tomato.', action: (c) => debScore(c, 1), next: 'deb3' },
    { text: 'Beans AND mushrooms, like Mama Tudora. And no tomato.', cond: (c) => c.succeeded('unire'), action: (c) => debScore(c, 1), next: 'deb3' },
    { text: 'Yes, for the colour.', next: 'deb3' },
  ];

  // ================================================================ FERI SĂMĂDĂUL: the notebook
  add(D, 'feri', {
    front: [{ text: 'You threw the jar at the Captain.', cond: (c) => c.quest('borcanul') === 20 && !c.has('carnetFeri'), next: 'f1' }],
    nodes: {
      f1: {
        text: '(He takes off the sunglasses, cleans them on his shirt and puts them back on.) Prove it.',
        options: [
          { text: 'Lot 47, «NU SE VINDE», from the Șapca\'s storeroom. And Doamna Rodica\'s black ledger: «Todor — de rezolvat. F.»', cond: (c) => c.has('registruSapca') || read('registruSapca'), next: 'f2' },
          { text: 'Baba Maria saw you: sunglasses at six in the evening, the half past six Rodac Trac. The whole square saw.', cond: (c) => !!c.flag('mariaSawFeri'), check: { skill: 'gossip', min: 25 }, next: 'f2', fail: 'f1fail' },
          { text: 'Bank-Cor is finished, Feri. Who is going to protect you now?', cond: (c) => !!c.flag('bankBankrupt'), next: 'f2' },
          { text: 'Never mind.', next: 'hub' },
        ],
      },
      f1fail: { text: 'Baba Maria sees everything and says everything, and nobody listens to her. That is why she is still alive. (He turns a page in the notebook, slowly, so that you can see your own name on it.)', next: 'hub' },
      f2: {
        text: '(A long silence. He takes out the notebook and holds it out, without looking at it.) Take it. Page thirty-one. I said a jar, not two. One is an accident. (He looks at the road up to Borcanu de Sus.) They will put it on me; they always put it on the one who carries. Better the county than the Pătlăgeni. The county has windows.',
        action: (c) => c.give('carnetFeri'),
        next: 'hub',
      },
    },
  });

  // ================================================================ MEȘTERUL AUREL: the meadow
  add(D, 'aurel', {
    front: [{ text: 'The Mayor has withdrawn the eviction.', cond: (c) => c.quest('ceaun') === 30, next: 'evDone' }],
    options: [{ text: 'You look worried, meștere.', cond: (c) => !!c.flag('metAurel') && !c.active('ceaun') && !c.done('ceaun') && !c.G.quests.isFailed('ceaun'), next: 'ev' }],
    nodes: {
      ev: {
        text: '(He shows you a paper with the stamp of the Primărie: EVACUARE.) Worried? The Primărie wants our meadow, for the Șapca\'s new glasshouses. «Illegal occupation.» Illegal! My grandfather was paid for the Communal Cauldron in 1952 with this meadow, «as long as the cauldron holds». There was a contract. The Primărie keeps everything in its Archive; it is very good at keeping things. It is giving them back that it never learned.',
        action: (c) => c.startQuest('ceaun'),
        next: 'hub',
      },
      evDone: {
        text: '(He reads your face, then the air, then he folds the eviction into a little boat and puts it in the stream.) For you: the Neutral Ceaun. Neither bean nor mushroom nor tomato has ever been cooked in it: cast iron, from the clan\'s own pit. It holds one jar more a batch, and the zacuscă comes out better. Do not ask me how. The pot knows.',
        action: (c) => c.complete('ceaun'),
        next: 'hub',
      },
    },
  });
  D.aurel.nodes.cauldron.text = 'My grandfather, Meșterul Ilie, in 1952. Four hundred litres, one piece, cast in a pit right where Doamna Floarea grows her peppers today. Do not tell her. She would dig up the garden to check the receipt.';
  // the Dacia's wheel: the clan remembers who brought copper
  {
    const w = D.aurel.nodes.wheel?.options?.[0];
    if (w) { const a = w.action; w.action = (c) => { a(c); c.fac('ceaunari', 5); }; }
  }

  // ================================================================ CIP-CIP and MĂRSIA: the same nose
  add(D, 'cipcip', {
    front: [{ text: 'About your father, Cip-Cip. The Register of 1976.', cond: (c) => c.active('mesteri') && c.quest('mesteri') >= 20 && !c.flag('mesteriCip'), next: 'cipKnow' }],
    options: [{ text: 'Who is your father?', cond: (c) => !c.active('mesteri') && !c.done('mesteri'), next: 'dad' }],
    nodes: {
      dad: {
        text: 'My father? (He stops whistling.) Fănică Gheorghe, tractor driver, it says on the paper. He left in \'79, with the tractor. My mother, Marioara, God rest her, used to say that my real father «welded the stars». She was a poet. She worked at the cantină. (He starts whistling again, slower.)',
        action: (c) => { c.set('mesteriHint'); c.startQuest('mesteri'); },
        next: 'hub',
      },
      cipKnow: {
        text: (c) => (c.flag('mesteriMarsia')
          ? '(He reads the paper for a long time. He does not whistle.) Mărsia. The slipper. Every day at two, for… (He laughs, and it comes out wrong.) «I will come down every Sunday.» The road fell into the valley. And he came down anyway, with a slipper, because it was the only thing he knew how to bring. (He folds the paper into his shirt pocket, over his heart, and buttons it.) Next week. I will finish the houses next week. Really, this time.'
          : '(He reads the paper for a long time. He does not whistle.) Mărsia? MĂRSIA? The slipper? (He sits down on the bricks.) Does he know? …Go up and tell him. I cannot. I would whistle.'),
        action: (c) => c.set('mesteriCip'),
        next: 'hub',
      },
    },
  });
  add(D, 'marsia', {
    front: [{ text: 'Did you know a Marioara Crăciun? In 1976.', cond: (c) => c.active('mesteri') && c.has('recunoastere') && !c.flag('mesteriMarsia'), next: 'mar1' }],
    nodes: {
      mar1: {
        text: '(He puts down the torch. He lifts the mask.) Marioara. (He sits down on the gas bottle.) Where did you get this? …My declaration. «The addressee refused it.» Her mother. Her mother refused it, and Marioara married the tractor, and the boy… The boy whistles. Like me. (He looks down the road towards Borcanu de Jos.) Every day at two he waits for me. I thought he was waiting for the slipper.',
        action: (c) => c.set('mesteriMarsia'),
        options: [{ text: 'What will you do?', next: 'mar2' }],
      },
      mar2: { text: 'Take the one o\'clock down. Without the slipper. (He thinks about it.) With the slipper, but in the bag. A man needs something to hold. (He gives you a sling of steel strip and inner tube, on two chains.) And take this: I made it in \'86, for the gherkin war with Borcanu de Jos. A jar flies further out of it than out of an arm. My son does not need it. He has bricks.', action: (c) => { if (!c.flag('prastieGiven')) { c.set('prastieGiven'); c.give('prastie'); } }, next: 'hub' },
    },
  });

  // ================================================================ THE TOWERS: Mama Tudora, the sabotage, and the bats
  // (Zacusca Unirii on any road: asked about peace, the Grand ones set you on Mama Tudora's notebook;
  // the Captain's agenda is only the other way in. Not after a sabotage: they will not sit at one fire.)
  const unireOpen = (c) => !c.G.quests.state.unire && !c.done('sabotajCiuperci') && !c.done('sabotajFasole');
  for (const [id, mine, theirs] of [['fasolar', 'fasolari', 'ciupercari'], ['hribu', 'ciupercari', 'fasolari']]) {
    const bean = id === 'fasolar';
    const sab = bean ? 'sabotajCiuperci' : 'sabotajFasole';
    add(D, id, {
      front: [
        { text: 'Mama Tudora\'s notebook. Beans AND mushrooms.', cond: (c) => (c.quest('unire') === 20 || unireOpen(c)) && c.has('caietTudora') && !c.flag(bean ? 'unireFasole' : 'unireHribu'), next: 'tudora' },
        { text: 'Let us cook Mama Tudora\'s zacuscă. Here, at the fire.', cond: (c) => c.quest('unire') === 30 && Math.hypot(c.npc.pos.x - CEAUNARI.x, c.npc.pos.z - CEAUNARI.z) < 9, next: 'cookTogether' },
        { text: bean ? 'It is done: their mushrooms have teeth.' : 'It is done: the beans are soaking in it.', cond: (c) => c.quest(sab) === 20, next: 'sabDone' },
      ],
      options: [
        { text: bean ? 'Is there any way to make peace with the Mushroom?' : 'Is there any way to make peace with the Bean?', cond: (c) => !c.flag('tudoraHint') && !c.done('unire'), next: 'peace' },
        { text: bean ? 'Is there anything I can do for the Bean?' : 'Is there anything I can do for the Mushroom?', cond: (c) => !c.active(sab) && !c.done(sab) && !c.done('unire') && fac(mine) >= -9, next: 'sab' },
      ],
      nodes: {
        peace: {
          text: bean
            ? 'Peace? With Hribu? (He laughs, then stops.) Our mothers were sisters, did you know? Ana and Lina, the daughters of Mama Tudora of Borcanu de Sus. When Mama Tudora died, in \'74, Ana put beans in the zacuscă and Lina put mushrooms, and they never spoke again. The notebook went to the old townhall up there, so that neither of us would have it. We do not speak of it on Wednesdays. Or on the other days.'
            : 'Peace? With Fasolescu? (He looks at the oak bat for a long time.) His mother was my mother\'s sister. Ana and Lina, the girls of Mama Tudora, up in Sus. When she died, in \'74, Ana took the beans and Lina the mushrooms, and the rest is Wednesdays. Mama Tudora\'s notebook went to the townhall of Sus, so that neither girl would have it. It is still there, I think. Nobody goes to that townhall; there is no town.',
          action: (c) => { c.set('tudoraHint'); if (unireOpen(c)) c.startQuest('unire'); },
          next: 'hub',
        },
        tudora: {
          text: bean
            ? '(He reads it standing, the bat forgotten in his hand.) «One for Ana, one for Lina, so they do not fight.» (He sits down at Moș Bob\'s place, which nobody sits in.) Fifty years. Fifty years of Wednesdays. …Tell Hribu. Tell him I will come to the Ceaunari\'s fire any evening that is not a fighting evening. Tell him to bring his mushrooms, and his mother\'s spoon.'
            : '(He reads it, and then he reads it again, and then he takes his hat off, which nobody has seen.) Beans. She put beans in. My grandmother. (He laughs, and it turns into something else.) And mushrooms. For Lina. For my mother. …The Ceaunari\'s fire, then. Neutral ground. An evening that is not Wednesday or Friday. I will bring the mushrooms. He will bring the beans. God help us, he will bring the beans.',
          action: (c) => { if (unireOpen(c)) c.startQuest('unire'); c.set(bean ? 'unireFasole' : 'unireHribu'); },
          next: 'hub',
        },
        cookTogether: {
          text: '(Teofil Fasolescu and Nea Hribu stand on either side of the fire, as far apart as a fire allows, and both look at you.) Well? Two eggplants, two peppers, an onion, oil, a handful of beans, three mushrooms and the jars. Mama Tudora\'s way. You stir. Neither of us will be the one who stirs.',
          options: [
            { text: '(Cook Zacusca Unirii.)', action: (c) => { c.end(); c.event('story:unireCook', {}); } },
            { text: 'Not yet. I am missing something.', next: 'hub' },
          ],
        },
        sab: {
          text: bean
            ? 'Something? (He looks east, at the other tower.) Their mushrooms dry on strings under the ceiling of their tower. Two seeds from the Combinat, crumbled over them at night, and on Friday their zacuscă will bite them back. Sixty thousand, and the gratitude of the Bean.'
            : 'Something? (He lowers his voice, which in the forest is how you shout.) Their beans soak overnight in a barrel by the door of their tower. A Suspicious Jar — the green kind, from the Combinat — poured in at night, and on Wednesday their iahnie will be remembered for years. Sixty thousand, and the gratitude of the Mushroom.',
          options: [
            { text: 'I will do it.', action: (c) => c.startQuest(sab), next: 'sabYes' },
            { text: 'No. Not like that.', next: 'hub' },
          ],
        },
        sabYes: { text: bean ? 'The Bean remembers its friends. Mostly at dinner.' : 'The Mushroom remembers. The Mushroom remembers everything; it is the dark that does it.', next: 'hub' },
        sabDone: { text: bean ? '(He rubs his hands.) Friday will be beautiful. Here. Count it at home, not here: the walls of this tower are thin, and full of beans.' : '(He nods once, slowly.) Wednesday will be remembered. Here. Do not spend it in the square.', action: (c) => c.complete(sab), next: 'hub' },
      },
    });
    // joining a tower: the faction remembers, and the other tower too
    wrapNode(D, id, 'join', (c) => { c.fac(mine, 10); c.fac(theirs, -10); });
  }

  // ================================================================ DOMNUL VÂNĂTORU: the mole
  add(D, 'vanatoru', {
    front: [
      { text: 'The mole is Lili.', cond: (c) => c.active('liga') && c.liga() !== 'lost' && (c.flag('sawLiliSapca') || read('registruSapca')), next: 'lili' },
    ],
    options: [
      { text: 'How can I help the Liga?', cond: (c) => !c.liga() && !c.active('liga') && !c.done('liga') && c.side() !== 'plm', next: 'mole' },
      { text: 'I think the mole is Doamna Sofica.', cond: (c) => c.active('liga') && c.liga() !== 'lost', next: 'wrongS' },
      { text: 'I think the mole is Nea Marin.', cond: (c) => c.active('liga') && c.liga() !== 'lost', next: 'wrongM' },
    ],
    nodes: {
      mole: {
        text: 'Help? (He lowers the megaphone.) Every Saturday, before we leave the square, the Șapca knows where we will march. They put the bulion in the window on exactly that street, to provoke us. Somebody tells them. A mole, in the Liga. Find him — with proof — and the Liga is yours: forty voices and a megaphone. Accuse the wrong one, and you can march alone.',
        action: (c) => c.startQuest('liga'),
        next: 'hub',
      },
      lili: {
        text: 'Lili? (He looks at the circle, at the red tracksuit going round and round.) Red. Of course red. Since 2019 she has worn red, and I said, «It is a protest colour.» (He lifts the megaphone, and lowers it.) No. Not through the megaphone. (Quietly:) Lili. Go home. (He turns to you, and holds out the megaphone.) Take it. For the campaign. The Liga marches with whoever finds the moles.',
        action: (c) => { c.set('liliExposed'); c.G.fac.setLiga('won'); c.complete('liga'); },
        next: 'hub',
      },
      wrongS: { text: 'Sofica? Sofica painted «JOS ROȘIILE» on the Primărie in 1989, in the snow, with beetroot. (He takes out his newspaper and crosses your name out of it, four times.) Get out of my square.', action: (c) => { c.G.fac.setLiga('lost'); c.failQuest('liga', 'You accused the wrong one. The Liga Anti-Roșie marches without you, for good.'); }, next: 'hub' },
      wrongM: { text: 'Marin? Marin has not eaten a tomato since the Revolution. He was AT the Revolution, with a placard against tomatoes; the cameras filmed the wrong placard. (He crosses your name out of his newspaper, four times.) Out.', action: (c) => { c.G.fac.setLiga('lost'); c.failQuest('liga', 'You accused the wrong one. The Liga Anti-Roșie marches without you, for good.'); }, next: 'hub' },
    },
  });
  {
    const T = D.vanatoru;
    const old = T.nodes.hub.text;
    T.nodes.hub.text = (c) => (c.liga() === 'lost' ? '(He looks through you, at next Saturday.)' : typeof old === 'function' ? old(c) : old);
  }

  // ================================================================ LILI: the mole, at the Șapca
  add(D, 'protestatar', {
    start: (c, old) => {
      if (c.npc.id !== 'lili') return old();
      if (c.flag('liliExposed')) return 'liliTill';
      if (c.npc.cell?.id === 'sapca') return 'liliMole';
      return old();
    },
    nodes: {
      liliTill: { text: '(Behind the till of the Șapca, in a red apron now.) Do not look at me like that. The Liga pays in leaflets. The Șapca pays in money. A woman has to eat, and in Borcanu there is only one thing to eat.', end: true },
      liliMole: {
        text: '(She jumps.) I was buying… bulion. For a friend. Who is ill. With tomatoes. (She stuffs an envelope into her tracksuit and leaves very fast.)',
        action: (c) => { if (!c.flag('sawLiliSapca')) { c.set('sawLiliSapca'); c.notify('Lili of the Liga, in her red tracksuit, at the till of the Șapca on a Saturday afternoon, with an envelope from Doamna Rodica.'); } },
        end: true,
      },
    },
  });

  // ================================================================ CLAUDIU V. TODOR: the list, the towers, the dead
  add(D, 'claudiu', {
    front: [
      { text: 'The list is registered at the Primărie. Number 2 of 2.', cond: (c) => c.quest('todor') === 30, next: 'reg' },
    ],
    options: [
      { text: 'I want to help the PNM.', cond: (c) => !c.side() && !c.active('todor') && !c.done('todor') && !c.G.quests.isFailed('todor'), next: 'join1' },
      { text: 'I want to help the PNM.', cond: (c) => c.side() === 'plm', next: 'joinNo' },
      { text: 'How do we win the two towers?', cond: (c) => (c.active('todor') || c.side() === 'pnm') && !c.active('unire') && !c.done('unire') && !c.done('sabotajCiuperci') && !c.done('sabotajFasole'), next: 'tow' },
      { text: 'How do we stop the dead from voting?', cond: (c) => (c.active('todor') || c.side() === 'pnm') && !c.active('morti') && !c.done('morti'), next: 'mort' },
      { text: 'And the Liga Anti-Roșie?', cond: (c) => c.active('todor') || c.side() === 'pnm', next: 'liga' },
      { text: 'About tomorrow…', cond: (c) => c.active('miting') && !c.flag('todorDead'), next: 'tomorrow' },
    ],
    nodes: {
      join1: {
        text: '(He stands up. He sits down. He stands up again and stays up.) Help. Good. To stand in the election the PNM needs five signatures from five houses on a list of supporters, registered at the Primărie with a stamp, by the law of 2015. I have one: mine. (He hands you a clipboard.) Four more. And when it is registered, you are one of us: no more errands for the Șapca, no more favours for the bank. A man cannot salute two flags. He drops one, or both.',
        action: (c) => { c.give('listaSustinatori'); if (!F().semnaturi?.includes('claudiu')) F().semnaturi = [...(F().semnaturi || []), 'claudiu']; c.startQuest('todor'); },
        next: 'hub',
      },
      joinNo: { text: '(He sniffs, twice.) You smell of bulion, citizen. And of something older. The PNM does not need you. Dismissed.', next: 'hub' },
      reg: {
        text: '(He reads the stamp twice, the second time holding the paper up to the window.) Number 2 of 2. Registered. (He salutes, and this time he does not turn it into fixing his hair.) Card number 0004: 0001 is me, 0002 my wife, 0003 is in the post. Tomorrow, the rally: six in the evening, in the square, by Borcănescu. You stand next to me. Look serious.',
        action: (c) => c.complete('todor'),
        next: 'hub',
      },
      tow: {
        text: '(He points at two pins on the map.) The Zacuscari. Forty-four votes in each tower, and they spend them beating each other on Wednesdays and Fridays over a bean and a mushroom. I have a file: their mothers were sisters, the daughters of a Mama Tudora of Borcanu de Sus. Find out what the old woman put in her jars. One jar for both towers, and eighty-eight men march with us.',
        action: (c) => { c.set('tudoraHint'); c.startQuest('unire'); },
        next: 'hub',
      },
      mort: {
        text: 'The roll. The PLM keeps the electoral roll on the president\'s desk in their headquarters, across the street. Get it. Check every name against the gravestones in the cemetery — at night they do not like visitors; carry garlic. Then telephone the Prefecture in Cucuieții din Deal: 0234-555-100. Write it down. They strike the dead off the roll. Eventually. If you sound like a man who will call again.',
        action: (c) => { c.startQuest('morti'); c.set('prefecturaKnown'); },
        next: 'hub',
      },
      liga: { text: 'Forty votes and a megaphone. They follow anybody who can prove where the tomatoes come from. Vânătoru says there is a mole in the Liga. There is always a mole. Find him.', next: 'hub' },
      tomorrow: { text: 'Six o\'clock. The square. Look serious. Do not smile at the Mayor\'s people; they count smiles. (He straightens the pins on the map.) And if anything happens — the agenda is in my inside pocket. Left side. Over the heart, where a captain keeps his plans.', next: 'hub' },
    },
  });

  // ================================================================ 22-22-22: the county police, and the jar at the rally
  {
    const T = D.phone_police;
    T.nodes.hub.options.unshift({ text: 'I want to report a murder. Claudiu V. Todor, at his own rally, with a jar of bulion.', cond: (c) => !!c.flag('todorDead') && !c.flag('feriJailed'), next: 'murder' });
    T.nodes.murder = {
      text: (c) => (c.has('carnetFeri')
        ? '(The cup stops being stirred.) A notebook? With the hour, the lot of the jar and who paid? In his own hand? (A chair scrapes.) We are sending the county. Not Bulă: the county, in two cars. Where does this Feri live? …Borcanu de Sus. Of course he does.'
        : 'A jar? At a rally? (Papers.) Agent-șef Bulă has written «accident», in two copies. Bring us something better than a jar, citizen: a witness who is not a grandmother, a confession, a notebook. Anything with handwriting.'),
      action: (c) => {
        if (!c.has('carnetFeri')) return;
        if (c.active('borcanul')) c.complete('borcanul');
        else { c.set('feriJailed'); c.set('enforcersDone'); }
        c.event('story:feriTaken', {});
      },
      end: true, endText: '(Hang up.)',
    };
  }

  // ================================================================ the old words, refined
  D.pantelimon.nodes.ion.text = 'Know him? He owed me a jar! Since 1946! They took him away in a cart in \'47 and he came back in \'56 without his mayoralty and without my jar. Then he became a statue instead of paying. Typical Borcănescu. Look at him up there, holding MY jar.';
}

void homemadeCount;
