// The things of Bloc A1 (1.2.0): the papers of the Asociația de Proprietari, the keys of the bloc, the relay
// of 1997, the bulb of the second floor, and what each of the eight flats keeps — found on a Sunday morning,
// or given. Merged into ITEMS and BOOKS by items.js and books.js; the flats are in world/bloc.js.
const Q = { cat: 'misc', w: 0.1, v: 0, quest: true };

export const BLOC_ITEMS = {
  // ---------------------------------------------------------------- the Asociație
  registruAsociatie: { ...Q, name: 'Register of the Asociația de Proprietari', ro: 'Registrul Asociației', cat: 'books', w: 0.6, model: 'ledger', tint: 0x2a4a6a, book: 'registruAsociatie',
    desc: 'A ledger with a blue cloth cover and a sticker: «ASOCIAȚIA DE PROPRIETARI BLOC A1 — SC. A — 1991 –». Nineteen names, eight flats, every payment since 1991 in a bookkeeper\'s hand, and every debt in red.' },
  registruIntrari: { ...Q, name: 'Register of Entries and Exits, 1997', ro: 'Registrul de Intrări-Ieșiri', cat: 'books', w: 0.5, model: 'ledger', tint: 0x3a4a2a, book: 'registruIntrari', quest: false, v: 1000,
    desc: 'One of the Colonel\'s thirty-six volumes: everybody who came in or went out of the stairwell of Bloc A1 in 1997, with the time, the flat, and a column headed «MOTIVUL».' },
  cheiaTerasei: { ...Q, name: 'Key of the Roof', ro: 'Cheia Terasei', model: 'keyBig', desc: 'A long iron key on a loop of string, with a cardboard tag: «TERASA — NU SE DĂ». It has been given, which is a first.' },
  cheiaSubsol: { ...Q, name: 'Key of the Basement', ro: 'Cheia Subsolului', model: 'key', desc: 'From the board of keys in Ap. 1. «SUBSOL — SE RESTITUIE ÎN ACEEAȘI ZI.» Doamna Rozalia will know if it is not.' },
  cheiaScarii: { ...Q, name: 'Key of the Stairwell', ro: 'Cheia Scării', model: 'key', desc: 'The key of the front door of Bloc A1, Scara A — the only spare, lent «for the bulb, and for nothing else». Somebody has scratched «A1» on it, in case it is mistaken for the key of another bloc. There is no other bloc.' },
  hartieIndigo: { ...Q, name: 'Carbon Paper', ro: 'Hârtie Indigo', model: 'note', tint: 0x2a2a6a, desc: 'Three sheets of blue carbon paper from Doamna Mirela\'s drawer at the Primărie, already used, but only on one side. A request in triplicate, the Colonel says, is a request; in one copy it is a wish.' },
  adresaPrimarie: { ...Q, name: 'Official Letter No. 1/2026 of the Primărie', ro: 'Adresa Primăriei', cat: 'books', model: 'note', book: 'adresaPrimarie',
    desc: 'Typed on the Primărie\'s typewriter (the Ș is broken), stamped, signed by a hand that was not the Mayor\'s: the Primărie «solicită» the register of the Asociația de Proprietari Bloc A1, «în vederea actualizării listelor electorale».' },
  // ---------------------------------------------------------------- the intercom of 1997
  releu1997: { ...Q, name: 'The Relay of 1997', ro: 'Releul din 1997', w: 0.4, model: 'circuitBoard', tint: 0x3a6a3a,
    desc: 'A green board the size of a hand, with a relay, a transformer and solder that has not moved since March 1997. Built by Domnul Iosif Radu out of the Radioficare\'s spare parts, for the intercom of Bloc A1, for forty thousand lei that were never paid. On the back, scratched with a nail: «I.R. — NEPLĂTIT».' },
  // ---------------------------------------------------------------- the bulb of the second floor
  becNou: { ...Q, name: 'A Light Bulb (40 W, in its Box)', ro: 'Becul', w: 0.1, v: 5000, model: 'bulbBox', quest: false,
    desc: 'From Tanti Leni\'s shelf, between the matches and the mousetraps: forty watts, a screw cap, a cardboard box printed in 1998. «Forty,» said Inginerul Bujor. «The wiring of 1981 does not know about sixty.»' },
  becArs2011: { ...Q, name: 'The Bulb of the Second Floor (2011)', ro: 'Becul Ars din 2011', w: 0.1, model: 'bulbBox', tint: 0x6a6a6a, gift: true,
    desc: 'The bulb that lit the second floor of Bloc A1 from 1998 until one evening in 2011, and then nothing for fifteen years. The filament is broken in two places. It is the last thing eight flats ever did together, the first time, and the thing they did again.' },
  calculRezistenta: { ...Q, name: 'Structural Calculation (Roof, Bloc A1)', ro: 'Calculul de Rezistență', cat: 'books', model: 'note', book: 'calculRezistenta',
    desc: 'Two squared pages in Inginerul Bujor\'s fine technical hand: the roof slab of Bloc A1, its load, a loft of pigeons on it, and the answer. Signed and dated. «Not for him,» the engineer said. «For the slab.»' },
  // ---------------------------------------------------------------- what the flats keep
  scrisoareSorin: { ...Q, name: 'Letter from Stuttgart', ro: 'Scrisoarea lui Sorin', cat: 'books', model: 'note', book: 'scrisoareSorin', quest: false,
    desc: 'An airmail envelope with German stamps, opened carefully with a knife, read many times. Sorin Pop, to his parents, Ap. 3.' },
  ordinul1988: { ...Q, name: 'Order No. 14 of 1988 (a Copy)', ro: 'Ordinul nr. 14/1988', cat: 'books', model: 'scroll', tint: 0xe8e0c8, book: 'ordinul1988',
    desc: 'A carbon copy, gone violet, of an order of the Ministry of the Food Industry to the Combinat of Borcanu, from Inginerul Bujor\'s drawer. There is a note in the margin, in pencil, in his hand.' },
  planurileCombinatului: { ...Q, name: 'Plans of the Combinat (1979)', ro: 'Planurile Combinatului', cat: 'books', w: 0.4, model: 'scroll', tint: 0xc8d8e8, book: 'planurileCombinatului', quest: false, v: 8000,
    desc: 'Blueprints, rolled and tied with a shoelace: the zacuscă line of the Combinat of Borcanu, as drawn in 1979 by a young engineer who believed in it. In the corner: «Ing. B. Mănescu».' },
  vedereValencia: { ...Q, name: 'A Postcard from Valencia', ro: 'Vederea din Valencia', cat: 'books', w: 0.02, model: 'note', tint: 0xf0a040, book: 'vedereValencia',
    desc: 'The beach of the Malvarrosa, too blue to be true. On the back, in a woman\'s hand, to «Dumitru, Paznicul Combinatului, Borcanu de Jos». No stamp: it was meant to be carried. It has been carried as far as the Stoicas\' fridge.' },
  inelConcurs: { ...Q, name: 'Ring of «Fulgerul» (1986)', ro: 'Inelul lui Fulgerul', w: 0.01, v: 15000, model: 'ring', tint: 0xc8c8d0, quest: false,
    desc: 'An aluminium pigeon ring: «RO-1984-URL-0117». Fulgerul, Nea Zenovie\'s champion, flew from Cucuieții din Deal to the roof of Bloc A1 in forty-one minutes and won the County Cup of 1986. The ring is all that is left of him, and it is not for taking.' },
  scrisoare1995: { ...Q, name: 'A Letter of 1995, Never Delivered', ro: 'Scrisoarea din 1995', cat: 'books', w: 0.02, model: 'note', book: 'scrisoare1995', quest: false,
    desc: 'From the box of letters Nea Zenovie never delivered, because in 1995 no stamps came to the post office of Cucuieții and a letter without a stamp is not a letter, it is a request. Addressed to «Baba Maria, Borcanu de Jos». Sealed for thirty-one years.' },
  scrisoareZiar: { ...Q, name: 'Letter to the Newspapers (Draft No. 412)', ro: 'Scrisoarea către Ziare', cat: 'books', w: 0.02, model: 'note', book: 'scrisoareZiar', quest: false,
    desc: 'Domnul Vânătoru\'s letter to «all the newspapers», in its four hundred and twelfth draft, the word «roșii» underlined twice wherever it appears, which is everywhere.' },
  casetaRevolutie: { name: 'Cassette: «Revoluția, 22.XII.1989 (1/2)»', ro: 'Caseta Revoluției', cat: 'misc', w: 0.05, v: 6000, model: 'cassette',
    desc: 'A C90, taped off the television by Domnul Iosif, from «Fraților!» to the first commercials. Part two is in the bloc too, on the shelf; part three is history.' },
  casetaMeci: { name: 'Cassette: «România – Suedia, 10.VII.1994»', ro: 'Caseta Meciului', cat: 'misc', w: 0.05, v: 3000, model: 'cassette',
    desc: 'Domnul Iosif tapes every match the national team loses, «so that it is not lost twice». This one has the penalties. The label is written in a hand that was shaking.' },
  medalieMilitara: { name: 'Medal «Meritul Militar», Third Class', ro: 'Medalia', cat: 'misc', w: 0.05, v: 20000, model: 'medal',
    desc: 'The Colonel\'s, from 1986, in its box, on its ribbon, polished every Sunday before the Liturgy and put back.' },
  porumbBoabe: { name: 'Corn for Pigeons', ro: 'Porumb pentru Porumbei', cat: 'ingredients', w: 0.2, v: 500, model: 'seeds', tint: 0xe8b830,
    desc: 'A twist of newspaper full of yellow corn from Nea Zenovie\'s sack. Pigeons like it. So do geese, which is a problem.' },
  penaPorumbel: { name: 'Pigeon Feather', ro: 'Pana de Porumbel', cat: 'misc', w: 0.005, v: 100, model: 'feather', tint: 0x9a9aa2,
    desc: 'Grey, with a green sheen when you turn it. From the loft of Nea Zenovie, where there are more of them than of anything else.' },
  bereGermana: { name: 'German Beer (from Sorin)', ro: 'Bere Nemțească', cat: 'food', w: 0.5, v: 8000, model: 'beer', tint: 0xc8a040,
    food: { hp: 5, sp: 10, drunk: 0.12, msg: ['A German beer, sent by Sorin, kept for a visit that has not come. It is very good. It is the best thing in the fridge, and Nea Ghiță has not drunk it.'] },
    desc: 'Six of them came in a parcel from Stuttgart at Easter; four are left, behind the telemea, «for when Sorin comes».' },
  chorizo: { name: 'Chorizo (from Valencia)', ro: 'Chorizo', cat: 'food', w: 0.3, v: 12000, model: 'sausage', tint: 0xa8301c,
    food: { hp: 18, sp: 12, msg: ['Chorizo: paprika, garlic, and something that tells you Spain is real. It is a cârnat that went abroad and came back with opinions.'] },
    desc: 'The Stoicas\' last one from Spain, in the door of the fridge. A cârnat that went abroad and came back with opinions.' },
  cafeaNes: { name: 'A Mug of Nes', ro: 'Cana de Nes', cat: 'food', w: 0.3, v: 2000, model: 'cupCoffee',
    food: { hp: 2, sp: 25, msg: ['Nes, with milk and two sugars, made the way Domnul Iosif has made it every night since 1993, for the long calls to Australia.'] },
    desc: 'Instant coffee, the Romanian way: shaken with sugar until it foams, then milk. Domnul Iosif drinks it at three in the morning, when the band opens to Australia.' },
};

export const BLOC_BOOKS = {
  cutiiPostale: {
    title: 'CUTIILE POȘTALE — BLOC A1, SC. A',
    author: 'Eight tin boxes on the wall of the ground floor, painted green in 2009, up to the shoulder, with the rest of the stairwell',
    text: [
      'AP. 1 — CROITORU R. (ADMINISTRATOR): the water bills of the whole bloc, sorted by flat, and a letter from Canada with a maple leaf on the stamp. AP. 2 — COL. (R.) T. PÂRVU: nothing. Never anything. The box is dusted inside.',
      'AP. 3 — FAM. POP: an airmail envelope with German stamps, sticking out, because it was too fat to go in. AP. 4 — ING. B. MĂNESCU: «Buletinul Inginerilor Pensionari», in its wrapper, unopened, three years of it.',
      'AP. 5 — STOICA: a parcel notice from Spain, a drawing of a monster with a light bulb for a head («DARIUS 6 ANI»). AP. 6 — Z. PORUMBARU: empty, and polished on the inside: a postman\'s box.',
      'AP. 7 — VÂNĂTORU: a hand-lettered card glued over the slot — «NU INTRODUCEȚI RECLAME, PLIANTE SAU ROȘII» — no advertisements, leaflets or tomatoes. AP. 8 — I. RADU, YO2-IR: QSL cards, the postcards radio amateurs send to say «I heard you»: Perth, Helsinki, Cucuieții din Deal.',
    ],
  },
  avizierBloc: {
    title: 'AVIZIERUL ASOCIAȚIEI DE PROPRIETARI — BLOC A1, SC. A',
    author: 'Pinned with drawing pins, over the years; most recently by Doamna Rozalia Croitoru, administrator',
    text: [
      '«ȘEDINȚA ASOCIAȚIEI: în fiecare marți, ora 17:00–17:15, în fața scării. PREZENȚA OBLIGATORIE.» — The meeting of the Asociație, every Tuesday, five to a quarter past, in front of the stairwell. Attendance compulsory. (Typed in 1991. The paper is the colour of tea.)',
      '«ORDINEA DE ZI: 1. Interfonul. 2. Diverse.» (1997.) Below it, added in other inks over the years: «3. Porumbeii (1999).» «4. Restanțierii (2003).» «5. Becul de la etajul 2 (2011).»',
      '«RESTANȚIERI — the debtors:» a list in red. Ap. 3, Ap. 5 (moștenit — inherited), Ap. 6. Somebody has written «ȘI ASOCIAȚIA, LA AP. 8 — 40.000 (1997)» underneath, in a technician\'s capitals, and somebody else has tried to rub it out.',
      '«SE SPALĂ SCARA JOI.» The stairs are washed on Thursdays. (By whom is not said. Under it, in pencil: «De cine?»)',
      '«NU MAI HRĂNIȚI PORUMBEII DE PE BALCON! — Administrația.» And under it, in a different, shakier hand: «Porumbeii nu se hrănesc de pe balcon. Se hrănesc în porumbar. — Z.P., Ap. 6.»',
      '«ATENȚIE: ROȘIILE DE PE BALCONUL AP. 3 SE VĂD DIN PIAȚĂ. — Liga Anti-Roșie (Sediul: Ap. 7).» The twenty-third such note. The other twenty-two are underneath it.',
      '«Pierdut: becul de la etajul 2. Găsitorului, recompensă: lumină.» (No signature. Darius, 7, says it was not him.)',
    ],
  },
  registruAsociatie: {
    title: 'REGISTRUL ASOCIAȚIEI DE PROPRIETARI — BLOC A1, SC. A',
    author: 'Kept since 1991 by Rozalia Croitoru, administrator (contabilă-șefă at the Combinat, 1974–1991)',
    text: [
      'TABEL NOMINAL — the nominal roll, nineteen names. Ap. 1: Croitoru Rozalia; Croitoru Vasile (†2003); Croitoru Ana (Canada). Ap. 2: Pârvu Traian, col. (r.); Pârvu Elisabeta (†1993). Ap. 3: Pop Gheorghe; Pop Saveta; Pop Sorin (Germania). Ap. 4: Mănescu Bujor, ing.; Mănescu Elena (†2014); Mănescu Radu (București).',
      'Ap. 5: Stoica Marius; Stoica Andreea (since 2025); Ionescu Tudosia (†2010 — «de radiat», to be struck off; never struck off). Ap. 6: Porumbaru Zenovie; Porumbaru Aurelia (†1999). Ap. 7: Vânătoru (only the surname, as he insists). Ap. 8: Radu Iosif; Radu Lucia (Timișoara, 1998). — Ten living here. Nine on paper. All nineteen on the electoral roll of Section 1.',
      'RESTANȚE (in red): Ap. 3 — 1,240,000 (water and the repairs fund, since 2003: «Sorin sends money for the television, not for the water»). Ap. 5 — 2,100,000, inherited with the flat from the late Doamna Tudosia. Ap. 6 — 380,000 (water: «the pigeons drink too»). Paid to the leu: Ap. 1, Ap. 2 (in exact change), Ap. 4, Ap. 7 («out of principle»).',
      'And on the last page, in the same careful hand, boxed: «DATORIA ASOCIAȚIEI CĂTRE AP. 8 (RADU I.) — 40.000 LEI — RELEU INTERFON — MARTIE 1997. Bani puși deoparte, în plic. Cheltuială necontrasemnată de cenzor (Ap. 2). Se va discuta la ședința următoare.» — The money put aside, in an envelope. The expense not countersigned by the auditor. To be discussed at the next meeting.',
      'ȘEDINȚE CU CVORUM — meetings with a quorum (five flats of eight): 1991–1996, every one. The last: 4 March 1997 — «Interfonul. Se va discuta la ședința următoare.» Since then, every Tuesday, two signatures: R. Croitoru, T. Pârvu.',
    ],
  },
  registruIntrari: {
    title: 'REGISTRUL DE INTRĂRI-IEȘIRI — SCARA A — 1997',
    author: 'Col. (r.) Traian Pârvu, Ap. 2, kept daily from his chair at the door',
    text: [
      '01.03.1997, 09:12 — RADU I. (Ap. 8) — intră, cu o cutie. MOTIVUL: «interfonul». | 10:40 — ditto, iese, fără cutie. MOTIVUL: «gata». | 10:41 — the intercom rings in Ap. 2 for the first time. Answered: «Cine e?» Reply: «Proba.» Logged.',
      '04.03.1997, 17:00–17:15 — ȘEDINȚA ASOCIAȚIEI, eight flats present. Point 1: the intercom works; the payment (40,000 lei) to be approved. I abstain: no decision of the general assembly existed BEFORE the works. Procedure is procedure. To be discussed at the next meeting.',
      '08.03.1997, 21:40 — RADU I. (Ap. 8) — iese, cu un releu. MOTIVUL: «al meu». — 21:41: the intercom stops. Under it, in the Colonel\'s hand, much later, in another pen: «Avea dreptate. — T.P.» He was right.',
      '12.11.1997, 03:15 — necunoscut, iese prin ușa din spate a magazinului de vizavi, cu un borcan. Not my stairwell. Logged anyway.',
      '31.12.1997, 23:59 — nimeni. The last line of the year. «Nimic de raportat.»',
    ],
  },
  scrisoareSorin: {
    title: 'Dragă Mamă, Dragă Tată',
    author: 'Sorin Pop, Stuttgart, at Easter',
    text: [
      'Dragă mamă, dragă tată — I am well. Work is good: the factory makes the part of the car that nobody sees, and I am the one who looks at it. The flat is small but warm all winter, the heating is in the walls, you do not even see it, imagine.',
      'Did you open the television? Mama, it is not too good to open. It is a television. Tata, the remote control is in the box, in the bag with the plug, you push the red button. Please open it before it is old.',
      'I am coming at Christmas. This time for sure. (The word «sigur» is underlined, and the ink is newer than the rest of the letter.) Kiss Doamna Rozalia from me and tell the Colonel I still salute.',
      'P.S. — Six beers in the parcel. Tata, drink them. They are not for a visit. They are for you.',
    ],
  },
  ordinul1988: {
    title: 'MINISTERUL INDUSTRIEI ALIMENTARE — ORDINUL NR. 14 / 1988',
    author: 'To the Combinatul Borcanu, Secția Zacuscă; a carbon copy from the drawer of the chief engineer',
    text: [
      '«Pentru îmbunătățirea aspectului și în vederea exportului, se introduce în rețetă pastă de tomate, în proporție de 8%, pentru culoare.» — For the improvement of the appearance and with a view to export, tomato paste is introduced into the recipe, eight per cent, for the colour.',
      'Under it, the signatures of the line: «Inginer-șef: B. Mănescu» (signed). «Director: [illegible]» (signed). «Control Calitate: VÂNĂTORU» — the line empty, and beside it, typed later: «refuză semnarea; mutat disciplinar la Depozitul Strategic».',
      'And in the margin, in pencil, in a fine technical hand, small, as if not to be read: «Am semnat. Nu trebuia. — B.M., 1989.» I signed. I should not have.',
    ],
  },
  planurileCombinatului: {
    title: 'COMBINATUL BORCANU — LINIA DE ZACUSCĂ — 1979',
    author: 'Drawn by Ing. Bujor Mănescu, aged twenty-nine',
    text: [
      'A long hall in plan, and the line running down it like a river: the roasting of the eggplants (sixteen ovens), the peeling (by hand: «36 de femei»), the peppers, the onion (a separate room, ventilated, «obligatoriu»), the great kettles, the jars, the lids, the labels, the trucks.',
      'In the corner, the legend, and in the legend a line that has been rubbed out and written in again three times, as if the engineer could not decide whether to believe it: «Capacitate: 4.000.000 borcane/an.» Four million jars a year.',
      'On the back of the last sheet, in pencil: «Ea a zis că e frumos. — 1979.» She said it was beautiful.',
    ],
  },
  vedereValencia: {
    title: 'A Postcard: «Saludos desde Valencia»',
    author: 'Mioara, to her husband, Dumitru, the watchman of the Combinat; never posted',
    text: [
      'Dumitru — the sea is warm here even in October and I still do not like it. The family has three of everything; I clean all three. The girl is a nurse now, at the big hospital; she talks Spanish to me and I answer in Romanian, and we understand each other better than when we both talked Romanian.',
      'I heard you still guard the Combinat. Nobody pays you, Andreea says, and you go anyway. I always knew that about you. That is why I left, and that is why I think about coming back.',
      'Do not send money for the house. Put a pillar on the fence instead. The fifth. — M.',
    ],
  },
  scrisoare1995: {
    title: 'A Letter of 1995, to Baba Maria',
    author: 'Her sister, from Borcanu de Sus; sealed, never stamped, never delivered (opened by you)',
    text: [
      'Maria, sora mea — I write because it is easier than coming down, and because we have not spoken since the mushrooms. I will say it once: you were right about the beans. Not about the mushrooms. About the beans.',
      'Come up at Easter. I will make it your way, with nothing in it but what should be in it. We are not getting younger, and the bus is not getting faster.',
      'Your sister, who still has Mama\'s spoon. — (A name, smudged by thirty-one years in a cardboard box.)',
    ],
  },
  scrisoareZiar: {
    title: 'Către Toate Ziarele (Ciorna nr. 412)',
    author: 'Vânătoru, Președintele Ligii Anti-Roșie, Bloc A1, Sc. A, Ap. 7',
    text: [
      'Stimată Redacție — Esteemed Editors (all of you): it is my duty to inform the public, for the four hundred and twelfth time, that the tomato is creeping into the zacuscă. First a spoon of paste «for the colour». Then a jar of juice «for the consistency». Then the whole tomato. I was there in 1988. I refused to sign. I was moved to the Strategic Reserve, among the jars I had refused, and I counted them.',
      'I do not say who signed. Everybody in the bloc knows who signed. He lives on the first floor and he has not looked at me on the stairs for thirty-eight years.',
      'Eggplant, pepper, onion, oil, salt. Five. Not six. — With the respect due to the free press, VÂNĂTORU. (P.S., crossed out: «Bujor, if you read this»…)',
    ],
  },
  calculRezistenta: {
    title: 'CALCUL DE REZISTENȚĂ — PLANȘEU TERASĂ, BLOC A1',
    author: 'Ing. Bujor Mănescu, on squared paper, at the kitchen table, in one evening',
    text: [
      'Planșeu din beton armat, 14 cm, proiect tip 1980. Încărcarea utilă admisă: 150 kg/m². Porumbar propus: lemn și plasă, 3,0 × 1,2 m, cu 30 de porumbei voiajori (0,45 kg/buc.), apă, porumb, un om (Z.P., 64 kg, «de două ori pe zi»).',
      'Total: 187 kg pe 3,6 m² = 52 kg/m². Coeficient de siguranță: 2,9. «SE POATE.» Hidroizolația: se pune o folie sub porumbar; se verifică după fiecare ploaie. (By whom: underlined.)',
      'Signed «Ing. B. Mănescu», dated, and under the signature, smaller: «Nu pentru el. Pentru planșeu.» Not for him. For the slab.',
    ],
  },
  adresaPrimarie: {
    title: 'PRIMĂRIA COMUNEI BORCANU — ADRESA NR. 1 / 2026',
    author: 'Typed by Doamna Mirela; stamped; signed «p. Primar» in a hand that is not the Mayor\'s',
    text: [
      'Către Asociația de Proprietari Bloc A1, Sc. A, în atenția doamnei administrator R. Croitoru. În vederea actualizării listelor electorale ale Secției 1, vă rugăm să puneți la dispoziția purtătorului prezentei Registrul Asociației, cu tabelul nominal al locatarilor.',
      '— For the updating of the electoral rolls of Section 1, please hand the bearer of this letter the register of the Asociație, with the nominal roll of the residents. (The bearer is you.)',
    ],
  },
};
