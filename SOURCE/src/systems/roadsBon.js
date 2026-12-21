// The nights of the third road (1.1.0): the salt given back at sunset, the ring under the third oak at
// midnight, the eleventh layer, the lid made at one bench, the Liga standing still for twelve hours,
// the letter on the bus, the brick at dawn, the rest of the night of 17 October 1998 and a telephone
// call from Treviso. Each is told as a page (RoadsSystem.scene) and ends its quest. (And the fast of
// the agheasmă: whatever is eaten before the evening bell breaks it.)
import { G } from '../game.js';
import { events } from '../engine/events.js';

const F = () => G.flags;
const Q = () => G.quests;
const atStage = (q, ...n) => n.includes(Q().stage(q)) && Q().isActive(q);

// the fast: from the morning bell to the evening bell, nothing eaten (data/questsBonRoad.js: agheasma)
events.on('item:used', (e) => {
  const f = G.flags, C = G.clock;
  if (!f || !C || !e?.def?.food) return;
  if (f.ag_fastDay === C.day && C.hours < 18 && Q()?.isActive('agheasma')) {
    if (f.ag_broken !== C.day) setTimeout(() => G.ui?.notify('You ate. The fast is broken — the Părinte will know by the smell. (Another day, before nine.)'), 600);
    f.ag_broken = C.day;
  }
});

export function installBonScenes(RS) {
  const P = RS.prototype;

  P.saltScene = async function (o) {
    if (!atStage('sare1612', 30)) return;
    const monk = !!F().iugaDefeated;
    await this.scene({
      title: 'SAREA DIN 1612', sub: monk ? 'THE REFECTORY OF THE MONASTERY · AN HOUR OF ONIONS' : 'THE CONAC ON THE PLATEAU · AT SUNSET', hours: monk ? 1 : 0.5,
      paras: monk ? [
        'An hour of onions, side by side, without a word: her knife fast, yours slow; her bowl of skins, yours. Somewhere in the second half of it you start to cry, and she nods, as if that had been the point.',
        'At the end she wipes her knife on her apron, takes the grey stone salt cellar from beside her bowl — the one she has kept near her since 1947 — and pushes it across the table to you with one finger.',
        '«It was never very good salt,» says Mădălina Iuga. «Tell the Abbot I said so.» She picks up the next onion.',
      ] : [
        'You sit on the stool beside her rocking chair and say nothing, and she says nothing, and the sun goes down behind the rim of the cirque, very slowly, the way it does on the plateau, where nothing hurries.',
        'When it is gone she reaches out without looking and takes the grey stone salt cellar off her table, the one with the lid, and holds it a moment. «Seventy-nine years,» she says. «Nobody asked.»',
        'She gives it to you. «It was never very good salt,» says Mădălina Iuga. «Tell the Abbot I said so.» Then she rocks, and you understand that you may go.',
      ],
      after: () => this.finish('sare1612', 'A'),
    });
  };

  P.midnightScene = async function () {
    if (!atStage('ciupercaMiezului', 30)) return;
    await this.scene({
      title: 'CIUPERCA DE LA MIEZUL NOPȚII', sub: 'PĂDUREA MARE · UNDER THE THIRD OAK', hours: 1.5,
      paras: [
        'Half past eleven under the third oak: Nea Hribu, Gălbior, Ghebe and Zbârciog, standing in a half-circle, and a space left for you. No lamp. No word. The forest makes all the noises a forest makes when it thinks nobody is listening.',
        'At midnight, between the roots, something comes up through the leaves: a ring of small mushrooms, pale, and then not pale — each with a light in it like a coal breathing. Nobody moves. Ghebe\'s eyes are wet. An owl decides not to say anything.',
        'When the light begins to go Nea Hribu kneels, picks one, and puts it in your hand without a word. Then the four of them turn and walk home in the dark, and you walk with them, and at the edge of the forest Zbârciog says, very quietly, the first word in two hours: «Good.»',
      ],
      after: () => this.finish('ciupercaMiezului', 'A'),
    });
  };

  P.layerScene = async function () {
    if (!atStage('stratul11', 30)) return;
    await this.scene({
      title: 'STRATUL UNSPREZECE', sub: 'THE TEMPLE OF THE ONION · THURSDAY, MIDNIGHT', hours: 1,
      paras: [
        'Under the rug, by candlelight: the four brothers round the Great Onion, its eleven painted layers lit from inside. Dr. Ceapă takes the small knife; Nea Gică holds the candle; Moș Pantelimon holds the bowl; Baba Veta holds your hand, very hard.',
        'They peel the eleventh layer together, slowly — four pairs of hands on one blade — and it comes away whole: a thin bright curve of painted skin, the outermost picture, the one of 1989. Everybody weeps. Dr. Ceapă says it is the onion. Baba Veta says it is not.',
        'They lay it in a cloth and give it to you, folded. Under it, the Great Onion has ten layers now, and is lit from inside a little more brightly, which Nea Gică says he predicted.',
      ],
      after: () => this.finish('stratul11', 'A'),
    });
  };

  P.lidScene = async function () {
    if (!atStage('capacul', 30)) return;
    await this.scene({
      title: 'CAPACUL', sub: 'MĂRSIA\'S WORKSHOP · BORCANU DE SUS · AFTER THE ONE O\'CLOCK BUS', hours: 3.5,
      paras: [
        'Cip-Cip gets off the one o\'clock at Borcanu de Sus with a slipper in his pocket, for balance, and walks up to the workshop. Mărsia is at the gate with his mask pushed up. Neither says hello. Nea Ilie, in the bus, does not drive away.',
        'At one bench, for three hours: Mărsia cuts the lid out of a sheet of iron and beats it round; Cip-Cip cuts the thread, true, with a file, and swears at it; Costel fits the ring of rubber out of the door of the Dacia. Twice it nearly comes to slippers. Twice it does not.',
        'At half past four the lid goes on a jar from the shelf, and turns, and closes like a door. The three of them look at it. Mărsia says: «Like Lucreția\'s.» Cip-Cip says: «Better.» They do not argue about it, which has never happened.',
      ],
      after: () => this.finish('capacul', 'A'),
    });
  };

  P.vigilScene = async function () {
    if (!atStage('faraRosii', 30)) return;
    await this.scene({
      title: 'O ZI FĂRĂ ROȘII', sub: 'IN FRONT OF THE ȘAPCA · SATURDAY, EIGHT IN THE MORNING TO EIGHT AT NIGHT', hours: 12,
      paras: [
        'Eight in the morning: the Liga Anti-Roșie in front of the Șapca, in a line, without placards and without the megaphone — Domnul Vânătoru, Doamna Sofica, Nea Marin, Lili, and you. Nobody says anything. The third class comes at ten, with the petition, and stands too.',
        'Customers come, see the line, and do not go in; nobody stops them; they just do not. At noon Tinel brings hot dogs without ketchup. At four Doamna Rodica comes out and looks at the line for a long time, and goes back in.',
        'At eight in the evening she comes out again, with the key, and puts a piece of cardboard in the window: «ÎNCHIS DUMINICĂ — INVENTAR». Then she gives you the cardboard\'s twin, «for the receipt». Domnul Vânătoru does not shout. It is the first time in thirty-five years.',
      ],
      after: () => this.finish('faraRosii', 'A'),
    });
  };

  P.letterScene = async function () {
    if (!atStage('scrisoarea', 30)) return;
    await this.scene({
      title: 'SCRISOAREA', sub: 'THE BUS STOP · THE RODAC TRAC TO BORCANU DE SUS', hours: 1,
      paras: [
        'Nea Ilie puts the letter inside his jacket and drives the Rodac Trac up the provisional road to Sus, to the post office, which is a window in the dispensary on Tuesdays.',
        'Vasile stands at his fence and watches the bus go round the bend. He has watched every bus since 1998, for somebody getting off. This is the first one he has watched for something going.',
        'When the bus is gone he takes his hand off the fence, puts it in his coat pocket, and leaves it there. Doamna Lăcrămioara has kept a copy, in her register, «for the receipt»; she gives it to you.',
      ],
      after: () => this.finish('scrisoarea', 'A'),
    });
  };

  P.dawnPillarScene = async function () {
    if (!atStage('stalpul5', 30)) return;
    await this.scene({
      title: 'STÂLPUL CINCI', sub: 'DRUMUL COMBINATULUI 4 · AT DAWN', hours: 1.5,
      paras: [
        'Six in the morning. Paznicul Dumitru, who slept in a bed for the first time since 1991, comes down the road shaved, in a clean shirt, without his cap — you have his cap — and Cip-Cip is at number four with the mortar mixed.',
        'The fifth pillar, the one in spirit: the Paznic lays the first brick of it slowly, taps it level with the handle of the trowel, and looks at it the way he looks at the Combinat at night. Then he lays the second, and stops, and gives it to you.',
        '«For your receipt,» he says. «Bring back the cap.» You do. He puts it on, salutes the pillar, and walks back up to the Combinat to sleep in the afternoon, like a man with a house.',
      ],
      after: () => this.finish('stalpul5', 'A'),
    });
  };

  P.discoScene = async function (o) {
    if (!(o === 'A' ? atStage('maiTarziu', 30) : Q().isActive('maiTarziu'))) return;
    await this.scene({
      title: '23:47', sub: o === 'A' ? 'THE CĂMINUL CULTURAL · SATURDAY NIGHT' : 'THE FOREST ROAD · TWO HUNDRED', hours: 1,
      paras: o === 'A' ? [
        'Eleven o\'clock: the hall dark but for Costel\'s wire in the fuse box, the big speakers of the Combinat on the stage, Turbo\'s father\'s stereo between them, and the cassette of 17 October 1998 going round. Moș Pantelimon stands where the turntable was, out of habit.',
        'Half the village comes, the half that was there in 1998, in the clothes they wore. They dance to the same songs in the same order, older. At 23:46 everybody stops dancing. At 23:47 the tape stops, in the middle of a word, exactly as it did.',
        'In the silence Nuya rides his tricycle up onto the stage and sings the rest: one word — «mâine» — and then the tune, to the end, the way he sang it outside the door twenty-eight years ago. The hall finishes the night. Turbo takes the cassette out and gives it to you: part B, at last.',
      ] : [
        'The black Dacia on the forest road at two hundred, the windows down, the cassette of 17 October 1998 going round in Turbo\'s father\'s stereo, the trees going past like a crowd.',
        'At 23:47 — on the tape, not on the clock — it stops, in the middle of a word. Turbo hums the rest, wrong, at two hundred. The wolves of the old road hear it, and nobody else.',
        'He gives you the cassette at the Autogara, and goes back to his grandfather\'s fire without a word. It is the end of the song. It is not the end of the night.',
      ],
      after: () => this.finish('maiTarziu', o),
    });
  };

  P.callScene = async function () {
    if (!atStage('oalaTreviso', 30)) return;
    await this.scene({
      title: 'TELEFON DIN TREVISO', sub: 'THE MAGAZIN MIXT · SUNDAY, EIGHT IN THE EVENING', hours: 1,
      paras: [
        'At eight the black telephone on the wall of the Mixt rings. Tanti Leni goes into the storeroom and counts tins very loudly. Sandu, in his apron, lets it ring three times, from habit, and picks it up on the fourth.',
        '«Pronto? …Eu sunt.» Forty minutes: the ciorbă, the meatballs, the parmigiano nobody asked about, the queue, the planks across the mud. In the storeroom the tins stop being counted. On the other end, in Treviso, somebody laughs twice.',
        'When he puts the receiver down he stands for a while with his hand on it. Then he walks across the road to his stand, takes down the pot from Treviso, polished, dented on one side, and gives it to you. «I told her,» he says. «I had something to tell her.»',
      ],
      after: () => this.finish('oalaTreviso', 'A'),
    });
  };
}
