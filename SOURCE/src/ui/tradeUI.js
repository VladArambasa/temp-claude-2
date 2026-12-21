// Containers (take/put) and shops (buy/sell) share one two-column screen.
import { G, formatLei, formatNum, stat } from '../game.js';
import { h, esc } from './ui.js';
import { itemDef } from '../data/items.js';
import { priceBuy, priceSell } from '../systems/inventory.js';
import { isStealing, commitCrime, ownerName } from '../systems/interaction.js';
import { events } from '../engine/events.js';

export class TradeScreen {
  // opts: { mode:'container'|'shop', container, shop }
  constructor(opts) {
    this.name = 'trade';
    this.mode = opts.mode;
    this.container = opts.container || null;
    this.shop = opts.shop || null;
    this.side = 0; // 0 = left (theirs), 1 = right (mine)
    this.sel = [0, 0];
    this.crimeChecked = false;
    this.el = h('div', 'screen dim');
    this.panel = h('div', 'panel trade');
    this.el.appendChild(this.panel);
    this.render();
  }

  onOpen() {}
  onClose() { G.audio?.play('uiClose'); if (this.container) events.emit('container:closed', { id: this.container.uid }); }

  theirs() {
    if (this.mode === 'container') return this.container.items().map(([id, n]) => ({ id, n, def: itemDef(id) }));
    return this.shop.stockList();
  }
  mine() {
    const l = G.inventory.list('all');
    if (this.mode === 'shop') return l.filter((r) => !r.def.quest && this.shop.buys(r.def));
    return l.filter((r) => !r.def.quest || this.mode === 'container');
  }

  onKey(e) {
    const c = e.code;
    if (c === 'Escape' || c === 'Tab' || c === 'KeyI') { G.ui.close(this); return true; }
    if (c === 'KeyE' && this.mode === 'container' && !e.shiftKey && this.side === -1) { G.ui.close(this); return true; }
    const lists = [this.theirs(), this.mine()];
    if (c === 'ArrowLeft' || c === 'KeyA') { this.side = 0; this.render(); return true; }
    if (c === 'ArrowRight' || c === 'KeyD') { this.side = 1; this.render(); return true; }
    if (c === 'ArrowDown' || c === 'KeyS') { this.sel[this.side] = Math.min(lists[this.side].length - 1, this.sel[this.side] + 1); this.render(); return true; }
    if (c === 'ArrowUp' || c === 'KeyW') { this.sel[this.side] = Math.max(0, this.sel[this.side] - 1); this.render(); return true; }
    if (c === 'Enter' || c === 'KeyE') { this.transfer(this.side, this.sel[this.side], e.shiftKey); return true; }
    if (c === 'KeyR' && this.mode === 'container') { this.takeAll(); return true; }
    return true;
  }

  ensureCrime() {
    if (this.crimeChecked || this.mode !== 'container') return;
    if (isStealing(this.container)) { this.crimeChecked = true; commitCrime(this.container.owner); }
  }

  transfer(side, index, all = false) {
    const lists = [this.theirs(), this.mine()];
    const row = lists[side][index];
    if (!row) return;
    const n = all ? row.n : 1;
    if (this.mode === 'container') {
      const items = this.container.items().map((x) => [...x]);
      if (side === 0) {
        this.ensureCrime();
        const e = items.find((x) => x[0] === row.id);
        if (!e) return;
        e[1] -= n;
        this.container.setItems(items);
        G.inventory.add(row.id, n, { silent: true, stolen: isStealing(this.container) });
        if (isStealing(this.container)) stat('itemsStolen', n);
        G.audio?.play(row.def.jar ? 'pickupJar' : 'pickup');
        events.emit('item:taken', { id: row.id, fromContainer: this.container.uid, stolen: isStealing(this.container) });
      } else {
        if (row.def.quest) { G.ui.notify('You should keep that.'); return; }
        G.inventory.remove(row.id, n);
        const e = items.find((x) => x[0] === row.id);
        if (e) e[1] += n; else items.push([row.id, n]);
        this.container.setItems(items);
        G.audio?.play('drop');
      }
    } else {
      const shop = this.shop;
      if (side === 0) {
        let bought = 0;
        for (let i = 0; i < n; i++) {
          const p = priceBuy(row.id);
          if (G.money < p) { if (!bought) { G.ui.notify(`You cannot afford that. You need <span class="hl">${formatLei(p)}</span>.`, 'bad'); G.audio?.play('locked'); } break; }
          G.inventory.addMoney(-p, { silent: true });
          shop.money += p;
          shop.take(row.id, 1);
          G.inventory.add(row.id, 1, { silent: true });
          bought++;
        }
        if (bought) { G.audio?.play('coins'); G.skills.use('haggling', 0.7 * bought); stat('purchases', bought); events.emit('shop:bought', { id: row.id, n: bought, shop: shop.id }); }
      } else {
        let sold = 0;
        for (let i = 0; i < n; i++) {
          const p = priceSell(row.id);
          if (shop.money < p) { G.ui.notify(`${shop.vendorName} cannot afford it. "Come back after pension day."`); break; }
          if (!G.inventory.remove(row.id, 1)) break;
          shop.money -= p;
          G.inventory.addMoney(p, { silent: true });
          shop.give(row.id, 1);
          sold++;
        }
        if (sold) {
          G.audio?.play('coins');
          G.skills.use('haggling', 0.6 * sold);
          events.emit('shop:sold', { id: row.id, n: sold, shop: shop.id });
          if (row.id === 'spoon' && shop.id === 'leni') shop.onSpoon?.();
        }
      }
    }
    const l2 = [this.theirs(), this.mine()];
    this.sel[side] = Math.min(this.sel[side], Math.max(0, l2[side].length - 1));
    this.render();
  }

  takeAll() {
    if (this.mode !== 'container') return;
    const items = this.container.items();
    if (!items.length) { G.ui.close(this); return; }
    this.ensureCrime();
    const stolen = isStealing(this.container);
    for (const [id, n] of items) {
      G.inventory.add(id, n, { silent: false, stolen });
      events.emit('item:taken', { id, fromContainer: this.container.uid, stolen });
      if (stolen) stat('itemsStolen', n);
    }
    this.container.setItems([]);
    G.audio?.play('pickup');
    G.ui.close(this);
  }

  render() {
    const theirs = this.theirs(), mine = this.mine();
    const shop = this.mode === 'shop';
    const title = shop ? this.shop.name : this.container.name;
    const owner = !shop && isStealing(this.container) && theirs.length ? `<span style="color:var(--steal);font-style:italic;font-size:14px;margin-left:10px">Owner: ${esc(ownerName(this.container.owner))}</span>` : '';
    this.panel.innerHTML = '';
    const head = h('div', 'tabs', `<h2 style="flex:1">${esc(title)}${owner}</h2>${shop ? `<span style="font-size:15px;color:var(--text-dim)">${esc(this.shop.vendorName)}: <b style="color:var(--gold)">${formatNum(this.shop.money)}</b> · You: <b style="color:var(--gold)">${formatNum(G.money)}</b> LEI VECHI</span>` : ''}`);
    head.style.alignItems = 'center';
    const body = h('div', 'trade-body');
    const mk = (side, label, list, priceFn) => {
      const col = h('div', 'trade-col');
      col.appendChild(h('h3', '', label));
      const L = h('div', 'inv-list');
      L.appendChild(h('div', 'inv-head', `<span>NAME</span><span class="num">WT</span><span class="num">${shop ? 'PRICE' : 'VALUE'}</span>`));
      if (!list.length) L.appendChild(h('div', 'inv-empty', side === 0 ? (shop ? 'Sold out. Come back Tuesday.' : 'Empty.') : 'You have nothing they want.'));
      list.forEach((r, i) => {
        const sel = this.side === side && this.sel[side] === i;
        const row = h('div', 'inv-row' + (sel ? ' sel' : ''), `<span>${esc(r.def.name)}${r.n > 1 ? ' (' + r.n + ')' : ''}${r.eq ? '<span class="eq">EQ</span>' : ''}</span><span class="num">${r.def.w}</span><span class="num">${formatNum(priceFn(r.id))}</span>`);
        row.addEventListener('click', (ev) => { this.side = side; this.sel[side] = i; this.transfer(side, i, ev.shiftKey); });
        row.addEventListener('mouseenter', () => { this.hover = r; this.detail.innerHTML = esc(r.def.desc); });
        L.appendChild(row);
      });
      col.appendChild(L);
      return col;
    };
    body.appendChild(mk(0, shop ? 'FOR SALE' : 'CONTENTS', theirs, shop ? priceBuy : (id) => itemDef(id).v));
    body.appendChild(mk(1, shop ? 'YOUR ITEMS (SELL)' : 'YOUR INVENTORY', mine, shop ? priceSell : (id) => itemDef(id).v));
    const foot = h('div', 'inv-foot');
    this.detail = h('div', 'trade-detail', '');
    const cur = (this.side === 0 ? theirs : mine)[this.sel[this.side]];
    if (cur) this.detail.textContent = cur.def.desc;
    const w = G.inventory.weight(), cap = G.inventory.capacity();
    foot.innerHTML = `<span>WEIGHT <b class="${w > cap ? 'over' : ''}">${w.toFixed(1)}</b> / ${cap}</span><span class="hint">Click to ${shop ? 'buy / sell' : 'take / store'} · Shift-click for all${shop ? '' : ' · <span class="keycap">R</span> take all'} · <span class="keycap">Esc</span> close</span>`;
    if (!shop) {
      const ta = h('button', 'btn small', '[R] Take All');
      ta.addEventListener('click', () => this.takeAll());
      foot.appendChild(ta);
    }
    this.panel.append(head, body, this.detail, foot);
  }
}

// Shops: a stock list persisted in G.shops
export class Shop {
  constructor(def) {
    this.id = def.id;
    this.name = def.name;
    this.vendorName = def.vendorName;
    this.cats = def.cats || null;   // categories bought; null = everything
    if (!G.shops[this.id]) G.shops[this.id] = { stock: def.stock.map(([i, n]) => [i, n]), money: def.money ?? 3000000 };
    // a save from before the shop had it: what the shop has started to stock since joins the shelf
    else for (const [i, n] of def.stock) if (!G.shops[this.id].stock.some((e) => e[0] === i)) G.shops[this.id].stock.push([i, n]);
    this.def = def;
    this.onSpoon = def.onSpoon || null;
  }
  get state() { return G.shops[this.id]; }
  get money() { return this.state.money; }
  set money(v) { this.state.money = v; }
  stockList() { return this.state.stock.filter(([, n]) => n > 0).map(([id, n]) => ({ id, n, def: itemDef(id) })); }
  take(id, n) { const e = this.state.stock.find((x) => x[0] === id); if (e) e[1] -= n; }
  give(id, n) { const e = this.state.stock.find((x) => x[0] === id); if (e) e[1] += n; else this.state.stock.push([id, n]); }
  buys(def) { return !this.cats || this.cats.includes(def.cat); }
}
