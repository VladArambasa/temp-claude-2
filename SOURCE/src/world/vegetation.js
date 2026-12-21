// Trees, bushes, grass and crops — all instanced, chunked for culling.
// Tree textures share one small atlas so each tree type costs one draw call.
import * as THREE from 'three';
import { G } from '../game.js';
import { GeoAccum, mat4, sphereGeo } from '../engine/geometry.js';
import { getTexture, makeCanvas, canvasTexture } from '../engine/textures.js';
import { RNG } from '../engine/rng.js';

let treeMat = null;
function treeMaterial() {
  if (treeMat) return treeMat;
  const c = makeCanvas(256, 64);
  const ctx = c.getContext('2d');
  ['bark', 'birch', 'leaves'].forEach((k, i) => {
    const img = getTexture(k).image;
    ctx.drawImage(img, i * 64, 0, 64, 64);
  });
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(192, 0, 64, 64);
  const t = canvasTexture(c, { repeat: false, nearest: true, mip: true });
  treeMat = new THREE.MeshLambertMaterial({ map: t, vertexColors: true });
  treeMat.name = 'trees';
  return treeMat;
}

const TILE = { bark: 0, birch: 1, leaves: 2, flat: 3 };
// Map a primitive's 0..1 UVs into one atlas tile (no wrapping: one stretch per primitive).
const uvTile = (k) => (u, v) => {
  const fu = Math.min(1, Math.max(0, u)), fv = Math.min(1, Math.max(0, v));
  return [(TILE[k] + 0.06 + fu * 0.88) / 4, 0.06 + fv * 0.88];
};
const FLAT = uvTile('flat');
const cylGeo = (rt, rb, h, seg) => new THREE.CylinderGeometry(rt, rb, h, seg, 1);
const coneGeo = (r, h, seg) => new THREE.ConeGeometry(r, h, seg, 1).toNonIndexed();

function jitterSphere(r, detail, rng, amt = 0.18) {
  const g = sphereGeo(r, detail);
  const p = g.attributes.position;
  const seen = new Map();
  for (let i = 0; i < p.count; i++) {
    const k = `${p.getX(i).toFixed(3)},${p.getY(i).toFixed(3)},${p.getZ(i).toFixed(3)}`;
    let f = seen.get(k);
    if (f === undefined) { f = 1 + (rng.next() - 0.5) * amt * 2; seen.set(k, f); }
    p.setXYZ(i, p.getX(i) * f, p.getY(i) * f, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

// a single-sided quad pair (front + back) whose normals point up, for foliage cards
function cardGeo(w, h, angles, yOff = 0) {
  const pos = [], uv = [], nor = [], col = [];
  for (const ang of angles) {
    const c = Math.cos(ang) * w / 2, s = Math.sin(ang) * w / 2;
    const A = [-c, yOff, -s], B = [c, yOff, s], Cc = [c, yOff + h, s], D = [-c, yOff + h, -s];
    const quads = [[A, B, Cc, D, [0, 0], [1, 0], [1, 1], [0, 1]], [B, A, D, Cc, [1, 0], [0, 0], [0, 1], [1, 1]]];
    for (const [a, b, cc, d, ua, ub, uc, ud] of quads) {
      for (const [P, U] of [[a, ua], [b, ub], [cc, uc], [a, ua], [cc, uc], [d, ud]]) { pos.push(...P); uv.push(...U); nor.push(0, 1, 0); col.push(1, 1, 1); }
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  return g;
}

function buildTemplates() {
  const rng = new RNG(31337);
  const R = () => rng.next();
  const T = {};
  const C = (h) => new THREE.Color(h);
  const crown = (a, geo, m, color, jit = 0.12) => a.add(geo, m, C(color), FLAT, jit, R);

  // pine
  let a = new GeoAccum();
  a.add(cylGeo(0.17, 0.3, 3.4, 6), mat4(0, 1.7, 0), C(0xffffff), uvTile('bark'));
  [[2.3, 3.2, 2.1], [1.85, 2.9, 3.9], [1.35, 2.5, 5.5], [0.8, 2.1, 7.0]].forEach(([r, h, y], i) => {
    crown(a, coneGeo(r, h, 7), mat4(0, y + h / 2, 0, i * 0.7), 0x2e5a36, 0.14);
  });
  T.pine = { geo: a.toGeometry(), trunk: 0.3, height: 9 };

  // spruce
  a = new GeoAccum();
  a.add(cylGeo(0.15, 0.26, 3, 6), mat4(0, 1.5, 0), C(0xffffff), uvTile('bark'));
  [[1.9, 2.6, 1.4], [1.6, 2.4, 2.9], [1.3, 2.2, 4.3], [1.0, 2.0, 5.6], [0.65, 1.8, 6.8], [0.35, 1.4, 7.9]].forEach(([r, h, y], i) => {
    crown(a, coneGeo(r, h, 6), mat4(0, y + h / 2, 0, i * 1.1), 0x264c30, 0.14);
  });
  T.spruce = { geo: a.toGeometry(), trunk: 0.26, height: 9.5 };

  // deciduous (oak / beech)
  a = new GeoAccum();
  a.add(cylGeo(0.24, 0.4, 3.6, 6), mat4(0, 1.8, 0), C(0xffffff), uvTile('bark'));
  a.add(cylGeo(0.1, 0.16, 1.8, 5), mat4(0.6, 3.6, 0.1, 0, 0, -0.7), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(2.5, 1, rng), mat4(0, 5.0, 0, 0, 0, 0, 1, 0.82, 1), 0x4f7c34);
  crown(a, jitterSphere(1.8, 0, rng), mat4(1.6, 4.3, 0.5), 0x5a853a);
  crown(a, jitterSphere(1.7, 0, rng), mat4(-1.4, 4.4, -0.6), 0x4a7430);
  crown(a, jitterSphere(1.5, 0, rng), mat4(0.2, 6.5, 0.3), 0x5d893c);
  T.oak = { geo: a.toGeometry(), trunk: 0.4, height: 8 };

  // birch
  a = new GeoAccum();
  a.add(cylGeo(0.11, 0.17, 6, 6), mat4(0, 3, 0, 0, 0, 0.04), C(0xffffff), uvTile('birch'));
  crown(a, jitterSphere(1.4, 0, rng), mat4(0.2, 5.3, 0, 0, 0, 0, 1, 1.4, 1), 0x7ca44a);
  crown(a, jitterSphere(1.1, 0, rng), mat4(-0.5, 6.7, 0.3, 0, 0, 0, 1, 1.3, 1), 0x88ae54);
  crown(a, jitterSphere(1.0, 0, rng), mat4(0.6, 4.4, -0.4), 0x749c42);
  T.birch = { geo: a.toGeometry(), trunk: 0.17, height: 8 };

  // plum (with plums)
  a = new GeoAccum();
  a.add(cylGeo(0.11, 0.17, 1.6, 5), mat4(0, 0.8, 0, 0, 0, 0.08), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(1.5, 0, rng), mat4(0.1, 2.5, 0, 0, 0, 0, 1.15, 0.85, 1.1), 0x56873c);
  crown(a, jitterSphere(1.0, 0, rng), mat4(-0.7, 2.3, 0.6), 0x5e8f40);
  for (let i = 0; i < 14; i++) {
    const th = rng.next() * Math.PI * 2, ph = rng.range(0.3, 2.2);
    a.add(sphereGeo(0.09, 0), mat4(Math.cos(th) * Math.sin(ph) * 1.55, 2.5 + Math.cos(ph) * 1.2, Math.sin(th) * Math.sin(ph) * 1.5), C(0x40255c), FLAT);
  }
  T.plum = { geo: a.toGeometry(), trunk: 0.17, height: 3.5 };

  // apple
  a = new GeoAccum();
  a.add(cylGeo(0.12, 0.18, 1.7, 5), mat4(0, 0.85, 0), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(1.7, 0, rng), mat4(0, 2.8, 0, 0, 0, 0, 1.1, 0.9, 1.1), 0x5e8e3e);
  for (let i = 0; i < 12; i++) {
    const th = rng.next() * Math.PI * 2, ph = rng.range(0.4, 2.0);
    a.add(sphereGeo(0.1, 0), mat4(Math.cos(th) * Math.sin(ph) * 1.8, 2.8 + Math.cos(ph) * 1.4, Math.sin(th) * Math.sin(ph) * 1.8), C(0xc8301e), FLAT);
  }
  T.apple = { geo: a.toGeometry(), trunk: 0.18, height: 4 };

  // walnut: big round shade tree in front of every respectable house
  a = new GeoAccum();
  a.add(cylGeo(0.3, 0.46, 3.0, 7), mat4(0, 1.5, 0), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(3.4, 1, rng), mat4(0, 5.2, 0, 0, 0, 0, 1.1, 0.72, 1.1), 0x4a7632);
  crown(a, jitterSphere(2.0, 0, rng), mat4(2.2, 4.4, 0.8), 0x527e36);
  crown(a, jitterSphere(2.0, 0, rng), mat4(-2.0, 4.6, -1.0), 0x46702e);
  T.walnut = { geo: a.toGeometry(), trunk: 0.46, height: 8 };

  // poplar
  a = new GeoAccum();
  a.add(cylGeo(0.16, 0.26, 3, 6), mat4(0, 1.5, 0), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(1.4, 1, rng, 0.12), mat4(0, 7.5, 0, 0, 0, 0, 1, 4.2, 1), 0x5c8c3e);
  T.poplar = { geo: a.toGeometry(), trunk: 0.26, height: 13 };

  // willow by the river
  a = new GeoAccum();
  a.add(cylGeo(0.3, 0.42, 2.8, 6), mat4(0, 1.4, 0, 0, 0, 0.15), C(0xffffff), uvTile('bark'));
  crown(a, jitterSphere(2.8, 1, rng), mat4(0.3, 4.4, 0, 0, 0, 0, 1.1, 0.6, 1.1), 0x80a252);
  crown(a, coneGeo(3.1, 3.2, 9), mat4(0.3, 2.6, 0, 0, Math.PI, 0), 0x8cac5c);
  T.willow = { geo: a.toGeometry(), trunk: 0.42, height: 6 };

  // bush
  a = new GeoAccum();
  crown(a, jitterSphere(0.9, 0, rng), mat4(0, 0.55, 0, 0, 0, 0, 1.2, 0.8, 1), 0x527e38);
  crown(a, jitterSphere(0.65, 0, rng), mat4(0.7, 0.45, 0.3), 0x5c883e);
  crown(a, jitterSphere(0.6, 0, rng), mat4(-0.6, 0.4, -0.2), 0x4a7232);
  T.bush = { geo: a.toGeometry(), trunk: 0, height: 1.2 };

  // dead tree
  a = new GeoAccum();
  a.add(cylGeo(0.12, 0.3, 5, 5), mat4(0, 2.5, 0), C(0xbbbbbb), uvTile('bark'));
  a.add(cylGeo(0.05, 0.1, 2.2, 4), mat4(0.7, 3.8, 0, 0, 0, -0.9), C(0xbbbbbb), uvTile('bark'));
  a.add(cylGeo(0.04, 0.08, 1.8, 4), mat4(-0.5, 4.3, 0.2, 0, 0.3, 0.8), C(0xbbbbbb), uvTile('bark'));
  T.dead = { geo: a.toGeometry(), trunk: 0.3, height: 5 };

  // grass tuft: crossed cards, lit from above on both faces
  T.grass = { geo: cardGeo(1, 1, [0, Math.PI / 2]) };

  // sunflower: stalk + one leaf + head card
  a = new GeoAccum();
  a.add(cylGeo(0.035, 0.045, 1.9, 3), mat4(0, 0.95, 0), C(0x6a9a3a), FLAT);
  a.add(sphereGeo(0.22, 0), mat4(0.12, 1.0, 0, 0, 0, 0, 1.3, 0.25, 0.8), C(0x5a8a32), FLAT, 0.1, R);
  T.sunStalk = { geo: a.toGeometry() };
  const head = cardGeo(0.62, 0.62, [0]);
  head.rotateY(Math.PI / 2);
  head.rotateX(-0.25);
  head.translate(0, 1.66, 0.12);
  T.sunHead = { geo: head };

  // corn plant
  a = new GeoAccum();
  a.add(cylGeo(0.03, 0.04, 2.1, 3), mat4(0, 1.05, 0), C(0x7aa040), FLAT);
  a.add(coneGeo(0.12, 1.4, 3), mat4(0, 1.3, 0, 0.4, 0, 0.0, 1.0, 1.0, 0.25), C(0x6e9a3c), FLAT, 0.1, R);
  a.add(coneGeo(0.12, 1.2, 3), mat4(0, 0.9, 0, 2.1, 0, 0.0, 1.0, 1.0, 0.25), C(0x74a040), FLAT, 0.1, R);
  T.corn = { geo: a.toGeometry() };

  return T;
}

const SMALL = new Set(['grass', 'flowers', 'sunHead', 'sunStalk', 'corn']);

export class Vegetation {
  constructor(cell) {
    this.cell = cell;
    this.T = buildTemplates();
    this.lists = new Map(); // key type|tile -> [matrices, colors]
    this.tile = 80;
    this.rng = new RNG(2024);
    this._spacing = new Map();
  }

  _push(type, x, y, z, rot, s, sy, color) {
    // small plants live in small tiles that are hidden at a distance; trees in big ones
    const tile = SMALL.has(type) ? 48 : 192;
    const tx = Math.floor(x / tile), tz = Math.floor(z / tile);
    const key = `${type}|${tx},${tz}`;
    let l = this.lists.get(key);
    if (!l) { l = { type, m: [], c: [], cx: (tx + 0.5) * tile, cz: (tz + 0.5) * tile }; this.lists.set(key, l); }
    l.m.push(mat4(x, y, z, rot, 0, 0, s, sy ?? s, s));
    l.c.push(color);
  }

  // occupancy for tree spacing
  _free(x, z, r) {
    const k = (Math.floor(x / 4) << 16) ^ (Math.floor(z / 4) & 0xffff);
    for (let dx = -1; dx <= 1; dx++) for (let dz = -1; dz <= 1; dz++) {
      const kk = (Math.floor(x / 4 + dx) << 16) ^ (Math.floor(z / 4 + dz) & 0xffff);
      const arr = this._spacing.get(kk);
      if (arr) for (const [ox, oz, orr] of arr) if (Math.hypot(ox - x, oz - z) < Math.max(r, orr)) return false;
    }
    let arr = this._spacing.get(k); if (!arr) { arr = []; this._spacing.set(k, arr); }
    arr.push([x, z, r]);
    return true;
  }

  tree(type, x, z, y, o = {}) {
    const t = this.T[type];
    if (!t) return;
    const s = o.s ?? this.rng.range(0.8, 1.2);
    const col = new THREE.Color(1, 1, 1);
    const hsl = { h: 0, s: 0, l: 0 };
    col.getHSL(hsl);
    col.setHSL(0.0, 0, 1);
    const v = this.rng.range(0.82, 1.12);
    col.setRGB(v * this.rng.range(0.92, 1.06), v, v * this.rng.range(0.9, 1.04));
    this._push(type, x, y - 0.1, z, o.rot ?? this.rng.next() * Math.PI * 2, s, s * (o.sy ?? this.rng.range(0.9, 1.15)), col);
    if (t.trunk > 0 && o.col !== false) this.cell.col.addCircle(x, z, t.trunk * s * 0.9, y - 1, y + t.height * s, 'tree');
  }

  // returns true if placed (respects spacing)
  tryTree(type, x, z, y, r = 2.5, o = {}) {
    if (!this._free(x, z, r)) return false;
    this.tree(type, x, z, y, o);
    return true;
  }

  grass(x, z, y, o = {}) {
    const s = o.s ?? this.rng.range(0.35, 0.7);
    const c = o.color ?? new THREE.Color().setRGB(this.rng.range(0.75, 1.05), this.rng.range(0.85, 1.1), this.rng.range(0.6, 0.85));
    this._push(o.flowers ? 'flowers' : 'grass', x, y, z, this.rng.next() * Math.PI, s, s * this.rng.range(0.8, 1.3), c);
  }

  crop(type, x, z, y, o = {}) {
    const s = o.s ?? this.rng.range(0.85, 1.1);
    const c = new THREE.Color().setRGB(this.rng.range(0.9, 1.05), this.rng.range(0.9, 1.05), this.rng.range(0.85, 1));
    const rot = o.rot ?? this.rng.range(-0.3, 0.3);
    if (type === 'sunflower') {
      this._push('sunStalk', x, y, z, rot, s, s, c);
      this._push('sunHead', x, y, z, rot, s, s, c);
    } else {
      this._push(type, x, y, z, this.rng.next() * 6, s, s, c);
    }
  }

  build(parent) {
    const mats = {
      tree: treeMaterial(),
      grass: new THREE.MeshLambertMaterial({ map: getTexture('grassBlade'), alphaTest: 0.45, vertexColors: true }),
      flowers: new THREE.MeshLambertMaterial({ map: getTexture('flowers'), alphaTest: 0.45, vertexColors: true }),
      sunHead: new THREE.MeshLambertMaterial({ map: getTexture('sunflowerFace'), alphaTest: 0.45, vertexColors: true }),
    };
    let count = 0;
    const smalls = [];
    for (const l of this.lists.values()) {
      const type = l.type;
      const tpl = type === 'flowers' ? this.T.grass : this.T[type];
      const mat = type === 'grass' ? mats.grass : type === 'flowers' ? mats.flowers : type === 'sunHead' ? mats.sunHead : mats.tree;
      const im = new THREE.InstancedMesh(tpl.geo, mat, l.m.length);
      for (let i = 0; i < l.m.length; i++) {
        im.setMatrixAt(i, l.m[i]);
        im.setColorAt(i, l.c[i]);
      }
      im.instanceMatrix.needsUpdate = true;
      if (im.instanceColor) im.instanceColor.needsUpdate = true;
      im.computeBoundingSphere();
      const small = type === 'grass' || type === 'flowers' || type === 'sunHead' || type === 'corn' || type === 'sunStalk';
      im.castShadow = !small;
      im.receiveShadow = true;
      im.name = 'veg:' + type;
      parent.add(im);
      if (small) smalls.push({ im, cx: l.cx, cz: l.cz, r2: (type === 'grass' || type === 'flowers' ? 115 : 270) ** 2 });
      count += l.m.length;
    }
    this.lists.clear();
    // distance culling for grass, flowers and crops (they vanish into the haze anyway)
    let t = 0;
    this.cell.updaters.push({
      update(dt) {
        t -= dt;
        if (t > 0) return;
        t = 0.25;
        const c = G.camera.position;
        for (const s of smalls) s.im.visible = (s.cx - c.x) ** 2 + (s.cz - c.z) ** 2 < s.r2;
      },
    });
    return count;
  }
}
