// Renders a slowly rotating 3D model of the selected item into a rectangle of
// the main canvas, the way every self-respecting RPG inventory should.
import * as THREE from 'three';
import { G } from '../game.js';
import { itemMesh } from '../world/itemModels.js';

export class ItemPreview {
  constructor() {
    this.scene = new THREE.Scene();
    this.camera = new THREE.PerspectiveCamera(30, 1, 0.01, 50);
    // same kinds and numbers of lights as the world, so no shaders need recompiling
    this.scene.add(new THREE.HemisphereLight(0xfff4e0, 0x605040, 2.6));
    const d = new THREE.DirectionalLight(0xffffff, 3.2);
    d.position.set(1, 2, 2);
    d.castShadow = true;
    d.shadow.mapSize.set(256, 256);
    this.scene.add(d);
    for (let i = 0; i < 4; i++) { const p = new THREE.PointLight(0xffffff, 0, 1, 1.6); this.scene.add(p); }
    this.holder = new THREE.Group();
    this.scene.add(this.holder);
    this.id = null;
    this.el = null;
    this.angle = 0;
  }

  show(id, el) {
    this.el = el;
    if (id === this.id) return;
    this.id = id;
    this.holder.clear();
    if (!id) return;
    const m = itemMesh(id);
    const box = new THREE.Box3().setFromObject(m);
    const size = box.getSize(new THREE.Vector3());
    const c = box.getCenter(new THREE.Vector3());
    const s = 0.9 / Math.max(size.x, size.y, size.z, 0.01);
    m.position.sub(c);
    const wrap = new THREE.Group();
    wrap.add(m);
    wrap.scale.setScalar(s);
    // lay long things diagonally so they read better
    if (size.z > size.y * 2.5) wrap.rotation.x = -0.9;
    this.holder.add(wrap);
    this.camera.position.set(0, 0.25, 2.6);
    this.camera.lookAt(0, 0, 0);
  }

  hide() { this.el = null; this.id = null; this.holder.clear(); }

  render(dt) {
    if (!this.el || !this.id) return;
    const r = this.el.getBoundingClientRect();
    if (r.width < 4 || r.height < 4) return;
    const renderer = G.renderer;
    const canvas = renderer.domElement;
    const cr = canvas.getBoundingClientRect();
    const sx = canvas.width / cr.width, sy = canvas.height / cr.height;
    const x = Math.round((r.left - cr.left) * sx), w = Math.round(r.width * sx), hgt = Math.round(r.height * sy);
    const y = Math.round(canvas.height - (r.top - cr.top) * sy - hgt);
    this.angle += dt * 0.8;
    this.holder.rotation.y = this.angle;
    this.camera.aspect = w / hgt;
    this.camera.updateProjectionMatrix();
    const ac = renderer.autoClear;
    renderer.autoClear = false;
    renderer.setScissorTest(true);
    renderer.setScissor(x, y, w, hgt);
    renderer.setViewport(x, y, w, hgt);
    renderer.clearDepth();
    renderer.render(this.scene, this.camera);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, canvas.width, canvas.height);
    renderer.autoClear = ac;
  }
}
