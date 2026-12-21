// Build a prop (bus, cart, cauldron...) as its own movable Group instead of
// baking it into the static world batch.
import * as THREE from 'three';
import { Cell } from './cells.js';
import { WorldCtx } from './props.js';

export function buildPropGroup(fn, opts = {}) {
  const tmp = new Cell('prop-' + Math.random().toString(36).slice(2), {});
  const W = new WorldCtx(tmp, null);
  W.p.push(0, 0, 0, opts.rot || 0);
  fn(W, opts);
  W.p.pop();
  const g = new THREE.Group();
  W.batch.build(g);
  // things the builder hung straight on its cell (banners with their own textures) come along when asked
  if (opts.keepCellGroup) for (const c of [...tmp.group.children]) g.add(c);
  g.traverse((o) => { if (o.isMesh) { o.castShadow = opts.cast !== false; o.receiveShadow = true; o.frustumCulled = false; } });
  g.userData.lights = tmp.lights;
  g.userData.smoke = W.smoke;
  return g;
}
