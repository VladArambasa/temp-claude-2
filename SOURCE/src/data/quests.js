// Quests. Each stage has a log line, objectives (computed live) and a compass target.
// Stage numbers go up; 100 means completed.
import { G, formatLei } from '../game.js';
import { STORY_QUESTS, dayName } from './questsStory.js';
import { BENZ_QUESTS } from './questsBenz.js';
import { BON_QUESTS } from './questsBon.js';
import { ROADS_QUESTS } from './questsRoads.js';
import { PNM_QUESTS } from './questsPnm.js';
import { PLM_QUESTS } from './questsPlm.js';
import { BON_ROAD_QUESTS } from './questsBonRoad.js';
import { BLOC_QUESTS } from './questsBloc.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });

export const LOCS = {
  square: pt(0, 4),
  cauldron: pt(-9.5, 2),
  factory: pt(208.6, 31),
  factoryHall: pt(209, 31),
  vault: pt(267.5, 47),
  cave: pt(-146, -279),
  monastery: pt(-214, -66),
  busStop: pt(8.6, 127.4),
  noticeBoard: pt(12, 15),
  costelCar: pt(12.6, -54.2),
  wheelBus: pt(169.1, -170.1),
  wheelYard: pt(-11.1, 131.5),
  ceaunari: pt(-136, 6),
  laneNW: pt(-40, -64),
  trashFire: pt(-38, -87),
  tractor: pt(-58, 148),
  forester: pt(-26, -139),
  lightBox: pt(26, 37.7),          // the box of the Iluminat Public, by the transformer (world/streetLights.js)
  relay: pt(125.0, -109.4),        // the relay cabinet at the foot of the Antena Mare (world/forest.js)
};

// A Matter of Fence: the Register already in the bag, or a key to the Archive already in the pocket
const fenceSkip = () => (has('propertyRecords') ? 50 : has('archiveKey') ? 40 : 0);

export const QUESTS = {
  late: {
    title: "You're Late", kind: 'main',
    desc: 'A man leaning on a fence at the bus stop told me I was late. For the peppers.',
    stages: {
      10: {
        log: 'Vasile says Doamna Floarea is waiting for me. North along the main road: the house with the big gate and the straight garden. "You will know it by the fear."',
        objectives: () => [{ text: 'Find Doamna Floarea' }],
        target: () => npc('floarea'),
      },
    },
    reward: { rep: { vasile: 5 }, lines: ['+5 Reputation with Nea Vasile', '+1 Sense of Urgency'] },
  },

  peppers: {
    title: 'The Three Peppers', kind: 'main',
    desc: 'Doamna Floarea needs three peppers for the Great Boiling: one red, one yellow, and one suspicious.',
    stages: {
      10: {
        log: 'Red: Tanti Leni\'s shop. Yellow: Dr. Ceapă "took it for research". Suspicious: the old factory, east of the village, where things grow wrong — inside the main hall (the small door in its west end), in the bed of glowing plants at the back.',
        objectives: () => {
          const r = has('pepperRed'), y = has('pepperYellow'), s = has('pepperSuspicious');
          const out = [
            { text: 'Find a red pepper', done: r },
            { text: 'Get the yellow pepper back from Dr. Ceapă', done: y },
            { text: 'Find a suspicious pepper at the factory', done: s },
          ];
          if (r && y && s) out.push({ text: 'Bring the three peppers to Doamna Floarea' });
          return out;
        },
        target: () => {
          if (!has('pepperRed')) return door('shop');
          if (!has('pepperYellow')) return door('tower_ceapa');
          // inside the hall: the bed of glowing plants at the back, by the far wall
          if (!has('pepperSuspicious')) return G.cells.current?.id === 'factory_hall' ? { x: 2.25, z: -22.55, cell: 'factory_hall' } : LOCS.factory;
          return npc('floarea');
        },
      },
    },
    reward: { items: [['woodenSpoon', 1]], money: 50000, rep: { floarea: 5 }, skills: { zacusca: 3 }, lines: ["Wooden Spoon of Doamna Floarea's Mother", '+50,000 LEI VECHI', '+5 Reputation with Doamna Floarea', 'Skill increased: Zacuscă'] },
    onDone: () => { G.quests.start('boiling'); },
  },

  boiling: {
    title: 'The Great Boiling', kind: 'main',
    desc: 'Once a year, Borcanu de Jos boils. For seventy-nine years the Golden Cauldron has gone to the Pătlăgeni.',
    stages: {
      10: {
        log: 'Doamna Floarea will not boil for the Pătlăgeni an eightieth time. Before she sets the date she wants three things: a jury that does not eat at the Mayor\'s table, the tomatoes stopped, and somebody on the ballot against the Mayor — because the Boiling decides the election.',
        objectives: () => {
          const f = G.flags;
          if (G.fac?.side() === 'plm') return [{ text: 'The Mayor sets the date of the Boiling, by the Statute of 1947 (Doamna Rodica has a job for you first)', done: !!f.boilingDay }];
          return [
            { text: 'A fair jury: the old Statute of the Boiling, from before 1947', done: !!f.statut1931 },
            { text: 'Stop whoever sends the tomatoes', done: !!f.iugaDefeated },
            G.fac?.side() === 'bon'
              ? { text: 'Moș Ilarion\'s receipt, printed to its last part: «the three peppers meet in the great pot»', done: (f.bonSec || 0) >= 8 || !!f.pnmRegistered }
              : { text: 'Somebody on the ballot against the Mayor: the PNM\'s list, registered', done: !!f.pnmRegistered },
            { text: 'Ask Doamna Floarea to set the date', done: !!f.boilingDay },
          ];
        },
        target: () => (G.fac?.side() === 'plm' ? npc('rodica') : npc('floarea')),
        auto: () => (G.flags.boilingDay ? 12 : 0),
      },
      12: {
        log: 'The date is set. The Great Boiling begins in the village square after sunset. "Do not be late. Not this time."',
        objectives: () => {
          const bd = G.flags.boilingDay, d = G.clock?.day ?? 1;
          if (!bd) return [{ text: 'Nobody came to the cauldron. Ask Doamna Floarea for another date' }];
          return [{ text: `The Great Boiling: ${bd === d ? 'tonight' : bd === d + 1 ? 'tomorrow night' : dayName(bd)}, after sunset, in the square (wait with [T] if needed)` }];
        },
        target: () => (G.flags.boilingDay ? LOCS.cauldron : npc('floarea')),
      },
      20: {
        log: 'The village has gathered around the cauldron. Twelve people and a man from the city.',
        objectives: () => [{ text: 'Speak to Doamna Floarea at the cauldron' }],
        target: () => npc('floarea'),
      },
      30: {
        log: 'I am stirring. Clockwise. Steady. If it burns, it is my fault, forever.',
        objectives: () => [{ text: 'Stir the zacuscă' }],
        target: () => LOCS.cauldron,
      },
      40: {
        log: 'The elders taste, one by one, behind their white cloth. Doamna Rodica smiles at everybody.',
        objectives: () => [{ text: 'The jury votes' }],
        target: () => LOCS.cauldron,
      },
    },
    reward: { items: [['zacuscaGreat', 3], ['ceaunulDeAur', 1]], money: 200000, rep: { floarea: 10, maria: 5, vasile: 5 }, skills: { zacusca: 6, cooking: 3 }, achievement: 'boiling', lines: ['The Golden Cauldron, for the first time since 1946, not to the Pătlăgeni', '+3 Jars of the Great Zacuscă', '+200,000 LEI VECHI', 'Title: Stirrer of the Cauldron'] },
    // the Pătlăgeni won
    rewardLost: { items: [['zacuscaGreat', 1]], skills: { zacusca: 3, cooking: 2 }, rep: { floarea: 5 }, lines: ['The Golden Cauldron goes to the Pătlăgeni, for the eightieth time', '+1 Jar of the Great Zacuscă (Floarea\'s, which nobody judged fairly)'] },
  },

  generator: {
    title: 'Let There Be Light (Eventually)', kind: 'side',
    desc: 'The generator in the village square stopped on a Tuesday. Nea Gică suspects sabotage.',
    stages: {
      10: {
        log: 'When the generator falls silent, the elders summon Costel. Costel comes with wire. Costel works at the Vulcanizare north of the square — or drinks in the tavern after six.',
        objectives: () => [{ text: 'Find Costel' }],
        target: () => npc('costel'),
      },
      20: {
        log: 'Costel needs three things: copper wire, his electrical tape (lent to Ionel two years ago) and one cigarette, for the ritual.',
        objectives: () => {
          const w = has('copperWire'), t = has('electricalTape'), c = has('cigarette');
          const out = [
            { text: G.removed?.['factory:copperWire'] ? 'Find copper wire (Mărsia sells it by the coil, up in Borcanu de Sus)' : 'Find copper wire (the factory has plenty; Mărsia, in Borcanu de Sus, sells it)', done: w },
            { text: 'Get the electrical tape back from Ionel', done: t },
            { text: 'Get one cigarette', done: c },
          ];
          if (w && t && c) out.push({ text: 'Bring everything to Costel' });
          return out;
        },
        target: () => {
          // (the factory's coil gone — to Aurel for a wheel, say — Mărsia's shelf has more)
          if (!has('copperWire')) return G.removed?.['factory:copperWire'] ? npc('marsia') : G.cells.current?.id === 'factory_hall' ? null : LOCS.factory;
          if (!has('electricalTape')) return npc('ionel');
          if (!has('cigarette')) return door('shop');
          return npc('costel');
        },
      },
      30: {
        log: 'Costel is performing the repair. Do not watch too closely; he says it makes the generator shy.',
        objectives: () => [{ text: 'Watch Costel repair the generator' }],
        target: () => pt(20, 31),
      },
    },
    reward: { money: 30000, rep: { costel: 5, gica: 3 }, skills: { repair: 4 }, factions: { mesteri: 5 }, achievement: 'generator', lines: ['Electricity restored to Borcanu de Jos', 'Street lamps: ON (theoretically)', '+30,000 LEI VECHI', '+5 Reputation with Costel'] },
    onDone: () => { G.flags.power = true; },
  },

  fence: {
    title: 'A Matter of Fence', kind: 'side',
    desc: 'Nea Mitică and Nea Tache have disputed forty centimetres of fence since 1998.',
    stages: {
      // (the forms are for people without a key: a key to the Archive already in the pocket —
      // Doamna Mirela's copy, for a hot dog — skips them, and the Register already in the bag
      // skips the Archive)
      10: {
        log: 'Only the old property records can settle it. The Primărie keeps them in its archive. The Mayor holds the key.',
        objectives: () => [{ text: 'Ask the Mayor about the old property records' }],
        target: () => npc('primar'),
        auto: () => fenceSkip(),
      },
      20: {
        log: 'The Archive opens only with Form 27/B, stamped. Forms are on the notice board in the square. The stamp is with Doamna Mirela, who is on break.',
        objectives: () => {
          const gotForm = has('request') || has('requestStamped');
          return [
            { text: 'Take Form 27/B from the notice board in the square', done: gotForm },
            { text: 'Get Form 27/B stamped in the Primărie', done: has('requestStamped') },
          ];
        },
        target: () => (has('request') || has('requestStamped') ? npc('mirela') : LOCS.noticeBoard),
        auto: () => fenceSkip() || (has('requestStamped') ? 30 : 0),
      },
      30: {
        log: 'Form 27/B is stamped. It looks almost official.',
        objectives: () => [{ text: 'Bring the stamped Form 27/B to the Mayor' }],
        target: () => npc('primar'),
        auto: () => fenceSkip(),
      },
      40: {
        log: () => (G.flags.archiveKeyFrom === 'mirela'
          ? 'I already have a key to the Archive of the Primărie: Doamna Mirela\'s copy, the one that came out of a hot dog. Form 27/B can stay on the notice board.'
          : 'The Mayor gave me the key to the Archive of the Primărie. "Do not touch the jars. There are four hundred. We counted. Twice."'),
        objectives: () => [{ text: 'Find the Agricultural Register of 1948 in the Archive' }],
        target: () => door('primarie'),
        auto: () => (has('propertyRecords') ? 50 : 0),
      },
      50: {
        log: 'I have the Agricultural Register of 1948. Someone will be very happy. Someone will be furious. Possibly the same person.',
        objectives: () => [{ text: 'Read the Register to Nea Mitică or Nea Tache' }],
        target: () => npc('mitica'),
      },
    },
    reward: { money: 40000, skills: { fenceLaw: 5, bureaucracy: 2 }, achievement: 'fence', lines: ['+40,000 LEI VECHI', 'Skill increased: Fence Law', '+1 Neighbourly Tension (Resolved, For Now)'] },
    onDone: () => {
      // the forms nobody needed any more go back on the notice board
      for (const id of ['request', 'requestStamped']) if (G.inventory.has(id)) G.inventory.remove(id, G.inventory.count(id));
      if (G.flags.fenceResolution === 'both') setTimeout(() => G.achieve('fenceBoth'), 1500);
    },
  },

  recipe: {
    title: 'The Sacred Recipe', kind: 'main',
    desc: 'The Original Recipe of the Order of the Sacred Borcan has vanished from the Archive.',
    stages: {
      10: {
        log: 'Father Borcan says the Recipe rested four hundred years in the cupboard of the Archive. On Tuesday, it was gone. He suspects the jar bandits of Peștera Cepei, or the Pepper Reformists, or both.',
        objectives: () => [{ text: 'Investigate the Archive of the monastery' }],
        target: () => door('monastery_archive'),
        auto: () => (G.flags.sawCupboard ? 20 : 0),
      },
      20: {
        log: 'The cupboard in the Archive is damp. The wall weeps. Father Borcan blames the bandits of Peștera Cepei. Brother Paftenie, the gardener, keeps talking about how dry the kitchen is.',
        objectives: () => [
          { text: 'Search Peștera Cepei for the Recipe (optional)', done: has('fakeRecipe') || !!G.flags.fakeRecipeShown },
          { text: 'Speak to Brother Paftenie' },
        ],
        target: () => npc('pafnutie'),
      },
      30: {
        log: 'Brother Paftenie knows something. He waters the garden at night and keeps mentioning that the kitchen is warm. And dry.',
        objectives: () => [{ text: 'Get the truth out of Brother Paftenie, or search the refectory' }],
        target: () => npc('pafnutie'),
      },
      40: {
        log: 'Paftenie moved the Recipe to save it from the damp: it is in the dry cupboard beside the stove, in the kitchen of the refectory.',
        objectives: () => [{ text: 'Take the Recipe from the dry cupboard in the refectory kitchen' }],
        target: () => door('monastery_refectory'),
        auto: () => (has('recipe') ? 50 : 0),
      },
      50: {
        log: 'I have the Original Recipe. It smells faintly of roasted pepper and four hundred years.',
        objectives: () => [{ text: 'Return the Recipe to Father Borcan' }],
        target: () => npc('borcan'),
      },
    },
    reward: { items: [['zacuscaMonastery', 2]], money: 100000, rep: { order: 10 }, factions: { manastire: 20 }, power: 'blessing', achievement: 'recipe', lines: ['Power learned: Blessing of the Borcan', '+2 Jars of Holy Zacuscă', '+100,000 LEI VECHI', 'You read the Recipe once, before you gave it back: cook «by the Original Recipe» at any stove'] },
    onStage: (n) => { if (n >= 40 && n < 100) G.flags.allow_orderKitchen = true; },
    onDone: () => { delete G.flags.allow_orderKitchen; G.flags.recipeOriginal = true; },
  },

  bureau: {
    title: 'Form 14b', kind: 'side',
    desc: 'The tree that fell on the road in 2016 cannot be removed without Form 14b.',
    stages: {
      10: {
        log: 'The Mayor wants Form 14b signed by the Ocolul Silvic. The forester wants it signed by the Mayor first. This may take a while. It has taken since 2016.',
        objectives: () => [
          { text: 'Get Form 14b stamped and signed (somehow)', done: has('form14bDone') },
          ...(has('form14bDone') ? [{ text: 'Return Form 14b to the Mayor' }] : []),
        ],
        target: () => (has('form14bDone') ? npc('primar') : npc('silviu')),
      },
    },
    reward: { money: 150000, skills: { bureaucracy: 5 }, achievement: 'bureau', lines: ['+150,000 LEI VECHI from a fund that cannot be named', 'Skill increased: Bureaucracy', '+1 Stamp of Approval (metaphorical)'] },
  },

  geta: {
    title: 'The Jar with the Golden Lid', kind: 'side',
    desc: 'Tanti Geta lost a jar of zacuscă with a golden lid. She says it was stolen.',
    stages: {
      10: {
        log: 'Geta says it was stolen by someone from Borcanu de Sus. Baba Maria says Geta left it under the bench at the bus stop. On Tuesday.',
        objectives: () => [
          { text: 'Find Tanti Geta\'s jar', done: has('jarGeta') },
          ...(has('jarGeta') ? [{ text: 'Return the jar to Tanti Geta' }] : []),
        ],
        target: () => (has('jarGeta') ? npc('geta') : LOCS.busStop),
      },
    },
    reward: { items: [['jarHoney', 1]], money: 25000, rep: { geta: 5 }, lines: ['+25,000 LEI VECHI', '+1 Jar of Honey', 'Do not tell Maria'] },
  },

  dacia: {
    title: 'The Key That Opens Nothing', kind: 'misc',
    desc: 'An old Dacia key. Nobody knows what it opens.',
    stages: {
      10: {
        log: 'Every Dacia in the county could be the one. Costel might know. Costel knows cars, especially the ones on blocks.',
        objectives: () => [{ text: 'Find what the Dacia key opens' }],
        target: () => (G.flags.askedCostelKey ? LOCS.costelCar : npc('costel')),
      },
      20: {
        log: 'The trunk of the Dacia on blocks contained… another key. This one says "U-650" on it. That is a tractor.',
        objectives: () => [{ text: 'Find the tractor this key belongs to' }],
        target: () => LOCS.tractor,
      },
    },
    reward: { achievement: 'dacia', lines: ['The mystery is solved', 'The mystery continues', 'Spada Ardeiului Străbun'] },
  },

  nuya: {
    title: 'Garlic for Nuya', kind: 'side',
    desc: 'Nuya\'s răcituri need garlic, and the babas who grow it will not sell to him. They say his boom box makes their hens stop laying.',
    stages: {
      10: {
        log: 'Three heads of garlic. Baba Veta sells eggs, advice and garlic by her gate; Baba Ileana sells potatoes and garlic. Do not mention Nuya. Do not hum the song.',
        objectives: () => {
          const n = G.inventory?.count('garlic') || 0;
          return [
            { text: `Buy three heads of garlic (${Math.min(3, n)}/3)`, done: n >= 3 },
            ...(n >= 3 ? [{ text: 'Bring the garlic to Nuya in the square' }] : []),
          ];
        },
        target: () => ((G.inventory?.count('garlic') || 0) >= 3 ? npc('nuya') : (G.clock && G.clock.hours < 19 && G.clock.hours >= 8 ? npc('veta') : npc('ileana'))),
      },
    },
    reward: { items: [['racituriMare', 1], ['casetaNuya', 1]], money: 0, rep: { nuya: 10 }, skills: { cooking: 2 }, achievement: 'garlicExpress', lines: ['+1 Great Bowl of Răcituri', '+1 Cassette: «Nicăieri în Rigmani»', '+10 Reputation with Nuya', 'Skill increased: Cooking'] },
  },

  lenutaJar: {
    title: 'A Jar for Borcanu de Sus', kind: 'side',
    desc: 'Tanti Lenuța has carried a jar for her daughter around Borcanu de Jos every day since 1994. Her daughter lives in Borcanu de Sus. The bus has a bend.',
    stages: {
      10: {
        log: 'Take Lenuța\'s jar up to her daughter Florica in Borcanu de Sus. The Rodac Trac leaves the Autogara every two hours, at even hours; Florica sits on the bench in front of her house.',
        objectives: () => [{ text: 'Take the jar to Florica in Borcanu de Sus' }],
        target: () => npc('florica'),
      },
      20: {
        log: 'Florica held the jar for a long time. Then she gave me a jar of her own for her mother: «Tell her it has no mushrooms.» It has mushrooms.',
        objectives: () => [{ text: 'Bring Florica\'s jar to Tanti Lenuța in Borcanu de Jos' }],
        target: () => npc('lenuta'),
      },
    },
    reward: { items: [['zacuscaCiuperci', 1]], money: 30000, rep: { lenuta: 10, florica: 10 }, achievement: 'lenuta', lines: ['+30,000 LEI VECHI', '+1 Jar of Mushroom Zacuscă', 'Tanti Lenuța might take the bus at Easter'] },
  },

  vault: {
    title: 'The Strategic Reserve', kind: 'side',
    desc: 'In the quarry behind the Combinat there is a steel door: DEPOZITUL STRATEGIC DE BORCANE NR. 1. It is locked. Behind it, says the sign, eighteen million jars.',
    stages: {
      10: {
        log: 'The door of the Strategic Reserve is locked, and the key went with the Director in 1989. The Paznic has guarded the Combinat since 1991; if anybody knows anything, he knows it and has told nobody.',
        objectives: () => [{ text: 'Ask the Paznic about the door in the quarry' }],
        target: () => npc('paznic'),
      },
      20: {
        log: 'The Paznic says the Director left the key with his secretary, who kept a copy of everything: Doamna Mirela, now the secretary of the Primărie (8:00–16:00, on break).',
        objectives: () => [{ text: 'Ask Doamna Mirela for the key of the Strategic Reserve' }],
        target: () => npc('mirela'),
      },
      30: {
        log: 'Doamna Mirela has the key, in her drawer, between the stamp and the receipts. She will hand it over against Request Form No. 89/C, signed by the guard of the site.',
        objectives: () => [{ text: 'Get Form 89/C signed by the Paznic at the Combinat' }],
        target: () => npc('paznic'),
        auto: () => (has('formVaultSigned') ? 40 : 0),
      },
      40: {
        log: 'The Paznic signed Form 89/C, in capitals. "AM PRIMIT DISPOZIȚIA." After thirty-five years, a piece of paper.',
        objectives: () => [{ text: 'Bring the signed Form 89/C to Doamna Mirela' }],
        target: () => npc('mirela'),
      },
      50: {
        log: 'I have the key of the Strategic Reserve. «If the pumpkin asks,» said Doamna Mirela, «you never saw me.»',
        objectives: () => [{ text: 'Open the Strategic Reserve, in the quarry behind the Combinat' }],
        target: () => (G.cells.current?.id === 'factory_vault' ? null : LOCS.vault),
        auto: () => (G.cells.current?.id === 'factory_vault' ? 60 : 0),
      },
      60: {
        log: 'Racks of jars from the floor to the vault, and at the far end, on a throne of crates, the Pumpkin King and his court of mutant vegetables.',
        objectives: () => [{ text: 'Defeat the Pumpkin King', done: !!G.flags.pumpkinKingDead }],
        target: () => (G.cells.current?.id === 'factory_vault' ? null : LOCS.vault),
        auto: () => (G.flags.pumpkinKingDead ? 70 : 0),
      },
      70: {
        log: 'The Pumpkin King is dead. The Strategic Reserve is, technically, liberated. Somebody should tell the guard.',
        objectives: () => [{ text: 'Tell the Paznic that the Reserve is clear' }],
        target: () => npc('paznic'),
      },
    },
    reward: { items: [['zacusca1989', 3]], money: 300000, rep: { paznic: 15, mirela: 5 }, skills: { brawling: 4, bureaucracy: 3 }, achievement: 'pumpkinKing', lines: ['+3 Jars of the Strategic Reserve', '+300,000 LEI VECHI', '+15 Reputation with Paznicul Dumitru', 'The Paznic finally has something to guard', 'The King\'s crown is in his loot: his court still waits for somebody to wear it'] },
  },

  fourWheels: {
    title: 'Patru Roți', kind: 'side',
    desc: 'Costel\'s Dacia 1300 has stood on three piles of bricks and one wheel since 2003. Costel would like it to stand on four wheels, «for dignity».',
    stages: {
      10: {
        log: 'Costel needs three Dacia wheels. He knows where they are, he just never had the time: one went into the forest with the bus in 1994 (the Lost Bus, past the forester\'s hut), one is in the yard of the abandoned house at the south end of the main road, and the Ceaunari, in their camp on the road to the monastery, «have everything that is round».',
        objectives: () => {
          const n = Math.min(3, G.inventory.count('wheelDacia'));
          return [{ text: `Find three Dacia wheels (${n}/3)`, done: n >= 3 }];
        },
        target: () => {
          if (!G.removed['forest:wheelBus']) return LOCS.wheelBus;
          if (!G.removed['yard:wheelAbandoned']) return LOCS.wheelYard;
          return LOCS.ceaunari;
        },
        auto: () => (has('wheelDacia', 3) ? 20 : 0),
      },
      20: {
        log: 'Three wheels. They are heavy, they are round, and they are going to Costel.',
        objectives: () => [{ text: 'Bring the three wheels to Costel', done: false }],
        target: () => npc('costel'),
      },
    },
    reward: { items: [['toolboxCostel', 1]], money: 120000, rep: { costel: 10 }, skills: { repair: 4 }, factions: { mesteri: 10 }, achievement: 'fourWheels', lines: ['Costel\'s Dacia stands on four wheels', '+1 Costel\'s Toolbox (+5 Repair)', '+120,000 LEI VECHI', '+10 Reputation with Costel'] },
  },

  nightFire: {
    title: 'Focul de la Miezul Nopții', kind: 'side',
    desc: 'Every night, after midnight, somebody in Borcanu de Jos burns rubbish: bags, slippers, an old raincoat. The village wakes up coughing. Agent-șef Bulă lent me the post\'s station (stație) to call it in, «in flagrant».',
    stages: {
      10: {
        log: 'Find who burns rubbish in the middle of the night, between one and half past three. Bulă thinks the smoke comes from the north-west part of the village, around Ulița Gardului. The burner only comes out when nobody is watching his yard: keep your distance, or wait for the hour somewhere out of sight.',
        objectives: () => [{ text: 'Find the rubbish fire, after one in the night' }, { text: 'Catch the burner in the act and call it in on the station', done: false }],
        target: () => (G.flags.trashHint ? LOCS.trashFire : LOCS.laneNW),
        auto: () => (G.flags.trashSeen ? 20 : 0),
      },
      20: {
        log: 'Behind his house, by the disputed fence, a barrel full of fire and Nea Tache stirring it with a stick: slippers, bags, a raincoat. Now: the station.',
        objectives: () => [{ text: 'Use the station near the fire while Nea Tache is burning (after one in the night)', done: false }],
        target: () => LOCS.trashFire,
      },
      30: {
        log: 'Called in. Agent-șef Bulă said «in the name of the law» four times and did not come. Nea Tache put the fire out himself, cursing Mitică. The station goes back to the police post.',
        objectives: () => [{ text: 'Return the station to Agent-șef Bulă' }],
        target: () => npc('bula'),
      },
      40: {
        log: 'Not on the station: on the telephone, 44-44-44. The firemen came from town in the middle of the night, put the fire out, fined Nea Tache and told nobody — a fire is theirs, not the police\'s. Agent-șef Bulă does not know there was a fire, nor whose. The station goes back to him; what I tell him is up to me.',
        objectives: () => [{ text: 'Return the station to Agent-șef Bulă (and decide what to tell him)' }],
        target: () => npc('bula'),
      },
    },
    reward: { money: 80000, rep: { bula: 10, mitica: 5, tache: -5 }, skills: { gossip: 3, fenceLaw: 2 }, achievement: 'nightWatch', lines: ['+80,000 LEI VECHI', '+10 Reputation with Agent-șef Bulă', 'The nights of Borcanu de Jos smell of nothing again', 'Nea Tache is not speaking to you (he was not speaking to anybody)'] },
    // the firemen's way, and Bulă told nothing
    rewardQuiet: { money: 40000, rep: { bula: 5, tache: 5 }, skills: { gossip: 1, fenceLaw: 2 }, achievement: 'nightWatch', lines: ['+40,000 LEI VECHI', '+5 Reputation with Agent-șef Bulă', 'The nights of Borcanu de Jos smell of nothing again', 'Bulă does not know who it was. Nea Tache does not know who called. Everybody is happy, except the barrel'] },
  },

  bankLoan: {
    title: 'Credit Armonios', kind: 'misc',
    desc: 'I borrowed money from Bank-Cor, the bank where the clerks sing. The contract was sung in three voices. Relu and Feri were in the bass line.',
    stages: {
      10: {
        log: 'Repay the loan at Bank-Cor (open 9:00–17:00) by the deadline. Seven days at most: Bank-Cor does not do eight.',
        objectives: () => {
          const L = G.flags.loan;
          return [{ text: L ? `Repay ${formatLei(L.owed)} at Bank-Cor by ${G.bank?.dueText(L.due) || '17:00'}` : 'Repay the loan at Bank-Cor' }];
        },
        target: () => door('bank'),
      },
      20: {
        log: 'I did not pay in time. Relu Pietricelu and Feri Sămădăul are coming down from Borcanu de Sus. I can still pay at the bank (with their travel expenses), or pay them when they find me — or fight them. If they win, everything starts again from the beginning.',
        objectives: () => [{ text: `Pay ${formatLei(G.bank?.lateOwed() || 0)}, or face Relu and Feri` }],
        target: () => (G.bank?.spawned ? null : door('bank')),
      },
    },
    reward: { lines: ['Loan closed', 'Relu and Feri stay on their bench'] },
  },

  // the street lamps of the village (world/streetLights.js): dark since the inauguration in 2009
  lumini: {
    title: 'The Street Lamps of 2009', kind: 'side',
    desc: 'The street lamps of Borcanu de Jos — a European project of 2009 — were lit exactly once, for eleven minutes, at the inauguration.',
    stages: {
      10: {
        log: 'The Mayor gave me the key of the box of the Iluminat Public (by the transformer, behind the generator) and sent me to Costel, who knows what street lamps need. Costel works at the Vulcanizare, north of the square — or drinks at the inn after six.',
        objectives: () => [{ text: 'Ask Costel what the street lamps need' }],
        target: () => npc('costel'),
      },
      20: {
        log: 'Costel: the lamps need bulbs — Tanti Leni has had a box of them under her counter since 2009 — and the box needs a big fuse, which the Combinat keeps on the control panel of its main hall, under the red button. He does the poles. I do the box.',
        objectives: () => {
          const b = has('becuriStradale'), f = has('sigurantaMare');
          const out = [
            { text: 'Buy the box of street-lamp bulbs from Tanti Leni', done: b },
            { text: 'Find a big fuse in the main hall of the Combinat', done: f },
          ];
          if (b && f) out.push({ text: 'Bring the bulbs to Costel' });
          return out;
        },
        target: () => {
          if (!has('becuriStradale')) return door('shop');
          if (!has('sigurantaMare')) return G.cells.current?.id === 'factory_hall' ? null : LOCS.factory;
          return npc('costel');
        },
      },
      30: {
        log: 'Costel has the bulbs, his ladder and his faith: tonight he climbs. My part is the box by the transformer — the key, the fuse, the lever up.',
        objectives: () => [{ text: 'Put the fuse in the box of the Iluminat Public and throw the lever' }],
        target: () => LOCS.lightBox,
      },
    },
    reward: { money: 40000, rep: { primar: 5, costel: 3 }, skills: { repair: 2 }, factions: { mesteri: 5 }, achievement: 'streetLights', lines: ['Street lamps of Borcanu de Jos: ON (really)', '+40,000 LEI VECHI', 'Costel: «The money of 2009 was for lamps and poles. They bought the bulbs. The rest paved a road.» The plaque on Aleea Prosperității, by the Șapca, says which.'] },
    onDone: () => { G.flags.luminiClue = true; },
  },

  // the telephone outside the village (systems/phone.js): the Antena Mare, dead since its
  // amplifier went to Dr. Ceapă's satellite dish
  antena: {
    title: 'The Antena Mare', kind: 'side',
    desc: 'Beyond the last houses of Borcanu de Jos the telephone is a brick. The Antena Mare, on its hill north-east of the village, used to cover the whole valley.',
    stages: {
      10: {
        log: 'Outside Borcanu de Jos there is no signal: the Primărie\'s little relay covers the village and not a metre more. The Antena Mare, on its hill north-east of the village (Poteca Antenei, from the north end of the main road), used to cover the whole valley. Something is wrong with it.',
        objectives: () => [{ text: 'See what is wrong with the Antena Mare' }],
        target: () => LOCS.relay,
      },
      20: {
        log: 'The relay cabinet at the foot of the Antena Mare has power and cables, and an empty slot marked AMPLIFICATOR. In the dust in front of it: one dry onion skin. Who in this valley peels onions for science?',
        objectives: () => [{ text: 'Find out who took the amplifier' }],
        target: () => door('tower_ceapa'),
      },
      30: {
        log: 'Dr. Ceapă «borrowed» the amplifier of the Antena Mare in 2016, for his satellite dish: with it he receives the onions of other worlds, and the sports channels. He will give it back for fifty thousand lei — or to somebody who can make his dish receive without it.',
        objectives: () => [{ text: 'Get the amplifier back from Dr. Ceapă' }],
        target: () => npc('ceapa'),
      },
      40: {
        log: 'The amplifier, warm and smelling faintly of onion, goes back in its slot in the relay cabinet at the foot of the Antena Mare.',
        objectives: () => [{ text: 'Put the amplifier back in the cabinet of the Antena Mare' }],
        target: () => LOCS.relay,
      },
    },
    reward: { rep: { primar: 3 }, skills: { repair: 3 }, achievement: 'antena', lines: ['Signal in the whole valley', 'Taxi Caxi and the Salvarea: a call away from anywhere', '+3 Repair'] },
    onDone: () => { G.flags.antenaFixed = true; },
  },
};

// the story of the Pătlăgeni, Mădălina Iuga, the factions and the election (questsStory.js)
Object.assign(QUESTS, STORY_QUESTS);
Object.assign(QUESTS, BENZ_QUESTS);
// the receipt of prophecy, and the prophecy's own errands (questsBon.js)
Object.assign(QUESTS, BON_QUESTS);
// the roads of 1.1.0: Sandu's ciorbă, the jar gang and the cămin, and the chairs of every road (questsRoads*.js)
Object.assign(QUESTS, ROADS_QUESTS);
Object.assign(QUESTS, PNM_QUESTS);
Object.assign(QUESTS, PLM_QUESTS);
Object.assign(QUESTS, BON_ROAD_QUESTS);
// Bloc A1, Scara A (1.2.0): the intercom of 1997, and the bloc's chair on every road (questsBloc.js)
Object.assign(QUESTS, BLOC_QUESTS);
