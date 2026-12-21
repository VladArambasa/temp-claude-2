// Villagers: schedules, paths, barks, turning to stare at you, and talking.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { buildNPC, animateNPC } from './npcModel.js';
import { events } from '../engine/events.js';
import { crowd, npcRadius, isSeated } from './crowd.js';
import { localRoute, detoursTo } from '../engine/localroute.js';

export const GENERIC_BARKS = {
  man: [
    "Rain's coming. My knee knows.",
    "The peppers weren't good this year.",
    "I told Costel not to touch that transformer.",
    "You aren't from around here.",
    "Everything was better before they changed the jars.",
    ['Have you been to Borcanu de Sus?', "Don't."],
    'Beans in zacuscă. Imagine.',
    'I used to travel too. Then my knees started predicting rain.',
    'The road beyond the forest is dangerous. Potholes.',
    'Hm.',
    'The bus was on time once. In 1986. People still talk about it.',
  ],
  woman: [
    'Close the gate. The chickens get out.',
    'The peppers are expensive again. Everything is expensive again.',
    'You aren\'t from around here. I can tell by the shoes.',
    "Have you eaten? You look like you haven't eaten.",
    'Beans in zacuscă. Imagine.',
    'My sister in Borcanu de Sus does it with mushrooms. We do not speak.',
  ],
  baba: [
    "Put on a jacket, you'll catch a cold.",
    "Don't sit on the concrete. You'll catch a cold in the kidneys.",
    'You look thin. Eat something.',
    "Don't drink cold water when you're sweaty. My cousin did that. Once.",
    'Close the window, the draught will kill you. It killed my neighbour\'s cousin.',
    'Wear slippers in the house. Always slippers.',
    "Don't go out with wet hair. That's how they get you.",
    "You should eat more zacuscă. It has vitamins. All of them.",
    'Your mother must be worried sick about you.',
    'When are you getting married? I am not getting younger, and neither are you.',
  ],
  monk: [
    'The Recipe is patient. So must we be.',
    'Peace be with you. And with your jars.',
    'Do not touch the jars on the left. Or the right.',
    'Brother Paftenie has been strange lately. Stranger.',
  ],
  drunk: ['Zzz… beans… zzz…', 'Zzzz… I can quit any time… zzz', 'Hrrrm… mama… the peppers…'],
  priest: ['Doamne-ajută.', 'Sunday. Nine o\'clock. The bell is not a suggestion.', 'Bless you. And your jar.'],
};

const _v = new THREE.Vector3();
let globalBarkT = 0;

export class NPC {
  // a title can change with the story (a function in the definition: data/npcs.js)
  get title() { return typeof this._title === 'function' ? this._title() || '' : this._title || ''; }
  set title(v) { this._title = v || ''; }

  constructor(def) {
    this.def = def;
    this.id = def.id;
    this.name = def.name;
    this.title = def.title || '';
    this.dialogue = def.dialogue || def.id;
    this.voice = def.voice ?? 1;
    this.kind = def.kind || 'man';
    this.barks = Array.isArray(def.barks) ? def.barks : [];
    this.schedule = def.schedule || [];
    this.model = buildNPC(def.look);
    this.root = this.model.root;
    this.root.userData.npc = this;
    this.pos = new THREE.Vector3();
    this.yaw = 0;
    this.baseYaw = 0;
    this.st = { pose: 'stand', walk: 0, t: Math.random() * 10, talk: 0, look: 0, fidget: def.fidget };
    this.cell = null;
    this.collider = null;
    this.interactable = null;
    this.path = null;
    this.pathIdx = 0;
    this.waitT = 0;
    this.lastBark = -999;
    this.talking = false;
    this.slot = null;
    this.speed = def.speed ?? 1.25;
    this.hidden = false;
    this.noCrime = !!def.noCrime;
    this.dead = false;
    this.radius = npcRadius(this);
    this.blockT = 0;
    this.stuckT = 0;
    this.bestD = Infinity;
  }

  // ---------------------------------------------------------- placement
  moveToCell(cell) {
    if (this.cell === cell) return;
    if (this.cell) {
      this.cell.group.remove(this.root);
      if (this.collider) this.cell.col.removeDynamic(this.collider);
      if (this.interactable) this.cell.removeInteractable(this.interactable);
      const i = this.cell.npcs.indexOf(this); if (i >= 0) this.cell.npcs.splice(i, 1);
    }
    this.cell = cell;
    if (!cell) return;
    cell.build();
    cell.group.add(this.root);
    cell.npcs.push(this);
    this.collider = cell.col.addDynamicCircle(this.pos.x, this.pos.z, this.radius, this.pos.y, this.pos.y + 1.7 * (this.def.look?.scale ?? 1), 'npc');
    this.collider.on = !this.hidden && !this.dead;
    if (!this.interactable) this.interactable = this.makeInteractable();
    cell.addInteractable(this.interactable);
  }

  place(cellId, x, z, yaw = 0, pose = 'stand', y = null) {
    const cell = G.cells.get(cellId);
    if (!cell) { console.warn('NPC', this.id, 'no cell', cellId); return; }
    this.pos.set(x, 0, z);
    this.moveToCell(cell);
    this.pos.y = y ?? cell.col.baseGround(x, z);
    this.yaw = this.baseYaw = yaw;
    this.st.pose = pose;
    this.st.walk = 0;
    this.syncTransform();
  }

  makeInteractable() {
    const npc = this;
    return {
      kind: 'npc', npc, pos: new THREE.Vector3(), radius: 0.55, range: npc.def.talkRange ?? 3.0, priority: 0.1, noOcclusion: !!npc.def.noOcclusion,
      cond: () => !npc.hidden && !npc.dead,
      prompt() { return { verb: npc.def.verb || `Vorbește cu ${npc.name}`, sub: npc.title || null }; },
      activate() { G.dialogue?.start(npc); },
    };
  }

  syncTransform() {
    this.root.position.copy(this.pos);
    this.root.rotation.y = this.yaw;
    if (this.collider && this.cell) this.cell.col.moveDynamic(this.collider, this.pos.x, this.pos.z, this.pos.y);
    if (this.interactable) {
      const seated = this.st.pose === 'sit' || this.st.pose === 'sleep' || this.st.pose === 'sitDrink' || this.st.pose === 'drive' || this.st.pose === 'desk';
      this.interactable.pos.set(this.pos.x, this.pos.y + (seated ? 0.95 : 1.25) * (this.def.look?.scale ?? 1), this.pos.z);
    }
  }

  // ---------------------------------------------------------- talking
  say(text, { force = false, dur = 0 } = {}) {
    if (Array.isArray(text)) {
      this.say(text[0], { force, dur });
      setTimeout(() => { if (!this.talking || force) this.say(text[1], { force: true }); }, Math.min(4000, 1500 + text[0].length * 45));
      return;
    }
    const P = G.player;
    const sameCell = G.cells.current === this.cell;
    const d = sameCell ? Math.hypot(P.pos.x - this.pos.x, P.pos.z - this.pos.z) : 999;
    if (!force && d > 12) return;
    G.ui?.subtitle(this.name, text, dur);
    this.st.talk = Math.min(5, 1 + text.length * 0.045);
    if (this.def.sing && G.choir) G.choir.bark(this, text);
    else G.audio?.mumble(this.voice, text, this.pos, this.kind);
  }

  bark() {
    // a slot can have its own lines (and then only those)
    const own = this.slot?.barks;
    // the definition's lines can follow the story (a function: data/npcs.js)
    const mine = typeof this.def.barks === 'function' ? this.def.barks() || [] : this.barks;
    const pool = own ? [...own] : [...mine, ...(GENERIC_BARKS[this.kind] || []).filter(() => Math.random() < (mine.length ? 0.35 : 1))];
    if (!pool.length) return;
    const line = pool[Math.floor(Math.random() * pool.length)];
    this.say(line);
    if (this.kind === 'baba') {
      const n = stat('advice');
      events.emit('advice', { from: this.id, n });
    }
    events.emit('npc:bark', { npc: this.id, line });
  }

  alarm() { this.st.talk = 3; this.facePlayer = 3; }

  // ---------------------------------------------------------- schedule
  slotFor(hour) {
    for (const s of this.schedule) {
      if (s.cond && !s.cond()) continue;
      const a = s.from ?? 0, b = s.to ?? 24;
      if (a <= b ? hour >= a && hour < b : hour >= a || hour < b) return s;
    }
    return this.schedule[0] || null;
  }

  applySlot(s, force = false) {
    if (!s) return;
    if (!force && this.slot === s) return;
    // a slot that carries on from where the villager stands (in the same room) never pops anybody
    const here = !!s.fromHere && this.cell === G.cells.get(s.cell) && !this.hidden;
    // don't pop in or out of view (except somebody who has walked off, up a road, and is far
    // enough away by now, somebody who has just gone out through a door, or a slot that
    // has to happen now: getting on and off the bus)
    if (!force && !here && !s.now && !this._gone && this.slot && this.visibleToPlayer() && !this.walkedOff()) return;
    const sameCell = G.cells.get(s.cell) === G.cells.current;
    if (!force && !here && !s.now && sameCell && this.slot && this.nearPlayer(s.x, s.z, s.popR ?? 30)) return;
    this.slot = s;
    this._leaving = false;
    this._gone = false;
    this.hidden = !!s.hidden;
    this.root.visible = !s.hidden;
    if (here) { this.st.pose = s.pose || this.st.pose; this.syncTransform(); }
    else this.place(s.cell, s.x, s.z, slotYaw(s), s.pose || 'stand', s.y ?? null);
    this.st.propDef = s.prop;                 // what the hands hold here by default ('none': nothing)
    this.st.off = s.off ?? this.st.off;       // so that two villagers doing the same thing are not in step
    this.frozen = false;
    if (this.collider) this.collider.on = !this.hidden && !this.dead;     // nobody bumps into somebody who is at home
    this.blockT = 0; this.stuckT = 0; this.bestD = Infinity; this._detours = 0;
    this.path = s.path ? s.path.map((p) => (Array.isArray(p) ? { x: p[0], z: p[1], wait: p[2], pose: p[3], yaw: p[4] } : p)) : null;
    this.targetYaw = undefined;
    this.pathIdx = 0;
    this.waitT = 0;
    s.onApply?.(this, force);
  }

  // out through a door (the end of a path that says so): gone from this room; whatever
  // comes next in the timetable may happen at once
  goOut(tgt) {
    this.hidden = true;
    this.root.visible = false;
    if (this.collider) this.collider.on = false;
    this.path = null;
    this._gone = true;
    this._schedT = 0;
    tgt?.onVanish?.(this);
  }

  visibleToPlayer() {
    if (G.cells.current !== this.cell) return false;
    const P = G.player;
    const dx = this.pos.x - P.pos.x, dz = this.pos.z - P.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > 70) return false;
    if (d < 12) return true;
    const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
    return (dx * fx + dz * fz) / d > 0.3;
  }
  walkedOff() {
    if (!this._leaving || !(this.waitT > 100) || G.cells.current !== this.cell) return false;
    return Math.hypot(this.pos.x - G.player.pos.x, this.pos.z - G.player.pos.z) > 22;
  }
  nearPlayer(x, z, r) {
    const P = G.player;
    return Math.hypot(x - P.pos.x, z - P.pos.z) < r;
  }

  // ---------------------------------------------------------- update
  update(dt, hour) {
    if (this.dead) return;
    // schedule (cheap, every ~1.5s)
    this._schedT = (this._schedT || 0) - dt;
    if (this._schedT <= 0) {
      this._schedT = 1.5;
      const s = this.slotFor(hour);
      if (s !== this.slot) this.applySlot(s);
    }
    if (this.collider) this.collider.on = !this.hidden && !this.dead && !this._aboard;
    if (!this.cell || this.hidden) return;
    const inPlayerCell = this.cell === G.cells.current;
    const P = G.player;
    const dxp = P.pos.x - this.pos.x, dzp = P.pos.z - this.pos.z;
    const dP = inPlayerCell ? Math.hypot(dxp, dzp) : 999;

    // movement along path
    let moving = false;
    if (!this.talking && this.path && this.path.length && !this.frozen) {
      if (this.waitT > 0) {
        this.waitT -= dt;
      } else {
        const tgt = this.path[this.pathIdx];
        const dx = tgt.x - this.pos.x, dz = tgt.z - this.pos.z;
        const d = Math.hypot(dx, dz);
        if (d < 0.3 && tgt.detour) {
          // a corner on the way round something: gone once passed
          this.path.splice(this.pathIdx, 1);
          this.stuckT = 0; this.bestD = Infinity;
        } else if (d < 0.3 && tgt.vanish) {
          this.goOut(tgt);
          return;
        } else if (d < 0.3) {
          if (tgt.snap) { this.pos.x = tgt.x; this.pos.z = tgt.z; }
          this.pathIdx = (this.pathIdx + 1) % this.path.length;
          this.waitT = tgt.wait ?? (1 + Math.random() * 3);
          this.st.pose = tgt.pose || 'stand';
          if (tgt.yaw !== undefined) this.targetYaw = tgt.yaw;
          this.stuckT = 0; this.bestD = Infinity;
        } else if (tgt.ghost) {
          // squeezing along a crowded row or up the aisle at the Liturgy: straight on
          moving = this.ghostStep(dx / d, dz / d, Math.min(d, this.speed * dt), dt, inPlayerCell);
          if (moving) this.st.pose = 'stand';
        } else {
          moving = this.walk(dx / d, dz / d, Math.min(d, this.speed * dt), dt, inPlayerCell);
          if (moving) this.st.pose = 'stand';
          this.checkStuck(d, dt, tgt);
        }
      }
    }
    this.st.walk = moving ? this.speed : 0;

    // facing
    let wantYaw = this.targetYaw ?? this.baseYaw;
    const attending = this.talking || (this.facePlayer > 0) || (dP < 3.2 && !moving && this.st.pose === 'stand' && !this.def.noTurn);
    if (this.facePlayer > 0) this.facePlayer -= dt;
    if (attending && !moving) wantYaw = Math.atan2(dxp, dzp);
    if (!moving && !attending) wantYaw = this.path ? (this.targetYaw ?? this.slotYaw()) : this.slotYaw();
    let dy = wantYaw - this.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    const turnRate = moving ? 6 : 3;
    this.yaw += dy * Math.min(1, dt * turnRate);

    // head looks at the player when near
    if (inPlayerCell && dP < 8) {
      let hy = Math.atan2(dxp, dzp) - this.yaw;
      while (hy > Math.PI) hy -= Math.PI * 2;
      while (hy < -Math.PI) hy += Math.PI * 2;
      const targetLook = Math.abs(hy) < 1.6 ? hy : 0;
      this.st.look += (targetLook - this.st.look) * Math.min(1, dt * 4);
      const eyeDy = (P.eyeY ?? P.pos.y + 1.6) - (this.pos.y + 1.55);
      this.st.lookPitch = -Math.atan2(eyeDy, dP) * 0.6;
    } else {
      this.st.look *= Math.max(0, 1 - dt * 2);
      this.st.lookPitch = 0;
    }

    // barks
    if (inPlayerCell && !this.talking && dP < 6.5 && G.mode === 'play' && !this.def.silent && !this.slot?.quiet && !this.def.quiet?.(this)) {
      if (G.time - this.lastBark > (this.def.barkEvery ?? 55) && G.time - globalBarkT > 7) {
        if (Math.random() < dt * 0.9) {
          this.lastBark = G.time;
          globalBarkT = G.time;
          this.bark();
        }
      }
    }

    // animate only when it matters
    const camD = inPlayerCell ? this.root.position.distanceTo(G.camera.position) : 999;
    // level of detail: far villagers vanish into the haze, near ones cast shadows
    const vis = camD < 80;
    if (this.root.visible !== vis) this.root.visible = vis;
    const sh = camD < 26;
    if (this._shadow !== sh) { this._shadow = sh; this.root.traverse((o) => { if (o.isMesh) o.castShadow = sh; }); }
    if (camD < 70) animateNPC(this.model, this.st, dt);
    this.syncTransform();
    this.def.update?.(this, dt);
  }

  slotYaw() { return this.slot ? slotYaw(this.slot) : this.baseYaw; }

  // ---------------------------------------------------------- walking among others
  // One step towards the next point of the path. Villagers wait for geese, for
  // Fulger's cart, for the tricycle and (for a moment) for you; round everybody
  // else they step aside, keeping to the right, and they never walk through a
  // wall, a fence or one another. Returns whether they moved.
  walk(ux, uz, step, dt, here) {
    const col = this.cell.col, p = this.pos, r = this.radius;
    this.targetYaw = Math.atan2(ux, uz);
    if (!here) {
      // nobody to see it: just walk
      p.x += ux * step; p.z += uz * step;
      p.y = col.groundAt(p.x, p.z, 0.25, p.y, 0.5, this.collider);
      return true;
    }
    const front = crowd.ahead(p.x, p.z, ux, uz, r + 0.85, r * 0.9, this);
    if (front) {
      const k = front.kind;
      // wait for the cart, the tricycle, the bus and geese; for you only a moment, then round you
      const patience = k === 'player' ? 1.6 : k === 'npc' ? 0.6 : k === 'enemy' ? 3 : k === 'goose' ? 8 : 6;
      const wait = this.blockT < patience && (k !== 'npc' || front.obj.st?.walk > 0);
      if (wait) {
        this.blockT += dt;
        if (k === 'player' && Math.random() < dt * 0.3) this.say(this.kind === 'baba' ? 'Move, child. I have places to be.' : 'Excuse me… pardon.');
        else if (k === 'goose' && this.blockT > 1 && this.blockT - dt <= 1 && Math.random() < 0.5) this.say(['Geese have right of way.', 'Go on, go on, ladies.', 'Come on, I have not got all day…'][Math.floor(Math.random() * 3)]);
        return false;
      }
    } else this.blockT = Math.max(0, this.blockT - dt * 2);
    // lean away from whoever is ahead
    let sx = ux, sz = uz;
    const rx = -uz, rz = ux;                          // our right
    for (const a of crowd.near(p.x, p.z, 2.4, this, _near)) {
      const ax = a.x - p.x, az = a.z - p.z, dd = Math.hypot(ax, az) || 1e-3;
      const along = (ax * ux + az * uz) / dd;
      if (along < 0.1) continue;
      const lat = ax * rx + az * rz;
      const clear = dd - (r + a.r);
      const w = Math.max(0, 1 - clear / 1.5) * (0.4 + along) * 1.3;
      const side = Math.abs(lat) < 0.25 ? 1 : -Math.sign(lat);    // straight ahead: keep right
      sx += rx * side * w; sz += rz * side * w;
    }
    let l = Math.hypot(sx, sz) || 1; sx /= l; sz /= l;
    // not into a wall: the leaning direction, or straight on, or slide
    let nx = p.x + sx * step, nz = p.z + sz * step;
    if (this.solidAt(nx, nz, p.y)) { nx = p.x + ux * step; nz = p.z + uz * step; sx = ux; sz = uz; }
    const ox = p.x, oz = p.z;
    p.x = nx; p.z = nz;
    p.y = col.groundAt(p.x, p.z, 0.25, p.y, 0.5, this.collider);
    // and never inside anybody: out of walls, villagers, enemies and the cart
    col.resolve(p, r, 1.6, 0.45, this.collider);
    const P = G.player;
    if (G.cells.current === this.cell && !P.mount) {
      const dx = p.x - P.pos.x, dz = p.z - P.pos.z, d = Math.hypot(dx, dz), m = r + 0.32;
      if (d < m && d > 1e-4) { p.x += dx / d * (m - d); p.z += dz / d * (m - d); }
    }
    const moved = Math.hypot(p.x - ox, p.z - oz);
    if (moved > 1e-3) this.targetYaw = Math.atan2(sx, sz);
    return moved > step * 0.2;
  }

  // A step that goes round nobody (people in a full church make room by breathing in): only
  // you, standing in the way, are waited for — for a moment.
  ghostStep(ux, uz, step, dt, here) {
    this.targetYaw = Math.atan2(ux, uz);
    const P = G.player;
    if (here && !P.mount && !P.dead) {
      const ax = P.pos.x - this.pos.x, az = P.pos.z - this.pos.z;
      const along = ax * ux + az * uz, lat = Math.abs(ax * uz - az * ux);
      if (along > 0 && along < 0.8 && lat < 0.55 && this.blockT < 2.5) {
        this.blockT += dt;
        if (this.blockT > 0.8 && this.blockT - dt <= 0.8) this.say(this.kind === 'baba' ? '(whispers) Move, child. The Liturghie waits for nobody.' : '(whispers) Excuse me…');
        return false;
      }
    }
    this.blockT = 0;
    const p = this.pos;
    p.x += ux * step; p.z += uz * step;
    p.y = this.cell.col.groundAt(p.x, p.z, 0.25, p.y, 0.5, this.collider);
    return true;
  }

  // is there something solid (not a floor, not a step) where we would stand?
  solidAt(x, z, y) {
    const r = this.radius * 0.9, col = this.cell.col;
    for (const s of col.query(x - r, z - r, x + r, z + r)) {
      if (s.dyn || s.y1 <= y + 0.45 || s.y0 >= y + 1.6) continue;
      if (col.overlaps(s, x, z, r)) return true;
    }
    return false;
  }

  // a villager who gets nowhere for a while takes another way: unseen, they are
  // simply there; seen, they look for a way round whatever is in the way
  checkStuck(d, dt, tgt) {
    if (d < this.bestD - 0.25) { this.bestD = d; this.stuckT = 0; return; }
    this.stuckT += dt;
    if (this.stuckT < (this._detours > 0 ? 2.5 : 4)) return;
    this.stuckT = 0; this.bestD = Infinity;
    if (!this.visibleToPlayer() || G.cells.current !== this.cell) {
      this.pos.x = tgt.x; this.pos.z = tgt.z;
      this.pos.y = this.cell.col.groundAt(tgt.x, tgt.z, 0.25, this.pos.y + 0.5, 1.5, this.collider);
      return;
    }
    // drop the corners of an earlier way round that did not work, and look again
    if (tgt.detour) { while (this.path[this.pathIdx]?.detour) this.path.splice(this.pathIdx, 1); tgt = this.path[this.pathIdx]; if (!tgt) return; }
    this.routeTo(tgt);
  }
  // put the corners of a way round the obstacles in front of path point `tgt`
  routeTo(tgt) {
    const i = this.path ? this.path.indexOf(tgt) : -1;
    if (i < 0) return false;
    const route = localRoute(this.cell.col, this.pos, tgt, { r: this.radius * 0.95, y: this.pos.y, ignore: this.collider });
    const det = detoursTo(route);
    if (!det.length) return false;
    this.path.splice(i, 0, ...det);
    this.pathIdx = i;
    this._detours = (this._detours || 0) + 1;
    return true;
  }
}
const _near = [];

// NPC yaw convention: the model faces +z at yaw 0; forward = (sin yaw, cos yaw).
const FACE = { S: 0, E: Math.PI / 2, N: Math.PI, W: -Math.PI / 2, SE: Math.PI / 4, NE: Math.PI * 0.75, NW: -Math.PI * 0.75, SW: -Math.PI / 4 };
export function slotYaw(s) {
  if (s.faceTo) return Math.atan2(s.faceTo[0] - s.x, s.faceTo[1] - s.z);
  if (typeof s.face === 'string') return FACE[s.face] ?? 0;
  if (typeof s.face === 'number') return s.face;
  return s.yaw ?? 0;
}
export function yawFacing(dx, dz) { return Math.atan2(dx, dz); }
