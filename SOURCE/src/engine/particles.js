// Tiny CPU particle system rendered as fogged point sprites with per-particle
// size, alpha and colour. Used for chimney smoke, campfires, torches, dust
// and the Moldavian Flame (which may or may not be strong țuică).
import * as THREE from 'three';
import { getTexture } from './textures.js';

export class Particles {
  constructor(max = 512, { texture = 'puff', additive = false, scale = 1, depthTest = true } = {}) {
    this.max = max;
    this.n = 0;
    this.p = new Float32Array(max * 3);
    this.v = new Float32Array(max * 3);
    this.life = new Float32Array(max);
    this.age = new Float32Array(max);
    this.s0 = new Float32Array(max);
    this.s1 = new Float32Array(max);
    this.a0 = new Float32Array(max);
    this.col = new Float32Array(max * 3);
    this.drag = new Float32Array(max);
    this.grav = new Float32Array(max);
    const g = new THREE.BufferGeometry();
    this.aPos = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    this.aSize = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aAlpha = new THREE.BufferAttribute(new Float32Array(max), 1).setUsage(THREE.DynamicDrawUsage);
    this.aColor = new THREE.BufferAttribute(new Float32Array(max * 3), 3).setUsage(THREE.DynamicDrawUsage);
    g.setAttribute('position', this.aPos);
    g.setAttribute('aSize', this.aSize);
    g.setAttribute('aAlpha', this.aAlpha);
    g.setAttribute('aColor', this.aColor);
    g.setDrawRange(0, 0);
    const uniforms = THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { map: { value: getTexture(texture) }, uScale: { value: 300 * scale } }]);
    this.material = new THREE.ShaderMaterial({
      uniforms,
      transparent: true,
      depthWrite: false,
      depthTest,
      fog: true,
      blending: additive ? THREE.AdditiveBlending : THREE.NormalBlending,
      vertexShader: /* glsl */`
        attribute float aSize; attribute float aAlpha; attribute vec3 aColor;
        uniform float uScale;
        varying float vAlpha; varying vec3 vColor;
        #include <fog_pars_vertex>
        void main() {
          vAlpha = aAlpha; vColor = aColor;
          vec4 mvPosition = modelViewMatrix * vec4(position, 1.0);
          gl_PointSize = aSize * uScale / max(0.1, -mvPosition.z);
          gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: /* glsl */`
        uniform sampler2D map;
        varying float vAlpha; varying vec3 vColor;
        #include <fog_pars_fragment>
        void main() {
          vec4 t = texture2D(map, gl_PointCoord);
          gl_FragColor = vec4(vColor * t.rgb, t.a * vAlpha);
          if (gl_FragColor.a < 0.01) discard;
          #include <fog_fragment>
          #include <colorspace_fragment>
        }`,
    });
    this.points = new THREE.Points(g, this.material);
    this.points.frustumCulled = false;
    this.points.renderOrder = 5;
    this.geometry = g;
  }

  emit(x, y, z, vx, vy, vz, { life = 2, s0 = 1, s1 = 2, alpha = 0.6, color = [1, 1, 1], drag = 0, grav = 0 } = {}) {
    let i = this.n;
    if (i >= this.max) {
      // overwrite the oldest
      let oldest = 0, best = -1;
      for (let k = 0; k < this.max; k++) { const r = this.age[k] / this.life[k]; if (r > best) { best = r; oldest = k; } }
      i = oldest;
    } else this.n++;
    this.p[i * 3] = x; this.p[i * 3 + 1] = y; this.p[i * 3 + 2] = z;
    this.v[i * 3] = vx; this.v[i * 3 + 1] = vy; this.v[i * 3 + 2] = vz;
    this.life[i] = life; this.age[i] = 0; this.s0[i] = s0; this.s1[i] = s1; this.a0[i] = alpha;
    this.col[i * 3] = color[0]; this.col[i * 3 + 1] = color[1]; this.col[i * 3 + 2] = color[2];
    this.drag[i] = drag; this.grav[i] = grav;
  }

  update(dt, wind = null) {
    let j = 0;
    const P = this.aPos.array, S = this.aSize.array, A = this.aAlpha.array, Cc = this.aColor.array;
    for (let i = 0; i < this.n; i++) {
      this.age[i] += dt;
      if (this.age[i] >= this.life[i]) continue;
      const k = i * 3;
      const dr = Math.max(0, 1 - this.drag[i] * dt);
      this.v[k] *= dr; this.v[k + 1] = this.v[k + 1] * dr - this.grav[i] * dt; this.v[k + 2] *= dr;
      this.p[k] += (this.v[k] + (wind ? wind.x : 0)) * dt;
      this.p[k + 1] += this.v[k + 1] * dt;
      this.p[k + 2] += (this.v[k + 2] + (wind ? wind.z : 0)) * dt;
      const t = this.age[i] / this.life[i];
      // compact live particles to the front
      if (j !== i) {
        const jk = j * 3;
        this.p[jk] = this.p[k]; this.p[jk + 1] = this.p[k + 1]; this.p[jk + 2] = this.p[k + 2];
        this.v[jk] = this.v[k]; this.v[jk + 1] = this.v[k + 1]; this.v[jk + 2] = this.v[k + 2];
        this.life[j] = this.life[i]; this.age[j] = this.age[i]; this.s0[j] = this.s0[i]; this.s1[j] = this.s1[i]; this.a0[j] = this.a0[i];
        this.col[jk] = this.col[k]; this.col[jk + 1] = this.col[k + 1]; this.col[jk + 2] = this.col[k + 2];
        this.drag[j] = this.drag[i]; this.grav[j] = this.grav[i];
      }
      const jk = j * 3;
      P[jk] = this.p[jk]; P[jk + 1] = this.p[jk + 1]; P[jk + 2] = this.p[jk + 2];
      S[j] = this.s0[j] + (this.s1[j] - this.s0[j]) * t;
      A[j] = this.a0[j] * Math.min(1, t * 6) * (1 - t);
      Cc[jk] = this.col[jk]; Cc[jk + 1] = this.col[jk + 1]; Cc[jk + 2] = this.col[jk + 2];
      j++;
    }
    this.n = j;
    this.geometry.setDrawRange(0, j);
    this.aPos.needsUpdate = true; this.aSize.needsUpdate = true; this.aAlpha.needsUpdate = true; this.aColor.needsUpdate = true;
  }

  clear() { this.n = 0; this.geometry.setDrawRange(0, 0); }
}
