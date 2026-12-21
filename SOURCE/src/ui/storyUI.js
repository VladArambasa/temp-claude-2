// The screens of the story: the Factions page of the journal, the jury of the Great Boiling
// voting one by one, the count of the election, and the two ways out of Borcanu.
import { G, formatNum } from '../game.js';
import { h, esc } from './ui.js';
import { FACTIONS, tierOf, facRep, corruption, corruptionWord, side, liga, electionTally } from '../systems/factions.js';

// ---------------------------------------------------------------- the Factions page
export function renderFactions(body) {
  const g = h('div', 'skills-grid factions');
  g.style.gridColumn = '1 / -1';
  for (const f of FACTIONS) {
    const v = facRep(f.id), t = tierOf(v);
    const pct = (v + 100) / 2;
    const el = h('div', 'skill faction ' + t.cls);
    el.innerHTML = `<div class="nm"><span>${esc(f.name)}</span><b>${esc(t.name)}</b></div>
      <div class="ro">${esc(f.ro)} · ${f.voters} votes · ${esc(f.jurorName)} sits on the jury</div>
      <div class="facbar"><div class="mid"></div><div class="fill" style="left:${Math.min(50, pct)}%;width:${Math.abs(pct - 50)}%"></div></div>
      <div class="d">${esc(f.who)}</div>`;
    g.appendChild(el);
  }
  // the Liga, the side, the corruption
  const L = liga();
  g.appendChild(h('div', 'skill faction ' + (L === 'won' ? 'allied' : L === 'lost' ? 'hostile' : 'neutral'), `<div class="nm"><span>The Liga Anti-Roșie</span><b>${L === 'won' ? 'WON' : L === 'lost' ? 'LOST FOR GOOD' : 'Undecided'}</b></div><div class="ro">Liga Anti-Roșie · 40 votes · all of them, or none</div><div class="d">Domnul Vânătoru and his marchers, every Saturday in the square. Their allegiance is not earned a little at a time: it is won, or it is lost, once.</div>`));
  const S = side();
  g.appendChild(h('div', 'skill faction ' + (S === 'pnm' ? 'friendly' : S === 'plm' ? 'hostile' : S === 'bon' ? 'allied' : 'neutral'), `<div class="nm"><span>Your side</span><b>${S === 'pnm' ? 'PNM' : S === 'plm' ? 'MĂDĂLINA IUGA' : S === 'bon' ? 'THE RECEIPT' : 'None yet'}</b></div><div class="d">${S === 'pnm' ? (G.flags.todorDead ? 'You lead the Partidul Național Muncitoresc, since the rally. The Captain\'s agenda is yours.' : 'A member of the Partidul Național Muncitoresc, card number 0004.') : S === 'plm' ? 'You kissed the red ring of Mădălina Iuga. The Pătlăgeni open their doors to you; the tomatoes step out of your way.' : S === 'bon' ? 'You signed Moș Ilarion\'s receipt: nobody\'s man. The PNM will not have you and the ring will not fit; the receipt, paid in full, opens the hatch marked NU under the cellar of the inn.' : 'Join the PNM, swear to the old woman on the plateau, or sign the hermit\'s receipt: any one closes the other roads.'}</div>`));
  const c = corruption();
  g.appendChild(h('div', 'skill faction ' + (c >= 70 ? 'hostile' : c >= 15 ? 'wary' : 'neutral'), `<div class="nm"><span>Corruption</span><b>${c} / 100</b></div><div class="facbar corr"><div class="fill" style="left:0;width:${Math.min(100, c)}%"></div></div><div class="d">${esc(corruptionWord(c))}. At a hundred, and with the election won for the PLM, the Mayor sends his most trusted man to the Prefect in Cucuieții din Deal.</div>`));
  // Baba Maria's forecast, once she has made one
  if (G.flags.pollDay) {
    const T = electionTally();
    g.appendChild(h('div', 'skill faction', `<div class="nm"><span>Baba Maria's forecast</span><b>${T.won ? 'YOU WIN' : 'YOU LOSE'}</b></div><div class="d">«If they voted today: you ${formatNum(T.you)}, the Mayor ${formatNum(T.plm)}. I asked everybody. Twice.» ${T.won ? '' : 'The biggest holes: ' + T.rows.filter((r) => r.plm > r.you).sort((a, b) => (b.plm - b.you) - (a.plm - a.you)).slice(0, 2).map((r) => r.name).join(', ') + '.'}</div>`));
  }
  body.appendChild(g);
}

// ---------------------------------------------------------------- the jury of the Great Boiling
// votes: [{name, vote: 'you'|'rodica'|'abstain', why}]; o.need: the votes that win (more than half
// the jury); onDone('you' | 'rodica' | 'none' — Article 7: no majority, boil again)
export class JudgingScreen {
  constructor(votes, jars, onDone, o = {}) {
    this.name = 'judging';
    this.closeOnEsc = false;
    this.votes = votes; this.onDone = onDone;
    this.need = o.need ?? Math.floor(votes.length / 2) + 1;
    this.final = !!o.final;          // a Boiling already repeated once: Article 7, paragraph 2 decides
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel judging');
    p.innerHTML = `<h2>THE JURY OF THE GREAT BOILING</h2><h3>${G.flags.statut1931 ? 'BY THE STATUTE OF 1931 · THE ELDERS OF THE GUILDS' : 'BY THE STATUTE OF 1947'}</h3>
      <div class="jars">${jars.map((j) => `<div class="jar"><b>${esc(j.who)}</b><span>${esc(j.name)}</span></div>`).join('')}</div>
      <div class="votes"></div><div class="tally"></div>`;
    this.list = p.querySelector('.votes'); this.tallyEl = p.querySelector('.tally');
    this.btn = h('button', 'btn', 'Continue');
    this.btn.style.visibility = 'hidden';
    this.btn.addEventListener('click', () => this.finish());
    p.appendChild(this.btn);
    this.el.appendChild(p);
    this.i = 0; this.t = 0.6; this.you = 0; this.rod = 0;
  }
  update(dt) {
    if (this.i >= this.votes.length) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 1.25;
    const v = this.votes[this.i++];
    if (v.vote === 'you') this.you++; else if (v.vote === 'rodica') this.rod++;
    G.audio?.play(v.vote === 'you' ? 'skillup' : 'uiClick');
    const cls = v.vote === 'you' ? 'yes' : v.vote === 'rodica' ? 'no' : 'abst';
    this.list.appendChild(h('div', 'vote ' + cls, `<span class="who">${esc(v.name)}</span><span class="for">${v.vote === 'you' ? 'YOUR JAR' : v.vote === 'rodica' ? 'DOAMNA RODICA' : 'ABSTAINS'}</span><span class="why">${esc(v.why || '')}</span>`));
    this.tallyEl.textContent = `${this.you} — ${this.rod}`;
    if (this.i >= this.votes.length) {
      this.decide();
      const para2 = this.para2;
      this.tallyEl.innerHTML = `${this.you} — ${this.rod}<div class="verdict ${this.result === 'you' ? 'win' : 'lose'}">${para2 ? 'ARTICLE 7, PARAGRAPH 2: NO SECOND REPEAT. ' : ''}${this.result === 'you' ? 'THE GOLDEN CAULDRON IS YOURS.' : this.result === 'rodica' ? (para2 ? (this.rod > this.you ? 'THE ELDERS WHO CHOSE, CHOSE THE PĂTLĂGENI.' : 'EVEN: THE CAULDRON STAYS WITH THE PĂTLĂGENI.') : 'THE PĂTLĂGENI, AGAIN.') : 'NO MAJORITY. ARTICLE 7: BOIL AGAIN TOMORROW.'}</div>`;
      G.audio?.play(this.result === 'you' ? 'cheer' : 'groan');
      this.btn.style.visibility = 'visible';
    }
  }
  // the verdict: a majority wins; without one, Article 7 repeats the Boiling — once (on the repeat,
  // the elders who chose decide, and an even count leaves the Cauldron where it is)
  decide() {
    this.result = this.you >= this.need ? 'you' : this.rod >= this.need ? 'rodica' : 'none';
    this.para2 = false;
    if (this.result === 'none' && this.final) { this.para2 = true; this.result = this.you > this.rod ? 'you' : 'rodica'; }
  }
  onKey(e) { if ((e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') && this.i >= this.votes.length) { this.finish(); return true; } return true; }
  finish() {
    if (this.done) return;
    // (closed before every vote was read out: the votes count all the same)
    if (this.i < this.votes.length) {
      for (; this.i < this.votes.length; this.i++) { const v = this.votes[this.i]; if (v.vote === 'you') this.you++; else if (v.vote === 'rodica') this.rod++; }
      this.decide();
    }
    this.done = true;
    G.ui.close(this, { relock: true });
    this.onDone?.(this.result || 'none', this.you, this.rod);
  }
}

// ---------------------------------------------------------------- the count
export class ElectionScreen {
  constructor(tally, onDone, o = {}) {
    this.name = 'election';
    this.closeOnEsc = false;
    this.onDone = onDone;
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel election');
    const you = o.candidate || 'You (PNM)';
    p.innerHTML = `<h2>${esc(o.title || 'ALEGERI LOCALE — COMUNA BORCANU')}</h2><h3>SECȚIA DE VOTARE NR. 1 · THE COUNT</h3>
      <div class="rows"><div class="row head"><span>WHO</span><span>OF</span><span>${esc(you)}</span><span>PĂTLĂGEANU (PLM)</span><span></span></div></div>
      <div class="total"></div>`;
    this.rowsEl = p.querySelector('.rows'); this.totalEl = p.querySelector('.total');
    this.btn = h('button', 'btn', 'Continue');
    this.btn.style.visibility = 'hidden';
    this.btn.addEventListener('click', () => this.finish());
    p.appendChild(this.btn);
    this.el.appendChild(p);
    this.tally = tally; this.i = 0; this.t = 0.5; this.y = 0; this.pl = 0;
  }
  update(dt) {
    if (this.i >= this.tally.rows.length) return;
    this.t -= dt;
    if (this.t > 0) return;
    this.t = 0.9;
    const r = this.tally.rows[this.i++];
    this.y += r.you; this.pl += r.plm;
    G.audio?.play('uiClick');
    this.rowsEl.appendChild(h('div', 'row', `<span>${esc(r.name)}</span><span>${formatNum(r.total)}</span><span class="y">${formatNum(r.you)}</span><span class="p">${formatNum(r.plm)}</span><span class="n">${esc(r.note || '')}</span>`));
    this.totalEl.innerHTML = `<b>${formatNum(this.y)}</b> — <b>${formatNum(this.pl)}</b>`;
    if (this.i >= this.tally.rows.length) {
      this.totalEl.innerHTML += this.tally.won ? '<div class="verdict win">ELECTED.</div>' : '<div class="verdict lose">PĂTLĂGEANU, AGAIN.</div>';
      G.audio?.play(this.tally.won ? 'cheer' : 'groan');
      this.btn.style.visibility = 'visible';
    }
  }
  onKey(e) { if ((e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') && this.i >= this.tally.rows.length) { this.finish(); return true; } return true; }
  finish() { if (this.done) return; this.done = true; G.ui.close(this, { relock: true }); this.onDone?.(this.tally.won); }
}

// ---------------------------------------------------------------- the two ways out
export class EndingScreen {
  constructor(o, onDone) {
    this.name = 'ending';
    this.closeOnEsc = false;
    this.el = h('div', 'screen dim');
    // the title stays at the top and the buttons at the bottom; only the story between them scrolls
    // (and the notices and banners of the HUD step back while it is open)
    const p = h('div', 'panel credits-panel ending ending-panel');
    // (1.1.0) after the story, the valley afterwards: every chair of the road, the jar gang, Sandu
    const after = (o.after || []).map((sec) => `<div class="role">${esc(sec.head)}</div>${sec.items.map((t) => `<p class="after"><i>${esc(t)}</i></p>`).join('')}`).join('');
    p.innerHTML = `<div class="ending-head"><h2>${esc(o.title)}</h2>${o.sub ? `<h3>${esc(o.sub)}</h3>` : ''}</div><div class="ending-body">${o.paras.map((t) => `<p><i>${esc(t)}</i></p>`).join('')}${after}
      <div class="role">DESIGN, CODE, VILLAGE, JARS</div><div>Made with love for Romanian villages, grandmothers and the open-world RPGs of the 2000s</div>
      <div class="role">ENGINE</div><div>three.js (MIT licence) · everything else written for this game</div>
      <div class="role">ART</div><div>Every house, tree, jar, tomato and grandmother is built from code, procedurally. No borrowed assets.</div>
      <div class="role">MUSIC & SOUND</div><div>Synthesised live in your browser, manele included. No recordings were harmed.</div>
      <div class="role">IN MEMORIAM</div><div>Căpitan (r.) Claudiu V. Todor, who found the boot · the road, which was going to be repaired</div>
      <p style="margin-top:18px"><i>Any resemblance to actual grandmothers, mayors or tomatoes is purely unavoidable.</i></p></div>`;
    const row = h('div', 'row');
    for (const [label, fn] of o.buttons || [['Continue playing', null]]) {
      const b = h('button', 'btn', esc(label));
      b.addEventListener('click', () => { G.ui.close(this, { relock: true }); fn?.(); onDone?.(); });
      row.appendChild(b);
    }
    p.appendChild(row);
    this.el.appendChild(p);
    document.body.classList.add('ending-open');
  }
  onClose() { document.body.classList.remove('ending-open'); }
}

// ---------------------------------------------------------------- an evening of the roads (1.1.0)
// A night something happens in the valley — a pomană, a clacă, the reopening of the cămin — told in
// a few paragraphs, with a Continue at the bottom (systems/roads.js: scene)
export class EventScreen {
  constructor(o, onDone) {
    this.name = 'event';
    this.closeOnEsc = false;
    this.onDone = onDone;
    this.el = h('div', 'screen dim');
    const p = h('div', 'panel credits-panel ending ending-panel event-panel');
    p.innerHTML = `<div class="ending-head"><h2>${esc(o.title)}</h2>${o.sub ? `<h3>${esc(o.sub)}</h3>` : ''}</div><div class="ending-body">${o.paras.map((t) => `<p><i>${esc(t)}</i></p>`).join('')}${o.lines?.length ? `<div class="role">${esc(o.linesHead || 'AT THE TABLE')}</div>${o.lines.map((t) => `<div>${esc(t)}</div>`).join('')}` : ''}</div>`;
    const row = h('div', 'row');
    const b = h('button', 'btn', esc(o.button || 'Continue'));
    b.addEventListener('click', () => this.finish());
    row.appendChild(b);
    p.appendChild(row);
    this.el.appendChild(p);
    document.body.classList.add('ending-open');
  }
  onKey(e) { if (e.code === 'Enter' || e.code === 'KeyE' || e.code === 'Space') { this.finish(); return true; } return true; }
  finish() { if (this.done) return; this.done = true; G.ui.close(this, { relock: true }); this.onDone?.(); }
  onClose() { document.body.classList.remove('ending-open'); }
}

// ---------------------------------------------------------------- the jar in your hand (HUD)
let ammoEl = null;
export function ammoHud(info) {
  if (!ammoEl) {
    ammoEl = h('div', 'ammo-hud');
    (document.querySelector('.hud') || document.getElementById('ui-root'))?.appendChild(ammoEl);
  }
  if (!info) { ammoEl.classList.remove('show'); return; }
  ammoEl.classList.add('show');
  ammoEl.innerHTML = `<span class="jar"></span><span class="nm">${esc(info.name)}</span> <b>×${info.n}</b><span class="hint"><span class="keycap">Q</span> throw · <span class="keycap">Z</span> change${info.kinds > 1 ? ` (${info.kinds})` : ''}</span>`;
}
