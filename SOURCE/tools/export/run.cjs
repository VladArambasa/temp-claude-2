// Exports the game's procedural content as ordinary asset files: GLB models,
// PNG textures, WAV sound effects and Ogg Vorbis music. By default it fills the
// project's own assets/ folder (models/, textures/, sounds/ beside fonts/ and
// icons/, which it leaves alone).
//
// Usage: node tools/export/run.cjs [out-dir] [parts]        (npm run export-assets)
//   out-dir: default <project>/assets
//   parts:   comma list of textures,locations,characters,models,audio (default: all)
// Needs Playwright with Chromium (npm i -D playwright && npx playwright install chromium)
// and, to compress the music, ffmpeg on the PATH (without it the music stays WAV).
const fs = require('fs');
const path = require('path');
const http = require('http');
const { spawn, spawnSync } = require('child_process');
// Playwright drives the game in a headless Chromium:
//   npm i -D playwright && npx playwright install chromium
// (or point PLAYWRIGHT_PATH at an existing installation of the playwright package)
let chromium;
for (const m of ['playwright', process.env.PLAYWRIGHT_PATH, '/opt/npm-tools/node_modules/playwright']) {
  if (!m) continue;
  try { ({ chromium } = require(m)); break; } catch (_) { /* try the next one */ }
}
if (!chromium) {
  console.error('Playwright is not installed. Run:  npm i -D playwright && npx playwright install chromium');
  process.exit(1);
}

const PROJECT = path.resolve(__dirname, '..', '..');
const ASSETS = path.join(PROJECT, 'assets');

function reachable(url) {
  return new Promise((res) => {
    const req = http.get(url, (r) => { r.resume(); res(r.statusCode < 500); });
    req.on('error', () => res(false));
    req.setTimeout(1500, () => { req.destroy(); res(false); });
  });
}

(async () => {
  const out = path.resolve(process.argv[2] || ASSETS);
  const parts = (process.argv[3] || 'textures,locations,characters,models,audio').split(',');
  const intoProject = out === ASSETS;
  let url = process.env.WOZ_URL || 'http://127.0.0.1:8080/index.html';
  let server = null;
  if (!(await reachable(url))) {
    // start the project's own little server for the duration of the export
    const port = 8765;
    server = spawn(process.execPath, [path.join(PROJECT, 'scripts', 'serve.mjs'), PROJECT, String(port)], { stdio: 'ignore' });
    url = `http://127.0.0.1:${port}/index.html`;
    for (let i = 0; i < 50 && !(await reachable(url)); i++) await new Promise((r) => setTimeout(r, 200));
  }
  if (intoProject && parts.length === 5) {
    // a full export replaces the previous one (fonts/ and icons/ belong to the game)
    for (const d of ['models', 'textures', 'sounds', 'previews']) fs.rmSync(path.join(out, d), { recursive: true, force: true });
    for (const f of ['manifest.csv', 'manifest.json', 'README.txt']) fs.rmSync(path.join(out, f), { force: true });
  }
  fs.mkdirSync(out, { recursive: true });
  const browser = await chromium.launch({
    args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--autoplay-policy=no-user-gesture-required', '--js-flags=--max-old-space-size=8192'],
  });
  try {
    const page = await browser.newPage({ viewport: { width: 480, height: 270 } });
    const seen = new Map();
    page.on('console', (m) => {
      if (m.type() !== 'error' && m.type() !== 'warning') return;
      const t = m.text().slice(0, 300);
      const n = (seen.get(t) || 0) + 1; seen.set(t, n);
      if (n <= 2) console.log(`[page ${m.type()}] ${t}`);
    });
    page.on('pageerror', (e) => console.log('[pageerror]', e.message));
    await page.exposeFunction('__save', (rel, b64, append) => {
      const f = path.normalize(path.join(out, rel));
      if (!f.startsWith(out + path.sep)) throw new Error('bad path ' + rel);
      fs.mkdirSync(path.dirname(f), { recursive: true });
      const buf = Buffer.from(b64, 'base64');
      if (append) fs.appendFileSync(f, buf); else fs.writeFileSync(f, buf);
      return true;
    });
    await page.exposeFunction('__log', (s) => console.log(s));
    if (process.env.WOZ_X8) await page.addInitScript(() => { window.__exportX8 = true; });
    await page.goto(url);
    await page.waitForFunction(() => window.__woz && window.__woz.ready, null, { timeout: 240000 });
    console.log('game ready, exporting', parts.join(', '), 'to', out);
    const res = await page.evaluate(async (p) => (await import('/tools/export/main.js')).run(p), parts);
    console.log('RESULT', JSON.stringify(res));
  } finally {
    await browser.close();
    if (server) server.kill();
  }
  compressMusic(out);
  optimizeImages(out);
  writeReadme(out);
  if (!intoProject) {
    const lic = path.join(PROJECT, 'LICENSE.txt');
    if (fs.existsSync(lic)) fs.copyFileSync(lic, path.join(out, 'LICENSE.txt'));
  }
})().catch((e) => { console.error(e); process.exit(1); });

// ------------------------------------------------------------ music → Ogg Vorbis
// Music, ambience loops, the songs and the sound effects go to Ogg Vorbis (a tenth
// of the size); footsteps and mumbled voices stay WAV for easy editing.
function compressMusic(out) {
  const ff = spawnSync('ffmpeg', ['-version'], { stdio: 'ignore' });
  if (ff.status !== 0) { console.log('ffmpeg not found: music and ambience stay WAV'); return; }
  const manPath = path.join(out, 'manifest.json');
  const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : [];
  let n = 0;
  for (const dir of ['sounds/music', 'sounds/ambience', 'sounds/sfx', 'sounds/voices']) {
    const d = path.join(out, dir);
    if (!fs.existsSync(d)) continue;
    // (of the voices, only the long songs of Bank-Cor)
    for (const f of fs.readdirSync(d).filter((x) => x.endsWith('.wav') && (dir !== 'sounds/voices' || x.startsWith('bankcor_')))) {
      const src = path.join(d, f), dst = src.replace(/\.wav$/, '.ogg');
      const r = spawnSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', '-i', src, '-c:a', 'libvorbis', '-q:a', '4', dst]);
      if (r.status !== 0 || !fs.existsSync(dst)) { console.log('  !! could not encode', f, String(r.stderr || '').slice(0, 200)); continue; }
      fs.rmSync(src);
      const rel = `${dir}/${f}`;
      const e = man.find((m) => m.file === rel);
      if (e) { e.file = rel.replace(/\.wav$/, '.ogg'); e.kb = Math.round(fs.statSync(dst).size / 1024); }
      n++;
    }
  }
  writeManifest(out, man);
  console.log(`encoded ${n} music and ambience files as Ogg Vorbis`);
}

function writeManifest(out, man) {
  fs.writeFileSync(path.join(out, 'manifest.json'), JSON.stringify(man, null, 1));
  const cols = ['file', 'category', 'name', 'triangles', 'kb', 'size_m', 'animations', 'notes'];
  const esc = (v) => { const s = String(v ?? ''); return /[",\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  fs.writeFileSync(path.join(out, 'manifest.csv'), [cols.join(','), ...man.map((r) => cols.map((c) => esc(r[c])).join(','))].join('\n') + '\n');
}

// ------------------------------------------------------------ PNGs, smaller
// Lossless: opaque RGBA becomes RGB, rows are re-filtered and deflated at level 9,
// in the texture files and inside the GLBs (pngopt.cjs). Same pixels, less disk.
function optimizeImages(out) {
  const { optimizeTree } = require('./pngopt.cjs');
  const manPath = path.join(out, 'manifest.json');
  const man = fs.existsSync(manPath) ? JSON.parse(fs.readFileSync(manPath, 'utf8')) : [];
  const tot = { files: 0, before: 0, after: 0 };
  for (const dir of ['models', 'textures']) {
    const d = path.join(out, dir);
    if (!fs.existsSync(d)) continue;
    const st = optimizeTree(d);
    tot.files += st.files; tot.before += st.before; tot.after += st.after;
    for (const rel of st.changed) {
      const e = man.find((m) => m.file === `${dir}/${rel}`);
      if (e) e.kb = Math.round(fs.statSync(path.join(d, rel)).size / 1024);
    }
  }
  writeManifest(out, man);
  console.log(`optimised the PNGs of ${tot.files} files: ${(tot.before / 1048576).toFixed(1)} MB -> ${(tot.after / 1048576).toFixed(1)} MB`);
}

// ------------------------------------------------------------ README
function writeReadme(out) {
  const man = JSON.parse(fs.readFileSync(path.join(out, 'manifest.json'), 'utf8'));
  const n = (cat) => man.filter((m) => m.category === cat).length;
  const files = (dir, ext = null) => { let k = 0; const walk = (d) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { if (e.isDirectory()) walk(path.join(d, e.name)); else if (!ext || e.name.endsWith(ext)) k++; } }; walk(path.join(out, dir)); return k; };
  const csvPath = path.join(out, 'models', 'locations', 'vegetation_placements.csv');
  const plants = fs.existsSync(csvPath) ? fs.readFileSync(csvPath, 'utf8').trim().split('\n').length - 1 : 0;
  const version = JSON.parse(fs.readFileSync(path.join(PROJECT, 'package.json'), 'utf8')).version;
  const musicExt = files('sounds/music', '.ogg') ? 'OGG' : 'WAV';
  const text = `WORLD OF ZACUSCA — ASSETS                                       (game version ${version})
=====================================================================================
Every model, texture, piece of music and sound effect of World of Zacusca, exported
from the game into ordinary files. In the game all of this is generated by code at
start-up (src/world, src/entities, src/engine/textures.js, src/audio); here it is as
GLB models, PNG textures, WAV footsteps and voices, and Ogg Vorbis effects and music.
fonts/ and icons/ are the game's own files. To export again: npm run export-assets.

WHAT IS INSIDE
--------------
models/characters/  ${String(n('characters')).padEnd(4)} villagers, monks, Nuya, the bandits and Gogu, their chief, the
                         singing clerks of Bank-Cor, Relu and Feri, the people of Borcanu
                         de Sus, the pot-makers of the Clanul Ceaunarilor, Cip-Cip the
                         builder, Mărsia the welder, the Bean and the Mushroom Zacuscari,
                         the Liga Anti-Roșie, Gheri of the shawarma kiosk, Părintele
                         Haralambie and Taxi Caxi's drivers, the policemen, paramedics,
                         firemen and gendarmes who come when you telephone, the people of
                         the municipal hospital, Iancuț «Turbo» and Claudiu V. Todor, and
                         the night's people: the three drunkards, the risen voters of the
                         PLM and the two ambulanțieri in pink of the black ambulance, and
                         the people of Bloc A1, Scara A (the administrator, the Colonel, the
                         Pops, the engineer, the Stoicas back from Valencia, Nea Zenovie
                         and Domnul Iosif of YO2-IR) — rigged and animated
models/creatures/   ${String(n('creatures')).padEnd(4)} wolf, goose, mutant pepper, eggplant & tomato, the Pumpkin King,
                         chicken, dog, Fulger the horse, a rabid dog of the night, and
                         Aurica, Moș Iancu's crow
models/buildings/   ${String(n('buildings')).padEnd(4)} every village house, the inn, shop, town hall, flats, church, mansion,
                         police post, school, Bank-Cor, the church, clinic and abandoned
                         townhall of Borcanu de Sus, Mărsia's welding workshop, the two
                         towers of the Zacuscari (the Bean's and the Mushroom's),
                         Ghereta lui Gheri, the shawarma kiosk of the square, the
                         headquarters of the two parties (PLM and PNM) on Ulița Prunilor,
                         and the portal of Tunelul Borcanu (1974), with the first metres
                         of its lining, …
models/props/       ${String(n('props')).padEnd(4)} fences, gates, wells, benches, barrels, haystacks, signs, cauldron,
                         Nuya's boom box and his table of răcituri, Cip-Cip's concrete mixer
                         and the rest of a building site, the welding machine, the banners of
                         the towers, the protest's soapbox crate and banner, the clans'
                         zacuscă stands, the parties' emblems and flags, the street lamps
                         and the lanterns of the square, the box of the Iluminat Public,
                         the relay cabinet of the Antena Mare, …
models/vehicles/    ${String(n('vehicles')).padEnd(4)} bus, the cars of the valley (Costel's Dacia and eight more, each in its
                         owner's colours and UR plates — Marius's, from Valencia, with a
                         Spanish one — all drivable in the game with their keys), horse
                         cart, tractor, bicycles, Nuya's yellow
                         tricycle, the Rodac Trac, Taxi Caxi, the patrol car, ambulance,
                         fire truck and gendarmes' van that come when you telephone, the
                         black ambulance of the night and Turbo's black Dacia (all of these
                         rigged: wheels, doors, the joint)
models/furniture/   ${String(n('furniture')).padEnd(4)} beds, tiled stove, wall carpet, CRT TV, iconostasis, the țuică still, …
models/nature/      ${String(n('nature')).padEnd(4)} trees, bush, grass and flower tufts, sunflower, corn
models/items/       ${String(n('items')).padEnd(4)} every inventory item: jars, food, tools, weapons, clothes, keys, books
models/interiors/   ${String(n('interiors')).padEnd(4)} complete rooms: houses (seventeen of them open only on Sunday mornings),
                         inn and cellar, shop, town hall, church, garage,
                         Dr. Ceapă's tower, monastery archive and refectory, cave, grotto, factory
                         hall, police post (with its cell of fence wire), school, Bank-Cor, and the
                         abandoned townhall and the clinic of Borcanu de Sus, the ward
                         of the Spitalul Municipal, the headquarters of the PLM (plm)
                         and of the PNM (pnm), the Căminul Cultural (camin), with its
                         stage, its director's office and its cellar (camin_cellar), and
                         Bloc A1, Scara A: its stairwell (bloc), its basement of storerooms
                         (bloc_subsol) and its eight flats (bloc_ap1 … bloc_ap8)
models/locations/   borcanu_valley.glb — the whole map (terrain, river, roads and everything built)
                    borcanu_valley_vegetation_instanced.glb + vegetation_placements.csv — its ${plants.toLocaleString('en-US')} plants
                    ${n('locations') - 2} smaller dioramas (village square, monastery, the Combinat and its
                    quarry, cave camp, Borcanu de Sus, the makeshift road, the Autogara,
                    the Ceaunari's camp, the two towers, Cip-Cip's building site, Mărsia's
                    workshop, …)
textures/           ${files('textures')} PNG files: every texture at its native pixel size, the atlases,
                    the terrain colour map and the villagers' faces
sounds/             ${files('sounds')} files: footsteps and mumbled voices (WAV), sound effects
                    (the tunnel coming down among them), ambience loops and music
                    (${musicExt}), Nuya's hit «Nicăieri în Rigmani» and the three-part
                    singing of Bank-Cor
previews/           a contact sheet per category — the quickest way to browse
manifest.csv        one line per file: category, triangles, size, animations, description

UNITS, AXES, ORIGINS
--------------------
Metres, Y up, models face +Z (the glTF convention). Each model stands on y = 0 with its
footprint centred on the origin. Dioramas are centred on their region; borcanu_valley.glb
and the vegetation keep the game's world coordinates (the village square is at 0,0).

HOW THE MODELS ARE COLOURED
---------------------------
Textures are small pixel-art tiles (mostly 64×64) in near-greyscale; the colour of each
part comes from VERTEX COLOURS (COLOR_0) multiplied with the texture, so one plaster
texture makes every pastel house. Keep vertex colours enabled in your materials (Blender,
Godot, three.js and Unity glTFast do this by themselves). For the crisp 2004 look use
nearest-neighbour ("point") filtering — the files already ask for it (or upscale the
textures 8× with nearest-neighbour; WOZ_X8=1 npm run export-assets writes such copies
too). Materials are fully rough and non-metallic; lamps, candles, neon
and the CRT glow (emissive).

CHARACTERS AND CREATURES
------------------------
One skinned mesh per character on a small skeleton:
  Root
   └ Hips
      ├ Leg_L, Leg_R
      └ Spine
         ├ Neck ─ Head
         └ UpperArm_L/R ─ Forearm_L/R ─ Hand_L/R
Each body part is weighted 100% to one bone, so they bend like proper 2004 people.
Hand_L holds the character's prop. Where a villager changes what they hold (Cip-Cip's
trowel, shovel, bread and bottle; Mărsia's torch and slipper) or holds something that
stays upright (placards, flags), each thing held is its own bone under Hand_L, named
Prop_<thing> (Prop_trowel, Prop_placard, …): every clip keys their scale, so only what
that clip holds shows (the others shrink to nothing). Mărsia's welding mask is a bone
too, Mask, down only in Weld. Animation clips on every villager:
  Idle, Walk, Talk, Sit, SitTalk, SitDrink, LeanOnFence, Work, Hoe, Drink, Sleep, Pray,
  Phone, ArmsCrossed, HandsOnHips, Stir, Cheer, Dead
Bandits also have Run, CombatIdle and Attack; Relu and Feri (who collect for Bank-Cor)
have Run and Attack. Dorel, Remus and Mihai, the clerks of Bank-Cor, have Choir and
ChoirSing; Nea Ilie has Drive, the teacher Teach and the pupils Desk. Cip-Cip has
LayBricks, Shovel, SitEat, Cower and SitGround; Mărsia has Weld and BeatWithSlipper
(a slipper, not a weapon: nobody is hurt but his pride); the six fighting Zacuscari have
BatFight (one blow and one block per loop; put two of them 1.64 m apart, face to face,
the second half a loop later) and BatRest; their two Grand ones have Banner; Domnul
Vânătoru has Megaphone, the protesters Protest and March (placard up), and Gheri Carve
(the long knife down the spit; Prop_longKnife). Iancuț «Turbo» has Drive. The night's
people walk the way they do in the game in every clip (the drunkards sway, the voters of
the PLM shuffle with their arms out): the drunkards have Stagger (the chase) and Attack
(the bottle); the voters Bite and Rise (up out of the ground — their Root bone starts
1.8 m down); the ambulanțieri in pink Catch (running, arms out), Drive and Sit.
Nuya, the Csángó troubadour, also has
Sing and SingGesture (128 BPM: one loop is four beats of his song) and RideTricycle;
his microphone sits on an extra bone, Prop, which RideTricycle shrinks away. To put him
on his tricycle, place both at the same origin and move Nuya 5 cm back (-Z).
Creatures: wolf (Idle, Walk, Run, Bite), goose (Idle, Walk, Run, Angry), mutants (Idle,
Hop), the Pumpkin King (Idle, Walk, Strike), chicken (Idle, Walk, Peck), dog (Idle,
Excited, Bark), horse (Idle, Walk), rabid dog (Idle, Walk, Run, Bite), Aurica the crow
(Fly, Perch, Hop).
The tricycle (vehicles/tricycle_nuya.glb) has bones Frame, Wheel_Front,
Wheel_RearLeft/Right, Crank and Speaker_Left/Right, with the clips Ride (2.3 m/s,
matching RideTricycle) and Music (the boom box speakers thump on the beat).
The Rodac Trac (vehicles/rodac_trac.glb), the articulated bus to Borcanu de Sus: its
origin is under the front axle; bones Front, Joint (7.35 m behind it, the rear half
hangs from it), Bellows, six wheels and six door leaves; clips Drive (6 m/s),
DoorsOpen, BendLeft and BendRight.
Looping clips loop seamlessly. All people use the same bone names, so clips can be
retargeted between them.

IMPORTING
---------
Blender 3.6 / 4.x   File > Import > glTF 2.0 (.glb). Characters come in with their
                    armature and one action per clip.
Godot 4             Copy the files into the project; .glb imports natively, clips appear
                    in the AnimationPlayer. If textures look blurry, set the materials'
                    Texture Filter to Nearest.
Unity               Install the glTFast package (Package Manager > Add package by name >
                    com.unity.cloud.gltfast), then drag the .glb files in. Or open them
                    in Blender and export FBX.
Unreal Engine 5     Import the .glb (glTF Interchange importer); characters become skeletal
                    meshes with animation sequences. Use the "2D Pixels (unfiltered)" texture
                    group for the pixel look.
three.js, Babylon   Load the .glb directly.
The instanced vegetation file uses EXT_mesh_gpu_instancing (Blender 4.x, Unity glTFast,
three.js, Babylon.js). Anything else can use vegetation_placements.csv (type, position,
rotation, scale, tint per plant) with the models in models/nature/.

SOUNDS
------
sounds/sfx/        one-shot effects, Ogg Vorbis, normalised to -1 dBFS (names match the game's own)
sounds/footsteps/  4 variations each for grass, dirt, mud, asphalt, stone, wood, forest, carpet
sounds/voices/     the villagers' mumbled "speech" (man, low man, woman, baba, monk), and
                   Bank-Cor singing: a greeting, the terms of the loan and the Ballad
                   of the Seven Days (in the game every line is arranged on the fly)
sounds/ambience/   seamless loops: day, night, rain, cave, inn, factory, quiet room
sounds/music/      seamless loops of each mood: title, explore, night, tavern, church,
                   tower, cave, combat, boiling. The game improvises its music live, so
                   these are one performance of each.
                   nuya_nicaieri_in_rigmani — Nuya's hit, the whole song. (In the game
                   it plays through the little speakers of his boom box.)
                   manele_turbo — the manea in Turbo's Dacia (in the game it comes
                   muffled through the tinted glass, louder as the car comes)
WAV files are 44.1 kHz, 16-bit, mono; the Ogg Vorbis files are 44.1 kHz mono
(quality 4, about 80 kbit/s). If a tool wants WAV, convert them with Audacity or
  ffmpeg -i music_title.ogg music_title.wav

LICENCE
-------
MIT, like the game: use them in anything, commercial or not; keep the copyright notice
(LICENSE.txt). Everything was made by code for this game; there are no third-party
models, textures or recordings. «Nicăieri în Rigmani» — words and music written for
this game. The sign lettering uses the Cinzel and EB Garamond fonts (SIL Open Font
License, see fonts/).

Any resemblance to actual grandmothers is purely unavoidable.
`;
  fs.writeFileSync(path.join(out, 'README.txt'), text);
}
