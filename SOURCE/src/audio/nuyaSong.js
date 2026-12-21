// "Nicăieri în Rigmani" — the hit of Nuya, Csángó troubadour, performed live
// from a 1994 boom box on a yellow tricycle. Words and music: Nuya (and this
// file). Drums, oom-pah bass, accordion stabs, a furulya-style flute riff and a
// singing voice made of formant filters that sings the vowels of the lyrics.
//
// The song is data: a list of timed events. SongPlayer schedules them into
// WebAudio a moment ahead of time; renderSong() does the same offline.

const BPM = 128;
export const BEAT = 60 / BPM;
const E8 = BEAT / 2;        // eighth note
const BAR = 8 * E8;

const NOTE = { G2: 43, A2: 45, B2: 47, C3: 48, D3: 50, E3: 52, F3: 53, G3: 55, Gs3: 56, A3: 57, B3: 59, C4: 60, D4: 62, E4: 64, F4: 65, G4: 67, Gs4: 68, A4: 69, B4: 71, C5: 72, D5: 74, E5: 76, F5: 77 };
const hz = (m) => 440 * Math.pow(2, (m - 69) / 12);
const CHORDS = {
  Am: [57, 60, 64], Dm: [62, 65, 69], E: [56, 59, 64], G: [55, 59, 62], C: [55, 60, 64], F: [57, 60, 65],
};
const ROOT = { Am: 45, Dm: 50, E: 40, G: 43, C: 48, F: 41 };
const FIFTH = { Am: 52, Dm: 45, E: 47, G: 50, C: 43, F: 48 };

// ------------------------------------------------------------ the song
// Vocal bars: [syllable, eighths, note]; a null note is a rest.
const R = (n) => [null, n, null];
const V1 = [
  [['Am', 1, 'A3'], ['por', 1, 'A3'], ['nit', 1, 'C4'], ['pe', 1, 'A3'], ['tri', 1, 'E4'], ['ci', 1, 'D4'], ['cle', 1, 'C4'], ['tă', 1, 'B3']],
  [['gal', 1, 'B3'], ['be', 1, 'C4'], ['nă', 1, 'D4'], ['ca', 1, 'B3'], ['un', 1, 'G3'], ['ar', 1, 'A3'], ['dei', 2, 'B3']],
  [['Trei', 2, 'C4'], ['roți', 2, 'C4'], ['un', 1, 'E4'], ['ca', 1, 'D4'], ['se', 1, 'C4'], ['to', 1, 'B3']],
  [['fon', 2, 'A3'], ['și-un', 1, 'B3'], ['dor', 1, 'C4'], ['cât', 2, 'D4'], ['pen', 1, 'C4'], ['tru', 1, 'B3']],
  [['trei', 4, 'A3'], R(4)],
];
const V2 = [
  [['Am', 1, 'A3'], ['fost', 1, 'A3'], ['la', 1, 'C4'], ['Ba', 1, 'E4'], ['cău', 2, 'D4'], ['la', 1, 'C4'], ['Ro', 1, 'B3']],
  [['man', 2, 'B3'], ['și', 1, 'C4'], ['la', 1, 'D4'], ['O', 1, 'B3'], ['nești', 1, 'G3'], R(2)],
  [['Am', 1, 'C4'], ['în', 1, 'C4'], ['tre', 1, 'E4'], ['bat', 1, 'D4'], ['și-n', 1, 'C4'], ['Rig', 1, 'B3'], ['ma', 1, 'C4'], ['ni', 1, 'A3']],
  [['Ră', 2, 'E4'], ['ci', 1, 'D4'], ['tu', 1, 'C4'], ['ri', 1, 'B3'], ['a', 1, 'Gs3'], ['veți', 2, 'B3']],
  [['Nuu', 3, 'A3'], R(5)],
];
const CH = [
  [['Ni', 1, 'E4'], ['că', 1, 'D4'], ['ie', 1, 'C4'], ['ri', 1, 'B3'], ['ni', 1, 'D4'], ['că', 1, 'C4'], ['ie', 1, 'B3'], ['ri', 1, 'A3']],
  [['ni', 1, 'C4'], ['că', 1, 'B3'], ['ie', 1, 'A3'], ['ri', 1, 'Gs3'], ['în', 1, 'A3'], ['Rig', 1, 'B3'], ['ma', 1, 'C4'], ['ni', 1, 'A3']],
  [['Nus', 2, 'F4'], ['ră', 1, 'E4'], ['ci', 1, 'F4'], ['tu', 1, 'E4'], ['ri', 1, 'D4'], ['ca', 1, 'C4'], ['la', 1, 'D4']],
  [['ma', 2, 'E4'], ['mi', 3, 'A3'], R(3)],
  [['Ni', 1, 'E4'], ['că', 1, 'D4'], ['ie', 1, 'C4'], ['ri', 1, 'B3'], ['ni', 1, 'D4'], ['că', 1, 'C4'], ['ie', 1, 'B3'], ['ri', 1, 'A3']],
  [['hai', 2, 'E4'], ['hai', 2, 'D4'], ['hai', 2, 'C4'], ['Rig', 1, 'B3'], ['ma', 1, 'Gs3']],
  [['ni', 2, 'A3'], ['Nus', 1, 'C4'], ['ră', 1, 'D4'], ['ci', 1, 'E4'], ['tu', 1, 'F4'], ['ri', 1, 'E4'], ['ca', 1, 'D4']],
  [['la', 1, 'C4'], ['ma', 1, 'B3'], ['mi', 4, 'A3'], R(2)],
];
const BRIDGE = [
  [['U', 1, 'C4'], ['stu', 1, 'C4'], ['roi', 2, 'D4'], ['și', 1, 'C4'], ['pi', 1, 'C4'], ['ci', 1, 'D4'], ['o', 1, 'E4']],
  [['ru', 1, 'D4'], ['șe', 1, 'C4'], ['o', 1, 'B3'], ['noap', 1, 'D4'], ['te', 1, 'C4'], ['la', 1, 'B3'], ['ger', 2, 'G3']],
  [['Tre', 1, 'E4'], ['mu', 1, 'E4'], ['ră', 1, 'E4'], ['pe', 1, 'D4'], ['far', 1, 'C4'], ['fu', 1, 'D4'], ['ri', 1, 'E4'], ['e', 1, 'C4']],
  [['ca', 1, 'B3'], ['o', 1, 'B3'], ['stea', 2, 'E4'], ['pe', 1, 'D4'], ['cer', 3, 'B3']],
];
// furulya riffs: [note, sixteenths]
const RIFF = [['A4', 2], ['C5', 2], ['E5', 2], ['D5', 2], ['C5', 2], ['B4', 2], ['A4', 2], ['Gs4', 2],
  ['A4', 2], ['B4', 2], ['C5', 2], ['B4', 1], ['C5', 1], ['A4', 2], ['Gs4', 2], ['E4', 4]];
const SOLO = [['E5', 2], ['D5', 1], ['E5', 1], ['C5', 2], ['B4', 2], ['C5', 2], ['B4', 1], ['A4', 1], ['Gs4', 4],
  ['A4', 1], ['B4', 1], ['C5', 1], ['D5', 1], ['E5', 2], ['F5', 2], ['E5', 2], ['D5', 2], ['C5', 4],
  ['B4', 2], ['C5', 2], ['D5', 2], ['B4', 2], ['Gs4', 2], ['B4', 2], ['E5', 4],
  ['D5', 1], ['C5', 1], ['B4', 1], ['A4', 1], ['Gs4', 2], ['B4', 2], ['A4', 8]];

export const LYRICS_RO_EN = [
  ['Hai, Rigmani!', 'Come on, Rigmani!'],
  ['Am pornit pe tricicletă, galbenă ca un ardei,', 'I set off on my tricycle, yellow as a pepper,'],
  ['Trei roți, un casetofon și-un dor cât pentru trei.', 'three wheels, a boom box, and a longing big enough for three.'],
  ['Nicăieri, nicăieri, nicăieri în Rigmani', 'Nowhere, nowhere, nowhere in Rigmani'],
  ['Nu-s răcituri ca la mami!', 'are there răcituri like my mum makes!'],
  ['Nicăieri, nicăieri, hai, hai, hai, Rigmani,', 'Nowhere, nowhere — come on, come on, Rigmani —'],
  ['Am fost la Bacău, la Roman și la Onești,', 'I went to Bacău, to Roman and to Onești,'],
  ['Am întrebat și-n Rigmani: «Răcituri aveți?»', 'I even asked in Rigmani: «Got any răcituri?»'],
  ['— «Nuuu!»', '— «Nooo!»'],
  ['Usturoi și piciorușe, o noapte la ger,', 'Garlic and pig\'s trotters, one night out in the frost,'],
  ['Tremură pe farfurie ca o stea pe cer.', 'it trembles on the plate like a star up in the sky.'],
  ['Köszönöm, Borcanu de Jos!', 'Thank you, Borcanu de Jos! (in Hungarian)'],
];

// sections: [kind, chords per bar, vocal bars or null, lyric lines [barOffset, index]]
const SECTIONS = [
  ['intro', ['Am', 'E'], null, [[0, 0]], 'riff'],
  ['verse', ['Am', 'G', 'C', 'E', 'Am', 'Dm', 'E', 'Am'], V1, [[0, 1], [2, 2]], 'riff5'],
  ['chorus', ['Am', 'E', 'Dm', 'Am', 'Am', 'E', 'Am', 'Am'], CH, [[0, 3], [2, 4], [4, 5], [6.25, 4]]],
  ['verse', ['Am', 'G', 'C', 'E', 'Am', 'Dm', 'E', 'Am'], V2, [[0, 6], [2, 7], [4, 8]], 'riff5'],
  ['chorus', ['Am', 'E', 'Dm', 'Am', 'Am', 'E', 'Am', 'Am'], CH, [[0, 3], [2, 4], [4, 5], [6.25, 4]]],
  ['bridge', ['F', 'G', 'Am', 'E', 'Am', 'Dm', 'E', 'Am'], BRIDGE, [[0, 9], [2, 10]], 'solo4'],
  ['chorus', ['Am', 'E', 'Dm', 'Am', 'Am', 'E', 'Am', 'Am'], CH, [[0, 3], [2, 4], [4, 5], [6.25, 4]]],
  ['outro', ['Am', 'Am'], null, [[0.5, 11]], 'end'],
];

function buildEvents() {
  const ev = [];
  let bar = 0;
  for (const [kind, chords, vocal, lines, extra] of SECTIONS) {
    const t0 = bar * BAR;
    chords.forEach((c, i) => {
      const tb = t0 + i * BAR;
      const last = kind === 'outro' && i === chords.length - 1;
      // drums: kick 1 & 3, snare 2 & 4, hats on eighths (the outro ends on one hit)
      if (last) { ev.push({ t: tb, k: 'kick' }, { t: tb, k: 'crash' }); ev.push({ t: tb, k: 'chord', c, d: BAR * 0.9 }, { t: tb, k: 'bass', n: ROOT[c], d: BAR * 0.9 }); return; }
      for (let e = 0; e < 8; e++) {
        const te = tb + e * E8;
        if (e === 0 || e === 4 || (kind === 'chorus' && e === 7 && i % 2)) ev.push({ t: te, k: 'kick' });
        if (e === 2 || e === 6) ev.push({ t: te, k: 'snare' });
        ev.push({ t: te, k: 'hat', open: e % 2 === 1 && e === 7 });
        // oom-pah: bass on the beats (root, fifth), accordion on the off-beats
        if (e % 2 === 0) ev.push({ t: te, k: 'bass', n: (e / 2) % 2 ? FIFTH[c] : ROOT[c], d: E8 * 0.9 });
        else ev.push({ t: te, k: 'chord', c, d: E8 * 0.7 });
      }
      if (i === 0 && (kind === 'chorus' || kind === 'bridge')) ev.push({ t: tb, k: 'crash' });
    });
    if (vocal) {
      vocal.forEach((vb, i) => {
        let te = t0 + i * BAR;
        for (const [syl, n, note] of vb) {
          const d = n * E8;
          if (syl) ev.push({ t: te, k: 'voice', s: syl, n: NOTE[note], d });
          te += d;
        }
      });
    }
    // furulya: intro riff, fills after verses, the solo after the bridge
    const flute = (t, seq) => { for (const [note, s16] of seq) { const d = s16 * E8 / 2; ev.push({ t, k: 'flute', n: NOTE[note], d }); t += d; } };
    if (extra === 'riff') flute(t0, RIFF);
    if (extra === 'riff5') flute(t0 + 5 * BAR, RIFF.slice(0, 8)), flute(t0 + 6 * BAR, RIFF.slice(8));
    if (extra === 'solo4') flute(t0 + 4 * BAR, SOLO);
    if (kind === 'intro') ev.push({ t: t0 + 1.5 * E8, k: 'shout', s: ['Hai', 'Rig', 'ma', 'ni'], n: 64 });
    if (kind === 'outro') ev.push({ t: t0 + 0.5 * BAR, k: 'shout', s: ['Kö', 'szö', 'nöm'], n: 62 });
    for (const [off, idx] of lines) ev.push({ t: t0 + off * BAR, k: 'lyric', i: idx });
    bar += chords.length;
  }
  ev.sort((a, b) => a.t - b.t);
  return { events: ev, length: bar * BAR };
}

export const SONG = buildEvents();
export const SONG_LENGTH = SONG.length;
// when each lyric line ends (for subtitle durations)
export function lyricAt(t) {
  let cur = null;
  for (const e of SONG.events) { if (e.k !== 'lyric') continue; if (e.t <= t) cur = e; else break; }
  return cur;
}

// ------------------------------------------------------------ instruments
let noiseBuf = null;
function noise(ctx) {
  if (noiseBuf && noiseBuf.sampleRate === ctx.sampleRate) return noiseBuf;
  const n = Math.floor(ctx.sampleRate * 1.5);
  noiseBuf = ctx.createBuffer(1, n, ctx.sampleRate);
  const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
  return noiseBuf;
}
// When a sound's source ends, unhook its private nodes so the graph stays small
// (finished nodes would otherwise linger until garbage collection).
function cleanup(src, ...nodes) { src.onended = () => { for (const n of nodes) n.disconnect(); }; }
function env(g, t, a, peak, hold, rel) {
  g.gain.setValueAtTime(0.0001, t);
  g.gain.linearRampToValueAtTime(peak, t + a);
  g.gain.setValueAtTime(peak, t + a + hold);
  g.gain.exponentialRampToValueAtTime(0.0001, t + a + hold + rel);
}
function burst(ctx, out, t, d, f, q, vol, type = 'bandpass') {
  const s = ctx.createBufferSource(); s.buffer = noise(ctx);
  const fl = ctx.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q;
  const g = ctx.createGain(); env(g, t, 0.002, vol, 0, d);
  s.connect(fl); fl.connect(g); g.connect(out);
  s.start(t, Math.random() * 1.2); s.stop(t + d + 0.05);
  cleanup(s, s, fl, g);
}
function kick(ctx, out, t) {
  const o = ctx.createOscillator(); o.type = 'sine';
  o.frequency.setValueAtTime(150, t); o.frequency.exponentialRampToValueAtTime(46, t + 0.11);
  const g = ctx.createGain(); env(g, t, 0.003, 0.8, 0.02, 0.24);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.32);
  cleanup(o, o, g);
  burst(ctx, out, t, 0.015, 2500, 1, 0.12);
}
function snare(ctx, out, t) {
  burst(ctx, out, t, 0.16, 1900, 0.7, 0.42);
  const o = ctx.createOscillator(); o.type = 'triangle'; o.frequency.setValueAtTime(200, t); o.frequency.exponentialRampToValueAtTime(150, t + 0.08);
  const g = ctx.createGain(); env(g, t, 0.002, 0.3, 0, 0.09);
  o.connect(g); g.connect(out); o.start(t); o.stop(t + 0.14);
  cleanup(o, o, g);
}
function hat(ctx, out, t, open) { burst(ctx, out, t, open ? 0.13 : 0.035, 8000, 0.8, open ? 0.1 : 0.08, 'highpass'); }
function crash(ctx, out, t) { burst(ctx, out, t, 1.1, 6000, 0.5, 0.14, 'highpass'); }
function bass(ctx, out, t, n, d) {
  const f = hz(n);
  const o = ctx.createOscillator(); o.type = 'square'; o.frequency.value = f;
  const s = ctx.createOscillator(); s.type = 'sine'; s.frequency.value = f;
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 650; lp.Q.value = 2;
  const g = ctx.createGain(); env(g, t, 0.006, 0.26, d * 0.5, d * 0.6);
  const gs = ctx.createGain(); gs.gain.value = 0.7;
  o.connect(lp); lp.connect(g); s.connect(gs); gs.connect(g); g.connect(out);
  o.start(t); s.start(t); o.stop(t + d + 0.1); s.stop(t + d + 0.1);
  cleanup(o, o, s, lp, gs, g);
}
function chord(ctx, out, t, c, d) {
  const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 2400; lp.Q.value = 0.8;
  const g = ctx.createGain(); env(g, t, 0.008, 0.09, d * 0.6, d * 0.5);
  lp.connect(g); g.connect(out);
  const oscs = [];
  for (const n of CHORDS[c]) for (const det of [-8, 8]) {
    const o = ctx.createOscillator(); o.type = 'sawtooth'; o.frequency.value = hz(n + 12); o.detune.value = det;
    o.connect(lp); o.start(t); o.stop(t + d + 0.08);
    oscs.push(o);
  }
  cleanup(oscs[oscs.length - 1], ...oscs, lp, g);
}
function flute(ctx, out, t, n, d) {
  const f = hz(n);
  const o = ctx.createOscillator(); o.type = 'sine'; o.frequency.value = f;
  const o2 = ctx.createOscillator(); o2.type = 'triangle'; o2.frequency.value = f * 2;
  const g2 = ctx.createGain(); g2.gain.value = 0.18;
  const g = ctx.createGain(); env(g, t, 0.02, 0.17, Math.max(0, d - 0.06), 0.05);
  const extra = [];
  if (d > 0.25) {
    const l = ctx.createOscillator(); l.frequency.value = 6.2;
    const lg = ctx.createGain(); lg.gain.setValueAtTime(0, t); lg.gain.linearRampToValueAtTime(f * 0.012, t + 0.18);
    l.connect(lg); lg.connect(o.frequency); l.start(t); l.stop(t + d + 0.1);
    extra.push(l, lg);
  }
  o.connect(g); o2.connect(g2); g2.connect(g); g.connect(out);
  o.start(t); o2.start(t); o.stop(t + d + 0.1); o2.stop(t + d + 0.1);
  cleanup(o, o, o2, g2, g, ...extra);
  burst(ctx, out, t, 0.04, f * 2, 2, 0.04);    // breath on the attack
}

// ------------------------------------------------------------ the voice
const FORMANTS = {
  a: [740, 1150, 2500], e: [500, 1800, 2500], i: [300, 2250, 2950], o: [520, 880, 2450], u: [330, 850, 2250],
  ă: [520, 1350, 2450], â: [400, 1550, 2400], î: [400, 1550, 2400], ö: [450, 1550, 2400], ü: [310, 1700, 2300],
};
const VORDER = 'aoeăâîöuüi';
function vowel(syl) {
  const s = syl.toLowerCase();
  let best = null;
  for (const ch of s) if (FORMANTS[ch] && (best === null || VORDER.indexOf(ch) < VORDER.indexOf(best))) best = ch;
  return best || 'ă';
}
function onset(syl) {
  const s = syl.toLowerCase();
  let i = 0;
  while (i < s.length && !FORMANTS[s[i]]) i++;
  return s.slice(0, i).replace(/[^a-zșțăâîöü]/g, '');
}
const FRIC = { s: [5200, 'highpass', 0.11], 'ș': [3000, 'bandpass', 0.13], 'ț': [4600, 'highpass', 0.1], z: [4800, 'highpass', 0.06], f: [2600, 'bandpass', 0.05], v: [2600, 'bandpass', 0.04], h: [1300, 'bandpass', 0.05], sz: [5200, 'highpass', 0.11] };
const PLOS = { p: 900, b: 800, t: 3800, d: 3200, c: 2200, k: 2200, g: 1800 };
// the formant filters eat most of the sawtooth: these bring the singer up front
const VOX = 2.7, CONS = 1.8;

export function sing(ctx, out, t, n, d, syl, o = {}) {
  const v = FORMANTS[vowel(syl)];
  const on = onset(syl);
  let tv = t;
  // consonants
  if (on) {
    const c0 = on[0];
    const soft = c0 === 'c' && /^(ce|ci)/.test(syl.toLowerCase());
    if (soft) { burst(ctx, out, t, 0.05, 3200, 1.2, 0.08 * CONS); tv = t + 0.035; }
    else if (FRIC[on] || FRIC[c0]) { const [f, type, vol] = FRIC[on] || FRIC[c0]; burst(ctx, out, t, 0.055, f, 1, vol * CONS * (o.loud ? 1.4 : 1), type); tv = t + 0.04; }
    else if (PLOS[c0]) { burst(ctx, out, t, 0.014, PLOS[c0], 1, 0.12 * CONS); tv = t + 0.012; }
  }
  const dur = Math.max(0.08, d - (tv - t));
  const f0 = hz(n);
  const sum = ctx.createGain(); sum.gain.value = 1;
  const g = ctx.createGain();
  const peak = (o.vol ?? 0.3) * VOX * (o.loud ? 1.3 : 1);
  const legato = dur > 0.2 ? 0.045 : 0.02;
  env(g, tv, legato, peak, Math.max(0.01, dur - legato - 0.06), 0.07);
  const filters = v.map((f, k) => {
    const bp = ctx.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = [6, 9, 11][k];
    const nasal = on && /^[mn]/.test(on);
    const start = nasal ? [260, on[0] === 'm' ? 1100 : 1600, 2400][k] : on === 'l' ? [360, 1200, 2400][k] : f;
    bp.frequency.setValueAtTime(start, tv);
    bp.frequency.linearRampToValueAtTime(f, tv + 0.05);
    const fg = ctx.createGain(); fg.gain.value = [1, 0.75, 0.35][k];
    bp.connect(fg); fg.connect(g);
    return bp;
  });
  g.connect(out);
  const nodes = [sum, g, ...filters];
  let lastSrc = null;
  for (const det of [-7, 7]) {
    const s = ctx.createOscillator(); s.type = 'sawtooth';
    if (o.slide) { s.frequency.setValueAtTime(f0 * 1.12, tv); s.frequency.exponentialRampToValueAtTime(f0 * 0.82, tv + dur); } else s.frequency.value = f0;
    s.detune.value = det;
    if (dur > 0.3) {
      const l = ctx.createOscillator(); l.frequency.value = 5.4;
      const lg = ctx.createGain(); lg.gain.setValueAtTime(0, tv); lg.gain.linearRampToValueAtTime(22, tv + 0.25);
      l.connect(lg); lg.connect(s.detune); l.start(tv); l.stop(tv + dur + 0.1);
      nodes.push(l, lg);
    }
    s.connect(sum); s.start(tv); s.stop(tv + dur + 0.12);
    nodes.push(s);
    lastSrc = s;
  }
  for (const bp of filters) sum.connect(bp);
  cleanup(lastSrc, ...nodes);
  // rolled r: the Moldavian kind
  if (/r/.test(on)) { for (const k of [0.018, 0.04]) { g.gain.setValueAtTime(peak * 0.35, tv + k); g.gain.setValueAtTime(peak, tv + k + 0.012); } }
}

function shout(ctx, out, t, syls, n) {
  let tt = t;
  for (const s of syls) { sing(ctx, out, tt, n, 0.17, s, { loud: true, slide: true, vol: 0.32 }); tt += 0.19; n -= 1; }
}

export function playEvent(ctx, out, e, t, { vocals = true } = {}) {
  switch (e.k) {
    case 'kick': kick(ctx, out, t); break;
    case 'snare': snare(ctx, out, t); break;
    case 'hat': hat(ctx, out, t, e.open); break;
    case 'crash': crash(ctx, out, t); break;
    case 'bass': bass(ctx, out, t, e.n, e.d); break;
    case 'chord': chord(ctx, out, t, e.c, e.d); break;
    case 'flute': flute(ctx, out, t, e.n, e.d); break;
    case 'voice': if (vocals) sing(ctx, out, t, e.n, e.d, e.s); break;
    case 'shout': if (vocals) shout(ctx, out, t, e.s, e.n); break;
    default: break;
  }
}

// The boom box: glue compressor, a cheap speaker's band, and a bit of grit.
export function boomboxChain(ctx, dest, { boombox = true } = {}) {
  const input = ctx.createGain(); input.gain.value = 0.9;
  const comp = ctx.createDynamicsCompressor();
  comp.threshold.value = -20; comp.ratio.value = 4; comp.attack.value = 0.005; comp.release.value = 0.15;
  input.connect(comp);
  let last = comp;
  if (boombox) {
    const hp = ctx.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 110;
    const mid = ctx.createBiquadFilter(); mid.type = 'peaking'; mid.frequency.value = 1700; mid.gain.value = 4; mid.Q.value = 0.8;
    const lp = ctx.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 7000;
    const sh = ctx.createWaveShaper();
    const curve = new Float32Array(1024);
    for (let i = 0; i < 1024; i++) { const x = i / 511.5 - 1; curve[i] = Math.tanh(x * 1.7) / Math.tanh(1.7); }
    sh.curve = curve;
    comp.connect(hp); hp.connect(mid); mid.connect(lp); lp.connect(sh);
    last = sh;
  }
  const outGain = ctx.createGain(); outGain.gain.value = 1;
  last.connect(outGain);
  outGain.connect(dest);
  return { input, output: outGain };
}

// ------------------------------------------------------------ live playback
// Schedules the song into the game's AudioContext a little ahead of time.
// Position is driven by the audio clock when there is one.
export class SongPlayer {
  constructor(audio) {
    this.A = audio;
    this.chain = null;
    this.idx = 0;
    this.pos = 0;            // seconds into the current performance (may exceed the song: pause)
    this.ctxStart = null;
    this.gain = 0;
  }
  restart(pos = 0) { this.pos = pos; this.ctxStart = null; this.idx = 0; while (this.idx < SONG.events.length && SONG.events[this.idx].t < pos) this.idx++; }
  tick(dt) {
    const A = this.A;
    // the audio clock, while it runs; a suspended one (no click yet, a tab in the background, a
    // headless browser) stands still, and the song would never end: then the game's own time
    if (A?.ready && A.ctx && A.ctx.state === 'running') {
      const now = A.ctx.currentTime;
      if (this.ctxStart === null) this.ctxStart = now - this.pos;
      this.pos = now - this.ctxStart;
    } else {
      this.pos += dt;
      this.ctxStart = null;
    }
  }
  // gain: 0..1 from distance; vocals: false while Nuya is busy talking
  schedule(gain, vocals) {
    const A = this.A;
    const ev = SONG.events;
    if (!A?.ready || !A.ctx || A.ctx.state !== 'running') { while (this.idx < ev.length && ev[this.idx].t < this.pos) this.idx++; return; }
    if (!this.chain) this.chain = boomboxChain(A.ctx, A.musicBus);
    const now = A.ctx.currentTime;
    this.chain.output.gain.setTargetAtTime(gain, now, 0.15);
    this.gain = gain;
    const ahead = this.pos + 0.35;
    while (this.idx < ev.length && ev[this.idx].t < ahead) {
      const e = ev[this.idx++];
      if (gain < 0.003 || e.t < this.pos - 0.05) continue;     // inaudible, or already late
      playEvent(A.ctx, this.chain.input, e, now + (e.t - this.pos), { vocals });
    }
  }
}

// Offline rendering for the asset export: the whole song, start to finish.
// An offline context gets slow when thousands of notes wait in it at once, so
// the dry mix is rendered a few bars at a time and overlapped, then the master
// chain (compressor, and the boom box if asked) runs over the whole take.
export async function renderSong({ rate = 44100, boombox = false, tail = 2, chunk = 4 * BAR, vocals = true } = {}) {
  const total = Math.ceil((SONG_LENGTH + tail) * rate);
  const dry = new Float32Array(total);
  for (let c0 = 0; c0 < SONG_LENGTH; c0 += chunk) {
    const c1 = c0 + chunk;
    const off = Math.floor(c0 * rate);
    const len = Math.min(total - off, Math.ceil((chunk + tail) * rate));
    const ctx = new OfflineAudioContext(1, len, rate);
    const bus = ctx.createGain();
    bus.connect(ctx.destination);
    for (const e of SONG.events) if (e.t >= c0 && e.t < c1) playEvent(ctx, bus, e, e.t - c0 + 0.05, { vocals });
    const d = (await ctx.startRendering()).getChannelData(0);
    for (let i = 0; i < d.length && off + i < total; i++) dry[off + i] += d[i];
  }
  const ctx = new OfflineAudioContext(1, total, rate);
  const buf = ctx.createBuffer(1, total, rate);
  buf.copyToChannel(dry, 0);
  const src = ctx.createBufferSource();
  src.buffer = buf;
  const chain = boomboxChain(ctx, ctx.destination, { boombox });
  src.connect(chain.input);
  src.start(0);
  return ctx.startRendering();
}
