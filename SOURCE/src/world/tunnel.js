// TUNELUL BORCANU (1974). South of the bridge the road to the town goes into the mountain. The
// tunnel collapses; the county empties it; it collapses again. It was emptied the Monday before you
// came — there is still a banner — and it collapsed again behind your bus (systems/cutscenes.js).
// Over the rubble, the county's rule (on a hand-painted sign in front of the heap): access
// forbidden, danger of collapse — except the Salvarea's stretcher. On your feet you are a pedestrian
// in a collapsed tunnel; on a stretcher you are a medical emergency. So the sick go out to the
// hospital in Cucuieții din Deal carried over the heap, and come back the same way (world/hospital.js);
// the county's crews come over it on foot and take the cars the county keeps on this side since
// the tunnel first fell (systems/services.js); and the bus that brought you is stuck on this side
// for good, and drives the ones who come back from the heap to the Autogara.
// The mouth faces north at the end of a short cutting between two retaining walls. layout.js has
// its numbers; terrain.js cuts the ground for it and draws the hill over it again.
import * as THREE from 'three';
import { G } from '../game.js';
import { signAt } from './props.js';
import { TUNNEL, inTunnelCut } from './layout.js';
import { buildPropGroup } from './propgroup.js';
import { Particles } from '../engine/particles.js';
import { getMaterial } from '../engine/materials.js';
import { RNG } from '../engine/rng.js';

const PI = Math.PI;
const T = TUNNEL;
const LINING = 8.6;          // how far in the lining is drawn: past it, darkness
const SHADES = [2.0, 3.6, 5.2, 6.8];   // veils of darkness, deeper and deeper (and black at the end)

// ---------------------------------------------------------------- the opening
// the vault, from the left springing over the crown to the right one (x across, y up from the road)
function vault(grow = 0, n = 16) {
  const hw = T.half + grow, rs = T.rise + grow, out = [];
  for (let i = 0; i <= n; i++) { const a = PI - (i / n) * PI; out.push([hw * Math.cos(a), T.spring + rs * Math.sin(a)]); }
  return out;
}
const shapeOf = (pts) => new THREE.Shape(pts.map(([x, y]) => new THREE.Vector2(x, y)));
function extrude(pts, depth, tm = 2.5) {
  const g = new THREE.ExtrudeGeometry(shapeOf(pts), { depth, bevelEnabled: false, curveSegments: 1, steps: 1 });
  const uv = g.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) / tm, uv.getY(i) / tm);
  return g;
}

// The portal, in a frame whose origin is the middle of the face at the level of the road, +z into
// the mountain: the headwall with its arch ring, pilasters and coping, the name, the lining of the
// first metres, the floor and the two walkways.
export function tunnelPortal(W) {
  const p = W.p, HW = T.head, TOP = T.top, hw = T.half;
  // the headwall: one slab with the opening let into it from below
  const wall = [[-HW, -0.6], [-hw, -0.6], ...vault(), [hw, -0.6], [HW, -0.6], [HW, TOP], [-HW, TOP]];
  p.geo('concrete', extrude(wall, T.thick), 0, 0, 0, { color: 0xb2ada2 });
  // the arch ring, standing proud of the face
  const ring = [[-hw - 0.5, 0], ...vault(0.5), [hw + 0.5, 0], [hw, 0], ...vault().reverse(), [-hw, 0]];
  p.geo('concrete', extrude(ring, 0.18), 0, 0, -0.18, { color: 0xc6c0b4 });
  // pilasters at the two ends, a string course under the coping, the coping
  for (const s of [-1, 1]) p.box('concrete', 0.8, TOP + 0.6, 0.14, s * (HW - 0.4), -0.6, -0.07, { color: 0xbcb6aa, tm: 2.5 });
  p.box('concrete', HW * 2, 0.22, 0.12, 0, TOP - 0.75, -0.06, { color: 0xbcb6aa, tm: 2.5, cast: false });
  p.box('concrete', HW * 2 + 0.4, 0.35, T.thick + 0.4, 0, TOP, T.thick / 2, { color: 0xa8a398, tm: 2.5 });
  // the name, in the concrete, and its date
  signAt(W, 'TUNELUL BORCANU\n1974', 'concreteLetters', 5.2, 1.15, 0, 8.2, -0.02, { px: 64, back: false, ry: PI });
  // the lining: the walls and vault of the first metres, darker the further in
  p.geo('concrete', liningGeo(), 0, 0, 0, { color: 0xffffff });
  // (the road's own asphalt stops short of the face — layout.js — and this carries it on in)
  p.box('asphalt', hw * 2, 0.06, LINING + 2.6, 0, -0.03, (LINING - 2.6) / 2, { tm: 4 });
  for (const s of [-1, 1]) {
    p.box('concrete', 0.55, 0.2, LINING, s * (hw - 0.275), 0, LINING / 2, { color: 0x8a867c, tm: 2.5 });
    p.box('paint', 0.05, 0.18, LINING, s * (hw - 0.57), 0.02, LINING / 2, { color: 0xd8d4c8, cast: false });   // the kerb, once white
  }
}

// the inside of the vault and walls, from the back of the headwall to the end of the lining, its
// colour fading towards black (per vertex)
function liningGeo() {
  const prof = [[-T.half, 0], ...vault(), [T.half, 0]];
  const pos = [], nor = [], uv = [], col = [];
  const zs = [];
  for (let z = T.thick - 0.05; z < LINING; z += 1.2) zs.push(z);
  zs.push(LINING);
  const shade = (z) => { const k = Math.min(1, Math.max(0, (z - T.thick) / (LINING - T.thick))); return 0.78 * (1 - k) ** 1.6 + 0.04; };
  let run = 0;
  for (let i = 0; i < prof.length - 1; i++) {
    const [ax, ay] = prof[i], [bx, by] = prof[i + 1];
    const dx = bx - ax, dy = by - ay, L = Math.hypot(dx, dy);
    const nx = dy / L, ny = -dx / L;          // the inward normal (see the winding below)
    for (let k = 0; k < zs.length - 1; k++) {
      const z0 = zs[k], z1 = zs[k + 1];
      // A0 B0 B1, A0 B1 A1: faces the inside of the tunnel
      const quad = [[ax, ay, z0, run], [bx, by, z0, run + L], [bx, by, z1, run + L], [ax, ay, z0, run], [bx, by, z1, run + L], [ax, ay, z1, run]];
      for (const [x, y, z, u] of quad) {
        pos.push(x, y, z); nor.push(nx, ny, 0); uv.push(u / 2.5, z / 2.5);
        const c = shade(z); col.push(c, c * 0.98, c * 0.95);
      }
    }
    run += L;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

// ---------------------------------------------------------------- the cutting
// The retaining walls along the cutting, in bays a metre long whose tops step down to the bridge
// with the hillside behind them, and the two signs on their ends.
function cuttingWalls(W) {
  const p = W.p, RL = T.y;
  for (const s of [-1, 1]) {
    const x0 = s * T.wallX, x1 = s * (T.wallX + 1.2), xm = (x0 + x1) / 2;
    let first = null;
    for (let z0 = T.z - 8; z0 < T.z - 0.01; z0 += 1) {
      const z1 = Math.min(T.z, z0 + 1);
      let top = RL + 0.9, low = RL;
      for (let z = z0; z <= z1 + 0.01; z += 0.25) {
        for (const x of [s * (T.wallX + 1), s * (T.wallX + 2)]) top = Math.max(top, W.ground(x, z) + 0.35);
        low = Math.min(low, W.ground(x1, z));
      }
      const y0 = low - 0.5;
      first ??= top;
      p.box('concrete', 1.2, top - y0, z1 - z0, xm, y0, (z0 + z1) / 2, { color: 0xaca79c, tm: 2.5 });
      p.box('concrete', 1.36, 0.12, z1 - z0 + 0.02, xm, top, (z0 + z1) / 2, { color: 0xbcb6aa, tm: 2.5, cast: false });
      W.cell.col.addBox(Math.min(x0, x1), y0, z0, Math.max(x0, x1), top + 0.12, z1);
    }
    // the sign on the end of each wall, towards the bridge, a hand below its top
    const zN = T.z - 8, yS = Math.min(RL + 1.25, first - 0.42);
    if (s < 0) signAt(W, 'ORAȘ 47 KM\nprin tunel', 'blue', 1.0, 0.5, xm, yS, zN - 0.02, { px: 48, back: false, ry: PI });
    else signAt(W, 'ATENȚIE!\nCĂDERI DE PIETRE', 'danger', 1.0, 0.5, xm, yS, zN - 0.02, { px: 48, back: false, ry: PI });
  }
}

// ---------------------------------------------------------------- darkness
// Veils of black across the opening, and a black wall where the lining ends: whatever is in the
// tunnel (a bus, say) comes out of the dark.
function darkness(cell) {
  const outline = [[-T.half, 0], ...vault(), [T.half, 0]];
  const g = new THREE.ShapeGeometry(shapeOf(outline));
  const meshes = [];
  for (const [i, z] of [...SHADES, LINING - 0.2].entries()) {
    const last = i === SHADES.length;
    const m = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: 0x000000, transparent: !last, opacity: last ? 1 : 0.3, depthWrite: last, side: THREE.DoubleSide }));
    m.position.set(T.x, T.y, T.z + z);
    m.renderOrder = 1;
    m.name = 'tunnel-dark';
    cell.group.add(m);
    meshes.push(m);
  }
  return meshes;
}

// ---------------------------------------------------------------- the county's rule, in front of the heap
// ACCES INTERZIS — PERICOL DE SURPARE — excepție: targa Salvării (front faces +Z)
export function ruleSign(W) {
  const q = W.p;
  for (const sx of [-0.62, 0.62]) q.box('wood', 0.08, 1.75, 0.08, sx, -0.25, 0, { color: 0x6a5038 });
  q.box('wood', 1.5, 0.86, 0.04, 0, 0.72, -0.03, { color: 0xe8e2d0 });
  signAt(W, 'ACCES INTERZIS\nPERICOL DE SURPARE\nexcepție: targa Salvării', 'handRed', 1.42, 0.78, 0, 1.15, 0.0, { px: 44, back: false });
}

// ---------------------------------------------------------------- the banner
// TUNEL REDESCHIS!, on two hooks over the arch. When the tunnel comes down, so does one end of it.
const BANNER = { w: 5.4, h: 0.8, top: 7.15, z: -0.1 };
function banner(cell) {
  const g = buildPropGroup((W) => {
    signAt(W, 'TUNEL REDESCHIS!', 'busBand', BANNER.w, BANNER.h, BANNER.w / 2, -BANNER.h / 2, 0, { px: 64, back: false });
    W.p.box('cloth', BANNER.w, BANNER.h, 0.01, BANNER.w / 2, -BANNER.h, -0.012, { color: 0xe8e4da, cast: false });
  }, { cast: false });
  // pivot: its eastern end (on the left, seen from the bridge); faces north
  g.position.set(T.x + BANNER.w / 2, T.y + BANNER.top, T.z + BANNER.z);
  g.rotation.y = PI;
  g.name = 'tunnel-banner';
  cell.group.add(g);
  return g;
}

// ---------------------------------------------------------------- the rubble
// The heap: from the vault down over the mouth and five metres out along the cutting, higher in
// the middle. lz: metres into the tunnel from the face (out in the cutting it is negative).
function heapTop(x, lz) {
  const side = 1.6 * (Math.abs(x) / 4.8) ** 2;
  if (lz >= 0) return Math.min(5.9, 5.2 + lz * 0.9) - side;
  return 5.2 + lz * 0.98 - side;
}
function rockGeo(kind) {
  const g = kind ? new THREE.DodecahedronGeometry(1, 0) : new THREE.IcosahedronGeometry(1, 0);
  const n = g.attributes.position.count;
  g.setAttribute('color', new THREE.Float32BufferAttribute(new Float32Array(n * 3).fill(1), 3));
  return g;
}
function makeRubble(cell) {
  const rng = new RNG(1974);
  const rocks = [];
  const add = (x, lz, r, o = {}) => {
    const y = Math.max(0, heapTop(x, lz)) - r * 0.32;
    const near = lz > -1.6;
    // where it comes from: off the vault inside, out of the mouth, or down off the hill over the headwall
    let from;
    if (near) from = [x * 0.85, Math.min(T.spring + T.rise - 0.6, y + 2.6), lz + 2.2 + rng.next() * 1.5];
    else if (rng.chance(0.35)) from = [x + rng.range(-1, 1), T.top + rng.range(1.2, 3.2), 0.7];
    else from = [x * 0.6, rng.range(2.8, 4.8), rng.range(1.2, 3.2)];
    const delay = o.delay ?? (near ? 0.25 + rng.next() * 0.8 : 0.8 + rng.next() * 1.5);
    rocks.push({
      kind: rng.chance(0.4) ? 1 : 0,
      at: new THREE.Vector3(T.x + x, T.y + y, T.z + lz), from: new THREE.Vector3(T.x + from[0], T.y + from[1], T.z + from[2]),
      q: new THREE.Quaternion().setFromEuler(new THREE.Euler(rng.range(0, 6), rng.range(0, 6), rng.range(0, 6))),
      spin: new THREE.Vector3(rng.range(-6, 6), rng.range(-4, 4), rng.range(-6, 6)),
      s: new THREE.Vector3(r * rng.range(1.05, 1.35), r * rng.range(0.7, 0.9), r * rng.range(0.95, 1.2)),
      delay, dur: 0.55 + rng.next() * 0.4,
      col: new THREE.Color(rng.pick([0x9a948a, 0x8e887e, 0xa49c90, 0x857a6c, 0x7a756e])).multiplyScalar(rng.range(0.9, 1.08)),
    });
  };
  for (let lz = -5.1; lz <= 1.3; lz += 0.82) {
    for (let x = -4.5; x <= 4.51; x += 0.86) {
      const jx = x + rng.range(-0.3, 0.3), jz = lz + rng.range(-0.25, 0.25);
      if (heapTop(jx, jz) < 0.12) continue;
      add(jx, jz, rng.range(0.3, 0.62));
    }
  }
  // boulders: a few big ones, out on the heap and at its foot
  for (const [x, lz, r] of [[-2.6, -3.9, 1.05], [1.9, -4.5, 0.9], [0.2, -2.6, 1.25], [3.4, -1.6, 0.95], [-3.5, -0.8, 1.1], [-0.9, -0.6, 1.0], [1.3, 0.5, 1.15]]) add(x, lz, r);
  const mats = getMaterial('rock');
  const meshes = [0, 1].map((k) => {
    const list = rocks.filter((r) => r.kind === k);
    const m = new THREE.InstancedMesh(rockGeo(k), mats, list.length);
    list.forEach((r, i) => { r.mesh = m; r.i = i; m.setColorAt(i, r.col); });
    m.castShadow = true; m.receiveShadow = true;
    m.frustumCulled = false;
    m.name = 'tunnel-rubble';
    cell.group.add(m);
    return m;
  });
  // under the rocks, the heap itself, so the gaps between them are earth and stone, not daylight
  const heap = new THREE.Mesh(heapGeo(), mats);
  heap.position.set(T.x, T.y, T.z);
  heap.castShadow = true; heap.receiveShadow = true;
  heap.name = 'tunnel-heap';
  cell.group.add(heap);
  return { rocks, meshes, heap };
}
function heapGeo() {
  const xs = [], zs = [];
  for (let x = -4.9; x <= 4.91; x += 0.7) xs.push(x);
  for (let z = -5.6; z <= 2.01; z += 0.6) zs.push(z);
  const W = xs.length, pos = [], col = [], uv = [], idx = [];
  const rng = new RNG(226);
  for (const z of zs) {
    for (const x of xs) {
      const y = Math.max(0, heapTop(x, z) - 0.3 + rng.range(-0.12, 0.12));
      pos.push(x, y, z); uv.push(x / 2, z / 2);
      const c = rng.range(0.34, 0.44); col.push(c, c * 0.96, c * 0.9);
    }
  }
  for (let j = 0; j < zs.length - 1; j++) {
    for (let i = 0; i < W - 1; i++) {
      const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setIndex(idx);
  const flat = g.toNonIndexed();
  flat.computeVertexNormals();
  return flat;
}

// ---------------------------------------------------------------- the tunnel, built
export function buildTunnel(W) {
  const p = W.p, cell = W.cell;
  p.push(T.x, T.y, T.z, 0);
  tunnelPortal(W);
  // the hooks of the banner
  for (const s of [-1, 1]) p.box('metal', 0.08, 0.12, 0.1, s * BANNER.w / 2, BANNER.top - 0.1, -0.05, { color: 0x5a5a5a, cast: false });
  p.pop();
  // the piers of the headwall
  for (const s of [-1, 1]) cell.col.addBox(Math.min(s * T.half, s * T.head), T.y - 0.6, T.z, Math.max(s * T.half, s * T.head), T.y + T.top, T.z + T.thick);
  cuttingWalls(W);
  darkness(cell);
  const flag = banner(cell);
  const R = makeRubble(cell);
  // in front of the heap, once it is down: the county's rule, painted by hand
  const rule = buildPropGroup((W2) => ruleSign(W2));
  rule.position.set(T.x + 2.7, T.y, T.z - 6.6);
  rule.rotation.y = PI;
  rule.name = 'tunnel-rule';
  cell.group.add(rule);
  // the heap blocks the cutting (and, when the tunnel is open, nothing does: it is a road)
  const blocks = [cell.col.addBox(T.x - T.wallX, T.y - 0.5, T.z - 5, T.x + T.wallX, T.y + 6, T.z + 2)];
  const dust = new Particles(520, { texture: 'puff', scale: 1 });
  cell.group.add(dust.points);

  const st = { state: 'collapsed', t: 99, shake: 0, told: -99 };
  const m4 = new THREE.Matrix4(), q = new THREE.Quaternion(), v = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler();
  const zero = new THREE.Matrix4().makeScale(0, 0, 0);
  function placeRocks(t) {
    for (const r of R.rocks) {
      const u = t === Infinity ? 1 : (t - r.delay) / r.dur;
      if (u <= 0) { r.mesh.setMatrixAt(r.i, zero); continue; }
      const k = Math.min(1, u);
      // falling: across at an even pace, down faster and faster; a little hop when it lands
      v.lerpVectors(r.from, r.at, k);
      v.y = r.from.y + (r.at.y - r.from.y) * k * k;
      if (u > 1 && u < 1.35) v.y += Math.sin((u - 1) / 0.35 * PI) * 0.12 * r.s.y;
      e.set(r.spin.x * (1 - k), r.spin.y * (1 - k), r.spin.z * (1 - k));
      q.setFromEuler(e).multiply(r.q);
      s.copy(r.s).multiplyScalar(Math.min(1, 0.4 + u * 2));
      m4.compose(v, q, s);
      r.mesh.setMatrixAt(r.i, m4);
    }
    for (const m of R.meshes) m.instanceMatrix.needsUpdate = true;
  }
  function setBanner(a) { flag.rotation.z = a; }
  function snap(state) {
    st.state = state;
    const open = state === 'open';
    for (const m of R.meshes) m.visible = !open;
    R.heap.visible = !open;
    R.heap.scale.y = 1;
    if (!open) placeRocks(Infinity);
    for (const b of blocks) b.on = !open;
    rule.visible = !open;
    setBanner(open ? 0 : -0.8);
    st.shake = 0;
  }
  snap('collapsed');

  // dust: out of the mouth, off the top of the headwall, and settling on the heap
  function puff(t, dt) {
    const night = G.sky?.state?.night ?? 0, sh = 1 - night * 0.65;
    const C = [0.68 * sh, 0.64 * sh, 0.58 * sh];
    const n = (rate) => { let k = rate * dt; let c = Math.floor(k); if (Math.random() < k - c) c++; return c; };
    if (t > 0.15 && t < 3.0) {
      for (let i = n(t < 1.4 ? 95 : 45); i > 0; i--) {
        dust.emit(T.x + (Math.random() - 0.5) * 6.8, T.y + 0.4 + Math.random() * 4.8, T.z - 0.2 + Math.random() * 0.6,
          (Math.random() - 0.5) * 2.4, 0.3 + Math.random() * 1.2, -(2.2 + Math.random() * 4.2),
          { life: 4.5 + Math.random() * 2.5, s0: 1.4, s1: 7.5, alpha: 0.5, color: C, drag: 0.55 });
      }
    }
    if (t > 0.9 && t < 2.2) {
      for (let i = n(26); i > 0; i--) {
        dust.emit(T.x + (Math.random() - 0.5) * 12, T.y + T.top + 0.2 + Math.random() * 1.5, T.z - 0.3 + Math.random(),
          (Math.random() - 0.5) * 0.8, -0.4 + Math.random() * 0.6, -(0.4 + Math.random() * 0.8),
          { life: 3.5 + Math.random() * 2, s0: 1.2, s1: 5, alpha: 0.4, color: C, drag: 0.4 });
      }
    }
    if (t > 1.5 && t < 6) {
      for (let i = n(14); i > 0; i--) {
        const x = (Math.random() - 0.5) * 9, lz = -Math.random() * 5;
        dust.emit(T.x + x, T.y + Math.max(0.3, heapTop(x, lz)) + 0.2, T.z + lz, (Math.random() - 0.5) * 0.5, 0.15 + Math.random() * 0.25, -(0.2 + Math.random() * 0.5),
          { life: 3 + Math.random() * 2, s0: 1, s1: 4, alpha: 0.3, color: C, drag: 0.3 });
      }
    }
  }

  cell.updaters.push({
    update(dt) {
      if (st.state === 'collapsing') {
        const t0 = st.t;
        st.t += dt;
        const t = st.t;
        placeRocks(t);
        { const k = Math.min(1, Math.max(0, (t - 0.6) / 2.4)); R.heap.scale.y = Math.max(0.02, k * k * (3 - 2 * k)); }
        const b = Math.max(0, t - 0.55);
        setBanner(b > 0 ? -0.8 * (1 - Math.exp(-3 * b) * Math.cos(6 * b)) : 0);
        st.shake = t < 0.2 ? t / 0.2 : Math.max(0, 1 - (t - 0.2) / 2.4);
        for (const [at, vol] of [[0.45, 0.7], [0.95, 0.6], [1.35, 0.8], [1.9, 0.5], [2.4, 0.35]]) if (t0 < at && t >= at) G.audio?.play('thud', vol);
        if (t > 0.6) for (const bk of blocks) bk.on = true;
        puff(t, dt);
        if (t > 3.8) { st.state = 'collapsed'; st.shake = 0; placeRocks(Infinity); R.heap.scale.y = 1; rule.visible = true; }
      } else if (st.state === 'collapsed' && st.t < 8) {
        st.t += dt;
        puff(st.t, dt);
      }
      if (dust.n || st.state === 'collapsing') dust.update(dt, null);
      // the tunnel is open only while a bus is coming through it (in a cutscene); otherwise it is down
      if (G.mode === 'play' && st.state === 'open') snap('collapsed');
      // walking up to the heap
      if (G.mode === 'play' && st.state === 'collapsed' && cell === G.cells.current) {
        const P = G.player.pos;
        if (inTunnelCut(P.x, P.z) && P.z > T.z - 6.2 && G.time - st.told > 14) {
          st.told = G.time;
          G.ui?.notify('The tunnel has collapsed again. They had only just emptied it: the banner is still up. Half of it. In front of the heap, a sign painted by hand: ACCES INTERZIS — PERICOL DE SURPARE — excepție: targa Salvării. Over the rubble, only stretchers: the sick go out to the hospital in town, lying down, and come back lying down. On your feet, you wait for the tunnel.');
        }
      }
    },
  });

  // the heap as it lies, as one plain mesh (for the exporter, which leaves instanced meshes out)
  function bakeRubble() {
    const pos = [], nor = [], col = [], uv = [];
    const M = new THREE.Matrix4(), N = new THREE.Matrix3(), c = new THREE.Color(), a = new THREE.Vector3();
    for (const m of R.meshes) {
      const g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry;
      const P = g.attributes.position, Nn = g.attributes.normal, U = g.attributes.uv;
      for (let i = 0; i < m.count; i++) {
        m.getMatrixAt(i, M); m.getColorAt(i, c); N.getNormalMatrix(M);
        for (let k = 0; k < P.count; k++) {
          a.fromBufferAttribute(P, k).applyMatrix4(M); pos.push(a.x, a.y, a.z);
          a.fromBufferAttribute(Nn, k).applyMatrix3(N).normalize(); nor.push(a.x, a.y, a.z);
          col.push(c.r, c.g, c.b); uv.push(U.getX(k), U.getY(k));
        }
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
    g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    const mesh = new THREE.Mesh(g, R.meshes[0].material);
    mesh.name = 'tunnel_rubble';
    return mesh;
  }

  G.tunnel = {
    bakeRubble,
    get state() { return st.state; },
    get shake() { return st.shake; },
    open() { dust.clear(); st.t = 99; snap('open'); },
    // the tunnel comes down: at once (loading, the title), or with dust and noise (behind a bus)
    collapse(animated = true) {
      if (!animated) { st.t = 99; dust.clear(); snap('collapsed'); return; }
      st.state = 'collapsing'; st.t = 0;
      for (const m of R.meshes) m.visible = true;
      R.heap.visible = true; R.heap.scale.y = 0.02;
      placeRocks(0);
      G.audio?.play('rockfall');
    },
  };
}

// ---------------------------------------------------------------- for the exporter (tools/export)
export const TUNNEL_EXPORTS = {
  buildings: [
    // (turned round, so that the face looks along +Z like every other model)
    ['tunel_borcanu_portal', (W) => { W.p.push(0, 0, 0, PI); tunnelPortal(W); W.p.pop(); }, 'Tunelul Borcanu (1974): the portal — headwall with the arch ring, pilasters, coping and the name — the lining of the first 8.6 m (darker inwards, per vertex), the floor and the walkways. The face looks along +Z and the tunnel runs back along -Z; the road is at the level of the bottom of the opening'],
  ],
};
