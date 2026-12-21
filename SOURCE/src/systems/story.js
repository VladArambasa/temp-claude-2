// THE STORY DIRECTOR. What happens on its own, at its hour, once there is a story: the Great
// Boiling on the day Floarea (or the Mayor) sets and the jury that judges it, the PNM's rally and
// the jar that ends it, the debate, the election and its count, the appeal, and the four ways the
// story can end — out through the tunnel as mayor, out in the Mayor's black car, down under the
// cellar of the inn with the hermit's receipt paid (the third road), or not out at all. None of
// the ways out opens before the receipt of prophecy is paid in full (data/bon.js, systems/bon.js). Also the small things the story notices by itself: the night deliveries of the Șapca, the
// mole of the Liga at its till, a crown picked up in the Strategic Reserve.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { placeAll } from '../entities/spawn.js';
import { CAULDRON } from '../world/hooks.js';
import { RALLY, RALLY_CROWD, JURY, deliveryNow, mitingNow } from '../data/npcsStory.js';
import { restockShops } from '../data/shops.js';
import { JudgingScreen, ElectionScreen, EndingScreen } from '../ui/storyUI.js';
import { roadEnding } from '../data/endings.js';
import { ROADS, tally } from '../data/roads.js';
import { StirScreen } from '../ui/screens.js';
import { bestJarQ, RECIPES, canCook, needs, takeAll, batchSize } from './cooking.js';
import { electionTally } from './factions.js';
import { dayName } from '../data/questsStory.js';
import { itemMesh } from '../world/itemModels.js';
import { buildPropGroup } from '../world/propgroup.js';
import { Particles } from '../engine/particles.js';
import { ITEMS } from '../data/items.js';
import { bonTotal, bonSec } from '../data/bon.js';

const F = () => G.flags;
const Q = () => G.quests;
const day = () => G.clock.day;
const hour = () => G.clock.hours;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const npc = (id) => G.npcById?.(id);
const near = (x, z, r) => !!G.cells.current?.exterior && Math.hypot(G.player.pos.x - x, G.player.pos.z - z) < r;
const when = (d) => (d === day() ? 'today' : d === day() + 1 ? 'tomorrow' : `on ${dayName(d)}`);

// what Floarea and you boil, before the jury: the best of your own jars and of hers (3), unless
// somebody put «special pepper» in her basket (0) or the old woman's tomatoes got into it (1)
export function boilingJarQ() {
  if (F().fierbereSabotaged) return 0;
  if (!F().iugaDefeated) return 1;
  return Math.max(3, bestJarQ());
}

export class Story {
  constructor() {
    this.t = 0;
    this.rally = null;
    this.flying = [];
    this.splash = new Particles(160, { texture: 'puff', additive: false, scale: 1 });
    this.splash.points.frustumCulled = false;
    G.scene.add(this.splash.points);
    this.juryTable = null;
    this.ending = false;

    events.on('quest:start', (e) => {
      // Vasile has hardly finished with you when you remember the tunnel
      if (e.id === 'late' && !Q().state.acasa) setTimeout(() => { if (!Q().state.acasa) Q().start('acasa'); }, 5200);
    });
    events.on('quest:done', (e) => this.onQuestDone(e.id));
    events.on('item:added', (e) => {
      if (e.id === 'crownPumpkin' && !Q().state.armata) setTimeout(() => Q().start('armata'), 1200);
    });
    events.on('book:read', (e) => {
      // the Captain's agenda: his campaign is yours now
      if (e.book === 'agendaTodor' && G.fac.side() !== 'plm') {
        // (one tower already sabotaged: they will not sit at the same fire, whatever the notebook says)
        const sabotaged = Q().isDone('sabotajCiuperci') || Q().isDone('sabotajFasole');
        for (const id of ['unire', 'morti']) if (!Q().state[id] && !(id === 'unire' && sabotaged)) Q().start(id, { silent: id !== 'unire' });
        F().prefecturaKnown = true;
        if (!Q().state.liga && !G.fac.liga() && G.fac.side() !== 'plm') Q().start('liga', { silent: true });
      }
    });
    events.on('cell:enter', ({ cell, prev }) => {
      if (cell?.id === 'sapca' && !F().sawSapca) F().sawSapca = true;
      // the envoy: out of the Primărie, into the black car
      if (cell?.exterior && prev?.id === 'primarie' && Q().isActive('trimis') && !this.ending) {
        G.bon?.total();            // (a TOTAL due this very moment prints now, not at the till's next half-second)
        if (bonTotal()) setTimeout(() => this.corruptEnding(), 400);
        else setTimeout(() => G.ui.notify(`The black car waits at the door, with the engine off and the driver asleep. Doamna Rodica, on the steps: «Not with an unpaid receipt. Mădălina Iuga does not send an envoy to the Prefect with a debt.» (The receipt of prophecy: part ${Math.max(1, bonSec())} of 8, at Nea Bebe's till.)`, 'bad'), 400);
      }
    });
    events.on('clock:newDay', () => { try { restockShops(); } catch (e) { console.warn(e); } });
    events.on('story:setBoiling', (e) => this.setBoiling(e.by));
    events.on('story:unireCook', () => this.unireCook());
    events.on('story:rerun', () => this.rerun());
    events.on('story:fierbere', () => {
      // the Mayor sets the date once the basket is seen to
      if (G.fac.side() === 'plm' && !F().boilingDay && !Q().isDone('boiling')) setTimeout(() => this.setBoiling('primar'), 2500);
    });
    events.on('story:statuteInForce', () => G.achieve?.('statute'));
    events.on('story:pnmRegistered', () => this.scheduleRally());
  }

  // ---------------------------------------------------------------- reacting to quests
  onQuestDone(id) {
    const f = F();
    if (id === 'todor') {
      // a member of the PNM, card no. 0004: the road of the tomato closes; tomorrow, the rally
      G.fac.setSide('pnm');
      if (Q().isActive('juramant')) Q().fail('juramant', 'You joined the PNM. The ring stays on the old woman\'s finger.');
      if (Q().isActive('reteta')) Q().fail('reteta', 'You joined the PNM.');
      if (Q().isActive('livrare')) Q().fail('livrare', 'You joined the PNM; Doamna Rodica does not employ the opposition.');
      this.scheduleRally();
      G.achieve?.('pnm');
    }
    if (id === 'miting') {
      for (const q of ['agenda', 'borcanul']) if (!Q().state[q]) setTimeout(() => Q().start(q), q === 'agenda' ? 1500 : 4500);
    }
    if (id === 'generator') {
      // what Costel found on the wire
      setTimeout(() => {
        F().genSabotage = true;
        const c = npc('costel');
        c?.say('(He holds up a scrap of red ribbon.) Cut. Not broken: cut. With scissors. And look: a bow. The PLM ties its flags with this. Nobody else in the valley ties a bow.', { force: true, dur: 7 });
      }, 16000);
    }
    if (id === 'cepari') G.achieve?.('onion');
    if (id === 'liga' && G.fac.liga() === 'won') G.achieve?.('mole');
    if (id === 'mesteri') G.achieve?.('sameNose');
    if (id === 'hrisov') F().hrisovReturned = true;
  }

  // The PNM's first rally: the day after its list is registered at the Primărie (or after you
  // join, if that comes first), at six, in the square. Whether or not you went back to report to
  // the Captain, he holds it — and the jar of lot 47 finds him there.
  scheduleRally() {
    const f = F();
    if (f.mitingDay || f.todorDead) return;
    f.mitingDay = day() + 1;
    if (f.electionDay && f.mitingDay >= f.electionDay - 1) {
      f.electionDay = f.mitingDay + 2;
      setTimeout(() => G.ui.notify(`The Prefecture, hearing that the opposition has registered at last, moves the election to ${dayName(f.electionDay)}, to give it time to lose properly.`), 4000);
    }
    // sworn to Mădălina Iuga, you hear of it; you are not invited
    if (G.fac.side() !== 'plm') setTimeout(() => { if (!Q().state.miting && !f.todorDead) Q().start('miting'); }, 2500);
  }

  // ---------------------------------------------------------------- the Great Boiling
  setBoiling(by) {
    const f = F();
    if (f.boilingDay) return;
    f.boilingDay = by === 'floarea' && hour() < 16 ? day() : day() + 1;
    f.boilingBy = by;
    f.boilingEarlyHint = false;
    if (!Q().state.boiling) Q().start('boiling', { silent: true });
    if (Q().stage('boiling') < 12) Q().setStage('boiling', 12);
    G.ui.notify(by === 'primar'
      ? `The Mayor has announced the Great Boiling for ${dayName(f.boilingDay)}, after sunset, «by the Statute of 1947, in the name of tradition». The Pătlăgeni's cauldron is already polished.`
      : `The Great Boiling: ${when(f.boilingDay)}, after sunset, in the square. By evening the whole valley knows; by midnight, so does the Mayor.`);
  }

  // after the last round of stirring: the elders taste (cutscenes.js calls this)
  afterStir() {
    const f = F();
    Q().setStage('boiling', 40);
    const q = boilingJarQ();
    f.boilingQ = q;
    const fl = npc('floarea');
    fl?.say(q === 0 ? 'It… it tastes of… (She tastes again.) Who touched my peppers? WHO TOUCHED MY PEPPERS?' : q === 1 ? 'It did not burn. But there is something red in it. Something red that I did not put in it.' : 'It did not burn. People of Borcanu de Jos… WE HAVE BOILED! Now: the elders.', { force: true, dur: 5 });
    if (q <= 1) G.audio?.play('groan'); else G.audio?.play('cheer');
    const jars = [
      { who: 'Doamna Floarea, and you', name: q === 0 ? 'The cauldron (it tastes of paprika that is not paprika)' : q === 1 ? 'The cauldron (with a tomato in it, from nowhere)' : `The cauldron${bestJarQ() > 3 ? ', and your own jar beside it' : ''}` },
      { who: 'Doamna Rodica Pătlăgeanu', name: f.statut1931 ? 'Zacusca Pătlăgenilor — without tomatoes, for once (Article 4)' : 'Zacusca Pătlăgenilor, with tomatoes (edition 80)' },
    ];
    setTimeout(() => {
      const votes = G.fac.juryVotes(q, 3);
      const need = Math.floor(votes.length / 2) + 1;
      G.ui.open(new JudgingScreen(votes, jars, (res) => this.boilingResult(res), { need, final: (f.boilingRepeats || 0) >= 1 }));
    }, 3200);
  }

  boilingResult(res) {
    const f = F();
    // Article 7, paragraph 2: a Boiling already repeated once is not repeated again. The elders who
    // did vote decide; if they are even (or nobody voted), the Golden Cauldron stays where it is.
    if (res === 'none' && (f.boilingRepeats || 0) >= 1) {
      const votes = G.fac.juryVotes(f.boilingQ ?? boilingJarQ(), 3);
      const you = votes.filter((v) => v.vote === 'you').length, rod = votes.filter((v) => v.vote === 'rodica').length;
      res = you > rod ? 'you' : 'rodica';
      G.ui.notify(you > rod
        ? `Article 7, paragraph 2: a Boiling repeated once is not repeated again; the elders who chose, decide. ${you} for your cauldron, ${rod} against: the Golden Cauldron is yours.`
        : `Article 7, paragraph 2: a Boiling repeated once is not repeated again; the elders who chose, decide${you || rod ? ` — ${you} for you, ${rod} for Doamna Rodica` : ', and none of them chose'}. ${rod > you ? 'The Golden Cauldron stays with the Pătlăgeni' : 'When they are even, the Golden Cauldron stays where it is: with the Pătlăgeni'}. The election goes ahead all the same.`, you > rod ? 'skill' : 'bad');
    }
    if (res === 'none') {
      // Article 7: again tomorrow night, until a jar wins
      f.boilingRepeats = (f.boilingRepeats || 0) + 1;
      f.boilingDay = hour() < 2.5 ? day() : day() + 1;
      f.boilingGathered = false; f.cauldronLit = false; f.boilingParty = false;
      const s = Q().state.boiling; if (s) { s.stage = 12; s.log.push(12); }
      this.removeJuryTable();
      placeAll(true);
      G.ui.notify(`Article 7 of the Statute of 1931: no jar has the votes of more than half the elders. The Great Boiling is repeated ${when(f.boilingDay)} night — once. An elder votes for a friend (a guild at +20 with you), against an enemy, and otherwise for the better jar: make friends, or bring a jar better than Doamna Rodica's.`);
      G.audio?.setMusic(null);
      return;
    }
    f.boilingWinner = res === 'you' ? 'player' : 'rodica';
    f.boilingParty = true;
    const fl = npc('floarea'), rod = npc('rodica');
    if (res === 'you') {
      G.audio?.play('cheer');
      for (const n of G.npcs) if (n.cell === G.cells.current && Math.hypot(n.pos.x - CAULDRON.x, n.pos.z - CAULDRON.z) < 30 && n.id !== 'rodica' && n.id !== 'primar') n.st.pose = 'cheer';
      Q().complete('boiling');
      fl?.say('The Golden Cauldron. (She holds it up, and her arms shake, and she does not let anybody help.) For you, mother. For you, Borcănescu. For the peppers.', { force: true, dur: 6 });
      setTimeout(() => npc('maria')?.say('I told everybody it would not burn. I told them. Since 1947 I have been telling them.', { force: true }), 6500);
      setTimeout(() => rod?.say('(Very quietly.) Eighty. It was supposed to be eighty.', { force: true }), 10000);
    } else {
      Q().complete('boiling', { reward: Q().def('boiling').rewardLost });
      rod?.say('Eighty! Eighty Golden Cauldrons! (She kisses the cauldron, and the Mayor, in that order.)', { force: true, dur: 5 });
      setTimeout(() => fl?.say('(She does not cry. She hoes the air with the ladle, once.) Next year.', { force: true }), 5500);
    }
    // the election, two days after
    const bd = f.boilingDay || day();
    f.electionDay = Math.max(bd + 2, f.mitingDay && !f.todorDead ? f.mitingDay + 2 : 0);
    setTimeout(() => {
      G.ui.notify(`The election for mayor: ${dayName(f.electionDay)}, at the Primărie, eight to eight. The count at nine in the evening. The debate, the evening before, at seven, in the square.`);
      if (!Q().state.alegeri) Q().start('alegeri');
      if (f.pnmRegistered && !Q().state.dezbatere) setTimeout(() => Q().start('dezbatere'), 2500);
    }, 9000);
  }

  // the jury's table, south of the cauldron, while the elders of 1931 sit
  updateJuryTable() {
    const want = !!F().boilingGathered && !!F().statut1931;
    if (want && !this.juryTable && G.cells.current?.exterior) {
      const T = JURY.table;
      const y = G.terrain.getHeight(T.x, T.z);
      const g = buildPropGroup((W) => {
        const p = W.p;
        p.box('wood', 8.4, 0.05, 0.9, 0, 0.74, 0, { color: 0x6a4a2a });
        p.box('cloth', 8.5, 0.32, 0.92, 0, 0.44, 0.0, { color: 0xf2efe6 });
        p.box('cloth', 8.5, 0.12, 0.05, 0, 0.66, -0.46, { color: 0xc8261a });
        for (const x of [-4, -1.3, 1.3, 4]) for (const z of [-0.36, 0.36]) p.box('wood', 0.06, 0.74, 0.06, x, 0, z, { color: 0x4a3420 });
        for (let i = 0; i < 7; i++) { p.cylC('glass', 0.06, 0.06, 0.12, -3.45 + i * 1.15, 0.84, 0.15, { seg: 8, color: 0xb8402a }); p.box('paint', 0.18, 0.005, 0.24, -3.45 + i * 1.15, 0.775, -0.12, { color: 0xf4f0e2 }); }
      });
      g.position.set(T.x, y, T.z);
      G.cells.current.group.add(g);
      this.juryTable = g;
    } else if (!want && this.juryTable) this.removeJuryTable();
  }
  removeJuryTable() { if (this.juryTable) { this.juryTable.parent?.remove(this.juryTable); this.juryTable = null; } }

  // ---------------------------------------------------------------- Zacusca Unirii, at the Ceaunari's fire
  unireCook() {
    const r = RECIPES.find((x) => x.id === 'unirii');
    if (!canCook(r)) {
      const miss = needs(r).filter(([id, n]) => (id === 'pepper' ? (G.inventory.count('pepperRed') + G.inventory.count('pepperYellow')) : G.inventory.count(id)) < n).map(([id, n]) => `${n} × ${id === 'pepper' ? 'red or yellow pepper' : ITEMS[id]?.name || id}`);
      G.ui.notify(`Mama Tudora's zacuscă needs: ${miss.join(', ')}. Teofil Fasolescu and Nea Hribu look at the fire, and not at each other, and wait.`, 'bad');
      return;
    }
    const n = batchSize();
    takeAll(r);
    G.audio?.play('stir');
    setTimeout(() => G.ui.open(new StirScreen(() => {
      G.clock.advance(1.5);
      // the batch is the quest's two jars, and the one more your own ceaun holds (no jar is lost)
      if (n > 2) G.inventory.add('zacuscaUnirii', n - 2);
      stat('jarsCooked', n);
      G.skills?.use('zacusca', 3); G.skills?.use('cooking', 2);
      Q().complete('unire');
      npc('fasolar')?.say('(He tastes. He closes his eyes.) Mama Tudora. (He holds out the spoon to Hribu, without looking at him.)', { force: true, dur: 5 });
      setTimeout(() => npc('hribu')?.say('(He takes the spoon. He tastes. He does not say anything for a long time.) …It needs salt. (It does not need salt.)', { force: true, dur: 5 }), 5500);
      stat('batchesCooked');
    }, { title: 'ZACUSCA UNIRII', msg: 'Stir. A bean on one side of the fire, a mushroom on the other, and both of them watching the spoon.', rounds: 2 })), 80);
  }

  // ---------------------------------------------------------------- the rally, and the jar
  updateRally(dt) {
    const f = F();
    if (!f.mitingDay || f.todorDead) return;
    const R = RALLY.todor;
    if (!this.rally) {
      const d = day(), h = hour();
      if (d === f.mitingDay && h >= 18 && h < 19 && near(R.x, R.z, 30) && G.mode === 'play') {
        this.rally = { t: 0, step: 0 };
        // everybody where they should be, before the first word
        for (const id of ['claudiu', 'feri', ...RALLY_CROWD]) { const n = npc(id); if (n && n.slot?.cond !== mitingNow) n.applySlot(n.slotFor(h), true); }
      } else if (d > f.mitingDay || (d === f.mitingDay && (h >= 19 || (h >= 18.4 && !near(R.x, R.z, 70))))) this.todorDies(false);
      return;
    }
    const S = this.rally;
    if (G.mode !== 'play' && G.mode !== 'ui') return;
    S.t += dt;
    const c = npc('claudiu');
    const lines = [
      [0.2, 'Citizens of Borcanu de Jos! (The megaphone whistles; he lets it.)'],
      [4.6, 'For seventy-nine years one family has decided what goes into your jars — and into your ballot boxes!'],
      [9.6, 'The Partidul Național Muncitoresc says: ORDER! DISCIPLINE! And —'],
    ];
    while (S.step < lines.length && S.t >= lines[S.step][0]) { c?.say(lines[S.step][1], { force: true, dur: 4.4 }); S.step++; }
    if (S.step === lines.length && S.t >= 11.4 && !S.thrown) {
      S.thrown = true;
      const fe = npc('feri');
      const from = fe ? new THREE.Vector3(fe.pos.x, fe.pos.y + 1.7, fe.pos.z) : new THREE.Vector3(RALLY.feri.x, G.terrain.getHeight(RALLY.feri.x, RALLY.feri.z) + 1.7, RALLY.feri.z);
      const to = c ? new THREE.Vector3(c.pos.x, c.pos.y + 1.65, c.pos.z) : new THREE.Vector3(R.x, G.terrain.getHeight(R.x, R.z) + 1.65, R.z);
      this.throwScripted(from, to, 0.85, () => this.todorDies(true));
      G.audio?.play('swing');
    }
  }

  // a jar on a fixed arc (the rally): from, to, seconds, then onHit
  throwScripted(from, to, dur, onHit) {
    const m = itemMesh('bulion');
    m.scale.setScalar(1.15);
    G.cells.current.group.add(m);
    this.flying.push({ m, from, to, dur, t: 0, onHit });
  }
  updateFlying(dt) {
    for (let i = this.flying.length - 1; i >= 0; i--) {
      const j = this.flying[i];
      j.t += dt;
      const k = Math.min(1, j.t / j.dur);
      j.m.position.lerpVectors(j.from, j.to, k);
      j.m.position.y += Math.sin(k * Math.PI) * 2.2;
      j.m.rotation.x += dt * 14; j.m.rotation.z += dt * 9;
      if (k >= 1) {
        j.m.parent?.remove(j.m);
        this.flying.splice(i, 1);
        this.burst(j.to, [0.62, 0.08, 0.04], 26);
        G.audio?.play('jarSmash');
        j.onHit?.();
      }
    }
    this.splash.update(dt, null);
  }
  burst(p, color, n = 20) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, s = 1 + Math.random() * 3;
      this.splash.emit(p.x, p.y, p.z, Math.cos(a) * s, 1 + Math.random() * 3, Math.sin(a) * s, { life: 0.7 + Math.random() * 0.5, s0: 0.12, s1: 0.05, alpha: 0.95, color: [color[0] * (0.8 + Math.random() * 0.3), color[1], color[2]], drag: 0.6, grav: 9 });
    }
  }

  todorDies(seen) {
    const f = F();
    if (f.todorDead) return;
    f.todorDead = true;
    f.todorDiedAt = G.clock.abs();
    f.mitingDone = true;
    this.rally = null;
    const c = npc('claudiu');
    if (c) c.applySlot(c.slotFor(hour()), true);
    // sworn to Mădălina Iuga: the PNM has nobody left on its list, and the election nobody to lose to
    if (G.fac.side() === 'plm' || G.fac.side() === 'bon') {
      if (Q().isActive('miting')) Q().fail('miting', 'The Captain is dead. You were not at his rally; you were not supposed to be.');
      const tell = () => G.ui.notify('Claudiu V. Todor is dead, hit by a jar of bulion at his own rally, in the square. The PNM has nobody left on its list. At the Șapca, Doamna Rodica is very sorry, loudly, to everybody.', 'bad');
      if (G.mode === 'play') tell(); else setTimeout(tell, 2500);
      return;
    }
    f.pnmLeader = true;
    // the list carries your signatures: the candidacy is yours, even if you never went back to report
    if (Q().isActive('todor')) Q().complete('todor', { reward: { ...Q().def('todor').reward, lines: ['The PNM\'s list, with your name at the top of it now'] } });
    if (Q().isActive('miting')) Q().setStage('miting', 20);
    G.achieve?.('carryOn');
    if (seen) {
      G.player.shake = 0.25;
      for (const n of G.npcs) if (n.cell === G.cells.current && Math.hypot(n.pos.x - RALLY.todor.x, n.pos.z - RALLY.todor.z) < 22) n.alarm();
      setTimeout(() => npc('gica')?.say('They have killed him! With a JAR! (He looks round for a theory, and for once does not need one.)', { force: true }), 900);
      setTimeout(() => npc('maria')?.say('I saw. I saw who. In sunglasses.', { force: true }), 2600);
      setTimeout(() => {
        G.ui.notify('Claudiu V. Todor, on the cobbles, finds your sleeve. He pushes a green notebook into your hands. «Carry on,» he says. «And not the gates.» The jar that killed him has rolled against your shoe: Bulion Iuga, «LOT 47 — ȘAPCA — NU SE VINDE».');
        G.inventory.add('agendaTodor', 1);
        if (!G.inventory.has('borcanCrima')) G.inventory.add('borcanCrima', 1);
      }, 3600);
      setTimeout(() => G.ui.questBanner('THE PNM', 'YOUR CANDIDATE: YOU', ['Claudiu V. Todor is dead. The party is yours, and the election.']), 9000);
    } else {
      f.agendaWithMaria = true;
      const tell = () => {
        G.ui.notify('News runs faster than the Rodac Trac: Claudiu V. Todor is dead, hit by a jar of bulion at his own rally, in the square, at twenty past six. Baba Maria has something of his for you.', 'bad');
        G.ui.questBanner('THE PNM', 'YOUR CANDIDATE: YOU', ['The Captain is dead. The party is yours, and the election.']);
      };
      if (G.mode === 'play') tell(); else setTimeout(tell, 2500);
    }
  }

  // ---------------------------------------------------------------- the election
  updateElection() {
    const f = F();
    if (!f.electionDay || f.electionCounted || this.ending) return;
    const d = day(), h = hour();
    if (d === f.electionDay - 1 && h >= 18.6 && h < 19 && Q().isActive('dezbatere') && !f.debateWarned) { f.debateWarned = true; G.ui.notify('The debate begins at seven, in the square, by the statue. Doamna Lăcrămioara has the microphone that does not work.'); }
    if (d === f.electionDay - 1 && h >= 21.5 && Q().isActive('dezbatere') && !f.debateDone) { f.debateDone = true; Q().fail('dezbatere', 'The debate went on without you. The Mayor answered both parts.'); }
    // the swap is a morning's work: at eight the commission is back from the inn, by the empty box
    if (Q().isActive('urna') && !f.urnSwapped && ((d === f.electionDay && h >= 8) || d > f.electionDay)) {
      if (G.inventory?.has('urnaPLM')) G.inventory.remove('urnaPLM', 1);
      Q().fail('urna', 'Eight o\'clock: the commission came back from the inn and sat down by the empty ballot box. The PLM takes its own box back without a word. The Mayor will have to win this one the old way, and he will remember who was supposed to help.');
    }
    if (d === f.electionDay && h >= 7 && h < 8 && !f.electionMorning) { f.electionMorning = true; G.ui.notify('Election day. The polls open at eight, in the corridor of the Primărie. Agent-șef Bulă is at the door, looking at the ceiling.'); }
    if ((d === f.electionDay && h >= 21) || d > f.electionDay) {
      if (G.mode !== 'play') return;
      this.count();
    }
  }

  count() {
    const f = F();
    f.electionCounted = true;
    // the opposition on the ballot: the PNM's list registered, and somebody alive at the top of it
    if (!f.pnmRegistered || (f.todorDead && G.fac.side() !== 'pnm')) {
      f.plmWon = true;
      G.ui.notify('The count, read out in the square at nine: Pătlăgeanu, re-elected, unopposed, with a hundred and four per cent of the vote. The cemetery turned out well.', 'bad');
      if (Q().isActive('alegeri')) Q().complete('alegeri', { reward: { lines: ['Pătlăgeanu, unopposed', 'The cemetery voted early'] } });
      if (G.fac.side() === 'bon') setTimeout(() => G.ui.notify('Pătlăgeanu, re-elected, unopposed. The receipt does not mind who is mayor; it minds what is paid.'), 4000);
      else if (G.fac.side() !== 'plm' && Q().isActive('acasa')) setTimeout(() => G.ui.notify('There is no honest way out of Borcanu now, until the next election. There may still be the other way.'), 4000);
      return;
    }
    const tally = electionTally({ rigged: !!f.urnSwapped });
    f.lastTally = { you: tally.you, plm: tally.plm };       // (the lost ending reads the margin)
    const cand = f.todorDead ? 'You (PNM)' : 'Claudiu V. Todor (PNM)';
    G.ui.open(new ElectionScreen(tally, (won) => this.electionResult(won), { candidate: cand, title: f.rerunDone ? 'ALEGERI LOCALE — REPEATED, WITH THE COUNTY WATCHING' : undefined }));
  }

  electionResult(won) {
    const f = F();
    if (won) {
      f.electionWon = true;
      Q().isActive('alegeri') && Q().complete('alegeri');
      // the last line of the village's bill, perhaps: the receipt prints its TOTAL by itself (systems/bon.js)
      setTimeout(() => {
        G.bon?.total();
        if (bonTotal()) this.honestEnding();
        else G.ui.notify(`Mayor-elect of the commune of Borcanu, Jos and Sus. But the county will not empty the tunnel for a mayor with an unpaid receipt: Nea Bebe's till still has lines on it. (The receipt of prophecy: part ${Math.max(1, bonSec())} of 8.)`, 'bad');
      }, 2600);
      return;
    }
    f.plmWon = true;
    if (G.fac.side() === 'pnm' && !f.rerunDone) {
      setTimeout(() => {
        G.ui.notify('Pătlăgeanu, again. But the Prefecture in Cucuieții din Deal can annul an election, if it is shown why — two proofs, at least. 0234-555-100.', 'bad');
        if (!Q().state.contestatie) Q().start('contestatie');
      }, 1500);
      return;
    }
    if (G.fac.side() === 'pnm') setTimeout(() => this.failEnding(), 2200);
  }

  rerun() {
    const f = F();
    f.rerunDone = true;
    f.electionDay = day() + 2;
    f.electionCounted = false; f.electionMorning = false; f.plmWon = false;
    f.mortiStopped = true;           // the county struck the cemetery off, while it was at it
    f.urnSwapped = false;            // and it watches the box
    if (Q().state.alegeri?.done) { delete Q().state.alegeri; }
    if (!Q().isActive('alegeri')) Q().start('alegeri', { silent: true });
    G.ui.notify(`The election is annulled. It will be held again on ${dayName(f.electionDay)}, with the county watching and the cemetery struck off the roll.`);
  }

  // ---------------------------------------------------------------- the endings
  async showEnding(o) {
    if (this.ending) return;
    this.ending = true;
    G.ui.closeAll();
    G.mode = 'cutscene';
    await G.ui.fadeOut(1.2);
    G.audio?.setMusic('title');
    G.mode = 'play';
    G.ui.open(new EndingScreen(o, () => { this.ending = false; }));
    await G.ui.fadeIn(0.9);
  }

  honestEnding() {
    if (F().endingHonest) return;
    // (1.1.0) three ways, by the chairs at the village's table (data/endings.js)
    const E = roadEnding('pnm');
    G.achieve?.('mayor');
    if (E.achievement) G.achieve?.(E.achievement);
    this.closeRoad('pnm', E);
    if (Q().isActive('acasa')) Q().complete('acasa', { reward: { lines: [E.title === 'PRIMAR DE HÂRTIE' ? 'Mayor of the commune of Borcanu, on paper' : 'Mayor of the commune of Borcanu, Jos and Sus', 'The tunnel is open'] } });
    F().endingHonest = true;
    this.showEnding({
      title: E.title, sub: E.sub, paras: E.paras, after: E.after,
      buttons: [['Take the bus home (the end)', () => setTimeout(() => G.game.toTitle(), 200)], ['Stay in Borcanu a while longer', null]],
    });
  }

  corruptEnding() {
    const f = F();
    if (f.endingCorrupt) return;
    f.endingCorrupt = true;
    G.inventory.remove('plicPrefect', 1); G.inventory.remove('borcanPrefect', 1);
    Q().complete('trimis');
    // (1.1.0) three ways, by the favours done for the family (data/endings.js)
    const E = roadEnding('plm');
    if (Q().isActive('acasa')) Q().complete('acasa', { reward: { lines: E.tier === 'high' ? ['Mădălina Iuga\'s heir', 'Up the old tunnel, to the plateau'] : E.tier === 'low' ? ['The family\'s scapegoat', 'Out of Borcanu, in the back of a black car, with Bulă'] : ['The Mayor\'s envoy to the Prefect', 'Out of Borcanu, in the back of a black car'] } });
    G.achieve?.('envoy');
    if (E.achievement) G.achieve?.(E.achievement);
    this.closeRoad('plm', E);
    this.showEnding({
      title: E.title, sub: E.sub, paras: E.paras, after: E.after,
      buttons: [['The end', () => setTimeout(() => G.game.toTitle(), 200)], ['Wake up in Borcanu (keep playing)', null]],
    });
  }

  // the third way: the receipt paid in full, signed, and the key from under the till — down under
  // the cellar of the inn, to the First Borcan
  async prophecyEnding() {
    const f = F();
    if (f.endingProphecy || this.ending) return;
    f.endingProphecy = true;
    G.inventory.remove('cheiaNu', 1);
    // (1.1.0) three ways, by the gifts of the valley in the First Borcan (data/endings.js)
    const E = roadEnding('bon');
    if (Q().isActive('acasa')) Q().complete('acasa', { reward: { lines: E.tier === 'low' ? ['The receipt of prophecy, paid — and the change missing', 'Out of Borcanu, on the bus that came on time'] : ['The receipt of prophecy, paid in full', 'Out of Borcanu, on the bus that came on time'] } });
    // (the Captain's agenda wanted a mayor; the receipt wanted a stirrer)
    if (Q().isActive('agenda')) Q().fail('agenda', 'The Captain\'s agenda wanted a mayor. The receipt wanted a stirrer. The green notebook stays on the shelf of the Primărie, for the next one.');
    G.achieve?.('stirrer');
    if (E.achievement) G.achieve?.(E.achievement);
    this.closeRoad('bon', E);
    // the gifts go into the First Borcan
    for (const id of ['agheasma', 'sare1612', 'taciune', 'bobulLuiBob', 'ciupercaMiezului', 'stratul11', 'capacNou', 'afisInchis', 'scrisoareCopie', 'caramida5', 'casetaB', 'oalaSandu', 'becArs2011']) G.inventory.remove(id, G.inventory.count(id) || 0);
    this.showEnding({
      title: E.title, sub: E.sub, paras: E.paras, after: E.after,
      buttons: [['The end', () => setTimeout(() => G.game.toTitle(), 200)], ['Come back down (keep playing)', null]],
    });
  }

  // the road's hub quest is finished with the ending: how the table, the favours, the gifts stood
  closeRoad(r, E) {
    const R = ROADS[r];
    if (!R) return;
    const T = tally(r);
    if (Q().isActive(R.hub)) Q().complete(R.hub, { reward: { lines: [`${E.title}`, `${T.A} of twelve ${r === 'pnm' ? 'chairs at the village\'s table' : r === 'plm' ? 'favours for the family' : 'gifts given, with patience'}`] } });
  }

  failEnding() {
    const f = F();
    if (f.endingFail) return;
    f.endingFail = true;
    G.achieve?.('lostTwice');
    // the rerun: the county watching, the cemetery struck off — only the living voted this time
    const T = f.lastTally, margin = T && Number.isFinite(T.plm - T.you) ? Math.max(1, Math.round(T.plm - T.you)) : null;
    const first = margin
      ? `The count is read out in the square at nine, with the county watching and the cemetery struck off the roll. Pătlăgeanu, again: ${Math.round(T.plm)} to ${Math.round(T.you)}, by ${margin} vote${margin === 1 ? '' : 's'}, and every one of them alive. The Mayor thanks the living. He looks a little lost without the dead.`
      : 'The count is read out in the square at nine, with the county watching and the cemetery struck off the roll. Pătlăgeanu, again — and this time the living did it all by themselves. The Mayor thanks them. He looks a little lost without the dead.';
    if (Q().isActive('acasa')) Q().fail('acasa', 'Pătlăgeanu, again. The tunnel will be emptied in three years, when there is a fund.');
    if (Q().isActive('alegeri')) Q().fail('alegeri', 'Pătlăgeanu, again, with the county watching. This time the cemetery did not even have to vote.');
    if (Q().isActive('agenda')) Q().fail('agenda', 'The Captain\'s agenda stays a list of things to do, in a green notebook, for the next time.');
    this.showEnding({
      title: 'PĂTLĂGEANU, ÎNCĂ O DATĂ', sub: 'NOBODY GETS OFF AT BORCANU DE JOS',
      paras: [
        first,
        'The tunnel will be emptied in three years, when there is a fund. You stay in Borcanu de Jos. Doamna Floarea teaches you to hoe a straight row. It takes the three years.',
        'On Saturdays you march with whoever still marches. On Thursdays you go down under a rug. On Sundays the bus does not come, and Vasile, at his fence, says: «You are late.» He does not say for what.',
      ],
      buttons: [['Keep living in Borcanu', null], ['Back to the title screen', () => setTimeout(() => G.game.toTitle(), 200)]],
    });
  }

  // ---------------------------------------------------------------- what the story notices
  watch() {
    const f = F(), P = G.player.pos, cell = G.cells.current;
    // the old saves: the way home is always a quest
    if (f.introDone && !Q().state.acasa && Q().state.late) Q().start('acasa', { silent: true });
    // the deliveries at the back door of the Șapca
    if (!f.sawDelivery && deliveryNow() && cell?.exterior && Math.hypot(P.x - 65.5, P.z - 42.5) < 16) {
      f.sawDelivery = true;
      G.ui.notify('Two men with a handcart that squeaks on one wheel, crates stamped «IUGA — PLATOU — 1921» in red, and Doamna Rodica with a clipboard, at the back door of the Șapca, at night.');
    }
    // Lili at the till, on a Saturday afternoon
    if (!f.sawLiliSapca && cell?.id === 'sapca') {
      const L = npc('lili');
      if (L && L.cell === cell && !L.hidden && Math.hypot(P.x - L.pos.x, P.z - L.pos.z) < 7) {
        f.sawLiliSapca = true;
        G.ui.notify('Lili of the Liga Anti-Roșie, in her red tracksuit, at the till of the Șapca on a Saturday afternoon. Doamna Rodica slides an envelope across the counter. Lili slides back a piece of paper: a map of the square, with arrows.');
      }
    }
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (G.mode === 'title' || G.mode === 'loading') return;
    this.updateFlying(dt);
    if (G.mode !== 'play' && G.mode !== 'ui') return;
    this.updateRally(dt);
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    try {
      this.watch();
      this.updateElection();
      this.updateJuryTable();
    } catch (e) { console.warn(e); }
  }
}

void stat;
