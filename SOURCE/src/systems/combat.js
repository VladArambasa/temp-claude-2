// Hitting things with kitchen utensils and agricultural tools. The weapon you
// hold is drawn in front of the camera; left mouse swings, right mouse blocks.
import * as THREE from 'three';
import { G } from '../game.js';
import { itemMesh } from '../world/itemModels.js';
import { ITEMS } from '../data/items.js';
import { Particles } from '../engine/particles.js';
import { dmgMul } from './saorma.js';

const _f = new THREE.Vector3(), _d = new THREE.Vector3();

function makeFists() {
  const g = new THREE.Group();
  const mat = new THREE.MeshLambertMaterial({ color: 0xd8a688 });
  const sleeve = new THREE.MeshLambertMaterial({ color: 0x3a4a6a });
  for (const s of [-1, 1]) {
    const arm = new THREE.Group();
    const fist = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.09), mat);
    const sl = new THREE.Mesh(new THREE.BoxGeometry(0.085, 0.085, 0.3), sleeve);
    sl.position.z = 0.19;
    arm.add(fist, sl);
    arm.position.set(s * 0.25, -0.27, -0.5);
    arm.userData.side = s;
    g.add(arm);
  }
  return g;
}

export class Combat {
  constructor() {
    this.vm = new THREE.Group();
    this.vm.name = 'viewmodel';
    G.camera.add(this.vm);
    this.holder = new THREE.Group();
    this.vm.add(this.holder);
    this.fists = makeFists();
    this.weaponId = undefined;
    this.swingT = -1;
    this.hitDone = true;
    this.blockK = 0;
    this.bobT = 0;
    this.fire = new Particles(260, { texture: 'glow', additive: true, scale: 1 });
    this.fire.points.frustumCulled = false;
    G.scene.add(this.fire.points);
    this.fireT = 0;
    this.villagerNag = 0;
  }

  setWeapon(id) {
    this.weaponId = id;
    this.holder.clear();
    if (!id) { this.holder.add(this.fists); this.reach = 1.6; return; }
    const m = itemMesh(id);
    const box = new THREE.Box3().setFromObject(m);
    const size = box.getSize(new THREE.Vector3()), c = box.getCenter(new THREE.Vector3());
    m.position.sub(c);
    const wrap = new THREE.Group();
    wrap.add(m);
    // stand the longest axis up, like something held in a fist
    if (size.x >= size.y && size.x >= size.z) wrap.rotation.z = Math.PI / 2;
    else if (size.z >= size.y && size.z >= size.x) wrap.rotation.x = Math.PI / 2;
    const len = Math.max(size.x, size.y, size.z);
    const s = Math.min(0.8, 0.62 / Math.max(0.2, len));
    const g = new THREE.Group();
    g.add(wrap);
    wrap.position.y = len * 0.32;
    g.scale.setScalar(s);
    g.position.set(0.3, -0.36, -0.55);
    g.rotation.set(-0.9, 0.15, -0.3);
    g.traverse((o) => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; } });
    this.holder.add(g);
    this.weaponObj = g;
    this.reach = ITEMS[id]?.weapon?.reach ?? 1.8;
  }

  weaponDef() { const id = this.weaponId; return id ? ITEMS[id]?.weapon : null; }

  update(dt) {
    const P = G.player, inp = G.input;
    const wid = G.inventory.equipped.weapon || null;
    if (wid !== this.weaponId) this.setWeapon(wid);
    const playing = G.mode === 'play' && !P.dead;
    this.vm.visible = (G.mode === 'play' || G.mode === 'ui') && !P.dead && !G.ui.isOpen('stir');
    // fire breath particles keep living even outside play
    this.fire.update(dt, null);
    if (this.fireT > 0) this.updateFire(dt);
    // on a bicycle, at the wheel, on the bus: both hands are busy
    if (P.mount) { this.vm.visible = false; P.blocking = false; this.swingT = -1; return; }
    if (!playing) { P.blocking = false; return; }
    const w = this.weaponDef();
    const speed = w?.speed ?? 1.4;
    const dur = 0.5 / speed;
    // attack
    const wantAttack = (inp.mouseHit(0) && inp.locked) || inp.hit('KeyF');
    if (wantAttack && this.swingT < 0 && !P.blocking) {
      this.swingT = 0;
      this.hitDone = false;
      const cost = 7 + (w ? (ITEMS[this.weaponId].w || 1) * 1.5 : 0);
      this.weak = P.stamina < cost;
      P.stamina = Math.max(0, P.stamina - cost);
      P.staminaDelay = 1.0;
      G.audio?.play('swing');
    }
    if (this.swingT >= 0) {
      this.swingT += dt;
      if (!this.hitDone && this.swingT > dur * 0.45) { this.hitDone = true; this.strike(); }
      if (this.swingT > dur) this.swingT = -1;
    }
    // block
    P.blocking = inp.mouseDown(2) && this.swingT < 0;
    this.blockK += ((P.blocking ? 1 : 0) - this.blockK) * Math.min(1, dt * 12);
    // animate the viewmodel
    const moving = Math.hypot(P.vel.x, P.vel.z);
    this.bobT += dt * (moving > 0.5 ? 9 : 2);
    const bob = moving > 0.5 ? 0.012 : 0.004;
    this.holder.position.set(Math.sin(this.bobT * 0.5) * bob, Math.abs(Math.sin(this.bobT * 0.5)) * bob * 0.8 - this.blockK * 0.02, 0);
    this.holder.rotation.set(0, 0, 0);
    const k = this.swingT >= 0 ? this.swingT / dur : -1;
    if (this.weaponId && this.weaponObj) {
      const g = this.weaponObj;
      g.position.set(0.3 - this.blockK * 0.24, -0.36 + this.blockK * 0.14, -0.55);
      g.rotation.set(-0.9 + this.blockK * 0.5, 0.15, -0.3 - this.blockK * 1.0);
      if (k >= 0) {
        // raise, then chop down and across
        const up = k < 0.3 ? k / 0.3 : 0, down = k < 0.3 ? 0 : Math.sin(Math.min(1, (k - 0.3) / 0.5) * Math.PI * 0.5) * (1 - Math.max(0, (k - 0.8) / 0.2));
        g.rotation.x = -0.9 + up * 0.7 - down * 1.1;
        g.rotation.z = -0.3 + down * 0.6;
        g.position.x = 0.3 - down * 0.2;
        g.position.y = -0.36 + up * 0.08 - down * 0.06;
      }
    } else {
      // bare hands only come up to punch or to block
      const up = Math.max(this.blockK, k >= 0 ? 1 : 0);
      this.fistUp = (this.fistUp || 0) + (up - (this.fistUp || 0)) * Math.min(1, (up > (this.fistUp || 0) ? 14 : 5) * dt);
      this.fists.visible = this.fistUp > 0.02;
      this.fists.position.y = -(1 - this.fistUp) * 0.25;
      for (const arm of this.fists.children) {
        const s = arm.userData.side;
        arm.position.set(s * 0.25 - this.blockK * s * 0.1, -0.27 + this.blockK * 0.12, -0.5);
        arm.rotation.set(this.blockK * 0.3, 0, 0);
        if (k >= 0 && s > 0) { const a = Math.sin(Math.min(1, k) * Math.PI); arm.position.z = -0.5 - a * 0.26; arm.position.x = 0.25 - a * 0.14; arm.position.y = -0.27 + a * 0.08; }
      }
    }
  }

  strike() {
    const P = G.player, cell = G.cells.current;
    const w = this.weaponDef();
    const reach = (w?.reach ?? 1.6) + 0.45;
    _f.set(-Math.sin(P.yaw), 0, -Math.cos(P.yaw));
    let best = null, bd = Infinity;
    for (const e of G.enemies) {
      if (e.dead || e.cell !== cell) continue;
      _d.set(e.pos.x - P.pos.x, 0, e.pos.z - P.pos.z);
      const d = _d.length();
      const big = Math.max(0, (e.T?.r ?? 0.3) - 0.3);          // a pumpkin the size of a wardrobe is hit sooner
      if (d > reach + 0.3 + big || Math.abs(e.pos.y - P.pos.y) > 2) continue;
      if (d > 0.3 && _d.normalize().dot(_f) < 0.6) continue;
      if (d < bd) { bd = d; best = e; }
    }
    if (best) {
      // the night's foes (systems/night.js): some feel no fist, some feel nothing at all
      if (!w && best.T?.noFists) { best.fistHit?.(); G.audio?.play('hit'); P.shake = Math.max(P.shake, 0.08); return; }
      if (best.T?.immune) { best.immuneHit?.(P.pos, !!w); G.audio?.play(w ? 'hitMetal' : 'hit'); P.shake = Math.max(P.shake, 0.08); return; }
      let dmg = (w?.dmg ?? 4) * (1 + G.skills.level('brawling') / 100);
      const blade = w && (w.kind === 'blade' || w.kind === 'axe');
      if (blade) dmg *= 1 + G.skills.level('woodcutting') / 120;
      if (this.weak) dmg *= 0.5;
      dmg *= dmgMul();                     // Gheri's shawarma: +250% for a day
      dmg *= 1 + (w?.vs?.[best.T?.kind] || 0);     // the ballistic jar on a drunkard, the lead duct on a rabid dog
      dmg *= 0.85 + Math.random() * 0.3;
      best.hurt(dmg, P.pos);
      G.audio?.play(w && (w.kind === 'blade' || w.kind === 'metal') ? 'hitMetal' : 'hit');
      G.skills.use(blade ? 'woodcutting' : 'brawling', 1.2);
      P.shake = Math.max(P.shake, 0.12);
      return;
    }
    // swinging at the villagers is not done
    for (const n of G.npcs) {
      if (n.cell !== cell || n.hidden) continue;
      _d.set(n.pos.x - P.pos.x, 0, n.pos.z - P.pos.z);
      const d = _d.length();
      if (d < reach && _d.normalize().dot(_f) > 0.6) {
        if (G.time - this.villagerNag > 15) {
          this.villagerNag = G.time;
          G.ui.notify('You raise your hand. Then you remember that this is somebody\'s grandmother, or somebody\'s grandmother\'s neighbour. You lower it.');
          n.say(n.kind === 'baba' ? 'What is this? Who raised you? Put that down and eat something.' : 'Hey! Are you from Borcanu de Sus?', { force: true });
          n.alarm();
        }
        return;
      }
    }
  }

  // Moldavian Flame: a cone of fire from the mouth
  breathFire() {
    this.fireT = 0.9;
    this.fireHit = new Set();
    const monks = G.npcs.filter((n) => n.kind === 'monk' && !n.hidden && n.cell === G.cells.current && n.pos.distanceTo(G.player.pos) < 14);
    if (monks.length) setTimeout(() => monks[0].say('NOT NEAR THE MONKS!', { force: true }), 400);
    return monks.length > 0;            // (near the monks: no «Moldavian Flame», systems/powers.js)
  }

  updateFire(dt) {
    this.fireT -= dt;
    const cam = G.camera;
    cam.getWorldDirection(_f);
    for (let i = 0; i < 6; i++) {
      const sp = 7 + Math.random() * 5;
      const vx = _f.x * sp + (Math.random() - 0.5) * 2.2, vy = _f.y * sp + (Math.random() - 0.5) * 1.6 + 0.6, vz = _f.z * sp + (Math.random() - 0.5) * 2.2;
      this.fire.emit(cam.position.x + _f.x * 0.5, cam.position.y - 0.15 + _f.y * 0.5, cam.position.z + _f.z * 0.5, vx, vy, vz, { life: 0.55, s0: 0.25, s1: 1.4, alpha: 0.9, color: [1, 0.45 + Math.random() * 0.3, 0.12], drag: 1.2 });
    }
    const P = G.player;
    for (const e of G.enemies) {
      if (e.dead || e.cell !== G.cells.current || this.fireHit.has(e)) continue;
      _d.set(e.pos.x - P.pos.x, e.pos.y + 0.5 - (P.pos.y + 1.4), e.pos.z - P.pos.z);
      const d = _d.length();
      if (d < 7.5 && _d.normalize().dot(_f) > 0.8) {
        this.fireHit.add(e);
        if (e.T?.immune) { e.immuneHit?.(P.pos, true, 'fire'); continue; }
        e.hurt(30 * (1 + G.skills.level('drinking') / 150) * dmgMul(), P.pos);
        if (!e.dead) e.fleeT = e.type === 'wolf' ? 6 : 2.5;
      }
    }
  }
}
