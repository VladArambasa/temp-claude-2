// What Benzinăria lui Petrișor brings to the talk of the valley: Petrișor himself (petrol, coffee,
// Lozul cel Mare and Roșiitas — Caritas, with tomatoes), the three who already put money in, the
// four with money under the mattress, the county on the telephone; and Costel and Ionel, for the
// engine of the Dacia. applyBenzDialogues() is called by dialogues.js, after the story's.
import { G } from '../game.js';
import { rosOpen, rosUnpaid, rosInvested, rosDeposit, rosCollect, rosReport, rosBecomeAgent } from '../systems/benzinarie.js';
import { ROS_MARKS } from './questsBenz.js';
import { dayName } from './questsStory.js';

const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const wd = () => day() % 7;                      // Friday is 4
const lei = (n) => Math.round(n).toLocaleString('en-US') + ' lei';
const pick = (a) => a[Math.floor(Math.random() * a.length)];

// ---------------------------------------------------------------- Petrișor
const FRIDAY = [
  '(He looks at the register for a long time.) Friday, chief. The tranches come on Fridays. This week the tomato market was… (he makes a wave with his hand) …a wave. Friday.',
  'Friday! Definitely Friday. The tomatoes are not ripe yet, and you cannot hurry a tomato, chief. Friday.',
  'Chief, chief. (A hand on your shoulder, heavy, smelling of petrol.) The second tranche is the biggest; that is why it takes the longest. Friday.',
  'The bank says Friday. Relu says Friday. Petrișor says Friday. Three people cannot all be wrong, chief.',
  'There was frost on the plateau — (he coughs) — in the market. Frost in the market. Friday.',
];
function collectText() {
  const r = F().rosLast || {};
  if (r.kind === 'none' || !r.kind) return 'Your money, chief? (He runs a finger down the register, twice.) You have nothing in Roșiitas. Not yet. (He smiles.) Not yet.';
  if (r.kind === 'early') return `Three days, chief, three days! Your money is still on the vine. The first tranche is ${r.next === day() + 1 ? 'tomorrow' : r.next === day() ? 'today, this evening' : `on ${dayName(r.next)}`}.`;
  if (r.kind === 'paid') {
    return r.agent
      ? `(He counts it out of the safe, not the till, without being asked.) ${lei(r.paid)}, partner: double, as written. Agents are always paid — that is how there are agents.`
      : `(He opens the till, counts, licks his thumb, counts again.) ${lei(r.paid)}: double, as written. (He holds the notes up to the light one by one, as if he were checking them, or saying goodbye to them.) Tell everybody, chief. Tell them Petrișor pays.`;
  }
  if (wd() === 4) return 'Today? Today is Friday, yes, chief — but on Fridays the money goes, it does not come. Next Friday. (He looks at the road, the way Relu\'s car comes.)';
  return pick(FRIDAY);
}
// (an honest «rosiitas» failed by the oath to Iuga does not shut the agent's door: only one finished)
const agentOffer = (c) => rosOpen() && !F().rosAgent && !c.succeeded('rosiitas') && !c.done('rosiitasAgent') && (c.side() === 'plm' || c.corrupt() >= 30);
const invest = (n) => ({ text: `${n === 250000 ? 'A quarter of a million' : n === 100000 ? 'A hundred thousand' : 'Fifty thousand'}. (${lei(n)})`, cond: (c) => c.money() >= n, action: () => rosDeposit(n), next: 'rIn' });

export const PETRISOR_TREE = {
  bye: 'See you, Petrișor.',
  start: 'hub',
  nodes: {
    hub: {
      hub: true,
      text: () => (F().rosClosed
        ? ['(A paper seal with the stamp of the county runs across the Roșiitas desk.) Petrol, coffee, scratch cards, chief. Nothing that multiplies any more. Not even me.', 'Petrol, coffee, Lozul cel Mare. The honest things. (He looks at the sealed desk.) Mostly honest.']
        : F().rosAgent
          ? ['Partner! Agent number two! (He winks with his whole face.) What will it be?', '(He lowers his voice.) The Friday envelope is fat this week, partner. Fat. What can I do for you?']
          : ['Benzinăria lui Petrișor: the last before the tunnel, and the first after it! Petrol, coffee, scratch cards — and, between us, chief, the investment of the century.', '(He wipes his hands on a rag that makes them dirtier.) Chief! What will it be? Petrol, a Lozul cel Mare, a coffee? Roșiitas?', 'Petrișor, at your service. At this pump since 1983, since before the tunnel fell the first time.']),
      options: [
        { id: 'shop', text: 'Let me see what you sell.', action: (c) => c.shop('petrisor') },
        { id: 'loz', text: 'A lottery ticket: Lozul cel Mare. (10,000 lei)', cond: (c) => c.money() >= 10000, action: (c) => { c.pay(10000); c.give('lozRazuit', 1); }, next: 'loz' },
        { id: 'coffee', text: 'A coffee from the machine. (5,000 lei)', cond: (c) => c.money() >= 5000, action: (c) => { c.pay(5000); c.give('cafeaAutomat', 1); }, next: 'coffee' },
        // asked once: after that you know what it is (and the quest is running, finished, or closed)
        { id: 'rWhat', text: 'What is this Roșiitas on all your posters?', cond: () => rosOpen() && !F().rosAgent && !G.quests?.state.rosiitas, next: 'rWhat' },
        { id: 'rInvest', text: 'I want to put money into Roșiitas.', cond: () => rosOpen(), next: 'rInvest' },
        { id: 'rCollect', text: () => `I have come for my Roșiitas money. (${lei(rosInvested())} in)`, cond: () => rosOpen() && rosUnpaid().length > 0, next: 'rCollect' },
        { id: 'rWhere', text: 'Where does the money go, exactly?', cond: () => rosOpen(), next: 'rWhere' },
        { id: 'agent', text: 'You need agents, Petrișor? I know people with money under the mattress.', cond: agentOffer, next: 'agent1' },
        { id: 'agentDone', text: 'Four new depositors: Mitică, Tache, Tanti Geta and Domnul Sandu.', cond: (c) => c.active('rosiitasAgent') && c.quest('rosiitasAgent') === 20, next: 'agentDone' },
        { id: 'dacia', text: 'Costel\'s Dacia needs a battery and a canister of petrol.', cond: (c) => c.active('daciaDrum') && !c.flag('daciaRuns') && !(c.has('acumulator') && c.has('canistraBenzina')), next: 'dacia' },
        { id: 'petrol', text: 'Do you have petrol?', next: 'petrol' },
        { id: 'pump', text: 'Can I fill up the Dacia here?', cond: (c) => !!c.flag('daciaRuns'), next: 'pump' },
        { id: 'last', text: 'Why «the last petrol station before the tunnel»?', next: 'last' },
        { id: 'closed', text: 'What happened to Roșiitas?', cond: () => !!F().rosClosed, next: 'closed' },
      ],
    },
    loz: { text: '(He tears one off the strip with a flourish, like a magician who has seen better days.) Lozul cel Mare! Scratch it with a coin, chief, not with your nail: the nail is bad luck. Also, it hurts. (Scratch it from your bag.)', next: 'hub' },
    coffee: { text: '(He presses the button. The machine thinks about it, drops a cup, thinks again, and pours.) Three sugars. It only does three sugars. It was made in 1991, when people needed them.', next: 'hub' },
    rWhat: {
      text: 'Roșiitas! (He lowers his voice, which only makes it louder.) The mutual aid game of the tomato, chief. Like in Cluj in \'92 — but Caritas had nothing behind it except paper, and paper does not grow. Behind Roșiitas there are tomatoes, and tomatoes ripen. You put money in here, with me — authorised agent, it says so on the wall — and in three days you take out double. That is the first tranche. Then every Friday, more: eight times, in all. Moș Pantelimon took out double. Ask him.',
      action: (c) => { if (c.side() !== 'plm' && !F().rosAgent && !c.active('rosiitas') && !c.done('rosiitas') && !G.quests.isFailed?.('rosiitas')) c.startQuest('rosiitas'); },
      options: [
        { text: 'Eight times? That is Caritas.', next: 'rCaritas' },
        { text: 'How do I put money in?', next: 'rInvest' },
        { text: 'I will think about it.', next: 'hub' },
      ],
    },
    rCaritas: { text: 'Caritas! (He laughs; then he stops laughing.) Caritas fell, chief, because there was nothing behind it but one man from Cluj. Behind Roșiitas there is a whole plateau of tomatoes — (he stops again) — I mean the market. The tomato market. It is very big. Pantelimon: double. Bebe: double. Ask them.', next: 'hub' },
    rInvest: {
      text: () => (F().rosAgent ? 'For you, partner, the agent\'s terms: the same as everybody\'s, except that you are paid. How much?' : 'How much, chief? The minimum is fifty thousand. There is no maximum. There has never been a maximum.'),
      options: [invest(50000), invest(100000), invest(250000), { text: 'Not today.', next: 'hub' }],
    },
    rIn: { text: () => `Written in the register, chief: ${lei(F().rosLastIn || 0)}, today, your name. (He writes it slowly, in capitals, and taps it twice with the pencil.) In three days come for the first tranche — on ${dayName(day() + 3)}. Double. The tomato pays on time.`, next: 'hub' },
    rCollect: { action: () => { F().rosLast = rosCollect(); }, text: () => collectText(), next: 'hub' },
    rWhere: { text: 'To the market, chief. Through the bank — Bank-Cor, Domnul Relu, a very correct man, he comes for it himself on Friday evenings — and from the bank to the head office. (He waves at the mountains in the west, where there is no market of any kind.) That way. Do not worry about the money. The money knows where it is going.', next: 'hub' },
    agent1: {
      text: '(He looks at you for a long time; then at the door; then he closes it, although it is glass.) An agent. Ten lei in every hundred your people put in, paid on the spot, and your own deposits paid every time: agents are always paid. That is the whole secret, chief — the ones who bring the next ones are always paid. I have four names for you, people with money under the mattress. Nea Mitică and Nea Tache: sell to one, and the other puts in more, out of spite. Tanti Geta. And Domnul Sandu, back from Italy.',
      options: [
        { text: 'Deal. Write me down: agent number two.', action: (c) => { rosBecomeAgent(); c.corrupt(5); }, next: 'agent2' },
        { text: 'No. Not my neighbours.', next: 'hub' },
      ],
    },
    agent2: { text: '(He writes «AGENT NR. 2» in the register, under «AGENT NR. 1: PETRIȘOR», and draws a little tomato beside it.) Welcome to the family, chief. Tell them about Pantelimon\'s double. Never say «pyramid». If anybody says «Caritas», say «tomatoes», and change the subject.', next: 'hub' },
    agentDone: {
      action: (c) => { F().rosScam = true; c.complete('rosiitasAgent'); },
      text: 'Four! (He writes them into the register in capitals and kisses the pencil.) Mitică, Tache, Geta, Sandu: a million three hundred and fifty thousand, in one week. Doamna — the head office will hear your name, chief. (He counts notes out of the safe.) The bonus. And this Friday, the envelope is fat.',
      next: 'hub',
    },
    dacia: {
      text: 'Costel\'s Dacia? On the road? (He takes off his cap.) I sold her her first litre in 1983, chief. A battery: two hundred and twenty thousand, charged — the green eye says so. It is on the shelf. Petrol is not on the shelf: petrol is on Saturday. It comes in the pipes at ten; the queue starts at six; at three, finished. A canister, ten litres, ninety thousand, on your turn. And when she runs, bring her to the pump on a Saturday: nine thousand a litre, the price on the board since 1998.',
      options: [{ text: 'Show me the shelf.', action: (c) => c.shop('petrisor') }, { text: 'Later.', next: 'hub' }],
    },
    petrol: {
      text: () => {
        const q = G.petrolQueue?.plan?.(), h = G.clock?.hours ?? 12;
        if (q && h >= 10 && h < 15) return q.player?.s === 'serve' ? 'Petrol? It is your turn, chief! The red pump. Ten litres a canister, ninety thousand; or bring the Dacia alongside.' : 'Today, chief, yes, today! In the pipes since ten. But there is the queue: everybody has a canister and everybody was here first. The end of it is at the back.';
        if (q && h < 10) return 'At ten, chief! It comes in the pipes at ten! Since six they are waiting, look at them: Pantelimon first, as always, and Mitică and Tache arguing who is second. Get in the queue. At the back.';
        return 'Petrol? (He laughs, and then he sees you mean it.) On Saturday, chief. Once a week, it comes in the pipes at ten. The queue starts at six, and at three it is finished, whoever is left goes home. Bring a canister and a lot of patience. Pantelimon brings a chair.';
      },
      next: 'hub',
    },
    pump: { text: 'On a Saturday, chief, on your turn: drive her up beside the red pump — close, the hose is from 1983 too — and fill her up: nine thousand a litre, I watch the drums. Not before your turn: the queue would eat us both. And no smoking. (He points at the sign. He is holding a cigarette. He puts it behind his ear.)', next: 'hub' },
    last: { text: 'Because of the tunnel, chief. Before the tunnel you can still change your mind. After it there is no petrol until Cucuieții din Deal, and in Cucuieții din Deal the petrol is dearer and the people are worse. (He leans on the counter.) I have been here since 1983. The tunnel has fallen four times. The pump, never.', next: 'hub' },
    closed: {
      text: () => (F().rosReportedBy === 'prefectura'
        ? '(He takes off his cap and looks into it.) The Prefecture came, chief: two men in a Logan, with a seal, a stamp and the Garda Financiară. They took the safe, and they gave back four lei in ten to everybody in the book. Four in ten! In 1994, from Caritas, people got nothing. (He puts the cap back on.) So it was better than Caritas. I always said so.'
        : '(He takes off his cap and looks into it.) The county came, chief. Not Bulă: the county, in two cars, with a seal. They opened the safe, counted it twice, and gave everybody four lei in ten. The rest was already on the plateau, and the plateau does not open its gate to the county. (He puts the cap back on.) Four in ten. In 1994, from Caritas, people got nothing. So: better than Caritas. I always said so.'),
      next: 'hub',
    },
    bye: { text: ['Drive carefully, chief. Or walk carefully: mostly, people walk.', 'Come back! The rack is full and the coffee is hot. One of those is true.'], end: true },
  },
};

// ---------------------------------------------------------------- the three who already put money in
const WITNESS = {
  pantelimon: {
    ask: 'Have you put money into Roșiitas, Moș Pantelimon?',
    said: 'Roșiitas? (He brightens, and then he doesn\'t.) I put in my pension, three months of it, in the spring. Three days later Petrișor gave me double — six hundred thousand, in my hand, in notes. So I put it all back. And my brother\'s pension. And the money for my coffin, the one with the handles. Since then: «Friday». Every Friday, «Friday». (He looks at his hands.) The first time he paid me so fast. As if the money were ready on the counter. As if somebody had just brought it in.',
    after: 'Four lei in ten! (He takes your hand in both of his.) I got the coffin back. Not the handles — but the coffin. The handles I will make myself. I am ninety-one: I have nothing but time, and now a coffin.',
  },
  lenuta: {
    ask: 'Tanti Lenuța, have you put money into Roșiitas?',
    said: 'The money for Florica\'s shoes. A hundred and fifty thousand, on a Monday. (She moves the bags from one hand to the other.) That same afternoon Nea Bebe came out of the kiosk with a handful of notes, laughing: paid double. I know those notes. They were mine. I keep my money in the bag with the onions, so nobody steals it, and the onion stays in the money. Nea Bebe\'s money smelled of my onions. (She lifts the bags again.) Florica has no shoes. «Friday», Petrișor says.',
    after: 'Four lei in ten. (She opens her purse: it smells of onions, and a little of money.) Sixty thousand. Florica will have shoes — one pair, not the ones she wanted. She will complain about them for a year. That is the best kind of shoes.',
  },
  bebe: {
    ask: 'Nea Bebe, have you put money into Roșiitas?',
    said: '(He polishes the same glass for a long time.) The takings of the Golden Jar: one million two hundred thousand. They paid me back nine hundred thousand, once, and I did not ask from where; you do not ask a banknote where it slept. (He puts the glass down.) Since then, «Friday». And every Friday, at closing time, Relu of the bank goes to Petrișor\'s with an empty bag, comes out with a full one, and drives off — west, up the monastery road. There is no tomato market up the monastery road. There is the monastery, and the mountain, and behind the mountain, they say, somebody very old who likes tomatoes.',
    after: '(He pours two glasses of țuică and pushes one across to you.) Four in ten of what was left. It is not the inn, but it is the roof of the inn. The Golden Jar drinks to you — once. Then you pay, like everybody.',
  },
};

// ---------------------------------------------------------------- the four with money under the mattress
const MARK = {
  mitica: (c) => (c.flag('rosSold_tache')
    ? 'Tache put in four hundred? (He goes red, then purple, then the colour of his walnut tree in October.) I have three. Three hundred thousand, from the jar under the bed, smelling of naphthalene. Write it bigger than his. In capitals.'
    : 'Double in three days? (He looks over the fence at Tache\'s house.) Has he put in? …No? Then I put in first. (He fetches a jar from under the bed: banknotes rolled tight, smelling of naphthalene.) Three hundred thousand. Write me down first, in capitals. And do not tell Tache. …Tell Tache.'),
  tache: (c) => (c.flag('rosSold_mitica')
    ? 'Mitică put in three hundred? (He counts out four hundred thousand on the fence post, where Mitică can see it.) Four hundred. Write four hundred. Mitică must not be richer than me, not even in tomatoes.'
    : 'Has Mitică put in? …No? (He looks at the fence for a long time.) Then I put in four hundred thousand, and when he hears, he will burst. Write me down first. In capitals, and underline it.'),
  geta: () => 'Has Floarea put money in? (A slow smile.) No? Then I put in. A hundred and fifty thousand, in small notes: the money from the jam. When it is eight times, I buy a jar bigger than hers and put it in my window, facing her window.',
  sandu: () => 'Twelve years I sent money home from Italy, by Western Union, and it went into the road, and the road went into the Mayor. Tomatoes, at least, you can see. (He signs for half a million with his pen from Milan.) Do not tell my wife it was half a million. Tell her it was tomatoes.',
};

// ---------------------------------------------------------------- the tools
function push(D, id, opts, nodes) {
  const T = D[id];
  if (!T?.nodes?.hub || !Array.isArray(T.nodes.hub.options)) { console.warn('benz dialogue: no hub', id); return; }
  T.nodes.hub.options.push(...opts);
  Object.assign(T.nodes, nodes);
}

export function applyBenzDialogues(D) {
  D.petrisor = PETRISOR_TREE;

  // ================================================================ Roșiitas: the three who put money in
  for (const [id, w] of Object.entries(WITNESS)) {
    push(D, id, [
      { id: 'rosAsk', text: w.ask, cond: (c) => c.active('rosiitas') && c.quest('rosiitas') === 10 && !c.flag('rosHeard_' + id), next: 'rosSaid' },
      { id: 'rosAfter', text: 'Roșiitas is sealed. Did you get anything back?', cond: () => !!F().rosClosed, once: true, next: 'rosAfter' },
    ], {
      rosSaid: { text: w.said, action: (c) => c.set('rosHeard_' + id), next: 'hub' },
      rosAfter: { text: w.after, next: 'hub' },
    });
  }

  // ================================================================ Roșiitas: the four with money under the mattress
  for (const [id, amount] of ROS_MARKS) {
    push(D, id, [
      { id: 'rosSell', text: 'Have you heard of Roșiitas? Double in three days, eight times in all.', cond: (c) => c.active('rosiitasAgent') && c.quest('rosiitasAgent') === 10 && !c.flag('rosSold_' + id), next: 'rosSell' },
    ], {
      rosSell: {
        text: (c) => MARK[id](c),
        action: (c) => {
          if (c.flag('rosSold_' + id)) return;
          c.set('rosSold_' + id);
          (F().rosMarks || (F().rosMarks = [])).push([id, amount]);
          c.addMoney(amount / 10);
          c.corrupt(3);
          c.notify(`${c.npc.name} puts ${lei(amount)} into Roșiitas. Your commission: <span class="hl">${lei(amount / 10)}</span>.`);
          c.G.audio?.play('page');
        },
        next: 'hub',
      },
    });
  }

  // ================================================================ 22-22-22 and the Prefecture: reporting it
  const canReport = (c) => !F().rosClosed && !F().rosAgent && (c.active('rosiitas') || c.has('registruRosiitas'));
  {
    const T = D.phone_police;
    T.nodes.hub.options.unshift({ id: 'rosReport', text: 'I want to report a fraud: Roșiitas, at Benzinăria lui Petrișor. A pyramid.', cond: canReport, next: 'rosReport' });
    T.nodes.rosReport = {
      text: (c) => (c.has('registruRosiitas')
        ? '(A cup is put down at the other end.) A pyramid? With a register — deposits on the left, payouts on the right, and the payouts are the deposits? (Pages being turned: not yours; his, for courage.) Caritas again, with tomatoes. We are sending the county, citizen. Not Bulă: the county, in two cars. The safe will be sealed, and what is in it given back, as far as it goes. And the rest? …Bank-Cor. Of course. Everything in your valley goes through Bank-Cor, like the river.'
        : 'A fraud? At a petrol station? (A long sigh, on a county salary.) Everything is a fraud, citizen. Bring us paper: a register, a receipt, the agent\'s own hand. «It sounds like Caritas» is not a crime. Caritas itself was not a crime, for three years.'),
      action: (c) => { if (c.has('registruRosiitas')) rosReport('police'); },
      end: true, endText: '(Hang up.)',
    };
  }
  {
    const T = D.phone_prefectura;
    T.nodes.hub.options.unshift({ id: 'rosReport', text: 'There is a pyramid in Borcanu de Jos: Roșiitas, at the petrol station.', cond: canReport, next: 'rosReport' });
    T.nodes.rosReport = {
      text: (c) => (c.has('registruRosiitas')
        ? '(The typing stops.) A pyramid, with a register in the agent\'s own hand, and a note from the beneficiary in red ink. (The typing starts again, faster than it has ever typed.) The Prefecture is sending the Garda Financiară and a man with a seal. What is in the safe goes back to the depositors, four lei in ten, as far as it goes. The beneficiary… «Tanti M., Platou». (A pause.) We know the plateau, citizen. Nobody from the county has been up there since 1947. Nobody came back with a stamp.'
        : 'A pyramid? The Prefecture needs paper, citizen: a register, a contract, the agent\'s name in his own hand. The Prefecture does not act on rumours. It only starts them.'),
      action: (c) => { if (c.has('registruRosiitas')) rosReport('prefectura'); },
      end: true, endText: '(Hang up.)',
    };
  }

  // ================================================================ COSTEL: a heart for the Dacia
  {
    const T = D.costel;
    if (T.nodes.daciaDone) T.nodes.daciaDone.next = 'run0';
    const after = T.nodes.daciaAfter;
    if (after) {
      const old = after.text;
      after.text = (c) => (c.flag('daciaRuns') ? 'Every morning I say good morning to her, and now she answers: brrrm. (He wipes his eyes with an oily rag.) It is the petrol fumes.' : typeof old === 'function' ? old(c) : old);
    }
  }
  push(D, 'costel', [
    { id: 'daciaRun', text: 'Could she run again — with an engine?', cond: (c) => c.done('fourWheels') && !c.active('daciaDrum') && !c.done('daciaDrum'), next: 'run0' },
    { id: 'daciaEngine', text: 'About the engine for the Dacia…', cond: (c) => c.active('daciaDrum') && (c.quest('daciaDrum') === 10 || (c.quest('daciaDrum') === 20 && !(c.has('acumulator') && c.has('canistraBenzina')))), next: 'runWait' },
    { id: 'daciaInstall', text: 'The engine is in your yard, and I have the battery and the petrol.', cond: (c) => c.active('daciaDrum') && c.quest('daciaDrum') === 20 && c.has('acumulator') && c.has('canistraBenzina'), next: 'install' },
    { id: 'daciaHow', text: 'How do I drive her?', cond: (c) => !!c.flag('daciaRuns'), next: 'howDrive' },
    { id: 'otherCars', text: 'And the other cars in the village — do they run?', cond: (c) => !!c.flag('daciaRuns') || c.done('fourWheels'), next: 'otherCars' },
  ], {
    run0: {
      text: '(He stands back and looks at her for a long time, wiping his hands.) You know… she could run. Not for dignity: for real. The U-650 in the field west of the road — the tractor of the old cooperative — has an engine. A tractor engine, yes, but it fits: I measured it in 1997, with string. Take it out — you have my toolbox — and Ionel\'s Fulger can bring it here on the cart. Then a battery from Petrișor, by the bridge, and a canister of petrol — on a Saturday, in the queue, like everybody. Bring me those, and I give her a heart.',
      options: [
        { text: 'Let\'s give her a heart.', action: (c) => { if (!c.active('daciaDrum') && !c.done('daciaDrum')) c.startQuest('daciaDrum'); }, next: 'hub' },
        { text: 'Another time.', next: 'hub' },
      ],
    },
    runWait: {
      text: (c) => {
        const f = F(), need = [];
        if (!f.engineOut) need.push('the engine out of the U-650 — four bolts, and a fifth that is not there');
        else if (!f.engineBrought) need.push('the engine brought here — Ionel and Fulger, for oats');
        if (!c.has('acumulator')) need.push('a battery from Petrișor');
        if (!c.has('canistraBenzina')) need.push('a canister of petrol from Petrișor');
        return need.length ? `Still missing: ${need.join('; ')}. She is patient. She has been patient since 2003.` : 'Everything is here. Then why are we talking? Give.';
      },
      next: 'hub',
    },
    install: {
      action: (c) => {
        c.take('acumulator'); c.take('canistraBenzina');
        c.set('daciaRuns');
        const d = F().dacia || (F().dacia = {});
        d.fuel = 10;
        // her key, with a rag tied to it (entities/car.js: every car in the valley wants its key)
        if (!c.has('cheieDaciaCostel')) { c.give('cheieDaciaCostel'); F().daciaKeyGiven = true; }
        G.dacia?.park(G.world?.costelGate);              // pushed out of her corner, to the gate, nose to the road
        c.time(2);
        c.setStage('daciaDrum', 30);
        setTimeout(() => c.G.audio?.play('busEngine'), 400);
      },
      text: '(Two hours. One wrench, a great deal of wire, a crowbar for the engine and a kiss for the battery; at the end, the cigarette from behind his ear, smoked, for the ritual. Then the two of you push her out of her corner to the gate, nose to the road, and he hands you the key.) Now. Turn it. (She coughs twice, like Moș Pantelimon in the morning, and then she runs. Costel cries, and says it is the fumes.) She is yours to drive. I am too old, and I never learnt. Bring her back with petrol in her.',
      next: 'hub',
    },
    howDrive: { text: 'Like a horse, but with pedals. W to go. S to stop, then backwards. A and D to turn — gently, she is old. Space if you must stop now. E to get out, only when she has stopped. Petrol at Petrișor\'s, or the canister: ten litres a canister. And do not drive her into the transformer.', next: 'hub' },
    otherCars: { text: 'Every car in this valley runs, chief. I have had my hands in all of them. What they do not have is their keys — the keys are with the owners: in a wardrobe, in the dowry chest, in a saucer in the bufet. Mitică\'s red one, Floarea\'s yellow one that her son left, Vasile\'s, the Stans\', the Mayor\'s black one, Relu\'s up in Sus, and the police one, God help us. A key is a key. Taking a car without asking is another thing; I did not tell you anything. (He looks at the church.) And on Sundays nobody locks anything.', action: (c) => c.set('carsHint'), next: 'hub' },
  });

  // ================================================================ IONEL: Fulger, for oats
  push(D, 'ionel', [
    { id: 'engine', text: 'Could Fulger pull an engine? The U-650\'s, from the field to Costel\'s.', cond: (c) => c.active('daciaDrum') && !c.flag('engineBrought'), next: 'eng1' },
  ], {
    eng1: {
      text: (c) => (!c.flag('engineOut')
        ? 'An engine? Fulger has pulled a church bell, a piano and the Mayor — to the hospital, in 2015. (He strokes the horse.) But it must be out of the tractor first. Fulger does not do surgery. Take it out — Costel says you have his toolbox — and come back.'
        : 'A hundred and fifty kilos of engine, from the field to Costel\'s yard. (He looks at Fulger. Fulger looks at the field.) Fifty thousand. For the oats. Fulger works for oats; I work for Fulger.'),
      options: (c) => (c.flag('engineOut')
        ? [{ text: 'Fifty thousand. (Pay)', cond: (c2) => c2.money() >= 50000, action: (c2) => { c2.pay(50000); c2.set('engineBrought'); c2.time(1); }, next: 'eng2' }, { text: 'Later.', next: 'hub' }]
        : [{ text: 'I will take it out.', next: 'hub' }]),
    },
    eng2: { text: '(An hour later — Fulger at a walk, Ionel at a walk beside him, the engine on the cart under a blanket like a sleeping relative — the engine of the U-650 is in Costel\'s yard, beside the Dacia.) Fulger did it. Fulger is a hero. Tell everybody. Tell the bus.', next: 'hub' },
  });
}
