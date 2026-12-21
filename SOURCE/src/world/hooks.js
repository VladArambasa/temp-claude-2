// Interactive bits of the exterior: doors into houses, the notice board, the
// statue plaque, Maria's hundred jars, benches, wells, the generator and the
// great communal cauldron.
import * as THREE from 'three';
import { G, stat } from '../game.js';
import { addLoadDoor, addActivator, addContainer, spawnItem } from '../systems/interaction.js';
import { events } from '../engine/events.js';
import { LOTS } from './village.js';
import { TRASH_FIRE } from './layout.js';
import { buildPropGroup } from './propgroup.js';
import { Particles } from '../engine/particles.js';
import { MASS, isSunday } from '../systems/mass.js';
import { sapcaShut, SAPCA_SHUT_MSG } from './sitesRoads.js';
import { blocDoorOpen, blocDoorMsg } from './bloc.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);

const HOUSE_LOCKED = [
  'Locked. A note on the door says: "Gone to Italy. Back in 2009."',
  'Locked. Somebody inside is watching television very loudly, on purpose.',
  'Locked. Behind the door, a dog explains, at length, that you should leave.',
  'Locked. It has been locked since the referendum.',
  'Locked. Through the window you see a grandmother. She sees you. She does not get up.',
  'Locked. There is a key under the mat. It is the wrong key. It is always the wrong key.',
];
const NIGHT_LOCKED = 'Locked. It is late. Decent people are asleep, and so is the door.';

// (on the cobbles, clear of the ring road round the statue, where the cars and the vans go)
export const CAULDRON = { x: -11.1, z: 2.6 };

function hashStr(s) { let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
const night = () => { const h = G.clock ? G.clock.hours : 12; return h >= 22 || h < 6; };
// Sunday, from the first bell to the end of the talk in the churchyard: every door in the valley is open
export const SUNDAY_OPEN = { from: MASS.come, to: 12.75 };
export const sundayOpen = () => { const h = G.clock ? G.clock.hours : 12; return isSunday() && h >= SUNDAY_OPEN.from && h < SUNDAY_OPEN.to; };

export function wireExterior(W, cell) {
  G.doorSpawns = G.doorSpawns || {};
  const groundY = (x, z) => G.terrain.getHeight(x, z);

  // ------------------------------------------------------------ doors
  for (const d of W.doors) {
    if (d.interior) {
      G.doorSpawns[d.interior] = d.spawn;
      let locked = null;
      if (d.sunday) {
        // always locked — except on a Sunday morning, while the whole valley is at the Liturgy
        // (world/sundayHouses.js; systems/sundayHouses.js sends you out when they come back)
        locked = () => !sundayOpen() && !G.flags['guest_' + d.owner];
        locked.msg = d.msg ?? HOUSE_LOCKED[hashStr(d.lot || d.name || 'x') % HOUSE_LOCKED.length];
      } else if (d.interior.startsWith('house_') && d.interior !== 'house_abandoned') {
        locked = () => night() && !G.flags['guest_' + d.owner];
        locked.msg = NIGHT_LOCKED;
      } else if (d.interior === 'bank') {
        locked = () => { const h = G.clock ? G.clock.hours : 12; return !!G.flags.bankBankrupt || h < 9 || h >= 17; };
        Object.defineProperty(locked, 'msg', { get: () => (G.flags.bankBankrupt ? 'Locked, and boarded up. "FALIMENT." Through the glass you can see the vault, open, and in it, nothing in particular.' : 'Locked. "BANK-COR. PROGRAM 9:00 – 17:00." Below, in pencil: «Revenim mâine, în aceeași tonalitate.»') });
      } else if (d.interior === 'school') {
        locked = () => { const h = G.clock ? G.clock.hours : 12; return h < 7.5 || h >= 15; };
        locked.msg = 'Locked. School is out. A child has written «VACANȚĂ!» on the door in chalk, months too early.';
      } else if (d.interior === 'clinic_sus') {
        locked = () => { const h = G.clock ? G.clock.hours : 12; return h < 8 || h >= 16; };
        locked.msg = 'Locked. "DISPENSAR UMAN. PROGRAM: 8–16. URGENȚE: STRIGAȚI TARE." You shout. A dog answers.';
      } else if (d.interior === 'factory_vault') {
        locked = { key: 'vaultKey', msg: 'Locked. A steel door the size of a garage, a wheel that does not turn, and a keyhole for a key you do not have. Stamped into the steel: «DEPOZITUL STRATEGIC NR. 1 — CHEIA LA DIRECTOR».' };
      } else if (d.interior === 'plm' || d.interior === 'pnm') {
        // the two parties of Ulița Prunilor (world/parties.js)
        const close = d.interior === 'plm' ? 20 : 21;
        locked = () => { const h = G.clock ? G.clock.hours : 12; return h < 8 || h >= close; };
        locked.msg = d.interior === 'plm'
          ? 'Locked. "PROGRAM: 8:00 – 20:00." Through the glass, the Mayor\'s portrait watches the street, and the ballot box, already full.'
          : 'Locked. "PROGRAM: 8:00 – 21:00 (FIX)." Under it, in capitals: «PUNCTUALITATEA ESTE O FORMĂ DE RESPECT. — C.V.T.»';
      } else if (d.lockFn) {
        // a door that knows its own hours (the conac on the plateau: world/plateau.js)
        locked = d.lockFn;
      } else if (d.interior === 'sapca') {
        // the Șapca (world/sapca.js): open eight to eight — but for the Sunday the Liga stood for, and the
        // morning behind Costel's chain (questsBonRoad.js: faraRosii; world/sitesRoads.js)
        locked = () => { const h = G.clock ? G.clock.hours : 12; return h < 8 || h >= 20 || !!sapcaShut(); };
        locked.msg = () => SAPCA_SHUT_MSG[sapcaShut()] || 'Closed. «PROGRAM: 8:00 – 20:00». Behind the glass, in the dark, rows and rows of red jars, like an audience waiting.';
      } else if (d.interior === 'camin') {
        // the Căminul Cultural (world/camin.js), closed «for renovation» since 2004: its key, Doamna
        // Mirela's copy of it, or Costel and a piece of wire (they leave it open for good)
        locked = () => true;
        locked.key = 'cheieCamin';
        locked.msg = 'Căminul Cultural is closed. «ÎNCHIS PENTRU RENOVARE (din 2004).» The next cultural event is scheduled for «later».';
      } else if (d.interior === 'bloc') {
        // Bloc A1 (world/bloc.js): open on a Sunday morning, to whoever signed the Colonel's register today,
        // to a resident's buzz on the intercom (once it works again), to the key of the stairwell
        locked = () => !blocDoorOpen();
        locked.msg = () => blocDoorMsg();
      } else if (d.interior === 'primarie') {
        locked = () => { const h = G.clock ? G.clock.hours : 12; return h < 7.5 || h >= 20; };
        locked.msg = 'Locked. "PROGRAM CU PUBLICUL: 08:00 – 16:00. ACUM: ÎNCHIS." It does not say when "now" ends.';
      }
      addLoadDoor(cell, { pos: d.pos, target: d.interior, spawn: 'door', name: d.name, id: 'ext:' + d.interior, locked, onLocked: d.interior === 'factory_vault' ? () => { if (!G.quests.isActive('vault') && !G.quests.isDone('vault')) G.quests.start('vault'); } : undefined });
    } else {
      const msg = d.msg ?? (d.locked === 'bloc' ? 'The intercom has not worked since 1997. Someone has written "SUNAȚI TARE" next to it. You knock loudly. Nothing.'
        : d.locked === 'camin' ? 'Căminul Cultural is closed. The next cultural event is scheduled for "later".'
          : HOUSE_LOCKED[hashStr(d.lot || d.name || 'x') % HOUSE_LOCKED.length]);
      addLoadDoor(cell, { pos: d.pos, target: null, name: d.name, id: 'ext:' + (d.lot || d.name), locked: { msg } });
    }
  }

  // ------------------------------------------------------------ map footprints
  const seen = new Set();
  const fps = [];
  for (const arr of cell.col.grid.values()) {
    for (const s of arr) {
      if (seen.has(s.id)) continue;
      seen.add(s.id);
      if (s.y1 - s.y0 < 2.2) continue;
      if (s.t === 0) {
        const w = s.x1 - s.x0, d = s.z1 - s.z0;
        if (w < 2.2 || d < 2.2 || w * d < 9 || w * d > 2500) continue;
        fps.push({ x: (s.x0 + s.x1) / 2, z: (s.z0 + s.z1) / 2, w, d, rot: 0 });
      } else if (s.t === 1) {
        if (s.hx < 1.1 || s.hz < 1.1 || s.hx * s.hz * 4 < 9) continue;
        fps.push({ x: s.cx, z: s.cz, w: s.hx * 2, d: s.hz * 2, rot: Math.atan2(s.s, s.c) });
      }
    }
  }
  W.footprints = fps;

  // ------------------------------------------------------------ notice board & Form 27/B
  if (W.noticeBoard) {
    const nb = W.noticeBoard, c = Math.cos(nb.rot), sn = Math.sin(nb.rot);
    const at = (lx, ly, lz) => V(nb.x + lx * c + lz * sn, nb.y + ly, nb.z - lx * sn + lz * c);
    addActivator(cell, { pos: at(-0.4, 1.5, 0.12), radius: 0.4, verb: 'Citește Avizierul', sub: 'Notice board', onUse: () => G.ui.openBook('notice') });
    addActivator(cell, {
      pos: at(0.62, 1.15, 0.12), radius: 0.3, verb: 'Ia Formularul 27/B', sub: 'A stack of identical forms, held down by a stone',
      cond: () => !G.inventory.has('request') && !G.inventory.has('requestStamped') && G.quests.stage('fence') < 40,
      onUse: () => { G.inventory.add('request'); G.audio?.play('page'); },
    });
  }

  // ------------------------------------------------------------ statue of Ion Borcănescu
  const y0 = groundY(0, 0);
  addActivator(cell, {
    pos: V(0, y0 + 1.6, -0.9), radius: 0.55, verb: 'Citește Placa', sub: 'Statue of Ion Borcănescu',
    onUse: () => {
      G.ui.openBook('statuePlaque');
      G.achieve('statue');
    },
  });

  // ------------------------------------------------------------ Baba Maria's hundred jars
  const maria = LOTS.find((l) => l.id === 'maria');
  if (maria?.jarShed) {
    const js = maria.jarShed;
    const pos = V(js.x, js.y + 1.2, js.z);
    addActivator(cell, {
      pos, radius: 1.9, noOcclusion: true, verb: 'Numără Borcanele', sub: 'Baba Maria\'s shed. It smells of glass.', priority: -0.2,
      onUse: () => {
        G.flags.countedJars = (G.flags.countedJars || 0) + 1;
        G.flags.sawJarShed = true;
        const n = G.flags.countedJars;
        G.ui.notify(n === 1 ? 'You count the jars. One hundred empty jars, washed, labelled "GOL", waiting.' : n === 2 ? 'You count them again. One hundred. Of course. Baba Maria counts them every morning.' : 'One hundred. They are still one hundred. Some things in this valley do not change.');
        G.skills.use('preservation', 1);
        events.emit('counted100');
      },
    });
    addContainer(cell, {
      id: 'maria:jarShed', name: 'One Hundred Empty Jars', ro: 'Borcanele Goale', verb: 'Ia din', pos: V(js.x, js.y + 0.7, js.z), radius: 1.6,
      contents: [['jarEmpty', 100]], owner: 'mariaShed', range: 3.2,
    });
  }

  // ------------------------------------------------------------ Tanti Geta's jar, under the bus stop bench
  if (!G.quests.isDone('geta')) {
    const gy = groundY(9.2, 128) + 0.15;
    spawnItem(cell, 'jarGeta', 9.35, gy, 128.35, { uid: 'busstop:jarGeta', owner: 'free' });
  }

  // ------------------------------------------------------------ the Dacia on blocks, and the tractor
  if (W.daciaTrunk) {
    // (it moves with the car, once the car moves: entities/dacia.js)
    W.daciaTrunkAct = addActivator(cell, {
      pos: W.daciaTrunk, radius: 0.6, verb: () => (G.flags.daciaOpened ? 'Examinează Portbagajul' : 'Deschide Portbagajul'), sub: () => (G.flags.costelCarFixed ? 'Dacia 1300, on four wheels (for dignity)' : 'Dacia 1300, on blocks since 2003'),
      onUse: () => {
        if (G.flags.daciaOpened) { G.ui.notify('The trunk is empty, apart from a 1994 road map of a road that was never built.'); return; }
        if (!G.inventory.has('daciaKey')) { G.audio?.play('locked'); G.ui.notify('Locked. A Dacia key would open it. Any Dacia key, probably. That is the problem with Dacia keys.'); return; }
        G.flags.daciaOpened = true;
        G.audio?.play('unlock');
        G.inventory.add('daciaKey2');
        G.ui.notify('The key fits. The trunk opens with the sound of 1983. Inside: another key.');
        if (G.quests.isActive('dacia')) G.quests.setStage('dacia', 20);
      },
    });
  }
  if (W.tractorBox) {
    addActivator(cell, {
      pos: W.tractorBox, radius: 0.55, verb: () => (G.flags.tractorOpened ? 'Examinează Tractorul' : 'Deschide Lada Tractorului'), sub: 'U-650, abandoned in 1991 mid-sentence',
      onUse: () => {
        if (G.flags.tractorOpened) { G.ui.notify('The toolbox is empty. The tractor looks relieved.'); return; }
        if (!G.inventory.has('daciaKey2')) { G.audio?.play('locked'); G.ui.notify('The toolbox of the tractor is locked. The lock says "U-650".'); return; }
        G.flags.tractorOpened = true;
        G.audio?.play('unlock');
        G.inventory.add('swordPepper');
        G.ui.notify('Inside, wrapped in a 1987 newspaper: a sword. A note: "For when the peppers revolt. — Ion B."');
        G.quests.complete('dacia');
      },
    });
  }

  // ------------------------------------------------------------ the generator
  if (W.generator) {
    addActivator(cell, {
      pos: W.generator.pos, radius: 0.9, verb: () => (G.flags.power ? 'Ascultă Generatorul' : 'Examinează Generatorul'), sub: 'Generatorul Comunal, 1981',
      onUse: () => {
        if (G.flags.power) { G.audio?.play('generator'); G.ui.notify('It hums. It is the happiest it has been since 1989.'); return; }
        if (!G.quests.isActive('generator') && !G.quests.isDone('generator')) G.ui.notify('Silent. A green beast from 1981, with a sign that says NU ATINGEȚI. Nea Gică is sure it was sabotage.');
        else G.ui.notify('Silent. Costel will know what to do. Costel always knows what to do. It usually involves wire.');
      },
    });
    // the generator hum, once fixed
    cell.updaters.push({
      t: 0,
      update(dt) {
        if (!G.flags.power || !G.audio?.ready) return;
        this.t -= dt;
        if (this.t > 0) return;
        this.t = 0.45;
        const d = G.player.pos.distanceTo(W.generator.pos);
        if (d < 18) G.audio.burst(0.4, { f: 95, q: 3, vol: 0.12 * (1 - d / 18), type: 'bandpass' });
      },
    });
  }

  // ------------------------------------------------------------ «Patru Roți»: the Dacia wheels Costel lost
  spawnItem(cell, 'wheelDacia', 169.08, groundY(169.08, -170.12), -170.12, { uid: 'forest:wheelBus', owner: 'free', rot: 0.42 + Math.PI / 2 });
  spawnItem(cell, 'wheelDacia', -11.1, groundY(-11.1, 131.5), 131.5, { uid: 'yard:wheelAbandoned', owner: 'free', rot: 1.2 });

  // ------------------------------------------------------------ Nea Tache's rubbish fire
  buildTrashFire(W, cell);

  // ------------------------------------------------------------ the great communal cauldron
  buildCauldron(W, cell);
  distanceCullItems(cell);

  // ------------------------------------------------------------ benches and wells
  for (const b of W.benches) {
    addActivator(cell, {
      pos: b.pos, radius: 0.5, verb: 'Stai pe Bancă', sub: 'Sit, wait, or sleep (badly)', priority: -0.4, range: 2.2,
      onUse: () => G.ui.openWait({ bench: true }),
    });
  }
  for (const w of W.wells) {
    addActivator(cell, {
      pos: w, radius: 0.6, verb: 'Bea Apă din Fântână', sub: 'Fântână', priority: -0.2,
      onUse: () => {
        G.audio?.play('drink');
        G.player.heal(4);
        G.player.stamina = G.player.maxStamina;
        G.ui.notify(['The water is cold enough to remember the 1970s.', 'Cold, clear, and slightly metallic. Like the 1970s.', 'You drink. Somewhere, a grandmother shouts that it is too cold and you will get sick.'][Math.floor(Math.random() * 3)]);
      },
    });
  }
  void stat;
}

// Every night between one and half past three, Nea Tache burns his rubbish in a barrel
// behind his house: plastic, slippers, a raincoat. The fire burns only while he is
// really there (he comes out when nobody watches the yard) and stops for good once
// somebody calls it in on Agent-șef Bulă's station.
function buildTrashFire(W, cell) {
  const { x, z } = TRASH_FIRE;
  const y = G.terrain.getHeight(x, z);
  const p = W.p;
  p.push(x, y, z, 0.3);
  p.cyl('metalRust', 0.3, 0.3, 0.88, 0, 0, 0, { seg: 10, color: 0x8a5a3a, col: true, open: true, tm: 0.6 });
  p.cyl('paint', 0.285, 0.285, 0.01, 0, 0.62, 0, { seg: 10, color: 0x1a1612, cast: false });
  for (const yy of [0.14, 0.7]) p.cyl('metal', 0.31, 0.31, 0.04, 0, yy, 0, { seg: 10, color: 0x4a3a2a, cast: false });
  for (let i = 0; i < 6; i++) { const a = i * 1.05; p.box('paint', 0.06, 0.06, 0.012, Math.sin(a) * 0.303, 0.28, Math.cos(a) * 0.303, { ry: a, color: 0x1a1210, cast: false }); }
  // what is waiting its turn
  p.box('bagPlastic', 0.5, 0.36, 0.4, 0.95, 0, 0.3, { color: 0x2a2a2e, ry: 0.3 });
  p.box('bagPlastic', 0.42, 0.3, 0.36, 1.15, 0, -0.3, { color: 0x3a4a6a, ry: -0.2 });
  p.box('paint', 0.28, 0.08, 0.12, 0.62, 0, -0.62, { color: 0x7a3a4a, ry: 0.8 });
  p.box('paint', 0.28, 0.08, 0.12, 0.85, 0, -0.75, { color: 0x7a3a4a, ry: 0.4 });
  p.box('wood', 0.04, 0.04, 1.3, -0.5, 0.0, 0.7, { ry: 0.9, color: 0x5a4028, cast: false });
  p.pop();
  const fire = new Particles(120, { texture: 'glow', additive: true, scale: 1 });
  const smoke = new Particles(90, { texture: 'puff', scale: 1 });
  cell.group.add(fire.points, smoke.points);
  const burning = () => {
    if (G.flags.trashCaught || G.flags.trashDoused) return false;
    const t = G.npcById?.('tache');
    return !!t && !t.hidden && !!t.slot?.burn && t.cell === cell;
  };
  cell.addLight(V(x, y + 1.1, z), { color: 0xff7030, intensity: 6, distance: 12, flicker: 0.5, on: burning });
  let ft = 0, st = 0, ct = 0;
  cell.updaters.push({
    update(dt) {
      const b = burning();
      if (b) {
        const cam = G.camera.position;
        if ((cam.x - x) ** 2 + (cam.z - z) ** 2 < 160 * 160) {
          ft -= dt; st -= dt;
          if (ft <= 0) { ft = 0.05; fire.emit(x + (Math.random() - 0.5) * 0.3, y + 0.85, z + (Math.random() - 0.5) * 0.3, 0, 0.9 + Math.random() * 0.6, 0, { life: 0.6, s0: 0.5, s1: 0.1, alpha: 0.9, color: [1, 0.45 + Math.random() * 0.25, 0.15], drag: 0.6 }); }
          if (st <= 0) { st = 0.22; smoke.emit(x, y + 1.3, z, 0.15, 0.7, 0.05, { life: 6, s0: 0.5, s1: 2.8, alpha: 0.32, color: [0.16, 0.15, 0.14], drag: 0.15 }); }
        }
        ct -= dt;
        if (ct <= 0) {
          ct = 0.5;
          const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z);
          if (d < 50 && !G.flags.trashSmelt && G.cells.current === cell) { G.flags.trashSmelt = true; G.ui.notify('A smell of burning plastic, rubber slippers and bad decisions. Somebody is burning rubbish, close by.'); }
          if (d < 24 && !G.flags.trashSeen && G.cells.current === cell) {
            G.flags.trashSeen = true;
            if (G.quests.isActive('nightFire')) G.ui.notify('There: behind Nea Tache\'s house, a barrel of fire, and Nea Tache stirring it with a stick. Now: the station.');
          }
        }
      }
      fire.update(dt, null);
      smoke.update(dt, null);
    },
  });
  addActivator(cell, {
    pos: V(x, y + 0.9, z), radius: 0.45, verb: () => (burning() ? (G.inventory.has('statie') && G.quests.isActive('nightFire') ? 'Raportează pe Stație' : 'Privește Focul') : 'Examinează Butoiul'),
    sub: () => (burning() ? 'Plastic, slippers, a raincoat. In flagrant.' : G.flags.trashDoused ? 'Wet ash. The firemen were here. Nea Tache takes his rubbish to the container now, and a fine to the Primărie.' : G.flags.trashCaught ? 'Cold. Nea Tache takes his rubbish to the container now, swearing.' : 'A rusty barrel, black inside. It smells of plastic.'),
    onUse: () => {
      if (burning() && G.inventory.has('statie') && G.quests.isActive('nightFire')) { G.trashFire.radio(); return; }
      if (burning()) { G.ui.notify('The barrel roars. The smoke is black and smells of 1987. Nea Tache looks at you and stirs harder.'); return; }
      G.ui.notify(G.flags.trashDoused ? 'Wet ash, a melted slipper, and the bootprints of two firemen. The barrel has retired.' : G.flags.trashCaught ? 'Cold ash and a melted slipper. The barrel has retired.' : 'Ash, a melted bag, half a slipper. Somebody burns things here, at night.');
    },
  });
  // the station: calling it in, in flagrant, or waking Bulă up for nothing
  const radioLine = (who, text, dur = 4) => { G.audio?.play('radio'); G.ui.subtitle(who, text, dur); };
  G.trashFire = {
    burning,
    radio() {
      const q = G.quests;
      const st = q.stage('nightFire');
      if (!q.isActive('nightFire') || st >= 30) { radioLine('Stația', '*ksshh* …zzz… the sandwich is evidence… zzz… *ksshh*'); return; }
      const d = Math.hypot(G.player.pos.x - x, G.player.pos.z - z);
      if (!burning() || d > 16 || G.cells.current !== cell) {
        const h = G.clock ? G.clock.hours : 12;
        const lines = h >= 7 && h < 21.5
          ? ['*ksshh* Agent-șef Bulă here. Is it in flagrant? No? Then why are you calling? This is a police radio, not a telephone. *ksshh*', '*ksshh* I can hear you, I can see you through the window, and you are not catching anybody. In flagrant! At night! *ksshh*']
          : ['*ksshh* …zzz… who… is it burning? Where? Not where you are? Then call me from where it is burning… zzz… *ksshh*', '*ksshh* Agent-șef… zzz… «in flagrant» means while he is doing it, citizen. Go closer. Quietly. *ksshh*'];
        radioLine('Stația', lines[Math.floor(Math.random() * lines.length)], 5);
        return;
      }
      if (this._busy) return;
      this._busy = true;
      G.flags.trashSeen = true;
      const tache = G.npcById('tache');
      radioLine('Stația', '*ksshh* …zzz… Postul de Poliție Borcanu de Jos… zzz… who is it? Do you know what time it is?', 4);
      setTimeout(() => G.ui.notify('You report: Nea Tache, his back yard, a barrel of burning plastic. In flagrant.'), 3800);
      setTimeout(() => radioLine('Agent-șef Bulă (stația)', '*ksshh* TACHE! I can hear the fire from here! In the name of the law, put it out! I am coming! *ksshh* …I am putting on my boots.', 5), 6200);
      setTimeout(() => { tache?.say('Who told on me? Mitică told! …Fine. FINE. I am putting it out. The slippers were Mitică\'s anyway.', { force: true }); }, 11500);
      setTimeout(() => {
        G.flags.trashCaught = true;
        G.quests.setStage('nightFire', 30);
        radioLine('Agent-șef Bulă (stația)', '*ksshh* …the boots are wet. I am not coming after all. Bring me the station tomorrow. Good work, citizen. Over. *ksshh*', 5);
        G.skills.use('gossip', 2);
        this._busy = false;
      }, 16500);
    },
  };
}

// A four-hundred-litre cauldron on a tripod in the square, waiting all year.
// The great cauldron of the Boiling, on its tripod over the firewood.
export function cauldronModel(w) {
  const p = w.p;
  for (let i = 0; i < 3; i++) {
    const a = i / 3 * Math.PI * 2;
    p.box('metal', 0.08, 1.9, 0.08, Math.cos(a) * 0.95, 0, Math.sin(a) * 0.95, { color: 0x2a2a2a, rz: Math.cos(a) * 0.32, rx: -Math.sin(a) * 0.32 });
  }
  p.cyl('metal', 0.72, 0.55, 0.85, 0, 0.55, 0, { seg: 14, color: 0x3a3632 });       // the pot
  p.cyl('metal', 0.76, 0.76, 0.08, 0, 1.38, 0, { seg: 14, color: 0x2a2826 });       // rim
  for (let i = 0; i < 7; i++) {
    const a = i / 7 * Math.PI * 2;
    p.box('wood', 0.12, 0.12, 0.9, Math.cos(a) * 0.35, 0.05, Math.sin(a) * 0.35, { ry: -a, rx: 0.15, color: 0x5a3e24 }); // firewood
  }
  for (let i = 0; i < 10; i++) {
    const a = i / 10 * Math.PI * 2;
    p.box('stoneWall', 0.3, 0.2, 0.25, Math.cos(a) * 1.1, 0, Math.sin(a) * 1.1, { ry: -a, color: 0x9a948a });
  }
  p.box('wood', 0.06, 0.06, 1.8, 0.4, 1.5, 0.1, { rx: -0.9, ry: 0.4, color: 0x8a6a40 });  // the giant spoon
  p.cyl('wood', 0.16, 0.16, 0.05, 0.4, 0.82, 0.92, { color: 0x8a6a40, seg: 8 });
}

function buildCauldron(W, cell) {
  const { x, z } = CAULDRON;
  const y = G.terrain.getHeight(x, z);
  const g = buildPropGroup(cauldronModel);
  g.position.set(x, y, z);
  cell.group.add(g);
  cell.col.addCircle(x, z, 1.05, y, y + 1.45);
  // zacuscă surface, visible during the Boiling
  const surf = new THREE.Mesh(new THREE.CircleGeometry(0.68, 18), new THREE.MeshLambertMaterial({ color: 0xa83c18, emissive: 0x401006 }));
  surf.rotation.x = -Math.PI / 2;
  surf.position.set(x, y + 1.3, z);
  surf.visible = false;
  cell.group.add(surf);
  // fire and steam
  const fire = new Particles(160, { texture: 'glow', additive: true, scale: 1 });
  const steam = new Particles(120, { texture: 'puff', scale: 1 });
  cell.group.add(fire.points, steam.points);
  const fireLight = cell.addLight(V(x, y + 0.6, z), { color: 0xff8a3a, intensity: 9, distance: 12, flicker: 0.35, on: () => !!G.flags.cauldronLit });
  void fireLight;
  let ft = 0, stt = 0;
  cell.updaters.push({
    update(dt) {
      const lit = !!G.flags.cauldronLit;
      surf.visible = lit;
      if (lit && G.player.pos.distanceToSquared(g.position) < 90 * 90) {
        ft -= dt; stt -= dt;
        if (ft <= 0) { ft = 0.03; fire.emit(x + (Math.random() - 0.5) * 0.7, y + 0.15, z + (Math.random() - 0.5) * 0.7, 0, 0.9 + Math.random() * 0.6, 0, { life: 0.7, s0: 0.6, s1: 0.1, alpha: 0.9, color: [1, 0.55 + Math.random() * 0.2, 0.2], drag: 0.5 }); }
        if (stt <= 0) { stt = 0.12; steam.emit(x + (Math.random() - 0.5) * 0.8, y + 1.4, z + (Math.random() - 0.5) * 0.8, 0.05, 0.6, 0, { life: 3.5, s0: 0.5, s1: 2.2, alpha: 0.25, color: [0.9, 0.9, 0.9], drag: 0.2 }); }
        surf.material.emissive.setRGB(0.25 + Math.sin(G.time * 3) * 0.05, 0.06, 0.02);
      }
      fire.update(dt, null);
      steam.update(dt, null);
    },
  });
  addActivator(cell, {
    pos: V(x, y + 1.3, z), radius: 0.9, verb: 'Examinează Cazanul', sub: 'Cazanul Comunal, 400 de litri',
    onUse: () => {
      if (G.quests.stage('boiling') === 20 || G.quests.stage('boiling') === 30) { G.ui.notify('Doamna Floarea is guarding it. Speak to her first. Nobody touches the cauldron without Doamna Floarea.'); return; }
      if (G.quests.isDone('boiling')) { G.ui.notify('The cauldron is scrubbed, cold and proud. It will wait another year. It is good at waiting.'); return; }
      G.ui.notify('Four hundred litres of cast iron. It has boiled zacuscă since 1952, through four regimes and two currencies. It is waiting for the Great Boiling.');
    },
  });
  W.cauldron = { group: g, x, z, y, surf };
}

// Small things far away are not worth drawing: world items and loot beyond 70 m.
export function distanceCullItems(cell) {
  let t = 0;
  cell.updaters.push({
    update(dt) {
      t -= dt;
      if (t > 0) return;
      t = 0.4;
      const c = G.camera.position;
      for (const it of cell.interactables) {
        if (it.kind !== 'item' || !it.mesh) continue;
        it.mesh.visible = (it.pos.x - c.x) ** 2 + (it.pos.z - c.z) ** 2 < 70 * 70;
      }
      for (const e of G.enemies) if (e.cell === cell) e.root.visible = (e.pos.x - c.x) ** 2 + (e.pos.z - c.z) ** 2 < 110 * 110;
    },
  });
}
