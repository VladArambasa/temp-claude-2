// HUD and screen management. Old-PC-RPG style: dark translucent panels,
// beige serif text, small borders, nothing glows unless it is a neon sign.
import { G, formatLei, formatNum } from '../game.js';
import { LOCATIONS } from '../world/layout.js';
import { saormaHud } from '../systems/saorma.js';

export function h(tag, cls, text) {
  const e = document.createElement(tag);
  if (cls) e.className = cls;
  if (text !== undefined && text !== null) e.innerHTML = text;
  return e;
}
export const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export const TIPS = [
  'Zacuscă stored in a cool, dark place lasts longer. So do grandmothers.',
  'If a villager tells you the road is good, he has never seen a road.',
  'You can carry an unlimited number of empty jars. Not all at once, though.',
  'The Order of the Sacred Borcan has guarded the Original Recipe for four hundred years. Mostly from humidity.',
  'Never tell a Moldavian how to stir.',
  'Lei Vechi have lost value every year since the year they had value.',
  'Crouching makes you harder to see. Grandmothers see you anyway.',
  'Bandits in Peștera Cepei prefer jars with metal lids. Plastic lids are for amateurs.',
  'Costel can fix anything with wire. Including things that were not broken.',
  'Doors in this region open inwards, outwards and, on Sundays, sideways.',
  'If you hear barking, there is a dog. If you hear no barking, there is a dog behind the fence, planning.',
  'Peppers must be roasted. On this all schools agree. On everything else, there is war.',
  'Beans.',
  'The bus comes twice a day. Theoretically.',
  'Tunelul Borcanu was emptied on Monday. It collapsed behind your bus. They will empty it again. They always do.',
  'Resting in a bed restores health. Resting on a bench restores gossip.',
  'Press F5 to quicksave. Your grandmother has been saving jars since 1974.',
  'Some say there is a cellar below the cellar. Others say nothing and change the subject.',
  'Borcanu de Sus is visible from everywhere and reachable by exactly one bus. The Rodac Trac leaves the Autogara at every even hour.',
  'On the Rodac Trac, press [T] to doze until the next stop. Nea Ilie will wake you. Loudly.',
  'Bank-Cor lends for at most seven days. On the eighth, Relu and Feri lend you their full attention.',
  'If you cannot pay a fine, Agent-șef Bulă has a room for you. It is made of fence wire.',
  'Doamna Lăcrămioara tests anyone who walks into her classroom. Read up on the road to Borcanu de Sus.',
  'Eating zacuscă restores health. Eating enough of it restores memories.',
  'Wolves are afraid of fire, loud noises and the Lambskin Căciulă.',
  'The tavern refrigerator is older than the tavern. Nobody asks how.',
  'A jar that is empty is still a jar. Do not throw it away. Never throw it away.',
  'Țuică is measured in degrees. Your tolerance is measured in regrets.',
  'Taking things that belong to others is called stealing. Taking things that belong to the Primărie is called a career.',
  'Hold [Shift] to run. Hold your tongue near the Bean Heresy.',
  'Every fence in the valley is disputed by at least one neighbour. Some by three.',
  'The factory produced eighteen million jars of zacuscă in 1987. All of them were for export. None of them arrived.',
  'Dr. Ceapă has peeled the same onion for nine years. He says he is "nearly at the centre".',
  'If you get lost, follow the church tower. If you get more lost, follow the smell of mici.',
  'Ionel\'s horse is called Fulger. Fulger means "lightning". Fulger is not fast.',
  'The geese go down to the river after six and walk home at dusk, in a line, the gander first. Do not stand in the line.',
  'Most geese only look at you. One flock in seven sends somebody. You walk as fast as a goose runs; you sprint faster.',
  'Ghereta lui Gheri, on the square: shawarma with mici and zacuscă. A day of strength. Most customers come back.',
  'The clans fight in the square on Wednesdays and Fridays, ten to one. The rest of the week they are in their towers, sharpening things.',
  'Cip-Cip will finish both houses next week. He has said so every week since 1998.',
  'Some days Mărsia takes the one o\'clock Rodac Trac down. Around two, Cip-Cip starts looking up the road.',
  'The Bean Zacuscari and the Mushroom Zacuscari have been fighting in the square since the morning. Which morning, nobody remembers.',
  'Neither tower is taller than Bloc A1. The Primărie said so, and for once both towers obeyed.',
  'Saturday, ten o\'clock, the square: the Liga Anti-Roșie. Eggplant, pepper, onion, oil, salt. Five. Not six.',
  'Taxi Caxi waits by the church: one Dacia, two drivers, a day each. It goes anywhere with a name, except to the bandits.',
  'In Taxi Caxi, press [T] to doze until you are there. From eleven at night, the meter counts double.',
  'Sunday, nine to twelve: the whole valley is at the Liturgy. Borcanu de Sus comes down on the eight o\'clock bus.',
  'Crouch with [C] or [Ctrl]. Press it again to stand up, if there is room above you.',
  'Press [P] for the telephone. Poliția 22-22-22, Salvarea 33-33-33, Pompierii 44-44-44, Jandarmii 55-55-55, Taxi Caxi 555-2222.',
  'Telephone Taxi Caxi on 555-2222 and he comes to the nearest road for you. He waits a few minutes. Not more. He has a parish to drive.',
  'Down on the ground? If the telephone has signal, it still works. Salvarea, 33-33-33: they carry you over the rubble on the stretcher to the hospital in Cucuieții din Deal — and back. In Borcanu you leave lying down and come back lying down.',
  'Two ways out of Borcanu: win the Great Boiling and then the election — or be so useful to the Mayor that he sends you to the Prefect in Cucuieții din Deal.',
  'Your own zacuscă flies: [Q] throws the jar in your hand, [Z] picks another kind. Beans knock back, mushrooms keep working, hot ones burn, garlic keeps the dead off.',
  'By the Statute of 1931 the Great Boiling is judged by the elders of seven guilds. The Factions page of the journal shows how their people feel about you.',
  'The Prefecture of Urlați county, in Cucuieții din Deal: 0234-555-100. It strikes the dead off the roll, and annuls elections — with proof.',
  'Hot Dog Șapca, at the door of the Șapca: twelve hours of half as much again, and no food poisoning. Tinel swears on the goose.',
  'On Thursday nights, at midnight, somebody goes down under Dr. Ceapă\'s rug. Somebody with candles.',
  'Petrol comes to Benzinăria lui Petrișor once a week: Saturday, «in the pipes», at ten. The queue starts at six. At three it closes.',
  'In a queue, a place left is a place lost. Press [T] to wait where you stand.',
  'Lozul cel Mare, at Petrișor\'s: ten thousand a card, a million once in five hundred. Scratch it from your bag.',
  'The bicycles by the fences can be ridden: [W] [S] [A] [D], [Shift] to pedal hard, [E] to get off. Whose they are, the whole village knows.',
  'The telephone has signal in Borcanu de Jos and nowhere else: the bars go as the houses end. The Antena Mare on its hill, north-east of the village, used to cover the whole valley.',
  'The street lamps of Borcanu de Jos have been dark since the inauguration in 2009. The Mayor has the key of the box; Costel knows the rest.',
  'Agent-șef Bulă will not touch Relu and Feri. They are family. The county police, on 22-22-22, have no such family.',
  'A fire in Nea Tache\'s barrel can be put out by the firemen, 44-44-44. What Bulă does not see, Bulă does not file.',
  'Out after ten at night? Three nights in ten, something comes. Indoors, you are safe until dawn.',
  'The drunkards of the night do not feel a fist. A weapon, yes — a ballistic jar of the Strategic Reserve best of all (Tanti Leni has two).',
  'The voters of the PLM rise from the graveyard and cannot be killed. A jar of garlic zacuscă in the bag keeps them off. Gheri sells it, and Baba Veta.',
  'Rabid dogs laugh at fists. Mărsia, in Borcanu de Sus, makes lead ducts for them, and Ersatz K.u.K. bayonets for everything else.',
  'Manele at night, coming closer, very fast: get off the road. Turbo has his sunglasses on.',
  'Moș Iancu\'s crow, Aurica, steals for whoever feeds her. Press [G] to send her: once an hour, she has her dignity.',
];

export class UI {
  constructor(root) {
    this.root = root;
    this.stack = [];
    this.promptKey = '';
    this.notes = [];
    this.bannerQueue = [];
    this.bannerBusy = false;
    this.subQueue = [];
    this.subTimer = 0;
    this.locTimer = 0;
    this.suppressPause = 0;
    this.buildHud();
    this.fadeEl = document.getElementById('fade');
  }

  // ------------------------------------------------------------ HUD
  buildHud() {
    const hud = h('div', 'hud hidden');
    this.hud = hud;
    hud.innerHTML = `
      <div class="compass"><div class="strip"></div><div class="center"></div></div>
      <div class="quest-track hidden"><span class="qn"></span><span class="qo"></span></div>
      <div class="location-name"></div>
      <div class="clock-hud"></div>
      <div class="autosave">Se salvează…</div>
      <div class="notifications"></div>
      <div class="quest-banner"><div class="kind"></div><div class="title"></div><div class="rule"></div><div class="reward"></div></div>
      <div class="enemy-bar"><div class="name"></div><div class="bar"><div class="fill"></div></div></div>
      <div class="crosshair"></div>
      <div class="sneak hidden">[ ASCUNS ]</div>
      <div class="prompt hidden"><span class="key">E</span><span class="verb"></span><div class="sub"></div><div class="owner"></div></div>
      <div class="subtitles"><div class="line"></div></div>
      <div class="power-hud"></div>
      <div class="bars">
        <div class="bar hp"><span class="lbl">SĂNĂTATE</span><div class="fill"></div></div>
        <div class="bar sp" style="margin-top:20px"><span class="lbl">VLAGĂ</span><div class="fill"></div></div>
      </div>
      <div class="weapon-hud"></div>
      <div class="lei-hud"></div>
      <div class="vignette"></div><div class="drunk-vignette"></div><div class="low-hp"></div>
      <div class="click-resume hidden interactive">Click to continue</div>`;
    this.root.appendChild(hud);
    const q = (s) => hud.querySelector(s);
    this.el = {
      compass: q('.compass .strip'), loc: q('.location-name'), clock: q('.clock-hud'), autosave: q('.autosave'),
      notes: q('.notifications'), banner: q('.quest-banner'), bKind: q('.quest-banner .kind'), bTitle: q('.quest-banner .title'), bReward: q('.quest-banner .reward'),
      enemy: q('.enemy-bar'), enemyName: q('.enemy-bar .name'), enemyFill: q('.enemy-bar .fill'),
      cross: q('.crosshair'), sneak: q('.sneak'), prompt: q('.prompt'), pVerb: q('.prompt .verb'), pSub: q('.prompt .sub'), pOwner: q('.prompt .owner'), pKey: q('.prompt .key'),
      sub: q('.subtitles .line'), power: q('.power-hud'), hp: q('.bar.hp .fill'), sp: q('.bar.sp .fill'), spBar: q('.bar.sp'), weapon: q('.weapon-hud'), lei: q('.lei-hud'),
      vig: q('.vignette'), drunk: q('.drunk-vignette'), lowhp: q('.low-hp'), resume: q('.click-resume'),
      track: q('.quest-track'), trackName: q('.quest-track .qn'), trackObj: q('.quest-track .qo'),
    };
    this.el.resume.addEventListener('click', () => { G.input.requestLock(); this.el.resume.classList.add('hidden'); });
    // compass marks
    this.compassMarks = [];
    const dirs = [['N', 0], ['NE', 45], ['E', 90], ['SE', 135], ['S', 180], ['SV', 225], ['V', 270], ['NV', 315]];
    for (const [label, deg] of dirs) {
      const m = h('div', 'mark' + (label.length > 1 ? ' minor' : ''), label);
      this.el.compass.appendChild(m);
      this.compassMarks.push({ el: m, bearing: deg * Math.PI / 180, kind: 'dir' });
    }
    this.questMark = h('div', 'mark quest hidden', '◆');
    this.el.compass.appendChild(this.questMark);
    this.locMarks = [];
    for (const L of LOCATIONS) {
      if (L.far) continue;
      const m = h('div', 'mark loc hidden', '▾');
      this.el.compass.appendChild(m);
      this.locMarks.push({ el: m, L });
    }
  }

  showHud(on) { this.hud.classList.toggle('hidden', !on); }
  // a cutscene: no compass, bars or crosshair, but the place and what people say stay on screen
  cinematic(on) { this.hud.classList.toggle('hidden', false); this.hud.classList.toggle('cine', !!on); }

  setPrompt(p) {
    const key = p ? `${p.verb}|${p.sub}|${p.steal}|${p.owner}|${p.locked}` : '';
    if (key === this.promptKey) return;
    this.promptKey = key;
    const e = this.el;
    if (!p) { e.prompt.classList.add('hidden'); e.cross.classList.remove('active'); return; }
    e.prompt.classList.remove('hidden');
    e.cross.classList.add('active');
    e.pVerb.textContent = p.verb;
    e.pVerb.className = 'verb' + (p.steal ? ' steal' : '');
    e.pSub.textContent = p.sub || '';
    e.pSub.style.display = p.sub ? '' : 'none';
    e.pOwner.textContent = p.owner || p.locked || '';
    e.pOwner.style.display = (p.owner || p.locked) ? '' : 'none';
  }

  notify(html, kind = '') {
    const n = h('div', 'note ' + kind, html);
    this.el.notes.appendChild(n);
    const entry = { el: n, t: 5.5 };
    this.notes.push(entry);
    while (this.notes.length > 6) { const o = this.notes.shift(); o.el.remove(); }
    console.log('[note]', n.textContent);
  }

  // Bombastic RPG quest notification
  questBanner(kind, title, rewardLines = []) {
    this.bannerQueue.push({ kind, title, rewardLines });
    if (!this.bannerBusy) this._nextBanner();
  }
  _nextBanner() {
    const b = this.bannerQueue.shift();
    if (!b) { this.bannerBusy = false; return; }
    this.bannerBusy = true;
    const e = this.el;
    e.bKind.textContent = b.kind;
    e.bTitle.textContent = b.title;
    e.bReward.innerHTML = b.rewardLines.length ? b.rewardLines.map((r) => `<div>${r}</div>`).join('') : '';
    e.banner.classList.add('show');
    G.audio?.play(b.kind.includes('COMPLETED') ? 'questDone' : b.kind.includes('DISCOVERED') ? 'discover' : b.kind.includes('ACHIEVEMENT') ? 'achievement' : 'questStart');
    const dur = 3200 + b.rewardLines.length * 700;
    setTimeout(() => { e.banner.classList.remove('show'); setTimeout(() => this._nextBanner(), 650); }, dur);
  }

  // o.tr: a translation shown in smaller type underneath (song lyrics)
  subtitle(who, text, dur = 0, o = {}) {
    if (!G.settings.subtitles && who) return;
    const d = dur || Math.min(7, 2 + text.length * 0.055);
    this.subQueue = [{ who, text, d, tr: o.tr }];
    this._showSub();
  }
  _showSub() {
    const s = this.subQueue.shift();
    if (!s) return;
    const e = this.el.sub;
    e.innerHTML = (s.who ? `<span class="who">${esc(s.who)}</span>` : '') + esc(s.text) + (s.tr ? `<span class="tr">${esc(s.tr)}</span>` : '');
    e.classList.add('show');
    this.subTimer = s.d;
  }

  setLocation(name) {
    this.el.loc.textContent = name;
    this.el.loc.classList.add('show');
    this.el.track?.classList.add('yield');      // the place name and the followed quest share the line under the compass
    this.locTimer = 4;
  }

  showAutosave() {
    this.el.autosave.classList.add('show');
    clearTimeout(this._asT);
    this._asT = setTimeout(() => this.el.autosave.classList.remove('show'), 1600);
  }

  damageFlash(a) {
    const v = this.el.vig;
    v.style.transition = 'none';
    v.style.opacity = String(Math.min(1, 0.35 + a));
    requestAnimationFrame(() => { v.style.transition = 'opacity 0.6s'; v.style.opacity = '0'; });
  }

  setEnemy(name, frac) {
    if (!name) { this.el.enemy.classList.remove('show'); return; }
    this.el.enemy.classList.add('show');
    this.el.enemyName.textContent = name;
    this.el.enemyFill.style.width = Math.max(0, frac * 100) + '%';
    clearTimeout(this._enT);
    this._enT = setTimeout(() => this.el.enemy.classList.remove('show'), 4000);
  }

  showClickResume(on) { this.el.resume.classList.toggle('hidden', !on); }

  updateHud(dt) {
    const P = G.player, e = this.el;
    if (!P) return;
    e.hp.style.width = (P.health / P.maxHealth * 100).toFixed(1) + '%';
    e.sp.style.width = (P.stamina / P.maxStamina * 100).toFixed(1) + '%';
    e.lowhp.style.opacity = P.health < 30 ? String(0.4 + 0.3 * Math.sin(G.time * 4)) : '0';
    e.drunk.style.opacity = String(Math.min(1, P.drunk * 0.9));
    e.sneak.classList.toggle('hidden', !P.crouching);
    if (this._leiShown !== G.money) { this._leiShown = G.money; e.lei.innerHTML = `<b>${formatNum(G.money)}</b> LEI VECHI`; }
    const w = G.inventory?.weapon();
    const wName = w ? w.name : 'Fists';
    if (this._wShown !== wName) { this._wShown = wName; e.weapon.textContent = wName; }
    // power
    const pw = (G.powers?.hudText?.() || '') + saormaHud();
    if (pw !== this._pwShown) { this._pwShown = pw; e.power.innerHTML = pw || ''; }
    // clock
    if (G.clock) {
      const t = G.clock.text();
      if (t !== this._clockShown) { this._clockShown = t; e.clock.textContent = t; }
    }
    // notifications fade
    for (const n of this.notes) {
      n.t -= dt;
      if (n.t < 0.6 && !n.out) { n.out = true; n.el.classList.add('out'); }
    }
    while (this.notes.length && this.notes[0].t <= 0) { this.notes.shift().el.remove(); }
    // subtitles
    if (this.subTimer > 0) { this.subTimer -= dt; if (this.subTimer <= 0) { e.sub.classList.remove('show'); this._showSub(); } }
    if (this.locTimer > 0) { this.locTimer -= dt; if (this.locTimer <= 0) { e.loc.classList.remove('show'); e.track?.classList.remove('yield'); } }
    this.updateCompass();
    // the quest you are following (chosen in the journal), and what it wants next
    this._trackT = (this._trackT || 0) - dt;
    if (this._trackT <= 0) {
      this._trackT = 0.5;
      const Q = G.quests;
      const id = Q && (Q.isActive(Q.tracked) ? Q.tracked : Q.mostRecentActive());
      let name = '', obj = '';
      if (id) {
        name = Q.def(id)?.title || '';
        const o = Q.objectives(id).find((x) => !x.done);
        obj = o ? o.text : '';
      }
      const key = name + '|' + obj;
      if (key !== this._trackShown) {
        this._trackShown = key;
        e.track.classList.toggle('hidden', !name);
        e.trackName.textContent = name ? '◆ ' + name : '';
        e.trackObj.textContent = obj;
      }
    }
  }

  updateCompass() {
    const P = G.player;
    const W = this.el.compass.parentElement.clientWidth || 400;
    const half = W / 2;
    const fov = Math.PI * 0.62; // visible span either side
    const place = (el, bearing) => {
      // bearing: radians clockwise from north. player yaw: 0 = north, positive = turning left (ccw)
      let d = bearing - (-P.yaw);
      while (d > Math.PI) d -= Math.PI * 2;
      while (d < -Math.PI) d += Math.PI * 2;
      if (Math.abs(d) > fov) { el.style.display = 'none'; return; }
      el.style.display = '';
      el.style.transform = `translateX(${(d / fov) * half}px) translateX(-50%)`;
    };
    for (const m of this.compassMarks) place(m.el, m.bearing);
    const exterior = G.cells.current?.exterior;
    for (const m of this.locMarks) {
      const show = exterior && G.discovered[m.L.id] && Math.hypot(m.L.x - P.pos.x, m.L.z - P.pos.z) < 220 && Math.hypot(m.L.x - P.pos.x, m.L.z - P.pos.z) > 20;
      if (!show) { m.el.classList.add('hidden'); continue; }
      m.el.classList.remove('hidden');
      place(m.el, Math.atan2(m.L.x - P.pos.x, -(m.L.z - P.pos.z)));
    }
    // (a target inside a building says which: the suspicious pepper in the factory's hall)
    const tgt = G.quests?.compassTarget?.();
    if (tgt && (tgt.cell ? tgt.cell === G.cells.current?.id : exterior)) {
      this.questMark.classList.remove('hidden');
      place(this.questMark, Math.atan2(tgt.x - P.pos.x, -(tgt.z - P.pos.z)));
    } else this.questMark.classList.add('hidden');
  }

  // ------------------------------------------------------------ fades & loading
  fadeOut(t = 0.3) {
    return new Promise((r) => {
      this.fadeEl.style.transition = `opacity ${t}s linear`;
      this.fadeEl.classList.add('on');
      setTimeout(r, t * 1000 + 20);
    });
  }
  fadeIn(t = 0.4) {
    return new Promise((r) => {
      this.fadeEl.style.transition = `opacity ${t}s linear`;
      this.fadeEl.classList.remove('on');
      setTimeout(r, t * 1000 + 20);
    });
  }
  showLoading(name) {
    if (!this.loadingEl) {
      this.loadingEl = h('div', 'loading-screen', '<div class="jar"></div><div class="loc"></div><div class="tip"></div>');
      document.getElementById('app').appendChild(this.loadingEl);
    }
    this.loadingEl.querySelector('.loc').textContent = name || '';
    this.loadingEl.querySelector('.tip').textContent = TIPS[Math.floor(Math.random() * TIPS.length)];
    this.loadingEl.classList.remove('hidden');
    this.fadeEl.style.transition = 'none';
    this.fadeEl.classList.remove('on');
  }
  hideLoading() {
    if (this.loadingEl) this.loadingEl.classList.add('hidden');
    this.fadeEl.style.transition = 'none';
    this.fadeEl.classList.add('on');
  }

  // ------------------------------------------------------------ screens
  top() { return this.stack[this.stack.length - 1] || null; }
  isOpen(name) { return this.stack.some((s) => s.name === name); }

  open(screen) {
    if (!screen.el.parentElement) this.root.appendChild(screen.el);
    screen.el.classList.add('interactive');
    this.stack.push(screen);
    if (G.mode === 'play') G.mode = 'ui';
    this.setPrompt(null);
    this.suppressPause++;
    G.input.exitLock();
    setTimeout(() => { this.suppressPause = Math.max(0, this.suppressPause - 1); }, 300);
    screen.onOpen?.();
    return screen;
  }

  close(screen = this.top(), { relock = true } = {}) {
    if (!screen) return;
    const i = this.stack.indexOf(screen);
    if (i >= 0) this.stack.splice(i, 1);
    screen.el.remove();
    screen.onClose?.();
    if (!this.stack.length && (G.mode === 'ui')) {
      G.mode = 'play';
      G.input.clearAll();
      if (relock) this.relock();
    }
  }

  closeAll() { while (this.stack.length) this.close(this.top(), { relock: false }); }

  relock() {
    G.input.requestLock();
    setTimeout(() => { if (G.mode === 'play' && !G.input.locked && !G.input.dragLook) this.showClickResume(true); }, 350);
  }

  // Called synchronously from keydown (so pointer lock requests count as user gestures).
  onKeyUp(e) { this.top()?.onKeyUp?.(e); }

  onKeyDown(e) {
    // Esc that just released the pointer lock already opened the pause menu
    if (e.code === 'Escape' && performance.now() - (G.input.lastUnlock || 0) < 400) return true;
    const top = this.top();
    if (top) {
      if (top.onKey && top.onKey(e)) return true;
      if (e.code === 'Escape' && top.closeOnEsc !== false) { this.close(top); return true; }
      return true; // screens swallow keys
    }
    if (G.mode !== 'play') return false;
    switch (e.code) {
      case 'Tab': case 'KeyI': this.openInventory('items'); return true;
      case 'KeyJ': this.openInventory('journal'); return true;
      case 'KeyM': this.openInventory('map'); return true;
      case 'KeyK': this.openInventory('skills'); return true;
      case 'KeyP': G.phone?.open(); return true;
      case 'KeyG': if (G.crow?.owned) { G.crow.send(); return true; } return false;
      case 'Escape': this.openPause?.(); return true;
      case 'KeyT': if (G.player?.mount) { G.player.mount.doze?.(); return true; } this.openWait?.(); return true;
      case 'F5': G.game?.quickSave(); return true;
      case 'F9': G.game?.quickLoad(); return true;
    }
    return false;
  }

  // filled in by screens.js / other modules
  openInventory() {}
  openContainer() {}
  openBook() {}
  openShop() {}
  openPause() {}
  openWait() {}
}
