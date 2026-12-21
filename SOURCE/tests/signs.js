// Signs that hang in the air: every sign put up by signAt (logged when the page is opened with
// globalThis.__signLog = [], e.g. from tests/shot.cjs with "init"), checked for something to
// hold it — a wall or a board behind it, a post or a table under it, a beam over it, a post
// beside it, or the ground right below. Those with none are reported. In the browser:
//   const S = await import('/tests/signs.js'); JSON.stringify(S.floating())
import * as THREE from 'three';
import { G } from '/src/game.js';
import { getMaterial, hasMaterial } from '/src/engine/materials.js';

const rc = new THREE.Raycaster();
const V = (a) => new THREE.Vector3().fromArray(a);

// the signs themselves (the atlas pages, the neon) hold nothing up
function signMaterials() {
  const set = new Set();
  for (let i = 0; i < 16; i++) { const k = i ? 'signs' + (i + 1) : 'signs'; if (hasMaterial(k)) set.add(getMaterial(k)); }
  if (hasMaterial('neonSigns')) set.add(getMaterial('neonSigns'));
  return set;
}
function solidMeshes(root) {
  const skip = signMaterials();
  const out = [];
  root.traverse((o) => { if (o.isMesh && o.visible && !skip.has(o.material)) out.push(o); });
  return out;
}

export function floating(cellId = 'exterior', o = {}) {
  const log = globalThis.__signLog || [];
  const cell = G.cells.get(cellId);
  if (!cell) return { error: 'no cell ' + cellId };
  const meshes = solidMeshes(cell.group);
  const hitAny = (from, dir, near, far) => {
    rc.set(from, dir); rc.near = 0; rc.far = far;
    for (const h of rc.intersectObjects(meshes, false)) {
      if (h.distance < near) continue;
      return h;
    }
    return null;
  };
  const out = [];
  let n = 0;
  for (const s of log) {
    if ((s.cell || '') !== cellId) continue;
    n++;
    const c = V(s.c), R = V(s.right).normalize(), U = V(s.up).normalize(), N = V(s.n).normalize();
    const hw = s.w / 2, hh = s.h / 2;
    const pt = (u, v) => c.clone().addScaledVector(R, u * hw).addScaledVector(U, v * hh);
    // the ground right under it
    const bottom = pt(0, -1);
    const gy = cell.exterior ? G.terrain.getHeight(bottom.x, bottom.z) : cell.col.groundAt(bottom.x, bottom.z, bottom.y + 0.1, 200, 400);
    if (Number.isFinite(gy) && bottom.y - gy < 0.35) continue;
    let held = false;
    // behind: past its own board, if it has one
    const near = s.back ? 0.045 : 0.011;
    for (const u of [-0.8, 0, 0.8]) for (const v of [-0.8, 0, 0.8]) {
      if (held) break;
      const from = pt(u, v).addScaledVector(N, 0.01);
      if (hitAny(from, N.clone().negate(), near, 0.5)) held = true;
    }
    // under it and over it: a post or a pole that goes past its edge (a sweep along the edge, a
    // little below it, at a few depths behind it), a table or a ledge it stands on, a beam
    const down = new THREE.Vector3(0, -1, 0), upv = new THREE.Vector3(0, 1, 0);
    for (const edge of [-1, 1]) {
      if (held) break;
      for (const dv of [0.03, 0.12]) {
        if (held) break;
        for (const back of [0.01, -0.01, -0.03, -0.05, -0.08, -0.12]) {
          const a = pt(-1.15, edge).addScaledVector(U, edge * dv).addScaledVector(N, back);
          if (hitAny(a, R, 0, hw * 2.3)) { held = true; break; }
        }
      }
    }
    for (let u = -1; u <= 1.001 && !held; u += 0.25) {
      for (const back of [0, -0.04, -0.08]) {
        const b = pt(u, -1).addScaledVector(N, back).addScaledVector(U, -0.004);
        if (hitAny(b, down, 0, 0.3)) { held = true; break; }
      }
    }
    // beside it: a post on either side
    for (const side of [-1, 1]) {
      if (held) break;
      for (const v of [-0.6, 0, 0.6]) {
        const e = pt(side, v).addScaledVector(R, side * 0.004);
        if (hitAny(e, R.clone().multiplyScalar(side), 0, 0.25)) { held = true; break; }
      }
    }
    if (!held) out.push({ text: s.text.replace(/\n/g, ' / ').slice(0, 60), style: s.style, at: s.c.map((k) => +k.toFixed(2)), w: s.w, h: s.h, above: Number.isFinite(gy) ? +(bottom.y - gy).toFixed(2) : null });
  }
  return { checked: n, floating: out };
}

// Posts and poles (thin upright boxes and cylinders, logged with globalThis.__postLog = []) whose
// foot stops above the ground: near a sign (within r metres), or anywhere with r = Infinity.
export function shortPosts(r = 4, lift = 0.06) {
  const log = globalThis.__postLog || [];
  const signs = (globalThis.__signLog || []).filter((s) => s.cell === 'exterior');
  const out = [];
  const meshes = solidMeshes(G.cells.get('exterior').group);
  const down = new THREE.Vector3(0, -1, 0);
  for (const p of log) {
    if (p.cell !== 'exterior') continue;
    const [x, y, z] = p.b;
    const gy = G.terrain.getHeight(x, z);
    if (y - gy <= lift) continue;
    const near = signs.filter((s) => Math.hypot(s.c[0] - x, s.c[2] - z) < r);
    if (r !== Infinity && !near.length) continue;
    // standing on something else (a deck, a wall, a step)? look straight down from its foot
    rc.set(new THREE.Vector3(x, y + 0.03, z), down); rc.near = 0.01; rc.far = Math.max(0.05, y - gy);
    if (rc.intersectObjects(meshes, false).length) continue;
    near.sort((a, b) => Math.hypot(a.c[0] - x, a.c[2] - z) - Math.hypot(b.c[0] - x, b.c[2] - z));
    out.push({ at: [+x.toFixed(2), +y.toFixed(2), +z.toFixed(2)], above: +(y - gy).toFixed(2), h: +p.h.toFixed(2), sign: r === Infinity ? undefined : near[0]?.text.replace(/\n/g, ' / ').slice(0, 40) });
  }
  return out;
}
