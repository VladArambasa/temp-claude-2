// What the valley says about the receipt of prophecy (data/bon.js): Nea Bebe and his till, Moș
// Ilarion and his pen, and the people of the prophecy's own errands — Nea Ilie and his timetable,
// Turbo and his five watches, Domnul Sandu and his twelve metres, Pădurarul Silviu and his
// inventory, Meșterul Aurel and his big ceaun, Dr. Ceapă and his onion. Also the doors the third
// road closes: the PNM, the ring, Doamna Rodica's crates. applyBonDialogues() is called by
// dialogues.js, after the story's and the petrol station's.
import { G } from '../game.js';
import { bonSec, linesLeft, sectionOf, side, BON_FINAL } from './bon.js';

const F = () => G.flags;
const day = () => G.clock?.day ?? 1;
const A = (id) => !!G.achievements?.[id];
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];

function add(D, id, o) {
  const T = D[id];
  if (!T) { console.warn('bon dialogue: no tree', id); return; }
  const hub = T.nodes.hub;
  if (o.front?.length && hub && Array.isArray(hub.options)) hub.options.unshift(...o.front);
  if (o.options?.length && hub && Array.isArray(hub.options)) hub.options.push(...o.options);
  Object.assign(T.nodes, o.nodes || {});
}

// what is still owed on the part in hand, as Nea Bebe reads it off the paper
function owed() {
  const n = bonSec();
  if (n === 8 && !BON_FINAL[side()]) return 'Part eight. (He holds it up: the paper stops half-way, blank.) It waits for you to choose who is paying: the PNM, the old woman on the plateau, or the hermit\'s pen. The till does not choose for you. It is a till, not a priest.';
  const L = linesLeft(n);
  if (!L.length) return 'Nothing. Everything on it is done. Pay it, then.';
  const some = L.slice(0, 3).map((l) => `«${l.p}» — ${l.t}`).join(' ');
  return `Part ${ROMAN[n]}, ${sectionOf(n).ro}: ${L.length === 1 ? 'one line' : L.length + ' lines'} still owed. (He runs a thick finger down the paper.) ${some}${L.length > 3 ? ' And so on. It is all in your journal; the receipt is in your pocket.' : ''}`;
}

export function applyBonDialogues(D) {
  // ================================================================ NEA BEBE: the till of the Magazin Universal «Viitorul»
  add(D, 'bebe', {
    front: [
      { text: 'Your till printed something when I came in.', cond: (c) => c.quest('bon') === 10, next: 'bonCasa2' },
      { text: 'Here: both halves of the receipt.', cond: (c) => c.quest('bon') === 30 && c.has('bonCasa2') && c.has('cosmicReceipt'), next: 'bonFirst' },
      { text: 'Everything on this part of the receipt is done.', cond: (c) => c.quest('bon') >= 40 && !!c.G.bon?.canPay(), next: 'bonPay' },
      { text: 'The receipt is paid. All of it.', cond: (c) => !!c.flag('bonTotal') && c.side() === 'bon' && !c.has('cheiaNu') && !c.flag('endingProphecy'), next: 'bonKey' },
    ],
    options: [
      { text: 'What is left on my receipt?', cond: (c) => c.active('bon') && c.quest('bon') >= 40 && !c.G.bon?.canPay(), next: 'bonLeft' },
      { text: 'The empty jar on the receipt: what does it cost?', cond: (c) => c.side() === 'bon' && c.quest('bon') === 90 && !c.G.inventory.read.has('bookEmptyJar') && !c.has('bookEmptyJar'), next: 'bonJar' },
      { text: 'Why does your till print prophecies?', cond: (c) => !!c.G.quests.state.bon, next: 'bonWhy' },
      { text: 'Has the till been quiet, since?', cond: (c) => !!c.flag('endingProphecy'), next: 'bonAfter' },
    ],
    nodes: {
      bonCasa2: {
        text: '(He holds the paper as if it were a live fish.) It printed this. By itself. It has not printed by itself since 1991, the day I plugged it in: «CLIENT: ÎNTÂRZIAT», it printed then, and I put that one in the drawer, and for thirty-five years nobody was late enough. (He looks at you.) You are late enough. «See Casa 1», it says. Casa 1 was the other till of the Magazin Universal «Viitorul», in the city. Its cashier walked out in 1989, with a receipt in his hand, into our forest. They call him the hermit: Moș Ilarion. Take this to him.',
        action: (c) => { if (!c.has('bonCasa2')) c.give('bonCasa2'); c.setStage('bon', 20); },
        next: 'hub',
      },
      bonFirst: {
        text: '(He staples the two halves together — 1989 on top, today underneath — and feeds the end into the till, which takes it the way a goat takes a sleeve.) Ka-ching. (The till prints. And prints. And stops.) Part one: Borcanu de Jos. (He tears it off and gives it to you.) It is a receipt, Domnule. You pay it, line by line. Everything on it, you do; then you come back to me, I punch it, and it prints the next part. Do not ask me who decides what is on it. The till decides.',
        action: (c) => c.G.bon?.pay(),
        next: 'hub',
      },
      bonPay: {
        text: (c) => {
          const s = c.side();
          const tail = s === 'pnm' ? 'The village has seen you everywhere on it. The village will remember on election day; it remembers everything except its debts.'
            : s === 'plm' ? '(An envelope is on the bar, by your elbow. Nobody brought it.) Doamna Rodica pays by the part. The family keeps accounts.'
              : s === 'bon' ? 'And the change: REST: ZACUSCĂ. (A jar, and some lei.) The receipt pays its customers. I have never seen that, in thirty-five years of tills.'
                : 'The change. (A covrig, and some lei.) The till gives covrigi as change. It did in 1991, too.';
          return `(He punches it without looking at the keys. The till thinks, rattles, and prints the next part.) Paid. ${tail}`;
        },
        action: (c) => c.G.bon?.pay(),
        next: 'hub',
      },
      bonLeft: { text: () => owed(), next: 'hub' },
      bonWhy: { text: 'I bought it in 1991, at the liquidation of the Magazin Universal «Viitorul», with a crate of plastic plates and a portrait of nobody. It prints receipts. Ordinary ones: a beer, a ciorbă, a țuică. And once in thirty-five years, the rest of a prophecy. (He nods at the refrigerator.) The fridge was here before me. The till came after me. Between the two of them, I serve beer.', next: 'hub' },
      bonJar: {
        text: (c) => {
          if (c.flag('bonJarGiven')) return 'You waited. That is the price: RĂBDARE — patience. (From under the till, a book with a white cover and nothing on it.) The Treatise on the Empty Jar. It was in the box with the till, in 1991. I never read it. Nobody can read it: it is mostly empty. Mostly.';
          if (c.flag('bonWaitFrom') != null && !c.flag('bonWaitStarted')) return 'Not yet. An hour is sixty minutes. I counted them for you; you have not waited them.';
          return '??? (He looks at the till, as if it might tell him.) The price of the empty jar is not printed. At the bottom it says: NUMERAR: RĂBDARE — cash: patience. So. Sit. Wait an hour, here, in the inn. (T: wait.) Then ask me again.';
        },
        action: (c) => {
          const f = c.G.flags, now = c.G.clock.abs();
          f.bonWaitStarted = false;
          if (f.bonWaitFrom != null && now - f.bonWaitFrom >= 0.95) { if (!c.has('bookEmptyJar')) c.give('bookEmptyJar'); f.bonJarGiven = true; return; }
          if (f.bonWaitFrom == null) { f.bonWaitFrom = now; f.bonWaitStarted = true; }
        },
        next: 'hub',
      },
      bonKey: {
        text: '(He reaches under the till without looking, the way you reach for the light switch in your own house.) TOTAL: ÎNTUNERIC. Darkness. It always meant the cellar. (A big iron key, with a cardboard tag on it: NU.) My grandfather\'s grandfather put that hatch there, before the inn, before the village. He said: «When a man comes from the city, late, with the receipt paid, give him this. Before that: nu.» (He puts the key on the bar.) Go down. I will mind the till.',
        action: (c) => { if (!c.has('cheiaNu')) c.give('cheiaNu'); },
        next: 'hub',
      },
      bonAfter: { text: 'Quiet. A beer, a ciorbă, a țuică. (He pats it.) Sometimes, at night, it prints «REVENIȚI!» — come back — and nothing else. I keep those. I have a drawer.', next: 'hub' },
    },
  });

  // ================================================================ MOȘ ILARION: Casa 1, and the customer's signature
  add(D, 'ilarion', {
    front: [
      { text: 'Nea Bebe\'s till printed this. It says: see Casa 1.', cond: (c) => c.quest('bon') === 20 && c.has('bonCasa2'), next: 'bonCasa1' },
      // (the other half, lost or sold before it was a half: there is always another one in the sock)
      { text: 'I no longer have your receipt, Moș Ilarion. The other half.', cond: (c) => c.quest('bon') === 30 && !c.has('cosmicReceipt'), next: 'bonAgain' },
    ],
    options: [
      { text: 'What does the receipt say now?', cond: (c) => c.quest('bon') >= 40 && c.active('bon'), next: 'bonRead' },
      { text: 'Where does the customer sign?', cond: (c) => c.quest('bon') >= 40 && c.active('bon') && !c.side(), next: 'bonSign1' },
      { text: 'It is paid. All of it.', cond: (c) => !!c.flag('bonTotal') && !c.flag('endingProphecy'), next: 'bonPaidH' },
    ],
    nodes: {
      bonAgain: {
        text: '(He takes another one out of the sock. There is always another one in the sock.) It prints the same thing every time I look at it. Thirty-seven years. Here. Take it to Bebe, with his half, and do not lose the future twice.',
        action: (c) => { if (!c.has('cosmicReceipt')) c.give('cosmicReceipt'); },
        next: 'hub',
      },
      bonCasa1: {
        text: '(He reads it. Then he takes out his own — from inside his coat, from inside a plastic bag, from inside a sock — and holds the two side by side, and his hands shake.) Casa 1. Casa 2. The same paper. The same ink. The same customer: «from the city, late». (He looks at you.) Thirty-seven years I have thought about who that would be. I thought he would be taller. Take mine too. Take them both to the till that is still printing, and pay. Everything. The receipt is never wrong; only late.',
        action: (c) => { if (!c.has('cosmicReceipt')) c.give('cosmicReceipt'); c.set('gotReceipt'); c.setStage('bon', 30); },
        next: 'hub',
      },
      bonRead: {
        text: (c) => {
          const n = bonSec(), s = c.side();
          const R = {
            1: 'The village first. A receipt always begins with what is nearest: the bread, the milk, the fence of your neighbour.',
            2: 'Round the village: the dead, the school, the bank. In that order, in this valley, they are the same thing.',
            3: 'The south: the river, the bridges, the bus that goes up and comes down. Things that come back.',
            4: 'The forest. My forest. You will learn a breath here. Breathe it outdoors.',
            5: 'The west: the monks, the cave, Borcanu de Sus. They were all here before the village; they all think they are the reason for it.',
            6: 'The country: the beans and the mushrooms, the pot-makers, the factory. Everything a valley makes, and fights over.',
            7: 'The night. The receipt orders your nights for you now. Stay out late. It will come to you; you do not have to go to it.',
            8: s === 'bon' ? 'The top of the receipt. My lines: the bus, the road, the three peppers, the onion, the jar. Thirty-seven years I have read them. Now you will do them.'
              : s === 'pnm' ? 'The village\'s bill. A mayor is a receipt the village pays for four years. Make it worth the money.'
                : s === 'plm' ? '(He turns the receipt face down.) The family\'s account. I printed it; I do not have to read it.'
                  : 'Part eight waits for a name. The pen is here, when you want it.',
          }[n] || 'It says what it says.';
          return `${R} And remember: the receipt is never wrong. Only late.`;
        },
        next: 'hub',
      },
      bonSign1: {
        text: '(He takes a pen out of his beard: a pen of the Magazin Universal, chained to nothing.) At the bottom of every receipt: SEMNĂTURA CLIENTULUI, the customer\'s signature. Nobody signs it. Everybody should. If you sign, you are nobody\'s man: not the Captain\'s, not the old woman\'s. The PNM will not have you, and the ring will not fit. You will be the receipt\'s — and the receipt pays its way out of the valley in its own coin.',
        options: [{ text: 'I sign.', next: 'bonSign2' }, { text: 'Not yet.', next: 'hub' }],
      },
      bonSign2: {
        text: '(You sign. The pen writes in the ink of 1989, which is purple.) There. «Am primit marfa»: goods received. (He folds his hands.) Now the last part will be mine: the bus, the road, the three peppers, the onion and the empty jar. And then the dark under the inn. Do not be afraid of it. It is only a cellar. Below a cellar.',
        action: (c) => {
          if (!c.G.fac.setSide('bon')) return;
          const Q = c.G.quests;
          const why = 'You signed the hermit\'s receipt: nobody\'s man.';
          for (const q of ['todor', 'miting', 'juramant', 'livrare', 'reteta']) if (Q.isActive(q)) Q.fail(q, why);
          c.achieve('client');
          Q.checkAuto();
        },
        next: 'hub',
      },
      bonPaidH: {
        text: (c) => (c.side() === 'bon'
          ? 'Then go down. Nea Bebe has the key; he has always had it, and never known what for. (He looks at the fire.) I will come down from the forest. Thirty-seven years. The fire can mind itself.'
          : 'Paid. (He smiles, with all four teeth.) Then go, by your own door. The receipt does not mind which door. It only minds that you pay.'),
        next: 'hub',
      },
    },
  });
  // after the third way: he came back too
  {
    const hub = D.ilarion.nodes.hub, old = hub.text;
    hub.text = (c) => (c.flag('endingProphecy')
      ? ['I went. I came back. «REVENIȚI!», it said at the bottom, so I came back. (He pokes the fire.) Thinking is a habit.', 'Sit. The fire knows your name now. It pronounces it right.']
      : c.flag('bonTotal') && c.side() === 'bon'
        ? ['(He has his coat on, for the first time in thirty-seven years.) The receipt is paid. I am coming down. Give me a moment. Give me a year.']
        : (typeof old === 'function' ? old(c) : old));
  }

  // ================================================================ NEA ILIE: on time, once
  add(D, 'ilie', {
    front: [
      { text: 'Why is the Rodac Trac never on time?', cond: (c) => c.quest('autobuz') === 10, next: 'bonLate' },
      { text: 'Here: a watch on Borcanu de Jos time. Turbo\'s.', cond: (c) => c.quest('autobuz') === 30 && c.has('ceasTurbo'), next: 'bonWatch' },
    ],
    nodes: {
      bonLate: {
        text: 'On time? By whose watch? I have no watch. I go by the bell of the church, and the bell goes by the Părinte, and the Părinte goes by God, who is never in a hurry. (He leans out of the window.) Bring me a watch on Borcanu de Jos time — not Sus time: Sus is a minute ahead, they are proud people — and I will be on time. Once. To see what it is like.',
        action: (c) => c.setStage('autobuz', 20),
        next: 'hub',
      },
      bonWatch: {
        text: '(He weighs it. He holds it to his ear. He looks at the watch, and at the church, and at the watch.) Gold. Or gold-coloured. Like the old timetable. Good. Next time I come down from Borcanu de Sus, I come down on time. Be at the Autogara: a man should have a witness for these things.',
        action: (c) => { c.take('ceasTurbo'); c.set('ilieWatch'); c.setStage('autobuz', 40); },
        next: 'hub',
      },
    },
  });

  // ================================================================ TURBO: one watch of five
  add(D, 'turbo', {
    options: [
      { text: 'Your Borcanu de Jos watch — could I have it?', cond: (c) => c.quest('autobuz') === 20 && !c.has('ceasTurbo'), next: 'bonWatchT' },
    ],
    nodes: {
      bonWatchT: {
        text: (c) => ((A('turboDodge') || A('runOver'))
          ? `(He looks at you over the sunglasses.) You. The one ${A('turboDodge') ? 'who jumped. Three times. Like a goat' : 'I flattened. Sorry, boss. Again'}. Respect. (He unbuckles the watch on his left wrist.) Jos. Take it. I never go to Jos on time anyway; I go to Bacău. Four watches are enough for a young man.`
          : 'A watch? From Turbo? (He covers them with his hand.) These are not given, boss. They are earned. On the road, at night: jump out of my way three times, and we will talk.'),
        action: (c) => { if ((A('turboDodge') || A('runOver')) && !c.has('ceasTurbo')) c.give('ceasTurbo'); },
        next: 'hub',
      },
    },
  });

  // ================================================================ DOMNUL SANDU: the twelve metres
  add(D, 'sandu', {
    front: [
      { text: 'The receipt says «the road is paved». I think it means your twelve metres.', cond: (c) => c.quest('asfalt') === 10, next: 'bonPave' },
    ],
    nodes: {
      bonPave: {
        text: '(He grips your arm.) A receipt? For my road? Four times I paid, from Italy, by Western Union. The asphalt came — I saw the lorry, in 2009! — and it did not stop here. It went up the forest road. «For inventory», they told me. Into the hut of the Ocolul Silvic, where Pădurarul Silviu has been inventorying it every day since.',
        action: (c) => c.setStage('asfalt', 20),
        next: 'hub',
      },
    },
  });
  add(D, 'silviu', {
    front: [
      { text: 'The asphalt in your hut, from 2009…', cond: (c) => c.quest('asfalt') === 20 && !c.has('asfaltSaci'), next: 'bonAsph' },
    ],
    nodes: {
      bonAsph: {
        text: (c) => (c.done('bureau')
          ? '(He looks at the hut, and at you, and at the hut.) You. You completed Form 14b. Nobody in this county has ever completed Form 14b. (He unlocks the hut, for the first time since 2009.) Four sacks. Take them. I did not see you; I was doing the inventory.'
          : 'The asphalt is being inventoried. It has been inventoried since 2009: inventories take time. Come back when you have completed Form 14b. Then we can talk, as two people who have completed things.'),
        action: (c) => { if (c.done('bureau') && !c.has('asfaltSaci')) c.give('asfaltSaci'); },
        next: 'hub',
      },
    },
  });
  add(D, 'aurel', {
    front: [
      { text: 'Can the Ceaunari melt asphalt?', cond: (c) => c.quest('asfalt') === 30 && c.has('asfaltSaci'), next: 'bonMelt' },
    ],
    nodes: {
      bonMelt: {
        text: '(He strokes his moustache, both halves.) Asphalt? In a ceaun? A ceaun melts anything: lead, gold, asphalt, the heart of a customs officer. For the stirrer of the prophecy — oh yes, we know; the whole valley knows; Moș Iancu knew before you did — the big ceaun. Tomorrow, at seven in the morning, at the twelve metres. Bring nothing. We bring everything: the ceaun, the fire, Nelu, and Fănel to sing.',
        action: (c) => { c.take('asfaltSaci'); c.set('asfaltDay', day() + 1); c.setStage('asfalt', 40); },
        next: 'hub',
      },
    },
  });

  // ================================================================ DR. CEAPĂ: the onion that weeps
  add(D, 'ceapa', {
    front: [
      { text: 'The receipt says CEAPĂ (PLÂNGE). How does an onion weep?', cond: (c) => c.quest('lacrimi') === 10, next: 'bonOnion' },
    ],
    nodes: {
      bonOnion: {
        text: (c) => (c.flag('cepariInitiated')
          ? '(He takes off his glasses and wipes them on his sleeve.) It is not the onion that weeps, brother. It is the one who cuts it. CEAPĂ (PLÂNGE) x1, three point zero zero: three tears. The Great Onion, in the temple. Only a brother may cut it, and only the once. Go down; I will be there with a bottle. I am always there with a bottle.'
          : 'The onion weeps for brothers, not for customers. Come under the rug on a Thursday at midnight first; then we talk about tears.'),
        action: (c) => { if (c.flag('cepariInitiated')) c.setStage('lacrimi', 20); },
        next: 'hub',
      },
    },
  });

  // ================================================================ the doors the third road closes
  add(D, 'claudiu', {
    options: [{ text: 'I want to help the PNM.', cond: (c) => c.side() === 'bon', next: 'joinBon' }],
    nodes: { joinBon: { text: '(He sniffs, twice.) You smell of receipts, citizen. Purple ink: the hermit\'s. The PNM does not do receipts; the PNM does lists. Dismissed.', next: 'hub' } },
  });
  {
    // the ring does not fit the one who signed the receipt; Doamna Rodica does not employ him
    const iugaOpt = D.iuga?.nodes?.hub?.options?.find((o) => o.next === 'offer');
    if (iugaOpt) { const c0 = iugaOpt.cond; iugaOpt.cond = (c) => c.side() !== 'bon' && (!c0 || c0(c)); }
    const rodOpt = D.rodica?.nodes?.hub?.options?.find((o) => o.next === 'work');
    if (rodOpt) { const c0 = rodOpt.cond; rodOpt.cond = (c) => c.side() !== 'bon' && (!c0 || c0(c)); }
  }
  add(D, 'iuga', {
    options: [{ text: 'What would you have me do?', cond: (c) => c.side() === 'bon' && !c.active('juramant') && !c.done('juramant'), next: 'offerBon' }],
    nodes: { offerBon: { text: '(She looks at your hands, as if there were purple ink on them. There is.) You signed the cashier\'s paper. (She rocks.) I knew him, in 1989; he sold me a jar of bulion and a future, and only one of them was mine. Go. Pay your receipt. We will see who gets the change.', next: 'hub' } },
  });
}
