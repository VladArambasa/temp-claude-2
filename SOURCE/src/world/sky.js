// Sky dome, sun & moon, stars, low-poly clouds, the distant Carpathians,
// and the time-of-day lighting that makes sunset over Borcanu de Jos matter.
import * as THREE from 'three';
import { RNG } from '../engine/rng.js';
import { lerp, smoothstep } from '../engine/noise.js';

const C = (h) => new THREE.Color(h);

// time-of-day keyframes
const KEYS = [
  { h: 0.0, top: 0x070b18, hor: 0x161d30, sun: 0x8090c0, sunI: 0.22, hs: 0x34406a, hg: 0x0c0c14, hi: 0.62, fog: 0x121827, glow: 0.0 },
  { h: 4.6, top: 0x0a1020, hor: 0x1d2538, sun: 0x8090c0, sunI: 0.2, hs: 0x38446c, hg: 0x0e0e16, hi: 0.62, fog: 0x171e2e, glow: 0.0 },
  { h: 5.6, top: 0x2a3c6a, hor: 0xc98f7c, sun: 0xff9c66, sunI: 0.35, hs: 0x7d88aa, hg: 0x3a3430, hi: 0.85, fog: 0xa89088, glow: 0.7 },
  { h: 7.0, top: 0x5a8ac8, hor: 0xe6cba6, sun: 0xffd2a6, sunI: 1.55, hs: 0xa8c0e0, hg: 0x5a5040, hi: 1.05, fog: 0xc9c2b2, glow: 0.6 },
  { h: 10.0, top: 0x3f7fcf, hor: 0xb3cde6, sun: 0xfff3e2, sunI: 2.45, hs: 0xbad3f0, hg: 0x6a6048, hi: 1.15, fog: 0xb3c7dc, glow: 0.35 },
  { h: 15.5, top: 0x3f7fcf, hor: 0xb6cfe6, sun: 0xfff0dc, sunI: 2.4, hs: 0xbad3f0, hg: 0x6a6048, hi: 1.15, fog: 0xb6c9dc, glow: 0.35 },
  { h: 17.8, top: 0x4a7ac0, hor: 0xe2cfaa, sun: 0xffdcaa, sunI: 2.1, hs: 0xb0c2de, hg: 0x6a5a40, hi: 1.05, fog: 0xc4c4b4, glow: 0.55 },
  { h: 19.3, top: 0x3c5896, hor: 0xeeaa6c, sun: 0xffa056, sunI: 1.75, hs: 0x9ea2c2, hg: 0x5c4232, hi: 0.95, fog: 0xc9a88c, glow: 1.0 },
  { h: 20.3, top: 0x2a3a72, hor: 0xd8704e, sun: 0xff6a36, sunI: 0.75, hs: 0x726a92, hg: 0x40302a, hi: 0.8, fog: 0x8e6a6c, glow: 1.0 },
  { h: 21.2, top: 0x131b3a, hor: 0x4c3c5c, sun: 0x8090c0, sunI: 0.12, hs: 0x424a72, hg: 0x1c1818, hi: 0.66, fog: 0x3a3449, glow: 0.2 },
  { h: 22.4, top: 0x070b18, hor: 0x161d30, sun: 0x8090c0, sunI: 0.22, hs: 0x34406a, hg: 0x0c0c14, hi: 0.62, fog: 0x121827, glow: 0.0 },
  { h: 24.0, top: 0x070b18, hor: 0x161d30, sun: 0x8090c0, sunI: 0.22, hs: 0x34406a, hg: 0x0c0c14, hi: 0.62, fog: 0x121827, glow: 0.0 },
].map((k) => ({ ...k, top: C(k.top), hor: C(k.hor), sun: C(k.sun), hs: C(k.hs), hg: C(k.hg), fog: C(k.fog) }));

const SUNRISE = 5.9, SUNSET = 20.6;

export class Sky {
  constructor() {
    this.group = new THREE.Group();
    this.group.name = 'sky';
    this.state = {
      top: new THREE.Color(), hor: new THREE.Color(), sun: new THREE.Color(), hs: new THREE.Color(), hg: new THREE.Color(), fog: new THREE.Color(),
      sunI: 1, hi: 1, glow: 0, night: 0, sunDir: new THREE.Vector3(0, 1, 0), moonDir: new THREE.Vector3(0, 1, 0), lightDir: new THREE.Vector3(0, 1, 0),
    };
    this._buildDome();
    this._buildStars();
    this._buildClouds();
    this._buildMountains();
    // lights
    this.sunLight = new THREE.DirectionalLight(0xffffff, 2);
    this.sunLight.castShadow = true;
    this.sunLight.shadow.mapSize.set(2048, 2048);
    const sc = this.sunLight.shadow.camera;
    sc.left = -70; sc.right = 70; sc.top = 70; sc.bottom = -70; sc.near = 1; sc.far = 400;
    this.sunLight.shadow.bias = -0.0004;
    this.sunLight.shadow.normalBias = 0.05;
    this.hemi = new THREE.HemisphereLight(0xbad3f0, 0x6a6048, 1.1);
    this.fog = new THREE.FogExp2(0xb3c7dc, 0.003);
    this.fogDensity = 0.003;
    this.cloudCover = 0.3;
  }

  attach(scene) {
    scene.add(this.group);
    scene.add(this.sunLight);
    scene.add(this.sunLight.target);
    scene.add(this.hemi);
    scene.fog = this.fog;
  }
  detach(scene) {
    scene.remove(this.group); scene.remove(this.sunLight); scene.remove(this.sunLight.target); scene.remove(this.hemi);
    scene.fog = null;
  }

  setShadowQuality(q) {
    const size = q === 'high' ? 4096 : q === 'low' ? 1024 : 2048;
    this.sunLight.castShadow = q !== 'off';
    if (this.sunLight.shadow.mapSize.x !== size) {
      this.sunLight.shadow.mapSize.set(size, size);
      if (this.sunLight.shadow.map) { this.sunLight.shadow.map.dispose(); this.sunLight.shadow.map = null; }
    }
  }

  _buildDome() {
    this.uniforms = {
      uTop: { value: new THREE.Color() },
      uHor: { value: new THREE.Color() },
      uBottom: { value: new THREE.Color() },
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color() },
      uGlow: { value: 0.5 },
      uSunVis: { value: 1 },
      uMoonDir: { value: new THREE.Vector3(0, 1, 0) },
      uMoonVis: { value: 0 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.uniforms,
      side: THREE.BackSide,
      depthWrite: false,
      fog: false,
      vertexShader: /* glsl */`
        varying vec3 vDir;
        void main() {
          vDir = position;
          vec4 p = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
          gl_Position = p.xyww;
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uTop, uHor, uBottom, uSunDir, uSunColor, uMoonDir;
        uniform float uGlow, uSunVis, uMoonVis;
        varying vec3 vDir;
        void main() {
          vec3 d = normalize(vDir);
          float h = d.y;
          vec3 col = h > 0.0 ? mix(uHor, uTop, pow(smoothstep(0.0, 0.62, h), 0.75)) : mix(uHor, uBottom, smoothstep(0.0, -0.18, h));
          float sd = max(dot(d, uSunDir), 0.0);
          col += uSunColor * (pow(sd, 6.0) * 0.32 + pow(sd, 48.0) * 0.5) * uGlow;
          // sun disc, deliberately chunky
          col = mix(col, vec3(1.0, 0.96, 0.85) * 1.6, smoothstep(0.9986, 0.9991, sd) * uSunVis);
          float md = max(dot(d, uMoonDir), 0.0);
          col = mix(col, vec3(0.86, 0.88, 0.96), smoothstep(0.99935, 0.99955, md) * uMoonVis);
          col += vec3(0.25, 0.27, 0.35) * pow(md, 30.0) * 0.25 * uMoonVis;
          gl_FragColor = vec4(col, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.dome = new THREE.Mesh(new THREE.SphereGeometry(1800, 32, 16), mat);
    this.dome.renderOrder = -10;
    this.dome.frustumCulled = false;
    this.group.add(this.dome);
  }

  _buildStars() {
    const rng = new RNG(4242);
    const n = 900, pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) {
      const u = rng.next(), v = rng.range(0.04, 1);
      const th = u * Math.PI * 2, y = v, r = Math.sqrt(1 - y * y);
      pos[i * 3] = Math.cos(th) * r * 1600; pos[i * 3 + 1] = y * 1600; pos[i * 3 + 2] = Math.sin(th) * r * 1600;
      const b = rng.range(0.4, 1);
      col[i * 3] = b; col[i * 3 + 1] = b; col[i * 3 + 2] = b * rng.range(0.9, 1.1);
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    this.starMat = new THREE.PointsMaterial({ size: 2, sizeAttenuation: false, vertexColors: true, transparent: true, opacity: 0, fog: false, depthWrite: false });
    this.stars = new THREE.Points(g, this.starMat);
    this.stars.frustumCulled = false;
    this.stars.renderOrder = -9;
    this.group.add(this.stars);
  }

  _buildClouds() {
    const rng = new RNG(777);
    const geos = [];
    for (let i = 0; i < 34; i++) {
      const a = rng.next() * Math.PI * 2, r = rng.range(260, 1100);
      const cx = Math.cos(a) * r, cz = Math.sin(a) * r, cy = rng.range(300, 420);
      const puffs = rng.int(3, 6);
      for (let k = 0; k < puffs; k++) {
        const s = rng.range(18, 40);
        const g = new THREE.IcosahedronGeometry(1, 0);
        g.scale(s * rng.range(1.4, 2.2), s * rng.range(0.32, 0.5), s * rng.range(1.1, 1.6));
        g.translate(cx + rng.range(-40, 40), cy + rng.range(-6, 8), cz + rng.range(-25, 25));
        geos.push(g);
      }
    }
    const merged = mergeSimple(geos);
    this.cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff, flatShading: true, fog: false, emissive: new THREE.Color(0x404040) });
    this.clouds = new THREE.Mesh(merged, this.cloudMat);
    this.clouds.renderOrder = -8;
    this.group.add(this.clouds);
  }

  _buildMountains() {
    const rng = new RNG(1847);
    const geos = [];
    const rock = new THREE.Color(0x5a6070), snow = new THREE.Color(0xe8ecf4), green = new THREE.Color(0x3a5a3a);
    for (let i = 0; i < 70; i++) {
      const a = (i / 70) * Math.PI * 2 + rng.range(-0.04, 0.04);
      const r = rng.range(1050, 1550);
      const h = rng.range(220, 520) * (Math.abs(Math.sin(a * 1.5)) * 0.5 + 0.6);
      const w = rng.range(260, 420);
      const g = new THREE.ConeGeometry(w, h, rng.int(5, 7), 3);
      g.rotateY(rng.next() * 3);
      const p = g.attributes.position;
      const cols = new Float32Array(p.count * 3);
      for (let k = 0; k < p.count; k++) {
        const y = p.getY(k) + h / 2;
        const t = y / h;
        // roughen
        if (t > 0.05 && t < 0.98) {
          p.setX(k, p.getX(k) * rng.range(0.85, 1.12));
          p.setZ(k, p.getZ(k) * rng.range(0.85, 1.12));
          p.setY(k, p.getY(k) + rng.range(-12, 12));
        }
        const c = t > 0.72 ? snow : t < 0.3 ? green : rock;
        cols[k * 3] = c.r; cols[k * 3 + 1] = c.g; cols[k * 3 + 2] = c.b;
      }
      g.setAttribute('color', new THREE.BufferAttribute(cols, 3));
      g.translate(Math.cos(a) * r, h / 2 - 40, Math.sin(a) * r);
      geos.push(g.toNonIndexed());
      g.dispose();
    }
    const merged = mergeSimple(geos, true);
    merged.computeVertexNormals();
    this.mtnUniforms = {
      uSunDir: { value: new THREE.Vector3(0, 1, 0) },
      uSunColor: { value: new THREE.Color(1, 1, 1) },
      uAmb: { value: new THREE.Color(0.4, 0.45, 0.55) },
      uHaze: { value: new THREE.Color(0.7, 0.75, 0.8) },
      uHazeAmt: { value: 0.5 },
    };
    const mat = new THREE.ShaderMaterial({
      uniforms: this.mtnUniforms,
      fog: false,
      vertexShader: /* glsl */`
        attribute vec3 color;
        varying vec3 vCol; varying vec3 vN; varying float vY;
        void main() {
          vCol = color; vN = normalize(normal); vY = position.y;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }`,
      fragmentShader: /* glsl */`
        uniform vec3 uSunDir, uSunColor, uAmb, uHaze; uniform float uHazeAmt;
        varying vec3 vCol; varying vec3 vN; varying float vY;
        void main() {
          float l = max(dot(normalize(vN), uSunDir), 0.0);
          vec3 c = vCol * (uAmb + uSunColor * l * 0.9);
          float haze = mix(uHazeAmt + 0.35, uHazeAmt, smoothstep(0.0, 380.0, vY));
          c = mix(c, uHaze, clamp(haze, 0.0, 1.0));
          gl_FragColor = vec4(c, 1.0);
          #include <colorspace_fragment>
        }`,
    });
    this.mountains = new THREE.Mesh(merged, mat);
    this.mountains.renderOrder = -7;
    this.mountains.frustumCulled = false;
    this.group.add(this.mountains);
  }

  // hours: 0..24, weather: {overcast, fog, rain}
  update(hours, weather, center, dt, opts = {}) {
    const st = this.state;
    // keyframe blend
    let a = KEYS[0], b = KEYS[1];
    for (let i = 0; i < KEYS.length - 1; i++) {
      if (hours >= KEYS[i].h && hours <= KEYS[i + 1].h) { a = KEYS[i]; b = KEYS[i + 1]; break; }
    }
    const t = (hours - a.h) / Math.max(0.0001, b.h - a.h);
    for (const k of ['top', 'hor', 'sun', 'hs', 'hg', 'fog']) st[k].copy(a[k]).lerp(b[k], t);
    st.sunI = lerp(a.sunI, b.sunI, t);
    st.hi = lerp(a.hi, b.hi, t);
    st.glow = lerp(a.glow, b.glow, t);

    // sun path
    const dayT = (hours - SUNRISE) / (SUNSET - SUNRISE);
    const az = Math.PI * dayT;
    const el = Math.sin(Math.PI * Math.min(Math.max(dayT, -0.2), 1.2)) * (58 * Math.PI / 180);
    st.sunDir.set(Math.cos(az) * Math.cos(el), Math.sin(el), Math.sin(az) * Math.cos(el) * 0.85 + 0.15).normalize();
    // moon roughly opposite
    const nightT = ((hours - SUNSET + 24) % 24) / (24 - (SUNSET - SUNRISE));
    const maz = Math.PI * nightT, mel = Math.sin(Math.PI * Math.min(Math.max(nightT, 0), 1)) * 0.9;
    st.moonDir.set(Math.cos(maz) * Math.cos(mel), Math.sin(mel), 0.3 + Math.sin(maz) * Math.cos(mel) * 0.6).normalize();
    const sunUp = smoothstep(-0.04, 0.06, st.sunDir.y);
    st.night = 1 - smoothstep(-0.12, 0.08, st.sunDir.y);
    // light direction: sun by day, moon by night
    if (sunUp > 0.01 || st.sunDir.y > -0.02) st.lightDir.copy(st.sunDir); else st.lightDir.copy(st.moonDir);
    if (st.lightDir.y < 0.08) { st.lightDir.y = 0.08; st.lightDir.normalize(); }

    // weather
    const oc = Math.max(weather.overcast || 0, weather.rain ? 0.85 : 0);
    const grey = new THREE.Color().setRGB(0.42, 0.45, 0.5).multiplyScalar(lerp(1, 0.18, st.night));
    st.top.lerp(grey, oc * 0.75);
    st.hor.lerp(grey.clone().multiplyScalar(1.15), oc * 0.7);
    st.fog.lerp(grey.clone().multiplyScalar(1.1), oc * 0.6 + (weather.fog || 0) * 0.3);
    if (weather.fog) st.fog.lerp(new THREE.Color().setRGB(0.62, 0.64, 0.66).multiplyScalar(lerp(1, 0.2, st.night)), weather.fog * 0.6);
    st.sunI *= 1 - oc * 0.72;
    st.glow *= 1 - oc * 0.85;
    st.hi *= 1 + oc * 0.12;

    // apply to dome
    const U = this.uniforms;
    U.uTop.value.copy(st.top);
    U.uHor.value.copy(st.hor);
    U.uBottom.value.copy(st.fog).multiplyScalar(0.85);
    U.uSunDir.value.copy(st.sunDir);
    U.uSunColor.value.copy(st.sun);
    U.uGlow.value = st.glow;
    U.uSunVis.value = smoothstep(-0.05, 0.02, st.sunDir.y) * (1 - oc * 0.95);
    U.uMoonDir.value.copy(st.moonDir);
    U.uMoonVis.value = st.night * (1 - oc * 0.9);
    this.starMat.opacity = st.night * (1 - oc) * 0.95;

    // lights
    this.sunLight.color.copy(st.sun);
    this.sunLight.intensity = st.sunI;
    this.hemi.color.copy(st.hs);
    this.hemi.groundColor.copy(st.hg);
    this.hemi.intensity = st.hi;

    // fog
    this.fog.color.copy(st.fog);
    const base = opts.fogBase ?? 0.0024;
    this.fog.density = base + (weather.fog || 0) * 0.016 + (weather.rain ? 0.0025 : 0) + oc * 0.0012;

    // clouds
    this.cloudMat.color.copy(st.hs).lerp(new THREE.Color(1, 1, 1), 0.5).multiplyScalar(lerp(1, 0.25, st.night));
    this.cloudMat.emissive.copy(st.hor).multiplyScalar(0.35 + st.glow * 0.25);
    this.clouds.rotation.y += dt * 0.0012;

    // mountains
    const M = this.mtnUniforms;
    M.uSunDir.value.copy(st.lightDir);
    M.uSunColor.value.copy(st.sun).multiplyScalar(st.sunI * 0.45);
    M.uAmb.value.copy(st.hs).multiplyScalar(st.hi * 0.45);
    M.uHaze.value.copy(st.hor).lerp(st.top, 0.4);
    M.uHazeAmt.value = 0.26 + oc * 0.4 + (weather.fog || 0) * 0.55;

    // follow camera
    if (center) {
      this.dome.position.copy(center);
      this.stars.position.copy(center);
      // shadow camera follows the player, snapped to reduce shimmering
      const snap = 2;
      const cx = Math.round(center.x / snap) * snap, cz = Math.round(center.z / snap) * snap;
      this.sunLight.target.position.set(cx, center.y, cz);
      this.sunLight.position.set(cx + st.lightDir.x * 180, center.y + st.lightDir.y * 180, cz + st.lightDir.z * 180);
      this.sunLight.target.updateMatrixWorld();
    }
  }
}

function mergeSimple(geos, withColor = false) {
  let total = 0;
  const flat = geos.map((g) => (g.index ? g.toNonIndexed() : g));
  for (const g of flat) total += g.attributes.position.count;
  const pos = new Float32Array(total * 3), nor = new Float32Array(total * 3);
  const col = withColor ? new Float32Array(total * 3) : null;
  let o = 0;
  for (const g of flat) {
    if (!g.attributes.normal) g.computeVertexNormals();
    pos.set(g.attributes.position.array, o * 3);
    nor.set(g.attributes.normal.array, o * 3);
    if (col && g.attributes.color) col.set(g.attributes.color.array, o * 3);
    o += g.attributes.position.count;
  }
  const m = new THREE.BufferGeometry();
  m.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  m.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  if (col) m.setAttribute('color', new THREE.BufferAttribute(col, 3));
  m.computeBoundingSphere();
  return m;
}
