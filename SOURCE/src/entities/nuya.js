// Nuya, Csángó troubadour of the square: his yellow tricycle, his boom box,
// his table of răcituri, and «Nicăieri în Rigmani» on repeat from 8:30 until
// the inn calls. Every third song he takes the tricycle once round the statue.
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { buildPropGroup } from '../world/propgroup.js';
import { tricycleBody, tricycleWheel, tricycleCrank, boombox, boomboxSpeaker, racituriStand, TRIKE } from '../world/props.js';
import { signTextures } from '../world/signs.js';
import { addActivator } from '../systems/interaction.js';
import { Particles } from '../engine/particles.js';
import { SongPlayer, SONG, SONG_LENGTH, BEAT, LYRICS_RO_EN } from '../audio/nuyaSong.js';
import { crowd } from './crowd.js';

export const PARK = { x: 11.75, z: 3.7, yaw: Math.PI };     // the tricycle, front to the north
export const STAND = { x: 11.35, z: 0.85, yaw: -Math.PI / 2 }; // the table, facing the square
const RING = 7.7;          // radius of his lap round the statue
const PAUSE = 32;          // seconds of applause (or silence) between songs
const LAP_EVERY = 3;
const SPEED = 2.3;
const LYRICS = SONG.events.filter((e) => e.k === 'lyric');
const VOICE = SONG.events.filter((e) => e.k === 'voice');
const NOTE_COLOURS = [[1, 0.85, 0.2], [1, 0.45, 0.65], [0.45, 0.85, 1], [1, 1, 1]];
const _v = new THREE.Vector3();

function angleTo(a, b) {
  let d = b - a;
  while (d > Math.PI) d -= Math.PI * 2;
  while (d < -Math.PI) d += Math.PI * 2;
  return d;
}

export class NuyaShow {
  constructor(W, cell) {
    this.cell = cell;
    this.song = new SongPlayer(G.audio);
    this.count = 0;
    this.started = false;
    this.seek(0);
    this.on = false;
    this.audible = false;
    this.listen = false;
    this.riding = false;
    this.lap = null;
    this.gesture = 0;
    this.noteT = 0;
    this.blockSayT = 0;
    this.yaw = PARK.yaw;
    this.pos = new THREE.Vector3(PARK.x, 0, PARK.z);
    this.pos.y = cell.col.baseGround(PARK.x, PARK.z);
    this.build(cell);
    events.on('nuya:sing', () => { if (this.canSing()) this.startPerformance(); });
  }

  // ---------------------------------------------------------------- the props
  build(cell) {
    const t = new THREE.Group();
    t.name = 'nuya-tricycle';
    t.add(buildPropGroup((W) => tricycleBody(W, { col: false })));
    const wheel = (r, x, y, z) => { const w = buildPropGroup((W) => tricycleWheel(W, r)); w.position.set(x, y, z); t.add(w); return w; };
    this.wheels = [wheel(TRIKE.rFront, ...TRIKE.front)];
    for (const s of [-1, 1]) this.wheels.push(wheel(TRIKE.rRear, s * TRIKE.rearX, TRIKE.rRear, TRIKE.rear));
    this.crank = buildPropGroup((W) => tricycleCrank(W));
    this.crank.position.set(...TRIKE.bb);
    t.add(this.crank);
    // the boom box rides on the cooler, speakers to the side
    const bb = new THREE.Group();
    bb.position.set(0, 1.15, TRIKE.rear - 0.02);
    bb.rotation.y = Math.PI / 2;
    bb.add(buildPropGroup((W) => boombox(W)));
    this.speakers = [-1, 1].map((s) => { const sp = buildPropGroup((W) => boomboxSpeaker(W)); sp.position.set(s * 0.18, 0.13, 0.082); bb.add(sp); return sp; });
    t.add(bb);
    this.boomboxObj = bb;
    this.trike = t;
    cell.group.add(t);
    this.collider = cell.col.addDynamicCircle(PARK.x, PARK.z, 0.8, this.pos.y, this.pos.y + 1.6, 'tricycle');
    // the table of răcituri
    const stand = buildPropGroup((W) => racituriStand(W));
    const sy = cell.col.baseGround(STAND.x, STAND.z);
    stand.position.set(STAND.x, sy, STAND.z);
    stand.rotation.y = STAND.yaw;
    cell.group.add(stand);
    cell.col.addCircle(STAND.x, STAND.z, 0.55, sy, sy + 0.8);
    signTextures();   // the new signs were painted after the atlas went to the GPU
    // music notes floating up from the speakers
    this.notes = new Particles(48, { texture: 'note', scale: 1 });
    cell.group.add(this.notes.points);
    this.sync(0);

    const self = this;
    this.bbAct = addActivator(cell, {
      pos: new THREE.Vector3(), radius: 0.4, range: 2.6,
      verb: () => (self.performing() ? 'Dă Mai Tare' : 'Pornește Casetofonul'),
      sub: 'Casetofonul lui Nuya',
      onUse() {
        if (!self.on) { G.ui.notify('The boom box is silent. Nuya took the batteries with him. He trusts nobody with the batteries.'); return; }
        if (self.performing()) { G.ui.notify('It is already at full volume. It has been at full volume since 1994.'); return; }
        self.startPerformance();
        G.npcById('nuya')?.say('Ah! A fan! For you, the hit!', { force: true });
      },
    });
    this.trikeAct = addActivator(cell, {
      pos: new THREE.Vector3(), radius: 0.55, range: 2.6, priority: -0.1,
      verb: 'Examinează Tricicleta', sub: 'Tricicleta galbenă a lui Nuya',
      onUse() {
        G.audio?.play('trikeBell');
        G.ui.notify('A yellow cargo tricycle. Three wheels, one bell, a cooler of răcituri, a boom box and a flag that says NUYA. You ring the bell. It is a good bell.');
        if (self.on && !self.riding) G.npcById('nuya')?.say(['Do not touch the bell.', '…Fine. Once more. It is a good bell.'], { force: true });
      },
    });
    addActivator(cell, {
      pos: new THREE.Vector3(STAND.x, sy + 0.9, STAND.z), radius: 0.5, range: 2.6,
      verb: 'Cumpără Răcituri', sub: 'Masa cu răcituri · 15,000 LEI VECHI',
      onUse() {
        if (!self.on || self.riding) { G.ui.notify(self.riding ? 'Nuya is doing his lap. The răcituri wait for him, trembling.' : 'Nobody is selling. The răcituri tremble alone.'); return; }
        G.npcById('nuya')?.say(['Ca la mami! Fifteen thousand.', 'Răcituri! Trembling fresh!'][Math.floor(Math.random() * 2)], { force: true });
        G.ui.openShop('nuya');
      },
    });
  }

  // world position of the saddle, boom box etc. follow the tricycle
  sync(dt) {
    const t = this.trike;
    t.position.copy(this.pos);
    t.rotation.y = this.yaw;
    t.updateMatrixWorld(true);
    this.cell.col.moveDynamic(this.collider, this.pos.x + Math.sin(this.yaw) * 0.1, this.pos.z + Math.cos(this.yaw) * 0.1, this.pos.y);
    this.boomboxObj.getWorldPosition(_v);
    this.bbWorld = this.bbWorld || new THREE.Vector3();
    this.bbWorld.copy(_v);
    if (this.bbAct) this.bbAct.pos.set(_v.x, _v.y + 0.2, _v.z);
    if (this.trikeAct) this.trikeAct.pos.set(this.pos.x + Math.sin(this.yaw) * 0.55, this.pos.y + 0.9, this.pos.z + Math.cos(this.yaw) * 0.55);
    void dt;
  }

  // ---------------------------------------------------------------- state
  canSing() { return this.on; }
  performing() { return this.on && this.song.pos < SONG_LENGTH; }

  seek(p) {
    this.song.restart(p);
    this.lyricPtr = LYRICS.findIndex((e) => e.t >= p);
    if (this.lyricPtr < 0) this.lyricPtr = LYRICS.length;
  }

  startPerformance() {
    this.count++;
    this.seek(0);
    this.listen = this.playerNear(26);
    this.heardStart = this.listen;
    if (this.count % LAP_EVERY === 0) this.lapPending = true;
  }

  playerNear(r) {
    if (!G.cells.current?.exterior || !this.bbWorld) return false;
    const P = G.player;
    return Math.hypot(P.pos.x - this.bbWorld.x, P.pos.z - this.bbWorld.z) < r;
  }

  // Is he at his post in the square? (asked of the slot itself, not of last frame)
  isOn(npc) { return !!(npc && !npc.hidden && npc.cell === this.cell && npc.slot?.pose === 'sing' && !G.flags.boilingGathered); }

  update(dt) {
    const npc = G.npcById?.('nuya');
    const on = this.isOn(npc);
    if (on && !this.on) {
      // the show (re)starts: the first time of the day you may walk in mid-song
      this.seek(this.started ? Math.random() * 4 : Math.random() * (SONG_LENGTH + PAUSE));
      this.started = true;
      this.wasPerforming = false;
    }
    this.on = on;
    if (!on) {
      if (this.riding) this.endLap(true);
      this.song.tick(dt);
      this.song.schedule(0, false);
      this.audible = false;
      this.speakers.forEach((s) => s.scale.setScalar(1));
      this.notes.update(dt, null);
      return;
    }
    this.song.tick(dt);
    if (this.song.pos >= SONG_LENGTH + PAUSE) this.startPerformance();
    const pos = this.song.pos;
    const performing = pos < SONG_LENGTH;
    // how loud is it where the player stands?
    const P = G.player;
    const inExt = !!G.cells.current?.exterior;
    const d = inExt && this.bbWorld ? Math.hypot(P.pos.x - this.bbWorld.x, P.pos.z - this.bbWorld.z) : Infinity;
    const modeOK = G.mode === 'play' || G.mode === 'ui' || G.mode === 'dead';
    const gain = performing && modeOK && inExt ? (d < 4 ? 1 : Math.max(0, 1 - (d - 4) / 48) ** 1.6) : 0;
    this.song.schedule(gain, !npc.talking);
    this.audible = gain > 0.03;
    // subtitles: the lyrics, with a translation underneath
    while (this.lyricPtr < LYRICS.length && LYRICS[this.lyricPtr].t <= pos) {
      const e = LYRICS[this.lyricPtr++];
      if (!performing || d > 22 || G.mode !== 'play' || npc.talking) continue;
      const [ro, en] = LYRICS_RO_EN[e.i];
      const next = LYRICS[this.lyricPtr];
      G.ui.subtitle('Nuya ♪', ro, next ? Math.min(6.5, next.t - e.t + 0.3) : 3.5, { tr: en });
    }
    // a whole song, start to finish, within earshot
    if (performing) { if (d > 30) this.listen = false; this.wasPerforming = true; }
    else if (this.wasPerforming) {
      this.wasPerforming = false;
      if (this.listen && this.heardStart) G.achieve?.('rigmani');
      this.listen = false;
    }
    // the lap round the statue (after the intro)
    if (this.lapPending && performing && pos > 4 && !npc.talking && !G.bus?.near(6, 0, 80)) { this.lapPending = false; this.startLap(); }
    if (this.riding) this.updateLap(dt, npc);
    // the boom box thumps, notes float up
    const beatPh = (pos % BEAT) / BEAT;
    const k = performing ? Math.exp(-beatPh * 8) * (Math.floor(pos / BEAT) % 2 === 0 ? 1 : 0.6) : 0;
    for (const s of this.speakers) s.scale.set(1 + k * 0.1, 1 + k * 0.1, 1 + k * 0.7);
    this.noteT -= dt;
    if (performing && this.noteT <= 0 && d < 70) {
      this.noteT = 0.45 + Math.random() * 0.35;
      const c = NOTE_COLOURS[Math.floor(Math.random() * NOTE_COLOURS.length)];
      this.notes.emit(this.bbWorld.x + (Math.random() - 0.5) * 0.4, this.bbWorld.y + 0.35, this.bbWorld.z + (Math.random() - 0.5) * 0.4,
        (Math.random() - 0.5) * 0.25, 0.55 + Math.random() * 0.25, (Math.random() - 0.5) * 0.25, { life: 2.6, s0: 0.3, s1: 0.42, alpha: 0.95, color: c, drag: 0.1 });
    }
    this.notes.update(dt, null);
    // gestures on the long notes
    const cur = this.currentVoice(pos);
    const want = cur && cur.d >= 3 * BEAT / 2 ? 1 : 0;
    this.gesture += (want - this.gesture) * Math.min(1, dt * 5);
    npc.def.silent = performing;     // no idle chatter in the middle of a song
  }

  currentVoice(pos) {
    let lo = 0, hi = VOICE.length - 1, best = null;
    while (lo <= hi) { const m = (lo + hi) >> 1; if (VOICE[m].t <= pos) { best = VOICE[m]; lo = m + 1; } else hi = m - 1; }
    return best && pos < best.t + best.d ? best : null;
  }

  // Called by the villager code every frame, after his own update.
  updateNpc(npc, dt) {
    const live = this.isOn(npc);
    const st = npc.st;
    const mic = npc.model.prop;
    if (mic) mic.visible = live && !this.riding && !npc.talking && this.song.pos < SONG_LENGTH;
    if (!live) {
      // the show is over (or the Boiling called): never leave him frozen mid-song
      if (st.pose === 'sing' || st.pose === 'ride' || (st.pose === 'hips' && npc.slot?.pose !== 'hips')) st.pose = npc.slot?.pose === 'sing' ? 'stand' : (npc.slot?.pose || 'stand');
      return;
    }
    if (this.riding) {
      const s = _v.set(0, 0, -0.05).applyAxisAngle(THREE.Object3D.DEFAULT_UP, this.yaw);
      npc.pos.set(this.pos.x + s.x, this.pos.y, this.pos.z + s.z);
      npc.yaw = this.yaw;
      st.pose = 'ride';
      st.pedal = this.crank.rotation.x;
      st.seat = 0.93;
      st.look = 0;
      npc.syncTransform();
      return;
    }
    const pos = this.song.pos;
    if (npc.talking) st.pose = 'stand';
    else if (pos < SONG_LENGTH) { st.pose = 'sing'; st.beat = pos / BEAT * Math.PI; st.gesture = this.gesture; }
    else st.pose = pos < SONG_LENGTH + PAUSE * 0.5 ? 'hips' : 'stand';
    void dt;
  }

  // ---------------------------------------------------------------- the lap
  startLap() {
    const pts = [[PARK.x, PARK.z - 1.4], [PARK.x - 1.75, PARK.z - 1.0]];
    const a0 = Math.atan2(PARK.z - 1.4, PARK.x);
    for (let k = 1; k <= 26; k++) { const a = a0 - (k / 26) * Math.PI * 2; pts.push([Math.cos(a) * RING, Math.sin(a) * RING]); }
    pts.push([PARK.x - 0.8, PARK.z + 1.8], [PARK.x, PARK.z + 0.6], [PARK.x, PARK.z]);
    this.lap = pts;
    this.lapIdx = 0;
    this.riding = true;
    this.speed = 0;
    const npc = G.npcById('nuya');
    if (npc && this.playerNear(25)) npc.say(['Hai, Borcanu de Jos! The tour begins!', 'Make way! Live music coming through!'][Math.floor(Math.random() * 2)], { force: true });
  }

  updateLap(dt, npc) {
    if (npc.talking) { this.speed = 0; this.sync(dt); return; }
    const tgt = this.lap[this.lapIdx];
    const dx = tgt[0] - this.pos.x, dz = tgt[1] - this.pos.z;
    const dist = Math.hypot(dx, dz);
    // someone standing in front of the tricycle?
    const P = G.player;
    const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
    const ax = this.pos.x + fx * 1.4, az = this.pos.z + fz * 1.4;
    const blocked = G.cells.current === this.cell && Math.hypot(P.pos.x - ax, P.pos.z - az) < 1.3;
    // villagers, geese and enemies are not run over either; they just do not get the bell
    const other = G.cells.current === this.cell && crowd.ahead(this.pos.x, this.pos.z, fx, fz, 2.3, 0.75, npc, ['npc', 'goose', 'enemy', 'cart', 'taxi']);
    this.blockSayT -= dt;
    if (blocked) {
      this.speed = Math.max(0, this.speed - dt * 6);
      if (this.blockSayT <= 0) {
        this.blockSayT = 6;
        G.audio?.play('trikeBell');
        npc.say(['Hai, hai! Make way for the music!', 'Pedestrian! In my roundabout!', 'Nicăieri… nicăieri… MOVE…'][Math.floor(Math.random() * 3)], { force: true });
        G.achieve?.('trikeBlock');
      }
    } else if (other) this.speed = Math.max(0, this.speed - dt * 6);
    else this.speed = Math.min(SPEED, this.speed + dt * 2.5);
    const last = this.lapIdx === this.lap.length - 1;
    const step = Math.min(dist, this.speed * dt);
    if (dist > 0.001) { this.pos.x += dx / dist * step; this.pos.z += dz / dist * step; }
    this.pos.y = this.cell.col.baseGround(this.pos.x, this.pos.z);
    if (!last || dist > 0.5) this.yaw += angleTo(this.yaw, Math.atan2(dx, dz)) * Math.min(1, dt * 4.5);
    else this.yaw += angleTo(this.yaw, PARK.yaw) * Math.min(1, dt * 3);
    const roll = step;
    this.wheels[0].rotation.x += roll / TRIKE.rFront;
    this.wheels[1].rotation.x += roll / TRIKE.rRear;
    this.wheels[2].rotation.x += roll / TRIKE.rRear;
    this.crank.rotation.x += roll / TRIKE.rRear * 0.55;
    if (dist < (last ? 0.05 : 0.45)) {
      if (last) { this.endLap(false); return; }
      this.lapIdx++;
    }
    this.sync(dt);
  }

  endLap(instant) {
    this.riding = false;
    this.lap = null;
    this.pos.set(PARK.x, this.cell.col.baseGround(PARK.x, PARK.z), PARK.z);
    this.yaw = PARK.yaw;
    this.sync(0);
    const npc = G.npcById?.('nuya');
    if (npc && npc.slot) {
      npc.pos.set(npc.slot.x, npc.cell.col.baseGround(npc.slot.x, npc.slot.z), npc.slot.z);
      npc.yaw = npc.baseYaw;
      npc.syncTransform();
      if (!instant && this.playerNear(20)) npc.say('And we are back! Applause is accepted.', { force: true });
    }
  }
}
