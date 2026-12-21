// The inventory: a bag of counts, an equipment slot set, and a deep belief
// that one more jar will fit.
import { G, formatLei, stat } from '../game.js';
import { ITEMS, itemDef } from '../data/items.js';
import { events } from '../engine/events.js';
import { eatSaorma, eatHotdog } from './saorma.js';
import { scratchLoz } from './benzinarie.js';

export class Inventory {
  constructor() { this.reset(); }

  reset() {
    this.items = new Map();     // id -> count
    this.stolen = new Map();    // id -> count marked stolen
    this.equipped = { weapon: null, head: null, body: null, feet: null };
    this.read = new Set();      // books read
  }

  count(id) { return this.items.get(id) || 0; }
  has(id, n = 1) { return this.count(id) >= n; }

  add(id, n = 1, { silent = false, stolen = false } = {}) {
    const def = itemDef(id);
    if (def.money) {
      // wallets and piles of money convert immediately
      this.addMoney(def.money * n, { silent });
      return;
    }
    this.items.set(id, this.count(id) + n);
    if (stolen) this.stolen.set(id, (this.stolen.get(id) || 0) + n);
    if (!silent) G.ui?.notify(n > 1 ? `Added: <span class="hl">${def.name}</span> (${n})` : `Added: <span class="hl">${def.name}</span>`);
    events.emit('item:added', { id, n, def });
    if (def.jar) {
      stat('jarsCollected', n);
      G.skills?.use('preservation', 0.6 * n);
    }
  }

  remove(id, n = 1, { silent = true } = {}) {
    const c = this.count(id);
    if (c < n) return false;
    if (c - n <= 0) {
      this.items.delete(id);
      for (const k of Object.keys(this.equipped)) if (this.equipped[k] === id) this.equipped[k] = null;
    } else this.items.set(id, c - n);
    const s = this.stolen.get(id) || 0;
    if (s) { const left = Math.min(s, this.count(id)); if (left > 0) this.stolen.set(id, left); else this.stolen.delete(id); }
    if (!silent) G.ui?.notify(`Removed: ${itemDef(id).name}${n > 1 ? ' (' + n + ')' : ''}`);
    events.emit('item:removed', { id, n });
    return true;
  }

  addMoney(n, { silent = false } = {}) {
    G.money = Math.max(0, Math.round(G.money + n));
    if (!silent && n !== 0) G.ui?.notify(n > 0 ? `+ <span class="hl">${formatLei(n)}</span>` : `− ${formatLei(-n)}`);
    events.emit('money:changed', { delta: n, total: G.money });
    if (n > 0) G.audio?.play('coins');
  }

  jarCount() {
    let n = 0;
    for (const [id, c] of this.items) if (ITEMS[id]?.jar) n += c;
    return n;
  }

  weight() {
    let w = 0;
    const pres = G.skills ? G.skills.level('preservation') : 0;
    for (const [id, c] of this.items) {
      const d = ITEMS[id];
      if (!d) continue;
      let iw = d.w;
      if (d.jar) iw *= Math.max(0.6, 1 - pres / 250);
      w += iw * c;
    }
    return Math.round(w * 10) / 10;
  }

  capacity() {
    let cap = 110;
    for (const [id] of this.items) { const e = ITEMS[id]?.effects; if (e?.capacity) cap += e.capacity; }
    if (G.powers?.active?.bag) cap += 60;
    return cap;
  }

  armorRating() {
    let ar = 0;
    for (const slot of ['head', 'body', 'feet']) { const id = this.equipped[slot]; if (id && ITEMS[id]?.armour) ar += ITEMS[id].armour.ar; }
    return ar;
  }

  weapon() { const id = this.equipped.weapon; return id ? ITEMS[id] : null; }

  isEquipped(id) { return Object.values(this.equipped).includes(id); }

  equip(id) {
    const d = ITEMS[id];
    if (!d || !this.has(id)) return false;
    if (d.weapon) {
      this.equipped.weapon = this.equipped.weapon === id ? null : id;
    } else if (d.armour) {
      const s = d.armour.slot;
      this.equipped[s] = this.equipped[s] === id ? null : id;
    } else return false;
    G.audio?.play('equip');
    events.emit('equip:changed', { id });
    return true;
  }

  // Use / eat / drink / read. Returns true if consumed.
  use(id) {
    const d = ITEMS[id];
    if (!d || !this.has(id)) return false;
    if (d.weapon || d.armour) return this.equip(id);
    if (d.book) { G.ui?.openBook(d.book, id); return false; }
    if (d.food) {
      const f = d.food;
      const P = G.player;
      if (f.effect === 'saorma') eatSaorma();      // Gheri's: a day of strength, and a roll of the dice
      if (f.effect === 'hotdog') eatHotdog();      // the Șapca's: half a day of half as much again, and no dice
      if (f.effect === 'ciorbaSandu') G.player.drunk = 0;   // Sandu's: the room stops spinning at once
      const cook = G.skills.level('cooking'), drink = G.skills.level('drinking'), zac = G.skills.level('zacusca');
      let hp = f.hp * (1 + cook / 120);
      if (f.zac) hp *= 1 + zac / 60;
      if (f.drink) hp *= 1 + drink / 80;
      if (G.powers?.active?.blessing) hp *= 2;
      if (hp >= 0) P.heal(hp); else P.hurt(-hp, null, 'poison');
      P.stamina = Math.min(P.maxStamina, P.stamina + (f.sp || 0));
      if (f.drunk) P.drunk = Math.min(1.2, P.drunk + f.drunk * Math.max(0.3, 1 - drink / 140));
      this.remove(id, 1);
      if (d.jar && id !== 'jarEmpty') this.add('jarEmpty', 1, { silent: true });
      G.audio?.play(f.drink ? 'drink' : d.jar ? 'eatJar' : 'eat');
      if (f.drink) { G.skills.use('drinking', 1.5 * f.drink); stat('drinks'); }
      else G.skills.use('cooking', 0.4);
      if (f.zac) G.skills.use('zacusca', 1.2 * f.zac);
      if (f.gossip) G.skills.use('gossip', 0.8);
      stat('itemsEaten');
      events.emit('item:used', { id, def: d });
      if (f.heresy) events.emit('heresy');
      const msg = f.msg ? (Array.isArray(f.msg) ? f.msg[Math.floor(Math.random() * f.msg.length)] : f.msg)
        : f.drink ? `You drink the ${d.name.replace(/^Bottle of /, '').toLowerCase()}.` : `You eat the ${d.name.toLowerCase()}.`;
      G.ui?.notify(msg);
      return true;
    }
    if (id === 'lozRazuit') return scratchLoz();      // Lozul cel Mare: scratched where you stand (systems/benzinarie.js)
    if (id === 'daciaKey' || id === 'daciaKey2') { G.ui?.notify('You try the key in everything nearby. Nothing.'); return false; }
    if (id === 'bagOfBags') { G.ui?.notify('You reach into the bag. There are more bags. You stop before it is too late.'); return false; }
    if (id === 'phone') { setTimeout(() => G.phone?.open(), 30); return false; }
    if (id === 'cioara') { G.ui?.closeAll?.(); setTimeout(() => G.crow?.send(), 60); return false; }
    if (id === 'radio') { G.audio?.play('radio'); G.ui?.notify('"…and the price of peppers rose again in the county today…"'); return false; }
    if (id === 'statie') { G.ui?.close?.(); if (G.trashFire) G.trashFire.radio(); else { G.audio?.play('radio'); G.ui?.notify('*ksshh* No signal in here. The station only works outside, like Agent-șef Bulă.'); } return false; }
    return false;
  }

  // sorted list for UI
  list(cat = 'all') {
    const out = [];
    for (const [id, n] of this.items) {
      const d = ITEMS[id];
      if (!d) continue;
      if (cat !== 'all' && d.cat !== cat) continue;
      out.push({ id, n, def: d, stolen: this.stolen.get(id) || 0, eq: this.isEquipped(id) });
    }
    out.sort((a, b) => (b.eq - a.eq) || a.def.name.localeCompare(b.def.name));
    return out;
  }

  serialize() {
    return { items: [...this.items], stolen: [...this.stolen], equipped: { ...this.equipped }, read: [...this.read] };
  }
  load(d) {
    this.reset();
    if (!d) return;
    this.items = new Map(d.items || []);
    this.stolen = new Map(d.stolen || []);
    Object.assign(this.equipped, d.equipped || {});
    this.read = new Set(d.read || []);
  }
}

// Price for buying (vendor sells) and selling (vendor buys), affected by haggling.
export function priceBuy(id) {
  const d = itemDef(id);
  if (d.price) return d.price;                 // some prices are written on the board, and that is that
  const h = G.skills ? G.skills.level('haggling') : 10;
  return Math.max(1, Math.round(d.v * (1.35 - Math.min(0.35, h / 300))));
}
export function priceSell(id) {
  const d = itemDef(id);
  const h = G.skills ? G.skills.level('haggling') : 10;
  return Math.max(0, Math.round(d.v * (0.45 + Math.min(0.3, h / 330))));
}
