// Reading books, notes and receipts of prophecy.
import { G } from '../game.js';
import { h, esc } from './ui.js';
import { BOOKS } from '../data/books.js';
import { ITEMS } from '../data/items.js';
import { SKILLS } from '../systems/skills.js';
import { events } from '../engine/events.js';

export class BookScreen {
  // worldItem: interactable (if reading from the world, offers [E] Take)
  constructor(bookId, itemId = null, worldItem = null) {
    this.name = 'book';
    this.bookId = bookId;
    this.itemId = itemId;
    this.worldItem = worldItem;
    const b = BOOKS[bookId] || { title: '???', text: ['The pages are blank.'] };
    const style = b.style || 'book';
    this.el = h('div', 'screen dim');
    const panel = h('div', 'panel book' + (style === 'receipt' ? ' receipt' : style === 'note' ? ' note' : ''));
    let text = b.text;
    if (typeof text === 'function') { try { text = text(); } catch (e) { console.warn(e); text = ['…']; } }
    const paras = (Array.isArray(text) ? text : [text]).map((p, i) => `<p class="${i === 0 ? 'first' : ''}">${esc(p).replace(/\n/g, '<br>')}</p>`).join('');
    panel.innerHTML = `<div class="bt">${esc(b.title)}</div>${b.author ? `<div class="ba">${esc(b.author)}</div>` : ''}<div class="body">${paras}</div>`;
    const foot = h('div', 'foot');
    const hint = h('span', 'hint', worldItem ? `<span class="keycap">E</span> ${worldItem.steal ? 'steal' : 'take'} · <span class="keycap">Esc</span> close` : '<span class="keycap">Esc</span> close');
    hint.style.color = style === 'receipt' ? '#555' : '#5a4630';
    foot.appendChild(hint);
    const btns = h('div', '');
    if (worldItem) {
      const tb = h('button', 'btn small', worldItem.steal ? '[E] Steal' : '[E] Take');
      tb.addEventListener('click', () => this.take());
      btns.appendChild(tb);
    }
    const cb = h('button', 'btn small', 'Close');
    cb.style.marginLeft = '8px';
    cb.addEventListener('click', () => G.ui.close(this));
    btns.appendChild(cb);
    foot.appendChild(btns);
    panel.appendChild(foot);
    this.el.appendChild(panel);
  }

  onOpen() {
    G.audio?.play('page');
    const key = this.itemId || this.bookId;
    const inv = G.inventory;
    if (!inv.read.has(key)) {
      inv.read.add(key);
      const d = this.itemId && ITEMS[this.itemId];
      if (d?.skill) {
        G.skills.raise(d.skill, 1);
        const s = SKILLS.find((x) => x.id === d.skill);
        G.ui.notify(`You learned something about <span class="hl">${s ? s.name : d.skill}</span>.`, 'skill');
      }
      events.emit('book:read', { book: this.bookId, item: this.itemId });
    }
  }

  take() {
    if (this.worldItem) {
      const it = this.worldItem;
      this.worldItem = null;
      it.take();
    }
    G.ui.close(this);
  }

  onKey(e) {
    if (e.code === 'KeyE' && this.worldItem) { this.take(); return true; }
    if (e.code === 'Escape' || e.code === 'KeyE' || e.code === 'Tab') { G.ui.close(this); return true; }
    return true;
  }
}
