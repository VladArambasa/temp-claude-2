// THE RECEIPT OF PROPHECY, AT WORK. The receipt is in data/bon.js, its quests in data/questsBon.js;
// here is what makes it go:
//   · it begins the first time you walk into the inn (or when the Mayor has told you «after the
//     Boiling and the elections»): Nea Bebe's till prints by itself;
//   · the parts are paid at the till (or to Nea Bebe), one at a time, and each paid part prints the
//     next; what a part is worth depends on your road (data/bon.js, partReward);
//   · part VII brings on its nights (systems/night.js: G.night.request), and whatever is still
//     owed after a night comes back the next;
//   · the eighth part, once every line of it is done, prints the TOTAL by itself — and that is the
//     only way out of Borcanu: the honest ending waits for it, the black car waits for it, and the
//     hatch marked NU opens with the key that is under the till (the third road);
//   · the prophecy's own errands: the bus that comes on time (bus.js tells us when it arrives),
//     the Twelve Metres paved (the Ceaunari, at seven in the morning), the onion that weeps;
//   · and the nights the story decides by itself: the Clinica Roz sent for the man who beat
//     Mădălina Iuga, the freshly registered dead, the drunkards of the night of the Boiling,
//     Turbo celebrating the sale of his grandfather's crow, the dogs of the Combinat.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { BON_STAGE, BON_SECTIONS, bonSec, bonTotal, sectionDone, sectionOf, linesLeft, partReward, nightsOwed, side, lineOk, finalPart } from '../data/bon.js';
import { buildPropGroup } from '../world/propgroup.js';
import * as P from '../world/props.js';
import { addActivator } from './interaction.js';

const F = () => G.flags;
const Q = () => G.quests;
const ROMAN = ['', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII'];
const TWELVE = { x: 9.5, z: -96 };                 // Domnul Sandu's twelve metres (world/layout.js: 'sandu')
const hhmm = (h) => { h = ((h % 24) + 24) % 24; const H = Math.floor(h), M = Math.floor((h - H) * 60 + 1e-6); return `${String(H).padStart(2, '0')}:${String(M).padStart(2, '0')}`; };
const bebeSay = (t, dur = 6) => { const b = G.npcById?.('bebe'); if (b && b.cell === G.cells.current) b.say(t, { force: true, dur }); };

export class BonSystem {
  constructor(cell) {
    this.cell = cell;
    this.t = 0;
    this.paved = null;
    G.bon = this;
    events.on('cell:enter', ({ cell: c, prev }) => {
      if (c?.id === 'tavern') this.atInn();
      // «wait an hour, here, in the inn» (Nea Bebe's price for the empty jar): out of the door before
      // the hour is out, and the patience starts again
      const f = F(), inn = (x) => !!x && (x.id === 'tavern' || x.id.startsWith('tavern_'));     // (its cellar is the inn too)
      if (inn(prev) && !inn(c) && f.bonWaitFrom != null && !f.bonJarGiven && G.clock.abs() - f.bonWaitFrom < 0.95) {
        f.bonWaitFrom = null;
        G.ui.notify('Out of the inn before the hour was out. NUMERAR: RĂBDARE, the receipt says, and patience is paid in one piece: ask Nea Bebe again, and wait the whole hour, inside.');
      }
    });
    events.on('quest:stage', (e) => {
      if (e.id === 'acasa' && e.stage >= 30) setTimeout(() => this.begin(true), 4000);
      if (e.id === 'bon' && e.stage === 90 && side() === 'bon') setTimeout(() => this.prophecyErrands(), 1500);
    });
    events.on('quest:done', (e) => this.onQuestDone(e.id));
    events.on('item:used', (e) => { if (e.id === 'mushroomRed' && !F().ateRedMushroom) F().ateRedMushroom = true; });
    events.on('secret', (e) => { if (e.id === 'cellarBelow') G.achieve?.('cellar'); });
    events.on('achievement', (e) => { if (e.id === 'crow') this.night('turbo', 'crow'); });
    events.on('bus:arrive', (e) => this.busArrive(e));
    events.on('night:end', (e) => this.nightEnd(e));
    // the table on the hill (Masa de pe Deal, world/village.js): sit, and look at the whole valley
    const T = G.world?.titleTable;
    if (T) {
      addActivator(cell, {
        pos: new THREE.Vector3(T.x, T.y + 0.8, T.z), radius: 1.4, verb: 'Stai la Masă', sub: 'Masa de pe Deal',
        onUse: () => this.sit(),
      });
    }
  }

  // ---------------------------------------------------------------- the beginning
  // the Mayor's «after the Boiling and the elections»: word comes from the inn
  begin(word) {
    if (Q().state.bon || !F().introDone) return;
    Q().start('bon');
    if (word) G.ui.notify('Word comes from the Hanul Borcanul de Aur: the old till on Nea Bebe\'s bar has printed something by itself, and Nea Bebe says it has your name on it. Or rather: «the one from the city, late».');
  }
  // the first time in the inn: the till prints, by itself
  atInn() {
    if (!F().introDone) return;
    if (!Q().state.bon) {
      setTimeout(() => {
        if (Q().state.bon) return;
        G.audio?.play('till');
        Q().start('bon');
        G.ui.notify('The old till on the bar rattles, thinks, and prints something, by itself. Nobody touched it. Nea Bebe tears the paper off, reads it, and looks at you for a long time.');
        bebeSay('…Well. Thirty-five years it has been quiet. Come here, you. This has your name on it. More or less.');
      }, 1200);
    }
  }

  // ---------------------------------------------------------------- paying, at the till
  canPay() {
    if (!Q().isActive('bon')) return false;
    if (Q().stage('bon') === 30) return G.inventory.has('bonCasa2') && G.inventory.has('cosmicReceipt');
    const n = bonSec();
    return n >= 1 && n <= 7 && sectionDone(n);
  }
  pay() {
    if (!this.canPay()) return false;
    const inv = G.inventory;
    G.audio?.play('till');
    // both halves, stapled: the till prints the first part
    if (Q().stage('bon') === 30) {
      for (const id of ['bonCasa2', 'cosmicReceipt']) { const k = inv.count(id); if (k) inv.remove(id, k); }
      inv.add('bonProfetie', 1, { silent: true });
      F().gotReceipt = true;
      F().bonSec = 1;
      Q().setStage('bon', BON_STAGE[1]);
      this.printed(1);
      return true;
    }
    const n = bonSec();
    const r = partReward();
    this.reward(r);
    F().bonPaid = n;
    F().bonSec = n + 1;
    G.ui.questBanner('BON ACHITAT', `SECȚIA ${ROMAN[n]} · ${sectionOf(n).ro}`, r.lines);
    stat('bonParts');
    // the night: what it brings, it brings now
    if (n + 1 === 7) nightsOwed().forEach((k) => this.night(k, 'bon'));
    if (n + 1 === 8) Q().setStage('bon', side() ? 90 : 80);
    else Q().setStage('bon', BON_STAGE[n + 1]);
    setTimeout(() => this.printed(n + 1), 2200);
    setTimeout(() => G.game?.autoSave?.('bon'), 3000);
    return true;
  }
  reward(r) {
    if (r.money) G.inventory.addMoney(r.money, { silent: true });
    for (const [it, k] of r.items || []) G.inventory.add(it, k, { silent: true });
    if (r.corruption) G.fac?.addCorruption(r.corruption, { silent: true });
    if (r.votes) F().bonVotes = (F().bonVotes || 0) + r.votes;
    if (r.factions) for (const f of G.fac?.list || []) G.fac.add(f.id, r.factions, { silent: true });
  }
  // a new part, fresh off the till
  printed(n) {
    if (n === 8 && !side()) {
      G.ui.notify('The till prints «SECȚIA VIII» — and stops, with the paper half out, as if it were waiting for somebody to make up their mind. The last part depends on who is paying: the PNM, the old woman on the plateau, or the receipt itself.');
      return;
    }
    const S = sectionOf(n);
    if (!S) return;
    const left = linesLeft(n).length;
    G.ui.notify(`The till prints part ${ROMAN[n]} of the receipt: <b>${S.ro}</b> — ${S.lines.length} lines${left < S.lines.length ? `, ${S.lines.length - left} of them paid already` : ''}. (Read the receipt; the journal has every line.)`, 'skill');
    const words = {
      1: 'Borcanu de Jos. The village first. It always starts with the village. Do everything on it; then come back and pay.',
      2: 'Round the village. The cemetery, the school, the bank… It knows the bank. Everybody knows the bank.',
      3: 'The south. The road, the river, the fields. And my cousin\'s bicycle, probably.',
      4: 'The forest. Take a stick. Take two.',
      5: 'The west: the monastery, the cave, Borcanu de Sus. Take a jumper. And a stick.',
      6: 'The country: the towers, the Ceaunari, the Combinat. (He crosses himself at «Combinat».)',
      7: 'The night. (He reads it twice.) The receipt has ordered your nights for you. I would stay out late, if I were you. I would not, if I were me.',
      8: side() === 'pnm' ? 'The village\'s bill. The Boiling and the election. (He sighs.) The Captain\'s, I mean yours.' : side() === 'plm' ? 'The family\'s account. (He does not look at you.) It prints what it prints.' : 'The prophecy. The top of the receipt, the hermit\'s lines: they are the last part. Of course they are.',
    }[n];
    if (words) bebeSay(words, 7);
  }

  // ---------------------------------------------------------------- the TOTAL
  // the eighth part all done: the till prints the TOTAL by itself, wherever you are
  total() {
    if (bonTotal() || !Q().isActive('bon') || bonSec() !== 8 || !sectionDone(8)) return;
    F().bonTotal = true;
    Q().complete('bon');
    G.audio?.play('till');
    const T = finalPart().total || [];
    G.ui.notify(`At the inn, on its own, Nea Bebe's till prints the last of the receipt: <b>${T.join(' · ')}</b>.`, 'skill');
    const s = side();
    if (s === 'pnm') {
      if (F().electionWon) setTimeout(() => G.story?.honestEnding(), 4200);
    } else if (s === 'plm') {
      if (Q().isActive('trimis')) setTimeout(() => G.ui.notify('The Mayor\'s black car is at the door of the Primărie, with the engine running and the driver asleep. Envelope, jar, Prefect.'), 3500);
    } else if (s === 'bon') {
      setTimeout(() => G.ui.notify('TOTAL: ÎNTUNERIC. Darkness. Nea Bebe will know what that means: it is his cellar.'), 3500);
    }
  }

  // ---------------------------------------------------------------- the till on the bar (world/interiors.js)
  tillVerb() {
    if (!Q().state.bon) return 'Casa de Marcat Nr. 2';
    if (this.canPay()) return Q().stage('bon') === 30 ? 'Bate Bonul' : 'Plătește Secția';
    if (G.inventory.has('bonProfetie')) return 'Citește Bonul';
    return 'Casa de Marcat Nr. 2';
  }
  tillSub() {
    if (!Q().state.bon) return 'Magazinul Universal «Viitorul», 1983';
    const st = Q().stage('bon'), n = bonSec();
    if (st === 30) return 'Both halves of the receipt';
    if (bonTotal()) return 'Paid in full';
    if (n >= 1) {
      if (n === 8 && !side()) return 'Part VIII: waiting for a road';
      const left = linesLeft(n).length;
      return left ? `Part ${ROMAN[n]}: ${left} line${left === 1 ? '' : 's'} still owed` : `Part ${ROMAN[n]}: all done — pay it`;
    }
    return 'It printed something, by itself';
  }
  tillUse() {
    if (this.canPay()) {
      const n = bonSec();
      this.pay();
      if (n >= 1) bebeSay(['(He punches the keys without looking at them.) Paid. Ka-ching. It likes you.', 'Paid. (He tears off the next part and hands it to you.) It keeps going. It always keeps going.', 'Ka-ching. (He listens to the till as if it were a radio.) It is pleased. I can tell.'][Math.floor(Math.random() * 3)]);
      return;
    }
    if (G.inventory.has('bonProfetie')) { G.ui.openBook('bon', 'bonProfetie'); return; }
    if (Q().state.bon && Q().stage('bon') < 30) { G.ui.notify('The till is quiet now. Nea Bebe keeps looking at it, and then at you.'); return; }
    G.ui.notify('An old till from the Magazin Universal «Viitorul», bought at the liquidation of 1991. The keys are worn down to the metal.');
    bebeSay('Do not touch the till. It prints when it wants.');
  }

  // ---------------------------------------------------------------- the hatch marked NU (world/interiors.js)
  hatchOpen() { return bonTotal() && side() === 'bon' && G.inventory.has('cheiaNu') && !F().endingProphecy; }
  hatchVerb() { return this.hatchOpen() ? 'Descuie Trapa' : 'Examinează Trapa'; }
  hatchUse() {
    if (!this.hatchOpen()) return false;
    G.audio?.play('unlock');
    G.story?.prophecyEnding();
    return true;
  }

  // ---------------------------------------------------------------- the prophecy's own part
  prophecyErrands() {
    if (side() !== 'bon') return;
    const fresh = ['autobuz', 'asfalt', 'lacrimi'].filter((q) => !Q().state[q]);
    fresh.forEach((q, i) => setTimeout(() => Q().start(q, { silent: i > 0 }), i * 400));
    if (fresh.length) setTimeout(() => G.ui.notify('The hermit\'s lines, on the last part of the receipt: the bus on time (ask its driver), the road paved (ask the man who has waited longest for it), the onion that weeps (ask the doctor of onions), an empty jar (ask the man who prints the receipts) — and the three peppers in the great pot: Doamna Floarea will set the date once the hermit\'s receipt is printed to the end.'), 2500);
  }
  // the Rodac Trac comes in: on time, for once?
  busArrive(e) {
    if (e.stop !== 'jos' || F().busCameOnTime || !F().ilieWatch || Q().stage('autobuz') !== 40) return;
    if (!e.nearP && !e.riding) return;
    // on time means on time: by Turbo's watch, not a minute after
    if ((e.delay || 0) > 1 / 60) {
      const late = Math.round((e.delay || 0) * 60);
      G.ui.notify(`The Rodac Trac comes in ${late} minute${late === 1 ? '' : 's'} late. Nea Ilie looks at Turbo's watch for a long time, and taps it, as if it were the watch's fault. Next bus: two hours. Do not stand in its way.`, 'bad');
      return;
    }
    F().busCameOnTime = true;
    G.achieve?.('bus');              // «The Bus Came» (secret): it had never been given
    const t = hhmm(G.clock.hours);
    G.ui.notify(`The Rodac Trac stops at the Autogara at ${t}. Not a minute after: ${t}, by Turbo's watch, on the dot. Nea Ilie looks at the watch, and then at you, and says nothing. He does not need to.`, 'skill');
    setTimeout(() => G.npcById?.('ilie')?.say('On time. So that is what it is like. (He taps the watch.) Overrated. But once — once is nice.', { force: true, dur: 7 }), 1500);
  }
  // the Twelve Metres: the Ceaunari come at seven
  paving() {
    if (this.pavingNow || F().roadPaved || Q().stage('asfalt') !== 40) return;
    const d = F().asfaltDay;
    if (!d) return;
    const day = G.clock.day, h = G.clock.hours;
    if (day < d || (day === d && h < 7)) return;
    if (G.mode !== 'play' || !G.cells.current?.exterior || G.player.mount) return;
    const Pp = G.player.pos;
    if (Math.hypot(Pp.x - TWELVE.x, Pp.z - TWELVE.z) > 30) return;
    this.pave();
  }
  async pave() {
    this.pavingNow = true;
    G.mode = 'cutscene';
    G.ui.closeAll?.();
    await G.ui.fadeOut(1.0);
    F().roadPaved = true;
    this.syncPaved();
    G.clock.advance(3);
    G.mode = 'play';
    await G.ui.fadeIn(1.2);
    G.ui.notify('The Ceaunari came at seven with the big ceaun on a cart, a fire under it and Nelu on top, stirring asphalt as if it were zacuscă. Costel raked, Cip-Cip levelled, Fănel sang. By ten the Twelve Metres are asphalted: black, smooth, and warm under the feet.', 'skill');
    setTimeout(() => G.npcById?.('sandu')?.say('Mamma mia. I mean: mamă. (He takes off his shoes and walks on it in his socks.) Like glass. Like Italy. Better than Italy: mine.', { force: true, dur: 8 }), 1800);
    this.pavingNow = false;
  }
  syncPaved() {
    if (!F().roadPaved || this.paved) return;
    const g = buildPropGroup((W) => {
      const p = W.p;
      for (let x = 2.6; x < 16.4; x += 1) {
        const y = G.terrain.getHeight(x + 0.5, -96);
        p.box('asphalt', 1.06, 0.06, 4.5, x + 0.5, y - 0.01, -96, { cast: false, tm: 2 });
      }
      p.push(11.8, G.terrain.getHeight(11.8, -100.5), -100.5, -Math.PI / 2 + 0.3);
      P.postSign(W, 'S-A ASFALTAT\n— ÎN SFÂRȘIT —', 'white', 1.5, 0.6, { metal: true });
      p.pop();
    });
    this.cell.group.add(g);
    this.paved = g;
  }
  // the table on the hill
  sit() {
    const first = !F().viewSat;
    F().viewSat = true;
    G.audio?.play('page');
    G.ui.notify(first
      ? 'You sit at the table on the hill. From here, the whole valley: the square and its statue, the two towers in the fields, the chimney of the Combinat, the monastery on its hill, the forest, the provisional road climbing to Borcanu de Sus — and, somewhere behind the mountain, a plateau that is on no map. The jar on the table is open. Somebody has had breakfast here every morning since 1987.'
      : 'You sit at the table on the hill for a while. The valley goes on below you, late for everything, as usual.');
    G.player.stamina = G.player.maxStamina;
  }

  // ---------------------------------------------------------------- the nights the story decides
  night(kind, why) { G.night?.request?.(kind, why); }
  onQuestDone(id) {
    // the old woman beaten: the Clinica Roz is sent for the man who did it
    if (id === 'batalia' && Q().isSucceeded('batalia')) this.night('black', 'iuga');
    // the freshly registered dead get up
    if (id === 'lista') this.night('zombies', 'lista');
    // the night of the Boiling, the inn celebrates; at closing time, somebody always has to go
    if (id === 'boiling') this.night('drunks', 'boiling');
  }
  // a night the story sent, over: whatever the receipt still owes for it comes back the next night
  nightEnd(e) {
    // (a kidnapping pays the ambulance's line itself, a few seconds later, when you wake in the ice)
    if (!e.story || e.how === 'kidnapped' || bonSec() < 7 || bonSec() > 7) return;
    const l = BON_SECTIONS[6].lines.find((x) => x.night === e.kind);
    if (l && !lineOk(l)) setTimeout(() => this.night(e.kind, 'bon'), 800);
  }
  storyNights() {
    const f = F();
    // the Pumpkin King dead: the dogs of the Combinat come looking for whoever did it
    if (f.pumpkinKingDead && !f.nightKingAsked) { f.nightKingAsked = true; this.night('dogs', 'king'); }
    // the eve of the election, with the dead still on the roll: they get up early, to vote
    if (f.electionDay && !f.mortiStopped && G.clock.day === f.electionDay - 1 && f.nightEveAsked !== f.electionDay) { f.nightEveAsked = f.electionDay; this.night('zombies', 'eve'); }
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (G.mode === 'title' || G.mode === 'loading') return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    try {
      if (this.flagsRef !== G.flags) { this.flagsRef = G.flags; if (this.paved) { this.paved.parent?.remove(this.paved); this.paved = null; } }
      this.syncPaved();
      // old saves: the way home already asked about, and no receipt yet
      if (!Q().state.bon && F().introDone && Q().stage('acasa') >= 30) this.begin(false);
      if (G.mode === 'play') {
        if (Q().isActive('bon') && bonSec() === 8 && side() && sectionDone(8)) this.total();
        this.paving();
      }
      this.storyNights();
    } catch (e) { console.warn(e); }
  }
}
