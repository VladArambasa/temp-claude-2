// The shape of a session: title screen, new game, saving, loading, dying,
// waiting, discovering places, and quitting with dignity.
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { resyncItems } from './interaction.js';
import { placeAll } from '../entities/spawn.js';
import { LOCATIONS } from '../world/layout.js';
import { TitleScreen, DeathScreen } from '../ui/screens.js';
import { h } from '../ui/ui.js';
import { playIntro, updateBoiling } from './cutscenes.js';
import { updateSaorma } from './saorma.js';

const SAVE_VERSION = 1;

export class GameFlow {
  constructor(storage) {
    this.storage = storage.backend;
    G.storageKind = storage.kind;
    this.launcher = storage.kind === 'launcher';
    this.lastAuto = 0;
    this.discT = 0;
    this.playTime = 0;
    this.region = null;
    this.titleT = 0;
    events.on('player:died', (e) => this.onDeath(e));
    events.on('sleep', () => setTimeout(() => G.ui.openWait({ bed: true }), 60));
    events.on('cell:entered', (e) => {
      if (G.mode === 'play') this.autoSave('door');
      if (e.cell && !e.cell.exterior) G.ui.setLocation(e.cell.name);
    });
  }

  // ------------------------------------------------------------ settings
  async loadSettings() {
    try { const s = await this.storage.getSetting('settings'); if (s && typeof s === 'object') Object.assign(G.settings, s); } catch (_) { /* defaults */ }
    this.applySettings();
  }
  async saveSettings() { try { await this.storage.setSetting('settings', G.settings); } catch (_) { /* ignore */ } }
  applySettings() {
    const S = G.settings;
    G.resize?.();
    G.sky?.setShadowQuality(S.shadows);
    if (G.renderer) G.renderer.shadowMap.enabled = S.shadows !== 'off';
    const vd = { low: [0.0042, 900], medium: [0.0024, 2600], high: [0.0015, 2600] }[S.viewDistance] || [0.0024, 2600];
    this.fogBase = vd[0];
    if (G.camera) { G.camera.far = vd[1]; G.camera.updateProjectionMatrix(); }
    G.audio?.applyVolumes();
  }

  // ------------------------------------------------------------ state
  resetState() {
    // whatever was under way (a night's encounter, a call) ends first, quietly, in the old state:
    // nothing it would have paid may land in the new one
    G.services?.reset({ silent: true });
    G.cutsceneUpdater = null;
    G.flags = {}; G.stats = {}; G.rep = {}; G.money = 0; G.discovered = {}; G.achievements = {};
    G.removed = {}; G.containers = {}; G.doors = {}; G.dropped = []; G.shops = {};
    G.inventory.reset(); G.skills.reset(); G.quests.reset(); G.powers.reset();
    G.clock.hours = 9.6; G.clock.day = 1;
    G.weather.set('clear', true);
    G.bank?.reset();
    for (const e of G.enemies) e.reset?.();
    G.bus?.reset();
    G.taxi?.reset();
    G.services?.reset();
    const P = G.player;
    P.health = P.maxHealth; P.stamina = P.maxStamina; P.dead = false; P.drunk = 0; P.crouching = false; P.lookFrozen = false; P.lookTarget = null; P.frozen = false;
    G.inventory.add('onion', 1, { silent: true });
    G.inventory.add('bread', 1, { silent: true });
    G.inventory.add('phone', 1, { silent: true });
    G.money = 150000;
    this.playTime = 0;
  }

  collect() {
    const P = G.player, cell = G.cells.current;
    const tracked = G.quests.tracked && G.quests.def(G.quests.tracked);
    return {
      version: SAVE_VERSION,
      game: G.version,
      meta: {
        time: Date.now(), location: cell?.exterior ? (this.region?.name || 'Borcanu de Jos') : cell?.name, day: G.clock.day, hours: G.clock.hours,
        money: G.money, quest: tracked ? tracked.title : '', playTime: Math.round(this.playTime),
      },
      player: { cell: cell?.id || 'exterior', x: P.pos.x, y: P.pos.y, z: P.pos.z, yaw: P.yaw, pitch: P.pitch, health: P.health, stamina: P.stamina, drunk: P.drunk, crouching: P.crouching },
      flags: G.flags, stats: G.stats, rep: G.rep, money: G.money, discovered: G.discovered, achievements: G.achievements,
      removed: G.removed, containers: G.containers, doors: G.doors, dropped: G.dropped, shops: G.shops,
      inventory: G.inventory.serialize(), skills: G.skills.serialize(), quests: G.quests.serialize(), powers: G.powers.serialize(),
      clock: G.clock.serialize(), weather: G.weather.serialize(), enemies: G.enemies.map((e) => e.serialize?.()).filter(Boolean),
      bus: G.bus?.serialize(),
      taxi: G.taxi?.serialize(),
    };
  }

  async apply(d) {
    const clone = (o, def) => (o ? JSON.parse(JSON.stringify(o)) : def);
    // the night (or the call) under way ends in the game that is being left, before the loaded state
    // comes in (a running encounter must not pay the loaded game); and the camera of the death screen
    // (or of any other cutscene) lets go
    G.services?.reset({ silent: true });
    G.cutsceneUpdater = null;
    if (G.camera) G.camera.rotation.z = 0;
    G.flags = clone(d.flags, {}); G.stats = clone(d.stats, {}); G.rep = clone(d.rep, {}); G.money = d.money || 0;
    G.discovered = clone(d.discovered, {}); G.achievements = clone(d.achievements, {});
    G.removed = clone(d.removed, {}); G.containers = clone(d.containers, {}); G.doors = clone(d.doors, {}); G.dropped = clone(d.dropped, []); G.shops = clone(d.shops, {});
    G.inventory.load(d.inventory); G.skills.load(d.skills); G.quests.load(d.quests); G.powers.load(d.powers);
    G.clock.load(d.clock); G.weather.load(d.weather);
    G.bank?.afterLoad();
    const enemyState = new Map((d.enemies || []).map((e) => [e.id, e]));
    for (const e of G.enemies) e.load?.(enemyState.get(e.id));
    this.playTime = d.meta?.playTime || 0;
    resyncItems();
    placeAll(true);
    const p = d.player || {};
    const P = G.player;
    P.health = p.health ?? P.maxHealth; P.stamina = p.stamina ?? P.maxStamina; P.drunk = p.drunk || 0; P.dead = false; P.crouching = !!p.crouching;
    P.lookFrozen = false; P.lookTarget = null; P.frozen = false;
    const target = G.cells.get(p.cell) ? p.cell : 'exterior';
    G.cells.activate(target, { x: p.x ?? 6.4, y: p.y, z: p.z ?? 127.4, yaw: p.yaw ?? 0 });
    P.pitch = p.pitch || 0;
    G.services?.reset();
    G.bus?.load(d.bus);
    G.taxi?.load(d.taxi);
  }

  // ------------------------------------------------------------ save slots
  async listSaves() {
    try { const l = await this.storage.list(); return (l || []).sort((a, b) => (b.meta?.time || 0) - (a.meta?.time || 0)); } catch (_) { return []; }
  }
  async saveSlot(slot) {
    if (G.mode !== 'play' && G.mode !== 'ui') return false;
    const data = this.collect();
    const ok = await this.storage.write(slot, data);
    if (!ok) G.ui.notify('Could not save. The jar would not close.', 'bad');
    return ok;
  }
  async loadSlot(slot) {
    const d = await this.storage.read(slot);
    if (!d) { G.ui.notify('That save could not be read.', 'bad'); return false; }
    G.ui.closeAll();
    G.ui.title = null;
    G.mode = 'loading';
    await G.ui.fadeOut(0.25);
    G.ui.showLoading(d.meta?.location || '');
    await new Promise((r) => setTimeout(r, 30));
    await this.apply(d);
    await new Promise((r) => setTimeout(r, 400));
    G.ui.hideLoading();
    G.ui.showHud(true);
    G.mode = 'play';
    this.lastAuto = performance.now();
    await G.ui.fadeIn(0.4);
    G.ui.relock();
    G.ui.notify('Game loaded.');
    return true;
  }
  async continueGame() {
    const saves = await this.listSaves();
    if (!saves.length) { this.newGame(); return; }
    this.loadSlot(saves[0].slot);
  }
  async autoSave(reason = '', force = false) {
    if (G.mode !== 'play' || G.player.dead) return;
    const now = performance.now();
    if (!force && now - this.lastAuto < 60000) return;
    this.lastAuto = now;
    const ok = await this.saveSlot('auto');
    if (ok) G.ui.showAutosave();
    void reason;
  }
  async quickSave() {
    if (G.mode !== 'play') return;
    if (await this.saveSlot('quick')) G.ui.notify('Quicksaved.');
  }
  async quickLoad() {
    const d = await this.storage.read('quick');
    if (!d) { G.ui.notify('No quicksave yet. Press F5 to make one.'); return; }
    this.loadSlot('quick');
  }
  async resetSaves() {
    const l = await this.listSaves();
    for (const s of l) await this.storage.remove(s.slot);
  }

  // ------------------------------------------------------------ title & new game
  showTitle() {
    G.mode = 'title';
    G.ui.closeAll();
    G.ui.showHud(false);
    this.resetState();
    G.clock.hours = 19.35;
    G.weather.set('clear', true);
    resyncItems();
    placeAll(true);
    G.cells.activate('exterior', null);
    const t = G.world.titleTable;
    G.player.teleport(t.x - 1.6, t.y, t.z + 1.7, -0.75);
    const ts = new TitleScreen();
    G.ui.title = ts;
    G.ui.open(ts);
    G.audio?.setMusic('title');
  }

  // camera for the title screen: the table on the hill, the village below
  updateTitleCamera(dt) {
    this.titleT += dt;
    const t = G.world.titleTable;
    const cam = G.camera;
    cam.position.set(t.x - 2.5 + Math.sin(this.titleT * 0.05) * 0.25, t.y + 1.9, t.z + 2.75);
    cam.rotation.set(-0.2 + Math.sin(this.titleT * 0.07) * 0.015, -0.74 + Math.sin(this.titleT * 0.04) * 0.06, 0, 'YXZ');
    if (cam.fov !== 62) { cam.fov = 62; cam.updateProjectionMatrix(); }
  }

  async newGame() {
    G.audio?.init();
    G.ui.closeAll();
    G.ui.title = null;
    G.mode = 'cutscene';
    await G.ui.fadeOut(0.5);
    this.resetState();
    resyncItems();
    placeAll(true);
    G.cells.activate('exterior', { x: 2.3, z: 196, yaw: 0 });
    G.ui.showHud(true);
    this.lastAuto = performance.now();
    await playIntro();
    setTimeout(() => this.autoSave('start', true), 3000);
  }

  async toTitle() {
    await G.ui.fadeOut(0.4);
    G.cutsceneUpdater = null;
    this.showTitle();
    await G.ui.fadeIn(0.6);
  }

  quit() {
    const screen = h('div', 'title-screen');
    screen.style.alignItems = 'center';
    screen.style.paddingLeft = '0';
    screen.style.background = '#070504';
    screen.innerHTML = '<div class="title-logo" style="font-size:42px;text-align:center">LA REVEDERE</div><div class="title-sub" style="text-align:center;margin:18px 0">The jars will wait for you.</div><div class="hint" style="font-size:18px">You can close this window now.</div>';
    document.getElementById('app').appendChild(screen);
    G.mode = 'quit';
    if (this.launcher) fetch('/api/quit', { method: 'POST' }).catch(() => {});
    setTimeout(() => { try { window.close(); } catch (_) { /* not allowed */ } }, 800);
  }

  // ------------------------------------------------------------ dying
  onDeath(e = {}) {
    if (G.mode === 'dead') return;
    G.mode = 'dead';
    G.flags.lastDeath = e.kind || 'hit';
    G.ui.closeAll();
    G.audio?.setMusic('none');
    const P = G.player;
    let t = 0;
    G.cutsceneUpdater = {
      update(dt) {
        t += dt;
        const k = Math.min(1, t / 1.2);
        G.camera.position.y = P.pos.y + P.eye * (1 - k * 0.8) + 0.15;
        G.camera.rotation.z = k * 0.9;
      },
    };
    const byCollectors = !!G.bank?.killedPlayer();
    setTimeout(async () => {
      if (byCollectors) { G.ui.open(new DeathScreen(false, { reset: true })); return; }
      const saves = await this.listSaves();
      G.ui.open(new DeathScreen(saves.length > 0, { cause: e.kind }));
    }, 1600);
  }

  // Relu and Feri collected. Bank-Cor does not reschedule: start again from the beginning.
  async restartFromScratch() {
    G.cutsceneUpdater = null;
    if (G.camera) G.camera.rotation.z = 0;
    await this.newGame();
  }

  // ------------------------------------------------------------ waiting & sleeping
  async passTime(hours, { sleep = false, bench = false } = {}) {
    G.mode = 'cutscene';
    await G.ui.fadeOut(0.5);
    G.services?.reset();
    for (let i = 0; i < hours; i++) { G.clock.advance(1); G.weather.update(0.016, 1); }
    const P = G.player;
    if (sleep) {
      P.health = bench ? Math.min(P.maxHealth, P.health + 30) : P.maxHealth;
      P.stamina = P.maxStamina;
      P.drunk = 0;
    } else {
      P.health = Math.min(P.maxHealth, P.health + hours * 4);
    }
    placeAll(true);
    await new Promise((r) => setTimeout(r, 250));
    G.mode = 'play';
    await G.ui.fadeIn(0.6);
    G.ui.relock();
    if (bench) {
      G.ui.notify('You sleep on the bench. A grandmother covers you with a blanket at 3am and tells you off for it at 6.');
      G.achieve('bench');
    } else if (sleep) G.ui.notify(G.cells.current?.id === 'tavern' ? 'You sleep in the inn. The mattress has opinions, but you are rested.' : 'You sleep. You are rested.');
    else G.ui.notify(`You wait ${hours} hour${hours > 1 ? 's' : ''}. Nothing happens, beautifully.`);
    this.autoSave('wait', true);
  }

  // ------------------------------------------------------------ per frame
  update(dt) {
    if (G.mode === 'title') { this.updateTitleCamera(dt); return; }
    if (G.mode !== 'play') return;
    this.playTime += dt;
    const P = G.player;
    const cell = G.cells.current;
    if (cell?.exterior) G.lastExteriorPos = { x: P.pos.x, z: P.pos.z };
    // discovering places
    this.discT -= dt;
    if (this.discT <= 0 && cell?.exterior) {
      this.discT = 0.5;
      let inside = null;
      for (const L of LOCATIONS) {
        if (L.far || !L.r) continue;
        const d = Math.hypot(P.pos.x - L.x, P.pos.z - L.z);
        if (d < L.r) {
          if (!G.discovered[L.id]) {
            G.discovered[L.id] = true;
            if (L.id !== 'borcanu') G.ui.questBanner('LOCATION DISCOVERED', L.name.toUpperCase(), []);
            events.emit('discovered', { id: L.id });
          }
          if (!inside || L.r < inside.r) inside = L;
        }
      }
      if (inside !== this.region) {
        this.region = inside;
        if (inside) G.ui.setLocation(inside.name);
      }
      // looking at Borcanu de Sus from the landslide
      if (!G.achievements.sus && Math.hypot(P.pos.x + 182, P.pos.z + 236) < 10) G.achieve('sus');
    }
    // the intro: Vasile collars you
    if (G.flags.introBus && !G.flags.introDone && !G.flags.introAuto) {
      const v = G.npcById('vasile');
      if (v && v.cell === cell && Math.hypot(P.pos.x - v.pos.x, P.pos.z - v.pos.z) < 2.8) { G.flags.introAuto = true; G.dialogue.start(v); }
    }
    updateBoiling();
    updateSaorma(dt);
    // periodic autosave
    if (performance.now() - this.lastAuto > 300000) this.autoSave('timer');
    // achievements that are easier to poll
    if (P.drunk > 0.9) G.achieve('drunk');
  }
}

void THREE;
