// Characters and creatures as skinned meshes with animation clips.
// The game builds people and animals from rigid parts on pivot groups and
// animates them in code. Here each pivot becomes a bone, every part is
// weighted 100% to its bone, and the code-driven motion is sampled into
// keyframed clips — so engines get ordinary rigged, animated models.
import * as THREE from 'three';
import { NPCS } from '/src/data/npcs.js';
import { buildNPC, animateNPC } from '/src/entities/npcModel.js';
import { Enemy } from '/src/entities/enemies.js';
import { chickenModel, dogModel, horseModel } from '/src/entities/animals.js';
import { wolfModel } from '/src/entities/enemies.js';
import { NIGHT_LOOKS } from '/src/systems/night.js';
import { crowModel, Crow } from '/src/entities/crow.js';
import { stdMat, toGLB, save, manifest, countTris, bounds, log, thumbnail, addThumb, makeCanvas, imageToCanvas } from './util.js';

const FPS = 24;
const TAU = Math.PI * 2;
const ALWAYS_SCALE = new Set(['Prop', 'Speaker_Left', 'Speaker_Right']);
const _m = new THREE.Matrix4(), _inv = new THREE.Matrix4();

// ------------------------------------------------------------ rigging
// joints: [{ obj, name, parent }] with parents listed before children.
export function rigRigid(modelRoot, joints, name) {
  modelRoot.updateMatrixWorld(true);
  const rootInv = modelRoot.matrixWorld.clone().invert();
  const jointIndex = new Map(joints.map((j, i) => [j.obj, i]));
  const bones = joints.map((j) => { const b = new THREE.Bone(); b.name = j.name; return b; });
  joints.forEach((j, i) => {
    const parentWorld = j.parent >= 0 ? joints[j.parent].obj.matrixWorld : modelRoot.matrixWorld;
    _m.copy(parentWorld).invert().multiply(j.obj.matrixWorld);
    _m.decompose(bones[i].position, bones[i].quaternion, bones[i].scale);
    if (j.parent >= 0) bones[j.parent].add(bones[i]);
  });
  // merge every part into one geometry, grouped by material
  const parts = new Map(); // material -> arrays
  modelRoot.traverse((o) => {
    if (!o.isMesh) return;
    let a = o, ji = -1;
    while (a && ji < 0) { if (jointIndex.has(a)) ji = jointIndex.get(a); a = a.parent; }
    if (ji < 0) ji = 0;
    const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry;
    const M = rootInv.clone().multiply(o.matrixWorld);
    const NM = new THREE.Matrix3().getNormalMatrix(M);
    const P = g.attributes.position, N = g.attributes.normal, U = g.attributes.uv, C = g.attributes.color;
    // one material, or one per group of faces (a placard: wood on the edges, the slogan on the faces)
    const spans = Array.isArray(o.material)
      ? (g.groups.length ? g.groups.map((q) => [o.material[q.materialIndex ?? 0], q.start, Math.min(P.count, q.start + q.count)]) : [[o.material[0], 0, P.count]])
      : [[o.material, 0, P.count]];
    const v = new THREE.Vector3(), n = new THREE.Vector3();
    for (const [m0, i0, i1] of spans) {
      if (!m0) continue;
      const mat = stdMat(m0);
      let b = parts.get(mat);
      if (!b) { b = { pos: [], nor: [], uv: [], col: [], si: [], sw: [] }; parts.set(mat, b); }
      for (let i = i0; i < i1; i++) {
        v.fromBufferAttribute(P, i).applyMatrix4(M); b.pos.push(v.x, v.y, v.z);
        if (N) { n.fromBufferAttribute(N, i).applyMatrix3(NM).normalize(); b.nor.push(n.x, n.y, n.z); } else b.nor.push(0, 1, 0);
        if (U) b.uv.push(U.getX(i), U.getY(i)); else b.uv.push(0, 0);
        if (C) b.col.push(C.getX(i), C.getY(i), C.getZ(i)); else b.col.push(1, 1, 1);
        b.si.push(ji, 0, 0, 0); b.sw.push(1, 0, 0, 0);
      }
    }
  });
  const geo = new THREE.BufferGeometry();
  const all = { pos: [], nor: [], uv: [], col: [], si: [], sw: [] };
  const mats = [];
  let start = 0;
  for (const [mat, b] of parts) {
    for (const k of Object.keys(all)) all[k].push(...b[k]);
    const cnt = b.pos.length / 3;
    geo.addGroup(start, cnt, mats.length);
    mats.push(mat);
    start += cnt;
  }
  geo.setAttribute('position', new THREE.Float32BufferAttribute(all.pos, 3));
  geo.setAttribute('normal', new THREE.Float32BufferAttribute(all.nor, 3));
  geo.setAttribute('uv', new THREE.Float32BufferAttribute(all.uv, 2));
  const hasColours = mats.some((m) => m.vertexColors);
  if (hasColours) geo.setAttribute('color', new THREE.Float32BufferAttribute(all.col, 3));
  geo.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(all.si, 4));
  geo.setAttribute('skinWeight', new THREE.Float32BufferAttribute(all.sw, 4));
  const mesh = new THREE.SkinnedMesh(geo, mats.length === 1 ? mats[0] : mats);
  mesh.name = name + '_mesh';
  const out = new THREE.Scene();   // armature and mesh become root nodes of the glTF scene
  out.name = name;
  const armature = new THREE.Group();
  armature.name = 'Armature';
  armature.add(bones[0]);
  out.add(armature);
  out.add(mesh);
  out.updateMatrixWorld(true);
  const skeleton = new THREE.Skeleton(bones);
  mesh.bind(skeleton);
  return { root: out, bones, mesh };
}

// ------------------------------------------------------------ sampling
// pose(t, dt) drives the original model; we read every joint's local transform.
export function sampleClip(clipName, duration, joints, modelRoot, pose, { loop = true, fps = FPS } = {}) {
  const n = Math.max(2, Math.round(duration * fps) + 1);
  const dt = duration / (n - 1);
  const times = new Float32Array(n);
  const P = joints.map(() => []), Q = joints.map(() => []), S = joints.map(() => []);
  const p = new THREE.Vector3(), q = new THREE.Quaternion(), s = new THREE.Vector3();
  for (let k = 0; k < n; k++) {
    times[k] = k * dt;
    pose(k * dt, k === 0 ? 0 : dt, k);
    modelRoot.updateMatrixWorld(true);
    joints.forEach((j, i) => {
      const parentWorld = j.parent >= 0 ? joints[j.parent].obj.matrixWorld : modelRoot.matrixWorld;
      _inv.copy(parentWorld).invert();
      _m.multiplyMatrices(_inv, j.obj.matrixWorld);
      _m.decompose(p, q, s);
      if (Q[i].length) { const l = Q[i].length; if (Q[i][l - 4] * q.x + Q[i][l - 3] * q.y + Q[i][l - 2] * q.z + Q[i][l - 1] * q.w < 0) q.set(-q.x, -q.y, -q.z, -q.w); }
      P[i].push(p.x, p.y, p.z); Q[i].push(q.x, q.y, q.z, q.w); S[i].push(s.x, s.y, s.z);
    });
  }
  if (loop) {
    // spread any end/start mismatch over the clip so it loops without a pop
    joints.forEach((j, i) => {
      for (const [arr, w] of [[P[i], 3], [S[i], 3]]) {
        const d = []; for (let c = 0; c < w; c++) d.push(arr[c] - arr[(n - 1) * w + c]);
        for (let k = 0; k < n; k++) for (let c = 0; c < w; c++) arr[k * w + c] += d[c] * (k / (n - 1));
      }
      const q0 = new THREE.Quaternion().fromArray(Q[i], 0), q1 = new THREE.Quaternion().fromArray(Q[i], (n - 1) * 4);
      const corr = q0.clone().multiply(q1.clone().invert());
      const id = new THREE.Quaternion(), cq = new THREE.Quaternion(), qq = new THREE.Quaternion();
      for (let k = 0; k < n; k++) {
        cq.slerpQuaternions(id, corr, k / (n - 1));
        qq.fromArray(Q[i], k * 4).premultiply(cq).normalize();
        qq.toArray(Q[i], k * 4);
      }
    });
  }
  const tracks = [];
  joints.forEach((j, i) => {
    tracks.push(new THREE.VectorKeyframeTrack(`${j.name}.position`, times, P[i]));
    tracks.push(new THREE.QuaternionKeyframeTrack(`${j.name}.quaternion`, times, Q[i]));
    const sv = S[i];
    // scale only where it moves, or where a clip hides a part (it must then be keyed in every clip)
    let varies = ALWAYS_SCALE.has(j.name) || j.name.startsWith('Prop_');
    for (let k = 3; k < sv.length && !varies; k++) if (Math.abs(sv[k] - sv[k % 3]) > 1e-4) varies = true;
    if (varies) tracks.push(new THREE.VectorKeyframeTrack(`${j.name}.scale`, times, sv));
  });
  const clip = new THREE.AnimationClip(clipName, duration, tracks);
  clip.optimize();
  return clip;
}

// files named after the villager when the id is older than the name (Brother Pafnutie became
// Brother Paftenie; his id stayed, for the saves)
const FILE_NAME = {
  pafnutie: 'paftenie',
  // the crews who come when you telephone, by their names
  pol1: 'police_vasilache', pol2: 'police_ciupitu', med1: 'paramedic_florin', med2: 'ambulance_driver_costica',
  pom1: 'fireman_stinga', pom2: 'fireman_udrea', jan1: 'gendarme_scutaru', jan2: 'gendarme_bastonescu', jan3: 'gendarme_pumnea', jan4: 'gendarme_ciomag',
  // the young Ceaunar who drives at night, and the president of the PNM
  turbo: 'iancut_turbo', claudiu: 'claudiu_v_todor',
};

export async function exportRig(category, name, rig, clips, notes, thumbClip) {
  const ab = await toGLB(rig.root, clips);
  const path = `models/${category}/${name}.glb`;
  const bytes = await save(path, ab);
  const b = bounds(rig.root);
  const s = b.getSize(new THREE.Vector3());
  manifest.push({
    file: path, category, name, triangles: countTris(rig.root), kb: Math.round(bytes / 1024),
    size_m: `${s.x.toFixed(2)} x ${s.y.toFixed(2)} x ${s.z.toFixed(2)}`, animations: clips.map((c) => c.name).join(' '), notes,
  });
  try {
    const { canvas, gltf } = await thumbnail(ab, { clip: thumbClip, clipTime: 0.3 });
    if (gltf.animations.length !== clips.length) manifest[manifest.length - 1].notes += ` [only ${gltf.animations.length} clips loaded back]`;
    addThumb(category, name, canvas);
  } catch (e) {
    log('  !! could not load back', path, e.message);
    manifest[manifest.length - 1].notes += ' [LOAD-BACK FAILED]';
  }
}

// ------------------------------------------------------------ people
const HUMAN_CLIPS = [
  // name, pose, walk speed, talk, duration (one full cycle of the motion), loop, keys per second
  ['Idle', 'stand', 0, false, TAU / 0.9, true, 12],
  ['Walk', 'stand', 1.25, false, TAU / (1.25 * 3.4), true, 24],
  ['Talk', 'stand', 0, true, TAU, true, 15],
  ['Sit', 'sit', 0, false, TAU / 1.8, true, 8],
  ['SitTalk', 'sit', 0, true, TAU, true, 15],
  ['SitDrink', 'sitDrink', 0, false, TAU / 0.6, true, 12],
  ['LeanOnFence', 'lean', 0, false, TAU / 1.8, true, 8],
  ['Work', 'work', 0, false, TAU / 1.3, true, 12],
  ['Hoe', 'hoe', 0, false, TAU / 2.2, true, 15],
  ['Drink', 'drink', 0, false, TAU / 0.7, true, 12],
  ['Sleep', 'sleep', 0, false, TAU / 1.8, true, 8],
  ['Pray', 'pray', 0, false, TAU / 1.8, true, 8],
  ['AtLiturgy', 'mass', 0, false, 13, true, 15],
  ['Phone', 'phone', 0, false, TAU / 1.8, true, 8],
  ['ArmsCrossed', 'arms', 0, false, TAU / 1.8, true, 8],
  ['HandsOnHips', 'hips', 0, false, TAU / 1.8, true, 8],
  ['Stir', 'stir', 0, false, TAU / 2.5, true, 15],
  ['Cheer', 'cheer', 0, false, TAU / 6, true, 24],
  ['Dead', 'dead', 0, false, 1, false, 2],
];

function humanJoints(m) {
  return [
    { obj: m.body, name: 'Root', parent: -1 },
    { obj: m.hips, name: 'Hips', parent: 0 },
    { obj: m.legs[0], name: 'Leg_R', parent: 1 },
    { obj: m.legs[1], name: 'Leg_L', parent: 1 },
    { obj: m.torso, name: 'Spine', parent: 1 },
    { obj: m.neck, name: 'Neck', parent: 4 },
    { obj: m.headG, name: 'Head', parent: 5 },
    { obj: m.arms[0].pivot, name: 'UpperArm_R', parent: 4 },
    { obj: m.arms[0].elbow, name: 'Forearm_R', parent: 7 },
    { obj: m.arms[0].hand, name: 'Hand_R', parent: 8 },
    { obj: m.arms[1].pivot, name: 'UpperArm_L', parent: 4 },
    { obj: m.arms[1].elbow, name: 'Forearm_L', parent: 10 },
    { obj: m.arms[1].hand, name: 'Hand_L', parent: 11 },
  ];
}

function humanClips(m, joints, extra = [], propBones = false) {
  const clips = [];
  for (const [name, pose, walk, talk, dur, loop = true, fps = FPS] of [...HUMAN_CLIPS, ...extra]) {
    let st;
    clips.push(sampleClip(name, dur, joints, m.root, (t, dt, k) => {
      if (k === 0) { st = { pose, walk, t: 0, phase: 0, talk: talk ? 1e9 : 0, look: 0 }; if (!propBones) m.prop?.scale.setScalar(1); }
      animateNPC(m, st, dt);
      // what the hands hold changes with the pose: a held thing is at full size, the others shrink to nothing
      if (propBones) for (const o of Object.values(m.props)) o.scale.setScalar(o.visible ? 1 : 0.001);
    }, { loop, fps }));
  }
  return clips;
}
// Villagers who change what they hold (Cip-Cip's trowel, shovel, bread and bottle; Mărsia's
// torch and slipper), or hold something that stays upright (placards, flags): each thing
// held gets its own bone, Prop_<name>, shown and hidden by its scale in every clip.
function propJoints(m, joints) {
  const P = m.props || {};
  const list = Object.values(P);
  if (!(list.length > 1 || list.some((o) => !o.visible || o.userData.upright))) return false;
  for (const [k, o] of Object.entries(P)) {
    joints.push({ obj: o, name: 'Prop_' + k, parent: 12 });
    if (o.userData.cloth) joints.push({ obj: o.userData.cloth, name: 'Prop_' + k + '_Cloth', parent: joints.length - 1 });
  }
  return true;
}

// Nuya's own moves: singing «Nicăieri în Rigmani» at 128 BPM, and pedalling
// the tricycle (one turn of the cranks, two of the wheels, at 2.3 m/s).
export const NUYA_BEAT = 60 / 128;
export const TRIKE_TURN = (TAU * 0.3 * 2) / 2.3;
function nuyaClips(m, joints) {
  const out = [];
  for (const [name, gesture] of [['Sing', 0], ['SingGesture', 1]]) {
    let st;
    out.push(sampleClip(name, NUYA_BEAT * 4, joints, m.root, (t, dt, k) => {
      if (k === 0) { st = { pose: 'sing', walk: 0, t: 0, talk: 0, look: 0 }; m.prop.scale.setScalar(1); }
      st.beat = (t / NUYA_BEAT) * Math.PI;
      st.gesture = gesture;
      animateNPC(m, st, dt);
    }, { loop: true, fps: 24 }));
  }
  let st;
  out.push(sampleClip('RideTricycle', TRIKE_TURN, joints, m.root, (t, dt, k) => {
    if (k === 0) st = { pose: 'ride', walk: 0, t: 0, talk: 0, look: 0, seat: 0.93 };
    st.pedal = (t / TRIKE_TURN) * TAU;
    animateNPC(m, st, dt);
    m.prop.scale.setScalar(0.001);   // both hands on the handlebar
  }, { loop: true, fps: 24 }));
  m.prop.scale.setScalar(1);
  return out;
}

// Poses that only some people need: Nea Ilie drives, the teacher points, the pupils
// write, Bank-Cor sings (Choir: swaying; ChoirSing: singing, head up for the high
// notes), and Relu and Feri collect (Run, Attack).
const BAT = [['BatFight', 'batFight', 0, false, 1.8, true, 24], ['BatRest', 'batRest', 0, false, TAU / 4, true, 12]];
const PROTEST = [['Protest', 'protest', 0, false, TAU / 4.2, true, 20], ['March', 'protest', 0.72, false, TAU / (0.72 * 3.4), true, 20]];
const BANNER = [['Banner', 'banner', 0, false, TAU / 1.6, true, 15]];
const COWER = ['Cower', 'cower', 0, false, (TAU * 5) / 31, true, 24];     // (when the Jandarmeria comes)
const EXTRA_CLIPS = {
  ilie: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8]],
  profesoara: [['Teach', 'teach', 0, false, TAU / 0.5, true, 12]],
  ionut: [['Desk', 'desk', 0, false, TAU / 1.8, true, 12]],
  maricica: [['Desk', 'desk', 0, false, TAU / 1.8, true, 12]],
  gigel: [['Desk', 'desk', 0, false, TAU / 1.8, true, 12]],
  // the building site and the welding shop
  cipcip: [['LayBricks', 'lay', 0, false, 3.4, true, 20], ['Shovel', 'shovel', 0, false, 2.6, true, 20], ['SitEat', 'sitEat', 0, false, TAU / 0.9, true, 10], ['Cower', 'cower', 0, false, (TAU * 5) / 31, true, 24], ['SitGround', 'sitGround', 0, false, TAU / 1.7, true, 12]],
  marsia: [['Weld', 'weld', 0, false, (TAU * 3) / 7.1, true, 24], ['BeatWithSlipper', 'beat', 0, false, 4.8, true, 24]],
  // the Zacuscari: three fighters a side and the two Grand ones with their flags
  fasolica: BAT, iahnie: BAT, pastaie: BAT, galbior: BAT, ghebe: BAT, zbarciog: BAT,
  fasolar: BANNER, hribu: BANNER,
  // the Liga Anti-Roșie
  vanatoru: [['Megaphone', 'megaphone', 0, false, TAU / 2.4, true, 15]],
  sofica: [...PROTEST, COWER], marin: [...PROTEST, COWER], lili: [...PROTEST, COWER], gica: [...PROTEST, COWER],
  // Ghereta lui Gheri
  gheri: [['Carve', 'carve', 0, false, 1 / 0.9, true, 24]],
  // Taxi Caxi: the two drivers, at the wheel and (the one not driving) at the back of the church
  mache: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8], ['Sway', 'sway', 0, false, TAU / 0.35, true, 12]],
  gelu: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8], ['Sway', 'sway', 0, false, TAU / 0.35, true, 12]],
  // Părintele Haralambie: blessing the people, and the censer
  haralambie: [['Bless', 'bless', 0, false, TAU / 1.4, true, 15], ['Cense', 'cense', 0, false, TAU / (3.2 / 6), true, 24]],
  // the crews who come when you telephone: the drivers, the paramedic at your side, the
  // fireman with the hose and his mate at the reel, the gendarmes with their batons
  pol1: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8]],
  med2: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8]],
  med1: [['Kneel', 'kneel', 0, false, TAU / 1.4, true, 12]],
  pom1: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8], ['Hose', 'hose', 0, false, TAU / 1.2, true, 12]],
  pom2: [['Work', 'work', 0, false, TAU / 1.6, true, 12]],
  jan1: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8], ['Baton', 'baton', 0, false, 4.8, true, 24]],
  jan2: [['Baton', 'baton', 0, false, 4.8, true, 24]], jan3: [['Baton', 'baton', 0, false, 4.8, true, 24]], jan4: [['Baton', 'baton', 0, false, 4.8, true, 24]],
  // the municipal hospital
  tamara: [['Desk', 'desk', 0, false, TAU / 1.8, true, 12]],
  // Iancuț «Turbo», at the wheel of his Dacia
  turbo: [['Drive', 'drive', 0, false, TAU / 1.8, true, 8]],
};
function choirClips(m, joints) {
  const out = [];
  const beatT = 0.19 * 2;       // one sway per two syllables
  for (const [name, singing] of [['Choir', false], ['ChoirSing', true]]) {
    let st;
    out.push(sampleClip(name, beatT * 8, joints, m.root, (t, dt, k) => {
      if (k === 0) st = { pose: 'choir', walk: 0, t: 0, talk: singing ? 1e9 : 0, look: 0 };
      st.beat = (t / beatT) * Math.PI;
      st.singing = singing;
      animateNPC(m, st, dt);
    }, { loop: true, fps: 20 }));
  }
  return out;
}
function collectorClips(m, joints, speed) {
  const out = humanClips(m, joints, [['Run', 'stand', speed * 0.6, false, TAU / (speed * 0.6 * 3.4), true, 30]]);
  let st;
  out.push(sampleClip('Attack', 0.6, joints, m.root, (t, dt, k) => {
    if (k === 0) st = { pose: 'stand', walk: 0, t: 0, talk: 0, look: 0 };
    animateNPC(m, st, dt);
    const windup = Math.max(0, 0.42 - t);
    if (windup > 0) m.arms[1].pivot.rotation.x = -2.4 + (0.42 - windup) * 6;
  }, { loop: false, fps: 30 }));
  return out;
}

export const faceCanvases = [];

export async function exportPeople() {
  log('characters');
  const cat = 'characters';
  for (const def of NPCS) {
    const m = buildNPC(def.look);
    // remember the face texture for textures/faces
    m.root.traverse((o) => { if (o.isMesh && o.material.map && o.material.map.image?.width === 32 && o.geometry.type === 'PlaneGeometry') faceCanvases.push([FILE_NAME[def.id] || def.id, imageToCanvas(o.material.map.image)]); });
    const joints = humanJoints(m);
    const nuya = def.id === 'nuya' && m.prop;
    if (nuya) joints.push({ obj: m.prop, name: 'Prop', parent: 12 });   // his microphone, so it can be put away
    const propBones = !nuya && propJoints(m, joints);
    if (m.mask) joints.push({ obj: m.mask, name: 'Mask', parent: 6 });   // Mărsia's welding mask: up, or down to weld
    animateNPC(m, { pose: 'stand', walk: 0, t: 0 }, 0); // the neutral pose becomes the bind pose
    m.root.updateMatrixWorld(true);
    const rig = rigRigid(m.root, joints, def.id);
    // at rest only what is held by default shows
    if (propBones) joints.forEach((j, i) => { if (j.name.startsWith('Prop_') && !j.obj.visible && !j.name.endsWith('_Cloth')) rig.bones[i].scale.setScalar(0.001); });
    const collector = def.id === 'relu' || def.id === 'feri';
    const clips = collector ? collectorClips(m, joints, def.id === 'relu' ? 4.9 : 5.3) : humanClips(m, joints, EXTRA_CLIPS[def.id] || [], propBones);
    if (nuya) clips.push(...nuyaClips(m, joints));
    if (def.sing) clips.push(...choirClips(m, joints));
    let extra = '';
    if (nuya) extra = '. Extra clips: Sing, SingGesture (128 BPM, one loop = 4 beats), RideTricycle (sit him at the origin of vehicles/tricycle_nuya.glb, 5 cm back)';
    else if (def.sing) extra = '. One of the three singing clerks of Bank-Cor. Extra clips: Choir, ChoirSing';
    else if (collector) extra = '. Collects for Bank-Cor. Extra clips: Run, Attack';
    else if (EXTRA_CLIPS[def.id]) extra = '. Extra clip' + (EXTRA_CLIPS[def.id].length > 1 ? 's' : '') + ': ' + EXTRA_CLIPS[def.id].map((c) => c[0]).join(', ');
    if (propBones) extra += '. Held things are separate bones (' + Object.keys(m.props).map((k) => 'Prop_' + k).join(', ') + '), shown and hidden by scale in each clip';
    if (m.mask) extra += '. The welding mask is its own bone (Mask)';
    await exportRig(cat, FILE_NAME[def.id] || def.id, rig, clips, `${def.name} — ${typeof def.title === 'function' ? def.title() : def.title}${extra}`, nuya ? 'Sing' : def.sing ? 'ChoirSing' : 'Walk');
  }
  // the bandits of the Onion Cave and their chief
  const bandits = [['bandit_tracksuit', 'bandit', 0], ['bandit_jacket', 'bandit', 1], ['bandit_moustache', 'bandit', 2], ['bandit_chief_gogu', 'chief', 0]];
  for (const [name, type, look] of bandits) {
    const e = new Enemy('export-' + name, type, 'exterior', 0, 0, { look, yaw: 0 });
    const m = e.npcModel;
    m.root.rotation.set(0, 0, 0);
    const joints = humanJoints(m);
    animateNPC(m, { pose: 'stand', walk: 0, t: 0 }, 0);
    m.root.updateMatrixWorld(true);
    const rig = rigRigid(m.root, joints, name);
    const runSpeed = e.T.speed * 0.6;
    const clips = humanClips(m, joints, [['Run', 'stand', runSpeed, false, TAU / (runSpeed * 3.4), true, 30], ['CombatIdle', 'arms', 0, false, TAU / 1.8, true, 8]]);
    // the club swing
    let st;
    clips.push(sampleClip('Attack', 0.6, joints, m.root, (t, dt, k) => {
      if (k === 0) st = { pose: 'arms', walk: 0, t: 0, talk: 0, look: 0 };
      animateNPC(m, st, dt);
      const windup = Math.max(0, 0.38 - t);
      if (windup > 0) m.arms[1].pivot.rotation.x = -2.4 + (0.38 - windup) * 6;
    }, { loop: false, fps: 30 }));
    await exportRig(cat, name, rig, clips, type === 'chief' ? 'Șeful Bandei, Gogu — boss of the Onion Cave' : 'Jar bandit of the Onion Cave', 'Run');
  }
  await exportNightPeople(cat);
}

// The night's people (systems/night.js): the three drunkards, the four risen voters of the PLM and
// the two ambulanțieri in pink of the black ambulance. Their gaits (drunk, zombie) are in every
// clip, as in the game.
const slug = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/\(.*\)/, '').trim().toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '');
async function exportNightPeople(cat) {
  const clip = (m, joints, name, dur, st0, fn = null, loop = true, fps = 24) => {
    let st;
    return sampleClip(name, dur, joints, m.root, (t, dt, k) => {
      if (k === 0) { st = { walk: 0, t: 0, phase: 0, talk: 0, look: 0, ...st0 }; m.body.position.y = 0; }
      animateNPC(m, st, dt);
      fn?.(t, st);
    }, { loop, fps });
  };
  const rig = (look, name) => {
    const m = buildNPC(look);
    const joints = humanJoints(m);
    animateNPC(m, { pose: 'stand', walk: 0, t: 0 }, 0);
    m.root.updateMatrixWorld(true);
    return { m, joints, rig: rigRigid(m.root, joints, name) };
  };
  // the drunkards: a bottle each, and the floor moving under them
  for (const D of NIGHT_LOOKS.drunks) {
    const name = 'drunkard_' + slug(D.name);
    const { m, joints, rig: r } = rig(D.look, name);
    const g = 'drunk';
    const clips = [
      clip(m, joints, 'Idle', TAU / 0.9 * 2, { pose: 'stand', gait: g }, null, true, 12),
      clip(m, joints, 'Walk', TAU / (1.25 * 3.4), { pose: 'stand', walk: 1.25, gait: g }),
      clip(m, joints, 'Stagger', TAU / (3.0 * 3.4), { pose: 'stand', walk: 3.0, gait: g }, null, true, 30),
      clip(m, joints, 'Talk', TAU, { pose: 'stand', talk: 1e9, gait: g }, null, true, 15),
      clip(m, joints, 'Attack', 0.6, { pose: 'stand', gait: g }, (t) => { const w = Math.max(0, 0.42 - t); if (w > 0) m.arms[1].pivot.rotation.x = -2.5 + (0.42 - w) * 6; }, false, 30),
    ];
    await exportRig(cat, name, r, clips, `${D.name} — one of the three drunkards of the night, thrown out of the inn at closing time, with his bottle. Clips: Idle, Walk, Stagger (the chase), Talk, Attack (the bottle)`, 'Stagger');
  }
  // the voters of the PLM: grey-green, sunken-eyed, arms out, rosette on the lapel; Rise comes out of the ground
  for (const Vt of NIGHT_LOOKS.voters) {
    const name = 'plm_voter_' + slug(Vt.name);
    const { m, joints, rig: r } = rig(Vt.look, name);
    const g = 'zombie';
    const clips = [
      clip(m, joints, 'Idle', TAU / 0.7 * 2, { pose: 'stand', gait: g }, null, true, 12),
      clip(m, joints, 'Walk', TAU / (1.35 * 3.4), { pose: 'stand', walk: 1.35, gait: g }),
      clip(m, joints, 'Bite', 0.9, { pose: 'stand', gait: g }, (t) => { const k = Math.min(1, t / 0.6); m.torso.rotation.x += k * 0.35; for (const a of m.arms) a.pivot.rotation.z *= 1 - k; }, false, 30),
      clip(m, joints, 'Rise', 2.2, { pose: 'stand', gait: g }, (t) => { m.body.position.y = Math.min(0, -1.8 + t * 0.85); for (const a of m.arms) a.pivot.rotation.x = -2.6; }, false, 24),
    ];
    m.body.position.y = 0;
    await exportRig(cat, name, r, clips, `${Vt.name} — a voter of the Partidul Liberal Muncitoresc, risen from the cemetery at night. Clips: Idle, Walk, Bite, Rise (up out of the ground: the Root bone starts 1.8 m down)`, 'Walk');
  }
  // the ambulanțieri in pink: arms out to catch you; they drive the black ambulance
  for (const D of NIGHT_LOOKS.doctors) {
    const name = (D.look.sex === 'f' ? 'ambulantiera_pink_' : 'ambulantier_pink_') + slug(D.name.split(' ').pop());
    const { m, joints, rig: r } = rig(D.look, name);
    const catchArms = () => { m.arms[0].pivot.rotation.x = -1.2; m.arms[1].pivot.rotation.x = -1.25; m.arms[0].elbow.rotation.x = -0.3; m.arms[1].elbow.rotation.x = -0.3; };
    const clips = [
      clip(m, joints, 'Idle', TAU / 0.9, { pose: 'stand' }, null, true, 12),
      clip(m, joints, 'Walk', TAU / (1.25 * 3.4), { pose: 'stand', walk: 1.25 }),
      clip(m, joints, 'Catch', TAU / (3.06 * 3.4), { pose: 'stand', walk: 3.06 }, catchArms, true, 30),
      clip(m, joints, 'Talk', TAU, { pose: 'stand', talk: 1e9 }, null, true, 15),
      clip(m, joints, 'Drive', TAU / 1.8, { pose: 'drive' }, null, true, 8),
      clip(m, joints, 'Sit', TAU / 1.8, { pose: 'sit' }, null, true, 8),
    ];
    await exportRig(cat, name, r, clips, `${D.name} — one of the two ambulanțieri in pink of the black ambulance, who come at night when nobody has called. Clips: Idle, Walk, Catch (running, arms out), Talk, Drive, Sit`, 'Catch');
  }
}

// ------------------------------------------------------------ animals
function clipsFrom(defs, joints, root) {
  return defs.map(([name, dur, fn, loop = true]) => sampleClip(name, dur, joints, root, fn, { loop }));
}

export async function exportCreatures() {
  log('creatures');
  const cat = 'creatures';
  // wolf, goose and the mutant vegetables use the game's own Enemy.animate()
  const enemy = (type, o = {}) => { const e = new Enemy('export-' + type, type, 'exterior', 0, 0, { yaw: 0, ...o }); e.root.rotation.set(0, 0, 0); return e; };
  const drive = (e, walk, aggro = false, windupFn = null) => (t, dt, k) => {
    if (k === 0) { e.anim = { t: 0, walk }; e.aggro = aggro; }
    e.anim.walk = walk; e.aggro = aggro; e.windup = windupFn ? windupFn(t) : 0;
    e.animate(dt);
  };

  {
    const e = enemy('wolf');
    const m = e.model;
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: m.head, name: 'Head', parent: 0 }, { obj: m.tail, name: 'Tail', parent: 0 },
      { obj: m.legs[0], name: 'Leg_FR', parent: 0 }, { obj: m.legs[1], name: 'Leg_FL', parent: 0 }, { obj: m.legs[2], name: 'Leg_BR', parent: 0 }, { obj: m.legs[3], name: 'Leg_BL', parent: 0 },
    ];
    drive(e, 0)(0, 0, 0);
    const rig = rigRigid(m.root, joints, 'wolf');
    const clips = clipsFrom([
      ['Idle', TAU / 3, drive(e, 0)], ['Walk', TAU, drive(e, 1.6)], ['Run', TAU, drive(e, 6)],
      ['Bite', 0.6, drive(e, 0, true, (t) => (t < 0.38 ? 0.38 - t : 0)), false],
    ], joints, m.root);
    await exportRig(cat, 'wolf', rig, clips, 'Grey wolf of the Great Forest', 'Run');
  }
  {
    const e = enemy('goose');
    const m = e.model;
    const neck = m.head; // the model calls its neck "head"
    const head = neck.children.find((c) => c.isGroup);
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: neck, name: 'Neck', parent: 0 }, { obj: head, name: 'Head', parent: 1 },
      { obj: m.wings[0], name: 'Wing_R', parent: 0 }, { obj: m.wings[1], name: 'Wing_L', parent: 0 },
      { obj: m.legs[0], name: 'Leg_R', parent: 0 }, { obj: m.legs[1], name: 'Leg_L', parent: 0 },
    ];
    drive(e, 0)(0, 0, 0);
    const rig = rigRigid(m.root, joints, 'goose');
    const clips = clipsFrom([
      ['Idle', TAU / 1.5, drive(e, 0)], ['Walk', TAU / 0.5, drive(e, 0.9)], ['Run', TAU / 2, drive(e, 4.4, true)], ['Angry', TAU / 6, drive(e, 0, true)],
    ], joints, m.root);
    await exportRig(cat, 'goose', rig, clips, 'The goose of the southern meadow. Feared.', 'Angry');
  }
  for (const [type, name, notes] of [['mutantPepper', 'mutant_pepper', 'Mutant pepper of the old factory'], ['mutantEggplant', 'mutant_eggplant', 'Mutant eggplant of the old factory'], ['mutantTomato', 'mutant_tomato', 'Mutant tomato of the Strategic Reserve']]) {
    const e = enemy(type);
    const m = e.model;
    const joints = [{ obj: m.body, name: 'Body', parent: -1 }, { obj: m.legs[0], name: 'Leg_R', parent: 0 }, { obj: m.legs[1], name: 'Leg_L', parent: 0 }];
    drive(e, 0)(0, 0, 0);
    const rig = rigRigid(m.root, joints, name);
    const clips = clipsFrom([['Idle', TAU / 4, drive(e, 0)], ['Hop', TAU, drive(e, 0.7)]], joints, m.root);
    await exportRig(cat, name, rig, clips, notes, 'Hop');
  }

  {
    // Regele Dovleac: body, two legs of vine, two arms of vine (the right one holds the Golden Ladle)
    const e = enemy('pumpkinKing');
    const m = e.model;
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: m.legs[0], name: 'Leg_R', parent: 0 }, { obj: m.legs[1], name: 'Leg_L', parent: 0 },
      { obj: m.arms[0], name: 'Arm_R', parent: 0 }, { obj: m.arms[1], name: 'Arm_L', parent: 0 },
    ];
    drive(e, 0)(0, 0, 0);
    const rig = rigRigid(m.root, joints, 'pumpkin_king');
    const clips = clipsFrom([
      ['Idle', TAU / 2, drive(e, 0)], ['Walk', TAU, drive(e, 0.6, true)],
      ['Strike', 0.9, drive(e, 0, true, (t) => (t < 0.38 ? 0.38 - t : 0)), false],
    ], joints, m.root);
    await exportRig(cat, 'pumpkin_king', rig, clips, 'Regele Dovleac, the Pumpkin King, lord of the mutant vegetables of the Strategic Reserve', 'Walk');
  }

  // chickens, dogs and Fulger the horse are animated inline in the game; same motion here
  {
    const m = chickenModel(0xf2eee4);
    const joints = [{ obj: m.body, name: 'Body', parent: -1 }, { obj: m.legs[0], name: 'Leg_R', parent: 0 }, { obj: m.legs[1], name: 'Leg_L', parent: 0 }];
    const rig = rigRigid(m.root, joints, 'chicken');
    const legs = (t, on) => { m.legs[0].rotation.x = on ? Math.sin(t * 16) * 0.6 : 0; m.legs[1].rotation.x = on ? -Math.sin(t * 16) * 0.6 : 0; };
    const clips = clipsFrom([
      ['Idle', 1, (t) => { legs(t, false); m.body.rotation.x = 0; }],
      ['Walk', TAU / 16 * 2, (t) => { legs(t, true); m.body.rotation.x = 0; }],
      ['Peck', TAU / 9, (t) => { legs(t, false); m.body.rotation.x = Math.sin(t * 9) > 0.3 ? 0.5 : 0; }],
    ], joints, m.root);
    await exportRig(cat, 'chicken', rig, clips, 'Chicken with places to be', 'Walk');
  }
  {
    const m = dogModel(0x8a6a4a);
    const joints = [{ obj: m.body, name: 'Body', parent: -1 }, { obj: m.head, name: 'Head', parent: 0 }, { obj: m.tail, name: 'Tail', parent: 0 }];
    const rig = rigRigid(m.root, joints, 'dog');
    const clips = clipsFrom([
      ['Idle', TAU / 4, (t) => { m.head.rotation.x = 0; m.body.position.y = 0.35; m.tail.rotation.y = Math.sin(t * 4) * 0.6; }],
      ['Excited', TAU / 16 * 2, (t) => { m.head.rotation.x = 0; m.body.position.y = 0.35; m.tail.rotation.y = Math.sin(t * 16) * 0.6; }],
      ['Bark', Math.PI / 2, (t) => { m.head.rotation.x = -0.3; m.body.position.y = 0.35 + Math.abs(Math.sin(t * 20)) * 0.05; m.tail.rotation.y = Math.sin(t * 16) * 0.6; }],
    ], joints, m.root);
    await exportRig(cat, 'dog', rig, clips, 'Village dog with opinions', 'Bark');
  }
  {
    const m = horseModel();
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: m.neck, name: 'Neck', parent: 0 }, { obj: m.head, name: 'Head', parent: 1 }, { obj: m.tail, name: 'Tail', parent: 0 },
      { obj: m.legs[0], name: 'Leg_FR', parent: 0 }, { obj: m.legs[1], name: 'Leg_FL', parent: 0 }, { obj: m.legs[2], name: 'Leg_BR', parent: 0 }, { obj: m.legs[3], name: 'Leg_BL', parent: 0 },
    ];
    const rig = rigRigid(m.root, joints, 'horse_fulger');
    const legs = (t, on) => m.legs.forEach((l, i) => { l.rotation.x = on ? Math.sin(t * 5.5 + (i === 0 || i === 3 ? 0 : Math.PI)) * 0.4 : 0; });
    const clips = clipsFrom([
      ['Idle', TAU / 0.6, (t) => { legs(t, false); m.neck.rotation.x = -0.6 + Math.sin(t * 0.6) * 0.15 + 0.2; m.tail.rotation.z = Math.sin(t * 2) * 0.25; }],
      ['Walk', TAU / 0.5, (t) => { legs(t, true); m.neck.rotation.x = -0.6 + Math.sin(t * 11) * 0.05; m.tail.rotation.z = Math.sin(t * 2) * 0.25; }],
    ], joints, m.root);
    await exportRig(cat, 'horse_fulger', rig, clips, 'Fulger, son of Fulger (the cart is in vehicles/)', 'Walk');
  }
  {
    // a rabid dog of the night (systems/night.js): the wolf's build, smaller, foaming, red-eyed; the
    // same motion as RabidDog.animate
    const [c, patch] = NIGHT_LOOKS.dogs[0];
    const m = wolfModel(c, { eyes: 0xff3a1a, eyeGlow: 0xb01a08, foam: true, muzzle: 0x2a2420, patch });
    m.root.scale.setScalar(0.78);
    const top = new THREE.Group();
    top.add(m.root);
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: m.head, name: 'Head', parent: 0 }, { obj: m.tail, name: 'Tail', parent: 0 },
      { obj: m.legs[0], name: 'Leg_FR', parent: 0 }, { obj: m.legs[1], name: 'Leg_FL', parent: 0 }, { obj: m.legs[2], name: 'Leg_BR', parent: 0 }, { obj: m.legs[3], name: 'Leg_BL', parent: 0 },
    ];
    const pose = (walk, bite = null) => (t) => {
      const ph = t * (walk > 3 ? 15 : 7), sw = walk > 0 ? (walk > 3 ? 0.75 : 0.35) : 0;
      m.legs.forEach((l, i) => { l.rotation.x = Math.sin(ph + (i % 2 ? Math.PI : 0) + (i > 1 ? Math.PI / 2 : 0)) * sw; });
      m.body.position.y = 0.62 + (walk > 3 ? Math.abs(Math.sin(ph)) * 0.07 : 0);
      m.tail.rotation.y = Math.sin(t * 9) * 0.15;
      m.tail.rotation.x = -0.45;
      m.head.rotation.x = bite && bite(t) ? 0.45 : Math.sin(t * 11) * 0.06 + 0.15;
    };
    pose(0)(0);
    const rig = rigRigid(top, joints, 'rabid_dog');
    const clips = clipsFrom([
      ['Idle', TAU / 1, pose(0)], ['Walk', TAU / 7 * 2, pose(1.6)], ['Run', TAU / 15 * 2, pose(6)],
      ['Bite', 0.6, pose(0, (t) => t < 0.3), false],
    ], joints, top);
    await exportRig(cat, 'rabid_dog', rig, clips, 'A rabid dog of the night: three of them come out of the dark, foaming, with red eyes. Mărsia\'s lead duct does them half as much again. Clips: Idle, Walk, Run, Bite', 'Run');
  }
  {
    // Aurica, Moș Iancu's hooded crow (entities/crow.js): flying, and on the ground
    const m = crowModel();
    const joints = [
      { obj: m.body, name: 'Body', parent: -1 }, { obj: m.head, name: 'Head', parent: 0 }, { obj: m.tail, name: 'Tail', parent: 0 },
      { obj: m.wings[0], name: 'Wing_R', parent: 0 }, { obj: m.wings[1], name: 'Wing_L', parent: 0 },
      { obj: m.legs[0], name: 'Leg_R', parent: 0 }, { obj: m.legs[1], name: 'Leg_L', parent: 0 },
    ];
    const fake = { m, t: 0, vel: new THREE.Vector3(), hop: 0 };
    const pose = (kind, hop = false) => (t) => { fake.t = t; fake.hop = hop ? Math.max(0, 0.25 - (t % 1.2)) : 0; Crow.prototype.pose.call(fake, kind, 0); };
    pose('perched')(0);
    const rig = rigRigid(m.root, joints, 'crow_aurica');
    const clips = clipsFrom([
      ['Fly', TAU / 19 * 2, pose('fly')], ['Perch', TAU / 0.9, pose('perched')], ['Hop', 1.2, pose('perched', true)],
    ], joints, m.root);
    await exportRig(cat, 'crow_aurica', rig, clips, 'Aurica, the hooded crow of Moș Iancu, who steals small shiny metal things for whoever feeds her. Clips: Fly (wings), Perch (wings folded, head turning), Hop', 'Fly');
  }
}

export function faceSheet() {
  // all villager faces side by side (they are 32×32 each)
  const n = faceCanvases.length;
  const c = makeCanvas(Math.max(1, n) * 32, 32);
  faceCanvases.forEach(([, fc], i) => c.getContext('2d').drawImage(fc, i * 32, 0));
  return c;
}
