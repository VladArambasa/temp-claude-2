// "Magic". Parody powers learned from grandmothers, monks and hermits.
// Equip one in the POWERS tab, use it with [R].
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { events } from '../engine/events.js';

export const POWERS = {
  blessing: {
    name: 'Blessing of the Borcan', ro: 'Binecuvântarea Borcanului', cooldown: 240, duration: 60,
    desc: 'Taught by Father Borcan after the Recipe came home. You raise an imaginary jar towards the sky.',
    effect: 'For 60 seconds, all food heals twice as much and Cooking is raised by 10.',
  },
  baba: {
    name: 'Call of the Baba', ro: 'Strigătul Babei', cooldown: 90, duration: 6,
    desc: 'Taught by Baba Maria. You shout like a grandmother calling a grandchild home for lunch, from a gate, across three villages.',
    effect: 'Enemies nearby freeze in shame for 6 seconds. Villagers nearby tell you gossip.',
  },
  bag: {
    name: 'Ward of the Plastic Bag', ro: 'Scutul Pungii', cooldown: 180, duration: 90,
    desc: 'Learned from Grandma\'s notebook, page 14. A shimmering plastic bag surrounds you, rustling protectively.',
    effect: 'For 90 seconds: +60 carry weight, +15 armour.',
  },
  flame: {
    name: 'Moldavian Flame', ro: 'Flacăra Moldovenească', cooldown: 15, duration: 0,
    desc: 'Taught by Moș Ilarion. Very strong țuică, and a breath of conviction.',
    effect: 'Breathe a cone of fire: 30 damage to enemies in front of you. Wolves will remember.',
  },
};

export class Powers {
  constructor() { this.reset(); }
  reset() {
    this.learned = new Set();
    this.equipped = null;
    this.cd = {};        // id -> seconds left
    this.active = {};    // id -> seconds left (for timed effects)
  }

  known() {
    return [...this.learned].map((id) => ({ id, ...POWERS[id] }));
  }

  learn(id, { silent = false } = {}) {
    if (!POWERS[id] || this.learned.has(id)) return;
    this.learned.add(id);
    if (!this.equipped) this.equipped = id;
    G.flags['power_' + id] = true;
    if (!silent) G.ui?.questBanner('POWER LEARNED', POWERS[id].name.toUpperCase(), [POWERS[id].effect, 'Equip it in the POWERS tab. Use it with [R].']);
    events.emit('power:learned', { id });
  }

  equip(id) {
    if (!this.learned.has(id)) return;
    this.equipped = this.equipped === id ? null : id;
    G.audio?.play('equip');
  }

  hudText() {
    const id = this.equipped;
    const act = Object.entries(this.active).filter(([, t]) => t > 0).map(([k, t]) => `<div class="act">${POWERS[k].name} <b>${Math.ceil(t)}s</b></div>`).join('');
    if (!id) return act || null;
    const p = POWERS[id];
    const cd = this.cd[id] || 0;
    return `${act}<div><span class="keycap">R</span> ${p.name}${cd > 0 ? ` <span class="cd">${Math.ceil(cd)}s</span>` : ''}</div>`;
  }

  update(dt) {
    for (const k of Object.keys(this.cd)) if (this.cd[k] > 0) this.cd[k] = Math.max(0, this.cd[k] - dt);
    for (const k of Object.keys(this.active)) {
      if (this.active[k] > 0) {
        this.active[k] -= dt;
        if (this.active[k] <= 0) { delete this.active[k]; G.ui?.notify(`${POWERS[k].name} fades.`); }
      }
    }
  }

  use() {
    const id = this.equipped;
    if (!id) { G.ui?.notify('No power equipped. Open the POWERS tab in your inventory.'); return; }
    if ((this.cd[id] || 0) > 0) { G.ui?.notify(`${POWERS[id].name} is not ready yet. ${Math.ceil(this.cd[id])}s.`); G.audio?.play('locked'); return; }
    const p = POWERS[id];
    this.cd[id] = p.cooldown;
    stat('powersUsed');
    const P = G.player;
    if (id === 'blessing') {
      this.active.blessing = p.duration;
      G.audio?.play('bless');
      G.ui?.notify('You raise an invisible jar towards the sky. Somewhere, a monk nods.', 'skill');
    } else if (id === 'bag') {
      this.active.bag = p.duration;
      G.audio?.play('bag');
      G.ui?.notify('A plastic bag materialises around you. It rustles protectively.', 'skill');
    } else if (id === 'baba') {
      G.audio?.play('babaCall');
      G.player.shake = Math.max(G.player.shake || 0, 0.35);
      let n = 0;
      for (const e of G.enemies) {
        if (e.dead || e.cell !== G.cells.current) continue;
        if (e.pos.distanceTo(P.pos) < 16) { e.stun = p.duration; n++; }
      }
      const villagers = G.npcs.filter((v) => v.cell === G.cells.current && !v.hidden && v.pos.distanceTo(P.pos) < 22);
      if (villagers.length) {
        const v = villagers[Math.floor(Math.random() * villagers.length)];
        setTimeout(() => v.say(['Yes? Who is calling? …Ah, it is you. Did you hear about Costel?', 'COMING! …Oh. It is not my grandmother.', 'Coming, mamaie! …Wait.', 'What? Who? Where? I did not do it. Ionel did it.'][Math.floor(Math.random() * 4)], { force: true }), 900);
        G.skills.use('gossip', 1.5);
      }
      G.ui?.notify(n ? `"COME HOME, THE FOOD IS ON THE TABLE!" ${n} enem${n > 1 ? 'ies freeze' : 'y freezes'} in shame.` : '"COME HOME, THE FOOD IS ON THE TABLE!" The valley echoes. Several dogs answer.', 'skill');
      events.emit('advice', {});
    } else if (id === 'flame') {
      G.audio?.play('flame');
      const nearMonks = G.combat?.breathFire();
      if (!nearMonks) G.achieve?.('fireBreath');           // «Breathe fire. Away from the monks.»
    }
    events.emit('power:used', { id });
  }

  serialize() { return { learned: [...this.learned], equipped: this.equipped, cd: { ...this.cd }, active: { ...this.active } }; }
  load(d) {
    this.reset();
    if (!d) return;
    this.learned = new Set(d.learned || []);
    this.equipped = d.equipped || null;
    this.cd = d.cd || {};
    this.active = d.active || {};
  }
}
void THREE;
