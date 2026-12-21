// BLOC A1, SCARA A (1.2.0). The grey bloc on the east side of the square, built in 1981 (and the two
// towers of the Zacuscari may not be taller than it: world/turnuri.js). Four floors, one stairwell,
// eight flats, a basement of storerooms, a flat roof with a hatch. Inside:
//   · the stairwell (cell 'bloc'): two flights to a floor, a landing at each floor with a door either
//     side, half landings at the back; terrazzo steps, green oil paint up to the shoulder, the bulb of
//     the second floor dead since 2011; the mailboxes, the avizier of the Asociația de Proprietari,
//     the door of the basement under the first flight (1.85 high: everybody has the scar), the
//     ladder to the roof on the third floor;
//   · the basement (cell 'bloc_subsol'): eight storerooms of slats with eight padlocks, the pipes of
//     the heating that stopped in 1997, the ladder of the Asociație;
//   · the eight flats (cells 'bloc_ap1' … 'bloc_ap8'), two rooms each, a kitchen, a bathroom, a hall,
//     and from the first floor up a balcony, closed every way the façade shows (village.js: bloc).
// Who lives where is in FLATS; their people in data/npcsBloc.js; what happens in it in
// systems/bloc.js. Everything is open on a Sunday morning, while the bloc is at the Liturgy.
import * as THREE from 'three';
import { G } from '../game.js';
import * as P from './props.js';
import { signAt, jarProp, crate, sack, barrel } from './props.js';
import * as F from './furniture.js';
import { mkCell, winIn } from './interiors.js';
import { Cell } from './cells.js';
import { spawnItem, addActivator, addContainer, addLoadDoor } from '../systems/interaction.js';
import { buildPropGroup } from './propgroup.js';
import { MASS, isSunday } from '../systems/mass.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const FL = () => G.flags;
const hour = () => (G.clock ? G.clock.hours : 12);

// ---------------------------------------------------------------- the bloc in the world
// world/village.js puts it at (32, y0, 12), turned -90°: its front (local +z) faces the square (world -x),
// local +x runs to world +z. Sixteen by nine, four floors of 2.8 m on a plinth of 0.2.
export const BLOC = { x: 32, z: 12, w: 16, d: 9, floors: 4, fh: 2.8, base: 0.2 };
export const blocW = (lx, lz) => [BLOC.x - lz, BLOC.z + lx];
export const blocY = () => (G.terrain ? G.terrain.getHeight(0, 0) : 0);     // the square's level (village.js: buildSquare y0)
export const ROOF_Y = () => blocY() + BLOC.floors * BLOC.fh + 0.5;
// the door, the yard in front of it (world coordinates)
export const BLOC_DOOR = { x: 27.4, z: 12.0 };
export const BLOC_YARD = {
  benchN: { x: 26.25, z: 8.6 }, benchS: { x: 26.25, z: 15.4 },
  chair: { x: 26.55, z: 13.35 },                 // the Colonel's, by the door
  table: { x: 22.9, z: 17.6 },                   // the bloc's table: table, backgammon, opinions
  rack: { x: 22.4, z: 6.3 },                     // the carpet rack
  car: { x: 23.4, z: 11.2 },                     // Marius's, from Valencia
  play: { x: 24.6, z: 13.9 },                    // Darius
  meet: { x: 26.6, z: 12.0 },                    // where Doamna Rozalia stands on a Tuesday at five
  panel: { x: 27.32, z: 12.95 },                 // the intercom
};

// ---------------------------------------------------------------- who lives where
// side -1: the flats on the west wall of the stairwell (the north half of the bloc, local x < 0), with the
// balconies the façade gives them at local x = -4.5; side +1: the east wall (local x > 0, x = +4.5).
export const FLATS = [
  { n: 1, floor: 0, side: -1, owner: 'rozalia', people: ['rozalia'], name: 'Ap. 1 — Croitoru', door: 'CROITORU R.\nADMINISTRATOR', color: 0x6a4a32, balcony: null },
  { n: 2, floor: 0, side: 1, owner: 'parvu', people: ['parvu'], name: 'Ap. 2 — Pârvu', door: 'COL. (R.) T. PÂRVU', color: 0x4a4a3e, balcony: null },
  { n: 3, floor: 1, side: -1, owner: 'pop', people: ['ghita', 'saveta'], name: 'Ap. 3 — Pop', door: 'FAM. POP', color: 0x7a5032, balcony: 'glass' },
  { n: 4, floor: 1, side: 1, owner: 'bujor', people: ['bujor'], name: 'Ap. 4 — Mănescu', door: 'ING. B. MĂNESCU', color: 0x5a3a26, balcony: 'wood' },
  { n: 5, floor: 2, side: -1, owner: 'stoica', people: ['marius', 'andreea', 'darius'], name: 'Ap. 5 — Stoica', door: 'STOICA', color: 0xe8e4dc, balcony: 'open' },
  { n: 6, floor: 2, side: 1, owner: 'zenovie', people: ['zenovie'], name: 'Ap. 6 — Porumbaru', door: 'Z. PORUMBARU\nCOLUMBOFIL', color: 0x6a5a40, balcony: 'tin' },
  { n: 7, floor: 3, side: -1, owner: 'vanatoru', people: ['vanatoru'], name: 'Ap. 7 — Vânătoru', door: 'VÂNĂTORU\nLIGA ANTI-ROȘIE (SEDIUL)', color: 0x7a2a22, balcony: 'glass' },
  { n: 8, floor: 3, side: 1, owner: 'iosif', people: ['iosif'], name: 'Ap. 8 — Radu', door: 'I. RADU — YO2-IR', color: 0x3a4a5a, balcony: 'brick' },
];
export const FLAT_IDS = FLATS.map((f) => 'bloc_ap' + f.n);
export const flatOf = (id) => FLATS.find((f) => 'bloc_ap' + f.n === id) || null;
export const flatOfPerson = (pid) => FLATS.find((f) => f.people.includes(pid)) || null;
export const BLOC_CELLS = new Set(['bloc', 'bloc_subsol', ...FLAT_IDS]);

// ---------------------------------------------------------------- open, shut, at home
// Sunday morning, from the first bell to the end of the talk in the churchyard (world/hooks.js: sundayOpen,
// the same hours): the whole bloc is at the Liturgy, and nobody locks a door. (Kept here so as not to
// import the hooks: they import us.)
export const blocSunday = () => isSunday() && hour() >= MASS.come && hour() < 12.75;
// somebody of the flat at home, up, and willing to open: in the flat, not asleep, from eight to nine
export function flatHome(f) {
  const h = hour();
  if (h < 8 || h >= 21) return null;
  for (const pid of f.people) {
    const n = G.npcById?.(pid);
    if (n && !n.hidden && !n.dead && n.cell?.id === 'bloc_ap' + f.n) return n;
  }
  return null;
}
// the flat's door from the stairwell: open on Sunday morning, to a guest, or when somebody is at home to
// open it (you ring; they look through the vizor; they open)
export function flatLocked(f) {
  if (blocSunday()) return false;
  if (FL()['guest_' + f.owner]) return false;
  const home = flatHome(f);
  if (home && (G.rep?.[home.id] || 0) > -15 && (G.rep?.[f.owner] || 0) > -15) return false;
  return true;
}
const LOCKED_LINES = {
  1: 'You ring at Ap. 1. Nobody. A sheet of paper on the door, in a bookkeeper\'s hand: «ADMINISTRATOR: MARȚI 17:00–17:15. ÎN REST: PE BANCĂ.»',
  2: 'You ring at Ap. 2. Nothing: the Colonel is downstairs, on his chair by the door, from where he can see everybody who rings at Ap. 2. You have been written down.',
  3: 'You ring at Ap. 3. The ring of the doorbell is the first notes of «Lambada». Nobody comes. Through the door, the television, loud, explaining that Victor Newman has a plan.',
  4: 'You ring at Ap. 4. A brass plate, polished: «ING. B. MĂNESCU». Nobody answers. Under the plate, smaller, in a fine technical hand: «Nu se primesc reclamații despre porumbei. Adresați-vă Ap. 6.»',
  5: 'You ring at Ap. 5. A doormat that says «BIENVENIDOS». A child\'s scooter. Nobody: the Stoicas are out — or in, and not opening, which in Spain is allowed.',
  6: 'You ring at Ap. 6. Behind the door, cooing, a great deal of it. Nobody human answers.',
  7: 'You ring at Ap. 7. On the door a sticker, round, red, crossed out: a tomato. «SEDIUL LIGII ANTI-ROȘIE. AUDIENȚE: SÂMBĂTA, ÎN PIAȚĂ.» Nobody.',
  8: 'You ring at Ap. 8. Somewhere inside a radio says «CQ CQ CQ, de YO2-IR» to the whole of Europe, and does not hear the bell.',
};
export function flatLockedMsg(f) {
  const h = hour();
  if ((h >= 22 || h < 7) && f.people.some((pid) => { const n = G.npcById?.(pid); return n && n.cell?.id === 'bloc_ap' + f.n; })) return 'It is late. Behind the door, somebody turns over in bed and decides that whoever it is can come back tomorrow.';
  const home = flatHome(f);
  if (home) return `${home.name} looks at you through the vizor, and does not open. Not today. Not for you.`;
  return LOCKED_LINES[f.n];
}
// the stairwell's door: the intercom of 1997, the Colonel's register, a key, a Sunday
export function blocDoorOpen() {
  const f = FL();
  if (blocSunday()) return true;
  if (G.inventory?.has('cheiaScarii')) return true;
  if (f.blocBuzzUntil && G.clock && G.clock.abs() < f.blocBuzzUntil) return true;
  if (f.blocSigned === G.clock?.day && hour() >= 7 && hour() < 21) return true;       // signed the Colonel's register today
  if (f.blocAdmin || f.blocTable) return hour() >= 6 && hour() < 23;                 // the administrator; the bloc at the village's table
  return false;
}
export function blocDoorMsg() {
  const f = FL(), h = hour();
  const col = G.npcById?.('parvu');
  const colHere = col && !col.hidden && col.cell?.exterior && h >= 7 && h < 21;
  if (f.interfonOk) return colHere ? 'Locked. The intercom works now (ring a flat: the panel by the door) — or sign the Colonel\'s register, beside you.' : 'Locked. The intercom works now: ring a flat, on the panel by the door. It is late; whether anybody answers is another matter.';
  if (colHere) return 'Locked. «The intercom has not worked since 1997,» says the Colonel from his chair, without looking up. «Whoever goes in signs the register. Whoever does not sign does not go in.»';
  return 'The intercom has not worked since 1997. Somebody has written «SUNAȚI TARE» next to it. You knock loudly. Nothing.';
}

// ---------------------------------------------------------------- the stairwell
// in the bloc's own frame: x across (-1.6 … 1.6), z from the back (-1.7) to the front wall (4.4), y up from
// the ground floor. Floor landings at 2.8k (front, z 2.0 … 4.4), half landings at 2.8k + 1.4 (back,
// z -1.7 … 0.04); flight A(k) up the east side towards the back, flight B(k) up the west side to the front.
export const SC = { x0: -1.6, x1: 1.6, zf: 4.4, zb: -1.7, zl: 2.0, zh: 0.04, fh: 2.8, rise: 0.175, tread: 0.28, top: 11.2, door: 3.25, cellar: 1.58 };
const WALL = 0xe8e4d6, OIL = 0x55806a, OIL_LINE = 0x2f4a3c, TERRAZZO = 0xb4ada0, STEP = 0x9a958a;
// the dead bulb of the second floor, the new one, the ladder brought up for it (systems/bloc.js toggles them)
export const STAIR_LIGHT = { x: 0.15, z: 3.3 };

function blk(W, mat, ax, ay, az, bx, by, bz, o = {}) {
  W.p.box(mat, bx - ax, by - ay, bz - az, (ax + bx) / 2, ay, (az + bz) / 2, { color: o.color ?? 0xffffff, tm: o.tm ?? 1, cast: false });
  if (o.col) W.cell.col.addBox(ax, ay, az, bx, by, bz);
}
// a load door's panel set into a wall: frame, leaf, handle (faces local +z)
function doorPanel(W, w, h, color, o = {}) {
  const p = W.p;
  p.box('paint', w + 0.14, h + 0.08, 0.05, 0, 0, 0.0, { color: o.frame ?? 0x6a5a48, cast: false });
  p.quad('door', w, h, 0, h / 2, 0.03, { color, cast: false });
  p.box('metal', 0.12, 0.04, 0.05, w * 0.36, 1.0, 0.06, { color: 0xb8b0a0, cast: false });
  if (o.vizor !== false) p.cyl('metal', 0.018, 0.018, 0.02, 0, 1.55, 0.04, { rx: PI / 2, seg: 6, color: 0x8a8a80, cast: false });
}

function buildStairwell(W, cell) {
  const p = W.p;
  const { x0, x1, zf, zb, zl, zh, fh, rise, tread, top } = SC;
  // the walls (outside the rectangle), the ceiling under the roof, the floor of the ground floor
  blk(W, 'plaster', x0 - 0.2, 0, zb - 0.2, x0, top, zf + 0.2, { col: true, color: WALL, tm: 3 });
  blk(W, 'plaster', x1, 0, zb - 0.2, x1 + 0.2, top, zf + 0.2, { col: true, color: WALL, tm: 3 });
  blk(W, 'plaster', x0, 0, zf, x1, top, zf + 0.2, { col: true, color: WALL, tm: 3 });
  blk(W, 'plaster', x0, 0, zb - 0.2, x1, top, zb, { col: true, color: WALL, tm: 3 });
  blk(W, 'concrete', x0 - 0.2, top, zb - 0.2, x1 + 0.2, top + 0.15, zf + 0.2, { color: 0xd8d4c8 });
  blk(W, 'concrete', x0, -0.1, zb, x1, 0, zf, { color: TERRAZZO, tm: 1.4 });
  // the landings: floors 1 to 3 at the front, the half landings at the back (the first one solid, down to the floor)
  for (let k = 1; k <= 3; k++) {
    blk(W, 'concrete', x0, k * fh - 0.2, zl, x1, k * fh - 0.03, zf, { col: true, color: 0xc8c4b8 });
    blk(W, 'concrete', x0, k * fh - 0.03, zl, x1, k * fh, zf, { col: true, color: TERRAZZO, tm: 1.4 });
  }
  for (let k = 0; k <= 2; k++) {
    const y = k * fh + 1.4;
    blk(W, 'concrete', x0, k ? y - 0.2 : 0, zb, x1, y - 0.03, zh, { col: true, color: k ? 0xc8c4b8 : STEP });
    blk(W, 'concrete', x0, y - 0.03, zb, x1, y, zh, { col: true, color: TERRAZZO, tm: 1.4 });
  }
  // the flights: seven steps and the landing make eight rises of 17.5 cm, treads of 28
  for (let k = 0; k <= 2; k++) {
    for (const east of [true, false]) {
      for (let i = 1; i <= 7; i++) {
        const za = east ? zl - tread * i : zh + tread * (i - 1), zb2 = za + tread;
        const t = k * fh + (east ? 0 : 1.4) + rise * i;
        const xa = east ? 0.1 : x0, xb = east ? x1 : -0.1;
        // the first flight is solid; the second is solid where it is too low to walk under, and open over
        // the basement door
        const solid = k === 0 && (east || i <= 4);
        const bot = solid ? 0 : t - 0.36;
        blk(W, 'concrete', xa, bot, za, xb, t - 0.025, zb2, { col: true, color: STEP, tm: 0.9 });
        blk(W, 'concrete', xa, t - 0.025, za, xb, t, zb2, { col: true, color: TERRAZZO, tm: 1.4 });
        // the nosing: a dark line on the edge of the tread
        p.box('paint', xb - xa, 0.012, 0.025, (xa + xb) / 2, t - 0.01, east ? zb2 - 0.012 : za + 0.012, { color: 0x6a665c, cast: false });
      }
    }
  }
  // between the two flights of the ground floor, under the first half landing: the stair's own wall
  blk(W, 'concrete', -0.1, 0, zh, 0.1, 1.2, zl, { col: true, color: STEP });
  // at the top, nobody falls down the stairwell: a collider in the eye, and a rail on the third floor's edge
  W.cell.col.addBox(-0.08, 2 * fh - 0.2, zh, 0.08, 3 * fh + 1.1, zl);
  W.cell.col.addBox(0.1, 3 * fh, zl - 0.04, x1, 3 * fh + 1.1, zl + 0.02);

  // ---- the railings: black plastic handrails on iron balusters, along the eye, and across it at the landings
  const rail = 0x2a2220, iron = 0x3a3a38, ang = Math.atan2(rise, tread), len = Math.hypot(6 * tread, 6 * rise) + 0.3;
  for (let k = 0; k <= 2; k++) {
    for (const east of [true, false]) {
      const x = east ? 0.13 : -0.13;
      for (let i = 1; i <= 7; i++) {
        const zc = east ? zl - tread * (i - 0.5) : zh + tread * (i - 0.5);
        const t = k * fh + (east ? 0 : 1.4) + rise * i;
        p.box('metal', 0.018, 0.88, 0.018, x, t, zc, { color: iron, cast: false });
      }
      const z1 = east ? zl - tread * 0.5 : zh + tread * 0.5, z7 = east ? zl - tread * 6.5 : zh + tread * 6.5;
      const y1 = k * fh + (east ? 0 : 1.4) + rise + 0.9, y7 = y1 + rise * 6;
      p.boxC('paint', 0.05, 0.05, len, x, (y1 + y7) / 2, (z1 + z7) / 2, { rx: east ? ang : -ang, color: rail, cast: false });
    }
    // across the eye, at the half landing and at the floor above it
    p.box('paint', 0.3, 0.05, 0.05, 0, k * fh + 1.4 + 0.88, zh - 0.06, { color: rail, cast: false });
    p.box('paint', 0.3, 0.05, 0.05, 0, (k + 1) * fh + 0.88, zl + 0.06, { color: rail, cast: false });
  }
  // the third floor's edge, over the last flight going down
  p.box('paint', x1 - 0.1, 0.05, 0.05, (x1 + 0.1) / 2, 3 * fh + 0.88, zl + 0.03, { color: rail, cast: false });
  for (let x = 0.15; x < x1; x += 0.24) p.box('metal', 0.018, 0.88, 0.018, x, 3 * fh, zl + 0.03, { color: iron, cast: false });

  // ---- oil paint up to the shoulder (it follows the stairs, a step at a time, as the painters did in 1981)
  const band = (axis, fixed, a, b, y0, dir) => {
    const h = 1.45;
    if (axis === 'x') {
      p.box('paint', b - a, h, 0.012, (a + b) / 2, y0, fixed + dir * 0.007, { color: OIL, cast: false });
      p.box('paint', b - a, 0.035, 0.016, (a + b) / 2, y0 + h, fixed + dir * 0.009, { color: OIL_LINE, cast: false });
    } else {
      p.box('paint', 0.012, h, b - a, fixed + dir * 0.007, y0, (a + b) / 2, { color: OIL, cast: false });
      p.box('paint', 0.016, 0.035, b - a, fixed + dir * 0.009, y0 + h, (a + b) / 2, { color: OIL_LINE, cast: false });
    }
  };
  for (let k = 0; k <= 3; k++) {
    const y = k * fh;
    band('z', x0, zl, zf, y, 1); band('z', x1, zl, zf, y, -1);
    if (k === 0) { band('x', zf, x0, -0.75, y, -1); band('x', zf, 0.75, x1, y, -1); } else band('x', zf, x0, x1, y, -1);
  }
  for (let k = 0; k <= 2; k++) {
    const y = k * fh + 1.4;
    band('x', zb, x0, x1, y, 1); band('z', x0, zb, zh, y, 1); band('z', x1, zb, zh, y, -1);
    for (let i = 1; i <= 7; i++) {
      band('z', x1, zl - tread * i, zl - tread * (i - 1), k * fh + rise * i, -1);
      if (k > 0 || i > 4) band('z', x0, zh + tread * (i - 1), zh + tread * i, k * fh + 1.4 + rise * i, 1);
    }
  }
  // (under the second flight of the ground floor, round the basement door)
  band('z', x0, 1.16, zl, 0, 1);

  // ---- the front: the door out, the mailboxes, the avizier; a window on every floor above
  p.push(0, 0, zf - 0.01, PI);
  doorPanel(W, 1.3, 2.2, 0x5a3a2a, { vizor: false });
  p.pop();
  addLoadDoor(cell, { pos: V(0, 1.0, zf - 0.2), target: 'exterior', name: 'Borcanu de Jos', get spawn() { return G.doorSpawns.bloc; } });
  cell.spawns.door = { x: 0, y: 0, z: zf - 0.9, yaw: 0 };
  for (let k = 1; k <= 3; k++) {
    p.push(0, k * fh, zf - 0.005, PI);
    p.box('paint', 1.16, 1.36, 0.04, 0, 0.62, 0, { color: 0xe8e8e0, cast: false });
    p.quad('windowIn', 1.0, 1.2, 0, 1.3, 0.025, { cast: false });
    p.box('paint', 1.24, 0.05, 0.16, 0, 0.66, 0.08, { color: 0xc8c4b8, cast: false });
    p.box('metal', 0.02, 1.2, 0.02, 0, 0.7, 0.03, { color: 0xd8d8d0, cast: false });
    p.pop();
  }
  // the mailboxes: two rows of four, each with a name, some with more than letters
  p.push(1.15, 0, zf - 0.005, PI);
  p.box('metal', 0.8, 0.62, 0.16, 0, 1.08, 0.08, { color: 0x8a8a7e, cast: false });
  for (let r = 0; r < 2; r++) for (let c = 0; c < 4; c++) {
    p.box('metal', 0.17, 0.26, 0.012, -0.29 + c * 0.193, 1.12 + r * 0.29, 0.165, { color: [0x9a9a8c, 0x8a8a7e][(r + c) % 2], cast: false });
    p.box('paint', 0.1, 0.02, 0.005, -0.29 + c * 0.193, 1.32 + r * 0.29, 0.172, { color: 0x1a1a1a, cast: false });
  }
  p.box('paint', 0.12, 0.08, 0.01, 0.29, 1.43, 0.18, { color: 0xe8d8a0, ry: 0.1, cast: false });            // Iosif's QSL cards, sticking out
  p.pop();
  addActivator(cell, { pos: V(1.15, 1.4, zf - 0.25), radius: 0.45, verb: 'Citește Cutiile Poștale', sub: 'Opt cutii, opt nume', onUse: () => G.bloc?.mailboxes?.() });
  // the avizier of the Asociația de Proprietari
  p.push(-1.15, 0, zf - 0.005, PI);
  p.box('wood', 0.78, 0.86, 0.04, 0, 1.05, 0.02, { color: 0x8a6a48, cast: false });
  p.box('paint', 0.7, 0.78, 0.01, 0, 1.09, 0.045, { color: 0xb89a6a, cast: false });
  signAt(W, 'ASOCIAȚIA DE\nPROPRIETARI\nBLOC A1', 'paper', 0.36, 0.26, -0.15, 1.62, 0.055, { px: 40, back: false });
  signAt(W, 'ȘEDINȚĂ:\nMARȚI 17:00\nPREZENȚA\nOBLIGATORIE', 'paper', 0.26, 0.3, 0.2, 1.6, 0.056, { px: 40, back: false, ry: 0.04 });
  signAt(W, 'RESTANȚIERI', 'handRed', 0.3, 0.16, -0.16, 1.28, 0.056, { px: 40, back: false, ry: -0.03 });
  signAt(W, 'SE SPALĂ\nSCARA JOI', 'paper', 0.24, 0.2, 0.2, 1.24, 0.056, { px: 40, back: false });
  p.pop();
  addActivator(cell, { pos: V(-1.15, 1.4, zf - 0.25), radius: 0.5, verb: 'Citește Avizierul', sub: 'Asociația de Proprietari Bloc A1', onUse: () => { G.ui.openBook('avizierBloc'); G.bloc?.readAvizier?.(); } });
  signAt(W, 'NU FUMAȚI PE SCARĂ', 'white', 0.5, 0.12, -1.575, 1.7, 2.5, { px: 40, back: false, ry: PI / 2 });

  // ---- the eight doors, two on every landing
  for (const f of FLATS) {
    const y = f.floor * fh, x = f.side < 0 ? x0 + 0.005 : x1 - 0.005;
    p.push(x, y, SC.door, f.side < 0 ? PI / 2 : -PI / 2);
    doorPanel(W, 0.9, 2.05, f.color);
    signAt(W, 'AP. ' + f.n, 'plaque', 0.2, 0.09, 0, 1.78, 0.06, { px: 40, back: false });
    signAt(W, f.door, 'white', 0.4, f.door.includes('\n') ? 0.14 : 0.08, 0, 1.38, 0.062, { px: 40, back: false });
    p.box('carpet', 0.62, 0.012, 0.42, 0, 0.0, 0.42, { color: [0x8a3a2a, 0x3a5a3a, 0x6a5a3a, 0x2a3a6a][f.n % 4], cast: false });  // the doormat
    p.box('paint', 0.1, 0.18, 0.05, 0.62, 1.4, 0.03, { color: 0xe8e4d8, cast: false });              // the intercom's handset, inside
    p.pop();
    const dx = f.side < 0 ? 0.3 : -0.3;
    addLoadDoor(cell, {
      pos: V(x + dx, y + 1.1, SC.door), radius: 0.62, target: 'bloc_ap' + f.n, spawn: 'door', name: f.name, id: 'bloc:ap' + f.n, verb: 'Sună la Ușă',
      locked: Object.assign(() => flatLocked(f), { msg: () => flatLockedMsg(f) }),
    });
    cell.spawns['ap' + f.n] = { x: f.side < 0 ? x0 + 0.75 : x1 - 0.75, y, z: SC.door, yaw: f.side < 0 ? -PI / 2 : PI / 2 };
  }
  // the basement, under the first flight: a door 1.85 high (everybody in the bloc has the scar)
  p.push(x0 + 0.005, 0, SC.cellar, PI / 2);
  p.box('paint', 0.86, 1.9, 0.05, 0, 0, 0, { color: 0x4a4a42, cast: false });
  p.quad('door', 0.74, 1.82, 0, 0.91, 0.03, { color: 0x6a6a5a, cast: false });
  p.box('metal', 0.1, 0.05, 0.05, 0.25, 0.95, 0.05, { color: 0x2a2a2a, cast: false });
  signAt(W, 'SUBSOL', 'white', 0.3, 0.1, 0, 1.55, 0.06, { px: 40, back: false });
  p.pop();
  addLoadDoor(cell, {
    pos: V(x0 + 0.3, 1.0, SC.cellar), radius: 0.55, target: 'bloc_subsol', spawn: 'stairs', name: 'Subsolul Blocului', id: 'bloc:subsol', verb: 'Coboară în Subsol',
    locked: Object.assign(() => !(blocSunday() || G.inventory?.has('cheiaSubsol') || FL().blocAdmin), { msg: 'Locked: a padlock the size of a fist. «Cheia la administrator — Ap. 1.» Doamna Rozalia has the key, and does not lend it, except for a reason she has written down.' }),
  });
  cell.spawns.cellarReturn = { x: x0 + 0.85, y: 0, z: SC.cellar, yaw: -PI / 2 };
  // the ladder to the roof, on the third floor, and the hatch above it
  p.push(1.15, 3 * fh, zf - 0.08, PI);
  for (const s of [-1, 1]) p.box('metal', 0.04, top - 3 * fh, 0.04, s * 0.22, 0, 0, { color: 0x4a4a46, cast: false });
  for (let i = 0; i < 9; i++) p.box('metal', 0.44, 0.03, 0.03, 0, 0.3 + i * 0.3, 0, { color: 0x5a5a56, cast: false });
  p.pop();
  blk(W, 'metal', 0.8, top - 0.03, 3.6, 1.5, top, 4.3, { color: 0x5a5a52 });
  addActivator(cell, {
    pos: V(1.15, 3 * fh + 1.6, zf - 0.25), radius: 0.55, verb: () => (G.bloc?.hatchOpen?.() ? 'Urcă pe Terasă' : 'Examinează Trapa'), sub: 'Trapa terasei',
    onUse: () => G.bloc?.roofHatch?.(),
  });
  cell.spawns.roof = { x: 0.85, y: 3 * fh, z: 3.6, yaw: 0 };

  // ---- the light: a bulb on a wire over every landing (the second floor's, dead since 2011)
  for (let k = 0; k <= 3; k++) if (k !== 2) F.ceilingBulb(W, STAIR_LIGHT.x, k < 3 ? (k + 1) * fh - 0.2 : top, STAIR_LIGHT.z, { intensity: 4.5, distance: 7, color: 0xfff0c8 });
  for (let k = 0; k <= 2; k++) F.ceilingBulb(W, 0.2, k < 2 ? k * fh + 4.0 : top, -0.9, { intensity: 3.5, distance: 6, color: 0xfff0c8 });
  cell.addLight(V(STAIR_LIGHT.x, 3 * fh - 0.85, STAIR_LIGHT.z), { color: 0xfff0c8, intensity: 4.5, distance: 7, on: () => !!FL().bec2Lit });
  p.cyl('paint', 0.006, 0.006, 0.5, STAIR_LIGHT.x, 3 * fh - 0.7, STAIR_LIGHT.z, { seg: 3, color: 0x1a1a1a, cast: false });
  cell.blocBulbDead = smallGroup(cell, (Wg) => { Wg.p.sphere('paint', 0.06, STAIR_LIGHT.x, 3 * fh - 0.75, STAIR_LIGHT.z, { color: 0x6a6660, cast: false }); });
  cell.blocBulbLit = smallGroup(cell, (Wg) => { Wg.p.sphere('lamp', 0.06, STAIR_LIGHT.x, 3 * fh - 0.75, STAIR_LIGHT.z, { color: 0xfff4d8, cast: false }); });
  cell.blocLadder = smallGroup(cell, (Wg) => ladder(Wg, STAIR_LIGHT.x + 0.35, 2 * fh, STAIR_LIGHT.z + 0.25, 2.3));
  addActivator(cell, {
    pos: V(STAIR_LIGHT.x, 2 * fh + 1.5, STAIR_LIGHT.z), radius: 0.9, priority: 0.2,
    verb: () => G.bloc?.bulbVerb?.() ?? 'Examinează Becul', sub: 'Becul de la etajul 2', onUse: () => G.bloc?.bulbUse?.(),
  });
  // a few things on the walls of the landings
  signAt(W, 'RÂNDUL LA CURĂȚENIE:\nET. 1 — POP\nET. 2 — (NIMENI)\nET. 3 — VÂNĂTORU', 'paper', 0.42, 0.3, 1.575, fh + 1.62, 2.45, { px: 40, back: false, ry: -PI / 2 });
  signAt(W, 'DARIUS 6 ANI\nA FOST AICI', 'hand', 0.26, 0.12, -1.575, 2 * fh + 0.55, 2.3, { px: 40, back: false, ry: PI / 2 });
  signAt(W, 'NU MAI HRĂNIȚI\nPORUMBEII!\n— ADMINISTRAȚIA', 'paper', 0.34, 0.22, 1.575, 2 * fh + 1.62, 2.4, { px: 40, back: false, ry: -PI / 2 });
  signAt(W, 'ROȘIA ESTE\nUN FRUCT', 'handRed', 0.3, 0.16, -1.575, 3 * fh + 1.65, 2.4, { px: 40, back: false, ry: PI / 2 });
  // the pram room under the first half landing (the bicycles of the bloc, and a pram from 1986)
  p.push(0.85, 0, zh + 0.005, 0);
  p.box('wood', 0.78, 1.1, 0.03, 0, 0.0, 0.0, { color: 0x8a7a5a, cast: false });
  p.box('metal', 0.08, 0.03, 0.03, 0.3, 0.6, 0.02, { color: 0x3a3a3a, cast: false });
  p.pop();
  syncStair(cell);
}
// a group of its own in a cell (things that come and go: the bulbs, the ladder)
function smallGroup(cell, fn) {
  const g = new THREE.Group();
  const tmp = new Cell('bloc-tmp-' + Math.random().toString(36).slice(2), {});
  const Wc = new P.WorldCtx(tmp, null);
  fn(Wc);
  Wc.batch.build(g);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = true; } });
  cell.group.add(g);
  return g;
}
export function ladder(W, x, y, z, h, ry = 0) {
  const p = W.p;
  p.push(x, y, z, ry);
  for (const s of [-1, 1]) p.boxC('wood', 0.05, h + 0.05, 0.05, s * 0.2, h / 2, 0, { rx: 0.08, color: 0x9a8a62 });
  for (let i = 0; i < Math.floor(h / 0.3); i++) p.boxC('wood', 0.4, 0.035, 0.035, 0, 0.25 + i * 0.3, -0.02 + i * 0.024, { color: 0x9a8a62 });
  p.pop();
}
// the bulb and the ladder of the second floor, as the flags say
export function syncStair(cell) {
  cell = cell || G.cells?.get?.('bloc');
  if (!cell || !cell.blocBulbDead) return;
  const lit = !!FL().bec2Lit;
  cell.blocBulbLit.visible = lit;
  cell.blocBulbDead.visible = !lit && !FL().bec2Taken;
  cell.blocLadder.visible = FL().blocLadder === 'f2';
}

// ---------------------------------------------------------------- the basement
function buildBasement(W, cell) {
  const p = W.p;
  // a corridor between eight storerooms, the stairs up at the north end, pipes under the slab
  const X0 = -3.2, X1 = 3.2, Z0 = -5.6, Z1 = 4.2, H = 2.2;
  blk(W, 'concrete', X0, -0.1, Z0, X1, 0, Z1, { color: 0x8a867c, tm: 2 });
  blk(W, 'concrete', X0 - 0.3, H, Z0 - 0.3, X1 + 0.3, H + 0.15, Z1 + 0.3, { color: 0x9a968c });
  for (const [ax, az, bx, bz] of [[X0 - 0.3, Z0 - 0.3, X0, Z1 + 0.3], [X1, Z0 - 0.3, X1 + 0.3, Z1 + 0.3], [X0, Z0 - 0.3, X1, Z0], [X0, Z1, X1, Z1 + 0.3]]) blk(W, 'concrete', ax, 0, az, bx, H, bz, { col: true, color: 0xa8a49a, tm: 2 });
  // the stairs down from the door under the first flight (you arrive at their foot)
  for (let i = 0; i < 6; i++) blk(W, 'concrete', -0.6, 0, Z1 - 0.3 - i * 0.28, 0.6, 1.4 - i * 0.24, Z1 - i * 0.28, { col: true, color: 0x9a968c });
  blk(W, 'concrete', -0.62, 0, Z1 - 2.0, -0.6, 1.4, Z1, { color: 0x8a867c });
  addLoadDoor(cell, { pos: V(0, 1.1, Z1 - 0.9), radius: 0.7, target: 'bloc', spawn: 'cellarReturn', name: 'Scara Blocului', verb: 'Urcă' });
  cell.spawns.stairs = { x: 0, y: 0, z: Z1 - 2.3, yaw: 0 };
  // the storerooms: slats on a frame, a door of slats, a padlock, a number (four a side)
  for (let i = 0; i < 8; i++) {
    const s = i < 4 ? -1 : 1, row = i % 4;
    const z0 = Z0 + 0.1 + row * 2.0, zc = z0 + 0.95, xa = s < 0 ? X0 : 1.0, xb = s < 0 ? -1.0 : X1;
    const xf = s < 0 ? -1.0 : 1.0;                              // the slatted front, on the corridor
    for (let k = 0; k < 9; k++) p.box('woodH', 0.03, 1.9, 0.09, xf, 0, z0 + 0.06 + k * 0.22, { color: 0x8a7652, cast: false });
    p.box('woodH', 0.04, 0.08, 1.9, xf, 1.85, zc, { color: 0x7a6646, cast: false });
    p.box('woodH', 0.04, 0.08, 1.9, xf, 0.3, zc, { color: 0x7a6646, cast: false });
    if (row < 3) p.box('woodH', Math.abs(xb - xa), 2.0, 0.04, (xa + xb) / 2, 0, z0 + 1.95, { color: 0x7a6646, cast: false });
    W.cell.col.addBox(Math.min(xa, xb), 0, z0, Math.max(xa, xb), H, z0 + 1.95);
    p.box('metal', 0.06, 0.08, 0.03, xf - s * 0.03, 1.0, zc + 0.5, { color: 0x6a6a5e, cast: false });
    signAt(W, 'BOXA ' + (i + 1), 'paper', 0.22, 0.09, xf - s * 0.035, 1.62, zc, { px: 40, back: false, ry: s < 0 ? PI / 2 : -PI / 2 });
    // what is inside, through the slats: jars, potatoes, a bicycle, tyres, a pram
    const ix = s < 0 ? -2.2 : 2.2;
    p.push(ix, 0, zc, s < 0 ? PI / 2 : -PI / 2);
    F.jarShelf(W, 1.4, 1.5, 4, { colors: [0xa8401c, 0x9a3a18, 0x6a8a3a, 0xd8901c] });
    p.pop();
    if (i === 4) { p.push(1.7, 0, zc + 0.4, 0.3); P.bicycle(W, {}); p.pop(); }
    if (i === 5) { for (let k = 0; k < 4; k++) p.cyl('paint', 0.3, 0.3, 0.18, 1.6, k * 0.18, zc - 0.4, { seg: 10, color: 0x1a1a1a }); }
    if (i === 1) { p.push(-1.6, 0, zc + 0.3, 0); sack(W, { color: 0xd8c8a0 }); p.pop(); }
    if (i === 6) { p.push(1.6, 0, zc + 0.3, 0); crate(W, { s: 0.5 }); p.pop(); }
  }
  const BOX = [
    ['rozalia', 'Boxa 1 (Croitoru)', [['zacusca', 1], ['jarPickles', 2], ['jarEmpty', 3]]],
    ['parvu', 'Boxa 2 (Pârvu)', [['jarPickles', 3], ['potato', 4]]],
    ['pop', 'Boxa 3 (Pop)', [['zacusca', 3], ['potato', 6], ['jarJam', 1]]],
    ['bujor', 'Boxa 4 (Mănescu)', [['zacusca', 1], ['wrench', 1], ['wire', 1]]],
    ['stoica', 'Boxa 5 (Stoica)', [['bottleWine', 2], ['jarEmpty', 2]]],
    ['zenovie', 'Boxa 6 (Porumbaru)', [['seeds', 3], ['jarPickles', 1]]],
    ['vanatoru', 'Boxa 7 (Vânătoru)', [['jarEmpty', 6], ['newspaper', 2]]],
    ['iosif', 'Boxa 8 (Radu)', [['radio', 1], ['wire', 2]]],
  ];
  BOX.forEach(([owner, name, contents], i) => {
    const s = i < 4 ? -1 : 1, row = i % 4, zc = Z0 + 0.1 + row * 2.0 + 0.95;
    addContainer(cell, { id: 'bloc:boxa' + (i + 1), name, ro: 'Boxa', verb: 'Caută în', pos: V(s * 1.15, 1.0, zc), radius: 0.6, owner, contents });
  });
  // the heating that stopped in 1997: two pipes in rags of insulation, a valve wheel, a gauge at zero
  for (const x of [-0.55, -0.35]) p.cylC('metal', 0.06, 0.06, Z1 - Z0, x, H - 0.25, (Z0 + Z1) / 2, { rx: PI / 2, seg: 8, color: x < -0.4 ? 0x9a9488 : 0x8a7a68, cast: false });
  p.cylC('metal', 0.12, 0.12, 0.03, -0.55, H - 0.6, -2.0, { rz: PI / 2, seg: 10, color: 0xa83a2a, cast: false });
  p.cylC('paint', 0.05, 0.05, 0.02, -0.75, 1.5, -2.6, { rz: PI / 2, seg: 10, color: 0xe8e4d8, cast: false });
  signAt(W, 'CENTRALA TERMICĂ\nOPRITĂ — 1997\n(TEMPORAR)', 'paper', 0.4, 0.26, -0.98, 1.55, -1.0, { px: 40, back: false, ry: PI / 2 });
  // the Asociație's ladder, against the wall by the stairs
  cell.blocLadderHome = smallGroup(cell, (Wg) => ladder(Wg, 0.9, 0, Z1 - 2.6, 2.1, PI / 2));
  addActivator(cell, { pos: V(0.9, 1.2, Z1 - 2.6), radius: 0.6, verb: () => G.bloc?.ladderVerb?.() ?? 'Scara Asociației', sub: 'Scara de 2,30 m, proprietatea Asociației', onUse: () => G.bloc?.ladderUse?.() });
  F.ceilingBulb(W, 0, H, 0.2, { intensity: 3, distance: 8, color: 0xffe0a8 });
  F.ceilingBulb(W, 0, H, -3.8, { intensity: 2.2, distance: 6, color: 0xffe0a8 });
  syncBasement(cell);
}
export function syncBasement(cell) {
  cell = cell || G.cells?.get?.('bloc_subsol');
  if (!cell || !cell.blocLadderHome) return;
  cell.blocLadderHome.visible = !FL().blocLadder;
}

// ---------------------------------------------------------------- the flats
// One plan for all eight (the bloc was built from one drawing, in 1981). In the flat's own frame: x from
// the end wall of the bloc (-3.2) to the stairwell (3.2), z from the back (-4.3) to the front (4.3), the
// balcony beyond the front. The hall by the door, the kitchen at the front, the bathroom at the back; the
// living room at the front with the balcony, the bedroom behind it.
export const FLAT = { h: 2.6, door: { x: 3.1, z: 0.5 }, spawn: { x: 2.4, z: 0.5, yaw: PI / 2 } };
const R_ = {
  hall: { x0: 1.1, z0: -1.3, x1: 3.2, z1: 2.2 },
  kitchen: { x0: 1.1, z0: 2.2, x1: 3.2, z1: 4.3 },
  bath: { x0: 1.1, z0: -4.3, x1: 3.2, z1: -1.3 },
  living: { x0: -3.2, z0: 0.2, x1: 1.1, z1: 4.3 },
  bed: { x0: -3.2, z0: -4.3, x1: 1.1, z1: 0.2 },
};
const BAL = { x0: -3.1, x1: 0.3, z0: 4.5, z1: 5.8, door: -2.25, win: -0.65 };
// where the people of a flat stand, sit and sleep (systems: data/npcsBloc.js)
export const SPOTS = {
  sofa: { x: -0.9, z: 3.35, face: 'N', pose: 'sit' },
  armchair: { x: 0.45, z: 2.25, face: 'W', pose: 'sit' },
  stove: { x: 2.45, z: 3.7, face: 'E', pose: 'work' },
  kitchenTable: { x: 1.62, z: 3.25, face: 'S', pose: 'sitDrink' },
  balcony: { x: -1.4, z: 5.15, face: 'S', pose: 'stand' },
  window: { x: -0.65, z: 3.85, face: 'S', pose: 'stand' },
  hall: { x: 2.2, z: 0.9, face: 'E', pose: 'stand' },
  bed: { x: -2.05, z: -2.2, face: 'S', pose: 'sleep' },
};

// one room: its floor, and its walls drawn inside its own rectangle (half a partition; the room on the other
// side paints its own half), cut by doorways; tiles or paint up to a height; a skirting board
function fRoom(W, r) {
  const p = W.p, col = W.cell.col, t = 0.1, h = FLAT.h;
  const { x0, z0, x1, z1 } = r;
  p.box(r.floor ?? 'floorBoards', x1 - x0, 0.1, z1 - z0, (x0 + x1) / 2, -0.1, (z0 + z1) / 2, { color: r.floorColor ?? 0xffffff, tm: r.floorTm ?? 2, cast: false });
  const sides = { N: ['x', z0 + t / 2, x0, x1, 1], S: ['x', z1 - t / 2, x0, x1, -1], W: ['z', x0 + t / 2, z0 + t, z1 - t, 1], E: ['z', x1 - t / 2, z0 + t, z1 - t, -1] };
  for (const [name, [axis, fixed, a, b, dir]] of Object.entries(sides)) {
    if (r.skip?.includes(name)) continue;
    const ops = (r.openings || []).filter((o) => o.side === name).map((o) => [o.at - o.w / 2, o.at + o.w / 2, o.h ?? 2.05]).sort((A, B) => A[0] - B[0]);
    const piece = (pa, pb, y0, y1, mat, color, collide, tm = 2.2) => {
      if (pb - pa < 0.01 || y1 - y0 < 0.01) return;
      const m = (pa + pb) / 2, L = pb - pa;
      if (axis === 'x') { p.box(mat, L, y1 - y0, t, m, y0, fixed, { color, tm, cast: false }); if (collide) col.addBox(pa, y0, fixed - t / 2, pb, y1, fixed + t / 2); }
      else { p.box(mat, t, y1 - y0, L, fixed, y0, m, { color, tm, cast: false }); if (collide) col.addBox(fixed - t / 2, y0, pa, fixed + t / 2, y1, pb); }
    };
    const skirt = (pa, pb) => {
      if (!r.skirting || pb - pa < 0.05) return;
      const m = (pa + pb) / 2, L = pb - pa, off = dir * (t / 2 + 0.008);
      if (axis === 'x') p.box('wood', L, 0.08, 0.016, m, 0, fixed + off, { color: 0x6a4a2a, cast: false });
      else p.box('wood', 0.016, 0.08, L, fixed + off, 0, m, { color: 0x6a4a2a, cast: false });
    };
    const solid = (pa, pb, y0, y1, collide) => {
      const D = r.dado;
      if (D && y0 < D.h) {
        piece(pa, pb, y0, Math.min(y1, D.h), D.mat, D.color, collide, D.tm ?? 1.2);
        if (y1 > D.h) piece(pa, pb, D.h, y1, r.wall ?? 'wallRoller', r.wallColor ?? 0xffffff, collide);
      } else piece(pa, pb, y0, y1, r.wall ?? 'wallRoller', r.wallColor ?? 0xffffff, collide);
      if (y0 === 0) skirt(pa, pb);
    };
    let cur = a;
    for (const [oa, ob, oh] of ops) { solid(cur, oa, 0, h, true); solid(oa, ob, oh, h, false); cur = ob; }
    solid(cur, b, 0, h, true);
  }
}
// the frame of a doorway through a partition (centred on the line between two rooms), and its leaf, open
// flat against the wall on one side
function doorway(W, axis, line, at, w, h, o = {}) {
  const p = W.p, c = o.color ?? 0xece6d8;
  if (axis === 'z') {
    for (const s of [-1, 1]) p.box('paint', 0.24, h + 0.04, 0.06, line, 0, at + s * (w / 2 + 0.02), { color: c, cast: false });
    p.box('paint', 0.24, 0.06, w + 0.1, line, h, at, { color: c, cast: false });
    if (o.leaf) { const s = o.leaf; p.box('paint', 0.04, h - 0.02, w - 0.06, line + s * 0.16, 0, at - (w - 0.04), { color: o.leafColor ?? 0xf2eee4, cast: false }); }
  } else {
    for (const s of [-1, 1]) p.box('paint', 0.06, h + 0.04, 0.24, at + s * (w / 2 + 0.02), 0, line, { color: c, cast: false });
    p.box('paint', w + 0.1, 0.06, 0.24, at, h, line, { color: c, cast: false });
    if (o.leaf) { const s = o.leaf; p.box('paint', w - 0.06, h - 0.02, 0.04, at - (w - 0.04), 0, line + s * 0.16, { color: o.leafColor ?? 0xf2eee4, cast: false }); }
  }
}

// ---- furniture of a flat (front faces local +z)
function wallUnit(W, o = {}) {
  const p = W.p, w = o.w ?? 2.8, c = o.color ?? 0x6a4428, d = 0.46, dk = 0x3a2414;
  p.box('wood', w, 0.78, d, 0, 0, 0, { color: c, tm: 1 });
  p.box('wood', w, 1.36, d - 0.12, 0, 0.78, -0.06, { color: c, tm: 1 });
  p.box('wood', w + 0.04, 0.05, d + 0.02, 0, 2.14, -0.01, { color: dk });
  // the doors of the lower cabinets, the wardrobe section, the vitrine, the open niche with the television
  for (let i = 0; i < 4; i++) p.box('paint', 0.012, 0.66, 0.01, -w / 2 + (i + 1) * (w / 5), 0.06, d / 2 + 0.003, { color: dk, cast: false });
  p.box('paint', 0.012, 1.3, 0.01, -w / 2 + 0.78, 0.8, d / 2 - 0.117, { color: dk, cast: false });
  p.box('metal', 0.03, 0.12, 0.03, -w / 2 + 0.7, 1.3, d / 2 - 0.1, { color: 0xc8a050, cast: false });
  p.box('glass', 0.72, 1.2, 0.012, w / 2 - 0.42, 0.86, d / 2 - 0.115, { color: 0xc8d8e8, cast: false });
  for (const y of [1.25, 1.65]) p.box('wood', 0.72, 0.02, 0.28, w / 2 - 0.42, y, -0.06, { color: dk, cast: false });
  for (let i = 0; i < 5; i++) p.cyl('glass', 0.032, 0.024, 0.11, w / 2 - 0.68 + i * 0.13, 1.27, -0.04, { seg: 6, color: 0xddeeff, cast: false });
  for (let i = 0; i < 3; i++) p.cylC('paint', 0.11, 0.11, 0.012, w / 2 - 0.62 + i * 0.2, 1.8, -0.15, { rx: PI / 2, seg: 10, color: 0xf2f0e8, cast: false });
  // the niche: books above, the television below (or what stands in its place)
  const nx = o.nicheX ?? 0.0;
  p.box('paint', 1.1, 0.95, 0.02, nx, 0.8, -0.24, { color: 0x2a1a10, cast: false });
  if (o.tv !== false) {
    p.box('paint', 0.6, 0.46, 0.4, nx, 0.8, -0.04, { color: 0x3a3a38 });
    p.box('crt', 0.47, 0.36, 0.01, nx - 0.03, 0.85, 0.165, { color: 0xffffff, cast: false });
    p.box('lace', 0.5, 0.01, 0.36, nx, 1.265, -0.04, { color: 0xffffff, cast: false });
  }
  let k = 0;
  for (let x = nx - 0.5; x < nx + 0.48; k++) { const bw = 0.035 + (k % 4) * 0.01; p.box('bookCover', bw, 0.22 + (k % 3) * 0.03, 0.2, x + bw / 2, 1.4, -0.12, { color: [0x7a2a1a, 0x2a4a7a, 0x3a5a2a, 0x6a5a3a, 0x8a6a2a][k % 5], tm: 0.2, cast: false }); x += bw + 0.005; }
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, w / 2, d / 2, W.p.rot(), 0, 2.2);
}
function coffeeTable(W, o = {}) {
  const p = W.p;
  p.box('wood', 0.9, 0.04, 0.55, 0, 0.42, 0, { color: o.color ?? 0x5a3a22 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('wood', 0.04, 0.42, 0.04, sx * 0.4, 0, sz * 0.23, { color: 0x4a2e1a, cast: false });
  p.box('lace', 0.5, 0.006, 0.36, 0, 0.462, 0, { color: 0xffffff, cast: false });
  if (o.bowl !== false) p.cyl('glass', 0.11, 0.06, 0.07, 0, 0.465, 0, { seg: 8, color: 0xd8e8f4, cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.45, 0.28, W.p.rot(), 0, 0.46);
}
function armchair(W, o = {}) {
  const p = W.p, c = o.color ?? 0x6a3a2a;
  p.box('cloth', 0.72, 0.42, 0.72, 0, 0, 0, { color: c });
  p.box('cloth', 0.72, 0.5, 0.18, 0, 0.42, -0.27, { color: c });
  for (const s of [-1, 1]) p.box('cloth', 0.12, 0.22, 0.7, s * 0.3, 0.42, 0, { color: c });
  p.box('lace', 0.4, 0.01, 0.3, 0, 0.93, -0.27, { color: 0xffffff, cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.36, 0.36, W.p.rot(), 0, 0.6);
}
function sofaC(W, c = 0x6a3a2a, o = {}) {
  const p = W.p;
  p.box('cloth', 1.9, 0.45, 0.8, 0, 0, 0, { color: c });
  p.box('cloth', 1.9, 0.5, 0.2, 0, 0.45, -0.3, { color: c });
  for (const s of [-1, 1]) p.box('cloth', 0.15, 0.6, 0.8, s * 0.95, 0, 0, { color: o.arm ?? c });
  if (o.lace !== false) p.box('lace', 1.5, 0.01, 0.5, 0, 0.955, -0.3, { color: 0xffffff, cast: false });
  if (o.cushions) for (const s of [-1, 1]) p.box('cloth', 0.4, 0.36, 0.12, s * 0.55, 0.5, -0.16, { color: o.cushions, rx: -0.2 });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 1.0, 0.4, W.p.rot(), 0, 0.6);
}
function modernBed(W) {
  const p = W.p;
  p.box('wood', 1.7, 0.32, 2.1, 0, 0, 0, { color: 0xe8e4dc });
  p.box('cloth', 1.62, 0.16, 1.7, 0, 0.32, 0.18, { color: 0x8a96a8 });
  for (const s of [-1, 1]) p.box('cloth', 0.62, 0.14, 0.38, s * 0.4, 0.34, -0.8, { color: 0xf2f2f2 });
  p.box('cloth', 1.7, 0.9, 0.08, 0, 0, -1.04, { color: 0x6a7a8a });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.85, 1.05, W.p.rot(), 0, 0.5);
}
function nightStand(W, o = {}) {
  const p = W.p;
  p.box('wood', 0.42, 0.5, 0.36, 0, 0, 0, { color: o.color ?? 0x6a4428 });
  p.box('paint', 0.12, 0.012, 0.012, 0, 0.36, 0.185, { color: 0x2a1a10, cast: false });
  if (o.lamp !== false) { p.cyl('paint', 0.04, 0.06, 0.2, 0, 0.5, 0, { seg: 6, color: 0x8a6a4a, cast: false }); p.cone('paint', 0.12, 0.14, 0, 0.66, 0, { seg: 8, color: 0xe8dcc0, cast: false }); }
}
function dressingTable(W) {
  const p = W.p;
  p.box('wood', 0.9, 0.72, 0.42, 0, 0, 0, { color: 0x6a4428 });
  p.box('wood', 0.7, 0.8, 0.03, 0, 0.75, -0.18, { color: 0x5a3a20 });
  p.box('glass', 0.6, 0.7, 0.01, 0, 0.8, -0.16, { color: 0xb8c8d0, cast: false });
  for (let i = 0; i < 4; i++) p.cyl('paint', 0.025, 0.025, 0.08 + i * 0.02, -0.3 + i * 0.12, 0.72, 0.05, { seg: 6, color: [0xc83a6a, 0x3a6aa8, 0xe8c040, 0xf0f0f0][i], cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.45, 0.21, W.p.rot(), 0, 0.75);
}
function radiator(W, w = 1.0) {
  const p = W.p;
  for (let i = 0; i < Math.round(w / 0.08); i++) p.box('metal', 0.06, 0.55, 0.08, -w / 2 + 0.04 + i * 0.08, 0.15, 0.06, { color: 0xe8e4dc, cast: false });
  p.box('metal', w, 0.04, 0.04, 0, 0.18, 0.06, { color: 0xd8d4cc, cast: false });
}
function stoveGas(W) {
  const p = W.p;
  p.box('paint', 0.56, 0.85, 0.58, 0, 0, 0, { color: 0xf0eee6 });
  p.box('paint', 0.58, 0.02, 0.6, 0, 0.85, 0, { color: 0x2a2a2a });
  for (const [x, z] of [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]]) p.cyl('paint', 0.065, 0.065, 0.02, x, 0.87, z, { seg: 8, color: 0x3a3a3a, cast: false });
  p.box('glass', 0.42, 0.28, 0.01, 0, 0.3, 0.295, { color: 0x404040, cast: false });
  for (let i = 0; i < 4; i++) p.cylC('paint', 0.02, 0.02, 0.02, -0.18 + i * 0.12, 0.74, 0.3, { rx: PI / 2, seg: 6, color: 0x2a2a2a, cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.28, 0.29, W.p.rot(), 0, 0.9);
}
function kitchenCab(W, w, o = {}) {
  const p = W.p;
  p.box('paint', w, 0.84, 0.56, 0, 0, 0, { color: o.color ?? 0xe8e0c8 });
  p.box('paint', w + 0.02, 0.04, 0.6, 0, 0.84, 0.01, { color: o.top ?? 0x8a7a68 });
  for (let i = 1; i < Math.round(w / 0.4); i++) p.box('paint', 0.01, 0.74, 0.01, -w / 2 + i * 0.4, 0.05, 0.283, { color: 0x9a9080, cast: false });
  if (o.sink) { p.box('metal', 0.46, 0.04, 0.36, 0, 0.86, 0.04, { color: 0xb8b8b0, cast: false }); p.cyl('metal', 0.016, 0.016, 0.24, 0, 0.88, -0.17, { seg: 5, color: 0xc8c8c0, cast: false }); }
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, w / 2, 0.29, W.p.rot(), 0, 0.88);
  return { top: W.p.world(0, 0.88, 0.05, new THREE.Vector3()) };
}
function wallCab(W, w, o = {}) {
  const p = W.p;
  p.box('paint', w, 0.6, 0.32, 0, 1.5, -0.12, { color: o.color ?? 0xe8e0c8, cast: false });
  for (let i = 1; i < Math.round(w / 0.4); i++) p.box('paint', 0.01, 0.56, 0.01, -w / 2 + i * 0.4, 1.52, 0.045, { color: 0x9a9080, cast: false });
}
function smallTable(W, o = {}) {
  const p = W.p, w = o.w ?? 0.7, d = o.d ?? 0.5;
  p.box('oilcloth', w + 0.04, 0.03, d + 0.04, 0, 0.72, 0, { color: 0xffffff, tm: 0.5 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('metal', 0.03, 0.72, 0.03, sx * (w / 2 - 0.04), 0, sz * (d / 2 - 0.04), { color: 0x9a9a92, cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, w / 2, d / 2, W.p.rot(), 0, 0.76);
  return { top: W.p.world(0, 0.755, 0, new THREE.Vector3()) };
}
function bathtub(W) {
  const p = W.p;
  p.box('paint', 1.7, 0.55, 0.7, 0, 0, 0, { color: 0xf2f2ee });
  p.box('paint', 1.56, 0.02, 0.56, 0, 0.535, 0, { color: 0xc8d4dc, cast: false });
  p.cyl('metal', 0.02, 0.02, 0.18, -0.7, 0.55, -0.25, { seg: 5, color: 0xc0c0b8, cast: false });
  p.box('cloth', 0.02, 1.2, 0.7, 0.86, 0.9, 0.0, { color: 0xa8c8d8, cast: false });          // the curtain, half drawn
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.85, 0.35, W.p.rot(), 0, 0.56);
}
function toilet(W) {
  const p = W.p;
  p.cyl('paint', 0.18, 0.15, 0.4, 0, 0, 0.08, { seg: 9, color: 0xf2f2ee });
  p.cyl('paint', 0.19, 0.19, 0.03, 0, 0.4, 0.08, { seg: 9, color: 0xe8e8e0, cast: false });
  p.box('paint', 0.4, 0.38, 0.17, 0, 0.42, -0.17, { color: 0xf2f2ee });
  p.box('paint', 0.42, 0.03, 0.19, 0, 0.8, -0.17, { color: 0xe8e8e0, cast: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.2, 0.28, W.p.rot(), 0, 0.5);
}
function washbasin(W) {
  const p = W.p;
  p.cyl('paint', 0.08, 0.1, 0.72, 0, 0, 0.02, { seg: 7, color: 0xf2f2ee });
  p.box('paint', 0.56, 0.16, 0.42, 0, 0.72, 0.02, { color: 0xf2f2ee });
  p.box('paint', 0.46, 0.02, 0.32, 0, 0.87, 0.04, { color: 0xc8d4dc, cast: false });
  p.box('glass', 0.5, 0.62, 0.01, 0, 1.15, -0.19, { color: 0xb8c8d0, cast: false });
  p.box('paint', 0.5, 0.02, 0.12, 0, 1.1, -0.14, { color: 0xe8e8e0, cast: false });
  for (let i = 0; i < 3; i++) p.cyl('paint', 0.02, 0.02, 0.1, -0.15 + i * 0.12, 1.12, -0.14, { seg: 6, color: [0x3a8a4a, 0xe8c040, 0xc83a3a][i], cast: false });
}
function washingMachine(W) {
  const p = W.p;
  p.box('paint', 0.6, 0.85, 0.58, 0, 0, 0, { color: 0xf0f0ec });
  p.cylC('paint', 0.18, 0.18, 0.02, 0, 0.42, 0.29, { rx: PI / 2, seg: 12, color: 0x8a9aa8, cast: false });
  p.box('paint', 0.56, 0.12, 0.01, 0, 0.7, 0.29, { color: 0xd8d8d0, cast: false });
  signAt(W, 'ALBA LUX', 'white', 0.16, 0.05, -0.18, 0.79, 0.296, { px: 32, back: false });
  const v = W.p.world(0, 0, 0, new THREE.Vector3());
  W.cell.col.addOBB(v.x, v.z, 0.3, 0.29, W.p.rot(), 0, 0.86);
}
function lustra(W, x, y, z, o = {}) {
  const p = W.p;
  p.cyl('metal', 0.008, 0.008, 0.45, x, y - 0.45, z, { seg: 3, color: 0xc8a040, cast: false });
  for (let i = 0; i < 3; i++) {
    const a = i * 2.094, bx = x + Math.cos(a) * 0.22, bz = z + Math.sin(a) * 0.22;
    p.boxC('metal', 0.24, 0.012, 0.012, (x + bx) / 2, y - 0.46, (z + bz) / 2, { ry: -a, color: 0xc8a040, cast: false });
    p.cone('glass', 0.07, 0.1, bx, y - 0.5, bz, { seg: 6, color: 0xf8f0d8, cast: false });
    p.sphere('lamp', 0.035, bx, y - 0.47, bz, { color: 0xfff4d8, cast: false });
  }
  W.cell.addLight(W.p.world(x, y - 0.6, z, new THREE.Vector3()), { color: o.color ?? 0xffe0b0, intensity: o.intensity ?? 6, distance: 7 });
}
function plant(W, x, y, z, o = {}) {
  const p = W.p;
  p.cyl('paint', 0.09, 0.07, 0.15, x, y, z, { seg: 7, color: o.pot ?? 0xb05a30, cast: false });
  p.sphere('leaves', o.r ?? 0.14, x, y + 0.25, z, { color: o.leaves ?? 0x3a7a3a, cast: false, sy: o.sy ?? 1 });
  if (o.flower) p.sphere('paint', 0.05, x + 0.05, y + 0.36, z + 0.04, { color: o.flower, cast: false });
}
function tomatoPlant(W, x, y, z) {
  const p = W.p;
  p.cyl('paint', 0.14, 0.11, 0.24, x, y, z, { seg: 8, color: 0xa85a3a, cast: false });
  p.box('wood', 0.02, 1.1, 0.02, x, y + 0.2, z, { color: 0x8a6a40, cast: false });
  for (let i = 0; i < 4; i++) p.sphere('leaves', 0.13, x + Math.cos(i * 1.7) * 0.08, y + 0.45 + i * 0.18, z + Math.sin(i * 1.7) * 0.08, { color: 0x3a7a2a, cast: false });
  for (let i = 0; i < 5; i++) p.sphere('paint', 0.035, x + Math.cos(i * 2.3) * 0.11, y + 0.5 + i * 0.14, z + Math.sin(i * 2.3) * 0.11, { color: i % 3 ? 0xd8281a : 0x8aa83a, cast: false });
}
export function pigeon(W, x, y, z, ry = 0, o = {}) {
  const p = W.p;
  p.push(x, y, z, ry);
  const c = o.color ?? [0x8a8e98, 0x9a9aa2, 0x6a6e78, 0xe8e8e8, 0x7a5a48][(Math.abs(Math.round(x * 13 + z * 7)) % 5)];
  p.sphere('paint', 0.075, 0, 0.08, 0, { sx: 0.85, sy: 0.75, sz: 1.25, color: c, cast: false });
  p.sphere('paint', 0.04, 0, 0.16, 0.08, { color: c, cast: false });
  p.sphere('paint', 0.03, 0, 0.12, 0.05, { color: 0x4a7a6a, cast: false });                       // the green of the neck
  p.box('paint', 0.012, 0.012, 0.03, 0, 0.16, 0.12, { color: 0xc89a8a, cast: false });
  p.box('paint', 0.07, 0.02, 0.09, 0, 0.07, -0.11, { color: 0x5a5e68, cast: false, rx: 0.3 });
  p.pop();
}

// the shell of a flat: rooms, doorways, windows, the door to the stairwell, the balcony; then the usual
// furniture (each flat can leave out what it has replaced)
function flatShell(W, cell, f, o) {
  const p = W.p, n = f.n, h = FLAT.h;
  const C = o.colors || {};
  // ---- the rooms
  fRoom(W, { ...R_.hall, floor: 'linoleum', floorColor: C.hallFloor ?? 0xc8b8a0, wall: C.wallMat, wallColor: C.hall ?? 0xe8dcc0, skirting: true,
    openings: [{ side: 'W', at: 1.2, w: 0.9, h: 2.08 }, { side: 'W', at: -0.6, w: 0.8 }, { side: 'S', at: 2.15, w: 0.8 }, { side: 'N', at: 2.15, w: 0.7 }] });
  fRoom(W, { ...R_.kitchen, floor: 'linoleum', floorColor: C.kitchenFloor ?? 0xb8a890, floorTm: 1, wallColor: C.kitchen ?? 0xf0ead8,
    dado: { h: 1.5, mat: 'kitchenTiles', color: C.tiles ?? 0xe8eef2 }, openings: [{ side: 'N', at: 2.15, w: 0.8 }] });
  fRoom(W, { ...R_.bath, floor: 'kitchenTiles', floorColor: 0xb8c4cc, floorTm: 0.6, wall: 'kitchenTiles', wallColor: C.bathTiles ?? 0xd8e8f0,
    dado: { h: 1.6, mat: 'kitchenTiles', color: C.bathTiles ?? 0xd8e8f0, tm: 1.2 }, openings: [{ side: 'S', at: 2.15, w: 0.7 }] });
  const balconyDoor = f.balcony && f.balcony !== 'open';
  fRoom(W, { ...R_.living, floor: 'floorBoards', floorColor: C.parchet ?? 0xd8b48a, floorTm: 2.5, wall: C.wallMat, wallColor: C.living ?? 0xe8d8c0, skirting: true,
    openings: [{ side: 'E', at: 1.2, w: 0.9, h: 2.08 }, ...(balconyDoor ? [{ side: 'S', at: BAL.door, w: 0.8, h: 2.1 }] : [])] });
  fRoom(W, { ...R_.bed, floor: 'floorBoards', floorColor: C.parchet ?? 0xd8b48a, floorTm: 2.5, wall: C.wallMat, wallColor: C.bed ?? 0xd8e0e8, skirting: true,
    openings: [{ side: 'E', at: -0.6, w: 0.8 }] });
  p.box('plaster', 6.8, 0.1, 9.0, 0, h, 0, { color: 0xf0ece2, tm: 3, cast: false });
  doorway(W, 'z', 1.1, 1.2, 0.9, 2.08, {});
  doorway(W, 'z', 1.1, -0.6, 0.8, 2.05, { leaf: -1 });
  doorway(W, 'x', 2.2, 2.15, 0.8, 2.05, {});
  doorway(W, 'x', -1.3, 2.15, 0.7, 2.05, { leaf: 1 });
  // ---- the door to the stairwell
  p.push(FLAT.door.x - 0.005, 0, FLAT.door.z, -PI / 2);
  doorPanel(W, 0.9, 2.05, f.color);
  p.box('metal', 0.04, 0.14, 0.04, -0.3, 1.0, 0.04, { color: 0x8a8a80, cast: false });             // the chain
  p.pop();
  addLoadDoor(cell, { pos: V(FLAT.door.x - 0.25, 1.0, FLAT.door.z), radius: 0.55, target: 'bloc', spawn: 'ap' + n, name: 'Scara Blocului', verb: 'Ieși pe Scară' });
  cell.spawns.door = { x: FLAT.spawn.x, y: 0, z: FLAT.spawn.z, yaw: FLAT.spawn.yaw };
  // ---- windows: the kitchen and the living room at the front, the bedroom at the back
  const bars = f.floor === 0;
  const win = (x, z, ry, w, wh, y, wo = {}) => {
    winIn(W, x, z, ry, { w, h: wh, y, curtain: wo.curtain, jars: wo.jars });
    if (bars) {
      const fx = Math.sin(ry), fz = Math.cos(ry);
      for (let i = 1; i < 4; i++) {
        const lx = -w / 2 + (w / 4) * i;
        p.box('metal', 0.022, wh, 0.022, x + fz * lx + fx * 0.14, y, z - fx * lx + fz * 0.14, { color: 0x3a3a3a, cast: false });
      }
    }
  };
  win(2.15, 4.25, PI, 0.9, 1.0, 1.05, { curtain: false, jars: o.kitchenJars ?? 2 });
  win(BAL.win, 4.25, PI, 1.25, 1.3, 0.9, {});
  win(-1.2, -4.25, 0, 1.25, 1.3, 0.9, {});
  if (!f.balcony) win(BAL.door, 4.25, PI, 1.25, 1.3, 0.9, {});
  // ---- the balcony
  if (f.balcony === 'open') {
    // the Stoicas' is open, the washing and the geranium on it, and its door is glass, and shut
    p.push(BAL.door, 0, 4.2 - 0.005, PI);
    p.box('paint', 0.92, 2.2, 0.05, 0, 0, 0, { color: 0xf2f2ee, cast: false });
    p.quad('windowIn', 0.74, 1.3, 0, 1.4, 0.03, { cast: false });
    p.box('paint', 0.78, 0.62, 0.02, 0, 0.08, 0.03, { color: 0xe8e8e0, cast: false });
    p.box('metal', 0.03, 0.14, 0.04, 0.3, 1.0, 0.05, { color: 0xb8b8b0, cast: false });
    p.pop();
    addActivator(cell, { pos: V(BAL.door, 1.3, 4.0), radius: 0.5, verb: 'Ieși pe Balcon', sub: 'Balconul deschis', onUse: () => G.bloc?.balconyView?.(f) });
  } else if (f.balcony) {
    balcony(W, cell, f, o);
  }
  // ---- the hall: coats, shoes, the telephone, a mirror
  p.push(3.1, 0, 1.6, -PI / 2); F.pegCoats(W); p.pop();
  p.push(2.95, 0, -0.6, -PI / 2);
  p.box('wood', 0.8, 0.9, 0.28, 0, 0, 0, { color: C.shoes ?? 0x7a5a3a });
  for (let i = 0; i < 3; i++) p.box('paint', 0.26, 0.1, 0.3, -0.28 + i * 0.28, 0.9, 0.0, { color: [0x2a1a10, 0x6a3a2a, 0x3a3a4a][i], cast: false });
  p.pop();
  W.cell.col.addBox(2.8, 0, -1.0, 3.1, 0.9, -0.2);
  p.push(1.2, 0, 0.27, PI / 2);
  p.box('wood', 0.42, 0.03, 0.22, 0, 0.92, 0.1, { color: 0x6a4428, cast: false });
  p.box('paint', 0.2, 0.08, 0.16, 0, 0.95, 0.1, { color: o.phone ?? 0xd8c8a0, cast: false });
  p.cylC('paint', 0.05, 0.05, 0.01, 0, 1.04, 0.1, { rx: -1.2, seg: 10, color: 0xe8e0c8, cast: false });
  p.box('glass', 0.42, 0.62, 0.01, 0, 1.25, 0.012, { color: 0xb8c8d0, cast: false });
  p.box('wood', 0.46, 0.66, 0.008, 0, 1.23, 0.004, { color: 0x5a3a20, cast: false });
  p.pop();
  F.ceilingBulb(W, 2.15, h, 0.45, { shade: 0xe8e0c8, intensity: 4.5, distance: 6 });
  // ---- the kitchen
  if (!o.noKitchen) {
    p.push(2.8, 0, 2.95, -PI / 2); const sk = kitchenCab(W, 0.86, { sink: true, color: C.cab, top: C.cabTop }); p.pop();
    p.push(2.8, 0, 3.75, -PI / 2); stoveGas(W); p.pop();
    p.push(2.92, 0, 3.35, -PI / 2); wallCab(W, 1.6, { color: C.cab }); p.pop();
    p.push(1.51, 0, 2.72, PI / 2); F.fridge(W, { h: 1.45 }); p.pop();
    p.push(1.6, 0, 3.85, 0); const kt = smallTable(W); p.pop();
    p.push(1.6, 0, 3.3, 0); F.chair(W, { color: 0x8a6a4a }); p.pop();
    // a pot on the stove, a calendar, the bag of bags
    p.cyl('paint', 0.12, 0.1, 0.16, 2.66, 0.87, 3.62, { seg: 9, color: o.pot ?? 0xe8e8e0, cast: false });
    p.cyl('paint', 0.123, 0.123, 0.012, 2.66, 1.03, 3.62, { seg: 9, color: 0x2a4a8a, cast: false });
    p.push(1.2, 0, 3.4, PI / 2); F.calendarWall(W, 0, 1.75); p.pop();
    p.box('bagPlastic', 0.24, 0.3, 0.1, 1.4, 1.5, 2.36, { color: 0xffffff, cast: false });
    F.ceilingBulb(W, 2.15, h, 3.25, { intensity: 5, distance: 6, color: 0xfff0d8 });
    o.r.kitchenTable = kt.top; o.r.sink = sk.top;
  }
  // ---- the bathroom
  p.push(2.15, 0, -3.85, 0); bathtub(W); p.pop();
  p.push(2.85, 0, -2.7, -PI / 2); toilet(W); p.pop();
  p.push(1.42, 0, -2.55, PI / 2); washbasin(W); p.pop();
  p.push(2.8, 0, -1.95, -PI / 2); washingMachine(W); p.pop();
  p.push(1.44, 0, -3.6, PI / 2); p.cyl('paint', 0.2, 0.2, 0.75, 0, 1.55, 0, { seg: 9, color: 0xf0f0ec, cast: false }); p.pop();   // the boiler
  F.ceilingBulb(W, 2.15, h, -2.6, { intensity: 4, distance: 5, color: 0xf0f4ff });
  // ---- the living room: the wall unit, the sofa, the table, the armchair, the carpets
  if (!o.noWallUnit) { p.push(-1.75, 0, 0.53, 0); wallUnit(W, { w: 2.7, color: C.wallUnit, tv: o.tv }); p.pop(); }
  if (!o.noSofa) { p.push(-0.9, 0, 3.55, PI); sofaC(W, C.sofa ?? 0x6a3a2a, { lace: !o.modern, cushions: o.modern ? 0xd85a3a : 0 }); p.pop(); }
  if (!o.noCoffee) { p.push(-0.9, 0, 2.15, 0); coffeeTable(W); p.pop(); o.r.coffee = V(-0.9, 0.47, 2.15); }
  if (!o.noArmchair) { p.push(0.45, 0, 2.25, -PI / 2); armchair(W, { color: C.armchair }); p.pop(); }
  if (!o.noRug) { p.push(-0.9, 0, 2.3, 0); F.rug(W, 2.0, 1.5); p.pop(); }
  p.push(-3.1, 0, 2.5, PI / 2); if (!o.noTapestry) { p.box('wood', 1.3, 0.9, 0.03, 0, 1.25, 0.015, { color: 0x6a4a2a, cast: false }); p.box('floral', 1.2, 0.8, 0.01, 0, 1.3, 0.035, { color: 0xffffff, tm: 1, cast: false }); } p.pop();
  if (!o.noRadiators) { p.push(BAL.win, 0, 4.2, PI); radiator(W, 0.9); p.pop(); p.push(-1.2, 0, -4.2, 0); radiator(W, 0.9); p.pop(); }
  lustra(W, -0.9, h, 2.2, { intensity: 6 });
  // ---- the bedroom: the bed, the wardrobe, the dressing table, the carpet on the wall
  if (o.modern) {
    p.push(-2.05, 0, -2.2, PI / 2); modernBed(W); p.pop();
    p.push(-2.88, 0, -3.35, PI / 2); nightStand(W, { color: 0xe8e4dc }); p.pop();
  } else if (!o.noBed) {
    p.push(-2.05, 0, -2.2, PI / 2); F.bed(W, { w: o.bedW ?? 1.5, l: 2.0, wood: C.bed2 ?? 0x6a4428 }); p.pop();
    p.push(-2.88, 0, -3.25, PI / 2); nightStand(W); p.pop();
    p.push(-2.88, 0, -1.15, PI / 2); nightStand(W, { lamp: o.lamps !== false }); p.pop();
    p.push(-3.1, 0, -2.2, PI / 2); F.wallCarpet(W, 2.0, 1.2, 0.95, { green: !!o.greenCarpet }); p.pop();
  }
  if (!o.noWardrobe) { p.push(0.7, 0, -3.3, -PI / 2); F.wardrobe(W, { w: 1.2 }); p.pop(); }
  if (!o.noDresser) { p.push(-0.05, 0, -4.0, 0); dressingTable(W); p.pop(); }
  F.ceilingBulb(W, -1.0, h, -2.0, { shade: C.shade ?? 0xe8d0b0, intensity: 5 });
  // ---- the people of the flat, where they sit (for the NPCs, data/npcsBloc.js)
  return o.r;
}

// a closed balcony: the slab, the parapet (or the whole wall, in brick), glazing above it, a bulb
function balcony(W, cell, f, o) {
  const p = W.p, h = FLAT.h, { x0, x1, z0, z1 } = BAL, kind = f.balcony;
  const col = W.cell.col;
  // the façade between the living room and the balcony (its outside face), with the door and the window
  const FAC = 0xb4b0a6;
  blk(W, 'panel', -3.2, 0, 4.3, BAL.door - 0.42, h, z0, { col: true, color: FAC, tm: 2.8 });
  blk(W, 'panel', BAL.door + 0.42, 0, 4.3, 0.3, h, z0, { col: true, color: FAC, tm: 2.8 });
  blk(W, 'panel', BAL.door - 0.42, 2.1, 4.3, BAL.door + 0.42, h, z0, { color: FAC, tm: 2.8 });
  p.push(BAL.win, 0, z0 + 0.004, 0);
  p.box('paint', 1.4, 1.46, 0.03, 0, 0.82, 0, { color: 0xf2f2ee, cast: false });
  p.quad('windowDark', 1.25, 1.3, 0, 1.55, 0.02, { cast: false });
  p.pop();
  doorway(W, 'x', 4.4, BAL.door, 0.8, 2.1, { color: 0xf2f2ee });
  p.box('concrete', 0.84, 0.05, 0.3, BAL.door, 0, 4.4, { color: 0xa8a49a, cast: false });                 // the threshold
  // the slab and its ceiling (the neighbours' slab, upstairs)
  blk(W, 'concrete', x0, -0.12, z0, x1, -0.02, z1, { color: 0xa8a090, tm: 1.2 });
  blk(W, 'concrete', x0 - 0.05, h, z0, x1 + 0.05, h + 0.12, z1 + 0.05, { color: 0xc8c4b8 });
  // walls: a parapet a metre high (all the way up, for the brick), front and sides; colliders all the way up
  const mat = kind === 'brick' ? 'brick' : kind === 'wood' ? 'wood' : kind === 'tin' ? 'tin' : 'concrete';
  const pc = kind === 'tin' ? 0x6a8a6a : kind === 'glass' ? 0xd8d2c4 : kind === 'wood' ? 0x9a7048 : 0xffffff;
  const top = kind === 'brick' ? h : 1.0;
  blk(W, mat, x0, 0, z1 - 0.08, x1, top, z1, { color: pc, tm: 1.2 });
  blk(W, mat, x0, 0, z0, x0 + 0.08, top, z1 - 0.08, { color: pc, tm: 1.2 });
  blk(W, mat, x1 - 0.08, 0, z0, x1, top, z1 - 0.08, { color: pc, tm: 1.2 });
  col.addBox(x0, 0, z1 - 0.1, x1, h, z1 + 0.05); col.addBox(x0 - 0.05, 0, z0, x0 + 0.1, h, z1); col.addBox(x1 - 0.1, 0, z0, x1 + 0.05, h, z1);
  const frame = kind === 'wood' ? 0x7a5432 : kind === 'tin' ? 0xb8bcc0 : 0xf2f2ee;
  if (kind === 'brick') {
    // a window the size of a radio, and the radio
    p.push((x0 + x1) / 2, 0, z1 - 0.085, PI);
    p.box('paint', 1.0, 1.0, 0.04, 0, 1.0, 0, { color: 0xf2f2ee, cast: false });
    p.quad('windowIn', 0.86, 0.86, 0, 1.5, 0.025, { cast: false });
    p.pop();
  } else {
    const gy = top, gh = h - top;
    p.box('paint', x1 - x0, 0.06, 0.1, (x0 + x1) / 2, gy, z1 - 0.05, { color: frame, cast: false });
    for (let i = 0; i < 3; i++) {
      const px = x0 + (x1 - x0) / 6 + i * ((x1 - x0) / 3);
      p.quad('windowIn', (x1 - x0) / 3 - 0.08, gh - 0.1, px, gy + gh / 2, z1 - 0.06, { ry: PI, cast: false });
    }
    for (let i = 0; i <= 3; i++) p.box('paint', 0.06, gh, 0.08, x0 + 0.03 + i * ((x1 - x0 - 0.06) / 3), gy, z1 - 0.05, { color: frame, cast: false });
    for (const [x, ry] of [[x0 + 0.085, PI / 2], [x1 - 0.085, -PI / 2]]) {
      p.quad('windowIn', z1 - z0 - 0.2, gh - 0.1, x, gy + gh / 2, (z0 + z1) / 2, { ry, cast: false });
      p.box('paint', 0.08, 0.06, z1 - z0, x, gy, (z0 + z1) / 2, { color: frame, cast: false });
    }
  }
  F.ceilingBulb(W, (x0 + x1) / 2, h, (z0 + z1) / 2, { intensity: 3, distance: 5, color: 0xfff0d8 });
}

// ---------------------------------------------------------------- the eight, each with its own
const item = (cell, id, x, y, z, o = {}) => spawnItem(cell, id, x, y, z, o);
const note = (W, text, x, y, z, ry, o = {}) => signAt(W, text, o.style ?? 'paper', o.w ?? 0.4, o.h ?? 0.3, x, y, z, { px: 40, back: false, ry, ...o });

const BUILD = {
  // ---- Ap. 1: Doamna Rozalia Croitoru, administrator of the Asociația de Proprietari since 1991
  1: {
    colors: { living: 0xe8dcc8, bed: 0xe0d8e8, hall: 0xe8e0cc, parchet: 0xd0a878 },
    noTapestry: true,
    build(W, cell, r) {
      const p = W.p;
      // the administration: a desk against the end wall, the register, the board of keys over it, the
      // envelope of 1997 («RELEU — 40.000»), the stamp of the Asociație
      p.push(-2.75, 0, 3.4, PI / 2); F.desk(W, { papers: true }); p.pop();
      p.push(-2.0, 0, 3.4, -PI / 2); F.chair(W, { color: 0x5a3a20 }); p.pop();
      item(cell, 'registruAsociatie', -2.8, 0.78, 3.25, { uid: 'bloc:registru', owner: 'rozalia', rot: 0.15 });
      p.box('paint', 0.16, 0.1, 0.12, -2.85, 0.78, 3.9, { color: 0x3a6a3a, cast: false });                 // the stamp pad
      p.box('paint', 0.22, 0.012, 0.11, -2.65, 0.78, 2.85, { color: 0xe8d8a0, cast: false });               // the envelope
      p.push(-3.1, 0, 3.4, PI / 2);
      p.box('wood', 0.6, 0.7, 0.03, 0, 1.3, 0.015, { color: 0x8a6a48, cast: false });
      for (let i = 0; i < 12; i++) p.box('metal', 0.02, 0.06, 0.02, -0.24 + (i % 4) * 0.16, 1.45 + Math.floor(i / 4) * 0.18, 0.04, { color: 0x8a8a80, cast: false });
      signAt(W, 'CHEI', 'paper', 0.2, 0.07, 0, 1.92, 0.035, { px: 32, back: false });
      p.pop();
      item(cell, 'cheiaTerasei', -3.05, 1.38, 3.16, { uid: 'bloc:cheiaTerasei', owner: 'rozalia', rot: PI / 2 });
      item(cell, 'cheiaSubsol', -3.05, 1.56, 3.48, { uid: 'bloc:cheiaSubsol', owner: 'rozalia', rot: PI / 2 });
      addContainer(cell, { id: 'bloc_ap1:sertar', name: 'Sertarul Asociației', ro: 'Sertarul', verb: 'Caută în', pos: V(-2.75, 0.6, 3.6), radius: 0.45, owner: 'rozalia', contents: [['newspaper', 1], ['spoon', 1]] });
      note(W, 'ASOCIAȚIA DE PROPRIETARI\nBLOC A1 — SC. A\nCHITANȚIER 1991–2026', -1.7, 1.75, 0.33, 0, { w: 0.5, h: 0.3 });
      p.push(1.0, 0, 2.6, -PI / 2); F.calendarWall(W, 0, 1.6); p.pop();
      note(W, 'MARȚI ✗ MARȚI ✗ MARȚI ✗\nMARȚI ✗ MARȚI ✗ MARȚI', 0.985, 1.25, 2.6, -PI / 2, { w: 0.42, h: 0.14 });
      p.push(-3.1, 0, -0.6, PI / 2); F.iconCorner(W); p.pop();
      item(cell, 'zacusca', r.kitchenTable.x - 0.15, r.kitchenTable.y, r.kitchenTable.z, { owner: 'rozalia' });
      for (let i = 0; i < 4; i++) plant(W, -2.75 + i * 0.32, 0.83, 4.08, { flower: [0xd02030, 0xf0a0c0, 0xd02030, 0xf8f8f8][i] });
      addContainer(cell, { id: 'bloc_ap1:sifonier', name: 'Șifonierul Doamnei Rozalia', ro: 'Șifonierul', pos: V(0.6, 1.0, -3.3), radius: 0.6, owner: 'rozalia', contents: [['batic', 1], ['doily', 2], ['wallet', 1]] });
    },
  },
  // ---- Ap. 2: Colonelul (r.) Traian Pârvu: order, the registers, the radio, the binoculars, a stove of his own
  2: {
    colors: { living: 0xd8d4c4, bed: 0xd0d4d0, hall: 0xd8d4c4, parchet: 0xb89870, armchair: 0x3a4a3a, shade: 0xc8c8b8, wallMat: 'plaster', tiles: 0xd8dcd0, bathTiles: 0xc8d4c8 },
    noTapestry: true, noWallUnit: true, noSofa: true, greenCarpet: true, bedW: 0.95, lamps: false, noDresser: true,
    build(W, cell, r) {
      const p = W.p;
      // the registers of entries and exits, 1990 to last year, in a row; the map of the commune with pins
      p.push(-2.92, 0, 2.6, PI / 2); const sh = F.shelf(W, 1.4, 1.6, 4, { color: 0x4a3a2a }); p.pop();
      for (let s = 0; s < 3; s++) for (let i = 0; i < 12; i++) p.box('bookCover', 0.2, 0.3, 0.04, -2.92, sh.slots[s], 2.02 + i * 0.1, { color: [0x2a4a2a, 0x3a3a2a, 0x4a2a1a][(i + s) % 3], cast: false });
      item(cell, 'registruIntrari', -2.92, sh.slots[3], 2.55, { uid: 'bloc:registru1997', owner: 'parvu', rot: PI / 2 });
      p.push(-1.75, 0, 0.32, 0);
      p.box('paint', 1.2, 0.9, 0.02, 0, 1.2, 0.01, { color: 0xd8d0b0, cast: false });
      for (let i = 0; i < 9; i++) p.sphere('paint', 0.015, -0.45 + (i * 37 % 90) / 100, 1.3 + (i * 23 % 60) / 100, 0.03, { color: [0xc81a1a, 0x1a3ac8, 0x1a1a1a][i % 3], cast: false });
      signAt(W, 'COMUNA BORCANU — 1:5000', 'paper', 0.5, 0.06, 0, 2.18, 0.025, { px: 32, back: false });
      F.photoFrame(W, 0.95, 1.4, { color: 0x6a6a5a });
      p.pop();
      note(W, 'PROMOȚIA 1968\nȘCOALA MILITARĂ\nDE OFIȚERI ACTIVI', -0.8, 2.0, 0.33, 0, { w: 0.42, h: 0.2 });
      // the desk under the window: the radio (România Actualități, the news on the hour), the binoculars
      p.push(-0.65, 0, 3.75, PI); F.desk(W, {}); p.pop();
      p.push(-0.65, 0, 3.05, 0); F.chair(W, { color: 0x4a3a2a }); p.pop();
      p.box('paint', 0.36, 0.2, 0.22, -0.4, 0.78, 3.8, { color: 0x4a3a2a, cast: false });
      p.box('paint', 0.2, 0.12, 0.01, -0.4, 0.82, 3.685, { color: 0xc8b890, cast: false });
      for (const dx of [-0.05, 0.05]) p.box('paint', 0.08, 0.08, 0.14, -1.0 + dx, 0.78, 3.7, { color: 0x1a1a1a, cast: false });
      // a stove of his own (the heating stopped in 1997; the Colonel did not)
      p.push(-0.25, 0, 0.6, 0); p.box('metal', 0.5, 0.8, 0.45, 0, 0, 0, { color: 0x2a2a2a }); p.cyl('metal', 0.06, 0.06, 1.75, 0, 0.8, -0.1, { seg: 8, color: 0x3a3a3a, cast: false }); p.pop();
      W.cell.col.addBox(-0.5, 0, 0.375, 0.0, 0.85, 0.825);
      cell.addLight(V(-0.25, 0.4, 0.95), { color: 0xff8030, intensity: 1.8, distance: 3.5, flicker: 0.3 });
      // the army chest at the foot of the bed
      p.push(-2.6, 0, -3.9, 0); p.box('paint', 0.9, 0.45, 0.5, 0, 0, 0, { color: 0x4a5a3a }); signAt(W, 'PÂRVU T.', 'white', 0.3, 0.08, 0, 0.3, 0.26, { px: 32, back: false }); p.pop();
      W.cell.col.addBox(-3.05, 0, -4.15, -2.15, 0.45, -3.65);
      addContainer(cell, { id: 'bloc_ap2:lada', name: 'Lada Militară', ro: 'Lada', verb: 'Caută în', pos: V(-2.6, 0.4, -3.9), radius: 0.5, owner: 'parvu', contents: [['medalieMilitara', 1], ['cigarettes', 1]] });
      note(W, 'ORDINEA ESTE\nO FORMĂ DE\nLIBERTATE', 0.985, 1.6, -2.3, -PI / 2, { w: 0.34, h: 0.24 });
      item(cell, 'tuica', r.kitchenTable.x + 0.15, r.kitchenTable.y, r.kitchenTable.z, { owner: 'parvu' });
    },
  },
  // ---- Ap. 3: Nea Ghiță and Tanti Saveta Pop; Sorin is in Stuttgart, and his television is in its box
  3: {
    colors: { living: 0xf0dcc8, bed: 0xf0d8d8, hall: 0xf0e4cc, kitchen: 0xf8e8c8, tiles: 0xd8e8d0, armchair: 0x8a4a3a, parchet: 0xc89868 },
    kitchenJars: 3, pot: 0xc85a3a, noTapestry: true,
    build(W, cell, r) {
      const p = W.p;
      // the box: a television, 65 inches, from Sorin, Christmas 2019, never opened («it is too good»)
      p.push(0.85, 0, 3.4, -PI / 2);
      p.box('paint', 1.55, 0.98, 0.2, 0, 0, 0, { color: 0xc8a878 });
      signAt(W, 'SMART TV\n65"', 'white', 0.5, 0.26, 0, 0.62, 0.105, { px: 48, back: false });
      signAt(W, 'DE LA SORIN\nCRĂCIUN 2019', 'hand', 0.42, 0.18, 0.35, 0.25, 0.106, { px: 40, back: false });
      p.pop();
      W.cell.col.addOBB(0.85, 3.4, 0.78, 0.12, -PI / 2, 0, 1.0);
      // Sorin everywhere: the diploma, Stuttgart, the Mercedes, the wedding they did not go to
      p.push(-3.1, 0, 2.3, PI / 2);
      for (let i = 0; i < 5; i++) F.photoFrame(W, -1.0 + i * 0.5, 1.85 - (i % 2) * 0.06, { color: [0x8a9aa8, 0x6a7a5a, 0xa89a8a, 0x5a6a7a, 0x9a8a7a][i] });
      p.pop();
      note(W, 'SORIN — STUTTGART\n«Mamă, vin de Crăciun.»\n(2019, 2020, 2021, 2022,\n2023, 2024, 2025)', -3.085, 1.35, 2.3, PI / 2, { w: 0.46, h: 0.3 });
      item(cell, 'scrisoareSorin', -0.95, 0.47, 2.1, { uid: 'bloc:scrisoareSorin', owner: 'pop', rot: 0.3 });
      // the kitchen: sarmale, the jars of the autumn on the fridge
      item(cell, 'sarmale', r.kitchenTable.x + 0.1, r.kitchenTable.y, r.kitchenTable.z, { owner: 'pop' });
      item(cell, 'zacusca', r.kitchenTable.x - 0.2, r.kitchenTable.y, r.kitchenTable.z + 0.1, { owner: 'pop' });
      for (let i = 0; i < 6; i++) jarProp(W, 1.32 + (i % 3) * 0.17, 1.45, 2.6 + Math.floor(i / 3) * 0.2, { contents: [0xa8401c, 0x9aa860][i % 2] });
      // the balcony: tomatoes (Domnul Vânătoru has written to the Asociație about them twenty-three times),
      // the barrel of cabbage, the jars of the winter
      for (let i = 0; i < 4; i++) tomatoPlant(W, BAL.x0 + 0.5 + i * 0.6, 0, BAL.z1 - 0.35);
      p.push(-0.05, 0, 5.3, 0); barrel(W, { s: 0.7 }); p.pop();
      signAt(W, 'VARZĂ', 'paper', 0.2, 0.08, -0.05, 0.72, 5.03, { px: 32, back: false, ry: PI });
      for (let i = 0; i < 8; i++) jarProp(W, BAL.x0 + 0.15 + (i % 2) * 0.17, 0, BAL.z0 + 0.62 + Math.floor(i / 2) * 0.17, { contents: [0x9aa860, 0xa8401c, 0xc8501c][i % 3] });
      item(cell, 'tomato', BAL.x0 + 1.3, 1.0, BAL.z1 - 0.04, { owner: 'pop' });
      addContainer(cell, { id: 'bloc_ap3:frigider', name: 'Frigiderul Familiei Pop', ro: 'Frigiderul', pos: V(1.55, 0.9, 2.9), radius: 0.5, owner: 'pop', contents: [['telemea', 1], ['sausage', 1], ['bereGermana', 2]] });
      addContainer(cell, { id: 'bloc_ap3:sifonier', name: 'Șifonierul', ro: 'Șifonierul', pos: V(0.6, 1.0, -3.3), radius: 0.6, owner: 'pop', contents: [['batic', 1], ['wallet', 1], ['lei1994', 1]] });
      p.push(-3.1, 0, -0.6, PI / 2); F.iconCorner(W); p.pop();
    },
  },
  // ---- Ap. 4: Inginerul Bujor Mănescu, chief engineer of the Combinat (1979–1991); a drafting table instead of a sofa
  4: {
    colors: { living: 0xdcd8cc, bed: 0xd4d8dc, hall: 0xdcd8cc, parchet: 0xb89870, wallUnit: 0x5a4a3a, armchair: 0x4a4a52, tiles: 0xe8e4d4, bathTiles: 0xe0e8e8 },
    greenCarpet: true,
    noSofa: true, noCoffee: true, noRug: true, noTapestry: true, noDresser: true, bedW: 0.95,
    build(W, cell, r) {
      const p = W.p;
      // the drafting table, at the window, with the Combinat on it
      p.push(-0.9, 0, 3.4, PI);
      for (const s of [-1, 1]) p.box('metal', 0.05, 0.85, 0.05, s * 0.6, 0, 0, { color: 0x3a3a3a });
      p.boxC('wood', 1.4, 0.04, 0.95, 0, 1.0, 0.05, { rx: 0.35, color: 0xd8d0b8 });
      p.boxC('paint', 1.2, 0.012, 0.8, 0, 1.03, 0.05, { rx: 0.35, color: 0xe8ecf0 });
      for (let i = 0; i < 6; i++) p.boxC('paint', 0.9 - i * 0.1, 0.002, 0.004, 0, 1.042, -0.2 + i * 0.1, { rx: 0.35, color: 0x2a4a8a, cast: false });
      p.boxC('wood', 1.2, 0.02, 0.04, 0, 0.92, 0.42, { rx: 0.35, color: 0x8a6a40, cast: false });         // the T-square
      p.pop();
      W.cell.col.addOBB(-0.9, 3.4, 0.7, 0.45, PI, 0, 1.1);
      p.push(-0.9, 0, 2.7, 0); F.chair(W, { color: 0x4a3a2a }); p.pop();
      addContainer(cell, { id: 'bloc_ap4:planseta', name: 'Sertarul Planșetei', ro: 'Sertarul', verb: 'Caută în', pos: V(-0.9, 0.75, 3.1), radius: 0.5, owner: 'bujor', contents: [['ordinul1988', 1], ['planurileCombinatului', 1]] });
      // the books of a man who calculated everything, the diploma, the model of the Combinat on the wall unit
      p.push(-2.92, 0, 2.6, PI / 2); F.bookshelf(W, 1.0); p.pop();
      note(W, 'INSTITUTUL POLITEHNIC\nBUCUREȘTI — 1975\nING. MĂNESCU BUJOR', 0.985, 1.65, 3.2, -PI / 2, { w: 0.44, h: 0.28, style: 'plaque' });
      p.push(-1.75, 2.19, 0.53, 0);
      p.box('paint', 0.6, 0.06, 0.3, 0, 0, 0, { color: 0x8a867c, cast: false });
      for (let i = 0; i < 4; i++) p.box('paint', 0.1, 0.08 + i * 0.03, 0.12, -0.22 + i * 0.15, 0.06, 0, { color: 0xb8b4a8, cast: false });
      p.cyl('paint', 0.02, 0.02, 0.3, 0.22, 0.06, 0.08, { seg: 6, color: 0xa83a2a, cast: false });
      p.pop();
      note(W, 'PORUMBEII — DOSAR NR. 3\n(1999–2026)', 0.985, 1.25, 2.0, -PI / 2, { w: 0.4, h: 0.18 });
      // the balcony is a workshop: a bench and a vice, timber, and the droppings of somebody else's pigeons
      p.push(-1.3, 0, 5.3, PI);
      p.box('wood', 1.6, 0.8, 0.5, 0, 0, 0, { color: 0x7a5a38 });
      p.box('metal', 0.18, 0.14, 0.12, -0.5, 0.8, 0.0, { color: 0x3a4a5a, cast: false });
      p.pop();
      W.cell.col.addBox(-2.1, 0, 5.05, -0.5, 0.8, 5.55);
      for (let i = 0; i < 5; i++) p.box('woodH', 0.1, 1.6, 0.05, BAL.x1 - 0.45 + i * 0.07, 0, BAL.z0 + 0.15, { rz: -0.1, color: 0x9a7a52, cast: false });
      for (let i = 0; i < 14; i++) p.box('paint', 0.05, 0.004, 0.04, BAL.x0 + 0.4 + (i * 43 % 300) / 100, 0.002, BAL.z0 + 0.1 + (i * 29 % 40) / 100, { color: 0xf2f2ee, cast: false });
      for (let i = 0; i < 8; i++) p.box('paint', 0.04, 0.03, 0.004, BAL.x0 + 0.3 + (i * 37 % 300) / 100, 1.2 + (i * 17 % 120) / 100, BAL.z1 - 0.07, { color: 0xf2f2ee, cast: false });
      addContainer(cell, { id: 'bloc_ap4:sifonier', name: 'Șifonierul Inginerului', ro: 'Șifonierul', pos: V(0.6, 1.0, -3.3), radius: 0.6, owner: 'bujor', contents: [['workJacket', 1], ['wallet', 1]] });
      note(W, 'ELENA MĂNESCU\n1950 – 2014', -3.085, 1.6, -0.75, PI / 2, { w: 0.3, h: 0.16 });
    },
  },
  // ---- Ap. 5: Marius, Andreea and Darius Stoica, back from Valencia: a flat television, an air conditioner, a boiler of their own
  5: {
    colors: { living: 0xf4f4f0, bed: 0xe8f0f4, hall: 0xf2f2ee, kitchen: 0xf8f8f4, tiles: 0xf4f4f4, bathTiles: 0xe8e8e8, parchet: 0xe0c8a0, wallUnit: 0xf0f0ec, armchair: 0x3a6a8a, cab: 0xf4f4f4, cabTop: 0x5a5a5a, shoes: 0xf0f0ec, shade: 0xf8f8f8, wallMat: 'plaster', sofa: 0x7a8088 },
    tv: false, noTapestry: true, noArmchair: true, noRug: true, noDresser: true, modern: true, kitchenJars: 0, phone: 0xf0f0f0,
    build(W, cell, r) {
      const p = W.p;
      // the flat television on the wall unit, the air conditioner over the window, the boiler over the fridge
      p.box('paint', 1.2, 0.7, 0.05, -1.75, 1.15, 0.8, { color: 0x1a1a1c, cast: false });
      p.box('crt', 1.12, 0.62, 0.005, -1.75, 1.19, 0.826, { color: 0x6a7a8a, cast: false });
      p.box('paint', 0.9, 0.28, 0.22, -0.65, 2.27, 4.08, { color: 0xf4f4f4, cast: false });
      p.box('paint', 0.8, 0.03, 0.02, -0.65, 2.29, 3.965, { color: 0x9a9a9a, cast: false });
      p.box('paint', 0.28, 0.62, 0.42, 1.36, 1.5, 2.72, { color: 0xf0f0f0, cast: false });
      signAt(W, 'CENTRALĂ', 'white', 0.16, 0.05, 1.505, 1.95, 2.72, { px: 32, back: false, ry: PI / 2 });
      // Valencia: the scarf, the paella pan, the calendar of the supermarket, the photo at the sea
      p.box('cloth', 0.15, 0.9, 0.02, -2.9, 1.3, 4.17, { color: 0xf07a1a, cast: false });
      p.cylC('metal', 0.26, 0.26, 0.03, 1.215, 1.7, 3.72, { rz: PI / 2, seg: 12, color: 0x3a3a3a, cast: false });
      note(W, 'VALENCIA 2010–2025\nPLAYA DE LA MALVARROSA', -3.085, 1.6, 2.5, PI / 2, { w: 0.42, h: 0.2 });
      note(W, 'SUPERMERCADO — 2025', 1.215, 1.8, 3.25, PI / 2, { w: 0.26, h: 0.1 });
      // Darius: his toys, his drawing on the fridge, his sofa bed
      for (let i = 0; i < 6; i++) p.box('paint', 0.08, 0.08, 0.08, -2.4 + (i % 3) * 0.15, 0.0, 1.4 + Math.floor(i / 3) * 0.15, { color: [0xd02020, 0x2050c0, 0xe0c020, 0x20a040][i % 4], ry: i, cast: false });
      p.cyl('paint', 0.11, 0.11, 0.22, -2.6, 0, 1.0, { seg: 10, color: 0xf0f0f0, cast: false });
      note(W, 'DARIUS', 1.83, 1.05, 2.72, PI / 2, { w: 0.18, h: 0.12, style: 'hand' });
      item(cell, 'vedereValencia', 1.5, 1.45, 2.85, { uid: 'bloc:vedereValencia', owner: 'stoica', rot: 0.3 });
      item(cell, 'cheieMarius', 2.95, 0.9, -0.45, { uid: 'bloc:cheieMarius', owner: 'stoica', rot: -PI / 2 });
      item(cell, 'wine', r.kitchenTable.x + 0.15, r.kitchenTable.y, r.kitchenTable.z, { owner: 'stoica' });
      addContainer(cell, { id: 'bloc_ap5:frigider', name: 'Frigiderul Familiei Stoica', ro: 'Frigiderul', pos: V(1.55, 0.9, 2.9), radius: 0.5, owner: 'stoica', contents: [['chorizo', 1], ['telemea', 1], ['beer', 2]] });
      addContainer(cell, { id: 'bloc_ap5:sifonier', name: 'Dulapul', ro: 'Dulapul', pos: V(0.6, 1.0, -3.3), radius: 0.6, owner: 'stoica', contents: [['tracksuit', 1], ['wallet', 1]] });
    },
  },
  // ---- Ap. 6: Nea Zenovie Porumbaru, columbofil, postman of the commune (1971–2004)
  6: {
    colors: { living: 0xe0dcc8, bed: 0xe0d8c8, hall: 0xe0dcc8, parchet: 0xb8956a, wallUnit: 0x6a4a2a, armchair: 0x6a5a3a, tiles: 0xd8e4ec, bathTiles: 0xc8dce8 },
    noRug: true,
    build(W, cell, r) {
      const p = W.p;
      // the trophies on the wall unit, the race clock, the rings, the bag of the post on its peg
      for (let i = 0; i < 5; i++) p.cyl('gold', 0.05, 0.03, 0.18 + (i % 2) * 0.06, -2.85 + i * 0.12, 2.19, 0.5, { seg: 7, color: 0xd8b040, cast: false });
      note(W, 'CUPA JUDEȚULUI URLAȚI\nFULGERUL — LOCUL I\n1986', 0.3, 1.75, 0.33, 0, { w: 0.42, h: 0.22, style: 'plaque' });
      p.box('paint', 0.26, 0.16, 0.2, -0.62, 0.465, 2.15, { color: 0x3a3a3a, cast: false });             // the constatator, the race clock
      p.box('paint', 0.12, 0.06, 0.004, -0.62, 0.55, 2.252, { color: 0xe8e4d8, cast: false });
      p.box('paint', 0.1, 0.34, 0.42, 3.0, 1.0, 1.3, { color: 0x6a5a2a, cast: false });                  // the bag of the post
      signAt(W, 'POȘTA', 'white', 0.16, 0.06, 2.945, 1.3, 1.3, { px: 32, back: false, ry: -PI / 2 });
      item(cell, 'inelConcurs', -1.05, 0.465, 2.08, { uid: 'bloc:inelFulger', owner: 'zenovie' });
      // the box of letters never delivered (1995: no stamps came that year)
      p.push(-2.8, 0, 1.45, PI / 2); p.box('paint', 0.45, 0.32, 0.36, 0, 0, 0, { color: 0xb89868 }); p.pop();
      W.cell.col.addBox(-3.0, 0, 1.2, -2.6, 0.32, 1.7);
      signAt(W, 'NELIVRATE 1995', 'hand', 0.3, 0.08, -2.61, 0.2, 1.45, { px: 32, back: false, ry: PI / 2 });
      addContainer(cell, { id: 'bloc_ap6:scrisori', name: 'Scrisori Nelivrate (1995)', ro: 'Cutia', verb: 'Caută în', pos: V(-2.75, 0.45, 1.45), radius: 0.4, owner: 'zenovie', contents: [['scrisoare1995', 1]] });
      // the balcony is the loft: wire, perches, nest boxes, corn, and thirty of them
      syncLoft(W, cell);
      p.push(-2.9, 0, 3.95, 0); sack(W, { color: 0xd8c890 }); p.pop();
      for (let i = 0; i < 12; i++) p.box('paint', 0.04, 0.004, 0.035, BAL.x0 + 0.3 + (i * 41 % 280) / 100, 0.003, BAL.z0 + 0.05 + (i * 17 % 18) / 100, { color: 0xf2f2ee, cast: false });
      p.box('paint', 0.12, 0.004, 0.03, -2.4, 0.003, 3.9, { color: 0xc8c8d0, ry: 0.6, cast: false });
      addContainer(cell, { id: 'bloc_ap6:porumbar', name: 'Porumbarul', ro: 'Porumbarul', verb: 'Caută în', pos: V(-1.4, 1.0, 4.75), radius: 0.7, owner: 'zenovie', contents: [['porumbBoabe', 4], ['penaPorumbel', 3]] });
      item(cell, 'mamaliga', r.kitchenTable.x, r.kitchenTable.y, r.kitchenTable.z, { owner: 'zenovie' });
    },
  },
  // ---- Ap. 7: Domnul Vânătoru, and the headquarters of the Liga Anti-Roșie (since 1991)
  7: {
    colors: { living: 0xe8e4d4, bed: 0xe0e0d4, hall: 0xe8e4d4, parchet: 0xc8a070, armchair: 0x5a4a62, tiles: 0xf0e4d4, bathTiles: 0xe8dcd0 },
    greenCarpet: true,
    noSofa: true, noRug: true, noTapestry: true, noWallUnit: true, bedW: 0.95,
    build(W, cell, r) {
      const p = W.p;
      // the workshop of placards: boards on trestles, paint, brushes, the letter R a hundred times
      p.push(-1.1, 0, 3.25, 0);
      p.box('wood', 2.0, 0.04, 0.9, 0, 0.74, 0, { color: 0xb89a6a });
      for (const s of [-1, 1]) for (const t of [-1, 1]) p.box('wood', 0.05, 0.74, 0.05, s * 0.85, 0, t * 0.35, { color: 0x6a5038, cast: false });
      p.box('paint', 0.9, 0.006, 0.6, -0.3, 0.78, 0.0, { color: 0xf0ecdc, cast: false });
      for (let i = 0; i < 3; i++) p.cyl('paint', 0.06, 0.06, 0.1, 0.5 + i * 0.13, 0.78, -0.2, { seg: 8, color: [0x1a1a1a, 0xc81a1a, 0x2a6a2a][i], cast: false });
      p.pop();
      W.cell.col.addBox(-2.1, 0, 2.8, -0.1, 0.78, 3.7);
      signAt(W, 'JOS ROȘ', 'handRed', 0.62, 0.22, -1.4, 0.79, 3.25, { px: 48, back: false, rx: -PI / 2 });
      // the placards, leaning against the end wall
      const PL = ['JOS ROȘIILE!', 'ZACUSCĂ FĂRĂ ROȘII', '5, NU 6!', 'ROȘIA ESTE\nUN FRUCT', 'PĂTLĂGEA = ?', 'VINETE · ARDEI\nCEAPĂ · ULEI · SARE'];
      PL.forEach((t, i) => {
        const x = -2.95 + (i % 3) * 0.08, z = 0.9 + i * 0.4;
        p.push(x, 0, z, PI / 2);
        p.box('wood', 0.03, 1.4, 0.03, 0, 0, -0.05, { color: 0x8a6a40, cast: false });
        signAt(W, t, 'cardboard', 0.62, 0.42, 0, 1.25, 0.0, { px: 40, back: false, rx: -0.12 });
        p.pop();
      });
      // the newspapers, every one, with «roșii» circled; the letters to all of them; the photograph of 1991
      for (let i = 0; i < 6; i++) p.box('newspaper', 0.42, 0.06, 0.3, -0.2, i * 0.06, 0.55 + (i % 2) * 0.03, { color: 0xffffff, ry: i * 0.1, cast: false });
      p.cone('paint', 0.1, 0.24, -0.2, 0.36, 0.55, { seg: 8, color: 0xe8e4d8, cast: false });          // the megaphone, on the newspapers
      item(cell, 'scrisoareZiar', -0.7, 0.78, 3.1, { uid: 'bloc:scrisoareZiar', owner: 'vanatoru', rot: 0.2 });
      item(cell, 'pliantRosii', -0.45, 0.78, 3.45, { owner: 'vanatoru' });
      note(W, 'LIGA ANTI-ROȘIE\nPRIMA ȘEDINȚĂ\n14 SEPTEMBRIE 1991', -1.75, 1.7, 0.33, 0, { w: 0.44, h: 0.26 });
      note(W, 'COMBINATUL BORCANU\nCONTROLOR CALITATE\nVÂNĂTORU — 1972', 0.985, 1.6, 2.9, -PI / 2, { w: 0.4, h: 0.24, style: 'plaque' });
      // the balcony: placards drying on a line, and not one plant
      for (let i = 0; i < 3; i++) signAt(W, ['JOS ROȘIILE!', 'NU!', '5'][i], 'cardboard', 0.7, 0.4, BAL.x0 + 0.7 + i * 1.0, 1.4, BAL.z0 + 0.6, { px: 40, back: false, ry: PI });
      p.box('metal', 3.0, 0.012, 0.012, -1.4, 1.62, BAL.z0 + 0.62, { color: 0xd8d8d8, cast: false });
      addContainer(cell, { id: 'bloc_ap7:arhiva', name: 'Arhiva Ligii', ro: 'Arhiva', verb: 'Caută în', pos: V(-0.2, 0.5, 0.6), radius: 0.5, owner: 'vanatoru', contents: [['pliantRosii', 3], ['newspaper', 2]] });
      item(cell, 'onion', r.kitchenTable.x, r.kitchenTable.y, r.kitchenTable.z, { owner: 'vanatoru' });
    },
  },
  // ---- Ap. 8: Domnul Iosif Radu, YO2-IR, radio amateur, technician of the Radioficare (1974–1999)
  8: {
    colors: { living: 0xd8dce0, bed: 0xd8d8d0, hall: 0xd8dce0, parchet: 0xb89870, armchair: 0x4a5a6a, wallMat: 'plaster', tiles: 0xe0d8c8, bathTiles: 0xd8e0d0 },
    noSofa: true, noCoffee: true, noRug: true, noTapestry: true, noWallUnit: true, bedW: 0.95,
    build(W, cell, r) {
      const p = W.p;
      // the shack: a desk of radios, the key, the microphone; QSL cards from everywhere over a map of the world
      p.push(-1.1, 0, 3.75, PI); F.desk(W, {}); p.pop();
      for (let i = 0; i < 3; i++) {
        p.box('paint', 0.4, 0.16, 0.3, -1.6 + i * 0.45, 0.78, 3.82, { color: [0x2a2a2e, 0x3a3a34, 0x4a4a4a][i], cast: false });
        p.box('paint', 0.3, 0.06, 0.005, -1.6 + i * 0.45, 0.86, 3.665, { color: 0x4ad06a, cast: false });
      }
      p.box('paint', 0.36, 0.16, 0.3, -1.15, 0.94, 3.82, { color: 0x2a2a2e, cast: false });
      p.box('metal', 0.08, 0.03, 0.12, -0.6, 0.78, 3.5, { color: 0x2a2a2a, cast: false });                  // the Morse key
      p.cyl('metal', 0.015, 0.02, 0.22, -0.45, 0.78, 3.6, { seg: 6, color: 0x2a2a2a, cast: false });        // the microphone
      p.push(-0.65, 0, 3.05, 0); F.chair(W, { color: 0x3a3a3a }); p.pop();
      p.push(-1.75, 0, 0.32, 0);
      p.box('paint', 1.6, 0.9, 0.01, 0, 1.25, 0.012, { color: 0x6a9ac8, cast: false });
      for (let i = 0; i < 7; i++) p.box('paint', 0.18 + (i % 3) * 0.06, 0.12 + (i % 2) * 0.05, 0.004, -0.6 + i * 0.2, 1.4 + (i % 3) * 0.15, 0.02, { color: 0x8aa868, cast: false });
      for (let i = 0; i < 16; i++) p.box('paint', 0.14, 0.09, 0.006, -0.7 + (i % 8) * 0.19, 2.25 - Math.floor(i / 8) * 0.12, 0.022, { color: [0xf0e8d0, 0xe8d0a0, 0xd0e0f0, 0xf0d0d0][i % 4], ry: (i % 3 - 1) * 0.05, cast: false });
      p.pop();
      note(W, 'QSL — YO2-IR\nBORCANU DE JOS\nJUD. URLAȚI', -0.15, 1.75, 0.33, 0, { w: 0.34, h: 0.22 });
      // the tapes: everything since 1989 (the Revolution on two cassettes)
      p.push(-2.92, 0, 1.6, PI / 2); const sh = F.shelf(W, 1.2, 1.8, 5, { color: 0x4a3a2a }); p.pop();
      for (let s = 0; s < 4; s++) for (let i = 0; i < 9; i++) p.box('paint', 0.1, 0.065, 0.016, -2.9, sh.slots[s], 1.12 + i * 0.11, { color: [0x2a2a2a, 0xd8d0c0, 0x3a3a6a][i % 3], cast: false });
      item(cell, 'casetaRevolutie', -2.9, sh.slots[4], 1.5, { uid: 'bloc:casetaRevolutie', owner: 'iosif', rot: PI / 2 });
      // the relay of 1997, on its box, with a label
      p.push(0.5, 0, 0.5, 0); p.box('wood', 0.5, 0.72, 0.4, 0, 0, 0, { color: 0x5a4a3a }); p.pop();
      W.cell.col.addBox(0.25, 0, 0.3, 0.75, 0.72, 0.7);
      item(cell, 'releu1997', 0.5, 0.72, 0.5, { uid: 'bloc:releu1997', owner: 'iosif', rot: 0.2 });
      note(W, 'RELEU INTERFON\nPROPRIETATEA I. RADU\nNEPLĂTIT (1997)', 0.5, 0.5, 0.705, 0, { w: 0.34, h: 0.2 });
      // the soldering station; the cable out of the window, to the antenna on the roof
      p.box('paint', 0.3, 0.2, 0.28, -0.4, 0.78, 3.95, { color: 0x3a6a8a, cast: false });
      p.cylC('paint', 0.012, 0.012, 2.2, 0.15, 2.35, 4.1, { rz: PI / 2, seg: 4, color: 0x1a1a1a, cast: false });
      // the brick balcony: a second shack, and the mast of the antenna through the slab
      p.cyl('metal', 0.03, 0.03, FLAT.h, -2.75, 0, 5.55, { seg: 6, color: 0x8a8a8a, cast: false });
      p.push(-1.2, 0, 5.35, PI); P.table(W, { w: 1.2, d: 0.5, color: 0x6a5a48 }); p.pop();
      p.box('paint', 0.36, 0.2, 0.28, -1.4, 0.76, 5.35, { color: 0x2a2a2e, cast: false });
      p.box('paint', 0.3, 0.06, 0.005, -1.4, 0.84, 5.205, { color: 0xd0a02a, cast: false });
      addContainer(cell, { id: 'bloc_ap8:casete', name: 'Cutia cu Casete', ro: 'Cutia', verb: 'Caută în', pos: V(-2.85, 0.8, 1.6), radius: 0.5, owner: 'iosif', contents: [['casetaMeci', 1], ['copperWire', 1]] });
      item(cell, 'cafeaNes', r.kitchenTable.x, r.kitchenTable.y, r.kitchenTable.z, { owner: 'iosif' });
    },
  },
};
// Nea Zenovie's loft: on his balcony, or (moved, questsBloc.js) on the roof of the bloc
export function loftModel(W, x, y, z, w = 3.0, d = 1.1) {
  const p = W.p;
  p.push(x, y, z, 0);
  p.box('wood', w, 0.06, d, 0, 0.6, 0, { color: 0x8a7a5a });
  for (let i = 0; i < 6; i++) p.box('wood', 0.42, 0.36, 0.4, -w / 2 + 0.3 + i * 0.48, 1.25, -d / 2 + 0.22, { color: 0x9a8a62 });
  for (let i = 0; i < 6; i++) p.box('paint', 0.18, 0.18, 0.02, -w / 2 + 0.3 + i * 0.48, 1.32, -d / 2 + 0.43, { color: 0x1a1a1a, cast: false });
  for (let i = 0; i < 3; i++) p.box('wood', w - 0.2, 0.03, 0.03, 0, 0.9 + i * 0.35, d / 2 - 0.2 - i * 0.12, { color: 0x6a5a3a, cast: false });
  p.quad('wireMesh', w, 1.6, 0, 1.1, d / 2, { uv: [w * 2, 3.2], cast: false });
  p.box('paint', 0.3, 0.06, 0.2, 0.9, 0.66, 0.1, { color: 0x6a8aa8, cast: false });
  for (let i = 0; i < 12; i++) pigeon(W, -w / 2 + 0.25 + (i * 0.25) % (w - 0.4), 0.66 + (i % 3 === 0 ? 0.0 : i % 3 === 1 ? 0.92 : 1.27), (i % 2 ? -0.1 : 0.15), (i * 1.3) % (2 * PI));
  p.pop();
}
function syncLoft(W, cell) {
  // (built once, turned to face the flat; systems/bloc.js hides it, and its collider, when the pigeons have
  // gone up to the roof)
  cell.blocLoft = smallGroup(cell, (Wg) => { Wg.p.push((BAL.x0 + BAL.x1) / 2, 0, (BAL.z0 + BAL.z1) / 2 + 0.1, PI); loftModel(Wg, 0, 0, 0, 3.1, 1.05); Wg.p.pop(); });
  cell.blocLoftCol = cell.col.addBox(BAL.x0 + 0.05, 0, BAL.z0 + 0.25, BAL.x1 - 0.05, FLAT.h, BAL.z1);
  syncFlatLoft(cell);
}
export function syncFlatLoft(cell) {
  cell = cell || G.cells?.get?.('bloc_ap6');
  if (!cell || !cell.blocLoft) return;
  const up = !!FL().porumbeiTerasa;
  cell.blocLoft.visible = !up;
  cell.blocLoftCol.on = !up;
}

// ---------------------------------------------------------------- registering it all
export function registerBloc(cells) {
  const stairEnv = { ambient: 0xa8a69a, ground: 0x2a2a26, intensity: 1.05, fog: 0x0b0b0a, fogDensity: 0.012 };
  cells.register(mkCell('bloc', 'Bloc A1, Scara A', { owner: null, env: stairEnv, ceil: SC.top, ambience: 'interior', surface: 'stone' }, (W, cell) => buildStairwell(W, cell)));
  cells.register(mkCell('bloc_subsol', 'Subsolul Blocului A1', { owner: 'asociatia', env: { ambient: 0x8a8678, ground: 0x18160f, intensity: 0.85, fog: 0x070605, fogDensity: 0.035 }, ceil: 2.2, ambience: 'cellar', surface: 'stone' }, (W, cell) => buildBasement(W, cell)));
  const homeEnv = { ambient: 0xa89880, ground: 0x3a2a20, intensity: 1.12, fog: 0x0c0906, fogDensity: 0.01 };
  for (const f of FLATS) {
    const B = BUILD[f.n];
    cells.register(mkCell('bloc_ap' + f.n, 'Bloc A1 · ' + f.name, { owner: f.owner, env: homeEnv, ceil: FLAT.h }, (W, cell) => {
      const r = {};
      flatShell(W, cell, f, { ...B, r });
      B.build(W, cell, r);
    }));
  }
}

// ---------------------------------------------------------------- outside: the yard, the intercom, the roof
// (an exterior builder, world/regions.js) — benches, the Colonel's chair by the door, the table of the bloc,
// the carpet rack, the intercom panel; the roof made walkable (a rim, and colliders a metre high round its
// edge), the hatch from the stairwell, and the antenna of YO2-IR
export function buildBlocYard(W) {
  const p = W.p, cell = W.cell, Y = BLOC_YARD;
  const at = (o, rot, fn) => { const y = W.ground(o.x, o.z); p.push(o.x, y, o.z, rot); fn(y); p.pop(); };
  at(Y.benchN, -PI / 2, () => P.bench(W, { color: 0x3a6a4a }));
  at(Y.benchS, -PI / 2, () => P.bench(W, { color: 0x3a6a4a }));
  at(Y.chair, -PI / 2, () => F.chair(W, { color: 0x4a3a2a }));
  at(Y.table, 0, () => {
    P.table(W, { w: 1.3, d: 0.8, color: 0x7a6a52 });
    p.box('wood', 0.5, 0.05, 0.36, 0.1, 0.76, 0.0, { color: 0x8a5a2a, cast: false });                       // the table board, open
    for (const [x, z, r] of [[0, -0.75, 0], [0, 0.75, PI], [-1.0, 0, PI / 2], [1.0, 0, -PI / 2]]) { p.push(x, 0, z, r); P.plasticChair(W, { color: 0xf0f0ea }); p.pop(); }
  });
  at(Y.rack, 0, (y) => {
    // the carpet rack: two posts and a bar, and a carpet on it, always
    for (const s of [-1, 1]) P.groundedPost(W, 'metal', 0.06, 0.06, s * 1.1, 0, 1.75, { color: 0x4a4a46 });
    p.box('metal', 2.3, 0.05, 0.05, 0, 1.72, 0, { color: 0x4a4a46 });
    p.box('carpet', 1.6, 1.1, 0.02, 0, 0.62, 0.03, { color: 0xffffff, tm: 1.6 });
    W.cell.col.addOBB(Y.rack.x, Y.rack.z, 1.2, 0.08, 0, y, y + 1.8);
  });
  // the intercom panel, by the door: eight buttons and a grille
  {
    const [px, pz] = [Y.panel.x, Y.panel.z], y = W.ground(px, pz) + 0.2;
    p.push(px, y, pz, -PI / 2);
    p.box('metal', 0.22, 0.36, 0.04, 0, 1.15, 0, { color: 0x8a8a86, cast: false });
    for (let i = 0; i < 8; i++) p.box('paint', 0.05, 0.03, 0.012, -0.05 + (i % 2) * 0.1, 1.42 - Math.floor(i / 2) * 0.055, 0.025, { color: 0x2a2a2a, cast: false });
    for (let i = 0; i < 4; i++) p.box('paint', 0.12, 0.006, 0.01, 0, 1.2 - i * 0.02, 0.025, { color: 0x1a1a1a, cast: false });
    signAt(W, 'SUNAȚI TARE', 'hand', 0.2, 0.06, 0, 1.08, 0.03, { px: 32, back: false });
    p.pop();
  }
  // the roof: a rim round the edge, a hatch over the stairwell, the antenna of YO2-IR
  {
    const y0 = blocY(), top = y0 + BLOC.floors * BLOC.fh + 0.5;
    p.push(BLOC.x, top, BLOC.z, -PI / 2);
    const hw = BLOC.w / 2 + 0.2, hd = BLOC.d / 2 + 0.2;
    for (const [w, d, x, z] of [[2 * hw, 0.16, 0, hd - 0.08], [2 * hw, 0.16, 0, -hd + 0.08], [0.16, 2 * hd, hw - 0.08, 0], [0.16, 2 * hd, -hw + 0.08, 0]]) {
      p.box('concrete', w, 0.28, d, x, 0, z, { color: 0x9a968c, cast: false });
    }
    p.box('concrete', 0.9, 0.3, 0.9, 1.15, 0, 4.0, { color: 0xa8a49a });
    p.box('metal', 0.8, 0.04, 0.8, 1.15, 0.3, 4.0, { color: 0x5a5a52, cast: false });
    p.cyl('metal', 0.035, 0.035, 4.0, 5.4, 0, 2.5, { seg: 6, color: 0x8a8a8a, cast: false });
    for (let i = 0; i < 4; i++) p.box('metal', 1.4 - i * 0.25, 0.025, 0.025, 5.4, 3.0 + i * 0.3, 2.5, { color: 0x9a9a9a, cast: false });
    p.pop();
    // colliders: the rim (a metre up, so nobody walks off), the hatch, the hut of the old water tank
    const edge = (lx0, lz0, lx1, lz1) => {
      const [ax, az] = blocW(lx0, lz0), [bx, bz] = blocW(lx1, lz1);
      cell.col.addBox(Math.min(ax, bx), top, Math.min(az, bz), Math.max(ax, bx), top + 1.1, Math.max(az, bz));
    };
    edge(-hw, hd - 0.2, hw, hd); edge(-hw, -hd, hw, -hd + 0.2); edge(hw - 0.2, -hd, hw, hd); edge(-hw, -hd, -hw + 0.2, hd);
    const [hx, hz] = blocW(1.15, 4.0);
    cell.col.addBox(hx - 0.45, top, hz - 0.45, hx + 0.45, top + 0.34, hz + 0.45);
    const [tx, tz] = blocW(3, 0);
    cell.col.addBox(tx - 1.0, top, tz - 1.5, tx + 1.0, top + 1.4, tz + 1.5);
    addActivator(cell, { pos: V(hx, top + 0.6, hz), radius: 0.6, verb: 'Coboară pe Scară', sub: 'Trapa terasei', onUse: () => G.cells.enter('bloc', 'roof') });
    const [sx, sz] = blocW(1.15, 2.8);
    G.blocRoofSpawn = { x: sx, y: top, z: sz, yaw: Math.atan2(-(BLOC.x - sx), -(BLOC.z - sz)) };
  }
}

// the loft on the roof, once Nea Zenovie has moved it there (systems/bloc.js shows it)
export const ROOF_LOFT = { lx: 4.6, lz: -2.6 };
export function roofLoftGroup() {
  const top = blocY() + BLOC.floors * BLOC.fh + 0.5;
  const [x, z] = blocW(ROOF_LOFT.lx, ROOF_LOFT.lz);
  const g = buildPropGroup((W) => { loftModel(W, 0, 0, 0, 3.0, 1.2); });
  g.position.set(x, top, z);
  g.rotation.y = -PI / 2;
  return g;
}
export const ROOF_SPOTS = {
  zenovie: () => { const [x, z] = blocW(ROOF_LOFT.lx, ROOF_LOFT.lz + 1.3); const [fx, fz] = blocW(ROOF_LOFT.lx, ROOF_LOFT.lz); return { x, z, y: blocY() + BLOC.floors * BLOC.fh + 0.5, faceTo: [fx, fz] }; },
};
void jarProp; void crate; void barrel;
