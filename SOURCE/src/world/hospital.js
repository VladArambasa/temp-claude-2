// SPITALUL MUNICIPAL, SALONUL 4. Where the Salvarea takes whoever it picks up from the ground in
// the valley: forty-seven kilometres away, in Cucuieții din Deal. The tunnel is down, and over the
// rubble the gendarmes let nothing through but the Salvarea's stretcher — so you go out lying down
// (Salvarea to the heap, stretcher over it, the town's Salvarea on the far side), and you come back
// lying down: discharged «to domicile», and your domicile, for the county, is wherever the Salvarea
// found you. You wake up in bed five, patched up, the next morning; Doctorul Ghipsaru looks at your
// chart, Asistenta Tamara brings tea, Nea Fănică tells you about his goose. Out through the door at
// the end of the ward: the Salvarea to the tunnel, the stretcher over the heap, and on the valley
// side the bus — the one that brought you, stuck on that side since the tunnel came down behind it.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { mkCell, room, winIn } from './interiors.js';
import { signAt } from './props.js';
import * as F from './furniture.js';
import { addActivator } from '../systems/interaction.js';
import { placeAll } from '../entities/spawn.js';
import { busBack } from '../systems/cutscenes.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
// the ward: 6.4 m by 16.4, beds along both long walls, the door at the south end
const X0 = -3.2, X1 = 3.2, Z0 = -8.4, Z1 = 8.0, H = 3.4;
export const WARD_BEDS = [-6.6, -3.8, -1.0, 1.8];
export const YOUR_BED = { x: 2.2, z: -1.0 };        // bed five, east side

// an iron hospital bed: the head against the wall (local -z), white tubes, a grey blanket
function ironBed(W, o = {}) {
  const p = W.p;
  const l = 1.96, w = 0.92, frame = 0xe8e8e2;
  for (const sx of [-1, 1]) {
    p.cyl('metal', 0.022, 0.022, 0.92, sx * w / 2, 0, -l / 2, { seg: 6, color: frame });        // head posts
    p.cyl('metal', 0.022, 0.022, 0.7, sx * w / 2, 0, l / 2, { seg: 6, color: frame });          // foot posts
    p.box('metal', 0.03, 0.04, l, sx * w / 2, 0.42, 0, { color: frame });                        // side rails
  }
  for (const [z, y] of [[-l / 2, 0.88], [-l / 2, 0.62], [l / 2, 0.66], [l / 2, 0.46]]) p.box('metal', w, 0.03, 0.03, 0, y, z, { color: frame });
  for (let k = 0; k < 5; k++) p.box('metal', 0.016, 0.26, 0.016, -w / 2 + 0.15 + k * 0.155, 0.62, -l / 2, { color: frame, cast: false });
  p.box('cloth', w - 0.04, 0.14, l - 0.06, 0, 0.44, 0, { color: 0xf2f0ea });                    // mattress and sheet
  if (!o.empty) p.box('cloth', w - 0.02, 0.05, l * 0.62, 0, 0.58, l * 0.16, { color: o.blanket ?? 0x7a8aa0, tm: 1 });    // the blanket
  p.box('cloth', 0.56, 0.12, 0.34, 0, 0.58, -l / 2 + 0.26, { color: 0xffffff });               // the pillow
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, w / 2 + 0.03, l / 2 + 0.03, W.p.rot(), v.y, v.y + 0.62);
}
// the little cabinet by each bed, with a glass of tea on it
function noptiera(W) {
  const p = W.p;
  p.box('paint', 0.42, 0.7, 0.4, 0, 0, 0, { color: 0xe6e6de, col: true });
  p.box('paint', 0.36, 0.02, 0.01, 0, 0.5, 0.205, { color: 0x9a9a92, cast: false });
  p.cyl('glass', 0.035, 0.032, 0.1, 0.08, 0.7, 0.04, { seg: 8, color: 0xc89a5a, cast: false });
}

function buildWard(W, cell) {
  const p = W.p;
  room(W, { x0: X0, z0: Z0, x1: X1, z1: Z1, h: H, wall: 'plaster', wallColor: 0xf2f2ea, floor: 'linoleum', floorColor: 0xb8c8b4, ceilColor: 0xf4f4ee, openings: [{ side: 'S', at: 0, w: 1.6, h: 2.3 }] });
  // the green paint up to the shoulder, as in every hospital since 1960
  const dado = 0xa8c8b0;
  p.box('paint', X1 - X0, 1.45, 0.02, 0, 0, Z0 + 0.012, { color: dado, cast: false });
  for (const x of [X0 + 0.012, X1 - 0.012]) p.box('paint', 0.02, 1.45, Z1 - Z0, x, 0, (Z0 + Z1) / 2, { color: dado, cast: false });
  for (const [a, b] of [[X0, -0.8], [0.8, X1]]) p.box('paint', b - a, 1.45, 0.02, (a + b) / 2, 0, Z1 - 0.012, { color: dado, cast: false });
  p.box('paint', X1 - X0, 0.04, 0.03, 0, 1.45, Z0 + 0.02, { color: 0x6a8a74, cast: false });
  for (const x of [X0 + 0.02, X1 - 0.02]) p.box('paint', 0.03, 0.04, Z1 - Z0, x, 1.45, (Z0 + Z1) / 2, { color: 0x6a8a74, cast: false });
  // windows on the west wall (the town outside: chimneys and a block of flats), radiators under them
  for (const z of [-6.0, -2.4, 1.2]) {
    winIn(W, X0 + 0.01, z, PI / 2, { w: 1.2, h: 1.4, y: 1.15, curtain: false });
    p.push(X0 + 0.12, 0, z, PI / 2);
    for (let k = 0; k < 9; k++) p.box('metal', 0.06, 0.6, 0.08, -0.4 + k * 0.1, 0.25, 0, { color: 0xe8e8e0, cast: false });
    p.pop();
  }
  // the beds: four along each wall, heads to the wall; bed five is yours
  WARD_BEDS.forEach((z, i) => {
    for (const side of [-1, 1]) {
      const x = side * 2.2;
      p.push(x, 0, z, side > 0 ? -PI / 2 : PI / 2);
      ironBed(W, { empty: side > 0 && i === 2 ? false : (i + (side > 0 ? 1 : 0)) % 3 === 2, blanket: side > 0 && i === 2 ? 0x8a7a9a : undefined });
      p.pop();
      p.push(x + (side > 0 ? 0.62 : -0.62), 0, z + 0.78, side > 0 ? -PI / 2 : PI / 2);
      noptiera(W);
      p.pop();
      // the bed's number on the wall above it
      const n = (side < 0 ? 0 : 4) + i + 1;
      signAt(W, String(n), 'white', 0.18, 0.18, side * (X1 - 0.02), 1.95, z, { ry: side > 0 ? -PI / 2 : PI / 2, px: 40, back: false });
    }
  });
  // the drip stand by bed five
  p.push(1.3, 0, -0.35, 0);
  p.cyl('metal', 0.02, 0.02, 1.8, 0, 0, 0, { seg: 6, color: 0xb8b8b8 });
  for (let k = 0; k < 3; k++) { const a = k * 2.1; p.box('metal', 0.32, 0.02, 0.02, Math.cos(a) * 0.14, 0.02, Math.sin(a) * 0.14, { ry: -a, color: 0x8a8a8a, cast: false }); }
  p.box('metal', 0.3, 0.02, 0.02, 0, 1.78, 0, { color: 0xb8b8b8, cast: false });
  p.box('glass', 0.1, 0.18, 0.04, 0.12, 1.56, 0, { color: 0xd8e8f0, cast: false });
  p.pop();
  // the nurse's table by the door, the chart rack, a cupboard, the scales
  p.push(1.75, 0, 5.5, PI); F.desk(W, { papers: true }); p.pop();
  p.box('wood', 0.42, 0.45, 0.4, 1.75, 0, 6.2, { color: 0x6a4a2a });                                // her stool
  p.push(2.7, 0, 6.8, -PI / 2); F.filingCabinet(W); p.pop();
  p.push(-2.6, 0, 6.4, PI / 2);
  p.box('paint', 0.9, 1.9, 0.45, 0, 0, 0, { color: 0xe8e8e0, col: true });
  p.box('glass', 0.8, 0.9, 0.01, 0, 0.95, 0.23, { color: 0xc8d8e0, cast: false });
  for (let k = 0; k < 6; k++) p.cyl('glass', 0.03, 0.03, 0.12, -0.3 + k * 0.12, 1.12, 0.05, { seg: 6, color: [0x9a3a2a, 0xd8d8c8, 0x3a6a9a][k % 3], cast: false });
  p.pop();
  // on the walls: a cross, the clock, the rules, the visiting hours, the sign over the door
  p.push(0, 0, Z0 + 0.03, 0);
  p.box('wood', 0.06, 0.5, 0.03, 0, 1.9, 0, { color: 0x3a2412, cast: false });
  p.box('wood', 0.3, 0.06, 0.03, 0, 2.22, 0, { color: 0x3a2412, cast: false });
  p.pop();
  p.push(-1.2, 0, Z0 + 0.02, 0); F.wallClock(W); p.pop();
  p.push(0, 0, Z1 - 0.03, PI);
  signAt(W, 'SALONUL 4', 'white', 0.9, 0.24, 0, 2.62, 0, { px: 48 });
  signAt(W, 'IEȘIRE', 'red', 0.6, 0.2, 0, 2.36, 0.02, { px: 48, back: false });
  signAt(W, 'ORELE DE VIZITĂ\n15:00 – 17:00\nNU AVEM ZACUSCĂ', 'paper', 0.55, 0.36, 1.35, 1.75, 0, { px: 48 });
  signAt(W, 'NU FUMAȚI!\nNICI PE GEAM.', 'white', 0.45, 0.24, -1.4, 1.8, 0, { px: 48 });
  p.pop();
  p.push(X1 - 0.02, 0, 4.6, -PI / 2);
  signAt(W, 'ATENȚIA SE DĂ\nLA ASISTENTĂ,\nNU LA DOCTOR.', 'paper', 0.5, 0.32, 0, 1.75, 0, { px: 48 });
  p.pop();
  // the light: tubes along the ceiling
  for (const z of [-5.2, -0.6, 4.0]) {
    p.box('paint', 0.16, 0.05, 1.3, 0, H - 0.06, z, { color: 0xd8d8d0, cast: false });
    p.box('lamp', 0.1, 0.03, 1.2, 0, H - 0.09, z, { color: 0xffffff, cast: false });
    cell.addLight(V(0, H - 0.4, z), { color: 0xe8f0ff, intensity: 8, distance: 10 });
  }
  // the door at the end of the ward, out to the street (and to the bus)
  p.push(0, 0, Z1 + 0.06, PI);
  for (const s of [-1, 1]) {
    p.box('paint', 0.78, 2.28, 0.05, s * 0.4, 0, 0, { color: 0xe6e6de });
    p.box('glass', 0.46, 0.7, 0.02, s * 0.4, 1.3, 0.03, { color: 0xc8d8e0, cast: false });
    p.box('metal', 0.04, 0.04, 0.3, s * 0.12, 1.0, 0.06, { color: 0xb8b8b4, cast: false });
  }
  p.pop();
  cell.col.addBox(-0.85, 0, Z1 - 0.02, 0.85, 2.3, Z1 + 0.12);
  addActivator(cell, {
    pos: V(0, 1.1, Z1 - 0.15), radius: 0.85, verb: 'Pleacă din spital', sub: 'Înapoi la Borcanu: Salvarea până la tunel, targa peste moloz, autobuzul de acolo',
    onUse: () => leaveHospital(),
  });
  cell.spawns.door = { x: 0, z: Z1 - 1.0, yaw: 0 };
  cell.spawns.bed = { x: YOUR_BED.x - 1.5, z: YOUR_BED.z + 0.3, yaw: PI * 0.8 };
}

export function registerHospital(cells) {
  cells.register(mkCell('spital', 'Spitalul Municipal, Cucuieții din Deal', { owner: 'spital', env: { ambient: 0xd0d8d0, ground: 0x3a4038, intensity: 1.25, fog: 0x101210, fogDensity: 0.01 }, surface: 'stone', ambience: 'office' }, (W, cell) => buildWard(W, cell)));
}

// ---------------------------------------------------------------- in and out
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
// The Salvarea has picked you up: the night passes, and you wake up in bed five.
export async function admitToHospital(o = {}) {
  const ui = G.ui, P = G.player;
  G.mode = 'cutscene';
  ui.closeAll();
  await ui.fadeOut(0.9);
  G.cutsceneUpdater = null;
  G.camera.rotation.z = 0;
  G.services?.reset();
  G.taxi?.unmount?.();
  G.bus?.unmount?.();
  // the next morning, at nine (or, if it is early, this morning)
  const h = G.clock.hours;
  let until = h < 6 ? 9 - h : 24 - h + 9;
  while (until >= 1) { G.clock.advance(1); G.weather.update(0.016, 1); until -= 1; }
  G.clock.advance(until);
  // stitched, plastered, rehydrated
  P.dead = false; P.health = P.maxHealth; P.stamina = P.maxStamina; P.drunk = 0;
  P.crouching = false; P.height = P.standHeight; P.lookFrozen = false; P.lookTarget = null; P.mount = null; P.frozen = false;
  const poison = G.flags.saorma?.poison;
  if (poison && !poison.cured) { poison.cured = true; G.flags.saormaPumped = true; }
  G.flags.hospital = { day: G.clock.day, cause: o.cause || null, from: o.from || null };
  stat('hospitalStays');
  placeAll(true);
  G.cells.activate('spital', 'bed');
  G.player.pitch = -0.1;
  G.mode = 'play';
  ui.showHud(true);
  await wait(400);
  await ui.fadeIn(1.4);
  ui.relock();
  ui.setLocation('Spitalul Municipal · Cucuieții din Deal · Salonul 4');
  ui.notify(poison && G.flags.saormaPumped
    ? 'You wake up in bed five of the Spitalul Municipal in Cucuieții din Deal, the capital of Urlați county, forty-seven kilometres from Borcanu de Jos. They carried you over the rubble in the tunnel on a stretcher — over the rubble, only stretchers — and pumped Gheri\'s shawarma out of you. All of it. The garlic stays.'
    : 'You wake up in bed five of the Spitalul Municipal in Cucuieții din Deal, the capital of Urlați county, forty-seven kilometres from Borcanu de Jos. They carried you over the rubble in the tunnel on a stretcher: over the rubble, only stretchers. Somebody has written your name on the bed in marker. Wrongly.');
  setTimeout(() => G.npcById('tamara')?.say('Bed five is awake! Domnu\' doctor, bed five!', { force: true }), 1600);
  setTimeout(() => G.ui.notify('The door at the end of the ward: the Salvarea to the tunnel, the stretcher over the rubble, and the bus from there to the Autogara. (Ask the doctor why you cannot simply go home from here.)'), 6500);
  G.achieve?.('hospital');
  setTimeout(() => G.game?.autoSave?.('hospital', true), 3000);
}

// Out of the door: the bus, forty-seven kilometres, the Autogara.
export async function leaveHospital() {
  if (G.mode !== 'play') return;
  G.audio?.play('door');
  G.flags.hospitalLeft = G.clock.day;
  G.clock.advance(1.25);                     // the bus from town is not fast
  await busBack();
}

G.hospital = { admit: admitToHospital, leave: leaveHospital };
