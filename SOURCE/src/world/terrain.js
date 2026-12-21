// Terrain: an analytic height function, a chunky flat-shaded mesh and a big
// hand-"painted" ground texture (roads with ruts, strip fields, gardens).
import * as THREE from 'three';
import { makeNoise2D, fbm, ridged, smoothstep, lerp } from '../engine/noise.js';
import { canvasTexture, makeCanvas, getTexture } from '../engine/textures.js';
import { RNG, hash2 } from '../engine/rng.js';
import { WORLD, ROADS, ZONES, SQUARE, riverZ, boundaryDist, roadAt, SUS, SUS_PATCH, MAKESHIFT, MAKESHIFT_TERRACE, QUARRY, QUARRY_EARTH, QUARRY_PATCH, FACTORY_POND, TUNNEL, TUNNEL_PATCH, TUNNEL_LID, IUGA, IUGA_PATCH, iugaOut } from './layout.js';

const N1 = makeNoise2D(101), N2 = makeNoise2D(202), N3 = makeNoise2D(303), N4 = makeNoise2D(404), N5 = makeNoise2D(505);

const HALF = WORLD.half;
const CELL = 4;
const N = Math.round((HALF * 2) / CELL);

// Height of the ground anywhere: the natural landscape, then the makeshift road
// to Borcanu de Sus, the terrace of the Combinatul with its access road, and the
// cutting in front of the tunnel, cut into it. (lid: the hill over the tunnel as it
// looks from outside, without the room the tunnel takes under it)
export function heightAt(x, z, lid = false) {
  let h = baseHeight(x, z);
  if (x >= SUS_PATCH.x0 - 8 && x <= SUS_PATCH.x1 + 8 && z >= SUS_PATCH.z0 - 8 && z <= SUS_PATCH.z1 + 8) {
    if (!carver) carver = buildCarver();
    h = carver(x, z, h);
  }
  const E = QUARRY_EARTH;
  if (x >= E.x0 && x <= E.x1 && z >= E.z0 && z <= E.z1) h = quarry(x, z, h);
  const TP = TUNNEL_PATCH;
  if (x > TP.x0 && x < TP.x1 && z > TP.z0 && z < TP.z1) h = tunnelEarth(x, z, h, lid);
  const IP = IUGA_PATCH;
  if (x > IP.x0 - 48 && x < IP.x1 + 48 && z > IP.z0 - 48 && z < IP.z1 + 48) h = iugaEarth(x, z, h);
  return h;
}

// ------------------------------------------------------------ the plateau of Mădălina Iuga
// A level floor in the mountains; round it the slope climbs to a ring of ridges (rim metres out),
// and beyond the ridges the mountain carries on as it was.
function iugaEarth(x, z, h) {
  const I = IUGA, e = iugaOut(x, z);
  if (e <= 0) return I.y + fbm(N2, x / 18, z / 18, 2) * 0.1;
  const ridge = I.y + I.ridge + fbm(N4, x / 26, z / 26, 3) * 9;
  if (e < I.rim) return lerp(I.y, ridge, smoothstep(0, I.rim, e));
  return lerp(ridge, h, smoothstep(I.rim, I.rim + 28, e));
}

// ------------------------------------------------------------ the tunnel
// In front of the mouth the slope is cut down to the road, between the two retaining
// walls; under the mountain the ground is cut away along the tunnel (it has a floor, walls
// and a vault of its own, and the hill over it is drawn again by a lid); and round the
// portal the hillside is made up to the top of the headwall, so the portal sits in the hill
// instead of standing in front of it.
function tunnelEarth(x, z, h, lid) {
  const T = TUNNEL, ax = Math.abs(x - T.x), floor = T.y - 0.02;
  if (z >= T.z && z <= T.z + 8) h = Math.max(h, T.y + T.top - 0.25 - 1.1 * Math.max(0, ax - T.head));
  if (lid) return h;
  if (z > T.z && z <= T.voidZ && ax <= T.foot) return floor;
  if (z >= T.cutZ && z <= T.z && ax <= T.wallX) return Math.min(h, floor);
  return h;
}

export function baseHeight(x, z) {
  // gentle rolling base
  let h = fbm(N1, x / 170, z / 170, 4) * 5.5 + fbm(N2, x / 38, z / 38, 2) * 0.7;
  // the forest to the north is hillier
  const north = smoothstep(-95, -175, z);
  h += north * (fbm(N3, x / 85, z / 85, 3) * 7 + 3);
  // the village sits on a polite flat ellipse
  const dv = Math.hypot(x / 1.18, (z - 22) / 1.05);
  const flat = smoothstep(178, 128, dv);
  h = lerp(h, 0.12 * fbm(N2, x / 25, z / 25, 2), flat);
  // monastery hill with plateau
  const dm = Math.hypot(x + 215, z + 68);
  h += 15.5 * smoothstep(96, 34, dm);
  h = lerp(h, 15.6, smoothstep(40, 30, dm));
  // radio mast hill
  h += 8.5 * smoothstep(58, 8, Math.hypot(x - 122, z + 110));
  // the hill with the table (title screen view)
  h += 6.2 * smoothstep(42, 7, Math.hypot(x + 82, z - 98));
  // Borcanu de Sus: a shelf of rock on cliffs, visible from everywhere
  const ds = Math.hypot(x - SUS.x, z - SUS.z);
  const shelf = SUS.y + fbm(N4, x / 30, z / 30, 2) * 0.35;
  h = Math.max(h, lerp(h, shelf, smoothstep(62, 41, ds)));
  // cave cliff (north-west)
  h += 26 * smoothstep(-280, -296, z) * smoothstep(70, 36, Math.abs(x + 150));
  // waterfall cliff (north-east) and its pond
  h += 22 * smoothstep(-264, -278, z) * smoothstep(52, 26, Math.abs(x - 208));
  const dp = Math.hypot(x - 206, z + 254);
  h = lerp(h, -2.2, smoothstep(13, 6, dp));
  // river channel
  const rz = riverZ(x);
  const dr = Math.abs(z - rz);
  h = lerp(h, -3.4, smoothstep(15, 5.5, dr));
  // south bank beyond river rises gently
  if (z > rz + 10) h += smoothstep(rz + 10, rz + 60, z) * 9;
  // mountains all around
  const bd = boundaryDist(x, z);
  // (inside the valley the river keeps a floor of its own: the foot of the southern
  // mountains starts behind it, not on top of it — it used to be buried there, and
  // the bridges stood on dry land)
  const inValley = smoothstep(330, 285, Math.abs(x));
  if (bd > -70) {
    const m = smoothstep(-70, 110, bd);
    const south = smoothstep(150, 240, z) * 0.55;
    const floor = 1 - 0.9 * smoothstep(32, 8, dr) * inValley;
    h += Math.pow(m, 1.35) * (95 + ridged(N5, x / 110, z / 110, 4) * 120) * (1 - south) * floor;
  }
  // the channel: eighty centimetres of water at the deepest, enough for geese, not for you
  if (inValley > 0) h = lerp(h, -1.9, smoothstep(15, 5.5, dr) * inValley);
  // the shelf is level; where the mountain leans over it, the mountain starts
  // again a little further back, as a ragged slope rather than a quarry wall
  if (ds < 72) {
    if (h > shelf) {
      const edge = 43.5 + 2.5 * fbm(N3, x / 13, z / 13, 2);
      h = lerp(h, shelf, smoothstep(edge + 24, edge, ds));
    } else if (ds < 48) h = lerp(h, shelf, smoothstep(47, 39, ds));
  }
  return h;
}

// ------------------------------------------------------------ the makeshift road
// Built once: the road resampled every metre, the ground-following part given
// smoothed heights that climb gently into the turning terrace, and a hash of
// its segments. carver(x, z, h) makes a level bench 5 m wide: an embankment where
// the road runs above the ground (a gentle shoulder, then a steep bank), cuttings
// where it runs below (65°); the highest fill and the deepest cut of all nearby
// segments win, so two stretches of road side by side share one slope.
let carver = null;
function buildCarver() {
  const src = MAKESHIFT;
  const dense = [];
  for (let i = 0; i < src.length - 1; i++) {
    const [ax, az, ay] = src[i], [bx, bz, by] = src[i + 1];
    const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az)));
    for (let k = 0; k < n; k++) {
      const t = k / n;
      dense.push([ax + (bx - ax) * t, az + (bz - az) * t, ay == null || by == null ? (ay == null ? null : ay) : ay + (by - ay) * t]);
    }
  }
  dense.push([...src[src.length - 1]]);
  const T = MAKESHIFT_TERRACE;
  // ground-following stretch: natural ground, smoothed, then a long, even climb into the terrace
  const g = dense.map(([x, z, y]) => (y == null ? baseHeight(x, z) : y));
  let iT = dense.findIndex((p) => p[2] != null);
  if (iT < 0) iT = dense.length;
  const sm = g.slice();
  for (let i = 0; i < iT; i++) {
    let sum = 0, n = 0;
    for (let k = -12; k <= 12; k++) { const j = i + k; if (j < 0 || j >= iT) continue; sum += g[j]; n++; }
    sm[i] = sum / n;
  }
  const ease = 72, i0 = iT - 1 - ease;
  const base = sm[Math.max(0, i0)];
  for (let i = 0; i < iT; i++) {
    if (i <= i0) { dense[i][2] = sm[i]; continue; }
    const t = (i - i0) / ease;
    dense[i][2] = base + (T.y - base) * (0.5 - 0.5 * Math.cos(Math.PI * t));
  }
  const segs = [];
  for (let i = 0; i < dense.length - 1; i++) segs.push([...dense[i], ...dense[i + 1]]);
  const CH = 8, R = 16;
  const grid = new Map();
  segs.forEach((sg, i) => {
    const x0 = Math.floor((Math.min(sg[0], sg[3]) - R) / CH), x1 = Math.floor((Math.max(sg[0], sg[3]) + R) / CH);
    const z0 = Math.floor((Math.min(sg[1], sg[4]) - R) / CH), z1 = Math.floor((Math.max(sg[1], sg[4]) + R) / CH);
    for (let cx = x0; cx <= x1; cx++) for (let cz = z0; cz <= z1; cz++) {
      const k = cx * 4096 + cz;
      let l = grid.get(k);
      if (!l) grid.set(k, (l = []));
      l.push(i);
    }
  });
  ROAD_PROFILE.length = 0;
  for (const p of dense) ROAD_PROFILE.push(p);
  const HW = 2.6, FILL = 0.9, BANK = 3.4, E1 = 4.5, CUT = 2.1;
  const drop = (e) => (e < E1 ? e * FILL : E1 * FILL + (e - E1) * BANK);
  return (x, z, h) => {
    let fill = -Infinity, cut = Infinity;
    const dt = Math.hypot(x - T.x, z - T.z);
    if (dt < T.r + 30) {
      const e = Math.max(0, dt - T.r);
      fill = T.y - drop(e); cut = T.y + e * CUT;
    }
    const list = grid.get(Math.floor(x / CH) * 4096 + Math.floor(z / CH));
    if (list) {
      for (const i of list) {
        const sg = segs[i];
        const dx = sg[3] - sg[0], dz = sg[4] - sg[1], l2 = dx * dx + dz * dz;
        let t = l2 > 0 ? ((x - sg[0]) * dx + (z - sg[1]) * dz) / l2 : 0;
        t = t < 0 ? 0 : t > 1 ? 1 : t;
        const d = Math.hypot(x - sg[0] - dx * t, z - sg[1] - dz * t);
        if (d > R) continue;
        const y = sg[2] + (sg[5] - sg[2]) * t, e = Math.max(0, d - HW);
        const f = y - drop(e), c = y + e * CUT;
        if (f > fill) fill = f;
        if (c < cut) cut = c;
      }
    }
    if (fill > h) h = fill;
    if (cut < h) h = cut;
    return h;
  };
}
// ------------------------------------------------------------ the Combinatul and its quarry
// The yard is levelled at the height of the village; around it, wherever the
// mountain is higher, the rock is cut back in benches: a face two metres wide
// rising eight, a bench four metres wide, six times, and then the bare rock up
// to the slope. The settling basin is a shallow bowl in the yard.
function quarryCut(e) {
  const Q = QUARRY, P = Q.face + Q.bench, k = Math.floor(e / P);
  if (k >= Q.benches) return Q.pad.y + Q.benches * Q.step + (e - Q.benches * P) * Q.rock + (e - Q.benches * P) ** 2 * 0.04;
  return Q.pad.y + Q.step * (k + Math.min(1, (e - k * P) / Q.face));
}
function quarry(x, z, h) {
  const R = QUARRY.pad;
  const ex = Math.max(R.x0 - x, 0, x - R.x1), ez = Math.max(R.z0 - z, 0, z - R.z1);
  const e = Math.hypot(ex, ez);
  if (e === 0) {
    const Pd = FACTORY_POND, q = Math.hypot((x - Pd.x) / Pd.rx, (z - Pd.z) / Pd.rz);
    return R.y - (q < 1.02 ? 0.4 * smoothstep(1.02, 0.9, q) : 0);
  }
  // outside the yard: the ground meets the yard gently where it is low, and is
  // quarried where it is high
  if (h < R.y) return lerp(R.y, h, smoothstep(0, 6, e));
  return Math.min(h, quarryCut(e));
}

// where the terrain is drawn finer than the 4 m grid
const FINE_PATCHES = [SUS_PATCH, QUARRY_PATCH, TUNNEL_PATCH, IUGA_PATCH];

// the makeshift road as [x, z, y] every metre (filled in when first needed)
export const ROAD_PROFILE = [];
export function makeshiftProfile() { if (!carver) carver = buildCarver(); return ROAD_PROFILE; }

export class Terrain {
  constructor() {
    this.heights = new Float32Array((N + 1) * (N + 1));
    this.mesh = null;
    this.splat = null;
    this.waterMeshes = [];
    this.group = new THREE.Group();
    this.group.name = 'terrain';
  }

  build(painters = []) {
    // heights
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        this.heights[j * (N + 1) + i] = heightAt(-HALF + i * CELL, -HALF + j * CELL);
      }
    }
    this.patches = FINE_PATCHES.map((P) => this.buildPatchHeights(P));
    this.patch = this.patches[0];
    this.splatCanvas = this.paintSplat(painters);
    this.splat = canvasTexture(this.splatCanvas, { repeat: false, nearest: false, mip: true });
    this.splat.wrapS = this.splat.wrapT = THREE.ClampToEdgeWrapping;
    this.splat.flipY = false; // canvas row 0 is the north edge (z = -splatHalf)
    this.splat.anisotropy = 8;
    this.detail = makeDetailTexture();

    // mesh
    const verts = new Float32Array((N + 1) * (N + 1) * 3);
    const uvs = new Float32Array((N + 1) * (N + 1) * 2);
    const SH = WORLD.splatHalf;
    for (let j = 0; j <= N; j++) {
      for (let i = 0; i <= N; i++) {
        const k = j * (N + 1) + i;
        const x = -HALF + i * CELL, z = -HALF + j * CELL;
        verts[k * 3] = x; verts[k * 3 + 1] = this.heights[k]; verts[k * 3 + 2] = z;
        uvs[k * 2] = (x + SH) / (SH * 2); uvs[k * 2 + 1] = (z + SH) / (SH * 2);
      }
    }
    const idx = new Uint32Array(N * N * 6);
    let p = 0;
    const PTS = this.patches;
    for (let j = 0; j < N; j++) {
      for (let i = 0; i < N; i++) {
        if (PTS.some((PT) => i >= PT.i0 && i < PT.i1 && j >= PT.j0 && j < PT.j1)) continue;   // a fine patch is drawn here
        const a = j * (N + 1) + i, b = a + 1, c = a + (N + 1), d = c + 1;
        idx[p++] = a; idx[p++] = c; idx[p++] = b;
        idx[p++] = b; idx[p++] = c; idx[p++] = d;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(new THREE.BufferAttribute(idx.subarray(0, p), 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const mat = new THREE.MeshLambertMaterial({ map: this.splat, flatShading: true });
    const detail = this.detail;
    mat.onBeforeCompile = (shader) => {
      shader.uniforms.detailMap = { value: detail };
      shader.fragmentShader = shader.fragmentShader
        .replace('#include <map_pars_fragment>', '#include <map_pars_fragment>\nuniform sampler2D detailMap;')
        .replace('#include <map_fragment>', '#include <map_fragment>\n  vec3 det = texture2D(detailMap, vMapUv * 300.0).rgb;\n  diffuseColor.rgb *= det * 2.0;');
    };
    mat.customProgramCacheKey = () => 'terrain-detail';
    this.mesh = new THREE.Mesh(g, mat);
    this.mesh.receiveShadow = true;
    this.mesh.name = 'ground';
    this.group.add(this.mesh);
    this.patchMeshes = this.patches.map((P, k) => this.buildPatchMesh(mat, P, ['ground-sus', 'ground-quarry', 'ground-tunnel', 'ground-iuga'][k]));
    for (const m of this.patchMeshes) this.group.add(m);
    this.patchMesh = this.patchMeshes[0];
    this.group.add(this.buildTunnelLid(mat));

    this.buildWater();
    this.buildRoads();
    return this.group;
  }

  // The fine terrain over Borcanu de Sus and its road, and over the Combinatul's
  // terrace and its road. A patch's border follows the coarse terrain exactly,
  // so the two meet without a seam; the coarse mesh leaves a hole for it.
  buildPatchHeights(P) {
    const nx = Math.round((P.x1 - P.x0) / P.step), nz = Math.round((P.z1 - P.z0) / P.step);
    const hs = new Float32Array((nx + 1) * (nz + 1));
    // (where two fine patches meet, and only fine terrain is round a border point, it keeps its fine height)
    const fine = (x, z) => FINE_PATCHES.some((Q) => x > Q.x0 && x < Q.x1 && z > Q.z0 && z < Q.z1);
    const shared = (x, z) => fine(x - 0.25, z - 0.25) && fine(x + 0.25, z - 0.25) && fine(x - 0.25, z + 0.25) && fine(x + 0.25, z + 0.25);
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const x = P.x0 + i * P.step, z = P.z0 + j * P.step;
        const edge = (i === 0 || j === 0 || i === nx || j === nz) && !shared(x, z);
        hs[j * (nx + 1) + i] = edge ? this.coarseHeight(x, z) : heightAt(x, z);
      }
    }
    // the coarse cells it replaces (its border lies on coarse grid lines)
    return {
      x0: P.x0, z0: P.z0, x1: P.x1, z1: P.z1, step: P.step, nx, nz, heights: hs,
      i0: Math.round((P.x0 + HALF) / CELL), i1: Math.round((P.x1 + HALF) / CELL), j0: Math.round((P.z0 + HALF) / CELL), j1: Math.round((P.z1 + HALF) / CELL),
    };
  }

  buildPatchMesh(mat, P, name) {
    const W = P.nx + 1, SH = WORLD.splatHalf;
    const verts = new Float32Array(W * (P.nz + 1) * 3), uvs = new Float32Array(W * (P.nz + 1) * 2);
    for (let j = 0; j <= P.nz; j++) {
      for (let i = 0; i <= P.nx; i++) {
        const k = j * W + i, x = P.x0 + i * P.step, z = P.z0 + j * P.step;
        verts[k * 3] = x; verts[k * 3 + 1] = P.heights[k]; verts[k * 3 + 2] = z;
        uvs[k * 2] = (x + SH) / (SH * 2); uvs[k * 2 + 1] = (z + SH) / (SH * 2);
      }
    }
    const idx = new Uint32Array(P.nx * P.nz * 6);
    let p = 0;
    for (let j = 0; j < P.nz; j++) {
      for (let i = 0; i < P.nx; i++) {
        const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
        idx[p++] = a; idx[p++] = c; idx[p++] = b;
        idx[p++] = b; idx[p++] = c; idx[p++] = d;
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(new THREE.BufferAttribute(idx, 1));
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.name = name;
    return m;
  }

  // The hill over the tunnel, drawn again over the room cut out for it: a 1 m lid whose
  // border is the fine terrain's own (its front edge stands behind the headwall).
  buildTunnelLid(mat) {
    const L = TUNNEL_LID, nx = L.x1 - L.x0, nz = L.z1 - L.z0, W = nx + 1, SH = WORLD.splatHalf;
    const verts = new Float32Array(W * (nz + 1) * 3), uvs = new Float32Array(W * (nz + 1) * 2);
    for (let j = 0; j <= nz; j++) {
      for (let i = 0; i <= nx; i++) {
        const k = j * W + i, x = L.x0 + i, z = L.z0 + j;
        verts[k * 3] = x; verts[k * 3 + 1] = heightAt(x, z, true); verts[k * 3 + 2] = z;
        uvs[k * 2] = (x + SH) / (SH * 2); uvs[k * 2 + 1] = (z + SH) / (SH * 2);
      }
    }
    const idx = [];
    for (let j = 0; j < nz; j++) {
      for (let i = 0; i < nx; i++) {
        const a = j * W + i, b = a + 1, c = a + W, d = c + 1;
        idx.push(a, c, b, b, c, d);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(verts, 3));
    g.setAttribute('uv', new THREE.BufferAttribute(uvs, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    g.computeBoundingSphere();
    const m = new THREE.Mesh(g, mat);
    m.receiveShadow = true;
    m.name = 'ground-tunnel-lid';
    return m;
  }

  // the coarse terrain as first computed (used for the border of the fine patch)
  coarseHeight(x, z) {
    const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL;
    const i = Math.min(N - 1, Math.max(0, Math.floor(gx))), j = Math.min(N - 1, Math.max(0, Math.floor(gz)));
    const fx = gx - i, fz = gz - j;
    const H = this.heights, W = N + 1;
    const ha = H[j * W + i], hb = H[j * W + i + 1], hc = H[(j + 1) * W + i], hd = H[(j + 1) * W + i + 1];
    if (fx + fz <= 1) return ha + (hb - ha) * fx + (hc - ha) * fz;
    return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
  }

  getHeight(x, z) {
    const PS = this.patches;
    if (PS) {
      for (let k = 0; k < PS.length; k++) {
        const P = PS[k];
        if (x < P.x0 || x > P.x1 || z < P.z0 || z > P.z1) continue;
        const gx = (x - P.x0) / P.step, gz = (z - P.z0) / P.step;
        const i = Math.min(P.nx - 1, Math.floor(gx)), j = Math.min(P.nz - 1, Math.floor(gz));
        const fx = gx - i, fz = gz - j;
        const H = P.heights, W = P.nx + 1;
        const ha = H[j * W + i], hb = H[j * W + i + 1], hc = H[(j + 1) * W + i], hd = H[(j + 1) * W + i + 1];
        if (fx + fz <= 1) return ha + (hb - ha) * fx + (hc - ha) * fz;
        return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
      }
    }
    const gx = (x + HALF) / CELL, gz = (z + HALF) / CELL;
    const i = Math.floor(gx), j = Math.floor(gz);
    if (i < 0 || j < 0 || i >= N || j >= N) return heightAt(x, z);
    const fx = gx - i, fz = gz - j;
    const H = this.heights, W = N + 1;
    const ha = H[j * W + i], hb = H[j * W + i + 1], hc = H[(j + 1) * W + i], hd = H[(j + 1) * W + i + 1];
    if (fx + fz <= 1) return ha + (hb - ha) * fx + (hc - ha) * fz;
    return hd + (hc - hd) * (1 - fx) + (hb - hd) * (1 - fz);
  }

  slopeAt(x, z) {
    const e = 0.6;
    const dx = this.getHeight(x + e, z) - this.getHeight(x - e, z);
    const dz = this.getHeight(x, z + e) - this.getHeight(x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  surfaceAt(x, z) {
    if (Math.abs(x) < SQUARE.half && Math.abs(z) < SQUARE.half) return 'stone';
    const r = roadAt(x, z);
    if (r) return r.type === 'asphalt' ? 'asphalt' : r.type === 'mud' ? 'mud' : 'dirt';
    if (z < -130) return 'forest';
    return 'grass';
  }

  // ------------------------------------------------------------ painting
  paintSplat(painters) {
    const RES = 2048, SH = WORLD.splatHalf;
    const S = RES / (SH * 2);
    const c = makeCanvas(RES, RES);
    const ctx = c.getContext('2d');

    // 1) base colour from height/slope/region at low resolution
    const LOW = 512;
    const low = makeCanvas(LOW, LOW);
    const lctx = low.getContext('2d');
    const img = lctx.createImageData(LOW, LOW);
    const d = img.data;
    for (let y = 0; y < LOW; y++) {
      for (let x = 0; x < LOW; x++) {
        const wx = -SH + (x + 0.5) * (SH * 2 / LOW), wz = -SH + (y + 0.5) * (SH * 2 / LOW);
        // (the hill as it looks: over the tunnel, the lid's heights, not the room under them)
        const h = heightAt(wx, wz, true);
        const e = 1.6;
        const sl = Math.hypot(heightAt(wx + e, wz, true) - heightAt(wx - e, wz, true), heightAt(wx, wz + e, true) - heightAt(wx, wz - e, true)) / (2 * e);
        const n = fbm(N2, wx / 22, wz / 22, 3), n2 = fbm(N3, wx / 70, wz / 70, 2);
        // meadow
        let r = 92 + n * 18 + n2 * 14, g = 122 + n * 20 + n2 * 10, b = 54 + n * 8;
        // dry patches
        const dry = smoothstep(0.15, 0.45, fbm(N4, wx / 45, wz / 45, 2));
        r = lerp(r, 140, dry * 0.45); g = lerp(g, 138, dry * 0.35); b = lerp(b, 72, dry * 0.4);
        // forest floor
        const forest = smoothstep(-118, -150, wz) * (1 - smoothstep(-300, -330, wz));
        r = lerp(r, 72 + n * 14, forest * 0.85); g = lerp(g, 84 + n * 12, forest * 0.85); b = lerp(b, 44, forest * 0.85);
        // river banks
        const dr = Math.abs(wz - riverZ(wx));
        const bank = smoothstep(18, 8, dr);
        r = lerp(r, 112, bank); g = lerp(g, 98, bank); b = lerp(b, 70, bank);
        // rock on steep slopes and high places
        const rock = Math.max(smoothstep(0.55, 1.0, sl), smoothstep(60, 95, h) * 0.8);
        r = lerp(r, 118 + n * 16, rock); g = lerp(g, 114 + n * 14, rock); b = lerp(b, 104 + n * 10, rock);
        // snow
        const snow = smoothstep(120, 150, h) * (1 - smoothstep(0.9, 1.4, sl) * 0.5);
        r = lerp(r, 232, snow); g = lerp(g, 236, snow); b = lerp(b, 242, snow);
        const k = (y * LOW + x) * 4;
        d[k] = r; d[k + 1] = g; d[k + 2] = b; d[k + 3] = 255;
      }
    }
    lctx.putImageData(img, 0, 0);
    ctx.imageSmoothingEnabled = true;
    ctx.drawImage(low, 0, 0, RES, RES);

    // world-space drawing helpers
    ctx.save();
    ctx.translate(RES / 2, RES / 2);
    ctx.scale(S, S);
    const rng = new RNG(77);

    const rect = (x0, z0, x1, z1, col) => { ctx.fillStyle = col; ctx.fillRect(x0, z0, x1 - x0, z1 - z0); };

    for (const zn of ZONES) {
      const [x0, z0, x1, z1] = zn.rect;
      const w = x1 - x0, h = z1 - z0;
      switch (zn.kind) {
        case 'field_plow': {
          rect(x0, z0, x1, z1, '#6a4e34');
          ctx.fillStyle = 'rgba(40,28,18,0.45)';
          for (let x = x0 + 0.6; x < x1; x += 1.3) ctx.fillRect(x, z0, 0.45, h);
          break;
        }
        case 'field_wheat': {
          rect(x0, z0, x1, z1, '#c2a656');
          ctx.fillStyle = 'rgba(150,120,50,0.5)';
          for (let x = x0; x < x1; x += 0.9) ctx.fillRect(x, z0, 0.3, h);
          break;
        }
        case 'field_corn':
        case 'field_sunflower':
        case 'field_potato': {
          rect(x0, z0, x1, z1, '#5b4632');
          ctx.fillStyle = zn.kind === 'field_potato' ? '#4f7036' : '#5f803c';
          for (let x = x0 + 0.5; x < x1; x += 1.2) ctx.fillRect(x, z0, 0.6, h);
          break;
        }
        case 'field_fallow': {
          ctx.fillStyle = 'rgba(150,140,80,0.5)'; ctx.fillRect(x0, z0, w, h);
          break;
        }
        case 'garden': {
          rect(x0, z0, x1, z1, '#55402c');
          ctx.fillStyle = '#466e30';
          for (let zz = z0 + 0.6; zz < z1; zz += 1.4) for (let xx = x0 + 0.5; xx < x1; xx += 0.9) ctx.fillRect(xx, zz, 0.55, 0.55);
          break;
        }
        case 'orchard': {
          ctx.fillStyle = 'rgba(70,95,40,0.35)'; ctx.fillRect(x0, z0, w, h);
          break;
        }
        case 'cemetery': {
          ctx.fillStyle = 'rgba(60,80,40,0.5)'; ctx.fillRect(x0, z0, w, h);
          break;
        }
        case 'concrete': {
          rect(x0, z0, x1, z1, '#8d8b84');
          ctx.strokeStyle = 'rgba(60,60,58,0.6)'; ctx.lineWidth = 0.15;
          for (let x = x0; x < x1; x += 6) { ctx.beginPath(); ctx.moveTo(x, z0); ctx.lineTo(x, z1); ctx.stroke(); }
          for (let zz = z0; zz < z1; zz += 6) { ctx.beginPath(); ctx.moveTo(x0, zz); ctx.lineTo(x1, zz); ctx.stroke(); }
          for (let i = 0; i < 160; i++) {
            ctx.fillStyle = rng.chance(0.5) ? 'rgba(90,110,50,0.6)' : 'rgba(70,65,55,0.5)';
            ctx.fillRect(rng.range(x0, x1), rng.range(z0, z1), rng.range(0.5, 3), rng.range(0.3, 1.5));
          }
          break;
        }
        case 'mud': {
          ctx.fillStyle = '#4c4632'; ctx.beginPath(); ctx.ellipse((x0 + x1) / 2, (z0 + z1) / 2, w / 2, h / 2, 0, 0, Math.PI * 2); ctx.fill();
          break;
        }
      }
    }

    // custom painters (yards etc.)
    for (const fn of painters) fn(ctx, rng);

    // roads
    ctx.lineCap = 'round'; ctx.lineJoin = 'round';
    const stroke = (pts, w, col) => {
      ctx.strokeStyle = col; ctx.lineWidth = w;
      ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
      for (let i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
      ctx.stroke();
    };
    // asphalt in two passes, so that one road's dusty shoulder never paints over another's tarmac
    for (const r of ROADS) if (r.type === 'asphalt') stroke(r.pts, r.w + 2.2, '#86775a');
    for (const r of ROADS) if (r.type === 'asphalt') stroke(r.pts, r.w, '#55565a');
    for (const r of ROADS) {
      if (r.type === 'asphalt') {
        // (painted above)
      } else if (r.type === 'dirt') {
        stroke(r.pts, r.w + 1.0, 'rgba(120,100,70,0.6)');
        stroke(r.pts, r.w, '#8a6f4c');
        // ruts and the grass strip in the middle
        const off = r.w * 0.22;
        for (const s of [-1, 1]) {
          const pts = offsetPolyline(r.pts, off * s);
          stroke(pts, 0.6, '#6c5539');
        }
        stroke(r.pts, 0.7, 'rgba(95,115,55,0.85)');
      } else if (r.type === 'gravel') {
        // crushed stone from the landslide, two ruts, and the odd plank over a hole
        stroke(r.pts, r.w + 1.2, 'rgba(112,102,86,0.65)');
        stroke(r.pts, r.w, '#8f8676');
        const dense = resamplePolyline(r.pts, 0.6);
        for (let i = 0; i < dense.length; i++) {
          const [x, z] = dense[i];
          for (let k = 0; k < 3; k++) {
            const a = rng.range(0, Math.PI * 2), d = rng.range(0, r.w * 0.48);
            ctx.fillStyle = rng.chance(0.5) ? 'rgba(70,64,56,0.55)' : 'rgba(170,162,146,0.55)';
            ctx.fillRect(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.22, 0.22);
          }
        }
        for (const sd of [-1, 1]) stroke(offsetPolyline(r.pts, r.w * 0.22 * sd), 0.5, 'rgba(96,86,72,0.85)');
      } else if (r.type === 'path') {
        stroke(r.pts, r.w, 'rgba(140,116,80,0.85)');
      } else if (r.type === 'mud') {
        stroke(r.pts, r.w, '#4a3a28');
        ctx.fillStyle = 'rgba(70,80,90,0.7)';
        ctx.beginPath(); ctx.ellipse(9, -96, 3.2, 1.6, 0.1, 0, Math.PI * 2); ctx.fill(); // the eternal puddle
      }
    }
    // the square
    ctx.fillStyle = '#7d776c';
    ctx.fillRect(-SQUARE.half - 1, -SQUARE.half - 1, SQUARE.half * 2 + 2, SQUARE.half * 2 + 2);
    ctx.restore();

    // 2) fine grain
    const fimg = ctx.getImageData(0, 0, RES, RES);
    const fd = fimg.data;
    for (let i = 0, p = 0; i < fd.length; i += 4, p++) {
      const x = p % RES, y = (p / RES) | 0;
      const g = (hash2(x, y, 3) - 0.5) * 9;
      fd[i] = Math.max(0, Math.min(255, fd[i] + g));
      fd[i + 1] = Math.max(0, Math.min(255, fd[i + 1] + g));
      fd[i + 2] = Math.max(0, Math.min(255, fd[i + 2] + g * 0.8));
    }
    ctx.putImageData(fimg, 0, 0);
    return c;
  }

  // ------------------------------------------------------------ water & roads
  buildWater() {
    const mat = new THREE.MeshLambertMaterial({ map: getTexture('water'), transparent: true, opacity: 0.88, color: 0xaacccc });
    mat.map = mat.map.clone(); mat.map.needsUpdate = true;
    mat.map.repeat.set(1 / 8, 1 / 8);
    this.waterMat = mat;
    // river strip
    const pts = [], uv = [], idx = [];
    const seg = 8, W = 22;
    let k = 0;
    for (let x = -HALF; x <= HALF; x += seg) {
      const z = riverZ(x);
      pts.push(x, WORLD.waterLevel, z - W, x, WORLD.waterLevel, z + W);
      uv.push(x, z - W, x, z + W);
      if (k > 0) { const a = (k - 1) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
      k++;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pts, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    g.setIndex(idx);
    g.computeVertexNormals();
    const river = new THREE.Mesh(g, mat);
    river.receiveShadow = true;
    this.group.add(river);
    this.waterMeshes.push(river);
    // waterfall pond
    const pond = new THREE.Mesh(new THREE.CircleGeometry(14, 14), mat);
    pond.rotation.x = -Math.PI / 2;
    pond.position.set(206, -0.6, -254);
    this.group.add(pond);
    this.waterMeshes.push(pond);
  }

  buildRoads() {
    const mat = new THREE.MeshLambertMaterial({ map: getTexture('asphalt'), polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
    for (const r of ROADS) {
      if (r.type !== 'asphalt') continue;
      const samples = resamplePolyline(r.pts, 2);
      const pos = [], uv = [], idx = [];
      let dist = 0;
      for (let i = 0; i < samples.length; i++) {
        const [x, z] = samples[i];
        const [px, pz] = samples[Math.max(0, i - 1)], [nx, nz] = samples[Math.min(samples.length - 1, i + 1)];
        let dx = nx - px, dz = nz - pz; const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
        const ox = -dz * r.w / 2, oz = dx * r.w / 2;
        if (i > 0) dist += Math.hypot(x - samples[i - 1][0], z - samples[i - 1][1]);
        // skip over the river: the bridge carries the road
        const lx = x + ox, lz = z + oz, rx = x - ox, rz = z - oz;
        pos.push(lx, this.getHeight(lx, lz) + 0.05, lz, rx, this.getHeight(rx, rz) + 0.05, rz);
        uv.push(0, dist / 4, r.w / 4, dist / 4);
        if (i > 0) {
          const midZ = (samples[i - 1][1] + z) / 2;
          const nearRiver = Math.abs(midZ - riverZ(x)) < 13;
          if (!nearRiver) { const a = (i - 1) * 2; idx.push(a, a + 1, a + 2, a + 2, a + 1, a + 3); }
        }
      }
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
      g.setIndex(idx);
      g.computeVertexNormals();
      const m = new THREE.Mesh(g, mat);
      m.receiveShadow = true;
      this.group.add(m);
    }
  }

  update(dt) {
    if (this.waterMat) {
      this.waterMat.map.offset.x += dt * 0.012;
      this.waterMat.map.offset.y += dt * 0.004;
    }
  }
}

// Fine grain multiplied over the smooth splat: little tufts, pebbles, crumbs.
function makeDetailTexture() {
  const c = makeCanvas(64, 64);
  const ctx = c.getContext('2d');
  const img = ctx.createImageData(64, 64);
  const rng = new RNG(919);
  for (let y = 0; y < 64; y++) {
    for (let x = 0; x < 64; x++) {
      const n = (hash2(x >> 1, y >> 1, 7) - 0.5) * 0.10 + (rng.next() - 0.5) * 0.10;
      const blade = ((x * 7 + y * 3) % 11 === 0) ? 0.05 : 0;
      const v = Math.round((0.5 + n + blade) * 255);
      const k = (y * 64 + x) * 4;
      img.data[k] = v; img.data[k + 1] = v; img.data[k + 2] = v; img.data[k + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvasTexture(c, { repeat: true, nearest: true, mip: true, srgb: false });
}

export function resamplePolyline(pts, step) {
  const out = [];
  for (let i = 0; i < pts.length - 1; i++) {
    const [ax, az] = pts[i], [bx, bz] = pts[i + 1];
    const l = Math.hypot(bx - ax, bz - az);
    const n = Math.max(1, Math.ceil(l / step));
    for (let k = 0; k < n; k++) out.push([ax + (bx - ax) * k / n, az + (bz - az) * k / n]);
  }
  out.push(pts[pts.length - 1]);
  return out;
}

export function offsetPolyline(pts, off) {
  return pts.map((p, i) => {
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)];
    let dx = b[0] - a[0], dz = b[1] - a[1];
    const l = Math.hypot(dx, dz) || 1; dx /= l; dz /= l;
    return [p[0] - dz * off, p[1] + dx * off];
  });
}
