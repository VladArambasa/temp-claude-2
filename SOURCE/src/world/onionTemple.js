// THE TEMPLE OF THE ONION. Under Dr. Ceapă's tower, down a ladder from a trapdoor under the rug:
// a round cellar of old brick where the Brotherhood of the Onion (Frăția Cepei) meets on Thursdays
// at midnight — Dr. Ceapă, the Great Peeler; Nea Gică; Moș Pantelimon; Baba Veta — round the Great
// Onion, eleven layers of painted canvas on a frame, lit from inside. Founded in 1948 by the men of
// Ion Borcănescu, who were not allowed to say his name, so they said «onion» instead: layers, and
// at the centre, the truth. Behind the Great Onion, in a niche, they have kept two things since 1947:
// the old key of the tunnel to the plateau, and a second copy of the Statute of 1931.
import * as THREE from 'three';
import { G } from '../game.js';
import { mkCell, room } from './interiors.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { addActivator, addLoadDoor } from '../systems/interaction.js';
import { events } from '../engine/events.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// where you come down the ladder (and where the hatch is in the tower above)
export const TEMPLE = { ladder: { x: 0, z: 3.6 }, hatchTower: { x: -0.9, z: 1.9 } };
// where the brothers stand on Thursday night, round the Onion (x, z, facing the Onion)
export const TEMPLE_SPOTS = { ceapa: [0, -2.2], gica: [-2.0, -0.6], pantelimon: [2.0, -0.6], veta: [-1.1, 0.8] };
export const ONION = { x: 0, z: -3.6 };

// Thursday, from half past eleven to a quarter to one (the night of Thursday into Friday)
export function ritualNow() {
  const C = G.clock;
  if (!C) return false;
  const h = C.hours, wd = C.day % 7;            // day 1 is a Tuesday: Thursday is day % 7 === 3
  return (wd === 3 && h >= 23.5) || (wd === 4 && h < 0.75);
}
// may you go down? (on Thursday night, if you were asked; any time, once you are a brother; with
// Dr. Ceapă's leave, to fetch the copy of the statute: dialoguesStoryAdd.js, until it is in the bag)
export function hatchOpen() {
  const F0 = G.flags;
  if (F0.cepariInitiated || F0.templeOpen) return true;
  return !!F0.cepariInvited && ritualNow();
}

// the Great Onion: eleven layers, the outer ones cut away on one side so you see in
export function greatOnion(W, r = 1.2) {
  const p = W.p;
  const cols = [0xc8964a, 0xd8a65a, 0xe0b46a, 0xe8c27a, 0xecd08e, 0xf0dca4, 0xf2e4b8, 0xf4ead0, 0xf6f0de, 0xf8f4e8, 0xfaf8f0];
  for (let i = 0; i < 11; i++) {
    const k = 1 - i * 0.085;
    const g = new THREE.SphereGeometry(r * k, 14, 10, 0.3 + i * 0.07, PI * 2 - 0.6 - i * 0.14, 0.15, PI - 0.25);
    p.geo('paint', g, 0, r * 1.05, 0, { color: cols[i], sy: 1.12, cast: i === 0 });
  }
  p.sphere('lamp', r * 0.12, 0, r * 1.05, 0, { color: 0xfff2c0, cast: false });              // the centre: a light
  p.cone('paint', r * 0.22, r * 0.7, 0, r * 2.15, 0, { seg: 8, color: 0xb88440 });            // the neck of the onion
  for (let i = 0; i < 9; i++) p.cyl('paint', 0.012, 0.004, 0.35, Math.cos(i * 0.7) * 0.25, 0.05, Math.sin(i * 0.7) * 0.25, { seg: 3, rz: Math.cos(i) * 0.5, color: 0xe8e0c8, cast: false }); // roots
}

let registered = false;
export function registerOnionTemple(cells) {
  if (registered) return;
  registered = true;
  cells.register(mkCell('onion_temple', 'Templul Cepei', { owner: 'ceapa', env: { ambient: 0xc8a878, ground: 0x2a1a10, intensity: 0.85, fog: 0x0a0604, fogDensity: 0.03 }, surface: 'stone', ambience: 'cave', music: 'tower' }, (W, cell) => {
    const p = W.p;
    // a round brick cellar (drawn as a ring of wall pieces), a vaulted ceiling
    const R = 5.0, h = 3.3;
    room(W, { x0: -R, z0: -R, x1: R, z1: R, h, wall: 'brick', wallColor: 0x9a6a4a, floor: 'cobble', floorTm: 1.2, ceil: 'brick', ceilColor: 0x7a5a40, skip: ['N', 'S', 'E', 'W'] });
    for (let i = 0; i < 16; i++) {
      const a = (i + 0.5) / 16 * PI * 2, L = 2 * R * Math.tan(PI / 16) + 0.06;
      p.push(Math.sin(a) * (R + 0.1), 0, Math.cos(a) * (R + 0.1), a);
      p.box('brick', L, h, 0.25, 0, 0, 0, { color: 0x9a6a4a, tm: 1.4, cast: false });
      p.pop();
      cell.col.addOBB(Math.sin(a) * (R + 0.1), Math.cos(a) * (R + 0.1), L / 2, 0.13, a, 0, h);
    }
    for (let i = 0; i < 8; i++) { const a = i / 8 * PI * 2; p.boxC('wood', 0.16, 0.16, R * 2, 0, h - 0.1, 0, { ry: a, color: 0x4a2a14, cast: false }); }
    // the Great Onion on its plinth, at the north
    p.push(ONION.x, 0, ONION.z, 0);
    p.cyl('stoneWall', 0.95, 1.05, 0.45, 0, 0, 0, { seg: 12, color: 0xb8b0a0, col: true });
    p.push(0, 0.45, 0, 0); greatOnion(W, 1.0); p.pop();
    p.pop();
    cell.addLight(V(ONION.x, 1.6, ONION.z + 0.4), { color: 0xffd890, intensity: 8, distance: 9, flicker: 0.15 });
    signAt(W, 'CEAPA = CEAPA + (CEAPA − 1)', 'stone', 2.4, 0.3, 0, 0.5, ONION.z + 1.1, { px: 40, back: false });
    // the niche behind it: the key, and the copy
    p.push(0, 0, -R + 0.15, 0);
    p.box('stoneWall', 1.2, 1.1, 0.3, 0, 1.0, 0, { color: 0x5a4a3a, cast: false });
    p.box('metal', 0.06, 0.3, 0.02, -0.2, 1.4, 0.17, { color: 0x3a3a38, cast: false });
    p.box('paint', 0.3, 0.4, 0.02, 0.25, 1.25, 0.17, { color: 0xe8dcb8, cast: false });
    p.pop();
    addActivator(cell, {
      pos: V(0, 1.4, -R + 0.5), radius: 0.6, verb: 'Nișa din spatele Cepei', sub: () => (G.flags.cepariInitiated ? 'Cheia și Statutul' : G.flags.templeOpen && !G.flags.tookStatuteCopy ? 'Statutul, cu voia Dr. Ceapă' : 'Nu ești frate'),
      onUse() {
        if (!G.flags.cepariInitiated) {
          // with Dr. Ceapă's leave: the copy of the Statute, and only that (then the trapdoor is bolted again)
          if (G.flags.templeOpen && G.flags.statutBurned && !G.flags.tookStatuteCopy) {
            G.inventory.add('statut1931', 1); G.flags.tookStatuteCopy = true; G.flags.templeOpen = false;
            G.ui.notify('You take the folded paper, and only the paper: the Statute of 1931, copied in a careful hand and stamped by a Primărie that no longer exists. The iron key stays on its nail. Not yours, not yet.');
            events.emit('temple:niche', {});
            return;
          }
          G.ui.notify('Behind the Great Onion, a niche: an iron key on a nail and a folded paper. Somebody coughs behind you, meaningfully. They are not yours to take — not yet.');
          return;
        }
        let got = false;
        if (!G.inventory.has('cheieTunel') && !G.flags.tookTunnelKey) { G.inventory.add('cheieTunel', 1); G.flags.tookTunnelKey = true; got = true; }
        if (G.flags.statutBurned && !G.flags.tookStatuteCopy) { G.inventory.add('statut1931', 1); G.flags.tookStatuteCopy = true; got = true; }
        if (!got) G.ui.notify('The nail where the key hung, the shape of the paper in the dust. The Brotherhood trusts you with the rest of the silence.');
        events.emit('temple:niche', {});
      },
    });
    // CEAPĂ (PLÂNGE) x1 ...... 3.00 — the receipt of prophecy (data/questsBon.js: «Three Tears»)
    addActivator(cell, {
      pos: V(ONION.x, 1.0, ONION.z + 1.15), radius: 0.7, priority: 0.3, verb: 'Taie Ceapa cea Mare', sub: 'Trei lacrimi',
      cond: () => G.quests?.stage('lacrimi') === 20 && !G.flags.onionWept,
      onUse() {
        G.flags.onionWept = true;
        G.inventory.add('lacrimiCeapa', 1, { silent: true });
        G.audio?.play('slap');
        G.player.shake = Math.max(G.player.shake || 0, 0.25);
        G.ui.notify('You cut into the eleventh layer of the Great Onion. It does not weep. You do: one tear, two, three — and Dr. Ceapă, who has been standing behind you all along, catches each of them in a little bottle. «Three point zero zero,» he says. «The receipt is never wrong.»', 'skill');
        G.npcById?.('ceapa')?.say('CEAPA = CEAPA + (CEAPA − 1). And now you understand the formula. Nobody understands the formula. Go.', { force: true, dur: 7 });
      },
    });
    // the benches in a half ring, facing the Onion
    for (let i = 0; i < 5; i++) {
      const a = PI * (0.18 + i * 0.16), x = Math.cos(a) * 2.9, z = Math.sin(a) * 2.9 - 0.4;
      p.push(x, 0, z, Math.atan2(-x, -(z - ONION.z)) + PI);
      p.box('wood', 1.2, 0.45, 0.4, 0, 0, 0, { color: 0x6a4a2a, col: true });
      p.pop();
    }
    // braids of onions hanging, candles in the wall, the robes on their pegs
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * PI * 2 + 0.2, x = Math.sin(a) * (R - 0.25), z = Math.cos(a) * (R - 0.25);
      if (z < -3.5 && Math.abs(x) < 1.5) continue;
      if (z > 3 && Math.abs(x) < 1.2) continue;
      for (let k = 0; k < 6; k++) p.sphere('paint', 0.07, x, 2.6 - k * 0.16, z, { color: k % 2 ? 0xc8964a : 0xb8843a, cast: false });
      p.box('paint', 0.04, 0.06, 0.04, x * 0.98, 1.6, z * 0.98, { color: 0xe8d8a0, cast: false });
      p.cyl('candle', 0.02, 0.02, 0.16, x * 0.97, 1.66, z * 0.97, { seg: 5, color: 0xfff8e0, cast: false });
      if (i % 3 === 0) cell.addLight(V(x * 0.9, 1.9, z * 0.9), { color: 0xffb860, intensity: 2.2, distance: 5, flicker: 0.3 });
    }
    for (let i = 0; i < 4; i++) { const x = 3.4 + i * 0.0, z = -1.6 + i * 0.6; p.box('cloth', 0.5, 1.25, 0.12, x, 0.55, z, { ry: PI / 2, color: 0xc8a66a, cast: false }); }
    signAt(W, 'FRĂȚIA CEPEI\n1948', 'stone', 1.0, 0.45, -3.7, 2.2, 2.6, { px: 40, back: false, ry: PI / 2 + 0.6 });
    // the ladder up, and the hatch over it
    p.push(TEMPLE.ladder.x, 0, TEMPLE.ladder.z + 0.8, PI);
    for (let i = 0; i < 7; i++) p.box('wood', 0.62, 0.05, 0.05, 0, 0.35 + i * 0.42, 0, { color: 0x6a5038 });
    for (const s of [-1, 1]) p.box('wood', 0.05, h, 0.05, s * 0.3, 0, 0, { color: 0x6a5038 });
    p.pop();
    addLoadDoor(cell, {
      pos: V(TEMPLE.ladder.x, 1.4, TEMPLE.ladder.z + 0.7), target: 'tower_ceapa', name: 'Turnul Doctorului Ceapă', verb: 'Urcă pe scară',
      spawn: { x: TEMPLE.hatchTower.x, z: TEMPLE.hatchTower.z - 0.7, yaw: 0 },
    });
    cell.spawns.ladder = { x: TEMPLE.ladder.x, z: TEMPLE.ladder.z - 0.3, yaw: 0 };
    F.ceilingBulb(W, 0, h, 0.6, { intensity: 0.01 });
  }));
}

// The trapdoor in the tower above (called when the tower's room is built: world/storyHooks.js)
export function towerHatch(W, cell) {
  const p = W.p;
  const { x, z } = TEMPLE.hatchTower;
  p.box('wood', 0.95, 0.03, 0.95, x, 0.0, z, { color: 0x5a3a20, cast: false });
  p.box('metal', 0.3, 0.03, 0.04, x, 0.03, z + 0.3, { color: 0x3a3a38, cast: false });
  p.box('carpet', 1.3, 0.012, 1.1, x + 0.55, 0.004, z, { color: 0xffffff, ry: 0.15, cast: false });
  addLoadDoor(cell, {
    pos: V(x, 0.3, z), radius: 0.6, target: 'onion_temple', name: 'Templul Cepei', verb: 'Coboară prin trapă',
    spawn: { x: TEMPLE.ladder.x, z: TEMPLE.ladder.z - 0.3, yaw: 0 },
    locked: Object.assign(() => !hatchOpen(), { msg: 'A trapdoor under the rug, bolted from below. Through the crack: candlelight, and a smell of onions so strong your eyes water. On Thursday nights, somebody says, it opens.' }),
    onLocked: () => { G.flags.sawTrapdoor = true; events.emit('temple:hatchLocked', {}); },
  });
}

export const TEMPLE_EXPORTS = {
  props: [['great_onion', (W) => greatOnion(W, 1.0), 'The Great Onion of the Brotherhood of the Onion: eleven painted layers on a frame, cut open on one side, lit from the centre (2.3 m tall)']],
};
