// The places the roads of 1.1.0 need inside rooms that were already built (hooked onto the rooms'
// builders, like storyHooks.js, with a guard of their own): the renovation contract of 2004 in the
// «Dosare Speciale» of the Primărie (questsPnm.js: licitatia); Marian's letters in the same cabinet and
// the eleventh layer of the Great Onion (questsBonRoad.js: scrisoarea, stratul11).
import * as THREE from 'three';
import { G } from '../game.js';
import { WorldCtx } from './props.js';
import { signTextures } from './signs.js';
import { addActivator } from '../systems/interaction.js';
import { ONION, ritualNow } from './onionTemple.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const Q = () => G.quests;
const has = (id, n = 1) => !!G.inventory?.has(id, n);
const note = (t, k) => G.ui.notify(t, k);

function hook(id, fn) {
  const c = G.cells?.get(id);
  if (!c || c._roadsHook) return;
  c._roadsHook = true;
  const b = c.builder;
  c.builder = (cell) => {
    b?.(cell);
    const W = new WorldCtx(cell, null);
    fn(W, cell);
    W.batch.build(cell.group);
    signTextures();
  };
}

export function hookRoads() {
  // ---- the Primărie: the contract of the cămin, in the same cabinet as the file of 1947
  hook('primarie', (W, cell) => {
    addActivator(cell, {
      pos: V(2.4, 1.0, -2.3), radius: 0.55, priority: 0.6,
      cond: () => Q().isActive('licitatia') && Q().stage('licitatia') === 20 && !has('contract2004'),
      verb: 'Caută Contractul Căminului', sub: 'Fișetul arhivei · «Dosare Speciale»',
      onUse() {
        G.inventory.add('contract2004', 1);
        note('Under «Contracte, 2000 – 2010», in a folder of its own: «Contract nr. 12/2004 — Renovare Cămin». Twenty-two invoices are clipped to it, and twenty-two photographs of the same brick.');
      },
    });
    // the third road: Marian's letters, «Corespondență nepredată», taken without a Form 14b (questsBonRoad.js: scrisoarea)
    addActivator(cell, {
      pos: V(2.4, 1.0, -2.3), radius: 0.55, priority: 0.55,
      cond: () => Q().isActive('scrisoarea') && !!G.flags.sc_mirela && !has('scrisoriMarian') && !has('scrisoriFurate') && !G.flags.sc_read,
      verb: 'Ia Scrisorile', sub: '«Corespondență nepredată»',
      onUse() {
        G.inventory.add('scrisoriFurate', 1);
        note('«Corespondență nepredată», the second drawer: twenty-seven envelopes with Italian stamps, tied with the Primărie\'s string, addressed to a fence. You take them. Nobody signs anything.');
      },
    });
  });
  // ---- the temple of the Onion: the eleventh layer, cut off with Nea Gică's knife (questsBonRoad.js: stratul11)
  hook('onion_temple', (W, cell) => {
    addActivator(cell, {
      pos: V(ONION.x, 1.2, ONION.z), radius: 0.9, priority: 0.5,
      cond: () => Q().isActive('stratul11') && !!G.flags.st_knife && !ritualNow(),
      verb: 'Desprinde Stratul Unsprezece', sub: 'Marea Ceapă · with Nea Gică\'s knife',
      onUse() {
        note('With Nea Gică\'s penknife you cut the eleventh layer off the Great Onion — the bright outermost picture, the one of 1989 — alone, under the rug, with nobody to weep. It comes away in two pieces.');
        G.roads?.finish('stratul11', 'B');
      },
    });
  });
}
