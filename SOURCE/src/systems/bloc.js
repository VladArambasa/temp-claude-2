// BLOC A1, SCARA A (1.2.0): what happens in it. The intercom by the door (dead since 1997 — and, once
// Costel has wired the relay of 1997 back in, eight buttons that answer, or do not); the Tuesday meeting at
// five, in front of the door (the plain one, every week, two people and an agenda of 1997; and the quests'
// meetings, questsBloc.js); the bulb of the second floor and the Asociație's ladder; the roof and Nea
// Zenovie's loft; the eight flats — open on a Sunday morning while the bloc is at the Liturgy, and a
// scandal if you are still in one when it comes back; a visit while somebody is at home; the guest of a
// bloc that sits at the village's table. The flats are in world/bloc.js, the people in data/npcsBloc.js,
// the words in data/dialoguesBloc.js.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import {
  FLATS, BLOC_YARD, BLOC_DOOR, flatOf, flatHome, blocSunday, blocDoorOpen, syncStair, syncBasement, syncFlatLoft,
  roofLoftGroup, ROOF_LOFT, blocW, ROOF_Y,
} from '../world/bloc.js';
import { addActivator, ownerName, resyncItems } from './interaction.js';
import { sbComing, becLei } from '../data/questsBloc.js';
import { meetingNow } from '../data/npcsBloc.js';

const F = () => G.flags;
const Q = () => G.quests;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hour = () => (G.clock ? G.clock.hours : 12);
const day = () => G.clock?.day ?? 1;
const now = () => (G.clock ? G.clock.abs() : 0);
const has = (id, n = 1) => !!G.inventory?.has(id, n);
const npc = (id) => G.npcById?.(id) || null;
const BACK = 0.2;                          // game hours between the voices on the stairs and the key in the lock
const MEET_R = 9;                          // the yard in front of the door, for the Tuesday meeting

// ---------------------------------------------------------------- what the eight flats say back
// the answers on the intercom: (n, who) → text; the door is buzzed open after each
const ANSWER = {
  1: () => '«Yes?» (You say who you are.) «Ah. You. Push the door, and wipe your feet: Thursday is the stairs.» BZZZT.',
  2: () => '«Who is it?» (You say who you are.) «…Noted.» BZZZT. (Somewhere upstairs, a pen.)',
  3: (w) => (w.id === 'saveta' ? '«Come up, come up, there are sarmale!» BZZZT.' : '«Saveta! The door! — No, wait, I have it.» BZZZT.'),
  4: () => '«Mănescu.» (A pause, as if he were checking a reading.) «Very well.» BZZZT.',
  5: (w) => (w.id === 'darius' ? '«¡Hola! — I mean: who is it?» (Andreea, behind him: «Darius, the button!») BZZZT.' : w.id === 'marius' ? '«Who? — Come up, come up.» BZZZT.' : '«Sí? — Yes?» BZZZT.'),
  6: () => '(Cooing, a great deal of it. Then:) «Shh — yes?» BZZZT.',
  7: () => '«Headquarters of the Liga Anti-Roșie.» (You say who you are.) «You are not a tomato. Come up.» BZZZT.',
  8: () => '«YO2-IR, go ahead.» (You say who you are.) «Roger. The door is open. Seventy-three.» BZZZT.',
};
// the first time in each flat on a Sunday morning, while its people are at the Liturgy
const SUNDAY = {
  1: 'Ap. 1, on a Sunday morning: the floor polished, the doilies straight, the register on the desk, squared to its edge. Doamna Rozalia is in church, in the second pew on the left, where she has sat since 1974. Even the clock ticks quietly.',
  2: 'Ap. 2: a bed made so tight a coin would bounce on it, thirty-six volumes on a shelf, a medal in a box. The Colonel is at the Liturgy, standing at the back by the door: from there he can see who comes in.',
  3: 'Ap. 3: the smell of sarmale, a television in its box under a doily, a young man in a photograph in front of a German car factory. The Pops are at church; Tanti Saveta has left the pot on the lowest flame, «for after».',
  4: 'Ap. 4: a drawing board, a T-square, manuals on a shelf in the order they were published. On the wall, the Combinat in a frame, as it was drawn in 1979. The engineer is at the Liturgy, at the end of a row, alone.',
  5: 'Ap. 5: a scooter in the hall, BIENVENIDOS on the doormat, a map of Valencia with a pin in it. The Stoicas are at church; you can hear Darius singing from here, louder than the choir.',
  6: 'Ap. 6: cooing. A box of letters under the window, a ring under the clock. Nea Zenovie is at the Liturgy; the pigeons are not, and they look at you as if they will tell him.',
  7: 'Ap. 7, the headquarters of the Liga Anti-Roșie: placards drying against the wall — «ROȘIILE AFARĂ!» — a megaphone on charge, the four hundred and twelfth draft on the table. Domnul Vânătoru is at church, praying, presumably, against tomatoes.',
  8: 'Ap. 8: the radio, still warm; a Morse key worn to silver; cassettes from the floor to the ceiling, and the relay of 1997 on the table, running the doorbell. Domnul Iosif is at the Liturgy, asleep, upright, as he has been every Sunday since 1993.',
};
// still in a flat when the bloc comes back from church
const CAUGHT = {
  1: 'Doamna Rozalia comes in, sees you, and does not shout: she writes your name in the register, under «Miscellaneous», and shows you the door. The bloc will know by Tuesday at five.',
  2: 'The Colonel comes in, looks at you, and checks his watch. «Entered without signing. Exited —» (he opens the door) «— now.» It is in the volume of 2026.',
  3: 'Tanti Saveta comes in and finds you in her kitchen, and — worse than shouting — asks whether you have eaten. Nea Ghiță shows you the door. The whole bloc knows by five.',
  4: 'The engineer comes in, finds you by his drawing board, and says «Out», in the voice of a man who has given that order once before in his life and been obeyed.',
  5: 'Andreea comes in with Darius, who shouts «¡LADRÓN!» with great delight. Marius holds the door open for you, like the door of a garage.',
  6: 'Nea Zenovie comes in, and the pigeons see you before he does: thirty of them, at the glass, all at once. He shows you the door without a word. A postman knows what a door is for.',
  7: 'Domnul Vânătoru comes in with the megaphone and uses it, at a distance of two metres: «INTRUDER IN THE HEADQUARTERS OF THE LIGA.» The whole bloc hears.',
  8: 'Domnul Iosif comes in, takes off his hat, and says very quietly: «QRT.» Off the air. He holds the door open until you are through it.',
};
// let in by whoever is at home (the first visit to each flat)
const WELCOME = {
  1: 'Doamna Rozalia opens, looks at your shoes, and lets you in. «Wipe your feet. Not there. There.»',
  2: 'The Colonel opens the door the width of a hand, looks at you for a long time, and then the width of a person. «Entered, visitor. Noted.»',
  3: 'The door opens on the smell of sarmale before it opens on the Pops. «Come in, come in, sit, eat!»',
  4: 'The engineer opens, and steps back exactly far enough. «Come in. Do not touch the board.»',
  5: 'Darius opens the door before you have finished ringing. «¡Mamá! ¡Visita!»',
  6: 'Nea Zenovie opens with a pigeon in his hand. «Come in, come in — mind the corn.»',
  7: 'Domnul Vânătoru opens and inspects you, top to bottom, for anything red. «Enter. The headquarters is open to sympathisers.»',
  8: 'Domnul Iosif opens with the headphones round his neck. «Come in. Quietly: Finland is on.»',
};

export class BlocSystem {
  constructor(cell) {
    G.bloc = this;
    this.cell = cell;
    this.t = 0;
    this.visit = null;          // in a flat: { cell, how: 'sunday' | 'guest' | 'host', host }
    this.warn = null;
    this.ringText = '';
    this.roofLoft = null;
    // the panel of the intercom, by the door (world/bloc.js builds it: buildBlocYard)
    const P = BLOC_YARD.panel, gy = G.terrain ? G.terrain.getHeight(P.x, P.z) : 0;
    this.panelPos = V(P.x, gy + 1.45, P.z);
    addActivator(cell, {
      pos: this.panelPos, radius: 0.4, priority: 0.3,
      verb: () => (F().interfonOk ? 'Sună la Interfon' : 'Examinează Interfonul'), sub: 'Interfonul Blocului A1 (1981)',
      onUse: () => this.panel(),
    });
    events.on('cell:enter', ({ cell: c }) => { try { this.onEnter(c); } catch (e) { console.warn(e); } });
    events.on('item:taken', (e) => {
      if (e.uid === 'bloc:releu1997') { F().relayOut = true; if (!F().iosifPaid) F().if_stolen = true; }
    });
    events.on('book:read', (e) => { if (e.book === 'avizierBloc') F().avizierRead = true; });
  }

  // ---------------------------------------------------------------- world items and containers of the bloc
  // (taken by somebody's hand in a dialogue: gone from where they lay, or from the drawer)
  takeWorldItem(uid) {
    G.removed[uid] = true;
    for (const c of G.cells.cells.values()) {
      if (!c.built) continue;
      for (const it of [...c.interactables]) if (it.kind === 'item' && it.uid === uid) { it.mesh?.parent?.remove(it.mesh); c.removeInteractable(it); }
    }
  }
  putBackWorldItem(uid) { delete G.removed[uid]; try { resyncItems(); } catch (e) { console.warn(e); } }
  putBackRegister() { this.putBackWorldItem('bloc:registru'); }
  takeFromContainer(id, item) {
    const cell = G.cells.get(id.split(':')[0]);
    if (!cell) return;
    cell.build();
    const box = cell.interactables.find((i) => i.kind === 'container' && i.uid === id);
    if (box) box.setItems(box.items().map(([k, n]) => [k, k === item ? n - 1 : n]));
  }

  // ---------------------------------------------------------------- the intercom
  panelText() {
    return 'An aluminium panel of 1981: eight buttons, eight names on strips of paper behind scratched plastic, and a grille. Beside it, in marker, «SUNAȚI TARE» — ring loudly — and under that, in a newer hand: «MERGE.» It works.';
  }
  panel() {
    const f = F();
    if (!f.interfonOk) {
      G.audio?.play('locked');
      G.ui?.notify('The intercom of 1981: eight buttons, eight names behind scratched plastic, a grille, and in marker beside it, «SUNAȚI TARE» — ring loudly. You press AP. 1. Nothing. You press it harder, as instructed. Nothing, harder.');
      if (!Q().state.interfon && f.introDone) setTimeout(() => Q().start('interfon'), 900);
      return;
    }
    const n = {
      id: 'interfon', name: 'Interfonul', title: 'Bloc A1, Scara A', dialogue: 'interfon', phone: true,
      def: { fallbackLine: '…' }, voice: 1, kind: 'man',
      pos: this.panelPos.clone(), model: { height: 0 }, st: {}, talking: false, say() {},
    };
    this.panelNpc = n;
    G.dialogue.start(n);
  }
  // ring a flat: who answers (and buzzes you in), who is out, who is asleep
  ring(k) {
    const f = FLATS[k - 1];
    if (!f) return;
    G.audio?.play('intercom');
    stat('intercomRings');
    const h = hour();
    const ppl = f.people.map((id) => npc(id)).filter((p) => p && !p.dead);
    const home = ppl.filter((p) => p.cell?.id === 'bloc_ap' + f.n);
    const up = home.filter((p) => !p.hidden);
    let text;
    let open = false;
    const col = npc('parvu');
    if (f.n === 2 && col && !col.hidden && col.cell?.exterior) {
      text = '«Ap. 2 is not at home,» says the Colonel, from his chair beside you, without looking up. «Ap. 2 is here.» (He writes something down.)';
    } else if (up.length) {
      const w = up.find((p) => p.id === 'darius') && h < 20 ? up.find((p) => p.id === 'darius') : up[0];
      const bad = (G.rep[w.id] || 0) <= -15 || (G.rep[f.owner] || 0) <= -15;
      if (bad) text = `(A click. A breath. ${w.name} knows your voice by now.) …(Click.)`;
      else if (f.n === 3 && h >= 17 && h < 18 && up.every((p) => p.id === 'saveta')) text = '«…Victor!» — the television, loud — and Tanti Saveta over it: «Not now! It is five o\'clock!» (Click.)';
      else { text = ANSWER[f.n](w); open = true; if (this.panelNpc) { this.panelNpc.voice = w.def.voice ?? 1; this.panelNpc.kind = w.def.kind; } }
    } else if (home.length) {
      const w = home[0];
      const hm = `${String(Math.floor(h)).padStart(2, '0')}:${String(Math.floor((h % 1) * 60)).padStart(2, '0')}`;
      text = f.n === 2 ? `«Who is it?» (You say who you are.) «${hm}. Noted.» (He does not open. After nine, he never opens.)`
        : f.n === 8 ? '(A long ring, upstairs. Then the radio, not Domnul Iosif: «…CQ, CQ…» He is asleep at the set.)'
          : `(A long ring, upstairs. Then, very far away, ${w.name}, from under a quilt: «…Whoever it is, it can wait until the morning.» Click.)`;
    } else {
      const by = ppl.find((p) => p.cell?.exterior && !p.hidden && Math.hypot(p.pos.x - BLOC_DOOR.x, p.pos.z - BLOC_DOOR.z) < 12);
      text = by ? `(It rings in an empty flat, somewhere above you. Behind you, from the yard, ${by.name}: «I am down here. What do you want with my flat?»)` : '(It rings in an empty flat, faintly, somewhere above you. Nobody.)';
    }
    if (open) {
      F().blocBuzzUntil = now() + 0.1;
      setTimeout(() => G.audio?.play('buzz'), 650);
      F().blocRang = (F().blocRang || 0) + 1;
    }
    this.ringText = text;
  }
  enterStair() { if (blocDoorOpen()) G.cells.enter('bloc', 'door'); }

  // ---------------------------------------------------------------- the stairwell: mailboxes, the avizier, the bulb, the ladder, the roof
  mailboxes() { G.ui.openBook('cutiiPostale'); }
  readAvizier() { F().avizierRead = true; }
  bulbVerb() {
    const f = F();
    if (f.bec2Lit) return 'Examinează Becul (Merge)';
    if (f.bec2Taken) return 'Examinează Fasungul';
    return f.blocLadder === 'f2' ? 'Urcă pe Scară, la Bec' : 'Examinează Becul';
  }
  bulbUse() {
    const f = F();
    if (f.bec2Lit) { G.ui?.notify('Forty watts on the second floor of Bloc A1, paid for by ' + (f.bec2Gift ? 'eight flats, a thousand lei at a time' : 'somebody who asked the bloc first') + '. It is not much light. It is enough to see the fourteen steps.'); return; }
    if (f.bec2Taken) { G.ui?.notify('An empty socket on a wire, where the bulb of 2011 used to be dead. Now it is not even that. The Colonel has noted it: «furat».'); return; }
    if (f.blocLadder !== 'f2') {
      if (G.fac?.side() === 'bon' && !Q().state.becul && f.introDone) {
        Q().start('becul');
        G.ui?.notify('The bulb of the second floor: dead since 2011, out of reach on its wire. The receipt in your pocket says «BEC (ET. 2) x1». A bulb paid for by one is that one\'s bulb. Andreea, on the bench outside, will know what the bloc thinks.');
        return;
      }
      G.ui?.notify('The bulb of the second floor, dead since the fourteenth of November 2011, out of reach on its wire over the landing. You would need a ladder. The Asociație has one, in the basement, behind a padlock, behind Doamna Rozalia.');
      return;
    }
    const n = {
      id: 'becEt2', name: 'Becul de la Etajul 2', title: 'Bloc A1, Scara A', dialogue: 'becEt2', phone: false,
      def: { fallbackLine: '…' }, voice: 1, kind: 'man', pos: V(0.15, 2 * 2.8 + 2.05, 3.3), model: { height: 0 }, st: {}, talking: false, say() {},
    };
    G.dialogue.start(n);
  }
  canChangeBulb() {
    const f = F();
    if (!has('becNou') || f.blocLadder !== 'f2' || f.bec2Lit || f.bec2Taken) return false;
    if (Q().isActive('becul')) return Q().stage('becul') >= 30 && becLei() >= 8;
    return Q().isActive('sedintaBloc');
  }
  ladderHome() {
    const f = F();
    f.blocLadder = null;
    if (has('cheiaSubsol')) { G.inventory.remove('cheiaSubsol', 1); this.putBackWorldItem('bloc:cheiaSubsol'); }
    this.sync();
  }
  changeBulb() {
    if (!this.canChangeBulb()) return;
    const f = F();
    G.inventory.remove('becNou', 1);
    f.bec2Lit = true;
    G.audio?.play('uiClick');
    this.ladderHome();
    G.achieve?.('bec2');
    if (Q().isActive('becul')) {
      G.ui?.notify('The bulb of 2011 comes out with a squeak, after fifteen years; the new one goes in. Forty watts. The second floor of Bloc A1 is a second floor again. You take the ladder back down to the basement and the key back to Ap. 1, and the bloc\'s gift is in your pocket: a dead bulb, paid for by eight flats.');
      setTimeout(() => G.roads?.finish('becul', 'A'), 1400);
    } else {
      G.ui?.notify('The bulb of 2011 comes out with a squeak, after fifteen years; the new one goes in. Forty watts: the second floor of Bloc A1 is a second floor again. Darius, who has been watching from the landing below, asks for the old bulb, and gets it. You take the ladder back to the basement and the key back to Ap. 1.');
    }
  }
  takeBulb() {
    const f = F();
    if (!Q().isActive('becul') || f.bec2Lit || f.bec2Taken) return;
    f.bec2Taken = true;
    G.audio?.play('pickup');
    this.ladderHome();
    G.ui?.notify('Three turns, and the bulb of 2011 is in your pocket. The second floor is darker than it was, which nobody would have thought possible. You put the ladder back in the basement and the key back on Doamna Rozalia\'s board. The Colonel will note it, daily.');
    setTimeout(() => G.roads?.finish('becul', 'B'), 1400);
  }
  ladderVerb() { return F().blocLadder ? 'Locul Scării (e la etajul 2)' : 'Ia Scara Asociației'; }
  ladderUse() {
    const f = F();
    if (f.blocLadder) { G.ui?.notify('A clean rectangle on the dusty wall, where the Asociație\'s ladder stands when it is at home. It is on the second floor.'); return; }
    f.blocLadder = 'f2';
    G.clock?.advance(0.1);
    G.audio?.play('scrape');
    this.sync();
    G.ui?.notify('You carry the Asociație\'s ladder up out of the basement and up two floors — it catches on every turn of the stairs, and on the rung Domnul Vânătoru bent in 1999 — and set it up under the dead bulb of the second floor.');
  }
  hatchOpen() {
    const f = F();
    return has('cheiaTerasei') || !!f.blocAdmin || (!!f.porumbeiTerasa && hour() >= 6 && hour() < 21);
  }
  roofHatch() {
    if (!this.hatchOpen()) {
      G.audio?.play('locked');
      G.ui?.notify(F().porumbeiTerasa ? 'The hatch is bolted from above: Nea Zenovie has shut his pigeons in for the night, and himself out.' : 'A hatch in the ceiling, and on it a padlock: «TERASA — CHEIA LA ADMINISTRATOR.» Through the gap round its edge: the sky, and pigeons.');
      return;
    }
    G.audio?.play('creak');
    G.cells.enter('exterior', G.blocRoofSpawn);
  }
  balconyView(f) {
    void f;
    G.ui?.notify('The Stoicas\' balcony, through the glass of its door: the washing, a geranium, a deckchair from Valencia. Below, the square, the statue, the Primărie; across the valley, the Combinat, standing, not working. The door is shut: Darius is not allowed out there alone, and neither, it seems, are you.');
  }

  // ---------------------------------------------------------------- the evenings: the intercom, the meetings
  async intercomScene() {
    if (!(Q().isActive('interfon') && Q().stage('interfon') === 40) || !G.roads) return;
    const f = F();
    const paid = f.iosifPaid === 'assoc' ? 'The forty thousand of 1997 came out of Doamna Rozalia\'s envelope, countersigned in triplicate, and the Colonel has logged it'
      : f.iosifPaid === 'you' ? 'The forty thousand of 1997 were paid out of your own pocket, and the Colonel has logged who paid them'
        : f.iosifPaid === 'plm' ? 'The forty thousand of 1997 were paid by the family, in an envelope, and nobody has logged by whom'
          : 'The relay was taken off Domnul Iosif\'s table on a Sunday morning, and has not been paid for';
    const iosif = f.iosifPaid ? 'Domnul Iosif comes down in his slippers, looks at the panel, says nothing; then he says «Seventy-three», which on the radio means best regards.' : 'Domnul Iosif does not come down. Up on the third floor, behind his door, he listens to his relay ring the bloc, and does not answer it.';
    await G.roads.scene({
      title: 'SUNAȚI TARE', sub: 'BLOC A1, SCARA A · FROM TEN TO TWELVE', hours: 1.5, sound: 'buzz',
      paras: [
        `Costel comes at a quarter past ten, on foot, with a coil of wire over his shoulder and the cigarette still behind his ear. He opens the panel by the door with a spoon, looks inside for a long time, and says «1981», the way you greet an old enemy. ${paid}.`,
        'He follows the wires of 1981 up the stairwell with his hand flat on the oil paint, floor by floor, and finds the two that go where they should not; one of them, it turns out, has been ringing the second floor\'s fuse since 2011. The Colonel, from his chair, logs every wire.',
        'At twenty to twelve he puts the relay of 1997 back into its place — the four screw holes are still there, waiting — closes the panel, and presses AP. 2. Behind the Colonel\'s own empty door, the intercom rings for the first time since the eighth of March 1997. The Colonel gets up, goes in, picks it up and says «Who is it?» Costel says «A test.» The Colonel writes it down.',
        `By noon the whole bloc has rung the whole bloc. Darius rings everybody twice. ${iosif} Doamna Rozalia minutes it, in blue: «Point 1: the intercom — resolved.»`,
      ],
      after: () => { F().interfonOk = true; Q().complete('interfon'); },
    });
  }

  // kind: 'pnm' (the honest road's meeting: a quorum, or all eight), 'plm' (the family's: the Mayor's envelope, or
  // a new administrator), 'plain' (every other Tuesday: the agenda of 1997, two signatures, adjourned)
  async meetingScene(kind = 'plain') {
    if (!G.roads || G.roads.inScene) return;
    const f = F(), d = day();
    if (kind === 'pnm') { if (!Q().isActive('sedintaBloc') || f.sbTried === d) return; f.sbTried = d; }
    if (kind === 'plm') { if (!(Q().isActive('votulBlocului') && Q().stage('votulBlocului') === 50) || f.vbTried === d) return; f.vbTried = d; }
    f.sedintaDay = d;
    const done = (o) => () => {
      f.sedintaSeen = true;
      f.sedinte = (f.sedinte || 0) + 1;
      G.achieve?.('sedinta');
      if (o) G.roads.finish(kind === 'pnm' ? 'sedintaBloc' : 'votulBlocului', o);
    };
    const if1 = f.interfonOk ? 'Point one: the intercom. «Resolved,» says Doamna Rozalia, and rings it, to show.' : 'Point one: the intercom. «To be discussed at the next meeting,» says Doamna Rozalia, as she has said every Tuesday since 1997.';
    if (kind === 'pnm') {
      const n = sbComing(), all = n >= 8;
      const came = [['sb_ap3', 'the Pops (Tanti Saveta looking at her watch)'], ['sb_ap4', 'the engineer'], ['sb_ap5', 'the Stoicas'], ['sb_ap6', 'Nea Zenovie, with a pigeon in his jacket'], ['sb_ap7', 'Domnul Vânătoru'], ['sb_ap8', 'Domnul Iosif, with a cassette']].filter(([k]) => f[k]).map(([, t]) => t);
      await G.roads.scene({
        title: all ? 'ȘEDINȚA' : 'CVORUM', sub: 'BLOC A1, SCARA A · TUESDAY, 17:00 – 17:15', hours: 0.3, sound: 'stamp',
        paras: all ? [
          'At five to five Doamna Rozalia carries the register out of Ap. 1, and behind her, for the first time since 1997, there are not enough chairs. The Colonel brings his own. Nea Ghiță brings the backgammon board and is told to take it back.',
          'They stand in an arc in front of the door: the engineer at one end, Domnul Vânătoru at the other, and between them the Pops, the Stoicas, Nea Zenovie with a pigeon in his jacket, and Domnul Iosif with a cassette in his hand. Nobody looks at anybody, and then everybody does.',
          `${if1} Point two: miscellaneous — the pigeons, the bulb, the water, 1988. The Colonel minutes all of it, to the minute, and does not abstain once.`,
          'Point three, added by hand: a delegate to the Village Table. Seven hands go up for Doamna Rozalia; she does not put up hers, because one does not vote for oneself, and the Colonel notes «unanimously, minus the candidate». At seventeen fifteen the meeting closes. At seventeen thirty Domnul Iosif brings Tanti Saveta the tape.',
        ] : [
          `At five to five Doamna Rozalia carries the register out of Ap. 1 and counts: ${n} flats. «Quorum,» says the Colonel, and writes it down, and underlines it, and the underline goes through the page.`,
          `Present: Doamna Rozalia, the Colonel, ${came.join(', ')}. The other flats look down from their windows, which, the Colonel notes, is not attendance.`,
          `${if1} Point two: miscellaneous. The bloc votes, with a quorum, that every flat will see to its own — its intercom, its bulb, its pigeons, its water — and that Doamna Rozalia will go to the Village Table «with a limited mandate», which she writes in blue.`,
        ],
        after: done(all ? 'A' : 'B'),
      });
      return;
    }
    if (kind === 'plm') {
      const keep = !!f.vbKeep;
      const env = f.iosifPaid === 'assoc' ? 'the envelope of 1997, empty now' : 'the envelope of 1997, with the forty thousand still in it';
      await G.roads.scene({
        title: keep ? 'ADMINISTRATORUL' : 'PLICUL', sub: 'BLOC A1, SCARA A · TUESDAY, 17:00 – 17:15', hours: 0.3, sound: 'stamp',
        paras: keep ? [
          'At five Doamna Rozalia reads the agenda, and then a point that is not on it: «Point three: the administrator.» She does not look at you. The Colonel uncaps his pen.',
          'The four flats in red vote for whoever holds the register, because whoever holds the register holds their debts; the nine on paper vote with the register, as they always have. Domnul Vânătoru votes against, on principle. The engineer abstains: «There is no specification.»',
          `Doamna Rozalia hands over the keys — the stairwell, the roof, the basement — one at a time, each with its tag, and ${env}. «Tuesdays at five,» she says. «Attendance compulsory.» Then she sits down on the bench, takes out a pencil, and minutes it anyway.`,
        ] : [
          'At five to five a black car stops in the yard of Bloc A1, and the Mayor gets out of it, alone, without his cousins, with a briefcase. He has never been to a meeting he did not call. He shakes the Colonel\'s hand; the Colonel logs it.',
          'Doamna Rozalia reads the agenda. The Mayor reads the register — Doamna Rodica has put a red ribbon in it — and calls the debts by name: the Pops, the Stoicas, Nea Zenovie, and the Asociație\'s to Domnul Iosif. An envelope for each, counted out on the bloc\'s table, next to the backgammon. «The Primărie pays,» he says. «The Primărie remembers.»',
          'Domnul Vânătoru, at his end of the arc, says «Pătlăgea» once, clearly, and goes upstairs. The engineer asks whether the stairwell will be painted. «To the shoulder,» says the Mayor. «Green.» The engineer sighs, and nods. The Mayor gives Doamna Rozalia her register back, with the ribbon still in it.',
          'In November Bloc A1 votes for the family to a man: the ten who live there, and the nine on paper. Doamna Rozalia minutes the meeting in pencil, which can be rubbed out.',
        ],
        after: () => {
          if (keep) { this.takeWorldItem('bloc:cheiaTerasei'); this.takeWorldItem('bloc:cheiaSubsol'); }
          else this.putBackRegister();
          done(keep ? 'B' : 'A')();
        },
      });
      return;
    }
    // the plain Tuesday
    const eight = !!(f.blocTable || f.blocAdmin);
    await G.roads.scene({
      title: 'ȘEDINȚA DE MARȚI', sub: 'BLOC A1, SCARA A · TUESDAY, 17:00 – 17:15', hours: 0.25, sound: 'page',
      paras: eight ? [
        'Five o\'clock, in front of the door: eight chairs, eight flats, and Darius under the bench. Doamna Rozalia reads the agenda — point one, the intercom; point two, miscellaneous — and miscellaneous takes the full fifteen minutes, as it should.',
        `${if1} The Colonel minutes it, and asks you to sign as «visitor», and you do. Attendance compulsory.`,
      ] : [
        'Five o\'clock, in front of the door. Doamna Rozalia stands with the register, the Colonel sits with his. She reads the agenda of 1997 aloud — point one, the intercom; point two, miscellaneous — to the Colonel, the door, and you.',
        '«Present: R. Croitoru, T. Pârvu, and one visitor. No quorum. Adjourned.» The Colonel signs. Doamna Rozalia signs. You are asked to sign as «visitor», and you do: attendance compulsory. Upstairs, at a quarter past, the serial begins.',
      ],
      after: done(null),
    });
  }

  // ---------------------------------------------------------------- coming in
  onEnter(c) {
    if (!c) return;
    const f = F();
    if (c.id === 'bloc') {
      if (!f.blocStairSeen) {
        f.blocStairSeen = true;
        setTimeout(() => G.ui?.notify('Bloc A1, Scara A: terrazzo steps, green oil paint up to the shoulder, a smell of floor polish and fried onion, and on every landing a doormat with an opinion. Somewhere above, a radio says «CQ».'), 700);
      }
      this.sync();
      return;
    }
    if (c.id === 'bloc_subsol') {
      if (!f.blocCellarSeen) { f.blocCellarSeen = true; setTimeout(() => G.ui?.notify('The basement of Bloc A1: eight storerooms of slats with eight padlocks, the pipes of a heating that stopped in 1997 «temporarily», and the smell of every potato the bloc has ever kept.'), 700); }
      this.sync();
      return;
    }
    const fl = flatOf(c.id);
    if (!fl) return;
    this.warn = null;
    const sunday = blocSunday();
    this.visit = { cell: c.id, how: sunday ? 'sunday' : f['guest_' + fl.owner] ? 'guest' : 'host', host: null, n: fl.n };
    syncFlatLoft(c.id === 'bloc_ap6' ? c : null);
    if (sunday) {
      const seen = f.blocSunSeen || (f.blocSunSeen = {});
      const first = !seen[fl.n];
      if (first) { seen[fl.n] = true; G.stats.sundayHouses = (G.stats.sundayHouses || 0) + 1; }
      if (!f.sundayHouse) { f.sundayHouse = true; G.achieve?.('sundayGuest'); }
      if (first) setTimeout(() => G.ui?.notify(SUNDAY[fl.n]), 800);
      if (FLATS.every((x) => seen[x.n])) G.achieve?.('scaraA');
      return;
    }
    const host = flatHome(fl);
    this.visit.host = host?.id || null;
    const v = f.blocVisit || (f.blocVisit = {});
    if (!v[fl.n]) { v[fl.n] = true; if (host) setTimeout(() => G.ui?.notify(WELCOME[fl.n]), 600); }
  }

  // ---------------------------------------------------------------- every half second
  sync() {
    const f = F();
    try {
      const st = G.cells.get('bloc'); if (st?.built) syncStair(st);
      const bs = G.cells.get('bloc_subsol'); if (bs?.built) syncBasement(bs);
      const a6 = G.cells.get('bloc_ap6'); if (a6?.built) syncFlatLoft(a6);
    } catch (e) { console.warn(e); }
    // the loft on the roof, once the pigeons have moved up there (and the collider round it; a save from
    // before they moved, loaded afterwards, takes it down again)
    if (f.porumbeiTerasa && !this.roofLoft && this.cell) {
      this.roofLoft = roofLoftGroup();
      this.cell.group.add(this.roofLoft);
      const [x, z] = blocW(ROOF_LOFT.lx, ROOF_LOFT.lz), y = ROOF_Y();
      this.roofLoftCol = this.cell.col.addBox(x - 0.62, y, z - 1.55, x + 0.62, y + 2.0, z + 1.55);
    }
    if (this.roofLoft) {
      this.roofLoft.visible = !!f.porumbeiTerasa;
      if (this.roofLoftCol) this.roofLoftCol.on = !!f.porumbeiTerasa;
    }
  }
  // in a flat: the Sunday morning that ends, the visit that ends
  flatWatch() {
    const c = G.cells.current;
    const fl = c && flatOf(c.id);
    if (!fl) { this.visit = null; this.warn = null; return; }
    if (G.mode !== 'play' || G.ui.top()) return;
    const f = F();
    const v = this.visit || (this.visit = { cell: c.id, how: blocSunday() ? 'sunday' : f['guest_' + fl.owner] ? 'guest' : 'host', host: null, n: fl.n });
    const out = (msg, kind) => { this.visit = null; this.warn = null; if (msg) G.ui?.notify(msg, kind); G.cells.enter('bloc', 'ap' + fl.n); };
    if (v.how === 'sunday') {
      if (blocSunday()) { this.warn = null; return; }
      if (f['guest_' + fl.owner]) { v.how = 'guest'; return; }
      if (this.warn == null) {
        this.warn = now();
        G.audio?.play('doorClose');
        G.ui?.notify(`Downstairs, the door of the stairwell, and four floors of voices: Bloc A1, back from the Liturgy. ${ownerName(fl.owner)} will be at this door in a minute. Time to go.`, 'bad');
        return;
      }
      if (now() - this.warn < BACK) return;
      G.rep[fl.owner] = (G.rep[fl.owner] || 0) - 10;
      for (const pid of fl.people) G.rep[pid] = (G.rep[pid] || 0) - 5;
      G.stats.sundayCaught = (G.stats.sundayCaught || 0) + 1;
      events.emit('crime', { owner: fl.owner, what: 'house', witness: fl.people[0] });
      out(CAUGHT[fl.n] + ' The whole bloc will know by Tuesday at five.', 'bad');
      return;
    }
    const h = hour();
    if (v.how === 'guest') {
      if (h >= 22 || h < 7) out(`It is late. ${ownerName(fl.owner)} ${fl.people.length > 1 ? 'yawn' : 'yawns'}, pointedly, and you are seen to the door. «Come again. In the daytime.»`);
      return;
    }
    // a visit: while somebody of the flat is at home and up (flatHome: eight to nine)
    const host = flatHome(fl);
    if (host) { v.host = host.id; return; }
    const who = v.host ? npc(v.host)?.name : ownerName(fl.owner);
    out(h >= 21 || h < 8 ? `It is nine o'clock. ${who || 'Your host'} looks at the clock, and then at you, and sees you to the door. «Come again.»` : `${who || 'Your host'} has to go out, and sees you to the door. «Come again.»`);
  }
  // the Tuesday at five: the plain meeting, when no quest has the evening
  tuesday() {
    if (!meetingNow() || G.mode !== 'play' || G.ui.top() || G.roads?.inScene || G.roads?.busy) return;
    const f = F(), d = day();
    if (f.sedintaDay === d || !G.cells.current?.exterior) return;
    const P = G.player.pos;
    if (Math.hypot(P.x - (BLOC_DOOR.x - 1.4), P.z - BLOC_DOOR.z) > MEET_R || P.y > ROOF_Y() - 2) return;
    const roz = npc('rozalia');
    if (!roz || roz.dead || roz.hidden || !roz.cell?.exterior) return;
    if (Q().isActive('sedintaBloc') && sbComing() >= 5 && f.sbTried !== d) return;
    if (Q().isActive('votulBlocului') && Q().stage('votulBlocului') === 50 && f.vbTried !== d) return;
    this.meetingScene('plain');
  }
  // the roof, the first time
  roofWatch() {
    const f = F();
    if (f.blocRoofSeen || !G.cells.current?.exterior) return;
    const P = G.player.pos;
    if (P.y < ROOF_Y() - 0.6 || Math.hypot(P.x - 32, P.z - 12) > 11) return;
    f.blocRoofSeen = true;
    G.ui?.notify('The roof of Bloc A1: tar, puddles, a hatch, the antenna of YO2-IR, and the whole valley — the square, the church, the Combinat, the road to Sus. The two towers of the Zacuscari, across the square, are not one centimetre taller than you. It is in their permit.');
  }

  update(dt) {
    if (G.mode === 'title' || G.mode === 'loading') return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    try {
      this.sync();
      this.flatWatch();
      this.tuesday();
      this.roofWatch();
    } catch (e) { console.warn(e); }
  }
}
