// Quest engine: stages, live objectives, compass targets, rewards and the
// bombastic banners without which no quest is legally complete.
import { G } from '../game.js';
import { QUESTS } from '../data/quests.js';
import { events } from '../engine/events.js';

// interiors that are not reached directly from the exterior
const PARENT_CELL = { tavern_cellar: 'tavern', cave_inner: 'cave', factory_office: 'factory_hall', onion_temple: 'tower_ceapa', bloc_subsol: 'bloc' };
// (the eight flats of Bloc A1 open off its stairwell: world/bloc.js)
for (let n = 1; n <= 8; n++) PARENT_CELL['bloc_ap' + n] = 'bloc';

export class Quests {
  constructor() {
    this.reset();
    events.on('book:read', (e) => {
      if (e.book === 'pafnutieNote' && this.isActive('recipe') && this.stage('recipe') < 40) this.setStage('recipe', 40);
    });
    // Brother Paftenie's note read before anybody asked about the Recipe: it still says what it says
    events.on('quest:start', (e) => {
      if (e.id === 'recipe' && G.inventory?.read?.has('pafnutieNote')) setTimeout(() => { if (this.isActive('recipe') && this.stage('recipe') < 40) this.setStage('recipe', 40); }, 600);
    });
    events.on('stamped', () => { if (this.stage('fence') === 20) this.setStage('fence', 30); });
    events.on('item:added', (e) => {
      if (e.id === 'daciaKey' && !this.state.dacia) this.start('dacia');
      this._t = 0;   // re-check automatic stages on the next frame
    });
  }

  // Apply automatic stage changes right now (e.g. before a conversation starts,
  // so that dialogue options already see the new stage).
  checkAuto() {
    for (const [id, s] of Object.entries(this.state)) {
      if (s.done) continue;
      for (let guard = 0; guard < 5; guard++) {
        const st = QUESTS[id].stages[s.stage];
        let n = 0;
        try { n = st?.auto?.() || 0; } catch (e) { console.warn(e); }
        if (!(n > s.stage)) break;
        this.setStage(id, n);
        if (s.done) break;
      }
    }
  }

  reset() {
    this.state = {};
    this.tracked = null;
    this._t = 0;
    this._objDone = {};
  }

  def(id) { return QUESTS[id]; }
  stage(id) { return this.state[id]?.stage || 0; }
  isActive(id) { const s = this.state[id]; return !!s && !s.done; }
  isDone(id) { return !!this.state[id]?.done; }        // finished either way: done or failed
  isSucceeded(id) { const s = this.state[id]; return !!s && s.done && !s.failed; }

  start(id, { silent = false } = {}) {
    const q = QUESTS[id];
    if (!q) { console.warn('unknown quest', id); return; }
    if (this.state[id]) return;
    const first = Math.min(...Object.keys(q.stages).map(Number));
    this.state[id] = { stage: first, done: false, log: [first], order: Date.now() };
    this.tracked = id;
    if (!silent) {
      const objs = this.objectives(id);
      G.ui?.questBanner('QUEST STARTED', q.title.toUpperCase(), objs.length ? [objs.find((o) => !o.done)?.text || objs[0].text] : []);
    }
    q.onStage?.(first);
    this._snapshot(id);
    events.emit('quest:start', { id });
  }

  setStage(id, n) {
    const q = QUESTS[id];
    if (!q) return;
    if (!this.state[id]) this.start(id, { silent: true });
    const s = this.state[id];
    if (s.done || n <= s.stage) return;
    s.stage = n;
    s.log.push(n);
    s.order = Date.now();
    this.tracked = id;
    const objs = this.objectives(id);
    const next = objs.find((o) => !o.done);
    G.ui?.questBanner('OBJECTIVE UPDATED', q.title.toUpperCase(), next ? [next.text] : []);
    q.onStage?.(n);
    this._snapshot(id);
    events.emit('quest:stage', { id, stage: n });
  }

  // o.reward: another way to the end, with its own reward (a quest's rewardQuiet, say)
  complete(id, o = {}) {
    const q = QUESTS[id];
    if (!q) return;
    if (!this.state[id]) this.start(id, { silent: true });
    const s = this.state[id];
    if (s.done) return;
    s.done = true;
    s.stage = 100;
    s.order = Date.now();
    const r = o.reward || q.reward || {};
    if (r.money) G.inventory.addMoney(r.money, { silent: true });
    for (const [it, n] of r.items || []) G.inventory.add(it, n, { silent: true });
    for (const k of Object.keys(r.rep || {})) G.rep[k] = (G.rep[k] || 0) + r.rep[k];
    for (const k of Object.keys(r.skills || {})) {
      const d = G.skills.data[k];
      if (d) d.lvl = Math.min(100, d.lvl + r.skills[k]);
    }
    if (r.power) G.powers?.learn(r.power, { silent: true });
    // the factions of the valley and the corruption meter (systems/factions.js): applied
    // quietly, announced as lines of the banner
    const lines = [...(r.lines || [])];
    for (const k of Object.keys(r.factions || {})) {
      const d = r.factions[k];
      G.fac?.add(k, d, { silent: true });
      const F = G.fac?.list.find((f) => f.id === k);
      if (F && !r.quietFactions) lines.push(`${d > 0 ? '+' : ''}${d} ${F.name}`);
    }
    if (r.corruption) { G.fac?.addCorruption(r.corruption, { silent: true }); lines.push(`+${r.corruption} Corruption`); }
    G.ui?.questBanner('QUEST COMPLETED', q.title.toUpperCase(), lines);
    G.stats.questsDone = (G.stats.questsDone || 0) + 1;
    if (r.achievement) setTimeout(() => G.achieve?.(r.achievement), 300);
    if (this.tracked === id) this.tracked = this.mostRecentActive();
    q.onDone?.();
    events.emit('quest:done', { id });
    setTimeout(() => G.game?.autoSave?.('quest'), 1200);
  }

  // A quest that can no longer be done the way it was meant to (a road closed by a choice).
  fail(id, why = '') {
    const q = QUESTS[id];
    if (!q) return;
    if (!this.state[id]) this.start(id, { silent: true });
    const s = this.state[id];
    if (s.done) return;
    s.done = true;
    s.failed = true;
    s.why = why;
    s.order = Date.now();
    G.ui?.questBanner('QUEST FAILED', q.title.toUpperCase(), why ? [why] : []);
    if (this.tracked === id) this.tracked = this.mostRecentActive();
    q.onFail?.();
    events.emit('quest:failed', { id });
  }
  isFailed(id) { return !!this.state[id]?.failed; }

  mostRecentActive() {
    let best = null, bo = -1;
    for (const [id, s] of Object.entries(this.state)) if (!s.done && s.order > bo) { bo = s.order; best = id; }
    return best;
  }

  objectives(id) {
    const s = this.state[id];
    if (!s || s.done) return [];
    const st = QUESTS[id].stages[s.stage];
    if (!st) return [];
    try { return (st.objectives?.() || []).map((o) => ({ text: o.text, done: !!o.done })); } catch (e) { console.warn(e); return []; }
  }

  // Remember which objectives were done, so we can announce new ticks.
  _snapshot(id) {
    this._objDone[id] = this.objectives(id).map((o) => o.done);
  }

  track(id) { if (this.isActive(id)) this.tracked = id; }

  update(dt) {
    this._t -= dt;
    if (this._t > 0) return;
    this._t = 0.5;
    for (const [id, s] of Object.entries(this.state)) {
      if (s.done) continue;
      const q = QUESTS[id];
      const st = q.stages[s.stage];
      if (!st) continue;
      // automatic stage changes
      if (st.auto) {
        const n = st.auto();
        if (n && n > s.stage) { this.setStage(id, n); continue; }
      }
      // newly finished objectives
      const objs = this.objectives(id);
      const prev = this._objDone[id] || [];
      let changed = false;
      objs.forEach((o, i) => {
        if (o.done && !prev[i]) {
          changed = true;
          G.ui?.notify(`<span class="hl">✓</span> ${o.text}`, 'skill');
        }
      });
      if (changed) {
        const next = objs.find((o) => !o.done);
        if (next) G.ui?.questBanner('OBJECTIVE UPDATED', q.title.toUpperCase(), [next.text]);
        G.audio?.play('discover');
      }
      if (changed || objs.length !== prev.length) this._snapshot(id);
    }
  }

  // ---------------------------------------------------------------- targets
  compassTarget() {
    const id = this.isActive(this.tracked) ? this.tracked : this.mostRecentActive();
    if (!id) return null;
    const st = QUESTS[id].stages[this.state[id].stage];
    if (!st?.target) return null;
    try { return st.target() || null; } catch (_) { return null; }
  }

  npcTarget(npcId) {
    const n = G.npcById?.(npcId);
    if (!n || !n.cell) return null;
    if (n.cell.exterior) return n.hidden ? null : { x: n.pos.x, z: n.pos.z };
    return this.doorTarget(n.cell.id);
  }

  doorTarget(cellId) {
    let id = cellId;
    for (let i = 0; i < 4 && PARENT_CELL[id]; i++) id = PARENT_CELL[id];
    const d = (G.world?.doors || []).find((x) => x.interior === id);
    if (d) return { x: d.pos.x, z: d.pos.z };
    return null;
  }

  // ---------------------------------------------------------------- journal
  journal() {
    const out = [];
    const entries = Object.entries(this.state).sort((a, b) => (a[1].done - b[1].done) || (b[1].order - a[1].order));
    for (const [id, s] of entries) {
      const q = QUESTS[id];
      // a stage's log can depend on how the stage was reached (a function)
      const logs = s.log.map((n) => { const l = q.stages[n]?.log; try { return typeof l === 'function' ? l() : l; } catch (_) { return null; } }).filter(Boolean);
      const objectives = s.done ? [] : this.objectives(id);
      out.push({
        id, title: (q.kind === 'main' ? '◆ ' : '') + q.title + (this.tracked === id && !s.done ? ' (tracked)' : ''), done: s.done, failed: !!s.failed,
        desc: s.failed ? [q.desc, s.why].filter(Boolean).join(' ') : s.done ? (q.doneDesc?.() || q.desc) : [typeof q.desc === 'function' ? q.desc() : q.desc, ...logs.slice(-2)].join(' '),
        objectives,
      });
    }
    return out;
  }

  serialize() { return { state: JSON.parse(JSON.stringify(this.state)), tracked: this.tracked }; }
  load(d) {
    this.reset();
    if (!d) return;
    this.state = d.state || {};
    this.tracked = d.tracked || null;
    for (const id of Object.keys(this.state)) this._snapshot(id);
  }
}
