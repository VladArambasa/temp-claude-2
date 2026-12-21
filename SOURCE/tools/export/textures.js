// Every procedural texture as a PNG at its native pixel size (WOZ_X8=1 adds 8×
// nearest-neighbour copies for engines that would otherwise blur them), the sign
// and tree atlases, the terrain colour map and the villagers' faces.
import { G } from '/src/game.js';
import { getTexture, textureKeys } from '/src/engine/textures.js';
import { signAtlas } from '/src/world/signs.js';
import { save, manifest, log, upscale, imageToCanvas } from './util.js';

const X8 = !!window.__exportX8;
async function png(path, canvas, notes, { x8 = X8 } = {}) {
  const bytes = await save(path, canvas);
  manifest.push({ file: path, category: 'textures', name: path.split('/').pop().replace(/\.(png|jpg)$/, ''), triangles: '', kb: Math.round(bytes / 1024), size_m: `${canvas.width}×${canvas.height} px`, animations: '', notes });
  if (x8) {
    const up = path.replace(/^textures\//, 'textures/upscaled_8x/').replace(/\.jpg$/, '.png');
    await save(up, upscale(canvas, 8));
  }
}

export async function exportTextures() {
  log('textures');
  for (const k of textureKeys()) {
    const t = getTexture(k);
    await png(`textures/${k}.png`, imageToCanvas(t.image), 'Tileable unless noted; tinted by vertex colours in the models');
  }
  const A = signAtlas();
  await png('textures/atlases/signs_atlas.png', A.canvas, 'The painted signs of the valley, page 1 (used by borcanu_valley.glb)', { x8: false });
  for (let i = 1; i < A.pages.length; i++) await png(`textures/atlases/signs_atlas_${i + 1}.png`, A.pages[i].canvas, `The painted signs of the valley, page ${i + 1}`, { x8: false });
  await png('textures/atlases/neon_signs_atlas.png', A.neonCanvas, 'Neon signs (emissive)', { x8: false });
  let trees = null;
  G.cells.get('exterior').group.traverse((o) => { if (!trees && o.isInstancedMesh && o.material?.name === 'trees') trees = o.material.map.image; });
  if (trees) await png('textures/atlases/trees_atlas.png', imageToCanvas(trees), 'Bark, birch bark, leaves and a flat tile, used by every tree');
  if (G.terrain?.splatCanvas) await png('textures/world/terrain_colour.jpg', G.terrain.splatCanvas, 'Colour map of the whole valley terrain, 2048² (north edge at the top)', { x8: false });
  if (G.terrain?.detail?.image) await png('textures/world/terrain_detail.png', imageToCanvas(G.terrain.detail.image), 'Detail texture the game multiplies over the terrain (×2, tiled 300×)');
}

export async function exportFaces(faces) {
  log('faces');
  for (const [id, c] of faces) await png(`textures/faces/${id}.png`, c, 'Villager face (32×32)');
}
