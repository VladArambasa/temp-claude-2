// THE ROADS AT WORK (1.1.0). The quests are in data/questsRoads*.js and their words in
// data/dialoguesRoads*.js; here is what makes them go:
//   · each road's own quests, started when you choose it (the PNM, the red ring, the hermit's pen),
//     its hub quest listing the twelve chairs, and the jar gang's quest of the road when its time comes;
//   · the outcome of a chair, A or B, recorded when it ends (data/roads.js), and the ending the
//     count of them picks (data/endings.js, systems/story.js);
//   · the jar gang of Peștera Cepei: in the small hours of Tuesday and Friday a handcart behind the
//     cămin, two men passing jars down the coal chute and an old man with a lantern — until the gang
//     is settled, one way or another; and Gogu, who no longer dies when he is beaten, but sits down;
//   · the stages that wait for you to be somewhere at some time (stage.meet), the doorsteps of the
//     village that take something at night (quest.drops), and the evenings told as a page (scene);
//   · the props that come and go: Sandu's stand and his planks over the mud, the handcart, the hall
//     of the cămin dusty or dressed for a night.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { QUESTS } from '../data/quests.js';
import { ROADS, NEUTRAL_QUESTS, roadOfQuest, setOutcome, outcome, tally, tier, CHAIR_IDS, CHAIR_NAMES } from '../data/roads.js';
import { Enemy } from '../entities/enemies.js';
import { CAMIN_HATCH, CAMIN_NIGHT, CAMIN_LABELS, syncCaminHall } from '../world/camin.js';
import { buildPropGroup } from '../world/propgroup.js';
import { addActivator, checkWitness } from './interaction.js';
import { STOLEN } from '../data/questsRoads.js';
import { EventScreen } from '../ui/storyUI.js';
import { signAt } from '../world/props.js';
import { signTextures } from '../world/signs.js';
import { p7House, boardStrip, pillar5, dc4Chair, sapcaShut, sapcaSign } from '../world/sitesRoads.js';
import * as P from '../world/props.js';
import { installPnmScenes } from './roadsPnm.js';
import { installPlmScenes } from './roadsPlm.js';
import { installBonScenes } from './roadsBon.js';

const F = () => G.flags;
const Q = () => G.quests;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const hour = () => (G.clock ? G.clock.hours : 12);
const wd = () => ((G.clock?.day ?? 1) % 7);                // day 1 is a Tuesday: Tuesday 1, Friday 4, Saturday 5, Sunday 6
const PI_2 = Math.PI / 2;
// where Domnul Sandu sells his ciorbă: at his gate, on the south side of the Twelve Metres
export const SANDU_STAND = { x: 12.6, z: -99.3, rot: 0 };

export class RoadsSystem {
  constructor(cell) {
    G.roads = this;
    this.cell = cell;
    this.t = 0;
    this.busy = false;
    this.props = {};
    // the night shift of the gang: two of Gogu's men, behind the cămin in the small hours (they are
    // only in the world while they are there)
    this.shift = CAMIN_NIGHT.men.map(([x, z], i) => new Enemy('nightShift' + (i + 1), 'bandit', 'exterior', x, z, { look: i === 0 ? 2 : 0, homeR: 2.5, name: i === 0 ? 'Sile, of the Gang' : 'Bebică, of the Gang' }));
    G.enemies.push(...this.shift);
    events.on('side', (e) => setTimeout(() => this.onSide(e.side), 2600));
    events.on('kill', (e) => {
      if (e.boss === 'banditChief') this.goguDown();
      if (e.type === 'bandit' && this.shift.every((s) => s.dead)) F().nightShiftDown = true;
    });
    events.on('quest:done', (e) => this.onQuestDone(e.id));
    events.on('quest:start', (e) => { if (e.id === 'restul') this.stockStolen(); });
    events.on('book:read', (e) => { if (e.book === 'caietBorcane') G.achieve?.('jarLedger'); });
    events.on('cell:enter', ({ cell: c }) => {
      if (c?.id === 'camin') F().caminEntered = true;
      if (c?.id === 'camin_cellar') {
        if (!F().caminCellarSeen) this.cellarFirst();
        // down here again with the quest behind (the cellar seen before it began): it catches up
        else if (Q().isActive('borcaneFurate') && Q().stage('borcaneFurate') < 40) Q().setStage('borcaneFurate', 40);
      }
    });
    // out of the cellar by the coal chute: the bar is lifted from inside, and stays up (world/camin.js: hatchOpen)
    events.on('door:load', (e) => {
      if (e.from !== 'camin_cellar' || e.target !== 'exterior' || F().caminHatchOpen) return;
      F().caminHatchOpen = true;
      setTimeout(() => G.ui?.notify('You lift the bar off the leaves of the chute and climb out into the yard behind the cămin. The bar stays up: the chute opens from outside now.'), 600);
    });
    // the doorsteps that take something (quest.drops), made once, on the exterior
    for (const [q, def] of Object.entries(QUESTS)) for (const d of def.drops || []) this.makeDrop(q, d);
  }

  // ---------------------------------------------------------------- choosing a road
  onSide(s) {
    const R = ROADS[s];
    if (!R) return;
    if (!Q().state[R.hub]) Q().start(R.hub);
    // the jars that walk at night: every road has to deal with them
    if (!Q().state.borcaneFurate) Q().start('borcaneFurate', { silent: true });
    this.gangRoad();
  }
  // the gang quest of the road, once you know who is behind the jars
  gangRoad() {
    const s = G.fac?.side(), R = ROADS[s];
    if (!R || Q().state[R.gang]) return;
    if (Q().stage('borcaneFurate') >= 60 || Q().isSucceeded('borcaneFurate')) {
      Q().start(R.gang);
      if (Q().isActive('borcaneFurate')) Q().complete('borcaneFurate');
    }
  }
  onQuestDone(id) {
    const r = roadOfQuest(id);
    if (r && id === ROADS[r].gang) { F().gangResolved = r; F().gangOutcome = outcome(id); }
    if (id === 'borcaneFurate') this.gangRoad();
  }

  // ---------------------------------------------------------------- outcomes
  // end a quest of the roads one way or the other: o = 'A' (the road's own) or 'B'
  finish(q, o = 'A') {
    const def = QUESTS[q];
    if (!def || Q().isDone(q)) return false;
    setOutcome(q, o);
    const out = def.outcomes?.[o] || {};
    if (out.flags) Object.assign(F(), out.flags);
    Q().complete(q, { reward: out.reward || def.reward });
    try { out.after?.(); } catch (e) { console.warn(e); }
    return true;
  }
  outcome(q) { return outcome(q); }
  tally(r) { return tally(r); }
  tier(r) { return tier(r); }

  // ---------------------------------------------------------------- the jar gang
  gangActive() { const f = F(); return !f.gangResolved && !f.nightShiftDown; }
  // the small hours of Tuesday and Friday, one to three
  deliveryNow() { const h = hour(), d = wd(); return this.gangActive() && (d === 1 || d === 4) && h >= 1 && h < 3; }
  // the men of the night shift: in the world only while they are behind the cămin
  updateShift() {
    const on = this.deliveryNow();
    for (const e of this.shift) {
      if (on && !e.dead) {
        if (!e.cell) e.spawn();
        if (!e.root.parent && e.cell) e.cell.group.add(e.root);
      } else if (!on && e.cell) {
        if (e.root.parent) e.root.parent.remove(e.root);
        if (e.collider) e.collider.on = false;
        e.removeLoot?.();
        e.aggro = false;
        e.cell = null;
      }
    }
  }
  // you have seen it: the handcart, the chute, the lantern
  sawDelivery(how = 'look') {
    const f = F();
    if (f.sawDelivery26) return;
    f.sawDelivery26 = true;
    G.ui.notify('Behind the cămin, in the dark: a handcart with one bad wheel, two men in bandanas passing jars down the coal chute, one at a time, as if they were bricks — and an old man holding up a lantern and the iron leaf, and counting under his breath. Then the lantern goes out.', 'skill');
    if (!Q().state.borcaneFurate) Q().start('borcaneFurate');
    if (Q().stage('borcaneFurate') < 30) Q().setStage('borcaneFurate', 30);
    void how;
  }
  // the chute, looked at from outside
  hatchLook() {
    const f = F(), st = Q().stage('borcaneFurate');
    if (Q().isActive('borcaneFurate') && st >= 20 && st < 30) {
      f.hatchClue = true;
      G.audio?.play('discover');
      G.ui.notify('The coal chute of the cămin, padlocked from inside. On the concrete step: onion skins, a smear of zacuscă on the iron leaf, and the tracks of a handcart — one wheel straight, one wobbling — coming round from the forest road, going nowhere else. Whatever walks out of the cellars of Borcanu at night walks in here.', 'skill');
      Q().setStage('borcaneFurate', 30);
      return;
    }
    if (f.gangResolved) { G.ui.notify('The coal chute of the cămin, shut. Somebody has nailed a board across it with a note: «NU MAI SE PRIMESC BORCANE.»'); return; }
    G.ui.notify(f.hatchClue ? 'The coal chute, padlocked from inside. Onion skins on the step. The cart comes on Tuesdays and Fridays, in the small hours.' : 'The coal chute of the Căminul Cultural: two iron leaves, «CĂRBUNE» painted on them in 1975, padlocked from inside. The step in front of it is swept. Nobody sweeps the step of a building closed since 2004.');
  }
  // the first time down in the cellar of the cămin
  cellarFirst() {
    F().caminCellarSeen = true;
    if (Q().isActive('borcaneFurate') && Q().stage('borcaneFurate') < 40) Q().setStage('borcaneFurate', 40);
    setTimeout(() => G.ui.notify('The cellar of the cămin. Shelves to the ceiling, and on them hundreds of jars, empty, washed, every one with a strip of paper under the lid: a name and a year. In the corner, crates of full ones. On a table, a lantern, a school register, and a note.'), 900);
  }
  readLabels() {
    const f = F();
    const k = (f.labelIdx = ((f.labelIdx || 0) + 1));
    const pick = [0, 1, 2].map((i) => CAMIN_LABELS[(k * 3 + i * 7) % CAMIN_LABELS.length]);
    f.readJarLabels = true;
    G.ui.notify(`You read the labels on a shelf: «${pick.join('» · «')}». They go on like that, shelf after shelf, in the same careful pencil.`);
  }
  caminTypewriter() {
    G.audio?.play('page');
    G.ui.notify(F().caminReopened ? 'You type «REDESCHIS» on a sheet in the typewriter of the cămin. The Ș is broken here too: it is the same model as the Primărie\'s, bought the same day in 1977, broken the same day in 1989.' : 'A typewriter, a sheet still in it, from May 2004: «PROGRAMUL CĂMINULUI — LUNI: RENOVARE —» and then nothing. You press a key. It types an L, and the bell rings, very small.');
  }
  // Gogu, beaten: he does not die any more; he sits down on the floor of the cave
  goguDown() {
    const f = F();
    if (f.goguBeaten) return;
    f.goguBeaten = true;
    setTimeout(() => G.ui.notify('Gogu does not fall. He sits down — on the floor of his own cave, slowly, like a man arriving at a decision — and puts his club across his knees. «Enough,» he says. «Enough. I am beaten. Talk, if you want to talk.»', 'skill'), 1200);
    this.hideChief();
  }
  hideChief() {
    const c = G.enemies?.find((e) => e.type === 'chief');
    if (c?.dead && c.root.visible) c.root.visible = false;
  }

  // ---------------------------------------------------------------- the gang, settled (the three roads)
  // the honest road, in front of everybody: the meeting of the village in the cămin, Saturday at six
  async gangPnmA() {
    if (Q().stage('caminSatului') !== 30) return;
    const shift = this.shift.filter((s) => !s.dead).length;
    await this.scene({
      title: 'ADUNAREA SATULUI', sub: 'THE CĂMINUL CULTURAL · SATURDAY, SIX IN THE EVENING', hours: 2,
      paras: [
        'The hall of the cămin, swept in an afternoon by Doamna Floarea\'s grandmothers, the chairs out from under their sheets: the village, all of it, and the Mayor at the back, by the door, in case it is about him. Agent-șef Bulă reads out the complaint from the stage, because the stage is the only place in the hall where he can be seen.',
        'Then the Jar Ledger, page by page: every jar lent full of Lucreția Pantelimon\'s zacuscă since 1950, and never given back. The village laughs at the first page. By the fifth it has stopped. Doamna Floarea, at «1983 — six», looks at her hands. Nea Mitică and Nea Tache, at «1998», look at each other, for once without the fence between them.',
        `Gogu stands by the curtain between two gendarmes from Cucuieții, who like a walk in the forest${shift ? ', with Sile and Bebică and the rest of the night shift' : ', with what is left of his boys'}: a month in Cucuieții, says the county, for the record. Moș Pantelimon stands in the front row, ninety-one, in his good jacket, and holds out the key of the cămin. Bulă, who does not know what to do with a key, gives it to you.`,
        'The full jars go back to their owners from the crates of the cellar, one by one, by name. The empty ones stay on their shelves: they are his, the village agrees, without anybody saying so.',
      ],
      after: () => { if (!G.inventory.has('cheieCamin')) G.inventory.add('cheieCamin', 1, { silent: true }); F().pantelimonShamed = true; this.finish('caminSatului', 'A'); },
    });
  }
  // the corrupt road, for the photograph: the Mayor catches the jar thieves
  async gangPlmB() {
    if (Q().stage('depozitul') !== 30) return;
    const home = !!F().nightShiftDown;
    await this.scene({
      title: 'PRIMĂRIA PRINDE HOȚII', sub: home ? 'AT MOȘ PANTELIMON\'S GATE · IN THE MORNING' : 'BEHIND THE CĂMIN · IN THE SMALL HOURS', hours: 1,
      paras: home ? [
        'Eight in the morning, at Moș Pantelimon\'s gate: Agent-șef Bulă in his good cap, the Mayor in his good coat, and Lili of the Liga with the camera of the Șapca. You point at the house. Moș Pantelimon comes out with his shopping bag, for the walk to the shop that takes forty minutes, and stops.',
        'Bulă cannot bring himself to put the handcuffs on a man of ninety-one. The Mayor does it, gently, for the photograph, and holds the old man\'s elbow, for the second photograph.',
        'On Monday the photograph is in the window of the Șapca: PRIMĂRIA PRINDE HOȚII DE BORCANE. The crates of the cellar go to the Șapca too — «evidence», says Doamna Rodica, and puts new labels on the evidence.',
      ] : [
        'Two in the morning, behind the cămin: the handcart, the chute, the lantern — and then a second lantern, Agent-șef Bulă\'s, and the Mayor in a coat over his pyjamas, and Lili of the Liga with the camera of the Șapca. You point.',
        `Sile and Bebică drop a jar each, and run, and are caught by the hedge${this.shift.some((s) => s.dead) ? ' — the one of them still standing' : ''}. Moș Pantelimon does not run. He is ninety-one, in his slippers, and the lantern is still in his hand. Bulă cannot bring himself to put the handcuffs on him. The Mayor does it, gently, for the photograph.`,
        'On Monday the photograph is in the window of the Șapca: PRIMĂRIA PRINDE HOȚII DE BORCANE. The crates of the cellar go to the Șapca too — «evidence», says Doamna Rodica, and puts new labels on the evidence.',
      ],
      after: () => { F().pantelimonArrested = G.clock.abs(); this.finish('depozitul', 'B'); },
    });
  }
  // the third road, the morning after: the jars came home by themselves
  async gangBonA() {
    if (Q().stage('restul') !== 35) return;
    await this.scene({
      title: 'BORCANELE S-AU ÎNTORS', sub: 'BORCANU DE JOS · IN THE MORNING', hours: 0.5,
      paras: [
        'In the morning the village opens its doors and finds, on eight doorsteps, eight jars: each the one that walked out of that cellar, each with a strip of paper under the lid in a careful pencil.',
        'Baba Veta crosses herself three times and once more for the garlic. Nea Tache accuses Nea Mitică of putting a jar on his step to look generous; then he reads the label, and goes inside, and does not come out until lunch. Doamna Floarea holds hers up to the light for a long time, like a pepper.',
        '«They came back by themselves,» Baba Maria tells the square, and the square believes her, because Baba Maria has never been wrong in thirty kilometres. By noon it is a miracle. By the evening it is a tradition.',
        'At the cămin, Moș Pantelimon takes the onions down from the beams of the cellar, and closes his book.',
      ],
      after: () => this.finish('restul', 'A'),
    });
  }
  // a stolen jar, left on its doorstep at night (restul, A)
  leaveJar(s) {
    const h = hour();
    if (!(h >= 22 || h < 5)) { G.ui.notify('Not by daylight. They went at night; they come back at night — from ten to five.'); return false; }
    if (!G.inventory.has('borcanFurat')) return false;
    const w = checkWitness(null);
    if (w) { G.ui.notify(`${w.name} is awake, and looking this way. Not now.`, 'bad'); return false; }
    G.inventory.remove('borcanFurat', 1);
    F().restulLastAt = G.clock.abs();
    G.audio?.play('eatJar');
    G.ui.notify(`You leave the jar on ${s.who}'s doorstep — ${s.what} — and go, without running.`);
    return true;
  }
  nextDoorstep() {
    const s = STOLEN.find((x) => !this.dropped('restul', x.id));
    if (!s) return null;
    const d = (G.world?.doors || []).find((x) => x.lot === s.door || x.interior === s.door);
    return d ? { x: d.pos.x, z: d.pos.z } : null;
  }
  returnedCount() { return this.dropsDone('restul') + (F().restulHanded || 0); }
  // the eight jars appear in the crates of the cellar when the third road needs them
  stockStolen() {
    const f = F();
    if (f.stolenStocked) return;
    f.stolenStocked = true;
    const cur = G.containers['camin:prada'] || [['zacusca', 2], ['onion', 3]];
    G.containers['camin:prada'] = [...cur.filter(([id]) => id !== 'borcanFurat'), ['borcanFurat', 8]];
  }

  // ---------------------------------------------------------------- doorsteps (quest.drops)
  makeDrop(q, d) {
    const ext = this.cell;
    let pos = null;
    if (d.door) { const dr = (G.world?.doors || []).find((x) => x.interior === d.door || x.lot === d.door); if (dr) pos = dr.pos.clone(); }
    if (!pos && d.at) pos = V(d.at.x, G.terrain.getHeight(d.at.x, d.at.z) + 0.8, d.at.z);
    if (!pos) { console.warn('roads: no place for drop', q, d.id); return; }
    addActivator(ext, {
      pos, radius: d.radius ?? 1.1, priority: 0.25,
      verb: d.verb, sub: typeof d.sub === 'function' ? d.sub : () => d.sub,
      cond: () => Q().isActive(q) && (!d.cond || d.cond()) && !F()['drop_' + q + '_' + d.id],
      onUse: () => { if (d.use() !== false) F()['drop_' + q + '_' + d.id] = true; },
    });
  }
  dropped(q, id) { return !!F()['drop_' + q + '_' + id]; }
  dropsDone(q) { return (QUESTS[q]?.drops || []).filter((d) => this.dropped(q, d.id)).length; }

  // ---------------------------------------------------------------- an evening, told as a page
  async scene(o) {
    if (this.inScene) return;
    this.inScene = true;
    try {
      G.ui.closeAll?.();
      G.mode = 'cutscene';
      await G.ui.fadeOut(0.9);
      try { o.before?.(); } catch (e) { console.warn(e); }
      if (o.hours) G.clock.advance(o.hours);
      if (o.place) G.player.teleport(o.place.x, G.terrain.getHeight(o.place.x, o.place.z), o.place.z, o.place.yaw ?? 0);
      G.audio?.play(o.sound || 'cheer');
      G.mode = 'play';
      await new Promise((res) => {
        G.ui.open(new EventScreen({ title: o.title, sub: o.sub, paras: typeof o.paras === 'function' ? o.paras() : o.paras, lines: typeof o.lines === 'function' ? o.lines() : o.lines, linesHead: o.linesHead }, res));
        G.ui.fadeIn(0.6);
      });
      try { o.after?.(); } catch (e) { console.warn(e); }
    } finally {
      this.inScene = false;
      if (G.mode === 'cutscene') G.mode = 'play';
    }
  }

  // ---------------------------------------------------------------- the stages that wait for you (stage.meet)
  inPlace(at) {
    if (!at) return false;
    const c = G.cells.current, Pp = G.player.pos;
    if (at.cell && c?.id !== at.cell) return false;
    if (!at.cell && !c?.exterior) return false;
    if (at.x == null) return true;
    return Math.hypot(Pp.x - at.x, Pp.z - at.z) <= (at.r ?? 12);
  }
  meets() {
    if (this.busy || this.inScene || G.mode !== 'play' || G.ui.top()) return;
    for (const [id, s] of Object.entries(Q().state)) {
      if (s.done) continue;
      const st = QUESTS[id]?.stages?.[s.stage];
      const m = st?.meet;
      if (!m) continue;
      let ok = false;
      try { ok = (!m.when || m.when()) && this.inPlace(typeof m.at === 'function' ? m.at() : m.at); } catch (e) { console.warn(e); }
      if (!ok) continue;
      this.busy = true;
      Promise.resolve().then(() => m.run()).catch((e) => console.warn(e)).finally(() => { this.busy = false; });
      return;
    }
  }

  // ---------------------------------------------------------------- the props that come and go
  prop(id, show, build) {
    let g = this.props[id];
    if (show && !g) {
      g = this.props[id] = build();
      this.cell.group.add(g.group || g);
      signTextures();              // whatever it painted on the sign atlas goes to the GPU
    }
    if (g) {
      const grp = g.group || g;
      grp.visible = !!show;
      if (g.cols) for (const c of g.cols) c.on = !!show;
    }
  }
  syncProps() {
    const f = F();
    if (this.flagsRef !== G.flags) {
      // a load: everything built for the other game goes, and is built again for this one
      this.flagsRef = G.flags;
      for (const g of Object.values(this.props)) { (g.group || g).parent?.remove(g.group || g); if (g.cols) for (const c of g.cols) c.on = false; }
      this.props = {};
    }
    this.prop('sanduStand', !!f.ciorbaStand, () => this.buildStand());
    this.prop('planks', !!f.sanduPlanks && !f.roadPaved, () => this.buildPlanks());
    this.prop('cart', this.deliveryNow(), () => this.buildCart());
    this.prop('plmSticker', !!f.ciorbaStand && !!f.ciorbaPlm, () => this.buildSticker());
    // what the chairs of the two unfinished houses leave on them (world/sitesRoads.js)
    this.prop('p7Full', !!f.p7Done, () => ({ group: p7House(true) }));
    this.prop('p7Roof', !!f.p7Roof && !f.p7Done, () => ({ group: p7House(false) }));
    this.prop('p7Tinel', !!f.p7Tinel, () => ({ group: boardStrip('brick', 'BENEFICIAR: PĂTLĂGEANU CONSTANTIN') }));
    this.prop('p7Yours', !!f.p7Yours && !f.p7Tinel, () => ({ group: boardStrip('brick', 'BENEFICIAR: DIN ORAȘ, ÎNTÂRZIAT') }));
    this.prop('dc4Bank', !!f.dc4Bank, () => ({ group: boardStrip('east', 'BENEFICIAR: BANK-COR S.A.') }));
    this.prop('dc4Yours', !!f.dc4Yours && !f.dc4Bank, () => ({ group: boardStrip('east', 'BENEFICIAR: DIN ORAȘ, ÎNTÂRZIAT') }));
    this.prop('pillarA', !!f.dc4Done, () => ({ group: pillar5(6) }));
    this.prop('pillarB', !!f.dc4Guard && !f.dc4Done, () => ({ group: pillar5(2) }));
    this.prop('pillarBrick', !!f.dc4Pillar && !f.dc4Done && !f.dc4Guard, () => ({ group: pillar5(0) }));
    this.prop('dc4Chair', !!f.dc4Guard, () => ({ group: dc4Chair() }));
    const shut = sapcaShut();
    this.prop('sapcaSunday', shut === 'sunday', () => ({ group: sapcaSign('sunday') }));
    this.prop('sapcaChain', shut === 'chain', () => ({ group: sapcaSign('chain') }));
    syncCaminHall();
  }
  // the PLM's sticker on the sign of Sandu's Ciorbă (questsPlm.js: ciorbaElectorala)
  buildSticker() {
    const { x, z, rot } = SANDU_STAND;
    const y = G.terrain.getHeight(x, z);
    const group = buildPropGroup((W) => {
      W.p.push(x, y, z, rot);
      signAt(W, 'CU SPRIJINUL PLM', 'plm', 0.62, 0.16, 0.3, 1.15, -0.52, { px: 40, back: false });
      W.p.pop();
    });
    return { group };
  }
  buildStand() {
    const { x, z, rot } = SANDU_STAND;
    const y = G.terrain.getHeight(x, z);
    const group = buildPropGroup((W) => {
      const p = W.p;
      p.push(x, y, z, rot);
      P.table(W);
      p.cyl('metal', 0.2, 0.2, 0.08, -0.3, 0.76, 0, { seg: 10, color: 0x3a3a3a });              // the gas ring
      p.cyl('paint', 0.26, 0.2, 0.28, -0.3, 0.84, 0, { seg: 12, color: 0x2c2c2e });             // the ceaun of the Ceaunari
      p.cyl('paint', 0.24, 0.24, 0.02, -0.3, 1.1, 0, { seg: 12, color: 0xc86a2a });             // ciorbă
      for (let i = 0; i < 4; i++) p.cyl('paint', 0.07, 0.05, 0.06, 0.25 + (i % 2) * 0.18, 0.76, -0.12 + Math.floor(i / 2) * 0.22, { seg: 8, color: 0xf0f0ea });
      p.push(0, 0, -0.55, 0);
      signAt(W, 'SANDU\'S CIORBĂ\nCIORBA LUI SANDU\n— RICETTA DI TREVISO —', 'white', 1.3, 0.6, 0, 1.35, 0, { px: 52 });
      p.box('metal', 0.04, 1.4, 0.04, -0.6, 0, -0.03, { color: 0x3a3a3a }); p.box('metal', 0.04, 1.4, 0.04, 0.6, 0, -0.03, { color: 0x3a3a3a });
      p.pop();
      p.pop();
      p.push(x + 1.4, y, z + 0.2, PI_2);
      P.bench(W);
      p.pop();
    });
    const cols = [this.cell.col.addOBB(x, z, 0.62, 0.42, rot, y, y + 0.85), this.cell.col.addOBB(x + 1.4, z + 0.2, 0.3, 0.9, rot, y, y + 0.5)];
    return { group, cols };
  }
  buildPlanks() {
    const group = buildPropGroup((W) => {
      const p = W.p;
      for (let x = 3.4; x < 15.9; x += 2.5) {
        const y = G.terrain.getHeight(x + 1.2, -96);
        p.box('woodH', 2.6, 0.05, 0.3, x + 1.25, y + 0.02, -96 + ((Math.round(x) % 2) ? 0.06 : -0.06), { color: 0x8a6a44, ry: ((Math.round(x * 3) % 3) - 1) * 0.03, cast: false });
      }
    });
    return { group };
  }
  buildCart() {
    const { x, z, rot } = CAMIN_NIGHT.cart;
    const y = G.terrain.getHeight(x, z);
    const group = buildPropGroup((W) => {
      const p = W.p;
      p.push(x, y, z, rot);
      // a handcart: a box on two wheels, two long handles, one wheel that wobbles
      p.box('woodH', 0.95, 0.07, 1.4, 0, 0.42, 0, { color: 0x7a5a38 });
      for (const s of [-1, 1]) p.box('wood', 0.04, 0.3, 1.4, s * 0.47, 0.49, 0, { color: 0x6a4a30 });
      p.box('wood', 0.95, 0.3, 0.04, 0, 0.49, -0.7, { color: 0x6a4a30 });
      for (const s of [-1, 1]) {
        p.cylC('wood', 0.32, 0.32, 0.06, s * 0.55, 0.32, 0.1, { rz: Math.PI / 2, rx: s > 0 ? 0.08 : 0, seg: 10, color: 0x4a3420 });
        p.boxC('wood', 0.05, 0.05, 1.3, s * 0.3, 0.55, 1.2, { rx: -0.25, color: 0x6a4a30, cast: false });
      }
      for (let i = 0; i < 6; i++) P.jarProp(W, -0.25 + (i % 3) * 0.25, 0.49, -0.35 + Math.floor(i / 3) * 0.4, {});
      p.pop();
    });
    // the old man's lantern: a light source of the valley, lit by the delivery nights (the cells' light pool
    // lights it — a PointLight of its own would change the scene's lights, and every shader would compile again)
    const L = CAMIN_NIGHT.lantern;
    if (!this.cell._cartLantern) {
      this.cell._cartLantern = this.cell.addLight(new THREE.Vector3(L.x, G.terrain.getHeight(L.x, L.z) + 1.3, L.z),
        { color: 0xffb060, intensity: 3, distance: 9, flicker: 0.25, on: () => !!G.roads?.deliveryNow?.() });
    }
    return { group, cols: [this.cell.col.addOBB(x, z, 0.55, 0.8, rot, y, y + 0.9)] };
  }

  // ---------------------------------------------------------------- the endings
  // the road's chairs, as the lines of an ending (data/endings.js writes them; story.js shows them)
  chairsReport(r = G.fac?.side()) {
    const R = ROADS[r];
    if (!R) return [];
    return CHAIR_IDS.map((k) => {
      const q = R.chairs[k];
      const o = Q().isSucceeded(q) ? (outcome(q) || 'A') : null;
      return { chair: k, name: CHAIR_NAMES[k], quest: q, o, line: QUESTS[q]?.epilogue?.[o || 'none'] || null };
    });
  }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    if (G.mode === 'title' || G.mode === 'loading') return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.5;
    try {
      this.syncProps();
      this.updateShift();
      this.hideChief();
      const s = G.fac?.side();
      // old saves (and a side chosen before 1.1.0): the road's quests are there all the same
      if (s && ROADS[s] && !Q().state[ROADS[s].hub] && F().introDone) this.onSide(s);
      if (Q().isActive('restul') && !F().stolenStocked) this.stockStolen();
      // you are behind the cămin on a delivery night: you see it, unless they see you first
      if (this.deliveryNow() && G.cells.current?.exterior && !F().sawDelivery26) {
        const Pp = G.player.pos;
        if (Math.hypot(Pp.x - CAMIN_HATCH.x, Pp.z - CAMIN_HATCH.z) < 24) this.sawDelivery('near');
      }
      this.meets();
    } catch (e) { console.warn(e); }
  }
}
installPnmScenes(RoadsSystem);
installPlmScenes(RoadsSystem);
installBonScenes(RoadsSystem);
void NEUTRAL_QUESTS; void stat;
