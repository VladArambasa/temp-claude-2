// Living extras of the world: animals, geese, the horse cart, enemies and combat.
import { G } from '../game.js';
import { spawnAnimals, updateAnimals } from '../entities/animals.js';
import { spawnEnemies, updateEnemies } from '../entities/enemies.js';
import { spawnGeese, updateGeese } from '../entities/geese.js';
import { Combat } from '../systems/combat.js';
import { NuyaShow } from '../entities/nuya.js';
import { RodacTrac } from '../entities/bus.js';
import { TaxiCaxi } from '../entities/taxi.js';
import { Choir } from '../audio/choir.js';
import { Bank } from '../systems/bank.js';
import { updateMass } from '../systems/mass.js';
import { Services } from '../systems/services.js';
import { signTextures } from './signs.js';
import { NightSystem } from '../systems/night.js';
import { Crow } from '../entities/crow.js';
import { Battle } from '../systems/battle.js';
import { Story } from '../systems/story.js';
import { BonSystem } from '../systems/bon.js';
import { RoadsSystem } from '../systems/roads.js';
import { spawnBikes, updateBikes } from '../entities/bikes.js';
import { Dacia } from '../entities/dacia.js';
import { spawnCars } from '../entities/car.js';
import { initSundayHouses, updateSundayHouses } from '../systems/sundayHouses.js';
import { initBenz, updateBenz } from '../systems/benzinarie.js';
import { initPetrolQueue, updatePetrolQueue } from '../systems/petrolQueue.js';
import { BlocSystem } from '../systems/bloc.js';

let ext = null;

export function initWorldExtras(W, cell) {
  ext = cell;
  spawnEnemies();
  spawnAnimals(W, cell);
  G.combat = new Combat();
  G.nuya = new NuyaShow(W, cell);
  G.bus = new RodacTrac(W, cell);
  G.taxi = new TaxiCaxi(W, cell);
  G.services = new Services(cell);
  signTextures();            // the liveries of the cars that come when called
  G.choir = new Choir();
  G.bank = new Bank(cell);
  G.night = new NightSystem(cell);   // the drunkards, the voters, the dogs, the black ambulance, Turbo
  G.crow = new Crow(cell);           // Aurica, Moș Iancu's crow
  G.dacia = new Dacia(W, cell);      // Costel's Dacia: on blocks, on wheels, on the road
  G.cars = [G.dacia, ...spawnCars(W, cell)];   // every car of the valley, with its key somewhere (data/cars.js)
  initSundayHouses();                // Sunday morning: the houses left open (world/sundayHouses.js)
  initBenz(W, cell);                 // the U-650's engine, on its way into her (and Roșiitas's hooks)
  initPetrolQueue(W, cell);          // Saturday at Petrișor's: the queue for petrol
  spawnBikes(W, cell);               // the bicycles by the fences (and Viorica's)
  G.battle = new Battle(cell);       // your own jars, thrown; and the Battle of the Tomatoes
  G.story = new Story();             // the Boiling, the rally, the election and the ways out
  G.bon = new BonSystem(cell);       // the receipt of prophecy: Nea Bebe's till, the TOTAL, the nights it orders
  G.roads = new RoadsSystem(cell);   // the roads of 1.1.0: the chairs, the jar gang and the cămin, Sandu's ciorbă
  G.bloc = new BlocSystem(cell);     // Bloc A1 (1.2.0): the intercom, the Tuesday meeting, the bulb, the flats on a Sunday
  spawnGeese(cell);          // last: the geese find their way round everything else
}

export function updateWorldExtras(dt) {
  const m = G.mode;
  const top = G.ui.top()?.name;
  if (m === 'play' || m === 'cutscene' || m === 'title' || (m === 'ui' && top === 'dialogue')) { updateAnimals(dt, ext); updateGeese(dt); }
  // lying on the ground, waiting for the Salvarea: the village goes on (Fulger pulls over for it)
  else if (m === 'dead') updateAnimals(dt, ext);
  if (m === 'play') updateEnemies(dt);
  G.combat?.update(dt);
  try { G.nuya?.update(dt); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') G.bus?.update(m === 'play' || m === 'cutscene' || (m === 'ui' && top === 'dialogue') ? dt : 0); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') G.taxi?.update(m === 'play' || m === 'cutscene' ? dt : 0); } catch (e) { console.error(e); }
  try { G.choir?.update(dt); } catch (e) { console.error(e); }
  try { if (m !== 'title') G.bank?.update(dt); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') updateMass(m === 'play' || m === 'ui' ? dt : 0); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') G.services?.update(m === 'play' || m === 'cutscene' || m === 'dead' || (m === 'ui' && top === 'dialogue') ? dt : 0); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') G.night?.update(m === 'play' || m === 'dead' ? dt : 0); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') G.crow?.update(m === 'play' || m === 'cutscene' || (m === 'ui' && top === 'dialogue') ? dt : 0); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') { for (const c of G.cars || []) c.update(m === 'play' || m === 'ui' ? dt : 0); updateBikes(dt); updateBenz(dt); updatePetrolQueue(dt); } } catch (e) { console.error(e); }
  try { G.battle?.update(dt); } catch (e) { console.error(e); }
  try { G.story?.update(dt); } catch (e) { console.error(e); }
  try { G.bon?.update(dt); } catch (e) { console.error(e); }
  try { G.roads?.update(dt); } catch (e) { console.error(e); }
  try { G.bloc?.update(dt); } catch (e) { console.error(e); }
  try { if (m !== 'title' && m !== 'loading') updateSundayHouses(dt); } catch (e) { console.error(e); }
}
