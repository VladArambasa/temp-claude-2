// Little scripted moments: the bus that brings you (and the tunnel that comes down behind it),
// Costel's repair, and the night of the Great Boiling.
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { buildPropGroup } from '../world/propgroup.js';
import { busBody } from '../world/props.js';
import { placeAll } from '../entities/spawn.js';
import { CAULDRON } from '../world/hooks.js';
import { StirScreen } from '../ui/screens.js';
import { TUNNEL } from '../world/layout.js';

const wait = (ms) => new Promise((r) => setTimeout(r, ms));

// ---------------------------------------------------------------- the bus
// The bus from town: through the tunnel (world/tunnel.js), over the bridge, up the main road to the
// old stop, where it lets you off; then on through the village and away north.
function makeBus() {
  const g = buildPropGroup((W) => busBody(W, { color: 0xd8c8a0, stripe: 0x3a5a8a }));
  // headlights that show in the dark of the tunnel
  const lamp = new THREE.MeshBasicMaterial({ color: 0xfff2d0 });
  for (const s of [-1, 1]) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(0.3, 0.18), lamp);
    m.position.set(s * 0.9, 0.94, 4.8);
    g.add(m);
  }
  g.userData.introBus = true;
  return g;
}

// the surface under the bus: the deck of the bridge, the cutting and the tunnel are level with the road
function roadY(x, z) {
  const g = G.terrain.getHeight(x, z);
  return z > 186 && z < TUNNEL.voidZ + 2 && Math.abs(x) < 6 ? Math.max(g, TUNNEL.y + 0.03) : g;
}

// A bus moving along a list of waypoints; heading follows the path. It pulls away gently, brakes
// while `hold` is set, and brakes in time to stop at the last waypoint.
class BusMover {
  constructor(group, path, speed) {
    this.g = group; this.path = path; this.i = 1; this.speed = speed; this.v = speed; this.hold = false; this.done = false;
    const [x, z] = path[0];
    group.position.set(x, roadY(x, z), z);
    const [nx, nz] = path[1];
    group.rotation.y = Math.atan2(nx - x, nz - z);
  }
  remaining() {
    const g = this.g;
    let d = Math.hypot(this.path[this.i][0] - g.position.x, this.path[this.i][1] - g.position.z);
    for (let k = this.i; k < this.path.length - 1; k++) d += Math.hypot(this.path[k + 1][0] - this.path[k][0], this.path[k + 1][1] - this.path[k][1]);
    return d;
  }
  update(dt) {
    if (this.done) return;
    const left = this.remaining();
    const brake = this.hold || left < (this.v * this.v) / (2 * 2.6) + 0.3;
    if (brake) this.v = Math.max(this.hold ? 0 : Math.min(this.v, 1.2), this.v - dt * (this.hold ? 7 : 2.6));
    else this.v = Math.min(this.speed, this.v + dt * 3);
    if (left < 0.25) { this.done = true; return; }
    if (this.v <= 0) return;
    const g = this.g;
    let [tx, tz] = this.path[this.i];
    let dx = tx - g.position.x, dz = tz - g.position.z, d = Math.hypot(dx, dz);
    if (d < 0.6 && this.i < this.path.length - 1) { this.i++; [tx, tz] = this.path[this.i]; dx = tx - g.position.x; dz = tz - g.position.z; d = Math.hypot(dx, dz); }
    if (d < 1e-4) return;
    const step = Math.min(d, this.v * dt);
    g.position.x += dx / d * step; g.position.z += dz / d * step;
    g.position.y = roadY(g.position.x, g.position.z) + Math.sin(G.time * 13) * 0.025;
    if (d > 0.3) {
      const want = Math.atan2(dx, dz);
      let dy = want - g.rotation.y; while (dy > Math.PI) dy -= Math.PI * 2; while (dy < -Math.PI) dy += Math.PI * 2;
      g.rotation.y += dy * Math.min(1, dt * 2.5);
    }
    g.rotation.z = Math.sin(G.time * 7.1) * 0.012 * Math.min(1, this.v / 4);
  }
}

// out of the tunnel, over the bridge and up the main road to the stop (clear of the posts and
// fences: tests/vehicles.js sweeps it), and from the stop on through the square and away north,
// on the lines the Rodac Trac drives
const ARRIVE = [[1.8, 245], [1.8, 200], [2.3, 186], [2.3, 160], [2.5, 147], [3.4, 139.5], [4.3, 135], [4.3, 131.6]];
const DEPART = [[4.3, 131.6], [2.6, 127.2], [1.7, 121], [1.4, 112], [1.4, 26.5], [2.2, 21.3], [3.6, 18.7], [5.2, 16.2], [6.6, 13.5], [7.2, 10.6], [7.2, -7.4], [7.1, -10.4], [6.3, -13.3], [4.8, -15.9], [3.2, -18.4], [2, -21.1], [1.6, -24.1], [1.6, -75]];
export const INTRO_BUS = { ARRIVE, DEPART };
const CHICKEN = { x0: -6, x1: 7.6, z: 164, v: 2.2 };

// The whole ride, for the first arrival and for the ride back from the hospital. lines: what the
// driver says when the bus comes out of the tunnel, when the tunnel comes down behind it, while the
// chicken crosses, after it, and at the stop (each in turn, never over one another). Resolves once
// you are standing at the stop and the bus is pulling away.
// o.fromRubble: the ride back from the hospital, which starts on the valley side of the heap (the
// tunnel stays down: you came over it on the Salvarea's stretcher; world/tunnel.js)
async function busRide(lines, o = {}) {
  const ui = G.ui, P = G.player, cam = G.camera;
  G.mode = 'cutscene';
  ui.cinematic(true);
  if (!o.fromRubble) G.tunnel?.open();
  const bus = makeBus();
  G.scene.add(bus);
  const mover = new BusMover(bus, o.fromRubble ? [[1.8, 214.5], ...ARRIVE.slice(1)] : ARRIVE, 9);
  // a chicken with right of way
  const chicken = makeChicken();
  chicken.position.set(CHICKEN.x0, G.terrain.getHeight(CHICKEN.x0, CHICKEN.z), CHICKEN.z);
  chicken.rotation.y = Math.PI / 2;
  G.scene.add(chicken);
  // the driver's lines, one after another
  const said = [];
  let sayT = 0;
  const say = (l) => { if (l) said.push(...(Array.isArray(l[0]) ? l : [l])); };
  const ev = { out: false, fall: false, chicken: false, held: false, after: false };
  const tmp = new THREE.Vector3(), tgt = new THREE.Vector3(), mouth = new THREE.Vector3(0.6, TUNNEL.y + 3.6, TUNNEL.z);
  const gy = (x, z) => G.terrain.getHeight(x, z);
  const smooth = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
  G.cutsceneUpdater = {
    update(dt) {
      const bp = bus.position;
      // the chicken steps out as the bus comes up the road, and the bus waits until it is across
      if (!ev.chicken && bp.z < 186) ev.chicken = true;
      if (ev.chicken && chicken.position.x < CHICKEN.x1) {
        chicken.position.x = Math.min(CHICKEN.x1, chicken.position.x + dt * CHICKEN.v);
        chicken.position.y = gy(chicken.position.x, CHICKEN.z) + Math.abs(Math.sin(G.time * 14)) * 0.05;
        if (Math.random() < dt * 1.5) G.audio?.play('cluck');
      }
      mover.hold = ev.chicken && chicken.position.x < 4.4 && bp.z < 179.5;
      if (mover.hold && !ev.held) { ev.held = true; say(lines.chicken); }
      if (ev.held && !mover.hold && !ev.after) { ev.after = true; say(lines.after); }
      mover.update(dt);
      // out of the tunnel; and behind the bus, down it comes
      if (!ev.out && bp.z < TUNNEL.z + 2) { ev.out = true; say(lines.out); }
      if (!ev.fall && bp.z < 213) { ev.fall = true; if (!o.fromRubble) G.tunnel?.collapse(true); say(lines.fall); }
      sayT -= dt;
      if (sayT <= 0 && said.length) { const [who, text, d] = said.shift(); ui.subtitle(who, text, d); sayT = d; }
      // four set-ups: the bridge, the roadside with the chicken, chasing the bus, and the stop
      if (bp.z > 194) {
        cam.position.set(-3.2, TUNNEL.y + 1.55, 191.2);
        const w = smooth(228, 200, bp.z) * 0.8;
        tgt.set(bp.x, bp.y + 1.8, bp.z).lerp(mouth, 1 - w);
        const sh = G.tunnel?.shake || 0;
        if (sh > 0) cam.position.add(tmp.set(Math.random() - 0.5, Math.random() - 0.5, Math.random() - 0.5).multiplyScalar(0.22 * sh));
      } else if (bp.z > 150) {
        // low by the verge, a few steps short of where the chicken crosses
        cam.position.set(-3.0, gy(-3.0, 160.6) + 1.3, 160.6);
        tgt.set(bp.x, bp.y + 1.4, bp.z);
      } else if (bp.z > 138) {
        tmp.set(3.2, 3.4, -9.5).applyEuler(bus.rotation).add(bp);
        cam.position.lerp(tmp, Math.min(1, dt * 2.5));
        tgt.set(0, 1.4, 12).applyEuler(bus.rotation).add(bp);
      } else {
        // up the road from the stop: the bus, the shelter and Vasile's corner
        cam.position.set(-1.0, gy(-1.0, 116.5) + 1.75, 116.5);
        tgt.set(bp.x + 0.6, bp.y + 1.5, bp.z + 0.4);
      }
      cam.up.set(0, 1, 0);
      cam.lookAt(tgt);
    },
  };
  G.audio?.setMusic('none');
  G.audio?.play('busEngine');
  ui.setLocation(lines.location);
  await ui.fadeIn(1.2);
  // wait for arrival
  while (!mover.done) await wait(100);
  G.audio?.play('busBrake');
  G.audio?.play('busDoor');
  said.length = 0; sayT = 0;
  say(lines.stop);
  const total = (Array.isArray(lines.stop[0]) ? lines.stop : [lines.stop]).reduce((a, l) => a + l[2], 0);
  await wait(total * 1000 - 600);
  await ui.fadeOut(0.6);
  ui.cinematic(false);
  // step off, facing Vasile; the bus leaves
  const v = G.npcById('vasile');
  const px = 6.4, pz = 128.6;
  const yaw = v ? Math.atan2(-(v.pos.x - px), -(v.pos.z - pz)) : 0.05;
  P.teleport(px, G.terrain.getHeight(px, pz), pz, yaw);
  G.camera.rotation.set(0, yaw, 0, 'YXZ');
  G.cutsceneUpdater = null;
  G.scene.remove(chicken);
  G.tunnel?.collapse(false);
  const leave = new BusMover(bus, DEPART, 10);
  leave.v = 0;
  G.cells.current.updaters.push({
    t: 0,
    update(dt) {
      if (!bus.parent) return;
      leave.update(dt);
      this.t += dt;
      if (leave.done || this.t > 50) G.scene.remove(bus);
    },
  });
}

export async function playIntro() {
  const ui = G.ui;
  await busRide({
    location: 'Undeva în România. Toamnă.',
    out: ['Driver', 'Borcanu de Jos. Nobody gets off at Borcanu de Jos.', 2.8],
    fall: ['Driver', 'Did you hear that? That was the tunnel. They emptied it on Monday.', 3.8],
    chicken: ['Driver', 'The chicken has right of way. It is in the constitution.', 3.6],
    after: ['Driver', 'Three years they dug. It lasted one bus. Ours.', 3.4],
    stop: [['Driver', 'Well? This is you. The return bus is at 17:40. Theoretically.', 3.6], ['Driver', '…When they empty the tunnel.', 2.6]],
  });
  G.mode = 'play';
  ui.showHud(true);
  G.audio?.setMusic('explore');
  await ui.fadeIn(0.8);
  G.flags.introBus = true;
  G.achieve('arrived');
  G.ui.relock();
  setTimeout(() => { const v = G.npcById('vasile'); v?.say('Hey. You. Off the bus. Come here.', { force: true }); }, 1800);
  setTimeout(() => G.ui.notify('Press <span class="keycap">E</span> to talk to people, open doors and take things.'), 4500);
  events.emit('intro:done');
}

// Back from the Spitalul Municipal in Cucuieții din Deal: the town's Salvarea to the far side of the
// heap, the stretcher over it (over the rubble, only stretchers), and on this side the same bus, the
// same driver and the same chicken: the bus that brought you is stuck on the valley side since the
// tunnel came down behind it, and drives the ones who come back from the heap to the Autogara.
export async function busBack() {
  const ui = G.ui;
  G.mode = 'cutscene';
  ui.closeAll();
  await ui.fadeOut(0.6);
  ui.showHud(false);
  placeAll(true);
  G.cells.activate('exterior', { x: 2.3, z: 196, yaw: 0 });
  await busRide({
    location: 'Tunelul Borcanu · partea dinspre sat',
    out: ['Driver', 'Over the rubble on the stretcher, and into my bus. Sit. Everybody comes back the same way: lying down, then sitting.', 4.0],
    fall: ['Driver', 'Me, they cannot carry: I am a bus. I brought you in, the tunnel came down behind us, and since then I live on this side. I drive the ones who come back.', 5.0],
    chicken: ['Driver', 'The same chicken. It still has right of way. Now it also has a pension.', 3.8],
    stop: [['Driver', 'Borcanu de Jos. Mind the step. And the geese. And whatever it was that sent you to the hospital.', 3.8]],
  }, { fromRubble: true });
  G.mode = 'play';
  ui.showHud(true);
  G.audio?.setMusic('explore');
  await ui.fadeIn(0.8);
  G.ui.relock();
  ui.setLocation('Autogara Rodac Trac');
  setTimeout(() => G.npcById('vasile')?.say(['Back from town? With a bandage? Everyone comes back from town with a bandage.', 'You again. Late again. From the hospital, this time.'][Math.floor(Math.random() * 2)], { force: true }), 2200);
  events.emit('hospital:back', {});
  setTimeout(() => G.game?.autoSave?.('back', true), 2500);
}

function makeChicken() {
  return buildPropGroup((W) => {
    const p = W.p;
    p.sphere('paint', 0.16, 0, 0.25, 0, { sx: 1, sy: 0.85, sz: 1.3, color: 0xf2eee4 });
    p.sphere('paint', 0.08, 0, 0.45, 0.13, { color: 0xf2eee4 });
    p.box('paint', 0.03, 0.05, 0.05, 0, 0.53, 0.14, { color: 0xc82a1a });
    p.cone('paint', 0.025, 0.06, 0, 0.44, 0.22, { rx: Math.PI / 2, color: 0xe0a020, seg: 4 });
    for (const s of [-1, 1]) p.box('paint', 0.015, 0.16, 0.015, s * 0.06, 0, 0, { color: 0xe0a020 });
  });
}

// ---------------------------------------------------------------- Costel repairs the generator
export function setupGeneratorRepair() {
  events.on('generator:fix', async () => {
    const ui = G.ui;
    G.quests.setStage('generator', 30);
    G.mode = 'cutscene';
    await ui.fadeOut(0.5);
    G.flags.costelGenUntil = G.clock.abs() + 1.2;
    G.clock.advance(0.5);
    placeAll(false);
    const c = G.npcById('costel');
    if (c) c.applySlot(c.slotFor(G.clock.hours), true);
    const gen = G.world.generator;
    const px = gen.front.x + 2.6, pz = gen.front.z - 1.4;
    G.player.teleport(px, G.terrain.getHeight(px, pz), pz, Math.atan2(-(gen.pos.x - px), -(gen.pos.z - pz)));
    G.mode = 'play';
    await ui.fadeIn(0.6);
    c?.say('Wire… here. More wire… here. And now: the cigarette.', { force: true });
    await wait(4200);
    c?.say('You never light it. You just hold it near the generator. Respectfully.', { force: true });
    await wait(4200);
    G.audio?.play('generator');
    G.player.shake = 0.3;
    G.quests.complete('generator');
    await wait(1500);
    c?.say('Done. If it breaks: wire. If it does not break: also wire.', { force: true });
    await wait(5000);
    G.npcById('gica')?.say('…For now. They will find a new way. They always do.', { force: true });
  });
}

// ---------------------------------------------------------------- the Great Boiling
export function boilingTime() {
  const h = G.clock.hours;
  return h >= 19.5 || h < 2.5;
}

export async function gatherForBoiling() {
  if (G.flags.boilingGathered) return;
  const ui = G.ui;
  G.mode = 'cutscene';
  await ui.fadeOut(0.6);
  G.flags.boilingGathered = true;
  G.flags.cauldronLit = true;
  placeAll(true);
  G.quests.setStage('boiling', 20);
  G.mode = 'play';
  G.audio?.setMusic('boiling');
  await ui.fadeIn(0.8);
  ui.notify(G.flags.statut1931
    ? 'The village has gathered around the cauldron: thirteen people, a man from the city, a yellow tricycle and, behind a long table with a white cloth, the seven elders of the guilds. Doamna Rodica has brought her own cauldron, and the Mayor.'
    : 'The village has gathered around the cauldron. Thirteen people, a man from the city, a yellow tricycle — and the jury of 1947: the Mayor, his wife, the police, the priest and the bank.');
  setTimeout(() => G.npcById('floarea')?.say('There you are. On time, for once. Come. Come here.', { force: true }), 1500);
}

export function setupBoiling() {
  events.on('boiling:stir', () => {
    G.quests.setStage('boiling', 30);
    const P = G.player;
    const x = CAULDRON.x - 1.55, z = CAULDRON.z;
    P.teleport(x, G.terrain.getHeight(x, z), z, -Math.PI / 2);
    P.pitch = -0.55;
    P.lookFrozen = true;
    // then the elders taste, and vote (systems/story.js): the Golden Cauldron, the Pătlăgeni again,
    // or, by Article 7, the whole thing again tomorrow night
    G.ui.open(new StirScreen(() => {
      P.lookFrozen = false;
      G.story?.afterStir();
    }));
  });
}

// The Boiling happens on the day that is set (Doamna Floarea's, or the Mayor's: systems/story.js),
// from sunset to half past two in the night; whoever does not come, does not stir.
function boilingNight() {
  const bd = G.flags.boilingDay, d = G.clock.day, h = G.clock.hours;
  return !!bd && ((d === bd && h >= 19.5) || (d === bd + 1 && h < 2.5));
}
export function updateBoiling() {
  let st = G.quests.stage('boiling');
  const bd = G.flags.boilingDay;
  // gathered, and nobody stirred: when the night is over the village goes home, and Floarea (or the
  // Mayor) sees about another date — nobody stands at the cauldron for ever
  const over = bd && (G.clock.day > bd + 1 || (G.clock.day === bd + 1 && G.clock.hours >= 2.5));
  if (st === 20 && G.flags.boilingGathered && !G.flags.boilingParty && over) {
    G.flags.boilingGathered = false;
    G.flags.cauldronLit = false;
    const s = G.quests.state.boiling;
    if (s) { s.stage = 12; s.log?.push?.(12); }
    st = 12;
    G.audio?.setMusic(null);
    placeAll(true);
  }
  if (st === 12 && bd && G.cells.current?.exterior && G.mode === 'play') {
    const d = Math.hypot(G.player.pos.x - CAULDRON.x, G.player.pos.z - CAULDRON.z);
    if (boilingNight() && d < 34) gatherForBoiling();
    else if (!boilingNight() && d < 20 && !G.flags.boilingEarlyHint && G.clock.day <= bd) { G.flags.boilingEarlyHint = true; G.ui.notify(`The cauldron waits in the square. The Boiling begins after sunset${G.clock.day === bd ? '' : ', on the day that was set'}. You could wait (press <span class="keycap">T</span>).`); }
  }
  // nobody came: Floarea waits until half past two, then puts the fire out
  if (st === 12 && bd && !G.flags.boilingGathered && (G.clock.day > bd + 1 || (G.clock.day === bd + 1 && G.clock.hours >= 2.5))) {
    G.flags.boilingDay = 0;
    G.flags.boilingEarlyHint = false;
    if (G.flags.boilingBy === 'primar' || G.fac?.side() === 'plm') {
      // the Mayor's Boiling: he does not wait for anybody twice, but he does not cancel either
      G.ui.notify('The cauldron waited in the square until half past two, and so did the Mayor\'s household, in their good clothes. «Tomorrow night, then,» says the Mayor, «by the Statute of 1947.» The Pătlăgeni do not lose a Boiling by default; they win it.', 'bad');
      G.flags.boilingBy = null;
      setTimeout(() => G.story?.setBoiling('primar'), 3500);
      return;
    }
    G.ui.notify('Doamna Floarea waited at the cauldron until half past two in the night, with the whole village and seven elders. Then she put the fire out with one bucket. Ask her, carefully, for another date.', 'bad');
    G.rep.floarea = (G.rep.floarea || 0) - 5;
  }
  // the party ends around midnight
  if (G.flags.boilingParty && (G.clock.hours >= 23.5 || (G.clock.hours >= 3 && G.clock.hours < 19))) {
    G.flags.boilingGathered = false;
    G.flags.boilingParty = false;
    G.flags.cauldronLit = false;
    G.audio?.setMusic(null);
  }
  // if the player left halfway through stirring, let them come back to it
  if (st === 30 && !G.ui.isOpen('stir') && G.mode === 'play') G.quests.state.boiling.stage = 20;
}
