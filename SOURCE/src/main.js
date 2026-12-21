// WORLD OF ZACUSCA — bootstrap and main loop.
import * as THREE from 'three';
import { G } from './game.js';
import { Input } from './engine/input.js';
import { Terrain } from './world/terrain.js';
import { Sky } from './world/sky.js';
import { Cell, CellManager } from './world/cells.js';
import { Player } from './entities/player.js';
import { buildExterior } from './world/world.js';
import { updateNightMaterials } from './engine/materials.js';
import { UI } from './ui/ui.js';
import { installScreens } from './ui/screens.js';
import { ItemPreview } from './ui/preview.js';
import { Inventory } from './systems/inventory.js';
import { Skills } from './systems/skills.js';
import { Quests } from './systems/quests.js';
import { Powers } from './systems/powers.js';
import { DialogueEngine } from './systems/dialogue.js';
import { Interaction } from './systems/interaction.js';
import { initAchievements } from './systems/achievements.js';
import { installFactions } from './systems/factions.js';
import { Clock, Weather } from './systems/clock.js';
import { detectStorage } from './systems/saves.js';
import { GameFlow } from './systems/gameflow.js';
import { Audio } from './audio/audio.js';
import { registerInteriors } from './world/interiors.js';
import { registerSundayHouses } from './world/sundayHouses.js';
import { registerHospital } from './world/hospital.js';
import { registerOnionTemple } from './world/onionTemple.js';
import { registerCamin } from './world/camin.js';
import { registerBloc } from './world/bloc.js';
import { hookInteriors } from './world/storyHooks.js';
import { hookRoads } from './world/roadsHooks.js';
import { wireExterior } from './world/hooks.js';
import { spawnNPCs, updateNPCs, placeAll as placeAllNPCs } from './entities/spawn.js';
import { setupGeneratorRepair, setupBoiling } from './systems/cutscenes.js';
import { initWorldExtras, updateWorldExtras } from './world/extras.js';
import './world/regions.js';

function setBoot(p, msg) {
  const f = document.getElementById('boot-fill');
  if (f) f.style.width = Math.round(p * 100) + '%';
  if (msg) { const m = document.getElementById('boot-msg'); if (m) m.textContent = msg; }
  return new Promise((r) => requestAnimationFrame(() => r()));
}

async function loadFonts() {
  if (!document.fonts || !document.fonts.load) return;
  const specs = ['700 40px Cinzel', '400 40px Cinzel', '900 40px Cinzel', '400 20px "EB Garamond"', 'italic 400 20px "EB Garamond"', '600 20px "EB Garamond"', '700 20px "EB Garamond"'];
  try { await Promise.race([Promise.all(specs.map((s) => document.fonts.load(s, 'ĂÂÎȘȚăâîșț'))), new Promise((r) => setTimeout(r, 3000))]); } catch (_) { /* system fonts */ }
}

function checkWebGL2() {
  try { const c = document.createElement('canvas'); return !!c.getContext('webgl2'); } catch (_) { return false; }
}

async function init() {
  if (!checkWebGL2()) throw new Error('This browser or graphics card does not support WebGL 2. Please update your browser (Chrome, Edge, Firefox or Safari 15+) or graphics drivers.');
  const canvas = document.getElementById('game');
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance' });
  renderer.setPixelRatio(1);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  G.renderer = renderer;
  // recommended defaults for the graphics card we were given
  try {
    const gl = renderer.getContext();
    const dbg = gl.getExtension('WEBGL_debug_renderer_info');
    G.gpu = dbg ? String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL)) : String(gl.getParameter(gl.RENDERER));
  } catch (_) { G.gpu = 'unknown'; }
  if (/swiftshader|llvmpipe|softpipe|software|basic render/i.test(G.gpu)) Object.assign(G.settings, { shadows: 'off', renderScale: 0.6, viewDistance: 'low' });
  else if (/intel.*(hd|gma)|mali-[gt]?[0-7]|adreno.*[3-5]\d\d|powervr/i.test(G.gpu)) Object.assign(G.settings, { shadows: 'low', renderScale: 0.65 });
  const scene = new THREE.Scene();
  G.scene = scene;
  const camera = new THREE.PerspectiveCamera(72, 1, 0.08, 2600);
  camera.rotation.order = 'YXZ';
  scene.add(camera);
  G.camera = camera;
  G.input = new Input(canvas);

  await setBoot(0.04, 'Se încarcă literele cu diacritice…');
  await loadFonts();
  // systems
  G.ui = new UI(document.getElementById('ui-root'));
  installScreens(G.ui);
  G.audio = new Audio();
  G.inventory = new Inventory();
  G.skills = new Skills();
  G.quests = new Quests();
  G.powers = new Powers();
  G.dialogue = new DialogueEngine();
  G.interaction = new Interaction();
  G.clock = new Clock();
  G.weather = new Weather();
  G.preview = new ItemPreview();
  initAchievements();
  installFactions();
  const storage = await detectStorage();
  G.game = new GameFlow(storage);

  await setBoot(0.1, 'Se pictează cerul…');
  G.sky = new Sky();
  await setBoot(0.18, 'Se netezește pământul…');
  G.terrain = new Terrain();
  G.cells = new CellManager(scene);
  const ext = new Cell('exterior', { name: 'Borcanu de Jos', exterior: true });
  ext.col.groundFn = (x, z) => G.terrain.getHeight(x, z);
  G.cells.register(ext);
  const t0 = performance.now();
  G.world = await buildExterior(ext, setBoot);
  ext.built = true;
  await setBoot(0.86, 'Se deschid ușile…');
  G.player = new Player(camera);
  registerInteriors(G.cells);
  registerSundayHouses(G.cells);
  registerHospital(G.cells);
  registerOnionTemple(G.cells);
  registerCamin(G.cells);
  registerBloc(G.cells);
  hookInteriors();
  hookRoads();
  wireExterior(G.world, ext);
  await setBoot(0.92, 'Se trezesc babele…');
  spawnNPCs();
  initWorldExtras(G.world, ext);
  setupGeneratorRepair();
  setupBoiling();
  console.log('world built in', Math.round(performance.now() - t0), 'ms');

  const resize = () => {
    const w = window.innerWidth, h = window.innerHeight;
    const s = G.settings.renderScale;
    renderer.setSize(Math.max(1, Math.floor(w * s)), Math.max(1, Math.floor(h * s)), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  G.resize = resize;
  window.addEventListener('resize', resize);
  await G.game.loadSettings();
  resize();

  // input routing
  G.input.onKeyDown = (e) => {
    G.audio.init();
    if (G.mode === 'quit') return true;
    return G.ui.onKeyDown(e);
  };
  G.input.onKeyUp = (e) => G.ui.onKeyUp(e);
  G.input.uiActive = () => G.ui.stack.length > 0;
  G.input.onLockChange = (locked) => {
    if (locked) { G.ui.showClickResume(false); return; }
    if (G.mode !== 'play' || G.ui.suppressPause || G.ui.top()) return;
    setTimeout(() => { if (G.mode === 'play' && !G.input.locked && !G.ui.top() && !G.ui.suppressPause) G.ui.openPause(); }, 90);
  };
  canvas.addEventListener('mousedown', () => {
    G.audio.init();
    if (G.mode === 'play' && !G.input.locked) { G.input.requestLock(); G.ui.showClickResume(false); }
  });
  window.addEventListener('blur', () => { if (G.mode === 'play' && !G.ui.top()) G.ui.openPause(); });

  // first frames compile shaders behind the boot screen
  await setBoot(0.97, 'Se aprind lămpile…');
  G.game.showTitle();
  try { renderer.compile(scene, camera); } catch (_) { /* fine */ }
  await setBoot(1, 'Gata.');
  document.getElementById('boot').classList.add('gone');

  let last = performance.now();
  function frame(now) {
    requestAnimationFrame(frame);
    const dt = Math.max(0, Math.min(0.05, (now - last) / 1000)) * (G.timeScale || 1);
    last = now;
    G.dt = dt; G.time += dt; G.frame++;
    try { step(dt); } catch (e) { console.error(e); }
    G.input.endFrame();
  }
  requestAnimationFrame(frame);
  exposeDebug();
}

function step(dt) {
  const mode = G.mode;
  const cell = G.cells.current;
  const topName = G.ui.top()?.name;
  if (mode === 'play') {
    G.clock.update(dt);
    G.weather.update(dt, dt * G.clock.scale / 3600);
    G.player.update(dt);
    G.interaction.update();
    if (G.input.hit('KeyE')) G.interaction.activate();
    if (G.input.hit('KeyR')) G.powers.use();
    G.powers.update(dt);
    updateNPCs(dt);
    G.quests.update(dt);
  } else if (mode === 'ui' && topName === 'dialogue') {
    G.player.update(dt);
    updateNPCs(dt);
  } else if (mode === 'cutscene' || mode === 'dead' || mode === 'title') {
    G.cutsceneUpdater?.update(dt);
    updateNPCs(dt);
  }
  G.game.update(dt);
  updateWorldExtras(dt);
  for (const s of G.ui.stack) s.update?.(dt);

  // world simulation that runs whenever the world is visible
  const hours = G.clock.hours;
  const w = G.weather.cur;
  G.sky.update(hours, w, G.camera.position, dt, { fogBase: G.game.fogBase });
  if (cell) for (const u of cell.updaters) u.update(dt);
  G.terrain.update(dt);
  updateNightMaterials(G.sky.state.night, !!G.flags.power, G.time, !!G.flags.streetLights);
  G.cells.lightPool.update(cell, G.camera.position, G.time, G.sky.state.night);
  if (G.noFog) G.scene.fog = null; else if (cell?.exterior) G.scene.fog = G.sky.fog;
  if (G.weather.flash > 0 && cell?.exterior) G.sky.hemi.intensity += G.weather.flash * 2.5;

  // sound
  const A = G.audio;
  if (A.ready) {
    A.setAmbience(cell?.exterior ? 'exterior' : cell?.ambience || 'interior');
    if (mode === 'play' || mode === 'ui') A.setMusic(chooseMusic(cell));
    A.update(dt);
  }

  // HUD
  if (mode === 'play' || mode === 'ui' || mode === 'cutscene') G.ui.updateHud(dt);

  G.renderer.render(G.scene, G.debugCam || G.camera);
  G.preview.render?.(dt);
}

function chooseMusic(cell) {
  if (!cell) return 'none';
  if (G.flags.boilingGathered) return 'boiling';
  if (cell.exterior && G.nuya?.audible) return 'none';   // the boom box has the floor
  if (G.enemies.some((e) => e.aggro && !e.dead && e.cell === cell)) return 'combat';
  if (!cell.exterior) return cell.music || (cell.ambience === 'cave' ? 'cave' : 'none');
  return G.sky.state.night > 0.6 ? 'night' : 'explore';
}

function exposeDebug() {
  window.__woz = {
    G, THREE,
    teleport(x, z, yaw = 0, y) { const gy = y ?? G.cells.current.col.groundAt(x, z, 0.3, 200, 400); G.player.teleport(x, gy, z, yaw); },
    look(yaw, pitch = 0) { G.player.yaw = yaw; G.player.pitch = pitch; },
    setTime(h) { G.clock.hours = h; },
    topdown(cx = 0, cz = 0, size = 200) {
      const a = G.camera.aspect;
      const c = new THREE.OrthographicCamera(-size * a / 2, size * a / 2, size / 2, -size / 2, 1, 2000);
      c.position.set(cx, 600, cz); c.up.set(0, 0, -1); c.lookAt(cx, 0, cz);
      G.debugCam = c; G.noFog = true;
    },
    normalCam() { G.debugCam = null; G.noFog = false; },
    // start playing immediately at the bus stop, without the intro
    play() {
      G.ui.closeAll(); G.ui.title = null;
      G.game.resetState();
      placeAllNPCs(true);
      G.cells.activate('exterior', { x: 6.4, z: 127.4, yaw: 0.05 });
      G.flags.introBus = true;
      G.ui.showHud(true);
      G.mode = 'play';
    },
    give(id, n = 1) { G.inventory.add(id, n); },
    placeAll() { placeAllNPCs(true); },
    enter(cellId, spawn = 'door') { return G.cells.enter(cellId, spawn, { tip: false }); },
    talk(id) { const n = G.npcById(id); if (n) G.dialogue.start(n); return !!n; },
    choose(i) { G.dialogue.choose(i); },
    key(code) { const e = new KeyboardEvent('keydown', { code, bubbles: true }); window.dispatchEvent(e); window.dispatchEvent(new KeyboardEvent('keyup', { code, bubbles: true })); },
    ready: true,
  };
}

init().catch((e) => {
  console.error(e);
  const m = document.getElementById('boot-msg');
  if (m) { m.textContent = 'Error: ' + e.message; m.style.color = '#e88'; }
});
