// What comes out of Turbo's Dacia at two hundred on the counter (systems/night.js): a manea,
// synthesised like everything else in the valley — a darbuka groove (doum, tek), a bass on the
// doums, and a lead in A «arăbească» (A B♭ C♯ D E F G) with its trills, round and round in
// four bars. It plays through the car: muffled behind the tinted glass, louder as it comes.
const BPM = 104;
const E8 = 60 / BPM / 2;               // an eighth
const LOOP = 4 * 8 * E8;               // four bars of eight eighths
export const MANELE_LOOP = LOOP;       // (seconds; for the exporter)
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const N = { A3: 57, Bb3: 58, Cs4: 61, D4: 62, E4: 64, F4: 65, G4: 67, A4: 69, Bb4: 70, Cs5: 73, D5: 74, E5: 76, F5: 77, G5: 79, A5: 81 };
// the groove, in eighths: D doum, t tek, k a quiet tek
const GROOVE = ['D', 'k', 't', 'D', 'k', 't', 't', 'k'];
const BASS = [N.A3 - 12, N.A3 - 12, N.D4 - 12, N.A3 - 12];          // one root a bar: A, A, D, A (and E at the turn)
// the lead: [note, sixteenths] per bar (8 sixteenths... sixteen per bar)
const LEAD = [
  [['A4', 2], ['Bb4', 1], ['A4', 1], ['Cs5', 2], ['D5', 2], ['E5', 3], ['F5', 1], ['E5', 2], ['D5', 2]],
  [['Cs5', 2], ['Bb4', 1], ['Cs5', 1], ['A4', 4], [null, 2], ['E5', 1], ['F5', 1], ['G5', 2], ['F5', 2]],
  [['E5', 1], ['F5', 1], ['E5', 1], ['D5', 1], ['D5', 2], ['F5', 2], ['A5', 2], ['G5', 1], ['F5', 1], ['E5', 2], ['D5', 2]],
  [['Cs5', 1], ['D5', 1], ['Cs5', 1], ['Bb4', 1], ['A4', 2], ['Bb4', 1], ['Cs5', 1], ['E4', 2], ['F4', 1], ['E4', 1], ['A4', 4]],
];

export class ManeleLoop {
  constructor(audio) {
    this.A = audio;
    const ctx = audio.ctx;
    this.out = ctx.createGain(); this.out.gain.value = 0;
    this.lp = ctx.createBiquadFilter(); this.lp.type = 'lowpass'; this.lp.frequency.value = 700; this.lp.Q.value = 0.7;
    this.lp.connect(this.out); this.out.connect(audio.sfxBus);
    this.t0 = ctx.currentTime + 0.1;
    this.next = 0;            // index of the next eighth to schedule
    this.events = buildEvents();
  }
  // vol 0..1 (distance), open 0..1 (how much of the treble comes through the glass)
  update(vol, open) {
    const ctx = this.A.ctx, now = ctx.currentTime;
    this.out.gain.setTargetAtTime(Math.max(0, vol) * 0.5, now, 0.08);
    this.lp.frequency.setTargetAtTime(500 + 3800 * Math.max(0, Math.min(1, open)), now, 0.1);
    // schedule what falls in the next 0.35 s
    for (;;) {
      const loop = Math.floor(this.next / this.events.length), e = this.events[this.next % this.events.length];
      const t = this.t0 + loop * LOOP + e.t;
      if (t > now + 0.35) break;
      if (t > now - 0.02) this.play(e, Math.max(now, t));
      this.next++;
    }
  }
  play(e, t) {
    const ctx = this.A.ctx, out = this.lp;
    if (e.kind === 'D') {
      const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(48, t + 0.18);
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.9, t + 0.005); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.3);
      o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.35);
    } else if (e.kind === 't' || e.kind === 'k') {
      const s = ctx.createBufferSource(); s.buffer = this.A.noise;
      const f = ctx.createBiquadFilter(); f.type = 'bandpass'; f.frequency.value = e.kind === 't' ? 3200 : 4200; f.Q.value = 1.4;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(e.kind === 't' ? 0.5 : 0.18, t + 0.002); g.gain.exponentialRampToValueAtTime(0.0001, t + 0.07);
      s.connect(f); f.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + 0.1);
    } else if (e.kind === 'bass') {
      const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(e.n);
      const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 420;
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.32, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + e.d);
      o.connect(f); f.connect(g); g.connect(out); o.start(t); o.stop(t + e.d + 0.05);
    } else if (e.kind === 'lead') {
      // a reedy synth: square and saw a hair apart, with a fast vibrato, and a grace note before it
      const g = ctx.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(0.13, t + 0.012); g.gain.setTargetAtTime(0.0001, t + e.d * 0.8, 0.05);
      const lfo = ctx.createOscillator(); lfo.frequency.value = 6.2; const lg = ctx.createGain(); lg.gain.value = hz(e.n) * 0.012; lfo.connect(lg);
      for (const [type, det] of [['square', 0], ['sawtooth', 7]]) {
        const o = ctx.createOscillator(); o.type = type; o.detune.value = det;
        o.frequency.setValueAtTime(hz(e.n + (e.grace ? 1 : 0)), t); if (e.grace) o.frequency.setValueAtTime(hz(e.n), t + 0.04);
        lg.connect(o.frequency); o.connect(g); o.start(t); o.stop(t + e.d + 0.3);
      }
      lfo.start(t); lfo.stop(t + e.d + 0.3);
      g.connect(out);
    }
  }
  stop() {
    const ctx = this.A.ctx;
    this.out.gain.setTargetAtTime(0, ctx.currentTime, 0.05);
    setTimeout(() => { try { this.out.disconnect(); } catch (_) { /* gone */ } }, 600);
  }
}

function buildEvents() {
  const ev = [];
  for (let bar = 0; bar < 4; bar++) {
    GROOVE.forEach((k, i) => ev.push({ t: (bar * 8 + i) * E8, kind: k }));
    for (const i of [0, 3, 5]) ev.push({ t: (bar * 8 + i) * E8, kind: 'bass', n: bar === 3 && i === 5 ? N.E4 - 24 : BASS[bar], d: E8 * 1.6 });
    let s16 = 0;
    for (const [name, len] of LEAD[bar]) {
      if (name) ev.push({ t: bar * 8 * E8 + s16 * E8 / 2, kind: 'lead', n: N[name], d: len * E8 / 2, grace: len >= 2 && Math.random() < 0.5 });
      s16 += len;
    }
  }
  ev.sort((a, b) => a.t - b.t);
  return ev;
}
