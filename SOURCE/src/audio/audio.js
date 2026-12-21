// All sound is synthesised at runtime with WebAudio: no recordings, no samples,
// no licences to worry about. Folk-ish music, ambience, footsteps, mumbled
// "speech" and every clink of every jar.
import { G } from '../game.js';

const NOTE = (n) => 440 * Math.pow(2, (n - 69) / 12);
// D "Romanian minor"-ish scale (D E F G# A B C) — the doina sound
const SCALE = [0, 2, 3, 6, 7, 9, 10];

export class Audio {
  constructor() {
    this.ctx = null;
    this.ready = false;
    this.music = null;
    this.musicMood = null;
    this.amb = {};
  }

  // Must be called from a user gesture.
  init() {
    if (this.ctx) { if (this.ctx.state === 'suspended') this.ctx.resume(); return; }
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    this.ctx = ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.sfxBus = ctx.createGain(); this.sfxBus.connect(this.master);
    this.musicBus = ctx.createGain(); this.musicBus.connect(this.master);
    this.ambBus = ctx.createGain(); this.ambBus.connect(this.master);
    // simple reverb for music and interiors
    this.verb = ctx.createConvolver();
    this.verb.buffer = this.makeImpulse(2.4, 2.2);
    this.verbGain = ctx.createGain(); this.verbGain.gain.value = 0.22;
    this.verb.connect(this.verbGain); this.verbGain.connect(this.master);
    this.noise = this.makeNoise(2);
    this.applyVolumes();
    this.ready = true;
  }

  applyVolumes() {
    if (!this.ctx) return;
    const s = G.settings;
    this.master.gain.value = s.masterVolume;
    this.musicBus.gain.value = s.musicVolume * 0.5;
    this.sfxBus.gain.value = s.sfxVolume;
    this.ambBus.gain.value = s.sfxVolume * 0.7;
  }

  makeNoise(sec) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(1, n, ctx.sampleRate), d = b.getChannelData(0);
    for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
    return b;
  }
  makeImpulse(sec, decay) {
    const ctx = this.ctx, n = Math.floor(ctx.sampleRate * sec);
    const b = ctx.createBuffer(2, n, ctx.sampleRate);
    for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / n, decay); }
    return b;
  }

  // ------------------------------------------------------------ primitives
  env(g, t, a, peak, d, sus = 0) {
    g.gain.cancelScheduledValues(t);
    g.gain.setValueAtTime(0.0001, t);
    g.gain.linearRampToValueAtTime(peak, t + a);
    g.gain.exponentialRampToValueAtTime(Math.max(0.0001, sus || 0.0001), t + a + d);
  }
  tone(freq, dur, { type = 'sine', vol = 0.3, a = 0.005, out = this.sfxBus, t = 0, slide = 0, detune = 0 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const o = ctx.createOscillator(); o.type = type; o.frequency.setValueAtTime(freq, t0); o.detune.value = detune;
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(20, freq * slide), t0 + dur);
    const g = ctx.createGain(); this.env(g, t0, a, vol, dur);
    o.connect(g); g.connect(out); o.start(t0); o.stop(t0 + a + dur + 0.05);
    return { o, g };
  }
  burst(dur, { vol = 0.3, f = 1200, q = 1, type = 'bandpass', out = this.sfxBus, t = 0, a = 0.002, slide = 0 } = {}) {
    const ctx = this.ctx; if (!ctx) return;
    const t0 = ctx.currentTime + t;
    const s = ctx.createBufferSource(); s.buffer = this.noise; s.loop = true;
    const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.setValueAtTime(f, t0); fl.Q.value = q;
    if (slide) fl.frequency.exponentialRampToValueAtTime(Math.max(30, f * slide), t0 + dur);
    const g = ctx.createGain(); this.env(g, t0, a, vol, dur);
    s.connect(fl); fl.connect(g); g.connect(out);
    s.start(t0, Math.random()); s.stop(t0 + a + dur + 0.05);
  }
  pluck(freq, dur = 1.2, vol = 0.2, out = this.musicBus, t = 0) {
    // cheap Karplus-Strong-like: filtered triangle with fast decay + harmonics
    this.tone(freq, dur, { type: 'triangle', vol, a: 0.002, out, t });
    this.tone(freq * 2, dur * 0.5, { type: 'sine', vol: vol * 0.35, a: 0.002, out, t });
    this.tone(freq * 3.01, dur * 0.25, { type: 'sine', vol: vol * 0.15, a: 0.002, out, t });
  }

  // ------------------------------------------------------------ sfx
  // vol < 1 plays the sound quieter (further away), through a gain of its own.
  play(name, vol = 1) {
    if (!this.ready) return;
    if (!(vol < 0.999)) { this.sfx(name); return; }
    const bus = this.sfxBus, g = this.ctx.createGain();
    g.gain.value = Math.max(0, vol);
    g.connect(bus);
    this.sfxBus = g;
    try { this.sfx(name); } finally { this.sfxBus = bus; }
    setTimeout(() => { try { g.disconnect(); } catch (_) { /* gone */ } }, 4000);
  }

  sfx(name) {
    const T = (f, d, o) => this.tone(f, d, o), B = (d, o) => this.burst(d, o);
    switch (name) {
      case 'uiClick': T(900, 0.04, { type: 'square', vol: 0.05 }); break;
      case 'uiOpen': T(520, 0.08, { type: 'triangle', vol: 0.08 }); T(780, 0.1, { type: 'triangle', vol: 0.06, t: 0.05 }); break;
      case 'uiClose': T(700, 0.07, { type: 'triangle', vol: 0.07 }); T(470, 0.09, { type: 'triangle', vol: 0.05, t: 0.04 }); break;
      case 'pickup': B(0.06, { f: 2500, q: 2, vol: 0.12 }); T(660, 0.05, { type: 'triangle', vol: 0.06 }); break;
      case 'pickupJar': case 'eatJar':
        T(2100, 0.25, { vol: 0.07 }); T(3150, 0.18, { vol: 0.05, t: 0.01 }); T(1580, 0.3, { vol: 0.04, t: 0.02 });
        if (name === 'eatJar') { B(0.12, { f: 600, q: 0.8, vol: 0.2, t: 0.15 }); B(0.1, { f: 500, q: 0.8, vol: 0.18, t: 0.35 }); }
        break;
      case 'drop': B(0.08, { f: 400, q: 1, vol: 0.2 }); break;
      case 'eat': B(0.1, { f: 700, q: 0.7, vol: 0.2 }); B(0.1, { f: 600, q: 0.7, vol: 0.18, t: 0.18 }); B(0.1, { f: 650, q: 0.7, vol: 0.16, t: 0.36 }); break;
      case 'drink': for (let i = 0; i < 4; i++) T(300 + Math.random() * 80, 0.09, { type: 'sine', vol: 0.12, t: i * 0.16, slide: 1.6 }); break;
      case 'coins': for (let i = 0; i < 3; i++) T(2600 + Math.random() * 900, 0.12, { type: 'square', vol: 0.025, t: i * 0.05 }); break;
      case 'equip': B(0.07, { f: 1800, q: 3, vol: 0.12 }); T(320, 0.06, { type: 'square', vol: 0.04 }); break;
      case 'door': B(0.25, { f: 300, q: 0.6, vol: 0.25 }); T(140, 0.2, { type: 'triangle', vol: 0.12, t: 0.12 }); break;
      case 'doorClose': B(0.12, { f: 200, q: 0.6, vol: 0.3 }); T(90, 0.15, { type: 'sine', vol: 0.25 }); break;
      case 'creak': this.tone(220, 0.5, { type: 'sawtooth', vol: 0.04, slide: 1.5 }); this.tone(240, 0.4, { type: 'sawtooth', vol: 0.03, slide: 0.7, t: 0.2 }); break;
      case 'locked': B(0.06, { f: 1500, q: 4, vol: 0.15 }); B(0.06, { f: 1300, q: 4, vol: 0.13, t: 0.09 }); break;
      case 'unlock': B(0.05, { f: 2200, q: 5, vol: 0.15 }); T(1200, 0.08, { type: 'square', vol: 0.04, t: 0.08 }); break;
      case 'containerOpen': B(0.18, { f: 500, q: 0.8, vol: 0.18 }); break;
      case 'scrape': B(0.7, { f: 250, q: 0.7, vol: 0.3, slide: 1.8 }); break;
      case 'stamp': B(0.05, { f: 300, q: 0.5, vol: 0.5 }); T(80, 0.12, { vol: 0.4 }); break;
      case 'page': B(0.18, { f: 3500, q: 0.6, vol: 0.08, type: 'highpass' }); break;
      case 'jump': B(0.06, { f: 600, q: 0.8, vol: 0.06 }); break;
      case 'land': B(0.08, { f: 250, q: 0.6, vol: 0.2 }); break;
      case 'hurt': T(170, 0.18, { type: 'sawtooth', vol: 0.12, slide: 0.6 }); B(0.08, { f: 400, vol: 0.2 }); break;
      case 'block': B(0.06, { f: 2600, q: 6, vol: 0.2 }); T(900, 0.12, { type: 'square', vol: 0.05 }); break;
      case 'swing': B(0.16, { f: 900, q: 1.2, vol: 0.12, slide: 2.2 }); break;
      case 'hit': B(0.07, { f: 350, q: 0.7, vol: 0.4 }); T(110, 0.1, { vol: 0.3, slide: 0.5 }); break;
      case 'hitMetal': B(0.05, { f: 3200, q: 8, vol: 0.2 }); T(1400, 0.25, { vol: 0.08 }); break;
      // wood on wood: the bats of the Zacuscari meeting in the square
      case 'batClack': B(0.035, { f: 1250 + Math.random() * 300, q: 4, vol: 0.32 }); T(520 + Math.random() * 80, 0.06, { type: 'triangle', vol: 0.09 }); T(170, 0.05, { vol: 0.08 }); break;
      // a slipper, applied with conviction
      case 'slap': B(0.05, { f: 2200, q: 0.9, vol: 0.38, type: 'highpass' }); B(0.07, { f: 420, q: 0.8, vol: 0.22 }); break;
      // the welding arc: a crackle and a hiss
      case 'weld': for (let i = 0; i < 4; i++) B(0.018 + Math.random() * 0.03, { f: 3000 + Math.random() * 3000, q: 1.2, vol: 0.05 + Math.random() * 0.06, type: 'highpass', t: Math.random() * 0.12 }); B(0.16, { f: 5200, q: 0.5, vol: 0.025, type: 'highpass' }); break;
      // fat on the hot plate of Gheri's spit: a hiss, and a few pops
      case 'sizzle': B(0.55, { f: 4200, q: 0.6, vol: 0.045, type: 'highpass' }); for (let i = 0; i < 3; i++) B(0.012, { f: 2600 + Math.random() * 2000, q: 2, vol: 0.05 + Math.random() * 0.04, t: Math.random() * 0.45 }); break;
      // the drum of the cement mixer going round, with its load of gravel
      case 'mixer': B(0.42, { f: 140, q: 1.2, vol: 0.22, type: 'lowpass' }); for (let i = 0; i < 3; i++) B(0.03, { f: 900 + Math.random() * 500, q: 3, vol: 0.05, t: 0.06 + i * 0.12 + Math.random() * 0.05 }); break;
      case 'anvil': B(0.04, { f: 3400, q: 6, vol: 0.16 }); T(1650, 0.5, { vol: 0.07 }); T(2490, 0.32, { vol: 0.035, t: 0.004 }); T(4120, 0.18, { vol: 0.015, t: 0.006 }); break;
      case 'skillup': [0, 4, 7, 12].forEach((s, i) => T(NOTE(74 + s), 0.25, { type: 'triangle', vol: 0.07, t: i * 0.07 })); break;
      case 'questStart': [0, 7, 12].forEach((s, i) => this.pluck(NOTE(62 + s), 1.4, 0.16, this.sfxBus, i * 0.12)); break;
      case 'questDone': [0, 4, 7, 12, 16].forEach((s, i) => this.pluck(NOTE(62 + s), 1.8, 0.16, this.sfxBus, i * 0.1)); this.tone(NOTE(50), 1.5, { type: 'triangle', vol: 0.12, t: 0.4 }); break;
      case 'discover': [0, 3, 7].forEach((s, i) => this.pluck(NOTE(69 + s), 1.2, 0.12, this.sfxBus, i * 0.09)); break;
      case 'achievement': [0, 7, 12, 19].forEach((s, i) => T(NOTE(72 + s), 0.5, { type: 'triangle', vol: 0.08, t: i * 0.08 })); break;
      case 'radio': B(1.2, { f: 1800, q: 0.4, vol: 0.06 }); T(NOTE(67), 0.3, { type: 'square', vol: 0.03, t: 0.4 }); break;
      case 'bless': [0, 4, 7, 11, 14].forEach((s, i) => T(NOTE(64 + s), 1.6, { vol: 0.06, t: i * 0.05, a: 0.2 })); break;
      case 'bag': B(0.6, { f: 4000, q: 0.5, vol: 0.12, type: 'highpass' }); break;
      case 'babaCall': this.tone(NOTE(76), 0.7, { type: 'sawtooth', vol: 0.06, slide: 0.8 }); this.tone(NOTE(79), 1.1, { type: 'sawtooth', vol: 0.06, t: 0.6, slide: 0.7 }); break;
      case 'flame': B(0.9, { f: 600, q: 0.4, vol: 0.4, type: 'lowpass', slide: 2 }); break;
      case 'thunder': B(2.5, { f: 120, q: 0.3, vol: 0.6, type: 'lowpass', a: 0.05, slide: 0.5 }); break;
      case 'bark': T(380, 0.08, { type: 'sawtooth', vol: 0.08, slide: 0.7 }); B(0.06, { f: 700, vol: 0.12 }); break;
      // the night (systems/night.js): a rabid growl, a groan from under the ground, a bottle on a head,
      // and Aurica the crow (entities/crow.js)
      case 'growl': B(0.9, { f: 180, q: 2.2, vol: 0.28, a: 0.08, slide: 0.8 }); T(92, 0.85, { type: 'sawtooth', vol: 0.05, a: 0.06, slide: 0.92 }); break;
      case 'rabidBark': T(420, 0.07, { type: 'sawtooth', vol: 0.1, slide: 0.55 }); B(0.07, { f: 900, q: 1.5, vol: 0.16 }); T(380, 0.07, { type: 'sawtooth', vol: 0.08, slide: 0.6, t: 0.16 }); B(0.06, { f: 800, q: 1.5, vol: 0.12, t: 0.16 }); break;
      case 'groan': T(110 + Math.random() * 30, 1.4, { type: 'sawtooth', vol: 0.045, a: 0.25, slide: 0.75 }); B(1.3, { f: 320, q: 3, vol: 0.06, a: 0.3, slide: 0.7 }); break;
      case 'bottle': B(0.04, { f: 3600, q: 9, vol: 0.18 }); T(1900, 0.18, { vol: 0.05 }); T(2700, 0.12, { vol: 0.03 }); B(0.07, { f: 350, q: 0.7, vol: 0.32 }); break;
      case 'caw': T(1150, 0.16, { type: 'sawtooth', vol: 0.07, slide: 0.62 }); B(0.16, { f: 1500, q: 2.5, vol: 0.09, slide: 0.7 }); T(1050, 0.18, { type: 'sawtooth', vol: 0.06, slide: 0.6, t: 0.24 }); B(0.17, { f: 1400, q: 2.5, vol: 0.08, slide: 0.7, t: 0.24 }); break;
      case 'flap': for (let i = 0; i < 3; i++) B(0.06, { f: 520, q: 0.7, vol: 0.09, t: i * 0.11 }); break;
      case 'dig': B(0.5, { f: 260, q: 0.8, vol: 0.3, slide: 0.6 }); B(0.3, { f: 900, q: 0.6, vol: 0.06, t: 0.2 }); break;
      case 'screech': T(1800, 0.9, { type: 'sawtooth', vol: 0.03, slide: 0.85 }); B(0.9, { f: 2600, q: 4, vol: 0.12, slide: 0.8 }); break;
      case 'thud': B(0.12, { f: 140, q: 0.6, vol: 0.55 }); T(60, 0.25, { vol: 0.4, slide: 0.6 }); B(0.08, { f: 1200, q: 0.8, vol: 0.12 }); break;
      // the tunnel coming down (world/tunnel.js): a long low roar, stones knocking, gravel running
      case 'rockfall':
        B(3.6, { f: 75, q: 0.45, vol: 0.75, type: 'lowpass', a: 0.12, slide: 0.55 });
        B(2.6, { f: 340, q: 0.6, vol: 0.2, a: 0.35, slide: 0.7 });
        for (let i = 0; i < 16; i++) B(0.08 + Math.random() * 0.12, { f: 150 + Math.random() * 280, q: 0.7, vol: 0.2 + Math.random() * 0.25, t: 0.2 + Math.random() * 2.4 });
        for (let i = 0; i < 12; i++) B(0.035, { f: 1500 + Math.random() * 1800, q: 3, vol: 0.05, t: 0.4 + Math.random() * 2.2 });
        B(2.2, { f: 2600, q: 0.5, vol: 0.05, type: 'highpass', t: 1.0, a: 0.4 });
        break;
      case 'cluck': T(900, 0.05, { type: 'square', vol: 0.03, slide: 0.7 }); break;
      case 'honk': T(330, 0.25, { type: 'sawtooth', vol: 0.07, slide: 0.9 }); break;
      case 'gooseHonk': {
        // a domestic goose: two nasal blasts, the second lower
        const f = 0.92 + Math.random() * 0.16;
        for (const [t, hz, d] of [[0, 400, 0.16], [0.21, 335, 0.24]]) {
          T(hz * f, d, { type: 'sawtooth', vol: 0.055, slide: 0.86, t, a: 0.012 });
          T(hz * f * 2.01, d * 0.8, { type: 'square', vol: 0.014, slide: 0.86, t, a: 0.012 });
          B(d * 0.7, { f: 1500 * f, q: 2.5, vol: 0.05, t });
        }
        break;
      }
      case 'gooseHiss': B(0.75, { f: 3400, q: 0.8, vol: 0.13, type: 'highpass', a: 0.06, slide: 0.8 }); B(0.5, { f: 1200, q: 1.5, vol: 0.04, a: 0.05 }); break;
      case 'howl': this.tone(NOTE(64), 1.8, { type: 'sine', vol: 0.06, slide: 1.3, a: 0.4 }); break;
      case 'generator': for (let i = 0; i < 6; i++) B(0.08, { f: 160, q: 2, vol: 0.3, t: i * 0.11 }); break;
      case 'bell': [0, 0.01].forEach((d) => { T(NOTE(57) * (1 + d), 3.5, { vol: 0.18 }); T(NOTE(57) * 2.76, 2, { vol: 0.06 }); }); break;
      case 'cheer': for (let i = 0; i < 12; i++) B(0.4, { f: 600 + Math.random() * 900, q: 3, vol: 0.06, t: Math.random() * 0.8 }); break;
      case 'stir': B(0.35, { f: 380, q: 1.5, vol: 0.1 }); break;
      // a jar of your own, thrown (systems/battle.js): the whoosh, the glass, the zacuscă
      case 'throw': B(0.14, { f: 1000, q: 1.3, vol: 0.12, slide: 1.9 }); break;
      case 'jarSmash': for (let i = 0; i < 5; i++) B(0.03 + Math.random() * 0.05, { f: 2800 + Math.random() * 3600, q: 7, vol: 0.09 + Math.random() * 0.08, t: Math.random() * 0.1 }); B(0.1, { f: 320, q: 0.7, vol: 0.3 }); T(2300 + Math.random() * 900, 0.22, { vol: 0.035 }); break;
      case 'splat': B(0.2, { f: 480, q: 0.6, vol: 0.3, slide: 0.55 }); B(0.09, { f: 1300, q: 0.8, vol: 0.1, t: 0.05 }); break;
      case 'burn': B(0.6, { f: 2500, q: 0.4, vol: 0.2, type: 'highpass' }); break;
      case 'busEngine': B(1.5, { f: 90, q: 1, vol: 0.3, type: 'lowpass' }); break;
      case 'busDoor': B(0.4, { f: 1600, q: 0.6, vol: 0.2, slide: 0.4 }); break;
      case 'busBrake': T(2350, 0.7, { type: 'sawtooth', vol: 0.025, slide: 0.92 }); T(2900, 0.5, { type: 'sine', vol: 0.02, t: 0.08 }); B(0.9, { f: 3000, q: 0.6, vol: 0.08, type: 'highpass', t: 0.5, slide: 0.5 }); break;
      case 'till':
        for (let i = 0; i < 4; i++) B(0.035, { f: 2400 + i * 150, q: 5, vol: 0.12, t: i * 0.07 });
        B(0.09, { f: 380, q: 0.7, vol: 0.35, t: 0.32 }); T(95, 0.12, { vol: 0.25, t: 0.32 });
        T(2950, 0.6, { vol: 0.06, t: 0.45 }); T(4420, 0.4, { vol: 0.03, t: 0.45 });
        for (let i = 0; i < 6; i++) B(0.05, { f: 5200, q: 0.8, vol: 0.05, type: 'highpass', t: 0.62 + i * 0.06 });
        break;
      case 'trikeBell': for (const t of [0, 0.17]) { T(2650, 0.4, { vol: 0.07, t }); T(3310, 0.3, { vol: 0.045, t }); T(5300, 0.12, { vol: 0.02, t }); } break;
      // the intercom of Bloc A1 (systems/bloc.js): the ring upstairs, and the buzz of the door (1981, relay of 1997)
      case 'intercom': for (const t of [0, 0.42]) { T(740, 0.3, { type: 'square', vol: 0.035, t }); T(587, 0.3, { type: 'square', vol: 0.03, t: t + 0.15 }); } break;
      case 'buzz': T(118, 0.75, { type: 'sawtooth', vol: 0.07 }); T(236, 0.75, { type: 'square', vol: 0.025 }); B(0.7, { f: 900, q: 1.2, vol: 0.05 }); break;
      default: break;
    }
  }

  footstep(surface, vol = 1) {
    if (!this.ready) return;
    const S = { grass: [520, 0.6, 0.09], dirt: [420, 0.8, 0.12], mud: [260, 1.4, 0.16], asphalt: [900, 1.0, 0.1], stone: [1300, 1.6, 0.12], wood: [330, 2.0, 0.16], forest: [600, 0.5, 0.11], carpet: [300, 0.5, 0.06] }[surface] || [600, 1, 0.1];
    this.burst(0.06 + Math.random() * 0.03, { f: S[0] * (0.85 + Math.random() * 0.3), q: S[1], vol: S[2] * vol });
    if (surface === 'wood') this.tone(120 + Math.random() * 30, 0.06, { vol: 0.05 * vol });
  }

  // Mumbled "speech": formant-filtered buzz syllables. Not a language. Mostly.
  mumble(voice = 1, text = '', pos = null, kind = 'man') {
    if (!this.ready || !text) return;
    if (pos && G.player && G.player.pos.distanceTo(pos) > 16) return;
    const ctx = this.ctx;
    const base = (kind === 'baba' || kind === 'woman' ? 210 : kind === 'monk' || kind === 'priest' ? 105 : 125) * voice;
    const syll = Math.min(14, Math.max(2, Math.round(text.length / 9)));
    let t = ctx.currentTime + 0.02;
    for (let i = 0; i < syll; i++) {
      const d = 0.07 + Math.random() * 0.09;
      const o = ctx.createOscillator(); o.type = 'sawtooth';
      const f0 = base * (1 + (Math.random() - 0.5) * 0.25) * (i === syll - 1 ? 0.85 : 1);
      o.frequency.setValueAtTime(f0, t);
      o.frequency.linearRampToValueAtTime(f0 * (0.9 + Math.random() * 0.2), t + d);
      const f1 = ctx.createBiquadFilter(); f1.type = 'bandpass'; f1.Q.value = 6; f1.frequency.value = [700, 400, 300, 600, 500][Math.floor(Math.random() * 5)] * (voice > 1.2 ? 1.2 : 1);
      const f2 = ctx.createBiquadFilter(); f2.type = 'bandpass'; f2.Q.value = 8; f2.frequency.value = [1100, 2000, 2300, 900, 1700][Math.floor(Math.random() * 5)];
      const g = ctx.createGain(); this.env(g, t, 0.015, 0.09, d);
      o.connect(f1); o.connect(f2); f1.connect(g); f2.connect(g); g.connect(this.sfxBus);
      o.start(t); o.stop(t + d + 0.05);
      t += d + (Math.random() < 0.2 ? 0.08 : 0.02);
    }
  }

  // The same, down a telephone line: narrow, a little crackly, a little far.
  phoneVoice(voice = 1, text = '', kind = 'man') {
    if (!this.ready || !text) return;
    const ctx = this.ctx;
    if (!this.phoneBus) {
      const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 420;
      const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2900;
      const sh = ctx.createWaveShaper();
      const c = new Float32Array(256); for (let i = 0; i < 256; i++) { const x = i / 128 - 1; c[i] = Math.tanh(x * 2.2); }
      sh.curve = c;
      const g = ctx.createGain(); g.gain.value = 0.8;
      hp.connect(lp); lp.connect(sh); sh.connect(g); g.connect(this.sfxBus);
      this.phoneBus = hp;
    }
    const bus = this.sfxBus;
    this.sfxBus = this.phoneBus;
    try { this.mumble(voice, text, null, kind); } finally { this.sfxBus = bus; }
    this.burst(Math.min(3, 0.3 + text.length * 0.03), { f: 3200, q: 0.4, vol: 0.006, type: 'highpass' });
  }

  // ------------------------------------------------------------ ambience
  setAmbience(kind) {
    if (!this.ready || this.ambKind === kind) return;
    this.ambKind = kind;
    const ctx = this.ctx;
    for (const k of Object.keys(this.amb)) { const a = this.amb[k]; a.g.gain.setTargetAtTime(0, ctx.currentTime, 0.6); setTimeout(() => { try { a.src.stop(); } catch (_) { /* done */ } }, 3000); }
    this.amb = {};
    const loop = (name, f, q, vol, type = 'bandpass') => {
      const src = ctx.createBufferSource(); src.buffer = this.noise; src.loop = true;
      const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
      const g = ctx.createGain(); g.gain.value = 0; g.gain.setTargetAtTime(vol, ctx.currentTime, 1.2);
      src.connect(fl); fl.connect(g); g.connect(this.ambBus); src.start();
      this.amb[name] = { src, g, fl, vol };
    };
    if (kind === 'exterior') { loop('wind', 400, 0.4, 0.05, 'lowpass'); loop('rain', 2600, 0.3, 0, 'highpass'); }
    else if (kind === 'cave' || kind === 'cellar') loop('drone', 120, 0.8, 0.05, 'lowpass');
    else if (kind === 'tavern') loop('room', 500, 0.5, 0.025, 'lowpass');
    else if (kind === 'factory') loop('hum', 90, 4, 0.06);
    else loop('room', 250, 0.6, 0.012, 'lowpass');
  }

  updateAmbience(dt) {
    if (!this.ready) return;
    const ext = G.cells?.current?.exterior;
    const rain = G.weather?.cur.rain || 0;
    if (this.amb.rain) this.amb.rain.g.gain.setTargetAtTime(rain * 0.12, this.ctx.currentTime, 0.5);
    if (this.amb.wind) this.amb.wind.g.gain.setTargetAtTime(0.035 + (G.weather?.cur.overcast || 0) * 0.04, this.ctx.currentTime, 1);
    // birds by day, crickets by night
    this._critT = (this._critT || 0) - dt;
    if (ext && this._critT <= 0 && rain < 0.3) {
      const night = G.sky?.state.night || 0;
      if (night > 0.5) {
        this._critT = 0.3 + Math.random() * 0.5;
        for (let i = 0; i < 3; i++) this.tone(4200 + Math.random() * 300, 0.03, { type: 'sine', vol: 0.012, t: i * 0.06, out: this.ambBus });
      } else {
        this._critT = 1.5 + Math.random() * 5;
        const f = 2400 + Math.random() * 1800, n = 2 + Math.floor(Math.random() * 4);
        for (let i = 0; i < n; i++) this.tone(f * (1 + (Math.random() - 0.5) * 0.15), 0.07, { type: 'sine', vol: 0.02, t: i * 0.11, slide: 1.25, out: this.ambBus });
      }
    }
  }

  // ------------------------------------------------------------ music
  setMusic(mood) {
    if (!this.ready || this.musicMood === mood) return;
    this.musicMood = mood;
    this._musicT = 0.5;
    this._bar = 0;
  }

  updateMusic(dt) {
    if (!this.ready || !this.musicMood || this.musicMood === 'none') return;
    this._musicT -= dt;
    if (this._musicT > 0) return;
    const mood = this.musicMood;
    const M = {
      title: { bpm: 54, root: 50, voice: 'flute', density: 0.55, drone: true },
      explore: { bpm: 72, root: 50, voice: 'flute', density: 0.35, drone: false, rest: 0.35 },
      night: { bpm: 50, root: 45, voice: 'flute', density: 0.25, drone: true, rest: 0.5 },
      tavern: { bpm: 132, root: 57, voice: 'accordion', density: 0.85, drone: false, bass: true },
      church: { bpm: 40, root: 48, voice: 'choir', density: 0.6, drone: true },
      tower: { bpm: 60, root: 52, voice: 'pluck', density: 0.5, drone: true },
      cave: { bpm: 44, root: 40, voice: 'pluck', density: 0.25, drone: true, rest: 0.4 },
      combat: { bpm: 150, root: 52, voice: 'accordion', density: 0.9, bass: true },
      boiling: { bpm: 140, root: 55, voice: 'accordion', density: 0.9, bass: true },
    }[mood] || null;
    if (!M) { this._musicT = 2; return; }
    const beat = 60 / M.bpm;
    this._bar = (this._bar || 0) + 1;
    // phrases of 8 notes, sometimes a rest bar
    if (M.rest && Math.random() < M.rest * 0.4) { this._musicT = beat * 4; return; }
    const out = this.musicBus;
    const t0 = 0.05;
    if (M.drone && this._bar % 4 === 1) {
      this.tone(NOTE(M.root - 12), beat * 8, { type: 'triangle', vol: 0.05, a: 0.8, out });
      this.tone(NOTE(M.root - 5), beat * 8, { type: 'sine', vol: 0.025, a: 1.2, out });
    }
    let deg = this._deg ?? 0;
    for (let i = 0; i < 8; i++) {
      if (Math.random() > M.density) continue;
      deg += Math.round((Math.random() - 0.45) * 3);
      deg = Math.max(-2, Math.min(9, deg));
      const oct = Math.floor(deg / 7), sd = ((deg % 7) + 7) % 7;
      const n = M.root + 12 + oct * 12 + SCALE[sd];
      const t = t0 + i * beat / 2;
      const len = beat / 2 * (Math.random() < 0.25 ? 2 : 1);
      if (M.voice === 'flute') {
        this.tone(NOTE(n), len * 1.1, { type: 'sine', vol: 0.07, a: 0.04, out, t });
        this.tone(NOTE(n) * 2, len, { type: 'sine', vol: 0.012, a: 0.06, out, t });
        this.burst(0.05, { f: NOTE(n) * 2, q: 2, vol: 0.01, out, t });
      } else if (M.voice === 'accordion') {
        this.tone(NOTE(n), len * 0.9, { type: 'sawtooth', vol: 0.025, a: 0.01, out, t, detune: -6 });
        this.tone(NOTE(n), len * 0.9, { type: 'sawtooth', vol: 0.025, a: 0.01, out, t, detune: 6 });
      } else if (M.voice === 'choir') {
        this.tone(NOTE(n - 12), len * 2.2, { type: 'triangle', vol: 0.05, a: 0.3, out, t });
        this.tone(NOTE(n - 5), len * 2.2, { type: 'sine', vol: 0.03, a: 0.4, out, t });
      } else {
        this.pluck(NOTE(n), len * 3, 0.07, out, t);
      }
    }
    this._deg = deg;
    if (M.bass) {
      for (let i = 0; i < 4; i++) {
        const t = t0 + i * beat;
        this.tone(NOTE(M.root - 12 + (i % 2 ? 7 : 0)), beat * 0.4, { type: 'triangle', vol: 0.07, out, t });
        if (i % 2) this.burst(0.05, { f: 3000, q: 1, vol: 0.02, out, t: t + beat / 2 });
      }
    }
    this._musicT = beat * 4;
  }

  update(dt) {
    if (!this.ready) return;
    this.updateAmbience(dt);
    this.updateMusic(dt);
  }
}
