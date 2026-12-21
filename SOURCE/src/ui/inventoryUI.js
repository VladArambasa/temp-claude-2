// The big menu: items by category (BORCANE has its own tab), skills,
// powers, the quest journal, the map and achievements.
import { G, formatLei, formatNum } from '../game.js';
import { h, esc } from './ui.js';
import { CATS, ITEMS } from '../data/items.js';
import { SKILLS } from '../systems/skills.js';
import { dropItem } from '../systems/interaction.js';
import { LOCATIONS, WORLD, boundaryDist, roadAt } from '../world/layout.js';
import { renderFactions } from './storyUI.js';

// who a weapon's bonus is against (weapon.vs, the kinds of systems/night.js)
const VS_NAMES = { drunk: 'drunkards', rabid: 'rabid dogs', zombie: 'the risen voters' };

const EXTRA_TABS = [
  { id: 'skills', label: 'SKILLS' },
  { id: 'powers', label: 'POWERS' },
  { id: 'journal', label: 'JOURNAL' },
  { id: 'factions', label: 'FACTIONS' },
  { id: 'map', label: 'MAP' },
  { id: 'feats', label: 'ACHIEVEMENTS' },
];

export class InventoryScreen {
  constructor(tab = 'all') {
    this.name = 'inventory';
    this.tab = tab === 'items' ? 'all' : tab;
    this.sel = 0;
    this.el = h('div', 'screen dim');
    this.panel = h('div', 'panel inv');
    this.el.appendChild(this.panel);
    this.tabsEl = h('div', 'tabs');
    this.body = h('div', 'inv-body');
    this.foot = h('div', 'inv-foot');
    this.panel.append(this.tabsEl, this.body, this.foot);
    for (const t of [...CATS, ...EXTRA_TABS]) {
      const b = h('div', 'tab', t.label);
      b.dataset.id = t.id;
      b.addEventListener('click', () => { this.tab = t.id; this.sel = 0; this.render(); G.audio?.play('uiClick'); });
      this.tabsEl.appendChild(b);
    }
    this.render();
  }

  get tabOrder() { return [...CATS.map((c) => c.id), ...EXTRA_TABS.map((t) => t.id)]; }

  onOpen() { G.audio?.play('uiOpen'); }
  onClose() { G.preview?.hide(); G.audio?.play('uiClose'); }

  onKey(e) {
    const c = e.code;
    if (c === 'Tab' || c === 'KeyI' || c === 'Escape' || (c === 'KeyJ' && this.tab === 'journal') || (c === 'KeyM' && this.tab === 'map') || (c === 'KeyK' && this.tab === 'skills')) { G.ui.close(this); return true; }
    if (c === 'KeyJ') { this.tab = 'journal'; this.render(); return true; }
    if (c === 'KeyM') { this.tab = 'map'; this.render(); return true; }
    if (c === 'KeyK') { this.tab = 'skills'; this.render(); return true; }
    const order = this.tabOrder;
    if (c === 'ArrowRight' || c === 'KeyD') { this.tab = order[(order.indexOf(this.tab) + 1) % order.length]; this.sel = 0; this.render(); G.audio?.play('uiClick'); return true; }
    if (c === 'ArrowLeft' || c === 'KeyA') { this.tab = order[(order.indexOf(this.tab) + order.length - 1) % order.length]; this.sel = 0; this.render(); G.audio?.play('uiClick'); return true; }
    if (this.list) {
      if (c === 'ArrowDown' || c === 'KeyS') { this.sel = Math.min(this.list.length - 1, this.sel + 1); this.render(); return true; }
      if (c === 'ArrowUp' || c === 'KeyW') { this.sel = Math.max(0, this.sel - 1); this.render(); return true; }
      if (c === 'KeyE' || c === 'Enter') { this.useSel(); return true; }
      if (c === 'KeyR') { this.dropSel(); return true; }
    }
    if (this.tab === 'journal' && this.questList?.length) {
      if (c === 'ArrowDown' || c === 'KeyS') { this.qsel = Math.min(this.questList.length - 1, (this.qsel || 0) + 1); this.qscroll = true; this.render(); return true; }
      if (c === 'ArrowUp' || c === 'KeyW') { this.qsel = Math.max(0, (this.qsel || 0) - 1); this.qscroll = true; this.render(); return true; }
      if (c === 'KeyE' || c === 'Enter') { const id = this.questList[this.qsel || 0]; if (id) { G.quests.track(id); G.audio?.play('uiClick'); this.render(); } return true; }
    }
    if (this.tab === 'powers' && this.powerList) {
      if (c === 'ArrowDown' || c === 'KeyS') { this.sel = Math.min(this.powerList.length - 1, this.sel + 1); this.render(); return true; }
      if (c === 'ArrowUp' || c === 'KeyW') { this.sel = Math.max(0, this.sel - 1); this.render(); return true; }
      if (c === 'KeyE' || c === 'Enter') { const p = this.powerList[this.sel]; if (p) { G.powers.equip(p.id); this.render(); } return true; }
    }
    return false;
  }

  useSel() {
    const row = this.list?.[this.sel];
    if (!row) return;
    const consumed = G.inventory.use(row.id);
    if (consumed || ITEMS[row.id]?.weapon || ITEMS[row.id]?.armour) G.audio?.play('uiClick');
    this.render();
  }
  dropSel() {
    const row = this.list?.[this.sel];
    if (!row) return;
    const n = 1;
    if (G.cells.transitioning) return;
    dropItem(row.id, n);
    this.sel = Math.max(0, Math.min(this.sel, (this.list.length || 1) - 2));
    this.render();
  }

  render() {
    for (const t of this.tabsEl.children) t.classList.toggle('sel', t.dataset.id === this.tab);
    this.body.innerHTML = '';
    this.list = null; this.powerList = null;
    G.preview?.hide();
    const inv = G.inventory;
    if (CATS.some((c) => c.id === this.tab)) this.renderItems();
    else if (this.tab === 'skills') this.renderSkills();
    else if (this.tab === 'powers') this.renderPowers();
    else if (this.tab === 'journal') this.renderJournal();
    else if (this.tab === 'factions') renderFactions(this.body);
    else if (this.tab === 'map') this.renderMap();
    else if (this.tab === 'feats') this.renderFeats();
    const w = inv.weight(), cap = inv.capacity();
    this.foot.innerHTML = `<span>WEIGHT <b class="${w > cap ? 'over' : ''}">${w.toFixed(1)}</b> / ${cap} kg${w > cap ? ' <span class="over">— OVERENCUMBERED</span>' : ''}</span>
      <span>ARMOUR <b>${inv.armorRating()}</b></span>
      <span>BORCANE <b>${inv.jarCount()}</b></span>
      <span><b>${formatNum(G.money)}</b> LEI VECHI</span>
      <span class="hint"><span class="keycap">E</span> use · <span class="keycap">R</span> drop · <span class="keycap">←→</span> tabs · <span class="keycap">Tab</span> close</span>`;
  }

  renderItems() {
    const list = G.inventory.list(this.tab);
    this.list = list;
    if (this.sel >= list.length) this.sel = Math.max(0, list.length - 1);
    const left = h('div', 'inv-list');
    left.appendChild(h('div', 'inv-head', '<span>NAME</span><span class="num">WT</span><span class="num">VALUE</span>'));
    if (!list.length) left.appendChild(h('div', 'inv-empty', this.tab === 'borcane' ? 'No jars. A sad state of affairs.' : 'Nothing here.'));
    list.forEach((r, i) => {
      const row = h('div', 'inv-row' + (i === this.sel ? ' sel' : ''),
        `<span>${esc(r.def.name)}${r.n > 1 ? ' (' + r.n + ')' : ''}${r.eq ? '<span class="eq">EQUIPPED</span>' : ''}${r.stolen ? '<span class="stolen">stolen</span>' : ''}</span><span class="num">${r.def.w}</span><span class="num">${formatNum(r.def.v)}</span>`);
      row.addEventListener('click', () => { this.sel = i; this.render(); });
      row.addEventListener('dblclick', () => { this.sel = i; this.useSel(); });
      left.appendChild(row);
    });
    const right = h('div', 'inv-detail');
    const r = list[this.sel];
    const prev = h('div', 'inv-preview');
    right.appendChild(prev);
    const info = h('div', 'inv-info');
    right.appendChild(info);
    if (r) {
      const d = r.def;
      let stats = `<span>Weight <b>${d.w} kg</b></span><span>Value <b>${formatLei(d.v)}</b></span>`;
      if (d.weapon) stats += `<span>Damage <b>${d.weapon.dmg}</b></span><span>Reach <b>${d.weapon.reach} m</b></span>`;
      if (d.weapon?.vs) stats += Object.entries(d.weapon.vs).map(([k, v]) => `<span><b>+${Math.round(v * 100)}%</b> vs ${VS_NAMES[k] || k}</span>`).join('');
      if (d.armour) stats += `<span>Armour <b>${d.armour.ar}</b> (${d.armour.slot})</span>`;
      if (d.food && d.food.hp) stats += `<span>Restores <b>${d.food.hp}</b> health</span>`;
      const fx = d.effects ? Object.entries(d.effects).map(([k, v]) => k === 'capacity' ? `+${v} capacity` : `+${v} ${(SKILLS.find((s) => s.id === k)?.name || k)}`).join(', ') : '';
      const verb = d.weapon || d.armour ? (r.eq ? 'Unequip' : 'Equip') : d.book ? 'Read' : d.food ? (d.food.drink ? 'Drink' : 'Eat') : d.useVerb || 'Use';
      info.innerHTML = `<div class="nm">${esc(d.name)}</div><div class="ro">${esc(d.ro)}${d.quest ? ' · quest item' : ''}</div>
        <div class="stats">${stats}</div>${fx ? `<div class="fx">${fx}</div>` : ''}
        <div class="desc">${esc(d.desc)}</div>`;
      const act = h('div', 'inv-actions');
      const ub = h('button', 'btn small', `[E] ${verb}`); ub.addEventListener('click', () => this.useSel());
      const db = h('button', 'btn small', '[R] Drop'); db.addEventListener('click', () => this.dropSel());
      if (d.quest) db.disabled = true;
      act.append(ub, db);
      info.appendChild(act);
      setTimeout(() => G.preview?.show(r.id, prev), 0);
    }
    this.body.append(left, right);
    const selEl = left.querySelector('.inv-row.sel');
    if (selEl) selEl.scrollIntoView({ block: 'nearest' });
  }

  renderSkills() {
    const g = h('div', 'skills-grid');
    g.style.gridColumn = '1 / -1';
    for (const s of SKILLS) {
      const d = G.skills.data[s.id];
      const bonus = G.skills.bonus(s.id);
      const pct = Math.min(100, d.xp / G.skills.need(d.lvl) * 100);
      g.appendChild(h('div', 'skill' + (s.special ? ' special' : ''), `<div class="nm"><span>${s.name}</span><b>${d.lvl}${bonus ? ` <span style="color:var(--blue)">+${bonus}</span>` : ''}</b></div><div class="xp"><div style="width:${pct}%"></div></div><div class="d">${esc(s.desc)}</div>`));
    }
    this.body.appendChild(g);
  }

  renderPowers() {
    const P = G.powers;
    const list = P.known();
    this.powerList = list;
    const left = h('div', 'inv-list');
    left.appendChild(h('div', 'inv-head', '<span>POWER</span><span class="num"></span><span class="num">COOLDOWN</span>'));
    if (!list.length) left.appendChild(h('div', 'inv-empty', 'You know no powers yet. Powers are learned from people who should not be teaching them.'));
    list.forEach((p, i) => {
      const row = h('div', 'inv-row' + (i === this.sel ? ' sel' : ''), `<span>${esc(p.name)}${P.equipped === p.id ? '<span class="eq">READY [R]</span>' : ''}</span><span class="num"></span><span class="num">${p.cooldown}s</span>`);
      row.addEventListener('click', () => { this.sel = i; this.render(); });
      row.addEventListener('dblclick', () => { G.powers.equip(p.id); this.render(); });
      left.appendChild(row);
    });
    const right = h('div', 'inv-detail');
    const p = list[this.sel];
    if (p) {
      const info = h('div', 'inv-info', `<div class="nm">${esc(p.name)}</div><div class="ro">${esc(p.ro)}</div><div class="desc">${esc(p.desc)}</div><div class="fx">${esc(p.effect)}</div>`);
      const act = h('div', 'inv-actions');
      const b = h('button', 'btn small', P.equipped === p.id ? 'Equipped' : '[E] Equip');
      b.addEventListener('click', () => { G.powers.equip(p.id); this.render(); });
      act.appendChild(b);
      info.appendChild(act);
      right.appendChild(info);
    }
    this.body.append(left, right);
  }

  // The journal: the quest you follow (the compass, the map and the line under the compass point
  // to it) is the one with the gold edge. Click another — or pick it with ↑/↓ and press E — to follow it.
  renderJournal() {
    const j = h('div', 'journal');
    j.style.gridColumn = '1 / -1';
    const qs = G.quests.journal();
    const active = qs.filter((q) => !q.done);
    this.questList = active.map((q) => q.id);
    if (this.qsel == null || this.qsel >= active.length) this.qsel = Math.max(0, active.findIndex((q) => q.id === G.quests.tracked));
    if (!qs.length) j.appendChild(h('div', 'inv-empty', 'Your journal is empty. Talk to people. Somebody always needs something.'));
    else if (active.length > 1) j.appendChild(h('div', 'hint', 'Click a quest — or choose it with ↑ ↓ and press E — to follow it: the compass, the map and the line under the compass will point to it.'));
    for (const q of qs) {
      const tracked = !q.done && q.id === G.quests.tracked;
      const ai = active.indexOf(q);
      const el = h('div', 'quest' + (q.done ? ' done' : ' active') + (q.failed ? ' failed' : '') + (tracked ? ' tracked' : '') + (ai >= 0 && ai === this.qsel ? ' sel' : ''));
      const title = q.title.replace(/ \(tracked\)$/, '');
      el.appendChild(h('div', 'qt', (tracked ? '<span class="follow">FOLLOWING</span>' : '') + esc(title) + (q.failed ? ' — FAILED' : q.done ? ' — COMPLETED' : '')));
      if (q.desc) el.appendChild(h('div', 'qd', esc(q.desc)));
      for (const o of q.objectives) el.appendChild(h('div', 'obj' + (o.done ? ' done' : ''), esc(o.text)));
      if (!q.done) el.addEventListener('click', () => { G.quests.track(q.id); this.qsel = ai; G.audio?.play('uiClick'); this.render(); });
      j.appendChild(el);
    }
    this.body.appendChild(j);
    const selEl = j.querySelector('.quest.sel');
    if (selEl && this.qscroll) selEl.scrollIntoView({ block: 'nearest' });
    this.qscroll = false;
  }

  renderFeats() {
    const g = h('div', 'skills-grid');
    g.style.gridColumn = '1 / -1';
    for (const a of G.achievementsList()) {
      const got = !!G.achievements[a.id];
      g.appendChild(h('div', 'skill' + (got ? ' special' : ''), `<div class="nm"><span>${esc(a.name)}</span><b>${got ? '✓' : ''}</b></div><div class="d">${esc(got || !a.secret ? a.desc : '???')}</div>`));
    }
    // factions, in the old style
    const R = G.rep, sum = (...ids) => ids.reduce((a, k) => a + (R[k] || 0), 0);
    const stand = (v) => (v < 0 ? 'Disliked' : v === 0 ? 'Neutral (they know your face)' : v < 10 ? 'Liked' : v < 20 ? 'Respected' : 'Family (they feed you)');
    const chief = G.enemies?.find((e) => e.type === 'chief');
    const factions = [
      ['The Order of the Sacred Borcan', stand(sum('order', 'borcan', 'pafnutie', 'chiril'))],
      ['The Grandmothers of Borcanu de Jos', stand(sum('maria', 'veta', 'ileana', 'geta', 'lenuta') + Math.floor((G.stats.advice || 0) / 10))],
      ['The Primărie', stand(sum('primar', 'mirela'))],
      ['The Fence Council (Mitică & Tache)', G.quests.isDone('fence') ? (G.flags.fenceResolution === 'both' ? 'Grateful (both!)' : 'Divided, as is tradition') : 'Busy disputing'],
      // (1.1.0) the gang settled by the roads: in Cucuieții, laying bricks, working for the family, caught
      ['The Jar Bandits of Peștera Cepei', (() => { const f = G.flags; if (f.gangArrested) return 'A month in Cucuieții, for the record'; if (f.gangReformed) return 'Laying bricks for Cip-Cip'; if (f.gangFamily) return 'Collecting for the family'; if (f.gangCaught) return 'Caught, for a photograph (they remember)'; if (f.jarsMiracle || f.jarsOpen) return 'The jars are home'; if (f.goguBeaten) return 'Gogu sits, and talks'; return chief?.dead ? 'Leaderless' : 'Hostile'; })()],
      ['The Pepper Reformists', 'Unknown. Probably watching.'],
      ['Borcanu de Sus', 'Do not.'],
    ];
    g.appendChild(h('div', 'skill', `<div class="nm"><span>FACTIONS</span></div><div class="d">${factions.map(([n, s]) => `${esc(n)}: <b>${esc(s)}</b>`).join('<br>')}</div>`));
    const st = G.stats;
    g.appendChild(h('div', 'skill', `<div class="nm"><span>STATISTICS</span></div><div class="d">Jars collected: ${st.jarsCollected || 0}<br>Items stolen: ${st.itemsStolen || 0}<br>Crimes witnessed: ${st.crimesSeen || 0}<br>Drinks: ${st.drinks || 0}<br>Unsolicited advice received: ${st.advice || 0}<br>Doors opened: ${st.doorsOpened || 0}<br>Enemies defeated: ${st.kills || 0}<br>Days in the valley: ${G.clock ? G.clock.day : 1}</div>`));
    this.body.appendChild(g);
  }

  renderMap() {
    const wrap = h('div', 'map-wrap');
    wrap.style.gridColumn = '1 / -1';
    const c = document.createElement('canvas');
    c.className = 'map-canvas';
    // once you have been through the old tunnel, the map grows westwards to take in the plateau
    const X0 = G.discovered?.platou ? -400 : -300, X1 = 300, Z0 = -320, Z1 = 240;
    const W = 900, H = Math.round(W * (Z1 - Z0) / (X1 - X0));
    c.width = W; c.height = H;
    const ctx = c.getContext('2d');
    const sp = G.terrain.splatCanvas;
    const SH = WORLD.splatHalf, R = sp.width / (SH * 2);
    ctx.drawImage(sp, (X0 + SH) * R, (Z0 + SH) * R, (X1 - X0) * R, (Z1 - Z0) * R, 0, 0, W, H);
    // parchment wash
    ctx.fillStyle = 'rgba(214,190,140,0.32)';
    ctx.fillRect(0, 0, W, H);
    const tx = (x) => (x - X0) / (X1 - X0) * W, tz = (z) => (z - Z0) / (Z1 - Z0) * H;
    // forest and mountains
    ctx.fillStyle = 'rgba(40,70,35,0.55)';
    for (let z = -136; z > -306; z -= 5) {
      for (let x = -292; x < 292; x += 5) {
        const jx = x + ((x * 7 + z * 13) % 5) * 0.4, jz = z + ((x * 3 + z * 5) % 5) * 0.4;
        if (boundaryDist(jx, jz) > -6 || roadAt(jx, jz)) continue;
        ctx.beginPath(); ctx.arc(tx(jx), tz(jz), 3.4, 0, Math.PI * 2); ctx.fill();
      }
    }
    const mg = ctx.createRadialGradient(W / 2, H / 2, Math.min(W, H) * 0.42, W / 2, H / 2, Math.max(W, H) * 0.62);
    mg.addColorStop(0, 'rgba(90,70,50,0)'); mg.addColorStop(1, 'rgba(90,70,50,0.55)');
    ctx.fillStyle = mg; ctx.fillRect(0, 0, W, H);
    // buildings
    ctx.fillStyle = 'rgba(60,40,30,0.85)';
    for (const f of G.world?.footprints || []) {
      ctx.save(); ctx.translate(tx(f.x), tz(f.z)); ctx.rotate(-f.rot); ctx.fillRect(-f.w / 2 * W / (X1 - X0), -f.d / 2 * H / (Z1 - Z0), f.w * W / (X1 - X0), f.d * H / (Z1 - Z0)); ctx.restore();
    }
    // locations
    ctx.textAlign = 'center';
    for (const L of LOCATIONS) {
      const known = G.discovered[L.id] || L.far;
      if (!known) continue;
      if (L.secret && !G.discovered[L.id]) continue;
      const major = L.kind !== 'minor';
      ctx.font = major ? '700 17px Cinzel, serif' : 'italic 14px "EB Garamond", serif';
      ctx.fillStyle = L.far ? 'rgba(60,40,20,0.55)' : '#2a1a0a';
      ctx.strokeStyle = 'rgba(240,225,190,0.85)'; ctx.lineWidth = 3;
      const label = L.far ? L.name + ' (?)' : L.name;
      ctx.strokeText(label, tx(L.x), tz(L.z) - 8); ctx.fillText(label, tx(L.x), tz(L.z) - 8);
      ctx.beginPath(); ctx.arc(tx(L.x), tz(L.z), major ? 5 : 3, 0, Math.PI * 2); ctx.fill();
    }
    // quest target (one inside a building is drawn at its door)
    let tgt = G.quests.compassTarget();
    if (tgt?.cell) tgt = G.quests.doorTarget(tgt.cell);
    if (tgt) {
      ctx.fillStyle = '#b8862a'; ctx.strokeStyle = '#2a1a0a'; ctx.lineWidth = 2;
      ctx.beginPath(); const qx = tx(tgt.x), qz = tz(tgt.z); ctx.moveTo(qx, qz - 9); ctx.lineTo(qx + 7, qz); ctx.lineTo(qx, qz + 9); ctx.lineTo(qx - 7, qz); ctx.closePath(); ctx.fill(); ctx.stroke();
    }
    // player
    let px = G.player.pos.x, pz = G.player.pos.z;
    if (!G.cells.current.exterior && G.lastExteriorPos) { px = G.lastExteriorPos.x; pz = G.lastExteriorPos.z; }
    ctx.save(); ctx.translate(tx(px), tz(pz)); ctx.rotate(-G.player.yaw);
    ctx.fillStyle = '#c0301a'; ctx.strokeStyle = '#fff'; ctx.lineWidth = 2;
    ctx.beginPath(); ctx.moveTo(0, -11); ctx.lineTo(7, 8); ctx.lineTo(0, 4); ctx.lineTo(-7, 8); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.restore();
    // compass rose
    ctx.fillStyle = '#2a1a0a'; ctx.font = '700 20px Cinzel, serif'; ctx.fillText('N', W - 30, 34);
    ctx.beginPath(); ctx.moveTo(W - 30, 40); ctx.lineTo(W - 24, 60); ctx.lineTo(W - 36, 60); ctx.closePath(); ctx.fill();
    ctx.font = 'italic 15px "EB Garamond", serif'; ctx.textAlign = 'left';
    ctx.fillText('Harta Comunei Borcanu de Jos — scara: aproximativă', 14, H - 14);
    wrap.appendChild(c);
    const fit = () => {
      const r = this.body.getBoundingClientRect();
      const s = Math.min(r.width / W, (r.height - 6) / H);
      c.style.width = Math.floor(W * s) + 'px'; c.style.height = Math.floor(H * s) + 'px';
    };
    this.body.appendChild(wrap);
    requestAnimationFrame(fit);
  }
}
