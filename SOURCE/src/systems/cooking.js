// YOUR OWN ZACUSCĂ. At a fire or a stove you are allowed to use — Doamna Floarea's summer stove
// (once you have brought her the peppers), the Ceaunari's fire (Fănel lends you a corner of it), the
// kitchen of the monastery (once the Recipe is home) and, for those who kissed the red ring, the
// bulion cauldron on the plateau — you cook a batch: two eggplants, two peppers, an onion, a bottle
// of oil and two empty jars, and whatever the recipe adds. A batch is two jars, three if you bring a
// ceaun of your own. Then you stir (ui/screens.js StirScreen), and the jars are yours: to eat, to
// show the jury of the Great Boiling, and to throw (systems/battle.js).
import { G, stat } from '../game.js';
import { h, esc } from '../ui/ui.js';
import { ITEMS } from '../data/items.js';
import { StirScreen } from '../ui/screens.js';
import { events } from '../engine/events.js';

const BASE = [['eggplant', 2], ['pepper', 2], ['onion', 1], ['oil', 1]];
const PEPPERS = ['pepperRed', 'pepperYellow'];
export const CEAUNE = ['ceaunNeutru', 'ceaunFonta', 'ceaunCupru', 'ceaunInox', 'ceaunArgint', 'ceaunAur'];

export const RECIPES = [
  { id: 'casa', out: 'zacuscaCasa', extra: [], name: 'Zacuscă de casă', note: 'The classic: what every grandmother in the valley makes, and says hers is better.' },
  { id: 'fasole', out: 'zacuscaCasaFasole', extra: [['beans', 1]], name: 'Zacuscă cu fasole', note: 'The Fasolari\'s way. Heavy. Heretical. Effective.' },
  { id: 'ciuperci', out: 'zacuscaCasaCiuperci', extra: [['mushroom', 3]], name: 'Zacuscă cu ciuperci', note: 'The Ciupercari\'s way, and Borcanu de Sus\'s.' },
  { id: 'usturoi', out: 'zacuscaCasaUsturoi', extra: [['garlic', 3]], name: 'Zacuscă cu usturoi', note: 'Keeps the dead voters off, and the living at a distance.' },
  { id: 'iute', out: 'zacuscaCasaIute', extra: [['pepperHot', 2]], name: 'Zacuscă iute', note: 'With two hot peppers, seeds and all.' },
  { id: 'rosii', out: 'zacuscaCasaRosii', extra: [['tomato', 3]], name: 'Zacuscă cu roșii', note: 'The Pătlăgeni\'s way. The Liga is watching.' },
  { id: 'unirii', out: 'zacuscaUnirii', extra: [['beans', 1], ['mushroom', 3]], name: 'Zacusca Unirii', note: 'Mama Tudora\'s: beans AND mushrooms.', known: () => !!G.flags.recipeUnirii },
  { id: 'reteta', out: 'zacuscaReteta', extra: [['eggplant', 1], ['salt', 1]], name: 'Zacuscă după Rețeta Originală', note: 'The Order\'s, from the Recipe you read once.', known: () => !!G.flags.recipeOriginal },
];
export const STATIONS = {
  floarea: { name: 'The Summer Stove of Doamna Floarea', may: () => G.quests?.isDone('peppers'), no: 'Doamna Floarea\'s stove. «Nobody cooks on my stove who has not brought me my peppers,» says a voice from the garden.' },
  ceaunari: { name: 'The Fire of the Ceaunari', may: () => !G.flags.ceaunEvictionStands && (G.fac?.get('ceaunari') ?? 0) > -30, no: 'Fănel puts his body between you and the fire. «Not for you. Not any more.»' },
  manastire: { name: 'The Kitchen of the Monastery', may: () => G.quests?.isSucceeded('recipe') && (G.fac?.get('manastire') ?? 0) > -30, no: 'Brother Paftenie stands in front of the stove like a man in front of a firing squad. «The kitchen is for the brothers. And for the Recipe. And for whoever brought it home.»' },
  platou: { name: 'The Bulion Cauldron of the Plateau', may: () => G.fac?.side() === 'plm', no: 'A copper cauldron of bulion the size of a bath. A worker with a paddle shakes his head at you, slowly.' },
};

const pepperCount = () => PEPPERS.reduce((a, id) => a + (G.inventory?.count(id) || 0), 0);
const haveN = (id) => (id === 'pepper' ? pepperCount() : G.inventory?.count(id) || 0);
export function hasCeaun() { return CEAUNE.some((id) => G.inventory?.has(id)); }
export function batchSize() { return hasCeaun() ? 3 : 2; }
export function needs(r) {
  const out = BASE.map(([id, n]) => [id, n]);
  for (const [id, n] of r.extra) { const e = out.find((x) => x[0] === id); if (e) e[1] += n; else out.push([id, n]); }
  out.push(['jarEmpty', batchSize()]);
  return out;
}
export function canCook(r) { return needs(r).every(([id, n]) => haveN(id) >= n); }
export function takeAll(r) {
  for (const [id, n] of needs(r)) {
    if (id === 'pepper') {
      let left = n;
      for (const p of PEPPERS) { const k = Math.min(left, G.inventory.count(p)); if (k) { G.inventory.remove(p, k); left -= k; } }
    } else G.inventory.remove(id, n);
  }
}
const nameOf = (id) => (id === 'pepper' ? 'red or yellow pepper' : ITEMS[id]?.name || id);

// The jars of your own you carry, best first (for the jury and for throwing)
export function homemadeJars() {
  return Object.entries(ITEMS).filter(([id, d]) => d.homemade && G.inventory?.has(id)).map(([id, d]) => ({ id, def: d, n: G.inventory.count(id) }));
}
export function homemadeCount() { return homemadeJars().reduce((a, j) => a + j.n, 0); }
export function bestJarQ() {
  let q = -1;
  for (const j of homemadeJars()) q = Math.max(q, j.def.q ?? 2);
  if (q < 0) return -1;
  if (G.inventory.has('ceaunNeutru')) q += 1;
  if ((G.skills?.level('zacusca') || 0) >= 40) q += 1;
  return q;
}

// ---------------------------------------------------------------- the screen
export class CookScreen {
  constructor(stationId) {
    this.name = 'cook';
    this.station = STATIONS[stationId];
    this.stationId = stationId;
    this.el = h('div', 'screen dim');
    this.panel = h('div', 'panel cook');
    this.el.appendChild(this.panel);
    this.sel = 0;
    this.render();
  }
  list() { return RECIPES.filter((r) => !r.known || r.known()); }
  render() {
    const L = this.list();
    const n = batchSize();
    this.panel.innerHTML = `<h2>${esc(this.station.name.toUpperCase())}</h2><h3>A BATCH: ${n} JARS${hasCeaun() ? ' (YOUR OWN CEAUN HOLDS ONE MORE)' : ''}</h3>`;
    L.forEach((r, i) => {
      const ok = canCook(r);
      const d = ITEMS[r.out];
      const ing = needs(r).map(([id, k]) => { const have = haveN(id); return `<span class="${have >= k ? '' : 'miss'}">${k} × ${esc(nameOf(id))} (${have})</span>`; }).join(' · ');
      const thr = d?.throwJar ? (d.throwJar.heals ? 'Thrown: feeds her' : `Thrown: ${d.throwJar.dmg}${d.throwJar.dot ? ` + ${d.throwJar.dot[0]}/s × ${d.throwJar.dot[1]}` : ''}${d.throwJar.burn ? ` + ${d.throwJar.burn[0]}/s × ${d.throwJar.burn[1]} fire` : ''}${d.throwJar.knock ? ', knocks back' : ''}${d.throwJar.vsIuga ? `, ×${d.throwJar.vsIuga} on her` : ''}`) : '';
      const row = h('div', 'rec' + (ok ? '' : ' no') + (i === this.sel ? ' sel' : ''), `<span class="nm">${i + 1}. ${esc(r.name)}</span><span class="thr">${esc(thr)}</span><div class="ing">${ing}</div><div class="ing"><i>${esc(r.note)}</i></div>`);
      row.addEventListener('click', () => this.cook(i));
      row.addEventListener('mouseenter', () => { this.sel = i; this.highlight(); });
      this.panel.appendChild(row);
    });
    this.panel.appendChild(h('div', 'foot', 'Click a recipe, or press its number. Tanti Leni sells the vegetables, the oil and the jars; Doamna Floarea, once she trusts you, sells from her garden; beans from the Fasolari, mushrooms from the Ciupercari and the clinic in Borcanu de Sus, garlic from the babas.'));
    const close = h('button', 'btn', 'Leave the stove');
    close.addEventListener('click', () => G.ui.close(this));
    this.panel.appendChild(close);
  }
  highlight() { [...this.panel.querySelectorAll('.rec')].forEach((c, i) => c.classList.toggle('sel', i === this.sel)); }
  onKey(e) {
    const c = e.code;
    if (/^Digit[1-9]$/.test(c)) { this.cook(parseInt(c.slice(-1), 10) - 1); return true; }
    if (c === 'ArrowDown' || c === 'KeyS') { this.sel = Math.min(this.list().length - 1, this.sel + 1); this.highlight(); return true; }
    if (c === 'ArrowUp' || c === 'KeyW') { this.sel = Math.max(0, this.sel - 1); this.highlight(); return true; }
    if (c === 'Enter' || c === 'KeyE') { this.cook(this.sel); return true; }
    return false;
  }
  cook(i) {
    const r = this.list()[i];
    if (!r) return;
    if (!canCook(r)) { G.audio?.play('locked'); G.ui.notify('Not enough: ' + needs(r).filter(([id, k]) => haveN(id) < k).map(([id, k]) => `${k - haveN(id)} × ${nameOf(id)}`).join(', ') + '.', 'bad'); return; }
    const n = batchSize();
    takeAll(r);
    G.ui.close(this, { relock: false });
    G.audio?.play('stir');
    const station = this.stationId;
    setTimeout(() => G.ui.open(new StirScreen(() => {
      G.inventory.add(r.out, n);
      stat('jarsCooked', n);
      stat('batchesCooked');
      G.skills.use('zacusca', 3); G.skills.use('cooking', 2);
      G.clock?.advance(1.5);
      G.ui.notify(`You cooked ${n} jars of <span class="hl">${esc(ITEMS[r.out].name)}</span>. An hour and a half, two burnt fingers, and a smell that will follow you to bed.`);
      events.emit('cooked', { recipe: r.id, out: r.out, n, station });
    }, { title: 'YOUR OWN ZACUSCĂ', msg: 'Stir. Keep the spoon in the green: the eggplant must not catch.', rounds: 1 })), 60);
  }
}

export function openCook(stationId) {
  const S = STATIONS[stationId];
  if (!S) return;
  if (!S.may()) { G.ui.notify(S.no); return; }
  G.ui.open(new CookScreen(stationId));
}
