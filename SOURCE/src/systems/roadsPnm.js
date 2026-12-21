// The evenings of the honest road (1.1.0): the Captain's pomană, the peppers of the plateau, Turbo's
// test, the school in the forest, the film of 1979, the tender, the march in a straight line, the
// clacă at number seven, the fifth pillar at number four, the reopening of the cămin, and Sandu's
// stone soup. Each is told as a page (RoadsSystem.scene) and ends its quest one way or the other.
import { G } from '../game.js';
import { clacaHands, stoneIn, actsReady } from '../data/questsPnm.js';
import { ROADS, CHAIR_IDS, CHAIR_NAMES } from '../data/roads.js';

const F = () => G.flags;
const Q = () => G.quests;
const atStage = (q, ...n) => n.includes(Q().stage(q)) && Q().isActive(q);

export function installPnmScenes(RS) {
  const P = RS.prototype;

  P.pomanaScene = async function (o) {
    if (!atStage('pomana', o === 'A' ? 40 : 45)) return;
    const taxi = F().pomTaxi ? ' Mache and Gelu bring the people of Sus down in Taxi Caxi, off the meter, three at a time, all morning.' : '';
    await this.scene({
      title: 'POMANA CĂPITANULUI', sub: o === 'A' ? 'BISERICA BORCANU DE JOS · SUNDAY, AFTER THE LITURGY' : 'BY THE STATUE · IN THE EVENING', hours: 2,
      paras: o === 'A' ? [
        'After the Liturgy Părintele Haralambie does not go into the sacristy. He stays at the ambo and reads from the pomelnic, among the grandmothers\' dead: «…and for the servant of God Claudiu, căpitan.» The front pew answers before the choir does.',
        `In the churchyard, on two trestles: Baba Maria\'s colivă with a cross of sugar and walnuts on top, and Sandu\'s ceaun, steaming. The grandmothers give everybody a candle and a spoon.${taxi} The Mayor\'s cousins come, for the ciorbă, and stand at the back, and eat two bowls each.`,
        'Somebody has put the green notebook on the trestle, open at the first page: «ORDINE. DISCIPLINĂ. ASFALT.» Nobody closes it.',
      ] : [
        'No priest: the Părinte has a headache until after the election, says the sacristan. So the front pew says the words itself, by the statue of Ion Borcănescu, the way their mothers said them in 1947, when there was no priest either.',
        `Baba Maria\'s colivă, Sandu\'s ceaun, candles in jars on the steps of the statue.${taxi} Half the village comes; the other half watches from behind the curtains, and comes out for the ciorbă at the end.`,
        'Doamna Floarea reads the first page of the green notebook aloud, as if it were a psalm: «Order. Discipline. Asphalt.» Then everybody eats.',
      ],
      after: () => this.finish('pomana', o),
    });
  };

  P.ardeiScene = async function (o) {
    if (!(o === 'A' ? atStage('ardeiPlatou', 30) : atStage('ardeiPlatou', 40))) return;
    await this.scene({
      title: o === 'A' ? 'ARDEII DE PE PLATOU' : 'FOC PE PLATOU', sub: o === 'A' ? 'THE PLATEAU BEHIND THE MOUNTAIN · ALL DAY' : 'THE PLATEAU · WITH THE LIGA ANTI-ROȘIE', hours: o === 'A' ? 6 : 4,
      paras: o === 'A' ? [
        'Brother Chiril opens the gate behind the monastery at noon, for the first time in its life — «for peppers it opens by day». Gogonea pushes the handcart with the seedlings, the wheel squeaking; Pătlăgel walks behind it with a hoe, like a man at a funeral that has turned out to be a wedding.',
        'Brother Paftenie shows them where a pepper wants to stand: in the sun, not too close to its neighbour, «like a monk». They pull up the tomato stakes, glasshouse by glasshouse, and plant until the light goes.',
        'Gogonea plants in straight rows. Pătlăgel plants his crooked, on purpose, «so she knows». In the refectory, peeling onions, Mădălina Iuga hears about it, says nothing, and peels a little faster.',
      ] : [
        'The Liga comes through the gate behind the monastery in a column — they have never marched in a column, and keep drifting into a circle — with placards, the megaphone and a box of matches.',
        'Glasshouse by glasshouse they pull up the tomatoes and burn them on a heap in the middle of the plateau. Domnul Vânătoru says a few words through the megaphone. Four of them are «roșii».',
        'The monks watch from the gate. Father Borcan makes the sign of the cross over the smoke, to be safe. The plateau is the Order\'s, and empty, and very clean.',
      ],
      after: () => { if (o === 'A') F().ap_planted = true; this.finish('ardeiPlatou', o); },
    });
  };

  P.turboScene = async function () {
    if (!atStage('turboVolan', 30)) return;
    await this.scene({
      title: 'TURBO LA VOLAN', sub: 'THE RODAC TRAC · THE EIGHT O\'CLOCK, TO BORCANU DE SUS', hours: 1.5,
      paras: [
        'Turbo in a uniform jacket two sizes too big — Nea Ilie\'s — and Nea Ilie behind him in the first seat, with Turbo\'s watch in his hand. On the throttle, Nelu\'s ceaun lid, held down with wire: «Fifty,» said Nelu. «Not one more. The lid knows.»',
        'Forty minutes up the provisional road, at fifty: the longest forty minutes of Turbo\'s life. He does not honk once. At the bend where Tanti Lenuța gets sick he slows down without being asked, and Nea Ilie makes a sound in his throat that might be pride.',
        'At the stop in Borcanu de Sus Nea Ilie looks at the watch and says: «On time.» Then, after a while: «Do not let it go to your head.» Agent-șef Bulă gives Turbo back his key, and a permit for Saturdays, and keeps the photograph.',
      ],
      after: () => this.finish('turboVolan', 'A'),
    });
  };

  P.forestScene = async function () {
    if (!atStage('scoalaPadurii', 30)) return;
    const o = F().sp_way === 'B' ? 'B' : 'A';
    await this.scene({
      title: 'ȘCOALA PĂDURII', sub: o === 'A' ? 'PĂDUREA MARE · AFTER CLASSES' : 'THE TOWER OF THE MUSHROOM · AFTER CLASSES', hours: 3,
      paras: o === 'A' ? [
        'Pădurarul Silviu in front, the third class in a line behind him, Doamna Lăcrămioara behind them with the sandwiches, and the three Ciupercari at the back, carrying baskets as if they were flags.',
        'Nea Hribu takes them off the path, to the places that are on no map: under the third oak past the hut, where the hribi come up in a ring; the bank of the stream, for the gălbiori; a log only he knows, for the ghebe. «You remember this,» he tells them, «and you tell nobody but your own children.» Maricica writes it all down. Ionuț eats a sandwich.',
        'Gigel finds a hrib the size of a hat and says nothing for a whole minute, which Doamna Lăcrămioara records in the class register as a first.',
      ] : [
        'In the Tower of the Mushroom, at the round table: the third class, Doamna Lăcrămioara, and Nea Hribu with a box of drawings he has made since 1975, one mushroom to a page.',
        'A hrib, a gălbior, a ghebă, a pălăria-șarpelui — «which kills you», he says, and the children cheer. They learn every one. Where they grow he does not say, and the Ciupercari smile at each other over the children\'s heads.',
        'Gigel draws a mushroom of his own, which does not exist. Nea Hribu looks at it for a long time, and pins it on the wall.',
      ],
      after: () => this.finish('scoalaPadurii', o),
    });
  };

  P.filmScene = async function (o) {
    if (!atStage('proiectia', o === 'A' ? 40 : 45)) return;
    await this.scene({
      title: '«JURNALUL ZACUȘTII», 1979', sub: o === 'A' ? 'THE CĂMINUL CULTURAL · HALF PAST EIGHT IN THE EVENING' : 'THE TEMPLE OF THE ONION · THURSDAY, MIDNIGHT', hours: 1,
      paras: o === 'A' ? [
        'Moș Pantelimon threads the reel with hands that remember it; Nea Gică stands by the fuse box with a theory; Dr. Ceapă, in front of the curtain, introduces the film for nine minutes, in eleven layers. The Brotherhood of the Onion sits in the front row, in the light, in their Sunday clothes. The village pretends not to know who they are, and nods to them.',
        'The Jurnalul Zacuștii no. 14 of 1979: the hall of this same cămin, full; the Bean on the left, the Mushroom on the right, two professors at a table. One says «protein», the other says «forest», and in the eleventh minute they go for each other with the water jug. The hall, in 1979, cheers. The hall, tonight, cheers the same.',
        'When the lights come on, Teofil Fasolescu and Nea Hribu are sitting side by side in the third row, arguing about which professor won. Their fathers are in the film, in the front row, arguing too.',
      ] : [
        'On the curved brick wall of the temple, by the light of the Great Onion, flickering: the Jurnalul Zacuștii no. 14 of 1979. The Bean, the Mushroom, two professors and a water jug.',
        'The four brothers watch it by candlelight, without a word. When it ends Moș Pantelimon rewinds it by hand, slowly, and Baba Veta says: «We were in the third row, the four of us. Look.» They are: younger, and in the light.',
        'Upstairs nobody knows. The Brotherhood prefers it that way, and says so, in a whisper.',
      ],
      after: () => this.finish('proiectia', o),
    });
  };

  P.tenderScene = async function () {
    if (!atStage('licitatia', 40)) return;
    const o = F().li_marsia && F().li_costel ? 'A' : 'B';
    await this.scene({
      title: 'LICITAȚIA', sub: 'THE SQUARE · AT NOON', hours: 2,
      paras: o === 'A' ? [
        'A table in the square, a clerk from the Prefecture with a briefcase and a cold, and one envelope from each bidder. Pătlăgeanu Construct SRL of Bacău has sent one too, by post, with a photograph of a brick in it.',
        'The Meșteri Asociați bid together: Cip-Cip for the walls, Mărsia for the iron, Costel for everything with a wire in it. Their envelope says «nine days». The clerk reads it twice, blows his nose, and reads it a third time.',
        'They start the same afternoon. On the ninth day the cămin has a new roof, new doors, a portico that no longer leans, and a board outside: «EXECUTANT: MEȘTERII ASOCIAȚI. TERMEN: RESPECTAT.» Mărsia has his angle grinder back, and comes down every day anyway.',
      ] : [
        'A table in the square, a clerk with a briefcase and a cold, and the envelopes: Pătlăgeanu Construct SRL\'s, by post, with a photograph of a brick; and Cip-Cip\'s, by hand, with «săptămâna viitoare» written on it in carpenter\'s pencil.',
        `${F().li_marsia ? 'Costel was at home with the Dacia' : 'Mărsia did not come down'}; Cip-Cip bids alone, and wins. He shakes the clerk\'s hand, starts that afternoon, and by the evening has taken a door off.`,
        'The board outside the cămin says «TERMEN: SĂPTĂMÂNA VIITOARE». Everybody agrees it is an improvement on «later».',
      ],
      after: () => this.finish('licitatia', o),
    });
  };

  P.ligaScene = async function (o) {
    if (!atStage('linieDreapta', o === 'A' ? 30 : 35)) return;
    await this.scene({
      title: o === 'A' ? 'MARȘUL ÎN LINIE DREAPTĂ' : 'CERCUL', sub: 'THE SQUARE · SATURDAY, TEN O\'CLOCK', hours: 1,
      paras: o === 'A' ? [
        'At ten o\'clock the Liga Anti-Roșie forms up at the statue, as every Saturday — and then, instead of the circle, a line. Domnul Vânătoru in front with the megaphone, which works; Doamna Sofica and Nea Marin behind him with the new placards, in Maricica\'s lettering: «REDESCHIDEȚI CĂMINUL!»',
        'It is forty metres from the statue to the door of the cămin. The Liga takes eleven minutes, because every few metres Nea Marin drifts to the left out of habit and has to be fetched back. Nobody from the Șapca is waiting: they were told the march was going to the Primărie.',
        'At the door of the cămin the line stops. Domnul Vânătoru lowers the megaphone and says, in his own voice, very quietly: «We arrived.» Then he raises it: «WE ARRIVED!» The Liga has never arrived anywhere. It stands there for a long time, not knowing what comes next, and very happy.',
      ] : [
        'At ten o\'clock the Liga forms up at the statue and marches — in a circle, as every Saturday, but a bigger one: round the cămin instead of round the statue, which takes nine minutes a lap.',
        'The placards say «JOS ROȘIILE», as ever. The megaphone says it louder. The Șapca sends Lili, as ever, and she marches with them, as ever.',
        'At two the shop closes for lunch, and so does the circle. It has not been dispersed. It has not arrived.',
      ],
      after: () => this.finish('linieDreapta', o),
    });
  };

  P.clacaScene = async function () {
    if (!atStage('casaMarian', 30)) return;
    const f = F(), hands = clacaHands(), o = hands >= 6 ? 'A' : 'B';
    const came = [f.cm_ionel && 'Ionel with Fulger and the cart', f.cm_nelu && 'Nelu Ciocan with a balcony rail he forged in the night', f.cm_costel && 'Costel with a coil of wire and no plan', f.cm_mitica && f.cm_tache && 'Mitică and Tache, who arrived at the same minute so that neither would be first', f.gangReformed && 'Gogu and his boys, down from the cave, carrying the lintels on their shoulders', f.cm_gica && 'Nea Gică with a theory about foundations'].filter(Boolean);
    const extra = [f.cm_bebe && 'Nea Bebe sets up a table of țuică under the walnut, «for the mortar».', f.cm_haralambie && 'The Părinte blesses each wall as it goes up, and the roof twice.', f.cm_turbo && 'Turbo parks the black Dacia by the gate with the doors open and plays manele until Baba Veta comes over and asks him to play them louder.'].filter(Boolean).join(' ');
    await this.scene({
      title: 'CLACA', sub: 'STRADA PRINCIPALĂ 7 · FROM SEVEN IN THE MORNING', hours: 10,
      paras: o === 'A' ? [
        `At seven the street is full: ${came.join('; ')}. Cip-Cip whistles, and for once the whistling has a rhythm.`,
        `${extra} By noon the first floor has walls. By three, a roof.`,
        'At five Vasile comes down the street from his fence and stands in the yard where Marian stands every August. Cip-Cip hands him the trowel. Vasile lays the last brick, over the door, very slowly. Then he calls Torino on your telephone and says only: «Gata.» On the other end, after a long time, a man starts to cry, and then to laugh, and then asks what time the bus comes.',
      ] : [
        `At seven the street is half full${came.length ? ': ' + came.join('; ') : ''}. Cip-Cip whistles, looks at the pile of bricks and at the hands, and does the arithmetic.`,
        'They do the roof. A house with a roof is a house; a house without one is a project. By five the roof is on, and the windows are still very good holes.',
        'Vasile calls Torino on your telephone. «It has a roof,» he says. Marian says he will come in August, to see.',
      ],
      after: () => this.finish('casaMarian', o),
    });
  };

  P.pillarScene = async function () {
    if (!atStage('casaPaznic', 40)) return;
    const o = F().cp_draft ? 'A' : 'B';
    await this.scene({
      title: 'AL CINCILEA STÂLP', sub: 'DRUMUL COMBINATULUI 4 · EIGHT IN THE MORNING', hours: 4,
      paras: o === 'A' ? [
        'Paznicul Dumitru comes down the Drumul Combinatului at eight without his cap, the notice in a plastic folder under his arm. The stamp of the Prefecture is on it, round and purple. He has read it nine times.',
        'Cip-Cip has the mortar ready. The fifth pillar, the one in spirit, is for the man of the house to begin: the Paznic lays the first brick as if he were guarding it, then the second, and at noon Cip-Cip has to take the trowel off him.',
        'At noon he calls Valencia. «Mioara. I have stopped guarding.» A long silence, then a woman\'s voice, very far away, and Spanish radio behind it: «Then come and fetch us at Easter.» He says he will. He says he will stand at the bus stop. He says he is good at standing.',
      ] : [
        'Paznicul Dumitru comes down at eight with the notice. The stamp is the Primărie\'s: round, red, not the right one. He knows; he has read it nine times. «It will do,» he says. «Until further notice.»',
        'He lays the first brick of the fifth pillar with Cip-Cip. Every few minutes he looks up the road towards the Combinat, as if somebody might come and take it back.',
        'By evening he has moved his chair from the gate of the Combinat to the gate of number four. He guards it now. It is a better house to guard. Nobody has told Mioara yet.',
      ],
      after: () => this.finish('casaPaznic', o),
    });
  };

  P.reopenScene = async function () {
    if (!atStage('redeschiderea', 30)) return;
    const f = F(), acts = actsReady(), o = acts >= 4 ? 'A' : 'B';
    const film = this.outcome('proiectia') === 'A' && Q().isSucceeded('proiectia');
    const A = [
      f.rd_school && 'The third class recites a poem called «Borcanul» by an author Doamna Lăcrămioara will not name; Ionuț forgets the second verse and Maricica says it for him, and the third, and the fourth.',
      f.rd_choir && 'Bank-Cor sings — Dorel, Remus and Mihai, in their boaters — a song from 1996, when they were the choir of the cămin before they were a bank, and nobody mentions the interest.',
      f.rd_nuya && 'Nuya plays from his tricycle on the stage until the grandmothers dance, which Baba Veta denies the next day, in detail.',
      f.rd_sandu && 'Domnul Sandu serves his ciorbă from the buffet and runs out at eleven, and stands there with the ladle, offended and delighted.',
      f.rd_bebe && 'Nea Bebe runs the bar of the cămin as if it were the rival of his own inn, and charges half.',
      film && 'After midnight, by popular demand, the Jurnalul Zacuștii of 1979 again.',
      f.rd_turbo && 'Turbo backs the black Dacia up to the door and plays the discotecă of 1998 off a cassette; the last song stops at 23:47, as it did then, and the hall sings the rest.',
    ].filter(Boolean);
    const seated = CHAIR_IDS.filter((k) => Q().isSucceeded(ROADS.pnm.chairs[k]) && this.outcome(ROADS.pnm.chairs[k]) === 'A').map((k) => CHAIR_NAMES[k]);
    await this.scene({
      title: 'REDESCHIDEREA', sub: 'THE CĂMINUL CULTURAL · SATURDAY NIGHT', hours: 4,
      paras: [
        `Doamna Floarea at the door with the new tablecloth over her arm, daring anybody. The hall swept, the chairs out from under their sheets, garlands from the stage to the buffet${f.caminRenovated ? ', and on the portico the board of the Meșteri: TERMEN: RESPECTAT' : ''}.`,
        ...(A.length ? A : ['There is no programme to speak of: a radio on the stage, and the grandmothers, who brought their own chairs out of habit.']),
        o === 'A' ? 'Moș Pantelimon stands by the door all night, counting the people who come in, out of habit, and does not write it down.' : 'Not many came. Those who came stayed late, and swept up after.',
      ],
      lines: seated.length ? seated : null, linesHead: 'AT THE LONG TABLE',
      after: () => this.finish('redeschiderea', o),
    });
  };

  P.stoneScene = async function () {
    if (!atStage('ciorbaPiatra', 20)) return;
    const f = F(), o = stoneIn() >= 6 ? 'A' : 'B';
    const brought = [
      f.sp_fasole && 'the Bean brings beans', f.sp_ciuperci && 'the Mushroom brings mushrooms',
      f.sp_ceapa && 'Baba Veta brings onions and does not say where from', f.sp_cartofi && 'Baba Ileana a sack of potatoes',
      f.sp_paine && 'Tanti Leni twelve loaves', f.sp_leustean && 'Doamna Floarea the leuștean — «at the END»',
      f.sp_smantana && 'Baba Maria a jar of smântână and an opinion', f.sp_tuica && 'Nea Bebe țuică, for the cooks',
      f.sp_ardei && 'Gheri hot peppers, and stands guard over them', f.sp_sare && 'Moș Ilarion, down from his forest, a pinch of salt',
    ].filter(Boolean);
    const pot = f.sp_ceaun ? 'the Ceaunari\'s big ceaun — Fănel came with it, and stirs it clockwise —' : 'his own ceaun';
    const glare = f.sp_fasole && f.sp_ciuperci ? ' The Bean and the Mushroom glare at each other over the pot.' : '';
    await this.scene({
      title: 'CIORBA DIN PIATRĂ', sub: 'THE SQUARE · THE EVENING BEFORE THE ELECTION', hours: 1.5,
      paras: o === 'A' ? [
        `At half past four Domnul Sandu puts ${pot} on a fire by the statue, fills it with water, and drops in a stone from the Twelve Metres. «Ciorbă,» he announces. People come to laugh.`,
        `Then ${brought.join('; ')}.${glare}`,
        'By six the whole valley is eating from one ceaun, standing up, in the square, arguing about the beans. The Mayor\'s people eat too, two bowls each. At the end Sandu fishes out the stone, washes it, and puts it in his pocket. «For the next election,» he says.',
      ] : [
        `Domnul Sandu puts ${pot} on a fire by the statue, fills it with water, and drops in a stone from the Twelve Metres. «Ciorbă,» he announces. People come to laugh, and some stay.`,
        `${brought.length ? `Into the pot go only a few things — ${brought.join('; ')} — ` : 'Nothing much goes into the pot — '}not enough for a ciorbă: it is a soup, honest and thin. A few people eat it standing up.`,
        'Sandu says it is the best soup of his life, which, from Sandu, is an insult.',
      ],
      after: () => this.finish('ciorbaPiatra', o),
    });
  };
}
