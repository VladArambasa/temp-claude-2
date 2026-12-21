// PIAȚA: commerce in the village square.
//  · The two stands of the clans, side by side on the north edge of the square, at the
//    edge of the ground where the Bean and the Mushroom Zacuscari fight: Zacuscă de
//    Fasole and Zacuscă de Ciuperci. Open while the clans are in the square (Wednesdays
//    and Fridays, ten to one), each with its Grand one behind the counter.
//  · Ghereta lui Gheri, on the pavement of the south edge, between the blue newspaper
//    kiosk and the road: shawarma with mici and zacuscă, 250.000 lei. Open ten to two
//    in the night. What it does to you is in systems/saorma.js.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt } from './props.js';
import { buildPropGroup } from './propgroup.js';
import { bannerTexture } from '../entities/npcModel.js';
import { addActivator } from '../systems/interaction.js';
import { fightOn } from '../systems/happenings.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);

// ---------------------------------------------------------------- where
// The stands face south, over the fighting ground; their Grand ones stand behind them.
export const STANDS = {
  fasole: { x: -14.2, z: -17.3, leader: 'fasolar', shop: 'fasoleStand', name: 'Zacuscă de Fasole' },
  ciuperci: { x: -11.2, z: -17.3, leader: 'hribu', shop: 'ciuperciStand', name: 'Zacuscă de Ciuperci' },
};
for (const S of Object.values(STANDS)) S.vendor = { x: S.x, z: S.z - 0.28, faceTo: [S.x, S.z + 4] };

// Gheri's kiosk, its window to the north (to the square). (Far enough east that the
// Rodac Trac, swinging between the main road and the square, passes it by.)
export const GHERI = { x: 9.8, z: 17.3, rot: PI, open: 10, close: 2 };
const gW = (lx, lz) => { const c = Math.cos(GHERI.rot), s = Math.sin(GHERI.rot); return [GHERI.x + lx * c + lz * s, GHERI.z - lx * s + lz * c]; };
const gYaw = (dx, dz) => { const c = Math.cos(GHERI.rot), s = Math.sin(GHERI.rot); return Math.atan2(dx * c + dz * s, -dx * s + dz * c); };
// where Gheri stands: at the counter, wrapping; at the spit, carving
export const GHERI_SPOTS = (() => {
  const [cx, cz] = gW(0.3, 0.1), [sx, sz] = gW(-0.12, -0.42);
  return { counter: { x: cx, z: cz, yaw: gYaw(0, 1) }, spit: { x: sx, z: sz, yaw: gYaw(-1, -0.25) } };
})();
export function gheriHours() {
  const h = G.clock?.hours ?? 12;
  return h >= GHERI.open || h < GHERI.close;
}
// open: within the hours, and Gheri behind his counter
export function gheriOpen() {
  if (!gheriHours()) return false;
  const n = G.npcById?.('gheri');
  return !!(n && !n.hidden && n.cell?.exterior && Math.hypot(n.pos.x - GHERI.x, n.pos.z - GHERI.z) < 1.6);
}
export function standOpen(kind) {
  const S = STANDS[kind];
  const n = G.npcById?.(S.leader);
  return !!(fightOn() && n && !n.hidden && n.slot?.stand === kind && Math.hypot(n.pos.x - S.vendor.x, n.pos.z - S.vendor.z) < 1.2);
}

// ---------------------------------------------------------------- the stands
const STYLE = {
  fasole: { cloth: 0x2f7a2a, wood: 0x6a4a2a, panel: 0x2f6a2a, sign: 'forest', clan: 'CLANUL FASOLARILOR', title: 'ZACUSCĂ DE FASOLE', lid: 0x2f7a2a, contents: 0x9a4a24 },
  ciuperci: { cloth: 0x86552a, wood: 0x5a3a20, panel: 0x6a4420, sign: 'rusty', clan: 'CLANUL CIUPERCARILOR', title: 'ZACUSCĂ DE CIUPERCI', lid: 0x5a3a20, contents: 0x6a4428 },
};
// A market stall: the counter at the front, room for the seller behind it, four posts and
// a striped awning; the clan's flag on the front corner and its name above.
function stall(W, kind) {
  const p = W.p, S = STYLE[kind];
  const w = 2.4;
  p.box('wood', w, 0.92, 0.5, 0, 0, 0.3, { color: S.wood });
  p.box('paint', w - 0.06, 0.6, 0.02, 0, 0.18, 0.56, { color: S.panel, cast: false });
  signAt(W, S.title, S.sign, 1.9, 0.36, 0, 0.5, 0.575, { px: 52, back: false });
  p.box('woodH', w + 0.1, 0.05, 0.62, 0, 0.92, 0.3, { color: 0x8a6a48 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.07, 2.3, 0.07, sx * (w / 2 - 0.04), 0, sz * 0.52, { color: S.wood });
  // the awning, falling to the front, and its valance
  p.boxC('stripes', w + 0.3, 0.03, 1.5, 0, 2.28, 0.06, { rx: 0.14, color: S.cloth });
  p.box('stripes', w + 0.3, 0.2, 0.02, 0, 1.98, 0.81, { color: S.cloth, cast: false });
  // the name of the clan, on a board over the awning
  p.box('wood', 0.05, 0.5, 0.05, -0.9, 2.3, -0.45, { color: S.wood, cast: false });
  p.box('wood', 0.05, 0.5, 0.05, 0.9, 2.3, -0.45, { color: S.wood, cast: false });
  signAt(W, S.clan, S.sign, 2.0, 0.3, 0, 2.66, -0.43, { px: 52 });
  // a crate of empties behind, and a stool
  p.push(-0.75, 0, -0.35, 0.2); P.crate(W, { s: 0.45 }); p.pop();
  W.cell.col.addOBB(...xz(W, 0, 0.3), w / 2, 0.25, p.rot(), p.world(0, 0, 0).y, p.world(0, 1.0, 0).y);
}
// what is on the counter when the stand is open: jars, and a card
function stallGoods(W, kind) {
  const p = W.p, S = STYLE[kind];
  for (let r = 0; r < 2; r++) for (let i = 0; i < 6; i++) {
    const x = -0.95 + i * 0.32 + (r ? 0.16 : 0), z = 0.18 + r * 0.2, y = 0.97;
    p.cyl('glass', 0.06, 0.056, 0.14, x, y, z, { seg: 8, color: 0xdfeee8, cast: false });
    p.cyl('paint', 0.055, 0.052, 0.11, x, y + 0.004, z, { seg: 8, color: S.contents, cast: false });
    p.cyl('paint', 0.056, 0.056, 0.024, x, y + 0.138, z, { seg: 8, color: S.lid, cast: false });
  }
  signAt(W, kind === 'fasole' ? 'PROTEINĂ\nCURATĂ' : 'DIN PĂDURE,\nCU DRAG', 'hand', 0.42, 0.26, 0.98, 1.12, 0.48, { px: 40, rx: -0.3 });
}
// and when it is closed: a tarpaulin, and a note
function stallShut(W, kind) {
  const p = W.p;
  p.box('cloth', 2.42, 0.06, 0.6, 0, 0.94, 0.3, { color: kind === 'fasole' ? 0x3a5a3a : 0x5a4a3a });
  p.box('cloth', 2.42, 0.45, 0.02, 0, 0.55, 0.6, { color: kind === 'fasole' ? 0x3a5a3a : 0x5a4a3a, cast: false });
  signAt(W, 'ÎNCHIS\nMIERCURI ȘI VINERI, 10–13', 'paper', 0.9, 0.34, 0, 0.72, 0.625, { px: 40, back: false });
}
// the clan's flag, planted on the outer front corner of the stand (the beans' to the west,
// the mushrooms' to the east, so the two flags fly apart)
function stallFlag(W, kind) {
  const p = W.p, sx = kind === 'fasole' ? -1 : 1;
  p.cyl('wood', 0.025, 0.025, 1.3, sx * 1.16, 2.25, 0.48, { seg: 6, color: 0x8a6a40 });
  const m = new THREE.Mesh(new THREE.PlaneGeometry(0.8, 0.55), new THREE.MeshLambertMaterial({ map: bannerTexture(kind), side: THREE.DoubleSide }));
  m.position.copy(p.world(sx * (1.16 + 0.42), 3.15, 0.48, new THREE.Vector3()));
  m.rotation.y = p.rot();
  m.castShadow = true;
  W.cell.group.add(m);
  return m;
}
function xz(W, x, z) { const v = W.p.world(x, 0, z, new THREE.Vector3()); return [v.x, v.z]; }

// ---------------------------------------------------------------- Ghereta lui Gheri
// A white tin box with a red band, a window and a steel counter to the front, the
// vertical spit inside on the left, and the name in pink neon on top.
const KW = 2.6, KD = 2.0, KH = 2.5;
function kioskBody(W) {
  const p = W.p;
  const white = 0xece8de, red = 0xb8261e;
  p.box('concrete', KW + 0.1, 0.03, KD + 0.1, 0, 0, 0, { color: 0x8a867c, cast: false });
  // the walls: back, sides, and the front below and either side of the window
  p.box('tin', KW, KH, 0.06, 0, 0, -KD / 2 + 0.03, { color: white, tm: 1.2 });
  for (const s of [-1, 1]) p.box('tin', 0.06, KH, KD, s * (KW / 2 - 0.03), 0, 0, { color: white, tm: 1.2 });
  p.box('tin', KW, 1.0, 0.06, 0, 0, KD / 2 - 0.03, { color: white, tm: 1.2 });
  for (const s of [-1, 1]) p.box('tin', 0.3, 0.95, 0.06, s * (KW / 2 - 0.15), 1.0, KD / 2 - 0.03, { color: white, tm: 1.2 });
  p.box('paint', KW + 0.04, 0.5, 0.08, 0, 1.95, KD / 2 - 0.02, { color: red });
  p.box('paint', KW + 0.04, 0.12, KD + 0.04, 0, 0.0, 0, { color: red, cast: false });      // the red skirt along the bottom
  // the roof, its overhang over the window, a chimney for the smoke
  p.boxC('tin', KW + 0.3, 0.05, KD + 0.5, 0, KH + 0.04, 0.15, { rx: -0.05, color: 0x8a8a84 });
  p.cyl('metal', 0.07, 0.07, 0.7, -0.75, KH, -0.6, { seg: 8, color: 0x9a9a94 });
  p.cyl('metal', 0.1, 0.1, 0.05, -0.75, KH + 0.7, -0.6, { seg: 8, color: 0x6a6a64, cast: false });
  // the counter, outside, steel
  p.box('metal', 2.0, 0.04, 0.42, 0, 1.0, KD / 2 + 0.17, { color: 0xc8c8c0 });
  for (const s of [-1, 1]) p.boxC('metal', 0.03, 0.03, 0.42, s * 0.9, 0.9, KD / 2 + 0.17, { rx: 0.5, color: 0x9a9a94, cast: false });
  // the name in neon, the menu in chalk, the hours in marker
  signAt(W, 'GHERETA LUI GHERI', 'neon', 2.3, 0.36, 0, 2.2, KD / 2 + 0.025, { px: 56 });
  signAt(W, 'MENIU\nȘAORMA CU MICI ȘI ZACUSCĂ\n250.000 LEI\n(MARE, CU DE TOATE)', 'chalk', 1.5, 0.66, -0.15, 0.52, KD / 2 + 0.005, { px: 44 });
  signAt(W, 'DESCHIS\n10:00 – 02:00', 'paper', 0.34, 0.26, 1.02, 0.6, KD / 2 + 0.005, { px: 36, back: false });
  // inside: the steel worktop under the window, lavash, cabbage, the mici, the zacuscă, the sauce
  p.box('metal', KW - 0.2, 0.9, 0.4, 0, 0, KD / 2 - 0.3, { color: 0xb8b8b0 });
  for (let i = 0; i < 6; i++) p.cyl('paint', 0.15, 0.15, 0.006, 0.55, 0.9 + i * 0.008, KD / 2 - 0.3, { seg: 12, color: 0xf0e4c4, cast: false });
  p.box('metal', 0.3, 0.06, 0.22, 0.05, 0.9, KD / 2 - 0.3, { color: 0x9a9a94, cast: false });
  for (let i = 0; i < 5; i++) p.cylC('paint', 0.018, 0.018, 0.12, -0.02 + i * 0.035, 0.97, KD / 2 - 0.3, { rx: PI / 2, seg: 6, color: 0x6a3a20, cast: false });
  p.box('metal', 0.26, 0.07, 0.2, -0.35, 0.9, KD / 2 - 0.3, { color: 0x9a9a94, cast: false });
  p.box('paint', 0.24, 0.02, 0.18, -0.35, 0.95, KD / 2 - 0.3, { color: 0x7aa04a, cast: false });
  p.cyl('glass', 0.06, 0.056, 0.14, 0.9, 0.9, KD / 2 - 0.32, { seg: 8, color: 0xdfeee8, cast: false });
  p.cyl('paint', 0.055, 0.052, 0.11, 0.9, 0.904, KD / 2 - 0.32, { seg: 8, color: 0xa8401c, cast: false });
  p.cyl('paint', 0.035, 0.035, 0.2, 1.05, 0.9, KD / 2 - 0.2, { seg: 6, color: 0xf4f4ee, cast: false });     // the garlic sauce
  // the spit: its stand and the heating wall; the meat itself turns (see buildPiata)
  p.box('metal', 0.5, 0.9, 0.45, -0.75, 0, -0.62, { color: 0xb8b8b0 });
  p.box('metal', 0.5, 0.85, 0.06, -0.75, 0.95, -0.9, { color: 0x8a8a84 });
  for (let i = 0; i < 4; i++) p.box('fire', 0.4, 0.035, 0.02, -0.75, 1.05 + i * 0.18, -0.865, { cast: false });
  p.cyl('metal', 0.012, 0.012, 0.85, -0.75, 0.9, -0.55, { seg: 5, color: 0xd8d8d0, cast: false });
  // the side door, the gas bottle behind it
  p.box('paint', 0.02, 1.9, 0.75, KW / 2 + 0.005, 0.1, -0.35, { color: 0xd8d4ca, cast: false });
  p.box('metal', 0.03, 0.04, 0.12, KW / 2 + 0.02, 1.0, -0.65, { color: 0x6a6a64, cast: false });
  p.cyl('paint', 0.15, 0.15, 0.6, -KW / 2 - 0.22, 0, -0.6, { seg: 10, color: 0xc8301e });
  p.sphere('paint', 0.15, -KW / 2 - 0.22, 0.6, -0.6, { sy: 0.5, color: 0xc8301e });
  // the walls stop you; the window does not, but the counter does
  const col = W.cell.col, y0 = p.world(0, 0, 0).y;
  col.addOBB(...xz(W, 0, -KD / 2 + 0.03), KW / 2, 0.05, p.rot(), y0, y0 + KH);
  for (const s of [-1, 1]) col.addOBB(...xz(W, s * (KW / 2 - 0.03), 0), 0.05, KD / 2, p.rot(), y0, y0 + KH);
  col.addOBB(...xz(W, 0, KD / 2 - 0.03), KW / 2, 0.05, p.rot(), y0, y0 + 1.04);
  col.addCircle(...xz(W, -KW / 2 - 0.22, -0.6), 0.17, y0, y0 + 0.75);
}
// the meat on the spit, a cone of it, as its own group so it can turn
function spitMeat(W) {
  const p = W.p;
  p.geo('paint', new THREE.CylinderGeometry(0.17, 0.11, 0.6, 10), 0, 0.3, 0, { color: 0x8a4a22 });
  for (let i = 0; i < 6; i++) p.box('paint', 0.03, 0.5, 0.02, Math.cos(i * 1.05) * 0.14, 0.05, Math.sin(i * 1.05) * 0.14, { ry: -i * 1.05, color: 0x6a3214, cast: false });
  p.cyl('metal', 0.09, 0.09, 0.02, 0, 0.6, 0, { seg: 8, color: 0xc8c8c0, cast: false });
}
// the roller shutter: down over the window when Gheri has gone home, rolled up when he is in
function shutterDown(W) {
  const p = W.p;
  p.box('tin', 2.02, 0.95, 0.03, 0, 1.0, KD / 2 + 0.01, { color: 0x9a9a94, tm: 2.5 });
  signAt(W, 'ÎNCHIS. REVENIM LA 10.\n— GHERI', 'paper', 0.7, 0.3, 0, 1.45, KD / 2 + 0.03, { px: 40, back: false });
}
function shutterUp(W) {
  W.p.box('tin', 2.06, 0.18, 0.14, 0, 1.77, KD / 2 + 0.05, { color: 0x8a8a84, cast: false });
}
// a high round table to eat standing up, and the bin
function standingTable(W) {
  const p = W.p;
  p.cyl('metal', 0.03, 0.03, 1.05, 0, 0, 0, { seg: 6, color: 0x5a5a58 });
  p.cyl('metal', 0.22, 0.25, 0.04, 0, 0, 0, { seg: 10, color: 0x4a4a48, cast: false });
  p.cyl('paint', 0.38, 0.38, 0.03, 0, 1.05, 0, { seg: 14, color: 0xd8302a });
  p.cyl('paint', 0.07, 0.07, 0.01, 0.12, 1.08, 0.06, { seg: 8, color: 0xe8e4d8, cast: false });      // a napkin, used
  W.cell.col.addCircle(...xz(W, 0, 0), 0.32, p.world(0, 0, 0).y, p.world(0, 1.1, 0).y);
}
function bin(W) {
  const p = W.p;
  p.box('paint', 0.5, 0.85, 0.5, 0, 0, 0, { color: 0x2f6a3a });
  p.boxC('paint', 0.54, 0.05, 0.54, 0, 0.88, -0.02, { rx: -0.25, color: 0x2a5a32 });
  p.box('paint', 0.18, 0.03, 0.1, 0.05, 0.86, 0.12, { ry: 0.4, color: 0xe8e4d8, cast: false });     // somebody's napkin
  W.cell.col.addCircle(...xz(W, 0, 0), 0.3, p.world(0, 0, 0).y, p.world(0, 0.9, 0).y);
}

// ---------------------------------------------------------------- builder
export function buildPiata(W) {
  const p = W.p, cell = W.cell;
  const y0 = (x, z) => W.ground(x, z) + 0.06;          // on the cobbles
  // the two stands, and what changes on them
  const toggles = [];
  for (const [kind, S] of Object.entries(STANDS)) {
    p.push(S.x, y0(S.x, S.z), S.z, 0);
    stall(W, kind);
    const flag = stallFlag(W, kind);
    p.pop();
    const mk = (fn) => { const g = buildPropGroup((w) => fn(w, kind)); g.position.set(S.x, y0(S.x, S.z), S.z); cell.group.add(g); return g; };
    const goods = mk(stallGoods), shut = mk(stallShut);
    toggles.push({ goods, shut, flag });
    addActivator(cell, {
      pos: V(S.x, y0(S.x, S.z) + 1.0, S.z + 0.6), radius: 0.9, verb: 'Cumpără', sub: S.name,
      onUse: () => {
        if (standOpen(kind)) { G.ui.openShop(S.shop); return; }
        G.ui.notify(fightOn() ? `${S.name}: nobody behind the counter. The Grand one is on his way.` : `${S.name}: closed. Open on Wednesdays and Fridays, from ten to one, while the clans are in the square.`);
      },
    });
  }
  // Gheri's kiosk
  const gy = W.groundMin(GHERI.x, GHERI.z, GHERI.rot, KW + 0.4, KD + 0.4) + 0.06;
  p.push(GHERI.x, gy, GHERI.z, GHERI.rot);
  kioskBody(W);
  p.pop();
  const at = (lx, lz, r, fn) => { const [x, z] = gW(lx, lz); p.push(x, y0(x, z), z, GHERI.rot + r); fn(); p.pop(); };
  at(-2.95, -0.25, 0, () => standingTable(W));
  at(-1.65, -0.62, 0.3, () => bin(W));
  const kg = (fn) => { const g = buildPropGroup((w) => fn(w)); g.position.set(GHERI.x, gy, GHERI.z); g.rotation.y = GHERI.rot; cell.group.add(g); return g; };
  const shutter = kg(shutterDown), rolled = kg(shutterUp);
  const meat = buildPropGroup((w) => spitMeat(w));
  { const [x, z] = gW(-0.75, -0.55); meat.position.set(x, gy + 0.98, z); cell.group.add(meat); }
  const [lx, lz] = gW(0, 0.1);
  cell.addLight(V(lx, gy + 2.2, lz), { color: 0xfff0d0, intensity: 3.0, distance: 7, on: () => gheriOpen() });
  addActivator(cell, {
    pos: V(...(() => { const [x, z] = gW(0.55, KD / 2 + 0.3); return [x, gy + 1.05, z]; })()), radius: 0.7, verb: 'Cumpără', sub: 'Șaorma cu mici și zacuscă (250.000 LEI)',
    onUse: () => {
      if (!gheriOpen()) { G.ui.notify(gheriHours() ? 'Gheri is not at the counter.' : 'Closed. «Revenim la 10.» The shutter smells of garlic.'); return; }
      G.ui.openShop('gheri');
    },
  });
  // what changes with the hours: the stands open and shut, the shutter goes up and down,
  // the spit turns and sizzles
  let t = 0, sz = 0;
  const apply = () => {
    const fo = fightOn();
    for (const T of toggles) { T.goods.visible = fo; T.shut.visible = !fo; }
    const open = gheriHours();
    shutter.visible = !open; rolled.visible = open;
  };
  apply();
  cell.updaters.push({
    update(dt) {
      t -= dt;
      if (t <= 0) { t = 1; apply(); }
      if (gheriHours()) meat.rotation.y += dt * 0.6;
      // the sizzle, when you are near and he is in
      sz -= dt;
      if (sz <= 0) {
        sz = 1.1 + Math.random() * 0.8;
        if (G.cells.current === cell && gheriOpen()) {
          const d = Math.hypot(G.player.pos.x - GHERI.x, G.player.pos.z - GHERI.z);
          if (d < 12) G.audio?.play('sizzle', Math.min(0.7, 1.6 / Math.max(1, d * 0.6)));
        }
      }
    },
  });
}

// ---------------------------------------------------------------- for the exporter
export const PIATA_EXPORTS = {
  buildings: [
    ['ghereta_lui_gheri', (W) => { kioskBody(W); shutterUp(W); W.p.push(-0.75, 0.98, -0.55, 0); spitMeat(W); W.p.pop(); }, 'Ghereta lui Gheri: the shawarma kiosk of the village square, window and counter to the front (+Z), the spit inside, the name in neon'],
  ],
  props: [
    ['zacusca_stand_fasole', (W) => { stall(W, 'fasole'); stallGoods(W, 'fasole'); stallFlag(W, 'fasole'); }, 'The stand of the Clanul Fasolarilor: Zacuscă de Fasole (open, with its jars and flag; the seller stands behind it, -Z)'],
    ['zacusca_stand_ciuperci', (W) => { stall(W, 'ciuperci'); stallGoods(W, 'ciuperci'); stallFlag(W, 'ciuperci'); }, 'The stand of the Clanul Ciupercarilor: Zacuscă de Ciuperci (open, with its jars and flag)'],
    ['zacusca_stand_closed', (W) => { stall(W, 'fasole'); stallShut(W, 'fasole'); }, 'A clan stand, closed: tarpaulin over the counter and the note with the hours'],
    ['standing_table_red', (W) => standingTable(W), 'A high round table for eating standing up, by the kiosk'],
    ['street_bin_green', (W) => bin(W), 'A green street bin'],
  ],
};
