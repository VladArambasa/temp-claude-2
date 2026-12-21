// Renders the game's synthesised sound to WAV files, offline and faster than
// real time: every sound effect, footsteps, mumbled voices, the ambiences, the
// music moods (as seamless loops) and Nuya's hit. run.cjs then turns the long
// ones (music, ambience) into Ogg Vorbis.
import { G } from '/src/game.js';
import { Audio } from '/src/audio/audio.js';
import { save, manifest, log } from './util.js';
import { renderSong, SONG_LENGTH, sing } from '/src/audio/nuyaSong.js';
import { _choir } from '/src/audio/choir.js';
import { ManeleLoop, MANELE_LOOP } from '/src/audio/manele.js';

const RATE = 44100;

// The game's Audio class schedules everything at ctx.currentTime + offset. An
// OfflineAudioContext's clock stands still until rendering, so the exporter
// hands it a context whose currentTime it moves forward itself.
function offlineAudio(seconds) {
  const real = new OfflineAudioContext(1, Math.ceil(seconds * RATE), RATE);
  const clock = { t: 0 };
  const ctx = new Proxy(real, {
    get(target, prop) {
      if (prop === 'currentTime') return clock.t;
      const v = Reflect.get(target, prop, target);
      return typeof v === 'function' ? v.bind(target) : v;
    },
  });
  const A = new Audio();
  A.ctx = ctx;
  A.master = real.createGain(); A.master.connect(real.destination);
  A.sfxBus = real.createGain(); A.sfxBus.connect(A.master);
  A.musicBus = real.createGain(); A.musicBus.connect(A.master);
  A.ambBus = real.createGain(); A.ambBus.connect(A.master);
  A.noise = A.makeNoise(2);
  A.ready = true;
  return { A, real, clock };
}

function wav16(x) {
  const n = x.length;
  const buf = new ArrayBuffer(44 + n * 2);
  const dv = new DataView(buf);
  const str = (o, s) => { for (let i = 0; i < s.length; i++) dv.setUint8(o + i, s.charCodeAt(i)); };
  str(0, 'RIFF'); dv.setUint32(4, 36 + n * 2, true); str(8, 'WAVE');
  str(12, 'fmt '); dv.setUint32(16, 16, true); dv.setUint16(20, 1, true); dv.setUint16(22, 1, true);
  dv.setUint32(24, RATE, true); dv.setUint32(28, RATE * 2, true); dv.setUint16(32, 2, true); dv.setUint16(34, 16, true);
  str(36, 'data'); dv.setUint32(40, n * 2, true);
  for (let i = 0; i < n; i++) dv.setInt16(44 + i * 2, Math.max(-32768, Math.min(32767, Math.round(x[i] * 32767))), true);
  return buf;
}

function normalize(x, peakDb = -1) {
  let peak = 0;
  for (let i = 0; i < x.length; i++) peak = Math.max(peak, Math.abs(x[i]));
  if (peak < 1e-6) return { x, peak };
  const g = Math.min(Math.pow(10, peakDb / 20) / peak, 40);
  for (let i = 0; i < x.length; i++) x[i] *= g;
  return { x, peak };
}

// cut trailing silence, short fade at the end
function trim(x) {
  let last = x.length - 1;
  while (last > 0 && Math.abs(x[last]) < 2e-4) last--;
  const end = Math.min(x.length, last + Math.round(RATE * 0.03));
  const y = x.slice(0, Math.max(end, Math.round(RATE * 0.05)));
  const f = Math.min(y.length, Math.round(RATE * 0.006));
  for (let i = 0; i < f; i++) y[y.length - 1 - i] *= i / f;
  return y;
}

// make a seamless loop of `len` seconds from a render of len + xf seconds
function loopify(x, len, xf) {
  const L = Math.round(len * RATE), X = Math.round(xf * RATE);
  const y = x.slice(0, L);
  for (let i = 0; i < X; i++) { const w = i / X; y[i] = x[i] * w + x[L + i] * (1 - w); }
  return y;
}

async function write(path, x, notes, loop = false) {
  const bytes = await save(path, wav16(x));
  manifest.push({ file: path, category: path.split('/')[1], name: path.split('/').pop().replace('.wav', ''), triangles: '', kb: Math.round(bytes / 1024), size_m: `${(x.length / RATE).toFixed(2)} s`, animations: loop ? 'loop' : '', notes });
}

const SFX = {
  uiClick: 'Menu click', uiOpen: 'Menu opens', uiClose: 'Menu closes', pickup: 'Pick up an item', pickupJar: 'Pick up a jar (glass clink)', eatJar: 'Eat from a jar',
  drop: 'Drop an item', eat: 'Eat', drink: 'Drink', coins: 'Coins', equip: 'Equip', door: 'Door opens', doorClose: 'Door closes', creak: 'Creak', locked: 'Locked',
  unlock: 'Unlock', containerOpen: 'Open a container', scrape: 'Scrape', stamp: 'Rubber stamp', page: 'Turn a page', jump: 'Jump', land: 'Land', hurt: 'Get hurt',
  block: 'Block', swing: 'Weapon swing', hit: 'Hit', hitMetal: 'Hit metal', skillup: 'Skill increased', questStart: 'Quest started', questDone: 'Quest completed',
  discover: 'Location discovered', achievement: 'Achievement', radio: 'Radio static', bless: 'Blessing of the Borcan', bag: 'Ward of the Plastic Bag',
  babaCall: 'Call of the Baba', flame: 'Moldavian Flame', thunder: 'Thunder', bark: 'Dog bark', cluck: 'Chicken', honk: 'Goose honk (short)', gooseHonk: 'Goose honk (a domestic goose, twice)', gooseHiss: 'Goose hiss', howl: 'Wolf howl',
  generator: 'Generator starts', bell: 'Church bell', cheer: 'Crowd cheers', stir: 'Stirring the cauldron', burn: 'Something burns', busEngine: 'Bus engine',
  busDoor: 'Bus door', busBrake: 'Bus air brakes', trikeBell: "Nuya's tricycle bell",
  anvil: 'Hammer on the anvil (the Ceaunari\'s forge)', batClack: 'Two bats meet (the Zacuscari)', slap: 'A slipper, applied with conviction', weld: 'The welding arc',
  mixer: 'The concrete mixer turning', sizzle: 'Fat on the hot plate of Gheri\'s spit',
  // the night (systems/night.js) and Aurica the crow
  growl: 'A rabid dog growls', rabidBark: 'A rabid dog barks', groan: 'A risen voter of the PLM groans', bottle: 'A bottle, on somebody\'s head',
  dig: 'Earth thrown up (the voters rise)', screech: 'Tyres screech (Turbo)', thud: 'Hit by a car (Turbo); a stone landing', caw: 'Aurica caws', flap: 'Aurica\'s wings',
  // the tunnel (world/tunnel.js)
  rockfall: 'The tunnel comes down again: a long roar, stones, gravel running',
};

export async function exportAudio({ musicSeconds = 40, ambienceSeconds = 24 } = {}) {
  log('audio: sound effects');
  for (const [name, notes] of Object.entries(SFX)) {
    const { A, real } = offlineAudio(5);
    A.play(name);
    const buf = await real.startRendering();
    const x = trim(normalize(Float32Array.from(buf.getChannelData(0))).x);
    await write(`sounds/sfx/${name}.wav`, x, notes);
  }
  log('audio: footsteps');
  for (const s of ['grass', 'dirt', 'mud', 'asphalt', 'stone', 'wood', 'forest', 'carpet']) {
    for (let v = 1; v <= 4; v++) {
      const { A, real } = offlineAudio(0.5);
      A.footstep(s, 1);
      const buf = await real.startRendering();
      await write(`sounds/footsteps/footstep_${s}_${v}.wav`, trim(normalize(Float32Array.from(buf.getChannelData(0)), -3).x), `Footstep on ${s}`);
    }
  }
  log('audio: voices');
  const voices = [['man', 1.0], ['man_low', 0.8, 'man'], ['woman', 1.25, 'woman'], ['baba', 1.45, 'baba'], ['monk', 0.95, 'monk']];
  const lines = ['Da.', 'The peppers know when you are lazy.', 'Did you hear about Costel and the transformer? Of course you did. I told everyone.'];
  for (const [label, voice, kind = 'man'] of voices) {
    for (let i = 0; i < lines.length; i++) {
      const { A, real } = offlineAudio(4);
      A.mumble(voice, lines[i], null, kind);
      const buf = await real.startRendering();
      await write(`sounds/voices/mumble_${label}_${['short', 'medium', 'long'][i]}.wav`, trim(normalize(Float32Array.from(buf.getChannelData(0)), -2).x), `Mumbled "speech", ${label} voice`);
    }
  }

  log('audio: ambience');
  const AMB = [
    ['exterior_day', 'exterior', { night: 0 }, 'Wind and birds'],
    ['exterior_night', 'exterior', { night: 1 }, 'Wind and crickets'],
    ['exterior_rain', 'exterior', { night: 0, rain: 1, overcast: 1 }, 'Rain and wind'],
    ['cave', 'cave', {}, 'Cave drone'],
    ['tavern', 'tavern', {}, 'Inn room tone'],
    ['factory', 'factory', {}, 'Factory hum'],
    ['interior_room', 'interior', {}, 'Quiet room tone'],
  ];
  for (const [name, kind, o, notes] of AMB) {
    const warm = 8, xf = 3, total = warm + ambienceSeconds + xf;
    const { A, real, clock } = offlineAudio(total);
    const saved = { cur: G.cells.current, rain: G.weather.cur.rain, over: G.weather.cur.overcast, night: G.sky.state.night };
    try {
      G.cells.current = { exterior: kind === 'exterior', id: 'audio-export' };
      G.weather.cur.rain = o.rain || 0; G.weather.cur.overcast = o.overcast || 0; G.sky.state.night = o.night || 0;
      A.setAmbience(kind);
      for (clock.t = 0; clock.t < total; clock.t += 0.05) A.updateAmbience(0.05);
    } finally {
      G.cells.current = saved.cur; G.weather.cur.rain = saved.rain; G.weather.cur.overcast = saved.over; G.sky.state.night = saved.night;
    }
    const buf = await real.startRendering();
    const x = Float32Array.from(buf.getChannelData(0)).slice(Math.round(warm * RATE));
    await write(`sounds/ambience/${name}.wav`, normalize(loopify(x, ambienceSeconds, xf), -3).x, notes + ' (seamless loop)', true);
  }

  log('audio: music');
  const MUSIC = [
    ['title', 'Title screen: slow doina over a drone'], ['explore', 'Exploring the valley by day'], ['night', 'The valley at night'],
    ['tavern', 'Inn: fast accordion with bass'], ['church', 'Church: low choir'], ['tower', "Dr. Ceapă's tower"], ['cave', 'Caves'],
    ['combat', 'Combat'], ['boiling', 'The Great Boiling'],
  ];
  for (const [mood, notes] of MUSIC) {
    const xf = 4, total = musicSeconds + xf + 2;
    const { A, real, clock } = offlineAudio(total);
    A.musicMood = mood; A._musicT = 0; A._bar = 0;
    for (clock.t = 0; clock.t < total - 1; clock.t += 0.02) A.updateMusic(0.02);
    const buf = await real.startRendering();
    const x = Float32Array.from(buf.getChannelData(0));
    await write(`sounds/music/music_${mood}.wav`, normalize(loopify(x, musicSeconds, xf), -1.5).x, notes + ' (seamless loop)', true);
  }

  log('audio: Bank-Cor');
  const CHOIR = [
    ['bankcor_greeting', 'Toți: ♪ Bu-nă zi-ua, bu-nă zi-ua, bu-nă ziuaaa! ♪\nDorel: ♪ Welcome to Bank-Cor… ♪\nMihai: ♪ …where the interest is in harmony! ♪\nRemus: ♪ How may we help you, dear client? ♪', 'Bank-Cor greets a client: three voices, barbershop style'],
    ['bankcor_seven_is_the_law', 'Toți: ♪ For how many days? ♪\nDorel: ♪ One day: ten per cent! ♪\nRemus: ♪ Three days: twen-ty-five! ♪\nMihai: ♪ Seven days: fif-ty! ♪\nToți: ♪ Not a day more — se-ven is the law! ♪', 'Bank-Cor sings the terms of the loan'],
    ['bankcor_ballad_of_the_seven_days', 'Toți: ♪ On Monday he borrowed, on Tuesday he spent, ♪\nDorel: ♪ On Wednesday he wondered where all of it went, ♪\nMihai: ♪ On Thursday, on Friday, he hid in the hay, ♪\nRemus: ♪ On Saturday Feri came looking his way… ♪\nToți: ♪ And Sunday, and Sunday, was se-ven days! ♪', 'The Ballad of the Seven Days'],
  ];
  for (const [name, text, notes] of CHOIR) {
    let seed = 7;
    const rng = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647; };
    const comp = _choir.compose(_choir.parse(text), rng, 46);
    const { A, real } = offlineAudio(comp.total + 1.5);
    const out = real.createGain(); out.gain.value = 0.34; out.connect(A.sfxBus);
    for (const e of comp.ev) if (!e.speak) sing(real, out, 0.05 + e.t, e.n, e.d, e.s, { vol: e.vol });
    const buf = await real.startRendering();
    await write(`sounds/voices/${name}.wav`, trim(normalize(Float32Array.from(buf.getChannelData(0)), -1.5).x), notes + ' (in the game every line of theirs is arranged like this on the fly)');
  }

  log('audio: manele');
  {
    // what comes out of Turbo's Dacia: two turns of its four bars, full volume, the windows down
    const total = MANELE_LOOP * 2 + 1.5;
    const { A, real, clock } = offlineAudio(total);
    const m = new ManeleLoop(A);
    m.t0 = 0;
    for (clock.t = 0; clock.t < MANELE_LOOP * 2 - 0.3; clock.t += 0.05) m.update(1, 1);
    const buf = await real.startRendering();
    const x = Float32Array.from(buf.getChannelData(0)).slice(0, Math.round(MANELE_LOOP * 2 * RATE));
    await write('sounds/music/manele_turbo.wav', normalize(x, -1.5).x, 'The manea in Iancuț «Turbo»\'s Dacia: darbuka, bass and a lead in A «arăbească», 104 BPM — four bars, twice (seamless loop)', true);
  }

  log('audio: Nuya');
  // the whole song, start to finish (in the game it plays through his boom box)
  const buf = await renderSong({ boombox: false, rate: RATE });
  const x = trim(normalize(Float32Array.from(buf.getChannelData(0)), -1).x);
  await write('sounds/music/nuya_nicaieri_in_rigmani.wav', x, `Nuya — «Nicăieri în Rigmani», ${Math.floor(SONG_LENGTH / 60)}:${String(Math.round(SONG_LENGTH % 60)).padStart(2, '0')}, 128 BPM, A minor: the whole song`);
}
