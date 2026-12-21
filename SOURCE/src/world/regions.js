// Registers the regions outside the village with the world builder.
import { EXTRA_BUILDERS, EXTRA_PAINTERS } from './world.js';
import { buildMonastery } from './monastery.js';
import { buildFactory } from './factory.js';
import { buildForest } from './forest.js';
import { buildCave } from './cave.js';
import { buildSus, paintSus } from './sus.js';
import { buildRodac } from './rodac.js';
import { buildCivic, paintCivic } from './civic.js';
import { buildCeaunari, paintCeaunari } from './ceaunari.js';
import { buildStreets } from './streets.js';
import { buildSantier, paintSantier } from './santier.js';
import { buildTowers, paintTowers } from './turnuri.js';
import { buildProtest } from './protest.js';
import { buildPiata } from './piata.js';
import { buildTaxiStand } from './taxiModel.js';
import { buildParties, paintParties } from './parties.js';
import { buildStreetLights } from './streetLights.js';
import { buildTunnel } from './tunnel.js';
import { buildSapca, paintSapca } from './sapca.js';
import { buildPlateau, paintPlateau } from './plateau.js';
import { buildBenzinarie, paintBenzinarie, benzRect } from './benzinarie.js';
import { buildStoryHooks } from './storyHooks.js';
import { buildCaminExterior } from './camin.js';
import { buildBlocYard } from './bloc.js';
import { updateHappenings } from '../systems/happenings.js';

// the square's own clock: bats, slogans, chants
function buildHappenings(W) { W.cell.updaters.push({ update: (dt) => updateHappenings(dt) }); }

EXTRA_BUILDERS.push(
  { fn: buildMonastery, msg: 'Se sfințesc borcanele…' },
  { fn: buildFactory, msg: 'Se ruginește combinatul…' },
  { fn: buildForest, msg: 'Se plantează Pădurea Mare…' },
  { fn: buildCave, msg: 'Se curăță ceapa din peșteră…' },
  { fn: buildSus, msg: 'Se urcă la Borcanu de Sus…' },
  { fn: buildRodac, msg: 'Se umple butelia de metan…' },
  { fn: buildCivic, msg: 'Se acordează corul…' },
  { fn: buildCeaunari, msg: 'Se toarnă ceaunele…' },
  { fn: buildSantier, msg: 'Se amestecă mortarul…' },
  { fn: buildTowers, msg: 'Se ridică turnurile (nu mai sus de bloc)…' },
  { fn: buildProtest, msg: 'Se pictează pancartele…' },
  { fn: buildPiata, msg: 'Se aprinde rotisorul lui Gheri…' },
  { fn: buildTaxiStand, msg: 'Se spală Taxi Caxi…' },
  { fn: buildHappenings, msg: 'Se ascut bâtele…' },
  { fn: buildParties, msg: 'Se lipesc afișele electorale…' },
  { fn: buildStreetLights, msg: 'Se montează stâlpii de iluminat (becurile, mai târziu)…' },
  { fn: buildTunnel, msg: 'Se golește tunelul (iar)…' },
  { fn: buildSapca, msg: 'Se umple Șapca de bulion…' },
  { fn: buildPlateau, msg: 'Se coc roșiile pe platou…' },
  { fn: (W) => { buildBenzinarie(W); W.benzRect = benzRect(); }, msg: 'Se umple pompa lui Petrișor…' },
  { fn: buildStreets, msg: 'Se numerotează casele…' },
  { fn: buildStoryHooks, msg: 'Se ascunde dosarul din 1947…' },
  { fn: buildCaminExterior, msg: 'Se șterge praful de pe scena căminului…' },
  { fn: buildBlocYard, msg: 'Se bate covorul la blocul A1…' },
);
EXTRA_PAINTERS.push(paintSus, paintCivic, paintCeaunari, paintSantier, paintTowers, paintParties, paintSapca, paintPlateau, paintBenzinarie);
