// THE WORDS OF THE CORRUPT ROAD (1.1.0): the twelve favours of the family (the twelfth, the bloc's: dialoguesBloc.js) and Sandu's ciorbă with a
// sticker. Every option is tagged with its road and quest (road, q, who) for tests/roads coverage.
import { add, addTo } from './dialoguesRoads.js';

const PLM = (c) => c.side() === 'plm';
const st = (c, q) => c.quest(q);
const active = (c, q, n) => c.active(q) && (n == null || c.quest(q) === n);
const fresh = (c, q) => !c.G.quests.state[q];
const R = (c) => c.G.roads;
const day = (c) => c.G.clock.day;
const T = (q, o) => ({ ...o, road: 'plm', q });
const later = (fn, ms = 400) => setTimeout(fn, ms);

export function applyPlmDialogues(D) {
  // ================================================================ THE GIVERS: who hands out which favour
  add(D, 'rodica', {
    front: [
      T('predica', { text: 'Does the family need a favour from the Church, Doamna Rodica?', cond: (c) => PLM(c) && fresh(c, 'predica'), next: 'pdStart' }),
      T('ciuperciSapca', { text: 'And from the Ciupercari?', cond: (c) => PLM(c) && fresh(c, 'ciuperciSapca'), next: 'csStart' }),
      T('casaTinel', { text: 'And the brick house at Strada Principală 7?', cond: (c) => PLM(c) && fresh(c, 'casaTinel'), next: 'ctStart' }),
      T('ciuperciSapca', { text: 'The map of Pădurea Mare, with the places marked.', cond: (c) => active(c, 'ciuperciSapca', 30) && c.has('hartaPadurii'), next: 'csA' }),
    ],
    nodes: {
      pdStart: { text: '(She does not stop counting.) On Sunday the Părinte preaches. On the Sunday before an election he preaches continuity: «Dați Cezarului ce este al Cezarului», and the Caesar has a name. Here is the text, in my hand, and an envelope for him. Doamna Mirela types; the Părinte does not read handwriting, only envelopes. (She looks up.) And the front pew — Maria and her three — walks out of any sermon that has a party in it. On Sunday morning they had better be somewhere holy and far away.', action: (c) => { c.startQuest('predica'); c.give('plicPreot'); }, next: 'hub' },
      csStart: { text: 'Mushrooms. The Șapca sells everything except mushrooms, because six men in a tower know where they come up and tell nobody. (She smiles like the till.) Children, dear, see everything, and tell everybody. Three children, a map, and a hot dog each: Tinel has the hot dogs.', action: (c) => c.startQuest('ciuperciSapca'), next: 'hub' },
      ctStart: { text: 'Permit number seven of 1998. «Beneficiary:» — and a dash. (She taps the counter.) A blank, dear, is a vacancy. My husband\'s nephew needs a house; Tinel cannot sell hot dogs from a stand for ever. Bring me the permit, the old man\'s signature and the builder\'s word, and the Mayor fills in the blank.', action: (c) => c.startQuest('casaTinel'), next: 'hub' },
      csA: { text: '(She unfolds it on the counter, over the receipts.) A hrib, an X, and — what is this? (Gigel\'s mark.) It does not matter. (She folds it into her ledger.) Gogonea and Pătlăgel go in tomorrow at dawn, with baskets. Come and watch; it is educational.', action: (c) => { c.take('hartaPadurii'); c.set('csDay', day(c) + 1); c.setStage('ciuperciSapca', 40); }, next: 'hub' },
    },
  });
  add(D, 'primar', {
    front: [
      T('cazanPrimariei', { text: 'Does the family need a favour from the Ceaunari, Domnule Primar?', cond: (c) => PLM(c) && fresh(c, 'cazanPrimariei'), next: 'czStart' }),
      T('devizul', { text: 'And from the Meșteri?', cond: (c) => PLM(c) && fresh(c, 'devizul'), next: 'dvStart' }),
      T('legeaZacustii', { text: 'And the Liga Anti-Roșie?', cond: (c) => PLM(c) && fresh(c, 'legeaZacustii') && c.liga() !== 'won', next: 'lzStart' }),
      T('cazanPrimariei', { text: 'The Communal Cauldron is ready, with Fănel to stir.', cond: (c) => active(c, 'cazanPrimariei', 30), next: 'czWay' }),
      T('devizul', { text: 'The estimate for the cămin, signed by three Meșteri.', cond: (c) => active(c, 'devizul', 30), next: 'dvWay' }),
      T('legeaZacustii', { text: 'The Liga is taken apart. Domnul Vânătoru is alone.', cond: (c) => active(c, 'legeaZacustii', 30), next: 'lzA' }),
      T('carteaCepei', { text: 'Sign this, Domnule Primar: a decision for Moș Pantelimon.', cond: (c) => active(c, 'carteaCepei', 30) && !!c.flag('cc_drafted') && !c.has('decizieDirector') && !c.has('carteaCepei'), next: 'ccSign' }),
      T('casaTinel', { text: 'Permit no. 7 of 1998, with the blank after «beneficiary».', cond: (c) => active(c, 'casaTinel', 30), next: 'ctWay' }),
      T('ciorbaElectorala', { text: 'Sign this promise of asphalt for Domnul Sandu\'s twelve metres.', cond: (c) => active(c, 'ciorbaElectorala', 20) && !!c.flag('ce_typed') && !c.has('promisiuneAsfalt'), next: 'ceSign' }),
    ],
    nodes: {
      czStart: { text: 'Bulion! Free, for the whole commune, from the Primărie, out of the Communal Cauldron of 1952, the evening before — no: any day; free bulion is always the evening before something. (He leans back.) The Ceaunari say their cauldron cooks for the village and not for a party. It IS for the village. From the party. Old Iancu decides; old Iancu has a grandson with forty-seven fines. Tell Bulă I said the fines may be lost.', action: (c) => { c.startQuest('cazanPrimariei'); c.set('cz_word'); }, next: 'hub' },
      czWay: {
        text: '(He rubs his hands.) Good, good. And the bulion — from the Șapca, of course. Who pays?',
        options: [
          T('cazanPrimariei', { text: 'The family. Under the PLM\'s banner.', action: (c) => { c.set('cz_way', 'A'); c.set('czDay', day(c) + 1); c.setStage('cazanPrimariei', 40); }, next: 'czA' }),
          T('cazanPrimariei', { text: 'I buy it from the Șapca at cost, and invoice the Primărie.', action: (c) => { c.set('cz_way', 'B'); c.set('czDay', day(c) + 1); c.setStage('cazanPrimariei', 40); }, next: 'czB' }),
        ],
      },
      czA: { text: 'A banner! «PRIMĂRIA VĂ HRĂNEȘTE». Tomorrow at noon, in the square. I will ladle the first bowl myself, for the photograph.', next: 'hub' },
      czB: { text: '(He looks at you over his glasses, with something like respect.) At three times. With Mirela\'s stamp. (A sigh.) You will go far. Not far from here, I hope. Tomorrow at noon.', next: 'hub' },
      dvStart: { text: 'The county is sending an auditor, about the cămin. Twenty-two years of renovation — it happens; they notice. (He spreads his hands.) An auditor wants a paper. An estimate, signed by real builders: «works executed: eighty-seven per cent». Doamna Mirela types it. The Meșteri sign it. Cip-Cip signs anything that ends in «next week».', action: (c) => c.startQuest('devizul'), next: 'hub' },
      dvWay: {
        text: '(He counts the signatures with his finger.) One, two, three. Real builders. Real signatures. Eighty-seven per cent. (He looks at the bottom of the page.) There is a space here.',
        options: [
          T('devizul', { text: 'For the auditor, as it is.', action: (c) => { c.set('dv_way', 'A'); c.set('dvDay', day(c) + 1); c.setStage('devizul', 40); }, next: 'dvA' }),
          T('devizul', { text: '«Consultant:» — and my name, and a fee.', action: (c) => { c.set('dv_way', 'B'); c.set('dvDay', day(c) + 1); c.setStage('devizul', 40); }, next: 'dvB' }),
        ],
      },
      dvA: { text: 'Tomorrow at ten he comes, on Ilie\'s bus. He will count. Let him count. Eighty-seven is a very convincing number; nobody invents eighty-seven.', next: 'hub' },
      dvB: { text: '(He reads your line twice.) A consultant. (He signs under it.) The commune pays consultants without reading; that is what consultants are for. Tomorrow at ten.', next: 'hub' },
      lzStart: { text: '(He pushes a paper across the desk.) Hotărârea Consiliului Local nr. 1/2026: «the zacuscă of the commune of Borcanu contains tomatoes, according to tradition». The council votes on Saturday at ten. At ten the Liga Anti-Roșie marches, in its circle, shouting into a megaphone. (He sighs.) The Liga is four people. A Liga of one is not a march. It is a man.', action: (c) => c.startQuest('legeaZacustii'), next: 'hub' },
      lzA: { text: 'Alone! (He stands up.) Saturday at ten the council votes, and Vânătoru marches round the statue alone, and Bulă takes his placard «for the archive». Be there. History is made in the square; it is only voted in here.', action: (c) => { c.set('lz_way', 'A'); c.setStage('legeaZacustii', 40); }, next: 'hub' },
      ccSign: { text: 'Director? Of the cămin? Pantelimon? He is ninety-one. (He signs without reading the rest.) Titles are cheap, dear; stamps are free. Give the old man his stamp.', action: (c) => c.give('decizieDirector'), next: 'hub' },
      ctWay: {
        text: '(He takes the permit, the signature and Cip-Cip\'s statement, and uncaps the pen.) «Beneficiary:» — whose name?',
        options: [
          T('casaTinel', { text: 'Pătlăgeanu Constantin. Tinel.', action: (c) => { c.set('ct_way', 'A'); c.set('ctDay', day(c) + 1); c.setStage('casaTinel', 40); }, next: 'ctA' }),
          T('casaTinel', { text: 'Mine.', action: (c) => { c.set('ct_way', 'B'); c.set('ctDay', day(c) + 1); c.setStage('casaTinel', 40); }, next: 'ctB' }),
        ],
      },
      ctA: { text: '(He writes it in his best hand and stamps it twice.) The boy will have a gate. Tomorrow morning, at number seven: the keys.', next: 'hub' },
      ctB: { text: '(He writes what you tell him, stamps it, and hands it back without reading it, the way he signs everything after four.) There. Tomorrow morning, the keys. Rodica will be very pleased. (She will not.)', next: 'hub' },
      ceSign: { text: '(He signs.) «Before the first snow.» (He looks out of the window at the sky.) It snows late here. Some years it does not snow at all.', action: (c) => c.give('promisiuneAsfalt'), next: 'hub' },
    },
  });
  // Mădălina Iuga, on the plateau (her tree is whole only while she stands; beaten, she peels onions)
  add(D, 'iuga', {
    front: [
      T('poarta', { text: 'Does the family need a favour from the Monastery, Doamna Iuga?', cond: (c) => PLM(c) && !c.flag('iugaDefeated') && fresh(c, 'poarta'), next: 'poStart' }),
      T('carteaCepei', { text: 'And from the Brotherhood of the Onion?', cond: (c) => PLM(c) && !c.flag('iugaDefeated') && fresh(c, 'carteaCepei'), next: 'ccStart' }),
      T('banchetul', { text: 'The cămin is the family\'s, Doamna Iuga.', cond: (c) => PLM(c) && !c.flag('iugaDefeated') && c.succeeded('depozitul') && fresh(c, 'banchetul'), next: 'bqStart' }),
      T('poarta', { text: 'Gogonea keeps your seeds of 1921. A monk would like them.', cond: (c) => active(c, 'poarta', 20) && !c.flag('po_iugaSeeds') && !c.has('seminte1921') && !c.flag('po_seeds'), next: 'poSeeds' }),
      T('banchetul', { text: 'I will sell the tickets at the door myself.', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_cashier'), next: 'bqSelf' }),
      T('carteaCepei', { text: 'The Book of the Onion, Doamna Iuga. For your stove.', cond: (c) => active(c, 'carteaCepei', 40) && c.has('carteaCepei'), next: 'ccA' }),
      T('carteaCepei', { text: 'I have read the Book of the Onion. It stays with me.', cond: (c) => active(c, 'carteaCepei', 40) && c.has('carteaCepei'), next: 'ccB' }),
    ],
    nodes: {
      poStart: { text: '(She rocks.) Since the business of the Recipe the monks padlock the gate in the rock at night as well, and my handcart waits in the dark like a poor relation. The week before an election the Șapca sells tomatoes to everybody, dear: it needs the gate open by day. Chiril has the key on his belt. Paftenie has a weakness: he is a gardener. Gardeners can always be bought with seeds.', action: (c) => c.startQuest('poarta'), next: 'hub' },
      poSeeds: { text: '(She laughs: a dry little sound, like a pod.) My seeds of 1921, for a monk? Let him have them. A monk with my tomatoes in his garden is a monk in my garden. Tell Gogonea I said so. He will want to hear it twice; tell him twice.', action: (c) => c.set('po_iugaSeeds'), next: 'hub' },
      ccStart: { text: '(She stops rocking.) Since 1948 four old fools have met under a rug and written down what they saw. What they saw in 1947 was me — a young woman with a basket of tomatoes, coming out of the archive of the monastery. (She starts rocking again.) Find out which one of them writes. Bring me their book. I have a good stove.', action: (c) => c.startQuest('carteaCepei'), next: 'hub' },
      ccA: { text: '(She takes the eleven registers in her lap like a cat, and does not open one.) Seventy-eight years of Thursdays. (She leans to the stove and puts in the first.) It smells of onion. Everything they ever did smelled of onion. Sit; it will take the afternoon.', action: (c) => { c.take('carteaCepei'); c.end(); later(() => R(c).carteScene('A')); } },
      ccB: { text: '(She looks at you for a long time, and then at your bag.) You read it. (A pause like a held breath.) Then you know about the basket. (She smiles, very slowly, with all her teeth.) Keep it, dear. Keep it very safe. The family has always admired people who keep things safe.', action: (c) => { c.end(); later(() => R(c).carteScene('B')); } },
      bqStart: { text: 'Ours again. (She looks at the valley below, as if it were a table laid for her.) A family shows the village what it has. On Saturday night, a banquet in the cămin, for the people who matter; and the village outside the windows, looking in. Bebe cooks, the bank sings, the shawarma man for the end of the night, the hall swept — and that Csángó boy somewhere else. And a cashier at the door: tickets. A banquet without tickets is charity.', action: (c) => c.startQuest('banchetul'), next: 'hub' },
      bqSelf: { text: 'You. (She considers you as if you were a jar of uncertain vintage.) Then the door money is yours, and the family will know exactly how much it was. We always know how much it was.', action: (c) => c.set('bq_cashier', 'you'), next: 'hub' },
    },
  });
  add(D, 'tinel', {
    front: [
      T('fasoleaRosie', { text: 'Does the family need a favour from the Fasolari, Tinel?', cond: (c) => PLM(c) && fresh(c, 'fasoleaRosie'), next: 'frStart' }),
      T('ciorbaElectorala', { text: 'And from Domnul Sandu?', cond: (c) => PLM(c) && c.done('ciorbaLuiSandu') && fresh(c, 'ciorbaElectorala'), next: 'ceStart' }),
      T('fasoleaRosie', { text: 'The recipe of the iahnie, the seal of the Tower, a kilo of their beans.', cond: (c) => active(c, 'fasoleaRosie', 30), next: 'frWay' }),
      T('ciuperciSapca', { text: 'Three hot dogs, for three children. (15,000 lei)', cond: (c) => active(c, 'ciuperciSapca', 20) && !c.flag('cs_hot_ionut') && c.money() >= 15000, next: 'csHot' }),
      T('ciorbaElectorala', { text: 'Stickers for Domnul Sandu\'s bowls.', cond: (c) => active(c, 'ciorbaElectorala', 20) && !c.has('stickerePLM'), next: 'ceStick' }),
      T('casaTinel', { text: 'A house, Tinel?', cond: (c) => c.active('casaTinel') && !c.flag('ct_tinel'), next: 'ctTinel' }),
    ],
    nodes: {
      frStart: { text: 'A new product! (He holds up a jar with no label.) Fasole roșie: beans, in bulion. The Fasolari would sooner eat their bats. But a jar with their seal on it — the Tower of the Bean, a bean in a circle — and the Bean votes for the tomato without knowing it. Uncle says that is marketing. Aunt says that is politics. I say it is a label.', action: (c) => c.startQuest('fasoleaRosie'), next: 'hub' },
      frWay: {
        text: '(He turns the seal over in his fingers, delighted.) A bean in a circle! Now: the labels. Whose?',
        options: [
          T('fasoleaRosie', { text: 'The Șapca\'s: «Fasole Roșie, with the blessing of the Tower of the Bean».', action: (c) => { c.take('retetaIahnie'); c.take('sigiliuFasole'); c.set('fr_way', 'A'); c.setStage('fasoleaRosie', 40); }, next: 'frA' }),
          T('fasoleaRosie', { text: 'I sell you the recipe. The seal stays with me.', action: (c) => { c.take('retetaIahnie'); c.set('fr_way', 'B'); c.setStage('fasoleaRosie', 40); }, next: 'frB' }),
        ],
      },
      frA: { text: 'On sale on Wednesday! The day of their fight: they will all be in town, with their bats. (He beams.) That is also marketing.', next: 'hub' },
      frB: { text: '(His face falls, then recovers.) The recipe without the seal is just beans. (He pays you anyway; Tinel always pays.) You will stamp your own jars. You are a businessman. Uncle will be furious; I am impressed. Wednesday, then: the market.', next: 'hub' },
      ceStart: { text: 'Free ciorbă! A bowl for everybody, with a sticker on the bowl: «CU SPRIJINUL PLM». (He sighs.) Sandu hates us. Sandu has twelve metres of mud and a sign from 2009. The Primărie has a lorry of asphalt — in theory. Get him a promise on paper, stamped; Leni sells paper bowls; I print stickers. Everybody likes a sticker.', action: (c) => c.startQuest('ciorbaElectorala'), next: 'hub' },
      csHot: { text: '(Three hot dogs in paper, with muștar.) For children? (He adds ketchup to one, out of tenderness.) The small one, Gigel, eats only the bread. He says the sausage is thinking.', action: (c) => { c.pay(15000); for (const k of ['ionut', 'maricica', 'gigel']) c.set('cs_hot_' + k); }, next: 'hub' },
      ceStick: { text: '(A roll of round stickers, red on white: «CU SPRIJINUL PLM», and a small jar with a crown.) Two hundred. Put them on straight; crooked looks like the opposition.', action: (c) => c.give('stickerePLM'), next: 'hub' },
      ctTinel: { text: 'A gate. (He looks dreamy.) A man needs a gate, to lean on, like Vasile. I will sell hot dogs from the window. (He stops.) Vasile will lean on the other side.', action: (c) => c.set('ct_tinel'), next: 'hub' },
    },
  });
  add(D, 'relu', {
    front: [
      T('casaBancii', { text: 'Does the family need something from Drumul Combinatului 4, Domnule Relu?', cond: (c) => PLM(c) && fresh(c, 'casaBancii') && !c.flag('bankBankrupt') && !c.flag('feriJailed'), next: 'cbStart' }),
      T('casaBancii', { text: 'Sung, signed, locked.', cond: (c) => active(c, 'casaBancii', 30), next: 'cbWay' }),
    ],
    nodes: {
      cbStart: { text: '(He opens his book at a page with a fold in it.) Mioara, Valencia, 2003: six hundred thousand, sung in three voices; the collateral, the house at Drumul Combinatului 4. Twenty-three years without a payment. (He closes it.) The bank would like the house. The family would like the bank to have it. A foreclosure, with us, is sung; and notified; and then the lock is changed. Feri likes locks.', action: (c) => c.startQuest('casaBancii'), next: 'hub' },
      cbWay: {
        text: 'Two papers. (He lays them side by side.) One: the house to Bank-Cor. Two: a private buyer takes the debt off the bank\'s hands — a hundred thousand, cash — and owns a house with a Paznic in the yard.',
        options: [
          T('casaBancii', { text: 'The house to the bank.', action: (c) => { c.set('cb_way', 'A'); c.set('cbDay', day(c) + 1); c.setStage('casaBancii', 40); }, next: 'cbA' }),
          T('casaBancii', { text: 'I take the debt. One hundred thousand.', cond: (c) => c.money() >= 100000, action: (c) => { c.pay(100000); c.set('cb_way', 'B'); c.set('cbDay', day(c) + 1); c.setStage('casaBancii', 40); }, next: 'cbB' }),
        ],
      },
      cbA: { text: 'Tomorrow morning, at number four. The choir will sing the transfer. It is in C major: a happy key, for the bank.', next: 'hub' },
      cbB: { text: '(He counts the money twice, with a small hum.) Tomorrow morning, at number four, the choir sings it to you. A minor key. Private property is always a little sad.', next: 'hub' },
    },
  });

  // ================================================================ THE SERMON (the Church)
  add(D, 'mirela', {
    front: [
      T('predica', { text: 'Doamna Rodica\'s sermon, to type.', cond: (c) => active(c, 'predica', 20) && !c.has('predicaText'), next: 'pdType' }),
      T('ciuperciSapca', { text: 'A form for the ranger\'s map of Pădurea Mare?', cond: (c) => active(c, 'ciuperciSapca', 20) && !c.flag('cs_form') && !c.has('hartaPadurii'), next: 'csForm' }),
      T('carteaCepei', { text: 'A decision naming Moș Pantelimon Director of the Căminul Cultural.', cond: (c) => active(c, 'carteaCepei', 30) && !c.flag('cc_drafted'), next: 'ccDraft' }),
      T('devizul', { text: 'The estimate for the cămin: «works executed, eighty-seven per cent».', cond: (c) => active(c, 'devizul', 20) && !c.has('devizCamin'), next: 'dvType' }),
      T('legeaZacustii', { text: 'Nea Marin\'s pension file — could it be found on Saturday morning?', cond: (c) => active(c, 'legeaZacustii', 20) && !!c.flag('lz_marAsked') && !c.flag('lz_marin'), next: 'lzMarin' }),
      T('casaTinel', { text: 'Permit no. 7 of 1998, from the archive.', cond: (c) => active(c, 'casaTinel', 20) && !c.has('autorizatie7'), next: 'ctPermit' }),
      T('casaBancii', { text: 'A foreclosure notice for Drumul Combinatului 4, stamped.', cond: (c) => active(c, 'casaBancii', 20) && !c.flag('cb_stamped'), next: 'cbStamp' }),
      T('ciorbaElectorala', { text: 'A promise from the Primărie: asphalt for Domnul Sandu\'s twelve metres.', cond: (c) => active(c, 'ciorbaElectorala', 20) && !c.flag('ce_typed'), next: 'ceType' }),
    ],
    nodes: {
      pdType: { text: '(She reads Doamna Rodica\'s hand and types it with two fingers, faster than anyone with ten.) «…și dați Cezarului ce este al Cezarului, iar Cezarul nostru…» (She stops.) The Caesar has a name. (She types it.) In capitals. She wants it in capitals.', action: (c) => c.give('predicaText'), next: 'hub' },
      csForm: { text: 'Form 14b, Annex 3: «requisition of cartographic material for the purposes of the commune». (Bang.) Silviu will love it. Nobody has given that man a form since 2011.', action: (c) => c.set('cs_form'), next: 'hub' },
      ccDraft: { text: '«Decizia nr. 1: se numește în funcția de Director al Căminului Cultural Borcanu de Jos domnul Gh. Pantelimon.» (She types it, and looks at it for a while.) Nobody has been named anything in this office since 2004. Take it to him to sign. He signs after four without reading. It is ten past four.', action: (c) => c.set('cc_drafted'), next: 'hub' },
      dvType: { text: '«Deviz de lucrări — Căminul Cultural — executat: 87%.» (She types the eighty-seven and looks at it over her glasses.) Twenty-two photographs of the same brick, and eighty-seven per cent. (She hands it over.) I did not type that. I am on break.', action: (c) => c.give('devizCamin'), next: 'hub' },
      lzMarin: { text: '(She opens the drawer of things that will be needed later, and there it is, on top.) Since 2011. It was never lost. It was waiting for a reason. (She puts a paper clip on it.) Saturday at ten he can come for it. Not before. It is a Saturday file.', action: (c) => c.set('lz_marin'), next: 'hub' },
      ctPermit: { text: 'Autorizația de construire nr. 7 din 1998. «Beneficiar: —». (She takes it out of the cabinet and holds it a moment longer than she needs to.) Vasile came every week for a year to ask if Marian\'s name could be written in. Marian was in Torino; it needed Marian. (She gives it to you.) It still needs somebody.', action: (c) => c.give('autorizatie7'), next: 'hub' },
      cbStamp: { text: '(Bang.) Stamped. (She blows on it.) Dumitru will sign it the moment he sees the stamp. He would sign his own death certificate if it was stamped. He has.', action: (c) => c.set('cb_stamped'), next: 'hub' },
      ceType: { text: '«Primăria Comunei Borcanu se obligă să asfalteze cei 12 metri din fața nr. 31 înainte de prima ninsoare.» (Two fingers, very fast.) Before the first snow. I typed «first». He will want it to say «a».', action: (c) => c.set('ce_typed'), next: 'hub' },
    },
  });
  for (const node of ['hub', 'innG', 'innM2']) {
    addTo(D, 'taxi', node, [T('predica', { text: 'Two taxis on Sunday at eight, to the monastery, for the front pew. The Șapca pays.', cond: (c) => active(c, 'predica', 20) && !c.flag('pd_taxi'), next: 'pdTaxi' })]);
  }
  add(D, 'taxi', { nodes: { pdTaxi: { text: (c) => (c.npc.id === 'mache' ? 'Two taxis? There is one taxi. (He counts on his fingers.) One taxi, twice. Gelu drives first, I drive second, the grandmothers sing both ways. The Șapca pays double: it is Sunday, and God is watching the meter.' : 'Four grandmothers up the hill at eight, four down at one. (He looks at the clutch.) She will scream. They will sing louder. The Șapca pays the night rate: the grandmothers count as night.'), action: (c) => c.set('pd_taxi'), end: true } } });
  add(D, 'borcan', {
    front: [T('predica', { text: 'The front pew of Borcanu would come up on a pilgrimage on Sunday, Părinte.', cond: (c) => active(c, 'predica', 20) && !c.flag('pd_borcan'), next: 'pdBorcan' })],
    nodes: { pdBorcan: { text: '(He brightens like a candle.) Pilgrims? On a Sunday? Twenty years nobody has come up the hill on a Sunday except the bandits, and they do not stay for the Liturgy. (He claps once.) We will sing for them, all three of us. Paftenie will bake. Who sends them, child? (You tell him.) …The Șapca. (The candle dims a little.) God receives pilgrims from everybody. Even from the Șapca. Especially.', action: (c) => c.set('pd_borcan'), next: 'hub' } },
  });
  add(D, 'maria', {
    front: [T('predica', { text: 'A pilgrimage to the monastery on Sunday, in Taxi Caxi, free — for you and the front pew?', cond: (c) => active(c, 'predica', 20) && !c.flag('pd_maria'), next: 'pdMaria' })],
    nodes: { pdMaria: { text: '(She looks at you over her glasses for a long time.) Free. Nothing is free. Who pays? (…) The Șapca. And on that Sunday the Părinte preaches with nobody in the front pew to look at him. (She folds her hands.) I am old, not stupid, child. (A pause.) …I have not been to the monastery since 1989. I will go. I will eat their sandwiches and pray against them in their own taxi. Veta, Ileana and Lenuța go where I go.', action: (c) => c.set('pd_maria'), next: 'hub' } },
  });
  add(D, 'haralambie', {
    front: [T('predica', { text: 'The sermon for Sunday, Părinte, typed — and an envelope, from the family.', cond: (c) => active(c, 'predica', 30), next: 'pdGive' })],
    nodes: {
      pdGive: {
        text: '(He takes the typed page and reads the first line, and his lips move.) «Dați Cezarului…» (He looks at the envelope in your other hand.) The front pew?',
        options: [
          T('predica', { text: 'At the monastery, on a pilgrimage. Here — the envelope, whole.', action: (c) => { c.take('plicPreot'); c.take('predicaText'); c.set('pd_way', 'A'); c.setStage('predica', 40); }, next: 'pdA' }),
          T('predica', { text: 'Half the envelope — and my name in the sermon, instead of the Mayor\'s.', action: (c) => { c.take('plicPreot'); c.take('predicaText'); c.set('pd_way', 'B'); c.setStage('predica', 40); }, next: 'pdB' }),
        ],
      },
      pdA: { text: '(The envelope goes into his cassock without a sound.) Sunday, then. The Lord asks us to render unto Caesar. He did not ask us to ask Caesar\'s name. (He coughs.) Come and hear it. Somebody should be in the front pew.', next: 'hub' },
      pdB: { text: '(He weighs the envelope with two fingers and finds it light.) Half. (He looks at you, and then, slowly, at the line you have crossed out and the one you have written in.) The prodigal son, then. With you in it. The Lord loves an investment. Sunday.', next: 'hub' },
    },
  });
  const PEW = {
    veta: 'A pilgrimage? With Maria? (She crosses herself.) Maria prays louder than the monks. I will sit at the back of the taxi.',
    ileana: 'The monastery! I have a dress for the monastery. I have a dress for everything. It is the same dress.',
    lenuta: 'Up the hill in a taxi, and back. (She lifts her bag.) I will carry the sandwiches.',
  };
  for (const [id, line] of Object.entries(PEW)) {
    add(D, id, {
      options: [T('predica', { text: 'A pilgrimage to the monastery on Sunday, with Baba Maria?', cond: (c) => c.active('predica') && !!c.flag('pd_maria') && !c.flag('pd_pew_' + id), next: 'pdPew' })],
      nodes: { pdPew: { text: line, action: (c) => c.set('pd_pew_' + id), next: 'hub' } },
    });
  }

  // ================================================================ THE GATE IN THE ROCK (the Monastery)
  add(D, 'muncitor', {
    options: [
      T('poarta', { who: ['gogonea'], text: 'The tin of seeds of 1921, Gogonea — for Brother Paftenie.', cond: (c) => c.npc.id === 'gogonea' && active(c, 'poarta', 20) && !c.has('seminte1921') && !c.flag('po_seeds'), next: 'poTin' }),
      T('poarta', { who: ['gogonea', 'patlagel'], text: 'A copy of the key of the gate in the rock.', cond: (c) => active(c, 'poarta', 30) && c.has('cheiaCopie'), next: 'poWay' }),
      T('poarta', { who: ['patlagel'], text: 'The handcart might go through the gate by daylight soon.', cond: (c) => c.npc.id === 'patlagel' && c.active('poarta') && !c.flag('po_patlagel'), next: 'poPat' }),
    ],
    nodes: {
      poTin: {
        text: (c) => (c.flag('po_iugaSeeds') ? '(He makes you say it twice: what she said. Then he takes a tin from inside his overalls, warm.) The seeds of 1921. She never gave one to anybody. (He holds it out, and does not let go at once.) For a monk. …Tell the monk to plant them straight.' : 'The tin of 1921? (He puts a hand on his overalls, where something round is.) Only with her word. She never gave a seed to anybody. Not to me.'),
        action: (c) => { if (c.flag('po_iugaSeeds')) c.give('seminte1921'); },
        next: 'hub',
      },
      poWay: {
        text: '(He looks at the key, then at the gate, far off, in the rock behind the monastery.) A key. By day. (He looks at the sun as if it were a policeman.)',
        options: [
          T('poarta', { text: 'For the family: the handcart goes by daylight from tomorrow.', action: (c) => { c.take('cheiaCopie'); c.set('poDay', day(c) + 1); c.setStage('poarta', 40); }, next: 'poA' }),
          T('poarta', { text: 'The key is mine. The handcart pays me — five thousand a crate.', action: (c) => { c.set('po_way', 'B'); R(c).finish('poarta', 'B'); }, next: 'poB' }),
        ],
      },
      poA: { text: 'By day. (He sighs.) The tomatoes do not like the sun on the road. Neither do we. Neither does Brother Chiril. Tomorrow, from ten.', next: 'hub' },
      poB: { text: (c) => (c.npc.id === 'gogonea' ? '(He counts out the first toll in coins, slowly, into your hand.) The family pays us. We pay you. You pay the family, one day. Money goes round, boss. Like the wheel. The wheel squeaks.' : '(He pays, and looks at the money leaving his hand as if it were a tomato with a worm.) Five thousand a crate. Forty crates. (He does the sum, gives up.) Yes, boss.'), next: 'hub' },
      poPat: { text: 'By DAY? (He looks at his hands.) We carry at night. The tomatoes do not like the sun on the road, boss. And people would see us. (A pause.) …People would see us. Nobody has seen us in twenty years.', action: (c) => c.set('po_patlagel'), next: 'hub' },
    },
  });
  add(D, 'pafnutie', {
    front: [
      T('poarta', { text: 'Doamna Iuga\'s seeds of 1921, Brother.', cond: (c) => active(c, 'poarta', 20) && c.has('seminte1921') && !c.flag('po_seeds'), next: 'poSeedsP' }),
      T('poarta', { text: 'The key of the gate, Brother? It is after six.', cond: (c) => active(c, 'poarta', 20) && !!c.flag('po_seeds') && !c.has('cheiaPoarta') && !c.flag('po_copied') && c.hour >= 18, next: 'poKey' }),
      T('poarta', { text: 'The key, Brother — back on Chiril\'s nail.', cond: (c) => c.active('poarta') && c.has('cheiaPoarta') && c.has('cheiaCopie'), next: 'poBack' }),
    ],
    nodes: {
      poSeedsP: { text: '(He opens the tin and goes very still.) The tomato of 1921. Nobody has ever… (He closes it, quickly, as if it might be seen from Heaven.) Vespers is at six. Brother Chiril sings; the key hangs on its nail in the gatehouse. Come after six. It will be on the bench, not the nail. Bring it back before Compline, or I will have to confess, and I confess very slowly.', action: (c) => { c.take('seminte1921'); c.set('po_seeds'); }, next: 'hub' },
      poKey: { text: '(He looks over his shoulder at the church, where Brother Chiril\'s voice is going up and down.) On the bench. I did not give it to you. It fell into your hand. (He goes back to the garden, quickly, holding the tin.)', action: (c) => c.give('cheiaPoarta'), next: 'hub' },
      poBack: { text: '(He takes it and runs, as much as a gardener runs.) On the nail. Before Compline. (From the gatehouse:) …It is on the nail! (From the church, Chiril, still singing, on one note: «Who is on the nail?»)', action: (c) => { c.take('cheiaPoarta'); c.set('po_back'); }, next: 'hub' },
    },
  });
  add(D, 'nelu', {
    front: [T('poarta', { text: 'Can you copy this key, in an hour, and forget it?', cond: (c) => c.active('poarta') && c.has('cheiaPoarta') && !c.has('cheiaCopie'), next: 'poCopy' })],
    nodes: { poCopy: { text: '(He turns the key in the firelight.) Old. Monastery iron. (Clang, file, clang, for an hour, without a word.) Two keys. (He gives you both.) I remember nothing. A smith who remembers keys does not live long in a valley.', action: (c) => { c.time(1); c.give('cheiaCopie'); c.set('po_copied'); }, next: 'hub' } },
  });
  add(D, 'chiril', {
    options: [T('poarta', { text: 'When is Vespers, Brother?', cond: (c) => c.active('poarta') && !c.flag('po_chiril'), next: 'poVespers' })],
    nodes: { poVespers: { text: 'At six. I go to sing; the gate stays. The key stays on its nail. (He looks at you.) God watches the nail. I watch God. Between us, nothing moves.', action: (c) => c.set('po_chiril'), next: 'hub' } },
  });

  // ================================================================ THE PRIMĂRIE'S CAULDRON (the Ceaunari)
  add(D, 'bula', {
    front: [T('cazanPrimariei', { text: 'The Mayor says Turbo\'s fines could be lost.', cond: (c) => active(c, 'cazanPrimariei', 20) && !!c.flag('cz_word') && !c.flag('cz_fines'), next: 'czFines' })],
    nodes: { czFines: { text: '(He opens the drawer of fines, counts forty-seven, and puts them in the stove, one by one, like a man feeding ducks.) Lost. A drawer is a dangerous place. (He looks out of the window at the black Dacia.) I keep the photograph of the Dacia. The photograph was not a fine.', action: (c) => c.set('cz_fines'), next: 'hub' } },
  });
  add(D, 'iancu', {
    front: [T('cazanPrimariei', { text: 'Turbo\'s forty-seven fines are lost, Moș Iancu.', cond: (c) => active(c, 'cazanPrimariei', 20) && !!c.flag('cz_fines') && !c.flag('cz_iancu'), next: 'czIancu' })],
    nodes: { czIancu: { text: '(He looks at the fire for a long time.) Lost. And for that the cauldron. (…) The cauldron cooked for the Russians in forty-four, for the collective in fifty-two, for the Party until eighty-nine. It can cook for a Pătlăgeanu. (He spits into the fire, and the fire takes it.) Tell Aurel I said. Tell him I said it with my mouth and not my heart.', action: (c) => c.set('cz_iancu'), next: 'hub' } },
  });
  add(D, 'aurel', {
    front: [T('cazanPrimariei', { text: 'Moș Iancu says lend the Communal Cauldron to the Primărie.', cond: (c) => active(c, 'cazanPrimariei', 20) && !!c.flag('cz_iancu') && !c.flag('cz_aurel'), next: 'czAurel' })],
    nodes: { czAurel: { text: '(He does not look at you.) If Moș Iancu said it, it is said. The cauldron goes to the square on our cart, and comes back on our cart, and is washed by us. Nobody from the Primărie touches it. Not with a spoon. Not with a banner.', action: (c) => c.set('cz_aurel'), next: 'hub' } },
  });
  add(D, 'fanel', {
    front: [T('cazanPrimariei', { text: 'Will you stir the Primărie\'s bulion, Fănel?', cond: (c) => active(c, 'cazanPrimariei', 20) && !!c.flag('cz_aurel') && !c.flag('cz_fanel'), next: 'czFanel' })],
    nodes: { czFanel: { text: 'Clockwise. Six hours. For anybody. (He stirs the air, to show you.) The cauldron does not vote. I do not vote either. I stir.', action: (c) => c.set('cz_fanel'), next: 'hub' } },
  });
  add(D, 'turbo', {
    options: [T('cazanPrimariei', { text: 'Your forty-seven fines are lost.', cond: (c) => c.active('cazanPrimariei') && !!c.flag('cz_fines') && !c.flag('cz_turbo'), next: 'czTurbo' })],
    nodes: { czTurbo: { text: 'LOST? All forty-seven? (He looks at the Primărie, far off, and then at his grandfather.) …Who do I thank? (He holds up a hand.) Do not tell me. If I know who, I owe who.', action: (c) => c.set('cz_turbo'), next: 'hub' } },
  });
  add(D, 'nelu', {
    options: [T('cazanPrimariei', { text: 'The Primărie wants the Communal Cauldron.', cond: (c) => c.active('cazanPrimariei') && !c.flag('cz_nelu'), next: 'czNelu' })],
    nodes: { czNelu: { text: '(Clang.) The cauldron goes where Moș Iancu says. (Clang.) The hammer stays here.', action: (c) => c.set('cz_nelu'), next: 'hub' } },
  });

  // ================================================================ RED BEANS (the Fasolari)
  add(D, 'fasolist', {
    options: [
      T('fasoleaRosie', { who: ['pastaie'], text: 'Your iahnie on the Șapca\'s label — with your face on it?', cond: (c) => c.npc.id === 'pastaie' && active(c, 'fasoleaRosie', 20) && !c.has('retetaIahnie'), next: 'frPastaie' }),
      T('fasoleaRosie', { who: ['fasolica'], text: 'Your seal, Fasolică — only to look at.', cond: (c) => c.npc.id === 'fasolica' && active(c, 'fasoleaRosie', 20) && (c.flag('fr_tuici') || 0) >= 3 && !c.has('sigiliuFasole'), next: 'frSeal' }),
      T('fasoleaRosie', { who: ['iahnie'], text: 'A kilo of the tower\'s beans — in your name.', cond: (c) => c.npc.id === 'iahnie' && active(c, 'fasoleaRosie', 20) && c.has('retetaIahnie') && c.has('sigiliuFasole') && !c.flag('fr_kilo'), next: 'frKilo' }),
    ],
    nodes: {
      frPastaie: { text: 'MY face? (He touches it, as if to check it is there.) On a label? In the city they have faces on labels; that is how you know it is the city. (He looks round the tower and writes on a napkin, very fast.) Beans, onion, bay leaf, a smoked bone, time. And paprika — NOT bulion. (He folds it.) Nobody needs to know that part.', action: (c) => c.give('retetaIahnie'), next: 'hub' },
      frSeal: { text: '(Hic.) The seal? (He takes off his hat. The seal is on top of his head, tied with string, warm.) Look at it. Hold it. (He holds it out with great dignity.) Bring it back Wednesday. Before the fight. The fight needs the seal. (He puts the hat back on, over nothing.)', action: (c) => c.give('sigiliuFasole'), next: 'hub' },
      frKilo: { text: 'In my name? (He weighs a kilo exactly, then adds one bean.) For the record: Costică Iahnie, one kilo, «for research». (He writes it.) Research is permitted. Research is how Moș Bob started.', action: (c) => c.set('fr_kilo'), next: 'hub' },
    },
  });
  add(D, 'fasolar', {
    options: [T('fasoleaRosie', { text: 'The Șapca would like the seal of your tower on a jar of red beans.', cond: (c) => c.active('fasoleaRosie') && !c.flag('fr_fasolar'), next: 'frFasolar' })],
    nodes: { frFasolar: { text: '(He puts down the spoon very slowly.) Beans. In BULION. (He stands up; he is taller standing up than anybody expected.) «A bean in tomato is a bean in prison.» Moș Bob said it at the Congress of 1983, in front of the Presidium. (He points at the door.) The seal of the Tower goes on nothing red while I live. Tell Tinel. Tell him slowly, so he understands.', action: (c) => c.set('fr_fasolar'), next: 'hub' } },
  });
  add(D, 'bebe', {
    front: [T('fasoleaRosie', { text: 'Three țuici for Fasolică, on me. (9,000 lei)', cond: (c) => active(c, 'fasoleaRosie', 20) && (c.flag('fr_tuici') || 0) < 3 && c.money() >= 9000, next: 'frTuica' })],
    nodes: { frTuica: { text: '(He pours three, in a row, and slides them down the bar to Fasolică, who catches all three without looking.) At the third his hat comes off. At the fourth, his opinions. Stop at three.', action: (c) => { c.pay(9000); c.set('fr_tuici', 3); }, next: 'hub' } },
  });

  // ================================================================ MUSHROOMS FOR THE ȘAPCA (the Ciupercari)
  add(D, 'silviu', {
    front: [T('ciuperciSapca', { text: 'Your map of Pădurea Mare, Domnule Pădurar — with a form.', cond: (c) => active(c, 'ciuperciSapca', 20) && !!c.flag('cs_form') && !c.has('hartaPadurii'), next: 'csMap' })],
    nodes: { csMap: { text: 'A FORM. (He reads it twice, with his finger.) Form 14b, Annex 3. Stamped. (He goes into the hut and comes back with a map of 1975, folded into sixteen.) Cartographic material, for the purposes of the commune. (He hesitates.) Nobody has asked for it since 1975. What are the purposes of the commune? (He decides not to know.) Sign here.', action: (c) => c.give('hartaPadurii'), next: 'hub' } },
  });
  const KID = {
    ionut: 'FOLLOW them? Like spies? (He is already crouching.) For a hot dog? With ketchup? I will mark everything. I will mark trees. (He takes the map and the pencil.) I will be back before Doamna notices.',
    maricica: 'I know all the mushrooms from the book. Now I will know where. (She takes the pencil, sharpens it with her teeth.) I will draw them properly. Not like Ionuț.',
    gigel: '(He takes the hot dog, gives the sausage back, and eats the bread.) …The mushrooms will see me. (He reflects.) That is all right. I will see them too.',
  };
  for (const [id, line] of Object.entries(KID)) {
    add(D, id, {
      options: [T('ciuperciSapca', { text: 'Follow the Ciupercari on Thursday, and mark where they stop — for a hot dog?', cond: (c) => active(c, 'ciuperciSapca', 20) && c.has('hartaPadurii') && !!c.flag('cs_hot_' + id) && !c.flag('cs_kid_' + id), next: 'csKid' })],
      nodes: { csKid: { text: line, action: (c) => c.set('cs_kid_' + id), next: 'hub' } },
    });
  }
  add(D, 'ciupercist', {
    options: [T('ciuperciSapca', { text: 'Have you seen children in the forest?', cond: (c) => c.active('ciuperciSapca') && !c.flag('cs_seen_' + c.npc.id), next: 'csSeen' })],
    nodes: { csSeen: { text: (c) => ({ galbior: 'Three, on Thursday, behind us, at a distance, the way children do. The small one asked a mushroom a question. The mushroom did not answer. Good mushroom.', ghebe: 'Children? (He looks behind him.) In the forest, a child is a fox with a pencil.', zbarciog: 'The Fasolari send spies now? Children! (He thinks.) …Clever. We should have thought of it.' }[c.npc.id] || 'Children? No.'), action: (c) => c.set('cs_seen_' + c.npc.id), next: 'hub' } },
  });
  add(D, 'hribu', {
    front: [T('ciuperciSapca', { text: 'I have a map of your places, Nea Hribu. With children\'s marks on it.', cond: (c) => active(c, 'ciuperciSapca', 30) && c.has('hartaPadurii'), next: 'csHribu' })],
    nodes: { csHribu: { text: '(He goes grey under the beard. He unfolds the map, sees the hrib Maricica drew, the X, Gigel\'s thing, and folds it again very carefully.) How much. (He does not haggle. He goes up the tower and comes down with an envelope that smells of mushrooms.) Now go. (He puts the map in the stove, slowly, one fold at a time, and watches every fold burn.)', action: (c) => { c.take('hartaPadurii'); c.set('cs_way', 'B'); R(c).finish('ciuperciSapca', 'B'); }, next: 'hub' } },
  });

  // ================================================================ THE BOOK OF THE ONION (the Brotherhood)
  for (const [id, q, line] of [
    ['ceapa', 'Who writes down the Thursdays, Doctor?', 'There is no book. (He straightens the rug.) There is no Thursday. There is no rug. (He straightens it again.) Go away, and do not step on the rug that is not there.'],
    ['gica', 'Who writes down the Thursdays, Nea Gică?', 'Theory: the one who writes everything down. (He taps his nose.) Practice: the one who walks to the shop the long way, past every cellar, with a pencil behind his ear. I did not say a name. Theories have no names.'],
    ['veta', 'Who writes down the Thursdays, Baba Veta?', 'Panti writes. (She crosses herself.) He wrote my name in 1952, when I came under the rug the first time. In pencil, so it would not show through the page. (She looks at you.) Why?'],
  ]) {
    add(D, id, {
      options: [T('carteaCepei', { text: q, cond: (c) => active(c, 'carteaCepei', 20) && !c.flag('cc_' + id) && c.npc.cell?.id !== 'onion_temple', next: 'ccWho' })],
      nodes: { ccWho: { text: line, action: (c) => c.set('cc_' + id), next: 'hub' } },
    });
  }
  add(D, 'pantelimon', {
    front: [
      T('carteaCepei', { text: 'The book of the Brotherhood, Moș Pantelimon. For the family.', cond: (c) => active(c, 'carteaCepei', 30) && !c.has('decizieDirector') && !c.flag('cc_panti'), next: 'ccPanti' }),
      T('carteaCepei', { text: 'Decision no. 1: Director of the Căminul Cultural, with a stamp.', cond: (c) => active(c, 'carteaCepei', 30) && c.has('decizieDirector'), next: 'ccGive' }),
    ],
    nodes: {
      ccPanti: { text: '(He holds his shopping bag tighter.) The book of the brothers. For her. (He looks at the cămin, far off, its door, its sign.) …Since 2004 I have been nobody. A man who walks to the shop. (Very quietly.) Director. With a stamp. That is my price, and I am ashamed to have one.', action: (c) => c.set('cc_panti'), next: 'hub' },
      ccGive: { text: '(He reads «Decizia nr. 1» three times, and touches the stamp with one finger as if it were hot.) Director. (He goes home and comes back with eleven school registers tied with string, and holds them a moment against his chest.) Seventy-eight years of Thursdays. Tell them — no. Tell them nothing. They will know by Thursday.', action: (c) => { c.take('decizieDirector'); c.give('carteaCepei'); c.set('pantiDirector'); }, next: 'hub' },
    },
  });

  // ================================================================ THE ESTIMATE (the Meșteri)
  add(D, 'cipcip', {
    front: [
      T('devizul', { text: 'Sign here: «works executed, eighty-seven per cent; the rest, next week».', cond: (c) => active(c, 'devizul', 20) && c.has('devizCamin') && !c.flag('dv_cip'), next: 'dvCip' }),
      T('devizul', { text: 'Mărsia signs if he has his angle grinder first.', cond: (c) => active(c, 'devizul', 20) && !!c.flag('dv_marsiaAsked') && !c.has('flexMarsia') && !c.flag('dv_marsia') && !c.flag('mesteriUnited'), next: 'dvFlex' }),
      T('casaTinel', { text: 'For the record: is the site at number seven abandoned?', cond: (c) => active(c, 'casaTinel', 20) && !c.flag('ct_cip'), next: 'ctCip' }),
    ],
    nodes: {
      dvCip: { text: 'Next week? (He signs at once, with the carpenter\'s pencil, in big letters.) Next week I can sign anything. It is this week that is difficult.', action: (c) => c.set('dv_cip'), next: 'hub' },
      dvFlex: { text: '(He looks up the road from the Autogara.) First. (A long whistle, without the cip.) …First. (He takes it out of the crate with the bread, in its towel.) Give it to him. Tell him he signs a lie with a clean flex.', action: (c) => c.give('flexMarsia'), next: 'hub' },
      ctCip: { text: 'Abandoned? (A long whistle.) I have been about to finish it since 1998. That is not abandoned; that is patience. (He looks at you, and at the paper.) …For the record? (He signs.) For the record I say what the record wants. Abandoned. Off the record, I am ashamed.', action: (c) => c.set('ct_cip'), next: 'hub' },
    },
  });
  add(D, 'marsia', {
    front: [T('devizul', { text: 'Sign the estimate for the cămin, Mărsia.', cond: (c) => active(c, 'devizul', 20) && c.has('devizCamin') && !c.flag('dv_marsia'), next: 'dvMarsia' })],
    nodes: {
      dvMarsia: {
        text: (c) => (c.flag('dv_marsia') ? '(He unwraps the flex, looks at it, and signs without reading.) A lie, with a clean flex. (He pushes the mask down.) Go.' : c.flag('mesteriUnited') ? '(He signs under his son\'s name, and looks at the two names together for a long time.) We sign the same lie. Family.' : 'Sign what HE signs? He has my angle grinder. He gives it back first; then I sign. Not the other way. Nothing with him is the other way.'),
        action: (c) => { if (c.flag('mesteriUnited')) c.set('dv_marsia'); else if (c.has('flexMarsia')) { c.take('flexMarsia'); c.set('dv_marsia'); } else c.set('dv_marsiaAsked'); },
        next: 'hub',
      },
    },
  });
  add(D, 'costel', {
    front: [
      T('devizul', { text: 'Twenty thousand to sign an estimate. You were never there.', cond: (c) => active(c, 'devizul', 20) && c.has('devizCamin') && !c.flag('dv_costel') && c.money() >= 20000, next: 'dvCostel' }),
      T('casaBancii', { text: 'A key for a new lock — for Drumul Combinatului 4. (10,000 lei)', cond: (c) => active(c, 'casaBancii', 20) && !c.flag('cb_key') && c.money() >= 10000, next: 'cbKey' }),
    ],
    nodes: {
      dvCostel: { text: '(He signs with the wire from behind his ear, dipped in ink.) I was never there. I am never anywhere. That is why everybody can find me.', action: (c) => { c.pay(20000); c.set('dv_costel'); }, next: 'hub' },
      cbKey: { text: 'A lock for number four? Mioara\'s? (He makes the key out of a spoon while he talks.) I put in the first lock there, in 2003. Now the second. (He gives it to you.) In ten years, the third. Houses with nobody in them need many locks.', action: (c) => { c.pay(10000); c.set('cb_key'); }, next: 'hub' },
    },
  });
  add(D, 'ilie', {
    options: [
      T('devizul', { text: 'The county\'s auditor comes on your bus?', cond: (c) => c.active('devizul') && !c.flag('dv_ilie'), next: 'dvIlie' }),
      T('casaTinel', { text: 'Give Vasile this paper when he gets on — it needs his signature.', cond: (c) => active(c, 'casaTinel', 20) && c.has('autorizatie7') && !c.flag('ct_ilie'), next: 'ctIlie' }),
    ],
    nodes: {
      dvIlie: { text: 'A man with a briefcase and a cold. He asked if the bus was on time. I said: compared to what? He wrote it down.', action: (c) => c.set('dv_ilie'), next: 'hub' },
      ctIlie: { text: '(He looks at the paper, then at Vasile at the fence.) He signs anything that comes off the bus. In case it is from Torino. (He folds it into his ticket book.) I will give it to him. I will not watch.', action: (c) => c.set('ct_ilie'), next: 'hub' },
    },
  });

  // ================================================================ THE ZACUSCĂ LAW (the Liga)
  add(D, 'protestatar', {
    options: [
      T('legeaZacustii', { who: ['sofica'], text: 'Your knees, Doamna Sofica — an appointment at the dispensary at Sus, on Saturday morning, paid?', cond: (c) => c.npc.id === 'sofica' && active(c, 'legeaZacustii', 20) && !c.flag('lz_sofAsked'), next: 'lzSof' }),
      T('legeaZacustii', { who: ['marin'], text: 'Your pension file, Nea Marin — it could be found on Saturday morning.', cond: (c) => c.npc.id === 'marin' && active(c, 'legeaZacustii', 20) && !c.flag('lz_marAsked'), next: 'lzMar' }),
      T('legeaZacustii', { who: ['lili'], text: 'It is time, Lili. Bring the Liga\'s megaphone to the Șapca.', cond: (c) => c.npc.id === 'lili' && active(c, 'legeaZacustii', 20) && !c.flag('lz_lili') && !c.flag('liliExposed'), next: 'lzLili' }),
    ],
    nodes: {
      lzSof: { text: 'On a SATURDAY? (She looks at her knees, then at the placard.) The knees have waited since 1991. The march has waited since 1991. (A long sigh, from both knees.) …If Viorica can see me. Viorica has a list until spring.', action: (c) => c.set('lz_sofAsked'), next: 'hub' },
      lzMar: { text: 'Since 2011! (He grips the placard.) Saturday? At the Primărie? While we march? (His knees and his principles look at each other for a while.) …A pension is a pension. The tomatoes will be there next Saturday.', action: (c) => c.set('lz_marAsked'), next: 'hub' },
      lzLili: { text: '(She does not look surprised; she looks relieved.) Time. (She takes the megaphone out of her bag — she has carried it in her bag for weeks — and gives it to you.) Doamna Rodica said you would come. Doamna Rodica says a lot of things.', action: (c) => { c.set('lz_lili'); c.give('megafonLiga'); }, next: 'hub' },
    },
  });
  add(D, 'viorica', {
    front: [T('legeaZacustii', { text: 'Doamna Sofica, from Borcanu de Jos, on Saturday morning — the Primărie pays.', cond: (c) => active(c, 'legeaZacustii', 20) && !!c.flag('lz_sofAsked') && !c.flag('lz_sofica'), next: 'lzVio' })],
    nodes: { lzVio: { text: 'Saturday? The list is until spring. (She looks at the envelope with the Primărie\'s stamp.) …The list is until spring for those who do not have the Primărie. Saturday at nine. I will look at her knees for a long time.', action: (c) => c.set('lz_sofica'), next: 'hub' } },
  });
  add(D, 'vanatoru', {
    front: [
      T('legeaZacustii', { text: 'Your megaphone, Domnule Vânătoru. Fifty thousand lei.', cond: (c) => active(c, 'legeaZacustii', 30) && c.has('megafonLiga'), next: 'lzSell' }),
      T('legeaZacustii', { text: 'Where is the rest of the Liga, Domnule Vânătoru?', cond: (c) => c.active('legeaZacustii') && st(c, 'legeaZacustii') >= 20 && !c.flag('lz_alone') && !!c.flag('lz_sofica') && !!c.flag('lz_marin'), next: 'lzAlone' }),
    ],
    nodes: {
      lzSell: { text: '(He looks at the megaphone in your hands. Then at you. Then he goes into the shed and comes out with a tin box, «COTIZAȚII 1991», and counts it out in notes nobody has seen since 1991.) Fifty thousand. (He takes the megaphone and switches it on, very quietly, and says into it, very quietly:) Jos roșiile. (It works.) Saturday, I march. Alone, but loud.', action: (c) => { c.take('megafonLiga'); c.set('lz_way', 'B'); c.setStage('legeaZacustii', 40); }, next: 'hub' },
      lzAlone: { text: 'Sofica has an appointment. Marin has a file. Lili has… (He looks at the Șapca.) Lili has a bag. (He straightens his back.) Then I march alone. A Liga of one is still a Liga. It is only easier to arrest.', action: (c) => c.set('lz_alone'), next: 'hub' },
    },
  });

  // ================================================================ TINEL'S HOUSE (Strada Principală 7)
  add(D, 'vasile', {
    front: [T('casaTinel', { text: 'Nea Ilie has a paper for you, Vasile.', cond: (c) => active(c, 'casaTinel', 20) && !!c.flag('ct_ilie') && !c.flag('ct_vasile'), next: 'ctVasile' })],
    nodes: { ctVasile: { text: '(He takes the paper off the bus from Nea Ilie, puts it on the fence, and signs it without reading, the way he signs everything that comes off the bus.) Is it from Marian? (…) No. (He gives it back, and puts his hand on the fence again.) Next time.', action: (c) => c.set('ct_vasile'), next: 'hub' } },
  });

  // ================================================================ THE BANK'S HOUSE (Drumul Combinatului 4)
  for (const node of ['hub', 'after']) {
    addTo(D, 'bankcor', node, [T('casaBancii', { text: 'Relu says the foreclosure of Drumul Combinatului 4 must be sung.', cond: (c) => active(c, 'casaBancii', 20) && !c.flag('cb_sung'), next: 'cbSing' })]);
    addTo(D, 'bankcor', node, [T('banchetul', { text: 'Will Bank-Cor sing at the family\'s banquet, on Saturday night?', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_bankcor'), next: 'bqSing' })]);
  }
  add(D, 'bankcor', {
    nodes: {
      cbSing: { text: '♪ Mi-o-a-ra… ♪ (the bass, very low) ♪ …Va-len-ci-aaa… ♪ (all three) ♪ two thousand and three, six hundred thousaaand… the house is the bank\'s, the house is the baaank\'s… ♪ (The tenor, alone, sadly:) ♪ …the fifth pillar is in spi-i-rit. ♪', action: (c) => c.set('cb_sung'), next: (c) => (typeof D.bankcor.start === 'function' ? D.bankcor.start(c) : 'hub') },
      bqSing: { text: '♪ A banquet, a banquet, for the fa-mi-lyyy! ♪ (Dorel:) ♪ We sing for anybody… ♪ (Remus:) ♪ …who has a table… ♪ (Mihai:) ♪ …and pays in advaaance! ♪', action: (c) => c.set('bq_bankcor'), next: (c) => (typeof D.bankcor.start === 'function' ? D.bankcor.start(c) : 'hub') },
    },
  });
  add(D, 'paznic', {
    front: [T('casaBancii', { text: 'Sign here, Paznic: a notice, stamped.', cond: (c) => active(c, 'casaBancii', 20) && !!c.flag('cb_stamped') && !c.flag('cb_paznic'), next: 'cbPaznic' })],
    nodes: { cbPaznic: { text: '(He sees the stamp, stands to attention, signs, and only then reads it.) …Number four. Mioara\'s. (He folds his hands behind his back and looks at the Combinat for a long time.) I signed. I sign what is stamped. Thirty-five years. (A pause.) Do not tell Mioara it was me.', action: (c) => c.set('cb_paznic'), next: 'hub' } },
  });
  add(D, 'feri', {
    front: [T('casaBancii', { text: 'A new lock on number four — and Costel\'s key.', cond: (c) => active(c, 'casaBancii', 20) && !!c.flag('cb_key') && !c.flag('cb_lock'), next: 'cbLock' })],
    nodes: { cbLock: { text: '(He cracks his knuckles, takes the key, and is back before you have finished the sentence.) Locks I change. Doors I knock. Simple music. (He gives you nothing: the key stays with the bank.)', action: (c) => c.set('cb_lock'), next: 'hub' } },
  });

  // ================================================================ THE BANQUET (the cămin)
  add(D, 'bebe', {
    front: [T('banchetul', { text: 'The family\'s banquet, Saturday night at the cămin — your kitchen, paid in advance. (50,000 lei)', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_bebe') && c.money() >= 50000, next: 'bqBebe' })],
    nodes: { bqBebe: { text: '(He takes the money and counts it into the till, which prints nothing.) In advance. The family pays in advance or not at all, and it is usually not at all. (He writes a menu on a napkin: sarmale, mici, cozonac.) No zacuscă. For the family I do not open zacuscă. I open bulion.', action: (c) => { c.pay(50000); c.set('bq_bebe'); }, next: 'hub' } },
  });
  add(D, 'gheri', {
    front: [T('banchetul', { text: 'Shawarma for the end of the family\'s banquet, Gheri?', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_gheri'), next: 'bqGheri' })],
    nodes: { bqGheri: { text: 'For the Pătlăgeni? (He sharpens the knife on the spit.) Shawarma does not vote, șefu\'. Shawarma eats. Two hundred portions, at midnight, with garlic sauce they will taste on Tuesday.', action: (c) => c.set('bq_gheri'), next: 'hub' } },
  });
  add(D, 'lenuta', {
    front: [T('banchetul', { text: 'Sweep the cămin for the family\'s banquet — you and Tanti Geta, for a fee?', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_sweep'), next: 'bqSweep' })],
    nodes: { bqSweep: { text: '(She puts down her bags, which she never does.) With Geta. Geta sweeps faster when Floarea is not watching, and Floarea will not come to a banquet of the Pătlăgeni. (She picks up the bags again.) For a fee. Brooms are not free. Neither are we.', action: (c) => c.set('bq_sweep'), next: 'hub' } },
  });
  add(D, 'geta', {
    options: [T('banchetul', { text: 'You are sweeping the cămin for the family\'s banquet?', cond: (c) => c.active('banchetul') && !!c.flag('bq_sweep') && !c.flag('bq_geta'), next: 'bqGeta' })],
    nodes: { bqGeta: { text: 'I sweep where I am paid. (She sniffs.) Floarea would not. Floarea would sweep for free and tell everybody. (She leans on the broom.) I am not Floarea.', action: (c) => c.set('bq_geta'), next: 'hub' } },
  });
  add(D, 'nuya', {
    front: [T('banchetul', { text: 'The family would rather you sang somewhere else on Saturday night, Nuya.', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_nuya'), next: 'bqNuya' })],
    nodes: { bqNuya: { text: 'Nuya is used to it. (He spins the tricycle round once.) In 1998 they did not let Nuya into the cămin. In 2026, the same. (He tunes the cobza.) Nuya will sing outside, under the window. For free. Louder.', action: (c) => c.set('bq_nuya'), next: 'hub' } },
  });
  add(D, 'ilarion', {
    front: [T('banchetul', { text: 'Would you be the cashier at the door of the family\'s banquet, Moș Ilarion?', cond: (c) => active(c, 'banchetul', 20) && !c.flag('bq_cashier'), next: 'bqIlarion' })],
    nodes: { bqIlarion: { text: '(He looks at you for a long time over the fire.) A cashier gives the right change to everybody. Even to the Pătlăgeni. (He takes his old cash box from under the bench: «CASA NR. 1 — 1989».) That is the only politics a till has. I will come down. I will not eat.', action: (c) => c.set('bq_cashier', 'ilarion'), next: 'hub' } },
  });
  add(D, 'pantelimon', {
    options: [T('banchetul', { text: 'The family\'s banquet, in the cămin — will you be there, Director?', cond: (c) => c.active('banchetul') && !!c.flag('pantiDirector') && !c.flag('bq_panti'), next: 'bqPanti' })],
    nodes: { bqPanti: { text: '(He takes the stamp out of his coat.) I will stamp the tickets. (A pause.) Nobody asked me to. (He puts it back.) I will stamp them anyway.', action: (c) => c.set('bq_panti'), next: 'hub' } },
  });

  // ================================================================ THE ELECTORAL CIORBĂ (Domnul Sandu)
  add(D, 'leni', {
    front: [T('ciorbaElectorala', { text: 'Two hundred paper bowls. (10,000 lei)', cond: (c) => active(c, 'ciorbaElectorala', 20) && !c.has('bolurihartie') && c.money() >= 10000, next: 'ceBowls' })],
    nodes: { ceBowls: { text: 'For Sandu? With stickers? (She looks at you over the counter for a long time, and counts out the bowls.) Two hundred. (She takes the money.) They are paper. Paper burns.', action: (c) => { c.pay(10000); c.give('bolurihartie'); }, next: 'hub' } },
  });
  add(D, 'sandu', {
    front: [T('ciorbaElectorala', { text: 'The Primărie\'s promise, signed: asphalt before the first snow — for a ciorbă on election day, free, with stickers.', cond: (c) => active(c, 'ciorbaElectorala', 30) && c.has('promisiuneAsfalt'), next: 'ceSandu' })],
    nodes: {
      ceSandu: {
        text: '(He reads it twice, folds it in four, and puts it in his breast pocket, under the medal of the building site in Treviso.) Before the first snow. (He looks at the sky.) For asphalt I cook for the devil. Whose stickers?',
        options: [
          T('ciorbaElectorala', { text: 'The PLM\'s.', action: (c) => { c.take('promisiuneAsfalt'); c.take('stickerePLM'); c.take('bolurihartie'); c.set('ce_way', 'A'); c.set('ceDay', day(c) + 1); c.setStage('ciorbaElectorala', 40); }, next: 'ceA' }),
          T('ciorbaElectorala', { text: 'Mine. I sell the bowls at half your price.', action: (c) => { c.take('promisiuneAsfalt'); c.take('bolurihartie'); c.set('ce_way', 'B'); c.set('ceDay', day(c) + 1); c.setStage('ciorbaElectorala', 40); }, next: 'ceB' }),
        ],
      },
      ceA: { text: '«Cu sprijinul PLM». (He sticks one on a bowl, crooked, on purpose.) Tomorrow from nine. Two ceaune. The Pătlăgeni will eat my ciorbă and I will watch them eat it. That is also a kind of revenge.', next: 'hub' },
      ceB: { text: '(He looks at your sticker for a long time.) Your face. On my bowl. (He shrugs, very Italian.) You pay me, I cook. Tomorrow from nine. In Italy they would put you in a song.', next: 'hub' },
    },
  });
}
