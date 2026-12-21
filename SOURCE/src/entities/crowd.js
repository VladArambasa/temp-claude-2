// Who is standing where. Villagers, enemies, geese, Fulger and his cart, Nuya's
// tricycle, the Rodac Trac and you: everything that moves about and must not
// walk through anything else. Refreshed once a frame for the cell you are in;
// the villagers, the geese, the cart and the tricycle ask it who is in their way.
// (Positions are those at the start of the frame; walls and other bodies are
// still kept apart exactly by the collision world.)
import { G } from '../game.js';
import { animals } from './animals.js';

const SEATED = new Set(['sit', 'sleep', 'sitDrink', 'drive', 'desk', 'pray', 'stir']);

export function npcRadius(n) { return (n.def.radius ?? (n.def.look?.body === 'fat' ? 0.36 : 0.32)) * (n.def.look?.scale ?? 1); }
export function isSeated(n) { return SEATED.has(n.st?.pose); }

class Crowd {
  constructor() {
    this.list = [];
    this.pool = [];
    this.cell = null;
  }

  add(kind, obj, r, x, z) {
    const i = this.list.length;
    const a = this.pool[i] || (this.pool[i] = { kind: '', obj: null, r: 0, x: 0, z: 0, dist: 0 });
    a.kind = kind; a.obj = obj; a.r = r; a.x = x; a.z = z;
    this.list.push(a);
  }

  // everybody in the cell you are in
  refresh() {
    this.list.length = 0;
    const cell = G.cells?.current;
    this.cell = cell;
    if (!cell) return;
    const P = G.player;
    if (P && !P.dead && !P.mount) this.add('player', P, 0.32, P.pos.x, P.pos.z);
    for (const n of cell.npcs) if (!n.hidden && !n.dead) this.add('npc', n, n.radius ?? npcRadius(n), n.pos.x, n.pos.z);
    for (const e of G.enemies) {
      if (e.dead || e.cell !== cell) continue;
      if (e.isGoose) { if (e.placed) this.add('goose', e, 0.24, e.pos.x, e.pos.z); continue; }
      if (e.active === false) continue;
      this.add('enemy', e, e.collider?.r ?? 0.34, e.pos.x, e.pos.z);
    }
    const cart = animals.cart;
    if (cart && cart.cell === cell) for (const c of cart.cols) if (c.on !== false) this.add('cart', cart, c.r, c.cx, c.cz);
    const N = G.nuya;
    if (N && N.riding && N.cell === cell) this.add('trike', N, 0.75, N.pos.x + Math.sin(N.yaw) * 0.5, N.pos.z + Math.cos(N.yaw) * 0.5);
    const B = G.bus;
    if (B && B.state && B.cell === cell && B.cols) for (const k of B.cols) if (k.c.on !== false && Number.isFinite(k.c.cx)) this.add('bus', B, k.c.r, k.c.cx, k.c.cz);
    const TX = G.taxi;
    if (TX && TX.cell === cell && TX.cols) for (const k of TX.cols) if (Number.isFinite(k.c.cx)) this.add('taxi', TX, k.c.r, k.c.cx, k.c.cz);
  }

  // the nearest one in a corridor ahead of (x,z) along (fx,fz): within `len`
  // metres ahead and `half` metres (plus its own radius) to either side
  ahead(x, z, fx, fz, len, half, skip = null, kinds = null) {
    let best = null, bd = Infinity;
    for (const a of this.list) {
      if (a.obj === skip || (Array.isArray(skip) && skip.includes(a.obj)) || (kinds && !kinds.includes(a.kind))) continue;
      const dx = a.x - x, dz = a.z - z;
      const along = dx * fx + dz * fz;
      if (along <= 0 || along > len + a.r) continue;
      const side = Math.abs(dx * fz - dz * fx);
      if (side > half + a.r) continue;
      if (along < bd) { bd = along; best = a; }
    }
    if (best) best.dist = bd;
    return best;
  }

  // everybody within r of (x,z)
  near(x, z, r, skip = null, out = []) {
    out.length = 0;
    for (const a of this.list) {
      if (a.obj === skip) continue;
      const dx = a.x - x, dz = a.z - z;
      if (dx * dx + dz * dz < (r + a.r) * (r + a.r)) out.push(a);
    }
    return out;
  }
}

export const crowd = new Crowd();
