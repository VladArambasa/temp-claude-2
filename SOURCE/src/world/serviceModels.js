// The cars that come when you telephone: the patrol car of the Poliția (the Dacia 1310 of
// the taxi, in white and blue, with a light bar), and three ARO vans — the Salvarea (white,
// a red stripe and the blue star of life), the Pompierii (red, a ladder on the roof, shutters,
// a hose reel) and the Jandarmeria (dark blue, grilles on the windows). Each is built round its own
// frame like the taxi: nose to +z, the ground at y = 0, the driver on the left (+x). The
// wheels and the flashing lamps are separate, so that they can turn and flash.
import { TorusGeometry } from 'three';
import { signAt } from './props.js';
import { TAXI, taxiBody, taxiWheel } from './taxiModel.js';

const PI = Math.PI;
const DARK = 0x1c1c1c, GLASS = 0x8a9ca8, CHROME = 0xb8b8b4, SEAT = 0x3a3a3e;

// the ARO van: a little longer, wider and much taller than the Dacia, same wheelbase
export const VAN = {
  W: 1.86, front: 2.3, back: -2.3, roof: 2.06, wheelR: 0.36, axleF: 1.24, axleR: -1.24, track: 0.79, floor: 0.46,
  seatDriver: { x: 0.42, z: 0.62 }, seatPass: { x: -0.42, z: 0.62 },
};

// What each service drives: the body, its dimensions, where its lamps flash, where its two
// front seats are (y: the seat), the siren, and the colour of its lamps.
export const SERVICE_CARS = {
  police: {
    name: 'Dacia 1310 · Poliția', dims: TAXI, seatY: 0.06, sedan: true,
    body: (W) => taxiBody(W, { color: 0xf0f0ec, colorDark: 0xc8c8c4, band: 'stripe', bandColor: 0x1e3a8a, signStyle: 'policeCar', doorText: 'POLIȚIA', doorText2: 'TEL. 22-22-22', roof: 'lightbar', plate: 'MAI 22222', taxiBits: false }),
    wheel: (W) => taxiWheel(W),
    lamps: [[0.36, TAXI.roof + 0.1, -0.42], [-0.36, TAXI.roof + 0.1, -0.42]], lampSize: [0.26, 0.12, 0.2],
    siren: 'wail',
  },
  ambulance: {
    name: 'ARO 243 · Salvarea', dims: VAN, seatY: 0.33,
    body: (W) => vanBody(W, { kind: 'ambulance', color: 0xf2f2ee, dark: 0xd0d0cc, band: 0xc41e1e, style: 'ambulance', text: 'SALVAREA', text2: 'TEL. 33-33-33', plate: 'UR 33 SAJ', star: true, frosted: true }),
    wheel: (W) => serviceWheel(W, VAN.wheelR),
    lamps: [[0.62, VAN.roof + 0.09, 0.86], [-0.62, VAN.roof + 0.09, 0.86], [0.62, VAN.roof + 0.09, -2.12], [-0.62, VAN.roof + 0.09, -2.12]], lampSize: [0.18, 0.14, 0.18],
    siren: 'hilo',
  },
  fire: {
    name: 'ARO 243 · Pompierii', dims: VAN, seatY: 0.33,
    body: (W) => vanBody(W, { kind: 'fire', color: 0xc41e1e, dark: 0x9a1616, band: 0xf2f2ea, style: 'fireTruck', text: 'POMPIERII', text2: 'TEL. 44-44-44', plate: 'MAI 44444', ladder: true, shutters: true, reel: true }),
    wheel: (W) => serviceWheel(W, VAN.wheelR),
    lamps: [[0.62, VAN.roof + 0.09, 0.86], [-0.62, VAN.roof + 0.09, 0.86]], lampSize: [0.18, 0.14, 0.18],
    siren: 'fire',
  },
  gendarmes: {
    name: 'ARO 243 · Jandarmeria', dims: VAN, seatY: 0.33,
    body: (W) => vanBody(W, { kind: 'gendarmes', color: 0x24303f, dark: 0x1a222c, band: 0xd8b84a, style: 'gendarmes', text: 'JANDARMERIA', text2: 'TEL. 55-55-55', plate: 'MAI 55555', grilles: true }),
    wheel: (W) => serviceWheel(W, VAN.wheelR),
    lamps: [[0.62, VAN.roof + 0.09, 0.86], [-0.62, VAN.roof + 0.09, 0.86]], lampSize: [0.18, 0.14, 0.18],
    siren: 'yelp',
  },
  // The night (systems/night.js), not the telephone: nobody calls these. The black ambulance (an
  // ARO like the Salvarea, but pitch black from the wheels to the roof: no stripe, no star, no
  // name, no number, no plates, black glass, and nothing flashing on the roof; it comes only at
  // night, with two ambulanțieri in pink), and Turbo's black Dacia 1310: tinted glass, gold rims,
  // a wing, violet light underneath, manele instead of a siren.
  blackAmbulance: {
    name: 'ARO 243 · the black ambulance', dims: VAN, seatY: 0.33, night: true,
    body: (W) => vanBody(W, { kind: 'ambulance', plain: true, color: 0x070707, dark: 0x030303, frosted: true, glassBox: 0x050505, glass: 0x0a0a0a }),
    wheel: (W) => serviceWheel(W, VAN.wheelR, { hub: 0x121212 }),
    lamps: [[0.62, VAN.roof + 0.09, 0.86], [-0.62, VAN.roof + 0.09, 0.86], [0.62, VAN.roof + 0.09, -2.12], [-0.62, VAN.roof + 0.09, -2.12]], lampSize: [0.18, 0.14, 0.18],
    lampOn: 0x080808, lampOff: 0x080808, noFlash: true,
    siren: 'creep',
  },
  turbo: {
    name: 'Dacia 1310 «Turbo»', dims: TAXI, seatY: 0.06, sedan: true, night: true,
    body: (W) => taxiBody(W, { color: 0x0e0e10, colorDark: 0x050506, band: false, signStyle: 'turbo', doorText: 'TURBO', doorText2: false, roof: 'none', plate: 'B 777 BO$$', taxiBits: false, glass: 0x0a0a0c, spoiler: 0xe8c040, underglow: true }),
    wheel: (W) => turboWheel(W),
    lamps: [], lampSize: [0.1, 0.1, 0.1],
    siren: 'manele',
  },
};

// Turbo's wheels: low tyres, gold rims, eight spokes
export function turboWheel(W) {
  const p = W.p, r = TAXI.wheelR;
  p.cylC('paint', r, r, 0.2, 0, 0, 0, { rz: PI / 2, seg: 14, color: 0x101010 });
  p.cylC('gold', 0.2, 0.2, 0.22, 0, 0, 0, { rz: PI / 2, seg: 14, color: 0xe8c040 });
  for (let i = 0; i < 8; i++) { const a = (i / 8) * PI * 2; p.box('gold', 0.235, 0.03, 0.03, -0.118, Math.cos(a) * 0.1 - 0.015, Math.sin(a) * 0.1, { color: 0xf0d050, cast: false }); }
  p.cylC('metal', 0.05, 0.05, 0.24, 0, 0, 0, { rz: PI / 2, seg: 8, color: 0x2a2a2a });
}

// one wheel of radius r, round its axle, the hubcap to +x
export function serviceWheel(W, r = VAN.wheelR, o = {}) {
  const p = W.p;
  p.cylC('paint', r, r, 0.22, 0, 0, 0, { rz: PI / 2, seg: 12, color: 0x161616 });
  p.cylC('metal', r * 0.55, r * 0.55, 0.24, 0, 0, 0, { rz: PI / 2, seg: 10, color: o.hub ?? 0x8a8e8a });
  for (let i = 0; i < 5; i++) { const a = (i / 5) * PI * 2; p.box('metal', 0.25, 0.035, 0.035, -0.125, Math.cos(a) * r * 0.33 - 0.017, Math.sin(a) * r * 0.33, { color: o.hub ? 0x0a0a0a : 0x4a4a48, cast: false }); }
}

// The star of life, the sign of the ambulances: a blue six-armed star with the white staff of
// Asclepius and its snake. Built facing +z, centred on the origin; r: from the centre to the
// tip of an arm.
export function starOfLife(W, r) {
  const p = W.p, BLUE = 0x1f5bb4, WHITE = 0xf6f6f2;
  for (let k = 0; k < 3; k++) p.boxC('paint', r * 0.62, r * 2, 0.02, 0, 0, 0.01, { rz: (k * PI) / 3, color: WHITE, cast: false });
  for (let k = 0; k < 3; k++) p.boxC('paint', r * 0.5, r * 1.84, 0.022, 0, 0, 0.012, { rz: (k * PI) / 3, color: BLUE, cast: false });
  p.boxC('paint', r * 0.09, r * 1.32, 0.026, 0, 0, 0.026, { color: WHITE, cast: false });                       // the staff
  p.sphere('paint', r * 0.08, 0, r * 0.66, 0.026, { color: WHITE, cast: false });
  for (let i = 0; i < 4; i++) p.boxC('paint', r * 0.3, r * 0.065, 0.026, 0, -r * 0.42 + i * r * 0.27, 0.03, { rz: i % 2 ? -0.55 : 0.55, color: WHITE, cast: false });   // the snake, winding up it
}

// The ARO van, in its livery (o: kind, color, dark, band, style, text, text2, plate, star (the
// star of life, the Salvarea's), cross, frosted, ladder, shutters, reel, grilles; plain: no
// livery at all, nothing written, nothing shiny — the black ambulance). Along z: the box from the
// back to the bulkhead (ZB), the cab to the windscreen (ZW), the hood to the front.
export function vanBody(W, o) {
  const p = W.p;
  const V = VAN, hw = V.W / 2, C = o.color, CD = o.dark;
  const R = V.roof, Z0 = V.back, Z1 = V.front, ZB = 0.0, ZW = 1.36, ZR = 1.14;
  const glassBox = o.glassBox ?? (o.frosted ? 0xdfe6ea : GLASS);
  const GL = o.glass ?? GLASS;
  const plain = !!o.plain;
  const TRIM = plain ? 0x0a0a0a : CHROME, BUMPER = plain ? 0x0c0c0c : 0x3a3a3a;
  // ---- the sides: the lower panels round the wheel arches (the wheels show through)
  for (const s of [1, -1]) {
    const x = s * (hw - 0.03);
    const [f0, f1] = [V.axleF - 0.46, V.axleF + 0.46], [r0, r1] = [V.axleR - 0.46, V.axleR + 0.46];
    p.box('paint', 0.06, 0.74, f0 - r1, x, 0.36, (f0 + r1) / 2, { color: C, tm: 1.5 });              // between the arches
    p.box('paint', 0.06, 0.74, r0 - Z0, x, 0.36, (r0 + Z0) / 2, { color: C, tm: 1.5 });              // behind the rear arch
    p.box('paint', 0.06, 0.62, Z1 - 0.04 - f1, x, 0.5, (Z1 - 0.04 + f1) / 2, { color: C, tm: 1.5 }); // in front of the front arch
    for (const [a0, a1] of [[f0, f1], [r0, r1]]) {
      p.box('paint', 0.06, 0.34, a1 - a0, x, 0.76, (a0 + a1) / 2, { color: C, tm: 1.5 });            // over the arch
      p.box('paint', 0.05, 0.4, a1 - a0 - 0.06, s * (hw - 0.15), 0.36, (a0 + a1) / 2, { color: 0x101010, cast: false });   // the well
    }
    p.box('paint', 0.065, 0.06, Z1 - Z0 - 0.1, x + s * 0.004, 0.36, 0, { color: 0x2a2a2a, cast: false });             // the sill
    // the box: from the waist up to the roof
    p.box('paint', 0.06, R - 1.1, ZB - Z0, x, 1.1, (ZB + Z0) / 2, { color: C, tm: 1.5 });
    // the cab door: below the window, the pillars, the window, its frame, the handle
    p.box('paint', 0.06, 0.2, ZW - ZB, x, 1.1, (ZW + ZB) / 2, { color: C });
    p.box('paint', 0.06, R - 1.3, 0.12, x, 1.3, ZB + 0.06, { color: C });                                 // B pillar
    p.box('glass', 0.02, 0.56, ZR - ZB - 0.14, s * (hw - 0.04), 1.3, (ZR + ZB + 0.14) / 2, { color: GL, cast: false });
    p.box('paint', 0.06, 0.12, ZR - ZB, x, 1.86, (ZR + ZB) / 2, { color: C });
    p.box('paint', 0.065, 0.66, 0.012, x + s * 0.003, 0.46, ZB + 0.12, { color: CD, cast: false });       // the door's seam
    p.box('metal', 0.07, 0.03, 0.13, x + s * 0.005, 1.02, ZB + 0.3, { color: TRIM, cast: false });
    // the mirror on its arm
    p.box('paint', 0.03, 0.03, 0.18, s * (hw + 0.06), 1.36, ZR + 0.12, { color: DARK, cast: false });
    p.box('paint', 0.05, 0.2, 0.14, s * (hw + 0.14), 1.32, ZR + 0.08, { color: DARK });
    // the band along the waist
    if (!plain) p.box('paint', 0.068, 0.16, Z1 - Z0 - 0.4, x + s * 0.003, 0.96, (Z1 + Z0 - 0.4) / 2, { color: o.band, cast: false });
    // the box: shutters (the firemen), or two windows (frosted for the Salvarea, barred for the Jandarmeria)
    if (o.shutters) {
      for (let i = 0; i < 2; i++) {
        const zc = -1.7 + i * 1.12;
        p.box('paint', 0.02, 0.8, 1.0, s * (hw + 0.004), 1.16, zc, { color: 0xb8b8b2, cast: false });
        for (let k = 0; k < 9; k++) p.box('paint', 0.024, 0.012, 0.98, s * (hw + 0.006), 1.2 + k * 0.085, zc, { color: 0x8a8a86, cast: false });
      }
    } else {
      for (let i = 0; i < 2; i++) {
        const zc = -1.7 + i * 1.12;
        p.box('glass', 0.02, 0.48, 0.92, s * (hw - 0.04), 1.38, zc, { color: glassBox, cast: false });
        if (o.grilles) for (let k = 0; k < 8; k++) p.box('metal', 0.03, 0.52, 0.025, s * (hw + 0.012), 1.36, zc - 0.42 + k * 0.12, { color: 0x3a3a3a, cast: false });
      }
    }
    // the name on the box (on the Salvarea the star of life as well), the number on the cab door
    if (plain) continue;
    if (o.star || o.cross) {
      if (o.star) { p.push(x + s * 0.032, 1.52, -0.3, s * PI / 2); starOfLife(W, 0.3); p.pop(); }
      else {
        p.boxC('paint', 0.07, 0.44, 0.13, x + s * 0.004, 1.52, -0.3, { color: o.crossColor ?? 0xc41e1e, cast: false });
        p.boxC('paint', 0.07, 0.13, 0.44, x + s * 0.004, 1.52, -0.3, { color: o.crossColor ?? 0xc41e1e, cast: false });
      }
      signAt(W, o.text, o.style, 1.3, 0.2, x + s * 0.035, 1.19, -1.65, { ry: s * PI / 2, px: 48, back: false });
    } else {
      signAt(W, o.text, o.style, o.text.length > 9 ? 1.7 : 1.4, 0.22, x + s * 0.035, o.shutters ? 1.02 : 1.2, -1.15, { ry: s * PI / 2, px: 52, back: false });
    }
    signAt(W, o.text2, o.style, 0.56, 0.08, x + s * 0.035, 0.62, ZB + 0.72, { ry: s * PI / 2, px: 36, back: false });
  }
  // ---- the roof, the bulkhead, the floor
  p.box('paint', V.W - 0.06, 0.06, ZR - Z0, 0, R - 0.06, (ZR + Z0) / 2, { color: C, tm: 1.5 });
  p.box('paint', V.W - 0.16, 0.012, ZR - Z0 - 0.1, 0, R - 0.08, (ZR + Z0) / 2, { color: 0xd8d4c8, cast: false });   // headliner
  p.box('paint', V.W - 0.12, R - V.floor - 0.12, 0.04, 0, V.floor, ZB - 0.02, { color: 0x4a4a46, cast: false });      // bulkhead
  p.box('paint', V.W - 0.1, 0.06, Z1 - Z0 - 0.2, 0, 0.3, 0, { color: DARK, cast: false });                          // underbody
  p.box('paint', V.W - 0.14, 0.04, ZW - Z0 - 0.1, 0, V.floor, (ZW + Z0) / 2, { color: 0x3a3632, cast: false });     // floor
  // ---- the back: two doors with their windows, lamps, bumper, plate
  p.box('paint', V.W - 0.04, R - 0.42, 0.05, 0, 0.36, Z0 + 0.025, { color: C });
  p.box('paint', 0.02, R - 0.52, 0.06, 0, 0.42, Z0 + 0.02, { color: CD, cast: false });
  for (const s of [1, -1]) {
    p.box('glass', 0.62, 0.42, 0.02, s * 0.42, 1.42, Z0 - 0.005, { color: glassBox, cast: false });
    if (o.grilles) for (let k = 0; k < 5; k++) p.box('metal', 0.025, 0.46, 0.03, s * 0.42 - 0.24 + k * 0.12, 1.4, Z0 - 0.02, { color: 0x3a3a3a, cast: false });
    p.box('paint', 0.12, 0.26, 0.03, s * (hw - 0.12), 0.62, Z0 - 0.006, { color: plain ? 0x2a0606 : 0xb02018, cast: false });
    p.box('paint', 0.12, 0.08, 0.03, s * (hw - 0.12), 0.44, Z0 - 0.006, { color: plain ? 0x221606 : 0xe89020, cast: false });
    p.box('metal', 0.05, 0.03, 0.12, s * 0.12, 1.02, Z0 - 0.04, { color: TRIM, cast: false });
  }
  if (o.star) { p.push(-0.42, 1.0, Z0 - 0.02, PI); starOfLife(W, 0.17); p.pop(); }
  else if (o.cross) {
    p.boxC('paint', 0.12, 0.36, 0.02, -0.42, 1.08, Z0 - 0.012, { color: o.crossColor ?? 0xc41e1e, cast: false });
    p.boxC('paint', 0.36, 0.12, 0.02, -0.42, 1.08, Z0 - 0.012, { color: o.crossColor ?? 0xc41e1e, cast: false });
  }
  if (!plain) p.box('paint', V.W - 0.04, 0.06, 0.04, 0, 0.96, Z0 - 0.002, { color: o.band, cast: false });
  p.box('metal', V.W + 0.04, 0.14, 0.14, 0, 0.28, Z0 - 0.04, { color: BUMPER });
  if (!plain) signAt(W, o.plate, 'plate', 0.46, 0.1, 0, 0.56, Z0 - 0.006, { px: 40, back: false, ry: PI });
  // ---- the cab's front: windscreen and pillars, the hood, the face
  const wsH = Math.hypot(1.92 - 1.16, ZW - ZR), wsA = Math.atan2(ZW - ZR, 1.92 - 1.16);
  p.boxC('glass', V.W - 0.2, wsH, 0.02, 0, (1.16 + 1.92) / 2, (ZW + ZR) / 2, { rx: wsA, color: GL, cast: false });
  for (const s of [1, -1]) p.boxC('paint', 0.07, wsH + 0.04, 0.07, s * (hw - 0.06), (1.16 + 1.92) / 2, (ZW + ZR) / 2, { rx: wsA, color: C });
  p.box('paint', V.W - 0.08, 0.1, 0.12, 0, 1.9, ZR + 0.02, { color: C });                                          // the header
  for (const s of [-1, 1]) p.boxC('paint', 0.02, 0.38, 0.01, s * 0.38, 1.36, ZW - 0.06, { rz: s * 0.85, rx: wsA, color: DARK, cast: false });   // wipers
  p.box('paint', V.W - 0.06, 0.07, Z1 - ZW, 0, 1.1, (Z1 + ZW) / 2, { color: C, rx: 0.04, tm: 1.5 });               // the hood
  p.box('paint', V.W - 0.04, 0.76, 0.05, 0, 0.36, Z1 - 0.025, { color: C });                                       // the face
  p.box('paint', 0.86, 0.3, 0.03, 0, 0.7, Z1 + 0.005, { color: DARK, cast: false });                               // the grille
  for (let i = 0; i < 6; i++) p.box('metal', 0.02, 0.28, 0.035, -0.375 + i * 0.15, 0.71, Z1 + 0.01, { color: plain ? 0x101010 : 0x6a6a68, cast: false });
  for (const s of [1, -1]) {
    p.cylC('busLamp', 0.11, 0.11, 0.04, s * 0.64, 0.84, Z1 + 0.01, { rx: PI / 2, seg: 12, color: 0xf8f4dc, cast: false });
    p.box('paint', 0.1, 0.06, 0.03, s * 0.64, 0.56, Z1 + 0.006, { color: plain ? 0x221606 : 0xe89020, cast: false });
  }
  p.box('metal', V.W + 0.08, 0.14, 0.14, 0, 0.28, Z1 + 0.04, { color: BUMPER });
  if (!plain) {
    signAt(W, o.plate, 'plate', 0.46, 0.1, 0, 0.42, Z1 + 0.115, { px: 40, back: false });
    // on the hood: AMBULANȚĂ in mirror writing (for the driver in front to read in his mirror), or the name
    const hoodText = o.kind === 'ambulance' ? 'ĂȚNALUBMA' : o.text;
    signAt(W, hoodText, o.style, Math.min(1.2, 0.11 * hoodText.length), 0.12, 0, 1.0, Z1 + 0.035, { px: 40, back: false });
  }
  // ---- the lamps' bases on the roof
  const lampsAt = o.kind === 'ambulance' ? [0.86, -2.12] : [0.86];
  for (const z of lampsAt) for (const s of [1, -1]) p.box('paint', 0.22, 0.05, 0.22, s * 0.62, R, z, { color: DARK, cast: false });
  // ---- inside the cab: the dashboard, the wheel, the seats
  p.box('paint', V.W - 0.16, 0.24, 0.26, 0, 0.98, ZW - 0.16, { color: 0x2a2a2a });
  p.geo('paint', new TorusGeometry(0.18, 0.016, 5, 16), V.seatDriver.x, 1.16, ZW - 0.4, { rx: -0.9, color: 0x141414, cast: false });
  p.cylC('paint', 0.02, 0.02, 0.36, V.seatDriver.x, 1.06, ZW - 0.26, { rx: PI / 2 - 0.9, seg: 5, color: 0x141414, cast: false });
  for (const sx of [V.seatDriver.x, V.seatPass.x]) {
    p.box('cloth', 0.5, 0.14, 0.48, sx, 0.66, V.seatDriver.z, { color: SEAT, cast: false });
    p.boxC('cloth', 0.5, 0.66, 0.1, sx, 1.1, V.seatDriver.z - 0.3, { rx: -0.14, color: SEAT, cast: false });
  }
  // ---- what each one carries
  if (o.ladder) {
    // the ladder on its roof rack
    for (const s of [1, -1]) {
      p.box('metal', 0.04, 0.04, 3.2, s * 0.24, R + 0.12, -0.6, { color: 0xc8ccd0, cast: false });
      for (const z of [-2.1, -0.7, 0.7]) p.box('metal', 0.04, 0.12, 0.04, s * 0.7, R, z, { color: 0x6a6a6a, cast: false });
    }
    for (let k = 0; k < 10; k++) p.box('metal', 0.5, 0.025, 0.025, 0, R + 0.12, -2.1 + k * 0.33, { color: 0xc8ccd0, cast: false });
    for (const z of [-2.1, -0.7, 0.7]) p.box('metal', 1.44, 0.03, 0.04, 0, R + 0.09, z, { color: 0x6a6a6a, cast: false });
  }
  if (o.reel) {
    // the hose reel on the back, and its brass nozzle
    p.cylC('paint', 0.3, 0.3, 0.32, 0.38, 1.62, Z0 - 0.2, { rz: PI / 2, seg: 14, color: 0x9a1616 });
    p.cylC('paint', 0.22, 0.22, 0.34, 0.38, 1.62, Z0 - 0.2, { rz: PI / 2, seg: 14, color: 0xd8d0b8 });
    p.cylC('metal', 0.03, 0.04, 0.22, -0.3, 1.52, Z0 - 0.12, { rx: PI / 2, seg: 8, color: 0xc8a040 });
  }
  if (o.kind === 'ambulance') {
    // the stretcher, seen through the back
    p.box('cloth', 0.56, 0.08, 1.8, -0.3, 0.72, -1.15, { color: 0xe8e8e4, cast: false });
    p.box('metal', 0.6, 0.05, 1.84, -0.3, 0.62, -1.15, { color: 0x9a9a9a, cast: false });
  }
}

// for the exporter: the whole car at rest
export function serviceWhole(W, kind) {
  const D = SERVICE_CARS[kind];
  D.body(W);
  const p = W.p, T = D.dims;
  for (const s of [1, -1]) for (const az of [T.axleF, T.axleR]) { p.push(s * T.track, T.wheelR, az, s > 0 ? 0 : PI); D.wheel(W); p.pop(); }
  for (const [x, y, z] of D.lamps) p.box('paint', D.lampSize[0], D.lampSize[1], D.lampSize[2], x, y - D.lampSize[1] / 2, z, { color: D.noFlash ? D.lampOff : 0x2a5ad8, cast: false });
}
