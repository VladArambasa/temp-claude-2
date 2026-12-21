// Assembles the exterior cell: terrain, village, outlying areas, vegetation,
// cables, chimney smoke and the fake pools of lamplight on the road.
import * as THREE from 'three';
import { G } from '../game.js';
import { WorldCtx, buildCables } from './props.js';
import { Vegetation } from './vegetation.js';
import { buildVillage, paintYards } from './village.js';
import { signTextures } from './signs.js';
import { registerMaterial, getMaterial } from '../engine/materials.js';
import { Particles } from '../engine/particles.js';
import { getTexture } from '../engine/textures.js';
import { RNG } from '../engine/rng.js';
import { roadAt, boundaryDist, riverZ, SUS, inCeaunari, QUARRY, keepClear, inTunnelZone, inIugaZone } from './layout.js';

export const EXTRA_BUILDERS = [];   // other regions register here (forest, monastery, factory...)
export const EXTRA_PAINTERS = [];

export function setupSignMaterials() {
  const A = signTextures();
  registerMaterial('signs', new THREE.MeshLambertMaterial({ map: A.texture, vertexColors: true }));
  const neon = new THREE.MeshLambertMaterial({ map: A.neonTexture, emissiveMap: A.neonTexture, emissive: new THREE.Color(0xffffff), vertexColors: true });
  registerMaterial('neonSigns', neon, 'neon');
}

export async function buildExterior(cell, progress = async () => {}) {
  const terrain = G.terrain;
  setupSignMaterials();
  await progress(0.3, 'Se trasează drumurile…');
  cell.group.add(terrain.build([paintYards, ...EXTRA_PAINTERS]));
  const W = new WorldCtx(cell, terrain);
  const veg = new Vegetation(cell);
  await progress(0.42, 'Se construiesc casele…');
  buildVillage(W, veg);
  for (const b of EXTRA_BUILDERS) {
    await progress(0.5 + 0.2 * (EXTRA_BUILDERS.indexOf(b) / Math.max(1, EXTRA_BUILDERS.length)), b.msg || 'Se construiește…');
    b.fn(W, veg);
  }
  await progress(0.72, 'Se plantează pădurea…');
  scatterNature(W, veg);
  await progress(0.82, 'Se lipesc cărămizile…');
  W.batch.build(cell.group);
  veg.build(cell.group);
  buildCables(W, cell.group);
  signTextures();
  // chimney smoke
  const smoke = new Particles(700, { texture: 'puff', scale: 1 });
  cell.group.add(smoke.points);
  const sources = W.smoke.map((v) => ({ v, t: Math.random() * 2 }));
  const wind = new THREE.Vector3(0.35, 0, 0.15);
  cell.updaters.push({
    update(dt) {
      const cam = G.camera.position;
      const night = G.sky ? G.sky.state.night : 0;
      for (const s of sources) {
        s.t -= dt;
        if (s.t > 0) continue;
        s.t = 0.55 + Math.random() * 0.5;
        if (s.v.distanceToSquared(cam) > 170 * 170) continue;
        const shade = 0.75 - night * 0.5;
        smoke.emit(s.v.x, s.v.y, s.v.z, (Math.random() - 0.5) * 0.15, 0.7 + Math.random() * 0.3, (Math.random() - 0.5) * 0.15, { life: 6, s0: 0.9, s1: 3.8, alpha: 0.35, color: [shade, shade, shade * 1.02], drag: 0.15 });
      }
      smoke.update(dt, wind);
    },
  });
  // pools of lamplight on the ground (only when the street lamps work, only at night)
  if (W.pools.length) {
    const geos = [];
    for (const p of W.pools) {
      const g = new THREE.PlaneGeometry(9, 9);
      g.rotateX(-Math.PI / 2);
      g.translate(p.x, terrain.getHeight(p.x, p.z) + 0.08, p.z);
      geos.push(g);
    }
    const merged = mergePlanes(geos);
    const mat = new THREE.MeshBasicMaterial({ map: getTexture('lightPool'), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, opacity: 0, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -4 });
    const mesh = new THREE.Mesh(merged, mat);
    mesh.renderOrder = 2;
    cell.group.add(mesh);
    cell.updaters.push({ update() { const n = G.sky ? G.sky.state.night : 0; mat.opacity = G.flags.streetLights ? n * 0.85 : 0; mesh.visible = mat.opacity > 0.01; } });
  }
  W.veg = veg;
  return W;
}

function mergePlanes(geos) {
  let n = 0;
  const flat = geos.map((g) => g.toNonIndexed());
  for (const g of flat) n += g.attributes.position.count;
  const pos = new Float32Array(n * 3), uv = new Float32Array(n * 2);
  let o = 0;
  for (const g of flat) {
    pos.set(g.attributes.position.array, o * 3);
    uv.set(g.attributes.uv.array, o * 2);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  m.computeBoundingSphere();
  return m;
}

// Grass, flowers, bushes and stray trees across the meadows and mountainsides.
function scatterNature(W, veg) {
  const rng = new RNG(8080);
  const col = W.cell.col;
  const blocked = (x, z, r) => {
    const list = col.query(x - r, z - r, x + r, z + r);
    for (const s of list) if (col.overlaps(s, x, z, r)) return true;
    return false;
  };
  // grass tufts
  for (let i = 0; i < 13000; i++) {
    const x = rng.range(-300, 300), z = rng.range(-320, 236);
    if (Math.abs(x) < 20 && Math.abs(z) < 20) continue;
    if (roadAt(x, z) || inTunnelZone(x, z)) continue;
    if (inCeaunari(x, z, -6) && Math.abs(Math.sin(x * 12.9898 + z * 78.233)) < 0.8) continue;      // the Ceaunari's trampled ground (no rng: the rest of the meadow stays put)
    if (Math.abs(z - riverZ(x)) < 9) continue;
    if (boundaryDist(x, z) > -10) continue;
    // denser near the village, sparse in the forest
    const forest = z < -130;
    if (forest && rng.chance(0.5)) continue;
    if (blocked(x, z, 0.3)) continue;
    const y = W.ground(x, z);
    if (y > 40) continue;
    veg.grass(x, z, y, { flowers: !forest && rng.chance(0.09), color: forest ? new THREE.Color().setRGB(rng.range(0.55, 0.75), rng.range(0.7, 0.85), rng.range(0.45, 0.6)) : undefined });
  }
  // bushes along fences and field edges
  for (let i = 0; i < 700; i++) {
    const x = rng.range(-290, 290), z = rng.range(-120, 230);
    if (roadAt(x, z) || Math.abs(z - riverZ(x)) < 10 || boundaryDist(x, z) > -12) continue;
    if (inCeaunari(x, z, 2) || keepClear(x, z, 1) || inTunnelZone(x, z, 1)) continue;
    if (x > QUARRY.pad.x0 && x < QUARRY.pad.x1 + 6 && z > QUARRY.pad.z0 && z < QUARRY.pad.z1) continue;   // the Combinat plants its own
    if (blocked(x, z, 1.4)) continue;
    veg.tree('bush', x, z, W.ground(x, z), { s: rng.range(0.6, 1.2), col: false });
  }
  // willows along the river
  for (let x = -280; x < 280; x += rng.range(14, 30)) {
    for (const side of [-1, 1]) {
      if (rng.chance(0.45)) continue;
      const z = riverZ(x) + side * rng.range(11, 15);
      if (Math.abs(x) < 10 || Math.abs(x + 150) < 8) continue;
      veg.tryTree('willow', x, z, W.ground(x, z), 6, { s: rng.range(0.8, 1.1) });
    }
  }
  // scattered meadow trees
  for (let i = 0; i < 160; i++) {
    const x = rng.range(-285, 285), z = rng.range(-125, 225);
    if (Math.hypot(x, z - 20) < 150 && rng.chance(0.7)) continue;
    if (roadAt(x, z) || Math.abs(z - riverZ(x)) < 12 || boundaryDist(x, z) > -14) continue;
    if (inCeaunari(x, z, 4) || keepClear(x, z, 3)) continue;
    if (x > QUARRY.pad.x0 && x < QUARRY.pad.x1 + 6 && z > QUARRY.pad.z0 && z < QUARRY.pad.z1) continue;
    if (blocked(x, z, 3)) continue;
    veg.tryTree(rng.pick(['oak', 'walnut', 'birch', 'oak', 'plum']), x, z, W.ground(x, z), 7);
  }
  // conifers on the mountainsides (visual only)
  for (let i = 0; i < 1500; i++) {
    const x = rng.range(-420, 420), z = rng.range(-420, 420);
    const bd = boundaryDist(x, z);
    if (bd < -18 || bd > 110) continue;
    const y = W.ground(x, z);
    if (y > 115) continue;
    if (Math.hypot(x - SUS.x, z - SUS.z) < 47) continue;          // Borcanu de Sus keeps its view
    if (inTunnelZone(x, z, 2)) continue;                             // the tunnel: its walls, its heap, the hill drawn over it
    if (inIugaZone(x, z, 4)) continue;                               // the plateau of Mădălina Iuga plants its own (world/plateau.js)
    if (roadAt(x, z) || roadAt(x + 3, z) || roadAt(x - 3, z) || roadAt(x, z + 3) || roadAt(x, z - 3)) continue;
    if (W.terrain.slopeAt(x, z) > 1.3) continue;
    veg.tryTree(rng.chance(0.7) ? 'spruce' : 'pine', x, z, y, 5, { col: bd < -10, s: rng.range(0.9, 1.4) });
  }
  void getMaterial;
}
