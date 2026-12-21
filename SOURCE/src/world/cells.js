// "Cells": the exterior world and every interior are separate spaces joined by
// load doors, exactly like the RPGs we grew up with (and with loading tips).
import * as THREE from 'three';
import { G } from '../game.js';
import { CollisionWorld } from '../engine/collision.js';
import { events } from '../engine/events.js';

export class Cell {
  constructor(id, opts = {}) {
    this.id = id;
    this.name = opts.name || id;
    this.exterior = !!opts.exterior;
    this.group = new THREE.Group();
    this.group.name = 'cell:' + id;
    this.col = new CollisionWorld(opts.exterior ? 8 : 4);
    this.interactables = [];
    this.npcs = [];
    this.updaters = [];
    this.spawns = {};
    this.lights = [];          // {pos:Vector3, color, intensity, distance, flicker, on:()=>bool}
    this.built = false;
    this.builder = opts.build || null;
    this.env = Object.assign({ ambient: 0x8a7a68, ground: 0x2a2018, intensity: 1.15, fog: 0x0a0806, fogDensity: 0.02, sun: false }, opts.env || {});
    this.surface = opts.surface || 'wood';
    this.music = opts.music || null;
    this.ambience = opts.ambience || 'interior';
    this.owner = opts.owner || null;   // npc id: taking things here is stealing
    this.tags = opts.tags || [];
    this.onEnter = opts.onEnter || null;
    this.ceil = opts.ceil ?? Infinity;
  }

  build() {
    if (this.built) return;
    this.built = true;
    if (this.builder) this.builder(this);
    this.col.ceilY = this.ceil;
  }

  addInteractable(it) {
    it.cell = this;
    this.interactables.push(it);
    return it;
  }
  removeInteractable(it) {
    const i = this.interactables.indexOf(it);
    if (i >= 0) this.interactables.splice(i, 1);
  }

  addLight(pos, opts = {}) {
    const l = { pos: pos.clone ? pos.clone() : new THREE.Vector3(pos[0], pos[1], pos[2]), color: new THREE.Color(opts.color ?? 0xffc477), intensity: opts.intensity ?? 6, distance: opts.distance ?? 9, flicker: opts.flicker || 0, on: opts.on || null, minor: !!opts.minor };
    this.lights.push(l);
    return l;
  }

  surfaceAt(x, z, y) {
    if (this.exterior && G.terrain) {
      const g = G.terrain.getHeight(x, z);
      if (y > g + 0.15) return 'wood';
      return G.terrain.surfaceAt(x, z);
    }
    return this.surface;
  }
}

// A small pool of point lights reassigned every frame to the nearest light
// sources, so the village can have dozens of lamps for the price of four.
export class LightPool {
  constructor(scene, n = 4) {
    this.lights = [];
    for (let i = 0; i < n; i++) {
      const l = new THREE.PointLight(0xffc477, 0, 10, 1.6);
      l.castShadow = false;
      scene.add(l);
      this.lights.push(l);
    }
    this._cands = [];
  }
  update(cell, eye, t, nightLevel) {
    const c = this._cands; c.length = 0;
    if (cell) {
      for (const s of cell.lights) {
        if (s.on && !s.on()) continue;
        const d = s.pos.distanceToSquared(eye);
        if (d > 70 * 70) continue;
        // the street lamps are many and alike: anything else as near (a car, a porch, a fire) goes first
        c.push([s.minor ? d * 2.25 : d, s]);
      }
    }
    c.sort((a, b) => a[0] - b[0]);
    for (let i = 0; i < this.lights.length; i++) {
      const L = this.lights[i];
      if (i < c.length) {
        const s = c[i][1];
        L.position.copy(s.pos);
        L.color.copy(s.color);
        let inten = s.intensity;
        if (s.flicker) inten *= 1 - s.flicker * (0.5 + 0.5 * Math.sin(t * 13 + i * 7) * Math.sin(t * 7.3 + i));
        if (cell.exterior) inten *= nightLevel;
        // fade out with distance so swaps are invisible
        const fade = 1 - Math.min(1, Math.max(0, (Math.sqrt(s.pos.distanceToSquared(eye)) - 40) / 30));
        L.intensity = inten * fade;
        L.distance = s.distance;
      } else {
        L.intensity = 0;
      }
    }
  }
}

export class CellManager {
  constructor(scene) {
    this.scene = scene;
    this.cells = new Map();
    this.current = null;
    this.transitioning = false;
    this.interiorHemi = new THREE.HemisphereLight(0x8a7a68, 0x2a2018, 1.1);
    this.interiorFog = new THREE.FogExp2(0x0a0806, 0.02);
    this.lightPool = new LightPool(scene, 4);
  }

  register(cell) { this.cells.set(cell.id, cell); return cell; }
  get(id) { return this.cells.get(id); }

  // Instantly switch (used at load time); enter() wraps this with a fade.
  activate(id, spawn) {
    const cell = this.cells.get(id);
    if (!cell) throw new Error('No such cell: ' + id);
    cell.build();
    const prev = this.current;
    if (prev) {
      this.scene.remove(prev.group);
      if (prev.exterior) G.sky?.detach(this.scene);
      else this.scene.remove(this.interiorHemi);
    }
    this.current = cell;
    this.scene.add(cell.group);
    if (cell.exterior) {
      G.sky?.attach(this.scene);
      this.scene.background = null;
    } else {
      this.interiorHemi.color.set(cell.env.ambient);
      this.interiorHemi.groundColor.set(cell.env.ground);
      this.interiorHemi.intensity = cell.env.intensity;
      this.scene.add(this.interiorHemi);
      this.interiorFog.color.set(cell.env.fog);
      this.interiorFog.density = cell.env.fogDensity;
      this.scene.fog = this.interiorFog;
      this.scene.background = new THREE.Color(cell.env.fog);
    }
    if (spawn) {
      const s = typeof spawn === 'string' ? cell.spawns[spawn] : spawn;
      if (s && G.player) {
        let y = s.y ?? cell.col.groundAt(s.x, s.z, 0.3, 50, 100);
        // a save from before the ground was moved (the Combinatul's terrace) never starts you underground
        if (cell.exterior && G.terrain) y = Math.max(y, G.terrain.getHeight(s.x, s.z));
        G.player.teleport(s.x, y, s.z, s.yaw ?? 0);
      }
    }
    if (prev !== cell) {
      events.emit('cell:enter', { cell, prev });
      if (cell.onEnter) cell.onEnter(cell, prev);
    }
    return cell;
  }

  async enter(id, spawn, { fade = true, tip = true } = {}) {
    if (this.transitioning) return;
    this.transitioning = true;
    const prevMode = G.mode;
    try {
      G.mode = 'loading';
      if (fade && G.ui) await G.ui.fadeOut(0.22);
      const cell = this.cells.get(id);
      const needsBuild = cell && !cell.built;
      if (tip && G.ui) G.ui.showLoading(cell ? cell.name : id);
      await new Promise((r) => setTimeout(r, needsBuild ? 30 : 10));
      this.activate(id, spawn);
      // let the renderer compile the new cell while the tip is shown
      if (G.renderer && G.camera) { try { G.renderer.compile(this.scene, G.camera); } catch (_) { /* ignore */ } }
      await new Promise((r) => setTimeout(r, tip ? 650 : 50));
      if (tip && G.ui) G.ui.hideLoading();
      G.mode = prevMode === 'loading' ? 'play' : prevMode;
      if (fade && G.ui) await G.ui.fadeIn(0.3);
      events.emit('cell:entered', { cell: this.current });
    } finally {
      this.transitioning = false;
      if (G.mode === 'loading') G.mode = 'play';
    }
  }
}
