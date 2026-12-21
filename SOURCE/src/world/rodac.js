// The Rodac Trac on the ground: the Autogara at the southern end of Borcanu de
// Jos (an island in a loop of asphalt, a shelter, the dispatcher's booth and the
// methane tank), and the stop in the centre, south of the square.
import * as P from './props.js';
import { signAt } from './props.js';
import { AUTOGARA } from './layout.js';
import { busRoutes, STOP_POINTS } from './busRoute.js';

const PI = Math.PI;

// departure times from the Autogara, and when the bus passes the Centru stop
function centruTimes() {
  const R = busRoutes().out;
  const m = R.midStops[0];
  const min = m ? Math.round((m.t0 * 30) / 60) : 4;     // real seconds × 30 = game seconds
  const out = [];
  for (let h = 6; h <= 20; h += 2) out.push(`${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`);
  return out;
}

export function buildRodac(W, veg) {
  const p = W.p;
  const { x: cx, z: cz } = AUTOGARA;
  const y0 = W.ground(cx, cz);
  // ---- the island: a raised concrete platform with a kerb
  p.push(cx, y0, cz, 0);
  p.cyl('concrete', 7.75, 7.85, 0.2, 0, -0.02, 0, { seg: 28, color: 0x9a968c, tm: 3 });
  p.cyl('concrete', 7.55, 7.55, 0.21, 0, -0.02, 0, { seg: 28, color: 0xb4b0a6, tm: 4, cast: false });
  p.pop();
  W.cell.col.addCircle(cx, cz, 7.8, y0 - 1, y0 + 0.19);
  // the shelter, facing the stopped bus on the west side of the loop
  const [sx, sz] = STOP_POINTS.jos;
  p.push(cx - 6.2, y0 + 0.19, sz - 1.75, -PI / 2);
  P.busStop(W);
  signAt(W, 'AUTOGARA RODAC TRAC', 'blue', 2.4, 0.35, 0, 3.0, -0.75, { px: 48, back: false });
  signAt(W, 'RODAC TRAC\nspre Borcanu de Sus:\n06  08  10  12\n14  16  18  20\nDUMINICĂ: 06 · 14 16 18 20', 'paper', 0.72, 0.7, -1.3, 1.79, -0.78, { px: 44, back: false });
  signAt(W, 'BILETE LA ȘOFER\n5.000 LEI\nABONAMENT 60.000', 'paper', 0.66, 0.46, 1.25, 1.85, -0.78, { px: 40, back: false });
  p.pop();
  void sx;
  // the cooperative's sign, on two tall posts
  p.push(cx - 1.5, y0 + 0.19, cz - 5.2, -PI / 2 + 0.5);
  for (const s of [-1, 1]) p.box('metal', 0.1, 3.4, 0.1, s * 1.5, 0, 0, { color: 0x4a6a8a });
  signAt(W, 'COOPERATIVA RODAC TRAC\nBORCANU DE JOS – BORCANU DE SUS\n«Ajungem. Cândva.»', 'board', 3.2, 0.9, 0, 2.85, 0.07, { px: 56 });
  W.cell.col.addCircle(...xz(W, 0, 0), 0.9, y0, y0 + 3.4);
  p.pop();
  // the dispatcher's booth: one chair, one window, one note
  p.push(cx + 1.5, y0 + 0.19, cz + 1.0, -PI / 2);
  P.shed(W, { mat: 'tin', w: 2.4, d: 2.0, h: 2.3, color: 0x2a6a9a, flat: true, roof: 'tin', roofColor: 0x2a4a6a, door: false });
  p.quad('window', 1.4, 0.8, 0, 1.55, 1.02, { cast: false });
  signAt(W, 'DISPECERAT', 'white', 1.6, 0.3, 0, 2.05, 1.06, { px: 40, back: false });
  signAt(W, 'DISPECERUL ESTE\nPE TRASEU.\nREVINE.', 'paper', 0.5, 0.36, 0.0, 1.12, 1.06, { px: 40, back: false });
  p.pop();
  // the methane tank, fenced, with the warning that keeps everybody calm
  p.push(cx + 3.6, y0 + 0.19, cz + 4.2, 0.35);
  for (const s of [-1, 1]) p.box('concrete', 0.4, 0.5, 0.6, s * 1.5, 0, 0, { color: 0xa8a49a });
  p.cylC('metal', 0.75, 0.75, 4.2, 0, 1.25, 0, { rz: PI / 2, seg: 12, color: 0xe8e8e2 });
  for (const s of [-1, 1]) p.sphere('metal', 0.75, s * 2.1, 1.25, 0, { sx: 0.35, color: 0xe8e8e2 });
  p.cyl('metal', 0.05, 0.05, 1.2, 0.6, 2.0, 0, { seg: 5, color: 0xc8a040 });
  p.quad('wireMesh', 5.4, 1.8, 0, 0.9, 1.4, { uv: [10.8, 3.6], cast: false });
  p.quad('wireMesh', 5.4, 1.8, 0, 0.9, -1.4, { uv: [10.8, 3.6], cast: false });
  signAt(W, 'PERICOL — METAN\nNU FUMAȚI\n(NICI DUMNEAVOASTRĂ, NEA ILIE)', 'danger', 1.5, 0.5, 0, 1.15, 1.43, { px: 40, back: false });
  W.cell.col.addOBB(...xz(W, 0, 0), 2.8, 1.45, p.rot(), y0, y0 + 2.2);
  p.pop();
  // a bench, a bin, two lindens
  p.push(cx - 3.6, y0 + 0.19, cz + 3.6, -PI / 2 - 0.6); P.bench(W); p.pop();
  p.push(cx - 4.8, y0 + 0.19, cz + 1.6, 0); p.cyl('metal', 0.22, 0.2, 0.75, 0, 0, 0, { seg: 8, color: 0x3a5a3a, col: true }); p.pop();
  for (const [dx, dz] of [[2.2, -3.8], [-1.6, 4.9]]) veg.tree('oak', cx + dx, cz + dz, y0 + 0.19, { s: 0.6 });
  // ---- where the road to the autogara leaves the main road
  p.push(4.6, W.ground(4.6, 124.5), 124.5, PI);
  P.postSign(W, 'AUTOGARA\nRODAC TRAC →', 'blue', 1.1, 0.45, { metal: true });
  p.pop();
  // ---- the stop in the centre, south of the square (only towards Borcanu de Sus)
  p.push(3.9, W.ground(3.9, 26.0), 26.0, -PI / 2);
  p.cyl('metal', 0.05, 0.05, 2.9, 0, 0, 0, { seg: 6, color: 0x6a6a6a, col: true });
  signAt(W, 'STAȚIE\nRODAC TRAC', 'blue', 0.62, 0.42, 0, 2.6, 0.06, { px: 48 });
  signAt(W, 'spre Borcanu de Sus:\n' + centruTimes().join('  ') + '\nDUMINICĂ: nu la 08, 10, 12', 'paper', 0.8, 0.56, 0, 1.75, 0.06, { px: 40, back: false });
  p.pop();
  // ---- and the stop on the way down, by the church (north of the Cămin, where there is room
  //      to get off): the people of Borcanu de Sus get off here on Sunday for the Liturgy
  const [bx, bz] = STOP_POINTS.biserica;
  p.push(bx - 2.15, W.ground(bx - 2.15, bz + 0.2), bz + 0.2, PI / 2);
  p.cyl('metal', 0.05, 0.05, 2.9, 0, 0, 0, { seg: 6, color: 0x6a6a6a, col: true });
  signAt(W, 'STAȚIE\nRODAC TRAC', 'blue', 0.62, 0.42, 0, 2.6, 0.06, { px: 48 });
  signAt(W, 'BISERICA\nspre Autogara:\n' + bisericaTimes().join('  ') + '\nDUMINICĂ: 08:' + bisericaMin() + ' · apoi de la 15', 'paper', 0.8, 0.6, 0, 1.72, 0.06, { px: 40, back: false });
  p.pop();
}

// when the bus down from Borcanu de Sus passes the church: departure + the time to the stop
function bisericaMin() {
  const m = busRoutes().in.midStops[0];
  return String(m ? Math.round((m.t0 * 30) / 60) : 40).padStart(2, '0');
}
function bisericaTimes() {
  const R = busRoutes().in;
  const m = R.midStops[0];
  const at = m ? m.t0 * 30 / 3600 : 0.7;          // game hours after leaving Sus
  const out = [];
  for (let h = 7; h <= 21; h += 2) { const t = h + at, hh = Math.floor(t), mm = Math.round((t - hh) * 60); out.push(`${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`); }
  return out;
}

function xz(W, x, z) { const v = W.p.world(x, 0, z); return [v.x, v.z]; }
