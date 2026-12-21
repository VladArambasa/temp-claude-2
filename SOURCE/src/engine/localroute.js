// LOCAL ROUTES. A villager whose straight line is blocked (a wheelbarrow, a fence, a
// heap of bricks) asks for a way round: a small A* over a grid laid down around the two
// ends, each square tested only when the search reaches it, and the result pulled tight
// into as few corners as will do. Moving things (villagers, geese, carts) are not part
// of the grid; the walking code steps round those by itself.
const STEP = 0.35;

// is there something solid for a body of radius r standing at (x, z) on y?
export function solidFor(col, x, z, y, r, ignore = null) {
  const list = col.query(x - r, z - r, x + r, z + r);
  for (let i = 0; i < list.length; i++) {
    const s = list[i];
    if (s.dyn || s === ignore || s.y1 <= y + 0.45 || s.y0 >= y + 1.6) continue;
    if (col.overlaps(s, x, z, r)) return true;
  }
  return false;
}
// the ground under a point: the terrain where there is terrain, else the floor we are on
function footY(col, x, z, y) {
  if (!col.groundFn) return y;
  const g = col.baseGround(x, z);
  return Math.abs(g - y) < 2.5 ? g : y;
}
export function clearLine(col, ax, az, bx, bz, y, r, ignore = null) {
  const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.2));
  for (let i = 1; i <= n; i++) {
    const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t;
    if (solidFor(col, x, z, footY(col, x, z, y), r, ignore)) return false;
  }
  return true;
}

// A way from `from` to `to` ({x, z}); returns the corners to walk through, the last one
// being `to` itself, or null when there is none within the window (or it is too big).
export function localRoute(col, from, to, o = {}) {
  const r = o.r ?? 0.3, y = o.y ?? from.y ?? 0, pad = o.pad ?? 5, maxN = o.max ?? 5000, ignore = o.ignore ?? null;
  const x0 = Math.min(from.x, to.x) - pad, z0 = Math.min(from.z, to.z) - pad;
  const W = Math.ceil((Math.max(from.x, to.x) + pad - x0) / STEP) + 1;
  const H = Math.ceil((Math.max(from.z, to.z) + pad - z0) / STEP) + 1;
  if (W * H > 60000) return null;
  const wx = (i) => x0 + i * STEP, wz = (j) => z0 + j * STEP;
  const state = new Uint8Array(W * H);          // 0 not tested, 1 free, 2 solid
  const free = (i, j) => {
    if (i < 0 || j < 0 || i >= W || j >= H) return false;
    const k = j * W + i;
    if (!state[k]) { const x = wx(i), z = wz(j); state[k] = solidFor(col, x, z, footY(col, x, z, y), r, ignore) ? 2 : 1; }
    return state[k] === 1;
  };
  const si = Math.round((from.x - x0) / STEP), sj = Math.round((from.z - z0) / STEP);
  let gi = Math.round((to.x - x0) / STEP), gj = Math.round((to.z - z0) / STEP);
  const reached = free(gi, gj);
  if (!reached) {
    // the goal square itself is in something: the nearest free square to it
    let best = null, bd = Infinity;
    for (let dj = -3; dj <= 3; dj++) for (let di = -3; di <= 3; di++) {
      if (!free(gi + di, gj + dj)) continue;
      const d = di * di + dj * dj;
      if (d < bd) { bd = d; best = [gi + di, gj + dj]; }
    }
    if (!best) return null;
    [gi, gj] = best;
  }
  const start = sj * W + si, goal = gj * W + gi;
  state[start] = 1;                                // where we stand is free, whatever the grid says
  const g = new Float32Array(W * H).fill(Infinity), came = new Int32Array(W * H).fill(-1);
  const closed = new Uint8Array(W * H);
  const heap = [];                                  // [f, k]
  const push = (f, k) => { heap.push([f, k]); let i = heap.length - 1; while (i > 0) { const p = (i - 1) >> 1; if (heap[p][0] <= heap[i][0]) break; [heap[p], heap[i]] = [heap[i], heap[p]]; i = p; } };
  const pop = () => { const top = heap[0], last = heap.pop(); if (heap.length) { heap[0] = last; let i = 0; for (;;) { const l = i * 2 + 1, rr = l + 1; let m = i; if (l < heap.length && heap[l][0] < heap[m][0]) m = l; if (rr < heap.length && heap[rr][0] < heap[m][0]) m = rr; if (m === i) break; [heap[m], heap[i]] = [heap[i], heap[m]]; i = m; } } return top; };
  const hEst = (i, j) => { const dx = Math.abs(i - gi), dz = Math.abs(j - gj); return (Math.max(dx, dz) + 0.414 * Math.min(dx, dz)); };
  g[start] = 0; push(hEst(si, sj), start);
  let n = 0, found = false;
  while (heap.length && n++ < maxN) {
    const [, k] = pop();
    if (closed[k]) continue;
    closed[k] = 1;
    if (k === goal) { found = true; break; }
    const i = k % W, j = (k - i) / W;
    for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) {
      if (!di && !dj) continue;
      const ni = i + di, nj = j + dj;
      if (!free(ni, nj)) continue;
      if (di && dj && (!free(i + di, j) || !free(i, j + dj))) continue;      // no cutting corners
      const nk = nj * W + ni;
      if (closed[nk]) continue;
      const ng = g[k] + (di && dj ? 1.414 : 1);
      if (ng < g[nk]) { g[nk] = ng; came[nk] = k; push(ng + hEst(ni, nj), nk); }
    }
  }
  if (!found) return null;
  const cells = [];
  for (let k = goal; k !== -1; k = came[k]) cells.push({ x: wx(k % W), z: wz((k - (k % W)) / W) });
  cells.reverse();
  cells[0] = { x: from.x, z: from.z };
  if (reached) cells[cells.length - 1] = { x: to.x, z: to.z };
  // pull it tight: from each corner, the farthest point still in plain view
  const out = [];
  let a = 0;
  while (a < cells.length - 1) {
    let b = cells.length - 1;
    while (b > a + 1 && !clearLine(col, cells[a].x, cells[a].z, cells[b].x, cells[b].z, y, r * 0.95, ignore)) b--;
    out.push(cells[b]);
    a = b;
  }
  out.reached = reached;           // false: the last corner is as near as one can stand to `to`
  return out;
}
// The corners to put in front of a path point: all but `to` itself.
export function detoursTo(route) {
  if (!route) return [];
  return (route.reached ? route.slice(0, -1) : route).map((p) => ({ x: p.x, z: p.z, wait: 0, detour: true }));
}
