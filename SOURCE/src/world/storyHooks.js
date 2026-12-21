// The small places the story needs, in the world as it already stood: the papers in the archive of
// the Primărie, the crates of tomato wine in the church, the trapdoor under Dr. Ceapă's rug, the
// throne in the Strategic Reserve, the strings of drying mushrooms in their tower, the barrel of
// soaking beans by the other tower, the ballot boxes, the four graves of the voters who still vote,
// Doamna Floarea's summer stove and her basket of peppers, Vânătoru's shed, the cooking fires.
import * as THREE from 'three';
import { G } from '../game.js';
import { WorldCtx, signAt, crate, barrel, groundedPost } from './props.js';
import * as F from './furniture.js';
import { signTextures } from './signs.js';
import { addActivator, spawnItem, checkWitness } from '../systems/interaction.js';
import { events } from '../engine/events.js';
import { TOWERS, roadAt } from './layout.js';
import { CEAUNARI_SPOTS as CS } from './ceaunari.js';
import { CAULDRON_IUGA } from './plateau.js';
import { towerHatch } from './onionTemple.js';
import { openCook } from '../systems/cooking.js';

const PI = Math.PI;
const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = () => G.quests;
const has = (id, n = 1) => !!G.inventory?.has(id, n);
const note = (t, k) => G.ui.notify(t, k);

// a clear disc of ground (no collider, no road) as near to (x, z) as there is
export function freeSpot(W, x, z, r = 0.8, maxR = 12) {
  const col = W.cell.col;
  const clear = (px, pz) => {
    if (roadAt(px, pz)) return false;
    for (const s of col.query(px - r, pz - r, px + r, pz + r)) if (!s.dyn && col.overlaps(s, px, pz, r)) return false;
    return true;
  };
  if (clear(x, z)) return [x, z];
  for (let d = 0.5; d <= maxR; d += 0.5) {
    for (let k = 0; k < 16; k++) {
      const a = (k / 16) * PI * 2, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d;
      if (clear(px, pz)) return [px, pz];
    }
  }
  return [x, z];
}

// ---------------------------------------------------------------- outside
export const STORY_SPOTS = {};      // where the hooks ended up (filled in at build time; the tests read it)

export function buildStoryHooks(W) {
  const p = W.p, cell = W.cell;
  const gy = (x, z) => W.ground(x, z);

  // Doamna Floarea's summer stove, at the edge of her garden, and the basket of peppers on its bench
  {
    const [x, z] = freeSpot(W, -35.5, 57.5, 1.3);
    STORY_SPOTS.stove = [x, z];
    const y = gy(x, z);
    p.push(x, y, z, PI / 2);
    p.box('brick', 1.3, 0.85, 0.75, 0, 0, 0, { tm: 0.6, color: 0xc8a48a });
    p.box('metal', 1.32, 0.05, 0.77, 0, 0.85, 0, { color: 0x2a2a2a });
    p.box('fire', 0.35, 0.2, 0.02, 0, 0.2, 0.39, { cast: false });
    p.cyl('brick', 0.14, 0.14, 1.5, -0.45, 0.85, -0.2, { seg: 6, color: 0xa86a4a });
    p.cyl('paint', 0.26, 0.22, 0.3, 0.25, 0.9, 0, { seg: 10, color: 0x2c2c2e });                 // her ceaun
    p.box('wood', 1.0, 0.45, 0.35, 0, 0, -0.75, { color: 0x7a5a38 });                             // the bench
    p.cyl('wicker', 0.2, 0.16, 0.18, 0.3, 0.45, -0.75, { seg: 10, color: 0xc8a070 });            // the basket
    for (let i = 0; i < 5; i++) p.sphere('paint', 0.06, 0.3 + Math.cos(i * 1.3) * 0.09, 0.62, -0.75 + Math.sin(i * 1.3) * 0.09, { color: i % 2 ? 0xc8261a : 0xe0b020, cast: false });
    p.pop();
    cell.col.addOBB(x, z, 0.68, 0.4, PI / 2, y, y + 1.0);
    cell.col.addOBB(x + 0.75, z, 0.2, 0.52, PI / 2, y, y + 0.5);
    cell.addLight(V(x, y + 0.5, z), { color: 0xff8040, intensity: 1.6, distance: 4, flicker: 0.4 });
    addActivator(cell, { pos: V(x, y + 1.0, z), radius: 0.7, verb: 'Gătește zacuscă', sub: 'Plita de vară a Doamnei Floarea', onUse: () => openCook('floarea') });
    addActivator(cell, {
      pos: V(x + 0.75, y + 0.6, z - 0.3), radius: 0.4, priority: -0.2, verb: 'Coșul cu ardei', sub: 'Pentru Marea Fierbere',
      onUse() {
        if (Q().isActive('fierbere') && has('ardeiSpecial') && !G.flags.fierbereSabotaged) {
          const h = G.clock?.hours ?? 12, nearF = G.npcById('floarea'), seen = nearF && !nearF.hidden && nearF.cell === G.cells.current && nearF.pos.distanceTo(G.player.pos) < 18;
          if (seen && h >= 6 && h < 20) { note('Doamna Floarea is in the garden, and Doamna Floarea sees everything. At night, then.', 'bad'); return; }
          G.inventory.remove('ardeiSpecial', 1);
          G.flags.fierbereSabotaged = G.clock.day;
          G.audio?.play('uiClick');
          note('A pinch of red powder over the peppers in the basket. It looks like paprika. It is not paprika. Somewhere a cauldron will burn, and nobody will know why.', 'bad');
          events.emit('story:fierbere', {});
          return;
        }
        note('Her basket of peppers for the Boiling: red, yellow, and one that looks back at you. Nobody touches the basket.');
      },
    });
  }

  // the Ceaunari's fire: Fănel lends you a corner of it
  {
    const [fx, fz] = CS.fire;
    STORY_SPOTS.ceaunariFire = [fx, fz];
    addActivator(cell, { pos: V(fx + 1.6, gy(fx, fz) + 0.9, fz - 0.6), radius: 0.9, priority: -0.4, verb: 'Gătește zacuscă', sub: 'Focul Ceaunarilor', onUse: () => openCook('ceaunari') });
  }

  // the bulion cauldron on the plateau
  addActivator(cell, { pos: V(CAULDRON_IUGA.x + 1.2, gy(CAULDRON_IUGA.x, CAULDRON_IUGA.z) + 1.0, CAULDRON_IUGA.z), radius: 0.9, verb: 'Gătește zacuscă', sub: 'Cazanul de bulion', onUse: () => openCook('platou') });

  // four graves of voters who still vote (systems/story: «The Dead Vote»)
  const GRAVES = [['Popescu Ion', '1931 – 1998'], ['Ionescu Maria', '1925 – 2003'], ['Vasilescu Gheorghe', '1940 – 2011'], ['Dumitrescu Aurel', '1919 – 1987']];
  STORY_SPOTS.graves = [];
  GRAVES.forEach(([name, years], i) => {
    const [x, z] = freeSpot(W, 58.5 + i * 2.6, -37.2, 0.7, 8);
    STORY_SPOTS.graves.push([x, z]);
    const y = gy(x, z);
    p.push(x, y, z, PI);
    p.box('stoneWall', 0.62, 0.95, 0.14, 0, 0, 0, { color: 0x9a968c });
    p.box('stoneWall', 0.75, 0.1, 1.6, 0, 0, 0.75, { color: 0x8a867c });
    signAt(W, `${name.toUpperCase()}\n${years}`, 'stone', 0.56, 0.36, 0, 0.62, 0.075, { px: 40, back: false });
    p.box('paint', 0.07, 0.07, 0.07, 0.18, 0.95, 0, { color: 0xe8761a, cast: false });          // a PLM rosette, fresh
    p.pop();
    cell.col.addOBB(x, z, 0.32, 0.1, PI, y, y + 1.0);
    addActivator(cell, {
      pos: V(x, y + 0.7, z - 0.15), radius: 0.45, verb: 'Citește piatra', sub: name,
      onUse() {
        const k = 'grave_' + i;
        G.flags['graveRead_' + i] = true;                // (the receipt of prophecy counts them: data/bon.js)
        note(`«${name}, ${years}. Odihnă veșnică.» A fresh orange rosette of the PLM is pinned to the stone. The earth in front of it has been turned over, recently, from below.`);
        if (Q().stage('morti') === 20 && !G.flags[k]) {
          G.flags[k] = true;
          events.emit('story:grave', { i });
          // the fourth stone read, with the roll in the bag: the dates go into its margin (a proof for the Prefecture)
          if ([0, 1, 2, 3].every((j) => G.flags['grave_' + j]) && has('listaElectorala') && !has('listaAdnotata') && !Q().isActive('lista')) {
            G.inventory.remove('listaElectorala', 1);
            G.inventory.add('listaAdnotata', 1, { silent: true });
            setTimeout(() => note('Beside four names on the PLM\'s roll you write four dates of death, copied off the stones. It is a different book now: the Electoral Roll, annotated. The Prefecture will want to see it.'), 1800);
          }
        }
        if (Q().isActive('lista')) events.emit('story:listaGrave', { i });
      },
    });
  });
  // the newest graves, where the corrupt road copies names (at night)
  {
    const [x, z] = freeSpot(W, 84, -60, 1.0, 8);
    STORY_SPOTS.newGraves = [x, z];
    addActivator(cell, {
      pos: V(x, gy(x, z) + 0.8, z), radius: 1.6, verb: 'Copiază numele de pe morminte', sub: 'Mormintele noi', cond: () => Q().isActive('lista') && !G.flags.listaCopied,
      onUse() {
        const h = G.clock?.hours ?? 12;
        if (!(h >= 22 || h < 5)) { note('People are watering the graves, lighting candles, watching you. Not in daylight. At night.', 'bad'); return; }
        if (!has('listaElectorala')) { note('You need the electoral roll to copy the names into. The Mayor has it, or his desk does.'); return; }
        G.flags.listaCopied = true;
        G.clock.advance(1);
        note('By the light of the phone you copy ten names, ten dates of birth, and not the dates of death, into the roll of the PLM. Something under the third stone listens.', 'bad');
        events.emit('story:listaCopied', {});
      },
    });
  }

  // Vânătoru's shed, in the yard of the grey house by the bank
  {
    const [x, z] = freeSpot(W, 33.2, 23.0, 1.3, 8);
    STORY_SPOTS.shed = [x, z];
    const y = gy(x, z);
    p.push(x, y, z, PI);
    p.box('wood', 2.0, 1.9, 1.4, 0, 0, 0, { color: 0x7a6a52, tm: 1.4 });
    p.box('tin', 2.4, 0.06, 1.8, 0, 1.95, 0, { rx: 0.12, color: 0x8a8a84 });
    p.box('wood', 0.8, 1.6, 0.04, 0.4, 0, 0.71, { color: 0x5a4a38, cast: false });
    signAt(W, 'JOS ROȘIILE!', 'cardboard', 0.9, 0.3, -0.4, 1.4, 0.72, { px: 36, back: false });
    p.pop();
    cell.col.addOBB(x, z, 1.0, 0.7, PI, y, y + 2.0);
    addActivator(cell, {
      pos: V(x, y + 1.0, z - 0.85), radius: 0.6, verb: 'Magazia lui Vânătoru', sub: 'Pancarte, vopsea, un megafon vechi',
      onUse() {
        if (Q().isActive('raport') && has('ladaRosii') && !G.flags.vanatoruFramed) {
          G.inventory.remove('ladaRosii', 1);
          G.flags.vanatoruFramed = G.clock.day;
          note('You slide the crate of plateau tomatoes behind the placards, under a tarpaulin. «IUGA — PLATOU — 1921», on two sides. Agent-șef Bulă will know where to look.', 'bad');
          events.emit('story:framed', {});
          return;
        }
        note('Placards drying against the wall: «JOS ROȘIILE!», «ZACUSCA NU E KETCHUP!», one half-painted «ROȘIA ESTE FR—». Tins of paint, a ladder, and the smell of a man who has thought about tomatoes for thirty-five years.');
      },
    });
  }

  // the barrel of beans soaking by the door of the Bean tower
  {
    const T = TOWERS.fasole;
    const [x, z] = freeSpot(W, T.door[0] + 2.6, T.door[1] - 1.4, 0.6, 6);
    STORY_SPOTS.beanBarrel = [x, z];
    const y = gy(x, z);
    p.push(x, y, z, 0); barrel(W, { color: 0x6a4a2a }); p.cyl('paint', 0.27, 0.27, 0.02, 0, 0.8, 0, { seg: 9, color: 0xc8b88a, cast: false }); p.pop();
    addActivator(cell, {
      pos: V(x, y + 0.9, z), radius: 0.5, verb: 'Butoiul cu fasole', sub: 'La înmuiat pentru iahnie',
      onUse() {
        if (Q().isActive('sabotajFasole') && Q().stage('sabotajFasole') === 10) {
          const h = G.clock?.hours ?? 12;
          if (h >= 8 && h < 22) { note('Mitruț Păstaie is on the balcony with his bat, looking at you, and at the barrel, and at you. At night, when the tower sleeps.', 'bad'); return; }
          if (!has('jarSuspicious')) { note('Hribu said: a Suspicious Jar. The green kind. The kind nobody knows when it went in.'); return; }
          G.inventory.remove('jarSuspicious', 1);
          G.flags.beansSpoiled = G.clock.day;
          note('The Suspicious Jar goes into the soaking beans, green into white. Something in the barrel hisses, then settles. Tomorrow the iahnie of the Bean will be very memorable.', 'bad');
          events.emit('story:beans', {});
          return;
        }
        note('Beans, soaking overnight for the iahnie of the Bean. The water is the colour of history.');
      },
    });
  }

  // the stand of the Șapca at the Boiling (Doamna Rodica's jar) and the jury table: drawn by the story
  // director when the Boiling gathers (systems/story.js)
}

// ---------------------------------------------------------------- inside: hooked onto the rooms' builders
function hook(id, fn) {
  const c = G.cells?.get(id);
  if (!c || c._storyHook) return;
  c._storyHook = true;
  const b = c.builder;
  c.builder = (cell) => {
    b?.(cell);
    const W = new WorldCtx(cell, null);
    fn(W, cell);
    W.batch.build(cell.group);
    signTextures();
  };
}

export function hookInteriors() {
  // ---- the Primărie: the special files and the civil register in the archive, the stamp, the polling station
  hook('primarie', (W, cell) => {
    const p = W.p;
    p.push(2.6, 0, -2.3, -PI / 2); F.filingCabinet(W); signAt(W, 'DOSARE\nSPECIALE', 'paper', 0.36, 0.2, 0, 1.12, 0.31, { px: 36, back: false }); p.pop();
    p.push(-2.6, 0, -2.3, PI / 2); F.shelf(W, 1.2, 1.9, 4, { d: 0.4, color: 0x7a7060 }); p.pop();
    for (let i = 0; i < 12; i++) p.box('bookCover', 0.08, 0.32, 0.26, -2.6, 0.13 + Math.floor(i / 4) * 0.6, -2.75 + (i % 4) * 0.28, { color: [0x5a2a1a, 0x2a3a5a, 0x3a4a2a][i % 3], cast: false });
    signAt(W, 'STAREA CIVILĂ\n1950 – 1990', 'paper', 0.5, 0.24, -2.38, 1.92, -2.3, { px: 36, back: false, ry: PI / 2 });
    addActivator(cell, {
      pos: V(2.4, 1.0, -2.3), radius: 0.55, verb: 'Caută în «Dosare Speciale»', sub: 'Fișetul arhivei',
      onUse() {
        let found = false;
        if (!G.flags.tookDosar1947) { G.flags.tookDosar1947 = true; G.inventory.add('dosar1947', 1); G.inventory.add('statut1931', 1); found = true; note('At the bottom of the bottom drawer, under the inventories of 1991: a grey file tied with string, «DOSARUL BORCĂNESCU ION — 1947 — STRICT SECRET». Something folded inside it.'); }
        if (Q().isActive('ceaun') && !G.flags.tookContract) { G.flags.tookContract = true; G.inventory.add('contract1952', 1); found = true; note('Under «Contracte, Sfatul Popular, 1950–1960»: a contract for a cauldron of four hundred litres, signed with a thumbprint in soot.'); }
        if (!found) note('Inventories of jars, minutes of meetings about jars, a fly from 1987. Nothing else you need.');
        events.emit('story:archive', {});
      },
    });
    addActivator(cell, {
      pos: V(-2.4, 1.0, -2.3), radius: 0.55, verb: 'Răsfoiește Starea Civilă', sub: 'Registrele 1950 – 1990',
      onUse() {
        if (!G.flags.tookCertificate && (Q().isActive('mesteri') || G.flags.mesteriHint)) {
          G.flags.tookCertificate = true;
          G.inventory.add('certNastere', 1); G.inventory.add('recunoastere', 1);
          note('1976, March: «Fănică Ciprian, born the 3rd». The father\'s name crossed out, and a note in the margin. And in the folder «Corespondență nepredată», behind it: a declaration in a big welder\'s hand.');
          events.emit('story:certificate', {});
          return;
        }
        note('Births, marriages, deaths. Everybody in the valley is in here twice, and some three times. You would have to know whom you are looking for.');
      },
    });
    // the stamp for papers of the story (the Statute of 1931, the PNM's list)
    const statuteToStamp = () => has('statut1931') && !has('statut1931Stamped');
    const listToStamp = () => has('listaSustinatori') && (G.flags.semnaturi || []).length >= 5 && !G.flags.pnmRegistered && Q().stage('todor') === 20;
    addActivator(cell, {
      pos: V(-4.4, 0.95, 2.65), radius: 0.35, priority: 0.45,
      cond: () => statuteToStamp() || listToStamp(),
      verb: () => (statuteToStamp() ? 'Ștampilează Statutul' : 'Ștampilează Lista PNM'), sub: 'Ștampila Consiliului',
      onUse() {
        // (asked again here: whatever is used, and however, stamps only what is ready for it)
        if (!statuteToStamp() && !listToStamp()) { note('The stamp of the Council, on Doamna Mirela\'s desk. You have nothing it would agree to stamp.'); return; }
        if (G.removed['primarie:stamp'] && !has('stamp')) { note('The stamp is not on the desk. Somebody has it. Somebody always has it.'); return; }
        G.audio?.play('stamp');
        G.skills.use('bureaucracy', 3);
        if (statuteToStamp()) {
          G.inventory.remove('statut1931', 1); G.inventory.add('statut1931Stamped', 1);
          note('Ka-CHUNK, on every page. The Statute of 1931 is, in the eyes of the Primărie, valid again. Doamna Mirela does not look up. «I am on break,» she says. «The stamp is not.»');
          events.emit('story:statuteStamped', {});
          return;
        }
        G.flags.pnmRegistered = true;
        note('Ka-CHUNK. The PNM\'s list of supporters is registered for the election, number 2 of 2. Doamna Mirela, without looking up: «Good luck. Nobody has registered against the Mayor since 1996. He was a goat farmer. He moved to Spain.»');
        events.emit('story:pnmRegistered', {});
      },
    });
    // the polling station, kept in the corridor between elections
    p.push(1.55, 0, 6.2, -PI / 2);
    p.box('wood', 1.1, 0.75, 0.6, 0, 0, 0, { color: 0x6a4a2a, col: true });
    p.box('glass', 0.42, 0.4, 0.34, 0, 0.75, 0, { color: 0xd8e4ea, cast: false });
    p.box('metal', 0.44, 0.03, 0.36, 0, 1.15, 0, { color: 0x6a6a68, cast: false });
    signAt(W, 'SECȚIA DE VOTARE NR. 1', 'blue', 0.9, 0.18, 0, 1.5, 0.0, { px: 40, back: true });
    p.pop();
    p.push(-1.5, 0, 6.6, PI / 2);
    for (const s of [-1, 1]) p.box('metal', 0.03, 1.9, 0.03, s * 0.45, 0, -0.4, { color: 0x9a9a9a, cast: false });
    p.box('cloth', 0.95, 1.4, 0.02, 0, 0.45, -0.4, { color: 0x2a4a8a, cast: false });
    p.pop();
    addActivator(cell, {
      pos: V(1.4, 1.1, 6.2), radius: 0.45, verb: () => (Q().isActive('urna') && has('urnaPLM') ? 'Schimbă urnele' : 'Urna secției'), sub: 'Secția de votare nr. 1',
      onUse() {
        if (Q().isActive('urna') && has('urnaPLM')) {
          const day = G.flags.electionDay, h = G.clock?.hours ?? 12;
          if (G.clock.day !== day || h >= 8) { note('Not now. On election day, before eight, when the members of the commission are still at the inn, eating ciorbă.', 'bad'); return; }
          G.inventory.remove('urnaPLM', 1);
          G.flags.urnSwapped = true;
          G.audio?.play('door');
          note('The empty ballot box out under your coat, the full one in its place, the seals pressed back with a thumb. Ninety seconds. Bulă, at the door, looks at the ceiling the whole time.', 'bad');
          events.emit('story:urn', {});
          return;
        }
        note(G.flags.electionDay && G.clock.day === G.flags.electionDay ? 'The ballot box of Secția de Votare Nr. 1, sealed with wax and string. People drop their ballots in it and cross themselves.' : 'The ballot box of Secția de Votare Nr. 1, between elections: empty, sealed, waiting. Like everybody here.');
      },
    });
  });

  // ---- the church: the crates of «sacramental» wine by the iconostasis, the register, the Cutia Milei
  hook('church', (W, cell) => {
    const p = W.p;
    for (let i = 0; i < 3; i++) { p.push(-3.45, i * 0.32, -5.75 + (i % 2) * 0.05, 0.1 * i); p.box('paint', 0.6, 0.32, 0.42, 0, 0, 0, { color: 0x6a8a4a, col: i === 0 }); for (let k = 0; k < 6; k++) p.cyl('glass', 0.035, 0.035, 0.3, -0.2 + (k % 3) * 0.2, 0.05, -0.1 + Math.floor(k / 3) * 0.2, { seg: 6, color: 0x5a1010, cast: false }); p.pop(); }
    addActivator(cell, {
      pos: V(-3.45, 0.9, -5.7), radius: 0.5, verb: 'Lăzile din colț', sub: '«Vin — grad sacramental»',
      onUse() {
        if (!has('mostraVin') && (Q().isActive('vinul') || G.flags.vinHint)) { G.inventory.add('mostraVin', 1, { stolen: false }); G.flags.vinSample = true; note('Three crates of «VIN — GRAD SACRAMENTAL». You take one bottle and hold it to the candle. Under the label, a second, older one: «Iuga — Roșii Fermentate». You open it a crack. Bulion.'); events.emit('story:wine', {}); return; }
        note('Three crates of communion wine, «grad sacramental», stacked by the iconostasis. For a parish that takes communion four times a year, in thimbles, it is a great deal of wine.');
      },
    });
    p.push(3.5, 0, -5.6, -PI / 2); p.box('wood', 0.5, 1.05, 0.45, 0, 0, 0, { color: 0x4a2a14, col: true }); p.box('wood', 0.56, 0.05, 0.5, 0, 1.05, 0, { rx: -0.2, color: 0x5a3a20 }); p.pop();
    spawnItem(cell, 'registruParohial', 3.5, 1.1, -5.6, { uid: 'church:registru', owner: 'church', rot: 0.2 });
    p.push(2.9, 0, 7.2, PI); p.box('wood', 0.3, 0.9, 0.3, 0, 0, 0, { color: 0x5a3a20, col: true }); p.box('wood', 0.36, 0.3, 0.3, 0, 0.9, 0, { color: 0x6a4a2a }); p.box('metal', 0.12, 0.012, 0.02, 0, 1.2, 0, { color: 0x1a1a1a, cast: false }); p.pop();
    signAt(W, 'CUTIA MILEI', 'paper', 0.34, 0.12, 2.9, 1.42, 7.04, { px: 36, back: false, ry: PI });
    addActivator(cell, {
      pos: V(2.9, 1.2, 7.05), radius: 0.4, verb: 'Cutia Milei', sub: 'Pune 5.000 LEI',
      onUse() {
        if (G.money < 5000) { note('You have not got five thousand. You put in a prayer instead, which the box also accepts.'); return; }
        G.inventory.addMoney(-5000);
        G.audio?.play('coins');
        G.flags.milaGiven = (G.flags.milaGiven || 0) + 1;
        if (G.flags.milaGiven === 3) G.fac?.add('biserica', 2);
        note(G.flags.priestExposed || G.flags.priestRepented ? 'Five thousand into the Cutia Milei. This time, Baba Maria says, it reaches the poor. She counts it on Sundays, with the Părinte watching.' : 'Five thousand into the Cutia Milei. It falls a long way, and lands on nothing. The box is always empty, says Baba Veta. Always.');
      },
    });
  });

  // ---- the trapdoor in Dr. Ceapă's tower
  hook('tower_ceapa', (W, cell) => towerHatch(W, cell));

  // ---- the throne in the Strategic Reserve
  hook('factory_vault', (W, cell) => {
    addActivator(cell, {
      pos: V(0, 1.5, -44.6), radius: 1.3, verb: 'Așază-te pe tron', sub: 'Tronul Regelui Dovleac', cond: () => !!G.flags.pumpkinKingDead,
      onUse() {
        if (G.inventory.equipped.head !== 'crownPumpkin') { note('The throne of crates is still warm, and smells of pumpkin. Without the crown it is only a pile of crates. The peppers and the aubergines watch you from the racks, waiting for something.'); return; }
        if (G.flags.armyPledged) { note('You sit. The court bows: peppers, aubergines, a row of glowing green faces. «Long live the King!» They will march when the tomatoes come.'); return; }
        G.flags.armyPledged = true;
        G.audio?.play('cheer');
        G.player.shake = 0.4;
        note('You sit on the throne of crates, in the crown. All along the racks, from the floor to the vault, the court of the Pumpkin King turns to you: mutant peppers, mutant aubergines, hundreds of green eyes. They bow. «LONG LIVE THE KING!» When you raise the crown against the tomatoes of the plateau, they will come.', 'skill');
        events.emit('story:army', {});
      },
    });
  });

  // ---- the strings of drying mushrooms in their tower
  hook('tower_ciuperci', (W, cell) => {
    addActivator(cell, {
      pos: V(0, 2.2, -0.1), radius: 1.3, priority: -0.5, verb: 'Sforile cu ciuperci', sub: 'La uscat', cond: () => Q().isActive('sabotajCiuperci') && Q().stage('sabotajCiuperci') === 10,
      onUse() {
        if (cell.npcs.some((n) => !n.hidden)) { note('Not with the Ciupercari at the table, eating and looking at you. When the tower sleeps: after eleven, when Nea Hribu goes up to bed.', 'bad'); return; }
        if (!has('mutantSeed', 2)) { note('Teofil said: two mutant seeds, at least. The Combinat\'s vegetables carry them.'); return; }
        G.inventory.remove('mutantSeed', 2);
        G.flags.mushroomsSpoiled = G.clock.day;
        note('You crumble two glowing seeds over the strings of drying mushrooms. They glow for a moment, all of them, green. By Friday the mushrooms of the Ciupercari will have teeth.', 'bad');
        events.emit('story:mushrooms', {});
      },
    });
  });

  // ---- the PLM's own ballot box, already full (the corrupt road takes it)
  hook('plm', (W, cell) => {
    addActivator(cell, {
      // (the corrupt road takes it to swap; the honest road, after a lost count, takes it to the
      // Prefecture as proof: the fifth of electionProofs, dialoguesStory.js)
      pos: V(3.15, 1.25, -1.6), radius: 0.5, priority: 0.5, verb: 'Ia urna', sub: 'Urna PLM (plină)',
      cond: () => (Q().isActive('urna') || Q().isActive('contestatie')) && !has('urnaPLM') && !G.flags.urnSwapped,
      onUse() {
        if (!Q().isActive('urna')) {
          const w = checkWitness('primar');
          if (w) { note(`Not with ${w.name} in the room. Nine kilos of ballot box do not leave a party's headquarters unseen.`, 'bad'); return; }
          G.inventory.add('urnaPLM', 1);
          note('The PLM\'s own ballot box, still sealed and still full: a hundred-odd ballots for Pătlăgeanu, all folded the same way by the same hand, and the election already over. They did not even need it. The Prefecture will want to hold this one.');
          return;
        }
        G.inventory.add('urnaPLM', 1); note('Nine kilos of democracy, already counted. You put it under your coat. Your coat objects.');
      },
    });
  });

  // ---- the monastery kitchen: cook there (once the Recipe is home); the dry cupboard for the corrupt road
  hook('monastery_refectory', (W, cell) => {
    addActivator(cell, { pos: V(-2.6, 1.2, -7.7), radius: 0.7, priority: -0.3, verb: 'Gătește zacuscă', sub: 'Soba mănăstirii', onUse: () => openCook('manastire') });
  });

  // ---- the old townhall of Borcanu de Sus: Mama Tudora's notebook, in the drawer open since 1994
  hook('townhall_sus', (W, cell) => {
    addActivator(cell, {
      pos: V(6.0, 1.0, 4.1), radius: 0.5, priority: 0.3, verb: 'Sertarul deschis', sub: 'Din 1994',
      onUse() {
        if (!G.flags.tookTudora && (Q().isActive('unire') || G.flags.tudoraHint)) { G.flags.tookTudora = true; G.inventory.add('caietTudora', 1); note('Under the minutes of 1993 and a calendar of 1994 with the road still on it: a school notebook, squared paper, the cover gone soft. «Rețetele Mamei Tudora».'); events.emit('story:tudora', {}); return; }
        note('A drawer open since 1994, full of minutes, receipts, a calendar with the old road still on it, and pigeon. Mostly pigeon.');
      },
    });
  });
}
void crate; void groundedPost;
