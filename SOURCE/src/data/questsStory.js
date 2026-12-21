// The quests of the story: the way home, the Pătlăgeni and Mădălina Iuga, the seven factions and
// the Liga, the PNM and the election, the corrupt road to the Prefect. Merged into QUESTS by
// quests.js. (Flags: systems/story.js; factions and corruption: systems/factions.js.)
import { G } from '../game.js';
import { IUGA_TUNNEL, onIugaPlateau } from '../world/layout.js';
import { CONAC } from '../world/plateau.js';
import { homemadeCount, bestJarQ } from '../systems/cooking.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const fac = (id) => G.fac?.get(id) ?? 0;
const done = (q) => !!G.quests?.isDone(q);
const failed = (q) => !!G.quests?.isFailed(q);
const stage = (q) => G.quests?.stage(q) ?? 0;
// on the plateau, or the way there: the gate behind the monastery
const onPlateau = () => G.cells?.current?.exterior && G.player && onIugaPlateau(G.player.pos.x, G.player.pos.z);
const viaTunnel = (t) => {
  if (G.cells?.current?.id === 'conac_iuga') return null;
  if (onPlateau() || !G.cells?.current?.exterior) return onPlateau() ? t : pt(IUGA_TUNNEL.east.x, IUGA_TUNNEL.east.z);
  return pt(IUGA_TUNNEL.east.x, IUGA_TUNNEL.east.z);
};
const plateauTarget = (t) => (onPlateau() ? t : viaTunnel(t));
const conacDoor = () => plateauTarget(door('conac_iuga') || pt(CONAC.x + 6, CONAC.z));
const sigs = () => (F().semnaturi || []).length;
// Thursday night, from half past eleven to a quarter to one: the Brotherhood in the temple (world/onionTemple.js)
const ritualNight = () => { const h = G.clock?.hours ?? 12, wd = (G.clock?.day ?? 1) % 7; return (wd === 3 && h >= 23.5) || (wd === 4 && h < 0.75); };
const inTempleForRitual = () => G.cells?.current?.id === 'onion_temple' && ritualNight();
const day = () => G.clock?.day ?? 1;
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
export const dayName = (d) => WEEK[((d % 7) + 7) % 7];   // day 1 is a Tuesday (clock.js: day % 7, Monday 0)
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${dayName(d)}`);

// the Statute of 1931 burned, and no copy in the bag yet
const statuteLost = () => !!F().statutBurned && !F().statut1931 && !has('statut1931') && !has('statut1931Stamped');

export const STORY_QUESTS = {
  // ================================================================ THE WAY HOME
  acasa: {
    title: 'The Way Home', kind: 'main',
    desc: 'The tunnel came down behind the bus that brought me. There must be a way out of Borcanu de Jos.',
    stages: {
      10: {
        log: 'The road to town goes through one tunnel, and the tunnel is a heap of rock again. Somebody here must know how one gets out of the valley.',
        objectives: () => [{ text: 'Ask the man at the bus stop about the tunnel', done: !!F().askedTunnel }],
        target: () => npc('vasile'),
        auto: () => (F().askedTunnel ? 20 : 0),
      },
      20: {
        log: 'Vasile: the tunnel is emptied «every three years, when the Mayor remembers there is a fund». Until then, nobody leaves Borcanu on their feet: over the rubble the gendarmes let through only the Salvarea\'s stretcher, to the hospital in Cucuieții din Deal, and the hospital sends you back where it found you. The Mayor is in the Primărie, eight to four.',
        objectives: () => [{ text: 'Ask the Mayor when the tunnel will be emptied', done: !!F().mayorTunnel }],
        target: () => npc('primar'),
        auto: () => (F().mayorTunnel ? 30 : 0),
      },
      30: {
        log: 'The Mayor: «After the Boiling and the elections.» The fund for the tunnel was spent on something with asphalt. There are two ways out of Borcanu, people say: win the Great Boiling and then the election, and the new mayor empties the tunnel; or make yourself so useful to the old one that he sends you to the Prefect in Cucuieții din Deal, in his own black car, through a tunnel they empty for him. And at the inn they whisper of a third: the hermit\'s receipt, paid in full. Whichever way, says Nea Bebe, nobody leaves the valley with the receipt unpaid.',
        objectives: () => {
          const out = [];
          const S = G.fac?.side();
          const sec = F().bonSec || 0;
          out.push({ text: F().bonTotal ? 'The receipt of prophecy: paid in full' : sec ? `The receipt of prophecy, paid in full (Nea Bebe\'s till): part ${sec} of 8` : 'The receipt of prophecy: Nea Bebe\'s till, at the inn', done: !!F().bonTotal });
          if (S !== 'plm' && S !== 'bon') {
            out.push({ text: 'The honest way: win the Great Boiling', done: F().boilingWinner === 'player' });
            out.push({ text: F().todorDead ? 'The honest way: win the mayoral election, as the PNM\'s candidate' : 'The honest way: win the mayoral election (the PNM of Claudiu V. Todor is the only other party)', done: !!F().electionWon });
          }
          if (S !== 'pnm' && S !== 'bon') out.push({ text: `The other way: be useful to the Pătlăgeni (corruption ${G.fac?.corruption() ?? 0} / 100)`, done: (G.fac?.corruption() ?? 0) >= 100 });
          if (!S) out.push({ text: 'The third way: sign Moș Ilarion\'s receipt, and pay it to the end', done: false });
          if (S === 'bon') out.push({ text: 'The third way: the receipt signed and paid — then down under the cellar of the inn, with the key marked NU', done: !!F().endingProphecy });
          return out;
        },
        target: () => null,
      },
    },
    reward: { lines: ['Out of Borcanu'] },
  },

  // ================================================================ THE ȘAPCA AND THE TOMATOES
  sapca: {
    title: 'The Șapca', kind: 'side',
    desc: 'Tanti Leni\'s Magazin Mixt is dying of a new shop: the Șapca, a franchise the Mayor opened on a new road, run by his wife. It sells tomatoes, and everything made of tomatoes, cheaper than anybody could grow them.',
    stages: {
      10: {
        log: 'Leni wants to know where the Șapca gets its tomatoes, in autumn, so many and so cheap, when no lorry ever comes. The Șapca is east of the bank, on Aleea Prosperității. Open eight to eight.',
        objectives: () => [{ text: 'Look round the Șapca', done: !!F().sawSapca }, { text: 'Find out how the goods come in', done: !!F().sawDelivery || !!F().sawIugaStamp }],
        target: () => door('sapca'),
        auto: () => (F().sawSapca && (F().sawDelivery || F().sawIugaStamp) ? 20 : 0),
      },
      20: {
        log: 'The crates in the Șapca\'s storeroom are stamped «IUGA — PLATOU — 1921», and they come at night, between one and three, through the back door: two men with a handcart, from the west. «Intrarea mărfii: noaptea.»',
        objectives: () => [{ text: 'Tell Tanti Leni' }],
        target: () => npc('leni'),
      },
    },
    reward: { money: 30000, rep: { leni: 10 }, lines: ['+30,000 LEI VECHI', '+10 Reputation with Tanti Leni', 'Leni will ask the right people about «Iuga»'] },
    onDone: () => { if (!G.quests.state.rosii) G.quests.start('rosii'); },
  },

  rosii: {
    title: 'Where the Tomatoes Grow', kind: 'main',
    desc: 'The tomatoes of the Șapca come from «Iuga — Platou — 1921», at night, from the west, by handcart. There is no plateau on any map of the valley.',
    stages: {
      10: {
        log: 'Somebody up at the monastery waters his garden at night. If two men with a handcart go west in the dark, Brother Paftenie has seen their lantern.',
        objectives: () => [{ text: 'Ask about the lanterns at night: the gardener of the monastery stays up (optional)', done: !!F().paftenieLanterns }, { text: 'Find the way to the plateau', done: !!F().sawTunnelGate || !!G.discovered?.platou }],
        target: () => (F().paftenieLanterns ? pt(IUGA_TUNNEL.east.x, IUGA_TUNNEL.east.z) : npc('pafnutie')),
        auto: () => (F().sawTunnelGate || G.discovered?.platou ? 20 : 0),
      },
      20: {
        log: 'Behind the monastery, a gate of iron bars in a rock face, and handcart tracks going in under it: the old tunnel, «1947» on the keystone, an onion carved beside it. It is padlocked — except at night, between one and three, when the handcart goes through. (The Brotherhood of the Onion, whoever they are, may have a key.)',
        objectives: () => [{ text: 'Go through the old tunnel to the plateau', done: !!G.discovered?.platou }],
        target: () => (G.discovered?.platou ? conacDoor() : pt(IUGA_TUNNEL.east.x, IUGA_TUNNEL.east.z)),
        auto: () => (G.discovered?.platou ? 30 : 0),
      },
      30: {
        log: 'A meadow in a cirque of the mountains: glasshouses, staked rows of tomatoes, a copper cauldron of bulion, and an old manor. In a rocking chair by its door sits a very small, very old woman in black and red, watching the tunnel. She has been expecting me.',
        objectives: () => [{ text: 'Speak to the old woman of the plateau', done: !!F().metIuga }],
        target: () => plateauTarget(npc('iuga')),
        auto: () => (F().metIuga ? 100 : 0),
      },
    },
    reward: { lines: ['Mădălina Iuga, born 1921', 'The tomato has a queen'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('rosii'), 50); },
  },

  borcanescu: {
    title: 'The Borcănescu File', kind: 'main',
    desc: 'For seventy-nine years the Great Boiling has been won by the Pătlăgeni, with tomatoes in their zacuscă, since the year Ion Borcănescu — the mayor in bronze in the square — fell. Something happened in 1947.',
    stages: {
      10: {
        log: 'Whatever happened to Borcănescu in 1947, the Primărie wrote it down, because the Primărie writes everything down and then locks it in the Archive. (The key: the Mayor\'s, or Doamna Mirela\'s copy.)',
        objectives: () => [{ text: 'Get into the Archive of the Primărie', done: has('archiveKey') || has('dosar1947') }, { text: 'Find the file on Ion Borcănescu', done: has('dosar1947') }],
        target: () => (has('archiveKey') ? door('primarie') : npc('mirela')),
        auto: () => (has('dosar1947') ? 20 : 0),
      },
      20: {
        log: 'Mădălina Iuga denounced Borcănescu in 1947, put Grigore Pătlăgeanu in his place and wrote a new Statute of the Great Boiling: the jury is the Mayor\'s household. The old Statute of 1931 — the jury of the elders of the guilds — was «abolished and filed», but never stamped as abolished. It was in the file. If the Primărie stamps it, it is the law again.',
        // (shown to the Mayor before this quest began, it went into his stove: the Brotherhood of the
        // Onion keeps a copy of everything the Primărie burns — world/onionTemple.js)
        objectives: () => (statuteLost()
          ? [{ text: 'The Statute burned in the Mayor\'s stove. Find a copy: the Brotherhood of the Onion keeps copies of what the Primărie burns' }]
          : [{ text: 'Read the file (and the Statute folded in it)', done: G.inventory?.read?.has('dosar1947') || G.inventory?.read?.has('statut1931') }, { text: 'Get the Statute of 1931 stamped at the Primărie (Doamna Mirela\'s stamp)', done: has('statut1931Stamped') }]),
        target: () => (statuteLost() ? npc('ceapa') : door('primarie')),
        auto: () => (has('statut1931Stamped') ? 30 : 0),
      },
      30: {
        log: 'The Statute of 1931 is stamped, and therefore true. Doamna Floarea will know what to do with it. The Mayor would also know what to do with it: he has a stove.',
        objectives: () => [{ text: 'Give the stamped Statute to Doamna Floarea (or to the Mayor)' }],
        target: () => npc('floarea'),
      },
    },
    reward: { rep: { floarea: 10 }, factions: { biserica: 5, manastire: 5, ceaunari: 5, fasolari: 5, ciupercari: 5, cepari: 5, mesteri: 5 }, lines: ['The Great Boiling will be judged by the elders of the guilds', '+10 Reputation with Doamna Floarea'] },
  },

  // ================================================================ THE FACTIONS
  cepari: {
    title: 'The Brotherhood of the Onion', kind: 'side',
    desc: 'Under Dr. Ceapă\'s tower, under the rug, there is a trapdoor, and on Thursday nights it opens.',
    stages: {
      10: {
        log: 'Dr. Ceapă: «Thursday. Midnight. Come alone. Bring the Ceremonial Onion.» The trapdoor under his rug opens at half past eleven.',
        objectives: () => [{ text: 'Have the Ceremonial Onion (Dr. Ceapă\'s, on his table)', done: has('onionCeremonial') }, { text: `Go down through the trapdoor on Thursday night, 23:30 – 00:45${G.clock && G.clock.day % 7 === 3 ? ' (tonight)' : ''}`, done: inTempleForRitual() }],
        target: () => door('onion_temple'),
        auto: () => (inTempleForRitual() ? 20 : 0),
      },
      20: {
        log: 'Candles, onion braids, eleven painted layers of the Great Onion lit from inside, and four people I know in a ring: Dr. Ceapă, Nea Gică, Moș Pantelimon and Baba Veta.',
        objectives: () => [{ text: 'Be initiated by the Great Peeler' }],
        target: () => npc('ceapa'),
      },
    },
    reward: { items: [['cheieTunel', 1]], factions: { cepari: 25 }, skills: { gossip: 3 }, lines: ['Frate al Cepei', 'The Old Key of the Tunnel (to the plateau)'] },
    onDone: () => { G.flags.cepariInitiated = true; G.flags.tookTunnelKey = true; },
  },

  hrisov: {
    title: 'The Hrisov of 1612', kind: 'side',
    desc: 'The charter of Prince Radu Mihnea gave the Order of the Sacred Borcan «the high meadow behind the mountain». It went missing in 1947, the year Borcănescu fell.',
    stages: {
      10: {
        log: 'Father Borcan says the hrisov was taken from the Archive of the monastery in 1947, «by a young woman with a basket of tomatoes, who came to confession and did not confess anything». Whoever holds the plateau would want it out of the way.',
        objectives: () => [{ text: 'Find the hrisov', done: has('hrisov') }],
        target: () => (G.discovered?.platou ? conacDoor() : pt(IUGA_TUNNEL.east.x, IUGA_TUNNEL.east.z)),
        auto: () => (has('hrisov') ? 20 : 0),
      },
      20: {
        log: 'The Hrisov of 1612, out of its glass case in Mădălina Iuga\'s salon. By its seal, the plateau belongs to the Order. The Mayor would pay well for it to burn.',
        objectives: () => [{ text: 'Bring the hrisov to Father Borcan (or sell it to the Mayor)' }],
        target: () => npc('borcan'),
      },
    },
    reward: { money: 80000, factions: { manastire: 25 }, lines: ['+80,000 LEI VECHI (the Order\'s poor box, for once full)', 'The plateau belongs to the Order, on paper'] },
    onDone: () => { G.flags.hrisovReturned = true; },
  },

  mesteri: {
    title: 'The Same Nose', kind: 'side',
    desc: 'Mărsia comes down from Borcanu de Sus on the one o\'clock bus and beats Cip-Cip with a slipper, over an angle grinder lent in 2011. Cip-Cip waits for him every day at two. They have the same nose.',
    stages: {
      10: {
        log: 'Cip-Cip\'s mother, Marioara, told him once that his real father «welded the stars». There is only one welder in the valley. The Register of Civil Status for 1976 is in the Archive of the Primărie.',
        objectives: () => [{ text: 'Find Cip-Cip\'s birth in the Register of 1976 (the Archive of the Primărie)', done: has('certNastere') }],
        target: () => door('primarie'),
        auto: () => (has('certNastere') ? 20 : 0),
      },
      20: {
        log: 'Ciprian Fănică, born 3 March 1976. Father: Bălan Mărsia, welder, of Borcanu de Sus, who signed a declaration that was never delivered: «the addressee refused it». The addressee was Marioara\'s mother.',
        objectives: () => [{ text: 'Show the papers to Mărsia', done: !!F().mesteriMarsia }, { text: 'Show them to Cip-Cip', done: !!F().mesteriCip }],
        target: () => (F().mesteriMarsia ? npc('cipcip') : npc('marsia')),
        auto: () => (F().mesteriMarsia && F().mesteriCip ? 100 : 0),
      },
    },
    // (the sling comes from Mărsia's own hand, when he gives it: dialoguesStoryAdd.js; a save from
    // before that still gets it here)
    reward: { factions: { mesteri: 30 }, lines: ['Father and son', 'No more slippers'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('mesteri'), 50); },
    onDone: () => { G.flags.mesteriUnited = true; if (!G.flags.prastieGiven && !G.inventory.has('prastie')) { G.flags.prastieGiven = true; G.inventory.add('prastie', 1); } },
  },

  ceaun: {
    title: 'The Meadow of the Ceaunari', kind: 'side',
    desc: 'The Primărie has sent the Ceaunari a paper: «EVACUARE». The Mayor wants their meadow, for the Șapca\'s new glasshouses.',
    stages: {
      10: {
        log: 'Meșterul Aurel says his grandfather was paid for the Communal Cauldron, in 1952, with this meadow, «as long as the cauldron holds». There was a contract. The Archive of the Primărie keeps everything.',
        objectives: () => [{ text: 'Find the contract of 1952 in the Archive of the Primărie', done: has('contract1952') }],
        target: () => door('primarie'),
        auto: () => (has('contract1952') ? 20 : 0),
      },
      20: {
        log: 'Contract nr. 4 / 1952: the meadow, to Meșterul Ilie and his clan, as long as the Communal Cauldron holds. It holds.',
        objectives: () => [{ text: 'Show the contract to the Mayor (or lose it for him)' }],
        target: () => npc('primar'),
      },
      30: {
        log: 'The Mayor has withdrawn the paper, in a voice like a tyre going down.',
        objectives: () => [{ text: 'Tell Meșterul Aurel' }],
        target: () => npc('aurel'),
      },
    },
    reward: { items: [['ceaunNeutru', 1]], factions: { ceaunari: 30 }, lines: ['The meadow stays with the Ceaunari', 'The Neutral Ceaun (one jar more a batch, and better)'] },
  },

  unire: {
    title: 'Zacusca Unirii', kind: 'side',
    desc: 'Two towers, two Grand Zacuscari, forty-four voters each, beating each other with bats every Wednesday and Friday since 1979 over a bean and a mushroom.',
    stages: {
      10: {
        log: 'Teofil Fasolescu and Nea Hribu are cousins: their mothers, Ana and Lina, were the daughters of Mama Tudora of Borcanu de Sus, who died in 1974. Her recipe notebook went to the old townhall up there, «so that neither of us has it».',
        objectives: () => [{ text: 'Find Mama Tudora\'s notebook (the old townhall of Borcanu de Sus)', done: has('caietTudora') }],
        target: () => door('townhall_sus'),
        auto: () => (has('caietTudora') ? 20 : 0),
      },
      20: {
        log: 'Mama Tudora\'s zacuscă had a handful of beans AND a handful of mushrooms: «one for Ana, one for Lina, so they do not fight». And never a tomato.',
        objectives: () => [{ text: 'Show the notebook to Teofil Fasolescu', done: !!F().unireFasole }, { text: 'Show it to Nea Hribu', done: !!F().unireHribu }],
        target: () => (F().unireFasole ? npc('hribu') : npc('fasolar')),
        auto: () => (F().unireFasole && F().unireHribu ? 30 : 0),
      },
      30: {
        log: 'They will meet at the fire of the Ceaunari — the only ground in the valley that belongs to neither — at eight in the evening, on a day that is not a fighting day. Bring what Mama Tudora\'s zacuscă needs: two eggplants, two peppers, an onion, oil, a handful of beans, three mushrooms, and the empty jars.',
        objectives: () => [{ text: 'Be at the Ceaunari\'s fire between eight and eleven, not on a Wednesday or a Friday' }, { text: 'Cook Mama Tudora\'s zacuscă, with both of them' }],
        target: () => pt(-141, 20),
      },
    },
    reward: { items: [['zacuscaUnirii', 2]], factions: { fasolari: 30, ciupercari: 30 }, skills: { zacusca: 5 }, achievement: 'unire', lines: ['The towers make peace (on Wednesdays and Fridays they still fight, for the exercise)', 'You know Zacusca Unirii: cook it at any stove', '+2 Zacusca Unirii'] },
    onDone: () => { G.flags.recipeUnirii = true; G.flags.unireDone = true; },
  },

  sabotajCiuperci: {
    title: 'Teeth for the Mushrooms', kind: 'side',
    desc: 'Teofil Fasolescu has an idea for Friday. The mushrooms of the Ciupercari dry on strings under the ceiling of their tower.',
    stages: {
      10: {
        log: 'Two mutant seeds of the Combinat crumbled over the strings of drying mushrooms, when the Mushroom tower sleeps (after eleven at night, when Nea Hribu goes up to bed): by Friday the mushrooms will have teeth.',
        objectives: () => [{ text: `Get two mutant seeds (${Math.min(2, G.inventory?.count('mutantSeed') || 0)}/2)`, done: has('mutantSeed', 2) }, { text: 'Crumble them over the drying mushrooms, in the Mushroom tower, at night' }],
        target: () => (has('mutantSeed', 2) ? door('tower_ciuperci') : pt(208.6, 31)),
        auto: () => (F().mushroomsSpoiled ? 20 : 0),
      },
      20: {
        log: 'Done. On Friday, in the square, the Ciupercari will open their jars, and their jars will open back.',
        objectives: () => [{ text: 'Tell Teofil Fasolescu' }],
        target: () => npc('fasolar'),
      },
    },
    reward: { money: 60000, factions: { fasolari: 25, ciupercari: -30 }, lines: ['+60,000 LEI VECHI', 'The Bean thanks you; the Mushroom will find out'] },
    onDone: () => { G.flags.sabotajCiuperciDone = true; if (G.quests.isActive('unire')) G.quests.fail('unire', 'Nea Hribu has found the seeds in his mushrooms. He knows whose friend you are. «Never,» he says. «Not at any fire.»'); },
  },

  sabotajFasole: {
    title: 'Something in the Beans', kind: 'side',
    desc: 'Nea Hribu has an idea for Wednesday. The beans of the Fasolari soak overnight in a barrel by the door of their tower.',
    stages: {
      10: {
        log: 'A Suspicious Jar — the green kind, the kind nobody knows when it went in — poured into the barrel of soaking beans by the Bean tower\'s door, at night, when the tower sleeps.',
        objectives: () => [{ text: 'Get a Suspicious Jar', done: has('jarSuspicious') }, { text: 'Pour it into the beans, at night' }],
        target: () => pt(-192, 141.6),
        auto: () => (F().beansSpoiled ? 20 : 0),
      },
      20: {
        log: 'Done. On Wednesday the iahnie of the Bean will be a story they tell for years.',
        objectives: () => [{ text: 'Tell Nea Hribu' }],
        target: () => npc('hribu'),
      },
    },
    reward: { money: 60000, factions: { ciupercari: 25, fasolari: -30 }, lines: ['+60,000 LEI VECHI', 'The Mushroom thanks you; the Bean will find out'] },
    onDone: () => { G.flags.sabotajFasoleDone = true; if (G.quests.isActive('unire')) G.quests.fail('unire', 'Teofil Fasolescu has eaten the iahnie. He knows whose friend you are. «Never,» he says. «Not at any fire.»'); },
  },

  liga: {
    title: 'The Mole of the Liga', kind: 'side',
    desc: 'Every Saturday the Șapca knows, before the Liga Anti-Roșie leaves the square, where it is going to march. Somebody tells them.',
    stages: {
      10: {
        log: 'Domnul Vânătoru wants the mole found. Whoever it is, they are paid by the Șapca, and the Șapca writes everything down somewhere. (The Liga marches on Saturday mornings; on Saturday afternoons, somebody might go and report.)',
        objectives: () => [{ text: 'Find out who reports to the Șapca', done: !!F().sawLiliSapca || G.inventory?.read?.has('registruSapca') }, { text: 'Tell Domnul Vânătoru — with proof' }],
        target: () => (F().sawLiliSapca || G.inventory?.read?.has('registruSapca') ? npc('vanatoru') : door('sapca')),
      },
    },
    reward: { items: [['megafon', 1]], lines: ['The Liga Anti-Roșie is yours: forty votes and a megaphone'] },
  },

  vinul: {
    title: 'Communion Wine', kind: 'side',
    desc: 'Baba Veta says the communion wine tastes of bulion, and that the Cutia Milei is empty every Sunday although every grandmother in the front pews puts in five thousand.',
    stages: {
      10: {
        log: 'The wine of the parish is kept by the iconostasis, and the parish keeps its accounts in a register on the lectern. Both are in the church, which is open every day.',
        objectives: () => [{ text: 'Look at the communion wine', done: has('mostraVin') }, { text: 'Find the parish accounts', done: has('registruParohial') || G.inventory?.read?.has('registruParohial') }],
        target: () => door('church'),
        auto: () => (has('mostraVin') && (has('registruParohial') || G.inventory?.read?.has('registruParohial')) ? 20 : 0),
      },
      20: {
        log: '«Vin — grad sacramental», over an older label: «Iuga — Roșii Fermentate». Twelve bottles bought from the Șapca for 480,000; twelve bottles written in the register for 4,800,000. The difference is a zero, and the Cutia Milei.',
        objectives: () => [{ text: 'Speak to Părintele Haralambie (not during the Liturgy)' }],
        target: () => npc('haralambie'),
      },
    },
    reward: { lines: ['The parish knows where its money goes'] },
  },

  // ================================================================ THE PNM
  todor: {
    title: 'Five Signatures', kind: 'main',
    desc: 'To stand in the election against the Mayor, the Partidul Național Muncitoresc of Căpitan (r.) Claudiu V. Todor needs a list of supporters: five signatures from five houses, registered at the Primărie.',
    stages: {
      10: {
        log: 'Five signatures from five houses. Who would sign against the Mayor, in Borcanu? People who owe me something, people who owe the Mayor nothing, and people who are against everything on principle.',
        objectives: () => [{ text: `Collect signatures for the PNM (${Math.min(5, sigs())}/5)`, done: sigs() >= 5 }],
        target: () => null,
        auto: () => (sigs() >= 5 ? 20 : 0),
      },
      20: {
        log: 'Five signatures. Now the Primărie must register the list, with a stamp. The stamp is with Doamna Mirela, who is on break, and the stamp is not.',
        objectives: () => [{ text: 'Register the list at the Primărie (stamp it)', done: !!F().pnmRegistered }],
        target: () => door('primarie'),
        auto: () => (F().pnmRegistered ? 30 : 0),
      },
      30: {
        log: 'The PNM is registered for the election, number 2 of 2.',
        objectives: () => [{ text: 'Report to Claudiu V. Todor' }],
        target: () => npc('claudiu'),
      },
    },
    reward: { items: [['legitimatiePNM', 1], ['insignaPNM', 1]], lines: ['Member of the PNM, card no. 0004', 'The road of the tomato is closed to you'] },
  },

  miting: {
    title: 'The Rally', kind: 'main',
    desc: 'The PNM\'s rally, in the square, by the statue of Ion Borcănescu. Claudiu V. Todor will speak. «You stand next to me. Look serious.»',
    stages: {
      10: {
        log: 'The rally: in the square, at six in the evening.',
        objectives: () => [{ text: `Be in the square at 18:00, ${F().mitingDay ? when(F().mitingDay) : 'tomorrow'}` }],
        target: () => pt(0, 8),
      },
      20: {
        log: 'Claudiu V. Todor is dead: a jar of bulion, thrown hard from the back of the crowd, while he was saying «asphalt». Before the Salvarea came, he pushed his green notebook into my hands: «Carry on. And not the gates.»',
        objectives: () => [{ text: 'Take the Captain\'s agenda' }],
        target: () => pt(0, 8),
        auto: () => (has('agendaTodor') ? 100 : 0),
      },
    },
    reward: { lines: ['The PNM\'s candidate: you', 'In memoriam Căpitan (r.) Claudiu V. Todor, who found the boot'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('miting'), 50); },
  },

  borcanul: {
    title: 'Lot 47', kind: 'main',
    desc: 'The jar that killed Claudiu V. Todor: Bulion Iuga, «LOT 47 — ȘAPCA — NU SE VINDE». Somebody threw it from the back of the crowd and walked away.',
    stages: {
      10: {
        log: 'Agent-șef Bulă says it was an accident: «jars fall». Jars do not fall forty metres, sideways. Baba Maria sees everything in the square; she saw this.',
        objectives: () => [{ text: 'Ask Baba Maria what she saw', done: !!F().mariaSawFeri }],
        target: () => npc('maria'),
        auto: () => (F().mariaSawFeri ? 20 : 0),
      },
      20: {
        log: 'Baba Maria: «A tall one in sunglasses, from up there, with a notebook. He got on the half past six Rodac Trac.» Feri Sămădăul, of Borcanu de Sus, who writes everything down.',
        objectives: () => [{ text: 'Get Feri\'s notebook, or his confession', done: has('carnetFeri') }],
        target: () => npc('feri'),
        auto: () => (has('carnetFeri') ? 30 : 0),
      },
      30: {
        log: '«TODOR. The rally. 18:00. From the crowd, by the statue. One jar, the heavy kind, lot 47. Paid: T.M., through the bank.» Bulă will not arrest his own cousin. The police of the county will, if somebody telephones them: 22-22-22.',
        objectives: () => [{ text: 'Telephone the police of the county (22-22-22) and report it' }],
        target: () => null,
      },
    },
    reward: { factions: { mesteri: 5, biserica: 5 }, lines: ['Feri Sămădăul, taken to Cucuieții din Deal', 'Nobody collects for Bank-Cor at your voters\' doors any more'] },
    onDone: () => { G.flags.feriJailed = true; G.flags.enforcersDone = true; },
  },

  agenda: {
    title: 'The Captain\'s Agenda', kind: 'main',
    desc: 'Claudiu V. Todor\'s campaign, in a green notebook, in block capitals, ruled: everything he meant to do before the election. It is mine now.',
    stages: {
      10: {
        log: 'Every faction is a block of votes, and each wants something. «Order. Discipline. Asphalt.» (Baba Maria will tell you how it stands, if you ask her.)',
        objectives: () => [
          { text: 'Unite the Zacuscari (or win one tower, at least)', done: !!G.quests?.isSucceeded('unire') || fac('fasolari') >= 20 || fac('ciupercari') >= 20 },
          { text: 'Win the Liga Anti-Roșie', done: G.fac?.liga() === 'won' },
          { text: 'Get the dead struck off the electoral roll', done: !!F().mortiStopped },
          { text: 'The Church, the Monastery, the Ceaunari, the Onion, the Meșteri: friends', done: ['biserica', 'manastire', 'ceaunari', 'cepari', 'mesteri'].filter((f) => fac(f) >= 20).length >= 4 },
          { text: 'Win the Great Boiling', done: F().boilingWinner === 'player' },
          { text: 'Ask Baba Maria for a forecast', done: !!F().pollDay },
        ],
        target: () => null,
        auto: () => (F().electionWon ? 100 : 0),
      },
    },
    reward: { lines: ['The agenda, carried out'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('agenda'), 50); },
  },

  morti: {
    title: 'The Dead Vote', kind: 'side',
    desc: 'Every election the PLM gets more votes than Borcanu has people. The difference lives in the cemetery.',
    stages: {
      10: {
        log: 'The PLM keeps its electoral roll on the president\'s desk in its headquarters on Ulița Prunilor (open eight to eight; the Mayor is there in the late afternoon).',
        objectives: () => [{ text: 'Get the PLM\'s electoral roll', done: has('listaElectorala') }],
        target: () => door('plm'),
        auto: () => (has('listaElectorala') ? 20 : 0),
      },
      20: {
        log: 'Popescu Ion, Ionescu Maria, Vasilescu Gheorghe, Dumitrescu Aurel: voted, every time. Their gravestones will have something to say about it.',
        objectives: () => [0, 1, 2, 3].map((i) => ({ text: ['Popescu Ion', 'Ionescu Maria', 'Vasilescu Gheorghe', 'Dumitrescu Aurel'][i] + '\'s grave', done: !!F()['grave_' + i] })),
        target: () => pt(64, -38),
        auto: () => ([0, 1, 2, 3].every((i) => F()['grave_' + i]) ? 30 : 0),
      },
      30: {
        log: 'One hundred and forty voters, all of them dead, all of them PLM. The Prefecture in Cucuieții din Deal can strike them off the roll, if it is asked by telephone: 0234-555-100.',
        objectives: () => [{ text: 'Telephone the Prefecture (0234-555-100)' }],
        target: () => null,
      },
    },
    reward: { lines: ['One hundred and forty voters fewer for the PLM', 'They will still get up at night. They just will not count.'] },
    onDone: () => { G.flags.mortiStopped = true; },
  },

  armata: {
    title: 'The King\'s Army', kind: 'side',
    desc: 'The crown of the Pumpkin King, brass, gilded, slightly sticky. In the Strategic Reserve his court of mutant peppers and aubergines is still waiting for somebody to wear it.',
    stages: {
      10: {
        log: 'Put on the crown and sit on the throne of crates in the Strategic Reserve. A king without a throne is a man in a hat.',
        objectives: () => [{ text: 'Wear the Crown of the Pumpkin King', done: G.inventory?.equipped?.head === 'crownPumpkin' }, { text: 'Sit on the throne in the Strategic Reserve', done: !!F().armyPledged }],
        target: () => (G.cells?.current?.id === 'factory_vault' ? null : pt(267.5, 47)),
        auto: () => (F().armyPledged ? 100 : 0),
      },
    },
    reward: { lines: ['The mutant peppers and aubergines of the Reserve march for you', 'Wear the crown on the plateau, and they come'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('armata'), 50); },
  },

  gatit: {
    title: 'Your Own Zacuscă', kind: 'side',
    desc: 'Doamna Floarea: «Every fool in this valley has an opinion about zacuscă. Have a jar instead.»',
    stages: {
      10: {
        log: 'A batch: two eggplants, two red or yellow peppers, an onion, a bottle of oil and two empty jars (Tanti Leni sells all of it). Cook it at Doamna Floarea\'s summer stove, at the edge of her garden, or at the fire of the Ceaunari.',
        objectives: () => [{ text: 'Cook a batch of zacuscă', done: (G.stats?.batchesCooked || 0) >= 1 }],
        target: () => npc('floarea'),
        auto: () => ((G.stats?.batchesCooked || 0) >= 1 ? 100 : 0),
      },
    },
    reward: { skills: { zacusca: 3, cooking: 2 }, rep: { floarea: 5 }, lines: ['Your own zacuscă: to eat, to show, and to throw'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('gatit'), 50); },
  },

  batalia: {
    title: 'The Battle of the Tomatoes', kind: 'main',
    desc: 'Every year Mădălina Iuga sees to it that the Pătlăgeni win the Great Boiling. This year somebody has to see to her first: with zacuscă. Homemade. «She is a hundred and five,» says Doamna Floarea. «You do not hit her with a shovel. You throw jars.»',
    stages: {
      10: {
        log: 'Only zacuscă you made yourself hurts her — every kind differently: garlic she cannot abide, beans knock her back, mushrooms keep working, hot ones burn, blessed ones and Mama Tudora\'s hit hardest, and tomato she eats. Her tomatoes, in gold chains, will come at me screaming manele: the Pumpkin King\'s court, if I wear his crown, will come too.',
        objectives: () => [
          { text: `Have jars of your own zacuscă (${Math.min(6, homemadeCount())}/6)`, done: homemadeCount() >= 6 },
          { text: 'The crown of the Pumpkin King and his army (optional)', done: !!F().armyPledged },
          { text: 'Mărsia\'s jar sling (optional)', done: has('prastie') },
        ],
        target: () => npc('floarea'),
        auto: () => (homemadeCount() >= 6 ? 20 : 0),
      },
      20: {
        log: 'Six jars and more. The plateau, then: through the old tunnel behind the monastery, to her conac.',
        objectives: () => [{ text: 'Challenge Mădălina Iuga at her conac' }],
        target: () => conacDoor(),
      },
      30: {
        log: 'She is on her balcony, throwing bulion. Her tomatoes are coming.',
        objectives: () => [{ text: 'Defeat her tomatoes', done: !!F().minionsDown }, { text: 'Defeat Mădălina Iuga with your own jars', done: !!F().iugaDefeated }],
        target: () => null,
      },
    },
    reward: { money: 150000, factions: { manastire: 10, biserica: 5, ceaunari: 5, fasolari: 5, ciupercari: 5, cepari: 5, mesteri: 5 }, skills: { zacusca: 6 }, achievement: 'iuga', lines: ['Mădălina Iuga surrenders, at a hundred and five', 'The monks take her in; the plateau goes back to the Order', 'The Great Boiling is free'] },
  },

  dezbatere: {
    title: 'The Debate', kind: 'side',
    desc: 'The evening before the election, in the square, Doamna Lăcrămioara asks the two candidates three questions, in front of everybody.',
    stages: {
      10: {
        log: 'The debate: the evening before the election, at seven, by the statue. The teacher moderates. The Mayor will have answers; they will be long.',
        objectives: () => [{ text: `Be in the square at 19:00, ${F().electionDay ? when(F().electionDay - 1) : 'the evening before the election'}, and speak to Doamna Lăcrămioara` }],
        target: () => (npc('profesoara') || pt(0, 8)),
      },
    },
    reward: { lines: ['The village has heard you'] },
  },

  alegeri: {
    title: 'The Election', kind: 'main',
    desc: 'After the Great Boiling, Borcanu de Jos chooses its mayor. It has chosen a Pătlăgeanu every time since 1947.',
    stages: {
      10: {
        log: 'Election day: polling at the Primărie, Secția de Votare Nr. 1, from eight to eight; the count at nine in the evening, read out in the square.',
        objectives: () => {
          const S = G.fac?.side(), out = [];
          if (F().electionCounted && !F().electionWon) {
            out.push({ text: 'Lost, to Pătlăgeanu. The Prefecture in Cucuieții din Deal can annul it, with proof (0234-555-100)' });
            return out;
          }
          out.push({ text: `Election day: ${F().electionDay ? `${dayName(F().electionDay)} (${when(F().electionDay)})` : 'soon'}${F().rerunDone ? ', again, with the county watching' : ''}` });
          if (S === 'pnm') out.push({ text: 'Be the PNM\'s candidate', done: !!F().todorDead });
          if (S === 'pnm') out.push({ text: 'Ask Baba Maria how the village would vote (optional)', done: F().pollDay === day() });
          if (S === 'plm') out.push({ text: 'Make sure of the result (the Mayor has a ballot box)', done: !!F().urnSwapped });
          out.push({ text: 'The count, at nine in the evening, in the square' });
          return out;
        },
        target: () => door('primarie'),
      },
    },
    reward: { lines: ['The commune has chosen'] },
  },

  contestatie: {
    title: 'The Appeal', kind: 'main',
    desc: 'The PLM won again, with the help of people who were not there, and some who were not alive. The Prefecture can annul an election, if it is shown why.',
    stages: {
      10: {
        log: 'Telephone the Prefecture in Cucuieții din Deal (0234-555-100) with proof: the dead on the roll, the jar of lot 47, the Șapca\'s black ledger, Feri\'s notebook, or the PLM\'s own ballot box, full before anybody voted (their headquarters on Ulița Prunilor, when nobody is in). Two things, at least.',
        objectives: () => [{ text: 'Telephone the Prefecture with proof' }],
        target: () => null,
      },
    },
    reward: { lines: ['The election will be held again, in two days'] },
  },

  // ================================================================ THE ROAD OF THE TOMATO
  livrare: {
    title: 'Deliveries', kind: 'side',
    desc: 'Doamna Rodica has work for a young man with legs: three crates, three customers, cash on delivery, no questions.',
    stages: {
      10: {
        log: 'A crate of tomato wine for the sacristy of the church (the Părinte expects it), a crate of bulion for Nea Bebe\'s kitchen, a crate of ketchup for Gheri.',
        objectives: () => [{ text: 'The wine, to Părintele Haralambie', done: !!F().delivVin }, { text: 'The bulion, to Nea Bebe', done: !!F().delivBulion }, { text: 'The ketchup, to Gheri', done: !!F().delivKetchup }],
        target: () => (!F().delivVin ? npc('haralambie') : !F().delivBulion ? npc('bebe') : !F().delivKetchup ? npc('gheri') : npc('rodica')),
        auto: () => (F().delivVin && F().delivBulion && F().delivKetchup ? 20 : 0),
      },
      20: {
        log: 'Three crates, three envelopes. Doamna Rodica counts in her head faster than the till.',
        objectives: () => [{ text: 'Back to Doamna Rodica, at the Șapca' }],
        target: () => npc('rodica'),
      },
    },
    reward: { money: 90000, corruption: 10, lines: ['+90,000 LEI VECHI', 'The Pătlăgeni know your face now'] },
    onDone: () => { G.flags.vinHint = true; },
  },

  colectare: {
    title: 'The Tax on Mixt', kind: 'side',
    desc: 'The Mayor has discovered a tax: «taxa pe mixt», for shops that sell more than one kind of thing. Exactly one shop in Borcanu sells more than one kind of thing.',
    stages: {
      10: {
        log: 'Tanti Leni owes the Primărie 300,000 lei of «taxa pe mixt». The Mayor wants it collected, today, by somebody who is not him.',
        objectives: () => [{ text: 'Collect 300,000 from Tanti Leni' }],
        target: () => npc('leni'),
        auto: () => (F().colectat ? 20 : 0),
      },
      20: {
        log: 'Collected. The envelope is heavier than money usually is.',
        objectives: () => [{ text: 'Bring it to the Mayor' }],
        target: () => npc('primar'),
      },
    },
    reward: { money: 100000, corruption: 15, lines: ['+100,000 LEI VECHI (a third, «for the trouble»)', 'Two hundred thousand to the commune, which is the Mayor, administratively'] },
  },

  lista: {
    title: 'Fresh Registrations', kind: 'side',
    desc: 'The PLM\'s electoral roll «needs updating»: ten new voters, from the newest graves.',
    stages: {
      10: {
        log: 'Copy the names off the ten newest graves in the cemetery into the roll — at night, when nobody is there but the people on the stones.',
        objectives: () => [{ text: 'Have the electoral roll', done: has('listaElectorala') }, { text: 'Copy the names of the newest graves, at night', done: !!F().listaCopied }],
        target: () => pt(84, -60),
        auto: () => (F().listaCopied ? 20 : 0),
      },
      20: {
        log: 'Ten fresh voters for the PLM, born between 1931 and 1958, died recently, still keen.',
        objectives: () => [{ text: 'Bring the roll to the Mayor' }],
        target: () => npc('primar'),
      },
    },
    reward: { money: 60000, corruption: 15, lines: ['+60,000 LEI VECHI', 'The cemetery has forty more votes'] },
    onDone: () => { G.flags.listaUpdated = true; },
  },

  raport: {
    title: 'A Crate for Vânătoru', kind: 'side',
    desc: 'Agent-șef Bulă needs «proof» that the Liga Anti-Roșie is a danger to public order.',
    stages: {
      10: {
        log: 'A crate of plateau tomatoes, in Domnul Vânătoru\'s shed behind the grey house by the bank. Bulă will «find» it there, and a man who hoards tomatoes cannot lead a league against them.',
        objectives: () => [{ text: 'Put the crate of tomatoes in Vânătoru\'s shed', done: !!F().vanatoruFramed }],
        target: () => pt(33.2, 23.0),
        auto: () => (F().vanatoruFramed ? 20 : 0),
      },
      20: {
        log: 'The crate is under the placards.',
        objectives: () => [{ text: 'Tell Agent-șef Bulă' }],
        target: () => npc('bula'),
      },
    },
    reward: { money: 50000, corruption: 15, lines: ['+50,000 LEI VECHI from the fund for civic vigilance', 'The Liga Anti-Roșie is lost to you, for good'] },
    onDone: () => {
      G.fac?.setLiga('lost');
      if (G.quests.isActive('liga')) G.quests.fail('liga', 'You framed Domnul Vânătoru. The Liga Anti-Roșie marches without you, for good.');
    },
  },

  juramant: {
    title: 'The Red Ring', kind: 'main',
    desc: 'Mădălina Iuga has offered me her hand. More exactly, the ring on it.',
    stages: {
      10: {
        log: '«Kiss the ring, and the valley opens for you: the tomatoes step aside, the Pătlăgeni open their doors, and when the time comes, the tunnel opens too.» There is no going back from it: the PNM will never have you.',
        objectives: () => [{ text: 'Kiss the red ring of Mădălina Iuga (or do not)' }],
        target: () => plateauTarget(npc('iuga')),
      },
    },
    reward: { items: [['inelRosu', 1]], corruption: 20, lines: ['The Red Ring of Mădălina Iuga', 'The road of the PNM is closed to you'] },
  },

  reteta: {
    title: 'A Recipe for the Plateau', kind: 'main',
    desc: 'Mădălina Iuga wants the Original Recipe of the Order of the Sacred Borcan, «to have it by me, for my old age».',
    stages: {
      10: {
        log: 'The Recipe is in the dry cupboard beside the stove of the monastery\'s kitchen, if it is home; or in my bag, if it is not home yet.',
        objectives: () => [{ text: 'Get the Original Recipe', done: has('recipe') }, { text: 'Bring it to Mădălina Iuga' }],
        target: () => (has('recipe') ? plateauTarget(npc('iuga')) : door('monastery_refectory')),
      },
    },
    reward: { money: 100000, corruption: 20, factions: { manastire: -40 }, lines: ['+100,000 LEI VECHI', 'You know the Zacusca Iuga (with tomatoes)'] },
    onDone: () => { G.flags.recipeIuga = true; },
  },

  fierbere: {
    title: 'Special Pepper', kind: 'main',
    desc: 'Doamna Rodica has a paper bag of red powder for Doamna Floarea\'s basket of peppers. «It looks like paprika.»',
    stages: {
      10: {
        log: 'A pinch over the peppers in Floarea\'s basket, by her summer stove at the edge of her garden — the night before the Boiling, or any night. Then the Mayor sets the date.',
        objectives: () => [{ text: 'Put the «special pepper» in Floarea\'s basket (when she is not looking)', done: !!F().fierbereSabotaged }],
        target: () => pt(-35.5, 57.5),
        auto: () => (F().fierbereSabotaged ? 20 : 0),
      },
      20: {
        log: 'Done. The Mayor has announced the Great Boiling for tomorrow night.',
        objectives: () => [{ text: `Be at the Great Boiling (${F().boilingDay ? when(F().boilingDay) : 'tomorrow'}, after sunset)`, done: !!F().boilingWinner }],
        target: () => pt(-11.1, 2.6),
        auto: () => (F().boilingWinner ? 100 : 0),
      },
    },
    reward: { money: 120000, corruption: 20, rep: { floarea: -40 }, lines: ['+120,000 LEI VECHI', 'The Pătlăgeni win the Golden Cauldron, for the eightieth time'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('fierbere'), 50); },
  },

  urna: {
    title: 'The Ballot Box', kind: 'main',
    desc: 'The PLM keeps a ballot box in its headquarters that is full already. On election day, before eight, it should be the one in the polling station.',
    stages: {
      10: {
        log: 'Take the full ballot box from the PLM\'s headquarters, and on election day, before eight in the morning, swap it for the empty one in the polling station (the corridor of the Primărie). Bulă will be at the door, looking at the ceiling.',
        // (the PLM's headquarters is open eight to eight, the Primărie from half past seven: take the box
        // the day before, swap it in the morning)
        objectives: () => [{ text: 'Take the PLM\'s ballot box from its headquarters on Ulița Prunilor (open eight to eight), before election day', done: has('urnaPLM') || !!F().urnSwapped }, { text: `Swap the boxes in the Primărie on election day (${F().electionDay ? dayName(F().electionDay) : 'soon'}), between half past seven, when it opens, and eight`, done: !!F().urnSwapped }],
        target: () => (has('urnaPLM') ? door('primarie') : door('plm')),
        auto: () => (F().urnSwapped ? 100 : 0),
      },
    },
    reward: { money: 150000, corruption: 20, lines: ['+150,000 LEI VECHI', 'The election is decided, before anybody has voted'] },
    onStage: (n) => { if (n === 100) setTimeout(() => G.quests.complete('urna'), 50); },
  },

  trimis: {
    title: 'The Envoy', kind: 'main',
    desc: 'Primarul Pătlăgeanu, re-elected, needs a man he trusts to carry something to the Prefect in Cucuieții din Deal, the capital of Urlați county. The tunnel will be emptied for his car.',
    stages: {
      10: {
        log: '«An envelope, a jar. You do not open either. My car leaves from the Primărie; they have emptied the tunnel for it. In Cucuieții din Deal you go to the Prefecture, you ask for the Prefect, you say "from Pătlăgeanu", and you leave both on his desk. Then — who knows? A man like you does not come back to Borcanu.»',
        objectives: () => [{ text: 'Take the envelope and the jar to the Mayor\'s black car, at the Primărie' }],
        target: () => door('primarie'),
      },
    },
    reward: { lines: ['Out of Borcanu, in the back of a black car'] },
  },
};

void bestJarQ; void failed; void stage; void done;
