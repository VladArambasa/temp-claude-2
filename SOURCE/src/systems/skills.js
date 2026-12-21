// Skills improve by doing, as is traditional: drink țuică to get better at
// drinking țuică. ZACUSCĂ is a legitimate character skill.
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { ITEMS } from '../data/items.js';

export const SKILLS = [
  { id: 'zacusca', name: 'ZACUSCĂ', desc: 'The supreme art. Zacuscă heals more, monks respect you more, and certain doors become less theoretical.', special: true },
  { id: 'haggling', name: 'HAGGLING', desc: 'Better prices. Each level shaves a little off the inflation.' },
  { id: 'cooking', name: 'COOKING', desc: 'Food restores more health. Grandmothers stop correcting you (slightly).' },
  { id: 'repair', name: 'REPAIR', desc: 'Fix things with wire. Then fix the wire with more wire.' },
  { id: 'gossip', name: 'GOSSIP', desc: 'Unlocks extra dialogue. People tell you what they told nobody else, which is everybody.' },
  { id: 'preservation', name: 'PRESERVATION', desc: 'Jars weigh less in your hands. Science cannot explain it.' },
  { id: 'agriculture', name: 'AGRICULTURE', desc: 'You recognise vegetables, soil and lies about soil.' },
  { id: 'woodcutting', name: 'WOODCUTTING', desc: 'Blades and axes hit harder. The woodpile respects you.' },
  { id: 'drinking', name: 'DRINKING', desc: 'Țuică affects you less and heals more. The room spins slower.' },
  { id: 'bureaucracy', name: 'BUREAUCRACY', desc: 'Forms, stamps and queues. Opens doors that keys cannot.' },
  { id: 'fenceLaw', name: 'FENCE LAW', desc: 'Settle territorial disputes involving less than one metre.' },
  { id: 'brawling', name: 'BRAWLING', desc: 'Hitting things with kitchen utensils and agricultural tools.' },
];

const START = { zacusca: 10, haggling: 12, cooking: 15, repair: 8, gossip: 10, preservation: 9, agriculture: 11, woodcutting: 7, drinking: 14, bureaucracy: 5, fenceLaw: 5, brawling: 10 };

export class Skills {
  constructor() { this.reset(); }
  reset() {
    this.data = {};
    for (const s of SKILLS) this.data[s.id] = { lvl: START[s.id] ?? 5, xp: 0 };
  }
  need(lvl) { return 6 + lvl * 1.6; }
  base(id) { return this.data[id]?.lvl ?? 0; }
  bonus(id) {
    let b = 0;
    const inv = G.inventory;
    if (inv) {
      for (const slot of Object.values(inv.equipped)) {
        const e = slot && ITEMS[slot]?.effects;
        if (e && e[id]) b += e[id];
      }
      // carried tools count too (tape, stamp)
      for (const [iid] of inv.items) {
        const d = ITEMS[iid];
        if (d?.effects && d.effects[id] && !d.weapon && !d.armour) b += d.effects[id];
      }
    }
    if (G.powers?.active?.blessing && id === 'cooking') b += 10;
    return b;
  }
  level(id) { return this.base(id) + this.bonus(id); }
  use(id, amount = 1) {
    const d = this.data[id];
    if (!d || d.lvl >= 100) return;
    d.xp += amount;
    let up = false;
    while (d.xp >= this.need(d.lvl) && d.lvl < 100) { d.xp -= this.need(d.lvl); d.lvl++; up = true; }
    if (up) {
      const s = SKILLS.find((x) => x.id === id);
      G.ui?.notify(`Your <span class="hl">${s.name}</span> skill has increased to ${d.lvl}.`, 'skill');
      G.audio?.play('skillup');
      events.emit('skill:up', { id, lvl: d.lvl });
    }
  }
  raise(id, n = 1) {
    const d = this.data[id];
    if (!d) return;
    d.lvl = Math.min(100, d.lvl + n);
    const s = SKILLS.find((x) => x.id === id);
    G.ui?.notify(`Your <span class="hl">${s.name}</span> skill has increased to ${d.lvl}.`, 'skill');
    G.audio?.play('skillup');
    events.emit('skill:up', { id, lvl: d.lvl });
  }
  serialize() { return JSON.parse(JSON.stringify(this.data)); }
  load(data) { this.reset(); if (data) for (const k of Object.keys(data)) if (this.data[k]) this.data[k] = data[k]; }
}
