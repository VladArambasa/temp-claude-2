// SÂMBĂTA, ÎN PIAȚĂ. Every Saturday morning the Liga Anti-Roșie marches round in a
// circle in the south-west of the square: placards, a megaphone, a beer crate to stand
// on, and a banner between two poles. The rest of the week only the crate remains, in
// the shop's back yard, waiting.
import * as THREE from 'three';
import { G } from '../game.js';
import { signAt } from './props.js';
import { buildPropGroup } from './propgroup.js';

const PI = Math.PI;

export const PROTEST = {
  c: [-13.8, 10.4], r: 3.1,           // the circle they march round
  from: 10, to: 14,                   // Saturday, ten to two
  leader: { x: -13.8, z: 10.4, faceTo: [-6.5, 3.5], crate: 0.36 },
  bench: { x: -9.4, z: 12.06 },        // where the president reads the paper the other days
  banner: [[-17.75, 7.9], [-17.75, 12.9]],
};
export function isSaturday() { return G.clock?.weekday === 'Sâmbătă'; }
export function protestOn() {
  const h = G.clock?.hours ?? 12;
  // (once the gendarmes have been, it is over for the day)
  return isSaturday() && h >= PROTEST.from && h < PROTEST.to && !G.flags.boilingGathered && G.flags.protestBroken !== G.clock?.day;
}
// The march: n points round the circle, starting at point k, anticlockwise on the map.
export function protestPath(k, n = 10) {
  const out = [];
  for (let i = 0; i < n; i++) {
    const a = ((k + i) / n) * PI * 2;
    out.push([PROTEST.c[0] + Math.cos(a) * PROTEST.r, PROTEST.c[1] + Math.sin(a) * PROTEST.r, 0.05, 'protest']);
  }
  return out;
}

function crate(W) {
  const p = W.p;
  p.box('paint', 0.42, 0.36, 0.32, 0, 0, 0, { color: 0x2a6a3a });
  for (const s of [-1, 1]) p.box('paint', 0.43, 0.06, 0.02, 0, 0.26, s * 0.16, { color: 0x1e4e2a, cast: false });
  for (let i = 0; i < 4; i++) for (let k = 0; k < 3; k++) p.cyl('glass', 0.032, 0.032, 0.05, -0.15 + i * 0.1, 0.36, -0.1 + k * 0.1, { color: 0x3a5a2a, seg: 6, cast: false });
}
function bannerPoles(W) {
  const p = W.p;
  const [[x0, z0], [x1, z1]] = PROTEST.banner;
  const L = Math.hypot(x1 - x0, z1 - z0);
  for (const s of [-1, 1]) p.box('wood', 0.06, 2.5, 0.06, s * L / 2, 0, 0, { color: 0x8a6a40 });
  p.box('cloth', L, 0.86, 0.02, 0, 1.45, -0.01, { color: 0xf2efe6, cast: false });
  signAt(W, 'LIGA ANTI-ROȘIE\nZACUSCA FĂRĂ ROȘII!', 'handRed', L - 0.2, 0.78, 0, 2.27, 0.005, { px: 56, back: false });
  signAt(W, 'LIGA ANTI-ROȘIE\nZACUSCA FĂRĂ ROȘII!', 'handRed', L - 0.2, 0.78, 0, 2.27, -0.025, { px: 56, back: false, ry: PI });
}
function leafletTable(W) {
  const p = W.p;
  p.box('paint', 0.9, 0.04, 0.55, 0, 0.72, 0, { color: 0xe8e4d8 });
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) p.box('metal', 0.03, 0.72, 0.03, sx * 0.4, 0, sz * 0.24, { color: 0x6a6a6a, cast: false });
  for (let i = 0; i < 3; i++) p.box('paint', 0.21, 0.015 + i * 0.008, 0.29, -0.25 + i * 0.25, 0.76, 0, { ry: i * 0.1, color: 0xf2efe6, cast: false });
  p.box('paint', 0.22, 0.2, 0.16, 0.3, 0.76, -0.12, { color: 0xc8302a });
  signAt(W, 'DONAȚII\nPENTRU CAUZĂ', 'white', 0.2, 0.12, 0.3, 0.94, -0.035, { px: 40, back: false });
}

// for the exporter: the Saturday props, each on its own
export const PROTEST_EXPORTS = {
  props: [
    ['beer_crate_soapbox', (W) => crate(W), 'The beer crate the president of the Liga Anti-Roșie stands on'],
    ['protest_banner_liga_anti_rosie', (W) => bannerPoles(W), 'LIGA ANTI-ROȘIE · ZACUSCA FĂRĂ ROȘII! — the banner on two poles'],
    ['leaflet_table', (W) => leafletTable(W), 'Folding table with leaflets and the donations box'],
  ],
};

export function buildProtest(W) {
  const cell = W.cell;
  const y = (x, z) => W.ground(x, z) + 0.06;            // the cobbles of the square
  const g = new THREE.Group();
  g.name = 'protest';
  const place = (o, x, z, rot) => { o.position.set(x, y(x, z), z); o.rotation.y = rot; g.add(o); return o; };
  const crateO = place(buildPropGroup((w) => crate(w)), PROTEST.leader.x, PROTEST.leader.z, 0.3);
  const [[bx0, bz0], [bx1, bz1]] = PROTEST.banner;
  const bannerO = place(buildPropGroup((w) => bannerPoles(w)), (bx0 + bx1) / 2, (bz0 + bz1) / 2, Math.atan2(bx1 - bx0, bz1 - bz0) - PI / 2);
  crateO.rotation.order = bannerO.rotation.order = 'YXZ';
  const crateY = crateO.position.y;
  place(buildPropGroup((w) => leafletTable(w)), -16.4, 14.6, 0.35);
  cell.group.add(g);
  const cols = [
    cell.col.addCircle(bx0, bz0, 0.08, y(bx0, bz0), y(bx0, bz0) + 2.5),
    cell.col.addCircle(bx1, bz1, 0.08, y(bx1, bz1), y(bx1, bz1) + 2.5),
    cell.col.addOBB(-16.4, 14.6, 0.46, 0.3, 0.35, y(-16.4, 14.6), y(-16.4, 14.6) + 0.8),
  ];
  const on = () => isSaturday() && (G.clock?.hours ?? 0) >= PROTEST.from - 0.3 && (G.clock?.hours ?? 0) < PROTEST.to + 0.3 && !G.flags.boilingGathered;
  // after the gendarmes (systems/services.js): the banner on the cobbles, the crate on its side
  const apply = () => {
    const v = on(), down = G.flags.protestBroken === G.clock?.day;
    g.visible = v;
    cols.forEach((c, i) => { c.on = v && !(down && i < 2); });
    bannerO.rotation.x = down ? -PI / 2 + 0.04 : 0;
    crateO.rotation.z = down ? PI / 2 : 0;
    crateO.position.y = crateY + (down ? 0.21 : 0);
  };
  apply();
  let t = 0;
  cell.updaters.push({ update(dt) { t -= dt; if (t <= 0) { t = 1; apply(); } } });
  W.protestProps = g;
}
