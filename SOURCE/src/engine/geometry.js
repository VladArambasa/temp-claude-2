// Geometry helpers: primitive factories with world-scaled UVs, a static batcher
// that merges everything per material and per spatial chunk, and a "Placer"
// with a transform stack so builders can work in local coordinates.
import * as THREE from 'three';
import { getMaterial } from './materials.js';

const _v = new THREE.Vector3();
const _n = new THREE.Vector3();
const _m3 = new THREE.Matrix3();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _s = new THREE.Vector3();
const _p = new THREE.Vector3();
const WHITE = new THREE.Color(1, 1, 1);

// ------------------------------------------------------------ factories

function scaleUV(geo, perVertex) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) {
    const [su, sv] = perVertex(i);
    uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  }
  uv.needsUpdate = true;
}

export function boxGeo(w, h, d, tm = 1) {
  const g = new THREE.BoxGeometry(w, h, d);
  // faces: +x, -x, +y, -y, +z, -z ; 4 verts each
  const dims = [[d, h], [d, h], [w, d], [w, d], [w, h], [w, h]];
  scaleUV(g, (i) => { const f = dims[(i / 4) | 0]; return [f[0] / tm, f[1] / tm]; });
  return g;
}

export function cylGeo(rt, rb, h, seg = 8, tm = 1, open = false) {
  const g = new THREE.CylinderGeometry(rt, rb, h, seg, 1, open);
  const circ = Math.PI * 2 * Math.max(rt, rb);
  scaleUV(g, () => [circ / tm, h / tm]);
  return g;
}

export function coneGeo(r, h, seg = 8, tm = 1) {
  const g = new THREE.ConeGeometry(r, h, seg, 1);
  const circ = Math.PI * 2 * r;
  scaleUV(g, () => [circ / tm, h / tm]);
  return g;
}

export function sphereGeo(r, detail = 0) {
  return new THREE.IcosahedronGeometry(r, detail);
}

export function planeGeo(w, h, tm = 1) {
  const g = new THREE.PlaneGeometry(w, h);
  scaleUV(g, () => [w / tm, h / tm]);
  return g;
}

// Build a non-indexed geometry from a list of triangles [[x,y,z],[..],[..]] with planar UVs.
export function trisGeo(tris, uvFn) {
  const pos = [], uv = [];
  for (const t of tris) {
    for (const p of t) {
      pos.push(p[0], p[1], p[2]);
      const u = uvFn ? uvFn(p) : [p[0], p[1]];
      uv.push(u[0], u[1]);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

// Gable-end triangle (wall piece under a gable roof), in the XY plane, facing +z.
export function gableGeo(w, h, tm = 1, thick = 0.2) {
  const hw = w / 2, t = thick / 2;
  const f = [[-hw, 0, t], [hw, 0, t], [0, h, t]];
  const b = [[hw, 0, -t], [-hw, 0, -t], [0, h, -t]];
  const tris = [f, b];
  // sloped sides
  tris.push([[-hw, 0, -t], [-hw, 0, t], [0, h, t]], [[-hw, 0, -t], [0, h, t], [0, h, -t]]);
  tris.push([[hw, 0, t], [hw, 0, -t], [0, h, -t]], [[hw, 0, t], [0, h, -t], [0, h, t]]);
  return trisGeo(tris, (p) => [(p[0] + hw) / tm, p[1] / tm]);
}

// Hip roof: eaves rectangle 2W x 2D at y=0, ridge along x at height h.
export function hipRoofGeo(W, D, h, tm = 1) {
  const R = Math.max(0, W - D);
  const A = [-W, 0, D], B = [W, 0, D], C = [W, 0, -D], Dd = [-W, 0, -D];
  const r1 = [-R, h, 0], r2 = [R, h, 0];
  const tris = [];
  const slope = Math.hypot(D, h);
  // front (+z)
  tris.push([A, B, r2], [A, r2, r1]);
  // back (-z)
  tris.push([C, Dd, r1], [C, r1, r2]);
  // sides
  tris.push([B, C, r2], [Dd, A, r1]);
  return trisGeo(tris, (p) => {
    const across = Math.abs(p[2]) > 1e-6 || Math.abs(Math.abs(p[0]) - W) > 1e-6 ? p[0] : p[2];
    return [across / tm, (1 - p[1] / h) * slope / tm];
  });
}

// Lathe from a 2D profile [[r,y],...]
export function latheGeo(profile, seg = 8) {
  const pts = profile.map(([r, y]) => new THREE.Vector2(r, y));
  return new THREE.LatheGeometry(pts, seg);
}

// ------------------------------------------------------------ batching

class GrowBuf {
  constructor(n = 3072) { this.a = new Float32Array(n); this.n = 0; }
  ensure(k) {
    if (this.n + k <= this.a.length) return;
    let cap = this.a.length * 2;
    while (cap < this.n + k) cap *= 2;
    const b = new Float32Array(cap); b.set(this.a.subarray(0, this.n)); this.a = b;
  }
  view() { return this.a.slice(0, this.n); }
}

class Bucket {
  constructor(mat, cast, recv) {
    this.mat = mat; this.cast = cast; this.recv = recv;
    this.pos = new GrowBuf(); this.nor = new GrowBuf(); this.uv = new GrowBuf(2048); this.col = new GrowBuf();
  }
}

// Append geometry `geo` transformed by `matrix` and tinted by `color` into arrays.
export function appendGeometry(target, geo, matrix, color = WHITE) {
  const P = geo.attributes.position, Nn = geo.attributes.normal, U = geo.attributes.uv, C = geo.attributes.color;
  const idx = geo.index;
  const count = idx ? idx.count : P.count;
  target.pos.ensure(count * 3); target.nor.ensure(count * 3); target.uv.ensure(count * 2); target.col.ensure(count * 3);
  _m3.getNormalMatrix(matrix);
  const pa = target.pos.a, na = target.nor.a, ua = target.uv.a, ca = target.col.a;
  let pi = target.pos.n, ui = target.uv.n;
  for (let k = 0; k < count; k++) {
    const i = idx ? idx.getX(k) : k;
    _v.fromBufferAttribute(P, i).applyMatrix4(matrix);
    pa[pi] = _v.x; pa[pi + 1] = _v.y; pa[pi + 2] = _v.z;
    if (Nn) { _n.fromBufferAttribute(Nn, i).applyMatrix3(_m3).normalize(); } else { _n.set(0, 1, 0); }
    na[pi] = _n.x; na[pi + 1] = _n.y; na[pi + 2] = _n.z;
    if (C) {
      ca[pi] = C.getX(i) * color.r; ca[pi + 1] = C.getY(i) * color.g; ca[pi + 2] = C.getZ(i) * color.b;
    } else {
      ca[pi] = color.r; ca[pi + 1] = color.g; ca[pi + 2] = color.b;
    }
    if (U) { ua[ui] = U.getX(i); ua[ui + 1] = U.getY(i); } else { ua[ui] = 0; ua[ui + 1] = 0; }
    pi += 3; ui += 2;
  }
  target.pos.n = pi; target.nor.n = pi; target.col.n = pi; target.uv.n = ui;
}

// Untextured vertex-coloured materials are identical; merge them into one bucket.
const ALIAS = { cloth: 'paint', metal: 'paint', skin: 'paint' };

export class Batch {
  constructor(chunk = 64) {
    this.chunk = chunk;
    this.buckets = new Map();
    this.triangles = 0;
  }
  add(geo, matKey, matrix, color, { cast = true, recv = true } = {}) {
    matKey = ALIAS[matKey] || matKey;
    _p.setFromMatrixPosition(matrix);
    const cx = Math.floor(_p.x / this.chunk), cz = Math.floor(_p.z / this.chunk);
    const key = `${matKey}|${cx},${cz}|${cast ? 1 : 0}${recv ? 1 : 0}`;
    let b = this.buckets.get(key);
    if (!b) { b = new Bucket(matKey, cast, recv); this.buckets.set(key, b); }
    appendGeometry(b, geo, matrix, color || WHITE);
  }
  build(parent) {
    const meshes = [];
    for (const b of this.buckets.values()) {
      if (b.pos.n === 0) continue;
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(b.pos.view(), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(b.nor.view(), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv.view(), 2));
      g.setAttribute('color', new THREE.BufferAttribute(b.col.view(), 3));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const mesh = new THREE.Mesh(g, getMaterial(b.mat));
      mesh.castShadow = b.cast;
      mesh.receiveShadow = b.recv;
      mesh.matrixAutoUpdate = false;
      mesh.updateMatrix();
      parent.add(mesh);
      meshes.push(mesh);
      this.triangles += b.pos.n / 9;
    }
    this.buckets.clear();
    return meshes;
  }
}

// Accumulates transformed geometry into one BufferGeometry (with colors).
export class GeoAccum {
  constructor() { this.pos = new GrowBuf(); this.nor = new GrowBuf(); this.uv = new GrowBuf(2048); this.col = new GrowBuf(); }
  add(geo, matrix, color, uvMap = null, faceJitter = 0, rand = Math.random) {
    const start = this.uv.n;
    const cstart = this.col.n;
    appendGeometry(this, geo, matrix || new THREE.Matrix4(), color ? (color.isColor ? color : new THREE.Color(color)) : WHITE);
    if (uvMap) {
      const a = this.uv.a;
      for (let i = start; i < this.uv.n; i += 2) { const r = uvMap(a[i], a[i + 1]); a[i] = r[0]; a[i + 1] = r[1]; }
    }
    if (faceJitter > 0) {
      const c = this.col.a;
      for (let i = cstart; i < this.col.n; i += 9) {
        const f = 1 + (rand() - 0.5) * 2 * faceJitter;
        for (let k = 0; k < 9; k++) c[i + k] *= f;
      }
    }
    geo.dispose();
    return this;
  }
  toGeometry() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(this.pos.view(), 3));
    g.setAttribute('normal', new THREE.BufferAttribute(this.nor.view(), 3));
    g.setAttribute('uv', new THREE.BufferAttribute(this.uv.view(), 2));
    g.setAttribute('color', new THREE.BufferAttribute(this.col.view(), 3));
    g.computeBoundingSphere();
    g.computeBoundingBox();
    return g;
  }
}

// Build one standalone mesh (or group of meshes per material) from parts.
// Used for dynamic objects (doors, items, NPC parts) that must move independently.
export class MeshBuilder {
  constructor() { this.buckets = new Map(); }
  add(geo, matKey, matrix, color) {
    let b = this.buckets.get(matKey);
    if (!b) { b = new Bucket(matKey, true, true); this.buckets.set(matKey, b); }
    appendGeometry(b, geo, matrix, color || WHITE);
  }
  // returns a Group (or single Mesh if only one material)
  build({ cast = true, recv = true } = {}) {
    const meshes = [];
    for (const b of this.buckets.values()) {
      const g = new THREE.BufferGeometry();
      g.setAttribute('position', new THREE.BufferAttribute(b.pos.view(), 3));
      g.setAttribute('normal', new THREE.BufferAttribute(b.nor.view(), 3));
      g.setAttribute('uv', new THREE.BufferAttribute(b.uv.view(), 2));
      g.setAttribute('color', new THREE.BufferAttribute(b.col.view(), 3));
      g.computeBoundingSphere();
      g.computeBoundingBox();
      const m = new THREE.Mesh(g, getMaterial(b.mat));
      m.castShadow = cast; m.receiveShadow = recv;
      meshes.push(m);
    }
    if (meshes.length === 1) return meshes[0];
    const grp = new THREE.Group();
    meshes.forEach((m) => grp.add(m));
    return grp;
  }
}

// ------------------------------------------------------------ placer

export function mat4(x = 0, y = 0, z = 0, ry = 0, rx = 0, rz = 0, sx = 1, sy = 1, sz = 1) {
  _e.set(rx, ry, rz, 'YXZ');
  _q.setFromEuler(_e);
  _p.set(x, y, z);
  _s.set(sx, sy, sz);
  return new THREE.Matrix4().compose(_p, _q, _s);
}

const toColor = (c) => (c === undefined || c === null ? null : c.isColor ? c : new THREE.Color(c));

/**
 * Placer: builders call p.push(x,y,z,ry) to enter an object's local frame and then
 * add primitives. Boxes and cylinders are bottom-anchored (y is the bottom).
 * `sink` (a Batch or MeshBuilder) receives geometry; `col` (CollisionWorld) receives colliders.
 */
export class Placer {
  constructor(sink, col = null) {
    this.sink = sink;
    this.col = col;
    this.stack = [new THREE.Matrix4()];
    this.rots = [0];
    this.cast = true;
  }
  top() { return this.stack[this.stack.length - 1]; }
  rot() { return this.rots[this.rots.length - 1]; }
  push(x = 0, y = 0, z = 0, ry = 0) {
    this.stack.push(this.top().clone().multiply(mat4(x, y, z, ry)));
    this.rots.push(this.rot() + ry);
    return this;
  }
  pop() { this.stack.pop(); this.rots.pop(); return this; }
  world(x, y, z, out = new THREE.Vector3()) { return out.set(x, y, z).applyMatrix4(this.top()); }

  _emit(geo, mat, local, o) {
    const m = this.top().clone().multiply(local);
    const color = toColor(o.color);
    this.sink.add(geo, mat, m, color, { cast: o.cast ?? this.cast, recv: o.recv ?? true });
    geo.dispose();
  }

  // Axis-aligned (in local frame) box; y is bottom.
  box(mat, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    // (tests/signs.js: posts and poles, to find the ones that stop short of the ground)
    if (globalThis.__postLog && w <= 0.22 && d <= 0.22 && h >= 0.9 && !o.rx && !o.rz) globalThis.__postLog.push({ b: this.world(x, y, z).toArray(), h, cell: this.cellId });
    const geo = boxGeo(w, h, d, o.tm ?? 1);
    const local = mat4(x, y + h / 2, z, o.ry || 0, o.rx || 0, o.rz || 0);
    this._emit(geo, mat, local, o);
    if (o.col && this.col) {
      const c = this.world(x, y + h / 2, z);
      this.col.addOBB(c.x, c.z, w / 2, d / 2, this.rot() + (o.ry || 0), c.y - h / 2, c.y + h / 2, o.colTag);
    }
    return this;
  }
  // Box anchored at its center (for rotated pieces like roof slopes).
  boxC(mat, w, h, d, x = 0, y = 0, z = 0, o = {}) {
    const geo = boxGeo(w, h, d, o.tm ?? 1);
    this._emit(geo, mat, mat4(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0), o);
    return this;
  }
  cyl(mat, rt, rb, h, x = 0, y = 0, z = 0, o = {}) {
    if (globalThis.__postLog && Math.max(rt, rb) <= 0.16 && h >= 0.9 && !o.rx && !o.rz) globalThis.__postLog.push({ b: this.world(x, y, z).toArray(), h, cell: this.cellId });
    const geo = cylGeo(rt, rb, h, o.seg ?? 8, o.tm ?? 1, o.open);
    this._emit(geo, mat, mat4(x, y + h / 2, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, 1, o.sz || 1), o);
    if (o.col && this.col) {
      const c = this.world(x, y, z);
      this.col.addCircle(c.x, c.z, Math.max(rt, rb) * (o.sx || 1), c.y, c.y + h, o.colTag);
    }
    return this;
  }
  // Cylinder anchored at center with arbitrary rotation (pipes, logs, axles).
  cylC(mat, rt, rb, h, x = 0, y = 0, z = 0, o = {}) {
    const geo = cylGeo(rt, rb, h, o.seg ?? 8, o.tm ?? 1, o.open);
    this._emit(geo, mat, mat4(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0), o);
    return this;
  }
  cone(mat, r, h, x = 0, y = 0, z = 0, o = {}) {
    const geo = coneGeo(r, h, o.seg ?? 8, o.tm ?? 1);
    this._emit(geo, mat, mat4(x, y + h / 2, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, 1, o.sz || 1), o);
    return this;
  }
  sphere(mat, r, x = 0, y = 0, z = 0, o = {}) {
    const geo = sphereGeo(r, o.detail ?? 0);
    this._emit(geo, mat, mat4(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, o.sy || 1, o.sz || 1), o);
    return this;
  }
  // Flat quad facing +z with 0..1 UVs, centered at (x,y,z).
  quad(mat, w, h, x = 0, y = 0, z = 0, o = {}) {
    const geo = new THREE.PlaneGeometry(w, h);
    if (o.uv) {
      const a = geo.attributes.uv;
      for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * o.uv[0], a.getY(i) * o.uv[1]);
    }
    this._emit(geo, mat, mat4(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0), o);
    return this;
  }
  geo(mat, geo, x = 0, y = 0, z = 0, o = {}) {
    this._emit(geo, mat, mat4(x, y, z, o.ry || 0, o.rx || 0, o.rz || 0, o.sx || 1, o.sy || 1, o.sz || 1), o);
    return this;
  }
  // Gable roof with ridge along local x. Body is w (x) by d (z), eaves at height y.
  gableRoof(mat, w, d, h, y, o = {}) {
    const oh = o.overhang ?? 0.45;
    const t = o.thick ?? 0.12;
    const ang = Math.atan2(h, d / 2);
    const run = d / 2 + oh;
    const slopeLen = run / Math.cos(ang);
    const W = w + oh * 2 + (o.extraW || 0);
    // centre of each slope: start at ridge (0,h) going down toward the eave
    for (const s of [1, -1]) {
      const cz = s * run / 2;
      const cy = y + h - (run / 2) * Math.tan(ang);
      this.boxC(mat, W, t, slopeLen + 0.08, 0, cy + t / 2, cz, { rx: s * ang, color: o.color, tm: o.tm ?? 2, cast: o.cast });
    }
    // ridge cap
    this.boxC(mat, W, 0.12, 0.22, 0, y + h + 0.06, 0, { color: o.ridgeColor ?? o.color, tm: 1, cast: false });
    return this;
  }
}
