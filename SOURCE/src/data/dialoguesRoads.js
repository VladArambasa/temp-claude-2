// THE WORDS OF 1.1.0, I: Sandu's ciorbă; the jars that walk at night (the robbed, the ones awake at
// night, the suspects, the people of Sus who know the boys of the cave); Moș Pantelimon's book; the
// jar gang settled on each road; Gogu, who talks after a beating; and the three children of the
// school, who had nothing to say until now. (The chairs of the roads: dialoguesPnm.js, dialoguesPlm.js,
// dialoguesBonRoad.js.)
import { BF_VICTIMS, BF_WITNESSES } from './questsRoads.js';

// extend a villager's conversation: options in front of / behind the hub's, nodes, a new start
// (the «asked» flags of options are keyed by their index in the node: before the roads put anything in
// front of a node's options, the options already there are pinned to the key they had in 1.0, so that
// old saves still remember what was asked; and every new option gets a key of its own)
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
function pin(T, nodeId) {
  const n = T.nodes[nodeId];
  if (!n || n._pinned) return n;
  n._pinned = true;
  if (Array.isArray(n.options)) n.options.forEach((op, i) => { if (!op.id) op.id = nodeId + '_' + i; });
  return n;
}
const key = (opts, q) => opts.map((op) => {
  const o = op.id ? op : { ...op, id: 'rd_' + (op.q || q || 'x') + '_' + hash(String(op.text) + '|' + String(op.next)) };
  if (q && !o.q) o.q = q;
  return o;
});

export function add(D, id, o) {
  const T = D[id];
  if (!T) { console.warn('roads dialogue: no tree', id); return; }
  const hub = pin(T, 'hub');
  if ((o.front?.length || o.options?.length) && !(hub && Array.isArray(hub.options))) console.warn('roads dialogue: no hub options in', id);
  if (o.front?.length && hub && Array.isArray(hub.options)) hub.options.unshift(...key(o.front, o.q));
  if (o.options?.length && hub && Array.isArray(hub.options)) hub.options.push(...key(o.options, o.q));
  for (const k of Object.keys(o.nodes || {})) if (T.nodes[k] && !o.override) console.warn('roads dialogue: node already there', id, k);
  Object.assign(T.nodes, o.nodes || {});
  if (o.start) { const old = T.start; T.start = (c) => o.start(c, () => (typeof old === 'function' ? old(c) : old || 'hub')); }
}

// options put into a node other than the hub (where a tree starts somewhere else: the taxi drivers at
// the inn, Bank-Cor after hours, Mădălina Iuga among the monks)
export function addTo(D, id, nodeId, opts, front = true) {
  const T = D[id];
  const n = T && pin(T, nodeId);
  if (!n) { console.warn('roads dialogue: no node', id, nodeId); return; }
  if (typeof n.options === 'function') { const f = n.options; const extra = key(opts); n.options = (c) => (front ? [...extra, ...f(c)] : [...f(c), ...extra]); return; }
  if (!Array.isArray(n.options)) n.options = [];
  if (front) n.options.unshift(...key(opts)); else n.options.push(...key(opts));
}

const day = (c) => c.G.clock?.day ?? 1;
const BF = 'borcaneFurate';
const bfStage = (c) => c.quest(BF);
// the jars that walk: may this villager be asked, as one who lost a jar, or one awake at night?
const askVictim = (id) => (c) => c.active(BF) && bfStage(c) <= 20 && !c.flag('bf_v_' + id);
const askWitness = (id) => (c) => c.active(BF) && bfStage(c) >= 10 && bfStage(c) <= 30 && !c.flag('bf_w_' + id);
const canStartBF = (c) => !c.G.quests.state[BF] && !!c.flag('introDone') && day(c) >= 2;
const knowsBoys = (c) => (c.active(BF) && bfStage(c) >= 50) || c.done(BF) || !!c.flag('goguBeaten');
// the road's gang quest, at a stage
const gs = (q, n) => (c) => c.active(q) && c.quest(q) === n;
const R = (c) => c.G.roads;

export function applyRoadsDialogues(D) {
  // ================================================================ THE SCHOOLCHILDREN (they had only one line each)
  for (const [id, lines] of [
    ['ionut', ['Are you the inspector? I did not write beans. Maybe I wrote beans.', 'When I grow up I will drive the Rodac Trac. Faster. Then I will drive it into the tunnel, and out.']],
    ['maricica', ['Ask me anything. Anything! …Not about mushrooms.', 'I know the answer. I always know the answer. It is a burden.']],
    ['gigel', ['(He is looking at a beetle, or at the idea of a beetle.) …Yes?', 'I am reflecting. Doamna says I reflect too much. I said I would reflect on that.']],
  ]) {
    if (D[id]) continue;
    D[id] = { start: 'hub', bye: 'Go back to class.', nodes: { hub: { hub: true, text: lines, options: [] }, bye: { text: ['Bye! Do not tell Doamna.', 'La revedere!'], end: true } } };
  }

  // ================================================================ GOGU (beaten, sitting, talking)
  D.gogu = {
    start: 'hub',
    bye: 'Stay sitting.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const f = c.G.flags;
          if (c.npc.cell?.exterior) return ['(He lays a brick at Strada Principală 7, with a trowel, very carefully, as if it might go off.) Next week, says Cip-Cip. Next week, say I. We understand each other.', '(Mortar on his moustache.) Nineteen years at the furnace. Bricks are easier. Bricks do not melt.'];
          if (f.gangCaught) return '(He does not get up.) You. Grandpa is in a cell made of fence wire, at ninety-one, for a photograph. I remember faces. I worked nineteen years in front of a fire.';
          if (f.gangFamily) return '(He counts jars into a sack.) The family\'s list is longer than Grandpa\'s, and nobody on it owes anybody anything. It pays, though. It pays.';
          return ['(He sits on the floor of his cave, his club across his knees, a braid of onions round his neck.) You again. I said enough. Talk.', '(He looks at you, then at the club, then at you.) Enough. I said it. A man says enough once.'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Why jars?', next: 'why' },
          { text: 'Why the onions?', next: 'onions' },
          { q: 'caminSatului', text: 'Your grandfather\'s jars are home. He says: come down, and bring the boys.', cond: gs('caminSatului', 50), next: 'pnmB' },
          { q: 'depozitul', text: 'The family would like your boys to work for it.', cond: (c) => gs('depozitul', 20)(c) && !c.flag('goguFamily'), next: 'plmA' },
          { q: 'restul', text: 'The receipt says the jars must go back.', cond: (c) => c.active('restul') && c.quest('restul') <= 20 && !c.flag('goguReceipt'), next: 'bon' },
        ],
      },
      who: { text: 'Gogu. Gheorghe Pantelimon, after Grandpa. Nineteen years at the furnace of the Combinat. In 2009 the Combinat let two hundred of us go, with a paper and a handshake; the handshake was firm. I took four of the boys from Sus into the cave — Sile, Nelu Mic, Bebică, Ică. We eat what we find. What we find is jars.', next: 'hub' },
      why: { text: 'Grandpa has a book. The village owes him four hundred jars: Grandma Lucreția lent them out full for fifty years, and nobody gave them back. A jar is given back, he says. When they do not give it back, we go and get it. Full: the zacuscă is the interest. The boys like the interest.', next: 'hub' },
      onions: { text: 'So they know it was not a thief. A thief takes. We collect. When you collect, you leave a receipt. (He shrugs.) We had no paper. We had onions.', next: 'hub' },
      pnmB: {
        text: 'Home? All of them? Maria\'s hundred too? (He laughs — a big laugh that goes to the back of the cave and comes back.) Then the book is closed. (He stands up, slowly, like a building being put up.) Cip-Cip needs hands, Grandpa says. Hands we have. Sile! Bebică! Up! We are going down. Leave the onions. No — bring the onions; Cip-Cip will want lunch.',
        action: (c) => R(c).finish('caminSatului', 'B'),
        next: 'hub',
      },
      plmA: {
        text: 'The Pătlăgeni? The ones who closed the Combinat and opened a shop? (He spits, carefully, away from you.) The same handcart, a different list, and they pay. (He thinks, which takes a while.) If Grandpa says yes. I do what Grandpa says. I am fifty-one.',
        action: (c) => c.set('goguFamily'),
        next: 'hub',
      },
      bon: {
        text: 'The receipt? Bebe\'s till? (He sighs.) Grandpa says the till is never wrong. Take them, then: the full ones, from the crates. The boys will complain; the boys always complain. The empty ones are Grandpa\'s. Even the receipt knows that.',
        action: (c) => c.set('goguReceipt'),
        next: 'hub',
      },
      bye: { text: ['Go. I am sitting.', 'Tell Grandpa I eat.'], end: true },
    },
  };

  // ================================================================ DOMNUL SANDU AND HIS CIORBĂ
  add(D, 'sandu', { q: 'ciorbaLuiSandu',
    front: [
      { text: 'A bowl of Sandu\'s Ciorbă. (30,000 lei)', cond: (c) => c.done('ciorbaLuiSandu') && c.money() >= 30000, action: (c) => { c.pay(30000); c.give('ciorbaSandu', 1); }, next: 'served' },
      { text: 'You look like a man with a plan, Domnule Sandu.', cond: (c) => !c.G.quests.state.ciorbaLuiSandu && !!c.flag('introDone'), next: 'plan1' },
      { text: 'I have the ceaun, the borș and the leuștean.', cond: (c) => c.quest('ciorbaLuiSandu') === 20, next: 'cook' },
      { text: 'I am your first customer.', cond: (c) => c.quest('ciorbaLuiSandu') === 40, next: 'first' },
      { text: 'Why is your wife still in Italy?', cond: (c) => !!c.flag('mariaWantsWife') && !c.flag('sanduWifeTold'), next: 'wife' },
    ],
    options: [
      { text: 'What do you sell?', cond: (c) => c.done('ciorbaLuiSandu'), action: (c) => c.shop('sandu') },
    ],
    nodes: {
      plan1: { text: 'A plan? (He spreads his arms.) A TRATTORIA. No — a ciorbă. In Italy, a man with a big house and nobody visiting opens a trattoria, and then everybody visits. Here nobody can get through the mud. But for a ciorbă, a Romanian walks through anything.', next: 'plan2' },
      plan2: {
        text: 'Sandu\'s Ciorbă. Ciorbă de perișoare, the recipe of the building site in Treviso: nine years I cooked for forty Romanians and two Italians. The Italians asked for the recipe. I said no. I have the meat, the parmigiano and the confidence. I need a ceaun of the Ceaunari — a pot from the Șapca is a pot that apologises — borș, from Baba Maria, who does not give it to me because I went to Italy, and leuștean, from Doamna Floarea\'s garden. Bring them, and the first bowl is yours.',
        action: (c) => c.startQuest('ciorbaLuiSandu'),
        next: 'hub',
      },
      wife: {
        text: '(He looks at the mud for a long time.) She has a hairdresser\'s, in Treviso. «Da Mirela», she called it. And a Carabiniere. Retired. He brings her coffee in the mornings. (He shrugs, very Italian.) Tell Maria. Everybody will know by tonight anyway; better from Maria. She tells it kindly.',
        action: (c) => c.set('sanduWifeTold'),
        next: 'hub',
      },
      cook: {
        text: '(He takes the ceaun in both arms like a grandchild, sniffs the borș, closes his eyes, and holds up the leuștean.) At the END. I know. The whole valley knows. (Two hours: the meatballs, the borș, a spoon of smântână, the leuștean at the end, and a rind of parmigiano, which he will not explain.) Taste. …You see? Now: customers. (He looks at the mud.) Nobody will come through that.',
        action: (c) => { c.take('ceaunSandu'); c.take('borsMaria'); c.take('leustean'); c.time(2); c.set('ciorbaCooked'); c.set('ciorbaStand'); c.setStage('ciorbaLuiSandu', 30); },
        next: 'hub',
      },
      first: {
        text: '(He serves you the first bowl standing, with a napkin over his arm, and watches you eat it as if you were the jury of the Great Boiling.) Sandu\'s Ciorbă. The first bowl, for the first customer, on the house, which is a palace. From today: thirty thousand a bowl, nine to seven. In Italy it would be eighty, and worse.',
        action: (c) => c.complete('ciorbaLuiSandu'),
        next: 'hub',
      },
      served: { text: ['(A bowl, a spoon, a slice of bread and a hot pepper you are expected to bite with confidence.) Buon appetito. I mean — poftă bună.', '(He ladles with ceremony.) The parmigiano is free. The opinion about the mud is also free.'], next: 'hub' },
    },
  });
  add(D, 'aurel', { q: 'ciorbaLuiSandu',
    front: [{ text: 'Domnul Sandu wants a ceaun for a ciorbă.', cond: (c) => c.quest('ciorbaLuiSandu') === 10 && !c.has('ceaunSandu'), next: 'sanduCeaun' }],
    nodes: {
      sanduCeaun: {
        text: 'For the Italian? (He laughs.) A ceaun for a ciorbă is a ceaun for life. Twelve litres, cast iron: it remembers every ciorbă it ever cooked and forgives most of them. Twenty thousand lei, and the first bowl for the clan.',
        options: [
          { text: 'Here are twenty thousand.', cond: (c) => c.money() >= 20000, action: (c) => { c.pay(20000); c.give('ceaunSandu'); c.rep('aurel', 2); }, next: 'sanduCeaun2' },
          { text: 'Later.', next: 'hub' },
        ],
      },
      sanduCeaun2: { text: '(Nelu brings it from the back, wrapped in a sack, and hits it once with his knuckle: «tunk».) Iron. Tell Sandu the clan wants the first bowl hot, and the second too.', next: 'hub' },
    },
  });
  add(D, 'cipcip', { q: 'ciorbaLuiSandu',
    front: [{ text: 'Can Domnul Sandu have some of your planks, to cross his mud?', cond: (c) => c.quest('ciorbaLuiSandu') === 30 && !c.has('scanduri') && !c.flag('sanduPlanks'), next: 'planks' }],
    nodes: {
      planks: {
        text: 'Planks? (He looks at the pile at number seven as if somebody had put it there in the night.) Those are for the scaffolding. Of 1998. (A long whistle: cip-cip.) The scaffolding can wait. It has waited. Take five: a walkway for a ciorbă is a public work. If the owner asks, they went to a good cause. Next week.',
        action: (c) => c.give('scanduri'),
        next: 'hub',
      },
    },
  });
  add(D, 'floarea', { q: 'ciorbaLuiSandu',
    front: [
      { text: 'Domnul Sandu needs leuștean for a ciorbă.', cond: (c) => c.quest('ciorbaLuiSandu') === 10 && !c.has('leustean'), next: 'leustean' },
    ],
    nodes: {
      leustean: {
        text: 'Leuștean from my garden for Sandu? He looked at my tomatoes in 2009 as if they were his. (She cuts a bunch anyway, and ties it with red thread.) Tell him it goes in at the END. Not at the beginning, not in the middle: at the END. Tell him three times. Men back from Italy do not hear the first two.',
        action: (c) => c.give('leustean'),
        next: 'hub',
      },
    },
  });
  add(D, 'maria', { q: 'ciorbaLuiSandu',
    front: [
      { text: 'Domnul Sandu needs borș for a ciorbă.', cond: (c) => c.quest('ciorbaLuiSandu') === 10 && !c.has('borsMaria') && !c.flag('mariaWantsWife'), next: 'bors' },
      { text: 'Sandu\'s wife has a hairdresser\'s in Treviso. And a Carabiniere.', cond: (c) => !!c.flag('sanduWifeTold') && !!c.flag('mariaWantsWife') && !c.has('borsMaria') && !c.flag('mariaBorsGiven'), next: 'bors2' },
    ],
    nodes: {
      bors: {
        text: 'Borș? For the Italian? (She looks at you over her glasses.) Nine days, my borș: bran, water, a crust of bread, a sprig of cherry, and a cross over it. I give borș to people who bring news. Here is the news I want: why is Sandu\'s wife still in Italy? Thirty kilometres, I know everything. Not that. It is a hole in my knowledge, and it itches.',
        action: (c) => c.set('mariaWantsWife'),
        next: 'hub',
      },
      bors2: {
        text: 'A CARABINIERE. (She sits down on the bench.) I knew it. I did not know it, but I knew it. Retired? Of course retired: they always retire into a hairdresser\'s. (She gets up, goes in, and comes back with a big jar.) Take the borș, child. Nine days. Tell Sandu it is from Maria, who knew.',
        action: (c) => { c.give('borsMaria'); c.set('mariaBorsGiven'); c.rep('maria', 5); },
        next: 'hub',
      },
    },
  });

  // ================================================================ THE JARS THAT WALK AT NIGHT
  // ---- the start: Baba Maria, Doamna Floarea, Tanti Leni
  add(D, 'maria', { q: 'borcaneFurate',
    front: [{ text: 'You look like you know something, Baba Maria.', cond: canStartBF, next: 'bfStart' }],
    options: [
      { text: 'Gogu of the cave — Moș Pantelimon\'s grandson?', cond: (c) => knowsBoys(c) && !c.flag('bf_maria_gogu'), next: 'bfGogu' },
    ],
    nodes: {
      bfStart: {
        text: 'Something? Everything. Jars, child. On Tuesdays and Fridays, in the small hours, jars walk out of the cellars of Borcanu — the best ones, by name, as if somebody had a list — and in the place of every jar, an onion. An ONION. That is the signature of the cave: Peștera Cepei, Gogu\'s bandits. But the cave is an hour away, and the cellars are locked in the morning. Ask Floarea. Ask Leni. Ask anybody who has lost one: that is half the village.',
        action: (c) => { c.startQuest(BF); c.set('bf_onion'); },
        next: 'hub',
      },
      bfGogu: { text: 'Gheorghiță. His mother was Panti\'s girl; she married up at Sus, and God took her early. He was a good boy, at the furnace. Then the Combinat let them go, and the good boy went into a cave with four others, and the cave made him a chief. Caves do that. So do Primării.', action: (c) => c.set('bf_maria_gogu'), next: 'hub' },
    },
  });
  // ---- the ones who lost a jar
  const VICTIM = {
    floarea: 'SIX. Six jars, from my summer kitchen, the best of last autumn, between Monday night and Tuesday morning. I do not lock the summer kitchen: who steals zacuscă from a summer kitchen? Somebody. And in the place of every jar an onion, as if to say thank you. I will thank them. With the hoe.',
    leni: 'Two jars of the shop\'s own — not for sale, for me — from the storeroom, through the little window at the back that does not open. It opened. And an onion on the shelf. I do not sell onions like that; that onion has never seen a shop. That onion is from a cave.',
    veta: 'My garlic zacuscă! The two jars I keep for the cemetery road, against the ones who get up. Now what do I walk home with? (She crosses herself.) An onion. They left me an onion. An onion does not keep off the dead. An onion keeps off people.',
    ileana: 'Not the potatoes, the potatoes they leave. Only the jar I made in 1999 for my funeral meal. My OWN funeral. Now if I die I have to make another one, and I am not in the mood.',
    mitica: 'He stole my jar! Tache. Over the fence, at two in the morning. (He points at Tache\'s house with his whole arm.) He says I stole his. I did not steal his. I would never steal his: his is worse.',
    tache: 'Mitică stole my jar! From under the bed, next to the money! He did not take the money. He wanted me to know it was him. (He lowers his voice.) It was an onion, where the jar was. Mitică does not grow onions. …Nobody I know grows that onion.',
    geta: 'Stolen! I said it in May and nobody believed me, because the jar with the gold lid was under the bench at the bus stop. That was a different jar. This one had a silver lid, from my pantry, and an onion in its place. (She narrows her eyes.) Floarea grows onions.',
    bebe: 'From behind the bar! A jar of mine, between closing and opening, and an onion on the bar where it was. The till printed nothing. (He looks at the till.) It saw. It does not say.',
    haralambie: 'Three jars of the agape, blessed, from the sacristy. The thief left an onion on the lectern. On the LECTERN, child. I preached about it on Sunday. Nobody confessed. Everybody enjoyed it.',
    profesoara: 'The jar in my desk drawer at the school, for the days the children are impossible, which is every day. Gone on a Tuesday, and in its place an onion, and the children said nothing — which is how I know it was not them.',
  };
  for (const id of BF_VICTIMS) {
    add(D, id, { q: 'borcaneFurate',
      front: [{ text: 'I hear jars have been going missing in the village.', cond: askVictim(id), next: 'bfVictim' }],
      nodes: { bfVictim: { text: VICTIM[id], action: (c) => c.set('bf_v_' + id), next: 'hub' } },
    });
  }
  // Doamna Floarea and Tanti Leni can be the ones who tell you first
  add(D, 'floarea', { q: 'borcaneFurate',
    front: [{ text: 'You look angry, Doamna Floarea.', cond: canStartBF, next: 'bfStartF' }],
    nodes: { bfStartF: { text: VICTIM.floarea + ' (She looks at you.) You are from the city. Find out who. Ask the others; half the village has lost one.', action: (c) => { c.startQuest(BF); c.set('bf_v_floarea'); c.set('bf_onion'); }, next: 'hub' } },
  });
  add(D, 'leni', { q: 'borcaneFurate',
    front: [{ text: 'Business is good, Tanti Leni?', cond: canStartBF, next: 'bfStartL' }],
    nodes: { bfStartL: { text: 'Business is a word. (She folds her arms.) ' + VICTIM.leni + ' Half the village has lost a jar. Somebody should ask the other half.', action: (c) => { c.startQuest(BF); c.set('bf_v_leni'); c.set('bf_onion'); }, next: 'hub' } },
  });
  // ---- the ones awake at night
  const WITNESS = {
    paznic: 'Tuesdays and Fridays, after one: a handcart on Drumul Combinatului, coming from the forest road, two men with bandanas and a wheel that cries. Going towards the square. Not my square. I guard the Combinat. (He shows you his notebook: «MARȚI. CĂRUCIOR. 2 BUC. NU E TREABA MEA.»)',
    vasile: 'The cămin. They go into the cămin, round the back. Since March. Nobody asked me. (He looks at the fence.) The fence knew. The fence did not tell either.',
    iancu: 'On Tuesday nights the wind comes from the square: zacuscă and onion, and then nothing. A smell that goes into a building and stays there. Big buildings keep smells. The cămin keeps smells; I went to a wedding there in 1979 and I can still smell the sarmale if I stand at the back.',
    ionel: 'Somebody walks a handcart past my stable at one in the morning on Tuesdays, and Fulger kicks the door. Fulger does not like onions. Then it goes towards the square, and stops behind something big, and then I sleep.',
    ilie: 'The last bus down from Sus on Mondays: four men with bandanas and empty bags. The first bus up on Wednesdays: the same four, with full bags. They pay. I do not ask; I drive. Late.',
    claudiu: 'Order! I have mapped the movements since March. (He shows you a map, with pins.) Tuesday, Friday, one to three: the forest road, Drumul Combinatului, the square — and here: the back of the cămin. A depot. Classic. The Mayor does nothing. Of course he does nothing: he pays for its renovation.',
    gheri: 'I close at two. Tuesdays and Fridays at two, a handcart goes past my kiosk without stopping. Nobody goes past Gheri without stopping, șefu\'. Only people with a heavy conscience, and a heavier cart.',
    nuya: 'Nuya does not sleep at night: Nuya composes. Tuesdays, a handcart, behind the cămin, and a lantern. Nuya wrote a song. (He hums.) «Borcanul pleacă noaptea…» It is not finished. The jars do not come back, so the song cannot end.',
    turbo: 'At two hundred, boss, you see everything for one second. Behind the cămin, Tuesday: a lantern, and an old man holding it, and two boys with jars. I said «Moș?» — but I was already at the Combinat.',
    lenuta: 'They cannot steal what I carry: thirty years I have not put it down. (She lifts the jar in its cloth.) But from my window, on Tuesdays, I see a lantern behind the cămin. I thought it was the renovation. At last, I thought.',
    bula: 'Jars? No complaint has been filed. No complaint, no theft: that is the law. (He lowers his voice.) Also, on Tuesday nights I sleep at the post. It is very quiet. I hear a handcart. I do not hear it officially.',
    // (1.2.0) Bloc A1, Ap. 8: awake every night until three, for Australia
    iosif: 'At a quarter to two, Tuesdays and Fridays, a handcart goes past the bloc towards the square. I hear it on forty metres: the wheel cries at about one kilohertz, and it comes in on the receiver as a whistle. Then it stops, behind the cămin. At a quarter past three it comes back past the bloc. The same wheel. A lighter whistle.',
  };
  const W_TREE = { claudiu: 'claudiu', turbo: 'turbo', gheri: 'gheri' };
  for (const id of BF_WITNESSES) {
    const tree = W_TREE[id] || id;
    add(D, tree, { q: 'borcaneFurate',
      front: [{ text: 'Do you see anything at night? Jars are walking out of the cellars.', cond: (c) => askWitness(id)(c) && (id !== 'claudiu' || !c.flag('todorDead')), next: 'bfWitness' }],
      nodes: { bfWitness: { text: WITNESS[id], action: (c) => c.set('bf_w_' + id), next: 'hub' } },
    });
  }
  // ---- the ones you might suspect (and who are not it)
  const SUSPECT = [
    ['tinel', 'Boss. I steal geese, not jars. Very local geese. (He lowers his voice.) Jars are a family business. Not my family. Old people.'],
    ['relu', 'Recuperări? Us? With a list? (He checks his list.) Not jars. Not this week. A jar has no interest, sir; we only collect what has interest.'],
    ['feri', 'Do not compare us to amateurs. We knock. We sing. We write it down. Whoever takes your jars takes them at night, without a contract. Barbarians.'],
    ['ceapa', 'An onion left in the place of each jar? (He goes pale.) That is not our sign. Our sign is a layer. An onion left whole is the sign of someone who has never peeled anything in his life. Look in the cave.'],
    ['gica', 'Theory one: the county, to put up the price of zacuscă before the election. Theory two: Borcanu de Sus. Theory three, which I do not say out loud: somebody who knows every cellar in the village, and walks past all of them, every day, slowly.'],
    ['petrisor', 'Jars? Put them in Roșiitas, chief! A stolen jar doubled is two stolen jars. …Do not write that down.'],
    // (1.2.0) the old postman, whom Nea Gică's third theory is about
    ['zenovie', '(He laughs, until the pigeon in his jacket complains.) Gică told you: somebody who knows every cellar in the village and walks past all of them, slowly. That was me, for thirty-three years. I delivered; I never collected. (He stops laughing.) But I will tell you what a postman knows. Whoever takes them takes only the full ones, the good ones, by name. That is not a thief. That is somebody with a list. Somebody old. Only the old keep lists.'],
  ];
  for (const [id, line] of SUSPECT) {
    add(D, id, { q: 'borcaneFurate',
      options: [{ text: 'Do you know anything about the jars that go missing at night?', cond: (c) => c.active(BF) && bfStage(c) <= 40 && !c.flag('bf_s_' + id), next: 'bfSuspect' }],
      nodes: { bfSuspect: { text: line, action: (c) => c.set('bf_s_' + id), next: 'hub' } },
    });
  }
  add(D, 'bankcor', { q: 'borcaneFurate',
    options: [{ text: 'Have you seen anything of the jars that go missing at night?', cond: (c) => c.active(BF) && bfStage(c) <= 40 && !c.flag('bf_s_bankcor'), next: 'bfChoir' }],
    nodes: { bfChoir: { text: '♪ The jars, the jars, the jaaars at night… ♪ (in three voices) ♪ we see them from the inn, at a quarter past three… going back up to Sus, in a sack on a back… ♪ (The bass, alone, very low:) ♪ …and an old man waves goodbyyye. ♪', action: (c) => c.set('bf_s_bankcor'), next: 'hub' } },
  });
  // ---- the people of Sus, who know the boys of the cave
  const SUS = [
    ['pavel', 'Gogu. Gheorghiță. Panti\'s daughter\'s boy; she married up here, God rest her. Nineteen years at the furnace of the Combinat. In 2009 they let two hundred go. Gogu took four of ours into the cave: Sile, Nelu Mic, Bebică and Ică. They come home on Mondays, for a bath.'],
    ['viorica', 'The boys from the cave? They come to the dispensary on Mondays, for the bruises. Geese, mostly. They have never been beaten by a person. (She looks at you.) They will be.'],
    ['florica', 'Ică is my cousin. He was a welder\'s mate. Now he is a bandit. Mama has carried a jar for me since 1994, and my cousin steals jars. Families.'],
    ['marsia', 'Ică worked with me two years. Good hands. Then the Combinat, then the cave. Send him back to me and he welds; leave him in the cave and he steals jars. It is the same hands.'],
  ];
  for (const [id, line] of SUS) {
    add(D, id, { q: 'borcaneFurate',
      options: [{ text: 'The boys of the cave — do you know them?', cond: (c) => knowsBoys(c) && !c.flag('bf_sus_' + id), next: 'bfSus' }],
      nodes: { bfSus: { text: line, action: (c) => c.set('bf_sus_' + id), next: 'hub' } },
    });
  }
  // ---- into the cămin: Doamna Mirela's copy of the key (for a coffee), Nea Bebe's coffee, Costel's wire
  add(D, 'mirela', { q: 'borcaneFurate',
    front: [
      { text: 'Is there a key to the Căminul Cultural?', cond: (c) => c.active(BF) && bfStage(c) === 30 && !c.has('cheieCamin') && !c.flag('mirelaCoffee'), next: 'bfKey' },
      { text: 'Your coffee, Doamna Mirela. Three sugars.', cond: (c) => c.has('cafeaMirela') && !c.has('cheieCamin'), next: 'bfKey2' },
      { text: 'Who was the director of the cămin?', cond: (c) => !!c.flag('mirelaCoffee') && !c.flag('bf_dirAsked'), next: 'bfDir' },
    ],
    nodes: {
      bfKey: { text: 'The cămin? (She does not look up from her crossword.) Signed out in May 2004, «to the renovation». Signed: «Dir. C.C.», which is the director of the cămin. The renovation has never signed it back in. There is a copy, in the drawer of things that will be needed later. I am on break. (She looks into her empty cup.) A break without coffee is not a break. It is a punishment.', action: (c) => c.set('mirelaCoffee'), next: 'hub' },
      bfKey2: { text: 'Three sugars? (She tastes it.) And a complaint. Nea Bebe remembers. (Without looking she opens a drawer, takes out a key with a wooden tag, and lays it on the counter.) The copy. Sign here. (You sign.) Later, I will file it.', action: (c) => { c.take('cafeaMirela'); c.give('cheieCamin'); }, next: 'hub' },
      bfDir: { text: 'Moș Pantelimon. Forty-two years: the discotecă, the films, the contest, the Cântarea României. When it closed, he went home and started walking to the shop. (She fills in a word.) Eleven letters: «patience». No. «Pantelimon».', action: (c) => c.set('bf_dirAsked'), next: 'hub' },
    },
  });
  add(D, 'bebe', { q: 'borcaneFurate',
    front: [{ text: 'A coffee for Doamna Mirela, to take away. (10,000 lei)', cond: (c) => !!c.flag('mirelaCoffee') && !c.has('cafeaMirela') && !c.has('cheieCamin') && c.money() >= 10000, next: 'bfCoffee' }],
    nodes: { bfCoffee: { text: 'For Mirela? (He is already making it.) Black, three sugars, and a complaint: she takes it with a complaint. (He puts a saucer on top of the cup.) Do not spill it. If you spill it, she will know, and then I will know.', action: (c) => { c.pay(10000); c.give('cafeaMirela'); }, next: 'hub' } },
  });
  add(D, 'costel', { q: 'borcaneFurate',
    front: [{ text: 'Could you open the cămin, with a piece of wire?', cond: (c) => c.active(BF) && bfStage(c) === 30 && !c.flag('unlocked_door_ext:camin') && !c.has('cheieCamin'), next: 'bfWire' }],
    nodes: {
      bfWire: {
        text: 'The cămin? (He looks at you, then at the wire behind his ear.) A Yale from 1977. I opened it once in 1998, for the discotecă, when the director lost the key in his own pocket. Twenty thousand, and I was never there.',
        options: [
          { text: 'Twenty thousand. You were never there.', cond: (c) => c.money() >= 20000, action: (c) => { c.pay(20000); c.set('unlocked_door_ext:camin'); c.useSkill('repair', 1); }, next: 'bfWire2' },
          { text: 'Not now.', next: 'hub' },
        ],
      },
      bfWire2: { text: '(He puts the money in his shirt.) It is open. I opened it this morning, before you asked. I knew you would ask. Everybody asks Costel, in the end.', next: 'hub' },
    },
  });
  // ---- Moș Pantelimon's book
  add(D, 'pantelimon', {
    front: [
      { q: 'borcaneFurate', text: 'The jars in the cellar of the cămin, Moș Pantelimon.', cond: (c) => c.active(BF) && bfStage(c) === 50, next: 'conf1' },
      { q: 'borcaneFurate', text: 'Moș Pantelimon, at two in the morning, behind the cămin, with a lantern?', cond: (c) => c.npc.cell?.exterior && !!c.G.roads?.deliveryNow?.() && !c.flag('pantiCaught'), next: 'caught' },
      // the honest road: how it will be settled
      { q: 'caminSatului', text: 'It goes before the village: a complaint, Agent-șef Bulă, and a meeting in the cămin.', cond: gs('caminSatului', 10), next: 'pnmA' },
      { q: 'caminSatului', text: 'The village will give you back your jars.', cond: gs('caminSatului', 10), next: 'pnmB' },
      { q: 'caminSatului', text: 'Here are your jars: Lucreția\'s hundred from Maria, and the ones the living owed you.', cond: (c) => gs('caminSatului', 40)(c) && !!c.flag('mariaJarsBack') && (c.flag('owedBack') || 0) >= 5 && !c.flag('ledgerClosed'), next: 'closed' },
      // the corrupt road: the family's offer
      { q: 'depozitul', text: 'The family would like your grandson\'s boys to collect for it.', cond: (c) => gs('depozitul', 20)(c) && !c.flag('pantelimonFamily'), next: 'plmA' },
      // the third road
      { q: 'restul', text: 'The receipt says the jars must go back.', cond: (c) => c.active('restul') && !c.flag('pantiReceipt'), next: 'bon' },
    ],
    nodes: {
      caught: { text: '(He lowers the lantern.) I am walking to the shop. (He looks at the two boys with the jars, and at you, and at the lantern.) …It is a long walk. Forty minutes. Go home, child; it is late, and you are not on my list.', action: (c) => c.set('pantiCaught'), next: 'hub' },
      conf1: { text: '(He stops. He has his shopping bag, for the walk to the shop that takes forty minutes. He puts it down.) So you found the book. (…) Lucreția made the best zacuscă in the valley for forty-eight years. She lent it out full, to anybody who asked: for a funeral, for a wedding, for the road. A jar is given back. That is the law of this valley, older than any Statute. Nobody gave them back.', next: 'conf2' },
      conf2: { text: 'Four hundred and twelve jars. When she died, in 1998, she said: «Panti, the jars are given back.» So I wrote them down. Twenty-seven years I wrote them down, and nobody gave anything back, and I kept the keys of the cămin, because nobody asked for them, and every day I walked to the shop past every cellar that owed me a jar. Forty minutes.', next: 'conf3' },
      conf3: { text: 'In March my grandson came home from the cave for a bath. Gogu. Gheorghiță — my daughter\'s boy; she married up at Sus. The Combinat let him go in 2009 with four friends, and they went into the cave, and they eat what they find. I said: «Gogu, I have a list.» He said: «Grandpa, we have a handcart.» (He almost smiles.) A full jar for an empty one: the jar comes back to me, and the zacuscă is the interest. The boys eat the interest.', next: 'conf4' },
      conf4: {
        text: 'Now you know. (He picks up his bag.) Do what you are. I am ninety-one. I have time, a coffin with no handles, and three hundred and eighty-eight jars.',
        action: (c) => { c.setStage(BF, 60); c.G.roads?.gangRoad(); },
        next: 'hub',
      },
      pnmA: { text: '(He nods, slowly.) In front of everybody. Good. I organised everything in that hall for forty-two years — the discos, the films, the contest. I can stand in it once more.', action: (c) => c.setStage('caminSatului', 20), next: 'hub' },
      pnmB: { text: '(He looks at you as if you had said something in Italian.) Give them back? The village? (…) Maria has a hundred, in her shed. Lucreția\'s. She will not have told you. Ask her. And the living: it is in the book, who.', action: (c) => c.setStage('caminSatului', 40), next: 'hub' },
      closed: {
        text: '(He looks at the jars for a long time: Maria\'s hundred in their crates, Floarea\'s six, the priest\'s three, Bebe\'s one with the dust on it.) She counted them. Every year, for Lucreția. (He takes out the Jar Ledger and a pencil, and draws a line under the last page, very straight, along the edge of his bag.) Closed. Tell Gogu: the jars are home. Tell him to come down, and to bring the boys. Cip-Cip needs hands. He has needed hands since 1998.',
        action: (c) => { c.set('ledgerClosed'); c.rep('pantelimon', 10); },
        next: 'hub',
      },
      plmA: {
        text: '(He looks at you for a long time.) For the Pătlăgeni. (…) The boys would collect for the Mayor\'s wife now, from people who owe nobody anything. And what would the family give an old man for that? (…) Make me director again. Of the cămin. With a stamp. I want to sign something, before I die, with a title under my name.',
        action: (c) => c.set('pantelimonFamily'),
        next: 'hub',
      },
      bon: { text: 'The receipt. (He is a brother of the Onion: he knows what the till prints.) Then they go back. The full ones. The empty ones are mine; the receipt will agree. The receipt always agrees with the one who waited.', action: (c) => c.set('pantiReceipt'), next: 'hub' },
    },
  });

  // ================================================================ THE GANG SETTLED: the honest road
  add(D, 'bula', { q: 'caminSatului',
    front: [
      { text: 'I want to file a complaint about the jars.', cond: (c) => gs('caminSatului', 20)(c) && !c.has('plangere'), next: 'plang1' },
      { text: 'The complaint, signed by three of the people robbed.', cond: (c) => gs('caminSatului', 20)(c) && c.has('plangere') && (c.flag('plangereSigs') || 0) >= 3, next: 'plang2' },
    ],
    nodes: {
      plang1: { text: 'A complaint! (He stands up, which he does twice a year.) Form 3-C, Plângere Penală: a copy for me and a copy for the copy. Signed by the injured parties. Three injured parties make a crime; two make a quarrel; one is a grandmother.', action: (c) => c.give('plangere'), next: 'hub' },
      plang2: { text: '(He reads it twice, and a third time upside down, for the pleasure of it.) Three signatures. A crime. (…) Saturday, at six in the evening, a meeting of the village, in the cămin. I bring Moș Pantelimon. The gendarmes bring Gogu and his boys from the cave: they like a walk in the forest, and I have a cousin.', action: (c) => { c.take('plangere'); c.setStage('caminSatului', 30); }, next: 'hub' },
    },
  });
  for (const [id, line] of [
    ['floarea', '(She signs in capitals, pressing so hard the paper tears a little.) There. FLOAREA. Put «six».'],
    ['leni', '(She signs with the shop\'s pencil, on the counter.) Leni, Magazin Mixt. Put «two jars» and «one window».'],
    ['veta', '(She signs with a hand like an onion skin.) Veta. For the garlic. And for the road home.'],
    ['geta', '(She signs, and reads Floarea\'s signature above hers, and signs again, bigger.) Geta. The silver lid.'],
    ['ileana', '(She signs slowly.) Ileana. For the funeral. Mine.'],
  ]) {
    add(D, id, { q: 'caminSatului',
      front: [{ text: 'Will you sign a complaint about the jars?', cond: (c) => gs('caminSatului', 20)(c) && c.has('plangere') && !c.flag('plangere_' + id) && (c.flag('plangereSigs') || 0) < 3, next: 'plangSign' }],
      nodes: { plangSign: { text: line, action: (c) => { c.set('plangere_' + id); c.inc('plangereSigs'); }, next: 'hub' } },
    });
  }
  // the jars the living owe him (the ledger), given back
  const OWED = [
    ['floarea', 'six jars, from 1983', '1983. The contest at the cămin. (She is quiet for a moment.) I won it — with my own zacuscă, in Lucreția\'s jars. Hers were the good jars; the lids closed like a door. (She comes back from the summer kitchen with six, washed.) Tell him I am sorry it took forty-three years. Tell him the contest was fair. The jars were not.'],
    ['leni', 'two jars, 1979, «for the window»', 'For the window of the shop: I put them there full, with a price nobody could pay, so the window looked rich. (She takes two empty jars down from the top shelf.) Empty since 1984. They looked rich anyway. Give them to him.'],
    ['veta', 'two jars, 1966, «at Easter»', 'Easter. (She counts on her fingers, and gives up.) Sixty Easters. Every Easter I meant to, and then it was Easter. (Two jars from under the bed, wrapped in the newspaper of 1967.) Tell him Christ is risen. He will understand.'],
    ['haralambie', 'three jars, 1975, «for the agape»', 'I blessed them. (He looks at the ceiling.) I did not bring them back. In fifty years a priest forgets one half of a sentence. (Three jars, from the sacristy.) Tell Pantelimon: blessed, and returned. Twice blessed, now.'],
    ['bebe', 'one jar, 1991, «for the opening of the inn»', 'The opening of the Golden Jar: Lucreția brought zacuscă for the first table. (He takes the jar with the dust on it from the shelf behind the bar.) I kept it for the anniversary. Every year I forget the anniversary. Tell him the inn remembers.'],
  ];
  for (const [id, what, line] of OWED) {
    add(D, id, { q: 'caminSatului',
      front: [{ text: `Moș Pantelimon's book says you owe him ${what}.`, cond: (c) => gs('caminSatului', 40)(c) && !c.flag('owed_' + id), next: 'owed' }],
      nodes: { owed: { text: line, action: (c) => { c.set('owed_' + id); c.inc('owedBack'); }, next: 'hub' } },
    });
  }
  // Mitică and Tache: neither gives first; whoever is asked second gives first, so as to have given first
  for (const [id, other] of [['mitica', 'tache'], ['tache', 'mitica']]) {
    add(D, id, { q: 'caminSatului',
      front: [{ text: 'Moș Pantelimon\'s book says you owe him a jar, from 1998.', cond: (c) => gs('caminSatului', 40)(c) && !c.flag('owed_mt'), next: 'owedMT' }],
      nodes: {
        owedMT: {
          text: (c) => (c.flag('mtWait_' + other)
            ? `${other === 'tache' ? 'Tache' : 'Mitică'} is waiting for me to give first? (He goes red.) Then I give FIRST. (He fetches a jar.) Here. Mine first. And tell him: two. (He fetches another.) Two. So he has to give three.`
            : `1998. The year of the fence. (He looks at ${other === 'tache' ? 'Tache\'s' : 'Mitică\'s'} house.) Has he given his? …No? Then I wait. I have waited since 1998; I am good at it.`),
          action: (c) => { if (c.flag('mtWait_' + other)) { c.set('owed_mt'); c.inc('owedBack'); } else c.set('mtWait_' + id); },
          next: 'hub',
        },
      },
    });
  }
  add(D, 'maria', { q: 'caminSatului',
    front: [{ text: 'Lucreția\'s hundred jars, in your shed…', cond: (c) => gs('caminSatului', 40)(c) && !c.flag('mariaJarsBack'), next: 'jars100' }],
    nodes: {
      jars100: {
        text: (c) => `(She takes off her glasses.) So you read the book. Lucreția gave me those hundred jars in October 1998, the week she died. «Give them back to Panti when he stops counting,» she said. He never stopped counting, so I never gave them back. (She stands up.) Tell him he can have them. Tell him I counted them every year, for her. One hundred.${c.G.achievements?.counted100 ? ' You counted them too; I saw you. You got the same number. Good.' : ''}`,
        action: (c) => { c.set('mariaJarsBack'); c.rep('maria', 5); },
        next: 'hub',
      },
    },
  });

  // ================================================================ THE GANG SETTLED: the corrupt road
  add(D, 'rodica', { q: 'depozitul',
    front: [
      { text: 'There is a depot of stolen jars in the cellar of the cămin.', cond: gs('depozitul', 10), next: 'dep1' },
      { text: 'Gogu and his grandfather say yes.', cond: (c) => gs('depozitul', 20)(c) && !!c.flag('goguFamily') && !!c.flag('pantelimonFamily'), next: 'depA' },
    ],
    nodes: {
      dep1: {
        text: '(She stops counting.) The cămin. The one my husband renovates every year. (…) A gang that collects by list. Dear, we HAVE lists. (She smiles like the till.) Two ways. The gang works for the family: the same handcart, our list, the jars to the back door of the Șapca, and Tinel puts new labels on them. Or my husband catches the thieves, the week before the election, in a photograph. People like a mayor who catches thieves. They never ask which thieves.',
        options: [
          { text: 'The gang works for the family.', action: (c) => c.setStage('depozitul', 20), next: 'depChoseA' },
          { text: 'The Mayor catches them, for the photograph.', action: (c) => c.setStage('depozitul', 30), next: 'depChoseB' },
        ],
      },
      depChoseA: { text: 'Good. Gogu will want to hear it from somebody he has hit, and his grandfather will want something for it. Old men always want something. Usually a title.', next: 'hub' },
      depChoseB: { text: 'Good. My husband will tell Bulă. Bulă will hold the lantern; Lili will hold the camera; you will point. You have a good finger for it.', next: 'hub' },
      depA: { text: '(She writes in her ledger.) «Gh. Pantelimon, Director of the Căminul Cultural, with a stamp.» The family is generous with titles: titles are cheap, stamps are free. On Tuesday night the handcart comes to my back door. Tinel will do the labels: «ZACUSCĂ DE CASĂ — ȘAPCA». (She hands you an envelope.) For your trouble. The family remembers.', action: (c) => c.G.roads.finish('depozitul', 'A'), next: 'hub' },
    },
  });

  // ================================================================ THE GANG SETTLED: the third road
  add(D, 'ilarion', { q: 'restul',
    front: [{ text: 'There is a new line on the receipt: «REST: BORCANE x8 ..... ÎNAPOI».', cond: gs('restul', 10), next: 'rest1' }],
    nodes: {
      rest1: {
        text: '(He holds the receipt to the light.) The change. Of course: the receipt always gives the change. Eight full jars, in the crates of the cellar of the cămin. Each goes back to the cellar it walked out of. How — is yours.',
        options: [
          { text: 'At night, unseen, the way they went.', action: (c) => { c.set('restulWay', 'A'); c.setStage('restul', 20); }, next: 'restA' },
          { text: 'By daylight, in person, with the name said out loud.', action: (c) => { c.set('restulWay', 'B'); c.setStage('restul', 20); }, next: 'restB' },
        ],
      },
      restA: { text: 'Then the jars came back by themselves, and the valley will believe it. A miracle is a thing nobody saw. Go at night, from ten to five, and let nobody see you, not even a dog with opinions.', next: 'hub' },
      restB: { text: 'Then everybody knows, and there is nothing left to believe. That is also a way. It is the short way, and the short way is always longer than it looks.', next: 'hub' },
    },
  });
  // by daylight: each jar into the hands it came from
  const HAND = {
    floarea: 'My six — no, one; the others they ate? (She holds it up to the light like a pepper.) Moș Pantelimon. Forty-three years of a jar. (She does not know whether to laugh.) Tell him I would have given it back, if he had asked.',
    leni: 'From the cave to the cellar of the cămin to my counter. (She dusts it.) Moș Pantelimon. Every day he comes in for one bread and looks at the window. Now I know at what.',
    veta: 'My garlic! (She crosses herself.) Pantelimon? Panti? A brother of… (She stops herself.) Of the village. Of the village.',
    ileana: 'My funeral, back. (She pats the lid.) Pantelimon. Well. He is older than me; he will need a funeral before I do. I will lend him this. Full.',
    mitica: 'Mine! (He looks at the label.) Pantelimon? Not Tache? (He is almost disappointed.) …Do not tell Tache it was not Tache.',
    tache: 'Mine! Pantelimon? Not Mitică? (A long silence.) I accused him for a week. (Another.) I will not apologise. I will lend him the ladder in the spring.',
    geta: 'The silver lid! Pantelimon? (She narrows her eyes.) It was Floarea\'s idea. It is always Floarea\'s idea. Even when it is not.',
    bebe: 'Behind my own bar. (He puts it back on the shelf behind the bar, exactly where it was.) Pantelimon, who drinks one țuică a year, on the anniversary of the inn. This year I will pour him two.',
  };
  for (const [id, line] of Object.entries(HAND)) {
    add(D, id, { q: 'restul',
      front: [{ text: 'Your jar — from the cellar of the cămin. Moș Pantelimon\'s grandson took it.', cond: (c) => gs('restul', 40)(c) && c.has('borcanFurat') && !c.flag('restulHand_' + id) && c.hour >= 6 && c.hour < 21, next: 'restHand' }],
      nodes: { restHand: { text: line, action: (c) => { c.take('borcanFurat'); c.set('restulHand_' + id); c.inc('restulHanded'); }, next: 'hub' } },
    });
  }
}
