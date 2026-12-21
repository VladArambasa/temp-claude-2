// The Rodac Trac: a DAC 117 UD articulated bus from 1987, yellow, with a white
// band, four methane cylinders on the roof and black bellows in the middle.
// Built in pieces so the two halves can bend, the wheels turn and the doors
// open. Every builder works in its section's own frame: origin on the ground
// under the front axle (front section) or under the joint (rear section), +z
// towards the front of the bus, -x the kerb side (the doors), +x the driver.
import { signAt } from './props.js';

const PI = Math.PI;
export const BUS = {
  W: 2.5, floor: 0.88, roof: 3.0, wheelR: 0.5,
  // front section: body from zb to zf, axles, doors [centre z, width] on the kerb side
  front: { zf: 2.55, zb: -6.8, axles: [0, -5.6], doors: [[1.75, 1.2], [-3.45, 1.2]] },
  joint: -7.35,          // the turntable, in the front section's frame
  rear: { zf: -0.55, zb: -7.35, axles: [-4.65], doors: [[-1.65, 1.2]] },
  midAxle: -5.6, rearAxle: -4.65,
  plate: 'UR 87 DAC',
};
const Y = 0xf2c418, YD = 0xd8a810, WHITE = 0xf4f2ea, DARK = 0x262626, GLASS = 0x8a9ca8, SEAT = 0x8a2a1a, POLE = 0xd8b020;
const SILL = 1.48, TOPW = 2.64, SKIRT = 0.32;

// the z-intervals of one side, cut by doors (nothing) and wheel arches (panel above the wheel only)
function sideSegments(S, kerb) {
  const cuts = [];
  if (kerb) for (const [c, w] of S.doors) cuts.push({ a: c - w / 2 - 0.05, b: c + w / 2 + 0.05, kind: 'door' });
  for (const a of S.axles) cuts.push({ a: a - 0.62, b: a + 0.62, kind: 'arch' });
  cuts.sort((A, B) => A.a - B.a);
  const out = [];
  let z = S.zb;
  for (const c of cuts) {
    if (c.a > z) out.push({ a: z, b: c.a, kind: 'wall' });
    out.push({ a: Math.max(z, c.a), b: c.b, kind: c.kind });
    z = c.b;
  }
  if (z < S.zf) out.push({ a: z, b: S.zf, kind: 'wall' });
  return out;
}

// The body of one section: chassis, floor, roof, sides with windows, the white band.
function shell(W, S, o = {}) {
  const p = W.p;
  const hw = BUS.W / 2, L = S.zf - S.zb, cz = (S.zf + S.zb) / 2;
  p.box('paint', BUS.W - 0.3, 0.34, L - 0.3, 0, SKIRT - 0.12, cz, { color: 0x1c1c1c });                    // chassis
  p.box('metalPlate', BUS.W - 0.1, 0.06, L - 0.06, 0, BUS.floor - 0.06, cz, { color: 0x6a6a66, cast: false, tm: 1 }); // floor
  p.box('paint', BUS.W - 0.04, 0.09, L, 0, BUS.roof, cz, { color: Y });                                        // roof
  p.box('paint', BUS.W - 0.6, 0.06, L - 0.3, 0, BUS.roof + 0.09, cz, { color: YD });
  p.box('paint', BUS.W - 0.1, 0.02, L - 0.06, 0, BUS.roof - 0.04, cz, { color: 0xe4e0d4, cast: false });       // ceiling
  for (const side of [1, -1]) {
    const x = side * (hw - 0.025);
    const segs = sideSegments(S, side < 0);
    for (const sg of segs) {
      const len = sg.b - sg.a, m = (sg.a + sg.b) / 2;
      if (sg.kind === 'door') {
        // door frame posts, full height
        for (const zz of [sg.a + 0.03, sg.b - 0.03]) p.box('paint', 0.07, BUS.roof - SKIRT, 0.06, x, SKIRT, zz, { color: YD });
        p.box('paint', 0.05, BUS.roof - 2.74, len, x, 2.74, m, { color: Y });
        continue;
      }
      const y0 = sg.kind === 'arch' ? 1.08 : SKIRT;
      p.box('paint', 0.05, SILL - y0, len, x, y0, m, { color: Y, tm: 1.5 });
      if (sg.kind === 'arch') p.box('paint', 0.04, 1.08 - SKIRT + 0.1, len - 0.06, side * (hw - 0.32), SKIRT - 0.1, m, { color: 0x101010, cast: false }); // wheel well
      // the white band
      p.box('paint', 0.056, 0.3, len, x + side * 0.004, 1.1, m, { color: WHITE, cast: false });
      // windows: glass and pillars
      const n = Math.max(1, Math.round(len / 1.3));
      for (let i = 0; i <= n; i++) p.box('paint', 0.06, TOPW - SILL, 0.08, x, SILL, sg.a + (len * i) / n, { color: Y });
      p.box('glass', 0.02, TOPW - SILL - 0.04, len - 0.04, x - side * 0.01, SILL + 0.02, m, { color: GLASS, cast: false });
      p.box('paint', 0.06, 0.04, len, x, SILL - 0.02, m, { color: DARK, cast: false });                       // rubber sill
    }
    // the band above the windows, all along
    p.box('paint', 0.05, BUS.roof - TOPW, L, x, TOPW, cz, { color: Y });
    // rub strip
    p.box('paint', 0.07, 0.07, L, x + side * 0.01, 0.52, cz, { color: DARK, cast: false });
  }
  // the band's lettering, on both sides where there is wall enough
  for (const [side, z, w] of o.text || []) signAt(W, 'RODAC  TRAC', 'busBand', w, 0.26, side * (hw + 0.035), 1.25, z, { ry: side * PI / 2, px: 56, back: false });
}

// rows of seats: [z, side(+1 driver side/-1 kerb side), count] — pairs of red vinyl seats
function seats(W, rows) {
  const p = W.p;
  for (const [z, side, n] of rows) {
    for (let k = 0; k < (n ?? 2); k++) {
      const x = side * (0.42 + k * 0.46);
      p.box('cloth', 0.43, 0.1, 0.42, x, BUS.floor + 0.36, z, { color: SEAT, cast: false });
      p.box('cloth', 0.43, 0.52, 0.08, x, BUS.floor + 0.44, z - 0.22, { color: SEAT, rx: -0.12, cast: false });
      p.box('metal', 0.04, 0.36, 0.04, x, BUS.floor, z, { color: 0x6a6a6a, cast: false });
    }
    p.box('metal', 0.86, 0.025, 0.025, side * 0.65, BUS.floor + 0.93, z - 0.27, { color: 0xb8b8b4, cast: false });   // grab rail on the seat back
  }
}

function poles(W, list) {
  const p = W.p;
  for (const [x, z] of list) p.cyl('metal', 0.02, 0.02, BUS.roof - BUS.floor, x, BUS.floor, z, { seg: 5, color: POLE, cast: false });
  // the long ceiling rails
}

// ---------------------------------------------------------------- the front section
export function busFront(W) {
  const p = W.p;
  const S = BUS.front, hw = BUS.W / 2, zf = S.zf;
  shell(W, S, { text: [[1, -2.1, 3.4], [-1, -0.85, 3.2]] });
  // ---- the face
  p.box('paint', BUS.W, 1.04, 0.06, 0, SKIRT, zf - 0.03, { color: Y });
  p.box('paint', BUS.W + 0.01, 0.24, 0.07, 0, 1.08, zf - 0.02, { color: WHITE, cast: false });
  signAt(W, 'RODAC TRAC', 'busBand', 1.5, 0.2, 0, 1.2, zf + 0.02, { px: 56, back: false });
  p.box('paint', 1.3, 0.3, 0.04, 0, 0.5, zf + 0.01, { color: 0x1a1a1a, cast: false });                     // grille
  for (let i = 0; i < 4; i++) p.box('paint', 1.26, 0.025, 0.05, 0, 0.53 + i * 0.07, zf + 0.02, { color: 0x8a8a84, cast: false });
  for (const s of [-1, 1]) for (const k of [0.78, 1.05]) p.cylC('paint', 0.12, 0.12, 0.05, s * k, 0.72, zf + 0.02, { rx: PI / 2, seg: 10, color: 0x2a2a2a, cast: false });
  for (const s of [-1, 1]) p.box('paint', 0.18, 0.08, 0.04, s * 1.1, 0.95, zf + 0.01, { color: 0xe89020, cast: false });   // indicators
  p.box('paint', BUS.W + 0.08, 0.22, 0.22, 0, 0.24, zf + 0.06, { color: 0x3a3a3a });                     // bumper
  signAt(W, BUS.plate, 'plate', 0.52, 0.12, 0, 0.35, zf + 0.175, { px: 40, back: false });
  // windscreen in two panes, raked a little, and the board for the destination
  for (const s of [-1, 1]) p.boxC('glass', 1.13, 1.24, 0.02, s * 0.6, 1.98, zf - 0.04, { rx: -0.08, color: GLASS, cast: false });
  p.boxC('paint', 0.07, 1.26, 0.06, 0, 1.98, zf - 0.03, { rx: -0.08, color: DARK });
  for (const s of [-1, 1]) p.boxC('paint', 0.08, 1.26, 0.07, s * (hw - 0.04), 1.98, zf - 0.03, { rx: -0.08, color: YD });
  p.box('paint', BUS.W, 0.06, 0.08, 0, 1.33, zf - 0.03, { color: DARK, cast: false });
  p.box('paint', BUS.W, 0.42, 0.06, 0, 2.6, zf - 0.07, { color: Y });
  p.box('paint', 1.96, 0.34, 0.03, 0, 2.64, zf - 0.03, { color: 0x101010, cast: false });
  for (const s of [-1, 1]) p.boxC('paint', 0.03, 0.62, 0.02, s * 0.45, 1.62, zf + 0.0, { rz: s * 0.9, color: 0x1a1a1a, cast: false }); // wipers
  // mirrors on long arms, as tall as a grandmother
  for (const s of [-1, 1]) {
    p.boxC('metal', 0.04, 0.04, 0.5, s * (hw + 0.12), 2.42, zf - 0.15, { ry: s * 0.6, color: 0x1a1a1a, cast: false });
    p.box('paint', 0.06, 0.42, 0.22, s * (hw + 0.3), 1.98, zf + 0.05, { color: 0x1a1a1a });
    p.box('glass', 0.02, 0.36, 0.18, s * (hw + 0.27), 2.01, zf + 0.05, { color: 0xb8c8d0, cast: false });
  }
  // ---- the back end: an open frame for the bellows
  const zb = S.zb;
  p.box('paint', BUS.W, 0.34, 0.08, 0, 2.66, zb + 0.04, { color: DARK });
  for (const s of [-1, 1]) p.box('paint', 0.22, 2.4, 0.08, s * (hw - 0.11), SKIRT, zb + 0.04, { color: DARK });
  // ---- the roof: four methane cylinders, like the real ones, and like bombs
  const R = BUS.roof + 0.15;
  for (const zz of [-2.7, -0.3]) p.box('metal', BUS.W - 0.2, 0.08, 0.14, 0, R - 0.06, zz, { color: 0x3a3a3a });
  for (const x of [-0.93, -0.31, 0.31, 0.93]) {
    p.cylC('metal', 0.28, 0.28, 3.0, x, R + 0.28, -1.5, { rx: PI / 2, seg: 10, color: 0x9aa0a4 });
    for (const e of [-1, 1]) p.sphere('metal', 0.28, x, R + 0.28, -1.5 + e * 1.5, { sz: 0.55, color: 0x9aa0a4 });
    p.cylC('metal', 0.03, 0.03, 0.4, x, R + 0.28, 0.25, { rx: PI / 2, seg: 5, color: 0xc8a040, cast: false });
  }
  for (const zz of [-2.4, -0.6]) p.box('paint', BUS.W - 0.3, 0.05, 0.06, 0, R + 0.55, zz, { color: 0x2a2a2a, cast: false });   // straps
  p.box('paint', 0.5, 0.1, 0.9, 0.7, BUS.roof + 0.09, 1.3, { color: 0xd8d0b8 });                          // roof hatch
  // ---- inside: the driver, the dashboard, the ticket punch, the seats, the poles
  p.box('paint', BUS.W - 0.14, 0.38, 0.5, 0, BUS.floor + 0.62, zf - 0.33, { color: 0x2a2a2a });           // dashboard
  p.box('paint', 0.7, 0.42, 0.04, 0.65, BUS.floor + 0.9, zf - 0.5, { color: 0x1a1a1a, cast: false });
  p.cylC('paint', 0.22, 0.22, 0.04, 0.62, BUS.floor + 0.95, zf - 0.72, { rx: -0.9, seg: 12, color: 0x1a1a1a, cast: false }); // steering wheel
  p.box('paint', 0.6, 0.1, 0.52, 0.65, BUS.floor + 0.42, 1.55, { color: 0x3a2a1a });                       // driver's seat
  p.box('paint', 0.6, 0.7, 0.1, 0.65, BUS.floor + 0.5, 1.25, { color: 0x3a2a1a, rx: -0.15 });
  p.box('glass', 0.03, 1.4, 1.1, 0.25, BUS.floor, 1.6, { color: 0xb8c8d0, cast: false });                  // the cab screen
  p.box('paint', 0.34, 0.06, 0.24, 0.0, BUS.floor + 1.0, zf - 0.38, { color: 0xc8a040, cast: false });     // a little icon on the dashboard
  p.box('paint', 0.04, 0.1, 0.07, 0.2, BUS.floor + 1.06, zf - 0.36, { color: 0xc81e1e, cast: false });
  signAt(W, 'NU VORBIȚI CU ȘOFERUL', 'white', 0.9, 0.16, 0.0, BUS.roof - 0.2, zf - 0.12, { ry: PI, px: 40, back: false });
  // the ticket punch, orange, by the front door
  p.cyl('metal', 0.025, 0.025, 1.3, -0.95, BUS.floor, 0.95, { seg: 5, color: POLE, cast: false });
  p.box('paint', 0.16, 0.22, 0.12, -0.95, BUS.floor + 1.2, 0.95, { color: 0xe86018, cast: false });
  seats(W, [[0.6, 1], [-0.25, 1], [-1.1, 1], [-1.95, 1], [-2.8, 1], [-3.65, 1], [-4.5, 1], [-5.35, 1], [-6.2, 1],
    [0.35, -1], [-0.5, -1], [-1.35, -1], [-2.2, -1], [-4.7, -1], [-5.55, -1], [-6.3, -1]]);
  poles(W, [[-0.95, 2.35], [-0.95, 1.15], [-0.95, -2.75], [-0.95, -4.15], [0.12, -1.5], [0.12, -4.9]]);
  for (const s of [-1, 1]) p.box('metal', 0.03, 0.03, 8.6, s * 0.3, BUS.roof - 0.32, -2.2, { color: 0xc8c8c8, cast: false });
  signAt(W, 'LOCURI PENTRU BĂTRÂNI,\nINVALIZI ȘI BABE', 'white', 0.5, 0.24, -1.19, 2.5, 0.75, { ry: PI / 2, px: 40, back: false });
}

// ---------------------------------------------------------------- the rear section
export function busRear(W) {
  const p = W.p;
  const S = BUS.rear, hw = BUS.W / 2, zb = S.zb;
  shell(W, S, { text: [[1, -3.95, 3.2], [-1, -4.85, 3.0]] });
  // the open front, towards the bellows
  p.box('paint', BUS.W, 0.34, 0.08, 0, 2.66, S.zf - 0.04, { color: DARK });
  for (const s of [-1, 1]) p.box('paint', 0.22, 2.4, 0.08, s * (hw - 0.11), SKIRT, S.zf - 0.04, { color: DARK });
  // the back: rear window, lamps, the engine grille and the plate
  p.box('paint', BUS.W, 1.32, 0.06, 0, SKIRT, zb + 0.03, { color: Y });
  p.box('paint', BUS.W, 0.36, 0.06, 0, TOPW, zb + 0.03, { color: Y });
  p.box('paint', 0.3, TOPW - 1.64, 0.06, -1.1, 1.64, zb + 0.03, { color: Y });
  p.box('paint', 0.3, TOPW - 1.64, 0.06, 1.1, 1.64, zb + 0.03, { color: Y });
  p.box('glass', 1.9, TOPW - 1.64, 0.02, 0, 1.64, zb + 0.03, { color: GLASS, cast: false });
  p.box('paint', BUS.W + 0.01, 0.24, 0.07, 0, 1.08, zb + 0.02, { color: WHITE, cast: false });
  signAt(W, 'RODAC TRAC', 'busBand', 1.5, 0.2, 0, 1.2, zb - 0.02, { ry: PI, px: 56, back: false });
  p.box('paint', 1.6, 0.42, 0.04, 0, 0.45, zb - 0.01, { color: 0x1a1a1a, cast: false });
  for (let i = 0; i < 5; i++) p.box('paint', 1.56, 0.025, 0.05, 0, 0.5 + i * 0.075, zb - 0.02, { color: 0x6a6a64, cast: false });
  for (const s of [-1, 1]) { p.box('paint', 0.2, 0.3, 0.04, s * 1.05, 0.62, zb - 0.01, { color: 0xb01a14, cast: false }); p.box('paint', 0.2, 0.1, 0.04, s * 1.05, 0.95, zb - 0.01, { color: 0xe89020, cast: false }); }
  p.box('paint', BUS.W + 0.06, 0.22, 0.2, 0, 0.22, zb - 0.06, { color: 0x3a3a3a });
  signAt(W, BUS.plate, 'plate', 0.52, 0.12, 0, 0.33, zb - 0.17, { ry: PI, px: 40, back: false });
  signAt(W, 'NU MĂ CLAXONA.\nȘI EU AȘTEPT.', 'paper', 0.44, 0.2, -0.75, 1.75, zb - 0.01, { ry: PI, px: 40, back: false });
  // ladder to the roof, for the luggage of 1987
  for (let i = 0; i < 6; i++) p.box('metal', 0.36, 0.03, 0.03, 0.85, 0.9 + i * 0.36, zb - 0.06, { color: 0x6a6a6a, cast: false });
  for (const s of [-1, 1]) p.box('metal', 0.03, 2.1, 0.03, 0.85 + s * 0.18, 0.85, zb - 0.06, { color: 0x6a6a6a, cast: false });
  // inside
  seats(W, [[-2.75, 1], [-3.6, 1], [-4.45, 1], [-5.3, 1], [-6.15, 1], [-2.75, -1], [-3.6, -1], [-4.45, -1], [-5.3, -1], [-6.15, -1]]);
  p.box('cloth', BUS.W - 0.2, 0.1, 0.45, 0, BUS.floor + 0.36, -6.95, { color: SEAT, cast: false });      // the back bench
  p.box('cloth', BUS.W - 0.2, 0.55, 0.08, 0, BUS.floor + 0.44, -7.22, { color: SEAT, cast: false });
  poles(W, [[-0.95, -1.0], [-0.95, -2.3], [0.12, -3.0], [0.12, -5.6]]);
  for (const s of [-1, 1]) p.box('metal', 0.03, 0.03, 6.4, s * 0.3, BUS.roof - 0.32, -3.9, { color: 0xc8c8c8, cast: false });
}

// the bellows: hollow black rings, centred on the joint
export function busBellows(W) {
  const p = W.p;
  const n = 9, L = 1.25;
  for (let i = 0; i < n; i++) {
    const z = -L / 2 + (L * i) / (n - 1);
    const e = i % 2 ? 0.0 : 0.05, c = i % 2 ? 0x161616 : 0x2c2c2c;
    p.box('paint', BUS.W - 0.08 + e, 0.12, 0.09, 0, 2.86 + e / 2, z, { color: c });
    for (const s of [-1, 1]) p.box('paint', 0.12, 2.5, 0.09, s * (BUS.W / 2 - 0.08 + e / 2), 0.4, z, { color: c });
  }
  p.box('metalPlate', BUS.W - 0.3, 0.05, L + 0.2, 0, BUS.floor - 0.06, 0, { color: 0x4a4a48, cast: false }); // the turntable
}

// a wheel, axis along x; twin tyres for the driven axles
export function busWheel(W, twin = false) {
  const p = W.p;
  const r = BUS.wheelR, w = twin ? 0.56 : 0.32;
  p.cylC('paint', r, r, w, 0, 0, 0, { rz: PI / 2, seg: 12, color: 0x161616 });
  p.cylC('metal', 0.26, 0.26, w + 0.02, 0, 0, 0, { rz: PI / 2, seg: 10, color: 0x8a8a86 });
  for (let i = 0; i < 6; i++) { const a = (i / 6) * PI * 2; p.box('metal', w + 0.04, 0.05, 0.05, -(w + 0.04) / 2, Math.cos(a) * 0.17 - 0.025, Math.sin(a) * 0.17, { color: 0x4a4a48, cast: false }); }
}

// one leaf of a door: dark glass in a yellow frame, hinged on its local origin, extending along +z
export function busDoorLeaf(W) {
  const p = W.p;
  const w = 0.56, h = 2.32;
  p.box('paint', 0.05, h, w, 0, 0, w / 2, { color: Y });
  p.box('glass', 0.06, h - 0.3, w - 0.12, 0, 0.15, w / 2, { color: 0x506070, cast: false });
  p.box('paint', 0.07, 0.06, w - 0.1, 0, 1.0, w / 2, { color: DARK, cast: false });
}

// the destination board text (two versions, swapped at each terminus)
export function busDest(W, text) {
  signAt(W, text, 'dest', 1.9, 0.3, 0, 2.81, 0.0, { px: 48, back: false });
}

// headlights and tail lights, a separate group so they can be switched off
export function busLights(W, rear = false) {
  const p = W.p;
  if (!rear) {
    for (const s of [-1, 1]) for (const k of [0.78, 1.05]) p.cylC('busLamp', 0.1, 0.1, 0.04, s * k, 0.72, BUS.front.zf + 0.05, { rx: PI / 2, seg: 10, color: 0xfff4d0, cast: false });
  } else {
    for (const s of [-1, 1]) p.box('busLamp', 0.16, 0.24, 0.02, s * 1.05, 0.65, BUS.rear.zb - 0.04, { color: 0xff3020, cast: false });
  }
}
