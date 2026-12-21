// Dialogue engine: data-driven trees with conditions, actions, skill checks.
// The UI shows what the NPC says and the numbered things you can say back.
import * as THREE from 'three';
import { G, stat, formatLei } from '../game.js';
import { DIALOGUES } from '../data/dialogues.js';
import { SKILLS } from './skills.js';
import { itemDef } from '../data/items.js';
import { h, esc } from '../ui/ui.js';
import { events } from '../engine/events.js';

export class DialogueEngine {
  constructor() {
    this.npc = null;
    this.tree = null;
    this.node = null;
    this.options = [];
    this.screen = null;
  }

  makeCtx(npc) {
    const self = this;
    return {
      npc,
      get hour() { return G.clock ? G.clock.hours : 12; },
      flag: (k) => G.flags[k],
      set: (k, v = true) => { G.flags[k] = v; },
      inc: (k, n = 1) => { G.flags[k] = (G.flags[k] || 0) + n; return G.flags[k]; },
      has: (id, n = 1) => G.inventory.has(id, n),
      count: (id) => G.inventory.count(id),
      give: (id, n = 1) => G.inventory.add(id, n),
      take: (id, n = 1) => { const ok = G.inventory.remove(id, n); if (ok) G.ui.notify(`Removed: ${itemDef(id).name}${n > 1 ? ' (' + n + ')' : ''}`); return ok; },
      money: () => G.money,
      pay: (n) => { if (G.money < n) return false; G.inventory.addMoney(-n); return true; },
      addMoney: (n) => G.inventory.addMoney(n),
      quest: (id) => G.quests.stage(id),
      active: (id) => G.quests.isActive(id),
      done: (id) => G.quests.isDone(id),               // finished either way (a failed quest is done too)
      succeeded: (id) => G.quests.isSucceeded(id),     // finished, and not failed
      startQuest: (id) => G.quests.start(id),
      setStage: (id, n) => G.quests.setStage(id, n),
      complete: (id, o) => G.quests.complete(id, o),
      failQuest: (id, why) => G.quests.fail(id, why),
      skill: (id) => G.skills.level(id),
      useSkill: (id, n = 1) => G.skills.use(id, n),
      rep: (id, d = 0) => { if (d) { G.rep[id] = (G.rep[id] || 0) + d; } return G.rep[id] || 0; },
      // the factions of the valley, the corruption meter, the side you swore to, the Liga (systems/factions.js)
      fac: (id, d = 0) => (d ? G.fac.add(id, d) : G.fac.get(id)),
      corrupt: (d = 0) => (d ? G.fac.addCorruption(d) : G.fac.corruption()),
      side: () => G.fac.side(),
      liga: () => G.fac.liga(),
      learn: (p) => G.powers.learn(p),
      achieve: (a) => G.achieve(a),
      shop: (id) => { self.end(); setTimeout(() => G.ui.openShop(id), 30); },
      end: () => self.end(),
      goto: (n) => self.show(n),
      notify: (t) => G.ui.notify(t),
      drunk: (n) => { G.player.drunk = Math.min(1.2, G.player.drunk + n); },
      heal: (n) => G.player.heal(n),
      time: (h) => G.clock?.advance(h),
      event: (name, data) => events.emit(name, data),
      fmt: formatLei,
      npcs: (id) => G.npcById(id),
      G,
    };
  }

  start(npc, nodeId = null) {
    const tree = DIALOGUES[npc.dialogue];
    if (!tree) { npc.say(npc.def.fallbackLine || '…', { force: true }); return; }
    G.quests?.checkAuto?.();
    this.npc = npc;
    this.tree = tree;
    this.ctx = this.makeCtx(npc);
    npc.talking = true;
    stat('conversations');
    const P = G.player;
    P.lookFrozen = true;
    P.lookTarget = new THREE.Vector3(npc.pos.x, npc.pos.y + npc.model.height * 0.86, npc.pos.z);
    this.screen = new DialogueScreen(this);
    G.ui.open(this.screen);
    G.skills.use('gossip', 0.5);
    const first = nodeId || (typeof tree.start === 'function' ? tree.start(this.ctx) : tree.start || 'hub');
    this.show(first);
    events.emit('dialogue:start', { npc: npc.id });
  }

  resolve(v) {
    if (typeof v === 'function') v = v(this.ctx);
    return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : v;
  }

  show(nodeId) {
    if (!this.npc) return;
    const node = this.tree.nodes[nodeId];
    if (!node) { console.warn('dialogue node missing', this.npc.dialogue, nodeId); this.end(); return; }
    this.nodeId = nodeId;
    this.node = node;
    if (node.action) node.action(this.ctx);
    if (!this.npc) return; // action may have ended the dialogue
    if (node.redirect) { const r = this.resolve(node.redirect); if (r) { this.show(r); return; } }
    const text = this.resolve(node.text) || '';
    let opts = [];
    const raw = typeof node.options === 'function' ? node.options(this.ctx) : node.options || [];
    raw.forEach((o, i) => {
      if (o.cond && !o.cond(this.ctx)) return;
      const key = `asked_${this.npc.dialogue}_${o.id || (nodeId + '_' + i)}`;
      if (o.once && G.flags[key]) return;
      opts.push({ ...o, key, asked: !!G.flags[key] });
    });
    if (node.next) opts = [{ text: node.nextText || '(Continue)', next: node.next, key: '_' }];
    if (!opts.length || node.end) opts.push({ text: node.endText || '(Leave)', end: true, key: '_end' });
    // hub nodes always get a goodbye
    if (node.hub && !opts.some((o) => o.end)) opts.push({ text: this.tree.bye || 'I have to go.', next: 'bye', key: '_bye' });
    this.options = opts;
    this.screen.render(this.npc, text, opts, node);
    this.npc.st.talk = Math.min(6, 1 + text.length * 0.04);
    // (a node, or a thing that talks without a voice: the panel of an intercom, a light bulb, says nothing aloud)
    if (node.silent || this.tree.silent || this.npc.silent) { /* read, not heard */ }
    else if (this.npc.def.sing && G.choir) G.choir.say(text);
    else if (this.npc.phone) G.audio?.phoneVoice?.(this.npc.voice, text, this.npc.kind);
    else G.audio?.mumble(this.npc.voice, text, null, this.npc.kind);
  }

  choose(i) {
    const o = this.options[i];
    if (!o) return;
    if (o.key && o.key !== '_' && o.key !== '_end' && o.key !== '_bye') G.flags[o.key] = true;
    G.audio?.play('uiClick');
    if (o.check) {
      const lvl = G.skills.level(o.check.skill);
      const ok = lvl >= o.check.min;
      G.skills.use(o.check.skill, ok ? 1.5 : 0.5);
      if (o.action && ok) o.action(this.ctx);
      if (!this.npc) return;
      this.show(ok ? o.next : (o.fail || o.next));
      return;
    }
    if (o.action) o.action(this.ctx);
    if (!this.npc) return;
    if (o.end) { this.end(); return; }
    if (o.next) this.show(typeof o.next === 'function' ? o.next(this.ctx) : o.next);
    else this.end();
  }

  end() {
    if (!this.npc) return;
    const npc = this.npc;
    npc.talking = false;
    npc.facePlayer = 1.5;
    this.npc = null;
    if (npc.def.sing) G.choir?.stop(0.5);
    const P = G.player;
    P.lookFrozen = false;
    P.lookTarget = null;
    if (this.screen) { const s = this.screen; this.screen = null; G.ui.close(s); }
    events.emit('dialogue:end', { npc: npc.id });
  }
}

export class DialogueScreen {
  constructor(engine) {
    this.name = 'dialogue';
    this.engine = engine;
    this.sel = 0;
    this.closeOnEsc = false;
    this.el = h('div', 'screen');
    this.el.style.alignItems = 'flex-end';
    this.panel = h('div', 'panel dialogue');
    this.el.appendChild(this.panel);
  }
  onClose() { if (this.engine.screen === this) this.engine.end(); }

  render(npc, text, opts, node) {
    this.sel = 0;
    this.opts = opts;
    const tree = this.engine.tree || {};
    const val = (v) => (typeof v === 'function' ? v(this.engine.ctx) : v);
    const who = node.speaker === 'player' ? 'You' : (val(tree.speaker) || npc.name);
    const title = val(tree.speakerTitle) || npc.title;
    const body = esc(text).replace(/\n/g, '<br>').replace(/♪/g, '<span class="mnote">♪</span>');
    this.panel.innerHTML = `<div class="speaker">${esc(who)}${title && node.speaker !== 'player' ? `<span class="title">${esc(title)}</span>` : ''}</div><div class="text${npc.def.sing ? ' sung' : ''}">${body}</div>`;
    const list = h('div', 'options');
    opts.forEach((o, i) => {
      let label = esc(typeof o.text === 'function' ? o.text(this.engine.ctx) : o.text);
      if (o.check) {
        const lvl = G.skills.level(o.check.skill);
        const sname = SKILLS.find((s) => s.id === o.check.skill)?.name || o.check.skill;
        label = `<span class="check ${lvl >= o.check.min ? '' : 'fail'}">[${sname} ${o.check.min}]</span>` + label;
      }
      const el = h('div', 'opt' + (o.asked && !o.end ? ' done' : '') + (i === this.sel ? ' sel' : ''), `<span class="n">${i + 1}.</span>${label}`);
      el.addEventListener('click', () => this.engine.choose(i));
      el.addEventListener('mouseenter', () => { this.sel = i; this.highlight(); });
      list.appendChild(el);
    });
    this.panel.appendChild(list);
    this.list = list;
  }

  highlight() { [...this.list.children].forEach((c, i) => c.classList.toggle('sel', i === this.sel)); }

  onKey(e) {
    const c = e.code;
    if (/^Digit[1-9]$/.test(c) || /^Numpad[1-9]$/.test(c)) {
      const i = parseInt(c.slice(-1), 10) - 1;
      if (i < this.opts.length) this.engine.choose(i);
      return true;
    }
    if (c === 'ArrowDown' || c === 'KeyS') { this.sel = (this.sel + 1) % this.opts.length; this.highlight(); return true; }
    if (c === 'ArrowUp' || c === 'KeyW') { this.sel = (this.sel + this.opts.length - 1) % this.opts.length; this.highlight(); return true; }
    if (c === 'Enter' || c === 'KeyE' || c === 'Space') { this.engine.choose(this.sel); return true; }
    if (c === 'Escape' || c === 'Tab') {
      const endIdx = this.opts.findIndex((o) => o.end || o.key === '_bye');
      if (endIdx >= 0 && this.engine.node && !this.engine.node.noEscape) this.engine.end();
      return true;
    }
    return true;
  }
}
