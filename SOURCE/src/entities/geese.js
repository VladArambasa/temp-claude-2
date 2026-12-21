// The geese of Borcanu de Jos. Half the households keep a flock of about five.
// In the morning they leave the yard and walk down to the river in a line, the
// gander first; they spend the day on the bank and in the water, and at dusk they
// walk home by themselves and sleep in the yard. A goose that sees you mostly just
// looks at you. About one time in seven (15%), one of them comes for you.
//
// Each flock's road to the river is found once, at start-up, on a half-metre grid
// of the village (walls, fences, posts and trees rasterised from the collision
// world; verges and dirt roads preferred to asphalt). Where a flock is follows
// from the clock, so it is right after sleeping or loading too. All the geese are
// drawn with a handful of instanced meshes, one per body part.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';
import { TYPES } from './enemies.js';
import { LOTS, lotToWorld } from '../world/village.js';
import { ROADS, WORLD, SQUARE, distToSegment } from '../world/layout.js';
import { addContainer, commitCrime } from '../systems/interaction.js';
import { RNG } from '../engine/rng.js';
import { crowd } from './crowd.js';

export const ATTACK_CHANCE = 0.15;         // a flock that sees you sends one goose after you, one time in seven
const SIGHT = 10, SIGHT_ASLEEP = 3.5;      // metres (less if you crouch)
const FORGET = 12;                         // seconds out of sight before a flock forgets you
const WALK = 1.0;                          // m/s, in a line
const SPACING = 0.9;                       // between geese in the line
const RUN = 4.4;                           // m/s, after you (you walk at 4.4 and sprint at 7.4)
const VIEW = 95;                           // drawn within this many metres of the camera
const NEAR = 150;                          // simulated properly within this many metres
const HOME_BY = 19.6;                      // when the gander gets home, give or take a quarter of an hour

// [lot, geese, owner, whose]: 9 of the 17 lived-in houses of Borcanu de Jos
const HOMES = [
  ['floarea', 5, 'floarea', 'Doamna Floarea\'s'],
  ['maria', 4, 'maria', 'Baba Maria\'s'],
  ['ileana', 6, 'ileana', 'Baba Ileana\'s'],
  ['veta', 5, 'veta', 'Baba Veta\'s'],
  ['tache', 6, 'tache', 'Nea Tache\'s'],
  ['ionel', 5, 'ionel', 'Ionel\'s'],
  ['westS1', 4, 'dobre', 'the Dobres\''],
  ['westN2', 5, 'sevastita', 'Tanti Sevastița\'s'],
  ['eastN2', 5, 'fanel', 'Nea Fănel\'s'],
];
// grazing places along the north bank of the river, clear of the bridge
const BANK_X = [-60, -53, -46, -39, -32, -25, -18, -11, 12, 19, 26, 33, 40, 47, 54, 61];

const LINES_SEEN = ['Sss!', 'HONK.', 'Ga-ga-ga.', 'Hsss…'];

// ---------------------------------------------------------------- the grid
class PathGrid {
  constructor(col, x0, z0, x1, z1, cs = 0.5) {
    this.col = col; this.x0 = x0; this.z0 = z0; this.cs = cs;
    this.nx = Math.ceil((x1 - x0) / cs); this.nz = Math.ceil((z1 - z0) / cs);
    const N = this.nx * this.nz;
    this.ground = new Float32Array(N);
    this.block = new Uint8Array(N);
    this.cost = new Float32Array(N);
    for (let j = 0, k = 0; j < this.nz; j++) for (let i = 0; i < this.nx; i++, k++) this.ground[k] = col.baseGround(x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs);
    this.rasterise();
    this.costs();
  }

  cellOf(x, z) { return [Math.floor((x - this.x0) / this.cs), Math.floor((z - this.z0) / this.cs)]; }
  inside(i, j) { return i >= 0 && j >= 0 && i < this.nx && j < this.nz; }
  center(k) { const i = k % this.nx, j = (k - i) / this.nx; return [this.x0 + (i + 0.5) * this.cs, this.z0 + (j + 0.5) * this.cs]; }
  blockedAt(x, z) { const [i, j] = this.cellOf(x, z); return !this.inside(i, j) || !!this.block[j * this.nx + i]; }
  costAt(x, z) { const [i, j] = this.cellOf(x, z); return this.inside(i, j) ? this.cost[j * this.nx + i] : 1e9; }

  // everything a goose bumps into: whatever stands between 30 and 60 cm above the ground
  rasterise() {
    const { col, cs, nx, nz, x0, z0 } = this;
    const R = 0.22, x1 = x0 + nx * cs, z1 = z0 + nz * cs;
    const seen = new Set();
    for (const arr of col.grid.values()) {
      for (const s of arr) {
        if (seen.has(s)) continue;
        seen.add(s);
        if (!s.on || s.x1 < x0 || s.z1 < z0 || s.x0 > x1 || s.z0 > z1) continue;
        const i0 = Math.max(0, Math.floor((s.x0 - R - x0) / cs)), i1 = Math.min(nx - 1, Math.floor((s.x1 + R - x0) / cs));
        const j0 = Math.max(0, Math.floor((s.z0 - R - z0) / cs)), j1 = Math.min(nz - 1, Math.floor((s.z1 + R - z0) / cs));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            const k = j * nx + i;
            if (this.block[k]) continue;
            const g = this.ground[k];
            if (s.y1 <= g + 0.3 || s.y0 >= g + 0.6) continue;
            if (col.overlaps(s, x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs, R)) this.block[k] = 1;
          }
        }
      }
    }
    // ground too steep to waddle up
    for (let j = 1; j < nz - 1; j++) {
      for (let i = 1; i < nx - 1; i++) {
        const k = j * nx + i, g = this.ground[k];
        if (Math.abs(this.ground[k + 1] - g) > 0.42 || Math.abs(this.ground[k - 1] - g) > 0.42 || Math.abs(this.ground[k + nx] - g) > 0.42 || Math.abs(this.ground[k - nx] - g) > 0.42) this.block[k] = 2;
      }
    }
  }

  // What a step costs: verges and dirt roads are pleasant, asphalt and the
  // square are for crossing, water is for swimming, and nobody likes to brush
  // against a fence.
  costs() {
    const { nx, nz, cs, x0, z0 } = this;
    const road = new Uint8Array(nx * nz);               // 1 dirt, 2 asphalt
    for (const r of ROADS) {
      const val = r.type === 'asphalt' ? 2 : 1, h = r.w / 2;
      for (let n = 0; n < r.pts.length - 1; n++) {
        const [ax, az] = r.pts[n], [bx, bz] = r.pts[n + 1];
        const i0 = Math.max(0, Math.floor((Math.min(ax, bx) - h - x0) / cs)), i1 = Math.min(nx - 1, Math.floor((Math.max(ax, bx) + h - x0) / cs));
        const j0 = Math.max(0, Math.floor((Math.min(az, bz) - h - z0) / cs)), j1 = Math.min(nz - 1, Math.floor((Math.max(az, bz) + h - z0) / cs));
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            if (distToSegment(x0 + (i + 0.5) * cs, z0 + (j + 0.5) * cs, ax, az, bx, bz) < h) road[j * nx + i] = Math.max(road[j * nx + i], val);
          }
        }
      }
    }
    this.road = road;
    const W = WORLD.waterLevel;
    for (let j = 0, k = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++, k++) {
        if (this.block[k]) { this.cost[k] = 1e9; continue; }
        const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs;
        let c = road[k] === 2 ? 4 : road[k] === 1 ? 0.85 : 1;
        if (Math.abs(x - SQUARE.x) < SQUARE.half && Math.abs(z - SQUARE.z) < SQUARE.half) c = Math.max(c, 1.6);
        if (this.ground[k] < W - 0.05) c += 6;
        let near = false;
        for (let dj = -1; dj <= 1 && !near; dj++) {
          for (let di = -1; di <= 1; di++) {
            const ii = i + di, jj = j + dj;
            if (this.inside(ii, jj) && this.block[jj * nx + ii]) { near = true; break; }
          }
        }
        if (near) c += 1.2;
        this.cost[k] = c;
      }
    }
  }

  // villagers who stand somewhere for hours (at a gate, on a bench, at a stall):
  // the roads of the geese go round them
  standing(npcs, cell) {
    const { nx, cs, x0, z0 } = this;
    for (const n of npcs || []) {
      for (const s of n.schedule) {
        if (s.cell !== cell.id || s.hidden || s.path) continue;
        const R = (n.radius ?? 0.32) + 0.3;
        const i0 = Math.floor((s.x - R - x0) / cs), i1 = Math.floor((s.x + R - x0) / cs);
        const j0 = Math.floor((s.z - R - z0) / cs), j1 = Math.floor((s.z + R - z0) / cs);
        for (let j = j0; j <= j1; j++) {
          for (let i = i0; i <= i1; i++) {
            if (!this.inside(i, j)) continue;
            const x = x0 + (i + 0.5) * cs, z = z0 + (j + 0.5) * cs;
            if ((x - s.x) ** 2 + (z - s.z) ** 2 < R * R) { const k = j * nx + i; if (!this.block[k]) { this.block[k] = 3; this.cost[k] = 1e9; } }
          }
        }
      }
    }
  }

  nearestFree(i, j, maxR = 12) {
    for (let r = 0; r < maxR; r++) {
      for (let dj = -r; dj <= r; dj++) {
        for (let di = -r; di <= r; di++) {
          if (Math.max(Math.abs(di), Math.abs(dj)) !== r) continue;
          const ii = i + di, jj = j + dj;
          if (this.inside(ii, jj) && !this.block[jj * this.nx + ii]) return [ii, jj];
        }
      }
    }
    return null;
  }

  // A*, eight neighbours, no cutting corners past walls. Returns cell indices or null.
  path(sx, sz, tx, tz, maxExpand = 400000) {
    const { nx, nz, cs } = this;
    let s = this.cellOf(sx, sz), t = this.cellOf(tx, tz);
    if (!this.inside(s[0], s[1]) || !this.inside(t[0], t[1])) return null;
    s = this.nearestFree(s[0], s[1]); t = this.nearestFree(t[0], t[1]);
    if (!s || !t) return null;
    const [si, sj] = s, [ti, tj] = t;
    const N = nx * nz;
    const g = this._g || (this._g = new Float32Array(N));
    const par = this._p || (this._p = new Int32Array(N));
    const closed = this._c || (this._c = new Uint8Array(N));
    g.fill(Infinity); closed.fill(0);
    const start = sj * nx + si, goal = tj * nx + ti;
    const SQ2 = Math.SQRT2, HW = cs * 0.85 * 1.15;     // slightly greedy: a little longer, a lot faster
    const hfun = (i, j) => { const dx = Math.abs(i - ti), dz = Math.abs(j - tj); return (Math.max(dx, dz) + (SQ2 - 1) * Math.min(dx, dz)) * HW; };
    const heap = new Heap();
    g[start] = 0; par[start] = -1;
    heap.push(start, hfun(si, sj));
    const DI = [1, -1, 0, 0, 1, 1, -1, -1], DJ = [0, 0, 1, -1, 1, -1, 1, -1];
    let found = false, n = 0;
    while (heap.size) {
      const cur = heap.pop();
      if (cur === goal) { found = true; break; }
      if (closed[cur]) continue;
      closed[cur] = 1;
      if (++n > maxExpand) break;
      const ci = cur % nx, cj = (cur - ci) / nx;
      for (let d = 0; d < 8; d++) {
        const ni = ci + DI[d], nj = cj + DJ[d];
        if (ni < 0 || nj < 0 || ni >= nx || nj >= nz) continue;
        const nk = nj * nx + ni;
        if (this.block[nk] || closed[nk]) continue;
        if (d >= 4 && (this.block[cj * nx + ni] || this.block[nj * nx + ci])) continue;
        const ng = g[cur] + (d >= 4 ? SQ2 : 1) * cs * (this.cost[cur] + this.cost[nk]) * 0.5;
        if (ng < g[nk]) { g[nk] = ng; par[nk] = cur; heap.push(nk, ng + hfun(ni, nj)); }
      }
    }
    this.lastExpanded = n;
    if (!found) return null;
    const cells = [];
    for (let k = goal; k !== -1; k = par[k]) cells.push(k);
    cells.reverse();
    return cells;
  }

  // the cost of walking straight from p to q (Infinity through a wall)
  lineCost(p, q) {
    const d = Math.hypot(q[0] - p[0], q[1] - p[1]);
    const n = Math.max(1, Math.ceil(d / (this.cs * 0.4)));
    let c = 0;
    for (let s = 0; s <= n; s++) {
      const [i, j] = this.cellOf(p[0] + (q[0] - p[0]) * s / n, p[1] + (q[1] - p[1]) * s / n);
      if (!this.inside(i, j)) return Infinity;
      const k = j * this.nx + i;
      if (this.block[k]) return Infinity;
      c += this.cost[k];
    }
    return c / (n + 1) * d;
  }

  // cell path → a smooth polyline, resampled every half metre
  polyline(cells) {
    const pts = cells.map((k) => this.center(k));
    const cum = [0];
    for (let i = 1; i < pts.length; i++) {
      const a = cells[i - 1], b = cells[i];
      cum.push(cum[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]) * (this.cost[a] + this.cost[b]) * 0.5);
    }
    // pull the string where that does not make the walk worse
    const out = [pts[0]];
    let a = 0;
    while (a < pts.length - 1) {
      let best = a + 1;
      for (let b = Math.min(pts.length - 1, a + 60); b > a + 1; b--) {
        if (this.lineCost(pts[a], pts[b]) <= (cum[b] - cum[a]) * 1.03 + 0.15) { best = b; break; }
      }
      out.push(pts[best]);
      a = best;
    }
    // round the corners (twice), but never into a wall
    let line = out;
    for (let it = 0; it < 2; it++) {
      if (line.length < 3) break;
      const nl = [line[0]];
      for (let i = 0; i < line.length - 1; i++) {
        const p = line[i], q = line[i + 1];
        const A = [p[0] * 0.75 + q[0] * 0.25, p[1] * 0.75 + q[1] * 0.25], B = [p[0] * 0.25 + q[0] * 0.75, p[1] * 0.25 + q[1] * 0.75];
        if (i > 0) nl.push(this.blockedAt(A[0], A[1]) ? p : A);
        if (i < line.length - 2) nl.push(this.blockedAt(B[0], B[1]) ? q : B);
      }
      nl.push(line[line.length - 1]);
      // keep the rounding only where the corner cut stays clear
      let ok = true;
      for (let i = 0; i < nl.length - 1 && ok; i++) if (this.lineCost(nl[i], nl[i + 1]) === Infinity) ok = false;
      if (ok) line = nl;
    }
    // resample
    const xs = [line[0][0]], zs = [line[0][1]], ss = [0];
    let s = 0;
    for (let i = 1; i < line.length; i++) {
      const [px, pz] = line[i - 1], [qx, qz] = line[i];
      const l = Math.hypot(qx - px, qz - pz);
      if (l < 1e-4) continue;
      const n = Math.max(1, Math.round(l / 0.5));
      for (let k = 1; k <= n; k++) { xs.push(px + (qx - px) * k / n); zs.push(pz + (qz - pz) * k / n); s += l / n; ss.push(s); }
    }
    if (xs.length < 2) { xs.push(xs[0] + 0.01); zs.push(zs[0]); ss.push(0.01); s = 0.01; }
    return { x: Float32Array.from(xs), z: Float32Array.from(zs), s: Float32Array.from(ss), L: s };
  }
}

class Heap {
  constructor() { this.k = []; this.p = []; }
  get size() { return this.k.length; }
  push(key, pri) {
    const k = this.k, p = this.p;
    let i = k.length;
    k.push(key); p.push(pri);
    while (i > 0) {
      const up = (i - 1) >> 1;
      if (p[up] <= pri) break;
      k[i] = k[up]; p[i] = p[up];
      i = up;
    }
    k[i] = key; p[i] = pri;
  }
  pop() {
    const k = this.k, p = this.p;
    const top = k[0];
    const lk = k.pop(), lp = p.pop();
    if (k.length) {
      let i = 0;
      const n = k.length;
      for (;;) {
        let c = 2 * i + 1;
        if (c >= n) break;
        if (c + 1 < n && p[c + 1] < p[c]) c++;
        if (p[c] >= lp) break;
        k[i] = k[c]; p[i] = p[c];
        i = c;
      }
      k[i] = lk; p[i] = lp;
    }
    return top;
  }
}

function sampleRoute(R, s, out) {
  const n = R.s.length;
  if (s <= 0) { out.x = R.x[0]; out.z = R.z[0]; out.dx = R.x[1] - R.x[0]; out.dz = R.z[1] - R.z[0]; return out; }
  if (s >= R.L) { out.x = R.x[n - 1]; out.z = R.z[n - 1]; out.dx = R.x[n - 1] - R.x[n - 2]; out.dz = R.z[n - 1] - R.z[n - 2]; return out; }
  let lo = 0, hi = n - 1;
  while (hi - lo > 1) { const mid = (lo + hi) >> 1; if (R.s[mid] <= s) lo = mid; else hi = mid; }
  const t = (s - R.s[lo]) / (R.s[hi] - R.s[lo] || 1);
  out.x = R.x[lo] + (R.x[hi] - R.x[lo]) * t; out.z = R.z[lo] + (R.z[hi] - R.z[lo]) * t;
  out.dx = R.x[hi] - R.x[lo]; out.dz = R.z[hi] - R.z[lo];
  return out;
}

const turn = (a, b, k) => { let d = b - a; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return a + d * Math.min(1, k); };
const _s = { x: 0, z: 0, dx: 0, dz: 0, s: 0, dir: 1 };     // where a goose of a flock should be (Flock.place)
const _r = { x: 0, z: 0, dx: 0, dz: 0 };                   // scratch for paths

// ---------------------------------------------------------------- a goose
class Goose {
  constructor(flock, k, rng) {
    this.flock = flock;
    this.k = k;
    this.gander = k === 0;
    this.id = `goose_${flock.id}_${k}`;
    this.type = 'goose';
    this.isGoose = true;
    this.T = TYPES.goose;
    this.name = this.gander ? 'Gânsacul' : 'Gâscă';
    this.cellId = 'exterior';
    this.cell = G.cells.get('exterior');
    this.maxHp = Math.round(this.T.hp * (this.gander ? 1.6 : 1));
    this.hp = this.maxHp;
    this.dead = false; this.deadDay = 0;
    this.aggro = false; this.stun = 0; this.fleeT = 0; this.cd = 0; this.windup = 0; this.attackT = 0;
    this.mode = 'flock';                       // flock | attack | flee | return | dead
    this.provoked = false;
    this.pos = new THREE.Vector3();
    this.yaw = rng.next() * 6.28;
    this.size = this.gander ? 1.14 : rng.range(0.92, 1.04);
    this.grey = !this.gander && rng.chance(0.28);
    this.root = new THREE.Object3D();          // every enemy has one; geese are drawn by the flock renderer
    this.a = { ph: rng.next() * 10, speed: 0, neck: 0.3, head: 0, wing: 0, low: 0, swim: false, act: 'idle', look: 0, bob: rng.next() * 6 };
    this.tx = 0; this.tz = 0; this.wanderT = 0; this.water = false;
    this.where = null; this.path = null; this.pathS = 0;
    this.loot = null;
    this.placed = false;
  }

  update() {}                                   // the flock moves its geese (see Geese.update)

  hurt(dmg, from) {
    if (this.dead) return;
    const calm = this.mode === 'flock' || this.mode === 'return';
    if (calm) this.provoked = true;
    this.hp -= dmg;
    this.stun = Math.max(this.stun, 0.2);
    G.ui?.setEnemy(this.name, Math.max(0, this.hp / this.maxHp));
    G.audio?.play('gooseHonk');
    if (from) {
      const dx = this.pos.x - from.x, dz = this.pos.z - from.z, l = Math.hypot(dx, dz) || 1;
      const nx = this.pos.x + dx / l * 0.6, nz = this.pos.z + dz / l * 0.6;
      if (!G.geese?.grid.blockedAt(nx, nz)) { this.pos.x = nx; this.pos.z = nz; }
    }
    if (this.hp <= 0) { this.die(); return; }
    if (this.hp < this.maxHp * 0.3) { this.mode = 'flee'; this.fleeT = 4; this.aggro = false; return; }
    if (this.mode !== 'attack') this.startAttack(false);
    if (calm) this.flock.defend(this);
  }

  startAttack(chosen) {
    if (this.dead || this.mode === 'attack') return;
    this.mode = 'attack';
    this.aggro = true;
    this.attackT = 0;
    this.cd = 0.5;
    this.windup = 0;
    this.path = null;
    this.chosen = chosen;
    G.audio?.play('gooseHiss');
    if (G.player && Math.hypot(this.pos.x - G.player.pos.x, this.pos.z - G.player.pos.z) < 22) G.ui?.subtitle(this.name, this.gander ? 'HONK! HONK! HSSSS!' : 'HSSSS!', 1.6);
  }

  die(silent = false) {
    this.dead = true;
    this.aggro = false;
    this.mode = 'dead';
    this.a.speed = 0;
    this.path = null;
    if (silent) return;
    this.deadDay = G.clock.day;
    stat('kills');
    stat('geese');
    events.emit('kill', { kind: 'goose', type: 'goose' });
    G.ui?.notify(this.provoked
      ? `You have killed one of ${this.flock.whose} geese. In Borcanu de Jos, somebody always knows whose.`
      : 'The goose has been defeated. Its honour, however, remains intact.');
    this.makeLoot();
    if (this.provoked && this.flock.owner) commitCrime(this.flock.owner, 'goose');
  }

  makeLoot() {
    if (this.loot) this.cell.removeInteractable(this.loot);
    this.loot = addContainer(this.cell, {
      id: 'loot:' + this.id, name: this.name, ro: 'Gâsca', verb: 'Caută', pos: new THREE.Vector3(this.pos.x, this.pos.y + 0.25, this.pos.z), radius: 0.5, owner: null,
      contents: [['gooseFeather', this.gander ? 3 : 2]],
    });
    if (!G.flags['looted_' + this.id + '_' + this.deadDay]) { delete G.containers['loot:' + this.id]; G.flags['looted_' + this.id + '_' + this.deadDay] = true; }
  }

  revive() {
    this.dead = false; this.hp = this.maxHp; this.mode = 'flock'; this.aggro = false; this.provoked = false;
    this.stun = 0; this.fleeT = 0; this.windup = 0; this.placed = false; this.where = null; this.path = null;
    if (this.loot) { this.cell.removeInteractable(this.loot); this.loot = null; }
  }

  serialize() {
    const d = { id: this.id, dead: this.dead, deadDay: this.deadDay, hp: Math.round(this.hp * 10) / 10 };
    if (this.dead) { d.x = Math.round(this.pos.x * 100) / 100; d.z = Math.round(this.pos.z * 100) / 100; }
    return d;
  }

  load(d) {
    this.reset();
    if (!d) return;
    if (d.dead) {
      this.dead = true; this.mode = 'dead'; this.deadDay = d.deadDay || 0; this.hp = 0;
      if (d.x !== undefined) {
        this.pos.set(d.x, 0, d.z);
        this.pos.y = G.geese ? G.geese.groundFor(this, d.x, d.z, true) : 0;
        this.placed = true;
      }
      this.makeLoot();
    } else this.hp = Math.min(this.maxHp, d.hp ?? this.maxHp);
  }

  reset() { this.revive(); this.deadDay = 0; }
}

// ---------------------------------------------------------------- a flock
class Flock {
  constructor(id, lot, n, owner, whose, rng) {
    this.id = id;
    this.lot = lot;
    this.owner = owner;
    this.whose = whose;
    this.rng = rng;
    this.geese = [];
    for (let k = 0; k < n; k++) this.geese.push(new Goose(this, k, rng));
    this.aware = false; this.awareT = 99; this.honkT = rng.range(4, 12);
    this.delay = 0;
    this.route = null;
    this.roost = { x: 0, z: 0 };
    this.river = { x: 0, z: 0, edge: 0 };
    this.tOut = 6.7; this.tIn = 18; this.tHome = 19.6;
    this.acc = 0;
    this.lead = null;
    this.others = [];
  }

  get rph() { return 3600 / (G.clock?.scale || 30); }   // real seconds per game hour

  // Where goose number k of the line should be at time t (game hours):
  // 'home', 'river', or 'route' with _s set to the place and the heading.
  place(k, t) {
    const R = this.route;
    if (!R) return 'home';
    const v = WALK * this.rph;                           // metres per game hour
    if (t >= this.tOut && t < this.tIn) {
      const s = (t - this.tOut) * v - k * SPACING;
      if (s <= 0) return 'home';
      if (s >= R.L) return 'river';
      sampleRoute(R, s, _s); _s.s = s; _s.dir = 1;
      return 'route';
    }
    if (t >= this.tIn) {
      const s = R.L - (t - this.tIn) * v + k * SPACING;
      if (s >= R.L) return 'river';
      if (s <= 0) return 'home';
      sampleRoute(R, s, _s); _s.dx = -_s.dx; _s.dz = -_s.dz; _s.s = s; _s.dir = -1;
      return 'route';
    }
    return 'home';
  }

  // the line position of a goose: dead geese leave no gap
  slot(g) { let k = 0; for (const o of this.geese) { if (o === g) return k; if (!o.dead) k++; } return k; }

  homeSlot(k, out) {
    const a = k * 2.4 + 0.7, r = k ? 0.5 + 0.3 * Math.sqrt(k) : 0;
    out.x = this.roost.x + Math.cos(a) * r; out.z = this.roost.z + Math.sin(a) * r;
    return out;
  }

  // asleep: from a while after they come home until a while before they go out
  isNight(t) { return t < this.tOut - 0.3 || t > this.tHome + 0.6; }

  // you hit one of us: the gander comes too
  defend(g) {
    const ga = this.geese[0];
    if (ga === g || ga.dead || ga.mode !== 'flock' || !G.player) return;
    if (Math.hypot(ga.pos.x - G.player.pos.x, ga.pos.z - G.player.pos.z) < 18) ga.startAttack(false);
  }
}

// ---------------------------------------------------------------- the renderer
const ZERO = new THREE.Matrix4().makeScale(0, 0, 0);
const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _v = new THREE.Vector3(), _one = new THREE.Vector3(1, 1, 1), _sc = new THREE.Vector3();
const _root = new THREE.Matrix4(), _body = new THREE.Matrix4(), _neck = new THREE.Matrix4(), _head = new THREE.Matrix4(), _tmp = new THREE.Matrix4(), _leg = new THREE.Matrix4();
function chain(out, parent, tx, ty, tz, rx = 0, ry = 0, rz = 0) {
  _e.set(rx, ry, rz, 'YXZ'); _q.setFromEuler(_e);
  _m.compose(_v.set(tx, ty, tz), _q, _one);
  return out.multiplyMatrices(parent, _m);
}
function scaled(out, src, sx, sy, sz) { _m.makeScale(sx, sy, sz); return out.multiplyMatrices(src, _m); }

class GooseRenderer {
  constructor(cell, geese) {
    const N = geese.length;
    this.geese = geese;
    const white = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const orange = new THREE.MeshLambertMaterial({ color: 0xe8901c });
    const black = new THREE.MeshLambertMaterial({ color: 0x141414 });
    const meshes = [];
    const mk = (name, geo, mat, count, shadow) => {
      const m = new THREE.InstancedMesh(geo, mat, count);
      m.name = 'geese:' + name;
      m.frustumCulled = false;
      m.castShadow = shadow;
      m.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
      for (let i = 0; i < count; i++) m.setMatrixAt(i, ZERO);
      cell.group.add(m);
      meshes.push(m);
      return m;
    };
    this.body = mk('body', new THREE.IcosahedronGeometry(0.22, 1), white, N, true);
    this.neck = mk('neck', new THREE.BoxGeometry(0.08, 0.38, 0.08), white, N, true);
    this.head = mk('head', new THREE.IcosahedronGeometry(0.08, 1), white, N, false);
    this.tail = mk('tail', new THREE.BoxGeometry(0.16, 0.07, 0.15), white, N, false);
    this.wing = mk('wing', new THREE.BoxGeometry(0.04, 0.14, 0.36), white, N * 2, false);
    this.beak = mk('beak', new THREE.BoxGeometry(0.06, 0.05, 0.14), orange, N, false);
    this.leg = mk('leg', new THREE.BoxGeometry(0.035, 0.2, 0.035), orange, N * 2, false);
    this.foot = mk('foot', new THREE.BoxGeometry(0.075, 0.016, 0.1), orange, N * 2, false);
    this.eye = mk('eye', new THREE.BoxGeometry(0.026, 0.026, 0.02), black, N * 2, false);
    this.meshes = meshes;
    const c = new THREE.Color();
    geese.forEach((g, i) => {
      const cols = g.grey
        ? [[this.body, 0x9a968e, 1], [this.neck, 0x8e8a84, 1], [this.head, 0x8a8680, 1], [this.tail, 0x6e6a64, 1], [this.wing, 0x7c7872, 2]]
        : [[this.body, 0xf4f2ea, 1], [this.neck, 0xf4f2ea, 1], [this.head, 0xf6f4ee, 1], [this.tail, 0xe8e6de, 1], [this.wing, 0xe6e4dc, 2]];
      for (const [m, col, n] of cols) {
        c.setHex(col);
        for (let s = 0; s < n; s++) m.setColorAt(i * n + s, c);
      }
    });
    for (const m of [this.body, this.neck, this.head, this.tail, this.wing]) m.instanceColor.needsUpdate = true;
  }

  update() {
    const cam = G.camera.position;
    let any = false;
    this.geese.forEach((g, i) => {
      const dx = g.pos.x - cam.x, dz = g.pos.z - cam.z;
      if (!g.placed || dx * dx + dz * dz > VIEW * VIEW) { this.hide(i); return; }
      this.draw(g, i);
      any = true;
    });
    if (any || this.anyLast) for (const m of this.meshes) m.instanceMatrix.needsUpdate = true;
    this.anyLast = any;
  }

  hide(i) {
    for (const m of [this.body, this.neck, this.head, this.tail, this.beak]) m.setMatrixAt(i, ZERO);
    for (const m of [this.wing, this.leg, this.foot, this.eye]) { m.setMatrixAt(i * 2, ZERO); m.setMatrixAt(i * 2 + 1, ZERO); }
  }

  draw(g, i) {
    const a = g.a, s = g.size;
    const dead = g.dead;
    // root: position, heading, size; the dead lie on their side
    _e.set(0, g.yaw, dead ? Math.PI / 2 : 0, 'YXZ'); _q.setFromEuler(_e);
    _root.compose(_v.set(g.pos.x, g.pos.y + (dead ? 0.2 * s : 0), g.pos.z), _q, _sc.set(s, s, s));
    const walking = a.speed > 0.12;
    const ph = a.ph;
    const bodyY = dead ? 0 : a.swim ? 0.16 : 0.34 - a.low * 0.15;
    const roll = walking ? Math.sin(ph) * 0.07 : 0;
    const pitch = a.act === 'graze' ? 0.22 : a.act === 'attack' ? 0.12 : walking ? -0.04 : 0;
    chain(_body, _root, 0, bodyY + (a.swim ? Math.sin(a.bob) * 0.012 : 0), 0, pitch, 0, roll);
    this.body.setMatrixAt(i, scaled(_tmp, _body, 1, 0.85, 1.4));
    this.tail.setMatrixAt(i, chain(_tmp, _body, 0, 0.07, -0.3, -0.5));
    // wings: folded, half open when hissing, beating when it comes for you
    for (const side of [-1, 1]) {
      const w = a.wing * (1 + (a.act === 'attack' ? Math.sin(ph * 2.2) * 0.25 : 0));
      chain(_tmp, _body, side * 0.18, 0.085, -0.08, -0.14, 0, side * w);
      this.wing.setMatrixAt(i * 2 + (side > 0 ? 1 : 0), chain(_leg, _tmp, side * 0.012, -0.06, 0));
    }
    // neck and head
    chain(_neck, _body, 0, 0.12, 0.22, a.neck);
    this.neck.setMatrixAt(i, chain(_tmp, _neck, 0, 0.19, 0));
    chain(_head, _neck, 0, 0.4, 0.02, -a.neck * 0.85 + (a.act === 'graze' ? 0.5 : 0), a.head, 0);
    this.head.setMatrixAt(i, _head);
    this.beak.setMatrixAt(i, chain(_tmp, _head, 0, -0.012, 0.1, a.act === 'attack' ? -0.25 : 0));
    this.eye.setMatrixAt(i * 2, chain(_tmp, _head, -0.052, 0.028, 0.035));
    this.eye.setMatrixAt(i * 2 + 1, chain(_tmp, _head, 0.052, 0.028, 0.035));
    // legs: tucked in when swimming, asleep or dead
    const tucked = a.swim || a.low > 0.6 || dead;
    for (const side of [-1, 1]) {
      const n = side > 0 ? 1 : 0;
      if (tucked) { this.leg.setMatrixAt(i * 2 + n, ZERO); this.foot.setMatrixAt(i * 2 + n, ZERO); continue; }
      const swing = walking ? Math.sin(ph + (side > 0 ? Math.PI : 0)) * Math.min(0.75, 0.3 + a.speed * 0.12) : 0;
      chain(_leg, _body, side * 0.07, -0.15, 0, swing - pitch);
      this.leg.setMatrixAt(i * 2 + n, chain(_tmp, _leg, 0, -0.1, 0));
      this.foot.setMatrixAt(i * 2 + n, chain(_tmp, _leg, 0, -0.195, 0.03, -swing * 0.6));
    }
  }
}

// ---------------------------------------------------------------- the system
class Geese {
  constructor(cell) {
    this.cell = cell;
    this.flocks = [];
    this.all = [];
    this.stats = { sightings: 0, attacks: 0, bites: 0 };
    const rng = new RNG(4242);
    const t0 = performance.now();
    this.grid = new PathGrid(cell.col, -125, -104, 105, 206, 0.5);
    this.grid.standing(G.npcs, cell);
    const tGrid = performance.now() - t0;
    // the grazing places: a few metres back from where the water begins
    const spots = [];
    for (const x of BANK_X) {
      let edge = null;
      for (let z = 160; z < 214; z += 0.25) if (cell.col.baseGround(x, z) < WORLD.waterLevel + 0.1) { edge = z; break; }
      if (edge === null) continue;
      let p = null;
      for (let back = 3.2; back < 12 && !p; back += 0.5) if (this.roomAt(x, edge - back, 1.6)) p = { x, z: edge - back, edge };
      if (p) spots.push(p);
    }
    this.spots = spots;
    for (const [lotId, n, owner, whose] of HOMES) {
      const L = LOTS.find((l) => l.id === lotId);
      if (!L || !L.house) continue;
      this.flocks.push(new Flock(lotId, L, n, owner, whose, new RNG(rng.int(1, 1e6))));
    }
    // each flock's road: from the best corner of the yard to the nearest free grazing place
    const taken = new Set();
    for (const f of this.flocks) {
      const roosts = this.roostCandidates(f);
      const order = spots.filter((p) => !taken.has(p)).sort((a, b) => Math.hypot(a.x - f.lot.gx, a.z - f.lot.gz) - Math.hypot(b.x - f.lot.gx, b.z - f.lot.gz));
      for (const roost of roosts.slice(0, 6)) {
        for (const spot of order.slice(0, 3)) {
          const cells = this.grid.path(roost.x, roost.z, spot.x, spot.z);
          if (!cells) continue;
          f.roost = roost; f.river = spot; f.route = this.grid.polyline(cells);
          taken.add(spot);
          break;
        }
        if (f.route) break;
      }
      if (!f.route && roosts.length) f.roost = roosts[0];
      // out a little after six; home by dusk, the far ones leaving the river earlier
      const v = WALK * f.rph;
      f.tOut = 6.5 + f.rng.range(0, 0.7);
      f.tHome = HOME_BY + f.rng.range(-0.25, 0.25);
      f.tIn = f.route ? f.tHome - f.route.L / v : 24;
      f.tHome += (f.geese.length - 1) * SPACING / v;
      for (const g of f.geese) this.all.push(g);
    }
    this.buildMs = Math.round(performance.now() - t0);
    console.log(`geese: ${this.all.length} in ${this.flocks.length} flocks; grid ${Math.round(tGrid)} ms, roads ${this.buildMs - Math.round(tGrid)} ms`);
    this.renderer = new GooseRenderer(cell, this.all);
    for (const g of this.all) G.enemies.push(g);
    this.sightT = 0;
  }

  // corners of the yard with room for the flock to sleep, best first
  roostCandidates(f) {
    const L = f.lot, hw = L.w / 2, H = L.house, setback = L.setback ?? 4.5;
    const depth = L.yardD ?? L.d;
    const hx0 = -hw + 2.5 - 1.2, hx1 = -hw + 2.5 + H.w + 1.2, hz0 = -setback - H.d - 1.2, hz1 = -setback + 1.2;
    const gateX = L.gateX ?? (L.gate === 'big' ? hw - 3.4 : hw - 2.4);
    const gw = lotToWorld(L, gateX, 0);
    L.gx = gw.x; L.gz = gw.z;
    const prefer = [hw - 3.2, -depth * 0.62];
    const out = [];
    for (let lz = -3; lz >= -depth + 1.8; lz -= 0.5) {
      for (let lx = -hw + 1.8; lx <= hw - 1.8; lx += 0.5) {
        if (lx > hx0 && lx < hx1 && lz > hz0 && lz < hz1) continue;
        const w = lotToWorld(L, lx, lz);
        if (!this.roomAt(w.x, w.z, 1.35)) continue;
        out.push({ x: w.x, z: w.z, sc: Math.hypot(lx - prefer[0], (lz - prefer[1]) * 0.7) });
      }
    }
    out.sort((a, b) => a.sc - b.sc);
    // spread the candidates out a little, so that a failed one is not retried next door
    const pick = [];
    for (const p of out) { if (pick.every((q) => Math.hypot(p.x - q.x, p.z - q.z) > 2.5)) pick.push(p); if (pick.length >= 8) break; }
    return pick;
  }

  roomAt(x, z, r) {
    const cs = this.grid.cs;
    for (let dz = -r; dz <= r; dz += cs) for (let dx = -r; dx <= r; dx += cs) if (dx * dx + dz * dz <= r * r && this.grid.blockedAt(x + dx, z + dz)) return false;
    return true;
  }

  hours() { return G.clock ? G.clock.hours : 12; }

  // ---------------------------------------------------------------- per frame
  update(dt) {
    const ext = this.cell;
    const here = G.cells.current === ext;
    const P = G.player;
    const t = this.hours();
    const cam = G.camera.position;
    this.sightT -= dt;
    const look = this.sightT <= 0;
    if (look) this.sightT = 0.25;
    for (const f of this.flocks) {
      let te = t - f.delay;
      if (te < 0) te += 24;
      const lead = f.geese.find((g) => !g.dead) || f.geese[0];
      const fight = f.geese.some((g) => g.mode === 'attack' || g.mode === 'flee' || g.mode === 'return');
      const near = here && (Math.hypot(lead.pos.x - cam.x, lead.pos.z - cam.z) < NEAR || !lead.placed || fight);
      // far away: twice a second is plenty
      f.acc += dt;
      if (!near && f.acc < 0.5 && lead.placed) continue;
      const fdt = f.acc;
      f.acc = 0;
      // ---- who else is about (villagers, enemies, the cart, the tricycle, you)
      f.others.length = 0;
      if (near) for (const a of crowd.list) if (a.kind !== 'goose' && Math.abs(a.x - lead.pos.x) < 45 && Math.abs(a.z - lead.pos.z) < 45) f.others.push(a);
      // ---- the geese
      let onRoad = 0, k = 0, leadWhere = null;
      for (const g of f.geese) {
        if (g.dead) {
          const away = !here || Math.hypot(f.roost.x - P.pos.x, f.roost.z - P.pos.z) > 40;
          if (G.clock && G.clock.day - g.deadDay >= 2 && f.isNight(te) && away) g.revive();
          else continue;
        }
        const where = f.place(k, te);
        if (k === 0) leadWhere = where;
        k++;
        if (where === 'route') onRoad++;
        this.moveGoose(g, f, where, fdt, near, te);
      }
      // ---- geese do not stand inside one another
      if (near) this.spread(f);
      // ---- they set off: the gander says so
      if (leadWhere !== f.lead) {
        if (f.lead && leadWhere === 'route' && here) {
          const d = Math.hypot(lead.pos.x - P.pos.x, lead.pos.z - P.pos.z);
          if (d < 45) G.audio?.play('gooseHonk', Math.max(0.2, 1 - d / 45));
        }
        f.lead = leadWhere;
      }
      // ---- somebody standing in the way of the line: they wait (and say so)
      if (onRoad && near && this.blocking(f, te)) f.delay += fdt / f.rph;
      else if (!onRoad) f.delay = 0;
      // ---- seeing the player
      if (look && near) this.watch(f, te);
      else if (!near) { f.awareT += fdt; if (f.awareT > FORGET) f.aware = false; }
      // ---- a honk now and then
      f.honkT -= fdt;
      if (f.honkT <= 0) {
        f.honkT = f.rng.range(6, 15);
        const d = Math.hypot(lead.pos.x - P.pos.x, lead.pos.z - P.pos.z);
        if (here && d < 28 && !f.isNight(te)) {
          G.audio?.play('gooseHonk', Math.max(0.15, 1 - d / 28));
          for (const g of f.geese) if (!g.dead && f.rng.chance(0.4)) g.a.look = Math.max(g.a.look, 0.8);
        }
      }
    }
    if (here) this.renderer.update();
  }

  // is the player standing on the road just ahead of the first goose?
  blocking(f, te) {
    const P = G.player;
    let k = 0;
    for (const g of f.geese) {
      if (g.dead) continue;
      if (g.mode === 'flock') {
        if (f.place(k, te) !== 'route') return false;
        const s0 = _s.s, dir = _s.dir;
        for (const ahead of [0.5, 1.1, 1.7]) {
          sampleRoute(f.route, s0 + dir * ahead, _r);
          for (const a of f.others) {
            if (a.kind === 'npc') continue;                 // villagers wait for geese, not the other way round
            if (Math.hypot(_r.x - a.x, _r.z - a.z) < a.r + 0.45) {
              if (a.kind === 'player') g.a.look = Math.max(g.a.look, 0.5);
              return true;
            }
          }
        }
        return false;
      }
      k++;
    }
    return false;
  }

  // The flock notices you. Most of the time they only look. One time in seven
  // (ATTACK_CHANCE), one of them (the gander, if he is about) comes for you.
  watch(f, te) {
    const P = G.player;
    let seenBy = null, bd = Infinity;
    if (G.cells.current === this.cell && !P.dead && G.mode === 'play' && !P.mount) {
      const r = (f.isNight(te) ? SIGHT_ASLEEP : SIGHT) * (P.crouching ? 0.55 : 1);
      for (const g of f.geese) {
        if (g.dead || g.mode !== 'flock' || !g.placed) continue;
        const d = Math.hypot(g.pos.x - P.pos.x, g.pos.z - P.pos.z);
        if (d > r || d >= bd || Math.abs(g.pos.y - P.pos.y) > 3) continue;
        if (this.cell.col.segmentBlocked(g.pos.x, g.pos.z, P.pos.x, P.pos.z, Math.max(g.pos.y, P.pos.y) + 0.5, 0.3)) continue;
        seenBy = g; bd = d;
      }
    }
    if (!seenBy) { f.awareT += 0.25; if (f.awareT > FORGET) f.aware = false; return; }
    f.awareT = 0;
    if (f.aware) {
      // still here? a hiss now and then, from close by
      if (bd < 3.5 && Math.random() < 0.08) { G.audio?.play('gooseHiss', 0.7); seenBy.a.look = Math.max(seenBy.a.look, 1.5); }
      return;
    }
    f.aware = true;
    this.stats.sightings++;
    if (Math.random() < ATTACK_CHANCE) {
      const ga = f.geese[0];
      const g = !ga.dead && ga.mode === 'flock' && ga.placed && Math.hypot(ga.pos.x - P.pos.x, ga.pos.z - P.pos.z) < 16 ? ga : seenBy;
      this.stats.attacks++;
      stat('gooseAttacks');
      g.startAttack(true);
      if (!G.flags.gooseWarned) {
        G.flags.gooseWarned = true;
        const whose = f.whose[0].toUpperCase() + f.whose.slice(1);
        G.ui?.notify(g.gander ? `${whose} gander has chosen violence. Run, or stand your ground.` : `One of ${f.whose} geese has chosen violence. Run, or stand your ground.`, 'bad');
      }
    } else {
      // a look, a hiss, and back to the grass
      for (const g of f.geese) if (!g.dead) g.a.look = Math.max(g.a.look, g === seenBy ? 2.5 : 1.5);
      if (bd < 12) {
        G.audio?.play(Math.random() < 0.5 ? 'gooseHiss' : 'gooseHonk', Math.max(0.25, 1 - bd / 14));
        if (bd < 7 && Math.random() < 0.5) G.ui?.subtitle(seenBy.name, LINES_SEEN[Math.floor(Math.random() * LINES_SEEN.length)], 1.2);
      }
    }
  }

  // ---------------------------------------------------------------- one goose, one frame
  moveGoose(g, f, where, dt, near, te) {
    const P = G.player, a = g.a;
    if (g.mode === 'attack' || g.mode === 'flee') { this.fight(g, f, dt); return; }
    if (g.stun > 0) g.stun = Math.max(0, g.stun - dt);
    if (where !== g.where) {
      if (where === 'river') this.pickGraze(g, f, true);
      g.where = where;
    }
    // ---- where it wants to be
    let tx, tz, speed, act;
    if (where === 'route') {
      // in the line, wobbling a little from side to side (and not at all when the line stops)
      const l = Math.hypot(_s.dx, _s.dz) || 1;
      const w = Math.sin(_s.s * 0.8 + g.k * 1.7) * 0.15;
      tx = _s.x + (-_s.dz / l) * w; tz = _s.z + (_s.dx / l) * w;
      speed = WALK * 1.5; act = 'walk';
    } else if (where === 'home') {
      f.homeSlot(f.slot(g), _r);
      tx = _r.x; tz = _r.z;
      act = f.isNight(te) ? 'sleep' : 'idle';
      speed = 0.8;
    } else {
      // by the river: graze, wander, swim
      g.wanderT -= dt;
      if (g.wanderT <= 0) this.pickGraze(g, f, false);
      tx = g.tx; tz = g.tz;
      act = 'graze'; speed = 0.55;
    }
    // ---- coming back from a fight, round the fences
    if (g.mode === 'return') {
      if (g.path && g.pathS < g.path.L) {
        g.pathS += 2.2 * dt;
        sampleRoute(g.path, g.pathS, _r);
        tx = _r.x; tz = _r.z; speed = 2.6; act = 'walk';
      } else { g.mode = 'flock'; g.path = null; }
    }
    const dx = tx - g.pos.x, dz = tz - g.pos.z, d = Math.hypot(dx, dz);
    // ---- far from everybody, or just come back to life: simply be there
    if (!near || !g.placed || (d > 40 && g.mode !== 'return')) {
      g.pos.x = tx; g.pos.z = tz;
      g.pos.y = this.groundFor(g, tx, tz, true);
      if (where === 'route') g.yaw = Math.atan2(_s.dx, _s.dz);
      g.placed = true; g.mode = 'flock'; g.path = null;
      a.speed = 0;
      this.pose(g, dt, act);
      return;
    }
    // ---- walk there (but not into anybody: a goose waits, or goes round)
    let v = 0;
    if (d > 0.004) {
      const vmax = g.mode === 'return' ? speed : d > 1.5 ? Math.max(speed, Math.min(3.2, 1.6 + d * 0.15)) : speed;
      v = Math.min(vmax, d / Math.max(dt, 1e-3));
      let nx = g.pos.x + dx / d * v * dt, nz = g.pos.z + dz / d * v * dt;
      if (this.occupied(f, nx, nz, g)) {
        // a little to the side, or not at all
        const sx = -dz / d, sz = dx / d, st = v * dt;
        if (!this.occupied(f, g.pos.x + (dx / d * 0.5 + sx * 0.85) * st, g.pos.z + (dz / d * 0.5 + sz * 0.85) * st, g) && !this.grid.blockedAt(g.pos.x + sx * st, g.pos.z + sz * st)) { nx = g.pos.x + (dx / d * 0.5 + sx * 0.85) * st; nz = g.pos.z + (dz / d * 0.5 + sz * 0.85) * st; }
        else { nx = g.pos.x; nz = g.pos.z; v = 0; }
      }
      g.pos.x = nx; g.pos.z = nz;
      if (v > 0.05) g.yaw = turn(g.yaw, Math.atan2(dx, dz), dt * 6);
    }
    this.makeWay(f, g);
    g.pos.y = this.groundFor(g, g.pos.x, g.pos.z, false);
    a.speed += (v - a.speed) * Math.min(1, dt * 6);          // (smoothed, so that the legs do not flicker)
    if (a.speed > 0.15) act = 'walk';
    else if (where === 'route' && act === 'walk') act = 'idle';
    // looking at the player when the flock has noticed
    if (a.look > 0) {
      a.look -= dt;
      if (v < 0.25 && act !== 'sleep' && Math.hypot(P.pos.x - g.pos.x, P.pos.z - g.pos.z) < 16) {
        g.yaw = turn(g.yaw, Math.atan2(P.pos.x - g.pos.x, P.pos.z - g.pos.z), dt * 4);
        act = 'alert';
      }
    }
    this.pose(g, dt, act);
  }

  // would a goose at (x,z) stand in somebody (other than geese)? Moving away from
  // somebody it already overlaps is allowed.
  occupied(f, x, z, g) {
    for (const a of f.others) {
      const m = a.r + 0.24;
      const dx = x - a.x, dz = z - a.z;
      if (dx * dx + dz * dz >= m * m) continue;
      const cx = g.pos.x - a.x, cz = g.pos.z - a.z;
      if (dx * dx + dz * dz > cx * cx + cz * cz) continue;
      return true;
    }
    return false;
  }

  // somebody walked into the goose: the goose steps aside (a goose standing in
  // a villager's shoes is not a goose, it is a bug)
  makeWay(f, g) {
    for (const a of f.others) {
      const m = a.r + 0.24;
      const dx = g.pos.x - a.x, dz = g.pos.z - a.z, d2 = dx * dx + dz * dz;
      if (d2 >= m * m) continue;
      const d = Math.sqrt(d2) || 1e-3, ux = d2 > 1e-8 ? dx / d : Math.sin(g.yaw + 2), uz = d2 > 1e-8 ? dz / d : Math.cos(g.yaw + 2);
      const nx = a.x + ux * m, nz = a.z + uz * m;
      if (!this.grid.blockedAt(nx, nz)) { g.pos.x = nx; g.pos.z = nz; }
    }
  }

  // nor inside one another
  spread(f) {
    const G0 = f.geese;
    for (let i = 0; i < G0.length; i++) {
      const a = G0[i];
      if (a.dead || !a.placed) continue;
      for (let j = i + 1; j < G0.length; j++) {
        const b = G0[j];
        if (b.dead || !b.placed) continue;
        const dx = b.pos.x - a.pos.x, dz = b.pos.z - a.pos.z, d2 = dx * dx + dz * dz, m = 0.4 * (a.size + b.size) / 2;
        if (d2 >= m * m) continue;
        const d = Math.sqrt(d2) || 1e-3, push = (m - d) / 2;
        const ux = d2 > 1e-8 ? dx / d : 1, uz = d2 > 1e-8 ? dz / d : 0;
        if (!this.grid.blockedAt(a.pos.x - ux * push, a.pos.z - uz * push)) { a.pos.x -= ux * push; a.pos.z -= uz * push; }
        if (!this.grid.blockedAt(b.pos.x + ux * push, b.pos.z + uz * push)) { b.pos.x += ux * push; b.pos.z += uz * push; }
      }
    }
  }

  // somewhere to graze by the river, or a swim
  pickGraze(g, f, arriving) {
    g.wanderT = f.rng.range(5, 13) * (arriving ? 0.5 : 1);
    // (a goose that is not by the river yet will simply be there: check from the grazing place)
    const by = g.placed && Math.hypot(g.pos.x - f.river.x, g.pos.z - f.river.z) < 12;
    const from = by ? [g.pos.x, g.pos.z] : [f.river.x, f.river.z];
    for (let tries = 0; tries < 8; tries++) {
      let x, z;
      if (!arriving && f.rng.chance(0.35)) {
        x = f.river.x + f.rng.range(-5, 5);
        z = f.river.edge + f.rng.range(1, 4.5);
      } else {
        const ang = f.rng.range(0, Math.PI * 2), r = f.rng.range(0.4, arriving ? 2.2 : 4.5);
        x = f.river.x + Math.cos(ang) * r; z = f.river.z + Math.sin(ang) * r * 0.8;
      }
      if (this.grid.blockedAt(x, z)) continue;
      if (this.grid.lineCost(from, [x, z]) === Infinity) continue;
      g.tx = x; g.tz = z;
      return;
    }
    if (arriving || !g.tx) { g.tx = f.river.x + (g.k % 3 - 1) * 0.7; g.tz = f.river.z + (g.k / 3 | 0) * 0.7; }
  }

  groundFor(g, x, z, snap) {
    const col = this.cell.col;
    const base = col.baseGround(x, z);
    g.water = base < WORLD.waterLevel - 0.06;
    if (g.water) return WORLD.waterLevel - 0.14;
    return col.groundAt(x, z, 0.1, (snap ? base : g.pos.y) + 0.3, 0.4);
  }

  // the animation targets for this frame
  pose(g, dt, act) {
    const a = g.a;
    a.act = act;
    a.swim = g.water && !g.dead;
    a.ph += dt * (6 + a.speed * 6);
    a.bob += dt * 2.2;
    let neck = 0.25, wing = 0, low = 0, head = 0;
    switch (act) {
      case 'walk': neck = 0.38; break;
      case 'graze': {
        // head down in the grass, up now and then to keep an eye on the world
        const k = (Math.sin(a.ph * 0.05 + g.k * 1.3) + 1) / 2;
        neck = a.swim ? 0.3 + k * 0.5 : k > 0.3 ? 2.2 + Math.sin(a.ph * 0.9) * 0.1 : 0.3;
        break;
      }
      case 'alert': neck = -0.08; wing = 0.12; break;
      case 'sleep': neck = -1.25; low = 1; break;
      case 'attack': neck = 1.15; wing = 0.95; break;
      default: neck = 0.2; head = Math.sin(a.ph * 0.11 + g.k) * 0.6;
    }
    const k = Math.min(1, dt * 5);
    a.neck += (neck - a.neck) * k; a.wing += (wing - a.wing) * k; a.head += (head - a.head) * k;
    a.low += (low - a.low) * Math.min(1, dt * 1.5);
  }

  // coming for you, or running away from you
  fight(g, f, dt) {
    const P = G.player, a = g.a, col = this.cell.col;
    g.placed = true;
    if (g.stun > 0 || G.mode !== 'play') {
      g.stun = Math.max(0, g.stun - dt);
      a.speed = 0;
      g.pos.y = this.groundFor(g, g.pos.x, g.pos.z, false);
      this.pose(g, dt, 'alert');
      return;
    }
    const dx = P.pos.x - g.pos.x, dz = P.pos.z - g.pos.z, d = Math.hypot(dx, dz);
    let speed = 0, ux = dx, uz = dz;
    if (g.mode === 'flee') {
      g.fleeT -= dt;
      ux = -dx; uz = -dz; speed = RUN * 0.8;
      if (g.fleeT <= 0) { this.startReturn(g, f); return; }
    } else {
      g.attackT += dt;
      if (P.dead || G.cells.current !== this.cell || P.mount || d > 18 || g.attackT > (g.gander ? 24 : 18)) { this.startReturn(g, f); return; }
      g.cd -= dt;
      if (g.windup > 0) {
        g.windup -= dt;
        if (g.windup <= 0) {
          if (d < g.T.reach + 0.35 && !P.dead) {
            P.hurt(g.T.dmg * (g.gander ? 1.3 : 1) * (0.85 + Math.random() * 0.3), g.pos, 'hit');
            this.stats.bites++;
            stat('gooseBites');
            if (g.chosen) G.achieve?.('gooseBit');
            G.audio?.play('gooseHiss', 0.8);
          }
          g.cd = g.T.cd;
        }
      } else if (d < g.T.reach) {
        if (g.cd <= 0) { g.windup = 0.3; G.audio?.play('gooseHonk', 0.9); }
      } else speed = RUN * (g.gander ? 1.05 : 1);
      if (Math.random() < dt * 0.5) G.audio?.play(Math.random() < 0.5 ? 'gooseHonk' : 'gooseHiss', 0.6);
    }
    if (speed > 0) {
      const l = Math.hypot(ux, uz) || 1, nx0 = ux / l, nz0 = uz / l, st = speed * dt;
      for (const ang of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
        const c = Math.cos(ang), s = Math.sin(ang);
        const vx = nx0 * c - nz0 * s, vz = nx0 * s + nz0 * c;
        const nx = g.pos.x + vx * st, nz = g.pos.z + vz * st;
        if (!col.segmentBlocked(g.pos.x, g.pos.z, nx + vx * 0.25, nz + vz * 0.25, g.pos.y + 0.35, 0.12) && !this.grid.blockedAt(nx, nz) && !this.occupied(f, nx, nz, g)) { g.pos.x = nx; g.pos.z = nz; break; }
      }
    }
    g.pos.y = this.groundFor(g, g.pos.x, g.pos.z, false);
    g.yaw = turn(g.yaw, g.mode === 'flee' ? Math.atan2(-dx, -dz) : Math.atan2(dx, dz), dt * 9);
    a.speed = speed;
    this.pose(g, dt, g.mode === 'flee' ? 'walk' : 'attack');
  }

  // back to the flock, by a road that goes round the fences
  startReturn(g, f) {
    g.mode = 'return';
    g.aggro = false;
    g.attackT = 0;
    g.windup = 0;
    let te = this.hours() - f.delay;
    if (te < 0) te += 24;
    const where = f.place(f.slot(g), te);
    let tx, tz;
    if (where === 'route') { tx = _s.x; tz = _s.z; }
    else if (where === 'home') { f.homeSlot(f.slot(g), _r); tx = _r.x; tz = _r.z; }
    else { tx = f.river.x; tz = f.river.z; }
    const cells = this.grid.path(g.pos.x, g.pos.z, tx, tz, 60000);
    g.path = cells && cells.length > 1 ? this.grid.polyline(cells) : null;
    g.pathS = 0;
    if (!g.path) g.mode = 'flock';
  }

  // for tests and the curious
  info() {
    return this.flocks.map((f) => ({
      id: f.id, n: f.geese.length, alive: f.geese.filter((g) => !g.dead).length, roost: [+f.roost.x.toFixed(1), +f.roost.z.toFixed(1)], river: [f.river.x, +f.river.z.toFixed(1)],
      L: f.route ? Math.round(f.route.L) : null, out: +f.tOut.toFixed(2), leave: +f.tIn.toFixed(2), home: +f.tHome.toFixed(2),
    }));
  }
}

export function spawnGeese(cell) {
  try {
    G.geese = new Geese(cell);
  } catch (e) {
    console.error('geese', e);
    G.geese = null;
  }
}

export function updateGeese(dt) {
  try { G.geese?.update(dt); } catch (e) { console.error(e); }
}
