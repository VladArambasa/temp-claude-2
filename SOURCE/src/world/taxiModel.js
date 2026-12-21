// TAXI CAXI: a Dacia 1310 of the Părinte's, yellow, with the checkered band, the sign on
// the roof, a little icon on the dashboard and «Doamne ajută!» on the back window. Built
// round its own frame: nose to +z, the ground at y = 0, the driver on the left (+x), the
// passenger (you) on the right (-x). The wheels are separate, so that they can turn.
import * as THREE from 'three';
import { signAt } from './props.js';

const PI = Math.PI;
export const TAXI = {
  W: 1.64, front: 2.18, back: -2.18, roof: 1.62, wheelR: 0.3, axleF: 1.24, axleR: -1.24, track: 0.69, floor: 0.3,
  seatDriver: { x: 0.36, z: -0.12 }, seatPass: { x: -0.36, z: -0.12 }, plate: 'UR 07 CAX',
};
// The glasshouse, in profile (z forward, y up): the windscreen rises from the back of the hood
// to the front of the roof, leaning back; the rear window from the front of the boot lid to the
// back of the roof, leaning forward.
const BELT = 0.94;                                  // the top of the doors, the hood and the boot
const CAB = { wsBase: 0.77, roofF: 0.16, roofR: -0.94, rwBase: -1.37 };
// a pane (or a pillar) from (z0, y0) to (z1, y1): its centre, its length and its lean round x
function lean(z0, y0, z1, y1) {
  const dz = z1 - z0, dy = y1 - y0;
  return { z0, y0, z: (z0 + z1) / 2, y: (y0 + y1) / 2, L: Math.hypot(dz, dy), rx: Math.atan2(dz, dy) };
}
// a flat pane in the (z, y) plane, as thin as glass, at x: for the side windows, which have a
// slanted edge where they meet the pillars
function sidePane(W, mat, pts, x, opts) {
  const sh = new THREE.Shape();
  pts.forEach(([z, y], i) => (i ? sh.lineTo(z, y) : sh.moveTo(z, y)));
  sh.closePath();
  const g = new THREE.ExtrudeGeometry(sh, { depth: 0.02, bevelEnabled: false });
  g.rotateY(-PI / 2);                // the shape's x becomes the car's z; the depth runs to -x
  g.translate(0.01, 0, 0);
  W.p.geo(mat, g, x, 0, 0, opts);
}
const Y0 = 0xf2c418, YD0 = 0xd8a810, DARK = 0x1c1c1c, TRIM = 0x3a3a3a, GLASS0 = 0x8a9ca8, SEAT = 0x5a3a2a, CHROME = 0xb8b8b4;

// o: the same Dacia in other liveries (the police car): { color, colorDark, band: 'stripe'
// (o.bandColor) | false, doorText, doorText2 (false: none), signStyle, roof: 'lightbar' | 'none',
// plate, taxiBits: false, glass (its colour: Turbo's are black), spoiler, underglow }
export function taxiBody(W, o = {}) {
  const p = W.p;
  const T = TAXI, hw = T.W / 2;
  const GLASS = o.glass ?? GLASS0;
  const Y = o.color ?? Y0, YD = o.colorDark ?? YD0;
  const style = o.signStyle ?? 'taxi', plate = o.plate ?? T.plate;
  // ---- the lower body: sides cut round the wheel arches, hood, boot, the faces
  for (const s of [1, -1]) {
    const x = s * (hw - 0.03);
    p.box('paint', 0.06, 0.73, 1.72, x, 0.22, 0, { color: Y, tm: 1.5 });                       // the doors
    p.box('paint', 0.06, 0.3, 1.3, x, 0.62, 1.53, { color: Y, tm: 1.5 });                      // over the front arch
    p.box('paint', 0.06, 0.38, 0.58, x, 0.24, 1.89, { color: Y, tm: 1.5 });                    // in front of it
    p.box('paint', 0.06, 0.33, 1.32, x, 0.62, -1.52, { color: Y, tm: 1.5 });                   // over the rear arch
    p.box('paint', 0.06, 0.38, 0.58, x, 0.24, -1.89, { color: Y, tm: 1.5 });                   // behind it
    for (const az of [T.axleF, T.axleR]) p.box('paint', 0.04, 0.34, 0.74, s * (hw - 0.12), 0.3, az, { color: 0x101010, cast: false });   // wheel wells
    p.box('paint', 0.065, 0.06, 4.2, x + s * 0.004, 0.24, 0, { color: TRIM, cast: false });      // the sill
    // the checkered band, two rows, all along (or a stripe, for the police)
    if (o.band === 'stripe') p.box('paint', 0.068, 0.15, 4.02, x + s * 0.002, 0.49, 0, { color: o.bandColor ?? 0x1e3a8a, cast: false });
    else if (o.band !== false) for (let i = 0; i < 34; i++) for (const r of [0, 1]) {
      if ((i + r) % 2) continue;
      p.box('paint', 0.068, 0.07, 0.12, x + s * 0.002, 0.5 + r * 0.07, -2.0 + i * 0.12, { color: DARK, cast: false });
    }
    // door seams and handles
    for (const zz of [0.86, -0.42, -0.86]) p.box('paint', 0.07, 0.68, 0.012, x + s * 0.002, 0.25, zz, { color: YD, cast: false });
    for (const zz of [0.22, -0.66]) p.box('metal', 0.075, 0.03, 0.14, x + s * 0.004, 0.86, zz, { color: CHROME, cast: false });
    // the name on the front doors, the number on the back ones
    if (o.doorText !== false) signAt(W, o.doorText ?? 'TAXI CAXI', style, 0.9, 0.16, x + s * 0.035, 0.73, 0.2, { ry: s * PI / 2, px: 48, back: false });
    if (o.doorText2 !== false) signAt(W, o.doorText2 ?? 'TEL. 555-2222', style, 0.62, 0.09, x + s * 0.035, 0.73, -0.66, { ry: s * PI / 2, px: 40, back: false });
    // a strip of violet light under the sill, for the nights (Turbo)
    if (o.underglow) p.box('glowViolet', 0.03, 0.025, 3.4, s * (hw - 0.08), 0.1, 0, { color: 0xb08aff, cast: false });
  }
  p.box('paint', T.W - 0.06, 0.06, 1.42, 0, 0.88, 1.48, { color: Y, rx: 0.02, tm: 1.5 });       // hood
  p.box('paint', T.W - 0.06, 0.06, 0.82, 0, 0.9, -1.78, { color: Y, tm: 1.5 });                 // boot lid
  p.box('paint', T.W - 0.1, 0.06, 3.6, 0, 0.22, 0, { color: DARK, cast: false });               // underbody
  p.box('paint', T.W - 0.14, 0.04, 2.15, 0, T.floor - 0.04, -0.33, { color: 0x2a2826, cast: false }); // cabin floor
  // the face: grille, the square headlamps, the bumper, the plate
  p.box('paint', T.W - 0.04, 0.42, 0.05, 0, 0.5, T.front - 0.025, { color: Y });
  p.box('paint', 1.0, 0.16, 0.03, 0, 0.66, T.front + 0.005, { color: DARK, cast: false });
  for (let i = 0; i < 3; i++) p.box('metal', 0.96, 0.015, 0.035, 0, 0.69 + i * 0.045, T.front + 0.01, { color: 0x7a7a76, cast: false });
  for (const s of [1, -1]) {
    p.box('busLamp', 0.2, 0.15, 0.03, s * 0.62, 0.64, T.front + 0.006, { color: 0xf8f4dc, cast: false });
    p.box('paint', 0.08, 0.06, 0.03, s * 0.66, 0.53, T.front + 0.006, { color: 0xe89020, cast: false });
  }
  p.box('metal', T.W + 0.04, 0.12, 0.12, 0, 0.3, T.front + 0.03, { color: CHROME });
  signAt(W, plate, 'plate', 0.46, 0.1, 0, 0.36, T.front + 0.095, { px: 40, back: false });
  // the back: lamps, bumper, plate, the badge
  p.box('paint', T.W - 0.04, 0.46, 0.05, 0, 0.46, T.back + 0.025, { color: Y });
  for (const s of [1, -1]) {
    p.box('paint', 0.3, 0.13, 0.03, s * 0.6, 0.72, T.back - 0.006, { color: 0xb02018, cast: false });
    p.box('paint', 0.1, 0.13, 0.03, s * 0.4, 0.72, T.back - 0.006, { color: 0xe89020, cast: false });
  }
  p.box('metal', T.W + 0.04, 0.12, 0.12, 0, 0.3, T.back - 0.03, { color: CHROME });
  signAt(W, plate, 'plate', 0.46, 0.1, 0, 0.5, T.back - 0.006, { px: 40, back: false, ry: PI });
  p.box('metal', 0.26, 0.04, 0.01, -0.45, 0.82, T.back - 0.005, { color: CHROME, cast: false });           // DACIA 1310
  // ---- the cabin: pillars, roof, glass
  const RZ0 = CAB.roofR, RZ1 = CAB.roofF, RY = T.roof - 0.05;
  const ws = lean(CAB.wsBase, BELT, RZ1, RY), rw = lean(CAB.rwBase, BELT, RZ0, RY);
  p.box('paint', T.W - 0.14, 0.05, RZ1 - RZ0 + 0.04, 0, RY, (RZ0 + RZ1) / 2, { color: Y, tm: 1.5 });       // roof
  p.box('paint', T.W - 0.2, 0.012, RZ1 - RZ0 - 0.02, 0, RY - 0.012, (RZ0 + RZ1) / 2, { color: 0xd8d0bc, cast: false });  // headliner
  for (const s of [1, -1]) {
    const x = s * (hw - 0.07);
    p.boxC('paint', 0.06, ws.L, 0.06, x, ws.y, ws.z, { rx: ws.rx, color: Y });                // A pillar
    p.box('paint', 0.06, RY - BELT, 0.08, x, BELT, -0.42, { color: Y });                        // B pillar
    p.boxC('paint', 0.06, rw.L, 0.16, x, rw.y, rw.z, { rx: rw.rx, color: Y });                // C pillar
    // side glass, front and back, cut along the pillars
    const xg = s * (hw - 0.06);
    const zA = (y) => CAB.wsBase + (RZ1 - CAB.wsBase) * (y - BELT) / (RY - BELT);
    const zC = (y) => CAB.rwBase + (RZ0 - CAB.rwBase) * (y - BELT) / (RY - BELT);
    const y0 = BELT + 0.02, y1 = RY - 0.02;
    sidePane(W, 'glass', [[-0.37, y0], [zA(y0) - 0.04, y0], [zA(y1) - 0.04, y1], [-0.37, y1]], xg, { color: GLASS, cast: false });
    sidePane(W, 'glass', [[zC(y0) + 0.07, y0], [-0.47, y0], [-0.47, y1], [zC(y1) + 0.07, y1]], xg, { color: GLASS, cast: false });
    p.box('paint', 0.07, 0.03, 2.0, s * (hw - 0.05), 0.93, -0.32, { color: DARK, cast: false });            // rubber
    // mirror
    p.box('paint', 0.04, 0.03, 0.12, s * (hw + 0.04), 0.97, 0.66, { color: DARK, cast: false });
    p.box('paint', 0.05, 0.09, 0.14, s * (hw + 0.1), 0.98, 0.64, { color: DARK });
  }
  p.boxC('glass', T.W - 0.2, ws.L, 0.02, 0, ws.y, ws.z, { rx: ws.rx, color: GLASS, cast: false });         // windscreen
  p.boxC('glass', T.W - 0.2, rw.L, 0.02, 0, rw.y, rw.z, { rx: rw.rx, color: GLASS, cast: false });         // rear window
  // a point on a pane, t of the way up it, a little outside the glass (sgn: +1 the windscreen,
  // whose outside faces forward, -1 the rear window, whose outside faces back)
  const onPane = (P, sgn, t, out) => ({ z: P.z0 + Math.sin(P.rx) * P.L * t + sgn * Math.cos(P.rx) * out, y: P.y0 + Math.cos(P.rx) * P.L * t - sgn * Math.sin(P.rx) * out });
  if (o.taxiBits !== false) {
    const q = onPane(rw, -1, 0.22, 0.014);
    signAt(W, 'DOAMNE AJUTĂ!', 'paper', 0.42, 0.07, 0.4, q.y, q.z, { px: 36, back: false, ry: PI, rx: -rw.rx });   // (turned round, so the lean is the other way)
  }
  { const q = onPane(ws, 1, 0.16, 0.016); for (const s of [-1, 1]) p.boxC('paint', 0.02, 0.36, 0.01, s * 0.32, q.y, q.z, { rz: s * 0.85, rx: ws.rx, color: DARK, cast: false }); }   // wipers
  // ---- the sign on the roof (or the light bar: its lamps are the car's own, so that they flash)
  if (o.roof === 'none') {
    // nothing on the roof but the shine
  } else if (o.roof === 'lightbar') {
    p.box('paint', 1.12, 0.06, 0.26, 0, T.roof, -0.42, { color: DARK });
    p.box('paint', 0.36, 0.13, 0.2, 0, T.roof + 0.06, -0.42, { color: 0xf0f0ea });
    for (const s of [1, -1]) signAt(W, o.barText ?? 'POLIȚIA', style, 0.34, 0.1, 0, T.roof + 0.175, -0.42 + s * 0.102, { ry: s > 0 ? 0 : PI, px: 40, back: false });
  } else {
    p.box('paint', 0.66, 0.04, 0.26, 0, T.roof, -0.42, { color: DARK });
    p.box('paint', 0.62, 0.2, 0.22, 0, T.roof + 0.04, -0.42, { color: 0xf6e9a8 });
    for (const s of [1, -1]) signAt(W, 'TAXI CAXI', 'taxi', 0.58, 0.16, 0, T.roof + 0.14, -0.42 + s * 0.112, { ry: s > 0 ? 0 : PI, px: 48, back: false });
  }
  // ---- inside: the dashboard, the wheel, the seats, the little things
  p.box('paint', T.W - 0.16, 0.22, 0.24, 0, 0.72, 0.66, { color: 0x2a2a2a });
  p.boxC('paint', T.W - 0.16, 0.04, 0.3, 0, 0.96, 0.6, { rx: -0.12, color: 0x2a2a2a, cast: false });
  p.box('paint', 0.36, 0.14, 0.06, 0.36, 0.86, 0.56, { color: 0x1a1a1a, cast: false });                    // the clocks
  for (const k of [-1, 1]) p.cylC('paint', 0.045, 0.045, 0.01, 0.36 + k * 0.09, 0.93, 0.528, { rx: PI / 2, seg: 10, color: 0xe8e4d8, cast: false });
  p.geo('paint', new THREE.TorusGeometry(0.17, 0.016, 5, 16), 0.36, 0.9, 0.38, { rx: -0.45, color: 0x141414, cast: false });   // the wheel
  p.cylC('paint', 0.02, 0.02, 0.32, 0.36, 0.84, 0.5, { rx: PI / 2 - 0.45, seg: 5, color: 0x141414, cast: false });
  if (o.taxiBits !== false) {                                                                                 // the taximeter (taxis only)
    p.box('paint', 0.12, 0.08, 0.1, -0.05, 0.98, 0.58, { color: 0x101010, cast: false });
    signAt(W, 'LEI', 'dest', 0.08, 0.035, -0.05, 1.03, 0.528, { px: 32, back: false, ry: PI });
  }
  if (o.taxiBits !== false) p.quad('icon', 0.07, 0.1, -0.42, 1.03, 0.6, { ry: PI - 0.3, cast: false });       // the little icon
  p.box('paint', 0.02, 0.1, 0.02, 0, RY - 0.1, RZ1 - 0.08, { color: 0x1a1a1a, cast: false });
  p.box('paint', 0.18, 0.05, 0.03, 0, RY - 0.15, RZ1 - 0.08, { color: 0x1a1a1a, cast: false });             // the mirror
  if (o.taxiBits !== false) {
    p.box('paint', 0.004, 0.14, 0.004, 0.02, RY - 0.3, RZ1 - 0.1, { color: 0xe8e4d8, cast: false });
    p.box('paint', 0.05, 0.08, 0.008, 0.02, RY - 0.38, RZ1 - 0.1, { color: 0x2a8a3a, cast: false });         // the little fir tree, smelling of pine
  }
  p.cylC('paint', 0.015, 0.015, 0.3, 0, 0.45, 0.24, { rx: -0.4, seg: 5, color: 0x1a1a1a, cast: false });     // the gear stick
  if (o.spoiler) {
    // a wing on the boot lid, on two struts, and a chrome exhaust as wide as a saucepan
    for (const s of [-1, 1]) p.box('paint', 0.05, 0.16, 0.08, s * 0.56, 0.93, -1.98, { color: o.color ?? DARK });
    p.box('paint', T.W - 0.1, 0.035, 0.26, 0, 1.08, -2.0, { color: o.color ?? DARK, rx: 0.08 });
    p.box('paint', 0.04, 0.12, 0.28, (T.W - 0.1) / 2, 1.03, -2.0, { color: o.spoiler }); p.box('paint', 0.04, 0.12, 0.28, -(T.W - 0.1) / 2, 1.03, -2.0, { color: o.spoiler });
    p.cylC('metal', 0.06, 0.06, 0.2, -0.5, 0.2, T.back - 0.02, { rx: PI / 2, seg: 10, color: 0xd8d8d4 });
    p.cylC('paint', 0.045, 0.045, 0.21, -0.5, 0.2, T.back - 0.02, { rx: PI / 2, seg: 10, color: 0x101010 });
  }
  for (const sx of [T.seatDriver.x, T.seatPass.x]) {
    p.box('cloth', 0.48, 0.12, 0.5, sx, 0.4, -0.1, { color: SEAT, cast: false });
    p.boxC('cloth', 0.48, 0.62, 0.1, sx, 0.82, -0.4, { rx: -0.16, color: SEAT, cast: false });
    p.box('cloth', 0.24, 0.16, 0.08, sx, 1.14, -0.47, { color: SEAT, cast: false });                          // headrest
  }
  p.box('cloth', T.W - 0.24, 0.12, 0.46, 0, 0.4, -0.98, { color: SEAT, cast: false });                       // the back seat
  p.boxC('cloth', T.W - 0.24, 0.58, 0.1, 0, 0.8, -1.26, { rx: -0.2, color: SEAT, cast: false });
  for (const s of [1, -1]) p.box('cloth', 0.04, 0.6, 1.95, s * (hw - 0.09), T.floor, -0.34, { color: 0x4a3a32, cast: false });  // door cards
}

// one wheel, round its axle (local origin), the hubcap outwards to +x
export function taxiWheel(W) {
  const p = W.p, r = TAXI.wheelR;
  p.cylC('paint', r, r, 0.18, 0, 0, 0, { rz: PI / 2, seg: 12, color: 0x161616 });
  p.cylC('metal', 0.17, 0.17, 0.2, 0, 0, 0, { rz: PI / 2, seg: 10, color: 0xb8b8b4 });
  for (let i = 0; i < 4; i++) { const a = (i / 4) * PI * 2; p.box('metal', 0.21, 0.04, 0.04, -0.105, Math.cos(a) * 0.1 - 0.02, Math.sin(a) * 0.1, { color: 0x5a5a58, cast: false }); }
}

// for the exporter: the whole car at rest
export function taxiWhole(W) {
  taxiBody(W);
  const p = W.p, T = TAXI;
  for (const s of [1, -1]) for (const az of [T.axleF, T.axleR]) { p.push(s * T.track, T.wheelR, az, s > 0 ? 0 : PI); taxiWheel(W); p.pop(); }
}

// The stand beside the church: a yellow sign on a pole at the corner of the gravel, the
// telephone number (555-2222: the telephone travels with the driver of the day), and who to thank.
export function buildTaxiStand(W) {
  const p = W.p;
  const x = 9.95, z = -21.1;
  p.push(x, W.ground(x, z), z, 0);
  taxiStandSign(W);
  p.pop();
}
export function taxiStandSign(W) {
  const p = W.p;
  p.cyl('metal', 0.045, 0.045, 2.75, 0, 0, 0, { seg: 6, color: 0x5a5a5a, col: true });
  signAt(W, 'TAXI CAXI', 'taxi', 0.86, 0.3, 0, 2.55, 0.05, { px: 64 });
  signAt(W, 'STAȚIE · 1 LOC\nTel.: 555-2222\nProprietar: Parohia\nDOAMNE AJUTĂ!', 'paper', 0.56, 0.44, 0, 1.78, 0.05, { px: 48, back: false });
}
