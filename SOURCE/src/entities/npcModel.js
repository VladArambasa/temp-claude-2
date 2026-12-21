// Builds chunky low-poly villagers: box heads with painted faces, big noses,
// bigger moustaches, flat caps, headscarves, tracksuits and rubber boots.
import * as THREE from 'three';
import { makeCanvas, canvasTexture, getTexture } from '../engine/textures.js';
import { RNG } from '../engine/rng.js';

const matCache = new Map();
function mat(color, tex = null) {
  const key = color + '|' + (tex || '');
  let m = matCache.get(key);
  if (!m) {
    m = new THREE.MeshLambertMaterial({ color, map: tex ? getTexture(tex) : null });
    matCache.set(key, m);
  }
  return m;
}

function box(w, h, d, color, tex = null) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, tex));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function cyl(rt, rb, h, color, seg = 7, tex = null) {
  const m = new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, tex));
  m.castShadow = true;
  m.receiveShadow = true;
  return m;
}
function sph(r, color, sx = 1, sy = 1, sz = 1) {
  const m = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 0), mat(color));
  m.scale.set(sx, sy, sz);
  m.castShadow = true;
  return m;
}

// --------------------------------------------------------------- faces
const faceCache = new Map();
function faceTexture(L) {
  const key = JSON.stringify([L.skin, L.hair, L.brows, L.eyes, L.cheeks, L.wrinkles, L.glasses, L.mouth, L.balaclava, L.eyeColor, L.sunken]);
  let t = faceCache.get(key);
  if (t) return t;
  const c = makeCanvas(32, 32);
  const ctx = c.getContext('2d');
  const skin = new THREE.Color(L.skin);
  const css = (col, a = 1) => `rgba(${Math.round(col.r * 255)},${Math.round(col.g * 255)},${Math.round(col.b * 255)},${a})`;
  const sk = new THREE.Color().setHex(L.skin);
  // canvas colours are sRGB: use getHexString round-trip
  const hex = (n) => '#' + new THREE.Color(n).getHexString();
  ctx.fillStyle = hex(L.skin);
  ctx.fillRect(0, 0, 32, 32);
  void skin; void css; void sk;
  if (L.balaclava) {
    ctx.fillStyle = '#1a1a1e'; ctx.fillRect(0, 0, 32, 32);
    ctx.fillStyle = hex(L.skin); ctx.fillRect(6, 11, 20, 6);
  }
  // eyes
  ctx.fillStyle = '#f2efe8';
  ctx.fillRect(8, 12, 6, 4); ctx.fillRect(18, 12, 6, 4);
  ctx.fillStyle = L.eyeColor || '#2a2018';
  ctx.fillRect(10, 12, 3, 4); ctx.fillRect(20, 12, 3, 4);
  // brows
  ctx.fillStyle = hex(L.browColor ?? L.hair ?? 0x3a2a1a);
  if (L.brows === 'heavy') { ctx.fillRect(6, 8, 9, 3); ctx.fillRect(17, 8, 9, 3); }
  else if (L.brows === 'angry') { ctx.fillRect(7, 9, 8, 2); ctx.fillRect(17, 9, 8, 2); ctx.fillRect(13, 10, 2, 2); ctx.fillRect(17, 10, 2, 2); }
  else { ctx.fillRect(8, 9, 6, 1); ctx.fillRect(18, 9, 6, 1); }
  // cheeks
  if (L.cheeks) { ctx.fillStyle = 'rgba(210,70,70,0.45)'; ctx.fillRect(5, 18, 5, 3); ctx.fillRect(22, 18, 5, 3); }
  // wrinkles
  if (L.wrinkles) {
    ctx.fillStyle = 'rgba(80,50,40,0.45)';
    ctx.fillRect(9, 5, 14, 1); ctx.fillRect(11, 3, 10, 1);
    ctx.fillRect(6, 16, 2, 1); ctx.fillRect(24, 16, 2, 1);
    ctx.fillRect(9, 25, 1, 3); ctx.fillRect(22, 25, 1, 3);
  }
  // mouth
  ctx.fillStyle = '#5a2a22';
  if (L.mouth === 'smile') { ctx.fillRect(12, 26, 8, 1); ctx.fillRect(11, 25, 1, 1); ctx.fillRect(20, 25, 1, 1); }
  else if (L.mouth === 'frown') { ctx.fillRect(12, 26, 8, 1); ctx.fillRect(11, 27, 1, 1); ctx.fillRect(20, 27, 1, 1); }
  else if (L.mouth === 'open') { ctx.fillStyle = '#1a0c0a'; ctx.fillRect(12, 24, 8, 5); ctx.fillStyle = '#c8c4a8'; ctx.fillRect(13, 24, 2, 1); ctx.fillRect(17, 24, 2, 1); }
  else ctx.fillRect(12, 26, 8, 1);
  // the risen: dark rings round the eyes
  if (L.sunken) { ctx.fillStyle = 'rgba(40,30,50,0.55)'; ctx.fillRect(7, 16, 8, 2); ctx.fillRect(17, 16, 8, 2); ctx.fillRect(7, 10, 8, 1); ctx.fillRect(17, 10, 8, 1); }
  if (L.glasses === 'sun') {
    // sunglasses: a man of the stage
    ctx.fillStyle = '#121214'; ctx.fillRect(6, 11, 9, 6); ctx.fillRect(17, 11, 9, 6); ctx.fillRect(15, 12, 2, 2);
    ctx.fillStyle = 'rgba(140,190,255,0.55)'; ctx.fillRect(7, 12, 3, 1); ctx.fillRect(18, 12, 3, 1);
  } else if (L.glasses) {
    ctx.strokeStyle = '#1a1a1a'; ctx.lineWidth = 1;
    ctx.strokeRect(7.5, 11.5, 8, 6); ctx.strokeRect(16.5, 11.5, 8, 6);
    ctx.fillStyle = 'rgba(200,220,240,0.25)'; ctx.fillRect(8, 12, 7, 5); ctx.fillRect(17, 12, 7, 5);
  }
  t = canvasTexture(c, { repeat: false, nearest: true, mip: false });
  faceCache.set(key, t);
  return t;
}

// --------------------------------------------------------------- body
// L: look spec. Returns { root, parts } with pivots for animation.
export function buildNPC(L) {
  const rng = new RNG(JSON.stringify(L).length * 17);
  const s = L.scale ?? 1;
  const fat = L.body === 'fat', thin = L.body === 'thin';
  const female = L.sex === 'f';
  const legLen = (female ? 0.78 : 0.82);
  const torsoH = 0.6, torsoW = fat ? 0.56 : thin ? 0.4 : 0.46, torsoD = fat ? 0.36 : 0.26;
  const root = new THREE.Group();
  const body = new THREE.Group();     // everything, scaled
  body.scale.setScalar(s);
  root.add(body);
  const hips = new THREE.Group();
  hips.position.y = legLen;
  body.add(hips);

  const pants = L.legs?.color ?? 0x2a2a30;
  const pantsTex = L.legs?.kind === 'tracksuit' ? 'stripes' : null;
  const shoeC = L.shoes === 'slippers' ? (L.shoeColor ?? 0x7a3a4a) : L.shoes === 'rubber' ? 0x1a2a1a : (L.shoeColor ?? 0x2a1a10);

  // legs
  const legs = [];
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (torsoW * 0.24), 0, 0);
    hips.add(pivot);
    const leg = box(0.17, legLen - 0.06, 0.19, pants, pantsTex);
    leg.position.y = -(legLen - 0.06) / 2;
    pivot.add(leg);
    if (L.shoes === 'rubber') {
      const boot = box(0.19, 0.36, 0.21, shoeC);
      boot.position.set(0, -legLen + 0.2, 0.0);
      pivot.add(boot);
    }
    const foot = box(0.17, 0.08, L.shoes === 'slippers' ? 0.26 : 0.28, shoeC);
    foot.position.set(0, -legLen + 0.04, 0.05);
    pivot.add(foot);
    if (L.reflective) { const b = box(0.185, 0.05, 0.205, L.reflective); b.position.y = -legLen * 0.7; pivot.add(b); }
    legs.push(pivot);
  }

  // skirt / robe (covers legs)
  if (L.legs?.kind === 'skirt' || L.legs?.kind === 'robe') {
    const long = L.legs.kind === 'robe';
    const sk = cyl(torsoW * 0.5, torsoW * (long ? 0.72 : 0.68), long ? legLen - 0.06 : legLen * 0.62, L.legs.color, 8);
    sk.position.y = long ? -(legLen - 0.06) / 2 + 0.04 : -legLen * 0.31 + 0.03;
    hips.add(sk);
  }

  // torso
  const torso = new THREE.Group();
  hips.add(torso);
  const topC = L.top?.color ?? 0x5a6a7a;
  const topTex = L.top?.kind === 'tracksuit' ? 'stripes' : null;
  const chest = box(torsoW, torsoH, torsoD, topC, topTex);
  chest.position.y = torsoH / 2;
  torso.add(chest);
  if (fat || L.belly) {
    const belly = sph(0.2, topC, 1.15, 1, 0.85);
    belly.position.set(0, 0.2, torsoD * 0.42);
    torso.add(belly);
  }
  if (L.top?.kind === 'jacket' || L.top?.kind === 'coat' || L.top?.kind === 'suit') {
    // open jacket over a shirt
    const shirt = box(torsoW * 0.36, torsoH * 0.82, 0.02, L.top.color2 ?? 0xd8d0c0);
    shirt.position.set(0, torsoH * 0.55, torsoD / 2 + 0.005);
    torso.add(shirt);
    if (L.top.kind === 'suit') {
      const tie = box(0.06, torsoH * 0.6, 0.015, L.top.tie ?? 0x8a1a1a);
      tie.position.set(0, torsoH * 0.6, torsoD / 2 + 0.02);
      torso.add(tie);
    }
  }
  if (L.top?.kind === 'coat') {
    const tail = box(torsoW * 1.04, 0.42, torsoD * 1.05, topC);
    tail.position.y = -0.16;
    torso.add(tail);
  }
  if (L.apron) {
    const ap = box(torsoW * 0.8, torsoH * 0.6 + legLen * 0.5, 0.02, L.apron);
    ap.position.set(0, torsoH * 0.3 - legLen * 0.25, torsoD / 2 + (fat ? 0.14 : 0.02));
    torso.add(ap);
  }
  if (L.top?.kind === 'overalls') {
    const bib = box(torsoW * 0.7, torsoH * 0.55, 0.02, L.top.color2 ?? 0x2a4a8a);
    bib.position.set(0, torsoH * 0.3, torsoD / 2 + 0.01);
    torso.add(bib);
  }
  if (L.vest) {
    const v = box(torsoW + 0.02, torsoH * 0.85, torsoD + 0.02, L.vest, L.vestStripes ? 'stripes' : null);
    v.position.y = torsoH * 0.5;
    torso.add(v);
    if (L.vestTrim) {
      // embroidered edges of a sheepskin vest (pieptar)
      for (const sx of [-1, 1]) { const t = box(0.05, torsoH * 0.8, 0.012, L.vestTrim); t.position.set(sx * torsoW * 0.2, torsoH * 0.5, torsoD / 2 + 0.016); torso.add(t); }
    }
  }
  if (L.bowtie) {
    for (const sx of [-1, 1]) { const b = box(0.07, 0.06, 0.03, L.bowtie); b.position.set(sx * 0.04, torsoH - 0.05, torsoD / 2 + 0.025); b.rotation.z = sx * 0.3; torso.add(b); }
    const k = box(0.03, 0.035, 0.035, L.bowtie); k.position.set(0, torsoH - 0.05, torsoD / 2 + 0.03); torso.add(k);
  }
  if (L.stole) {
    // the priest's epitrahil: a broad band of gold brocade from the neck down, over the robe
    // to below the knees (the lower half lies on the skirt, which widens downwards)
    const zf = torsoD / 2 + (fat || L.belly ? 0.17 : 0.022);
    const up = torsoH * 0.92;
    const sb = box(0.13, up, 0.016, L.stole);
    sb.position.set(0, up / 2, zf);
    torso.add(sb);
    const trim = (parent, y, z, rx = 0) => { const c = box(0.1, 0.018, 0.02, L.stoleTrim ?? 0x8a1a1a); c.position.set(0, y, z); c.rotation.x = rx; parent.add(c); };
    trim(torso, up * 0.45, zf + 0.004);
    if (L.legs?.kind === 'robe') {
      const h = legLen * 0.72, r0 = torsoW * 0.5, r1 = torsoW * 0.72, H = legLen - 0.06;
      const ang = Math.atan((r1 - r0) / H), rm = r0 + (r1 - r0) * (h / 2 + 0.04) / H;
      const lb = box(0.13, h, 0.016, L.stole);
      lb.position.set(0, -h / 2 + 0.04, rm + 0.012);
      lb.rotation.x = -ang;
      hips.add(lb);
      for (const f of [0.35, 0.8]) trim(hips, 0.04 - h * f, r0 + (r1 - r0) * (h * f) / H + 0.016, -ang);
    }
  }
  if (L.cross) {
    // a pectoral cross on its chain
    const zc = torsoD / 2 + (fat || L.belly ? 0.19 : 0.04);
    const v = box(0.028, 0.15, 0.02, L.cross); v.position.set(0, torsoH * 0.62, zc); torso.add(v);
    const hb = box(0.095, 0.026, 0.02, L.cross); hb.position.set(0, torsoH * 0.66, zc); torso.add(hb);
  }
  if (L.belt) {
    // woven belt (brâu)
    const b = box(torsoW + 0.03, 0.09, torsoD + 0.03, L.belt);
    b.position.y = 0.05;
    torso.add(b);
    const s2 = box(torsoW + 0.035, 0.02, torsoD + 0.035, L.belt2 ?? 0xf0d040);
    s2.position.y = 0.05;
    torso.add(s2);
  }
  // the reflective bands of a uniform (the Salvarea's crews, orange by day and pink by night)
  if (L.reflective) for (const y of [0.66, 0.84]) { const b = box(torsoW + 0.025, 0.05, torsoD + 0.025, L.reflective); b.position.y = torsoH * y; torso.add(b); }
  const zFront = torsoD / 2 + (fat || L.belly ? 0.16 : 0.012);
  if (L.chains) {
    // gold chains on the chest, one under the other, the lowest with a medallion
    const gold = new THREE.MeshLambertMaterial({ color: 0xe8c040, emissive: 0x3a2800 });
    for (let i = 0; i < L.chains; i++) {
      const r = 0.1 + i * 0.045;
      const ch = new THREE.Mesh(new THREE.TorusGeometry(r, 0.011 + (i === L.chains - 1 ? 0.004 : 0), 4, 12, Math.PI), gold);
      ch.rotation.z = Math.PI;
      ch.position.set(0, torsoH - 0.02, zFront + 0.004 + i * 0.006);
      ch.scale.set(1, 1.15, 1);
      torso.add(ch);
      if (i === L.chains - 1) { const med = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.012, 10), gold); med.rotation.x = Math.PI / 2; med.position.set(0, torsoH - 0.02 - r * 1.15 - 0.03, zFront + 0.012 + i * 0.006); torso.add(med); }
    }
  }
  if (L.rosette) {
    // the rosette of the party, on the lapel, with its two ribbon tails
    const ro = cyl(0.045, 0.045, 0.02, L.rosette, 10); ro.rotation.x = Math.PI / 2; ro.position.set(-torsoW * 0.26, torsoH * 0.78, zFront + 0.012); torso.add(ro);
    const c = cyl(0.02, 0.02, 0.024, 0xf2ead0, 8); c.rotation.x = Math.PI / 2; c.position.set(-torsoW * 0.26, torsoH * 0.78, zFront + 0.015); torso.add(c);
    for (const s of [-1, 1]) { const tl = box(0.022, 0.08, 0.006, L.rosette); tl.position.set(-torsoW * 0.26 + s * 0.018, torsoH * 0.78 - 0.06, zFront + 0.008); tl.rotation.z = s * 0.25; torso.add(tl); }
  }

  // arms
  const arms = [];
  const sleeve = L.top?.sleeves ?? topC;
  for (const side of [-1, 1]) {
    const pivot = new THREE.Group();
    pivot.position.set(side * (torsoW / 2 + 0.07), torsoH - 0.06, 0);
    torso.add(pivot);
    const upper = box(0.13, 0.36, 0.14, sleeve, topTex);
    upper.position.y = -0.18;
    pivot.add(upper);
    const elbow = new THREE.Group();
    elbow.position.y = -0.35;
    pivot.add(elbow);
    const lower = box(0.12, 0.3, 0.13, sleeve, topTex);
    lower.position.y = -0.15;
    elbow.add(lower);
    const hand = box(0.11, 0.11, 0.11, L.skin);
    hand.position.y = -0.34;
    elbow.add(hand);
    if (L.reflective) {
      const b1 = box(0.145, 0.045, 0.155, L.reflective); b1.position.y = -0.24; pivot.add(b1);
      const b2 = box(0.135, 0.045, 0.145, L.reflective); b2.position.y = -0.13; elbow.add(b2);
    }
    // watches: several on each wrist, gold, one above the other (one for every time zone he has opinions about)
    const nw = L.watches ? (side < 0 ? L.watches[0] : L.watches[1]) : 0;
    for (let k = 0; k < nw; k++) {
      const band = box(0.135, 0.032, 0.145, k % 2 ? 0xd8b040 : 0xe8c84a);
      band.position.y = -0.255 + k * 0.042;
      elbow.add(band);
      const dial = box(0.02, 0.05, 0.05, k % 3 === 1 ? 0x101418 : 0xf4f0e2);
      dial.position.set(side * 0.071, -0.255 + k * 0.042, 0);
      elbow.add(dial);
    }
    arms.push({ pivot, elbow, hand });
  }

  // head
  const neck = new THREE.Group();
  neck.position.y = torsoH;
  torso.add(neck);
  const headG = new THREE.Group();
  headG.position.y = 0.05;
  neck.add(headG);
  const headW = 0.27, headH = 0.31, headD = 0.28;
  const head = box(headW, headH, headD, L.balaclava ? 0x1a1a1e : L.skin);
  head.position.y = headH / 2;
  headG.add(head);
  const face = new THREE.Mesh(new THREE.PlaneGeometry(headW, headH), new THREE.MeshLambertMaterial({ map: faceTexture(L) }));
  face.position.set(0, headH / 2, headD / 2 + 0.002);
  headG.add(face);
  // nose: big, chunky, honest
  const noseSize = L.nose === 'big' ? 1.35 : L.nose === 'small' ? 0.8 : 1;
  const nose = box(0.06 * noseSize, 0.09 * noseSize, 0.08 * noseSize, L.nose === 'red' ? 0xc86a5a : new THREE.Color(L.skin).multiplyScalar(0.92).getHex());
  nose.position.set(0, headH * 0.42, headD / 2 + 0.035 * noseSize);
  headG.add(nose);
  // ears
  if (!L.hat || !['scarf', 'balaclava', 'wool', 'caciula'].includes(L.hat)) {
    for (const sx of [-1, 1]) { const ear = box(0.03, 0.08, 0.06, L.skin); ear.position.set(sx * (headW / 2 + 0.012), headH * 0.5, 0); headG.add(ear); }
  }
  // moustache
  if (L.moustache) {
    const big = L.moustache === 'big' || L.moustache === 'walrus';
    const m = box(big ? 0.2 : 0.14, L.moustache === 'walrus' ? 0.08 : 0.045, 0.05, L.moustacheColor ?? L.hair ?? 0x3a2a1a);
    m.position.set(0, headH * 0.26, headD / 2 + 0.03);
    headG.add(m);
    if (L.moustache === 'walrus') for (const sx of [-1, 1]) { const tip = box(0.04, 0.08, 0.04, L.moustacheColor ?? L.hair); tip.position.set(sx * 0.1, headH * 0.19, headD / 2 + 0.025); headG.add(tip); }
  }
  if (L.beard) {
    const long = L.beard === 'long' || L.beard === 'flowing';
    const bc = L.beardColor ?? L.hair ?? 0x8a8a8a;
    const b = box(headW * 0.9, long ? 0.34 : 0.1, 0.1, bc);
    b.position.set(0, long ? -0.06 : headH * 0.1, headD / 2 - 0.02);
    headG.add(b);
    if (L.beard === 'flowing') {
      // down to the belt: the beard of a Ceaunar, which has never met a razor
      const b2 = box(headW * 0.7, 0.3, 0.08, bc); b2.position.set(0, -0.36, headD / 2 + 0.02); b2.rotation.x = -0.1; headG.add(b2);
      const b3 = box(headW * 0.38, 0.16, 0.06, bc); b3.position.set(0, -0.57, headD / 2 + 0.045); b3.rotation.x = -0.16; headG.add(b3);
    }
  }
  // hair
  const hairC = L.hair ?? 0x3a2a1a;
  const hs = L.hairStyle ?? 'short';
  if (hs !== 'bald' && !L.balaclava) {
    if (hs === 'short' || hs === 'wild' || hs === 'perm' || hs === 'bun' || hs === 'long') {
      const top = box(headW + 0.03, 0.07, headD + 0.03, hairC);
      top.position.y = headH + 0.02;
      headG.add(top);
      const back = box(headW + 0.03, headH * (hs === 'long' ? 1.0 : 0.6), 0.05, hairC);
      back.position.set(0, headH * (hs === 'long' ? 0.42 : 0.65), -headD / 2 - 0.012);
      headG.add(back);
      for (const sx of [-1, 1]) { const side = box(0.04, headH * 0.4, headD * 0.8, hairC); side.position.set(sx * (headW / 2 + 0.01), headH * 0.72, -0.02); headG.add(side); }
    }
    if (hs === 'perm' || hs === 'wild') {
      for (let i = 0; i < 6; i++) { const puff = sph(0.08, hairC); puff.position.set((rng.next() - 0.5) * 0.28, headH + 0.06 + rng.next() * 0.05, (rng.next() - 0.5) * 0.26); headG.add(puff); }
    }
    if (hs === 'bun') { const bun = sph(0.08, hairC); bun.position.set(0, headH * 0.9, -headD / 2 - 0.06); headG.add(bun); }
  } else if (hs === 'bald' && !L.hat) {
    for (const sx of [-1, 1]) { const tuft = box(0.04, 0.08, 0.16, hairC); tuft.position.set(sx * (headW / 2 + 0.01), headH * 0.62, -0.03); headG.add(tuft); }
  }
  // hats
  const hc = L.hatColor ?? 0x3a3a40;
  let maskObj = null;
  switch (L.hat) {
    case 'cap': {
      const c = cyl(0.16, 0.16, 0.08, hc, 8); c.scale.z = 1.12; c.position.y = headH + 0.03; headG.add(c);
      const brim = box(0.2, 0.025, 0.12, hc); brim.position.set(0, headH + 0.0, headD / 2 + 0.04); headG.add(brim);
      break;
    }
    case 'capBack': {
      const c = cyl(0.16, 0.16, 0.1, hc, 8); c.position.y = headH + 0.04; headG.add(c);
      const brim = box(0.18, 0.025, 0.12, hc); brim.position.set(0, headH + 0.0, -headD / 2 - 0.05); headG.add(brim);
      break;
    }
    case 'wool': { const c = cyl(0.15, 0.16, 0.16, hc, 8); c.position.y = headH + 0.03; headG.add(c); const p = sph(0.05, hc); p.position.y = headH + 0.13; headG.add(p); break; }
    case 'caciula': { const c = cyl(0.17, 0.16, 0.26, 0x4a3a2a, 8, 'fur'); c.position.y = headH + 0.1; headG.add(c); break; }
    case 'kamilavka': { const c = cyl(0.16, 0.15, 0.24, 0x101014, 8); c.position.y = headH + 0.1; headG.add(c); const v = box(0.34, 0.3, 0.02, 0x101014); v.position.set(0, headH * 0.75, -headD / 2 - 0.03); headG.add(v); break; }
    case 'beret': { const c = cyl(0.17, 0.15, 0.06, hc, 8); c.position.set(0.03, headH + 0.03, 0); c.rotation.z = 0.15; headG.add(c); break; }
    case 'scarf': {
      const sc = L.scarfColor ?? 0x2a2a5a;
      const top = box(headW + 0.06, 0.1, headD + 0.06, sc, 'floral'); top.position.y = headH + 0.02; headG.add(top);
      for (const sx of [-1, 1]) { const side = box(0.05, headH + 0.04, headD + 0.04, sc, 'floral'); side.position.set(sx * (headW / 2 + 0.02), headH / 2 + 0.02, -0.01); headG.add(side); }
      const back = box(headW + 0.06, headH + 0.1, 0.05, sc, 'floral'); back.position.set(0, headH / 2, -headD / 2 - 0.02); headG.add(back);
      const knot = sph(0.045, sc); knot.position.set(0, 0.0, headD / 2 - 0.02); headG.add(knot);
      const tail = box(0.16, 0.18, 0.03, sc, 'floral'); tail.position.set(0, -0.02, -headD / 2 - 0.06); tail.rotation.x = 0.3; headG.add(tail);
      break;
    }
    case 'helmet': { const c = sph(0.17, hc, 1.05, 0.7, 1.1); c.position.y = headH + 0.0; headG.add(c); break; }
    case 'nurse': {
      // the starched white cap of a hospital nurse, with its little red cross
      const c = box(0.22, 0.09, 0.15, 0xf6f6f2); c.position.set(0, headH + 0.03, 0.02); c.rotation.x = -0.2; headG.add(c);
      const v = box(0.03, 0.06, 0.012, 0xc41e1e); v.position.set(0, headH + 0.075, 0.1); headG.add(v);
      const hb = box(0.06, 0.02, 0.012, 0xc41e1e); hb.position.set(0, headH + 0.075, 0.1); headG.add(hb);
      break;
    }
    case 'boater': {
      // straw boater of a barbershop singer, with the bank's blue band
      const brim = cyl(0.25, 0.25, 0.02, hc, 12); brim.position.y = headH + 0.01; headG.add(brim);
      const crown = cyl(0.15, 0.15, 0.09, hc, 12); crown.position.y = headH + 0.06; headG.add(crown);
      const band = cyl(0.152, 0.152, 0.035, L.hatBand ?? 0x1a3a6a, 12); band.position.y = headH + 0.035; headG.add(band);
      break;
    }
    case 'police': {
      // the peaked cap of the law, with a badge
      const c = cyl(0.17, 0.15, 0.1, hc, 10); c.position.y = headH + 0.05; headG.add(c);
      const top = cyl(0.19, 0.19, 0.03, hc, 10); top.position.y = headH + 0.11; headG.add(top);
      const peak = box(0.26, 0.02, 0.12, 0x101010); peak.position.set(0, headH + 0.01, headD / 2 + 0.03); peak.rotation.x = 0.25; headG.add(peak);
      const badge = box(0.06, 0.06, 0.01, 0xd8b040); badge.position.set(0, headH + 0.07, headD / 2 + 0.03); headG.add(badge);
      break;
    }
    case 'pointy': {
      // the tall pointed black hat of the Clanul Ceaunarilor, a little bent at the tip
      const brim = cyl(0.3, 0.3, 0.025, hc, 14); brim.position.y = headH + 0.005; headG.add(brim);
      const cone = cyl(0.035, 0.17, 0.46, hc, 10); cone.position.set(0, headH + 0.24, -0.015); cone.rotation.x = -0.07; headG.add(cone);
      const band = cyl(0.173, 0.173, 0.04, L.hatBand ?? 0x2a2620, 10); band.position.y = headH + 0.04; headG.add(band);
      const tip = cyl(0.008, 0.036, 0.15, hc, 8); tip.position.set(0, headH + 0.5, -0.08); tip.rotation.x = -0.75; headG.add(tip);
      break;
    }
    case 'felt': {
      // black felt hat with a red woven band and a feather (pălărie cu pană)
      const brim = cyl(0.27, 0.27, 0.025, hc, 12); brim.position.y = headH + 0.005; headG.add(brim);
      const crown = cyl(0.15, 0.165, 0.15, hc, 10); crown.position.y = headH + 0.09; headG.add(crown);
      const band = cyl(0.168, 0.168, 0.04, L.hatBand ?? 0xb0201a, 10); band.position.y = headH + 0.045; headG.add(band);
      const feather = box(0.025, 0.2, 0.05, 0xf0e8d0); feather.position.set(0.15, headH + 0.14, -0.04); feather.rotation.z = -0.35; headG.add(feather);
      const tip = box(0.02, 0.06, 0.04, 0x2a6a3a); tip.position.set(0.19, headH + 0.24, -0.04); tip.rotation.z = -0.35; headG.add(tip);
      break;
    }
    case 'paper': {
      // the builder's hat, folded from yesterday's newspaper (the sports page)
      const pc = hc === 0x3a3a40 ? 0xe8e4d6 : hc;
      // two panels leaning together (the boat a child would fold), on a folded band
      for (const sz of [-1, 1]) { const pnl = box(0.36, 0.19, 0.014, pc, 'newspaper'); pnl.position.set(0, headH + 0.085, sz * 0.055); pnl.rotation.x = -sz * 0.52; headG.add(pnl); }
      const band = box(0.36, 0.045, 0.3, pc, 'newspaper'); band.position.y = headH + 0.0; headG.add(band);
      break;
    }
    case 'weldMask': {
      // a welding helmet on a headband, hinged at the temples: down to weld, up to shout
      const band = box(headW + 0.025, 0.045, headD + 0.025, 0x2a2a2a); band.position.y = headH * 0.8; headG.add(band);
      const hinge = new THREE.Group(); hinge.position.set(0, headH * 0.8, 0); headG.add(hinge);
      const shell = box(0.31, 0.37, 0.05, hc === 0x3a3a40 ? 0x26282a : hc); shell.position.set(0, -headH * 0.32, headD / 2 + 0.055); hinge.add(shell);
      const chin = box(0.27, 0.05, 0.12, 0x26282a); chin.position.set(0, -headH * 0.32 - 0.17, headD / 2 + 0.01); hinge.add(chin);
      const glass = box(0.13, 0.055, 0.012, 0x1c3a2a); glass.position.set(0, -headH * 0.2, headD / 2 + 0.084); hinge.add(glass);
      for (const sx of [-1, 1]) { const arm = box(0.018, 0.05, 0.2, 0x26282a); arm.position.set(sx * 0.152, -0.02, 0.05); hinge.add(arm); }
      maskObj = hinge;
      break;
    }
    case 'mushroomCap': {
      // a beret as wide as a porcini cap, in porcini brown, with the pale underside showing
      const cap = sph(0.205, hc, 1.25, 0.52, 1.25); cap.position.set(0, headH + 0.035, -0.012); headG.add(cap);
      const gills = cyl(0.25, 0.25, 0.02, L.hatBand ?? 0xe8dcbc, 12); gills.position.set(0, headH + 0.0, -0.012); headG.add(gills);
      break;
    }
    case 'surgical': {
      // the cloth cap of the operating theatre, gathered at the back (the doctors in pink: in pink)
      const c = sph(0.165, hc, 1.0, 0.55, 1.08); c.position.set(0, headH - 0.005, -0.01); headG.add(c);
      const knot = box(0.07, 0.05, 0.04, hc); knot.position.set(0, headH * 0.75, -headD / 2 - 0.03); headG.add(knot);
      break;
    }
    case 'bandana': {
      // the green headband of the Bean Zacuscari, tied at the back, a bean sewn on the front
      const band = box(headW + 0.03, 0.075, headD + 0.03, hc); band.position.y = headH * 0.8; headG.add(band);
      for (const s of [-1, 1]) { const tail = box(0.05, 0.17, 0.02, hc); tail.position.set(s * 0.04, headH * 0.66, -headD / 2 - 0.035); tail.rotation.set(0.35, 0, s * 0.35); headG.add(tail); }
      const bean = sph(0.032, L.hatBand ?? 0xf0e6c8, 1.5, 0.8, 0.5); bean.position.set(0, headH * 0.8 + 0.005, headD / 2 + 0.02); headG.add(bean);
      break;
    }
  }

  // a surgical mask over the nose and the mouth, on its two strings
  if (L.faceMask) {
    // a solid block from the skin out past the tip of the nose: the mask, tented over it
    const dep = 0.075 * noseSize + 0.012;
    const fm = box(headW * 0.88, headH * 0.44, dep, L.faceMask);
    fm.position.set(0, headH * 0.26, headD / 2 + dep / 2 - 0.004);
    headG.add(fm);
    for (const s of [-1, 1]) { const str = box(0.008, 0.008, headD * 0.7, 0xf0f0ea); str.position.set(s * (headW / 2 + 0.006), headH * 0.42, 0.02); headG.add(str); }
  }
  // a riot shield on the other forearm (the gendarmes)
  if (L.shield) {
    const sh = new THREE.Group();
    const pl = box(0.5, 0.82, 0.025, 0x8a96a2); sh.add(pl);
    const rim = box(0.52, 0.04, 0.035, 0x2a2e34); rim.position.y = 0.41; sh.add(rim);
    const rim2 = rim.clone(); rim2.position.y = -0.41; sh.add(rim2);
    const st = box(0.42, 0.1, 0.03, 0xf0f0ea); st.position.set(0, 0.22, 0.02); sh.add(st);
    sh.position.set(-0.1, -0.2, 0.12);
    arms[0].elbow.add(sh);
  }

  // props held in the right hand. L.prop may be a list: the first is held by
  // default, the others come out for the poses that need them (or when a slot asks).
  let propObj = null;
  const props = {};
  const propDefault = [].concat(L.prop || [])[0] || null;
  for (const name of [].concat(L.prop || [])) {
    const hand = arms[1].hand;
    let pm = null;
    switch (name) {
      case 'phone': pm = box(0.05, 0.13, 0.03, 0x2a2a30); pm.position.set(0, -0.05, 0.05); break;
      case 'bottle': pm = cyl(0.03, 0.035, 0.24, 0x3a6a3a, 6); pm.position.set(0, -0.08, 0.04); break;
      case 'hoe': { pm = new THREE.Group(); const st = box(0.03, 1.4, 0.03, 0x8a6a40); st.position.y = 0.2; pm.add(st); const bl = box(0.18, 0.12, 0.02, 0x6a6a6a); bl.position.set(0, -0.48, 0.05); pm.add(bl); pm.position.set(0, -0.05, 0.02); break; }
      case 'cane': { pm = box(0.03, 0.8, 0.03, 0x5a3a20); pm.position.set(0, -0.42, 0.05); break; }
      case 'wrench': { pm = box(0.04, 0.24, 0.02, 0x8a8a8a); pm.position.set(0, -0.12, 0.03); break; }
      case 'spoon': { pm = new THREE.Group(); const st = box(0.03, 0.7, 0.02, 0xb0884a); pm.add(st); const b = sph(0.06, 0xb0884a, 1, 1.3, 0.4); b.position.y = -0.38; pm.add(b); pm.position.set(0, -0.15, 0.04); break; }
      case 'book': { pm = box(0.16, 0.22, 0.04, 0x6a2a1a); pm.position.set(0, -0.08, 0.06); break; }
      case 'onion': { pm = sph(0.06, 0xc8964a); pm.position.set(0, -0.08, 0.06); break; }
      case 'club': { pm = cyl(0.03, 0.05, 0.6, 0x6a4a2a, 6); pm.position.set(0, -0.3, 0.04); break; }
      case 'knife': { pm = box(0.02, 0.22, 0.03, 0xd0d0d0); pm.position.set(0, -0.12, 0.04); break; }
      case 'candle': { pm = cyl(0.015, 0.015, 0.25, 0xe8d8a0, 5); pm.position.set(0, -0.06, 0.04); break; }
      case 'canister': {
        // ten litres in a red tin canister, carried by its handle (Saturday, at Petrișor's)
        pm = new THREE.Group();
        const b = box(0.12, 0.3, 0.24, 0xb81e14); b.position.set(0, -0.2, 0); pm.add(b);
        const hd = box(0.03, 0.035, 0.13, 0x9a180f); hd.position.set(0, -0.035, 0); pm.add(hd);
        const cp = cyl(0.018, 0.018, 0.04, 0x8a8a88, 6); cp.position.set(0, -0.04, 0.1); pm.add(cp);
        pm.position.set(0, -0.04, 0.02);
        break;
      }
      case 'fuelNozzle': {
        // the nozzle of the petrol pump of 1983, on the end of its hose
        pm = new THREE.Group();
        const gr = box(0.04, 0.11, 0.05, 0x1a1a1a); pm.add(gr);
        const bd = box(0.05, 0.05, 0.15, 0x2a2a2c); bd.position.set(0, -0.06, 0.07); pm.add(bd);
        const sp = cyl(0.012, 0.012, 0.16, 0x9a9a98, 6); sp.rotation.x = Math.PI / 2 + 0.45; sp.position.set(0, -0.1, 0.19); pm.add(sp);
        const hs = cyl(0.016, 0.016, 0.3, 0x141414, 5); hs.position.set(0, 0.12, -0.04); hs.rotation.x = -0.4; pm.add(hs);
        pm.position.set(0, -0.06, 0.03);
        break;
      }
      case 'clipboard': { pm = box(0.2, 0.26, 0.02, 0x8a6a3a); pm.position.set(0, -0.06, 0.06); break; }
      case 'jar': { pm = cyl(0.07, 0.065, 0.16, 0xa8401c, 8); pm.position.set(0, -0.1, 0.06); break; }
      case 'cigarette': { pm = box(0.01, 0.01, 0.07, 0xf4f4f0); pm.position.set(0, -0.06, 0.06); break; }
      case 'mic': {
        // out of the top of the fist, towards the mouth when the arm is raised
        pm = new THREE.Group();
        const h = cyl(0.022, 0.015, 0.17, 0x1a1a1a, 6); pm.add(h);
        const g = sph(0.036, 0x9a9a9a); g.position.y = 0.11; pm.add(g);
        const ring = cyl(0.03, 0.03, 0.012, 0xc8c8c0, 8); ring.position.y = 0.075; pm.add(ring);
        pm.position.set(-0.01, -0.02, 0); pm.rotation.z = Math.PI / 2 + 0.35;
        break;
      }
      case 'trowel': {
        // the mason's trowel: a wooden handle in the fist, the blade pointing forward
        pm = new THREE.Group();
        const hd = cyl(0.017, 0.017, 0.11, 0x8a5a2a, 6); hd.rotation.x = Math.PI / 2; pm.add(hd);
        const sh = box(0.012, 0.04, 0.012, 0x5a5a5a); sh.position.set(0, -0.025, 0.06); pm.add(sh);
        const bl = box(0.1, 0.006, 0.17, 0xb0b0aa); bl.position.set(0, -0.045, 0.15); pm.add(bl);
        pm.position.set(0, -0.06, 0.02);
        break;
      }
      case 'shovel': {
        pm = new THREE.Group();
        const st = box(0.035, 1.3, 0.035, 0x9a7a4a); st.position.y = 0.05; pm.add(st);
        const bl = box(0.25, 0.32, 0.02, 0x5c5c5a); bl.position.set(0, -0.72, 0.04); bl.rotation.x = 0.28; pm.add(bl);
        pm.position.set(0, -0.05, 0.02);
        break;
      }
      case 'bat': {
        // a bat of turned wood, held ten centimetres from the knob, carried forward and down along the forearm
        pm = new THREE.Group();
        const a = 2.6, dy = Math.cos(a), dz = Math.sin(a), Lb = 0.84;
        const body = cyl(0.042, 0.017, Lb, L.batColor ?? 0xc8a066, 8); body.rotation.x = a; body.position.set(0, dy * (Lb / 2 - 0.1), dz * (Lb / 2 - 0.1)); pm.add(body);
        const grip = cyl(0.021, 0.02, 0.22, L.gripColor ?? 0x2a2a2a, 8); grip.rotation.x = a; grip.position.set(0, dy * 0.01, dz * 0.01); pm.add(grip);
        const knob = cyl(0.028, 0.028, 0.03, 0x3a2a1a, 8); knob.rotation.x = a; knob.position.set(0, -dy * 0.105, -dz * 0.105); pm.add(knob);
        pm.position.set(0, -0.03, 0);
        break;
      }
      case 'placard': {
        // a placard on a lath, painted by hand the night before
        pm = new THREE.Group();
        const st = box(0.04, 1.55, 0.03, 0x9a7a4a); st.position.y = 0.3; pm.add(st);
        const face = new THREE.MeshLambertMaterial({ map: placardTexture(L.placard || 'JOS ROȘIILE!', L.placardColor) });
        const edge = mat(0xb8a078);
        const board = new THREE.Mesh(new THREE.BoxGeometry(0.74, 0.52, 0.02), [edge, edge, edge, edge, face, face]);
        board.position.set(0, 1.05, 0.03); board.castShadow = true; pm.add(board);
        pm.userData.upright = true;
        break;
      }
      case 'banner': {
        // the faction's flag on a long pole, its cloth hinged at the pole so it can wave
        pm = new THREE.Group();
        const pole = cyl(0.022, 0.026, 2.4, 0x6a4a2a, 6); pole.position.y = 0.6; pm.add(pole);
        const knob = sph(0.04, 0xd8b040); knob.position.y = 1.82; pm.add(knob);
        const cloth = new THREE.Group(); cloth.position.set(0, 1.42, 0); pm.add(cloth);
        const flag = new THREE.Mesh(new THREE.PlaneGeometry(0.92, 0.64), new THREE.MeshLambertMaterial({ map: bannerTexture(L.banner || 'fasole'), side: THREE.DoubleSide }));
        flag.position.set(0.48, 0, 0); cloth.add(flag);
        pm.userData.upright = true; pm.userData.cloth = cloth;
        break;
      }
      case 'megaphone': {
        pm = new THREE.Group();
        const horn = cyl(0.115, 0.04, 0.3, 0xf2f0ea, 10); horn.rotation.x = -Math.PI / 2; horn.position.set(0, 0.02, -0.17); pm.add(horn);
        const rim = cyl(0.12, 0.12, 0.025, 0xc8302a, 10); rim.rotation.x = -Math.PI / 2; rim.position.set(0, 0.02, -0.32); pm.add(rim);
        const grip = box(0.035, 0.11, 0.045, 0x2a2a2a); grip.position.set(0, -0.03, -0.05); pm.add(grip);
        pm.position.set(0, -0.06, 0.0);
        break;
      }
      case 'torch': {
        // the electrode holder of the welding machine, its cable lost behind him
        pm = new THREE.Group();
        const hd = cyl(0.026, 0.022, 0.17, 0x1a1a1a, 6); hd.rotation.x = 1.25; hd.position.set(0, -0.02, 0.05); pm.add(hd);
        const jaw = box(0.03, 0.03, 0.05, 0x8a7a4a); jaw.position.set(0, -0.05, 0.14); pm.add(jaw);
        const rod = cyl(0.004, 0.004, 0.24, 0x9a9a9a, 4); rod.rotation.x = 2.2; rod.position.set(0, -0.12, 0.2); pm.add(rod);
        pm.userData.tip = new THREE.Vector3(0, -0.2, 0.27);
        break;
      }
      case 'slipper': {
        // the papuc: the oldest instrument of justice in the Romanian household
        pm = new THREE.Group();
        const sole = box(0.1, 0.025, 0.27, 0x3a2a24); sole.position.set(0, -0.02, 0.12); pm.add(sole);
        const top = box(0.09, 0.05, 0.12, 0x8a2a3a); top.position.set(0, 0.015, 0.18); pm.add(top);
        pm.position.set(0, -0.05, 0.02);
        break;
      }
      case 'bread': {
        pm = new THREE.Group();
        const b = sph(0.07, 0xc8964a, 1.6, 0.8, 1); pm.add(b);
        const s = box(0.03, 0.05, 0.1, 0xb05a5a); s.position.set(0.05, 0.02, 0.02); pm.add(s);
        pm.position.set(0, -0.08, 0.06);
        break;
      }
      case 'newspaper': { pm = box(0.3, 0.02, 0.22, 0xe8e4d6); pm.position.set(0, -0.06, 0.12); break; }
      case 'censer': {
        // the cădelniță: a little gold bowl and its lid on three chains, smoking
        pm = new THREE.Group();
        for (let k = 0; k < 3; k++) { const a = (k / 3) * Math.PI * 2; const ch = box(0.006, 0.42, 0.006, 0xc8a038); ch.position.set(Math.cos(a) * 0.035, -0.22, Math.sin(a) * 0.035); pm.add(ch); }
        const bowl = sph(0.055, 0xd0a838, 1, 0.8, 1); bowl.position.y = -0.47; pm.add(bowl);
        const lid = cyl(0.012, 0.05, 0.06, 0xd0a838, 6); lid.position.y = -0.41; pm.add(lid);
        const top = box(0.03, 0.03, 0.03, 0xd0a838); top.position.y = -0.03; pm.add(top);
        pm.position.set(0, -0.04, 0.03);
        break;
      }
      case 'baton': {
        // the gendarme's rubber truncheon, black, with its side handle
        pm = new THREE.Group();
        const b = cyl(0.022, 0.025, 0.6, 0x141414, 6); b.position.y = -0.24; pm.add(b);
        const h2 = cyl(0.016, 0.016, 0.12, 0x141414, 5); h2.rotation.x = Math.PI / 2; h2.position.set(0, 0.0, 0.06); pm.add(h2);
        pm.position.set(0, -0.04, 0.02);
        break;
      }
      case 'nozzle': {
        // the brass branch-pipe at the end of the fire hose
        pm = new THREE.Group();
        const h2 = cyl(0.045, 0.045, 0.16, 0x7a1a14, 8); h2.position.y = 0.04; pm.add(h2);
        const n = cyl(0.018, 0.04, 0.24, 0xc8a040, 8); n.position.y = -0.16; pm.add(n);
        pm.position.set(0, -0.06, 0.03);
        pm.userData.tip = new THREE.Vector3(0, -0.34, 0.03);
        break;
      }
      case 'longKnife': {
        // Gheri's long shawarma knife: a black handle and a thin blade of forty centimetres
        pm = new THREE.Group();
        const hd = box(0.03, 0.12, 0.028, 0x1e1e1e); hd.position.y = -0.04; pm.add(hd);
        const bl = box(0.032, 0.38, 0.005, 0xd8dadc); bl.position.y = -0.29; pm.add(bl);
        pm.position.set(0, -0.04, 0.03);
        break;
      }
    }
    if (pm) {
      pm.name = 'prop:' + name;
      pm.traverse((o) => { if (o.isMesh) o.castShadow = true; });
      hand.add(pm);
      props[name] = pm;
      pm.visible = name === propDefault;
      if (pm.visible) propObj = pm;
    }
  }

  const height = (legLen + torsoH + 0.05 + headH) * s;
  return { root, body, hips, torso, neck, headG, legs, arms, legLen, height, scale: s, prop: propObj, props, propDefault, propShown: propDefault, mask: maskObj };
}

// ---------------------------------------------------------------- painted props
const placardCache = new Map();
// A hand-lettered placard: cardboard or white board, red or black letters, crooked lines.
export function placardTexture(text, color) {
  const key = text + '|' + (color || '');
  let t = placardCache.get(key);
  if (t) return t;
  const c = makeCanvas(256, 180);
  const ctx = c.getContext('2d');
  ctx.fillStyle = color === 'white' ? '#f2efe6' : color === 'yellow' ? '#ecd25a' : '#c9a876';
  ctx.fillRect(0, 0, 256, 180);
  ctx.fillStyle = 'rgba(90,60,30,0.10)';
  for (let i = 0; i < 40; i++) ctx.fillRect((i * 53) % 256, (i * 31) % 180, 18, 2);
  ctx.strokeStyle = 'rgba(60,40,20,0.5)'; ctx.lineWidth = 4; ctx.strokeRect(2, 2, 252, 176);
  const lines = String(text).split('\n');
  const ink = color === 'yellow' ? '#1a1a1a' : lines.length > 2 ? '#1a1a1a' : '#b01e16';
  ctx.fillStyle = ink;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  let size = lines.length === 1 ? 52 : lines.length === 2 ? 44 : 34;
  ctx.font = `900 ${size}px Impact, "Arial Black", Arial, sans-serif`;
  const widest = Math.max(...lines.map((l) => ctx.measureText(l).width));
  if (widest > 230) { size = Math.floor(size * 230 / widest); ctx.font = `900 ${size}px Impact, "Arial Black", Arial, sans-serif`; }
  const lh = size * 1.12, y0 = 90 - ((lines.length - 1) * lh) / 2;
  lines.forEach((l, i) => {
    ctx.save(); ctx.translate(128, y0 + i * lh); ctx.rotate(((i * 37) % 7 - 3) * 0.012); ctx.fillText(l, 0, 0); ctx.restore();
  });
  t = canvasTexture(c, { repeat: false, nearest: false, mip: true });
  placardCache.set(key, t);
  return t;
}

const bannerCache = new Map();
// The flags of the two towers: a white bean on green, a porcini on cream.
export function bannerTexture(kind) {
  let t = bannerCache.get(kind);
  if (t) return t;
  const c = makeCanvas(256, 178);
  const ctx = c.getContext('2d');
  if (kind === 'ciuperci') {
    ctx.fillStyle = '#efe4c8'; ctx.fillRect(0, 0, 256, 178);
    ctx.fillStyle = '#6a3e1e'; ctx.fillRect(0, 0, 256, 16); ctx.fillRect(0, 162, 256, 16);
    // the porcini: a fat pale stem, a brown cap
    ctx.fillStyle = '#e6dcc0'; ctx.strokeStyle = '#5a3a1a'; ctx.lineWidth = 4;
    ctx.beginPath(); ctx.moveTo(108, 128); ctx.quadraticCurveTo(96, 96, 112, 76); ctx.lineTo(146, 76); ctx.quadraticCurveTo(162, 96, 150, 128); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#7a4a22';
    ctx.beginPath(); ctx.ellipse(129, 78, 58, 34, 0, Math.PI, 0); ctx.closePath(); ctx.fill(); ctx.stroke();
    ctx.fillStyle = 'rgba(255,240,210,0.35)'; ctx.beginPath(); ctx.ellipse(112, 62, 16, 8, -0.3, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#4a2a12'; ctx.font = '900 26px Impact, "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('CIUPERCA', 128, 156);
  } else {
    ctx.fillStyle = '#2f6a2a'; ctx.fillRect(0, 0, 256, 178);
    ctx.fillStyle = '#e8dcb0'; ctx.fillRect(0, 0, 256, 14); ctx.fillRect(0, 164, 256, 14);
    // the bean: a kidney, white, with its little eye
    ctx.fillStyle = '#f4ecd8'; ctx.strokeStyle = '#1e3e1a'; ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.moveTo(84, 92); ctx.bezierCurveTo(78, 46, 172, 34, 178, 84); ctx.bezierCurveTo(184, 130, 128, 132, 124, 108); ctx.bezierCurveTo(120, 96, 100, 132, 84, 92); ctx.closePath();
    ctx.fill(); ctx.stroke();
    ctx.fillStyle = '#1e3e1a'; ctx.beginPath(); ctx.ellipse(124, 104, 6, 3, 0.4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#f4ecd8'; ctx.font = '900 26px Impact, "Arial Black", Arial, sans-serif'; ctx.textAlign = 'center';
    ctx.fillText('FASOLEA', 128, 156);
  }
  t = canvasTexture(c, { repeat: false, nearest: false, mip: true });
  bannerCache.set(kind, t);
  return t;
}

// smooth keyframes for the working poses: K = [[t, [values…]], …] from t = 0 to t = 1
function keyed(c, K) {
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, a] = K[i], [t1, b] = K[i + 1];
    if (c >= t0 && c <= t1) {
      let k = (c - t0) / Math.max(1e-6, t1 - t0);
      k = k * k * (3 - 2 * k);
      return a.map((v, j) => v + (b[j] - v) * k);
    }
  }
  return K[K.length - 1][1];
}
// [torso x, torso y, arm x, arm z, elbow, other arm x, other arm z, other elbow]
const K_LAY = [
  [0.00, [0.45, 0.0, -0.45, -0.1, -0.5, -0.35, 0.1, -0.6]],
  [0.16, [0.6, 0.15, -0.25, -0.1, -0.2, -0.35, 0.1, -0.6]],
  [0.34, [0.35, 0.0, -1.25, -0.45, -0.35, -0.4, 0.1, -0.7]],
  [0.50, [0.35, -0.1, -1.25, 0.25, -0.35, -0.4, 0.1, -0.7]],
  [0.62, [0.42, 0.1, -0.7, -0.1, -0.9, -1.35, 0.25, -0.2]],
  [0.78, [0.38, 0.0, -0.7, -0.1, -0.9, -1.25, -0.05, -0.25]],
  [0.85, [0.38, 0.0, -1.4, -0.05, -0.5, -1.2, -0.05, -0.25]],
  [0.89, [0.38, 0.0, -1.15, -0.05, -0.6, -1.2, -0.05, -0.25]],
  [0.93, [0.38, 0.0, -1.4, -0.05, -0.5, -1.2, -0.05, -0.25]],
  [1.00, [0.45, 0.0, -0.45, -0.1, -0.5, -0.35, 0.1, -0.6]],
];
const K_SHOVEL = [
  [0.00, [0.55, 0.0, -0.55, -0.35, -0.25, -0.75, 0.3, -0.45]],
  [0.28, [0.75, 0.0, -0.35, -0.35, -0.1, -0.55, 0.3, -0.3]],
  [0.52, [0.3, 0.6, -1.25, -0.35, -0.55, -1.35, 0.35, -0.7]],
  [0.66, [0.22, 0.8, -1.6, -0.3, -0.3, -1.65, 0.35, -0.4]],
  [0.80, [0.3, 0.4, -1.0, -0.35, -0.4, -1.1, 0.3, -0.5]],
  [1.00, [0.55, 0.0, -0.55, -0.35, -0.25, -0.75, 0.3, -0.45]],
];
// a two-handed bat fight: guard, wind up behind the head, strike, recover, block the other's strike
const K_BAT = [
  [0.00, [0.1, 0.0, -1.0, -0.4, -0.6, -1.0, 0.45, -0.6]],
  [0.28, [-0.08, 0.45, -3.1, -0.3, -0.5, -2.9, 0.5, -0.55]],
  [0.42, [0.35, -0.4, -0.55, -0.4, -0.25, -0.52, 0.45, -0.28]],
  [0.56, [0.25, -0.2, -0.75, -0.4, -0.45, -0.75, 0.45, -0.45]],
  [0.80, [0.1, 0.0, -1.0, -0.4, -0.6, -1.0, 0.45, -0.6]],
  [0.88, [-0.02, 0.0, -1.75, -0.45, -0.6, -1.75, 0.5, -0.6]],
  [0.96, [-0.02, 0.0, -1.75, -0.45, -0.6, -1.75, 0.5, -0.6]],
  [1.00, [0.1, 0.0, -1.0, -0.4, -0.6, -1.0, 0.45, -0.6]],
];
// poses whose hands are busy: no talking gestures
const NO_GESTURE = new Set(['carve', 'sit', 'lean', 'sleep', 'sing', 'ride', 'drive', 'choir', 'desk', 'lay', 'shovel', 'weld', 'beat', 'baton', 'cower', 'sitGround', 'sitEat', 'batFight', 'banner', 'protest', 'megaphone', 'bless', 'cense', 'handsUp', 'hose', 'kneel', 'fill']);
// Which prop a pose takes out of the pocket (if the villager carries it).
const POSE_PROP = { carve: 'longKnife', shovel: 'shovel', lay: 'trowel', weld: 'torch', batFight: 'bat', batRest: 'bat', banner: 'banner', protest: 'placard', megaphone: 'megaphone', beat: 'slipper', baton: 'baton', hose: 'nozzle', fill: 'fuelNozzle', sitEat: 'bread', sitDrink: 'bottle', drink: 'bottle', cense: 'censer' };
// the sign of the cross with the right hand — arms[0], the one on the model's own right (-x):
// forehead, chest, right shoulder, left shoulder; then a bow. (Angles found by placing the
// hand at those points; for arms[1] the same pose mirrored is y and z negated.)
// [seconds, [torso x, head x, arm x, arm y, arm z, elbow x]]
const K_CROSS = [
  [0.0, [0.03, 0.12, 0.0, 0.0, 0.4, -0.7]],
  [0.5, [0.0, 0.0, -1.4, 0.05, 1.2, -1.7]],
  [1.0, [0.02, 0.1, 0.3, 0.35, 1.3, -2.0]],
  [1.4, [0.02, 0.06, -0.2, 0.45, 1.4, -2.6]],
  [1.85, [0.02, 0.06, -0.6, 0.55, 1.4, -1.6]],
  [2.35, [0.32, 0.25, 0.0, 0.0, 0.4, -0.7]],
  [2.9, [0.03, 0.12, 0.0, 0.0, 0.4, -0.7]],
];
function keyedS(u, K) {
  for (let i = 0; i < K.length - 1; i++) {
    const [t0, a] = K[i], [t1, b] = K[i + 1];
    if (u >= t0 && u <= t1) { let k = (u - t0) / Math.max(1e-6, t1 - t0); k = k * k * (3 - 2 * k); return a.map((v, j) => v + (b[j] - v) * k); }
  }
  return K[K.length - 1][1];
}

// --------------------------------------------------------------- animation
// state: { pose, walk (speed m/s), t, talk, look (yaw offset for head) }
export function animateNPC(m, st, dt) {
  st.t = (st.t || 0) + dt;
  const t = st.t;
  const [lL, lR] = m.legs;
  const [aL, aR] = m.arms;
  // reset
  m.hips.position.y = m.legLen;
  m.hips.rotation.set(0, 0, 0);
  m.torso.rotation.set(0, 0, 0);
  m.headG.rotation.set(0, 0, 0);
  lL.rotation.set(0, 0, 0); lR.rotation.set(0, 0, 0);
  aL.pivot.rotation.set(0, 0, 0.05); aR.pivot.rotation.set(0, 0, -0.05);
  aL.elbow.rotation.set(0, 0, 0); aR.elbow.rotation.set(0, 0, 0);
  const breathe = Math.sin(t * 1.8) * 0.012;
  if (m.props) {
    // the prop for this pose, if this villager has one; 'none' empties the hands
    // (a slot may change what is held by default: st.propDef; st.prop forces it)
    const def = st.propDef !== undefined ? st.propDef : m.propDefault;
    const byPose = POSE_PROP[st.pose];
    let want = st.prop ?? (byPose && m.props[byPose] ? byPose : def);
    if (st.walk > 0.05 && st.prop == null && !(m.props[want]?.userData.upright)) want = def;
    if (want !== m.propShown) {
      for (const [k, o] of Object.entries(m.props)) o.visible = k === want;
      m.propShown = want; m.prop = m.props[want] || null;
    }
  }
  const held = m.prop && m.prop.visible ? m.prop : null;

  if (st.walk > 0.05) {
    st.phase = (st.phase || 0) + dt * st.walk * 3.4;
    const ph = st.phase;
    const sw = Math.min(0.55, 0.25 + st.walk * 0.12);
    lL.rotation.x = Math.sin(ph) * sw;
    lR.rotation.x = -Math.sin(ph) * sw;
    aL.pivot.rotation.x = -Math.sin(ph) * sw * 0.8;
    aR.pivot.rotation.x = Math.sin(ph) * sw * 0.8;
    aL.elbow.rotation.x = -0.25; aR.elbow.rotation.x = -0.25;
    m.hips.position.y = m.legLen + Math.abs(Math.cos(ph)) * 0.035;
    m.torso.rotation.x = 0.04;
    if (held?.userData.upright) {
      // marching with a placard or a flag: both hands up on the pole, bobbing with the step
      const bob = Math.sin(ph * 2) * 0.06;
      aR.pivot.rotation.set(-1.0 + bob, 0, -0.3); aR.elbow.rotation.x = -0.9;
      aL.pivot.rotation.set(-1.2 + bob, 0, 0.42); aL.elbow.rotation.x = -0.6;
    }
  } else {
    switch (st.pose) {
      case 'sit':
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.45; lR.rotation.x = -1.45;
        aL.pivot.rotation.x = -0.4; aR.pivot.rotation.x = -0.4;
        aL.elbow.rotation.x = -0.6; aR.elbow.rotation.x = -0.6;
        m.torso.rotation.x = -0.05 + breathe;
        break;
      case 'teach': {
        // pointing at the blackboard behind, then at the class, then at the board again
        const k = (Math.sin(t * 0.5) + 1) / 2;
        aR.pivot.rotation.set(-1.3 - k * 0.5, 0, -0.35 + k * 0.2); aR.elbow.rotation.x = -0.2;
        aL.pivot.rotation.set(-0.4, 0, 0.2); aL.elbow.rotation.x = -1.2;
        m.torso.rotation.y = Math.sin(t * 0.5) * 0.35;
        m.headG.rotation.y = Math.sin(t * 0.5) * 0.3;
        break;
      }
      case 'choir': {
        // barbershop: hands clasped in front, swaying in time, head up for the high notes
        const b = st.beat ?? t * 2.2;
        const amp = st.singing ? 1 : 0.35;
        m.torso.rotation.z = Math.sin(b) * 0.05 * amp;
        m.hips.position.y = m.legLen - Math.abs(Math.cos(b)) * 0.02 * amp;
        aL.pivot.rotation.set(-0.55, 0, 0.35); aR.pivot.rotation.set(-0.55, 0, -0.35);
        aL.elbow.rotation.x = -1.05; aR.elbow.rotation.x = -1.05;
        if (st.singing) { aR.pivot.rotation.x = -0.9 - Math.max(0, Math.sin(b * 0.5)) * 0.6; aR.elbow.rotation.x = -0.6; }
        m.headG.rotation.x = -0.12 * amp - Math.max(0, Math.sin(b * 0.5)) * 0.12 * amp;
        break;
      }
      case 'desk': {
        // sitting at a school desk, elbows on it, writing (or pretending)
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.45; lR.rotation.x = -1.45;
        m.torso.rotation.x = 0.25;
        aL.pivot.rotation.set(-1.2, 0, 0.25); aR.pivot.rotation.set(-1.1 + Math.sin(t * 7) * 0.05, 0, -0.2);
        aL.elbow.rotation.x = -0.9; aR.elbow.rotation.x = -0.8;
        m.headG.rotation.x = 0.3;
        break;
      }
      case 'drive': {
        // both hands on the big wheel, turning it a little more than necessary
        const steer = Math.max(-1, Math.min(1, st.steer || 0));
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.3; lR.rotation.x = -1.3;
        aL.pivot.rotation.set(-1.05 + steer * 0.2, 0, 0.18); aR.pivot.rotation.set(-1.05 - steer * 0.2, 0, -0.18);
        aL.elbow.rotation.x = -0.75; aR.elbow.rotation.x = -0.75;
        m.torso.rotation.x = 0.06 + breathe; m.torso.rotation.z = -steer * 0.05;
        break;
      }
      case 'lean':
        m.torso.rotation.x = -0.12; m.torso.rotation.z = 0.06;
        lR.rotation.x = 0.08; lR.rotation.z = 0.12; lL.rotation.x = -0.06; lL.rotation.z = -0.25;
        aL.pivot.rotation.set(-0.1, 0, 0.9); aL.elbow.rotation.x = -1.2;
        aR.pivot.rotation.set(0.2, 0, -0.15); aR.elbow.rotation.x = -0.5;
        m.hips.position.y = m.legLen - 0.02;
        break;
      case 'work': {
        const bend = 0.7 + Math.sin(t * 1.3) * 0.25;
        m.torso.rotation.x = bend;
        aL.pivot.rotation.x = -bend * 0.9; aR.pivot.rotation.x = -bend * 0.9 + Math.sin(t * 2.6) * 0.3;
        lL.rotation.x = -0.15; lR.rotation.x = 0.1;
        break;
      }
      case 'hoe': {
        const sw = Math.sin(t * 2.2);
        m.torso.rotation.x = 0.35 + sw * 0.12;
        aL.pivot.rotation.x = -0.9 - sw * 0.4; aR.pivot.rotation.x = -0.9 - sw * 0.4;
        aL.elbow.rotation.x = -0.4; aR.elbow.rotation.x = -0.4;
        break;
      }
      case 'drink': {
        const k = (Math.sin(t * 0.7) + 1) / 2;
        const up = k > 0.82 ? 1 : 0;
        aR.pivot.rotation.x = -0.5 - up * 1.0; aR.elbow.rotation.x = -1.2 - up * 0.6;
        m.headG.rotation.x = -up * 0.35;
        break;
      }
      case 'sitDrink': {
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.45; lR.rotation.x = -1.45;
        const k = (Math.sin(t * 0.6) + 1) / 2, up = k > 0.85 ? 1 : 0;
        aR.pivot.rotation.x = -0.6 - up * 0.9; aR.elbow.rotation.x = -1.1 - up * 0.6;
        aL.pivot.rotation.x = -0.5; aL.elbow.rotation.x = -0.8;
        m.headG.rotation.x = -up * 0.3;
        break;
      }
      case 'sleep':
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.45; lR.rotation.x = -1.45;
        m.torso.rotation.x = 0.85 + breathe * 3;
        aL.pivot.rotation.x = -1.4; aR.pivot.rotation.x = -1.4;
        aL.elbow.rotation.x = -0.6; aR.elbow.rotation.x = -0.6;
        m.headG.rotation.x = 0.3;
        break;
      case 'pray':
        aL.pivot.rotation.set(-0.7, 0, -0.35); aR.pivot.rotation.set(-0.7, 0, 0.35);
        aL.elbow.rotation.x = -0.9; aR.elbow.rotation.x = -0.9;
        m.headG.rotation.x = 0.25;
        break;
      case 'phone':
        aR.pivot.rotation.set(-0.3, 0, -0.5); aR.elbow.rotation.x = -2.2;
        m.headG.rotation.z = 0.1;
        break;
      case 'arms':
        aL.pivot.rotation.set(-0.6, 0, -0.6); aR.pivot.rotation.set(-0.6, 0, 0.6);
        aL.elbow.rotation.x = -1.6; aR.elbow.rotation.x = -1.6;
        break;
      case 'hips':
        aL.pivot.rotation.set(0, 0, 0.7); aR.pivot.rotation.set(0, 0, -0.7);
        aL.elbow.rotation.x = -1.3; aR.elbow.rotation.x = -1.3;
        aL.elbow.rotation.y = 1.0; aR.elbow.rotation.y = -1.0;
        break;
      case 'stir': {
        const a = t * 2.5;
        m.torso.rotation.x = 0.25;
        aL.pivot.rotation.x = -1.0 + Math.sin(a) * 0.25; aR.pivot.rotation.x = -1.0 + Math.sin(a) * 0.25;
        aL.pivot.rotation.z = Math.cos(a) * 0.2; aR.pivot.rotation.z = Math.cos(a) * 0.2;
        break;
      }
      case 'cheer': {
        const a = Math.sin(t * 6);
        aL.pivot.rotation.set(-2.6 + a * 0.2, 0, -0.2); aR.pivot.rotation.set(-2.6 - a * 0.2, 0, 0.2);
        m.hips.position.y = m.legLen + Math.max(0, a) * 0.06;
        break;
      }
      case 'dead':
        m.hips.position.y = 0.15;
        m.hips.rotation.x = -1.5;
        break;
      case 'sing': {
        // swaying to the beat, microphone to the mouth, free hand conducting the square
        const b = st.beat ?? t * Math.PI * 2 * (128 / 60) / 2;
        const sway = Math.sin(b) * 0.07;
        m.torso.rotation.z = sway;
        m.torso.rotation.x = 0.02 + Math.abs(Math.sin(b)) * 0.035;
        m.hips.position.y = m.legLen - Math.abs(Math.cos(b)) * 0.03;
        m.hips.rotation.y = Math.sin(b * 0.5) * 0.12;
        lL.rotation.x = Math.max(0, Math.sin(b)) * 0.12; lR.rotation.x = Math.max(0, -Math.sin(b)) * 0.12;
        aR.pivot.rotation.set(-0.95, 0, -0.48); aR.elbow.rotation.set(-2.1, 0.25, 0);
        const g = st.gesture ?? 0;
        aL.pivot.rotation.set(-0.35 - g * 1.6 - Math.max(0, Math.sin(b * 0.5)) * 0.3, 0, -0.35 - g * 0.5);
        aL.elbow.rotation.x = -0.5 + g * 0.3;
        m.headG.rotation.x = -0.1 + Math.sin(b) * 0.06 - g * 0.2;
        m.headG.rotation.z = -sway * 0.8;
        break;
      }
      case 'ride': {
        // on the saddle, pedalling
        const c = st.pedal ?? 0;
        m.hips.position.y = st.seat ?? 0.92;
        lL.rotation.x = -1.05 + Math.sin(c) * 0.42; lR.rotation.x = -1.05 + Math.sin(c + Math.PI) * 0.42;
        aL.pivot.rotation.set(-1.15, 0, 0.12); aR.pivot.rotation.set(-1.15, 0, -0.12);
        aL.elbow.rotation.x = -0.35; aR.elbow.rotation.x = -0.35;
        m.torso.rotation.x = 0.3;
        m.headG.rotation.x = -0.25;
        break;
      }
      case 'lay': case 'shovel': {
        // the mason: mortar, brick, tap tap; or the shovel between the sand and the mixer
        const lay = st.pose === 'lay';
        const v = keyed(((t + (st.off || 0)) / (lay ? 3.4 : 2.6)) % 1, lay ? K_LAY : K_SHOVEL);
        m.torso.rotation.x = v[0]; m.torso.rotation.y = v[1];
        aR.pivot.rotation.set(v[2], 0, v[3]); aR.elbow.rotation.x = v[4];
        aL.pivot.rotation.set(v[5], 0, v[6]); aL.elbow.rotation.x = v[7];
        lL.rotation.x = lay ? -0.12 : -0.3; lR.rotation.x = lay ? 0.1 : 0.25;
        m.headG.rotation.x = lay ? 0.2 : 0.1;
        break;
      }
      case 'carve': {
        // the long knife down the turning spit, again and again; the other hand holds the tray
        const k = (t * 0.9) % 1, down = k < 0.65 ? k / 0.65 : 1 - (k - 0.65) / 0.35;
        m.torso.rotation.x = 0.08 + down * 0.06; m.torso.rotation.y = -0.12;
        aR.pivot.rotation.set(-1.35 + down * 0.6, 0, -0.1); aR.elbow.rotation.x = -0.35 - down * 0.25;
        aL.pivot.rotation.set(-0.75, 0, 0.3); aL.elbow.rotation.x = -1.0;
        m.headG.rotation.x = 0.12;
        break;
      }
      case 'weld': {
        // bent over the work, the torch steady and the free hand on the piece
        m.torso.rotation.x = 0.55 + breathe;
        lL.rotation.x = -0.25; lR.rotation.x = 0.2;
        const j = Math.sin(t * 23) * 0.012 + Math.sin(t * 7.1) * 0.02;
        aR.pivot.rotation.set(-0.95 + j, 0, -0.2); aR.elbow.rotation.x = -0.7;
        aL.pivot.rotation.set(-0.8, 0, 0.15); aL.elbow.rotation.x = -0.75;
        m.headG.rotation.x = 0.25;
        break;
      }
      case 'beat': case 'baton': {
        // the papuc (or the truncheon), again and again; now and then a kick for emphasis
        const b = t * Math.PI * 2 / 0.6, k = Math.sin(b);
        m.torso.rotation.x = 0.4 + Math.max(0, k) * 0.15;
        m.torso.rotation.y = k * 0.15;
        aR.pivot.rotation.set(-2.4 + Math.max(0, k) * 1.5, 0, -0.25); aR.elbow.rotation.x = -1.0 + Math.max(0, k) * 0.8;
        aL.pivot.rotation.set(0.2, 0, 0.5); aL.elbow.rotation.x = -1.2;
        const kick = Math.sin(t * 1.3) > 0.85;
        lL.rotation.x = kick ? -0.9 : -0.15; lR.rotation.x = 0.2;
        m.headG.rotation.x = 0.15;
        break;
      }
      case 'handsUp': {
        // caught: both hands up, open, and a look of great innocence
        const sh = Math.sin(t * 2.3) * 0.04;
        aL.pivot.rotation.set(-2.75 + sh, 0, 0.32); aR.pivot.rotation.set(-2.75 - sh, 0, -0.32);
        aL.elbow.rotation.x = -0.45; aR.elbow.rotation.x = -0.45;
        m.headG.rotation.x = -0.06; m.torso.rotation.x = -0.04;
        break;
      }
      case 'fill': {
        // the nozzle in the neck of somebody's canister, the eyes on the drums of the pump
        m.torso.rotation.x = 0.22;
        aR.pivot.rotation.set(-0.8, 0, -0.12); aR.elbow.rotation.x = -0.35;
        aL.pivot.rotation.set(-0.15, 0, 0.14); aL.elbow.rotation.x = -0.5;
        m.headG.rotation.x = 0.18; m.headG.rotation.y = Math.sin(t * 0.4) * 0.35;
        break;
      }
      case 'hose': {
        // both hands on the branch-pipe, aimed, braced against the push of the water
        m.torso.rotation.x = 0.16 + Math.sin(t * 9) * 0.01;
        aR.pivot.rotation.set(-1.45, 0, -0.18); aR.elbow.rotation.x = -0.25;
        aL.pivot.rotation.set(-1.25, 0, 0.42); aL.elbow.rotation.x = -0.65;
        lL.rotation.x = 0.32; lR.rotation.x = -0.28;
        m.hips.position.y = m.legLen - 0.05;
        break;
      }
      case 'kneel': {
        // down on one knee beside somebody on the ground
        m.hips.position.y = m.legLen * 0.62;
        lL.rotation.x = -1.5; lR.rotation.x = 0.2; lR.rotation.z = 0.05;
        m.torso.rotation.x = 0.45;
        aL.pivot.rotation.set(-1.1, 0, 0.2); aL.elbow.rotation.x = -0.4;
        aR.pivot.rotation.set(-0.9 + Math.sin(t * 1.3) * 0.15, 0, -0.2); aR.elbow.rotation.x = -0.5;
        m.headG.rotation.x = 0.35;
        break;
      }
      case 'cower': {
        // bent double, arms over the head, trembling
        const sh = Math.sin(t * 31) * 0.03;
        m.hips.position.y = m.legLen - 0.06;
        m.torso.rotation.x = 1.05 + sh;
        lL.rotation.x = -0.35; lR.rotation.x = 0.3;
        aL.pivot.rotation.set(-2.7, 0, -0.35); aR.pivot.rotation.set(-2.7, 0, 0.35);
        aL.elbow.rotation.x = -1.7 + sh; aR.elbow.rotation.x = -1.7 - sh;
        m.headG.rotation.x = 0.4;
        break;
      }
      case 'sitGround': {
        // sitting in the dust where it happened, rubbing his head
        m.hips.position.y = 0.2;
        lL.rotation.x = -1.5; lR.rotation.x = -1.35; lR.rotation.z = 0.15;
        m.torso.rotation.x = -0.25 + breathe * 2;
        aR.pivot.rotation.set(-2.5, 0, -0.3); aR.elbow.rotation.x = -1.7 + Math.sin(t * 5) * 0.15;
        aL.pivot.rotation.set(0.7, 0, 0.3); aL.elbow.rotation.x = -0.3;
        m.headG.rotation.z = Math.sin(t * 1.7) * 0.12; m.headG.rotation.x = 0.15;
        break;
      }
      case 'sitEat': {
        m.hips.position.y = 0.47;
        lL.rotation.x = -1.45; lR.rotation.x = -1.45;
        const k = (Math.sin(t * 0.9) + 1) / 2, up = k > 0.7 ? 1 : 0;
        aR.pivot.rotation.x = -0.7 - up * 0.8; aR.elbow.rotation.x = -1.2 - up * 0.7;
        aL.pivot.rotation.x = -0.5; aL.elbow.rotation.x = -0.9;
        m.torso.rotation.x = 0.1; m.headG.rotation.x = 0.1 - up * 0.15;
        break;
      }
      case 'batFight': {
        // fc: this fighter's place in the cycle (the director keeps the two of a pair half a cycle apart)
        const v = keyed(((st.fc ?? (t / 1.8)) % 1 + 1) % 1, K_BAT);
        m.torso.rotation.x = v[0]; m.torso.rotation.y = v[1];
        aR.pivot.rotation.set(v[2], 0, v[3]); aR.elbow.rotation.x = v[4];
        aL.pivot.rotation.set(v[5], 0, v[6]); aL.elbow.rotation.x = v[7];
        lL.rotation.x = 0.3; lR.rotation.x = -0.32; lL.rotation.z = -0.06; lR.rotation.z = 0.06;
        m.hips.position.y = m.legLen - 0.04 + Math.abs(Math.sin(t * 5.2)) * 0.02;
        break;
      }
      case 'batRest': {
        // leaning on the bat between rounds, breathing hard
        m.torso.rotation.x = 0.22 + Math.sin(t * 4) * 0.03;
        aR.pivot.rotation.set(0.12, 0, -0.12); aR.elbow.rotation.x = -0.05;
        aL.pivot.rotation.set(-0.35, 0, 0.45); aL.elbow.rotation.x = -0.5;
        lL.rotation.z = -0.08; lR.rotation.z = 0.08;
        break;
      }
      case 'banner': {
        // the flag of the tower, held high and swung from side to side
        const sw = Math.sin(t * 1.6);
        aR.pivot.rotation.set(-1.05, 0, -0.3 + sw * 0.08); aR.elbow.rotation.x = -0.85;
        aL.pivot.rotation.set(-1.45, 0, 0.42 + sw * 0.08); aL.elbow.rotation.x = -0.45;
        m.torso.rotation.z = sw * 0.05; m.torso.rotation.x = -0.05;
        break;
      }
      case 'protest': {
        // the placard up, pumped in time with the chant
        const b = Math.max(0, Math.sin(t * 4.2 + (st.off || 0)));
        aR.pivot.rotation.set(-2.2 - b * 0.25, 0, -0.2); aR.elbow.rotation.x = -0.55 + b * 0.25;
        aL.pivot.rotation.set(-2.05 - b * 0.25, 0, 0.45); aL.elbow.rotation.x = -0.65 + b * 0.25;
        m.hips.position.y = m.legLen + b * 0.025;
        m.headG.rotation.x = -0.15;
        break;
      }
      case 'megaphone': {
        // the megaphone at the mouth, the other fist in the air on every word
        const b = st.beat ?? t * 2.4;
        aR.pivot.rotation.set(-0.95, 0, -0.48); aR.elbow.rotation.set(-2.1, 0.25, 0);
        const pump = Math.max(0, Math.sin(b));
        aL.pivot.rotation.set(-2.5 - pump * 0.4, 0, 0.25); aL.elbow.rotation.x = -0.7 + pump * 0.5;
        m.torso.rotation.x = -0.05 - pump * 0.04;
        m.headG.rotation.x = -0.12;
        break;
      }
      case 'mass': {
        // at the Liturgy: standing, hands folded low, head a little bowed; every so often
        // the sign of the cross and a bow (each villager in his own time)
        const P = 13 + ((st.off || 0) * 7.3) % 6;
        const u = (t + (st.off || 0) * 3.1) % P;
        const v = keyedS(u, K_CROSS);
        m.torso.rotation.x = v[0] + breathe;
        m.headG.rotation.x = v[1];
        aL.pivot.rotation.set(v[2], v[3], v[4]); aL.elbow.rotation.x = v[5];
        // the left hand: folded over the right in front, or hanging while the right is busy
        const busy = u < 2.9;
        aR.pivot.rotation.set(busy ? -0.06 : 0.0, 0, busy ? -0.06 : -0.4); aR.elbow.rotation.x = busy ? -0.15 : -0.7;
        break;
      }
      case 'sway': {
        // standing at the back of the church after a night at the inn: the floor moves
        // (all of it repeats every 2π / 0.35 s: 18 seconds)
        const a = Math.sin(t * 0.7) * 0.07 + Math.sin(t * 2.1) * 0.025;
        m.torso.rotation.z = a; m.torso.rotation.x = 0.06 + Math.max(0, Math.sin(t * 0.35)) * 0.12;
        m.hips.rotation.z = -a * 0.4;
        m.headG.rotation.x = 0.28 + Math.sin(t * 0.7 + 1) * 0.08; m.headG.rotation.z = -a;
        aL.pivot.rotation.set(-0.1, 0, 0.12 + a); aR.pivot.rotation.set(-0.1, 0, -0.12 + a);
        lL.rotation.z = -0.05; lR.rotation.z = 0.05;
        break;
      }
      case 'bless': {
        // the priest's blessing: the right hand (arms[0]) raised, tracing the cross over the people
        const k = Math.sin(t * 1.4);
        aL.pivot.rotation.set(-1.8 + Math.max(0, k) * 0.3, -0.05, 0.4 + Math.min(0, k) * 0.35); aL.elbow.rotation.x = -1.1;
        aR.pivot.rotation.set(0.4, -0.2, -1.3); aR.elbow.rotation.x = -2.0;
        m.headG.rotation.x = -0.05;
        break;
      }
      case 'cense': {
        // swinging the censer: three swings, a bow, three swings
        // (six swings to a bow: the whole repeats every 2π / 0.5333 s)
        const sw = Math.sin(t * 3.2);
        aR.pivot.rotation.set(-0.55 - sw * 0.38, 0, -0.18); aR.elbow.rotation.x = -0.15;
        aL.pivot.rotation.set(0.4, 0.2, 1.3); aL.elbow.rotation.x = -2.0;
        m.torso.rotation.x = 0.1 + Math.max(0, Math.sin(t * (3.2 / 6))) * 0.12;
        if (held) held.rotation.x = sw * 0.35;
        break;
      }
      default: // stand
        m.torso.rotation.x = breathe;
        aL.pivot.rotation.x = Math.sin(t * 0.9) * 0.03; aR.pivot.rotation.x = -Math.sin(t * 0.9) * 0.03;
        if (st.fidget) aR.pivot.rotation.x += Math.sin(t * 0.37) > 0.9 ? -0.5 : 0;
    }
  }
  // the gaits of the night (systems/night.js): whatever they are doing, they do it like this
  if (st.gait === 'zombie') {
    // arms out in front, stiff; the head fallen on one side; a stiff-legged shuffle
    aL.pivot.rotation.set(-1.42 + Math.sin(t * 1.3) * 0.07, 0, 0.1); aR.pivot.rotation.set(-1.5 + Math.sin(t * 1.1 + 1) * 0.07, 0, -0.1);
    aL.elbow.rotation.x = -0.12; aR.elbow.rotation.x = -0.18;
    m.headG.rotation.z = 0.38 + Math.sin(t * 0.7) * 0.06; m.headG.rotation.x = 0.18;
    m.torso.rotation.x += 0.14;
    if (st.walk > 0.05) { lL.rotation.x *= 0.55; lR.rotation.x *= 0.55; m.torso.rotation.z = Math.sin(st.phase || 0) * 0.1; m.hips.position.y -= 0.02; }
  } else if (st.gait === 'drunk') {
    // the floor moves; he moves with it, mostly
    const a = Math.sin(t * 0.9) * 0.13 + Math.sin(t * 2.3) * 0.05;
    m.torso.rotation.z += a; m.hips.rotation.z = -a * 0.5;
    m.headG.rotation.z = -a * 1.2; m.headG.rotation.x += 0.12;
    aL.pivot.rotation.z += 0.25 + a;
  }
  // a hit taken: the head snaps back and the body follows
  if (st.flinch > 0) {
    m.torso.rotation.x -= st.flinch * 0.45;
    m.headG.rotation.x -= st.flinch * 0.5;
    st.flinch = Math.max(0, st.flinch - dt * 2.5);
  }
  // the welding mask: down to weld, up for everything else
  if (m.mask) m.mask.rotation.x = st.pose === 'weld' ? 0 : -1.75;
  if (held?.userData.upright) {
    // placards and flags stay upright whatever the arms are doing
    held.rotation.x = -(aR.pivot.rotation.x + aR.elbow.rotation.x + m.torso.rotation.x);
    held.rotation.z = -aR.pivot.rotation.z;
    if (held.userData.cloth) held.userData.cloth.rotation.y = Math.sin(t * 2.3) * 0.35 + Math.sin(t * 5.1) * 0.08;
    if (st.pose === 'banner') held.rotation.z += Math.sin(t * 1.6) * 0.22;
  }
  // talking: head bob + gesture
  if (st.talk > 0) {
    st.talk -= dt;
    m.headG.rotation.x += Math.sin(t * 9) * 0.05;
    if (!(st.walk > 0.05) && !NO_GESTURE.has(st.pose)) {
      aR.pivot.rotation.x = -0.6 + Math.sin(t * 3.1) * 0.25;
      aR.elbow.rotation.x = -0.9;
    }
  }
  // look at (head yaw relative to body), clamped
  if (st.look !== undefined && st.pose !== 'sleep') {
    m.headG.rotation.y += Math.max(-1.0, Math.min(1.0, st.look));
    if (st.lookPitch) m.headG.rotation.x += Math.max(-0.4, Math.min(0.4, st.lookPitch));
  }
  m.torso.position.y = 0;
  m.torso.scale.y = 1 + breathe * 0.5;
}
