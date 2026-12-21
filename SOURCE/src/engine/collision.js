// Simple, robust character collision: the player is a vertical cylinder,
// the world is boxes, oriented boxes and circles with vertical extents.
// Low shapes (top below foot + step height) are floors you walk onto;
// taller shapes are walls you are pushed out of. Stairs are just short boxes.

const KEY_OFF = 4096;
const key = (ix, iz) => (ix + KEY_OFF) * 8192 + (iz + KEY_OFF);

let _id = 1;

export class CollisionWorld {
  constructor(cellSize = 8) {
    this.cs = cellSize;
    this.grid = new Map();
    this.dynamic = new Set();
    this.stamp = 1;
    this.groundFn = null;   // (x,z) => terrain height, or null for flat floor
    this.floorY = 0;
    this.ceilY = Infinity;
    this.bounds = null;     // optional {test:(x,z)=>bool}
    this._out = [];
  }

  _insert(s) {
    const cs = this.cs;
    const ix0 = Math.floor(s.x0 / cs), ix1 = Math.floor(s.x1 / cs);
    const iz0 = Math.floor(s.z0 / cs), iz1 = Math.floor(s.z1 / cs);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const k = key(ix, iz);
        let arr = this.grid.get(k);
        if (!arr) { arr = []; this.grid.set(k, arr); }
        arr.push(s);
      }
    }
    return s;
  }

  addBox(minX, minY, minZ, maxX, maxY, maxZ, tag = null) {
    return this._insert({ id: _id++, t: 0, x0: minX, x1: maxX, z0: minZ, z1: maxZ, y0: minY, y1: maxY, on: true, tag, m: 0 });
  }

  addOBB(cx, cz, hx, hz, rot, minY, maxY, tag = null) {
    const c = Math.cos(rot), s = Math.sin(rot);
    // axis-aligned if rotation is a multiple of 90deg
    if (Math.abs(s) < 1e-4 || Math.abs(c) < 1e-4) {
      const ex = Math.abs(c) > 0.5 ? hx : hz, ez = Math.abs(c) > 0.5 ? hz : hx;
      return this.addBox(cx - ex, minY, cz - ez, cx + ex, maxY, cz + ez, tag);
    }
    const ex = Math.abs(hx * c) + Math.abs(hz * s);
    const ez = Math.abs(hx * s) + Math.abs(hz * c);
    return this._insert({ id: _id++, t: 1, cx, cz, hx, hz, c, s, x0: cx - ex, x1: cx + ex, z0: cz - ez, z1: cz + ez, y0: minY, y1: maxY, on: true, tag, m: 0 });
  }

  addCircle(x, z, r, minY, maxY, tag = null) {
    return this._insert({ id: _id++, t: 2, cx: x, cz: z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: minY, y1: maxY, on: true, tag, m: 0 });
  }

  // Dynamic circle (NPCs, animals). Update s.cx/s.cz/s.y0/s.y1 each frame and call moveDynamic.
  addDynamicCircle(x, z, r, minY, maxY, tag = null) {
    const s = { id: _id++, t: 2, cx: x, cz: z, r, x0: x - r, x1: x + r, z0: z - r, z1: z + r, y0: minY, y1: maxY, on: true, tag, m: 0, dyn: true };
    this.dynamic.add(s);
    return s;
  }
  moveDynamic(s, x, z, y0) {
    s.cx = x; s.cz = z; s.x0 = x - s.r; s.x1 = x + s.r; s.z0 = z - s.r; s.z1 = z + s.r;
    if (y0 !== undefined) { const h = s.y1 - s.y0; s.y0 = y0; s.y1 = y0 + h; }
  }
  removeDynamic(s) { this.dynamic.delete(s); }

  query(x0, z0, x1, z1) {
    const out = this._out; out.length = 0;
    const st = ++this.stamp;
    const cs = this.cs;
    const ix0 = Math.floor(x0 / cs), ix1 = Math.floor(x1 / cs);
    const iz0 = Math.floor(z0 / cs), iz1 = Math.floor(z1 / cs);
    for (let ix = ix0; ix <= ix1; ix++) {
      for (let iz = iz0; iz <= iz1; iz++) {
        const arr = this.grid.get(key(ix, iz));
        if (!arr) continue;
        for (let i = 0; i < arr.length; i++) {
          const s = arr[i];
          if (s.m === st || !s.on) continue;
          s.m = st;
          if (s.x1 < x0 || s.x0 > x1 || s.z1 < z0 || s.z0 > z1) continue;
          out.push(s);
        }
      }
    }
    for (const s of this.dynamic) {
      if (!s.on || s.x1 < x0 || s.x0 > x1 || s.z1 < z0 || s.z0 > z1) continue;
      out.push(s);
    }
    return out;
  }

  baseGround(x, z) { return this.groundFn ? this.groundFn(x, z) : this.floorY; }

  // circle overlap test (no push)
  overlaps(s, px, pz, r) {
    if (s.t === 0) {
      const qx = px < s.x0 ? s.x0 : px > s.x1 ? s.x1 : px;
      const qz = pz < s.z0 ? s.z0 : pz > s.z1 ? s.z1 : pz;
      const dx = px - qx, dz = pz - qz;
      return dx * dx + dz * dz < r * r;
    } else if (s.t === 1) {
      const dx = px - s.cx, dz = pz - s.cz;
      const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
      const qx = Math.max(-s.hx, Math.min(s.hx, lx)), qz = Math.max(-s.hz, Math.min(s.hz, lz));
      const ex = lx - qx, ez = lz - qz;
      return ex * ex + ez * ez < r * r;
    }
    const dx = px - s.cx, dz = pz - s.cz, rr = r + s.r;
    return dx * dx + dz * dz < rr * rr;
  }

  // Highest walkable surface under a circle at (x,z) whose top is not above footY+step.
  groundAt(x, z, r, footY, step, ignore = null) {
    let g = this.baseGround(x, z);
    const rr = r * 0.55;
    const list = this.query(x - rr, z - rr, x + rr, z + rr);
    for (let i = 0; i < list.length; i++) {
      const s = list[i];
      if (s === ignore || s.dyn) continue;
      if (s.y1 > footY + step + 0.001 || s.y1 <= g) continue;
      if (this.overlaps(s, x, z, rr)) g = s.y1;
    }
    return g;
  }

  // Lowest obstacle bottom above headY (ceilings, overhangs) for jumps.
  ceilingAt(x, z, r, footY, step, headY) {
    let c = this.ceilY;
    const list = this.query(x - r, z - r, x + r, z + r);
    for (const s of list) {
      if (s.y0 <= footY + step || s.y0 >= c) continue;
      if (s.y0 < headY + 1.5 && this.overlaps(s, x, z, r * 0.8)) c = s.y0;
    }
    return c;
  }

  // Push the circle out of wall-like shapes. Mutates p (with x,y,z). Returns true if hit.
  // (onlyDyn: push out of moving things only — villagers, enemies, carts — not walls)
  resolve(p, r, height, step, ignore = null, onlyDyn = false) {
    const footY = p.y, headY = p.y + height;
    let hit = false;
    for (let iter = 0; iter < 4; iter++) {
      let moved = false;
      const list = this.query(p.x - r, p.z - r, p.x + r, p.z + r);
      for (let i = 0; i < list.length; i++) {
        const s = list[i];
        if (s === ignore || (onlyDyn && !s.dyn)) continue;
        if (s.y1 <= footY + step || s.y0 >= headY - 0.05) continue;
        if (s.t === 0) {
          const qx = p.x < s.x0 ? s.x0 : p.x > s.x1 ? s.x1 : p.x;
          const qz = p.z < s.z0 ? s.z0 : p.z > s.z1 ? s.z1 : p.z;
          const dx = p.x - qx, dz = p.z - qz, d2 = dx * dx + dz * dz;
          if (d2 >= r * r) continue;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2), k = (r - d) / d;
            p.x += dx * k; p.z += dz * k;
          } else {
            const l = p.x - s.x0, rt = s.x1 - p.x, t = p.z - s.z0, b = s.z1 - p.z;
            const m = Math.min(l, rt, t, b);
            if (m === l) p.x = s.x0 - r; else if (m === rt) p.x = s.x1 + r; else if (m === t) p.z = s.z0 - r; else p.z = s.z1 + r;
          }
          moved = hit = true;
        } else if (s.t === 1) {
          const dx = p.x - s.cx, dz = p.z - s.cz;
          const lx = dx * s.c - dz * s.s, lz = dx * s.s + dz * s.c;
          const qx = Math.max(-s.hx, Math.min(s.hx, lx)), qz = Math.max(-s.hz, Math.min(s.hz, lz));
          let ex = lx - qx, ez = lz - qz;
          const d2 = ex * ex + ez * ez;
          if (d2 >= r * r) continue;
          let nlx, nlz;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2), k = (r - d) / d;
            nlx = lx + ex * k; nlz = lz + ez * k;
          } else {
            const l = lx + s.hx, rt = s.hx - lx, t = lz + s.hz, b = s.hz - lz;
            const m = Math.min(l, rt, t, b);
            nlx = lx; nlz = lz;
            if (m === l) nlx = -s.hx - r; else if (m === rt) nlx = s.hx + r; else if (m === t) nlz = -s.hz - r; else nlz = s.hz + r;
          }
          p.x = s.cx + nlx * s.c + nlz * s.s;
          p.z = s.cz - nlx * s.s + nlz * s.c;
          moved = hit = true;
        } else {
          const dx = p.x - s.cx, dz = p.z - s.cz, rr = r + s.r, d2 = dx * dx + dz * dz;
          if (d2 >= rr * rr) continue;
          if (d2 > 1e-10) {
            const d = Math.sqrt(d2), k = (rr - d) / d;
            p.x += dx * k; p.z += dz * k;
          } else { p.x += rr; }
          moved = hit = true;
        }
      }
      if (!moved) break;
    }
    return hit;
  }

  // Is a point inside any solid shape at height y?
  pointBlocked(x, z, y, ignoreDyn = true) {
    const list = this.query(x - 0.05, z - 0.05, x + 0.05, z + 0.05);
    for (const s of list) {
      if (ignoreDyn && s.dyn) continue;
      if (y < s.y0 || y > s.y1) continue;
      if (this.overlaps(s, x, z, 0.02)) return true;
    }
    return false;
  }

  // Line of sight between two points at height y (sampled).
  segmentBlocked(ax, az, bx, bz, y, stepLen = 0.4) {
    const dx = bx - ax, dz = bz - az;
    const len = Math.hypot(dx, dz);
    const n = Math.max(1, Math.ceil(len / stepLen));
    for (let i = 1; i < n; i++) {
      const t = i / n;
      if (this.pointBlocked(ax + dx * t, az + dz * t, y)) return true;
    }
    return false;
  }

  // Ray march in 3D (for interaction occlusion / projectiles). Returns distance or Infinity.
  rayDistance(ox, oy, oz, dx, dy, dz, maxDist, stepLen = 0.15) {
    for (let d = stepLen; d <= maxDist; d += stepLen) {
      const x = ox + dx * d, y = oy + dy * d, z = oz + dz * d;
      if (y < this.baseGround(x, z)) return d;
      if (this.pointBlocked(x, z, y)) return d;
    }
    return Infinity;
  }
}
