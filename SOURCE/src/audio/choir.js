// Bank-Cor sings. The three clerks of the bank answer every question in close
// harmony, barbershop style — a quartet minus Costică, about whom nobody speaks.
// Dorel sings bass, Remus has the tune (the lead), Mihai the tenor above it.
//
// Every line is set to music on the fly: the syllables come from the text, the
// tune from a gentle contour snapped to the chords, and the chords from the
// barbershop road home (I – IV – VI7 – II7 – V7 – I). Lines are written
//   "Dorel: ♪ … ♪"   (a solo; the other two hum "ooh" under it)
//   "Toți: ♪ … ♪"    (all three, the same words in three parts)
//   "Remus (quietly): …"  (no ♪: spoken, a mumble in his voice)
// The voices are the formant singer from Nuya's song.
import { G } from '../game.js';
import { sing } from './nuyaSong.js';

const KEY = 46;                                   // B♭
const MAJOR = [0, 2, 4, 5, 7, 9, 11];
// chords as pitch classes above the key: root, third, fifth (, seventh)
const CH = {
  I: [0, 4, 7], IV: [5, 9, 0], VI7: [9, 1, 4, 7], II7: [2, 6, 9, 0], V7: [7, 11, 2, 5], IV7: [5, 9, 0, 3],
};
const ROUTE = ['I', 'IV', 'I', 'VI7', 'II7', 'V7', 'I', 'IV7'];
const PITCH = { dorel: 0.62, remus: 0.85, mihai: 1.12 };      // for spoken asides
const WHO = { dorel: 'dorel', remus: 'remus', mihai: 'mihai', toti: 'all', 'toți': 'all', 'toți trei': 'all', 'toti trei': 'all', bankcor: 'all', 'bank-cor': 'all' };
const VOW = 'aeiouăâîyéèáóíúöü';

// ---------------------------------------------------------------- text → syllables
function syllabify(text) {
  const out = [];
  const tokens = text.replace(/[♪*«»"]/g, ' ').replace(/\([^)]*\)/g, ' ').split(/\s+/).filter(Boolean);
  for (const tok of tokens) {
    const word = tok.toLowerCase().replace(/[^a-zăâîșțşţéèáóíúöü-]/g, '');
    const p = /[.!?…]+$/.test(tok) ? 'stop' : /[,;:—–]+$/.test(tok) ? 'comma' : '';
    if (!word.replace(/-/g, '')) { if (p && out.length) out[out.length - 1].p = p; continue; }
    const sy = [];
    for (const part of word.split('-').filter(Boolean)) {      // sung hyphenation: "mi-li-oon"
      const m = part.match(/[^aeiouăâîyéèáóíúöü]*[aeiouăâîyéèáóíúöü]+/g);
      if (!m) { if (sy.length) sy[sy.length - 1] += part; else sy.push(part + 'ă'); continue; }
      m[m.length - 1] += part.slice(m.join('').length);
      sy.push(...m);
    }
    sy.forEach((s, k) => {
      const run = Math.max(...[...s].map((ch, i) => (VOW.includes(ch) && s[i + 1] === ch ? (s[i + 2] === ch ? 3 : 2) : 1)));
      out.push({ s, long: run >= 3 ? 2.1 : run === 2 ? 1.5 : 1, wordEnd: k === sy.length - 1, p: k === sy.length - 1 ? p : '' });
    });
  }
  return out;
}

function parse(text, solo) {
  const lines = [];
  for (const raw of String(text).split('\n')) {
    const line = raw.trim();
    if (!line) continue;
    const m = line.match(/^([A-Za-zăâîșțȘȚ\- ]{3,12}?)\s*(\([^)]*\))?\s*:\s*(.*)$/);
    const named = m && WHO[m[1].trim().toLowerCase()];
    const voice = named || solo || 'all', body = named ? m[3] : line;
    const sung = body.includes('♪') || !named;
    lines.push(sung ? { voice, sylls: syllabify(body) } : { voice: voice === 'all' ? 'remus' : voice, spoken: body.replace(/[♪*]/g, '').trim() });
  }
  return lines;
}

// ---------------------------------------------------------------- the arranger
function mulberry(a) { return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
function hash(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619); return h >>> 0; }
const pcOf = (n, key) => (((n - key) % 12) + 12) % 12;
function nearestIn(target, key, pcs, lo, hi) {
  let best = null, bd = 99;
  for (let n = lo; n <= hi; n++) if (pcs.includes(pcOf(n, key)) && Math.abs(n - target) < bd) { bd = Math.abs(n - target); best = n; }
  return best ?? Math.round(target);
}
const fit = (n, lo, hi) => { while (n > hi) n -= 12; while (n < lo) n += 12; return n; };

function compose(lines, rng, key) {
  const N = lines.reduce((s, l) => s + (l.sylls ? l.sylls.length : 0), 0);
  const beat = Math.max(0.12, Math.min(0.19, 8 / Math.max(1, N)));
  const ev = [];
  const spans = { dorel: [], remus: [], mihai: [] };
  const span = (v, a, b) => { const s = spans[v]; if (s.length && a - s[s.length - 1][1] < 0.25) s[s.length - 1][1] = b; else s.push([a, b]); };
  let t = 0;
  lines.forEach((L, li) => {
    if (L.spoken) {
      const d = Math.min(4, 0.4 + L.spoken.length * 0.05);
      ev.push({ t, v: L.voice, speak: L.spoken });
      span(L.voice, t, t + d);
      t += d + 0.15;
      return;
    }
    const n = L.sylls.length;
    if (!n) return;
    const lastLine = li === lines.length - 1;
    // one chord per few syllables; the last line goes home (V7 → I), the others stop on V7
    const blocks = Math.max(1, Math.round(n / 4));
    const off = Math.floor(rng() * ROUTE.length);
    const prog = [];
    for (let k = 0; k < blocks; k++) prog.push(ROUTE[(k + off) % ROUTE.length]);
    if (blocks >= 2) { prog[blocks - 2] = lastLine ? 'V7' : 'II7'; prog[blocks - 1] = lastLine ? 'I' : 'V7'; } else prog[0] = lastLine ? 'I' : 'V7';
    const phase = rng() * 6.3;
    let lead = 58 + (key - KEY);
    const voices = L.voice === 'all' ? ['dorel', 'remus', 'mihai'] : [L.voice];
    let blockStart = t, blockIdx = -1;
    const hums = [];
    for (let i = 0; i < n; i++) {
      const S = L.sylls[i];
      const last = i === n - 1;
      const b = Math.min(blocks - 1, Math.floor((i * blocks) / n));
      const chord = CH[prog[b]];
      const d = beat * S.long * (S.p === 'stop' ? 1.8 : S.p === 'comma' ? 1.45 : 1) * (last ? (lastLine ? 2.7 : 1.8) : 1) * (S.wordEnd ? 1.06 : 1);
      // the tune
      const target = 57 + (key - KEY) + 4.2 * Math.sin(i * 0.62 + phase) + (i / n) * 2.5;
      const strong = i === 0 || L.sylls[i - 1].wordEnd || i % 2 === 0 || last;
      if (last) lead = nearestIn(lead, key, chord, 52 + (key - KEY), 66 + (key - KEY));
      else if (strong) lead = nearestIn(target, key, chord, 52 + (key - KEY), 66 + (key - KEY));
      else { const step = Math.sign(target - lead) || 1; lead = nearestIn(lead + step * 1.5, key, MAJOR, lead - 3, lead + 3); }
      const bass = fit(key + (strong || chord.length < 3 ? chord[0] : chord[2]), 38, 52);
      // the tenor: the seventh if it sits close above the tune (that is the ring), else the nearest chord tone above
      const cands = chord.map((pc, k) => ({ c: fit(key + pc, lead + 3, lead + 14), seventh: k === 3 }));
      let ten = cands.find((x) => x.seventh && x.c <= lead + 9)?.c ?? Math.min(...cands.map((x) => x.c));
      if (!(ten <= 76)) ten = lead + 4;
      const notes = { dorel: bass, remus: lead, mihai: ten };
      if (L.voice === 'dorel') notes.dorel = fit(lead - 12, 38, 54);
      if (L.voice === 'mihai') notes.mihai = fit(lead + 12, 62, 76);
      const vol = L.voice === 'all' ? (last ? 0.27 : 0.23) : 0.3;
      for (const v of voices) { ev.push({ t, v, n: notes[v], d, s: S.s, vol }); span(v, t, t + d); }
      // the two that are not singing hum the chord, one held note per chord
      if (L.voice !== 'all' && b !== blockIdx) {
        if (blockIdx >= 0) hums.forEach((h) => { h.d = t - h.t; });
        blockIdx = b; blockStart = t;
        for (const v of ['dorel', 'remus', 'mihai']) {
          if (v === L.voice) continue;
          const hn = v === 'dorel' ? bass : v === 'remus' ? nearestIn(56 + (key - KEY), key, chord, 50, 62) : nearestIn(64 + (key - KEY), key, chord, 59, 70);
          const h = { t: blockStart, v, n: hn, d: 0, s: 'u', vol: 0.085, hum: true };
          hums.push(h); ev.push(h);
        }
      }
      t += d;
    }
    if (hums.length) { const end = t; for (const h of hums) if (!h.d) h.d = end - h.t; }
    t += 0.14;
  });
  ev.sort((a, b) => a.t - b.t);
  return { ev, spans, beat, total: t };
}

// ---------------------------------------------------------------- the choir
export class Choir {
  constructor() {
    this.cur = null;
    this.bus = null;
  }

  ready() { return !!(G.audio?.ready && G.audio.ctx); }

  _bus() {
    if (this.bus) return this.bus;
    const A = G.audio, ctx = A.ctx;
    this.bus = ctx.createGain();
    this.bus.gain.value = 1;
    this.bus.connect(A.sfxBus);
    const send = ctx.createGain(); send.gain.value = 0.55;      // a little marble-hall ring
    this.bus.connect(send); send.connect(A.verb);
    return this.bus;
  }

  // A dialogue line: all three, or whoever the text names.
  line(text, { solo = null, vol = 1 } = {}) {
    if (!this.ready() || !text) return;
    this.stop(0.05);
    const lines = parse(text, solo);
    if (!lines.length) return;
    const rng = mulberry(hash(text));
    const key = KEY + [0, 2, -2, 3, 1][Math.floor(rng() * 5)];
    const comp = compose(lines, rng, key);
    const ctx = G.audio.ctx;
    const out = ctx.createGain();
    out.gain.value = 0.34 * vol;
    out.connect(this._bus());
    this.cur = { ...comp, i: 0, t0: ctx.currentTime + 0.05, out };
  }

  // A bark from one of them, heard only nearby.
  bark(npc, text) {
    if (!this.ready() || this.cur?.dialogue) return;
    const P = G.player;
    const d = G.cells.current === npc.cell ? Math.hypot(P.pos.x - npc.pos.x, P.pos.z - npc.pos.z) : 999;
    if (d > 16) return;
    this.line(text, { solo: npc.def.id, vol: Math.max(0.25, 1 - d / 16) });
  }

  // in a conversation: the line belongs to the dialogue, and barks keep out
  say(text) { this.line(text); if (this.cur) this.cur.dialogue = true; }

  stop(fade = 0.08) {
    const L = this.cur;
    if (!L) return;
    this.cur = null;
    const ctx = G.audio.ctx;
    L.out.gain.setTargetAtTime(0, ctx.currentTime, fade / 3);
    setTimeout(() => { try { L.out.disconnect(); } catch (_) { /* gone */ } }, 1500);
  }

  update() {
    const L = this.cur;
    if (!L || !this.ready()) return;
    const ctx = G.audio.ctx, now = ctx.currentTime;
    while (L.i < L.ev.length && L.t0 + L.ev[L.i].t < now + 0.3) {
      const e = L.ev[L.i++];
      const at = Math.max(now + 0.005, L.t0 + e.t);
      if (e.speak) setTimeout(() => { if (this.cur === L) G.audio.mumble(PITCH[e.v] || 0.85, e.speak, null, 'man'); }, (at - now) * 1000);
      else sing(ctx, L.out, at, e.n, e.d, e.s, { vol: e.vol });
    }
    if (now > L.t0 + L.total + 2) this.stop(0.3);
  }

  // Called by each singer every frame: sway in time, open the mouth when singing.
  animate(npc) {
    const v = npc.def.id;
    const L = this.cur;
    let singing = false, beat = null;
    if (L && this.ready()) {
      const t = G.audio.ctx.currentTime - L.t0;
      singing = !!L.spans[v]?.some(([a, b]) => t >= a && t <= b);
      if (t >= 0 && t <= L.total + 0.5) beat = (t / L.beat) * Math.PI * 0.5;
    }
    npc.st.singing = singing;
    npc.st.beat = beat ?? (G.time * 1.6 + (v === 'remus' ? 1.1 : v === 'mihai' ? 2.2 : 0));
    if (singing) npc.st.talk = Math.max(npc.st.talk || 0, 0.3);
  }
}

// exported for the tests
export const _choir = { syllabify, parse, compose };
