// First-person controller: walking, sprinting, jumping, crouching, stepping
// onto porches, sliding along fences, and being slightly drunk.
import * as THREE from 'three';
import { G } from '../game.js';
import { boundaryDist, onSusShelf, inTunnelCut, onIugaPlateau } from '../world/layout.js';
import { events } from '../engine/events.js';

const UP_STEP = 0.46;
const DOWN_STEP = 0.65;

export class Player {
  constructor(camera) {
    this.camera = camera;
    this.pos = new THREE.Vector3(0, 0, 0);
    this.vel = new THREE.Vector3();
    this.yaw = 0;
    this.pitch = 0;
    this.radius = 0.33;
    this.standHeight = 1.78;
    this.height = 1.78;
    this.standEye = 1.63;   // the eye when standing (this.eye follows it, or the crouch)
    this.crouchEye = 1.05;
    this.eye = 1.63;
    this.eyeY = 1.63;
    this.onGround = true;
    this.crouching = false;
    this.health = 100;
    this.maxHealth = 100;
    this.stamina = 100;
    this.maxStamina = 100;
    this.staminaDelay = 0;
    this.bobT = 0;
    this.bobAmt = 0;
    this.stepDist = 0;
    this.drunk = 0;
    this.shake = 0;
    this.frozen = false;
    this.lookFrozen = false;
    this.noclip = false;
    this.sprinting = false;
    this.fallStartY = 0;
    this.lastHurt = -10;
    this.lastBoundaryMsg = -10;
    this.speedMul = 1;
    this.dead = false;
    this.lookTarget = null; // Vector3 to smoothly look at (dialogue)
    this.fovKick = 72;
    this.blocking = false;
    this.mount = null;      // set while riding the bus
  }

  teleport(x, y, z, yaw) {
    this.pos.set(x, y, z);
    this.vel.set(0, 0, 0);
    if (yaw !== undefined) { this.yaw = yaw; this.pitch = 0; }
    this.eyeY = y + this.eye;
    this.onGround = true;
    this.fallStartY = y;
  }

  get encumbered() {
    const inv = G.inventory;
    return inv ? inv.weight() > inv.capacity() : false;
  }

  update(dt) {
    const inp = G.input;
    const S = G.settings;
    const col = G.cells?.current?.col;
    if (!col) return;

    // ---- look
    if (!this.lookFrozen) {
      const sens = 0.0021 * (S.sensitivity || 1);
      this.yaw -= inp.mouseDX * sens;
      this.pitch -= inp.mouseDY * sens * (S.invertY ? -1 : 1);
      // arrow keys as a gentle fallback for trackpad heroes
      if (inp.down('ArrowLeft')) this.yaw += dt * 2.0;
      if (inp.down('ArrowRight')) this.yaw -= dt * 2.0;
    } else if (this.lookTarget) {
      const eye = new THREE.Vector3(this.pos.x, this.eyeY, this.pos.z);
      const d = this.lookTarget.clone().sub(eye);
      const ty = Math.atan2(-d.x, -d.z);
      const tp = Math.atan2(d.y, Math.hypot(d.x, d.z));
      let dy = ty - this.yaw;
      while (dy > Math.PI) dy -= Math.PI * 2;
      while (dy < -Math.PI) dy += Math.PI * 2;
      const k = 1 - Math.exp(-dt * 7);
      this.yaw += dy * k;
      this.pitch += (tp - this.pitch) * k;
    }
    this.pitch = Math.max(-1.52, Math.min(1.52, this.pitch));

    // ---- seated on something that moves (the Rodac Trac): it carries you, you only look around
    if (this.mount) {
      this.mount.place(this, dt);
      this.vel.set(0, 0, 0); this.onGround = true; this.fallStartY = this.pos.y; this.sprinting = false;
      if (this.stamina < this.maxStamina) this.stamina = Math.min(this.maxStamina, this.stamina + 24 * dt);
      this._applyCamera(dt, 0);
      return;
    }

    // ---- movement intent
    let fwd = 0, side = 0;
    if (!this.frozen && !this.dead) {
      if (inp.down('KeyW') || inp.down('ArrowUp')) fwd += 1;
      if (inp.down('KeyS') || inp.down('ArrowDown')) fwd -= 1;
      if (inp.down('KeyD')) side += 1;
      if (inp.down('KeyA')) side -= 1;
      if (inp.hit('KeyC') || inp.hit('ControlLeft') || inp.hit('ControlRight')) this.toggleCrouch();
    }
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    let wx = -sy * fwd + cy * side, wz = -cy * fwd - sy * side;
    const wl = Math.hypot(wx, wz);
    if (wl > 0) { wx /= wl; wz /= wl; }
    if (this.drunk > 0.05 && wl > 0) {
      const wob = Math.sin(G.time * 1.3) * 0.5 * this.drunk;
      const nx = wx * Math.cos(wob) - wz * Math.sin(wob), nz = wx * Math.sin(wob) + wz * Math.cos(wob);
      wx = nx; wz = nz;
    }

    const enc = this.encumbered;
    const wantSprint = !this.frozen && (inp.down('ShiftLeft') || inp.down('ShiftRight')) && fwd > 0 && !this.crouching && !enc;
    this.sprinting = wantSprint && this.stamina > 1 && wl > 0;
    let speed = this.crouching ? 2.1 : this.sprinting ? 7.4 : 4.4;
    if (enc) speed = 1.7;
    if (this.blocking) speed *= 0.55;
    speed *= this.speedMul;

    // ---- stamina
    if (this.sprinting) {
      this.stamina -= 17 * dt;
      this.staminaDelay = 0.9;
      if (this.stamina <= 0) { this.stamina = 0; this.staminaDelay = 1.8; }
    } else if (this.staminaDelay > 0) {
      this.staminaDelay -= dt;
    } else {
      this.stamina = Math.min(this.maxStamina, this.stamina + 24 * dt);
    }

    // ---- acceleration
    const targetX = wx * speed, targetZ = wz * speed;
    const accel = this.onGround ? 46 : 9;
    const dvx = targetX - this.vel.x, dvz = targetZ - this.vel.z;
    const dvl = Math.hypot(dvx, dvz);
    const maxDv = accel * dt;
    if (dvl > maxDv && dvl > 1e-6) { this.vel.x += dvx / dvl * maxDv; this.vel.z += dvz / dvl * maxDv; } else { this.vel.x = targetX; this.vel.z = targetZ; }

    // ---- jump
    if (!this.frozen && !this.dead && inp.hit('Space') && this.onGround && !enc && !this.crouching) {
      if (this.stamina >= 6) {
        this.vel.y = 6.1;
        this.onGround = false;
        this.stamina = Math.max(0, this.stamina - 9);
        this.staminaDelay = 0.6;
        this.fallStartY = this.pos.y;
        G.audio?.play('jump');
      }
    }

    if (this.noclip) {
      this.pos.x += this.vel.x * dt * 3; this.pos.z += this.vel.z * dt * 3;
      if (inp.down('Space')) this.pos.y += 12 * dt;
      if (inp.down('KeyQ')) this.pos.y -= 12 * dt;
      this._applyCamera(dt);
      return;
    }

    // ---- horizontal move with collision
    const old = { x: this.pos.x, z: this.pos.z };
    const p = { x: this.pos.x + this.vel.x * dt, y: this.pos.y, z: this.pos.z + this.vel.z * dt };
    col.resolve(p, this.radius, this.height, UP_STEP);

    const exterior = G.cells.current.exterior;
    if (exterior && G.terrain) {
      const d = Math.hypot(p.x - old.x, p.z - old.z);
      if (d > 1e-5 && this.onGround) {
        const t0 = G.terrain.getHeight(old.x, old.z), t1 = G.terrain.getHeight(p.x, p.z);
        if ((t1 - t0) / d > 1.05 && t1 > this.pos.y + 0.3) {
          // too steep: try each axis separately so we slide along the slope
          const tx = G.terrain.getHeight(p.x, old.z), tz = G.terrain.getHeight(old.x, p.z);
          const okx = Math.abs(p.x - old.x) > 1e-5 && (tx - t0) / Math.abs(p.x - old.x) <= 1.05;
          const okz = Math.abs(p.z - old.z) > 1e-5 && (tz - t0) / Math.abs(p.z - old.z) <= 1.05;
          if (okx) p.z = old.z; else if (okz) p.x = old.x; else { p.x = old.x; p.z = old.z; }
        }
      }
      const bd = boundaryDist(p.x, p.z);
      // (the bridge and the cutting take you past the edge, as far as the mouth of the tunnel)
      if (bd > -16 && !onSusShelf(p.x, p.z) && !inTunnelCut(p.x, p.z) && !onIugaPlateau(p.x, p.z)) {
        p.x = old.x; p.z = old.z;
        this.vel.x *= -0.2; this.vel.z *= -0.2;
        if (G.time - this.lastBoundaryMsg > 6) {
          this.lastBoundaryMsg = G.time;
          if (p.z > 190 && Math.abs(p.x) < 70) G.ui?.notify('The mountain starts here. The only way through it is the tunnel, and the tunnel has collapsed again.');
          else if (p.x < -290) G.ui?.notify('The cirque closes round the plateau: rock on every side, and the only way out is the old tunnel.');
          else {
            G.ui?.notify(G.flags.boundaryJoke ? 'The mountains disagree.' : 'You cannot go further. The road is closed for repairs. Since 1994.');
            G.flags.boundaryJoke = true;
          }
        }
      }
    }
    this.pos.x = p.x; this.pos.z = p.z;

    // ---- vertical
    const ground = col.groundAt(this.pos.x, this.pos.z, this.radius, this.pos.y, UP_STEP);
    if (this.onGround) {
      if (ground <= this.pos.y + UP_STEP + 0.01 && ground >= this.pos.y - DOWN_STEP) {
        this.pos.y = ground;
        this.vel.y = 0;
      } else {
        this.onGround = false;
        this.fallStartY = this.pos.y;
      }
    }
    if (!this.onGround) {
      this.vel.y -= 21 * dt;
      if (this.vel.y < -40) this.vel.y = -40;
      this.pos.y += this.vel.y * dt;
      const ceil = col.ceilingAt(this.pos.x, this.pos.z, this.radius, this.pos.y, UP_STEP, this.pos.y + this.height);
      if (this.pos.y + this.height > ceil && this.vel.y > 0) { this.pos.y = ceil - this.height; this.vel.y = 0; }
      const g2 = col.groundAt(this.pos.x, this.pos.z, this.radius, this.pos.y, UP_STEP);
      if (this.pos.y <= g2) {
        const fall = this.fallStartY - g2;
        this.pos.y = g2;
        this.onGround = true;
        if (this.vel.y < -4) G.audio?.play('land', { vol: Math.min(1, -this.vel.y / 12) });
        if (fall > 5.5) this.hurt((fall - 5.5) * 9, null, 'fall');
        this.vel.y = 0;
      }
      if (this.pos.y > this.fallStartY) this.fallStartY = this.pos.y;
    }
    // safety: never fall through the world
    const base = col.baseGround(this.pos.x, this.pos.z);
    if (this.pos.y < base - 2) { this.pos.y = base; this.vel.y = 0; this.onGround = true; }

    // ---- footsteps
    const hs = Math.hypot(this.vel.x, this.vel.z);
    if (this.onGround && hs > 0.5) {
      this.stepDist += hs * dt;
      const stepLen = this.sprinting ? 2.05 : this.crouching ? 1.15 : 1.6;
      if (this.stepDist > stepLen) {
        this.stepDist = 0;
        const surf = G.cells.current.surfaceAt ? G.cells.current.surfaceAt(this.pos.x, this.pos.z, this.pos.y) : 'wood';
        G.audio?.footstep(surf, this.sprinting ? 1 : this.crouching ? 0.35 : 0.7);
        events.emit('player:step', { surf });
      }
    }

    // ---- drunkenness fades
    if (this.drunk > 0) this.drunk = Math.max(0, this.drunk - dt * 0.011 * (1 + (G.skills?.level('drinking') || 0) / 50));
    // natural healing
    if (G.time - this.lastHurt > 8 && this.health < this.maxHealth && !this.dead) this.health = Math.min(this.maxHealth, this.health + dt * 0.6);

    this._applyCamera(dt, hs);
  }

  toggleCrouch() {
    if (this.crouching) {
      // only stand if there is room
      const col = G.cells.current.col;
      const ceil = col.ceilingAt(this.pos.x, this.pos.z, this.radius, this.pos.y, UP_STEP, this.pos.y + this.standHeight);
      if (this.pos.y + this.standHeight > ceil) {
        if (G.time - (this._lowMsg || -10) > 3) { this._lowMsg = G.time; G.ui?.notify('No room to stand up here.'); }
        return;
      }
      this.crouching = false;
      this.height = this.standHeight;
    } else {
      this.crouching = true;
      this.height = 1.15;
    }
    events.emit('player:crouch', this.crouching);
  }

  _applyCamera(dt, hs = 0) {
    const S = G.settings;
    // (the eye goes down when you crouch and back up when you stand: it used to follow
    // itself, so after the first crouch it stayed down for good)
    const targetEye = this.crouching ? this.crouchEye : this.standEye;
    this.eye += (targetEye - this.eye) * Math.min(1, dt * 10);
    if (Math.abs(targetEye - this.eye) < 0.002) this.eye = targetEye;
    const wantEyeY = this.pos.y + this.eye;
    // smooth only upward steps (stairs), follow instantly downward/airborne
    if (this.onGround && wantEyeY > this.eyeY) this.eyeY += (wantEyeY - this.eyeY) * Math.min(1, dt * 16);
    else this.eyeY = wantEyeY;

    // head bob
    const moving = this.onGround && hs > 0.6;
    this.bobAmt += ((moving ? 1 : 0) - this.bobAmt) * Math.min(1, dt * 8);
    this.bobT += dt * (hs * 1.75 + 0.01);
    const bobScale = S.headBob ? 1 : 0.15;
    const by = Math.sin(this.bobT * 2) * 0.038 * this.bobAmt * bobScale * (this.sprinting ? 1.4 : 1);
    const bx = Math.cos(this.bobT) * 0.022 * this.bobAmt * bobScale;

    // shake
    let shx = 0, shy = 0;
    if (this.shake > 0) {
      this.shake = Math.max(0, this.shake - dt * 2.5);
      shx = (Math.random() - 0.5) * this.shake * 0.12;
      shy = (Math.random() - 0.5) * this.shake * 0.12;
    }

    const cam = this.camera;
    const sy = Math.sin(this.yaw), cy = Math.cos(this.yaw);
    cam.position.set(this.pos.x + cy * bx, this.eyeY + by, this.pos.z - sy * bx);
    const d = this.drunk;
    const roll = Math.sin(G.time * 0.7) * 0.07 * d + Math.sin(G.time * 1.9) * 0.015 * d;
    cam.rotation.set(this.pitch + shy + Math.sin(G.time * 0.9) * 0.03 * d, this.yaw + shx + Math.sin(G.time * 0.43) * 0.05 * d, roll, 'YXZ');

    // FOV
    const baseFov = S.fov || 72;
    const want = baseFov + (this.sprinting ? 5 : 0) + d * 6 * Math.sin(G.time * 0.6);
    this.fovKick += (want - this.fovKick) * Math.min(1, dt * 6);
    if (Math.abs(cam.fov - this.fovKick) > 0.01) { cam.fov = this.fovKick; cam.updateProjectionMatrix(); }
  }

  hurt(amount, fromPos = null, kind = 'hit') {
    if (this.dead || G.flags.godMode) return;
    const armor = (G.inventory ? G.inventory.armorRating() : 0) + (G.powers?.active?.bag ? 15 : 0);
    let dmg = amount * (1 - Math.min(0.6, armor / 100));
    if (this.blocking && kind === 'hit') { dmg *= 0.35; G.audio?.play('block'); }
    this.health -= dmg;
    this.lastHurt = G.time;
    this.shake = Math.min(1.2, this.shake + dmg / 18);
    G.ui?.damageFlash(Math.min(1, dmg / 25));
    G.audio?.play('hurt');
    if (fromPos && kind === 'hit') {
      const dx = this.pos.x - fromPos.x, dz = this.pos.z - fromPos.z, l = Math.hypot(dx, dz) || 1;
      this.vel.x += dx / l * 4; this.vel.z += dz / l * 4;
    }
    if (this.health <= 0) {
      this.health = 0;
      this.dead = true;
      events.emit('player:died', { kind });
    }
  }

  heal(n) { this.health = Math.min(this.maxHealth, this.health + n); }

  forward(out = new THREE.Vector3()) {
    return out.set(-Math.sin(this.yaw) * Math.cos(this.pitch), Math.sin(this.pitch), -Math.cos(this.yaw) * Math.cos(this.pitch));
  }
  eyePos(out = new THREE.Vector3()) { return out.copy(this.camera.position); }
}
