// What the roads of 1.1.0 leave behind in the valley, built when it happens (systems/roads.js: syncProps):
//   Strada Principală 7 after the clacă: a first floor and a roof, and with a full clacă windows, a door
//     and «GATA» over it (questsPnm.js: casaMarian);
//   its permit, with a beneficiary pasted in (questsPlm.js: casaTinel), and the same on the board of
//     Drumul Combinatului 4 (casaBancii);
//   the fifth pillar of the fence at Drumul Combinatului 4, begun (casaPaznic, questsBonRoad.js: stalpul5),
//     and the Paznic's chair at the gate of number four;
//   the Șapca, shut for the Sunday the Liga stood for, or behind Costel's chain (faraRosii).
import { G } from '../game.js';
import * as P from './props.js';
import { signAt, windowAt } from './props.js';
import { gableGeo } from '../engine/geometry.js';
import { buildPropGroup } from './propgroup.js';
import { SITE_FRAMES, PILLAR5 } from './santier.js';
import { SAPCA } from './sapca.js';

const PI = Math.PI;
const F = () => G.flags;
const gh = (x, z) => G.terrain.getHeight(x, z);

// a group in the frame of one of the two houses: (hx, hz) in that frame, standing on the ground there
function inFrame(Fr, hx, hz, r, fn) {
  const [x, z] = Fr.toW(hx, hz);
  return buildPropGroup((W) => {
    W.terrain = G.terrain;
    W.p.push(x, gh(x, z), z, Fr.rot + r);
    fn(W);
    W.p.pop();
  });
}
// where a villager stands in a house's frame, facing a local direction
export function siteSpot(site, hx, hz, fx, fz) {
  const Fr = SITE_FRAMES[site];
  const [x, z] = Fr.toW(hx, hz);
  return { x, z, yaw: Fr.yaw(fx, fz) };
}

// ---------------------------------------------------------------- Strada Principală 7
// The house as world/village.js left it (unfinishedHouse, 9 × 8): brick walls to 3.1, the slab to 3.35, a
// metre of the first floor's front wall started in 1998, the rebar. Over that: the first floor, two windows
// at the front and two at the back (between the rebar), a ring beam, a roof of tiles.
const HW = 9, HD = 8, Y0 = 3.35, FH = 2.5, T = 0.32;
const FRONT = [[-3.775, -2.675], [2.675, 3.775]], BACK = [[-1.62, -0.52], [0.52, 1.62]];
const SILL_F = 4.55, TOP_F = 5.6, SILL_B = 4.35, TOP_B = 5.45;
export function p7House(full) {
  return inFrame(SITE_FRAMES.brick, 0, 0, 0, (W) => {
    const p = W.p, y1 = Y0 + FH;
    // a long wall along x with holes [x0, x1] from sill to top; the corners belong to it
    const wallX = (z, holes, sill, top, under) => {
      let cur = -HW / 2 - T / 2;
      for (const [x0, x1] of holes) {
        p.box('brick', x0 - cur, FH, T, (cur + x0) / 2, Y0, z, { tm: 1.2, col: false });
        if (under) p.box('brick', x1 - x0, sill - Y0, T, (x0 + x1) / 2, Y0, z, { tm: 1.2 });
        p.box('brick', x1 - x0, y1 - top, T, (x0 + x1) / 2, top, z, { tm: 1.2 });
        p.box('concrete', x1 - x0 + 0.3, 0.18, T + 0.02, (x0 + x1) / 2, top, z, { color: 0x9a968c, cast: false });   // the lintel
        cur = x1;
      }
      p.box('brick', HW / 2 + T / 2 - cur, FH, T, (cur + HW / 2 + T / 2) / 2, Y0, z, { tm: 1.2 });
    };
    // (the front's metre of 1998 is the sill of its windows)
    wallX(HD / 2, FRONT, SILL_F, TOP_F, false);
    wallX(-HD / 2, BACK, SILL_B, TOP_B, true);
    for (const s of [-1, 1]) p.box('brick', T, FH, HD - T, s * HW / 2, Y0, 0, { tm: 1.2 });
    p.box('concrete', HW + 0.4, 0.22, HD + 0.4, 0, y1, 0, { color: 0xa8a49a, cast: false });                     // the ring beam
    // the roof: tiles, the ridge along the street, the gables in brick
    const top = y1 + 0.22, rh = 2.3, span = HD + 0.4, len = HW + 0.4;
    p.gableRoof('roofTiles', len, span, rh, top, { color: 0xb4583c, overhang: 0.45 });
    for (const s of [-1, 1]) p.geo('brick', gableGeo(span, rh, 2, T), s * (len / 2 - 0.1), top, 0, { ry: PI / 2 });
    if (!full) return;
    // a full clacă: the windows in, upstairs and down, a door, and Cip-Cip's word over it
    const glaze = (z, holes, sill, top, ry) => {
      for (const [x0, x1] of holes) {
        p.push((x0 + x1) / 2, 0, z, ry);
        windowAt(W, 0, sill, { w: x1 - x0 - 0.04, h: top - sill - 0.04, lit: false, frame: 0xf2f2ec });
        p.pop();
      }
    };
    glaze(HD / 2 + T / 2, FRONT, SILL_F + 0.02, TOP_F, 0);
    glaze(-HD / 2 - T / 2, BACK, SILL_B + 0.02, TOP_B, PI);
    glaze(HD / 2 + 0.15, [[-3.0, -1.8], [1.8, 3.0]], 1.22, 2.3, 0);                                             // downstairs, in the holes of 1998
    // the door, open (it is a house now: the neighbours come in), in its frame
    p.push(-0.05, 0.3, HD / 2 + 0.1, 0);
    p.box('wood', 0.08, 2.0, 0.12, 0.0, 0, 0, { color: 0x5a3a24, cast: false });
    p.box('wood', 0.08, 2.0, 0.12, 1.1, 0, 0, { color: 0x5a3a24, cast: false });
    p.box('wood', 1.18, 0.08, 0.12, 0.55, 1.96, 0, { color: 0x5a3a24, cast: false });
    p.push(0.04, 0, -0.04, 1.25);
    p.box('wood', 1.02, 1.95, 0.05, 0.51, 0, 0, { color: 0x7a4a2a, tm: 1.2 });
    p.box('metal', 0.1, 0.03, 0.05, 0.9, 1.0, 0.05, { color: 0xc8a040, cast: false });
    p.pop();
    p.pop();
    signAt(W, 'GATA', 'handRed', 1.2, 0.4, 0.5, 2.78, HD / 2 + 0.17, { px: 64, back: false });
  });
}

// ---------------------------------------------------------------- the permits on the two boards
// a strip of paper pasted over the «BENEFICIAR» line of a building site's board (santier.js: siteBoard)
const BOARDS = { brick: [-6.2, 8.2], east: [-9.0, 7.8] };
export function boardStrip(site, text) {
  const [hx, hz] = BOARDS[site];
  return inFrame(SITE_FRAMES[site], hx, hz, 0, (W) => {
    signAt(W, text, 'paper', 1.72, 0.15, 0, 2.3, 0.045, { px: 40, back: false });
  });
}

// ---------------------------------------------------------------- the fifth pillar
// courses of brick on its footing (0: the first brick alone, laid at dawn); and the chair at number four
export function pillar5(courses) {
  return inFrame(SITE_FRAMES.east, PILLAR5.hx, PILLAR5.hz, 0, (W) => {
    const p = W.p, y = PILLAR5.h;
    if (!courses) {
      p.box('paint', 0.25, 0.065, 0.12, -0.06, y, 0.08, { color: 0xa8482e });
      p.box('paint', 0.27, 0.012, 0.14, -0.06, y - 0.004, 0.08, { color: 0xc8c0b0, cast: false });              // its mortar
      return;
    }
    p.box('brick', 0.42, courses * 0.075, 0.42, 0, y, 0, { tm: 0.6 });
    p.box('concrete', 0.44, 0.01, 0.44, 0, y + courses * 0.075, 0, { color: 0xb8b0a0, cast: false });            // wet mortar on top
  });
}
export const DC4_CHAIR = { hx: -1.6, hz: 7.9 };          // between the second pillar and the third, clear of the street sign
export function dc4Chair() {
  return inFrame(SITE_FRAMES.east, DC4_CHAIR.hx, DC4_CHAIR.hz, 0, (W) => P.plasticChair(W, { color: 0x3a6a3a }));
}

// ---------------------------------------------------------------- the Șapca, shut
// 'sunday': the Sunday Doamna Rodica closed «for inventory», after the Liga's twelve hours; 'chain': from
// the night Costel's chain went round its handles until she cut it, at noon
export function sapcaShut() {
  const f = F(), c = G.clock;
  if (!c) return null;
  const d = c.day, h = c.hours;
  if (f.sapcaClosedSunday && d === f.sapcaClosedSunday) return 'sunday';
  if (f.sapcaChained && ((d === f.sapcaChained && h < 12) || (d === f.sapcaChained - 1 && h >= 21))) return 'chain';
  return null;
}
export const SAPCA_SHUT_MSG = {
  sunday: 'Closed. A sheet of paper on the glass, in Doamna Rodica\'s hand: «ÎNCHIS PENTRU INVENTAR». Behind it the rows of red jars, unsold, for one day.',
  chain: 'Costel\'s chain, twice round the handles, and a padlock with no key. Behind the glass Doamna Rodica stands at her till and looks at it, and telephones the Mayor about bolt-cutters.',
};
export function sapcaSign(kind) {
  return buildPropGroup((W) => {
    W.terrain = G.terrain;
    const p = W.p;
    p.push(SAPCA.x, W.groundMin(SAPCA.x, SAPCA.z, SAPCA.rot, SAPCA.w, SAPCA.d), SAPCA.z, SAPCA.rot);
    const pl = 0.25, front = SAPCA.d / 2;
    if (kind === 'sunday') signAt(W, 'ÎNCHIS\nPENTRU INVENTAR', 'paper', 0.74, 0.5, -0.45, pl + 1.85, front + 0.115, { px: 56, back: false });
    else {
      for (const k of [0, 1]) p.boxC('metal', 0.62, 0.035, 0.035, 0, pl + 1.12 + k * 0.07, front + 0.16, { color: 0x3a3a3a, cast: false, rz: (k - 0.5) * 0.08 });
      p.box('metal', 0.07, 0.09, 0.035, 0.06, pl + 0.98, front + 0.17, { color: 0x9a8a4a, cast: false });
      p.cylC('metal', 0.025, 0.025, 0.012, 0.06, pl + 1.08, front + 0.17, { rx: PI / 2, seg: 8, color: 0x6a6a6a, cast: false });
    }
    p.pop();
  });
}
