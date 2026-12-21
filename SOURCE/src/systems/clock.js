// Time and weather. One real minute is half an hour in the valley.
import * as THREE from 'three';
import { G } from '../game.js';
import { events } from '../engine/events.js';

const DAYS = ['Luni', 'Marți', 'Miercuri', 'Joi', 'Vineri', 'Sâmbătă', 'Duminică'];

export class Clock {
  constructor() {
    this.hours = 10.5;
    this.day = 1;       // day 1 is a Tuesday. Everything happens on a Tuesday.
    this.scale = 30;    // game seconds per real second
  }
  update(dt) { this.advance(dt * this.scale / 3600, false); }
  advance(h, announce = true) {
    const before = this.hours;
    this.hours += h;
    while (this.hours >= 24) { this.hours -= 24; this.day++; events.emit('clock:newDay', { day: this.day }); }
    if (announce) events.emit('clock:skip', { from: before, hours: h });
  }
  abs() { return this.day * 24 + this.hours; }
  get weekday() { return DAYS[this.day % 7]; }
  text() {
    const h = Math.floor(this.hours), m = Math.floor((this.hours - h) * 60);
    return `${this.weekday}, ziua ${this.day} · ${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  }
  isNight() { return this.hours >= 20.6 || this.hours < 5.9; }
  serialize() { return { hours: this.hours, day: this.day }; }
  load(d) { if (d) { this.hours = d.hours ?? 10.5; this.day = d.day ?? 1; } }
}

// Weather: a slow random walk between clear, cloudy, rain and fog.
const STATES = {
  clear: { overcast: 0.0, fog: 0.0, rain: 0, next: [['clear', 3], ['cloudy', 3], ['fog', 1]] },
  cloudy: { overcast: 0.55, fog: 0.0, rain: 0, next: [['clear', 3], ['cloudy', 1], ['rain', 2], ['fog', 1]] },
  rain: { overcast: 0.9, fog: 0.15, rain: 1, next: [['cloudy', 3], ['rain', 1]] },
  fog: { overcast: 0.3, fog: 0.9, rain: 0, next: [['clear', 2], ['cloudy', 2]] },
};

export class Weather {
  constructor() {
    this.state = 'clear';
    this.cur = { overcast: 0, fog: 0, rain: 0 };
    this.left = 5;   // game hours until the next change
    this.flash = 0;
    this.thunderT = 20;
    this.rainMesh = null;
  }

  pickNext() {
    const opts = STATES[this.state].next;
    let sum = 0; for (const [, w] of opts) sum += w;
    let r = Math.random() * sum;
    for (const [s, w] of opts) { r -= w; if (r <= 0) return s; }
    return opts[0][0];
  }

  set(s, instant = false) {
    this.state = s;
    this.left = 2 + Math.random() * 5;
    if (instant) Object.assign(this.cur, { overcast: STATES[s].overcast, fog: STATES[s].fog, rain: STATES[s].rain });
  }

  update(dt, gameHours) {
    this.left -= gameHours;
    if (this.left <= 0) this.set(this.pickNext());
    const T = STATES[this.state];
    const k = Math.min(1, dt * 0.05);
    for (const key of ['overcast', 'fog', 'rain']) this.cur[key] += (T[key] - this.cur[key]) * k;
    if (this.cur.rain < 0.02 && T.rain === 0) this.cur.rain = 0;
    // thunder in heavy rain
    if (this.cur.rain > 0.7 && G.cells.current?.exterior) {
      this.thunderT -= dt;
      if (this.thunderT <= 0) {
        this.thunderT = 25 + Math.random() * 50;
        this.flash = 1;
        setTimeout(() => G.audio?.play('thunder'), 600 + Math.random() * 2500);
      }
    }
    this.flash = Math.max(0, this.flash - dt * 3);
    this.updateRain(dt);
  }

  // Rain: short streaks around the camera.
  ensureRain() {
    if (this.rainMesh) return;
    const N = 1400;
    const pos = new Float32Array(N * 6);
    this.drops = new Float32Array(N * 3);
    for (let i = 0; i < N; i++) {
      this.drops[i * 3] = (Math.random() - 0.5) * 40;
      this.drops[i * 3 + 1] = Math.random() * 20;
      this.drops[i * 3 + 2] = (Math.random() - 0.5) * 40;
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    const m = new THREE.LineBasicMaterial({ color: 0xa8b4c0, transparent: true, opacity: 0.45, depthWrite: false, fog: true });
    this.rainMesh = new THREE.LineSegments(g, m);
    this.rainMesh.frustumCulled = false;
    this.rainMesh.renderOrder = 3;
  }

  updateRain(dt) {
    const want = this.cur.rain > 0.05 && G.cells.current?.exterior;
    if (!want) { if (this.rainMesh?.parent) this.rainMesh.parent.remove(this.rainMesh); return; }
    this.ensureRain();
    if (this.rainMesh.parent !== G.scene) G.scene.add(this.rainMesh);
    const cam = G.camera.position;
    const pos = this.rainMesh.geometry.attributes.position.array;
    const N = this.drops.length / 3;
    const active = Math.floor(N * Math.min(1, this.cur.rain));
    const fall = 16 * dt, wind = 2.2;
    for (let i = 0; i < N; i++) {
      const d = this.drops;
      d[i * 3 + 1] -= fall;
      d[i * 3] += wind * dt * 0.3;
      if (d[i * 3 + 1] < -2) { d[i * 3] = (Math.random() - 0.5) * 40; d[i * 3 + 1] = 16 + Math.random() * 4; d[i * 3 + 2] = (Math.random() - 0.5) * 40; }
      const x = cam.x + d[i * 3], y = cam.y + d[i * 3 + 1] - 4, z = cam.z + d[i * 3 + 2];
      const o = i * 6;
      if (i >= active) { pos[o] = pos[o + 3] = x; pos[o + 1] = pos[o + 4] = -9999; pos[o + 2] = pos[o + 5] = z; continue; }
      pos[o] = x; pos[o + 1] = y; pos[o + 2] = z;
      pos[o + 3] = x + 0.04; pos[o + 4] = y + 0.55; pos[o + 5] = z;
    }
    this.rainMesh.geometry.attributes.position.needsUpdate = true;
  }

  serialize() { return { state: this.state, left: this.left, cur: { ...this.cur } }; }
  load(d) { if (d) { this.state = d.state || 'clear'; this.left = d.left ?? 4; Object.assign(this.cur, d.cur || {}); } }
}
