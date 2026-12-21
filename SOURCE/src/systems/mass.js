// SUNDAY. From nine to twelve the whole valley is at the Liturgy in the church of Borcanu
// de Jos, and Părintele Haralambie Hornescu serves it. The bell rings at a quarter to nine;
// the villagers come in through the door one after another and take their places (men on
// the right, women on the left, the oldest in the stalls by the walls, the children at the
// front, the Mayor in the front row because he is the Mayor); the singers of Bank-Cor sing
// the responses from the right kliros. At twelve they go out again, the back rows first,
// and stand about in the square for a while before going home.
// The people of Borcanu de Sus come down for it on the eight o'clock Rodac Trac (see
// SUS_RIDERS in sunday.js); whoever drives Taxi Caxi that day waits at the stand outside.
import { G } from '../game.js';

export const MASS = { day: 'Duminică', from: 9, to: 12, come: 8.5, out: 12, yard: 12.9 };
export const isSunday = () => G.clock?.weekday === MASS.day;
export function massOn(h = G.clock?.hours ?? 0) { return isSunday() && h >= MASS.from && h < MASS.to; }

const PI = Math.PI;
// ---------------------------------------------------------------- the church (its own room)
// door at the south end (+z), the iconostasis across the north end at z = -6.5
export const CH = {
  door: { x: 0, z: 7.25 },           // just inside the door
  strip: -5.1,                       // the free strip in front of the first row
  priest: { x: 0, z: -5.75 },
};
// outside: the steps of the church (exterior coordinates), and the square in front
export const CH_OUT = { door: { x: 13, z: -22.55 }, faceOut: 0 };

const ROWS = [-4.35, -3.55, -2.75, -1.95, -1.15, -0.35, 0.45, 1.25, 2.05, 2.85, 3.65, 4.45];
const COLS = [0.8, 1.55, 2.3, 3.0];
const SEAT_Z = [-4, -1, 2, 5];
// the stalls (stasidii) along the walls: [x, z, facing]; the sitters' feet reach to |x| = 3.4
export const STALLS = [];
for (const s of [-1, 1]) for (const z of SEAT_Z) STALLS.push({ x: s * 3.86, z, yaw: -s * PI / 2, side: s });
// the stalls, for the old: the women's side on the left, the men's on the right
const SIT = { maria: [-1, -4], veta: [-1, -1], ileana: [-1, 2], lenuta: [-1, 5], pantelimon: [1, -4], ilarion: [1, -1], iancu: [1, 2], pavel: [1, 5] };

// places in the nave: each side front to back, outer to inner (the order they fill in)
function makeSpots() {
  const sides = { 1: [], [-1]: [] };
  for (const s of [1, -1]) {
    ROWS.forEach((z, row) => {
      for (const c of [...COLS].reverse()) {
        const x = s * c;
        if (c === 3.0 && SEAT_Z.some((sz) => Math.abs(sz - z) < 0.5)) continue;   // the stalls
        if (Math.hypot(x + 1.6, z + 4.2) < 0.96) continue;                       // the candle stand at the front
        sides[s].push({ x, z, row, side: s, key: `${s}:${row}:${c}` });
      }
    });
  }
  return sides;
}
const SPOTS = makeSpots();
// the first row is kept for these, who come in by the strip at the front
const FRONT = { ionut: [1, 0.8], gigel: [1, 1.55], primar: [1, 2.3], maricica: [-1, 0.8] };
// the kliros, the abbot, the cantors
const FIXED = {
  borcan: { x: 1.1, z: -5.72, yaw: PI, pose: 'pray' },
  dorel: { x: 2.15, z: -5.88, faceTo: [0.4, -6.4], pose: 'choir' },
  remus: { x: 2.85, z: -5.88, faceTo: [0.4, -6.4], pose: 'choir' },
  mihai: { x: 3.55, z: -5.88, faceTo: [0.4, -6.4], pose: 'choir' },
  chiril: { x: -2.5, z: -5.88, faceTo: [-0.4, -6.4], pose: 'pray' },
  pafnutie: { x: -3.15, z: -5.88, faceTo: [-0.4, -6.4], pose: 'pray' },
};
const frontReserved = new Set(Object.entries(FRONT).map(([, [s, c]]) => `${s}:0:${c}`));

// ---------------------------------------------------------------- today's places
const R = { day: -1, claims: new Map(), used: new Set(), exits: null, yard: new Map(), yardUsed: new Set() };
function today() {
  const d = G.clock?.day ?? 0;
  if (R.day !== d) { R.day = d; R.claims.clear(); R.used.clear(); R.exits = null; R.yard.clear(); R.yardUsed.clear(); }
  return R;
}
const hashOf = (id) => { let h = 7; for (const ch of id) h = (h * 31 + ch.charCodeAt(0)) >>> 0; return h; };
const isWoman = (def) => def.look?.sex === 'f';

// Where does this villager stand (or sit) today? Claimed once, kept until tomorrow.
export function claim(npc, direct = false) {
  const r = today();
  const old = r.claims.get(npc.id);
  if (old) return old;
  const h = G.clock?.hours ?? 9;
  // (placed straight into his place, nobody walks anywhere: any place will do)
  const early = h < 8.93 || direct;
  let c = null;
  const fx = FIXED[npc.id];
  if (fx) c = { ...fx, kind: 'fixed' };
  else if (SIT[npc.id] && early && (direct || !rowsTaken(SIT[npc.id][1])) && ![...r.claims.values()].some((q) => q.kind === 'stall' && q.z === SIT[npc.id][1] && q.side === SIT[npc.id][0])) {
    const [s, z] = SIT[npc.id];
    const st = STALLS.find((q) => q.side === s && q.z === z);
    c = { x: st.x, z: st.z, yaw: st.yaw, pose: 'sit', kind: 'stall', side: s };
  } else if (FRONT[npc.id]) {
    const [s, col] = FRONT[npc.id];
    c = { x: s * col, z: ROWS[0], yaw: PI, kind: 'front', side: s, row: 0, key: `${s}:0:${col}` };
  }
  if (!c) {
    // the next free place on his side (or, when it is full, on the other), front to back
    const want = isWoman(npc.def) ? -1 : 1;
    for (const s of [want, -want]) {
      const q = SPOTS[s].find((p) => !r.used.has(p.key) && !frontReserved.has(p.key) && p.row >= (s === want ? 0 : 6));
      if (q) { c = { x: q.x, z: q.z, yaw: PI, kind: 'nave', side: s, row: q.row, key: q.key }; break; }
    }
  }
  if (!c) c = { x: (hashOf(npc.id) % 2 ? 1 : -1) * (0.9 + (hashOf(npc.id) % 5) * 0.4), z: 5.6, yaw: PI, kind: 'back' };
  if (c.key) r.used.add(c.key);
  c.pose = c.pose || (npc.def.massPose?.() ?? 'mass');
  c.at = h;
  r.claims.set(npc.id, c);
  return c;
}
// has anybody taken a place in the rows next to the way to this stall already?
function rowsTaken(z) {
  for (const c of R.claims.values()) if (c.kind === 'nave' && Math.abs(c.z - z) < 1.3) return true;
  return false;
}
export const claimed = (id) => today().claims.get(id) || null;

// The way in: from the door up the aisle, then behind the row, then forward into the place
// (the rows fill from the front, so the row behind is still empty). The first row and the
// kliros are reached along the strip at the front; the back stalls along the back.
export function wayIn(c) {
  const out = [];
  const g = (x, z) => ({ x, z, wait: 0.05, ghost: true });
  if (c.kind === 'fixed' || c.kind === 'front' || (c.kind === 'stall' && c.z < 0)) {
    out.push(g(0, CH.strip + 0.15), g(Math.sign(c.x) * Math.min(Math.abs(c.x), 3.3), CH.strip));
    if (c.kind === 'stall') out.push(g(Math.sign(c.x) * 3.35, c.z));
  } else if (c.kind === 'stall') {
    out.push(g(0, 6.2), g(Math.sign(c.x) * 3.3, 5.7), g(Math.sign(c.x) * 3.4, c.z));
  } else if (c.kind === 'nave') {
    out.push(g(0, c.z + 0.62), g(c.x, c.z + 0.62));
  } else {
    out.push(g(c.x * 0.5, 6.4));
  }
  out.push({ x: c.x, z: c.z, wait: 1e9, pose: c.pose, yaw: faceOf(c), ghost: true, snap: true });
  return out;
}
export const faceOf = (c) => c.yaw ?? (c.faceTo ? Math.atan2(c.faceTo[0] - c.x, c.faceTo[1] - c.z) : PI);
// The way out: the reverse, to the door, and out.
export function wayOut(c) {
  const D = CH.door, out = [];
  if (c.kind === 'fixed') out.push([c.x, CH.strip], [0, CH.strip + 0.1]);
  else if (c.kind === 'stall' && c.z < 0) out.push([Math.sign(c.x) * 3.3, c.z + 0.6], [0, c.z + 0.6]);
  else if (c.kind === 'stall') out.push([Math.sign(c.x) * 3.3, 5.7], [0, 6.2]);
  else if (c.kind === 'nave' || c.kind === 'front') out.push([c.x, c.z + 0.62], [0, c.z + 0.62]);
  out.push([D.x, D.z]);
  return out.map((p) => ({ x: p[0], z: p[1], wait: 0.05, pose: 'stand', ghost: true })).concat([{ x: D.x, z: D.z + 0.45, wait: 0, pose: 'stand', vanish: true, ghost: true }]);
}

// When does this villager go out? The back rows first; the stalls at the back with them;
// the kliros, the abbot and the front stalls last.
export function exitAt(id) {
  const h = G.clock?.hours ?? 0;
  if (h < MASS.out - 0.05) return MASS.out;
  return exits().get(id) ?? MASS.out;
}
// the Părinte goes out after the last of them
export function priestOut() {
  const h = G.clock?.hours ?? 0;
  if (h < MASS.out - 0.05) return MASS.out + 0.5;
  let last = MASS.out;
  for (const t of exits().values()) last = Math.max(last, t);
  return last + 0.035;
}
export function priestOutDone(set = false) {
  const r = today();
  if (set) r.yard.set('haralambie:out', true);
  return !!r.yard.get('haralambie:out');
}
function exits() {
  const r = today();
  if (!r.exits) {
    const list = [...r.claims.entries()].map(([nid, c]) => {
      let k;
      if (c.kind === 'back') k = 100;
      else if (c.kind === 'stall') k = c.z > 0 ? 99 : 1;
      else if (c.kind === 'fixed') k = 0;
      else k = 10 + c.row + (Math.abs(c.x) < 1 ? 0.5 : 0) - Math.abs(c.x) * 0.01;
      return [nid, k];
    }).sort((a, b) => b[1] - a[1]);
    r.exits = new Map(list.map(([nid], i) => [nid, MASS.out + 0.004 + i * 0.0068]));
  }
  return r.exits;
}

// ---------------------------------------------------------------- after: the square
// Some stand about in front of the church (in twos and threes, on the square, out of the
// way of the bus and the taxi), the rest go straight off down the square.
const YARD = [
  [11.0, -18.6, -0.6], [11.9, -17.8, -2.4], [12.8, -18.7, 2.2],
  [14.6, -16.4, 0.5], [15.4, -15.2, -2.7], [16.3, -16.3, 2.0],
  [11.2, -14.6, 0.9], [12.2, -13.6, -2.5], [12.9, -14.9, 2.6],
  [17.6, -12.4, 0.2], [18.0, -11.0, -2.9], [16.6, -11.6, 1.6],
  [13.8, -11.2, 0.4], [14.7, -10.2, -2.6], [12.9, -10.3, 1.9],
  [10.6, -11.0, -1.2], [10.4, -9.6, -2.2],
];
const AWAY = [[10.6, -6.0], [16.8, -4.0], [12.0, 6.0], [17.5, 8.5], [19.5, -14.5], [9.6, 2.5]];
export function yardSpot(npc) {
  const r = today();
  let y = r.yard.get(npc.id);
  if (y) return y;
  const hsh = hashOf(npc.id);
  const free = YARD.findIndex((_, i) => !r.yardUsed.has(i));
  if (free >= 0 && hsh % 3 !== 0) {
    r.yardUsed.add(free);
    const [x, z, yaw] = YARD[free];
    y = { x, z, yaw, stay: true, until: MASS.out + 0.35 + (hsh % 7) * 0.07 };
  } else {
    const [x, z] = AWAY[hsh % AWAY.length];
    y = { x, z, yaw: 0, stay: false, until: MASS.out + 0.45 };
  }
  r.yard.set(npc.id, y);
  return y;
}

// ---------------------------------------------------------------- the slots
// The three Sunday slots of an ordinary villager: in the church, going out, in the square.
// (`when` decides when he comes in; riders of the bus come in when the bus has brought them.)
export function massSlots(def, { come, may = () => true } = {}) {
  const id = def.id;
  const t0 = come ?? MASS.come;
  const off = (hashOf(id) % 97) / 97 * 5;
  const inChurch = {
    mass: true, quiet: def.kind !== 'baba', cell: 'church', x: CH.door.x, z: CH.door.z, face: 'N', pose: 'stand', popR: 0, off, prop: 'none',
    barks: def.massBarks || ['(whispers) Look who came. And in those shoes.', '(whispers) Doamne-ajută.', '(She crosses herself three times, at you.)', '(whispers) The Mayor is in the front row again. Where else.'],
    cond: () => isSunday() && may() && (G.clock.hours >= (typeof t0 === 'function' ? t0() : t0)) && G.clock.hours < exitAt(id),
    onApply: (npc, force) => {
      const here = G.cells.current === npc.cell && !force;
      const c = claim(npc, !here);
      if (!here) {
        // nobody to see him come in: he is simply in his place
        npc.place('church', c.x, c.z, faceOf(c), c.pose);
        npc.path = [{ x: c.x, z: c.z, wait: 1e9, pose: c.pose, yaw: faceOf(c) }];
      } else npc.path = wayIn(c);
      npc.pathIdx = 0; npc.waitT = 0;
    },
  };
  const isOut = () => !!today().yard.get(id + ':out');
  const setOut = () => today().yard.set(id + ':out', true);
  const goOut = {
    massOut: true, quiet: true, cell: 'church', x: CH.door.x, z: CH.door.z, pose: 'stand', fromHere: true, prop: 'none',
    cond: () => isSunday() && !!claimed(id) && !isOut() && G.clock.hours >= exitAt(id) && G.clock.hours < MASS.yard,
    onApply: (npc) => {
      const c = claimed(id);
      if (G.cells.current !== npc.cell || npc.cell?.id !== 'church') { setOut(); npc.goOut(); return; }
      npc.path = wayOut(c);
      npc.path[npc.path.length - 1].onVanish = setOut;
      npc.pathIdx = 0; npc.waitT = 0;
    },
  };
  const yard = {
    massYard: true, quiet: true, cell: 'exterior', x: CH_OUT.door.x, z: CH_OUT.door.z, face: 'S', pose: 'stand', popR: 0, prop: 'none',
    cond: () => isSunday() && isOut() && G.clock.hours < yardSpot({ id }).until,
    onApply: (npc, force) => {
      const y = yardSpot(npc);
      const P = G.player;
      const near = G.cells.current === npc.cell && Math.hypot(P.pos.x - CH_OUT.door.x, P.pos.z - CH_OUT.door.z) < 90;
      if (!near || force) {
        // nobody watching the door: those who stay are in the square, the others are gone
        if (!y.stay) { npc.goOut(); return; }
        npc.place('exterior', y.x, y.z, y.yaw, 'stand');
        npc.path = [{ x: y.x, z: y.z, wait: 1e9, pose: 'stand', yaw: y.yaw }];
      } else {
        npc.path = [{ x: CH_OUT.door.x, z: CH_OUT.door.z + 1.4, wait: 0.05 }, { x: y.x, z: y.z, wait: y.stay ? 1e9 : 999, pose: 'stand', yaw: y.yaw }];
        // those who go straight off: home as soon as they are far enough from you
        if (!y.stay) npc._leaving = true;
      }
      npc.pathIdx = 0; npc.waitT = 0;
    },
  };
  return [inChurch, goOut, yard];
}

// ---------------------------------------------------------------- Părintele Haralambie
// At the royal doors, facing the altar; turned to the people, blessing; down the nave with
// the censer, both sides, and back up again.
export function priestService() {
  const P = CH.priest;
  const pts = [
    [P.x, P.z, 32, 'pray', PI], [P.x, P.z + 0.15, 7, 'bless', 0],
  ];
  for (const z of [-3.2, 0.0, 3.1]) pts.push([0, z, 3.2, 'cense', -PI / 2], [0, z + 0.01, 3.2, 'cense', PI / 2]);
  pts.push([0, 5.55, 4.5, 'cense', 0], [0, 3.0, 0.05], [0, 0.0, 0.05], [0, -3.2, 0.05], [P.x, P.z, 26, 'pray', PI], [P.x, P.z + 0.15, 6, 'bless', 0]);
  return pts.map(([x, z, wait, pose, yaw]) => ({ x, z, wait, pose, yaw, ghost: true }));
}

// ---------------------------------------------------------------- the service, heard
// While you are in the church during the Liturgy: the Părinte's exclamations, and the
// responses of the kliros (Bank-Cor sing them, in three voices; the brothers hum along).
// The fixed words of the service and what the kliros sings stay in Romanian; the petitions
// and the sermon the Părinte says so that the visitor understands them.
const LITANY = [
  ['p', 'Binecuvântată este Împărăția Tatălui și a Fiului și a Sfântului Duh, acum și pururea și în vecii vecilor.'],
  ['c', 'Amin.'],
  ['p', 'Cu pace, Domnului să ne rugăm.'],
  ['c', 'Doamne miluiește.'],
  ['p', 'For the peace from above and for the salvation of our souls, Domnului să ne rugăm.'],
  ['c', 'Doamne miluiește.'],
  ['p', 'For this village, for Borcanu de Sus, and for those who travel by Rodac Trac, Domnului să ne rugăm.'],
  ['c', 'Doamne miluiește.'],
  ['p', 'For Taxi Caxi and its two drivers, Mache and Gelu, and for its clutch, Domnului să ne rugăm.'],
  ['c', 'Doamne miluiește.'],
  ['p', 'For the fruits of the earth: peppers, eggplant, onion, oil and salt, Domnului să ne rugăm.'],
  ['c', 'Doamne miluiește.'],
  ['p', 'Pace tuturor!'],
  ['c', 'Și duhului tău.'],
  ['c', 'Sfinte Dumnezeule, Sfinte tare, Sfinte fără de moarte, miluiește-ne pe noi.'],
  ['p', 'Înțelepciune! Drepți!'],
  ['p', 'Brothers and sisters. Zacuscă is like the soul: it is made slowly, over a low fire, and nothing goes into it that should not.'],
  ['p', 'He who has ears to hear, let him hear. He who has borrowed jars, let him give them back.'],
  ['p', 'And stop honking at the geese. The geese too are creatures of the Lord. Mache, I am looking at you.'],
  ['c', 'Amin.'],
  ['p', 'Să luăm aminte!'],
  ['c', 'Doamne miluiește. Doamne miluiește. Doamne miluiește.'],
];
const D = { i: 0, t: 6, inT: 0, bell: -1, bellT: 0 };
export function updateMass(dt) {
  if (!G.clock) return;
  const h = G.clock.hours;
  const sun = isSunday();
  bells(dt, sun, h);
  const cell = G.cells.current;
  const inChurch = cell?.id === 'church';
  if (!sun || !inChurch || !(h >= MASS.from && h < MASS.to) || G.mode !== 'play') return;
  const pr = G.npcById?.('haralambie');
  if (!pr || pr.cell !== cell || pr.hidden) return;
  D.inT += dt;
  if (D.inT > 40) G.achieve?.('liturgy');
  D.t -= dt;
  if (D.t > 0) return;
  const [who, text] = LITANY[D.i % LITANY.length];
  D.i++;
  if (who === 'p') {
    pr.say(text, { force: true, dur: Math.min(7, 2 + text.length * 0.05) });
    D.t = 3.2 + text.length * 0.045;
  } else {
    const singers = ['dorel', 'remus', 'mihai'].map((k) => G.npcById?.(k)).filter((n) => n && n.cell === cell && !n.hidden && n.slot?.mass);
    G.ui?.subtitle(singers.length ? 'Strana · Bank-Cor' : 'The faithful', text, Math.min(6, 2 + text.length * 0.05));
    if (singers.length) G.choir?.line(text, { vol: 0.8 });
    else G.audio?.mumble(0.8, text, null, 'man');
    D.t = 4.2 + text.length * 0.05;
  }
}

// The bell: a quarter of an hour of it before nine, and a little at twelve.
function bells(dt, sun, h) {
  if (!sun) return;
  const ring = (h >= 8.62 && h < 8.86) || (h >= 12.0 && h < 12.06);
  if (!ring) return;
  D.bellT -= dt;
  if (D.bellT > 0) return;
  D.bellT = 2.6;
  const A = G.audio, B = G.world?.churchBell;
  if (!A?.ready || !B) return;
  const cell = G.cells.current;
  let vol = 0;
  if (cell?.exterior) { const d = Math.hypot(G.camera.position.x - B.x, G.camera.position.z - B.z); vol = Math.max(0, 1 - d / 320) ** 1.4; }
  else if (cell?.id === 'church') vol = 0.45;
  if (vol > 0.02) A.play('bell', Math.min(0.999, vol));
}
