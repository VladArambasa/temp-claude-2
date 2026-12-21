// Static models: buildings, props, vehicles, furniture, nature and items.
import * as THREE from 'three';
import { G } from '/src/game.js';
import * as P from '/src/world/props.js';
import * as F from '/src/world/furniture.js';
import * as V from '/src/world/village.js';
import { buildPropGroup } from '/src/world/propgroup.js';
import { campfire } from '/src/world/forest.js';
import * as C from '/src/world/civic.js';
import * as S from '/src/world/sus.js';
import * as CE from '/src/world/ceaunari.js';
import { streetPole, numberPlate } from '/src/world/streets.js';
import { SANTIER_EXPORTS } from '/src/world/santier.js';
import { TOWER_EXPORTS } from '/src/world/turnuri.js';
import { PROTEST_EXPORTS } from '/src/world/protest.js';
import { PIATA_EXPORTS } from '/src/world/piata.js';
import { PARTY_EXPORTS } from '/src/world/parties.js';
import { STREET_EXPORTS } from '/src/world/streetLights.js';
import { TUNNEL_EXPORTS, ruleSign } from '/src/world/tunnel.js';
import { SAPCA_EXPORTS } from '/src/world/sapca.js';
import { PLATEAU_EXPORTS } from '/src/world/plateau.js';
import { TEMPLE_EXPORTS } from '/src/world/onionTemple.js';
import { BENZ_EXPORTS } from '/src/world/benzinarie.js';
import { BIKES, BIKE_DIMS, bikeFrame } from '/src/entities/bikes.js';
import { daciaBody } from '/src/entities/dacia.js';
import { carLook } from '/src/entities/car.js';
import { CARS } from '/src/data/cars.js';
import { engineBlock } from '/src/systems/benzinarie.js';
import { relayCabinet } from '/src/world/forest.js';
import { BUS, busFront, busRear, busBellows, busWheel, busDoorLeaf, busDest, busLights } from '/src/world/busModel.js';
import { TAXI, taxiBody, taxiWheel, taxiStandSign } from '/src/world/taxiModel.js';
import { SERVICE_CARS } from '/src/world/serviceModels.js';
import { CHILII } from '/src/world/monastery.js';
import { cauldronModel } from '/src/world/hooks.js';
import { Cell } from '/src/world/cells.js';
import { Vegetation } from '/src/world/vegetation.js';
import { ITEMS } from '/src/data/items.js';
import { itemMesh } from '/src/world/itemModels.js';
import { RNG } from '/src/engine/rng.js';
import {
  cloneForExport, repackSigns, resetSignAtlas, toGLB, save, manifest, countTris, bounds, log, thumbnail, addThumb, stdMat,
} from './util.js';
import { rigRigid, sampleClip, exportRig, NUYA_BEAT, TRIKE_TURN } from './characters.js';

const TAU = Math.PI * 2;

const PI = Math.PI;
const NO_VEG = { tree() {}, grass() {}, bush() {} };      // for builders that would plant something

// Build with the game's own builder code into a free-standing group.
function build(fn, opts = {}) {
  resetSignAtlas();
  return buildPropGroup((W) => fn(W), opts);
}

export async function exportObject(category, name, obj, { notes = '', animations = [], thumb = {} } = {}) {
  const root = obj.isExportReady ? obj : cloneForExport(obj);
  if (!root) { log('  (empty)', category, name); return; }
  root.name = name;
  repackSigns(root);
  const ab = await toGLB(root, animations);
  const path = `models/${category}/${name}.glb`;
  const bytes = await save(path, ab);
  const b = bounds(root);
  const s = b.getSize(new THREE.Vector3());
  manifest.push({
    file: path, category, name, triangles: countTris(root), kb: Math.round(bytes / 1024),
    size_m: `${s.x.toFixed(2)} x ${s.y.toFixed(2)} x ${s.z.toFixed(2)}`, animations: animations.map((a) => a.name).join(' '), notes,
  });
  try {
    const { canvas } = await thumbnail(ab, thumb);
    addThumb(category, name, canvas);
  } catch (e) {
    log('  !! could not load back', path, e.message);
    manifest[manifest.length - 1].notes += ' [LOAD-BACK FAILED]';
  }
}

// ------------------------------------------------------------ buildings
export async function exportBuildings() {
  log('buildings');
  const cat = 'buildings';
  // the houses of the village, exactly as their lots define them
  const rng = new RNG(7);
  for (const L of V.LOTS) {
    if (!L.house) continue;
    const H = L.house;
    const g = build((W) => P.house(W, { ...H, door: { side: 'front', at: H.w / 2 - 1.6 }, windows: { front: 3, back: 2, left: 1, right: 1 }, shutters: rng.chance(0.4) ? rng.pick([0x3a6aa0, 0x6a8a4a, 0x8a5a30]) : null }));
    await exportObject(cat, `house_${L.id}`, g, { notes: `Village house (lot "${L.id}")` });
  }
  const specials = [
    ['tavern_hanul_borcanul_de_aur', (W) => V.tavern(W), 'Inn with terrace, neon sign and beer crates'],
    ['shop_magazin_mixt', (W) => V.magazin(W), 'General store with freezer and plastic furniture'],
    ['town_hall_primaria', (W) => V.primarie(W), 'Town hall with balcony and flags'],
    ['block_of_flats_bloc_a1', (W) => V.bloc(W), 'Four-storey block with improvised balconies'],
    ['culture_house_camin_cultural', (W) => V.camin(W), 'Socialist culture house with portico'],
    ['village_church', (W) => V.churchBody(W), 'Church with bell tower (door faces +Z)'],
    ['mansion_of_domnul_sandu', (W) => V.mansionBody(W), 'Palace with columns and golden lions'],
    ['dr_ceapa_tower', (W) => V.ceapaTower(W), 'Stone tower with satellite dishes'],
    ['costel_tyre_garage', (W) => V.garage(W), 'Tyre shop with its yard clutter (the Dacia on blocks is in vehicles/)'],
    ['ceaunari_forge', (W) => CE.forge(W, W.cell), 'The forge of the Ceaunari: lean-to, hearth, bellows, anvil, sand moulds and finished pots'],
    ['unfinished_brick_house', (W) => V.unfinishedHouse(W, false), 'Two floors started, rebar included'],
    ['unfinished_brick_house_2', (W) => V.unfinishedHouse(W, true), 'Ground floor only'],
    ['newspaper_kiosk', (W) => V.kiosk(W), 'Kiosk: newspapers, cigarettes, seeds'],
    ['generator_shed', (W) => V.generatorShed(W), 'The communal generator of 1981'],
    ['monastery_archive', (W) => P.house(W, { w: 13, d: 7, h: 3.0, wall: 0xf2efe6, band: 0x8a2a2a, roof: 'roofTiles', roofColor: 0x7a4a32, gableWood: true, door: { side: 'front', at: 0 }, windows: { front: 2, back: 0, left: 1, right: 1 }, chimney: false, dish: false, lit: 0.8, shutters: 0x5a3a2a }), 'Monastery building (archive)'],
    ['monastery_refectory', (W) => P.house(W, { w: 15, d: 7.5, h: 3.0, wall: 0xf2efe6, band: 0x8a2a2a, roof: 'roofTiles', roofColor: 0x7a4a32, gableWood: true, door: { side: 'front', at: 0 }, windows: { front: 3, back: 2, left: 1, right: 1 }, porch: { side: 'front', depth: 2.0 }, chimney: true, dish: false, lit: 0.8, shutters: 0x5a3a2a }), 'Monastery building with porch (refectory)'],
    ['monastery_chilii', (W) => { P.house(W, { w: CHILII.w, d: CHILII.d, h: 3.0, wall: 0xf2efe6, band: 0x8a2a2a, roof: 'roofTiles', roofColor: 0x7a4a32, gableWood: true, door: { side: 'front', at: 0 }, windows: { front: 4, back: 0, left: 1, right: 1 }, chimney: true, dish: false, lit: 0.8, shutters: 0x5a3a2a }); P.signAt(W, 'CHILIILE', 'monastery', 1.5, 0.36, 0, 2.86, CHILII.d / 2 + 0.03, { px: 48, back: false }); }, 'The long house of the monks\' cells behind the monastery church (one door, a wide corridor inside: interiors/monastery_chilii.glb)'],
    ['shed', (W) => P.shed(W, {}), 'Garden shed'],
    ['stable', (W) => P.shed(W, { w: 6, d: 4, h: 2.6, color: 0x7a5a3a, roof: 'tiles', roofColor: 0xc07050 }), 'Stable'],
    ['outhouse', (W) => P.outhouse(W), 'The outdoor toilet'],
    ['chicken_coop', (W) => P.coop(W), 'Chicken coop'],
    ['bus_stop_shelter', (W) => P.busStop(W), 'Rural bus stop'],
    ['water_tower', (W) => P.waterTower(W), 'Factory water tower'],
    ['radio_mast', (W) => P.radioMast(W), 'Radio mast'],
    ['transformer', (W) => P.transformer(W), 'Electrical transformer'],
    ['police_post', (W) => C.policeBody(W), 'The police post of Borcanu de Jos (its cell of fence wire is in interiors/police.glb)'],
    ['school', (W) => C.schoolBody(W), 'Școala Gimnazială «Ion Borcănescu»: one classroom, a bell'],
    ['bank_cor', (W) => C.bankBody(W), 'Bank-Cor, the bank whose clerks sing (glass front, broken cash machine)'],
    ['church_borcanu_de_sus', (W) => S.churchSus(W), 'The church of Borcanu de Sus, whose tower is one and a half metres taller than the one down the valley'],
    ['townhall_borcanu_de_sus', (W) => S.townhallSus(W, NO_VEG), 'The townhall of Borcanu de Sus, abandoned since 1994: boarded windows, rusted sign, a birch in the gutter'],
    ['clinic_dispensar_uman', (W) => S.clinicSus(W), 'The small clinic of Borcanu de Sus, with the bench and the nurse\'s bicycle'],
  ];
  for (const [name, fn, notes] of specials) { try { await exportObject(cat, name, build(fn), { notes }); } catch (e) { log('  !! building failed', name, e.message); } }
  // the two towers of the Zacuscari, Mărsia's workshop, the two parties on Ulița Prunilor and the tunnel
  for (const [name, fn, notes] of [...TOWER_EXPORTS.buildings, ...SANTIER_EXPORTS.buildings, ...PIATA_EXPORTS.buildings, ...PARTY_EXPORTS.buildings, ...TUNNEL_EXPORTS.buildings, ...SAPCA_EXPORTS.buildings, ...PLATEAU_EXPORTS.buildings, ...BENZ_EXPORTS.buildings]) {
    try { await exportObject(cat, name, build(fn, { keepCellGroup: true }), { notes }); } catch (e) { log('  !! building failed', name, e.message); }
  }
}

// ------------------------------------------------------------ props
export async function exportProps() {
  log('props');
  const cat = 'props';
  const fence = (style, o = {}) => (W) => P.fence(W, [[-2.2, 0], [2.2, 0]], style, o);
  const list = [
    ['fence_boards', fence('boards'), 'Board fence section, 4.4 m'],
    ['fence_picket', fence('picket', { color: 0xe8e8e0 }), 'Picket fence section, 4.4 m'],
    ['fence_wattle', fence('wattle'), 'Woven branch fence section, 4.4 m'],
    ['fence_wire', fence('wire'), 'Wire mesh fence section, 4.4 m'],
    ['fence_metal', fence('metal', { color: 0x5a7a9a }), 'Painted metal sheet fence section, 4.4 m'],
    ['fence_concrete', fence('concrete'), 'Concrete fence section, 4.4 m'],
    ['gate_carved_wooden', (W) => P.bigGate(W, 4.4), 'Carved wooden gate with a little roof'],
    ['gate_metal', (W) => P.simpleGate(W, 3.6), 'Metal yard gate'],
    ['well', (W) => P.well(W, {}), 'Well with roof and crank'],
    ['well_tin_roof', (W) => P.well(W, { roof: 'tin', roofColor: 0x5a7a9a }), 'Well with a tin roof'],
    ['sweep_well_cumpana', (W) => P.sweepWell(W), 'Sweep well (cumpănă)'],
    ['bench', (W) => P.bench(W), 'Bench'],
    ['table', (W) => P.table(W), 'Garden table'],
    ['plastic_chair', (W) => P.plasticChair(W), 'Plastic chair'],
    ['plastic_table_umbrella', (W) => P.plasticTable(W, { umbrella: 0xc83a2a }), 'Plastic table with umbrella'],
    ['barrel', (W) => P.barrel(W), 'Barrel'],
    ['barrel_blue', (W) => P.barrel(W, { color: 0x3a5a8a }), 'Barrel (blue)'],
    ['crate', (W) => P.crate(W), 'Wooden crate'],
    ['sack', (W) => P.sack(W), 'Sack'],
    ['jar_prop', (W) => P.jarProp(W, 0, 0, 0), 'Jar of zacuscă (scenery)'],
    ['demijohn_damigeana', (W) => P.damigeana(W), 'Demijohn'],
    ['woodpile', (W) => P.woodpile(W, { w: 2.5, h: 1.4 }), 'Woodpile'],
    ['haystack', (W) => P.haystack(W, {}), 'Haystack'],
    ['wayside_cross_troita', (W) => P.troita(W), 'Roadside cross with a small roof'],
    ['scarecrow', (W) => P.scarecrow(W), 'Scarecrow'],
    ['laundry_line', (W) => P.laundryLine(W, 5), 'Laundry line with washing'],
    ['tyre_stack', (W) => P.tireStack(W, 4), 'Stack of tyres'],
    ['brick_pile', (W) => P.brickPile(W), 'Pile of bricks'],
    ['bathtub_trough', (W) => P.trough(W), 'Old bathtub used as a trough'],
    ['beehive', (W) => P.beehive(W), 'Beehive'],
    ['tombstone', (W) => P.tombstone(W, {}), 'Tombstone'],
    ['tombstone_cross', (W) => P.tombstone(W, { cross: true }), 'Grave cross'],
    ['rock', (W) => P.rock(W, {}), 'Rock'],
    ['log', (W) => P.log(W, {}), 'Log'],
    ['stump', (W) => P.stump(W), 'Tree stump'],
    ['electric_pole_lamp', (W) => P.pole(W, { lamp: true }), 'Wooden electricity pole with street lamp'],
    ['electric_pole', (W) => P.pole(W, { lamp: false }), 'Wooden electricity pole'],
    ['satellite_dish', (W) => P.satelliteDish(W, 0, 0, 0), 'Satellite dish'],
    ['doghouse', (W) => P.doghouse(W), 'Doghouse'],
    ['grapevine_pergola', (W) => P.pergola(W, 4, 3.5), 'Grapevine arbour'],
    ['notice_board', (W) => P.noticeBoard(W), 'Village notice board'],
    ['statue_ion_borcanescu', (W) => P.statue(W), 'Statue of Ion Borcănescu holding the Jar aloft'],
    ['bridge', (W) => P.bridge(W, 26, 7.5), 'Concrete road bridge, 26 m'],
    ['cauldron', (W) => cauldronModel(W), 'The cauldron of the Great Boiling'],
    ['campfire', (W) => campfire(W, W.cell, 0, 0), 'Campfire'],
    ['village_sign', (W) => P.postSign(W, 'BORCANU DE JOS', 'village', 1.8, 0.5), 'Village name sign'],
    ['road_sign_monastery', (W) => P.postSign(W, '↑ MĂNĂSTIREA SF. BORCAN\nLiniște, vă rugăm.', 'monastery', 1.9, 0.6), 'Road sign'],
    ['road_sign_asphalt_promise', (W) => P.postSign(W, 'AICI SE VA ASFALTA\n— 2009 —', 'white', 1.5, 0.6, { metal: true }), 'The sign of hope'],
    ['nuya_boombox', (W) => { P.boombox(W); for (const sx of [-1, 1]) { W.p.push(sx * 0.18, 0.13, 0.082, 0); P.boomboxSpeaker(W); W.p.pop(); } }, "Nuya's boom box, finest 1994 vintage (front faces +Z)"],
    ['racituri_stand', (W) => P.racituriStand(W), "Nuya's folding table: five bowls of răcituri, garlic and the price"],
    ['tent_ridge_patched', (W) => CE.ridgeTent(W, { color: 0x6a6a42 }), 'Ridge tent of the Ceaunari, patched with every colour they had'],
    ['tent_bell_patched', (W) => CE.bellTent(W, { color: 0xbcae8e }), 'Round bell tent of the Ceaunari, patched'],
    ['ceaunari_stall', (W) => CE.stall(W, W.cell), 'The stall by the road: ceaune in cast iron, copper, stainless steel, silver and gold'],
    ['ceaunari_pot_rack', (W) => CE.potRack(W), 'A frame hung with pots of every size'],
    ['ceaun_over_the_fire', (W) => { campfire(W, W.cell, 0, 0); CE.tripodPot(W); }, 'The big cast-iron ceaun on its tripod over the fire, full of zacuscă'],
    ['scrap_heap', (W) => CE.scrap(W), 'Scrap metal waiting to become pots'],
    ['ceaune_five_metals', (W) => { ['fonta', 'cupru', 'inox', 'argint', 'aur'].forEach((m, i) => CE.pot(W, -1.0 + i * 0.5, 0, 0, 0.2, m)); }, 'Ceaune in the five metals: cast iron, copper, stainless steel, silver, gold'],
    ['street_name_pole', (W) => { streetPole(W, 0, 0, [['STRADA PRINCIPALĂ', 1, 0], ['ULIȚA GARDULUI', 0, 1]]); }, 'Street-name pole: blue plates with white letters, readable from both sides'],
    ['house_number_plate', (W) => numberPlate(W, 26, 0, 0.125, 0), 'The blue house-number plate with the little tricolour'],
  ];
  const crops = ['mixed', 'pepper', 'eggplant', 'onion', 'tomato'];
  for (const c of crops) list.push([`garden_bed_${c}`, (W) => P.gardenBed(W, 6, 3, c), `Vegetable bed (${c})`]);
  for (const [name, fn, notes] of list) {
    try { await exportObject(cat, name, build(fn), { notes }); } catch (e) { log('  !! prop failed', name, e.message); }
  }
  // the building sites of Cip-Cip, the welding shop, the towers' yards, the Saturday protest and the parties' emblems and flags
  const extra = [
    ['taxi_caxi_stand_sign', (W) => taxiStandSign(W), 'The sign of the Taxi Caxi stand by the church (the sign faces +Z)'],
    ['antena_mare_relay_cabinet', (W) => relayCabinet(W), 'The GSM relay cabinet at the foot of the Antena Mare (ZACUSCAFON · RELEU GSM 900), where the amplifier goes back (front faces +Z)'],
    ['u650_engine_on_pallet', (W) => engineBlock(W), 'The engine of the U-650 tractor, out of the tractor and on a pallet: on its way into Costel\'s Dacia («Pe Roțile Ei»)'],
    ['tunnel_rule_sign', (W) => ruleSign(W), 'The hand-painted sign in front of the rubble in Tunelul Borcanu: ACCES INTERZIS — PERICOL DE SURPARE — excepție: targa Salvării. Over the rubble, only the Salvarea\'s stretcher (front faces +Z)'],
  ];
  for (const [name, fn, notes] of [...SANTIER_EXPORTS.props, ...TOWER_EXPORTS.props, ...PROTEST_EXPORTS.props, ...PIATA_EXPORTS.props, ...PARTY_EXPORTS.props, ...STREET_EXPORTS.props, ...SAPCA_EXPORTS.props, ...PLATEAU_EXPORTS.props, ...TEMPLE_EXPORTS.props, ...BENZ_EXPORTS.props, ...extra]) {
    try { await exportObject(cat, name, build(fn, { keepCellGroup: true }), { notes }); } catch (e) { log('  !! prop failed', name, e.message); }
  }
}

// ------------------------------------------------------------ vehicles
export async function exportVehicles() {
  log('vehicles');
  const cat = 'vehicles';
  const list = [
    ['bus', (W) => P.busBody(W, {}), 'The rural bus'],
    ['bus_rusted', (W) => P.busBody(W, { rust: true }), 'The bus that never left the forest'],
    ['car_dacia_on_blocks', (W) => P.car(W, { blocks: true, color: 0xe8e4d8, rust: true }), 'Costel\'s Dacia on blocks, beside the Vulcanizare, since 2003 (until «Patru Roți»)'],
    ['van_ceaunari_red', (W) => CE.van(W, { color: 0x9a3a2a, color2: 0x7a3022, awning: 2.3, rack: true, flat: [-1, -1], curtain: 0xe0b040 }), 'Old van of the Ceaunari, with an awning, a roof rack and a flat tyre'],
    ['van_ceaunari_blue', (W) => CE.van(W, { color: 0xe8dcb8, color2: 0x3a6a9a, awning: 2.2, awningColor: 0x3a8a4a, rack: true, dish: true }), 'Old two-tone van of the Ceaunari, with a satellite dish'],
    ['van_ceaunari_on_blocks', (W) => CE.van(W, { color: 0x5a7a4a, color2: 0x4a6a3a, blocks: 'all', ply: 1, rust: 12 }), 'The green van that decided to become a house'],
    ['caravan_rulota', (W) => CE.caravan(W, {}), 'Caravan on one axle, propped on its drawbar'],
    ['horse_cart', (W) => P.cart(W, { hay: true, col: false }), 'Horse cart with hay (the horse is in creatures/)'],
    ['horse_cart_empty', (W) => P.cart(W, { hay: false, col: false }), 'Horse cart'],
    ['tractor', (W) => P.tractor(W, {}), 'Tractor'],
    ['bicycle', (W) => P.bicycle(W, {}), 'Bicycle'],
    ['bicycle_rusty', (W) => P.bicycle(W, { rust: true }), 'Rusty bicycle'],
  ];
  for (const [name, fn, notes] of list) {
    try { await exportObject(cat, name, build(fn), { notes }); } catch (e) { log('  !! vehicle failed', name, e.message); }
  }
  try { await exportTricycle(); } catch (e) { log('  !! tricycle failed', e.message); }
  try { await exportDaciaCostel(); } catch (e) { log('  !! Costel\'s Dacia failed', e.message); }
  // the cars of the valley, each with its key somewhere (data/cars.js, entities/car.js)
  for (const [id, d] of Object.entries(CARS)) {
    try { await exportValleyCar(id, d); } catch (e) { log('  !! car failed', id, e.message); }
  }
  for (const b of BIKES) { try { await exportBike(b); } catch (e) { log('  !! bicycle failed', b.id, e.message); } }
  try { await exportRodacTrac(); } catch (e) { log('  !! Rodac Trac failed', e.message); }
  try { await exportTaxiCaxi(); } catch (e) { log('  !! Taxi Caxi failed', e.message); }
  for (const [kind, name, notes] of [
    ['police', 'patrol_car_politia', 'The patrol car of the county Poliția (22-22-22): the same Dacia 1310 as Taxi Caxi, white with a blue stripe and a light bar'],
    ['ambulance', 'ambulance_salvarea', 'The Salvarea (33-33-33): an ARO 243 van, white with a red stripe and the blue star of life, frosted rear windows'],
    ['fire', 'fire_truck_pompierii', 'The Pompierii (44-44-44): the red ARO 243 with a ladder on the roof, shutters on the sides and the hose reel at the back'],
    ['gendarmes', 'van_jandarmeria', 'The Jandarmeria (55-55-55): the dark blue ARO 243 with grilles over the windows'],
    // the night's (systems/night.js)
    ['blackAmbulance', 'ambulance_black_night', 'The black ambulance: the same ARO 243, pitch black from the wheels to the roof — no stripe, no name, no number, no plates, and nothing on the roof that flashes. It comes only at night, when nobody has called it, with two ambulanțieri in pink'],
    ['turbo', 'car_dacia_turbo', 'The black Dacia 1310 of Iancuț «Turbo», who drives at night: a turbo off a tractor, a gold spoiler, low tyres on gold rims, the underglow, «TURBO» on the doors and «B 777 BO$$» on the plates'],
  ]) {
    try { await exportServiceCar(kind, name, notes); } catch (e) { log('  !! service car failed', name, e.message); }
  }
}

// The cars that come when you telephone, rigged like Taxi Caxi: the body (with its roof lamps)
// is the root, its origin on the ground half-way between the axles, +Z forward; a bone for each
// wheel. Clip: Drive.
async function exportServiceCar(kind, name, notes) {
  resetSignAtlas();
  const D = SERVICE_CARS[kind], T = D.dims;
  const root = new THREE.Group();
  root.name = name;
  root.add(buildPropGroup((W) => {
    D.body(W);
    for (const [x, y, z] of D.lamps) W.p.box('paint', D.lampSize[0], D.lampSize[1], D.lampSize[2], x, y - D.lampSize[1] / 2, z, { color: D.noFlash ? D.lampOff : 0x2a5ad8, cast: false });
  }));
  const wheels = [];
  for (const s of [1, -1]) for (const az of [T.axleF, T.axleR]) {
    const hold = new THREE.Group();
    hold.position.set(s * T.track, T.wheelR, az);
    hold.rotation.y = s > 0 ? 0 : PI;
    hold.add(buildPropGroup((W) => D.wheel(W)));
    root.add(hold);
    wheels.push(hold);
  }
  repackSigns(root);
  const joints = [{ obj: root, name: 'Body', parent: -1 }];
  wheels.forEach((w, i) => joints.push({ obj: w, name: `Wheel_${i % 2 === 0 ? 'Front' : 'Rear'}_${i < 2 ? 'L' : 'R'}`, parent: 0 }));
  const rest = () => { for (const w of wheels) w.rotation.x = 0; };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, name);
  const v = 10, turn = (TAU * T.wheelR) / v;
  const clips = [sampleClip('Drive', turn, joints, root, (t) => { rest(); for (const w of wheels) w.rotation.x = (t / turn) * TAU; }, { loop: true, fps: 30 })];
  rest();
  await exportRig('vehicles', name, rig, clips, `${D.name}. ${notes}. Origin on the ground half-way between the axles, +Z forward, the driver on the left (+X). Bones: Body, four wheels. Clip: Drive (10 m/s).`, 'Drive');
}

// Costel's Dacia 1300, on the road («Pe Roțile Ei»), rigged like Taxi Caxi: the body is the root
// (origin on the ground half-way between the axles, +Z forward), a bone for each wheel. Clip: Drive.
async function exportDaciaCostel() {
  await exportRiggedCar('dacia_costel', (W) => daciaBody(W), 'Costel\'s Dacia 1300, on the road: white gone the colour of old teeth, rust round the arches, plate UR 03 CST, the U-650\'s engine under the bonnet. Drivable in the game after «Pe Roțile Ei», with the key Costel hands you', 8);
}
// the other cars of the valley: the same Dacia, in its owner's colours and plates
const CAR_NAMES = { galbena: 'car_dacia_floarea_yellow', rosie: 'car_dacia_mitica_red', vasile: 'car_dacia_vasile', primar: 'car_primar_black', stan: 'car_dacia_stan', relu: 'car_relu_black', politie: 'car_politia_post' };
async function exportValleyCar(id, d) {
  const look = carLook(id, G.world);
  const rust = (W) => { const p = W.p; for (const s of [1, -1]) for (const z of [TAXI.axleF, TAXI.axleR]) p.box('metalRust', 0.07, 0.12, 0.5, s * (TAXI.W / 2 - 0.02), 0.6, z, { cast: false }); p.box('metalRust', 0.32, 0.05, 0.24, 0.35, 0.92, -1.7, { cast: false }); };
  await exportRiggedCar(CAR_NAMES[id] || 'car_' + id, (W) => { taxiBody(W, look); if (look.rust) rust(W); }, `${d.name}, plate ${d.plate}. Drivable in the game with its key: ${d.keyWhere}`, 8);
}
async function exportRiggedCar(name, bodyFn, notes, v) {
  resetSignAtlas();
  const root = new THREE.Group();
  root.name = name;
  root.add(buildPropGroup((W) => bodyFn(W)));
  const wheels = [];
  for (const s of [1, -1]) for (const az of [TAXI.axleF, TAXI.axleR]) {
    const hold = new THREE.Group();
    hold.position.set(s * TAXI.track, TAXI.wheelR, az);
    hold.rotation.y = s > 0 ? 0 : PI;
    hold.add(buildPropGroup((W) => taxiWheel(W)));
    root.add(hold);
    wheels.push(hold);
  }
  repackSigns(root);
  const joints = [{ obj: root, name: 'Body', parent: -1 }];
  wheels.forEach((w, i) => joints.push({ obj: w, name: `Wheel_${i % 2 === 0 ? 'Front' : 'Rear'}_${i < 2 ? 'L' : 'R'}`, parent: 0 }));
  const rest = () => { for (const w of wheels) w.rotation.x = 0; };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, name);
  const turn = (TAU * TAXI.wheelR) / v;
  const clips = [sampleClip('Drive', turn, joints, root, (t) => { rest(); for (const w of wheels) w.rotation.x = (t / turn) * TAU; }, { loop: true, fps: 30 })];
  rest();
  await exportRig('vehicles', name, rig, clips, `${notes}. Origin on the ground half-way between the axles, +Z forward, the driver on the left (+X). Bones: Body, four wheels. Clip: Drive (${v} m/s).`, 'Drive');
}

// The bicycles that lie by the fences (and Viorica's, by the dispensary in Borcanu de Sus):
// stand them up and ride them. Rigged: the frame is the root (on the ground, +Z forward), a bone
// for each wheel. Clip: Ride.
async function exportBike(b) {
  resetSignAtlas();
  const name = `bicycle_${b.id}`;
  const root = new THREE.Group();
  root.name = name;
  root.add(buildPropGroup((W) => bikeFrame(W, b)));
  const { R, AR, AF } = BIKE_DIMS;
  const wheels = [];
  for (const z of [AR, AF]) {
    const hold = new THREE.Group();
    hold.position.set(0, R, z);
    hold.add(buildPropGroup((W) => P.tricycleWheel(W, R)));
    root.add(hold);
    wheels.push(hold);
  }
  repackSigns(root);
  const joints = [{ obj: root, name: 'Frame', parent: -1 }, { obj: wheels[0], name: 'Wheel_Rear', parent: 0 }, { obj: wheels[1], name: 'Wheel_Front', parent: 0 }];
  const rest = () => { for (const w of wheels) w.rotation.x = 0; };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, name);
  const v = 5, turn = (TAU * R) / v;
  const clips = [sampleClip('Ride', turn, joints, root, (t) => { rest(); for (const w of wheels) w.rotation.x = (t / turn) * TAU; }, { loop: true, fps: 30 })];
  rest();
  const whose = { maria: 'Baba Maria\'s (rusty, with a basket)', vasile: 'Vasile\'s (rusty, blue)', veta: 'Baba Veta\'s (green)', viorica: 'Asistenta Viorica\'s (white, with a basket), by the dispensary of Borcanu de Sus' }[b.id] || b.id;
  await exportRig('vehicles', name, rig, clips, `A bicycle: ${whose}. In the game it lies by its owner\'s fence; you can take it and ride it (stealing it in front of anybody costs a fine). Origin on the ground under the frame, +Z forward. Bones: Frame, Wheel_Rear, Wheel_Front. Clip: Ride (5 m/s).`, 'Ride');
}

// Taxi Caxi: the Părinte's yellow Dacia 1310, rigged: the body is the root (its origin on the
// ground half-way between the axles, +Z forward), a bone for each wheel. Clip: Drive.
async function exportTaxiCaxi() {
  resetSignAtlas();
  const root = new THREE.Group();
  root.name = 'taxi_caxi';
  root.add(buildPropGroup((W) => taxiBody(W)));
  const wheels = [];
  for (const s of [1, -1]) for (const az of [TAXI.axleF, TAXI.axleR]) {
    const hold = new THREE.Group();
    hold.position.set(s * TAXI.track, TAXI.wheelR, az);
    hold.rotation.y = s > 0 ? 0 : PI;
    hold.add(buildPropGroup((W) => taxiWheel(W)));
    hold.userData.s = s;
    root.add(hold);
    wheels.push(hold);
  }
  repackSigns(root);
  const joints = [{ obj: root, name: 'Body', parent: -1 }];
  wheels.forEach((w, i) => joints.push({ obj: w, name: `Wheel_${i % 2 === 0 ? 'Front' : 'Rear'}_${i < 2 ? 'L' : 'R'}`, parent: 0 }));
  const rest = () => { for (const w of wheels) w.rotation.x = 0; };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, 'taxi_caxi');
  const v = 8, turn = (TAU * TAXI.wheelR) / v;
  const clips = [sampleClip('Drive', turn, joints, root, (t) => { rest(); for (const w of wheels) w.rotation.x = (t / turn) * TAU; }, { loop: true, fps: 30 })];
  rest();
  await exportRig('vehicles', 'taxi_caxi', rig, clips, 'Taxi Caxi: the yellow Dacia 1310 of Părintele Haralambie Hornescu, with the checkered band, the roof sign, the icon and the little fir tree. Origin on the ground half-way between the axles, +Z forward, the driver on the left (+X). Bones: Body, four wheels. Clip: Drive (8 m/s).', 'Drive');
}

// The Rodac Trac: the articulated DAC of 1987, rigged. The front body is the root
// (its origin is on the ground under the front axle, +Z forward); the rear body
// hangs from the Joint bone behind it, the bellows follow half of the bend.
// Bones for every wheel and door leaf. Clips: Drive, DoorsOpen, BendLeft, BendRight.
async function exportRodacTrac() {
  resetSignAtlas();
  const root = new THREE.Group();
  root.name = 'rodac_trac';
  const front = buildPropGroup((W) => busFront(W));
  root.add(front);
  front.add(buildPropGroup((W) => { busDest(W, 'BORCANU DE SUS'); }));
  front.children[front.children.length - 1].position.z = BUS.front.zf - 0.01;
  front.add(buildPropGroup((W) => busLights(W, false), { cast: false }));
  const joint = new THREE.Group();
  joint.position.set(0, 0, BUS.joint);
  root.add(joint);
  const rear = buildPropGroup((W) => busRear(W));
  rear.add(buildPropGroup((W) => busLights(W, true), { cast: false }));
  joint.add(rear);
  const bellows = buildPropGroup((W) => busBellows(W));
  const bellowsBone = new THREE.Group();
  bellowsBone.position.set(0, 0, BUS.joint);
  root.add(bellowsBone);
  bellowsBone.add(bellows);
  const wheels = [];
  const wheel = (parent, x, z, twin) => { const w = buildPropGroup((W) => busWheel(W, twin)); w.position.set(x, BUS.wheelR, z); parent.add(w); wheels.push(w); return w; };
  for (const s of [-1, 1]) { wheel(root, s * 1.05, 0, false); wheel(root, s * 0.97, BUS.midAxle, true); wheel(rear, s * 0.97, BUS.rearAxle, true); }
  const leaves = [];
  const door = (parent, c, w) => {
    for (const end of [1, -1]) {
      const leaf = buildPropGroup((W) => busDoorLeaf(W));
      leaf.position.set(-BUS.W / 2 - 0.005, 0.42, c + end * w / 2);
      leaf.userData.base = end > 0 ? PI : 0; leaf.userData.end = end;
      leaf.rotation.y = leaf.userData.base;
      parent.add(leaf); leaves.push(leaf);
    }
  };
  for (const [c, w] of BUS.front.doors) door(root, c, w);
  for (const [c, w] of BUS.rear.doors) door(rear, c, w);
  repackSigns(root);
  const joints = [{ obj: root, name: 'Front', parent: -1 }, { obj: joint, name: 'Joint', parent: 0 }, { obj: bellowsBone, name: 'Bellows', parent: 0 }];
  wheels.forEach((w, i) => joints.push({ obj: w, name: `Wheel_${['Front', 'Middle', 'Rear'][i % 3]}_${i < 3 ? 'R' : 'L'}`, parent: w.parent === rear ? 1 : 0 }));
  leaves.forEach((l, i) => joints.push({ obj: l, name: `Door${Math.floor(i / 2) + 1}_${l.userData.end > 0 ? 'Front' : 'Back'}Leaf`, parent: l.parent === rear ? 1 : 0 }));
  // the rear body belongs to the Joint bone: make it a child joint of its own so rigRigid skins it there
  const rest = () => {
    for (const w of wheels) w.rotation.x = 0;
    for (const l of leaves) l.rotation.y = l.userData.base;
    joint.rotation.y = 0; bellowsBone.rotation.y = 0;
  };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, 'rodac_trac');
  const v = 6, turn = (TAU * BUS.wheelR) / v;
  const clips = [
    sampleClip('Drive', turn, joints, root, (t) => { rest(); for (const w of wheels) w.rotation.x = (t / turn) * TAU; }, { loop: true, fps: 30 }),
    sampleClip('DoorsOpen', 1.2, joints, root, (t) => { rest(); const k = Math.min(1, t / 1.0); for (const l of leaves) l.rotation.y = l.userData.base + (l.userData.end > 0 ? 1 : -1) * k * 1.45; }, { loop: false, fps: 30 }),
    sampleClip('BendLeft', 1.0, joints, root, (t) => { rest(); const a = Math.min(1, t) * 0.5; joint.rotation.y = -a; bellowsBone.rotation.y = -a / 2; }, { loop: false, fps: 15 }),
    sampleClip('BendRight', 1.0, joints, root, (t) => { rest(); const a = Math.min(1, t) * 0.5; joint.rotation.y = a; bellowsBone.rotation.y = a / 2; }, { loop: false, fps: 15 }),
  ];
  rest();
  await exportRig('vehicles', 'rodac_trac', rig, clips, 'The Rodac Trac: articulated DAC 117 UD of 1987 on methane (four cylinders on the roof), the only bus between Borcanu de Jos and Borcanu de Sus. Origin under the front axle, +Z forward; the rear half hangs from the Joint bone 7.35 m behind it. Bones: Front, Joint, Bellows, six wheels, six door leaves. Clips: Drive (6 m/s), DoorsOpen, BendLeft, BendRight (0.5 rad at the joint).', 'Drive');
}

// Nuya's yellow cargo tricycle, rigged: wheels, cranks and the boom box
// speakers are bones, with a riding clip and a speaker thump at 128 BPM.
async function exportTricycle() {
  const T = P.TRIKE;
  resetSignAtlas();
  const root = new THREE.Group();
  root.name = 'tricycle_nuya';
  root.add(buildPropGroup((W) => P.tricycleBody(W, { col: false })));
  const part = (fn, x, y, z, parent = root) => { const g = buildPropGroup(fn); g.position.set(x, y, z); parent.add(g); return g; };
  const front = part((W) => P.tricycleWheel(W, T.rFront), ...T.front);
  const rearR = part((W) => P.tricycleWheel(W, T.rRear), -T.rearX, T.rRear, T.rear);
  const rearL = part((W) => P.tricycleWheel(W, T.rRear), T.rearX, T.rRear, T.rear);
  const crank = part((W) => P.tricycleCrank(W), ...T.bb);
  const box = new THREE.Group();
  box.position.set(0, 1.15, T.rear - 0.02);
  box.rotation.y = PI / 2;
  root.add(box);
  box.add(buildPropGroup((W) => P.boombox(W)));
  const spR = part((W) => P.boomboxSpeaker(W), -0.18, 0.13, 0.082, box);
  const spL = part((W) => P.boomboxSpeaker(W), 0.18, 0.13, 0.082, box);
  repackSigns(root);
  const joints = [
    { obj: root, name: 'Frame', parent: -1 },
    { obj: front, name: 'Wheel_Front', parent: 0 }, { obj: rearR, name: 'Wheel_RearRight', parent: 0 }, { obj: rearL, name: 'Wheel_RearLeft', parent: 0 },
    { obj: crank, name: 'Crank', parent: 0 }, { obj: spR, name: 'Speaker_Right', parent: 0 }, { obj: spL, name: 'Speaker_Left', parent: 0 },
  ];
  const rest = () => { for (const w of [front, rearR, rearL, crank]) w.rotation.x = 0; for (const s of [spR, spL]) s.scale.set(1, 1, 1); };
  rest();
  root.updateMatrixWorld(true);
  const rig = rigRigid(root, joints, 'tricycle_nuya');
  const clips = [
    sampleClip('Ride', TRIKE_TURN, joints, root, (t) => {
      rest();
      const a = (t / TRIKE_TURN) * Math.PI * 2;
      front.rotation.x = rearR.rotation.x = rearL.rotation.x = a * 2;
      crank.rotation.x = a;
    }, { loop: true, fps: 30 }),
    sampleClip('Music', NUYA_BEAT * 4, joints, root, (t) => {
      rest();
      const pos = t / NUYA_BEAT, ph = pos % 1;
      const k = Math.exp(-ph * 8) * (Math.floor(pos) % 2 === 0 ? 1 : 0.6);
      for (const s of [spR, spL]) s.scale.set(1 + k * 0.1, 1 + k * 0.1, 1 + k * 0.7);
    }, { loop: true, fps: 30 }),
  ];
  rest();
  await exportRig('vehicles', 'tricycle_nuya', rig, clips, "Nuya's yellow cargo tricycle with the cooler of răcituri and the boom box. Bones: wheels, cranks, speakers. Clips: Ride (2.3 m/s), Music (speakers thump, 128 BPM). Nuya's RideTricycle clip sits him on it.", 'Ride');
}

// ------------------------------------------------------------ furniture
export async function exportFurniture() {
  log('furniture');
  const cat = 'furniture';
  const list = [
    ['bed', (W) => F.bed(W)], ['wardrobe', (W) => F.wardrobe(W)], ['sideboard_bufet', (W) => F.bufet(W)], ['chair', (W) => F.chair(W)],
    ['kitchen_table', (W) => F.kitchenTable(W)], ['tiled_stove_teracota', (W) => F.teracota(W)], ['gas_cooker_aragaz', (W) => F.aragaz(W)],
    ['fridge', (W) => F.fridge(W)], ['crt_tv', (W) => F.tv(W)], ['wall_carpet', (W) => F.wallCarpet(W, 2.2, 1.5, 0.9)], ['rug', (W) => F.rug(W, 2, 1.4)],
    ['icon_corner', (W) => F.iconCorner(W)], ['wall_clock', (W) => F.wallClock(W)], ['photo_frame', (W) => F.photoFrame(W, 0, 1.5)],
    ['wall_calendar', (W) => F.calendarWall(W, 0, 1.5)], ['shelf', (W) => F.shelf(W)], ['jar_shelf', (W) => F.jarShelf(W)], ['counter', (W) => F.counter(W, 3)],
    ['desk', (W) => F.desk(W)], ['filing_cabinet', (W) => F.filingCabinet(W)], ['bookshelf', (W) => F.bookshelf(W, 1.2)], ['sofa', (W) => F.sofa(W)],
    ['sink', (W) => F.sink(W)], ['ceiling_bulb', (W) => F.ceilingBulb(W, 0, 2.5, 0)], ['candle_stand', (W) => F.candleStand(W)],
    ['iconostasis', (W) => F.iconostasis(W, 7, 4.2)], ['chandelier', (W) => F.chandelier(W, 0, 3, 0)], ['tuica_still', (W) => F.cazanTuica(W)],
    ['church_stall_stasidie', (W) => F.stasidie(W)],
    ['coat_pegs', (W) => F.pegCoats(W)], ['plate_on_table', (W) => F.tablePlate(W, 0, 0, 0)],
  ];
  for (const [name, fn] of list) {
    try { await exportObject(cat, name, build(fn)); } catch (e) { log('  !! furniture failed', name, e.message); }
  }
}

// ------------------------------------------------------------ nature
export async function exportNature() {
  log('nature');
  const cat = 'nature';
  const veg = new Vegetation(new Cell('veg-export', {}));
  const T = veg.T;
  const ext = G.cells.get('exterior');
  const vegMat = {};
  ext.group.traverse((o) => { if (o.isInstancedMesh && o.name.startsWith('veg:')) vegMat[o.name.slice(4)] = o.material; });
  const treeMat = vegMat.oak || vegMat.pine || vegMat.walnut;
  const names = { pine: 'tree_pine', spruce: 'tree_spruce', oak: 'tree_oak', birch: 'tree_birch', plum: 'tree_plum', apple: 'tree_apple', walnut: 'tree_walnut', poplar: 'tree_poplar', willow: 'tree_willow', bush: 'bush', dead: 'tree_dead', corn: 'corn_plant' };
  for (const [k, n] of Object.entries(names)) {
    if (!T[k]) continue;
    const g = new THREE.Group();
    g.add(new THREE.Mesh(T[k].geo, treeMat));
    await exportObject(cat, n, g, { notes: 'Tree atlas texture; vertex colours tint each part' });
  }
  for (const [k, n, mk] of [['grass', 'grass_tuft', 'grass'], ['grass', 'flower_tuft', 'flowers']]) {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(T[k].geo, vegMat[mk]));
    g.scale.setScalar(0.6);
    await exportObject(cat, n, g, { notes: 'Crossed alpha-tested cards' });
  }
  {
    const g = new THREE.Group();
    g.add(new THREE.Mesh(T.sunStalk.geo, treeMat));
    g.add(new THREE.Mesh(T.sunHead.geo, vegMat.sunHead));
    await exportObject(cat, 'sunflower', g, { notes: 'Stalk plus a flower-head card' });
  }
}

// ------------------------------------------------------------ items
export async function exportItems() {
  log('items');
  const cat = 'items';
  for (const [id, def] of Object.entries(ITEMS)) {
    const m = itemMesh(id);
    const g = new THREE.Group();
    g.add(m);
    try { await exportObject(cat, id, g, { notes: `${def.name}${def.ro ? ' / ' + def.ro : ''}` }); } catch (e) { log('  !! item failed', id, e.message); }
  }
}

export { stdMat, PI };
