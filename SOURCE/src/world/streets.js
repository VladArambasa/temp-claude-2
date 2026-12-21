// Street names and house numbers. Every street gets blue name plates with white
// letters, on grey metal poles at its corners; every house gets the blue number plate
// with the little tricolour, numbered the Romanian way: from the end nearest the
// centre, odd numbers on the left and even on the right, looking up the numbers.
import * as THREE from 'three';
import { signAt } from './props.js';
import { LOTS } from './village.js';
import { SUS_LOTS } from './sus.js';
import { CIVIC } from './civic.js';
import { susAt } from './layout.js';

const PI = Math.PI;

// ---------------------------------------------------------------- name plates on poles
// [x, z, [[text, dx, dz], ...]]: each plate runs along its street, pointing (dx, dz)
// away from the corner. Up to two plates per pole, the first one on top.
const POLES = [
  // the square: one at each road that leaves it
  [5.3, -22.5, [['STRADA PRINCIPALĂ', 0, -1]]],
  [-4.4, 20.8, [['STRADA PRINCIPALĂ', 0, 1]]],
  [20.8, -4.0, [['DRUMUL COMBINATULUI', 1, 0.04]]],
  [-20.9, 3.5, [['ULIȚA MĂNĂSTIRII', -1, 0.05], ['PIAȚA CENTRALĂ', 0, -1]]],     // (it used to float here, by the inn)
  [20.7, -19.7, [['DRUMUL CIMITIRULUI', 0.664, -0.747]]],
  // the corners of the main road
  [-5.2, -59.6, [['STRADA PRINCIPALĂ', 0, -1], ['ULIȚA GARDULUI', -1, -0.05]]],
  [6.0, 68.6, [['STRADA PRINCIPALĂ', 0, 1], ['ULIȚA PRUNILOR', 1, 0.05]]],
  [-5.0, 98.2, [['STRADA PRINCIPALĂ', 0, 1], ['POTECA DEALULUI', -1, 0]]],
  [4.4, -102.8, [['STRADA PRINCIPALĂ', 0, -1], ['POTECA ANTENEI', 1, -0.1]]],
  [-4.4, -124.0, [['STRADA PRINCIPALĂ', 0, 1], ['DRUMUL PĂDURII', 0.05, -1]]],
  // further out
  [194.5, 28.8, [['DRUMUL COMBINATULUI', -0.96, -0.29]]],
  [-136.6, -2.6, [['ULIȚA MĂNĂSTIRII', -0.9, -0.42]]],
  [6.6, -178.2, [['DRUMUL PĂDURII', -0.48, -0.88], ['POTECA PUSTNICULUI', 0.848, -0.53]]],
  [-48.1, -236.8, [['DRUMUL PĂDURII', -0.89, -0.45], ['DRUMUL SPRE BORCANU DE SUS', -0.97, 0.24]]],
  // the farm tracks to the two towers
  [-58.6, 102.5, [['DRUMUL FASOLEI', -0.957, 0.29], ['POTECA DEALULUI', -1, -0.04]]],
  [93.9, 101.4, [['DRUMUL CIUPERCII', 0.94, 0.34], ['ULIȚA PRUNILOR', -0.88, -0.47]]],
  // Borcanu de Sus: where the street from the provisional road meets the ring
  [...susAt(16.6, 4.7), [['ULIȚA BISERICII', 0, -1], ['ULIȚA PROVIZORIE', 1, 0]]],
];

function plateWidth(text) { return Math.min(2.2, Math.max(1.1, 0.22 + text.length * 0.075)); }

export function streetPole(W, x, z, plates) {
  const p = W.p, y = W.ground(x, z), H = 3.0, h = 0.3;
  p.push(x, y, z, 0);
  p.cyl('metal', 0.042, 0.05, H, 0, 0, 0, { seg: 8, color: 0x8a8d90 });
  p.cyl('metal', 0.06, 0.06, 0.05, 0, H, 0, { seg: 8, color: 0x5a5c5e });
  plates.forEach(([text, dx, dz], i) => {
    const w = plateWidth(text), yc = H - 0.25 - i * 0.4;
    p.push(0, yc, 0, Math.atan2(-dz, dx));                  // local +x runs along the street
    const cx = w / 2 + 0.06;
    p.box('metal', w + 0.03, h + 0.03, 0.018, cx, -(h + 0.03) / 2, 0, { color: 0x1e3f8a, cast: false });
    signAt(W, text, 'street', w, h, cx, 0, 0.011, { px: 48, back: false });
    signAt(W, text, 'street', w, h, cx, 0, -0.011, { px: 48, back: false, ry: PI });
    for (const s of [-1, 1]) p.box('metal', 0.12, 0.035, 0.05, 0.03, s * 0.08 - 0.0175, 0, { color: 0x5a5c5e, cast: false });   // the clamps
    p.pop();
  });
  p.pop();
  W.cell.col.addCircle(x, z, 0.09, y, y + H);
}

// ---------------------------------------------------------------- house numbers
// Which street each lot is on, and its number.
const NUMBERS = {
  // Strada Principală, from the forest end: odd on the east side, even on the west
  pantelimon: 2, veta: 4, gica: 6, floarea: 8, maria: 10, ileana: 12, abandoned: 14,
  costel: 3, ionel: 5, brickhouse: 7, vasile: 9,
  // Ulița Gardului, from the main road: even on the north side, odd on the south
  mitica: 2, tache: 4, geta: 1,
  // Ulița Mănăstirii, from the square: even north, odd south
  ceapa: 2, westN2: 4, westS1: 1, westS2: 3,
  // Drumul Combinatului, from the square: odd north, even south
  primar: 3, eastN2: 5, eastS1: 4, eastS2: 6,
};
const SUS_NUMBERS = { florica: 1, ursu: 2, relu: 3, viorica: 4, pavel: 5 };   // round the ring, from the street

// The plate itself, in the current frame: facing +z, centred at (x, y, z).
export function numberPlate(W, n, x, y, z, ry = 0) {
  const p = W.p, w = 0.34, h = 0.25;
  p.push(x, y, z, ry);
  p.box('metal', w + 0.012, h + 0.012, 0.012, 0, -(h + 0.012) / 2, -0.004, { color: 0x1b3f93, cast: false });
  signAt(W, String(n), 'houseNo', w, h, 0, 0, 0.0035, { px: 72, back: false });
  p.pop();
}

const FENCE_FACE = { boards: 0.035, picket: 0.02, wattle: 0.07, metal: 0.032, concrete: 0.07, wire: 0.02 };
const FENCE_TOP = { boards: 1.5, picket: 1.5, wattle: 1.27, metal: 1.55, concrete: 1.8, wire: 1.3 };

// Where a lot's plate goes, in the lot frame: on the gate post, on the fence beside
// the gate, or on the building when there is no fence to speak of.
function lotPlateSpot(L, hw, gateX) {
  if (L.id === 'ceapa') return [-0.95, 1.65, 2.8 + 0.23 - 11];                  // the tower, left of the door
  if (L.id === 'costel') return [gateX - (L.gateW ?? 7) / 2 - 0.05, 1.55, 0.225];   // the left pillar of the sliding gate
  if (L.fence === 'none') return [-5.75, 2.0, -4.83];                              // the unfinished front wall
  if (L.gate === 'big') return [gateX - 2.2, 1.95, 0.172];                         // the post of the big gate
  const top = FENCE_TOP[L.fence] ?? 1.5, face = FENCE_FACE[L.fence] ?? 0.04;
  if (L.gate === 'none') return [hw - 3, top - 0.32, face + 0.004];
  // beside a small gate: on the far side from the «câine rău» sign (Tache's far side is taken)
  if (L.id === 'tache') return [gateX - 1.15, 0.85, face + 0.004];
  return [gateX + 1.15, Math.min(1.25, top - 0.3), face + 0.004];
}

function lotNumbers(W) {
  const p = W.p;
  for (const L of LOTS) {
    const n = NUMBERS[L.id];
    if (n == null) continue;
    const hw = L.w / 2;
    const gateX = L.gateX ?? (L.gate === 'big' ? hw - 3.4 : hw - 2.4);
    const [lx, ly, lz] = lotPlateSpot(L, hw, gateX);
    const f = lotFrameOf(L);
    const wx = f.x + lx * Math.cos(f.rot) + lz * Math.sin(f.rot), wz = f.z - lx * Math.sin(f.rot) + lz * Math.cos(f.rot);
    p.push(wx, W.ground(wx, wz), wz, f.rot);
    numberPlate(W, n, 0, ly, 0);
    p.pop();
  }
  for (const L of SUS_LOTS) {
    const n = SUS_NUMBERS[L.id];
    if (n == null || !L.frame) continue;
    const hw = L.w / 2, f = L.f;
    const gateX = f * (hw - (L.gate === 'big' ? 3.4 : 2.4));
    let lx, ly, lz;
    if (L.gate === 'big') { lx = gateX - 2.2; ly = 1.95; lz = 0.172; }
    else { lx = gateX + f * 1.15; ly = Math.min(1.25, (FENCE_TOP[L.fence] ?? 1.5) - 0.3); lz = (FENCE_FACE[L.fence] ?? 0.04) + 0.004; }
    const [wx, wz] = L.frame.toW(lx, lz);
    p.push(wx, W.ground(wx, wz), wz, L.frame.rot);
    numberPlate(W, n, 0, ly, 0);
    p.pop();
  }
}

// same frames as village.js (local +z faces the street)
function lotFrameOf(L) {
  switch (L.side) {
    case 'W': return { x: -6.6, z: L.at, rot: PI / 2 };
    case 'E': return { x: 6.6, z: L.at, rot: -PI / 2 };
    case 'N': return { x: L.at, z: L.road - 3.2, rot: 0 };
    case 'S': return { x: L.at, z: L.road + 3.2, rot: PI };
  }
  return { x: 0, z: 0, rot: 0 };
}

// Plates on buildings that are not lots: [n, x, z, rot, local x, y, local z]
function otherNumbers(W) {
  const p = W.p;
  const on = (n, B, lx, ly, lz) => {
    const c = Math.cos(B.rot), s = Math.sin(B.rot);
    const wx = B.x + lx * c + lz * s, wz = B.z - lx * s + lz * c;
    p.push(wx, W.groundMin(B.x, B.z, B.rot, B.w ?? 1, B.d ?? 1), wz, B.rot);
    numberPlate(W, n, 0, ly, 0);
    p.pop();
  };
  // Drumul Combinatului: the police (1) and the bank (2) by the square; the Combinat at the far end
  on(1, CIVIC.police, -CIVIC.police.w / 2 + 0.35, 2.25, CIVIC.police.d / 2 + 0.03);
  on(2, CIVIC.bank, -CIVIC.bank.w / 2 + 0.35, 2.4, CIVIC.bank.d / 2 + 0.03);
  on(89, { x: 200.1, z: 30.05, rot: -PI / 2, w: 0.7, d: 0.7 }, 0, 2.15, 0.355);
  // Ulița Mănăstirii: the school (6) and the Ceaunari (5, on the post of their sign)
  on(6, CIVIC.school, CIVIC.school.w / 2 - 0.45, 2.45, CIVIC.school.d / 2 + 0.03);
  on(5, { x: -143.9, z: 5.2, rot: PI, w: 2.3, d: 0.2 }, 1.03, 1.15, 0.0);
  // Strada Principală 1: Domnul Sandu, of course, on the left pillar of his gate
  on(1, { x: 16, z: -96, rot: -PI / 2, w: 6, d: 0.6 }, -2.5, 1.95, 0.31);
}

export function buildStreets(W) {
  for (const [x, z, plates] of POLES) streetPole(W, x, z, plates);
  lotNumbers(W);
  otherNumbers(W);
}
