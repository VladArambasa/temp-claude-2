// Asset export entry point. Runs inside the game page; see tools/export/run.cjs.
import { G } from '/src/game.js';
import { log, manifest, save, stats, writeContactSheets } from './util.js';
import { exportTextures, exportFaces } from './textures.js';
import { exportValley, exportInteriors, exportDioramas, buildAllInteriors } from './locations.js';
import { exportBuildings, exportProps, exportVehicles, exportFurniture, exportNature, exportItems } from './models.js';
import { exportPeople, exportCreatures, faceCanvases } from './characters.js';
import { exportAudio } from './audio.js';

function csv(rows) {
  const cols = ['file', 'category', 'name', 'triangles', 'kb', 'size_m', 'animations', 'notes'];
  const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  return [cols.join(','), ...rows.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n';
}

export async function run(parts = ['textures', 'locations', 'characters', 'models', 'audio']) {
  const render = G.renderer.render;
  G.renderer.render = () => {};              // the game stops drawing while we work
  const prevRender = G.preview?.render;
  if (G.preview) G.preview.render = () => {};
  try {
    buildAllInteriors();
    // order matters: places use the game's sign atlas as built; models repaint it
    if (parts.includes('textures')) await exportTextures();
    if (parts.includes('locations')) { await exportValley(); await exportDioramas(); await exportInteriors(); }
    if (parts.includes('characters')) { await exportPeople(); await exportCreatures(); await exportFaces(faceCanvases); }
    if (parts.includes('models')) { await exportBuildings(); await exportProps(); await exportVehicles(); await exportFurniture(); await exportNature(); await exportItems(); }
    if (parts.includes('audio')) await exportAudio();
    await writeContactSheets();
    await save('manifest.csv', csv(manifest));
    await save('manifest.json', JSON.stringify(manifest, null, 1));
  } finally {
    G.renderer.render = render;
    if (G.preview) G.preview.render = prevRender;
  }
  const failed = manifest.filter((m) => /FAILED|only \d+ clips/.test(m.notes)).map((m) => m.file);
  log(`done: ${stats.files} files, ${(stats.bytes / 1048576).toFixed(1)} MB`);
  return { files: stats.files, mb: +(stats.bytes / 1048576).toFixed(1), seconds: Math.round((performance.now() - stats.t0) / 1000), entries: manifest.length, failed };
}
