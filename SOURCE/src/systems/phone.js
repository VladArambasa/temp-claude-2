// THE TELEPHONE. The brick phone you came with: P takes it out of the pocket. It has no address
// book and remembers no numbers: you type them, on the keys. Five are worth knowing — Poliția,
// Salvarea, Pompierii, Jandarmeria and Taxi Caxi. A call is a conversation with whoever answers
// (a dispatcher, or the driver on duty), and what they promise, they send (systems/services.js,
// entities/taxi.js). It has signal in Borcanu de Jos, and beyond the last houses only once the
// Antena Mare works again (below, and quests.js: antena).
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';
import { josK } from '../world/layout.js';

// The numbers that answer, and who answers them. (Miliția became Poliția in 1990; the old
// number did not change, and neither did the patrol car.)
export const LINES = [
  { id: 'police', name: 'Poliția (Miliția)', num: '222222', show: '22-22-22', tree: 'phone_police', speaker: 'Poliția · County Dispatch', kind: 'man', voice: 0.9 },
  { id: 'ambulance', name: 'Salvarea (Ambulanța)', num: '333333', show: '33-33-33', tree: 'phone_salvare', speaker: 'Salvarea · Dispatch', kind: 'woman', voice: 1.18 },
  { id: 'fire', name: 'Pompierii', num: '444444', show: '44-44-44', tree: 'phone_pompieri', speaker: 'Pompierii · Dispatch', kind: 'man', voice: 0.8 },
  { id: 'gendarmes', name: 'Jandarmeria', num: '555555', show: '55-55-55', tree: 'phone_jandarmi', speaker: 'Jandarmeria · Duty Officer', kind: 'man', voice: 0.72 },
  { id: 'taxi', name: 'Taxi Caxi', num: '5552222', show: '555-2222', tree: 'phone_taxi', kind: 'man', voice: 0.95 },
  // the Prefecture of Urlați county (UR), in Cucuieții din Deal (Claudiu V. Todor wrote it in his agenda)
  { id: 'prefectura', name: 'Prefectura Județului Urlați', num: '0234555100', show: '0234-555-100', tree: 'phone_prefectura', speaker: 'Prefectura · Registratura, Cucuieții din Deal', kind: 'woman', voice: 1.1 },
];
export const lineByNum = (digits) => LINES.find((c) => c.num === String(digits).replace(/\D/g, '')) || null;

// who answers at Taxi Caxi: whoever has the taxi today (and its telephone)
function taxiVoice() {
  const id = G.taxi?.driverId?.() || 'mache';
  const n = G.npcById?.(id);
  return { name: n ? `${n.name} · Taxi Caxi` : 'Taxi Caxi', voice: n?.voice ?? 0.95, kind: n?.kind || 'man' };
}

// The one on the other end of the line, as the dialogue engine likes its villagers: a name, a
// tree, and somewhere to "look at" (straight ahead: on the telephone you look at nothing).
export function callerFor(contact) {
  const P = G.player, cam = G.camera;
  const f = new THREE.Vector3(0, 0, -1).applyQuaternion(cam.quaternion);
  const pos = cam.position.clone().addScaledVector(f, 3);
  const tx = contact.id === 'taxi' ? taxiVoice() : null;
  void P;
  return {
    id: 'phone:' + contact.id, contact, phone: true,
    name: tx ? tx.name : contact.speaker, title: contact.show,
    dialogue: contact.tree, def: { fallbackLine: '…' },
    voice: tx ? tx.voice : contact.voice, kind: tx ? tx.kind : contact.kind,
    pos, model: { height: 0 }, st: {}, talking: false,
    say() {},
  };
}

export function hasPhone() { return !!G.inventory?.has('phone'); }

// ---------------------------------------------------------------- signal
// In Borcanu de Jos there is always signal: the Primărie has its own little relay on the roof, for
// the Mayor's telephone, and it covers the village (layout.js JOS_AREA) and not a metre more —
// four bars in the middle, one at the last houses, nothing beyond. The rest of the valley was the
// Antena Mare's, on its hill north-east of the village, until its amplifier went to Dr. Ceapă's
// satellite dish. Mended (G.flags.antenaFixed), it covers everything again: full in the open, five
// near the Antena, less indoors, one underground. Indoors counts where the door is. Bars: 0 to 5.
const PARENT = { tavern_cellar: 'tavern', cave_inner: 'cave', factory_office: 'factory_hall', bloc_subsol: 'bloc' };
// (the eight flats of Bloc A1 open off its stairwell: world/bloc.js)
for (let n = 1; n <= 8; n++) PARENT['bloc_ap' + n] = 'bloc';
const DEEP = new Set(['cave', 'cave_inner', 'grotto', 'factory_vault', 'tavern_cellar']);
const TOWN = new Set(['spital']);                  // the Spitalul Municipal is in Cucuieții din Deal, and the county capital has signal
export const antenaWorks = () => !!G.flags.antenaFixed;
function phoneSpot() {
  const c = G.cells?.current;
  if (!c || c.exterior) return G.player ? { x: G.player.pos.x, z: G.player.pos.z, inside: false } : null;
  const d = G.doorSpawns?.[c.id] || G.doorSpawns?.[PARENT[c.id]] || G.lastExteriorPos;
  return d ? { x: d.x, z: d.z, inside: true } : null;
}
export function signalBars() {
  const c = G.cells?.current;
  if (c && TOWN.has(c.id)) return 4;
  const deep = !!c && DEEP.has(c.id);
  if (antenaWorks()) {
    if (!c) return 3;
    if (deep) return 1;
    if (!c.exterior) return 3;
    const P = G.player.pos;
    return Math.hypot(P.x - 108, P.z + 108) < 160 ? 5 : 4;
  }
  const w = phoneSpot();
  const k = w ? josK(w.x, w.z) : 0;
  let b = k < 0.5 ? 4 : k < 0.7 ? 3 : k < 0.85 ? 2 : k < 1 ? 1 : 0;
  if (b && deep) b = 1;
  else if (b > 1 && w?.inside) b -= 1;
  return b;
}
export const hasSignal = () => signalBars() > 0;

// the first time a call fails for want of signal: what is wrong, and where (quests.js: antena)
events.on('phone:nosvc', () => {
  const Q = G.quests;
  if (!Q || Q.isActive('antena') || Q.isDone('antena')) return;
  G.ui?.notify('No signal. Beyond the last houses of Borcanu de Jos the telephone is a brick: the Primărie\'s little relay covers the village, and the Antena Mare on its hill — which covered the whole valley — has been dead for years.');
  Q.start('antena');
});
