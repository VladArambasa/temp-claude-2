// The region of Borcanu de Jos. +x is east, -z is north. Units are metres.
// Everything that more than one module needs to know about lives here.

export const WORLD = {
  half: 420,            // terrain extends to +/- this
  splatHalf: 400,       // painted ground texture covers +/- this
  waterLevel: -1.1,
};

// Roads: polylines. type: asphalt | dirt | mud | path
export const ROADS = [
  { id: 'main', name: 'Strada Principală', type: 'asphalt', w: 6.5, pts: [[0, 223.4], [0, 214], [0, 196], [0, 150], [0, 100], [0, 60], [0, 18], [0, -18], [0, -60], [0, -100], [0, -126]] },
  { id: 'east', name: 'Drumul Combinatului', type: 'asphalt', w: 5.5, pts: [[18, 0], [60, 2], [110, 8], [160, 22], [196, 33]] },
  { id: 'west', name: 'Ulița Mănăstirii', type: 'dirt', w: 4.5, pts: [[-18, 0], [-60, 2], [-110, -1], [-150, -8], [-172, -26], [-186, -46], [-196, -58]] },
  { id: 'trackA', name: 'Drumul Pădurii', type: 'dirt', w: 4, pts: [[0, -126], [3, -150], [4, -172], [-14, -205], [-52, -236], [-96, -258], [-128, -276], [-146, -285]] },
  { id: 'trackB', name: 'Poteca Pustnicului', type: 'path', w: 3, pts: [[4, -172], [36, -192], [70, -212], [100, -222], [140, -236], [182, -250], [198, -256]] },
  { id: 'trackC', name: 'Drumul spre Borcanu de Sus', type: 'dirt', w: 3.5, pts: [[-52, -236], [-92, -226], [-140, -222], [-176, -228]] },
  { id: 'laneSE', name: 'Ulița Prunilor', type: 'dirt', w: 3.5, pts: [[0, 72], [36, 74], [70, 84], [96, 98]] },
  { id: 'laneNW', name: 'Ulița Gardului', type: 'dirt', w: 3.5, pts: [[0, -62], [-40, -64], [-78, -68], [-100, -76]] },
  { id: 'cemetery', name: 'Drumul Cimitirului', type: 'path', w: 3, pts: [[14, -16], [30, -34], [50, -44], [58, -46]] },
  { id: 'mast', name: 'Poteca Antenei', type: 'path', w: 2.4, pts: [[0, -100], [40, -104], [80, -108], [112, -108]] },
  { id: 'view', name: 'Poteca Dealului', type: 'path', w: 2.4, pts: [[0, 100.5], [-40, 100.5], [-62, 99.5], [-76, 98]] },
  { id: 'sandu', name: 'The Twelve Metres', type: 'mud', w: 4, pts: [[3, -96], [16, -96]] },
  { id: 'factoryYard', name: 'Curtea Combinatului', type: 'path', w: 3, pts: [[196, 33], [204, 33.5], [209, 31]] },
  { id: 'factoryYard2', name: 'Curtea Combinatului', type: 'path', w: 2.6, pts: [[204, 33.5], [208, 43], [236, 45], [262, 47], [269, 47]] },
  { id: 'ceaunari', name: 'Tabăra Ceaunarilor', type: 'dirt', w: 3.2, pts: [[-139.4, -6], [-139.8, 2], [-140.4, 9.5]] },
  // the farm tracks along the top of the strip fields, each ending at a tower door
  { id: 'fasoleTrack', name: 'Drumul Fasolei', type: 'dirt', w: 3.0, pts: [[-61, 99.6], [-90, 108.4], [-130, 112.4], [-170, 113.4], [-186, 117], [-194, 126], [-195.6, 135], [-195.2, 140.6]] },
  { id: 'ciuperciTrack', name: 'Drumul Ciupercii', type: 'dirt', w: 3.0, pts: [[95, 97.5], [118, 106], [150, 108.4], [174, 109], [186, 113], [190, 124], [191, 133], [191, 140.4]] },
];

// ---------------------------------------------------------------- Tabăra Ceaunarilor
// The camp of the pot-makers' clan, on the flat meadow just south of Ulița
// Mănăstirii, half way between Borcanu de Jos and the monastery. x, z: the fire.
export const CEAUNARI = { x: -141, z: 20, rx: 22, rz: 15.5, cz: 19.5 };

// Yards that the meadow's stray bushes and trees must leave alone: [x0, z0, x1, z1]
export const KEEP_CLEAR = [
  [6.6, -72, 30.6, -50],          // Costel's yard, open to the street since the gate
  [43.5, 62.5, 58.5, 76],          // the PLM, on Ulița Prunilor (world/parties.js)
  [37.5, 79.5, 53.5, 91.5],        // the PNM, across the lane
  [46.5, 32.5, 72.5, 50.0],        // the Șapca, its forecourt and its yard (world/sapca.js)
  [-25, 149.5, -3.4, 174],         // Benzinăria lui Petrișor (world/benzinarie.js)
];
export function keepClear(x, z, pad = 0) {
  for (const [x0, z0, x1, z1] of KEEP_CLEAR) if (x > x0 - pad && x < x1 + pad && z > z0 - pad && z < z1 + pad) return true;
  return false;
}

// Nea Tache's barrel, behind his house by the disputed fence: rubbish burns in it
// every night between one and half past three, until somebody calls it in.
export const TRASH_FIRE = { x: -38, z: -87.2 };
export function inCeaunari(x, z, pad = 0) {
  return Math.hypot((x - CEAUNARI.x) / (CEAUNARI.rx + pad), (z - CEAUNARI.cz) / (CEAUNARI.rz + pad)) < 1;
}

export const SQUARE = { x: 0, z: 0, half: 19 };

// ---------------------------------------------------------------- the two towers
// West of the western strip fields stands the tower of the Bean Zacuscari, east of the
// eastern fields the tower of the Mushroom Zacuscari. Both doors face north, towards
// the farm tracks that lead to them. Neither may be taller than Bloc A1 (11.7 m to its
// roof): the Primărie said so, and for once both towers obeyed.
export const TOWERS = {
  fasole: { x: -196, z: 146, rot: Math.PI, door: [-194.65, 143.2], name: 'Turnul Fasolei' },
  ciuperci: { x: 191, z: 146, rot: Math.PI, door: [191, 143.0], name: 'Turnul Ciupercii' },
};
export const TOWER_MAX_H = 11.4;

// ---------------------------------------------------------------- Borcanu de Sus
// The village on its shelf of rock above the forest: centre, height of the
// shelf, radius of its level part. Cliffs on the valley side, mountain behind.
export const SUS = { x: -246, z: -268, y: 34, flat: 39 };
const DEG = Math.PI / 180;
export function susAt(lx, lz) { return [SUS.x + lx, SUS.z + lz]; }                // village-local → world
export function susPolar(aDeg, r) { return [SUS.x + r * Math.cos(aDeg * DEG), SUS.z + r * Math.sin(aDeg * DEG)]; }
// the ring street round the church, and the street to the top of the road
export const SUS_RING = 12.5;
// The terrain is drawn at 1 m resolution here (cliff road, terrace, village).
export const SUS_PATCH = { x0: -292, x1: -144, z0: -312, z1: -188, step: 1 };

// The makeshift road (Drumul Provizoriu, 1998). It leaves the old road before
// the 1994 landslide, follows the foot of the cliff on the south side to a
// turning terrace made of landslide rubble, then climbs once round the cliff
// face to the top. Points are [x, z, y]; y = null follows the (smoothed) ground.
export const MAKESHIFT_TERRACE = { x: -262, z: -207, r: 7, y: 14, turn: 7 };
export const MAKESHIFT = (() => {
  const pts = [];
  for (const [x, z] of [[-150, -224], [-163, -217.5], [-180, -211], [-198, -205.5], [-216, -201.5], [-234, -199.5], [-248, -199], [-256, -200]]) pts.push([x, z, null]);
  // half way round the terrace
  const T = MAKESHIFT_TERRACE;
  for (let a = 90; a <= 270; a += 15) pts.push([T.x + T.turn * Math.cos(a * DEG), T.z + T.turn * Math.sin(a * DEG), T.y]);
  // round the cliff face: radius follows the height of the cliff
  const prof = [[14, 56.3], [18, 53.5], [22, 51], [26, 48.6], [30, 46.2], [34, 41.5]];
  const rFor = (y) => { for (let i = 0; i < prof.length - 1; i++) if (y <= prof[i + 1][0]) { const k = (y - prof[i][0]) / (prof[i + 1][0] - prof[i][0]); return prof[i][1] + (prof[i + 1][1] - prof[i][1]) * k; } return prof[prof.length - 1][1]; };
  const N = 44;
  for (let i = 0; i <= N; i++) {
    const u = i / N, a = 106.5 - 102.5 * u, y = T.y + (SUS.y - T.y) * u;
    const [x, z] = susPolar(a, rFor(y));
    pts.push([x, z, y]);
  }
  return pts;
})();
export const MAKESHIFT_TOP = MAKESHIFT[MAKESHIFT.length - 1];

// ---------------------------------------------------------------- Combinatul Abandonat
// The factory stands on the valley floor, at the level of the village, on a pad
// levelled into the foot of the eastern mountain. Behind it the mountain is a
// quarry: benches eight metres high, stepping up the rock until they meet the
// slope. In the first face, at the level of the yard, the door of the Strategic
// Jar Reserve.
export const QUARRY = {
  pad: { x0: 196, x1: 270, z0: -2, z1: 100, y: 0.35 },   // the levelled yard (and the quarry floor)
  step: 8, face: 2, bench: 4, benches: 6, rock: 2.5,      // eight-metre benches, four metres wide, faces at 76 degrees
  vault: { x: 270, z: 47 },                               // the door in the first face, facing west
};
export const QUARRY_EARTH = { x0: 180, x1: 360, z0: -60, z1: 160 };    // where the excavation can reach
export const QUARRY_PATCH = { x0: 244, x1: 332, z0: -24, z1: 124, step: 2 };   // fine terrain (2 m, every face on a grid line)
export const FACTORY_POND = { x: 246, z: 81, rx: 13, rz: 9 };          // the settling basin

// Borcanu de Sus streets (village-local coordinates turned into world ones)
const ringPts = () => { const out = []; for (let a = 0; a <= 360; a += 7.5) out.push(susPolar(a, SUS_RING)); return out; };

// Borcanu de Jos as the telephone sees it: the village and its lanes, from the mansion and the
// north end of the main road to the bus station, from the school to the cemetery. The Primărie's
// own little relay covers this much and not a metre more; the rest of the valley needs the
// Antena Mare (systems/phone.js). josK: 0 in the middle, 1 at the edge.
export const JOS_AREA = { x: 0, z: 20, rx: 120, rz: 150 };
export function josK(x, z) { return Math.hypot((x - JOS_AREA.x) / JOS_AREA.rx, (z - JOS_AREA.z) / JOS_AREA.rz); }
export function inJos(x, z) { return josK(x, z) < 1; }

// ---------------------------------------------------------------- Tunelul Borcanu
// South of the bridge the road to the town goes into the mountain: the tunnel of 1974. Its mouth
// faces north, at the end of a short cutting between two retaining walls (world/tunnel.js). It was
// emptied of its last collapse the Monday before you came, and it collapsed again behind your bus.
//   z: the face of the portal · y: the road (the deck of the bridge) · half/spring/rise: the opening
//   (walls to `spring`, then an elliptic vault `rise` higher) · top: the headwall above the road ·
//   head: half its width · thick: its depth · cutZ: where the cutting begins · wallX: the inner face
//   of the retaining walls · foot: half the width of the ground cut away under the mountain, as far
//   as voidZ (the hill over it is drawn again by a lid: terrain.js)
export const TUNNEL = { x: 0, z: 226, y: 1.09, half: 3.7, spring: 2.4, rise: 3.2, top: 9.6, head: 7.2, thick: 1.2, cutZ: 216.5, wallX: 5, foot: 4, voidZ: 249 };
export const TUNNEL_PATCH = { x0: -24, x1: 24, z0: 212, z1: 252, step: 1 };     // fine terrain (1 m) round the mouth
export const TUNNEL_LID = { x0: -5, x1: 5, z0: 226, z1: 250 };
// the bridge and the cutting, where the edge of the map lets you walk up to the mouth (entities/player.js)
export function inTunnelCut(x, z) { return Math.abs(x) < TUNNEL.wallX && z > 200 && z < TUNNEL.z + 1; }
// the ground round the tunnel, which nothing else may plant or build on
export function inTunnelZone(x, z, pad = 0) { return Math.abs(x) < 11 + pad && z > TUNNEL.cutZ - 4 - pad && z < TUNNEL_PATCH.z1 + pad; }

// Terminus of the Rodac Trac in Borcanu de Jos: a loop round an island south of the old bus stop.
export const AUTOGARA = { x: 19, z: 152, r: 11 };
const loopPts = () => { const out = []; for (let a = 0; a <= 360; a += 7.5) out.push([AUTOGARA.x + AUTOGARA.r * Math.cos(a * DEG), AUTOGARA.z + AUTOGARA.r * Math.sin(a * DEG)]); return out; };

ROADS.push(
  { id: 'makeshift', name: 'Drumul Provizoriu', type: 'gravel', w: 4.8, pts: MAKESHIFT.map(([x, z]) => [x, z]) },
  { id: 'susStreet', name: 'Strada Mare (Borcanu de Sus)', type: 'gravel', w: 5.6, pts: [susAt(13, 0), susAt(30, 0), susAt(37, 0.4), susAt(40.4, 2.4), [MAKESHIFT_TOP[0], MAKESHIFT_TOP[1]]] },
  { id: 'susRing', name: 'Piața Bisericii', type: 'gravel', w: 5.4, pts: ringPts() },
  { id: 'treeBypass', name: 'Ocolul Copacului', type: 'dirt', w: 3.6, pts: [[3, -150], [8.2, -155.5], [9.6, -162.5], [7, -169], [4, -172]] },
  { id: 'autogara', name: 'Autogara Rodac Trac', type: 'asphalt', w: 6.2, pts: loopPts() },
  { id: 'autogaraIn', name: 'Autogara Rodac Trac', type: 'asphalt', w: 5.5, pts: [[0, 129], [5, 135.5], [12, 140], [19, 141]] },
  { id: 'autogaraOut', name: 'Autogara Rodac Trac', type: 'asphalt', w: 5.5, pts: [[8, 152], [7.2, 145], [4.6, 139], [2, 133]] },
  // tracks that were not on the map before Taxi Caxi needed them: to the Ocolul Silvic, to
  // the broken bridge between the strip fields, and the old road to the lost bus
  { id: 'ocolDrive', name: 'Aleea Ocolului', type: 'dirt', w: 3.4, pts: [[0, -121], [-10, -125.5], [-21, -130.5], [-24, -132]] },
  { id: 'podului', name: 'Drumul Podului', type: 'dirt', w: 3.4, pts: [[-151.2, 112.95], [-151.6, 150], [-151.2, 193]] },
  { id: 'lostBus', name: 'Drumul Vechi', type: 'dirt', w: 3.4, pts: [[140, -236], [150, -204], [158, -190], [163, -177]] },
  // the stand of Taxi Caxi, beside the church, out onto the square
  { id: 'taxiStand', name: 'Stația Taxi Caxi', type: 'gravel', w: 2.5, pts: [[8.0, -27.9], [8.0, -19.4]] },
  // the Mayor's new road to his wife's shop (world/sapca.js): the only asphalt laid since 1989
  { id: 'sapca', name: 'Aleea Prosperității', type: 'asphalt', w: 5.5, pts: [[52, 2.5], [52, 24], [47, 36], [41, 50], [40, 64], [40.5, 75.3]] },
  // from the gate of the monastery round its south wall, up to the old tunnel (world/plateau.js)
  { id: 'tunelPath', name: 'Poteca Tunelului', type: 'path', w: 2.2, pts: [[-196, -57], [-197.5, -43.5], [-212, -39.5], [-232, -40], [-249, -44], [-259, -53], [-265, -61], [-267.5, -65.6]] },
);

// Painted ground zones. kind: field_* | garden | yard | cemetery | concrete | orchard | mud | sand
export const ZONES = [
  // strip fields south-west (between village and river)
  ...[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => ({ kind: ['field_plow', 'field_wheat', 'field_corn', 'field_potato', 'field_sunflower', 'field_plow', 'field_wheat', 'field_fallow', 'field_corn'][i], rect: [-62 - (i + 1) * 13, 118, -62 - i * 13, 186] })),
  // strip fields south-east
  ...[0, 1, 2, 3, 4].map((i) => ({ kind: ['field_potato', 'field_sunflower', 'field_wheat', 'field_plow', 'field_corn'][i], rect: [104 + i * 14, 112, 104 + (i + 1) * 14, 186] })),
  { kind: 'orchard', rect: [36, 92, 98, 150] },
  { kind: 'cemetery', rect: [52, -66, 92, -32] },   // (four metres short of the mayor's back fence: the dead do not share a fence)
  { kind: 'concrete', rect: [198, 0, 268, 98] },
  { kind: 'garden', rect: [-59, 47, -37, 73] },     // Doamna Floarea's garden of terrible discipline
  { kind: 'mud', rect: [231, 70.5, 261, 91.5] },    // the shore of the settling basin
];

// Locations shown on the map once discovered.
export const LOCATIONS = [
  { id: 'borcanu', name: 'Borcanu de Jos', x: 0, z: 10, r: 70, kind: 'village' },
  { id: 'monastery', name: 'Mănăstirea Sfântului Borcan', x: -214, z: -68, r: 45, kind: 'monastery' },
  { id: 'forest', name: 'Pădurea Mare', x: 20, z: -205, r: 85, kind: 'forest' },
  { id: 'factory', name: 'Combinatul Abandonat', x: 246, z: 48, r: 60, kind: 'factory' },
  { id: 'cave', name: 'Peștera Cepei', x: -148, z: -286, r: 22, kind: 'cave' },
  { id: 'sus', name: 'Borcanu de Sus', x: -246, z: -268, r: 44, kind: 'village' },
  { id: 'cemetery', name: 'Cimitirul', x: 72, z: -49, r: 22, kind: 'minor' },
  { id: 'hermit', name: 'Tabăra Pustnicului', x: 88, z: -224, r: 18, kind: 'minor' },
  { id: 'ocol', name: 'Ocolul Silvic', x: -30, z: -136, r: 16, kind: 'minor' },
  { id: 'mast', name: 'Antena Mare', x: 122, z: -110, r: 18, kind: 'minor' },
  { id: 'waterfall', name: 'Cascada Zeamă', x: 206, z: -262, r: 18, kind: 'minor' },
  { id: 'bridge', name: 'Podul cel Bun', x: 0, z: 205, r: 16, kind: 'minor' },
  { id: 'brokenbridge', name: 'Podul în Reparații', x: -150, z: 205, r: 16, kind: 'minor' },
  { id: 'viewpoint', name: 'Masa de pe Deal', x: -82, z: 98, r: 12, kind: 'minor' },
  { id: 'bus', name: 'Autobuzul Pierdut', x: 168, z: -168, r: 14, kind: 'minor' },
  { id: 'shrine', name: 'Altarul Vinetei', x: -236, z: -176, r: 10, kind: 'minor', secret: true },
  { id: 'autogara', name: 'Autogara Rodac Trac', x: 19, z: 152, r: 15, kind: 'minor' },
  { id: 'makeshift', name: 'Drumul Provizoriu', x: -262, z: -207, r: 16, kind: 'minor' },
  { id: 'school', name: 'Școala Gimnazială', x: -112, z: -17, r: 16, kind: 'minor' },
  { id: 'ceaunari', name: 'Tabăra Ceaunarilor', x: -141, z: 19, r: 22, kind: 'minor' },
  { id: 'quarry', name: 'Cariera Combinatului', x: 276, z: 48, r: 22, kind: 'minor' },
  { id: 'turnFasole', name: 'Turnul Fasolei', x: -196, z: 146, r: 18, kind: 'minor' },
  { id: 'turnCiuperci', name: 'Turnul Ciupercii', x: 191, z: 146, r: 18, kind: 'minor' },
  { id: 'sapca', name: 'Șapca', x: 57, z: 41, r: 14, kind: 'minor' },
  { id: 'benzinarie', name: 'Benzinăria lui Petrișor', x: -13, z: 161.5, r: 14, kind: 'minor' },
  { id: 'tunelIuga', name: 'Tunelul Vechi', x: -270, z: -66, r: 9, kind: 'minor', secret: true },
  { id: 'platou', name: 'Platoul Iugăi', x: -356, z: -68, r: 40, kind: 'village', secret: true },
];

// ---------------------------------------------------------------- the plateau of Mădălina Iuga
// A hidden meadow in a cirque of the western mountains, behind the monastery: an ellipse of level
// ground (rx, rz) at height y, the mountain round it cut back into a ring of ridges (rim: how far
// the slope runs from the floor up to the ridge). It is reached only through the old tunnel: one
// portal in the slope behind the monastery (east), the other at the foot of the cirque's eastern
// wall (world/plateau.js). Fine terrain (2 m) over it.
export const IUGA = { x: -356, z: -68, rx: 30, rz: 36, y: 64, rim: 16, ridge: 26 };
export const IUGA_PATCH = { x0: -400, x1: -308, z0: -120, z1: -16, step: 2 };
// how far out of the floor's ellipse (0 at its edge, in metres, roughly)
export function iugaOut(x, z) { return (Math.hypot((x - IUGA.x) / IUGA.rx, (z - IUGA.z) / IUGA.rz) - 1) * 33; }
// the floor and the foot of its walls: walkable, whatever the edge of the map says
export function onIugaPlateau(x, z) { return iugaOut(x, z) < 1.5; }
// the ground the plateau takes (nothing else plants or builds there)
export function inIugaZone(x, z, pad = 0) { return iugaOut(x, z) < IUGA.rim + 30 + pad && x < -300; }
// the two mouths of the old tunnel: where you stand to go in, and where you come out
export const IUGA_TUNNEL = {
  east: { x: -270.5, z: -66.5, out: { x: -266.6, z: -66.2, yaw: Math.PI / 2 }, face: Math.PI / 2 },      // behind the monastery, facing east
  west: { x: -323.2, z: -68, out: { x: -327.4, z: -68, yaw: -Math.PI / 2 }, face: -Math.PI / 2 },        // in the cirque, facing west
};

// River centre line
export function riverZ(x) { return 205 + 6 * Math.sin(x / 60) + 3 * Math.sin(x / 23 + 1); }

// Borcanu de Sus sits on its shelf right against the northern edge of the map: the whole
// shelf is walkable (Mărsia's workshop is at the back of it), whatever the edge says.
export function onSusShelf(x, z) { return Math.hypot(x - SUS.x, z - SUS.z) < SUS.flat + 3; }

// Outer boundary: >0 means outside the walkable region.
export function boundaryDist(x, z) {
  const dW = -x - 292, dE = x - 292, dN = -z - 306, dS = z - 232;
  return Math.max(dW, dE, dN, dS);
}

export function distToSegment(px, pz, ax, az, bx, bz) {
  const dx = bx - ax, dz = bz - az;
  const l2 = dx * dx + dz * dz;
  let t = l2 > 0 ? ((px - ax) * dx + (pz - az) * dz) / l2 : 0;
  t = t < 0 ? 0 : t > 1 ? 1 : t;
  const qx = ax + dx * t, qz = az + dz * t;
  return Math.hypot(px - qx, pz - qz);
}

export function roadAt(x, z) {
  let best = null, bd = Infinity;
  for (const r of ROADS) {
    for (let i = 0; i < r.pts.length - 1; i++) {
      const [ax, az] = r.pts[i], [bx, bz] = r.pts[i + 1];
      if (Math.min(ax, bx) - 8 > x || Math.max(ax, bx) + 8 < x || Math.min(az, bz) - 8 > z || Math.max(az, bz) + 8 < z) continue;
      const d = distToSegment(x, z, ax, az, bx, bz);
      if (d < r.w / 2 && d < bd) { bd = d; best = r; }
    }
  }
  return best;
}
