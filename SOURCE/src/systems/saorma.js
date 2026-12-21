// ȘAORMA LUI GHERI (and the hot dog of the Șapca). Shawarma with mici and zacuscă, 250.000 lei, from the kiosk in the
// square. For 24 hours after eating it you hit three and a half times as hard and have
// three and a half times the health and the vlagă (+250%). One in five gives you food
// poisoning: it shows itself 24 hours after the shawarma, and 24 hours after that it
// kills you. The clinic in Borcanu de Sus can try to cure it, once; one time in five it
// does not work. Everything is kept in the save (G.flags.saorma), in game hours.
import { G } from '../game.js';
import { events } from '../engine/events.js';

export const SAORMA = { hours: 24, boost: 3.5, poisonChance: 0.2, onset: 24, lasts: 24, cureChance: 0.8, base: { hp: 100, sp: 100 } };
// The hot dog of the Șapca (tomato roll, goose sausage, ketchup or muștar cu bulion): +50% to
// health, vlagă and the weight of your blows, for twelve hours, and nothing at all to fear
// afterwards. It adds to Gheri's shawarma (1 + 2.5 + 0.5) rather than multiplying it.
export const HOTDOG = { hours: 12, bonus: 0.5 };

const now = () => G.clock?.abs?.() ?? 0;
const state = () => (G.flags.saorma ||= {});
const pick = (a) => a[Math.floor(Math.random() * a.length)];

export function saormaActive() { const s = G.flags?.saorma; return !!(s && s.until > now()); }
export function hotdogActive() { const s = G.flags?.saorma; return !!(s && s.hotdog > now()); }
// how much more you are: health, vlagă and the weight of your blows
export function boostMul() { return 1 + (saormaActive() ? SAORMA.boost - 1 : 0) + (hotdogActive() ? HOTDOG.bonus : 0); }
// what your blows are worth
export function dmgMul() { return boostMul(); }
// the poisoning: null (none, or cured), 'waiting' (eaten, nothing to see yet) or 'sick'
export function poisonState() {
  const p = G.flags?.saorma?.poison;
  if (!p || p.cured) return null;
  return now() >= p.onset ? 'sick' : 'waiting';
}
// the clinic can try once: when it shows, or before (Asistenta Viorica sees it in your eyes)
export function canTreat() { const p = G.flags?.saorma?.poison; return !!(p && !p.cured && !p.treated); }
// you ate one lately and want to be looked at, whether it got you or not
export function ateSaormaLately() { const s = G.flags?.saorma; return !!(s && s.eaten && now() - s.eaten < SAORMA.onset + SAORMA.lasts); }
export function treatFailed() { const p = G.flags?.saorma?.poison; return !!(p && !p.cured && p.treated); }
export function treatPoison() {
  const p = G.flags?.saorma?.poison;
  if (!p || p.cured || p.treated) return 'none';
  p.treated = true;
  if (Math.random() < SAORMA.cureChance) { p.cured = true; return 'cured'; }
  return 'failed';
}

// You eat it.
export function eatSaorma() {
  const s = state(), t = now();
  s.until = t + SAORMA.hours;
  s.eaten = t;
  s.endTold = false;
  // one in five; a second poisoning does not come on top of one already in you
  const inYou = s.poison && !s.poison.cured;
  if (!inYou && Math.random() < SAORMA.poisonChance) s.poison = { eaten: t, onset: t + SAORMA.onset, death: t + SAORMA.onset + SAORMA.lasts, treated: false, cured: false, told: false };
  applyStats(true);
}

// You eat a hot dog of the Șapca: twelve hours of half as much again, no dice.
export function eatHotdog() {
  const s = state(), t = now();
  s.hotdog = t + HOTDOG.hours;
  s.hotdogTold = false;
  applyStats(true);
}

// health and vlagă follow the shawarma (three and a half times as much while it lasts) and the
// hot dog (half as much again)
function applyStats(fill = false) {
  const P = G.player;
  if (!P) return;
  const k = boostMul();
  const mh = SAORMA.base.hp * k, ms = SAORMA.base.sp * k;
  P.maxHealth = mh; P.maxStamina = ms;
  if (fill) { P.health = mh; P.stamina = ms; }
  if (P.health > mh) P.health = mh;
  if (P.stamina > ms) P.stamina = ms;
}

const SICK = [
  'Your stomach makes the sound of the Rodac Trac changing gear on the climb.',
  'A cold sweat. Somewhere in the square, Gheri is carving.',
  'You see two of everything. Two churches. Two statues. Two Gheris.',
  'The mici remember you. All of them.',
  'Food poisoning. The clinic in Borcanu de Sus is open from eight to four.',
  'You are not well. The garlic is the only part of you still fighting.',
];
let sickT = 20;
export function updateSaorma(dt) {
  if (!G.player || !G.clock || !G.flags) return;
  applyStats();
  const s = G.flags.saorma;
  if (!s) return;
  const t = now();
  if (s.until && !s.endTold && t >= s.until) {
    s.endTold = true;
    G.ui?.notify('Gheri\'s shawarma wears off. You are yourself again, and smaller.');
  }
  if (s.hotdog && !s.hotdogTold && t >= s.hotdog) {
    s.hotdogTold = true;
    G.ui?.notify('The hot dog of the Șapca wears off. The goose, wherever it is, is avenged.');
  }
  const p = s.poison;
  if (!p || p.cured) return;
  if (t >= p.onset && !p.told) {
    p.told = true;
    G.ui?.notify('Twenty-four hours after Gheri\'s shawarma, Gheri\'s shawarma remembers you. Food poisoning. You have about a day. The clinic in Borcanu de Sus might help.', 'bad');
    G.audio?.play('hurt');
    G.player.shake = Math.max(G.player.shake, 0.9);
  }
  if (t >= p.onset && t < p.death && G.mode === 'play') {
    sickT -= dt;
    if (sickT <= 0) {
      sickT = 45 + Math.random() * 40;
      G.ui?.notify(pick(SICK), 'bad');
      G.player.shake = Math.max(G.player.shake, 0.5);
    }
  }
  if (t >= p.death && G.mode === 'play' && !G.player.dead) {
    G.player.health = 0;
    G.player.dead = true;
    events.emit('player:died', { kind: 'saorma' });
  }
}

// for the HUD, under the power: the shawarma while it lasts, the poisoning when it shows
export function saormaHud() {
  const s = G.flags?.saorma;
  if (!s) return '';
  const t = now();
  let out = '';
  if (s.until > t) out += `<div class="act buff">Șaorma lui Gheri: +250% <b>${Math.ceil(s.until - t)}h</b></div>`;
  if (s.hotdog > t) out += `<div class="act buff">Hot dog Șapca: +50% <b>${Math.ceil(s.hotdog - t)}h</b></div>`;
  const p = s.poison;
  if (p && !p.cured && t >= p.onset) out += `<div class="act sick">Toxiinfecție alimentară <b>${Math.max(0, Math.ceil(p.death - t))}h</b></div>`;
  return out;
}
