// The brick phone on the screen: a green display, a keypad, the green key and the red one.
// It has no address book and remembers nothing: type the number (the number keys, the numpad,
// or click the keys on the phone), then the green key or Enter.
// The conversation itself is a dialogue (systems/dialogue.js) with whoever answers.
import { G } from '../game.js';
import { h, esc } from './ui.js';
import { events } from '../engine/events.js';
import { LINES, lineByNum, callerFor, hasPhone, signalBars } from '../systems/phone.js';

const KEYS = [['1', ''], ['2', 'abc'], ['3', 'def'], ['4', 'ghi'], ['5', 'jkl'], ['6', 'mno'], ['7', 'pqrs'], ['8', 'tuv'], ['9', 'wxyz'], ['*', '+'], ['0', '⎵'], ['#', '⇧']];
// the tones of the keys (two frequencies each, as on any telephone)
const DTMF = { 1: [697, 1209], 2: [697, 1336], 3: [697, 1477], 4: [770, 1209], 5: [770, 1336], 6: [770, 1477], 7: [852, 1209], 8: [852, 1336], 9: [852, 1477], '*': [941, 1209], 0: [941, 1336], '#': [941, 1477] };
const pad2 = (n) => String(n).padStart(2, '0');
const fmtDur = (s) => `${pad2(Math.floor(s / 60))}:${pad2(Math.floor(s % 60))}`;
// the number as people write it down: 22-22-22, 555-2222
function pretty(d) {
  if (d.length === 6) return `${d.slice(0, 2)}-${d.slice(2, 4)}-${d.slice(4)}`;
  if (d.length === 7) return `${d.slice(0, 3)}-${d.slice(3)}`;
  if (d.length === 10) return `${d.slice(0, 4)}-${d.slice(4, 7)}-${d.slice(7)}`;     // the county: 0234-555-100
  return d;
}

// how many bars, here (systems/phone.js): Borcanu de Jos always; the rest, if the Antena Mare works
const signal = () => signalBars();

function tone(f, d, vol, t = 0) { G.audio?.tone?.(f, d, { type: 'sine', vol, a: 0.004, t }); }
function dtmf(k) { const f = DTMF[k]; if (!f || !G.audio?.ready) return; tone(f[0], 0.12, 0.045); tone(f[1], 0.12, 0.04); }

const IDLE = ['home', 'ended', 'unknown', 'info', 'nosvc'];

export class PhoneScreen {
  constructor() {
    this.name = 'phone';
    this.closeOnEsc = false;
    this.digits = '';
    this.state = 'home';
    this.t = 0;
    this.line = null;
    this.el = h('div', 'screen phone-screen');
    const wrap = h('div', 'phone-wrap');
    const ph = h('div', 'phone');
    ph.innerHTML = `<div class="ear"></div><div class="brand">ZACUSCAFON</div><div class="lcd"></div>
      <div class="soft-row"><div class="pk soft" data-k="softL"></div><div class="pk call" data-k="call" title="Call (Enter)">✆</div><div class="pk end" data-k="end" title="Hang up / clear (Esc)">✆</div><div class="pk soft" data-k="softR"></div></div>
      <div class="keypad">${KEYS.map(([k, l]) => `<div class="pk num" data-k="${k}"><b>${k}</b><i>${l}</i></div>`).join('')}</div>
      <div class="mic"></div>`;
    wrap.appendChild(ph);
    const hint = h('div', 'phone-hint', '<span class="keycap">0–9</span> or click the keys · <span class="keycap">Enter</span> call · <span class="keycap">⌫</span> delete · <span class="keycap">Esc</span> / <span class="keycap">P</span> put away');
    wrap.appendChild(hint);
    this.el.appendChild(wrap);
    this.lcd = ph.querySelector('.lcd');
    this.softL = ph.querySelector('[data-k="softL"]');
    this.softR = ph.querySelector('[data-k="softR"]');
    ph.addEventListener('mousedown', (e) => {
      const b = e.target.closest('[data-k]');
      if (!b) return;
      e.preventDefault();
      b.classList.add('down'); setTimeout(() => b.classList.remove('down'), 120);
      this.press(b.dataset.k);
    });
    requestAnimationFrame(() => wrap.classList.add('up'));
    this.render();
  }

  onOpen() { G.audio?.play('uiOpen'); }
  onClose() { if (this.state === 'calling') this.state = 'home'; G.audio?.play('uiClose'); }

  // ---------------------------------------------------------------- input
  onKey(e) {
    const c = e.code;
    let k = null;
    if (/^Digit\d$/.test(c) && !e.shiftKey) k = c.slice(-1);
    else if (/^Numpad\d$/.test(c)) k = c.slice(-1);
    else if (c === 'NumpadMultiply' || (c === 'Digit8' && e.shiftKey)) k = '*';
    else if (c === 'Digit3' && e.shiftKey) k = '#';
    else if (c === 'Enter' || c === 'NumpadEnter') k = 'call';
    else if (c === 'Backspace' || c === 'Delete' || c === 'NumpadDecimal') k = 'clear';
    else if (c === 'Escape') k = 'end';
    else if (c === 'KeyP') k = 'away';
    if (k) this.press(k);
    return true;
  }

  press(k) {
    const st = this.state;
    if (/^[0-9*#]$/.test(k)) {
      dtmf(k);
      if (st === 'calling' || st === 'incall') return;
      if (st !== 'dial') { this.state = 'dial'; this.digits = ''; }
      if (this.digits.length < 12) this.digits += k;
      this.render();
      return;
    }
    G.audio?.play('uiClick');
    switch (k) {
      case 'away': this.putAway(); return;
      case 'call': case 'softL':
        if (st === 'dial' && this.digits) this.dial(this.digits);
        return;
      case 'softR':
        if (st === 'dial') { this.press('clear'); return; }
        if (st === 'home') { this.putAway(); return; }
        if (st === 'calling') { this.cancel(); return; }
        if (IDLE.includes(st)) { this.toHome(); }
        return;
      case 'clear':
        if (st === 'dial') { this.digits = this.digits.slice(0, -1); if (!this.digits) this.state = 'home'; this.render(); return; }
        if (IDLE.includes(st)) this.toHome();
        return;
      case 'end':
        if (st === 'calling') { this.cancel(); return; }
        if (st === 'dial' || (IDLE.includes(st) && st !== 'home')) { this.toHome(); return; }
        this.putAway();
        return;
    }
  }

  toHome() { this.state = 'home'; this.digits = ''; this.render(); }
  putAway() { if (this.state === 'incall') return; G.ui.close(this); }

  // ---------------------------------------------------------------- calls
  dial(num) {
    const d = String(num).replace(/\D/g, '');
    if (!d) return;
    if (!hasPhone()) { G.ui.close(this); return; }
    this.digits = d;
    // no signal, no call: three falling notes and the display says so
    if (!signal()) {
      this.state = 'nosvc';
      this.endT = 0;
      this.line = null;
      [880, 660, 440].forEach((f, i) => tone(f, 0.22, 0.05, i * 0.25));
      this.render();
      events.emit('phone:nosvc', { num: d });
      return;
    }
    this.line = lineByNum(d);
    this.state = 'calling';
    this.callT = 0;
    this.rang = 0;
    this.render();
    events.emit('phone:dial', { num: d, contact: this.line?.id || null });
  }
  cancel() {
    this.line = null;
    this.toHome();
  }
  connect() {
    const c = this.line;
    this.state = 'incall';
    this.callStart = G.time;
    this.render();
    G.audio?.tone?.(1400, 0.05, { type: 'square', vol: 0.02 });
    G.stats.phoneCalls = (G.stats.phoneCalls || 0) + 1;
    events.emit('phone:call', { contact: c.id });
    G.dialogue.start(callerFor(c));
    if (!G.dialogue.npc) this.hangUp();
  }
  hangUp() {
    if (this.state !== 'incall' && this.state !== 'calling') return;
    this.dur = this.state === 'incall' ? G.time - (this.callStart || G.time) : 0;
    this.state = 'ended';
    this.endT = 0;
    for (let i = 0; i < 3; i++) tone(425, 0.16, 0.05, i * 0.32);
    this.render();
  }

  update(dt) {
    this.t += dt;
    if (this.state === 'calling') {
      this.callT += dt;
      // the ring: 425 Hz, a second on (twice for Taxi Caxi at night: he was asleep)
      const rings = this.line?.id === 'taxi' && (G.clock?.hours >= 23 || G.clock?.hours < 6) ? 2 : 1;
      if (this.callT > 0.5 + this.rang * 2.6 && this.rang < rings && this.line) { this.rang++; tone(425, 1.0, 0.06); }
      if (!this.line && this.callT > 1.1) {
        // the three rising notes, and the lady from the exchange
        [950, 1400, 1800].forEach((f, i) => tone(f, 0.3, 0.05, i * 0.33));
        this.state = this.digits === '112' ? 'info' : 'unknown';
        this.endT = 0;
        this.render();
      } else if (this.line && this.callT > 0.5 + rings * 2.6 - 1.0) this.connect();
    } else if (this.state === 'ended' || this.state === 'unknown' || this.state === 'info' || this.state === 'nosvc') {
      this.endT = (this.endT || 0) + dt;
      const keep = this.state === 'info' ? 9 : this.state === 'unknown' || this.state === 'nosvc' ? 4 : 1.8;
      if (this.endT > keep) this.toHome();
    }
    // the clock, the call's timer and the bars (walk out of the village and watch them go)
    const sec = Math.floor(this.t);
    if (sec !== this._sec) { this._sec = sec; if (this.state === 'home' || this.state === 'incall' || this.state === 'dial') this.render(); }
  }

  // ---------------------------------------------------------------- the display
  render() {
    const bars = signal();
    const sig = [1, 2, 3, 4, 5].map((i) => `<i class="${i <= bars ? 'on' : ''}" style="height:${3 + i * 2}px"></i>`).join('');
    const time = G.clock ? `${pad2(Math.floor(G.clock.hours))}:${pad2(Math.floor((G.clock.hours % 1) * 60))}` : '';
    const top = `<div class="lcd-top"><span class="sig">${sig}</span><span class="tm">${time}</span><span class="bat"><i></i><i></i><i></i><i></i></span></div>`;
    const num = (cls) => `<div class="${cls}${this.digits.length > 8 ? ' small' : ''}">${esc(pretty(this.digits))}</div>`;
    let body = '', L = '', R = '';
    const st = this.state;
    if (st === 'home') {
      body = bars ? `<div class="op">ZACUSCAFON</div><div class="sub">${esc(G.clock?.weekday || '')}</div>` : `<div class="op nosvc">NO SERVICE</div><div class="sub">${esc(G.clock?.weekday || '')}</div>`;
      R = 'Exit';
    } else if (st === 'dial') {
      body = num('num');
      L = 'Call'; R = 'Delete';
    } else if (st === 'calling') {
      body = `<div class="sub">Calling<span class="dots"><b>.</b><b>.</b><b>.</b></span></div>${num('name')}`;
      R = 'Cancel';
    } else if (st === 'incall') {
      body = `${num('name')}<div class="timer">${fmtDur(G.time - (this.callStart || G.time))}</div>`;
    } else if (st === 'ended') {
      body = `<div class="sub">Call ended</div>${num('name')}<div class="timer">${fmtDur(this.dur || 0)}</div>`;
    } else if (st === 'unknown') {
      body = '<div class="msg">The number you have dialled<br>does not exist.<br>Please check the number.</div>';
    } else if (st === 'nosvc') {
      body = '<div class="msg">No service.<br>Call failed.</div>';
    } else if (st === 'info') {
      body = '<div class="msg small">Emergencies, in the county:<br>Poliția 22-22-22<br>Salvarea 33-33-33<br>Pompierii 44-44-44<br>Jandarmeria 55-55-55</div>';
    }
    this.lcd.innerHTML = `${top}<div class="lcd-body">${body}</div><div class="lcd-soft"><span>${L}</span><span>${R}</span></div>`;
    this.softL.title = L; this.softR.title = R;
  }
}

// P, the inventory, or lying on the ground: the telephone comes out of the pocket.
export function openPhone() {
  if (!hasPhone()) { G.ui?.notify('You do not have a telephone on you. (It was in your pocket. It is not in your pocket.)'); return null; }
  if (G.ui.isOpen('phone')) return null;
  const free = G.mode === 'play' || G.mode === 'dead' || (G.mode === 'ui' && G.ui.top()?.name === 'inventory');
  if (!free) return null;
  if (G.ui.top()?.name === 'inventory') G.ui.close(G.ui.top(), { relock: false });
  return G.ui.open(new PhoneScreen());
}

// a call is over when its conversation is
events.on('dialogue:end', (e) => {
  if (!String(e?.npc || '').startsWith('phone:')) return;
  G.ui?.stack?.find((x) => x.name === 'phone')?.hangUp();
});

G.phone = { open: openPhone, lines: LINES };
