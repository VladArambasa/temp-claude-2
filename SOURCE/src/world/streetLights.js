// THE STREET LAMPS of Borcanu de Jos: «Iluminat Public», a European project of 2009. A lamp on
// every electricity pole in the village (props.js pole, village.js buildPoles), four lanterns
// round the square and new posts along Ulița Prunilor and Ulița Gardului. They were lit once,
// for eleven minutes, at the inauguration; then the bulbs walked away, one per house, and the
// box by the transformer lost its fuse. Dark ever since — until somebody brings Costel a box
// of bulbs and puts a fuse in the box (data/quests.js: lumini). They are on the county grid,
// not on the communal generator: the houses have power or they do not; the lamps are another
// story.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { ROADS } from './layout.js';
import { addActivator } from '../systems/interaction.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

export const streetLightsOn = () => !!G.flags.streetLights;
// the box of the Iluminat Public, by the transformer behind the generator (its door faces north)
export const LIGHT_BOX = { x: 26.0, z: 38.35, rot: PI };

// ---------------------------------------------------------------- the lamps
// A post of the 2009 project: galvanised steel on a concrete foot, one arm out over the road
// (+z), the lamp head at the end of it.
export function streetLampPost(W, o = {}) {
  const p = W.p, H = o.h ?? 6.4;
  P.groundedPost(W, 'concrete', 0.42, 0.42, 0, 0, 0.32, { color: 0xb0aca2 });
  p.cyl('metal', 0.065, 0.095, H, 0, 0, 0, { seg: 8, color: 0x9ea2a4 });
  p.cyl('metal', 0.1, 0.1, 0.5, 0, 0.9, 0, { seg: 8, color: 0x8a8e90 });                     // the fuse door, at hand height
  p.box('metal', 0.07, 0.07, 1.25, 0, H - 0.22, 0.6, { color: 0x9ea2a4, cast: false });       // the arm
  p.box('metal', 0.05, 0.42, 0.05, 0, H - 0.6, 0.12, { color: 0x9ea2a4, cast: false });       // its brace
  p.box('metal', 0.3, 0.13, 0.62, 0, H - 0.3, 1.32, { color: 0x6c7072, cast: false });        // the head
  p.box('streetLamp', 0.24, 0.035, 0.5, 0, H - 0.325, 1.34, { color: 0xfff0c8, cast: false }); // its glass, underneath
  W.cell.col.addCircle(...xz(W, 0, 0), 0.2, p.world(0, 0, 0).y - 0.5, p.world(0, H, 0).y);
  light(W, 0, H - 0.55, 1.34, { intensity: 8.5, distance: 16 });
}

// The square got four lanterns instead, black, on fluted posts, because it is the square.
export function squareLantern(W) {
  const p = W.p, H = 3.9;
  P.groundedPost(W, 'metal', 0.36, 0.36, 0, 0, 0.42, { color: 0x1c1c1e });
  p.cyl('metal', 0.07, 0.1, H, 0, 0, 0, { seg: 10, color: 0x1e1e20 });
  for (const y of [0.42, 1.2, H - 0.1]) p.cyl('metal', 0.12, 0.12, 0.08, 0, y, 0, { seg: 10, color: 0x2a2a2c, cast: false });
  p.box('metal', 0.34, 0.05, 0.34, 0, H, 0, { color: 0x1e1e20, cast: false });
  p.box('streetLamp', 0.28, 0.46, 0.28, 0, H + 0.05, 0, { color: 0xfff0c8, cast: false });   // the glass
  for (const [x, z] of [[-0.15, -0.15], [0.15, -0.15], [-0.15, 0.15], [0.15, 0.15]]) p.box('metal', 0.03, 0.46, 0.03, x, H + 0.05, z, { color: 0x1e1e20, cast: false });
  p.cone('metal', 0.26, 0.24, 0, H + 0.51, 0, { seg: 4, ry: PI / 4, color: 0x1e1e20, cast: false });
  p.sphere('gold', 0.05, 0, H + 0.8, 0, { color: 0xc8a040, cast: false });
  W.cell.col.addCircle(...xz(W, 0, 0), 0.2, p.world(0, 0, 0).y - 0.5, p.world(0, H + 1, 0).y);
  light(W, 0, H + 0.25, 0, { intensity: 7, distance: 14 });
}

function light(W, x, y, z, o) {
  const lp = W.p.world(x, y, z, new THREE.Vector3());
  W.cell.addLight(lp, { color: 0xffd090, intensity: o.intensity, distance: o.distance, on: streetLightsOn, minor: true });
  W.pools.push(new THREE.Vector3(lp.x, 0, lp.z));
}
function xz(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- the box
// The box of the Iluminat Public: a grey cabinet on a concrete foot, the photocell on a stalk,
// and beside it the blue board of the project.
export function lightingBox(W) {
  const p = W.p;
  P.groundedPost(W, 'concrete', 0.8, 0.45, 0, 0, 0.3, { color: 0xb0aca2 });
  p.box('metalPlate', 0.66, 0.92, 0.32, 0, 0.3, 0, { color: 0x8c9294 });
  p.box('metal', 0.7, 0.04, 0.36, 0, 1.22, 0, { color: 0x7a8082, cast: false });               // the little roof
  p.box('metal', 0.012, 0.86, 0.01, 0, 0.33, 0.165, { color: 0x5a6062, cast: false });        // where the doors meet
  p.box('paint', 0.06, 0.06, 0.02, 0.07, 0.78, 0.17, { color: 0x2a2a2a, cast: false });        // the lock
  p.cyl('metal', 0.012, 0.012, 0.36, 0.25, 1.24, -0.05, { seg: 4, color: 0x5a6062, cast: false });   // the photocell, on its stalk
  p.sphere('glass', 0.035, 0.25, 1.62, -0.05, { color: 0xd8d0b0, cast: false });
  signAt(W, 'ILUMINAT PUBLIC', 'white', 0.5, 0.11, 0, 1.05, 0.165, { px: 36, back: false });
  signAt(W, '⚡ PERICOL', 'danger', 0.22, 0.12, -0.2, 0.55, 0.165, { px: 36, back: false });
  // the board of the project
  p.push(1.05, 0, 0.05, 0);
  for (const s of [-1, 1]) P.groundedPost(W, 'metal', 0.05, 0.05, s * 0.55, 0, 1.75, { color: 0x8a8e90 });
  signAt(W, 'PROIECT FINANȚAT DIN FONDURI EUROPENE\nILUMINAT PUBLIC — BORCANU DE JOS\n40 DE CORPURI DE ILUMINAT · 2009\nVALOARE: SECRETĂ', 'blue', 1.3, 0.72, 0, 1.36, 0.03, { px: 40 });
  p.pop();
  W.cell.col.addBox(...(() => { const a = p.world(-0.4, 0, -0.25), b = p.world(0.4, 0, 0.25); return [Math.min(a.x, b.x), a.y - 0.4, Math.min(a.z, b.z), Math.max(a.x, b.x), a.y + 1.3, Math.max(a.z, b.z)]; })());
}

// ---------------------------------------------------------------- where they stand
// a post beside a road: s metres along it, side +1 on its right (looking along it), -1 its left
function alongRoad(id, s) {
  const R = ROADS.find((r) => r.id === id);
  let rest = s;
  for (let i = 0; i < R.pts.length - 1; i++) {
    const [ax, az] = R.pts[i], [bx, bz] = R.pts[i + 1];
    const L = Math.hypot(bx - ax, bz - az);
    if (rest <= L || i === R.pts.length - 2) {
      const t = Math.min(1, rest / L), dx = (bx - ax) / L, dz = (bz - az) / L;
      return { x: ax + (bx - ax) * t, z: az + (bz - az) * t, dx, dz };
    }
    rest -= L;
  }
  return null;
}
// [road, metres along, side, metres off the middle]
const LANE_POSTS = [
  ['laneSE', 16, -1, 2.7], ['laneSE', 30, 1, 2.7], ['laneSE', 62, -1, 2.7], ['laneSE', 88, -1, 2.7],
  ['laneNW', 14, 1, 2.6], ['laneNW', 36, -1, 2.6], ['laneNW', 62, 1, 2.6], ['laneNW', 88, -1, 2.6],
];
// the four lanterns of the square: by the four roads into it (the north one on the west side of
// the road: the Rodac Trac crosses to the east of the statue, both ways, and sweeps that corner)
const SQUARE_LANTERNS = [[-5.6, -17.8], [-5.3, 17.6], [17.6, 5.3], [-17.6, 5.3]];

export function buildStreetLights(W) {
  const p = W.p;
  for (const [id, s, side, off] of LANE_POSTS) {
    const q = alongRoad(id, s);
    if (!q) continue;
    // (+x is east and -z north, so the right of the way (dx, dz) is (-dz, dx))
    const rx = -q.dz * side, rz = q.dx * side;
    const x = q.x + rx * off, z = q.z + rz * off;
    p.push(x, W.ground(x, z), z, Math.atan2(-rx, -rz));            // the arm (+z) out over the road
    streetLampPost(W);
    p.pop();
  }
  for (const [x, z] of SQUARE_LANTERNS) { p.push(x, W.ground(x, z), z, 0); squareLantern(W); p.pop(); }
  // the box, and what it does
  const B = LIGHT_BOX;
  p.push(B.x, W.ground(B.x, B.z), B.z, B.rot);
  lightingBox(W);
  const front = p.world(0, 0.8, 0.6, new THREE.Vector3());
  p.pop();
  addActivator(W.cell, {
    pos: front, radius: 0.55,
    verb: () => (G.flags.streetLights ? 'Examinează Cutia' : 'Deschide Cutia'),
    sub: 'Iluminat Public · 2009',
    onUse: () => useBox(),
  });
}

function useBox() {
  const ui = G.ui, Q = G.quests;
  if (G.flags.streetLights) {
    ui.notify(G.sky?.state?.night > 0.3 ? 'The lever is up, the fuse is in, the photocell sees the dark: down the main road the lamps are burning, and the moths have found them.' : 'The lever is up and the fuse is in. The photocell sees the sun, so the lamps wait for the evening, like everybody else.');
    return;
  }
  if (!G.inventory.has('cheieIluminat')) {
    G.audio?.play('locked');
    ui.notify('Locked. A sticker on the door: ILUMINAT PUBLIC — PROIECT CU FONDURI EUROPENE, 2009. The key is, according to everybody, «at the Primărie».');
    return;
  }
  if (Q.stage('lumini') < 30) {
    G.audio?.play('unlock');
    ui.notify('Inside: a lever (down), an empty fuse holder, a photocell full of spiders and a 2009 calendar. Costel said it: bulbs first, then the box.');
    return;
  }
  if (!G.inventory.has('sigurantaMare')) {
    ui.notify('The fuse holder is empty. The fuse is on the control panel of the Combinat\'s main hall, under the red button. Do not press the red button.');
    return;
  }
  G.inventory.remove('sigurantaMare', 1);
  G.inventory.remove('cheieIluminat', 1);
  G.flags.streetLights = true;
  G.audio?.play('unlock');
  G.audio?.play('generator', 0.5);
  G.player.shake = Math.max(G.player.shake || 0, 0.25);
  const night = G.sky?.state?.night > 0.3;
  ui.notify(night
    ? 'The fuse goes in with a crunch, the lever goes up with a clunk — and down the main road, one after another, the street lamps of Borcanu de Jos come on, hum, and stay on. Somewhere a dog barks at the light.'
    : 'The fuse goes in with a crunch, the lever goes up with a clunk. Nothing lights: it is day, and the photocell knows. Tonight the street lamps of Borcanu de Jos will be lit — for the second time since 2009.');
  Q.complete('lumini');
}

// ---------------------------------------------------------------- for the exporter (tools/export)
export const STREET_EXPORTS = {
  props: [
    ['street_lamp_post', (W) => streetLampPost(W), 'A street lamp of the Iluminat Public of 2009: galvanised post on a concrete foot, the arm and the lamp head out over the road (+Z); the glass glows with the lamp (night) material'],
    ['street_lantern_square', (W) => squareLantern(W), 'One of the four black lanterns round the square of Borcanu de Jos'],
    ['street_lighting_box', (W) => lightingBox(W), 'The box of the Iluminat Public by the transformer: the cabinet with its photocell, and the blue board of the European project of 2009 (front faces +Z)'],
  ],
};
