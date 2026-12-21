// Whole places: the valley (terrain + everything built on it), its vegetation,
// every interior, and a set of smaller dioramas cut out of the valley.
import * as THREE from 'three';
import { G } from '/src/game.js';
import { animals } from '/src/entities/animals.js';
import {
  cloneForExport, toGLB, save, manifest, countTris, bounds, log, thumbnail, addThumb, cutTriangles, accToGroup, bakeInstances, repackSigns, stdMat,
} from './util.js';

function actors() {
  const s = new Set();
  for (const n of G.npcs || []) if (n.root) s.add(n.root);
  for (const e of G.enemies || []) if (e.root) s.add(e.root);
  for (const c of animals.chickens) s.add(c.m.root);
  for (const d of animals.dogs) s.add(d.m.root);
  if (animals.cart) s.add(animals.cart.group);
  if (G.bus?.group) s.add(G.bus.group);          // the Rodac Trac is in vehicles/
  // the cars that come and go (the emergency services, the black ambulance, Turbo's Dacia parked
  // at the camp by day) and Aurica the crow: vehicles/ and creatures/
  for (const c of Object.values(G.services?.cars || {})) if (c.group) s.add(c.group);
  if (G.taxi?.group) s.add(G.taxi.group);
  if (G.crow?.root) s.add(G.crow.root);
  // Costel's Dacia on her four wheels (vehicles/dacia_costel.glb; on blocks she stays in the valley),
  // the U-650's engine on its way into her, and Petrișor's Saturday queue
  if (G.dacia?.group) s.add(G.dacia.group);
  if (G.benzEngine) s.add(G.benzEngine);
  return s;
}

function staticFilter(skip) {
  return (o) => {
    if (skip.has(o)) return false;
    if (o.isInstancedMesh) return false;
    const m = o.material;
    if (m && !Array.isArray(m) && (m.blending === THREE.AdditiveBlending || m.isShaderMaterial)) return false;
    return true;
  };
}

// The terrain colour map covers the whole valley (2048²). A diorama gets only
// its own piece of it, as a JPEG.
function cropTerrainMap(group) {
  const splat = G.terrain?.splat;
  group.traverse((o) => {
    if (!o.isMesh || !o.material || o.material.map !== splat) return;
    const img = splat.image, W = img.width, H = img.height;
    const uv = o.geometry.attributes.uv;
    let u0 = 1, v0 = 1, u1 = 0, v1 = 0;
    for (let i = 0; i < uv.count; i++) { const u = uv.getX(i), v = uv.getY(i); u0 = Math.min(u0, u); u1 = Math.max(u1, u); v0 = Math.min(v0, v); v1 = Math.max(v1, v); }
    const pad = 4;
    const x0 = Math.max(0, Math.floor(u0 * W) - pad), x1 = Math.min(W, Math.ceil(u1 * W) + pad);
    const y0 = Math.max(0, Math.floor(v0 * H) - pad), y1 = Math.min(H, Math.ceil(v1 * H) + pad);   // flipY = false: v runs down the image
    const w = Math.max(1, x1 - x0), h = Math.max(1, y1 - y0);
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    c.getContext('2d').drawImage(img, x0, y0, w, h, 0, 0, w, h);
    for (let i = 0; i < uv.count; i++) uv.setXY(i, (uv.getX(i) * W - x0) / w, (uv.getY(i) * H - y0) / h);
    uv.needsUpdate = true;
    const t = new THREE.CanvasTexture(c);
    t.flipY = false; t.colorSpace = splat.colorSpace; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping;
    t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter;
    t.name = 'terrain_colour'; t.userData.mimeType = 'image/jpeg';
    o.material = o.material.clone();
    o.material.map = t;
    o.material.name = 'terrain';
  });
}

async function writeGLB(category, name, root, notes, thumb) {
  root.name = name;
  repackSigns(root);
  const ab = await toGLB(root);
  const path = `models/${category}/${name}.glb`;
  const bytes = await save(path, ab);
  const s = bounds(root).getSize(new THREE.Vector3());
  manifest.push({ file: path, category, name, triangles: countTris(root), kb: Math.round(bytes / 1024), size_m: `${s.x.toFixed(1)} x ${s.y.toFixed(1)} x ${s.z.toFixed(1)}`, animations: '', notes });
  try {
    const { canvas } = await thumbnail(ab, thumb);
    addThumb(category, name, canvas);
  } catch (e) {
    log('  !! could not load back', path, e.message);
    manifest[manifest.length - 1].notes += ' [LOAD-BACK FAILED]';
  }
  return ab;
}

export function buildAllInteriors() {
  for (const cell of G.cells.cells.values()) if (!cell.exterior) cell.build();
}

// ------------------------------------------------------------ the valley
export async function exportValley() {
  log('valley');
  const ext = G.cells.get('exterior');
  const skip = actors();
  if (G.terrain?.splat) { G.terrain.splat.userData.mimeType = 'image/jpeg'; G.terrain.splat.name = 'terrain_colour'; }
  const root = cloneForExport(ext.group, staticFilter(skip));
  // the heap in front of the tunnel is instanced in the game: here it goes in as a plain mesh
  if (G.tunnel?.bakeRubble) { G.tunnel.collapse(false); const r = cloneForExport(G.tunnel.bakeRubble()); if (r) root.add(r); }
  let i = 0;
  root.traverse((o) => { if (o.isMesh && !o.name) o.name = `${(Array.isArray(o.material) ? o.material[0] : o.material).name || 'mesh'}_${i++}`; });
  await writeGLB('locations', 'borcanu_valley', root, 'The whole valley: terrain, river, roads, village, forest buildings, monastery, factory, cave mouth. Vegetation is separate.', { view: 'top', size: 1024 });

  // vegetation: one instanced file (EXT_mesh_gpu_instancing) and a CSV of placements
  const veg = new THREE.Group();
  const rows = ['type,x,y,z,rotation_y_deg,scale_xz,scale_y,tint_r,tint_g,tint_b'];
  const M = new THREE.Matrix4(), p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3(), e = new THREE.Euler(), c = new THREE.Color();
  let k = 0;
  ext.group.traverse((o) => {
    if (!o.isInstancedMesh || !o.name.startsWith('veg:')) return;
    const type = o.name.slice(4);
    const im = new THREE.InstancedMesh(o.geometry, stdMat(o.material), o.count);
    im.instanceMatrix = o.instanceMatrix;
    if (o.instanceColor) im.instanceColor = o.instanceColor;
    im.name = `${type}_${k++}`;
    veg.add(im);
    for (let j = 0; j < o.count; j++) {
      o.getMatrixAt(j, M); M.decompose(p, q, s); e.setFromQuaternion(q, 'YXZ');
      if (o.instanceColor) o.getColorAt(j, c); else c.setRGB(1, 1, 1);
      rows.push([type, p.x.toFixed(3), p.y.toFixed(3), p.z.toFixed(3), THREE.MathUtils.radToDeg(e.y).toFixed(1), s.x.toFixed(3), s.y.toFixed(3), c.r.toFixed(3), c.g.toFixed(3), c.b.toFixed(3)].join(','));
    }
  });
  veg.name = 'borcanu_valley_vegetation';
  const ab = await toGLB(veg);
  const bytes = await save('models/locations/borcanu_valley_vegetation_instanced.glb', ab);
  manifest.push({ file: 'models/locations/borcanu_valley_vegetation_instanced.glb', category: 'locations', name: 'borcanu_valley_vegetation_instanced', triangles: countTris(veg), kb: Math.round(bytes / 1024), size_m: '', animations: '', notes: `${rows.length - 1} trees, bushes, grass tufts and crops as GPU instances (needs EXT_mesh_gpu_instancing: Blender 4.x, Unity glTFast, three.js, Babylon). Same data as vegetation_placements.csv.` });
  await save('models/locations/vegetation_placements.csv', rows.join('\n') + '\n');
  log(`  vegetation: ${rows.length - 1} instances`);
}

// ------------------------------------------------------------ interiors
export async function exportInteriors() {
  log('interiors');
  const skip = actors();
  for (const cell of G.cells.cells.values()) {
    if (cell.exterior) continue;
    cell.build();
    const root = cloneForExport(cell.group, staticFilter(skip));
    if (!root) continue;
    await writeGLB('interiors', cell.id, root, cell.name, { view: 'top', size: 320, clipY: 2.35 });
  }
}

// ------------------------------------------------------------ dioramas
const REGIONS = [
  ['village_square', 0, 0, 48, 'The village square with the inn, shop, town hall, flats, culture house, church and the statue'],
  ['village_main_street_south', 0, 105, 40, 'Houses along the main road near the bus stop'],
  ['monastery_of_the_sacred_borcan', -215, -68, 30, 'Walled monastery on its hill'],
  ['vegetable_factory', 240, 48, 60, 'The abandoned vegetable-preservation combine on the flat east of the village: its yard, the settling basin, and behind it the quarry cut in steps, with the steel door of the Strategic Reserve'],
  ['ceaunari_camp', -141, 19, 22, 'Tabăra Ceaunarilor: the pot-makers\' camp of old vans and patched tents by the road to the monastery, with the fire, the forge and the stall of pots in five metals'],
  ['onion_cave_and_bandit_camp', -137, -270, 24, 'Cave mouth and the bandit camp'],
  ['borcanu_de_sus', -246, -268, 46, 'The village on the cliff: the church with the taller tower, the houses, the clinic and the abandoned townhall'],
  ['makeshift_road_terrace', -262, -207, 30, 'The makeshift road of 1998: the turning terrace of the Rodac Trac and the climb round the cliff'],
  ['autogara_rodac_trac', 16, 148, 18, 'The bus station of the Rodac Trac: the loop, the shelter, the dispatcher\'s booth and the methane tank'],
  ['police_post_and_bank', 41, 2, 16, 'East of the square: the police post with its patrol car, and Bank-Cor'],
  ['village_school', -112, -12, 14, 'The school, its yard, the flag and the hopscotch'],
  ['mansion_of_domnul_sandu', 35, -96, 24, 'The palace, its fence and the sign of hope'],
  ['hermit_camp', 88, -224, 15, 'Moș Ilarion\'s camp in the forest'],
  ['ranger_hut_ocol_silvic', -36, -147, 14, 'The forest ranger\'s hut'],
  ['waterfall_and_grotto', 206, -266, 20, 'Waterfall with the hidden grotto'],
  ['forest_shrine', -236, -176, 10, 'Shrine of the Perfect Eggplant'],
  ['lost_bus', 168, -168, 10, 'The bus that took a wrong turn in 1994'],
  ['radio_mast_hill', 122, -112, 14, 'The radio mast on its hill'],
  ['tower_of_the_bean', -196, 144, 14, 'Turnul Fasolei, the tower of the Bean Zacuscari, west of the western strip fields: the tower, its yard with the bean poles and the bat rack, and the end of Drumul Fasolei'],
  ['tower_of_the_mushroom', 191, 144, 14, 'Turnul Ciupercii, the tower of the Mushroom Zacuscari, east of the eastern fields: the porcini tower, its yard with the drying racks and the mushroom logs, and the end of Drumul Ciupercii'],
  ['building_site_strada_principala_7', 13, 86.5, 11, 'Cip-Cip\'s building site at Strada Principală 7: the red-brick house of 1998 and its new extension, the mixer, the sand, the gravel, the bricks and the board'],
  ['welding_atelier_marsia', -232.5, -298.5, 9, 'Mărsia\'s welding workshop behind the abandoned townhall of Borcanu de Sus'],
  ['sapca_and_aleea_prosperitatii', 52, 40, 16, 'The Șapca, Doamna Rodica\'s franchise shop on Aleea Prosperității, with the giant cap on the roof, the hot dog stand and the back door for the night deliveries'],
  ['benzinaria_lui_petrisor', -12.5, 161.5, 15, 'Benzinăria lui Petrișor on the west side of the main road: the forecourt, the canopy with its two pumps of 1983, the kiosk, the bench, the price board and the Roșiitas posters'],
  ['tunnel_mouth_and_rubble', 0, 221, 14, 'Tunelul Borcanu (1974), collapsed again: the cutting, the portal with half a banner, the heap of rubble and the hand-painted sign in front of it — over the rubble, only the Salvarea\'s stretcher'],
];

export async function exportDioramas() {
  log('dioramas');
  const ext = G.cells.get('exterior');
  const skip = actors();
  const meshes = [], inst = [];
  ext.group.traverse((o) => {
    if (skip.has(o)) return;
    let a = o.parent; while (a) { if (skip.has(a)) return; a = a.parent; }
    if (o.isInstancedMesh) { if (o.name.startsWith('veg:')) inst.push(o); return; }
    if (o.isMesh && !(o.material?.blending === THREE.AdditiveBlending)) meshes.push(o);
  });
  for (const [name, cx, cz, r, notes] of REGIONS) {
    const keep = (x, z) => Math.abs(x - cx) <= r && Math.abs(z - cz) <= r;
    const offset = new THREE.Vector3(cx, G.terrain.getHeight(cx, cz), cz);
    const acc = new Map();
    for (const m of meshes) cutTriangles(m, keep, acc, offset);
    const vacc = new Map();
    for (const im of inst) bakeInstances(im, keep, vacc, offset);
    const g = accToGroup(acc, name);
    cropTerrainMap(g);
    const vg = accToGroup(vacc, name + '_vegetation');
    if (vg.children.length) g.add(vg);
    const root = cloneForExport(g);
    await writeGLB('locations', name, root, notes + ` (${r * 2} × ${r * 2} m, centred on the origin)`, { view: 'front', size: 320 });
  }
}
