// Looking at things and pressing E. Also: picking things up, stealing things,
// opening doors, opening containers, and being seen doing so by a grandmother.
import * as THREE from 'three';
import { G, stat, formatLei } from '../game.js';
import { itemDef } from '../data/items.js';
import { itemMesh } from '../world/itemModels.js';
import { events } from '../engine/events.js';
import { getMaterial } from '../engine/materials.js';

const _o = new THREE.Vector3(), _d = new THREE.Vector3(), _v = new THREE.Vector3();

export class Interaction {
  constructor() { this.target = null; }

  update() {
    const ui = G.ui;
    if (G.mode !== 'play' || G.player?.dead) { this.target = null; ui?.setPrompt(null); return; }
    if (G.player?.mount) { const it = G.player.mount.interact(); this.target = it; ui?.setPrompt(it ? it.prompt() : null); return; }
    const cell = G.cells.current;
    const cam = G.camera;
    _o.copy(cam.position);
    cam.getWorldDirection(_d);
    let best = null, bt = Infinity;
    for (const it of cell.interactables) {
      if (it.enabled === false) continue;
      if (it.cond && !it.cond()) continue;
      const r = it.radius ?? 0.3;
      const range = it.range ?? 2.7;
      _v.copy(it.pos).sub(_o);
      const dist2 = _v.lengthSq();
      if (dist2 > (range + r) * (range + r)) continue;
      let hitT;
      if (dist2 < r * r) hitT = 0;
      else {
        const t = _v.dot(_d);
        if (t < 0) continue;
        const perp2 = dist2 - t * t;
        if (perp2 > r * r) continue;
        hitT = t - Math.sqrt(r * r - perp2);
      }
      if (hitT > range) continue;
      // prefer smaller things when overlapping (an item on a table beats the table)
      const score = hitT + (it.priority ? -it.priority : 0) + r * 0.15;
      if (score < bt) { bt = score; best = it; }
    }
    if (best && bt > 0.7 && !best.noOcclusion) {
      const dist = _v.copy(best.pos).sub(_o).length() - (best.radius ?? 0.3);
      if (dist > 0.5) {
        const wall = cell.col.rayDistance(_o.x, _o.y, _o.z, _d.x, _d.y, _d.z, dist - 0.1, 0.12);
        if (wall < dist - 0.25) best = null;
      }
    }
    this.target = best;
    ui?.setPrompt(best ? best.prompt() : null);
  }

  activate() {
    const it = this.target;
    if (!it || G.mode !== 'play') return;
    it.activate(it);
  }
}

// ---------------------------------------------------------------- ownership & crime
export function isStealing(it) {
  const o = it.owner;
  if (!o || o === 'player' || o === 'free') return false;
  if (G.flags['allow_' + o]) return false;
  return true;
}

const OWNER_NAMES = {
  maria: 'Maria', floarea: 'Doamna Floarea', vasile: 'Vasile', gica: 'Nea Gică', ionel: 'Ionel', costel: 'Costel', leni: 'Tanti Leni',
  mitica: 'Nea Mitică', tache: 'Nea Tache', primar: 'Primarul', ceapa: 'Dr. Ceapă', bebe: 'Nea Bebe', church: 'the Parish',
  order: 'the Order of the Sacred Borcan', orderKitchen: 'the Order of the Sacred Borcan', mariaShed: 'Baba Maria', mutants: 'Nobody (Probably)', state: 'the State', sandu: 'Domnul Sandu', silviu: 'Ocolul Silvic', ilarion: 'Moș Ilarion', ileana: 'Baba Ileana',
  veta: 'Baba Veta', geta: 'Tanti Geta', bandits: 'the Jar Bandits', paznic: 'the Night Watchman',
  dobre: 'the Dobres', sevastita: 'Tanti Sevastița', fanel: 'Nea Fănel',
  viorica: 'Asistenta Viorica', petrisor: 'Petrișor', rodica: 'Doamna Rodica', iuga: 'Doamna Mădălina Iuga',
  pantelimon: 'Moș Pantelimon', popescu: 'the Popescus',
  rozalia: 'Doamna Rozalia', parvu: 'Colonelul Pârvu', pop: 'the Pops', ghita: 'Nea Ghiță', saveta: 'Tanti Saveta', bujor: 'Inginerul Bujor', stoica: 'the Stoicas', marius: 'Marius', andreea: 'Andreea', darius: 'Darius', zenovie: 'Nea Zenovie', vanatoru: 'Domnul Vânătoru', iosif: 'Domnul Iosif', asociatia: 'the Asociația de Proprietari', stan: 'the Stans', ursu: 'the Ursus', pavel: 'Moș Pavel', relu: 'Relu and Feri', bula: 'Agent-șef Bulă',
};
export function ownerName(id) { return OWNER_NAMES[id] || id; }

const CRIME_LINES = [
  'Hoțule! Thief!', 'I saw that. The whole village will know by supper.', 'Put that back! That was my mother\'s!',
  'Keep your hands where I can see them. Especially near the jars.', 'Shame! In broad daylight!', 'Is this how they raised you in the city?',
];

// Returns the witness NPC or null.
export function checkWitness(owner) {
  const cell = G.cells.current;
  const P = G.player;
  let witness = null, bd = Infinity;
  for (const n of G.npcs) {
    if (n.cell !== cell || n.dead || n.hidden || n.noCrime) continue;
    const dx = P.pos.x - n.pos.x, dz = P.pos.z - n.pos.z;
    const d = Math.hypot(dx, dz);
    if (d > (cell.exterior ? 18 : 14)) continue;
    const fx = Math.sin(n.yaw), fz = Math.cos(n.yaw);
    const facing = (dx * fx + dz * fz) / (d || 1);
    if (facing < -0.25 && d > 2.5) continue;
    if (cell.col.segmentBlocked(n.pos.x, n.pos.z, P.pos.x, P.pos.z, n.pos.y + 1.5)) continue;
    if (d < bd) { bd = d; witness = n; }
  }
  void owner;
  return witness;
}

export function commitCrime(owner, what = 'theft') {
  const w = checkWitness(owner);
  if (!w) { stat('crimesUnseen'); return null; }
  const fine = 25000;
  w.say(CRIME_LINES[Math.floor(Math.random() * CRIME_LINES.length)], { force: true });
  w.alarm?.();
  if (G.money >= fine) {
    G.inventory.addMoney(-fine, { silent: true });
    G.ui?.notify(`${w.name} saw you. Paid a fine of <span class="hl">${formatLei(fine)}</span> to the community fund.`, 'bad');
  } else {
    // no money for the fine: Agent-șef Bulă is sent for, and there is a cell made of fence wire
    G.ui?.notify(`${w.name} saw you. You cannot pay the fine of ${formatLei(fine)}. ${w.name} sends for Agent-șef Bulă.`, 'bad');
    events.emit('arrest', { witness: w.id });
  }
  G.rep[owner] = (G.rep[owner] || 0) - 10;
  stat('crimesSeen');
  events.emit('crime', { owner, what, witness: w.id });
  return w;
}

// ---------------------------------------------------------------- world items
// every placed (not dropped) world item, so a loaded save can put things back
const ITEM_REG = {};

export function spawnItem(cell, id, x, y, z, o = {}) {
  const uid = o.uid ?? `${cell.id}:${id}:${x.toFixed(2)},${y.toFixed(2)},${z.toFixed(2)}`;
  if (!uid.startsWith('drop:')) ITEM_REG[uid] = { cellId: cell.id, id, x, y, z, o: { ...o, uid } };
  if (G.removed[uid]) return null;
  const def = itemDef(id);
  const mesh = itemMesh(id);
  mesh.position.set(x, y, z);
  mesh.rotation.set(o.rx || 0, o.rot ?? (hashAngle(uid)), o.rz || 0);
  if (o.scale) mesh.scale.setScalar(o.scale);
  cell.group.add(mesh);
  mesh.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(mesh);
  const center = box.getCenter(new THREE.Vector3());
  const size = box.getSize(new THREE.Vector3());
  const it = {
    kind: 'item', uid, itemId: id, count: o.count || 1, pos: center, radius: Math.min(0.75, Math.max(0.13, size.length() * 0.5)), mesh,
    owner: o.owner !== undefined ? o.owner : cell.owner, range: 2.7, priority: 0.2,
    prompt() {
      const steal = isStealing(this);
      const zac = def.jar && def.food?.zac;
      let verb = steal ? 'Fură ' + (zac ? 'Zacusca' : def.ro) : 'Ia ' + def.ro;
      if (def.book) verb = 'Citește ' + (def.model === 'note' || def.model === 'receipt' ? 'Biletul' : def.ro);
      return { verb, sub: def.name + (this.count > 1 ? ` (${this.count})` : ''), steal: steal && !def.book, owner: steal ? 'Owner: ' + ownerName(this.owner) : null };
    },
    activate() {
      // books and notes are read where they lie; [E] in the book takes them (which may be stealing)
      if (def.book) { const self = this; G.ui.openBook(def.book, id, { take: () => takeItem(self), steal: isStealing(this) }); return; }
      takeItem(this);
    },
  };
  cell.addInteractable(it);
  return it;
}

function hashAngle(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return ((h >>> 0) % 628) / 100; }

export function takeItem(it, { silentCrime = false } = {}) {
  const def = itemDef(it.itemId);
  const steal = isStealing(it);
  if (steal && !silentCrime) commitCrime(it.owner);
  G.inventory.add(it.itemId, it.count, { stolen: steal });
  G.removed[it.uid] = true;
  if (it.dropIndex !== undefined) G.dropped = G.dropped.filter((d) => d.uid !== it.uid);
  it.mesh?.parent?.remove(it.mesh);
  it.cell.removeInteractable(it);
  G.audio?.play(def.jar ? 'pickupJar' : 'pickup');
  stat('itemsTaken');
  if (steal) stat('itemsStolen');
  events.emit('item:taken', { id: it.itemId, uid: it.uid, stolen: steal, owner: it.owner });
}

// Drop from inventory into the world in front of the player.
export function dropItem(id, n = 1) {
  const def = itemDef(id);
  if (def.quest) { G.ui?.notify('You cannot drop that. It is important. Probably.'); return; }
  if (!G.inventory.remove(id, n)) return;
  const P = G.player, cell = G.cells.current;
  const fx = -Math.sin(P.yaw), fz = -Math.cos(P.yaw);
  const x = P.pos.x + fx * 0.9, z = P.pos.z + fz * 0.9;
  const y = cell.col.groundAt(x, z, 0.1, P.pos.y + 0.5, 1.2);
  const uid = `drop:${cell.id}:${Date.now()}:${Math.floor(Math.random() * 1e6)}`;
  G.dropped.push({ uid, cell: cell.id, id, n, x, y, z });
  const it = spawnItem(cell, id, x, y, z, { uid, count: n, owner: 'player' });
  if (it) it.dropIndex = 1;
  G.audio?.play('drop');
  G.ui?.notify(`Dropped: ${def.name}${n > 1 ? ' (' + n + ')' : ''}`);
}

// After loading a save: remove what should be gone, restore what should be there.
export function resyncItems() {
  for (const cell of G.cells.cells.values()) {
    if (!cell.built) continue;
    for (const it of [...cell.interactables]) {
      if (it.kind !== 'item') continue;
      if (it.uid.startsWith('drop:') || G.removed[it.uid]) { it.mesh?.parent?.remove(it.mesh); cell.removeInteractable(it); }
    }
    const present = new Set(cell.interactables.filter((i) => i.kind === 'item').map((i) => i.uid));
    for (const [uid, r] of Object.entries(ITEM_REG)) {
      if (r.cellId !== cell.id || present.has(uid) || G.removed[uid]) continue;
      spawnItem(cell, r.id, r.x, r.y, r.z, r.o);
    }
    respawnDropped(cell);
  }
}

export function respawnDropped(cell) {
  for (const d of G.dropped) if (d.cell === cell.id) {
    const it = spawnItem(cell, d.id, d.x, d.y, d.z, { uid: d.uid, count: d.n, owner: 'player' });
    if (it) it.dropIndex = 1;
  }
}

// ---------------------------------------------------------------- containers
// o: { id, name, ro, pos, radius, contents:[[itemId,n]], owner, locked:{key, msg}, verb }
export function addContainer(cell, o) {
  const it = {
    kind: 'container', uid: o.id, name: o.name, pos: o.pos.clone ? o.pos.clone() : new THREE.Vector3(...o.pos), radius: o.radius ?? 0.5,
    owner: o.owner !== undefined ? o.owner : cell.owner, range: o.range ?? 2.6, locked: o.locked || null, defaults: o.contents || [],
    onOpen: o.onOpen || null,
    prompt() {
      const steal = isStealing(this) && this.items().length > 0;
      const empty = this.items().length === 0;
      return { verb: (o.verb ?? 'Deschide') + ' ' + (o.ro ?? 'Lada'), sub: this.name + (empty ? ' (gol)' : ''), steal, owner: steal ? 'Owner: ' + ownerName(this.owner) : null, locked: this.locked && !G.flags['unlocked_' + this.uid] ? 'Încuiat' : null };
    },
    items() {
      if (!G.containers[this.uid]) return this.defaults.filter(([, n]) => n > 0);
      return G.containers[this.uid];
    },
    setItems(list) { G.containers[this.uid] = list.filter(([, n]) => n > 0); },
    activate() {
      if (this.locked && !G.flags['unlocked_' + this.uid]) {
        const k = this.locked.key;
        if (k && G.inventory.has(k)) { G.flags['unlocked_' + this.uid] = true; G.audio?.play('unlock'); G.ui?.notify('Unlocked with ' + itemDef(k).name + '.'); }
        else { G.audio?.play('locked'); G.ui?.notify(this.locked.msg || 'It is locked.'); return; }
      }
      G.audio?.play(o.sound || 'containerOpen');
      if (this.onOpen) this.onOpen(this);
      G.ui?.openContainer(this);
    },
  };
  return cell.addInteractable(it);
}

// ---------------------------------------------------------------- doors
// Load door. o: { pos, target, spawn, name, locked: null|{key,msg}|string, radius }
export function addLoadDoor(cell, o) {
  const it = {
    kind: 'loadDoor', pos: o.pos.clone(), radius: o.radius ?? 0.85, range: 2.8, target: o.target, spawn: o.spawn, name: o.name, locked: o.locked || null, priority: -0.3,
    cond: o.cond || null,
    prompt() {
      const locked = this.isLocked();
      return { verb: o.verb ?? 'Deschide Ușa', sub: (locked ? 'Încuiat — ' : '') + (this.name || ''), locked: locked ? 'Încuiat' : null };
    },
    isLocked() {
      if (!this.locked) return false;
      if (G.flags['unlocked_door_' + (o.id || this.name)]) return false;
      if (typeof this.locked === 'function') return !!this.locked();
      return true;
    },
    activate() {
      if (this.isLocked()) {
        const L = this.locked;
        if (L.key && G.inventory.has(L.key)) {
          G.flags['unlocked_door_' + (o.id || this.name)] = true;
          G.audio?.play('unlock');
          G.ui?.notify('Unlocked with ' + itemDef(L.key).name + '.');
        } else {
          G.audio?.play('locked');
          const msg = typeof L === 'string' ? L : L.msg || 'The door is locked.';
          G.ui?.notify(typeof msg === 'function' ? msg() : msg);
          o.onLocked?.();
          return;
        }
      }
      if (!this.target) return;
      G.audio?.play(o.sound || 'door');
      stat('doorsOpened');
      events.emit('door:load', { target: this.target, from: cell.id });
      G.cells.enter(this.target, this.spawn);
    },
  };
  return cell.addInteractable(it);
}

// Generic activator. o: { pos, radius, verb, sub, range, onUse, cond }
export function addActivator(cell, o) {
  const it = {
    kind: 'activator', pos: o.pos.clone ? o.pos.clone() : new THREE.Vector3(...o.pos), radius: o.radius ?? 0.5, range: o.range ?? 2.7, priority: o.priority || 0,
    cond: o.cond || null, noOcclusion: o.noOcclusion,
    prompt() { return { verb: typeof o.verb === 'function' ? o.verb() : o.verb, sub: typeof o.sub === 'function' ? o.sub() : o.sub || null, steal: o.steal ? o.steal() : false }; },
    activate() { o.onUse(it); },
  };
  return cell.addInteractable(it);
}

// A physical door that swings on a hinge. mesh pivot at hinge; door extends along +x locally.
export function addSwingDoor(cell, o) {
  // o: { id, x, y, z, rot, w, h, mat, color, open (initial), locked, sub }
  const id = o.id;
  const pivot = new THREE.Group();
  pivot.position.set(o.x, o.y, o.z);
  pivot.rotation.y = o.rot || 0;
  const geo = new THREE.BoxGeometry(o.w ?? 1.0, o.h ?? 2.05, o.thick ?? 0.06);
  geo.translate((o.w ?? 1.0) / 2, (o.h ?? 2.05) / 2, 0);
  if (o.uv) { const a = geo.attributes.uv; for (let i = 0; i < a.count; i++) a.setXY(i, a.getX(i) * o.uv[0], a.getY(i) * o.uv[1]); }
  const cols = new Float32Array(geo.attributes.position.count * 3).fill(1);
  const c = new THREE.Color(o.color ?? 0x7a5a3a);
  for (let i = 0; i < cols.length; i += 3) { cols[i] = c.r; cols[i + 1] = c.g; cols[i + 2] = c.b; }
  geo.setAttribute('color', new THREE.BufferAttribute(cols, 3));
  const mesh = new THREE.Mesh(geo, getMaterial(o.mat || 'wood'));
  mesh.castShadow = true; mesh.receiveShadow = true;
  pivot.add(mesh);
  cell.group.add(pivot);
  const w = o.w ?? 1.0;
  const cx = o.x + Math.cos(o.rot || 0) * w / 2, cz = o.z - Math.sin(o.rot || 0) * w / 2;
  const shape = cell.col.addOBB(cx, cz, w / 2, 0.06, o.rot || 0, o.y, o.y + (o.h ?? 2.05));
  const state = { open: G.doors[id] ?? !!o.open, anim: 0 };
  const lockOf = () => (typeof o.locked === 'function' ? o.locked() : o.locked);   // a lock can come and go (cells)
  state.anim = state.open ? 1 : 0;
  const apply = () => { pivot.rotation.y = (o.rot || 0) + state.anim * (o.swing ?? 1.65); shape.on = state.anim < 0.05; };
  apply();
  const it = {
    kind: 'door', pos: new THREE.Vector3(cx, o.y + 1.0, cz), radius: 0.7, range: 2.6,
    prompt() { const lk = lockOf(); return { verb: state.open ? 'Închide Ușa' : 'Deschide Ușa', sub: o.sub || null, locked: !state.open && lk && !G.flags['unlocked_' + id] ? 'Încuiat' : null }; },
    activate() {
      const lk = lockOf();
      if (!state.open && lk && !G.flags['unlocked_' + id]) {
        if (lk.key && G.inventory.has(lk.key)) { G.flags['unlocked_' + id] = true; G.audio?.play('unlock'); }
        else { G.audio?.play('locked'); G.ui?.notify(lk.msg || 'Locked.'); return; }
      }
      state.open = !state.open;
      G.doors[id] = state.open;
      G.audio?.play(state.open ? 'creak' : 'doorClose');
    },
  };
  cell.addInteractable(it);
  cell.updaters.push({ update(dt) { const want = G.doors[id] ?? !!o.open; if (want !== state.open) state.open = want; const t = state.open ? 1 : 0; if (state.anim !== t) { state.anim += Math.sign(t - state.anim) * Math.min(Math.abs(t - state.anim), dt * 2.6); apply(); } } });
  return it;
}
