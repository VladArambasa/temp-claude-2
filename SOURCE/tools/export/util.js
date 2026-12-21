// Shared helpers for the asset exporter: saving files through the Node driver,
// turning the game's Lambert materials into glTF-friendly PBR ones, repacking
// sign textures, cutting regions out of the merged world, and thumbnails.
import * as THREE from 'three';
import { GLTFExporter } from '/node_modules/three/examples/jsm/exporters/GLTFExporter.js';
import { GLTFLoader } from '/node_modules/three/examples/jsm/loaders/GLTFLoader.js';
import { signAtlas } from '/src/world/signs.js';

export const manifest = [];
export const stats = { files: 0, bytes: 0, t0: performance.now() };

export function log(...a) {
  const s = a.join(' ');
  try { window.__log?.(`[${((performance.now() - stats.t0) / 1000).toFixed(0)}s] ${s}`); } catch (_) { /* ignore */ }
}

// ------------------------------------------------------------ saving
export function bytesToB64(u8) {
  let s = '';
  const CH = 0x8000;
  for (let i = 0; i < u8.length; i += CH) s += String.fromCharCode.apply(null, u8.subarray(i, i + CH));
  return btoa(s);
}

export async function save(path, data, { quality = 0.9 } = {}) {
  let u8;
  if (typeof data === 'string') u8 = new TextEncoder().encode(data);
  else if (data instanceof HTMLCanvasElement) u8 = new Uint8Array(await (await canvasBlob(data, /\.jpe?g$/i.test(path) ? 'image/jpeg' : 'image/png', quality)).arrayBuffer());
  else if (data instanceof Blob) u8 = new Uint8Array(await data.arrayBuffer());
  else if (data instanceof ArrayBuffer) u8 = new Uint8Array(data);
  else if (ArrayBuffer.isView(data)) u8 = new Uint8Array(data.buffer, data.byteOffset, data.byteLength);
  else throw new Error('save: unsupported data for ' + path);
  const CHUNK = 6 * 1024 * 1024;
  for (let o = 0, k = 0; o < u8.length || k === 0; o += CHUNK, k++) {
    await window.__save(path, bytesToB64(u8.subarray(o, o + CHUNK)), k > 0);
  }
  stats.files++;
  stats.bytes += u8.length;
  return u8.length;
}

export function canvasBlob(c, type = 'image/png', quality = 0.9) {
  return new Promise((res) => c.toBlob(res, type, quality));
}

export function makeCanvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w; c.height = h;
  return c;
}

// nearest-neighbour upscale for crisp pixel textures in engines that filter linearly
export function upscale(src, k) {
  const c = makeCanvas(src.width * k, src.height * k);
  const ctx = c.getContext('2d');
  ctx.imageSmoothingEnabled = false;
  ctx.drawImage(src, 0, 0, c.width, c.height);
  return c;
}

export function imageToCanvas(img) {
  if (img instanceof HTMLCanvasElement) return img;
  const c = makeCanvas(img.width, img.height);
  c.getContext('2d').drawImage(img, 0, 0);
  return c;
}

// ------------------------------------------------------------ materials
// The game uses MeshLambertMaterial everywhere (cheap, 2004-style). glTF wants
// metal/roughness PBR, so every material becomes a fully rough, non-metallic
// MeshStandardMaterial with the same colour, texture, vertex colours and alpha.
// Night-lit materials get their daytime look, except bulbs, candles and neon,
// which are exported glowing.
const EMISSIVE = { window: 0, windowDark: 0, windowIn: 0.9, lamp: 1, neon: 1, neonSigns: 1, candle: 1.2, fire: 1.6, crt: 0.6, gold: 0.4 };
const stdCache = new Map();
const hex = (c) => '#' + c.getHexString();

export function stdMat(m) {
  if (!m) return m;
  if (Array.isArray(m)) return m.map(stdMat);
  let s = stdCache.get(m);
  if (s) return s;
  s = new THREE.MeshStandardMaterial({
    color: m.color ? m.color.clone() : new THREE.Color(1, 1, 1),
    map: m.map || null,
    vertexColors: !!m.vertexColors,
    roughness: 1,
    metalness: 0,
    side: m.side ?? THREE.FrontSide,
    alphaTest: m.alphaTest || 0,
    transparent: !!m.transparent,
    opacity: m.opacity ?? 1,
  });
  const key = m.name || '';
  if (m.emissive) {
    const k = EMISSIVE[key] ?? m.emissiveIntensity ?? 1;
    if (k > 0 && m.emissive.getHex() !== 0) {
      s.emissive.copy(m.emissive);
      s.emissiveIntensity = k;
      if (m.emissiveMap) s.emissiveMap = m.emissiveMap;
    }
  }
  s.name = key || ((m.map?.name ? m.map.name + '_' : 'colour_') + hex(s.color).slice(1));
  stdCache.set(m, s);
  return s;
}

// ------------------------------------------------------------ cloning for export
// A plain copy of an object tree (shared geometry, converted materials) without
// userData, lights, particles, lines or anything the filter rejects.
export function cloneForExport(o, filter = null, { forceVisible = true } = {}) {
  if (filter && !filter(o)) return null;
  if (o.isPoints || o.isLine || o.isSprite || o.isLight || o.isCamera) return null;
  let c;
  if (o.isInstancedMesh) {
    c = new THREE.InstancedMesh(o.geometry, stdMat(o.material), o.count);
    c.instanceMatrix = o.instanceMatrix;
    if (o.instanceColor) c.instanceColor = o.instanceColor;
  } else if (o.isMesh) {
    c = new THREE.Mesh(o.geometry, stdMat(o.material));
  } else {
    c = new THREE.Group();
  }
  c.name = o.name || '';
  if (o.matrixAutoUpdate === false) o.matrix.decompose(c.position, c.quaternion, c.scale);
  else { c.position.copy(o.position); c.quaternion.copy(o.quaternion); c.scale.copy(o.scale); }
  c.visible = forceVisible ? true : o.visible;
  for (const ch of o.children) {
    const cc = cloneForExport(ch, filter, { forceVisible });
    if (cc) c.add(cc);
  }
  if (!c.isMesh && c.children.length === 0) return null;
  return c;
}

// ------------------------------------------------------------ sign textures
// All signs in the game share one 2048² atlas. A model gets only its own signs,
// packed into a small texture of their own.
export function resetSignAtlas() {
  signAtlas().rewind();
}

function isSignMaterial(m) { return m && (/^signs\d*$/.test(m.name) || m.name === 'neonSigns'); }

export function repackSigns(root) {
  const A = signAtlas();
  root.traverse((o) => {
    if (!o.isMesh || o.isInstancedMesh || Array.isArray(o.material) || !isSignMaterial(o.material)) return;
    const neon = o.material.name === 'neonSigns';
    const page = neon ? 0 : Math.max(0, (parseInt(o.material.name.slice(5), 10) || 1) - 1);
    const src = neon ? A.neonCanvas : A.pages[page].canvas;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone();
    const uv = g.attributes.uv;
    const SW = src.width, SH = src.height;
    // one rectangle per sign quad (two triangles share it)
    const rects = [];
    const triRect = [];
    for (let t = 0; t < uv.count / 3; t++) {
      let u0 = Infinity, v0 = Infinity, u1 = -Infinity, v1 = -Infinity;
      for (let k = 0; k < 3; k++) {
        const u = uv.getX(t * 3 + k) * SW, v = uv.getY(t * 3 + k) * SH;
        u0 = Math.min(u0, u); v0 = Math.min(v0, v); u1 = Math.max(u1, u); v1 = Math.max(v1, v);
      }
      const r = { x0: Math.floor(u0 + 0.01), y0: Math.floor(v0 + 0.01), x1: Math.ceil(u1 - 0.01), y1: Math.ceil(v1 - 0.01) };
      let found = rects.findIndex((q) => r.x0 < q.x1 && r.x1 > q.x0 && r.y0 < q.y1 && r.y1 > q.y0);
      if (found < 0) { rects.push(r); found = rects.length - 1; } else {
        const q = rects[found];
        q.x0 = Math.min(q.x0, r.x0); q.y0 = Math.min(q.y0, r.y0); q.x1 = Math.max(q.x1, r.x1); q.y1 = Math.max(q.y1, r.y1);
      }
      triRect.push(found);
    }
    // shelf-pack the rectangles with a 2-pixel bleed border
    const PAD = 2;
    const order = rects.map((r, i) => i).sort((a, b) => (rects[b].y1 - rects[b].y0) - (rects[a].y1 - rects[a].y0));
    const area = rects.reduce((s, r) => s + (r.x1 - r.x0 + PAD * 2) * (r.y1 - r.y0 + PAD * 2), 0);
    const widest = Math.max(...rects.map((r) => r.x1 - r.x0 + PAD * 2));
    let W = 64; while (W < Math.max(widest, Math.sqrt(area) * 1.15)) W *= 2;
    let x = 0, y = 0, rowH = 0;
    for (const i of order) {
      const r = rects[i], w = r.x1 - r.x0 + PAD * 2, h = r.y1 - r.y0 + PAD * 2;
      if (x + w > W) { x = 0; y += rowH; rowH = 0; }
      r.px = x + PAD; r.py = y + PAD;
      x += w; rowH = Math.max(rowH, h);
    }
    let H = 16; while (H < y + rowH) H *= 2;
    const c = makeCanvas(W, H);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#808080'; ctx.fillRect(0, 0, W, H);
    for (const r of rects) {
      const w = r.x1 - r.x0, h = r.y1 - r.y0;
      // bleed: stretch the edge pixels outwards, then the sign itself
      ctx.drawImage(src, r.x0, r.y0, w, h, r.px - PAD, r.py - PAD, w + PAD * 2, h + PAD * 2);
      ctx.drawImage(src, r.x0, r.y0, w, h, r.px, r.py, w, h);
    }
    for (let t = 0; t < uv.count / 3; t++) {
      const r = rects[triRect[t]];
      for (let k = 0; k < 3; k++) {
        const i = t * 3 + k;
        const u = uv.getX(i) * SW, v = uv.getY(i) * SH;
        uv.setXY(i, (r.px + (u - r.x0)) / W, (r.py + (v - r.y0)) / H);
      }
    }
    uv.needsUpdate = true;
    const tex = new THREE.CanvasTexture(c);
    tex.flipY = false;
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.wrapS = tex.wrapT = THREE.ClampToEdgeWrapping;
    tex.magFilter = THREE.LinearFilter;
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.name = neon ? 'neon_signs' : 'signs';
    const m = stdMat(o.material).clone();
    m.map = tex;
    if (neon) { m.emissiveMap = tex; m.emissive = new THREE.Color(1, 1, 1); m.emissiveIntensity = 1; }
    m.name = neon ? 'neon_signs' : 'signs';
    o.geometry = g;
    o.material = m;
  });
}

// ------------------------------------------------------------ geometry helpers
export function countTris(root) {
  let n = 0;
  root.traverse((o) => {
    if (!o.isMesh) return;
    const g = o.geometry;
    const t = (g.index ? g.index.count : g.attributes.position.count) / 3;
    n += o.isInstancedMesh ? t * o.count : t;
  });
  return Math.round(n);
}

export function bounds(root) {
  root.updateMatrixWorld(true);
  return new THREE.Box3().setFromObject(root, true);
}

// Put the model's footprint centre at the origin and its lowest point on y = 0.
export function groundAtOrigin(root) {
  const b = bounds(root);
  if (b.isEmpty()) return root;
  const c = b.getCenter(new THREE.Vector3());
  const g = new THREE.Group();
  g.name = root.name;
  root.position.x -= c.x; root.position.z -= c.z; root.position.y -= b.min.y;
  root.name = (root.name || 'model') + '_mesh';
  g.add(root);
  return g;
}

// Triangles of `mesh` (in world space) whose three corners all lie inside the
// XZ box, appended to accumulators per material. `keep(x, z)` decides.
export function cutTriangles(mesh, keep, acc, offset) {
  const g = mesh.geometry;
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
  const idx = g.index;
  const count = idx ? idx.count : P.count;
  mesh.updateMatrixWorld(true);
  const M = mesh.matrixWorld;
  const NM = new THREE.Matrix3().getNormalMatrix(M);
  const a = new THREE.Vector3(), n = new THREE.Vector3();
  const tri = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Vector3()];
  const mat = Array.isArray(mesh.material) ? mesh.material[0] : mesh.material;
  let bucket = acc.get(mat);
  if (!bucket) { bucket = { pos: [], nor: [], uv: [], col: [], hasCol: !!C }; acc.set(mat, bucket); }
  for (let t = 0; t < count; t += 3) {
    let ok = true;
    for (let k = 0; k < 3; k++) {
      const i = idx ? idx.getX(t + k) : t + k;
      tri[k].fromBufferAttribute(P, i).applyMatrix4(M);
      if (!keep(tri[k].x, tri[k].z)) { ok = false; break; }
    }
    if (!ok) continue;
    for (let k = 0; k < 3; k++) {
      const i = idx ? idx.getX(t + k) : t + k;
      a.copy(tri[k]).sub(offset);
      bucket.pos.push(a.x, a.y, a.z);
      if (N) { n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); bucket.nor.push(n.x, n.y, n.z); }
      else bucket.nor.push(0, 1, 0);
      if (U) bucket.uv.push(U.getX(i), U.getY(i)); else bucket.uv.push(0, 0);
      if (C) bucket.col.push(C.getX(i), C.getY(i), C.getZ(i)); else if (bucket.hasCol) bucket.col.push(1, 1, 1);
    }
  }
}

export function accToGroup(acc, name) {
  const g = new THREE.Group();
  g.name = name;
  for (const [mat, b] of acc) {
    if (!b.pos.length) continue;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(b.pos, 3));
    geo.setAttribute('normal', new THREE.Float32BufferAttribute(b.nor, 3));
    geo.setAttribute('uv', new THREE.Float32BufferAttribute(b.uv, 2));
    if (b.hasCol && b.col.length === b.pos.length) geo.setAttribute('color', new THREE.Float32BufferAttribute(b.col, 3));
    const m = new THREE.Mesh(geo, mat);
    m.name = name + '_' + (mat.name || 'mat');
    g.add(m);
  }
  return g;
}

// Instanced vegetation → ordinary merged meshes (for small regions).
export function bakeInstances(im, keep, acc, offset) {
  const g = im.geometry;
  const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
  const idx = g.index;
  const count = idx ? idx.count : P.count;
  const M = new THREE.Matrix4(), NM = new THREE.Matrix3(), col = new THREE.Color(1, 1, 1);
  const v = new THREE.Vector3(), n = new THREE.Vector3(), c0 = new THREE.Vector3();
  const mat = im.material;
  let bucket = acc.get(mat);
  if (!bucket) { bucket = { pos: [], nor: [], uv: [], col: [], hasCol: true }; acc.set(mat, bucket); }
  let placed = 0;
  for (let k = 0; k < im.count; k++) {
    im.getMatrixAt(k, M);
    c0.setFromMatrixPosition(M);
    if (!keep(c0.x, c0.z)) continue;
    placed++;
    if (im.instanceColor) im.getColorAt(k, col); else col.setRGB(1, 1, 1);
    NM.getNormalMatrix(M);
    for (let t = 0; t < count; t++) {
      const i = idx ? idx.getX(t) : t;
      v.fromBufferAttribute(P, i).applyMatrix4(M).sub(offset);
      bucket.pos.push(v.x, v.y, v.z);
      if (N) { n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); bucket.nor.push(n.x, n.y, n.z); } else bucket.nor.push(0, 1, 0);
      if (U) bucket.uv.push(U.getX(i), U.getY(i)); else bucket.uv.push(0, 0);
      const r = C ? C.getX(i) : 1, gg = C ? C.getY(i) : 1, b = C ? C.getZ(i) : 1;
      bucket.col.push(r * col.r, gg * col.g, b * col.b);
    }
  }
  return placed;
}

// ------------------------------------------------------------ GLB
const exporter = new GLTFExporter();
export async function toGLB(root, animations = []) {
  root.updateMatrixWorld(true);
  // Vertex colours go out as normalised 16-bit integers (core glTF, half the size
  // of floats, no visible difference); glTF wants them in 0..1, and tinted
  // instances can overshoot slightly. Shared geometry stays shared.
  const geoMap = new Map();
  root.traverse((o) => {
    const c = o.isMesh && o.geometry.attributes.color;
    if (!c || c.array instanceof Uint16Array) return;
    let g = geoMap.get(o.geometry);
    if (!g) {
      const a = new Uint16Array(c.count * c.itemSize);
      for (let i = 0; i < c.count; i++) {
        for (let k = 0; k < c.itemSize; k++) a[i * c.itemSize + k] = Math.round(Math.min(1, Math.max(0, c.getComponent(i, k))) * 65535);
      }
      g = o.geometry.clone();
      g.setAttribute('color', new THREE.BufferAttribute(a, c.itemSize, true));
      geoMap.set(o.geometry, g);
    }
    o.geometry = g;
  });
  const ab = await exporter.parseAsync(root, { binary: true, onlyVisible: true, animations, maxTextureSize: 4096 });
  return snapGLB(ab);
}

// Snap the float data of a GLB to fine grids: positions to 1/1024 m, normals to
// 1/512, texture coordinates to 1/4096, key times to 1 ms, translations and scales
// to 1/4096 and rotations to 1/32768 (unit length is kept to within 1e-4). Nothing
// visible changes, but the files then compress to about half (the archives that
// carry them must stay small). Bounds (min/max) are recomputed.
const SNAP = { POSITION: 1 / 1024, NORMAL: 1 / 512, TEXCOORD_0: 1 / 4096, TIME: 1 / 1000, translation: 1 / 4096, scale: 1 / 4096, rotation: 1 / 32768 };
export function snapGLB(ab) {
  const dv = new DataView(ab);
  if (dv.getUint32(0, true) !== 0x46546c67) return ab;              // 'glTF'
  const jsonLen = dv.getUint32(12, true);
  if (20 + jsonLen + 8 > ab.byteLength) return ab;                     // no binary chunk
  const json = JSON.parse(new TextDecoder().decode(new Uint8Array(ab, 20, jsonLen)));
  const binOff = 20 + jsonLen + 8;
  const binLen = dv.getUint32(20 + jsonLen, true);
  const sem = new Map();
  for (const m of json.meshes || []) for (const p of m.primitives) for (const [k, v] of Object.entries(p.attributes)) sem.set(v, k);
  for (const a of json.animations || []) for (const c of a.channels) { const smp = a.samplers[c.sampler]; sem.set(smp.input, 'TIME'); sem.set(smp.output, c.target.path); }
  const COMPS = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4, MAT4: 16 };
  (json.accessors || []).forEach((acc, i) => {
    const step = SNAP[sem.get(i)];
    if (!step || acc.componentType !== 5126 || acc.bufferView === undefined || acc.sparse) return;
    const bv = json.bufferViews[acc.bufferView];
    const n = COMPS[acc.type];
    const stride = bv.byteStride || n * 4;
    const off = binOff + (bv.byteOffset || 0) + (acc.byteOffset || 0);
    const min = new Array(n).fill(Infinity), max = new Array(n).fill(-Infinity);
    for (let e = 0; e < acc.count; e++) {
      for (let c = 0; c < n; c++) {
        const o = off + e * stride + c * 4;
        const v = Math.fround(Math.round(dv.getFloat32(o, true) / step) * step);
        dv.setFloat32(o, v, true);
        if (v < min[c]) min[c] = v;
        if (v > max[c]) max[c] = v;
      }
    }
    if (acc.min) acc.min = min;
    if (acc.max) acc.max = max;
  });
  // write the JSON back (same layout, new length, padded with spaces)
  let text = JSON.stringify(json);
  while (new TextEncoder().encode(text).length % 4) text += ' ';
  const jb = new TextEncoder().encode(text);
  const out = new ArrayBuffer(12 + 8 + jb.length + 8 + binLen);
  const o = new DataView(out);
  o.setUint32(0, 0x46546c67, true); o.setUint32(4, 2, true); o.setUint32(8, out.byteLength, true);
  o.setUint32(12, jb.length, true); o.setUint32(16, 0x4e4f534a, true);                 // 'JSON'
  new Uint8Array(out, 20, jb.length).set(jb);
  o.setUint32(20 + jb.length, binLen, true); o.setUint32(24 + jb.length, 0x004e4942, true);   // 'BIN'
  new Uint8Array(out, 28 + jb.length, binLen).set(new Uint8Array(ab, binOff, binLen));
  return out;
}

// ------------------------------------------------------------ thumbnails
// Every exported file is loaded back with GLTFLoader and photographed: a check
// that the file is readable, and a contact sheet for browsing.
let thumbRenderer = null, thumbScene = null, thumbCam = null;
const loader = new GLTFLoader();
export const thumbs = new Map(); // category -> [{name, canvas}]

function ensureThumbRenderer(size) {
  if (thumbRenderer) { thumbRenderer.setSize(size, size, false); return; }
  const canvas = makeCanvas(size, size);
  thumbRenderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  thumbRenderer.outputColorSpace = THREE.SRGBColorSpace;
  thumbRenderer.setPixelRatio(1);
  thumbRenderer.setSize(size, size, false);
  thumbScene = new THREE.Scene();
  thumbScene.background = new THREE.Color(0x2b2622);
  thumbScene.add(new THREE.HemisphereLight(0xfff4e0, 0x3a3028, 1.6));
  const sun = new THREE.DirectionalLight(0xffffff, 2.2);
  sun.position.set(4, 8, 6);
  thumbScene.add(sun);
  thumbCam = new THREE.PerspectiveCamera(30, 1, 0.05, 5000);
}

export async function loadGLB(ab) {
  return new Promise((res, rej) => loader.parse(ab, '', res, rej));
}

export async function thumbnail(ab, { size = 256, view = 'front', clip = null, clipTime = 0.33, clipY = null } = {}) {
  const gltf = await loadGLB(ab);
  ensureThumbRenderer(size);
  const scene = gltf.scene;
  if (clip && gltf.animations.length) {
    const a = gltf.animations.find((x) => x.name === clip) || gltf.animations[0];
    const mixer = new THREE.AnimationMixer(scene);
    mixer.clipAction(a).play();
    mixer.update(a.duration * clipTime);
  }
  thumbScene.add(scene);
  scene.updateMatrixWorld(true);
  const b = new THREE.Box3().setFromObject(scene, true);
  const c = b.getCenter(new THREE.Vector3());
  const s = b.getSize(new THREE.Vector3());
  const r = Math.max(0.05, s.length() / 2);
  const dist = r / Math.sin(THREE.MathUtils.degToRad(thumbCam.fov / 2)) * 1.02;
  const dir = view === 'top' ? new THREE.Vector3(0.0001, 1, 0.35).normalize() : new THREE.Vector3(0.55, 0.42, 1).normalize();
  thumbCam.position.copy(c).addScaledVector(dir, dist);
  thumbCam.near = Math.max(0.01, dist - r * 2); thumbCam.far = dist + r * 3;
  thumbCam.lookAt(c);
  thumbCam.updateProjectionMatrix();
  thumbRenderer.clippingPlanes = clipY != null ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), clipY)] : [];
  thumbRenderer.render(thumbScene, thumbCam);
  const out = makeCanvas(size, size);
  out.getContext('2d').drawImage(thumbRenderer.domElement, 0, 0);
  thumbScene.remove(scene);
  scene.traverse((o) => { if (o.isMesh) { o.geometry.dispose(); for (const m of [].concat(o.material)) { m.map?.dispose(); m.dispose(); } } });
  return { canvas: out, gltf };
}

export function addThumb(category, name, canvas) {
  if (!thumbs.has(category)) thumbs.set(category, []);
  thumbs.get(category).push({ name, canvas });
}

export async function writeContactSheets(dir = 'previews') {
  for (const [cat, list] of thumbs) {
    const cell = 200, label = 22, cols = Math.min(8, Math.max(1, Math.ceil(Math.sqrt(list.length * 1.6))));
    const rows = Math.ceil(list.length / cols);
    const c = makeCanvas(cols * cell, rows * (cell + label) + 40);
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#1a1714'; ctx.fillRect(0, 0, c.width, c.height);
    ctx.fillStyle = '#e8d8b0'; ctx.font = 'bold 22px sans-serif'; ctx.textBaseline = 'top';
    ctx.fillText(`World of Zacusca — ${cat} (${list.length})`, 10, 8);
    list.forEach((t, i) => {
      const x = (i % cols) * cell, y = 40 + Math.floor(i / cols) * (cell + label);
      ctx.drawImage(t.canvas, x + 2, y + 2, cell - 4, cell - 4);
      ctx.fillStyle = '#d8ccb0'; ctx.font = '13px sans-serif';
      let n = t.name; while (ctx.measureText(n).width > cell - 8 && n.length > 4) n = n.slice(0, -2);
      ctx.fillText(n, x + 4, y + cell + 3);
    });
    await save(`${dir}/${cat}.jpg`, c, { quality: 0.68 });
  }
}
