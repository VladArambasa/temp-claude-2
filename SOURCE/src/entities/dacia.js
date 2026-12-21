// COSTEL'S DACIA 1300, ON THE ROAD. On blocks beside the Vulcanizare since 2003, on four wheels
// after «Patru Roți» — and, once Costel has given her an engine (the U-650's, brought on Fulger's
// cart), a battery and a canister of petrol (quest «Pe Roțile Ei»), and handed you her key, yours
// to drive. She is one of the cars of the valley (entities/car.js) — the one with a past: her state
// is still G.flags.dacia, the trunk moves with her, and sixty metres of her finish «Pe Roțile Ei».
import * as THREE from 'three';
import { G } from '../game.js';
import { buildPropGroup } from '../world/propgroup.js';
import * as P from '../world/props.js';
import { TAXI, taxiBody, taxiWheel } from '../world/taxiModel.js';
import { Car } from './car.js';

const PI = Math.PI;

// the Dacia's paint: Costel's white gone the colour of old teeth, rust round the arches
const LOOK = { color: 0xe4dfd0, colorDark: 0xc4bdaa, band: false, doorText: false, doorText2: false, signStyle: 'plate', roof: 'none', plate: 'UR 03 CST', taxiBits: false };
export function daciaBody(W) {
  taxiBody(W, LOOK);
  const p = W.p;
  for (const s of [1, -1]) for (const z of [TAXI.axleF, TAXI.axleR]) p.box('metalRust', 0.07, 0.12, 0.5, s * (TAXI.W / 2 - 0.02), 0.6, z, { cast: false });
  p.box('metalRust', 0.3, 0.05, 0.2, -0.3, 0.92, 1.6, { cast: false });
}
export function daciaWhole(W) {
  daciaBody(W);
  const p = W.p;
  for (const s of [1, -1]) for (const az of [TAXI.axleF, TAXI.axleR]) { p.push(s * TAXI.track, TAXI.wheelR, az, s > 0 ? 0 : PI); taxiWheel(W); p.pop(); }
}

export class Dacia extends Car {
  constructor(W, cell) {
    const at = W.costelCar;
    super(cell, {
      id: 'dacia', name: 'Dacia 1300', short: 'Dacia', body: daciaBody,
      at: { x: at.x, z: at.z, rot: at.rot, y: at.y },
      key: 'cheieDaciaCostel', ownerName: 'Costel', keyWhere: 'Costel gives it to whoever gives her an engine',
      tank: 30, fuel0: 0,
    });
    this.trunkAct = W.daciaTrunkAct || null;
    // on blocks (until «Patru Roți»)
    this.blocks = buildPropGroup((w) => P.car(w, { blocks: true, color: 0xe8e4d8, rust: true }));
    this.blocks.position.set(at.x, at.y, at.z);
    this.blocks.rotation.y = at.rot;
    cell.group.add(this.blocks);
    this.load();
  }

  // ---------------------------------------------------------------- state (G.flags.dacia, as before)
  st() { return G.flags.dacia || null; }
  stw() { return G.flags.dacia || (G.flags.dacia = {}); }
  get fuel() { return this.st()?.fuel ?? 0; }
  set fuel(v) { this.stw().fuel = Math.max(0, Math.min(this.tank, v)); }
  runs() { return !!G.flags.daciaRuns; }
  shown() { return !!G.flags.costelCarFixed; }
  mine() { return true; }
  load() {
    // a save from before the keys: whoever gave her an engine has her key
    if (G.flags.daciaRuns && G.inventory && !G.inventory.has('cheieDaciaCostel') && !G.flags.daciaKeyGiven) { G.flags.daciaKeyGiven = true; G.inventory.add('cheieDaciaCostel', 1, { silent: true }); }
    super.load();
  }
  syncShow() {
    const fixed = this.shown(), here = G.cells.current === this.cell;
    if (this.blocks) this.blocks.visible = !fixed && here;
    this.group.visible = fixed && here;
  }

  // ---------------------------------------------------------------- at the door
  verb() { return this.runs() ? super.verb() : 'Dacia 1300'; }
  sub() {
    if (!this.runs()) return G.quests.isActive('daciaDrum') ? 'On four wheels. No engine, no battery, no petrol.' : 'On four wheels, for dignity';
    return super.sub();
  }
  use() {
    if (!this.runs()) { G.ui.notify(G.quests.isActive('daciaDrum') ? 'No engine under the bonnet: a clean, square hole, and a nest. Costel knows what she needs.' : 'Costel\'s Dacia, on four wheels. She has no engine. She has dignity.'); return; }
    super.use();
  }

  // sixty metres of her, and «Pe Roțile Ei» is done
  onMoved(moved) {
    G.stats.daciaMetres = (G.stats.daciaMetres || 0) + moved;
    if (!G.flags.daciaDriven && this.dist > 60) {
      G.flags.daciaDriven = true;
      if (G.quests?.isActive('daciaDrum')) setTimeout(() => G.quests.complete('daciaDrum'), 600);
    }
  }
  pose() {
    super.pose();
    if (this.trunkAct) {
      const fx = Math.sin(this.yaw), fz = Math.cos(this.yaw);
      this.trunkAct.pos.set(this.pos.x - fx * 2.25, this.pos.y + 1.0, this.pos.z - fz * 2.25);
    }
  }
  obstacles() {
    if (!this.shown() && !this.blocks?.visible) return [];
    return this.cols.map((k) => [k.c.cx, k.c.cz, 0.95, 'car']);
  }
}

void THREE;
