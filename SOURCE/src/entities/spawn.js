// Creates the villagers from their definitions and gives them a place in the world.
import { G } from '../game.js';
import { NPC } from './npc.js';
import { NPCS } from '../data/npcs.js';
import { CAULDRON } from '../world/hooks.js';
import { crowd } from './crowd.js';
import { massSlots, MASS } from '../systems/mass.js';
import { SUS_RIDERS, riderSlots, riderStage, placeRider } from '../systems/sunday.js';
import { storySlots, EXTRA_PROPS } from '../data/npcsStory.js';
import { roadSlots } from '../data/npcsRoads.js';

// Sunday: everybody to the Liturgy (see systems/mass.js). Who has a Sunday of his own:
// the Părinte (his slots are in his definition), whoever drives Taxi Caxi that day (he waits
// at the stand: his taxi slot comes first), Nea Ilie (after he has parked the Liturgy bus),
// and the people of Borcanu de Sus, who come down on it (systems/sunday.js). Whoever has
// noSunday keeps his weekday (the county's crews, Turbo, the Captain, the plateau, the Șapca).
const OWN_SUNDAY = new Set(['haralambie']);
// the old come first (they sit in the stalls), the rest one after another
const EARLY = ['maria', 'veta', 'ileana', 'lenuta', 'pantelimon', 'ilarion', 'iancu', 'borcan', 'chiril', 'pafnutie', 'dorel', 'remus', 'mihai'];
function sundaySlots(def, k) {
  if (OWN_SUNDAY.has(def.id) || def.noSunday) return [];
  const r = SUS_RIDERS.indexOf(def.id);
  if (r >= 0) {
    const R = riderSlots(def, r);
    return [...R.morning, ...massSlots(def, { come: 0, may: () => riderStage(def.id) === 'mass' }), ...R.afternoon];
  }
  if (def.id === 'ilie') return massSlots(def, { come: 9.02 });
  const e = EARLY.indexOf(def.id);
  return massSlots(def, { come: e >= 0 ? MASS.come + e * 0.004 : MASS.come + 0.05 + k * 0.0068 });
}

// Who comes to the Great Boiling (thirteen, with Floarea; Nuya brings the tricycle)
const BOILING_GUESTS = ['maria', 'vasile', 'gica', 'leni', 'bebe', 'ionel', 'costel', 'primar', 'veta', 'ileana', 'geta', 'nuya'];

export function spawnNPCs() {
  G.npcs = [];
  const byId = new Map();
  let k = 0;
  for (const def of NPCS) {
    const d = { ...def, schedule: [...(def.schedule || [])] };
    // Sunday morning (the drivers of Taxi Caxi: after the slot of the one at the wheel)
    const sun = sundaySlots(def, k++);
    if (def.taxiDriver) d.schedule.splice(1, 0, ...sun); else d.schedule.unshift(...sun);
    if (SUS_RIDERS.includes(def.id)) {
      // on the bus: in his seat, wherever the bus is
      const u = def.update;
      d.update = (npc, dt) => { if (npc.slot?.aboard) { placeRider(npc); return; } u?.(npc, dt); };
    }
    // the Great Boiling overrides everything else
    if (def.id === 'floarea') {
      d.schedule.unshift({ cond: () => !!G.flags.boilingGathered, cell: 'exterior', x: CAULDRON.x + 1.45, z: CAULDRON.z + 0.15, faceTo: [CAULDRON.x, CAULDRON.z], pose: 'stir' });
    } else {
      const i = BOILING_GUESTS.indexOf(def.id);
      if (i >= 0) {
        const a = (40 + i * (280 / (BOILING_GUESTS.length - 1))) * Math.PI / 180;
        const r = 3.6 + (i % 2) * 0.9;
        const x = CAULDRON.x + Math.cos(a) * r, z = CAULDRON.z + Math.sin(a) * r;
        d.schedule.unshift({ cond: () => !!G.flags.boilingGathered, cell: 'exterior', x, z, faceTo: [CAULDRON.x, CAULDRON.z], pose: 'stand' });
      }
    }
    // the story (data/npcsStory.js): the rally, the jury, the Brotherhood of the Onion… before everything
    d.schedule.unshift(...storySlots(def.id));
    // the roads of 1.1.0 (data/npcsRoads.js): the lantern behind the cămin, the evenings of the roads… before the story
    d.schedule.unshift(...roadSlots(def.id));
    if (EXTRA_PROPS[def.id]) d.look = { ...def.look, prop: [...new Set([...[].concat(def.look?.prop || 'none'), ...[].concat(EXTRA_PROPS[def.id])])] };
    if (def.id === 'costel' && G.world?.generator) {
      const f = G.world.generator.front, gp = G.world.generator.pos;
      d.schedule.unshift({ cond: () => (G.flags.costelGenUntil || 0) > G.clock.abs(), cell: 'exterior', x: f.x, z: f.z + 0.3, faceTo: [gp.x, gp.z], pose: 'work' });
    }
    const npc = new NPC(d);
    G.npcs.push(npc);
    byId.set(def.id, npc);
  }
  G.npcById = (id) => byId.get(id) || null;
  placeAll(true);
}

// Put everyone where their schedule says they should be right now.
export function placeAll(force = false) {
  const h = G.clock ? G.clock.hours : 12;
  for (const n of G.npcs) {
    const s = n.slotFor(h);
    if (force || s !== n.slot) n.applySlot(s, true);
  }
}

export function updateNPCs(dt) {
  const h = G.clock ? G.clock.hours : 12;
  crowd.refresh();          // who is standing where, this frame
  for (const n of G.npcs) n.update(dt, h);
}
