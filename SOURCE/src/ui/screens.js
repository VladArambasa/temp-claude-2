// Menus: title, pause, save/load, options, controls, credits, death, waiting,
// confirmations, and the stirring of the Great Boiling.
import { G, formatLei } from '../game.js';
import { h, esc } from './ui.js';
import { InventoryScreen } from './inventoryUI.js';
import { TradeScreen, Shop } from './tradeUI.js';
import { BookScreen } from './bookUI.js';
import { SHOPS } from '../data/shops.js';
import { openPhone } from './phoneUI.js';
import { hasSignal } from '../systems/phone.js';

// ---------------------------------------------------------------- helpers
function menuKeys(screen, items, e, onBack) {
  const c = e.code;
  const enabled = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
  if (!enabled.length) return true;
  if (c === 'ArrowDown' || c === 'KeyS') { const k = enabled.indexOf(screen.sel); screen.sel = enabled[(k + 1) % enabled.length]; screen.highlight(); G.audio?.play('uiClick'); return true; }
  if (c === 'ArrowUp' || c === 'KeyW') { const k = enabled.indexOf(screen.sel); screen.sel = enabled[(k - 1 + enabled.length) % enabled.length]; screen.highlight(); G.audio?.play('uiClick'); return true; }
  if (c === 'Enter' || c === 'Space' || c === 'KeyE') { items[screen.sel]?.action(); return true; }
  if (c === 'Escape' && onBack) { onBack(); return true; }
  return true;
}

function fmtTime(hours, day) {
  const hh = Math.floor(hours), mm = Math.floor((hours - hh) * 60);
  return `Day ${day}, ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
}

// ---------------------------------------------------------------- title
export class TitleScreen {
  constructor() {
    this.name = 'title';
    this.closeOnEsc = false;
    this.sel = 0;
    this.el = h('div', 'title-screen');
    this.el.innerHTML = `
      <div class="title-logo">WORLD<span class="of">OF</span>ZACUSCA</div>
      <div class="title-sub">A BORCAN RPG</div>
      <div class="title-menu"></div>
      <div class="title-hint">↑ ↓ and Enter, or the mouse</div>
      <div class="title-foot">Any resemblance to actual grandmothers is purely unavoidable.</div>
      <div class="title-version">v${esc(G.version)}</div>`;
    this.menu = this.el.querySelector('.title-menu');
    this.refresh();
  }
  async refresh() {
    const saves = await G.game.listSaves();
    this.hasSave = saves.length > 0;
    this.items = [
      { label: 'CONTINUE', disabled: !this.hasSave, action: () => G.game.continueGame() },
      { label: 'NEW GAME', action: () => (this.hasSave ? G.ui.open(new ConfirmScreen('Start a new game? Your saves stay where they are. The jars stay where they are.', () => G.game.newGame(), 'NEW GAME')) : G.game.newGame()) },
      { label: 'LOAD GAME', disabled: !this.hasSave, action: () => G.ui.open(new SaveLoadScreen('load')) },
      { label: 'OPTIONS', action: () => G.ui.open(new OptionsScreen()) },
      { label: 'CREDITS', action: () => G.ui.open(new CreditsScreen()) },
      { label: 'QUIT', action: () => G.game.quit() },
    ];
    this.sel = this.hasSave ? 0 : 1;
    this.menu.innerHTML = '';
    this.items.forEach((it, i) => {
      const el = h('div', 'item' + (it.disabled ? ' disabled' : ''), it.label);
      el.addEventListener('mouseenter', () => { if (!it.disabled) { this.sel = i; this.highlight(); } });
      el.addEventListener('click', () => { if (!it.disabled) { G.audio?.init(); G.audio?.play('uiClick'); it.action(); } });
      this.menu.appendChild(el);
    });
    this.highlight();
  }
  highlight() { [...this.menu.children].forEach((c, i) => c.classList.toggle('sel', i === this.sel)); }
  onKey(e) { G.audio?.init(); return menuKeys(this, this.items || [], e, null); }
}

// ---------------------------------------------------------------- pause
export class PauseScreen {
  constructor() {
    this.name = 'pause';
    this.sel = 0;
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel menu-panel');
    p.innerHTML = '<h2>PAUZĂ</h2><h3>The jars will wait</h3>';
    const box = h('div', 'items');
    this.items = [
      { label: 'Resume', action: () => G.ui.close(this) },
      { label: 'Save Game', action: () => G.ui.open(new SaveLoadScreen('save')) },
      { label: 'Load Game', action: () => G.ui.open(new SaveLoadScreen('load')) },
      { label: 'Options', action: () => G.ui.open(new OptionsScreen()) },
      { label: 'Controls', action: () => G.ui.open(new ControlsScreen()) },
      { label: 'Quit to Title', action: () => G.ui.open(new ConfirmScreen('Return to the title screen? Anything not saved will be forgotten, like the road budget of 1996.', () => G.game.toTitle(), 'QUIT')) },
    ];
    this.items.forEach((it, i) => {
      const b = h('button', 'btn', it.label);
      b.addEventListener('click', () => { G.audio?.play('uiClick'); it.action(); });
      b.addEventListener('mouseenter', () => { this.sel = i; this.highlight(); });
      box.appendChild(b);
    });
    p.appendChild(box);
    const stats = h('div', 'hint', `${esc(G.clock ? G.clock.text() : '')} · ${esc(G.cells.current?.name || '')}`);
    stats.style.marginTop = '14px';
    p.appendChild(stats);
    this.el.appendChild(p);
    this.box = box;
    this.highlight();
  }
  onOpen() { G.audio?.play('uiOpen'); }
  highlight() { [...this.box.children].forEach((c, i) => c.classList.toggle('sel', i === this.sel)); }
  onKey(e) { return menuKeys(this, this.items, e, () => G.ui.close(this)); }
}

// ---------------------------------------------------------------- save / load
const SLOTS = ['quick', 's1', 's2', 's3', 's4', 's5', 's6'];
const SLOT_NAMES = { auto: 'Autosave', quick: 'Quicksave', s1: 'Slot 1', s2: 'Slot 2', s3: 'Slot 3', s4: 'Slot 4', s5: 'Slot 5', s6: 'Slot 6' };

export class SaveLoadScreen {
  constructor(mode) {
    this.name = 'saveload';
    this.mode = mode;
    this.sel = 0;
    this.el = h('div', 'screen dim');
    this.panel = h('div', 'panel options-panel');
    this.el.appendChild(this.panel);
    this.items = [];
    this.render();
  }
  async render() {
    const list = await G.game.listSaves();
    const by = Object.fromEntries(list.map((s) => [s.slot, s.meta]));
    const slots = this.mode === 'load' ? ['auto', ...SLOTS].filter((s) => by[s]) : SLOTS;
    this.panel.innerHTML = `<h2>${this.mode === 'save' ? 'SAVE GAME' : 'LOAD GAME'}</h2><h3>${this.mode === 'save' ? 'Choose a slot' : 'Choose a save'}</h3>`;
    const box = h('div', 'items');
    box.style.cssText = 'display:flex;flex-direction:column;gap:6px;margin-top:14px';
    this.items = [];
    if (!slots.length) box.appendChild(h('div', 'hint', 'No saves yet. Nothing has been preserved. Not even a jar.'));
    slots.forEach((slot) => {
      const m = by[slot];
      const label = m ? `<b>${esc(SLOT_NAMES[slot] || slot)}</b> — ${esc(m.location || '')} · ${esc(fmtTime(m.hours ?? 12, m.day ?? 1))} · ${esc(formatLei(m.money || 0))}<br><span class="hint">${esc(new Date(m.time || 0).toLocaleString())}${m.quest ? ' · ' + esc(m.quest) : ''}</span>` : `<b>${esc(SLOT_NAMES[slot] || slot)}</b> — <span class="hint">empty</span>`;
      const b = h('button', 'btn', label);
      b.style.textAlign = 'left'; b.style.letterSpacing = '0.04em'; b.style.fontFamily = 'var(--serif)'; b.style.fontSize = '16px';
      const action = () => {
        if (this.mode === 'save') {
          const go = async () => { await G.game.saveSlot(slot); G.ui.notify('Game saved. The jars are sealed.'); G.ui.closeAll(); };
          if (m) G.ui.open(new ConfirmScreen(`Overwrite ${SLOT_NAMES[slot]}?`, go, 'OVERWRITE')); else go();
        } else {
          G.game.loadSlot(slot);
        }
      };
      this.items.push({ action });
      b.addEventListener('click', () => { G.audio?.play('uiClick'); action(); });
      box.appendChild(b);
    });
    const back = h('button', 'btn small', 'Back');
    back.style.marginTop = '14px';
    back.addEventListener('click', () => G.ui.close(this));
    this.panel.append(box, back);
    this.box = box;
    this.highlight();
  }
  highlight() { if (this.box) [...this.box.children].forEach((c, i) => c.classList?.toggle('sel', i === this.sel)); }
  onKey(e) { return menuKeys(this, this.items, e, () => G.ui.close(this)); }
}

// ---------------------------------------------------------------- options
export class OptionsScreen {
  constructor() {
    this.name = 'options';
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel options-panel');
    this.el.appendChild(p);
    const S = G.settings;
    p.innerHTML = '<h2>OPTIONS</h2>';
    const sec = (t) => p.appendChild(h('div', 'opt-section', t));
    const range = (label, key, min, max, step, fmt = (v) => v) => {
      const row = h('div', 'opt-row');
      const val = h('span', 'val', fmt(S[key]));
      const inp = h('input');
      Object.assign(inp, { type: 'range', min, max, step, value: S[key] });
      inp.addEventListener('input', () => { S[key] = parseFloat(inp.value); val.textContent = fmt(S[key]); G.game.applySettings(); });
      row.append(h('label', '', label), inp, val);
      p.appendChild(row);
    };
    const check = (label, key) => {
      const row = h('div', 'opt-row');
      const inp = h('input');
      inp.type = 'checkbox'; inp.checked = !!S[key];
      inp.addEventListener('change', () => { S[key] = inp.checked; G.game.applySettings(); });
      row.append(h('label', '', label), inp);
      p.appendChild(row);
    };
    const select = (label, key, opts) => {
      const row = h('div', 'opt-row');
      const sel = h('select');
      for (const [v, t] of opts) { const o = h('option', '', t); o.value = v; if (S[key] === v) o.selected = true; sel.appendChild(o); }
      sel.addEventListener('change', () => { S[key] = sel.value; G.game.applySettings(); });
      row.append(h('label', '', label), sel);
      p.appendChild(row);
    };
    sec('CONTROLS');
    range('Mouse sensitivity', 'sensitivity', 0.2, 3, 0.05, (v) => v.toFixed(2));
    check('Invert mouse Y', 'invertY');
    check('Head bob', 'headBob');
    sec('GRAPHICS');
    range('Field of view', 'fov', 55, 100, 1, (v) => v + '°');
    range('Render scale (lower = faster, chunkier)', 'renderScale', 0.35, 1, 0.05, (v) => Math.round(v * 100) + '%');
    select('Shadows', 'shadows', [['off', 'Off'], ['low', 'Low'], ['medium', 'Medium'], ['high', 'High']]);
    select('View distance', 'viewDistance', [['low', 'Short (old PC)'], ['medium', 'Medium'], ['high', 'Far']]);
    sec('SOUND');
    range('Master volume', 'masterVolume', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
    range('Music', 'musicVolume', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
    range('Effects', 'sfxVolume', 0, 1, 0.05, (v) => Math.round(v * 100) + '%');
    check('Subtitles', 'subtitles');
    sec('SAVES');
    const row = h('div', 'opt-row');
    const del = h('button', 'btn small', 'Reset all saves');
    del.addEventListener('click', () => G.ui.open(new ConfirmScreen('Delete ALL saved games? This cannot be undone. The jars will forget you.', async () => { await G.game.resetSaves(); G.ui.notify('All saves deleted.'); G.ui.title?.refresh?.(); }, 'DELETE')));
    row.append(h('label', '', `Saves are kept ${G.storageKind === 'launcher' ? 'in your user folder' : 'in this browser'}`), del);
    p.appendChild(row);
    const back = h('button', 'btn', 'Back');
    back.style.marginTop = '16px';
    back.addEventListener('click', () => G.ui.close(this));
    p.appendChild(back);
  }
  onClose() { G.game.saveSettings(); }
  onKey(e) { if (e.code === 'Escape') { G.ui.close(this); return true; } return false; }
}

// ---------------------------------------------------------------- controls & credits
const CONTROLS = [
  ['W A S D', 'Walk'], ['Mouse', 'Look'], ['Shift', 'Run'], ['Space', 'Jump'], ['C / Ctrl', 'Crouch (sneak)'],
  ['E', 'Interact · talk · take · open'], ['Left mouse', 'Attack'], ['Right mouse', 'Block'], ['R', 'Use power'],
  ['Tab / I', 'Inventory'], ['J', 'Journal'], ['M', 'Map'], ['K', 'Skills'], ['T', 'Wait'], ['P', 'Telephone'],
  ['F5 / F9', 'Quicksave / Quickload'], ['Esc', 'Pause'], ['1 – 9', 'Dialogue choices'],
];
export class ControlsScreen {
  constructor() {
    this.name = 'controls';
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel credits-panel');
    p.innerHTML = '<h2>CONTROLS</h2><div class="controls-grid">' + CONTROLS.map(([k, v]) => `<div class="k">${esc(k)}</div><div>${esc(v)}</div>`).join('') + '</div>';
    const back = h('button', 'btn', 'Back');
    back.addEventListener('click', () => G.ui.close(this));
    p.appendChild(back);
    this.el.appendChild(p);
  }
}

export class CreditsScreen {
  constructor(ending = false) {
    this.name = 'credits';
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel credits-panel');
    p.innerHTML = `
      ${ending ? '<h2>THE GREAT BOILING IS COMPLETE</h2><p><i>The jars are sealed. The village sleeps. Somewhere, Ion Borcănescu, in bronze, lowers his jar by one millimetre. You may keep wandering the valley as long as you like.</i></p>' : '<h2>WORLD OF ZACUSCA</h2><h3>A BORCAN RPG</h3>'}
      <div class="role">DESIGN, CODE, VILLAGE, JARS</div><div>Made with love for Romanian villages, grandmothers and the open-world RPGs of the 2000s</div>
      <div class="role">ENGINE</div><div>three.js (MIT licence) · everything else written for this game</div>
      <div class="role">ART</div><div>Every house, tree, jar and grandmother is built from code, procedurally. No borrowed assets.</div>
      <div class="role">MUSIC & SOUND</div><div>Synthesised live in your browser. No recordings were harmed.</div>
      <div class="role">FONTS</div><div>Cinzel and EB Garamond (SIL Open Font Licence)</div>
      <div class="role">SPECIAL THANKS</div><div>Everyone who has ever argued about whether the oil goes in before or after the onions</div>
      <div class="role">IN MEMORIAM</div><div>The road, which was going to be repaired</div>
      <p style="margin-top:18px"><i>Any resemblance to actual grandmothers is purely unavoidable.</i></p>`;
    const back = h('button', 'btn', ending ? 'Continue playing' : 'Back');
    back.addEventListener('click', () => G.ui.close(this));
    p.appendChild(back);
    this.el.appendChild(p);
  }
}

// ---------------------------------------------------------------- confirm
export class ConfirmScreen {
  constructor(text, onYes, yesLabel = 'YES') {
    this.name = 'confirm';
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel confirm');
    p.innerHTML = `<p>${esc(text)}</p>`;
    const row = h('div', 'row');
    const yes = h('button', 'btn', yesLabel), no = h('button', 'btn', 'CANCEL');
    yes.addEventListener('click', () => { G.ui.close(this, { relock: false }); onYes(); });
    no.addEventListener('click', () => G.ui.close(this));
    row.append(yes, no);
    p.appendChild(row);
    this.el.appendChild(p);
    this.onYes = onYes;
  }
  onKey(e) {
    if (e.code === 'Enter' || e.code === 'KeyY') { G.ui.close(this, { relock: false }); this.onYes(); return true; }
    if (e.code === 'Escape' || e.code === 'KeyN') { G.ui.close(this); return true; }
    return true;
  }
}

// ---------------------------------------------------------------- death
const DEATH_LINES = [
  'Your grandmother would be disappointed. Your grandmother is always disappointed.',
  'You have been preserved. Not in the good way.',
  'The village will talk about this for years. Maria has already started.',
  'Somewhere, a jar remains unopened. It will wait. Jars are good at waiting.',
  'You should have put on a jacket.',
];
const RESET_LINES = [
  'Relu Pietricelu and Feri Sămădăul have recovered the debt. And the interest. And you.',
  'Feri crosses your name out of the notebook. Carefully. With a ruler.',
  'Relu puts a pebble in your shoe, for the road. It is a long road. It starts at the beginning.',
];
export class DeathScreen {
  // o.reset: killed by Bank-Cor's collectors — the game starts again from the beginning
  constructor(hasSave, o = {}) {
    this.name = 'death';
    this.cause = o.cause;
    this.closeOnEsc = false;
    this.reset = !!o.reset;
    this.el = h('div', 'death');
    const row = h('div', 'row');
    const add = (label, fn, dis = false) => { const b = h('button', 'btn', label); if (dis) b.disabled = true; b.addEventListener('click', fn); row.appendChild(b); };
    if (this.reset) {
      this.el.innerHTML = `<div class="big">DATORIE RECUPERATĂ</div><div class="small">${esc(RESET_LINES[Math.floor(Math.random() * RESET_LINES.length)])}</div><div class="small dim">Bank-Cor does not reschedule. Everything starts again from the beginning.</div>`;
      add('Începe din nou', () => G.game.restartFromScratch());
      add('Main menu', () => G.game.toTitle());
    } else {
      const night = G.night?.deathLine?.();         // the drunkards, the voters, the dogs, Turbo (systems/night.js)
      const line = this.cause === 'saorma'
        ? 'Gheri\'s shawarma. Twenty-four hours to show itself, twenty-four to finish the job, exactly as the guarantee said.'
        : night || DEATH_LINES[Math.floor(Math.random() * DEATH_LINES.length)];
      const phone = !!G.inventory?.has('phone');
      this.phone = phone;
      // (signal: in Borcanu de Jos, or anywhere once the Antena Mare works — systems/phone.js)
      const sig = phone && hasSignal();
      this.el.innerHTML = `<div class="big">LA PĂMÂNT</div><div class="small">${esc(line)}</div><div class="small dim">${!phone ? 'Your telephone is not in your pocket. Nobody is coming.' : sig ? 'The telephone in your pocket still works, if you can still dial. Salvarea is 33-33-33.' : 'The telephone in your pocket has no signal out here. Nobody is coming.'}</div>`;
      add('Telephone [P]', () => openPhone(), !phone);
      add('Load last save', () => G.game.continueGame(), !hasSave);
      add('Main menu', () => G.game.toTitle());
    }
    this.el.appendChild(row);
  }
  onKey(e) {
    if (!this.reset && this.phone && (e.code === 'KeyP' || e.code === 'Enter' || e.code === 'KeyE')) { openPhone(); return true; }
    if (e.code === 'Enter' || e.code === 'KeyE') { if (this.reset) G.game.restartFromScratch(); else G.game.continueGame(); return true; }
    return true;
  }
}

// ---------------------------------------------------------------- wait / sleep
export class WaitScreen {
  constructor(opts = {}) {
    this.name = 'wait';
    this.bench = !!opts.bench;
    this.bed = !!opts.bed;
    this.hours = 1;
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel wait-panel');
    p.innerHTML = `<h2>${this.bed ? 'SLEEP' : this.bench ? 'SIT ON THE BENCH' : 'WAIT'}</h2><h3>${esc(G.clock.text())}</h3><div class="hours">1 hour</div>`;
    const inp = h('input');
    Object.assign(inp, { type: 'range', min: 1, max: 24, step: 1, value: 1 });
    inp.addEventListener('input', () => { this.hours = parseInt(inp.value, 10); this.update(); });
    p.appendChild(inp);
    const row = h('div', 'row');
    row.style.cssText = 'display:flex;gap:10px;justify-content:center;margin-top:14px';
    const go = h('button', 'btn', this.bed ? 'Sleep' : this.bench ? 'Sit and wait' : 'Wait');
    go.addEventListener('click', () => this.go());
    row.appendChild(go);
    if (this.bench) {
      const sleep = h('button', 'btn', 'Sleep here (badly)');
      sleep.addEventListener('click', () => { this.sleepBench = true; this.go(); });
      row.appendChild(sleep);
    }
    const cancel = h('button', 'btn', 'Cancel');
    cancel.addEventListener('click', () => G.ui.close(this));
    row.appendChild(cancel);
    p.appendChild(row);
    p.appendChild(h('div', 'hint', '← → choose hours · Enter confirm'));
    this.el.appendChild(p);
    this.hEl = p.querySelector('.hours');
    this.inp = inp;
  }
  update() {
    const t = (G.clock.hours + this.hours) % 24;
    const hh = Math.floor(t), mm = Math.floor((t - hh) * 60);
    this.hEl.textContent = `${this.hours} hour${this.hours > 1 ? 's' : ''} → ${String(hh).padStart(2, '0')}:${String(mm).padStart(2, '0')}`;
  }
  go() {
    if (G.enemies.some((e) => !e.dead && e.cell === G.cells.current && e.aggro && e.pos.distanceTo(G.player.pos) < 30)) {
      G.ui.notify('You cannot rest with enemies nearby. They are rude like that.', 'bad');
      return;
    }
    G.ui.close(this, { relock: false });
    G.game.passTime(this.hours, { sleep: this.bed || this.sleepBench, bench: this.bench && this.sleepBench });
  }
  onKey(e) {
    if (e.code === 'ArrowRight' || e.code === 'KeyD') { this.hours = Math.min(24, this.hours + 1); this.inp.value = this.hours; this.update(); return true; }
    if (e.code === 'ArrowLeft' || e.code === 'KeyA') { this.hours = Math.max(1, this.hours - 1); this.inp.value = this.hours; this.update(); return true; }
    if (e.code === 'Enter' || e.code === 'KeyE') { this.go(); return true; }
    if (e.code === 'Escape' || e.code === 'KeyT') { G.ui.close(this); return true; }
    return true;
  }
}

// ---------------------------------------------------------------- the stirring of the Great Boiling
export class StirScreen {
  // o: { title, msg, rounds } (your own batch of zacuscă is one round: systems/cooking.js)
  constructor(onDone, o = {}) {
    this.name = 'stir';
    this.closeOnEsc = false;
    this.onDone = onDone;
    this.rounds = o.rounds ?? 3;
    this.el = h('div', 'screen');
    this.el.style.pointerEvents = 'auto';
    const p = h('div', 'panel stir');
    p.innerHTML = `<h3>${esc(o.title || 'THE GREAT BOILING')}</h3><div class="msg">${esc(o.msg || 'Stir. Clockwise. Steady. Keep the spoon in the green.')}</div>
      <div class="track"><div class="zone"></div><div class="needle"></div></div>
      <div class="pips">${Array(this.rounds).fill('◇').join(' ')}</div><div class="hint">Hold <span class="keycap">SPACE</span> or the mouse button to stir harder. Let go to ease off.</div>`;
    this.el.appendChild(p);
    this.zoneEl = p.querySelector('.zone'); this.needleEl = p.querySelector('.needle'); this.pipsEl = p.querySelector('.pips'); this.msgEl = p.querySelector('.msg');
    this.x = 0.5; this.v = 0; this.zone = 0.5; this.zw = 0.24;
    this.progress = 0; this.round = 0; this.burn = 0; this.hold = false; this.done = false; this.t = 0;
    this.el.addEventListener('mousedown', () => { this.hold = true; });
    this.el.addEventListener('mouseup', () => { this.hold = false; });
    this.events = ['A pepper surfaces. It looks at you.', 'Doamna Floarea: "Steady!"', 'Baba Maria: "Not so fast, you will tire!"', 'Nea Gică: "The government would stir it wrong."', 'Something bubbles that should not bubble.', 'The onions are singing.'];
  }
  onKey(e) { if (e.code === 'Space' || e.code === 'KeyE') { this.hold = true; return true; } return true; }
  onKeyUp(e) { if (e.code === 'Space' || e.code === 'KeyE') this.hold = false; }
  update(dt) {
    if (this.done) return;
    this.t += dt;
    // the zone drifts; the bubbling pushes the spoon around
    const diff = 1 + this.round * 0.45;
    this.zone = 0.5 + Math.sin(this.t * (0.35 + this.round * 0.12)) * 0.22 + Math.sin(this.t * 1.3) * 0.05 * diff;
    this.v += (this.hold ? 1.15 : -0.95) * dt;
    this.v += (Math.random() - 0.5) * dt * 1.6 * diff;
    this.v *= Math.max(0, 1 - dt * 1.6);
    this.x += this.v * dt;
    if (this.x < 0) { this.x = 0; this.v = 0; }
    if (this.x > 1) { this.x = 1; this.v = 0; }
    const inZone = Math.abs(this.x - this.zone) < this.zw / 2;
    if (inZone) { this.progress += dt / 6; this.burn = Math.max(0, this.burn - dt * 0.3); }
    else { this.burn += dt; if (Math.random() < dt * 3) G.audio?.play('burn'); }
    if (Math.random() < dt * 0.6) G.audio?.play('stir');
    if (Math.random() < dt * 0.12) this.msgEl.textContent = this.events[Math.floor(Math.random() * this.events.length)];
    if (this.burn > 3.2) {
      this.burn = 0; this.progress = Math.max(0, this.progress - 0.5);
      this.msgEl.textContent = 'It is starting to burn! Doamna Floarea glares. You have been forgiven. Once.';
      G.player.shake = 0.4;
    }
    if (this.progress >= 1) {
      this.progress = 0; this.round++;
      G.audio?.play('skillup');
      G.skills.use('zacusca', 4);
      this.msgEl.textContent = this.round >= this.rounds ? 'It is done.' : ['Good. The eggplant has surrendered.', 'Good. The peppers have joined the cause.', 'It is done.'][Math.min(2, this.round - 1)];
      if (this.round >= this.rounds) { this.done = true; setTimeout(() => { G.ui.close(this, { relock: true }); this.onDone(); }, 900); }
    }
    this.zoneEl.style.left = ((this.zone - this.zw / 2) * 100).toFixed(1) + '%';
    this.zoneEl.style.width = (this.zw * 100).toFixed(1) + '%';
    this.needleEl.style.left = (this.x * 100).toFixed(1) + '%';
    this.needleEl.style.background = inZone ? 'var(--gold)' : '#c9493a';
    this.pipsEl.textContent = Array.from({ length: this.rounds }, (_, i) => (i < this.round ? '◆' : i === this.round ? (this.progress > 0.5 ? '◈' : '◇') : '◇')).join(' ');
  }
}

// ---------------------------------------------------------------- wiring into the UI object
export function installScreens(ui) {
  ui.openInventory = (tab = 'items') => { if (!ui.isOpen('inventory')) ui.open(new InventoryScreen(tab)); };
  ui.openContainer = (container) => ui.open(new TradeScreen({ mode: 'container', container }));
  ui.openShop = (id) => {
    const def = SHOPS[id];
    if (!def) { console.warn('no shop', id); return; }
    ui.open(new TradeScreen({ mode: 'shop', shop: new Shop(def) }));
  };
  ui.openBook = (bookId, itemId = null, worldItem = null) => ui.open(new BookScreen(bookId, itemId, worldItem));
  ui.openPause = () => { if (!ui.isOpen('pause')) ui.open(new PauseScreen()); };
  ui.openPhone = () => openPhone();
  ui.openWait = (opts = {}) => {
    if (G.mode !== 'play') return;
    ui.open(new WaitScreen(opts));
  };
}
