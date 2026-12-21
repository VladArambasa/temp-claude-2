// THE QUESTS OF BLOC A1, SCARA A (1.2.0). The intercom that has not worked since 1997 (every road); and the
// twelfth chair of every road, the bloc's:
//   · the honest road, «Ședința»: eight flats at one meeting, the first with a quorum since the fourth of March
//     1997 — and a delegate for the Village Table (A: all eight; B: a quorum, five or more);
//   · the corrupt road, «Votul Blocului»: the register of the Asociație, with its nineteen voters (ten who
//     live there, nine on paper) and its debts — to Doamna Rodica, for the family (A), or kept, and the bloc
//     has a new administrator (B);
//   · the third road, «Becul»: the bulb of the second floor, dark since 2011, a leu from every flat and
//     patience (A: the old bulb of 2011, given, for the First Borcan); or unscrewed and pocketed (B).
// The words are in dialoguesBloc.js, the evenings in systems/bloc.js, the flats in world/bloc.js. Merged into
// QUESTS by quests.js.
import { G } from '../game.js';
import { FLATS, BLOC_DOOR } from '../world/bloc.js';

const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.quests.npcTarget(id);
const door = (cell) => G.quests.doorTarget(cell);
const pt = (x, z) => ({ x, z });
const F = () => G.flags;
const hour = () => G.clock?.hours ?? 12;
const day = () => G.clock?.day ?? 1;
const wd = () => day() % 7;
const WEEK = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday'];
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${WEEK[((d % 7) + 7) % 7]}`);
const B = () => G.bloc;
const DOOR = pt(BLOC_DOOR.x - 0.8, BLOC_DOOR.z);
// the meeting: a Tuesday, five to a quarter past, in front of the door
const tuesdayAtFive = () => wd() === 1 && hour() >= 16.95 && hour() < 17.3;
const MEET_AT = () => ({ x: BLOC_DOOR.x - 1.4, z: BLOC_DOOR.z, r: 9 });

// ---------------------------------------------------------------- the honest road: who will come to the meeting
// (sb_ap<n>: the flat has said it will come; Ap. 1 and Ap. 2 always come)
export const SB_FLATS = [3, 4, 5, 6, 7, 8];
export const sbComing = () => 2 + SB_FLATS.filter((n) => F()['sb_ap' + n]).length;
// the third road: a leu from each flat (bec_leu_<n>)
export const becLei = () => FLATS.filter((f) => F()['bec_leu_' + f.n]).length;
// the corrupt road: the four flats in debt, and the family's offer to each
export const VB_DEBTORS = [['pop', 'The Pops (Ap. 3): 1,240,000 for the water, since 2003'], ['stoica', 'The Stoicas (Ap. 5): 2,100,000, inherited with the flat'], ['zenovie', 'Nea Zenovie (Ap. 6): 380,000 («the pigeons drink too»)'], ['iosif', 'Domnul Iosif (Ap. 8): the Asociație owes him 40,000, since 1997']];
export const vbDebts = () => VB_DEBTORS.filter(([k]) => F()['vb_debt_' + k]).length;

export const BLOC_QUESTS = {
  // ================================================================ THE INTERCOM (every road)
  interfon: {
    title: 'Sunați Tare', kind: 'side',
    cast: ['rozalia', 'parvu', 'iosif', 'costel', 'mirela'],
    desc: 'The intercom of Bloc A1 has not worked since March 1997. Somebody has written «SUNAȚI TARE» next to it — ring loudly — and the whole bloc has rung loudly ever since.',
    stages: {
      10: {
        log: 'Since 1997. Doamna Rozalia, the administrator, would know why; the Colonel, on his chair by the door, would know to the minute.',
        objectives: () => [{ text: 'Ask Doamna Rozalia (or the Colonel) why the intercom does not work', done: !!F().if_why }],
        target: () => npc('rozalia') || npc('parvu'),
        auto: () => (F().if_why ? 20 : 0),
      },
      20: {
        log: 'March 1997: Domnul Iosif of Ap. 8 built the intercom a relay out of the spare parts of the Radioficare, and it worked for a week. The Asociație owed him forty thousand lei. The Colonel, its auditor, would not countersign the expense: there had been no decision of the general assembly before the works, and procedure is procedure. On the eighth of March Domnul Iosif took his relay home. The money has been in an envelope in Ap. 1 ever since.',
        objectives: () => [
          { text: 'The relay of 1997, from Domnul Iosif (Ap. 8)', done: has('releu1997') || !!F().if_relayIn },
          ...(F().if_req && !F().iosifPaid ? [
            { text: 'The request in three copies (carbon paper: Doamna Mirela, at the Primărie)', done: has('hartieIndigo') || !!F().if_triplicate },
            { text: 'The Colonel\'s countersignature, on all three', done: !!F().if_signed },
          ] : []),
        ],
        target: () => (F().if_req && !F().iosifPaid ? (!has('hartieIndigo') && !F().if_triplicate ? door('primarie') : !F().if_signed ? npc('parvu') : npc('rozalia')) : npc('iosif') || door('bloc')),
        auto: () => (has('releu1997') || F().if_relayIn ? 30 : 0),
      },
      30: {
        log: () => (F().if_stolen ? 'The relay, from Ap. 8, on a Sunday morning, unpaid for the second time. The wires at the door are the wires of 1981, and the wires of 1981 answer to one man.' : 'The relay. The wires at the door are the wires of 1981, and the wires of 1981 answer to one man.'),
        objectives: () => [{ text: 'Ask Costel to wire it into the intercom' }],
        target: () => npc('costel'),
      },
      40: {
        log: () => `Costel will come to the bloc ${F().if_day ? when(F().if_day) : 'tomorrow'}, between ten and twelve, with his wire.`,
        objectives: () => [{ text: `Be at the door of Bloc A1 ${F().if_day ? when(F().if_day) : 'tomorrow'}, ten to twelve` }],
        target: () => DOOR,
        meet: { when: () => !!F().if_day && day() >= F().if_day && hour() >= 10 && hour() < 12, at: () => ({ x: BLOC_DOOR.x - 1, z: BLOC_DOOR.z, r: 10 }), run: () => B()?.intercomScene() },
      },
    },
    reward: { rep: { rozalia: 10, parvu: 5 }, achievement: 'interfon', lines: ['The intercom of Bloc A1 works: the panel by the door', 'Silent since the eighth of March 1997'] },
    epilogue: {
      A: 'The intercom of Bloc A1 works, on the relay of 1997; when it rings in Ap. 2 the Colonel still answers «Cine e?», and writes down the answer.',
      none: 'Next to the intercom of Bloc A1 somebody has written «SUNAȚI TARE», and under it, in another hand, «DE CE?».',
    },
  },

  // ================================================================ THE HONEST ROAD: THE MEETING
  sedintaBloc: {
    title: 'The Owners\' Meeting', kind: 'side', road: 'pnm', chair: 'bloc',
    hint: 'Doamna Rozalia, on the bench in front of Bloc A1',
    cast: ['rozalia', 'parvu', 'ghita', 'saveta', 'bujor', 'marius', 'andreea', 'darius', 'zenovie', 'vanatoru', 'iosif', 'leni', 'claudiu'],
    desc: 'Doamna Rozalia: «A chair at the Village Table for Bloc A1 needs a delegate, and a delegate needs a meeting with a quorum: five flats of eight. Every Tuesday at five, in front of the door, for fifteen minutes. The last one with a quorum was on the fourth of March 1997. About an intercom.»',
    stages: {
      20: {
        log: 'Ap. 1 and Ap. 2 always come. Ap. 3, the Pops: Tanti Saveta\'s serial is at five, since 1995. Ap. 4, the engineer: not while Nea Zenovie\'s pigeons are over his balcony. Ap. 5, the Stoicas: not while the second floor is dark — Darius will not go up it. Ap. 6, Nea Zenovie: not until his pigeons have somewhere to go. Ap. 7, Domnul Vânătoru: not at a table with the engineer — something about 1988. Ap. 8, Domnul Iosif: not while the Asociație owes him for 1997.',
        objectives: () => [
          { text: 'Ap. 1 (Doamna Rozalia) and Ap. 2 (the Colonel): always', done: true },
          { text: 'Ap. 3 — the Pops: somebody to tape the serial at five', done: !!F().sb_ap3 },
          { text: 'Ap. 4 — Inginerul Bujor: the pigeons, off his balcony', done: !!F().sb_ap4 },
          { text: 'Ap. 5 — the Stoicas: light on the second floor', done: !!F().sb_ap5 },
          { text: 'Ap. 6 — Nea Zenovie: somewhere for the pigeons', done: !!F().sb_ap6 },
          { text: 'Ap. 7 — Domnul Vânătoru: 1988', done: !!F().sb_ap7 },
          { text: 'Ap. 8 — Domnul Iosif: the forty thousand of 1997', done: !!F().sb_ap8 },
          { text: `Then the meeting: a Tuesday at five, in front of the door (${sbComing()} of 8 flats will come; five make a quorum)` },
        ],
        target: () => {
          const f = F();
          if (!f.sb_ap5) return f.bec2Lit ? npc('andreea') : !has('becNou') ? door('shop') : f.blocLadder !== 'f2' ? (has('cheiaSubsol') ? door('bloc') : npc('rozalia')) : door('bloc');
          if (!f.sb_ap4 || !f.sb_ap6) return has('cheiaTerasei') ? npc('zenovie') : has('calculRezistenta') ? npc('rozalia') : f.pg_asked ? npc('bujor') : npc('zenovie');
          if (!f.sb_ap7) return has('ordinul1988') ? npc('vanatoru') : npc('bujor');
          if (!f.sb_ap8) return npc('iosif');
          if (!f.sb_ap3) return f.sb_tape ? npc('saveta') : npc('iosif');
          return DOOR;
        },
        meet: { when: () => tuesdayAtFive() && sbComing() >= 5 && F().sbTried !== day(), at: MEET_AT, run: () => B()?.meetingScene('pnm') },
      },
    },
    outcomes: {
      A: { reward: { rep: { rozalia: 15, parvu: 10, ghita: 10, saveta: 10, bujor: 10, marius: 10, andreea: 10, zenovie: 10, vanatoru: 10, iosif: 10 }, lines: ['Bloc A1 at the Village Table: Doamna Rozalia, with the register', 'Eight flats at one meeting, for the first time since 1997'] },
        flags: { blocTable: true, guest_rozalia: true, guest_parvu: true, guest_pop: true, guest_bujor: true, guest_stoica: true, guest_zenovie: true, guest_vanatoru: true, guest_iosif: true } },
      B: { reward: { rep: { rozalia: 10, parvu: 5 }, lines: ['Bloc A1 has a quorum: it decides, each flat for itself'] }, flags: { blocQuorum: true } },
    },
    epilogue: {
      A: 'Bloc A1, Scara A sent Doamna Rozalia to the Village Table with the register under her arm; on Tuesdays at five there are eight chairs in front of the door now, the Colonel minutes them, and on the second floor there is light.',
      B: 'Bloc A1 had its quorum on a Tuesday at five, the first since 1997, and voted that every flat would see to its own: the intercom, the bulb, the pigeons. Doamna Rozalia minuted it, in blue.',
      none: 'Every Tuesday at five Doamna Rozalia reads the agenda of 1997 to the Colonel in front of the door, the Colonel signs, and the meeting is adjourned for want of a quorum, as it has been since the fourth of March 1997.',
    },
  },

  // ================================================================ THE CORRUPT ROAD: THE BLOC'S VOTE
  votulBlocului: {
    title: 'The Bloc\'s Vote', kind: 'side', road: 'plm', chair: 'bloc',
    hint: 'Doamna Rodica, at the Șapca',
    cast: ['rodica', 'mirela', 'primar', 'rozalia', 'parvu', 'ghita', 'saveta', 'bujor', 'marius', 'andreea', 'darius', 'zenovie', 'vanatoru', 'iosif'],
    desc: 'Doamna Rodica: «Bloc A1 has nineteen voters on the register of its Asociație. Ten live there; nine live on paper. In 2009 the Primărie painted the stairwell, and the bloc voted for us to a man — the paper ones too. This year nobody has painted anything. Bring me that register: the debts in it are the family\'s business.»',
    stages: {
      20: {
        log: 'The register of the Asociație: Doamna Rozalia keeps it on her desk in Ap. 1 and lends it to nobody — except, being a law-abiding woman, against an official letter of the Primărie, and Doamna Mirela types those. Or on a Sunday morning: Ap. 1 is open like everything else.',
        objectives: () => [{ text: 'The register of the Asociație (an official letter of the Primărie, from Doamna Mirela — or a Sunday morning in Ap. 1)', done: has('registruAsociatie') || !!F().vbGiven }],
        target: () => (has('adresaPrimarie') ? npc('rozalia') || door('bloc_ap1') : F().vb_letter ? npc('rozalia') : npc('mirela') || door('primarie')),
        auto: () => (has('registruAsociatie') || F().vbGiven ? 30 : 0),
      },
      30: {
        log: 'Nineteen names, and the debts in red. The family\'s offer, to each flat in debt: the Primărie pays it, and the flat votes as the family votes — and the nine on paper with it, as in 2009.',
        objectives: () => VB_DEBTORS.map(([k, t]) => ({ text: t, done: !!F()['vb_debt_' + k] })),
        target: () => { const k = VB_DEBTORS.find(([x]) => !F()['vb_debt_' + x])?.[0]; return k === 'pop' ? npc('saveta') : k === 'stoica' ? npc('andreea') : k ? npc(k) : npc('rodica'); },
        auto: () => (vbDebts() >= 4 ? 40 : 0),
      },
      40: {
        log: 'Four flats will take the family\'s money, and the paper ones go with the register. Now: the register to Doamna Rodica, and on Tuesday at five the Mayor himself comes to the meeting with an envelope — or you keep it, and on Tuesday at five Bloc A1 has a new administrator.',
        objectives: () => [{ text: 'Give the register to Doamna Rodica — or tell Doamna Rozalia you are keeping it' }],
        target: () => npc('rodica') || npc('rozalia'),
        auto: () => (F().vbGiven || F().vbKeep ? 50 : 0),
      },
      50: {
        log: () => (F().vbKeep ? 'Tuesday at five, in front of the door: the meeting where Bloc A1 changes its administrator.' : 'Tuesday at five, in front of the door: the Mayor at the meeting of Bloc A1, with an envelope.'),
        objectives: () => [{ text: 'Be at the meeting: a Tuesday at five, in front of the door of Bloc A1' }],
        target: () => DOOR,
        meet: { when: () => tuesdayAtFive() && F().vbTried !== day(), at: MEET_AT, run: () => B()?.meetingScene('plm') },
      },
    },
    outcomes: {
      A: { reward: { corruption: 6, rep: { rodica: 10, primar: 10, rozalia: -15, vanatoru: -10 }, lines: ['Bloc A1: nineteen votes for the family, the paper ones too'] }, flags: { blocPLM: true } },
      B: { reward: { corruption: 3, rep: { rozalia: -10, parvu: 5 }, items: [['cheiaScarii', 1], ['cheiaTerasei', 1], ['cheiaSubsol', 1]], achievement: 'administrator', lines: ['Administrator of the Asociația de Proprietari Bloc A1', 'The register, the keys, Tuesday at five'] }, flags: { blocAdmin: true } },
    },
    epilogue: {
      A: 'Bloc A1, Scara A voted for the family to a man, the nine on paper with it; the Primărie paid its debts from an envelope on a Tuesday at five and painted the stairwell green again, up to the shoulder. Doamna Rozalia still keeps a register. Nobody asks to see it.',
      B: 'Bloc A1 has a new administrator, who keeps the register and the keys and calls the meeting on Tuesdays at five; Doamna Rozalia sits on the bench and minutes it anyway, in pencil, for the record.',
      none: 'Bloc A1 voted as it always votes: the ten who live there for whoever painted the stairwell last, the nine on paper not at all.',
    },
  },

  // ================================================================ THE THIRD ROAD: THE BULB
  becul: {
    title: 'The Bulb', kind: 'side', road: 'bon', chair: 'bloc',
    hint: 'Andreea, on the bench in front of Bloc A1 — or the dark second floor',
    cast: ['rozalia', 'parvu', 'ghita', 'saveta', 'bujor', 'marius', 'andreea', 'darius', 'zenovie', 'vanatoru', 'iosif', 'leni', 'ilarion'],
    desc: 'The receipt: «BEC (ET. 2) x1». The second floor of Bloc A1 has been dark since 2011: the bulb burned out, the Asociație says it is the floor\'s bulb, and the floor says it is the Asociație\'s. Darius, who is six, will not go up it alone. A bulb paid for by one is that one\'s bulb; a bulb paid for by eight is the bloc\'s.',
    stages: {
      20: {
        log: 'A leu from every flat — a thousand lei each, for a bulb of forty watts from Tanti Leni\'s shelf — and every flat gives its leu its own way. NUMERAR: RĂBDARE.',
        objectives: () => [
          ...FLATS.map((f) => ({ text: `Ap. ${f.n} — ${['Doamna Rozalia', 'the Colonel', 'the Pops', 'Inginerul Bujor', 'the Stoicas', 'Nea Zenovie', 'Domnul Vânătoru', 'Domnul Iosif'][f.n - 1]}`, done: !!F()['bec_leu_' + f.n] })),
        ],
        target: () => { const f = FLATS.find((x) => !F()['bec_leu_' + x.n]); return f ? npc(f.n === 3 ? 'saveta' : f.n === 5 ? 'andreea' : f.owner) : null; },
        auto: () => (becLei() >= 8 ? 30 : 0),
      },
      30: {
        log: 'Eight thousand lei in a paper bag, a thousand from every flat. A bulb of forty watts (Tanti Leni); the ladder of the Asociație, from the basement (Doamna Rozalia has the key); and the bulb of 2011, out.',
        objectives: () => [
          { text: 'A bulb of forty watts (Tanti Leni, the Magazin Mixt)', done: has('becNou') || !!F().bec2Lit },
          { text: 'The ladder of the Asociație, from the basement to the second floor (the key: Doamna Rozalia)', done: F().blocLadder === 'f2' || !!F().bec2Lit },
          { text: 'Change the bulb on the second floor', done: !!F().bec2Lit },
        ],
        target: () => (!has('becNou') ? door('shop') : F().blocLadder !== 'f2' && !has('cheiaSubsol') ? npc('rozalia') : door('bloc')),
      },
    },
    outcomes: {
      A: { reward: { rep: { rozalia: 10, andreea: 10, marius: 5, darius: 10, parvu: 5, iosif: 5, zenovie: 5, bujor: 5, ghita: 5, saveta: 5, vanatoru: 5 }, items: [['becArs2011', 1]], lines: ['Light on the second floor of Bloc A1, paid for by eight flats', 'The bulb of 2011: the bloc\'s gift, for the First Borcan'] }, flags: { bec2Gift: true } },
      B: { reward: { rep: { andreea: -5, rozalia: -5 }, items: [['becArs2011', 1]], lines: ['The bulb of 2011, unscrewed and pocketed. The second floor stays dark.'] }, flags: { bec2Taken: true } },
    },
    epilogue: {
      A: 'On the second floor of Bloc A1 there is light, forty watts of it, paid for by eight flats a thousand lei at a time; Darius goes up alone now, counting the steps out loud, in Spanish, so the bulb can hear.',
      B: 'The second floor of Bloc A1 is darker than before: the dead bulb of 2011 is gone too, and the Colonel has noted it, daily, as «furat».',
      none: 'The second floor of Bloc A1 is dark, as it has been since 2011; Darius runs up it with his eyes shut.',
    },
  },
};
void npc; void door;
