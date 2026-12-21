// THE WORDS OF THE HONEST ROAD (1.1.0): the twelve chairs of the Village Table (the twelfth, the bloc's: dialoguesBloc.js) and Sandu's stone soup.
// Every option is tagged with its road and quest (road, q, who), so that tests/roads coverage can
// prove every villager has a part on it.
import { add, addTo } from './dialoguesRoads.js';
import { clacaHands, stoneIn, actsReady } from './questsPnm.js';

const PNM = (c) => c.side() === 'pnm';
const st = (c, q) => c.quest(q);
const active = (c, q, n) => c.active(q) && (n == null || c.quest(q) === n);
const fresh = (c, q) => !c.G.quests.state[q];
const R = (c) => c.G.roads;
const day = (c) => c.G.clock.day;
// the next school day (no school on Saturday and Sunday: day % 7 is 5 and 6)
const nextSchoolDay = (c) => { let d = day(c) + 1; while (d % 7 === 5 || d % 7 === 6) d++; return d; };
// a tagged option
const T = (q, o) => ({ ...o, road: 'pnm', q });

export function applyPnmDialogues(D) {
  // ================================================================ THE CAPTAIN'S POMANĂ (the Church)
  add(D, 'haralambie', {
    front: [
      T('pomana', { text: 'Will there be a pomană for Claudiu V. Todor?', cond: (c) => PNM(c) && !!c.flag('todorDead') && fresh(c, 'pomana'), next: 'pomStart' }),
      T('pomana', { text: 'The front pew asks you, Părinte — all of it. And the colivă is made, and the ciorbă.', cond: (c) => active(c, 'pomana', 30), next: 'pomA' }),
      T('pomana', { text: 'Then we hold it ourselves, in the square, without you.', cond: (c) => active(c, 'pomana', 30), next: 'pomB' }),
    ],
    nodes: {
      pomStart: { text: '(He looks at the icons, not at you.) Of course there will be a pomană. After the election. For the peace of the village. (He lowers his voice.) The Mayor asked me to wait. The Mayor pays for the roof.', action: (c) => c.startQuest('pomana'), next: 'hub' },
      pomA: { text: '(He looks out of the window at the four of them, standing in his churchyard and not leaving.) …The front pew. (A long breath.) Sunday. After the Liturgy. In the churchyard, with his name in the pomelnic. Tell Sandu to bring bowls: the Mayor\'s cousins will come, for the ciorbă.', action: (c) => c.setStage('pomana', 40), next: 'hub' },
      pomB: { text: '(He spreads his hands.) Then hold it. God hears a pomană in a square. He hears it less clearly.', action: (c) => c.setStage('pomana', 45), next: 'hub' },
    },
  });
  const PEW = {
    maria: 'Stand? I will sit in the front pew and look at him until he says yes. I have looked at three priests until they said yes. And the colivă is mine: bring me wheat; the walnuts and the sugar I have.',
    veta: 'For the Captain? He carried my bag at the rally, before the jar. (She crosses herself.) I stand. In front. With a candle.',
    ileana: 'I know pomeni: I have been to two hundred and organised forty. A pomană without the front pew is a picnic. I stand.',
    lenuta: 'I will stand. I am used to standing; I carry the bags.',
  };
  for (const [id, line] of Object.entries(PEW)) {
    add(D, id, {
      front: [T('pomana', { text: 'Will you stand for the Captain\'s pomană, if the Părinte says no?', cond: (c) => active(c, 'pomana', 20) && !c.flag('pom_g_' + id), next: 'pomPew' })],
      nodes: { pomPew: { text: line, action: (c) => c.set('pom_g_' + id), next: 'hub' } },
    });
  }
  add(D, 'maria', {
    front: [T('pomana', { text: 'Here is the wheat, for the colivă.', cond: (c) => active(c, 'pomana', 20) && c.has('grau') && !c.has('coliva'), next: 'pomColiva' })],
    nodes: { pomColiva: { text: '(She takes the bag.) Wheat, boiled, with walnuts, sugar, a little lemon peel, and a cross on top in powdered sugar. Tomorrow — no: tonight. For a captain, tonight.', action: (c) => { c.take('grau'); c.give('coliva'); c.set('pomColiva'); }, next: 'hub' } },
  });
  add(D, 'leni', {
    front: [T('pomana', { text: 'Wheat for a colivă — for the Captain\'s pomană.', cond: (c) => c.active('pomana') && !c.has('grau') && !c.has('coliva') && !c.flag('pomColiva'), next: 'pomWheat' })],
    nodes: { pomWheat: { text: '(She weighs a kilo into a paper bag and pushes your money back.) For the Captain, free. Tell Maria: not too much sugar. He was diabetic. He never said. I sold him the insulin.', action: (c) => c.give('grau'), next: 'hub' } },
  });
  add(D, 'sandu', {
    front: [T('pomana', { text: 'Will you cook for the Captain\'s pomană?', cond: (c) => active(c, 'pomana', 20) && !c.flag('pomCiorba'), next: 'pomSandu' })],
    nodes: {
      pomSandu: {
        text: (c) => (c.done('ciorbaLuiSandu') ? 'For the Captain? Free. He wanted asphalt for the whole valley; he would have started with my twelve metres. A ceaun, on the day, and bowls.' : 'I have no stand yet: no pot, no borș, no leuștean. Help me open, and I cook for anybody\'s pomană.'),
        action: (c) => { if (c.done('ciorbaLuiSandu')) c.set('pomCiorba'); },
        next: 'hub',
      },
    },
  });
  for (const node of ['hub', 'innG', 'innM2']) {
    addTo(D, 'taxi', node, [T('pomana', { text: 'Will Taxi Caxi bring the people of Sus down to the Captain\'s pomană?', cond: (c) => c.active('pomana') && !c.flag('pomTaxi'), next: 'pomTaxi' })]);
  }
  add(D, 'taxi', { nodes: { pomTaxi: { text: 'Off the meter. For the Captain. (He taps the meter.) It will not know.', action: (c) => c.set('pomTaxi'), end: true } } });

  // ================================================================ PEPPERS ON THE PLATEAU (the Monastery)
  add(D, 'borcan', {
    front: [
      T('ardeiPlatou', { text: 'The plateau is the Order\'s again, Părinte.', cond: (c) => PNM(c) && !!c.flag('iugaDefeated') && fresh(c, 'ardeiPlatou'), next: 'apStart' }),
      T('ardeiPlatou', { text: 'Let the Liga burn the tomatoes, Părinte, and keep the plateau empty and clean.', cond: (c) => c.active('ardeiPlatou') && st(c, 'ardeiPlatou') <= 30, next: 'apB' }),
    ],
    nodes: {
      apStart: { text: '(He looks west, towards the mountain.) Forty glasshouses of tomatoes, and three monks — one of whom keeps a gate, and one of whom is me. The Lord gave us the land. He did not give us the arms.', action: (c) => c.startQuest('ardeiPlatou'), next: 'hub' },
      apB: { text: '(He thinks.) Burn? …The Lord made the tomato too. But He did not make it in my glasshouses. Let them burn, then — by day. Tell Domnul Vânătoru he may bring his matches.', action: (c) => c.setStage('ardeiPlatou', 40), next: 'hub' },
    },
  });
  // the two of the plateau start on «free» once their mistress is beaten: their words come first
  add(D, 'muncitor', {
    start: (c, old) => (c.active('ardeiPlatou') && c.quest('ardeiPlatou') === 20 && !c.flag('ap_' + c.npc.id) ? 'apAsk' : old()),
    nodes: {
      apAsk: {
        text: (c) => (c.npc.id === 'gogonea'
          ? 'For the monks? (He looks at the six gogoșari behind the hut, which have not died.) Six I planted for myself. Forty glasshouses is more than six. (He thinks about it, slowly, like a man pushing a handcart uphill.) Two jars of zacuscă — without tomatoes; I have not eaten one since 1998 — and I plant for the Order.'
          : (c.flag('ap_iugaWord') ? 'She said that? «Crooked»? (He laughs, for the first time since the battle.) Then I plant. Crooked.' : 'For the monks? (He shakes his head.) I have planted for Doamna Iuga since I was nine. I plant for nobody without her word. She is with the monks, peeling onions. Ask her.')),
        action: (c) => { if (c.npc.id === 'patlagel') { if (c.flag('ap_iugaWord')) c.set('ap_patlagel'); else c.set('ap_patlagelAsked'); } },
        options: [
          T('ardeiPlatou', { text: 'Two jars of zacuscă.', who: ['gogonea'], cond: (c) => c.npc.id === 'gogonea' && c.count('zacusca') >= 2, action: (c) => { c.take('zacusca', 2); c.set('ap_gogonea'); }, next: 'apYes' }),
          { text: 'Later.', end: true },
        ],
      },
      apYes: { text: '(He puts the jars in his coat, one on each side, for balance.) Peppers. Tomorrow I am a pepper man.', end: true },
    },
  });
  addTo(D, 'iuga', 'monk', [T('ardeiPlatou', { text: 'Pătlăgel will not plant peppers for the Order without your word.', cond: (c) => active(c, 'ardeiPlatou', 20) && !!c.flag('ap_patlagelAsked') && !c.flag('ap_iugaWord'), next: 'apWord' })]);
  add(D, 'iuga', { nodes: { apWord: { text: '(She does not stop peeling.) Pătlăgel. That boy has planted tomatoes for me since he was nine. (A layer. Another.) Tell him: plant their peppers. Plant them crooked, so that I know which are his.', action: (c) => c.set('ap_iugaWord'), next: 'monk' } } });
  add(D, 'floarea', {
    front: [T('ardeiPlatou', { text: 'The Order needs pepper seedlings for the plateau.', cond: (c) => active(c, 'ardeiPlatou', 20) && !c.has('rasaduri'), next: 'apSeed' })],
    nodes: { apSeed: { text: 'Seedlings of my three peppers? For the plateau where she grew her tomatoes for eighty years? (She smiles, which is rare.) With pleasure. Twenty: the red, the yellow and the suspicious. Tell the monks to water the suspicious one last.', action: (c) => c.give('rasaduri'), next: 'hub' } },
  });
  add(D, 'pafnutie', {
    front: [T('ardeiPlatou', { text: 'The seedlings, Brother, and two pairs of hands.', cond: (c) => active(c, 'ardeiPlatou', 30) && c.has('rasaduri'), next: 'apPlant' })],
    nodes: { apPlant: { text: '(He holds a seedling up to the light like a relic.) Tomorrow — no. Today. A pepper does not wait for tomorrow; that is the tomato\'s vice.', action: (c) => { c.take('rasaduri'); c.end(); setTimeout(() => R(c).ardeiScene('A'), 400); } } },
  });
  add(D, 'chiril', {
    options: [T('ardeiPlatou', { text: 'The gate, Brother: seedlings for the plateau.', cond: (c) => c.active('ardeiPlatou') && !c.flag('ap_chiril'), next: 'apGate' })],
    nodes: { apGate: { text: 'For peppers? (He looks at the sky.) For tomatoes it opened at night. For peppers it will open by day. I will oil it.', action: (c) => c.set('ap_chiril'), next: 'hub' } },
  });
  add(D, 'vanatoru', {
    options: [T('ardeiPlatou', { text: 'The Order will let the Liga burn the tomatoes of the plateau.', cond: (c) => active(c, 'ardeiPlatou', 40) && !c.flag('ap_liga'), next: 'apMatches' })],
    nodes: { apMatches: { text: '(He drops the newspaper.) BURN? The tomatoes of the plateau? Of HER plateau? (He stands up.) I have waited thirty-five years to say this sentence: bring the matches.', action: (c) => c.set('ap_liga'), next: 'hub' } },
  });

  // ================================================================ TURBO AT THE WHEEL (the Ceaunari)
  add(D, 'iancu', {
    front: [
      T('turboVolan', { text: 'Is something worrying you, Moș Iancu?', cond: (c) => PNM(c) && fresh(c, 'turboVolan'), next: 'tvStart' }),
      T('turboVolan', { text: 'Let him race — but only on the old forest road.', cond: (c) => active(c, 'turboVolan', 20), next: 'tvB' }),
    ],
    nodes: {
      tvStart: { text: '(He looks at the road.) Iancuț. My grandson. Two hundred, at night, in a black Dacia. One night the road will drive him. (The fire cracks.) He needs something to drive slowly, in daylight, for somebody who needs him. I do not know what that is. You are from the city: find it.', action: (c) => c.startQuest('turboVolan'), next: 'hub' },
      tvB: { text: 'The old road. Wolves, bandits, no grandmothers. (He sighs.) Better. Not good: better. Tell him.', action: (c) => R(c).finish('turboVolan', 'B'), next: 'hub' },
    },
  });
  add(D, 'ilie', {
    front: [
      T('turboVolan', { text: 'Would you take an apprentice — Turbo, on Saturdays?', cond: (c) => active(c, 'turboVolan', 20) && !c.flag('tv_ilie'), next: 'tvIlie' }),
      T('turboVolan', { text: 'Everything is ready: the permit, the thing on the throttle.', cond: (c) => active(c, 'turboVolan', 30) && !c.flag('tvDay'), next: 'tvDay' }),
    ],
    nodes: {
      tvIlie: { text: 'Turbo? The one whose watch I have? (He taps it.) At fifty. Not fifty-one. And he does not honk at the grandmothers: they have right of way, by law and by age. If he passes the test — Saturdays.', action: (c) => c.set('tv_ilie'), next: 'hub' },
      tvDay: { text: 'Tomorrow, the eight o\'clock. He drives. I sit behind him and say nothing, which will be the hardest thing I have done since 1987.', action: (c) => c.set('tvDay', day(c) + 1), next: 'hub' },
    },
  });
  add(D, 'aurel', {
    front: [T('turboVolan', { text: 'Tell Turbo to give his key to Agent-șef Bulă, for a week.', cond: (c) => active(c, 'turboVolan', 20) && !c.flag('tv_aurel'), next: 'tvAurel' })],
    nodes: { tvAurel: { text: '(He calls across the fire.) IANCUȚ. (Turbo comes.) The key. To Bulă. A week. (Turbo opens his mouth.) A WEEK. (Turbo shuts it.) …It is done. He will hate you for it. That is the price of a grandson.', action: (c) => c.set('tv_aurel'), next: 'hub' } },
  });
  add(D, 'bula', {
    front: [T('turboVolan', { text: 'A provisional permit for Turbo: he has handed in his key for a week.', cond: (c) => active(c, 'turboVolan', 20) && !!c.flag('tv_aurel') && !c.flag('tv_bula'), next: 'tvBula' })],
    nodes: { tvBula: { text: 'Forty-seven fines since 2019. (He opens a drawer.) A permit. Provisional. For a bus. On Saturdays. (He signs it.) If he goes over fifty I take it back, and the key, and the Dacia, and I keep the Dacia.', action: (c) => c.set('tv_bula'), next: 'hub' } },
  });
  add(D, 'nelu', {
    front: [T('turboVolan', { text: 'Can you make something to hold a throttle at fifty?', cond: (c) => active(c, 'turboVolan', 20) && !c.has('limitator') && !c.flag('tv_limit'), next: 'tvLimit' })],
    nodes: { tvLimit: { text: 'A governor? (Clang.) For a Dacia? (He thinks, which sounds like a hammer resting.) A ceaun lid, on a spring, on the throttle. Fifty. Not one more. The lid knows. (He hands it to you, still warm.)', action: (c) => c.give('limitator'), next: 'hub' } },
  });
  add(D, 'turbo', {
    options: [T('turboVolan', { text: 'Moș Iancu wants you to drive the Rodac Trac — slowly.', cond: (c) => c.active('turboVolan') && !c.flag('tv_turbo'), next: 'tvTurbo' })],
    nodes: { tvTurbo: { text: 'The BUS? At FIFTY? (He looks at his left wrist, where the watch used to be.) …For Moș Iancu. Once. Do not tell anybody I said yes. Tell them I was forced. At gunpoint. By a grandmother.', action: (c) => c.set('tv_turbo'), next: 'hub' } },
  });
  add(D, 'fanel', {
    options: [T('turboVolan', { text: 'Will Turbo ever drive slowly?', cond: (c) => c.active('turboVolan') && !c.flag('tv_fanel'), next: 'tvFanel' })],
    nodes: { tvFanel: { text: 'He stirs too fast too. The zacuscă knows. (Clockwise.) Teach him to wait for a bus, and he learns to wait for a zacuscă. It is the same patience, with wheels.', action: (c) => c.set('tv_fanel'), next: 'hub' } },
  });

  // ================================================================ MOȘ BOB (the Fasolari)
  add(D, 'fasolar', {
    front: [
      T('mosBob', { text: 'What would the Bean want from a mayor?', cond: (c) => PNM(c) && fresh(c, 'mosBob'), next: 'mbStart' }),
      T('mosBob', { text: 'Moș Bob\'s name, back in the record: three signatures.', cond: (c) => active(c, 'mosBob', 40), next: 'mbEnd' }),
    ],
    nodes: {
      mbStart: { text: '(He puts down the spoon.) Justice. In 1983, at the Third Congress of Vegetable Preservation, in Bucharest, Moș Bob — my father — rose and said: «A handful, comrades. Only a handful.» He put a bean on the table of the Presidium. They threw him out, and removed his name «from all records». Put it back. That is all the Bean asks of a mayor.', action: (c) => c.startQuest('mosBob'), next: 'hub' },
      mbEnd: {
        text: (c) => (c.flag('mb_hribu')
          ? '(He reads the signatures. At the third he stops.) A Hribu. A HRIBU signed. (He sits down on the bench.) My father would have hit him with the bat, and then cried. (He folds the paper very carefully.) Moș Bob\'s chair goes to the long table in the cămin. Between the flags.'
          : '(He reads it, and again.) This is not Hribu\'s hand. Hribu writes the way a mushroom grows: everywhere at once. (He folds it anyway.) It will do. A record is a record. The Mushroom will find out on Wednesday. We will be ready.'),
        action: (c) => R(c).finish('mosBob', c.flag('mb_hribu') ? 'A' : 'B'),
        next: 'hub',
      },
    },
  });
  const BOB = {
    fasolica: 'Moș Bob? He put the first bean in the first jar in 1974. And the second. That empty chair at the head of the table is his; we feed it on Wednesdays.',
    iahnie: 'Moș Bob did not invent iahnie. Iahnie existed. He invented the idea that iahnie is a philosophy.',
    pastaie: 'My grandfather went with him to Bucharest in 1983, to carry the beans. They took the beans at the door. Moș Bob had one in his shoe.',
  };
  add(D, 'fasolist', {
    options: [T('mosBob', { text: 'Who was Moș Bob?', cond: (c) => c.active('mosBob') && !c.flag('mb_lore_' + c.npc.id), next: 'mbLore' })],
    nodes: { mbLore: { text: (c) => BOB[c.npc.id] || BOB.fasolica, action: (c) => c.set('mb_lore_' + c.npc.id), next: 'hub' } },
  });
  add(D, 'maria', {
    front: [
      T('mosBob', { text: 'Did you type the minutes of the delegation, at the Congress of 1983?', cond: (c) => active(c, 'mosBob', 20) && !c.has('procesVerbal1983'), next: 'mbCopy' }),
      T('mosBob', { text: 'Will you sign for Moș Bob\'s name?', cond: (c) => active(c, 'mosBob', 30) && !c.flag('mb_maria'), next: 'mbMaria' }),
    ],
    nodes: {
      mbCopy: { text: 'Typed? I typed everything, in triplicate. The first copy went to the county, the second to the director of the cămin, the third to me. (She goes in and comes back.) The third. Do not crease it; it is history.', action: (c) => c.give('procesVerbal1983'), next: 'hub' },
      mbMaria: { text: 'I typed his name out of the minutes in 1983, because they told me to. I will type it back in. (She signs.) Maria, typist. Not entitled to vote. Entitled to sign.', action: (c) => c.set('mb_maria'), next: 'hub' },
    },
  });
  add(D, 'pantelimon', {
    front: [T('mosBob', { text: 'Will you sign for Moș Bob\'s name?', cond: (c) => active(c, 'mosBob', 30) && !c.flag('mb_panti'), next: 'mbPanti' })],
    nodes: { mbPanti: { text: 'I abstained. In 1983, in front of the Presidium, I abstained — which in 1983 was the bravest thing a man could do with his hand. Today I can do more. (He signs.) Gh. Pantelimon, head of delegation.', action: (c) => c.set('mb_panti'), next: 'hub' } },
  });
  add(D, 'hribu', {
    front: [T('mosBob', { text: 'Sign for your father, Nea Hribu: Moș Bob\'s name, back in the record.', cond: (c) => active(c, 'mosBob', 30) && !c.flag('mb_hribu') && !c.flag('mb_forged'), next: 'mbHribu' })],
    nodes: {
      mbHribu: {
        text: (c) => ((c.fac('ciupercari') >= 0 || c.succeeded('unire'))
          ? 'My father voted to throw him out. (He looks at the paper for a long time.) My father was wrong about one thing in his life: he said beans would never last. They lasted. (He signs, slowly, the way a mushroom grows.) For my father. And for my aunt Ana.'
          : 'Sign for a BEAN? My father would get up out of his grave and hit me with his oak. Come back when the forest has a reason to.'),
        action: (c) => { if (c.fac('ciupercari') >= 0 || c.succeeded('unire')) c.set('mb_hribu'); },
        next: 'hub',
      },
    },
  });
  add(D, 'mirela', {
    front: [T('mosBob', { text: 'Could the Primărie put Nea Hribu\'s name on this?', cond: (c) => active(c, 'mosBob', 30) && !c.flag('mb_hribu') && !c.flag('mb_forged'), next: 'mbForge' })],
    nodes: { mbForge: { text: 'A signature is a signature. (She signs «Hribu» in three different hands, and picks the best.) I did not do that. I am on break.', action: (c) => c.set('mb_forged'), next: 'hub' } },
  });

  // ================================================================ THE SCHOOL OF THE FOREST (the Ciupercari)
  add(D, 'hribu', {
    front: [T('scoalaPadurii', { text: 'What would the Mushroom want from a mayor?', cond: (c) => PNM(c) && fresh(c, 'scoalaPadurii'), next: 'spStart' })],
    nodes: {
      spStart: {
        text: 'The children. (He sets the basket down.) The children of Borcanu de Jos cannot tell a hrib from a pălăria-șarpelui. In ten years they will eat the wrong one and blame the forest. Bring them to us; the mushroom will teach them. (He hesitates.) Where — the places on the map, or the places off it?',
        options: [
          T('scoalaPadurii', { text: 'The real places — the ones on no map.', action: (c) => { c.set('sp_way', 'A'); c.startQuest('scoalaPadurii'); }, next: 'spA' }),
          T('scoalaPadurii', { text: 'Teach them in the tower, and keep your places.', action: (c) => { c.set('sp_way', 'B'); c.startQuest('scoalaPadurii'); }, next: 'spB' }),
        ],
      },
      spA: { text: '(He looks at you for a long time.) The real places. My father showed me at forty. (He picks up the basket.) For a mayor who means it — the real places.', next: 'hub' },
      spB: { text: 'In the tower. With drawings. (Relief.) The places stay with the mushroom. The knowledge goes to the children. That is fair.', next: 'hub' },
    },
  });
  add(D, 'profesoara', {
    front: [
      T('scoalaPadurii', { text: 'Will you bring the class mushroom picking, with the Ciupercari?', cond: (c) => active(c, 'scoalaPadurii', 20) && !c.flag('sp_prof'), next: 'spProf' }),
      T('scoalaPadurii', { text: 'Everyone is ready: the ranger, the children.', cond: (c) => active(c, 'scoalaPadurii', 30) && !c.flag('spDay'), next: 'spDay' }),
    ],
    nodes: {
      spProf: { text: 'Into Pădurea Mare? With the wolves of the old road, and the bandits, and Nea Hribu? (She takes off her glasses.) Only with the ranger. Silviu walks in front, or nobody walks.', action: (c) => c.set('sp_prof'), next: 'hub' },
      spDay: { text: 'Then the next school day, after classes, at one, at the edge of the forest by the ranger\'s hut. Sandwiches. No running. Ionuț, no running.', action: (c) => c.set('spDay', nextSchoolDay(c)), next: 'hub' },
    },
  });
  add(D, 'silviu', {
    front: [T('scoalaPadurii', { text: 'Will you walk with the school, in the forest?', cond: (c) => active(c, 'scoalaPadurii', 20) && !c.flag('sp_silviu'), next: 'spSilviu' })],
    nodes: { spSilviu: { text: 'Children? In my forest? With Hribu? (He consults the regulations, Annex 14b.) There is no form against it. There is no form for it either. I walk in front. They step where I step.', action: (c) => c.set('sp_silviu'), next: 'hub' } },
  });
  const KIDS = {
    ionut: 'Into the FOREST? With the WOLVES? Yes! Can we go by bus? No? Then I walk. Fast.',
    maricica: 'I already know all the mushrooms. From the book. (A pause.) I have never seen one. Yes, please.',
    gigel: '(He reflects.) …Do mushrooms think? (He reflects more.) I will go and ask them.',
  };
  for (const [id, line] of Object.entries(KIDS)) {
    add(D, id, {
      options: [T('scoalaPadurii', { text: 'Do you want to go into the forest with Nea Hribu?', cond: (c) => active(c, 'scoalaPadurii', 20) && !c.flag('sp_kid_' + id), next: 'spKid' })],
      nodes: { spKid: { text: line, action: (c) => c.set('sp_kid_' + id), next: 'hub' } },
    });
  }
  add(D, 'ciupercist', {
    options: [T('scoalaPadurii', { text: 'Nea Hribu will teach the children of the village.', cond: (c) => c.active('scoalaPadurii') && !c.flag('sp_lore_' + c.npc.id), next: 'spLore' })],
    nodes: { spLore: { text: (c) => ({ galbior: 'The children? Hribu showed ME the places only when I was forty. Children. (He shakes his head, smiling.) The forest is getting soft.', ghebe: 'I will carry the basket. In the forest you need somebody to carry the basket and somebody to say «not that one». I am both.', zbarciog: 'If the beans see us teaching children, they will start teaching children. Then where will we be? (He thinks.) In a better village. Fine.' }[c.npc.id] || 'The children? Good.'), action: (c) => c.set('sp_lore_' + c.npc.id), next: 'hub' } },
  });

  // ================================================================ THE SCREENING (the Brotherhood of the Onion)
  add(D, 'ceapa', {
    front: [
      T('proiectia', { text: 'What would the Onion want from a mayor?', cond: (c) => PNM(c) && (!!c.flag('caminVillage') || !!c.flag('caminEntered')) && fresh(c, 'proiectia') && c.npc.cell?.id !== 'onion_temple', next: 'prStart' }),
      T('proiectia', { text: 'It is ready: the projector, the reel, the projectionist.', cond: (c) => active(c, 'proiectia', 30), next: 'prWhere' }),
    ],
    nodes: {
      prStart: { text: '(He lowers his voice, though there is nobody.) Light. The Brotherhood has met under a rug since 1948. Before that — the cămin: every Saturday Moș Pantelimon showed a film, and we sat in the third row, the four of us, in the light. The projector is still there, in the director\'s office. We would see a film again — in the light, with the village.', action: (c) => c.startQuest('proiectia'), next: 'hub' },
      prWhere: {
        text: 'Then where? (He holds up two fingers and looks at them as if they were onions.)',
        options: [
          T('proiectia', { text: 'At the cămin, for the village.', action: (c) => { c.set('prDay', day(c) + 1); c.setStage('proiectia', 40); }, next: 'prA' }),
          T('proiectia', { text: 'In the temple, for the brothers.', action: (c) => { c.set('cepariInvited'); c.setStage('proiectia', 45); }, next: 'prB' }),
        ],
      },
      prA: { text: '(He takes a breath — the first, he says, in seventy-eight years.) In the light. Tomorrow at half past eight. I will introduce it. Briefly. In eleven layers.', next: 'hub' },
      prB: { text: 'Under the rug. (He nods, relieved.) Thursday, at midnight. The Great Onion makes a good screen; it has been practising.', next: 'hub' },
    },
  });
  add(D, 'gica', {
    front: [T('proiectia', { text: 'Can you mend the projector of the cămin?', cond: (c) => active(c, 'proiectia', 20) && c.has('proiector') && !c.flag('pr_fixed'), next: 'prGica' })],
    nodes: {
      prGica: {
        // (the action runs first: by the time the words are said, the bulb is in)
        text: (c) => (c.flag('pr_fixed') ? 'A Pentacon! 1971! (He opens it like a watch.) The belt is asleep: I wake it. The bulb is dead: you have a bulb. (You do.) Theory: it will work. Practice: it works.' : 'A Pentacon! The bulb is dead. Two hundred and twenty volts, the kind they put in slide projectors. Costel keeps a bulb from everything that ever lit up.'),
        action: (c) => { if (c.has('becProiector')) { c.take('becProiector'); c.set('pr_fixed'); } },
        next: 'hub',
      },
    },
  });
  add(D, 'costel', {
    front: [T('proiectia', { text: 'Do you have a bulb for a projector?', cond: (c) => active(c, 'proiectia', 20) && !c.has('becProiector') && !c.flag('pr_fixed'), next: 'prBulb' })],
    nodes: {
      prBulb: {
        text: 'A projector bulb? (He goes into the garage and comes back with a box from 1979.) From the Combinat\'s slide projector, for the Plan. Ten thousand. It has seen the Plan: it will not be surprised by anything.',
        options: [
          T('proiectia', { text: 'Ten thousand.', cond: (c) => c.money() >= 10000, action: (c) => { c.pay(10000); c.give('becProiector'); }, next: 'hub' }),
          { text: 'Later.', next: 'hub' },
        ],
      },
    },
  });
  add(D, 'pantelimon', {
    front: [T('proiectia', { text: 'Will you run the projector of the cămin again?', cond: (c) => c.active('proiectia') && !c.flag('pr_panti'), next: 'prPanti' })],
    nodes: { prPanti: { text: (c) => `Run it? (His hands move by themselves, threading a reel that is not there.) Forty years, every Saturday. The reel goes on the left, the light comes from the right, and the film goes backwards through it so that the story goes forwards. Yes. Once more.${c.has('rolaFilm') ? '' : ' The reel is in the cabinet in my office: take the one of 1979. It is the only one that is not about tractors.'}`, action: (c) => c.set('pr_panti'), next: 'hub' } },
  });

  // ================================================================ THE TENDER (the Meșteri)
  add(D, 'cipcip', {
    front: [
      T('licitatia', { text: 'What would the Meșteri want from a mayor?', cond: (c) => PNM(c) && fresh(c, 'licitatia'), next: 'liStart' }),
      T('licitatia', { text: 'Give Mărsia back his angle grinder.', cond: (c) => active(c, 'licitatia', 40) && !c.flag('li_marsia') && !c.has('flexMarsia') && !c.flag('mesteriUnited'), next: 'liFlex' }),
    ],
    nodes: {
      liStart: { text: 'A contract. A real one. (He wipes the trowel.) The cămin: «under renovation» since 2004 — on paper, by Pătlăgeanu Construct SRL, the Mayor\'s cousin Costică, in Bacău, who has never seen a brick. Every December the commune pays him. Every December I look at the cămin. Find the paper, and give it to people who know which end of a trowel is which.', action: (c) => c.startQuest('licitatia'), next: 'hub' },
      liFlex: { text: '(He looks up the road from the Autogara.) The flex. (A long whistle, without the cip.) It is in the crate with the bread. Since 2011. (He takes it out: wrapped in a towel, oiled, cleaner than the day it was lent.) Give it to him. Tell him… tell him nothing. He will still come down. Will he?', action: (c) => c.give('flexMarsia'), next: 'hub' },
    },
  });
  add(D, 'marsia', {
    front: [T('licitatia', { text: 'Bid for the cămin, with Cip-Cip.', cond: (c) => active(c, 'licitatia', 40) && !c.flag('li_marsia'), next: 'liMarsia' })],
    nodes: {
      liMarsia: {
        text: (c) => (c.flag('mesteriUnited') ? 'With my son? (He pushes the mask up.) Every day. Tell the Prefecture: father and son, iron and brick.' : c.flag('li_marsia') ? '(He unwraps the towel.) My flex. Oiled. (He turns it over.) He kept it oiled for fifteen years. (He is quiet.) Tell him I bid. With him. And tell him I will still come down.' : 'With HIM? He has my angle grinder. Bring me the flex, and then we talk.'),
        action: (c) => { if (c.flag('mesteriUnited')) c.set('li_marsia'); else if (c.has('flexMarsia')) { c.take('flexMarsia'); c.set('li_marsia'); } },
        next: 'hub',
      },
    },
  });
  add(D, 'costel', {
    front: [T('licitatia', { text: 'Bid for the cămin, with Cip-Cip and Mărsia.', cond: (c) => active(c, 'licitatia', 40) && !c.flag('li_costel'), next: 'liCostel' })],
    nodes: { liCostel: { text: 'Me? With them? (He looks at his Dacia.) Everything with a wire in it is mine: the lights, the fuse box, the bell. (He nods.) Yes. The Dacia can wait; she has waited since 2003.', action: (c) => c.set('li_costel'), next: 'hub' } },
  });
  add(D, 'phone_prefectura', {
    front: [
      T('licitatia', { text: 'The renovation of the Căminul Cultural of Borcanu: twenty-two years paid, never done.', cond: (c) => active(c, 'licitatia', 30) && c.has('contract2004'), next: 'liPref' }),
      T('casaPaznic', { text: 'The watchman of the Combinat of Borcanu has had no notice since 1991.', cond: (c) => active(c, 'casaPaznic', 20) && !!c.flag('cp_askPref') && !c.flag('cp_pref'), next: 'cpPref' }),
    ],
    nodes: {
      liPref: { text: '(Typing.) Contract nr. 12 of 2004, renovation, Căminul Cultural Borcanu de Jos… paid twenty-two times… «works in progress». (The typing stops.) Twenty-two years of works in progress. (It starts again, harder.) The Prefecture annuls the contract and orders a new tender, in public, in the square of the commune — tomorrow at noon. Bring builders.', action: (c) => { c.set('tenderDay', day(c) + 1); c.setStage('licitatia', 40); }, end: true, endText: '(Hang up.)' },
      cpPref: { text: 'The Combinat of Borcanu de Jos was dissolved in 1991. Its guard was never dissolved. (Typing.) The Prefecture authorises the commune to end the guard, with thanks for thirty-five years of service. Thanks are free. The notice, the commune draws up.', action: (c) => c.set('cp_pref'), end: true, endText: '(Hang up.)' },
    },
  });
  {
    // (Doamna Mirela's copy of the key of the archive: for the contract of 2004 too)
    const o = D.mirela?.nodes.hub.options.find((op) => op.next === 'arch');
    if (o) { const old = o.cond; o.cond = (c) => (old ? old(c) : true) || (!c.has('archiveKey') && !c.flag('unlocked_archiveDoor') && active(c, 'licitatia', 20)); }
  }
  add(D, 'mirela', {
    options: [T('licitatia', { text: 'The renovation contract of 2004…', cond: (c) => c.active('licitatia') && !c.flag('li_mirela'), next: 'liMirela' })],
    nodes: { liMirela: { text: 'Pătlăgeanu Construct. Every December an invoice, and a photograph of a brick. (She files something.) The same brick. I keep them. There are twenty-two photographs of the same brick.', action: (c) => c.set('li_mirela'), next: 'hub' } },
  });
  add(D, 'rodica', {
    options: [
      T('licitatia', { text: 'The Prefecture has annulled Pătlăgeanu Construct\'s contract for the cămin.', cond: (c) => c.active('licitatia') && st(c, 'licitatia') >= 40 && !c.flag('li_rodica'), next: 'liRodica' }),
      T('linieDreapta', { text: 'The Liga marches to the Primărie on Saturday, I hear.', cond: (c) => c.active('linieDreapta') && !!c.flag('ld_lili') && !c.flag('ld_rodica'), next: 'ldRodica' }),
    ],
    nodes: {
      liRodica: { text: '(She stops counting, for exactly one second.) Costică is a good boy. In Bacău. (She starts counting again.) Twenty-two Decembers, dear, and the commune never once complained. You complained. (She writes your name in the ledger, in the margin, small.) The family has a long memory and a short temper.', action: (c) => c.set('li_rodica'), next: 'hub' },
      ldRodica: { text: '(She smiles like the till.) So I hear. (She writes it down.) Agent-șef Bulă will be at the door of the Primărie at ten, with Lili and a camera. A march that arrives at the Primărie is a march that can be photographed.', action: (c) => c.set('ld_rodica'), next: 'hub' },
    },
  });
  add(D, 'primar', {
    options: [T('licitatia', { text: 'Your cousin\'s firm, Pătlăgeanu Construct…', cond: (c) => c.active('licitatia') && !c.flag('li_primar'), next: 'liPrimar' })],
    nodes: { liPrimar: { text: 'Costică? A good boy. In Bacău. Busy. (He looks out of the window.) Renovation is a process, not an event. You would not understand. You are not from here.', action: (c) => c.set('li_primar'), next: 'hub' } },
  });

  // ================================================================ THE MARCH IN A STRAIGHT LINE (the Liga)
  add(D, 'vanatoru', {
    front: [
      T('linieDreapta', { text: 'What would the Liga want from a mayor?', cond: (c) => PNM(c) && c.liga() !== 'lost' && fresh(c, 'linieDreapta'), next: 'ldStart' }),
      T('linieDreapta', { text: 'Keep the circle — round the cămin, this time.', cond: (c) => active(c, 'linieDreapta', 20), next: 'ldB' }),
    ],
    nodes: {
      ldStart: { text: '(He lowers the megaphone.) A destination. Thirty-five years we have marched in a circle: a circle cannot be dispersed. A circle also never arrives. (He stares at the square.) If we marched in a line — where would we arrive? (His eyes light up.) The cămin. Shut since 2004 by a Pătlăgeanu. «REDESCHIDEȚI CĂMINUL!» In a LINE!', action: (c) => c.startQuest('linieDreapta'), next: 'hub' },
      ldB: { text: '(Relief, a little.) The circle. Round the cămin. Bigger. (He nods.) Saturday.', action: (c) => c.setStage('linieDreapta', 35), next: 'hub' },
    },
  });
  add(D, 'leni', {
    front: [T('linieDreapta', { text: 'Paint, for the placards of the Liga. (15,000 lei)', cond: (c) => active(c, 'linieDreapta', 20) && !c.has('vopsea') && !c.flag('ld_placards') && c.money() >= 15000, next: 'ldPaint' })],
    nodes: { ldPaint: { text: 'Paint? For Vânătoru? (She sighs.) White, for the board, and red, for the letters: he will want red, he always wants red. It is the only colour he is against, and the only one he uses.', action: (c) => { c.pay(15000); c.give('vopsea'); }, next: 'hub' } },
  });
  add(D, 'maricica', {
    options: [T('linieDreapta', { text: 'Would you paint the Liga\'s new placards?', cond: (c) => active(c, 'linieDreapta', 20) && c.has('vopsea') && !c.flag('ld_placards'), next: 'ldMaricica' })],
    nodes: { ldMaricica: { text: 'Placards? With letters? (She takes the paint as if it were a prize.) «REDESCHIDEȚI CĂMINUL»: eighteen letters and a Ț — which I will do with a comma under it, properly, not like the Primărie.', action: (c) => { c.take('vopsea'); c.set('ld_placards'); }, next: 'hub' } },
  });
  add(D, 'costel', {
    front: [T('linieDreapta', { text: 'Can you fix the Liga\'s megaphone?', cond: (c) => active(c, 'linieDreapta', 20) && !c.flag('ld_mega'), next: 'ldMega' })],
    nodes: { ldMega: { text: 'The megaphone of the Liga? (He shakes it. It rattles.) The battery is from 1991, like the Liga. (Wire, tape, the battery out of the Dacia\'s radio.) There. It says JOS ROȘIILE again. Tell him not to say it into my ear.', action: (c) => c.set('ld_mega'), next: 'hub' } },
  });
  add(D, 'protestatar', {
    options: [
      T('linieDreapta', { who: ['lili'], text: 'The march goes to the Primărie this Saturday. Tell nobody.', cond: (c) => c.npc.id === 'lili' && active(c, 'linieDreapta', 20) && !c.flag('ld_lili') && !c.flag('liliExposed'), next: 'ldLili' }),
      T('linieDreapta', { who: ['sofica', 'marin'], text: 'A straight line, on Saturday — to the cămin.', cond: (c) => c.npc.id !== 'lili' && c.active('linieDreapta') && !c.flag('ld_' + c.npc.id), next: 'ldWho' }),
    ],
    nodes: {
      ldLili: { text: '(She writes it on her hand without looking.) The Primărie. I will tell nobody. (She will tell Doamna Rodica by the afternoon, and Doamna Rodica will wait at the Primărie.)', action: (c) => c.set('ld_lili'), next: 'hub' },
      ldWho: { text: (c) => (c.npc.id === 'sofica' ? 'A LINE? (She grips the placard.) My knees are used to the circle. (She considers her knees.) For the cămin, my knees will learn.' : 'I walked to my wedding at the cămin. In a line. In 1971. I can do it once more.'), action: (c) => c.set('ld_' + c.npc.id), next: 'hub' },
    },
  });

  // ================================================================ MARIAN'S HOUSE (Strada Principală 7)
  add(D, 'vasile', {
    front: [T('casaMarian', { text: 'Whose is the brick house at number seven?', cond: (c) => PNM(c) && fresh(c, 'casaMarian'), next: 'cmStart' })],
    nodes: { cmStart: { text: '(He does not take his hand off the fence.) My son\'s. Marian. Since 1998. He is in Torino; he sends money at Easter. Every August he comes, stands in the yard, and says «nu e gata». It is not ready. (A long pause.) If it were ready, he would have to come home.', action: (c) => c.startQuest('casaMarian'), next: 'hub' } },
  });
  add(D, 'cipcip', {
    front: [
      T('casaMarian', { text: 'What would it take to finish Marian\'s house?', cond: (c) => active(c, 'casaMarian', 20) && !c.flag('cm_asked'), next: 'cmCip' }),
      T('casaMarian', { text: 'The hands are ready, Cip-Cip.', cond: (c) => active(c, 'casaMarian', 20) && clacaHands() >= 6, next: 'cmGo' }),
      T('casaMarian', { text: 'Start with whoever comes.', cond: (c) => active(c, 'casaMarian', 20) && clacaHands() >= 2 && clacaHands() < 6, next: 'cmRoof' }),
    ],
    nodes: {
      cmCip: { text: 'A clacă. Twenty people, one morning, a lamb and a band: that is how houses were finished before there were builders. Bricks I have. Hands I do not. Find me six pairs of hands — good ones or loud ones; both are useful.', action: (c) => c.set('cm_asked'), next: 'hub' },
      cmGo: { text: 'Tomorrow at seven, then. (He whistles: cip-cip.) I will bring the lamb. I have always wanted to say that.', action: (c) => { c.set('cmDay', day(c) + 1); c.setStage('casaMarian', 30); }, next: 'hub' },
      cmRoof: { text: 'Then a roof. A house with a roof is a house; without one, it is a project. Tomorrow at seven.', action: (c) => { c.set('cmDay', day(c) + 1); c.setStage('casaMarian', 30); }, next: 'hub' },
    },
  });
  const CLACA_LINES = {
    ionel: 'With Fulger and the cart? (He pats the horse.) Fulger hauled the bricks for half this street in 1998. He will want to finish the job. Seven? Fulger gets up at five.',
    nelu: 'Hm. (Clang.) A balcony. Iron. Round at the corners. I bring it.',
    costel: 'The wiring. Wire is what I do. (He looks at the house.) There is no wiring. There will be wire.',
    gica: 'Theory: a clacă is the last form of communism that works. I come, to observe it.',
    turbo: 'Music? At a clacă? (He grins.) I park the Dacia at the gate, doors open, and the manele do the rest. Bricks go up faster with manele. Science.',
    bebe: 'Țuică for a clacă is not a drink, it is mortar. I bring a damigeană.',
    haralambie: 'A clacă without a priest is a building site; with a priest it is a house. I come, with the holy water. I do not carry bricks.',
  };
  for (const [id, line] of Object.entries(CLACA_LINES)) {
    add(D, id, {
      options: [T('casaMarian', { text: 'Will you come to a clacă at number seven, for Vasile\'s Marian?', cond: (c) => active(c, 'casaMarian', 20) && !c.flag('cm_' + id), next: 'cmHelp' })],
      nodes: { cmHelp: { text: line, action: (c) => c.set('cm_' + id), next: 'hub' } },
    });
  }
  // Mitică and Tache: each comes only if the other does; whoever is asked second comes «first»
  for (const [id, other, name] of [['mitica', 'tache', 'Tache'], ['tache', 'mitica', 'Mitică']]) {
    add(D, id, {
      options: [T('casaMarian', { text: 'Will you come to a clacă at number seven, for Vasile\'s Marian?', cond: (c) => active(c, 'casaMarian', 20) && !c.flag('cm_' + id), next: 'cmPair' })],
      nodes: {
        cmPair: {
          text: (c) => (c.flag('cm_wait_' + other) ? `${name} comes only if I come? Then I come FIRST. Before seven. With my own trowel.` : `Is ${name} coming? (He looks at ${name}'s house.) …Then I come only if he comes. And I come first.`),
          action: (c) => { if (c.flag('cm_wait_' + other)) { c.set('cm_mitica'); c.set('cm_tache'); } else c.set('cm_wait_' + id); },
          next: 'hub',
        },
      },
    });
  }

  // ================================================================ THE WATCHMAN'S HOUSE (Drumul Combinatului 4)
  add(D, 'paznic', {
    front: [
      T('casaPaznic', { text: 'Who is building the house at number four, on Drumul Combinatului?', cond: (c) => PNM(c) && fresh(c, 'casaPaznic'), next: 'cpStart' }),
      T('casaPaznic', { text: 'Your notice, Paznic Dumitru.', cond: (c) => active(c, 'casaPaznic', 30), next: 'cpNotice' }),
    ],
    nodes: {
      cpStart: { text: '(He straightens his cap.) My wife. Mioara. In Valencia since 2003, with our girl; she cleans for a Spanish family that has three of everything. She sends money for the house, for when I stop guarding. (A pause.) I cannot stop. Nobody has given me the notice. A man guards until he is told.', action: (c) => c.startQuest('casaPaznic'), next: 'hub' },
      cpNotice: { text: '(He reads it standing at attention.) «…încetarea serviciului de pază…» (He reads it again, aloud, the way men read a letter from the front.) Thirty-five years. (He takes off his cap.) Tomorrow at eight, at number four. The fifth pillar is for the man of the house to lay.', action: (c) => { c.set('cpDay', day(c) + 1); c.setStage('casaPaznic', 40); }, next: 'hub' },
    },
  });
  add(D, 'mirela', {
    front: [
      T('casaPaznic', { text: 'A notice ending the Paznic\'s guard of the Combinat.', cond: (c) => active(c, 'casaPaznic', 20) && !c.flag('cp_draft') && !c.flag('cp_forged') && !c.flag('cp_askPref'), next: 'cpMirela' }),
      T('casaPaznic', { text: 'The Prefecture says yes.', cond: (c) => active(c, 'casaPaznic', 20) && !!c.flag('cp_pref') && !c.flag('cp_draft'), next: 'cpDraft' }),
      T('casaPaznic', { text: 'Just stamp it, Doamna Mirela.', cond: (c) => active(c, 'casaPaznic', 20) && !!c.flag('cp_askPref') && !c.flag('cp_pref') && !c.flag('cp_forged'), next: 'cpForge' }),
    ],
    nodes: {
      cpMirela: { text: 'A notice? For Dumitru? (She actually stops the crossword.) Thirty-five years without a notice. (…) A State enterprise: the notice needs the Prefecture\'s word, by telephone, 0234-555-100. Or I stamp it with the Primărie\'s stamp, which is not the right stamp, and nobody checks.', action: (c) => c.set('cp_askPref'), next: 'hub' },
      cpDraft: { text: 'Then I draft it. (She types with two fingers, fast.) «…încetarea serviciului de pază la Combinat, începând de azi…» The Prefecture\'s number in the margin, the stamp at the bottom. Give it to him yourself. I would cry.', action: (c) => c.set('cp_draft'), next: 'hub' },
      cpForge: { text: '(Bang.) The Primărie\'s stamp. Round, red, not the right one. (She blows on it.) He will know. He will take it anyway. Men who wait thirty-five years take what comes.', action: (c) => c.set('cp_forged'), next: 'hub' },
    },
  });
  add(D, 'relu', {
    front: [T('casaPaznic', { text: 'The loan on the house at Drumul Combinatului 4…', cond: (c) => active(c, 'casaPaznic', 20) && !c.flag('cp_paid') && !c.flag('bankBankrupt') && !c.flag('feriJailed') && !c.flag('enforcersDone'), next: 'cpLoan' })],
    nodes: {
      cpLoan: {
        text: '(He checks his book.) Mioara, Valencia, 2003: a credit of six hundred thousand, sung in three voices. The house is collateral. One hundred and fifty thousand closes it — principal, and harmony.',
        options: [
          T('casaPaznic', { text: 'One hundred and fifty thousand.', cond: (c) => c.money() >= 150000, action: (c) => { c.pay(150000); c.set('cp_paid'); }, next: 'cpPaid' }),
          { text: 'Later.', next: 'hub' },
        ],
      },
      cpPaid: { text: '(He writes ACHITAT across the page, in pencil, which he can rub out.) The bank thanks you. The choir will sing it at nine tomorrow. It is in D minor.', next: 'hub' },
    },
  });
  add(D, 'feri', {
    options: [T('casaPaznic', { text: 'The house at number four, on Drumul Combinatului…', cond: (c) => c.active('casaPaznic') && !c.flag('cp_feri'), next: 'cpFeri' })],
    nodes: { cpFeri: { text: '(He looks at you the way he looks at a door.) Collateral. We knock on collateral. (He cracks his knuckles.) If somebody pays, we stop knocking. Simple music.', action: (c) => c.set('cp_feri'), next: 'hub' } },
  });
  add(D, 'cipcip', {
    options: [T('casaPaznic', { text: 'The Paznic\'s house, at number four…', cond: (c) => c.active('casaPaznic') && !c.flag('cp_cip'), next: 'cpCip' })],
    nodes: { cpCip: { text: 'Five pillars: three finished, one half, one in spirit. The one in spirit, the family said, is for the man of the house. The man of the house is at the Combinat, guarding nothing, very well.', action: (c) => c.set('cp_cip'), next: 'hub' } },
  });

  // ================================================================ THE REOPENING (the Căminul Cultural)
  add(D, 'floarea', {
    front: [
      T('redeschiderea', { text: 'The cămin is the village\'s again.', cond: (c) => PNM(c) && c.succeeded('caminSatului') && fresh(c, 'redeschiderea'), next: 'rdStart' }),
      T('redeschiderea', { text: 'The programme is ready.', cond: (c) => active(c, 'redeschiderea', 20) && !!c.flag('rd_swept') && actsReady() >= 1, next: 'rdReady' }),
    ],
    nodes: {
      rdStart: { text: 'Then it is dirty. (She takes off her apron, which means business.) Twenty years of dust and one discotecă. Saturday night we open it — with a programme, like in 1987: the school, a choir, music, a buffet. Find me a programme. I will find the brooms.', action: (c) => c.startQuest('redeschiderea'), next: 'hub' },
      rdReady: { text: (c) => `(She reads your list.) ${actsReady() >= 4 ? '…It will do.' : '…It is short. A short programme is still a programme.'} (From her, the highest praise.) Saturday, half past seven. I have bought a tablecloth.`, action: (c) => c.setStage('redeschiderea', 30), next: 'hub' },
    },
  });
  const ACT = {
    maria: ['rd_swept', 'Will you help sweep the cămin, for the reopening?', 'Sweep? I will bring Veta, Ileana, Lenuța and Geta, and the brooms, and the opinions. Twenty years of dust: by the evening it will be twenty minutes.'],
    profesoara: ['rd_school', 'Will the school recite at the reopening?', 'The third class will recite. (She looks at her register.) Ionuț will forget the second verse; Maricica will say it for him. That is how the cămin has always worked.'],
    nuya: ['rd_nuya', 'Will you sing at the reopening of the cămin?', 'Nuya at the cămin! (He spins the tricycle round.) In 1998 they did not let Nuya in: too young, too loud. Now Nuya is only too loud.'],
    bebe: ['rd_bebe', 'Will you run the bar at the reopening?', 'The bar of my rival? (He thinks.) At half price. For one night. So that they see what they are missing at the inn.'],
    turbo: ['rd_turbo', 'A discotecă at the reopening — your car stereo?', 'THE DACIA AT THE CĂMIN? Doors open? (He is already reversing, in his head.) I have the cassette of 1998. My father\'s. It stops at 23:47.'],
  };
  for (const [id, [flag, ask, line]] of Object.entries(ACT)) {
    add(D, id, {
      options: [T('redeschiderea', { text: ask, cond: (c) => active(c, 'redeschiderea', 20) && !c.flag(flag), next: 'rdAct' })],
      nodes: { rdAct: { text: line, action: (c) => c.set(flag), next: 'hub' } },
    });
  }
  for (const node of ['hub', 'after', 'busk']) {
    addTo(D, 'bankcor', node, [T('redeschiderea', { text: 'Will Bank-Cor sing at the reopening of the cămin?', cond: (c) => active(c, 'redeschiderea', 20) && !c.flag('rd_choir'), next: 'rdChoir' })]);
  }
  add(D, 'bankcor', { nodes: { rdChoir: { text: '♪ We sang there in ninety-six… before we were a bank… ♪ (Three voices.) ♪ …yes, yes, yeees… no interest… this once… ♪', action: (c) => c.set('rd_choir'), next: (c) => (typeof D.bankcor.start === 'function' ? D.bankcor.start(c) : 'hub') } } });
  add(D, 'veta', {
    options: [T('redeschiderea', { text: 'Nuya will sing at the reopening of the cămin.', cond: (c) => c.active('redeschiderea') && !!c.flag('rd_nuya') && !c.flag('rd_veta'), next: 'rdVeta' })],
    nodes: { rdVeta: { text: 'Then I sit at the back. With cotton in my ears. (A pause.) Not too much cotton.', action: (c) => c.set('rd_veta'), next: 'hub' } },
  });
  add(D, 'sandu', {
    options: [T('redeschiderea', { text: 'Will you run the buffet at the reopening of the cămin?', cond: (c) => active(c, 'redeschiderea', 20) && !c.flag('rd_sandu'), next: 'rdSandu' })],
    nodes: { rdSandu: { text: (c) => (c.done('ciorbaLuiSandu') ? 'The buffet? (He puts his hand on his heart.) In Italy, when a theatre opens, there is a buffet. I bring two ceaune.' : 'With what? I have no stand yet. Help me open, and I feed the whole cămin.'), action: (c) => { if (c.done('ciorbaLuiSandu')) c.set('rd_sandu'); }, next: 'hub' } },
  });

  // ================================================================ STONE SOUP (Domnul Sandu)
  add(D, 'sandu', {
    front: [T('ciorbaPiatra', { text: 'Will you cook for the PNM?', cond: (c) => PNM(c) && c.done('ciorbaLuiSandu') && fresh(c, 'ciorbaPiatra'), next: 'cpiStart' })],
    nodes: { cpiStart: { text: 'For a party? Never. (He folds his arms.) For the village, yes. The evening before the election, before the debate, in the square: a ciorbă for everybody, free, from one pot. In Italy they call it minestrone. I call it spite. I have the pot, and a stone from my twelve metres. The rest, the village brings.', action: (c) => c.startQuest('ciorbaPiatra'), next: 'hub' } },
  });
  const STONE_LINES = [
    ['fasolist', 'fasole', 'Beans? For a ciorbă? (He looks offended, then thoughtful.) In ciorbă, beans are legal. Here: a bag. Do not tell the Mushroom it was us.'],
    ['ciupercist', 'ciuperci', 'Mushrooms for the village pot? If the Bean puts beans, the Mushroom puts mushrooms. More of them.'],
    ['veta', 'ceapa', 'Onions. (She hands over a braid.) Do not ask where from. I have brothers.'],
    ['ileana', 'cartofi', 'Potatoes! Real ones, from the earth. A sack. For the soul.'],
    ['leni', 'paine', 'Bread for a whole village? (She counts on her fingers.) Twelve loaves. Free — for the stone.'],
    ['floarea', 'leustean', 'Leuștean. At the END. Tell him.'],
    ['maria', 'smantana', 'Smântână, a whole jar, and my opinion: too much salt. I have not tasted it. I know.'],
    ['fanel', 'ceaun', 'The big ceaun? The one for the Boiling? (He looks at Meșterul Aurel; Aurel nods.) I bring it, and I stir. Clockwise: it will be evening.'],
    ['bebe', 'tuica', 'Țuică for the cooks. The cooks only. (He winks.) Everybody will be a cook.'],
    ['gheri', 'ardei', 'Hot peppers, șefu\'. The ones I do not put in the shawarma, because they are too hot. For the village: perfect.'],
    ['ilarion', 'sare', '(He takes a twist of paper out of his coat.) Salt. The one thing everybody forgets. (He gives it to you.) Tell Sandu: a pinch at the beginning, and then patience. I will come down for a bowl. I have not eaten with the village since 1989.'],
  ];
  for (const [tree, key, line] of STONE_LINES) {
    add(D, tree, {
      options: [T('ciorbaPiatra', { text: 'Domnul Sandu is making a ciorbă for the whole village, out of a stone…', cond: (c) => active(c, 'ciorbaPiatra', 20) && !c.flag('sp_' + key), next: 'stone_' + key })],
      nodes: { ['stone_' + key]: { text: line, action: (c) => c.set('sp_' + key), next: 'hub' } },
    });
  }
  void stoneIn;
}
