// The shared game state. Modules read from G at runtime (never at import time)
// to avoid circular-import headaches.
export const G = {
  version: '1.2.0',
  renderer: null,
  scene: null,
  camera: null,
  time: 0,        // seconds since boot (real)
  dt: 0,
  frame: 0,
  mode: 'boot',   // boot | title | play | ui | cutscene | dead
  paused: false,
  debug: false,

  // filled in during init
  input: null,
  audio: null,
  ui: null,
  cells: null,
  player: null,
  terrain: null,
  sky: null,
  weather: null,
  clock: null,
  inventory: null,
  quests: null,
  dialogue: null,
  interaction: null,
  saves: null,
  skills: null,
  powers: null,
  npcs: [],
  enemies: [],
  animals: [],
  updaters: new Set(),   // objects with update(dt) running while playing

  // persistent story state
  flags: {},
  stats: {},
  rep: {},
  money: 0,
  discovered: {},
  achievements: {},
  removed: {},       // world items that were picked up: { id: true }
  containers: {},    // container id -> contents (once modified)
  doors: {},         // door id -> open state
  dropped: [],       // items the player dropped: {uid, cell, id, n, x, y, z}
  shops: {},         // shop stock and money
  doorSpawns: {},    // interior id -> where you appear outside

  settings: {
    sensitivity: 1.0,
    invertY: false,
    fov: 72,
    renderScale: 0.75,
    shadows: 'medium',
    viewDistance: 'medium',
    headBob: true,
    masterVolume: 0.8,
    musicVolume: 0.55,
    sfxVolume: 0.9,
    subtitles: true,
    retroTextures: true,
  },
};

export function flag(name) { return G.flags[name]; }
export function setFlag(name, value = true) { G.flags[name] = value; }
export function stat(name, delta = 1) {
  G.stats[name] = (G.stats[name] || 0) + delta;
  return G.stats[name];
}

export function formatLei(n) {
  return Math.round(n).toLocaleString('en-US') + ' LEI VECHI';
}
export function formatNum(n) {
  return Math.round(n).toLocaleString('en-US');
}
