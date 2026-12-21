// The days of the corrupt road (1.1.0): the sermon with a Caesar in it, the handcart by daylight,
// the Primărie's free bulion, the red beans on fight day, the children's map at dawn, the stove on
// the plateau, the auditor, the Zacuscă Law, two houses changing hands, the family's banquet and
// Sandu's ciorbă in paper bowls. Each is told as a page (RoadsSystem.scene) and ends its quest.
import { G } from '../game.js';

const F = () => G.flags;
const Q = () => G.quests;
const atStage = (q, ...n) => n.includes(Q().stage(q)) && Q().isActive(q);

export function installPlmScenes(RS) {
  const P = RS.prototype;

  P.predicaScene = async function (o) {
    if (!atStage('predica', 40)) return;
    await this.scene({
      title: o === 'A' ? 'DAȚI CEZARULUI' : 'FIUL RISIPITOR', sub: 'BISERICA BORCANU DE JOS · SUNDAY, THE SERMON', hours: 1.5,
      paras: o === 'A' ? [
        'The front pew is empty: at eight Taxi Caxi took Baba Maria, Baba Veta, Baba Ileana and Tanti Lenuța up the hill to the monastery, singing, with sandwiches from the Șapca. Father Borcan is singing the Liturgy for them at this moment, all three monks, delighted.',
        'In Borcanu Părintele Haralambie reads Doamna Rodica\'s sermon off a typed page, without lifting his eyes: «Dați Cezarului ce este al Cezarului.» And the Caesar, in capitals, is PĂTLĂGEANU. The Mayor nods in the second pew. Doamna Rodica counts the congregation and finds it correct.',
        'At one the taxis come back down. Baba Maria gets out, looks at the faces coming out of the church, and knows everything within a minute, which is slow for her.',
      ] : [
        'The front pew is at the monastery, on the Șapca\'s pilgrimage. In Borcanu Părintele Haralambie lays the typed page aside and preaches the prodigal son, from memory.',
        '«…and a young man came back to us, whom the family had sent,» he says, and says your name, twice, and looks at you over the candles. The Mayor in the second pew looks round to see who you are. Doamna Rodica already knows, and is weighing the envelope in her head.',
        'After the Liturgy the Cutia Milei is fuller than usual, by about half of something.',
      ],
      after: () => this.finish('predica', o),
    });
  };

  P.poartaScene = async function () {
    if (!atStage('poarta', 40)) return;
    await this.scene({
      title: 'POARTA DIN STÂNCĂ', sub: 'BEHIND THE MONASTERY · BY DAYLIGHT', hours: 4,
      paras: [
        'At ten in the morning, for the first time in twenty years, the gate of iron bars in the rock behind the monastery swings open in daylight, and the handcart of the plateau comes out of the dark of the old tunnel, squeaking on its one wheel.',
        'Gogonea pushes; Pătlăgel walks in front with a hand over his eyes, as if the sun were a policeman. Forty crates stamped «IUGA — PLATOU — 1921», past the vegetable garden, past Brother Paftenie, who is planting something from a tin and does not look up.',
        'Brother Chiril stands at the gatehouse with his key on its nail and counts the crates aloud, as he would count the Hours. Father Borcan watches from the church door, makes a small cross in the air, and goes inside, where it is darker.',
      ],
      after: () => this.finish('poarta', 'A'),
    });
  };

  P.cazanScene = async function (o) {
    if (!atStage('cazanPrimariei', 40)) return;
    await this.scene({
      title: 'BULIONUL PRIMĂRIEI', sub: 'THE SQUARE · AT NOON', hours: 3,
      paras: [
        'The Ceaunari bring the Communal Cauldron of 1952 into the square on their own cart and set it on their own fire; nobody from the Primărie is allowed to touch it. Fănel stirs, clockwise. Moș Iancu sits on a crate with his back to the banner.',
        o === 'A'
          ? 'The banner says «PRIMĂRIA VĂ HRĂNEȘTE». The Mayor ladles the first bowl himself, for the photograph, and spills it. Then the village queues — the whole of it, because bulion is bulion — and eats out of paper cups with a crown on them.'
          : 'The banner says «PRIMĂRIA VĂ HRĂNEȘTE», and under it, smaller, the invoice: forty litres of bulion bought from the Șapca at cost and sold to the Primărie at three times, stamped by Doamna Mirela, paid to you. The village eats; the bulion is the same whoever pays.',
        'Turbo walks round the square twice with his hands in his pockets and no fines. At three the Ceaunari take their cauldron home on their cart and wash it in the stream for an hour, in silence.',
      ],
      after: () => this.finish('cazanPrimariei', o),
    });
  };

  P.fasoleScene = async function (o) {
    if (!atStage('fasoleaRosie', 40)) return;
    await this.scene({
      title: 'FASOLE ROȘIE', sub: 'THE SQUARE · WEDNESDAY, THE FIGHT', hours: 2,
      paras: o === 'A' ? [
        'Wednesday, four o\'clock: the Fasolari come into the square with their bats, the Ciupercari with theirs, as every week. In the window of the Șapca, a pyramid of jars: «FASOLE ROȘIE — CU BINECUVÂNTAREA TURNULUI FASOLEI», a bean in a circle, and Mitruț Păstaie\'s face, smiling.',
        'Teofil Fasolescu stops in the middle of the square. The Ciupercari stop too, and then, for the first time in the history of the valley, start to laugh at the Fasolari instead of hitting them, which is worse.',
        'There is no fight that Wednesday. The Fasolari break three bats on the Șapca\'s shelf and pay for the shelf. Fasolică is found asleep under the statue, without his seal, and without his hat.',
      ] : [
        'Wednesday: the fight in the square, and at the edge of it, on a table, your jars — beans, the Fasolari\'s own iahnie, and on every lid, pressed in red wax, a bean in a circle: the seal of the Tower of the Bean.',
        'They sell before the first bat is swung. The Ciupercari buy six, to have proof. Tinel watches from his stand with his arms folded and a small, unwilling admiration.',
        'Then Teofil Fasolescu sees the seal on a lid, and turns very slowly towards Fasolică, who is wearing his hat pulled down to his ears.',
      ],
      after: () => this.finish('fasoleaRosie', o),
    });
  };

  P.mushroomScene = async function () {
    if (!atStage('ciuperciSapca', 40)) return;
    await this.scene({
      title: 'LOCURILE', sub: 'PĂDUREA MARE · AT DAWN', hours: 3,
      paras: [
        'At six, at the edge of the forest by the ranger\'s hut: Gogonea and Pătlăgel, with the Șapca\'s baskets and the children\'s map, turned the wrong way up. Pădurarul Silviu watches them go in from his doorstep and fills in a form about it.',
        'They follow the marks: Maricica\'s hrib, drawn properly, under the third oak; Ionuț\'s X on a beech; and Gigel\'s mark, which turns out to be a ring of mushrooms that nobody, not even the Ciupercari, knew was there. By nine the baskets are full.',
        'On the way out they meet Gălbior, Ghebe and Zbârciog coming in with empty baskets. Nobody says anything. The Ciupercari stand aside on the path and let the Șapca pass, the way you stand aside for a funeral.',
      ],
      after: () => this.finish('ciuperciSapca', 'A'),
    });
  };

  P.carteScene = async function (o) {
    if (!atStage('carteaCepei', 40)) return;
    await this.scene({
      title: o === 'A' ? 'SOBA DOAMNEI IUGA' : 'ASIGURAREA', sub: 'THE CONAC ON THE PLATEAU', hours: o === 'A' ? 4 : 0.5,
      paras: o === 'A' ? [
        'Eleven school registers, tied with string: the minutes of the Brotherhood of the Onion, every Thursday from 1948. Mădălina Iuga feeds them to her stove one at a time and reads none of them; she knows what is in the first.',
        'The first: «1948. We saw her, in 1947, come out of the archive of the monastery with a basket of tomatoes and the hrisov under them. We say nothing. We write.» It burns like the others, and smells of onion.',
        'By evening the stove is warm and the Brotherhood has no past. Doamna Iuga rocks, and thanks you, and gives you a tomato from the glasshouse, which is the highest honour on the plateau and tastes like one.',
      ] : [
        'You tell her you have read it. Mădălina Iuga stops rocking. It is the only time anyone on the plateau has seen her stop.',
        '«1948. We saw her, in 1947, come out of the archive of the monastery with a basket of tomatoes and the hrisov under them.» You do not say the line. You do not need to; she can see you know it.',
        'She smiles with all her teeth and offers you a tomato, which you do not eat. On the way down through the tunnel you hold the bag with both hands.',
      ],
      after: () => this.finish('carteaCepei', o),
    });
  };

  P.devizScene = async function (o) {
    if (!atStage('devizul', 40)) return;
    await this.scene({
      title: 'AUDITORUL', sub: 'THE CĂMINUL CULTURAL · TEN IN THE MORNING', hours: 2,
      paras: [
        'The county\'s auditor gets off Nea Ilie\'s bus with a briefcase and a cold and walks to the cămin. The Mayor meets him at the door with the estimate in a plastic folder: «works executed: 87%», signed by Cip-Cip, Mărsia and Costel.',
        'He looks at the dust, the sheets over the chairs, the portico that leans, the board «ÎNCHIS PENTRU RENOVARE». He looks at the estimate. He looks at the twenty-two photographs of the same brick. He blows his nose and writes «conform».',
        o === 'A'
          ? 'He goes back on the afternoon bus. The Meșteri watched it all from across the road and did not look at each other once.'
          : 'At the bottom of the estimate, under the Meșteri, a fourth line: «Consultant:» — your name, and a fee. He approves it too. The Meșteri see your name under theirs, and Mărsia spits, carefully, away from his son.',
      ],
      after: () => this.finish('devizul', o),
    });
  };

  P.legeScene = async function (o) {
    if (!atStage('legeaZacustii', 40)) return;
    await this.scene({
      title: 'LEGEA ZACUȘTII', sub: 'THE PRIMĂRIE AND THE SQUARE · SATURDAY, TEN O\'CLOCK', hours: 1,
      paras: [
        'In the council room of the Primărie, at ten, seven councillors vote Hotărârea nr. 1/2026, «the zacuscă of the commune of Borcanu contains tomatoes, according to tradition». Seven for. The Mayor reads it out twice.',
        o === 'A'
          ? 'In the square, at ten, Domnul Vânătoru marches. Doamna Sofica is at the dispensary at Sus, Nea Marin is collecting his file, Lili is at the Șapca with nothing in her bag. He marches round the statue alone, in a circle, without a megaphone, shouting «Jos roșiile» in his own voice, which carries less than he thought.'
          : 'In the square, at ten, Domnul Vânătoru marches alone, with his own megaphone, bought back from you with the dues of 1991. «JOS ROȘIILE!» It carries all the way to the council room. The councillors vote louder.',
        'On the third lap Agent-șef Bulă takes his placard «for the archive», and he lets it go.',
      ],
      after: () => this.finish('legeaZacustii', o),
    });
  };

  P.casaTinelScene = async function (o) {
    if (!atStage('casaTinel', 40)) return;
    await this.scene({
      title: o === 'A' ? 'BENEFICIAR: PĂTLĂGEANU CONSTANTIN' : 'BENEFICIAR:', sub: 'STRADA PRINCIPALĂ 7 · IN THE MORNING', hours: 2,
      paras: o === 'A' ? [
        'The Mayor hands Tinel the key of number seven in front of the gate, for the photograph; there is no door yet, so the key is ceremonial. Tinel holds it up. Doamna Rodica straightens his collar.',
        'Cip-Cip stands by his pile of bricks of 1998 and whistles, softly, without the cip. Tinel puts his hot-dog grill in the empty window and lights it.',
        'At the bus stop across the road Vasile leans on the fence, on the outside of it now. When the bus comes he looks at the people getting off, as always, in case.',
      ] : [
        'The permit says «Beneficiar:» and then your name, in your hand, stamped twice by a Mayor who did not read it. Doamna Rodica reads it, slowly, and smiles at you as if you were a tax.',
        'Cip-Cip gives you a key to a house with no door. You stand in the yard where Marian stands every August. It is a good yard.',
        'Vasile leans on your fence. You do not ask him to stop.',
      ],
      after: () => this.finish('casaTinel', o),
    });
  };

  P.casaBanciiScene = async function (o) {
    if (!atStage('casaBancii', 40)) return;
    await this.scene({
      title: o === 'A' ? 'EXECUTAREA SILITĂ' : 'CUMPĂRĂTORUL', sub: 'DRUMUL COMBINATULUI 4 · IN THE MORNING', hours: 2,
      paras: [
        'Bank-Cor sings the transfer in the yard of number four, in three voices, in boaters: «♪ Mi-o-a-ra… Va-len-ci-aaa… ♪». Feri stands at the new lock with his arms folded. Relu holds the paper.',
        o === 'A'
          ? '«♪ …the house is the baaank\'s! ♪» The paper goes into Relu\'s book. Mioara\'s house is Bank-Cor\'s, which is the family\'s; the fifth pillar stays in spirit, and Feri says he will sleep here on Tuesdays.'
          : '«♪ …the house is the bu-yer\'s… ♪» — in a minor key, because private property is always a little sad. Relu hands you the paper. You own a house with four pillars, one in spirit, and a Paznic.',
        'Paznicul Dumitru comes down from the Combinat at the end of his night, sees the choir, stands to attention, and listens to the end. Then he salutes, and goes back up the road to guard nothing.',
      ],
      after: () => this.finish('casaBancii', o),
    });
  };

  P.banchetScene = async function (o) {
    if (!atStage('banchetul', 30)) return;
    const f = F();
    await this.scene({
      title: 'BANCHETUL', sub: 'THE CĂMINUL CULTURAL · SATURDAY NIGHT', hours: 3,
      paras: [
        'The long table under the stage, white cloths, Nea Bebe\'s sarmale, the Mayor at the head and Doamna Rodica beside him counting the guests; and at the far end, upright, in black and red, Mădălina Iuga, who came down through her tunnel for it and eats nothing.',
        `Bank-Cor sings. Outside the windows the village stands in the dark and looks in${f.bq_nuya ? '; under the window Nuya sings something in Csángó, louder than the choir' : ''}.${f.pantiDirector ? ' Moș Pantelimon, Director, stamps every ticket at the door, whether it needs it or not.' : ''}`,
        o === 'A'
          ? 'Moș Ilarion sits at the door with the cash box of 1989 and gives everybody the right change, Pătlăgeni included, without a word. At midnight Gheri\'s shawarma comes in, and the family eats it with knives and forks.'
          : 'You sit at the door with a cash box and sell the tickets yourself; the box gets heavy by ten. Mădălina Iuga watches you count from the far end of the table, all evening, without blinking. At midnight Gheri\'s shawarma comes in.',
      ],
      after: () => this.finish('banchetul', o),
    });
  };

  P.ciorbaElectoralaScene = async function (o) {
    if (!atStage('ciorbaElectorala', 40)) return;
    await this.scene({
      title: 'CIORBA ELECTORALĂ', sub: 'DOMNUL SANDU\'S GATE · FROM NINE', hours: 3,
      paras: [
        'Two ceaune at Sandu\'s gate, steaming, and a queue down the twelve metres of mud, on Cip-Cip\'s planks. Sandu ladles; the paper bowls go out two hundred, then four hundred.',
        o === 'A'
          ? 'On every bowl a round red sticker: «CU SPRIJINUL PLM». Sandu sticks each one on crooked, on purpose. The Pătlăgeni\'s cousins eat two bowls each; the village eats one, and reads the sticker, and eats.'
          : 'On every bowl your sticker, and the price: half of Sandu\'s. The queue does not care whose face it is. Sandu does; he asks, every bowl.',
        'At two the ceaune are empty. Sandu takes the Primărie\'s promise out of his breast pocket, reads it again — «before the first snow» — and looks at the sky.',
      ],
      after: () => this.finish('ciorbaElectorala', o),
    });
  };
}
