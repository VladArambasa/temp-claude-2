// THE WORDS OF BLOC A1, SCARA A (1.2.0): the ten people of one staircase — Doamna Rozalia and her register,
// the Colonel and his, the Pops and the son in Stuttgart, the engineer of 1979, the Stoicas back from
// Valencia, Nea Zenovie and his pigeons, Domnul Iosif and Australia (Domnul Vânătoru's own tree is in
// dialoguesHappen.js; his part in the bloc is added here) — and the intercom, which talks too, once it works.
// Every option of the bloc's four quests is tagged (q, road) for tests/roads.js: the intercom on every road;
// «Ședința» on the honest one, «Votul Blocului» on the corrupt one, «Becul» on the third.
// The flags: questsBloc.js; the evenings and the intercom's answers: systems/bloc.js.
import { add } from './dialoguesRoads.js';
import { sbComing, SB_FLATS } from './questsBloc.js';
import { blocDoorOpen } from '../world/bloc.js';

const ROAD = { sedintaBloc: 'pnm', votulBlocului: 'plm', becul: 'bon' };
const T = (q, o) => ({ ...o, q, ...(ROAD[q] ? { road: ROAD[q] } : {}) });
const side = (c) => c.side();
const PNM = (c) => side(c) === 'pnm';
const PLM = (c) => side(c) === 'plm';
const BON = (c) => side(c) === 'bon';
const at = (c, q, n) => c.active(q) && c.quest(q) === n;
const day = (c) => c.G.clock?.day ?? 1;
const B = (c) => c.G.bloc;
const read = (c, b) => !!c.G.inventory?.read?.has(b);
const inFlat = (c) => /^bloc_ap/.test(c.npc?.cell?.id || '');
const outside = (c) => !!c.npc?.cell?.exterior;
// a leu from a flat, for the bulb: a thousand lei, into the paper bag (your pocket)
const leu = (c, n) => { c.set('bec_leu_' + n); c.addMoney(1000); };
const becAsk = (c, n) => at(c, 'becul', 20) && !c.flag('bec_leu_' + n);
const vbAsk = (c, k) => at(c, 'votulBlocului', 30) && !c.flag('vb_debt_' + k);
const sbOn = (c) => c.active('sedintaBloc');
// the intercom's story, from whoever tells it first
const ifTold = (c) => { if (!c.G.quests.state.interfon) c.startQuest('interfon'); c.set('if_why'); };
// the relay of 1997 changes hands: out of Ap. 8, into your pocket
const relayToYou = (c) => { if (!c.has('releu1997')) c.give('releu1997'); B(c)?.takeWorldItem?.('bloc:releu1997'); c.set('relayOut'); };
const relayWanted = (c) => !c.has('releu1997') && !c.flag('if_relayIn') && !c.flag('interfonOk') && !c.flag('if_stolen') && !c.flag('relayOut');

// stable keys for the options (the «asked» flags: dialogue.js keys an option by its id, or its index)
const hash = (t) => { let h = 5381; for (let i = 0; i < t.length; i++) h = ((h * 33) ^ t.charCodeAt(i)) >>> 0; return h.toString(36); };
function stamp(T) {
  for (const [k, n] of Object.entries(T.nodes)) {
    if (Array.isArray(n.options)) n.options.forEach((o) => { if (!o.id) o.id = 'bl_' + k + '_' + hash(String(o.text) + '|' + String(o.next)); });
  }
  return T;
}

// what keeps each flat from the meeting (Ap. 1 and Ap. 2 always come)
const SB_WHY = {
  3: 'the Pops — Tanti Saveta\'s serial is at five',
  4: 'the engineer — the pigeons over his balcony',
  5: 'the Stoicas — the dark on the second floor',
  6: 'Nea Zenovie — the pigeons have nowhere to go',
  7: 'Domnul Vânătoru — 1988, and the engineer',
  8: 'Domnul Iosif — the forty thousand of 1997',
};
const sbWhoText = (c) => {
  const n = sbComing();
  const not = SB_FLATS.filter((k) => !c.flag('sb_ap' + k));
  return `(She counts on the register, flat by flat.) ${n} of eight. Ap. 1, me; Ap. 2, the Colonel: always. `
    + (not.length ? `Not yet: ${not.map((k) => 'Ap. ' + k + ', ' + SB_WHY[k]).join('; ')}. ` : 'And all the others. All eight! ')
    + (n >= 8 ? 'Tuesday at five, then. I will need chairs.' : n >= 5 ? 'Five is a quorum: on Tuesday at five we can decide. But five is a quorum, and eight is a bloc.' : 'Five make a quorum.');
};

// the panel of the intercom: eight buttons, eight names behind scratched plastic
const PANEL = [
  [1, 'AP. 1 — CROITORU R. (ADMINISTRATOR)'], [2, 'AP. 2 — COL. (R.) T. PÂRVU'], [3, 'AP. 3 — FAM. POP'], [4, 'AP. 4 — ING. B. MĂNESCU'],
  [5, 'AP. 5 — STOICA'], [6, 'AP. 6 — Z. PORUMBARU'], [7, 'AP. 7 — VÂNĂTORU (LIGA)'], [8, 'AP. 8 — I. RADU (YO2-IR)'],
];

export function applyBlocDialogues(D) {
  // ================================================================ THE INTERCOM (once it works: systems/bloc.js opens it)
  D.interfon = stamp({
    speaker: 'Interfonul', speakerTitle: 'Bloc A1, Scara A · 1981 (relay: 1997)',
    start: 'panel',
    bye: '(Step back.)',
    nodes: {
      panel: {
        hub: true,
        silent: true,
        text: (c) => B(c)?.panelText?.() || 'An aluminium panel of 1981: eight buttons, eight names on strips of paper behind scratched plastic, and a grille. Beside it, in marker, «SUNAȚI TARE» — ring loudly. Under that, in a newer hand: «MERGE.» It works.',
        options: [
          ...PANEL.map(([n, label]) => T('interfon', { id: 'ring' + n, text: `(Ring) ${label}`, action: (c) => B(c)?.ring?.(n), next: 'answer' })),
          { id: 'push', text: '(Push the door.)', cond: () => blocDoorOpen(), action: (c) => { c.end(); B(c)?.enterStair?.(); } },
        ],
      },
      answer: {
        text: (c) => B(c)?.ringText || '(A long buzz, somewhere above you. Nothing.)',
        options: [
          { id: 'push2', text: '(Push the door.)', cond: () => blocDoorOpen(), action: (c) => { c.end(); B(c)?.enterStair?.(); } },
          { id: 'again', text: '(Ring another flat.)', next: 'panel' },
        ],
      },
      bye: { silent: true, text: '(The grille hisses for a moment after you, as if it had something else to say.)', end: true },
    },
  });

  // ================================================================ THE BULB OF THE SECOND FLOOR (from the Asociație's ladder)
  D.becEt2 = stamp({
    speaker: 'Becul de la Etajul 2', speakerTitle: 'Bloc A1, Scara A · 1998 – 2011',
    start: 'bulb',
    silent: true,
    nodes: {
      bulb: {
        text: (c) => (c.has('becNou')
          ? 'You are on the Asociație\'s ladder, which wobbles where Domnul Vânătoru bent a rung in 1999. In front of your face: a pear of grey glass on a wire, its filament broken in two places, out since 2011. In your pocket: forty watts, in a box printed in 1998.'
          : 'You are on the Asociație\'s ladder, which wobbles where Domnul Vânătoru bent a rung in 1999. In front of your face: a pear of grey glass on a wire, its filament broken in two places, out since the fourteenth of November 2011.'),
        options: [
          { id: 'change', text: '(Change it: forty watts.)', cond: (c) => !!B(c)?.canChangeBulb?.(), action: (c) => { c.end(); B(c)?.changeBulb?.(); } },
          { id: 'wait', text: '(Change it.)', cond: (c) => c.has('becNou') && !B(c)?.canChangeBulb?.(), next: 'notYet' },
          T('becul', { id: 'pocket', text: '(Unscrew the bulb of 2011, and pocket it.)', cond: (c) => c.active('becul') && !c.flag('bec2Lit') && !c.flag('bec2Taken'), action: (c) => { c.end(); B(c)?.takeBulb?.(); } }),
          { id: 'down', text: '(Climb down.)', end: true },
        ],
      },
      notYet: {
        text: (c) => (c.active('becul')
          ? 'NUMERAR: RĂBDARE. A bulb paid for by one is that one\'s bulb; a bulb paid for by eight is the bloc\'s. Not every flat has given its leu yet.'
          : 'Whose bulb is it to change? For fifteen years the Asociație has said it is the floor\'s, and the floor has said it is the Asociație\'s. Somebody should ask the bloc first — at a meeting, say.'),
        options: [{ id: 'down2', text: '(Climb down.)', end: true }],
      },
    },
  });

  // ================================================================ AP. 1 — DOAMNA ROZALIA, THE ADMINISTRATOR
  D.rozalia = stamp({
    start: 'hub',
    bye: 'Good day, Doamna Rozalia.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const f = c.G.flags;
          if (f.blocTable) return ['Eight flats. Eight! (She shows you the register: the line is written in red, and then over it in blue, because red is for debts.) I have to buy chairs.', 'The Village Table, on Thursdays, and the bloc on Tuesdays. At my age, two meetings a week. (She is delighted.)'];
          if (f.blocAdmin) return '(She does not look up from her pencil.) Administrator. (She says it the way you say «weather».) The register is yours now. I keep a copy, in pencil. For the record.';
          if (f.blocPLM) return '(She closes the register when she sees you.) The stairwell is green again. Up to the shoulder. Above the shoulder it is what it was.';
          if (c.has('registruAsociatie') && !f.vb_reg) return '(She is going through the drawer of the desk, for the third time.) Thirty-five years it has been on that desk. On Sunday I went to the Liturgy, and when I came back, the register was not on the desk. (She looks at you, and then at your bag, and then at you.) The Colonel does not log Sundays.';
          if (inFlat(c)) return ['Come in, come in. Wipe your feet. Not there — there. (A doormat on top of a doormat.) Sit. Not on the cushion; the cushion is for show.', '(The flat smells of floor polish and of 1974.) Sit. I will make coffee; I will not drink it; I will make it.'];
          return ['Good day. You are not from the bloc. (She writes something down.) Visitor. Flat: none. Reason?', 'Tuesday at five, in front of the door. Attendance compulsory. For you too: it does no harm.', '(She is checking a column of figures with the end of her pencil. It adds up. It has added up since 1974.) Yes?'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Your husband?', cond: (c) => !!c.flag('roz_who'), next: 'vasile' },
          { text: 'What is the Asociație?', next: 'asoc' },
          { text: 'Who lives here?', action: (c) => c.set('roz_flats'), next: 'flats' },
          { text: 'Nineteen?', cond: (c) => !!c.flag('roz_flats'), next: 'nineteen' },
          { text: 'Tuesday at five. Can anybody come?', next: 'tuesday' },
          { text: 'Here. Your register.', cond: (c) => c.has('registruAsociatie') && !c.flag('vb_reg') && !c.active('votulBlocului'), action: (c) => { c.take('registruAsociatie'); c.rep('rozalia', 3); c.set('vb_reg', 'back'); B(c)?.putBackRegister?.(); }, next: 'regBack' },
          // ---- the intercom (every road)
          T('interfon', { text: 'Why does the intercom not work?', cond: (c) => !c.flag('if_why') && !c.flag('interfonOk') && !c.done('interfon'), action: ifTold, next: 'ifWhy' }),
          T('interfon', { text: 'Pay Domnul Iosif out of the envelope.', cond: (c) => at(c, 'interfon', 20) && !c.flag('iosifPaid') && !c.flag('if_req'), action: (c) => c.set('if_req'), next: 'ifReq' }),
          T('interfon', { text: 'The request. In three copies, countersigned.', cond: (c) => !!c.flag('if_signed') && !c.flag('iosifPaid'), action: (c) => { c.set('iosifPaid', 'assoc'); relayToYou(c); c.rep('iosif', 10); c.rep('rozalia', 5); }, next: 'ifPay' }),
          T('interfon', { text: 'The intercom works.', cond: (c) => !!c.flag('interfonOk') && !c.flag('roz_ifok'), action: (c) => c.set('roz_ifok'), next: 'ifOk' }),
          // ---- the honest road: the meeting
          T('sedintaBloc', { text: 'The Village Table needs a chair for Bloc A1.', cond: (c) => PNM(c) && !c.G.quests.state.sedintaBloc, action: (c) => c.startQuest('sedintaBloc'), next: 'sbStart' }),
          T('sedintaBloc', { text: 'Who will come on Tuesday?', cond: (c) => sbOn(c), next: 'sbWho' }),
          T('sedintaBloc', { text: 'Nea Zenovie needs the key of the roof. For the pigeons.', cond: (c) => !!c.flag('pg_asked') && !c.flag('porumbeiTerasa') && !c.has('cheiaTerasei') && !c.has('calculRezistenta') && !c.flag('pg_roz'), action: (c) => c.set('pg_roz'), next: 'pgRoz' }),
          T('sedintaBloc', { text: 'Inginerul Bujor\'s calculation. «SE POATE.»', cond: (c) => c.has('calculRezistenta') && !c.flag('porumbeiTerasa') && !c.has('cheiaTerasei'), action: (c) => { c.take('calculRezistenta'); c.give('cheiaTerasei'); B(c)?.takeWorldItem?.('bloc:cheiaTerasei'); c.set('pg_key'); }, next: 'pgKey' }),
          T('sedintaBloc', { text: 'The key of the basement. For the ladder of the Asociație.', cond: (c) => sbOn(c) && c.has('becNou') && !c.flag('bec2Lit') && !c.has('cheiaSubsol') && c.flag('blocLadder') !== 'f2', action: (c) => { c.give('cheiaSubsol'); B(c)?.takeWorldItem?.('bloc:cheiaSubsol'); }, next: 'subsol' }),
          // ---- the corrupt road: the register
          T('votulBlocului', { text: 'An official letter of the Primărie. For the register.', cond: (c) => c.active('votulBlocului') && c.has('adresaPrimarie') && !c.has('registruAsociatie') && !c.flag('vbGiven'), action: (c) => { c.take('adresaPrimarie'); c.give('registruAsociatie'); B(c)?.takeWorldItem?.('bloc:registru'); c.set('vb_reg', 'letter'); c.rep('rozalia', -5); }, next: 'vbLetter' }),
          T('votulBlocului', { text: 'I am keeping the register. Bloc A1 is getting a new administrator.', cond: (c) => at(c, 'votulBlocului', 40) && c.has('registruAsociatie') && !c.flag('vbGiven') && !c.flag('vbKeep'), action: (c) => { c.set('vbKeep'); c.set('vbMeeting'); c.rep('rozalia', -10); }, next: 'vbKeep' }),
          T('votulBlocului', { text: 'Who does the bloc vote for?', cond: (c) => c.active('votulBlocului') && !c.flag('vbKeep'), next: 'vbWho' }),
          // ---- the third road: the bulb
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 1), action: (c) => leu(c, 1), next: 'becLeu' }),
          T('becul', { text: 'The key of the basement. For the ladder of the Asociație.', cond: (c) => !sbOn(c) && (c.has('becNou') || at(c, 'becul', 30)) && !c.flag('bec2Lit') && !c.flag('bec2Taken') && !c.has('cheiaSubsol') && c.flag('blocLadder') !== 'f2', action: (c) => { c.give('cheiaSubsol'); B(c)?.takeWorldItem?.('bloc:cheiaSubsol'); }, next: 'subsol' }),
        ],
      },
      who: {
        text: 'Rozalia Croitoru. Administrator of the Asociația de Proprietari Bloc A1, Scara A, since 1991: unpaid, and unelected since 1997 — there has been no quorum to elect anybody else. Before that, chief accountant of the Combinat, seventeen years. (She taps the register.) Four million jars a year, on paper. I was the paper.',
        options: [{ text: 'And now?', action: (c) => c.set('roz_who'), next: 'who2' }],
      },
      who2: { text: 'Now I add up the water. The water always adds up; it is the people who do not.', next: 'hub' },
      vasile: { text: 'Vasile. A turner at the Combinat, like Ghiță: they turned the same shaft for twenty years from the two ends and met in the middle. 2003. (She touches the register.) He is still on the first page. I do not strike out the dead. Our Ana is in Canada; she says «Mama, come», and I say «And who would keep the register?», and she says «Nobody, Mama», as if that were an answer.', next: 'hub' },
      asoc: { text: 'Eight flats, nineteen names, one register, one meeting a week. Water, the stairwell, the roof, the bulb. In 1991 they gave us the flats for nothing and the stairwell to everybody — and a stairwell that belongs to everybody belongs to the administrator. (She sighs.) I did not ask for it. I was the only one who could add.', next: 'hub' },
      flats: { text: 'Ap. 1: me. Ap. 2: the Colonel, who writes down who comes in. Ap. 3: the Pops, Ghiță and Saveta; their Sorin is in Stuttgart. Ap. 4: the engineer, who does not look at Ap. 7. Ap. 5: the Stoicas, back from Spain, with a boy and a car. Ap. 6: Nea Zenovie and thirty pigeons. Ap. 7: Domnul Vânătoru, who does not look at Ap. 4. Ap. 8: Domnul Iosif, who talks to Australia and not to us. (She closes the register.) Ten people. Nineteen on the register.', next: 'hub' },
      nineteen: { text: 'Ten live here. Five are dead and four are abroad, and I do not strike out the dead: it is not my place, and they have not complained. (A pause.) They all vote, the Primărie says. I do not ask how. An accountant who asks how is no longer an accountant; she is a witness.', next: 'hub' },
      tuesday: { text: 'Anybody may come. Nobody comes. (She shows you the minutes: «Prezenți: R. Croitoru, T. Pârvu. Lipsă cvorum. Se amână.» — present, the two of them; no quorum; adjourned — every Tuesday since 1997, in blue.) We read the agenda: the intercom, and miscellaneous. The Colonel signs; I sign. Fifteen minutes. Then the serial starts on the first floor, and the meeting is over in any case.', next: 'hub' },
      regBack: { text: '(She takes it in both hands and opens it at the last page, and then at the first, and counts the pages, all of them, with a wet finger.) …All there. (She puts it back on the desk, square to the edge.) I will not ask. You will not say. That is how a bloc lasts forty-five years.', next: 'hub' },
      ifWhy: { text: '(She takes off her glasses.) March 1997. Domnul Iosif built it a relay, out of the spare parts of the Radioficare, and it worked for a week. A week! People rang each other for no reason at all. The Asociație owed him forty thousand lei. The Colonel — he is the auditor — would not countersign the expense: the works had been done before the general assembly decided them, and procedure is procedure. So on the eighth of March Domnul Iosif took his relay home. (She opens the drawer and shows you an envelope, yellow, 1997.) The money is here. It has always been here. Nobody has signed for it.', next: 'hub' },
      ifReq: { text: 'Without the auditor\'s countersignature? Fifty-two years an accountant, and I have never paid a leu without a signature; I am not starting with forty thousand. (She thinks.) The Colonel will sign a request. He likes requests. In three copies, as procedure demands: one for the register, one for Ap. 8, one for the Colonel. And three copies need carbon paper, and in this valley only Doamna Mirela at the Primărie has carbon paper.', next: 'hub' },
      ifPay: { text: '(She reads all three copies, which are identical, all the way through, three times.) Signed. «T. Pârvu, cenzor.» Twenty-nine years. (She takes the envelope out of the drawer and goes up to the third floor. You hear her knock, loudly — the intercom — a door, a man\'s voice, a long quiet. She comes down with a green board in her hand.) He counted it. Twice. He said «it was never about the money», and then he counted it again. (She gives you the relay.) It is the Asociație\'s now. Paid for. Get it wired.', next: 'hub' },
      ifOk: { text: '(She rings it, from the inside, for no reason, and listens to it ring in the stairwell.) Twenty-nine years. I have minuted it: «Punctul 1: interfonul — rezolvat.» Point one, resolved. (She looks at the agenda.) Now there is only miscellaneous. I do not know how to hold a meeting about miscellaneous.', next: 'hub' },
      sbStart: { text: '(She puts down the pencil.) A chair. For the bloc. (…) A chair needs a delegate, a delegate needs a meeting, and a meeting needs a quorum: five flats of eight. Every Tuesday at five I hold it, in front of the door, for fifteen minutes, with the Colonel. The last quorum was on the fourth of March 1997. About an intercom. (She opens the register at a page of blue ink.) Bring me five flats and I will go to his table. Bring me eight, and the bloc goes.', next: 'hub' },
      sbWho: { text: sbWhoText, next: 'hub' },
      pgRoz: { text: 'The roof? For the pigeons? (She folds her hands.) «TERASA — NU SE DĂ»: I wrote that tag in 1999, when he asked the first time. The slab is fourteen centimetres, the waterproofing is from 1981, and the Asociație has no money for a roof and all the money in the world for a ceiling. Not without a calculation. An engineer\'s. Signed.', next: 'hub' },
      pgKey: { text: '(She reads it twice, and checks his sum, and it adds up; she looks almost disappointed.) Fifty-two kilos a square metre. A coefficient of safety of two point nine. «Not for him. For the slab.» (She takes the key off the board — the tag still says NU SE DĂ — and gives it to you.) It has been given. Write that down somewhere. The Colonel will.', next: 'hub' },
      subsol: { text: '(She takes it off the board.) «SUBSOL — SE RESTITUIE ÎN ACEEAȘI ZI»: back the same day. The ladder is the Asociație\'s: two metres thirty, aluminium, 1988, one rung bent by Domnul Vânătoru in 1999 for reasons he has never given. Under the stairs, the door with the scar: everybody has the scar. Bring them both back.', next: 'hub' },
      vbLetter: { text: '(She reads the letter. She reads it again with her glasses on, and then with them off, which is worse.) «Solicită.» Typed by Mirela: the Ș is broken. Signed «p. Primar», which means not the Primar. (A long pause.) A law-abiding woman gives a register against an official letter. (She hands it to you, keeps the letter, and writes in the margin of her own copy of the world: «predat» — handed over.) I want it back, and I want it back with every page.', next: 'hub' },
      vbKeep: { text: '(She looks at you for a long time, the way she looked at the accounts of 1989.) Then call the meeting. Tuesday at five, in front of the door, and the bloc decides: that is procedure. (She takes off her glasses.) Thirty-five years. Nobody wanted it. Now somebody wants it, and it is you.', next: 'hub' },
      vbWho: { text: 'The bloc votes for whoever painted the stairwell last. In 2009 the Primărie painted it green, up to the shoulder, and we voted for the Primărie, to a man, the nine on paper as well. (She looks at the wall.) The paint has held. That is the trouble with good paint.', next: 'hub' },
      becLeu: { text: '(She opens the register, writes «BEC ET. 2 — 1.000 — AP. 1», makes out a receipt in duplicate, and gives you the carbon.) A thousand lei. For fifteen years the Asociație has said it is the floor\'s bulb, and the floor has said it is the Asociație\'s. (She counts ten coins of a hundred into your hand.) Then it is everybody\'s. That is new.', next: 'hub' },
      bye: { text: ['Tuesday. Five o\'clock.', 'Wipe your feet on the way out too. The stairwell is washed on Thursdays.'], end: true },
    },
  });

  // ================================================================ AP. 2 — COLONELUL PÂRVU, AT THE DOOR
  D.parvu = stamp({
    start: (c) => (outside(c) && !c.flag('parvu_met') ? 'first' : 'hub'),
    bye: 'At ease, Colonel.',
    nodes: {
      first: {
        text: '(He does not look up. He opens a ledger on his knees — the thirty-sixth volume — and uncaps a pen.) Name. Flat. Reason.',
        options: [
          { text: 'A visitor. I only want to talk.', action: (c) => c.set('parvu_met'), next: 'firstA' },
          { text: 'None of your business.', action: (c) => c.set('parvu_met'), next: 'firstB' },
        ],
      },
      firstA: { text: '«Visitor. To talk.» (He writes it down, with the time.) Talk, then. I am listening. I have listened to this stairwell for thirty-five years.', next: 'hub' },
      firstB: { text: '«Refused to state.» (He writes it down.) That is also an answer. Everybody gives one in the end.', next: 'hub' },
      hub: {
        hub: true,
        text: (c) => {
          if (c.flag('interfonOk')) return '(The panel of the intercom is behind his chair. He does not look at it. He has written it down.) It works. Twenty-nine years. (He makes a note.) Name. Flat. Reason. Yes, yes, I know you. It is procedure.';
          if (c.flag('if_stolen')) return '(He turns a page.) The relay of Ap. 8: gone, on a Sunday, during the Liturgy. Not logged. (He looks at you.) On Sunday mornings I am in church. It is the only time in the week this stairwell is not written down.';
          return ['Name. Flat. Reason. (He knows your name.) Procedure.', '(He looks at his watch, then at you, and writes something.) You.', 'At ease.'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Thirty-six volumes. Can I read one?', next: 'vols' },
          { text: 'I will sign the register. Let me in.', cond: (c) => outside(c) && c.flag('blocSigned') !== day(c) && c.hour >= 7 && c.hour < 21, action: (c) => { c.set('blocSigned', day(c)); c.G.stats.blocSigned = (c.G.stats.blocSigned || 0) + 1; }, next: 'sign' },
          // ---- the intercom
          T('interfon', { text: 'Why does the intercom not work?', cond: (c) => !c.flag('if_why') && !c.flag('interfonOk') && !c.done('interfon'), action: ifTold, next: 'ifWhy' }),
          T('interfon', { text: 'Would you sign it now?', cond: (c) => !!c.flag('if_why') && !c.flag('if_signed') && !c.flag('iosifPaid') && !c.flag('interfonOk'), action: (c) => { if (at(c, 'interfon', 20)) c.set('if_req'); }, next: 'ifNow' }),
          T('interfon', { text: 'Carbon paper. For the request, in three copies.', cond: (c) => !!c.flag('if_req') && c.has('hartieIndigo') && !c.flag('if_signed') && !c.flag('iosifPaid'), action: (c) => { c.take('hartieIndigo'); c.set('if_triplicate'); c.set('if_signed'); c.rep('parvu', 5); }, next: 'ifSign' }),
          // ---- the honest road
          T('sedintaBloc', { text: 'Will you come to the meeting on Tuesday?', cond: (c) => sbOn(c), next: 'sbCome' }),
          // ---- the corrupt road
          T('votulBlocului', { text: 'Who does the bloc vote for?', cond: (c) => c.active('votulBlocului'), next: 'vbVote' }),
          // ---- the third road
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 2), action: (c) => { c.time(0.5); leu(c, 2); }, next: 'becLeu' }),
          T('becul', { text: 'The bulb of the second floor?', cond: (c) => !c.active('becul') && !c.flag('bec2Lit'), next: 'becWhen' }),
        ],
      },
      who: { text: 'Colonel, retired: Traian Pârvu. Thirty years in the signals — in Craiova, and in places I cannot name — and thirty-five years at this door. In 1991 they gave us the flats and nobody gave us a guard, so I volunteered. Everybody who comes in or goes out of Scara A is in the register: thirty-six volumes. (He pats the one on his knees.) Nothing has ever been stolen from this stairwell. Things have gone missing. That is different: it is written down.', next: 'hub' },
      vols: { text: 'They are not for reading. They are for having been written. (A pause.) The volume of 1997 is on the shelf in my flat, third from the left. If somebody were to read it, that somebody would be in the volume of 2026.', next: 'hub' },
      sign: { text: '(He turns the ledger round and gives you the pen; it is warm.) Name. Flat: none — write «visitor». Reason. (You write. He reads it upside down without moving his head.) Admitted, for today, from seven until nine in the evening. After nine the door is the door.', next: 'hub' },
      ifWhy: { text: '(He turns back thirty volumes in his head.) The first of March 1997, nine twelve: Radu I., Ap. 8, enters with a box. Ten forty: exits, without the box. Ten forty-one: for the first time in the history of the bloc the intercom rings in my flat. I answered «Who is it?». He said «A test.» I logged it. (A pause.) The fourth of March: the meeting. Forty thousand to approve. There had been no decision of the general assembly BEFORE the works, so I abstained, and without the auditor there is no payment. The eighth of March, twenty-one forty: Radu I. exits, with a relay. Reason: «mine». Twenty-one forty-one: the intercom stops. (He closes his eyes.) Procedure is procedure.', next: 'hub' },
      ifNow: { text: 'Now? Twenty-nine years later? (He looks at the panel behind him.) Procedure has not changed. Bring me a request for the payment of the debt, in three copies: a decision taken after the works is still a decision. I will write it, and sign all three. (He lowers his voice.) In 2004 I wrote in the margin of 1997: «He was right.» Procedure was right too. That is the trouble with this stairwell.', next: 'hub' },
      ifSign: { text: '(He puts the carbon paper between three sheets, squares them on the register, and writes the request himself, pressing hard: «Subsemnatul, cenzor…» Then he separates them, compares the second with the first and the third with the second, line by line, with a ruler.) Identical. (He signs — «T. Pârvu, cenzor» — three times, each signature the same as the others to the millimetre.) To the administrator. (He notes: entered, «with carbon paper». Exited, «with three».)', next: 'hub' },
      sbCome: { text: '(He looks at you as if you had asked whether the sun would come up.) Every Tuesday since 1991, seventeen hundred hours. I minute it. In 1997 I was the one who made a meeting of fifteen minutes out of a meeting of five. I owe it the attendance.', next: 'hub' },
      vbVote: { text: 'The bloc votes for whoever painted the stairwell last. In 2009 the Primărie painted it green, up to the shoulder, and the bloc voted for the Primărie to a man: nineteen votes, ten of the living and nine of the register. (He looks at you.) I do not ask how the nine voted. I log who enters. The dead do not enter.', next: 'hub' },
      becLeu: { text: '(He takes a cloth purse from his inside pocket and counts a thousand lei onto the register in coins of ten — a hundred of them, one at a time. It takes half an hour. You do not interrupt: he would start again.) …nine hundred and ninety. One thousand. (He writes: «BEC ET. 2 — 1.000 — AP. 2 — exact change».) The bulb of the second floor: out since the fourteenth of November 2011, twenty-one oh-five. Noted daily. I will note the day it comes back.', next: 'hub' },
      becWhen: { text: 'Out since the fourteenth of November 2011, twenty-one oh-five. Noted daily: «Bec et. 2 — ars.» Five thousand and some days. (He turns a page.) Nobody has asked me about it before. I have noted that too.', next: 'hub' },
      bye: { text: ['Exited, «to go». Noted.', 'Dismissed.'], end: true },
    },
  });

  // ================================================================ AP. 3 — NEA GHIȚĂ
  D.ghita = stamp({
    start: 'hub',
    bye: 'Throw a six for me.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (inFlat(c)
          ? '(In the corner a television in its box, under a doily, with a vase of plastic carnations on top.) Sit, sit. Saveta! A guest! (Nobody answers; the kitchen answers, with a smell of sarmale.)'
          : ['(He rattles the dice in his fist and does not throw them.) Six-five. I can feel it. Sit, if you know the game. If you do not know it, sit anyway.', 'Forty years at the lathe. Now I turn the dice. It is the same wrist.', 'Sorin is coming at Christmas. He said.']),
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Sorin?', next: 'sorin' },
          { text: 'Show me the game.', next: 'game' },
          { text: 'Sorin says: open the television.', cond: (c) => read(c, 'scrisoareSorin') && !c.flag('tvTalk'), action: (c) => { c.set('tvTalk'); c.rep('ghita', 5); }, next: 'tv' },
          { text: 'Sorin says the beer is for you. Not for a visit.', cond: (c) => read(c, 'scrisoareSorin') && !c.flag('ghitaBeer'), action: (c) => { c.set('ghitaBeer'); c.give('bereGermana'); c.rep('ghita', 5); }, next: 'beer' },
          T('interfon', { text: 'The intercom, in 1997?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Will the Pops come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap3'), action: (c) => c.set('sb_saveta_asked'), next: 'sb' }),
          T('sedintaBloc', { text: 'The meeting, then. Tuesday at five.', cond: (c) => sbOn(c) && !!c.flag('sb_ap3'), next: 'sbYes' }),
          T('votulBlocului', { text: 'The Primărie would pay your water.', cond: (c) => vbAsk(c, 'pop'), next: 'vb' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 3), next: 'bec' }),
        ],
      },
      who: { text: 'Gheorghe Pop. Ghiță. Turner at the Combinat, thirty-eight years: the shafts of the big kettles. I turned them from one end and Rozalia\'s Vasile from the other, and we met in the middle to a tenth of a millimetre, every time. (He holds up his hand: the thumb has a dent in it.) The Combinat stopped. My hand did not get the message.', next: 'hub' },
      sorin: { text: 'Our boy. Stuttgart, since 2008: he makes the part of the car that nobody sees, and he is the one who looks at it. He is coming at Christmas. (He looks towards the third floor.) He sent a television, the best one. It is too good to open. When he comes, he will open it.', next: 'hub' },
      game: { text: 'Table. Backgammon, in the city. Bujor plays like an engineer: he counts. Iosif plays like a radio: he listens to the dice. Zenovie plays like a postman: everything gets there in the end. And I play like a turner. (He throws: six-five.) Like that.', next: 'hub' },
      tv: { text: '(He reads your face, not the letter.) He wrote that? (A long silence. He goes to the corner in his head, lifts off the vase, the doily, and stands with his hands on the box.) …The red button. In the bag with the plug. (He does not open it.) At Christmas. And if he does not come at Christmas — (he puts the doily back) — then at Easter I open it myself, and I tell him it was always open.', next: 'hub' },
      beer: { text: '(He takes one of the German beers out of the bag under the table, looks at it, and opens it with his thumb against the edge of the board. Then a second one, for you.) Noroc. (He drinks.) …It is good. It is very good. (He looks at the bottle.) It would have been good at Christmas too.', next: 'hub' },
      ifTell: { text: 'It worked for a week. (He smiles.) That week Sorin rang it from the street every evening, to say «Tata, it is me», and then he came up the stairs. Every evening. He was sixteen. Then it stopped, and he had to shout from the street like everybody. Then he went to Germany, and now he rings on the telephone and says «Tata, it is me», and does not come up the stairs.', next: 'hub' },
      sb: { text: 'I would come. I would come to anything: I am retired. But at five Saveta has Tânăr și Neliniștit — The Young and the Restless — since 1995, and where Saveta is, I am, and where the serial is, Saveta is. (He lowers his voice.) Victor Newman has been planning something since 1995. If she misses one day, she will never know what.', next: 'hub' },
      sbYes: { text: 'Iosif tapes it, Saveta comes down, I come down. (He rattles the dice.) Thirty years I have not been to a meeting of anything. At the Combinat we had meetings every Monday; I went to all of them, and the Combinat stopped anyway.', next: 'hub' },
      vb: { text: 'The water? Since 2003? (He looks up at the balcony of the third floor, where Saveta\'s tomatoes are.) Ask Saveta. Saveta keeps the money, and the water, and the vote. I keep the dice.', next: 'hub' },
      bec: { text: 'Saveta keeps the lei. (He looks round, takes a folded thousand out of his beret, looks at it, and puts it back.) That one is for the dice. Ask Saveta: she will give it, and she will feed you, and you will not be able to refuse either.', next: 'hub' },
      bye: { text: ['Go, go. Six-five!', 'Tell Sorin — no. Do not tell him anything. I will tell him at Christmas.'], end: true },
    },
  });

  // ================================================================ AP. 3 — TANTI SAVETA
  D.saveta = stamp({
    start: 'hub',
    bye: 'I have eaten, Tanti Saveta. Thank you.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (inFlat(c)
          ? '(In the kitchen, a pot the size of a child.) Sit! Eat! There are sarmale. There are always sarmale. In 1989 there were sarmale.'
          : ['Have you eaten? You have not eaten. I can see it from here.', 'At five I am upstairs. Victor Newman. Do not knock.', '(She looks you over, the way a cook looks over a chicken.) Thin. Thin, thin.']),
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Is there anything to eat?', cond: (c) => c.flag('savetaFed') !== day(c), action: (c) => { c.set('savetaFed', day(c)); c.give('sarmale'); }, next: 'eat' },
          { text: 'The serial?', next: 'serial' },
          { text: 'The tomatoes on your balcony?', next: 'tomatoes' },
          { text: 'Sorin?', next: 'sorin' },
          T('interfon', { text: 'The intercom?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Will you come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap3') && !c.flag('sb_tape'), action: (c) => c.set('sb_saveta_asked'), next: 'sbNo' }),
          T('sedintaBloc', { text: 'Domnul Iosif will tape the serial for you. On video.', cond: (c) => sbOn(c) && !!c.flag('sb_tape') && !c.flag('sb_ap3'), action: (c) => { c.set('sb_ap3'); c.rep('saveta', 5); }, next: 'sbYes' }),
          T('votulBlocului', { text: 'The Primărie would pay your water. Since 2003.', cond: (c) => vbAsk(c, 'pop'), action: (c) => c.set('vb_debt_pop'), next: 'vb' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 3), action: (c) => { leu(c, 3); c.give('zacusca'); }, next: 'bec' }),
        ],
      },
      who: { text: 'Saveta Pop. Thirty-one years at the canteen of the Combinat: two thousand lunches a day, three courses, and on Fridays a fourth that nobody asked for and everybody ate. (She pats her apron.) When they closed it I went on cooking for two thousand. Ghiță is getting fat. The bloc is getting fat. Iosif is not getting fat; I worry about Iosif.', next: 'hub' },
      eat: { text: 'Is there?! (She is gone, and back.) Sarmale, with smântână, and bread. Eat it here or take it with you — and you bring back the plate.', next: 'hub' },
      serial: { text: 'Tânăr și Neliniștit. The Young and the Restless. Since 1995, at five, every day except when there is football, and then I go down to Rozalia and watch it on hers. Victor Newman has a plan. He has had a plan since 1995. If I miss one day, the plan happens without me.', next: 'hub' },
      tomatoes: { text: 'For eating! With salt! In a salad! Not for zacuscă: I know what goes into zacuscă, I made it for two thousand. (She leans back and looks up, two floors.) He writes notes. Twenty-three of them: «They can be seen from the square.» Let them be seen. A tomato has nothing to hide.', next: 'hub' },
      sorin: { text: 'Stuttgart. He sends money for the television and a letter at Easter, and every letter says Christmas. (She wipes her hands on her apron, though they are dry.) I keep his room. I cook for him on Sundays. Ghiță eats it.', next: 'hub' },
      ifTell: { text: 'In 1997 it buzzed in the kitchen, the whole week, while I was frying, and I burned a whole pan of chiftele running to answer it. Rozalia, wanting to know if it worked. (She laughs.) I have not burned a pan since. I am not sure that is better.', next: 'hub' },
      sbNo: { text: 'At five? On a Tuesday? (She looks at you as if you had suggested cooking without salt.) At five is Victor Newman. Since 1995 I have not missed an episode — not for the Revolution, that was in the morning; not for my mother\'s funeral, which we did at noon. I am not missing one for the water.', next: 'hub' },
      sbYes: { text: '(She thinks about it hard, the way a cook tastes.) On video. Every minute? The advertisements too — the advertisements are important, they are when I stir. (…) Then on Tuesday at five I come down, at a quarter past I go up, at half past Iosif brings the tape, at six I watch it, and nothing has happened without me. (She nods.) We come. Ghiță comes; Ghiță goes where I go.', next: 'hub' },
      vb: { text: 'One million two hundred and forty thousand. (She knows it to the leu.) Sorin sends money for the television; we put it by for the water; then the roof of Ghiță\'s sister; then my mother\'s funeral; then the water again. And for this the Pops vote as the Pătlăgeni vote — the Pătlăgeni, who closed my canteen. (A long silence. She looks over at Ghiță at the table.) …Water is water. Tell them yes. Do not tell Rozalia how.', next: 'hub' },
      bec: { text: '(She goes inside and comes back with a thousand lei folded into a little square, and a jar.) The leu, for the bulb. And this, for you, because nobody takes a leu out of this house without eating. (A jar of zacuscă, her own, with «S.P. 2025» on the lid.) No tomatoes in it. Tell him.', next: 'hub' },
      bye: { text: ['Come back hungry.', 'And bring back the plate!'], end: true },
    },
  });

  // ================================================================ AP. 4 — INGINERUL BUJOR
  D.bujor = stamp({
    start: 'hub',
    bye: 'Good day, Domnule Inginer.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const n = c.npc;
          if (n.cell?.id === 'bloc_ap4') return '(A drawing board under the window, a T-square, a sheet of squared paper, a pencil sharpened to a needle.) Do not touch the board. Everything else you may touch. Everything else is retired.';
          if (outside(c) && n.pos && n.pos.x > 150) return '(He stands at the gate of the Combinat with his hands behind his back, looking at it the way you look at a calculation that came out wrong in the last line.) Good morning.';
          if (c.flag('porumbeiTerasa')) return '(He looks up, at his balcony, at nothing falling on it.) Silence. Fifteen years I had forgotten what a balcony sounds like. Yes?';
          return ['(He turns the dice over, reading the pips like a gauge.) Yes?', 'Everything can be calculated. Pigeons too. Especially pigeons.'];
        },
        options: [
          { text: 'Who are you?', action: (c) => c.set('bujor_who'), next: 'who' },
          { text: 'Why do you stand at the gate of the Combinat?', next: 'gate' },
          { text: 'Your wife?', cond: (c) => !!c.flag('bujor_who'), next: 'elena' },
          { text: 'Domnul Vânătoru?', next: 'vanatoru' },
          { text: 'The pigeons over your balcony?', cond: (c) => !c.flag('porumbeiTerasa'), next: 'pigeons' },
          T('interfon', { text: 'The intercom?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Will you come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap4'), action: (c) => c.set('bujor_sb'), next: 'sbNo' }),
          T('sedintaBloc', { text: 'Calculate it, then. The roof, with a pigeon loft on it.', cond: (c) => (!!c.flag('pg_asked') || !!c.flag('bujor_sb')) && !c.flag('calcGiven') && !c.flag('porumbeiTerasa'), action: (c) => { c.time(0.35); c.give('calculRezistenta'); c.set('calcGiven'); c.rep('bujor', 5); }, next: 'calc' }),
          T('sedintaBloc', { text: 'Domnul Vânătoru will not sit at a table with you. Because of 1988.', cond: (c) => !!c.flag('vn_asked') && !c.flag('sb_ap7') && !c.flag('ord_given') && !c.flag('ord_read') && !c.has('ordinul1988') && !c.flag('porumbeiTerasa'), next: 'ordLater' }),
          T('sedintaBloc', { text: 'Domnul Vânătoru will not sit at a table with you. Because of 1988.', cond: (c) => !!c.flag('vn_asked') && !c.flag('sb_ap7') && !c.flag('ord_given') && !c.flag('ord_read') && !c.has('ordinul1988') && !!c.flag('porumbeiTerasa'), action: (c) => { c.give('ordinul1988'); B(c)?.takeFromContainer?.('bloc_ap4:planseta', 'ordinul1988'); c.set('ord_given'); }, next: 'ordGive' }),
          T('sedintaBloc', { text: 'The meeting, then. Tuesday at five.', cond: (c) => sbOn(c) && !!c.flag('sb_ap4'), next: 'sbYes' }),
          T('votulBlocului', { text: 'Who do you vote for?', cond: (c) => c.active('votulBlocului'), next: 'vb' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 4), next: 'bec' }),
        ],
      },
      who: { text: 'Bujor Mănescu, engineer. Chief engineer of the Combinat of Borcanu from 1979 to 1991, when there was nothing left to be chief of. I drew the zacuscă line at twenty-nine: four million jars a year. On paper. (He folds his newspaper into a perfect rectangle.) The paper was right. The year was wrong.', next: 'hub' },
      gate: { text: 'Habit. And to check. Every morning since 1991 I go and look at it, and it is still standing, and it is still not working. (A pause.) A structure that stands for thirty-five years without doing anything is a good structure. I designed the hall. Not the rest.', next: 'hub' },
      elena: { text: '(He takes off his glasses.) Elena. 2014. She was a chemist at the Combinat: quality. (He looks at nothing in particular.) On the back of the plans of the line she wrote «it is beautiful». In 1979. I kept the plans for that. Not for the line.', next: 'hub' },
      vanatoru: { text: '(He stops folding the newspaper.) We were on the line together; he was Quality Control. In 1988 there was an order. Some of us signed it. He did not. They moved him to the Strategic Reserve, to count jars, for three years. (He looks up at the third floor, as if it were much higher.) We have lived on the same staircase for thirty-five years. We do not use the same hour of it.', next: 'hub' },
      pigeons: { text: 'Thirty voyageurs, directly above my balcony, since 1999. I have calculated the droppings: four kilos a year, falling on a balcony I closed in with wood in 2002 so that I would not have to calculate them any more. (He sighs.) He is a good man. They are very good pigeons. Gravity is gravity.', next: 'hub' },
      ifTell: { text: 'Iosif\'s relay: a good circuit and a bad contract. The circuit was right in 1997 and it is right now. The contract has been wrong for twenty-nine years. (He shrugs.) The Colonel is an engineer of procedure. I am an engineer of things. Things are easier.', next: 'hub' },
      sbNo: { text: 'To a meeting where the pigeons are on the agenda, while the pigeons sit above my head and listen? No. (He thinks.) Get them off my balcony and I will come. On the roof they would be the best-housed pigeons in the county; the slab would carry them. I would have to calculate it. (A pause.) Nobody has asked me to calculate anything since 1991.', next: 'hub' },
      calc: { text: '(He looks at you over his glasses, and something in his face switches on, like a hall of lights.) A loft of three by one point two, wood and mesh. Thirty birds at four hundred and fifty grams. Water, corn, and one man of sixty-four kilos, twice a day. On a slab of fourteen centimetres. (He takes a sheet of squared paper out of his inside pocket — he has always had one — and for twenty minutes there is only the pencil.) …Fifty-two kilos a square metre. Coefficient of safety: two point nine. «SE POATE» — it can be done. (He signs it, dates it, and then, smaller, writes something under the signature.) Give it to Rozalia. Not for him. For the slab.', next: 'hub' },
      ordLater: { text: 'Not with the pigeons over my head. A man cannot think about 1988 with pigeons over his head. (He looks up.) First the pigeons.', next: 'hub' },
      ordGive: { text: '(He says «wait», and goes up to his flat; you hear him on the stairs, slowly, like a man carrying a weight. He comes back with a sheet of carbon copy gone violet.) Order number fourteen of 1988. (He gives it to you without looking at it.) Read the margin. Then give it to him. I have been trying to give it to him since 1989. I could never get up the one floor.', next: 'hub' },
      sbYes: { text: 'Tuesday, seventeen hundred hours, and the pigeons on the roof where the slab can carry them. (He almost smiles.) I will stand at my end. He will stand at his. The distance between us is a matter of record.', next: 'hub' },
      vb: { text: 'For whoever paints the stairwell. In 2009 the Primărie painted it green to the shoulder, and I voted for the Primărie. Paint it to the ceiling and I will vote for you. (He looks at you over his glasses.) That is not corruption. It is a specification.', next: 'hub' },
      bec: {
        text: '(He holds the thousand lei between two fingers and does not give it to you yet.) What wattage?',
        options: [
          { text: 'Forty.', action: (c) => { leu(c, 4); c.rep('bujor', 3); }, next: 'bec40' },
          { text: 'Sixty. It is brighter.', next: 'bec60' },
          { text: 'A hundred. Do it properly.', next: 'bec60' },
        ],
      },
      bec40: { text: '(He nods, once.) Forty. The wiring of 1981 does not know about sixty: at sixty the fuse of the second floor goes, and with it the third, and then Iosif loses Australia and comes down in his slippers. (He gives you the thousand.) Forty watts.', next: 'hub' },
      bec60: { text: '(He puts the thousand back in his pocket.) And the fuse goes, and the third floor with it. Come back when you know the wiring.', next: 'hub' },
      bye: { text: ['Good day.', 'Mind the third step: it is a centimetre higher than the others. I measured it in 1981. Nobody listened.'], end: true },
    },
  });

  // ================================================================ AP. 5 — MARIUS
  D.marius = stamp({
    start: 'hub',
    bye: 'Hasta luego.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (inFlat(c)
          ? 'Sit. Andreea! — no, she is busy. Sit anyway. (A map of Valencia on the wall, with a pin in it where the workshop was.)'
          : ['(His head is under the bonnet of a grey car with a Spanish plate. He talks to the engine in Spanish and to you in Romanian.) ¿Qué? — Yes?', 'Fifteen years of «Rumano», and now I am «the one from Spain». In my own bloc.']),
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'The car?', next: 'car' },
          { text: 'You fix cars?', next: 'fix' },
          { text: 'Lend me the car.', cond: (c) => !c.has('cheieMarius') && !c.flag('mariusKey'), next: (c) => (c.rep('marius') >= 15 || c.flag('blocTable') ? 'carYes' : 'carNo'), action: (c) => { if (c.rep('marius') >= 15 || c.flag('blocTable')) { c.give('cheieMarius'); B(c)?.takeWorldItem?.('bloc:cheieMarius'); c.set('mariusKey'); } } },
          T('interfon', { text: 'The intercom?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Will the Stoicas come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap5'), next: 'sb' }),
          T('votulBlocului', { text: 'The Primărie would pay your debt. The two million.', cond: (c) => vbAsk(c, 'stoica'), next: 'vb' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => c.active('becul') && !c.flag('bec_leu_5'), next: 'bec' }),
        ],
      },
      who: { text: 'Marius Stoica. Fifteen years in Valencia: cars, mostly, in a workshop where everybody was called «Rumano». Andreea cleaned houses, then she looked after an old lady, then she looked after the old lady\'s house. Darius was born there. (He wipes a spanner.) Her mother got sick, so we came back. Her mother got better. We stayed. Do not ask me why.', next: 'hub' },
      car: { text: 'From Spain. Four four one seven, K-L-V. I drove it here: three thousand kilometres, and the last eleven were the worst — the road from the county. (He pats it.) The plate is Spanish because the papers for a Romanian one cost more than the car. Bula stops me every week. He likes to say «Documents.» In Spanish he cannot.', next: 'hub' },
      fix: { text: 'Unofficially. Costel fixes them officially: he has a sign. I have a spanner. (He shrugs.) People come at night with a bottle of something, and I look. Costel says I steal his customers. I say I steal the ones he does not want — the ones made after 1990.', next: 'hub' },
      carYes: { text: '(He thinks. He looks at Darius. He gives you the key.) Bring it back with the same petrol. In Spain they check. Here, I check.', next: 'hub' },
      carNo: { text: '(He laughs.) You I have known two minutes. The car I have known fifteen years. Come back when it is the other way round.', next: 'hub' },
      ifTell: { text: 'In Spain the intercom works and nobody opens. Here it does not work and everybody opens. I do not know which is better. Darius likes shouting up from the street: he says it is a game.', next: 'hub' },
      sb: { text: 'Ask Andreea. In this family Andreea votes and I fix the car. (He lowers his voice.) It is the second floor. Darius will not go up it alone in the dark, so neither will she, after five. Make light there, and she will come to anything.', next: 'hub' },
      vb: { text: 'Two million one hundred. Tudosia\'s — Andreea\'s grandmother\'s: we inherited the flat, the debt and the bulb. (He looks at the car.) Ask Andreea. If she says yes it is yes, and I will not like it, and I will fix the Mayor\'s car for nothing for a year.', next: 'hub' },
      bec: { text: 'Andreea has the leu. Andreea has all the lei. (He takes a coin out of the engine, where he keeps them.) This is a peseta, from 2001. It is not money any more. For the bulb, ask her.', next: 'hub' },
      bye: { text: ['¡Hasta luego!', 'Mind the oil. It is on the ground on purpose.'], end: true },
    },
  });

  // ================================================================ AP. 5 — ANDREEA
  D.andreea = stamp({
    start: 'hub',
    bye: 'Hasta luego.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const n = c.npc;
          if (inFlat(c)) return 'Come in. Mind the scooter. Darius! A guest! (A doormat in the hall: BIENVENIDOS.)';
          if (n.slot?.pose === 'beat') return '(She is beating a carpet on the rack, hard, in a rhythm; the dust goes up like a small weather.) Yes? One minute. (Whack.) Yes.';
          if (c.flag('bec2Lit')) return '(She is watching Darius run in and out of the bloc, for no reason, because he can.) Yes?';
          return ['Sit, if you want. The bench is everybody\'s. Darius! Not in the road!', 'Darius is afraid of the second floor. So am I, a little.'];
        },
        options: [
          { text: 'Who are you?', action: (c) => c.set('and_who'), next: 'who' },
          { text: 'Because of the bloc?', cond: (c) => !!c.flag('and_who'), next: 'bloc' },
          { text: 'Mioara?', cond: (c) => !c.flag('vv_delivered'), action: (c) => c.set('and_mioara'), next: 'mioara' },
          { text: 'I will take the postcard to him.', cond: (c) => !!c.flag('and_mioara') && !c.has('vedereValencia') && !c.flag('vv_given') && !c.flag('vv_delivered'), action: (c) => { c.give('vedereValencia'); B(c)?.takeWorldItem?.('bloc:vedereValencia'); c.set('vv_given'); }, next: 'vv' },
          T('interfon', { text: 'The intercom?', next: 'ifTell' }),
          // ---- the third road: the bulb starts here
          T('becul', { text: 'The receipt says «BEC (ET. 2) x1».', cond: (c) => BON(c) && !c.G.quests.state.becul, action: (c) => { c.startQuest('becul'); leu(c, 5); }, next: 'becStart' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => c.active('becul') && !c.flag('bec_leu_5'), action: (c) => leu(c, 5), next: 'becLeu' }),
          T('becul', { text: 'The second floor has light.', cond: (c) => !!c.flag('bec2Lit') && !c.flag('and_lit') && !sbOn(c), action: (c) => { c.set('and_lit'); c.rep('andreea', 5); }, next: 'lit' }),
          // ---- the honest road
          T('sedintaBloc', { text: 'Will the Stoicas come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap5') && !c.flag('bec2Lit'), next: 'sbNo' }),
          T('sedintaBloc', { text: 'The second floor has light.', cond: (c) => sbOn(c) && !!c.flag('bec2Lit') && !c.flag('sb_ap5'), action: (c) => { c.set('and_lit'); c.set('sb_ap5'); c.rep('andreea', 5); }, next: 'lit' }),
          // ---- the corrupt road
          T('votulBlocului', { text: 'The Primărie would pay your debt. The two million.', cond: (c) => vbAsk(c, 'stoica'), action: (c) => c.set('vb_debt_stoica'), next: 'vb' }),
        ],
      },
      who: { text: 'Andreea — Stoica, now. Fifteen years in Valencia: I cleaned for a family that had three of everything — three cars, three televisions, three dogs. Then I looked after their grandmother, who had one of everything, and was happier. (She leans on the carpet beater.) We came back for my mother. My mother got better. We stayed. Marius says do not ask why; I say it is because of the bloc.', next: 'hub' },
      bloc: { text: 'In Valencia our building had sixty flats, and nobody knew my name. Here there are eight, and everybody knows my name, my debts, my grandmother\'s debts, what we eat on Sundays and when Darius has a cold. (She laughs.) It is terrible. I missed it for fifteen years.', next: 'hub' },
      mioara: { text: '(She stops.) Mioara. The watchman\'s wife — Dumitru, at the Combinat. She cleaned for the same family as me in Valencia, Tuesdays and Thursdays; I did Mondays and Wednesdays. When we left she gave me a postcard for him: «Carry it, do not post it.» (She looks at the ground.) It is on our fridge. I have not given it. Every time I go past the gate of the Combinat he is guarding, and you cannot interrupt a man who is guarding.', next: 'hub' },
      vv: { text: '(She thinks, then nods.) Yes. You are not from here: you can interrupt him. (She goes up and comes back with it; it was on the fridge, under a magnet of the Malvarrosa.) Tell him… tell him nothing. Give it to him.', next: 'hub' },
      ifTell: { text: 'Darius rings it every morning — SUNAȚI TARE: he does it with his whole hand. Nobody answers. He says that in Spain it would answer in Spanish.', next: 'hub' },
      becStart: { text: '(She reads it. She reads it again.) The bulb of the second floor. (She sits down on the bench.) Since 2011, Rozalia says. The Asociație says it is the floor\'s bulb, the floor says it is the Asociație\'s, and Darius will not go up there alone, and neither will I, after five. (She stands up.) A bulb paid for by one is that one\'s bulb. A bulb paid for by eight is the bloc\'s. A leu from every flat, then — a thousand each — and every flat will give its leu its own way. (She gives you a thousand.) The Stoicas\'. The first.', next: 'hub' },
      becLeu: { text: '(She gives you a thousand before you have finished asking.) For the second floor. Darius says thank you; he says it in Spanish, so the monster understands.', next: 'hub' },
      lit: { text: '(She looks up the stairwell, as if she could see it from here.) Darius went up alone this morning. He counted the steps out loud, in Spanish, so the bulb could hear. (She laughs, and then she does not.) We will come on Tuesday. To anything.', next: 'hub' },
      sbNo: { text: 'At five, in November, it is dark at five. Coming down to the meeting is easy. Going back up past the second floor with Darius, who cries — (she shrugs) — I will come when there is light on the second floor. Not before. It is not a principle. It is a boy.', next: 'hub' },
      vb: { text: '(She stops.) Two million one hundred thousand: Bunica Tudosia\'s. She died in 2010 and left us the flat, the debt, and her name on the register, which Rozalia will not strike out. (She looks over at Marius, under the bonnet.) In Spain I cleaned for people who paid their debts with other people\'s money; I thought they were very clever. (A pause.) Yes. Tell them yes. We vote as they vote. Bunica too, I suppose.', next: 'hub' },
      bye: { text: ['¡Hasta luego! — I mean: goodbye.', 'Mind the carpet.'], end: true },
    },
  });

  // ================================================================ AP. 5 — DARIUS
  D.darius = stamp({
    start: 'hub',
    bye: 'Adiós, Darius.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => (c.flag('bec2Lit')
          ? ['There is light! On the second floor! I go up alone now. Catorce steps. Fourteen.', '(He runs into the bloc and out again, to show you that he can.) ¡Ya está!']
          : ['¡Hola! I mean: good day.', '(He is kicking an invisible ball at an invisible goal. He scores.) ¡GOL!', 'Have you got a ball? Mine is on the roof.']),
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Your ball is on the roof?', next: 'ball' },
          T('becul', { text: 'What is on the second floor?', next: 'monster' }),
          T('interfon', { text: 'Do you ring the intercom?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Do your parents go to the meeting?', cond: (c) => sbOn(c) || !!c.flag('blocTable'), next: 'sb' }),
          T('votulBlocului', { text: 'Who does your Papa vote for?', cond: (c) => c.active('votulBlocului'), next: 'vb' }),
        ],
      },
      who: { text: 'Darius. Stoica. Six and a half. I was born in Valencia, which is Spain, which is by the sea, and now I live here, which is Bloc A1, which is by Nea Zenovie\'s pigeons. (He thinks.) The sea was bigger.', next: 'hub' },
      ball: { text: (c) => (c.flag('porumbeiTerasa')
        ? 'Nea Zenovie found it! On the roof, by the pigeons. He brought it down with a feather stuck on it. (He shows you the feather, behind his ear.) Now I have a ball and a feather.'
        : 'It went up when Papa kicked it. Papa says he kicks like Hagi. (He looks at the roof.) Doamna Rozalia has the key of the roof, and Nea Zenovie has the pigeons, and the pigeons have been up there. Pigeons do not need keys.'), next: 'hub' },
      monster: { text: (c) => (c.flag('bec2Lit')
        ? 'Nothing! A bulb! A bulb that works is not a monster, because you can see it. (He counts on his fingers.) Uno, dos, tres… catorce.'
        : '(He lowers his voice.) A monster. Mama says it is a bulb. A bulb that does not work is a monster, because you cannot see it. (He shows you how he runs past it: very fast, with his eyes shut.) I count the steps. Fourteen. In Spanish it is faster: catorce.'), next: 'hub' },
      ifTell: { text: 'Every morning! SUNAȚI TARE, it says: ring loudly. I ring with my whole hand. (He shows you.) Nobody answers. Mama says it is since 1997, which is before me, which is before Spain.', next: 'hub' },
      sb: { text: (c) => (c.flag('sb_ap5') || c.flag('blocTable')
        ? 'Mama goes now! On Tuesday at five. I am not allowed: I am not an owner. Children own nothing. I own a scooter.'
        : 'Mama says when there is light on the second floor. Papa says ask Mama. I say ¡vamos!'), next: 'hub' },
      vb: { text: 'For whoever fixes the road, he says. Mama says for whoever pays Bunica\'s debt. Bunica is dead. (He thinks very hard.) In Spain we did not vote. We were Rumanos.', next: 'hub' },
      bye: { text: ['¡Adiós! — goodbye!', '(He runs off, counting in Spanish.)'], end: true },
    },
  });

  // ================================================================ AP. 6 — NEA ZENOVIE
  D.zenovie = stamp({
    start: 'hub',
    bye: 'Good flying, Nea Zenovie.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const n = c.npc;
          if (c.flag('porumbeiTerasa') && n.cell?.exterior && (n.pos?.y ?? 0) > 8) return '(On the roof: the loft, the whole valley, and thirty pigeons coming home in a wheel.) Look at them! They can see the Combinat from here, and Cucuieții, where the races start. They have never been so well housed.';
          if (n.cell?.id === 'bloc_ap6' && n.slot?.pose === 'work') return '(He is in his tin balcony among thirty pigeons, cooing at them in a voice he does not use for people.) Shh. Shh. They are counting themselves.';
          return ['A pigeon always comes home. A postman, mostly.', '(He has a pigeon inside his jacket. It looks at you.) Good day.'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'The pigeons?', next: 'pigeons' },
          { text: 'You were the postman. You knew every house.', action: (c) => c.set('zen_post'), next: 'post' },
          { text: 'Letters you never delivered?', cond: (c) => !!c.flag('zen_post'), action: (c) => c.set('zen_letters'), next: 'letters' },
          { text: 'Give me one of them. I will deliver it.', cond: (c) => !!c.flag('zen_letters') && !c.flag('l1995_given'), action: (c) => { c.give('scrisoare1995'); B(c)?.takeFromContainer?.('bloc_ap6:scrisori', 'scrisoare1995'); c.set('l1995_given'); }, next: 'letterGive' },
          T('interfon', { text: 'The intercom?', next: 'ifTell' }),
          T('sedintaBloc', { text: 'Will you come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap6'), action: (c) => c.set('pg_asked'), next: 'sbNo' }),
          T('sedintaBloc', { text: 'The key of the roof.', cond: (c) => c.has('cheiaTerasei') && !c.flag('porumbeiTerasa'), action: (c) => { c.take('cheiaTerasei'); c.set('porumbeiTerasa'); if (sbOn(c)) { c.set('sb_ap4'); c.set('sb_ap6'); } c.rep('zenovie', 10); c.rep('bujor', 5); c.time(1); }, next: 'roof' }),
          T('sedintaBloc', { text: 'The meeting, then. Tuesday at five.', cond: (c) => sbOn(c) && !!c.flag('sb_ap6'), next: 'sbYes' }),
          T('votulBlocului', { text: 'The Primărie would pay your water. The three hundred and eighty thousand.', cond: (c) => vbAsk(c, 'zenovie'), action: (c) => c.set('vb_debt_zenovie'), next: 'vb' }),
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 6), action: (c) => { c.time(0.75); leu(c, 6); }, next: 'bec' }),
        ],
      },
      who: { text: 'Zenovie Porumbaru. Postman of the commune of Borcanu for thirty-three years, 1971 to 2004, Jos and Sus: on foot, then on a bicycle, then on foot again, when the bicycle was stolen by the same man I had delivered a letter to about his bicycle. (He strokes the pigeon in his jacket.) And a pigeon man. Porumbaru by name, porumbar by nature: my father was a pigeon man, and his father. It is not a hobby. It is a surname.', next: 'hub' },
      pigeons: { text: 'Thirty voyageurs. They go to Cucuieții din Deal in a basket on the bus, and they come back on their own, and they always beat the bus. In 1986 Fulgerul came back in forty-one minutes and won the County Cup. (He touches his chest, where a medal would be.) His ring is on my table, under the clock: RO-1984-URL-0117. It is all that is left of him. It is not for taking.', next: 'hub' },
      post: { text: 'Every house, every dog, every cellar door; every piece of bad news a day before it arrived, because I could read it on the envelope. Thirty-three years. (He shrugs.) Then the post office in Cucuieții closed, and now the post comes by van, and the van does not walk past anybody slowly.', next: 'hub' },
      letters: { text: '(He goes very still.) 1995. That spring no stamps came to the post office. Not one, for six weeks. People wrote anyway; people always write. And a letter without a stamp is not a letter: it is a request. I could not deliver requests. (A pause.) I kept them. In a box, under the window. Forty-one letters. Nobody ever asked for them back. Some of the people they were written to are still alive.', next: 'hub' },
      letterGive: { text: '(He thinks about it for a long time, like a man deciding whether a pigeon is ready.) …There is one for Baba Maria. From her sister, in Sus. Thirty-one years. (He goes in and comes back with an envelope.) No stamp. Tell her it is a request. She will know what to do with a request.', next: 'hub' },
      ifTell: { text: 'A pigeon does not ring. A pigeon comes home and sits on the window until you open it. In 1997 the intercom worked for a week, and my pigeons did not like it: it buzzed. Since then they have been content, and the bloc has rung loudly.', next: 'hub' },
      sbNo: { text: 'To be told about my pigeons by the engineer, while my pigeons sit above his balcony and listen? (He shakes his head.) Not until they have somewhere to go. The roof — the roof would be perfect: flat, high, the whole valley. But the key of the roof is on Rozalia\'s board, and the tag says NU SE DĂ — not to be given — and she says: not without an engineer\'s calculation, signed. And the only engineer in the bloc is under my pigeons.', next: 'hub' },
      roof: { text: '(He holds the key the way you hold a pigeon: not too tight.) Not to be given. (He laughs.) It has been given. (He is already moving: the baskets, the mesh, the boards of the loft, up four floors and a ladder. It takes an hour, the engineer\'s balcony, and the whole bloc watching from the yard.) …There. Come up and see them. The engineer is on his balcony, looking up at nothing. He has not looked up at nothing since 1999.', next: 'hub' },
      sbYes: { text: 'On the roof they can see me go into the meeting, and they can see me come out. (He nods.) Tuesday at five. I will stand next to the engineer. He calculated them; he can stand next to their man.', next: 'hub' },
      vb: { text: '(He laughs; the pigeon in his jacket protests.) Three hundred and eighty thousand. The pigeons drink too, I told Rozalia, and she said the pigeons are not on the register. (He stops laughing.) And for this I vote as the family votes. Thirty-three years I carried the Pătlăgeni\'s letters, the bad ones too. (He shrugs.) All right. A postman delivers what he is given.', next: 'hub' },
      bec: { text: '(He looks at the sky.) When they are all in. Not before: a man does not count money with pigeons still out. (You wait with him. The sky is empty, and then it is not: a grey wheel, coming in over the Combinat. He counts them under his breath, all thirty, and only then reaches into his sock.) A thousand. For the light. The pigeons do not need it; they see in the dark better than the Asociație.', next: 'hub' },
      bye: { text: ['Good flying.', 'Shh — they are counting.'], end: true },
    },
  });

  // ================================================================ AP. 8 — DOMNUL IOSIF, YO2-IR
  D.iosif = stamp({
    start: 'hub',
    bye: '73, Domnule Iosif.',
    nodes: {
      hub: {
        hub: true,
        text: (c) => {
          const n = c.npc;
          if (c.flag('if_stolen') && !c.flag('if_sorry')) return '(He does not take off the headphones.) The relay of 1997. Unpaid, twice now. Go away.';
          if (n.cell?.id === 'bloc_ap8' && n.slot?.pose === 'desk') return '(Headphones, a green dial, a Morse key worn to silver.) CQ, CQ, de YO2-IR… (He lifts one earphone.) Yes? Quickly; Australia closes at four.';
          if (n.cell?.id === 'shop') return 'Batteries. Nes. Milk. (He has a list.) Good morning.';
          return ['(He listens to the dice before they land.) Five-three. Hm.', 'Last night: Australia, Finland, and a man in Cucuieții who wanted to talk about the bus.'];
        },
        options: [
          { text: 'Who are you?', next: 'who' },
          { text: 'Australia?', next: 'australia' },
          { text: 'You tape everything?', next: 'tapes' },
          // ---- the intercom
          T('interfon', { text: 'The relay of the intercom?', cond: (c) => !c.flag('iosifPaid') && !c.flag('if_stolen') && !c.flag('interfonOk'), action: (c) => { ifTold(c); c.set('ios_relay'); }, next: 'relay' }),
          T('interfon', { text: 'I will pay you the forty thousand myself.', cond: (c) => !!c.flag('ios_relay') && !c.flag('iosifPaid') && !c.flag('if_stolen') && c.money() >= 40000, action: (c) => { c.pay(40000); c.set('iosifPaid', 'you'); relayToYou(c); c.rep('iosif', 5); }, next: 'payMe' }),
          T('interfon', { text: 'Then the relay.', cond: (c) => !!c.flag('iosifPaid') && relayWanted(c), action: (c) => relayToYou(c), next: 'relayNow' }),
          T('interfon', { text: 'About the relay…', cond: (c) => !!c.flag('if_stolen') && !c.flag('if_sorry'), action: (c) => { c.set('if_sorry'); c.rep('iosif', -10); }, next: 'stolen' }),
          T('interfon', { text: 'Here are the forty thousand. For the relay I took.', cond: (c) => !!c.flag('if_stolen') && !!c.flag('if_sorry') && !c.flag('iosifPaid') && c.money() >= 40000, action: (c) => { c.pay(40000); c.set('iosifPaid', 'you'); c.rep('iosif', 15); }, next: 'stolenPaid' }),
          T('interfon', { text: 'The intercom works.', cond: (c) => !!c.flag('interfonOk') && !c.flag('ios_ifok'), action: (c) => c.set('ios_ifok'), next: 'ifOk' }),
          // ---- the honest road
          T('sedintaBloc', { text: 'Will you come to the meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap8'), action: (c) => { if (c.flag('iosifPaid')) c.set('sb_ap8'); }, next: (c) => (c.flag('iosifPaid') ? 'sbYes' : 'sbNo') }),
          T('sedintaBloc', { text: 'Could you tape Tânăr și Neliniștit for Tanti Saveta? Tuesday at five.', cond: (c) => sbOn(c) && !!c.flag('sb_saveta_asked') && !c.flag('sb_tape'), action: (c) => c.set('sb_tape'), next: 'tape' }),
          // ---- the corrupt road
          T('votulBlocului', { text: 'The family would pay you the forty thousand. For the bloc\'s vote.', cond: (c) => vbAsk(c, 'iosif'), action: (c) => { c.set('vb_debt_iosif'); if (!c.flag('iosifPaid')) c.set('iosifPaid', 'plm'); if (at(c, 'interfon', 20) && relayWanted(c)) relayToYou(c); }, next: 'vb' }),
          // ---- the third road
          T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 8), action: (c) => { c.time(1); leu(c, 8); }, next: 'bec' }),
        ],
      },
      who: { text: 'Iosif Radu. The Radioficare, 1974 to 1999: the loudspeakers on the poles, the radio in every kitchen on one wire, the voice of Bucharest at six in the morning in every house in the valley, whether it wanted it or not. I put in every one of them. (He taps the headset.) And since 1979, YO2-IR, amateur. I talk to Australia at three in the morning, because at three in the morning Australia is awake and the bloc is asleep.', next: 'hub' },
      australia: { text: 'A man in Perth, VK6, every Tuesday since 1993. We talk about the weather, and the bands, and his wife, and my wife, who has been in Timișoara since 1998 and does not talk to me on any band. (He smiles.) Last night a man from Cucuieții came on, on forty metres, to complain about the bus. Thirteen kilometres away. On short wave. People.', next: 'hub' },
      tapes: { text: 'Since 1989: everything that matters, off the television and the radio. The Revolution, on two cassettes; the third part is history. Every match the national team lost, so that it is not lost twice. The penalties of 1994, which I do not play. (A shelf of cassettes, labelled in capitals.) Nobody else remembers anything properly. Somebody has to.', next: 'hub' },
      relay: { text: 'Forty thousand lei. March 1997. (He takes off the headphones.) I do not want the money. I want it paid. I built it out of the Radioficare\'s spare parts, at my own table, and it worked: the bloc rang itself for a week like children with a new toy. Then the Colonel said «procedure», and the Asociație said «next meeting», and I took my relay home. It has been on my table for twenty-nine years. It still works. I test it on Sundays.', next: 'hub' },
      payMe: { text: '(He looks at the money, then at you.) You are not the Asociație. (A long pause.) But a debt that is paid is paid, and the Colonel will write down who paid it, and that is punishment enough for everybody. (He counts it. Twice.) Take it. (He gives you the relay, warm from the table.) Get it wired. Costel has the wires of 1981 in his head.', next: 'hub' },
      relayNow: { text: '(He unplugs it from his own table, where it has been running the doorbell of Ap. 8 for twenty-nine years, and gives it to you.) It is paid. A relay that is paid for should be working, not sitting. Costel: he laid the wires of 1981 with his father.', next: 'hub' },
      stolen: { text: '(He takes off the headphones.) On a Sunday. During the Liturgy. Off my own table. (He does not shout; he has never shouted on a band.) In 1997 I took it home because it was mine. You took it because it was there. (He puts the headphones back on.) Go and get it wired. That I want too. I just do not want to look at you.', next: 'hub' },
      stolenPaid: { text: '(He takes it, and counts it, and looks at you for the first time since Sunday.) Now it is paid, and stolen. In the other order it would have been better. (He goes back to the dial.) 73.', next: 'hub' },
      ifOk: { text: '(He has heard it from the fourth floor: the buzz, the Colonel\'s «Who is it?») The relay of 1997. It was always going to work. It only needed paying. (He listens to the static as if it were applause.) Tonight I will tell Perth.', next: 'hub' },
      sbNo: { text: 'To a meeting of an Asociație that has owed me forty thousand lei since 1997? (He puts one earphone back on.) When the Asociație pays, I come. I will even bring the relay.', next: 'hub' },
      sbYes: { text: '(He thinks.) It is paid. Then the Asociație owes me nothing, and I owe it a Tuesday. I will come. (He makes a note on a QSL card.) I will bring the tape of 1997: there is a recording of the meeting of the fourth of March. Nobody knows. Rozalia will cry.', next: 'hub' },
      tape: { text: 'Tape the serial? (He laughs, once.) I taped the Revolution. I can tape Victor Newman. Every minute — the advertisements too: she stirs in the advertisements. (He writes «TUESDAY 17:00 — T.Ș.N. — POP» on a label.) Tell her: at half past five, the tape, at her door. Saveta feeds me. It is the least I can do.', next: 'hub' },
      vb: { text: '(He listens to that the way he listens to a weak signal.) The Pătlăgeni pay the Asociație\'s debt to me, and I vote for the Pătlăgeni, and the dead of the register with me. (Static. Then:) I wanted it paid. I never said by whom. (He holds out his hand.) It is paid. It is not paid well.', next: 'hub' },
      bec: { text: '(He takes off the headphones.) The fourteenth of November 2011, twenty-one oh-five. I was on twenty metres with a man in Tasmania, and the bulb of the second floor went — pop — and with it, for one second, the whole bloc: the fuse. When it came back, Tasmania had gone. (He looks at you.) I never found him again. VK7. I tried every night for a year. (A long story follows, about Tasmania, propagation, the sunspot cycle and his wife; you listen to all of it, and it takes an hour.) …So. A thousand lei. For the bulb. Forty watts, tell Bujor: at sixty the fuse goes.', next: 'hub' },
      bye: { text: ['73. (Best regards. He is already back on the band.)', 'QRT. I am going off the air. Go.'], end: true },
    },
  });

  // ================================================================ AP. 7 — DOMNUL VÂNĂTORU (his tree: dialoguesHappen.js)
  add(D, 'vanatoru', {
    options: [
      { text: 'You live in the bloc?', next: 'blocHome' },
      T('interfon', { text: 'The intercom of the bloc?', next: 'blocIf' }),
      T('sedintaBloc', { text: 'Will you come to the bloc\'s meeting on Tuesday?', cond: (c) => sbOn(c) && !c.flag('sb_ap7') && !c.has('ordinul1988'), action: (c) => c.set('vn_asked'), next: 'blocSb' }),
      T('sedintaBloc', { text: 'Inginerul Bujor sends you this. Read the margin.', cond: (c) => c.has('ordinul1988') && !c.flag('ord_read'), action: (c) => { c.take('ordinul1988'); c.set('ord_read'); if (sbOn(c)) c.set('sb_ap7'); c.rep('vanatoru', 10); c.rep('bujor', 10); }, next: 'blocOrd' }),
      T('votulBlocului', { text: 'The family would pay the bloc\'s debts. For its vote.', cond: (c) => c.active('votulBlocului') && !c.flag('vn_plm'), action: (c) => c.set('vn_plm'), next: 'blocVb' }),
      T('becul', { text: 'A leu for the bulb of the second floor.', cond: (c) => becAsk(c, 7), next: 'blocBec' }),
    ],
    nodes: {
      blocHome: { text: 'Ap. 7, the third floor: the headquarters of the Liga Anti-Roșie. (He stands up straighter.) The placards, the archive, the megaphone on charge. From my window I can see three balconies with tomatoes on them. I have written twenty-three notes. The tomatoes are still there. So am I.', next: 'hub' },
      blocIf: { text: 'It does not work. Of course it does not work: nothing in that bloc has worked since the people in it stopped talking to each other. (He lifts the megaphone.) When the Liga holds a meeting, we use this. Nobody needs an intercom.', next: 'hub' },
      blocSb: { text: '(He folds the newspaper very small.) At a table with the engineer? Order number fourteen of 1988: «tomato paste, eight per cent, for the colour». He signed. I did not, and they moved me to the Strategic Reserve to count the jars I had refused: three years, among eighteen million jars. (He looks down, one floor, through the floor.) Thirty-five years on the same staircase, and he has never said one word to me about it. Not one. Not at that table.', next: 'hub' },
      blocOrd: { text: '(He reads the order. He knows it by heart; he reads it anyway. Then the margin. He reads the margin for a long time.) «Am semnat. Nu trebuia.» I signed. I should not have. B.M., 1989. (He sits down, which he never does.) 1989. He wrote it in 1989 and kept it in a drawer for thirty-seven years, one floor below me. (A long silence.) …Tuesday. At five. I will stand at the other end. It is not forgiveness. It is attendance.', next: 'hub' },
      blocVb: { text: '(He laughs, without pleasure.) The Pătlăgeni? Do you know where the name comes from? Pătlăgea: the tomato. (He spells it.) P-Ă-T-L-Ă-G-E-A. Their great-grandfather grew them in 1900 and sold them in the square. I will not vote for a vegetable that has a family. Ap. 7 paid its water out of principle. Ap. 7 votes out of principle. (He opens the newspaper again.) Against.', next: 'hub' },
      blocBec: {
        text: '(He holds up the thousand lei and does not let go of it.) What colour is the bulb?',
        options: [
          { text: 'White. Forty watts.', action: (c) => { leu(c, 7); c.rep('vanatoru', 3); }, next: 'blocBecOk' },
          { text: 'Red.', next: 'blocBecRed' },
        ],
      },
      blocBecOk: { text: '(He lets go.) White. For the light, not for the tomato. There are bulbs that are red, for darkrooms and other things. The second floor is not a darkroom. (He thinks.) Not any more.', next: 'hub' },
      blocBecRed: { text: '(He puts the thousand back in his pocket.) Out.', next: 'hub' },
    },
  });

  // ================================================================ COSTEL: the wires of 1981
  add(D, 'costel', { q: 'interfon',
    front: [
      { text: 'Can you wire the relay of 1997 into the intercom of the bloc?', cond: (c) => at(c, 'interfon', 30) && c.has('releu1997') && c.has('cigarette'), action: (c) => {
        c.take('releu1997'); c.take('cigarette'); c.set('if_relayIn');
        let d = day(c) + 1; if (d % 7 === 6) d++;          // not on a Sunday morning: the bloc is at church
        c.set('if_day', d); c.setStage('interfon', 40);
      }, next: 'ifWire' },
      { text: 'Can you wire the relay of 1997 into the intercom of the bloc?', cond: (c) => at(c, 'interfon', 30) && c.has('releu1997') && !c.has('cigarette'), next: 'ifCig' },
    ],
    nodes: {
      ifWire: { text: (c) => `(He turns the board over in his fingers, like a man reading.) Radioficare. Good solder; Iosif always did good solder. (He takes the cigarette and puts it behind his ear: the ritual.) The wires of the bloc are the wires of 1981 — I laid them, with my father. I know where every one of them goes, and where two of them go that they should not. (He pockets the relay.) ${(c.flag('if_day') || 0) === day(c) + 1 ? 'Tomorrow' : 'Monday'}, between ten and twelve. Be there: somebody has to hold the ladder, and somebody has to answer when it rings.`, next: 'hub' },
      ifCig: { text: 'Without a cigarette? (He gives it back.) For the ritual. Every repair needs one cigarette. Without it the relay knows you are not serious. Machines can tell.', next: 'hub' },
    },
  });

  // ================================================================ DOAMNA MIRELA: carbon paper, and an official letter
  add(D, 'mirela', {
    front: [
      T('interfon', { text: 'I need carbon paper. For a request in three copies.', cond: (c) => !!c.flag('if_req') && !c.has('hartieIndigo') && !c.flag('if_triplicate') && !c.flag('iosifPaid'), action: (c) => c.give('hartieIndigo'), next: 'blocIndigo' }),
      T('votulBlocului', { text: 'The Primărie needs the register of the Asociație of Bloc A1. An official letter.', cond: (c) => at(c, 'votulBlocului', 20) && !c.has('adresaPrimarie') && !c.has('registruAsociatie') && !c.flag('vb_letter'), action: (c) => { c.give('adresaPrimarie'); c.set('vb_letter'); }, next: 'blocAdresa' }),
    ],
    nodes: {
      blocIndigo: { text: '(She stops the crossword.) Carbon paper. (She looks at you as at a man asking for the last ampoule of a vaccine.) The Primărie has had the same three sheets since 1989: we use them on one side, then on the other side, then we hold them up to the light. (She opens a drawer and takes out three sheets of something more blue than paper.) Bring them back. They are inventory.', next: 'hub' },
      blocAdresa: { text: '(She sighs, rolls a sheet into the typewriter and types without looking, fast, the Ș coming out as a hole every time.) «Official letter number one of 2026.» (Stamp. She signs it «p. Primar», in a hand that is neither the Mayor\'s nor hers.) Rozalia will give it to you. Rozalia gives anything against a stamp. That is why she has been administrator for thirty-five years: nobody has ever brought her one.', next: 'hub' },
    },
  });

  // ================================================================ DOAMNA RODICA: the bloc's nineteen votes
  add(D, 'rodica', {
    front: [
      T('votulBlocului', { text: 'Is there a favour to be done at Bloc A1?', cond: (c) => PLM(c) && !c.G.quests.state.votulBlocului, action: (c) => c.startQuest('votulBlocului'), next: 'vbStart' }),
      T('votulBlocului', { text: 'The register of Bloc A1.', cond: (c) => at(c, 'votulBlocului', 40) && c.has('registruAsociatie') && !c.flag('vbKeep'), action: (c) => { c.take('registruAsociatie'); c.set('vbGiven'); c.set('vbMeeting'); c.rep('rodica', 5); }, next: 'vbGive' }),
    ],
    nodes: {
      vbStart: { text: '(She turns a page on her clipboard.) Bloc A1, Scara A. Nineteen voters on the register of its Asociație: ten live there, nine live on paper. In 2009 the Primărie painted the stairwell, and the bloc voted for us to a man — the paper ones too. This year nobody has painted anything. (She smiles.) Bring me the register, dear. The debts in it are the family\'s business: the Pops, the Stoicas, the pigeon man, and the radio man, whom the Asociație owes. We pay debts. That is what a family is for.', next: 'hub' },
      vbGive: { text: '(She takes it, opens it at the nominal roll and runs a red fingernail down the nineteen names.) Ten and nine. (She closes it.) On Tuesday at five the Mayor goes to their meeting himself, with an envelope for every debt in red. He likes meetings he did not call: they end the way he likes. (She puts the register in her handbag.) Rozalia will want it back. She will have it back. Afterwards.', next: 'hub' },
    },
  });

  // ================================================================ TANTI LENI: the bulb of 1998
  add(D, 'leni', {
    front: [
      T('becul', { text: 'A light bulb. Forty watts.', cond: (c) => (c.active('becul') || c.active('sedintaBloc')) && !c.has('becNou') && !c.flag('bec2Lit'), next: 'blocBec' }),
    ],
    nodes: {
      blocBec: {
        text: '(She reaches behind her without looking, between the matches and the mousetraps.) Forty, printed 1998. I sold the last one like it to the Asociație in 1998, against a receipt; the Colonel still has the receipt. (She puts it on the counter.) Five thousand.',
        options: [
          { text: 'Five thousand. (Buy it.)', cond: (c) => c.money() >= 5000, action: (c) => { c.pay(5000); c.give('becNou'); }, next: 'blocBecSold' },
          { text: 'Not now.', next: 'hub' },
        ],
      },
      blocBecSold: { text: '(She wraps it in a page of the newspaper, the box and all.) Forty watts. Tell Bujor I said forty, before he did.', next: 'hub' },
    },
  });

  // ================================================================ THE PAZNIC: a postcard from Valencia
  add(D, 'paznic', {
    front: [
      { text: 'A postcard, from Valencia. From Mioara.', cond: (c) => c.has('vedereValencia'), action: (c) => { c.take('vedereValencia'); c.set('vv_delivered'); c.rep('paznic', 10); c.rep('andreea', 5); }, next: 'blocVv' },
    ],
    nodes: {
      blocVv: { text: '(He takes it and holds it at arm\'s length, the way he holds every document, and reads it, and turns it over, and looks at the beach, which is too blue, and turns it back.) «Put a pillar on the fence instead. The fifth.» (He stands at attention for a long time, alone, at the gate of nothing.) …She always knew that about me. (He puts the postcard inside his cap.) Thank Andreea. Tell her I was guarding, and she could have interrupted.', next: 'hub' },
    },
  });

  // ================================================================ BABA MARIA: a letter of 1995
  add(D, 'maria', {
    front: [
      { text: 'A letter for you. From 1995. From your sister.', cond: (c) => c.has('scrisoare1995'), action: (c) => { c.take('scrisoare1995'); c.set('l1995_delivered'); c.rep('maria', 10); c.rep('zenovie', 5); }, next: 'blocLetter' },
    ],
    nodes: {
      blocLetter: { text: '(She looks at the envelope without taking it: no stamp, her name in her sister\'s round hand, thirty-one years of a cardboard box.) Zenovie. (She takes it, opens it with a hairpin, and reads it, and her lips move.) «You were right about the beans. Not about the mushrooms.» (She folds it.) She was right about the mushrooms. (She puts the letter away, inside her cardigan.) Do not tell her. I will go up at Easter and tell her myself. Thirty-one years. The bus is not getting faster.', next: 'hub' },
    },
  });
}
